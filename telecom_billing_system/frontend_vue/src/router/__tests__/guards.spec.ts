import { describe, expect, it } from 'vitest'
import {
  DEFAULT_AUTH_ROUTE_NAME,
  FALLBACK_AUTH_ROUTE_NAME,
  LOGIN_ROUTE_NAME,
  buildLoginRedirectRoute,
  resolveRouteAccess,
} from '../guards'
import type { User } from '../../types'

const adminUser: User = {
  user_id: 1,
  username: 'admin',
  real_name: '管理员',
  role_name: '管理员',
  role_id: 1,
}

describe('route guards', () => {
  it('redirects unauthenticated users to login with the current path', () => {
    const result = resolveRouteAccess({
      toName: 'customers',
      toFullPath: '/customers?page=2',
      requiredRoles: undefined,
      user: null,
      token: '',
    })

    expect(result).toEqual({
      allow: false,
      redirect: {
        name: LOGIN_ROUTE_NAME,
        query: { redirect: '/customers?page=2' },
      },
    })
  })

  it('redirects authenticated users away from the login page', () => {
    const result = resolveRouteAccess({
      toName: LOGIN_ROUTE_NAME,
      toFullPath: '/login',
      requiredRoles: undefined,
      user: adminUser,
      token: 'token',
    })

    expect(result).toEqual({
      allow: false,
      redirect: { name: DEFAULT_AUTH_ROUTE_NAME },
    })
  })

  it('blocks users without required roles', () => {
    const result = resolveRouteAccess({
      toName: 'staff',
      toFullPath: '/staff',
      requiredRoles: [1],
      user: {
        ...adminUser,
        role_id: 2,
        role_name: '业务员',
      },
      token: 'token',
    })

    expect(result).toEqual({
      allow: false,
      redirect: { name: FALLBACK_AUTH_ROUTE_NAME },
      message: '您没有权限访问该页面',
    })
  })

  it('allows access when the session and role are valid', () => {
    const result = resolveRouteAccess({
      toName: 'reports',
      toFullPath: '/reports',
      requiredRoles: [1],
      user: adminUser,
      token: 'token',
    })

    expect(result).toEqual({ allow: true })
  })

  it('builds a plain login route when no redirect is needed', () => {
    expect(buildLoginRedirectRoute('/login')).toEqual({ name: LOGIN_ROUTE_NAME })
  })
})
