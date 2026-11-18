// Илгээлтийн CRUD route-ууд
const express = require('express');
const pool = require('../db');
const { authenticate, requireRole } = require('../middleware/auth');
const { teachesSubmission } = require('../permissions');
const router = express.Router();

// Эрэмбэлэхэд зөвшөөрөгдсөн баганууд (whitelist)
const SORTS = { id: 's.id', submitted_at: 's.submitted_at', score: 's.score' };

const SELECT_SQL = `SELECT s.id, s.assignment_id, a.title AS assignment,
                           s.student_id, u.username AS student, s.content,
                           DATE_FORMAT(s.submitted_at, '%Y-%m-%d %H:%i:%s') AS submitted_at, s.score
                    FROM submissions s
                    JOIN assignments a ON a.id = s.assignment_id
                    JOIN users u ON u.id = s.student_id`;

// Илгээлтийн агуулгыг шалгана
function validateContent(value) {
  const content = typeof value === 'string' ? value.trim() : '';
  if (!content || content.length > 5000) return { error: 'Агуулга заавал бөгөөд 5000 тэмдэгтээс бага байх ёстой' };
  return { content };
}

// Мэдээллийн сангийн алдааг HTTP хариу болгоно
function handleError(res, err) {
  if (err.errno === 1062) return res.status(409).json({ error: 'Та энэ даалгаварт аль хэдийн илгээсэн байна' });
  if (err.errno === 1452) return res.status(400).json({ error: 'Даалгавар олдсонгүй' });
  if (err.errno === 1451) return res.status(409).json({ error: 'Энэ илгээлтэд сэтгэгдэл холбогдсон тул устгаж болохгүй' });
  console.error(err);
  res.status(500).json({ error: 'Серверийн алдаа' });
}

// GET /api/submissions  (?assignment=, ?student=, ?q= хайлт, ?sort= эрэмбэ)
router.get('/', async (req, res) => {
  try {
    const where = [];
    const params = [];
    if (req.query.assignment) { where.push('s.assignment_id = ?'); params.push(req.query.assignment); }
    if (req.query.student) { where.push('s.student_id = ?'); params.push(req.query.student); }
    if (req.query.q) { where.push('s.content LIKE ?'); params.push('%' + req.query.q + '%'); }
    const orderBy = Object.hasOwn(SORTS, req.query.sort) ? SORTS[req.query.sort] : 's.id';
    const sql = SELECT_SQL + (where.length ? ' WHERE ' + where.join(' AND ') : '') + ' ORDER BY ' + orderBy;
    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (err) { handleError(res, err); }
});

// GET /api/submissions/:id  нэг илгээлт
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await pool.query(SELECT_SQL + ' WHERE s.id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Олдсонгүй' });
    res.json(rows[0]);
  } catch (err) { handleError(res, err); }
});

// POST /api/submissions  оюутан даалгавар илгээнэ (student_id нь token-оос авна)
router.post('/', authenticate, requireRole('student'), async (req, res) => {
  const body = req.body || {};
  const assignmentId = Number(body.assignment_id);
  const v = validateContent(body.content);
  if (v.error) return res.status(400).json({ error: v.error });
  if (!Number.isInteger(assignmentId) || assignmentId < 1) {
    return res.status(400).json({ error: 'assignment_id бүхэл тоо байх ёстой' });
  }
  try {
    // Оноог оюутан өгч чадахгүй тул энд оруулахгүй
    const [result] = await pool.query(
      'INSERT INTO submissions (assignment_id, student_id, content) VALUES (?, ?, ?)',
      [assignmentId, req.user.id, v.content]
    );
    const [rows] = await pool.query(SELECT_SQL + ' WHERE s.id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) { handleError(res, err); }
});

// PUT /api/submissions/:id  оюутан зөвхөн өөрийн илгээлтийн агуулгыг засна
router.put('/:id', authenticate, requireRole('student'), async (req, res) => {
  const v = validateContent((req.body || {}).content);
  if (v.error) return res.status(400).json({ error: v.error });
  try {
    const [found] = await pool.query('SELECT student_id FROM submissions WHERE id = ?', [req.params.id]);
    if (found.length === 0) return res.status(404).json({ error: 'Олдсонгүй' });
    if (found[0].student_id !== req.user.id) {
      return res.status(403).json({ error: 'Та зөвхөн өөрийн илгээлтийг засаж болно' });
    }
    await pool.query('UPDATE submissions SET content = ? WHERE id = ?', [v.content, req.params.id]);
    const [rows] = await pool.query(SELECT_SQL + ' WHERE s.id = ?', [req.params.id]);
    res.json(rows[0]);
  } catch (err) { handleError(res, err); }
});

// PUT /api/submissions/:id/score  багш өөрийн хичээлийн илгээлтэд оноо өгнө
router.put('/:id/score', authenticate, requireRole('teacher'), async (req, res) => {
  const raw = (req.body || {}).score;
  const score = raw === undefined || raw === null || raw === '' ? NaN : Number(raw);
  if (!Number.isInteger(score) || score < 0 || score > 100) {
    return res.status(400).json({ error: 'Оноо 0-100 хоорондын бүхэл тоо байх ёстой' });
  }
  try {
    const [found] = await pool.query('SELECT id FROM submissions WHERE id = ?', [req.params.id]);
    if (found.length === 0) return res.status(404).json({ error: 'Олдсонгүй' });
    if (!(await teachesSubmission(req.params.id, req.user.id))) {
      return res.status(403).json({ error: 'Та зөвхөн өөрийн хичээлийн илгээлтэд оноо өгч болно' });
    }
    await pool.query('UPDATE submissions SET score = ? WHERE id = ?', [score, req.params.id]);
    const [rows] = await pool.query(SELECT_SQL + ' WHERE s.id = ?', [req.params.id]);
    res.json(rows[0]);
  } catch (err) { handleError(res, err); }
});

// DELETE /api/submissions/:id  илгээсэн оюутан эсвэл admin устгана
router.delete('/:id', authenticate, requireRole('student', 'admin'), async (req, res) => {
  try {
    const [found] = await pool.query('SELECT student_id FROM submissions WHERE id = ?', [req.params.id]);
    if (found.length === 0) return res.status(404).json({ error: 'Олдсонгүй' });
    if (req.user.role !== 'admin' && found[0].student_id !== req.user.id) {
      return res.status(403).json({ error: 'Та зөвхөн өөрийн илгээлтийг устгаж болно' });
    }
    await pool.query('DELETE FROM submissions WHERE id = ?', [req.params.id]);
    res.json({ message: 'Устгагдлаа' });
  } catch (err) { handleError(res, err); }
});

module.exports = router;