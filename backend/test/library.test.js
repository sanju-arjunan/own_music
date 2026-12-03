import assert from 'node:assert/strict'
import test from 'node:test'
import {
  addSongToPlaylist,
  createPlaylist,
  getPlaylistById,
  updatePlaylist,
} from '../controllers/playlistController.js'
import {
  addFavourite,
  removeFavourite,
} from '../controllers/favouriteController.js'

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

test('playlist creation requires a non-empty name', async () => {
  const response = createResponse()

  await createPlaylist({ body: { name: '  ' } }, response)

  assert.equal(response.statusCode, 400)
  assert.equal(response.body.message, 'Playlist name is required.')
})

test('playlist lookup rejects malformed IDs before querying the database', async () => {
  const response = createResponse()

  await getPlaylistById({ params: { id: 'not-an-object-id' } }, response)

  assert.equal(response.statusCode, 400)
  assert.equal(response.body.message, 'Invalid playlist ID.')
})

test('playlist updates require at least one supported field', async () => {
  const response = createResponse()

  await updatePlaylist(
    { params: { id: '507f1f77bcf86cd799439011' }, body: {} },
    response,
  )

  assert.equal(response.statusCode, 400)
  assert.equal(
    response.body.message,
    'Provide a playlist name or description to update.',
  )
})

test('adding a playlist song rejects malformed song IDs before database access', async () => {
  const response = createResponse()

  await addSongToPlaylist(
    {
      params: { id: '507f1f77bcf86cd799439011' },
      body: { songId: 'not-an-object-id' },
    },
    response,
  )

  assert.equal(response.statusCode, 400)
  assert.equal(response.body.message, 'Invalid song ID.')
})

test('favourite mutation endpoints reject malformed song IDs', async () => {
  const addResponse = createResponse()
  const removeResponse = createResponse()

  await addFavourite({ params: { songId: 'invalid' } }, addResponse)
  await removeFavourite({ params: { songId: 'invalid' } }, removeResponse)

  assert.equal(addResponse.statusCode, 400)
  assert.equal(removeResponse.statusCode, 400)
})
