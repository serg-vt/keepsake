import nodemailer from 'nodemailer'
import { config } from '../config.js'

// Sending emails (NFR-5). The rest of the app only calls sendMail() and
// doesn't care HOW emails travel. That's decided here, once:
//
//   - SMTP_URL set (the default): hand the email to an SMTP server.
//     In development that's Mailpit (docker-compose.yml), a fake server that
//     keeps every email in a web inbox at http://localhost:8025.
//     In production it's a real provider (e.g. Postmark, Mailgun, Amazon SES).
//   - SMTP_URL empty: don't send at all, print the email to the console.
//
// SMTP (Simple Mail Transfer Protocol) is the standard way programs hand
// emails to a mail server, which then delivers them. nodemailer speaks it
// for us.

// A "transporter" is nodemailer's connection setup for one SMTP server.
// It's created once and reused; it opens connections as needed.
const transporter = config.smtpUrl ? nodemailer.createTransport(config.smtpUrl) : null

// email: { to, subject, text, html }
//   text = plain-text version, html = formatted version. Sending both lets
//   every email app pick what it can show (and helps against spam filters).
export async function sendMail({ to, subject, text, html }) {
  if (!transporter) {
    // Console mode. The links in the email contain secret tokens, so this
    // is only acceptable in development (index.js refuses it in production).
    console.log(['', `[mail] ---- to: ${to} ----`, `[mail] subject: ${subject}`, text, '[mail] ----------', ''].join('\n'))
    return
  }
  await transporter.sendMail({ from: config.mailFrom, to, subject, text, html })
}

// For startup: where do emails go? Never print the SMTP password.
export function describeMailer() {
  if (!transporter) return 'printed to this console (SMTP_URL is empty)'
  const url = new URL(config.smtpUrl)
  return `SMTP ${url.host}`
}

// For startup: can we reach the SMTP server? Returns an error message, or
// null when everything is fine. (Not fatal: the app works without email,
// only registration and password reset emails won't arrive.)
export async function checkMailer() {
  if (!transporter) return null
  try {
    await transporter.verify() // connects and says hello to the server
    return null
  } catch (err) {
    return err.message || err.code
  }
}
