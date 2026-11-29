// Даалгаврын CRUD route-ууд (долоо хоног, авах оноо, файлтай)
const express = require('express');
const pool = require('../db');
const { authenticate, requireRole } = require('../middleware/auth');
const { upload, removeFile } = require('../middleware/upload');
const { teachesCourse } = require('../permissions');
const router = express.Router();

// Эрэмбэлэхэд зөвшөөрөгдсөн баганууд (whitelist)
const SORTS = { id: 'a.id', title: 'a.title', week: 'a.week', due_date: 'a.due_date' };

const SELECT_SQL = `SELECT a.id, a.course_id, c.name AS course, a.week, a.title, a.description,
                           a.max_score, a.file_path,
                           DATE_FORMAT(a.start_date, '%Y-%m-%d') AS start_date,
                           DATE_FORMAT(a.due_date, '%Y-%m-%d') AS due_date
                    FROM assignments a JOIN courses c ON c.id = a.course_id`;

// Огноо YYYY-MM-DD хэлбэртэй, бодит огноо эсэхийг шалгана
function isValidDate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + 'T00:00:00Z');
  return !isNaN(d) && d.toISOString().slice(0, 10) === s;
}

// Хүлээн авсан өгөгдлийг шалгана
function validate(body) {
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  const courseId = Number(body.course_id);
  const week = Number(body.week);
  const maxScore = Number(body.max_score);
  const startDate = body.start_date ? String(body.start_date) : '';
  if (!title || title.length > 200) return { error: 'Сэдвийн нэр заавал бөгөөд 200 тэмдэгтээс бага байх ёстой' };
  if (description.length > 2000) return { error: 'Тайлбар 2000 тэмдэгтээс бага байх ёстой' };
  if (!Number.isInteger(courseId) || courseId < 1) return { error: 'course_id бүхэл тоо байх ёстой' };
  if (!Number.isInteger(week) || week < 1 || week > 16) return { error: 'Долоо хоног 1-16 хоорондын бүхэл тоо байх ёстой' };
  if (!Number.isInteger(maxScore) || maxScore < 1 || maxScore > 100) return { error: 'Авах оноо 1-100 хоорондын бүхэл тоо байх ёстой' };
  if (!isValidDate(body.due_date)) return { error: 'Дуусах хугацаа YYYY-MM-DD хэлбэртэй зөв огноо байх ёстой' };
  if (startDate && !isValidDate(startDate)) return { error: 'Эхлэх хугацаа зөв огноо байх ёстой' };
  if (startDate && startDate > body.due_date) return { error: 'Эхлэх хугацаа дуусах хугацаанаас хойно байж болохгүй' };
  return { data: { title, description: description || null, courseId, week, maxScore, startDate: startDate || null, dueDate: body.due_date } };
}

// Мэдээллийн сангийн алдааг HTTP хариу болгоно
function handleError(res, err) {
  if (err.errno === 1452) return res.status(400).json({ error: 'Ийм хичээл олдсонгүй (course_id буруу)' });
  if (err.errno === 1451) return res.status(409).json({ error: 'Энэ даалгаварт илгээлт холбогдсон тул устгаж болохгүй' });
  console.error(err);
  res.status(500).json({ error: 'Серверийн алдаа' });
}

// Алдаа буцаахдаа дөнгөж орсон файлыг устгана
function fail(req, res, status, message) {
  if (req.file) removeFile(req.file.filename);
  return res.status(status).json({ error: message });
}

// Багш зөвхөн өөрийн хичээлд, admin бүх хичээлд ажиллана
async function canManage(user, courseId) {
  return user.role === 'admin' || (await teachesCourse(courseId, user.id));
}

// GET /api/assignments  (?q= хайлт, ?course= шүүлтүүр, ?sort= эрэмбэ)
router.get('/', async (req, res) => {
  try {
    const where = [];
    const params = [];
    if (req.query.q) { where.push('a.title LIKE ?'); params.push('%' + req.query.q + '%'); }
    if (req.query.course) { where.push('a.course_id = ?'); params.push(req.query.course); }
    const orderBy = Object.hasOwn(SORTS, req.query.sort) ? SORTS[req.query.sort] : 'a.id';
    const sql = SELECT_SQL + (where.length ? ' WHERE ' + where.join(' AND ') : '') + ' ORDER BY ' + orderBy + ', a.id';
    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (err) { handleError(res, err); }
});

// GET /api/assignments/:id  нэг даалгавар
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await pool.query(SELECT_SQL + ' WHERE a.id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Олдсонгүй' });
    res.json(rows[0]);
  } catch (err) { handleError(res, err); }
});

// POST /api/assignments  шинэ даалгавар нэмнэ (багш өөрийн хичээлд, admin). Файл заавал биш
router.post('/', authenticate, requireRole('teacher', 'admin'), upload('file'), async (req, res) => {
  const v = validate(req.body || {});
  if (v.error) return fail(req, res, 400, v.error);
  try {
    if (!(await canManage(req.user, v.data.courseId))) {
      return fail(req, res, 403, 'Та зөвхөн өөрийн хичээлд даалгавар нэмж болно');
    }
    const [result] = await pool.query(
      `INSERT INTO assignments (course_id, week, title, description, max_score, start_date, due_date, file_path)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [v.data.courseId, v.data.week, v.data.title, v.data.description, v.data.maxScore,
       v.data.startDate, v.data.dueDate, req.file ? req.file.filename : null]
    );
    const [rows] = await pool.query(SELECT_SQL + ' WHERE a.id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) {
    if (req.file) removeFile(req.file.filename);
    handleError(res, err);
  }
});

// PUT /api/assignments/:id  даалгавар засна. Шинэ файл сонговол хуучныг солино
router.put('/:id', authenticate, requireRole('teacher', 'admin'), upload('file'), async (req, res) => {
  const v = validate(req.body || {});
  if (v.error) return fail(req, res, 400, v.error);
  try {
    const [found] = await pool.query('SELECT course_id, file_path FROM assignments WHERE id = ?', [req.params.id]);
    if (found.length === 0) return fail(req, res, 404, 'Олдсонгүй');
    if (!(await canManage(req.user, found[0].course_id)) || !(await canManage(req.user, v.data.courseId))) {
      return fail(req, res, 403, 'Та зөвхөн өөрийн хичээлийн даалгаврыг засаж болно');
    }
    const file = req.file ? req.file.filename : found[0].file_path;
    await pool.query(
      `UPDATE assignments SET course_id = ?, week = ?, title = ?, description = ?, max_score = ?,
              start_date = ?, due_date = ?, file_path = ? WHERE id = ?`,
      [v.data.courseId, v.data.week, v.data.title, v.data.description, v.data.maxScore,
       v.data.startDate, v.data.dueDate, file, req.params.id]
    );
    if (req.file) removeFile(found[0].file_path);
    const [rows] = await pool.query(SELECT_SQL + ' WHERE a.id = ?', [req.params.id]);
    res.json(rows[0]);
  } catch (err) {
    if (req.file) removeFile(req.file.filename);
    handleError(res, err);
  }
});

// DELETE /api/assignments/:id  даалгавар устгана (багш өөрийн хичээлийнхийг, admin)
router.delete('/:id', authenticate, requireRole('teacher', 'admin'), async (req, res) => {
  try {
    const [found] = await pool.query('SELECT course_id, file_path FROM assignments WHERE id = ?', [req.params.id]);
    if (found.length === 0) return res.status(404).json({ error: 'Олдсонгүй' });
    if (!(await canManage(req.user, found[0].course_id))) {
      return res.status(403).json({ error: 'Та зөвхөн өөрийн хичээлийн даалгаврыг устгаж болно' });
    }
    await pool.query('DELETE FROM assignments WHERE id = ?', [req.params.id]);
    removeFile(found[0].file_path);
    res.json({ message: 'Устгагдлаа' });
  } catch (err) { handleError(res, err); }
});

module.exports = router;