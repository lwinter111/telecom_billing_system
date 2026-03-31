# 电信收费管理系统前端

一个面向中后台场景的 Vue 3 管理系统项目，适合用于前端实习作品集展示。项目围绕电信收费业务，覆盖登录鉴权、角色权限、客户管理、套餐管理、账单管理、缴费管理和经营报表。

## 技术栈

- Vue 3 + TypeScript + Vite
- Vue Router 5
- Pinia + `pinia-plugin-persistedstate`
- Element Plus
- Axios
- ECharts
- Vitest + Vue Test Utils

## 我建议在简历里怎么描述

可以按下面这种方式表达：

> 独立完成基于 Vue 3 + TypeScript 的电信收费管理后台，负责登录鉴权、角色权限控制、客户/账单/缴费等业务模块开发，封装统一请求层与路由守卫，并补充单元测试与构建优化。

## 功能模块

- 安全登录与角色会话持久化
- 基于角色的菜单与路由访问控制
- 客户管理、套餐管理、账单管理、缴费管理
- 统计报表与套餐分布图表
- CSV 导出

## 目录说明

```text
src/
  assets/            全局样式与静态资源
  config/            环境配置
  constants/         业务常量
  layout/            后台布局
  router/            路由与访问控制
  store/             Pinia 状态管理
  utils/             请求封装、导出工具
  views/             业务页面
```

## 工程化亮点

- 使用 `TypeScript` 为接口响应、用户信息、业务实体建模
- 将路由访问判断抽离为纯函数，方便单元测试
- 请求层统一处理超时、异常提示、401 失效重定向
- 支持环境变量配置 API 地址与代理目标
- 报表页按需加载图表能力，降低首屏资源压力

## 本地运行

```bash
npm install
npm run dev
```

默认代理会把 `/api` 转发到 `http://localhost:5000`。如需修改，可参考 `.env.example`。

## 可用脚本

```bash
npm run dev
npm run build
npm run typecheck
npm run test
npm run test:run
```

## 测试账号

- 管理员：`admin / admin123`
- 业务员：`sales1 / sales123`
- 普通用户：`user2 / 123456`

## 面试可讲的点

- 为什么把访问控制逻辑从路由文件中抽出来
- 为什么请求层要统一处理 401 与错误消息
- 为什么报表页使用懒加载和按需引入图表能力
- 如何在中后台项目里平衡开发效率、类型安全和可维护性
