// Илгээлтийн CRUD route-ууд
const express = require('express');
const pool = require('../db');
const router = express.Router();

// Эрэмбэлэхэд зөвшөөрөгдсөн баганууд (whitelist)
const SORTS = { id: 's.id', submitted_at: 's.submitted_at', score: 's.score' };

const SELECT_SQL = `SELECT s.id, s.assignment_id, a.title AS assignment,
                           s.student_id, u.username AS student, s.content,
                           DATE_FORMAT(s.submitted_at, '%Y-%m-%d %H:%i:%s') AS submitted_at, s.score
                    FROM submissions s
                    JOIN assignments a ON a.id = s.assignment_id
                    JOIN users u ON u.id = s.student_id`;

// Хүлээн авсан өгөгдлийг шалгана
function validate(body) {
  const content = typeof body.content === 'string' ? body.content.trim() : '';
  const assignmentId = Number(body.assignment_id);
  const studentId = Number(body.student_id);
  let score = null;
  if (body.score !== undefined && body.score !== null && body.score !== '') {
    score = Number(body.score);
    if (!Number.isInteger(score) || score < 0 || score > 100) return { error: 'Оноо 0-100 хоорондын бүхэл тоо байх ёстой' };
  }
  if (!content || content.length > 5000) return { error: 'Агуулга заавал бөгөөд 5000 тэмдэгтээс бага байх ёстой' };
  if (!Number.isInteger(assignmentId) || assignmentId < 1) return { error: 'assignment_id бүхэл тоо байх ёстой' };
  if (!Number.isInteger(studentId) || studentId < 1) return { error: 'student_id бүхэл тоо байх ёстой' };
  return { data: { content, assignmentId, studentId, score } };
}

// Мэдээллийн сангийн алдааг HTTP хариу болгоно
function handleError(res, err) {
  if (err.errno === 1062) return res.status(409).json({ error: 'Энэ оюутан тухайн даалгаварт аль хэдийн илгээсэн байна' });
  if (err.errno === 1452) return res.status(400).json({ error: 'Даалгавар эсвэл оюутан олдсонгүй' });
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

// POST /api/submissions  даалгавар илгээнэ
router.post('/', async (req, res) => {
  const v = validate(req.body || {});
  if (v.error) return res.status(400).json({ error: v.error });
  try {
    // Зөвхөн оюутан илгээж болно
    const [users] = await pool.query('SELECT role FROM users WHERE id = ?', [v.data.studentId]);
    if (users.length === 0) return res.status(400).json({ error: 'Оюутан олдсонгүй' });
    if (users[0].role !== 'student') return res.status(400).json({ error: 'Зөвхөн оюутан даалгавар илгээнэ' });

    const [result] = await pool.query(
      'INSERT INTO submissions (assignment_id, student_id, content, score) VALUES (?, ?, ?, ?)',
      [v.data.assignmentId, v.data.studentId, v.data.content, v.data.score]
    );
    const [rows] = await pool.query(SELECT_SQL + ' WHERE s.id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) { handleError(res, err); }
});

// PUT /api/submissions/:id  агуулга болон оноог засна
router.put('/:id', async (req, res) => {
  const v = validate(req.body || {});
  if (v.error) return res.status(400).json({ error: v.error });
  try {
    const [found] = await pool.query('SELECT id FROM submissions WHERE id = ?', [req.params.id]);
    if (found.length === 0) return res.status(404).json({ error: 'Олдсонгүй' });
    await pool.query(
      'UPDATE submissions SET assignment_id = ?, student_id = ?, content = ?, score = ? WHERE id = ?',
      [v.data.assignmentId, v.data.studentId, v.data.content, v.data.score, req.params.id]
    );
    const [rows] = await pool.query(SELECT_SQL + ' WHERE s.id = ?', [req.params.id]);
    res.json(rows[0]);
  } catch (err) { handleError(res, err); }
});

// DELETE /api/submissions/:id  илгээлт устгана
router.delete('/:id', async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM submissions WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Олдсонгүй' });
    res.json({ message: 'Устгагдлаа' });
  } catch (err) { handleError(res, err); }
});

module.exports = router;