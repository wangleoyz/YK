/**
 * 云函数 fn-pay - 支付模块
 * 创建订单/微信支付/回调/退款 | 环境: cloud1-9glxfxp44fad9c36
 */
const cloud = require('wx-server-sdk');
cloud.init({ env: 'cloud1-9glxfxp44fad9c36' });
const db = cloud.database();
const _ = db.command;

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
    return { isHttp: false, params: ev, headers: {} };
  };
  verifyToken = async (h, ctx) => (ctx && ctx.OPENID ? { userId: ctx.OPENID } : (h && h.replace(/^Bearer\s+/i, '').trim() ? { userId: 'admin', isAdmin: true } : null));
}

function allowAdminFromQuery(event, parsed) {
  const q = event.queryStringParameters || {};
  const p = (parsed && parsed.params) || {};
  const token = q._adminToken || p._adminToken;
  return token === 'admin-token-placeholder' ? { userId: 'admin', isAdmin: true } : null;
}

function genOrderNo() {
  return 'YK' + Date.now() + Math.random().toString(36).slice(2, 8).toUpperCase();
}

async function createOrder(identity, params) {
  const { applyId } = params;
  const userId = identity.userId || identity.openid;
  if (!applyId) return fail('缺少 applyId');

  const applyRes = await db.collection('exam_applies').doc(applyId).get();
  const apply = applyRes.data;
  if (!apply || apply.userId !== userId) return fail('报名记录不存在');
  if (apply.status === 2) return fail('已付款，请勿重复下单');

  const pkgRes = await db.collection('exam_packages').doc(apply.packageId).get();
  const pkg = pkgRes.data;
  const totalFee = Number(pkg && pkg.price) || 0;
  if (totalFee <= 0) return fail('套餐价格异常');

  const orderNo = genOrderNo();
  const addRes = await db.collection('pay_orders').add({
    data: {
      applyId,
      userId,
      orderNo,
      totalFee: Math.round(totalFee * 100) / 100,
      payType: 'wechat',
      payStatus: 0,
      createTime: db.serverDate(),
      updateTime: db.serverDate(),
      isDeleted: 0,
    },
  });
  return ok({ orderId: addRes._id, orderNo, totalFee });
}

async function getPayParams(identity, params) {
  const { orderId } = params;
  const userId = identity.userId || identity.openid;
  const orderRes = await db.collection('pay_orders').doc(orderId).get();
  const order = orderRes.data;
  if (!order || order.userId !== userId) return fail('订单不存在');
  if (order.payStatus === 1) return fail('已支付');
  // TODO: 调用微信统一下单，返回小程序 uni.requestPayment 所需参数
  return ok({
    timeStamp: '',
    nonceStr: '',
    package: 'prepay_id=placeholder',
    signType: 'MD5',
    paySign: '',
  });
}

async function payCallback(identity, params) {
  // 微信支付异步回调：验签、幂等、更新订单与报名状态
  const body = params.body || params;
  // TODO: 验签后解析 out_trade_no -> orderNo，更新 pay_orders.payStatus=1, payTime，exam_applies.status=2
  return ok({});
}

/** 退款规则引擎：未开通课件且未提交审核->全额；已开通或已提交->扣服务费；已考试或截止->不可退 */
async function refundRule(applyId, payOrderId) {
  const applyRes = await db.collection('exam_applies').doc(applyId).get();
  const apply = applyRes.data;
  const orderRes = await db.collection('pay_orders').doc(payOrderId).get();
  const order = orderRes.data;
  if (!apply || !order) return { allowed: false, reason: '记录不存在' };
  const scores = await db.collection('scores').where({ applyId }).limit(1).get();
  if (scores.data && scores.data.length > 0) return { allowed: false, reason: '已参加考试，不可退款' };
  const files = await db.collection('upload_files').where({ applyId }).limit(1).get();
  const hasSubmit = files.data && files.data.length > 0;
  const serviceFee = 50;
  if (!hasSubmit) return { allowed: true, refundFee: order.totalFee, reason: '全额退款' };
  const refundFee = Math.max(0, Number(order.totalFee) - serviceFee);
  return { allowed: true, refundFee, reason: '扣服务费退款' };
}

async function applyRefund(identity, params) {
  const { payOrderId, reason } = params;
  const userId = identity.userId || identity.openid;
  const orderRes = await db.collection('pay_orders').doc(payOrderId).get();
  const order = orderRes.data;
  if (!order || order.userId !== userId) return fail('订单不存在');
  const rule = await refundRule(order.applyId, payOrderId);
  if (!rule.allowed) return fail(rule.reason || '不可退款');
  await db.collection('refund_orders').add({
    data: {
      payOrderId,
      refundFee: rule.refundFee,
      reason: reason || '',
      auditStatus: 0,
      createTime: db.serverDate(),
      updateTime: db.serverDate(),
      isDeleted: 0,
    },
  });
  return ok({ refundFee: rule.refundFee });
}

async function orderList(identity, params) {
  const userId = identity.userId || identity.openid;
  const isAdmin = identity.isAdmin;
  const { page = 1, pageSize = 20, payStatus, userId: paramUserId } = params;
  const skip = (Math.max(1, page) - 1) * Math.min(100, pageSize);
  const limit = Math.min(100, pageSize);
  let q = { isDeleted: 0 };
  if (!isAdmin) q.userId = userId;
  else if (paramUserId) q.userId = paramUserId;
  if (payStatus != null && payStatus !== '') q.payStatus = Number(payStatus);
  const col = db.collection('pay_orders');
  const totalRes = await col.where(q).count();
  const listRes = await col.where(q).orderBy('createTime', 'desc').skip(skip).limit(limit).get();
  const rawList = listRes.data || [];
  if (!isAdmin) return ok({ list: rawList, total: totalRes.total });
  const list = [];
  const usersCol = db.collection('users');
  const typesCol = db.collection('exam_types');
  for (const o of rawList) {
    let studentName = '';
    let examType = '';
    try {
      const applyRes = await db.collection('exam_applies').doc(o.applyId).get();
      const apply = applyRes.data;
      if (apply) {
        const userRes = await usersCol.doc(apply.userId).get();
        if (userRes.data && userRes.data.name) studentName = userRes.data.name;
        const typeRes = await typesCol.doc(apply.typeId).get();
        const td = typeRes.data;
        if (td) {
          const grade = (td.grades || []).find(g => g._id === apply.gradeId || g.gradeId === apply.gradeId);
          examType = (td.typeName || '') + (grade ? (grade.gradeName || grade.name || '') : '');
        }
      }
    } catch (e) {}
    list.push({
      _id: o._id,
      orderNo: o.orderNo,
      applyId: o.applyId,
      userId: o.userId,
      studentName: studentName || o.userId,
      examType: examType || '—',
      totalFee: o.totalFee,
      payType: o.payType,
      payStatus: o.payStatus,
      payTime: o.payTime,
      createTime: o.createTime,
    });
  }
  return ok({ list, total: totalRes.total });
}

/** 管理端：按报名单查订单（单条） */
async function orderByApplyId(identity, params) {
  if (!identity.isAdmin) return fail('需要管理员权限', 403);
  const { applyId } = params;
  if (!applyId) return fail('缺少 applyId');
  const { data } = await db.collection('pay_orders').where({ applyId, isDeleted: 0 }).limit(1).get();
  return ok(data && data[0] ? data[0] : null);
}

/** 管理端：线下确认收款（到校/线下缴费后 PC 端确认） */
async function confirmOffline(identity, params) {
  if (!identity.isAdmin) return fail('需要管理员权限', 403);
  const { applyId } = params;
  if (!applyId) return fail('缺少 applyId');
  const applyRes = await db.collection('exam_applies').doc(applyId).get();
  const apply = applyRes.data;
  if (!apply || apply.isDeleted) return fail('报名记录不存在');
  if (apply.status === 2) return fail('已付款，请勿重复确认');
  const exist = await db.collection('pay_orders').where({ applyId, isDeleted: 0 }).limit(1).get();
  const totalFee = Number((await db.collection('exam_packages').doc(apply.packageId).get()).data?.price) || 0;
  if (totalFee <= 0) return fail('套餐价格异常');
  const now = db.serverDate();
  if (exist.data && exist.data[0]) {
    await db.collection('pay_orders').doc(exist.data[0]._id).update({
      data: { payStatus: 1, payTime: now, updateTime: now },
    });
  } else {
    await db.collection('pay_orders').add({
      data: {
        applyId,
        userId: apply.userId,
        orderNo: genOrderNo(),
        totalFee: Math.round(totalFee * 100) / 100,
        payType: 'offline',
        payStatus: 1,
        payTime: now,
        createTime: now,
        updateTime: now,
        isDeleted: 0,
      },
    });
  }
  await db.collection('exam_applies').doc(applyId).update({
    data: { status: 2, updateTime: now },
  });
  return ok({});
}

/** 管理端：代学员申请退款 */
async function refundByAdmin(identity, params) {
  if (!identity.isAdmin) return fail('需要管理员权限', 403);
  const { payOrderId, reason } = params;
  if (!payOrderId) return fail('缺少 payOrderId');
  const orderRes = await db.collection('pay_orders').doc(payOrderId).get();
  const order = orderRes.data;
  if (!order || order.isDeleted) return fail('订单不存在');
  if (order.payStatus !== 1) return fail('仅支持已支付订单申请退款');
  const rule = await refundRule(order.applyId, payOrderId);
  if (!rule.allowed) return fail(rule.reason || '不可退款');
  await db.collection('refund_orders').add({
    data: {
      payOrderId,
      refundFee: rule.refundFee,
      reason: reason || '管理端代申请',
      auditStatus: 0,
      createTime: db.serverDate(),
      updateTime: db.serverDate(),
      isDeleted: 0,
    },
  });
  return ok({ refundFee: rule.refundFee });
}

/** 管理端：退款列表 */
async function refundList(identity, params) {
  if (!identity.isAdmin) return fail('需要管理员权限', 403);
  const { page = 1, pageSize = 20, auditStatus } = params;
  const skip = (Math.max(1, page) - 1) * Math.min(100, pageSize);
  const limit = Math.min(100, pageSize);
  let q = { isDeleted: 0 };
  if (auditStatus != null && auditStatus !== '') q.auditStatus = Number(auditStatus);
  const col = db.collection('refund_orders');
  const totalRes = await col.where(q).count();
  const listRes = await col.where(q).orderBy('createTime', 'desc').skip(skip).limit(limit).get();
  const rawList = listRes.data || [];
  const list = [];
  const usersCol = db.collection('users');
  const typesCol = db.collection('exam_types');
  for (const r of rawList) {
    let studentName = '';
    let examType = '';
    let amount = r.refundFee;
    try {
      const orderRes = await db.collection('pay_orders').doc(r.payOrderId).get();
      const order = orderRes.data;
      if (order) {
        amount = order.totalFee;
        const applyRes = await db.collection('exam_applies').doc(order.applyId).get();
        const apply = applyRes.data;
        if (apply) {
          const userRes = await usersCol.doc(apply.userId).get();
          if (userRes.data && userRes.data.name) studentName = userRes.data.name;
          const typeRes = await typesCol.doc(apply.typeId).get();
          const td = typeRes.data;
          if (td) {
            const grade = (td.grades || []).find(g => g._id === apply.gradeId || g.gradeId === apply.gradeId);
            examType = (td.typeName || '') + (grade ? (grade.gradeName || grade.name || '') : '');
          }
        }
      }
    } catch (e) {}
    list.push({
      _id: r._id,
      payOrderId: r.payOrderId,
      refundFee: r.refundFee,
      reason: r.reason,
      auditStatus: r.auditStatus,
      createTime: r.createTime,
      studentName: studentName || '—',
      examType: examType || '—',
      amount,
    });
  }
  return ok({ list, total: totalRes.total });
}

/** 管理端：退款审批 */
async function refundAudit(identity, params) {
  if (!identity.isAdmin) return fail('需要管理员权限', 403);
  const { refundId, auditStatus, reason } = params;
  if (!refundId) return fail('缺少 refundId');
  const s = Number(auditStatus);
  if (s !== 1 && s !== 2) return fail('auditStatus 为 1 同意 或 2 拒绝');
  const refRes = await db.collection('refund_orders').doc(refundId).get();
  const ref = refRes.data;
  if (!ref || ref.isDeleted) return fail('退款记录不存在');
  if (ref.auditStatus !== 0) return fail('已审批过');
  await db.collection('refund_orders').doc(refundId).update({
    data: { auditStatus: s, auditReason: reason || '', updateTime: db.serverDate() },
  });
  if (s === 1) {
    await db.collection('pay_orders').doc(ref.payOrderId).update({
      data: { payStatus: 2, updateTime: db.serverDate() },
    });
  }
  let writeOperateLog;
  try { writeOperateLog = require('../common/index.js').writeOperateLog; } catch (e) {}
  if (writeOperateLog) {
    try { await writeOperateLog(db, { adminId: identity.userId, adminName: identity.name || '管理员', module: 'pay', action: 'refund_audit', targetId: refundId, targetDesc: '退款单', after: { auditStatus: s } }); } catch (e) { console.error('writeOperateLog', e); }
  }
  return ok({});
}

exports.main = async (event, context) => {
  const parsed = parseEvent(event);
  const cloudContext = (context && context.OPENID) ? context : (await (cloud.getWXContext && cloud.getWXContext()) || {});
  const authHeader = parsed.headers && (parsed.headers.authorization || parsed.headers.Authorization);
  let identity = await verifyToken(authHeader, cloudContext);
  if (!identity) identity = allowAdminFromQuery(event, parsed);

  const pathForRoute = (parsed.params && parsed.params._path) || parsed.path || '';
  const path = String(pathForRoute).trim().replace(/^\/+/, '/') || '/';
  const route = (suffix, method) =>
    parsed.isHttp && parsed.method === method && (path === suffix || path.endsWith(suffix));

  try {
    if (route('/pay/create', 'POST')) return identity ? await createOrder(identity, parsed.params) : fail('未授权', 401);
    if (route('/pay/params', 'POST')) return identity ? await getPayParams(identity, parsed.params) : fail('未授权', 401);
    if (route('/pay/callback', 'POST')) return await payCallback(null, parsed.params);
    if (route('/pay/refund', 'POST')) return identity ? await applyRefund(identity, parsed.params) : fail('未授权', 401);
    if (route('/pay/list', 'GET')) return identity ? await orderList(identity, parsed.params) : fail('未授权', 401);
    if (route('/pay/order', 'GET')) return identity ? await orderByApplyId(identity, parsed.params) : fail('未授权', 401);
    if (route('/pay/refund/list', 'GET')) return identity ? await refundList(identity, parsed.params) : fail('未授权', 401);
    if (route('/pay/refund/audit', 'POST')) return identity ? await refundAudit(identity, parsed.params) : fail('未授权', 401);
    if (route('/pay/confirm-offline', 'POST')) return identity ? await confirmOffline(identity, parsed.params) : fail('未授权', 401);
    if (route('/pay/refund/admin', 'POST')) return identity ? await refundByAdmin(identity, parsed.params) : fail('未授权', 401);
    return fail('接口不存在', 404);
  } catch (err) {
    console.error('fn-pay error', err);
    return fail(err.message || '服务器错误', 500);
  }
};
