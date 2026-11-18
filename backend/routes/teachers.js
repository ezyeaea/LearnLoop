// Багшийн жагсаалтын route
const express = require('express');
const pool = require('../db');
const router = express.Router();

// GET /api/teachers  бүх багш
router.get('/', async (req, res) => {
  try {
        const [rows] = await pool.query('SELECT id, user_id, name, department FROM teachers ORDER BY id');
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Серверийн алдаа' });
  }
});

module.exports = router;