const DEFAULT_NATIVE_API = 'http://192.168.137.44:3000'; // мобайл апп ашиглах серверийн хаяг
const API_BASE = (function () {
  let saved = null;
  try { saved = localStorage.getItem('api_base'); } catch (e) {}
  if (window.LEARNLOOP_API_BASE) return window.LEARNLOOP_API_BASE;
  if (saved) return saved;
  const cap = window.Capacitor;
  const native = Boolean(cap && cap.isNativePlatform && cap.isNativePlatform());
  return native ? DEFAULT_NATIVE_API : location.origin;
})();
function resolveUrl(url) {
  if (!url) return API_BASE;
  if (/^https?:\/\//i.test(url)) return url;
  return API_BASE + (url.startsWith('/') ? url : '/' + url);
}

// Шинэ хүсэлтүүдэд нийтлэг API ба DOM туслах функцүүд
async function api(url, options = {}) {
  const headers = {};
  // FormData илгээхэд Content-Type-ийг хөтөч өөрөө тохируулна
  if (!(options.body instanceof FormData)) headers['Content-Type'] = 'application/json';
  const token = Auth.getToken();
  if (token) headers.Authorization = 'Bearer ' + token;
  const res = await fetch(resolveUrl(url), { ...options, headers });
  let data = null;
  try { data = await res.json(); } catch (e) { /* хариу JSON биш байж болно */ }
  if (res.status === 401 && token) Auth.logout();
  if (!res.ok) throw new Error((data && data.error) || 'Серверийн алдаа (' + res.status + ')');
  return data;
}

// Элемент үүсгэнэ (textContent ашигласан тул аюулгүй)
function el(tag, className, text) {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (text !== undefined) e.textContent = text;
  return e;
}

function fileLink(name, text) {
  const isPdf = /\.pdf$/i.test(name);
  const a = el('a', 'link', text || (isPdf ? 'PDF харах / татах' : 'Файл татах'));
  a.href = '#';
  a.addEventListener('click', async (e) => {
    e.preventDefault();
    try {
      const token = Auth.getToken();
      const res = await fetch(API_BASE + '/api/files/' + encodeURIComponent(name), {
        headers: token ? { Authorization: 'Bearer ' + token } : {}
      });
      if (!res.ok) {
        let msg = 'Файл нээж чадсангүй (' + res.status + ')';
        try { msg = (await res.json()).error || msg; } catch (x) {}
        throw new Error(msg);
      }
      const url = URL.createObjectURL(await res.blob());
      if (/\.(pdf|png|jpe?g)$/i.test(name)) {
        window.open(url, '_blank');
      } else {
        const d = document.createElement('a');
        d.href = url;
        d.download = name;
        document.body.append(d);
        d.click();
        d.remove();
      }
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (err) {
      alert(err.message);
    }
  });
  return a;
}

// Төлвийн шошго (badge) үүсгэнэ. kind: ok | warn | danger | info | (хоосон = саарал)
function badge(text, kind) {
  return el('span', 'badge' + (kind ? ' ' + kind : ''), text);
}

// Хэд хэдэн шошгыг нэг мөрөнд цуглуулна. items: [[текст, kind], ...]
function badgeRow(items) {
  const row = el('div', 'badges');
  for (const [text, kind] of items) row.append(badge(text, kind));
  return row;
}

// Хуудас бүрт ижил "← Буцах" товч байрлуулна.
// Хуудсанд өөрийн буцах холбоос (a.back эсвэл #backLink) байвал түүнийг ижил хэлбэр, ижил байрлалд аваачна
(function unifyBackButton() {
  const page = location.pathname.split('/').pop() || 'index.html';
  if (page === 'index.html') return;
  const main = document.querySelector('main');
  if (!main || main.querySelector('.back-row')) return;

  let a = main.querySelector('#backLink, a.back');
  if (a) {
    a.classList.add('back');
  } else {
    a = el('a', 'back');
    a.href = 'index.html';
    a.addEventListener('click', (e) => {
      e.preventDefault();
      if (history.length > 1 && document.referrer.startsWith(location.origin)) history.back();
      else location.assign('index.html');
    });
  }
  a.textContent = '<< Буцах';

  const row = el('div', 'back-row');
  row.append(a);
  main.prepend(row);
})();