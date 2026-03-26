// 缴费管理 - Vue 3 组件
;(function () {
  const { ref, reactive, onMounted } = Vue

  const PaymentsView = {
    name: 'PaymentsView',
    setup() {
      const user = getCurrentUser()
      const isNormal = user.role_name === '普通用户'

      const loading = ref(true)
      const tableData = ref([])
      const total = ref(0)
      const query = reactive({ page: 1, size: 10 })

      // 缴费弹窗
      const dialogVisible = ref(false)
      const payLoading = ref(false)
      const formRef = ref(null)
      const form = reactive({ billId: '', totalAmount: 0, amount: 0, method: '微信' })
      const rules = {
        billId: [{ required: true, message: '请输入账单ID', trigger: 'blur' }],
        amount: [
          { required: true, message: '请输入缴费金额', trigger: 'blur' },
          { type: 'number', min: 0.01, message: '金额须大于0', trigger: 'blur' }
        ],
        method: [{ required: true, message: '请选择缴费方式', trigger: 'change' }]
      }

      async function loadData() {
        loading.value = true
        try {
          const res = await getAllPayments(query.page, query.size)
          tableData.value = res.data || []
          total.value = res.total || 0
        } catch (e) {
          ElementPlus.ElMessage.error('加载缴费记录失败：' + e.message)
        } finally {
          loading.value = false
        }
      }

      function onPageChange(p) { query.page = p; loadData() }
      function onSizeChange(s) { query.size = s; query.page = 1; loadData() }

      function openPayDialog() {
        Object.assign(form, { billId: '', totalAmount: 0, amount: 0, method: '微信' })
        dialogVisible.value = true
      }

      // 从外部（账单页）传入缴费信息
      function setPaymentInfo(billId, amount) {
        form.billId = billId
        form.totalAmount = amount
        form.amount = amount
        form.method = '微信'
        dialogVisible.value = true
      }
      // 暴露到全局供跨模块调用
      window._paymentBridge = { setPaymentInfo }

      async function submitPayment() {
        try { await formRef.value.validate() } catch { return }

        try {
          await ElementPlus.ElMessageBox.confirm(
            `确认缴费 ${fmtMoney(form.amount)}？`, '缴费确认',
            { type: 'warning', confirmButtonText: '确定', cancelButtonText: '取消' }
          )
        } catch { return }

        payLoading.value = true
        try {
          await processPayment({
            BillID: parseInt(form.billId),
            PaymentAmount: form.amount,
            PaymentMethod: form.method
          })
          ElementPlus.ElMessage.success('缴费成功')
          dialogVisible.value = false
          loadData()
        } catch (e) {
          ElementPlus.ElMessage.error('缴费失败：' + e.message)
        } finally {
          payLoading.value = false
        }
      }

      function handleExport() {
        const cols = [
          { prop: 'PaymentID', label: '缴费ID' },
          { prop: 'CustomerID', label: '客户ID' },
          { prop: 'CustomerName', label: '客户姓名' },
          { prop: 'BillID', label: '账单ID' },
          { prop: 'PaymentAmount', label: '缴费金额', formatter: v => fmtMoney(v) },
          { prop: 'PaymentMethod', label: '缴费方式' },
          { prop: 'PaymentDate', label: '缴费时间', formatter: v => fmtDate(v) }
        ]
        exportTableToExcel(tableData.value, cols, '缴费记录.xlsx')
        ElementPlus.ElMessage.success('导出成功')
      }

      onMounted(loadData)

      return {
        isNormal, loading, tableData, total, query,
        dialogVisible, payLoading, formRef, form, rules,
        loadData, onPageChange, onSizeChange,
        openPayDialog, submitPayment, handleExport,
        fmtMoney, fmtDate
      }
    },
    template: `
<div class="page-container">
  <el-card shadow="never" class="table-card">
    <template #header>
      <div class="card-header">
        <span class="card-title">{{ isNormal ? '我的缴费记录' : '缴费管理' }}</span>
        <div>
          <el-button v-if="!isNormal" type="primary" @click="openPayDialog">
            <el-icon><Plus /></el-icon>新建缴费
          </el-button>
          <el-button type="success" plain @click="handleExport">
            <el-icon><Download /></el-icon>导出
          </el-button>
        </div>
      </div>
    </template>

    <el-table :data="tableData" v-loading="loading" stripe highlight-current-row
      :header-cell-style="{ background:'#f5f7fa', color:'#303133', fontWeight:600 }"
      empty-text="暂无缴费记录" style="width:100%">
      <el-table-column prop="PaymentID" label="缴费ID" width="80" />
      <el-table-column prop="CustomerID" label="客户ID" width="80" />
      <el-table-column prop="CustomerName" label="客户姓名" min-width="100" show-overflow-tooltip />
      <el-table-column prop="BillID" label="账单ID" width="80" />
      <el-table-column label="缴费金额" width="110" align="right">
        <template #default="{ row }">
          <span class="amount-primary">{{ fmtMoney(row.PaymentAmount) }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="PaymentMethod" label="缴费方式" width="100" align="center">
        <template #default="{ row }">
          <el-tag effect="plain" size="small">{{ row.PaymentMethod || '-' }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="缴费时间" width="120">
        <template #default="{ row }">{{ fmtDate(row.PaymentDate) }}</template>
      </el-table-column>
    </el-table>

    <div class="pagination-wrapper">
      <el-pagination
        v-model:current-page="query.page"
        v-model:page-size="query.size"
        :total="total"
        :page-sizes="[10, 20, 50]"
        layout="total, sizes, prev, pager, next, jumper"
        @current-change="onPageChange"
        @size-change="onSizeChange"
      />
    </div>
  </el-card>

  <!-- 缴费弹窗 -->
  <el-dialog v-model="dialogVisible" title="缴费" width="440px" destroy-on-close>
    <el-form ref="formRef" :model="form" :rules="rules" label-width="90px">
      <el-form-item label="账单ID" prop="billId">
        <el-input v-model="form.billId" placeholder="请输入要缴费的账单ID" />
      </el-form-item>
      <el-form-item label="缴费金额" prop="amount">
        <el-input-number v-model="form.amount" :min="0.01" :precision="2" :step="10" style="width:100%" />
      </el-form-item>
      <el-form-item label="缴费方式" prop="method">
        <el-select v-model="form.method" style="width:100%">
          <el-option label="微信" value="微信" />
          <el-option label="支付宝" value="支付宝" />
          <el-option label="现金" value="现金" />
          <el-option label="银行卡" value="银行卡" />
        </el-select>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="dialogVisible = false">取消</el-button>
      <el-button type="primary" :loading="payLoading" @click="submitPayment">确认缴费</el-button>
    </template>
  </el-dialog>
</div>
    `
  }

  window.ModuleRegistry.payments = PaymentsView
})()