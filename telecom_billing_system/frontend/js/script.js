// 全局模块注册表，供 main.html 的 Vue app 消费
window.ModuleRegistry = window.ModuleRegistry || {}

// 简易全局状态共享容器 (响应式 Store，缓解没有 Pinia 的问题)
window.AppStore = {
  state: null,
  init(reactive) {
    if (!this.state) {
      this.state = reactive({
        user: getCurrentUser(),
        isAppReady: false
      })
    }
    return this.state
  }
}

const API_BASE_URL = 'http://localhost:5000'
const USER_INFO_KEY = 'telecom_user_info'

// ==================== 用户认证 ====================

function getCurrentUser() {
  const raw = sessionStorage.getItem(USER_INFO_KEY)
  return raw ? JSON.parse(raw) : null
}
function saveUserInfo(info) { sessionStorage.setItem(USER_INFO_KEY, JSON.stringify(info)) }
function clearUserInfo() { sessionStorage.removeItem(USER_INFO_KEY) }
function isLoggedIn() { return !!getCurrentUser() }

// ==================== 通用请求 ====================

async function apiRequest(endpoint, method = 'GET', data = null) {
  const url = `${API_BASE_URL}${endpoint}`
  const headers = { 'Content-Type': 'application/json' }

  const user = getCurrentUser()
  if (user && !endpoint.includes('/auth/login')) {
    if (user.user_id) headers['X-User-ID'] = user.user_id
    if (user.role_name) headers['X-User-Role'] = btoa(encodeURIComponent(user.role_name))
  }

  const opts = { method, headers }
  if (data) opts.body = JSON.stringify(data)

  // 超时控制
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 15000)
  opts.signal = ctrl.signal

  try {
    const resp = await fetch(url, opts)
    clearTimeout(timer)
    if (!resp.ok) {
      const err = await resp.json().catch(() => ({}))
      throw new Error(err.error || `请求失败(${resp.status})`)
    }
    // 增加数据解析防御机制
    const result = await resp.json().catch(() => ({}))
    return result || {}
  } catch (e) {
    clearTimeout(timer)
    if (e.name === 'AbortError') throw new Error('请求超时，请检查网络连接')
    throw e
  }
}

// ==================== 登录 ====================

async function login(username, password) {
  const res = await apiRequest('/api/auth/login', 'POST', { username, password })
  if (res.success) { saveUserInfo(res.user); return res.user }
  throw new Error(res.message || '用户名或密码错误')
}

// ==================== 客户 API ====================

async function getCustomers(page = 1, perPage = 10) {
  return apiRequest(`/api/customers/?page=${page}&per_page=${perPage}`)
}
async function getCustomer(id) {
  return apiRequest(`/api/customers/${id}/`)
}
async function createCustomer(data) {
  return apiRequest('/api/customers/', 'POST', data)
}
async function updateCustomer(id, data) {
  return apiRequest(`/api/customers/${id}/`, 'PUT', data)
}
async function deleteCustomer(id) {
  return apiRequest(`/api/customers/${id}/`, 'DELETE')
}
async function assignPackage(customerId, packageId) {
  return apiRequest(`/api/customers/${customerId}/assign-package/`, 'POST', { PackageID: packageId })
}

// ==================== 套餐 API ====================

async function getPackages(page = 1, perPage = 10) {
  return apiRequest(`/api/packages/?page=${page}&per_page=${perPage}`)
}
async function createPackage(data) {
  return apiRequest('/api/packages/', 'POST', data)
}
async function updatePackage(id, data) {
  return apiRequest(`/api/packages/${id}/`, 'PUT', data)
}
async function deletePackage(id) {
  return apiRequest(`/api/packages/${id}/`, 'DELETE')
}

// ==================== 账单 API ====================

async function getBills(page = 1, perPage = 10) {
  return apiRequest(`/api/bills/?page=${page}&per_page=${perPage}`)
}
async function getCustomerBills(cid, page = 1, perPage = 10) {
  return apiRequest(`/api/bills/customer/${cid}/?page=${page}&per_page=${perPage}`)
}
async function generateBills(month) {
  return apiRequest('/api/bills/generate/', 'POST', { BillMonth: month })
}

// ==================== 缴费 API ====================

async function getAllPayments(page = 1, perPage = 10) {
  return apiRequest(`/api/payments/?page=${page}&per_page=${perPage}`)
}
async function getCustomerPayments(cid, page = 1, perPage = 10) {
  return apiRequest(`/api/payments/customer/${cid}/?page=${page}&per_page=${perPage}`)
}
async function processPayment(data) {
  return apiRequest('/api/payments/', 'POST', data)
}

// ==================== 业务员 API ====================

async function getStaff(page = 1, perPage = 10) {
  return apiRequest(`/api/staff/?page=${page}&per_page=${perPage}`)
}
async function createStaff(data) {
  return apiRequest('/api/staff/', 'POST', data)
}
async function updateStaff(id, data) {
  return apiRequest(`/api/staff/${id}/`, 'PUT', data)
}
async function deleteStaff(id) {
  return apiRequest(`/api/staff/${id}/`, 'DELETE')
}

// ==================== 工具函数 ====================

function fmtDate(d) {
  if (!d) return '-'
  const dt = new Date(d)
  const y = dt.getFullYear(), m = String(dt.getMonth() + 1).padStart(2, '0'), day = String(dt.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function fmtMoney(v) {
  if (v == null) return '¥0.00'
  return '¥' + parseFloat(v).toFixed(2)
}

function getCurrentMonth() {
  const n = new Date()
  return `${n.getFullYear()}${String(n.getMonth() + 1).padStart(2, '0')}`
}

// 导出 Excel（依赖 SheetJS CDN）
function exportTableToExcel(data, columns, filename) {
  if (typeof XLSX === 'undefined') {
    ElementPlus.ElMessage.warning('Excel 导出组件未加载')
    return
  }
  const header = columns.map(c => c.label)
  const rows = data.map(row => columns.map(c => {
    const val = row[c.prop]
    return c.formatter ? c.formatter(val, row) : (val ?? '')
  }))
  const ws = XLSX.utils.aoa_to_sheet([header, ...rows])
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Sheet1')
  XLSX.writeFile(wb, filename || 'export.xlsx')
}
