<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { ElMessageBox } from 'element-plus'
import { Delete, Download, Edit, Plus } from '@element-plus/icons-vue'
import type { Staff } from '../../types'
import { exportToCsv } from '../../utils/export'
import { showSuccess } from '../../utils/feedback'
import request from '../../utils/request'
import { compareValues, fetchAllPages, slicePage } from '../../utils/tableData'

const sortableStaffFields = ['UserID', 'Username', 'RealName', 'Status', 'CreateDate'] as const
type SortableStaffField = (typeof sortableStaffFields)[number]
type SortOrder = 'asc' | 'desc'

const DEFAULT_SORT_FIELD: SortableStaffField = 'UserID'
const DEFAULT_SORT_ORDER: SortOrder = 'asc'

const loading = ref(true)
const allRows = ref<Staff[]>([])
const tableData = ref<Staff[]>([])
const total = ref(0)
const query = reactive({
  page: 1,
  size: 10,
  sortBy: DEFAULT_SORT_FIELD as SortableStaffField,
  sortOrder: DEFAULT_SORT_ORDER as SortOrder,
})

const api = {
  getStaffPage: (page: number, perPage: number) => request.get<Staff[]>('/api/staff/', { params: { page, per_page: perPage } }),
  createStaff: (data: Partial<Staff> & { Password?: string }) => request.post('/api/staff/', data),
  updateStaff: (id: number, data: Partial<Staff> & { Password?: string }) => request.put(`/api/staff/${id}/`, data),
  deleteStaff: (id: number) => request.delete(`/api/staff/${id}/`),
}

const dialogVisible = ref(false)
const dialogTitle = ref('新增业务员')
const isEdit = ref(false)
const submitLoading = ref(false)
const formRef = ref()
const form = reactive({ UserID: null as number | null, Username: '', Password: '', RealName: '', Status: 1 })
const rules = {
  Username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  RealName: [{ required: true, message: '请输入真实姓名', trigger: 'blur' }],
  Password: [{ min: 6, message: '密码至少 6 位', trigger: 'blur' }],
}

function fmtDate(date: string | null) {
  if (!date) return '-'
  const dt = new Date(date)
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`
}

function statusText(status: number) {
  return status === 1 ? '启用' : '禁用'
}

function statusType(status: number) {
  return status === 1 ? 'success' : 'info'
}

async function loadData() {
  loading.value = true
  try {
    allRows.value = await fetchAllPages((page, size) => api.getStaffPage(page, size))
    applyTableData()
  } finally {
    loading.value = false
  }
}

function getSortValue(row: Staff, field: SortableStaffField) {
  switch (field) {
    case 'UserID':
      return row.UserID
    case 'Username':
      return row.Username
    case 'RealName':
      return row.RealName
    case 'Status':
      return row.Status
    case 'CreateDate':
      return row.CreateDate
  }
}

function getVisibleRows() {
  const direction = query.sortOrder === 'asc' ? 1 : -1
  return [...allRows.value].sort((left, right) => {
    const primary = compareValues(getSortValue(left, query.sortBy), getSortValue(right, query.sortBy))
    if (primary !== 0) return primary * direction
    return compareValues(left.UserID, right.UserID) * direction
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

function onPageChange(page: number) {
  query.page = page
  applyTableData()
}

function onSizeChange(size: number) {
  query.size = size
  query.page = 1
  applyTableData()
}

function isSortableStaffField(value?: string): value is SortableStaffField {
  return !!value && sortableStaffFields.includes(value as SortableStaffField)
}

function handleSortChange({ prop, order }: { prop?: string; order?: 'ascending' | 'descending' | null }) {
  query.sortBy = isSortableStaffField(prop) ? prop : DEFAULT_SORT_FIELD
  query.sortOrder = order === 'ascending' ? 'asc' : order === 'descending' ? 'desc' : DEFAULT_SORT_ORDER
  query.page = 1
  applyTableData()
}

function openAdd() {
  isEdit.value = false
  dialogTitle.value = '新增业务员'
  Object.assign(form, { UserID: null, Username: '', Password: '', RealName: '', Status: 1 })
  dialogVisible.value = true
}

function openEdit(row: Staff) {
  isEdit.value = true
  dialogTitle.value = '编辑业务员'
  Object.assign(form, { UserID: row.UserID, Username: row.Username, Password: '', RealName: row.RealName, Status: row.Status })
  dialogVisible.value = true
}

async function submitForm() {
  try {
    await formRef.value.validate()
  } catch {
    return
  }

  submitLoading.value = true
  try {
    if (isEdit.value && form.UserID) {
      const data: Partial<Staff> & { Password?: string } = { Username: form.Username, RealName: form.RealName, Status: form.Status }
      if (form.Password) data.Password = form.Password
      await api.updateStaff(form.UserID, data)
      showSuccess('业务员更新成功')
    } else {
      await api.createStaff({ Username: form.Username, Password: form.Password, RealName: form.RealName })
      showSuccess('业务员创建成功')
    }
    dialogVisible.value = false
    loadData()
  } finally {
    submitLoading.value = false
  }
}

function handleDelete(row: Staff) {
  ElMessageBox.confirm(`确定删除业务员“${row.RealName}”吗？`, '删除确认', {
    type: 'warning',
    customClass: 'app-confirm-box',
    confirmButtonText: '确定',
    cancelButtonText: '取消',
  })
    .then(async () => {
      await api.deleteStaff(row.UserID)
      showSuccess('删除成功')
      loadData()
    })
    .catch(() => {})
}

function handleExport() {
  exportToCsv(
    'staff.csv',
    ['用户ID', '用户名', '真实姓名', '状态', '创建日期'],
    tableData.value.map((row) => [row.UserID, row.Username, row.RealName, statusText(row.Status), fmtDate(row.CreateDate)]),
  )
}

onMounted(loadData)
</script>

<template>
  <div class="page-container">
    <el-card shadow="never" class="table-card">
      <template #header>
        <div class="card-header">
          <span class="card-title">业务员列表</span>
          <div>
            <el-button type="success" plain @click="handleExport"><el-icon><Download /></el-icon>导出 CSV</el-button>
            <el-button type="primary" @click="openAdd"><el-icon><Plus /></el-icon>新增业务员</el-button>
          </div>
        </div>
      </template>
      <el-table :data="tableData" v-loading="loading" stripe highlight-current-row :header-cell-style="{ background: '#f5f7fa', color: '#303133', fontWeight: 600 }" @sort-change="handleSortChange" empty-text="暂无数据">
        <el-table-column prop="UserID" sortable="custom" label="ID" width="70" />
        <el-table-column prop="Username" sortable="custom" label="用户名" width="140" />
        <el-table-column prop="RealName" sortable="custom" label="真实姓名" min-width="120" />
        <el-table-column label="状态" width="90" align="center">
          <template #default="{ row }">
            <el-tag :type="statusType(row.Status)" size="small" effect="light">{{ statusText(row.Status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="创建日期" width="120">
          <template #default="{ row }">{{ fmtDate(row.CreateDate) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="openEdit(row)"><el-icon><Edit /></el-icon>编辑</el-button>
            <el-button type="danger" link size="small" @click="handleDelete(row)"><el-icon><Delete /></el-icon>删除</el-button>
          </template>
        </el-table-column>
      </el-table>
      <div class="pagination-wrapper">
        <el-pagination v-model:current-page="query.page" v-model:page-size="query.size" :total="total" :page-sizes="[10, 20, 50]" layout="total, sizes, prev, pager, next, jumper" @current-change="onPageChange" @size-change="onSizeChange" />
      </div>
    </el-card>

    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="440px" destroy-on-close>
      <el-form ref="formRef" :model="form" :rules="rules" label-width="90px">
        <el-form-item label="用户名" prop="Username"><el-input v-model="form.Username" /></el-form-item>
        <el-form-item label="真实姓名" prop="RealName"><el-input v-model="form.RealName" /></el-form-item>
        <el-form-item :label="isEdit ? '新密码' : '密码'" prop="Password"><el-input v-model="form.Password" type="password" show-password :placeholder="isEdit ? '留空则不修改' : '至少 6 位'" /></el-form-item>
        <el-form-item v-if="isEdit" label="状态">
          <el-select v-model="form.Status" style="width: 100%">
            <el-option label="启用" :value="1" />
            <el-option label="禁用" :value="0" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitLoading" @click="submitForm">{{ isEdit ? '保存' : '新增' }}</el-button>
      </template>
    </el-dialog>
  </div>
</template>
