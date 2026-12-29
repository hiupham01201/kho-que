'use strict';
// Kho Quẻ – Bát tự (Tứ trụ) và ngũ hành. Tính toàn bộ trên máy, không cần mạng.
// Tháng theo tiết khí (kinh độ Mặt Trời, công thức Meeus), năm đổi tại Lập Xuân, giờ Tý từ 23:00.

const CAN = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];
const CHI = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tị', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
const HANH = ['Mộc', 'Hỏa', 'Thổ', 'Kim', 'Thủy'];
const CAN_HANH = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4];
const CHI_HANH = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];
// tàng can: can chính trước
const TANG_CAN = [[9], [5, 9, 7], [0, 2, 4], [1], [4, 1, 9], [2, 4, 6], [3, 5], [5, 3, 1], [6, 8, 4], [7], [4, 7, 3], [8, 0]];
const NAP_AM = ['Hải Trung Kim', 'Lư Trung Hỏa', 'Đại Lâm Mộc', 'Lộ Bàng Thổ', 'Kiếm Phong Kim', 'Sơn Đầu Hỏa', 'Giản Hạ Thủy', 'Thành Đầu Thổ', 'Bạch Lạp Kim', 'Dương Liễu Mộc',
  'Tuyền Trung Thủy', 'Ốc Thượng Thổ', 'Tích Lịch Hỏa', 'Tùng Bách Mộc', 'Trường Lưu Thủy', 'Sa Trung Kim', 'Sơn Hạ Hỏa', 'Bình Địa Mộc', 'Bích Thượng Thổ', 'Kim Bạch Kim',
  'Phú Đăng Hỏa', 'Thiên Hà Thủy', 'Đại Trạch Thổ', 'Thoa Xuyến Kim', 'Tang Đố Mộc', 'Đại Khê Thủy', 'Sa Trung Thổ', 'Thiên Thượng Hỏa', 'Thạch Lựu Mộc', 'Đại Hải Thủy'];
const TIET = ['Lập Xuân', 'Kinh Trập', 'Thanh Minh', 'Lập Hạ', 'Mang Chủng', 'Tiểu Thử', 'Lập Thu', 'Bạch Lộ', 'Hàn Lộ', 'Lập Đông', 'Đại Tuyết', 'Tiểu Hàn'];
const GIO = ['Tý (23–1h)', 'Sửu (1–3h)', 'Dần (3–5h)', 'Mão (5–7h)', 'Thìn (7–9h)', 'Tị (9–11h)', 'Ngọ (11–13h)', 'Mùi (13–15h)', 'Thân (15–17h)', 'Dậu (17–19h)', 'Tuất (19–21h)', 'Hợi (21–23h)'];
const MAU_HANH = ['#5B7F4A', '#B4432F', '#9A7B3F', '#8C8C8C', '#2F5F80'];

// ---- thiên văn ----
function jdUTC(y, m, d, h) { // ngày Julius từ giờ UTC (lịch Gregory)
  if (m <= 2) { y--; m += 12; }
  const A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + h / 24 + B - 1524.5;
}
function kinhDoMatTroi(jd) { // độ, kinh độ biểu kiến
  const T = (jd - 2451545) / 36525, r = Math.PI / 180;
  const L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
  const M = (357.52911 + 35999.05029 * T - 0.0001537 * T * T) * r;
  const C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(M) + (0.019993 - 0.000101 * T) * Math.sin(2 * M) + 0.000289 * Math.sin(3 * M);
  const om = (125.04 - 1934.136 * T) * r;
  return ((L0 + C - 0.00569 - 0.00478 * Math.sin(om)) % 360 + 360) % 360;
}
function thoiDiemTiet(jdGan, kinhDo) { // tìm lúc Mặt Trời đạt kinh độ cho trước gần jdGan
  let jd = jdGan;
  for (let i = 0; i < 50; i++) {
    let d = kinhDo - kinhDoMatTroi(jd); d = ((d + 540) % 360) - 180;
    jd += d / 360 * 365.2422;
    if (Math.abs(d) < 1e-6) break;
  }
  return jd;
}
const jdnNgay = (y, m, d) => Math.floor(jdUTC(y, m, d, 12) + 0.5);

function tinhBatTu(y, mo, d, h, mi, tz = 7) {
  const jd = jdUTC(y, mo, d, h + mi / 60 - tz);
  const kd = kinhDoMatTroi(jd);
  // năm: đổi tại Lập Xuân (315°)
  const lapXuan = thoiDiemTiet(jdUTC(y, 2, 4, 0), 315);
  const nam = jd < lapXuan ? y - 1 : y;
  const canNam = ((nam - 4) % 10 + 10) % 10, chiNam = ((nam - 4) % 12 + 12) % 12;
  // tháng: tháng Dần bắt đầu ở 315°
  const iThang = Math.floor(((kd - 315 + 360) % 360) / 30); // 0 = Dần
  const chiThang = (iThang + 2) % 12, canThang = ((canNam % 5) * 2 + 2 + iThang) % 10;
  const tietBatDau = thoiDiemTiet(jd - ((kd - 315 + 360) % 360 % 30) / 360 * 365.2422, (315 + iThang * 30) % 360);
  // ngày: từ 23:00 tính sang ngày mới (giờ Tý)
  let jdn = jdnNgay(y, mo, d); if (h >= 23) jdn += 1;
  const iNgay = ((jdn + 49) % 60 + 60) % 60, canNgay = iNgay % 10, chiNgay = iNgay % 12;
  // giờ
  const chiGio = Math.floor((h + 1) / 2) % 12, canGio = ((canNgay % 5) * 2 + chiGio) % 10;
  const tru = [['Năm', canNam, chiNam], ['Tháng', canThang, chiThang], ['Ngày', canNgay, chiNgay], ['Giờ', canGio, chiGio]];
  const tietSau = thoiDiemTiet(tietBatDau + 30.4, (315 + (iThang + 1) * 30) % 360);
  const sat = Math.min(Math.abs(jd - tietBatDau), Math.abs(tietSau - jd)) * 24 < 1;
  return { tru, tiet: TIET[iThang], tietLuc: tietBatDau, ngayMoi: h >= 23, sat };
}

function napAm(can, chi) { // vị trí trong lục thập hoa giáp
  for (let i = 0; i < 60; i++) if (i % 10 === can && i % 12 === chi) return NAP_AM[Math.floor(i / 2)];
}
function thapThan(nc, c) { // quan hệ của can c với nhật chủ nc
  const a = CAN_HANH[nc], b = CAN_HANH[c], cung = (nc % 2) === (c % 2);
  const k = (b - a + 5) % 5; // 0 đồng, 1 ta sinh, 2 ta khắc, 3 khắc ta, 4 sinh ta
  return [['Tỷ Kiên', 'Kiếp Tài'], ['Thực Thần', 'Thương Quan'], ['Thiên Tài', 'Chính Tài'], ['Thất Sát', 'Chính Quan'], ['Thiên Ấn', 'Chính Ấn']][k][cung ? 0 : 1];
}
function ngayGioTu(jd, tz = 7) {
  const z = jd + 0.5 + tz / 24, Z = Math.floor(z), F = z - Z;
  const a = Math.floor((Z - 1867216.25) / 36524.25), A = Z + 1 + a - Math.floor(a / 4), B = A + 1524;
  const C = Math.floor((B - 122.1) / 365.25), D = Math.floor(365.25 * C), E = Math.floor((B - D) / 30.6001);
  const d = B - D - Math.floor(30.6001 * E), m = E < 14 ? E - 1 : E - 13, y = m > 2 ? C - 4716 : C - 4715;
  const p = Math.round(F * 1440), hh = Math.floor(p / 60), mm = p % 60;
  return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y} ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

// ---- màn hình ----
function trangBatTu() {
  frame('Bát tự · Ngũ hành');
  const luu = (() => { try { return JSON.parse(store.get('bat-tu', '{}')); } catch { return {}; } })();
  view.innerHTML = `
    <h3>Ngày sinh (dương lịch)</h3><input type="date" id="bt-ngay" value="${esc(luu.ngay || '')}">
    <h3>Giờ sinh</h3>
    <div class="btnrow"><input type="time" id="bt-gio" value="${esc(luu.gio || '')}">
      <select id="bt-canh"><option value="">hoặc chọn giờ…</option>${GIO.map((g, i) => `<option value="${i}">${g}</option>`).join('')}</select></div>
    <p class="note">Tính theo giờ Việt Nam (UTC+7). Từ 23:00 đã sang giờ Tý của ngày hôm sau. Không rõ phút thì chọn theo giờ.</p>
    ${btn('bt-tinh', 'Lập tứ trụ', 'primary')}
    <div id="bt-kq"></div>`;
  $('#bt-canh').onchange = e => { if (e.target.value !== '') { const i = +e.target.value; $('#bt-gio').value = `${String((i * 2 + 24) % 24).padStart(2, '0')}:00`; } };
  $('#bt-tinh').onclick = () => {
    const ng = $('#bt-ngay').value, gi = $('#bt-gio').value;
    if (!ng || !gi) { $('#bt-kq').innerHTML = '<p class="note">Nhập đủ ngày và giờ sinh.</p>'; return; }
    store.set('bat-tu', JSON.stringify({ ngay: ng, gio: gi }));
    const [y, m, d] = ng.split('-').map(Number), [h, mi] = gi.split(':').map(Number);
    veBatTu(tinhBatTu(y, m, d, h, mi));
  };
  if (luu.ngay && luu.gio) $('#bt-tinh').click();
}

function veBatTu(kq) {
  const nc = kq.tru[2][1];
  const dem = [0, 0, 0, 0, 0], demTang = [0, 0, 0, 0, 0];
  kq.tru.forEach(([, c, z]) => { dem[CAN_HANH[c]]++; dem[CHI_HANH[z]]++; demTang[CAN_HANH[c]]++; TANG_CAN[z].forEach(t => demTang[CAN_HANH[t]]++); });
  const thieu = HANH.filter((_, i) => !dem[i]);
  const o = (txt, i) => `<span style="color:${MAU_HANH[i]}">${txt}</span>`;
  const cot = kq.tru.slice().reverse(); // hiển thị Giờ · Ngày · Tháng · Năm (phải sang trái là Năm → Giờ theo lối cổ)
  const max = Math.max(...demTang, 1);
  $('#bt-kq').innerHTML = `
    <h3>Tứ trụ</h3>
    <div class="bt-bang">
      <div class="bt-cot bt-nhan"><span></span><span>Thập thần</span><span>Thiên can</span><span>Địa chi</span><span>Tàng can</span><span>Nạp âm</span></div>
      ${cot.map(([ten, c, z]) => `<div class="bt-cot${ten === 'Ngày' ? ' nc' : ''}">
        <span class="bt-tru">${ten}</span>
        <span class="tag">${ten === 'Ngày' ? 'Nhật chủ' : thapThan(nc, c)}</span>
        <b>${o(CAN[c], CAN_HANH[c])}</b>
        <b>${o(CHI[z], CHI_HANH[z])}</b>
        <span class="tag">${TANG_CAN[z].map(t => o(CAN[t], CAN_HANH[t])).join('<br>')}</span>
        <span class="tag">${napAm(c, z)}</span></div>`).join('')}
    </div>
    <p class="note">Tháng ${CHI[kq.tru[1][2]]} tính từ tiết ${kq.tiet} (${ngayGioTu(kq.tietLuc)}).${kq.ngayMoi ? ' Sinh sau 23:00 nên trụ ngày tính sang ngày hôm sau.' : ''}${kq.sat ? ' <b style="color:var(--accent)">Giờ sinh nằm trong vòng 1 giờ quanh lúc giao tiết, trụ tháng (và năm, nếu là Lập Xuân) có thể khác – nên đối chiếu lịch tiết khí.</b>' : ''}</p>
    <h3>Nhật chủ</h3>
    <p><b>${CAN[nc]}</b> · ${nc % 2 ? 'Âm' : 'Dương'} ${HANH[CAN_HANH[nc]]}</p>
    <h3>Ngũ hành</h3>
    <div class="bt-hanh">${HANH.map((t, i) => `<div><span>${t}</span><i style="width:${demTang[i] / max * 100}%;background:${MAU_HANH[i]}"></i><b>${dem[i]}</b><em>${demTang[i]}</em></div>`).join('')}</div>
    <p class="note">Cột đầu: đếm 8 chữ (4 can, 4 chi). Cột sau và thanh màu: có tính thêm tàng can trong địa chi.${thieu.length ? ` Trong 8 chữ thiếu hành: ${thieu.join(', ')}.` : ' 8 chữ đủ cả năm hành.'}</p>`;
}
