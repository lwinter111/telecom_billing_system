<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { ElMessageBox } from 'element-plus'
import { CreditCard, Download, Plus, Refresh, Search } from '@element-plus/icons-vue'
import { PAYMENT_METHODS, ROLE_ADMIN, ROLE_CUSTOMER } from '../../constants/app'
import { useUserStore } from '../../store/user'
import type { Bill } from '../../types'
import { exportToCsv } from '../../utils/export'
import { showInfo, showSuccess } from '../../utils/feedback'
import request, { extractErrorMessage } from '../../utils/request'
import { compareValues, fetchAllPages, slicePage } from '../../utils/tableData'

const sortableBillFields = ['BillID', 'CustomerID', 'CustomerName', 'BillMonth', 'TotalAmount', 'DueDate'] as const
type SortableBillField = (typeof sortableBillFields)[number]
type SortOrder = 'asc' | 'desc'

const DEFAULT_SORT_FIELD: SortableBillField = 'BillMonth'
const DEFAULT_SORT_ORDER: SortOrder = 'desc'

const userStore = useUserStore()
const isAdmin = userStore.user?.role_id === ROLE_ADMIN
const isCustomer = userStore.user?.role_id === ROLE_CUSTOMER

const loading = ref(true)
const allRows = ref<Bill[]>([])
const tableData = ref<Bill[]>([])
const total = ref(0)
const query = reactive({
  page: 1,
  size: 10,
  customerId: '',
  billMonth: '',
  status: '',
  sortBy: DEFAULT_SORT_FIELD as SortableBillField,
  sortOrder: DEFAULT_SORT_ORDER as SortOrder,
})

const api = {
  getBills: (q: typeof query) =>
    request.get<Bill[]>('/api/bills/', {
      params: {
        page: q.page,
        per_page: q.size,
        customerId: q.customerId,
        billMonth: q.billMonth,
        status: q.status,
        sort_by: q.sortBy,
        sort_order: q.sortOrder,
      },
    }),
  getBillsPage: (page: number, size: number) =>
    request.get<Bill[]>('/api/bills/', {
      params: { page, per_page: size },
    }),
  generateBills: (month: string) => request.post<{ created?: number }>('/api/bills/generate', { BillMonth: month }),
  processPayment: (data: { BillID: number; PaymentAmount: number; PaymentMethod: string }) => request.post('/api/payments/', data),
}

const genVisible = ref(false)
const genLoading = ref(false)
const genFormRef = ref()
const genForm = reactive({ billMonth: '' })
const genFeedback = ref('')
const genFeedbackType = ref<'success' | 'info' | 'error'>('info')
const genRules = {
  billMonth: [
    { required: true, message: '请输入账单月份', trigger: 'blur' },
    { pattern: /^\d{6}$/, message: '格式应为 YYYYMM', trigger: 'blur' },
  ],
}

const payVisible = ref(false)
const payLoading = ref(false)
const payFormRef = ref()
const payForm = reactive({ billId: 0, totalAmount: 0, amount: 0, method: PAYMENT_METHODS[0] })
const payRules = {
  amount: [
    { required: true, message: '请输入缴费金额', trigger: 'blur' },
    { type: 'number', min: 0.01, message: '金额必须大于 0', trigger: 'blur' },
  ],
  method: [{ required: true, message: '请选择缴费方式', trigger: 'change' }],
}

function fmtMoney(value: unknown) {
  return `￥${Number(value || 0).toFixed(2)}`
}

function fmtDate(value: string | null) {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function getCurrentMonth() {
  const now = new Date()
  return `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`
}

function getSortValue(row: Bill, field: SortableBillField) {
  switch (field) {
    case 'BillID':
      return row.BillID
    case 'CustomerID':
      return row.CustomerID
    case 'CustomerName':
      return row.CustomerName || ''
    case 'BillMonth':
      return row.BillMonth
    case 'TotalAmount':
      return Number(row.TotalAmount || 0)
    case 'DueDate':
      return row.DueDate || ''
  }
}

function getFilteredRows() {
  return allRows.value.filter((row) => {
    if (query.customerId && !String(row.CustomerID).includes(query.customerId.trim())) return false
    if (query.billMonth && !String(row.BillMonth || '').includes(query.billMonth.trim())) return false
    if (query.status !== '' && String(row.PaymentStatus) !== query.status) return false
    return true
  })
}

function applyTableData() {
  const direction = query.sortOrder === 'asc' ? 1 : -1
  const sortedRows = [...getFilteredRows()].sort((left, right) => {
    const primary = compareValues(getSortValue(left, query.sortBy), getSortValue(right, query.sortBy))
    if (primary !== 0) return primary * direction
    return compareValues(left.BillID, right.BillID) * direction
  })

  total.value = sortedRows.length

  const totalPages = Math.max(1, Math.ceil(Math.max(total.value, 1) / query.size))
  if (query.page > totalPages) {
    query.page = 1
  }

  tableData.value = slicePage(sortedRows, query.page, query.size)
}

async function loadData() {
  loading.value = true
  try {
    allRows.value = await fetchAllPages((page, size) => api.getBillsPage(page, size))
    applyTableData()
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  query.page = 1
  applyTableData()
}

function handleReset() {
  Object.assign(query, { page: 1, size: 10, customerId: '', billMonth: '', status: '' })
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

function isSortableBillField(value?: string): value is SortableBillField {
  return !!value && sortableBillFields.includes(value as SortableBillField)
}

function handleSortChange({ prop, order }: { prop?: string; order?: 'ascending' | 'descending' | null }) {
  query.sortBy = isSortableBillField(prop) ? prop : DEFAULT_SORT_FIELD
  query.sortOrder = order === 'ascending' ? 'asc' : order === 'descending' ? 'desc' : DEFAULT_SORT_ORDER
  query.page = 1
  applyTableData()
}

function openGenDialog() {
  genForm.billMonth = getCurrentMonth()
  genFeedback.value = ''
  genVisible.value = true
}

async function submitGenerate() {
  try {
    await genFormRef.value.validate()
  } catch {
    return
  }

  genLoading.value = true
  genFeedback.value = ''
  try {
    const res = await api.generateBills(genForm.billMonth)
    const created = Number(res.data?.created || 0)
    if (created > 0) {
      genFeedbackType.value = 'success'
      genFeedback.value = `账单生成成功，本次新增 ${created} 条`
      showSuccess(genFeedback.value)
      genVisible.value = false
    } else {
      genFeedbackType.value = 'info'
      genFeedback.value = '本月账单已存在，或当前没有可生成账单的有效套餐客户'
      showInfo(genFeedback.value)
    }
    await loadData()
  } catch (error) {
    genFeedbackType.value = 'error'
    genFeedback.value = extractErrorMessage(error)
  } finally {
    genLoading.value = false
  }
}

function openPayDialog(row: Bill) {
  payForm.billId = row.BillID
  payForm.totalAmount = Number(row.TotalAmount)
  payForm.amount = Number(row.TotalAmount)
  payForm.method = PAYMENT_METHODS[0]
  payVisible.value = true
}

async function submitPayment() {
  try {
    await payFormRef.value.validate()
  } catch {
    return
  }

  ElMessageBox.confirm(`确认缴费 ${fmtMoney(payForm.amount)} 吗？`, '缴费确认', {
    type: 'warning',
    customClass: 'app-confirm-box',
    confirmButtonText: '确定',
    cancelButtonText: '取消',
  })
    .then(async () => {
      payLoading.value = true
      try {
        await api.processPayment({ BillID: payForm.billId, PaymentAmount: payForm.amount, PaymentMethod: payForm.method })
        showSuccess('缴费成功')
        payVisible.value = false
        await loadData()
      } finally {
        payLoading.value = false
      }
    })
    .catch(() => {})
}

function handleExport() {
  exportToCsv(
    'bills.csv',
    ['账单ID', '客户ID', '客户姓名', '账单月份', '月租费', '通话费', '流量费', '总金额', '缴费状态', '到期日期'],
    tableData.value.map((row) => [
      row.BillID,
      row.CustomerID,
      row.CustomerName || '',
      row.BillMonth,
      row.MonthlyFee,
      row.CallFee,
      row.DataFee,
      row.TotalAmount,
      row.PaymentStatus === 1 ? '已缴费' : '未缴费',
      fmtDate(row.DueDate),
    ]),
  )
  showSuccess('账单导出成功')
}

function statusType(status: number) {
  return status === 1 ? 'success' : 'danger'
}

function statusText(status: number) {
  return status === 1 ? '已缴费' : '未缴费'
}

onMounted(loadData)
</script>

<template>
  <div class="page-container">
    <el-card shadow="never" class="search-card">
      <el-form :inline="true" :model="query">
        <el-form-item label="客户ID">
          <el-input v-model="query.customerId" placeholder="输入客户ID" clearable style="width: 140px" />
        </el-form-item>
        <el-form-item label="账单月份">
          <el-input v-model="query.billMonth" placeholder="YYYYMM" clearable style="width: 130px" />
        </el-form-item>
        <el-form-item label="缴费状态">
          <el-select v-model="query.status" placeholder="全部" clearable style="width: 110px">
            <el-option label="未缴费" value="0" />
            <el-option label="已缴费" value="1" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch"><el-icon><Search /></el-icon>搜索</el-button>
          <el-button @click="handleReset"><el-icon><Refresh /></el-icon>重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card shadow="never" class="table-card" style="margin-top: 16px;">
      <template #header>
        <div class="card-header">
          <span class="card-title">{{ isCustomer ? '我的账单' : '账单列表' }}</span>
          <div>
            <el-button v-if="isAdmin" type="primary" @click="openGenDialog"><el-icon><Plus /></el-icon>生成账单</el-button>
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
        empty-text="暂无账单数据"
        @sort-change="handleSortChange"
        style="width: 100%"
      >
        <el-table-column prop="BillID" label="账单ID" width="80" sortable="custom" />
        <el-table-column prop="CustomerID" sortable="custom" label="客户ID" width="80" />
        <el-table-column prop="CustomerName" sortable="custom" label="客户姓名" min-width="100" show-overflow-tooltip />
        <el-table-column prop="BillMonth" label="账单月份" width="100" sortable="custom" />
        <el-table-column label="月租费" width="95" align="right"><template #default="{ row }">{{ fmtMoney(row.MonthlyFee) }}</template></el-table-column>
        <el-table-column label="通话费" width="95" align="right"><template #default="{ row }">{{ fmtMoney(row.CallFee) }}</template></el-table-column>
        <el-table-column label="流量费" width="95" align="right"><template #default="{ row }">{{ fmtMoney(row.DataFee) }}</template></el-table-column>
        <el-table-column prop="TotalAmount" label="总金额" width="105" align="right" sortable="custom">
          <template #default="{ row }"><span class="amount-primary">{{ fmtMoney(row.TotalAmount) }}</span></template>
        </el-table-column>
        <el-table-column label="缴费状态" width="95" align="center">
          <template #default="{ row }"><el-tag :type="statusType(row.PaymentStatus)" effect="light" size="small">{{ statusText(row.PaymentStatus) }}</el-tag></template>
        </el-table-column>
        <el-table-column label="到期日期" width="110"><template #default="{ row }">{{ fmtDate(row.DueDate) }}</template></el-table-column>
        <el-table-column label="操作" width="90" fixed="right" align="center">
          <template #default="{ row }">
            <el-button v-if="row.PaymentStatus === 0" type="primary" link size="small" @click="openPayDialog(row)"><el-icon><CreditCard /></el-icon>缴费</el-button>
            <el-tag v-else type="info" size="small" effect="plain">已缴</el-tag>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-wrapper" style="display: flex; align-items: center; justify-content: flex-end; gap: 16px;">
        <span style="color: #606266; font-size: 14px;">共 {{ total }} 笔账单</span>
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

    <el-dialog v-model="genVisible" title="生成月度账单" width="420px" destroy-on-close>
      <el-alert v-if="genFeedback" :title="genFeedback" :type="genFeedbackType" show-icon :closable="false" style="margin-bottom: 16px;" />
      <el-form ref="genFormRef" :model="genForm" :rules="genRules" label-width="90px">
        <el-form-item label="账单月份" prop="billMonth"><el-input v-model="genForm.billMonth" placeholder="例如 202606" maxlength="6" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="genVisible = false">取消</el-button>
        <el-button type="primary" :loading="genLoading" @click="submitGenerate">确认生成</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="payVisible" title="账单缴费" width="440px" destroy-on-close>
      <el-form ref="payFormRef" :model="payForm" :rules="payRules" label-width="90px">
        <el-form-item label="账单ID"><el-input :model-value="payForm.billId" disabled /></el-form-item>
        <el-form-item label="应缴金额"><el-input :model-value="fmtMoney(payForm.totalAmount)" disabled /></el-form-item>
        <el-form-item label="缴费金额" prop="amount"><el-input-number v-model="payForm.amount" :min="0.01" :precision="2" :step="10" style="width: 100%" /></el-form-item>
        <el-form-item label="缴费方式" prop="method">
          <el-select v-model="payForm.method" style="width: 100%">
            <el-option v-for="method in PAYMENT_METHODS" :key="method" :label="method" :value="method" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="payVisible = false">取消</el-button>
        <el-button type="primary" :loading="payLoading" @click="submitPayment">确认缴费</el-button>
      </template>
    </el-dialog>
  </div>
</template>
