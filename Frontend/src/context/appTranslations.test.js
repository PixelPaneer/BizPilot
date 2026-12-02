import assert from 'node:assert/strict'
import test from 'node:test'
import { appTranslations } from './appTranslations.js'
import { translations } from './language.js'

const languages = Object.keys(appTranslations)
const english = appTranslations.English

function getShape(value) {
  if (Array.isArray(value)) return value.map(getShape)
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([key, child]) => [key, getShape(child)]),
    )
  }
  return typeof value
}

function getPlaceholders(value, path = '') {
  if (Array.isArray(value)) {
    return value.flatMap((item, index) => getPlaceholders(item, `${path}[${index}]`))
  }
  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([key, child]) =>
      getPlaceholders(child, path ? `${path}.${key}` : key),
    )
  }
  if (typeof value !== 'string') return []
  const placeholders = [...value.matchAll(/\{([A-Za-z0-9_]+)\}/g)]
    .map((match) => match[1])
    .sort()
  return [[path, placeholders]]
}

test('all supported languages have the same translation keys and interpolation placeholders', () => {
  for (const language of languages.filter((item) => item !== 'English')) {
    assert.deepEqual(getShape(appTranslations[language]), getShape(english), `${language} key shape`)
    assert.deepEqual(
      getPlaceholders(appTranslations[language]),
      getPlaceholders(english),
      `${language} interpolation placeholders`,
    )
  }
})

test('all Settings languages define the same translation keys', () => {
  const englishSettings = translations.English
  for (const [language, dictionary] of Object.entries(translations)) {
    assert.deepEqual(getShape(dictionary), getShape(englishSettings), `${language} Settings key shape`)
  }
})
