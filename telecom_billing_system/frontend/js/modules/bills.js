// 账单管理 - Vue 3 组件
;(function () {
  const { ref, reactive, computed, onMounted } = Vue

  const BillsView = {
    name: 'BillsView',
    setup() {
      const user = getCurrentUser()
      const isAdmin = user.role_name === '超级管理员'
      const isNormal = user.role_name === '普通用户'

      // 列表状态
      const loading = ref(true)
      const tableData = ref([])
      const total = ref(0)
      const query = reactive({ page: 1, size: 10, customerId: '', billMonth: '', status: '' })

      // 生成账单弹窗
      const genVisible = ref(false)
      const genLoading = ref(false)
      const genFormRef = ref(null)
      const genForm = reactive({ billMonth: '' })
      const genRules = {
        billMonth: [
          { required: true, message: '请输入账单月份', trigger: 'blur' },
          { pattern: /^\d{6}$/, message: '格式须为 YYYYMM（6位数字）', trigger: 'blur' }
        ]
      }

      // 缴费弹窗
      const payVisible = ref(false)
      const payLoading = ref(false)
      const payFormRef = ref(null)
      const payForm = reactive({ billId: null, totalAmount: 0, amount: 0, method: '微信' })
      const payRules = {
        amount: [
          { required: true, message: '请输入缴费金额', trigger: 'blur' },
          { type: 'number', min: 0.01, message: '金额须大于0', trigger: 'blur' }
        ],
        method: [{ required: true, message: '请选择缴费方式', trigger: 'change' }]
      }

      // 加载数据
      async function loadData() {
        loading.value = true
        try {
          const res = await getBills(query.page, query.size)
          tableData.value = res.data || []
          total.value = res.total || 0
        } catch (e) {
          ElementPlus.ElMessage.error('加载失败：' + e.message)
        } finally {
          loading.value = false
        }
      }

      // 前端筛选（在已加载数据上过滤，适配现有后端不支持筛选参数的情况）
      const filteredData = computed(() => {
        let list = tableData.value
        if (query.customerId) {
          list = list.filter(b => String(b.CustomerID) === query.customerId)
        }
        if (query.billMonth) {
          list = list.filter(b => String(b.BillMonth).includes(query.billMonth))
        }
        if (query.status !== '') {
          list = list.filter(b => String(b.PaymentStatus) === query.status)
        }
        return list
      })

      function handleSearch() { query.page = 1; loadData() }

      function handleReset() {
        Object.assign(query, { page: 1, customerId: '', billMonth: '', status: '' })
        loadData()
      }

      function onPageChange(p) { query.page = p; loadData() }
      function onSizeChange(s) { query.size = s; query.page = 1; loadData() }

      // 排序
      function handleSortChange({ prop, order }) {
        if (!prop || !order) return
        const dir = order === 'ascending' ? 1 : -1
        tableData.value.sort((a, b) => {
          const va = a[prop], vb = b[prop]
          if (va == null) return 1
          if (vb == null) return -1
          return va > vb ? dir : va < vb ? -dir : 0
        })
      }

      // 生成账单
      function openGenDialog() {
        genForm.billMonth = getCurrentMonth()
        genVisible.value = true
      }

      async function submitGenerate() {
        try { await genFormRef.value.validate() } catch { return }
        genLoading.value = true
        try {
          await generateBills(genForm.billMonth)
          ElementPlus.ElMessage.success('账单生成成功')
          genVisible.value = false
          loadData()
        } catch (e) {
          ElementPlus.ElMessage.error('生成失败：' + e.message)
        } finally {
          genLoading.value = false
        }
      }

      // 缴费
      function openPayDialog(row) {
        payForm.billId = row.BillID
        payForm.totalAmount = row.TotalAmount
        payForm.amount = row.TotalAmount
        payForm.method = '微信'
        payVisible.value = true
      }

      async function submitPayment() {
        try { await payFormRef.value.validate() } catch { return }

        try {
          await ElementPlus.ElMessageBox.confirm(
            `确认缴费 ${fmtMoney(payForm.amount)}？`, '缴费确认', { type: 'warning' }
          )
        } catch { return }

        payLoading.value = true
        try {
          await processPayment({
            BillID: payForm.billId,
            PaymentAmount: payForm.amount,
            PaymentMethod: payForm.method
          })
          ElementPlus.ElMessage.success('缴费成功')
          payVisible.value = false
          loadData()
        } catch (e) {
          ElementPlus.ElMessage.error('缴费失败：' + e.message)
        } finally {
          payLoading.value = false
        }
      }

      // 导出 Excel
      function handleExport() {
        const cols = [
          { prop: 'BillID', label: '账单ID' },
          { prop: 'CustomerID', label: '客户ID' },
          { prop: 'CustomerName', label: '客户姓名' },
          { prop: 'BillMonth', label: '账单月份' },
          { prop: 'MonthlyFee', label: '月租费', formatter: v => fmtMoney(v) },
          { prop: 'CallFee', label: '通话费', formatter: v => fmtMoney(v) },
          { prop: 'DataFee', label: '流量费', formatter: v => fmtMoney(v) },
          { prop: 'TotalAmount', label: '总金额', formatter: v => fmtMoney(v) },
          { prop: 'PaymentStatus', label: '缴费状态', formatter: v => v === 1 ? '已缴费' : '未缴费' },
          { prop: 'DueDate', label: '到期日期', formatter: v => fmtDate(v) }
        ]
        exportTableToExcel(filteredData.value, cols, '账单列表.xlsx')
        ElementPlus.ElMessage.success('导出成功')
      }

      // 格式化
      function statusType(s) { return s === 1 ? 'success' : 'danger' }
      function statusText(s) { return s === 1 ? '已缴费' : '未缴费' }

      onMounted(loadData)

      return {
        isAdmin, isNormal, loading, tableData, total, query, filteredData,
        genVisible, genLoading, genFormRef, genForm, genRules,
        payVisible, payLoading, payFormRef, payForm, payRules,
        loadData, handleSearch, handleReset, onPageChange, onSizeChange,
        handleSortChange, openGenDialog, submitGenerate,
        openPayDialog, submitPayment, handleExport,
        statusType, statusText, fmtMoney, fmtDate
      }
    },
    template: `
<div class="page-container">
  <!-- 搜索区 -->
  <el-card shadow="never" class="search-card">
    <el-form :inline="true" :model="query">
      <el-form-item label="客户ID">
        <el-input v-model="query.customerId" placeholder="输入客户ID" clearable style="width:140px" />
      </el-form-item>
      <el-form-item label="账单月份">
        <el-input v-model="query.billMonth" placeholder="YYYYMM" clearable style="width:130px" />
      </el-form-item>
      <el-form-item label="缴费状态">
        <el-select v-model="query.status" placeholder="全部" clearable style="width:110px">
          <el-option label="未缴费" value="0" />
          <el-option label="已缴费" value="1" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="handleSearch">
          <el-icon><Search /></el-icon>搜索
        </el-button>
        <el-button @click="handleReset">
          <el-icon><Refresh /></el-icon>重置
        </el-button>
      </el-form-item>
    </el-form>
  </el-card>

  <!-- 表格区 -->
  <el-card shadow="never" class="table-card">
    <template #header>
      <div class="card-header">
        <span class="card-title">{{ isNormal ? '我的账单' : '账单列表' }}</span>
        <div>
          <el-button v-if="isAdmin" type="primary" @click="openGenDialog">
            <el-icon><Plus /></el-icon>生成账单
          </el-button>
          <el-button type="success" plain @click="handleExport">
            <el-icon><Download /></el-icon>导出Excel
          </el-button>
        </div>
      </div>
    </template>

    <el-table
      :data="filteredData"
      v-loading="loading"
      stripe
      highlight-current-row
      :header-cell-style="{ background:'#f5f7fa', color:'#303133', fontWeight:600 }"
      empty-text="暂无账单数据"
      @sort-change="handleSortChange"
      style="width:100%"
    >
      <el-table-column prop="BillID" label="账单ID" width="80" sortable="custom" />
      <el-table-column prop="CustomerID" label="客户ID" width="80" />
      <el-table-column prop="CustomerName" label="客户姓名" min-width="100" show-overflow-tooltip />
      <el-table-column prop="BillMonth" label="账单月份" width="100" sortable="custom" />
      <el-table-column label="月租费" width="95" align="right">
        <template #default="{ row }">{{ fmtMoney(row.MonthlyFee) }}</template>
      </el-table-column>
      <el-table-column label="通话费" width="95" align="right">
        <template #default="{ row }">{{ fmtMoney(row.CallFee) }}</template>
      </el-table-column>
      <el-table-column label="流量费" width="95" align="right">
        <template #default="{ row }">{{ fmtMoney(row.DataFee) }}</template>
      </el-table-column>
      <el-table-column label="总金额" width="105" align="right" sortable="custom" prop="TotalAmount">
        <template #default="{ row }">
          <span class="amount-primary">{{ fmtMoney(row.TotalAmount) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="缴费状态" width="95" align="center">
        <template #default="{ row }">
          <el-tag :type="statusType(row.PaymentStatus)" effect="light" size="small">
            {{ statusText(row.PaymentStatus) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="到期日期" width="110">
        <template #default="{ row }">{{ fmtDate(row.DueDate) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="90" fixed="right" align="center">
        <template #default="{ row }">
          <el-button v-if="row.PaymentStatus===0" type="primary" link size="small" @click="openPayDialog(row)">
            <el-icon><CreditCard /></el-icon>缴费
          </el-button>
          <el-tag v-else type="info" size="small" effect="plain">已缴</el-tag>
        </template>
      </el-table-column>
    </el-table>

    <div class="pagination-wrapper">
      <el-pagination
        v-model:current-page="query.page"
        v-model:page-size="query.size"
        :total="total"
        :page-sizes="[10, 20, 50, 100]"
        layout="total, sizes, prev, pager, next, jumper"
        @current-change="onPageChange"
        @size-change="onSizeChange"
      />
    </div>
  </el-card>

  <!-- 生成账单弹窗 -->
  <el-dialog v-model="genVisible" title="生成月度账单" width="420px" destroy-on-close>
    <el-form ref="genFormRef" :model="genForm" :rules="genRules" label-width="90px">
      <el-form-item label="账单月份" prop="billMonth">
        <el-input v-model="genForm.billMonth" placeholder="例如 202603" maxlength="6" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="genVisible = false">取消</el-button>
      <el-button type="primary" :loading="genLoading" @click="submitGenerate">确认生成</el-button>
    </template>
  </el-dialog>

  <!-- 缴费弹窗 -->
  <el-dialog v-model="payVisible" title="账单缴费" width="440px" destroy-on-close>
    <el-form ref="payFormRef" :model="payForm" :rules="payRules" label-width="90px">
      <el-form-item label="账单ID">
        <el-input :model-value="payForm.billId" disabled />
      </el-form-item>
      <el-form-item label="应缴金额">
        <el-input :model-value="fmtMoney(payForm.totalAmount)" disabled />
      </el-form-item>
      <el-form-item label="缴费金额" prop="amount">
        <el-input-number v-model="payForm.amount" :min="0.01" :precision="2" :step="10" style="width:100%" />
      </el-form-item>
      <el-form-item label="缴费方式" prop="method">
        <el-select v-model="payForm.method" style="width:100%">
          <el-option label="微信" value="微信" />
          <el-option label="支付宝" value="支付宝" />
          <el-option label="现金" value="现金" />
          <el-option label="银行卡" value="银行卡" />
        </el-select>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="payVisible = false">取消</el-button>
      <el-button type="primary" :loading="payLoading" @click="submitPayment">确认缴费</el-button>
    </template>
  </el-dialog>
</div>
    `
  }

  window.ModuleRegistry.bills = BillsView
})()