// Бүртгэл ба нэвтрэлтийн route-ууд
const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../db');
const router = express.Router();

// Хэрэглэгч олдоогүй үед ч bcrypt.compare ажиллуулж хариуны хугацааг ижил байлгана
const DUMMY_HASH = bcrypt.hashSync('dummy-password', 10);
// Нэр буруу ч, нууц үг буруу ч нэг ижил мессеж өгнө
const LOGIN_ERROR = 'Нэвтрэх нэр эсвэл нууц үг буруу';

// POST /api/register  шинэ оюутан бүртгэнэ
router.post('/register', async (req, res) => {
  const body = req.body || {};
  const username = typeof body.username === 'string' ? body.username.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  if (!/^[A-Za-z0-9_]{3,50}$/.test(username)) {
    return res.status(400).json({ error: 'Нэр 3-50 тэмдэгттэй, зөвхөн латин үсэг, тоо, _ байна' });
  }
  if (password.length < 8 || Buffer.byteLength(password) > 72) {
    return res.status(400).json({ error: 'Нууц үг 8 ба түүнээс олон тэмдэгттэй байх ёстой' });
  }
  try {
    const hash = await bcrypt.hash(password, 10);
    // Үүрэг үргэлж student. role-ийг хүсэлтээс хэзээ ч авахгүй
    await pool.query('INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)', [username, hash, 'student']);
    res.status(201).json({ message: 'Бүртгэгдлээ' });
  } catch (err) {
    if (err.errno === 1062) return res.status(409).json({ error: 'Энэ нэр бүртгэлтэй байна' });
    console.error(err);
    res.status(500).json({ error: 'Серверийн алдаа' });
  }
});

// POST /api/login  нууц үгийг шалгаж, зөв бол JWT token буцаана
router.post('/login', async (req, res) => {
  const body = req.body || {};
  const username = typeof body.username === 'string' ? body.username.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  if (!username || !password) return res.status(400).json({ error: 'Нэр ба нууц үгээ бичнэ үү' });
  try {
    const [rows] = await pool.query('SELECT id, username, password_hash, role FROM users WHERE username = ?', [username]);
    const ok = await bcrypt.compare(password, rows.length ? rows[0].password_hash : DUMMY_HASH);
    if (rows.length === 0 || !ok) return res.status(401).json({ error: LOGIN_ERROR });
    const user = { id: rows[0].id, username: rows[0].username, role: rows[0].role };
    const token = jwt.sign(user, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES || '2h' });
    res.json({ token, user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Серверийн алдаа' });
  }
});

module.exports = router;