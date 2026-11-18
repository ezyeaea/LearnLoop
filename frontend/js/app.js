// Хичээлийн жагсаалт болон нэмэх, засах, устгах функцүүд
const listEl = document.getElementById('list');
const statusEl = document.getElementById('status');
const noticeEl = document.getElementById('notice');
const searchEl = document.getElementById('search');
const teacherEl = document.getElementById('teacher');
const sortEl = document.getElementById('sort');

const form = document.getElementById('courseForm');
const idEl = document.getElementById('courseId');
const nameEl = document.getElementById('name');
const creditEl = document.getElementById('credit');
const formTeacherEl = document.getElementById('formTeacher');
const formTitleEl = document.getElementById('formTitle');
const submitBtn = document.getElementById('submitBtn');
const cancelBtn = document.getElementById('cancelBtn');
const formErrorEl = document.getElementById('formError');

// API руу хүсэлт илгээж JSON авна. Token байвал Authorization header-ээр илгээнэ
async function api(url, options = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = Auth.getToken();
  if (token) headers.Authorization = 'Bearer ' + token;
  const res = await fetch(url, { ...options, headers });
  let data = null;
  try { data = await res.json(); } catch (e) { /* хариу JSON биш байж болно */ }
  // Token-ийн хугацаа дууссан бол гаргана
  if (res.status === 401 && token) Auth.logout();
  if (!res.ok) throw new Error((data && data.error) || 'Серверийн алдаа (' + res.status + ')');
  return data;
}

// Жагсаалтын төлвийг харуулна (ачаалж байна, алдаа, хоосон)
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

// Хайлт, шүүлтүүр, эрэмбийн утгаар хичээлүүдийг авна
function fetchCourses() {
  const params = new URLSearchParams();
  if (searchEl.value.trim()) params.set('q', searchEl.value.trim());
  if (teacherEl.value) params.set('teacher', teacherEl.value);
  params.set('sort', sortEl.value);
  return api('/api/courses?' + params);
}

// Хичээл бүрийг карт болгон зурна. Засах, устгах товч зөвхөн admin-д харагдана
function render(courses) {
  listEl.replaceChildren();
  for (const c of courses) {
    const card = document.createElement('div');
    card.className = 'card';

    const title = document.createElement('h3');
    title.textContent = c.name;
    const teacher = document.createElement('p');
    teacher.textContent = 'Багш: ' + c.teacher;
    const credit = document.createElement('p');
    credit.textContent = 'Кредит: ' + c.credit;
    card.append(title, teacher, credit);

    if (Auth.hasRole('admin')) {
      const row = document.createElement('div');
      row.className = 'row';

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.textContent = 'Засах';
      editBtn.addEventListener('click', () => startEdit(c));

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'danger';
      delBtn.textContent = 'Устгах';
      delBtn.addEventListener('click', () => removeCourse(c, card));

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
    const courses = await fetchCourses();
    render(courses);
    setStatus(courses.length === 0 ? 'Мэдээлэл олдсонгүй' : '');
  } catch (err) {
    setStatus('Мэдээлэл ачаалж чадсангүй. Серверээ шалгаад дахин оролдоно уу. (' + err.message + ')', true);
  }
}

// Багшийн жагсаалтыг шүүлтүүр болон формын сонголтод оруулна
async function loadTeachers() {
  try {
    const teachers = await api('/api/teachers');
    for (const t of teachers) {
      for (const select of [teacherEl, formTeacherEl]) {
        const opt = document.createElement('option');
        opt.value = t.id;
        opt.textContent = t.name;
        select.append(opt);
      }
    }
  } catch (err) { notify('Багшийн жагсаалт ачаалж чадсангүй', true); }
}

// Устгах: confirm-оор лавлаж, амжилттай бол картыг DOM-оос арилгана
async function removeCourse(c, card) {
  if (!confirm('"' + c.name + '" хичээлийг устгах уу?')) return;
  try {
    await api('/api/courses/' + c.id, { method: 'DELETE' });
    card.remove();
    notify('Устгагдлаа');
    if (listEl.children.length === 0) setStatus('Мэдээлэл олдсонгүй');
  } catch (err) { notify(err.message, true); }
}

// Засах: формыг одоогийн утгаар дүүргэнэ
function startEdit(c) {
  idEl.value = c.id;
  nameEl.value = c.name;
  creditEl.value = c.credit;
  formTeacherEl.value = c.teacher_id;
  formTitleEl.textContent = 'Хичээл засах';
  submitBtn.textContent = 'Хадгалах';
  cancelBtn.hidden = false;
  clearErrors();
  form.scrollIntoView({ behavior: 'smooth' });
}

// Формыг анхны төлөвт буцаана
function resetForm() {
  form.reset();
  idEl.value = '';
  formTitleEl.textContent = 'Хичээл нэмэх';
  submitBtn.textContent = 'Нэмэх';
  cancelBtn.hidden = true;
  clearErrors();
}

// Талбарын алдааг цэвэрлэнэ
function clearErrors() {
  for (const id of ['nameError', 'creditError', 'teacherError', 'formError']) {
    document.getElementById(id).textContent = '';
  }
  for (const el of [nameEl, creditEl, formTeacherEl]) el.classList.remove('invalid');
}

// Талбарын дэргэд алдаа харуулна
function fieldError(inputEl, errorId, text) {
  document.getElementById(errorId).textContent = text;
  inputEl.classList.add('invalid');
}

// Client талын шалгалт. Алдаатай бол null, зөв бол утгуудыг буцаана
function validateForm() {
  let ok = true;
  const name = nameEl.value.trim();
  const credit = Number(creditEl.value);
  const teacherId = Number(formTeacherEl.value);
  if (!name) { fieldError(nameEl, 'nameError', 'Хичээлийн нэр заавал бичнэ'); ok = false; }
  else if (name.length > 150) { fieldError(nameEl, 'nameError', 'Нэр 150 тэмдэгтээс бага байх ёстой'); ok = false; }
  if (!Number.isInteger(credit) || credit < 1 || credit > 10) { fieldError(creditEl, 'creditError', 'Кредит 1-10 хоорондын бүхэл тоо байх ёстой'); ok = false; }
  if (!formTeacherEl.value) { fieldError(formTeacherEl, 'teacherError', 'Багш сонгоно уу'); ok = false; }
  return ok ? { name, credit, teacher_id: teacherId } : null;
}

// Форм илгээх: шалгаад зөв бол POST (нэмэх) эсвэл PUT (засах) хийнэ
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearErrors();
  const values = validateForm();
  if (!values) return;
  const editing = Boolean(idEl.value);
  try {
    await api(editing ? '/api/courses/' + idEl.value : '/api/courses', {
      method: editing ? 'PUT' : 'POST',
      body: JSON.stringify(values)
    });
    notify(editing ? 'Хадгалагдлаа' : 'Хичээл нэмэгдлээ');
    resetForm();
    await load();
  } catch (err) { formErrorEl.textContent = err.message; }
});

cancelBtn.addEventListener('click', resetForm);

// Хайлтыг бичиж дууссаны дараа 300мс хүлээгээд илгээнэ (хэт олон хүсэлтээс сэргийлнэ)
let timer;
searchEl.addEventListener('input', () => {
  clearTimeout(timer);
  timer = setTimeout(load, 300);
});
teacherEl.addEventListener('change', load);
sortEl.addEventListener('change', load);

// Хичээл нэмэх форм зөвхөн admin-д харагдана
document.getElementById('coursePanel').hidden = !Auth.hasRole('admin');

loadTeachers();
load();