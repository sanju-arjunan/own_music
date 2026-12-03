import { useCallback, useEffect, useMemo, useState } from 'react'
import { ExternalLink, Search, SlidersHorizontal } from 'lucide-react'
import { adminService } from '../../services/adminService'
import { getApiErrorMessage } from '../../services/api'
import OnlineLinksEditor from './OnlineLinksEditor'
import {
  getOnlineLinksError,
  getSongOnlineLinks,
} from '../../utils/onlineLinks'
import { hasPlayableAudio } from '../../utils/songPlayback'

const audioTypes =
  'audio/aac,audio/flac,audio/m4a,audio/mp4,audio/mpeg,audio/ogg,audio/wav,audio/webm,audio/x-wav,audio/x-m4a'
const imageTypes = 'image/avif,image/jpeg,image/png,image/webp'
const audioTypeSet = new Set(audioTypes.split(','))
const imageTypeSet = new Set(imageTypes.split(','))

const formatDuration = (duration) => {
  const minutes = Math.floor(duration / 60)
  const seconds = Math.floor(duration % 60)
  return `${minutes}:${seconds.toString().padStart(2, '0')}`
}

function SongManagement({ refreshKey, onSongDeleted }) {
  const [songs, setSongs] = useState([])
  const [songSearch, setSongSearch] = useState('')
  const [genreFilter, setGenreFilter] = useState('')
  const [sortBy, setSortBy] = useState('newest')
  const [editingSongId, setEditingSongId] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [activeSongId, setActiveSongId] = useState('')
  const [isUploadingFiles, setIsUploadingFiles] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [onlineLinks, setOnlineLinks] = useState([])
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [isWarning, setIsWarning] = useState(false)
  const visibleSongs = useMemo(() => {
    const searchTerm = songSearch.trim().toLocaleLowerCase()
    const filteredSongs = songs.filter((song) => {
      const matchesSearch = !searchTerm ||
        [song.title, song.artist, song.album, song.genre]
          .filter(Boolean)
          .some((value) => value.toLocaleLowerCase().includes(searchTerm))
      const matchesGenre = !genreFilter || song.genre === genreFilter
      return matchesSearch && matchesGenre
    })

    return filteredSongs.sort((first, second) => {
      if (sortBy === 'popular') {
        return (second.playCount ?? 0) - (first.playCount ?? 0)
      }

      if (sortBy === 'title') {
        return first.title.localeCompare(second.title)
      }

      return new Date(second.createdAt ?? 0) - new Date(first.createdAt ?? 0)
    })
  }, [genreFilter, songSearch, sortBy, songs])
  const genres = useMemo(
    () => [...new Set(songs.map((song) => song.genre).filter(Boolean))]
      .sort((first, second) => first.localeCompare(second)),
    [songs],
  )

  const loadSongs = useCallback(async () => {
    try {
      const { songs: loadedSongs } = await adminService.getSongs()
      setSongs(loadedSongs)
      setError('')
    } catch (loadError) {
      setError(getApiErrorMessage(loadError))
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    let isMounted = true
    const controller = new AbortController()

    const loadInitialSongs = async () => {
      try {
        const { songs: loadedSongs } = await adminService.getSongs({
          signal: controller.signal,
        })
        if (isMounted) {
          setSongs(loadedSongs)
          setError('')
        }
      } catch (loadError) {
        if (isMounted) {
          setError(getApiErrorMessage(loadError))
        }
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    loadInitialSongs()

    return () => {
      isMounted = false
      controller.abort()
    }
  }, [refreshKey])

  const handleRefresh = () => {
    setIsLoading(true)
    loadSongs()
  }

  const handleUpdate = async (event, songId) => {
    event.preventDefault()
    setError('')
    setMessage('')

    const formData = new FormData(event.currentTarget)
    const linksError = getOnlineLinksError(onlineLinks)
    if (linksError) {
      setError(linksError)
      return
    }
    formData.set('externalLinks', JSON.stringify(onlineLinks))

    for (const fieldName of ['audioFile', 'coverFile']) {
      const file = formData.get(fieldName)
      if (!(file instanceof File) || !file.name) {
        formData.delete(fieldName)
        continue
      }

      const isAudio = fieldName === 'audioFile'
      const acceptedTypes = isAudio ? audioTypeSet : imageTypeSet
      const maxBytes = (isAudio ? 100 : 10) * 1024 * 1024
      if (!acceptedTypes.has(file.type)) {
        setError(`${isAudio ? 'Audio' : 'Cover image'} file type is not supported.`)
        return
      }
      if (file.size > maxBytes) {
        setError(`${isAudio ? 'Audio' : 'Cover image'} must be ${isAudio ? '100 MB' : '10 MB'} or smaller.`)
        return
      }
    }

    const hasFiles = formData.has('audioFile') || formData.has('coverFile')
    setActiveSongId(songId)
    setIsUploadingFiles(hasFiles)
    setUploadProgress(0)

    try {
      const result = await adminService.updateSong(
        songId,
        formData,
        (progress) => setUploadProgress(progress),
      )
      setEditingSongId(null)
      setMessage(result.message)
      setIsWarning(result.cleanupWarning)
      await loadSongs()
    } catch (updateError) {
      setError(getApiErrorMessage(updateError))
    } finally {
      setActiveSongId('')
      setIsUploadingFiles(false)
      setUploadProgress(0)
    }
  }

  const handleDelete = async (song) => {
    const confirmed = window.confirm(
      `Permanently delete "${song.title}" and remove it from playlists and favourites?`,
    )

    if (!confirmed) {
      return
    }

    setError('')
    setMessage('')
    setActiveSongId(song._id)

    try {
      const result = await adminService.deleteSong(song._id)
      setMessage(result.message)
      setIsWarning(result.cleanupWarning)
      await loadSongs()
      await onSongDeleted()
    } catch (deleteError) {
      setError(getApiErrorMessage(deleteError))
    } finally {
      setActiveSongId('')
    }
  }

  return (
    <section id="manage-songs" className="ui-panel mt-8 scroll-mt-6 p-5 sm:p-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9ef0b8]">Library operations</p>
          <h2 className="mt-1 text-xl font-bold sm:text-2xl">Manage songs</h2>
          <p className="mt-2 text-sm text-gray-400">
            Edit song details or permanently remove a song and its saved references.
          </p>
        </div>
        <button
          type="button"
          onClick={handleRefresh}
          disabled={isLoading}
          className="rounded-full border border-white/15 px-4 py-2 text-sm font-semibold transition hover:border-white/50 hover:bg-white/5 disabled:opacity-60"
        >
          Refresh
        </button>
      </div>

      {error && <p className="mt-4 rounded-xl border border-red-400/20 bg-red-400/5 px-4 py-3 text-sm text-red-300" role="alert">{error}</p>}
      {message && (
        <p
          className={`mt-4 rounded-xl border px-4 py-3 text-sm ${isWarning ? 'border-amber-300/20 bg-amber-300/5 text-amber-200' : 'border-[#1ed760]/20 bg-[#1ed760]/5 text-[#9ef0b8]'}`}
          role="status"
        >
          {message}
        </p>
      )}
      {!isLoading && songs.length > 0 && (
        <div className="mt-5 grid gap-3 sm:grid-cols-[minmax(14rem,1fr)_auto_auto]">
          <label className="relative block">
            <span className="sr-only">Search catalog songs</span>
            <Search size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" aria-hidden="true" />
            <input
              type="search"
              value={songSearch}
              onChange={(event) => setSongSearch(event.target.value)}
              placeholder="Search title, artist, album, or genre"
              className="w-full rounded-xl border border-white/10 bg-[#101310] py-3 pl-11 pr-4 text-sm outline-none transition placeholder:text-gray-500 focus:border-[#86efac]/60"
            />
          </label>
          <label className="relative">
            <span className="sr-only">Filter by genre</span>
            <SlidersHorizontal size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" aria-hidden="true" />
            <select
              value={genreFilter}
              onChange={(event) => setGenreFilter(event.target.value)}
              className="w-full appearance-none rounded-xl border border-white/10 bg-[#101310] py-3 pl-9 pr-8 text-sm text-gray-200 outline-none focus:border-[#86efac]/60"
            >
              <option value="">All genres</option>
              {genres.map((genre) => <option key={genre} value={genre}>{genre}</option>)}
            </select>
          </label>
          <label>
            <span className="sr-only">Sort catalog songs</span>
            <select
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#101310] px-4 py-3 text-sm text-gray-200 outline-none focus:border-[#86efac]/60"
            >
              <option value="newest">Newest first</option>
              <option value="popular">Most played</option>
              <option value="title">Title A–Z</option>
            </select>
          </label>
        </div>
      )}
      {isLoading && <p className="mt-5 rounded-xl border border-white/5 bg-black/10 p-4 text-sm text-gray-400" role="status">Loading songs…</p>}
      {!isLoading && songs.length === 0 && (
        <p className="mt-5 rounded-xl border border-dashed border-white/10 bg-black/10 p-5 text-sm text-gray-400">No songs have been uploaded yet.</p>
      )}

      {!isLoading && songs.length > 0 && visibleSongs.length === 0 && (
        <p className="mt-5 rounded-xl border border-dashed border-white/10 bg-black/10 p-5 text-sm text-gray-400">
          No catalog tracks match “{songSearch}”.
        </p>
      )}
      {!isLoading && visibleSongs.length > 0 && (
        <p className="mt-4 text-xs text-gray-500">
          Showing {visibleSongs.length} of {songs.length} {songs.length === 1 ? 'track' : 'tracks'}
        </p>
      )}

      <div className="mt-5 space-y-3">
        {visibleSongs.map((song) => (
          <article key={song._id} className="rounded-2xl border border-white/5 bg-black/10 p-4 transition hover:border-white/10 sm:p-5">
            {editingSongId === song._id ? (
              <form
                className="space-y-4"
                encType="multipart/form-data"
                onSubmit={(event) => handleUpdate(event, song._id)}
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="text-sm font-medium">
                    Title
                    <input
                      name="title"
                      required
                      maxLength={200}
                      defaultValue={song.title}
                      className="ui-field mt-2"
                    />
                  </label>
                  <label className="text-sm font-medium">
                    Artist
                    <input
                      name="artist"
                      required
                      maxLength={150}
                      defaultValue={song.artist}
                      className="ui-field mt-2"
                    />
                  </label>
                  <label className="text-sm font-medium">
                    Album
                    <input
                      name="album"
                      maxLength={150}
                      defaultValue={song.album}
                      className="ui-field mt-2"
                    />
                  </label>
                  <label className="text-sm font-medium">
                    Genre
                    <input
                      name="genre"
                      required
                      maxLength={80}
                      defaultValue={song.genre}
                      className="ui-field mt-2"
                    />
                  </label>
                  <div className="sm:col-span-2">
                    <OnlineLinksEditor
                      links={onlineLinks}
                      onChange={setOnlineLinks}
                    />
                  </div>
                  <label className="text-sm font-medium">
                    Replace audio with a direct HTTPS URL (optional)
                    <input
                      name="audioUrl"
                      type="url"
                      maxLength={2048}
                      placeholder="https://cdn.example.com/track.mp3"
                      className="ui-field mt-2"
                    />
                    <span className="mt-2 block text-xs text-gray-500">
                      Leave blank to keep the current audio. Use this or an audio file, not both.
                    </span>
                  </label>
                  <label className="text-sm font-medium">
                    Replace audio file (optional, max 100 MB)
                    <input
                      name="audioFile"
                      type="file"
                      accept={audioTypes}
                      className="mt-2 block w-full rounded-xl border border-white/10 bg-[#101310] p-3 text-sm text-gray-300 file:mr-3 file:rounded-full file:border-0 file:bg-white/10 file:px-3 file:py-2 file:font-semibold file:text-white hover:file:bg-white/15"
                    />
                  </label>
                  <label className="text-sm font-medium">
                    Replace cover image (optional, max 10 MB)
                    <input
                      name="coverFile"
                      type="file"
                      accept={imageTypes}
                      className="mt-2 block w-full rounded-xl border border-white/10 bg-[#101310] p-3 text-sm text-gray-300 file:mr-3 file:rounded-full file:border-0 file:bg-white/10 file:px-3 file:py-2 file:font-semibold file:text-white hover:file:bg-white/15"
                    />
                  </label>
                </div>
                {isUploadingFiles && activeSongId === song._id && (
                  <div aria-live="polite">
                    <div className="mb-2 flex justify-between text-xs text-gray-400">
                      <span>Uploading replacement files</span>
                      <span>{uploadProgress}%</span>
                    </div>
                    <progress
                      value={uploadProgress}
                      max="100"
                      aria-label="Song replacement upload progress"
                      className="h-2 w-full accent-[#1ed760]"
                    />
                  </div>
                )}
                <div className="flex flex-wrap gap-3">
                  <button
                    type="submit"
                    disabled={activeSongId === song._id}
                    className="ui-button-primary py-2.5"
                  >
                    {activeSongId === song._id ? (isUploadingFiles ? 'Uploading…' : 'Saving…') : 'Save changes'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingSongId(null)}
                    disabled={activeSongId === song._id}
                    className="rounded-full border border-white/15 px-5 py-2.5 font-semibold transition hover:bg-white/5 disabled:opacity-60"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <img
                  src={song.coverImage || '/default-cover.svg'}
                  alt=""
                  className="h-16 w-16 rounded-xl object-cover shadow-md shadow-black/30"
                />
                <div className="min-w-0 flex-1">
                  <h3 className="truncate font-semibold">{song.title}</h3>
                  <p className="truncate text-sm text-gray-400">
                    {song.artist} · {song.album || 'Single'} · {song.genre}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-gray-500">
                    <span>
                      {hasPlayableAudio(song) ? formatDuration(song.duration) : 'No audio'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{new Intl.NumberFormat().format(song.playCount ?? 0)} plays</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {!hasPlayableAudio(song)
                        ? 'No in-app audio'
                        : song.audioSource === 'external'
                          ? 'Direct audio URL'
                          : 'Uploaded audio'}
                    </span>
                  </div>
                  {getSongOnlineLinks(song).length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {getSongOnlineLinks(song).map((link) => (
                        <a
                          key={`${link.label}-${link.url}`}
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9ef0b8] transition hover:text-white"
                        >
                          {link.label}
                          <ExternalLink size={13} aria-hidden="true" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setError('')
                      setMessage('')
                      setOnlineLinks(getSongOnlineLinks(song))
                      setEditingSongId(song._id)
                    }}
                    disabled={activeSongId === song._id}
                    className="rounded-full border border-white/15 px-4 py-2 text-sm font-semibold transition hover:border-[#1ed760]/50 hover:text-[#9ef0b8] disabled:opacity-60"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(song)}
                    disabled={activeSongId === song._id}
                    className="rounded-full border border-red-400/25 px-4 py-2 text-sm font-semibold text-red-300 transition hover:border-red-300 hover:bg-red-400/5 disabled:opacity-60"
                  >
                    {activeSongId === song._id ? 'Deleting…' : 'Delete'}
                  </button>
                </div>
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  )
}

export default SongManagement
