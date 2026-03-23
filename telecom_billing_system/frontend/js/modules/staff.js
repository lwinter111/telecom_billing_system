const StaffModule = {
    currentPage: 1,
    perPage: 10,
    totalPages: 1,

    init() {
        this.loadData();
    },

    async loadData() {
        try {
            showLoading();
            const response = await getStaff(this.currentPage, this.perPage);
            this.totalPages = response.total_pages;
            this.renderTable(response.data);
            this.updatePagination();
        } catch (error) {
            showMessage('message', `加载业务员列表失败: ${error.message}`, 'danger');
        } finally {
            hideLoading();
        }
    },

    renderTable(staff) {
        const tbody = document.getElementById('staffTableBody');
        tbody.innerHTML = '';
        const fragment = document.createDocumentFragment();

        staff.forEach(member => {
            const statusText = member.Status === 1 ? '正常' : '禁用';
            const statusClass = member.Status === 1 ? 'success' : 'danger';

            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${member.UserID}</td>
                <td>${member.Username}</td>
                <td>${member.RealName}</td>
                <td>${formatDate(member.CreateDate)}</td>
                <td><span class="badge bg-${statusClass}">${statusText}</span></td>
                <td>
                    <button class="btn btn-sm btn-primary btn-edit" data-id="${member.UserID}">
                        <i class="bi bi-pencil"></i> 编辑
                    </button>
                    <button class="btn btn-sm btn-danger btn-delete" data-id="${member.UserID}">
                        <i class="bi bi-trash"></i> 删除
                    </button>
                </td>
            `;
            fragment.appendChild(row);
        });
        
        tbody.appendChild(fragment);

        tbody.querySelectorAll('.btn-edit').forEach(btn => {
            btn.addEventListener('click', () => this.edit(parseInt(btn.dataset.id)));
        });

        tbody.querySelectorAll('.btn-delete').forEach(btn => {
            btn.addEventListener('click', () => this.deleteConfirm(parseInt(btn.dataset.id)));
        });
    },

    updatePagination() {
        document.getElementById('pageInfo').textContent = `第 ${this.currentPage} 页，共 ${this.totalPages} 页`;
        
        const prevBtn = document.getElementById('prevPageBtn');
        const nextBtn = document.getElementById('nextPageBtn');
        
        prevBtn.classList.toggle('disabled', this.currentPage === 1);
        nextBtn.classList.toggle('disabled', this.currentPage === this.totalPages);
        
        document.getElementById('perPageSelect').value = this.perPage;
    },

    async save() {
        const form = document.getElementById('addStaffForm');
        const formData = new FormData(form);
        
        const staffData = {
            Username: formData.get('username'),
            RealName: formData.get('realName'),
            Password: formData.get('password')
        };

        try {
            await createStaff(staffData);
            showMessage('message', '业务员添加成功', 'success');
            this.loadData();
            const modal = bootstrap.Modal.getInstance(document.getElementById('addStaffModal'));
            modal.hide();
            form.reset();
        } catch (error) {
            showMessage('message', `添加业务员失败: ${error.message}`, 'danger');
        }
    },

    async edit(id) {
        try {
            const staff = await getStaffMember(id);
            
            document.getElementById('editStaffId').value = staff.UserID;
            document.getElementById('editUsername').value = staff.Username;
            document.getElementById('editRealName').value = staff.RealName;
            document.getElementById('editStatus').value = staff.Status;
            
            const modal = new bootstrap.Modal(document.getElementById('editStaffModal'));
            modal.show();
        } catch (error) {
            showMessage('message', `获取业务员信息失败: ${error.message}`, 'danger');
        }
    },

    async update() {
        const form = document.getElementById('editStaffForm');
        const formData = new FormData(form);
        const staffId = parseInt(formData.get('staffId'));
        
        const staffData = {
            Username: formData.get('username'),
            RealName: formData.get('realName'),
            Status: parseInt(formData.get('status'))
        };

        const password = formData.get('password');
        if (password) {
            staffData.Password = password;
        }

        try {
            await updateStaff(staffId, staffData);
            showMessage('message', '业务员更新成功', 'success');
            this.loadData();
            const modal = bootstrap.Modal.getInstance(document.getElementById('editStaffModal'));
            modal.hide();
        } catch (error) {
            showMessage('message', `更新业务员失败: ${error.message}`, 'danger');
        }
    },

    deleteConfirm(id) {
        if (confirm('确定要删除该业务员吗？此操作不可恢复。')) {
            this.delete(id);
        }
    },

    async delete(id) {
        try {
            await deleteStaff(id);
            showMessage('message', '业务员删除成功', 'success');
            this.loadData();
        } catch (error) {
            showMessage('message', `删除业务员失败: ${error.message}`, 'danger');
        }
    },

    search() {
        const searchText = document.getElementById('searchInput').value;
        const statusFilter = document.getElementById('statusFilter').value;
        const rows = document.querySelectorAll('#staffTableBody tr');

        rows.forEach(row => {
            const cells = row.querySelectorAll('td');
            const staffId = cells[0].textContent;
            const username = cells[1].textContent.toLowerCase();
            const realName = cells[2].textContent.toLowerCase();
            const status = cells[4].querySelector('.badge').textContent;
            
            const matchesSearch = staffId == searchText || username.includes(searchText.toLowerCase()) || realName.includes(searchText.toLowerCase());
            const matchesStatus = !statusFilter || (statusFilter === '1' && status === '正常') || (statusFilter === '0' && status === '禁用');
            
            row.style.display = matchesSearch && matchesStatus ? '' : 'none';
        });
    },

    render() {
        const contentArea = document.getElementById('contentArea');
        contentArea.innerHTML = `
            <div class="card mt-3">
                <div class="card-header">
                    <h3>业务员列表</h3>
                </div>
                <div class="card-body">
                    <div class="row mb-3">
                        <div class="col-md-6">
                            <input type="text" class="form-control" id="searchInput" placeholder="搜索业务员用户名或姓名">
                        </div>
                        <div class="col-md-3">
                            <select class="form-select" id="statusFilter">
                                <option value="">全部状态</option>
                                <option value="1">正常</option>
                                <option value="0">禁用</option>
                            </select>
                        </div>
                        <div class="col-md-3">
                            <button class="btn btn-primary w-100" id="searchBtn">搜索</button>
                        </div>
                    </div>

                    <div class="row mb-3">
                        <div class="col-md-12">
                            <button class="btn btn-success" id="addStaffBtn">
                                <i class="bi bi-plus-circle"></i> 添加业务员
                            </button>
                        </div>
                    </div>

                    <div class="table-responsive">
                        <table class="table table-striped table-hover">
                            <thead>
                                <tr>
                                    <th>业务员ID</th>
                                    <th>用户名</th>
                                    <th>姓名</th>
                                    <th>创建日期</th>
                                    <th>状态</th>
                                    <th>操作</th>
                                </tr>
                            </thead>
                            <tbody id="staffTableBody">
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
                        <nav aria-label="业务员列表分页">
                            <ul class="pagination">
                                <li class="page-item" id="prevPageBtn">
                                    <a class="page-link" href="#" aria-label="Previous">
                                        <span aria-hidden="true">&laquo;</span>
                                    </a>
                                </li>
                                <li class="page-item" id="nextPageBtn">
                                    <a class="page-link" href="#" aria-label="Next">
                                        <span aria-hidden="true">&raquo;</span>
                                    </a>
                                </li>
                            </ul>
                        </nav>
                        <span id="pageInfo">第 1 页，共 1 页</span>
                    </div>
                </div>
            </div>

            <div class="modal fade" id="addStaffModal" tabindex="-1" aria-labelledby="addStaffModalLabel" aria-hidden="true">
                <div class="modal-dialog">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title" id="addStaffModalLabel">添加业务员</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                        </div>
                        <div class="modal-body">
                            <form id="addStaffForm">
                                <div class="mb-3">
                                    <label for="username" class="form-label">用户名</label>
                                    <input type="text" class="form-control" id="username" name="username" required>
                                </div>
                                <div class="mb-3">
                                    <label for="realName" class="form-label">姓名</label>
                                    <input type="text" class="form-control" id="realName" name="realName" required>
                                </div>
                                <div class="mb-3">
                                    <label for="password" class="form-label">初始密码</label>
                                    <input type="password" class="form-control" id="password" name="password" required>
                                </div>
                            </form>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">取消</button>
                            <button type="button" class="btn btn-primary" id="saveStaffBtn">保存</button>
                        </div>
                    </div>
                </div>
            </div>

            <div class="modal fade" id="editStaffModal" tabindex="-1" aria-labelledby="editStaffModalLabel" aria-hidden="true">
                <div class="modal-dialog">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title" id="editStaffModalLabel">编辑业务员</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                        </div>
                        <div class="modal-body">
                            <form id="editStaffForm">
                                <input type="hidden" id="editStaffId" name="staffId">
                                <div class="mb-3">
                                    <label for="editUsername" class="form-label">用户名</label>
                                    <input type="text" class="form-control" id="editUsername" name="username" required>
                                </div>
                                <div class="mb-3">
                                    <label for="editRealName" class="form-label">姓名</label>
                                    <input type="text" class="form-control" id="editRealName" name="realName" required>
                                </div>
                                <div class="mb-3">
                                    <label for="editStatus" class="form-label">状态</label>
                                    <select class="form-select" id="editStatus" name="status" required>
                                        <option value="1">正常</option>
                                        <option value="0">禁用</option>
                                    </select>
                                </div>
                                <div class="mb-3">
                                    <label for="editPassword" class="form-label">密码（留空则不修改）</label>
                                    <input type="password" class="form-control" id="editPassword" name="password">
                                </div>
                            </form>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">取消</button>
                            <button type="button" class="btn btn-primary" id="updateStaffBtn">保存</button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        document.getElementById('searchBtn').addEventListener('click', () => this.search());
        
        document.getElementById('addStaffBtn').addEventListener('click', () => {
            const modal = new bootstrap.Modal(document.getElementById('addStaffModal'));
            modal.show();
        });
        
        document.getElementById('perPageSelect').addEventListener('change', (e) => {
            this.perPage = parseInt(e.target.value);
            this.currentPage = 1;
            this.loadData();
        });
        
        document.getElementById('prevPageBtn').addEventListener('click', (e) => {
            e.preventDefault();
            if (this.currentPage > 1) {
                this.currentPage--;
                this.loadData();
            }
        });
        
        document.getElementById('nextPageBtn').addEventListener('click', (e) => {
            e.preventDefault();
            if (this.currentPage < this.totalPages) {
                this.currentPage++;
                this.loadData();
            }
        });

        document.getElementById('saveStaffBtn').addEventListener('click', () => this.save());
        document.getElementById('updateStaffBtn').addEventListener('click', () => this.update());
    }
};
