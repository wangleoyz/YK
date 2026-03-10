# 下一步：先做后端还是前端？——建议与具体动作

## 建议结论：**先做后端，再联调前端**

原因简要说明：

- 云函数代码已在本地写好，但**尚未部署**到 CloudBase，管理端和学员端目前都拿不到真实数据。
- 前端（管理端 Next.js、学员端 UniApp）已经具备对接能力：管理端有 API 封装和页面占位，学员端可在 D:\yikangpro 里按接口开发。若后端未就绪，前端只能继续用 Mock 或空数据，无法验证真实流程。
- 先让后端「可调通」：建库、部署云函数、开通 HTTP 触发器后，管理端即可用真实接口；学员端再用 `wx.cloud.callFunction` 调同一批云函数，前后端功能规划一致、数据字段已对齐（见 [cloudfunctions/DATA-SCHEMA.md](cloudfunctions/DATA-SCHEMA.md)），联调成本更低。

因此建议顺序：**先完成后端部署与基础数据准备 → 再管理端联调 → 再学员端对接与页面开发**。

---

## 每一步需要做的动作（供你确认与沟通）

### 第一步：CloudBase 控制台——建库与存储（你本人在控制台操作）

| 动作 | 说明 |
|------|------|
| 1.1 创建集合 | 在环境 `cloud1-9glxfxp44fad9c36` 的数据库中，按 [cloudfunctions/DATA-SCHEMA.md](cloudfunctions/DATA-SCHEMA.md) 创建集合：users, exam_types, exam_packages, exam_applies, pay_orders, refund_orders, upload_files, exam_notices, admissions, scores, certificates, invoices, operate_logs, regions, sys_config。 |
| 1.2 建索引 | 对常用查询字段建索引：如 users(openid)、exam_applies(userId, status, region, applyTime)、pay_orders(userId, payStatus)、upload_files(applyId) 等，按实际查询习惯补全。 |
| 1.3 云存储目录 | 在云存储中创建：photos/、files/、certificates/、admissions/，权限设为私有。 |

完成第一步后，云函数读写才有目标集合；上传文件才会落到约定目录。

### 第二步：部署云函数并开通 HTTP 触发器（你本人在本地/控制台操作）

| 动作 | 说明 |
|------|------|
| 2.1 安装并登录 CloudBase CLI | 本地执行：`npm i -g @cloudbase/cli`，再 `cloudbase login`，关联环境 `cloud1-9glxfxp44fad9c36`。 |
| 2.2 部署云函数 | 详见 **[DEPLOY-GUIDE.md](DEPLOY-GUIDE.md)**：方式一用 CloudBase CLI 在项目根目录执行 `cloudbase deploy functions`；方式二把 `cloudfunctions` 拷到 `D:\yikangpro\dist\dev\mp-weixin\cloudfunctions` 后用微信开发者工具右键上传。 |
| 2.3 开通 HTTP 触发器 | 在 CloudBase 控制台为需要被**管理端**调用的云函数（如 fn-stat、fn-apply、fn-audit、fn-admin 等）开通 HTTP 触发器，并记下访问域名（或使用默认 `xxx.service.tcloudbase.com`）。 |

完成第二步后，管理端才能通过 HTTP 调云函数；学员端可通过 `wx.cloud.callFunction` 调同一批云函数（无需 HTTP）。

### 第三步：管理端联调（开发/你本人）

| 动作 | 说明 |
|------|------|
| 3.1 配置 baseURL | 在管理端项目配置云函数 HTTP 访问地址（如环境变量 `NEXT_PUBLIC_CLOUD_BASE_URL`，默认即 `https://cloud1-9glxfxp44fad9c36.service.tcloudbase.com`，若你配置了自定义域名则改为该域名）。 |
| 3.2 验证鉴权 | 管理端请求 Header 携带 `Authorization: Bearer admin-token-placeholder`（当前占位）；正式环境再改为 CloudBase 自定义登录或 JWT。 |
| 3.3 联调页面 | 在浏览器中打开管理端，逐项验证：首页看板、报名列表、资料审核列表及审核操作是否都走真实接口、数据是否符合 [DATA-SCHEMA.md](cloudfunctions/DATA-SCHEMA.md)。 |

完成第三步后，管理端「先做后端」的收益即可体现：真实数据、真实流程可跑通。

### 第四步：学员端（D:\yikangpro）对接云函数（开发）

| 动作 | 说明 |
|------|------|
| 4.1 确认云环境 | 在 D:\yikangpro 的 manifest 或微信开发者工具中确认云开发环境为 `cloud1-9glxfxp44fad9c36`，与后端一致。 |
| 4.2 调用方式 | 学员端使用 `wx.cloud.callFunction({ name: 'fn-xxx', data: { action, ...params } })` 调用云函数，云函数内通过 `cloud.getWXContext().OPENID` 识别学员；接口路径与 [PROJECT-STRUCTURE.md](PROJECT-STRUCTURE.md) 中「功能规划与实现对齐」一致。 |
| 4.3 按需开发页面 | 你提到学员端目前开发不多，可在后端与管理端联调通过后，按业务优先级在 D:\yikangpro 中开发：登录 → 报名（种类/套餐/预审）→ 支付 → 资料上传 → 审核状态查询 等，每步直接调对应云函数。 |

第四步可与第三步并行或稍后启动，取决于你是否先集中验证管理端。

### 第五步（可选）：种子数据与后续迭代

| 动作 | 说明 |
|------|------|
| 5.1 种子数据 | 在 CloudBase 控制台或写一次性脚本，向 exam_types、exam_packages、regions 等写入少量测试数据，便于管理端/学员端列表、下拉项有内容。 |
| 5.2 后续功能 | 按规划文档 P1：考务（准考证、成绩、证书）、统计增强、发票等；P2：短信、支付宝等。每加一块都先保证后端接口与 DATA-SCHEMA 一致，再前端对接。 |

---

## 小结（便于你拍板）

- **先做后端**：完成第一步（建库+存储）和第二步（部署云函数+HTTP 触发器），再在第三步做管理端联调。
- **前端**：管理端已具备对接能力，只差环境与 baseURL；学员端在 D:\yikangpro 按第四步对接云函数并按业务优先级开发页面即可。
- 若你希望某一步细化（例如「具体在控制台哪里点」「CloudBase CLI 某命令报错怎么查」），或想调整顺序（例如先做学员端某一块页面再部署云函数），可以直接说，我们按你的节奏再细化每一步动作。
