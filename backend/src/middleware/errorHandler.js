import multer from 'multer'

export const notFound = (req, res) =>
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` })

export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err)

  if (err instanceof multer.MulterError) {
    const messages = {
      LIMIT_FILE_SIZE: 'File must be less than 10 MB.',
      LIMIT_UNEXPECTED_FILE: 'Send the file in a single form field named "file".',
      LIMIT_FILE_COUNT: 'Only one file can be uploaded at a time.',
    }
    return res.status(400).json({ message: messages[err.code] || err.message })
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Request body is not valid JSON.' })
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ message: 'Request body is too large.' })
  }
  if (err.name === 'ValidationError') {
    return res.status(400).json({ message: Object.values(err.errors)[0].message })
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid id.' })
  }
  if (err.code === 11000) {
    return res.status(409).json({ message: 'Email is already registered.' })
  }

  const status = err.status || 500
  if (status >= 500) console.error(err)
  // never leak internals (file paths, stack details) for server errors
  const message = status >= 500 && process.env.NODE_ENV === 'production' ? 'Server error.' : err.message
  res.status(status).json({ message: message || 'Server error.' })
}
