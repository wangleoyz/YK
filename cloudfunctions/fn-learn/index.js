/**
 * 云函数 fn-learn - 在线学习子系统
 * 课程/章节/进度 | 环境: cloud1-9glxfxp44fad9c36
 */
const cloud = require('wx-server-sdk');
cloud.init({ env: 'cloud1-9glxfxp44fad9c36' });
const db = cloud.database();
const _ = db.command;

let ok, fail, parseEvent, verifyToken, requireAdmin, getAuthFromParsed;
try {
  const c = require('../common/index.js');
  ok = c.ok;
  fail = c.fail;
  parseEvent = c.parseEvent;
  verifyToken = c.verifyToken;
  requireAdmin = c.requireAdmin;
  getAuthFromParsed = c.getAuthFromParsed;
} catch (e) {
  requireAdmin = undefined;
  getAuthFromParsed = undefined;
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
  verifyToken = async (h, ctx) =>
    ctx && ctx.OPENID ? { userId: ctx.OPENID, isAdmin: false, openid: ctx.OPENID } : h && h.replace(/^Bearer\s+/i, '').trim()
      ? { userId: 'admin', isAdmin: true }
      : null;
}

function allowAdminFromQuery(event, parsed) {
  const q = event.queryStringParameters || {};
  const p = (parsed && parsed.params) || {};
  const token = q._adminToken || p._adminToken;
  return token === 'admin-token-placeholder' ? { userId: 'admin', isAdmin: true } : null;
}

// 学员端：课程列表
async function courseList(identity, params) {
  const userId = identity.userId || identity.openid;
  if (!userId && !identity.isAdmin) return fail('未授权', 401);

  const { typeCode, examTypeId, examPackageId } = params;
  const q = { isDeleted: 0, status: 1 };
  if (typeCode) q.typeCode = typeCode;
  if (examTypeId) q.examTypeId = examTypeId;
  if (examPackageId) q.examPackageId = examPackageId;

  const col = db.collection('learn_courses');
  const res = await col.where(q).get();
  const list = res.data || [];

  if (identity.isAdmin) {
    return ok({ list, total: list.length });
  }

  // 标记学员已开通课程
  const orderRes = await db
    .collection('learn_course_orders')
    .where({ userId, isDeleted: 0, status: 1 })
    .get();
  const ownedSet = new Set((orderRes.data || []).map((o) => String(o.courseId)));
  const mapped = list.map((c) => ({
    ...c,
    owned: ownedSet.has(String(c._id)),
  }));
  return ok({ list: mapped, total: mapped.length });
}

// 学员端：课程详情（课程 + 班型 + 章节 + 进度概要）
async function courseDetail(identity, params) {
  const userId = identity.userId || identity.openid;
  if (!userId && !identity.isAdmin) return fail('未授权', 401);
  const { courseId } = params;
  if (!courseId) return fail('缺少 courseId');

  const courseRes = await db.collection('learn_courses').doc(courseId).get();
  const course = courseRes.data;
  if (!course || course.isDeleted) return fail('课程不存在', 404);

  const classesRes = await db
    .collection('learn_classes')
    .where({ courseId, isDeleted: 0 })
    .orderBy('sortOrder', 'asc')
    .get();
  const classes = classesRes.data || [];
  const classIds = classes.map((c) => c._id);

  let chapters = [];
  if (classIds.length > 0) {
    const chaptersRes = await db
      .collection('learn_chapters')
      .where({ classId: _.in(classIds), isDeleted: 0 })
      .orderBy('sortOrder', 'asc')
      .get();
    chapters = chaptersRes.data || [];
  }

  let progressMap = {};
  if (userId && chapters.length > 0) {
    const chapterIds = chapters.map((c) => c._id);
    const progRes = await db
      .collection('learn_progress')
      .where({ userId, chapterId: _.in(chapterIds), isDeleted: 0 })
      .get();
    (progRes.data || []).forEach((p) => {
      progressMap[String(p.chapterId)] = p;
    });
  }

  const classesWithChapters = classes.map((cls) => {
    const clsChapters = chapters
      .filter((ch) => ch.classId === cls._id)
      .map((ch) => {
        const p = progressMap[String(ch._id)];
        const percent = p && typeof p.percent === 'number' ? p.percent : 0;
        return {
          ...ch,
          progressPercent: percent,
          isDone: !!(p && p.isDone),
        };
      });
    return { ...cls, chapters: clsChapters };
  });

  return ok({ course, classes: classesWithChapters });
}

// 学员端：上报学习进度
async function progressReport(identity, params) {
  const userId = identity.userId || identity.openid;
  if (!userId) return fail('未授权', 401);
  const { chapterId } = params;
  if (!chapterId) return fail('缺少 chapterId');

  const watchSec = Math.max(0, Number(params.watchSec) || 0);
  let percentNum = Number(params.percent);
  if (!Number.isFinite(percentNum)) percentNum = 0;
  percentNum = Math.max(0, Math.min(100, percentNum));
  const isDone = percentNum >= 95 ? 1 : 0;

  const col = db.collection('learn_progress');
  const now = db.serverDate();
  const existed = await col.where({ userId, chapterId, isDeleted: 0 }).limit(1).get();
  if (existed.data && existed.data[0]) {
    await col.doc(existed.data[0]._id).update({
      data: {
        watchSec,
        percent: percentNum,
        isDone,
        lastWatchAt: now,
        updateTime: now,
      },
    });
  } else {
    await col.add({
      data: {
        userId,
        chapterId,
        watchSec,
        percent: percentNum,
        isDone,
        lastWatchAt: now,
        createTime: now,
        updateTime: now,
        isDeleted: 0,
      },
    });
  }
  return ok({ isDone: !!isDone, percent: percentNum });
}

// 学员端：获取进度（按章节或课程）
async function progressGet(identity, params) {
  const userId = identity.userId || identity.openid;
  if (!userId) return fail('未授权', 401);
  const { chapterId, courseId } = params;

  if (chapterId) {
    const res = await db
      .collection('learn_progress')
      .where({ userId, chapterId, isDeleted: 0 })
      .limit(1)
      .get();
    const p = (res.data && res.data[0]) || null;
    if (!p) return ok({ userId, chapterId, watchSec: 0, percent: 0, isDone: 0 });
    return ok(p);
  }

  if (courseId) {
    const clsRes = await db.collection('learn_classes').where({ courseId, isDeleted: 0 }).get();
    const classIds = (clsRes.data || []).map((c) => c._id);
    if (!classIds.length) return ok({ list: [] });
    const chRes = await db
      .collection('learn_chapters')
      .where({ classId: _.in(classIds), isDeleted: 0 })
      .get();
    const chapterIds = (chRes.data || []).map((c) => c._id);
    if (!chapterIds.length) return ok({ list: [] });
    const progRes = await db
      .collection('learn_progress')
      .where({ userId, chapterId: _.in(chapterIds), isDeleted: 0 })
      .get();
    return ok({ list: progRes.data || [] });
  }

  return fail('缺少 chapterId 或 courseId');
}

// ---------- 管理端：课程/班型/章节 CRUD ----------
async function adminCourseList(identity, params) {
  if (!identity.isAdmin) return fail('需要管理员权限', 403);
  const q = { isDeleted: 0 };
  if (params.status != null && params.status !== '') q.status = Number(params.status);
  const res = await db.collection('learn_courses').where(q).orderBy('createTime', 'desc').get();
  const list = res.data || [];
  const countRes = await db.collection('learn_courses').where(q).count();
  return ok({ list, total: countRes.total });
}

async function adminCourseSave(identity, params) {
  if (!identity.isAdmin) return fail('需要管理员权限', 403);
  const { _id, name, typeCode, price, validDays, status, coverUrl, intro, examTypeId, examPackageId } = params;
  const now = db.serverDate();
  const data = {
    name: String(name || '').trim(),
    typeCode: String(typeCode || '').trim(),
    price: Math.round((Number(price) || 0) * 100) / 100,
    validDays: Math.max(0, parseInt(validDays, 10) || 0),
    status: status === 0 || status === '0' ? 0 : 1,
    coverUrl: String(coverUrl || '').trim(),
    intro: String(intro || '').trim(),
    examTypeId: examTypeId || null,
    examPackageId: examPackageId || null,
    updateTime: now,
  };
  if (_id) {
    await db.collection('learn_courses').doc(_id).update({ data });
    return ok({ _id });
  }
  const addRes = await db.collection('learn_courses').add({
    data: { ...data, createTime: now, isDeleted: 0 },
  });
  return ok({ _id: addRes._id });
}

async function adminClassList(identity, params) {
  if (!identity.isAdmin) return fail('需要管理员权限', 403);
  const { courseId } = params;
  if (!courseId) return fail('缺少 courseId');
  const res = await db.collection('learn_classes').where({ courseId, isDeleted: 0 }).orderBy('sortOrder', 'asc').get();
  return ok(res.data || []);
}

async function adminClassSave(identity, params) {
  if (!identity.isAdmin) return fail('需要管理员权限', 403);
  const { _id, courseId, name, totalVideos, sortOrder, status } = params;
  if (!courseId) return fail('缺少 courseId');
  const now = db.serverDate();
  const data = {
    courseId,
    name: String(name || '').trim(),
    totalVideos: Math.max(0, parseInt(totalVideos, 10) || 0),
    sortOrder: parseInt(sortOrder, 10) || 0,
    status: status === 0 || status === '0' ? 0 : 1,
    updateTime: now,
  };
  if (_id) {
    await db.collection('learn_classes').doc(_id).update({ data });
    return ok({ _id });
  }
  const addRes = await db.collection('learn_classes').add({
    data: { ...data, createTime: now, isDeleted: 0 },
  });
  return ok({ _id: addRes._id });
}

async function adminChapterList(identity, params) {
  if (!identity.isAdmin) return fail('需要管理员权限', 403);
  const { classId } = params;
  if (!classId) return fail('缺少 classId');
  const res = await db.collection('learn_chapters').where({ classId, isDeleted: 0 }).orderBy('sortOrder', 'asc').get();
  return ok(res.data || []);
}

async function adminChapterSave(identity, params) {
  if (!identity.isAdmin) return fail('需要管理员权限', 403);
  const { _id, classId, chapterNo, title, videoFileId, videoUrl, durationSec, isPreview, sortOrder } = params;
  if (!classId) return fail('缺少 classId');
  const now = db.serverDate();
  const data = {
    classId,
    chapterNo: parseInt(chapterNo, 10) || 0,
    title: String(title || '').trim(),
    videoFileId: videoFileId || '',
    videoUrl: videoUrl || '',
    durationSec: Math.max(0, parseInt(durationSec, 10) || 0),
    isPreview: isPreview === 1 || isPreview === true || isPreview === '1' ? 1 : 0,
    sortOrder: parseInt(sortOrder, 10) || 0,
    updateTime: now,
  };
  if (_id) {
    await db.collection('learn_chapters').doc(_id).update({ data });
    return ok({ _id });
  }
  const addRes = await db.collection('learn_chapters').add({
    data: { ...data, createTime: now, isDeleted: 0 },
  });
  return ok({ _id: addRes._id });
}

// ---------- 管理端：题库/试卷/订单/统计 ----------
async function adminQuestionList(identity, params) {
  if (!identity.isAdmin) return fail('需要管理员权限', 403);
  const { courseId, chapterId, page = 1, pageSize = 20 } = params;
  const q = { isDeleted: 0 };
  if (courseId) q.courseId = courseId;
  if (chapterId) q.chapterId = chapterId;
  const skip = (Math.max(1, parseInt(page, 10)) - 1) * Math.min(100, parseInt(pageSize, 10) || 20);
  const limit = Math.min(100, parseInt(pageSize, 10) || 20);
  const col = db.collection('learn_questions');
  const totalRes = await col.where(q).count();
  const listRes = await col.where(q).orderBy('createTime', 'desc').skip(skip).limit(limit).get();
  return ok({ list: listRes.data || [], total: totalRes.total });
}

async function adminQuestionSave(identity, params) {
  if (!identity.isAdmin) return fail('需要管理员权限', 403);
  const { _id, courseId, chapterId, type, stem, options, answer, analysis, difficulty } = params;
  if (!courseId || !stem) return fail('课程与题干为必填');
  const now = db.serverDate();
  const data = {
    courseId,
    chapterId: chapterId || null,
    type: type === 'multi' ? 'multi' : type === 'judge' ? 'judge' : 'single',
    stem: String(stem).trim(),
    options: Array.isArray(options) ? options : [],
    answer: String(answer || '').trim(),
    analysis: String(analysis || '').trim(),
    difficulty: Math.min(5, Math.max(1, parseInt(difficulty, 10) || 1)),
    updateTime: now,
  };
  if (_id) {
    await db.collection('learn_questions').doc(_id).update({ data });
    return ok({ _id });
  }
  const addRes = await db.collection('learn_questions').add({
    data: { ...data, createTime: now, isDeleted: 0 },
  });
  return ok({ _id: addRes._id });
}

async function adminPaperList(identity, params) {
  if (!identity.isAdmin) return fail('需要管理员权限', 403);
  const { courseId } = params;
  const q = { isDeleted: 0 };
  if (courseId) q.courseId = courseId;
  const res = await db.collection('learn_exam_papers').where(q).orderBy('createTime', 'desc').get();
  return ok(res.data || []);
}

async function adminPaperSave(identity, params) {
  if (!identity.isAdmin) return fail('需要管理员权限', 403);
  const { _id, courseId, name, questionCount, durationMin, strategyJSON, status } = params;
  if (!courseId || !name) return fail('课程与试卷名为必填');
  const now = db.serverDate();
  const data = {
    courseId,
    name: String(name).trim(),
    questionCount: Math.max(1, parseInt(questionCount, 10) || 10),
    durationMin: Math.max(1, parseInt(durationMin, 10) || 60),
    strategyJSON: typeof strategyJSON === 'string' ? strategyJSON : (strategyJSON ? JSON.stringify(strategyJSON) : '{}'),
    status: status === 0 || status === '0' ? 0 : 1,
    updateTime: now,
  };
  if (_id) {
    await db.collection('learn_exam_papers').doc(_id).update({ data });
    return ok({ _id });
  }
  const addRes = await db.collection('learn_exam_papers').add({
    data: { ...data, createTime: now, isDeleted: 0 },
  });
  return ok({ _id: addRes._id });
}

async function adminOrderList(identity, params) {
  if (!identity.isAdmin) return fail('需要管理员权限', 403);
  const { page = 1, pageSize = 20, userId, courseId, status } = params;
  const q = { isDeleted: 0 };
  if (userId) q.userId = userId;
  if (courseId) q.courseId = courseId;
  if (status != null && status !== '') q.status = Number(status);
  const skip = (Math.max(1, parseInt(page, 10)) - 1) * Math.min(100, parseInt(pageSize, 10) || 20);
  const limit = Math.min(100, parseInt(pageSize, 10) || 20);
  const col = db.collection('learn_course_orders');
  const totalRes = await col.where(q).count();
  const listRes = await col.where(q).orderBy('createTime', 'desc').skip(skip).limit(limit).get();
  return ok({ list: listRes.data || [], total: totalRes.total });
}

async function adminStatOverview(identity, params) {
  if (!identity.isAdmin) return fail('需要管理员权限', 403);
  const coursesRes = await db.collection('learn_courses').where({ isDeleted: 0, status: 1 }).get();
  const courses = coursesRes.data || [];
  const orderCol = db.collection('learn_course_orders');
  const resultCol = db.collection('learn_exam_results');
  const byCourse = [];
  for (const c of courses) {
    const orderCount = await orderCol.where({ courseId: c._id, isDeleted: 0, status: 1 }).count();
    const classesRes = await db.collection('learn_classes').where({ courseId: c._id, isDeleted: 0 }).get();
    const classIds = (classesRes.data || []).map(x => x._id);
    let totalCh = 0;
    let doneInCourse = 0;
    if (classIds.length > 0) {
      const chRes = await db.collection('learn_chapters').where({ classId: _.in(classIds), isDeleted: 0 }).get();
      const chapterIds = (chRes.data || []).map(x => x._id);
      totalCh = chapterIds.length;
      if (chapterIds.length > 0) {
        const progRes = await db.collection('learn_progress').where({ isDeleted: 0, isDone: 1, chapterId: _.in(chapterIds) }).count();
        doneInCourse = progRes.total;
      }
    }
    byCourse.push({
      courseId: c._id,
      courseName: c.name,
      orderCount: orderCount.total,
      totalChapters: totalCh,
      doneCount: doneInCourse,
      completeRate: totalCh ? Math.round((doneInCourse / totalCh) * 1000) / 10 : 0,
    });
  }
  const examCount = await resultCol.where({ isDeleted: 0 }).count();
  return ok({ byCourse, totalOrders: (await orderCol.where({ isDeleted: 0, status: 1 }).count()).total, totalExamResults: examCount.total });
}

// ---------- 学员端：练习 ----------
async function practiceDaily(identity, params) {
  const userId = identity.userId || identity.openid;
  if (!userId) return fail('未授权', 401);
  const limit = Math.min(20, parseInt(params.limit, 10) || 10);
  const questionsRes = await db.collection('learn_questions').where({ isDeleted: 0 }).limit(limit * 3).get();
  const list = (questionsRes.data || []).sort(() => Math.random() - 0.5).slice(0, limit);
  return ok(list);
}

async function practiceChapter(identity, params) {
  const userId = identity.userId || identity.openid;
  if (!userId) return fail('未授权', 401);
  const { courseId, chapterId, mode } = params;
  const q = { isDeleted: 0 };
  if (courseId) q.courseId = courseId;
  if (chapterId) q.chapterId = chapterId;
  const res = await db.collection('learn_questions').where(q).get();
  let list = res.data || [];
  if (mode === 'random') list = list.sort(() => Math.random() - 0.5);
  return ok(list);
}

async function practiceWrongbook(identity, params) {
  const userId = identity.userId || identity.openid;
  if (!userId) return fail('未授权', 401);
  const recRes = await db.collection('learn_practice_records').where({ userId, isDeleted: 0, isCorrect: 0 }).orderBy('doneAt', 'desc').limit(200).get();
  const records = recRes.data || [];
  const questionIds = [...new Set(records.map(r => r.questionId))];
  if (questionIds.length === 0) return ok([]);
  const qRes = await db.collection('learn_questions').where({ _id: _.in(questionIds), isDeleted: 0 }).get();
  const map = {};
  (qRes.data || []).forEach(q => { map[q._id] = q; });
  const list = questionIds.map(id => map[id]).filter(Boolean);
  return ok(list);
}

async function practiceSubmit(identity, params) {
  const userId = identity.userId || identity.openid;
  if (!userId) return fail('未授权', 401);
  const { questionId, isCorrect, source } = params;
  if (!questionId) return fail('缺少 questionId');
  const now = db.serverDate();
  await db.collection('learn_practice_records').add({
    data: {
      userId,
      questionId,
      isCorrect: isCorrect === 1 || isCorrect === true ? 1 : 0,
      source: source || 'chapter',
      doneAt: now,
      createTime: now,
      updateTime: now,
      isDeleted: 0,
    },
  });
  return ok({});
}

// ---------- 学员端：模拟考试 ----------
async function examPaperStart(identity, params) {
  const userId = identity.userId || identity.openid;
  if (!userId) return fail('未授权', 401);
  const { paperId } = params;
  if (!paperId) return fail('缺少 paperId');
  const paperRes = await db.collection('learn_exam_papers').doc(paperId).get();
  const paper = paperRes.data;
  if (!paper || paper.isDeleted) return fail('试卷不存在', 404);
  const count = Math.min(paper.questionCount || 10, 100);
  let strategy = {};
  try { strategy = JSON.parse(paper.strategyJSON || '{}'); } catch (e) {}
  const courseId = paper.courseId;
  const q = { courseId, isDeleted: 0 };
  const allRes = await db.collection('learn_questions').where(q).get();
  let pool = allRes.data || [];
  if (pool.length > count) pool = pool.sort(() => Math.random() - 0.5).slice(0, count);
  return ok({ paperId, questions: pool, durationMin: paper.durationMin || 60 });
}

async function examSubmit(identity, params) {
  const userId = identity.userId || identity.openid;
  if (!userId) return fail('未授权', 401);
  const { paperId, answers } = params;
  if (!paperId || !Array.isArray(answers)) return fail('缺少 paperId 或 answers');
  const paperRes = await db.collection('learn_exam_papers').doc(paperId).get();
  const paper = paperRes.data;
  if (!paper || paper.isDeleted) return fail('试卷不存在', 404);
  const questionIds = answers.map(a => a.questionId).filter(Boolean);
  const questionsRes = await db.collection('learn_questions').where({ _id: _.in(questionIds), isDeleted: 0 }).get();
  const qMap = {};
  (questionsRes.data || []).forEach(q => { qMap[q._id] = q; });
  let correct = 0;
  const detail = [];
  const now = db.serverDate();
  for (const a of answers) {
    const q = qMap[a.questionId];
    if (!q) continue;
    const right = String((q.answer || '').trim()).toLowerCase() === String((a.answer || '').trim()).toLowerCase();
    if (right) correct++;
    detail.push({ questionId: a.questionId, isCorrect: right });
    await db.collection('learn_practice_records').add({
      data: { userId, questionId: a.questionId, isCorrect: right ? 1 : 0, source: 'exam', doneAt: now, createTime: now, updateTime: now, isDeleted: 0 },
    });
  }
  const total = answers.length;
  const score = total ? Math.round((correct / total) * 100) : 0;
  await db.collection('learn_exam_results').add({
    data: { userId, paperId, score, total, correct, detailJSON: JSON.stringify(detail), submitAt: now, createTime: now, updateTime: now, isDeleted: 0 },
  });
  return ok({ score, total, correct });
}

// ---------- 学员端：学习统计 ----------
async function statOverview(identity, params) {
  const userId = identity.userId || identity.openid;
  if (!userId) return fail('未授权', 401);
  const progressCol = db.collection('learn_progress');
  const progressList = await progressCol.where({ userId, isDeleted: 0 }).get();
  const list = progressList.data || [];
  const totalStudySec = list.reduce((s, p) => s + (Number(p.watchSec) || 0), 0);
  const doneCount = list.filter(p => p.isDone).length;
  const resultCol = db.collection('learn_exam_results');
  const resultsRes = await resultCol.where({ userId, isDeleted: 0 }).orderBy('submitAt', 'desc').limit(50).get();
  const results = resultsRes.data || [];
  const bestScore = results.length ? Math.max(...results.map(r => Number(r.score) || 0)) : 0;
  const practiceCol = db.collection('learn_practice_records');
  const practiceRes = await practiceCol.where({ userId, isDeleted: 0 }).get();
  const practiceList = practiceRes.data || [];
  const correctCount = practiceList.filter(p => p.isCorrect === 1).length;
  const correctRate = practiceList.length ? Math.round((correctCount / practiceList.length) * 1000) / 10 : 0;
  const trend = [];
  const now = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const dayEnd = dayStart + 24 * 60 * 60 * 1000;
    const dayProg = list.filter(p => {
      const t = p.lastWatchAt && (p.lastWatchAt.toMillis ? p.lastWatchAt.toMillis() : p.lastWatchAt);
      return t >= dayStart && t < dayEnd;
    });
    const sec = dayProg.reduce((s, p) => s + (Number(p.watchSec) || 0), 0);
    trend.push({ date: `${d.getMonth() + 1}/${d.getDate()}`, studySec: sec });
  }
  return ok({
    totalStudySec,
    doneChapters: doneCount,
    bestScore,
    correctRate,
    streakDays: 0,
    trend,
  });
}

exports.main = async (event, context) => {
  const parsed = parseEvent(event);
  const cloudContext = (context && context.OPENID) ? context : (await (cloud.getWXContext && cloud.getWXContext()) || {});
  const authHeader = parsed.headers && (parsed.headers.authorization || parsed.headers.Authorization);
  let identity = await verifyToken(authHeader, cloudContext);
  if (!identity) identity = allowAdminFromQuery(event, parsed) || {};

  const pathForRoute = (parsed.params && parsed.params._path) || parsed.path || '';
  const path = String(pathForRoute).trim().replace(/^\/+/, '/') || '/';
  const route = (suffix, method) =>
    parsed.isHttp && parsed.method === method && (path === suffix || path.endsWith(suffix));

  const runAdmin = async (handler) => {
    const admin = requireAdmin ? await requireAdmin(authHeader, cloudContext, parsed) : null;
    if (!admin) return fail('需要管理员权限', 403);
    return handler(admin, parsed.params || {});
  };

  try {
    if (route('/learn/course/list', 'GET')) return await courseList(identity, parsed.params || {});
    if (route('/learn/course/detail', 'GET')) return await courseDetail(identity, parsed.params || {});
    if (route('/learn/progress/report', 'POST')) return await progressReport(identity, parsed.params || {});
    if (route('/learn/progress/get', 'GET')) return await progressGet(identity, parsed.params || {});

    if (route('/learn/practice/daily', 'GET')) return await practiceDaily(identity, parsed.params || {});
    if (route('/learn/practice/chapter', 'GET')) return await practiceChapter(identity, parsed.params || {});
    if (route('/learn/practice/wrongbook', 'GET')) return await practiceWrongbook(identity, parsed.params || {});
    if (route('/learn/practice/submit', 'POST')) return await practiceSubmit(identity, parsed.params || {});

    if (route('/learn/exam/paper/start', 'GET')) return await examPaperStart(identity, parsed.params || {});
    if (route('/learn/exam/submit', 'POST')) return await examSubmit(identity, parsed.params || {});

    if (route('/learn/stat/overview', 'GET')) return await statOverview(identity, parsed.params || {});

    if (route('/learn/admin/course/list', 'GET')) return await runAdmin(adminCourseList);
    if (route('/learn/admin/course/save', 'POST')) return await runAdmin(adminCourseSave);
    if (route('/learn/admin/class/list', 'GET')) return await runAdmin(adminClassList);
    if (route('/learn/admin/class/save', 'POST')) return await runAdmin(adminClassSave);
    if (route('/learn/admin/chapter/list', 'GET')) return await runAdmin(adminChapterList);
    if (route('/learn/admin/chapter/save', 'POST')) return await runAdmin(adminChapterSave);
    if (route('/learn/admin/question/list', 'GET')) return await runAdmin(adminQuestionList);
    if (route('/learn/admin/question/save', 'POST')) return await runAdmin(adminQuestionSave);
    if (route('/learn/admin/paper/list', 'GET')) return await runAdmin(adminPaperList);
    if (route('/learn/admin/paper/save', 'POST')) return await runAdmin(adminPaperSave);
    if (route('/learn/admin/order/list', 'GET')) return await runAdmin(adminOrderList);
    if (route('/learn/admin/stat/overview', 'GET')) return await runAdmin(adminStatOverview);

    return fail('接口不存在', 404);
  } catch (err) {
    console.error('fn-learn error', err);
    return fail(err.message || '服务器错误', 500);
  }
};

