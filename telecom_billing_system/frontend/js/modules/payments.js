const PaymentsModule = {
    currentPage: 1,
    perPage: 10,
    totalPages: 1,
    totalPayments: 0,
    currentBillId: null,
    currentAmount: null,

    init() {
        this.render();
        this.bindEvents();
    },

    render() {
        const contentArea = document.getElementById('contentArea');
        const pageTitle = document.getElementById('pageTitle');
        const user = getCurrentUser();
        
        pageTitle.textContent = user.role_name === '普通用户' ? '缴费记录' : '缴费管理';
        
        contentArea.innerHTML = `
            <div class="card mt-3">
                <div class="card-header">
                    <h3 class="mb-0">缴费列表</h3>
                </div>
                <div class="card-body">
                    <div class="table-responsive">
                        <table class="table table-striped table-hover">
                            <thead>
                                <tr>
                                    <th>缴费ID</th>
                                    <th>客户ID</th>
                                    <th>客户姓名</th>
                                    <th>账单ID</th>
                                    <th>缴费金额</th>
                                    <th>缴费方式</th>
                                    <th>缴费时间</th>
                                </tr>
                            </thead>
                            <tbody id="paymentTableBody">
                            </tbody>
                        </table>
                    </div>

                    <nav id="pagination">
                        <ul class="pagination justify-content-center mt-3">
                            <li class="page-item" id="prevPageItem">
                                <a class="page-link" href="#" onclick="PaymentsModule.goToPreviousPage()">
                                    <span aria-hidden="true">&laquo;</span>
                                </a>
                            </li>
                            <li id="pageInfo" class="page-item disabled"><a class="page-link" href="#">第 1 页，共 1 页</a></li>
                            <li class="page-item" id="nextPageItem">
                                <a class="page-link" href="#" onclick="PaymentsModule.goToNextPage()">
                                    <span aria-hidden="true">&raquo;</span>
                                </a>
                            </li>
                        </ul>
                    </nav>
                </div>
            </div>

            <div class="modal fade" id="paymentModal" tabindex="-1">
                <div class="modal-dialog">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">缴费</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <form id="paymentForm">
                                <input type="hidden" id="paymentBillId" name="billId">
                                <div class="mb-3">
                                    <label class="form-label">账单ID</label>
                                    <input type="text" class="form-control" id="displayBillId" readonly>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">应缴金额</label>
                                    <input type="text" class="form-control" id="displayAmount" readonly>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">缴费金额</label>
                                    <input type="number" class="form-control" id="paymentAmount" name="amount" step="0.01" min="0.01" required>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">缴费方式</label>
                                    <select class="form-select" id="paymentMethod" name="paymentMethod" required>
                                        <option value="现金">现金</option>
                                        <option value="微信">微信</option>
                                        <option value="支付宝">支付宝</option>
                                        <option value="银行卡">银行卡</option>
                                    </select>
                                </div>
                            </form>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">取消</button>
                            <button type="button" class="btn btn-primary" onclick="PaymentsModule.submitPayment()">确认缴费</button>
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
            
            result = await getAllPayments(this.currentPage, this.perPage);
            
            this.totalPayments = result.total;
            this.totalPages = result.total_pages;
            
            this.renderTable(result.data);
            this.updatePagination();
        } catch (error) {
            showMessage('message', `加载缴费记录失败: ${error.message}`, 'danger');
        } finally {
            hideLoading();
        }
    },

    renderTable(payments) {
        const tbody = document.getElementById('paymentTableBody');
        tbody.innerHTML = '';
        const fragment = document.createDocumentFragment();

        const paymentsArray = Array.isArray(payments) ? payments : [];

        paymentsArray.forEach(payment => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${payment.PaymentID}</td>
                <td>${payment.CustomerID}</td>
                <td>${payment.CustomerName || '-'}</td>
                <td>${payment.BillID}</td>
                <td>${formatCurrency(payment.PaymentAmount)}</td>
                <td>${payment.PaymentMethod || '-'}</td>
                <td>${formatDate(payment.PaymentDate)}</td>
            `;
            fragment.appendChild(row);
        });

        tbody.appendChild(fragment);
    },

    updatePagination() {
        const pageInfo = document.getElementById('pageInfo');
        if (pageInfo) {
            pageInfo.innerHTML = `<a class="page-link" href="#">第 ${this.currentPage} 页，共 ${this.totalPages} 页 (${this.totalPayments} 条记录)</a>`;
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

    setPaymentInfo(billId, amount) {
        this.currentBillId = billId;
        this.currentAmount = amount;
        
        document.getElementById('paymentBillId').value = billId;
        document.getElementById('displayBillId').value = billId;
        document.getElementById('displayAmount').value = formatCurrency(amount);
        document.getElementById('paymentAmount').value = amount;
        
        const modal = new bootstrap.Modal(document.getElementById('paymentModal'));
        modal.show();
    },

    async submitPayment() {
        const form = document.getElementById('paymentForm');
        const formData = new FormData(form);
        
        const paymentData = {
            BillID: parseInt(formData.get('billId')),
            PaymentAmount: parseFloat(formData.get('amount')),
            PaymentMethod: formData.get('paymentMethod')
        };

        try {
            await processPayment(paymentData);
            showMessage('message', '缴费成功', 'success');
            this.loadData();
            const modal = bootstrap.Modal.getInstance(document.getElementById('paymentModal'));
            modal.hide();
            form.reset();
        } catch (error) {
            showMessage('message', `缴费失败: ${error.message}`, 'danger');
        }
    }
};

Router.register('payments', () => PaymentsModule.init());