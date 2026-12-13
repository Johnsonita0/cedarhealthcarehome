import { useEffect, useState } from 'react'
import { Brand, FormStatus, Icon, PublicMobileNav } from '../components/UI.jsx'

const phoneNumber = '224-204-3281'
const phoneLink = 'tel:+12242043281'
const emailAddress = 'cedarhealthcarehome@gmail.com'

const services = [
  ['Personal care', 'Respectful help with bathing, dressing, grooming, safe mobility, and daily routines.'],
  ['Specialized care', 'Personalized non-medical support shaped around individual routines, preferences, and changing needs.'],
  ['Companionship', 'Friendly conversation, shared activities, and reassuring company at home.'],
  ['Homemaker services', 'Help with meal preparation, light housekeeping, errands, and everyday tasks.'],
  ['24/7 availability', 'Around-the-clock support options, scheduled according to your care needs and availability.'],
]

function PageHeader() {
  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <Brand />
        <nav className="desktop-nav" aria-label="Main navigation">
          <a href="/">Home</a>
          <a href="/about">About</a>
          <a href="/services">Services</a>
          <a href="/careers">Careers</a>
          <a href="/contact">Contact</a>
          <a href="/referrals">Referrals</a>
        </nav>
        <a className="button button--small button--green" href="/contact">Contact Cedar</a>
      </div>
    </header>
  )
}

function PageFooter() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="site-footer__bottom">
          <span>© {new Date().getFullYear()} Cedar Healthcare, LLC. All rights reserved.</span>
          <div><a href="/privacy">Privacy policy</a><a href="/terms">Terms of use</a></div>
        </div>
      </div>
    </footer>
  )
}

function CareerForm() {
  const [status, setStatus] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  async function submit(event) {
    event.preventDefault()
    if (submitting) return
    const form = event.currentTarget
    const formData = new FormData(form)
    setSubmitting(true)
    setStatus({ type: 'loading', message: 'Submitting your application…' })
    try {
      const payload = {
        full_name: formData.get('fullName'),
        email: formData.get('email'),
        phone: formData.get('phone'),
        gender: formData.get('gender'),
        role: formData.get('role'),
        website: formData.get('website') || '',
      }
      const response = await fetch('/api/caregiver-application', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'We could not submit your application.')
      form.reset()
      setStatus({ type: 'success', message: `Thank you. Your application was received${result.referenceCode ? `. Reference: ${result.referenceCode}` : '.'}` })
    } catch (error) {
      setStatus({ type: 'error', message: error.message || 'We could not submit your application.' })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className="content-page__form" onSubmit={submit} aria-busy={submitting}>
      <input className="form-trap" name="website" tabIndex="-1" autoComplete="off" aria-hidden="true" />
      <label htmlFor="career-name">Full name *</label>
      <input id="career-name" name="fullName" autoComplete="name" required />
      <label htmlFor="career-email">Email address *</label>
      <input id="career-email" name="email" type="email" autoComplete="email" required />
      <label htmlFor="career-phone">WhatsApp phone number *</label>
      <input id="career-phone" name="phone" type="tel" autoComplete="tel" required />
      <label htmlFor="career-gender">Gender *</label>
      <select id="career-gender" name="gender" required>
        <option value="">Select gender</option>
        <option>Male</option>
        <option>Female</option>
      </select>
      <label htmlFor="career-role">Care role *</label>
      <select id="career-role" name="role" required>
        <option value="">Select a role</option>
        {services.map(([title]) => <option key={title}>{title}</option>)}
      </select>
      <button className="button button--green" type="submit" disabled={submitting}>{submitting ? 'Submitting…' : 'Submit application'}</button>
      <FormStatus status={status} />
    </form>
  )
}

function ContactForm() {
  const [status, setStatus] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    if (submitting) return
    const form = event.currentTarget
    const formData = new FormData(form)
    setSubmitting(true)
    setStatus({ type: 'loading', message: 'Sending your request…' })
    try {
      const response = await fetch('/api/request-care', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(formData)),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'Your request could not be sent.')
      form.reset()
      setStatus({
        type: result.notificationSent === false ? 'notice' : 'success',
        message: result.notificationSent === false
          ? 'Your request was received, but we could not notify our team by email. Please call us so we can follow up.'
          : 'Thank you. Your request has been sent to our team.',
      })
    } catch (error) {
      setStatus({ type: 'error', message: error.message || 'Your request could not be sent.' })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className="content-page__form" onSubmit={handleSubmit} aria-busy={submitting}>
      <input className="form-trap" name="website" tabIndex="-1" autoComplete="off" aria-hidden="true" />
      <label htmlFor="contact-name">Your name *</label>
      <input id="contact-name" name="name" autoComplete="name" maxLength="120" required />
      <label htmlFor="contact-contact">Phone or email *</label>
      <input id="contact-contact" name="contact" autoComplete="email" maxLength="160" required />
      <label htmlFor="contact-whatsapp">WhatsApp number</label>
      <input id="contact-whatsapp" name="whatsappNumber" type="tel" maxLength="25" />
      <label htmlFor="contact-message">How can we help? *</label>
      <textarea id="contact-message" name="message" rows="5" maxLength="2000" required />
      <button className="button button--green" type="submit" disabled={submitting}>{submitting ? 'Sending…' : 'Send a care request'}</button>
      <FormStatus status={status} />
    </form>
  )
}

function ReferralForm() {
  const [status, setStatus] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    if (submitting) return
    const form = event.currentTarget
    const formData = new FormData(form)
    const message = [
      `Referral for: ${formData.get('personName')}`,
      `Relationship to referred person: ${formData.get('relationship')}`,
      `Person referred contact: ${formData.get('personContact') || 'Not provided'}`,
      `Support requested: ${formData.get('supportNeeds')}`,
      `Additional context: ${formData.get('context') || 'None provided'}`,
      'Permission to share contact details: Confirmed by the referrer',
    ].join('\n')

    if (message.length > 2000) {
      setStatus({ type: 'error', message: 'Please shorten the details so the referral can be submitted.' })
      return
    }

    setSubmitting(true)
    setStatus({ type: 'loading', message: 'Sending your referral…' })
    try {
      const response = await fetch('/api/request-care', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.get('referrerName'),
          contact: formData.get('referrerContact'),
          whatsappNumber: formData.get('referrerWhatsApp') || '',
          message,
          website: formData.get('website') || '',
        }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'Your referral could not be sent.')
      form.reset()
      setStatus({
        type: result.notificationSent === false ? 'notice' : 'success',
        message: result.notificationSent === false
          ? 'Your referral was received, but we could not notify our team by email. Please call us so we can follow up.'
          : 'Thank you. Your referral has been sent to our team.',
      })
    } catch (error) {
      setStatus({ type: 'error', message: error.message || 'Your referral could not be sent.' })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className="content-page__form" onSubmit={handleSubmit} aria-busy={submitting}>
      <input className="form-trap" name="website" tabIndex="-1" autoComplete="off" aria-hidden="true" />
      <label htmlFor="referrer-name">Your name *</label>
      <input id="referrer-name" name="referrerName" autoComplete="name" maxLength="120" required />
      <label htmlFor="referrer-contact">Your phone or email *</label>
      <input id="referrer-contact" name="referrerContact" maxLength="160" required />
      <label htmlFor="referrer-whatsapp">Your WhatsApp number</label>
      <input id="referrer-whatsapp" name="referrerWhatsApp" type="tel" maxLength="25" />
      <label htmlFor="referral-person-name">Person you’re referring *</label>
      <input id="referral-person-name" name="personName" maxLength="120" required />
      <label htmlFor="referral-relationship">Your relationship to them *</label>
      <select id="referral-relationship" name="relationship" required>
        <option value="">Select a relationship</option>
        <option>Family member</option>
        <option>Friend</option>
        <option>Healthcare professional</option>
        <option>Community organization</option>
        <option>Other</option>
      </select>
      <label htmlFor="referral-person-contact">Their phone or email, if available</label>
      <input id="referral-person-contact" name="personContact" maxLength="160" />
      <label htmlFor="referral-support">What support may they need? *</label>
      <textarea id="referral-support" name="supportNeeds" rows="4" maxLength="800" required />
      <label htmlFor="referral-context">Anything else Cedar should know?</label>
      <textarea id="referral-context" name="context" rows="3" maxLength="600" />
      <label className="content-page__consent">
        <input name="consent" type="checkbox" required />
        <span>I have permission from this person or their authorized representative to share these contact details with Cedar Healthcare.</span>
      </label>
      <p className="content-page__privacy-note">Please don’t include medical records or sensitive health details in this form. Cedar can discuss needs privately when the team follows up.</p>
      <button className="button button--green" type="submit" disabled={submitting}>{submitting ? 'Sending…' : 'Send referral'}</button>
      <FormStatus status={status} />
    </form>
  )
}

function ContentPage() {
  const path = window.location.pathname.replace(/\/+$/, '')
  const [title, ...rest] = path === '/about'
    ? ['About Cedar', 'Good care begins with being heard.', 'Cedar Healthcare provides compassionate, personalized non-medical home care in Chicago. We take time to understand each person’s routines, preferences, and goals.']
    : path === '/services'
      ? ['Our services', 'Support for the way you live.', 'Explore practical, respectful home-care services designed around changing needs and everyday life.']
      : path === '/careers'
        ? ['Careers', 'Make a meaningful difference.', 'Join a team that brings patience, respect, and compassion to everyday care.']
        : path === '/referrals'
          ? ['Referrals', 'Connect someone with care.', 'Refer a family member, friend, or community member who may benefit from compassionate support at home.']
          : ['Contact Cedar', 'Start a conversation.', 'Talk with our team about care, service availability, or questions for your family.']

  useEffect(() => {
    document.title = `${title} | Cedar Healthcare`
  }, [title])

  return (
    <>
      <PageHeader />
      <main className="content-page">
        <section className="content-page__hero">
          <div className="container">
            <p className="eyebrow"><span className="eyebrow__line" /> Cedar Healthcare, LLC</p>
            <h1>{rest[0] || title}</h1>
            <p>{rest[1]}</p>
          </div>
        </section>

        {path === '/services' && (
          <section className="content-page__section">
            <div className="container content-page__cards">
              {services.map(([serviceTitle, description]) => (
                <article className="content-page__card" key={serviceTitle}>
                  <Icon name="health" size={24} />
                  <h2>{serviceTitle}</h2>
                  <p>{description}</p>
                </article>
              ))}
            </div>
          </section>
        )}

        {path === '/about' && (
          <section className="content-page__section">
            <div className="container content-page__two-column">
              <article><p className="eyebrow"><span className="eyebrow__line" /> Our mission</p><h2>Care with purpose.</h2><p>To provide attentive home care that supports dignity, independence, and well-being, one person’s needs at a time.</p></article>
              <article><p className="eyebrow"><span className="eyebrow__line" /> Our vision</p><h2>A brighter kind of care.</h2><p>A community where individuals and families can find dependable, compassionate support at home through every season of life.</p></article>
            </div>
          </section>
        )}

        {path === '/careers' && (
          <section className="content-page__section">
            <div className="container content-page__two-column content-page__two-column--form">
              <div><p className="eyebrow"><span className="eyebrow__line" /> Join our team</p><h2>Caregivers are welcome here.</h2><p>We are building a compassionate home-care team that treats clients with respect, patience, and dignity.</p><ul><li>Supportive team culture</li><li>Meaningful client relationships</li><li>Flexible scheduling options</li></ul></div>
              <CareerForm />
            </div>
          </section>
        )}

        {path === '/contact' && (
          <section className="content-page__section">
            <div className="container content-page__two-column content-page__two-column--form">
              <div>
                <p className="eyebrow"><span className="eyebrow__line" /> Contact Cedar</p>
                <h2>We’re here to listen.</h2>
                <p>Call, email, or send a care request. Our team can answer questions and discuss possible next steps.</p>
                <div className="content-page__contact-list">
                  <a href={phoneLink}><Icon name="phone" size={18} /><span><strong>Call Cedar</strong><small>{phoneNumber}</small></span></a>
                  <a href={`https://wa.me/12242043281?text=${encodeURIComponent('Hello Cedar Healthcare, I have a question about home care.')}`} target="_blank" rel="noreferrer"><Icon name="whatsapp" size={18} /><span><strong>WhatsApp</strong><small>Message our team</small></span></a>
                  <a href={`mailto:${emailAddress}`}><Icon name="mail" size={18} /><span><strong>Email</strong><small>{emailAddress}</small></span></a>
                  <div><Icon name="pin" size={18} /><span><strong>Office</strong><small>7412 N Western Ave, Chicago, IL 60645</small></span></div>
                </div>
                <p className="content-page__referral-link">Referring someone? <a href="/referrals">Use our referral form <Icon name="arrow" size={15} /></a></p>
              </div>
              <ContactForm />
            </div>
          </section>
        )}

        {path === '/referrals' && (
          <>
            <section className="content-page__section">
              <div className="container content-page__cards">
                <article className="content-page__card"><Icon name="people" size={24} /><h2>Who can refer?</h2><p>Family members, friends, healthcare professionals, and community organizations can contact Cedar about support for someone.</p></article>
                <article className="content-page__card"><Icon name="health" size={24} /><h2>What happens next?</h2><p>Our team reviews the referral and follows up with the contact provided to learn about routines, preferences, and possible service options.</p></article>
                <article className="content-page__card"><Icon name="care" size={24} /><h2>Share with permission</h2><p>Please make sure you have permission to share the person’s contact details. Avoid sending medical records or sensitive health information.</p></article>
              </div>
            </section>
            <section className="content-page__section content-page__section--referral">
              <div className="container content-page__two-column content-page__two-column--form">
                <div>
                  <p className="eyebrow"><span className="eyebrow__line" /> Make a referral</p>
                  <h2>Help us make the first connection.</h2>
                  <p>Share a few details so our team can follow up. A referral is a first conversation, not a commitment to begin services.</p>
                  <p>Prefer to speak with someone? Call <a href={phoneLink}>{phoneNumber}</a> or email <a href={`mailto:${emailAddress}`}>{emailAddress}</a>.</p>
                </div>
                <ReferralForm />
              </div>
            </section>
          </>
        )}
      </main>
      <PageFooter />
      <PublicMobileNav />
    </>
  )
}

export default ContentPage
