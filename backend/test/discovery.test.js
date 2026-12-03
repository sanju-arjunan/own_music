import assert from 'node:assert/strict'
import test from 'node:test'
import { getPreferredGenres } from '../controllers/discoveryController.js'

test('recommendation genres weigh favourites more than recent plays', () => {
  const genres = getPreferredGenres({
    favourites: [{ genre: 'Jazz' }, { genre: ' jazz ' }, { genre: 'Pop' }],
    recentlyPlayed: [
      { song: { genre: 'Jazz' } },
      { song: { genre: 'Rock' } },
      { song: null },
    ],
  })

  assert.deepEqual(genres, ['Jazz', 'Pop', 'Rock'])
})
