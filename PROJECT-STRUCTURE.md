# 益康项目结构说明

## 前端微信小程序端目录确认

| 路径 | 用途 |
|------|------|
| **D:\yikangpro** | **学员端源码**（UniApp 工程）。含 `src/pages.json`、`src/manifest.json`、Vue/UniApp 源码。在此目录开发、编译。 |
| **D:\yikangpro\dist\dev\mp-weixin** | **微信小程序编译输出**。由 UniApp 编译生成，含 .wxml、.wxss、project.config.json 等。用微信开发者工具打开此目录进行预览/上传。 |

结论：开发与修改在 **D:\yikangpro**；预览/发布小程序时打开 **D:\yikangpro\dist\dev\mp-weixin**。

---

## 云函数情况确认

云函数已在本仓库实现，采用**方案 A**（云函数与管理端同仓）。

- **位置**：`d:\yikangpro-admin\cloudfunctions\`
- **配置**：根目录 [cloudbase.json](cloudbase.json)，环境 `cloud1-9glxfxp44fad9c36`
- **模块**：fn-user、fn-apply、fn-pay、fn-audit、fn-admin、fn-exam、fn-stat、fn-invoice（共 8 个）
- **说明**：详见 [cloudfunctions/README.md](cloudfunctions/README.md)

部署方式二选一：CloudBase CLI（`cloudbase deploy functions`）或把 `cloudfunctions` 拷到 D:\yikangpro 下用微信开发者工具上传。

---

## 功能规划与实现对齐

与《益康管理系统 V1.0（2026）》规划保持一致：

| 规划模块 | 云函数 | 已实现接口/能力 |
|----------|--------|------------------|
| 用户 | fn-user | 微信登录占位、获取/更新个人信息 |
| 报名 | fn-apply | 种类/套餐列表、预审（禁止高报低/补考资格）、创建报名、报名列表 |
| 支付 | fn-pay | 创建订单、支付参数占位、回调占位、退款规则引擎、退款申请、订单列表 |
| 审核 | fn-audit | 上传记录、临时链接、待审核列表、单个/批量审核 |
| 系统 | fn-admin | 属地列表、系统配置 GET/POST（需管理员 Token） |
| 考务 | fn-exam | 考试通知列表、成绩列表 |
| 统计 | fn-stat | 看板统计、每日报名趋势（需管理员 Token） |
| 发票 | fn-invoice | 发票申请、发票列表 |

管理端（Next.js）已对接：首页看板、报名列表、资料审核列表及审核操作；接口与云函数路径、字段与 [cloudfunctions/DATA-SCHEMA.md](cloudfunctions/DATA-SCHEMA.md) 一致。
