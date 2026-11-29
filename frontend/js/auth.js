// Нэвтрэлтийн төлөв, нэвтрэх/бүртгүүлэх форм, гарах
const Auth = {
  roleNames: { student: 'оюутан', teacher: 'багш' },
  getToken() { try { return localStorage.getItem('token'); } catch (e) { return null; } },
  getUser() { try { return JSON.parse(localStorage.getItem('user')); } catch (e) { return null; } },
  // Нэвтэрсэн хэрэглэгч заасан үүрэгтэй эсэх
  hasRole(...roles) {
    const u = this.getUser();
    return Boolean(this.getToken() && u && roles.includes(u.role));
  },
  save(token, user) {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
  },
  // Token устгаад нүүр хуудас руу буцаана
  logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    location.assign('index.html');
  },
  openLogin() {} // нүүр хуудсанд доор бодитоор тодорхойлно
};

// Нэвтрэх болон бүртгүүлэх табтай форм үүсгэнэ
function buildAuthForm() {
  const f = document.createElement('form');
  f.className = 'auth-form auth-inline';
  f.noValidate = true;
  f.innerHTML =
    '<div class="auth-tabs">' +
    '<button type="button" class="tab active" data-mode="login">Нэвтрэх</button>' +
    '<button type="button" class="tab" data-mode="register">Бүртгүүлэх</button></div>' +
    '<label>Үүрэг<select class="au-role"></select></label>' +
    '<label class="f-email" hidden>И-мэйл хаяг<input class="au-email" type="email" autocomplete="email" placeholder="name@example.com"><span class="field-error fe-email"></span></label>' +
    '<label><span class="l-user">Нэвтрэх нэр эсвэл и-мэйл</span><input class="au-user" type="text" autocomplete="username"><span class="field-error fe-user"></span></label>' +
    '<label>Нууц үг<input class="au-pass" type="password" autocomplete="current-password"><span class="field-error fe-pass"></span></label>' +
    '<label class="f-confirm" hidden>Нууц үг давтах<input class="au-confirm" type="password" autocomplete="new-password"><span class="field-error fe-confirm"></span></label>' +
    '<div class="actions"><button type="submit" class="au-submit">Нэвтрэх</button></div>' +
    '<p class="field-error au-error"></p>';

  const q = (s) => f.querySelector(s);
  const roleEl = q('.au-role');
  const fields = {
    email: q('.au-email'), user: q('.au-user'), pass: q('.au-pass'), confirm: q('.au-confirm')
  };
  const errEl = q('.au-error');
  const tabs = f.querySelectorAll('.tab');
  let mode = 'login';

  // Талбар бүрийн алдааг цэвэрлэнэ
  function clearErrors() {
    for (const key of Object.keys(fields)) {
      q('.fe-' + key).textContent = '';
      fields[key].classList.remove('invalid');
    }
    errEl.textContent = '';
  }

  // Буруу талбарын доор улаанаар алдаа харуулна. errors: { талбар: мэдэгдэл }
  function showErrors(errors) {
    clearErrors();
    for (const [key, text] of Object.entries(errors)) {
      q('.fe-' + key).textContent = text;
      fields[key].classList.add('invalid');
    }
  }

  // Талбарт бичиж эхлэхэд тухайн талбарын алдаа арилна
  for (const [key, el] of Object.entries(fields)) {
    el.addEventListener('input', () => {
      q('.fe-' + key).textContent = '';
      el.classList.remove('invalid');
      errEl.textContent = '';
    });
  }

  // Үүргийн сонголтыг горимоор нь бөглөнө (админ зөвхөн нэвтрэхэд)
  function fillRoles() {
    const keep = roleEl.value || 'student';
    const roles = mode === 'register' ? ['student', 'teacher'] : ['student', 'teacher'];
    roleEl.replaceChildren();
    for (const r of roles) {
      const opt = document.createElement('option');
      opt.value = r;
      opt.textContent = Auth.roleNames[r].charAt(0).toUpperCase() + Auth.roleNames[r].slice(1);
      roleEl.append(opt);
    }
    roleEl.value = roles.includes(keep) ? keep : 'student';
  }

  // Табыг солих: бүртгүүлэх горимд и-мэйл ба нууц үг давтах талбар гарна
  function setMode(m) {
    mode = m;
    const reg = m === 'register';
    q('.f-email').hidden = !reg;
    q('.f-confirm').hidden = !reg;
    q('.l-user').textContent = reg ? 'Нэвтрэх нэр' : 'Нэвтрэх нэр эсвэл и-мэйл';
    q('.au-submit').textContent = reg ? 'Бүртгүүлэх' : 'Нэвтрэх';
    fields.pass.autocomplete = reg ? 'new-password' : 'current-password';
    fillRoles();
    clearErrors();
    for (const t of tabs) t.classList.toggle('active', t.dataset.mode === m);
  }
  for (const t of tabs) t.addEventListener('click', () => setMode(t.dataset.mode));
  fillRoles();

  // Нэвтрэх эсвэл бүртгүүлэх хүсэлт илгээнэ
  async function send(path, payload) {
    const res = await fetch('/api/' + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    let data = null;
    try { data = await res.json(); } catch (e) { /* JSON биш байж болно */ }
    if (!res.ok) throw new Error((data && data.error) || 'Серверийн алдаа (' + res.status + ')');
    return data;
  }

  // Нэвтрэх талбаруудыг шалгана
  function checkLogin(username, password) {
    const e = {};
    if (!username) e.user = 'Нэвтрэх нэр эсвэл и-мэйлээ бичнэ үү';
    if (!password) e.pass = 'Нууц үгээ бичнэ үү';
    return e;
  }

  // Бүртгэлийн талбаруудыг шалгана
  function checkRegister(email, username, password, confirm) {
    const e = {};
    if (!email) e.email = 'И-мэйл хаягаа бичнэ үү';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = 'И-мэйл хаяг буруу байна';
    if (!username) e.user = 'Нэвтрэх нэрээ бичнэ үү';
    else if (!/^[A-Za-z0-9_.-]{3,50}$/.test(username)) e.user = 'Нэр 3-50 тэмдэгттэй, зөвхөн латин үсэг, тоо, _ . - байна';
    if (!password) e.pass = 'Нууц үгээ бичнэ үү';
    else if (password.length < 8) e.pass = 'Нууц үг хамгийн багадаа 8 тэмдэгттэй байх ёстой';
    if (password && password.length >= 8 && password !== confirm) e.confirm = 'Нууц үг таарахгүй байна';
    return e;
  }

  // Амжилттай бол token хадгалаад нүүр хуудас (самбар) руу орно
  function finish(data) {
    Auth.save(data.token, data.user);
    location.assign('index.html');
  }

  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = fields.user.value.trim();
    const password = fields.pass.value;
    const role = roleEl.value;
    clearErrors();
    try {
      if (mode === 'login') {
        const errors = checkLogin(username, password);
        if (Object.keys(errors).length) { showErrors(errors); return; }
        finish(await send('login', { username, password, role }));
      } else {
        const email = fields.email.value.trim();
        const errors = checkRegister(email, username, password, fields.confirm.value);
        if (Object.keys(errors).length) { showErrors(errors); return; }
        await send('register', { email, username, password, role });
        finish(await send('login', { username, password, role }));
      }
    } catch (err) { errEl.textContent = err.message; }
  });

  f.focusFirst = () => (mode === 'register' ? fields.email : fields.user).focus();
  return f;
}

(function initAuthUi() {
  const user = Auth.getUser();
  const loggedIn = Boolean(Auth.getToken() && user);
  document.body.classList.add(loggedIn ? 'authed' : 'guest');

  const page = location.pathname.split('/').pop() || 'index.html';
  // Нэвтрээгүй хэрэглэгчийг нүүр хуудас руу буцаана
  if (!loggedIn && page !== 'index.html') { location.replace('index.html'); return; }

  // Одоогийн хуудасны цэсийг тодруулна
  for (const a of document.querySelectorAll('nav a')) {
    if (a.getAttribute('href') === page) a.classList.add('active');
  }

  const bar = document.getElementById('authBar');
  if (!bar) return;

  // Нэвтэрсэн бол нэр, үүрэг ба "Гарах" товч
  if (loggedIn) {
    const who = document.createElement('span');
    who.textContent = user.username + ' (' + (Auth.roleNames[user.role] || user.role) + ')';
    const out = document.createElement('button');
    out.type = 'button';
    out.className = 'secondary';
    out.textContent = 'Гарах';
    out.addEventListener('click', () => Auth.logout());
    bar.append(who, out);
    return;
  }

  // Нэвтрээгүй: нэрний доор форм, баруун дээд буланд формруу хөтлөх товч
  const heroAuth = document.getElementById('heroAuth');
  if (!heroAuth) return;
  const f = buildAuthForm();
  heroAuth.append(f);
  const focusForm = () => {
    heroAuth.scrollIntoView({ behavior: 'smooth', block: 'center' });
    f.focusFirst();
  };
  Auth.openLogin = focusForm;
  const openBtn = document.createElement('button');
  openBtn.type = 'button';
  openBtn.textContent = 'Нэвтрэх / Бүртгүүлэх';
  openBtn.addEventListener('click', focusForm);
  bar.append(openBtn);
})();