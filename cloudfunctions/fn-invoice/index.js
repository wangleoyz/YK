/**
 * 云函数 fn-invoice - 发票模块
 * 发票申请/审核/开票/下载 | 环境: cloud1-9glxfxp44fad9c36
 */
const cloud = require('wx-server-sdk');
cloud.init({ env: 'cloud1-9glxfxp44fad9c36' });
const db = cloud.database();
const _ = db.command;

let ok, fail, parseEvent, verifyToken, requireAdmin;
try {
  const c = require('../common/index.js');
  ok = c.ok; fail = c.fail; parseEvent = c.parseEvent; verifyToken = c.verifyToken; requireAdmin = c.requireAdmin;
} catch (e) {
  ok = (data) => ({ code: 200, msg: '操作成功', data, timestamp: Date.now() });
  fail = (msg, code = 400) => ({ code, msg, data: null, timestamp: Date.now() });
  parseEvent = (ev) => ev.body ? { isHttp: true, path: ev.path, method: (ev.httpMethod || 'GET').toUpperCase(), params: typeof ev.body === 'string' ? JSON.parse(ev.body || '{}') : (ev.body || {}), headers: ev.headers || {} } : { isHttp: false, params: ev, headers: {} };
  verifyToken = async (h, ctx) => (ctx && ctx.OPENID ? { userId: ctx.OPENID } : (h && h.replace(/^Bearer\s+/i, '').trim() ? { userId: 'admin', isAdmin: true } : null));
  requireAdmin = async (h) => (h && h.replace(/^Bearer\s+/i, '').trim() === 'admin-token-placeholder' ? { isAdmin: true } : null);
}

async function apply(identity, params) {
  const { payOrderId, amount, titleType, title, taxNo } = params;
  const userId = identity.userId || identity.openid;
  if (!payOrderId || !amount) return fail('缺少 payOrderId 或 amount');
  await db.collection('invoices').add({
    data: {
      userId,
      payOrderId,
      amount: Number(amount),
      titleType: titleType || 'personal',
      title: title || '',
      taxNo: taxNo || '',
      status: 0,
      createTime: db.serverDate(),
      updateTime: db.serverDate(),
      isDeleted: 0,
    },
  });
  return ok({});
}

async function list(identity, params) {
  const userId = identity.userId || identity.openid;
  const isAdmin = identity.isAdmin;
  const q = { isDeleted: 0 };
  if (!isAdmin) q.userId = userId;
  const { data } = await db.collection('invoices').where(q).orderBy('createTime', 'desc').limit(100).get();
  return ok(data || []);
}

exports.main = async (event, context) => {
  const parsed = parseEvent(event);
  const cloudContext = (context && context.OPENID) ? context : {};
  const authHeader = parsed.headers?.authorization || parsed.headers?.Authorization;
  const identity = await verifyToken(authHeader, cloudContext);

  const route = (path, method) => parsed.isHttp && parsed.path === path && parsed.method === method;

  try {
    if (route('/invoice/apply', 'POST')) return identity ? await apply(identity, parsed.params) : fail('未授权', 401);
    if (route('/invoice/list', 'GET')) return identity ? await list(identity, parsed.params) : fail('未授权', 401);
    return fail('接口不存在', 404);
  } catch (err) {
    console.error('fn-invoice error', err);
    return fail(err.message || '服务器错误', 500);
  }
};
