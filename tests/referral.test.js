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

function validAssessment() {
  return {
    requestType: 'assessment',
    name: 'Jordan Client',
    contact: 'jordan@example.com',
    whatsappNumber: '+1 224 555 0182',
    relationship: 'Family member',
    zipCode: '60601',
    services: ['Companionship', 'Meal preparation'],
    startTimeframe: 'Within the next month',
    details: 'Please call in the afternoon.',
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

test('stores structured free assessment answers and includes them in the inbox message', async () => {
  configureEnvironment()
  const requests = []
  globalThis.fetch = async (url, options) => {
    const target = new URL(url)
    requests.push({ target, options })
    if (target.pathname.endsWith('/rpc/consume_api_rate_limit')) {
      return { ok: true, json: async () => true }
    }
    if (target.pathname === '/rest/v1/care_requests') return { ok: true, text: async () => '' }
    if (target.hostname === 'api.resend.com') return { ok: true }
    assert.fail(`Unexpected request: ${target.href}`)
  }

  const response = createResponse()
  await handler(createRequest('POST', validAssessment()), response)

  assert.equal(response.statusCode, 200)
  const insert = requests.find(({ target }) => target.pathname === '/rest/v1/care_requests')
  assert.ok(insert)
  assert.deepEqual(JSON.parse(insert.options.body), {
    full_name: 'Jordan Client',
    contact: 'jordan@example.com',
    whatsapp_number: '12245550182',
    message: [
      'Free care assessment request',
      'Relationship to the person needing care: Family member',
      'ZIP code: 60601',
      'Support to discuss: Companionship, Meal preparation',
      'When support may be needed: Within the next month',
      'Additional non-sensitive details: Please call in the afternoon.',
    ].join('\n'),
    request_type: 'assessment',
    relationship: 'Family member',
    service_zip_code: '60601',
    requested_services: ['Companionship', 'Meal preparation'],
    desired_start: 'Within the next month',
    additional_details: 'Please call in the afternoon.',
  })
  const emailRequest = requests.find(({ target }) => target.hostname === 'api.resend.com')
  assert.ok(emailRequest)
  assert.match(JSON.parse(emailRequest.options.body).subject, /free care assessment/i)
})

test('rejects invalid assessment values without saving a request', async () => {
  configureEnvironment()
  globalThis.fetch = async (url) => {
    const target = new URL(url)
    if (target.pathname.endsWith('/rpc/consume_api_rate_limit')) {
      return { ok: true, json: async () => true }
    }
    assert.fail(`Invalid assessment data must not be sent to Supabase: ${target.href}`)
  }

  for (const body of [
    { ...validAssessment(), zipCode: 'not-a-zip' },
    { ...validAssessment(), services: ['Home nursing'] },
    { ...validAssessment(), startTimeframe: 'Tomorrow' },
  ]) {
    const response = createResponse()
    await handler(createRequest('POST', body), response)
    assert.equal(response.statusCode, 400)
  }
})

test('keeps general care requests compatible with the structured request schema', async () => {
  configureEnvironment()
  const requests = []
  globalThis.fetch = async (url, options) => {
    const target = new URL(url)
    requests.push({ target, options })
    if (target.pathname.endsWith('/rpc/consume_api_rate_limit')) {
      return { ok: true, json: async () => true }
    }
    if (target.pathname === '/rest/v1/care_requests') return { ok: true, text: async () => '' }
    if (target.hostname === 'api.resend.com') return { ok: true }
    assert.fail(`Unexpected request: ${target.href}`)
  }

  const response = createResponse()
  await handler(createRequest('POST', {
    name: 'Taylor Client',
    contact: 'taylor@example.com',
    message: 'Please contact me about care.',
  }), response)

  assert.equal(response.statusCode, 200)
  const insert = requests.find(({ target }) => target.pathname === '/rest/v1/care_requests')
  assert.ok(insert)
  const savedRequest = JSON.parse(insert.options.body)
  assert.equal(savedRequest.request_type, 'general')
  assert.equal(savedRequest.message, 'Please contact me about care.')
  assert.equal(savedRequest.relationship, null)
  assert.deepEqual(savedRequest.requested_services, [])
})
