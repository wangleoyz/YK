# CRM 业务集合创建报告

**环境ID**: cloud1-9glxfxp44fad9c36  
**创建时间**: 2026-03-07  
**创建状态**: ✅ 完成

---

## 一、集合创建概览

| 序号 | 集合名称 | 用途说明 | 状态 |
|------|---------|---------|------|
| 1 | student_categories | 学员分类（VIP、企业学员、个人学员等） | ✅ 已创建 |
| 2 | enterprise_customers | 企业客户（企业单位信息） | ✅ 已创建 |
| 3 | suppliers | 供应商（教材、设备、场地等供应商） | ✅ 已创建 |
| 4 | staff | 员工信息（销售、顾问等） | ✅ 已创建 |

---

## 二、集合详细结构

### 2.1 student_categories - 学员分类

**用途**: 学员分类管理，支持不同类型的学员标识和差异化服务

**字段说明**:
```javascript
{
  _id: 'category_id',
  name: 'VIP学员',           // 分类名称
  code: 'vip',               // 分类代码（唯一）
  description: 'VIP会员学员分类', // 分类描述
  discountRate: 0.9,         // 优惠折扣（0.9表示9折）
  priority: 1,               // 优先级（数字越大优先级越高）
  status: 1,                // 状态：0-禁用 1-启用
  color: '#FF6B6B',          // 分类显示颜色
  sortOrder: 1,             // 排序序号
  createTime: 1234567890,    // 创建时间戳
  updateTime: 1234567890,    // 更新时间戳
  isDeleted: 0               // 软删除标识
}
```

**索引配置**:
| 索引名称 | 字段 | 类型 | 用途 |
|---------|------|------|------|
| idx_name | name | 普通索引 | 按名称查询 |
| idx_status | status | 普通索引 | 按状态筛选 |
| idx_sortOrder | sortOrder | 普通索引 | 按排序序号查询 |

---

### 2.2 enterprise_customers - 企业客户

**用途**: 企业客户信息管理，支持企业批量报名和专属服务

**字段说明**:
```javascript
{
  _id: 'enterprise_id',
  name: '北京某某科技有限公司',     // 企业名称
  creditCode: '91110000123456789', // 统一社会信用代码（唯一）
  legalPerson: '张三',              // 法人代表
  contactPerson: '李四',             // 联系人
  phone: '13800138000',             // 联系电话
  email: 'contact@example.com',     // 联系邮箱
  address: '北京市朝阳区XX街道',     // 企业地址
  industry: '信息技术',              // 所属行业
  scale: '500-1000人',              // 企业规模
  salesId: 'staff_001',             // 负责销售ID
  advisorId: 'staff_002',           // 负责顾问ID
  contractStartDate: 1234567890,     // 合作开始时间
  contractEndDate: 1234567890,      // 合作结束时间
  creditLevel: 'A',                 // 信用等级：A/B/C
  paymentTerms: '月结',             // 付款方式
  notes: '重要企业客户',             // 备注信息
  status: 1,                        // 状态：0-禁用 1-启用
  createTime: 1234567890,           // 创建时间戳
  updateTime: 1234567890,           // 更新时间戳
  isDeleted: 0                      // 软删除标识
}
```

**索引配置**:
| 索引名称 | 字段 | 类型 | 用途 |
|---------|------|------|------|
| idx_name | name | 普通索引 | 按企业名称查询 |
| idx_creditCode | creditCode | 唯一索引 | 统一社会信用代码唯一性 |
| idx_status | status | 普通索引 | 按状态筛选 |
| idx_salesId | salesId | 普通索引 | 按负责销售查询 |

---

### 2.3 suppliers - 供应商

**用途**: 供应商信息管理，涵盖教材、设备、场地等各类供应商

**字段说明**:
```javascript
{
  _id: 'supplier_id',
  name: '北京某某教材出版社',         // 供应商名称
  code: 'SUP001',                   // 供应商代码（唯一）
  category: '教材',                  // 供应商分类：教材/设备/场地/其他
  contact: '王五',                  // 联系人
  phone: '13900139000',             // 联系电话
  email: 'wang@example.com',        // 联系邮箱
  address: '北京市海淀区XX路XX号',   // 供应商地址
  bankName: '中国工商银行',          // 开户银行
  bankAccount: '6222020200001234567', // 银行账号
  taxNo: '91110000987654321',      // 纳税人识别号
  contractNo: 'CONTRACT20260301',   // 合同编号
  contractStartDate: 1234567890,    // 合同开始时间
  contractEndDate: 1234567890,     // 合同结束时间
  creditLevel: 'B',                 // 信用等级：A/B/C/D
  paymentTerms: '月结',             // 付款方式
  deliveryPeriod: 7,                // 交付周期（天）
  minOrderAmount: 1000,             // 最小订单金额
  maxCreditLimit: 50000,            // 最大信用额度
  productRange: [                   // 供应产品范围
    '电工教材',
    '焊工教材'
  ],
  notes: '主要教材供应商',           // 备注信息
  status: 1,                        // 状态：0-禁用 1-启用
  createTime: 1234567890,           // 创建时间戳
  updateTime: 1234567890,           // 更新时间戳
  isDeleted: 0                      // 软删除标识
}
```

**索引配置**:
| 索引名称 | 字段 | 类型 | 用途 |
|---------|------|------|------|
| idx_name | name | 普通索引 | 按供应商名称查询 |
| idx_contact | contact | 普通索引 | 按联系人查询 |
| idx_status | status | 普通索引 | 按状态筛选 |
| idx_category | category | 普通索引 | 按供应商分类筛选 |

---

### 2.4 staff - 员工信息

**用途**: 员工信息管理，包含销售、顾问等角色

**字段说明**:
```javascript
{
  _id: 'staff_id',
  name: '张三',                 // 员工姓名
  phone: '13800138000',         // 手机号（唯一）
  email: 'zhangsan@example.com', // 邮箱
  idCard: '110101199001011234', // 身份证号
  gender: 1,                    // 性别：0-女 1-男
  avatar: '',                   // 头像URL
  type: 'sales',               // 员工类型：sales-销售/advisor-顾问/teacher-讲师/admin-管理
  department: '销售部',        // 所属部门
  position: '销售经理',        // 职位
  level: 3,                   // 职级：1-初级 2-中级 3-高级 4-专家
  status: 1,                  // 状态：0-离职 1-在职 2-休假
  hireDate: 1234567890,       // 入职时间
  birthDate: '1990-01-01',    // 出生日期
  address: '北京市朝阳区XX街道', // 住址
  emergencyContact: '李四',    // 紧急联系人
  emergencyPhone: '13900139000', // 紧急联系电话
  workPhone: '010-12345678',   // 工作电话
  workArea: ['北京市'],        // 负责区域（属地）
  targetSales: 100000,         // 销售目标（元）
  actualSales: 85000,          // 实际销售（元）
  targetStudentCount: 50,      // 招生目标（人）
  actualStudentCount: 42,       // 实际招生（人）
  commissionRate: 0.05,        // 提成比例
  baseSalary: 8000,           // 基本工资（元）
  skills: [                   // 技能标签
    '销售技巧',
    '客户维护'
  ],
  selfIntroduction: '',         // 自我介绍
  awards: [],                 // 获奖记录
  education: [                // 教育经历
    {
      school: 'XX大学',
      major: '市场营销',
      degree: '本科',
      startDate: '2008-09',
      endDate: '2012-06'
    }
  ],
  workExperience: [           // 工作经历
    {
      company: 'XX公司',
      position: '销售代表',
      startDate: '2012-07',
      endDate: '2016-12',
      description: '负责北京区域销售业务'
    }
  ],
  notes: '优秀销售',          // 备注信息
  createTime: 1234567890,     // 创建时间戳
  updateTime: 1234567890,     // 更新时间戳
  isDeleted: 0                // 软删除标识
}
```

**索引配置**:
| 索引名称 | 字段 | 类型 | 用途 |
|---------|------|------|------|
| idx_name | name | 普通索引 | 按姓名查询 |
| idx_type | type | 普通索引 | 按员工类型筛选 |
| idx_status | status | 普通索引 | 按状态筛选 |
| idx_phone | phone | 唯一索引 | 手机号唯一性 |
| idx_createTime | createTime | 倒序索引 | 按创建时间排序 |

---

## 三、公共字段规范

所有集合必须包含以下公共字段：

| 字段名 | 类型 | 必填 | 默认值 | 说明 |
|--------|------|------|--------|------|
| createTime | Number | 是 | 当前时间戳 | 创建时间 |
| updateTime | Number | 是 | 当前时间戳 | 更新时间 |
| isDeleted | Number | 是 | 0 | 软删除标识（0-未删除 1-已删除） |

**插入操作**: 必须自动附加这3个字段  
**更新操作**: 必须自动更新 `updateTime` 字段  
**删除操作**: 使用软删除，将 `isDeleted` 设为 1

---

## 四、业务关联关系

### 4.1 企业客户关联

```
enterprise_customers (企业客户)
  ├─ salesId → staff._id (负责销售)
  ├─ advisorId → staff._id (负责顾问)
  └─ → users.userId (关联企业学员)
```

### 4.2 供应商关联

```
suppliers (供应商)
  ├─ category → exam_types.category (供应考试类型相关产品)
  └─ → pay_orders.supplierId (关联采购订单)
```

### 4.3 员工关联

```
staff (员工)
  ├─ workArea → regions.regionCode (负责属地)
  ├─ (作为 salesId) → enterprise_customers (负责企业客户)
  ├─ (作为 advisorId) → users.advisorId (负责顾问学员)
  └─ → operate_logs.adminId (操作日志记录人)
```

### 4.4 学员分类关联

```
student_categories (学员分类)
  └─ → users.categoryId (学员归属分类)
```

---

## 五、使用示例

### 5.1 创建学员分类

```javascript
// 云函数调用
const result = await db.collection('student_categories').add({
  data: {
    name: 'VIP学员',
    code: 'vip',
    description: 'VIP会员学员分类',
    discountRate: 0.9,
    priority: 1,
    status: 1,
    color: '#FF6B6B',
    sortOrder: 1,
    createTime: Date.now(),
    updateTime: Date.now(),
    isDeleted: 0
  }
});
```

### 5.2 创建企业客户

```javascript
const result = await db.collection('enterprise_customers').add({
  data: {
    name: '北京某某科技有限公司',
    creditCode: '91110000123456789',
    legalPerson: '张三',
    contactPerson: '李四',
    phone: '13800138000',
    email: 'contact@example.com',
    address: '北京市朝阳区XX街道',
    industry: '信息技术',
    scale: '500-1000人',
    salesId: 'staff_001',
    advisorId: 'staff_002',
    contractStartDate: Date.now(),
    contractEndDate: Date.now() + 31536000000, // 一年后
    creditLevel: 'A',
    paymentTerms: '月结',
    notes: '重要企业客户',
    status: 1,
    createTime: Date.now(),
    updateTime: Date.now(),
    isDeleted: 0
  }
});
```

### 5.3 创建供应商

```javascript
const result = await db.collection('suppliers').add({
  data: {
    name: '北京某某教材出版社',
    code: 'SUP001',
    category: '教材',
    contact: '王五',
    phone: '13900139000',
    email: 'wang@example.com',
    address: '北京市海淀区XX路XX号',
    bankName: '中国工商银行',
    bankAccount: '6222020200001234567',
    taxNo: '91110000987654321',
    contractNo: 'CONTRACT20260301',
    contractStartDate: Date.now(),
    contractEndDate: Date.now() + 31536000000,
    creditLevel: 'B',
    paymentTerms: '月结',
    deliveryPeriod: 7,
    minOrderAmount: 1000,
    maxCreditLimit: 50000,
    productRange: ['电工教材', '焊工教材'],
    notes: '主要教材供应商',
    status: 1,
    createTime: Date.now(),
    updateTime: Date.now(),
    isDeleted: 0
  }
});
```

### 5.4 创建员工

```javascript
const result = await db.collection('staff').add({
  data: {
    name: '张三',
    phone: '13800138000',
    email: 'zhangsan@example.com',
    idCard: '110101199001011234',
    gender: 1,
    avatar: '',
    type: 'sales',
    department: '销售部',
    position: '销售经理',
    level: 3,
    status: 1,
    hireDate: Date.now(),
    birthDate: '1990-01-01',
    address: '北京市朝阳区XX街道',
    emergencyContact: '李四',
    emergencyPhone: '13900139000',
    workPhone: '010-12345678',
    workArea: ['北京市'],
    targetSales: 100000,
    actualSales: 85000,
    targetStudentCount: 50,
    actualStudentCount: 42,
    commissionRate: 0.05,
    baseSalary: 8000,
    skills: ['销售技巧', '客户维护'],
    selfIntroduction: '',
    awards: [],
    education: [
      {
        school: 'XX大学',
        major: '市场营销',
        degree: '本科',
        startDate: '2008-09',
        endDate: '2012-06'
      }
    ],
    workExperience: [
      {
        company: 'XX公司',
        position: '销售代表',
        startDate: '2012-07',
        endDate: '2016-12',
        description: '负责北京区域销售业务'
      }
    ],
    notes: '优秀销售',
    createTime: Date.now(),
    updateTime: Date.now(),
    isDeleted: 0
  }
});
```

---

## 六、控制台访问

### 数据库管理
- [数据库集合管理](https://tcb.cloud.tencent.com/dev?envId=cloud1-9glxfxp44fad9c36#/db/doc)
- [新建集合](https://tcb.cloud.tencent.com/dev?envId=cloud1-9glxfxp44fad9c36#/db/doc)

### 索引管理
- [集合索引配置](https://tcb.cloud.tencent.com/dev?envId=cloud1-9glxfxp44fad9c36#/db/index)

---

## 七、注意事项

1. **唯一性约束**:
   - `enterprise_customers.creditCode` - 统一社会信用代码必须唯一
   - `staff.phone` - 员工手机号必须唯一

2. **状态字段**:
   - 所有集合的 `status` 字段统一使用：0-禁用 1-启用
   - `staff.status` 特殊定义：0-离职 1-在职 2-休假

3. **员工类型**:
   - `sales` - 销售
   - `advisor` - 顾问
   - `teacher` - 讲师
   - `admin` - 管理

4. **供应商分类**:
   - `教材` - 教材供应商
   - `设备` - 设备供应商
   - `场地` - 场地供应商
   - `其他` - 其他供应商

5. **软删除**:
   - 删除操作必须将 `isDeleted` 设为 1
   - 查询时必须过滤 `isDeleted: 0` 的记录

---

**创建完成！** 🎉

4个CRM业务集合已成功创建并配置索引，系统现已支持学员分类、企业客户、供应商和员工信息的完整管理。
