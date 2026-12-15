import readline from 'node:readline'
import { Writable } from 'node:stream'

// Minimal terminal questions, including hidden input for passwords, built
// only on Node's readline module.
//
// Trick for hidden input: readline echoes what you type by writing it to
// its `output` stream. We give it our own output stream that can be
// "muted" — while muted, the echo is simply thrown away.

export function createPrompt() {
  let muted = false
  const output = new Writable({
    write(chunk, encoding, callback) {
      if (!muted) process.stdout.write(chunk, encoding)
      callback()
    },
  })

  const isTerminal = Boolean(process.stdin.isTTY)
  const rl = readline.createInterface({ input: process.stdin, output, terminal: isTerminal, prompt: '' })

  // Ctrl+C while a question is open.
  rl.on('SIGINT', () => {
    process.stdout.write('\nCancelled.\n')
    process.exit(130)
  })

  // Reading lines through an async iterator buffers them, so this also
  // works when answers are piped in (e.g. in tests), not just typed.
  const lines = rl[Symbol.asyncIterator]()

  async function nextLine() {
    const { value, done } = await lines.next()
    if (done) throw new Error('Input ended before all questions were answered')
    return value
  }

  return {
    async ask(question) {
      rl.setPrompt(question)
      rl.prompt()
      return nextLine()
    },

    async askHidden(question) {
      if (!isTerminal) {
        // Piped input has no echo anyway; nothing to hide.
        process.stdout.write(question)
        return nextLine()
      }
      process.stdout.write(question)
      rl.setPrompt('')
      muted = true
      rl.prompt()
      try {
        return await nextLine()
      } finally {
        muted = false
        process.stdout.write('\n')
      }
    },

    isTerminal,
    close: () => rl.close(),
  }
}
