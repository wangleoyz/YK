# 益康云数据库字段规范（对齐规划文档）

环境 ID: `cloud1-9glxfxp44fad9c36`。所有集合文档须含基础字段：`_id`、`createTime`、`updateTime`、`isDeleted`（0/1 软删除）。金额用数值、保留 2 位小数；状态用数字，含义见下表。

## 基础字段（所有集合）

| 字段 | 类型 | 说明 |
|------|------|------|
| _id | string | 主键，自动生成 |
| createTime | serverDate | 创建时间 |
| updateTime | serverDate | 更新时间 |
| isDeleted | number | 0=正常 1=已删除 |

## 集合与关键字段

| 集合 | 存储内容 | 关键字段 |
|------|----------|----------|
| users | 学员/管理员 | openid, phone, name, idCard, region, role, gender, education, major, age, company, categoryId, code, salesId, salesName, advisorId, advisorName, createTime |
| exam_types | 报考种类与等级 | typeName, grades:[{gradeName, gradeId?, price, packageIds}], status |
| exam_packages | 报名套餐 | name, typeId, gradeId, price, serviceCycle, status |
| exam_applies | 报名记录 | userId, typeId, gradeId, packageId, checkType, status, region, applyTime；物流：expressCompany, expressNo（选填） |
| pay_orders | 支付订单 | applyId, userId, orderNo, totalFee, payType, payStatus, payTime |
| refund_orders | 退款记录 | payOrderId, refundFee, reason, auditStatus, createTime |
| upload_files | 上传资料 | userId, applyId, fileType, fileUrl, uploadTime, auditResult |
| exam_notices | 考试通知 | title, content, examTime, examAddress, targetApplyIds |
| admissions | 准考证 | applyId, admissionNo, printStatus, printDeadline |
| scores | 成绩记录 | applyId, theoryScore, practiceScore, isPass, inputTime |
| certificates | 证书 | applyId, certNo, certUrl, issueTime, checkUrl |
| invoices | 发票 | userId, payOrderId, amount, titleType, title, taxNo, invoiceUrl, status |
| operate_logs | 操作日志 | adminId, operateType, content, operateTime, ip |
| regions | 属地配置 | name, code 等（与 fn-admin 一致） |
| sys_config | 系统配置 | key, value。编码规则：key=code_rule_${archiveType} 存 JSON {prefix, useYear, seqLength}；key=code_seq_${archiveType} 存数字序号 |

## 状态枚举（统一数字）

**exam_applies.status**  
0=待预审 1=预审通过 2=已付款 3=审核通过 4=审核不通过/预审失败

**pay_orders.payStatus**  
0=未支付 1=已支付

**upload_files.auditResult**  
0=待审核 1=通过 2=不通过

**refund_orders.auditStatus**  
0=待审批 1=已同意 2=已拒绝

**invoices.status**  
0=待开票 1=已开票 2=失败

## V3 新增集合（功能深化与 ERP 化）

| 集合 | 存储内容 | 关键字段 |
|------|----------|----------|
| exam_categories | 考试类别档案 | name, code, mainDept, certType, validYears, status |
| exam_jobs | 工种档案 | name, code, categoryId, availableGrades[], status |
| exam_grades | 等级档案 | name, code, weight, conditions:{edu, workYears}, status |
| price_standards | 价格标准 | jobId, gradeId, checkType, regions[], fee, serviceFee, validFrom, validTo, status |
| organizations | 机构档案 | name, code, contact, contactPhone, status |
| departments | 部门档案 | name, parentId, organizationId, leaderId, sortOrder, status |
| roles | 角色档案 | name, code, menuPerms[], dataScope, description |
| admin_users | 管理员账号（扩展） | account, name, deptId, roles[], regionId, channelId, lastLoginTime, status |
| file_templates | 资料模板 | jobId, gradeId, forRetake, items:[{name, required, formats, maxSize}] |
| process_templates | 流程模板 | name, jobIds[], gradeIds[], checkTypes, nodes:[], status |
| process_instances | 流程实例 | templateId, applyId, currentNode, nodes:[{nodeId, status, handler, time}] |

**regions 扩展字段**：parentId, adminIds[], wxpayMchId, alipayAccount, contact, contactPhone。

## 编码规则与新增档案集合

**编码规则（基础规则）**：所有基础档案编码均支持规则生成。在 sys_config 中：  
- `code_rule_${archiveType}`：JSON 字符串，如 `{"prefix":"XY","useYear":true,"seqLength":6}`。  
- `code_seq_${archiveType}`：数字，当前最大序号，生成新编码时自增。  
archiveType 示例：exam_category, exam_job, exam_grade, region, organization, student_category, enterprise_customer, supplier, student。

| 集合 | 存储内容 | 关键字段 |
|------|----------|----------|
| student_categories | 学员类别档案 | name, code, sortOrder, status。索引：name, status, sortOrder |
| enterprise_customers | 企业客户档案 | name, code, creditCode(统一社会信用代码,唯一), contact, contactPhone, address, taxNo, bankAccount, salesId, remark, status。索引：name, creditCode(唯一), status, salesId |
| suppliers | 供应商档案 | name, code, contact, contactPhone, address, category(供应品类), remark, status。索引：name, contact, status, category |
| staff | 员工信息（销售/顾问等） | 见下表「staff 集合字段」 |

**staff 集合字段**（与控制台一致）：  
- 核心：name, type(sales\|advisor), status(0 离职 1 在职 2 休假), phone(唯一), department, position, workArea（负责区域/属地）  
- 目标与完成：targetSales, actualSales, targetStudentCount, actualStudentCount  
- 公共：createTime, updateTime, isDeleted  
- 索引：name, type, status, phone(唯一), createTime(倒序)

**operate_logs 扩展字段**：adminId, adminName, module, action, targetId, targetDesc, before, after, ip, time（与现有 content/operateTime 并存，新写日志用扩展字段）。

## 索引建议

在 CloudBase 控制台为以下字段建索引以加速查询：  
`userId`、`applyId`、`region`、`status`（各集合按需创建）。  
V3 新集合建议索引：exam_categories(status)、exam_jobs(categoryId, status)、exam_grades(status)、price_standards(jobId, gradeId, status)、regions(parentId)、departments(parentId)、admin_users(account)、roles(code)、process_instances(applyId, templateId)。

## 在线学习子系统集合（learn_ 前缀）

在线学习子系统不引入独立 MySQL，直接使用云开发集合，前缀统一为 `learn_`，与报名/考务共用账号与支付体系。

| 集合 | 存储内容 | 关键字段 / 说明 |
|------|----------|----------------|
| learn_courses | 在线课程档案 | name, typeCode(课程类型/对应工种), price, validDays, status(0下架/1上架), coverUrl, intro, examTypeId/examPackageId 关联报考档案 |
| learn_classes | 课程班型 | courseId, name, totalVideos, sortOrder, status |
| learn_chapters | 章节视频 | classId, chapterNo, title, videoFileId, videoUrl, durationSec, isPreview(是否试看), sortOrder |
| learn_course_orders | 课程订单 | userId, courseId, payOrderId(关联 pay_orders._id), expireAt, status(0未支付/1已支付/2已过期) |
| learn_progress | 视频学习进度 | userId, chapterId, watchSec, percent(0-100), isDone(0/1), lastWatchAt。唯一索引：userId+chapterId |
| learn_questions | 题库题目 | courseId, chapterId, type(single/multi/judge), stem, options[], answer, analysis, difficulty(1-5), source |
| learn_practice_records | 练习记录 | userId, questionId, isCorrect(0/1), source(daily/chapter/wrongbook/exam), doneAt |
| learn_exam_papers | 模拟试卷配置 | courseId, name, questionCount, durationMin, strategyJSON(章节权重等), status(0停用/1启用) |
| learn_exam_results | 模拟考试成绩 | userId, paperId, score, detailJSON(各章节正确率等), submitAt |
| learn_stats（可选） | 学习统计聚合 | userId, totalStudySec, streakDays, totalPracticeCount, correctRate, bestScore, updatedAt |

**学习相关索引建议**：  
learn_courses(status, typeCode), learn_classes(courseId, status), learn_chapters(classId, sortOrder),  
learn_course_orders(userId, courseId, status, expireAt), learn_progress(userId, chapterId, isDone),  
learn_questions(courseId, chapterId, type), learn_practice_records(userId, questionId, source),  
learn_exam_papers(courseId, status), learn_exam_results(userId, paperId, score), learn_stats(userId)。
