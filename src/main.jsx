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

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/service-worker.js').catch(() => {})
  })
}

function App() {
  const [showSplash, setShowSplash] = useState(showEntrySplash)

  useEffect(() => {
    if (!showEntrySplash) return undefined
    const timer = window.setTimeout(() => setShowSplash(false), 1200)
    return () => window.clearTimeout(timer)
  }, [])

  return (
    <>
      {showSplash && <SiteSplash timed />}
    <ToastProvider>
      {isAdminRoute
        ? <Suspense fallback={null}><AdminPage /></Suspense>
        : isBirthdayRoute
          ? <Suspense fallback={null}><BirthdayPage /></Suspense>
        : isVerifyRoute
          ? <Suspense fallback={null}><VerifyPage /></Suspense>
        : isLegalRoute
          ? <Suspense fallback={null}><LegalPage /></Suspense>
        : isContentRoute
          ? <Suspense fallback={null}><ContentPage /></Suspense>
          : <HomePage />}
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
