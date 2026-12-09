// Ангийн route-ууд: жагсаалт, ангийн оюутнууд (хичээлийн оноотой)
const express = require('express');
const pool = require('../db');
const { authenticate, requireRole } = require('../middleware/auth');
const { teachesCourse } = require('../permissions');
const router = express.Router();

// GET /api/classes  бүх анги
router.get('/', authenticate, async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT id, name FROM classes ORDER BY id');
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Серверийн алдаа' });
  }
});

// GET /api/classes/:id/students?course=<id>
router.get('/:id/students', authenticate, requireRole('teacher', 'admin'), async (req, res) => {
  const classId = Number(req.params.id);
  const courseId = Number(req.query.course);
  if (!Number.isInteger(classId) || classId < 1 || !Number.isInteger(courseId) || courseId < 1) {
    return res.status(400).json({ error: 'Анги эсвэл хичээл буруу байна' });
  }
  try {
    if (req.user.role === 'teacher' && !(await teachesCourse(courseId, req.user.id))) {
      return res.status(403).json({ error: 'Та зөвхөн өөрийн хичээлийн оюутнуудыг харж болно' });
    }
    const [[tot]] = await pool.query(
      'SELECT COALESCE(SUM(max_score), 0) AS total FROM assignments WHERE course_id = ?', [courseId]);
    const [rows] = await pool.query(
      `SELECT u.id, u.username, u.email,
              COUNT(s.id) AS submitted,
              COALESCE(SUM(s.score), 0) AS got
       FROM users u
       LEFT JOIN submissions s ON s.student_id = u.id
         AND s.assignment_id IN (SELECT id FROM assignments WHERE course_id = ?)
       WHERE u.class_id = ? AND u.role = 'student'
       GROUP BY u.id, u.username, u.email
       ORDER BY u.username`,
      [courseId, classId]
    );
    res.json({
      total: Number(tot.total),
      students: rows.map((r) => ({ ...r, submitted: Number(r.submitted), got: Number(r.got) }))
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Серверийн алдаа' });
  }
});

module.exports = router;