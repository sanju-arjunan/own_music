import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import AuthField from '../components/AuthField'
import AuthLayout from '../components/AuthLayout'
import { useAuth } from '../context/useAuth'
import { getApiErrorMessage } from '../services/api'

function LoginPage({ adminOnly = false }) {
  const { login, logout, user, isLoading, initializationError } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  if (adminOnly && isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center px-6 text-gray-300">
      <p className="rounded-2xl border border-white/10 bg-[#181818] px-5 py-4" role="status">Checking your sign-in…</p>
      </main>
    )
  }

  if (adminOnly && user?.role === 'admin') {
    return <Navigate to="/admin" replace />
  }

  const handleSwitchAccount = async () => {
    setError('')
    setIsSubmitting(true)

    try {
      await logout()
    } catch (requestError) {
      setError(getApiErrorMessage(requestError))
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)

    try {
      const signedInUser = await login({ email, password })

      if (adminOnly && signedInUser.role !== 'admin') {
        await logout()
        setError('This account does not have administrator access.')
        return
      }

      const destination = adminOnly
        ? '/admin'
        : location.state?.from?.pathname || '/'
      navigate(destination, { replace: true })
    } catch (requestError) {
      setError(getApiErrorMessage(requestError))
    } finally {
      setIsSubmitting(false)
    }
  }

  if (adminOnly && user) {
    return (
      <AuthLayout
        title="Administrator sign in"
        subtitle="Sign out of this account to use an administrator account."
        footer={
          <Link className="font-semibold text-[#9ef0b8] hover:text-white hover:underline" to="/login">
            Back to user sign in
          </Link>
        }
      >
        {error && (
          <p className="mb-5 text-sm text-red-200" role="alert">
            {error}
          </p>
        )}
        <p className="mb-5 text-sm text-gray-300">
          Currently signed in as {user.email}.
        </p>
        <button
          type="button"
          onClick={handleSwitchAccount}
          disabled={isSubmitting}
          className="ui-button-primary w-full"
        >
          {isSubmitting ? 'Signing out…' : 'Sign out and switch accounts'}
        </button>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      title={adminOnly ? 'Administrator sign in' : 'Welcome back'}
      subtitle={
        adminOnly
          ? 'Sign in with an administrator account.'
          : 'Sign in to continue to your music library.'
      }
      footer={
        <p>
          {adminOnly ? (
            <Link className="font-semibold text-[#9ef0b8] hover:text-white hover:underline" to="/login">
              Back to user sign in
            </Link>
          ) : (
            <>
              New here?{' '}
              <Link className="font-semibold text-[#9ef0b8] hover:text-white hover:underline" to="/register">
                Create an account
              </Link>
              <span className="mx-2 text-gray-600">·</span>
              <Link className="font-semibold text-[#9ef0b8] hover:text-white hover:underline" to="/admin/login">
                Admin sign in
              </Link>
            </>
          )}
        </p>
      }
    >
      {(initializationError || error) && (
        <p
          className="mb-5 rounded-xl border border-red-400/20 bg-red-400/5 px-4 py-3 text-sm text-red-200"
          role="alert"
        >
          {error || initializationError}
        </p>
      )}

      <form className="space-y-5" onSubmit={handleSubmit}>
        <AuthField
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <AuthField
          id="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <button
          type="submit"
          disabled={isSubmitting}
          className="ui-button-primary w-full py-3.5 hover:scale-[1.01]"
        >
          {isSubmitting
            ? 'Signing in…'
            : adminOnly
              ? 'Sign in as admin'
              : 'Sign in'}
        </button>
      </form>
    </AuthLayout>
  )
}

export default LoginPage
