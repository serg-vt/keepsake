// Logs one line per request, e.g.:
//   GET /api/media 200 - 3.4 ms
//
// Middleware is just a function (req, res, next). Express calls the
// middleware functions in the order they were registered with app.use().
// Each one either sends a response or calls next() to pass control on.
export function requestLogger(req, res, next) {
  const start = performance.now()

  // We can't log the status code yet — the route hasn't run. So we
  // subscribe to the response's 'finish' event, which Node emits once
  // the response has been fully sent. (res is a Node EventEmitter.)
  res.on('finish', () => {
    const ms = (performance.now() - start).toFixed(1)
    console.log(`${req.method} ${req.originalUrl} ${res.statusCode} - ${ms} ms`)
  })

  // Hand the request to the next middleware / route. If you forget this,
  // the request hangs forever — a classic Express bug.
  next()
}
