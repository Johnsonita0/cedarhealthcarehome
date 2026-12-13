import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import handler from '../api/_request-care.js'

const environmentKeys = [
  'PUBLIC_SITE_URL',
  'PUBLIC_SITE_ALLOWED_ORIGINS',
  'SUPABASE_URL',
  'SUPABASE_SERVICE_ROLE_KEY',
  'RESEND_API_KEY',
  'RESEND_FROM_EMAIL',
  'CARE_REQUEST_RECIPIENT',
]
const previousEnvironment = Object.fromEntries(environmentKeys.map((key) => [key, process.env[key]]))
const previousFetch = globalThis.fetch

function configureEnvironment() {
  process.env.PUBLIC_SITE_URL = 'https://www.cedarhealthcarehome.com'
  delete process.env.PUBLIC_SITE_ALLOWED_ORIGINS
  process.env.SUPABASE_URL = 'https://cedar-test.supabase.co'
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-role-secret'
  process.env.RESEND_API_KEY = 'test-resend-key'
  process.env.RESEND_FROM_EMAIL = 'support@cedarhealthcarehome.com'
  process.env.CARE_REQUEST_RECIPIENT = 'admin@cedarhealthcarehome.com'
}

function createRequest(method, body) {
  return {
    method,
    body,
    headers: {
      origin: 'https://www.cedarhealthcarehome.com',
      'x-forwarded-for': '203.0.113.8',
    },
    socket: {},
  }
}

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

function validReferral() {
  return {
    requestType: 'referral',
    referrerName: 'Alex Referrer',
    referrerContact: 'alex@example.com',
    referrerWhatsApp: '+1 224 555 0182',
    personName: 'Sam Client',
    relationship: 'Family member',
    personContact: 'sam@example.com',
    supportNeeds: 'Help with daily routines.',
    context: 'Please call after 3 pm.',
    consentToShare: true,
    website: '',
  }
}

afterEach(() => {
  for (const key of environmentKeys) {
    if (previousEnvironment[key] === undefined) delete process.env[key]
    else process.env[key] = previousEnvironment[key]
  }
  globalThis.fetch = previousFetch
})

test('rejects unsupported methods without contacting Supabase', async () => {
  configureEnvironment()
  globalThis.fetch = () => assert.fail('Unsupported methods must not call Supabase')

  const response = createResponse()
  await handler(createRequest('GET', {}), response)

  assert.equal(response.statusCode, 405)
  assert.equal(response.headers.Allow, 'POST')
})

test('requires a supported relationship and explicit consent', async () => {
  configureEnvironment()
  globalThis.fetch = async () => ({ ok: true, json: async () => true })

  for (const body of [
    { ...validReferral(), relationship: 'Unknown' },
    { ...validReferral(), consentToShare: false },
  ]) {
    const response = createResponse()
    await handler(createRequest('POST', body), response)
    assert.equal(response.statusCode, 400)
    assert.match(JSON.parse(response.body).error, /permission/i)
  }
})

test('stores structured referral details and emails the team', async () => {
  configureEnvironment()
  const requests = []
  globalThis.fetch = async (url, options) => {
    const target = new URL(url)
    requests.push({ target, options })
    if (target.pathname.endsWith('/rpc/consume_api_rate_limit')) {
      return { ok: true, json: async () => true }
    }
    if (target.pathname === '/rest/v1/referrals') return { ok: true, text: async () => '' }
    if (target.hostname === 'api.resend.com') return { ok: true }
    assert.fail(`Unexpected request: ${target.href}`)
  }

  const response = createResponse()
  await handler(createRequest('POST', validReferral()), response)

  assert.equal(response.statusCode, 200)
  assert.deepEqual(JSON.parse(response.body), { ok: true, notificationSent: true })
  const insert = requests.find(({ target }) => target.pathname === '/rest/v1/referrals')
  assert.ok(insert)
  assert.equal(insert.options.method, 'POST')
  assert.deepEqual(JSON.parse(insert.options.body), {
    referrer_name: 'Alex Referrer',
    referrer_contact: 'alex@example.com',
    referrer_whatsapp: '12245550182',
    referred_person_name: 'Sam Client',
    relationship: 'Family member',
    referred_person_contact: 'sam@example.com',
    support_needs: 'Help with daily routines.',
    additional_context: 'Please call after 3 pm.',
    consent_to_share: true,
    status: 'new',
  })
  const emailRequest = requests.find(({ target }) => target.hostname === 'api.resend.com')
  assert.ok(emailRequest)
  assert.match(JSON.parse(emailRequest.options.body).subject, /new referral/i)
})
