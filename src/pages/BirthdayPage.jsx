import { useEffect, useRef, useState } from 'react'
import '../styles/birthday.css'

const birthdaySlides = [
  {
    eyebrow: 'A day to celebrate someone extraordinary',
    small: 'Happy Birthday',
    name: 'Mrs. Oluwatosin',
    surname: 'Adekoya',
  },
  {
    eyebrow: 'Celebrating her grace and leadership',
    small: 'With Love',
    name: 'A Remarkable',
    surname: 'Woman',
  },
  {
    eyebrow: 'Thank you for the lives you touch',
    small: 'With Gratitude',
    name: 'A Caring',
    surname: 'Heart',
  },
  {
    eyebrow: 'May this new year be unforgettable',
    small: 'God Bless You',
    name: 'Beautiful',
    surname: 'Wishes',
  },
]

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

  let burstCount = 0
  const burstTimer = window.setInterval(() => {
    burst()
    burstCount += 1
    if (burstCount >= 9) window.clearInterval(burstTimer)
  }, 320)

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
  const [showOpeningFireworks, setShowOpeningFireworks] = useState(false)
  const [slideIndex, setSlideIndex] = useState(0)
  const [photoIndex, setPhotoIndex] = useState(0)
  const [giftActive, setGiftActive] = useState(false)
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
    if (showSplash) return undefined
    setShowOpeningFireworks(true)
    stopFireworks.current = startFireworks(fireworksCanvas.current)
    const contentTimer = window.setTimeout(() => setShowOpeningFireworks(false), 3800)
    const stopTimer = window.setTimeout(() => stopFireworks.current(), 4200)
    return () => {
      window.clearTimeout(contentTimer)
      window.clearTimeout(stopTimer)
    }
  }, [showSplash])

  useEffect(() => {
    if (showSplash) return undefined
    const slideTimer = window.setInterval(() => {
      setSlideIndex((current) => (current + 1) % birthdaySlides.length)
    }, 5000)
    return () => window.clearInterval(slideTimer)
  }, [showSplash])

  useEffect(() => {
    if (showSplash) return undefined
    const photoTimer = window.setInterval(() => {
      setPhotoIndex((current) => (current + 1) % 2)
    }, 5000)
    return () => window.clearInterval(photoTimer)
  }, [showSplash])

  useEffect(() => () => stopFireworks.current(), [])

  const replayFireworks = () => {
    stopFireworks.current()
    setGiftActive(true)
    stopFireworks.current = startFireworks(fireworksCanvas.current)
    window.setTimeout(() => setGiftActive(false), 900)
    window.setTimeout(() => stopFireworks.current(), 4200)
  }

  const slide = birthdaySlides[slideIndex]

  return (
    <>
      {showSplash ? (
        <main className="birthday-splash" onAnimationEnd={(event) => {
          if (event.animationName === 'birthday-splash-fade') setShowSplash(false)
        }}>
          <div className="birthday-splash__ring" aria-hidden="true" />
          <img className="birthday-splash__logo" src="/cedar-logo.jpeg" alt="Cedar Healthcare" />
          <p>Preparing a birthday surprise</p>
          <div className="birthday-splash__progress"><span /></div>
        </main>
      ) : showOpeningFireworks ? (
        <main className="birthday-opening-fireworks">
          <canvas ref={fireworksCanvas} className="birthday-fireworks" aria-hidden="true" />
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
              Celebrating a remarkable woman whose kindness, vision, and caring heart
              make a difference every day.
            </p>
            <p className="birthday-wish">May your year ahead be filled with joy, love, and beautiful moments.</p>
            <button
              type="button"
              className={`birthday-gift-button ${giftActive ? 'is-active' : ''}`}
              onClick={replayFireworks}
            >
              <span aria-hidden="true">🎁</span>
              Get your gift
            </button>
            <span className="birthday-signoff">With warmest wishes</span>
          </div>
          <span className="birthday-bottom-glint" aria-hidden="true">✧</span>
        </main>
      )}
    </>
  )
}

export default BirthdayPage
