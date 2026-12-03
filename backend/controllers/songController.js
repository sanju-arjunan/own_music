import mongoose from 'mongoose'
import Song from '../models/Song.js'
import Playlist from '../models/Playlist.js'
import User from '../models/User.js'
import { deleteAsset, uploadBuffer } from '../config/cloudinary.js'

const isSecureUrl = (value) => {
  try {
    const url = new URL(value)
    return (
      url.protocol === 'https:' &&
      Boolean(url.hostname) &&
      !url.username &&
      !url.password
    )
  } catch {
    return false
  }
}

const isSpotifyPageUrl = (value) => {
  try {
    const hostname = new URL(value).hostname.toLowerCase()
    return (
      hostname === 'spotify.com' ||
      hostname.endsWith('.spotify.com') ||
      hostname === 'spotify.link' ||
      hostname.endsWith('.spotify.link')
    )
  } catch {
    return false
  }
}

const parseExternalLinks = (value) => {
  if (value === undefined || value === '') {
    return { links: [], error: '' }
  }

  let links = value
  if (typeof value === 'string') {
    try {
      links = JSON.parse(value)
    } catch {
      return { links: [], error: 'Online links must be a valid JSON array.' }
    }
  }

  if (!Array.isArray(links)) {
    return { links: [], error: 'Online links must be a valid JSON array.' }
  }

  if (links.length > 10) {
    return { links: [], error: 'A song can have at most 10 online links.' }
  }

  const normalizedLinks = []
  for (const link of links) {
    if (
      !link ||
      typeof link !== 'object' ||
      typeof link.label !== 'string' ||
      typeof link.url !== 'string'
    ) {
      return {
        links: [],
        error: 'Each online link must include a service name and URL.',
      }
    }

    const label = link.label.trim()
    const url = link.url.trim()

    if (!label || !url) {
      return {
        links: [],
        error: 'Each online link must include a service name and URL.',
      }
    }

    if (label.length > 60 || url.length > 2048) {
      return {
        links: [],
        error: 'Link names must be 60 characters or fewer and URLs 2048 characters or fewer.',
      }
    }

    if (!isSecureUrl(url)) {
      return { links: [], error: 'Online links must be valid HTTPS URLs.' }
    }

    normalizedLinks.push({ label, url })
  }

  return { links: normalizedLinks, error: '' }
}

export const getSongs = async (_request, response) => {
  const songs = await Song.find().sort({ createdAt: -1 }).lean()
  return response.json({ songs })
}

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export const searchSongs = async (request, response) => {
  const { q = '', genre = '' } = request.query ?? {}

  if (typeof q !== 'string' || typeof genre !== 'string') {
    return response.status(400).json({
      message: 'Search query and genre must each be a single text value.',
    })
  }

  const searchTerm = q.trim()
  const genreName = genre.trim()

  if (!searchTerm && !genreName) {
    return response.status(400).json({
      message: 'Provide a search term or choose a genre.',
    })
  }

  if (searchTerm.length > 100 || genreName.length > 80) {
    return response.status(400).json({
      message: 'Search term or genre is too long.',
    })
  }

  const filters = []

  if (searchTerm) {
    const expression = { $regex: escapeRegex(searchTerm), $options: 'i' }
    filters.push({
      $or: [{ title: expression }, { artist: expression }, { album: expression }],
    })
  }

  if (genreName) {
    filters.push({
      genre: { $regex: `^${escapeRegex(genreName)}$`, $options: 'i' },
    })
  }

  const filter = filters.length === 1 ? filters[0] : { $and: filters }
  const songs = await Song.find(filter).sort({ title: 1 }).lean()

  return response.json({ songs })
}

export const getSongGenres = async (_request, response) => {
  const genres = await Song.distinct('genre')
  const cleanGenres = genres
    .filter((genre) => typeof genre === 'string' && genre.trim())
    .sort((first, second) => first.localeCompare(second))
  return response.json({ genres: cleanGenres })
}

export const getSongById = async (request, response) => {
  if (!mongoose.isObjectIdOrHexString(request.params.id)) {
    return response.status(400).json({ message: 'Invalid song ID.' })
  }

  const song = await Song.findById(request.params.id).lean()

  if (!song) {
    return response.status(404).json({ message: 'Song not found.' })
  }

  return response.json({ song })
}

const cleanupUploadedAssets = async (assets) => {
  const results = await Promise.allSettled(
    assets.map(async ({ publicId, resourceType }) =>
      deleteAsset(publicId, resourceType),
    ),
  )

  const failedAssets = []

  for (const [index, result] of results.entries()) {
    if (result.status === 'rejected') {
      console.error('Unable to clean up an incomplete Cloudinary upload:', result.reason)
      failedAssets.push(assets[index])
    } else if (
      result.value?.result &&
      !['ok', 'not found', 'deleted'].includes(result.value.result)
    ) {
      console.error(
        'Cloudinary did not delete an asset:',
        result.value.result,
      )
      failedAssets.push(assets[index])
    }
  }

  return failedAssets
}

const cloudinaryPublicIdFromUrl = (assetUrl, resourceType) => {
  try {
    const url = new URL(assetUrl)
    const pathParts = url.pathname.split('/').filter(Boolean)
    const uploadIndex = pathParts.indexOf('upload')

    if (
      url.hostname !== 'res.cloudinary.com' ||
      uploadIndex < 1 ||
      pathParts[uploadIndex - 1] !== resourceType
    ) {
      return null
    }

    const publicIdParts = pathParts.slice(uploadIndex + 1)

    if (/^v\d+$/.test(publicIdParts[0] ?? '')) {
      publicIdParts.shift()
    }

    if (publicIdParts.length === 0) {
      return null
    }

    publicIdParts[publicIdParts.length - 1] =
      publicIdParts[publicIdParts.length - 1].replace(/\.[^.]+$/, '')

    const publicId = decodeURIComponent(publicIdParts.join('/'))
    return publicId || null
  } catch {
    return null
  }
}

const getSongAsset = (song, assetName, resourceType) => {
  if (
    (assetName === 'audio' &&
      ['external', 'none'].includes(song.audioSource)) ||
    (assetName === 'cover' &&
      ['external', 'none'].includes(song.coverSource))
  ) {
    return null
  }

  const publicIdField = assetName === 'audio' ? 'audioPublicId' : 'coverPublicId'
  const urlField = assetName === 'audio' ? 'audioUrl' : 'coverImage'

  return (
    song[publicIdField] ||
    cloudinaryPublicIdFromUrl(song[urlField], resourceType)
  )
}

const serializeSong = (song) => {
  const result = song.toObject()
  delete result.audioPublicId
  delete result.coverPublicId
  return result
}

export const uploadSong = async (request, response) => {
  const audioFile = request.files?.audioFile?.[0]
  const coverFile = request.files?.coverFile?.[0]
  const body = request.body ?? {}
  const { title = '', artist = '', album = '', genre = '' } = body
  const audioUrl =
    typeof body.audioUrl === 'string' ? body.audioUrl.trim() : ''
  const coverImageUrl =
    typeof body.coverImageUrl === 'string' ? body.coverImageUrl.trim() : ''
  const externalUrl =
    typeof body.externalUrl === 'string' ? body.externalUrl.trim() : ''
  const parsedExternalLinks = parseExternalLinks(body.externalLinks)

  if (
    (body.audioUrl !== undefined && typeof body.audioUrl !== 'string') ||
    (body.coverImageUrl !== undefined &&
      typeof body.coverImageUrl !== 'string') ||
    (body.externalUrl !== undefined && typeof body.externalUrl !== 'string') ||
    (body.externalLinks !== undefined &&
      typeof body.externalLinks !== 'string' &&
      !Array.isArray(body.externalLinks)) ||
    ['title', 'artist', 'album', 'genre'].some(
      (field) => body[field] !== undefined && typeof body[field] !== 'string',
    ) ||
    (body.duration !== undefined &&
      typeof body.duration !== 'string' &&
      typeof body.duration !== 'number')
  ) {
    return response.status(400).json({
      message: 'Audio, cover, source, metadata, and duration fields must be single values.',
    })
  }

  if (parsedExternalLinks.error) {
    return response.status(400).json({ message: parsedExternalLinks.error })
  }

  if (audioFile && audioUrl) {
    return response.status(400).json({
      message: 'Choose at most one audio source: an audio file or a direct audio URL.',
    })
  }

  if (coverFile && coverImageUrl) {
    return response.status(400).json({
      message: 'Choose either a cover image file or a cover image URL, not both.',
    })
  }

  if (audioUrl && isSpotifyPageUrl(audioUrl)) {
    return response.status(400).json({
      message: 'Spotify pages are not direct audio URLs. Add the link as a Spotify service link instead.',
    })
  }

  if (audioUrl && !isSecureUrl(audioUrl)) {
    return response.status(400).json({
      message: 'Audio URL must be a valid HTTPS direct audio URL.',
    })
  }

  if (coverFile?.size > 10 * 1024 * 1024) {
    return response.status(413).json({
      message: 'The cover image must be 10 MB or smaller.',
    })
  }

  if (
    audioUrl.length > 2048 ||
    coverImageUrl.length > 2048 ||
    externalUrl.length > 2048
  ) {
    return response.status(400).json({
      message: 'Audio, cover, and source links must be 2048 characters or fewer.',
    })
  }

  if (coverImageUrl && !isSecureUrl(coverImageUrl)) {
    return response.status(400).json({
      message: 'Cover image URL must be a valid HTTPS URL.',
    })
  }

  if (externalUrl && !isSecureUrl(externalUrl)) {
    return response.status(400).json({
      message: 'Listen online link must be a valid HTTPS URL.',
    })
  }

  let duration = 0
  if (!audioFile && body.duration !== undefined && body.duration !== '') {
    duration = Number(body.duration)
    if (!Number.isFinite(duration) || duration < 0 || duration > 86400) {
      return response.status(400).json({
        message: 'Audio duration must be between 0 and 86400 seconds.',
      })
    }
  }

  let audioAsset
  let coverAsset
  let song
  let resolvedAudioUrl = audioUrl
  let coverImage = coverImageUrl

  try {
    if (audioFile) {
      audioAsset = await uploadBuffer(
        audioFile.buffer,
        'spotify-clone/audio',
        'video',
      )

      if (!Number.isFinite(audioAsset.duration) || audioAsset.duration <= 0) {
        throw new Error(
          'The storage provider could not read this audio file duration. Try a supported full-length audio format.',
        )
      }

      resolvedAudioUrl = audioAsset.secure_url
      duration = audioAsset.duration
    }

    if (coverFile) {
      coverAsset = await uploadBuffer(
        coverFile.buffer,
        'spotify-clone/covers',
        'image',
      )
      coverImage = coverAsset.secure_url
    }

    song = await Song.create({
      title: title.trim() || 'Untitled track',
      artist: artist.trim() || 'Unknown artist',
      album: typeof album === 'string' ? album.trim() : '',
      genre: genre.trim() || 'Uncategorized',
      coverImage,
      coverSource: coverFile
        ? 'cloudinary'
        : coverImageUrl
          ? 'external'
          : 'none',
      coverPublicId: coverAsset?.public_id,
      audioUrl: resolvedAudioUrl,
      audioSource: audioFile
        ? 'cloudinary'
        : audioUrl
          ? 'external'
          : 'none',
      audioPublicId: audioAsset?.public_id,
      duration,
      externalUrl: externalUrl || undefined,
      externalLinks: parsedExternalLinks.links,
    })
  } catch (error) {
    const assetsToDelete = []

    if (audioAsset?.public_id) {
      assetsToDelete.push({
        publicId: audioAsset.public_id,
        resourceType: 'video',
      })
    }

    if (coverAsset?.public_id) {
      assetsToDelete.push({
        publicId: coverAsset.public_id,
        resourceType: 'image',
      })
    }

    if (assetsToDelete.length > 0) {
      await cleanupUploadedAssets(assetsToDelete)
    }

    throw error
  }

  return response.status(201).json({ song: serializeSong(song) })
}

export const updateSong = async (request, response) => {
  if (!mongoose.isObjectIdOrHexString(request.params.id)) {
    return response.status(400).json({ message: 'Invalid song ID.' })
  }

  const body = request.body ?? {}
  const editableFields = [
    'title',
    'artist',
    'album',
    'genre',
    'externalUrl',
    'externalLinks',
    'audioUrl',
  ]
  const limits = {
    title: 200,
    artist: 150,
    album: 150,
    genre: 80,
    externalUrl: 2048,
    audioUrl: 2048,
  }
  const unknownFields = Object.keys(body).filter(
    (field) => !editableFields.includes(field),
  )

  if (unknownFields.length > 0) {
    return response.status(400).json({ message: 'Unsupported song details were provided.' })
  }

  const updates = {}

  for (const field of editableFields) {
    if (!Object.hasOwn(body, field)) {
      continue
    }

    if (field === 'externalLinks') {
      const parsedExternalLinks = parseExternalLinks(body.externalLinks)
      if (parsedExternalLinks.error) {
        return response.status(400).json({
          message: parsedExternalLinks.error,
        })
      }

      updates.externalLinks = parsedExternalLinks.links
      continue
    }

    if (typeof body[field] !== 'string') {
      return response.status(400).json({ message: `${field} must be text.` })
    }

    const value = body[field].trim()

    if (
      (field !== 'album' &&
        field !== 'externalUrl' &&
        field !== 'audioUrl' &&
        !value) ||
      value.length > limits[field]
    ) {
      if (
        ['externalUrl', 'audioUrl'].includes(field) &&
        value.length > limits[field]
      ) {
        return response.status(400).json({
          message: 'Audio and source links must be 2048 characters or fewer.',
        })
      }

      return response.status(400).json({
        message:
          field === 'album'
            ? 'Album name is too long.'
            : `${field} is required and must be ${limits[field]} characters or fewer.`,
      })
    }

    if (
      ['externalUrl', 'audioUrl'].includes(field) &&
      value &&
      !isSecureUrl(value)
    ) {
      return response.status(400).json({
        message: `${field === 'audioUrl' ? 'Audio URL' : 'Listen online link'} must be a valid HTTPS URL.`,
      })
    }

    if (field === 'audioUrl' && isSpotifyPageUrl(value)) {
      return response.status(400).json({
        message: 'Spotify pages are not direct audio URLs. Add the link as a Spotify service link instead.',
      })
    }

    if (field === 'audioUrl' && !value) {
      continue
    }

    updates[field] = value
  }

  const audioFile = request.files?.audioFile?.[0]
  const coverFile = request.files?.coverFile?.[0]

  if (audioFile && updates.audioUrl) {
    return response.status(400).json({
      message: 'Choose either an audio file or a direct audio URL, not both.',
    })
  }

  if (
    Object.keys(updates).length === 0 &&
    !audioFile &&
    !coverFile
  ) {
    return response.status(400).json({
      message: 'Provide song details or replacement files to update.',
    })
  }

  if (coverFile?.size > 10 * 1024 * 1024) {
    return response.status(413).json({
      message: 'The cover image must be 10 MB or smaller.',
    })
  }

  const song = await Song.findById(request.params.id).select(
    '+audioPublicId +coverPublicId',
  )

  if (!song) {
    return response.status(404).json({ message: 'Song not found.' })
  }

  const previousAssets = []

  if (audioFile || updates.audioUrl) {
    const publicId = getSongAsset(song, 'audio', 'video')
    if (publicId) {
      previousAssets.push({ publicId, resourceType: 'video' })
    }
  }

  if (coverFile) {
    const publicId = getSongAsset(song, 'cover', 'image')
    if (publicId) {
      previousAssets.push({ publicId, resourceType: 'image' })
    }
  }

  const uploadedAssets = []

  try {
    Object.assign(song, updates)

    if (Object.hasOwn(updates, 'externalLinks')) {
      song.externalUrl = ''
    }

    if (updates.audioUrl) {
      song.audioSource = 'external'
      song.audioPublicId = undefined
      song.duration = 0
    }

    if (audioFile) {
      const audioAsset = await uploadBuffer(
        audioFile.buffer,
        'spotify-clone/audio',
        'video',
      )

      uploadedAssets.push({
        publicId: audioAsset.public_id,
        resourceType: 'video',
      })

      if (!Number.isFinite(audioAsset.duration) || audioAsset.duration <= 0) {
        throw new Error(
          'The storage provider could not read this audio file duration. Try a supported full-length audio format.',
        )
      }

      song.audioUrl = audioAsset.secure_url
      song.audioSource = 'cloudinary'
      song.audioPublicId = audioAsset.public_id
      song.duration = audioAsset.duration
    }

    if (coverFile) {
      const coverAsset = await uploadBuffer(
        coverFile.buffer,
        'spotify-clone/covers',
        'image',
      )

      uploadedAssets.push({
        publicId: coverAsset.public_id,
        resourceType: 'image',
      })

      song.coverImage = coverAsset.secure_url
      song.coverPublicId = coverAsset.public_id
      song.coverSource = 'cloudinary'
    }

    await song.save()
  } catch (error) {
    if (uploadedAssets.length > 0) {
      await cleanupUploadedAssets(uploadedAssets)
    }

    throw error
  }

  const cleanupFailures = previousAssets.length > 0
    ? await cleanupUploadedAssets(previousAssets)
    : []

  return response.json({
    song: serializeSong(song),
    cleanupWarning: cleanupFailures.length > 0,
    message: cleanupFailures.length > 0
      ? 'Song updated, but one or more replaced files could not be removed from storage.'
      : 'Song updated.',
  })
}

export const deleteSong = async (request, response) => {
  if (!mongoose.isObjectIdOrHexString(request.params.id)) {
    return response.status(400).json({ message: 'Invalid song ID.' })
  }

  const song = await Song.findById(request.params.id).select(
    '+audioPublicId +coverPublicId',
  )

  if (!song) {
    return response.status(404).json({ message: 'Song not found.' })
  }

  const audioPublicId = getSongAsset(song, 'audio', 'video')
  const coverPublicId = getSongAsset(song, 'cover', 'image')

  if (
    (song.audioSource === 'cloudinary' && !audioPublicId) ||
    (song.coverSource === 'cloudinary' && !coverPublicId)
  ) {
    return response.status(409).json({
      message: 'This song does not have valid Cloudinary asset details and cannot be safely deleted.',
    })
  }

  await Promise.all([
    User.updateMany(
      {},
      {
        $pull: {
          favourites: song._id,
          recentlyPlayed: { song: song._id },
        },
      },
    ),
    Playlist.updateMany({}, { $pull: { songs: song._id } }),
  ])

  await song.deleteOne()

  const assetsToDelete = []
  if (audioPublicId) {
    assetsToDelete.push({ publicId: audioPublicId, resourceType: 'video' })
  }
  if (coverPublicId) {
    assetsToDelete.push({ publicId: coverPublicId, resourceType: 'image' })
  }
  const cleanupFailures = await cleanupUploadedAssets(assetsToDelete)

  return response.json({
    songId: song.id,
    cleanupWarning: cleanupFailures.length > 0,
    message: cleanupFailures.length > 0
      ? 'Song removed from the library, but one or more stored files could not be deleted.'
      : 'Song and its stored files were deleted.',
  })
}
