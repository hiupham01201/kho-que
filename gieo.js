'use strict';
// Kho Quẻ – bước 2: Gieo quẻ cho 5 bộ. Ngẫu nhiên dùng crypto.getRandomValues.

function rnd(n) { // số nguyên 0..n-1, không lệch
  const a = new Uint32Array(1), max = Math.floor(0x100000000 / n) * n;
  do crypto.getRandomValues(a); while (a[0] >= max);
  return a[0] % n;
}
const lk = (ma, m) => `#/tra-cuu/${ma}/${encodeURIComponent(m.id)}`;
const btn = (id, t) => `<button class="big" id="${id}">${t}</button>`;
let phien = null; // trạng thái lần gieo đang mở (để bước Ghi chú lưu lại)

function gieoRoute(ma) {
  if (!ma) {
    frame('Gieo quẻ');
    view.innerHTML = BO.map(b => `<a class="big" href="#/gieo/${b.ma}">${esc(b.ten)}</a>`).join('');
    return;
  }
  const b = BO.find(x => x.ma === ma);
  if (!b) return welcome();
  phien = null;
  frame('Gieo · ' + b.ten, { langBtn: ma === 'tarot' || ma === 'van-thu' });
  ({ 'kinh-dich': gieoKD, 'van-thu': gieoVT, 'tarot': gieoTarot, 'xam-quan-am': gieoXam, 'xam-quan-thanh': gieoXam })[ma](b);
}

function cauHoi() {
  return `<input type="search" id="ch" placeholder="Câu hỏi (không bắt buộc)" value="${esc(phien?.cau_hoi || '')}">`;
}
const layCauHoi = () => ($('#ch')?.value || '').trim();

// ---------- Kinh Dịch: 3 đồng xu × 6 hào ----------
const TEN_HAO = { 6: 'Lão âm (động)', 7: 'Thiếu dương', 8: 'Thiếu âm', 9: 'Lão dương (động)' };
const VACH = { 6: '▬ ▬ ✕', 7: '▬▬▬', 8: '▬ ▬', 9: '▬▬▬ ○' };

async function gieoKD(b) {
  const d = await load(b.ma);
  let hao = [];
  const ve = () => {
    view.innerHTML = cauHoi() + `
      <p class="note">Gieo 3 đồng xu cho từng hào, từ hào 1 (dưới) lên hào 6. Ngửa = 3, sấp = 2.</p>
      <div id="hao">${hao.map((v, i) => `<div class="row"><span class="so">${i + 1}</span><span class="t">${VACH[v]} &nbsp; ${v} · ${TEN_HAO[v]}</span></div>`).reverse().join('')}</div>
      ${hao.length < 6 ? btn('g1', `Gieo hào ${hao.length + 1}`) + btn('g6', 'Gieo hết các hào còn lại') : btn('xem', 'Xem quẻ')}
      ${hao.length ? btn('lai', 'Gieo lại từ đầu') : ''}
      <details><summary>Nhập tay kết quả gieo thật</summary>
        ${[1, 2, 3, 4, 5, 6].map(i => `<p>Hào ${i}: <select id="h${i}">${[7, 8, 9, 6].map(v => `<option value="${v}">${v} · ${TEN_HAO[v]}</option>`).join('')}</select></p>`).join('')}
        ${btn('tay', 'Xem quẻ theo số đã nhập')}</details>`;
    const xu = () => [0, 1, 2].reduce(s => s + (rnd(2) ? 3 : 2), 0);
    const ch = layCauHoi;
    $('#g1') && ($('#g1').onclick = () => { phien = { cau_hoi: ch() }; hao.push(xu()); ve(); });
    $('#g6') && ($('#g6').onclick = () => { phien = { cau_hoi: ch() }; while (hao.length < 6) hao.push(xu()); ve(); });
    $('#lai') && ($('#lai').onclick = () => { hao = []; ve(); });
    $('#xem') && ($('#xem').onclick = () => ketQuaKD(d, hao, 'ngau-nhien', ch()));
    $('#tay').onclick = () => ketQuaKD(d, [1, 2, 3, 4, 5, 6].map(i => +$('#h' + i).value), 'nhap-tay', ch());
  };
  ve();
}

function ketQuaKD(d, hao, cach, cau_hoi) {
  const chinh = hao.map(v => (v === 7 || v === 9) ? '1' : '0').join('');
  const bien = hao.map(v => v === 9 ? '0' : v === 6 ? '1' : (v === 7 ? '1' : '0')).join('');
  const dong = hao.map((v, i) => (v === 6 || v === 9) ? i + 1 : 0).filter(Boolean);
  const q = d.muc.find(m => m.gieo.hao === chinh), qb = dong.length ? d.muc.find(m => m.gieo.hao === bien) : null;
  phien = { bo: 'kinh-dich', cach, cau_hoi, ket_qua: [{ id: q.id, hao: hao, hao_dong: dong, bien: qb?.id || null }] };
  const ks = q.noi_dung.vi.filter(k => k.lop === 1);
  const haoKs = ks.filter(k => k.ma === 'hao');
  frame('Kết quả · Kinh Dịch');
  view.innerHTML = `
    ${cau_hoi ? `<p class="note">Câu hỏi: ${esc(cau_hoi)}</p>` : ''}
    <div class="head"><img src="images/kinh-dich/${esc(q.anh)}" alt="" style="max-width:40%">
      <h2>${q.so}. ${esc(ten(q.ten))}</h2>
      <p class="tag">${dong.length ? 'Hào động: ' + dong.join(', ') : 'Không có hào động'}</p></div>
    ${ks.filter(k => k.ma !== 'hao').map(khoiHtml).join('')}
    ${dong.map(i => haoKs[i - 1] ? khoiHtml({ ...haoKs[i - 1], tieu_de: '★ ' + haoKs[i - 1].tieu_de + ' (động)' }) : '').join('')}
    <p><a href="${lk('kinh-dich', q)}">Đọc toàn bộ quẻ ${esc(ten(q.ten))} ›</a></p>
    ${qb ? `<h3>Quẻ biến</h3><div class="head"><img src="images/kinh-dich/${esc(qb.anh)}" alt="" style="max-width:30%">
      <p><a href="${lk('kinh-dich', qb)}">${qb.so}. ${esc(ten(qb.ten))} ›</a></p></div>` : ''}
    ${nutCuoi('kinh-dich')}`;
  ganNutCuoi('kinh-dich');
}

// ---------- Văn Thù: xúc xắc 2 lần ----------
async function gieoVT(b) {
  const d = await load(b.ma);
  if (!d) return nhapRieng(b);
  const mat = Object.entries(d.cach_gieo.mat).sort((a, c) => a[1] - c[1]); // [[DHI,1],…]
  view.innerHTML = cauHoi() + `
    <p class="note">Gieo xúc xắc 2 lần. Mặt: ${mat.map(([a, n]) => `${n} = ${a}`).join(', ')}.</p>
    ${btn('g', 'Gieo 2 lần')}
    <details><summary>Nhập tay kết quả gieo thật</summary>
      ${[1, 2].map(i => `<p>Lần ${i}: <select id="x${i}">${mat.map(([a, n]) => `<option value="${n}">${a}</option>`).join('')}</select></p>`).join('')}
      ${btn('tay', 'Xem quẻ')}</details>`;
  const xem = (a, c, cach) => {
    const q = d.muc.find(m => m.gieo.xx === `${a}-${c}`);
    phien = { bo: 'van-thu', cach, cau_hoi: layCauHoi(), ket_qua: [{ id: q.id, xx: `${a}-${c}` }] };
    ketQuaMot(b, q, `Gieo: ${q.gieo.am}`);
  };
  $('#g').onclick = () => xem(rnd(6) + 1, rnd(6) + 1, 'ngau-nhien');
  $('#tay').onclick = () => xem(+$('#x1').value, +$('#x2').value, 'nhap-tay');
}

// ---------- Xăm: rút số + xin keo 1 lần ----------
const KEO = { thanh: 'Keo thánh (một sấp một ngửa) – được', cuoi: 'Keo cười (hai ngửa)', am: 'Keo âm (hai sấp)' };
async function gieoXam(b) {
  const d = await load(b.ma);
  view.innerHTML = cauHoi() + `
    <p class="note">Rút một số từ 1 đến ${d.muc.length}, sau đó xin keo một lần.</p>
    ${btn('g', 'Rút xăm')}
    <p>Hoặc nhập số xăm đã xin: <input type="number" id="so" min="1" max="${d.muc.length}" style="width:90px"></p>
    ${btn('tay', 'Xem xăm theo số')}`;
  const keo = (q, cach) => {
    const ch = layCauHoi();
    frame('Xin keo · ' + b.ten);
    view.innerHTML = `<div class="head"><h2>Xăm số ${q.so}</h2><p class="note">Xin keo một lần để xác nhận.</p></div>
      ${btn('k', 'Xin keo')}<p class="note">hoặc chọn kết quả keo thật:</p>
      ${Object.entries(KEO).map(([k, t]) => `<button class="big" data-k="${k}">${t}</button>`).join('')}`;
    const xong = k => {
      phien = { bo: b.ma, cach, cau_hoi: ch, ket_qua: [{ id: q.id, keo: k }] };
      ketQuaMot(b, q, KEO[k]);
    };
    $('#k').onclick = () => { const a = rnd(2), c = rnd(2); xong(a !== c ? 'thanh' : a ? 'cuoi' : 'am'); };
    view.querySelectorAll('[data-k]').forEach(x => x.onclick = () => xong(x.dataset.k));
  };
  $('#g').onclick = () => keo(d.muc[rnd(d.muc.length)], 'ngau-nhien');
  $('#tay').onclick = () => { const q = d.muc.find(m => m.so === +$('#so').value); if (q) keo(q, 'nhap-tay'); };
}

// ---------- Tarot: kiểu trải từ file cấu hình ----------
async function gieoTarot(b) {
  const d = await load(b.ma);
  const cf = await (await fetch('data/tarot-trai-bai.json')).json();
  let nguoc = store.get('tarot-nguoc', '1') === '1';
  view.innerHTML = cauHoi() + `
    <p><label><input type="checkbox" id="ng" ${nguoc ? 'checked' : ''}> Có lá ngược</label></p>
    ${cf.kieu.map(k => `<button class="big" data-k="${esc(k.ma)}">${esc(k.ten)}</button>`).join('')}`;
  $('#ng').onchange = e => { nguoc = e.target.checked; store.set('tarot-nguoc', nguoc ? '1' : '0'); };
  view.querySelectorAll('[data-k]').forEach(x => x.onclick = () => {
    const kieu = cf.kieu.find(k => k.ma === x.dataset.k);
    const bo = d.muc.map(m => m);
    for (let i = bo.length - 1; i > 0; i--) { const j = rnd(i + 1); [bo[i], bo[j]] = [bo[j], bo[i]]; }
    phien = { bo: 'tarot', cach: 'ngau-nhien', kieu: kieu.ma, cau_hoi: layCauHoi(), ket_qua: [] };
    const boc = n => { for (let i = 0; i < n && bo.length; i++) phien.ket_qua.push({ id: bo.pop().id, nguoc: nguoc && rnd(2) === 1, vi_tri: phien.ket_qua.length + 1 }); };
    boc(kieu.dau);
    banTarot(b, d, kieu, boc, () => bo.length);
  });
}

function banTarot(b, d, kieu, boc, con) {
  frame('Kết quả · Tarot', { langBtn: true });
  const L = lang === 'en' ? 'en' : 'vi';
  view.innerHTML = `${phien.cau_hoi ? `<p class="note">Câu hỏi: ${esc(phien.cau_hoi)}</p>` : ''}
    <p class="tag">${esc(kieu.ten)} · ${phien.ket_qua.length} lá</p>
    ${phien.ket_qua.map((r, i) => {
      const m = d.muc.find(x => x.id === r.id), ks = m.noi_dung[L] || m.noi_dung.vi;
      const nghia = ks.find(k => k.ma === (r.nguoc ? 'nguoc' : 'xuoi'));
      return `<section class="card" style="border-top:1px solid #ddd;padding-top:12px">
        <div class="head"><img src="images/tarot/${esc(m.anh)}" alt="" style="max-height:220px;${r.nguoc ? 'transform:rotate(180deg)' : ''}">
        <h2>${kieu.vi_tri?.[i] ? esc(kieu.vi_tri[i]) + ': ' : (i + 1) + '. '}${esc(ten(m.ten))}${r.nguoc ? ' (ngược)' : ''}</h2></div>
        ${nghia ? khoiHtml(nghia) : ''}<p><a href="${lk('tarot', m)}">Đọc toàn bộ lá ›</a></p></section>`;
    }).join('')}
    ${kieu.them && con() ? btn('them', 'Bốc thêm 1 lá') : ''}
    ${nutCuoi('tarot', 'Thoát trải bài')}`;
  $('#them') && ($('#them').onclick = () => { boc(1); banTarot(b, d, kieu, boc, con); window.scrollTo(0, document.body.scrollHeight); });
  $('#lang').onclick = () => { lang = lang === 'vi' ? 'en' : 'vi'; store.set('lang', lang); banTarot(b, d, kieu, boc, con); };
  ganNutCuoi('tarot');
}

// ---------- kết quả chung ----------
function ketQuaMot(b, q, ghi) {
  frame('Kết quả · ' + b.ten, { langBtn: b.ma === 'van-thu' });
  const L = lang === 'en' && q.noi_dung.en ? 'en' : 'vi';
  const ks = q.noi_dung[L] || [];
  view.innerHTML = `${phien.cau_hoi ? `<p class="note">Câu hỏi: ${esc(phien.cau_hoi)}</p>` : ''}
    <div class="head">${anhSrc(b, q) ? `<img src="${esc(anhSrc(b, q))}" alt="">` : ''}
      <h2>${esc(q.so)}. ${esc(ten(q.ten))}</h2><p class="tag">${esc(ghi)} · ${esc(nhanText(q))}</p></div>
    ${ks.filter(k => k.lop !== 2).map(khoiHtml).join('')}
    ${ks.some(k => k.lop === 2) ? `<details><summary>Xem thêm</summary>${ks.filter(k => k.lop === 2).map(khoiHtml).join('')}</details>` : ''}
    ${nutCuoi(b.ma)}`;
  $('#lang').onclick = () => { lang = lang === 'vi' ? 'en' : 'vi'; store.set('lang', lang); ketQuaMot(b, q, ghi); };
  ganNutCuoi(b.ma);
}

function nutCuoi(ma, chuThoat) {
  return `<div style="margin-top:24px">${btn('luu', 'Lưu vào ghi chú')}${btn('moi', chuThoat || 'Gieo lại')}</div>`;
}
function ganNutCuoi(ma) {
  $('#moi').onclick = () => { phien = null; location.hash === '#/gieo/' + ma ? gieoRoute(ma) : (location.hash = '#/gieo/' + ma); };
  $('#luu').onclick = () => typeof luuGhiChu === 'function' ? luuGhiChu(phien) : alertNote();
}
function alertNote() { const p = document.createElement('p'); p.className = 'note'; p.textContent = 'Phần Ghi chú sẽ làm ở bước 3.'; $('#luu').after(p); }
