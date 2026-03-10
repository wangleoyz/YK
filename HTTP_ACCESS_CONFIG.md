# 云函数HTTP访问路径配置报告

**环境ID**: cloud1-9glxfxp44fad9c36  
**配置时间**: 2026-03-07  
**配置状态**: ✅ 完成

---

## 一、HTTP访问路径配置详情

| 序号 | 云函数名称 | 访问路径 | API ID | 状态 |
|------|-----------|---------|--------|------|
| 1 | fn-user | /fn-user | f8c37b86-c494-4f83-b404-77f87be9ffd0 | ✅ 已创建 |
| 2 | fn-apply | /fn-apply | b053570a-bcec-4dff-b24a-b4c3929545f7 | ✅ 已创建 |
| 3 | fn-pay | /fn-pay | 7d788c55-cf17-4dd2-9a9b-e25aa6273945 | ✅ 已创建 |
| 4 | fn-audit | /fn-audit | 9aee8bb5-a3b4-4d9b-beb7-566e6ff9057c | ✅ 已创建 |
| 5 | fn-admin | /fn-admin | b1a649b4-e59d-43cd-bf9f-b199e11ba0cb | ✅ 已创建 |
| 6 | fn-exam | /fn-exam | 8349b885-1e54-42fd-b66f-90e78614fe40 | ✅ 已创建 |
| 7 | fn-stat | /fn-stat | a72d06a5-5f9a-41a7-a67c-370312200031 | ✅ 已创建 |
| 8 | fn-invoice | /fn-invoice | 328704c9-074f-4f77-9c44-dc6390eb92ff | ✅ 已创建 |

---

## 二、云函数职责说明

### 1. fn-user - 用户管理
- 登录认证（小程序登录、PC端登录）
- 用户信息查询与更新
- Token验证与刷新

### 2. fn-apply - 报名管理
- 考试报名创建
- 报名状态查询
- 报名信息修改

### 3. fn-pay - 支付管理
- 创建支付订单
- 支付回调处理
- 支付状态查询
- 退款处理

### 4. fn-audit - 资料审核
- 上传资料审核
- 审核结果通知
- 审核规则配置

### 5. fn-admin - 管理端功能
- 管理员登录认证
- 考试类型管理
- 考试套餐管理
- 用户管理

### 6. fn-exam - 考试管理
- 考试安排管理
- 考试通知发布
- 成绩录入
- 准考证生成

### 7. fn-stat - 统计分析
- 报名统计
- 支付统计
- 考试通过率统计
- 数据报表生成

### 8. fn-invoice - 发票管理
- 发票申请创建
- 发票审批
- 发票下载
- 发票状态查询

---

## 三、访问方式

### 基础URL格式
```
https://<环境ID>.service.tcloudbase.com/<访问路径>
```

### 示例
- 用户登录: `https://cloud1-9glxfxp44fad9c36.service.tcloudbase.com/fn-user`
- 创建报名: `https://cloud1-9glxfxp44fad9c36.service.tcloudbase.com/fn-apply`
- 支付订单: `https://cloud1-9glxfxp44fad9c36.service.tcloudbase.com/fn-pay`

### 请求方式
- **方法**: POST（推荐）/ GET
- **Content-Type**: application/json
- **认证**: 通过 headers.authorization 传递Token（管理端API）

### 请求示例（PC端）
```javascript
import axios from 'axios';

// 调用云函数
const response = await axios.post(
  'https://cloud1-9glxfxp44fad9c36.service.tcloudbase.com/fn-admin',
  {
    action: 'login',
    username: 'admin',
    password: '123456'
  },
  {
    headers: {
      'Content-Type': 'application/json',
      'authorization': token // 管理端API需要
    }
  }
);
```

### 请求示例（小程序端）
```javascript
// 小程序端使用云函数调用（推荐）
wx.cloud.callFunction({
  name: 'fn-user',
  data: {
    action: 'login'
  }
});
```

---

## 四、测试验证

### 测试命令（使用curl）
```bash
# 测试 fn-user
curl -X POST https://cloud1-9glxfxp44fad9c36.service.tcloudbase.com/fn-user \
  -H "Content-Type: application/json" \
  -d '{"action":"test"}'

# 测试 fn-admin
curl -X POST https://cloud1-9glxfxp44fad9c36.service.tcloudbase.com/fn-admin \
  -H "Content-Type: application/json" \
  -d '{"action":"test"}'
```

---

## 五、管理控制台访问

### 云函数管理
- [函数列表](https://tcb.cloud.tencent.com/dev?envId=cloud1-9glxfxp44fad9c36#/functions)
- [HTTP服务管理](https://tcb.cloud.tencent.com/dev?envId=cloud1-9glxfxp44fad9c36#/http)

### 监控与日志
- [函数日志](https://tcb.cloud.tencent.com/dev?envId=cloud1-9glxfxp44fad9c36#/functions/logs)
- [调用监控](https://tcb.cloud.tencent.com/dev?envId=cloud1-9glxfxp44fad9c36#/monitor)

---

## 六、注意事项

1. **权限控制**: 
   - 管理端API（fn-admin等）需要验证Token
   - 学员端API（fn-user、fn-apply等）在小程序端通过云函数调用自动鉴权

2. **性能优化**:
   - 合理设置函数超时时间
   - 关注函数并发限制
   - 监控冷启动时间

3. **安全建议**:
   - 生产环境启用HTTPS
   - 设置请求频率限制
   - 定期审计访问日志

4. **域名配置**:
   - 当前使用默认域名（.service.tcloudbase.com）
   - 建议配置自定义域名提升品牌形象

---

## 七、下一步操作

1. ✅ 数据库集合创建已完成
2. ✅ 数据库索引创建已完成
3. ✅ 云存储目录创建已完成
4. ✅ 云函数HTTP访问路径配置已完成
5. ⏳ 云函数代码部署（待进行）
6. ⏳ 业务逻辑测试（待进行）
7. ⏳ 前端接口联调（待进行）

---

**配置完成！** 🎉

所有8个云函数的HTTP访问路径已成功创建并关联。您现在可以通过HTTP方式调用这些云函数，或者在小程序端使用 `wx.cloud.callFunction` 进行调用。
