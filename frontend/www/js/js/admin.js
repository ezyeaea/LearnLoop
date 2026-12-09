// Удирдлага: хичээлд багш, анги хуваарилах, хичээл нэмэх, оюутанд анги оноох
if (!Auth.hasRole('admin')) location.replace('index.html');

const $ = (id) => document.getElementById(id);
let teachers = [];
let classes = [];

// Амжилт, алдааны мэдэгдлийг 4 секунд харуулна
let noticeTimer;
function notify(text, isError = false) {
  $('notice').textContent = text;
  $('notice').className = isError ? 'error' : '';
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { $('notice').textContent = ''; }, 4000);
}

// Ангиудын checkbox бүлэг үүсгэнэ. wrap.value() нь сонгосон id-уудыг буцаана
function classChecks(selected) {
  const wrap = el('span');
  const boxes = classes.map((c) => {
    const label = el('label', 'chk');
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.value = c.id;
    input.checked = selected.includes(c.id);
    label.append(input, document.createTextNode(c.name));
    wrap.append(label);
    return input;
  });
  wrap.value = () => boxes.filter((b) => b.checked).map((b) => Number(b.value));
  return wrap;
}

// Багшийн сонголт үүсгэнэ
function teacherSelect(selectedId) {
  const sel = document.createElement('select');
  for (const t of teachers) {
    const opt = el('option', null, t.name);
    opt.value = t.id;
    sel.append(opt);
  }
  if (selectedId) sel.value = selectedId;
  return sel;
}

// Хичээлийн хүснэгтийг зурна: багш, ангийг сонгоод хадгална
function renderCourses(courses) {
  const body = $('courseTable').querySelector('tbody');
  body.replaceChildren();
  for (const c of courses) {
    const tr = el('tr');
    const sel = teacherSelect(c.teacher_id);
    const checks = classChecks((c.class_ids || '').split(',').filter(Boolean).map(Number));
    const save = el('button', null, 'Хадгалах');
    save.type = 'button';
    save.addEventListener('click', async () => {
      try {
        await api('/api/courses/' + c.id, {
          method: 'PUT',
          body: JSON.stringify({ name: c.name, credit: c.credit, teacher_id: Number(sel.value), class_ids: checks.value() })
        });
        notify('"' + c.name + '" хуваарилагдлаа');
      } catch (err) { notify(err.message, true); }
    });
    const del = el('button', 'danger', 'Устгах');
    del.type = 'button';
    del.addEventListener('click', async () => {
      if (!confirm('"' + c.name + '" хичээлийг устгах уу?')) return;
      try {
        await api('/api/courses/' + c.id, { method: 'DELETE' });
        notify('Устгагдлаа');
        await loadCourses();
      } catch (err) { notify(err.message, true); }
    });
    const nameTd = el('td', null, c.name + ' (' + c.credit + ' кр)');
    const teacherTd = el('td'); teacherTd.append(sel);
    const classTd = el('td'); classTd.append(checks);
    const actionTd = el('td'); actionTd.append(save, document.createTextNode(' '), del);
    tr.append(nameTd, teacherTd, classTd, actionTd);
    body.append(tr);
  }
}

// Хэрэглэгчдийн хүснэгт: оюутанд анги оноох
function renderUsers(users) {
  const body = $('userTable').querySelector('tbody');
  body.replaceChildren();
  const roleNames = { admin: 'админ', teacher: 'багш', student: 'оюутан' };
  for (const u of users) {
    const tr = el('tr');
    tr.append(el('td', null, u.username), el('td', null, u.email || '-'), el('td', null, roleNames[u.role]));
    const td = el('td');
    if (u.role === 'student') {
      const sel = document.createElement('select');
      const none = el('option', null, 'Анги оноогоогүй');
      none.value = '';
      sel.append(none);
      for (const c of classes) {
        const opt = el('option', null, c.name);
        opt.value = c.id;
        sel.append(opt);
      }
      sel.value = u.class_id || '';
      sel.addEventListener('change', async () => {
        try {
          await api('/api/users/' + u.id + '/class', { method: 'PUT', body: JSON.stringify({ class_id: sel.value ? Number(sel.value) : null }) });
          notify(u.username + ': анги хадгалагдлаа');
        } catch (err) { notify(err.message, true); }
      });
      td.append(sel);
    } else td.textContent = '-';
    tr.append(td);
    body.append(tr);
  }
}

async function loadCourses() { renderCourses(await api('/api/courses')); }

// Шинэ хичээл нэмэх форм
const newChecks = { current: null };
$('addForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const err = $('addError');
  err.textContent = '';
  const name = $('newName').value.trim();
  const credit = Number($('newCredit').value);
  if (!name) { err.textContent = 'Хичээлийн нэр заавал бичнэ'; return; }
  if (!Number.isInteger(credit) || credit < 1 || credit > 10) { err.textContent = 'Кредит 1-10 хоорондын бүхэл тоо'; return; }
  if (!$('newTeacher').value) { err.textContent = 'Багш сонгоно уу'; return; }
  try {
    await api('/api/courses', {
      method: 'POST',
      body: JSON.stringify({ name, credit, teacher_id: Number($('newTeacher').value), class_ids: newChecks.current.value() })
    });
    $('addForm').reset();
    notify('Хичээл нэмэгдлээ');
    await loadCourses();
  } catch (ex) { err.textContent = ex.message; }
});

// Эхлүүлэх
(async function init() {
  try {
    [teachers, classes] = await Promise.all([api('/api/teachers'), api('/api/classes')]);
    for (const t of teachers) {
      const opt = el('option', null, t.name);
      opt.value = t.id;
      $('newTeacher').append(opt);
    }
    newChecks.current = classChecks([]);
    $('newClasses').append(newChecks.current);
    await loadCourses();
    renderUsers(await api('/api/users'));
  } catch (err) { notify(err.message, true); }
})();