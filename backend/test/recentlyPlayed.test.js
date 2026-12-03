import assert from 'node:assert/strict'
import test from 'node:test'
import mongoose from 'mongoose'
import {
  getRecentlyPlayed,
  recordRecentlyPlayed,
} from '../controllers/recentlyPlayedController.js'
import Song from '../models/Song.js'
import User from '../models/User.js'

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

test('recording a recent play rejects malformed song IDs before database access', async () => {
  const response = createResponse()

  await recordRecentlyPlayed({ params: { songId: 'not-an-object-id' } }, response)

  assert.equal(response.statusCode, 400)
  assert.equal(response.body.message, 'Invalid song ID.')
})

test('recording a play increments track popularity and stores the same play time', async () => {
  const originalSongUpdateOne = Song.updateOne
  const originalUserUpdateOne = User.updateOne
  let songUpdate
  let userUpdate
  const songId = new mongoose.Types.ObjectId().toString()
  const userId = new mongoose.Types.ObjectId()
  const response = createResponse()

  Song.updateOne = async (...args) => {
    songUpdate = args
    return { matchedCount: 1 }
  }
  User.updateOne = async (...args) => {
    userUpdate = args
    return { matchedCount: 1 }
  }

  try {
    await recordRecentlyPlayed(
      { params: { songId }, user: { _id: userId } },
      response,
    )
  } finally {
    Song.updateOne = originalSongUpdateOne
    User.updateOne = originalUserUpdateOne
  }

  assert.equal(response.statusCode, 201)
  assert.deepEqual(songUpdate[1].$inc, { playCount: 1 })
  assert.ok(songUpdate[1].$set.lastPlayedAt instanceof Date)
  assert.equal(
    userUpdate[1].$push.recentlyPlayed.$each[0].playedAt,
    songUpdate[1].$set.lastPlayedAt,
  )
})

test('recording a play reports a missing song without updating user history', async () => {
  const originalSongUpdateOne = Song.updateOne
  const originalUserUpdateOne = User.updateOne
  const response = createResponse()

  Song.updateOne = async () => ({ matchedCount: 0 })
  User.updateOne = async () => {
    assert.fail('User history must not be updated when the song does not exist.')
  }

  try {
    await recordRecentlyPlayed(
      {
        params: { songId: new mongoose.Types.ObjectId().toString() },
        user: { _id: new mongoose.Types.ObjectId() },
      },
      response,
    )
  } finally {
    Song.updateOne = originalSongUpdateOne
    User.updateOne = originalUserUpdateOne
  }

  assert.equal(response.statusCode, 404)
  assert.equal(response.body.message, 'Song not found.')
})

test('recently played returns unique songs in newest-first order, capped at 50', async () => {
  const firstSong = { _id: new mongoose.Types.ObjectId(), title: 'First' }
  const remainingSongs = Array.from({ length: 52 }, (_, index) => ({
    _id: new mongoose.Types.ObjectId(),
    title: `Song ${index}`,
  }))
  const plays = [
    { song: firstSong },
    { song: firstSong },
    ...remainingSongs.map((song) => ({ song })),
  ]
  const request = {
    user: {
      recentlyPlayed: plays,
      async populate() {
        return this
      },
    },
  }
  const response = createResponse()

  await getRecentlyPlayed(request, response)

  assert.equal(response.body.recentlyPlayed.length, 50)
  assert.equal(response.body.recentlyPlayed[0]._id.toString(), firstSong._id.toString())
  assert.equal(
    new Set(response.body.recentlyPlayed.map((song) => song._id.toString())).size,
    50,
  )
})
