import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { getApiErrorMessage, isRequestCanceled } from '../services/api'
import { authService } from '../services/authService'
import { AuthContext } from './AuthContext'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [initializationError, setInitializationError] = useState('')

  useEffect(() => {
    let isMounted = true
    const controller = new AbortController()

    const loadProfile = async () => {
      try {
        const { user: profile } = await authService.getProfile({
          signal: controller.signal,
        })
        if (isMounted) {
          setUser(profile)
        }
      } catch (error) {
        if (
          isMounted &&
          !isRequestCanceled(error) &&
          error?.response?.status !== 401
        ) {
          setInitializationError(getApiErrorMessage(error))
        }
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    loadProfile()

    return () => {
      isMounted = false
      controller.abort()
    }
  }, [])

  const login = useCallback(async (credentials) => {
    const { user: signedInUser } = await authService.login(credentials)
    setUser(signedInUser)
    setInitializationError('')
    return signedInUser
  }, [])

  const register = useCallback(async (credentials) => {
    const { user: newUser } = await authService.register(credentials)
    setUser(newUser)
    setInitializationError('')
    return newUser
  }, [])

  const logout = useCallback(async () => {
    await authService.logout()
    setUser(null)
  }, [])

  const updateProfile = useCallback(async (changes) => {
    const { user: updatedUser } = await authService.updateProfile(changes)
    setUser(updatedUser)
    return updatedUser
  }, [])

  const value = useMemo(
    () => ({
      user,
      isLoading,
      initializationError,
      login,
      register,
      logout,
      updateProfile,
    }),
    [user, isLoading, initializationError, login, register, logout, updateProfile],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
