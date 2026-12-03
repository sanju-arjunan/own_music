import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import Song from '../models/Song.js'
import Playlist from '../models/Playlist.js'
import User from '../models/User.js'

const userPageSize = 25
const validRoles = new Set(['user', 'admin'])
const allowedAdminAccountFields = new Set(['username', 'email', 'password'])
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export const createAdminUser = async (request, response) => {
  const body = request.body ?? {}

  if (Object.keys(body).some((field) => !allowedAdminAccountFields.has(field))) {
    return response.status(400).json({
      message: 'Unsupported account details were provided.',
    })
  }

  const { username, email, password } = body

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

  const hashedPassword = await bcrypt.hash(password, 12)
  const user = await User.create({
    username: cleanUsername,
    email: cleanEmail,
    password: hashedPassword,
    role: 'admin',
  })

  return response.status(201).json({
    user: {
      id: user._id.toString(),
      username: user.username,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
    },
  })
}

export const getAdminStats = async (_request, response) => {
  const [totalSongs, totalUsers] = await Promise.all([
    Song.countDocuments(),
    User.countDocuments(),
  ])

  return response.json({ totalSongs, totalUsers })
}

export const getAdminUsers = async (request, response) => {
  const pageValue = request.query.page ?? '1'
  const searchValue = request.query.q ?? ''

  if (
    typeof pageValue !== 'string' ||
    !/^\d+$/.test(pageValue) ||
    !Number.isSafeInteger(Number(pageValue)) ||
    Number(pageValue) < 1
  ) {
    return response.status(400).json({ message: 'Page must be a positive integer.' })
  }

  if (typeof searchValue !== 'string' || searchValue.length > 100) {
    return response.status(400).json({
      message: 'User search must be a single text value of 100 characters or fewer.',
    })
  }

  const searchTerm = searchValue.trim()
  const filter = searchTerm
    ? {
        $or: [
          { username: { $regex: escapeRegex(searchTerm), $options: 'i' } },
          { email: { $regex: escapeRegex(searchTerm), $options: 'i' } },
        ],
      }
    : {}
  const requestedPage = Number(pageValue)
  const totalUsers = await User.countDocuments(filter)
  const totalPages = Math.ceil(totalUsers / userPageSize)
  const page = Math.min(requestedPage, Math.max(totalPages, 1))
  const users = await User.find(filter)
    .select('username email role createdAt')
    .sort({ createdAt: -1, _id: -1 })
    .skip((page - 1) * userPageSize)
    .limit(userPageSize)
    .lean()

  return response.json({
    users: users.map(({ _id, ...user }) => ({ id: _id.toString(), ...user })),
    totalUsers,
    page,
    pageSize: userPageSize,
    totalPages,
  })
}

export const updateUserRole = async (request, response) => {
  if (!mongoose.isObjectIdOrHexString(request.params.id)) {
    return response.status(400).json({ message: 'Invalid user ID.' })
  }

  const { role } = request.body ?? {}

  if (!validRoles.has(role)) {
    return response.status(400).json({ message: 'Role must be user or admin.' })
  }

  const user = await User.findById(request.params.id)

  if (!user) {
    return response.status(404).json({ message: 'User not found.' })
  }

  if (
    user._id.toString() === request.user._id.toString() &&
    role !== 'admin'
  ) {
    return response.status(409).json({
      message: 'You cannot remove your own administrator role.',
    })
  }

  if (user.role === 'admin' && role === 'user') {
    const remainingAdmins = await User.countDocuments({
      role: 'admin',
      _id: { $ne: user._id },
    })

    if (remainingAdmins === 0) {
      return response.status(409).json({
        message: 'The last administrator cannot be demoted.',
      })
    }
  }

  user.role = role
  await user.save()

  return response.json({
    user: {
      id: user._id.toString(),
      username: user.username,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
    },
  })
}

export const deleteAdminUser = async (request, response) => {
  if (!mongoose.isObjectIdOrHexString(request.params.id)) {
    return response.status(400).json({ message: 'Invalid user ID.' })
  }

  if (
    request.params.id.toLowerCase() ===
    request.user._id.toString().toLowerCase()
  ) {
    return response.status(409).json({
      message: 'You cannot delete the account you are currently using.',
    })
  }

  const user = await User.findById(request.params.id)

  if (!user) {
    return response.status(404).json({ message: 'User not found.' })
  }

  if (user.role === 'admin') {
    const remainingAdmins = await User.countDocuments({
      role: 'admin',
      _id: { $ne: user._id },
    })

    if (remainingAdmins === 0) {
      return response.status(409).json({
        message: 'The last administrator account cannot be deleted.',
      })
    }
  }

  const playlists = await Playlist.deleteMany({ user: user._id })
  await User.deleteOne({ _id: user._id })

  return response.json({
    deletedUserId: user._id.toString(),
    deletedPlaylists: playlists.deletedCount,
    message: 'User account and owned playlists were permanently deleted.',
  })
}
