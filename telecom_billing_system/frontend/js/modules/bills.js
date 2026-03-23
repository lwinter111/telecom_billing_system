const BillsModule = {
    currentPage: 1,
    perPage: 10,
    totalPages: 1,
    totalBills: 0,
    currentBills: [],

    init() {
        this.render();
        this.bindEvents();
    },

    render() {
        const contentArea = document.getElementById('contentArea');
        const pageTitle = document.getElementById('pageTitle');
        const user = getCurrentUser();
        
        pageTitle.textContent = user.role_name === '普通用户' ? '我的账单' : '账单管理';
        
        const generateBillButton = user.role_name === '超级管理员' ? 
            `<button class="btn btn-primary" id="generateBillBtn" onclick="BillsModule.showGenerateModal()">
                <i class="bi bi-file-earmark-plus"></i> 生成账单
            </button>` : '';
        
        contentArea.innerHTML = `
            <div class="card mt-3">
                <div class="card-header d-flex justify-content-between align-items-center">
                    <h3 class="mb-0">账单列表</h3>
                    ${generateBillButton}
                </div>
                <div class="card-body">
                    <div class="row mb-3">
                        <div class="col-md-3">
                            <input type="text" class="form-control" id="customerIdInput" placeholder="客户ID">
                        </div>
                        <div class="col-md-3">
                            <input type="text" class="form-control" id="billMonthInput" placeholder="账单月份(YYYYMM)">
                        </div>
                        <div class="col-md-3">
                            <select class="form-select" id="paymentStatusFilter">
                                <option value="">全部状态</option>
                                <option value="0">未缴费</option>
                                <option value="1">已缴费</option>
                            </select>
                        </div>
                        <div class="col-md-3">
                            <button class="btn btn-primary w-100" onclick="BillsModule.search()">搜索</button>
                        </div>
                    </div>

                    <div class="table-responsive">
                        <table class="table table-striped table-hover">
                            <thead>
                                <tr>
                                    <th>账单ID</th>
                                    <th>客户ID</th>
                                    <th>客户姓名</th>
                                    <th>账单月份</th>
                                    <th>月租费</th>
                                    <th>通话费</th>
                                    <th>流量费</th>
                                    <th>服务费</th>
                                    <th>总金额</th>
                                    <th>缴费状态</th>
                                    <th>到期日期</th>
                                    <th>操作</th>
                                </tr>
                            </thead>
                            <tbody id="billTableBody">
                            </tbody>
                        </table>
                    </div>

                    <nav id="pagination">
                        <ul class="pagination justify-content-center mt-3">
                            <li class="page-item" id="prevPageItem">
                                <a class="page-link" href="#" onclick="BillsModule.goToPreviousPage()">
                                    <span aria-hidden="true">&laquo;</span>
                                </a>
                            </li>
                            <li id="pageInfo" class="page-item disabled"><a class="page-link" href="#">第 1 页，共 1 页</a></li>
                            <li class="page-item" id="nextPageItem">
                                <a class="page-link" href="#" onclick="BillsModule.goToNextPage()">
                                    <span aria-hidden="true">&raquo;</span>
                                </a>
                            </li>
                        </ul>
                    </nav>
                </div>
            </div>

            <div class="modal fade" id="generateBillModal" tabindex="-1">
                <div class="modal-dialog">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">生成月度账单</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <div class="mb-3">
                                <label class="form-label">账单月份 (格式: YYYYMM)</label>
                                <input type="text" class="form-control" id="billMonth" placeholder="例如: 202512" required maxlength="6">
                            </div>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">取消</button>
                            <button type="button" class="btn btn-primary" onclick="BillsModule.generate()">生成账单</button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        this.loadData();
    },

    bindEvents() {
    },

    async loadData() {
        try {
            showLoading();
            const user = getCurrentUser();
            let result;
            
            result = await getBills(this.currentPage, this.perPage);
            
            this.currentBills = result.data;
            this.totalBills = result.total;
            this.totalPages = result.total_pages;
            
            this.renderTable(this.currentBills);
            this.updatePagination();
        } catch (error) {
            showMessage('message', `加载账单列表失败: ${error.message}`, 'danger');
        } finally {
            hideLoading();
        }
    },

    renderTable(bills) {
        const tbody = document.getElementById('billTableBody');
        tbody.innerHTML = '';
        const fragment = document.createDocumentFragment();

        const billsArray = Array.isArray(bills) ? bills : [];

        billsArray.forEach(bill => {
            const paymentStatusText = bill.PaymentStatus === 1 ? '已缴费' : '未缴费';
            const paymentStatusClass = bill.PaymentStatus === 1 ? 'success' : 'danger';

            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${bill.BillID}</td>
                <td>${bill.CustomerID}</td>
                <td>${bill.CustomerName || '-'}</td>
                <td>${bill.BillMonth}</td>
                <td>${formatCurrency(bill.MonthlyFee)}</td>
                <td>${formatCurrency(bill.CallFee)}</td>
                <td>${formatCurrency(bill.DataFee)}</td>
                <td>${formatCurrency(bill.ServiceFee)}</td>
                <td>${formatCurrency(bill.TotalAmount)}</td>
                <td><span class="badge bg-${paymentStatusClass}">${paymentStatusText}</span></td>
                <td>${formatDate(bill.DueDate)}</td>
                <td>
                    ${bill.PaymentStatus === 0 ? 
                        `<button class="btn btn-sm btn-primary" onclick="BillsModule.processPayment(${bill.BillID}, ${bill.TotalAmount})">
                            <i class="bi bi-credit-card"></i> 缴费
                        </button>` : ''
                    }
                </td>
            `;
            fragment.appendChild(row);
        });

        tbody.appendChild(fragment);
    },

    updatePagination() {
        const pageInfo = document.getElementById('pageInfo');
        if (pageInfo) {
            pageInfo.innerHTML = `<a class="page-link" href="#">第 ${this.currentPage} 页，共 ${this.totalPages} 页 (${this.totalBills} 条记录)</a>`;
        }
        
        const prevPageItem = document.getElementById('prevPageItem');
        if (prevPageItem) {
            prevPageItem.classList.toggle('disabled', this.currentPage === 1);
        }
        
        const nextPageItem = document.getElementById('nextPageItem');
        if (nextPageItem) {
            nextPageItem.classList.toggle('disabled', this.currentPage === this.totalPages);
        }
    },

    goToPreviousPage() {
        if (this.currentPage > 1) {
            this.currentPage--;
            this.loadData();
        }
    },

    goToNextPage() {
        if (this.currentPage < this.totalPages) {
            this.currentPage++;
            this.loadData();
        }
    },

    search() {
        const customerId = document.getElementById('customerIdInput').value;
        const billMonth = document.getElementById('billMonthInput').value;
        const paymentStatus = document.getElementById('paymentStatusFilter').value;
        
        const rows = document.querySelectorAll('#billTableBody tr');
        
        rows.forEach(row => {
            const cells = row.querySelectorAll('td');
            const rowCustomerId = cells[1].textContent;
            const rowBillMonth = cells[3].textContent;
            const rowPaymentStatus = cells[9].querySelector('.badge').textContent;
            
            let matchCustomerId = true;
            let matchBillMonth = true;
            let matchPaymentStatus = true;
            
            if (customerId) {
                matchCustomerId = rowCustomerId === customerId;
            }
            
            if (billMonth) {
                matchBillMonth = rowBillMonth === billMonth;
            }
            
            if (paymentStatus) {
                const statusMap = { '0': '未缴费', '1': '已缴费' };
                matchPaymentStatus = rowPaymentStatus === statusMap[paymentStatus];
            }
            
            row.style.display = (matchCustomerId && matchBillMonth && matchPaymentStatus) ? '' : 'none';
        });
    },

    showGenerateModal() {
        const modal = new bootstrap.Modal(document.getElementById('generateBillModal'));
        modal.show();
    },

    async generate() {
        const billMonth = document.getElementById('billMonth').value;
        
        if (!billMonth || billMonth.length !== 6) {
            showMessage('message', '请输入正确的账单月份格式(YYYYMM)', 'warning');
            return;
        }
        
        try {
            await generateBills(billMonth);
            showMessage('message', '账单生成成功', 'success');
            this.loadData();
            const modal = bootstrap.Modal.getInstance(document.getElementById('generateBillModal'));
            modal.hide();
        } catch (error) {
            showMessage('message', `生成账单失败: ${error.message}`, 'danger');
        }
    },

    processPayment(billId, amount) {
        Router.navigate('payments');
        setTimeout(() => {
            PaymentsModule.setPaymentInfo(billId, amount);
        }, 100);
    }
};

Router.register('bills', () => BillsModule.init());