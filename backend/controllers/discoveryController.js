import Song from '../models/Song.js'

const songLimit = 10
const collectionLimit = 6
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export const getPreferredGenres = (user) => {
  const genreWeights = new Map()
  const addGenre = (song, weight) => {
    const genre = song?.genre?.trim()
    if (!genre) {
      return
    }

    const key = genre.toLocaleLowerCase()
    const existing = genreWeights.get(key)
    genreWeights.set(key, {
      name: existing?.name ?? genre,
      weight: (existing?.weight ?? 0) + weight,
    })
  }

  for (const song of user.favourites ?? []) {
    addGenre(song, 2)
  }

  for (const play of user.recentlyPlayed ?? []) {
    addGenre(play.song, 1)
  }

  return [...genreWeights.values()]
    .sort(
      (first, second) =>
        second.weight - first.weight || first.name.localeCompare(second.name),
    )
    .slice(0, 3)
    .map(({ name }) => name)
}

const getPopularArtists = () =>
  Song.aggregate([
    { $sort: { playCount: -1, createdAt: -1 } },
    {
      $group: {
        _id: '$artist',
        coverImage: { $first: '$coverImage' },
        songCount: { $sum: 1 },
        playCount: { $sum: { $ifNull: ['$playCount', 0] } },
      },
    },
    { $sort: { playCount: -1, songCount: -1, _id: 1 } },
    { $limit: collectionLimit },
    {
      $project: {
        _id: 0,
        name: '$_id',
        coverImage: 1,
        songCount: 1,
        playCount: 1,
      },
    },
  ])

const getPopularAlbums = () =>
  Song.aggregate([
    { $match: { album: { $type: 'string', $ne: '' } } },
    { $sort: { playCount: -1, createdAt: -1 } },
    {
      $group: {
        _id: { name: '$album', artist: '$artist' },
        coverImage: { $first: '$coverImage' },
        songCount: { $sum: 1 },
        playCount: { $sum: { $ifNull: ['$playCount', 0] } },
      },
    },
    { $sort: { playCount: -1, songCount: -1, '_id.name': 1 } },
    { $limit: collectionLimit },
    {
      $project: {
        _id: 0,
        name: '$_id.name',
        artist: '$_id.artist',
        coverImage: 1,
        songCount: 1,
        playCount: 1,
      },
    },
  ])

export const getMusicDiscovery = async (request, response) => {
  const user = await request.user.populate([
    { path: 'favourites', select: 'genre' },
    { path: 'recentlyPlayed.song', select: 'genre' },
  ])
  const excludedSongIds = new Set()

  for (const song of user.favourites) {
    if (song) {
      excludedSongIds.add(song._id.toString())
    }
  }

  for (const play of user.recentlyPlayed) {
    if (play.song) {
      excludedSongIds.add(play.song._id.toString())
    }
  }

  const genres = getPreferredGenres(user)
  const excludedIds = [...excludedSongIds]
  const recommendationFilter = {}

  if (genres.length > 0) {
    recommendationFilter.$or = genres.map((genre) => ({
      genre: { $regex: `^${escapeRegex(genre)}$`, $options: 'i' },
    }))
  }

  if (excludedIds.length > 0) {
    recommendationFilter._id = { $nin: excludedIds }
  }

  const [trendingSongs, popularArtists, popularAlbums] = await Promise.all([
    Song.find()
      .sort({ lastPlayedAt: -1, playCount: -1, createdAt: -1 })
      .limit(songLimit)
      .lean(),
    getPopularArtists(),
    getPopularAlbums(),
  ])

  let recommendedSongs = await Song.find(recommendationFilter)
    .sort({ playCount: -1, lastPlayedAt: -1, createdAt: -1 })
    .limit(songLimit)
    .lean()

  if (recommendedSongs.length === 0 && genres.length > 0) {
    const fallbackFilter =
      excludedIds.length > 0 ? { _id: { $nin: excludedIds } } : {}
    recommendedSongs = await Song.find(fallbackFilter)
      .sort({ playCount: -1, lastPlayedAt: -1, createdAt: -1 })
      .limit(songLimit)
      .lean()
  }

  return response.json({
    trendingSongs,
    recommendedSongs,
    popularArtists,
    popularAlbums,
  })
}
