import type { ApiResponse } from '../types'

export type SortOrder = 'asc' | 'desc'

export async function fetchAllPages<T>(
  fetchPage: (page: number, pageSize: number) => Promise<ApiResponse<T[]>>,
  pageSize = 100,
) {
  const rows: T[] = []
  let page = 1
  let total = 0

  while (true) {
    const res = await fetchPage(page, pageSize)
    const batch = res.data || []
    rows.push(...batch)
    total = Number(res.total || rows.length)

    if (batch.length === 0 || rows.length >= total) {
      break
    }

    page += 1
  }

  return rows
}

function normalizeComparable(value: unknown) {
  if (value == null || value === '') return null
  if (typeof value === 'number') return value

  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (!trimmed) return null

    if (/^-?\d+(\.\d+)?$/.test(trimmed)) {
      return Number(trimmed)
    }

    if (/^\d{4}-\d{2}-\d{2}/.test(trimmed) || /^\d{6,8}$/.test(trimmed)) {
      const time = Date.parse(trimmed)
      if (!Number.isNaN(time)) return time
    }

    return trimmed
  }

  if (value instanceof Date) return value.getTime()

  return String(value)
}

export function compareValues(left: unknown, right: unknown) {
  const a = normalizeComparable(left)
  const b = normalizeComparable(right)

  if (a == null && b == null) return 0
  if (a == null) return 1
  if (b == null) return -1

  if (typeof a === 'number' && typeof b === 'number') {
    return a - b
  }

  return String(a).localeCompare(String(b), 'zh-CN')
}

export function slicePage<T>(rows: T[], page: number, pageSize: number) {
  const start = (page - 1) * pageSize
  return rows.slice(start, start + pageSize)
}
