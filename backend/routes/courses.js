// Хичээлийн CRUD route-ууд
const express = require('express');
const pool = require('../db');
const router = express.Router();

// Эрэмбэлэхэд зөвшөөрөгдсөн баганууд (whitelist)
const SORTS = { id: 'c.id', name: 'c.name', credit: 'c.credit' };

const SELECT_SQL = `SELECT c.id, c.name, c.credit, c.teacher_id, t.name AS teacher
                    FROM courses c JOIN teachers t ON t.id = c.teacher_id`;

// Хүлээн авсан өгөгдлийг шалгана. Алдаатай бол error, зөв бол data буцаана
function validate(body) {
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const credit = Number(body.credit);
  const teacherId = Number(body.teacher_id);
  if (!name || name.length > 150) return { error: 'Хичээлийн нэр заавал бөгөөд 150 тэмдэгтээс бага байх ёстой' };
  if (!Number.isInteger(credit) || credit < 1 || credit > 10) return { error: 'Кредит 1-10 хоорондын бүхэл тоо байх ёстой' };
  if (!Number.isInteger(teacherId) || teacherId < 1) return { error: 'teacher_id бүхэл тоо байх ёстой' };
  return { data: { name, credit, teacherId } };
}

// Мэдээллийн сангийн алдааг HTTP хариу болгоно
function handleError(res, err) {
  if (err.errno === 1452) return res.status(400).json({ error: 'Ийм багш олдсонгүй (teacher_id буруу)' });
  if (err.errno === 1451) return res.status(409).json({ error: 'Энэ хичээлд даалгавар эсвэл үнэлгээ холбогдсон тул устгаж болохгүй' });
  console.error(err);
  res.status(500).json({ error: 'Серверийн алдаа' });
}

// GET /api/courses  (?q= хайлт, ?teacher= шүүлтүүр, ?sort= эрэмбэ)
router.get('/', async (req, res) => {
  try {
    const where = [];
    const params = [];
    if (req.query.q) { where.push('c.name LIKE ?'); params.push('%' + req.query.q + '%'); }
    if (req.query.teacher) { where.push('c.teacher_id = ?'); params.push(req.query.teacher); }
    const orderBy = Object.hasOwn(SORTS, req.query.sort) ? SORTS[req.query.sort] : 'c.id';
    const sql = SELECT_SQL + (where.length ? ' WHERE ' + where.join(' AND ') : '') + ' ORDER BY ' + orderBy;
    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (err) { handleError(res, err); }
});

// GET /api/courses/:id  нэг хичээл
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await pool.query(SELECT_SQL + ' WHERE c.id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Олдсонгүй' });
    res.json(rows[0]);
  } catch (err) { handleError(res, err); }
});

// POST /api/courses  шинэ хичээл нэмнэ
router.post('/', async (req, res) => {
  const v = validate(req.body || {});
  if (v.error) return res.status(400).json({ error: v.error });
  try {
    const [result] = await pool.query(
      'INSERT INTO courses (name, credit, teacher_id) VALUES (?, ?, ?)',
      [v.data.name, v.data.credit, v.data.teacherId]
    );
    const [rows] = await pool.query(SELECT_SQL + ' WHERE c.id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) { handleError(res, err); }
});

// PUT /api/courses/:id  хичээл засна
router.put('/:id', async (req, res) => {
  const v = validate(req.body || {});
  if (v.error) return res.status(400).json({ error: v.error });
  try {
    const [found] = await pool.query('SELECT id FROM courses WHERE id = ?', [req.params.id]);
    if (found.length === 0) return res.status(404).json({ error: 'Олдсонгүй' });
    await pool.query(
      'UPDATE courses SET name = ?, credit = ?, teacher_id = ? WHERE id = ?',
      [v.data.name, v.data.credit, v.data.teacherId, req.params.id]
    );
    const [rows] = await pool.query(SELECT_SQL + ' WHERE c.id = ?', [req.params.id]);
    res.json(rows[0]);
  } catch (err) { handleError(res, err); }
});

// DELETE /api/courses/:id  хичээл устгана
router.delete('/:id', async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM courses WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Олдсонгүй' });
    res.json({ message: 'Устгагдлаа' });
  } catch (err) { handleError(res, err); }
});

module.exports = router;