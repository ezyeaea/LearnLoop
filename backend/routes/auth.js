// Бүртгэл ба нэвтрэлтийн route-ууд
const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../db');
const router = express.Router();

// Хэрэглэгч олдоогүй үед ч bcrypt.compare ажиллуулж хариуны хугацааг ижил байлгана
const DUMMY_HASH = bcrypt.hashSync('dummy-password', 10);
// Нэр буруу ч, нууц үг буруу ч нэг ижил мессеж өгнө
const LOGIN_ERROR = 'Нэвтрэх нэр/и-мэйл эсвэл нууц үг буруу';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Өөрөө бүртгүүлэхэд зөвхөн оюутан, багш болно. admin-ыг хэзээ ч бүртгэхгүй
const SELF_ROLES = ['student', 'teacher'];

// POST /api/register  шинэ оюутан эсвэл багш бүртгэнэ
router.post('/register', async (req, res) => {
  const body = req.body || {};
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const username = typeof body.username === 'string' ? body.username.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const role = typeof body.role === 'string' ? body.role : 'student';
  if (!SELF_ROLES.includes(role)) return res.status(400).json({ error: 'Үүрэг зөвхөн оюутан эсвэл багш байна' });
  if (!EMAIL_RE.test(email) || email.length > 100) return res.status(400).json({ error: 'И-мэйл хаяг буруу байна' });
  if (!/^[A-Za-z0-9_.-]{3,50}$/.test(username)) {
    return res.status(400).json({ error: 'Нэр 3-50 тэмдэгттэй, латин үсэг, тоо, _ . - байна' });
  }
  if (password.length < 8 || Buffer.byteLength(password) > 72) {
    return res.status(400).json({ error: 'Нууц үг 8 ба түүнээс олон тэмдэгттэй байх ёстой' });
  }
  try {
    const hash = await bcrypt.hash(password, 10);
    const conn = await pool.getConnection();
    try {
      // Хэрэглэгч ба (багш бол) багшийн мөрийг хамт үүсгэнэ, алдаа гарвал хоёуланг буцаана
      await conn.beginTransaction();
      const [result] = await conn.query(
        'INSERT INTO users (username, email, password_hash, role) VALUES (?, ?, ?, ?)',
        [username, email, hash, role]
      );
      if (role === 'teacher') {
        await conn.query(
          'INSERT INTO teachers (user_id, name, department) VALUES (?, ?, ?)',
          [result.insertId, username, 'Тодорхойгүй']
        );
      }
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
    res.status(201).json({ message: 'Бүртгэгдлээ' });
  } catch (err) {
    if (err.errno === 1062) {
      const dupEmail = /for key '(?:users\.)?email'/.test(err.sqlMessage || err.message);
      return res.status(409).json({ error: dupEmail ? 'Энэ и-мэйл бүртгэлтэй байна' : 'Энэ нэр бүртгэлтэй байна' });
    }
    console.error(err);
    res.status(500).json({ error: 'Серверийн алдаа' });
  }
});

// POST /api/login  нэр эсвэл и-мэйл ба нууц үгийг шалгаж, зөв бол JWT token буцаана
router.post('/login', async (req, res) => {
  const body = req.body || {};
  const id = typeof body.username === 'string' ? body.username.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const wantedRole = typeof body.role === 'string' ? body.role : '';
  if (!id || !password) return res.status(400).json({ error: 'Нэр (эсвэл и-мэйл) ба нууц үгээ бичнэ үү' });
  try {
    const [rows] = await pool.query(
      'SELECT id, username, password_hash, role FROM users WHERE username = ? OR email = ?',
      [id, id.toLowerCase()]
    );
    const ok = await bcrypt.compare(password, rows.length ? rows[0].password_hash : DUMMY_HASH);
    if (rows.length === 0 || !ok) return res.status(401).json({ error: LOGIN_ERROR });
    // Нууц үг зөв ч сонгосон үүрэг бүртгэлтэй таарахгүй бол нэвтрүүлэхгүй
    if (wantedRole && wantedRole !== rows[0].role) {
      return res.status(403).json({ error: 'Сонгосон үүрэг таны бүртгэлтэй таарахгүй байна. Үүргээ зөв сонгоно уу' });
    }
    const user = { id: rows[0].id, username: rows[0].username, role: rows[0].role };
    const token = jwt.sign(user, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES || '2h' });
    res.json({ token, user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Серверийн алдаа' });
  }
});

module.exports = router;