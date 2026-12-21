// admin.js — Admin panel (đã thêm tab Quyền nhặt nhanh)
import { doc, getDoc, updateDoc, collection, query, where, getDocs, limit, addDoc, serverTimestamp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import { PETS, PET_BY } from './pets.js';
import { sfx } from './audio.js';

export const ADMIN_UID = 'ygTWxFf4YUhfTNQUW6H0BVeu8wk1';

let db, onToast, onRedraw;
export function initAdmin(database, getMe, getG, cb) { db = database; onToast = cb.toast; onRedraw = cb.redraw; }
export function isAdmin(uid) { return uid && uid === ADMIN_UID; }

async function logAction(targetUid, targetName, action, before, after, reason) {
  try { await addDoc(collection(db, 'adminLogs'), { adminUid: ADMIN_UID, admin: 'Slaydolam', targetUid, targetName, action, before, after, reason: reason || '', ts: serverTimestamp() }); } catch (e) {}
}
async function findUser(q) {
  q = String(q || '').trim(); if (!q) return null;
  try { const snap = await getDoc(doc(db, 'users', q)); if (snap.exists()) return { uid: q, ...snap.data() }; } catch (e) {}
  const r = await getDocs(query(collection(db, 'users'), where('username', '==', q), limit(1)));
  return r.empty ? null : { uid: r.docs[0].id, ...r.docs[0].data() };
}

export function openAdminPanel(G) {
  const m = document.getElementById('m'); if (!m) return;
  m.innerHTML = `<div class="box"><button class="cl" data-x>✕</button>
    <h3>🛡️ Bảng điều khiển Admin — Slaydolam</h3>
    <div class="tabs" style="flex-wrap:nowrap;overflow-x:auto;-webkit-overflow-scrolling:touch;padding-bottom:4px">
      <button class="btn" data-ad="user" style="flex:0 0 auto;min-width:96px">👤 Người chơi</button>
      <button class="btn g" data-ad="cur" style="flex:0 0 auto;min-width:96px">💰 Tiền tệ</button>
      <button class="btn g" data-ad="lv" style="flex:0 0 auto;min-width:96px">⭐ Cấp độ</button>
      <button class="btn g" data-ad="pet" style="flex:0 0 auto;min-width:96px">🐾 Pet</button>
      <button class="btn g" data-ad="item" style="flex:0 0 auto;min-width:96px">📦 Vật phẩm</button>
      <button class="btn g" data-ad="perm" style="flex:0 0 auto;min-width:96px">🔑 Quyền</button>
      <button class="btn g" data-ad="log" style="flex:0 0 auto;min-width:96px">📜 Nhật ký</button>
    </div>
    <div id="adBody"></div>
    <p class="fine">Mọi thao tác được kiểm tra phía Firestore Rules (chỉ UID admin) và ghi nhật ký vào adminLogs.</p></div>`;
  m.hidden = false;
  const body = document.getElementById('adBody');

  const tabUser = () => {
    body.innerHTML = `<input id="adSearch" placeholder="Nhập username hoặc UID..." autocomplete="off">
      <button class="btn" id="adFind" style="width:100%">🔍 Tìm người chơi</button>
      <div id="adUserInfo" class="fine"></div>`;
    document.getElementById('adFind').onclick = async () => {
      const u = await findUser(document.getElementById('adSearch').value);
      const box = document.getElementById('adUserInfo');
      if (!u) { box.innerHTML = '<p style="color:#ff8da1">Không tìm thấy.</p>'; return; }
      box.innerHTML = `<div class="it"><div class="inf"><b>${u.username || '?'}</b><small>UID: ${u.uid}</small><small>Lv ${u.xp ? Math.floor(Math.sqrt(u.xp / 40) + 1) : 1} · ${(u.c || 0).toLocaleString('vi-VN')} xu · ${(u.xp || 0).toLocaleString('vi-VN')} XP</small><small>🐾 Pet: ${(u.pets || []).length} · 📦 Vật phẩm: ${Object.values(u.inv || {}).reduce((s, v) => s + v, 0)} · 🔑 Quyền: ${u.perms && u.perms.fastHarvest ? 'Nhặt nhanh' : 'Không'}</small></div></div>`;
      sfx('open');
    };
  };
  const tabCurrency = () => {
    body.innerHTML = `<input id="adSearch2" placeholder="Username/UID người chơi...">
      <button class="btn" id="adFind2" style="width:100%">🔍 Tìm</button><div id="adCurBody"></div>`;
    document.getElementById('adFind2').onclick = async () => {
      const u = await findUser(document.getElementById('adSearch2').value);
      if (!u) return onToast('Không tìm thấy');
      document.getElementById('adCurBody').innerHTML = `
        <p>Đang chọn: <b>${u.username}</b></p>
        <p style="font-size:11px;opacity:.7">UID: ${u.uid}</p>
        <p>Số dư: 💰 <b>${(u.c || 0).toLocaleString('vi-VN')}</b> · ⭐ XP <b>${(u.xp || 0).toLocaleString('vi-VN')}</b></p>
        <div class="row"><button class="btn" id="adAddC">+ Cộng xu</button><button class="btn g" id="adSubC">- Trừ xu</button><button class="btn g" id="adSetC">= Đặt xu</button></div>
        <div class="row"><button class="btn" id="adAddX">+ Cộng XP</button><button class="btn g" id="adSubX">- Trừ XP</button><button class="btn g" id="adSetX">= Đặt XP</button></div>`;
      const run = async (field, mode) => {
        const v = prompt((mode === 'add' ? 'Cộng ' : mode === 'sub' ? 'Trừ ' : 'Đặt ') + (field === 'c' ? 'xu' : 'XP') + ' cho ' + u.username + ':'); if (!v) return;
        const n = Math.floor(+v); if (!Number.isFinite(n) || n < 0) return onToast('Số không hợp lệ');
        const before = u[field] || 0, after = mode === 'add' ? before + n : mode === 'sub' ? Math.max(0, before - n) : n;
        if (!confirm(`Xác nhận ${mode} ${n} cho ${u.username}?\nTrước: ${before}\nSau: ${after}`)) return;
        try { await updateDoc(doc(db, 'users', u.uid), { [field]: after }); await logAction(u.uid, u.username, mode + '_' + field, before, after, 'Admin panel'); sfx('coin'); onToast('Đã cập nhật: ' + before + ' → ' + after); } catch (e) { onToast('Lỗi: ' + e.code); }
      };
      document.getElementById('adAddC').onclick = () => run('c', 'add');
      document.getElementById('adSubC').onclick = () => run('c', 'sub');
      document.getElementById('adSetC').onclick = () => run('c', 'set');
      document.getElementById('adAddX').onclick = () => run('xp', 'add');
      document.getElementById('adSubX').onclick = () => run('xp', 'sub');
      document.getElementById('adSetX').onclick = () => run('xp', 'set');
    };
  };
  const tabLevel = () => {
    body.innerHTML = `<input id="adLvUid" placeholder="Username/UID..."><button class="btn" id="adLvFind" style="width:100%">🔍 Tìm</button><div id="adLvBody"></div>`;
    document.getElementById('adLvFind').onclick = async () => {
      const u = await findUser(document.getElementById('adLvUid').value); if (!u) return onToast('Không tìm thấy');
      const lv = Math.floor(Math.sqrt((u.xp || 0) / 40) + 1);
      document.getElementById('adLvBody').innerHTML = `<p>${u.username} · Lv ${lv} · XP ${u.xp || 0}</p><input id="adLvVal" type="number" placeholder="XP mới"><button class="btn" id="adLvSet" style="width:100%">Đặt XP</button>`;
      document.getElementById('adLvSet').onclick = async () => {
        const v = Math.floor(+document.getElementById('adLvVal').value); if (!Number.isFinite(v) || v < 0) return onToast('Số không hợp lệ');
        if (!confirm(`Đặt XP ${u.username} = ${v}?`)) return;
        try { await updateDoc(doc(db, 'users', u.uid), { xp: v }); await logAction(u.uid, u.username, 'set_xp', u.xp || 0, v, 'Level tab'); onToast('Đã cập nhật'); } catch (e) { onToast('Lỗi: ' + e.code); }
      };
    };
  };
  const tabPet = () => {
    const opts = PETS.map(p => `<option value="${p.i}">${p.n} (${['Thường', 'Hiếm', 'Sử thi', 'Huyền thoại'][p.r || 0]})</option>`).join('');
    body.innerHTML = `<input id="adPetUser" placeholder="Username/UID..."><button class="btn" id="adPetFind" style="width:100%">🔍 Tìm</button><div id="adPetBody"></div>`;
    document.getElementById('adPetFind').onclick = async () => {
      const u = await findUser(document.getElementById('adPetUser').value); if (!u) return onToast('Không tìm thấy');
      document.getElementById('adPetBody').innerHTML = `<p>Người chơi: <b>${u.username}</b> · Pet: ${(u.pets || []).length}</p><select id="adPetSel">${opts}</select><div class="row"><button class="btn" id="adPetAdd">+ Thêm pet</button><button class="btn g" id="adPetDel">- Xóa pet</button></div><div id="adPetList"></div>`;
      const renderList = () => {
        const list = (u.pets || []).map(p => `<div class="it"><div class="inf"><b>${PET_BY(p.id)?.n || p.id}</b><small>Lv ${p.lv || 1} · XP ${p.xp || 0}${p.evo ? ' · Đã tiến hóa' : ''}</small><small>uid: ${p.uid}</small></div><button data-delpet="${p.uid}">Xóa</button></div>`).join('');
        document.getElementById('adPetList').innerHTML = list || '<p class="fine">Chưa có pet.</p>';
        document.querySelectorAll('[data-delpet]').forEach(b => b.onclick = async () => {
          const pets = (u.pets || []).filter(p => p.uid !== b.dataset.delpet);
          await updateDoc(doc(db, 'users', u.uid), { pets, petActive: pets[0]?.uid || null });
          await logAction(u.uid, u.username, 'delete_pet', b.dataset.delpet, 'deleted', '');
          onToast('Đã xóa pet'); u.pets = pets; renderList();
        });
      };
      renderList();
      document.getElementById('adPetAdd').onclick = async () => {
        const id = document.getElementById('adPetSel').value;
        const pets = [...(u.pets || []), { uid: 'p' + Math.random().toString(36).slice(2, 8), id, lv: 1, xp: 0, mode: 'roam', evo: 0 }];
        await updateDoc(doc(db, 'users', u.uid), { pets, petActive: u.petActive || pets[0].uid });
        await logAction(u.uid, u.username, 'add_pet', id, 'added', '');
        onToast('Đã thêm pet ' + id); u.pets = pets; renderList();
      };
      document.getElementById('adPetDel').onclick = () => onToast('Bấm nút "Xóa" trên từng pet trong danh sách');
    };
  };
  const tabItem = () => {
    body.innerHTML = `<input id="adItUser" placeholder="Username/UID..."><button class="btn" id="adItFind" style="width:100%">🔍 Tìm</button><div id="adItBody"></div>`;
    document.getElementById('adItFind').onclick = async () => {
      const u = await findUser(document.getElementById('adItUser').value); if (!u) return onToast('Không tìm thấy');
      document.getElementById('adItBody').innerHTML = `<p>${u.username} — Kho: ${Object.keys(u.inv || {}).length} loại</p>
        <input id="adItKey" placeholder="Key vật phẩm (vd: ca, lu, dau, ...)">
        <input id="adItQty" type="number" placeholder="Số lượng (+ thêm / - bớt)">
        <button class="btn" id="adItGo" style="width:100%">Thay đổi</button>
        <div class="row" style="margin-top:8px"><button class="btn g" id="adHlPlus">+ Khóa Trái Tim</button><button class="btn g" id="adHlMinus">- Khóa Trái Tim</button></div>`;
      document.getElementById('adItGo').onclick = async () => {
        const key = document.getElementById('adItKey').value.trim();
        const q = Math.floor(+document.getElementById('adItQty').value);
        if (!key || !Number.isFinite(q)) return onToast('Nhập key và số lượng');
        const inv = { ...(u.inv || {}) };
        inv[key] = Math.max(0, (inv[key] || 0) + q);
        if (inv[key] === 0) delete inv[key];
        await updateDoc(doc(db, 'users', u.uid), { inv });
        await logAction(u.uid, u.username, 'item_change', key + ':' + (u.inv?.[key] || 0), key + ':' + inv[key], '');
        onToast('Đã cập nhật kho'); sfx('buy');
      };
      document.getElementById('adHlPlus').onclick = async () => {
        const items = { ...(u.items || {}), heartlock: ((u.items || {}).heartlock || 0) + 10 };
        await updateDoc(doc(db, 'users', u.uid), { items });
        await logAction(u.uid, u.username, 'give_heartlock', 0, 10, '');
        onToast('+10 Khóa Trái Tim');
      };
      document.getElementById('adHlMinus').onclick = async () => {
        const items = { ...(u.items || {}), heartlock: Math.max(0, ((u.items || {}).heartlock || 0) - 10) };
        await updateDoc(doc(db, 'users', u.uid), { items });
        await logAction(u.uid, u.username, 'take_heartlock', 10, 0, '');
        onToast('-10 Khóa Trái Tim');
      };
    };
  };
  const tabPerm = () => {
    body.innerHTML = `<input id="adPermUser" placeholder="Username người chơi..."><button class="btn" id="adPermFind" style="width:100%">🔍 Tìm người chơi</button><div id="adPermBody"></div>`;
    document.getElementById('adPermFind').onclick = async () => {
      const u = await findUser(document.getElementById('adPermUser').value); if (!u) return onToast('Không tìm thấy');
      const has = !!(u.perms && u.perms.fastHarvest);
      document.getElementById('adPermBody').innerHTML = `
        <p>Người chơi: <b>${u.username}</b></p>
        <p style="font-size:11px;opacity:.7">UID (chỉ Admin thấy): ${u.uid}</p>
        <p>Nhặt nhanh: <b>${has ? '✅ Đã cấp' : '❌ Chưa cấp'}</b></p>
        <button class="btn ${has ? 'g' : ''}" id="adPermToggle" style="width:100%">${has ? 'Thu hồi Nhặt nhanh' : 'Cấp Nhặt nhanh'}</button>`;
      document.getElementById('adPermToggle').onclick = async () => {
        const newVal = !has;
        if (!confirm(`Xác nhận ${newVal ? 'CẤP' : 'THU HỒI'} quyền Nhặt nhanh cho ${u.username}?`)) return;
        try {
          const perms = { ...(u.perms || {}), fastHarvest: newVal };
          await updateDoc(doc(db, 'users', u.uid), { perms });
          await logAction(u.uid, u.username, newVal ? 'grant_fast_harvest' : 'revoke_fast_harvest', String(has), String(newVal), 'Admin panel');
          onToast('Đã cập nhật quyền'); tabPerm();
        } catch (e) { onToast('Lỗi: ' + e.code); }
      };
    };
  };
  const tabLog = async () => {
    body.innerHTML = '<p class="fine">Đang tải nhật ký...</p>';
    try {
      const snap = await getDocs(query(collection(db, 'adminLogs'), limit(50)));
      const rows = snap.docs.map(d => { const x = d.data(); return `<div class="it"><div class="inf"><b>${x.admin} → ${x.targetName}</b><small>${x.action} · ${x.before} → ${x.after}</small><small>${x.ts?.toDate ? x.ts.toDate().toLocaleString('vi-VN') : ''}</small></div></div>`; }).join('');
      body.innerHTML = rows || '<p class="fine">Chưa có nhật ký.</p>';
    } catch (e) { body.innerHTML = '<p class="fine" style="color:#ff8da1">Không đọc được nhật ký.</p>'; }
  };

  const tabs = { user: tabUser, cur: tabCurrency, lv: tabLevel, pet: tabPet, item: tabItem, perm: tabPerm, log: tabLog };
  document.querySelectorAll('[data-ad]').forEach(b => b.onclick = () => {
    document.querySelectorAll('[data-ad]').forEach(x => x.classList.add('g'));
    b.classList.remove('g');
    const fn = tabs[b.dataset.ad]; if (fn) fn();
    sfx('tab');
  });
  tabUser();
  sfx('open');
}
