import assert from 'node:assert/strict'
import test from 'node:test'
import { searchSongs } from '../controllers/songController.js'

const createResponse = () => ({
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
})

test('song search requires a term or genre', async () => {
  const response = createResponse()

  await searchSongs({ query: {} }, response)

  assert.equal(response.statusCode, 400)
  assert.equal(response.body.message, 'Provide a search term or choose a genre.')
})

test('song search rejects repeated query parameters', async () => {
  const response = createResponse()

  await searchSongs({ query: { q: ['pop', 'rock'] } }, response)

  assert.equal(response.statusCode, 400)
  assert.equal(
    response.body.message,
    'Search query and genre must each be a single text value.',
  )
})
