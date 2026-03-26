// 业务员管理 - Vue 3 组件
;(function () {
  const { ref, reactive, onMounted } = Vue

  window.ModuleRegistry.staff = {
    name: 'StaffView',
    setup() {
      const loading = ref(true)
      const tableData = ref([])
      const total = ref(0)
      const query = reactive({ page: 1, size: 10 })

      const dialogVisible = ref(false)
      const dialogTitle = ref('添加业务员')
      const isEdit = ref(false)
      const submitLoading = ref(false)
      const formRef = ref(null)
      const form = reactive({ UserID: null, Username: '', Password: '', RealName: '', Status: 1 })
      const rules = {
        Username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
        RealName: [{ required: true, message: '请输入真实姓名', trigger: 'blur' }],
        Password: [{ min: 6, message: '密码至少6位', trigger: 'blur' }]
      }

      async function loadData() {
        loading.value = true
        try {
          const res = await getStaff(query.page, query.size)
          tableData.value = res.data || []
          total.value = res.total || 0
        } catch (e) { ElementPlus.ElMessage.error('加载失败：' + e.message) }
        finally { loading.value = false }
      }

      function onPageChange(p) { query.page = p; loadData() }
      function onSizeChange(s) { query.size = s; query.page = 1; loadData() }

      function openAdd() {
        isEdit.value = false; dialogTitle.value = '添加业务员'
        Object.assign(form, { UserID: null, Username: '', Password: '', RealName: '', Status: 1 })
        dialogVisible.value = true
      }

      function openEdit(row) {
        isEdit.value = true; dialogTitle.value = '编辑业务员'
        Object.assign(form, { UserID: row.UserID, Username: row.Username, Password: '', RealName: row.RealName, Status: row.Status })
        dialogVisible.value = true
      }

      async function submitForm() {
        try { await formRef.value.validate() } catch { return }
        submitLoading.value = true
        try {
          if (isEdit.value) {
            const data = { Username: form.Username, RealName: form.RealName, Status: form.Status }
            if (form.Password) data.Password = form.Password
            await updateStaff(form.UserID, data)
            ElementPlus.ElMessage.success('更新成功')
          } else {
            await createStaff({ Username: form.Username, Password: form.Password, RealName: form.RealName })
            ElementPlus.ElMessage.success('添加成功')
          }
          dialogVisible.value = false; loadData()
        } catch (e) { ElementPlus.ElMessage.error('操作失败：' + e.message) }
        finally { submitLoading.value = false }
      }

      async function handleDelete(row) {
        try { await ElementPlus.ElMessageBox.confirm(`确定删除业务员「${row.RealName}」？`, '提示', { type: 'warning' }) } catch { return }
        try { await deleteStaff(row.UserID); ElementPlus.ElMessage.success('删除成功'); loadData() } catch (e) { ElementPlus.ElMessage.error('删除失败：' + e.message) }
      }

      function statusText(s) { return s === 1 ? '启用' : '禁用' }
      function statusType(s) { return s === 1 ? 'success' : 'info' }

      onMounted(loadData)

      return { loading, tableData, total, query, dialogVisible, dialogTitle, isEdit, submitLoading, formRef, form, rules, loadData, onPageChange, onSizeChange, openAdd, openEdit, submitForm, handleDelete, statusText, statusType, fmtDate }
    },
    template: `
<div class="page-container">
  <el-card shadow="never" class="table-card">
    <template #header>
      <div class="card-header">
        <span class="card-title">业务员列表</span>
        <el-button type="primary" @click="openAdd"><el-icon><Plus /></el-icon>添加业务员</el-button>
      </div>
    </template>
    <el-table :data="tableData" v-loading="loading" stripe highlight-current-row :header-cell-style="{background:'#f5f7fa',color:'#303133',fontWeight:600}" empty-text="暂无数据" style="width:100%">
      <el-table-column prop="UserID" label="ID" width="65" />
      <el-table-column prop="Username" label="用户名" width="120" />
      <el-table-column prop="RealName" label="真实姓名" min-width="100" />
      <el-table-column label="状态" width="80" align="center">
        <template #default="{row}"><el-tag :type="statusType(row.Status)" size="small" effect="light">{{ statusText(row.Status) }}</el-tag></template>
      </el-table-column>
      <el-table-column label="创建日期" width="110"><template #default="{row}">{{ fmtDate(row.CreateDate) }}</template></el-table-column>
      <el-table-column label="操作" width="150" fixed="right">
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
  <el-dialog v-model="dialogVisible" :title="dialogTitle" width="440px" destroy-on-close>
    <el-form ref="formRef" :model="form" :rules="rules" label-width="80px">
      <el-form-item label="用户名" prop="Username"><el-input v-model="form.Username" /></el-form-item>
      <el-form-item label="真实姓名" prop="RealName"><el-input v-model="form.RealName" /></el-form-item>
      <el-form-item :label="isEdit?'新密码':'密码'" prop="Password"><el-input v-model="form.Password" type="password" show-password :placeholder="isEdit?'留空不修改':'至少6位'" /></el-form-item>
      <el-form-item v-if="isEdit" label="状态">
        <el-select v-model="form.Status" style="width:100%"><el-option label="启用" :value="1" /><el-option label="禁用" :value="0" /></el-select>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="dialogVisible=false">取消</el-button>
      <el-button type="primary" :loading="submitLoading" @click="submitForm">{{ isEdit?'保存':'添加' }}</el-button>
    </template>
  </el-dialog>
</div>`
  }
})()
