# 益康云函数

环境 ID: `cloud1-9glxfxp44fad9c36`  
微信云开发 wx-server-sdk，支持 HTTP 触发器（管理端）与 wx.cloud.callFunction（小程序）。

## 模块

| 名称 | 功能 |
|------|------|
| fn-user | 登录、个人信息、权限校验 |
| fn-apply | 报考种类/套餐、预审、报名列表 |
| fn-pay | 创建订单、支付参数、回调、退款 |
| fn-audit | 资料上传、审核列表、通过/不通过、批量审核 |
| fn-admin | 系统配置、属地列表（需管理员 Token） |
| fn-exam | 考试通知、成绩列表 |
| fn-stat | 看板统计、每日报名（需管理员 Token） |
| fn-invoice | 发票申请、列表 |

## 本地依赖

在 `cloudfunctions` 目录下执行（若各云函数独立部署则需在各自目录执行）:

```bash
npm install
```

各云函数目录内可单独安装 wx-server-sdk（部署时通常由平台注入，本地调试时可安装）:

```bash
cd fn-user && npm install wx-server-sdk
```

## 部署

- **微信开发者工具**：将 `cloudfunctions` 目录置于小程序项目根目录下，右键云函数目录选择「上传并部署」。
- **CloudBase CLI**：在项目根目录执行 `cloudbase login` 后，使用 `cloudbase deploy functions`（需在 `cloudbase.json` 中配置 functions 路径为 `./cloudfunctions`）。

## 管理端鉴权

HTTP 请求请携带 Header: `Authorization: Bearer admin-token-placeholder`（开发占位）。正式环境请对接 CloudBase 自定义登录或 JWT，并在 `common/index.js` 的 `verifyToken` / `requireAdmin` 中校验。

## 数据库与字段规范

**集合与字段**以 [DATA-SCHEMA.md](DATA-SCHEMA.md) 为准（与规划文档对齐）。请在 CloudBase 控制台创建其中列出的集合，并为 userId、applyId、region、status 等字段建索引。
