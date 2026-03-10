# 云函数部署操作指南（2.2 详细版）

两种方式二选一即可。**推荐方式一**（命令行），步骤少、一次部署 8 个。

---

## 方式一：用 CloudBase CLI 部署（推荐）

### 1. 安装 CloudBase CLI（仅第一次需要）

在**任意**终端执行：

```bash
npm install -g @cloudbase/cli
```

安装完成后执行 `tcb -v` 或 `cloudbase -v`，能输出版本号即成功。

### 2. 登录（仅第一次需要）

在终端执行：

```bash
tcb login
```

或：

```bash
cloudbase login
```

会弹出浏览器，用**腾讯云账号**登录并授权即可。

**环境不需要单独切换**：项目根目录的 `cloudbase.json` 里已配置 `"envId": "cloud1-9glxfxp44fad9c36"`，部署时会自动使用该环境。若你之前执行过 `cloudbase use cloud1-9glxfxp44fad9c36` 报错，可忽略该命令，直接做下面的「3. 在项目根目录执行部署」。

### 3. 在项目根目录执行部署

1. 打开终端（PowerShell 或 CMD）。
2. 进入管理端项目根目录：
   ```bash
   cd d:\yikangpro-admin
   ```
3. 执行部署命令（**注意**：CLI 2.x 正确命令是 `tcb fn deploy --all`，不是 `deploy functions`）：
   ```bash
   tcb fn deploy --all -e cloud1-9glxfxp44fad9c36 --yes
   ```
   - `-e cloud1-9glxfxp44fad9c36`：指定环境，避免再次选择。
   - `--yes`：跳过交互确认。
   若不加 `-e`，会出现「请选择环境」：用方向键选中 **cloud1 (cloud1-9glxfxp44fad9c36)** 后回车即可。
4. 等待上传完成。成功时会提示 8 个云函数已部署（fn-user、fn-apply、fn-pay、fn-audit、fn-admin、fn-exam、fn-stat、fn-invoice）。

**若报错「未找到云开发环境」**：先执行 `tcb login` 登录；确认当前目录是 `d:\yikangpro-admin`（内含 `cloudbase.json` 且其中 `envId` 为 `cloud1-9glxfxp44fad9c36`），或用 `-e cloud1-9glxfxp44fad9c36` 指定环境再部署。

**若报错「未找到配置文件」或「从当前目录部署」**：CLI 2.x 只识别 **`cloudbaserc.json`**（不是 cloudbase.json）。项目根目录已提供 `cloudbaserc.json`，其中写明了 `functionRoot`、`envId` 和 8 个函数的 `name`、`handler`（index.main）。请确认该文件存在后再执行 `tcb fn deploy --all`。

**若报错 entryFile did not find**：说明 CLI 把整仓当成了一个函数部署。务必在 **d:\yikangpro-admin** 下执行部署，并确保存在 **cloudbaserc.json**（且内含 `functionRoot: "./cloudfunctions"` 和 8 个 function name）。每个云函数目录（如 fn-user）内需有 **index.js**（入口）和 **package.json**（含 wx-server-sdk），项目已按此补齐。

---

## 方式二：用微信开发者工具上传

适合习惯在工具里操作、或主要用小程序端的同学。需要**先准备好小程序项目**，再把云函数拷进去上传。

### 1. 复制云函数到小程序目录

- **源目录**：`d:\yikangpro-admin\cloudfunctions`（整份复制，包含 `common` 和 8 个 `fn-xxx` 文件夹）。
- **目标目录**：`D:\yikangpro\dist\dev\mp-weixin\cloudfunctions`。

操作步骤：

1. 打开文件资源管理器，进入 `d:\yikangpro-admin`。
2. 复制整个 **cloudfunctions** 文件夹（内含 common、fn-user、fn-apply 等）。
3. 进入 `D:\yikangpro\dist\dev\mp-weixin`。
4. 若已有 **cloudfunctions** 文件夹，可先重命名为 **cloudfunctions_backup** 备份，再粘贴新的 **cloudfunctions**；若没有，直接粘贴即可。

最终结构应为：

```
D:\yikangpro\dist\dev\mp-weixin\
├── project.config.json
├── app.js
├── pages\
├── cloudfunctions\          ← 刚复制过来的
│   ├── common\
│   ├── fn-user\
│   ├── fn-apply\
│   ├── fn-pay\
│   ├── fn-audit\
│   ├── fn-admin\
│   ├── fn-exam\
│   ├── fn-stat\
│   └── fn-invoice\
└── ...
```

### 2. 用微信开发者工具打开小程序

1. 打开**微信开发者工具**。
2. 选择「导入项目」或「打开」。
3. 目录选择：**D:\yikangpro\dist\dev\mp-weixin**（必须是带 `project.config.json` 的这一层）。
4. AppID 填：`wxaabf5e0fece8c636`（与规划文档一致）。
5. 进入项目后，在左侧或顶部找到 **「云开发」** 入口并点开。

### 3. 开通云开发并上传云函数

1. 若首次使用云开发，点击「开通云开发」，选择环境 **cloud1-9glxfxp44fad9c36**（若没有该环境，需先在腾讯云 CloudBase 控制台创建）。
2. 在云开发面板中，切换到 **「云函数」** 页签。
3. 确认云函数根目录为项目下的 **cloudfunctions**（工具一般会自动识别）。
4. 对每个云函数（fn-user、fn-apply、fn-pay、fn-audit、fn-admin、fn-exam、fn-stat、fn-invoice）：
   - 在列表中找到该函数，**右键**；
   - 选择 **「上传并部署：云端安装依赖」**（推荐，会在线安装 wx-server-sdk）；
   - 或选择「上传并部署：不校验域名」。
5. 等待每个函数上传完成（可逐个操作，也可看工具是否支持批量上传）。

### 4. 管理端要能访问：还需开通 HTTP 触发器

用微信开发者工具上传的云函数，**默认只能被小程序通过 `wx.cloud.callFunction` 调用**。  
管理端（PC 浏览器）要访问，必须在 **腾讯云 CloudBase 控制台** 为这些云函数开通 **HTTP 触发器**：

1. 打开 [CloudBase 控制台](https://console.cloud.tencent.com/tcb)，选择环境 **cloud1-9glxfxp44fad9c36**。
2. 左侧进入 **「云函数」**。
3. 逐个点击 **fn-stat、fn-apply、fn-audit、fn-admin、fn-user、fn-pay、fn-exam、fn-invoice**。
4. 在函数详情里找到 **「触发器」** 或 **「触发方式」**，新增 **HTTP 触发器**，保存。

这样管理端才能用 `https://cloud1-9glxfxp44fad9c36.service.tcloudbase.com/...` 访问。

### 若管理端调用 fn-master 返回 404（INVALID_PATH）

说明 **HTTP 访问服务** 里还没有为 fn-master 配置触发路径，需要单独添加：

1. 打开 [CloudBase 控制台](https://console.cloud.tencent.com/tcb)，选择环境 **cloud1-9glxfxp44fad9c36**。
2. 左侧进入 **「HTTP 访问服务」**（或「云函数」→ 找到「触发方式/HTTP 访问」相关入口）。
3. 在「域名关联资源」或「路由配置」中 **新建** 一条：
   - 关联资源：云函数 **fn-master**
   - 触发路径：**`/fn-master`**
4. 保存后，管理端对企业客户、供应商等 fn-master 的请求即可正常访问。

---

## 部署完成后建议自检

1. **CloudBase 控制台** → 云函数：列表里应能看到 8 个函数，状态正常。
2. **管理端**：配置好 baseURL 后，打开首页、报名列表、审核页，看是否还能正常请求（若云函数未部署或未开 HTTP 触发器，会走 fallback 静态数据）。

按上面任选一种方式做完，即完成 NEXT-STEPS 中的 **2.2 部署云函数**；接着做 **2.3 开通 HTTP 触发器**（方式一部署的也需在控制台为管理端用到的函数开通 HTTP 触发器）。
