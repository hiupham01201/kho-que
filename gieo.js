'use strict';
// Kho Quẻ – Gieo quẻ cho 5 bộ. Ngẫu nhiên dùng crypto.getRandomValues.

function rnd(n) { // số nguyên 0..n-1, không lệch
  const a = new Uint32Array(1), max = Math.floor(0x100000000 / n) * n;
  do crypto.getRandomValues(a); while (a[0] >= max);
  return a[0] % n;
}
const lk = (ma, m) => `#/tra-cuu/${ma}/${encodeURIComponent(m.id)}`;
const btn = (id, t, cls = '') => `<button class="big ${cls}" id="${id}">${t}</button>`;
const TANG = { AH: 'ཨ', RA: 'ར', PA: 'པ', TSA: 'ཙ', NA: 'ན', DHI: 'དྷཱི' }; // âm thần chú Văn Thù, chữ Tạng
const dieHtml = (a, nho) => `<div class="die${nho ? ' nho' : ''}${a === 'DHI' ? ' dai' : ''}" aria-label="${a}"><span>${TANG[a]}</span></div>`;
// căn chữ Tạng vào chính giữa ô theo nét chữ thật (font Tạng có khoảng trống trên/dưới rất lớn)
function canhChu() {
  const ctx = document.createElement('canvas').getContext('2d');
  view.querySelectorAll('.die span').forEach(sp => {
    const cs = getComputedStyle(sp), L = parseFloat(cs.fontSize);
    ctx.font = `${cs.fontSize} ${cs.fontFamily}`;
    const m = ctx.measureText(sp.textContent);
    if (!m.fontBoundingBoxAscent) return;
    const base = (L - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + m.fontBoundingBoxAscent;
    const giua = base + (m.actualBoundingBoxDescent - m.actualBoundingBoxAscent) / 2;
    const ngang = (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2 - m.width / 2;
    sp.style.transform = `translate(${-ngang}px, ${L / 2 - giua}px)`;
  });
}
document.fonts?.ready.then(() => canhChu());
const nghi = ms => new Promise(r => setTimeout(r, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : ms));
const khoa = () => view.querySelectorAll('button').forEach(x => x.disabled = true);
let phien = null; // lần gieo đang mở (để lưu vào ghi chú)

function gieoRoute(ma) {
  if (!ma) {
    frame('Gieo quẻ');
    view.innerHTML = `<nav class="menu" style="margin-top:20px">${BO.map(b => `<a href="#/gieo/${b.ma}"><span class="t">${esc(b.ten)}<small>${esc(b.mo)}</small></span><span class="chev">›</span></a>`).join('')}<a href="#/gieo/bat-tu"><span class="t">Bát tự · Ngũ hành<small>Lập tứ trụ từ ngày giờ sinh</small></span><span class="chev">›</span></a></nav>`;
    return;
  }
  const b = BO.find(x => x.ma === ma);
  if (!b) return welcome();
  phien = null;
  frame('Gieo · ' + b.ten, { langBtn: ma === 'van-thu' });
  ({ 'kinh-dich': gieoKD, 'van-thu': gieoVT, 'tarot': gieoTarot, 'xam-quan-am': gieoXam, 'xam-quan-thanh': gieoXam })[ma](b);
}

function cauHoi() {
  return `<h3>Câu hỏi</h3><input type="text" id="ch" placeholder="Điều muốn hỏi (không bắt buộc)" value="${esc(phien?.cau_hoi || '')}">`;
}
const layCauHoi = () => ($('#ch')?.value || '').trim();
const cauHoiDong = () => phien?.cau_hoi ? `<p class="center" style="margin:0;font-style:italic;color:var(--muted)">“${esc(phien.cau_hoi)}”</p>` : '';

// ---------- Kinh Dịch: 3 đồng xu × 6 hào ----------
const TEN_HAO = { 6: 'Lão âm · động', 7: 'Thiếu dương', 8: 'Thiếu âm', 9: 'Lão dương · động' };

async function gieoKD(b) {
  const d = await load(b.ma);
  let hao = [], xuCuoi = null;
  const ve = (moi = 0) => {
    const ch = layCauHoi() || phien?.cau_hoi || '';
    phien = { cau_hoi: ch };
    view.innerHTML = cauHoi() + `
      <div class="coins" id="coins">${(xuCuoi || [0, 0, 0]).map(x => xuCuoi ? `<div class="coin ${x === 2 ? 's' : ''}${moi ? ' dap' : ''}">${x === 3 ? 'Ngửa' : 'Sấp'}</div>` : '<div class="coin cho"></div>').join('')}</div>
      <p class="center tag" style="margin:0 0 14px">${xuCuoi ? `${xuCuoi.join(' + ')} = ${hao.at(-1)} · ${TEN_HAO[hao.at(-1)]}` : 'Ngửa = 3, sấp = 2. Gieo từ hào 1 (dưới) lên.'}</p>
      <div style="border-top:1px solid var(--rule)">${[6, 5, 4, 3, 2, 1].map(n => {
        const v = hao[n - 1];
        if (!v) return `<div class="haorow cho"><span class="n">Hào ${n}</span><span class="line n"><i></i><i></i></span><span>chưa gieo</span></div>`;
        const y = v === 7 || v === 9, dg = v === 6 || v === 9;
        return `<div class="haorow${dg ? ' d' : ''}${n > hao.length - moi ? ' moi' : ''}"><span class="n">Hào ${n}</span><span class="line ${y ? 'y' : 'n'}"><i></i>${y ? '' : '<i></i>'}</span><span>${v} · ${TEN_HAO[v]}</span></div>`;
      }).join('')}</div>
      <div style="margin-top:18px">${hao.length < 6 ? btn('g1', `Gieo hào ${hao.length + 1}`) : btn('xem', 'Xem quẻ')}
      <div class="btnrow">${hao.length < 6 ? btn('g6', 'Gieo hết') : ''}${hao.length ? btn('lai', 'Gieo lại') : ''}</div></div>
      <details><summary>Nhập tay kết quả gieo thật</summary>
        ${[1, 2, 3, 4, 5, 6].map(i => `<p class="haorow" style="justify-content:space-between">Hào ${i} <select id="h${i}">${[7, 8, 9, 6].map(v => `<option value="${v}">${v} · ${TEN_HAO[v]}</option>`).join('')}</select></p>`).join('')}
        ${btn('tay', 'Xem quẻ theo số đã nhập', 'primary')}</details>`;
    const xu = () => { xuCuoi = [0, 1, 2].map(() => rnd(2) ? 3 : 2); return xuCuoi.reduce((a, c) => a + c, 0); };
    const tung = async () => { // 3 đồng xu tung lên, xoay rồi rơi xuống
      khoa();
      $('#coins').innerHTML = '<div class="coin lat"></div><div class="coin lat"></div><div class="coin lat"></div>';
      await nghi(950);
    };
    $('#g1') && ($('#g1').onclick = async () => { await tung(); hao.push(xu()); ve(1); });
    $('#g6') && ($('#g6').onclick = async () => {
      while (hao.length < 6) { await tung(); hao.push(xu()); ve(1); await nghi(350); }
    });
    $('#lai') && ($('#lai').onclick = () => { hao = []; xuCuoi = null; ve(); });
    $('#xem') && ($('#xem').onclick = () => ketQuaKD(d, hao, 'ngau-nhien', layCauHoi()));
    $('#tay').onclick = () => ketQuaKD(d, [1, 2, 3, 4, 5, 6].map(i => +$('#h' + i).value), 'nhap-tay', layCauHoi());
  };
  ve();
}

function ketQuaKD(d, hao, cach, cau_hoi) {
  const chinh = hao.map(v => (v === 7 || v === 9) ? '1' : '0').join('');
  const bien = hao.map(v => (v === 7 || v === 6) ? '1' : '0').join('');
  const dong = hao.map((v, i) => (v === 6 || v === 9) ? i + 1 : 0).filter(Boolean);
  const q = d.muc.find(m => m.gieo.hao === chinh), qb = dong.length ? d.muc.find(m => m.gieo.hao === bien) : null;
  phien = { bo: 'kinh-dich', cach, cau_hoi, ket_qua: [{ id: q.id, hao: hao, hao_dong: dong, bien: qb?.id || null }] };
  const ks = q.noi_dung.vi.filter(k => k.lop === 1);
  const haoKs = ks.filter(k => k.ma === 'hao');
  frame('Kết quả · Kinh Dịch');
  view.innerHTML = `${cauHoiDong()}
    ${headHtml({ ma: 'kinh-dich' }, q, ks, `<span class="tag">${dong.length ? 'Hào động: ' + dong.join(', ') : 'Không có hào động'}</span>`, dong)}
    ${ks.filter(k => k.ma !== 'hao').map(khoiHtml).join('')}
    ${dong.map(i => haoKs[i - 1] ? khoiHtml({ ...haoKs[i - 1], tieu_de: haoKs[i - 1].tieu_de + ' · động', _dong: true }) : '').join('')}
    ${qb ? `<h3>Quẻ biến</h3><a class="row" href="${lk('kinh-dich', qb)}"><span class="so">${qb.so}</span>${hexHtml(qb.gieo.hao, 'sm')}<span class="t">${esc(ten(qb.ten))}</span><span class="chev">›</span></a>` : ''}
    <div class="nav"><a href="${lk('kinh-dich', q)}">Đọc toàn bộ quẻ ${esc(ten(q.ten))} ›</a></div>
    ${nutCuoi('kinh-dich')}`;
  ganNutCuoi('kinh-dich');
}

// ---------- Văn Thù: xúc xắc 2 lần ----------
async function gieoVT(b) {
  const d = await load(b.ma);
  if (!d) return nhapRieng(b);
  const mat = Object.entries(d.cach_gieo.mat).sort((a, c) => a[1] - c[1]); // [[DHI,1],…]
  view.innerHTML = cauHoi() + `
    <div class="dice" style="margin-top:22px">${mat.map(([a]) => dieHtml(a, true)).join('')}</div>
    <p class="center tag">Sáu mặt xúc xắc: ${mat.map(([a, n]) => `${n} ${a}`).join(' · ')}</p>
    <div style="margin-top:18px">${btn('g', 'Gieo 2 lần')}</div>
    <details><summary>Nhập tay kết quả gieo thật</summary>
      ${[1, 2].map(i => `<p class="haorow" style="justify-content:space-between">Lần ${i} <select id="x${i}">${mat.map(([a, n]) => `<option value="${n}">${TANG[a]} ${a}</option>`).join('')}</select></p>`).join('')}
      ${btn('tay', 'Xem quẻ', 'primary')}</details>`;
  const ten6 = Object.fromEntries(mat.map(([a, n]) => [n, a]));
  const xem = (a, c, cach) => {
    const q = d.muc.find(m => m.gieo.xx === `${a}-${c}`);
    phien = { bo: 'van-thu', cach, cau_hoi: layCauHoi(), ket_qua: [{ id: q.id, xx: `${a}-${c}` }] };
    ketQuaMot(b, q, `<div class="dice">${[a, c].map(n => dieHtml(ten6[n])).join('')}</div>`, 'tren');
  };
  canhChu();
  $('#g').onclick = async () => { // 2 lần lắc xúc xắc, mặt chữ đổi liên tục rồi dừng
    khoa();
    const kq = [rnd(6) + 1, rnd(6) + 1], ten = Object.keys(TANG);
    const hop = document.createElement('div'); hop.className = 'dice'; hop.innerHTML = dieHtml('AH') + dieHtml('AH');
    $('#g').before(hop); hop.scrollIntoView({ block: 'center', behavior: 'smooth' });
    const o = [...hop.children];
    for (let lan = 0; lan < 2; lan++) {
      o[lan].classList.add('lac');
      const t = setInterval(() => { o[lan].firstChild.textContent = TANG[ten[rnd(6)]]; o[lan].classList.toggle('dai', false); }, 90);
      await nghi(900); clearInterval(t);
      const a = ten6[kq[lan]]; o[lan].outerHTML = dieHtml(a).replace('class="die', 'class="die dung'); o[lan] = hop.children[lan];
      canhChu(); await nghi(350);
    }
    await nghi(400);
    xem(kq[0], kq[1], 'ngau-nhien');
  };
  $('#tay').onclick = () => xem(+$('#x1').value, +$('#x2').value, 'nhap-tay');
}

// ---------- Xăm: rút số + xin keo 1 lần ----------
const KEO = { thanh: ['Keo thánh', 'Một sấp một ngửa · được', ['s', '']], cuoi: ['Keo cười', 'Hai ngửa', ['', '']], am: ['Keo âm', 'Hai sấp', ['s', 's']] };
async function gieoXam(b) {
  const d = await load(b.ma);
  view.innerHTML = cauHoi() + `
    <p class="note" style="margin-top:18px">Rút một số từ 1 đến ${d.muc.length}, sau đó xin keo một lần.</p>
    ${btn('g', 'Rút xăm')}
    <h3>Hoặc nhập số xăm đã xin</h3>
    <div class="btnrow"><input type="number" id="so" min="1" max="${d.muc.length}" inputmode="numeric" placeholder="Số xăm">${btn('tay', 'Xem xăm')}</div>`;
  const keo = (q, cach) => {
    const ch = layCauHoi();
    phien = { cau_hoi: ch };
    frame('Xin keo · ' + b.ten);
    const ve = k => {
      view.innerHTML = `${cauHoiDong()}<p class="center tag" style="margin-top:16px">Đã rút được</p>
        <div class="xamso${k ? '' : ' hien'}">Xăm số<b>${q.so}</b></div>
        <p class="center" style="margin:10px 0 0">Xin keo một lần để xác nhận quẻ.</p>
        <div class="keo">${(k ? KEO[k][2] : ['', '']).map((c, i) => `<span class="${c}${k ? ' roi' : ''}" style="${k ? '' : 'opacity:.35'}">${k ? (c ? 'Sấp' : 'Ngửa') : ''}</span>`).join('')}</div>
        ${k ? `<p class="center" style="margin:6px 0 0;font-size:20px;font-weight:600">${KEO[k][0]}</p><p class="center tag" style="margin:0">${KEO[k][1]}</p>
          <div style="margin-top:22px">${btn('xemx', 'Xem xăm', 'primary')}</div>`
        : `<div style="margin-top:22px">${btn('k', 'Xin keo')}</div><p class="center tag">hoặc chọn kết quả keo thật</p>
          <div class="btnrow">${Object.entries(KEO).map(([kk, t]) => `<button class="big" data-k="${kk}">${t[0].replace('Keo ', '')}</button>`).join('')}</div>`}`;
      if (k) $('#xemx').onclick = () => { phien = { bo: b.ma, cach, cau_hoi: ch, ket_qua: [{ id: q.id, keo: k }] }; ketQuaMot(b, q, `<span class="badge">${KEO[k][0]}</span>`); };
      else {
        $('#k').onclick = async () => { // tung 2 đồng keo
          khoa(); view.querySelectorAll('.keo span').forEach((x, i) => { x.style.opacity = 1; x.classList.add('tung' + i); });
          await nghi(1000);
          const a = rnd(2), c = rnd(2); ve(a !== c ? 'thanh' : a ? 'cuoi' : 'am');
        };
        view.querySelectorAll('[data-k]').forEach(x => x.onclick = () => ve(x.dataset.k));
      }
    };
    ve(null);
  };
  $('#g').onclick = async () => { // lắc ống xăm, một thẻ nhảy ra
    khoa();
    const q = d.muc[rnd(d.muc.length)];
    const o = document.createElement('div'); o.className = 'ongxam';
    o.innerHTML = '<div class="que"></div><div class="que"></div><div class="que"></div><div class="que"></div><div class="que"></div><div class="que ra"></div><div class="ong"></div>';
    $('#g').before(o); o.scrollIntoView({ block: 'center', behavior: 'smooth' });
    o.classList.add('lac'); await nghi(1300); o.classList.remove('lac'); o.classList.add('nhay'); await nghi(700);
    keo(q, 'ngau-nhien');
  };
  $('#tay').onclick = () => { const q = d.muc.find(m => m.so === +$('#so').value); if (q) keo(q, 'nhap-tay'); };
}

// ---------- Tarot: kiểu trải từ file cấu hình ----------
async function gieoTarot(b) {
  const d = await load(b.ma);
  const cf = await (await fetch('data/tarot-trai-bai.json')).json();
  let nguoc = store.get('tarot-nguoc', '1') === '1';
  view.innerHTML = cauHoi() + `
    <p style="margin:18px 0"><label><input type="checkbox" id="ng" ${nguoc ? 'checked' : ''}> Có lá ngược</label></p>
    ${cf.kieu.map((k, i) => `<button class="big ${i ? '' : 'primary'}" data-k="${esc(k.ma)}">${esc(k.ten)}</button>`).join('')}`;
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

function banTarot(b, d, kieu, boc, con, daXem = 0) {
  frame('Tarot · ' + kieu.ten, { langBtn: true });
  const L = lang === 'en' ? 'en' : 'vi';
  view.innerHTML = `${cauHoiDong()}
    ${phien.ket_qua.map((r, i) => {
      const m = d.muc.find(x => x.id === r.id), ks = m.noi_dung[L] || m.noi_dung.vi;
      const nghia = ks.find(k => k.ma === (r.nguoc ? 'nguoc' : 'xuoi'));
      const vb = nghia ? (Array.isArray(nghia.van_ban) ? nghia.van_ban.join(' ') : nghia.van_ban) : '';
      const lat = i >= daXem;
      return `<section class="card${lat ? ' moi' : ''}" style="--tre:${(i - daXem) * 0.35}s"><div class="la"><div class="mat"><img class="${r.nguoc ? 'nguoc' : ''}" src="images/tarot/${esc(m.anh)}" alt="${esc(ten(m.ten))}"></div><div class="lung" aria-hidden="true"><span>✦</span></div></div>
        <div class="t"><span>${kieu.vi_tri?.[i] ? esc(kieu.vi_tri[i]).toUpperCase() : 'LÁ ' + (i + 1)}</span><b>${esc(ten(m.ten))}</b>
        <span class="tag" style="${r.nguoc ? 'color:var(--accent)' : ''}">${r.nguoc ? (L === 'en' ? 'Reversed' : 'Ngược') : (L === 'en' ? 'Upright' : 'Xuôi')}</span>
        <p>${esc(vb)}</p><a href="${lk('tarot', m)}">Đọc toàn bộ lá ›</a></div></section>`;
    }).join('')}
    <div style="margin-top:18px">${kieu.them && con() ? btn('them', 'Bốc thêm 1 lá') : ''}</div>
    ${nutCuoi('tarot', 'Thoát trải bài')}`;
  $('#them') && ($('#them').onclick = () => { const n = phien.ket_qua.length; boc(1); banTarot(b, d, kieu, boc, con, n); view.querySelector('.card.moi')?.scrollIntoView({ block: 'center', behavior: 'smooth' }); });
  $('#lang').onclick = () => { lang = lang === 'vi' ? 'en' : 'vi'; store.set('lang', lang); banTarot(b, d, kieu, boc, con, phien.ket_qua.length); };
  ganNutCuoi('tarot');
}

// ---------- kết quả chung (Văn Thù, xăm) ----------
function ketQuaMot(b, q, extra, viTri) {
  frame('Kết quả · ' + b.ten, { langBtn: b.ma === 'van-thu' });
  const L = lang === 'en' && q.noi_dung.en ? 'en' : 'vi';
  const ks = q.noi_dung[L] || [];
  const l2 = ks.filter(k => k.lop === 2);
  view.innerHTML = `${cauHoiDong()}${viTri === 'tren' ? extra : ''}
    ${headHtml(b, q, ks, viTri === 'tren' ? '' : extra)}
    ${ks.filter(k => k.lop !== 2 && k.ma !== 'han').map(khoiHtml).join('')}
    ${l2.length ? `<details><summary>Xem thêm · ${l2.length} mục</summary>${l2.map(khoiHtml).join('')}</details>` : ''}
    ${nutCuoi(b.ma)}`;
  canhChu();
  $('#lang').onclick = () => { lang = lang === 'vi' ? 'en' : 'vi'; store.set('lang', lang); ketQuaMot(b, q, extra, viTri); };
  ganNutCuoi(b.ma);
}

function nutCuoi(ma, chuThoat) {
  return `<div class="btnrow" style="margin-top:20px;padding-top:6px;border-top:1px solid var(--rule)">${btn('luu', 'Lưu vào ghi chú')}${btn('moi', chuThoat || 'Gieo lại')}</div>`;
}
function ganNutCuoi(ma) {
  $('#moi').onclick = () => { phien = null; location.hash === '#/gieo/' + ma ? gieoRoute(ma) : (location.hash = '#/gieo/' + ma); };
  $('#luu').onclick = () => luuGhiChu(phien);
}
