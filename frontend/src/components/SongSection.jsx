import { Pause, Play } from 'lucide-react'
import { usePlayer } from '../context/usePlayer'
import { getPlayableSongs } from '../utils/songPlayback'
import SongCard from './SongCard'

function SongSection({
  id,
  title,
  eyebrow,
  description,
  songs,
  isLoading = false,
  error = '',
  emptyMessage,
}) {
  const { isPlaying, queue, selectSong, togglePlayPause } = usePlayer()
  const playableSongs = getPlayableSongs(songs)
  const isSameQueue =
    playableSongs.length > 0 &&
    queue.length === playableSongs.length &&
    playableSongs.every((song, index) => song._id === queue[index]?._id)
  const isPlayingQueue = isSameQueue && isPlaying

  const handlePlayAll = () => {
    if (isSameQueue) {
      togglePlayPause()
      return
    }

    if (playableSongs.length > 0) {
      selectSong(playableSongs[0], playableSongs)
    }
  }

  return (
    <section className="mt-12 sm:mt-16" aria-labelledby={id}>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          {eyebrow && (
            <p className="ui-kicker mb-2">{eyebrow}</p>
          )}
          <h2 id={id} className="text-2xl font-bold tracking-tight sm:text-3xl">
            {title}
          </h2>
          {description && (
            <p className="mt-1.5 text-sm text-white/55">{description}</p>
          )}
        </div>
        {!isLoading && !error && playableSongs.length > 0 && (
          <button
            type="button"
            onClick={handlePlayAll}
            className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-sm font-semibold text-white/80 transition hover:border-[#1ed760]/40 hover:bg-[#1ed760]/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#86efac]"
            aria-label={`${isPlayingQueue ? 'Pause' : 'Play'} all ${title.toLowerCase()}`}
          >
            {isPlayingQueue ? (
              <Pause size={15} fill="currentColor" aria-hidden="true" />
            ) : (
              <Play size={15} fill="currentColor" aria-hidden="true" />
            )}
            {isPlayingQueue ? 'Pause' : 'Play all'}
          </button>
        )}
      </div>

      {isLoading ? (
        <div
          className="-mx-1 flex snap-x gap-4 overflow-x-auto px-1 pb-3"
          role="status"
          aria-label={`Loading ${title.toLowerCase()}`}
        >
          {Array.from({ length: 5 }, (_, index) => (
            <div
              key={index}
              className="w-[min(74vw,13.5rem)] shrink-0 animate-pulse snap-start rounded-2xl border border-white/5 bg-white/[0.035] p-3 sm:w-56"
            >
              <div className="aspect-square rounded-xl bg-white/[0.06]" />
              <div className="mt-4 h-4 w-3/4 rounded bg-white/[0.08]" />
              <div className="mt-2 h-3 w-1/2 rounded bg-white/[0.05]" />
            </div>
          ))}
          <span className="sr-only">Loading songs…</span>
        </div>
      ) : error ? (
        <p
          className="rounded-2xl border border-red-400/15 bg-red-400/[0.04] p-4 text-sm text-red-200"
          role="alert"
        >
          {error}
        </p>
      ) : songs.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-5 py-6 text-sm text-white/55">
          {emptyMessage}
        </p>
      ) : (
        <ul
          aria-label={`${title} songs`}
          className="-mx-1 flex snap-x gap-4 overflow-x-auto px-1 pb-4"
        >
          {songs.map((song) => (
            <li
              key={song._id}
              className="w-[min(74vw,13.5rem)] shrink-0 snap-start sm:w-56"
            >
              <SongCard song={song} songs={songs} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default SongSection
