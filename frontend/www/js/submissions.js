// Илгээлтүүд: багш оноо, сэтгэгдэл өгнө. Оюутан өөрийн илгээлт, оноо, сэтгэгдлийг харна
const me = Auth.getUser();
const listEl = document.getElementById('list');
const statusEl = document.getElementById('status');
const noticeEl = document.getElementById('notice');
const filterEl = document.getElementById('filter');
const searchEl = document.getElementById('search');
const headingEl = document.getElementById('heading');
let allowed = null; // багшид: өөрийн хичээлийн даалгаврын id-ууд

// Товч үүсгэнэ
function btn(text, className, onClick) {
  const b = el('button', className, text);
  b.type = 'button';
  b.addEventListener('click', onClick);
  return b;
}

// Жагсаалтын төлвийг харуулна
function setStatus(text, isError = false) {
  statusEl.textContent = text;
  statusEl.className = isError ? 'error' : '';
}

// Амжилт, алдааны мэдэгдлийг 4 секунд харуулна
let noticeTimer;
function notify(text, isError = false) {
  noticeEl.textContent = text;
  noticeEl.className = isError ? 'error' : '';
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { noticeEl.textContent = ''; }, 4000);
}

// Даалгаврын шүүлтүүрийг бөглөнө. Багшид зөвхөн өөрийн хичээлийн даалгавар
async function loadLookups() {
  const assignments = await api('/api/assignments');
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
  // Даалгаврын хуудаснаас ирсэн ?assignment=ID-г урьдчилан сонгоно
  const pre = new URLSearchParams(location.search).get('assignment');
  if (pre) {
    filterEl.value = pre;
  }
}

// Багш оноо хадгална (нийт авах онооноос хэтрэхгүй)
async function saveScore(s, input) {
  const v = input.value.trim();
  const n = Number(v);
  if (v === '' || !Number.isInteger(n) || n < 0 || n > s.max_score) {
    notify('Оноо 0-' + s.max_score + ' хоорондын бүхэл тоо байх ёстой', true);
    return;
  }
  try {
    await api('/api/submissions/' + s.id + '/score', { method: 'PUT', body: JSON.stringify({ score: n }) });
    notify('Оноо хадгалагдлаа');
    await load();
  } catch (err) { notify(err.message, true); }
}

// Багш сэтгэгдэл нэмнэ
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

// Багш өөрийн сэтгэгдлийг засна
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

// Сэтгэгдэл устгана
async function deleteComment(c) {
  if (!confirm('Энэ сэтгэгдлийг устгах уу?')) return;
  try {
    await api('/api/comments/' + c.id, { method: 'DELETE' });
    notify('Устгагдлаа');
    await load();
  } catch (err) { notify(err.message, true); }
}

// Илгээлт устгана (admin)
async function deleteSubmission(s) {
  if (!confirm('Энэ илгээлтийг устгах уу?')) return;
  try {
    await api('/api/submissions/' + s.id, { method: 'DELETE' });
    notify('Устгагдлаа');
    await load();
  } catch (err) { notify(err.message, true); }
}

// Илгээлт бүрийг карт болгон зурна
function renderCard(s, comments) {
  const card = el('div', 'card');
  card.append(el('h3', null, s.assignment));
  card.append(el('p', 'meta', s.course + ' · ' + s.week + '-р долоо хоног'));
  card.append(el('p', 'meta', 'Оюутан: ' + s.student + ' | Илгээсэн: ' + s.submitted_at));
  if (s.content) card.append(el('p', 'content', s.content));
  if (s.file_path) card.append(fileLink(s.file_path, 'Файл татах'));
  card.append(s.score === null
    ? el('p', 'meta', 'Оноо өгөөгүй · Нийт авах оноо: ' + s.max_score)
    : el('p', 'score', 'Оноо: ' + s.score + ' / ' + s.max_score));

  // Багшийн сэтгэгдлүүд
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

  // Оюутан: даалгаврын хуудас руу
  if (Auth.hasRole('student')) {
    const open = el('a', 'link', 'Дэлгэрэнгүй →');
    open.href = 'lesson.html?id=' + s.assignment_id;
    card.append(open);
  }
  // Admin: илгээлт устгах
  if (Auth.hasRole('admin')) {
    const row = el('div', 'row');
    row.append(btn('Илгээлт устгах', 'danger', () => deleteSubmission(s)));
    card.append(row);
  }
  // Багш: оноо өгөх (хугацаа дууссаны дараа), сэтгэгдэл бичих
  if (Auth.hasRole('teacher')) {
    if (s.closed) {
      const scoreRow = el('div', 'inline');
      const scoreInput = el('input');
      scoreInput.type = 'number';
      scoreInput.min = 0;
      scoreInput.max = s.max_score;
      scoreInput.placeholder = '0-' + s.max_score;
      if (s.score !== null) scoreInput.value = s.score;
      scoreRow.append(scoreInput, btn('Оноо хадгалах', null, () => saveScore(s, scoreInput)));
      card.append(scoreRow);
    } else {
      card.append(el('p', 'meta', 'Хугацаа дуусаагүй (' + s.due_date + '). Оноог хугацаа дууссаны дараа өгнө'));
    }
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

// Жагсаалтыг ачаалж, төлөвийг харуулна
async function load() {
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

    // Бүх сэтгэгдлийг нэг дор аваад илгээлтээр бүлэглэнэ
    const byId = new Map();
    for (const c of await api('/api/comments')) {
      if (!byId.has(c.submission_id)) byId.set(c.submission_id, []);
      byId.get(c.submission_id).push(c);
    }
    for (const s of subs) listEl.append(renderCard(s, byId.get(s.id) || []));
    setStatus(subs.length === 0 ? 'Мэдээлэл олдсонгүй' : '');
  } catch (err) {
    setStatus('Мэдээлэл ачаалж чадсангүй. (' + err.message + ')', true);
  }
}

// Хайлтыг бичиж дууссаны дараа 300мс хүлээгээд илгээнэ
let timer;
searchEl.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(load, 300); });
filterEl.addEventListener('change', load);

// Эхлүүлэх
(async function init() {
  if (!Auth.getToken() || !me) { setStatus('Нэвтэрнэ үү.'); return; }
  headingEl.textContent = Auth.hasRole('student') ? 'Миний илгээлтүүд'
    : Auth.hasRole('teacher') ? 'Миний хичээлүүдийн илгээлтүүд' : 'Бүх илгээлт';
  try { await loadLookups(); } catch (err) { notify('Даалгаврын жагсаалт ачаалж чадсангүй', true); }
  load();
})();