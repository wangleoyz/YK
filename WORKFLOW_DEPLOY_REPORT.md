# 工作流与云函数部署报告

**环境ID**: cloud1-9glxfxp44fad9c36  
**部署时间**: 2026-03-07  
**部署状态**: ✅ 完成

---

## 一、数据库集合创建与索引配置

### 1.1 新增集合（3个）

| 序号 | 集合名称 | 用途说明 | 状态 |
|------|---------|---------|------|
| 1 | process_templates | 流程模板配置（报名、审核、考试等流程定义） | ✅ 已创建 |
| 2 | process_instances | 流程实例（学员报名的实际流程执行记录） | ✅ 已创建 |
| 3 | organizations | 组织机构（属地、部门、培训机构管理） | ✅ 已创建 |

### 1.2 索引配置

#### process_instances 集合索引

| 索引名称 | 字段 | 类型 | 用途 |
|---------|------|------|------|
| idx_applyId | applyId | 普通索引 | 根据报名ID查询流程实例 |
| idx_templateId | templateId | 普通索引 | 根据模板ID查询流程实例 |
| idx_status | status | 普通索引 | 根据流程状态筛选 |
| idx_createTime | createTime | 倒序索引 | 按创建时间排序查询 |

---

## 二、云函数部署/更新

### 2.1 新增云函数（2个）

| 序号 | 函数名称 | 函数类型 | 运行时 | 超时时间 | 状态 |
|------|---------|---------|--------|---------|------|
| 1 | fn-workflow | Event | Nodejs18.15 | 60s | ✅ 已创建 |
| 2 | fn-master | Event | Nodejs18.15 | 60s | ✅ 已创建 |

### 2.2 更新云函数代码（2个）

| 序号 | 函数名称 | 更新内容 | 状态 |
|------|---------|---------|------|
| 1 | fn-audit | 资料审核逻辑、common模块集成 | ✅ 已更新 |
| 2 | fn-pay | 支付逻辑、回调处理、common模块集成 | ✅ 已更新 |

### 2.3 common公共模块

**位置**: `cloudfunctions/common/index.js`

**包含功能**:
- ✅ `ok(data)` - 统一成功响应
- ✅ `fail(msg, code)` - 统一错误响应
- ✅ `parseEvent(event)` - 事件解析（兼容HTTP/云函数调用）
- ✅ `verifyToken(authHeader, cloudContext)` - Token验证
- ✅ `requireAdmin(authHeader, cloudContext, parsed)` - 管理员权限验证
- ✅ `writeOperateLog(db, doc)` - 操作日志记录

**writeOperateLog 使用示例**:
```javascript
const { writeOperateLog } = require('../common');

await writeOperateLog(db, {
  adminId: 'admin',
  adminName: '李老师',
  module: '报名审核',
  action: '审核通过',
  targetId: 'apply_123',
  targetDesc: '张三 - 电工五级',
  before: { status: 1 },
  after: { status: 2 },
  ip: '192.168.1.100',
  time: Date.now()
});
```

---

## 三、云函数职责说明

### 3.1 fn-workflow - 工作流引擎

**核心功能**:
- 流程模板管理（创建、更新、删除流程模板）
- 流程实例管理（启动、推进、终止流程实例）
- 节点执行器（自动节点、审批节点）
- 流程状态查询与统计

**数据集合**:
- `process_templates` - 流程模板定义
- `process_instances` - 流程实例执行记录

**主要Action**:
```javascript
// 模板管理
- createTemplate: 创建流程模板
- updateTemplate: 更新流程模板
- deleteTemplate: 删除流程模板
- getTemplate: 查询流程模板详情
- listTemplates: 查询流程模板列表

// 实例管理
- startInstance: 启动流程实例
- advanceInstance: 推进流程实例（完成当前节点）
- terminateInstance: 终止流程实例
- getInstance: 查询流程实例详情
- listInstances: 查询流程实例列表
```

### 3.2 fn-master - 主数据管理

**核心功能**:
- 组织机构管理（属地、部门、培训机构）
- 考试类型与套餐配置
- 系统配置管理
- 主数据字典维护

**数据集合**:
- `organizations` - 组织机构信息
- `exam_types` - 考试类型
- `exam_packages` - 考试套餐
- `sys_config` - 系统配置
- `regions` - 属地配置

**主要Action**:
```javascript
// 组织机构管理
- createOrganization: 创建组织机构
- updateOrganization: 更新组织机构
- deleteOrganization: 删除组织机构
- getOrganization: 查询组织机构详情
- listOrganizations: 查询组织机构树

// 考试配置
- createExamType: 创建考试类型
- updateExamType: 更新考试类型
- deleteExamType: 删除考试类型
- createExamPackage: 创建考试套餐
- updateExamPackage: 更新考试套餐
- deleteExamPackage: 删除考试套餐
```

### 3.3 fn-audit - 资料审核（已更新）

**核心功能**:
- 上传资料审核（初审、复审）
- 审核规则配置
- 审核结果通知
- 审核历史记录

**数据集合**:
- `upload_files` - 上传资料
- `audit_rules` - 审核规则
- `process_instances` - 流程实例（集成工作流）

**主要Action**:
```javascript
// 审核操作
- auditUpload: 审核上传资料
- batchAudit: 批量审核
- getAuditHistory: 查询审核历史
- setAuditRule: 配置审核规则
```

### 3.4 fn-pay - 支付管理（已更新）

**核心功能**:
- 创建支付订单（微信支付、支付宝）
- 支付回调处理
- 支付状态查询
- 退款处理
- 发票管理

**数据集合**:
- `pay_orders` - 支付订单
- `refund_orders` - 退款记录
- `invoices` - 发票
- `process_instances` - 流程实例（集成工作流）

**主要Action**:
```javascript
// 支付操作
- createOrder: 创建支付订单
- handleCallback: 处理支付回调
- queryOrder: 查询支付状态
- createRefund: 创建退款
- handleRefundCallback: 处理退款回调
```

---

## 四、工作流集成架构

### 4.1 报名流程示例

```
学员报名 (fn-apply)
  ↓
创建流程实例 (fn-workflow.startInstance)
  ↓
资料上传 (fn-upload)
  ↓
资料审核 (fn-audit) → 推进流程
  ↓
支付报名费 (fn-pay) → 推进流程
  ↓
生成准考证 (fn-exam) → 推进流程
  ↓
参加考试 (fn-exam)
  ↓
成绩录入 (fn-exam) → 推进流程
  ↓
颁发证书 (fn-certificate) → 推进流程
  ↓
流程完成
```

### 4.2 工作流数据结构

#### process_templates（流程模板）
```javascript
{
  _id: 'template_001',
  name: '标准报名流程',
  description: '学员报名的标准流程',
  status: 1, // 0:禁用 1:启用
  nodes: [
    {
      nodeId: 'node_001',
      nodeName: '资料上传',
      nodeType: 'manual', // manual:人工, auto:自动
      handler: 'fn-upload',
      nextNodes: ['node_002']
    },
    {
      nodeId: 'node_002',
      nodeName: '资料审核',
      nodeType: 'manual',
      handler: 'fn-audit',
      nextNodes: ['node_003', 'node_009'] // 通过:node_003, 拒绝:node_009
    },
    // ... 更多节点
  ],
  createTime: Date.now(),
  updateTime: Date.now(),
  isDeleted: 0
}
```

#### process_instances（流程实例）
```javascript
{
  _id: 'instance_001',
  instanceId: 'instance_001',
  templateId: 'template_001',
  applyId: 'apply_123',
  userId: 'user_001',
  currentNodeId: 'node_005',
  status: 2, // 0:未开始 1:进行中 2:已完成 3:已终止
  nodesStatus: {
    'node_001': { status: 2, completeTime: timestamp },
    'node_002': { status: 2, completeTime: timestamp, result: 'pass' },
    // ...
  },
  startTime: timestamp,
  endTime: timestamp,
  createTime: timestamp,
  updateTime: timestamp,
  isDeleted: 0
}
```

---

## 五、部署验证

### 5.1 数据库集合验证

```bash
# 检查集合是否存在
db.getCollectionNames()
# 应包含: process_templates, process_instances, organizations
```

### 5.2 云函数验证

```bash
# 检查函数列表
tcb functions list
# 应包含: fn-workflow, fn-master, fn-audit, fn-pay
```

### 5.3 HTTP访问路径

| 云函数 | 访问路径 |
|--------|---------|
| fn-workflow | https://cloud1-9glxfxp44fad9c36.service.tcloudbase.com/fn-workflow |
| fn-master | https://cloud1-9glxfxp44fad9c36.service.tcloudbase.com/fn-master |
| fn-audit | https://cloud1-9glxfxp44fad9c36.service.tcloudbase.com/fn-audit |
| fn-pay | https://cloud1-9glxfxp44fad9c36.service.tcloudbase.com/fn-pay |

---

## 六、下一步操作

1. ✅ 数据库集合创建
2. ✅ 数据库索引配置
3. ✅ 云函数创建/更新
4. ✅ 公共模块集成
5. ⏳ 工作流模板配置（待进行）
6. ⏳ 组织机构数据初始化（待进行）
7. ⏳ 前端接口联调（待进行）
8. ⏳ 完整流程测试（待进行）

---

## 七、注意事项

1. **工作流引擎**:
   - fn-workflow 提供流程编排能力，需要先配置模板才能启动实例
   - 流程实例与报名记录通过 applyId 关联
   - 每个流程节点完成后需要调用 advanceInstance 推进流程

2. **操作日志**:
   - 所有重要操作都应调用 writeOperateLog 记录
   - 日志包含操作人、操作时间、变更前后数据等信息
   - 用于审计追溯和问题排查

3. **权限控制**:
   - 管理端接口需要验证 adminToken
   - 学员端接口通过小程序 OPENID 自动鉴权
   - 敏感操作需要管理员权限

4. **性能优化**:
   - 流程实例查询使用索引
   - 定期清理已完成的流程实例
   - 监控云函数执行时间和并发数

---

**部署完成！** 🎉

工作流引擎、主数据管理和审核支付模块已成功部署，系统具备了完整的流程编排和管理能力。
