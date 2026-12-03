import { formatDuration } from '../utils/formatDuration'
import { usePlayer } from '../context/usePlayer'
import { ExternalLink, Heart, Pause, Play } from 'lucide-react'
import { useState } from 'react'
import { useFavourites } from '../context/useFavourites'
import { getApiErrorMessage } from '../services/api'
import { SpotifyArtistLink, SpotifyTrackLink } from './SpotifyLinks'
import { getSongOnlineLinks } from '../utils/onlineLinks'
import {
  getPlayableSongs,
  getSpotifyEmbedTrackId,
  hasPlayableAudio,
} from '../utils/songPlayback'

function SongCard({ song, songs, extraActions = null }) {
  const { currentSong, isPlaying, selectSong, togglePlayPause } = usePlayer()
  const {
    isFavourite,
    isLoading: isLoadingFavourites,
    pendingSongIds,
    toggleFavourite,
  } = useFavourites()
  const [favouriteError, setFavouriteError] = useState('')
  const isSelected = currentSong?._id === song._id
  const isCurrentTrackPlaying = isSelected && isPlaying
  const songIsFavourite = isFavourite(song._id)
  const isTogglingFavourite = pendingSongIds.includes(song._id)
  const onlineLinks = getSongOnlineLinks(song)
  const spotifyTrackId = getSpotifyEmbedTrackId(song)
  const songHasAudio = hasPlayableAudio(song)
  const canPlayInApp = Boolean(songHasAudio || spotifyTrackId)
  const hasSpotifyLink = onlineLinks.some(
    (link) => link.label.toLocaleLowerCase() === 'spotify',
  )

  const handlePlay = () => {
    if (isSelected) {
      if (!songHasAudio) {
        return
      }
      togglePlayPause()
    } else {
      selectSong(
        song,
        songHasAudio ? getPlayableSongs(songs) : [song],
      )
    }
  }

  const handleToggleFavourite = async () => {
    setFavouriteError('')

    try {
      await toggleFavourite(song)
    } catch (error) {
      setFavouriteError(getApiErrorMessage(error))
    }
  }

  return (
    <article className="group min-w-0 rounded-2xl border border-white/5 bg-[#181818]/90 p-3 transition duration-200 hover:-translate-y-1 hover:border-white/10 hover:bg-[#202020] hover:shadow-xl hover:shadow-black/20">
      <div className="relative aspect-square overflow-hidden rounded-xl bg-[#252525]">
        <img
          src={song.coverImage || '/default-cover.svg'}
          alt={`${song.title} cover`}
          loading="lazy"
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-70" />
        {!songHasAudio && (
          <span className="absolute bottom-3 left-3 rounded-full border border-white/15 bg-black/55 px-2.5 py-1 text-[10px] font-semibold text-white/85 backdrop-blur">
            {spotifyTrackId ? 'Spotify player' : 'External listening only'}
          </span>
        )}
        <button
          type="button"
          onClick={handlePlay}
          disabled={!canPlayInApp}
          aria-label={!songHasAudio
            ? spotifyTrackId
              ? isSelected
                ? `Spotify player open for ${song.title}`
                : `Open Spotify player for ${song.title}`
              : `No in-app audio for ${song.title}`
            : isCurrentTrackPlaying
              ? `Pause ${song.title}`
              : isSelected
                ? `Resume ${song.title}`
                : `Play ${song.title}`}
          aria-pressed={isCurrentTrackPlaying || (Boolean(spotifyTrackId) && isSelected)}
          title={!songHasAudio && spotifyTrackId
            ? 'Use the Spotify player in the bar below'
            : !canPlayInApp
              ? 'No in-app audio is available for this listing'
              : undefined}
          className="absolute bottom-3 right-3 flex h-11 w-11 items-center justify-center rounded-full bg-[#1ed760] text-black shadow-lg shadow-black/30 transition hover:scale-105 hover:bg-[#31e575] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:scale-100 sm:translate-y-2 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100 sm:group-focus-within:translate-y-0 sm:group-focus-within:opacity-100"
        >
          {isCurrentTrackPlaying ? (
            <Pause size={18} fill="currentColor" aria-hidden="true" />
          ) : (
            <Play size={18} fill="currentColor" aria-hidden="true" />
          )}
        </button>
      </div>
      <div className="mt-4 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate font-semibold text-white" title={song.title}>
            {song.title}
          </h3>
          <p className="mt-1 truncate text-sm text-gray-400" title={song.artist}>
            <SpotifyArtistLink artist={song.artist} />
            {song.album ? ` · ${song.album}` : ''}
          </p>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="max-w-[8rem] truncate rounded-full bg-white/5 px-2.5 py-1 text-[11px] font-medium text-gray-300">
            {song.genre}
          </span>
          <span className="shrink-0 text-xs text-gray-500">
            {songHasAudio ? formatDuration(song.duration) : 'No audio'}
          </span>
        </div>
        <button
          type="button"
          onClick={handleToggleFavourite}
          disabled={isLoadingFavourites || isTogglingFavourite}
          aria-label={`${songIsFavourite ? 'Remove' : 'Add'} ${song.title} ${songIsFavourite ? 'from' : 'to'} favourites`}
          aria-pressed={songIsFavourite}
          className="shrink-0 rounded-full p-2 text-gray-400 transition hover:bg-white/5 hover:text-[#1ed760] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1ed760] disabled:opacity-50"
        >
          <Heart
            size={18}
            fill={songIsFavourite ? 'currentColor' : 'none'}
            aria-hidden="true"
          />
        </button>
      </div>
      <div className="mt-2 flex min-h-5 flex-wrap items-center gap-x-3 gap-y-1">
        {onlineLinks.map((link) => (
          <a
            key={`${link.label}-${link.url}`}
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Open ${song.title} on ${link.label} (opens in a new tab)`}
            className="inline-flex min-w-0 items-center gap-1.5 truncate text-xs font-medium text-[#9ef0b8] transition hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#86efac]"
          >
            {link.label}
            <ExternalLink size={13} className="shrink-0" aria-hidden="true" />
          </a>
        ))}
        {!hasSpotifyLink && <SpotifyTrackLink song={song} />}
      </div>
      {extraActions}
      {isSelected && spotifyTrackId && !songHasAudio && (
        <p className="mt-2 text-xs font-medium text-[#1ed760]" role="status">
          Use the Spotify player in the bar below.
        </p>
      )}
      {isCurrentTrackPlaying && (
        <p className="mt-2 text-xs font-medium text-[#1ed760]" role="status">
          Now playing
        </p>
      )}
      {favouriteError && (
        <p className="mt-2 text-xs text-red-300" role="alert">
          {favouriteError}
        </p>
      )}
    </article>
  )
}

export default SongCard
