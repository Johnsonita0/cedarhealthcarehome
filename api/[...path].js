import acceptCaregiverApplication from './_accept-caregiver-application.js'
import adminMail from './_admin-mail.js'
import adminNewsletter from './_admin-newsletter.js'
import caregiverApplication from './_caregiver-application.js'
import requestCare from './_request-care.js'
import shareStory from './_share-story.js'
import siteContent from './_site-content.js'
import subscribe from './_subscribe.js'
import testimonials from './_testimonials.js'
import verifyCaregiverApplication from './_verify-caregiver-application.js'
import visitorEvents from './_visitor-events.js'
import { sendJson } from './_shared.js'

const handlers = {
  'accept-caregiver-application': acceptCaregiverApplication,
  'admin-mail': adminMail,
  'admin-newsletter': adminNewsletter,
  'caregiver-application': caregiverApplication,
  'request-care': requestCare,
  'share-story': shareStory,
  'site-content': siteContent,
  subscribe,
  testimonials,
  'verify-caregiver-application': verifyCaregiverApplication,
  'visitor-events': visitorEvents,
}

function getApiPath(req) {
  const path = req.query && req.query.path
  if (Array.isArray(path)) return path.join('/')
  if (typeof path === 'string') return path
  return new URL(req.url || '/', 'http://localhost').pathname.replace(/^\/api\/?/, '')
}

export default function handler(req, res) {
  const path = getApiPath(req).replace(/^\/api\/?/, '').replace(/\/+$/, '')
  const route = handlers[path]
  if (!route) return sendJson(res, 404, { error: 'API endpoint not found.' })
  return route(req, res)
}
