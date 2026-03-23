const PackagesModule = {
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
        pageTitle.textContent = '套餐管理';
        
        contentArea.innerHTML = `
            <div class="card mt-3">
                <div class="card-header d-flex justify-content-between align-items-center">
                    <h3 class="mb-0">套餐列表</h3>
                    <button class="btn btn-primary" onclick="PackagesModule.showAddModal()">
                        <i class="bi bi-plus"></i> 添加套餐
                    </button>
                </div>
                <div class="card-body">
                    <div class="row mb-3">
                        <div class="col-md-6">
                            <input type="text" class="form-control" id="searchInput" placeholder="搜索套餐名称">
                        </div>
                        <div class="col-md-3">
                            <button class="btn btn-primary w-100" onclick="PackagesModule.search()">搜索</button>
                        </div>
                    </div>

                    <div class="table-responsive">
                        <table class="table table-striped table-hover">
                            <thead>
                                <tr>
                                    <th>套餐ID</th>
                                    <th>套餐名称</th>
                                    <th>月租费</th>
                                    <th>通话时长</th>
                                    <th>流量</th>
                                    <th>短信条数</th>
                                    <th>描述</th>
                                    <th>操作</th>
                                </tr>
                            </thead>
                            <tbody id="packageTableBody">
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
                                    <a class="page-link" href="#" onclick="PackagesModule.goToPage(${this.currentPage - 1})">
                                        <span aria-hidden="true">&laquo;</span>
                                    </a>
                                </li>
                                <li class="page-item" id="nextPageBtn">
                                    <a class="page-link" href="#" onclick="PackagesModule.goToPage(${this.currentPage + 1})">
                                        <span aria-hidden="true">&raquo;</span>
                                    </a>
                                </li>
                            </ul>
                        </nav>
                        <span id="pageInfo">第 1 页，共 1 页</span>
                    </div>
                </div>
            </div>

            <div class="modal fade" id="addPackageModal" tabindex="-1">
                <div class="modal-dialog">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">添加套餐</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <form id="addPackageForm">
                                <div class="mb-3">
                                    <label class="form-label">套餐名称</label>
                                    <input type="text" class="form-control" id="packageName" name="packageName" required>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">月租费</label>
                                    <input type="number" class="form-control" id="monthlyFee" name="monthlyFee" step="0.01" min="0" required>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">通话时长(分钟)</label>
                                    <input type="number" class="form-control" id="callMinutes" name="callMinutes" min="0" required>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">流量(GB)</label>
                                    <input type="number" class="form-control" id="dataGB" name="dataGB" step="0.1" min="0" max="999.99" required>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">短信条数</label>
                                    <input type="number" class="form-control" id="smsCount" name="smsCount" min="0" required>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">描述</label>
                                    <textarea class="form-control" id="description" name="description" rows="3"></textarea>
                                </div>
                            </form>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">取消</button>
                            <button type="button" class="btn btn-primary" onclick="PackagesModule.save()">保存</button>
                        </div>
                    </div>
                </div>
            </div>

            <div class="modal fade" id="editPackageModal" tabindex="-1">
                <div class="modal-dialog">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">编辑套餐</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <form id="editPackageForm">
                                <input type="hidden" id="editPackageId" name="packageId">
                                <div class="mb-3">
                                    <label class="form-label">套餐名称</label>
                                    <input type="text" class="form-control" id="editPackageName" name="packageName" required>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">月租费</label>
                                    <input type="number" class="form-control" id="editMonthlyFee" name="monthlyFee" step="0.01" min="0" required>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">通话时长(分钟)</label>
                                    <input type="number" class="form-control" id="editCallMinutes" name="callMinutes" min="0" required>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">流量(GB)</label>
                                    <input type="number" class="form-control" id="editDataGB" name="dataGB" step="0.1" min="0" max="999.99" required>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">短信条数</label>
                                    <input type="number" class="form-control" id="editSmsCount" name="smsCount" min="0" required>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">描述</label>
                                    <textarea class="form-control" id="editDescription" name="description" rows="3"></textarea>
                                </div>
                            </form>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">取消</button>
                            <button type="button" class="btn btn-primary" onclick="PackagesModule.update()">保存修改</button>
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
            const response = await getPackages(this.currentPage, this.perPage);
            this.totalPages = response.total_pages;
            this.renderTable(response.data);
            this.updatePagination();
        } catch (error) {
            showMessage('message', `加载套餐列表失败: ${error.message}`, 'danger');
        } finally {
            hideLoading();
        }
    },

    renderTable(packages) {
        const tbody = document.getElementById('packageTableBody');
        tbody.innerHTML = '';
        const fragment = document.createDocumentFragment();

        const packagesArray = Array.isArray(packages) ? packages : [];

        packagesArray.forEach(pkg => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${pkg.PackageID}</td>
                <td>${pkg.PackageName}</td>
                <td>${formatCurrency(pkg.MonthlyFee)}</td>
                <td>${pkg.CallMinutes}分钟</td>
                <td>${pkg.DataGB}GB</td>
                <td>${pkg.SMSCount}条</td>
                <td>${pkg.Description || '-'}</td>
                <td>
                    <button class="btn btn-sm btn-primary" onclick="PackagesModule.edit(${pkg.PackageID})">
                        <i class="bi bi-pencil"></i> 编辑
                    </button>
                    <button class="btn btn-sm btn-danger" onclick="PackagesModule.deleteConfirm(${pkg.PackageID})">
                        <i class="bi bi-trash"></i> 删除
                    </button>
                </td>
            `;
            fragment.appendChild(row);
        });

        tbody.appendChild(fragment);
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
        const modal = new bootstrap.Modal(document.getElementById('addPackageModal'));
        modal.show();
    },

    async save() {
        const form = document.getElementById('addPackageForm');
        const formData = new FormData(form);
        
        const packageData = {
            PackageName: formData.get('packageName'),
            MonthlyFee: parseFloat(formData.get('monthlyFee')),
            CallMinutes: parseInt(formData.get('callMinutes')),
            DataGB: parseFloat(formData.get('dataGB')),
            SMSCount: parseInt(formData.get('smsCount')),
            Description: formData.get('description')
        };

        try {
            await createPackage(packageData);
            showMessage('message', '套餐添加成功', 'success');
            this.loadData();
            const modal = bootstrap.Modal.getInstance(document.getElementById('addPackageModal'));
            modal.hide();
            form.reset();
        } catch (error) {
            showMessage('message', `添加套餐失败: ${error.message}`, 'danger');
        }
    },

    async edit(id) {
        try {
            const pkg = await getPackage(id);
            
            document.getElementById('editPackageId').value = pkg.PackageID;
            document.getElementById('editPackageName').value = pkg.PackageName;
            document.getElementById('editMonthlyFee').value = pkg.MonthlyFee;
            document.getElementById('editCallMinutes').value = pkg.CallMinutes;
            document.getElementById('editDataGB').value = pkg.DataGB;
            document.getElementById('editSmsCount').value = pkg.SMSCount;
            document.getElementById('editDescription').value = pkg.Description;
            
            const modal = new bootstrap.Modal(document.getElementById('editPackageModal'));
            modal.show();
        } catch (error) {
            showMessage('message', `获取套餐信息失败: ${error.message}`, 'danger');
        }
    },

    async update() {
        const form = document.getElementById('editPackageForm');
        const formData = new FormData(form);
        const packageId = parseInt(formData.get('packageId'));
        
        const packageData = {
            PackageName: formData.get('packageName'),
            MonthlyFee: parseFloat(formData.get('monthlyFee')),
            CallMinutes: parseInt(formData.get('callMinutes')),
            DataGB: parseFloat(formData.get('dataGB')),
            SMSCount: parseInt(formData.get('smsCount')),
            Description: formData.get('description')
        };

        try {
            await updatePackage(packageId, packageData);
            showMessage('message', '套餐更新成功', 'success');
            this.loadData();
            const modal = bootstrap.Modal.getInstance(document.getElementById('editPackageModal'));
            modal.hide();
        } catch (error) {
            showMessage('message', `更新套餐失败: ${error.message}`, 'danger');
        }
    },

    deleteConfirm(id) {
        if (confirm('确定要删除该套餐吗？此操作不可恢复。')) {
            this.delete(id);
        }
    },

    async delete(id) {
        try {
            await deletePackage(id);
            showMessage('message', '套餐删除成功', 'success');
            this.loadData();
        } catch (error) {
            showMessage('message', `删除套餐失败: ${error.message}`, 'danger');
        }
    },

    search() {
        const searchText = document.getElementById('searchInput').value.toLowerCase();
        
        const rows = document.querySelectorAll('#packageTableBody tr');
        
        rows.forEach(row => {
            const name = row.cells[1].textContent.toLowerCase();
            row.style.display = name.includes(searchText) ? '' : 'none';
        });
    }
};

Router.register('packages', () => PackagesModule.init());