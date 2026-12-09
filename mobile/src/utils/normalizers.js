export function normalizeCourse(c = {}) {
  return {
    id: c.id,
    name: c.name || c.title || c.course_name || `Хичээл #${c.id}`,
    teacher: c.teacher || c.teacher_name || '',
    credit: c.credit ?? c.credits ?? 0,
    classes: c.classes || c.class_name || '',
  };
}

export function normalizeLesson(l = {}) {
  return {
    id: l.id,
    course_id: l.course_id ?? l.courseId ?? null,
    week: Number(l.week ?? l.week_number ?? 1),
    title: l.title || l.name || `Сэдэв #${l.id}`,
    content: l.content || l.description || l.body || '',
  };
}

export function normalizeAssignment(a = {}) {
  return {
    id: a.id,
    course_id: a.course_id ?? a.courseId ?? null,
    course: a.course || a.course_name || '',
    week: Number(a.week ?? a.week_number ?? 1),
    title: a.title || a.name || `Даалгавар #${a.id}`,
    description: a.description || a.content || a.body || '',
    due_date: a.due_date || a.deadline || '',
    start_date: a.start_date || '',
    submitted: Number(a.submitted ?? a.submission_count ?? 0),
    ungraded: Number(a.ungraded ?? a.ungraded_count ?? 0),
  };
}

export function normalizeSubmission(s = {}) {
  return {
    id: s.id,
    assignment_id: s.assignment_id ?? s.assignmentId ?? null,
    assignment_title: s.assignment_title || s.title || '',
    student_id: s.student_id ?? s.studentId ?? s.user_id ?? null,
    student_name: s.student_name || s.username || '',
    content: s.content || s.answer || s.submission_text || s.body || '',
    score: s.score ?? null,
  };
}

export function normalizeComment(c = {}) {
  return {
    id: c.id,
    submission_id: c.submission_id ?? c.submissionId ?? null,
    content: c.content || c.comment || c.text || c.body || '',
  };
}

export function normalizeQuestion(q = {}) {
  return {
    id: q.id,
    title: q.title || `Асуулт #${q.id}`,
    content: q.content || q.question || q.body || '',
    answer: q.answer || q.reply || '',
  };
}