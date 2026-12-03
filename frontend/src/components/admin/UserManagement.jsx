import { useCallback, useEffect, useRef, useState } from 'react'
import { Search, ShieldCheck, UserRound } from 'lucide-react'
import { useAuth } from '../../context/useAuth'
import { getApiErrorMessage } from '../../services/api'
import { adminService } from '../../services/adminService'

function UserManagement({ refreshKey, onUserDeleted }) {
  const { user: currentUser } = useAuth()
  const [users, setUsers] = useState([])
  const [userSearch, setUserSearch] = useState('')
  const [page, setPage] = useState(1)
  const [totalUsers, setTotalUsers] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [activeUserId, setActiveUserId] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const requestVersionRef = useRef(0)

  const loadUsers = useCallback(async (
    requestedPage = 1,
    searchTerm = '',
    options = {},
  ) => {
    const requestVersion = ++requestVersionRef.current
    setIsLoading(true)

    try {
      const data = await adminService.getUsers(
        requestedPage,
        searchTerm,
        options,
      )
      if (requestVersion === requestVersionRef.current) {
        setUsers(data.users)
        setTotalUsers(data.totalUsers)
        setTotalPages(data.totalPages)
        setPage(data.page)
        setError('')
      }
    } catch (loadError) {
      if (requestVersion === requestVersionRef.current) {
        setError(getApiErrorMessage(loadError))
      }
    } finally {
      if (requestVersion === requestVersionRef.current) {
        setIsLoading(false)
      }
    }
  }, [])

  const handlePageChange = (requestedPage) => {
    loadUsers(requestedPage, userSearch)
  }

  useEffect(() => {
    const controller = new AbortController()
    const timeout = setTimeout(() => {
      loadUsers(1, userSearch, { signal: controller.signal })
    }, userSearch ? 250 : 0)

    return () => {
      clearTimeout(timeout)
      controller.abort()
      requestVersionRef.current += 1
    }
  }, [loadUsers, refreshKey, userSearch])

  const handleRoleChange = async (userId, role) => {
    setError('')
    setMessage('')
    setActiveUserId(userId)

    try {
      await adminService.updateUserRole(userId, role)
      setMessage('User role updated.')
      await loadUsers(page, userSearch)
    } catch (updateError) {
      const errorMessage = getApiErrorMessage(updateError)
      await loadUsers(page, userSearch)
      setError(errorMessage)
    } finally {
      setActiveUserId('')
    }
  }

  const handleDelete = async (targetUser) => {
    const confirmed = window.confirm(
      `Permanently delete ${targetUser.username} and their playlists? This cannot be undone.`,
    )

    if (!confirmed) {
      return
    }

    setError('')
    setMessage('')
    setActiveUserId(targetUser.id)

    try {
      const result = await adminService.deleteUser(targetUser.id)
      setMessage(result.message)
      const nextPage = users.length === 1 && page > 1 ? page - 1 : page
      await loadUsers(nextPage, userSearch)
      await onUserDeleted()
    } catch (deleteError) {
      setError(getApiErrorMessage(deleteError))
    } finally {
      setActiveUserId('')
    }
  }

  return (
    <section id="manage-users" className="ui-panel mt-8 scroll-mt-6 p-5 sm:p-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9ef0b8]">Community operations</p>
          <h2 className="mt-1 text-xl font-bold sm:text-2xl">Manage users</h2>
          <p className="mt-2 text-sm text-gray-400">
            {userSearch.trim()
              ? `${totalUsers} matching ${totalUsers === 1 ? 'account' : 'accounts'}`
              : `${totalUsers} registered ${totalUsers === 1 ? 'user' : 'users'}`}.
            {' '}Account deletion also removes owned playlists.
          </p>
        </div>
        <button
          type="button"
          onClick={() => handlePageChange(page)}
          disabled={isLoading}
          className="rounded-full border border-white/15 px-4 py-2 text-sm font-semibold transition hover:border-white/50 hover:bg-white/5 disabled:opacity-60"
        >
          Refresh
        </button>
      </div>

      {error && <p className="mt-4 rounded-xl border border-red-400/20 bg-red-400/5 px-4 py-3 text-sm text-red-300" role="alert">{error}</p>}
      {message && <p className="mt-4 rounded-xl border border-[#1ed760]/20 bg-[#1ed760]/5 px-4 py-3 text-sm text-[#9ef0b8]" role="status">{message}</p>}
      <label className="relative mt-5 block max-w-xl">
          <span className="sr-only">Search all users</span>
          <Search size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" aria-hidden="true" />
          <input
            type="search"
            value={userSearch}
            onChange={(event) => setUserSearch(event.target.value)}
            placeholder="Search all users by name or email"
            className="w-full rounded-xl border border-white/10 bg-[#101310] py-3 pl-11 pr-4 text-sm outline-none transition placeholder:text-gray-500 focus:border-[#86efac]/60"
          />
      </label>
      {isLoading && <p className="mt-5 rounded-xl border border-white/5 bg-black/10 p-4 text-sm text-gray-400" role="status">Loading users…</p>}
      {!isLoading && users.length === 0 && (
        <p className="mt-5 rounded-xl border border-dashed border-white/10 bg-black/10 p-5 text-sm text-gray-400">
          {userSearch.trim() ? `No accounts match “${userSearch}”.` : 'No user accounts found.'}
        </p>
      )}

      <div className="mt-5 space-y-3">
        {users.map((targetUser) => {
          const isCurrentUser = targetUser.id === currentUser.id
          const isBusy = activeUserId === targetUser.id

          return (
            <article
              key={targetUser.id}
              className="flex flex-col gap-4 rounded-2xl border border-white/5 bg-black/10 p-4 transition hover:border-white/10 sm:flex-row sm:items-center"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/5 text-gray-300">
                {targetUser.role === 'admin' ? (
                  <ShieldCheck size={19} className="text-[#9ef0b8]" aria-hidden="true" />
                ) : (
                  <UserRound size={19} aria-hidden="true" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">
                  {targetUser.username}
                  {isCurrentUser && <span className="ml-2 rounded-full bg-white/5 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-gray-400">(you)</span>}
                </p>
                <p className="truncate text-sm text-gray-400">{targetUser.email}</p>
                <p className="mt-1 text-xs text-gray-500">
                  Joined {new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(targetUser.createdAt))}
                </p>
              </div>
              <label className="text-sm text-gray-300">
                Role
                <select
                  value={targetUser.role}
                  onChange={(event) => handleRoleChange(targetUser.id, event.target.value)}
                  disabled={isBusy || isCurrentUser}
                  aria-label={`Role for ${targetUser.username}`}
                  className="ml-2 rounded-xl border border-white/10 bg-[#101310] px-3 py-2 text-white outline-none transition focus:border-[#86efac]/60 disabled:opacity-60"
                >
                  <option value="user">User</option>
                  <option value="admin">Admin</option>
                </select>
              </label>
              <button
                type="button"
                onClick={() => handleDelete(targetUser)}
                disabled={isBusy || isCurrentUser}
                className="rounded-full border border-red-400/25 px-4 py-2 text-sm font-semibold text-red-300 transition hover:border-red-300 hover:bg-red-400/5 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isBusy ? 'Working…' : 'Delete account'}
              </button>
            </article>
          )
        })}
      </div>

      {totalPages > 1 && (
        <div className="mt-5 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => handlePageChange(page - 1)}
            disabled={page <= 1 || isLoading}
            className="rounded-full border border-white/15 px-4 py-2 text-sm font-semibold transition hover:bg-white/5 disabled:opacity-50"
          >
            Previous
          </button>
          <p className="text-sm text-gray-400">Page {page} of {totalPages}</p>
          <button
            type="button"
            onClick={() => handlePageChange(page + 1)}
            disabled={page >= totalPages || isLoading}
            className="rounded-full border border-white/15 px-4 py-2 text-sm font-semibold transition hover:bg-white/5 disabled:opacity-50"
          >
            Next
          </button>
        </div>
      )}
    </section>
  )
}

export default UserManagement
