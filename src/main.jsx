import React, { lazy, Suspense, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import HomePage from './pages/HomePage.jsx'
import VisitorAnalytics from './components/VisitorAnalytics.jsx'
import { ToastProvider } from './components/ToastProvider.jsx'
import { SiteSplash } from './components/UI.jsx'
import './styles/main.css'
import './styles/professional.css'

const AdminPage = lazy(() => import('./pages/AdminPage.jsx'))
const BirthdayPage = lazy(() => import('./pages/BirthdayPage.jsx'))
const LegalPage = lazy(() => import('./pages/LegalPage.jsx'))
const VerifyPage = lazy(() => import('./pages/VerifyPage.jsx'))
const ContentPage = lazy(() => import('./pages/ContentPage.jsx'))
const currentPath = window.location.pathname.replace(/\/+$/, '')
const isHomeRoute = currentPath === ''
const isAdminRoute = currentPath === '/admin'
const isBirthdayRoute = currentPath === '/birthday'
const isLegalRoute = currentPath === '/privacy' || currentPath === '/terms'
const isVerifyRoute = currentPath === '/verify'
const isContentRoute = ['/about', '/services', '/careers', '/contact', '/referrals', '/assessment'].includes(currentPath)

function loadWebFonts() {
  const fontStylesheet = document.createElement('link')
  fontStylesheet.rel = 'stylesheet'
  fontStylesheet.href = 'https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=DM+Serif+Display:ital@0;1&display=swap'
  document.head.appendChild(fontStylesheet)
}

if ('requestIdleCallback' in window) {
  window.requestIdleCallback(loadWebFonts, { timeout: 2000 })
} else {
  window.setTimeout(loadWebFonts, 1000)
}

function shouldShowEntrySplash() {
  if (!isHomeRoute && !isAdminRoute) return false

  const isRefresh = window.performance.getEntriesByType('navigation')[0]?.type === 'reload'
  try {
    const alreadyShown = window.sessionStorage.getItem('cedar-entry-splash-shown') === 'true'
    if (alreadyShown && !isRefresh) return false
    window.sessionStorage.setItem('cedar-entry-splash-shown', 'true')
    return true
  } catch {
    return true
  }
}

const showEntrySplash = shouldShowEntrySplash()

function PageTransition() {
  useEffect(() => {
    function handleNavigation(event) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const link = event.target instanceof Element ? event.target.closest('a[href]') : null
      if (!(link instanceof HTMLAnchorElement)
        || link.hasAttribute('download')
        || (link.target && link.target.toLowerCase() !== '_self')) return

      const destination = new URL(link.href, window.location.href)
      if (destination.origin !== window.location.origin
        || (destination.pathname === window.location.pathname && destination.search === window.location.search)) return

      document.documentElement.classList.add('cedar-page-leaving')
      try {
        window.sessionStorage.setItem('cedar-page-transition', 'pending')
      } catch (error) {
        console.warn('Page transition state could not be saved.', error)
      }
    }

    document.addEventListener('click', handleNavigation)
    return () => document.removeEventListener('click', handleNavigation)
  }, [])

  return null
}

function PageReady({ children }) {
  useEffect(() => {
    document.documentElement.classList.remove('cedar-page-entering')
  }, [])

  return children
}

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/service-worker.js').catch(() => {})
  })
}

function App() {
  const [showSplash, setShowSplash] = useState(showEntrySplash)
  const page = isAdminRoute
    ? <AdminPage />
    : isBirthdayRoute
      ? <BirthdayPage />
      : isVerifyRoute
        ? <VerifyPage />
        : isLegalRoute
          ? <LegalPage />
          : isContentRoute
            ? <ContentPage />
            : <HomePage />

  useEffect(() => {
    if (!showEntrySplash) return undefined
    const timer = window.setTimeout(() => setShowSplash(false), 1200)
    return () => window.clearTimeout(timer)
  }, [])

  return (
    <>
      {showSplash && <SiteSplash timed />}
      <PageTransition />
      <ToastProvider>
        <Suspense fallback={<SiteSplash />}>
          <PageReady>{page}</PageReady>
        </Suspense>
        <VisitorAnalytics />
      </ToastProvider>
    </>
  )
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
