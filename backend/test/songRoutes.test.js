import assert from 'node:assert/strict'
import test from 'node:test'
import songRoutes from '../routes/songRoutes.js'

test('song routes load and export an Express router', () => {
  assert.equal(typeof songRoutes, 'function')
})
