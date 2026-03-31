const DEFAULT_REQUEST_TIMEOUT = 15000

function normalizeBaseUrl(value?: string) {
  const trimmed = value?.trim()
  if (!trimmed) {
    return ''
  }

  return trimmed.endsWith('/') ? trimmed.slice(0, -1) : trimmed
}

function parsePositiveInteger(value: string | undefined, fallback: number) {
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

export const APP_TITLE = import.meta.env.VITE_APP_TITLE?.trim() || '电信收费管理系统'
export const API_BASE_URL = normalizeBaseUrl(import.meta.env.VITE_API_BASE_URL)
export const REQUEST_TIMEOUT = parsePositiveInteger(import.meta.env.VITE_REQUEST_TIMEOUT, DEFAULT_REQUEST_TIMEOUT)
