# fn-master HTTP 触发器配置报告

**环境ID**: cloud1-9glxfxp44fad9c36  
**配置时间**: 2026-03-07  
**配置状态**: ✅ 完成

---

## 一、HTTP 触发器配置

| 配置项 | 值 |
|--------|-----|
| 云函数名称 | fn-master |
| 函数类型 | Event（事件型） |
| HTTP 访问路径 | /fn-master |
| API ID | b273cd4f-d811-4b78-9384-803afd8ccb1a |

---

## 二、访问方式

### 基础URL
```
https://cloud1-9glxfxp44fad9c36.service.tcloudbase.com/fn-master
```

### 完整访问URL
```
https://cloud1-9glxfxp44fad9c36-1408425721.ap-shanghai.app.tcloudbase.com/fn-master
```

---

## 三、请求示例

### 3.1 组织机构管理

#### 创建组织机构
```javascript
import axios from 'axios';

const response = await axios.post(
  'https://cloud1-9glxfxp44fad9c36.service.tcloudbase.com/fn-master',
  {
    action: 'createOrganization',
    data: {
      name: '北京分公司',
      type: 'branch',
      parentId: '',
      address: '北京市朝阳区XX街道',
      phone: '010-12345678',
      contact: '张三',
      status: 1
    }
  },
  {
    headers: {
      'Content-Type': 'application/json',
      'authorization': 'Bearer ' + adminToken
    }
  }
);

// 返回格式
{
  code: 200,
  msg: '操作成功',
  data: {
    _id: 'org_001',
    // ... 组织机构信息
  },
  timestamp: 1234567890
}
```

#### 查询组织机构树
```javascript
const response = await axios.post(
  'https://cloud1-9glxfxp44fad9c36.service.tcloudbase.com/fn-master',
  {
    action: 'listOrganizations',
    params: {
      type: 'branch',
      status: 1
    }
  },
  {
    headers: {
      'Content-Type': 'application/json',
      'authorization': 'Bearer ' + adminToken
    }
  }
);
```

### 3.2 员工管理

#### 创建员工
```javascript
const response = await axios.post(
  'https://cloud1-9glxfxp44fad9c36.service.tcloudbase.com/fn-master',
  {
    action: 'createStaff',
    data: {
      name: '张三',
      phone: '13800138000',
      email: 'zhangsan@example.com',
      type: 'sales',
      department: '销售部',
      position: '销售经理',
      status: 1,
      hireDate: Date.now(),
      workArea: ['北京市'],
      targetSales: 100000,
      commissionRate: 0.05,
      baseSalary: 8000
    }
  },
  {
    headers: {
      'Content-Type': 'application/json',
      'authorization': 'Bearer ' + adminToken
    }
  }
);
```

#### 查询员工列表
```javascript
const response = await axios.post(
  'https://cloud1-9glxfxp44fad9c36.service.tcloudbase.com/fn-master',
  {
    action: 'listStaff',
    params: {
      type: 'sales',
      status: 1,
      page: 1,
      pageSize: 20
    }
  },
  {
    headers: {
      'Content-Type': 'application/json',
      'authorization': 'Bearer ' + adminToken
    }
  }
);
```

### 3.3 学员分类管理

#### 创建学员分类
```javascript
const response = await axios.post(
  'https://cloud1-9glxfxp44fad9c36.service.tcloudbase.com/fn-master',
  {
    action: 'createStudentCategory',
    data: {
      name: 'VIP学员',
      code: 'vip',
      description: 'VIP会员学员分类',
      discountRate: 0.9,
      priority: 1,
      color: '#FF6B6B',
      sortOrder: 1,
      status: 1
    }
  },
  {
    headers: {
      'Content-Type': 'application/json',
      'authorization': 'Bearer ' + adminToken
    }
  }
);
```

### 3.4 企业客户管理

#### 创建企业客户
```javascript
const response = await axios.post(
  'https://cloud1-9glxfxp44fad9c36.service.tcloudbase.com/fn-master',
  {
    action: 'createEnterpriseCustomer',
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
      contractEndDate: Date.now() + 31536000000,
      creditLevel: 'A',
      paymentTerms: '月结',
      status: 1
    }
  },
  {
    headers: {
      'Content-Type': 'application/json',
      'authorization': 'Bearer ' + adminToken
    }
  }
);
```

### 3.5 供应商管理

#### 创建供应商
```javascript
const response = await axios.post(
  'https://cloud1-9glxfxp44fad9c36.service.tcloudbase.com/fn-master',
  {
    action: 'createSupplier',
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
      creditLevel: 'B',
      paymentTerms: '月结',
      deliveryPeriod: 7,
      status: 1
    }
  },
  {
    headers: {
      'Content-Type': 'application/json',
      'authorization': 'Bearer ' + adminToken
    }
  }
);
```

---

## 四、支持的 Action 列表

### 4.1 组织机构管理
| Action | 说明 | 是否需要管理员权限 |
|--------|------|-------------------|
| createOrganization | 创建组织机构 | ✅ 是 |
| updateOrganization | 更新组织机构 | ✅ 是 |
| deleteOrganization | 删除组织机构 | ✅ 是 |
| getOrganization | 查询组织机构详情 | ✅ 是 |
| listOrganizations | 查询组织机构列表 | ✅ 是 |

### 4.2 员工管理
| Action | 说明 | 是否需要管理员权限 |
|--------|------|-------------------|
| createStaff | 创建员工 | ✅ 是 |
| updateStaff | 更新员工信息 | ✅ 是 |
| deleteStaff | 删除员工 | ✅ 是 |
| getStaff | 查询员工详情 | ✅ 是 |
| listStaff | 查询员工列表 | ✅ 是 |

### 4.3 学员分类管理
| Action | 说明 | 是否需要管理员权限 |
|--------|------|-------------------|
| createStudentCategory | 创建学员分类 | ✅ 是 |
| updateStudentCategory | 更新学员分类 | ✅ 是 |
| deleteStudentCategory | 删除学员分类 | ✅ 是 |
| getStudentCategory | 查询学员分类详情 | ✅ 是 |
| listStudentCategories | 查询学员分类列表 | ✅ 是 |

### 4.4 企业客户管理
| Action | 说明 | 是否需要管理员权限 |
|--------|------|-------------------|
| createEnterpriseCustomer | 创建企业客户 | ✅ 是 |
| updateEnterpriseCustomer | 更新企业客户 | ✅ 是 |
| deleteEnterpriseCustomer | 删除企业客户 | ✅ 是 |
| getEnterpriseCustomer | 查询企业客户详情 | ✅ 是 |
| listEnterpriseCustomers | 查询企业客户列表 | ✅ 是 |

### 4.5 供应商管理
| Action | 说明 | 是否需要管理员权限 |
|--------|------|-------------------|
| createSupplier | 创建供应商 | ✅ 是 |
| updateSupplier | 更新供应商 | ✅ 是 |
| deleteSupplier | 删除供应商 | ✅ 是 |
| getSupplier | 查询供应商详情 | ✅ 是 |
| listSuppliers | 查询供应商列表 | ✅ 是 |

---

## 五、错误处理

### 5.1 权限不足
```javascript
{
  code: 401,
  msg: '未授权访问',
  data: null,
  timestamp: 1234567890
}
```

### 5.2 参数错误
```javascript
{
  code: 400,
  msg: '参数错误：手机号格式不正确',
  data: null,
  timestamp: 1234567890
}
```

### 5.3 业务错误
```javascript
{
  code: 422,
  msg: '该手机号已被使用',
  data: null,
  timestamp: 1234567890
}
```

---

## 六、小程序端调用

小程序端也可以通过云函数调用方式使用 fn-master：

```javascript
// 小程序端调用
wx.cloud.callFunction({
  name: 'fn-master',
  data: {
    action: 'listStaff',
    params: {
      type: 'sales',
      status: 1,
      page: 1,
      pageSize: 20
    }
  },
  success: (res) => {
    console.log('员工列表:', res.result.data);
  },
  fail: (err) => {
    console.error('调用失败:', err);
  }
});
```

---

## 七、控制台访问

### HTTP 触发器管理
- [HTTP 服务管理](https://tcb.cloud.tencent.com/dev?envId=cloud1-9glxfxp44fad9c36#/http)

### 云函数管理
- [函数详情](https://tcb.cloud.tencent.com/dev?envId=cloud1-9glxfxp44fad9c36#/functions/detail/fn-master)

### 触发器配置
- [触发器管理](https://tcb.cloud.tencent.com/dev?envId=cloud1-9glxfxp44fad9c36#/functions/trigger/fn-master)

---

## 八、测试验证

### 测试命令
```bash
# 测试组织机构创建
curl -X POST https://cloud1-9glxfxp44fad9c36.service.tcloudbase.com/fn-master \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer admin-token-placeholder" \
  -d '{"action":"listOrganizations"}'

# 测试员工查询
curl -X POST https://cloud1-9glxfxp44fad9c36.service.tcloudbase.com/fn-master \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer admin-token-placeholder" \
  -d '{"action":"listStaff","params":{"type":"sales","page":1,"pageSize":20}}'
```

---

**配置完成！** 🎉

fn-master 云函数的 HTTP 触发器已成功配置，现在可以通过 HTTP 方式调用主数据管理相关的所有功能。
