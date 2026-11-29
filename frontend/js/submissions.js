const listEl = document.getElementById('list');
const statusEl = document.getElementById('status');
const noticeEl = document.getElementById('notice');
const filterEl = document.getElementById('filter');
const searchEl = document.getElementById('search');
const headingEl = document.getElementById('heading');

const studentPanel = document.getElementById('studentPanel');
const form = document.getElementById('submissionForm');
const idEl = document.getElementById('submissionId');
const assignEl = document.getElementById('formAssignment');
const contentEl = document.getElementById('content');
const formTitleEl = document.getElementById('formTitle');
const submitBtn = document.getElementById('submitBtn');
const cancelBtn = document.getElementById('cancelBtn');
const formErrorEl = document.getElementById('formError');

const me = Auth.getUser();
let assignments = [];
let allowed = null; 

function el(tag, className, text) {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (text !== undefined) e.textContent = text;
  return e;
}
function btn(text, className, onClick) {
  const b = el('button', className, text);
  b.type = 'button';
  b.addEventListener('click', onClick);
  return b;
}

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

async function loadLookups() {
  assignments = await api('/api/assignments');
  if (Auth.hasRole('teacher')) {
    const [teachers, courses] = await Promise.all([api('/api/teachers'), api('/api/courses')]);
    const mine = teachers.find((t) => t.user_id === me.id);
    const myCourses = new Set(courses.filter((c) => mine && c.teacher_id === mine.id).map((c) => c.id));
    allowed = new Set(assignments.filter((a) => myCourses.has(a.course_id)).map((a) => a.id));
  }
  const visible = allowed ? assignments.filter((a) => allowed.has(a.id)) : assignments;
  for (const a of visible) {
    const opt = el('option', null, a.title + ' (' + a.course + ')');
    opt.value = a.id;
    filterEl.append(opt);
  }
  for (const a of assignments) {
    const opt = el('option', null, a.title + ' (' + a.course + ')');
    opt.value = a.id;
    assignEl.append(opt);
  }
  const pre = new URLSearchParams(location.search).get('assignment');
  if (pre) assignEl.value = pre;
}

function renderCard(s, comments) {
  const card = el('div', 'card');
  card.append(el('h3', null, s.assignment));
  card.append(el('p', 'meta', 'Оюутан: ' + s.student + ' | Илгээсэн: ' + s.submitted_at));
  
  if (s.content) card.append(el('p', 'content', s.content));
  if (s.file_path) {
    const f = el('a', 'link', 'Файл татах');
    f.href = '/uploads/' + encodeURIComponent(s.file_path);
    card.append(f);
  }
  
  card.append(s.score === null ? el('p', 'meta', 'Оноо өгөөгүй') : el('p', 'score', 'Оноо: ' + s.score + ' / 100'));

  const box = el('div', 'comments');
  if (comments.length === 0) box.append(el('p', 'meta', 'Сэтгэгдэл алга'));
  for (const c of comments) {
    const item = el('div', 'comment');
    item.append(el('strong', null, c.teacher + ': '), document.createTextNode(c.comment));
    item.append(el('span', 'meta', ' (' + c.created_at + ')'));
    const own = Auth.hasRole('teacher') && c.teacher_user_id === me.id;
    if (own) item.append(btn('Засах', 'mini', () => editComment(c)));
    if (own || Auth.hasRole('admin')) item.append(btn('Устгах', 'mini danger', () => deleteComment(c)));
    box.append(item);
  }
  card.append(box);

  if (Auth.hasRole('student')) {
    const open = el('a', 'link', 'Дэлгэрэнгүй →');
    open.href = 'lesson.html?id=' + s.assignment_id;
    card.append(open);
  }

  if (Auth.hasRole('student') && s.student_id === me.id) {
    const row = el('div', 'row');
    row.append(btn('Засах', null, () => startEdit(s)), btn('Устгах', 'danger', () => deleteSubmission(s)));
    card.append(row);
  }
  if (Auth.hasRole('admin')) {
    const row = el('div', 'row');
    row.append(btn('Илгээлт устгах', 'danger', () => deleteSubmission(s)));
    card.append(row);
  }
  if (Auth.hasRole('teacher')) {
    const scoreRow = el('div', 'inline');
    const scoreInput = el('input');
    scoreInput.type = 'number';
    scoreInput.min = 0;
    scoreInput.max = 100;
    scoreInput.placeholder = '0-100';
    if (s.score !== null) scoreInput.value = s.score;
    scoreRow.append(scoreInput, btn('Оноо хадгалах', null, () => saveScore(s, scoreInput)));
    card.append(scoreRow);

    const commentRow = el('div', 'inline');
    const ta = el('textarea');
    ta.rows = 2;
    ta.maxLength = 2000;
    ta.placeholder = 'Сэтгэгдэл бичих...';
    commentRow.append(ta, btn('Сэтгэгдэл бичих', null, () => addComment(s, ta)));
    card.append(commentRow);
  }
  return card;
}

async function load() {
  if (!Auth.getToken() || !me) {
    setStatus('Илгээлтийг харахын тулд нүүр хуудаснаас нэвтэрнэ үү.');
    return;
  }
  setStatus('Ачаалж байна...');
  listEl.replaceChildren();
  try {
    const params = new URLSearchParams();
    if (filterEl.value) params.set('assignment', filterEl.value);
    if (searchEl.value.trim()) params.set('q', searchEl.value.trim());
    if (Auth.hasRole('student')) params.set('student', me.id);
    params.set('sort', 'submitted_at');
    let subs = await api('/api/submissions?' + params);
    if (allowed) subs = subs.filter((s) => allowed.has(s.assignment_id));

    const comments = await api('/api/comments');
    const byId = new Map();
    for (const c of comments) {
      if (!byId.has(c.submission_id)) byId.set(c.submission_id, []);
      byId.get(c.submission_id).push(c);
    }
    for (const s of subs) listEl.append(renderCard(s, byId.get(s.id) || []));
    setStatus(subs.length === 0 ? 'Мэдээлэл олдсонгүй' : '');
  } catch (err) {
    setStatus('Мэдээлэл ачаалж чадсангүй. Серверээ шалгаад дахин оролдоно уу. (' + err.message + ')', true);
  }
}

async function saveScore(s, input) {
  const v = input.value.trim();
  const n = Number(v);
  if (v === '' || !Number.isInteger(n) || n < 0 || n > 100) {
    notify('Оноо 0-100 хоорондын бүхэл тоо байх ёстой', true);
    return;
  }
  try {
    await api('/api/submissions/' + s.id + '/score', { method: 'PUT', body: JSON.stringify({ score: n }) });
    notify('Оноо хадгалагдлаа');
    await load();
  } catch (err) { notify(err.message, true); }
}

async function addComment(s, ta) {
  const text = ta.value.trim();
  if (!text) { notify('Сэтгэгдэл хоосон байна', true); return; }
  if (text.length > 2000) { notify('Сэтгэгдэл 2000 тэмдэгтээс бага байх ёстой', true); return; }
  try {
    await api('/api/comments', { method: 'POST', body: JSON.stringify({ submission_id: s.id, comment: text }) });
    notify('Сэтгэгдэл нэмэгдлээ');
    await load();
  } catch (err) { notify(err.message, true); }
}

async function editComment(c) {
  const input = prompt('Сэтгэгдлээ засна уу', c.comment);
  if (input === null) return;
  const text = input.trim();
  if (!text || text.length > 2000) { notify('Сэтгэгдэл заавал бөгөөд 2000 тэмдэгтээс бага байх ёстой', true); return; }
  try {
    await api('/api/comments/' + c.id, { method: 'PUT', body: JSON.stringify({ comment: text }) });
    notify('Хадгалагдлаа');
    await load();
  } catch (err) { notify(err.message, true); }
}

async function deleteComment(c) {
  if (!confirm('Энэ сэтгэгдлийг устгах уу?')) return;
  try {
    await api('/api/comments/' + c.id, { method: 'DELETE' });
    notify('Устгагдлаа');
    await load();
  } catch (err) { notify(err.message, true); }
}

async function deleteSubmission(s) {
  if (!confirm('Энэ илгээлтийг устгах уу?')) return;
  try {
    await api('/api/submissions/' + s.id, { method: 'DELETE' });
    notify('Устгагдлаа');
    await load();
  } catch (err) { notify(err.message, true); }
}

function startEdit(s) {
  idEl.value = s.id;
  assignEl.value = s.assignment_id;
  assignEl.disabled = true;
  contentEl.value = s.content;
  formTitleEl.textContent = 'Илгээлт засах';
  submitBtn.textContent = 'Хадгалах';
  cancelBtn.hidden = false;
  clearErrors();
  form.scrollIntoView({ behavior: 'smooth' });
}

function resetForm() {
  form.reset();
  idEl.value = '';
  assignEl.disabled = false;
  formTitleEl.textContent = 'Даалгавар илгээх';
  submitBtn.textContent = 'Илгээх';
  cancelBtn.hidden = true;
  clearErrors();
}
function clearErrors() {
  for (const id of ['assignError', 'contentError', 'formError']) document.getElementById(id).textContent = '';
  for (const e of [assignEl, contentEl]) e.classList.remove('invalid');
}

function fieldError(inputEl, errorId, text) {
  document.getElementById(errorId).textContent = text;
  inputEl.classList.add('invalid');
}
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearErrors();
  const editing = Boolean(idEl.value);
  const content = contentEl.value.trim();
  let ok = true;
  if (!editing && !assignEl.value) { fieldError(assignEl, 'assignError', 'Даалгавар сонгоно уу'); ok = false; }
  if (!content) { fieldError(contentEl, 'contentError', 'Хариугаа бичнэ үү'); ok = false; }
  else if (content.length > 5000) { fieldError(contentEl, 'contentError', 'Хариу 5000 тэмдэгтээс бага байх ёстой'); ok = false; }
  if (!ok) return;
  try {
    if (editing) {
      await api('/api/submissions/' + idEl.value, { method: 'PUT', body: JSON.stringify({ content }) });
    } else {
      await api('/api/submissions', { method: 'POST', body: JSON.stringify({ assignment_id: Number(assignEl.value), content }) });
    }
    notify(editing ? 'Хадгалагдлаа' : 'Даалгавар илгээгдлээ');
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
filterEl.addEventListener('change', load);

(async function init() {
  if (Auth.getToken() && me) {
    try { await loadLookups(); } catch (err) { notify('Даалгаврын жагсаалт ачаалж чадсангүй', true); }
  }
  studentPanel.hidden = !Auth.hasRole('student');
  headingEl.textContent = Auth.hasRole('student') ? 'Миний илгээлтүүд'
    : Auth.hasRole('teacher') ? 'Миний хичээлүүдийн илгээлтүүд'
    : Auth.hasRole('admin') ? 'Бүх илгээлт' : 'Илгээлтүүд';
  load();
})();