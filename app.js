import { FIREBASE_CONFIG } from './firebase-config.js';
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, onAuthStateChanged, signOut, sendPasswordResetEmail } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { getDatabase, ref, set, get, update, push, onValue, remove, runTransaction, query, orderByChild, limitToLast } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js';
import { Chess } from 'https://cdn.jsdelivr.net/npm/chess.js@1.0.0-beta.6/+esm';
import * as Bot from './engine.js';
import * as Online from './online.js';

const app = initializeApp(FIREBASE_CONFIG);
const auth = getAuth(app);
const db = getDatabase(app);

/* ---------- Utils ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
let toastT;
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 1800); }
const fmtTime = ms => { ms = Math.max(0, ms); const s = Math.ceil(ms/1000); const m = Math.floor(s/60); return m + ':' + String(s%60).padStart(2,'0'); };

/* ---------- Audio ---------- */
let actx = null, vol = 0.6, soundOn = true;
function initAudio(){ if (actx) return; try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch(e){} }
function beep(f, d, type='sine', v=0.1, delay=0){
  if (!actx || !soundOn) return;
  const t = actx.currentTime + delay;
  const o = actx.createOscillator(), g = actx.createGain();
  o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0008, t + d);
  o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + d + 0.05);
}
const SFX = {
  move: () => beep(520, 0.06, 'triangle', 0.08),
  capture: () => { beep(320, 0.08, 'sawtooth', 0.1); beep(220, 0.1, 'triangle', 0.08, 0.04); },
  check: () => { beep(880, 0.12, 'sine', 0.1); beep(1100, 0.15, 'sine', 0.08, 0.06); },
  castle: () => { beep(440, 0.06, 'triangle', 0.08); beep(660, 0.08, 'triangle', 0.08, 0.06); },
  win: () => { [523,659,784,1046].forEach((f,i)=>beep(f,0.2,'triangle',0.09,i*0.1)); },
  lose: () => { [392,330,262].forEach((f,i)=>beep(f,0.3,'sine',0.09,i*0.12)); },
  draw: () => beep(440, 0.25, 'sine', 0.08),
};

/* ---------- Local storage settings ---------- */
const Settings = {
  load() { try { return JSON.parse(localStorage.getItem('chess_arena_settings') || '{}'); } catch(e){ return {}; } },
  save(s) { try { localStorage.setItem('chess_arena_settings', JSON.stringify(s)); } catch(e){} },
  get(k, d) { const s = this.load(); return k in s ? s[k] : d; },
  set(k, v) { const s = this.load(); s[k] = v; this.save(s); }
};
let settings = Settings.load();
soundOn = settings.sound !== false;
vol = settings.volume ?? 0.6;

/* ---------- State ---------- */
let user = null;            // firebase user
let profile = null;         // { name, elo, avatar, avatarColor, stats }
let currentView = 'home';
let game = null;            // { chess, mode, myColor, level, roomId, timeControl, clocks, lastMoveAt, ... }
let roomListener = null;
let clockInterval = null;
let botThinking = false;
let selectedSq = null;
let legalTargets = [];
let flipped = false;
let pendingPromotion = null;
let reviewState = null;
let matchmakingActive = false;

/* ---------- Piece SVG (chuyên nghiệp, không emoji) ---------- */
const SVG_PIECES = {
  p: (fill, stroke) => `<circle cx="22.5" cy="13" r="6" fill="${fill}" stroke="${stroke}" stroke-width="2"/><path d="M22.5 19c-6 0-10 5-10 11 0 5 4 8 10 8s10-3 10-8c0-6-4-11-10-11z" fill="${fill}" stroke="${stroke}" stroke-width="2"/><path d="M12 40h21c2 0 3 2 2 3H10c-1-1 0-3 2-3z" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`,
  r: (fill, stroke) => `<path d="M11 12h5v4h4v-4h5v4h4v-4h5v9l-4 3v14l4 3v4H11v-4l4-3V24l-4-3z" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`,
  n: (fill, stroke) => `<path d="M22 9c-5 0-9 3-10 8l-4 3 3 3 4-2c0 4 2 7 5 9l-4 10h19l-2-12c2-3 2-7 0-10-3-5-7-9-11-9z" fill="${fill}" stroke="${stroke}" stroke-width="2"/><circle cx="25" cy="17" r="1.6" fill="${stroke}"/>`,
  b: (fill, stroke) => `<path d="M22.5 8c-4 4-8 8-8 13 0 4 3 7 8 8 5-1 8-4 8-8 0-5-4-9-8-13z" fill="${fill}" stroke="${stroke}" stroke-width="2"/><path d="M22.5 5v6M19.5 8h6" stroke="${stroke}" stroke-width="2.5" stroke-linecap="round"/><path d="M13 42h19c2 0 3 2 2 3H11c-1-1 0-3 2-3z" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`,
  q: (fill, stroke) => `<path d="M10 14l5 7 4-10 3 11 4-11 3 11 4-10 5 7-3 22H13z" fill="${fill}" stroke="${stroke}" stroke-width="2"/><circle cx="10" cy="13" r="2.5" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/><circle cx="19" cy="10" r="2.5" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/><circle cx="28" cy="10" r="2.5" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/><circle cx="35" cy="13" r="2.5" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/><path d="M14 39h19v5H12z" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`,
  k: (fill, stroke) => `<path d="M22.5 6v8M18.5 10h8" stroke="${stroke}" stroke-width="3" stroke-linecap="round"/><path d="M12 16h21l-3 7 3 7H12l3-7z" fill="${fill}" stroke="${stroke}" stroke-width="2"/><path d="M13 42h19c2 0 3 2 2 3H11c-1-1 0-3 2-3z" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`,
};

function pieceSVG(type, color) {
  const isWhite = color === 'w';
  const fill = isWhite ? 'var(--piece-w)' : 'var(--piece-b)';
  const stroke = isWhite ? 'var(--piece-ws)' : 'var(--piece-bs)';
  const body = (SVG_PIECES[type] || SVG_PIECES.p)(fill, stroke);
  return `<svg class="piece" viewBox="0 0 45 45" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
}

/* ---------- Router ---------- */
function setView(v) {
  currentView = v;
  location.hash = '#/' + v;
  renderNav();
  renderView();
}
window.addEventListener('hashchange', () => {
  const v = (location.hash || '#/home').replace('#/','') || 'home';
  if (v !== currentView) { currentView = v; renderNav(); renderView(); }
});

const VIEWS = [
  { id: 'home', label: 'Trang chủ', icon: '⌂' },
  { id: 'bot', label: 'Chơi Bot', icon: '🤖' },
  { id: 'online', label: 'Trực tuyến', icon: '🌐' },
  { id: 'friends', label: 'Bạn bè', icon: '👥' },
  { id: 'history', label: 'Lịch sử', icon: '📜' },
  { id: 'leaderboard', label: 'Xếp hạng', icon: '🏆' },
  { id: 'profile', label: 'Hồ sơ', icon: '👤' },
  { id: 'settings', label: 'Cài đặt', icon: '⚙' },
];

function renderNav() {
  const nav = $('#nav'), mob = $('#mobilenav');
  if (!nav || !mob) return;
  nav.innerHTML = '';
  mob.innerHTML = '';
  VIEWS.forEach(v => {
    if (v.id === 'admin') return;
    const b = document.createElement('button');
    b.textContent = v.label;
    b.className = currentView === v.id ? 'on' : '';
    b.onclick = () => setView(v.id);
    nav.appendChild(b);
    const m = document.createElement('button');
    m.className = currentView === v.id ? 'on' : '';
    m.innerHTML = `<span class="ico">${v.icon}</span>${v.label}`;
    m.onclick = () => setView(v.id);
    mob.appendChild(m);
  });
  if (profile && profile.role === 'admin') {
    const a = document.createElement('button');
    a.textContent = 'Admin'; a.className = currentView === 'admin' ? 'on' : '';
    a.onclick = () => setView('admin');
    nav.appendChild(a);
  }
}

function renderUserBox() {
  const box = $('#userbox'); if (!box || !profile) return;
  const initial = (profile.name || '?')[0].toUpperCase();
  box.innerHTML = `
    <div class="avatar" style="background:${profile.avatarColor || '#4ade80'}">${initial}</div>
    <div><b>${esc(profile.name)}</b><br><small>Elo ${profile.elo || 1200}</small></div>
  `;
}

/* ---------- Auth screen ---------- */
function renderAuth(mode = 'login') {
  const w = $('#authScreen');
  w.hidden = false;
  w.innerHTML = `<div class="auth-box">
    <h1>♞ Chess Arena</h1>
    <div class="sub">Chơi cờ vua trực tuyến · Elo · Bạn bè</div>
    <div class="auth-tabs">
      <button id="tabLogin" class="${mode==='login'?'on':''}">Đăng nhập</button>
      <button id="tabRegister" class="${mode==='register'?'on':''}">Đăng ký</button>
    </div>
    <div id="authFields"></div>
    <div class="err" id="authErr"></div>
    <button class="btn full" id="authGo">${mode==='login'?'Đăng nhập':'Tạo tài khoản'}</button>
    <a class="auth-link" id="forgotLink">Quên mật khẩu?</a>
    <p style="text-align:center;color:var(--muted);font-size:11px;margin-top:14px">Dữ liệu lưu trên Firebase</p>
  </div>`;
  const fields = $('#authFields');
  if (mode === 'login') {
    fields.innerHTML = `
      <div class="field"><label>Email hoặc tên tài khoản</label><input id="loginId" autocomplete="username" placeholder="email hoặc username"></div>
      <div class="field"><label>Mật khẩu</label><input id="loginPw" type="password" autocomplete="current-password" placeholder="••••••"></div>`;
  } else {
    fields.innerHTML = `
      <div class="field"><label>Tên tài khoản</label><input id="regName" maxlength="16" placeholder="3–16 ký tự, chữ/số/_"></div>
      <div class="field"><label>Email</label><input id="regEmail" type="email" autocomplete="email" placeholder="you@example.com"></div>
      <div class="field"><label>Mật khẩu</label><input id="regPw" type="password" autocomplete="new-password" placeholder="≥ 6 ký tự"></div>
      <div class="field"><label>Nhập lại mật khẩu</label><input id="regPw2" type="password" autocomplete="new-password" placeholder="nhập lại mật khẩu"></div>`;
  }
  $('#tabLogin').onclick = () => renderAuth('login');
  $('#tabRegister').onclick = () => renderAuth('register');
  $('#forgotLink').onclick = async () => {
    const id = mode === 'login' ? $('#loginId').value.trim() : '';
    if (!id) return toast('Nhập email trước để khôi phục');
    let email = id.includes('@') ? id : null;
    if (!email) { const uid = await findUidByUsername(id); if (uid) { const snap = await get(ref(db, 'users/' + uid + '/email')); email = snap.val(); } }
    if (!email) return toast('Không tìm thấy email');
    try { await sendPasswordResetEmail(auth, email); toast('Đã gửi email khôi phục'); } catch(e) { toast('Lỗi: ' + e.message); }
  };
  $('#authGo').onclick = async () => {
    const err = $('#authErr'); err.textContent = '';
    try {
      if (mode === 'login') {
        const id = $('#loginId').value.trim(), pw = $('#loginPw').value;
        if (!id || !pw) throw new Error('Nhập đủ thông tin');
        let email = id;
        if (!id.includes('@')) {
          const uid = await findUidByUsername(id);
          if (!uid) throw new Error('Không tìm thấy tài khoản');
          const snap = await get(ref(db, 'users/' + uid + '/email'));
          email = snap.val();
        }
        await signInWithEmailAndPassword(auth, email, pw);
      } else {
        const name = $('#regName').value.trim();
        const email = $('#regEmail').value.trim();
        const pw = $('#regPw').value, pw2 = $('#regPw2').value;
        if (!/^[a-zA-Z0-9_]{3,16}$/.test(name)) throw new Error('Tên 3–16 ký tự: chữ, số, _');
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error('Email không hợp lệ');
        if (pw.length < 6) throw new Error('Mật khẩu tối thiểu 6 ký tự');
        if (pw !== pw2) throw new Error('Mật khẩu nhập lại không khớp');
        const key = name.toLowerCase();
        const ex = await get(ref(db, 'usernames/' + key));
        if (ex.exists()) throw new Error('Tên tài khoản đã tồn tại');
        const cred = await createUserWithEmailAndPassword(auth, email, pw);
        const uid = cred.user.uid;
        await runTransaction(ref(db, 'usernames/' + key), (v) => v === null ? uid : v);
        if ((await get(ref(db, 'usernames/' + key))).val() !== uid) throw new Error('Tên tài khoản đã bị chiếm');
        await set(ref(db, 'users/' + uid), {
          uid, username: name, name, email,
          elo: 1200, avatar: '', avatarColor: '#4ade80',
          role: 'user', banned: false,
          stats: { games: 0, wins: 0, losses: 0, draws: 0 },
          createdAt: Date.now(), lastSeen: Date.now()
        });
      }
    } catch (e) {
      const map = {
        'auth/email-already-in-use': 'Email đã được sử dụng',
        'auth/invalid-credential': 'Sai tài khoản hoặc mật khẩu',
        'auth/wrong-password': 'Sai mật khẩu',
        'auth/user-not-found': 'Tài khoản không tồn tại',
        'auth/invalid-email': 'Email không hợp lệ',
        'auth/network-request-failed': 'Mất kết nối mạng'
      };
      err.textContent = map[e.code] || e.message || 'Lỗi đăng nhập';
    }
  };
}

async function findUidByUsername(name) {
  const snap = await get(ref(db, 'usernames/' + name.toLowerCase()));
  return snap.exists() ? snap.val() : null;
}

/* ---------- Boot / Auth state ---------- */
onAuthStateChanged(auth, async (u) => {
  if (!u) {
    user = null; profile = null;
    $('#authScreen').hidden = false;
    $('#appScreen').hidden = true;
    $('#gameOverlay').hidden = true;
    renderAuth('login');
    return;
  }
  user = u;
  await loadProfile();
  if (profile && profile.banned) {
    toast('Tài khoản của bạn đã bị khóa');
    await signOut(auth);
    return;
  }
  Online.init(db, u.uid, profile);
  Online.presence();
  $('#authScreen').hidden = true;
  $('#appScreen').hidden = false;
  renderUserBox();
  const hash = (location.hash || '#/home').replace('#/','') || 'home';
  currentView = hash;
  renderNav();
  renderView();
  Online.listenIncomingMatches((roomId) => {
    toast('Có lời mời vào phòng ' + roomId);
    enterOnlineRoom(roomId);
  });
});

async function loadProfile() {
  const snap = await get(ref(db, 'users/' + user.uid));
  if (snap.exists()) profile = snap.val();
  else {
    const name = user.email ? user.email.split('@')[0] : 'player';
    profile = {
      uid: user.uid, username: name, name, email: user.email,
      elo: 1200, avatar: '', avatarColor: '#4ade80', role: 'user', banned: false,
      stats: { games: 0, wins: 0, losses: 0, draws: 0 }, createdAt: Date.now(), lastSeen: Date.now()
    };
    await set(ref(db, 'users/' + user.uid), profile);
  }
  profile.uid = user.uid;
}

/* ---------- Render main view ---------- */
function renderView() {
  const v = $('#view'); if (!v) return;
  if (!profile) return;
  const map = { home: renderHome, bot: renderBotSetup, online: renderOnlineLobby, friends: renderFriends, history: renderHistory, leaderboard: renderLeaderboard, profile: renderProfile, settings: renderSettings, admin: renderAdmin };
  const fn = map[currentView] || renderHome;
  v.innerHTML = '';
  fn(v);
}

/* ---------- HOME ---------- */
function renderHome(v) {
  const s = profile.stats || { games: 0, wins: 0, losses: 0, draws: 0 };
  const wr = s.games ? Math.round(s.wins / s.games * 100) : 0;
  v.innerHTML = `
    <div class="hero">
      <h1>Chào ${esc(profile.name)} 👋</h1>
      <p>Chơi cờ vua trực tuyến với bạn bè, đấu với Bot 6 cấp độ, leo bảng xếp hạng Elo.</p>
      <div class="hero-actions">
        <button class="btn" id="homePlay">♟️ Chơi trực tuyến</button>
        <button class="btn ghost" id="homeBot">🤖 Chơi với Bot</button>
      </div>
    </div>
    <div class="grid cards">
      <div class="card"><h3>Elo hiện tại</h3><div class="big">${profile.elo || 1200}</div><p>Hạng của bạn trên toàn cầu.</p></div>
      <div class="card"><h3>Tổng trận</h3><div class="big">${s.games}</div><p>Thắng ${s.wins} · Thua ${s.losses} · Hòa ${s.draws}</p></div>
      <div class="card"><h3>Tỷ lệ thắng</h3><div class="big">${wr}%</div><p>Dựa trên ${s.games} trận đã chơi.</p></div>
      <div class="card"><h3>Cấp độ</h3><div class="big">Lv ${Math.floor(Math.sqrt(s.games)) + 1}</div><p>Chơi nhiều để tăng cấp.</p></div>
    </div>
    <div class="section-title">Chế độ chơi</div>
    <div class="grid cards">
      <div class="card"><h3>🤖 Chơi với Bot</h3><p>6 cấp độ: Người mới → Chuyên gia. Chọn trắng/đen, thời gian.</p><button class="btn" onclick="location.hash='#/bot'">Bắt đầu</button></div>
      <div class="card"><h3>🌐 Chơi trực tuyến</h3><p>Tìm trận theo Elo hoặc tạo phòng mã riêng.</p><button class="btn" onclick="location.hash='#/online'">Vào sảnh</button></div>
      <div class="card"><h3>👥 Bạn bè</h3><p>Kết bạn, mời vào phòng, chat trong trận.</p><button class="btn ghost" onclick="location.hash='#/friends'">Bạn bè</button></div>
      <div class="card"><h3>🏆 Bảng xếp hạng</h3><p>Top người chơi toàn cầu theo Elo.</p><button class="btn ghost" onclick="location.hash='#/leaderboard'">Xem</button></div>
    </div>`;
  $('#homePlay').onclick = () => setView('online');
  $('#homeBot').onclick = () => setView('bot');
}

/* ---------- BOT SETUP ---------- */
function renderBotSetup(v) {
  v.innerHTML = `
    <div class="hero"><h1>🤖 Chơi với Bot</h1><p>Bot thực sự tính toán bằng engine minimax. 6 cấp độ khác biệt.</p></div>
    <div class="panel">
      <div class="field"><label>Cấp độ Bot</label>
        <div class="opt-row" id="lvlOpts">
          <button class="chip" data-l="1">1 · Người mới</button>
          <button class="chip on" data-l="2">2 · Dễ</button>
          <button class="chip" data-l="3">3 · Bình thường</button>
          <button class="chip" data-l="4">4 · Khó</button>
          <button class="chip" data-l="5">5 · Rất khó</button>
          <button class="chip" data-l="6">6 · Chuyên gia</button>
        </div>
      </div>
      <div class="field"><label>Bạn cầm quân</label>
        <div class="opt-row" id="colorOpts">
          <button class="chip on" data-c="w">♔ Trắng</button>
          <button class="chip" data-c="b">♚ Đen</button>
        </div>
      </div>
      <div class="field"><label>Thời gian</label>
        <div class="opt-row" id="timeOpts">
          <button class="chip" data-t="180">3+0</button>
          <button class="chip on" data-t="300">5+0</button>
          <button class="chip" data-t="600">10+0</button>
          <button class="chip" data-t="900">15+10</button>
          <button class="chip" data-t="0">Không giới hạn</button>
        </div>
      </div>
      <button class="btn full" id="startBot">▶ Bắt đầu</button>
    </div>`;
  let level = 2, color = 'w', time = 300;
  v.querySelectorAll('#lvlOpts .chip').forEach(b => b.onclick = () => { level = +b.dataset.l; v.querySelectorAll('#lvlOpts .chip').forEach(x=>x.classList.toggle('on', x===b)); });
  v.querySelectorAll('#colorOpts .chip').forEach(b => b.onclick = () => { color = b.dataset.c; v.querySelectorAll('#colorOpts .chip').forEach(x=>x.classList.toggle('on', x===b)); });
  v.querySelectorAll('#timeOpts .chip').forEach(b => b.onclick = () => { time = +b.dataset.t; v.querySelectorAll('#timeOpts .chip').forEach(x=>x.classList.toggle('on', x===b)); });
  $('#startBot').onclick = () => startLocalGame({ level, color, time });
}

/* ---------- ONLINE LOBBY ---------- */
function renderOnlineLobby(v) {
  v.innerHTML = `
    <div class="hero"><h1>🌐 Chơi trực tuyến</h1><p>Tìm đối thủ theo Elo hoặc tạo phòng riêng.</p></div>
    <div class="panel">
      <h3 style="margin-bottom:10px">Tìm trận nhanh (theo Elo)</h3>
      <div class="opt-row" id="mmTime">
        <button class="chip" data-t="180">3+0</button>
        <button class="chip on" data-t="300">5+0</button>
        <button class="chip" data-t="600">10+0</button>
      </div>
      <div class="row" style="margin-top:10px">
        <button class="btn" id="btnFind">🔍 Tìm đối thủ</button>
        <button class="btn ghost" id="btnCancel" hidden>Hủy tìm</button>
      </div>
      <p class="small" id="mmStatus" style="color:var(--muted);font-size:12px;margin-top:6px"></p>
    </div>
    <div class="panel">
      <h3 style="margin-bottom:10px">Phòng riêng</h3>
      <div class="row">
        <button class="btn ghost" id="btnCreate">➕ Tạo phòng</button>
        <div style="display:flex;gap:6px;flex:1">
          <input id="joinCode" placeholder="Nhập mã phòng (VD: RABC12)" maxlength="8" style="text-transform:uppercase">
          <button class="btn" id="btnJoin">Vào</button>
        </div>
      </div>
      <p id="roomCodeBox" style="margin-top:10px;font-weight:800;color:var(--accent)"></p>
    </div>`;
  let mmTime = 300;
  v.querySelectorAll('#mmTime .chip').forEach(b => b.onclick = () => { mmTime = +b.dataset.t; v.querySelectorAll('#mmTime .chip').forEach(x=>x.classList.toggle('on', x===b)); });
  $('#btnFind').onclick = async () => {
    try {
      await Online.startMatchmaking({ initial: mmTime, increment: 0 });
      matchmakingActive = true;
      $('#btnFind').hidden = true; $('#btnCancel').hidden = false;
      $('#mmStatus').textContent = 'Đang tìm đối thủ...';
      const tryFind = async () => {
        if (!matchmakingActive) return;
        const roomId = await Online.tryClaimMatch({ initial: mmTime, increment: 0 });
        if (roomId) {
          matchmakingActive = false;
          $('#btnFind').hidden = false; $('#btnCancel').hidden = true;
          $('#mmStatus').textContent = '';
          enterOnlineRoom(roomId);
        } else setTimeout(tryFind, 2000);
      };
      tryFind();
    } catch (e) { toast(e.message); }
  };
  $('#btnCancel').onclick = async () => {
    matchmakingActive = false;
    await Online.cancelMatchmaking();
    $('#btnFind').hidden = false; $('#btnCancel').hidden = true;
    $('#mmStatus').textContent = '';
  };
  $('#btnCreate').onclick = async () => {
    try {
      const color = Math.random() < 0.5 ? 'w' : 'b';
      const roomId = await Online.createRoom({ timeControl: { initial: 300, increment: 0 }, color });
      $('#roomCodeBox').innerHTML = `Mã phòng: <span style="font-size:20px;letter-spacing:2px">${roomId}</span><br><small style="color:var(--muted);font-weight:500">Chia sẻ mã này cho đối thủ hoặc bạn bè</small>`;
      toast('Đã tạo phòng ' + roomId);
      enterOnlineRoom(roomId, true);
    } catch (e) { toast(e.message); }
  };
  $('#btnJoin').onclick = async () => {
    const code = $('#joinCode').value.trim().toUpperCase();
    if (!code) return toast('Nhập mã phòng');
    try { await Online.joinRoom(code); enterOnlineRoom(code); }
    catch (e) { toast(e.message); }
  };
}

/* ---------- FRIENDS ---------- */
function renderFriends(v) {
  v.innerHTML = `
    <div class="hero"><h1>👥 Bạn bè</h1><p>Kết bạn bằng tên tài khoản, mời vào phòng cờ.</p></div>
    <div class="panel">
      <div class="search-row"><input id="friendSearch" placeholder="Tên tài khoản..." maxlength="16"><button id="btnAddFriend">Kết bạn</button></div>
      <p id="friendMsg" class="small" style="color:var(--muted);font-size:12px"></p>
    </div>
    <div class="section-title">Lời mời kết bạn</div>
    <div class="list" id="reqList"></div>
    <div class="section-title">Bạn bè của bạn</div>
    <div class="list" id="friendList"><p style="color:var(--muted);font-size:13px">Đang tải...</p></div>
    <div class="section-title">Lời mời vào phòng</div>
    <div class="list" id="inviteList"></div>`;
  $('#btnAddFriend').onclick = async () => {
    const n = $('#friendSearch').value.trim();
    try { await Online.sendFriendRequest(n); $('#friendMsg').textContent = 'Đã gửi lời mời tới ' + n; $('#friendSearch').value = ''; }
    catch (e) { $('#friendMsg').textContent = e.message; }
  };
  loadFriendRequests();
  loadFriends();
  loadInvites();
}
function loadFriendRequests() {
  const box = $('#reqList'); if (!box) return;
  onValue(ref(db, 'friendRequests/' + user.uid), snap => {
    const val = snap.val() || {};
    const items = Object.entries(val);
    box.innerHTML = items.length ? items.map(([uid, d]) => `
      <div class="list-item"><div class="avatar" style="background:#4ade80">${(d.name||'?')[0].toUpperCase()}</div>
      <div class="grow"><b>${esc(d.name)}</b><small>Muốn kết bạn</small></div>
      <div class="right"><button class="btn small" data-acc="${uid}">Chấp nhận</button><button class="btn small ghost" data-rej="${uid}">Từ chối</button></div></div>
    `).join('') : '<p style="color:var(--muted);font-size:13px">Không có lời mời.</p>';
    box.querySelectorAll('[data-acc]').forEach(b => b.onclick = async () => { await Online.acceptFriendRequest(b.dataset.acc); toast('Đã chấp nhận'); });
    box.querySelectorAll('[data-rej]').forEach(b => b.onclick = async () => { await Online.rejectFriendRequest(b.dataset.rej); toast('Đã từ chối'); });
  });
}
function loadFriends() {
  const box = $('#friendList'); if (!box) return;
  onValue(ref(db, 'users/' + user.uid + '/friends'), async snap => {
    const val = snap.val() || {};
    const items = Object.keys(val);
    if (!items.length) { box.innerHTML = '<p style="color:var(--muted);font-size:13px">Chưa có bạn bè.</p>'; return; }
    box.innerHTML = '';
    for (const fuid of items) {
      const pSnap = await get(ref(db, 'users/' + fuid));
      const p = pSnap.val(); if (!p) continue;
      const pres = await get(ref(db, 'presence/' + fuid));
      const onl = pres.exists() && pres.val().online;
      const div = document.createElement('div');
      div.className = 'list-item';
      div.innerHTML = `<div class="avatar" style="background:${p.avatarColor || '#4ade80'}">${(p.name||'?')[0].toUpperCase()}</div>
        <div class="grow"><b>${esc(p.name)} ${onl?'<span class="pill win">Online</span>':''}</b><small>Elo ${p.elo || 1200}</small></div>
        <div class="right"><button class="btn small ghost" data-invite="${fuid}">Mời đấu</button><button class="btn small" data-view="${fuid}">Hồ sơ</button></div>`;
      box.appendChild(div);
      div.querySelector('[data-invite]').onclick = async () => {
        const roomId = await Online.createRoom({ timeControl: { initial: 300, increment: 0 }, color: 'w' });
        await Online.inviteFriend(fuid, roomId);
        toast('Đã mời ' + p.name + ' vào phòng ' + roomId);
      };
      div.querySelector('[data-view]').onclick = () => openFriendProfile(p);
    }
  });
}
function loadInvites() {
  const box = $('#inviteList'); if (!box) return;
  onValue(ref(db, 'invites/' + user.uid), snap => {
    const val = snap.val() || {};
    const items = Object.entries(val);
    box.innerHTML = items.length ? items.map(([roomId, d]) => `
      <div class="list-item"><div class="grow"><b>${esc(d.name)}</b><small>Mời bạn vào phòng ${roomId}</small></div>
      <div class="right"><button class="btn small" data-join="${roomId}">Vào</button><button class="btn small ghost" data-decline="${roomId}">Từ chối</button></div></div>
    `).join('') : '<p style="color:var(--muted);font-size:13px">Không có lời mời.</p>';
    box.querySelectorAll('[data-join]').forEach(b => b.onclick = async () => {
      const rid = b.dataset.join;
      try { await Online.joinRoom(rid); await Online.removeInvite(rid); enterOnlineRoom(rid); } catch(e) { toast(e.message); }
    });
    box.querySelectorAll('[data-decline]').forEach(b => b.onclick = () => Online.removeInvite(b.dataset.decline));
  });
}
function openFriendProfile(p) {
  openModal(`<h2>${esc(p.name)}</h2>
    <div style="display:flex;gap:12px;align-items:center;margin:10px 0">
      <div class="avatar" style="width:56px;height:56px;background:${p.avatarColor || '#4ade80'};font-size:22px">${(p.name||'?')[0].toUpperCase()}</div>
      <div><b>Elo ${p.elo || 1200}</b><br><small style="color:var(--muted)">Tổng trận: ${p.stats?.games || 0}</small></div>
    </div>
    <p style="font-size:13px;color:var(--muted)">Thắng ${p.stats?.wins || 0} · Thua ${p.stats?.losses || 0} · Hòa ${p.stats?.draws || 0}</p>`);
}

/* ---------- HISTORY ---------- */
function renderHistory(v) {
  v.innerHTML = `<div class="hero"><h1>📜 Lịch sử đấu</h1><p>Các trận đã chơi gần đây.</p></div>
    <div class="list" id="historyList"><p style="color:var(--muted);font-size:13px">Đang tải...</p></div>`;
  onValue(query(ref(db, 'games'), orderByChild('endedAt'), limitToLast(50)), snap => {
    const val = snap.val() || {};
    const items = Object.entries(val).sort((a,b) => b[1].endedAt - a[1].endedAt);
    const mine = items.filter(([,g]) => g.white === user.uid || g.black === user.uid);
    const box = $('#historyList');
    box.innerHTML = mine.length ? mine.map(([id, g]) => {
      const isWhite = g.white === user.uid;
      const opp = isWhite ? g.blackName : g.whiteName;
      const result = g.result?.winner;
      const outcome = result === 'draw' ? 'Hòa' : (result === (isWhite ? 'w' : 'b') ? 'Thắng' : 'Thua');
      const cls = outcome === 'Thắng' ? 'win' : outcome === 'Thua' ? 'loss' : 'draw';
      return `<div class="list-item"><div class="grow"><b>${esc(opp || '?')}</b><small>${new Date(g.endedAt).toLocaleString('vi-VN')} · ${outcome}</small></div>
        <div class="right"><span class="pill ${cls}">${outcome}</span><button class="btn small ghost" data-review="${id}">Xem lại</button></div></div>`;
    }).join('') : '<p style="color:var(--muted);font-size:13px">Chưa có trận nào.</p>';
    box.querySelectorAll('[data-review]').forEach(b => b.onclick = () => openReview(b.dataset.review));
  });
}

async function openReview(gameId) {
  const snap = await get(ref(db, 'games/' + gameId));
  if (!snap.exists()) return toast('Không tìm thấy trận');
  const g = snap.val();
  reviewState = { game: g, index: 0, chess: new Chess() };
  $('#gameOverlay').hidden = false;
  renderReviewUI();
}

/* ---------- LEADERBOARD ---------- */
function renderLeaderboard(v) {
  v.innerHTML = `<div class="hero"><h1>🏆 Bảng xếp hạng</h1><p>Top người chơi theo Elo.</p></div>
    <div class="opt-row" style="margin-bottom:12px" id="lbTabs">
      <button class="chip on" data-t="all">Toàn cầu</button>
      <button class="chip" data-t="week">Tuần</button>
      <button class="chip" data-t="month">Tháng</button>
    </div>
    <div class="list" id="lbList"><p style="color:var(--muted);font-size:13px">Đang tải...</p></div>`;
  let tab = 'all';
  const load = () => {
    onValue(query(ref(db, 'users'), orderByChild('elo'), limitToLast(50)), snap => {
      const val = snap.val() || {};
      let arr = Object.values(val).filter(u => !u.banned && u.name);
      arr.sort((a,b) => (b.elo||0) - (a.elo||0));
      if (tab !== 'all') {
        const ms = tab === 'week' ? 7*86400000 : 30*86400000;
        arr = arr.filter(u => u.lastGameAt && Date.now() - u.lastGameAt < ms);
      }
      const box = $('#lbList');
      box.innerHTML = arr.length ? arr.map((u, i) => `
        <div class="list-item"><b style="width:24px;text-align:center">${i+1}</b>
        <div class="avatar" style="background:${u.avatarColor||'#4ade80'}">${(u.name||'?')[0].toUpperCase()}</div>
        <div class="grow"><b>${esc(u.name)}</b><small>${u.elo||1200} Elo</small></div></div>
      `).join('') : '<p style="color:var(--muted);font-size:13px">Chưa có dữ liệu.</p>';
    });
  };
  v.querySelectorAll('#lbTabs .chip').forEach(b => b.onclick = () => { tab = b.dataset.t; v.querySelectorAll('#lbTabs .chip').forEach(x=>x.classList.toggle('on', x===b)); load(); });
  load();
}

/* ---------- PROFILE ---------- */
function renderProfile(v) {
  const s = profile.stats || {};
  v.innerHTML = `
    <div class="hero"><h1>👤 Hồ sơ cá nhân</h1><p>Thông tin tài khoản và thống kê.</p></div>
    <div class="panel" style="display:flex;gap:14px;align-items:center;flex-wrap:wrap">
      <div class="avatar" style="width:74px;height:74px;font-size:30px;background:${profile.avatarColor || '#4ade80'}">${(profile.name||'?')[0].toUpperCase()}</div>
      <div style="flex:1">
        <h2 style="font-size:20px;font-weight:900">${esc(profile.name)}</h2>
        <p style="color:var(--muted);font-size:12px">ID: ${user.uid.slice(0,12)}…</p>
        <p style="color:var(--muted);font-size:12px">Elo: <b>${profile.elo || 1200}</b> · Lv ${Math.floor(Math.sqrt((s.games||0))) + 1}</p>
      </div>
      <button class="btn small" id="btnEditProfile">Chỉnh sửa</button>
    </div>
    <div class="grid cards">
      <div class="card"><h3>Tổng trận</h3><div class="big">${s.games||0}</div></div>
      <div class="card"><h3>Thắng</h3><div class="big" style="color:#4ade80">${s.wins||0}</div></div>
      <div class="card"><h3>Thua</h3><div class="big" style="color:#ef4444">${s.losses||0}</div></div>
      <div class="card"><h3>Hòa</h3><div class="big" style="color:#ffd54a">${s.draws||0}</div></div>
    </div>`;
  $('#btnEditProfile').onclick = () => openEditProfile();
}
function openEditProfile() {
  const colors = ['#4ade80','#60a5fa','#f472b6','#fbbf24','#a78bfa','#f87171','#34d399','#fb923c'];
  openModal(`<h2>Chỉnh sửa hồ sơ</h2>
    <div class="field"><label>Tên hiển thị</label><input id="editName" value="${esc(profile.name || '')}" maxlength="16"></div>
    <div class="field"><label>Avatar URL (tuỳ chọn)</label><input id="editAvatar" value="${esc(profile.avatar || '')}" placeholder="https://..."></div>
    <div class="field"><label>Màu avatar</label><div class="opt-row" id="colorOpts">${colors.map(c=>`<button class="chip ${profile.avatarColor===c?'on':''}" data-c="${c}" style="background:${c};border-color:${c};color:#000">${c}</button>`).join('')}</div></div>
    <button class="btn full" id="saveProfile">Lưu</button>`);
  let color = profile.avatarColor || '#4ade80';
  document.querySelectorAll('#colorOpts .chip').forEach(b => b.onclick = () => { color = b.dataset.c; document.querySelectorAll('#colorOpts .chip').forEach(x=>x.classList.toggle('on', x===b)); });
  $('#saveProfile').onclick = async () => {
    const name = $('#editName').value.trim() || profile.name;
    const avatar = $('#editAvatar').value.trim();
    await update(ref(db, 'users/' + user.uid), { name, avatar, avatarColor: color });
    profile.name = name; profile.avatar = avatar; profile.avatarColor = color;
    Online.init(db, user.uid, profile);
    closeModal(); renderUserBox(); renderView(); toast('Đã lưu hồ sơ');
  };
}

/* ---------- SETTINGS ---------- */
function renderSettings(v) {
  v.innerHTML = `<div class="hero"><h1>⚙ Cài đặt</h1><p>Tuỳ chỉnh bàn cờ, âm thanh, hiệu ứng.</p></div>
    <div class="panel">
      <div class="setting-row"><div><label>Bàn cờ</label><small>Chọn màu bàn cờ</small></div>
        <select id="setTheme" style="width:150px">
          <option value="green">Xanh lá</option><option value="brown">Nâu gỗ</option><option value="blue">Xanh biển</option><option value="gray">Xám</option>
        </select></div>
      <div class="setting-row"><div><label>Bộ quân cờ</label><small>Kiểu quân</small></div>
        <select id="setPieces" style="width:150px"><option value="classic">Cổ điển</option><option value="neo">Hiện đại</option></select></div>
      <div class="setting-row"><div><label>Âm thanh</label><small>Bật/tắt tiếng khi đi quân</small></div>
        <div class="switch ${soundOn?'on':''}" id="setSound"></div></div>
      <div class="setting-row"><div><label>Âm lượng</label><small>${Math.round(vol*100)}%</small></div>
        <input type="range" id="setVol" min="0" max="100" value="${Math.round(vol*100)}" style="width:150px"></div>
      <div class="setting-row"><div><label>Ngôn ngữ</label><small>Tiếng Việt / English</small></div>
        <select id="setLang" style="width:150px"><option value="vi">Tiếng Việt</option><option value="en">English</option></select></div>
      <div class="setting-row"><div><label>Đăng xuất</label><small>Thoát khỏi tài khoản</small></div>
        <button class="btn small danger" id="btnLogout">Đăng xuất</button></div>
    </div>`;
  $('#setTheme').value = settings.theme || 'green';
  $('#setTheme').onchange = e => { settings.theme = e.target.value; Settings.set('theme', e.target.value); applyTheme(); };
  $('#setPieces').value = settings.pieces || 'classic';
  $('#setPieces').onchange = e => { Settings.set('pieces', e.target.value); };
  $('#setSound').onclick = e => { soundOn = !soundOn; Settings.set('sound', soundOn); e.currentTarget.classList.toggle('on', soundOn); };
  $('#setVol').oninput = e => { vol = e.target.value/100; Settings.set('volume', vol); };
  $('#setLang').value = settings.lang || 'vi';
  $('#setLang').onchange = e => { Settings.set('lang', e.target.value); toast('Đã đổi ngôn ngữ (áp dụng lần sau)'); };
  $('#btnLogout').onclick = () => signOut(auth);
}

function applyTheme() {
  const t = settings.theme || 'green';
  const map = {
    green: ['#e9eedf','#4a6b52'],
    brown: ['#f0d9b5','#b58863'],
    blue: ['#dee3e6','#8ca2ad'],
    gray: ['#e0e0e0','#7a7a7a']
  }[t] || ['#e9eedf','#4a6b52'];
  document.documentElement.style.setProperty('--sq-light', map[0]);
  document.documentElement.style.setProperty('--sq-dark', map[1]);
}

/* ---------- GAME ENGINE LOCAL ---------- */
function startLocalGame({ level, color, time }) {
  initAudio();
  game = {
    mode: 'bot',
    chess: new Chess(),
    myColor: color,
    level,
    roomId: null,
    timeControl: time > 0 ? { initial: time, increment: 0 } : null,
    clocks: time > 0 ? { w: time*1000, b: time*1000 } : null,
    lastMoveAt: Date.now(),
    startedAt: Date.now(),
    finished: false,
    lastMove: null,
    captured: { w: [], b: [] },
  };
  flipped = color === 'b';
  selectedSq = null; legalTargets = [];
  $('#gameOverlay').hidden = false;
  renderGame();
  startClock();
  if (color === 'b') botMove();
}

function enterOnlineRoom(roomId, isHost = false) {
  initAudio();
  Online.clearListeners();
  game = {
    mode: 'online',
    chess: new Chess(),
    myColor: 'w',
    roomId,
    room: null,
    finished: false,
    lastMove: null,
    captured: { w: [], b: [] },
    chat: {},
  };
  $('#gameOverlay').hidden = false;
  Online.listenRoom(roomId, (room) => {
    if (!room) { toast('Phòng đã đóng'); exitGame(); return; }
    game.room = room;
    game.myColor = room.host.uid === user.uid ? room.hostColor : (room.hostColor === 'w' ? 'b' : 'w');
    flipped = game.myColor === 'b';
    if (room.fen !== game.chess.fen()) {
      game.chess = new Chess(room.fen);
      if (room.moves && room.moves.length) {
        const lastSan = room.moves[room.moves.length - 1];
        game.lastMove = lastSan;
      }
    }
    game.clocks = room.clocks;
    game.lastMoveAt = room.lastMoveAt;
    game.chat = room.chat || {};
    if (room.status === 'finished' && !game.finished) {
      game.finished = true;
      finishOnlineGame(room);
    }
    renderGame();
  });
  startClock();
}

function renderGame() {
  if (!game) return;
  const chess = game.chess;
  const board = chess.board();
  const boardEl = $('#board');
  if (!boardEl) return;
  boardEl.innerHTML = '';
  const files = ['a','b','c','d','e','f','g','h'];
  let rows = board;
  let fileOrder = files.slice();
  if (flipped) { rows = rows.slice().reverse(); fileOrder = fileOrder.slice().reverse(); }
  for (let r = 0; r < 8; r++) {
    const rank = flipped ? r + 1 : 8 - r;
    for (let f = 0; f < 8; f++) {
      const fileIdx = flipped ? 7 - f : f;
      const sq = files[fileIdx] + rank;
      const p = rows[r][f];
      const isLight = (r + f) % 2 === 0;
      const div = document.createElement('div');
      div.className = 'sq ' + (isLight ? 'light' : 'dark');
      div.dataset.sq = sq;
      if (game.lastMove && (game.lastMove === sq)) div.classList.add('last');
      if (selectedSq === sq) div.classList.add('sel');
      if (legalTargets.includes(sq)) div.classList.add('legal');
      if (p) div.classList.add('has-piece');
      // check highlight
      if (chess.inCheck && chess.inCheck()) {
        const kingSq = findKingSquare(chess, chess.turn());
        if (kingSq === sq) div.classList.add('check');
      }
      if (p) div.innerHTML = pieceSVG(p.type, p.color);
      if (f === 0 && !flipped || f === 7 && flipped) {
        // rank label
        const rankEl = document.createElement('span');
        rankEl.className = 'coord coord-rank';
        rankEl.textContent = rank;
        div.appendChild(rankEl);
      }
      if (r === 7) {
        const fileEl = document.createElement('span');
        fileEl.className = 'coord coord-file';
        fileEl.textContent = files[fileIdx];
        div.appendChild(fileEl);
      }
      div.onclick = () => onSquareClick(sq);
      boardEl.appendChild(div);
    }
  }
  renderSidePanel();
}

function findKingSquare(chess, color) {
  const b = chess.board();
  const files = ['a','b','c','d','e','f','g','h'];
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
    const p = b[r][f];
    if (p && p.type === 'k' && p.color === color) return files[f] + (8 - r);
  }
  return null;
}

function renderSidePanel() {
  if (!game) return;
  const chess = game.chess;
  const moves = chess.history();
  const movesList = $('#movesList');
  if (movesList) {
    let html = '';
    for (let i = 0; i < moves.length; i += 2) {
      const num = Math.floor(i/2) + 1;
      html += `<span><span class="mvnum">${num}.</span> ${moves[i]} ${moves[i+1] ? moves[i+1] : ''}</span>`;
    }
    movesList.innerHTML = html || '<span style="color:var(--muted)">Chưa có nước đi</span>';
    movesList.scrollTop = movesList.scrollHeight;
  }
  const status = $('#statusLine');
  if (status) {
    if (game.mode === 'review') status.textContent = 'Chế độ xem lại';
    else if (game.finished) status.textContent = 'Trận đấu đã kết thúc';
    else if (game.mode === 'bot' && botThinking) status.textContent = 'Bot đang tính...';
    else {
      const turnName = chess.turn() === 'w' ? 'Trắng' : 'Đen';
      status.textContent = `Lượt: ${turnName}` + (chess.inCheck && chess.inCheck() ? ' · Chiếu vua!' : '');
    }
  }
  // Strips
  const topStrip = $('#topStrip'), bottomStrip = $('#bottomStrip');
  if (topStrip && bottomStrip) {
    if (game.mode === 'online' && game.room) {
      const host = game.room.host, guest = game.room.guest;
      const myColor = game.myColor;
      const topPlayer = myColor === 'w' ? guest : host;
      const bottomPlayer = myColor === 'w' ? host : guest;
      topStrip.innerHTML = playerStripHtml(topPlayer, game.room.turn === (myColor === 'w' ? 'b' : 'w'));
      bottomStrip.innerHTML = playerStripHtml(bottomPlayer, game.room.turn === myColor);
    } else {
      const botName = 'Bot Lv ' + (game.level || 3);
      topStrip.innerHTML = `<div class="avatar" style="background:#334155">🤖</div><div class="name">${botName}</div><div class="turn-dot"></div>`;
      bottomStrip.innerHTML = `<div class="avatar" style="background:${profile.avatarColor || '#4ade80'}">${(profile.name||'?')[0].toUpperCase()}</div><div class="name">${esc(profile.name)}</div><small class="elo">Elo ${profile.elo || 1200}</small><div class="turn-dot"></div>`;
    }
  }
  // Clocks
  const ct = $('#clockTop'), cb = $('#clockBottom');
  if (ct && cb) {
    if (game.clocks) {
      const myColor = game.mode === 'online' ? game.myColor : game.myColor;
      const topColor = myColor === 'w' ? 'b' : 'w';
      ct.textContent = fmtTime(game.clocks[topColor]);
      cb.textContent = fmtTime(game.clocks[myColor]);
      const turn = game.mode === 'online' ? (game.room && game.room.turn) : game.chess.turn();
      ct.classList.toggle('active', turn === topColor);
      cb.classList.toggle('active', turn === myColor);
      ct.classList.toggle('low', game.clocks[topColor] < 20000);
      cb.classList.toggle('low', game.clocks[myColor] < 20000);
    } else {
      ct.textContent = '∞'; cb.textContent = '∞';
    }
  }
  // Chat
  const log = $('#chatLog');
  if (log) {
    if (game.mode === 'online' && game.chat) {
      const entries = Object.values(game.chat).sort((a,b) => a.ts - b.ts);
      log.innerHTML = entries.map(c => `<div class="cmsg"><b>${esc(c.name)}:</b> ${esc(c.text)}</div>`).join('');
      log.scrollTop = log.scrollHeight;
    } else {
      log.innerHTML = '<div style="color:var(--muted)">Chat chỉ khả dụng trong trận online.</div>';
    }
  }
}
function playerStripHtml(p, active) {
  if (!p) return '<div class="name">Đang chờ đối thủ...</div>';
  return `<div class="avatar" style="background:${p.avatarColor || '#4ade80'}">${(p.name||'?')[0].toUpperCase()}</div>
    <div class="name">${esc(p.name)}</div><small class="elo">Elo ${p.elo || 1200}</small>
    <div class="turn-dot"></div>`;
}

/* ---------- Click / Move ---------- */
function onSquareClick(sq) {
  if (!game || game.finished || game.mode === 'review') return;
  if (game.mode === 'bot' && game.chess.turn() !== game.myColor) return;
  if (game.mode === 'online') {
    if (!game.room || game.room.turn !== game.myColor) return;
  }
  const chess = game.chess;
  const piece = chess.get(sq);
  if (selectedSq && legalTargets.includes(sq)) {
    attemptMove(selectedSq, sq);
    return;
  }
  if (piece && piece.color === chess.turn()) {
    if (game.mode === 'bot' && piece.color !== game.myColor) return;
    if (game.mode === 'online' && piece.color !== game.myColor) return;
    selectedSq = sq;
    legalTargets = chess.moves({ square: sq, verbose: true }).map(m => m.to);
    renderGame();
    return;
  }
  selectedSq = null; legalTargets = [];
  renderGame();
}

async function attemptMove(from, to) {
  const chess = game.chess;
  const moves = chess.moves({ square: from, verbose: true });
  const candidate = moves.find(m => m.to === to);
  if (!candidate) return;
  if (candidate.promotion) {
    pendingPromotion = { from, to };
    openPromotion();
    return;
  }
  await doMove({ from, to });
}

function openPromotion() {
  const modal = $('#promoModal');
  modal.hidden = false;
  modal.innerHTML = `<div class="modal-box"><h2>Phong cấp</h2><div class="promo-opts">
    ${['q','r','b','n'].map(t => `<button data-p="${t}">${pieceSVG(t, game.myColor)}</button>`).join('')}
  </div></div>`;
  modal.querySelectorAll('[data-p]').forEach(b => b.onclick = async () => {
    const promo = b.dataset.p;
    modal.hidden = true;
    const { from, to } = pendingPromotion; pendingPromotion = null;
    await doMove({ from, to, promotion: promo });
  });
}

async function doMove(move) {
  if (!game) return;
  const chess = game.chess;
  if (game.mode === 'bot') {
    let m = null;
    try { m = chess.move({ from: move.from, to: move.to, promotion: move.promotion || 'q' }); } catch(e){}
    if (!m) { toast('Nước đi không hợp lệ'); return; }
    game.lastMove = m.to;
    playMoveSound(m);
    selectedSq = null; legalTargets = [];
    renderGame();
    if (checkGameEndLocal()) return;
    await botMove();
  } else if (game.mode === 'online') {
    try {
      await Online.makeMove(game.roomId, move);
      selectedSq = null; legalTargets = [];
    } catch(e) { toast(e.message); }
  }
}

function playMoveSound(m) {
  initAudio();
  if (m.captured) SFX.capture();
  else if (m.san && m.san.includes('+')) SFX.check();
  else if (m.san && (m.san.includes('O-O'))) SFX.castle();
  else SFX.move();
}

async function botMove() {
  if (!game || game.mode !== 'bot' || game.finished) return;
  if (game.chess.turn() === game.myColor) return;
  botThinking = true;
  renderSidePanel();
  try {
    const move = await Bot.findBestMove(game.chess.fen(), game.level || 3);
    if (!move) { botThinking = false; return; }
    let m = null;
    try { m = game.chess.move({ from: move.from, to: move.to, promotion: move.promotion || 'q' }); } catch(e){}
    if (m) {
      game.lastMove = m.to;
      playMoveSound(m);
      renderGame();
      checkGameEndLocal();
    }
  } catch(e) { console.error(e); }
  botThinking = false;
  renderSidePanel();
}

function checkGameEndLocal() {
  const chess = game.chess;
  if (chess.isCheckmate()) {
    game.finished = true;
    const winner = chess.turn() === 'w' ? 'b' : 'w';
    endLocalGame(winner, 'checkmate');
    return true;
  }
  if (chess.isDraw()) {
    game.finished = true;
    endLocalGame('draw', chess.isStalemate() ? 'stalemate' : 'draw');
    return true;
  }
  return false;
}

async function endLocalGame(winner, reason) {
  stopClock();
  if (winner === 'draw') { SFX.draw(); }
  else if (winner === game.myColor) { SFX.win(); }
  else { SFX.lose(); }
  const myWin = winner === game.myColor;
  const oldElo = profile.elo || 1200;
  // For bot games, do not change Elo (or optional small change). We'll not change Elo vs bot.
  showResult({
    title: winner === 'draw' ? 'Hòa cờ' : myWin ? 'Chiến thắng!' : 'Thua cuộc',
    icon: winner === 'draw' ? '🤝' : myWin ? '🏆' : '💀',
    reason,
    eloChange: 0,
    onRematch: () => { $('#resultModal').hidden = true; startLocalGame({ level: game.level, color: game.myColor, time: game.timeControl ? game.timeControl.initial : 0 }); }
  });
}

/* ---------- Online finish / Elo ---------- */
async function finishOnlineGame(room) {
  stopClock();
  const result = room.result;
  if (!result) return;
  const myColor = game.myColor;
  const winner = result.winner;
  const myWin = winner === myColor;
  const draw = winner === 'draw';
  if (draw) SFX.draw(); else if (myWin) SFX.win(); else SFX.lose();

  // Elo calculation (client fallback). In production, Cloud Function finishGame should handle this.
  const myUid = user.uid;
  const oppUid = room.host.uid === myUid ? (room.guest && room.guest.uid) : room.host.uid;
  const myEloBefore = profile.elo || 1200;
  const oppEloBefore = room.host.uid === myUid ? (room.guest.elo || 1200) : room.host.elo || 1200;
  let myDelta = 0, oppDelta = 0;
  if (oppUid) {
    const score = draw ? 0.5 : (myWin ? 1 : 0);
    const expected = 1 / (1 + Math.pow(10, (oppEloBefore - myEloBefore) / 400));
    const K = 32;
    myDelta = Math.round(K * (score - expected));
    oppDelta = -myDelta;
  }
  const myEloAfter = Math.max(100, myEloBefore + myDelta);
  // Update own profile
  if (myDelta !== 0) {
    try {
      await runTransaction(ref(db, 'users/' + myUid + '/elo'), (elo) => {
        const cur = elo || 1200;
        return Math.max(100, cur + myDelta);
      });
    } catch(e){}
  }
  // Update stats
  try {
    const statsSnap = await get(ref(db, 'users/' + myUid + '/stats'));
    const st = statsSnap.val() || { games: 0, wins: 0, losses: 0, draws: 0 };
    st.games = (st.games || 0) + 1;
    if (draw) st.draws = (st.draws || 0) + 1;
    else if (myWin) st.wins = (st.wins || 0) + 1;
    else st.losses = (st.losses || 0) + 1;
    await update(ref(db, 'users/' + myUid), { stats: st, lastGameAt: Date.now() });
    profile.stats = st;
    profile.elo = myEloAfter;
  } catch(e){}
  // Save game record once
  try {
    const exists = await get(ref(db, 'games/' + room.id));
    if (!exists.exists()) {
      await Online.saveGameResult(room.id, result, { [myUid]: myEloBefore, [oppUid]: oppEloBefore }, { [myUid]: myEloAfter, [oppUid]: oppEloBefore + oppDelta }, room);
    }
  } catch(e){}
  // Update opponent stats if present (best-effort)
  if (oppUid && oppDelta !== 0) {
    try {
      await runTransaction(ref(db, 'users/' + oppUid + '/elo'), (elo) => {
        const cur = elo || 1200;
        return Math.max(100, cur + oppDelta);
      });
    } catch(e){}
  }
  showResult({
    title: draw ? 'Hòa cờ' : myWin ? 'Chiến thắng!' : 'Thua cuộc',
    icon: draw ? '🤝' : myWin ? '🏆' : '💀',
    reason: result.reason,
    eloChange: myDelta,
    onRematch: () => { exitGame(); setView('online'); }
  });
}

function showResult({ title, icon, reason, eloChange, onRematch }) {
  const m = $('#resultModal'); m.hidden = false;
  const reasonText = {
    checkmate: 'Chiếu hết', timeout: 'Hết giờ', resign: 'Đầu hàng',
    agreement: 'Thỏa thuận hòa', stalemate: 'Hết nước đi (hòa)',
    draw: 'Hòa theo luật', threefold: 'Lặp 3 lần'
  }[reason] || reason || '';
  m.innerHTML = `<div class="modal-box result-box">
    <div class="big-icon">${icon}</div>
    <h2>${title}</h2>
    <p style="color:var(--muted);font-size:13px">${reasonText}</p>
    ${eloChange !== 0 ? `<div class="elo-change">Elo: ${eloChange > 0 ? `<span class="up">+${eloChange}</span>` : `<span class="down">${eloChange}</span>`}</div>` : ''}
    <div class="row" style="margin-top:16px">
      <button class="btn" id="resRematch">Chơi lại</button>
      <button class="btn ghost" id="resClose">Đóng</button>
    </div>
  </div>`;
  $('#resRematch').onclick = () => { m.hidden = true; onRematch && onRematch(); };
  $('#resClose').onclick = () => { m.hidden = true; };
}

/* ---------- Clock ---------- */
function startClock() {
  stopClock();
  clockInterval = setInterval(() => {
    if (!game || game.finished) return;
    if (!game.clocks) return;
    const now = Date.now();
    const elapsed = now - game.lastMoveAt;
    let turn;
    if (game.mode === 'online' && game.room) turn = game.room.turn;
    else turn = game.chess.turn();
    const myColor = game.myColor;
    const topColor = myColor === 'w' ? 'b' : 'w';
    const cTop = Math.max(0, game.clocks[topColor] - (turn === topColor ? elapsed : 0));
    const cBot = Math.max(0, game.clocks[myColor] - (turn === myColor ? elapsed : 0));
    const ct = $('#clockTop'), cb = $('#clockBottom');
    if (ct) ct.textContent = fmtTime(cTop);
    if (cb) cb.textContent = fmtTime(cBot);
    if (turn === topColor && cTop <= 0) {
      game.finished = true;
      if (game.mode === 'online') Online.timeoutLoss(game.roomId, topColor);
      else endLocalGame(myColor, 'timeout');
    }
    if (turn === myColor && cBot <= 0) {
      game.finished = true;
      if (game.mode === 'online') Online.timeoutLoss(game.roomId, myColor);
      else endLocalGame(topColor, 'timeout');
    }
  }, 100);
}
function stopClock() { if (clockInterval) { clearInterval(clockInterval); clockInterval = null; } }

/* ---------- Review ---------- */
function renderReviewUI() {
  if (!reviewState) return;
  const { game: g, index, chess } = reviewState;
  // build chess at index
  const c = new Chess();
  for (let i = 0; i < index && i < g.moves.length; i++) c.move(g.moves[i]);
  reviewState.chess = c;
  game = {
    mode: 'review', chess: c, myColor: 'w', roomId: null, finished: true,
    lastMove: null, captured: { w: [], b: [] }, timeControl: g.timeControl,
    clocks: null, level: null
  };
  selectedSq = null; legalTargets = [];
  renderGame();
  $('#statusLine').textContent = `Xem lại: nước ${index}/${g.moves.length} · ${g.result?.winner === 'draw' ? 'Hòa' : g.result?.winner === 'w' ? 'Trắng thắng' : 'Đen thắng'}`;
  $('#btnResign').hidden = true; $('#btnDraw').hidden = true; $('#btnUndo').hidden = true;
  $('#btnReviewPrev').hidden = false; $('#btnReviewNext').hidden = false;
  $('#btnReviewPrev').onclick = () => { if (reviewState.index > 0) { reviewState.index--; renderReviewUI(); } };
  $('#btnReviewNext').onclick = () => { if (reviewState.index < reviewState.game.moves.length) { reviewState.index++; renderReviewUI(); } };
}

/* ---------- Game controls ---------- */
function bindGameControls() {
  $('#btnResign').onclick = async () => {
    if (!game || game.finished || game.mode === 'review') return;
    if (!confirm('Đầu hàng?')) return;
    if (game.mode === 'online') await Online.resign(game.roomId);
    else endLocalGame(game.myColor === 'w' ? 'b' : 'w', 'resign');
  };
  $('#btnDraw').onclick = async () => {
    if (!game || game.finished || game.mode === 'review') return;
    if (game.mode === 'online') {
      if (game.room && game.room.drawOffer && game.room.drawOffer !== user.uid) {
        await Online.acceptDraw(game.roomId);
      } else {
        await Online.offerDraw(game.roomId);
        toast('Đã đề nghị hòa');
      }
    } else {
      if (confirm('Đề nghị hòa với Bot?')) endLocalGame('draw', 'agreement');
    }
  };
  $('#btnUndo').onclick = () => {
    if (!game || game.mode !== 'bot' || game.finished) return;
    try {
      game.chess.undo();
      game.chess.undo();
      game.lastMove = null;
      renderGame();
      toast('Đã hoàn tác');
    } catch(e){}
  };
  $('#btnFlip').onclick = () => { flipped = !flipped; renderGame(); };
  $('#btnBack').onclick = () => exitGame();
  $('#chatSend').onclick = () => {
    const inp = $('#chatInput');
    if (!inp.value.trim() || game.mode !== 'online') return;
    Online.sendChat(game.roomId, inp.value.trim());
    inp.value = '';
  };
  $('#chatInput').onkeydown = e => { if (e.key === 'Enter') $('#chatSend').click(); };
  $('#btnReviewPrev').hidden = true;
  $('#btnReviewNext').hidden = true;
}

function exitGame() {
  stopClock();
  Online.clearListeners();
  game = null;
  reviewState = null;
  $('#gameOverlay').hidden = true;
  $('#resultModal').hidden = true;
  if (currentView) renderView();
}

/* ---------- ADMIN ---------- */
function renderAdmin(v) {
  if (!profile || profile.role !== 'admin') { v.innerHTML = '<div class="hero"><h1>Không có quyền</h1></div>'; return; }
  v.innerHTML = `<div class="hero"><h1>🛡️ Admin Dashboard</h1><p>Quản lý người chơi và trận đấu.</p></div>
    <div class="panel"><input id="admSearch" placeholder="Tìm theo tên..."></div>
    <div class="panel" style="overflow-x:auto"><table class="table" id="admTable"><thead><tr><th>Tên</th><th>Elo</th><th>Trận</th><th>Trạng thái</th><th></th></tr></thead><tbody></tbody></table></div>`;
  onValue(ref(db, 'users'), snap => {
    const val = snap.val() || {};
    const list = Object.values(val);
    const q = ($('#admSearch').value || '').toLowerCase();
    const filtered = q ? list.filter(u => (u.name||'').toLowerCase().includes(q) || (u.username||'').toLowerCase().includes(q)) : list;
    const tb = $('#admTable tbody');
    tb.innerHTML = filtered.map(u => `<tr>
      <td>${esc(u.name || u.username)}</td><td>${u.elo || 1200}</td><td>${u.stats?.games || 0}</td>
      <td>${u.banned ? '<span class="pill loss">Bị khóa</span>' : '<span class="pill win">Hoạt động</span>'}</td>
      <td><button class="btn small ${u.banned?'':'danger'}" data-ban="${u.uid}" data-state="${u.banned?1:0}">${u.banned?'Mở khóa':'Khóa'}</button></td>
    </tr>`).join('');
    tb.querySelectorAll('[data-ban]').forEach(b => b.onclick = async () => {
      const uid = b.dataset.ban, banned = b.dataset.state === '1';
      await update(ref(db, 'users/' + uid), { banned: !banned });
      toast(!banned ? 'Đã khóa tài khoản' : 'Đã mở khóa');
    });
  });
  $('#admSearch').oninput = () => { const e = new Event('input'); };
}

/* ---------- Modal helpers ---------- */
function openModal(html) {
  const m = $('#modal'); m.hidden = false;
  m.innerHTML = `<div class="modal-box"><button class="modal-close" id="mClose">✕</button>${html}</div>`;
  $('#mClose').onclick = closeModal;
  m.onclick = e => { if (e.target.id === 'modal') closeModal(); };
}
function closeModal() { $('#modal').hidden = true; }

/* ---------- Init ---------- */
function init() {
  applyTheme();
  Online.init(db, null, null);
  bindGameControls();
  $('#loading').classList.add('off');
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(()=>{});
  // hash default
  if (!location.hash) location.hash = '#/home';
}
init();
