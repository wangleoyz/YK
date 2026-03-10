# CloudBase 环境初始化报告

**初始化时间**: 2026-03-07  
**环境 ID**: cloud1-9glxfxp44fad9c36  
**初始化状态**: ✅ 完成

---

## 📊 数据库集合状态

### ✅ 已创建的数据库集合 (16个)

| 序号 | 集合名称 | 文档数量 | 存储空间 | 索引数量 | 说明 |
|------|-----------|-----------|-----------|-----------|------|
| 1 | users | 0 | 0 | 6 | 学员/管理员信息 |
| 2 | exam_types | 13 | 4,954 | 2 | 报考种类与等级 |
| 3 | exam_packages | 17 | 5,962 | 2 | 报名套餐 |
| 4 | exam_applies | 0 | 0 | 2 | 报名记录 |
| 5 | pay_orders | 0 | 0 | 2 | 支付订单 |
| 6 | refund_orders | 0 | 0 | 2 | 退款记录 |
| 7 | upload_files | 0 | 0 | 2 | 上传资料 |
| 8 | exam_notices | 0 | 0 | 2 | 考试通知 |
| 9 | admissions | 0 | 0 | 2 | 准考证 |
| 10 | scores | 0 | 0 | 2 | 成绩记录 |
| 11 | certificates | 0 | 0 | 2 | 证书 |
| 12 | invoices | 0 | 0 | 2 | 发票 |
| 13 | operate_logs | 0 | 0 | 2 | 操作日志 |
| 14 | regions | 0 | 0 | 2 | 属地配置 |
| 15 | sys_config | 0 | 0 | 2 | 系统配置 |
| 16 | sms_codes | 1 | 134 | 2 | 短信验证码 |

---

## 🔍 索引配置详情

### users 集合索引
- ✅ idx_openid (唯一索引)
- ✅ idx_phone (唯一索引)
- ✅ idx_region (普通索引)
- ✅ idx_role (普通索引)

### exam_applies 集合索引
- ✅ idx_userId (普通索引)
- ✅ idx_status (普通索引)
- ✅ idx_region (普通索引)
- ✅ idx_applyTime (降序索引)
- ✅ idx_userId_status (复合索引)

### pay_orders 集合索引
- ✅ idx_userId (普通索引)
- ✅ idx_applyId (普通索引)
- ✅ idx_payStatus (普通索引)
- ✅ idx_orderNo (唯一索引)
- ✅ idx_payTime (降序索引)

### upload_files 集合索引
- ✅ idx_userId (普通索引)
- ✅ idx_applyId (普通索引)
- ✅ idx_auditResult (普通索引)
- ✅ idx_uploadTime (降序索引)

### scores 集合索引
- ✅ idx_applyId (唯一索引)
- ✅ idx_isPass (普通索引)
- ✅ idx_inputTime (降序索引)

### certificates 集合索引
- ✅ idx_applyId (唯一索引)
- ✅ idx_certNo (唯一索引)
- ✅ idx_issueTime (降序索引)

### invoices 集合索引
- ✅ idx_userId (普通索引)
- ✅ idx_payOrderId (普通索引)
- ✅ idx_status (普通索引)
- ✅ idx_createTime (降序索引)

### admissions 集合索引
- ✅ idx_applyId (唯一索引)
- ✅ idx_admissionNo (唯一索引)
- ✅ idx_printStatus (普通索引)

---

## 📁 云存储目录状态

### ✅ 已创建的存储目录 (4个)

| 序号 | 目录路径 | 用途 | 状态 |
|------|---------|------|------|
| 1 | photos/ | 证件照存储 | ✅ 已创建 |
| 2 | files/ | 通用文件存储 | ✅ 已创建 |
| 3 | certificates/ | 证书文件存储 | ✅ 已创建 |
| 4 | admissions/ | 准考证文件存储 | ✅ 已创建 |

**存储配置**: 私有权限（需要通过云函数访问，不支持公开访问）

---

## 📋 数据规范说明

### 基础字段（所有集合）
所有集合文档均包含以下基础字段：
- `_id`: string - 主键，自动生成
- `createTime`: serverDate - 创建时间
- `updateTime`: serverDate - 更新时间
- `isDeleted`: number - 0=正常 1=已删除（软删除）

### 数据类型规范
- **金额类型**: 使用数值类型，保留2位小数
- **状态类型**: 使用数字枚举，见下方状态表

### 状态枚举定义

#### exam_applies.status (报名状态)
- 0 = 待预审
- 1 = 预审通过
- 2 = 已付款
- 3 = 审核通过
- 4 = 审核不通过/预审失败

#### pay_orders.payStatus (支付状态)
- 0 = 未支付
- 1 = 已支付

#### upload_files.auditResult (审核结果)
- 0 = 待审核
- 1 = 通过
- 2 = 不通过

#### refund_orders.auditStatus (退款审核状态)
- 0 = 待审批
- 1 = 已同意
- 2 = 已拒绝

#### invoices.status (发票状态)
- 0 = 待开票
- 1 = 已开票
- 2 = 失败

---

## 🔗 CloudBase 控制台访问链接

### 数据库管理
- [文档型数据库](https://tcb.cloud.tencent.com/dev?envId=cloud1-9glxfxp44fad9c36#/db/doc)
- [集合列表](https://tcb.cloud.tencent.com/dev?envId=cloud1-9glxfxp44fad9c36#/db/doc/collection)

### 云存储管理
- [云存储控制台](https://tcb.cloud.tencent.com/dev?envId=cloud1-9glxfxp44fad9c36#/storage)

### 云函数管理
- [云函数列表](https://tcb.cloud.tencent.com/dev?envId=cloud1-9glxfxp44fad9c36#/scf)

### 环境配置
- [环境设置](https://tcb.cloud.tencent.com/dev?envId=cloud1-9glxfxp44fad9c36#/env)

---

## ✅ 后续建议

1. **数据初始化**
   - 使用数据初始化工具导入考试类型、套餐等基础数据
   - 参考 `DATA-INIT.md` 进行初始数据配置

2. **云函数部署**
   - 部署管理端云函数：admin-api, fn-user, fn-apply, fn-pay, fn-exam
   - 确保云函数运行时选择正确（Node.js 16.x）

3. **安全规则配置**
   - 配置数据库集合的安全规则，确保权限正确
   - 配置云存储的安全规则，控制访问权限

4. **测试验证**
   - 测试学员注册、报名、支付等核心流程
   - 验证数据写入、查询、更新功能正常

---

**初始化完成！系统已准备就绪，可以开始业务开发。**
