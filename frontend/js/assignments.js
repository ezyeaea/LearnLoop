// Даалгаврын хуудас: жагсаалт, хайлт, шүүлтүүр, багш нэмэх/засах/устгах (файлтай)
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
let mySubmitted = new Set();
let mySubs = new Map();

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

// Зөвхөн тухайн хичээлийг заадаг БАГШ даалгавар нэмэх/засах/устгах эрхтэй
function canManage(courseId) {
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
    courses = Auth.hasRole('student') || Auth.hasRole('teacher')
      ? await api('/api/courses/mine')
      : await api('/api/courses');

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
  } catch (err) {
    notify('Хичээлийн жагсаалт ачаалж чадсангүй', true);
  }
}

function fetchAssignments() {
  const params = new URLSearchParams();
  if (searchEl.value.trim()) params.set('q', searchEl.value.trim());
  if (courseFilterEl.value) params.set('course', courseFilterEl.value);
  params.set('sort', sortEl.value);
  return api('/api/assignments?' + params);
}

function today() { return new Date().toLocaleDateString('en-CA'); }

// Нэг мөр: "Нэр: утга" хэлбэрийн жижиг мэдээлэл
function fact(label, value, isLate = false) {
  const f = document.createElement('span');
  f.className = 'fact' + (isLate ? ' late' : '');
  const l = document.createElement('span');
  l.className = 'fact-label';
  l.textContent = label;
  const v = document.createElement('strong');
  v.textContent = value;
  f.append(l, v);
  return f;
}

function drawCards(items) {
  listEl.replaceChildren();
  const isStudent = Auth.hasRole('student');
  for (const a of items) {
    const card = document.createElement('div');
    card.className = 'card';
    const late = a.due_date < today();
    const sub = isStudent ? mySubs.get(a.id) : null;

    // Картын зүүн захын өнгө
    card.classList.add(isStudent
      ? (sub ? (sub.score !== null ? 'state-ok' : 'state-warn') : (late ? 'state-danger' : 'state-info'))
      : (late ? 'state-danger' : 'state-info'));

    // 1. Гарчиг, хичээл
    const title = document.createElement('h3');
    const titleLink = document.createElement('a');
    titleLink.href = 'lesson.html?id=' + a.id;
    titleLink.textContent = a.title;
    titleLink.className = 'card-link';
    title.append(titleLink);
    const course = document.createElement('p');
    course.className = 'meta';
    course.textContent = a.course + ' · ' + a.week + '-р долоо хоног';
    card.append(title, course);

    // 2. Төлөв: хугацаа ба (оюутанд) илгээсэн эсэх нэг мөрөнд
    const tags = [late ? ['Хугацаа дууссан', 'danger'] : ['Хугацаа дуусаагүй', 'info']];
    if (isStudent) {
      if (!sub) tags.push(['Илгээгээгүй', late ? 'danger' : 'warn']);
      else if (sub.score === null) tags.push(['Илгээсэн · оноо хүлээж байна', 'warn']);
      else tags.push(['Оноо авсан: ' + sub.score + ' / ' + a.max_score, 'ok']);
    }
    card.append(badgeRow(tags));

    // 3. Хугацаа, оноо: тусдаа мөрүүдэд
    const facts = document.createElement('div');
    facts.className = 'facts';
    facts.append(fact(late ? 'Хугацаа дууссан' : 'Дуусах хугацаа', a.due_date, late));
    facts.append(fact('Нийт авах оноо', a.max_score));
    if (a.start_date) facts.append(fact('Эхлэх хугацаа', a.start_date));
    card.append(facts);

    // 4. Тайлбар: тусдаа хайрцагт
    if (a.description) {
      const box = document.createElement('div');
      box.className = 'desc-box';
      const text = document.createElement('p');
      text.textContent = a.description;
      box.append(text);
      card.append(box);
    }

    // 5. Файл ба холбоосууд
    if (a.file_path) {
      const isPdf = /\.pdf$/i.test(a.file_path);
      card.append(fileLink(a.file_path, isPdf ? 'Даалгаврын PDF харах / татах' : 'Даалгаврын файл татах'));
    }
    if (isStudent) {
      const link = document.createElement('a');
      link.href = 'lesson.html?id=' + a.id;
      link.className = 'link';
      link.textContent = late
        ? 'Дэлгэрэнгүй харах →'
        : (mySubmitted.has(a.id) ? 'Илгээлт харах / засах →' : 'Нээх, илгээх →');
      card.append(link);
    } else {
      const subLink = document.createElement('a');
      subLink.href = 'submissions.html?assignment=' + a.id;
      subLink.textContent = 'Илгээлтүүд, оноо өгөх →';
      subLink.className = 'link';
      const qs = document.createElement('a');
      qs.href = 'questions.html?assignment=' + a.id;
      qs.textContent = 'Асуултууд →';
      qs.className = 'link';
      card.append(subLink, qs);
    }

    // 6. Багш: засах, устгах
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

// ===== Ангиллын табууд =====
let activeTab = 'all';
let lastItems = [];
let tabsEl = null;

// Таб бүр: [түлхүүр, нэр, шүүх нөхцөл]
function tabDefs() {
  if (Auth.hasRole('student')) {
    return [
      ['all', 'Бүгд', () => true],
      ['todo', 'Илгээгээгүй', (a) => !mySubs.has(a.id)],
      ['sent', 'Илгээсэн', (a) => mySubs.has(a.id)],
      ['scored', 'Оноо авсан', (a) => { const s = mySubs.get(a.id); return Boolean(s) && s.score !== null; }],
      ['late', 'Хугацаа дууссан', (a) => a.due_date < today()]
    ];
  }
  return [
    ['all', 'Бүгд', () => true],
    ['open', 'Хугацаа дуусаагүй', (a) => a.due_date >= today()],
    ['late', 'Хугацаа дууссан', (a) => a.due_date < today()]
  ];
}

// Табуудыг зурж, сонгосон ангиллын даалгавруудыг харуулна
function render(items) {
  lastItems = items;
  const defs = tabDefs();
  if (!defs.some((d) => d[0] === activeTab)) activeTab = 'all';

  if (!tabsEl) {
    tabsEl = document.createElement('div');
    tabsEl.className = 'filter-tabs';
    listEl.before(tabsEl);
  }
  tabsEl.replaceChildren();
  for (const [key, label, test] of defs) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'filter-tab' + (key === activeTab ? ' active' : '');
    const count = document.createElement('span');
    count.className = 'count';
    count.textContent = items.filter(test).length;
    b.append(label, count);
    b.addEventListener('click', () => { activeTab = key; render(lastItems); });
    tabsEl.append(b);
  }

  const shown = items.filter(defs.find((d) => d[0] === activeTab)[2]);
  drawCards(shown);
  if (shown.length === 0 && items.length > 0) {
    const empty = document.createElement('p');
    empty.className = 'meta empty-note';
    empty.textContent = 'Энэ ангилалд даалгавар алга';
    listEl.append(empty);
  }
}

async function load() {
  setStatus('Ачаалж байна...');
  listEl.replaceChildren();

  try {
    let items = await fetchAssignments();
    if (Auth.hasRole('student') || Auth.hasRole('teacher')) {
      const allowedCourseIds = new Set(courses.map((c) => c.id));
      items = items.filter((a) => allowedCourseIds.has(a.course_id));
    }

    if (Auth.hasRole('student')) {
      const subs = await api('/api/submissions?student=' + Auth.getUser().id);
      mySubmitted = new Set(subs.map((s) => s.assignment_id));
      mySubs = new Map(subs.map((s) => [s.assignment_id, s]));
    } else {
      mySubmitted = new Set();
      mySubs = new Map();
    }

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
  } catch (err) {
    notify(err.message, true);
  }
}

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

function resetForm() {
  form.reset();
  idEl.value = '';
  formTitleEl.textContent = 'Даалгавар нэмэх';
  submitBtn.textContent = 'Нэмэх';
  cancelBtn.hidden = true;
  clearErrors();
}

function clearErrors() {
  for (const [errId, input] of Object.entries(INPUTS)) {
    document.getElementById(errId).textContent = '';
    input.classList.remove('invalid');
  }
  formErrorEl.textContent = '';
}

function fieldError(errId, text) {
  document.getElementById(errId).textContent = text;
  INPUTS[errId].classList.add('invalid');
}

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
  } catch (err) {
    formErrorEl.textContent = err.message;
  }
});

cancelBtn.addEventListener('click', resetForm);

let timer;
searchEl.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(load, 300); });
courseFilterEl.addEventListener('change', load);
sortEl.addEventListener('change', load);

(async function init() {
  if (!Auth.getToken()) {
    setStatus('Даалгавруудыг харахын тулд нэвтэрнэ үү.');
    return;
  }
  await loadLookups();
  panel.hidden = !Auth.hasRole('teacher');
  load();
})();