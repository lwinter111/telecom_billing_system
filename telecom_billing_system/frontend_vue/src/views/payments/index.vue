<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { ElMessageBox } from 'element-plus'
import { Download, Plus } from '@element-plus/icons-vue'
import { PAYMENT_METHODS, ROLE_CUSTOMER } from '../../constants/app'
import { useUserStore } from '../../store/user'
import type { Payment } from '../../types'
import { exportToCsv } from '../../utils/export'
import { showInfo, showSuccess } from '../../utils/feedback'
import request from '../../utils/request'
import { compareValues, fetchAllPages, slicePage } from '../../utils/tableData'

const sortablePaymentFields = ['PaymentID', 'CustomerID', 'CustomerName', 'BillID', 'PaymentAmount', 'PaymentMethod', 'PaymentDate'] as const
type SortablePaymentField = (typeof sortablePaymentFields)[number]
type SortOrder = 'asc' | 'desc'

const DEFAULT_SORT_FIELD: SortablePaymentField = 'PaymentDate'
const DEFAULT_SORT_ORDER: SortOrder = 'desc'

const userStore = useUserStore()
const isCustomer = userStore.user?.role_id === ROLE_CUSTOMER

const loading = ref(true)
const allRows = ref<Payment[]>([])
const tableData = ref<Payment[]>([])
const total = ref(0)
const query = reactive({
  page: 1,
  size: 10,
  sortBy: DEFAULT_SORT_FIELD as SortablePaymentField,
  sortOrder: DEFAULT_SORT_ORDER as SortOrder,
})

const api = {
  getAllPaymentsPage: (page: number, perPage: number) => request.get<Payment[]>('/api/payments/', { params: { page, per_page: perPage } }),
  processPayment: (data: { BillID: number; PaymentAmount: number; PaymentMethod: string }) => request.post('/api/payments/', data),
}

const dialogVisible = ref(false)
const payLoading = ref(false)
const formRef = ref()
const form = reactive({ billId: '', amount: 0, method: PAYMENT_METHODS[0] })
const rules = {
  billId: [{ required: true, message: '请输入账单ID', trigger: 'blur' }],
  amount: [
    { required: true, message: '请输入缴费金额', trigger: 'blur' },
    { type: 'number', min: 0.01, message: '金额必须大于 0', trigger: 'blur' },
  ],
  method: [{ required: true, message: '请选择缴费方式', trigger: 'change' }],
}

function fmtMoney(value: unknown) {
  return `¥${Number(value || 0).toFixed(2)}`
}

function fmtDate(value: unknown) {
  if (!value) return '-'
  const date = new Date(String(value))
  if (Number.isNaN(date.getTime())) return String(value)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

async function loadData() {
  loading.value = true
  try {
    allRows.value = await fetchAllPages((page, size) => api.getAllPaymentsPage(page, size))
    applyTableData()
  } finally {
    loading.value = false
  }
}

function getSortValue(row: Payment, field: SortablePaymentField) {
  switch (field) {
    case 'PaymentID':
      return row.PaymentID
    case 'CustomerID':
      return row.CustomerID
    case 'CustomerName':
      return row.CustomerName || ''
    case 'BillID':
      return row.BillID
    case 'PaymentAmount':
      return Number(row.PaymentAmount || 0)
    case 'PaymentMethod':
      return row.PaymentMethod || ''
    case 'PaymentDate':
      return row.PaymentDate || ''
  }
}

function getVisibleRows() {
  const direction = query.sortOrder === 'asc' ? 1 : -1
  return [...allRows.value].sort((left, right) => {
    const primary = compareValues(getSortValue(left, query.sortBy), getSortValue(right, query.sortBy))
    if (primary !== 0) return primary * direction
    return compareValues(left.PaymentID, right.PaymentID) * direction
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

function isSortablePaymentField(value?: string): value is SortablePaymentField {
  return !!value && sortablePaymentFields.includes(value as SortablePaymentField)
}

function handleSortChange({ prop, order }: { prop?: string; order?: 'ascending' | 'descending' | null }) {
  query.sortBy = isSortablePaymentField(prop) ? prop : DEFAULT_SORT_FIELD
  query.sortOrder = order === 'ascending' ? 'asc' : order === 'descending' ? 'desc' : DEFAULT_SORT_ORDER
  query.page = 1
  applyTableData()
}

function openPayDialog() {
  Object.assign(form, { billId: '', amount: 0, method: PAYMENT_METHODS[0] })
  dialogVisible.value = true
}

async function submitPayment() {
  try {
    await formRef.value.validate()
  } catch {
    return
  }

  ElMessageBox.confirm(`确认缴费 ${fmtMoney(form.amount)} 吗？`, '缴费确认', {
    type: 'warning',
    customClass: 'app-confirm-box',
    confirmButtonText: '确定',
    cancelButtonText: '取消',
  })
    .then(async () => {
      payLoading.value = true
      try {
        await api.processPayment({ BillID: Number(form.billId), PaymentAmount: form.amount, PaymentMethod: form.method })
        showSuccess('缴费成功')
        dialogVisible.value = false
        await loadData()
      } finally {
        payLoading.value = false
      }
    })
    .catch(() => {})
}

async function handleExport() {
  if (total.value === 0) {
    showInfo('当前没有可导出的缴费记录')
    return
  }

  const rows = getVisibleRows()

  exportToCsv(
    'payments.csv',
    ['缴费ID', '客户ID', '客户姓名', '账单ID', '缴费金额', '缴费方式', '缴费时间'],
    rows.map((row) => [
      row.PaymentID,
      row.CustomerID,
      row.CustomerName || '',
      row.BillID,
      row.PaymentAmount,
      row.PaymentMethod,
      fmtDate(row.PaymentDate),
    ]),
  )
  showSuccess('缴费记录导出成功')
}

onMounted(loadData)
</script>

<template>
  <div class="page-container">
    <el-card shadow="never" class="table-card">
      <template #header>
        <div class="card-header">
          <span class="card-title">{{ isCustomer ? '我的缴费记录' : '缴费管理' }}</span>
          <div>
            <el-button v-if="!isCustomer" type="primary" @click="openPayDialog"><el-icon><Plus /></el-icon>新建缴费</el-button>
            <el-button type="success" plain @click="handleExport"><el-icon><Download /></el-icon>导出 CSV</el-button>
          </div>
        </div>
      </template>

      <el-table
        :data="tableData"
        v-loading="loading"
        stripe
        highlight-current-row
        :header-cell-style="{ background: '#f5f7fa', color: '#303133', fontWeight: 600 }"
        empty-text="暂无缴费记录"
        @sort-change="handleSortChange"
        style="width: 100%"
      >
        <el-table-column prop="PaymentID" label="缴费ID" width="90" sortable="custom" />
        <el-table-column prop="CustomerID" label="客户ID" width="90" sortable="custom" />
        <el-table-column prop="CustomerName" label="客户姓名" min-width="120" show-overflow-tooltip sortable="custom" />
        <el-table-column prop="BillID" label="账单ID" width="90" sortable="custom" />
        <el-table-column prop="PaymentAmount" label="缴费金额" width="120" align="right" sortable="custom">
          <template #default="{ row }"><span class="amount-primary">{{ fmtMoney(row.PaymentAmount) }}</span></template>
        </el-table-column>
        <el-table-column prop="PaymentMethod" label="缴费方式" width="110" align="center" sortable="custom">
          <template #default="{ row }"><el-tag effect="plain" size="small">{{ row.PaymentMethod || '-' }}</el-tag></template>
        </el-table-column>
        <el-table-column prop="PaymentDate" label="缴费时间" width="170" sortable="custom">
          <template #default="{ row }">{{ fmtDate(row.PaymentDate) }}</template>
        </el-table-column>
      </el-table>

      <div class="pagination-wrapper" style="display: flex; align-items: center; justify-content: flex-end; gap: 16px;">
        <span style="color: #606266; font-size: 14px;">共 {{ total }} 笔缴费</span>
        <el-pagination
          v-model:current-page="query.page"
          v-model:page-size="query.size"
          :total="total"
          :page-sizes="[10, 20, 50, 100]"
          layout="sizes, prev, pager, next, jumper"
          @current-change="onPageChange"
          @size-change="onSizeChange"
        />
      </div>
    </el-card>

    <el-dialog v-model="dialogVisible" title="缴费" width="440px" destroy-on-close>
      <el-form ref="formRef" :model="form" :rules="rules" label-width="90px">
        <el-form-item label="账单ID" prop="billId"><el-input v-model="form.billId" placeholder="请输入账单ID" /></el-form-item>
        <el-form-item label="缴费金额" prop="amount"><el-input-number v-model="form.amount" :min="0.01" :precision="2" :step="10" style="width: 100%" /></el-form-item>
        <el-form-item label="缴费方式" prop="method">
          <el-select v-model="form.method" style="width: 100%">
            <el-option v-for="method in PAYMENT_METHODS" :key="method" :label="method" :value="method" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="payLoading" @click="submitPayment">确认缴费</el-button>
      </template>
    </el-dialog>
  </div>
</template>
