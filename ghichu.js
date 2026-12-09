'use strict';
// Kho Quẻ – bước 3: Ghi chú (lưu trên máy, xuất/nhập file sao lưu).

async function dsGhiChu() { return (await idbGet('ghi-chu')) || []; }
async function luuDs(ds) { await idbSet('ghi-chu', ds); }
const tenBo = ma => BO.find(b => b.ma === ma)?.ten || ma;
const ngay = iso => { const d = new Date(iso); return d.toLocaleDateString('vi-VN') + ' ' + d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }); };

async function luuGhiChu(p) {
  if (!p || !p.ket_qua?.length) return;
  const ds = await dsGhiChu(), now = new Date().toISOString();
  const id = 'n-' + now.slice(0, 10).replace(/-/g, '') + '-' + Math.random().toString(36).slice(2, 6);
  let v = 1; try { v = (await (await fetch('data/version.json')).json()).version; } catch {}
  ds.unshift({ id, tao_luc: now, sua_luc: now, bo: p.bo, cau_hoi: p.cau_hoi || '', ket_qua: p.ket_qua, cach: p.cach, kieu: p.kieu || null,
    ghi_chep: '', thuc_te: '', nhan: [], phien_ban_du_lieu: v });
  await luuDs(ds);
  location.hash = '#/ghi-chu/' + id;
}

async function tomTat(n) {
  const d = await load(n.bo).catch(() => null);
  const t = r => { const m = d?.muc.find(x => x.id === r.id); return m ? `${m.so}. ${ten(m.ten)}${r.nguoc ? ' (ngược)' : ''}` : r.id; };
  return n.ket_qua.map(t).join(', ');
}

async function trangGhiChu(id) {
  if (id === 'cai-dat') return caiDat();
  if (id) return chiTietGhiChu(id);
  frame('Ghi chú');
  const ds = await dsGhiChu();
  const lanCuoi = store.get('sao-luu', '');
  const nhac = ds.length && (!lanCuoi || Date.now() - Date.parse(lanCuoi) > 30 * 864e5);
  view.innerHTML = `
    ${nhac ? `<p class="note">Đã hơn 30 ngày chưa sao lưu ghi chú. <a href="#/ghi-chu/cai-dat">Xuất file</a></p>` : ''}
    <input type="search" id="q" placeholder="Tìm câu hỏi, ghi chép, nhãn">
    <p><select id="loc"><option value="">Tất cả bộ</option>${BO.map(b => `<option value="${b.ma}">${esc(b.ten)}</option>`).join('')}</select>
    &nbsp; <a href="#/ghi-chu/cai-dat">Cài đặt · sao lưu</a></p>
    <div id="ds"></div>`;
  const tt = {};
  for (const n of ds) tt[n.id] = await tomTat(n);
  const ve = () => {
    const q = khongDau($('#q').value.trim()), loc = $('#loc').value;
    const hit = ds.filter(n => (!loc || n.bo === loc) &&
      (!q || khongDau([n.cau_hoi, n.ghi_chep, n.thuc_te, n.nhan.join(' '), tt[n.id]].join(' ')).includes(q)));
    $('#ds').innerHTML = hit.map(n => `<a class="row" href="#/ghi-chu/${n.id}"><span class="t">
      <span class="tag">${esc(ngay(n.tao_luc))} · ${esc(tenBo(n.bo))}</span><br>
      ${esc(n.cau_hoi || '(không có câu hỏi)')}<br><span class="tag">${esc(tt[n.id])}</span></span></a>`).join('')
      || `<p class="note">${ds.length ? 'Không thấy ghi chú phù hợp.' : 'Chưa có ghi chú. Gieo quẻ rồi bấm "Lưu vào ghi chú".'}</p>`;
  };
  $('#q').oninput = ve; $('#loc').onchange = ve; ve();
}

async function chiTietGhiChu(id) {
  const ds = await dsGhiChu(), n = ds.find(x => x.id === id);
  if (!n) return trangGhiChu();
  frame('Ghi chú');
  const d = await load(n.bo).catch(() => null);
  const KEO = { thanh: 'keo thánh', cuoi: 'keo cười', am: 'keo âm' };
  const dong = r => {
    const m = d?.muc.find(x => x.id === r.id);
    const them = [r.nguoc && 'ngược', r.hao_dong?.length && 'hào động ' + r.hao_dong.join(', '), r.keo && KEO[r.keo]].filter(Boolean).join(' · ');
    const bien = r.bien && d?.muc.find(x => x.id === r.bien);
    return `<p><a href="#/tra-cuu/${n.bo}/${encodeURIComponent(r.id)}">${m ? `${m.so}. ${esc(ten(m.ten))}` : esc(r.id)}</a>
      ${them ? `<span class="tag"> · ${esc(them)}</span>` : ''}
      ${bien ? `<br><span class="tag">Quẻ biến: </span><a href="#/tra-cuu/${n.bo}/${encodeURIComponent(bien.id)}">${bien.so}. ${esc(ten(bien.ten))}</a>` : ''}</p>`;
  };
  view.innerHTML = `
    <p class="tag">${esc(ngay(n.tao_luc))} · ${esc(tenBo(n.bo))} · ${n.cach === 'nhap-tay' ? 'nhập tay' : 'gieo trong app'}</p>
    <h3>Câu hỏi</h3><input type="search" id="cau_hoi" value="${esc(n.cau_hoi)}">
    <h3>Kết quả</h3>${n.ket_qua.map(dong).join('')}
    <h3>Ghi chép</h3><textarea id="ghi_chep" rows="5">${esc(n.ghi_chep)}</textarea>
    <h3>Kết quả thực tế</h3><textarea id="thuc_te" rows="4">${esc(n.thuc_te)}</textarea>
    <h3>Nhãn</h3><input type="search" id="nhan" placeholder="cách nhau bằng dấu phẩy" value="${esc(n.nhan.join(', '))}">
    <p id="msg" class="note"></p>
    ${btn('luu', 'Lưu thay đổi')}${btn('xoa', 'Xoá ghi chú')}`;
  $('#luu').onclick = async () => {
    const ds2 = await dsGhiChu(), x = ds2.find(y => y.id === id);
    x.cau_hoi = $('#cau_hoi').value.trim(); x.ghi_chep = $('#ghi_chep').value; x.thuc_te = $('#thuc_te').value;
    x.nhan = $('#nhan').value.split(',').map(s => s.trim()).filter(Boolean); x.sua_luc = new Date().toISOString();
    await luuDs(ds2); $('#msg').textContent = 'Đã lưu.';
  };
  $('#xoa').onclick = async () => {
    if ($('#xoa').dataset.ok !== '1') { $('#xoa').dataset.ok = '1'; $('#xoa').textContent = 'Bấm lần nữa để xoá hẳn'; return; }
    await luuDs((await dsGhiChu()).filter(y => y.id !== id)); location.hash = '#/ghi-chu';
  };
}

async function caiDat() {
  frame('Cài đặt · sao lưu');
  const ds = await dsGhiChu();
  let v = '?'; try { v = (await (await fetch('data/version.json')).json()).version; } catch {}
  const vt = await idbGet('data:van-thu');
  view.innerHTML = `
    <p>${ds.length} ghi chú lưu trên máy. Lần sao lưu gần nhất: ${esc(store.get('sao-luu', '') ? ngay(store.get('sao-luu', '')) : 'chưa có')}.</p>
    ${btn('xuat', 'Xuất ghi chú ra file')}
    <p>Nhập file sao lưu (gộp theo id, bản sửa sau cùng được giữ):</p><input type="file" id="nhap" accept="application/json,.json">
    <p id="msg" class="note"></p>
    <h3>Dữ liệu</h3><p class="note">Phiên bản dữ liệu: ${esc(v)} · Văn Thù: ${vt ? `đã nạp (${vt.muc.length} quẻ${vt.anh_nhung ? ', có ảnh' : ''})` : 'chưa nạp'}</p>
    ${vt ? btn('vt', 'Nạp lại dữ liệu Văn Thù') : ''}`;
  $('#xuat').onclick = async () => {
    const ten = `ghi-chu-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}.json`;
    const file = new File([JSON.stringify({ loai: 'kho-que-ghi-chu', xuat_luc: new Date().toISOString(), ghi_chu: await dsGhiChu() }, null, 1)], ten, { type: 'application/json' });
    try {
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: ten });
      else { const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = ten; a.click(); }
      store.set('sao-luu', new Date().toISOString()); $('#msg').textContent = 'Đã xuất ' + ten;
    } catch (e) { if (e.name !== 'AbortError') $('#msg').textContent = 'Không xuất được: ' + e.message; }
  };
  $('#nhap').onchange = async e => {
    try {
      const f = JSON.parse(await e.target.files[0].text());
      if (f.loai !== 'kho-que-ghi-chu') throw new Error('Không phải file ghi chú của Kho Quẻ');
      const cur = await dsGhiChu(), map = new Map(cur.map(n => [n.id, n]));
      let them = 0;
      for (const n of f.ghi_chu) { const c = map.get(n.id); if (!c) them++; if (!c || n.sua_luc > c.sua_luc) map.set(n.id, n); }
      await luuDs([...map.values()].sort((a, b) => b.tao_luc.localeCompare(a.tao_luc)));
      $('#msg').textContent = `Đã nhập: ${them} ghi chú mới, tổng ${map.size}.`;
    } catch (err) { $('#msg').textContent = 'Không nhập được: ' + err.message; }
  };
  $('#vt') && ($('#vt').onclick = () => { frame('Văn Thù'); nhapRieng(BO.find(b => b.ma === 'van-thu')); });
}
