import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { PlayerContext } from './PlayerContext'
import { useRecentlyPlayed } from './useRecentlyPlayed'
import {
  getPlayableSongs,
  getSpotifyEmbedTrackId,
  hasPlayableAudio,
} from '../utils/songPlayback'

export function PlayerProvider({ children }) {
  const audioRef = useRef(null)
  const lastRecordedSongIdRef = useRef('')
  const { recordRecentlyPlayed } = useRecentlyPlayed()
  const [queue, setQueue] = useState([])
  const [currentIndex, setCurrentIndex] = useState(-1)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [volume, setVolume] = useState(0.8)
  const [isShuffle, setIsShuffle] = useState(false)
  const [repeatMode, setRepeatMode] = useState('off')
  const [playerError, setPlayerError] = useState('')
  const [shuffleHistory, setShuffleHistory] = useState([])
  const currentSong = queue[currentIndex] ?? null
  const audioUrl = hasPlayableAudio(currentSong)
    ? currentSong.audioUrl
    : ''

  const selectSong = useCallback((song, songs) => {
    const requestedQueue =
      Array.isArray(songs) && songs.length > 0 ? songs : [song]
    const hasAudio = hasPlayableAudio(song)
    const spotifyTrackId = getSpotifyEmbedTrackId(song)
    const nextQueue = hasAudio
      ? getPlayableSongs(requestedQueue)
      : spotifyTrackId
        ? [song]
        : []
    const selectedIndex = nextQueue.findIndex((item) => item._id === song._id)

    if (nextQueue.length === 0) {
      setIsPlaying(false)
      setPlayerError('This listing has no in-app audio. Use an external listening link.')
      return
    }

    const nextIndex = selectedIndex >= 0 ? selectedIndex : 0
    setQueue(nextQueue)
    setCurrentIndex(nextIndex)
    setCurrentTime(0)
    setDuration(nextQueue[nextIndex].duration || 0)
    setPlayerError('')
    setShuffleHistory([])
    setIsPlaying(hasPlayableAudio(nextQueue[nextIndex]))
  }, [])

  const clearQueue = useCallback(() => {
    const audio = audioRef.current
    if (audio) {
      audio.pause()
      audio.removeAttribute('src')
      audio.load()
    }

    setQueue([])
    setCurrentIndex(-1)
    setIsPlaying(false)
    setCurrentTime(0)
    setDuration(0)
    setPlayerError('')
    setShuffleHistory([])
    lastRecordedSongIdRef.current = ''
  }, [])

  const handlePlayError = useCallback((error) => {
    if (error?.name === 'AbortError') {
      return
    }

    setIsPlaying(false)
    setPlayerError('This audio could not be played. Check the file URL and try again.')
  }, [])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) {
      return
    }

    if (!audioUrl) {
      audio.pause()
      audio.removeAttribute('src')
      audio.load()
      return
    }

    if (audio.src !== audioUrl) {
      audio.src = audioUrl
      audio.load()
    }

    if (isPlaying) {
      audio.play().catch(handlePlayError)
    } else {
      audio.pause()
    }
  }, [audioUrl, handlePlayError, isPlaying])

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume
    }
  }, [volume])

  const play = useCallback(() => {
    if (hasPlayableAudio(currentSong)) {
      setPlayerError('')
      setIsPlaying(true)
    }
  }, [currentSong])

  const pause = useCallback(() => {
    setIsPlaying(false)
  }, [])

  const togglePlayPause = useCallback(() => {
    if (!hasPlayableAudio(currentSong)) {
      return
    }

    if (isPlaying) {
      pause()
    } else {
      play()
    }
  }, [currentSong, isPlaying, pause, play])

  const seekTo = useCallback((time) => {
    const audio = audioRef.current
    if (!audio || !Number.isFinite(time)) {
      return
    }

    const trackLength = Number.isFinite(audio.duration) ? audio.duration : duration
    const boundedTime = Math.max(0, Math.min(time, trackLength || 0))
    audio.currentTime = boundedTime
    setCurrentTime(boundedTime)
  }, [duration])

  const changeVolume = useCallback((nextVolume) => {
    if (!Number.isFinite(nextVolume)) {
      return
    }

    setVolume(Math.max(0, Math.min(nextVolume, 1)))
  }, [])

  const skipNext = useCallback(() => {
    if (!currentSong || queue.length === 0) {
      return
    }

    if (isShuffle && queue.length > 1) {
      const availableIndexes = queue
        .map((_song, index) => index)
        .filter(
          (index) => index !== currentIndex && !shuffleHistory.includes(index),
        )

      if (availableIndexes.length === 0 && repeatMode !== 'all') {
        setIsPlaying(false)
        return
      }

      const candidates =
        availableIndexes.length > 0
          ? availableIndexes
          : queue.map((_song, index) => index).filter((index) => index !== currentIndex)
      const nextIndex = candidates[Math.floor(Math.random() * candidates.length)]

      setShuffleHistory((history) =>
        availableIndexes.length === 0 ? [currentIndex] : [...history, currentIndex],
      )
      setCurrentIndex(nextIndex)
      setCurrentTime(0)
      setPlayerError('')
      return
    }

    if (currentIndex < queue.length - 1) {
      setCurrentIndex(currentIndex + 1)
      setCurrentTime(0)
      setPlayerError('')
      return
    }

    if (repeatMode === 'all' && queue.length > 1) {
      setCurrentIndex(0)
      setCurrentTime(0)
      setPlayerError('')
      return
    }

    if (repeatMode === 'all' && queue.length === 1) {
      seekTo(0)
      return
    }

    setIsPlaying(false)
  }, [
    currentIndex,
    currentSong,
    isShuffle,
    queue,
    repeatMode,
    seekTo,
    shuffleHistory,
  ])

  const skipPrevious = useCallback(() => {
    if (!currentSong || queue.length === 0) {
      return
    }

    const playbackTime = audioRef.current?.currentTime ?? currentTime
    if (playbackTime > 3) {
      seekTo(0)
      return
    }

    if (isShuffle && shuffleHistory.length > 0) {
      const previousIndex = shuffleHistory[shuffleHistory.length - 1]
      setShuffleHistory((history) => history.slice(0, -1))
      setCurrentIndex(previousIndex)
      setCurrentTime(0)
      setPlayerError('')
      return
    }

    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1)
      setCurrentTime(0)
      setPlayerError('')
      return
    }

    if (repeatMode === 'all') {
      setCurrentIndex(queue.length - 1)
      setCurrentTime(0)
      setPlayerError('')
      return
    }

    seekTo(0)
  }, [
    currentIndex,
    currentSong,
    currentTime,
    isShuffle,
    queue,
    repeatMode,
    seekTo,
    shuffleHistory,
  ])

  const toggleShuffle = useCallback(() => {
    setIsShuffle((enabled) => !enabled)
  }, [])

  const cycleRepeatMode = useCallback(() => {
    setRepeatMode((mode) => {
      if (mode === 'off') return 'all'
      if (mode === 'all') return 'one'
      return 'off'
    })
  }, [])

  const handleEnded = useCallback(() => {
    if (repeatMode === 'one' || (repeatMode === 'all' && queue.length === 1)) {
      seekTo(0)
      audioRef.current?.play().catch(handlePlayError)
      return
    }

    skipNext()
  }, [handlePlayError, queue.length, repeatMode, seekTo, skipNext])

  const handleTimeUpdate = useCallback((event) => {
    setCurrentTime(event.currentTarget.currentTime)
  }, [])

  const handleLoadedMetadata = useCallback((event) => {
    const loadedDuration = event.currentTarget.duration
    if (Number.isFinite(loadedDuration) && loadedDuration > 0) {
      setDuration(loadedDuration)
    }
  }, [])

  const handleAudioError = useCallback(() => {
    if (audioUrl) {
      setIsPlaying(false)
      setPlayerError('Unable to load this audio file. Check its storage URL and format.')
    }
  }, [audioUrl])

  const handleAudioPlay = useCallback(() => {
    if (
      !currentSong ||
      lastRecordedSongIdRef.current === currentSong._id
    ) {
      return
    }

    lastRecordedSongIdRef.current = currentSong._id
    recordRecentlyPlayed(currentSong)
  }, [currentSong, recordRecentlyPlayed])

  const value = useMemo(
    () => ({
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
      selectSong,
      clearQueue,
      play,
      pause,
      togglePlayPause,
      skipNext,
      skipPrevious,
      seekTo,
      changeVolume,
      toggleShuffle,
      cycleRepeatMode,
    }),
    [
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
      selectSong,
      clearQueue,
      play,
      pause,
      togglePlayPause,
      skipNext,
      skipPrevious,
      seekTo,
      changeVolume,
      toggleShuffle,
      cycleRepeatMode,
    ],
  )

  return (
    <PlayerContext.Provider value={value}>
      {children}
      <audio
        ref={audioRef}
        preload="metadata"
        className="hidden"
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onEnded={handleEnded}
        onError={handleAudioError}
        onPlay={handleAudioPlay}
      />
    </PlayerContext.Provider>
  )
}
