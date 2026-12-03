import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'
import { getJwtSecret, authCookieName } from '../config/auth.js'
import User from '../models/User.js'

const sendUnauthenticated = (response) =>
  response.status(401).json({ message: 'Authentication required.' })

const requireAuth = async (request, response, next) => {
  const token = request.cookies?.[authCookieName]

  if (!token) {
    return sendUnauthenticated(response)
  }

  try {
    const payload = jwt.verify(token, getJwtSecret())

    if (
      typeof payload !== 'object' ||
      typeof payload.sub !== 'string' ||
      !mongoose.isValidObjectId(payload.sub)
    ) {
      return sendUnauthenticated(response)
    }

    const user = await User.findById(payload.sub).select(
      'username email role favourites recentlyPlayed createdAt',
    )

    if (!user) {
      return sendUnauthenticated(response)
    }

    request.user = user
    return next()
  } catch (error) {
    if (
      error instanceof jwt.JsonWebTokenError ||
      error instanceof jwt.TokenExpiredError
    ) {
      return response.status(401).json({ message: 'Session is invalid or expired.' })
    }

    return next(error)
  }
}

export default requireAuth
