import type { RouteLocationRaw, RouteRecordName } from 'vue-router'
import type { User } from '../types'

export const LOGIN_ROUTE_NAME = 'login'
export const DEFAULT_AUTH_ROUTE_NAME = 'layout'
export const FALLBACK_AUTH_ROUTE_NAME = 'customers'

type RouteAccessInput = {
  toName: RouteRecordName | null | undefined
  toFullPath?: string
  requiredRoles?: unknown
  user: User | null
  token: string
}

type RouteAccessResult =
  | { allow: true }
  | { allow: false; redirect: RouteLocationRaw; message?: string }

export function buildLoginRedirectRoute(fullPath?: string): RouteLocationRaw {
  const redirect = fullPath?.trim()
  if (!redirect || redirect === '/login') {
    return { name: LOGIN_ROUTE_NAME }
  }

  return {
    name: LOGIN_ROUTE_NAME,
    query: { redirect },
  }
}

export function resolveRouteAccess({
  toName,
  toFullPath,
  requiredRoles,
  user,
  token,
}: RouteAccessInput): RouteAccessResult {
  const isAuthenticated = Boolean(user && token)

  if (toName !== LOGIN_ROUTE_NAME && !isAuthenticated) {
    return {
      allow: false,
      redirect: buildLoginRedirectRoute(toFullPath),
    }
  }

  if (toName === LOGIN_ROUTE_NAME && isAuthenticated) {
    return {
      allow: false,
      redirect: { name: DEFAULT_AUTH_ROUTE_NAME },
    }
  }

  const roles = Array.isArray(requiredRoles)
    ? requiredRoles.filter((role): role is number => typeof role === 'number')
    : []

  if (roles.length > 0 && (!user || !roles.includes(user.role_id))) {
    return {
      allow: false,
      redirect: { name: FALLBACK_AUTH_ROUTE_NAME },
      message: '您没有权限访问该页面',
    }
  }

  return { allow: true }
}
