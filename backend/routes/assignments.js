// Даалгаврын CRUD route-ууд
const express = require('express');
const pool = require('../db');
const { authenticate, requireRole } = require('../middleware/auth');
const { teachesCourse } = require('../permissions');
const router = express.Router();

// Эрэмбэлэхэд зөвшөөрөгдсөн баганууд (whitelist)
const SORTS = { id: 'a.id', title: 'a.title', due_date: 'a.due_date' };

// due_date-г DATE_FORMAT-аар текст болгож, цагийн бүсийн алдаанаас сэргийлнэ
const SELECT_SQL = `SELECT a.id, a.course_id, c.name AS course, a.title, a.description,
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
  if (!title || title.length > 200) return { error: 'Гарчиг заавал бөгөөд 200 тэмдэгтээс бага байх ёстой' };
  if (description.length > 2000) return { error: 'Тайлбар 2000 тэмдэгтээс бага байх ёстой' };
  if (!Number.isInteger(courseId) || courseId < 1) return { error: 'course_id бүхэл тоо байх ёстой' };
  if (!isValidDate(body.due_date)) return { error: 'due_date нь YYYY-MM-DD хэлбэртэй зөв огноо байх ёстой' };
  return { data: { title, description: description || null, courseId, dueDate: body.due_date } };
}

// Мэдээллийн сангийн алдааг HTTP хариу болгоно
function handleError(res, err) {
  if (err.errno === 1452) return res.status(400).json({ error: 'Ийм хичээл олдсонгүй (course_id буруу)' });
  if (err.errno === 1451) return res.status(409).json({ error: 'Энэ даалгаварт илгээлт холбогдсон тул устгаж болохгүй' });
  console.error(err);
  res.status(500).json({ error: 'Серверийн алдаа' });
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
    const sql = SELECT_SQL + (where.length ? ' WHERE ' + where.join(' AND ') : '') + ' ORDER BY ' + orderBy;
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

// POST /api/assignments  шинэ даалгавар нэмнэ (багш өөрийн хичээлд, admin)
router.post('/', authenticate, requireRole('teacher', 'admin'), async (req, res) => {
  const v = validate(req.body || {});
  if (v.error) return res.status(400).json({ error: v.error });
  try {
    if (!(await canManage(req.user, v.data.courseId))) {
      return res.status(403).json({ error: 'Та зөвхөн өөрийн хичээлд даалгавар нэмж болно' });
    }
    const [result] = await pool.query(
      'INSERT INTO assignments (course_id, title, description, due_date) VALUES (?, ?, ?, ?)',
      [v.data.courseId, v.data.title, v.data.description, v.data.dueDate]
    );
    const [rows] = await pool.query(SELECT_SQL + ' WHERE a.id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) { handleError(res, err); }
});

// PUT /api/assignments/:id  даалгавар засна (багш өөрийн хичээлийнхийг, admin)
router.put('/:id', authenticate, requireRole('teacher', 'admin'), async (req, res) => {
  const v = validate(req.body || {});
  if (v.error) return res.status(400).json({ error: v.error });
  try {
    const [found] = await pool.query('SELECT course_id FROM assignments WHERE id = ?', [req.params.id]);
    if (found.length === 0) return res.status(404).json({ error: 'Олдсонгүй' });
    // Одоогийн хичээл болон шилжүүлэх хичээл хоёулаа өөрийнх байх ёстой
    if (!(await canManage(req.user, found[0].course_id)) || !(await canManage(req.user, v.data.courseId))) {
      return res.status(403).json({ error: 'Та зөвхөн өөрийн хичээлийн даалгаврыг засаж болно' });
    }
    await pool.query(
      'UPDATE assignments SET course_id = ?, title = ?, description = ?, due_date = ? WHERE id = ?',
      [v.data.courseId, v.data.title, v.data.description, v.data.dueDate, req.params.id]
    );
    const [rows] = await pool.query(SELECT_SQL + ' WHERE a.id = ?', [req.params.id]);
    res.json(rows[0]);
  } catch (err) { handleError(res, err); }
});

// DELETE /api/assignments/:id  даалгавар устгана (багш өөрийн хичээлийнхийг, admin)
router.delete('/:id', authenticate, requireRole('teacher', 'admin'), async (req, res) => {
  try {
    const [found] = await pool.query('SELECT course_id FROM assignments WHERE id = ?', [req.params.id]);
    if (found.length === 0) return res.status(404).json({ error: 'Олдсонгүй' });
    if (!(await canManage(req.user, found[0].course_id))) {
      return res.status(403).json({ error: 'Та зөвхөн өөрийн хичээлийн даалгаврыг устгаж болно' });
    }
    await pool.query('DELETE FROM assignments WHERE id = ?', [req.params.id]);
    res.json({ message: 'Устгагдлаа' });
  } catch (err) { handleError(res, err); }
});

module.exports = router;