const ReportsModule = {
    currentPage: 1,
    perPage: 10,
    reportMonth: null,

    init() {
        this.reportMonth = new Date().toISOString().slice(0, 7);
        this.loadData();
    },

    async loadData() {
        try {
            showLoading();
            await this.generateReport();
        } catch (error) {
            showMessage('message', `加载报表失败: ${error.message}`, 'danger');
        } finally {
            hideLoading();
        }
    },

    async generateReport() {
        const reportContent = document.getElementById('reportContent');
        
        try {
            reportContent.innerHTML = '<div class="text-center py-5"><i class="bi bi-hourglass-split display-4 text-primary"></i><p class="mt-2">正在生成综合报表...</p></div>';
            
            const [customers, staff, payments, packages, bills] = await Promise.all([
                getCustomers(1, 10, true),
                getStaff(1, 10, true),
                getAllPayments(1, 10, true),
                getPackages(),
                getBills()
            ]);
            
            const stats = {
                totalUsers: customers.data.length,
                totalStaff: staff.data.length,
                totalPackages: packages.data.length,
                totalPayments: payments.data.length,
                totalBills: bills.data.length,
                totalRevenue: payments.data.reduce((sum, payment) => sum + parseFloat(payment.PaymentAmount), 0)
            };
            
            const packageStats = {};
            packages.data.forEach(pkg => {
                packageStats[pkg.PackageID] = {
                    name: pkg.PackageName,
                    count: customers.data.filter(customer => customer.CurrentPackageID === pkg.PackageID).length
                };
            });
            
            let reportHTML = `
                <h4>综合统计报表 - ${this.reportMonth}</h4>
                
                <div class="row mb-4">
                    <div class="col-md-3">
                        <div class="card text-center">
                            <div class="card-body">
                                <h5 class="card-title">总用户数</h5>
                                <p class="card-text display-4">${stats.totalUsers}</p>
                            </div>
                        </div>
                    </div>
                    <div class="col-md-3">
                        <div class="card text-center">
                            <div class="card-body">
                                <h5 class="card-title">总业务员数</h5>
                                <p class="card-text display-4">${stats.totalStaff}</p>
                            </div>
                        </div>
                    </div>
                    <div class="col-md-3">
                        <div class="card text-center">
                            <div class="card-body">
                                <h5 class="card-title">总缴费笔数</h5>
                                <p class="card-text display-4">${stats.totalPayments}</p>
                            </div>
                        </div>
                    </div>
                    <div class="col-md-3">
                        <div class="card text-center">
                            <div class="card-body">
                                <h5 class="card-title">总缴费金额</h5>
                                <p class="card-text display-4">${formatCurrency(stats.totalRevenue)}</p>
                            </div>
                        </div>
                    </div>
                </div>
                
                <h5>缴费记录数据</h5>
                <div class="table-responsive mb-4">
                    <table class="table table-striped table-hover">
                        <thead>
                            <tr>
                                <th>缴费ID</th>
                                <th>账单ID</th>
                                <th>客户ID</th>
                                <th>缴费金额</th>
                                <th>缴费方式</th>
                                <th>缴费日期</th>
                            </tr>
                        </thead>
                        <tbody>
            `;
            
            payments.data.forEach(payment => {
                reportHTML += `
                    <tr>
                        <td>${payment.PaymentID}</td>
                        <td>${payment.BillID}</td>
                        <td>${payment.CustomerID || '-'}</td>
                        <td>${formatCurrency(payment.PaymentAmount)}</td>
                        <td>${payment.PaymentMethod}</td>
                        <td>${formatDate(payment.PaymentDate)}</td>
                    </tr>
                `;
            });
            
            reportHTML += `
                        </tbody>
                    </table>
                </div>
                
                <h5>用户信息（共${stats.totalUsers}人）</h5>
                <div class="table-responsive mb-4">
                    <table class="table table-striped table-hover">
                        <thead>
                            <tr>
                                <th>客户ID</th>
                                <th>客户姓名</th>
                                <th>联系电话</th>
                                <th>套餐名称</th>
                                <th>状态</th>
                            </tr>
                        </thead>
                        <tbody>
            `;
            
            customers.data.forEach(customer => {
                reportHTML += `
                    <tr>
                        <td>${customer.CustomerID}</td>
                        <td>${customer.Name}</td>
                        <td>${customer.PhoneNumber}</td>
                        <td>${customer.CurrentPackageName || '未分配'}</td>
                        <td><span class="badge ${customer.Status === 1 ? 'bg-success' : 'bg-danger'}">${customer.Status === 1 ? '正常' : '暂停'}</span></td>
                    </tr>
                `;
            });
            
            reportHTML += `
                        </tbody>
                    </table>
                </div>
                
                <h5>业务员信息（共${stats.totalStaff}人）</h5>
                <div class="table-responsive mb-4">
                    <table class="table table-striped table-hover">
                        <thead>
                            <tr>
                                <th>业务员ID</th>
                                <th>真实姓名</th>
                                <th>用户名</th>
                                <th>角色</th>
                                <th>状态</th>
                            </tr>
                        </thead>
                        <tbody>
            `;
            
            staff.data.forEach(staffMember => {
                reportHTML += `
                    <tr>
                        <td>${staffMember.UserID}</td>
                        <td>${staffMember.RealName}</td>
                        <td>${staffMember.Username}</td>
                        <td>${staffMember.RoleName}</td>
                        <td><span class="badge ${staffMember.Status === 1 ? 'bg-success' : 'bg-danger'}">${staffMember.Status === 1 ? '正常' : '禁用'}</span></td>
                    </tr>
                `;
            });
            
            reportHTML += `
                        </tbody>
                    </table>
                </div>
                
                <h5>套餐选择统计</h5>
                <div class="table-responsive mb-4">
                    <table class="table table-striped table-hover">
                        <thead>
                            <tr>
                                <th>套餐名称</th>
                                <th>选择人数</th>
                                <th>占比</th>
                                <th>可视化</th>
                            </tr>
                        </thead>
                        <tbody>
            `;
            
            Object.values(packageStats).forEach(pkg => {
                const percentage = stats.totalUsers > 0 ? ((pkg.count / stats.totalUsers) * 100).toFixed(2) : '0.00';
                reportHTML += `
                    <tr>
                        <td>${pkg.name}</td>
                        <td>${pkg.count}</td>
                        <td>${percentage}%</td>
                        <td>
                            <div class="progress">
                                <div class="progress-bar" role="progressbar" style="width: ${percentage}%" aria-valuenow="${percentage}" aria-valuemin="0" aria-valuemax="100">
                                    ${percentage}%
                                </div>
                            </div>
                        </td>
                    </tr>
                `;
            });
            
            reportHTML += `
                        </tbody>
                    </table>
                </div>
            `;
            
            reportContent.innerHTML = reportHTML;
            showMessage('message', '综合报表生成成功', 'success');
        } catch (error) {
            reportContent.innerHTML = `<div class="alert alert-danger">生成报表失败: ${error.message}</div>`;
            showMessage('message', `生成报表失败: ${error.message}`, 'danger');
        }
    },

    async generateMonthlyReport(month) {
        const reportContent = document.getElementById('reportContent');
        
        try {
            const bills = await getBills();
            
            const monthBills = bills.data.filter(bill => bill.BillMonth === month.replace('-', ''));
            
            const totalBills = monthBills.length;
            const totalAmount = monthBills.reduce((sum, bill) => sum + parseFloat(bill.TotalAmount), 0);
            const paidBills = monthBills.filter(bill => bill.Status === '已缴费').length;
            const unpaidBills = totalBills - paidBills;
            
            let reportHTML = `
                <h4>月度账单统计报表 - ${month}</h4>
                <div class="row mb-4">
                    <div class="col-md-3">
                        <div class="card text-center">
                            <div class="card-body">
                                <h5 class="card-title">总账单数</h5>
                                <p class="card-text display-4">${totalBills}</p>
                            </div>
                        </div>
                    </div>
                    <div class="col-md-3">
                        <div class="card text-center">
                            <div class="card-body">
                                <h5 class="card-title">总金额</h5>
                                <p class="card-text display-4">${formatCurrency(totalAmount)}</p>
                            </div>
                        </div>
                    </div>
                    <div class="col-md-3">
                        <div class="card text-center">
                            <div class="card-body">
                                <h5 class="card-title">已缴费账单</h5>
                                <p class="card-text display-4">${paidBills}</p>
                            </div>
                        </div>
                    </div>
                    <div class="col-md-3">
                        <div class="card text-center">
                            <div class="card-body">
                                <h5 class="card-title">未缴费账单</h5>
                                <p class="card-text display-4">${unpaidBills}</p>
                            </div>
                        </div>
                    </div>
                </div>
                <h5>账单详情</h5>
                <div class="table-responsive">
                    <table class="table table-striped table-hover">
                        <thead>
                            <tr>
                                <th>账单ID</th>
                                <th>客户ID</th>
                                <th>账单月份</th>
                                <th>总金额</th>
                                <th>状态</th>
                                <th>生成日期</th>
                            </tr>
                        </thead>
                        <tbody>
            `;
            
            monthBills.forEach(bill => {
                reportHTML += `
                    <tr>
                        <td>${bill.BillID}</td>
                        <td>${bill.CustomerID}</td>
                        <td>${bill.BillMonth}</td>
                        <td>${formatCurrency(bill.TotalAmount)}</td>
                        <td><span class="badge ${bill.Status === '已缴费' ? 'bg-success' : 'bg-danger'}">${bill.Status}</span></td>
                        <td>${formatDate(bill.BillDate)}</td>
                    </tr>
                `;
            });
            
            reportHTML += `
                        </tbody>
                    </table>
                </div>
            `;
            
            reportContent.innerHTML = reportHTML;
        } catch (error) {
            throw error;
        }
    },

    async generatePaymentReport(month) {
        const reportContent = document.getElementById('reportContent');
        
        try {
            const payments = await getAllPayments(1, 10, true);
            
            const monthPayments = payments.data.filter(payment => {
                const paymentDate = new Date(payment.PaymentDate);
                const paymentMonth = paymentDate.toISOString().slice(0, 7);
                return paymentMonth === month;
            });
            
            const totalPayments = monthPayments.length;
            const totalAmount = monthPayments.reduce((sum, payment) => sum + parseFloat(payment.PaymentAmount), 0);
            
            const paymentMethods = {};
            monthPayments.forEach(payment => {
                if (!paymentMethods[payment.PaymentMethod]) {
                    paymentMethods[payment.PaymentMethod] = 0;
                }
                paymentMethods[payment.PaymentMethod] += parseFloat(payment.PaymentAmount);
            });
            
            let reportHTML = `
                <h4>缴费统计报表 - ${month}</h4>
                <div class="row mb-4">
                    <div class="col-md-6">
                        <div class="card text-center">
                            <div class="card-body">
                                <h5 class="card-title">总缴费笔数</h5>
                                <p class="card-text display-4">${totalPayments}</p>
                            </div>
                        </div>
                    </div>
                    <div class="col-md-6">
                        <div class="card text-center">
                            <div class="card-body">
                                <h5 class="card-title">总缴费金额</h5>
                                <p class="card-text display-4">${formatCurrency(totalAmount)}</p>
                            </div>
                        </div>
                    </div>
                </div>
                
                <h5>缴费方式统计</h5>
                <div class="table-responsive mb-4">
                    <table class="table table-striped table-hover">
                        <thead>
                            <tr>
                                <th>缴费方式</th>
                                <th>金额</th>
                                <th>占比</th>
                            </tr>
                        </thead>
                        <tbody>
            `;
            
            Object.keys(paymentMethods).forEach(method => {
                const amount = paymentMethods[method];
                const percentage = totalAmount > 0 ? ((amount / totalAmount) * 100).toFixed(2) : '0.00';
                reportHTML += `
                    <tr>
                        <td>${method}</td>
                        <td>${formatCurrency(amount)}</td>
                        <td>${percentage}%</td>
                    </tr>
                `;
            });
            
            reportHTML += `
                        </tbody>
                    </table>
                </div>
                
                <h5>缴费记录详情</h5>
                <div class="table-responsive">
                    <table class="table table-striped table-hover">
                        <thead>
                            <tr>
                                <th>缴费ID</th>
                                <th>账单ID</th>
                                <th>客户ID</th>
                                <th>缴费金额</th>
                                <th>缴费方式</th>
                                <th>缴费日期</th>
                            </tr>
                        </thead>
                        <tbody>
            `;
            
            monthPayments.forEach(payment => {
                reportHTML += `
                    <tr>
                        <td>${payment.PaymentID}</td>
                        <td>${payment.BillID}</td>
                        <td>${payment.CustomerID || '-'}</td>
                        <td>${formatCurrency(payment.PaymentAmount)}</td>
                        <td>${payment.PaymentMethod}</td>
                        <td>${formatDate(payment.PaymentDate)}</td>
                    </tr>
                `;
            });
            
            reportHTML += `
                        </tbody>
                    </table>
                </div>
            `;
            
            reportContent.innerHTML = reportHTML;
        } catch (error) {
            throw error;
        }
    },

    render() {
        const contentArea = document.getElementById('contentArea');
        contentArea.innerHTML = `
            <div class="card mt-3">
                <div class="card-header">
                    <h3>报表筛选</h3>
                </div>
                <div class="card-body">
                    <div class="row mb-3">
                        <div class="col-md-4">
                            <label for="reportMonth" class="form-label">统计月份</label>
                            <input type="month" class="form-control" id="reportMonth" value="${this.reportMonth}">
                        </div>
                        <div class="col-md-4">
                            <label for="generateBtn" class="form-label">&nbsp;</label>
                            <button class="btn btn-primary w-100" id="generateBtn">
                                <i class="bi bi-bar-chart"></i> 生成综合报表
                            </button>
                        </div>
                        <div class="col-md-4">
                            <label for="refreshBtn" class="form-label">&nbsp;</label>
                            <button class="btn btn-info w-100" id="refreshBtn">
                                <i class="bi bi-arrow-clockwise"></i> 刷新数据
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <div class="card mt-3">
                <div class="card-header">
                    <h3>报表结果</h3>
                </div>
                <div class="card-body">
                    <div id="reportContent">
                        <p>请选择报表类型和月份，然后点击"生成报表"按钮查看统计结果</p>
                    </div>
                </div>
            </div>
        `;

        document.getElementById('generateBtn').addEventListener('click', () => {
            this.reportMonth = document.getElementById('reportMonth').value;
            this.generateReport();
        });

        document.getElementById('refreshBtn').addEventListener('click', () => {
            this.generateReport();
        });
    }
};
