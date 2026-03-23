const Router = {
    routes: {},
    currentRoute: null,

    register(route, handler) {
        this.routes[route] = handler;
    },

    navigate(route) {
        if (this.routes[route]) {
            this.currentRoute = route;
            this.routes[route]();
            this.updateActiveMenu(route);
        } else {
            console.error(`Route ${route} not found`);
        }
    },

    updateActiveMenu(route) {
        const menuLinks = document.querySelectorAll('#menuList .nav-link');
        menuLinks.forEach(link => {
            link.classList.remove('active');
            if (link.getAttribute('data-route') === route) {
                link.classList.add('active');
            }
        });
    },

    loadDefaultPage() {
        const user = getCurrentUser();
        let defaultRoute = 'customers';
        
        if (user.role_name === '普通用户') {
            defaultRoute = 'bills';
        }
        
        this.navigate(defaultRoute);
    },

    initRoutes() {
        this.register('customers', () => {
            document.getElementById('pageTitle').textContent = '客户管理';
            CustomersModule.render();
            CustomersModule.loadData();
        });

        this.register('packages', () => {
            document.getElementById('pageTitle').textContent = '套餐管理';
            PackagesModule.render();
            PackagesModule.loadData();
        });

        this.register('bills', () => {
            document.getElementById('pageTitle').textContent = '账单管理';
            BillsModule.render();
            BillsModule.loadData();
        });

        this.register('payments', () => {
            document.getElementById('pageTitle').textContent = '缴费管理';
            PaymentsModule.render();
            PaymentsModule.loadData();
        });

        this.register('reports', () => {
            document.getElementById('pageTitle').textContent = '统计报表';
            ReportsModule.render();
            ReportsModule.loadData();
        });

        this.register('staff', () => {
            document.getElementById('pageTitle').textContent = '业务员管理';
            StaffModule.render();
            StaffModule.loadData();
        });
    }
};

function loadDefaultPage() {
    Router.loadDefaultPage();
}

function navigateTo(route) {
    Router.navigate(route);
}