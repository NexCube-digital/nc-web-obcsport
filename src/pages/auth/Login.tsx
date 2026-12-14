import { lazy, Suspense, useEffect, useEffectEvent, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useIsMobile } from '../../hooks/useIsMobile'
import type { StaffAuthSession } from '../../services/authService'
import { loadGoogleIdentity } from '../../utils/googleIdentity'

const LoginMobileView = lazy(() => import('./LoginMobileView'))
const LoginDesktopView = lazy(() => import('./LoginDesktopView'))

const COMPRO_APP_URL = (import.meta.env.VITE_COMPRO_APP_URL || 'http://localhost:5174').replace(/\/+$/, '')

function getApiErrorMessage(error: unknown, fallback: string): string {
  if (!error || typeof error !== 'object') return fallback
  const response = 'response' in error ? error.response : undefined
  if (!response || typeof response !== 'object' || !('data' in response)) return fallback
  const data = response.data
  if (!data || typeof data !== 'object') return fallback
  if ('details' in data && Array.isArray(data.details) && data.details[0]?.message) {
    return data.details[0].message
  }
  return 'message' in data && typeof data.message === 'string' ? data.message : fallback
}

function handoffStaffSession(
  session: StaffAuthSession,
  rememberMe: boolean,
  bridgeWindow: Window,
  messages: { sessionFailed: string; timeout: string },
): Promise<void> {
  const comproOrigin = new URL(COMPRO_APP_URL).origin

  return new Promise((resolve, reject) => {
    let bridgeReady = false
    let sessionSent = false

    const cleanup = () => {
      window.removeEventListener('message', handleMessage)
      window.clearTimeout(timeoutId)
    }

    const sendSession = () => {
      if (!bridgeReady || sessionSent) return
      sessionSent = true
      bridgeWindow.postMessage({ type: 'OBC_STAFF_SESSION', session, rememberMe }, comproOrigin)
    }

    const handleMessage = (event: MessageEvent<{ type?: string }>) => {
      if (event.source !== bridgeWindow || event.origin !== comproOrigin) return

      if (event.data?.type === 'OBC_STAFF_BRIDGE_READY') {
        bridgeReady = true
        sendSession()
      } else if (event.data?.type === 'OBC_STAFF_SESSION_STORED') {
        cleanup()
        bridgeWindow.close()
        resolve()
      } else if (event.data?.type === 'OBC_STAFF_BRIDGE_ERROR') {
        cleanup()
        bridgeWindow.close()
        reject(new Error(messages.sessionFailed))
      }
    }

    const timeoutId = window.setTimeout(() => {
      cleanup()
      bridgeWindow.close()
      reject(new Error(messages.timeout))
    }, 20_000)

    window.addEventListener('message', handleMessage)
    bridgeWindow.location.replace(`${COMPRO_APP_URL}/auth/bridge`)
  })
}

function LoginPage() {
  const { t } = useTranslation()
  const [showPassword, setShowPassword] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isGoogleReady, setIsGoogleReady] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const isMobile = useIsMobile()
  const [googleButtonElement, setGoogleButtonElement] = useState<HTMLDivElement | null>(null)

  const navigateAfterLogin = () => {
    const from = location.state?.from
    const destination = from?.pathname
      ? `${from.pathname}${from.search ?? ''}${from.hash ?? ''}`
      : '/home'
    navigate(destination, { replace: true })
  }
  const navigateAfterLoginEffect = useEffectEvent(() => navigateAfterLogin())
  const handleGoogleCredential = useEffectEvent(async (credential: string) => {
    setIsSubmitting(true)
    try {
      const { loginGoogleCustomer } = await import('../../services/authService')
      await loginGoogleCustomer(credential, rememberMe)
      toast.success(t('auth.googleSuccess'))
      navigateAfterLoginEffect()
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, t('auth.googleFailed')))
    } finally {
      setIsSubmitting(false)
    }
  })

  useEffect(() => {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || ''
    const container = googleButtonElement
    if (!clientId || !container) return

    let active = true
    const initializeGoogle = () => {
      void loadGoogleIdentity()
      .then(() => {
        if (!active) return
        const googleIdentity = window.google?.accounts?.id
        if (!googleIdentity) return

        googleIdentity.initialize({
          client_id: clientId,
          callback: (response) => {
            void handleGoogleCredential(response.credential)
          },
        })

        container.replaceChildren()
        googleIdentity.renderButton(container, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text: 'signin_with',
          shape: 'rectangular',
          width: Math.min(Math.max(container.clientWidth || 300, 280), 400),
        })
        const buttonFrame = container.querySelector('iframe')
        buttonFrame?.addEventListener('load', () => {
          if (active) setIsGoogleReady(true)
        }, { once: true })
      })
      .catch(() => undefined)
    }

    initializeGoogle()
    return () => { active = false }
  }, [googleButtonElement])

  const handleGoogleButtonClick = () => {
    if (!import.meta.env.VITE_GOOGLE_CLIENT_ID) {
      toast.info(t('auth.googleClientMissing'))
      return
    }
    if (!isGoogleReady) toast.info(t('auth.googleLoading'))
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!email || !password) {
      toast.error(t('auth.missingCredentials'))
      return
    }

    setIsSubmitting(true)
    try {
      const { loginAutomatically } = await import('../../services/authService')
      const result = await loginAutomatically(email.trim(), password, rememberMe)
      if (result.principalType === 'staff') {
        const bridgeWindow = window.open('about:blank', '_blank')
        if (!bridgeWindow) {
          throw new Error('Izinkan pop-up untuk melanjutkan login staff.')
        }
        await handoffStaffSession(result.session, rememberMe, bridgeWindow, {
          sessionFailed: t('auth.staffSessionFailed'),
          timeout: t('auth.staffHandoffTimeout'),
        })
        window.location.assign(`${COMPRO_APP_URL}/dashboard`)
      } else {
        toast.success(t('auth.loginSuccess'))
        await new Promise(resolve => setTimeout(resolve, 100))
        navigateAfterLogin()
      }
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('auth.loginFailed')))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <>
      {isMobile && (
        <Suspense fallback={null}>
          <LoginMobileView
            email={email}
            password={password}
            showPassword={showPassword}
            rememberMe={rememberMe}
            isSubmitting={isSubmitting}
            onEmailChange={setEmail}
            onPasswordChange={setPassword}
            onTogglePassword={() => setShowPassword((previous) => !previous)}
            onRememberMeChange={setRememberMe}
            onSubmit={handleSubmit}
            onGoogleClick={handleGoogleButtonClick}
            isGoogleReady={isGoogleReady}
            googleButtonRef={setGoogleButtonElement}
          />
        </Suspense>
      )}

      {!isMobile && (
        <Suspense fallback={null}>
          <LoginDesktopView
            email={email}
            password={password}
            showPassword={showPassword}
            rememberMe={rememberMe}
            isSubmitting={isSubmitting}
            onEmailChange={setEmail}
            onPasswordChange={setPassword}
            onTogglePassword={() => setShowPassword((previous) => !previous)}
            onRememberMeChange={setRememberMe}
            onSubmit={handleSubmit}
            onGoogleClick={handleGoogleButtonClick}
            isGoogleReady={isGoogleReady}
            googleButtonRef={setGoogleButtonElement}
          />
        </Suspense>
      )}
    </>
  )
}

export default LoginPage
