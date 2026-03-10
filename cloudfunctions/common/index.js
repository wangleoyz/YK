/**
 * 云函数公共模块 - 统一响应与鉴权
 * 环境ID: cloud1-9glxfxp44fad9c36
 */

// 统一响应格式（与文档 Result<T> 一致）
function ok(data) {
  return { code: 200, msg: '操作成功', data, timestamp: Date.now() };
}

function fail(msg, code = 400) {
  return { code, msg, data: null, timestamp: Date.now() };
}

/**
 * 解析 HTTP 请求体：支持普通字符串与 Base64（CloudBase 网关可能对 body 做 Base64 编码）
 */
function parseBody(event) {
  let raw = event.body;
  if (raw == null || raw === '') return {};
  if (event.isBase64Encoded && typeof raw === 'string') {
    try {
      raw = Buffer.from(raw, 'base64').toString('utf8');
    } catch (e) {
      return {};
    }
  }
  try {
    return typeof raw === 'string' ? JSON.parse(raw || '{}') : (raw || {});
  } catch (e) {
    return {};
  }
}

/**
 * 解析入口参数：兼容 HTTP 触发器与 wx.cloud.callFunction
 * HTTP: event.body 为 JSON 字符串（或 Base64），event.path, event.httpMethod, event.headers
 * callFunction: event 即为 { action, ...params }
 */
function parseEvent(event) {
  const isHttp = event.path != null || event.httpMethod != null;
  if (isHttp) {
    const bodyParams = parseBody(event);
    const queryParams = (event.queryStringParameters && typeof event.queryStringParameters === 'object')
      ? event.queryStringParameters
      : {};
    const params = { ...queryParams, ...bodyParams };
    return {
      isHttp,
      path: event.path || '',
      method: (event.httpMethod || 'GET').toUpperCase(),
      params,
      headers: event.headers || {},
    };
  }
  return {
    isHttp: false,
    action: event.action,
    params: event,
    headers: {},
  };
}

/**
 * 鉴权：从 Authorization header 或 云函数上下文 获取用户/管理员身份
 * 管理端 HTTP 请求需携带 Authorization: Bearer <token>
 * 小程序 callFunction 通过 cloud.getWXContext().OPENID 识别
 */
async function verifyToken(authHeader, cloudContext) {
  if (!authHeader && cloudContext && cloudContext.OPENID) {
    return { userId: cloudContext.OPENID, isAdmin: false, openid: cloudContext.OPENID };
  }
  const token = (authHeader || '').replace(/^Bearer\s+/i, '').trim();
  if (!token) return null;
  // 简单占位：实际可对接 CloudBase Auth 或自建 JWT，这里用固定 admin 便于联调
  if (token === 'admin-token-placeholder') {
    return { userId: 'admin', isAdmin: true };
  }
  // TODO: 校验 JWT 或 CloudBase 自定义登录态，查 users 表 role 判断是否管理员
  return { userId: token, isAdmin: false };
}

/**
 * 从 event 中解析鉴权信息（优先 Authorization，其次 X-Admin-Token 等，供网关未透传 Authorization 时使用）
 */
function getAuthFromParsed(parsed) {
  const headers = parsed.headers || {};
  const authHeader = headers.authorization || headers.Authorization;
  if (authHeader) return authHeader;
  const xToken = headers['x-admin-token'] || headers['X-Admin-Token'];
  if (xToken) return 'Bearer ' + xToken;
  const params = parsed.params || {};
  if (params._adminToken) return 'Bearer ' + params._adminToken;
  return null;
}

/**
 * 需要管理员权限的接口需调用此方法，非管理员返回 null
 * 可传入 (authHeader, cloudContext) 或 (null, cloudContext, parsed) 以从 parsed 中取鉴权
 */
async function requireAdmin(authHeader, cloudContext, parsed) {
  const token = authHeader || (parsed && getAuthFromParsed(parsed));
  const identity = await verifyToken(token, cloudContext);
  if (!identity) return null;
  if (!identity.isAdmin) return null;
  return identity;
}

/**
 * 写入操作日志到 operate_logs（供 fn-audit、fn-pay、fn-apply 等调用）
 * @param {object} db - cloud.database()
 * @param {object} doc - { adminId, adminName, module, action, targetId, targetDesc, before, after, ip }
 */
async function writeOperateLog(db, doc) {
  const data = {
    adminId: doc.adminId || 'admin',
    adminName: doc.adminName || '管理员',
    module: String(doc.module || '').trim(),
    action: String(doc.action || '').trim(),
    targetId: doc.targetId != null ? doc.targetId : null,
    targetDesc: doc.targetDesc != null ? doc.targetDesc : null,
    before: doc.before != null ? doc.before : null,
    after: doc.after != null ? doc.after : null,
    ip: doc.ip || null,
    time: doc.time != null ? doc.time : Date.now(),
  };
  await db.collection('operate_logs').add({ data });
}

module.exports = { ok, fail, parseEvent, verifyToken, requireAdmin, getAuthFromParsed, writeOperateLog };
