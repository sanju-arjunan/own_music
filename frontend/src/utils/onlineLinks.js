export const onlineLinkPlatforms = [
  'Spotify',
  'Apple Music',
  'YouTube',
  'YouTube Music',
  'SoundCloud',
  'Amazon Music',
  'Deezer',
  'Tidal',
  'Bandcamp',
]

export const getSpotifyTrackId = (value) => {
  try {
    const url = new URL(value)
    if (
      url.protocol !== 'https:' ||
      !['open.spotify.com', 'www.open.spotify.com'].includes(url.hostname)
    ) {
      return ''
    }

    return (
      url.pathname.match(/^\/(?:intl-[a-z]{2}\/)?track\/([A-Za-z0-9]+)\/?$/i)?.[1] ??
      ''
    )
  } catch {
    return ''
  }
}

const inferLinkLabel = (value) => {
  try {
    const hostname = new URL(value).hostname.toLowerCase()

    if (hostname.includes('spotify.com')) return 'Spotify'
    if (hostname.includes('music.apple.com')) return 'Apple Music'
    if (hostname === 'youtu.be' || hostname.includes('youtube.com')) return 'YouTube'
    if (hostname.includes('soundcloud.com')) return 'SoundCloud'
    if (hostname.includes('amazon.')) return 'Amazon Music'
    if (hostname.includes('deezer.com')) return 'Deezer'
    if (hostname.includes('tidal.com')) return 'Tidal'
    if (hostname.includes('bandcamp.com')) return 'Bandcamp'
  } catch {
    return 'Listen online'
  }

  return 'Listen online'
}

export const getSongOnlineLinks = (song) => {
  const links = Array.isArray(song?.externalLinks)
    ? song.externalLinks
      .filter(
        (link) =>
          link &&
          typeof link.label === 'string' &&
          typeof link.url === 'string' &&
          link.url.trim(),
      )
      .map((link) => ({ label: link.label.trim(), url: link.url.trim() }))
    : []
  const legacyUrl =
    typeof song?.externalUrl === 'string' ? song.externalUrl.trim() : ''

  if (legacyUrl && !links.some((link) => link.url === legacyUrl)) {
    links.push({ label: inferLinkLabel(legacyUrl), url: legacyUrl })
  }

  const spotifyAudioUrl =
    typeof song?.audioUrl === 'string' && getSpotifyTrackId(song.audioUrl)
      ? song.audioUrl.trim()
      : ''
  if (spotifyAudioUrl && !links.some((link) => link.url === spotifyAudioUrl)) {
    links.push({ label: 'Spotify', url: spotifyAudioUrl })
  }

  return links
}

export const getOnlineLinksError = (links) => {
  if (links.length > 10) {
    return 'Add no more than 10 online links per song.'
  }

  for (const link of links) {
    const label = typeof link.label === 'string' ? link.label.trim() : ''
    const value = typeof link.url === 'string' ? link.url.trim() : ''

    if (!label || !value) {
      return 'Complete or remove each online link before saving.'
    }

    if (label.length > 60 || value.length > 2048) {
      return 'Link names must be 60 characters or fewer and URLs 2048 characters or fewer.'
    }

    try {
      const url = new URL(value)
      if (
        url.protocol !== 'https:' ||
        !url.hostname ||
        url.username ||
        url.password
      ) {
        return 'Online links must be secure HTTPS URLs.'
      }
    } catch {
      return 'Enter a valid secure HTTPS URL for each online link.'
    }
  }

  return ''
}
