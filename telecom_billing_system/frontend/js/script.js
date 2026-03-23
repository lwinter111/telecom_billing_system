// 全局API基础URL
const API_BASE_URL = 'http://localhost:5000'; // 去掉重复的/api前缀

// 用户信息存储键
const USER_INFO_KEY = 'telecom_user_info';

// 缓存相关配置
const CACHE_CONFIG = {
    // 缓存过期时间（毫秒）
    EXPIRY_TIME: 5 * 60 * 1000, // 5分钟
    // 缓存键名
    CUSTOMERS_CACHE_KEY: 'telecom_customers_cache',
    PACKAGES_CACHE_KEY: 'telecom_packages_cache',
    STAFF_CACHE_KEY: 'telecom_staff_cache'
};

// 获取缓存数据
function getCacheData(cacheKey) {
    try {
        const cachedItem = localStorage.getItem(cacheKey);
        if (cachedItem) {
            const { data, timestamp } = JSON.parse(cachedItem);
            // 检查缓存是否过期
            if (Date.now() - timestamp < CACHE_CONFIG.EXPIRY_TIME) {
                return data;
            }
            // 缓存过期，移除
            localStorage.removeItem(cacheKey);
        }
        return null;
    } catch (error) {
        console.error('获取缓存数据失败:', error);
        return null;
    }
}

// 设置缓存数据
function setCacheData(cacheKey, data) {
    try {
        const cacheItem = {
            data: data,
            timestamp: Date.now()
        };
        localStorage.setItem(cacheKey, JSON.stringify(cacheItem));
    } catch (error) {
        console.error('设置缓存数据失败:', error);
    }
}

// 清除缓存数据
function clearCacheData(cacheKey) {
    try {
        localStorage.removeItem(cacheKey);
    } catch (error) {
        console.error('清除缓存数据失败:', error);
    }
}

// 清除所有缓存
function clearAllCache() {
    try {
        localStorage.removeItem(CACHE_CONFIG.CUSTOMERS_CACHE_KEY);
        localStorage.removeItem(CACHE_CONFIG.PACKAGES_CACHE_KEY);
        localStorage.removeItem(CACHE_CONFIG.STAFF_CACHE_KEY);
    } catch (error) {
        console.error('清除所有缓存失败:', error);
    }
}

// 获取当前登录用户
function getCurrentUser() {
    const userInfo = sessionStorage.getItem(USER_INFO_KEY);
    return userInfo ? JSON.parse(userInfo) : null;
}

// 保存用户信息到会话存储
function saveUserInfo(userInfo) {
    sessionStorage.setItem(USER_INFO_KEY, JSON.stringify(userInfo));
}

// 清除用户信息（退出登录）
function clearUserInfo() {
    sessionStorage.removeItem(USER_INFO_KEY);
}

// 检查用户是否登录
function isLoggedIn() {
    return !!getCurrentUser();
}

// 检查用户角色
function hasRole(roleName) {
    const user = getCurrentUser();
    return user && user.role_name === roleName;
}

// 通用API请求函数
async function apiRequest(endpoint, method = 'GET', data = null) {
    const url = `${API_BASE_URL}${endpoint}`;
    const options = {
        method: method,
        headers: {
            'Content-Type': 'application/json'
        }
    };

    // 添加用户认证信息到请求头，但登录API除外
    const user = getCurrentUser();
    if (user && !endpoint.includes('/auth/login')) {
        if (user.user_id) {
            options.headers['X-User-ID'] = user.user_id;
        }
        if (user.role_name) {
            // 对中文角色名进行Base64编码，避免请求头编码错误
            options.headers['X-User-Role'] = btoa(encodeURIComponent(user.role_name));
        }
    }

    if (data) {
        options.body = JSON.stringify(data);
    }

    try {
        const response = await fetch(url, options);
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || `请求失败: ${response.status}`);
        }
        
        return await response.json();
    } catch (error) {
        console.error('API请求错误:', error);
        throw error;
    }
}

// 用户登录（调用后端API）
async function login(username, password) {
    try {
        const result = await apiRequest('/api/auth/login', 'POST', { username, password });
        
        if (result.success) {
            saveUserInfo(result.user);
            return result.user;
        } else {
            throw new Error(result.message || '用户名或密码错误');
        }
    } catch (error) {
        console.error('登录错误:', error);
        throw error;
    }
}

// 用户登出
function logout() {
    clearUserInfo();
    window.location.href = '../index.html';
}

// 获取客户列表
async function getCustomers(page = 1, perPage = 10, getAll = false) {
    if (getAll) {
        const data = await apiRequest('/api/customers/?page=1&per_page=10000');
        return data;
    }
    const url = `/api/customers/?page=${page}&per_page=${perPage}`;
    const data = await apiRequest(url);
    return data;
}

// 获取单个客户
async function getCustomer(id) {
    const cacheKey = `${CACHE_CONFIG.CUSTOMERS_CACHE_KEY}_${id}`;
    const cachedData = getCacheData(cacheKey);
    if (cachedData) {
        return cachedData;
    }
    const data = await apiRequest(`/api/customers/${id}/`);
    setCacheData(cacheKey, data);
    return data;
}

// 创建客户
async function createCustomer(customerData) {
    const result = await apiRequest('/api/customers/', 'POST', customerData);
    clearCacheData(CACHE_CONFIG.CUSTOMERS_CACHE_KEY);
    return result;
}

// 更新客户
async function updateCustomer(id, customerData) {
    const result = await apiRequest(`/api/customers/${id}/`, 'PUT', customerData);
    clearCacheData(CACHE_CONFIG.CUSTOMERS_CACHE_KEY);
    clearCacheData(`${CACHE_CONFIG.CUSTOMERS_CACHE_KEY}_${id}`);
    return result;
}

// 删除客户
async function deleteCustomer(id) {
    const result = await apiRequest(`/api/customers/${id}/`, 'DELETE');
    clearCacheData(CACHE_CONFIG.CUSTOMERS_CACHE_KEY);
    clearCacheData(`${CACHE_CONFIG.CUSTOMERS_CACHE_KEY}_${id}`);
    return result;
}

// 获取套餐列表
async function getPackages(page = 1, perPage = 10) {
    const url = `/api/packages/?page=${page}&per_page=${perPage}`;
    const data = await apiRequest(url);
    return data;
}

// 获取单个套餐
async function getPackage(id) {
    const cacheKey = `${CACHE_CONFIG.PACKAGES_CACHE_KEY}_${id}`;
    const cachedData = getCacheData(cacheKey);
    if (cachedData) {
        return cachedData;
    }
    const data = await apiRequest(`/api/packages/${id}/`);
    setCacheData(cacheKey, data);
    return data;
}

// 创建套餐
async function createPackage(packageData) {
    const result = await apiRequest('/api/packages/', 'POST', packageData);
    clearCacheData(CACHE_CONFIG.PACKAGES_CACHE_KEY);
    clearCacheData(CACHE_CONFIG.CUSTOMERS_CACHE_KEY);
    return result;
}

// 更新套餐
async function updatePackage(id, packageData) {
    const result = await apiRequest(`/api/packages/${id}/`, 'PUT', packageData);
    clearCacheData(CACHE_CONFIG.PACKAGES_CACHE_KEY);
    clearCacheData(`${CACHE_CONFIG.PACKAGES_CACHE_KEY}_${id}`);
    clearCacheData(CACHE_CONFIG.CUSTOMERS_CACHE_KEY);
    return result;
}

// 删除套餐
async function deletePackage(id) {
    const result = await apiRequest(`/api/packages/${id}/`, 'DELETE');
    clearCacheData(CACHE_CONFIG.PACKAGES_CACHE_KEY);
    clearCacheData(`${CACHE_CONFIG.PACKAGES_CACHE_KEY}_${id}`);
    clearCacheData(CACHE_CONFIG.CUSTOMERS_CACHE_KEY);
    return result;
}

// 为客户办理套餐
async function assignPackage(customerId, packageId) {
    const result = await apiRequest(`/api/customers/${customerId}/assign-package/`, 'POST', { PackageID: packageId });
    clearCacheData(CACHE_CONFIG.CUSTOMERS_CACHE_KEY);
    clearCacheData(`${CACHE_CONFIG.CUSTOMERS_CACHE_KEY}_${customerId}`);
    return result;
}

// 获取客户当前套餐
async function getCustomerCurrentPackage(customerId) {
    const cacheKey = `${CACHE_CONFIG.CUSTOMERS_CACHE_KEY}_${customerId}_package`;
    const cachedData = getCacheData(cacheKey);
    if (cachedData) {
        return cachedData;
    }
    const data = await apiRequest(`/api/customers/${customerId}/current-package/`);
    setCacheData(cacheKey, data);
    return data;
}

// 获取账单列表
async function getBills(page = 1, per_page = 10) {
    return await apiRequest(`/api/bills/?page=${page}&per_page=${per_page}`);
}

// 获取客户账单
async function getCustomerBills(customerId, page = 1, per_page = 10) {
    return await apiRequest(`/api/bills/customer/${customerId}/?page=${page}&per_page=${per_page}`);
}

// 生成月度账单
async function generateBills(billMonth) {
    return await apiRequest('/api/bills/generate/', 'POST', { BillMonth: billMonth });
}

// 获取缴费记录
async function getCustomerPayments(customerId, page = 1, per_page = 10) {
    return await apiRequest(`/api/payments/customer/${customerId}/?page=${page}&per_page=${per_page}`);
}

// 处理缴费
async function processPayment(paymentData) {
    return await apiRequest('/api/payments/', 'POST', paymentData);
}

// 获取所有缴费记录
async function getAllPayments(page = 1, per_page = 10, getAll = false) {
    if (getAll) {
        const data = await apiRequest('/api/payments/?page=1&per_page=10000');
        return data;
    }
    return await apiRequest(`/api/payments/?page=${page}&per_page=${per_page}`);
}

// 获取业务员列表
async function getStaff(page = 1, perPage = 10, getAll = false) {
    if (getAll) {
        const data = await apiRequest('/api/staff/?page=1&per_page=10000');
        return data;
    }
    const url = `/api/staff/?page=${page}&per_page=${perPage}`;
    const data = await apiRequest(url);
    return data;
}

// 获取单个业务员
async function getStaffMember(id) {
    const cacheKey = `${CACHE_CONFIG.STAFF_CACHE_KEY}_${id}`;
    const cachedData = getCacheData(cacheKey);
    if (cachedData) {
        return cachedData;
    }
    const data = await apiRequest(`/api/staff/${id}/`);
    setCacheData(cacheKey, data);
    return data;
}

// 创建业务员
async function createStaff(staffData) {
    const result = await apiRequest('/api/staff/', 'POST', staffData);
    clearCacheData(CACHE_CONFIG.STAFF_CACHE_KEY);
    return result;
}

// 更新业务员
async function updateStaff(id, staffData) {
    const result = await apiRequest(`/api/staff/${id}/`, 'PUT', staffData);
    clearCacheData(CACHE_CONFIG.STAFF_CACHE_KEY);
    clearCacheData(`${CACHE_CONFIG.STAFF_CACHE_KEY}_${id}`);
    return result;
}

// 删除业务员
async function deleteStaff(id) {
    const result = await apiRequest(`/api/staff/${id}/`, 'DELETE');
    clearCacheData(CACHE_CONFIG.STAFF_CACHE_KEY);
    clearCacheData(`${CACHE_CONFIG.STAFF_CACHE_KEY}_${id}`);
    return result;
}

// 显示消息提示
function showMessage(elementId, message, type = 'info') {
    const messageElement = document.getElementById(elementId);
    if (messageElement) {
        messageElement.innerHTML = `<div class="alert alert-${type}">${message}</div>`;
        setTimeout(() => {
            messageElement.innerHTML = '';
        }, 3000);
    }
}

// 清空表单
function clearForm(formId) {
    const form = document.getElementById(formId);
    if (form) {
        form.reset();
    }
}

// 格式化日期
function formatDate(date) {
    if (!date) return '';
    const d = new Date(date);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

// 格式化金额
function formatCurrency(amount) {
    if (amount === null || amount === undefined) return '¥0.00';
    return `¥${parseFloat(amount).toFixed(2)}`;
}

// 获取当前月份（格式：YYYYMM）
function getCurrentMonth() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    return `${year}${month}`;
}

// 生成菜单
function generateMenu() {
    const user = getCurrentUser();
    const menuList = document.getElementById('menuList');
    
    const menus = {
        '超级管理员': [
            { name: '客户管理', route: 'customers', icon: 'bi bi-people' },
            { name: '套餐管理', route: 'packages', icon: 'bi bi-box' },
            { name: '账单管理', route: 'bills', icon: 'bi bi-receipt' },
            { name: '缴费管理', route: 'payments', icon: 'bi bi-credit-card' },
            { name: '统计报表', route: 'reports', icon: 'bi bi-bar-chart' },
            { name: '业务员管理', route: 'staff', icon: 'bi bi-person-rolodex' }
        ],
        '业务员': [
            { name: '客户管理', route: 'customers', icon: 'bi bi-people' },
            { name: '套餐管理', route: 'packages', icon: 'bi bi-box' },
            { name: '账单管理', route: 'bills', icon: 'bi bi-receipt' },
            { name: '缴费管理', route: 'payments', icon: 'bi bi-credit-card' }
        ],
        '普通用户': [
            { name: '我的账单', route: 'bills', icon: 'bi bi-receipt' },
            { name: '缴费记录', route: 'payments', icon: 'bi bi-credit-card' }
        ]
    };
    
    const userMenus = menus[user.role_name] || [];
    
    const fragment = document.createDocumentFragment();
    
    userMenus.forEach(menu => {
        const li = document.createElement('li');
        li.className = 'nav-item';
        
        const a = document.createElement('a');
        a.className = 'nav-link';
        a.href = '#';
        a.setAttribute('data-route', menu.route);
        a.innerHTML = `<i class="${menu.icon}"></i> ${menu.name}`;
        a.addEventListener('click', (e) => {
            e.preventDefault();
            Router.navigate(menu.route);
        });
        
        li.appendChild(a);
        fragment.appendChild(li);
    });
    
    menuList.innerHTML = '';
    menuList.appendChild(fragment);
}
