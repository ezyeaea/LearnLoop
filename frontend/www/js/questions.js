
// Асуултууд: оюутан өөрийн асуулт, багш өөрийн хичээлд ирсэн асуултад хариулна

const listEl = document.getElementById('list');
const statusEl = document.getElementById('status');
const noticeEl = document.getElementById('notice');
const filterEl = document.getElementById('filter');

const assignmentId = new URLSearchParams(location.search).get('assignment');

const isTeacher = Auth.hasRole('teacher');
const isStudent = Auth.hasRole('student');

// Гарчиг
document.getElementById('heading').textContent =
  isStudent
    ? 'Миний асуултууд'
    : isTeacher
      ? 'Оюутнуудын асуулт'
      : 'Бүх асуулт';

// Жагсаалтын төлвийг харуулна
function setStatus(text, isError = false) {
  statusEl.textContent = text;
  statusEl.className = isError ? 'error' : '';
}

// Мэдэгдлийг 4 секунд харуулна
let noticeTimer;

function notify(text, isError = false) {
  noticeEl.textContent = text;
  noticeEl.className = isError ? 'error' : '';

  clearTimeout(noticeTimer);

  noticeTimer = setTimeout(() => {
    noticeEl.textContent = '';
  }, 4000);
}

// Багш хариулт илгээнэ
async function sendAnswer(q, ta) {
  const text = ta.value.trim();

  if (!text) {
    notify('Хариултаа бичнэ үү', true);
    return;
  }

  if (text.length > 2000) {
    notify('Хариулт 2000 тэмдэгтээс бага байх ёстой', true);
    return;
  }

  try {
    await api(
      '/api/questions/' + q.id + '/answer',
      {
        method: 'PUT',
        body: JSON.stringify({ answer: text })
      }
    );

    notify('Хариулт илгээгдлээ');

    await load();

  } catch (err) {
    notify(err.message, true);
  }
}

// Асуулт бүрийг карт болгон зурна
function renderCard(q) {
  const card = el('div', 'card');

  card.append(el('h3', null, q.assignment));

  const who = isStudent
    ? ''
    : 'Оюутан: ' + q.student + ' · ';

  // Хичээл + долоо хоног + оюутан + огноо
  card.append(
    el(
      'p',
      'meta',
      q.course + ' · ' +
      q.week + '-р долоо хоног · ' +
      who +
      q.created_at
    )
  );

  card.append(el('p', 'content', q.question));

  // Хариулт байгаа эсэх
  if (q.answer) {
    const box = el('div', 'comments');
    const p = el('p', 'comment');

    p.append(
      el('strong', null, (q.answered_by || 'Багш') + ': '),
      document.createTextNode(q.answer)
    );

    box.append(
      p,
      el('p', 'meta', 'Хариулсан: ' + q.answered_at)
    );

    card.append(box);

  } else {
    card.append(
      isTeacher
        ? el('p', 'overdue', 'Хариулаагүй')
        : el('p', 'meta', 'Хариу хүлээж байна')
    );
  }

  // Багш хариулт бичих хэсэг
  if (isTeacher) {
    const row = el('div', 'inline');

    const ta = el('textarea');
    ta.rows = 2;
    ta.maxLength = 2000;

    ta.placeholder = q.answer
      ? 'Хариултаа засах...'
      : 'Хариулт бичих...';

    const b = el(
      'button',
      null,
      q.answer ? 'Хариулт засах' : 'Хариулах'
    );

    b.type = 'button';

    b.addEventListener('click', () => {
      sendAnswer(q, ta);
    });

    row.append(ta, b);
    card.append(row);
  }

  return card;
}

// Асуултын жагсаалтыг ачаална
async function load() {
  setStatus('Ачаалж байна...');

  listEl.replaceChildren();

  try {
    const params = new URLSearchParams();

    if (assignmentId) {
      params.set('assignment', assignmentId);
    }

    if (filterEl.value === 'unanswered') {
      params.set('unanswered', '1');
    }

    const items = await api('/api/questions?' + params);

    for (const q of items) {
      listEl.append(renderCard(q));
    }

    setStatus(
      items.length === 0
        ? 'Асуулт алга'
        : ''
    );

  } catch (err) {
    setStatus(
      'Мэдээлэл ачаалж чадсангүй. (' + err.message + ')',
      true
    );
  }
}

// Шүүлтүүр өөрчлөгдөхөд жагсаалтыг дахин ачаална
filterEl.addEventListener('change', load);

// Эхний ачаалалт
load();
