// Шинэ хуудсуудад нийтлэг API ба DOM туслах функцүүд
async function api(url, options = {}) {
  const headers = {};
  // FormData илгээхэд Content-Type-ийг хөтөч өөрөө тохируулна
  if (!(options.body instanceof FormData)) headers['Content-Type'] = 'application/json';
  const token = Auth.getToken();
  if (token) headers.Authorization = 'Bearer ' + token;
  const res = await fetch(url, { ...options, headers });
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

// Оруулсан файл руу холбоос үүсгэнэ (PDF бол шинэ цонхонд нээнэ, мөн татна)
function fileLink(name, text) {
  const isPdf = /\.pdf$/i.test(name);
  const a = el('a', 'link', text || (isPdf ? 'PDF харах / татах' : 'Файл татах'));
  a.href = '/uploads/' + encodeURIComponent(name);
  a.target = '_blank';
  a.rel = 'noopener';
  return a;
}