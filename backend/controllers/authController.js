import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import User from '../models/User.js'
import {
  authCookieName,
  authCookieOptions,
  getJwtSecret,
} from '../config/auth.js'

const createToken = (userId, secret) =>
  jwt.sign({ sub: userId.toString() }, secret, { expiresIn: '7d' })

const setAuthCookie = (response, userId, secret) => {
  response.cookie(authCookieName, createToken(userId, secret), authCookieOptions)
}

const serializeUser = (user) => ({
  id: user._id.toString(),
  username: user.username,
  email: user.email,
  role: user.role,
  favourites: user.favourites,
  createdAt: user.createdAt,
})

export const register = async (request, response) => {
  const { username, email, password } = request.body ?? {}

  if (
    typeof username !== 'string' ||
    typeof email !== 'string' ||
    typeof password !== 'string'
  ) {
    return response.status(400).json({
      message: 'Username, email, and password are required.',
    })
  }

  const cleanUsername = username.trim()
  const cleanEmail = email.trim().toLowerCase()

  if (cleanUsername.length < 3 || cleanUsername.length > 30) {
    return response.status(400).json({
      message: 'Username must be between 3 and 30 characters.',
    })
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return response.status(400).json({ message: 'Enter a valid email address.' })
  }

  if (password.length < 8) {
    return response.status(400).json({
      message: 'Password must be at least 8 characters.',
    })
  }

  const secret = getJwtSecret()
  const existingUser = await User.exists({
    $or: [{ email: cleanEmail }, { username: cleanUsername }],
  })

  if (existingUser) {
    return response.status(409).json({
      message: 'That email or username is already registered.',
    })
  }

  const hashedPassword = await bcrypt.hash(password, 12)
  const user = await User.create({
    username: cleanUsername,
    email: cleanEmail,
    password: hashedPassword,
  })

  setAuthCookie(response, user._id, secret)
  return response.status(201).json({ user: serializeUser(user) })
}

export const login = async (request, response) => {
  const { email, password } = request.body ?? {}

  if (typeof email !== 'string' || typeof password !== 'string') {
    return response.status(400).json({ message: 'Email and password are required.' })
  }

  const secret = getJwtSecret()
  const user = await User.findOne({ email: email.trim().toLowerCase() }).select(
    '+password',
  )

  if (!user || !(await bcrypt.compare(password, user.password))) {
    return response.status(401).json({ message: 'Invalid email or password.' })
  }

  setAuthCookie(response, user._id, secret)
  return response.json({ user: serializeUser(user) })
}

export const logout = (_request, response) => {
  response.clearCookie(authCookieName, {
    httpOnly: authCookieOptions.httpOnly,
    secure: authCookieOptions.secure,
    sameSite: authCookieOptions.sameSite,
    path: authCookieOptions.path,
  })

  return response.json({ message: 'Logged out successfully.' })
}

export const getProfile = (request, response) => {
  return response.json({ user: serializeUser(request.user) })
}

export const updateProfile = async (request, response) => {
  const body = request.body ?? {}
  const allowedFields = ['username', 'email', 'currentPassword']

  if (Object.keys(body).some((field) => !allowedFields.includes(field))) {
    return response.status(400).json({ message: 'Unsupported account details were provided.' })
  }

  const hasUsername = Object.hasOwn(body, 'username')
  const hasEmail = Object.hasOwn(body, 'email')

  if (!hasUsername && !hasEmail) {
    return response.status(400).json({
      message: 'Provide a username or email address to update.',
    })
  }

  if (typeof body.currentPassword !== 'string' || !body.currentPassword) {
    return response.status(400).json({ message: 'Current password is required.' })
  }

  const changes = {}

  if (hasUsername) {
    if (typeof body.username !== 'string') {
      return response.status(400).json({ message: 'Username must be text.' })
    }

    const username = body.username.trim()
    if (username.length < 3 || username.length > 30) {
      return response.status(400).json({
        message: 'Username must be between 3 and 30 characters.',
      })
    }

    changes.username = username
  }

  if (hasEmail) {
    if (typeof body.email !== 'string') {
      return response.status(400).json({ message: 'Email must be text.' })
    }

    const email = body.email.trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return response.status(400).json({ message: 'Enter a valid email address.' })
    }

    changes.email = email
  }

  const user = await User.findById(request.user._id).select('+password')

  if (!user) {
    return response.status(404).json({ message: 'Account not found.' })
  }

  if (!(await bcrypt.compare(body.currentPassword, user.password))) {
    return response.status(401).json({ message: 'Current password is incorrect.' })
  }

  const changedFields = Object.entries(changes).filter(
    ([field, value]) => user[field] !== value,
  )

  if (changedFields.length === 0) {
    return response.json({ user: serializeUser(user) })
  }

  const duplicateFilters = changedFields.map(([field, value]) => ({ [field]: value }))
  const existingUser = await User.findOne({
    _id: { $ne: user._id },
    $or: duplicateFilters,
  })

  if (existingUser) {
    return response.status(409).json({
      message: 'That email or username is already in use.',
    })
  }

  Object.assign(user, Object.fromEntries(changedFields))
  await user.save()

  return response.json({ user: serializeUser(user) })
}

export const changePassword = async (request, response) => {
  const body = request.body ?? {}

  if (
    Object.keys(body).some(
      (field) => !['currentPassword', 'newPassword'].includes(field),
    )
  ) {
    return response.status(400).json({ message: 'Unsupported password fields were provided.' })
  }

  if (typeof body.currentPassword !== 'string' || !body.currentPassword) {
    return response.status(400).json({ message: 'Current password is required.' })
  }

  if (typeof body.newPassword !== 'string' || body.newPassword.length < 8) {
    return response.status(400).json({
      message: 'New password must be at least 8 characters.',
    })
  }

  const user = await User.findById(request.user._id).select('+password')

  if (!user) {
    return response.status(404).json({ message: 'Account not found.' })
  }

  if (!(await bcrypt.compare(body.currentPassword, user.password))) {
    return response.status(401).json({ message: 'Current password is incorrect.' })
  }

  if (await bcrypt.compare(body.newPassword, user.password)) {
    return response.status(400).json({
      message: 'Choose a new password that differs from your current password.',
    })
  }

  user.password = await bcrypt.hash(body.newPassword, 12)
  await user.save()

  return response.json({ message: 'Password updated successfully.' })
}
