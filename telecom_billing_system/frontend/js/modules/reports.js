// 统计报表 - Vue 3 组件
;(function () {
  const { ref, reactive, onMounted } = Vue

  window.ModuleRegistry.reports = {
    name: 'ReportsView',
    setup() {
      const loading = ref(true)
      const stats = reactive({ totalCustomers: 0, totalBills: 0, totalPaid: 0, totalUnpaid: 0, totalRevenue: 0 })

      async function loadStats() {
        loading.value = true
        try {
          // 汇总客户数
          const custRes = await getCustomers(1, 1)
          stats.totalCustomers = custRes.total || 0

          // 汇总账单
          const billRes = await getBills(1, 10000)
          const bills = billRes.data || []
          stats.totalBills = billRes.total || 0
          stats.totalPaid = bills.filter(b => b.PaymentStatus === 1).length
          stats.totalUnpaid = bills.filter(b => b.PaymentStatus === 0).length
          stats.totalRevenue = bills.reduce((s, b) => s + (b.PaymentStatus === 1 ? Number(b.TotalAmount || 0) : 0), 0)
        } catch (e) {
          ElementPlus.ElMessage.error('加载统计数据失败：' + e.message)
        } finally { loading.value = false }
      }

      onMounted(loadStats)

      return { loading, stats, fmtMoney }
    },
    template: `
<div class="page-container" v-loading="loading">
  <el-row :gutter="16">
    <el-col :xs="24" :sm="12" :md="8">
      <el-card shadow="hover" style="border-radius:var(--radius-md)">
        <el-statistic title="客户总数" :value="stats.totalCustomers">
          <template #prefix><el-icon style="color:#165DFF"><User /></el-icon></template>
          <template #suffix>人</template>
        </el-statistic>
      </el-card>
    </el-col>
    <el-col :xs="24" :sm="12" :md="8">
      <el-card shadow="hover" style="border-radius:var(--radius-md)">
        <el-statistic title="账单总数" :value="stats.totalBills">
          <template #prefix><el-icon style="color:#FF7D00"><Document /></el-icon></template>
          <template #suffix>笔</template>
        </el-statistic>
      </el-card>
    </el-col>
    <el-col :xs="24" :sm="12" :md="8">
      <el-card shadow="hover" style="border-radius:var(--radius-md)">
        <el-statistic title="累计收入" :value="stats.totalRevenue" :precision="2">
          <template #prefix><el-icon style="color:#00B42A"><Money /></el-icon></template>
          <template #suffix>元</template>
        </el-statistic>
      </el-card>
    </el-col>
  </el-row>
  <el-row :gutter="16" style="margin-top:16px">
    <el-col :xs="24" :sm="12">
      <el-card shadow="hover" style="border-radius:var(--radius-md)">
        <el-statistic title="已缴费账单" :value="stats.totalPaid">
          <template #prefix><el-icon style="color:#00B42A"><CircleCheckFilled /></el-icon></template>
          <template #suffix>笔</template>
        </el-statistic>
      </el-card>
    </el-col>
    <el-col :xs="24" :sm="12">
      <el-card shadow="hover" style="border-radius:var(--radius-md)">
        <el-statistic title="未缴费账单" :value="stats.totalUnpaid">
          <template #prefix><el-icon style="color:#F53F3F"><WarningFilled /></el-icon></template>
          <template #suffix>笔</template>
        </el-statistic>
      </el-card>
    </el-col>
  </el-row>
</div>`
  }
})()
