// Багшийн жагсаалт ба багшийн нүүр хуудасны мэдээлэл
const express = require('express');
const pool = require('../db');
const { authenticate, requireRole } = require('../middleware/auth');
const router = express.Router();

// Серверийн алдааг хариу болгоно
function fail(res, err) {
  console.error(err);
  res.status(500).json({ error: 'Серверийн алдаа' });
}

// GET /api/teachers  бүх багш (заадаг хичээлийн тоотой)
router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT t.id, t.user_id, t.name, t.department,
              (SELECT COUNT(*) FROM courses c WHERE c.teacher_id = t.id) AS course_count
       FROM teachers t ORDER BY t.id`
    );
    res.json(rows);
  } catch (err) { fail(res, err); }
});

// GET /api/teachers/overview  нэвтэрсэн багшийн хичээл, хариулаагүй асуулт, хугацаа дууссан даалгавар
router.get('/overview', authenticate, requireRole('teacher'), async (req, res) => {
  try {
    const [me] = await pool.query('SELECT id, name FROM teachers WHERE user_id = ?', [req.user.id]);
    if (me.length === 0) return res.json({ name: req.user.username, courses: [], unanswered: 0, closed: [] });
    const tid = me[0].id;
    const [courses] = await pool.query(
      `SELECT c.id, c.name, c.credit,
              (SELECT GROUP_CONCAT(cl.name ORDER BY cl.id SEPARATOR ', ') FROM course_classes cc
                 JOIN classes cl ON cl.id = cc.class_id WHERE cc.course_id = c.id) AS classes
       FROM courses c WHERE c.teacher_id = ? ORDER BY c.id`, [tid]);
    const [un] = await pool.query(
      `SELECT COUNT(*) AS n FROM questions q
       JOIN assignments a ON a.id = q.assignment_id JOIN courses c ON c.id = a.course_id
       WHERE c.teacher_id = ? AND q.answer IS NULL`, [tid]);
    const [closed] = await pool.query(
      `SELECT a.id, a.title, a.week, c.name AS course,
              DATE_FORMAT(a.start_date, '%Y-%m-%d') AS start_date, DATE_FORMAT(a.due_date, '%Y-%m-%d') AS due_date,
              COUNT(s.id) AS submitted, SUM(s.id IS NOT NULL AND s.score IS NULL) AS ungraded
       FROM assignments a JOIN courses c ON c.id = a.course_id
       LEFT JOIN submissions s ON s.assignment_id = a.id
       WHERE c.teacher_id = ? AND a.due_date < CURDATE()
       GROUP BY a.id, a.title, a.week, c.name, a.start_date, a.due_date
       ORDER BY ungraded DESC, a.due_date DESC`, [tid]);
    res.json({
      name: me[0].name,
      courses,
      unanswered: Number(un[0].n),
      closed: closed.map((x) => ({ ...x, submitted: Number(x.submitted), ungraded: Number(x.ungraded || 0) }))
    });
  } catch (err) { fail(res, err); }
});

module.exports = router;