export class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}
export function ensure(ok, status, message) {
  if (!ok) throw new HttpError(status, message)
}
export function found(value) {
  ensure(value, 404, 'Resource not found.')
  return value
}
export function respond(res, data, status = 200) {
  return res.status(status).json({ data })
}
export function errorHandler(err, _req, res, _next) {
  let status = 500,
    message = 'Something went wrong. Please try again.'
  if (err instanceof HttpError) {
    status = err.status
    message = err.message
  } else if (err.type === 'entity.too.large') {
    status = 413
    message = 'Request exceeds 1 MiB.'
  } else if (err.type === 'entity.parse.failed') {
    status = 400
    message = 'Malformed JSON.'
  } else if (err.code === 11000) {
    status = 409
    message = err.keyPattern?.email
      ? 'Email already registered.'
      : err.keyPattern?.key
        ? 'Component name already exists.'
        : 'Dependency already exists.'
  } else if (err.name === 'ValidationError' || err.name === 'CastError') {
    status = 400
    message = 'Invalid data.'
  } else console.error('Unexpected API error', err.name, err.code)
  res.status(status).json({ error: { message } })
}
