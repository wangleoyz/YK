/**
 * 云函数 fn-permission - 权限管理（V3）
 * 角色 CRUD、操作日志写入与查询 | 环境: cloud1-9glxfxp44fad9c36
 */
const cloud = require('wx-server-sdk');
cloud.init({ env: 'cloud1-9glxfxp44fad9c36' });
const db = cloud.database();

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

// ---------- 角色 roles ----------
async function listRoles(identity, params) {
  const q = { isDeleted: 0 };
  const { data } = await db.collection('roles').where(q).orderBy('createTime', 'desc').get();
  return ok(data || []);
}

async function saveRole(identity, params) {
  const { _id, name, code, menuPerms, dataScope, description, status } = params;
  if (!name || !String(name).trim()) return fail('角色名称必填');
  const doc = {
    name: String(name).trim(),
    code: String(code || '').trim(),
    menuPerms: Array.isArray(menuPerms) ? menuPerms : [],
    dataScope: String(dataScope || 'all').trim(),
    description: String(description || '').trim(),
    status: status === 0 ? 0 : 1,
    updateTime: now(),
  };
  if (_id) {
    await db.collection('roles').doc(_id).update({ data: doc });
    return ok({ _id });
  }
  doc.createTime = now();
  doc.isDeleted = 0;
  const res = await db.collection('roles').add({ data: doc });
  return ok({ _id: res._id });
}

async function toggleRole(identity, params) {
  const { _id, enabled } = params;
  if (!_id) return fail('缺少 _id');
  await db.collection('roles').doc(_id).update({
    data: { status: enabled === 1 || enabled === true ? 1 : 0, updateTime: now() },
  });
  return ok({});
}

// ---------- 操作日志 operate_logs ----------
async function listLogs(identity, params) {
  const _ = db.command;
  const { page = 1, pageSize = 20, adminId, module, action, startTime, endTime } = params;
  const skip = (Number(page) - 1) * Math.min(Number(pageSize) || 20, 100);
  const limit = Math.min(Number(pageSize) || 20, 100);
  const q = {};
  if (adminId) q.adminId = adminId;
  if (module) q.module = module;
  if (action) q.action = action;
  if (startTime && endTime) {
    const start = Number(startTime) || new Date(startTime).getTime();
    const end = Number(endTime) || new Date(endTime).getTime();
    q.time = _.and(_.gte(start), _.lte(end));
  } else if (startTime) {
    q.time = _.gte(Number(startTime) || new Date(startTime).getTime());
  } else if (endTime) {
    q.time = _.lte(Number(endTime) || new Date(endTime).getTime());
  }
  const col = db.collection('operate_logs');
  const countRes = await col.where(q).count();
  const total = countRes.total || 0;
  const { data } = await col.where(q).orderBy('time', 'desc').skip(skip).limit(limit).get();
  return ok({ list: data || [], total });
}

async function writeLog(identity, params) {
  const { adminId, adminName, module, action, targetId, targetDesc, before, after, ip } = params;
  const doc = {
    adminId: adminId || identity.userId || 'admin',
    adminName: adminName || '管理员',
    module: String(module || '').trim(),
    action: String(action || '').trim(),
    targetId: targetId || null,
    targetDesc: targetDesc || null,
    before: before != null ? before : null,
    after: after != null ? after : null,
    ip: ip || null,
    time: Date.now(),
  };
  await db.collection('operate_logs').add({ data: doc });
  return ok({});
}

/** 当前用户权限（占位：返回全部菜单） */
async function getCurrentUser(identity, params) {
  return ok({
    userId: identity.userId,
    name: '管理员',
    roles: [{ code: 'SUPER_ADMIN', name: '超级管理员' }],
    menuPerms: ['*'],
    dataScope: 'all',
  });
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

    if (r('/permission/roles', 'GET')) return await listRoles(admin, parsed.params);
    if (r('/permission/role/save', 'POST')) return await saveRole(admin, parsed.params);
    if (r('/permission/role/toggle', 'POST')) return await toggleRole(admin, parsed.params);

    if (r('/permission/logs', 'GET')) return await listLogs(admin, parsed.params);
    if (r('/permission/log', 'POST')) return await writeLog(admin, parsed.params);

    if (r('/permission/me', 'GET')) return await getCurrentUser(admin, parsed.params);

    return fail('接口不存在', 404);
  } catch (err) {
    console.error('fn-permission error', err);
    return fail(err.message || '服务器错误', 500);
  }
};
