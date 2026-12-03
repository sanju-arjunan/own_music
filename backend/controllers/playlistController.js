import mongoose from 'mongoose'
import Playlist from '../models/Playlist.js'
import Song from '../models/Song.js'

const isValidId = (id) => mongoose.isObjectIdOrHexString(id)

const serializePlaylist = (playlist) => ({
  ...playlist,
  songs: playlist.songs.filter(Boolean),
})

const findOwnedPlaylist = (playlistId, userId) =>
  Playlist.findOne({ _id: playlistId, user: userId })

export const getPlaylists = async (request, response) => {
  const playlists = await Playlist.find({ user: request.user._id })
    .sort({ createdAt: -1 })
    .populate('songs')
    .lean()

  return response.json({ playlists: playlists.map(serializePlaylist) })
}

export const getPlaylistById = async (request, response) => {
  if (!isValidId(request.params.id)) {
    return response.status(400).json({ message: 'Invalid playlist ID.' })
  }

  const playlist = await Playlist.findOne({
    _id: request.params.id,
    user: request.user._id,
  })
    .populate('songs')
    .lean()

  if (!playlist) {
    return response.status(404).json({ message: 'Playlist not found.' })
  }

  return response.json({ playlist: serializePlaylist(playlist) })
}

export const createPlaylist = async (request, response) => {
  const { name, description = '' } = request.body ?? {}

  if (typeof name !== 'string' || !name.trim()) {
    return response.status(400).json({ message: 'Playlist name is required.' })
  }

  if (name.trim().length > 100) {
    return response.status(400).json({
      message: 'Playlist name must be 100 characters or fewer.',
    })
  }

  if (typeof description !== 'string' || description.length > 500) {
    return response.status(400).json({
      message: 'Playlist description must be 500 characters or fewer.',
    })
  }

  const playlist = await Playlist.create({
    name: name.trim(),
    description: description.trim(),
    user: request.user._id,
  })

  return response.status(201).json({ playlist: serializePlaylist(playlist.toObject()) })
}

export const updatePlaylist = async (request, response) => {
  if (!isValidId(request.params.id)) {
    return response.status(400).json({ message: 'Invalid playlist ID.' })
  }

  const { name, description } = request.body ?? {}
  const updates = {}

  if (name !== undefined) {
    if (typeof name !== 'string' || !name.trim() || name.trim().length > 100) {
      return response.status(400).json({
        message: 'Playlist name must be between 1 and 100 characters.',
      })
    }
    updates.name = name.trim()
  }

  if (description !== undefined) {
    if (typeof description !== 'string' || description.length > 500) {
      return response.status(400).json({
        message: 'Playlist description must be 500 characters or fewer.',
      })
    }
    updates.description = description.trim()
  }

  if (Object.keys(updates).length === 0) {
    return response.status(400).json({
      message: 'Provide a playlist name or description to update.',
    })
  }

  const playlist = await Playlist.findOneAndUpdate(
    { _id: request.params.id, user: request.user._id },
    { $set: updates },
    { new: true, runValidators: true },
  )
    .populate('songs')
    .lean()

  if (!playlist) {
    return response.status(404).json({ message: 'Playlist not found.' })
  }

  return response.json({ playlist: serializePlaylist(playlist) })
}

export const deletePlaylist = async (request, response) => {
  if (!isValidId(request.params.id)) {
    return response.status(400).json({ message: 'Invalid playlist ID.' })
  }

  const playlist = await Playlist.findOneAndDelete({
    _id: request.params.id,
    user: request.user._id,
  })

  if (!playlist) {
    return response.status(404).json({ message: 'Playlist not found.' })
  }

  return response.json({ message: 'Playlist deleted.' })
}

export const addSongToPlaylist = async (request, response) => {
  if (!isValidId(request.params.id)) {
    return response.status(400).json({ message: 'Invalid playlist ID.' })
  }

  const { songId } = request.body ?? {}
  if (typeof songId !== 'string' || !isValidId(songId)) {
    return response.status(400).json({ message: 'Invalid song ID.' })
  }

  const playlist = await findOwnedPlaylist(request.params.id, request.user._id)
  if (!playlist) {
    return response.status(404).json({ message: 'Playlist not found.' })
  }

  if (!(await Song.exists({ _id: songId }))) {
    return response.status(404).json({ message: 'Song not found.' })
  }

  const updatedPlaylist = await Playlist.findByIdAndUpdate(
    playlist._id,
    { $addToSet: { songs: songId } },
    { new: true },
  )
    .populate('songs')
    .lean()

  if (!updatedPlaylist) {
    return response.status(404).json({ message: 'Playlist not found.' })
  }

  return response.json({ playlist: serializePlaylist(updatedPlaylist) })
}

export const removeSongFromPlaylist = async (request, response) => {
  if (!isValidId(request.params.id)) {
    return response.status(400).json({ message: 'Invalid playlist ID.' })
  }

  if (!isValidId(request.params.songId)) {
    return response.status(400).json({ message: 'Invalid song ID.' })
  }

  const playlist = await Playlist.findOneAndUpdate(
    { _id: request.params.id, user: request.user._id },
    { $pull: { songs: request.params.songId } },
    { new: true },
  )
    .populate('songs')
    .lean()

  if (!playlist) {
    return response.status(404).json({ message: 'Playlist not found.' })
  }

  return response.json({ playlist: serializePlaylist(playlist) })
}
