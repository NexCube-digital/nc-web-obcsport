import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import id from './locales/id.json'

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      id: { translation: id },
    },
    supportedLngs: ['id', 'en'],
    fallbackLng: 'id',
    load: 'languageOnly',
    interpolation: { escapeValue: false },
    detection: {
      order: ['localStorage'],
      lookupLocalStorage: 'lang',
      caches: ['localStorage'],
    },
  })

i18n.on('languageChanged', (language) => {
  document.documentElement.lang = language
})

document.documentElement.lang = i18n.resolvedLanguage ?? i18n.language

if (i18n.resolvedLanguage === 'en' || i18n.language?.startsWith('en')) {
  void import('./locales/en.json').then(({ default: en }) => {
    i18n.addResourceBundle('en', 'translation', en, true, true)
    void i18n.changeLanguage('en')
  })
}

export default i18n