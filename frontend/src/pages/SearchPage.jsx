import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowDownWideNarrow,
  ArrowRight,
  Clock3,
  Music2,
  Search,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import AppHeader from '../components/AppHeader'
import SongCard from '../components/SongCard'
import { getApiErrorMessage } from '../services/api'
import { songService } from '../services/songService'

const sortSongs = (songs, sortBy) =>
  [...songs].sort((first, second) => {
    if (sortBy === 'popular') {
      return (second.playCount ?? 0) - (first.playCount ?? 0)
    }

    if (sortBy === 'title') {
      return first.title.localeCompare(second.title)
    }

    return new Date(second.createdAt ?? 0) - new Date(first.createdAt ?? 0)
  })

function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [query, setQuery] = useState(() => searchParams.get('q') ?? '')
  const [genre, setGenre] = useState(() => searchParams.get('genre') ?? '')
  const [genres, setGenres] = useState([])
  const [songs, setSongs] = useState([])
  const [catalogSongs, setCatalogSongs] = useState([])
  const [genreError, setGenreError] = useState('')
  const [catalogError, setCatalogError] = useState('')
  const [searchError, setSearchError] = useState('')
  const [isSearching, setIsSearching] = useState(
    Boolean(searchParams.get('q') || searchParams.get('genre')),
  )
  const [isLoadingCatalog, setIsLoadingCatalog] = useState(true)
  const [hasSearched, setHasSearched] = useState(
    Boolean(searchParams.get('q') || searchParams.get('genre')),
  )
  const [sortBy, setSortBy] = useState('latest')
  const searchRequestRef = useRef(0)

  const visibleSongs = useMemo(
    () => sortSongs(hasSearched ? songs : catalogSongs.slice(0, 12), sortBy),
    [catalogSongs, hasSearched, songs, sortBy],
  )

  useEffect(() => {
    let isMounted = true
    const controller = new AbortController()

    const loadDiscovery = async () => {
      const [genreResult, songResult] = await Promise.allSettled([
        songService.getGenres({ signal: controller.signal }),
        songService.getSongs({ signal: controller.signal }),
      ])

      if (!isMounted) {
        return
      }

      if (genreResult.status === 'fulfilled') {
        setGenres(genreResult.value.genres)
      } else {
        setGenreError(getApiErrorMessage(genreResult.reason))
      }

      if (songResult.status === 'fulfilled') {
        setCatalogSongs(songResult.value.songs)
      } else {
        setCatalogError(getApiErrorMessage(songResult.reason))
      }

      setIsLoadingCatalog(false)
    }

    loadDiscovery()

    return () => {
      isMounted = false
      controller.abort()
    }
  }, [])

  useEffect(() => {
    const searchTerm = searchParams.get('q') ?? ''
    const selectedGenre = searchParams.get('genre') ?? ''

    if (!searchTerm.trim() && !selectedGenre) {
      return undefined
    }

    const requestId = ++searchRequestRef.current
    let isMounted = true
    const controller = new AbortController()

    const loadSearchResults = async () => {
      try {
        const { songs: matches } = await songService.searchSongs({
          q: searchTerm,
          genre: selectedGenre,
        }, { signal: controller.signal })

        if (isMounted && requestId === searchRequestRef.current) {
          setSongs(matches)
          setSearchError('')
          setIsSearching(false)
        }
      } catch (error) {
        if (isMounted && requestId === searchRequestRef.current) {
          setSearchError(getApiErrorMessage(error))
          setSongs([])
          setIsSearching(false)
        }
      }
    }

    loadSearchResults()

    return () => {
      isMounted = false
      controller.abort()
    }
  }, [searchParams])

  const handleSearch = (event) => {
    event.preventDefault()
    const cleanQuery = query.trim()

    if (!cleanQuery && !genre) {
      setQuery('')
      setSongs([])
      setSearchError('')
      setHasSearched(false)
      setIsSearching(false)
      setSearchParams({})
      return
    }

    setQuery(cleanQuery)
    setSearchError('')
    setHasSearched(true)
    setIsSearching(true)
    setSearchParams({
      ...(cleanQuery ? { q: cleanQuery } : {}),
      ...(genre ? { genre } : {}),
    })
  }

  const handleGenreSelect = (selectedGenre) => {
    const nextGenre = genre === selectedGenre ? '' : selectedGenre
    setGenre(nextGenre)
    setSearchError('')

    const cleanQuery = query.trim()
    if (!cleanQuery && !nextGenre) {
      setHasSearched(false)
      setIsSearching(false)
      setSongs([])
      setSearchParams({})
      return
    }

    setHasSearched(true)
    setIsSearching(true)
    setSearchParams({
      ...(cleanQuery ? { q: cleanQuery } : {}),
      ...(nextGenre ? { genre: nextGenre } : {}),
    })
  }

  const handleClear = () => {
    setQuery('')
    setGenre('')
    setSongs([])
    setSearchError('')
    setHasSearched(false)
    setIsSearching(false)
    setSearchParams({})
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(ellipse_at_top,_#19382b_0%,_#121212_45%)] px-4 pb-56 pt-5 text-white sm:px-8 sm:pb-36 sm:pt-7">
      <div className="mx-auto max-w-7xl">
        <AppHeader activePage="search" />

        <section className="relative mt-8 overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-br from-[#1c5537] via-[#17402f] to-[#13251d] shadow-2xl shadow-black/30">
          <div className="pointer-events-none absolute -right-20 -top-32 h-96 w-96 rounded-full bg-[#1ed760]/15 blur-3xl" />
          <div className="relative grid gap-8 p-6 sm:p-9 lg:grid-cols-[minmax(0,1fr)_minmax(19rem,0.8fr)] lg:items-center lg:p-12">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#c5f5d6]">
                <Sparkles size={14} aria-hidden="true" />
                Find your next favorite
              </p>
              <h1 className="mt-5 text-4xl font-black tracking-tight sm:text-5xl lg:text-6xl">
                Search your
                <span className="block text-[#9ef0b8]">kind of sound.</span>
              </h1>
              <p className="mt-4 max-w-xl text-sm leading-6 text-white/75 sm:text-base">
                Explore tracks by title, artist, album, or genre. Your next
                repeat-worthy song is just a search away.
              </p>
              <div className="mt-6 flex flex-wrap gap-3 text-xs font-medium text-white/70">
                <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/10 px-3 py-2">
                  <Music2 size={14} className="text-[#9ef0b8]" aria-hidden="true" />
                  {isLoadingCatalog ? 'Loading catalog' : `${catalogSongs.length} tracks`}
                </span>
                <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/10 px-3 py-2">
                  <TrendingUp size={14} className="text-[#9ef0b8]" aria-hidden="true" />
                  {genres.length} genres
                </span>
              </div>
            </div>

            <form
              className="rounded-3xl border border-white/15 bg-[#10251a]/70 p-3 shadow-xl backdrop-blur-sm sm:p-4"
              onSubmit={handleSearch}
            >
              <label
                htmlFor="song-search"
                className="mb-2 ml-1 block text-xs font-semibold uppercase tracking-wider text-white/70"
              >
                What would you like to hear?
              </label>
              <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-[#0c1711]/80 p-1.5 transition focus-within:border-[#9ef0b8]/60 focus-within:ring-2 focus-within:ring-[#1ed760]/15">
                <Search
                  size={20}
                  className="ml-3 shrink-0 text-[#9ef0b8]"
                  aria-hidden="true"
                />
                <input
                  id="song-search"
                  type="search"
                  value={query}
                  maxLength={100}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Song, artist, album…"
                  className="min-w-0 flex-1 bg-transparent px-1 py-3 text-sm text-white outline-none placeholder:text-white/40"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Clear search text"
                    className="rounded-full p-2 text-white/50 transition hover:bg-white/10 hover:text-white"
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                )}
              </div>
              <label className="sr-only" htmlFor="genre-filter">
                Filter by genre
              </label>
              <select
                id="genre-filter"
                value={genre}
                onChange={(event) => setGenre(event.target.value)}
                className="mt-3 w-full rounded-xl border border-white/10 bg-[#0c1711]/80 px-4 py-3 text-sm text-white outline-none transition focus:border-[#9ef0b8]/60"
              >
                <option value="">All genres</option>
                {genres.map((availableGenre) => (
                  <option key={availableGenre} value={availableGenre}>
                    {availableGenre}
                  </option>
                ))}
              </select>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="submit"
                  disabled={isSearching || (!query.trim() && !genre)}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#1ed760] px-5 py-3 text-sm font-bold text-black transition hover:bg-[#31e575] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Search size={16} aria-hidden="true" />
                  {isSearching ? 'Searching…' : 'Search music'}
                </button>
                {(query || genre) && (
                  <button
                    type="button"
                    onClick={handleClear}
                    className="rounded-full border border-white/15 px-4 py-3 text-sm font-semibold text-white/80 transition hover:bg-white/10 hover:text-white"
                  >
                    Clear
                  </button>
                )}
              </div>
            </form>
          </div>
        </section>

        {genreError && (
          <p className="mt-4 text-sm text-red-300" role="alert">
            Could not load genre choices: {genreError}
          </p>
        )}
        {searchError && (
          <p className="mt-4 rounded-xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-300" role="alert">
            {searchError}
          </p>
        )}

        {genres.length > 0 && (
          <section className="mt-9" aria-labelledby="genres-heading">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#1ed760]">
                  Browse by mood
                </p>
                <h2 id="genres-heading" className="mt-2 text-xl font-bold sm:text-2xl">
                  Explore genres
                </h2>
              </div>
              {genre && (
                <button
                  type="button"
                  onClick={() => handleGenreSelect(genre)}
                  className="text-xs font-semibold text-[#9ef0b8] hover:text-white"
                >
                  Clear genre
                </button>
              )}
            </div>
            <div className="mt-4 flex gap-2 overflow-x-auto pb-2">
              {genres.map((availableGenre, index) => {
                const isSelected = genre === availableGenre
                const colors = [
                  'from-emerald-500/25 to-green-950/60',
                  'from-violet-500/25 to-purple-950/60',
                  'from-sky-500/25 to-blue-950/60',
                  'from-rose-500/25 to-red-950/60',
                  'from-amber-500/25 to-orange-950/60',
                ]

                return (
                  <button
                    key={availableGenre}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handleGenreSelect(availableGenre)}
                    className={`shrink-0 rounded-2xl border bg-gradient-to-br px-5 py-4 text-left text-sm font-bold transition hover:-translate-y-0.5 ${
                      colors[index % colors.length]
                    } ${
                      isSelected
                        ? 'border-[#9ef0b8]/70 text-white ring-2 ring-[#1ed760]/20'
                        : 'border-white/10 text-white/85 hover:border-white/25'
                    }`}
                  >
                    {availableGenre}
                  </button>
                )
              })}
            </div>
          </section>
        )}

        <section className="mt-10" aria-label="Music catalog">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#1ed760]">
                {hasSearched ? 'Matched to your search' : 'Fresh from the catalog'}
              </p>
              <h2 className="mt-2 text-2xl font-bold sm:text-3xl">
                {hasSearched ? 'Search results' : 'Recently added'}
              </h2>
              {!isSearching && (
                <p className="mt-1 text-sm text-gray-400">
                  {visibleSongs.length} {visibleSongs.length === 1 ? 'track' : 'tracks'}
                  {!hasSearched && catalogSongs.length > visibleSongs.length
                    ? ` shown from ${catalogSongs.length}`
                    : ''}
                </p>
              )}
            </div>
            <label className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#181818] px-3 py-2.5 text-xs font-medium text-gray-300">
              <ArrowDownWideNarrow
                size={15}
                className="text-[#9ef0b8]"
                aria-hidden="true"
              />
              <span>Sort</span>
              <select
                value={sortBy}
                onChange={(event) => setSortBy(event.target.value)}
                className="bg-transparent text-sm text-white outline-none"
              >
                <option value="latest">Newest</option>
                <option value="popular">Most played</option>
                <option value="title">Title A–Z</option>
              </select>
            </label>
          </div>

          {isSearching ? (
            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5" role="status" aria-label="Searching songs">
              {Array.from({ length: 5 }, (_, index) => (
                <div
                  key={index}
                  className="animate-pulse rounded-2xl border border-white/5 bg-[#181818] p-3"
                >
                  <div className="aspect-square rounded-xl bg-white/5" />
                  <div className="mt-4 h-4 w-3/4 rounded bg-white/10" />
                  <div className="mt-2 h-3 w-1/2 rounded bg-white/5" />
                </div>
              ))}
              <span className="sr-only">Searching songs…</span>
            </div>
          ) : isLoadingCatalog && !hasSearched ? (
            <p className="mt-6 text-gray-400" role="status">
              Loading the latest tracks…
            </p>
          ) : searchError ? null : visibleSongs.length > 0 ? (
            <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {visibleSongs.map((song) => (
                <SongCard key={song._id} song={song} songs={visibleSongs} />
              ))}
            </div>
          ) : hasSearched ? (
            <div className="mt-6 rounded-2xl border border-white/10 bg-[#181818]/80 p-6 sm:p-8">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/5 text-[#9ef0b8]">
                <Search size={22} aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-lg font-bold">No matching tracks yet</h3>
              <p className="mt-2 text-sm text-gray-400">
                Try another title, artist, album, or genre.
              </p>
              <button
                type="button"
                onClick={handleClear}
                className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#9ef0b8] hover:text-white"
              >
                Browse all new tracks
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            </div>
          ) : catalogError ? (
            <p className="mt-6 rounded-xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-300" role="alert">
              Could not load the music catalog: {catalogError}
            </p>
          ) : (
            <div className="mt-6 rounded-2xl border border-dashed border-white/10 bg-[#181818]/60 p-8 text-center">
              <Clock3 size={24} className="mx-auto text-gray-500" aria-hidden="true" />
              <p className="mt-3 text-sm text-gray-400">
                New tracks will appear here as they are added.
              </p>
              <Link
                to="/"
                className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#9ef0b8] hover:text-white"
              >
                Back to home
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          )}
        </section>
      </div>
    </main>
  )
}

export default SearchPage
