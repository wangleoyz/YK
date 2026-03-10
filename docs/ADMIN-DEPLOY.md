# 管理端部署说明

本文说明如何将益康管理端（Next.js）部署到公网，供同事通过浏览器访问。云函数部署请参考项目根目录 [DEPLOY-GUIDE.md](../DEPLOY-GUIDE.md)。

---

## 前置条件

1. **云函数已部署**：在项目根目录执行 `tcb fn deploy --all -e cloud1-9glxfxp44fad9c36 --yes`，确保 fn-stat、fn-apply、fn-learn 等管理端用到的云函数均已部署到环境 `cloud1-9glxfxp44fad9c36`。
2. **本地可正常访问**：本地配置 `.env.local` 中的 `NEXT_PUBLIC_CLOUD_BASE_URL` 后，`npm run build` 与 `npm run start` 可正常使用。

---

## 方式一：Vercel（推荐）

### 1. 关联仓库

1. 登录 [Vercel](https://vercel.com)，在 Dashboard 选择 **Add New Project**。
2. 导入本仓库（GitHub/GitLab/Bitbucket），选择 `yikangpro-admin` 或当前管理端项目所在仓库。
3. 框架预设选择 **Next.js**，无需修改根目录与构建命令（默认即为 `next build`）。

### 2. 环境变量

在项目 **Settings → Environment Variables** 中新增：

| 变量名 | 值 | 说明 |
|--------|-----|------|
| `NEXT_PUBLIC_CLOUD_BASE_URL` | `https://cloud1-9glxfxp44fad9c36-1408425721.ap-shanghai.app.tcloudbase.com` | 云函数 HTTP 访问根地址，与本地 `.env.local` 一致；若使用自定义域名请改为实际域名 |

- 环境选择 **Production**（以及可选 Preview，便于 PR 预览）。
- 保存后重新部署一次使变量生效。

### 3. 部署与访问

- 点击 **Deploy** 完成首次部署；之后每次推送到关联分支会自动部署。
- 部署完成后在 Vercel 控制台可看到访问 URL，例如：`https://yikangpro-admin.vercel.app`（以实际为准）。
- 将该 URL 发给同事即可在浏览器中访问管理端；当前版本无登录页，仅靠 URL 与后端 token 控制，请勿公开传播。

---

## 方式二：自建服务器或其它托管

### 构建与启动

在项目根目录执行：

```bash
npm run build
npm run start
```

- 构建产物在 `.next`，需在部署环境中配置 **环境变量** `NEXT_PUBLIC_CLOUD_BASE_URL`（同上）。
- 生产环境建议使用进程管理器（如 pm2）运行 `npm run start`，并配置反向代理（如 Nginx）提供 HTTPS。

### 静态导出（不推荐）

本管理端使用服务端 API 代理与动态路由，不适合 `output: 'export'` 的纯静态导出；请以 Node 方式运行 `next start` 或使用 Vercel 等支持 SSR 的托管。

---

## 部署后检查

1. 打开部署得到的 URL，确认页面可加载、侧栏与首页看板正常。
2. 任选一模块（如「学员管理」或「课程管理」）请求列表接口，确认数据可返回；若出现错误，页面顶部应有 toast 提示。
3. 若所有接口报错，请检查该环境中的 `NEXT_PUBLIC_CLOUD_BASE_URL` 是否正确、云函数是否已部署且 HTTP 触发器已开启。

---

## 访问控制说明

- 当前管理端无登录页，访问依赖「不公开 URL + 后端占位 token」；仅适合内测或内部使用。
- 若需限制访问，可后续增加：简单密码页、IP 白名单、或与现有账号体系对接的登录与权限。

完成以上步骤后，即可将管理端 URL 提供给同事进行内测；内测说明与反馈方式见 [BETA-TEST-GUIDE.md](BETA-TEST-GUIDE.md)。
