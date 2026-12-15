try {
  if (sessionStorage.getItem('cedar-page-transition') === 'pending') {
    sessionStorage.removeItem('cedar-page-transition')
    document.documentElement.classList.add('cedar-page-entering')
    window.setTimeout(() => document.documentElement.classList.remove('cedar-page-entering'), 15000)
  }
} catch (error) {
  console.warn('Page transition state could not be restored.', error)
}

window.addEventListener('pageshow', (event) => {
  if (event.persisted) document.documentElement.classList.remove('cedar-page-entering', 'cedar-page-leaving')
})
