import { useEffect, useState } from 'react'
import { Brand, FormStatus, FreeAssessmentLink, Icon, PublicMobileNav, SearchableSelect } from '../components/UI.jsx'

const phoneNumber = '224-204-3281'
const phoneLink = 'tel:+12242043281'
const emailAddress = 'support@cedarhealthcarehome.com'
const pageHeroImages = {
  '/about': {
    image: '/care-gallery/care-team-home.jpg',
    position: 'center 50%',
    mobilePosition: 'center 40%',
  },
  '/assessment': {
    image: '/care-gallery/supportive-movement.jpg',
    position: 'center 26%',
    mobilePosition: 'center 0%',
  },
  '/careers': {
    image: '/care-gallery/care-team-diverse.jpg',
    position: 'center 10%',
    mobilePosition: '30% center',
  },
  '/contact': {
    image: '/care-gallery/visit-conversation.jpg',
    position: 'center 24%',
    mobilePosition: 'center 0%',
  },
  '/referrals': {
    image: '/care-gallery/active-listening.jpg',
    position: 'center 30%',
    mobilePosition: 'center 0%',
  },
  '/services': {
    image: '/care-gallery/personal-grooming.jpg',
    position: 'center 25%',
    mobilePosition: 'center 0%',
  },
}

const services = [
  ['Alzheimer’s & Dementia care', 'Patient, compassionate support for daily routines, familiar activities, safety, and changing cognitive needs.'],
  ['Personal Care / ADLs', 'Respectful assistance with bathing, dressing, grooming, toileting, mobility, and other activities of daily living.'],
  ['Errands and Transportation', 'Dependable help with appointments, grocery trips, pharmacy stops, and other everyday transportation needs.'],
  ['Medication reminders', 'Friendly reminders to help clients follow their established medication schedules and self-administer as directed.'],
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
  const [gender, setGender] = useState('')
  const [role, setRole] = useState('')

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
      setGender('')
      setRole('')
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
      <SearchableSelect
        id="career-gender"
        name="gender"
        value={gender}
        options={['Male', 'Female'].map((option) => ({ value: option, label: option }))}
        onChange={setGender}
        placeholder="Search genders..."
        required
      />
      <label htmlFor="career-role">Care role *</label>
      <SearchableSelect
        id="career-role"
        name="role"
        value={role}
        options={services.map(([title]) => ({ value: title, label: title }))}
        onChange={setRole}
        placeholder="Search care roles..."
        required
      />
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
  const [relationship, setRelationship] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    if (submitting) return
    const form = event.currentTarget
    const formData = new FormData(form)
    setSubmitting(true)
    setStatus({ type: 'loading', message: 'Sending your referral…' })
    try {
      const response = await fetch('/api/request-care', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestType: 'referral',
          referrerName: formData.get('referrerName'),
          referrerContact: formData.get('referrerContact'),
          referrerWhatsApp: formData.get('referrerWhatsApp') || '',
          personName: formData.get('personName'),
          relationship: formData.get('relationship'),
          personContact: formData.get('personContact') || '',
          supportNeeds: formData.get('supportNeeds'),
          context: formData.get('context') || '',
          consentToShare: formData.get('consent') === 'on',
          website: formData.get('website') || '',
        }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'Your referral could not be sent.')
      form.reset()
      setRelationship('')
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
      <SearchableSelect
        id="referral-relationship"
        name="relationship"
        value={relationship}
        options={['Family member', 'Friend', 'Healthcare professional', 'Community organization', 'Other'].map((option) => ({ value: option, label: option }))}
        onChange={setRelationship}
        placeholder="Search relationships..."
        required
      />
      <label htmlFor="referral-person-contact">Their phone or email, if available</label>
      <input id="referral-person-contact" name="personContact" maxLength="160" />
      <label htmlFor="referral-support">What general, non-medical support may they be looking for? *</label>
      <textarea id="referral-support" name="supportNeeds" rows="4" maxLength="800" required />
      <label htmlFor="referral-context">Any other non-sensitive context for our team?</label>
      <textarea id="referral-context" name="context" rows="3" maxLength="600" />
      <label className="content-page__consent">
        <input name="consent" type="checkbox" required />
        <span>I have permission from this person or their authorized representative to share these contact details with Cedar Healthcare.</span>
      </label>
      <p className="content-page__privacy-note">This form is for initial, non-sensitive introductions only. Do not include diagnoses, medical records, or other protected health information. Call Cedar before sharing sensitive referral details.</p>
      <button className="button button--green" type="submit" disabled={submitting}>{submitting ? 'Sending…' : 'Send referral'}</button>
      <FormStatus status={status} />
    </form>
  )
}

function AssessmentForm() {
  const [status, setStatus] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [relationship, setRelationship] = useState('')
  const [startTimeframe, setStartTimeframe] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    if (submitting) return
    const form = event.currentTarget
    const formData = new FormData(form)
    const selectedServices = formData.getAll('services').map(String)
    setSubmitting(true)
    setStatus({ type: 'loading', message: 'Sending your assessment request…' })
    try {
      const response = await fetch('/api/request-care', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestType: 'assessment',
          name: formData.get('name'),
          contact: formData.get('contact'),
          whatsappNumber: formData.get('whatsappNumber') || '',
          relationship: formData.get('relationship') || '',
          zipCode: formData.get('zipCode') || '',
          services: selectedServices,
          startTimeframe: formData.get('startTimeframe') || '',
          details: formData.get('details') || '',
          website: formData.get('website') || '',
        }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'Your assessment request could not be sent.')
      form.reset()
      setRelationship('')
      setStartTimeframe('')
      setStatus({
        type: result.notificationSent === false ? 'notice' : 'success',
        message: result.notificationSent === false
          ? 'Your request was received, but we could not notify our team by email. Please call Cedar so we can follow up.'
          : 'Thank you. Your free care assessment request has been sent to our team.',
      })
    } catch (error) {
      setStatus({ type: 'error', message: error.message || 'Your assessment request could not be sent.' })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className="content-page__form assessment-form" onSubmit={handleSubmit} aria-label="Free care assessment request" aria-busy={submitting}>
      <input className="form-trap" name="website" tabIndex="-1" autoComplete="off" aria-hidden="true" />
      <label htmlFor="assessment-name">Your name *</label>
      <input id="assessment-name" name="name" autoComplete="name" maxLength="120" required />
      <label htmlFor="assessment-relationship">Your relationship to the person needing care</label>
      <SearchableSelect
        id="assessment-relationship"
        name="relationship"
        value={relationship}
        options={['Self', 'Family member', 'Friend', 'Healthcare professional', 'Other'].map((option) => ({
          value: option,
          label: option === 'Self' ? 'I am seeking care for myself' : option,
        }))}
        onChange={setRelationship}
        placeholder="Search relationships..."
      />
      <label htmlFor="assessment-contact">Phone or email *</label>
      <input id="assessment-contact" name="contact" autoComplete="email" maxLength="160" required />
      <label htmlFor="assessment-whatsapp">WhatsApp number <span className="story-form__optional">Optional</span></label>
      <input id="assessment-whatsapp" name="whatsappNumber" type="tel" autoComplete="tel" maxLength="25" />
      <label htmlFor="assessment-zip">Service ZIP code <span className="story-form__optional">Optional</span></label>
      <input id="assessment-zip" name="zipCode" inputMode="numeric" autoComplete="postal-code" maxLength="10" />
      <fieldset className="assessment-form__services">
        <legend>What kind of support would you like to discuss?</legend>
        {[
          'Personal care and daily routines',
          'Companionship',
          'Meal preparation',
          'Light housekeeping and errands',
          'Flexible or around-the-clock scheduling',
        ].map((service) => (
          <label key={service}>
            <input name="services" type="checkbox" value={service} />
            <span>{service}</span>
          </label>
        ))}
      </fieldset>
      <label htmlFor="assessment-timeframe">When might you need support?</label>
        <SearchableSelect
          id="assessment-timeframe"
          name="startTimeframe"
          value={startTimeframe}
          options={['As soon as possible', 'Within the next month', 'Planning ahead', 'Not sure'].map((option) => ({ value: option, label: option }))}
          onChange={setStartTimeframe}
          placeholder="Search timeframes..."
        />
      <label htmlFor="assessment-details">Anything else you’d like us to know? <span className="story-form__optional">Optional, non-sensitive details only</span></label>
      <textarea id="assessment-details" name="details" rows="4" maxLength="1000" />
      <p className="content-page__privacy-note">Please keep your answers general. Do not include diagnoses, medical records, or other protected health information.</p>
      <button className="button button--green" type="submit" disabled={submitting}>{submitting ? 'Sending…' : 'Request a free assessment'}</button>
      <FormStatus status={status} />
    </form>
  )
}

function ContentPage() {
  const path = window.location.pathname.replace(/\/+$/, '')
  const [title, ...rest] = path === '/assessment'
    ? ['Free Care Assessment', 'Let’s talk about the support you need.', 'Share a few general details and our team will contact you to discuss non-medical home-care services and availability.']
    : path === '/about'
    ? ['About Cedar', 'Good care begins with being heard.', 'Cedar Healthcare provides compassionate, personalized non-medical home care in Chicago. We take time to understand each person’s routines, preferences, and goals.']
    : path === '/services'
      ? ['Our services', 'Support for the way you live.', 'Explore practical, respectful home-care services designed around changing needs and everyday life.']
      : path === '/careers'
        ? ['Careers', 'Make a meaningful difference.', 'Join a team that brings patience, respect, and compassion to everyday care.']
        : path === '/referrals'
          ? ['Referrals', 'Connect someone with care.', 'Refer a family member, friend, or community member who may benefit from compassionate support at home.']
          : ['Contact Cedar', 'Start a conversation.', 'Talk with our team about care, service availability, or questions for your family.']
  const pageHero = pageHeroImages[path] || pageHeroImages['/services']

  useEffect(() => {
    document.title = `${title} | Cedar Healthcare`
  }, [title])

  return (
    <>
      <PageHeader />
      <main className="content-page">
        <section
          className="content-page__hero"
          style={{
            '--content-page-hero-image': `url("${pageHero.image}")`,
            '--content-page-hero-position': pageHero.position,
            '--content-page-hero-position-mobile': pageHero.mobilePosition,
          }}
        >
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
              <article><p className="eyebrow"><span className="eyebrow__line" /> Our mission</p><h2>Care with purpose.</h2><p>To provide strong, dependable, and compassionate care that supports individuals in living safely and independently at home.</p></article>
              <article><p className="eyebrow"><span className="eyebrow__line" /> Our vision</p><h2>A brighter kind of care.</h2><p>To be a trusted pillar of care in our communities, growing strong roots in service, compassion and excellence.</p></article>
            </div>
            <div className="container">
              <div className="content-page__two-column content-page__founder">
                <article>
                  <p className="eyebrow"><span className="eyebrow__line" /> Meet our founder</p>
                  <h2>Leadership grounded in experience.</h2>
                  <p>The founder and administrator of Cedar Healthcare LLC brings 15 years of caregiving experience and a Bachelor of Healthcare Administration (BHA) degree to the organization.</p>
                  <p>With a strong foundation in healthcare administration and hands-on caregiving experience, she is passionate about delivering compassionate, dependable, quality non-medical home-care services.</p>
                  <p>Her vision is to build a trusted healthcare organization that prioritizes dignity, respect, integrity, and excellence while making a meaningful difference in the lives of individuals and families.</p>
                </article>
                <article>
                  <p className="eyebrow"><span className="eyebrow__line" /> Experience & credentials</p>
                  <h2>Care shaped by knowledge and compassion.</h2>
                  <ul>
                    <li>Bachelor of Healthcare Administration (BHA)</li>
                    <li>15 years of caregiving experience</li>
                    <li>Licensed and insured agency</li>
                  </ul>
                </article>
              </div>
              <div className="content-page__section-heading">
                <p className="eyebrow"><span className="eyebrow__line" /> Our values</p>
                <h2>Compassionate care. Dignified living.</h2>
                <p>These principles guide how we listen, communicate, and support clients and families.</p>
              </div>
              <div className="content-page__cards">
                <article className="content-page__card"><Icon name="care" size={24} /><h2>Compassion</h2><p>We meet people with patience, kindness, and understanding.</p></article>
                <article className="content-page__card"><Icon name="health" size={24} /><h2>Integrity</h2><p>We aim to communicate honestly and act responsibly.</p></article>
                <article className="content-page__card"><Icon name="people" size={24} /><h2>Dignity</h2><p>We respect each person’s choices, privacy, and independence.</p></article>
                <article className="content-page__card"><Icon name="spark" size={24} /><h2>Excellence</h2><p>We strive to make every interaction thoughtful and respectful.</p></article>
                <article className="content-page__card"><Icon name="check" size={24} /><h2>Reliability</h2><p>We value clear communication and following through.</p></article>
              </div>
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
                <article className="content-page__card"><Icon name="people" size={24} /><h2>Who can refer?</h2><p>Families, caregivers, healthcare providers, hospitals, discharge planners, social workers, case managers, and community organizations can contact Cedar about possible non-medical home-care support.</p></article>
                <article className="content-page__card"><Icon name="health" size={24} /><h2>What happens next?</h2><p>Our team follows up to learn about general routines, preferences, location, and the kind of everyday support being considered, then discusses possible services and availability.</p></article>
                <article className="content-page__card"><Icon name="care" size={24} /><h2>Share with permission</h2><p>Please get permission before sharing someone’s contact details. Use this form for a non-sensitive introduction only; do not send medical records or protected health information.</p></article>
              </div>
            </section>
            <section className="content-page__section content-page__section--referral">
              <div className="container content-page__two-column content-page__two-column--form">
                <div>
                  <p className="eyebrow"><span className="eyebrow__line" /> Make a referral</p>
                  <h2>Help us make the first connection.</h2>
                  <p>Families and healthcare partners can share a few non-sensitive details so our team can follow up. A referral is a first conversation, not a commitment to begin services.</p>
                  <p>Prefer to speak with someone? Call <a href={phoneLink}>{phoneNumber}</a> or email <a href={`mailto:${emailAddress}`}>{emailAddress}</a>.</p>
                </div>
                <ReferralForm />
              </div>
            </section>
          </>
        )}

        {path === '/assessment' && (
          <section className="content-page__section">
            <div className="container content-page__two-column content-page__two-column--form">
              <div>
                <p className="eyebrow"><span className="eyebrow__line" /> No-cost first step</p>
                <h2>Tell us what would help.</h2>
                <p>This short form helps our team understand what kind of everyday support you’re looking for. We’ll follow up to discuss services and availability.</p>
                <p>For your privacy, please don’t share medical records, diagnoses, or sensitive health information here.</p>
                <p>Prefer to talk now? Call <a href={phoneLink}>{phoneNumber}</a>.</p>
              </div>
              <AssessmentForm />
            </div>
          </section>
        )}
      </main>
      <PageFooter />
      <PublicMobileNav />
      {path !== '/assessment' && <FreeAssessmentLink />}
    </>
  )
}

export default ContentPage
