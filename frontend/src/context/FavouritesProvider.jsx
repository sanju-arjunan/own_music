import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from './useAuth'
import { FavouritesContext } from './FavouritesContext'
import { favouriteService } from '../services/favouriteService'
import { getApiErrorMessage } from '../services/api'

export function FavouritesProvider({ children }) {
  const { user } = useAuth()
  const userId = user?.id
  const [favourites, setFavourites] = useState([])
  const [pendingSongIds, setPendingSongIds] = useState([])
  const [loadedUserId, setLoadedUserId] = useState('')
  const loadedUserIdRef = useRef(loadedUserId)
  const [loadError, setLoadError] = useState(null)

  useEffect(() => {
    loadedUserIdRef.current = loadedUserId
  }, [loadedUserId])

  useEffect(() => {
    let isMounted = true
    const controller = new AbortController()

    if (!userId) {
      return undefined
    }

    favouriteService
      .getFavourites({ signal: controller.signal })
      .then(({ favourites: savedFavourites }) => {
        if (isMounted) {
          setFavourites(savedFavourites)
          setLoadedUserId(userId)
          setLoadError(null)
        }
      })
      .catch((requestError) => {
        if (isMounted) {
          if (loadedUserIdRef.current !== userId) {
            setFavourites([])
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

  const visibleFavourites = useMemo(
    () => (userId && loadedUserId === userId ? favourites : []),
    [favourites, loadedUserId, userId],
  )
  const isLoading = Boolean(userId && loadedUserId !== userId)
  const error =
    userId && loadError?.userId === userId ? loadError.message : ''

  const isFavourite = useCallback(
    (songId) => visibleFavourites.some((song) => song._id === songId),
    [visibleFavourites],
  )

  const toggleFavourite = useCallback(
    async (song) => {
      if (pendingSongIds.includes(song._id)) {
        return
      }

      setPendingSongIds((ids) => [...ids, song._id])

      try {
        if (isFavourite(song._id)) {
          await favouriteService.removeFavourite(song._id)
          setFavourites((current) =>
            current.filter((item) => item._id !== song._id),
          )
        } else {
          await favouriteService.addFavourite(song._id)
          setFavourites((current) =>
            current.some((item) => item._id === song._id)
              ? current
              : [...current, song],
          )
        }
        setLoadError(null)
      } finally {
        setPendingSongIds((ids) => ids.filter((id) => id !== song._id))
      }
    },
    [isFavourite, pendingSongIds],
  )

  const value = useMemo(
    () => ({
      favourites: visibleFavourites,
      isLoading,
      error,
      pendingSongIds,
      isFavourite,
      toggleFavourite,
    }),
    [
      error,
      visibleFavourites,
      isFavourite,
      isLoading,
      pendingSongIds,
      toggleFavourite,
    ],
  )

  return (
    <FavouritesContext.Provider value={value}>
      {children}
    </FavouritesContext.Provider>
  )
}
