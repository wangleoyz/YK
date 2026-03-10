/**
 * 云函数 fn-exam - 考务模块
 * 考试通知/准考证/成绩/证书/物流 | 环境: cloud1-9glxfxp44fad9c36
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
  verifyToken = async (h, ctx) => (ctx && ctx.OPENID ? { userId: ctx.OPENID } : (h && h.replace(/^Bearer\s+/i, '').trim() ? { userId: 'admin', isAdmin: true } : null));
  requireAdmin = async (h, ctx, parsed) => (h && h.replace(/^Bearer\s+/i, '').trim() === 'admin-token-placeholder' ? { userId: 'admin', isAdmin: true } : null);
}

function allowAdminFromQuery(event, parsed) {
  const q = event.queryStringParameters || {};
  const p = (parsed && parsed.params) || {};
  const token = q._adminToken || p._adminToken;
  return token === 'admin-token-placeholder' ? { userId: 'admin', isAdmin: true } : null;
}

async function noticeList(identity, params) {
  const { data } = await db.collection('exam_notices').where({ isDeleted: 0 }).orderBy('examTime', 'desc').limit(50).get();
  return ok(data || []);
}

async function noticeSave(identity, params) {
  if (!identity.isAdmin) return fail('需要管理员权限', 403);
  const { _id, title, examTime, examAddress, targetApplyIds, publishStatus } = params;
  const now = db.serverDate();
  const doc = {
    title: (title && String(title).trim()) || '',
    examTime: examTime || now,
    examAddress: (examAddress && String(examAddress).trim()) || '',
    targetApplyIds: Array.isArray(targetApplyIds) ? targetApplyIds : [],
    publishStatus: publishStatus === 1 || publishStatus === '1' ? 1 : 0,
    updateTime: now,
    isDeleted: 0,
  };
  if (_id) {
    await db.collection('exam_notices').doc(_id).update({ data: doc });
    return ok({ _id });
  }
  doc.createTime = now;
  const res = await db.collection('exam_notices').add({ data: doc });
  return ok({ _id: res._id });
}

async function noticePublish(identity, params) {
  if (!identity.isAdmin) return fail('需要管理员权限', 403);
  const { _id } = params;
  if (!_id) return fail('缺少 _id');
  await db.collection('exam_notices').doc(_id).update({
    data: { publishStatus: 1, publishTime: db.serverDate(), updateTime: db.serverDate() },
  });
  return ok({});
}

async function admissionsList(identity, params) {
  if (!identity.isAdmin) return fail('需要管理员权限', 403);
  const { page = 1, pageSize = 50, noticeId } = params;
  const q = { isDeleted: 0 };
  if (noticeId) q.noticeId = noticeId;
  const skip = (Math.max(1, Number(page)) - 1) * Math.min(100, Number(pageSize) || 50);
  const limit = Math.min(100, Number(pageSize) || 50);
  const col = db.collection('admissions');
  const totalRes = await col.where(q).count();
  const listRes = await col.where(q).orderBy('createTime', 'desc').skip(skip).limit(limit).get();
  return ok({ list: listRes.data || [], total: totalRes.total });
}

async function admissionsGenerate(identity, params) {
  if (!identity.isAdmin) return fail('需要管理员权限', 403);
  const { noticeId } = params;
  const applyCol = db.collection('exam_applies');
  let applyIds = [];
  if (noticeId) {
    const noticeRes = await db.collection('exam_notices').doc(noticeId).get();
    const notice = noticeRes.data;
    if (notice && notice.targetApplyIds && notice.targetApplyIds.length) applyIds = notice.targetApplyIds;
  }
  if (applyIds.length === 0) {
    const applied = await applyCol.where({ isDeleted: 0, status: 3 }).limit(200).get();
    applyIds = (applied.data || []).map(a => a._id);
  }
  const existing = await db.collection('admissions').where({ applyId: _.in(applyIds), isDeleted: 0 }).get();
  const hasApplyId = new Set((existing.data || []).map(a => a.applyId));
  const toAdd = applyIds.filter(id => !hasApplyId.has(id));
  const now = db.serverDate();
  let seq = 0;
  for (const applyId of toAdd) {
    seq++;
    const admissionNo = 'GZ' + new Date().getFullYear() + '-' + String(seq).padStart(3, '0') + '-' + String(applyId).slice(-4);
    await db.collection('admissions').add({
      data: { applyId, noticeId: noticeId || '', admissionNo, printStatus: 0, createTime: now, updateTime: now, isDeleted: 0 },
    });
  }
  return ok({ count: toAdd.length });
}

async function scoreList(identity, params) {
  const userId = identity.userId || identity.openid;
  const { applyId, page = 1, pageSize = 50, userId: paramUserId } = params;
  const scoreCol = db.collection('scores');
  if (identity.isAdmin) {
    let q = { isDeleted: 0 };
    if (paramUserId) {
      const applies = await db.collection('exam_applies').where({ userId: paramUserId, isDeleted: 0 }).get();
      const applyIds = (applies.data || []).map(a => a._id);
      if (applyIds.length === 0) return ok({ list: [], total: 0 });
      q.applyId = _.in(applyIds);
    } else if (applyId) q.applyId = applyId;
    const totalRes = await scoreCol.where(q).count();
    const skip = (Math.max(1, Number(page)) - 1) * Math.min(100, Number(pageSize) || 50);
    const limit = Math.min(100, Number(pageSize) || 50);
    const listRes = await scoreCol.where(q).orderBy('inputTime', 'desc').skip(skip).limit(limit).get();
    return ok({ list: listRes.data || [], total: totalRes.total });
  }
  const applyCol = db.collection('exam_applies');
  const applyQ = { isDeleted: 0, userId };
  const applies = await applyCol.where(applyQ).get();
  const applyIds = (applies.data || []).map(a => a._id);
  if (applyIds.length === 0) return ok(applyId ? { list: [], total: 0 } : []);
  const q = { applyId: _.in(applyIds), isDeleted: 0 };
  if (applyId) q.applyId = applyId;
  const { data } = await scoreCol.where(q).get();
  return ok(applyId ? { list: data || [], total: (data || []).length } : (data || []));
}

async function scoreSave(identity, params) {
  if (!identity.isAdmin) return fail('需要管理员权限', 403);
  const { _id, applyId, theoryScore, practiceScore, isPass, inputTime } = params;
  if (!applyId && !_id) return fail('缺少 applyId 或 _id');
  const now = db.serverDate();
  const doc = {
    theoryScore: Number(theoryScore) || 0,
    practiceScore: Number(practiceScore) || 0,
    isPass: isPass === 1 || isPass === true || isPass === '1' ? 1 : 0,
    inputTime: inputTime || now,
    updateTime: now,
  };
  if (_id) {
    await db.collection('scores').doc(_id).update({ data: doc });
    return ok({});
  }
  const exist = await db.collection('scores').where({ applyId, isDeleted: 0 }).limit(1).get();
  if (exist.data && exist.data.length) {
    await db.collection('scores').doc(exist.data[0]._id).update({ data: doc });
    return ok({});
  }
  doc.applyId = applyId;
  doc.createTime = now;
  doc.isDeleted = 0;
  await db.collection('scores').add({ data: doc });
  return ok({});
}

exports.main = async (event, context) => {
  const parsed = parseEvent(event);
  const cloudContext = (context && context.OPENID) ? context : (await (cloud.getWXContext && cloud.getWXContext()) || {});
  const authHeader = parsed.headers?.authorization || parsed.headers?.Authorization;
  let identity = await verifyToken(authHeader, cloudContext);
  if (!identity) identity = allowAdminFromQuery(event, parsed);

  const pathForRoute = (parsed.params && parsed.params._path) || parsed.path || '';
  const path = String(pathForRoute).trim().replace(/^\/+/, '/') || '/';
  const route = (suffix, method) =>
    parsed.isHttp && parsed.method === method && (path === suffix || path.endsWith(suffix));

  try {
    if (route('/exam/notices', 'GET')) return identity ? await noticeList(identity, parsed.params) : fail('未授权', 401);
    if (route('/exam/notice/save', 'POST')) return identity ? await noticeSave(identity, parsed.params) : fail('未授权', 401);
    if (route('/exam/notice/publish', 'POST')) return identity ? await noticePublish(identity, parsed.params) : fail('未授权', 401);
    if (route('/exam/admissions', 'GET')) return identity ? await admissionsList(identity, parsed.params) : fail('未授权', 401);
    if (route('/exam/admissions/generate', 'POST')) return identity ? await admissionsGenerate(identity, parsed.params) : fail('未授权', 401);
    if (route('/exam/scores', 'GET')) return identity ? await scoreList(identity, parsed.params) : fail('未授权', 401);
    if (route('/exam/score/save', 'POST')) return identity ? await scoreSave(identity, parsed.params) : fail('未授权', 401);
    return fail('接口不存在', 404);
  } catch (err) {
    console.error('fn-exam error', err);
    return fail(err.message || '服务器错误', 500);
  }
};
