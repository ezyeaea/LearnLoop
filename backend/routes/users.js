// Хэрэглэгчдийн удирдлага (зөвхөн admin)
const express = require('express');
const pool = require('../db');
const { authenticate, requireRole } = require('../middleware/auth');
const router = express.Router();

// GET /api/users  бүх хэрэглэгч
router.get('/', authenticate, requireRole('admin'), async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT u.id, u.username, u.email, u.role, u.class_id, cl.name AS class
       FROM users u LEFT JOIN classes cl ON cl.id = u.class_id
       ORDER BY FIELD(u.role, 'admin', 'teacher', 'student'), u.username`
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Серверийн алдаа' });
  }
});

// PUT /api/users/:id/class  оюутанд анги оноох (class_id: тоо эсвэл null)
router.put('/:id/class', authenticate, requireRole('admin'), async (req, res) => {
  const raw = (req.body || {}).class_id;
  const classId = raw === null || raw === '' || raw === undefined ? null : Number(raw);
  if (classId !== null && (!Number.isInteger(classId) || classId < 1)) return res.status(400).json({ error: 'Анги буруу байна' });
  try {
    const [found] = await pool.query('SELECT role FROM users WHERE id = ?', [req.params.id]);
    if (found.length === 0) return res.status(404).json({ error: 'Олдсонгүй' });
    if (found[0].role !== 'student') return res.status(400).json({ error: 'Зөвхөн оюутанд анги оноож болно' });
    await pool.query('UPDATE users SET class_id = ? WHERE id = ?', [classId, req.params.id]);
    res.json({ message: 'Хадгалагдлаа' });
  } catch (err) {
    if (err.errno === 1452) return res.status(400).json({ error: 'Анги олдсонгүй' });
    console.error(err);
    res.status(500).json({ error: 'Серверийн алдаа' });
  }
});

module.exports = router;