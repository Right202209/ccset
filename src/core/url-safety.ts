import { t } from '../i18n/index.js'
import type { JsonValue } from '../types.js'

/** Marker used in machine-readable payloads when a URL cannot be shown safely. */
export const OMITTED_URL = '[url omitted]'

const URL_PREFIX = /^[a-z][a-z\d+.-]*:/i

/**
 * Origin-only URL text. Credentials, path, query and fragment all leave the
 * display: userinfo can carry a password and query strings can carry a key.
 */
export function safeUrlText(value: string): string {
  if (value.length === 0) return ''
  try {
    const url = new URL(value.startsWith('//') ? `https:${value}` : value)
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return OMITTED_URL
    return url.pathname === '/' ? url.origin : `${url.origin}/…`
  } catch {
    return OMITTED_URL
  }
}

/** Machine-readable projection: an absent field stays absent, everything else is safe text. */
export function safeUrlValue(value: JsonValue | undefined): JsonValue | undefined {
  if (value === undefined) return undefined
  return typeof value === 'string' ? safeUrlText(value) : OMITTED_URL
}

/**
 * Localized display for a raw or already-projected value. Non-URL strings
 * (model names, adapter ids) are returned untouched so this is safe to call
 * on any status field.
 */
export function displayUrl(value: string): string {
  if (value === OMITTED_URL) return t('side.urlOmitted')
  if (!URL_PREFIX.test(value) && !value.startsWith('//')) return value
  const safe = safeUrlText(value)
  return safe === OMITTED_URL ? t('side.urlOmitted') : safe
}
