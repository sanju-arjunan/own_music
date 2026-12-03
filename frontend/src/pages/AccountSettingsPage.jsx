import { useState } from 'react'
import AppHeader from '../components/AppHeader'
import AuthField from '../components/AuthField'
import { useAuth } from '../context/useAuth'
import { getApiErrorMessage } from '../services/api'
import { authService } from '../services/authService'

function AccountSettingsPage() {
  const { user, updateProfile } = useAuth()
  const [username, setUsername] = useState(user.username)
  const [email, setEmail] = useState(user.email)
  const [profilePassword, setProfilePassword] = useState('')
  const [profileError, setProfileError] = useState('')
  const [profileMessage, setProfileMessage] = useState('')
  const [isSavingProfile, setIsSavingProfile] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [passwordMessage, setPasswordMessage] = useState('')
  const [isSavingPassword, setIsSavingPassword] = useState(false)

  const handleProfileSubmit = async (event) => {
    event.preventDefault()
    setProfileError('')
    setProfileMessage('')
    setIsSavingProfile(true)

    try {
      await updateProfile({ username, email, currentPassword: profilePassword })
      setProfilePassword('')
      setProfileMessage('Account details updated.')
    } catch (requestError) {
      setProfileError(getApiErrorMessage(requestError))
    } finally {
      setIsSavingProfile(false)
    }
  }

  const handlePasswordSubmit = async (event) => {
    event.preventDefault()
    setPasswordError('')
    setPasswordMessage('')

    if (newPassword !== confirmPassword) {
      setPasswordError('The new passwords do not match.')
      return
    }

    setIsSavingPassword(true)

    try {
      const { message } = await authService.changePassword({
        currentPassword,
        newPassword,
      })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setPasswordMessage(message)
    } catch (requestError) {
      setPasswordError(getApiErrorMessage(requestError))
    } finally {
      setIsSavingPassword(false)
    }
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(ellipse_at_top,_#19382b_0%,_#121212_45%)] px-4 pb-56 pt-5 text-white sm:px-8 sm:pb-36 sm:pt-7">
      <div className="mx-auto max-w-5xl">
        <AppHeader activePage="settings" />
        <section className="relative mt-8 overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-br from-[#1c5537] via-[#17402f] to-[#13251d] p-6 shadow-2xl shadow-black/30 sm:p-9 lg:p-12">
          <div className="pointer-events-none absolute -right-20 -top-32 h-80 w-80 rounded-full bg-[#1ed760]/15 blur-3xl" />
          <div className="relative">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#c5f5d6]">
            Your account
          </p>
          <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-5xl">Account settings</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-white/70 sm:text-base">
            Update your sign-in details. We ask for your current password to confirm changes.
          </p>
          <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/10 px-3 py-2 text-xs text-white/75">
            <span className="h-2 w-2 rounded-full bg-[#1ed760]" />
            Signed in as {user.email}
          </div>
          </div>
        </section>

        <section className="ui-panel mt-6 p-5 sm:p-8">
          <div className="flex items-start gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#1ed760]/10 text-[#9ef0b8]">
              <span className="text-lg font-bold">{user.username.slice(0, 1).toUpperCase()}</span>
            </span>
            <div>
              <h2 className="text-xl font-bold">Profile details</h2>
              <p className="mt-1 text-sm text-gray-400">Manage the name and email on your account.</p>
            </div>
          </div>
          {profileError && (
            <p className="mt-4 rounded-xl border border-red-400/20 bg-red-400/5 px-4 py-3 text-sm text-red-300" role="alert">
              {profileError}
            </p>
          )}
          {profileMessage && (
            <p className="mt-4 rounded-xl border border-[#1ed760]/20 bg-[#1ed760]/5 px-4 py-3 text-sm text-[#9ef0b8]" role="status">
              {profileMessage}
            </p>
          )}
          <form className="mt-6 space-y-5" onSubmit={handleProfileSubmit}>
            <AuthField
              id="settings-username"
              label="Username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              autoComplete="username"
              minLength={3}
            />
            <AuthField
              id="settings-email"
              label="Email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
            />
            <AuthField
              id="profile-current-password"
              label="Current password"
              type="password"
              value={profilePassword}
              onChange={(event) => setProfilePassword(event.target.value)}
              autoComplete="current-password"
            />
            <button
              type="submit"
              disabled={isSavingProfile}
              className="ui-button-primary"
            >
              {isSavingProfile ? 'Saving…' : 'Save profile'}
            </button>
          </form>
        </section>

        <section className="ui-panel mt-5 p-5 sm:p-8">
          <h2 className="text-xl font-bold">Change password</h2>
          <p className="mt-1 text-sm text-gray-400">Use a unique password with at least 8 characters.</p>
          {passwordError && (
            <p className="mt-4 rounded-xl border border-red-400/20 bg-red-400/5 px-4 py-3 text-sm text-red-300" role="alert">
              {passwordError}
            </p>
          )}
          {passwordMessage && (
            <p className="mt-4 rounded-xl border border-[#1ed760]/20 bg-[#1ed760]/5 px-4 py-3 text-sm text-[#9ef0b8]" role="status">
              {passwordMessage}
            </p>
          )}
          <form className="mt-6 space-y-5" onSubmit={handlePasswordSubmit}>
            <AuthField
              id="current-password"
              label="Current password"
              type="password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              autoComplete="current-password"
            />
            <AuthField
              id="new-password"
              label="New password"
              type="password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              autoComplete="new-password"
              minLength={8}
            />
            <AuthField
              id="confirm-new-password"
              label="Confirm new password"
              type="password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              autoComplete="new-password"
              minLength={8}
            />
            <button
              type="submit"
              disabled={isSavingPassword}
              className="ui-button-primary"
            >
              {isSavingPassword ? 'Updating…' : 'Change password'}
            </button>
          </form>
        </section>
      </div>
    </main>
  )
}

export default AccountSettingsPage
