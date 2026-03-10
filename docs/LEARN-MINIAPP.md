# 学员小程序 · 在线学习对接说明

本文档面向 **UniApp 学员小程序** 项目，说明如何对接本仓库中的云函数 `fn-learn`，实现「学习」与「统计」Tab 及课程列表、详情、视频播放、练习与模拟考试。

云函数已部署在微信云开发环境 `cloud1-9glxfxp44fad9c36`，学员端通过 **OPENID** 鉴权，无需传 token。

---

## 1. 云函数调用方式

小程序内统一使用 `wx.cloud.callFunction` 调用 `fn-learn`，通过参数 `_path` 与 `_method` 路由，其余为业务参数：

```js
// 示例：GET 请求
const res = await wx.cloud.callFunction({
  name: 'fn-learn',
  data: {
    _path: '/learn/course/list',
    _method: 'GET',
    examTypeId: 'xxx',  // 可选
  },
})
const result = res.result || {}
if (result.code === 200) {
  const list = result.data?.list || []
  const total = result.data?.total || 0
}

// 示例：POST 请求
const res = await wx.cloud.callFunction({
  name: 'fn-learn',
  data: {
    _path: '/learn/progress/report',
    _method: 'POST',
    chapterId: '章节_id',
    watchSec: 120,
    percent: 30,
  },
})
```

**注意**：云函数内部从 `event` 解析 `_path`、`_method` 及其余字段作为 `params`；HTTP 触发器下由管理端使用，小程序仅用 `callFunction` 即可。

---

## 2. 学员端接口清单

### 2.1 课程

| 路径 | 方法 | 参数 | 说明 |
|------|------|------|------|
| `/learn/course/list` | GET | typeCode?, examTypeId?, examPackageId? | 课程列表；返回 `list`、`total`，每项含 `owned`（是否已开通） |
| `/learn/course/detail` | GET | courseId | 课程详情；返回 `course`、`classes`（班型下含 `chapters`，章节含 `progressPercent`、`isDone`） |

### 2.2 进度

| 路径 | 方法 | 参数 | 说明 |
|------|------|------|------|
| `/learn/progress/report` | POST | chapterId, watchSec?, percent? | 上报观看进度；≥95% 自动标记完成 |
| `/learn/progress/get` | GET | chapterId? 或 courseId? | 单章节进度 或 该课程下所有章节进度 `list` |

### 2.3 练习

| 路径 | 方法 | 参数 | 说明 |
|------|------|------|------|
| `/learn/practice/daily` | GET | limit?（默认 10） | 每日一练题目列表 |
| `/learn/practice/chapter` | GET | courseId?, chapterId?, mode?（顺序/random） | 章节练习题目列表 |
| `/learn/practice/wrongbook` | GET | — | 错题本题目列表 |
| `/learn/practice/submit` | POST | questionId, isCorrect, source?（daily/chapter/wrongbook/exam） | 提交单题作答，写入练习记录 |

### 2.4 模拟考试

| 路径 | 方法 | 参数 | 说明 |
|------|------|------|------|
| `/learn/exam/paper/start` | GET | paperId | 根据试卷抽题；返回 `paperId`、`questions`、`durationMin` |
| `/learn/exam/submit` | POST | paperId, answers: [{ questionId, answer }] | 交卷；服务器批分并写入成绩与错题；返回 `score`、`total`、`correct` |

### 2.5 学习统计

| 路径 | 方法 | 参数 | 说明 |
|------|------|------|------|
| `/learn/stat/overview` | GET | — | 当前用户总览：`totalStudySec`、`doneChapters`、`bestScore`、`correctRate`、`streakDays`、`trend`（近 7 天学习秒数） |

---

## 3. 学习 Tab 页面结构建议

- **我的课程**  
  - 调用 `GET /learn/course/list`，前端仅展示 `owned === true` 的课程（或先展示全部，用角标区分已开通）。  
  - 点击进入「课程详情」。

- **课程详情**  
  - 调用 `GET /learn/course/detail?courseId=xxx`。  
  - 上方：课程名称、简介、封面。  
  - 下方 4 个子 Tab：  
    - **精讲**：班型 → 章节列表；每章节显示标题、时长、试看标记、完成状态（`isDone` / `progressPercent`）。点击章节进入视频页。  
    - **练习**：入口卡片 → 每日一练、章节练习、错题本，分别调 `practice/daily`、`practice/chapter`、`practice/wrongbook`；做题时每题提交走 `practice/submit`。  
    - **考试**：模拟考试入口（可选展示试卷列表，需再加管理端提供的试卷列表接口或固定 paperId）；开始考试调 `exam/paper/start`，交卷调 `exam/submit`，展示本次得分与历史成绩。  
    - **资料**：从章节或课程维度展示 PDF/资料链接，使用小程序 `wx.openDocument` 等能力。

- **视频播放页**  
  - 使用小程序 `<video>` 或 UniApp 视频组件，src 使用章节的 `videoUrl` 或通过 `videoFileId` 用云存储临时链接播放。  
  - 进入时调 `GET /learn/progress/get?chapterId=xxx` 取断点，设置 `currentTime`。  
  - 播放过程中每约 30 秒调 `POST /learn/progress/report` 上报 `watchSec`、`percent`。  
  - 支持倍速、横竖屏；适老化：大按钮、高对比度、正文 ≥18px。

---

## 4. 统计 Tab

- 单页调用 `GET /learn/stat/overview`。  
- 展示：总学习时长、已完成章节数、练习正确率、模拟考试最高分、连续打卡天数（当前后端返回 `streakDays: 0`，可后续在云函数内按 `learn_progress.lastWatchAt` 计算）。  
- 近 7 天学习曲线：使用 `trend` 数组（`date`、`studySec`）画折线图或柱状图。

---

## 5. 与现有业务集成

- **账号**：云函数内通过 `OPENID` 识别学员，与现有 `users` 集合可做映射（如用 OPENID 查 users 的 _id 再写入 learn_* 的 userId，当前 fn-learn 部分接口直接用 OPENID 作为 userId，需与现有用户体系统一策略）。  
- **课程订单**：已开通课程依赖 `learn_course_orders`（status=1、未过期）；购买流程走现有支付，支付成功后由后端写入 `learn_course_orders` 并关联 `pay_orders._id`。

---

## 6. 错误与安全

- 所有 `wx.cloud.callFunction` 建议 `try/catch`，并根据 `result.code` 与 `result.msg` 做 `wx.showToast` 提示。  
- 学员端禁止传其他用户 ID；云函数内已按 OPENID 隔离数据。

按上述接口与页面结构在 UniApp 学员小程序中实现即可完成 P0 计划中的「学习/统计 Tab、课程列表与详情、视频播放、练习与模拟考试、学习统计看板」。
