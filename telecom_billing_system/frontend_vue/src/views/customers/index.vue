<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { ElMessageBox } from 'element-plus'
import { Box, Delete, Download, Edit, Plus, Refresh, Search } from '@element-plus/icons-vue'
import { CUSTOMER_STATUS_LABELS, ROLE_ADMIN, ROLE_STAFF } from '../../constants/app'
import { useUserStore } from '../../store/user'
import type { Customer, Package } from '../../types'
import { exportToCsv } from '../../utils/export'
import { showSuccess, showWarning } from '../../utils/feedback'
import request from '../../utils/request'
import { compareValues, fetchAllPages, slicePage } from '../../utils/tableData'

const sortableCustomerFields = ['CustomerID', 'Name', 'PhoneNumber', 'Status', 'RegistrationDate', 'CurrentPackageName'] as const
type SortableCustomerField = (typeof sortableCustomerFields)[number]
type SortOrder = 'asc' | 'desc'

const DEFAULT_SORT_FIELD: SortableCustomerField = 'CustomerID'
const DEFAULT_SORT_ORDER: SortOrder = 'asc'

const userStore = useUserStore()
const canManage = userStore.user?.role_id === ROLE_ADMIN || userStore.user?.role_id === ROLE_STAFF

const loading = ref(true)
const allRows = ref<Customer[]>([])
const tableData = ref<Customer[]>([])
const total = ref(0)
const query = reactive({
  page: 1,
  size: 10,
  keyword: '',
  status: '',
  sortBy: DEFAULT_SORT_FIELD as SortableCustomerField,
  sortOrder: DEFAULT_SORT_ORDER as SortOrder,
})

const api = {
  getCustomersPage: (page: number, perPage: number) => request.get<Customer[]>('/api/customers/', { params: { page, per_page: perPage } }),
  getCustomer: (id: number) => request.get<Customer>(`/api/customers/${id}`),
  createCustomer: (data: Partial<Customer> & { Password?: string; Username?: string }) => request.post('/api/customers/', data),
  updateCustomer: (id: number, data: Partial<Customer> & { Password?: string }) => request.put(`/api/customers/${id}`, data),
  deleteCustomer: (id: number) => request.delete(`/api/customers/${id}`),
  assignPackage: (customerId: number, packageId: number) => request.post(`/api/customers/${customerId}/assign-package`, { PackageID: packageId }),
  getPackages: (page = 1, perPage = 100) => request.get<Package[]>('/api/packages/', { params: { page, per_page: perPage } }),
}

const dialogVisible = ref(false)
const dialogTitle = ref('新增客户')
const isEdit = ref(false)
const submitLoading = ref(false)
const formRef = ref()
const form = reactive({
  CustomerID: null as number | null,
  Name: '',
  IDCard: '',
  PhoneNumber: '',
  Address: '',
  Status: 1,
  Username: '',
  Password: '',
})

const rules = {
  Name: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  IDCard: [
    { required: true, message: '请输入身份证号', trigger: 'blur' },
    { pattern: /^\d{17}[\dXx]$/, message: '身份证号应为 18 位', trigger: 'blur' },
  ],
  PhoneNumber: [
    { required: true, message: '请输入手机号', trigger: 'blur' },
    { pattern: /^1\d{10}$/, message: '请输入正确的 11 位手机号', trigger: 'blur' },
  ],
  Username: [{ required: true, message: '请输入登录用户名', trigger: 'blur' }],
  Password: [{ min: 6, message: '密码至少 6 位', trigger: 'blur' }],
}

const pkgDialogVisible = ref(false)
const pkgLoading = ref(false)
const pkgList = ref<Package[]>([])
const assignForm = reactive({ customerId: null as number | null, packageId: null as number | null })

function statusText(status: number) {
  return CUSTOMER_STATUS_LABELS[status] || '未知'
}

function statusType(status: number) {
  return ({ 1: 'success', 2: 'warning', 0: 'danger', 4: 'info' } as Record<number, string>)[status] || 'info'
}

function fmtDate(date: string | null) {
  if (!date) return '-'
  const dt = new Date(date)
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`
}

async function loadData() {
  loading.value = true
  try {
    allRows.value = await fetchAllPages((page, size) => api.getCustomersPage(page, size))
    applyTableData()
  } finally {
    loading.value = false
  }
}

function getSortValue(row: Customer, field: SortableCustomerField) {
  switch (field) {
    case 'CustomerID':
      return row.CustomerID
    case 'Name':
      return row.Name
    case 'PhoneNumber':
      return row.PhoneNumber
    case 'Status':
      return row.Status
    case 'RegistrationDate':
      return row.RegistrationDate
    case 'CurrentPackageName':
      return row.CurrentPackageName || ''
  }
}

function getFilteredRows() {
  return allRows.value.filter((row) => {
    const keyword = query.keyword.trim().toLowerCase()
    if (keyword) {
      const matchesKeyword = row.Name.toLowerCase().includes(keyword) || row.PhoneNumber.includes(keyword)
      if (!matchesKeyword) return false
    }

    if (query.status !== '' && String(row.Status) !== query.status) return false

    return true
  })
}

function getVisibleRows() {
  const direction = query.sortOrder === 'asc' ? 1 : -1
  return [...getFilteredRows()].sort((left, right) => {
    const primary = compareValues(getSortValue(left, query.sortBy), getSortValue(right, query.sortBy))
    if (primary !== 0) return primary * direction
    return compareValues(left.CustomerID, right.CustomerID) * direction
  })
}

function applyTableData() {
  const visibleRows = getVisibleRows()
  total.value = visibleRows.length

  const totalPages = Math.max(1, Math.ceil(Math.max(total.value, 1) / query.size))
  if (query.page > totalPages) {
    query.page = 1
  }

  tableData.value = slicePage(visibleRows, query.page, query.size)
}

function handleSearch() {
  query.page = 1
  applyTableData()
}

function handleReset() {
  Object.assign(query, { page: 1, size: 10, keyword: '', status: '' })
  applyTableData()
}

function onPageChange(page: number) {
  query.page = page
  applyTableData()
}

function onSizeChange(size: number) {
  query.size = size
  query.page = 1
  applyTableData()
}

function isSortableCustomerField(value?: string): value is SortableCustomerField {
  return !!value && sortableCustomerFields.includes(value as SortableCustomerField)
}

function handleSortChange({ prop, order }: { prop?: string; order?: 'ascending' | 'descending' | null }) {
  query.sortBy = isSortableCustomerField(prop) ? prop : DEFAULT_SORT_FIELD
  query.sortOrder = order === 'ascending' ? 'asc' : order === 'descending' ? 'desc' : DEFAULT_SORT_ORDER
  query.page = 1
  applyTableData()
}

function openAddDialog() {
  isEdit.value = false
  dialogTitle.value = '新增客户'
  Object.assign(form, { CustomerID: null, Name: '', IDCard: '', PhoneNumber: '', Address: '', Status: 1, Username: '', Password: '' })
  dialogVisible.value = true
}

async function openEditDialog(row: Customer) {
  isEdit.value = true
  dialogTitle.value = '编辑客户'
  const res = await api.getCustomer(row.CustomerID)
  const customer = res.data
  if (customer) {
    Object.assign(form, {
      CustomerID: customer.CustomerID,
      Name: customer.Name,
      IDCard: customer.IDCard,
      PhoneNumber: customer.PhoneNumber,
      Address: customer.Address || '',
      Status: customer.Status,
      Username: '',
      Password: '',
    })
    dialogVisible.value = true
  }
}

async function submitForm() {
  try {
    await formRef.value.validate()
  } catch {
    return
  }

  submitLoading.value = true
  try {
    if (isEdit.value && form.CustomerID) {
      const data: Partial<Customer> & { Password?: string } = {
        Name: form.Name,
        IDCard: form.IDCard,
        PhoneNumber: form.PhoneNumber,
        Address: form.Address,
        Status: form.Status,
      }
      if (form.Password) data.Password = form.Password
      await api.updateCustomer(form.CustomerID, data)
      showSuccess('客户更新成功')
    } else {
      await api.createCustomer({
        Name: form.Name,
        IDCard: form.IDCard,
        PhoneNumber: form.PhoneNumber,
        Address: form.Address,
        Username: form.Username,
        Password: form.Password,
      })
      showSuccess('客户创建成功')
    }
    dialogVisible.value = false
    loadData()
  } finally {
    submitLoading.value = false
  }
}

function handleDelete(row: Customer) {
  ElMessageBox.confirm(`确定删除客户“${row.Name}”吗？此操作不可恢复。`, '删除确认', {
    type: 'warning',
    customClass: 'app-confirm-box',
    confirmButtonText: '确定删除',
    cancelButtonText: '取消',
  }).then(async () => {
    await api.deleteCustomer(row.CustomerID)
    showSuccess('删除成功')
    loadData()
  }).catch(() => {})
}

async function openAssignPackage(row: Customer) {
  assignForm.customerId = row.CustomerID
  assignForm.packageId = null
  pkgDialogVisible.value = true
  pkgLoading.value = true
  try {
    const res = await api.getPackages(1, 100)
    pkgList.value = res.data || []
  } finally {
    pkgLoading.value = false
  }
}

async function submitAssignPackage() {
  if (!assignForm.customerId || !assignForm.packageId) {
    showWarning('请选择套餐')
    return
  }

  pkgLoading.value = true
  try {
    await api.assignPackage(assignForm.customerId, assignForm.packageId)
    showSuccess('套餐办理成功')
    pkgDialogVisible.value = false
    loadData()
  } finally {
    pkgLoading.value = false
  }
}

function handleExport() {
  exportToCsv(
    'customers.csv',
    ['客户ID', '姓名', '身份证号', '手机号', '地址', '状态', '当前套餐', '注册日期'],
    tableData.value.map((row) => [
      row.CustomerID,
      row.Name,
      row.IDCard,
      row.PhoneNumber,
      row.Address || '',
      statusText(row.Status),
      row.CurrentPackageName || '未分配',
      fmtDate(row.RegistrationDate),
    ]),
  )
}

onMounted(loadData)
</script>

<template>
  <div class="page-container">
    <el-card shadow="never" class="search-card">
      <el-form :inline="true" :model="query">
        <el-form-item label="搜索">
          <el-input v-model="query.keyword" placeholder="姓名或手机号" clearable style="width: 180px" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="query.status" placeholder="全部" clearable style="width: 110px">
            <el-option label="正常" value="1" />
            <el-option label="停机" value="2" />
            <el-option label="欠费" value="0" />
            <el-option label="注销" value="4" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch"><el-icon><Search /></el-icon>搜索</el-button>
          <el-button @click="handleReset"><el-icon><Refresh /></el-icon>重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card shadow="never" class="table-card">
      <template #header>
        <div class="card-header">
          <span class="card-title">客户列表</span>
          <div>
            <el-button type="success" plain @click="handleExport"><el-icon><Download /></el-icon>导出 CSV</el-button>
            <el-button v-if="canManage" type="primary" @click="openAddDialog"><el-icon><Plus /></el-icon>新增客户</el-button>
          </div>
        </div>
      </template>
      <el-table :data="tableData" v-loading="loading" stripe highlight-current-row :header-cell-style="{ background: '#f5f7fa', color: '#303133', fontWeight: 600 }" @sort-change="handleSortChange" empty-text="暂无客户数据">
        <el-table-column prop="CustomerID" sortable="custom" label="ID" width="70" />
        <el-table-column prop="Name" sortable="custom" label="姓名" min-width="100" />
        <el-table-column prop="IDCard" label="身份证号" width="180" show-overflow-tooltip />
        <el-table-column prop="PhoneNumber" sortable="custom" label="手机号" width="120" />
        <el-table-column prop="Address" label="地址" min-width="160" show-overflow-tooltip />
        <el-table-column label="状态" width="90" align="center">
          <template #default="{ row }">
            <el-tag :type="statusType(row.Status)" effect="light" size="small">{{ statusText(row.Status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="当前套餐" width="140" show-overflow-tooltip>
          <template #default="{ row }">{{ row.CurrentPackageName || '未分配' }}</template>
        </el-table-column>
        <el-table-column label="注册日期" width="120">
          <template #default="{ row }">{{ fmtDate(row.RegistrationDate) }}</template>
        </el-table-column>
        <el-table-column v-if="canManage" label="操作" width="220" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="openEditDialog(row)"><el-icon><Edit /></el-icon>编辑</el-button>
            <el-button type="success" link size="small" @click="openAssignPackage(row)"><el-icon><Box /></el-icon>套餐</el-button>
            <el-button type="danger" link size="small" @click="handleDelete(row)"><el-icon><Delete /></el-icon>删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-wrapper">
        <el-pagination v-model:current-page="query.page" v-model:page-size="query.size" :total="total" :page-sizes="[10, 20, 50]" layout="total, sizes, prev, pager, next, jumper" @current-change="onPageChange" @size-change="onSizeChange" />
      </div>
    </el-card>

    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="520px" destroy-on-close>
      <el-form ref="formRef" :model="form" :rules="rules" label-width="90px">
        <el-form-item label="姓名" prop="Name"><el-input v-model="form.Name" placeholder="请输入客户姓名" /></el-form-item>
        <el-form-item label="身份证号" prop="IDCard"><el-input v-model="form.IDCard" maxlength="18" :disabled="isEdit" /></el-form-item>
        <el-form-item label="手机号" prop="PhoneNumber"><el-input v-model="form.PhoneNumber" maxlength="11" /></el-form-item>
        <el-form-item label="地址"><el-input v-model="form.Address" type="textarea" :rows="2" placeholder="通信地址" /></el-form-item>
        <el-form-item v-if="isEdit" label="状态">
          <el-select v-model="form.Status" style="width: 100%">
            <el-option label="正常" :value="1" />
            <el-option label="停机" :value="2" />
            <el-option label="欠费" :value="0" />
            <el-option label="注销" :value="4" />
          </el-select>
        </el-form-item>
        <el-form-item v-if="!isEdit" label="登录用户名" prop="Username"><el-input v-model="form.Username" placeholder="用于登录系统" /></el-form-item>
        <el-form-item :label="isEdit ? '新密码' : '密码'" prop="Password"><el-input v-model="form.Password" type="password" show-password :placeholder="isEdit ? '留空则不修改' : '至少 6 位'" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitLoading" @click="submitForm">{{ isEdit ? '保存修改' : '确认新增' }}</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="pkgDialogVisible" title="办理套餐" width="420px" destroy-on-close>
      <el-form label-width="80px">
        <el-form-item label="选择套餐">
          <el-select v-model="assignForm.packageId" placeholder="请选择套餐" style="width: 100%" v-loading="pkgLoading">
            <el-option v-for="item in pkgList" :key="item.PackageID" :value="item.PackageID" :label="`${item.PackageName} - ¥${item.MonthlyFee}/月`" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="pkgDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="pkgLoading" @click="submitAssignPackage">确认办理</el-button>
      </template>
    </el-dialog>
  </div>
</template>
