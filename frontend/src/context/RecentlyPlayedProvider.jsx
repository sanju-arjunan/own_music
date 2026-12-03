import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { getApiErrorMessage } from '../services/api'
import { recentlyPlayedService } from '../services/recentlyPlayedService'
import { useAuth } from './useAuth'
import { RecentlyPlayedContext } from './RecentlyPlayedContext'

const maximumRecentSongs = 50

export function RecentlyPlayedProvider({ children }) {
  const { user } = useAuth()
  const userId = user?.id
  const userIdRef = useRef(userId)
  const requestVersionRef = useRef(0)
  const [recentlyPlayed, setRecentlyPlayed] = useState([])
  const [loadedUserId, setLoadedUserId] = useState('')
  const loadedUserIdRef = useRef(loadedUserId)
  const [loadError, setLoadError] = useState(null)

  useEffect(() => {
    userIdRef.current = userId
  }, [userId])

  useEffect(() => {
    loadedUserIdRef.current = loadedUserId
  }, [loadedUserId])

  useEffect(() => {
    let isMounted = true
    const controller = new AbortController()

    if (!userId) {
      return undefined
    }

    const requestVersion = ++requestVersionRef.current

    recentlyPlayedService
      .getRecentlyPlayed({ signal: controller.signal })
      .then(({ recentlyPlayed: savedSongs }) => {
        if (isMounted && requestVersion === requestVersionRef.current) {
          setRecentlyPlayed(savedSongs)
          setLoadedUserId(userId)
          setLoadError(null)
        }
      })
      .catch((requestError) => {
        if (isMounted && requestVersion === requestVersionRef.current) {
          if (loadedUserIdRef.current !== userId) {
            setRecentlyPlayed([])
          }
          setLoadedUserId(userId)
          setLoadError({
            userId,
            message: getApiErrorMessage(requestError),
          })
        }
      })

    return () => {
      isMounted = false
      controller.abort()
    }
  }, [userId])

  const recordRecentlyPlayed = useCallback(
    async (song) => {
      if (!userId || !song?._id) {
        return
      }

      try {
        await recentlyPlayedService.recordPlay(song._id)

        if (userIdRef.current !== userId) {
          return
        }

        requestVersionRef.current += 1
        setRecentlyPlayed((current) =>
          [song, ...current.filter((item) => item._id !== song._id)].slice(
            0,
            maximumRecentSongs,
          ),
        )
        setLoadedUserId(userId)
        setLoadError(null)
      } catch (requestError) {
        if (userIdRef.current === userId) {
          setLoadError({
            userId,
            message: getApiErrorMessage(requestError),
          })
        }
      }
    },
    [userId],
  )

  const visibleRecentlyPlayed = useMemo(
    () => (userId && loadedUserId === userId ? recentlyPlayed : []),
    [loadedUserId, recentlyPlayed, userId],
  )
  const isLoading = Boolean(userId && loadedUserId !== userId)
  const error =
    userId && loadError?.userId === userId ? loadError.message : ''

  const value = useMemo(
    () => ({
      recentlyPlayed: visibleRecentlyPlayed,
      isLoading,
      error,
      recordRecentlyPlayed,
    }),
    [error, isLoading, recordRecentlyPlayed, visibleRecentlyPlayed],
  )

  return (
    <RecentlyPlayedContext.Provider value={value}>
      {children}
    </RecentlyPlayedContext.Provider>
  )
}
