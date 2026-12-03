import { getSongOnlineLinks, getSpotifyTrackId } from './onlineLinks'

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

export const hasPlayableAudio = (song) =>
  Boolean(
    typeof song?.audioUrl === 'string' &&
      song.audioUrl.trim() &&
      !isSpotifyPageUrl(song.audioUrl),
  )

export const getPlayableSongs = (songs) =>
  Array.isArray(songs) ? songs.filter(hasPlayableAudio) : []

export const getSpotifyEmbedTrackId = (song) => {
  if (hasPlayableAudio(song)) {
    return ''
  }

  const spotifyLink = getSongOnlineLinks(song).find((link) =>
    Boolean(getSpotifyTrackId(link.url)),
  )

  return spotifyLink
    ? getSpotifyTrackId(spotifyLink.url)
    : getSpotifyTrackId(song?.audioUrl ?? '')
}
