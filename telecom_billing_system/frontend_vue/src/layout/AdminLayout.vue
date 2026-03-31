<script setup lang="ts">
import { computed, markRaw, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessageBox } from 'element-plus'
import {
  Avatar,
  Box,
  Cellphone,
  CreditCard,
  DataAnalysis,
  Document,
  Expand,
  Fold,
  SwitchButton,
  User,
} from '@element-plus/icons-vue'
import { ROLE_ADMIN, ROLE_CUSTOMER, ROLE_LABELS, ROLE_STAFF } from '../constants/app'
import { useUserStore } from '../store/user'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

const isCollapsed = ref(false)
const activeRoute = computed(() => route.name as string)

const iconMap = {
  User: markRaw(User),
  Box: markRaw(Box),
  Document: markRaw(Document),
  CreditCard: markRaw(CreditCard),
  DataAnalysis: markRaw(DataAnalysis),
  Avatar: markRaw(Avatar),
}

const menuMap: Record<number, Array<{ name: string; route: string; icon: keyof typeof iconMap }>> = {
  [ROLE_ADMIN]: [
    { name: '客户管理', route: 'customers', icon: 'User' },
    { name: '套餐管理', route: 'packages', icon: 'Box' },
    { name: '账单管理', route: 'bills', icon: 'Document' },
    { name: '缴费管理', route: 'payments', icon: 'CreditCard' },
    { name: '统计报表', route: 'reports', icon: 'DataAnalysis' },
    { name: '业务员管理', route: 'staff', icon: 'Avatar' },
  ],
  [ROLE_STAFF]: [
    { name: '客户管理', route: 'customers', icon: 'User' },
    { name: '套餐管理', route: 'packages', icon: 'Box' },
    { name: '账单管理', route: 'bills', icon: 'Document' },
    { name: '缴费管理', route: 'payments', icon: 'CreditCard' },
    { name: '统计报表', route: 'reports', icon: 'DataAnalysis' },
  ],
  [ROLE_CUSTOMER]: [
    { name: '我的账单', route: 'bills', icon: 'Document' },
    { name: '缴费记录', route: 'payments', icon: 'CreditCard' },
  ],
}

const titleMap: Record<string, string> = {
  customers: '客户管理',
  packages: '套餐管理',
  bills: '账单管理',
  payments: '缴费管理',
  reports: '统计报表',
  staff: '业务员管理',
}

const subtitleMap: Record<string, string> = {
  customers: 'Customer Directory',
  packages: 'Package Operations',
  bills: 'Billing Records',
  payments: 'Payment Tracking',
  reports: 'Business Overview',
  staff: 'Staff Workspace',
}

const menuItems = computed(() => menuMap[userStore.user?.role_id || ROLE_CUSTOMER] || [])
const pageTitle = computed(() => {
  const routeTitle = route.meta.title
  return typeof routeTitle === 'string' ? routeTitle : titleMap[activeRoute.value] || '管理后台'
})
const pageSubtitle = computed(() => {
  const routeSubtitle = route.meta.subtitle
  return typeof routeSubtitle === 'string' ? routeSubtitle : subtitleMap[activeRoute.value] || 'Telecom Operations'
})
const roleLabel = computed(() => ROLE_LABELS[userStore.user?.role_id || ROLE_CUSTOMER] || '未知角色')

function navigateTo(routeName: string) {
  router.push({ name: routeName })
}

function handleLogout() {
  ElMessageBox.confirm('确认退出当前登录状态吗？', '退出登录', {
    customClass: 'logout-confirm',
    showClose: false,
    showCancelButton: true,
    closeOnClickModal: false,
    closeOnPressEscape: true,
    confirmButtonText: '确认退出',
    cancelButtonText: '取消',
    type: '',
  })
    .then(() => {
      userStore.logout()
      router.replace({ name: 'login' })
    })
    .catch(() => {})
}
</script>

<template>
  <el-container class="admin-layout">
    <el-aside :width="isCollapsed ? '76px' : '240px'" class="layout-sidebar">
      <div class="sidebar-brand">
        <el-icon class="brand-icon"><Cellphone /></el-icon>
        <div v-show="!isCollapsed" class="brand-text">
          <span class="brand-title">电信收费系统</span>
          <span class="brand-subtitle">Operations Console</span>
        </div>
      </div>

      <el-menu
        :default-active="activeRoute"
        :collapse="isCollapsed"
        background-color="transparent"
        text-color="rgba(255,255,255,.72)"
        active-text-color="#ffffff"
        @select="navigateTo"
      >
        <el-menu-item v-for="item in menuItems" :key="item.route" :index="item.route">
          <el-icon><component :is="iconMap[item.icon]" /></el-icon>
          <template #title>{{ item.name }}</template>
        </el-menu-item>
      </el-menu>
    </el-aside>

    <el-container>
      <el-header class="layout-header">
        <div class="header-left">
          <el-icon class="collapse-btn" @click="isCollapsed = !isCollapsed">
            <Fold v-if="!isCollapsed" />
            <Expand v-else />
          </el-icon>
          <div class="page-heading">
            <span class="page-title">{{ pageTitle }}</span>
            <span class="page-subtitle">{{ pageSubtitle }}</span>
          </div>
        </div>

        <div class="header-right">
          <div class="user-pill">
            <span class="user-avatar"><el-icon><User /></el-icon></span>
            <div class="user-meta">
              <span class="user-name">{{ userStore.user?.real_name || '-' }}</span>
              <span class="user-role">{{ roleLabel }}</span>
            </div>
          </div>
          <el-button text @click="handleLogout">
            <el-icon><SwitchButton /></el-icon>
            退出
          </el-button>
        </div>
      </el-header>

      <el-main class="layout-main">
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>
