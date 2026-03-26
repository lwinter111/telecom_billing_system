// 客户管理 - Vue 3 组件
;(function () {
  const { ref, reactive, computed, onMounted } = Vue

  const CustomersView = {
    name: 'CustomersView',
    setup() {
      const user = getCurrentUser()
      const canManage = user.role_name === '超级管理员' || user.role_name === '业务员'

      const loading = ref(true)
      const tableData = ref([])
      const total = ref(0)
      const query = reactive({ page: 1, size: 10, keyword: '', status: '' })

      // 新增 / 编辑弹窗
      const dialogVisible = ref(false)
      const dialogTitle = ref('添加客户')
      const isEdit = ref(false)
      const submitLoading = ref(false)
      const formRef = ref(null)
      const form = reactive({
        CustomerID: null, Name: '', IDCard: '', PhoneNumber: '',
        Address: '', Status: 1, Username: '', Password: ''
      })
      const rules = {
        Name: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
        IDCard: [
          { required: true, message: '请输入身份证号', trigger: 'blur' },
          { pattern: /^\d{17}[\dXx]$/, message: '身份证号须为18位', trigger: 'blur' }
        ],
        PhoneNumber: [
          { required: true, message: '请输入手机号', trigger: 'blur' },
          { pattern: /^1\d{10}$/, message: '请输入正确的11位手机号', trigger: 'blur' }
        ],
        Username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
        Password: [{ min: 6, message: '密码至少6位', trigger: 'blur' }]
      }

      // 办理套餐弹窗
      const pkgDialogVisible = ref(false)
      const pkgLoading = ref(false)
      const pkgList = ref([])
      const assignForm = reactive({ customerId: null, packageId: null })

      function statusText(s) {
        return { 1: '正常', 2: '停机', 0: '欠费', 4: '注销' }[s] || '未知'
      }
      function statusType(s) {
        return { 1: 'success', 2: 'warning', 0: 'danger', 4: 'info' }[s] || 'info'
      }

      async function loadData() {
        loading.value = true
        try {
          const res = await getCustomers(query.page, query.size)
          tableData.value = res.data || []
          total.value = res.total || 0
        } catch (e) {
          ElementPlus.ElMessage.error('加载客户列表失败：' + e.message)
        } finally {
          loading.value = false
        }
      }

      // 前端搜索
      const filteredData = computed(() => {
        let list = tableData.value
        if (query.keyword) {
          const kw = query.keyword.toLowerCase()
          list = list.filter(c =>
            (c.Name || '').toLowerCase().includes(kw) ||
            (c.PhoneNumber || '').includes(kw)
          )
        }
        if (query.status !== '') {
          list = list.filter(c => String(c.Status) === query.status)
        }
        return list
      })

      function handleSearch() { query.page = 1; loadData() }
      function handleReset() {
        Object.assign(query, { page: 1, keyword: '', status: '' })
        loadData()
      }
      function onPageChange(p) { query.page = p; loadData() }
      function onSizeChange(s) { query.size = s; query.page = 1; loadData() }

      // 新增
      function openAddDialog() {
        isEdit.value = false
        dialogTitle.value = '添加客户'
        Object.assign(form, {
          CustomerID: null, Name: '', IDCard: '', PhoneNumber: '',
          Address: '', Status: 1, Username: '', Password: ''
        })
        dialogVisible.value = true
      }

      // 编辑
      async function openEditDialog(row) {
        isEdit.value = true
        dialogTitle.value = '编辑客户'
        try {
          const c = await getCustomer(row.CustomerID)
          Object.assign(form, {
            CustomerID: c.CustomerID,
            Name: c.Name,
            IDCard: c.IDCard,
            PhoneNumber: c.PhoneNumber,
            Address: c.Address || '',
            Status: c.Status,
            Username: c.Username || '',
            Password: ''
          })
          dialogVisible.value = true
        } catch (e) {
          ElementPlus.ElMessage.error('获取客户信息失败：' + e.message)
        }
      }

      async function submitForm() {
        try { await formRef.value.validate() } catch { return }
        submitLoading.value = true
        try {
          if (isEdit.value) {
            const data = {
              Name: form.Name, IDCard: form.IDCard,
              PhoneNumber: form.PhoneNumber, Address: form.Address,
              Status: form.Status
            }
            if (form.Password) data.Password = form.Password
            await updateCustomer(form.CustomerID, data)
            ElementPlus.ElMessage.success('客户更新成功')
          } else {
            await createCustomer({
              Name: form.Name, IDCard: form.IDCard,
              PhoneNumber: form.PhoneNumber, Address: form.Address,
              Username: form.Username, Password: form.Password
            })
            ElementPlus.ElMessage.success('客户添加成功')
          }
          dialogVisible.value = false
          loadData()
        } catch (e) {
          ElementPlus.ElMessage.error((isEdit.value ? '更新' : '添加') + '失败：' + e.message)
        } finally {
          submitLoading.value = false
        }
      }

      // 删除
      async function handleDelete(row) {
        try {
          await ElementPlus.ElMessageBox.confirm(
            `确定要删除客户「${row.Name}」吗？此操作不可恢复。`, '删除确认',
            { type: 'warning', confirmButtonText: '确定删除', cancelButtonText: '取消', confirmButtonClass: 'el-button--danger' }
          )
        } catch { return }

        try {
          await deleteCustomer(row.CustomerID)
          ElementPlus.ElMessage.success('删除成功')
          loadData()
        } catch (e) {
          ElementPlus.ElMessage.error('删除失败：' + e.message)
        }
      }

      // 办理套餐
      async function openAssignPkg(row) {
        assignForm.customerId = row.CustomerID
        assignForm.packageId = null
        pkgLoading.value = true
        pkgDialogVisible.value = true
        try {
          const res = await getPackages(1, 100)
          pkgList.value = res.data || []
        } catch (e) {
          ElementPlus.ElMessage.error('加载套餐列表失败')
        } finally {
          pkgLoading.value = false
        }
      }

      async function submitAssignPkg() {
        if (!assignForm.packageId) {
          ElementPlus.ElMessage.warning('请选择套餐')
          return
        }
        pkgLoading.value = true
        try {
          await assignPackage(assignForm.customerId, assignForm.packageId)
          ElementPlus.ElMessage.success('套餐办理成功')
          pkgDialogVisible.value = false
          loadData()
        } catch (e) {
          ElementPlus.ElMessage.error('办理失败：' + e.message)
        } finally {
          pkgLoading.value = false
        }
      }

      function resetForm() {
        if (isEdit.value) {
          form.Password = ''
        } else {
          formRef.value?.resetFields()
        }
      }

      onMounted(loadData)

      return {
        canManage, loading, tableData, total, query, filteredData,
        dialogVisible, dialogTitle, isEdit, submitLoading, formRef, form, rules,
        pkgDialogVisible, pkgLoading, pkgList, assignForm,
        statusText, statusType,
        loadData, handleSearch, handleReset, onPageChange, onSizeChange,
        openAddDialog, openEditDialog, submitForm, handleDelete,
        openAssignPkg, submitAssignPkg, resetForm, fmtDate
      }
    },
    template: `
<div class="page-container">
  <!-- 搜索区 -->
  <el-card shadow="never" class="search-card">
    <el-form :inline="true" :model="query">
      <el-form-item label="搜索">
        <el-input v-model="query.keyword" placeholder="姓名/手机号" clearable style="width:180px" />
      </el-form-item>
      <el-form-item label="状态">
        <el-select v-model="query.status" placeholder="全部" clearable style="width:110px">
          <el-option label="正常" value="1" />
          <el-option label="停机" value="2" />
          <el-option label="欠费" value="0" />
          <el-option label="注销" value="4" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="handleSearch"><el-icon><Search /></el-icon>搜索</el-button>
        <el-button @click="handleReset"><el-icon><Refresh /></el-icon>重置</el-button>
      </el-form-item>
    </el-form>
  </el-card>

  <!-- 表格区 -->
  <el-card shadow="never" class="table-card">
    <template #header>
      <div class="card-header">
        <span class="card-title">客户列表</span>
        <el-button v-if="canManage" type="primary" @click="openAddDialog">
          <el-icon><Plus /></el-icon>添加客户
        </el-button>
      </div>
    </template>

    <el-table :data="filteredData" v-loading="loading" stripe highlight-current-row
      :header-cell-style="{ background:'#f5f7fa', color:'#303133', fontWeight:600 }"
      empty-text="暂无客户数据" style="width:100%">
      <el-table-column prop="CustomerID" label="ID" width="65" />
      <el-table-column prop="Name" label="姓名" min-width="90" show-overflow-tooltip />
      <el-table-column prop="IDCard" label="身份证号" width="170" show-overflow-tooltip />
      <el-table-column prop="PhoneNumber" label="手机号" width="120" />
      <el-table-column prop="Address" label="地址" min-width="120" show-overflow-tooltip>
        <template #default="{ row }">{{ row.Address || '-' }}</template>
      </el-table-column>
      <el-table-column label="状态" width="80" align="center">
        <template #default="{ row }">
          <el-tag :type="statusType(row.Status)" effect="light" size="small">
            {{ statusText(row.Status) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="当前套餐" width="120" show-overflow-tooltip>
        <template #default="{ row }">{{ row.CurrentPackageName || '未分配' }}</template>
      </el-table-column>
      <el-table-column label="注册日期" width="110">
        <template #default="{ row }">{{ fmtDate(row.RegistrationDate) }}</template>
      </el-table-column>
      <el-table-column v-if="canManage" label="操作" width="220" fixed="right">
        <template #default="{ row }">
          <el-button type="primary" link size="small" @click="openEditDialog(row)">
            <el-icon><Edit /></el-icon>编辑
          </el-button>
          <el-button type="success" link size="small" @click="openAssignPkg(row)">
            <el-icon><Box /></el-icon>套餐
          </el-button>
          <el-button type="danger" link size="small" @click="handleDelete(row)">
            <el-icon><Delete /></el-icon>删除
          </el-button>
        </template>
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

  <!-- 新增/编辑弹窗 -->
  <el-dialog v-model="dialogVisible" :title="dialogTitle" width="520px" destroy-on-close>
    <el-form ref="formRef" :model="form" :rules="rules" label-width="90px">
      <el-form-item label="姓名" prop="Name">
        <el-input v-model="form.Name" placeholder="请输入客户姓名" />
      </el-form-item>
      <el-form-item label="身份证号" prop="IDCard">
        <el-input v-model="form.IDCard" placeholder="18位身份证号" maxlength="18" :disabled="isEdit" />
      </el-form-item>
      <el-form-item label="手机号" prop="PhoneNumber">
        <el-input v-model="form.PhoneNumber" placeholder="11位手机号" maxlength="11" />
      </el-form-item>
      <el-form-item label="地址">
        <el-input v-model="form.Address" type="textarea" :rows="2" placeholder="通讯地址" />
      </el-form-item>
      <el-form-item v-if="isEdit" label="状态">
        <el-select v-model="form.Status" style="width:100%">
          <el-option label="正常" :value="1" />
          <el-option label="停机" :value="2" />
          <el-option label="欠费" :value="0" />
          <el-option label="注销" :value="4" />
        </el-select>
      </el-form-item>
      <el-form-item v-if="!isEdit" label="用户名" prop="Username">
        <el-input v-model="form.Username" placeholder="登录用户名" />
      </el-form-item>
      <el-form-item :label="isEdit ? '新密码' : '密码'" prop="Password">
        <el-input v-model="form.Password" type="password" show-password
          :placeholder="isEdit ? '留空则不修改' : '至少6位'" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="resetForm">重置</el-button>
      <el-button @click="dialogVisible = false">取消</el-button>
      <el-button type="primary" :loading="submitLoading" @click="submitForm">
        {{ isEdit ? '保存修改' : '确认添加' }}
      </el-button>
    </template>
  </el-dialog>

  <!-- 办理套餐弹窗 -->
  <el-dialog v-model="pkgDialogVisible" title="办理套餐" width="420px" destroy-on-close>
    <el-form label-width="80px">
      <el-form-item label="选择套餐">
        <el-select v-model="assignForm.packageId" placeholder="请选择套餐" style="width:100%"
          v-loading="pkgLoading">
          <el-option v-for="p in pkgList" :key="p.PackageID" :value="p.PackageID"
            :label="p.PackageName + ' - ¥' + p.MonthlyFee + '/月'" />
        </el-select>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="pkgDialogVisible = false">取消</el-button>
      <el-button type="primary" :loading="pkgLoading" @click="submitAssignPkg">确认办理</el-button>
    </template>
  </el-dialog>
</div>
    `
  }

  window.ModuleRegistry.customers = CustomersView
})()
