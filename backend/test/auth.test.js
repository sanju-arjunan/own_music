import assert from 'node:assert/strict'
import test from 'node:test'
import {
  changePassword,
  login,
  logout,
  register,
  updateProfile,
} from '../controllers/authController.js'
import { authCookieName } from '../config/auth.js'
import requireAuth from '../middleware/requireAuth.js'

const createResponse = () => ({
  statusCode: 200,
  body: undefined,
  clearedCookie: undefined,
  status(statusCode) {
    this.statusCode = statusCode
    return this
  },
  json(body) {
    this.body = body
    return this
  },
  clearCookie(name, options) {
    this.clearedCookie = { name, options }
    return this
  },
})

test('register rejects missing fields before accessing the database', async () => {
  const response = createResponse()

  await register({ body: {} }, response)

  assert.equal(response.statusCode, 400)
  assert.equal(response.body.message, 'Username, email, and password are required.')
})

test('login rejects missing credentials before accessing the database', async () => {
  const response = createResponse()

  await login({ body: {} }, response)

  assert.equal(response.statusCode, 400)
  assert.equal(response.body.message, 'Email and password are required.')
})

test('profile updates require the current password', async () => {
  const response = createResponse()

  await updateProfile(
    {
      body: { username: 'new-listener' },
      user: { _id: '507f1f77bcf86cd799439011' },
    },
    response,
  )

  assert.equal(response.statusCode, 400)
  assert.equal(response.body.message, 'Current password is required.')
})

test('profile updates reject invalid usernames before accessing the database', async () => {
  const response = createResponse()

  await updateProfile(
    {
      body: { username: 'ab', currentPassword: 'current-password' },
      user: { _id: '507f1f77bcf86cd799439011' },
    },
    response,
  )

  assert.equal(response.statusCode, 400)
  assert.equal(response.body.message, 'Username must be between 3 and 30 characters.')
})

test('password changes reject short new passwords before accessing the database', async () => {
  const response = createResponse()

  await changePassword(
    {
      body: {
        currentPassword: 'current-password',
        newPassword: 'short',
      },
      user: { _id: '507f1f77bcf86cd799439011' },
    },
    response,
  )

  assert.equal(response.statusCode, 400)
  assert.equal(response.body.message, 'New password must be at least 8 characters.')
})

test('logout clears the authentication cookie', () => {
  const response = createResponse()

  logout({}, response)

  assert.equal(response.clearedCookie.name, authCookieName)
  assert.equal(response.body.message, 'Logged out successfully.')
})

test('protected requests without a cookie are rejected', async () => {
  const response = createResponse()
  let nextCalled = false

  await requireAuth({ cookies: {} }, response, () => {
    nextCalled = true
  })

  assert.equal(response.statusCode, 401)
  assert.equal(nextCalled, false)
})
