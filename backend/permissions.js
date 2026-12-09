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

module.exports = { teachesCourse, teachesAssignment, teachesSubmission };