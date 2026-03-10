/**
 * 云函数 fn-user - 用户模块
 * 注册/微信登录/个人信息/权限校验/属地 | 环境: cloud1-9glxfxp44fad9c36
 */
const cloud = require('wx-server-sdk');
cloud.init({ env: 'cloud1-9glxfxp44fad9c36' });
const db = cloud.database();
const _ = db.command;

// 统一响应与鉴权（部署时若无法 require 上级目录可改为内联）
let ok, fail, parseEvent, verifyToken;
try {
  const c = require('../common/index.js');
  ok = c.ok; fail = c.fail; parseEvent = c.parseEvent; verifyToken = c.verifyToken;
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
    return { isHttp: false, action: ev.action, params: ev, headers: {} };
  };
  verifyToken = async (header, ctx) => {
    if (ctx && ctx.OPENID) return { userId: ctx.OPENID, isAdmin: false, openid: ctx.OPENID };
    const t = (header || '').replace(/^Bearer\s+/i, '').trim();
    if (!t) return null;
    if (t === 'admin-token-placeholder') return { userId: 'admin', isAdmin: true };
    return { userId: t, isAdmin: false };
  };
}

function allowAdminFromQuery(event, parsed) {
  const q = event.queryStringParameters || {};
  const p = (parsed && parsed.params) || {};
  const token = q._adminToken || p._adminToken;
  return token === 'admin-token-placeholder' ? { userId: 'admin', isAdmin: true } : null;
}

async function getConfigVal(key) {
  const { data } = await db.collection('sys_config').where({ key, isDeleted: 0 }).limit(1).get();
  return data && data[0] ? data[0].value : undefined;
}

async function setConfigVal(key, value) {
  const exist = await db.collection('sys_config').where({ key }).get();
  const now = db.serverDate();
  if (exist.data && exist.data.length > 0) {
    await db.collection('sys_config').doc(exist.data[0]._id).update({ data: { value, updateTime: now } });
  } else {
    await db.collection('sys_config').add({ data: { key, value, createTime: now, updateTime: now, isDeleted: 0 } });
  }
}

async function generateNextStudentCode() {
  const ruleKey = 'code_rule_student';
  const seqKey = 'code_seq_student';
  let rule = await getConfigVal(ruleKey);
  if (rule && typeof rule === 'string') try { rule = JSON.parse(rule); } catch (e) { rule = null; }
  const prefix = (rule && rule.prefix) ? String(rule.prefix) : 'XY';
  const useYear = !!(rule && rule.useYear);
  const seqLength = Math.max(1, Math.min(10, Number(rule && rule.seqLength) || 6));
  let seq = await getConfigVal(seqKey);
  if (seq === undefined || seq === null) seq = 0;
  seq = Number(seq) || 0;
  const nextSeq = seq + 1;
  await setConfigVal(seqKey, nextSeq);
  const year = useYear ? String(new Date().getFullYear()) : '';
  return prefix + year + String(nextSeq).padStart(seqLength, '0');
}

async function login(identity, params) {
  const { code } = params;
  if (!code) return fail('缺少 code');
  // TODO: 调用微信 code2Session 获取 openid/session_key，此处返回占位
  const openid = 'openid_' + (code || 'placeholder');
  const users = db.collection('users');
  const { data: exists } = await users.where({ openid }).limit(1).get();
  let userId;
  if (exists && exists.length > 0) {
    userId = exists[0]._id;
  } else {
    const res = await users.add({ data: { openid, createTime: db.serverDate(), updateTime: db.serverDate(), isDeleted: 0 } });
    userId = res._id;
  }
  return ok({ userId, openid, token: 'user-' + userId });
}

async function getProfile(identity, params) {
  const userId = identity.userId || identity.openid;
  const { data } = await db.collection('users').doc(userId).get();
  if (!data) return fail('用户不存在', 404);
  const out = { _id: data._id, name: data.name, phone: data.phone, region: data.region, role: data.role };
  return ok(out);
}

async function updateProfile(identity, params) {
  const userId = identity.userId || identity.openid;
  const { name, phone, region } = params;
  await db.collection('users').doc(userId).update({ data: { name, phone, region, updateTime: db.serverDate() } });
  return ok({});
}

/** 管理端：学员列表，分页+region+keyword，聚合最近一条报名 */
async function userList(identity, params) {
  if (!identity.isAdmin) return fail('需要管理员权限', 403);
  const { page = 1, pageSize = 20, region, keyword } = params;
  const skip = (Math.max(1, Number(page)) - 1) * Math.min(100, Number(pageSize) || 20);
  const limit = Math.min(100, Number(pageSize) || 20);
  const usersCol = db.collection('users');
  const applyCol = db.collection('exam_applies');
  let q = { isDeleted: 0 };
  if (region) q.region = region;
  let users = [];
  if (keyword && String(keyword).trim()) {
    const k = String(keyword).trim();
    const allRes = await usersCol.where(q).orderBy('createTime', 'desc').limit(500).get();
    users = (allRes.data || []).filter((u) =>
      (u.name && String(u.name).indexOf(k) !== -1) ||
      (u.phone && String(u.phone).indexOf(k) !== -1) ||
      (u.userNo && String(u.userNo).indexOf(k) !== -1) ||
      (u.code && String(u.code).indexOf(k) !== -1)
    );
    const total = users.length;
    users = users.slice(skip, skip + limit);
    var totalRes = { total };
  } else {
    const totalRes0 = await usersCol.where(q).count();
    const listRes = await usersCol.where(q).orderBy('createTime', 'desc').skip(skip).limit(limit).get();
    users = listRes.data || [];
    var totalRes = totalRes0;
  }
  const list = [];
  for (const u of users) {
    const lastApplyRes = await applyCol.where({ userId: u._id, isDeleted: 0 }).orderBy('applyTime', 'desc').limit(1).get();
    const lastApply = (lastApplyRes.data && lastApplyRes.data[0]) ? {
      typeId: lastApplyRes.data[0].typeId,
      gradeId: lastApplyRes.data[0].gradeId,
      applyTime: lastApplyRes.data[0].applyTime,
      status: lastApplyRes.data[0].status,
    } : null;
    list.push({
      _id: u._id,
      userNo: u.userNo || u._id,
      name: u.name,
      phone: u.phone,
      idCard: u.idCard,
      region: u.region,
      role: u.role,
      gender: u.gender,
      education: u.education,
      major: u.major,
      age: u.age,
      company: u.company,
      categoryId: u.categoryId,
      code: u.code,
      salesId: u.salesId,
      salesName: u.salesName,
      advisorId: u.advisorId,
      advisorName: u.advisorName,
      createTime: u.createTime,
      lastApply,
    });
  }
  return ok({ list, total: totalRes.total });
}

/** 管理端：单个学员详情（用于学员档案 360） */
async function userDetail(identity, params) {
  if (!identity.isAdmin) return fail('需要管理员权限', 403);
  const { _id } = params;
  if (!_id) return fail('缺少 _id');
  const { data } = await db.collection('users').doc(_id).get();
  if (!data) return fail('学员不存在', 404);
  return ok({
    _id: data._id,
    userNo: data.userNo || data._id,
    name: data.name,
    phone: data.phone,
    idCard: data.idCard,
    region: data.region,
    role: data.role,
    gender: data.gender,
    education: data.education,
    major: data.major,
    age: data.age,
    company: data.company,
    categoryId: data.categoryId,
    code: data.code,
    salesId: data.salesId,
    salesName: data.salesName,
    advisorId: data.advisorId,
    advisorName: data.advisorName,
    createTime: data.createTime,
  });
}

/** 管理端：添加学员 */
async function userAdd(identity, params) {
  if (!identity.isAdmin) return fail('需要管理员权限', 403);
  const { name, phone, idCard, region, gender, education, major, age, company, categoryId, code, salesId, salesName, advisorId, advisorName } = params;
  if (!name || !phone) return fail('姓名、手机号为必填');
  const usersCol = db.collection('users');
  const now = db.serverDate();
  let codeVal = (code && String(code).trim()) || '';
  if (!codeVal) codeVal = await generateNextStudentCode();
  const doc = {
    openid: '',
    name: String(name).trim(),
    phone: String(phone).trim(),
    idCard: (idCard && String(idCard).trim()) || '',
    region: (region && String(region).trim()) || '',
    gender: (gender && String(gender).trim()) || '',
    education: (education && String(education).trim()) || '',
    major: (major && String(major).trim()) || '',
    company: (company && String(company).trim()) || '',
    role: 'student',
    categoryId: (categoryId && String(categoryId).trim()) || null,
    code: codeVal,
    salesId: (salesId && String(salesId).trim()) || null,
    salesName: (salesName && String(salesName).trim()) || null,
    advisorId: (advisorId && String(advisorId).trim()) || null,
    advisorName: (advisorName && String(advisorName).trim()) || null,
    createTime: now,
    updateTime: now,
    isDeleted: 0,
  };
  if (age != null && age !== '') {
    const n = Number(age);
    if (!Number.isNaN(n)) doc.age = n;
  }
  const res = await usersCol.add({ data: doc });
  return ok({ _id: res._id, userNo: res._id, code: codeVal });
}

/** 管理端：更新学员 */
async function userUpdate(identity, params) {
  if (!identity.isAdmin) return fail('需要管理员权限', 403);
  const { _id, name, phone, idCard, region, gender, education, major, age, company, categoryId, code, salesId, salesName, advisorId, advisorName } = params;
  if (!_id) return fail('缺少 _id');
  const usersCol = db.collection('users');
  const updateData = { updateTime: db.serverDate() };
  if (name !== undefined) updateData.name = String(name).trim();
  if (phone !== undefined) updateData.phone = String(phone).trim();
  if (idCard !== undefined) updateData.idCard = String(idCard).trim();
  if (region !== undefined) updateData.region = String(region).trim();
  if (gender !== undefined) updateData.gender = String(gender).trim();
  if (education !== undefined) updateData.education = String(education).trim();
  if (major !== undefined) updateData.major = String(major).trim();
  if (age !== undefined && age !== '') {
    const n = Number(age);
    if (!Number.isNaN(n)) updateData.age = n;
  }
  if (company !== undefined) updateData.company = String(company).trim();
  if (categoryId !== undefined) updateData.categoryId = (categoryId && String(categoryId).trim()) || null;
  if (code !== undefined) updateData.code = String(code).trim();
  if (salesId !== undefined) updateData.salesId = (salesId && String(salesId).trim()) || null;
  if (salesName !== undefined) updateData.salesName = (salesName && String(salesName).trim()) || null;
  if (advisorId !== undefined) updateData.advisorId = (advisorId && String(advisorId).trim()) || null;
  if (advisorName !== undefined) updateData.advisorName = (advisorName && String(advisorName).trim()) || null;
  await usersCol.doc(_id).update({ data: updateData });
  return ok({});
}

/** 管理端：销售人员/教务老师下拉列表（供学员分配用） */
async function staffList(identity, params) {
  if (!identity.isAdmin) return fail('需要管理员权限', 403);
  let sales = [];
  let advisor = [];
  try {
    const { data: staffData } = await db.collection('staff').where({ isDeleted: 0, status: 1 }).get();
    if (staffData && staffData.length > 0) {
      sales = (staffData.filter((s) => s.type === 'sales')).map((s) => ({ _id: s._id, name: s.name || s._id }));
      advisor = (staffData.filter((s) => s.type === 'advisor')).map((s) => ({ _id: s._id, name: s.name || s._id }));
    }
  } catch (e) {}
  return ok({ sales, advisor });
}

exports.main = async (event, context) => {
  const parsed = parseEvent(event);
  // 确保 GET 请求的 query 参数进入 params（部分网关可能未合并）
  if (parsed.isHttp && event.queryStringParameters && typeof event.queryStringParameters === 'object') {
    parsed.params = parsed.params || {};
    Object.assign(parsed.params, event.queryStringParameters);
  }
  const ctx = context && context.cloud ? undefined : (await cloud.getWXContext ? await cloud.getWXContext() : {});
  const cloudContext = context && context.cloud ? context : (ctx && ctx.OPENID ? { OPENID: ctx.OPENID } : {});
  const authHeader = (parsed.headers && (parsed.headers.authorization || parsed.headers.Authorization)) || null;
  let identity = await verifyToken(authHeader, cloudContext);
  if (!identity) identity = allowAdminFromQuery(event, parsed);

  const pathForRoute = (parsed.params && parsed.params._path) || parsed.path || '';
  const path = String(pathForRoute).trim().replace(/^\/+/, '/') || '/';
  const route = (suffix, method) =>
    parsed.isHttp && parsed.method === method && (path === suffix || path.endsWith(suffix));
  const run = async (handler, needAuth = true) => {
    if (needAuth && !identity) return fail('未授权', 401);
    return await handler(identity || {}, parsed.params);
  };

  try {
    if (route('/user/login', 'POST') || (!parsed.isHttp && parsed.action === 'login')) return await run((i, p) => login(i, p), false);
    if (route('/user/profile', 'GET') || (!parsed.isHttp && parsed.action === 'getProfile')) return await run(getProfile, true);
    if (route('/user/profile', 'POST') || (!parsed.isHttp && parsed.action === 'updateProfile')) return await run(updateProfile, true);
    if (route('/user/list', 'GET')) return await run(userList, true);
    if (route('/user/detail', 'GET')) return await run(userDetail, true);
    if (route('/user/add', 'POST')) return await run(userAdd, true);
    if (route('/user/update', 'POST')) return await run(userUpdate, true);
    if (route('/user/staff-list', 'GET')) return await run(staffList, true);
    return fail('接口不存在', 404);
  } catch (err) {
    console.error('fn-user error', err);
    return fail(err.message || '服务器错误', 500);
  }
};
