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

  // Төлвийн шошгууд: оноо, сэтгэгдэл, хугацаа
  const isStudent = Auth.hasRole('student');
  const tags = [];
  tags.push(s.score === null
    ? [isStudent ? 'Оноо хүлээж байна' : 'Оноо өгөөгүй', 'warn']
    : [isStudent ? 'Оноо авсан' : 'Оноо өгсөн', 'ok']);
  tags.push(comments.length > 0 ? ['Сэтгэгдэлтэй', 'info'] : ['Сэтгэгдэлгүй', '']);
  tags.push(s.closed ? ['Хугацаа дууссан', 'danger'] : ['Хугацаа дуусаагүй', '']);
  card.append(badgeRow(tags));
  card.classList.add(s.score !== null ? 'state-ok' : s.closed ? 'state-danger' : 'state-warn');

  card.append(el('p', 'meta', s.course + ' · ' + s.week + '-р долоо хоног'));

  // Мэдээлэл: тусдаа мөрүүдэд
  const facts = el('div', 'facts plain');
  const addFact = (label, value, late = false) => {
    const f = el('span', 'fact' + (late ? ' late' : ''));
    f.append(el('span', 'fact-label', label), el('strong', null, value));
    facts.append(f);
  };
  if (!isStudent) addFact('Оюутан', s.student);
  addFact('Илгээсэн', s.submitted_at);
  addFact(s.closed ? 'Хугацаа дууссан' : 'Дуусах хугацаа', s.due_date, s.closed);
  addFact('Оноо', s.score === null ? 'өгөөгүй · нийт ' + s.max_score : s.score + ' / ' + s.max_score);
  card.append(facts);

  // Илгээсэн хариу: тусдаа хайрцагт
  if (s.content) {
    const box = el('div', 'desc-box');
    box.append(el('p', null, s.content));
    card.append(box);
  }
  if (s.file_path) card.append(fileLink(s.file_path, 'Файл татах'));

  // Багшийн сэтгэгдлүүд
  const box = el('div', 'comments');
  if (comments.length === 0) box.append(el('p', 'meta', 'Сэтгэгдэл алга'));
  for (const c of comments) {
    const item = el('div', 'comment');
    const head = el('div', 'comment-head');
    head.append(el('strong', null, c.teacher), el('span', 'meta', c.created_at));
    item.append(head, el('p', 'comment-text', c.comment));
    const own = Auth.hasRole('teacher') && c.teacher_user_id === me.id;
    if (own || Auth.hasRole('admin')) {
      const acts = el('div', 'comment-actions');
      if (own) acts.append(btn('Засах', 'mini', () => editComment(c)));
      acts.append(btn('Устгах', 'mini danger', () => deleteComment(c)));
      item.append(acts);
    }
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
      card.append(el('p', 'note', 'Хугацаа дуусаагүй (' + s.due_date + '). Оноог хугацаа дууссаны дараа өгнө'));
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

// ===== Ангиллын табууд =====
let activeTab = 'all';
let lastSubs = [];
let commentsById = new Map();
let tabsEl = null;

function hasComments(s) { return (commentsById.get(s.id) || []).length > 0; }

// Таб бүр: [түлхүүр, нэр, шүүх нөхцөл]
function tabDefs() {
  if (Auth.hasRole('student')) {
    return [
      ['all', 'Бүгд', () => true],
      ['wait', 'Оноо хүлээж байна', (s) => s.score === null],
      ['scored', 'Оноо авсан', (s) => s.score !== null],
      ['commented', 'Сэтгэгдэлтэй', hasComments],
      ['late', 'Хугацаа дууссан', (s) => Boolean(s.closed)]
    ];
  }
  return [
    ['all', 'Бүгд', () => true],
    ['unscored', 'Оноо өгөөгүй', (s) => s.score === null],
    ['scored', 'Оноо өгсөн', (s) => s.score !== null],
    ['commented', 'Сэтгэгдэлтэй', hasComments],
    ['nocomment', 'Сэтгэгдэлгүй', (s) => !hasComments(s)],
    ['late', 'Хугацаа дууссан', (s) => Boolean(s.closed)],
    ['open', 'Хугацаа дуусаагүй', (s) => !s.closed]
  ];
}

// Табуудыг зурж, сонгосон ангиллын илгээлтүүдийг харуулна
function renderList() {
  const defs = tabDefs();
  if (!defs.some((d) => d[0] === activeTab)) activeTab = 'all';

  if (!tabsEl) {
    tabsEl = el('div', 'filter-tabs');
    listEl.before(tabsEl);
  }
  tabsEl.replaceChildren();
  for (const [key, label, test] of defs) {
    const b = el('button', 'filter-tab' + (key === activeTab ? ' active' : ''));
    b.type = 'button';
    b.append(label, el('span', 'count', String(lastSubs.filter(test).length)));
    b.addEventListener('click', () => { activeTab = key; renderList(); });
    tabsEl.append(b);
  }

  const shown = lastSubs.filter(defs.find((d) => d[0] === activeTab)[2]);
  listEl.replaceChildren();
  for (const s of shown) listEl.append(renderCard(s, commentsById.get(s.id) || []));
  if (shown.length === 0 && lastSubs.length > 0) {
    listEl.append(el('p', 'meta empty-note', 'Энэ ангилалд илгээлт алга'));
  }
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
    commentsById = byId;
    lastSubs = subs;
    renderList();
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