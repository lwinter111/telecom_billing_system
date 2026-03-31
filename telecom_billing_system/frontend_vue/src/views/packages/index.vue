<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { ElMessageBox } from 'element-plus'
import { Delete, Download, Edit, Plus } from '@element-plus/icons-vue'
import { ROLE_ADMIN } from '../../constants/app'
import { useUserStore } from '../../store/user'
import type { Package } from '../../types'
import { exportToCsv } from '../../utils/export'
import { showSuccess } from '../../utils/feedback'
import request from '../../utils/request'
import { compareValues, fetchAllPages, slicePage } from '../../utils/tableData'

const sortablePackageFields = ['PackageID', 'PackageName', 'MonthlyFee', 'CallMinutes', 'DataGB', 'SMSCount'] as const
type SortablePackageField = (typeof sortablePackageFields)[number]
type SortOrder = 'asc' | 'desc'

const DEFAULT_SORT_FIELD: SortablePackageField = 'PackageID'
const DEFAULT_SORT_ORDER: SortOrder = 'asc'

const userStore = useUserStore()
const canManage = userStore.user?.role_id === ROLE_ADMIN

const loading = ref(true)
const allRows = ref<Package[]>([])
const tableData = ref<Package[]>([])
const total = ref(0)
const query = reactive({
  page: 1,
  size: 10,
  sortBy: DEFAULT_SORT_FIELD as SortablePackageField,
  sortOrder: DEFAULT_SORT_ORDER as SortOrder,
})

const api = {
  getPackagesPage: (page: number, perPage: number) => request.get<Package[]>('/api/packages/', { params: { page, per_page: perPage } }),
  createPackage: (data: Partial<Package>) => request.post('/api/packages/', data),
  updatePackage: (id: number, data: Partial<Package>) => request.put(`/api/packages/${id}/`, data),
  deletePackage: (id: number) => request.delete(`/api/packages/${id}/`),
}

const dialogVisible = ref(false)
const dialogTitle = ref('新增套餐')
const isEdit = ref(false)
const submitLoading = ref(false)
const formRef = ref()
const form = reactive({
  PackageID: null as number | null,
  PackageName: '',
  MonthlyFee: 0,
  CallMinutes: 0,
  DataGB: 0,
  SMSCount: 0,
  Description: '',
})
const rules = {
  PackageName: [{ required: true, message: '请输入套餐名称', trigger: 'blur' }],
  MonthlyFee: [{ required: true, type: 'number', min: 0, message: '请输入正确的月租费', trigger: 'blur' }],
  DataGB: [{ type: 'number', min: 0, message: '流量不能为负数', trigger: 'blur' }],
  SMSCount: [{ type: 'number', min: 0, message: '短信条数不能为负数', trigger: 'blur' }],
}


function fmtMoney(value: number | null | undefined) {
  return `￥${Number(value || 0).toFixed(2)}`
}


async function loadData() {
  loading.value = true
  try {
    allRows.value = await fetchAllPages((page, size) => api.getPackagesPage(page, size))
    applyTableData()
  } finally {
    loading.value = false
  }
}

function getSortValue(row: Package, field: SortablePackageField) {
  switch (field) {
    case 'PackageID':
      return row.PackageID
    case 'PackageName':
      return row.PackageName
    case 'MonthlyFee':
      return Number(row.MonthlyFee || 0)
    case 'CallMinutes':
      return row.CallMinutes
    case 'DataGB':
      return Number(row.DataGB || 0)
    case 'SMSCount':
      return row.SMSCount
  }
}

function getVisibleRows() {
  const direction = query.sortOrder === 'asc' ? 1 : -1
  return [...allRows.value].sort((left, right) => {
    const primary = compareValues(getSortValue(left, query.sortBy), getSortValue(right, query.sortBy))
    if (primary !== 0) return primary * direction
    return compareValues(left.PackageID, right.PackageID) * direction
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

function isSortablePackageField(value?: string): value is SortablePackageField {
  return !!value && sortablePackageFields.includes(value as SortablePackageField)
}

function handleSortChange({ prop, order }: { prop?: string; order?: 'ascending' | 'descending' | null }) {
  query.sortBy = isSortablePackageField(prop) ? prop : DEFAULT_SORT_FIELD
  query.sortOrder = order === 'ascending' ? 'asc' : order === 'descending' ? 'desc' : DEFAULT_SORT_ORDER
  query.page = 1
  applyTableData()
}


function openAdd() {
  isEdit.value = false
  dialogTitle.value = '新增套餐'
  Object.assign(form, { PackageID: null, PackageName: '', MonthlyFee: 0, CallMinutes: 0, DataGB: 0, SMSCount: 0, Description: '' })
  dialogVisible.value = true
}


function openEdit(row: Package) {
  isEdit.value = true
  dialogTitle.value = '编辑套餐'
  Object.assign(form, row)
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
    const data = {
      PackageName: form.PackageName,
      MonthlyFee: form.MonthlyFee,
      CallMinutes: form.CallMinutes,
      DataGB: form.DataGB,
      SMSCount: form.SMSCount,
      Description: form.Description,
    }
    if (isEdit.value && form.PackageID != null) {
      await api.updatePackage(form.PackageID, data)
      showSuccess('套餐更新成功')
    } else {
      await api.createPackage(data)
      showSuccess('套餐创建成功')
    }
    dialogVisible.value = false
    await loadData()
  } finally {
    submitLoading.value = false
  }
}


function handleDelete(row: Package) {
  ElMessageBox.confirm(`确定删除套餐“${row.PackageName}”吗？`, '删除确认', {
    type: 'warning',
    customClass: 'app-confirm-box',
    confirmButtonText: '确定',
    cancelButtonText: '取消',
  })
    .then(async () => {
      await api.deletePackage(row.PackageID)
      showSuccess('删除成功')
      await loadData()
    })
    .catch(() => {})
}


function handleExport() {
  exportToCsv(
    'packages.csv',
    ['套餐ID', '套餐名称', '月租费', '通话分钟', '流量(GB)', '短信条数', '描述'],
    tableData.value.map((row) => [row.PackageID, row.PackageName, row.MonthlyFee, row.CallMinutes, row.DataGB, row.SMSCount, row.Description || '']),
  )
}


onMounted(loadData)
</script>

<template>
  <div class="page-container">
    <el-card shadow="never" class="table-card">
      <template #header>
        <div class="card-header">
          <span class="card-title">套餐列表</span>
          <div>
            <el-button type="success" plain @click="handleExport"><el-icon><Download /></el-icon>导出 CSV</el-button>
            <el-button v-if="canManage" type="primary" @click="openAdd"><el-icon><Plus /></el-icon>新增套餐</el-button>
          </div>
        </div>
      </template>

      <el-table :data="tableData" v-loading="loading" stripe highlight-current-row :header-cell-style="{ background: '#f5f7fa', color: '#303133', fontWeight: 600 }" @sort-change="handleSortChange" empty-text="暂无套餐数据">
        <el-table-column prop="PackageID" sortable="custom" label="ID" width="70" />
        <el-table-column prop="PackageName" sortable="custom" label="套餐名称" min-width="140" />
        <el-table-column label="月租费" width="100" align="right"><template #default="{ row }"><span class="amount-primary">{{ fmtMoney(row.MonthlyFee) }}</span></template></el-table-column>
        <el-table-column prop="CallMinutes" sortable="custom" label="通话分钟" width="100" align="center" />
        <el-table-column prop="DataGB" sortable="custom" label="流量(GB)" width="100" align="center" />
        <el-table-column prop="SMSCount" sortable="custom" label="短信条数" width="100" align="center" />
        <el-table-column prop="Description" label="描述" min-width="160" show-overflow-tooltip />
        <el-table-column v-if="canManage" label="操作" width="150" fixed="right">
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

    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="500px" destroy-on-close>
      <el-form ref="formRef" :model="form" :rules="rules" label-width="90px">
        <el-form-item label="套餐名称" prop="PackageName"><el-input v-model="form.PackageName" /></el-form-item>
        <el-form-item label="月租费" prop="MonthlyFee"><el-input-number v-model="form.MonthlyFee" :min="0" :precision="2" style="width: 100%" /></el-form-item>
        <el-form-item label="通话分钟"><el-input-number v-model="form.CallMinutes" :min="0" style="width: 100%" /></el-form-item>
        <el-form-item label="流量(GB)" prop="DataGB"><el-input-number v-model="form.DataGB" :min="0" :precision="2" style="width: 100%" /></el-form-item>
        <el-form-item label="短信条数" prop="SMSCount"><el-input-number v-model="form.SMSCount" :min="0" style="width: 100%" /></el-form-item>
        <el-form-item label="描述"><el-input v-model="form.Description" type="textarea" :rows="2" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitLoading" @click="submitForm">{{ isEdit ? '保存' : '新增' }}</el-button>
      </template>
    </el-dialog>
  </div>
</template>
