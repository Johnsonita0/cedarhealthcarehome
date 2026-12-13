import assert from 'node:assert/strict'
import { test } from 'node:test'
import handler from '../api/[...path].js'

function createResponse() {
  return {
    headers: {},
    status(code) {
      this.statusCode = code
      return this
    },
    setHeader(name, value) {
      this.headers[name] = value
      return this
    },
    end(body) {
      this.body = body
    },
  }
}

test('dispatches API paths to the existing handlers', async () => {
  const response = createResponse()
  await handler({ method: 'GET', query: { path: ['request-care'] } }, response)
  assert.equal(response.statusCode, 405)
  assert.equal(response.headers.Allow, 'POST')
})

test('returns 404 for paths without a registered handler', () => {
  const response = createResponse()
  handler({ method: 'GET', url: '/api/not-an-endpoint' }, response)
  assert.equal(response.statusCode, 404)
  assert.equal(JSON.parse(response.body).error, 'API endpoint not found.')
})
