const spotifySearchUrl = (query) =>
  `https://open.spotify.com/search/${encodeURIComponent(query)}`

export const getSpotifyTrackSearchUrl = (song) => {
  const searchTerm = [song?.title, song?.artist]
    .filter((value) => typeof value === 'string' && value.trim())
    .map((value) => value.trim())
    .join(' ')

  return searchTerm ? spotifySearchUrl(searchTerm) : ''
}

export const getSpotifyArtistSearchUrl = (artist) => {
  const searchTerm = typeof artist === 'string' ? artist.trim() : ''
  return searchTerm ? spotifySearchUrl(`artist:${searchTerm}`) : ''
}
