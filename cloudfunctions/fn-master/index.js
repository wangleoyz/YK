/**
 * 云函数 fn-master - 基础档案管理（V3）
 * 考试类别/工种/等级/价格标准/属地树/资料模板 | 环境: cloud1-9glxfxp44fad9c36
 */
const cloud = require('wx-server-sdk');
cloud.init({ env: 'cloud1-9glxfxp44fad9c36' });
const db = cloud.database();
const _ = db.command;

let ok, fail, parseEvent, requireAdmin;
try {
  const c = require('../common/index.js');
  ok = c.ok; fail = c.fail; parseEvent = c.parseEvent; requireAdmin = c.requireAdmin;
} catch (e) {
  ok = (data) => ({ code: 200, msg: '操作成功', data, timestamp: Date.now() });
  fail = (msg, code = 400) => ({ code, msg, data: null, timestamp: Date.now() });
  parseEvent = (ev) => {
    const isHttp = ev.path != null || ev.httpMethod != null;
    if (isHttp) {
      let params = {};
      if (ev.queryStringParameters && typeof ev.queryStringParameters === 'object') params = { ...ev.queryStringParameters };
      try {
        if (ev.body) Object.assign(params, typeof ev.body === 'string' ? JSON.parse(ev.body || '{}') : (ev.body || {}));
      } catch (err) {}
      return { isHttp: true, path: ev.path || '', method: (ev.httpMethod || 'GET').toUpperCase(), params, headers: ev.headers || {} };
    }
    return { isHttp: false, params: ev, headers: {} };
  };
  requireAdmin = async (h, ctx, parsed) => (h && h.replace(/^Bearer\s+/i, '').trim() === 'admin-token-placeholder' ? { userId: 'admin', isAdmin: true } : null);
}

function allowAdminFromQuery(event, parsed) {
  const q = event.queryStringParameters || {};
  const p = (parsed && parsed.params) || {};
  const token = q._adminToken || p._adminToken;
  return token === 'admin-token-placeholder' ? { userId: 'admin', isAdmin: true } : null;
}

function getPath(parsed) {
  const pathForRoute = (parsed.params && parsed.params._path) || parsed.path || '';
  return String(pathForRoute).trim().replace(/^\/+/, '/') || '/';
}

const now = () => db.serverDate();

// ---------- 编码规则（基础规则） ----------
const CODE_ARCHIVE_TYPES = ['exam_category', 'exam_job', 'exam_grade', 'region', 'organization', 'student_category', 'enterprise_customer', 'supplier', 'student'];

async function getConfigVal(key) {
  const { data } = await db.collection('sys_config').where({ key, isDeleted: 0 }).limit(1).get();
  return data && data[0] ? data[0].value : undefined;
}

async function setConfigVal(key, value) {
  const exist = await db.collection('sys_config').where({ key }).get();
  const n = now();
  if (exist.data && exist.data.length > 0) {
    await db.collection('sys_config').doc(exist.data[0]._id).update({ data: { value, updateTime: n } });
  } else {
    await db.collection('sys_config').add({ data: { key, value, createTime: n, updateTime: n, isDeleted: 0 } });
  }
}

async function generateNextCode(identity, archiveType) {
  const ruleKey = 'code_rule_' + archiveType;
  const seqKey = 'code_seq_' + archiveType;
  let rule = await getConfigVal(ruleKey);
  if (rule && typeof rule === 'string') try { rule = JSON.parse(rule); } catch (e) { rule = null; }
  const prefix = (rule && rule.prefix) ? String(rule.prefix) : archiveType.slice(0, 2).toUpperCase();
  const useYear = !!(rule && rule.useYear);
  const seqLength = Math.max(1, Math.min(10, Number(rule && rule.seqLength) || 4));
  let seq = await getConfigVal(seqKey);
  if (seq === undefined || seq === null) seq = 0;
  seq = Number(seq) || 0;
  const nextSeq = seq + 1;
  await setConfigVal(seqKey, nextSeq);
  const year = useYear ? String(new Date().getFullYear()) : '';
  return prefix + year + String(nextSeq).padStart(seqLength, '0');
}

async function getCodeRules(identity, params) {
  const rules = {};
  for (const t of CODE_ARCHIVE_TYPES) {
    const v = await getConfigVal('code_rule_' + t);
    if (v !== undefined && v !== null) {
      try {
        rules[t] = typeof v === 'string' ? JSON.parse(v) : v;
      } catch (e) {
        rules[t] = { prefix: '', useYear: false, seqLength: 4 };
      }
    } else {
      rules[t] = { prefix: t.slice(0, 2).toUpperCase(), useYear: false, seqLength: 4 };
    }
  }
  return ok(rules);
}

async function saveCodeRule(identity, params) {
  const { archiveType, prefix, useYear, seqLength } = params;
  if (!archiveType || !CODE_ARCHIVE_TYPES.includes(archiveType)) return fail('无效的档案类型');
  const value = {
    prefix: String(prefix || '').trim(),
    useYear: useYear === true || useYear === 1,
    seqLength: Math.max(1, Math.min(10, Number(seqLength) || 4)),
  };
  await setConfigVal('code_rule_' + archiveType, JSON.stringify(value));
  return ok({});
}

// ---------- 考试类别 exam_categories ----------
async function listCategories(identity, params) {
  const q = { isDeleted: 0 };
  if (params.status !== undefined && params.status !== '') q.status = Number(params.status);
  const { data } = await db.collection('exam_categories').where(q).orderBy('createTime', 'desc').get();
  return ok(data || []);
}

async function saveCategory(identity, params) {
  const { _id, name, code, mainDept, certType, validYears, description, status } = params;
  if (!name || !String(name).trim()) return fail('类别名称必填');
  let codeVal = String(code || '').trim();
  if (!_id && !codeVal) codeVal = await generateNextCode(identity, 'exam_category');
  const doc = {
    name: String(name).trim(),
    code: codeVal,
    mainDept: String(mainDept || '').trim(),
    certType: String(certType || '国家证书').trim(),
    validYears: Number(validYears) || 0,
    description: description != null ? String(description) : '',
    status: status === 0 ? 0 : 1,
    updateTime: now(),
  };
  if (_id) {
    await db.collection('exam_categories').doc(_id).update({ data: doc });
    return ok({ _id });
  }
  doc.createTime = now();
  doc.isDeleted = 0;
  const res = await db.collection('exam_categories').add({ data: doc });
  return ok({ _id: res._id });
}

async function toggleCategory(identity, params) {
  const { _id, enabled } = params;
  if (!_id) return fail('缺少 _id');
  await db.collection('exam_categories').doc(_id).update({
    data: { status: enabled === 1 || enabled === true ? 1 : 0, updateTime: now() },
  });
  return ok({});
}

// ---------- 工种 exam_jobs ----------
async function listJobs(identity, params) {
  const q = { isDeleted: 0 };
  if (params.categoryId) q.categoryId = params.categoryId;
  if (params.status !== undefined && params.status !== '') q.status = Number(params.status);
  const { data } = await db.collection('exam_jobs').where(q).orderBy('sortOrder', 'asc').orderBy('createTime', 'desc').get();
  return ok(data || []);
}

async function saveJob(identity, params) {
  const { _id, name, code, categoryId, availableGrades, sortOrder, status } = params;
  if (!name || !String(name).trim()) return fail('工种名称必填');
  let codeVal = String(code || '').trim();
  if (!_id && !codeVal) codeVal = await generateNextCode(identity, 'exam_job');
  const doc = {
    name: String(name).trim(),
    code: codeVal,
    categoryId: categoryId || null,
    availableGrades: Array.isArray(availableGrades) ? availableGrades : [],
    sortOrder: Number(sortOrder) || 0,
    status: status === 0 ? 0 : 1,
    updateTime: now(),
  };
  if (_id) {
    await db.collection('exam_jobs').doc(_id).update({ data: doc });
    return ok({ _id });
  }
  doc.createTime = now();
  doc.isDeleted = 0;
  const res = await db.collection('exam_jobs').add({ data: doc });
  return ok({ _id: res._id });
}

async function toggleJob(identity, params) {
  const { _id, enabled } = params;
  if (!_id) return fail('缺少 _id');
  await db.collection('exam_jobs').doc(_id).update({
    data: { status: enabled === 1 || enabled === true ? 1 : 0, updateTime: now() },
  });
  return ok({});
}

// ---------- 等级 exam_grades ----------
async function listGrades(identity, params) {
  const q = { isDeleted: 0 };
  if (params.status !== undefined && params.status !== '') q.status = Number(params.status);
  const { data } = await db.collection('exam_grades').where(q).orderBy('weight', 'asc').get();
  return ok(data || []);
}

async function saveGrade(identity, params) {
  const { _id, name, code, weight, status } = params;
  if (!name || !String(name).trim()) return fail('等级名称必填');
  let codeVal = String(code || '').trim();
  if (!_id && !codeVal) codeVal = await generateNextCode(identity, 'exam_grade');
  const doc = {
    name: String(name).trim(),
    code: codeVal,
    weight: Number(weight) ?? 0,
    status: status === 0 ? 0 : 1,
    updateTime: now(),
  };
  if (params.conditions && typeof params.conditions === 'object') doc.conditions = params.conditions;
  if (_id) {
    await db.collection('exam_grades').doc(_id).update({ data: doc });
    return ok({ _id });
  }
  doc.createTime = now();
  doc.isDeleted = 0;
  const res = await db.collection('exam_grades').add({ data: doc });
  return ok({ _id: res._id });
}

async function toggleGrade(identity, params) {
  const { _id, enabled } = params;
  if (!_id) return fail('缺少 _id');
  await db.collection('exam_grades').doc(_id).update({
    data: { status: enabled === 1 || enabled === true ? 1 : 0, updateTime: now() },
  });
  return ok({});
}

// ---------- 价格标准 price_standards ----------
async function listPrices(identity, params) {
  const q = { isDeleted: 0 };
  if (params.jobId) q.jobId = params.jobId;
  if (params.gradeId) q.gradeId = params.gradeId;
  if (params.status !== undefined && params.status !== '') q.status = Number(params.status);
  const { data } = await db.collection('price_standards').where(q).orderBy('createTime', 'desc').get();
  return ok(data || []);
}

async function savePrice(identity, params) {
  const { _id, name, jobId, gradeId, checkType, regions, fee, serviceFee, serviceContent, validFrom, validTo, status } = params;
  if (!jobId) return fail('请选择工种');
  const doc = {
    name: String(name || '').trim() || null,
    jobId: String(jobId),
    gradeId: gradeId || null,
    checkType: String(checkType || '初考').trim(),
    regions: Array.isArray(regions) ? regions : [],
    fee: Number(fee) || 0,
    serviceFee: Number(serviceFee) || 0,
    serviceContent: String(serviceContent || '').trim(),
    validFrom: validFrom || null,
    validTo: validTo || null,
    status: status === 0 ? 0 : 1,
    updateTime: now(),
  };
  if (_id) {
    await db.collection('price_standards').doc(_id).update({ data: doc });
    return ok({ _id });
  }
  doc.createTime = now();
  doc.isDeleted = 0;
  const res = await db.collection('price_standards').add({ data: doc });
  return ok({ _id: res._id });
}

async function togglePrice(identity, params) {
  const { _id, enabled } = params;
  if (!_id) return fail('缺少 _id');
  await db.collection('price_standards').doc(_id).update({
    data: { status: enabled === 1 || enabled === true ? 1 : 0, updateTime: now() },
  });
  return ok({});
}

// ---------- 属地 regions（树形，扩展字段） ----------
async function listRegions(identity, params) {
  const q = { isDeleted: 0 };
  if (params.parentId !== undefined) q.parentId = params.parentId || null;
  const { data } = await db.collection('regions').where(q).orderBy('code', 'asc').get();
  return ok(data || []);
}

async function saveRegionMaster(identity, params) {
  const { _id, name, code, parentId, adminIds, wxpayMchId, contact, contactPhone, status } = params;
  if (!name || !String(name).trim()) return fail('属地名称必填');
  let codeVal = String(code || '').trim();
  if (!_id && !codeVal) codeVal = await generateNextCode(identity, 'region');
  const doc = {
    name: String(name).trim(),
    code: codeVal,
    parentId: parentId || null,
    adminIds: Array.isArray(adminIds) ? adminIds : [],
    wxpayMchId: String(wxpayMchId || '').trim() || null,
    contact: String(contact || '').trim() || null,
    contactPhone: String(contactPhone || '').trim() || null,
    status: status === 0 ? 0 : 1,
    updateTime: now(),
  };
  if (_id) {
    await db.collection('regions').doc(_id).update({ data: doc });
    return ok({ _id });
  }
  doc.createTime = now();
  doc.isDeleted = 0;
  const res = await db.collection('regions').add({ data: doc });
  return ok({ _id: res._id });
}

async function toggleRegionMaster(identity, params) {
  const { _id, enabled } = params;
  if (!_id) return fail('缺少 _id');
  await db.collection('regions').doc(_id).update({
    data: { status: enabled === 1 || enabled === true ? 1 : 0, updateTime: now() },
  });
  return ok({});
}

// ---------- 学员类别 student_categories ----------
async function listStudentCategories(identity, params) {
  const q = { isDeleted: 0 };
  if (params.status !== undefined && params.status !== '') q.status = Number(params.status);
  const { data } = await db.collection('student_categories').where(q).orderBy('sortOrder', 'asc').orderBy('createTime', 'desc').get();
  return ok(data || []);
}

async function saveStudentCategory(identity, params) {
  const { _id, name, code, sortOrder, status } = params;
  if (!name || !String(name).trim()) return fail('学员类别名称必填');
  let codeVal = String(code || '').trim();
  if (!_id && !codeVal) codeVal = await generateNextCode(identity, 'student_category');
  const doc = {
    name: String(name).trim(),
    code: codeVal,
    sortOrder: Number(sortOrder) || 0,
    status: status === 0 ? 0 : 1,
    updateTime: now(),
  };
  if (_id) {
    await db.collection('student_categories').doc(_id).update({ data: doc });
    return ok({ _id });
  }
  doc.createTime = now();
  doc.isDeleted = 0;
  const res = await db.collection('student_categories').add({ data: doc });
  return ok({ _id: res._id });
}

async function toggleStudentCategory(identity, params) {
  const { _id, enabled } = params;
  if (!_id) return fail('缺少 _id');
  await db.collection('student_categories').doc(_id).update({
    data: { status: enabled === 1 || enabled === true ? 1 : 0, updateTime: now() },
  });
  return ok({});
}

// ---------- 机构 organizations ----------
async function listOrganizations(identity, params) {
  const q = { isDeleted: 0 };
  if (params.status !== undefined && params.status !== '') q.status = Number(params.status);
  const { data } = await db.collection('organizations').where(q).orderBy('createTime', 'desc').get();
  return ok(data || []);
}

async function saveOrganization(identity, params) {
  const { _id, name, code, contact, contactPhone, status } = params;
  if (!name || !String(name).trim()) return fail('机构名称必填');
  let codeVal = String(code || '').trim();
  if (!_id && !codeVal) codeVal = await generateNextCode(identity, 'organization');
  const doc = {
    name: String(name).trim(),
    code: codeVal,
    contact: String(contact || '').trim() || null,
    contactPhone: String(contactPhone || '').trim() || null,
    status: status === 0 ? 0 : 1,
    updateTime: now(),
  };
  if (_id) {
    await db.collection('organizations').doc(_id).update({ data: doc });
    return ok({ _id });
  }
  doc.createTime = now();
  doc.isDeleted = 0;
  const res = await db.collection('organizations').add({ data: doc });
  return ok({ _id: res._id });
}

async function toggleOrganization(identity, params) {
  const { _id, enabled } = params;
  if (!_id) return fail('缺少 _id');
  await db.collection('organizations').doc(_id).update({
    data: { status: enabled === 1 || enabled === true ? 1 : 0, updateTime: now() },
  });
  return ok({});
}

// ---------- 部门 departments（树形） ----------
async function listDepartments(identity, params) {
  const q = { isDeleted: 0 };
  if (params.parentId !== undefined) q.parentId = params.parentId || null;
  if (params.organizationId) q.organizationId = params.organizationId;
  if (params.status !== undefined && params.status !== '') q.status = Number(params.status);
  const { data } = await db.collection('departments').where(q).orderBy('sortOrder', 'asc').orderBy('createTime', 'desc').get();
  return ok(data || []);
}

async function saveDepartment(identity, params) {
  const { _id, name, parentId, organizationId, leaderId, sortOrder, status } = params;
  if (!name || !String(name).trim()) return fail('部门名称必填');
  const doc = {
    name: String(name).trim(),
    parentId: parentId || null,
    organizationId: organizationId || null,
    leaderId: leaderId || null,
    sortOrder: Number(sortOrder) || 0,
    status: status === 0 ? 0 : 1,
    updateTime: now(),
  };
  if (_id) {
    await db.collection('departments').doc(_id).update({ data: doc });
    return ok({ _id });
  }
  doc.createTime = now();
  doc.isDeleted = 0;
  const res = await db.collection('departments').add({ data: doc });
  return ok({ _id: res._id });
}

async function toggleDepartment(identity, params) {
  const { _id, enabled } = params;
  if (!_id) return fail('缺少 _id');
  await db.collection('departments').doc(_id).update({
    data: { status: enabled === 1 || enabled === true ? 1 : 0, updateTime: now() },
  });
  return ok({});
}

// ---------- 企业客户 enterprise_customers ----------
async function listEnterpriseCustomers(identity, params) {
  const q = { isDeleted: 0 };
  if (params.status !== undefined && params.status !== '') q.status = Number(params.status);
  const { data } = await db.collection('enterprise_customers').where(q).orderBy('createTime', 'desc').get();
  return ok(data || []);
}

async function saveEnterpriseCustomer(identity, params) {
  const { _id, name, code, contact, contactPhone, address, taxNo, bankAccount, remark, status } = params;
  if (!name || !String(name).trim()) return fail('企业客户名称必填');
  let codeVal = String(code || '').trim();
  if (!_id && !codeVal) codeVal = await generateNextCode(identity, 'enterprise_customer');
  const doc = {
    name: String(name).trim(),
    code: codeVal,
    contact: String(contact || '').trim() || null,
    contactPhone: String(contactPhone || '').trim() || null,
    address: String(address || '').trim() || null,
    taxNo: String(taxNo || '').trim() || null,
    bankAccount: String(bankAccount || '').trim() || null,
    remark: String(remark || '').trim() || null,
    status: status === 0 ? 0 : 1,
    updateTime: now(),
  };
  if (_id) {
    await db.collection('enterprise_customers').doc(_id).update({ data: doc });
    return ok({ _id });
  }
  doc.createTime = now();
  doc.isDeleted = 0;
  const res = await db.collection('enterprise_customers').add({ data: doc });
  return ok({ _id: res._id });
}

async function toggleEnterpriseCustomer(identity, params) {
  const { _id, enabled } = params;
  if (!_id) return fail('缺少 _id');
  await db.collection('enterprise_customers').doc(_id).update({
    data: { status: enabled === 1 || enabled === true ? 1 : 0, updateTime: now() },
  });
  return ok({});
}

// ---------- 供应商 suppliers ----------
async function listSuppliers(identity, params) {
  const q = { isDeleted: 0 };
  if (params.status !== undefined && params.status !== '') q.status = Number(params.status);
  const { data } = await db.collection('suppliers').where(q).orderBy('createTime', 'desc').get();
  return ok(data || []);
}

async function saveSupplier(identity, params) {
  const { _id, name, code, contact, contactPhone, address, remark, status } = params;
  if (!name || !String(name).trim()) return fail('供应商名称必填');
  let codeVal = String(code || '').trim();
  if (!_id && !codeVal) codeVal = await generateNextCode(identity, 'supplier');
  const doc = {
    name: String(name).trim(),
    code: codeVal,
    contact: String(contact || '').trim() || null,
    contactPhone: String(contactPhone || '').trim() || null,
    address: String(address || '').trim() || null,
    remark: String(remark || '').trim() || null,
    status: status === 0 ? 0 : 1,
    updateTime: now(),
  };
  if (_id) {
    await db.collection('suppliers').doc(_id).update({ data: doc });
    return ok({ _id });
  }
  doc.createTime = now();
  doc.isDeleted = 0;
  const res = await db.collection('suppliers').add({ data: doc });
  return ok({ _id: res._id });
}

async function toggleSupplier(identity, params) {
  const { _id, enabled } = params;
  if (!_id) return fail('缺少 _id');
  await db.collection('suppliers').doc(_id).update({
    data: { status: enabled === 1 || enabled === true ? 1 : 0, updateTime: now() },
  });
  return ok({});
}

// ---------- 资料模板 file_templates ----------
async function listFileTemplates(identity, params) {
  const q = { isDeleted: 0 };
  if (params.jobId) q.jobId = params.jobId;
  if (params.gradeId) q.gradeId = params.gradeId;
  const { data } = await db.collection('file_templates').where(q).get();
  return ok(data || []);
}

async function saveFileTemplate(identity, params) {
  const { _id, name, jobId, gradeId, forRetake, items, status } = params;
  if (!jobId) return fail('请选择工种');
  const doc = {
    name: String(name || '').trim() || null,
    jobId: String(jobId),
    gradeId: gradeId || null,
    forRetake: forRetake === true || forRetake === 1,
    items: Array.isArray(items) ? items : [],
    status: status === 0 ? 0 : 1,
    updateTime: now(),
  };
  if (_id) {
    await db.collection('file_templates').doc(_id).update({ data: doc });
    return ok({ _id });
  }
  doc.createTime = now();
  doc.isDeleted = 0;
  const res = await db.collection('file_templates').add({ data: doc });
  return ok({ _id: res._id });
}

exports.main = async (event, context) => {
  const parsed = parseEvent(event);
  const cloudContext = (context && context.OPENID) ? context : {};
  const authHeader = parsed.headers?.authorization || parsed.headers?.Authorization;
  let admin = await requireAdmin(authHeader, cloudContext, parsed);
  if (!admin) admin = allowAdminFromQuery(event, parsed);
  if (!admin) return fail('需要管理员权限', 403);

  try {
    const path = getPath(parsed);
    const r = (suffix, method) => parsed.isHttp && parsed.method === method && (path === suffix || path.endsWith(suffix));

    if (r('/master/code-rules', 'GET')) return await getCodeRules(admin, parsed.params);
    if (r('/master/code-rule/save', 'POST')) return await saveCodeRule(admin, parsed.params);

    if (r('/master/categories', 'GET')) return await listCategories(admin, parsed.params);
    if (r('/master/category/save', 'POST')) return await saveCategory(admin, parsed.params);
    if (r('/master/category/toggle', 'POST')) return await toggleCategory(admin, parsed.params);

    if (r('/master/jobs', 'GET')) return await listJobs(admin, parsed.params);
    if (r('/master/job/save', 'POST')) return await saveJob(admin, parsed.params);
    if (r('/master/job/toggle', 'POST')) return await toggleJob(admin, parsed.params);

    if (r('/master/grades', 'GET')) return await listGrades(admin, parsed.params);
    if (r('/master/grade/save', 'POST')) return await saveGrade(admin, parsed.params);
    if (r('/master/grade/toggle', 'POST')) return await toggleGrade(admin, parsed.params);

    if (r('/master/prices', 'GET')) return await listPrices(admin, parsed.params);
    if (r('/master/price/save', 'POST')) return await savePrice(admin, parsed.params);
    if (r('/master/price/toggle', 'POST')) return await togglePrice(admin, parsed.params);

    if (r('/master/regions', 'GET')) return await listRegions(admin, parsed.params);
    if (r('/master/region/save', 'POST')) return await saveRegionMaster(admin, parsed.params);
    if (r('/master/region/toggle', 'POST')) return await toggleRegionMaster(admin, parsed.params);

    if (r('/master/student-categories', 'GET')) return await listStudentCategories(admin, parsed.params);
    if (r('/master/student-category/save', 'POST')) return await saveStudentCategory(admin, parsed.params);
    if (r('/master/student-category/toggle', 'POST')) return await toggleStudentCategory(admin, parsed.params);

    if (r('/master/organizations', 'GET')) return await listOrganizations(admin, parsed.params);
    if (r('/master/organization/save', 'POST')) return await saveOrganization(admin, parsed.params);
    if (r('/master/organization/toggle', 'POST')) return await toggleOrganization(admin, parsed.params);

    if (r('/master/departments', 'GET')) return await listDepartments(admin, parsed.params);
    if (r('/master/department/save', 'POST')) return await saveDepartment(admin, parsed.params);
    if (r('/master/department/toggle', 'POST')) return await toggleDepartment(admin, parsed.params);

    if (r('/master/enterprise-customers', 'GET')) return await listEnterpriseCustomers(admin, parsed.params);
    if (r('/master/enterprise-customer/save', 'POST')) return await saveEnterpriseCustomer(admin, parsed.params);
    if (r('/master/enterprise-customer/toggle', 'POST')) return await toggleEnterpriseCustomer(admin, parsed.params);

    if (r('/master/suppliers', 'GET')) return await listSuppliers(admin, parsed.params);
    if (r('/master/supplier/save', 'POST')) return await saveSupplier(admin, parsed.params);
    if (r('/master/supplier/toggle', 'POST')) return await toggleSupplier(admin, parsed.params);

    if (r('/master/templates', 'GET')) return await listFileTemplates(admin, parsed.params);
    if (r('/master/template/save', 'POST')) return await saveFileTemplate(admin, parsed.params);

    return fail('接口不存在', 404);
  } catch (err) {
    console.error('fn-master error', err);
    return fail(err.message || '服务器错误', 500);
  }
};
