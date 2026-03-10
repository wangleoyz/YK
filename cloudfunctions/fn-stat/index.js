/**
 * 云函数 fn-stat - 统计模块
 * 报名/审核/支付多维度图表数据 | 环境: cloud1-9glxfxp44fad9c36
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
      if (ev.queryStringParameters && typeof ev.queryStringParameters === 'object')
        params = { ...ev.queryStringParameters };
      try {
        if (ev.body) Object.assign(params, typeof ev.body === 'string' ? JSON.parse(ev.body || '{}') : (ev.body || {}));
      } catch (err) {}
      return { isHttp: true, path: ev.path || '', method: (ev.httpMethod || 'GET').toUpperCase(), params, headers: ev.headers || {} };
    }
    return { isHttp: false, params: ev, headers: {} };
  };
  requireAdmin = async (h) => (h && h.replace(/^Bearer\s+/i, '').trim() === 'admin-token-placeholder' ? { isAdmin: true } : null);
}

async function dashboard(identity, params) {
  const applyCol = db.collection('exam_applies');
  const orderCol = db.collection('pay_orders');
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

  const pendingAudit = await applyCol.where({ isDeleted: 0, status: 2 }).count();
  const todayApply = await applyCol.where({ isDeleted: 0, applyTime: _.gte(new Date(todayStart)) }).count();
  const unpaidCount = await orderCol.where({ isDeleted: 0, payStatus: 0 }).count();

  const last7 = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const dayEnd = dayStart + 24 * 60 * 60 * 1000;
    const dayLabel = `${d.getMonth() + 1}/${d.getDate()}`;
    const reg = await applyCol.where({ isDeleted: 0, applyTime: _.and(_.gte(new Date(dayStart)), _.lt(new Date(dayEnd))) }).count();
    const pay = await orderCol.where({ isDeleted: 0, payTime: _.and(_.gte(new Date(dayStart)), _.lt(new Date(dayEnd))) }).count();
    last7.push({ date: dayLabel, registrations: reg.total, payments: pay.total });
  }

  return ok({
    pendingAudit: pendingAudit.total,
    todayApply: todayApply.total,
    unpaidCount: unpaidCount.total,
    trendData: last7,
  });
}

async function dailyApply(identity, params) {
  const { days = 30 } = params;
  const applyCol = db.collection('exam_applies');
  const list = [];
  const now = new Date();
  for (let i = Number(days) - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const dayEnd = dayStart + 24 * 60 * 60 * 1000;
    const res = await applyCol.where({ isDeleted: 0, applyTime: _.and(_.gte(new Date(dayStart)), _.lt(new Date(dayEnd))) }).count();
    list.push({ date: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, count: res.total });
  }
  return ok(list);
}

async function monthly(identity, params) {
  const { year, region, typeId } = params;
  const applyCol = db.collection('exam_applies');
  const orderCol = db.collection('pay_orders');
  const y = year ? Number(year) : new Date().getFullYear();
  const list = [];
  for (let m = 1; m <= 12; m++) {
    const monthStart = new Date(y, m - 1, 1).getTime();
    const monthEnd = new Date(y, m, 0, 23, 59, 59).getTime() + 1;
    let qApply = { isDeleted: 0, applyTime: _.and(_.gte(new Date(monthStart)), _.lt(new Date(monthEnd))) };
    if (region) qApply.region = region;
    if (typeId) qApply.typeId = typeId;
    const reg = await applyCol.where(qApply).count();
    const paid = await orderCol.where({ isDeleted: 0, payStatus: 1, payTime: _.and(_.gte(new Date(monthStart)), _.lt(new Date(monthEnd))) }).get();
    let amount = 0;
    (paid.data || []).forEach(o => { amount += Number(o.totalFee) || 0; });
    const auditPass = await applyCol.where({ ...qApply, status: 3 }).count();
    list.push({
      month: `${m}月`,
      registrations: reg.total,
      payments: (paid.data || []).length,
      amount: Math.round(amount * 100) / 100,
      audits: auditPass.total,
    });
  }
  return ok(list);
}

async function regionStat(identity, params) {
  const applyCol = db.collection('exam_applies');
  const orderCol = db.collection('pay_orders');
  const applies = await applyCol.where({ isDeleted: 0 }).get();
  const byRegion = {};
  (applies.data || []).forEach(a => {
    const r = a.region || '其他';
    if (!byRegion[r]) byRegion[r] = { count: 0, amount: 0 };
    byRegion[r].count++;
  });
  const orders = await orderCol.where({ isDeleted: 0, payStatus: 1 }).get();
  const orderByApply = {};
  (orders.data || []).forEach(o => {
    orderByApply[o.applyId] = Number(o.totalFee) || 0;
  });
  const applyIds = (applies.data || []).map(a => a._id);
  applyIds.forEach((id, i) => {
    const r = (applies.data || [])[i].region || '其他';
    if (byRegion[r] && orderByApply[id]) byRegion[r].amount += orderByApply[id];
  });
  const list = Object.entries(byRegion).map(([region, v]) => ({ region, count: v.count, amount: Math.round((v.amount || 0) * 100) / 100 }));
  return ok(list);
}

async function typeDist(identity, params) {
  const applyCol = db.collection('exam_applies');
  const applies = await applyCol.where({ isDeleted: 0 }).get();
  const byType = {};
  (applies.data || []).forEach(a => {
    const t = a.typeId || '其他';
    if (!byType[t]) byType[t] = 0;
    byType[t]++;
  });
  const list = Object.entries(byType).map(([name, value]) => ({ name, value }));
  return ok(list);
}

async function passRate(identity, params) {
  const { year } = params;
  const scoreCol = db.collection('scores');
  const y = year ? Number(year) : new Date().getFullYear();
  const list = [];
  for (let m = 1; m <= 12; m++) {
    const monthStart = new Date(y, m - 1, 1).getTime();
    const monthEnd = new Date(y, m, 0, 23, 59, 59).getTime() + 1;
    const scores = await scoreCol.where({ isDeleted: 0, inputTime: _.and(_.gte(new Date(monthStart)), _.lt(new Date(monthEnd))) }).get();
    const data = scores.data || [];
    const total = data.length;
    const pass = data.filter(s => s.isPass === 1 || s.isPass === true).length;
    list.push({ month: `${m}月`, rate: total ? Math.round((pass / total) * 100) : 0, total, pass });
  }
  return ok(list);
}

// 管理端代理通过 query _adminToken 传鉴权（网关可能不传 header），此处兜底
function allowAdminFromQuery(event, parsed) {
  const q = event.queryStringParameters || {};
  const p = (parsed && parsed.params) || {};
  const token = q._adminToken || p._adminToken;
  return token === 'admin-token-placeholder' ? { isAdmin: true } : null;
}

exports.main = async (event, context) => {
  const parsed = parseEvent(event);
  const authHeader = parsed.headers?.authorization || parsed.headers?.Authorization;
  let admin = await requireAdmin(authHeader, context, parsed);
  if (!admin) admin = allowAdminFromQuery(event, parsed);
  if (!admin) return fail('需要管理员权限', 403);

  console.log('fn-stat event.path=%s method=%s params._path=%s', parsed.path, parsed.method, parsed.params && parsed.params._path);

  // 优先用代理传来的逻辑路径 _path（单一事实来源），无则回退到网关 event.path
  const pathForRoute = (parsed.params && parsed.params._path) || parsed.path || '';
  const path = String(pathForRoute).trim().replace(/^\/+/, '/') || '/';
  const pathMatch = (suffix, method) =>
    parsed.isHttp && parsed.method === method && (path === suffix || path.endsWith(suffix));

  try {
    if (pathMatch('/stat/dashboard', 'GET')) return await dashboard(admin, parsed.params);
    if (pathMatch('/stat/daily-apply', 'GET')) return await dailyApply(admin, parsed.params);
    if (pathMatch('/stat/monthly', 'GET')) return await monthly(admin, parsed.params);
    if (pathMatch('/stat/region', 'GET')) return await regionStat(admin, parsed.params);
    if (pathMatch('/stat/type-dist', 'GET')) return await typeDist(admin, parsed.params);
    if (pathMatch('/stat/pass-rate', 'GET')) return await passRate(admin, parsed.params);
    return fail('接口不存在', 404);
  } catch (err) {
    console.error('fn-stat error', err);
    return fail(err.message || '服务器错误', 500);
  }
};
