// Илгээлтийн CRUD route-ууд (файл, сэтгэгдэлтэй, хугацаа шалгадаг)

const express = require('express');
const pool = require('../db');
const { authenticate, requireRole } = require('../middleware/auth');
const { upload, removeFile } = require('../middleware/upload');
const {
  teachesSubmission,
  enrolledInCourse,
  canReadSubmission,
  MY_COURSE_IDS_SQL
} = require('../permissions');

const router = express.Router();

// Эрэмбэлэхэд зөвшөөрөгдсөн баганууд (whitelist)
const SORTS = {
  id: 's.id',
  submitted_at: 's.submitted_at',
  score: 's.score'
};

// Илгээлтийн мэдээлэл авах SQL
const SELECT_SQL = `
  SELECT
    s.id,
    s.assignment_id,
    a.title AS assignment,
    a.week,
    a.max_score,
    DATE_FORMAT(a.due_date, '%Y-%m-%d') AS due_date,
    (a.due_date < CURDATE()) AS closed,
    a.course_id,
    c.name AS course,
    s.student_id,
    u.username AS student,
    s.content,
    s.file_path,
    DATE_FORMAT(s.submitted_at, '%Y-%m-%d %H:%i:%s') AS submitted_at,
    s.score
  FROM submissions s
  JOIN assignments a ON a.id = s.assignment_id
  JOIN courses c ON c.id = a.course_id
  JOIN users u ON u.id = s.student_id
`;

// Мэдээллийн сангийн алдааг HTTP хариу болгоно
function handleError(res, err) {
  if (err.errno === 1062) {
    return res.status(409).json({
      error: 'Та энэ даалгаварт аль хэдийн илгээсэн байна'
    });
  }

  if (err.errno === 1452) {
    return res.status(400).json({
      error: 'Даалгавар олдсонгүй'
    });
  }

  if (err.errno === 1451) {
    return res.status(409).json({
      error: 'Энэ илгээлтэд сэтгэгдэл холбогдсон тул устгаж болохгүй'
    });
  }

  console.error(err);

  res.status(500).json({
    error: 'Серверийн алдаа'
  });
}

// Алдаа буцаахдаа дөнгөж орсон файлыг устгана
function fail(req, res, status, message) {
  if (req.file) removeFile(req.file.filename);

  return res.status(status).json({
    error: message
  });
}

// Хүсэлтээс сэтгэгдлийн текстийг авна
function readContent(req) {
  return typeof (req.body || {}).content === 'string'
    ? req.body.content.trim()
    : '';
}

// GET /api/submissions
// (?assignment=, ?student=, ?q= хайлт, ?sort= эрэмбэ)
// Оюутан өөрийнхөө, багш өөрийн хичээлийнхийг, admin бүгдийг харна
router.get('/', authenticate, async (req, res) => {
  try {
    const where = [];
    const params = [];

    if (req.user.role === 'student') {
      where.push('s.student_id = ?');
      params.push(req.user.id);
    } else {
      if (req.user.role === 'teacher') {
        where.push('a.course_id IN ' + MY_COURSE_IDS_SQL);
        params.push(req.user.id);
      }
      if (req.query.student) {
        where.push('s.student_id = ?');
        params.push(req.query.student);
      }
    }

    if (req.query.assignment) {
      where.push('s.assignment_id = ?');
      params.push(req.query.assignment);
    }

    if (req.query.q) {
      where.push('s.content LIKE ?');
      params.push('%' + req.query.q + '%');
    }

    const orderBy = Object.hasOwn(SORTS, req.query.sort)
      ? SORTS[req.query.sort]
      : 's.id';

    const sql =
      SELECT_SQL +
      (where.length ? ' WHERE ' + where.join(' AND ') : '') +
      ' ORDER BY ' + orderBy;

    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (err) {
    handleError(res, err);
  }
});

// GET /api/submissions/:id
// Нэг илгээлтийн мэдээлэл
router.get('/:id', authenticate, async (req, res) => {
  try {
    if (!(await canReadSubmission(req.params.id, req.user))) {
      return res.status(404).json({ error: 'Олдсонгүй' });
    }

    const [rows] = await pool.query(
      SELECT_SQL + ' WHERE s.id = ?',
      [req.params.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Олдсонгүй' });
    }

    res.json(rows[0]);
  } catch (err) {
    handleError(res, err);
  }
});

// POST /api/submissions
// Оюутан файл болон/эсвэл сэтгэгдэл илгээнэ
// student_id нь token-оос авна
router.post(
  '/',
  authenticate,
  requireRole('student'),
  upload('file'),
  async (req, res) => {
    const assignmentId = Number((req.body || {}).assignment_id);
    const content = readContent(req);
    const file = req.file ? req.file.filename : null;

    if (!Number.isInteger(assignmentId) || assignmentId < 1) {
      return fail(req, res, 400, 'assignment_id бүхэл тоо байх ёстой');
    }

    if (content.length > 5000) {
      return fail(req, res, 400, 'Сэтгэгдэл 5000 тэмдэгтээс бага байх ёстой');
    }

    if (!content && !file) {
      return fail(req, res, 400, 'Файл оруулах эсвэл сэтгэгдэл бичнэ үү');
    }

    try {
      // Даалгавар байгаа эсэх, оюутны анги тохирох эсэх, хугацаа өнгөрсөн эсэхийг шалгана
      const [asg] = await pool.query(
        'SELECT course_id, (due_date < CURDATE()) AS closed FROM assignments WHERE id = ?',
        [assignmentId]
      );

      if (asg.length === 0) {
        return fail(req, res, 400, 'Даалгавар олдсонгүй');
      }

      if (!(await enrolledInCourse(asg[0].course_id, req.user.id))) {
        return fail(req, res, 403, 'Энэ хичээл таны ангид хамаарахгүй байна');
      }

      if (asg[0].closed) {
        return fail(req, res, 400, 'Дуусах хугацаа өнгөрсөн тул илгээх боломжгүй');
      }

      const [result] = await pool.query(
        `INSERT INTO submissions
         (assignment_id, student_id, content, file_path)
         VALUES (?, ?, ?, ?)`,
        [assignmentId, req.user.id, content || null, file]
      );

      const [rows] = await pool.query(
        SELECT_SQL + ' WHERE s.id = ?',
        [result.insertId]
      );

      res.status(201).json(rows[0]);
    } catch (err) {
      if (req.file) removeFile(req.file.filename);
      handleError(res, err);
    }
  }
);

// PUT /api/submissions/:id
// Оюутан зөвхөн өөрийн илгээлтийн сэтгэгдэл, файлыг засна
router.put(
  '/:id',
  authenticate,
  requireRole('student'),
  upload('file'),
  async (req, res) => {
    const content = readContent(req);

    if (content.length > 5000) {
      return fail(req, res, 400, 'Сэтгэгдэл 5000 тэмдэгтээс бага байх ёстой');
    }

    try {
      const [found] = await pool.query(
        `SELECT
           s.student_id,
           s.file_path,
           (a.due_date < CURDATE()) AS closed
         FROM submissions s
         JOIN assignments a ON a.id = s.assignment_id
         WHERE s.id = ?`,
        [req.params.id]
      );

      if (found.length === 0) {
        return fail(req, res, 404, 'Олдсонгүй');
      }

      if (found[0].student_id !== req.user.id) {
        return fail(req, res, 403, 'Та зөвхөн өөрийн илгээлтийг засаж болно');
      }

      if (found[0].closed) {
        return fail(req, res, 400, 'Дуусах хугацаа өнгөрсөн тул засах боломжгүй');
      }

      const file = req.file ? req.file.filename : found[0].file_path;

      if (!content && !file) {
        return fail(req, res, 400, 'Файл оруулах эсвэл сэтгэгдэл бичнэ үү');
      }

      await pool.query(
        `UPDATE submissions
         SET content = ?, file_path = ?
         WHERE id = ?`,
        [content || null, file, req.params.id]
      );

      if (req.file) {
        removeFile(found[0].file_path);
      }

      const [rows] = await pool.query(
        SELECT_SQL + ' WHERE s.id = ?',
        [req.params.id]
      );

      res.json(rows[0]);
    } catch (err) {
      if (req.file) removeFile(req.file.filename);
      handleError(res, err);
    }
  }
);

// PUT /api/submissions/:id/score
// Багш өөрийн хичээлийн илгээлтэд оноо өгнө
// Даалгаврын хугацаа дууссаны дараа л оноо өгнө
// Нийт авах онооноос хэтрэхгүй
router.put(
  '/:id/score',
  authenticate,
  requireRole('teacher'),
  async (req, res) => {
    const raw = (req.body || {}).score;

    const score =
      raw === undefined || raw === null || raw === ''
        ? NaN
        : Number(raw);

    if (!Number.isInteger(score) || score < 0) {
      return res.status(400).json({
        error: 'Оноо 0 ба түүнээс их бүхэл тоо байх ёстой'
      });
    }

    try {
      const [found] = await pool.query(
        `SELECT
           a.max_score,
           (a.due_date < CURDATE()) AS closed
         FROM submissions s
         JOIN assignments a ON a.id = s.assignment_id
         WHERE s.id = ?`,
        [req.params.id]
      );

      if (found.length === 0) {
        return res.status(404).json({ error: 'Олдсонгүй' });
      }

      if (!(await teachesSubmission(req.params.id, req.user.id))) {
        return res.status(403).json({
          error: 'Та зөвхөн өөрийн хичээлийн илгээлтэд оноо өгч болно'
        });
      }

      if (!found[0].closed) {
        return res.status(400).json({
          error: 'Даалгаврын хугацаа дуусаагүй байна. Оноог хугацаа дууссаны дараа өгнө'
        });
      }

      if (score > found[0].max_score) {
        return res.status(400).json({
          error: 'Оноо ' + found[0].max_score + '-аас ихгүй байх ёстой'
        });
      }

      await pool.query(
        'UPDATE submissions SET score = ? WHERE id = ?',
        [score, req.params.id]
      );

      const [rows] = await pool.query(
        SELECT_SQL + ' WHERE s.id = ?',
        [req.params.id]
      );

      res.json(rows[0]);
    } catch (err) {
      handleError(res, err);
    }
  }
);

// DELETE /api/submissions/:id
// Илгээсэн оюутан эсвэл admin устгана
router.delete(
  '/:id',
  authenticate,
  requireRole('student', 'admin'),
  async (req, res) => {
    try {
      const [found] = await pool.query(
        `SELECT
           s.student_id,
           s.file_path,
           (a.due_date < CURDATE()) AS closed
         FROM submissions s
         JOIN assignments a ON a.id = s.assignment_id
         WHERE s.id = ?`,
        [req.params.id]
      );

      if (found.length === 0) {
        return res.status(404).json({ error: 'Олдсонгүй' });
      }

      if (req.user.role !== 'admin' && found[0].student_id !== req.user.id) {
        return res.status(403).json({
          error: 'Та зөвхөн өөрийн илгээлтийг устгаж болно'
        });
      }

      if (req.user.role !== 'admin' && found[0].closed) {
        return res.status(400).json({
          error: 'Дуусах хугацаа өнгөрсөн тул устгах боломжгүй'
        });
      }

      await pool.query(
        'DELETE FROM submissions WHERE id = ?',
        [req.params.id]
      );

      removeFile(found[0].file_path);

      res.json({ message: 'Устгагдлаа' });
    } catch (err) {
      handleError(res, err);
    }
  }
);

module.exports = router;