// Оюутны асуулт ба багшийн хариулт
const express = require('express');
const pool = require('../db');
const { authenticate, requireRole } = require('../middleware/auth');
const { teachesAssignment, enrolledInCourse } = require('../permissions');
const router = express.Router();

const SELECT_SQL = `SELECT q.id, q.assignment_id, a.title AS assignment, a.week, a.course_id, c.name AS course,
                           q.student_id, u.username AS student, q.question, q.answer,
                           ab.username AS answered_by,
                           DATE_FORMAT(q.created_at, '%Y-%m-%d %H:%i') AS created_at,
                           DATE_FORMAT(q.answered_at, '%Y-%m-%d %H:%i') AS answered_at
                    FROM questions q
                    JOIN assignments a ON a.id = q.assignment_id
                    JOIN courses c ON c.id = a.course_id
                    JOIN teachers t ON t.id = c.teacher_id
                    JOIN users u ON u.id = q.student_id
                    LEFT JOIN users ab ON ab.id = q.answered_by`;

// Мэдээллийн сангийн алдааг HTTP хариу болгоно
function handleError(res, err) {
  if (err.errno === 1452) return res.status(404).json({ error: 'Даалгавар олдсонгүй' });
  console.error(err);
  res.status(500).json({ error: 'Серверийн алдаа' });
}

// GET /api/questions  (?assignment=, ?unanswered=1). Оюутан өөрийнхийг, багш өөрийн хичээлийнхийг харна
router.get('/', authenticate, async (req, res) => {
  try {
    const where = [];
    const params = [];
    if (req.user.role === 'student') { where.push('q.student_id = ?'); params.push(req.user.id); }
    if (req.user.role === 'teacher') { where.push('t.user_id = ?'); params.push(req.user.id); }
    if (req.query.assignment) { where.push('q.assignment_id = ?'); params.push(req.query.assignment); }
    if (req.query.unanswered === '1') where.push('q.answer IS NULL');
    const sql = SELECT_SQL + (where.length ? ' WHERE ' + where.join(' AND ') : '') +
                ' ORDER BY (q.answer IS NULL) DESC, q.created_at DESC';
    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (err) { handleError(res, err); }
});

// POST /api/questions  оюутан даалгавар дээр багшаас асууна (student_id нь token-оос)
router.post('/', authenticate, requireRole('student'), async (req, res) => {
  const body = req.body || {};
  const assignmentId = Number(body.assignment_id);
  const question = typeof body.question === 'string' ? body.question.trim() : '';
  if (!Number.isInteger(assignmentId) || assignmentId < 1) {
    return res.status(400).json({ error: 'assignment_id бүхэл тоо байх ёстой' });
  }
  if (!question || question.length > 1000) {
    return res.status(400).json({ error: 'Асуулт заавал бөгөөд 1000 тэмдэгтээс бага байх ёстой' });
  }
  try {
    // Оюутан зөвхөн өөрийн ангийн хичээлийн даалгавар дээр асууна
    const [asg] = await pool.query('SELECT course_id FROM assignments WHERE id = ?', [assignmentId]);
    if (asg.length === 0) return res.status(404).json({ error: 'Даалгавар олдсонгүй' });
    if (!(await enrolledInCourse(asg[0].course_id, req.user.id))) {
      return res.status(403).json({ error: 'Энэ хичээл таны ангид хамаарахгүй байна' });
    }

    const [result] = await pool.query(
      'INSERT INTO questions (assignment_id, student_id, question) VALUES (?, ?, ?)',
      [assignmentId, req.user.id, question]
    );
    const [rows] = await pool.query(SELECT_SQL + ' WHERE q.id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) { handleError(res, err); }
});

// PUT /api/questions/:id/answer  багш өөрийн хичээлийн асуултад хариулна (дахин илгээвэл хариуг засна)
router.put('/:id/answer', authenticate, requireRole('teacher'), async (req, res) => {
  const answer = typeof (req.body || {}).answer === 'string' ? req.body.answer.trim() : '';
  if (!answer || answer.length > 2000) {
    return res.status(400).json({ error: 'Хариулт заавал бөгөөд 2000 тэмдэгтээс бага байх ёстой' });
  }
  try {
    const [found] = await pool.query('SELECT assignment_id FROM questions WHERE id = ?', [req.params.id]);
    if (found.length === 0) return res.status(404).json({ error: 'Олдсонгүй' });
    if (!(await teachesAssignment(found[0].assignment_id, req.user.id))) {
      return res.status(403).json({ error: 'Та зөвхөн өөрийн хичээлийн асуултад хариулж болно' });
    }
    await pool.query(
      'UPDATE questions SET answer = ?, answered_by = ?, answered_at = NOW() WHERE id = ?',
      [answer, req.user.id, req.params.id]
    );
    const [rows] = await pool.query(SELECT_SQL + ' WHERE q.id = ?', [req.params.id]);
    res.json(rows[0]);
  } catch (err) { handleError(res, err); }
});

module.exports = router;