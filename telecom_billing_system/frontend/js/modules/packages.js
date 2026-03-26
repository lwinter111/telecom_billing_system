// 套餐管理 - Vue 3 组件
;(function () {
  const { ref, reactive, onMounted } = Vue

  window.ModuleRegistry.packages = {
    name: 'PackagesView',
    setup() {
      const user = getCurrentUser()
      const canManage = user.role_name === '超级管理员'

      const loading = ref(true)
      const tableData = ref([])
      const total = ref(0)
      const query = reactive({ page: 1, size: 10 })

      const dialogVisible = ref(false)
      const dialogTitle = ref('添加套餐')
      const isEdit = ref(false)
      const submitLoading = ref(false)
      const formRef = ref(null)
      const form = reactive({
        PackageID: null, PackageName: '', MonthlyFee: 0,
        CallMinutes: 0, DataGB: 0, SMSCount: 0, Description: ''
      })
      const rules = {
        PackageName: [{ required: true, message: '请输入套餐名称', trigger: 'blur' }],
        MonthlyFee: [{ required: true, type: 'number', min: 0, message: '请输入月租费', trigger: 'blur' }]
      }

      async function loadData() {
        loading.value = true
        try {
          const res = await getPackages(query.page, query.size)
          tableData.value = res.data || []
          total.value = res.total || 0
        } catch (e) {
          ElementPlus.ElMessage.error('加载套餐失败：' + e.message)
        } finally { loading.value = false }
      }

      function onPageChange(p) { query.page = p; loadData() }
      function onSizeChange(s) { query.size = s; query.page = 1; loadData() }

      function openAdd() {
        isEdit.value = false; dialogTitle.value = '添加套餐'
        Object.assign(form, { PackageID: null, PackageName: '', MonthlyFee: 0, CallMinutes: 0, DataGB: 0, SMSCount: 0, Description: '' })
        dialogVisible.value = true
      }

      function openEdit(row) {
        isEdit.value = true; dialogTitle.value = '编辑套餐'
        Object.assign(form, row)
        dialogVisible.value = true
      }

      async function submitForm() {
        try { await formRef.value.validate() } catch { return }
        submitLoading.value = true
        try {
          const data = { PackageName: form.PackageName, MonthlyFee: form.MonthlyFee, CallMinutes: form.CallMinutes, DataGB: form.DataGB, SMSCount: form.SMSCount, Description: form.Description }
          if (isEdit.value) {
            await updatePackage(form.PackageID, data)
            ElementPlus.ElMessage.success('更新成功')
          } else {
            await createPackage(data)
            ElementPlus.ElMessage.success('添加成功')
          }
          dialogVisible.value = false; loadData()
        } catch (e) {
          ElementPlus.ElMessage.error('操作失败：' + e.message)
        } finally { submitLoading.value = false }
      }

      async function handleDelete(row) {
        try { await ElementPlus.ElMessageBox.confirm(`确定删除套餐「${row.PackageName}」？`, '提示', { type: 'warning' }) } catch { return }
        try { await deletePackage(row.PackageID); ElementPlus.ElMessage.success('删除成功'); loadData() } catch (e) { ElementPlus.ElMessage.error('删除失败：' + e.message) }
      }

      onMounted(loadData)

      return { canManage, loading, tableData, total, query, dialogVisible, dialogTitle, isEdit, submitLoading, formRef, form, rules, loadData, onPageChange, onSizeChange, openAdd, openEdit, submitForm, handleDelete, fmtMoney }
    },
    template: `
<div class="page-container">
  <el-card shadow="never" class="table-card">
    <template #header>
      <div class="card-header">
        <span class="card-title">套餐列表</span>
        <el-button v-if="canManage" type="primary" @click="openAdd"><el-icon><Plus /></el-icon>添加套餐</el-button>
      </div>
    </template>
    <el-table :data="tableData" v-loading="loading" stripe highlight-current-row :header-cell-style="{background:'#f5f7fa',color:'#303133',fontWeight:600}" empty-text="暂无套餐" style="width:100%">
      <el-table-column prop="PackageID" label="ID" width="65" />
      <el-table-column prop="PackageName" label="套餐名称" min-width="120" />
      <el-table-column label="月租费" width="100" align="right"><template #default="{row}"><span class="amount-primary">{{ fmtMoney(row.MonthlyFee) }}</span></template></el-table-column>
      <el-table-column prop="CallMinutes" label="通话(分钟)" width="100" align="center" />
      <el-table-column prop="DataGB" label="流量(GB)" width="95" align="center" />
      <el-table-column prop="SMSCount" label="短信(条)" width="90" align="center" />
      <el-table-column prop="Description" label="描述" min-width="140" show-overflow-tooltip />
      <el-table-column v-if="canManage" label="操作" width="150" fixed="right">
        <template #default="{row}">
          <el-button type="primary" link size="small" @click="openEdit(row)"><el-icon><Edit /></el-icon>编辑</el-button>
          <el-button type="danger" link size="small" @click="handleDelete(row)"><el-icon><Delete /></el-icon>删除</el-button>
        </template>
      </el-table-column>
    </el-table>
    <div class="pagination-wrapper">
      <el-pagination v-model:current-page="query.page" v-model:page-size="query.size" :total="total" :page-sizes="[10,20,50]" layout="total,sizes,prev,pager,next,jumper" @current-change="onPageChange" @size-change="onSizeChange" />
    </div>
  </el-card>
  <el-dialog v-model="dialogVisible" :title="dialogTitle" width="480px" destroy-on-close>
    <el-form ref="formRef" :model="form" :rules="rules" label-width="90px">
      <el-form-item label="套餐名称" prop="PackageName"><el-input v-model="form.PackageName" /></el-form-item>
      <el-form-item label="月租费" prop="MonthlyFee"><el-input-number v-model="form.MonthlyFee" :min="0" :precision="2" style="width:100%" /></el-form-item>
      <el-form-item label="通话分钟"><el-input-number v-model="form.CallMinutes" :min="0" style="width:100%" /></el-form-item>
      <el-form-item label="流量(GB)"><el-input-number v-model="form.DataGB" :min="0" :precision="1" style="width:100%" /></el-form-item>
      <el-form-item label="短信条数"><el-input-number v-model="form.SMSCount" :min="0" style="width:100%" /></el-form-item>
      <el-form-item label="描述"><el-input v-model="form.Description" type="textarea" :rows="2" /></el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="dialogVisible=false">取消</el-button>
      <el-button type="primary" :loading="submitLoading" @click="submitForm">{{ isEdit ? '保存' : '添加' }}</el-button>
    </template>
  </el-dialog>
</div>`
  }
})()