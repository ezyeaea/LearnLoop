// Багшийн сэтгэгдлийн CRUD route-ууд
const express = require('express');
const pool = require('../db');
const { authenticate, requireRole } = require('../middleware/auth');
const { teachesSubmission } = require('../permissions');
const router = express.Router();

// Эрэмбэлэхэд зөвшөөрөгдсөн баганууд (whitelist)
const SORTS = { id: 'cm.id', created_at: 'cm.created_at' };

const SELECT_SQL = `SELECT cm.id, cm.submission_id, cm.teacher_user_id, u.username AS teacher,
                           cm.comment, DATE_FORMAT(cm.created_at, '%Y-%m-%d %H:%i:%s') AS created_at
                    FROM submission_comments cm
                    JOIN users u ON u.id = cm.teacher_user_id`;

// Сэтгэгдлийн текстийг шалгана
function validateComment(body) {
  const comment = typeof body.comment === 'string' ? body.comment.trim() : '';
  if (!comment || comment.length > 2000) return { error: 'Сэтгэгдэл заавал бөгөөд 2000 тэмдэгтээс бага байх ёстой' };
  return { comment };
}

// Мэдээллийн сангийн алдааг HTTP хариу болгоно
function handleError(res, err) {
  if (err.errno === 1452) return res.status(400).json({ error: 'Илгээлт эсвэл хэрэглэгч олдсонгүй' });
  console.error(err);
  res.status(500).json({ error: 'Серверийн алдаа' });
}

// GET /api/comments  (?submission= шүүлтүүр, ?q= хайлт, ?sort= эрэмбэ)
router.get('/', async (req, res) => {
  try {
    const where = [];
    const params = [];
    if (req.query.submission) { where.push('cm.submission_id = ?'); params.push(req.query.submission); }
    if (req.query.q) { where.push('cm.comment LIKE ?'); params.push('%' + req.query.q + '%'); }
    const orderBy = Object.hasOwn(SORTS, req.query.sort) ? SORTS[req.query.sort] : 'cm.id';
    const sql = SELECT_SQL + (where.length ? ' WHERE ' + where.join(' AND ') : '') + ' ORDER BY ' + orderBy;
    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (err) { handleError(res, err); }
});

// GET /api/comments/:id  нэг сэтгэгдэл
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await pool.query(SELECT_SQL + ' WHERE cm.id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Олдсонгүй' });
    res.json(rows[0]);
  } catch (err) { handleError(res, err); }
});

// POST /api/comments  багш өөрийн хичээлийн илгээлтэд сэтгэгдэл бичнэ (багшийн id нь token-оос)
router.post('/', authenticate, requireRole('teacher'), async (req, res) => {
  const body = req.body || {};
  const submissionId = Number(body.submission_id);
  if (!Number.isInteger(submissionId) || submissionId < 1) {
    return res.status(400).json({ error: 'submission_id бүхэл тоо байх ёстой' });
  }
  const v = validateComment(body);
  if (v.error) return res.status(400).json({ error: v.error });
  try {
    const [subs] = await pool.query('SELECT id FROM submissions WHERE id = ?', [submissionId]);
    if (subs.length === 0) return res.status(404).json({ error: 'Илгээлт олдсонгүй' });
    // Эрхийн шалгалт: энэ илгээлт тухайн багшийн хичээлийнх мөн үү
    if (!(await teachesSubmission(submissionId, req.user.id))) {
      return res.status(403).json({ error: 'Та зөвхөн өөрийн хичээлийн илгээлтэд сэтгэгдэл бичиж болно' });
    }
    const [result] = await pool.query(
      'INSERT INTO submission_comments (submission_id, teacher_user_id, comment) VALUES (?, ?, ?)',
      [submissionId, req.user.id, v.comment]
    );
    const [rows] = await pool.query(SELECT_SQL + ' WHERE cm.id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) { handleError(res, err); }
});

// PUT /api/comments/:id  сэтгэгдэл засна (зөвхөн бичсэн багш)
router.put('/:id', authenticate, requireRole('teacher'), async (req, res) => {
  const v = validateComment(req.body || {});
  if (v.error) return res.status(400).json({ error: v.error });
  try {
    const [found] = await pool.query('SELECT teacher_user_id FROM submission_comments WHERE id = ?', [req.params.id]);
    if (found.length === 0) return res.status(404).json({ error: 'Олдсонгүй' });
    if (found[0].teacher_user_id !== req.user.id) {
      return res.status(403).json({ error: 'Та зөвхөн өөрийн сэтгэгдлийг засаж болно' });
    }
    await pool.query('UPDATE submission_comments SET comment = ? WHERE id = ?', [v.comment, req.params.id]);
    const [rows] = await pool.query(SELECT_SQL + ' WHERE cm.id = ?', [req.params.id]);
    res.json(rows[0]);
  } catch (err) { handleError(res, err); }
});

// DELETE /api/comments/:id  сэтгэгдэл устгана (бичсэн багш эсвэл admin)
router.delete('/:id', authenticate, requireRole('teacher', 'admin'), async (req, res) => {
  try {
    const [found] = await pool.query('SELECT teacher_user_id FROM submission_comments WHERE id = ?', [req.params.id]);
    if (found.length === 0) return res.status(404).json({ error: 'Олдсонгүй' });
    if (req.user.role !== 'admin' && found[0].teacher_user_id !== req.user.id) {
      return res.status(403).json({ error: 'Та зөвхөн өөрийн сэтгэгдлийг устгаж болно' });
    }
    await pool.query('DELETE FROM submission_comments WHERE id = ?', [req.params.id]);
    res.json({ message: 'Устгагдлаа' });
  } catch (err) { handleError(res, err); }
});

module.exports = router;