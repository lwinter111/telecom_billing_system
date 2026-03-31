<script setup lang="ts">
import * as echarts from 'echarts/core'
import { PieChart } from 'echarts/charts'
import { LegendComponent, TitleComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import { onMounted, onUnmounted, reactive, ref } from 'vue'
import { CircleCheckFilled, Document, Money, User, WarningFilled } from '@element-plus/icons-vue'
import request from '../../utils/request'

type ReportStats = {
  totalCustomers: number
  totalBills: number
  totalPaid: number
  totalUnpaid: number
  totalRevenue: number
}

type DistributionItem = {
  name: string
  value: number
}

echarts.use([PieChart, TitleComponent, TooltipComponent, LegendComponent, CanvasRenderer])

const loading = ref(true)
const chartRef = ref<HTMLElement | null>(null)
const stats = reactive<ReportStats>({
  totalCustomers: 0,
  totalBills: 0,
  totalPaid: 0,
  totalUnpaid: 0,
  totalRevenue: 0,
})

let chart: { dispose?: () => void; resize?: () => void; setOption?: (option: object) => void } | null = null
let resizeHandler: (() => void) | null = null

const api = {
  getBillStats: () => request.get<ReportStats>('/api/bills/stats'),
  getPackageDistribution: () => request.get<DistributionItem[]>('/api/packages/distribution'),
}

async function loadEcharts() {
  return echarts
}

async function loadStats() {
  loading.value = true
  try {
    const [results, echarts] = await Promise.all([
      Promise.allSettled([api.getBillStats(), api.getPackageDistribution()]),
      loadEcharts(),
    ])
    const [statsResult, distributionResult] = results

    const statsRes = statsResult.status === 'fulfilled' ? statsResult.value : null
    const distributionRes = distributionResult.status === 'fulfilled' ? distributionResult.value : null

    if (statsRes?.data) {
      Object.assign(stats, statsRes.data)
    }

    const distributionData = distributionRes?.data || []

    if (chartRef.value) {
      chart?.dispose?.()
      const chartInstance = echarts.init(chartRef.value)
      chart = chartInstance
      chartInstance.setOption?.({
        title: { text: '套餐用户分布', left: 'center', top: 10, textStyle: { color: '#4E5969', fontSize: 16 } },
        tooltip: { trigger: 'item', formatter: '{b}：{c} 人（{d}%）' },
        legend: { bottom: 10, left: 'center' },
        color: ['#165DFF', '#00B42A', '#FF7D00', '#F53F3F', '#722ED1', '#14C9C9'],
        series: [
          {
            name: '套餐分布',
            type: 'pie',
            radius: ['45%', '70%'],
            itemStyle: { borderRadius: 10, borderColor: '#fff', borderWidth: 2 },
            label: { show: false },
            emphasis: { label: { show: true, fontSize: 20, fontWeight: 'bold' } },
            labelLine: { show: false },
            data: distributionData,
          },
        ],
      })
      resizeHandler = () => chart?.resize?.()
      window.addEventListener('resize', resizeHandler)
    }
  } finally {
    loading.value = false
  }
}

onMounted(loadStats)

onUnmounted(() => {
  if (resizeHandler) {
    window.removeEventListener('resize', resizeHandler)
  }
  chart?.dispose?.()
})
</script>

<template>
  <div class="page-container" v-loading="loading">
    <el-row :gutter="16">
      <el-col :xs="24" :sm="12" :md="8">
        <el-card shadow="hover" style="border-radius: var(--radius-md)">
          <el-statistic title="客户总数" :value="stats.totalCustomers">
            <template #prefix><el-icon style="color: #165DFF"><User /></el-icon></template>
            <template #suffix>人</template>
          </el-statistic>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="12" :md="8">
        <el-card shadow="hover" style="border-radius: var(--radius-md)">
          <el-statistic title="账单总数" :value="stats.totalBills">
            <template #prefix><el-icon style="color: #FF7D00"><Document /></el-icon></template>
            <template #suffix>笔</template>
          </el-statistic>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="12" :md="8">
        <el-card shadow="hover" style="border-radius: var(--radius-md)">
          <el-statistic title="累计收入" :value="stats.totalRevenue" :precision="2">
            <template #prefix><el-icon style="color: #00B42A"><Money /></el-icon></template>
            <template #suffix>元</template>
          </el-statistic>
        </el-card>
      </el-col>
    </el-row>
    <el-row :gutter="16" style="margin-top: 16px">
      <el-col :xs="24" :sm="12">
        <el-card shadow="hover" style="border-radius: var(--radius-md)">
          <el-statistic title="已缴费账单" :value="stats.totalPaid">
            <template #prefix><el-icon style="color: #00B42A"><CircleCheckFilled /></el-icon></template>
            <template #suffix>笔</template>
          </el-statistic>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="12">
        <el-card shadow="hover" style="border-radius: var(--radius-md)">
          <el-statistic title="未缴费账单" :value="stats.totalUnpaid">
            <template #prefix><el-icon style="color: #F53F3F"><WarningFilled /></el-icon></template>
            <template #suffix>笔</template>
          </el-statistic>
        </el-card>
      </el-col>
    </el-row>
    <el-row style="margin-top: 16px">
      <el-col :span="24">
        <el-card shadow="hover" style="border-radius: var(--radius-md)">
          <div ref="chartRef" style="width: 100%; height: 350px"></div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>
