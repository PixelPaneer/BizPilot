import { useCallback, useEffect, useMemo, useState } from 'react'
import { translations } from './language'
import { appTranslations } from './appTranslations'
import { LanguageContext } from './LanguageContext'
import { applyTheme } from '../utils/theme'

const LANGUAGE_PREFERENCES_KEY = 'bizpilot-language-preferences'

const defaultPreferences = {
  language: 'English',
  theme: 'Light',
  dateFormat: 'DD/MM/YYYY',
}

const dateFormats = new Set(['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'])

function normalizePreferences(value) {
  return {
    language: Object.prototype.hasOwnProperty.call(translations, value.language)
      ? value.language
      : defaultPreferences.language,
    theme: value.theme === 'Dark' ? 'Dark' : defaultPreferences.theme,
    dateFormat: dateFormats.has(value.dateFormat)
      ? value.dateFormat
      : defaultPreferences.dateFormat,
  }
}

function readPreferences() {
  try {
    const stored = localStorage.getItem(LANGUAGE_PREFERENCES_KEY)
    return normalizePreferences(stored ? JSON.parse(stored) : {})
  } catch (error) {
    console.error('Unable to read language preferences from local storage.', error)
    return defaultPreferences
  }
}

export function LanguageProvider({ children }) {
  const [savedPreferences, setSavedPreferences] = useState(readPreferences)
  const [preferences, setPreferences] = useState(savedPreferences)

  useEffect(() => {
    applyTheme(preferences.theme)
    document.documentElement.lang = preferences.language === 'Hindi'
      ? 'hi'
      : preferences.language === 'Hinglish'
        ? 'hi-Latn'
        : 'en'
  }, [preferences.language, preferences.theme])

  const updatePreferences = useCallback((update) => {
    setPreferences((current) => ({ ...current, ...update }))
  }, [])

  const savePreferences = useCallback(() => {
    localStorage.setItem(LANGUAGE_PREFERENCES_KEY, JSON.stringify(preferences))
    setSavedPreferences(preferences)
  }, [preferences])

  const cancelPreferences = useCallback(() => {
    setPreferences(savedPreferences)
  }, [savedPreferences])

  const value = useMemo(() => ({
    language: preferences.language,
    preferences,
    t: {
      ...translations[preferences.language],
      app: appTranslations[preferences.language],
    },
    updatePreferences,
    savePreferences,
    cancelPreferences,
  }), [preferences, updatePreferences, savePreferences, cancelPreferences])

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  )
}
