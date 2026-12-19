// ====== Hoa Viên Online — tài khoản thật + bạn bè thời gian thực (Firebase) ======
import { CFG } from './firebase-config.js';
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, onAuthStateChanged, signOut } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { getFirestore, doc, setDoc, getDoc, updateDoc, onSnapshot, collection, addDoc, deleteDoc, query, where, orderBy, limit, getDocs, serverTimestamp, arrayUnion, enableIndexedDbPersistence } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

const app = initializeApp(CFG), auth = getAuth(app), db = getFirestore(app);
try { await enableIndexedDbPersistence(db); } catch (e) { /* đang mở nhiều tab, bỏ qua */ }

const $ = s => document.querySelector(s);
const h = (t, a = {}, ...c) => { const e = document.createElement(t); for (const k in a) { if (k === 'class') e.className = a[k]; else if (k.startsWith('on')) e[k] = a[k]; else e.setAttribute(k, a[k]); } c.flat().forEach(x => x != null && e.append(x)); return e; };
let tt; function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 1700); }
const UOK = n => /^[a-z0-9_]{3,15}$/i.test(n);
const emailOf = n => n.toLowerCase() + '@hoavien.app';

/* ---------- Cây trồng ---------- */
const sv = (b, s) => '<svg viewBox="0 0 64 64" width="' + s + '" height="' + s + '">' + b + '</svg>';
const SP = '<path d="M32 60V44" stroke="#3fae4a" stroke-width="4" stroke-linecap="round"/><ellipse cx="25" cy="44" rx="8" ry="4.5" fill="#5fd068" transform="rotate(-25 25 44)"/><ellipse cx="39" cy="44" rx="8" ry="4.5" fill="#5fd068" transform="rotate(25 39 44)"/>';
const BU = '<path d="M32 60V34" stroke="#3fae4a" stroke-width="4" stroke-linecap="round"/><g fill="#4cc455"><ellipse cx="22" cy="46" rx="10" ry="5.5" transform="rotate(-30 22 46)"/><ellipse cx="42" cy="46" rx="10" ry="5.5" transform="rotate(30 42 46)"/></g>';
const CR = [
 { id: 'ca', n: 'Cà rốt', p: 20, s: 30, l: 1, c: '#ff8a2b', a: '<path d="M21 22Q32 15 43 22Q39 46 32 60Q25 46 21 22Z" fill="#ff8a2b"/>' },
 { id: 'lu', n: 'Lúa mì', p: 60, s: 80, l: 2, c: '#e8b830', a: '<g fill="#f2c94c"><ellipse cx="20" cy="22" rx="5" ry="9"/><ellipse cx="32" cy="14" rx="5" ry="9"/><ellipse cx="44" cy="22" rx="5" ry="9"/></g>' },
 { id: 'ct', n: 'Cà chua', p: 150, s: 150, l: 3, c: '#e8372c', a: '<circle cx="32" cy="38" r="19" fill="#e8372c"/>' },
 { id: 'dau', n: 'Dâu tây', p: 350, s: 300, l: 4, c: '#ef3b5a', a: '<path d="M14 26Q32 14 50 26Q46 52 32 60Q18 52 14 26Z" fill="#ef3b5a"/>' },
 { id: 'bi', n: 'Bí ngô', p: 800, s: 600, l: 5, c: '#ff8a1f', a: '<ellipse cx="32" cy="40" rx="24" ry="18" fill="#ff8a1f"/>' },
 { id: 'hd', n: 'Hướng dương', p: 1800, s: 1200, l: 6, c: '#ffd21f', a: '<circle cx="32" cy="26" r="8" fill="#6b3f1d"/>' },
].map(c => ({ ...c, v: Math.round(c.p * 1.5), x: Math.ceil(c.p / 4) }));
const by = id => CR.find(c => c.id === id);
const NEWPL = n => Array.from({ length: n }, () => null);
const lvl = xp => Math.floor(Math.sqrt(xp / 40)) + 1;
const dur = p => by(p.k).s * 1000 * (p.w ? .75 : 1);
const left = p => p.t + dur(p) - Date.now();
const fmt = ms => { const s = Math.ceil(ms / 1000); return s >= 3600 ? Math.floor(s / 3600) + 'g ' + Math.floor(s % 3600 / 60) + 'p' : Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

/* ---------- Trạng thái ---------- */
let me = null, G = null, unsubMe = null, unsubFriends = {}, friendsDocs = {};
function newGarden() { return { username: '', c: 50, xp: 0, n: 6, sel: 'ca', seeds: { ca: 5 }, pl: NEWPL(6), harv: 0, mus: 1, friends: [], tut: 0 }; }
let saveTimer = null;
function queueSave() { clearTimeout(saveTimer); saveTimer = setTimeout(() => { if (me) updateDoc(doc(db, 'users', me.uid), { c: G.c, xp: G.xp, n: G.n, sel: G.sel, seeds: G.seeds, pl: G.pl, harv: G.harv, mus: G.mus, lastActive: serverTimestamp() }).catch(() => {}); }, 900); }

/* ---------- Âm thanh (giữ như bản trước) ---------- */
let AC, mg, started = false; const f = m => 440 * 2 ** ((m - 69) / 12);
function tn(ty, m, t, d, v, dst) { const o = AC.createOscillator(), g = AC.createGain(); o.type = ty; o.frequency.value = f(m); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .015); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g); g.connect(dst || AC.destination); o.start(t); o.stop(t + d + .05); }
function sfx(k) { if (!AC || AC.state !== 'running' || !G.mus) return; const T = AC.currentTime, q = { plant: [[52, 0, .14]], water: [[84, 0, .09], [88, .08, .09]], coin: [[84, 0, .1], [91, .09, .1], [96, .18, .18]], err: [[45, 0, .18]] }[k] || []; q.forEach(a => tn('triangle', a[0], T + a[1], a[2] + .1, .22)); }
function ico() { $('#mu').textContent = G && G.mus && AC && AC.state === 'running' ? '🔊' : '🔇'; }
function buildMusic() { const bpm = 100 + (Math.random() * 12 | 0), b = 60 / bpm, T = AC.currentTime, CH = [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]], BS = [48, 55, 57, 53], SC = [0, 2, 4, 7, 9];
 mg = AC.createGain(); mg.gain.setValueAtTime(0, T); mg.gain.linearRampToValueAtTime(.5, T + 2); const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5000; mg.connect(lp); lp.connect(AC.destination);
 let k = 2, n = 0, next = T + .3;
 function bar(t, i) { const c = CH[i]; tn('sine', BS[i], t, 1.4 * b, .2, mg); tn('sine', BS[i], t + 2 * b, 1.4 * b, .16, mg);
  for (let j = 0; j < 8; j++) if (Math.random() < .72) { k = Math.max(0, Math.min(4, k + [-2, -1, 0, 1, 2][Math.random() * 5 | 0])); tn('sine', 72 + SC[k], t + j * b / 2, .55 * b, .13, mg); } }
 setInterval(() => { while (next < AC.currentTime + 2) { bar(next, n % 4); next += 4 * b; n++; } }, 250); }
function music() { if (!G || !G.mus) return; try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; } AC.resume().then(() => { if (!started && AC.state === 'running') { started = true; buildMusic(); } ico(); }).catch(() => {}); }
$('#mu').onclick = () => { G.mus = G.mus ? 0 : 1; queueSave(); if (G.mus) music(); else if (AC) AC.suspend().then(ico); ico(); };
['pointerdown', 'touchend'].forEach(e => addEventListener(e, () => { if (G && G.mus && (!AC || AC.state !== 'running')) music(); }, { passive: true }));

/* ---------- Vườn của tôi ---------- */
function tap(i) { const p = G.pl[i];
 if (!p) { const c = by(G.sel); if (lvl(G.xp) < c.l) { sfx('err'); return toast('Cần Level ' + c.l); } if (!(G.seeds[c.id] > 0)) { sfx('err'); return toast('Hết hạt ' + c.n + ', vào Cửa hàng'); } G.seeds[c.id]--; G.pl[i] = { k: c.id, t: Date.now(), w: 0 }; sfx('plant'); }
 else if (left(p) <= 0) { const c = by(p.k); G.c += c.v; G.xp += c.x; G.harv = (G.harv || 0) + 1; G.pl[i] = null; sfx('coin'); toast('+' + c.v + ' xu · +' + c.x + ' XP'); }
 else if (!p.w) { p.w = 1; sfx('water'); toast('Đã tưới nước 💧'); }
 else toast('Còn ' + fmt(left(p)) + ' nữa');
 queueSave(); draw(); }
function draw() { if (!G) return; const L = lvl(G.xp), a = 40 * (L - 1) * (L - 1), b = 40 * L * L;
 $('#c').textContent = G.c.toLocaleString('vi-VN'); $('#lv').textContent = L; $('#xp').style.width = Math.min(100, (G.xp - a) / (b - a) * 100) + '%';
 const g = $('#grid'); g.replaceChildren();
 G.pl.forEach((p, i) => { const d = document.createElement('button'); d.className = 'plot';
  if (!p) d.innerHTML = '<span class="pl">＋</span>';
  else { const c = by(p.k), r = left(p), fr = Math.max(0, Math.min(1, 1 - r / dur(p)));
   d.innerHTML = sv(r <= 0 ? c.a : fr > .5 ? BU : SP, 60) + '<i><b style="width:' + fr * 100 + '%"></b></i><small>' + (r <= 0 ? 'Thu hoạch!' : fmt(r)) + '</small>'; if (r <= 0) d.classList.add('rdy'); }
  d.onclick = () => tap(i); g.append(d); });
 const s = $('#seeds'); s.replaceChildren();
 CR.forEach(c => { const e = document.createElement('button'), lock = L < c.l; e.className = 'seed' + (G.sel === c.id ? ' on' : '') + (lock ? ' lk' : '');
  e.innerHTML = '<div class="pk" style="--c:' + c.c + '">' + sv(c.a, 34) + '</div><small>' + (lock ? '🔒 Lv' + c.l : '×' + (G.seeds[c.id] || 0)) + '</small>'; e.onclick = () => { G.sel = c.id; queueSave(); draw(); }; s.append(e); });
 const cost = 300 * Math.pow(2, G.n - 6); $('#buy').textContent = G.n >= 12 ? 'Đã mở hết ô đất' : '＋ Ô đất · ' + cost + ' xu';
 $('#who').textContent = G.username; renderFriends(); }
$('#buy').onclick = () => { if (G.n >= 12) return; const cost = 300 * Math.pow(2, G.n - 6); if (G.c < cost) { sfx('err'); return toast('Không đủ xu'); } G.c -= cost; G.n++; G.pl.push(null); sfx('coin'); queueSave(); draw(); toast('Đã mở thêm ô đất'); };

/* ---------- Cửa hàng & cài đặt ---------- */
function openM(html) { const m = $('#m'); m.innerHTML = '<div class="box">' + html + '</div>'; m.hidden = false; }
$('#m').addEventListener('click', e => { const t = e.target; if (t.id === 'm' || t.dataset.x !== undefined) $('#m').hidden = true;
 if (t.dataset.b) { const [id, q] = t.dataset.b.split(':'), c = by(id), n = +q; if (G.c < c.p * n) { sfx('err'); return toast('Không đủ xu'); } G.c -= c.p * n; G.seeds[id] = (G.seeds[id] || 0) + n; sfx('coin'); queueSave(); draw(); toast('Đã mua ' + n + ' hạt ' + c.n); } });
$('#shop').onclick = () => { const L = lvl(G.xp); openM('<button class="cl" data-x>✕</button><h3>🛒 Cửa hàng hạt giống</h3>' + CR.map(c => '<div class="it">' + sv(c.a, 44) + '<div class="inf"><b>' + c.n + '</b><small>Mua ' + c.p + ' · Bán ' + c.v + ' · ' + fmt(c.s * 1000) + (L < c.l ? ' · 🔒 Lv' + c.l : '') + '</small></div>' + (L < c.l ? '' : '<button data-b="' + c.id + ':1">×1</button><button data-b="' + c.id + ':5">×5</button>') + '</div>').join('')); };
$('#set').onclick = () => { openM('<button class="cl" data-x>✕</button><h3>⚙️ Tài khoản</h3><p>Đăng nhập: <b>' + G.username + '</b></p><p>Level ' + lvl(G.xp) + ' · Đã thu hoạch ' + (G.harv || 0) + '</p><button class="btn g" id="lo" style="width:100%">Đăng xuất</button>'); $('#lo').onclick = () => signOut(auth); };

/* ---------- Bạn bè & bảng xếp hạng (thời gian thực) ---------- */
function watchFriend(uid) { if (unsubFriends[uid]) return; unsubFriends[uid] = onSnapshot(doc(db, 'users', uid), s => { friendsDocs[uid] = s.data(); renderFriends(); }); }
function stopFriend(uid) { if (unsubFriends[uid]) { unsubFriends[uid](); delete unsubFriends[uid]; delete friendsDocs[uid]; } }
function renderFriends() { const box = $('#fr'); if (!box) return; box.replaceChildren();
 (G.friends || []).forEach(uid => { watchFriend(uid); const f = friendsDocs[uid]; if (!f) return;
  const online = f.lastActive && Date.now() - f.lastActive.toMillis() < 120000;
  const b = h('button', { class: 'fitem' }, h('span', { class: 'dot' + (online ? ' on' : '') }), h('b', {}, f.username), h('small', {}, 'Lv ' + lvl(f.xp) + ' · ' + f.c.toLocaleString('vi-VN') + ' xu'));
  b.onclick = () => viewFriend(uid, f); box.append(b); });
 Object.keys(unsubFriends).forEach(uid => { if (!(G.friends || []).includes(uid)) stopFriend(uid); }); }
function viewFriend(uid, f) { const live = onSnapshot(doc(db, 'users', uid), s => { const d = s.data(); if (!d || !$('#m') || $('#m').hidden) return live();
  const g = $('#fg'); if (g) g.replaceChildren(...d.pl.map(p => { const c = document.createElement('div'); c.className = 'fplot';
   if (!p) c.innerHTML = '🟫'; else { const cr = by(p.k), r = left(p); c.innerHTML = sv(r <= 0 ? cr.a : BU, 44); } return c; })); });
 openM('<button class="cl" data-x>✕</button><h3>🌱 Vườn của ' + f.username + '</h3><p>Lv ' + lvl(f.xp) + ' · ' + f.c.toLocaleString('vi-VN') + ' xu · Đã thu hoạch ' + (f.harv || 0) + '</p><div id="fg" class="fgrid"></div><button class="btn" id="gift" style="width:100%;margin-top:10px">🎁 Tặng 50 xu</button><p class="fine">Cập nhật trực tiếp, không cần tải lại.</p>');
 $('#gift').onclick = async () => { if (G.c < 50) { sfx('err'); return toast('Không đủ xu'); } G.c -= 50; queueSave(); draw(); await addDoc(collection(db, 'users', uid, 'inbox'), { type: 'gift', amount: 50, from: G.username, ts: serverTimestamp() }); sfx('coin'); toast('Đã tặng 50 xu cho ' + f.username); }; }
async function findUser(name) { const q = query(collection(db, 'users'), where('username', '==', name), limit(1)); const r = await getDocs(q); return r.empty ? null : { uid: r.docs[0].id, ...r.docs[0].data() }; }
$('#addf').onclick = () => { openM('<button class="cl" data-x>✕</button><h3>➕ Kết bạn</h3><input id="fn" placeholder="Tên tài khoản của bạn ấy"><button class="btn" id="fg2" style="width:100%;margin-top:8px">Gửi lời mời</button><p class="fine" id="fe"></p>');
 $('#fg2').onclick = async () => { const n = $('#fn').value.trim(); const e = $('#fe'); e.textContent = '';
  if (!UOK(n)) return e.textContent = 'Tên không hợp lệ.'; if (n.toLowerCase() === G.username.toLowerCase()) return e.textContent = 'Không thể kết bạn với chính mình.';
  const u = await findUser(n); if (!u) return e.textContent = 'Không tìm thấy người chơi này.'; if ((G.friends || []).includes(u.uid)) return e.textContent = 'Hai bạn đã là bạn bè.';
  await setDoc(doc(db, 'users', u.uid, 'requests', me.uid), { fromUsername: G.username, ts: serverTimestamp() }); toast('Đã gửi lời mời kết bạn'); $('#m').hidden = true; }; };
function watchRequests() { return onSnapshot(collection(db, 'users', me.uid, 'requests'), snap => { const n = snap.size; $('#req').hidden = n === 0; $('#req').textContent = n;
 $('#req').onclick = () => { openM('<button class="cl" data-x>✕</button><h3>📨 Lời mời kết bạn</h3>' + (snap.empty ? '<p>Không có lời mời nào.</p>' : snap.docs.map(d => '<div class="it"><div class="inf"><b>' + d.data().fromUsername + '</b></div><button data-acc="' + d.id + '">Đồng ý</button></div>').join(''))); }; }); }
$('#m').addEventListener('click', async e => { const id = e.target.dataset.acc; if (!id) return;
 G.friends = [...new Set([...(G.friends || []), id])]; await updateDoc(doc(db, 'users', me.uid), { friends: G.friends });
 await setDoc(doc(db, 'users', id, 'accepted', me.uid), { username: G.username, ts: serverTimestamp() });
 await deleteDoc(doc(db, 'users', me.uid, 'requests', id)); toast('Đã trở thành bạn bè'); draw(); $('#m').hidden = true; });
function watchAccepted() { return onSnapshot(collection(db, 'users', me.uid, 'accepted'), snap => { snap.docChanges().forEach(async ch => { if (ch.type === 'added') { const id = ch.doc.id; G.friends = [...new Set([...(G.friends || []), id])]; await updateDoc(doc(db, 'users', me.uid), { friends: G.friends }); await deleteDoc(ch.doc.ref); draw(); toast('🤝 ' + ch.doc.data().username + ' đã chấp nhận kết bạn'); } }); }); }
function watchInbox() { return onSnapshot(collection(db, 'users', me.uid, 'inbox'), snap => { snap.docChanges().forEach(async ch => { if (ch.type === 'added') { const d = ch.doc.data(); if (d.type === 'gift') { G.c += d.amount; queueSave(); draw(); toast('🎁 ' + d.from + ' đã tặng bạn ' + d.amount + ' xu'); } await deleteDoc(ch.doc.ref); } }); }); }
$('#rank').onclick = async () => { const snap = await getDocs(query(collection(db, 'users'), orderBy('xp', 'desc'), limit(20)));
 openM('<button class="cl" data-x>✕</button><h3>🏆 Bảng xếp hạng toàn cục</h3>' + snap.docs.map((d, i) => { const u = d.data(); return '<div class="it"><b style="width:26px">' + (i + 1) + '</b><div class="inf"><b>' + u.username + '</b><small>Lv ' + lvl(u.xp) + ' · ' + u.c.toLocaleString('vi-VN') + ' xu</small></div></div>'; }).join('')); };

/* ---------- Hướng dẫn đầu game ---------- */
const TUT = [['👋', 'Chào mừng đến Hoa Viên Online!', 'Bạn có 5 hạt cà rốt và 50 xu để bắt đầu.'], ['🌱', 'Gieo & chăm sóc', 'Chọn hạt, chạm ô trống để gieo. Chạm cây đang lớn để tưới, chạm cây chín để thu hoạch.'], ['👥', 'Bạn bè thời gian thực', 'Bấm ➕ để kết bạn bằng tên tài khoản. Vườn bạn bè cập nhật trực tiếp, có thể tặng xu cho nhau.'], ['🏆', 'Bảng xếp hạng', 'Mọi người chơi đều chung một bảng xếp hạng, không chia theo máy chủ riêng.']];
function tut(i) { const o = $('#tu'); if (i >= TUT.length) { return o.hidden = true; } const t = TUT[i]; o.hidden = false;
 o.innerHTML = '<div class="box tc"><div class="big">' + t[0] + '</div><h3>' + t[1] + '</h3><p>' + t[2] + '</p><div class="row"><button class="btn g" id="sk">Bỏ qua</button><button class="btn" id="nx">' + (i === TUT.length - 1 ? 'Bắt đầu chơi' : 'Tiếp') + '</button></div></div>';
 $('#nx').onclick = () => tut(i + 1); $('#sk').onclick = () => tut(99); }

/* ---------- Đăng nhập / Đăng ký ---------- */
function authScreen(mode) { const w = $('#auth'); w.hidden = false;
 w.innerHTML = '<div class="box tc"><h1>🌻 Hoa Viên Online</h1><div class="tabs"><button class="btn ' + (mode === 'in' ? '' : 'g') + '" id="ti">Đăng nhập</button><button class="btn ' + (mode === 'up' ? '' : 'g') + '" id="tu2">Tạo tài khoản</button></div>' +
  (mode === 'up' ? '<input id="un" maxlength="15" placeholder="Tên tài khoản (chữ, số, _)">' : '<input id="un" maxlength="15" placeholder="Tên tài khoản">') +
  '<input id="pw" type="password" placeholder="Mật khẩu (≥ 6 ký tự)"><div class="err" id="ae"></div><button class="btn" id="go" style="width:100%">' + (mode === 'up' ? 'Tạo tài khoản' : 'Đăng nhập') + '</button><p class="fine">Tài khoản của bạn, dùng được trên mọi thiết bị.</p></div>';
 $('#ti').onclick = () => authScreen('in'); $('#tu2').onclick = () => authScreen('up');
 $('#go').onclick = async () => { const e = $('#ae'); e.textContent = ''; const n = $('#un').value.trim(), p = $('#pw').value;
  if (!UOK(n)) return e.textContent = 'Tên 3–15 ký tự: chữ, số, dấu _.'; if (p.length < 6) return e.textContent = 'Mật khẩu tối thiểu 6 ký tự.';
  $('#go').textContent = 'Đang xử lý…';
  try { if (mode === 'up') { const cred = await createUserWithEmailAndPassword(auth, emailOf(n), p);
    await setDoc(doc(db, 'users', cred.user.uid), { username: n, c: 50, xp: 0, n: 6, sel: 'ca', seeds: { ca: 5 }, pl: NEWPL(6), harv: 0, mus: 1, friends: [], createdAt: serverTimestamp(), lastActive: serverTimestamp() }); }
   else await signInWithEmailAndPassword(auth, emailOf(n), p); }
  catch (err) { $('#go').textContent = mode === 'up' ? 'Tạo tài khoản' : 'Đăng nhập';
   const m = { 'auth/email-already-in-use': 'Tên tài khoản đã tồn tại.', 'auth/invalid-credential': 'Sai tên tài khoản hoặc mật khẩu.', 'auth/wrong-password': 'Sai tên tài khoản hoặc mật khẩu.', 'auth/user-not-found': 'Không tìm thấy tài khoản này.', 'auth/network-request-failed': 'Không có mạng, hãy kiểm tra kết nối.' }[err.code];
   e.textContent = m || ('Lỗi: ' + err.code); } }; }

/* ---------- Loading ---------- */
const TIPS = ['Chạm ô đất trống để gieo hạt', 'Tưới nước giúp cây chín nhanh hơn', 'Kết bạn để xem vườn nhau trực tiếp', 'Bảng xếp hạng là chung cho mọi người chơi'];
let p = 0; const iv = setInterval(() => { p += 3 + Math.random() * 6; $('#lb').style.width = Math.min(p, 100) + '%'; $('#tip').textContent = TIPS[Math.min(3, p / 26 | 0)];
 if (p >= 100) { clearInterval(iv); $('#load').classList.add('off'); } }, 110);

let unsubReq = null, unsubAcc = null, unsubInbox = null;
onAuthStateChanged(auth, async user => {
 [unsubMe, unsubReq, unsubAcc, unsubInbox].forEach(u => u && u()); Object.values(unsubFriends).forEach(u => u()); unsubFriends = {}; friendsDocs = {};
 if (!user) { me = null; G = null; $('#game').hidden = true; authScreen('in'); return; }
 me = user; $('#auth').hidden = true; $('#game').hidden = false;
 const ref = doc(db, 'users', user.uid); const snap = await getDoc(ref); if (!snap.exists()) { await setDoc(ref, newGarden()); }
 unsubMe = onSnapshot(ref, s => { G = s.data(); while (G.pl.length < G.n) G.pl.push(null); draw(); if (!G.tut) { tut(0); updateDoc(ref, { tut: 1 }); } music(); ico(); });
 unsubReq = watchRequests(); unsubAcc = watchAccepted(); unsubInbox = watchInbox();
});
window.addEventListener('beforeunload', () => clearTimeout(saveTimer));
