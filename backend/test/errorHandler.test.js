import assert from 'node:assert/strict'
import test from 'node:test'
import errorHandler from '../middleware/errorHandler.js'

test('Cloudinary signature failures return actionable configuration guidance', () => {
  const response = {
    statusCode: 200,
    body: undefined,
    status(statusCode) {
      this.statusCode = statusCode
      return this
    },
    json(body) {
      this.body = body
      return this
    },
  }

  errorHandler(
    {
      http_code: 401,
      message: 'Invalid Signature. String to sign contains private request details.',
    },
    {},
    response,
    () => {
      throw new Error('Unexpected error-handler delegation.')
    },
  )

  assert.equal(response.statusCode, 503)
  assert.match(response.body.message, /same Cloudinary account/)
  assert.doesNotMatch(response.body.message, /private request details/)
})
