import { useEffect, useMemo, useState } from 'react'
import {
  ArrowRight,
  Clock3,
  Heart,
  ListMusic,
  Music2,
  Search,
  Sparkles,
  X,
} from 'lucide-react'
import SongCard from '../components/SongCard'
import { useAuth } from '../context/useAuth'
import { useFavourites } from '../context/useFavourites'
import { usePlayer } from '../context/usePlayer'
import { useRecentlyPlayed } from '../context/useRecentlyPlayed'
import { getApiErrorMessage } from '../services/api'
import { playlistService } from '../services/playlistService'
import { songService } from '../services/songService'
import { formatDuration } from '../utils/formatDuration'
import { getPlayableSongs } from '../utils/songPlayback'
import AppHeader from '../components/AppHeader'
import {
  SpotifyArtistLink,
  SpotifyTrackLink,
} from '../components/SpotifyLinks'

const requirePlaylist = (playlist) => {
  if (
    !playlist ||
    typeof playlist._id !== 'string' ||
    !Array.isArray(playlist.songs)
  ) {
    throw new Error('The server returned an invalid playlist.')
  }

  return playlist
}

const matchesLibrarySearch = (song, query) => {
  const searchTerm = query.trim().toLocaleLowerCase()
  if (!searchTerm) {
    return true
  }

  return [song.title, song.artist, song.album, song.genre]
    .filter(Boolean)
    .some((value) => value.toLocaleLowerCase().includes(searchTerm))
}

function LibraryPage() {
  const { logout } = useAuth()
  const { favourites, error: favouritesError, isLoading: isLoadingFavourites } =
    useFavourites()
  const {
    recentlyPlayed,
    error: recentlyPlayedError,
    isLoading: isLoadingRecentlyPlayed,
  } = useRecentlyPlayed()
  const { selectSong, clearQueue } = usePlayer()
  const [playlists, setPlaylists] = useState([])
  const [songs, setSongs] = useState([])
  const [librarySearch, setLibrarySearch] = useState('')
  const [selectedPlaylistId, setSelectedPlaylistId] = useState('')
  const [playlistError, setPlaylistError] = useState('')
  const [songsError, setSongsError] = useState('')
  const [actionError, setActionError] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [playlistName, setPlaylistName] = useState('')
  const [playlistDescription, setPlaylistDescription] = useState('')
  const [editingPlaylistId, setEditingPlaylistId] = useState('')
  const [editingName, setEditingName] = useState('')
  const [confirmDeleteId, setConfirmDeleteId] = useState('')
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  useEffect(() => {
    let isMounted = true
    const controller = new AbortController()

    const loadLibrary = async () => {
      const [playlistResult, songResult] = await Promise.allSettled([
        playlistService.getPlaylists({ signal: controller.signal }),
        songService.getSongs({ signal: controller.signal }),
      ])

      if (!isMounted) {
        return
      }

      if (playlistResult.status === 'fulfilled') {
        const savedPlaylists = playlistResult.value.playlists
        setPlaylists(savedPlaylists)
        setSelectedPlaylistId(savedPlaylists[0]?._id ?? '')
      } else {
        setPlaylistError(getApiErrorMessage(playlistResult.reason))
      }

      if (songResult.status === 'fulfilled') {
        setSongs(songResult.value.songs)
      } else {
        setSongsError(getApiErrorMessage(songResult.reason))
      }

      setIsLoading(false)
    }

    loadLibrary()

    return () => {
      isMounted = false
      controller.abort()
    }
  }, [])

  const selectedPlaylist = useMemo(
    () => playlists.find((playlist) => playlist._id === selectedPlaylistId),
    [playlists, selectedPlaylistId],
  )

  const availableSongs = useMemo(() => {
    const playlistSongIds = new Set(
      selectedPlaylist?.songs.map((song) => song._id) ?? [],
    )
    return songs.filter((song) => !playlistSongIds.has(song._id))
  }, [selectedPlaylist, songs])

  const visibleFavourites = useMemo(
    () => favourites.filter((song) => matchesLibrarySearch(song, librarySearch)),
    [favourites, librarySearch],
  )
  const visibleRecentlyPlayed = useMemo(
    () =>
      recentlyPlayed.filter((song) =>
        matchesLibrarySearch(song, librarySearch),
      ),
    [librarySearch, recentlyPlayed],
  )
  const visiblePlaylistSongs = useMemo(
    () =>
      (selectedPlaylist?.songs ?? []).filter((song) =>
        matchesLibrarySearch(song, librarySearch),
      ),
    [librarySearch, selectedPlaylist],
  )
  const playableFavourites = useMemo(
    () => getPlayableSongs(visibleFavourites),
    [visibleFavourites],
  )
  const playableRecentlyPlayed = useMemo(
    () => getPlayableSongs(visibleRecentlyPlayed),
    [visibleRecentlyPlayed],
  )
  const playablePlaylistSongs = useMemo(
    () => getPlayableSongs(visiblePlaylistSongs),
    [visiblePlaylistSongs],
  )
  const visibleAvailableSongs = useMemo(
    () =>
      availableSongs.filter((song) =>
        matchesLibrarySearch(song, librarySearch),
      ),
    [availableSongs, librarySearch],
  )
  const songsInPlaylists = useMemo(
    () =>
      playlists.reduce(
        (total, playlist) => total + playlist.songs.length,
        0,
      ),
    [playlists],
  )

  const replacePlaylist = (responsePlaylist) => {
    const updatedPlaylist = requirePlaylist(responsePlaylist)
    setPlaylists((current) =>
      current.map((playlist) =>
        playlist._id === updatedPlaylist._id ? updatedPlaylist : playlist,
      ),
    )
  }

  const handleCreatePlaylist = async (event) => {
    event.preventDefault()
    setActionError('')
    setIsSaving(true)

    try {
      const { playlist } = await playlistService.createPlaylist({
        name: playlistName,
        description: playlistDescription,
      })
      const createdPlaylist = requirePlaylist(playlist)
      setPlaylists((current) => [createdPlaylist, ...current])
      setSelectedPlaylistId(createdPlaylist._id)
      setPlaylistName('')
      setPlaylistDescription('')
    } catch (error) {
      setActionError(getApiErrorMessage(error))
    } finally {
      setIsSaving(false)
    }
  }

  const handleRenamePlaylist = async (event, playlistId) => {
    event.preventDefault()
    setActionError('')
    setIsSaving(true)

    try {
      const { playlist } = await playlistService.updatePlaylist(playlistId, {
        name: editingName,
      })
      replacePlaylist(playlist)
      setEditingPlaylistId('')
      setEditingName('')
    } catch (error) {
      setActionError(getApiErrorMessage(error))
    } finally {
      setIsSaving(false)
    }
  }

  const handleDeletePlaylist = async (playlistId) => {
    setActionError('')
    setIsSaving(true)

    try {
      await playlistService.deletePlaylist(playlistId)
      setPlaylists((current) =>
        current.filter((playlist) => playlist._id !== playlistId),
      )
      if (selectedPlaylistId === playlistId) {
        const nextPlaylist = playlists.find((playlist) => playlist._id !== playlistId)
        setSelectedPlaylistId(nextPlaylist?._id ?? '')
      }
      setConfirmDeleteId('')
    } catch (error) {
      setActionError(getApiErrorMessage(error))
    } finally {
      setIsSaving(false)
    }
  }

  const handleAddSong = async (songId) => {
    if (!selectedPlaylist) {
      return
    }

    setActionError('')
    setIsSaving(true)

    try {
      const { playlist } = await playlistService.addSong(
        selectedPlaylist._id,
        songId,
      )
      replacePlaylist(playlist)
    } catch (error) {
      setActionError(getApiErrorMessage(error))
    } finally {
      setIsSaving(false)
    }
  }

  const handleRemoveSong = async (songId) => {
    if (!selectedPlaylist) {
      return
    }

    setActionError('')
    setIsSaving(true)

    try {
      const { playlist } = await playlistService.removeSong(
        selectedPlaylist._id,
        songId,
      )
      replacePlaylist(playlist)
    } catch (error) {
      setActionError(getApiErrorMessage(error))
    } finally {
      setIsSaving(false)
    }
  }

  const handleLogout = async () => {
    setActionError('')
    setIsLoggingOut(true)

    try {
      await logout()
      clearQueue()
    } catch (error) {
      setActionError(getApiErrorMessage(error))
    } finally {
      setIsLoggingOut(false)
    }
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(ellipse_at_top,_#19382b_0%,_#121212_45%)] px-4 pb-56 pt-5 text-white sm:px-8 sm:pb-36 sm:pt-7">
      <div className="mx-auto max-w-7xl">
        <AppHeader activePage="library">
          <button
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="rounded-full border border-white/15 px-4 py-2 text-sm font-semibold transition hover:border-white/50 hover:bg-white/5 disabled:opacity-60"
          >
            {isLoggingOut ? 'Signing out…' : 'Sign out'}
          </button>
        </AppHeader>

        <section className="relative mt-8 overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-br from-[#1c5537] via-[#17402f] to-[#13251d] shadow-2xl shadow-black/30">
          <div className="pointer-events-none absolute -right-20 -top-32 h-96 w-96 rounded-full bg-[#1ed760]/15 blur-3xl" />
          <div className="relative grid gap-8 p-6 sm:p-9 lg:grid-cols-[1fr_auto] lg:items-end lg:p-12">
            <div className="max-w-3xl">
              <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#c5f5d6]">
                <Sparkles size={14} aria-hidden="true" />
                Your personal collection
              </p>
              <h1 className="mt-5 text-4xl font-black tracking-tight sm:text-5xl">
                Your music.
                <span className="block text-[#9ef0b8]">All in one place.</span>
              </h1>
              <p className="mt-4 max-w-xl text-sm leading-6 text-white/75 sm:text-base">
                Keep your favourites close, pick up where you left off, and
                build playlists for every moment.
              </p>
            </div>
            <a
              href="#playlists"
              className="inline-flex w-fit items-center gap-2 rounded-full bg-[#1ed760] px-5 py-3 text-sm font-bold text-black transition hover:scale-[1.02] hover:bg-[#31e575] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Build a playlist
              <ArrowRight size={17} aria-hidden="true" />
            </a>
          </div>
          <div className="relative grid grid-cols-2 gap-3 border-t border-white/10 bg-black/10 p-4 sm:grid-cols-4 sm:gap-4 sm:p-6">
            {[
              {
                label: 'Favourite tracks',
                value: isLoadingFavourites ? '—' : favourites.length,
                icon: Heart,
              },
              {
                label: 'Recently played',
                value: isLoadingRecentlyPlayed ? '—' : recentlyPlayed.length,
                icon: Clock3,
              },
              {
                label: 'Playlists',
                value: isLoading ? '—' : playlists.length,
                icon: ListMusic,
              },
              {
                label: 'Tracks collected',
                value: isLoading ? '—' : songsInPlaylists,
                icon: Music2,
              },
            ].map(({ label, value, icon: Icon }) => (
              <div
                key={label}
                className="rounded-2xl border border-white/10 bg-white/5 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-white/65">{label}</p>
                  <Icon size={16} className="text-[#9ef0b8]" aria-hidden="true" />
                </div>
                <p className="mt-2 text-2xl font-bold tabular-nums">{value}</p>
              </div>
            ))}
          </div>
        </section>

        <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
          <label className="relative block">
            <span className="sr-only">Search your library</span>
            <Search
              size={18}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={librarySearch}
              onChange={(event) => setLibrarySearch(event.target.value)}
              placeholder="Search songs, artists, albums, or genres"
              className="w-full rounded-2xl border border-white/10 bg-[#181818]/90 py-3.5 pl-11 pr-12 text-sm text-white outline-none transition placeholder:text-gray-500 focus:border-[#1ed760]/60 focus:ring-2 focus:ring-[#1ed760]/15"
            />
            {librarySearch && (
              <button
                type="button"
                onClick={() => setLibrarySearch('')}
                aria-label="Clear library search"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-2 text-gray-400 transition hover:bg-white/10 hover:text-white"
              >
                <X size={16} aria-hidden="true" />
              </button>
            )}
          </label>
          <nav
            aria-label="Library sections"
            className="flex gap-2 overflow-x-auto pb-1"
          >
            {[
              ['#favourites', 'Favourites'],
              ['#recently-played', 'Recently played'],
              ['#playlists', 'Playlists'],
            ].map(([href, label]) => (
              <a
                key={href}
                href={href}
                className="shrink-0 rounded-full border border-white/10 bg-white/5 px-4 py-2.5 text-xs font-semibold text-gray-300 transition hover:border-white/20 hover:bg-white/10 hover:text-white"
              >
                {label}
              </a>
            ))}
          </nav>
        </div>

        {(actionError ||
          playlistError ||
          songsError ||
          favouritesError ||
          recentlyPlayedError) && (
          <div className="mt-6 space-y-2" role="alert">
            {[
              actionError,
              playlistError,
              songsError,
              favouritesError,
              recentlyPlayedError,
            ]
              .filter(Boolean)
              .map((message) => (
                <p
                  key={message}
                  className="rounded-xl border border-red-400/20 bg-red-400/5 px-4 py-3 text-sm text-red-300"
                >
                  {message}
                </p>
              ))}
          </div>
        )}

        <section
          id="favourites"
          className="mt-12 scroll-mt-6"
          aria-labelledby="favourites-heading"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#1ed760]">
                Saved for later
              </p>
              <h2 id="favourites-heading" className="mt-2 text-2xl font-bold">
                Favourite songs
              </h2>
              <p className="mt-1 text-sm text-gray-400">
                {librarySearch
                  ? `${visibleFavourites.length} of ${favourites.length} saved`
                  : `${favourites.length} saved ${favourites.length === 1 ? 'song' : 'songs'}`}
              </p>
            </div>
            <button
              type="button"
              disabled={playableFavourites.length === 0}
              onClick={() =>
                selectSong(playableFavourites[0], playableFavourites)
              }
              className="rounded-full bg-[#1ed760] px-5 py-2.5 text-sm font-bold text-black transition hover:bg-[#31e575] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {librarySearch ? 'Play matching' : 'Play favourites'}
            </button>
          </div>
          {isLoadingFavourites ? (
            <p className="mt-5 rounded-2xl border border-white/5 bg-[#181818]/70 p-5 text-gray-400" role="status">
              Loading favourites…
            </p>
          ) : favourites.length === 0 ? (
            <p className="mt-5 rounded-2xl border border-white/5 bg-[#181818]/70 p-5 text-gray-400">
              No favourites yet. Use the heart on a song to save it here.
            </p>
          ) : visibleFavourites.length === 0 ? (
            <p className="mt-5 rounded-2xl border border-white/5 bg-[#181818]/70 p-5 text-gray-400">
              No saved songs match “{librarySearch}”.
            </p>
          ) : (
            <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {visibleFavourites.map((song) => (
                <SongCard key={song._id} song={song} songs={visibleFavourites} />
              ))}
            </div>
          )}
        </section>

        <section
          id="recently-played"
          className="mt-14 scroll-mt-6"
          aria-labelledby="recently-played-heading"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#1ed760]">
                Pick up where you left off
              </p>
              <h2 id="recently-played-heading" className="mt-2 text-2xl font-bold">
                Recently played
              </h2>
              <p className="mt-1 text-sm text-gray-400">
                {librarySearch
                  ? `${visibleRecentlyPlayed.length} of ${recentlyPlayed.length} recent`
                  : `${recentlyPlayed.length} recent ${recentlyPlayed.length === 1 ? 'song' : 'songs'}`}
              </p>
            </div>
            <button
              type="button"
              disabled={playableRecentlyPlayed.length === 0}
              onClick={() =>
                selectSong(playableRecentlyPlayed[0], playableRecentlyPlayed)
              }
              className="rounded-full bg-[#1ed760] px-5 py-2.5 text-sm font-bold text-black transition hover:bg-[#31e575] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {librarySearch ? 'Play matching' : 'Play recent'}
            </button>
          </div>
          {isLoadingRecentlyPlayed ? (
            <p className="mt-5 rounded-2xl border border-white/5 bg-[#181818]/70 p-5 text-gray-400" role="status">
              Loading recent plays…
            </p>
          ) : recentlyPlayed.length === 0 ? (
            <p className="mt-5 rounded-2xl border border-white/5 bg-[#181818]/70 p-5 text-gray-400">
              Songs you play will appear here.
            </p>
          ) : visibleRecentlyPlayed.length === 0 ? (
            <p className="mt-5 rounded-2xl border border-white/5 bg-[#181818]/70 p-5 text-gray-400">
              No recent songs match “{librarySearch}”.
            </p>
          ) : (
            <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {visibleRecentlyPlayed.map((song) => (
                <SongCard
                  key={song._id}
                  song={song}
                  songs={visibleRecentlyPlayed}
                />
              ))}
            </div>
          )}
        </section>

        <section
          id="playlists"
          className="mt-16 scroll-mt-6"
          aria-labelledby="playlists-heading"
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#1ed760]">
                Made by you
              </p>
              <h2 id="playlists-heading" className="mt-2 text-2xl font-bold">
                Your playlists
              </h2>
            </div>
            {!isLoading && (
              <p className="text-sm text-gray-400">
                {playlists.length} {playlists.length === 1 ? 'playlist' : 'playlists'}
              </p>
            )}
          </div>

          <form
            onSubmit={handleCreatePlaylist}
            className="ui-panel mt-5 grid gap-4 p-4 sm:grid-cols-[1fr_1.5fr_auto] sm:items-end sm:p-5"
          >
            <label className="text-sm font-medium text-gray-300">
              Playlist name
              <input
                value={playlistName}
                onChange={(event) => setPlaylistName(event.target.value)}
                maxLength={100}
                required
                placeholder="e.g. Late night"
                className="ui-field mt-2"
              />
            </label>
            <label className="text-sm font-medium text-gray-300">
              Description (optional)
              <input
                value={playlistDescription}
                onChange={(event) => setPlaylistDescription(event.target.value)}
                maxLength={500}
                placeholder="A few words about this playlist"
                className="ui-field mt-2"
              />
            </label>
            <button
              type="submit"
              disabled={isSaving}
              className="ui-button-primary"
            >
              Create playlist
            </button>
          </form>

          {isLoading ? (
            <p className="mt-6 text-gray-400" role="status">
              Loading your library…
            </p>
          ) : (
            <div className="mt-6 grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
              <aside className="space-y-3" aria-label="Your playlists">
                {playlists.length === 0 ? (
                  <p className="rounded-2xl border border-white/5 bg-[#181818]/80 p-5 text-sm text-gray-400">
                    You haven’t created a playlist yet.
                  </p>
                ) : (
                  playlists.map((playlist) => (
                    <div
                      key={playlist._id}
                      className={`rounded-xl p-4 ${
                        selectedPlaylistId === playlist._id
                          ? 'border border-[#1ed760]/30 bg-gradient-to-br from-[#203a2b] to-[#181818] shadow-lg shadow-black/20'
                          : 'border border-white/5 bg-[#181818]/80 transition hover:border-white/10 hover:bg-[#202020]'
                      }`}
                    >
                      {editingPlaylistId === playlist._id ? (
                        <form
                          onSubmit={(event) =>
                            handleRenamePlaylist(event, playlist._id)
                          }
                        >
                          <label className="sr-only" htmlFor={`rename-${playlist._id}`}>
                            New playlist name
                          </label>
                          <input
                            id={`rename-${playlist._id}`}
                            value={editingName}
                            onChange={(event) => setEditingName(event.target.value)}
                            maxLength={100}
                            required
                            className="w-full rounded-xl border border-white/10 bg-[#101010] px-3 py-2.5 text-white outline-none focus:border-[#1ed760]/60"
                          />
                          <div className="mt-3 flex gap-2">
                            <button
                              type="submit"
                              disabled={isSaving}
                              className="text-xs font-semibold text-[#9ef0b8] disabled:opacity-60"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingPlaylistId('')}
                              className="text-xs text-gray-400"
                            >
                              Cancel
                            </button>
                          </div>
                        </form>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => setSelectedPlaylistId(playlist._id)}
                            aria-pressed={selectedPlaylistId === playlist._id}
                            className="w-full rounded-lg text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1ed760]"
                          >
                            <span className="block truncate font-semibold">
                              {playlist.name}
                            </span>
                            <span className="mt-1 block text-xs text-gray-400">
                              {playlist.songs.length}{' '}
                              {playlist.songs.length === 1 ? 'song' : 'songs'}
                            </span>
                          </button>
                          <div className="mt-3 flex flex-wrap items-center gap-3">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingPlaylistId(playlist._id)
                                setEditingName(playlist.name)
                                setConfirmDeleteId('')
                              }}
                              className="text-xs text-gray-300 hover:text-white"
                            >
                              Rename
                            </button>
                            {confirmDeleteId === playlist._id ? (
                              <>
                                <span className="text-xs text-gray-400">Delete?</span>
                                <button
                                  type="button"
                                  onClick={() => handleDeletePlaylist(playlist._id)}
                                  disabled={isSaving}
                                  className="text-xs font-semibold text-red-300 disabled:opacity-60"
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId('')}
                                  className="text-xs text-gray-400"
                                >
                                  Cancel
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(playlist._id)}
                                className="text-xs text-gray-400 hover:text-red-300"
                              >
                                Delete
                              </button>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  ))
                )}
              </aside>

              <div className="min-w-0">
                {!selectedPlaylist ? (
                  <p className="rounded-2xl border border-white/5 bg-[#181818]/80 p-6 text-gray-400">
                    Create a playlist to start adding songs.
                  </p>
                ) : (
                  <>
                    <div className="relative overflow-hidden rounded-[1.75rem] border border-white/10 bg-gradient-to-br from-[#243d30] via-[#1a2921] to-[#181818] p-5 shadow-lg shadow-black/20 sm:p-7">
                      <div className="pointer-events-none absolute -right-10 -top-20 h-56 w-56 rounded-full bg-[#1ed760]/10 blur-3xl" />
                      <div className="relative flex flex-wrap items-end justify-between gap-5">
                        <div className="flex min-w-0 items-center gap-4">
                          <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white/10 shadow-xl sm:h-24 sm:w-24">
                            {selectedPlaylist.songs[0] ? (
                              <img
                                src={selectedPlaylist.songs[0].coverImage || '/default-cover.svg'}
                                alt=""
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <ListMusic
                                size={34}
                                className="text-[#9ef0b8]"
                                aria-hidden="true"
                              />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9ef0b8]">
                              Your playlist
                            </p>
                            <h3 className="mt-2 break-words text-2xl font-bold sm:text-3xl">
                              {selectedPlaylist.name}
                            </h3>
                            <p className="mt-1 text-sm text-white/65">
                              {selectedPlaylist.songs.length}{' '}
                              {selectedPlaylist.songs.length === 1 ? 'track' : 'tracks'}
                            </p>
                            {selectedPlaylist.description && (
                              <p className="mt-2 max-w-xl text-sm text-gray-300">
                                {selectedPlaylist.description}
                              </p>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={playablePlaylistSongs.length === 0}
                          onClick={() =>
                            selectSong(
                              playablePlaylistSongs[0],
                              playablePlaylistSongs,
                            )
                          }
                          className="rounded-full bg-[#1ed760] px-5 py-3 text-sm font-bold text-black transition hover:scale-[1.02] hover:bg-[#31e575] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {librarySearch ? 'Play matching' : 'Play playlist'}
                        </button>
                      </div>
                    </div>

                    {selectedPlaylist.songs.length === 0 ? (
                      <p className="mt-5 rounded-2xl border border-white/5 bg-[#181818]/70 p-5 text-sm text-gray-400">
                        This playlist is empty. Add songs from your library below.
                      </p>
                    ) : visiblePlaylistSongs.length === 0 ? (
                      <p className="mt-5 rounded-2xl border border-white/5 bg-[#181818]/70 p-5 text-sm text-gray-400">
                        No tracks in this playlist match “{librarySearch}”.
                      </p>
                    ) : (
                      <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
                        {visiblePlaylistSongs.map((song) => (
                          <SongCard
                            key={song._id}
                            song={song}
                            songs={visiblePlaylistSongs}
                            extraActions={
                              <button
                                type="button"
                                disabled={isSaving}
                                onClick={() => handleRemoveSong(song._id)}
                                className="mt-2 rounded-full border border-white/15 px-3 py-2 text-xs text-gray-300 transition hover:border-red-300/50 hover:bg-red-400/5 hover:text-red-200 disabled:opacity-60"
                              >
                                Remove from playlist
                              </button>
                            }
                          />
                        ))}
                      </div>
                    )}

                    <div className="mt-8 rounded-2xl border border-white/5 bg-[#181818]/60 p-4 sm:p-5">
                      <div className="flex flex-wrap items-end justify-between gap-3">
                        <div>
                          <h4 className="text-lg font-bold">Add songs</h4>
                          <p className="mt-1 text-sm text-gray-400">
                            {librarySearch
                              ? `${visibleAvailableSongs.length} matching tracks`
                              : `${availableSongs.length} tracks available`}
                          </p>
                        </div>
                      </div>
                      {songsError ? (
                        <p className="mt-3 text-sm text-red-300" role="alert">
                          {songsError}
                        </p>
                      ) : visibleAvailableSongs.length === 0 ? (
                        <p className="mt-3 text-sm text-gray-400">
                          {librarySearch
                            ? 'No available songs match your search.'
                            : songs.length === 0
                            ? 'No songs are available yet.'
                            : 'All available songs are already in this playlist.'}
                        </p>
                      ) : (
                        <ul className="mt-4 divide-y divide-white/10 overflow-hidden rounded-xl border border-white/5 bg-[#141414]">
                          {visibleAvailableSongs.map((song) => (
                            <li
                              key={song._id}
                              className="flex items-center justify-between gap-4 p-3 transition hover:bg-white/[0.03] sm:p-4"
                            >
                              <div className="flex min-w-0 items-center gap-3">
                                <img
                                  src={song.coverImage || '/default-cover.svg'}
                                  alt=""
                                  loading="lazy"
                                  className="h-12 w-12 rounded-xl object-cover"
                                />
                                <div className="min-w-0">
                                  <p className="truncate font-medium">{song.title}</p>
                                  <p className="truncate text-sm text-gray-400">
                                    <SpotifyArtistLink
                                      artist={song.artist}
                                      className="text-gray-400"
                                    />
                                    {song.album ? ` · ${song.album}` : ''}
                                  </p>
                                  <p className="text-xs text-gray-500">
                                    {formatDuration(song.duration)}
                                  </p>
                                </div>
                              </div>
                              <div className="flex shrink-0 items-center gap-1">
                                <SpotifyTrackLink song={song} />
                                <button
                                  type="button"
                                  disabled={isSaving}
                                  onClick={() => handleAddSong(song._id)}
                                  className="rounded-full border border-white/15 px-4 py-2 text-xs font-semibold transition hover:border-[#1ed760]/50 hover:bg-[#1ed760]/10 hover:text-[#9ef0b8] disabled:opacity-60"
                                >
                                  Add
                                </button>
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  )
}

export default LibraryPage
