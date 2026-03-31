# 电信收费管理系统

一个适合用于前端实习作品集展示的前后端分离项目，业务场景覆盖客户管理、套餐管理、账单管理、缴费管理和经营报表。

## 项目结构

- `frontend_vue/`: Vue 3 + TypeScript + Vite 管理后台
- `backend/`: Flask API 与业务服务
- `docs/`: 数据库脚本与使用说明

## 前端亮点

- 基于 Vue 3、TypeScript、Pinia、Vue Router、Element Plus 的中后台应用
- 按角色控制页面访问与菜单展示，覆盖管理员、业务员、普通用户三类身份
- 统一请求封装、路由守卫、状态持久化、图表报表、CSV 导出
- 支持单元测试与生产构建，适合展示工程化能力

## 推荐展示方式

如果你要把它包装成前端实习项目，建议优先展示：

1. 登录页与整体视觉风格
2. 角色权限控制与路由守卫
3. 客户/账单/缴费等典型 CRUD 页面
4. 报表页图表与懒加载优化
5. 测试、类型检查、环境配置这些工程化细节

## 快速开始

前端：

```bash
cd frontend_vue
npm install
npm run dev
```

后端：

```bash
cd backend
pip install -r requirements.txt
python app.py
```

更详细的前端说明见 `frontend_vue/README.md`。
