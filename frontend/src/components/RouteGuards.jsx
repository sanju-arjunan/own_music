import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

function RouteLoading() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6 text-gray-300">
      <p
        className="rounded-2xl border border-white/10 bg-[#181818]/90 px-5 py-4 shadow-xl shadow-black/20"
        role="status"
      >
        Checking your sign-in…
      </p>
    </main>
  )
}

export function ProtectedRoute({ children }) {
  const { user, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return <RouteLoading />
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  return children
}

export function GuestRoute({ children }) {
  const { user, isLoading } = useAuth()

  if (isLoading) {
    return <RouteLoading />
  }

  if (user) {
    return <Navigate to="/" replace />
  }

  return children
}

export function AdminRoute({ children }) {
  const { user, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return <RouteLoading />
  }

  if (!user) {
    return <Navigate to="/admin/login" replace state={{ from: location }} />
  }

  if (user.role !== 'admin') {
    return <Navigate to="/" replace />
  }

  return children
}
