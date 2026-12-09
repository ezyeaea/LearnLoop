// Нүүр хуудас: үүргээс хамаарч оюутан, багш, админы самбар харуулна
const me = Auth.getUser();
const $ = (id) => document.getElementById(id);

function renderStats(box, cards) {
  if (!box) return;
  box.replaceChildren();
  for (const [label, value, accent] of cards) {
    const card = el('div', 'stat' + (accent ? ' accent' : ''));
    card.append(el('span', 'label', label), el('span', 'value', String(value)));
    box.append(card);
  }
}

function setText(node, text, isError = false) {
  if (!node) return;
  node.textContent = text;
  node.className = isError ? 'error' : '';
}

function averageScore(subs) {
  const scored = subs.filter((s) => s.score !== null && s.score !== undefined);
  if (scored.length === 0) return '-';
  return Math.round(scored.reduce((sum, s) => sum + Number(s.score), 0) / scored.length) + '%';
}

function courseCard(c, teacherLine) {
  const card = el('div', 'card');
  const h = el('h3');
  const a = el('a', 'card-link', c.name);
  a.href = 'course.html?id=' + c.id;
  h.append(a);
  card.append(h);
  if (teacherLine && c.teacher) card.append(el('p', null, 'Багш: ' + c.teacher));
  card.append(el('p', null, 'Кредит: ' + c.credit));
  if (c.classes) card.append(el('p', 'meta', 'Анги: ' + c.classes));
  const open = el('a', 'link', 'Хичээл рүү орох →');
  open.href = 'course.html?id=' + c.id;
  card.append(open);
  return card;
}

// ---------- Оюутан ----------
async function initStudent() {
  if ($('studentHome')) $('studentHome').hidden = false;
  try {
    const subs = await api('/api/submissions?student=' + me.id);
    const mine = new Set(subs.map((s) => s.id));
    const comments = (await api('/api/comments')).filter((c) => mine.has(c.submission_id));
    renderStats($('stats'), [
      ['Миний илгээлт', subs.length, true],
      ['Дундаж оноо', averageScore(subs)],
      ['Оноо хүлээж байна', subs.filter((s) => s.score === null).length],
      ['Багшийн сэтгэгдэл', comments.length]
    ]);
  } catch (err) {
    console.error(err);
  }

  async function load() {
    const status = $('status');
    setText(status, 'Ачаалж байна...');
    if ($('list')) $('list').replaceChildren();
    try {
      const params = new URLSearchParams();
      if ($('search') && $('search').value.trim()) params.set('q', $('search').value.trim());
      if ($('sort')) params.set('sort', $('sort').value);
      const courses = await api('/api/courses/mine?' + params);
      for (const c of courses) $('list').append(courseCard(c, true));
      setText(status, courses.length === 0
        ? 'Хичээл олдсонгүй. Анги тодорхойгүй эсвэл хичээл оноогоогүй бол админд хандана уу' : '');
    } catch (err) {
      setText(status, 'Мэдээлэл ачаалж чадсангүй. (' + err.message + ')', true);
    }
  }

  let timer;
  if ($('search')) {
    $('search').addEventListener('input', () => {
      clearTimeout(timer);
      timer = setTimeout(load, 300);
    });
  }
  if ($('sort')) $('sort').addEventListener('change', load);
  await load();
}

// ---------- Багш ----------
async function initTeacher() {
  if ($('teacherHome')) $('teacherHome').hidden = false;
  const st = $('tStatus');
  const courseSel = $('teacherCourseSelect');
  const courseSt = $('teacherCourseStatus');

  if (courseSel && !courseSel.dataset.bound) {
    courseSel.dataset.bound = '1';
    courseSel.addEventListener('change', () => {
      if (courseSel.value) {
        location.assign('course.html?id=' + courseSel.value);
      }
    });
  }

  try {
    const o = await api('/api/teachers/overview');
    if ($('welcome')) $('welcome').textContent = 'Сайн уу, Багш ' + o.name + '!';

    if (courseSel) {
      courseSel.replaceChildren();
      const defOpt = el('option', null, '-- Хичээл сонгох --');
      defOpt.value = '';
      courseSel.append(defOpt);

      for (const c of (o.courses || [])) {
        const opt = el('option', null, c.name + ' (' + c.credit + ' кр)' + (c.classes ? ' · ' + c.classes : ''));
        opt.value = c.id;
        courseSel.append(opt);
      }
    }

    if ($('closedList')) {
      $('closedList').replaceChildren();
      for (const a of (o.closed || [])) {
        const row = el('div', 'card');
        row.append(el('h3', null, a.course + ' · ' + a.title));
        row.append(el('p', 'meta', a.week + '-р долоо хоног · Эхлэх: ' + (a.start_date || '-') + ' · Дуусах: ' + a.due_date));
        row.append(el('p', a.ungraded > 0 ? 'overdue' : 'score',
          'Илгээлт: ' + a.submitted + ' · Оноо өгөөгүй: ' + a.ungraded));
        const link = el('a', 'link', a.ungraded > 0 ? 'Оноо өгөх →' : 'Илгээлтүүд →');
        link.href = 'submissions.html?assignment=' + a.id;
        row.append(link);
        $('closedList').append(row);
      }
    }

    setText(st, (!o.closed || o.closed.length === 0) ? 'Хугацаа дууссан даалгавар алга' : '');
  } catch (err) {
    setText(courseSt, 'Хичээлийн жагсаалт ачаалж чадсангүй.', true);
    setText(st, 'Мэдээлэл ачаалж чадсангүй. (' + err.message + ')', true);
  }
}

// ---------- Админ ----------
async function initAdmin() {
  if ($('adminHome')) $('adminHome').hidden = false;
  try {
    const [courses, teachers, users, assignments] = await Promise.all([
      api('/api/courses'), api('/api/teachers'), api('/api/users'), api('/api/assignments')
    ]);
    renderStats($('adminStats'), [
      ['Хичээл', courses.length, true],
      ['Багш', teachers.length],
      ['Оюутан', users.filter((u) => u.role === 'student').length],
      ['Даалгавар', assignments.length]
    ]);
  } catch (err) {
    console.error(err);
  }
}

// Эхлүүлэх
if (Auth.getToken() && me) {
  if ($('welcome')) $('welcome').textContent = 'Сайн уу, ' + me.username + '!';
  if (me.role === 'student') initStudent();
  else if (me.role === 'teacher') initTeacher();
  else initAdmin();
}