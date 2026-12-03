import mongoose from 'mongoose'
import Song from '../models/Song.js'
import User from '../models/User.js'

const maximumRecentSongs = 50
const maximumPlayEvents = maximumRecentSongs * 2
const isValidId = (id) => mongoose.isObjectIdOrHexString(id)

export const getRecentlyPlayed = async (request, response) => {
  const user = await request.user.populate('recentlyPlayed.song')
  const seenSongIds = new Set()
  const recentlyPlayed = []

  for (const play of user.recentlyPlayed) {
    const song = play.song
    if (!song) {
      continue
    }

    const songId = song._id.toString()
    if (seenSongIds.has(songId)) {
      continue
    }

    seenSongIds.add(songId)
    recentlyPlayed.push(song)

    if (recentlyPlayed.length === maximumRecentSongs) {
      break
    }
  }

  return response.json({ recentlyPlayed })
}

export const recordRecentlyPlayed = async (request, response) => {
  const { songId } = request.params

  if (!isValidId(songId)) {
    return response.status(400).json({ message: 'Invalid song ID.' })
  }

  const playedAt = new Date()
  const songResult = await Song.updateOne(
    { _id: songId },
    {
      $inc: { playCount: 1 },
      $set: { lastPlayedAt: playedAt },
    },
  )

  if (songResult.matchedCount === 0) {
    return response.status(404).json({ message: 'Song not found.' })
  }

  const result = await User.updateOne(
    { _id: request.user._id },
    {
      $push: {
        recentlyPlayed: {
          $each: [{ song: songId, playedAt }],
          $position: 0,
          $slice: maximumPlayEvents,
        },
      },
    },
  )

  if (result.matchedCount === 0) {
    return response.status(404).json({ message: 'User not found.' })
  }

  return response.status(201).json({ message: 'Recent play saved.' })
}
