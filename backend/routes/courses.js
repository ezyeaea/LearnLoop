// Хичээлийн route-ууд: жагсаалт, миний хичээл, admin хичээл нэмэх/засах/хуваарилах/устгах
const express = require('express');
const pool = require('../db');
const { authenticate, requireRole } = require('../middleware/auth');
const router = express.Router();

// Эрэмбэлэхэд зөвшөөрөгдсөн баганууд (whitelist)
const SORTS = { id: 'c.id', name: 'c.name', credit: 'c.credit' };

const SELECT_SQL = `SELECT c.id, c.name, c.credit, c.teacher_id, t.name AS teacher,
  (SELECT GROUP_CONCAT(cc.class_id ORDER BY cc.class_id) FROM course_classes cc WHERE cc.course_id = c.id) AS class_ids,
  (SELECT GROUP_CONCAT(cl.name ORDER BY cl.id SEPARATOR ', ') FROM course_classes cc
     JOIN classes cl ON cl.id = cc.class_id WHERE cc.course_id = c.id) AS classes
  FROM courses c JOIN teachers t ON t.id = c.teacher_id`;

// Хүлээн авсан өгөгдлийг шалгана
function validate(body) {
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const credit = Number(body.credit);
  const teacherId = Number(body.teacher_id);
  const classIds = Array.isArray(body.class_ids) ? [...new Set(body.class_ids.map(Number))] : [];
  if (!name || name.length > 150) return { error: 'Хичээлийн нэр заавал бөгөөд 150 тэмдэгтээс бага байх ёстой' };
  if (!Number.isInteger(credit) || credit < 1 || credit > 10) return { error: 'Кредит 1-10 хоорондын бүхэл тоо байх ёстой' };
  if (!Number.isInteger(teacherId) || teacherId < 1) return { error: 'Багш сонгоно уу' };
  if (classIds.some((x) => !Number.isInteger(x) || x < 1)) return { error: 'Анги буруу байна' };
  return { data: { name, credit, teacherId, classIds } };
}

// Мэдээллийн сангийн алдааг HTTP хариу болгоно
function handleError(res, err) {
  if (err.errno === 1452) return res.status(400).json({ error: 'Багш эсвэл анги олдсонгүй' });
  if (err.errno === 1451) return res.status(409).json({ error: 'Энэ хичээлд даалгавар эсвэл үнэлгээ холбогдсон тул устгаж болохгүй' });
  console.error(err);
  res.status(500).json({ error: 'Серверийн алдаа' });
}

// Хайлт, эрэмбэтэй жагсаалт. baseWhere нь нэмэлт нөхцөл
async function list(req, res, baseWhere, baseParams) {
  try {
    const where = [...baseWhere];
    const params = [...baseParams];
    if (req.query.q) { where.push('c.name LIKE ?'); params.push('%' + req.query.q + '%'); }
    if (req.query.teacher) { where.push('c.teacher_id = ?'); params.push(req.query.teacher); }
    const orderBy = Object.hasOwn(SORTS, req.query.sort) ? SORTS[req.query.sort] : 'c.id';
    const sql = SELECT_SQL + (where.length ? ' WHERE ' + where.join(' AND ') : '') + ' ORDER BY ' + orderBy;
    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (err) { handleError(res, err); }
}

// Хичээл нэмэх (id байхгүй) эсвэл засах (id-тай). Багш ба ангийг нэг дор хуваарилна
async function save(req, res, id) {
  const v = validate(req.body || {});
  if (v.error) return res.status(400).json({ error: v.error });
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    let courseId = id;
    if (id) {
      const [found] = await conn.query('SELECT id FROM courses WHERE id = ?', [id]);
      if (found.length === 0) { await conn.rollback(); return res.status(404).json({ error: 'Олдсонгүй' }); }
      await conn.query('UPDATE courses SET name = ?, credit = ?, teacher_id = ? WHERE id = ?',
        [v.data.name, v.data.credit, v.data.teacherId, id]);
    } else {
      const [r] = await conn.query('INSERT INTO courses (name, credit, teacher_id) VALUES (?, ?, ?)',
        [v.data.name, v.data.credit, v.data.teacherId]);
      courseId = r.insertId;
    }
    await conn.query('DELETE FROM course_classes WHERE course_id = ?', [courseId]);
    for (const classId of v.data.classIds) {
      await conn.query('INSERT INTO course_classes (course_id, class_id) VALUES (?, ?)', [courseId, classId]);
    }
    await conn.commit();
    const [rows] = await pool.query(SELECT_SQL + ' WHERE c.id = ?', [courseId]);
    res.status(id ? 200 : 201).json(rows[0]);
  } catch (err) {
    await conn.rollback();
    handleError(res, err);
  } finally {
    conn.release();
  }
}

// GET /api/courses  (?q= хайлт, ?teacher= шүүлтүүр, ?sort= эрэмбэ)
router.get('/', (req, res) => list(req, res, [], []));

// GET /api/courses/mine  оюутанд өөрийн ангийн, багшид өөрийн заадаг, admin-д бүх хичээл
router.get('/mine', authenticate, (req, res) => {
  const u = req.user;
  if (u.role === 'student') {
    return list(req, res,
      ['c.id IN (SELECT cc.course_id FROM course_classes cc JOIN users us ON us.class_id = cc.class_id WHERE us.id = ?)'],
      [u.id]);
  }
  if (u.role === 'teacher') return list(req, res, ['t.user_id = ?'], [u.id]);
  return list(req, res, [], []);
});

// GET /api/courses/:id  нэг хичээл
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await pool.query(SELECT_SQL + ' WHERE c.id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Олдсонгүй' });
    res.json(rows[0]);
  } catch (err) { handleError(res, err); }
});

// POST /api/courses  хичээл нэмнэ (зөвхөн admin)
router.post('/', authenticate, requireRole('admin'), (req, res) => save(req, res, null));

// PUT /api/courses/:id  хичээл засах, багш ба анги хуваарилах (зөвхөн admin)
router.put('/:id', authenticate, requireRole('admin'), (req, res) => save(req, res, Number(req.params.id)));

// DELETE /api/courses/:id  хичээл устгана (зөвхөн admin)
router.delete('/:id', authenticate, requireRole('admin'), async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM courses WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Олдсонгүй' });
    res.json({ message: 'Устгагдлаа' });
  } catch (err) { handleError(res, err); }
});

module.exports = router;