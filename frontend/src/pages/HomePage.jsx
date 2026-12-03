import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Headphones,
  Music2,
  Pause,
  Play,
  Sparkles,
} from 'lucide-react'
import SongCard from '../components/SongCard'
import { useAuth } from '../context/useAuth'
import { getApiErrorMessage } from '../services/api'
import {
  getPlayableSongs,
  getSpotifyEmbedTrackId,
  hasPlayableAudio,
} from '../utils/songPlayback'
import { songService } from '../services/songService'
import { usePlayer } from '../context/usePlayer'
import { useRecentlyPlayed } from '../context/useRecentlyPlayed'
import AppHeader from '../components/AppHeader'
import SongSection from '../components/SongSection'
import {
  SpotifyArtistLink,
  SpotifyTrackLink,
} from '../components/SpotifyLinks'

const formatPlayCount = (playCount) =>
  `${new Intl.NumberFormat().format(playCount)} ${playCount === 1 ? 'play' : 'plays'}`

function HomePage() {
  const { user, logout } = useAuth()
  const {
    clearQueue,
    currentSong,
    isPlaying,
    queue,
    selectSong,
    togglePlayPause,
  } = usePlayer()
  const {
    recentlyPlayed,
    isLoading: isLoadingRecent,
    error: recentlyPlayedError,
  } = useRecentlyPlayed()
  const [error, setError] = useState('')
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [songs, setSongs] = useState([])
  const [songsError, setSongsError] = useState('')
  const [isLoadingSongs, setIsLoadingSongs] = useState(true)
  const [discovery, setDiscovery] = useState(null)
  const [discoveryError, setDiscoveryError] = useState('')
  const [isLoadingDiscovery, setIsLoadingDiscovery] = useState(true)
  const featuredSong = songs.reduce(
    (featured, song) =>
      !featured || song.playCount > featured.playCount ? song : featured,
    null,
  )
  const featuredSpotifyTrackId = getSpotifyEmbedTrackId(featuredSong)
  const featuredHasAudio = hasPlayableAudio(featuredSong)

  const isSameQueue = (collection) => {
    const playableCollection = getPlayableSongs(collection)
    return (
      playableCollection.length > 0 &&
      queue.length === playableCollection.length &&
      playableCollection.every((song, index) => song._id === queue[index]?._id)
    )
  }
  const isPlayingCollection = (collection) =>
    isPlaying && collection.length > 0 && isSameQueue(collection)

  const handlePlayCollection = (collection) => {
    const playableCollection = getPlayableSongs(collection)
    if (playableCollection.length === 0) {
      return
    }

    if (isSameQueue(collection)) {
      togglePlayPause()
      return
    }

    selectSong(playableCollection[0], playableCollection)
  }

  const handleFeaturedPlay = () => {
    if (currentSong?._id === featuredSong?._id) {
      togglePlayPause()
      return
    }

    if (featuredSong) {
      selectSong(featuredSong, songs)
    }
  }

  useEffect(() => {
    let isMounted = true
    const controller = new AbortController()

    const loadSongs = async () => {
      try {
        const { songs: availableSongs } = await songService.getSongs({
          signal: controller.signal,
        })
        if (isMounted) {
          setSongs(availableSongs)
        }
      } catch (requestError) {
        if (isMounted) {
          setSongsError(getApiErrorMessage(requestError))
        }
      } finally {
        if (isMounted) {
          setIsLoadingSongs(false)
        }
      }
    }

    loadSongs()

    return () => {
      isMounted = false
      controller.abort()
    }
  }, [])

  useEffect(() => {
    let isMounted = true
    const controller = new AbortController()

    const loadDiscovery = async () => {
      try {
        const data = await songService.getMusicDiscovery({
          signal: controller.signal,
        })
        if (isMounted) {
          setDiscovery(data)
        }
      } catch (requestError) {
        if (isMounted) {
          setDiscoveryError(getApiErrorMessage(requestError))
        }
      } finally {
        if (isMounted) {
          setIsLoadingDiscovery(false)
        }
      }
    }

    loadDiscovery()

    return () => {
      isMounted = false
      controller.abort()
    }
  }, [])

  const handleLogout = async () => {
    setError('')
    setIsLoggingOut(true)

    try {
      await logout()
      clearQueue()
    } catch (requestError) {
      setError(getApiErrorMessage(requestError))
    } finally {
      setIsLoggingOut(false)
    }
  }

  return (
    <main className="min-h-screen px-4 pb-52 pt-4 text-white sm:px-7 sm:pb-36 sm:pt-6">
      <AppHeader activePage="home">
        <button
          type="button"
          onClick={handleLogout}
          disabled={isLoggingOut}
          className="rounded-full border border-white/15 px-4 py-2 text-sm font-semibold transition hover:border-white/50 hover:bg-white/5 disabled:opacity-60"
        >
          {isLoggingOut ? 'Signing out…' : 'Sign out'}
        </button>
      </AppHeader>

      <div className="mx-auto max-w-7xl">
        <section className="relative mt-7 overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-br from-[#18291f] via-[#141b16] to-[#121512] shadow-2xl shadow-black/30 sm:mt-9">
          <div className="pointer-events-none absolute -right-24 -top-40 h-[30rem] w-[30rem] rounded-full bg-[#1ed760]/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-48 left-1/4 h-80 w-80 rounded-full bg-emerald-500/[0.07] blur-3xl" />
          <div className="relative grid min-h-[22rem] items-center gap-8 p-5 sm:p-9 lg:grid-cols-[1.1fr_0.9fr] lg:p-12">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-2 rounded-full border border-[#9ef0b8]/15 bg-[#1ed760]/[0.07] px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#c5f5d6]">
                <Sparkles size={14} aria-hidden="true" />
                Made for {user.username}
              </p>
              <h1 className="mt-5 text-4xl font-black leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
                Find your next
                <br />
                <span className="bg-gradient-to-r from-[#9ef0b8] to-[#d2ffe0] bg-clip-text text-transparent">
                  favorite sound.
                </span>
              </h1>
              <p className="mt-4 max-w-xl text-sm leading-6 text-white/65 sm:text-base">
                Pick up where you left off, find what is moving right now, or
                let your listening shape what comes next.
              </p>
              {error && (
                <p className="mt-4 text-sm text-red-200" role="alert">
                  {error}
                </p>
              )}
              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  to="/search"
                  className="inline-flex items-center gap-2 rounded-full bg-[#1ed760] px-5 py-3 text-sm font-bold text-black transition hover:scale-[1.02] hover:bg-[#31e575] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  Explore music
                  <ArrowRight size={17} aria-hidden="true" />
                </Link>
                <Link
                  to={user.role === 'admin' ? '/admin' : '/library'}
                  className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  {user.role === 'admin' ? 'Add music' : 'Your library'}
                </Link>
              </div>
              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-white/55">
                <span className="inline-flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#1ed760] shadow-[0_0_10px_#1ed760]" />
                  {isLoadingSongs
                    ? 'Finding your music…'
                    : `${songs.length} ${songs.length === 1 ? 'track' : 'tracks'} to explore`}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Headphones size={14} aria-hidden="true" />
                  Your library, all in one place
                </span>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-sm lg:ml-auto">
              {featuredSong ? (
                <article className="group relative overflow-hidden rounded-3xl border border-white/15 bg-black/25 p-3 shadow-xl backdrop-blur-sm">
                  <div className="relative aspect-[1.15] overflow-hidden rounded-2xl bg-[#202b24]">
                    <img
                      src={featuredSong.coverImage || '/default-cover.svg'}
                      alt=""
                      className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
                    <span className="absolute left-4 top-4 rounded-full bg-black/35 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-white backdrop-blur">
                      {featuredHasAudio
                        ? 'Featured track'
                        : featuredSpotifyTrackId
                          ? 'Spotify listing'
                          : 'External listing'}
                    </span>
                    <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#9ef0b8]">
                          {featuredSong.genre}
                        </p>
                        <h2 className="mt-1 truncate text-xl font-bold text-white">
                          {featuredSong.title}
                        </h2>
                        <p className="mt-1 truncate text-sm text-white/70">
                          <SpotifyArtistLink
                            artist={featuredSong.artist}
                            className="text-white/70"
                          />
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleFeaturedPlay}
                        disabled={!featuredHasAudio && !featuredSpotifyTrackId}
                        aria-label={!featuredHasAudio
                          ? featuredSpotifyTrackId
                            ? `Open Spotify player for ${featuredSong.title}`
                            : `No in-app audio for ${featuredSong.title}`
                          : currentSong?._id === featuredSong._id && isPlaying
                            ? `Pause ${featuredSong.title}`
                            : `Play ${featuredSong.title}`}
                        title={!featuredHasAudio && featuredSpotifyTrackId
                          ? 'Open the Spotify player below'
                          : !featuredHasAudio
                            ? 'Use the external listening link below'
                            : undefined}
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#1ed760] text-black shadow-lg shadow-[#1ed760]/20 transition hover:scale-105 hover:bg-[#31e575] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:scale-100"
                      >
                        {currentSong?._id === featuredSong._id && isPlaying ? (
                          <Pause size={20} fill="currentColor" aria-hidden="true" />
                        ) : (
                          <Play size={20} fill="currentColor" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between px-2 pb-1 pt-3">
                    <p className="text-xs text-white/55">
                      {formatPlayCount(featuredSong.playCount)}
                    </p>
                    <SpotifyTrackLink
                      song={featuredSong}
                      className="text-white/70"
                    />
                  </div>
                </article>
              ) : (
                <div className="flex min-h-64 flex-col items-center justify-center rounded-3xl border border-dashed border-white/20 bg-black/10 p-8 text-center">
                  <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-[#9ef0b8]">
                    <Music2 size={26} aria-hidden="true" />
                  </span>
                  <h2 className="mt-4 text-lg font-bold">Make room for music</h2>
                  <p className="mt-2 max-w-xs text-sm leading-6 text-white/65">
                    {user.role === 'admin'
                      ? 'Upload your first track and it will appear here for everyone.'
                      : 'Your music catalog is ready for its first track.'}
                  </p>
                  {user.role === 'admin' && (
                    <Link
                      to="/admin"
                      className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-[#9ef0b8] hover:text-white"
                    >
                      Upload a song
                      <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>

        <SongSection
          id="recent-heading"
          title="Pick up where you left off"
          eyebrow="Your listening"
          description="The tracks you have been spending time with."
          songs={recentlyPlayed.slice(0, 5)}
          isLoading={isLoadingRecent}
          error={recentlyPlayedError}
          emptyMessage="Your recent listens will show up here. Play any track to get started."
        />

        {isLoadingDiscovery && (
          <p className="mt-8 text-gray-400" role="status">
            Loading music discovery…
          </p>
        )}
        {discoveryError && (
          <p className="mt-8 text-sm text-red-300" role="alert">
            Could not load music discovery: {discoveryError}
          </p>
        )}
        {discovery && (
          <>
            <SongSection
              id="trending-heading"
              title="Trending now"
              eyebrow="The current wave"
              description="Tracks listeners are coming back to."
              songs={discovery.trendingSongs}
              emptyMessage="Trending songs will appear as music is added."
            />
            <SongSection
              id="recommended-heading"
              title="Recommended for you"
              eyebrow="Picked for your taste"
              description="Built from the genres you play and save."
              songs={discovery.recommendedSongs}
              emptyMessage="Play or favourite songs to build your recommendations."
            />

            <section className="mt-14 sm:mt-16" aria-labelledby="artists-heading">
              <div className="mb-5">
                <p className="ui-kicker mb-2">Meet your next favorite</p>
                <h2 id="artists-heading" className="text-2xl font-bold tracking-tight sm:text-3xl">
                  Popular artists
                </h2>
                <p className="mt-1.5 text-sm text-white/55">
                  The artists making their way into everyone’s rotation.
                </p>
              </div>
              {discovery.popularArtists.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-5 py-6 text-sm text-white/55">
                  Artists will appear as songs are added.
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                  {discovery.popularArtists.map((artist) => {
                    const artistSongs = songs.filter(
                      (song) => song.artist === artist.name,
                    )
                    const playableArtistSongs = getPlayableSongs(artistSongs)
                    const isArtistPlaying = isPlayingCollection(artistSongs)

                    return (
                      <article
                        key={artist.name}
                        className="group relative min-w-0 rounded-2xl border border-white/[0.06] bg-gradient-to-b from-white/[0.045] to-white/[0.015] p-3 transition duration-200 hover:-translate-y-1 hover:border-white/15 hover:bg-white/[0.06] sm:p-4"
                      >
                        <Link
                          to={`/search?q=${encodeURIComponent(artist.name)}`}
                          aria-label={`Explore songs by ${artist.name}`}
                          className="block rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#86efac]"
                        >
                          <img
                            src={artist.coverImage || '/default-cover.svg'}
                            alt=""
                            loading="lazy"
                            className="aspect-square w-full rounded-full object-cover shadow-xl shadow-black/25 ring-1 ring-white/10 transition duration-300 group-hover:scale-[1.03]"
                          />
                          <h3 className="mt-4 truncate font-semibold text-white">
                            {artist.name}
                          </h3>
                          <p className="mt-1 text-xs text-white/50">
                            Artist · {formatPlayCount(artist.playCount)}
                          </p>
                        </Link>
                        {artistSongs.length > 0 && (
                          <button
                            type="button"
                            onClick={() => handlePlayCollection(artistSongs)}
                            disabled={playableArtistSongs.length === 0}
                            aria-label={`${isArtistPlaying ? 'Pause' : 'Play'} songs by ${artist.name}`}
                            title={playableArtistSongs.length === 0 ? 'No in-app audio is available' : undefined}
                            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-[#1ed760] text-black opacity-100 shadow-lg shadow-black/30 transition hover:scale-105 hover:bg-[#31e575] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:scale-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
                          >
                            {isArtistPlaying ? (
                              <Pause size={17} fill="currentColor" aria-hidden="true" />
                            ) : (
                              <Play size={17} fill="currentColor" aria-hidden="true" />
                            )}
                          </button>
                        )}
                      </article>
                    )
                  })}
                </div>
              )}
            </section>

            <section className="mt-14 sm:mt-16" aria-labelledby="albums-heading">
              <div className="mb-5">
                <p className="ui-kicker mb-2">Worth a full listen</p>
                <h2 id="albums-heading" className="text-2xl font-bold tracking-tight sm:text-3xl">
                  Popular albums
                </h2>
                <p className="mt-1.5 text-sm text-white/55">
                  Collections with a little something for every mood.
                </p>
              </div>
              {discovery.popularAlbums.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-5 py-6 text-sm text-white/55">
                  Albums will appear as songs are added.
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                  {discovery.popularAlbums.map((album) => {
                    const albumSongs = songs.filter(
                      (song) =>
                        song.artist === album.artist && song.album === album.name,
                    )
                    const playableAlbumSongs = getPlayableSongs(albumSongs)
                    const isAlbumPlaying = isPlayingCollection(albumSongs)

                    return (
                      <article
                        key={`${album.artist}-${album.name}`}
                        className="group relative min-w-0 rounded-2xl border border-white/[0.06] bg-gradient-to-b from-white/[0.045] to-white/[0.015] p-3 transition duration-200 hover:-translate-y-1 hover:border-white/15 hover:bg-white/[0.06] sm:p-4"
                      >
                        <Link
                          to={`/search?q=${encodeURIComponent(album.name)}`}
                          aria-label={`Explore the album ${album.name}`}
                          className="block rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#86efac]"
                        >
                          <img
                            src={album.coverImage || '/default-cover.svg'}
                            alt=""
                            loading="lazy"
                            className="aspect-square w-full rounded-xl object-cover shadow-xl shadow-black/25 ring-1 ring-white/10 transition duration-300 group-hover:scale-[1.02]"
                          />
                          <h3 className="mt-4 truncate font-semibold text-white">
                            {album.name}
                          </h3>
                          <p className="mt-1 truncate text-sm text-white/55">
                            {album.artist}
                          </p>
                          <p className="mt-2 text-xs text-white/40">
                            {formatPlayCount(album.playCount)}
                          </p>
                        </Link>
                        {albumSongs.length > 0 && (
                          <button
                            type="button"
                            onClick={() => handlePlayCollection(albumSongs)}
                            disabled={playableAlbumSongs.length === 0}
                            aria-label={`${isAlbumPlaying ? 'Pause' : 'Play'} ${album.name} by ${album.artist}`}
                            title={playableAlbumSongs.length === 0 ? 'No in-app audio is available' : undefined}
                            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-[#1ed760] text-black opacity-100 shadow-lg shadow-black/30 transition hover:scale-105 hover:bg-[#31e575] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:scale-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
                          >
                            {isAlbumPlaying ? (
                              <Pause size={17} fill="currentColor" aria-hidden="true" />
                            ) : (
                              <Play size={17} fill="currentColor" aria-hidden="true" />
                            )}
                          </button>
                        )}
                      </article>
                    )
                  })}
                </div>
              )}
            </section>
          </>
        )}

      <section className="mt-14 pb-12 sm:mt-16" aria-labelledby="all-songs-heading">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#1ed760]">
              Every track, ready when you are
            </p>
            <h2 id="all-songs-heading" className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              All songs
            </h2>
            <p className="mt-1.5 text-sm text-white/55">
              Play a track, save it for later, or explore the full catalog.
            </p>
          </div>
          <div className="flex items-center gap-4">
            {!isLoadingSongs && !songsError && songs.length > 0 && (
              <span className="text-sm text-gray-400">
                {songs.length} {songs.length === 1 ? 'track' : 'tracks'}
              </span>
            )}
            <Link
              to="/search"
              className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm font-semibold text-white/75 transition hover:border-white/35 hover:text-white"
            >
              Browse music
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
            {user.role === 'admin' && (
              <Link
                to="/admin"
                className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm font-semibold transition hover:border-[#1ed760]/50 hover:text-[#9ef0b8]"
              >
                Add songs
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>
        {isLoadingSongs ? (
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5" role="status" aria-label="Loading songs">
            {Array.from({ length: 5 }, (_, index) => (
              <div
                key={index}
                className="animate-pulse rounded-2xl border border-white/[0.06] bg-white/[0.025] p-3"
              >
                <div className="aspect-square rounded-xl bg-white/5" />
                <div className="mt-4 h-4 w-3/4 rounded bg-white/10" />
                <div className="mt-2 h-3 w-1/2 rounded bg-white/5" />
              </div>
            ))}
            <span className="sr-only">Loading songs…</span>
          </div>
        ) : songsError ? (
          <p className="mt-6 rounded-xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-300" role="alert">
            {songsError}
          </p>
        ) : songs.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-white/10 bg-[#181818]/80 p-6 sm:p-8">
            <p className="text-gray-300">No songs have been added to the catalog yet.</p>
            {user.role === 'admin' && (
              <Link
                to="/admin"
                className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#1ed760] px-5 py-2.5 text-sm font-bold text-black transition hover:bg-[#31e575]"
              >
                <Music2 size={16} aria-hidden="true" />
                Upload the first song
              </Link>
            )}
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {songs.map((song) => (
              <SongCard key={song._id} song={song} songs={songs} />
            ))}
          </div>
        )}
      </section>
      </div>
    </main>
  )
}

export default HomePage
