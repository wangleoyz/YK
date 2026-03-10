/**
 * 管理端调用 CloudBase 云函数 HTTP 触发器
 * 环境: cloud1-9glxfxp44fad9c36
 */

const BASE_URL =
  typeof process !== "undefined" && process.env?.NEXT_PUBLIC_CLOUD_BASE_URL
    ? process.env.NEXT_PUBLIC_CLOUD_BASE_URL
    : "https://cloud1-9glxfxp44fad9c36.service.tcloudbase.com";

const ADMIN_TOKEN = "admin-token-placeholder";

export type ApiResult<T = unknown> = { code: number; msg: string; data: T; timestamp: number };

function getToken(): string {
  if (typeof window !== "undefined") {
    return localStorage.getItem("yikang_admin_token") || ADMIN_TOKEN;
  }
  return ADMIN_TOKEN;
}

async function request<T = unknown>(
  fnName: string,
  path: string,
  method: "GET" | "POST" = "GET",
  params?: Record<string, unknown>
): Promise<ApiResult<T>> {
  // 浏览器端走同源代理，避免 CORS；服务端直连 CloudBase
  const isClient = typeof window !== "undefined";
  const base = isClient ? "" : BASE_URL;
  const prefix = isClient ? "/api/cloud" : "";
  let url = prefix ? `${prefix}/${fnName}${path}` : `${base}/${fnName}${path}`;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${getToken()}`,
  };
  const options: RequestInit = { method, headers };
  if (method === "GET" && params && Object.keys(params).length > 0) {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "") q.set(k, String(v));
    });
    const qs = q.toString();
    if (qs) url += `?${qs}`;
  } else if (method === "POST" && params) {
    options.body = JSON.stringify(params);
  }
  if (typeof window !== "undefined" && process.env.NODE_ENV === "development") {
    console.log("[API]", method, url);
  }
  const res = await fetch(url, options);
  const json = (await res.json().catch(() => ({}))) as ApiResult<T>;
  if (isClient && !res.ok) {
    import("sonner").then(({ toast }) =>
      toast.error((json && typeof json === "object" && "msg" in json ? String((json as ApiResult).msg) : null) || `请求失败 ${res.status}`)
    );
  } else if (isClient && res.ok && json && typeof json === "object" && "code" in json && json.code !== 200) {
    import("sonner").then(({ toast }) =>
      toast.error(typeof (json as ApiResult).msg === "string" ? (json as ApiResult).msg : "操作失败")
    );
  }
  if (isClient && process.env.NODE_ENV === "development" && !res.ok) {
    console.warn("[API] 非 2xx:", res.status, res.statusText, json);
  }
  return json;
}

/** 首页看板统计 */
export async function getDashboardStats(): Promise<ApiResult<{
  pendingAudit: number;
  todayApply: number;
  unpaidCount: number;
  trendData: { date: string; registrations: number; payments: number }[];
}>> {
  return request("fn-stat", "/stat/dashboard", "GET");
}

/** 近 N 日每日报名数 */
export async function getDailyApply(days = 30): Promise<ApiResult<{ date: string; count: number }[]>> {
  return request("fn-stat", "/stat/daily-apply", "GET", { days });
}

/** 月度统计（报名/付款/金额/审核） */
export async function getMonthlyStats(params?: { year?: number | string; region?: string; typeId?: string }): Promise<
  ApiResult<Array<{ month: string; registrations: number; payments: number; amount: number; audits: number }>>
> {
  return request("fn-stat", "/stat/monthly", "GET", (params || {}) as Record<string, unknown>);
}

/** 属地分布统计 */
export async function getRegionStats(): Promise<ApiResult<Array<{ region: string; count: number; amount: number }>>> {
  return request("fn-stat", "/stat/region", "GET");
}

/** 工种分布统计 */
export async function getTypeDist(): Promise<ApiResult<Array<{ name: string; value: number }>>> {
  return request("fn-stat", "/stat/type-dist", "GET");
}

/** 通过率统计（按月考） */
export async function getPassRate(params?: { year?: number | string }): Promise<
  ApiResult<Array<{ month: string; rate: number; total: number; pass: number }>>
> {
  return request("fn-stat", "/stat/pass-rate", "GET", (params || {}) as Record<string, unknown>);
}

/** 报考种类列表 */
export async function getApplyTypes(): Promise<ApiResult<Array<Record<string, unknown> & { _id: string; typeName?: string; grades?: Array<{ _id?: string; gradeId?: string; gradeName?: string }> }>>> {
  return request("fn-apply", "/apply/types", "GET");
}

/** 套餐列表（下拉用，仅上架） */
export async function getApplyPackages(params?: { typeId?: string; gradeId?: string }): Promise<ApiResult<Array<Record<string, unknown>>>> {
  return request("fn-apply", "/apply/packages", "GET", (params || {}) as Record<string, unknown>);
}

/** 套餐列表（管理端，含下架，分页） */
export async function getApplyPackagesAdmin(params?: {
  page?: number;
  pageSize?: number;
  typeId?: string;
  gradeId?: string;
}): Promise<ApiResult<{ list: Array<Record<string, unknown>>; total: number }>> {
  return request("fn-apply", "/apply/packages/admin", "GET", (params || {}) as Record<string, unknown>);
}

/** 新增套餐 */
export async function addPackage(body: {
  name: string;
  typeId: string;
  gradeId: string;
  price: number | string;
  serviceCycle?: string;
  desc?: string;
  status?: number;
}): Promise<ApiResult> {
  return request("fn-apply", "/apply/package/add", "POST", body);
}

/** 更新套餐 */
export async function updatePackage(body: {
  _id: string;
  name?: string;
  typeId?: string;
  gradeId?: string;
  price?: number | string;
  serviceCycle?: string;
  desc?: string;
}): Promise<ApiResult> {
  return request("fn-apply", "/apply/package/update", "POST", body);
}

/** 上架/下架套餐 */
export async function togglePackageStatus(_id: string, status: number): Promise<ApiResult> {
  return request("fn-apply", "/apply/package/toggle", "POST", { _id, status });
}

/** 报名详情（管理端，单条） */
export async function getApplyDetail(applyId: string): Promise<ApiResult<Record<string, unknown>>> {
  return request("fn-apply", "/apply/detail", "GET", { applyId } as Record<string, unknown>);
}

/** 报名列表（管理端；支持 userId 筛选某学员） */
export async function getApplyList(params: {
  page?: number;
  pageSize?: number;
  status?: number | string;
  region?: string;
  userId?: string;
}): Promise<ApiResult<{ list: Array<Record<string, unknown>>; total: number }>> {
  return request("fn-apply", "/apply/list", "GET", params as Record<string, unknown>);
}

/** 管理端：PC 端代学员报名（到校/线上联系老师后录入） */
export async function createApplyAdmin(body: {
  userId: string;
  typeId: string;
  gradeId: string;
  packageId: string;
  checkType?: string;
  region?: string;
}): Promise<ApiResult<{ applyId: string; price: number }>> {
  return request("fn-apply", "/apply/create-admin", "POST", body);
}

/** 管理端：更新报名物流信息 */
export async function updateApplyLogistics(body: {
  applyId: string;
  expressCompany?: string;
  expressNo?: string;
}): Promise<ApiResult> {
  return request("fn-apply", "/apply/update-logistics", "POST", body);
}

/** 按报名单查订单（管理端，单条） */
export async function getOrderByApplyId(applyId: string): Promise<ApiResult<Record<string, unknown> | null>> {
  return request("fn-pay", "/pay/order", "GET", { applyId } as Record<string, unknown>);
}

/** 订单列表（管理端；支持 userId 筛选某学员） */
export async function getOrderList(params: {
  page?: number;
  pageSize?: number;
  payStatus?: number | string;
  userId?: string;
}): Promise<ApiResult<{ list: Array<Record<string, unknown>>; total: number }>> {
  return request("fn-pay", "/pay/list", "GET", params as Record<string, unknown>);
}

/** 退款列表（管理端） */
export async function getRefundList(params: {
  page?: number;
  pageSize?: number;
  auditStatus?: number | string;
}): Promise<ApiResult<{ list: Array<Record<string, unknown>>; total: number }>> {
  return request("fn-pay", "/pay/refund/list", "GET", params as Record<string, unknown>);
}

/** 退款审批 */
export async function auditRefund(
  refundId: string,
  auditStatus: 1 | 2,
  reason?: string
): Promise<ApiResult> {
  return request("fn-pay", "/pay/refund/audit", "POST", { refundId, auditStatus, reason });
}

/** 管理端：线下确认收款 */
export async function confirmOfflinePay(applyId: string): Promise<ApiResult> {
  return request("fn-pay", "/pay/confirm-offline", "POST", { applyId });
}

/** 管理端：代学员申请退款 */
export async function createRefundAdmin(payOrderId: string, reason?: string): Promise<ApiResult<{ refundFee?: number }>> {
  return request("fn-pay", "/pay/refund/admin", "POST", { payOrderId, reason });
}

/** 考试通知列表 */
export async function getExamNotices(): Promise<ApiResult<Array<Record<string, unknown>>>> {
  return request("fn-exam", "/exam/notices", "GET");
}

/** 保存考试通知（新建/更新） */
export async function saveExamNotice(body: {
  _id?: string;
  title: string;
  examTime?: unknown;
  examAddress?: string;
  targetApplyIds?: string[];
  publishStatus?: number;
}): Promise<ApiResult<{ _id: string }>> {
  return request("fn-exam", "/exam/notice/save", "POST", body);
}

/** 发布考试通知 */
export async function publishExamNotice(id: string): Promise<ApiResult> {
  return request("fn-exam", "/exam/notice/publish", "POST", { _id: id });
}

/** 准考证列表 */
export async function getAdmissions(params?: { page?: number; pageSize?: number; noticeId?: string }): Promise<ApiResult<{ list: Array<Record<string, unknown>>; total: number }>> {
  return request("fn-exam", "/exam/admissions", "GET", (params || {}) as Record<string, unknown>);
}

/** 生成准考证 */
export async function generateAdmissions(noticeId?: string): Promise<ApiResult<{ count: number }>> {
  return request("fn-exam", "/exam/admissions/generate", "POST", noticeId ? { noticeId } : {});
}

/** 成绩列表（管理端；支持 userId 筛选某学员） */
export async function getScores(params?: { page?: number; pageSize?: number; applyId?: string; userId?: string }): Promise<ApiResult<{ list: Array<Record<string, unknown>>; total: number }>> {
  return request("fn-exam", "/exam/scores", "GET", (params || {}) as Record<string, unknown>);
}

/** 保存成绩（录入/更新） */
export async function saveScore(body: {
  _id?: string;
  applyId?: string;
  theoryScore?: number | string;
  practiceScore?: number | string;
  isPass?: number | boolean;
  inputTime?: unknown;
}): Promise<ApiResult> {
  return request("fn-exam", "/exam/score/save", "POST", body);
}

/** 某报名单的资料文件列表（管理端） */
export async function getAuditFilesByApplyId(applyId: string): Promise<ApiResult<Array<Record<string, unknown>>>> {
  return request("fn-audit", "/audit/files", "GET", { applyId } as Record<string, unknown>);
}

/** 待审核列表（支持 userId 筛选某学员） */
export async function getAuditList(params: {
  page?: number;
  pageSize?: number;
  region?: string;
  userId?: string;
}): Promise<ApiResult<{ list: Array<Record<string, unknown> & { files?: Array<{ fileType: string; fileUrl: string; auditResult?: number }> }>; total: number }>> {
  return request("fn-audit", "/audit/list", "GET", params as Record<string, unknown>);
}

/** 提交单个审核 */
export async function submitAudit(applyId: string, result: "pass" | "reject", reason?: string): Promise<ApiResult> {
  return request("fn-audit", "/audit/submit", "POST", { applyId, result, reason });
}

/** 批量审核 */
export async function batchAudit(applyIds: string[], result: "pass" | "reject", reason?: string): Promise<ApiResult<{ count: number }>> {
  return request("fn-audit", "/audit/batch", "POST", { applyIds, result, reason });
}

/** 属地列表 */
export async function getRegions(): Promise<ApiResult<Array<Record<string, unknown>>>> {
  return request("fn-admin", "/admin/regions", "GET");
}

/** 保存属地（新增/更新） */
export async function saveRegion(body: { _id?: string; name: string; code?: string }): Promise<ApiResult> {
  return request("fn-admin", "/admin/region/save", "POST", body);
}

/** 启用/停用属地 */
export async function toggleRegion(_id: string, enabled: boolean): Promise<ApiResult> {
  return request("fn-admin", "/admin/region/toggle", "POST", { _id, enabled: enabled ? 1 : 0 });
}

/** 系统配置项获取 */
export async function getConfig(key: string): Promise<ApiResult<unknown>> {
  return request("fn-admin", "/admin/config", "GET", { key } as Record<string, unknown>);
}

/** 系统配置项设置 */
export async function setConfig(key: string, value: unknown): Promise<ApiResult> {
  return request("fn-admin", "/admin/config", "POST", { key, value });
}

/** 管理员账号列表 */
export async function getAdminAccounts(): Promise<ApiResult<Array<{ id: string; name: string; email: string; region: string; role: string; status: number; lastLogin?: string }>>> {
  return request("fn-admin", "/admin/accounts", "GET");
}

/** 保存管理员账号（新增/更新） */
export async function saveAdminAccount(body: { _id?: string; name: string; email?: string; region?: string; role?: string }): Promise<ApiResult> {
  return request("fn-admin", "/admin/account/save", "POST", body);
}

/** 启用/停用管理员账号 */
export async function toggleAdminAccount(_id: string, enabled: boolean): Promise<ApiResult> {
  return request("fn-admin", "/admin/account/toggle", "POST", { _id, enabled: enabled ? 1 : 0 });
}

/** 获取审核文件临时预览 URL */
export async function getAuditFileUrl(fileId: string): Promise<ApiResult<{ url: string }>> {
  return request("fn-audit", "/audit/tempUrl", "GET", { fileId } as Record<string, unknown>);
}

/** 学员详情（管理端，单条） */
export async function getStudentDetail(_id: string): Promise<ApiResult<Record<string, unknown>>> {
  return request("fn-user", "/user/detail", "GET", { _id } as Record<string, unknown>);
}

/** 学员列表（管理端） */
export async function getStudentList(params: {
  page?: number;
  pageSize?: number;
  region?: string;
  keyword?: string;
}): Promise<ApiResult<{ list: Array<Record<string, unknown> & { lastApply?: { typeId?: string; gradeId?: string; applyTime?: unknown; status?: number } }>; total: number }>> {
  return request("fn-user", "/user/list", "GET", params as Record<string, unknown>);
}

/** 添加学员 */
export async function addStudent(body: {
  name: string;
  phone: string;
  idCard?: string;
  region?: string;
  gender?: string;
  education?: string;
  major?: string;
  age?: number | string;
  company?: string;
  categoryId?: string;
  code?: string;
  salesId?: string;
  salesName?: string;
  advisorId?: string;
  advisorName?: string;
}): Promise<ApiResult<{ _id: string; userNo?: string; code?: string }>> {
  return request("fn-user", "/user/add", "POST", body);
}

/** 更新学员 */
export async function updateStudent(body: {
  _id: string;
  name?: string;
  phone?: string;
  idCard?: string;
  region?: string;
  gender?: string;
  education?: string;
  major?: string;
  age?: number | string;
  company?: string;
  categoryId?: string;
  code?: string;
  salesId?: string;
  salesName?: string;
  advisorId?: string;
  advisorName?: string;
}): Promise<ApiResult> {
  return request("fn-user", "/user/update", "POST", body);
}

/** 销售人员/教务老师下拉列表 */
export async function getStaffList(): Promise<ApiResult<{ sales: Array<{ _id: string; name: string }>; advisor: Array<{ _id: string; name: string }> }>> {
  return request("fn-user", "/user/staff-list", "GET");
}

// ---------- fn-master 基础档案（V3） ----------
/** 编码规则列表（按档案类型） */
export async function getCodeRules(): Promise<ApiResult<Record<string, { prefix: string; useYear: boolean; seqLength: number }>>> {
  return request("fn-master", "/master/code-rules", "GET");
}
/** 保存某档案类型的编码规则 */
export async function saveCodeRule(body: { archiveType: string; prefix: string; useYear: boolean; seqLength: number }): Promise<ApiResult> {
  return request("fn-master", "/master/code-rule/save", "POST", body);
}

export async function getMasterCategories(params?: { status?: number | string }): Promise<ApiResult<Array<Record<string, unknown>>>> {
  return request("fn-master", "/master/categories", "GET", (params || {}) as Record<string, unknown>);
}
export async function saveMasterCategory(body: Record<string, unknown>): Promise<ApiResult<{ _id: string }>> {
  return request("fn-master", "/master/category/save", "POST", body);
}
export async function toggleMasterCategory(_id: string, enabled: boolean): Promise<ApiResult> {
  return request("fn-master", "/master/category/toggle", "POST", { _id, enabled: enabled ? 1 : 0 });
}

export async function getMasterJobs(params?: { categoryId?: string; status?: number | string }): Promise<ApiResult<Array<Record<string, unknown>>>> {
  return request("fn-master", "/master/jobs", "GET", (params || {}) as Record<string, unknown>);
}
export async function saveMasterJob(body: Record<string, unknown>): Promise<ApiResult<{ _id: string }>> {
  return request("fn-master", "/master/job/save", "POST", body);
}
export async function toggleMasterJob(_id: string, enabled: boolean): Promise<ApiResult> {
  return request("fn-master", "/master/job/toggle", "POST", { _id, enabled: enabled ? 1 : 0 });
}

export async function getMasterGrades(params?: { status?: number | string }): Promise<ApiResult<Array<Record<string, unknown>>>> {
  return request("fn-master", "/master/grades", "GET", (params || {}) as Record<string, unknown>);
}
export async function saveMasterGrade(body: Record<string, unknown>): Promise<ApiResult<{ _id: string }>> {
  return request("fn-master", "/master/grade/save", "POST", body);
}
export async function toggleMasterGrade(_id: string, enabled: boolean): Promise<ApiResult> {
  return request("fn-master", "/master/grade/toggle", "POST", { _id, enabled: enabled ? 1 : 0 });
}

export async function getMasterStudentCategories(params?: { status?: number | string }): Promise<ApiResult<Array<Record<string, unknown>>>> {
  return request("fn-master", "/master/student-categories", "GET", (params || {}) as Record<string, unknown>);
}
export async function saveMasterStudentCategory(body: Record<string, unknown>): Promise<ApiResult<{ _id: string }>> {
  return request("fn-master", "/master/student-category/save", "POST", body);
}
export async function toggleMasterStudentCategory(_id: string, enabled: boolean): Promise<ApiResult> {
  return request("fn-master", "/master/student-category/toggle", "POST", { _id, enabled: enabled ? 1 : 0 });
}

export async function getMasterPrices(params?: { jobId?: string; gradeId?: string; status?: number | string }): Promise<ApiResult<Array<Record<string, unknown>>>> {
  return request("fn-master", "/master/prices", "GET", (params || {}) as Record<string, unknown>);
}
export async function saveMasterPrice(body: Record<string, unknown>): Promise<ApiResult<{ _id: string }>> {
  return request("fn-master", "/master/price/save", "POST", body);
}
export async function toggleMasterPrice(_id: string, enabled: boolean): Promise<ApiResult> {
  return request("fn-master", "/master/price/toggle", "POST", { _id, enabled: enabled ? 1 : 0 });
}

export async function getMasterRegions(params?: { parentId?: string | null }): Promise<ApiResult<Array<Record<string, unknown>>>> {
  return request("fn-master", "/master/regions", "GET", (params || {}) as Record<string, unknown>);
}
export async function saveMasterRegion(body: Record<string, unknown>): Promise<ApiResult<{ _id: string }>> {
  return request("fn-master", "/master/region/save", "POST", body);
}
export async function toggleMasterRegion(_id: string, enabled: boolean): Promise<ApiResult> {
  return request("fn-master", "/master/region/toggle", "POST", { _id, enabled: enabled ? 1 : 0 });
}

export async function getMasterOrganizations(params?: { status?: number | string }): Promise<ApiResult<Array<Record<string, unknown>>>> {
  return request("fn-master", "/master/organizations", "GET", (params || {}) as Record<string, unknown>);
}
export async function saveMasterOrganization(body: Record<string, unknown>): Promise<ApiResult<{ _id: string }>> {
  return request("fn-master", "/master/organization/save", "POST", body);
}
export async function toggleMasterOrganization(_id: string, enabled: boolean): Promise<ApiResult> {
  return request("fn-master", "/master/organization/toggle", "POST", { _id, enabled: enabled ? 1 : 0 });
}
export async function getMasterDepartments(params?: { parentId?: string | null; organizationId?: string; status?: number | string }): Promise<ApiResult<Array<Record<string, unknown>>>> {
  return request("fn-master", "/master/departments", "GET", (params || {}) as Record<string, unknown>);
}
export async function saveMasterDepartment(body: Record<string, unknown>): Promise<ApiResult<{ _id: string }>> {
  return request("fn-master", "/master/department/save", "POST", body);
}
export async function toggleMasterDepartment(_id: string, enabled: boolean): Promise<ApiResult> {
  return request("fn-master", "/master/department/toggle", "POST", { _id, enabled: enabled ? 1 : 0 });
}
export async function getMasterFileTemplates(params?: { jobId?: string; gradeId?: string }): Promise<ApiResult<Array<Record<string, unknown>>>> {
  return request("fn-master", "/master/templates", "GET", (params || {}) as Record<string, unknown>);
}
export async function saveMasterFileTemplate(body: Record<string, unknown>): Promise<ApiResult<{ _id: string }>> {
  return request("fn-master", "/master/template/save", "POST", body);
}

export async function getEnterpriseCustomers(params?: { status?: number | string }): Promise<ApiResult<Array<Record<string, unknown>>>> {
  return request("fn-master", "/master/enterprise-customers", "GET", (params || {}) as Record<string, unknown>);
}
export async function saveEnterpriseCustomer(body: Record<string, unknown>): Promise<ApiResult<{ _id: string }>> {
  return request("fn-master", "/master/enterprise-customer/save", "POST", body);
}
export async function toggleEnterpriseCustomer(_id: string, enabled: boolean): Promise<ApiResult> {
  return request("fn-master", "/master/enterprise-customer/toggle", "POST", { _id, enabled: enabled ? 1 : 0 });
}

export async function getSuppliers(params?: { status?: number | string }): Promise<ApiResult<Array<Record<string, unknown>>>> {
  return request("fn-master", "/master/suppliers", "GET", (params || {}) as Record<string, unknown>);
}
export async function saveSupplier(body: Record<string, unknown>): Promise<ApiResult<{ _id: string }>> {
  return request("fn-master", "/master/supplier/save", "POST", body);
}
export async function toggleSupplier(_id: string, enabled: boolean): Promise<ApiResult> {
  return request("fn-master", "/master/supplier/toggle", "POST", { _id, enabled: enabled ? 1 : 0 });
}

// ---------- fn-permission 权限管理（V3） ----------
export async function getPermissionRoles(): Promise<ApiResult<Array<Record<string, unknown>>>> {
  return request("fn-permission", "/permission/roles", "GET");
}
export async function savePermissionRole(body: Record<string, unknown>): Promise<ApiResult<{ _id: string }>> {
  return request("fn-permission", "/permission/role/save", "POST", body);
}
export async function togglePermissionRole(_id: string, enabled: boolean): Promise<ApiResult> {
  return request("fn-permission", "/permission/role/toggle", "POST", { _id, enabled: enabled ? 1 : 0 });
}
export async function getPermissionLogs(params: {
  page?: number;
  pageSize?: number;
  adminId?: string;
  module?: string;
  action?: string;
  startTime?: number | string;
  endTime?: number | string;
}): Promise<ApiResult<{ list: Array<Record<string, unknown>>; total: number }>> {
  return request("fn-permission", "/permission/logs", "GET", params as Record<string, unknown>);
}
export async function writePermissionLog(body: {
  adminId?: string;
  adminName?: string;
  module?: string;
  action?: string;
  targetId?: string;
  targetDesc?: string;
  before?: unknown;
  after?: unknown;
  ip?: string;
}): Promise<ApiResult> {
  return request("fn-permission", "/permission/log", "POST", body);
}
export async function getPermissionMe(): Promise<ApiResult<{ userId: string; name: string; roles: Array<{ code: string; name: string }>; menuPerms: string[]; dataScope: string }>> {
  return request("fn-permission", "/permission/me", "GET");
}

// ---------- fn-workflow 流程引擎（V3） ----------
export async function getWorkflowTemplates(params?: { status?: number | string; jobId?: string; gradeId?: string }): Promise<ApiResult<Array<Record<string, unknown>>>> {
  return request("fn-workflow", "/workflow/templates", "GET", (params || {}) as Record<string, unknown>);
}
export async function getWorkflowTemplateDetail(_id: string): Promise<ApiResult<Record<string, unknown>>> {
  return request("fn-workflow", "/workflow/template/detail", "GET", { _id } as Record<string, unknown>);
}
export async function saveWorkflowTemplate(body: Record<string, unknown>): Promise<ApiResult<{ _id: string }>> {
  return request("fn-workflow", "/workflow/template/save", "POST", body);
}
export async function toggleWorkflowTemplate(_id: string, enabled: boolean): Promise<ApiResult> {
  return request("fn-workflow", "/workflow/template/toggle", "POST", { _id, enabled: enabled ? 1 : 0 });
}
export async function getWorkflowInstances(params?: {
  page?: number;
  pageSize?: number;
  templateId?: string;
  applyId?: string;
  status?: number | string;
}): Promise<ApiResult<{ list: Array<Record<string, unknown>>; total: number }>> {
  return request("fn-workflow", "/workflow/instances", "GET", (params || {}) as Record<string, unknown>);
}
export async function getWorkflowInstanceByApplyId(applyId: string): Promise<ApiResult<Record<string, unknown> | null>> {
  return request("fn-workflow", "/workflow/instance/byApply", "GET", { applyId } as Record<string, unknown>);
}
export async function createWorkflowInstance(templateId: string, applyId: string): Promise<ApiResult<{ _id: string }>> {
  return request("fn-workflow", "/workflow/instance/create", "POST", { templateId, applyId });
}
export async function advanceWorkflowInstance(instanceId: string, nodeId: string, result: "pass" | "reject", handler?: string): Promise<ApiResult<{ currentNode: string | null; status: number }>> {
  return request("fn-workflow", "/workflow/instance/advance", "POST", { instanceId, nodeId, result, handler });
}
export async function getWorkflowNextNode(templateId: string, currentNode: string): Promise<ApiResult<Record<string, unknown> | null>> {
  return request("fn-workflow", "/workflow/nextNode", "GET", { templateId, currentNode } as Record<string, unknown>);
}
export async function getWorkflowStats(): Promise<ApiResult<{ running: number; completedToday: number; rejectedToday: number; total: number }>> {
  return request("fn-workflow", "/workflow/stats", "GET");
}

// ---------- fn-learn 在线学习 ----------
export async function getLearnCourseList(params?: { typeCode?: string; examTypeId?: string; examPackageId?: string; status?: number | string }): Promise<ApiResult<{ list: Array<Record<string, unknown>>; total: number }>> {
  return request("fn-learn", "/learn/course/list", "GET", (params || {}) as Record<string, unknown>);
}
export async function getLearnCourseDetail(courseId: string): Promise<ApiResult<{ course: Record<string, unknown>; classes: Array<Record<string, unknown>> }>> {
  return request("fn-learn", "/learn/course/detail", "GET", { courseId } as Record<string, unknown>);
}
export async function reportLearnProgress(body: { chapterId: string; watchSec?: number; percent?: number }): Promise<ApiResult<{ isDone: boolean; percent: number }>> {
  return request("fn-learn", "/learn/progress/report", "POST", body);
}
export async function getLearnProgress(params: { chapterId?: string; courseId?: string }): Promise<ApiResult<Record<string, unknown> | { list: Array<Record<string, unknown>> }>> {
  return request("fn-learn", "/learn/progress/get", "GET", params as Record<string, unknown>);
}
export async function getLearnAdminCourseList(params?: { status?: number | string }): Promise<ApiResult<{ list: Array<Record<string, unknown>>; total: number }>> {
  return request("fn-learn", "/learn/admin/course/list", "GET", (params || {}) as Record<string, unknown>);
}
export async function saveLearnCourse(body: Record<string, unknown>): Promise<ApiResult<{ _id: string }>> {
  return request("fn-learn", "/learn/admin/course/save", "POST", body);
}
export async function getLearnAdminClassList(courseId: string): Promise<ApiResult<Array<Record<string, unknown>>>> {
  return request("fn-learn", "/learn/admin/class/list", "GET", { courseId } as Record<string, unknown>);
}
export async function saveLearnClass(body: Record<string, unknown>): Promise<ApiResult<{ _id: string }>> {
  return request("fn-learn", "/learn/admin/class/save", "POST", body);
}
export async function getLearnAdminChapterList(classId: string): Promise<ApiResult<Array<Record<string, unknown>>>> {
  return request("fn-learn", "/learn/admin/chapter/list", "GET", { classId } as Record<string, unknown>);
}
export async function saveLearnChapter(body: Record<string, unknown>): Promise<ApiResult<{ _id: string }>> {
  return request("fn-learn", "/learn/admin/chapter/save", "POST", body);
}
export async function getLearnAdminQuestionList(params?: { courseId?: string; chapterId?: string; page?: number; pageSize?: number }): Promise<ApiResult<{ list: Array<Record<string, unknown>>; total: number }>> {
  return request("fn-learn", "/learn/admin/question/list", "GET", (params || {}) as Record<string, unknown>);
}
export async function saveLearnQuestion(body: Record<string, unknown>): Promise<ApiResult<{ _id: string }>> {
  return request("fn-learn", "/learn/admin/question/save", "POST", body);
}
export async function getLearnAdminPaperList(params?: { courseId?: string }): Promise<ApiResult<Array<Record<string, unknown>>>> {
  return request("fn-learn", "/learn/admin/paper/list", "GET", (params || {}) as Record<string, unknown>);
}
export async function saveLearnPaper(body: Record<string, unknown>): Promise<ApiResult<{ _id: string }>> {
  return request("fn-learn", "/learn/admin/paper/save", "POST", body);
}
export async function getLearnAdminOrderList(params?: { page?: number; pageSize?: number; userId?: string; courseId?: string; status?: number | string }): Promise<ApiResult<{ list: Array<Record<string, unknown>>; total: number }>> {
  return request("fn-learn", "/learn/admin/order/list", "GET", (params || {}) as Record<string, unknown>);
}
export async function getLearnAdminStatOverview(): Promise<ApiResult<{ byCourse: Array<Record<string, unknown>>; totalOrders: number; totalExamResults: number }>> {
  return request("fn-learn", "/learn/admin/stat/overview", "GET");
}
