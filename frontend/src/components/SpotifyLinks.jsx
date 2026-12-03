import { ExternalLink } from 'lucide-react'
import {
  getSpotifyArtistSearchUrl,
  getSpotifyTrackSearchUrl,
} from '../utils/spotifyLinks'

export function SpotifyArtistLink({ artist, className = '' }) {
  const href = getSpotifyArtistSearchUrl(artist)

  if (!href) {
    return null
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Find ${artist} on Spotify`}
      title={`Find ${artist} on Spotify`}
      className={`inline-flex min-w-0 items-center gap-1 transition hover:text-[#9ef0b8] ${className}`}
    >
      <span className="truncate">{artist}</span>
      <ExternalLink size={12} className="shrink-0 opacity-60" aria-hidden="true" />
    </a>
  )
}

export function SpotifyTrackLink({ song, className = '' }) {
  const href = getSpotifyTrackSearchUrl(song)

  if (!href) {
    return null
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Find ${song.title} by ${song.artist} on Spotify`}
      title={`Find ${song.title} by ${song.artist} on Spotify`}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-1 text-xs font-semibold text-gray-400 transition hover:bg-[#1ed760]/10 hover:text-[#9ef0b8] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#86efac] ${className}`}
    >
      <ExternalLink size={13} aria-hidden="true" />
      <span>Spotify</span>
    </a>
  )
}
