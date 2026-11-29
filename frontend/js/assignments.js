// Даалгаврын хуудас: жагсаалт, хайлт, шүүлтүүр, нэмэх, засах, устгах (файлтай)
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
const weekEl = document.getElementById('week');
const titleEl = document.getElementById('title');
const descEl = document.getElementById('description');
const startEl = document.getElementById('startDate');
const dueEl = document.getElementById('dueDate');
const maxEl = document.getElementById('maxScore');
const fileEl = document.getElementById('file');
const formTitleEl = document.getElementById('formTitle');
const submitBtn = document.getElementById('submitBtn');
const cancelBtn = document.getElementById('cancelBtn');
const formErrorEl = document.getElementById('formError');

const INPUTS = {
  courseError: formCourseEl, weekError: weekEl, titleError: titleEl, descError: descEl,
  startError: startEl, dueError: dueEl, maxError: maxEl, fileError: fileEl
};
const MAX_FILE = 5 * 1024 * 1024;

let courses = [];
let myTeacherId = null;

// API руу хүсэлт илгээж JSON авна. FormData бол Content-Type-ийг хөтөч тохируулна
async function api(url, options = {}) {
  const headers = {};
  if (!(options.body instanceof FormData)) headers['Content-Type'] = 'application/json';
  const token = Auth.getToken();
  if (token) headers.Authorization = 'Bearer ' + token;
  const res = await fetch(url, { ...options, headers });
  let data = null;
  try { data = await res.json(); } catch (e) { /* хариу JSON биш байж болно */ }
  if (res.status === 401 && token) Auth.logout();
  if (!res.ok) throw new Error((data && data.error) || 'Серверийн алдаа (' + res.status + ')');
  return data;
}

// Жагсаалтын төлвийг харуулна
function setStatus(text, isError = false) {
  statusEl.textContent = text;
  statusEl.className = isError ? 'error' : '';
}

// Үйлдлийн амжилт, алдааны мэдэгдлийг 4 секунд харуулна
let noticeTimer;
function notify(text, isError = false) {
  noticeEl.textContent = text;
  noticeEl.className = isError ? 'error' : '';
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { noticeEl.textContent = ''; }, 4000);
}

// Энэ хичээлийн даалгаврыг удирдах эрхтэй эсэх (admin бүгдийг, багш өөрийнхийг)
function canManage(courseId) {
  if (Auth.hasRole('admin')) return true;
  if (!Auth.hasRole('teacher')) return false;
  const c = courses.find((x) => x.id === Number(courseId));
  return Boolean(c && c.teacher_id === myTeacherId);
}

// Хичээл, багшийн мэдээллийг ачаалж, сонголтуудыг бөглөнө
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

// Хайлт, шүүлтүүр, эрэмбийн утгаар даалгавруудыг авна
function fetchAssignments() {
  const params = new URLSearchParams();
  if (searchEl.value.trim()) params.set('q', searchEl.value.trim());
  if (courseFilterEl.value) params.set('course', courseFilterEl.value);
  params.set('sort', sortEl.value);
  return api('/api/assignments?' + params);
}

// Өнөөдрийн огноо YYYY-MM-DD (хугацаа дууссан эсэхийг шалгахад)
function today() { return new Date().toLocaleDateString('en-CA'); }

// Даалгавар бүрийг карт болгон зурна
function render(items) {
  listEl.replaceChildren();
  for (const a of items) {
    const card = document.createElement('div');
    card.className = 'card';

    const title = document.createElement('h3');
    const titleLink = document.createElement('a');
    titleLink.href = 'lesson.html?id=' + a.id;
    titleLink.textContent = a.title;
    titleLink.className = 'card-link';
    title.append(titleLink);

    const course = document.createElement('p');
    course.textContent = a.course + ' · ' + a.week + '-р долоо хоног';
    const due = document.createElement('p');
    const late = a.due_date < today();
    due.textContent = 'Дуусах хугацаа: ' + a.due_date + (late ? ' (хугацаа дууссан)' : '');
    if (late) due.className = 'overdue';
    const max = document.createElement('p');
    max.className = 'meta';
    max.textContent = 'Нийт авах оноо: ' + a.max_score;
    card.append(title, course, due, max);

    if (a.file_path) {
      const f = document.createElement('a');
      f.className = 'link';
      f.href = '/uploads/' + encodeURIComponent(a.file_path);
      f.textContent = 'Файл татах';
      card.append(f, document.createElement('br'));
    }
    const link = document.createElement('a');
    link.href = 'lesson.html?id=' + a.id;
    link.textContent = Auth.hasRole('student') ? 'Нээх, илгээх →' : 'Дэлгэрэнгүй →';
    link.className = 'link';
    card.append(link);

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

// Жагсаалтыг ачаалж, төлөвийг харуулна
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

// Устгах: confirm-оор лавлаж, амжилттай бол картыг DOM-оос арилгана
async function removeAssignment(a, card) {
  if (!confirm('"' + a.title + '" даалгаврыг устгах уу?')) return;
  try {
    await api('/api/assignments/' + a.id, { method: 'DELETE' });
    card.remove();
    notify('Устгагдлаа');
    if (listEl.children.length === 0) setStatus('Мэдээлэл олдсонгүй');
  } catch (err) { notify(err.message, true); }
}

// Засах: формыг одоогийн утгаар дүүргэнэ. Шинэ файл сонговол хуучныг солино
function startEdit(a) {
  idEl.value = a.id;
  formCourseEl.value = a.course_id;
  weekEl.value = a.week;
  titleEl.value = a.title;
  descEl.value = a.description || '';
  startEl.value = a.start_date || '';
  dueEl.value = a.due_date;
  maxEl.value = a.max_score;
  fileEl.value = '';
  formTitleEl.textContent = 'Даалгавар засах';
  submitBtn.textContent = 'Хадгалах';
  cancelBtn.hidden = false;
  clearErrors();
  form.scrollIntoView({ behavior: 'smooth' });
}

// Формыг анхны төлөвт буцаана
function resetForm() {
  form.reset();
  idEl.value = '';
  formTitleEl.textContent = 'Даалгавар нэмэх';
  submitBtn.textContent = 'Нэмэх';
  cancelBtn.hidden = true;
  clearErrors();
}

// Талбарын алдааг цэвэрлэнэ
function clearErrors() {
  for (const [errId, input] of Object.entries(INPUTS)) {
    document.getElementById(errId).textContent = '';
    input.classList.remove('invalid');
  }
  formErrorEl.textContent = '';
}

// Талбарын дэргэд алдаа харуулна
function fieldError(errId, text) {
  document.getElementById(errId).textContent = text;
  INPUTS[errId].classList.add('invalid');
}

// Client талын шалгалт. Алдаатай бол false буцаана
function validateForm() {
  let ok = true;
  const title = titleEl.value.trim();
  const week = Number(weekEl.value);
  const max = Number(maxEl.value);
  if (!formCourseEl.value) { fieldError('courseError', 'Хичээл сонгоно уу'); ok = false; }
  if (!Number.isInteger(week) || week < 1 || week > 16) { fieldError('weekError', 'Долоо хоног 1-16 хоорондын бүхэл тоо'); ok = false; }
  if (!title) { fieldError('titleError', 'Сэдвийн нэр заавал бичнэ'); ok = false; }
  else if (title.length > 200) { fieldError('titleError', 'Нэр 200 тэмдэгтээс бага байх ёстой'); ok = false; }
  if (descEl.value.trim().length > 2000) { fieldError('descError', 'Тайлбар 2000 тэмдэгтээс бага байх ёстой'); ok = false; }
  if (!dueEl.value) { fieldError('dueError', 'Дуусах хугацааг сонгоно уу'); ok = false; }
  if (startEl.value && dueEl.value && startEl.value > dueEl.value) { fieldError('startError', 'Эхлэх хугацаа дуусахаас хойно байж болохгүй'); ok = false; }
  if (!Number.isInteger(max) || max < 1 || max > 100) { fieldError('maxError', 'Авах оноо 1-100 хоорондын бүхэл тоо'); ok = false; }
  if (fileEl.files[0] && fileEl.files[0].size > MAX_FILE) { fieldError('fileError', 'Файл 5MB-аас бага байх ёстой'); ok = false; }
  return ok;
}

// Форм илгээх: шалгаад зөв бол POST (нэмэх) эсвэл PUT (засах) хийнэ
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearErrors();
  if (!validateForm()) return;
  const fd = new FormData();
  fd.append('course_id', formCourseEl.value);
  fd.append('week', weekEl.value);
  fd.append('title', titleEl.value.trim());
  fd.append('description', descEl.value.trim());
  fd.append('start_date', startEl.value);
  fd.append('due_date', dueEl.value);
  fd.append('max_score', maxEl.value);
  if (fileEl.files[0]) fd.append('file', fileEl.files[0]);
  const editing = Boolean(idEl.value);
  try {
    await api(editing ? '/api/assignments/' + idEl.value : '/api/assignments', {
      method: editing ? 'PUT' : 'POST',
      body: fd
    });
    notify(editing ? 'Хадгалагдлаа' : 'Даалгавар нэмэгдлээ');
    resetForm();
    await load();
  } catch (err) { formErrorEl.textContent = err.message; }
});

cancelBtn.addEventListener('click', resetForm);

// Хайлтыг бичиж дууссаны дараа 300мс хүлээгээд илгээнэ
let timer;
searchEl.addEventListener('input', () => {
  clearTimeout(timer);
  timer = setTimeout(load, 300);
});
courseFilterEl.addEventListener('change', load);
sortEl.addEventListener('change', load);

// Эхлүүлэх
(async function init() {
  if (!Auth.getToken()) {
    setStatus('Даалгавруудыг харахын тулд нэвтэрнэ үү.');
    return;
  }
  await loadLookups();
  panel.hidden = !Auth.hasRole('teacher', 'admin');
  load();
})();