
const listEl = document.getElementById('list');
const statusEl = document.getElementById('status');
const noticeEl = document.getElementById('notice');
const searchEl = document.getElementById('search');
const courseFilterEl = document.getElementById('courseFilter');
const sortEl = document.getElementById('sort');

const panel = document.getElementById('addPanel');
const form = document.getElementById('assignmentForm');
const idEl = document.getElementById('assignmentId');
const formCourseEl = document.getElementById('formCourse');
const titleEl = document.getElementById('title');
const descEl = document.getElementById('description');
const dueEl = document.getElementById('dueDate');
const formTitleEl = document.getElementById('formTitle');
const submitBtn = document.getElementById('submitBtn');
const cancelBtn = document.getElementById('cancelBtn');
const formErrorEl = document.getElementById('formError');

let courses = [];     
let myTeacherId = null;  

async function api(url, options = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = Auth.getToken();
  if (token) headers.Authorization = 'Bearer ' + token;
  const res = await fetch(url, { ...options, headers });
  let data = null;
  try { data = await res.json(); } catch (e) { /* хариу JSON биш байж болно */ }
  if (res.status === 401 && token) Auth.logout();
  if (!res.ok) throw new Error((data && data.error) || 'Серверийн алдаа (' + res.status + ')');
  return data;
}
function setStatus(text, isError = false) {
  statusEl.textContent = text;
  statusEl.className = isError ? 'error' : '';
}

let noticeTimer;
function notify(text, isError = false) {
  noticeEl.textContent = text;
  noticeEl.className = isError ? 'error' : '';
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { noticeEl.textContent = ''; }, 4000);
}

function canManage(courseId) {
  if (Auth.hasRole('admin')) return true;
  if (!Auth.hasRole('teacher')) return false;
  const c = courses.find((x) => x.id === Number(courseId));
  return Boolean(c && c.teacher_id === myTeacherId);
}

async function loadLookups() {
  try {
    if (Auth.hasRole('teacher')) {
      const me = Auth.getUser();
      const teachers = await api('/api/teachers');
      const mine = teachers.find((t) => t.user_id === me.id);
      myTeacherId = mine ? mine.id : null;
    }
    courses = await api('/api/courses');
    for (const c of courses) {
      const opt = document.createElement('option');
      opt.value = c.id;
      opt.textContent = c.name;
      courseFilterEl.append(opt);
      if (canManage(c.id)) {
        const opt2 = document.createElement('option');
        opt2.value = c.id;
        opt2.textContent = c.name;
        formCourseEl.append(opt2);
      }
    }
  } catch (err) { notify('Хичээлийн жагсаалт ачаалж чадсангүй', true); }
}

function fetchAssignments() {
  const params = new URLSearchParams();
  if (searchEl.value.trim()) params.set('q', searchEl.value.trim());
  if (courseFilterEl.value) params.set('course', courseFilterEl.value);
  params.set('sort', sortEl.value);
  return api('/api/assignments?' + params);
}
function today() { return new Date().toLocaleDateString('en-CA'); }

function render(items) {
  listEl.replaceChildren();
  for (const a of items) {
    const card = document.createElement('div');
    card.className = 'card';

    const title = document.createElement('h3');
    title.textContent = a.title;
    const course = document.createElement('p');
    course.textContent = 'Хичээл: ' + a.course;
    const due = document.createElement('p');
    const late = a.due_date < today();
    due.textContent = 'Дуусах огноо: ' + a.due_date + (late ? ' (хугацаа дууссан)' : '');
    if (late) due.className = 'overdue';
    card.append(title, course, due);
    const link = document.createElement('a');
    link.href = 'submissions.html?assignment=' + a.id;
    link.textContent = Auth.hasRole('student') ? 'Илгээх →' : 'Илгээлтүүд →';
    link.className = 'link';
    card.append(link);
    if (a.description) {
      const desc = document.createElement('p');
      desc.className = 'meta';
      desc.textContent = a.description;
      card.append(desc);
    }

    if (canManage(a.course_id)) {
      const row = document.createElement('div');
      row.className = 'row';
      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.textContent = 'Засах';
      editBtn.addEventListener('click', () => startEdit(a));
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'danger';
      delBtn.textContent = 'Устгах';
      delBtn.addEventListener('click', () => removeAssignment(a, card));
      row.append(editBtn, delBtn);
      card.append(row);
    }
    listEl.append(card);
  }
}

async function load() {
  setStatus('Ачаалж байна...');
  listEl.replaceChildren();
  try {
    const items = await fetchAssignments();
    render(items);
    setStatus(items.length === 0 ? 'Мэдээлэл олдсонгүй' : '');
  } catch (err) {
    setStatus('Мэдээлэл ачаалж чадсангүй. Серверээ шалгаад дахин оролдоно уу. (' + err.message + ')', true);
  }
}

async function removeAssignment(a, card) {
  if (!confirm('"' + a.title + '" даалгаврыг устгах уу?')) return;
  try {
    await api('/api/assignments/' + a.id, { method: 'DELETE' });
    card.remove();
    notify('Устгагдлаа');
    if (listEl.children.length === 0) setStatus('Мэдээлэл олдсонгүй');
  } catch (err) { notify(err.message, true); }
}

function startEdit(a) {
  idEl.value = a.id;
  formCourseEl.value = a.course_id;
  titleEl.value = a.title;
  descEl.value = a.description || '';
  dueEl.value = a.due_date;
  formTitleEl.textContent = 'Даалгавар засах';
  submitBtn.textContent = 'Хадгалах';
  cancelBtn.hidden = false;
  clearErrors();
  form.scrollIntoView({ behavior: 'smooth' });
}

function resetForm() {
  form.reset();
  idEl.value = '';
  formTitleEl.textContent = 'Даалгавар нэмэх';
  submitBtn.textContent = 'Нэмэх';
  cancelBtn.hidden = true;
  clearErrors();
}

function clearErrors() {
  for (const id of ['courseError', 'titleError', 'descError', 'dueError', 'formError']) {
    document.getElementById(id).textContent = '';
  }
  for (const el of [formCourseEl, titleEl, descEl, dueEl]) el.classList.remove('invalid');
}

function fieldError(inputEl, errorId, text) {
  document.getElementById(errorId).textContent = text;
  inputEl.classList.add('invalid');
}

function validateForm() {
  let ok = true;
  const title = titleEl.value.trim();
  const description = descEl.value.trim();
  if (!formCourseEl.value) { fieldError(formCourseEl, 'courseError', 'Хичээл сонгоно уу'); ok = false; }
  if (!title) { fieldError(titleEl, 'titleError', 'Гарчиг заавал бичнэ'); ok = false; }
  else if (title.length > 200) { fieldError(titleEl, 'titleError', 'Гарчиг 200 тэмдэгтээс бага байх ёстой'); ok = false; }
  if (description.length > 2000) { fieldError(descEl, 'descError', 'Тайлбар 2000 тэмдэгтээс бага байх ёстой'); ok = false; }
  if (!dueEl.value) { fieldError(dueEl, 'dueError', 'Дуусах огноог сонгоно уу'); ok = false; }
  return ok ? { course_id: Number(formCourseEl.value), title, description, due_date: dueEl.value } : null;
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearErrors();
  const values = validateForm();
  if (!values) return;
  const editing = Boolean(idEl.value);
  try {
    await api(editing ? '/api/assignments/' + idEl.value : '/api/assignments', {
      method: editing ? 'PUT' : 'POST',
      body: JSON.stringify(values)
    });
    notify(editing ? 'Хадгалагдлаа' : 'Даалгавар нэмэгдлээ');
    resetForm();
    await load();
  } catch (err) { formErrorEl.textContent = err.message; }
});

cancelBtn.addEventListener('click', resetForm);

let timer;
searchEl.addEventListener('input', () => {
  clearTimeout(timer);
  timer = setTimeout(load, 300);
});
courseFilterEl.addEventListener('change', load);
sortEl.addEventListener('change', load);

(async function init() {
  await loadLookups();
  panel.hidden = !Auth.hasRole('teacher', 'admin');
  load();
})();