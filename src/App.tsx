import { Component, Suspense, useEffect, useState, type ReactNode } from 'react'
import { Route, Routes, useNavigate } from 'react-router-dom'
import { Toaster } from 'sonner'
import { useTranslation } from 'react-i18next'
import { FailedToLoadPage, NoInternetPage, PageNotFoundPage } from './components/ui/ErrorState'
import AppRoutes from './routes/AppRoutes'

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
  const [isOnline, setIsOnline] = useState(() => navigator.onLine)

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

  return (
    <>
      {isOnline ? (
        <RouteErrorBoundary>
          <Suspense
            fallback={
              <div role="status" className="px-4 py-8 text-center text-sm text-[#6B6B6B]">{t('common.loading')}</div>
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
      <Toaster position="top-right" richColors duration={3000} closeButton />
    </>
  )
}

export default App
