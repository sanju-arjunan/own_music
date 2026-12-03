import mongoose from 'mongoose'
import Song from '../models/Song.js'
import User from '../models/User.js'

const isValidId = (id) => mongoose.isObjectIdOrHexString(id)

export const getFavourites = async (request, response) => {
  const favouriteIds = request.user.favourites.map((id) => id.toString())
  const songs = await Song.find({ _id: { $in: favouriteIds } }).lean()
  const songsById = new Map(songs.map((song) => [song._id.toString(), song]))

  return response.json({
    favourites: favouriteIds
      .map((id) => songsById.get(id))
      .filter(Boolean),
  })
}

export const addFavourite = async (request, response) => {
  const { songId } = request.params

  if (!isValidId(songId)) {
    return response.status(400).json({ message: 'Invalid song ID.' })
  }

  if (!(await Song.exists({ _id: songId }))) {
    return response.status(404).json({ message: 'Song not found.' })
  }

  const result = await User.updateOne(
    { _id: request.user._id },
    { $addToSet: { favourites: songId } },
  )

  if (result.matchedCount === 0) {
    return response.status(404).json({ message: 'User not found.' })
  }

  return response.json({ message: 'Song added to favourites.' })
}

export const removeFavourite = async (request, response) => {
  const { songId } = request.params

  if (!isValidId(songId)) {
    return response.status(400).json({ message: 'Invalid song ID.' })
  }

  const result = await User.updateOne(
    { _id: request.user._id },
    { $pull: { favourites: songId } },
  )

  if (result.matchedCount === 0) {
    return response.status(404).json({ message: 'User not found.' })
  }

  return response.json({ message: 'Song removed from favourites.' })
}
