// ====== Hoa Viên Online — Đợt 1 hoàn chỉnh (khóa cây + nhặt nhanh + ẩn UID + fix vườn bạn) ======
import { CFG } from './firebase-config.js';
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, onAuthStateChanged, signOut } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { getFirestore, doc, setDoc, getDoc, updateDoc, onSnapshot, collection, addDoc, deleteDoc, query, where, orderBy, limit, getDocs, serverTimestamp, enableIndexedDbPersistence, runTransaction } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import { petCanvas, cropCanvas, bldCanvas, playerCanvas, pixelParticle } from './pixel.js';
import { PETS, PET_BY, PET_GACHA } from './pets.js';
import { createBattle, battleAction, petStats } from './battle.js';
import { initAudio, sfx, petCry, playTheme, stopTheme, setVolumes, setSoundOn, resume as audioResume } from './audio.js';
import { initAdmin, isAdmin, openAdminPanel } from './admin.js';

const app = initializeApp(CFG), auth = getAuth(app), db = getFirestore(app);
enableIndexedDbPersistence(db).catch(() => {});
const $ = s => document.querySelector(s);
const on = (sel, ev, fn) => { const e = $(sel); if (e) e[ev] = fn; return e; };
let tt;
function toast(m) { const t = $('#toast'); if (!t) return; t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2200); }
const UOK = n => /^[a-z0-9_]{3,15}$/i.test(n);
const emailOf = n => n.toLowerCase() + '@hoavien.app';
const todayStr = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const NO_ACC = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').toLowerCase();
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];

/* ---------- Canvas helpers ---------- */
const cropImg = (c, prog, size) => cropCanvas(c, prog, size).toDataURL();
function cropTag(c, prog, size) { return `<img src="${cropImg(c, prog, size)}" class="pix" style="width:${size}px;height:${size}px">`; }
function petTag(p, size) { return `<img src="${petCanvas(p, size).toDataURL()}" class="pix" style="width:${size}px;height:${size}px">`; }
function bldTag(kind, size) { return `<img src="${bldCanvas(kind, size).toDataURL()}" class="pix" style="width:${size}px;height:${size}px">`; }
function playerTag(size) { return `<img src="${playerCanvas(size).toDataURL()}" class="pix" style="width:${size}px;height:${size}px">`; }
function heartLockIcon(size) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 16;
  const x = cv.getContext('2d'); x.imageSmoothingEnabled = false;
  x.fillStyle = '#e91e63';
  x.fillRect(3, 4, 3, 2); x.fillRect(10, 4, 3, 2);
  x.fillRect(2, 6, 12, 4); x.fillRect(4, 10, 8, 2); x.fillRect(6, 12, 4, 1);
  x.fillStyle = '#ff80ab'; x.fillRect(4, 5, 1, 1); x.fillRect(11, 5, 1, 1);
  x.fillStyle = '#ffd54a'; x.fillRect(6, 8, 4, 3); x.fillStyle = '#000'; x.fillRect(7, 9, 2, 1);
  cv.style.width = cv.style.height = size + 'px'; cv.style.imageRendering = 'pixelated';
  return `<img src="${cv.toDataURL()}" class="pix" style="width:${size}px;height:${size}px">`;
}

/* ---------- Crops ---------- */
const RAW = [
  { id:'ca', n:'Cà rốt', kind:'veg', p:20, s:30, l:1, q:2, c:'#ff8a2b', d:'Nhanh, dễ trồng.' },
  { id:'lu', n:'Lúa mì', kind:'tree', p:60, s:60, l:2, q:3, c:'#e8b830', d:'Chín vàng óng.' },
  { id:'ct', n:'Cà chua', kind:'veg', p:150, s:90, l:3, q:2, c:'#e8372c', d:'Đỏ mọng.' },
  { id:'dau', n:'Dâu tây', kind:'fruit', p:350, s:120, l:4, q:3, c:'#ef3b5a', d:'Ngọt thơm.' },
  { id:'bi', n:'Bí ngô', kind:'veg', p:800, s:180, l:5, q:1, c:'#ff8a1f', d:'To lớn.' },
  { id:'hd', n:'Hướng dương', kind:'flower', p:1800, s:240, l:6, q:2, c:'#ffd21f', d:'Hoa mặt trời.' },
  { id:'nh', n:'Nho', kind:'fruit', p:3000, s:300, l:8, q:4, c:'#8b3a9e', r:1, d:'Hiếm · sai quả.' },
  { id:'dh', n:'Dưa hấu', kind:'fruit', p:5000, s:360, l:10, q:1, c:'#3a8a35', r:1, d:'Hiếm · siêu lợi nhuận.' },
  { id:'hh', n:'Hoa hồng', kind:'flower', p:8000, s:420, l:12, q:3, c:'#d13058', r:1, d:'Hiếm · quý phái.' },
  { id:'sen', n:'Sen', kind:'flower', p:15000, s:600, l:15, q:1, c:'#f59ac0', r:1, d:'Huyền thoại.' },
  { id:'cx', n:'Cải xanh', kind:'veg', p:40, s:45, l:2, q:2, c:'#4caf50', d:'Rau xanh.' },
  { id:'dl', n:'Dưa leo', kind:'veg', p:220, s:110, l:3, q:3, c:'#3f8f3f', d:'Giòn mát.' },
  { id:'ngo', n:'Ngô', kind:'tree', p:500, s:150, l:4, q:3, c:'#ffd54a', d:'Bắp vàng.' },
  { id:'kt', n:'Khoai tây', kind:'veg', p:650, s:200, l:5, q:4, c:'#c9a26b', d:'Củ ngon.' },
  { id:'ctim', n:'Cà tím', kind:'veg', p:1100, s:260, l:6, q:2, c:'#7b3fa0', d:'Tím mọng.' },
  { id:'dua', n:'Dứa', kind:'fruit', p:2200, s:330, l:7, q:2, c:'#f2c94c', d:'Chua ngọt.' },
  { id:'xoai', n:'Xoài', kind:'fruit', p:4000, s:400, l:9, q:2, c:'#ffb300', d:'Chín thơm.' },
  { id:'tao', n:'Táo', kind:'fruit', p:6500, s:460, l:11, q:3, c:'#e53935', d:'Đỏ giòn.' },
  { id:'dua2', n:'Dừa', kind:'tree', p:11000, s:520, l:13, q:1, c:'#8d6e63', d:'Cây cao.' },
  { id:'xp', n:'Xương rồng', kind:'flower', p:20000, s:700, l:16, q:2, c:'#43a047', d:'Huyền thoại.' },
];
const CR = RAW.map(c => ({ ...c, v: Math.round(c.p * 1.5), sv: Math.round(c.p * 1.5 / c.q), x: Math.ceil(c.p / 4), petXp: Math.max(5, Math.round(Math.sqrt(c.p) * 3)) }));
const by = id => CR.find(c => c.id === id);

const NEWPL = n => Array.from({ length: n }, () => null);
const lvl = xp => Math.floor(Math.sqrt(Math.max(0, +xp || 0) / 40)) + 1;
const dur = p => { const c = p && by(p.k); return c ? c.s * 1000 * (p.w ? .75 : 1) : 0; };
const left = p => { const d = dur(p); return (d && p && Number.isFinite(+p.t)) ? (+p.t + d - (p.boost || 0) - Date.now()) : 0; };
const fmt = ms => { const s = Math.ceil(Math.max(0, ms) / 1000); return s >= 3600 ? Math.floor(s / 3600) + 'g ' + Math.floor(s % 3600 / 60) + 'p' : Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

/* ---------- Weather ---------- */
const WSLOT = 120000;
const WEATHER = [
  { id:'wet', n:'Mưa rào', ic:'🌧️', w:30, mul:2, ch:.40, dur:70, d:'Mưa tưới cây' },
  { id:'wind', n:'Gió mát', ic:'🍃', w:24, mul:1.5, ch:.32, dur:70, d:'Gió nhẹ' },
  { id:'heat', n:'Nắng gắt', ic:'🔥', w:16, mul:3, ch:.16, dur:55, d:'Nắng nóng' },
  { id:'snow', n:'Tuyết rơi', ic:'❄️', w:10, mul:4, ch:.09, dur:55, d:'Tuyết phủ' },
  { id:'storm', n:'Sấm sét', ic:'⚡', w:6, mul:8, ch:.035, dur:40, d:'Sét đánh' },
  { id:'rainbow', n:'Cầu vồng', ic:'🌈', w:3, mul:10, ch:.02, dur:45, d:'Bảy sắc' },
  { id:'blood', n:'Trăng máu', ic:'🌕', w:1.5, mul:15, ch:.012, dur:40, d:'Huyền bí' },
  { id:'aurora', n:'Cực quang', ic:'🌌', w:.8, mul:20, ch:.008, dur:40, d:'Cực hiếm' },
];
const WX = id => WEATHER.find(w => w.id === id);
const WMUL = ids => (ids || []).reduce((m, id) => m * (WX(id) ? WX(id).mul : 1), 1);
const WLBL = ids => (ids || []).map(id => WX(id) ? WX(id).ic + ' ' + WX(id).n : '').join(' + ');
function srng(seed) { let s = (Math.imul(seed | 0, 2654435761) >>> 0) || 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
function weatherOfSlot(slot) { const R = srng(slot + 1), tot = WEATHER.reduce((a, w) => a + w.w, 0); let r = R() * tot, p = WEATHER[0]; for (const w of WEATHER) { r -= w.w; if (r <= 0) { p = w; break; } } const st = slot * WSLOT; return { w:p, slot, startAt:st, endAt:st + p.dur * 1000 }; }
function currentWeather() { const now = Date.now(), s = Math.floor(now / WSLOT), ev = weatherOfSlot(s); return now < ev.endAt ? ev : null; }

/* ---------- State ---------- */
let me = null, G = null, unsubMe = null, unsubFriends = {}, friendsDocs = {}, lastLv = 0;
let unsubReq = null, unsubAcc = null, unsubInbox = null, unsubChat = null;
let modalUnsubs = [], reqDocs = [];
let wxCls = '', wxKey = '';
let petPos = { x:40, y:60 }, petDir = 1, petMove = null, petBubTimer = null;
let activeBattle = null;

const DEF = () => ({
  username:'', c:50, xp:0, n:6, sel:'ca', seeds:{ ca:5 }, pl:NEWPL(6),
  harv:0, mus:1, musVol:.5, sfxVol:.7, friends:[], tut:0, inv:{}, fert:0, mis:null, ach:{},
  lastDay:'', items:{ can:0, heartlock:0 }, totals:{ harv:0, earn:0, plant:0, sold:0, water:0 }, redeemed:[],
  pets:[], petActive:null, pvp:{ rp:0, wins:0, losses:0 }, sprinklers:[], perms:{}, pvpHistory:[]
});
const newGarden = () => ({ ...DEF(), lastActive:serverTimestamp(), createdAt:serverTimestamp() });

function makeDaily() {
  const MIS = [
    { id:'dh', n:'Thu hoạch', t:'harvest', lo:5, hi:15 }, { id:'dp', n:'Trồng cây', t:'plant', lo:5, hi:15 },
    { id:'dw', n:'Tưới nước', t:'water', lo:3, hi:10 }, { id:'ds', n:'Bán nông sản', t:'sold', lo:5, hi:15 },
    { id:'db', n:'Mua hạt giống', t:'bought', lo:3, hi:10 },
  ];
  const pool = [...MIS].sort(() => Math.random() - .5).slice(0, 3);
  return { date:todayStr(), list: pool.map(m => { const c = m.lo + Math.floor(Math.random() * (m.hi - m.lo + 1)); return { id:m.id, type:m.t, tg:c, pg:0, done:0, claimed:0, rc:c * 12, rx:c * 3, label:m.n + ' ' + c + ' lần' }; }) };
}
function normalizeGarden(raw, user) {
  const base = DEF(), src = (raw && typeof raw === 'object') ? raw : {};
  const g = { ...base, ...src };
  g.username = (typeof g.username === 'string' && g.username.trim()) ? g.username.trim() : (user && user.email ? user.email.split('@')[0] : 'NongDan');
  g.c = Number.isFinite(+g.c) ? Math.max(0, Math.floor(+g.c)) : 50;
  g.xp = Number.isFinite(+g.xp) ? Math.max(0, Math.floor(+g.xp)) : 0;
  g.n = Number.isFinite(+g.n) ? Math.max(6, Math.min(12, Math.floor(+g.n))) : 6;
  if (!by(g.sel)) g.sel = 'ca';
  g.seeds = (g.seeds && typeof g.seeds === 'object') ? { ...g.seeds } : { ca:5 };
  g.inv = (g.inv && typeof g.inv === 'object') ? { ...g.inv } : {};
  g.fert = Number.isFinite(+g.fert) ? Math.max(0, Math.floor(+g.fert)) : 0;
  g.harv = Number.isFinite(+g.harv) ? Math.max(0, Math.floor(+g.harv)) : 0;
  g.mus = g.mus ? 1 : 0;
  g.musVol = Number.isFinite(+g.musVol) ? g.musVol : .5;
  g.sfxVol = Number.isFinite(+g.sfxVol) ? g.sfxVol : .7;
  g.friends = Array.isArray(g.friends) ? [...new Set(g.friends.filter(x => typeof x === 'string'))] : [];
  g.ach = (g.ach && typeof g.ach === 'object') ? { ...g.ach } : {};
  g.items = (g.items && typeof g.items === 'object') ? { can:0, heartlock:0, ...g.items } : { can:0, heartlock:0 };
  if (typeof g.items.heartlock !== 'number') g.items.heartlock = 0;
  g.totals = { harv:0, earn:0, plant:0, sold:0, water:0, ...(g.totals || {}) };
  g.redeemed = Array.isArray(g.redeemed) ? [...new Set(g.redeemed.map(x => String(x).toUpperCase()))] : [];
  g.pets = Array.isArray(g.pets) ? g.pets.filter(p => p && PET_BY(p.id)).slice(0, 60).map(p => ({ uid:p.uid || ('p' + Math.random().toString(36).slice(2, 8)), id:p.id, lv:Math.max(1, +p.lv || 1), xp:Math.max(0, +p.xp || 0), mode:['roam','follow','sit'].includes(p.mode) ? p.mode : 'roam', evo:p.evo ? 1 : 0 })) : [];
  if (!g.pets.length) g.petActive = null;
  if (g.petActive && !g.pets.find(p => p.uid === g.petActive)) g.petActive = g.pets.length ? g.pets[0].uid : null;
  g.pvp = { rp:0, wins:0, losses:0, ...(g.pvp || {}) };
  g.sprinklers = Array.isArray(g.sprinklers) ? g.sprinklers.filter(s => s && s.end > Date.now()) : [];
  g.perms = (g.perms && typeof g.perms === 'object') ? { ...g.perms } : {};
  g.pvpHistory = Array.isArray(g.pvpHistory) ? g.pvpHistory.slice(-20) : [];
  let pl = Array.isArray(g.pl) ? g.pl.slice(0, g.n) : [];
  while (pl.length < g.n) pl.push(null);
  pl = pl.map(p => {
    if (!p || typeof p !== 'object') return null;
    const c = by(p.k); if (!c) return null;
    return { k:c.id, t:Number.isFinite(+p.t) ? +p.t : Date.now(), w:p.w ? 1 : 0, m:Array.isArray(p.m) ? p.m.filter(id => WX(id)).slice(0, 3) : [], ec:Number.isFinite(+p.ec) ? +p.ec : undefined, boost:Number.isFinite(+p.boost) ? +p.boost : 0, locked:p.locked ? 1 : 0 };
  });
  g.pl = pl;
  if (!g.mis || g.mis.date !== todayStr() || !Array.isArray(g.mis.list)) { g.mis = makeDaily(); g.lastDay = todayStr(); }
  return g;
}

let saveTimer = null;
function queueSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    if (!me || !G) return;
    const patch = { c:G.c, xp:G.xp, n:G.n, sel:G.sel, seeds:G.seeds, pl:G.pl, harv:G.harv, mus:G.mus, musVol:G.musVol, sfxVol:G.sfxVol, inv:G.inv, fert:G.fert, mis:G.mis, ach:G.ach, lastDay:G.lastDay, items:G.items, totals:G.totals, redeemed:G.redeemed, pets:G.pets, petActive:G.petActive, sprinklers:G.sprinklers, lastActive:serverTimestamp() };
    updateDoc(doc(db, 'users', me.uid), patch).catch(() => {});
  }, 900);
}
function addCoins(n) { if (!G) return; G.c += n; if (!G.totals) G.totals = {}; G.totals.earn = (G.totals.earn || 0) + n; }

/* ---------- Environment ---------- */
function updateSky() {
  const orb = $('#orb'), sky = $('#sky'), wtt = $('#wtt'); if (!sky) return;
  const hh = new Date().getHours(); let bg, o, ic;
  if (hh >= 5 && hh < 8) { bg = 'linear-gradient(#f4a460,#ffd5b0)'; o = '🌅'; ic = '🌅 Bình minh'; }
  else if (hh >= 8 && hh < 17) { bg = 'linear-gradient(#7ec8e3,#c4ecff)'; o = '☀️'; ic = '☀️ Nắng'; }
  else if (hh >= 17 && hh < 19) { bg = 'linear-gradient(#e8a060,#ffd0a0)'; o = '🌇'; ic = '🌇 Hoàng hôn'; }
  else { bg = 'linear-gradient(#1a2340,#2a3a5c)'; o = '🌙'; ic = '🌙 Đêm'; }
  sky.style.background = bg; if (orb) orb.textContent = o; if (wtt) wtt.textContent = ic;
  const dp = hh >= 6 && hh < 18 ? (hh - 6) / 12 : ((hh + 6) % 24) / 12;
  if (orb) { orb.style.left = (8 + dp * 78) + '%'; orb.style.top = (8 + Math.sin(dp * Math.PI) * 18) + '%'; }
}

/* ---------- Weather UI ---------- */
function setFx(cls) {
  const fx = $('#wxfx'); if (!fx) return; fx.innerHTML = ''; if (!cls) return;
  const id = cls.replace('wx-', '');
  const n = (id === 'wet' || id === 'snow' || id === 'storm') ? 20 : 12;
  const durMap = { wet:[.6,1.2], wind:[1,2.2], heat:[1.6,2.8], snow:[3,6], storm:[.35,.7], rainbow:[1.2,2.4], blood:[2,4], aurora:[1.5,3] };
  const dd = durMap[id] || [1, 2];
  for (let i = 0; i < n; i++) {
    const s = document.createElement('span'); s.className = 'p'; s.style.left = (Math.random() * 100) + '%';
    if (id === 'wind') s.style.top = (5 + Math.random() * 80) + '%';
    else if (id === 'heat' || id === 'blood') { s.style.top = 'auto'; s.style.bottom = (Math.random() * 60) + '%'; }
    else if (id === 'rainbow' || id === 'aurora') s.style.top = (Math.random() * 90) + '%';
    else s.style.top = (-10 + Math.random() * 30) + '%';
    s.style.animationDuration = (dd[0] + Math.random() * (dd[1] - dd[0])).toFixed(2) + 's';
    s.style.animationDelay = (-Math.random() * 2).toFixed(2) + 's';
    fx.appendChild(s);
  }
}
function applyWeatherUI(ev) {
  const sc = $('#scene'); if (!sc) return;
  WEATHER.forEach(w => sc.classList.remove('wx-' + w.id));
  const cls = ev ? 'wx-' + ev.w.id : ''; if (cls) sc.classList.add(cls);
  if (cls !== wxCls) { wxCls = cls; setFx(cls); }
  const info = $('#wxinfo'); if (info) info.hidden = !ev;
}
function updateWxInfo(ev) {
  const info = $('#wxinfo'); if (!info) return;
  if (!ev) { info.hidden = true; return; }
  const l = Math.max(0, Math.ceil((ev.endAt - Date.now()) / 1000)); info.hidden = false;
  info.textContent = `${ev.w.ic} ${ev.w.n} ×${ev.w.mul} · ${l}s`;
}
function tickWeather(force) {
  if (!G) return; const ev = currentWeather(); const key = ev ? ev.w.id + ':' + ev.slot : '';
  if (key !== wxKey || force) { wxKey = key; applyWeatherUI(ev); if (ev && !force) { sfx('open'); toast(`${ev.w.ic} ${ev.w.n} xuất hiện! Cây có thể nhận ×${ev.w.mul}`); } }
  updateWxInfo(ev);
  let dirty = false;
  if (ev && ev.w.id === 'wet') { let cnt = 0; G.pl.forEach(p => { if (p && left(p) > 0 && !p.w) { p.w = 1; cnt++; } }); if (cnt) { prog('water', cnt); dirty = true; toast('🌧️ Mưa đã tưới cây!'); } }
  const hitList = [];
  G.pl.forEach((p, i) => { if (p && left(p) > 0) { const before = p.ec; if (processPlant(p, i, true)) hitList.push(i); if (p.ec !== before) dirty = true; } });
  if (hitList.length) { sfx('levelup'); toast(`✨ ${hitList.length} cây nhận hiệu ứng thời tiết!`); dirty = true; }
  if (dirty) { queueSave(); draw(); hitList.forEach(i => fxPlot(i)); }
}
function openWxGuide() {
  if (!G) return; sfx('open');
  const rows = WEATHER.map(w => `<div class="it"><div class="ico" style="font-size:22px">${w.ic}</div><div class="inf"><b>${w.n} <span class="tag g">×${w.mul}</span></b><small>Tỉ lệ ${Math.round(w.ch * 1000) / 10}% mỗi cây · ${w.dur}s · ${w.d}</small></div></div>`).join('');
  openM(`<button class="cl" data-x>✕</button><h3>🌦️ Hiệu ứng thời tiết</h3><p style="font-size:13px;opacity:.85">Mỗi 2 phút có 1 hiện tượng (giống nhau mọi người). Cây đang trồng có thể nhận hiệu ứng (tối đa 3/cây). Cây Hiếm ×0.6 tỉ lệ.</p>${rows}`);
}

/* ---------- Plant mutation ---------- */
function processPlant(p, i, silent) {
  if (!p) return false; const c = by(p.k); if (!c) return false;
  const ge = p.t + dur(p), s0 = p.ec != null ? p.ec : Math.floor(p.t / WSLOT), sEnd = Math.floor(Math.min(Date.now(), ge) / WSLOT);
  if (s0 > sEnd) return false; if (!Array.isArray(p.m)) p.m = [];
  let hit = false;
  for (let s = s0; s <= sEnd; s++) {
    const ev = weatherOfSlot(s); if (ev.endAt <= p.t || ev.startAt >= ge) continue;
    const ch = ev.w.ch * (c.r ? 0.6 : 1);
    if (p.m.length < 3 && !p.m.includes(ev.w.id) && Math.random() < ch) { p.m.push(ev.w.id); hit = true; if (!silent) { sfx('levelup'); toast(`✨ ${c.n} nhận ${ev.w.ic} ${ev.w.n} ×${ev.w.mul}!`); } }
  }
  p.ec = sEnd + 1; return hit;
}
function fxPlot(i) { const g = $('#grid'); if (!g) return; const d = g.children[i]; if (!d) return; d.classList.add('hit'); pixelParticle(d, '#ffd54a'); setTimeout(() => d.classList.remove('hit'), 700); }

/* ---------- Quests & Achievements ---------- */
function ensureMis() { if (!G) return; const td = todayStr(); if (!G.mis || G.mis.date !== td) { G.mis = makeDaily(); G.lastDay = td; queueSave(); } }
const TK = { harvest:'harv', plant:'plant', water:'water', sold:'sold', bought:'bought' };
function prog(type, n = 1) {
  if (!G) return; ensureMis();
  G.mis.list.forEach(m => { if (m.type === type && !m.done) { m.pg = Math.min(m.tg, m.pg + n); if (m.pg >= m.tg) { m.done = 1; sfx('mis'); toast('✅ Hoàn thành: ' + m.label); } } });
  if (G.totals && TK[type]) G.totals[TK[type]] = (G.totals[TK[type]] || 0) + n; queueSave();
}
const ACH = [
  { id:'a1', n:'Thu hoạch đầu tiên', d:'Thu hoạch 1 cây', type:'harv', tg:1, rc:50, rx:10 },
  { id:'a2', n:'Nông dân tập sự', d:'Thu hoạch 20 cây', type:'harv', tg:20, rc:200, rx:50 },
  { id:'a3', n:'Nông dân chuyên nghiệp', d:'Thu hoạch 100 cây', type:'harv', tg:100, rc:1000, rx:200 },
  { id:'a4', n:'Triệu phú', d:'Kiếm 10.000 xu', type:'earn', tg:10000, rc:500, rx:100 },
  { id:'a5', n:'Thương nhân', d:'Bán 50 nông sản', type:'sold', tg:50, rc:300, rx:60 },
  { id:'a6', n:'Level 5', d:'Đạt Level 5', type:'level', tg:5, rc:200, rx:0 },
  { id:'a7', n:'Level 10', d:'Đạt Level 10', type:'level', tg:10, rc:500, rx:0 },
];
function achProg(a) { if (!G) return 0; return a.type === 'level' ? lvl(G.xp) : ((G.totals && G.totals[a.type]) || 0); }

/* ---------- Confirm ---------- */
let confirmTimer = null, confirmBtn = null;
function askConfirm(btn, fn) {
  if (confirmBtn === btn && btn.dataset.cf === '1') { clearTimeout(confirmTimer); confirmBtn = null; btn.dataset.cf = ''; btn.textContent = btn.dataset.orig || btn.textContent; fn(); return; }
  if (confirmBtn) { confirmBtn.dataset.cf = ''; confirmBtn.textContent = confirmBtn.dataset.orig || confirmBtn.textContent; }
  confirmBtn = btn; btn.dataset.cf = '1'; btn.dataset.orig = btn.textContent; btn.textContent = '✓ ?';
  confirmTimer = setTimeout(() => { if (btn.dataset.cf === '1') { btn.dataset.cf = ''; btn.textContent = btn.dataset.orig; } }, 2500);
}

/* ---------- Modal ---------- */
function hideLockBadges() { document.querySelectorAll('.lock-badge').forEach(el => el.style.display = 'none'); }
function showLockBadges() { document.querySelectorAll('.lock-badge').forEach(el => el.style.display = ''); }
function closeM() {
  modalUnsubs.forEach(u => u && u()); modalUnsubs = [];
  const m = $('#m'); if (m) m.hidden = true;
  if (activeBattle && !activeBattle.over) { activeBattle.over = true; activeBattle = null; }
  hideLockBadges();
  sfx('close');
}
function openM(html, unsub) {
  modalUnsubs.forEach(u => u && u()); modalUnsubs = unsub ? [unsub] : [];
  const m = $('#m'); if (!m) return;
  m.innerHTML = '<div class="box">' + html + '</div>'; m.hidden = false;
}
const _mEl = $('#m'); if (_mEl) _mEl.addEventListener('click', e => { if (e.target.id === 'm' || e.target.dataset.x !== undefined) closeM(); });

/* ---------- Fast Harvest & Lock ---------- */
function hasFastHarvest() { return !!(G && G.perms && G.perms.fastHarvest === true); }
function hasHeartLockItem() { return !!(G && G.items && G.items.heartlock > 0); }
function toggleLockPlant(i) {
  if (!G) return; const p = G.pl[i]; if (!p) return;
  if (p.locked) { p.locked = 0; sfx('click'); queueSave(); draw(); toast('🔓 Đã mở khóa cây'); }
  else {
    if (!hasHeartLockItem()) { sfx('err'); return toast('Cần mua 🔒 Khóa Trái Tim trong Cửa hàng'); }
    G.items.heartlock--; p.locked = 1; sfx('buy'); queueSave(); draw(); toast('🔒 Đã khóa (còn ' + G.items.heartlock + ' Khóa)');
  }
}
function fastHarvestAll() {
  if (!G) return;
  if (!hasFastHarvest()) { sfx('err'); return toast('Bạn không có quyền nhặt nhanh'); }
  let totalQty = 0, totalXp = 0, count = 0; const gained = [];
  G.pl.forEach((p, i) => {
    if (!p || p.locked || left(p) > 0) return;
    const c = by(p.k); if (!c) { G.pl[i] = null; return; }
    processPlant(p, i, true);
    const muts = p.m || [], key = c.id + (muts.length ? '|' + muts.join('+') : '');
    G.inv[key] = (G.inv[key] || 0) + c.q;
    const xp = Math.round(c.x * (muts.length ? 1.5 : 1));
    totalQty += c.q; totalXp += xp; count++; gained.push(c.n + ' ×' + c.q); G.pl[i] = null;
  });
  if (!count) { sfx('err'); return toast('Không có cây chín nào để nhặt'); }
  G.xp += totalXp; G.harv = (G.harv || 0) + count;
  sfx('harvest'); sfx('levelup');
  toast('🧺 Nhặt nhanh ' + count + ' cây · +' + totalXp + ' XP');
  prog('harvest', count); queueSave(); draw();
  const grid = $('#grid'); if (grid) grid.querySelectorAll('.plot').forEach(d => pixelParticle(d, '#8aff7a'));
}

/* ---------- Plant menu on long-press ---------- */
function openPlantMenu(i) {
  if (!G) return; const p = G.pl[i]; if (!p) return;
  const c = by(p.k); if (!c) return;
  const ready = left(p) <= 0, muts = p.m || [], mul = WMUL(muts), locked = !!p.locked, hasFast = hasFastHarvest();
  showLockBadges();
  sfx('open');
  openM(`<button class="cl" data-x>✕</button>
    <div class="tc"><div style="display:inline-block;margin-bottom:6px">${cropTag(c, 1, 64)}</div>
      <h3>${c.n}${muts.length ? ' ' + WLBL(muts) + ' ×' + mul : ''}</h3>
      <p style="font-size:12px;opacity:.85">${ready ? '✨ Đã chín — có thể thu hoạch' : '⏳ Còn ' + fmt(left(p)) + ' · ' + (p.w ? 'đã tưới 💧' : 'chưa tưới')}</p>
      ${locked ? '<p style="font-size:12px;color:#ffd54a;font-weight:800">🔒 Cây đang được khóa bảo vệ</p>' : ''}
    </div>
    <div class="row" style="margin-top:10px;flex-wrap:wrap">
      ${ready && !locked ? `<button class="btn" id="pmHarvest" style="flex:1 1 100%">🧺 Thu hoạch cây này</button>` : ''}
      ${hasFast && ready && !locked ? `<button class="btn" id="pmFast" style="flex:1 1 100%;background:linear-gradient(135deg,#ffd54a,#e65100);color:#fff;border:0">⚡ Nhặt tất cả (quyền Admin)</button>` : ''}
      <button class="btn g" id="pmLock" style="flex:1 1 48%">${locked ? '🔓 Mở khóa' : '🔒 Khóa cây'}</button>
      <button class="btn g" id="pmInfo" style="flex:1 1 48%">ℹ️ Thông tin</button>
    </div>
    <button class="btn g" id="pmClose" style="width:100%;margin-top:8px">✕ Đóng bảng</button>
    <p class="fine">Giữ cây 2 giây để mở bảng này. Khi đóng, icon khóa ẩn khỏi ô đất.</p>`);
  on('#pmHarvest', 'onclick', () => { closeM(); tap(i); });
  on('#pmFast', 'onclick', () => { closeM(); fastHarvestAll(); });
  on('#pmLock', 'onclick', () => { toggleLockPlant(i); closeM(); });
  on('#pmInfo', 'onclick', () => {
    openM(`<button class="cl" data-x>✕</button><h3>ℹ️ ${c.n}</h3>
      <p style="font-size:13px">${c.d}</p>
      <div class="it"><div class="inf"><b>Giá mua hạt</b><small>${c.p} xu</small></div></div>
      <div class="it"><div class="inf"><b>Giá bán</b><small>${c.sv} xu/quả · thu ${c.q} quả</small></div></div>
      <div class="it"><div class="inf"><b>Thời gian lớn</b><small>${fmt(c.s * 1000)} · còn ${fmt(Math.max(0, left(p)))}</small></div></div>
      <div class="it"><div class="inf"><b>Trạng thái</b><small>${locked ? '🔒 Đã khóa' : 'Bình thường'} · ${p.w ? '💧 Đã tưới' : 'Chưa tưới'}</small></div></div>
      <button class="btn g" id="pmBack" style="width:100%;margin-top:8px">← Quay lại</button>`);
    on('#pmBack', 'onclick', () => openPlantMenu(i));
  });
  on('#pmClose', 'onclick', closeM);
}

function bindPlotEvents(d, i) {
  d.onclick = () => { const p = G.pl[i]; if (p && p.locked) { openPlantMenu(i); return; } tap(i); };
  d.oncontextmenu = e => { e.preventDefault(); openPlantMenu(i); };
  let lp = null;
  const start = () => { lp = setTimeout(() => { openPlantMenu(i); lp = null; }, 2000); };
  const stop = () => { if (lp) { clearTimeout(lp); lp = null; } };
  d.ontouchstart = start; d.ontouchend = stop; d.ontouchmove = stop;
  d.onmousedown = start; d.onmouseup = stop; d.onmouseleave = stop;
}

/* ---------- Tap plot ---------- */
function tap(i) {
  if (!G) return; if (!Array.isArray(G.pl)) G.pl = NEWPL(G.n || 6);
  const p = G.pl[i];
  if (p && p.locked) { return toast('🔒 Cây đã khóa — giữ 2 giây để mở khóa'); }
  if (p === null || p === undefined) {
    const c = by(G.sel); if (!c) return;
    if (lvl(G.xp) < c.l) { sfx('err'); return toast('Cần Level ' + c.l); }
    if (!(G.seeds[c.id] > 0)) { sfx('err'); return toast('Hết hạt ' + c.n + ' → Cửa hàng'); }
    G.seeds[c.id]--; G.pl[i] = { k:c.id, t:Date.now(), w:0, m:[], boost:0, locked:0 };
    processPlant(G.pl[i], i, false); sfx('plant'); prog('plant', 1); moveChar(i);
  } else if (left(p) <= 0) {
    const c = by(p.k); if (!c) { G.pl[i] = null; return draw(); }
    processPlant(p, i, true); const muts = p.m || [], mul = WMUL(muts), key = c.id + (muts.length ? '|' + muts.join('+') : '');
    G.inv[key] = (G.inv[key] || 0) + c.q;
    const xp = Math.round(c.x * (muts.length ? 1.5 : 1)); G.xp += xp; G.harv = (G.harv || 0) + 1; G.pl[i] = null; sfx('harvest');
    if (muts.length) { sfx('levelup'); toast(`✨ Thu hoạch ${c.n} ${WLBL(muts)} ×${mul} → +${c.q} quả · +${xp} XP`); }
    else toast(`+${c.q} ${c.n} · +${xp} XP`);
    prog('harvest', 1); moveChar(i);
  } else if (!p.w) { p.w = 1; sfx('water'); toast('Đã tưới nước 💧'); prog('water', 1); moveChar(i); }
  else if (G.fert > 0) { G.fert--; p.t -= Math.max(2000, left(p) * 0.35); sfx('buy'); toast('Đã bón phân 🧪'); moveChar(i); }
  else toast('Còn ' + fmt(left(p)) + ' nữa');
  queueSave(); draw();
}
function moveChar(i) {
  const grid = $('#grid'), ch = $('#char'); const plot = grid && grid.children[i]; if (!plot || !ch) return;
  const pr = plot.getBoundingClientRect(), gr = grid.parentElement.getBoundingClientRect();
  ch.style.left = (pr.left - gr.left + pr.width / 2 - 20) + 'px';
}

/* ---------- Draw ---------- */
function draw() {
  if (!G) return; if (!Array.isArray(G.pl)) G.pl = NEWPL(G.n || 6); while (G.pl.length < G.n) G.pl.push(null);
  ensureMis(); const L = lvl(G.xp), a = 40 * (L - 1) * (L - 1), b = 40 * L * L;
  const elC = $('#c'), elLv = $('#lv'), elXp = $('#xp'), elFc = $('#fc'), elIc = $('#ic'), elBuy = $('#buy'), elWho = $('#who'), elRk = $('#rk');
  if (elC) elC.textContent = G.c.toLocaleString('vi-VN'); if (elLv) elLv.textContent = L;
  if (elXp) elXp.style.width = Math.min(100, Math.max(0, (G.xp - a) / (b - a) * 100)) + '%';
  if (elFc) elFc.textContent = G.fert; if (elIc) elIc.textContent = Object.values(G.inv || {}).reduce((s, v) => s + v, 0);
  if (elRk) elRk.textContent = rankOf(G.pvp ? G.pvp.rp : 0).icon + ' ' + rankOf(G.pvp ? G.pvp.rp : 0).name;
  const ch = $('#char'); if (ch && !ch.querySelector('img')) ch.innerHTML = playerTag(40);
  document.querySelectorAll('[data-bld]').forEach(el => { if (!el.querySelector('img')) el.innerHTML = bldTag(el.dataset.bld, 34); });
  const g = $('#grid');
  if (g) {
    g.replaceChildren();
    G.pl.forEach((p, i) => {
      const d = document.createElement('button'); d.className = 'plot';
      if (!p) d.innerHTML = '<span class="pl">＋</span>';
      else {
        const c = by(p.k);
        if (!c) d.innerHTML = '<span class="pl">＋</span>';
        else {
          const r = left(p), fr = Math.max(0, Math.min(1, 1 - r / Math.max(1, dur(p))));
          const muts = Array.isArray(p.m) ? p.m : [], mul = WMUL(muts);
          const badge = muts.length ? `<span class="muts">${muts.map(id => `<em>${WX(id) ? WX(id).ic : '✨'}</em>`).join('')}</span>` : '';
          const lockBadge = p.locked ? `<span class="lock-badge" style="display:none">🔒</span>` : '';
          d.innerHTML = badge + lockBadge + cropTag(c, fr, 56) + `<i><b style="width:${fr * 100}%"></b></i><small>${r <= 0 ? (p.locked ? '🔒 Khóa' : 'Thu hoạch' + (muts.length ? ' ×' + mul : '!')) : fmt(r)}</small>`;
          if (r <= 0) d.classList.add('rdy'); if (muts.length) d.classList.add('mut'); if (p.locked) d.classList.add('locked');
          if ((G.sprinklers || []).some(s => s.plots.includes(i) && s.end > Date.now())) { d.classList.add('sprinkled'); d.insertAdjacentHTML('afterbegin', '<span class="spr">💦</span>'); }
        }
      }
      bindPlotEvents(d, i); g.append(d);
    });
  }
  const s = $('#seeds');
  if (s) {
    s.replaceChildren();
    CR.forEach(c => {
      const lock = L < c.l; const e = document.createElement('button');
      e.className = 'seed' + (G.sel === c.id ? ' on' : '') + (lock ? ' lk' : '');
      e.innerHTML = `<div class="pk" style="--c:${c.c}">${cropTag(c, 1, 34)}</div><small>${lock ? '🔒 Lv' + c.l : '×' + (G.seeds[c.id] || 0)}</small>`;
      e.onclick = () => { G.sel = c.id; sfx('click'); queueSave(); draw(); }; s.append(e);
    });
  }
  const cost = 300 * Math.pow(2, G.n - 6);
  if (elBuy) elBuy.textContent = G.n >= 12 ? 'Đã mở hết ô đất' : '＋ Ô đất · ' + cost + ' xu';
  if (elWho) elWho.textContent = G.username || 'Nông dân';
  renderPetMap();
}
function updateTimers() {
  if (!G) return; const g = $('#grid'); if (!g) return;
  G.pl.forEach((p, i) => {
    const d = g.children[i]; if (!d || !p) return; const r = left(p);
    if (r <= 0) { if (!d.classList.contains('rdy')) draw(); return; }
    const fr = Math.max(0, Math.min(1, 1 - r / Math.max(1, dur(p))));
    const bar = d.querySelector('i b'); if (bar) bar.style.width = (fr * 100) + '%';
    const sm = d.querySelector('small'); if (sm) sm.textContent = fmt(r);
  });
}

/* ---------- Pets ---------- */
function addPet(id, silent) {
  if (!G) return null; const d = PET_BY(id); if (!d) return null;
  if (G.pets.length >= 60) { toast('Tối đa 60 thú cưng'); return null; }
  const inst = { uid:'p' + Math.random().toString(36).slice(2, 8), id, lv:1, xp:0, mode:'roam', evo:0 };
  G.pets.push(inst); if (!G.petActive) G.petActive = inst.uid;
  if (!silent) { toast(`🐾 Nhận ${d.n}!`); sfx('levelup'); petCry(d.c); }
  queueSave(); draw(); return inst;
}
function petXpNeed(p) { const d = PET_BY(p.id); return Math.round(50 * p.lv * (1 + (d.r || 0) * 0.5)); }
function feedPet(uid, cropId) {
  const p = G.pets.find(x => x.uid === uid); const c = by(cropId); if (!p || !c) return;
  const key = Object.keys(G.inv || {}).find(k => k.split('|')[0] === cropId);
  if (!key || !(G.inv[key] > 0)) return toast('Không còn ' + c.n + ' trong kho');
  G.inv[key]--; if (G.inv[key] <= 0) delete G.inv[key];
  p.xp += c.petXp; let up = false;
  while (p.xp >= petXpNeed(p)) { p.xp -= petXpNeed(p); p.lv++; up = true; }
  sfx('coin');
  if (up) { toast(`⬆️ ${PET_BY(p.id).n} lên Lv ${p.lv}!`); sfx('levelup'); petCry(PET_BY(p.id).c); }
  else toast(`🍽️ ${PET_BY(p.id).n} ăn ${c.n} (+${c.petXp} XP)`);
  queueSave(); draw(); openPetModal(uid);
}
function petBub(text) {
  const el = $('#petmap .pet'); if (!el) return;
  const b = el.querySelector('.bub'); if (!b) return;
  b.textContent = text; b.classList.add('on'); clearTimeout(petBubTimer);
  petBubTimer = setTimeout(() => b.classList.remove('on'), 2000);
}
function renderPetMap() {
  const box = $('#petmap'); if (!box || !G) return;
  const inst = G.pets.find(p => p.uid === G.petActive);
  if (!inst) { box.innerHTML = ''; return; }
  const d = PET_BY(inst.id); let el = box.querySelector('.pet');
  if (!el) { el = document.createElement('div'); el.className = 'pet'; el.dataset.uid = inst.uid; el.innerHTML = `<span class="bub"></span>`; box.appendChild(el); el.onclick = () => { petCry(d.c); openPetModal(inst.uid); }; }
  el.dataset.uid = inst.uid;
  if (!el.querySelector('img')) el.appendChild(petCanvas(d, 38));
  el.classList.toggle('fly', d.b === 'bird' || d.b === 'dragon' || d.b === 'bug');
  el.classList.toggle('sitmode', inst.mode === 'sit');
  el.classList.toggle('evo', !!inst.evo);
  const ch = $('#char'); const cl = ch ? parseFloat(ch.style.left || '16') : 16;
  if (inst.mode === 'sit') { petPos.x = Math.max(2, cl + 8); petPos.y = 78; el.style.left = petPos.x + '%'; el.style.top = petPos.y + '%'; }
  else if (inst.mode === 'follow') { petPos.x += (cl + 3 - petPos.x) * 0.08; petPos.y = 74; el.style.left = petPos.x + '%'; el.style.top = petPos.y + '%'; }
  else { el.style.left = petPos.x + '%'; el.style.top = petPos.y + '%'; }
}
function tickPets() {
  if (!G) return; const inst = G.pets.find(p => p.uid === G.petActive); if (!inst) return;
  const d = PET_BY(inst.id);
  if (inst.mode === 'roam') {
    if (!petMove || Date.now() > petMove.next) {
      const nx = Math.max(4, Math.min(80, petPos.x + rnd(-12, 12)));
      petDir = nx >= petPos.x ? 1 : -1;
      petPos.x = nx; petPos.y = Math.max(52, Math.min(86, petPos.y + rnd(-8, 8)));
      petMove = { next: Date.now() + rnd(1800, 3500) };
    }
  }
  renderPetMap();
  if (Date.now() > (window.__petSndAt || 0)) {
    window.__petSndAt = Date.now() + 30000;
    if (Math.random() < 0.5) petBub(d.b === 'bird' ? '🎵' : (d.n + '!'));
  }
}
function evolvePet(uid) {
  const p = G.pets.find(x => x.uid === uid); if (!p) return;
  if (p.evo) return toast('Đã tiến hóa rồi');
  if (p.lv < 10) return toast('Cần Lv 10 để tiến hóa (hiện Lv ' + p.lv + ')');
  p.evo = 1; sfx('evolve'); petCry(PET_BY(p.id).c);
  toast('🌟 ' + PET_BY(p.id).n + ' TIẾN HÓA! Chỉ số +35%');
  queueSave(); draw(); openPetModal(uid);
}
function openPetModal(uid) {
  if (!G) return; const p = G.pets.find(x => x.uid === uid); if (!p) return;
  const d = PET_BY(p.id), st = petStats(p), need = petXpNeed(p);
  const foods = Object.entries(G.inv || {}).map(([key, q]) => { const c = by(key.split('|')[0]); return c && q > 0 ? `<button data-feed="${key}">${c.n} ×${q} (+${c.petXp})</button>` : ''; }).filter(Boolean).join('');
  const elTag = el => ({ fire:'🔥', water:'💧', ice:'❄️', thunder:'⚡', nature:'🌿', light:'✨', dark:'🌑', wind:'🌪️', earth:'⛰️', normal:'⚔️' }[el] || '⚔️');
  const skillsHtml = d.sk.map((sk, i) => `<div class="it" style="padding:5px 0"><div class="ico" style="font-size:16px">${elTag(sk.el)}</div><div class="inf"><b>${i === 0 ? '⚔️' : i === 3 ? '🌟' : '✨'} ${sk.n}</b><small>${sk.k === 'dmg' || sk.k === 'multi' ? 'Sát thương ×' + sk.p : sk.k === 'heal' ? 'Hồi máu ' + Math.round((sk.p || .2) * 100) + '%' : sk.k === 'shield' ? 'Khiên ' + Math.round((sk.p || .25) * 100) + '%' : sk.k === 'buff' ? 'Buff bản thân' : 'Debuff đối thủ'}${sk.mp ? ' · 💧' + sk.mp : ''}${sk.cd ? ' · ⏳' + sk.cd : ''}</small></div></div>`).join('');
  openM(`<button class="cl" data-x>✕</button>
    <div class="tc"><div style="display:inline-block;margin-bottom:6px">${petTag(d, 80)}</div>
    <h3>${d.n} ${p.evo ? '⭐' : ''} <span class="tag ${(d.r || 0) >= 2 ? 'r' : ''}">${['Thường','Hiếm','Sử thi','Huyền thoại'][d.r || 0]}</span></h3>
    <p style="font-size:12px;opacity:.8">Lv ${p.lv} · XP ${p.xp}/${need}</p>
    <div class="bar"><b style="width:${Math.min(100, p.xp / need * 100)}%"></b></div>
    <div class="admTags" style="justify-content:center;margin-top:6px"><span>❤️ ${st.hp}</span><span>⚔️ ${st.atk}</span><span>🛡️ ${st.def}</span><span>💨 ${st.spd}</span><span>💧 ${st.mp}</span></div></div>
    <div class="row" style="margin-top:8px"><button class="btn g" id="pmFollow">🙈 Ẩn</button><button class="btn g" id="pmSit">${p.mode === 'sit' ? '🧍 Đứng' : '🪑 Ngồi'}</button></div>
    <div class="row"><button class="btn" id="pmMain">⭐ Pet chính</button><button class="btn" id="pmPvp">⚔️ Đối đầu</button></div>
    ${p.lv >= 10 && !p.evo ? `<div class="row"><button class="btn" id="pmEvo" style="background:linear-gradient(135deg,#ffd54a,#e65100);color:#fff;border:0">🌟 Tiến hóa</button></div>` : ''}
    <h3 style="margin-top:12px;font-size:14px">📜 Kỹ năng</h3>${skillsHtml}
    <p class="fine">Nội tại: ${d.ps || 'Không'}</p>
    <h3 style="margin-top:12px;font-size:14px">🍽️ Cho ăn rau củ</h3>
    <div class="emoji-row" style="max-height:120px;overflow:auto">${foods || '<span class="fine">Kho không có rau củ.</span>'}</div>`);
  on('#pmFollow', 'onclick', () => { p.mode = 'follow'; G.petActive = p.uid; petPos.x = 40; sfx('click'); queueSave(); draw(); closeM(); toast('🙈 Pet đi theo'); });
  on('#pmSit', 'onclick', () => { p.mode = p.mode === 'sit' ? 'roam' : 'sit'; G.petActive = p.uid; sfx('click'); queueSave(); draw(); closeM(); toast(p.mode === 'sit' ? '🪑 Đã ngồi' : '🧍 Đứng lên'); });
  on('#pmMain', 'onclick', () => { G.petActive = p.uid; sfx('click'); queueSave(); draw(); closeM(); toast('⭐ Pet chính'); });
  on('#pmPvp', 'onclick', () => { closeM(); openPvp(p.uid); });
  on('#pmEvo', 'onclick', () => evolvePet(uid));
  document.querySelectorAll('[data-feed]').forEach(b => b.onclick = () => { const key = b.dataset.feed; feedPet(uid, key.split('|')[0]); });
}
function openPetList() {
  if (!G) return; sfx('open');
  if (!G.pets.length) { openM(`<button class="cl" data-x>✕</button><h3>🐾 Thú cưng</h3><p class="fine">Bạn chưa có thú cưng. Vào 🛒 → 🎰 Gacha để quay.</p>`); return; }
  const rows = G.pets.map(p => { const d = PET_BY(p.id), st = petStats(p);
    return `<div class="it"><div class="ico" style="padding:3px">${petTag(d, 36)}</div><div class="inf"><b>${d.n} ${p.evo ? '⭐' : ''} <span class="tag ${(d.r || 0) >= 2 ? 'r' : ''}">${['Thường','Hiếm','Sử thi','Huyền thoại'][d.r || 0]}</span>${p.uid === G.petActive ? ' ⭐' : ''}</b><small>Lv ${p.lv} · ❤️${st.hp} ⚔️${st.atk} 💧${st.mp}</small></div><button data-pet="${p.uid}">Chọn</button></div>`;
  }).join('');
  openM(`<button class="cl" data-x>✕</button><h3>🐾 Thú cưng (${G.pets.length}/60)</h3>${rows}`);
  document.querySelectorAll('[data-pet]').forEach(b => b.onclick = () => openPetModal(b.dataset.pet));
}

/* ---------- Gacha ---------- */
function gachaRollOnce() {
  const r = Math.random(), pool = PET_GACHA;
  const rr = r < 0.60 ? 0 : r < 0.90 ? 1 : r < 0.99 ? 2 : 3;
  let arr = pool.filter(p => (p.r || 0) === rr); if (!arr.length) arr = pool;
  return pick(arr);
}
function doGacha(count) {
  if (!G) return; const cost = count === 10 ? 900 : 100;
  if (G.c < cost) { sfx('err'); return toast('Không đủ xu'); }
  G.c -= cost; const got = [];
  for (let i = 0; i < count; i++) { const d = count === 10 && i === 9 && !got.some(x => (x.r || 0) >= 1) ? pick(PET_GACHA.filter(p => (p.r || 0) >= 1)) : gachaRollOnce(); got.push(d); addPet(d.i, true); }
  sfx('levelup'); queueSave(); draw();
  const cards = got.map(d => `<div class="gcard r${d.r || 0}">${petTag(d, 36)}${d.n}<br><small>${['Thường','Hiếm','Sử thi','Huyền thoại'][d.r || 0]}</small></div>`).join('');
  openM(`<button class="cl" data-x>✕</button><h3>🎰 Kết quả Gacha</h3><div class="gachaRes">${cards}</div><button class="btn" id="gAgain" style="width:100%;margin-top:10px">Quay tiếp (100 xu)</button><p class="fine">10 pet TOP chỉ nhận qua mã code Admin.</p>`);
  on('#gAgain', 'onclick', () => doGacha(1));
}

/* ---------- Sprinkler ---------- */
function buySprinkler(type) {
  if (!G) return;
  const price = type === 'rare' ? 1500 : 500, mul = type === 'rare' ? 0.599 : 0.85, durMs = type === 'rare' ? 600000 : 300000, maxPlots = type === 'rare' ? 6 : 1;
  if (G.c < price) { sfx('err'); return toast('Không đủ xu'); }
  const cand = G.pl.map((p, i) => ({ p, i })).filter(x => x.p && left(x.p) > 0).sort((a, b) => left(b.p) - left(a.p)).slice(0, maxPlots);
  if (!cand.length) { sfx('err'); return toast('Không có cây đang lớn'); }
  G.c -= price; cand.forEach(({ p, i }) => { p.boost = (p.boost || 0) + left(p) * (1 - mul); });
  G.sprinklers.push({ type, plots:cand.map(x => x.i), start:Date.now(), end:Date.now() + durMs });
  sfx('buy'); queueSave(); draw(); toast(type === 'rare' ? '💦 Vòi hiếm (-40.1%, 6 ô)' : '💦 Vòi thường (-15%, 1 ô)'); closeM();
}

/* ---------- Rank & PvP ---------- */
const RANKS = [ { name:'Bạc', icon:'🥈', min:0 }, { name:'Vàng', icon:'🥇', min:100 }, { name:'Bạch kim', icon:'💠', min:250 }, { name:'Kim cương', icon:'💎', min:500 }, { name:'Cao thủ', icon:'🏅', min:1000 }, { name:'Nhà vua', icon:'👑', min:2000 } ];
function rankOf(rp) { let r = RANKS[0]; for (const x of RANKS) if (rp >= x.min) r = x; return r; }
function openPvp(petUid) {
  if (!G) return; sfx('open');
  const p = G.pets.find(x => x.uid === (petUid || G.petActive)) || G.pets[0];
  if (!p) { openM(`<button class="cl" data-x>✕</button><h3>⚔️ Đối đầu</h3><p class="fine">Cần ít nhất 1 pet. Quay Gacha trước.</p>`); return; }
  const r = rankOf(G.pvp.rp), d = PET_BY(p.id), st = petStats(p);
  openM(`<button class="cl" data-x>✕</button><h3>⚔️ Đối đầu PvP</h3>
    <p>Hạng: <b>${r.icon} ${r.name}</b> · ${G.pvp.rp} RP · Thắng ${G.pvp.wins} / Thua ${G.pvp.losses}</p>
    <div class="it"><div class="ico" style="padding:3px">${petTag(d, 40)}</div><div class="inf"><b>${d.n} Lv ${p.lv}${p.evo ? ' ⭐' : ''}</b><small>❤️${st.hp} ⚔️${st.atk} 🛡️${st.def} 💧${st.mp}</small></div></div>
    <button class="btn" id="pvpGo" style="width:100%;margin-top:10px">🔍 Tìm trận đấu</button>
    <p class="fine">Thắng +20 RP (50 xu + 40 pet XP). Thua -10 RP. 4 kỹ năng/pet: Đánh thường / Chiêu 1 / Chiêu 2 / Tuyệt kỹ.</p>`);
  on('#pvpGo', 'onclick', () => startBattle(p.uid));
}
function makeBot(rankIdx) {
  const pool = PET_GACHA.filter(p => (p.r || 0) <= Math.min(3, 1 + rankIdx));
  const d = pick(pool.length ? pool : PET_GACHA);
  const lv = Math.max(1, Math.round(1 + rankIdx * 2 + rnd(0, 2)));
  return { id:d.i, lv };
}
function startBattle(myUid) {
  const p = G.pets.find(x => x.uid === myUid) || G.pets.find(x => x.uid === G.petActive) || G.pets[0]; if (!p) return;
  const rkIdx = RANKS.findIndex(r => r.name === rankOf(G.pvp.rp).name);
  const bot = makeBot(Math.max(0, rkIdx));
  activeBattle = createBattle(p, bot, bot.lv); activeBattle.onUpdate = renderBattleUI;
  playTheme('battle'); renderBattleUI(); sfx('open');
}
function renderBattleUI() {
  const b = activeBattle; if (!b) return;
  const elTag = el => ({ fire:'🔥', water:'💧', ice:'❄️', thunder:'⚡', nature:'🌿', light:'✨', dark:'🌑', wind:'🌪️', earth:'⛰️', normal:'⚔️' }[el] || '⚔️');
  const stLabel = t => ({ burn:'🔥', poison:'☠️', bleed:'🩸', freeze:'❄️', stun:'💫', atkup:'⬆️ATK', atkdown:'⬇️ATK', defup:'⬆️DEF', defdown:'⬇️DEF', spdup:'⬆️SPD', spddown:'⬇️SPD' }[t] || t);
  const sideHtml = s => `<div class="bSide" id="${s === b.my ? 'bsMy' : 'bsEn'}">${petTag(s.def, 64)}<b>${s.def.n} Lv ${s.inst.lv}${s.inst.evo ? ' ⭐' : ''}</b><small>❤️ ${Math.max(0, s.hp)}/${s.max}</small><div class="hpbar"><i style="width:${Math.max(0, s.hp / s.max * 100)}%"></i></div><small>💧 ${Math.max(0, s.mp)}/${s.maxMp}</small><div class="mpbar"><i style="width:${Math.max(0, s.mp / s.maxMp * 100)}%"></i></div><div class="sts">${s.sts.map(st => `<span class="st">${stLabel(st.t)}${st.tr}</span>`).join('')}${s.shield > 0 ? `<span class="st">🛡️${s.shield}</span>` : ''}</div></div>`;
  const logs = b.log.slice(-8).map(l => `<div class="chatline">${l}</div>`).join('');
  const canUse = i => { if (b.over || b.turn !== 'my') return false; const sk = b.my.def.sk[i]; if (b.my.cd[i] > 0) return false; if (sk.mp && b.my.mp < sk.mp) return false; return true; };
  const skillBtn = (sk, i) => { const disabled = !canUse(i); const cls = i === 3 ? 'btn ult' : 'btn'; const cdTxt = b.my.cd[i] > 0 ? `⏳${b.my.cd[i]}` : ''; const mpTxt = sk.mp ? `💧${sk.mp}` : '⚔️'; return `<button class="${cls}" data-sk="${i}" ${disabled ? 'disabled' : ''}>${elTag(sk.el)} ${sk.n}<small>${mpTxt} ${cdTxt}</small></button>`; };
  const resultHtml = b.over ? `<div class="battle-result ${b.winner === 'my' ? 'win' : 'lose'}"><div style="font-size:32px">${b.winner === 'my' ? '🏆' : '💀'}</div><b>${b.winner === 'my' ? 'CHIẾN THẮNG!' : 'THẤT BẠI'}</b><p class="fine">${b.winner === 'my' ? '+20 RP · +50 xu · +40 pet XP' : '-10 RP'}</p></div>` : '';
  openM(`<button class="cl" data-x>✕</button><h3>⚔️ Trận đấu · Vòng ${b.round}</h3><div class="battle">${sideHtml(b.my)}${sideHtml(b.en)}</div><div class="chatBox" style="height:130px;overflow-y:auto;margin-top:8px;font-size:12px">${logs || '<p class="fine">Chọn chiêu để bắt đầu!</p>'}</div>${!b.over ? `<div class="btns4">${skillBtn(b.my.def.sk[0], 0)}${skillBtn(b.my.def.sk[1], 1)}${skillBtn(b.my.def.sk[2], 2)}${skillBtn(b.my.def.sk[3], 3)}</div>` : resultHtml}<p class="fine">${b.turn === 'my' ? '👉 Lượt của bạn' : '🤖 Đối thủ đang suy nghĩ...'}</p>`);
  document.querySelectorAll('[data-sk]').forEach(btn => btn.onclick = () => {
    if (!activeBattle || activeBattle.over) return;
    const i = +btn.dataset.sk; const sk = activeBattle.my.def.sk[i];
    const soundMap = { fire:'petFire', water:'petWater', ice:'petIce', thunder:'petThunder', nature:'petNature', light:'petLight', dark:'petDark', wind:'petWind', earth:'petNature', normal:'petNormal' };
    sfx(soundMap[sk.el] || 'hit'); battleAction(activeBattle, i);
  });
  if (b.over && !b._rewarded) {
    b._rewarded = true;
    if (b.winner === 'my') { G.pvp.rp += 20; G.pvp.wins++; addCoins(50); const inst = G.pets.find(x => x.uid === b.my.inst.uid); if (inst) { inst.xp += 40; while (inst.xp >= petXpNeed(inst)) { inst.xp -= petXpNeed(inst); inst.lv++; } } sfx('win'); }
    else { G.pvp.rp = Math.max(0, G.pvp.rp - 10); G.pvp.losses++; sfx('lose'); }
    queueSave(); draw(); setTimeout(() => playTheme('farm'), 2500);
  }
}

/* ---------- Shop ---------- */
let shopTab = 'seed';
function shopHTML() {
  const L = lvl(G.xp); let body = '';
  if (shopTab === 'seed') {
    body = CR.map(c => { const lock = L < c.l;
      return `<div class="it"><div class="ico" style="background:#fff8e6;padding:2px">${cropTag(c, 1, 32)}</div><div class="inf"><b>${c.n}${c.r ? '<span class="tag r">Hiếm</span>' : ''}</b><small>Mua ${c.p} · Bán ${c.sv}/quả · ${c.q} quả/lần · ${fmt(c.s * 1000)}${lock ? ' · 🔒 Lv' + c.l : ''}</small><small style="opacity:.6">${c.d} · Pet XP +${c.petXp}</small></div>${lock ? '' : `<button data-buy="${c.id}:1">×1</button><button data-buy="${c.id}:5">×5</button>`}</div>`;
    }).join('');
  } else if (shopTab === 'item') {
    body = `<div class="it"><div class="ico">🧪</div><div class="inf"><b>Phân bón</b><small>Tăng 35% tốc độ · 120 xu</small></div><button data-buyi="fert:1">×1</button><button data-buyi="fert:5">×5</button></div>
      <div class="it"><div class="ico">💦</div><div class="inf"><b>Vòi phun thường</b><small>-15% · 5 phút · 1 ô · 500 xu</small></div><button data-spr="normal">Mua</button></div>
      <div class="it"><div class="ico">💧</div><div class="inf"><b>Vòi phun hiếm</b><small>-40.1% · 10 phút · 6 ô · 1500 xu</small></div><button data-spr="rare">Mua</button></div>
      <div class="it"><div class="ico" style="background:#fff0f5;padding:3px">${heartLockIcon(32)}</div><div class="inf"><b>🔒 Khóa Trái Tim</b><small>Bảo vệ cây khỏi thu hoạch nhầm · 200 xu · Có: ${G.items.heartlock || 0}</small></div><button data-buyhl="1">×1</button><button data-buyhl="3">×3</button></div>`;
  } else if (shopTab === 'gacha') {
    body = `<p style="font-size:13px;opacity:.85">Quay pet pixel art. Thường 60% · Hiếm 30% · Sử thi 9% · Huyền thoại 1%. <b>10 pet TOP</b> chỉ Admin cấp qua mã code.</p>
      <button class="btn" id="gx1" style="width:100%;margin-top:8px">🎰 Quay 1 lần · 100 xu</button>
      <button class="btn g" id="gx10" style="width:100%;margin-top:8px">🎰🎰 Quay 10 lần · 900 xu (ít nhất 1 Hiếm)</button>`;
  } else if (shopTab === 'pet') {
    body = `<p style="font-size:13px;opacity:.85">Bạn có ${G.pets.length}/60 thú cưng.</p><button class="btn" id="petListBtn" style="width:100%">🐾 Xem danh sách</button>`;
  }
  return `<button class="cl" data-x>✕</button><h3>🛒 Cửa hàng</h3><div class="tabs" style="flex-wrap:wrap"><button class="btn ${shopTab === 'seed' ? '' : 'g'}" data-tab="seed">🌱 Hạt</button><button class="btn ${shopTab === 'item' ? '' : 'g'}" data-tab="item">🧪 Vật phẩm</button><button class="btn ${shopTab === 'gacha' ? '' : 'g'}" data-tab="gacha">🎰 Gacha</button><button class="btn ${shopTab === 'pet' ? '' : 'g'}" data-tab="pet">🐾 Pet</button></div>${body}<p class="fine">Chạm 2 lần để xác nhận mua.</p>`;
}
function bindShop() {
  const m = $('#m'); if (!m) return;
  m.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { shopTab = b.dataset.tab; sfx('tab'); openShop(); });
  m.querySelectorAll('[data-buy]').forEach(b => b.onclick = () => {
    const [id, q] = b.dataset.buy.split(':'), c = by(id), n = +q;
    askConfirm(b, () => { if (G.c < c.p * n) { sfx('err'); return toast('Không đủ xu'); } G.c -= c.p * n; G.seeds[id] = (G.seeds[id] || 0) + n; sfx('buy'); prog('bought', n); queueSave(); draw(); toast('Đã mua ' + n + ' hạt ' + c.n); closeM(); });
  });
  m.querySelectorAll('[data-buyi]').forEach(b => b.onclick = () => {
    const [id, q] = b.dataset.buyi.split(':'), n = +q, price = 120;
    askConfirm(b, () => { if (G.c < price * n) { sfx('err'); return toast('Không đủ xu'); } G.c -= price * n; if (id === 'fert') G.fert += n; sfx('buy'); queueSave(); draw(); toast('Đã mua ' + n + ' phân bón'); closeM(); });
  });
  m.querySelectorAll('[data-spr]').forEach(b => b.onclick = () => buySprinkler(b.dataset.spr));
  m.querySelectorAll('[data-buyhl]').forEach(b => b.onclick = () => {
    const n = +b.dataset.buyhl, price = 200 * n;
    askConfirm(b, () => { if (G.c < price) { sfx('err'); return toast('Không đủ xu'); } G.c -= price; G.items.heartlock = (G.items.heartlock || 0) + n; sfx('buy'); queueSave(); draw(); toast('Đã mua ' + n + ' Khóa Trái Tim'); closeM(); });
  });
  on('#gx1', 'onclick', () => doGacha(1)); on('#gx10', 'onclick', () => doGacha(10)); on('#petListBtn', 'onclick', openPetList);
}
function openShop() { if (!G) return; sfx('open'); playTheme('shop'); openM(shopHTML()); bindShop(); }

/* ---------- Warehouse ---------- */
function openWarehouse() {
  if (!G) return; sfx('open');
  const entries = Object.entries(G.inv || {}).map(([key, q]) => { const parts = key.split('|'), id = parts[0], muts = parts.slice(1); const c = by(id); if (!c || !(q > 0)) return null; const mul = WMUL(muts); return { key, c, q, muts, mul, unit:Math.round(c.sv * mul) }; }).filter(Boolean).sort((x, y) => x.c.p - y.c.p);
  const total = entries.reduce((s, e) => s + e.q * e.unit, 0);
  const body = entries.length ? entries.map(e => `<div class="it"><div class="ico" style="background:#fff8e6;padding:2px">${cropTag(e.c, 1, 32)}</div><div class="inf"><b>${e.c.n} × ${e.q}${e.muts.length ? ` <span class="tag g">${WLBL(e.muts)} ×${e.mul}</span>` : ''}</b><small>${e.unit.toLocaleString('vi-VN')} xu/quả · tổng ${(e.q * e.unit).toLocaleString('vi-VN')} xu</small></div><button data-sell="${e.key}:1">Bán 1</button><button data-sell="${e.key}:${e.q}">Bán hết</button></div>`).join('') : '<p class="fine" style="text-align:center;padding:20px 0">Kho trống.</p>';
  openM(`<button class="cl" data-x>✕</button><h3>📦 Kho nông sản</h3>${body}${entries.length ? `<button class="btn" id="sellall" style="width:100%;margin-top:10px">💰 Bán tất cả (${total.toLocaleString('vi-VN')} xu)</button>` : ''}<p class="fine">Nông sản có hiệu ứng bán giá cao hơn.</p>`);
  const m = $('#m'); if (!m) return;
  m.querySelectorAll('[data-sell]').forEach(b => b.onclick = () => { const raw = b.dataset.sell, i2 = raw.lastIndexOf(':'); const key = raw.slice(0, i2), n0 = +raw.slice(i2 + 1); const parts = key.split('|'), c = by(parts[0]); const n = Math.min(n0, G.inv[key] || 0); if (!c || n <= 0) return; const unit = Math.round(c.sv * WMUL(parts.slice(1))); G.inv[key] -= n; if (G.inv[key] <= 0) delete G.inv[key]; addCoins(n * unit); sfx('sell'); prog('sold', n); queueSave(); draw(); openWarehouse(); toast('Bán ' + n + ' ' + c.n + ' → +' + (n * unit).toLocaleString('vi-VN') + ' xu'); });
  const sa = $('#sellall'); if (sa) sa.onclick = () => { let sum = 0, cnt = 0; entries.forEach(e => { sum += e.q * e.unit; cnt += e.q; G.inv[e.key] = 0; }); G.inv = {}; addCoins(sum); sfx('sell'); prog('sold', cnt); queueSave(); draw(); openWarehouse(); toast('Bán tất cả → +' + sum.toLocaleString('vi-VN') + ' xu'); };
}

/* ---------- Missions ---------- */
function openMissions() {
  if (!G) return; ensureMis(); sfx('open');
  const md = G.mis.list.map(m => { const pg = m.done ? m.tg : m.pg, pct = pg / m.tg * 100; return `<div class="it"><div class="inf"><b>${m.label}</b><small>Thưởng: ${m.rc} xu · ${m.rx} XP</small><div class="bar"><b style="width:${pct}%"></b></div></div>${m.claimed ? '<span class="pill">Đã nhận</span>' : m.done ? `<button data-mclaim="${m.id}">Nhận</button>` : `<span class="pill">${pg}/${m.tg}</span>`}</div>`; }).join('');
  const ad = ACH.map(a => { const got = G.ach[a.id], cur = Math.min(a.tg, achProg(a)), done = cur >= a.tg, pct = cur / a.tg * 100; return `<div class="it${got ? ' claimed' : ''}"><div class="inf"><b>${a.n}</b><small>${a.d} · Thưởng ${a.rc} xu${a.rx ? ' + ' + a.rx + ' XP' : ''}</small><div class="bar"><b style="width:${pct}%"></b></div></div>${got ? '<span class="pill">✓</span>' : done ? `<button data-aclaim="${a.id}">Nhận</button>` : `<span class="pill">${cur}/${a.tg}</span>`}</div>`; }).join('');
  openM(`<button class="cl" data-x>✕</button><h3>📋 Nhiệm vụ hằng ngày</h3>${md}<h3 style="margin-top:16px">🏅 Thành tựu</h3>${ad}`);
  const m = $('#m'); if (!m) return;
  m.querySelectorAll('[data-mclaim]').forEach(b => b.onclick = () => { const x = G.mis.list.find(y => y.id === b.dataset.mclaim); if (!x || x.claimed || !x.done) return; x.claimed = 1; addCoins(x.rc); G.xp += x.rx; sfx('coin'); queueSave(); draw(); openMissions(); toast('Nhận thưởng nhiệm vụ!'); });
  m.querySelectorAll('[data-aclaim]').forEach(b => b.onclick = () => { const a = ACH.find(y => y.id === b.dataset.aclaim); if (!a || G.ach[a.id]) return; if (achProg(a) < a.tg) return; G.ach[a.id] = 1; addCoins(a.rc); G.xp += a.rx; sfx('coin'); queueSave(); draw(); openMissions(); toast('Nhận thưởng thành tựu!'); });
}

/* ---------- Codes ---------- */
const BUILTIN_CODES = {
  'HOAVIEN': { c:200, fert:2, xp:50, desc:'Quà chào mừng' },
  'TIKTOK100': { c:100, xp:30, seeds:{ ca:5, lu:2 }, desc:'Quà TikTok' },
  'DISCORD50': { c:50, fert:1, desc:'Quà Discord' },
  'THOITIET': { c:150, fert:3, xp:100, desc:'Chào mừng thời tiết' },
  'GARDEN2026': { c:500, fert:5, xp:200, desc:'Mã đặc biệt' },
  'PETGA': { pet:'ga', c:50, desc:'Tặng Gà' },
  'PETONG': { pet:'ong', c:50, desc:'Tặng Ong' },
  'BANYEU': { pet:'rongbang', c:500, xp:200, desc:'Quà đặc biệt' },
};
function applyCodeReward(label, rw) {
  const parts = [];
  if (rw.c) { addCoins(rw.c); parts.push('+' + rw.c.toLocaleString('vi-VN') + ' xu'); }
  if (rw.xp) { G.xp += rw.xp; parts.push('+' + rw.xp + ' XP'); }
  if (rw.fert) { G.fert += rw.fert; parts.push('+' + rw.fert + ' phân bón'); }
  if (rw.seeds) { if (!G.seeds) G.seeds = {}; Object.entries(rw.seeds).forEach(([id, q]) => { G.seeds[id] = (G.seeds[id] || 0) + q; parts.push('+' + q + ' ' + (by(id) ? by(id).n : id)); }); }
  if (rw.pet) { const d = PET_BY(rw.pet); if (d) { addPet(rw.pet, true); parts.push(d.n); } }
  sfx('levelup'); queueSave(); draw(); toast('🎁 Nhập mã ' + label + ': ' + parts.join(', '));
}
async function redeemFirestoreCode(code) {
  const codeRef = doc(db, 'codes', code), claimRef = doc(db, 'codes', code, 'claims', me.uid);
  try {
    const data = await runTransaction(db, async (tx) => {
      const cs = await tx.get(codeRef); if (!cs.exists()) throw new Error('Mã không tồn tại');
      const d = cs.data(); if (d.active === false) throw new Error('Mã đã bị tắt');
      if (d.expiresAt && d.expiresAt.toMillis && d.expiresAt.toMillis() < Date.now()) throw new Error('Mã đã hết hạn');
      const maxUses = typeof d.maxUses === 'number' ? d.maxUses : 0, used = typeof d.used === 'number' ? d.used : 0;
      if (maxUses > 0 && used >= maxUses) throw new Error('Mã đã hết lượt');
      const cl = await tx.get(claimRef); if (cl.exists()) throw new Error('Bạn đã nhập mã này rồi');
      tx.set(claimRef, { ts:serverTimestamp(), username:G.username }); tx.update(codeRef, { used:used + 1 });
      return d;
    });
    return { ok:true, data };
  } catch (err) { return { ok:false, msg:(err && err.message) ? err.message : 'Không thể nhập mã' }; }
}
function openCodeModal() {
  if (!G) return; sfx('open');
  const list = (G.redeemed || []).length ? (G.redeemed || []).map(x => `<span class="stat g" style="margin:2px">${esc(x)}</span>`).join('') : '<span class="fine">Chưa nhập mã nào.</span>';
  openM(`<button class="cl" data-x>✕</button><h3>🎟️ Nhập mã quà tặng</h3>
    <p style="font-size:13px;opacity:.85">Mỗi mã 1 lần/tài khoản. Mã đặc biệt có thể tặng Rồng Lửa / Rồng Băng / Pet TOP.</p>
    <input id="codeIn" placeholder="Ví dụ: HOAVIEN" maxlength="24" autocomplete="off" style="text-transform:uppercase">
    <button class="btn" id="codeGo" style="width:100%">🎁 Nhập mã</button>
    <p class="fine" id="codeMsg"></p>
    <p style="font-size:12px;opacity:.75;margin-top:8px"><b>Đã nhập:</b> ${list}</p>`);
  on('#codeGo', 'onclick', async () => {
    const inp = $('#codeIn'), msg = $('#codeMsg'); const code = (inp ? inp.value : '').trim().toUpperCase(); msg.textContent = '';
    if (!code) { sfx('err'); msg.textContent = 'Nhập mã.'; return; }
    if ((G.redeemed || []).includes(code)) { sfx('err'); msg.textContent = 'Đã nhập rồi!'; return; }
    let reward = null;
    try { const snap = await getDoc(doc(db, 'codes', code)); if (snap.exists()) { const res = await redeemFirestoreCode(code); if (!res.ok) { sfx('err'); msg.textContent = res.msg; return; } reward = res.data; } } catch (e) {}
    if (!reward && BUILTIN_CODES[code]) reward = BUILTIN_CODES[code];
    if (!reward) { sfx('err'); msg.textContent = 'Mã không hợp lệ/hết hạn.'; return; }
    G.redeemed = [...(G.redeemed || []), code]; applyCodeReward(code, reward);
    clearTimeout(saveTimer); updateDoc(doc(db, 'users', me.uid), { c:G.c, xp:G.xp, inv:G.inv, fert:G.fert, seeds:G.seeds, redeemed:G.redeemed, pets:G.pets, petActive:G.petActive, lastActive:serverTimestamp() }).catch(() => {});
    openCodeModal();
  });
}

/* ---------- AI Bot ---------- */
function aiAnswer(raw) {
  const t = NO_ACC(raw);
  if (/thoi tiet|mua rao|tuyet|sam set|cau vong|dot bien|ty le/.test(t)) return 'Thời tiết đổi mỗi 2 phút. Cây đang trồng roll tỉ lệ, tối đa 3 hiệu ứng/cây. Cây Hiếm ×0.6 tỉ lệ.';
  if (/gacha|quay|thu cung|pet/.test(t)) return 'Vào 🛒 → 🎰 Gacha (100 xu/lần, 900/10 lần). 10 pet TOP chỉ Admin cấp qua mã code. Bấm pet để Ẩn/Ngồi/Cho ăn/Đối đầu/Tiến hóa (Lv 10).';
  if (/doi dau|pvp|rank|hang/.test(t)) return 'Bấm ⚔️ Đối đầu. 6 hạng: Bạc → Vàng → Bạch kim → Kim cương → Cao thủ → Nhà vua. Thắng +20 RP, thua -10 RP.';
  if (/khoa cay|trai tim|heartlock/.test(t)) return 'Mua 🔒 Khóa Trái Tim trong Cửa hàng (200 xu). Giữ cây 2 giây → bấm "Khóa cây" để bảo vệ. Cây khóa không thể thu hoạch nhầm.';
  if (/nhat nhanh|fast.?harvest/.test(t)) return 'Chỉ tài khoản được Admin cấp quyền mới nhặt nhanh được. Giữ cây chín → bấm "Nhặt tất cả".';
  if (/voi phun|sprinkler/.test(t)) return 'Vào 🛒 → 🧪 Vật phẩm. Vòi thường 500 xu (-15%, 5p, 1 ô). Vòi hiếm 1500 xu (-40.1%, 10p, 6 ô).';
  if (/cho an|rau cu|pet len lv|tien hoa/.test(t)) return 'Bấm pet → chọn rau củ cho ăn. Đủ Lv 10 có nút Tiến hóa (+35% chỉ số).';
  if (/code|ma qua/.test(t)) return '⚙️ Cài đặt → 🎟️ Nhập mã code.';
  if (/loi|bug|ket/.test(t)) return 'Thử: Tải lại trang, kiểm tra mạng, xóa cache Safari. Nếu vẫn lỗi, 📩 Góp ý Admin.';
  return 'Mình là Trợ lý Hoa Viên. Hỏi: cách trồng, thời tiết, gacha, đối đầu, khóa cây, nhặt nhanh, cho pet ăn, tiến hóa, nhập code.';
}
async function sendFeedbackToAdmin(text, type) {
  if (!me) return toast('Chưa đăng nhập'); const msg = String(text || '').trim(); if (!msg) return toast('Nhập nội dung trước');
  try { await addDoc(collection(db, 'feedbacks'), { uid:me.uid, username:G ? G.username : '', msg, type:type || 'gopy', level:G ? lvl(G.xp) : 1, ts:serverTimestamp() }); toast('📩 Đã gửi góp ý!'); sfx('coin'); }
  catch (e) { toast('Chưa gửi được'); }
}
function openAiBot() {
  if (!G) return; sfx('open');
  openM(`<button class="cl" data-x>✕</button><h3>🤖 Trợ lý AI Hoa Viên</h3><p style="font-size:12px;opacity:.85">Hỏi cách chơi hoặc gửi góp ý cho Admin.</p>
    <div id="aiLog" class="chatBox" style="height:230px;overflow-y:auto;display:flex;flex-direction:column;gap:6px;margin-top:8px"></div>
    <div class="emoji-row" style="margin-top:6px"><button data-aiq="Cách chơi">❓</button><button data-aiq="Tỉ lệ thời tiết">🌦️</button><button data-aiq="Gacha thú cưng">🎰</button><button data-aiq="Đối đầu PvP">⚔️</button><button data-aiq="Khóa cây">🔒</button><button data-aiq="Nhặt nhanh">⚡</button><button data-aiq="Tiến hóa pet">🌟</button><button data-aiq="Nhập code">🎟️</button></div>
    <div class="chatrow"><input id="aiIn" maxlength="300" placeholder="Hỏi hoặc gõ góp ý..." autocomplete="off"><button class="btn" id="aiSend">Gửi</button></div>
    <div class="row" style="margin-top:8px"><button class="btn g" id="aiFb">📩 Góp ý Admin</button><button class="btn" id="aiDisc">💬 Discord</button></div>`);
  const log = $('#aiLog');
  const push = (who, text) => { if (!log) return; const d = document.createElement('div'); d.style.cssText = 'padding:6px 9px;border-radius:10px;font-size:12px;line-height:1.4;white-space:pre-wrap;' + (who === 'bot' ? 'background:#ffffff12;border:1px solid #ffffff1c;align-self:flex-start;max-width:92%' : 'background:#2f7d3d55;border:1px solid #6ee36e44;align-self:flex-end;max-width:92%'); d.innerHTML = (who === 'bot' ? '🤖 ' : '👤 ') + esc(text); log.appendChild(d); log.scrollTop = log.scrollHeight; };
  push('bot', 'Xin chào ' + (G ? G.username : 'bạn') + '! Mình giúp gì?');
  let lastUserMsg = '';
  const ask = (txt) => { const v = String(txt || '').trim(); if (!v) return; lastUserMsg = v; push('me', v); setTimeout(() => push('bot', aiAnswer(v)), 180); };
  on('#aiSend', 'onclick', () => { const i = $('#aiIn'); ask(i ? i.value : ''); if (i) i.value = ''; sfx('click'); });
  on('#aiIn', 'onkeydown', e => { if (e.key === 'Enter') { const i = $('#aiIn'); ask(i ? i.value : ''); if (i) i.value = ''; } });
  document.querySelectorAll('[data-aiq]').forEach(b => b.onclick = () => { ask(b.dataset.aiq); sfx('click'); });
  on('#aiFb', 'onclick', () => { const i = $('#aiIn'); const msg = (i && i.value.trim()) || lastUserMsg; if (!msg) return toast('Nhập nội dung trước'); sendFeedbackToAdmin(msg, 'gopy').then(() => { if (i) i.value = ''; }); });
  on('#aiDisc', 'onclick', () => window.open('https://discord.gg/jhAwvwkEz', '_blank'));
}

/* ---------- Settings ---------- */
function openSettings() {
  if (!G) return; sfx('open');
  const isAdm = isAdmin(me && me.uid);
  openM(`<button class="cl" data-x>✕</button><h3>⚙️ Tài khoản & Cài đặt</h3>
    <p>👤 <b>${esc(G.username)}</b></p>
    <p>Lv ${lvl(G.xp)} · ${G.c.toLocaleString('vi-VN')} xu · Đã thu hoạch ${G.harv || 0}</p>
    <p style="font-size:12px;opacity:.75">🐾 Pet: ${G.pets.length}/60 · ⚔️ ${G.pvp.rp} RP (${rankOf(G.pvp.rp).name}) · 🔑 ${hasFastHarvest() ? 'Nhặt nhanh: BẬT' : 'Nhặt nhanh: Tắt'}</p>
    <div style="background:#0b160e;border-radius:12px;padding:10px;margin-top:10px">
      <label style="display:block;font-size:12px;font-weight:800;margin-bottom:4px">🔊 Nhạc nền: <span id="volMusV">${Math.round(G.musVol * 100)}%</span></label>
      <input type="range" id="volMus" min="0" max="100" value="${Math.round(G.musVol * 100)}" style="width:100%">
      <label style="display:block;font-size:12px;font-weight:800;margin:8px 0 4px">🔔 Hiệu ứng: <span id="volSfxV">${Math.round(G.sfxVol * 100)}%</span></label>
      <input type="range" id="volSfx" min="0" max="100" value="${Math.round(G.sfxVol * 100)}" style="width:100%">
    </div>
    ${isAdm ? `<div class="row" style="margin-top:10px"><button class="btn" id="btnAdmin" style="background:linear-gradient(135deg,#b71c1c,#f44336);color:#fff;border:0;font-weight:900">🛡️ Bảng điều khiển Admin</button></div>` : ''}
    <div class="row" style="margin-top:10px"><button class="btn" id="btnCode">🎟️ Nhập mã code</button><button class="btn g" id="btnAi">🤖 Trợ lý AI</button></div>
    <div class="row"><button class="btn g" id="btnPet">🐾 Thú cưng</button><button class="btn g" id="btnPvp">⚔️ Đối đầu</button></div>
    <div class="row"><button class="btn g" id="btnDisc" style="width:100%">💬 Discord tạo ticket</button></div>
    <div class="row" style="margin-top:10px"><button class="btn g" id="lo">Đăng xuất</button><button class="btn g" id="rst">🔄 Tải lại</button></div>`);
  const vm = $('#volMus'), vs = $('#volSfx');
  if (vm) vm.oninput = e => { const v = e.target.value / 100; G.musVol = v; setVolumes(v, G.sfxVol); const lb = $('#volMusV'); if (lb) lb.textContent = Math.round(v * 100) + '%'; queueSave(); };
  if (vs) vs.oninput = e => { const v = e.target.value / 100; G.sfxVol = v; setVolumes(G.musVol, v); const lb = $('#volSfxV'); if (lb) lb.textContent = Math.round(v * 100) + '%'; sfx('click'); queueSave(); };
  on('#btnAdmin', 'onclick', () => { closeM(); openAdminPanel(G); });
  on('#lo', 'onclick', () => signOut(auth));
  on('#rst', 'onclick', () => location.reload());
  on('#btnCode', 'onclick', openCodeModal);
  on('#btnAi', 'onclick', openAiBot);
  on('#btnDisc', 'onclick', () => window.open('https://discord.gg/jhAwvwkEz', '_blank'));
  on('#btnPet', 'onclick', openPetList);
  on('#btnPvp', 'onclick', () => openPvp());
}

/* ---------- Friends ---------- */
on('#addf', 'onclick', () => openFriends());
function watchFriend(uid) { if (unsubFriends[uid]) return; unsubFriends[uid] = onSnapshot(doc(db, 'users', uid), s => { friendsDocs[uid] = s.exists() ? s.data() : null; renderFriendList(); }); }
function renderFriendList() {
  const box = $('#flist'); if (!box || !G) return; const list = G.friends || [];
  if (!list.length) { box.innerHTML = '<p class="fine" style="text-align:center;padding:10px 0">Chưa có bạn bè.</p>'; return; }
  box.innerHTML = list.map(uid => { watchFriend(uid); const f = friendsDocs[uid]; if (f === undefined) return `<div class="it"><div class="inf"><b>Đang tải...</b></div></div>`; if (f === null) return `<div class="it"><div class="inf"><b>Không tìm thấy</b></div></div>`; const onl = f.lastActive && Date.now() - f.lastActive.toMillis() < 120000; return `<div class="it"><span style="width:9px;height:9px;border-radius:50%;background:${onl ? '#4caf50' : '#666'};flex:none;box-shadow:${onl ? '0 0 6px #4caf50' : 'none'}"></span><div class="inf"><b>${esc(f.username || '?')}</b><small>Lv ${lvl(f.xp || 0)} · ${(f.c || 0).toLocaleString('vi-VN')} xu</small></div><button data-visit="${uid}">Xem</button></div>`; }).join('');
  box.querySelectorAll('[data-visit]').forEach(b => b.onclick = () => { const uid = b.dataset.visit, f = friendsDocs[uid]; if (!f) return toast('Chưa tải xong'); viewFriend(uid, f); });
}
function openFriends() {
  if (!G) return; sfx('open');
  const reqHtml = (reqDocs || []).length ? `<h3 style="margin-top:14px">📨 Lời mời</h3>` + reqDocs.map(d => `<div class="it"><div class="inf"><b>${esc(d.fromUsername || '?')}</b><small>Muốn kết bạn</small></div><button data-acc="${d.id}">Đồng ý</button></div>`).join('') : '';
  openM(`<button class="cl" data-x>✕</button><h3>👥 Bạn bè</h3><p style="font-size:13px;opacity:.8">Tên của bạn: <b>${esc(G.username)}</b></p><div id="flist"></div>${reqHtml}<h3 style="margin-top:14px">➕ Thêm bạn</h3><input id="fn" placeholder="Tên tài khoản bạn bè" maxlength="15"><button class="btn" id="fg2" style="width:100%">Gửi lời mời</button><p class="fine" id="fe"></p>`);
  renderFriendList();
  on('#fg2', 'onclick', async () => { const n = $('#fn').value.trim(), e = $('#fe'); e.textContent = ''; if (!UOK(n)) return e.textContent = 'Tên 3–15 ký tự: chữ, số, dấu _.'; if (n.toLowerCase() === G.username.toLowerCase()) return e.textContent = 'Không thể kết bạn với chính mình.'; try { const u = await findUser(n); if (!u) return e.textContent = 'Không tìm thấy người chơi này.'; if ((G.friends || []).includes(u.uid)) return e.textContent = 'Hai bạn đã là bạn bè.'; await setDoc(doc(db, 'users', u.uid, 'requests', me.uid), { fromUsername:G.username, ts:serverTimestamp() }); sfx('click'); toast('Đã gửi lời mời'); $('#fe').textContent = '✔ Đã gửi!'; $('#fn').value = ''; } catch (err) { e.textContent = 'Không gửi được lời mời'; } });
  const m = $('#m'); if (m) m.querySelectorAll('[data-acc]').forEach(b => b.onclick = async () => { await acceptRequest(b.dataset.acc); openFriends(); });
}
async function findUser(name) { const q = query(collection(db, 'users'), where('username', '==', name), limit(1)); const r = await getDocs(q); return r.empty ? null : { uid:r.docs[0].id, ...r.docs[0].data() }; }

/* ---------- View friend (FIX hoàn chỉnh — tách dữ liệu, live, reload) ---------- */
function viewFriend(uid, f) {
  if (!G) return;
  openM(`<button class="cl" data-x>✕</button><h3>🌱 Vườn của ${esc(f.username || '?')}</h3>
    <p style="font-size:13px">Lv ${lvl(f.xp || 0)} · ${(f.c || 0).toLocaleString('vi-VN')} xu · ${f.harv || 0} cây</p>
    <div id="fg" class="fgrid"><p class="fine" style="text-align:center;padding:20px 0">Đang tải vườn...</p></div>
    <button class="btn" id="gift" style="width:100%;margin-top:10px">🎁 Tặng 50 xu</button>
    <button class="btn g" id="reloadF" style="width:100%;margin-top:6px">🔄 Tải lại</button>
    <p class="fine">Dữ liệu cập nhật trực tiếp. UID người chơi được ẩn để bảo mật.</p>`);

  let unsub = null;
  const renderFriend = (d) => {
    const g = document.getElementById('fg'); if (!g) return;
    if (!d) { g.innerHTML = '<p class="fine" style="text-align:center;padding:20px 0">Không tải được dữ liệu.</p>'; return; }
    const pl = Array.isArray(d.pl) ? d.pl : [];
    if (!pl.length) { g.innerHTML = '<p class="fine" style="text-align:center;padding:20px 0">Vườn đang trống.</p>'; return; }
    g.replaceChildren(...pl.map(p => {
      const c = document.createElement('div'); c.className = 'fplot';
      if (!p) { c.innerHTML = '🟫'; return c; }
      const cr = by(p.k); if (!cr) { c.innerHTML = '❓'; return c; }
      const r = left(p), fr = Math.max(0, Math.min(1, 1 - r / Math.max(1, dur(p))));
      c.innerHTML = cropTag(cr, fr, 44);
      if (p.locked) c.style.boxShadow = 'inset 0 0 0 2px #ffd54a88';
      return c;
    }));
  };
  const startListen = () => {
    if (unsub) { unsub(); unsub = null; }
    try {
      unsub = onSnapshot(doc(db, 'users', uid), s => { renderFriend(s.exists() ? s.data() : null); }, () => renderFriend(null));
    } catch (e) { renderFriend(null); }
  };
  startListen();
  modalUnsubs.push(() => { if (unsub) { unsub(); unsub = null; } });

  on('#gift', 'onclick', async () => {
    if (G.c < 50) { sfx('err'); return toast('Không đủ xu'); }
    try { await addDoc(collection(db, 'users', uid, 'inbox'), { type:'gift', amount:50, from:G.username, ts:serverTimestamp() }); G.c -= 50; queueSave(); draw(); sfx('coin'); toast('Đã tặng 50 xu cho ' + esc(f.username || '?')); }
    catch (e) { toast('Không gửi được quà'); }
  });
  on('#reloadF', 'onclick', () => { startListen(); toast('Đang tải lại...'); });
}
function watchRequests() { return onSnapshot(collection(db, 'users', me.uid, 'requests'), snap => { reqDocs = snap.docs.map(d => ({ id:d.id, ...d.data() })); const n = snap.size; const rq = $('#req'); if (rq) { rq.hidden = n === 0; rq.textContent = n; } }); }
async function acceptRequest(id) { if (!me || !G) return; try { G.friends = [...new Set([...(G.friends || []), id])]; await updateDoc(doc(db, 'users', me.uid), { friends:G.friends }); await setDoc(doc(db, 'users', id, 'accepted', me.uid), { username:G.username, ts:serverTimestamp() }); await deleteDoc(doc(db, 'users', me.uid, 'requests', id)); toast('Đã trở thành bạn bè'); sfx('click'); draw(); } catch (e) { toast('Không thể chấp nhận'); } }
function watchAccepted() { return onSnapshot(collection(db, 'users', me.uid, 'accepted'), snap => { snap.docChanges().forEach(async ch => { if (ch.type === 'added') { const id = ch.doc.id; try { G.friends = [...new Set([...(G.friends || []), id])]; await updateDoc(doc(db, 'users', me.uid), { friends:G.friends }); await deleteDoc(ch.doc.ref); draw(); toast('🤝 ' + (ch.doc.data().username || 'Bạn') + ' đã chấp nhận'); sfx('coin'); } catch (e) {} } }); }); }
function watchInbox() { return onSnapshot(collection(db, 'users', me.uid, 'inbox'), snap => { snap.docChanges().forEach(async ch => { if (ch.type === 'added') { const d = ch.doc.data(); try { if (d.type === 'gift') { addCoins(d.amount); queueSave(); draw(); toast('🎁 ' + (d.from || 'Ai đó') + ' tặng ' + d.amount + ' xu'); sfx('coin'); } await deleteDoc(ch.doc.ref); } catch (e) {} } }); }); }

/* ---------- Rank ---------- */
async function openRank() { if (!me) return; sfx('open'); try { const snap = await getDocs(query(collection(db, 'users'), orderBy('xp', 'desc'), limit(20))); openM(`<button class="cl" data-x>✕</button><h3>🏆 Bảng xếp hạng</h3>` + snap.docs.map((d, i) => { const u = d.data(); return `<div class="it"><b style="width:26px;text-align:center">${i + 1}</b><div class="inf"><b>${esc(u.username || '?')}</b><small>Lv ${lvl(u.xp || 0)} · ${(u.c || 0).toLocaleString('vi-VN')} xu · ${(u.pvp && u.pvp.rp) || 0} RP</small></div></div>`; }).join('')); } catch (e) { toast('Không tải được BXH'); } }
on('#rank', 'onclick', openRank);

/* ---------- Chat ---------- */
on('#chatb', 'onclick', () => openChat());
function openChat() {
  if (!G || !me) return; sfx('open');
  openM(`<button class="cl" data-x>✕</button><h3>💬 Chat toàn cục</h3><div id="chatlog"></div><div class="chatrow"><input id="cmsg" maxlength="180" placeholder="Nhập tin nhắn..." autocomplete="off"><button class="btn" id="csend">Gửi</button></div><div class="emoji-row"><button>👋</button><button>😀</button><button>🌱</button><button>🌻</button><button>🎁</button><button>🔥</button><button>❤️</button><button>😂</button></div><p class="fine">Chat chung mọi người chơi.</p>`);
  const log = $('#chatlog'); if (!log) return;
  const q = query(collection(db, 'chat'), orderBy('ts', 'desc'), limit(60));
  unsubChat = onSnapshot(q, snap => { const msgs = snap.docs.map(d => ({ id:d.id, ...d.data() })).reverse(); log.innerHTML = msgs.length ? msgs.map(m => { const isMe = m.uid === me.uid; const t = m.ts && m.ts.toDate ? m.ts.toDate().toLocaleTimeString('vi-VN', { hour:'2-digit', minute:'2-digit' }) : '...'; return `<div class="chatline${isMe ? ' me' : ''}"><b>${esc(m.username || '?')}</b> <small>${t}</small><br>${esc(m.msg || '')}</div>`; }).join('') : '<p class="fine" style="text-align:center;padding:10px 0">Chưa có tin nhắn.</p>'; log.scrollTop = log.scrollHeight; });
  modalUnsubs.push(() => { if (unsubChat) { unsubChat(); unsubChat = null; } });
  let lastSend = 0;
  const send = async () => { const inp = $('#cmsg'), txt = inp ? inp.value.trim() : ''; if (!txt) return; if (Date.now() - lastSend < 1500) { toast('Chờ chút...'); return; } lastSend = Date.now(); if (inp) inp.value = ''; try { await addDoc(collection(db, 'chat'), { uid:me.uid, username:G.username, msg:txt, ts:serverTimestamp() }); sfx('click'); } catch (e) { toast('Không gửi được'); } };
  on('#csend', 'onclick', send); on('#cmsg', 'onkeydown', e => { if (e.key === 'Enter') send(); });
  document.querySelectorAll('.emoji-row button').forEach(b => b.onclick = () => { const inp = $('#cmsg'); if (inp) inp.value += b.textContent; });
}

/* ---------- Tutorial ---------- */
const TUT = [
  ['🌻', 'Chào mừng đến Hoa Viên Online!', 'Bạn có 5 hạt cà rốt và 50 xu. Bắt đầu trồng cây ngay nhé!'],
  ['🌱', 'Gieo & chăm sóc', 'Chọn hạt ở dưới, chạm ô đất để gieo. Chạm cây đang lớn để tưới, chạm nữa để bón phân, chạm cây chín để thu hoạch.'],
  ['📦', 'Bán nông sản', 'Thu hoạch xong vào Kho 📦 — mở Kho để bán lấy xu.'],
  ['🌦️', 'Thời tiết & đột biến', 'Mỗi 2 phút có mưa, tuyết, sấm sét... Cây đang trồng có thể nhận hiệu ứng ×2–×20.'],
  ['🐾', 'Thú cưng & Gacha', 'Vào 🛒 → 🎰 Gacha quay pet pixel art. Bấm pet để Ẩn/Ngồi/Cho ăn/Đối đầu/Tiến hóa.'],
  ['🔒', 'Khóa cây & Nhặt nhanh', 'Giữ cây 2 giây để mở bảng: Khóa cây (cần mua Khóa Trái Tim 200 xu), Nhặt tất cả (nếu Admin cấp quyền).'],
  ['⚔️', 'Đối đầu & Rank', 'Bấm ⚔️ Đối đầu để leo hạng Bạc → Vàng → Bạch kim → Kim cương → Cao thủ → Nhà vua.'],
];
function tut(i) { if (!G) return; const o = $('#tu'); if (!o) return; if (i >= TUT.length) { o.hidden = true; if (G.tut < 2) { G.tut = 2; queueSave(); } return; } const t = TUT[i]; o.hidden = false; o.innerHTML = `<div class="box tc"><div class="big">${t[0]}</div><h3>${t[1]}</h3><p>${t[2]}</p><div class="row"><button class="btn g" id="sk">Bỏ qua</button><button class="btn" id="nx">${i === TUT.length - 1 ? 'Bắt đầu!' : 'Tiếp'}</button></div></div>`; on('#nx', 'onclick', () => { sfx('click'); tut(i + 1); }); on('#sk', 'onclick', () => tut(99)); }

/* ---------- Auth screen ---------- */
function authScreen(mode) {
  const w = $('#auth'); if (!w) return; w.hidden = false;
  w.innerHTML = `<div class="box tc"><h1>🌻 Hoa Viên Online</h1><div class="tabs"><button class="btn ${mode === 'in' ? '' : 'g'}" id="ti">Đăng nhập</button><button class="btn ${mode === 'up' ? '' : 'g'}" id="tu2">Tạo tài khoản</button></div><input id="un" maxlength="15" placeholder="Tên tài khoản (3–15 ký tự)"><input id="pw" type="password" placeholder="Mật khẩu (≥ 6 ký tự)"><div class="err" id="ae"></div><button class="btn" id="go" style="width:100%">${mode === 'up' ? 'Tạo tài khoản' : 'Đăng nhập'}</button><p class="fine">Tài khoản dùng được trên mọi thiết bị.</p></div>`;
  on('#ti', 'onclick', () => authScreen('in')); on('#tu2', 'onclick', () => authScreen('up'));
  on('#go', 'onclick', async () => { const e = $('#ae'); if (e) e.textContent = ''; const n = $('#un').value.trim(), p = $('#pw').value; if (!UOK(n)) return e.textContent = 'Tên 3–15 ký tự: chữ, số, dấu _.'; if (p.length < 6) return e.textContent = 'Mật khẩu tối thiểu 6 ký tự.'; $('#go').textContent = 'Đang xử lý…'; try { if (mode === 'up') { const cred = await createUserWithEmailAndPassword(auth, emailOf(n), p); await setDoc(doc(db, 'users', cred.user.uid), { ...newGarden(), username:n }); } else await signInWithEmailAndPassword(auth, emailOf(n), p); } catch (err) { $('#go').textContent = mode === 'up' ? 'Tạo tài khoản' : 'Đăng nhập'; const m = { 'auth/email-already-in-use':'Tên tài khoản đã tồn tại.', 'auth/invalid-credential':'Sai tài khoản/mật khẩu.', 'auth/wrong-password':'Sai mật khẩu.', 'auth/user-not-found':'Không tìm thấy tài khoản.', 'auth/network-request-failed':'Không có mạng.' }[err.code]; e.textContent = m || ('Lỗi: ' + (err.code || err.message)); } });
}

/* ---------- Boot ---------- */
onAuthStateChanged(auth, async user => {
  [unsubMe, unsubReq, unsubAcc, unsubInbox].forEach(u => u && u());
  Object.values(unsubFriends).forEach(u => u()); unsubFriends = {}; friendsDocs = {}; unsubMe = unsubReq = unsubAcc = unsubInbox = null; reqDocs = [];
  if (!user) { me = null; G = null; lastLv = 0; wxKey = ''; wxCls = ''; applyWeatherUI(null); closeM(); const g = $('#game'); if (g) g.hidden = true; authScreen('in'); return; }
  me = user; const au = $('#auth'); if (au) au.hidden = true; const gm = $('#game'); if (gm) gm.hidden = false;
  initAudio(); audioResume();
  initAdmin(db, () => me, () => G, { toast, redraw: draw });
  const ref = doc(db, 'users', user.uid);
  try { const snap = await getDoc(ref); if (!snap.exists()) await setDoc(ref, { ...newGarden(), username:user.email ? user.email.split('@')[0] : 'NongDan' }); } catch (e) { toast('Lỗi tải dữ liệu'); }
  unsubMe = onSnapshot(ref, s => {
    if (!s.exists()) return; const raw = s.data();
    const needRepair = !raw || !Array.isArray(raw.pl) || !raw.username || (Array.isArray(raw.pl) && raw.pl.length !== (raw.n || 6));
    G = normalizeGarden(raw, user);
    if (needRepair) queueSave();
    setVolumes(G.musVol, G.sfxVol); setSoundOn(!!G.mus);
    if (G.mus) { playTheme('farm'); } else { stopTheme(); }
    let retro = 0, dirty = false;
    G.pl.forEach((p, i) => { if (!p) return; const before = p.ec; if (processPlant(p, i, true)) retro++; if (p.ec !== before) dirty = true; });
    if (retro) toast(`✨ ${retro} cây đã nhận hiệu ứng khi bạn vắng!`);
    if (dirty) queueSave();
    const beforeSp = G.sprinklers.length; G.sprinklers = G.sprinklers.filter(sp => sp.end > Date.now()); if (G.sprinklers.length !== beforeSp) queueSave();
    draw(); updateSky(); tickWeather(false);
    const l = lvl(G.xp);
    if (lastLv && l > lastLv) { let bonus = 0; for (let k = lastLv + 1; k <= l; k++) bonus += k * 50; sfx('levelup'); toast('🎉 Lên Level ' + l + '! +' + bonus.toLocaleString('vi-VN') + ' xu'); addCoins(bonus); queueSave(); }
    lastLv = l;
    if (G.tut === 0) { tut(0); updateDoc(ref, { tut:1 }).catch(() => {}); }
  });
  unsubReq = watchRequests(); unsubAcc = watchAccepted(); unsubInbox = watchInbox();
  updateSky();
});

/* ---------- Buildings & buttons ---------- */
document.querySelectorAll('.bld').forEach(b => { b.onclick = () => { sfx('click'); const k = b.dataset.b; if (k === 'shop') openShop(); else if (k === 'wh') openWarehouse(); else if (k === 'mis') openMissions(); else if (k === 'fr') openFriends(); }; });
on('#wxb', 'onclick', () => { sfx('click'); openWxGuide(); });
on('#wxinfo', 'onclick', () => { sfx('click'); openWxGuide(); });
on('#set', 'onclick', () => { sfx('click'); openSettings(); });
on('#petBtn', 'onclick', () => { sfx('click'); openPetList(); });
on('#pvpBtn', 'onclick', () => { sfx('click'); openPvp(); });
on('#mu', 'onclick', () => { if (!G) return; G.mus = G.mus ? 0 : 1; setSoundOn(!!G.mus); if (G.mus) { playTheme('farm'); sfx('click'); } else stopTheme(); queueSave(); const b = $('#mu'); if (b) b.textContent = G.mus ? '🔊' : '🔇'; });
on('#buy', 'onclick', () => {
  if (!G) return; if (G.n >= 12) { sfx('err'); return toast('Đã mở hết ô đất'); }
  const cost = 300 * Math.pow(2, G.n - 6), reqLv = G.n - 3;
  if (lvl(G.xp) < reqLv) { sfx('err'); return toast('Cần Level ' + reqLv); }
  if (G.c < cost) { sfx('err'); return toast('Không đủ xu'); }
  G.c -= cost; G.n++; G.pl.push(null); sfx('coin'); queueSave(); draw(); toast('Đã mở ô đất mới!');
});

/* ---------- Loop ---------- */
setInterval(() => { if (!G) return; tickWeather(false); const m = $('#m'), tu = $('#tu'); if ((!m || m.hidden) && (!tu || tu.hidden)) updateTimers(); }, 500);
setInterval(() => { if (!G) return; tickPets(); }, 600);
setInterval(updateSky, 60000);

if (window.__hvReady) window.__hvReady();
window.addEventListener('beforeunload', () => clearTimeout(saveTimer));
