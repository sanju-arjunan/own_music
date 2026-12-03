import assert from 'node:assert/strict'
import test from 'node:test'
import mongoose from 'mongoose'
import Playlist from './Playlist.js'
import Song from './Song.js'
import User from './User.js'

test('User applies safe defaults and validates required identity fields', async () => {
  const user = new User({
    username: 'listener01',
    email: 'LISTENER@example.com',
    password: 'a-long-password',
  })

  assert.equal(user.role, 'user')
  assert.deepEqual(user.favourites, [])
  assert.deepEqual(user.recentlyPlayed, [])
  assert.equal(user.email, 'listener@example.com')
  await assert.doesNotReject(user.validate())
})

test('Song rejects a negative duration', async () => {
  const song = new Song({
    title: 'Sample track',
    artist: 'Sample artist',
    genre: 'Pop',
    coverImage: 'https://res.cloudinary.com/demo/image/upload/cover.jpg',
    audioUrl: 'https://example.com/track.mp3',
    duration: -1,
  })

  await assert.rejects(song.validate(), (error) => {
    assert.equal(error.errors.duration.kind, 'min')
    return true
  })
})

test('Song can be saved without an in-app audio source', async () => {
  const song = new Song({
    title: 'External listing',
    artist: 'Sample artist',
    genre: 'Pop',
    audioSource: 'none',
  })

  assert.equal(song.audioUrl, '')
  assert.equal(song.duration, 0)
  await assert.doesNotReject(song.validate())
})

test('Song defaults its cover to managed storage and accepts an optional source link', async () => {
  const song = new Song({
    title: 'Sample track',
    artist: 'Sample artist',
    genre: 'Pop',
    coverImage: 'https://res.cloudinary.com/demo/image/upload/cover.jpg',
    audioUrl: 'https://example.com/track.mp3',
    externalUrl: 'https://music.example.com/track',
    externalLinks: [
      { label: 'Spotify', url: 'https://open.spotify.com/track/example' },
      { label: 'Bandcamp', url: 'https://artist.bandcamp.com/track/example' },
    ],
    duration: 120,
  })

  assert.equal(song.coverSource, 'cloudinary')
  assert.equal(song.externalLinks.length, 2)
  await assert.doesNotReject(song.validate())

  const songWithExternalCover = new Song({
    title: 'Remote cover track',
    artist: 'Sample artist',
    genre: 'Pop',
    coverImage: 'https://images.example.com/cover.jpg',
    coverSource: 'external',
    audioUrl: 'https://example.com/track.mp3',
    duration: 120,
  })

  await assert.doesNotReject(songWithExternalCover.validate())

  const songWithoutCover = new Song({
    title: 'No cover track',
    artist: 'Sample artist',
    genre: 'Pop',
    coverSource: 'none',
    audioUrl: 'https://media.example.com/track.mp3',
    audioSource: 'external',
    duration: 0,
  })

  assert.equal(songWithoutCover.coverImage, '')
  assert.deepEqual(songWithoutCover.externalLinks, [])
  await assert.doesNotReject(songWithoutCover.validate())
})

test('Playlist starts with no songs and requires an owner reference', async () => {
  const playlist = new Playlist({
    name: 'Favorites',
    user: new mongoose.Types.ObjectId(),
  })

  assert.deepEqual(playlist.songs, [])
  await assert.doesNotReject(playlist.validate())

  const playlistWithoutOwner = new Playlist({ name: 'No owner' })
  await assert.rejects(playlistWithoutOwner.validate(), (error) => {
    assert.equal(error.errors.user.kind, 'required')
    return true
  })
})
