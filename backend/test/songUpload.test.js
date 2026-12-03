import assert from 'node:assert/strict'
import test from 'node:test'
import {
  deleteSong,
  getSongById,
  updateSong,
  uploadSong,
} from '../controllers/songController.js'
import Playlist from '../models/Playlist.js'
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

test('song upload accepts a listing without audio and supplies defaults', async () => {
  const response = createResponse()
  const originalCreate = Song.create
  Song.create = async (attributes) => new Song(attributes)
  const externalLinks = [
    { label: 'Spotify', url: 'https://open.spotify.com/track/example' },
  ]

  try {
    await uploadSong(
      { files: {}, body: { externalLinks: JSON.stringify(externalLinks) } },
      response,
    )
  } finally {
    Song.create = originalCreate
  }

  assert.equal(response.statusCode, 201)
  assert.equal(response.body.song.title, 'Untitled track')
  assert.equal(response.body.song.artist, 'Unknown artist')
  assert.equal(response.body.song.genre, 'Uncategorized')
  assert.equal(response.body.song.audioUrl, '')
  assert.equal(response.body.song.audioSource, 'none')
  assert.equal(response.body.song.duration, 0)
  assert.deepEqual(response.body.song.externalLinks, externalLinks)
})

test('song upload accepts a direct audio URL without cover artwork', async () => {
  const response = createResponse()
  const originalCreate = Song.create
  Song.create = async (attributes) => new Song(attributes)

  try {
    await uploadSong(
      {
        files: {},
        body: {
          title: 'Remote track',
          artist: 'Remote artist',
          genre: 'Electronic',
          audioUrl: 'https://media.example.com/tracks/remote.mp3',
          duration: '123.5',
        },
      },
      response,
    )
  } finally {
    Song.create = originalCreate
  }

  assert.equal(response.statusCode, 201)
  assert.equal(response.body.song.audioSource, 'external')
  assert.equal(response.body.song.audioUrl, 'https://media.example.com/tracks/remote.mp3')
  assert.equal(response.body.song.duration, 123.5)
  assert.equal(response.body.song.coverSource, 'none')
  assert.equal(response.body.song.coverImage, '')
})

test('song upload accepts a direct audio URL with no metadata and supplies defaults', async () => {
  const response = createResponse()
  const originalCreate = Song.create
  Song.create = async (attributes) => new Song(attributes)

  try {
    await uploadSong(
      {
        files: {},
        body: { audioUrl: 'https://media.example.com/tracks/untitled.mp3' },
      },
      response,
    )
  } finally {
    Song.create = originalCreate
  }

  assert.equal(response.statusCode, 201)
  assert.equal(response.body.song.title, 'Untitled track')
  assert.equal(response.body.song.artist, 'Unknown artist')
  assert.equal(response.body.song.genre, 'Uncategorized')
  assert.equal(response.body.song.coverSource, 'none')
  assert.equal(response.body.song.audioSource, 'external')
})

test('song upload rejects metadata fields that are not single text values', async () => {
  const response = createResponse()

  await uploadSong(
    {
      files: {},
      body: {
        title: ['Track'],
        audioUrl: 'https://media.example.com/tracks/track.mp3',
      },
    },
    response,
  )

  assert.equal(response.statusCode, 400)
  assert.equal(
    response.body.message,
    'Audio, cover, source, metadata, and duration fields must be single values.',
  )
})

test('song upload stores multiple labeled HTTPS service links', async () => {
  const response = createResponse()
  const originalCreate = Song.create
  Song.create = async (attributes) => new Song(attributes)
  const externalLinks = [
    { label: 'Spotify', url: 'https://open.spotify.com/track/example' },
    { label: 'Bandcamp', url: 'https://artist.bandcamp.com/track/example' },
  ]

  try {
    await uploadSong(
      {
        files: {},
        body: {
          title: 'Remote track',
          artist: 'Remote artist',
          genre: 'Electronic',
          audioUrl: 'https://media.example.com/tracks/remote.mp3',
          externalLinks: JSON.stringify(externalLinks),
        },
      },
      response,
    )
  } finally {
    Song.create = originalCreate
  }

  assert.equal(response.statusCode, 201)
  assert.deepEqual(response.body.song.externalLinks, externalLinks)
})

test('song upload rejects non-HTTPS service links', async () => {
  const response = createResponse()

  await uploadSong(
    {
      files: {},
      body: {
        title: 'Remote track',
        artist: 'Remote artist',
        genre: 'Electronic',
        audioUrl: 'https://media.example.com/tracks/remote.mp3',
        externalLinks: JSON.stringify([
          { label: 'Spotify', url: 'http://open.spotify.com/track/example' },
        ]),
      },
    },
    response,
  )

  assert.equal(response.statusCode, 400)
  assert.equal(response.body.message, 'Online links must be valid HTTPS URLs.')
})

test('song upload rejects non-HTTPS audio URLs', async () => {
  const response = createResponse()

  await uploadSong(
    {
      files: {},
      body: {
        title: 'Remote track',
        artist: 'Remote artist',
        genre: 'Electronic',
        audioUrl: 'http://media.example.com/tracks/remote.mp3',
      },
    },
    response,
  )

  assert.equal(response.statusCode, 400)
  assert.equal(response.body.message, 'Audio URL must be a valid HTTPS direct audio URL.')
})

test('song upload rejects a Spotify page as a direct audio URL', async () => {
  const response = createResponse()

  await uploadSong(
    {
      files: {},
      body: { audioUrl: 'https://open.spotify.com/track/abc123' },
    },
    response,
  )

  assert.equal(response.statusCode, 400)
  assert.equal(
    response.body.message,
    'Spotify pages are not direct audio URLs. Add the link as a Spotify service link instead.',
  )
})

test('song upload rejects both audio source types together', async () => {
  const response = createResponse()

  await uploadSong(
    {
      files: { audioFile: [{ buffer: Buffer.from('audio') }] },
      body: {
        title: 'Track',
        artist: 'Artist',
        genre: 'Jazz',
        audioUrl: 'https://media.example.com/tracks/track.mp3',
      },
    },
    response,
  )

  assert.equal(response.statusCode, 400)
  assert.equal(
    response.body.message,
    'Choose at most one audio source: an audio file or a direct audio URL.',
  )
})

test('song upload only accepts secure HTTPS cover and source links', async () => {
  const invalidLinks = [
    {
      body: {
        coverImageUrl: 'javascript:alert(1)',
        externalUrl: 'https://music.example.com/track',
      },
      message: 'Cover image URL must be a valid HTTPS URL.',
    },
    {
      body: {
        coverImageUrl: 'https://images.example.com/cover.jpg',
        externalUrl: 'http://music.example.com/track',
      },
      message: 'Listen online link must be a valid HTTPS URL.',
    },
  ]

  for (const { body, message } of invalidLinks) {
    const response = createResponse()

    await uploadSong(
      {
        files: { audioFile: [{ buffer: Buffer.from('audio') }] },
        body: {
          title: 'Track',
          artist: 'Artist',
          genre: 'Jazz',
          ...body,
        },
      },
      response,
    )

    assert.equal(response.statusCode, 400)
    assert.equal(response.body.message, message)
  }
})

test('song upload rejects simultaneous cover file and image URL', async () => {
  const response = createResponse()

  await uploadSong(
    {
      files: {
        audioFile: [{ buffer: Buffer.from('audio') }],
        coverFile: [{ buffer: Buffer.from('cover'), size: 5 }],
      },
      body: {
        title: 'Track',
        artist: 'Artist',
        genre: 'Jazz',
        coverImageUrl: 'https://images.example.com/cover.jpg',
      },
    },
    response,
  )

  assert.equal(response.statusCode, 400)
  assert.equal(
    response.body.message,
    'Choose either a cover image file or a cover image URL, not both.',
  )
})

test('song details reject malformed IDs before querying MongoDB', async () => {
  const response = createResponse()

  await getSongById({ params: { id: 'not-an-object-id' } }, response)

  assert.equal(response.statusCode, 400)
  assert.equal(response.body.message, 'Invalid song ID.')
})

test('song updates reject empty changes before querying MongoDB', async () => {
  const response = createResponse()

  await updateSong(
    { params: { id: '507f1f77bcf86cd799439011' }, body: {}, files: {} },
    response,
  )

  assert.equal(response.statusCode, 400)
  assert.equal(
    response.body.message,
    'Provide song details or replacement files to update.',
  )
})

test('song updates reject non-HTTPS source links before querying MongoDB', async () => {
  const response = createResponse()

  await updateSong(
    {
      params: { id: '507f1f77bcf86cd799439011' },
      body: { externalUrl: 'javascript:alert(1)' },
      files: {},
    },
    response,
  )

  assert.equal(response.statusCode, 400)
  assert.equal(
    response.body.message,
    'Listen online link must be a valid HTTPS URL.',
  )
})

test('song updates reject invalid service links before querying MongoDB', async () => {
  const response = createResponse()

  await updateSong(
    {
      params: { id: '507f1f77bcf86cd799439011' },
      body: {
        externalLinks: [
          { label: 'Spotify', url: 'http://open.spotify.com/track/example' },
        ],
      },
      files: {},
    },
    response,
  )

  assert.equal(response.statusCode, 400)
  assert.equal(response.body.message, 'Online links must be valid HTTPS URLs.')
})

test('song deletion rejects malformed IDs before querying MongoDB', async () => {
  const response = createResponse()

  await deleteSong({ params: { id: 'not-an-object-id' } }, response)

  assert.equal(response.statusCode, 400)
  assert.equal(response.body.message, 'Invalid song ID.')
})

test('song deletion accepts an external-only listing without storage assets', async () => {
  const response = createResponse()
  const song = new Song({
    title: 'External listing',
    artist: 'Sample artist',
    genre: 'Pop',
    audioSource: 'none',
    coverSource: 'none',
  })
  song.deleteOne = async () => {}

  const originalFindById = Song.findById
  const originalUserUpdateMany = User.updateMany
  const originalPlaylistUpdateMany = Playlist.updateMany
  Song.findById = () => ({ select: async () => song })
  User.updateMany = async () => ({ acknowledged: true })
  Playlist.updateMany = async () => ({ acknowledged: true })

  try {
    await deleteSong({ params: { id: song.id } }, response)
  } finally {
    Song.findById = originalFindById
    User.updateMany = originalUserUpdateMany
    Playlist.updateMany = originalPlaylistUpdateMany
  }

  assert.equal(response.statusCode, 200)
  assert.equal(response.body.songId, song.id)
  assert.equal(response.body.cleanupWarning, false)
})

test('songs default to zero plays and no last-played timestamp', () => {
  const song = new Song({
    title: 'Track',
    artist: 'Artist',
    genre: 'Jazz',
    coverImage: 'https://example.com/cover.jpg',
    audioUrl: 'https://example.com/audio.mp3',
    duration: 120,
  })

  assert.equal(song.playCount, 0)
  assert.equal(song.lastPlayedAt, null)
})
