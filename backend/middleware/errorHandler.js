const errorHandler = (error, _request, response, next) => {
  if (response.headersSent) {
    return next(error)
  }

  if (error.code === 11000) {
    return response.status(409).json({
      message: 'That email or username is already registered.',
    })
  }

  if (
    error.http_code === 401 &&
    typeof error.message === 'string' &&
    /invalid signature|invalid api key/i.test(error.message)
  ) {
    return response.status(503).json({
      message:
        'Cloudinary rejected the configured credentials. Check that the cloud name, API key, and API secret belong to the same Cloudinary account, then restart the backend.',
    })
  }

  if (error.name === 'MulterError') {
    const statusCode = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400
    const message =
      error.code === 'LIMIT_FILE_SIZE'
        ? 'Each uploaded file must be 100 MB or smaller.'
        : 'Invalid upload. Check the audio and cover file fields.'

    return response.status(statusCode).json({ message })
  }

  if (Number.isInteger(error.statusCode) && error.statusCode >= 400) {
    return response.status(error.statusCode).json({ message: error.message })
  }

  if (error.name === 'ValidationError') {
    const details = Object.fromEntries(
      Object.entries(error.errors).map(([field, validationError]) => [
        field,
        validationError.message,
      ]),
    )

    return response.status(400).json({
      message: 'Please check the submitted information.',
      details,
    })
  }

  if (error instanceof SyntaxError && 'body' in error) {
    return response.status(400).json({ message: 'Request body must be valid JSON.' })
  }

  console.error(error)
  return response.status(500).json({ message: 'Internal server error.' })
}

export default errorHandler
