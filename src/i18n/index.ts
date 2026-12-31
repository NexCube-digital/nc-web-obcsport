import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import idAuth from './locales/id-auth.json'

const i18nOptions = {
  supportedLngs: ['id', 'en'],
  fallbackLng: 'id',
  load: 'languageOnly' as const,
  interpolation: { escapeValue: false },
  detection: {
    order: ['localStorage' as const],
    lookupLocalStorage: 'lang',
    caches: ['localStorage' as const],
  },
}

let englishBundlePromise: Promise<void> | null = null
let languageChangeQueue: Promise<void> = Promise.resolve()
let latestLanguageRequest = 0

function loadEnglishBundle(): Promise<void> {
  if (i18n.hasResourceBundle('en', 'translation')) return Promise.resolve()

  if (!englishBundlePromise) {
    englishBundlePromise ??= import('./locales/en.json')
      .then(({ default: en }) => {
        i18n.addResourceBundle('en', 'translation', en, true, true)
      })
      .finally(() => {
        englishBundlePromise = null
      })

  }

  return englishBundlePromise
}

export function changeAppLanguage(language: 'id' | 'en'): Promise<void> {
  const requestId = ++latestLanguageRequest
  const applyLanguage = async () => {
    await i18nReady
    if (requestId !== latestLanguageRequest) return

    if (language === 'en') await loadEnglishBundle()
    if (requestId !== latestLanguageRequest) return

    await i18n.changeLanguage(language)
  }

  languageChangeQueue = languageChangeQueue
    .then(applyLanguage, applyLanguage)
    .catch((error: unknown) => {
      console.error('Gagal mengganti bahasa aplikasi.', error)
    })

  return languageChangeQueue
}

i18n
  .use(LanguageDetector)
  .use(initReactI18next)

async function initializeI18n() {
  const id = (await import('./locales/id.json')).default

  await i18n.init({
    resources: {
      id: { translation: id },
    },
    ...i18nOptions,
  })

  i18n.on('languageChanged', (language) => {
    document.documentElement.lang = language
  })

  document.documentElement.lang = i18n.resolvedLanguage ?? i18n.language

  if (i18n.resolvedLanguage === 'en' || i18n.language?.startsWith('en')) {
    await loadEnglishBundle()
    await i18n.changeLanguage('en')
  }
}

export const i18nReady = initializeI18n().catch(async (error: unknown) => {
  console.error('Gagal memuat locale utama; menggunakan fallback auth.', error)
  if (!i18n.isInitialized) {
    await i18n.init({
      resources: { id: { translation: idAuth } },
      ...i18nOptions,
    })
    document.documentElement.lang = 'id'
  }
})

export default i18n