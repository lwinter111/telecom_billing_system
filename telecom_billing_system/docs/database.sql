-- 电信收费管理系统数据库脚本
-- 创建数据库
CREATE DATABASE TelecomBilling;
GO

USE TelecomBilling;
GO

-- 角色表
CREATE TABLE Roles (
    RoleID INT PRIMARY KEY IDENTITY(1,1),
    RoleName NVARCHAR(20) NOT NULL UNIQUE, -- 超级管理员、业务员、普通用户
    Description NVARCHAR(100)
);
GO

-- 系统用户表
CREATE TABLE SystemUsers (
    UserID INT PRIMARY KEY IDENTITY(1,1),
    Username NVARCHAR(50) NOT NULL UNIQUE,
    Password NVARCHAR(100) NOT NULL, -- 实际项目中应使用哈希密码
    RoleID INT FOREIGN KEY REFERENCES Roles(RoleID),
    RealName NVARCHAR(50),
    Status INT DEFAULT 1, -- 1:启用, 0:禁用
    CreateDate DATETIME DEFAULT GETDATE()
);
GO

-- 客户表
CREATE TABLE Customers (
    CustomerID INT PRIMARY KEY IDENTITY(1,1),
    Name NVARCHAR(50) NOT NULL,
    IDCard NVARCHAR(18) UNIQUE NOT NULL,
    PhoneNumber NVARCHAR(11) UNIQUE NOT NULL,
    Address NVARCHAR(200),
    Status INT DEFAULT 1, -- 1:正常, 2:停机, 3:欠费, 4:注销
    RegistrationDate DATETIME DEFAULT GETDATE()
);
GO

-- 套餐表
CREATE TABLE Packages (
    PackageID INT PRIMARY KEY IDENTITY(1,1),
    PackageName NVARCHAR(50) NOT NULL,
    MonthlyFee DECIMAL(10,2) NOT NULL,
    CallMinutes INT DEFAULT 0,
    DataGB DECIMAL(5,2) DEFAULT 0,
    SMSCount INT DEFAULT 0,
    Description NVARCHAR(200)
);
GO

-- 客户套餐关联表
CREATE TABLE CustomerPackages (
    AssociationID INT PRIMARY KEY IDENTITY(1,1),
    CustomerID INT FOREIGN KEY REFERENCES Customers(CustomerID),
    PackageID INT FOREIGN KEY REFERENCES Packages(PackageID),
    StartDate DATETIME DEFAULT GETDATE(),
    EndDate DATETIME NULL
);
GO

-- 账单表
CREATE TABLE Bills (
    BillID INT PRIMARY KEY IDENTITY(1,1),
    CustomerID INT FOREIGN KEY REFERENCES Customers(CustomerID),
    BillMonth NVARCHAR(6) NOT NULL, -- 格式：YYYYMM
    MonthlyFee DECIMAL(10,2) NOT NULL,
    CallFee DECIMAL(10,2) DEFAULT 0,
    DataFee DECIMAL(10,2) DEFAULT 0,
    ServiceFee DECIMAL(10,2) DEFAULT 0,
    TotalAmount DECIMAL(10,2) NOT NULL,
    PaymentStatus INT DEFAULT 0, -- 0:未缴费, 1:已缴费
    DueDate DATETIME NOT NULL
);
GO

-- 缴费记录表
CREATE TABLE Payments (
    PaymentID INT PRIMARY KEY IDENTITY(1,1),
    BillID INT FOREIGN KEY REFERENCES Bills(BillID),
    PaymentAmount DECIMAL(10,2) NOT NULL,
    PaymentDate DATETIME DEFAULT GETDATE(),
    PaymentMethod NVARCHAR(20) NOT NULL -- 现金、微信、支付宝等
);
GO

-- 插入测试数据
-- 插入角色数据
INSERT INTO Roles (RoleName, Description)
VALUES 
('超级管理员', '拥有系统所有权限'),
('业务员', '负责客户管理和业务办理'),
('普通用户', '只能查询自己的账单和缴费');
GO

-- 插入系统用户数据
INSERT INTO SystemUsers (Username, Password, RoleID, RealName)
VALUES 
('admin', 'admin123', 1, '系统管理员'),
('sales1', 'sales123', 2, '业务员张三'),
('user1', 'user123', 3, '普通用户李四');
GO

-- 插入测试套餐
INSERT INTO Packages (PackageName, MonthlyFee, CallMinutes, DataGB, SMSCount, Description)
VALUES 
('基础套餐', 58.00, 200, 10.00, 100, '适合普通用户的基础套餐'),
('畅享套餐', 98.00, 500, 30.00, 200, '适合重度用户的畅享套餐'),
('无限套餐', 198.00, 1000, 100.00, 500, '适合超大流量需求用户');
GO

-- 插入测试客户
INSERT INTO Customers (Name, IDCard, PhoneNumber, Address)
VALUES 
('张三', '110101199001011234', '13800138001', '北京市朝阳区'),
('李四', '110101199001011235', '13800138002', '上海市浦东新区'),
('王五', '110101199001011236', '13800138003', '广州市天河区');
GO

-- 为客户分配套餐
INSERT INTO CustomerPackages (CustomerID, PackageID)
VALUES 
(1, 1),
(2, 2),
(3, 3);
GO

-- 生成测试账单
INSERT INTO Bills (CustomerID, BillMonth, MonthlyFee, CallFee, DataFee, ServiceFee, TotalAmount, DueDate, PaymentStatus)
VALUES 
(1, '202512', 58.00, 0.00, 0.00, 0.00, 58.00, '2026-01-15', 0),
(2, '202512', 98.00, 0.00, 0.00, 0.00, 98.00, '2026-01-15', 0),
(3, '202512', 198.00, 0.00, 0.00, 0.00, 198.00, '2026-01-15', 0);
GO
