import { useContext } from 'react'
import { RecentlyPlayedContext } from './RecentlyPlayedContext'

export function useRecentlyPlayed() {
  const context = useContext(RecentlyPlayedContext)

  if (context === null) {
    throw new Error(
      'useRecentlyPlayed must be used inside a RecentlyPlayedProvider.',
    )
  }

  return context
}
