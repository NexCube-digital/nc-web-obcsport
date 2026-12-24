import { Component, lazy, Suspense, useEffect, useLayoutEffect, useState, type ReactNode } from 'react'
import { Route, Routes, useLocation, useNavigate } from 'react-router-dom'

const Toaster = lazy(() => import('sonner').then((module) => ({ default: module.Toaster })))
import { useTranslation } from 'react-i18next'
import { FailedToLoadPage, NoInternetPage, PageNotFoundPage } from './components/ui/ErrorState'
import AppRoutes from './routes/AppRoutes'
import { startAuthSessionMonitor } from './utils/auth'

class RouteErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  render() {
    if (this.state.hasError) {
      return <FailedToLoadPage onAction={() => window.location.reload()} />
    }

    return this.props.children
  }
}

function NotFoundRoute() {
  const navigate = useNavigate()

  return <PageNotFoundPage onAction={() => navigate('/')} />
}

function App() {
  const { t } = useTranslation()
  const location = useLocation()
  const [isOnline, setIsOnline] = useState(() => navigator.onLine)
  const [isToasterEnabled, setIsToasterEnabled] = useState(false)

  useLayoutEffect(() => {
    const isBookingRoute = location.pathname === '/booking'
    document.documentElement.classList.toggle('booking-route', isBookingRoute)
    const montserratPreload = document.getElementById('montserrat-font-preload')
    if (montserratPreload instanceof HTMLLinkElement) {
      montserratPreload.media = isBookingRoute ? 'not all' : 'all'
    }
  }, [location.pathname])

  useLayoutEffect(() => {
    window.history.scrollRestoration = 'manual'
  }, [])

  useEffect(() => {
    startAuthSessionMonitor()
  }, [])

  useLayoutEffect(() => {
    window.scrollTo({ left: 0, top: 0, behavior: 'instant' })
  }, [location.pathname, location.search])

  useEffect(() => {
    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  useEffect(() => {
    const enableToaster = () => setIsToasterEnabled(true)
    window.addEventListener('pointerdown', enableToaster, { once: true, passive: true })
    window.addEventListener('keydown', enableToaster, { once: true })

    return () => {
      window.removeEventListener('pointerdown', enableToaster)
      window.removeEventListener('keydown', enableToaster)
    }
  }, [])

  return (
    <>
      {isOnline ? (
        <RouteErrorBoundary>
          <Suspense
            fallback={
              <div role="status" className="grid min-h-screen place-items-center bg-[#FDFCF7] px-4 text-center text-sm text-[#6B6B6B]">
                {t('common.loading')}
              </div>
            }
          >
            <Routes>
              {AppRoutes}
              <Route path="*" element={<NotFoundRoute />} />
            </Routes>
          </Suspense>
        </RouteErrorBoundary>
      ) : (
        <NoInternetPage onAction={() => window.location.reload()} />
      )}
      {isToasterEnabled && (
        <Suspense fallback={null}>
          <Toaster position="top-right" richColors duration={3000} closeButton />
        </Suspense>
      )}
    </>
  )
}

export default App
