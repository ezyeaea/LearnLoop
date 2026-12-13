// Хичээлийн дэлгэрэнгүй: 16 долоо хоног. Багш өөрийн хичээлүүдийг сонгож, сэдэв нэмж, сурагчдын нэрс, оноо ба PDF файлыг харна
const courseId = Number(new URLSearchParams(location.search).get('id'));
const me = Auth.getUser();
const $ = (id) => document.getElementById(id);
let course = null;
let assignments = [];
let canManage = false;

function setStatus(text, isError = false) {
  $('status').textContent = text;
  $('status').className = isError ? 'error' : '';
}

let noticeTimer;
function notify(text, isError = false) {
  $('notice').textContent = text;
  $('notice').className = isError ? 'error' : '';
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { $('notice').textContent = ''; }, 4000);
}

// Оюутны оноо, багшийн сэтгэгдлийг баруун талд харуулна
async function loadMine() {
  const subs = (await api('/api/submissions?student=' + me.id)).filter((s) => s.course_id === courseId);
  const total = assignments.reduce((n, a) => n + a.max_score, 0);
  const got = subs.reduce((n, s) => n + (s.score || 0), 0);
  const box = $('scoreBox');
  box.hidden = false;
  box.replaceChildren();
  box.append(el('h3', null, 'Миний оноо'), el('p', 'big', got + ' / ' + total), el('p', 'meta', 'Авсан оноо / нийт авах оноо'));

  const ids = new Set(subs.map((s) => s.id));
  const comments = (await api('/api/comments')).filter((c) => ids.has(c.submission_id));
  const cbox = $('commentBox');
  cbox.hidden = false;
  cbox.replaceChildren();
  cbox.append(el('h3', null, 'Багшийн сэтгэгдлүүд'));
  if (comments.length === 0) cbox.append(el('p', 'meta', 'Сэтгэгдэл алга'));
  for (const c of comments) {
    const p = el('p', 'comment');
    p.append(el('strong', null, c.teacher + ': '), document.createTextNode(c.comment));
    cbox.append(p);
  }
  return new Map(subs.map((s) => [s.assignment_id, s]));
}

// 1-16 долоо хоног бүрийг дэлгэж харуулна
function renderWeeks(mine) {
  const root = $('weeks');
  root.replaceChildren();
  for (let w = 1; w <= 16; w++) {
    const items = assignments.filter((a) => a.week === w);
    const d = el('details', 'week');
    d.open = items.length > 0;
    d.append(el('summary', null, w + '-р долоо хоног' + (items.length ? ' (' + items.length + ')' : '')));
    if (items.length === 0) d.append(el('p', 'meta', 'Сэдэв алга'));
    for (const a of items) {
      const row = el('div', 'lesson-row');
      const link = el('a', null, a.title);
      link.href = 'lesson.html?id=' + a.id;
      row.append(link, el('span', 'meta', (a.start_date ? a.start_date + ' - ' : '') + a.due_date + ' · ' + a.max_score + ' оноо'));
      if (a.file_path) {
        const isPdf = /\.pdf$/i.test(a.file_path);
        row.append(fileLink(a.file_path, isPdf ? 'Даалгаврын PDF' : 'Файл'));
      }
      if (Auth.hasRole('student')) {
        const s = mine.get(a.id);
        const late = a.due_date < new Date().toLocaleDateString('en-CA');
        row.append(!s
          ? badge(late ? 'Илгээгээгүй · хугацаа дууссан' : 'Илгээгээгүй', late ? 'danger' : 'warn')
          : s.score === null
            ? badge('Оноо хүлээж байна', 'warn')
            : badge('Авсан: ' + s.score + ' / ' + a.max_score, 'ok'));
      }
      d.append(row);
    }
    root.append(d);
  }
}

// Сурагчдаас ирсэн илгээлт болон PDF файлуудыг багшид харуулна
async function renderCourseSubmissions(studentIdsFilter = null) {
  const panel = $('studentsPanel');
  let box = $('courseSubsBox');
  if (!box) {
    box = el('div');
    box.id = 'courseSubsBox';
    box.style.marginTop = '18px';
    panel.append(box);
  }
  box.replaceChildren();
  box.append(el('h3', null, 'Сурагчдын илгээсэн хариу ба PDF файлууд'));

  try {
    const allSubs = await api('/api/submissions?sort=submitted_at');
    let subs = allSubs.filter((s) => s.course_id === courseId);
    if (studentIdsFilter) {
      subs = subs.filter((s) => studentIdsFilter.has(s.student_id));
    }

    if (subs.length === 0) {
      box.append(el('p', 'meta', 'Одоогоор сурагчаас ирсэн илгээлт/файл алга байна.'));
      return;
    }

    const wrap = el('div', 'table-wrap');
    const tbl = el('table', 'tbl');
    const thead = el('thead');
    const hrow = el('tr');
    for (const h of ['Оюутан', 'Даалгавар', 'Илгээсэн огноо', 'Илгээсэн файл (PDF)', 'Оноо']) {
      hrow.append(el('th', null, h));
    }
    thead.append(hrow);

    const tbody = el('tbody');
    for (const s of subs) {
      const tr = el('tr');
      tr.append(
        el('td', null, s.student),
        el('td', null, s.week + '-р долоо хоног · ' + s.assignment),
        el('td', null, s.submitted_at)
      );

      const fileTd = el('td');
      if (s.file_path) {
        const isPdf = /\.pdf$/i.test(s.file_path);
        fileTd.append(fileLink(s.file_path, isPdf ? 'PDF нээж харах' : 'Файл татах'));
      } else {
        fileTd.append(el('span', 'meta', s.content ? 'Зөвхөн текст' : 'Файлгүй'));
      }
      tr.append(fileTd);

      const scoreTd = el('td');
      const link = el('a', 'link', s.score === null ? 'Оноо өгөх →' : s.score + ' / ' + s.max_score);
      link.href = 'submissions.html?assignment=' + s.assignment_id;
      link.style.marginTop = '0';
      scoreTd.append(link);
      tr.append(scoreTd);

      tbody.append(tr);
    }

    tbl.append(thead, tbody);
    wrap.append(tbl);
    box.append(wrap);
  } catch (err) {
    box.append(el('p', 'error', 'Илгээлтүүдийг ачаалж чадсангүй: ' + err.message));
  }
}

// Хичээлд харьяалагдах сурагчдын нэрс ба оноог шууд ачаална
async function loadStudents() {
  const table = $('studentsTable');
  const body = table.querySelector('tbody');
  body.replaceChildren();
  table.hidden = true;
  $('studentsStatus').textContent = 'Ачаалж байна...';

  try {
    const classIds = (course.class_ids || '').split(',').filter(Boolean).map(Number);
    if (classIds.length === 0) {
      $('studentsStatus').textContent = 'Энэ хичээлд анги оноогоогүй байна.';
      await renderCourseSubmissions(null);
      return;
    }

    const results = await Promise.all(
      classIds.map((id) => api('/api/classes/' + id + '/students?course=' + courseId))
    );

    const students = [];
    const idSet = new Set();
    let totalScore = results[0] ? results[0].total : 0;

    for (const data of results) {
      for (const s of (data.students || [])) {
        if (!idSet.has(s.id)) {
          idSet.add(s.id);
          students.push({ ...s, total: data.total });
        }
      }
    }

    for (const s of students) {
      const tr = el('tr');
      for (const text of [s.username, s.email || '-', String(s.submitted), s.got + ' / ' + (s.total ?? totalScore)]) {
        tr.append(el('td', null, text));
      }
      body.append(tr);
    }

    table.hidden = students.length === 0;
    $('studentsStatus').textContent = students.length === 0 ? 'Сурагч олдсонгүй' : '';
    await renderCourseSubmissions(idSet);
  } catch (err) {
    $('studentsStatus').textContent = err.message;
  }
}

// Багшийн хэрэгслүүд: өөрийн хичээлүүдээс сонгох, сэдэв нэмэх форм, сурагчдын нэрс ба PDF харах
async function setupManager() {
  $('topicPanel').hidden = false;
  $('studentsPanel').hidden = false;

  // Урд талын "Анги ▽" label болон анги сонгох select-ийг нууж/арилгана
  const sel = $('classSelect');
  if (sel) {
    if (sel.previousElementSibling && sel.previousElementSibling.tagName === 'LABEL') {
      sel.previousElementSibling.remove();
    }
    sel.remove();
  }

  // Багш өөрийн ордог хичээлүүдээс сонгоод шилжих цэс
  if (Auth.hasRole('teacher')) {
    const myCourses = await api('/api/courses/mine');
    if (myCourses.length > 0) {
      const switcher = el('div', 'toolbar');
      const cSel = document.createElement('select');
      for (const c of myCourses) {
        const opt = el('option', null, 'Миний хичээл: ' + c.name + ' (' + c.credit + ' кр)');
        opt.value = c.id;
        if (c.id === courseId) opt.selected = true;
        cSel.append(opt);
      }
      cSel.addEventListener('change', () => {
        if (Number(cSel.value) !== courseId) {
          location.assign('course.html?id=' + cSel.value);
        }
      });
      switcher.append(cSel);
      $('courseMeta').after(switcher);
    }
  }

  await loadStudents();
}

// Сэдэв (даалгавар) нэмэх форм (зөвхөн багшид)
$('topicForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const err = $('topicError');
  err.textContent = '';
  const title = $('tTitle').value.trim();
  const week = Number($('tWeek').value);
  const max = Number($('tMax').value);
  if (!Number.isInteger(week) || week < 1 || week > 16) { err.textContent = 'Долоо хоног 1-16 хоорондын бүхэл тоо'; return; }
  if (!title) { err.textContent = 'Сэдвийн нэр заавал бичнэ'; return; }
  if (!$('tDue').value) { err.textContent = 'Дуусах хугацааг сонгоно уу'; return; }
  if ($('tStart').value && $('tStart').value > $('tDue').value) { err.textContent = 'Эхлэх хугацаа дуусахаас хойно байж болохгүй'; return; }
  if (!Number.isInteger(max) || max < 1 || max > 100) { err.textContent = 'Авах оноо 1-100 хоорондын бүхэл тоо'; return; }
  const file = $('tFile').files[0];
  if (file && file.size > 5 * 1024 * 1024) { err.textContent = 'Файл 5MB-аас бага байх ёстой'; return; }

  const fd = new FormData();
  fd.append('course_id', courseId);
  fd.append('week', week);
  fd.append('title', title);
  fd.append('description', $('tDesc').value.trim());
  fd.append('start_date', $('tStart').value);
  fd.append('due_date', $('tDue').value);
  fd.append('max_score', max);
  if (file) fd.append('file', file);
  try {
    await api('/api/assignments', { method: 'POST', body: fd });
    e.target.reset();
    notify('Сэдэв нэмэгдлээ');
    assignments = await api('/api/assignments?course=' + courseId + '&sort=week');
    renderWeeks(new Map());
  } catch (ex) { err.textContent = ex.message; }
});

// Эхлүүлэх
(async function init() {
  if (!Number.isInteger(courseId) || courseId < 1) { setStatus('Хичээл олдсонгүй', true); return; }
  try {
    [course, assignments] = await Promise.all([
      api('/api/courses/' + courseId),
      api('/api/assignments?course=' + courseId + '&sort=week')
    ]);
    $('courseTitle').textContent = course.name;
    $('courseMeta').textContent = 'Багш: ' + course.teacher + ' · Кредит: ' + course.credit + (course.classes ? ' · Анги: ' + course.classes : '');
    let mine = new Map();
    if (Auth.hasRole('student')) mine = await loadMine();

    // Зөвхөн тухайн хичээлийг заадаг БАГШ удирдана
    if (Auth.hasRole('teacher')) {
      const teachers = await api('/api/teachers');
      const t = teachers.find((x) => x.user_id === me.id);
      canManage = Boolean(t && t.id === course.teacher_id);
    }

    renderWeeks(mine);
    if (canManage) await setupManager();
  } catch (err) { setStatus(err.message, true); }
})();