export interface AuthUser {
  id?: string
  name: string
  email: string
  avatarUrl?: string
}

export interface AuthTokens {
  accessToken: string
  refreshToken: string
  expiresIn: number
  sessionExpiresAt: string
}

const AUTH_STORAGE_KEY = 'obc-sport-user'
const TOKEN_STORAGE_KEY = 'obc-sport-tokens'
const LAST_ACTIVITY_KEY = 'obc-sport-last-activity'
const AUTH_EVENT = 'obc-auth-change'
const IDLE_SESSION_TIMEOUT_MS = 30 * 60 * 1000

let authSessionMonitorStarted = false
let authSessionTimer: number | undefined
let lastActivityPersistedAt = 0
let lastActivityTimerSyncedAt = 0

function getAuthStorage(): Storage {
  return localStorage.getItem(TOKEN_STORAGE_KEY) !== null ? localStorage : sessionStorage
}

function getLastActivityAt(): number | null {
  const timestamp = Number(getAuthStorage().getItem(LAST_ACTIVITY_KEY))
  if (!Number.isFinite(timestamp) || timestamp <= 0) return null
  lastActivityPersistedAt = timestamp
  return timestamp
}

function saveLastActivityAt(timestamp: number) {
  getAuthStorage().setItem(LAST_ACTIVITY_KEY, String(timestamp))
  lastActivityPersistedAt = timestamp
}

function revokeRefreshToken(refreshToken: string) {
  void import('../services/apiService')
    .then(({ api }) => api.post('/auth/logout', { refreshToken }))
    .catch(() => undefined)
}

function readStoredValue<T>(key: string): T | null {
  for (const storage of [localStorage, sessionStorage]) {
    const storedValue = storage.getItem(key)
    if (!storedValue) continue

    try {
      return JSON.parse(storedValue) as T
    } catch {
      storage.removeItem(key)
    }
  }

  return null
}

export function getStoredUser(): AuthUser | null {
  if (!getStoredTokens()) return null
  return readStoredValue<AuthUser>(AUTH_STORAGE_KEY)
}

export function getStoredTokens(): AuthTokens | null {
  const tokens = readStoredValue<AuthTokens>(TOKEN_STORAGE_KEY)
  const sessionExpiresAt = Date.parse(tokens?.sessionExpiresAt ?? '')
  if (!tokens || !Number.isFinite(sessionExpiresAt) || sessionExpiresAt <= Date.now()) {
    if (tokens) clearUser()
    return null
  }

  const lastActivityAt = getLastActivityAt()
  if (lastActivityAt === null) {
    saveLastActivityAt(Date.now())
  } else if (Date.now() - lastActivityAt >= IDLE_SESSION_TIMEOUT_MS) {
    clearUser()
    revokeRefreshToken(tokens.refreshToken)
    return null
  }

  return tokens
}

export function getStoredAccessToken(): string | null {
  return getStoredTokens()?.accessToken ?? null
}

export function saveTokens(tokens: AuthTokens) {
  const storage = localStorage.getItem(TOKEN_STORAGE_KEY) !== null ? localStorage : sessionStorage
  storage.setItem(TOKEN_STORAGE_KEY, JSON.stringify(tokens))
}

export function saveSession(user: AuthUser, tokens: AuthTokens, rememberMe: boolean) {
  const storage = rememberMe ? localStorage : sessionStorage
  const otherStorage = rememberMe ? sessionStorage : localStorage

  storage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user))
  storage.setItem(TOKEN_STORAGE_KEY, JSON.stringify(tokens))
  storage.setItem(LAST_ACTIVITY_KEY, String(Date.now()))
  lastActivityPersistedAt = Date.now()
  otherStorage.removeItem(AUTH_STORAGE_KEY)
  otherStorage.removeItem(TOKEN_STORAGE_KEY)
  otherStorage.removeItem(LAST_ACTIVITY_KEY)
  window.dispatchEvent(new Event(AUTH_EVENT))
}

export function saveUser(user: AuthUser) {
  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user))
  window.dispatchEvent(new Event(AUTH_EVENT))
}

export function clearUser() {
  localStorage.removeItem(AUTH_STORAGE_KEY)
  localStorage.removeItem(TOKEN_STORAGE_KEY)
  localStorage.removeItem(LAST_ACTIVITY_KEY)
  sessionStorage.removeItem(AUTH_STORAGE_KEY)
  sessionStorage.removeItem(TOKEN_STORAGE_KEY)
  sessionStorage.removeItem(LAST_ACTIVITY_KEY)
  window.dispatchEvent(new Event(AUTH_EVENT))
}

export function startAuthSessionMonitor() {
  if (typeof window === 'undefined' || authSessionMonitorStarted) return
  authSessionMonitorStarted = true

  const syncIdleTimer = () => {
    if (authSessionTimer !== undefined) window.clearTimeout(authSessionTimer)
    const tokens = getStoredTokens()
    if (!tokens) return

    const lastActivityAt = getLastActivityAt() ?? Date.now()
    const remaining = Math.max(0, lastActivityAt + IDLE_SESSION_TIMEOUT_MS - Date.now())
    authSessionTimer = window.setTimeout(syncIdleTimer, remaining)
  }

  const recordActivity = () => {
    const now = Date.now()
    if (now - lastActivityTimerSyncedAt < 1_000) return
    lastActivityTimerSyncedAt = now
    if (!getStoredTokens()) return

    if (now - lastActivityPersistedAt >= 10_000) saveLastActivityAt(now)
    syncIdleTimer()
  }

  const handleStorage = (event: StorageEvent) => {
    if ([AUTH_STORAGE_KEY, TOKEN_STORAGE_KEY, LAST_ACTIVITY_KEY].includes(event.key ?? '')) {
      syncIdleTimer()
    }
  }

  window.addEventListener('pointerdown', recordActivity, { passive: true })
  window.addEventListener('keydown', recordActivity)
  window.addEventListener('scroll', recordActivity, { passive: true })
  window.addEventListener('wheel', recordActivity, { passive: true })
  window.addEventListener(AUTH_EVENT, syncIdleTimer)
  window.addEventListener('storage', handleStorage)
  window.addEventListener('focus', syncIdleTimer)
  document.addEventListener('visibilitychange', syncIdleTimer)

  syncIdleTimer()
}

export { AUTH_EVENT }