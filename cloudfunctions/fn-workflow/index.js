/**
 * 云函数 fn-workflow - 流程引擎（V3）
 * 流程模板 CRUD、流程实例创建/推进、下一节点计算、流程监控统计 | 环境: cloud1-9glxfxp44fad9c36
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

// ---------- 流程模板 process_templates ----------
async function listTemplates(identity, params) {
  const q = { isDeleted: 0 };
  if (params.status !== undefined && params.status !== '') q.status = Number(params.status);
  if (params.jobId) q.jobIds = params.jobId;
  if (params.gradeId) q.gradeIds = params.gradeId;
  const { data } = await db.collection('process_templates').where(q).orderBy('createTime', 'desc').get();
  return ok(data || []);
}

async function getTemplate(identity, params) {
  const { _id } = params;
  if (!_id) return fail('缺少 _id');
  const { data } = await db.collection('process_templates').doc(_id).get();
  if (!data) return fail('模板不存在', 404);
  return ok(data);
}

async function saveTemplate(identity, params) {
  const { _id, name, jobIds, gradeIds, checkTypes, nodes, status } = params;
  if (!name || !String(name).trim()) return fail('模板名称必填');
  const doc = {
    name: String(name).trim(),
    jobIds: Array.isArray(jobIds) ? jobIds : [],
    gradeIds: Array.isArray(gradeIds) ? gradeIds : [],
    checkTypes: checkTypes != null ? String(checkTypes) : '',
    nodes: Array.isArray(nodes) ? nodes : [],
    status: status === 0 ? 0 : 1,
    updateTime: now(),
  };
  if (_id) {
    await db.collection('process_templates').doc(_id).update({ data: doc });
    return ok({ _id });
  }
  doc.createTime = now();
  doc.isDeleted = 0;
  const res = await db.collection('process_templates').add({ data: doc });
  return ok({ _id: res._id });
}

async function toggleTemplate(identity, params) {
  const { _id, enabled } = params;
  if (!_id) return fail('缺少 _id');
  await db.collection('process_templates').doc(_id).update({
    data: { status: enabled === 1 || enabled === true ? 1 : 0, updateTime: now() },
  });
  return ok({});
}

// ---------- 流程实例 process_instances ----------
async function listInstances(identity, params) {
  const { page = 1, pageSize = 20, templateId, applyId, status } = params;
  const skip = (Number(page) - 1) * Math.min(Number(pageSize) || 20, 100);
  const limit = Math.min(Number(pageSize) || 20, 100);
  const q = { isDeleted: 0 };
  if (templateId) q.templateId = templateId;
  if (applyId) q.applyId = applyId;
  if (status !== undefined && status !== '') q.status = Number(status);
  const countRes = await db.collection('process_instances').where(q).count();
  const { data } = await db.collection('process_instances').where(q).orderBy('createTime', 'desc').skip(skip).limit(limit).get();
  return ok({ list: data || [], total: countRes.total || 0 });
}

async function getInstanceByApplyId(identity, params) {
  const { applyId } = params;
  if (!applyId) return fail('缺少 applyId');
  const { data } = await db.collection('process_instances').where({ applyId, isDeleted: 0 }).limit(1).get();
  return ok(data && data[0] ? data[0] : null);
}

async function createInstance(identity, params) {
  const { templateId, applyId } = params;
  if (!templateId || !applyId) return fail('templateId、applyId 必填');
  const { data: tpl } = await db.collection('process_templates').doc(templateId).get();
  if (!tpl || !tpl.nodes || !Array.isArray(tpl.nodes) || tpl.nodes.length === 0) return fail('模板不存在或未配置节点');
  const existing = await db.collection('process_instances').where({ applyId, isDeleted: 0 }).limit(1).get();
  if (existing.data && existing.data.length > 0) return fail('该报名单已有流程实例');
  const sorted = [...tpl.nodes].sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
  const nodes = sorted.map((n) => ({
    nodeId: n.nodeId || n.name,
    name: n.name || n.nodeId,
    order: Number(n.order) ?? 0,
    status: 0,
    handler: null,
    time: null,
  }));
  const doc = {
    templateId,
    applyId,
    currentNode: sorted[0].nodeId || sorted[0].name,
    currentOrder: 0,
    status: 0,
    nodes,
    createTime: now(),
    updateTime: now(),
    isDeleted: 0,
  };
  const res = await db.collection('process_instances').add({ data: doc });
  return ok({ _id: res._id });
}

function findNextNode(nodes, currentOrder, result) {
  const sorted = [...(nodes || [])].sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
  const cur = sorted[currentOrder];
  if (!cur) return null;
  if (result === 'reject') return { next: null, end: true, reject: true };
  const nextOrder = currentOrder + 1;
  if (nextOrder >= sorted.length) return { next: null, end: true, reject: false };
  return { next: sorted[nextOrder], nextOrder, end: false };
}

async function advanceInstance(identity, params) {
  const { instanceId, nodeId, result, handler } = params;
  if (!instanceId) return fail('缺少 instanceId');
  const { data: inst } = await db.collection('process_instances').doc(instanceId).get();
  if (!inst) return fail('流程实例不存在');
  const nodes = inst.nodes || [];
  const nodeIndex = nodes.findIndex((n) => (n.nodeId || n.name) === nodeId || n.order === Number(nodeId));
  const currentOrder = nodeIndex >= 0 ? nodeIndex : (Number(inst.currentOrder) || 0);
  const nodeStatus = result === 'pass' || result === 'reject' ? (result === 'pass' ? 1 : 2) : 1;
  const tplRes = await db.collection('process_templates').doc(inst.templateId).get();
  const tplNodes = (tplRes.data && tplRes.data.nodes) || [];
  const nextInfo = findNextNode(tplNodes, currentOrder, result);
  const updatedNodes = nodes.map((n, i) => {
    if (i === currentOrder) return { ...n, status: nodeStatus, handler: handler || identity.userId, time: Date.now() };
    return n;
  });
  let newCurrent = inst.currentNode;
  let newOrder = inst.currentOrder;
  let newStatus = inst.status;
  if (nextInfo && nextInfo.end) {
    newStatus = nextInfo.reject ? 2 : 1;
    newCurrent = null;
  } else if (nextInfo && nextInfo.next) {
    newCurrent = nextInfo.next.nodeId || nextInfo.next.name;
    newOrder = nextInfo.nextOrder;
  }
  await db.collection('process_instances').doc(instanceId).update({
    data: {
      currentNode: newCurrent,
      currentOrder: newOrder,
      status: newStatus,
      nodes: updatedNodes,
      updateTime: now(),
    },
  });
  return ok({ currentNode: newCurrent, status: newStatus });
}

/** 根据模板与当前节点返回下一节点（供 fn-apply 等调用） */
async function getNextNode(identity, params) {
  const { templateId, currentNode } = params;
  if (!templateId) return fail('缺少 templateId');
  const { data: tpl } = await db.collection('process_templates').doc(templateId).get();
  if (!tpl || !tpl.nodes) return ok(null);
  const sorted = [...tpl.nodes].sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
  const idx = sorted.findIndex((n) => (n.nodeId || n.name) === currentNode);
  const order = idx >= 0 ? idx : (Number(currentNode) || 0);
  const next = order + 1 < sorted.length ? sorted[order + 1] : null;
  return ok(next);
}

// ---------- 流程监控统计 ----------
async function getWorkflowStats(identity, params) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayStart = today.getTime();
  const running = await db.collection('process_instances').where({ status: 0, isDeleted: 0 }).count();
  const completedToday = await db.collection('process_instances')
    .where({ status: 1, isDeleted: 0, updateTime: _.gte(todayStart) })
    .count();
  const rejectedToday = await db.collection('process_instances')
    .where({ status: 2, isDeleted: 0, updateTime: _.gte(todayStart) })
    .count();
  const total = await db.collection('process_instances').where({ isDeleted: 0 }).count();
  return ok({
    running: running.total || 0,
    completedToday: completedToday.total || 0,
    rejectedToday: rejectedToday.total || 0,
    total: total.total || 0,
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

    if (r('/workflow/templates', 'GET')) return await listTemplates(admin, parsed.params);
    if (r('/workflow/template/detail', 'GET')) return await getTemplate(admin, parsed.params);
    if (r('/workflow/template/save', 'POST')) return await saveTemplate(admin, parsed.params);
    if (r('/workflow/template/toggle', 'POST')) return await toggleTemplate(admin, parsed.params);

    if (r('/workflow/instances', 'GET')) return await listInstances(admin, parsed.params);
    if (r('/workflow/instance/byApply', 'GET')) return await getInstanceByApplyId(admin, parsed.params);
    if (r('/workflow/instance/create', 'POST')) return await createInstance(admin, parsed.params);
    if (r('/workflow/instance/advance', 'POST')) return await advanceInstance(admin, parsed.params);

    if (r('/workflow/nextNode', 'GET')) return await getNextNode(admin, parsed.params);
    if (r('/workflow/stats', 'GET')) return await getWorkflowStats(admin, parsed.params);

    return fail('接口不存在', 404);
  } catch (err) {
    console.error('fn-workflow error', err);
    return fail(err.message || '服务器错误', 500);
  }
};
