import assert from 'node:assert/strict'
import test from 'node:test'
import { uploadBuffer } from '../config/cloudinary.js'

test('uploads report a service-unavailable error when Cloudinary is not configured', async () => {
  const variableNames = [
    'CLOUDINARY_CLOUD_NAME',
    'CLOUDINARY_API_KEY',
    'CLOUDINARY_API_SECRET',
  ]
  const originalValues = new Map(
    variableNames.map((name) => [name, process.env[name]]),
  )

  for (const name of variableNames) {
    delete process.env[name]
  }

  try {
    await assert.rejects(
      uploadBuffer(Buffer.from('audio'), 'test/audio', 'video'),
      (error) => {
        assert.equal(error.statusCode, 503)
        assert.match(error.message, /CLOUDINARY_CLOUD_NAME/)
        return true
      },
    )
  } finally {
    for (const [name, value] of originalValues) {
      if (value === undefined) {
        delete process.env[name]
      } else {
        process.env[name] = value
      }
    }
  }
})
