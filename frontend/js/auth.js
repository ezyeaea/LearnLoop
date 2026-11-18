// Нэвтрэлтийн төлөв, нэвтрэх, бүртгүүлэх, гарах
const Auth = {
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
  // Token устгаад хуудсыг дахин ачаална
  logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    location.reload();
  }
};

(function initAuthUi() {
  const bar = document.getElementById('authBar');
  const panel = document.getElementById('authPanel');
  const form = document.getElementById('authForm');
  const user = Auth.getUser();
  if (!bar) return;

  // Нэвтэрсэн бол нэр ба "Гарах" товч харуулж, форм нууна
  if (Auth.getToken() && user) {
    if (panel) panel.hidden = true;
    bar.textContent = 'Нэвтэрсэн: ' + user.username + ' (' + user.role + ')';
    const out = document.createElement('button');
    out.type = 'button';
    out.textContent = 'Гарах';
    out.addEventListener('click', () => Auth.logout());
    bar.append(out);
    return;
  }

  // Нэвтрэх форм байхгүй хуудсанд зөвхөн сануулга харуулна
  if (!form) {
    bar.textContent = 'Нэвтрээгүй байна. Нүүр хуудаснаас нэвтэрнэ үү.';
    return;
  }

  const userEl = document.getElementById('authUser');
  const passEl = document.getElementById('authPass');
  const errEl = document.getElementById('authError');

  // Нэвтрэх эсвэл бүртгүүлэх хүсэлт илгээнэ
  async function send(path, username, password) {
    const res = await fetch('/api/' + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    let data = null;
    try { data = await res.json(); } catch (e) { /* JSON биш байж болно */ }
    if (!res.ok) throw new Error((data && data.error) || 'Серверийн алдаа (' + res.status + ')');
    return data;
  }

  // Client талын шалгалт
  function check(username, password) {
    if (!username) return 'Нэвтрэх нэрээ бичнэ үү';
    if (!password) return 'Нууц үгээ бичнэ үү';
    return '';
  }

  async function login() {
    const data = await send('login', userEl.value.trim(), passEl.value);
    Auth.save(data.token, data.user);
    location.reload();
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errEl.textContent = check(userEl.value.trim(), passEl.value);
    if (errEl.textContent) return;
    try { await login(); } catch (err) { errEl.textContent = err.message; }
  });

  document.getElementById('registerBtn').addEventListener('click', async () => {
    errEl.textContent = check(userEl.value.trim(), passEl.value);
    if (errEl.textContent) return;
    try {
      await send('register', userEl.value.trim(), passEl.value);
      await login();
    } catch (err) { errEl.textContent = err.message; }
  });
})();