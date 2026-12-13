import { enforcePublicFormSecurity, escapeHtml, getCareRequestRecipients, getResendConfig, getSupabaseConfig, insertRow, isHoneypotFilled, renderBrandedEmail, sendEmail, sendJson, validEmail } from './_shared.js'

const allowedRelationships = new Set([
  'Family member',
  'Friend',
  'Healthcare professional',
  'Community organization',
  'Other',
])

function isValidPhone(value) {
  const digits = value.replace(/\D/g, '')
  return /^[+\d\s().-]+$/.test(value) && digits.length >= 7 && digits.length <= 15
}

function referralEmailContent(referral) {
  const rows = [
    ['Referrer', referral.referrer_name],
    ['Referrer contact', referral.referrer_contact],
    ['Referrer WhatsApp', referral.referrer_whatsapp || 'Not provided'],
    ['Person referred', referral.referred_person_name],
    ['Relationship', referral.relationship],
    ['Person referred contact', referral.referred_person_contact || 'Not provided'],
    ['Support requested', referral.support_needs],
    ['Additional context', referral.additional_context || 'Not provided'],
    ['Permission to share contact details', 'Confirmed by the referrer'],
  ]
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-collapse:collapse">${rows.map(([label, value]) => `<tr><td style="padding:9px 0;color:#6b7b70;font-size:13px;font-weight:bold;vertical-align:top">${escapeHtml(label)}</td><td style="padding:9px 0;color:#203529;font-size:13px;white-space:pre-wrap">${escapeHtml(value)}</td></tr>`).join('')}</table>`
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return sendJson(res, 405, { error: 'Method not allowed.' })
  }
  if (!await enforcePublicFormSecurity(req, res, { endpoint: 'referral', maxRequests: 5, windowSeconds: 900 })) return

  const body = req.body && typeof req.body === 'object' ? req.body : {}
  if (isHoneypotFilled(body)) return sendJson(res, 200, { ok: true, notificationSent: true })

  const referrerName = typeof body.referrerName === 'string' ? body.referrerName.trim() : ''
  const referrerContact = typeof body.referrerContact === 'string' ? body.referrerContact.trim() : ''
  const referrerWhatsAppInput = typeof body.referrerWhatsApp === 'string' ? body.referrerWhatsApp.trim() : ''
  const referrerWhatsApp = referrerWhatsAppInput.replace(/\D/g, '')
  const personName = typeof body.personName === 'string' ? body.personName.trim() : ''
  const relationship = typeof body.relationship === 'string' ? body.relationship.trim() : ''
  const personContact = typeof body.personContact === 'string' ? body.personContact.trim() : ''
  const supportNeeds = typeof body.supportNeeds === 'string' ? body.supportNeeds.trim() : ''
  const additionalContext = typeof body.context === 'string' ? body.context.trim() : ''

  if (
    !referrerName || referrerName.length > 120
    || !referrerContact || referrerContact.length > 160
    || (referrerWhatsAppInput && (!isValidPhone(referrerWhatsAppInput) || referrerWhatsAppInput.length > 25))
    || !personName || personName.length > 120
    || !allowedRelationships.has(relationship)
    || personContact.length > 160
    || !supportNeeds || supportNeeds.length > 800
    || additionalContext.length > 600
    || body.consentToShare !== true
  ) {
    return sendJson(res, 400, { error: 'Please check the referral details and confirm you have permission to share the contact information.' })
  }

  const referral = {
    referrer_name: referrerName,
    referrer_contact: referrerContact,
    referrer_whatsapp: referrerWhatsApp || null,
    referred_person_name: personName,
    relationship,
    referred_person_contact: personContact || null,
    support_needs: supportNeeds,
    additional_context: additionalContext,
    consent_to_share: true,
    status: 'new',
  }

  const { config: supabase, missing: missingSupabase } = getSupabaseConfig()
  if (missingSupabase.length) {
    console.error('Referral Supabase configuration is incomplete:', missingSupabase.join(', '))
    return sendJson(res, 503, { error: 'Referral submissions are not available right now. Please call Cedar Healthcare.' })
  }

  try {
    await insertRow(supabase, 'referrals', referral)
  } catch (error) {
    console.error('Unable to save referral:', error)
    return sendJson(res, 502, { error: 'We could not save your referral. Please call Cedar Healthcare instead.' })
  }

  const { config: resend, missing: missingResend } = getResendConfig({ recipient: true })
  if (missingResend.length) {
    console.error('Referral email configuration is incomplete:', missingResend.join(', '))
    return sendJson(res, 200, { ok: true, notificationSent: false })
  }

  let notificationRecipients
  try {
    notificationRecipients = getCareRequestRecipients(resend)
  } catch (error) {
    console.error('Referral email recipients are invalid:', error)
    return sendJson(res, 200, { ok: true, notificationSent: false })
  }

  const notificationSent = await sendEmail(resend, {
    to: notificationRecipients.to,
    bcc: notificationRecipients.bcc,
    subject: 'New referral submitted through Cedar Healthcare website',
    html: renderBrandedEmail({
      preheader: `New referral for ${personName}`,
      title: 'New referral',
      intro: 'A new referral was submitted through the Cedar Healthcare website.',
      content: referralEmailContent(referral),
    }),
    replyTo: validEmail(referrerContact) ? referrerContact : undefined,
  })

  return sendJson(res, 200, { ok: true, notificationSent })
}
