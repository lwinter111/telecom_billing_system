import { createRouter, createWebHistory } from 'vue-router'
import { APP_TITLE } from '../config/env'
import { ROLE_ADMIN } from '../constants/app'
import { useUserStore } from '../store/user'
import { showError } from '../utils/feedback'
import { resolveRouteAccess } from './guards'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: () => import('../views/Login.vue'),
      meta: { title: '安全登录', subtitle: 'Secure Access' },
    },
    {
      path: '/',
      name: 'layout',
      component: () => import('../layout/AdminLayout.vue'),
      redirect: '/customers',
      meta: { title: '运营后台', subtitle: 'Telecom Operations' },
      children: [
        {
          path: 'customers',
          name: 'customers',
          component: () => import('../views/customers/index.vue'),
          meta: { title: '客户管理', subtitle: 'Customer Directory' },
        },
        {
          path: 'packages',
          name: 'packages',
          component: () => import('../views/packages/index.vue'),
          meta: { title: '套餐管理', subtitle: 'Package Operations' },
        },
        {
          path: 'bills',
          name: 'bills',
          component: () => import('../views/bills/index.vue'),
          meta: { title: '账单管理', subtitle: 'Billing Records' },
        },
        {
          path: 'payments',
          name: 'payments',
          component: () => import('../views/payments/index.vue'),
          meta: { title: '缴费管理', subtitle: 'Payment Tracking' },
        },
        {
          path: 'reports',
          name: 'reports',
          component: () => import('../views/reports/index.vue'),
          meta: { title: '统计报表', subtitle: 'Business Overview' },
        },
        {
          path: 'staff',
          name: 'staff',
          component: () => import('../views/staff/index.vue'),
          meta: { roles: [ROLE_ADMIN], title: '业务员管理', subtitle: 'Staff Workspace' },
        },
      ],
    },
  ],
})

router.beforeEach((to, _from, next) => {
  const userStore = useUserStore()
  const access = resolveRouteAccess({
    toName: to.name,
    toFullPath: to.fullPath,
    requiredRoles: to.meta.roles,
    user: userStore.user,
    token: userStore.token,
  })

  if (!access.allow) {
    if (access.message) {
      showError(access.message)
    }
    next(access.redirect)
    return
  }

  next()
})

router.afterEach((to) => {
  const pageTitle = typeof to.meta.title === 'string' ? to.meta.title : APP_TITLE
  document.title = pageTitle === APP_TITLE ? APP_TITLE : `${pageTitle} | ${APP_TITLE}`
})

export default router
