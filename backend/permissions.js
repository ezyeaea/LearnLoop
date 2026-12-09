// Багш хичээл, даалгавар, илгээлтийг заадаг эсэхийг мэдээллийн сангаас шалгана
const pool = require('./db');

// Тухайн багш (users.id) уг хичээлийг заадаг уу
async function teachesCourse(courseId, userId) {
  const [rows] = await pool.query(
    `SELECT c.id FROM courses c
     JOIN teachers t ON t.id = c.teacher_id
     WHERE c.id = ? AND t.user_id = ?`,
    [courseId, userId]
  );
  return rows.length > 0;
}

// Тухайн багш уг даалгаврын хичээлийг заадаг уу
async function teachesAssignment(assignmentId, userId) {
  const [rows] = await pool.query(
    `SELECT a.id FROM assignments a
     JOIN courses c ON c.id = a.course_id
     JOIN teachers t ON t.id = c.teacher_id
     WHERE a.id = ? AND t.user_id = ?`,
    [assignmentId, userId]
  );
  return rows.length > 0;
}

// Тухайн багш уг илгээлтийн хичээлийг заадаг уу
async function teachesSubmission(submissionId, userId) {
  const [rows] = await pool.query(
    `SELECT s.id FROM submissions s
     JOIN assignments a ON a.id = s.assignment_id
     JOIN courses c ON c.id = a.course_id
     JOIN teachers t ON t.id = c.teacher_id
     WHERE s.id = ? AND t.user_id = ?`,
    [submissionId, userId]
  );
  return rows.length > 0;
}

// Оюутан (users.id) уг хичээлийн ангид харьяалагддаг уу
async function enrolledInCourse(courseId, userId) {
  const [rows] = await pool.query(
    `SELECT 1 FROM course_classes cc
     JOIN users u ON u.class_id = cc.class_id
     WHERE cc.course_id = ? AND u.id = ?`,
    [courseId, userId]
  );
  return rows.length > 0;
}

// Хэрэглэгч уг даалгаврыг харах эрхтэй юу
async function canReadAssignment(assignmentId, user) {
  if (user.role === 'admin') return true;
  if (user.role === 'teacher') return teachesAssignment(assignmentId, user.id);
  const [rows] = await pool.query('SELECT course_id FROM assignments WHERE id = ?', [assignmentId]);
  return rows.length > 0 && enrolledInCourse(rows[0].course_id, user.id);
}

// Хэрэглэгч уг илгээлтийг харах эрхтэй юу (өөрийн илгээлт, өөрийн хичээлийнх, admin)
async function canReadSubmission(submissionId, user) {
  if (user.role === 'admin') return true;
  if (user.role === 'teacher') return teachesSubmission(submissionId, user.id);
  const [rows] = await pool.query(
    'SELECT 1 FROM submissions WHERE id = ? AND student_id = ?',
    [submissionId, user.id]
  );
  return rows.length > 0;
}

// Багшийн заадаг хичээлүүдийн id-г буцаах SQL хэсэг (параметр: users.id)
const MY_COURSE_IDS_SQL =
  '(SELECT c.id FROM courses c JOIN teachers t ON t.id = c.teacher_id WHERE t.user_id = ?)';

module.exports = {
  teachesCourse,
  teachesAssignment,
  teachesSubmission,
  enrolledInCourse,
  canReadAssignment,
  canReadSubmission,
  MY_COURSE_IDS_SQL
};