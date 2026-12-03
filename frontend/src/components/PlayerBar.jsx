import {
  Music2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
} from 'lucide-react'
import { usePlayer } from '../context/usePlayer'
import { formatDuration } from '../utils/formatDuration'
import { getSpotifyEmbedTrackId } from '../utils/songPlayback'
import { SpotifyArtistLink } from './SpotifyLinks'

function PlayerBar() {
  const {
    queue,
    currentIndex,
    currentSong,
    isPlaying,
    currentTime,
    duration,
    volume,
    isShuffle,
    repeatMode,
    playerError,
    togglePlayPause,
    skipNext,
    skipPrevious,
    seekTo,
    changeVolume,
    toggleShuffle,
    cycleRepeatMode,
  } = usePlayer()
  const trackDuration = duration || currentSong?.duration || 0
  const spotifyTrackId = getSpotifyEmbedTrackId(currentSong)

  return (
    <aside
      aria-label="Persistent music player"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#101310]/95 px-3 py-3 text-white shadow-[0_-16px_50px_rgba(0,0,0,0.4)] backdrop-blur-2xl sm:px-6 sm:py-4"
    >
      {spotifyTrackId ? (
        <div className="mx-auto w-full max-w-7xl">
          <iframe
            title={`Listen to ${currentSong.title} on Spotify`}
            src={`https://open.spotify.com/embed/track/${spotifyTrackId}?utm_source=generator`}
            width="100%"
            height="80"
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
            className="rounded-xl"
          />
          <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-xs text-white/45">
            <span>Press Play in Spotify's player. Sign-in or playback availability may vary.</span>
            <a
              href={`https://open.spotify.com/track/${spotifyTrackId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-[#9ef0b8] hover:text-white"
            >
              Open in Spotify
            </a>
          </div>
        </div>
      ) : (
        <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 md:grid-cols-[minmax(0,1fr)_minmax(280px,2fr)_minmax(120px,1fr)]">
        <div className="col-span-2 flex min-w-0 items-center gap-3 md:col-span-1 md:col-start-1 md:row-start-1">
          {currentSong ? (
            <img
              src={currentSong.coverImage || '/default-cover.svg'}
              alt=""
              className="h-10 w-10 shrink-0 rounded-xl object-cover shadow-md shadow-black/30 sm:h-12 sm:w-12"
            />
          ) : (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-white/10 to-white/[0.03] text-gray-400 sm:h-12 sm:w-12">
              <Music2 aria-hidden="true" size={22} />
            </div>
          )}
          <div className="min-w-0" aria-live="polite">
            <p className="truncate text-sm font-semibold">
              {currentSong?.title || 'Choose a song'}
            </p>
            <p className="truncate text-xs text-gray-400">
              {currentSong?.artist ? (
                <SpotifyArtistLink
                  artist={currentSong.artist}
                  className="text-gray-400"
                />
              ) : (
                'Your player stays here as you navigate'
              )}
            </p>
          </div>
        </div>

        <div className="col-span-2 flex items-center justify-center gap-1 sm:gap-2 md:col-span-1 md:col-start-2 md:row-start-1">
          <button
            type="button"
            onClick={toggleShuffle}
            disabled={!currentSong}
            aria-label="Toggle shuffle"
            aria-pressed={isShuffle}
            className={`rounded-full p-2 transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40 ${
              isShuffle ? 'text-[#1ed760]' : 'text-gray-400 hover:text-white'
            }`}
          >
            <Shuffle aria-hidden="true" size={17} />
          </button>
          <button
            type="button"
            onClick={skipPrevious}
            disabled={!currentSong}
            aria-label="Previous track"
            className="rounded-full p-2 text-gray-300 transition hover:bg-white/5 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            <SkipBack aria-hidden="true" size={19} />
          </button>
          <button
            type="button"
            onClick={togglePlayPause}
            disabled={!currentSong}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[#1ed760] text-black shadow-lg shadow-[#1ed760]/20 transition hover:scale-105 hover:bg-[#31e575] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isPlaying ? (
              <Pause aria-hidden="true" size={18} fill="currentColor" />
            ) : (
              <Play aria-hidden="true" size={18} fill="currentColor" />
            )}
          </button>
          <button
            type="button"
            onClick={skipNext}
            disabled={!currentSong}
            aria-label="Next track"
            className="rounded-full p-2 text-gray-300 transition hover:bg-white/5 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            <SkipForward aria-hidden="true" size={19} />
          </button>
          <button
            type="button"
            onClick={cycleRepeatMode}
            disabled={!currentSong}
            aria-label={`Repeat mode: ${repeatMode}`}
            aria-pressed={repeatMode !== 'off'}
            className={`rounded-full p-2 transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40 ${
              repeatMode !== 'off'
                ? 'text-[#1ed760]'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            {repeatMode === 'one' ? (
              <Repeat1 aria-hidden="true" size={17} />
            ) : (
              <Repeat aria-hidden="true" size={17} />
            )}
          </button>
        </div>

        <div className="col-span-2 flex items-center gap-2 text-xs text-gray-400 md:col-span-1 md:col-start-2 md:row-start-2">
          <span className="w-9 text-right tabular-nums">{formatDuration(currentTime)}</span>
          <input
            type="range"
            min="0"
            max={trackDuration || 1}
            step="0.1"
            value={Math.min(currentTime, trackDuration)}
            onChange={(event) => seekTo(Number(event.target.value))}
            disabled={!currentSong || trackDuration === 0}
            aria-label="Seek through track"
            className="h-1 min-w-0 flex-1 cursor-pointer accent-[#1ed760] disabled:cursor-not-allowed disabled:opacity-50"
          />
          <span className="w-9 tabular-nums">{formatDuration(trackDuration)}</span>
        </div>

        <label className="col-span-2 flex items-center justify-end gap-2 text-gray-400 md:col-span-1 md:col-start-3 md:row-start-1">
          <Volume2 aria-hidden="true" size={17} />
          <span className="sr-only">Volume</span>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={volume}
            onChange={(event) => changeVolume(Number(event.target.value))}
            aria-label="Volume"
            className="spotify-range w-24 sm:w-28"
          />
        </label>

        {currentSong && (
          <p className="col-span-2 hidden text-center text-xs text-gray-500 sm:block md:col-span-3">
            Track {currentIndex + 1} of {queue.length}
          </p>
        )}
        {playerError && (
          <p
            className="col-span-2 text-center text-xs text-red-300 md:col-span-3"
            role="alert"
          >
            {playerError}
          </p>
        )}
        </div>
      )}
    </aside>
  )
}

export default PlayerBar
