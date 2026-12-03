import { Music2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

const linkClassName = (isActive) =>
  `shrink-0 rounded-full px-3.5 py-2 text-sm font-semibold transition ${
    isActive
      ? 'bg-[#1ed760]/15 text-[#9ef0b8] shadow-inner shadow-[#1ed760]/5'
      : 'text-gray-400 hover:bg-white/5 hover:text-white'
  }`

function AppHeader({ activePage, children }) {
  const { user } = useAuth()

  return (
    <header className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-3 rounded-2xl border border-white/[0.07] bg-[#101310]/70 px-3 py-3 shadow-lg shadow-black/10 backdrop-blur-xl sm:px-4">
      <Link to="/" className="order-1 flex shrink-0 items-center gap-2.5 rounded-xl px-1 py-1">
        <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#4ade80] to-[#16a34a] text-black shadow-lg shadow-green-950/30">
          <Music2 size={20} aria-hidden="true" />
        </span>
        <span className="text-lg font-extrabold tracking-tight text-white">
          Soundwave
        </span>
      </Link>

      <nav
        aria-label="Main navigation"
        className="order-3 flex w-full max-w-full items-center gap-1 overflow-x-auto rounded-full border border-white/5 bg-black/20 p-1 sm:order-2 sm:w-auto"
      >
        <Link
          to="/"
          aria-current={activePage === 'home' ? 'page' : undefined}
          className={linkClassName(activePage === 'home')}
        >
          Home
        </Link>
        <Link
          to="/search"
          aria-current={activePage === 'search' ? 'page' : undefined}
          className={linkClassName(activePage === 'search')}
        >
          Search
        </Link>
        <Link
          to="/library"
          aria-current={activePage === 'library' ? 'page' : undefined}
          className={linkClassName(activePage === 'library')}
        >
          Your library
        </Link>
        <Link
          to="/settings"
          aria-current={activePage === 'settings' ? 'page' : undefined}
          className={linkClassName(activePage === 'settings')}
        >
          Settings
        </Link>
        {user?.role === 'admin' && (
          <Link
            to="/admin"
            aria-current={activePage === 'admin' ? 'page' : undefined}
            className={linkClassName(activePage === 'admin')}
          >
            Admin
          </Link>
        )}
      </nav>

      <div className="order-2 ml-auto flex shrink-0 items-center gap-3 sm:order-3">
        {children}
      </div>
    </header>
  )
}

export default AppHeader
