import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Disc3,
  ImagePlus,
  Music2,
  ShieldCheck,
  Upload,
  UserPlus,
  Users,
} from 'lucide-react'
import { adminService } from '../services/adminService'
import { getApiErrorMessage, isRequestCanceled } from '../services/api'
import { useAuth } from '../context/useAuth'
import AppHeader from '../components/AppHeader'
import OnlineLinksEditor from '../components/admin/OnlineLinksEditor'
import SongManagement from '../components/admin/SongManagement'
import UserManagement from '../components/admin/UserManagement'
import {
  getOnlineLinksError,
  getSpotifyTrackId,
} from '../utils/onlineLinks'

const audioTypes = new Set([
  'audio/aac',
  'audio/flac',
  'audio/m4a',
  'audio/mp4',
  'audio/mpeg',
  'audio/ogg',
  'audio/wav',
  'audio/webm',
  'audio/x-wav',
  'audio/x-m4a',
])
const imageTypes = new Set([
  'image/avif',
  'image/jpeg',
  'image/png',
  'image/webp',
])
const emptySongDetails = {
  title: '',
  artist: '',
  album: '',
  genre: '',
}

const getTitleFromName = (name) =>
  name
    .replace(/\.[^.]+$/, '')
    .replace(/[_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

const getTitleFromUrl = (value) => {
  try {
    const url = new URL(value)
    const filename = decodeURIComponent(url.pathname.split('/').pop() ?? '')
    return getTitleFromName(filename)
  } catch {
    return ''
  }
}

const isSecureUrl = (value) => {
  try {
    const url = new URL(value)
    return (
      url.protocol === 'https:' &&
      Boolean(url.hostname) &&
      !url.username &&
      !url.password
    )
  } catch {
    return false
  }
}

const readAudioDuration = (url) =>
  new Promise((resolve) => {
    const audio = new Audio()
    let isFinished = false
    let timeoutId

    const finish = (duration = 0) => {
      if (isFinished) {
        return
      }

      isFinished = true
      window.clearTimeout(timeoutId)
      audio.removeEventListener('loadedmetadata', handleMetadata)
      audio.removeEventListener('error', handleError)
      audio.removeAttribute('src')
      audio.load()
      resolve(Number.isFinite(duration) && duration > 0 ? duration : 0)
    }

    const handleMetadata = () => finish(audio.duration)
    const handleError = () => finish()

    audio.preload = 'metadata'
    audio.addEventListener('loadedmetadata', handleMetadata, { once: true })
    audio.addEventListener('error', handleError, { once: true })
    timeoutId = window.setTimeout(() => finish(), 8000)
    audio.src = url
    audio.load()
  })

function AdminDashboardPage() {
  const { user, logout } = useAuth()
  const [stats, setStats] = useState(null)
  const [statsError, setStatsError] = useState('')
  const [uploadError, setUploadError] = useState('')
  const [adminAccountError, setAdminAccountError] = useState('')
  const [adminAccountMessage, setAdminAccountMessage] = useState('')
  const [logoutError, setLogoutError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [isLoadingStats, setIsLoadingStats] = useState(true)
  const [isUploading, setIsUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [audioMethod, setAudioMethod] = useState('file')
  const [audioFile, setAudioFile] = useState(null)
  const [audioUrl, setAudioUrl] = useState('')
  const [audioDuration, setAudioDuration] = useState(0)
  const [songDetails, setSongDetails] = useState(emptySongDetails)
  const [metadataMessage, setMetadataMessage] = useState('')
  const [isReadingMetadata, setIsReadingMetadata] = useState(false)
  const metadataRequestIdRef = useRef(0)
  const [spotifyMetadataMessage, setSpotifyMetadataMessage] = useState('')
  const [isLoadingSpotifyMetadata, setIsLoadingSpotifyMetadata] = useState(false)
  const spotifyMetadataRequestIdRef = useRef(0)
  const spotifyMetadataControllerRef = useRef(null)
  const [coverFile, setCoverFile] = useState(null)
  const [coverPreview, setCoverPreview] = useState('')
  const [coverMethod, setCoverMethod] = useState('none')
  const [coverImageUrl, setCoverImageUrl] = useState('')
  const [coverIsEmbedded, setCoverIsEmbedded] = useState(false)
  const [onlineLinks, setOnlineLinks] = useState([])
  const [isCreatingAdmin, setIsCreatingAdmin] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [managementRefresh, setManagementRefresh] = useState(0)
  const [userManagementRefresh, setUserManagementRefresh] = useState(0)
  const [newAdminUsername, setNewAdminUsername] = useState('')
  const [newAdminEmail, setNewAdminEmail] = useState('')
  const [newAdminPassword, setNewAdminPassword] = useState('')
  const [confirmAdminPassword, setConfirmAdminPassword] = useState('')

  const loadStats = useCallback(async () => {
    setIsLoadingStats(true)

    try {
      setStats(await adminService.getStats())
      setStatsError('')
    } catch (error) {
      setStatsError(getApiErrorMessage(error))
    } finally {
      setIsLoadingStats(false)
    }
  }, [])

  useEffect(() => {
    let isMounted = true
    const controller = new AbortController()

    const loadInitialStats = async () => {
      try {
        const data = await adminService.getStats({ signal: controller.signal })
        if (isMounted) {
          setStats(data)
          setStatsError('')
        }
      } catch (error) {
        if (isMounted && !isRequestCanceled(error)) {
          setStatsError(getApiErrorMessage(error))
        }
      } finally {
        if (isMounted) {
          setIsLoadingStats(false)
        }
      }
    }

    loadInitialStats()

    return () => {
      isMounted = false
      controller.abort()
    }
  }, [])

  useEffect(() => {
    return () => {
      if (coverPreview) {
        URL.revokeObjectURL(coverPreview)
      }
    }
  }, [coverPreview])

  useEffect(() => {
    return () => spotifyMetadataControllerRef.current?.abort()
  }, [])

  const handleUploadFileChange = async (event, fileType) => {
    const file = event.target.files?.[0] ?? null
    const isAudio = fileType === 'audio'
    const requestId = isAudio
      ? ++metadataRequestIdRef.current
      : metadataRequestIdRef.current
    const acceptedTypes = isAudio ? audioTypes : imageTypes
    const maxBytes = (isAudio ? 100 : 10) * 1024 * 1024
    const fileLabel = isAudio ? 'Audio' : 'Cover image'

    setUploadError('')

    if (file && !acceptedTypes.has(file.type)) {
      setUploadError(`${fileLabel} file type is not supported.`)
      event.target.value = ''
      if (isAudio) {
        setAudioFile(null)
        setSongDetails(emptySongDetails)
        setMetadataMessage('')
        setIsReadingMetadata(false)
      } else {
        setCoverFile(null)
        setCoverPreview('')
        setCoverIsEmbedded(false)
      }
      return
    }

    if (file && file.size > maxBytes) {
      setUploadError(`${fileLabel} must be ${isAudio ? '100 MB' : '10 MB'} or smaller.`)
      event.target.value = ''
      if (isAudio) {
        setAudioFile(null)
        setSongDetails(emptySongDetails)
        setMetadataMessage('')
        setIsReadingMetadata(false)
      } else {
        setCoverFile(null)
        setCoverPreview('')
        setCoverIsEmbedded(false)
      }
      return
    }

    if (isAudio) {
      setAudioFile(file)
      setAudioUrl('')
      setAudioDuration(0)

      if (!file) {
        setIsReadingMetadata(false)
        setSongDetails(emptySongDetails)
        setMetadataMessage('')
        return
      }

      setIsReadingMetadata(true)
      setMetadataMessage('Reading audio tags…')

      try {
        const { parseBlob } = await import('music-metadata')
        const metadata = await parseBlob(file)

        if (requestId !== metadataRequestIdRef.current) {
          return
        }

        const common = metadata.common
        const firstValue = (value) =>
          Array.isArray(value) ? value.find((item) => typeof item === 'string') : value
        const title = firstValue(common.title)?.trim()
        const artist =
          firstValue(common.artist)?.trim() ||
          firstValue(common.albumartist)?.trim()
        const album = firstValue(common.album)?.trim()
        const genre = firstValue(common.genre)?.trim()

        setSongDetails({
          title: title || getTitleFromName(file.name),
          artist: artist || '',
          album: album || '',
          genre: genre || '',
        })

        const embeddedCover = common.picture?.find((picture) =>
          imageTypes.has(picture.format?.toLowerCase()),
        )

        if (embeddedCover) {
          const extensionByType = {
            'image/avif': 'avif',
            'image/jpeg': 'jpg',
            'image/png': 'png',
            'image/webp': 'webp',
          }
          const embeddedCoverFile = new File(
            [embeddedCover.data],
            `embedded-cover.${extensionByType[embeddedCover.format.toLowerCase()]}`,
            { type: embeddedCover.format.toLowerCase() },
          )
          setCoverMethod('file')
          setCoverFile(embeddedCoverFile)
          setCoverImageUrl('')
          setCoverPreview(URL.createObjectURL(embeddedCoverFile))
          setCoverIsEmbedded(true)
          setMetadataMessage(
            'Filled song details and cover artwork from embedded tags where available. Review before saving.',
          )
        } else {
          if (coverIsEmbedded || coverMethod === 'none') {
            setCoverMethod('none')
            setCoverFile(null)
            setCoverImageUrl('')
            setCoverPreview('')
            setCoverIsEmbedded(false)
          }
          setMetadataMessage(
            'Filled details from audio tags where available; the filename suggests a title when tags are missing.',
          )
        }
      } catch {
        if (requestId === metadataRequestIdRef.current) {
          setSongDetails({
            ...emptySongDetails,
            title: getTitleFromName(file.name),
          })
          if (coverIsEmbedded || coverMethod === 'none') {
            setCoverMethod('none')
            setCoverFile(null)
            setCoverImageUrl('')
            setCoverPreview('')
            setCoverIsEmbedded(false)
          }
          setMetadataMessage(
            'Audio tags could not be read. The title was suggested from the filename; complete any missing details.',
          )
        }
      } finally {
        if (requestId === metadataRequestIdRef.current) {
          setIsReadingMetadata(false)
        }
      }
    } else {
      setCoverMethod('file')
      setCoverFile(file)
      setCoverImageUrl('')
      setCoverPreview(file ? URL.createObjectURL(file) : '')
      setCoverIsEmbedded(false)
    }
  }

  const handleAudioMethodChange = (method) => {
    if (method === audioMethod) {
      return
    }

    metadataRequestIdRef.current += 1
    setUploadError('')
    setAudioMethod(method)
    setAudioFile(null)
    setAudioUrl('')
    setAudioDuration(0)
    setMetadataMessage('')
    setIsReadingMetadata(false)
  }

  const handleAudioUrlChange = (event) => {
    metadataRequestIdRef.current += 1
    setUploadError('')
    setAudioUrl(event.target.value)
    setAudioDuration(0)
    setIsReadingMetadata(false)
    setMetadataMessage('')
  }

  const handleSpotifyAudioUrl = (value) => {
    const trackId = getSpotifyTrackId(value.trim())
    if (!trackId) {
      return false
    }

    const spotifyUrl = `https://open.spotify.com/track/${trackId}`
    handleAudioMethodChange('none')
    setOnlineLinks((current) => {
      const existingSpotifyLink = current.findIndex(
        (link) =>
          typeof link.label === 'string' &&
          link.label.toLocaleLowerCase() === 'spotify',
      )

      return existingSpotifyLink < 0
        ? [...current, { label: 'Spotify', url: spotifyUrl }]
        : current.map((link, index) =>
            index === existingSpotifyLink ? { ...link, url: spotifyUrl } : link,
          )
    })
    setMetadataMessage(
      'Spotify pages are not direct audio files. The link was added as a Spotify service link; use the Spotify player below to listen.',
    )
    handleSpotifyUrlChange()
    void handleSpotifyUrlBlur(spotifyUrl)
    return true
  }

  const handleAudioUrlBlur = async () => {
    const url = audioUrl.trim()
    if (!url) {
      return
    }

    if (handleSpotifyAudioUrl(url)) {
      return
    }

    if (!isSecureUrl(url)) {
      setUploadError('Audio URL must be a secure HTTPS link to a direct audio file.')
      return
    }

    setUploadError('')
    const requestId = ++metadataRequestIdRef.current
    const suggestedTitle = getTitleFromUrl(url)
    if (suggestedTitle) {
      setSongDetails((current) => ({ ...current, title: suggestedTitle }))
    }

    setIsReadingMetadata(true)
    setMetadataMessage('Checking the audio URL for playback duration…')
    const duration = await readAudioDuration(url)

    if (requestId === metadataRequestIdRef.current) {
      setAudioDuration(duration)
      setMetadataMessage(
        duration > 0
          ? 'Title suggested from the URL. Add any missing artist, album, or genre details.'
          : 'Could not read duration from this URL. Check that it is a direct public audio link; playback will still be attempted.',
      )
      setIsReadingMetadata(false)
    }
  }

  const handleSpotifyUrlChange = () => {
    spotifyMetadataRequestIdRef.current += 1
    spotifyMetadataControllerRef.current?.abort()
    spotifyMetadataControllerRef.current = null
    setIsLoadingSpotifyMetadata(false)
    setSpotifyMetadataMessage('')
  }

  const handleSpotifyUrlBlur = async (value) => {
    const trackId = getSpotifyTrackId(value.trim())

    if (!value.trim()) {
      return
    }

    if (!trackId) {
      setSpotifyMetadataMessage(
        'Use a Spotify track link (open.spotify.com/track/...) to fill available details.',
      )
      return
    }

    const requestId = ++spotifyMetadataRequestIdRef.current
    const controller = new AbortController()
    spotifyMetadataControllerRef.current = controller
    const timeoutId = window.setTimeout(() => controller.abort(), 10000)
    setIsLoadingSpotifyMetadata(true)
    setSpotifyMetadataMessage('Looking up Spotify track details…')

    try {
      const spotifyUrl = `https://open.spotify.com/track/${trackId}`
      const response = await fetch(
        `https://open.spotify.com/oembed?url=${encodeURIComponent(spotifyUrl)}`,
        { signal: controller.signal },
      )

      if (!response.ok) {
        throw new Error('Spotify did not return track details.')
      }

      const metadata = await response.json()
      if (requestId !== spotifyMetadataRequestIdRef.current) {
        return
      }

      const title =
        typeof metadata.title === 'string' ? metadata.title.trim() : ''
      const artist =
        typeof metadata.author_name === 'string'
          ? metadata.author_name.trim()
          : ''
      const artwork =
        typeof metadata.thumbnail_url === 'string'
          ? metadata.thumbnail_url.trim()
          : ''

      setSongDetails((current) => ({
        ...current,
        title: title || current.title,
        artist: artist || current.artist,
      }))

      if (isSecureUrl(artwork)) {
        setCoverMethod('url')
        setCoverFile(null)
        setCoverImageUrl(artwork)
        setCoverPreview('')
        setCoverIsEmbedded(false)
      }

      setSpotifyMetadataMessage(
        `Filled ${[
          title && 'title',
          artist && 'artist',
          isSecureUrl(artwork) && 'cover artwork',
        ]
          .filter(Boolean)
          .join(', ') || 'available details'} from Spotify. Add any other details you like; missing metadata will use defaults when saved.`,
      )
    } catch (error) {
      if (requestId === spotifyMetadataRequestIdRef.current) {
        setSpotifyMetadataMessage(
          error.name === 'AbortError'
            ? 'Spotify lookup timed out. The link is saved; enter song details manually.'
            : 'Could not retrieve Spotify details. The link is saved; enter song details manually.',
        )
      }
    } finally {
      window.clearTimeout(timeoutId)
      if (requestId === spotifyMetadataRequestIdRef.current) {
        setIsLoadingSpotifyMetadata(false)
        spotifyMetadataControllerRef.current = null
      }
    }
  }

  const handleSongDetailsChange = (event) => {
    const { name, value } = event.target
    setSongDetails((current) => ({ ...current, [name]: value }))
  }

  const handleCoverMethodChange = (method) => {
    if (method === coverMethod) {
      return
    }

    setCoverMethod(method)
    setCoverFile(null)
    setCoverImageUrl('')
    setCoverPreview('')
    setCoverIsEmbedded(false)
  }

  const handleUpload = async (event) => {
    event.preventDefault()
    setUploadError('')
    setSuccessMessage('')

    if (audioMethod === 'url' && handleSpotifyAudioUrl(audioUrl.trim())) {
      return
    }

    const form = event.currentTarget
    const linksError = getOnlineLinksError(onlineLinks)
    if (linksError) {
      setUploadError(linksError)
      return
    }
    if (
      coverMethod === 'url' &&
      coverImageUrl.trim() &&
      !isSecureUrl(coverImageUrl.trim())
    ) {
      setUploadError('Cover image URL must be a valid HTTPS URL.')
      return
    }

    setIsUploading(true)
    setUploadProgress(0)

    try {
      const formData = new FormData(form)
      if (!audioFile) {
        formData.delete('audioFile')
      }
      if (!coverFile) {
        formData.delete('coverFile')
      }
      formData.set('externalLinks', JSON.stringify(onlineLinks))
      const { song } = await adminService.uploadSong(
        formData,
        (progress) => setUploadProgress(progress),
      )
      setSuccessMessage(
        song.duration > 0
          ? `Added "${song.title}" (${Math.round(song.duration)} seconds).`
          : `Added "${song.title}" to the catalog.`,
      )
      form.reset()
      setAudioFile(null)
      setAudioUrl('')
      setAudioDuration(0)
      setAudioMethod('file')
      setSongDetails(emptySongDetails)
      setMetadataMessage('')
      setIsReadingMetadata(false)
      metadataRequestIdRef.current += 1
      handleSpotifyUrlChange()
      setCoverFile(null)
      setCoverPreview('')
      setCoverImageUrl('')
      setCoverMethod('none')
      setCoverIsEmbedded(false)
      setOnlineLinks([])
      setUploadProgress(0)
      setManagementRefresh((current) => current + 1)
      await loadStats()
    } catch (error) {
      setUploadError(getApiErrorMessage(error))
    } finally {
      setIsUploading(false)
    }
  }

  const handleCreateAdmin = async (event) => {
    event.preventDefault()
    setAdminAccountError('')
    setAdminAccountMessage('')

    if (newAdminPassword !== confirmAdminPassword) {
      setAdminAccountError('The passwords do not match.')
      return
    }

    setIsCreatingAdmin(true)

    try {
      const { user: createdAdmin } = await adminService.createAdminUser({
        username: newAdminUsername,
        email: newAdminEmail,
        password: newAdminPassword,
      })

      setAdminAccountMessage(`Administrator account created for ${createdAdmin.email}.`)
      setNewAdminUsername('')
      setNewAdminEmail('')
      setNewAdminPassword('')
      setConfirmAdminPassword('')
      setUserManagementRefresh((current) => current + 1)
      await loadStats()
    } catch (error) {
      setAdminAccountError(getApiErrorMessage(error))
    } finally {
      setIsCreatingAdmin(false)
    }
  }

  const handleLogout = async () => {
    setLogoutError('')
    setIsLoggingOut(true)

    try {
      await logout()
    } catch (error) {
      setLogoutError(getApiErrorMessage(error))
    } finally {
      setIsLoggingOut(false)
    }
  }

  const coverPreviewSource =
    coverMethod === 'file'
      ? coverPreview
      : coverMethod === 'url'
        ? /^https:\/\//i.test(coverImageUrl.trim())
          ? coverImageUrl.trim()
          : ''
        : '/default-cover.svg'

  return (
    <main className="min-h-screen bg-[radial-gradient(ellipse_at_top,_#19382b_0%,_#121212_45%)] px-4 pb-56 pt-5 text-white sm:px-8 sm:pb-36 sm:pt-7">
      <div className="mx-auto max-w-7xl">
        <AppHeader activePage="admin">
          <span className="hidden max-w-48 truncate text-sm text-gray-400 sm:inline">{user.email}</span>
          <button
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="rounded-full border border-white/15 px-4 py-2 text-sm font-semibold transition hover:border-white/50 hover:bg-white/5 disabled:opacity-60"
          >
            {isLoggingOut ? 'Signing out…' : 'Sign out'}
          </button>
        </AppHeader>

        <section className="relative mt-8 overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-br from-[#1c5537] via-[#17402f] to-[#13251d] p-6 shadow-2xl shadow-black/30 sm:p-9 lg:p-12">
          <div className="pointer-events-none absolute -right-20 -top-32 h-96 w-96 rounded-full bg-[#1ed760]/15 blur-3xl" />
          <div className="relative flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#c5f5d6]">
                <ShieldCheck size={14} aria-hidden="true" />
                Soundwave control center
              </p>
              <h1 className="mt-5 text-4xl font-black tracking-tight sm:text-5xl">
                Music dashboard
              </h1>
              <p className="mt-3 text-sm leading-6 text-white/70 sm:text-base">
                Manage your catalog, keep your community healthy, and bring new
                music to listeners.
              </p>
            </div>
            <nav aria-label="Admin dashboard sections" className="flex flex-wrap gap-2">
              {[
                ['#create-admin', 'Create admin'],
                ['#upload-song', 'Add music'],
                ['#manage-songs', 'Catalog'],
                ['#manage-users', 'Members'],
              ].map(([href, label]) => (
                <a
                  key={href}
                  href={href}
                  className="rounded-full border border-white/15 bg-black/10 px-4 py-2.5 text-xs font-semibold text-white/80 transition hover:bg-white/10 hover:text-white"
                >
                  {label}
                </a>
              ))}
            </nav>
          </div>
        </section>
        {logoutError && (
          <p className="mt-4 rounded-xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-300" role="alert">
            {logoutError}
          </p>
        )}

        <section className="mt-6 grid gap-4 sm:grid-cols-2" aria-label="Site totals">
          <article className="ui-panel group p-5 transition hover:border-white/15 hover:bg-[#1c201c] sm:p-6">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-gray-400">Catalog tracks</p>
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#1ed760]/10 text-[#9ef0b8]">
                <Disc3 size={21} aria-hidden="true" />
              </span>
            </div>
            <p className="mt-4 text-4xl font-black tabular-nums">
              {isLoadingStats ? '…' : stats?.totalSongs ?? '—'}
            </p>
            <p className="mt-2 text-xs text-gray-500">Tracks available to listeners</p>
          </article>
          <article className="ui-panel group p-5 transition hover:border-white/15 hover:bg-[#1c201c] sm:p-6">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-gray-400">Community members</p>
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-400/10 text-sky-200">
                <Users size={21} aria-hidden="true" />
              </span>
            </div>
            <p className="mt-4 text-4xl font-black tabular-nums">
              {isLoadingStats ? '…' : stats?.totalUsers ?? '—'}
            </p>
            <p className="mt-2 text-xs text-gray-500">Registered Soundwave accounts</p>
          </article>
        </section>
        {statsError && (
          <p className="mt-4 rounded-xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-300" role="alert">
            {statsError}
          </p>
        )}

        <section
          id="create-admin"
          className="ui-panel mt-8 scroll-mt-6 p-5 sm:p-8"
          aria-labelledby="create-admin-heading"
        >
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-sky-400/10 text-sky-200">
              <UserPlus size={22} aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9ef0b8]">
                Administrator access
              </p>
              <h2 id="create-admin-heading" className="mt-1 text-xl font-bold sm:text-2xl">
                Create an admin account
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-400">
                Add a trusted administrator with a unique email and password.
                The password is securely hashed before it is stored.
              </p>
            </div>
          </div>

          {adminAccountError && (
            <p className="mt-5 rounded-xl border border-red-400/20 bg-red-400/5 px-4 py-3 text-sm text-red-300" role="alert">
              {adminAccountError}
            </p>
          )}
          {adminAccountMessage && (
            <p className="mt-5 rounded-xl border border-[#1ed760]/20 bg-[#1ed760]/5 px-4 py-3 text-sm text-[#9ef0b8]" role="status">
              {adminAccountMessage}
            </p>
          )}

          <form
            className="mt-6 grid gap-5 sm:grid-cols-2"
            onSubmit={handleCreateAdmin}
          >
            <label className="block text-sm font-medium">
              Username
              <input
                name="username"
                autoComplete="username"
                minLength={3}
                maxLength={30}
                required
                value={newAdminUsername}
                onChange={(event) => setNewAdminUsername(event.target.value)}
                className="ui-field mt-2"
              />
            </label>
            <label className="block text-sm font-medium">
              Email
              <input
                name="email"
                type="email"
                autoComplete="email"
                required
                value={newAdminEmail}
                onChange={(event) => setNewAdminEmail(event.target.value)}
                className="ui-field mt-2"
              />
            </label>
            <label className="block text-sm font-medium">
              Password
              <input
                name="password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
                value={newAdminPassword}
                onChange={(event) => setNewAdminPassword(event.target.value)}
                className="ui-field mt-2"
              />
            </label>
            <label className="block text-sm font-medium">
              Confirm password
              <input
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
                value={confirmAdminPassword}
                onChange={(event) => setConfirmAdminPassword(event.target.value)}
                className="ui-field mt-2"
              />
            </label>
            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={isCreatingAdmin}
                className="ui-button-primary"
              >
                {isCreatingAdmin ? 'Creating admin…' : 'Create admin account'}
              </button>
            </div>
          </form>
        </section>

        <section
          id="upload-song"
          className="relative mt-8 scroll-mt-6 overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-br from-[#18291f] via-[#141b16] to-[#121512] shadow-2xl shadow-black/20"
        >
          <div className="pointer-events-none absolute -right-24 -top-32 h-80 w-80 rounded-full bg-[#1ed760]/10 blur-3xl" />
          <div className="relative p-5 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-5">
              <div className="flex items-start gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#1ed760]/15 bg-[#1ed760]/10 text-[#9ef0b8]">
                  <Music2 size={22} aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9ef0b8]">
                    Grow the catalog
                  </p>
                  <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
                    Add a new track
                  </h2>
                  <p className="mt-2 max-w-2xl text-sm leading-6 text-white/55">
                    Add a listing with or without in-app audio. Song details
                    and embedded artwork are filled in automatically when available.
                  </p>
                </div>
              </div>
              <span className="rounded-full border border-white/10 bg-black/15 px-3 py-1.5 text-xs font-medium text-white/55">
                Audio and cover art are optional
              </span>
            </div>

            <form className="mt-7 space-y-6" onSubmit={handleUpload}>
              <fieldset
                disabled={isUploading || isReadingMetadata}
                className="space-y-6 disabled:opacity-70"
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-sm font-medium">
                    Song title <span className="font-normal text-white/40">· optional</span>
                    <input
                      name="title"
                      maxLength={200}
                      value={songDetails.title}
                      onChange={handleSongDetailsChange}
                      placeholder="Give this track a name"
                      className="ui-field mt-2"
                    />
                  </label>
                  <label className="block text-sm font-medium">
                    Artist <span className="font-normal text-white/40">· optional</span>
                    <input
                      name="artist"
                      maxLength={150}
                      value={songDetails.artist}
                      onChange={handleSongDetailsChange}
                      placeholder="Who made this track?"
                      className="ui-field mt-2"
                    />
                  </label>
                  <label className="block text-sm font-medium">
                    Album <span className="font-normal text-white/40">· optional</span>
                    <input
                      name="album"
                      maxLength={150}
                      value={songDetails.album}
                      onChange={handleSongDetailsChange}
                      placeholder="Album or single"
                      className="ui-field mt-2"
                    />
                  </label>
                  <label className="block text-sm font-medium">
                    Genre <span className="font-normal text-white/40">· optional</span>
                    <input
                      name="genre"
                      maxLength={80}
                      value={songDetails.genre}
                      onChange={handleSongDetailsChange}
                      placeholder="e.g. Indie, Jazz, Pop"
                      className="ui-field mt-2"
                    />
                  </label>
                </div>

                <div className="rounded-2xl border border-white/10 bg-black/15 p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="inline-flex items-center gap-2 text-sm font-semibold">
                        <Upload size={15} className="text-[#9ef0b8]" aria-hidden="true" />
                        Audio source
                        <span className="font-normal text-white/40">· optional, choose at most one</span>
                      </p>
                      <p className="mt-1 text-xs text-white/40">
                        Add a file or direct public HTTPS audio URL for in-app playback. Music-service links go below.
                      </p>
                    </div>
                    <div
                      className="inline-flex rounded-full border border-white/10 bg-black/20 p-1"
                      role="group"
                      aria-label="Audio source type"
                    >
                      <button
                        type="button"
                        aria-pressed={audioMethod === 'file'}
                        onClick={() => handleAudioMethodChange('file')}
                        className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                          audioMethod === 'file'
                            ? 'bg-white/10 text-white'
                            : 'text-white/45 hover:text-white/80'
                        }`}
                      >
                        Upload file
                      </button>
                      <button
                        type="button"
                        aria-pressed={audioMethod === 'url'}
                        onClick={() => handleAudioMethodChange('url')}
                        className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                          audioMethod === 'url'
                            ? 'bg-white/10 text-white'
                            : 'text-white/45 hover:text-white/80'
                        }`}
                      >
                        Audio URL
                      </button>
                      <button
                        type="button"
                        aria-pressed={audioMethod === 'none'}
                        onClick={() => handleAudioMethodChange('none')}
                        className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                          audioMethod === 'none'
                            ? 'bg-white/10 text-white'
                            : 'text-white/45 hover:text-white/80'
                        }`}
                      >
                        No audio
                      </button>
                    </div>
                  </div>

                  {audioMethod === 'none' ? (
                    <p className="mt-4 rounded-xl border border-dashed border-white/10 bg-white/[0.02] p-4 text-sm text-white/45">
                      This listing will not play in Soundwave. Listeners can use a Spotify or other service link below.
                    </p>
                  ) : audioMethod === 'file' ? (
                    <label className="mt-4 block cursor-pointer rounded-xl border border-dashed border-white/15 bg-white/[0.025] p-4 transition hover:border-[#1ed760]/35 hover:bg-[#1ed760]/[0.035]">
                      <span className="text-sm font-medium text-white/80">
                        Choose a full audio file
                      </span>
                      <input
                        name="audioFile"
                        type="file"
                        accept="audio/aac,audio/flac,audio/m4a,audio/mp4,audio/mpeg,audio/ogg,audio/wav,audio/webm,audio/x-wav,audio/x-m4a"
                        onChange={(event) => handleUploadFileChange(event, 'audio')}
                        className="mt-3 block w-full text-sm text-gray-300 file:mr-3 file:rounded-full file:border-0 file:bg-white/10 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-white/15"
                      />
                      {audioFile ? (
                        <span className="mt-2 block truncate text-xs text-white/45">
                          {audioFile.name} · {(audioFile.size / (1024 * 1024)).toFixed(1)} MB
                        </span>
                      ) : (
                        <span className="mt-2 block text-xs text-white/35">
                          MP3, WAV, FLAC, M4A, OGG, AAC or WEBM · up to 100 MB
                        </span>
                      )}
                    </label>
                  ) : (
                    <label className="mt-4 block text-sm font-medium">
                      Direct audio URL
                      <input
                        name="audioUrl"
                        type="url"
                        maxLength={2048}
                        value={audioUrl}
                        onChange={handleAudioUrlChange}
                        onBlur={handleAudioUrlBlur}
                        placeholder="https://cdn.example.com/track.mp3"
                        className="ui-field mt-2"
                      />
                      <input
                        name="duration"
                        type="hidden"
                        value={audioDuration}
                      />
                      <span className="mt-2 block text-xs text-white/40">
                        Must link directly to playable audio; Spotify/YouTube page links are not audio streams.
                      </span>
                    </label>
                  )}
                  {metadataMessage && (
                    <p className="mt-3 text-xs leading-5 text-[#b8d9c2]" role="status">
                      {metadataMessage}
                    </p>
                  )}
                  <p className="mt-3 text-xs leading-5 text-white/40">
                    Audio, song details, and cover art are optional. Without audio, the song is listed for external listening only; add a service link so listeners can find it.
                  </p>
                </div>

                <OnlineLinksEditor
                  links={onlineLinks}
                  onChange={setOnlineLinks}
                  onSpotifyUrlBlur={handleSpotifyUrlBlur}
                  onSpotifyUrlChange={handleSpotifyUrlChange}
                />
                {spotifyMetadataMessage && (
                  <p
                    className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-xs leading-5 text-[#b8d9c2]"
                    role="status"
                  >
                    {spotifyMetadataMessage}
                  </p>
                )}
                {onlineLinks.length > 0 && getOnlineLinksError(onlineLinks) && (
                  <p className="text-sm text-amber-200" role="alert">
                    {getOnlineLinksError(onlineLinks)}
                  </p>
                )}

                <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_12rem]">
                  <div className="rounded-2xl border border-white/10 bg-black/15 p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="inline-flex items-center gap-2 text-sm font-semibold">
                          <ImagePlus size={16} className="text-[#9ef0b8]" aria-hidden="true" />
                          Cover artwork
                          <span className="font-normal text-white/40">· optional</span>
                        </p>
                        <p className="mt-1 text-xs text-white/40">
                          Add art if you have it, or use the default cover.
                        </p>
                      </div>
                      <div
                        className="inline-flex rounded-full border border-white/10 bg-black/20 p-1"
                        role="group"
                        aria-label="Cover artwork source"
                      >
                        <button
                          type="button"
                          aria-pressed={coverMethod === 'none'}
                          onClick={() => handleCoverMethodChange('none')}
                          className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                            coverMethod === 'none'
                              ? 'bg-white/10 text-white'
                              : 'text-white/45 hover:text-white/80'
                          }`}
                        >
                          No artwork
                        </button>
                        <button
                          type="button"
                          aria-pressed={coverMethod === 'file'}
                          onClick={() => handleCoverMethodChange('file')}
                          className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                            coverMethod === 'file'
                              ? 'bg-white/10 text-white'
                              : 'text-white/45 hover:text-white/80'
                          }`}
                        >
                          Upload image
                        </button>
                        <button
                          type="button"
                          aria-pressed={coverMethod === 'url'}
                          onClick={() => handleCoverMethodChange('url')}
                          className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                            coverMethod === 'url'
                              ? 'bg-white/10 text-white'
                              : 'text-white/45 hover:text-white/80'
                          }`}
                        >
                          Use image URL
                        </button>
                      </div>
                    </div>

                    {coverMethod === 'none' ? (
                      <p className="mt-4 rounded-xl border border-dashed border-white/10 bg-white/[0.02] p-4 text-sm text-white/45">
                        Soundwave will use its default cover artwork.
                      </p>
                    ) : coverMethod === 'file' ? (
                      <label className="mt-4 block cursor-pointer rounded-xl border border-dashed border-white/15 bg-white/[0.025] p-4 transition hover:border-[#1ed760]/35 hover:bg-[#1ed760]/[0.035]">
                        <span className="text-sm font-medium text-white/80">
                          Choose a cover image
                        </span>
                        <input
                          name="coverFile"
                          type="file"
                          accept="image/avif,image/jpeg,image/png,image/webp"
                          onChange={(event) => handleUploadFileChange(event, 'cover')}
                          className="mt-3 block w-full text-sm text-gray-300 file:mr-3 file:rounded-full file:border-0 file:bg-white/10 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-white/15"
                        />
                        {coverFile && (
                          <span className="mt-2 block truncate text-xs text-white/45">
                            {coverFile.name} · {(coverFile.size / (1024 * 1024)).toFixed(1)} MB
                          </span>
                        )}
                        <span className="mt-2 block text-xs text-white/35">
                          JPG, PNG, WEBP or AVIF · up to 10 MB
                        </span>
                      </label>
                    ) : (
                      <label className="mt-4 block text-sm font-medium">
                        Public image URL
                        <input
                          name="coverImageUrl"
                          type="url"
                          maxLength={2048}
                          value={coverImageUrl}
                          onChange={(event) => setCoverImageUrl(event.target.value)}
                          placeholder="https://images.example.com/cover.jpg"
                          className="ui-field mt-2"
                        />
                      </label>
                    )}
                  </div>

                  <div className="flex min-h-44 flex-col items-center justify-center rounded-2xl border border-white/10 bg-black/15 p-4 text-center">
                    {coverPreviewSource ? (
                      <img
                        src={coverPreviewSource}
                        alt="Selected cover preview"
                        className="h-28 w-28 rounded-2xl border border-white/10 object-cover shadow-xl shadow-black/30"
                      />
                    ) : (
                      <span className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-white/35">
                        <ImagePlus size={26} aria-hidden="true" />
                      </span>
                    )}
                    <span className="mt-3 text-xs font-medium text-white/45">
                      Cover preview
                    </span>
                  </div>
                </div>
              </fieldset>

            {(uploadError || successMessage) && (
              <p
                className={`rounded-xl border px-4 py-3 text-sm ${uploadError ? 'border-red-400/20 bg-red-400/5 text-red-300' : 'border-[#1ed760]/20 bg-[#1ed760]/5 text-[#9ef0b8]'}`}
                role={uploadError ? 'alert' : 'status'}
              >
                {uploadError || successMessage}
              </p>
            )}

            {isUploading && (
              <div aria-live="polite">
                <div className="mb-2 flex justify-between text-xs text-gray-400">
                  <span>Uploading audio and saving track details</span>
                  <span>{uploadProgress}%</span>
                </div>
                <progress
                  value={uploadProgress}
                  max="100"
                  aria-label="Song upload progress"
                  className="h-2 w-full accent-[#1ed760]"
                />
              </div>
            )}

              <div className="sticky bottom-24 z-30 flex flex-wrap items-center gap-4 rounded-2xl border border-white/10 bg-[#151b16]/95 p-4 shadow-xl shadow-black/30 backdrop-blur-xl">
                <button
                  type="submit"
                  disabled={
                    isUploading ||
                    isReadingMetadata ||
                    isLoadingSpotifyMetadata ||
                    Boolean(getOnlineLinksError(onlineLinks))
                  }
                  className="ui-button-primary"
                >
                  {isUploading ? 'Uploading track…' : 'Add track to catalog'}
                </button>
                <p className="max-w-lg text-xs leading-5 text-white/40">
                  Only upload audio you own or have permission to stream.
                </p>
              </div>
            </form>
          </div>
        </section>

        <SongManagement
          refreshKey={managementRefresh}
          onSongDeleted={loadStats}
        />
        <UserManagement
          refreshKey={userManagementRefresh}
          onUserDeleted={loadStats}
        />
      </div>
    </main>
  )
}

export default AdminDashboardPage
