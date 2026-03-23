const CustomersModule = {
    currentPage: 1,
    perPage: 10,
    totalPages: 1,

    init() {
        this.render();
        this.bindEvents();
    },

    render() {
        const contentArea = document.getElementById('contentArea');
        const pageTitle = document.getElementById('pageTitle');
        pageTitle.textContent = '客户管理';
        
        const user = getCurrentUser();
        const canManageCustomers = user && (user.role_name === '超级管理员' || user.role_name === '业务员');
        
        contentArea.innerHTML = `
            <div class="card mt-3">
                <div class="card-header d-flex justify-content-between align-items-center">
                    <h3 class="mb-0">客户列表</h3>
                    ${canManageCustomers ? `
                    <button class="btn btn-primary" onclick="CustomersModule.showAddModal()">
                        <i class="bi bi-plus"></i> 添加客户
                    </button>
                    ` : ''}
                </div>
                <div class="card-body">
                    <div class="row mb-3">
                        <div class="col-md-6">
                            <input type="text" class="form-control" id="searchInput" placeholder="搜索客户姓名或手机号">
                        </div>
                        <div class="col-md-3">
                            <select class="form-select" id="statusFilter">
                                <option value="">全部状态</option>
                                <option value="1">正常</option>
                                <option value="2">停机</option>
                                <option value="3">欠费</option>
                                <option value="4">注销</option>
                            </select>
                        </div>
                        <div class="col-md-3">
                            <button class="btn btn-primary w-100" onclick="CustomersModule.search()">搜索</button>
                        </div>
                    </div>

                    <div class="table-responsive">
                        <table class="table table-striped table-hover">
                            <thead>
                                <tr>
                                    <th>客户ID</th>
                                    <th>姓名</th>
                                    <th>身份证号</th>
                                    <th>手机号</th>
                                    <th>地址</th>
                                    <th>状态</th>
                                    <th>当前套餐</th>
                                    <th>注册日期</th>
                                    <th>操作</th>
                                </tr>
                            </thead>
                            <tbody id="customerTableBody">
                            </tbody>
                        </table>
                    </div>

                    <div class="d-flex justify-content-between align-items-center mt-3">
                        <div class="d-flex align-items-center">
                            <span>每页显示</span>
                            <select class="form-select form-select-sm mx-2" id="perPageSelect" style="width: auto;">
                                <option value="5">5</option>
                                <option value="10" selected>10</option>
                                <option value="20">20</option>
                                <option value="50">50</option>
                            </select>
                            <span>条</span>
                        </div>
                        <nav>
                            <ul class="pagination">
                                <li class="page-item" id="prevPageBtn">
                                    <a class="page-link" href="#" onclick="CustomersModule.goToPage(${this.currentPage - 1})">
                                        <span aria-hidden="true">&laquo;</span>
                                    </a>
                                </li>
                                <li class="page-item" id="nextPageBtn">
                                    <a class="page-link" href="#" onclick="CustomersModule.goToPage(${this.currentPage + 1})">
                                        <span aria-hidden="true">&raquo;</span>
                                    </a>
                                </li>
                            </ul>
                        </nav>
                        <span id="pageInfo">第 1 页，共 1 页</span>
                    </div>
                </div>
            </div>

            <div class="modal fade" id="addCustomerModal" tabindex="-1">
                <div class="modal-dialog">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">添加客户</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <form id="addCustomerForm">
                                <div class="mb-3">
                                    <label class="form-label">姓名</label>
                                    <input type="text" class="form-control" id="name" name="name" required>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">身份证号</label>
                                    <input type="text" class="form-control" id="idCard" name="idCard" required maxlength="18">
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">手机号</label>
                                    <input type="tel" class="form-control" id="phoneNumber" name="phoneNumber" required maxlength="11">
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">地址</label>
                                    <textarea class="form-control" id="address" name="address" rows="3"></textarea>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">用户名</label>
                                    <input type="text" class="form-control" id="username" name="username" required>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">密码</label>
                                    <input type="password" class="form-control" id="password" name="password" required minlength="6">
                                </div>
                            </form>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">取消</button>
                            <button type="button" class="btn btn-primary" onclick="CustomersModule.save()">保存</button>
                        </div>
                    </div>
                </div>
            </div>

            <div class="modal fade" id="editCustomerModal" tabindex="-1">
                <div class="modal-dialog">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">编辑客户</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <form id="editCustomerForm">
                                <input type="hidden" id="editCustomerId" name="customerId">
                                <div class="mb-3">
                                    <label class="form-label">姓名</label>
                                    <input type="text" class="form-control" id="editName" name="name" required>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">身份证号</label>
                                    <input type="text" class="form-control" id="editIdCard" name="idCard" required maxlength="18" readonly>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">手机号</label>
                                    <input type="tel" class="form-control" id="editPhoneNumber" name="phoneNumber" required maxlength="11">
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">地址</label>
                                    <textarea class="form-control" id="editAddress" name="address" rows="3"></textarea>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">状态</label>
                                    <select class="form-select" id="editStatus" name="status" required>
                                        <option value="1">正常</option>
                                        <option value="2">停机</option>
                                        <option value="3">欠费</option>
                                        <option value="4">注销</option>
                                    </select>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">用户名</label>
                                    <input type="text" class="form-control" id="editUsername" name="username" readonly>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">密码（留空不修改）</label>
                                    <input type="password" class="form-control" id="editPassword" name="password" minlength="6">
                                </div>
                            </form>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">取消</button>
                            <button type="button" class="btn btn-primary" onclick="CustomersModule.update()">保存修改</button>
                        </div>
                    </div>
                </div>
            </div>

            <div class="modal fade" id="assignPackageModal" tabindex="-1">
                <div class="modal-dialog">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">为客户办理套餐</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <form id="assignPackageForm">
                                <input type="hidden" id="assignCustomerId" name="customerId">
                                <div class="mb-3">
                                    <label class="form-label">选择套餐</label>
                                    <select class="form-select" id="packageSelect" name="packageId" required>
                                    </select>
                                </div>
                            </form>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">取消</button>
                            <button type="button" class="btn btn-primary" onclick="CustomersModule.assignPackage()">办理套餐</button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        this.loadData();
    },

    bindEvents() {
        document.getElementById('perPageSelect').addEventListener('change', (e) => {
            this.perPage = parseInt(e.target.value);
            this.currentPage = 1;
            this.loadData();
        });
    },

    async loadData() {
        try {
            showLoading();
            const response = await getCustomers(this.currentPage, this.perPage);
            const customers = response.data;
            this.totalPages = response.total_pages;
            
            const customersWithPackages = customers.map(customer => ({
                ...customer,
                currentPackage: customer.CurrentPackageID ? {
                    PackageID: customer.CurrentPackageID,
                    PackageName: customer.CurrentPackageName,
                    MonthlyFee: customer.CurrentPackageFee
                } : null
            }));
            
            this.renderTable(customersWithPackages);
            this.updatePagination();
        } catch (error) {
            showMessage('message', `加载客户列表失败: ${error.message}`, 'danger');
        } finally {
            hideLoading();
        }
    },

    renderTable(customers) {
        const tbody = document.getElementById('customerTableBody');
        tbody.innerHTML = '';
        const fragment = document.createDocumentFragment();

        const user = getCurrentUser();
        const canManageCustomers = user && (user.role_name === '超级管理员' || user.role_name === '业务员');

        const customersArray = Array.isArray(customers) ? customers : [];

        customersArray.forEach(customer => {
            const statusText = this.getStatusText(customer.Status);
            const statusClass = this.getStatusClass(customer.Status);
            const packageName = customer.currentPackage ? customer.currentPackage.PackageName : '未分配';

            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${customer.CustomerID}</td>
                <td>${customer.Name}</td>
                <td>${customer.IDCard}</td>
                <td>${customer.PhoneNumber}</td>
                <td>${customer.Address || '-'}</td>
                <td><span class="badge bg-${statusClass}">${statusText}</span></td>
                <td>${packageName}</td>
                <td>${formatDate(customer.RegistrationDate)}</td>
                <td>
                    ${canManageCustomers ? `
                    <button class="btn btn-sm btn-primary" onclick="CustomersModule.edit(${customer.CustomerID})">
                        <i class="bi bi-pencil"></i> 编辑
                    </button>
                    <button class="btn btn-sm btn-success" onclick="CustomersModule.showAssignPackageModal(${customer.CustomerID})">
                        <i class="bi bi-box"></i> 办理套餐
                    </button>
                    <button class="btn btn-sm btn-danger" onclick="CustomersModule.deleteConfirm(${customer.CustomerID})">
                        <i class="bi bi-trash"></i> 删除
                    </button>
                    ` : '-'}
                </td>
            `;
            fragment.appendChild(row);
        });

        tbody.appendChild(fragment);
    },

    getStatusText(status) {
        const statusMap = { 1: '正常', 2: '停机', 3: '欠费', 4: '注销' };
        return statusMap[status] || '未知';
    },

    getStatusClass(status) {
        const classMap = { 1: 'success', 2: 'warning', 3: 'danger', 4: 'secondary' };
        return classMap[status] || 'secondary';
    },

    updatePagination() {
        document.getElementById('pageInfo').textContent = `第 ${this.currentPage} 页，共 ${this.totalPages} 页`;
        document.getElementById('prevPageBtn').classList.toggle('disabled', this.currentPage === 1);
        document.getElementById('nextPageBtn').classList.toggle('disabled', this.currentPage === this.totalPages);
        document.getElementById('perPageSelect').value = this.perPage;
    },

    goToPage(page) {
        if (page >= 1 && page <= this.totalPages) {
            this.currentPage = page;
            this.loadData();
        }
    },

    showAddModal() {
        const modal = new bootstrap.Modal(document.getElementById('addCustomerModal'));
        modal.show();
    },

    async save() {
        const form = document.getElementById('addCustomerForm');
        const formData = new FormData(form);
        
        const customerData = {
            Name: formData.get('name'),
            IDCard: formData.get('idCard'),
            PhoneNumber: formData.get('phoneNumber'),
            Address: formData.get('address'),
            Username: formData.get('username'),
            Password: formData.get('password')
        };

        try {
            await createCustomer(customerData);
            showMessage('message', '客户添加成功', 'success');
            this.loadData();
            const modal = bootstrap.Modal.getInstance(document.getElementById('addCustomerModal'));
            modal.hide();
            form.reset();
        } catch (error) {
            showMessage('message', `添加客户失败: ${error.message}`, 'danger');
        }
    },

    async edit(id) {
        try {
            const customer = await getCustomer(id);
            
            document.getElementById('editCustomerId').value = customer.CustomerID;
            document.getElementById('editName').value = customer.Name;
            document.getElementById('editIdCard').value = customer.IDCard;
            document.getElementById('editPhoneNumber').value = customer.PhoneNumber;
            document.getElementById('editAddress').value = customer.Address;
            document.getElementById('editStatus').value = customer.Status;
            document.getElementById('editUsername').value = customer.Username || '';
            document.getElementById('editPassword').value = '';
            
            const modal = new bootstrap.Modal(document.getElementById('editCustomerModal'));
            modal.show();
        } catch (error) {
            showMessage('message', `获取客户信息失败: ${error.message}`, 'danger');
        }
    },

    async update() {
        const form = document.getElementById('editCustomerForm');
        const formData = new FormData(form);
        const customerId = parseInt(formData.get('customerId'));
        
        const customerData = {
            Name: formData.get('name'),
            IDCard: formData.get('idCard'),
            PhoneNumber: formData.get('phoneNumber'),
            Address: formData.get('address'),
            Status: parseInt(formData.get('status'))
        };

        const password = formData.get('password');
        if (password) {
            customerData.Password = password;
        }

        try {
            await updateCustomer(customerId, customerData);
            showMessage('message', '客户更新成功', 'success');
            this.loadData();
            const modal = bootstrap.Modal.getInstance(document.getElementById('editCustomerModal'));
            modal.hide();
        } catch (error) {
            showMessage('message', `更新客户失败: ${error.message}`, 'danger');
        }
    },

    deleteConfirm(id) {
        if (confirm('确定要删除该客户吗？此操作不可恢复。')) {
            this.delete(id);
        }
    },

    async delete(id) {
        try {
            await deleteCustomer(id);
            showMessage('message', '客户删除成功', 'success');
            this.loadData();
        } catch (error) {
            showMessage('message', `删除客户失败: ${error.message}`, 'danger');
        }
    },

    async showAssignPackageModal(customerId) {
        try {
            const response = await getPackages(1, 100);
            const packages = response.data;
            
            const select = document.getElementById('packageSelect');
            select.innerHTML = '';
            
            packages.forEach(pkg => {
                const option = document.createElement('option');
                option.value = pkg.PackageID;
                option.textContent = `${pkg.PackageName} - ¥${pkg.MonthlyFee}/月`;
                select.appendChild(option);
            });
            
            document.getElementById('assignCustomerId').value = customerId;
            
            const modal = new bootstrap.Modal(document.getElementById('assignPackageModal'));
            modal.show();
        } catch (error) {
            showMessage('message', `加载套餐列表失败: ${error.message}`, 'danger');
        }
    },

    async assignPackage() {
        const customerId = parseInt(document.getElementById('assignCustomerId').value);
        const packageId = parseInt(document.getElementById('packageSelect').value);
        
        try {
            await assignPackage(customerId, packageId);
            showMessage('message', '套餐办理成功', 'success');
            this.loadData();
            const modal = bootstrap.Modal.getInstance(document.getElementById('assignPackageModal'));
            modal.hide();
        } catch (error) {
            showMessage('message', `办理套餐失败: ${error.message}`, 'danger');
        }
    },

    search() {
        const searchText = document.getElementById('searchInput').value.toLowerCase();
        const statusFilter = document.getElementById('statusFilter').value;
        
        const rows = document.querySelectorAll('#customerTableBody tr');
        
        rows.forEach(row => {
            const name = row.cells[1].textContent.toLowerCase();
            const phone = row.cells[3].textContent.toLowerCase();
            const status = row.cells[5].querySelector('.badge').textContent;
            
            let matchSearch = true;
            let matchStatus = true;
            
            if (searchText) {
                matchSearch = name.includes(searchText) || phone.includes(searchText);
            }
            
            if (statusFilter) {
                const statusMap = { '1': '正常', '2': '停机', '3': '欠费', '4': '注销' };
                matchStatus = status === statusMap[statusFilter];
            }
            
            row.style.display = (matchSearch && matchStatus) ? '' : 'none';
        });
    }
};

Router.register('customers', () => CustomersModule.init());
