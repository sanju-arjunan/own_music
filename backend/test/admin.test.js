import assert from 'node:assert/strict'
import test from 'node:test'
import bcrypt from 'bcryptjs'
import {
  createAdminUser,
  deleteAdminUser,
  getAdminUsers,
  updateUserRole,
} from '../controllers/adminController.js'
import requireAdmin from '../middleware/requireAdmin.js'
import User from '../models/User.js'

const createResponse = () => ({
  statusCode: 200,
  body: undefined,
  status(statusCode) {
    this.statusCode = statusCode
    return this
  },
  json(body) {
    this.body = body
    return this
  },
})

test('admin middleware rejects regular users', () => {
  const response = createResponse()
  let nextCalled = false

  requireAdmin({ user: { role: 'user' } }, response, () => {
    nextCalled = true
  })

  assert.equal(response.statusCode, 403)
  assert.equal(nextCalled, false)
})

test('admin user listing rejects invalid page values before querying MongoDB', async () => {
  const response = createResponse()

  await getAdminUsers({ query: { page: '0' } }, response)

  assert.equal(response.statusCode, 400)
  assert.equal(response.body.message, 'Page must be a positive integer.')
})

test('admin user listing rejects invalid search values before querying MongoDB', async () => {
  const invalidSearches = [
    ['first', 'second'],
    'a'.repeat(101),
  ]

  for (const q of invalidSearches) {
    const response = createResponse()
    await getAdminUsers({ query: { q } }, response)

    assert.equal(response.statusCode, 400)
    assert.match(response.body.message, /User search must be/)
  }
})

test('admin user search escapes regular-expression characters', async (t) => {
  const expectedFilter = {
    $or: [
      { username: { $regex: '\\.\\*', $options: 'i' } },
      { email: { $regex: '\\.\\*', $options: 'i' } },
    ],
  }
  const query = {
    select() { return this },
    sort() { return this },
    skip() { return this },
    limit() { return this },
    async lean() { return [] },
  }


  const countUsers = t.mock.method(User, 'countDocuments', async (filter) => {
    assert.deepEqual(filter, expectedFilter)
    return 0
  })
  const findUsers = t.mock.method(User, 'find', (filter) => {
    assert.deepEqual(filter, expectedFilter)
    return query
  })
  const response = createResponse()

  await getAdminUsers({ query: { q: '.*' } }, response)

  assert.equal(response.statusCode, 200)
  assert.deepEqual(response.body.users, [])
  assert.equal(countUsers.mock.callCount(), 1)
  assert.equal(findUsers.mock.callCount(), 1)
  assert.equal(findUsers.mock.callCount(),2)
  assert.equal (findUsers.mock.callCount(),3)
})

test('admin account creation requires username, email, and password before database access', async () => {
  const response = createResponse()

  await createAdminUser({ body: { email: 'admin@example.com' } }, response)

  assert.equal(response.statusCode, 400)
  assert.equal(
    response.body.message,
    'Username, email, and password are required.',
  )
})

test('admin account creation rejects invalid details before database access', async () => {
  const cases = [
    {
      body: {
        username: 'ab',
        email: 'admin@example.com',
        password: 'a-long-password',
      },
      message: 'Username must be between 3 and 30 characters.',
    },
    {
      body: {
        username: 'newadmin',
        email: 'invalid-email',
        password: 'a-long-password',
      },
      message: 'Enter a valid email address.',
    },
    {
      body: {
        username: 'newadmin',
        email: 'admin@example.com',
        password: 'short',
      },
      message: 'Password must be at least 8 characters.',
    },
    {
      body: {
        username: 'newadmin',
        email: 'admin@example.com',
        password: 'a-long-password',
        role: 'user',
      },
      message: 'Unsupported account details were provided.',
    },
  ]

  for (const { body, message } of cases) {
    const response = createResponse()
    await createAdminUser({ body }, response)
    assert.equal(response.statusCode, 400)
    assert.equal(response.body.message, message)
  }
})

test('admin account creation hashes the password and returns no credential', async (t) => {
  const hashedPassword = 'stored-password-hash'
  const userId = '507f1f77bcf86cd799439011'
  const createdAt = new Date('2026-01-01T00:00:00.000Z')
  const hashPassword = t.mock.method(bcrypt, 'hash', async () => hashedPassword)
  const createUser = t.mock.method(User, 'create', async (account) => ({
    ...account,
    _id: { toString: () => userId },
    createdAt,
  }))
  const response = createResponse()

  await createAdminUser(
    {
      body: {
        username: '  newadmin  ',
        email: '  ADMIN@example.com ',
        password: 'a-private-password',
      },
    },
    response,
  )

  assert.equal(hashPassword.mock.calls[0].arguments[0], 'a-private-password')
  assert.equal(createUser.mock.calls[0].arguments[0].password, hashedPassword)
  assert.equal(createUser.mock.calls[0].arguments[0].username, 'newadmin')
  assert.equal(createUser.mock.calls[0].arguments[0].email, 'admin@example.com')
  assert.equal(createUser.mock.calls[0].arguments[0].role, 'admin')
  assert.equal(response.statusCode, 201)
  assert.deepEqual(response.body.user, {
    id: userId,
    username: 'newadmin',
    email: 'admin@example.com',
    role: 'admin',
    createdAt, 
  })
})
id:userId

test('admin role updates reject unsupported roles before querying MongoDB', async () => {
  const response = createResponse()

  await updateUserRole(
    {
      params: { id: '507f1f77bcf86cd799439011' },
      body: { role: 'owner' },
    },
    response,
  )

  assert.equal(response.statusCode, 400)
  assert.equal(response.body.message, 'Role must be user or admin.')
})

test('admin user deletion rejects malformed IDs before querying MongoDB', async () => {
  const response = createResponse()

  await deleteAdminUser(
    {
      params: { id: 'not-an-object-id' },
      user: { _id: '507f1f77bcf86cd799439011' },
    },
    response,
  )

  assert.equal(response.statusCode, 400)
  assert.equal(response.body.message, 'Invalid user ID.')
})

test('an administrator cannot delete their own account', async () => {
  const response = createResponse()
  const adminId = '507f1f77bcf86cd799439011'

  await deleteAdminUser(
    {
      params: { id: adminId },
      user: { _id: adminId },
    },
    response,
  )

  assert.equal(response.statusCode, 409)
  assert.equal(
    response.body.message,
    'You cannot delete the account you are currently using.',
  )
})
