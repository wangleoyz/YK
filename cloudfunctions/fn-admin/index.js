/**
 * 云函数 fn-admin - 系统模块
 * 系统配置/账号/属地/付款账号 | 环境: cloud1-9glxfxp44fad9c36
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

async function getRegions(identity, params) {
  const { data } = await db.collection('regions').where({ isDeleted: 0 }).get();
  return ok(data || []);
}

async function regionSave(identity, params) {
  const { _id, name, code } = params;
  const now = db.serverDate();
  if (_id) {
    await db.collection('regions').doc(_id).update({ data: { name: String(name || '').trim(), code: String(code || '').trim(), updateTime: now } });
    return ok({});
  }
  await db.collection('regions').add({
    data: { name: String(name || '').trim(), code: String(code || '').trim(), status: 1, createTime: now, updateTime: now, isDeleted: 0 },
  });
  return ok({});
}

async function regionToggle(identity, params) {
  const { _id, enabled } = params;
  if (!_id) return fail('缺少 _id');
  await db.collection('regions').doc(_id).update({
    data: { status: enabled === 1 || enabled === true ? 1 : 0, updateTime: db.serverDate() },
  });
  return ok({});
}

async function getConfig(identity, params) {
  const { key } = params;
  const col = db.collection('sys_config');
  const q = key ? { key, isDeleted: 0 } : { isDeleted: 0 };
  const { data } = await col.where(q).get();
  return ok(key ? (data && data[0] ? data[0].value : null) : (data || []));
}

async function setConfig(identity, params) {
  const { key, value } = params;
  if (!key) return fail('缺少 key');
  const col = db.collection('sys_config');
  const exist = await col.where({ key }).get();
  const now = db.serverDate();
  if (exist.data && exist.data.length > 0) {
    await col.doc(exist.data[0]._id).update({ data: { value, updateTime: now } });
  } else {
    await col.add({ data: { key, value, createTime: now, updateTime: now, isDeleted: 0 } });
  }
  return ok({});
}

async function getAdminAccounts(identity, params) {
  const col = db.collection('sys_config');
  const res = await col.where({ key: 'admin_accounts', isDeleted: 0 }).limit(1).get();
  const raw = res.data && res.data[0] ? res.data[0].value : null;
  let list = [];
  try {
    if (raw) list = typeof raw === 'string' ? JSON.parse(raw) : raw;
  } catch (e) {}
  return ok(Array.isArray(list) ? list : []);
}

async function saveAdminAccount(identity, params) {
  const { _id, name, email, region, role } = params;
  const col = db.collection('sys_config');
  const res = await col.where({ key: 'admin_accounts', isDeleted: 0 }).limit(1).get();
  let list = [];
  try {
    if (res.data && res.data[0] && res.data[0].value)
      list = typeof res.data[0].value === 'string' ? JSON.parse(res.data[0].value) : res.data[0].value;
  } catch (e) {}
  if (!Array.isArray(list)) list = [];
  const item = { id: _id || 'adm_' + Date.now(), name: String(name || '').trim(), email: String(email || '').trim(), region: String(region || '').trim(), role: String(role || '管理员').trim(), status: 1, lastLogin: '' };
  const idx = list.findIndex((a) => a.id === _id);
  if (idx >= 0) {
    list[idx] = { ...list[idx], name: item.name, email: item.email, region: item.region, role: item.role };
  } else {
    list.push(item);
  }
  const exist = await col.where({ key: 'admin_accounts' }).get();
  const now = db.serverDate();
  if (exist.data && exist.data.length > 0) {
    await col.doc(exist.data[0]._id).update({ data: { value: JSON.stringify(list), updateTime: now } });
  } else {
    await col.add({ data: { key: 'admin_accounts', value: JSON.stringify(list), createTime: now, updateTime: now, isDeleted: 0 } });
  }
  return ok({});
}

async function toggleAdminAccount(identity, params) {
  const { _id, enabled } = params;
  if (!_id) return fail('缺少 _id');
  const col = db.collection('sys_config');
  const res = await col.where({ key: 'admin_accounts', isDeleted: 0 }).limit(1).get();
  let list = [];
  try {
    if (res.data && res.data[0] && res.data[0].value)
      list = typeof res.data[0].value === 'string' ? JSON.parse(res.data[0].value) : res.data[0].value;
  } catch (e) {}
  const idx = list.findIndex((a) => a.id === _id);
  if (idx < 0) return fail('账号不存在');
  list[idx].status = enabled === 1 || enabled === true ? 1 : 0;
  const exist = await col.where({ key: 'admin_accounts' }).get();
  const now = db.serverDate();
  await col.doc(exist.data[0]._id).update({ data: { value: JSON.stringify(list), updateTime: now } });
  return ok({});
}

exports.main = async (event, context) => {
  const parsed = parseEvent(event);
  const cloudContext = (context && context.OPENID) ? context : {};
  const authHeader = parsed.headers?.authorization || parsed.headers?.Authorization;
  let admin = await requireAdmin(authHeader, cloudContext, parsed);
  if (!admin) admin = allowAdminFromQuery(event, parsed);
  if (!admin) return fail('需要管理员权限', 403);

  const pathForRoute = (parsed.params && parsed.params._path) || parsed.path || '';
  const path = String(pathForRoute).trim().replace(/^\/+/, '/') || '/';
  const route = (suffix, method) =>
    parsed.isHttp && parsed.method === method && (path === suffix || path.endsWith(suffix));

  try {
    if (route('/admin/regions', 'GET')) return await getRegions(admin, parsed.params);
    if (route('/admin/region/save', 'POST')) return await regionSave(admin, parsed.params);
    if (route('/admin/region/toggle', 'POST')) return await regionToggle(admin, parsed.params);
    if (route('/admin/config', 'GET')) return await getConfig(admin, parsed.params);
    if (route('/admin/config', 'POST')) return await setConfig(admin, parsed.params);
    if (route('/admin/accounts', 'GET')) return await getAdminAccounts(admin, parsed.params);
    if (route('/admin/account/save', 'POST')) return await saveAdminAccount(admin, parsed.params);
    if (route('/admin/account/toggle', 'POST')) return await toggleAdminAccount(admin, parsed.params);
    return fail('接口不存在', 404);
  } catch (err) {
    console.error('fn-admin error', err);
    return fail(err.message || '服务器错误', 500);
  }
};
