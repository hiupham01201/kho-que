'use strict';
// Kho Quẻ – bước 1: khung app, offline, Tra cứu 5 bộ. Gieo quẻ và Ghi chú làm ở bước sau.

const BO = [
  { ma: 'kinh-dich', ten: 'Kinh Dịch', anh: 'images/kinh-dich/' },
  { ma: 'van-thu', ten: 'Văn Thù', anh: null, rieng: true },
  { ma: 'tarot', ten: 'Tarot', anh: 'images/tarot/' },
  { ma: 'xam-quan-am', ten: 'Xăm Quan Âm', anh: null },
  { ma: 'xam-quan-thanh', ten: 'Xăm Quan Thánh', anh: null },
];
const $ = s => document.querySelector(s);
const view = $('#view');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const khongDau = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();

// ---------- lưu trữ nhỏ trên máy ----------
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} },
};
function idb() {
  return new Promise((ok, err) => {
    const r = indexedDB.open('kho-que', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => ok(r.result);
    r.onerror = () => err(r.error);
  });
}
async function idbGet(k) {
  const db = await idb();
  return new Promise(ok => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => ok(q.result); q.onerror = () => ok(undefined); });
}
async function idbSet(k, v) {
  const db = await idb();
  return new Promise((ok, err) => { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = ok; t.onerror = () => err(t.error); });
}

// ---------- nạp dữ liệu ----------
const cache = {};
async function load(ma) {
  if (cache[ma]) return cache[ma];
  let d;
  if (BO.find(b => b.ma === ma).rieng) d = await idbGet('data:' + ma);
  else d = await (await fetch('data/' + ma + '.json')).json();
  if (d?.anh_nhung) d.muc.forEach(m => { m._anh = d.anh_nhung[m.anh] || null; });
  if (d) cache[ma] = d;
  return d;
}

// ---------- ngôn ngữ ----------
let lang = store.get('lang', 'vi');
const doiLang = () => { lang = lang === 'vi' ? 'en' : 'vi'; store.set('lang', lang); route(); };
const ten = (o) => (o && (o[lang] || o.vi || o.en)) || '';

// ---------- khung màn hình ----------
function frame(title, { back = true, langBtn = false } = {}) {
  $('#title').textContent = title;
  $('#back').style.visibility = back ? 'visible' : 'hidden';
  $('#lang').hidden = !langBtn;
  $('#lang').onclick = doiLang;
  $('#lang').textContent = lang === 'vi' ? 'VIE' : 'ENG';
  window.scrollTo(0, 0);
}
$('#back').onclick = () => history.length > 1 ? history.back() : (location.hash = '#/');

function welcome() {
  frame('Kho Quẻ', { back: false });
  view.innerHTML = `
    <a class="big" href="#/gieo">Gieo quẻ</a>
    <a class="big" href="#/tra-cuu">Tra cứu</a>
    <a class="big" href="#/ghi-chu">Ghi chú</a>`;
}

function sapCo(t) {
  frame(t);
  view.innerHTML = `<p class="note">Phần này sẽ làm ở bước tiếp theo.</p>`;
}

async function chonBo() {
  frame('Tra cứu');
  view.innerHTML = `<input type="search" id="q" placeholder="Tìm trên cả 5 bộ (không cần dấu)">
    <div id="kq">${BO.map(b => `<a class="big" href="#/tra-cuu/${b.ma}">${esc(b.ten)}</a>`).join('')}</div>`;
  const kq = $('#kq'), ban = kq.innerHTML;
  $('#q').oninput = async e => {
    const q = khongDau(e.target.value.trim());
    if (!q) { kq.innerHTML = ban; return; }
    let html = '';
    for (const b of BO) {
      const d = await load(b.ma).catch(() => null);
      if (!d) continue;
      const hit = d.muc.filter(m => m.tk.includes(q)).slice(0, 30);
      if (hit.length) html += `<h2 class="grp">${esc(b.ten)}</h2>` + hit.map(m => dong(b, m)).join('');
    }
    if (khongDau(e.target.value.trim()) === q) kq.innerHTML = html || '<p class="note">Không thấy kết quả.</p>';
  };
}

function nhanText(m) {
  return (m.nhan || []).map(n => typeof n.gia_tri === 'object' ? ten(n.gia_tri) : n.gia_tri).join(' · ');
}
function anhSrc(b, m) { return b.anh && m.anh ? b.anh + m.anh : (m._anh || null); }
function dong(b, m) {
  const a = anhSrc(b, m);
  return `<a class="row" href="#/tra-cuu/${b.ma}/${encodeURIComponent(m.id)}">
    ${a ? `<img src="${esc(a)}" alt="" loading="lazy">` : ''}
    <span class="so">${esc(m.so)}</span>
    <span class="t">${esc(ten(m.ten))}<br><span class="tag">${esc(nhanText(m))}</span></span></a>`;
}

async function nhapRieng(b) {
  view.innerHTML = `<p>Dữ liệu ${esc(b.ten)} không có sẵn trong app vì nội dung còn bản quyền.</p>
    <p>Chọn file <b>${b.ma}.json</b> anh đã lưu trong ứng dụng Tệp để nạp vào máy (chỉ cần làm một lần).</p>
    <input type="file" id="f" accept="application/json,.json"><p id="msg" class="note"></p>`;
  $('#f').onchange = async e => {
    try {
      const d = JSON.parse(await e.target.files[0].text());
      if (d.bo !== b.ma || !Array.isArray(d.muc)) throw new Error('File không đúng bộ ' + b.ten);
      await idbSet('data:' + b.ma, d);
      delete cache[b.ma];
      route();
    } catch (err) { $('#msg').textContent = 'Không nạp được: ' + err.message; }
  };
}

async function danhSach(ma) {
  const b = BO.find(x => x.ma === ma);
  if (!b) return welcome();
  frame(b.ten, { langBtn: ma === 'tarot' || ma === 'van-thu' });
  const d = await load(ma);
  if (!d) return nhapRieng(b);
  view.innerHTML = `<input type="search" id="q" placeholder="Tìm trong ${esc(b.ten)}"><div id="ds"></div>`;
  const ve = q => { $('#ds').innerHTML = d.muc.filter(m => !q || m.tk.includes(q)).map(m => dong(b, m)).join('') || '<p class="note">Không thấy kết quả.</p>'; };
  ve('');
  $('#q').oninput = e => ve(khongDau(e.target.value.trim()));
}

function khoiHtml(k) {
  const vb = Array.isArray(k.van_ban) ? k.van_ban : [k.van_ban];
  const body = k.kieu === 'tho'
    ? `<p class="tho">${esc(vb.join('\n').replace(/\s*\/\s*/g, '\n'))}</p>`
    : vb.map(p => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
  return `<section class="khoi"><h3>${esc(k.tieu_de)}</h3>${body}</section>`;
}

async function chiTiet(ma, id) {
  const b = BO.find(x => x.ma === ma);
  const d = b && await load(ma);
  if (!d) return danhSach(ma);
  const i = d.muc.findIndex(m => m.id === id);
  const m = d.muc[i];
  if (!m) return danhSach(ma);
  const coEn = (d.ngon_ngu || []).includes('en');
  frame(b.ten, { langBtn: coEn });
  const L = coEn && lang === 'en' && m.noi_dung.en ? 'en' : 'vi';
  const ks = m.noi_dung[L] || [];
  const l1 = ks.filter(k => k.lop !== 2), l2 = ks.filter(k => k.lop === 2);
  const a = anhSrc(b, m), truoc = d.muc[i - 1], sau = d.muc[i + 1];
  view.innerHTML = `
    <div class="head">${a ? `<img src="${esc(a)}" alt="">` : ''}
      <h2>${esc(m.so)}. ${esc(ten(m.ten))}</h2><p class="tag">${esc(nhanText(m))}</p></div>
    ${l1.map(khoiHtml).join('')}
    ${l2.length ? `<details><summary>Xem thêm (${l2.length} mục)</summary>${l2.map(khoiHtml).join('')}</details>` : ''}
    <div class="nav">
      ${truoc ? `<a href="#/tra-cuu/${ma}/${encodeURIComponent(truoc.id)}">‹ ${esc(ten(truoc.ten))}</a>` : '<span></span>'}
      ${sau ? `<a href="#/tra-cuu/${ma}/${encodeURIComponent(sau.id)}">${esc(ten(sau.ten))} ›</a>` : '<span></span>'}
    </div>`;
}

// ---------- điều hướng ----------
function route() {
  const p = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
  if (p[0] === 'tra-cuu') {
    if (p[2]) return chiTiet(p[1], p[2]);
    if (p[1]) return danhSach(p[1]);
    return chonBo();
  }
  if (p[0] === 'gieo') return gieoRoute(p[1]);
  if (p[0] === 'ghi-chu') return trangGhiChu(p[1]);
  return welcome();
}
window.addEventListener('hashchange', route);
window.addEventListener('DOMContentLoaded', route);

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').then(r => r.update()).catch(() => {});
let daReload = false;
if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('controllerchange', () => { if (!daReload) { daReload = true; location.reload(); } });
