import { useEffect, useRef, useState } from 'react'
import '../styles/birthday.css'

const birthdaySlides = [
  {
    eyebrow: 'A day to celebrate someone extraordinary',
    small: 'Happy Birthday',
    name: 'Mrs. Oluwatosin',
    surname: 'Adekoya',
    message: 'Today we celebrate you — your kindness, your strength, and the warmth you bring to everyone around you.',
    wish: 'May your birthday be as wonderful as you are.',
  },
  {
    eyebrow: 'Celebrating her grace and leadership',
    small: 'With Love',
    name: 'A Remarkable',
    surname: 'Woman',
    message: 'Your vision and caring leadership inspire the Cedar Healthcare family every day.',
    wish: 'Thank you for all that you do.',
  },
  {
    eyebrow: 'Thank you for the lives you touch',
    small: 'With Gratitude',
    name: 'A Caring',
    surname: 'Heart',
    message: 'The compassion you share makes a lasting difference in the lives of so many.',
    wish: 'May the love you give return to you many times over.',
  },
  {
    eyebrow: 'May this new year be unforgettable',
    small: 'God Bless You',
    name: 'Beautiful',
    surname: 'Wishes',
    message: 'May the year ahead bring you laughter, treasured memories, and every good thing you deserve.',
    wish: 'Wishing you joy today and always.',
  },
]

async function playBirthdayTune() {
  const AudioContextConstructor = window.AudioContext
  if (!AudioContextConstructor) {
    console.error('Your browser does not support birthday tune playback.')
    return
  }

  const audioContext = new AudioContextConstructor()
  await audioContext.resume()

  const notes = [
    [392, .28], [392, .28], [440, .56], [392, .56], [523, .56], [494, .95],
    [392, .28], [392, .28], [440, .56], [392, .56], [587, .56], [523, .95],
    [392, .28], [392, .28], [784, .56], [659, .56], [523, .56], [494, .28], [440, .95],
    [698, .28], [698, .28], [659, .56], [523, .56], [587, .56], [523, .95],
  ]
  let startAt = audioContext.currentTime + .05
  let notesRemaining = notes.length

  notes.forEach(([frequency, duration]) => {
    const oscillator = audioContext.createOscillator()
    const volume = audioContext.createGain()
    oscillator.type = 'sine'
    oscillator.frequency.value = frequency
    volume.gain.setValueAtTime(.0001, startAt)
    volume.gain.exponentialRampToValueAtTime(.075, startAt + .025)
    volume.gain.exponentialRampToValueAtTime(.0001, startAt + duration * .88)
    oscillator.connect(volume)
    volume.connect(audioContext.destination)
    oscillator.addEventListener('ended', () => {
      notesRemaining -= 1
      if (notesRemaining === 0) {
        audioContext.close().catch((error) => console.error('Could not close the birthday audio:', error))
      }
    }, { once: true })
    oscillator.start(startAt)
    oscillator.stop(startAt + duration)
    startAt += duration + .035
  })
}

function startFireworks(canvas) {
  const context = canvas?.getContext('2d')
  if (!context) return () => {}

  const resize = () => {
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = window.innerWidth * pixelRatio
    canvas.height = window.innerHeight * pixelRatio
    canvas.style.width = `${window.innerWidth}px`
    canvas.style.height = `${window.innerHeight}px`
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
  }

  resize()
  window.addEventListener('resize', resize)

  const colors = ['#f8d57e', '#fff7df', '#8ec7a1', '#e79aaa', '#d6b2ff']
  const particles = []
  let frameId
  let stopped = false

  const burst = () => {
    if (stopped) return
    const originX = 80 + Math.random() * (window.innerWidth - 160)
    const originY = 70 + Math.random() * (window.innerHeight * 0.42)
    const color = colors[Math.floor(Math.random() * colors.length)]
    for (let index = 0; index < 70; index += 1) {
      const angle = (Math.PI * 2 * index) / 70 + Math.random() * 0.12
      const speed = 1.8 + Math.random() * 4.2
      particles.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        alpha: 1,
        decay: 0.012 + Math.random() * 0.008,
        size: 1.2 + Math.random() * 1.8,
        color,
      })
    }
  }

  const burstTimer = window.setInterval(burst, 900)

  const animate = () => {
    context.clearRect(0, 0, window.innerWidth, window.innerHeight)
    for (let index = particles.length - 1; index >= 0; index -= 1) {
      const particle = particles[index]
      particle.x += particle.vx
      particle.y += particle.vy
      particle.vy += 0.035
      particle.vx *= 0.99
      particle.alpha -= particle.decay
      if (particle.alpha <= 0) {
        particles.splice(index, 1)
        continue
      }
      context.globalAlpha = particle.alpha
      context.fillStyle = particle.color
      context.beginPath()
      context.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2)
      context.fill()
    }
    context.globalAlpha = 1
    frameId = window.requestAnimationFrame(animate)
  }

  burst()
  animate()

  return () => {
    stopped = true
    window.clearInterval(burstTimer)
    window.cancelAnimationFrame(frameId)
    window.removeEventListener('resize', resize)
  }
}

function BirthdayPage() {
  const [showSplash, setShowSplash] = useState(true)
  const [splashReady, setSplashReady] = useState(false)
  const [hasStarted, setHasStarted] = useState(false)
  const [slideIndex, setSlideIndex] = useState(0)
  const [photoIndex, setPhotoIndex] = useState(0)
  const fireworksCanvas = useRef(null)
  const stopFireworks = useRef(() => {})

  useEffect(() => {
    const previousTitle = document.title
    const previousBodyClass = document.body.className
    const robotsMeta = document.querySelector('meta[name="robots"]')
    const previousRobots = robotsMeta?.getAttribute('content')

    document.title = 'Happy Birthday, Mrs. Oluwatosin Adekoya'
    document.body.classList.add('birthday-body')
    robotsMeta?.setAttribute('content', 'noindex,nofollow')

    return () => {
      document.title = previousTitle
      document.body.className = previousBodyClass
      if (previousRobots) robotsMeta?.setAttribute('content', previousRobots)
    }
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => setSplashReady(true), 7500)
    return () => window.clearTimeout(timer)
  }, [])

  useEffect(() => {
    if (!hasStarted) return undefined
    stopFireworks.current = startFireworks(fireworksCanvas.current)
    return () => stopFireworks.current()
  }, [hasStarted])

  useEffect(() => {
    if (!hasStarted) return undefined
    const photoTimer = window.setInterval(() => {
      setPhotoIndex((current) => (current + 1) % 2)
    }, 5000)
    return () => window.clearInterval(photoTimer)
  }, [hasStarted])

  const slide = birthdaySlides[slideIndex]

  return (
    <>
      {showSplash ? (
        <main className="birthday-splash">
          <div className="birthday-splash__frame">
            <img className="birthday-splash__photo" src="/b2.jpeg" alt="Mrs. Oluwatosin Adekoya" />
          </div>
          <div className="birthday-splash__progress"><span /></div>
          {splashReady && (
            <button
              type="button"
              className="birthday-gift-button birthday-splash__gift"
              onClick={() => {
                setShowSplash(false)
                setHasStarted(true)
                playBirthdayTune().catch((error) => console.error('Could not play the birthday tune:', error))
              }}
            >
              <span aria-hidden="true">🎁</span>
              Get your gift
            </button>
          )}
        </main>
      ) : (
        <main className="birthday-page">
          <canvas ref={fireworksCanvas} className="birthday-fireworks" aria-hidden="true" />
          <div className={`birthday-photo birthday-photo--one ${photoIndex === 0 ? 'is-active' : ''}`} aria-hidden="true" />
          <div className={`birthday-photo birthday-photo--two ${photoIndex === 1 ? 'is-active' : ''}`} aria-hidden="true" />
          <div className="birthday-glow" aria-hidden="true" />

          <div className="birthday-content" key={slideIndex}>
            <p className="birthday-eyebrow">{slide.eyebrow}</p>
            <span className="birthday-sparkle birthday-sparkle--one" aria-hidden="true">✦</span>
            <span className="birthday-sparkle birthday-sparkle--two" aria-hidden="true">✧</span>
            <span className="birthday-sparkle birthday-sparkle--three" aria-hidden="true">✦</span>

            <h1 className="birthday-title">
              <span className="birthday-title__small">{slide.small}</span>
              <span className="birthday-title__name">{slide.name}</span>
              <span className="birthday-title__surname">{slide.surname}</span>
            </h1>

            <div className="birthday-divider" aria-hidden="true"><span>✦</span></div>
            <p className="birthday-message">
              {slide.message}
            </p>
            <p className="birthday-wish">{slide.wish}</p>
            <nav className="birthday-slide-controls" aria-label="Birthday messages">
              <button
                type="button"
                className="birthday-slide-controls__button"
                onClick={() => setSlideIndex((current) => Math.max(0, current - 1))}
                disabled={slideIndex === 0}
              >
                <span aria-hidden="true">←</span>
                Previous
              </button>
              <span className="birthday-slide-controls__count" aria-live="polite">
                {slideIndex + 1} / {birthdaySlides.length}
              </span>
              <button
                type="button"
                className="birthday-slide-controls__button"
                onClick={() => setSlideIndex((current) => Math.min(birthdaySlides.length - 1, current + 1))}
                disabled={slideIndex === birthdaySlides.length - 1}
              >
                Next
                <span aria-hidden="true">→</span>
              </button>
            </nav>
            <span className="birthday-signoff">With warmest wishes</span>
          </div>
          <span className="birthday-bottom-glint" aria-hidden="true">✧</span>
        </main>
      )}
    </>
  )
}

export default BirthdayPage
