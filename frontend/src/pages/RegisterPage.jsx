import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthField from '../components/AuthField'
import AuthLayout from '../components/AuthLayout'
import { useAuth } from '../context/useAuth'
import { getApiErrorMessage } from '../services/api'

function RegisterPage() {
  const { register, initializationError } = useAuth()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)

    try {
      await register({ username, email, password })
      navigate('/', { replace: true })
    } catch (requestError) {
      setError(getApiErrorMessage(requestError))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Join to build your personal music library."
      footer={
        <p>
          Already registered?{' '}
          <Link className="font-semibold text-[#9ef0b8] hover:text-white hover:underline" to="/login">
            Sign in
          </Link>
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
          id="username"
          label="Username"
          autoComplete="username"
          minLength={3}
          value={username}
          onChange={(event) => setUsername(event.target.value)}
        />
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
          label="Password (at least 8 characters)"
          type="password"
          autoComplete="new-password"
          minLength={8}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <button
          type="submit"
          disabled={isSubmitting}
          className="ui-button-primary w-full py-3.5 hover:scale-[1.01]"
        >
          {isSubmitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>
    </AuthLayout>
  )
}

export default RegisterPage
