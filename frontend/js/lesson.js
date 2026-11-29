// Даалгаврын дэлгэрэнгүй: багшийн оруулсан мэдээлэл, оюутны илгээлт, оноо, сэтгэгдэл
const lessonId = Number(new URLSearchParams(location.search).get('id'));
const me = Auth.getUser();
const MAX_FILE = 5 * 1024 * 1024;

const statusEl = document.getElementById('status');
const noticeEl = document.getElementById('notice');
const infoEl = document.getElementById('info');
const subEl = document.getElementById('mySubmission');
const formPanel = document.getElementById('formPanel');
const form = document.getElementById('submitForm');
const fileEl = document.getElementById('file');
const contentEl = document.getElementById('content');
const formTitleEl = document.getElementById('formTitle');
const submitBtn = document.getElementById('submitBtn');
const cancelBtn = document.getElementById('cancelBtn');

let assignment = null;
let mySub = null;
let editing = false;

// Төлвийн мэдээлэл харуулна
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

// Багшийн оруулсан мэдээллийг харуулна
function renderInfo(a) {
  document.getElementById('lessonTitle').textContent = a.title;
  document.getElementById('backLink').href = 'course.html?id=' + a.course_id;
  infoEl.replaceChildren();
  infoEl.append(el('p', 'meta', a.course + ' · ' + a.week + '-р долоо хоног'));
  infoEl.append(el('p', null, 'Нийт авах оноо: ' + a.max_score));
  infoEl.append(el('p', null, 'Эхлэх хугацаа: ' + (a.start_date || '-') + ' · Дуусах хугацаа: ' + a.due_date));
  if (a.description) infoEl.append(el('p', 'content', a.description));
  if (a.file_path) infoEl.append(fileLink(a.file_path, 'Даалгаврын файл татах'));
}

// Оюутны илгээлт, оноо, багшийн сэтгэгдлийг харуулна
function renderSubmission(comments) {
  subEl.replaceChildren();
  subEl.hidden = !mySub;
  if (!mySub) return;
  subEl.append(el('h2', null, 'Миний илгээлт'));
  subEl.append(el('p', 'meta', 'Илгээсэн: ' + mySub.submitted_at));
  if (mySub.content) subEl.append(el('p', 'content', mySub.content));
  if (mySub.file_path) subEl.append(fileLink(mySub.file_path, 'Миний файл'));
  subEl.append(mySub.score === null
    ? el('p', 'meta', 'Оноо өгөөгүй · Нийт авах оноо: ' + assignment.max_score)
    : el('p', 'score', 'Авсан оноо: ' + mySub.score + ' / ' + assignment.max_score));

  subEl.append(el('h3', null, 'Багшийн сэтгэгдэл'));
  if (comments.length === 0) subEl.append(el('p', 'meta', 'Сэтгэгдэл алга'));
  for (const c of comments) {
    const p = el('p', 'comment');
    p.append(el('strong', null, c.teacher + ': '), document.createTextNode(c.comment));
    subEl.append(p);
  }

  const row = el('div', 'row');
  const edit = el('button', null, 'Засах');
  edit.type = 'button';
  edit.addEventListener('click', startEdit);
  const del = el('button', 'danger', 'Устгах');
  del.type = 'button';
  del.addEventListener('click', removeSubmission);
  row.append(edit, del);
  subEl.append(row);
}

// Форм харуулах эсэх, засах горим
function showForm(show, isEdit) {
  editing = isEdit;
  formPanel.hidden = !show;
  formTitleEl.textContent = isEdit ? 'Илгээлт засах' : 'Даалгавар илгээх';
  submitBtn.textContent = isEdit ? 'Хадгалах' : 'Илгээх';
  cancelBtn.hidden = !isEdit;
}

// Засах: сэтгэгдлийг форм дээр дүүргэнэ. Шинэ файл сонговол хуучныг солино
function startEdit() {
  contentEl.value = mySub.content || '';
  showForm(true, true);
  formPanel.scrollIntoView({ behavior: 'smooth' });
}

cancelBtn.addEventListener('click', () => { form.reset(); clearErrors(); showForm(false, false); });

// Илгээлт устгах (дахин илгээх боломжтой болно)
async function removeSubmission() {
  if (!confirm('Илгээлтээ устгах уу?')) return;
  try {
    await api('/api/submissions/' + mySub.id, { method: 'DELETE' });
    notify('Устгагдлаа');
    await loadStudent();
  } catch (err) { notify(err.message, true); }
}

// Талбарын алдааг цэвэрлэнэ
function clearErrors() {
  for (const id of ['fileError', 'contentError', 'formError']) document.getElementById(id).textContent = '';
  for (const e of [fileEl, contentEl]) e.classList.remove('invalid');
}

// Талбарын дэргэд алдаа харуулна
function fieldError(inputEl, errorId, text) {
  document.getElementById(errorId).textContent = text;
  inputEl.classList.add('invalid');
}

// Форм илгээх: client талд шалгаад POST (шинэ) эсвэл PUT (засах) хийнэ
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearErrors();
  const content = contentEl.value.trim();
  const file = fileEl.files[0];
  const hasOldFile = editing && mySub && mySub.file_path;
  let ok = true;
  if (!content && !file && !hasOldFile) {
    fieldError(fileEl, 'fileError', 'Файл оруулах эсвэл сэтгэгдэл бичнэ үү');
    ok = false;
  }
  if (content.length > 5000) { fieldError(contentEl, 'contentError', 'Сэтгэгдэл 5000 тэмдэгтээс бага байх ёстой'); ok = false; }
  if (file && file.size > MAX_FILE) { fieldError(fileEl, 'fileError', 'Файл 5MB-аас бага байх ёстой'); ok = false; }
  if (!ok) return;

  const fd = new FormData();
  fd.append('content', content);
  if (file) fd.append('file', file);
  try {
    if (editing) {
      await api('/api/submissions/' + mySub.id, { method: 'PUT', body: fd });
    } else {
      fd.append('assignment_id', lessonId);
      await api('/api/submissions', { method: 'POST', body: fd });
    }
    notify(editing ? 'Хадгалагдлаа' : 'Даалгавар илгээгдлээ');
    form.reset();
    await loadStudent();
  } catch (err) { document.getElementById('formError').textContent = err.message; }
});

// Оюутны илгээлтийг ачаалж, шаардлагатай хэсгийг харуулна
async function loadStudent() {
  const subs = await api('/api/submissions?assignment=' + lessonId + '&student=' + me.id);
  mySub = subs[0] || null;
  const comments = mySub ? await api('/api/comments?submission=' + mySub.id) : [];
  renderSubmission(comments);
  showForm(!mySub, false);
}

// Багш, админд илгээлтүүд рүү холбоос харуулна
function renderStaff() {
  const link = el('a', 'link', 'Энэ даалгаврын илгээлтүүд →');
  link.href = 'submissions.html?assignment=' + lessonId;
  infoEl.append(link);
}

// Эхлүүлэх
(async function init() {
  if (!Number.isInteger(lessonId) || lessonId < 1) { setStatus('Даалгавар олдсонгүй', true); return; }
  try {
    assignment = await api('/api/assignments/' + lessonId);
    renderInfo(assignment);
    if (Auth.hasRole('student')) await loadStudent(); else renderStaff();
  } catch (err) { setStatus(err.message, true); }
})();