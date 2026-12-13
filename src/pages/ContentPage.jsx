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
          <a href="/about">About</a>
          <a href="/services">Services</a>
          <a href="/careers">Careers</a>
          <a href="/contact">Contact / Referrals</a>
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

  async function handleSubmit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const formData = new FormData(form)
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
      setStatus({ type: 'success', message: 'Thank you. Your request has been sent to our team.' })
    } catch (error) {
      setStatus({ type: 'error', message: error.message || 'Your request could not be sent.' })
    }
  }

  return (
    <form className="content-page__form" onSubmit={handleSubmit}>
      <input className="form-trap" name="website" tabIndex="-1" autoComplete="off" aria-hidden="true" />
      <label htmlFor="contact-name">Your name *</label>
      <input id="contact-name" name="name" autoComplete="name" required />
      <label htmlFor="contact-contact">Phone or email *</label>
      <input id="contact-contact" name="contact" autoComplete="email" required />
      <label htmlFor="contact-whatsapp">WhatsApp number</label>
      <input id="contact-whatsapp" name="whatsappNumber" type="tel" />
      <label htmlFor="contact-message">How can we help? *</label>
      <textarea id="contact-message" name="message" rows="5" required />
      <button className="button button--green" type="submit">Send request or referral</button>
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
        : ['Contact & referrals', 'Start a conversation.', 'Request care for yourself or someone you support, or submit a referral to our team.']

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

        {(path === '/contact' || path === '/referrals') && (
          <section className="content-page__section">
            <div className="container content-page__two-column content-page__two-column--form">
              <div>
                <p className="eyebrow"><span className="eyebrow__line" /> Contact Cedar</p>
                <h2>We’re here to listen.</h2>
                <p><a href={phoneLink}>{phoneNumber}</a><br /><a href={`mailto:${emailAddress}`}>{emailAddress}</a></p>
                <p>7412 N Western Ave<br />Chicago, IL 60645</p>
              </div>
              <ContactForm />
            </div>
          </section>
        )}
      </main>
      <PageFooter />
      <PublicMobileNav />
    </>
  )
}

export default ContentPage
