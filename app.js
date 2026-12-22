import { CFG } from './firebase-config.js';
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, onAuthStateChanged, signOut } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { getFirestore, doc, setDoc, getDoc, updateDoc, onSnapshot, collection, addDoc, deleteDoc, query, where, orderBy, limit, getDocs, serverTimestamp, enableIndexedDbPersistence, runTransaction } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

const app = initializeApp(CFG), auth = getAuth(app), db = getFirestore(app);
enableIndexedDbPersistence(db).catch(() => {});
// ⚠️ ĐIỀN UID SLAYDOLAM VÀO ĐÂY
const ADMIN_UID = 'DAN_UID_SLAYDOLAM_VAO_DAY';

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
const isAdmin = uid => !!uid && uid === ADMIN_UID;

/* ============ PIXEL ART PROCEDURAL ============ */
const B = {
  beast:["000000000000","010000000010","011100001110","012211112210","012262226210","012222222210","001222222100","001222222100","000112211000","000010010000","000000000000","000000000000"],
  bird:["000010010000","000111111000","001222222100","012226222210","012222222210","001222222100","000112211000","000011100000","000010100000","000000000000","000000000000","000000000000"],
  dragon:["010000000010","011000001100","001100011000","001222221000","001266221000","001222221000","000122210000","000122210000","000012100000","000011100000","000010100000","000000000000"],
  bug:["000100100000","001110111000","001222222100","000122221000","000122221000","001222222100","001110111000","000100100000","000000000000","000000000000","000000000000","000000000000"],
  slime:["000000000000","000011110000","000122221000","001222222100","012226222210","012222222210","012222222210","001222222100","000111111000","000000000000","000000000000","000000000000"],
  turtle:["000022200000","000233320000","001222221000","012222222100","012226222100","001222221000","000122210000","000011100000","000000000000","000000000000","000000000000","000000000000"],
  human:["000011100000","000122210000","001222221000","001226221000","001222221000","000122210000","000122210000","001222221000","000100100000","000100100000","000000000000","000000000000"]
};
function paintRows(cv, rows, pal, size) {
  cv.width = cv.height = 12; const x = cv.getContext('2d'); x.imageSmoothingEnabled = false;
  for (let y = 0; y < 12; y++) for (let i = 0; i < 12; i++) {
    const ch = (rows[y] || '000000000000')[i]; if (!ch || ch === '0') continue;
    x.fillStyle = pal[ch] || '#fff'; x.fillRect(i, y, 1, 1);
  }
  cv.style.width = cv.style.height = size + 'px'; cv.style.imageRendering = 'pixelated'; cv.className = 'pix';
  return cv;
}
const SKIN_PAL = {
  default: null,
  spring: { 2:'#ffb7d5', 3:'#fff0f6', 6:'#ffd54a' },
  winter: { 2:'#bfe9ff', 3:'#ffffff', 6:'#4fc3f7' },
  night: { 2:'#3b4a6b', 3:'#7e91b8', 6:'#ffd54a' },
  light: { 2:'#fff8cc', 3:'#ffffff', 6:'#ffd54a' },
  nature: { 2:'#6abf69', 3:'#c8e6c9', 6:'#8bc34a' },
  festival: { 2:'#ff7043', 3:'#ffe0b2', 6:'#ffd54a' },
  royal: { 2:'#7e57c2', 3:'#e1bee7', 6:'#ffd54a' }
};
function makePetCanvas(pet, size = 40, skinId) {
  const cv = document.createElement('canvas');
  const base = pet.co || ['#8d6e63','#c8a98a','#5d4037'];
  const ov = SKIN_PAL[skinId] || null;
  const pal = { '1':'#141414', '2':(ov && ov[2]) || base[0], '3':(ov && ov[3]) || base[1], '4':base[2] || '#333', '5':'#fff', '6':(ov && ov[6]) || '#e53935' };
  return paintRows(cv, B[pet.b] || B.beast, pal, size);
}
function makePlayerCanvas(size = 40) {
  const cv = document.createElement('canvas');
  return paintRows(cv, B.human, { '1':'#141414','2':'#f0c27a','3':'#fff2cc','4':'#c68b3c','5':'#fff','6':'#2b2b2b' }, size);
}
function makeCropCanvas(c, prog, size = 56) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 16;
  const x = cv.getContext('2d'); x.imageSmoothingEnabled = false;
  // Đất
  x.fillStyle = '#4e342e'; x.fillRect(3, 14, 10, 2); x.fillStyle = '#6d4c41'; x.fillRect(4, 13, 8, 1);
  if (prog < 0.15) { x.fillStyle = c.c; x.fillRect(7, 12, 2, 2); }
  else {
    const h = Math.max(3, Math.round(prog * 11));
    x.fillStyle = '#2e7d32'; x.fillRect(7, 15 - h, 2, h);
    if (prog > .25) { x.fillStyle = '#4caf50'; x.fillRect(4, 14 - h + 1, 3, 2); x.fillRect(9, 14 - h + 2, 3, 2); }
    if (prog > .55) { x.fillStyle = '#66bb6a'; x.fillRect(5, 14 - h + 4, 2, 2); x.fillRect(9, 14 - h + 5, 2, 2); }
    if (prog > .8) {
      x.fillStyle = c.c;
      if (c.kind === 'fruit' || c.kind === 'veg') {
        x.fillRect(5, 12 - h, 6, 4); x.fillStyle = '#ffffff55'; x.fillRect(6, 13 - h, 1, 1);
      } else {
        x.fillRect(6, 11 - h, 4, 4); x.fillStyle = '#ffeb3b'; x.fillRect(7, 12 - h, 2, 2);
      }
    }
  }
  cv.style.width = cv.style.height = size + 'px'; cv.style.imageRendering = 'pixelated'; cv.className = 'pix';
  return cv;
}
function makeBldCanvas(kind, size = 34) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 16;
  const x = cv.getContext('2d'); x.imageSmoothingEnabled = false;
  const R = (c, a, b, w, h) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
  if (kind === 'shop') { R('#8d6e63', 2, 7, 12, 8); R('#c62828', 1, 4, 14, 3); R('#ffd54a', 7, 10, 2, 4); R('#fff', 5, 5, 6, 2); }
  else if (kind === 'wh') { R('#795548', 2, 6, 12, 9); R('#5d4037', 1, 4, 14, 2); R('#ffd54a', 7, 9, 2, 4); R('#c9a26b', 4, 11, 8, 3); }
  else if (kind === 'mis') { R('#6d4c41', 3, 5, 10, 10); R('#fff', 5, 6, 6, 7); R('#4caf50', 6, 8, 4, 1); R('#4caf50', 6, 10, 3, 1); }
  else if (kind === 'fr') { R('#2e7d32', 3, 5, 10, 10); R('#4caf50', 2, 4, 12, 2); R('#fff', 6, 8, 2, 2); R('#fff', 10, 8, 2, 2); R('#fff', 5, 11, 6, 2); }
  else if (kind === 'tree') { R('#5d4037', 7, 10, 2, 5); R('#2e7d32', 3, 3, 10, 8); R('#43a047', 4, 2, 8, 5); R('#81c784', 5, 3, 3, 2); }
  else if (kind === 'flower') { R('#2e7d32', 7, 9, 2, 6); R('#e91e63', 5, 5, 6, 4); R('#ffd54a', 7, 6, 2, 2); }
  else if (kind === 'bush') { R('#2e7d32', 3, 8, 10, 6); R('#4caf50', 4, 6, 8, 4); }
  else { R('#8d5524', 3, 8, 10, 7); R('#c0392b', 2, 5, 12, 3); }
  cv.style.width = cv.style.height = size + 'px'; cv.style.imageRendering = 'pixelated'; cv.className = 'pix';
  return cv;
}
function makeHeartLockCanvas(size = 32) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 16;
  const x = cv.getContext('2d'); x.imageSmoothingEnabled = false;
  x.fillStyle = '#e91e63'; x.fillRect(3, 4, 3, 2); x.fillRect(10, 4, 3, 2); x.fillRect(2, 6, 12, 4); x.fillRect(4, 10, 8, 2); x.fillRect(6, 12, 4, 1);
  x.fillStyle = '#ff80ab'; x.fillRect(4, 5, 1, 1); x.fillRect(11, 5, 1, 1);
  x.fillStyle = '#ffd54a'; x.fillRect(6, 8, 4, 3); x.fillStyle = '#000'; x.fillRect(7, 9, 2, 1);
  cv.style.width = cv.style.height = size + 'px'; cv.style.imageRendering = 'pixelated'; cv.className = 'pix';
  return cv;
}
function makeStarCanvas(filled, size = 16) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 12;
  const x = cv.getContext('2d'); x.imageSmoothingEnabled = false;
  x.fillStyle = filled ? '#ffd54a' : '#555';
  x.fillRect(5, 1, 2, 10); x.fillRect(1, 5, 10, 2); x.fillRect(3, 3, 6, 6); x.fillRect(2, 2, 2, 2); x.fillRect(8, 2, 2, 2); x.fillRect(2, 8, 2, 2); x.fillRect(8, 8, 2, 2);
  cv.style.width = cv.style.height = size + 'px'; cv.style.imageRendering = 'pixelated'; cv.className = 'pix';
  return cv;
}
function tagCanvas(cv, size) { return `<img src="${cv.toDataURL()}" class="pix" style="width:${size}px;height:${size}px">`; }
function pixelParticle(host, col) {
  if (!host) return;
  for (let i = 0; i < 8; i++) {
    const d = document.createElement('span');
    d.style.cssText = `position:absolute;left:${Math.random()*100}%;top:${Math.random()*100}%;width:5px;height:5px;background:${col||'#ffd54a'};pointer-events:none;z-index:5;animation:pxup .9s forwards`;
    host.appendChild(d); setTimeout(() => d.remove(), 900);
  }
}

/* ============ AUDIO PROCEDURAL ============ */
let AC = null, master = null, sfxG = null, musG = null, musTimer = null, curTheme = null, soundOn = true, volMus = .4, volSfx = .6;
function initAudio() {
  if (AC) return;
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  master = AC.createGain(); master.gain.value = soundOn ? 1 : 0;
  sfxG = AC.createGain(); sfxG.gain.value = volSfx;
  musG = AC.createGain(); musG.gain.value = volMus;
  const comp = AC.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4;
  master.connect(comp); comp.connect(AC.destination); sfxG.connect(master); musG.connect(master);
}
function audioResume() { if (AC && AC.state === 'suspended') AC.resume(); }
function setVolumes(m, s) { volMus = m; volSfx = s; if (musG) musG.gain.value = m; if (sfxG) sfxG.gain.value = s; }
function setSoundOn(v) { soundOn = v; if (master) master.gain.value = v ? 1 : 0; }
function tone(f, d, v, type = 'sine', delay = 0, dst) {
  if (!AC || !soundOn) return;
  const t = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0008, t + d);
  o.connect(g); g.connect(dst || sfxG); o.start(t); o.stop(t + d + .05);
}
function noise(d, v, delay = 0) {
  if (!AC || !soundOn) return;
  const t = AC.currentTime + delay, len = AC.sampleRate * d, buf = AC.createBuffer(1, len, AC.sampleRate);
  const data = buf.getChannelData(0); for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = AC.createBufferSource(); src.buffer = buf;
  const g = AC.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d);
  src.connect(g); g.connect(sfxG); src.start(t);
}
const SFX = {
  click: () => tone(660, .05, .09, 'square'),
  open: () => { tone(440, .08, .1); tone(660, .14, .08, 'sine', .06); },
  close: () => { tone(520, .08, .09); tone(320, .13, .07, 'sine', .05); },
  tab: () => tone(740, .05, .08, 'triangle'),
  buy: () => { tone(880, .08, .11); tone(1180, .14, .09, 'sine', .06); },
  sell: () => { tone(990, .07, .09); tone(740, .15, .09, 'sine', .06); },
  err: () => tone(200, .18, .12, 'sawtooth'),
  plant: () => tone(520, .09, .1, 'triangle'),
  water: () => { noise(.12, .07); tone(700, .09, .07, 'sine', .05); },
  harvest: () => { tone(880, .07, .11); tone(1320, .14, .09, 'sine', .06); },
  coin: () => { tone(1046, .07, .11); tone(1568, .16, .09, 'sine', .06); },
  levelup: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, .16, .12, 'triangle', i * .08)),
  mis: () => { tone(880, .09, .1); tone(1100, .16, .08, 'sine', .06); },
  lock: () => { tone(330, .12, .1, 'square'); tone(220, .16, .09, 'sawtooth', .06); },
  unlock: () => { tone(440, .1, .1, 'square'); tone(660, .16, .09, 'sine', .06); },
  skin: () => [523, 659, 880].forEach((f, i) => tone(f, .15, .1, 'sine', i * .07)),
  evolve: () => [262, 392, 523, 784, 1046].forEach((f, i) => tone(f, .26, .11, 'triangle', i * .09)),
  hit: () => { noise(.07, .13); tone(140, .09, .1, 'sawtooth'); },
  crit: () => { noise(.1, .18); tone(180, .15, .15, 'sawtooth'); tone(900, .13, .09, 'sine', .04); },
  dodge: () => { noise(.06, .05); tone(1200, .07, .05, 'sine'); },
  heal: () => { tone(660, .17, .09, 'sine'); tone(880, .26, .08, 'sine', .08); },
  shield: () => tone(320, .17, .1, 'triangle'),
  freeze: () => { tone(1400, .12, .09, 'sine'); tone(1000, .25, .07, 'sine', .07); },
  poison: () => { tone(220, .17, .09, 'sawtooth'); noise(.1, .05); },
  win: () => [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, .22, .12, 'triangle', i * .1)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, .26, .1, 'sine', i * .13)),
  petFire: () => { noise(.09, .05); tone(300, .1, .09, 'sawtooth'); },
  petWater: () => tone(620, .12, .07, 'sine'),
  petIce: () => tone(1300, .1, .07, 'sine'),
  petThunder: () => { tone(220, .07, .1, 'sawtooth'); noise(.05, .1); },
  petNature: () => tone(520, .1, .07, 'triangle'),
  petLight: () => { tone(784, .12, .09, 'sine'); tone(1175, .22, .07, 'sine', .07); },
  petDark: () => { tone(160, .17, .1, 'sawtooth'); noise(.1, .04); },
  petWind: () => tone(880, .09, .07, 'sine'),
  petNormal: () => tone(587, .09, .07, 'triangle')
};
function sfx(k) { if (!AC || !soundOn) return; if (SFX[k]) SFX[k](); }
function petCry(cls) {
  const m = { fire:'petFire', water:'petWater', ice:'petIce', thunder:'petThunder', nature:'petNature', light:'petLight', dark:'petDark', wind:'petWind', earth:'petNature', normal:'petNormal' };
  sfx(m[cls] || 'petNormal');
}
const THEMES = {
  farm: { bpm: 96, chords: [[262,330,392],[294,370,440],[330,415,494],[392,494,587]], bass: [131,147,165,196] },
  battle: { bpm: 130, chords: [[220,262,330],[247,294,370],[262,330,392],[196,247,294]], bass: [110,123,131,98] },
  shop: { bpm: 110, chords: [[330,392,494],[370,440,554],[392,494,587],[294,370,440]], bass: [165,185,196,147] }
};
function playTheme(name) {
  if (!AC || !soundOn) return; if (curTheme === name && musTimer) return;
  stopTheme(); curTheme = name;
  const T = THEMES[name] || THEMES.farm, b = 60 / T.bpm; let bar = 0, next = AC.currentTime + .2;
  musTimer = setInterval(() => {
    if (!AC || !soundOn) return;
    while (next < AC.currentTime + 2) {
      const ch = T.chords[bar % 4], bs = T.bass[bar % 4];
      ch.forEach((f, i) => tone(f, 1.3 * b, .04, 'sine', next - AC.currentTime + i * .02, musG));
      tone(bs, 1.4 * b, .07, 'triangle', next - AC.currentTime, musG);
      next += 4 * b; bar++;
    }
  }, 250);
}
function stopTheme() { if (musTimer) { clearInterval(musTimer); musTimer = null; } curTheme = null; }

/* ============ CROPS (20 loại) ============ */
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
const CR = RAW.map(c => ({ ...c, v:Math.round(c.p * 1.5), sv:Math.round(c.p * 1.5 / c.q), x:Math.ceil(c.p / 4), petXp:Math.max(5, Math.round(Math.sqrt(c.p) * 3)) }));
const by = id => CR.find(c => c.id === id);
const NEWPL = n => Array.from({ length:n }, () => null);
const lvl = xp => Math.floor(Math.sqrt(Math.max(0, +xp || 0) / 40)) + 1;
const dur = p => { const c = p && by(p.k); return c ? c.s * 1000 * (p.w ? .75 : 1) : 0; };
const left = p => { const d = dur(p); return (d && p && Number.isFinite(+p.t)) ? (+p.t + d - (p.boost || 0) - Date.now()) : 0; };
const fmt = ms => { const s = Math.ceil(Math.max(0, ms) / 1000); return s >= 3600 ? Math.floor(s / 3600) + 'g ' + Math.floor(s % 3600 / 60) + 'p' : Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

/* ============ WEATHER ============ */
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

/* ============ PETS (34 loài, mỗi con 4 kỹ năng + nội tại + skin) ============ */
const RAR = ['Thường','Hiếm','Sử thi','Huyền thoại'];
const SKINS = [
  { id:'default', n:'Mặc định', price:0 },
  { id:'spring', n:'Mùa Xuân', price:500 },
  { id:'winter', n:'Mùa Đông', price:500 },
  { id:'night', n:'Bóng Đêm', price:800 },
  { id:'light', n:'Ánh Sáng', price:800 },
  { id:'nature', n:'Thiên Nhiên', price:600 },
  { id:'festival', n:'Lễ Hội', price:1000 },
  { id:'royal', n:'Hoàng Gia', price:1500 }
];
const PETS = [
  { i:'ga', n:'Gà', c:'wind', ro:'speed', b:'bird', r:0, h:70, a:12, d:5, s:8, m:40, co:['#d9a441','#fff3c4','#8a5a1a'], sk:[
    {n:'Mổ Nhanh',k:'dmg',p:1,el:'wind'},{n:'Cánh Gió',k:'dmg',p:1.4,el:'wind',cd:1,mp:10,st:{t:'spddown',v:.25,tr:2}},{n:'Tiếng Gáy',k:'buff',cd:2,mp:18,st:{t:'atkup',v:.3,tr:3}},{n:'Bão Lông Vũ',k:'dmg',p:2.4,el:'wind',cd:4,mp:40,st:{t:'bleed',v:.12,tr:2}}], ps:'Nhanh nhẹn +15% tốc độ', pk:'spdup' },
  { i:'vit', n:'Vịt', c:'water', ro:'support', b:'bird', r:0, h:75, a:11, d:5, s:6, m:45, co:['#4a90d9','#bfe4ff','#1f4f8a'], sk:[
    {n:'Mỏ Quạc',k:'dmg',p:1,el:'water'},{n:'Sóng Nước',k:'dmg',p:1.35,el:'water',cd:1,mp:10,st:{t:'spddown',v:.2,tr:2}},{n:'Vỗ Cánh Mát',k:'heal',p:.2,cd:2,mp:20},{n:'Đại Hồng Thủy',k:'dmg',p:2.3,el:'water',cd:4,mp:42,st:{t:'stun',tr:1}}], ps:'Hồi 5% máu mỗi lượt', pk:'regen' },
  { i:'meo', n:'Mèo', c:'normal', ro:'speed', b:'beast', r:0, h:65, a:13, d:4, s:9, m:40, co:['#8d6e63','#c8a98a','#5d4037'], sk:[
    {n:'Cào Vuốt',k:'dmg',p:1,el:'normal'},{n:'Vờn Mồi',k:'dmg',p:1.4,el:'normal',cd:1,mp:10,st:{t:'atkdown',v:.2,tr:2}},{n:'Liếm Vết Thương',k:'heal',p:.25,cd:2,mp:20},{n:'Cuồng Nộ Mèo',k:'multi',p:1.8,el:'normal',cd:4,mp:40,st:{t:'bleed',v:.1,tr:2}}], ps:'Né đòn +8%', pk:'dodgeup' },
  { i:'cho', n:'Chó', c:'earth', ro:'tank', b:'beast', r:0, h:85, a:12, d:6, s:5, m:40, co:['#b98b5a','#e6c89c','#6d4c2f'], sk:[
    {n:'Cắn Mạnh',k:'dmg',p:1,el:'earth'},{n:'Sủa Uy Hiếp',k:'debuff',cd:1,mp:10,st:{t:'atkdown',v:.3,tr:3}},{n:'Trung Thành',k:'shield',p:.3,cd:2,mp:20},{n:'Địa Chấn',k:'dmg',p:2.2,el:'earth',cd:4,mp:40,st:{t:'stun',tr:1}}], ps:'Giảm 10% sát thương nhận', pk:'shieldup' },
  { i:'tho', n:'Thỏ', c:'nature', ro:'speed', b:'beast', r:0, h:60, a:10, d:4, s:10, m:40, co:['#f0e6d2','#ffffff','#b98b5a'], sk:[
    {n:'Đạp Nhanh',k:'dmg',p:1,el:'nature'},{n:'Nhảy Cao',k:'buff',cd:1,mp:10,st:{t:'spdup',v:.4,tr:2}},{n:'Cà Rốt Hồi Sinh',k:'heal',p:.25,cd:2,mp:18},{n:'Bão Thỏ',k:'multi',p:1.7,el:'nature',cd:4,mp:38}], ps:'+20% tốc độ', pk:'spdup' },
  { i:'chim', n:'Chim Sẻ', c:'wind', ro:'speed', b:'bird', r:0, h:50, a:9, d:3, s:11, m:35, co:['#c9a227','#f2e3a0','#7a5c1a'], sk:[
    {n:'Mổ Nhanh',k:'dmg',p:1,el:'wind'},{n:'Lướt Gió',k:'dmg',p:1.3,el:'wind',cd:1,mp:8,st:{t:'spddown',v:.2,tr:1}},{n:'Kêu Gọi',k:'buff',cd:2,mp:15,st:{t:'spdup',v:.35,tr:2}},{n:'Vũ Điệu Trời',k:'dmg',p:2,el:'wind',cd:3,mp:35}], ps:'+10% né', pk:'dodgeup' },
  { i:'buom', n:'Bướm', c:'nature', ro:'support', b:'bug', r:0, h:45, a:8, d:2, s:10, m:50, co:['#e56b6f','#ffd6e0','#8e3b46'], sk:[
    {n:'Bụi Phấn',k:'dmg',p:1,el:'nature',st:{t:'poison',v:.08,tr:2}},{n:'Cánh Hoa',k:'heal',p:.2,cd:1,mp:12},{n:'Mộng Ảo',k:'debuff',cd:2,mp:18,st:{t:'atkdown',v:.3,tr:2}},{n:'Vườn Hoa Vĩnh Cửu',k:'heal',p:.4,cd:4,mp:45}], ps:'Hồi 4% máu mỗi lượt', pk:'regen' },
  { i:'ong', n:'Ong', c:'nature', ro:'poison', b:'bug', r:0, h:55, a:11, d:3, s:9, m:45, co:['#f4c542','#2b2b2b','#8a5a1a'], sk:[
    {n:'Châm Nọc',k:'dmg',p:1,el:'nature',st:{t:'poison',v:.1,tr:3}},{n:'Bay Vòng',k:'dmg',p:1.3,el:'nature',cd:1,mp:10},{n:'Bọc Mật',k:'shield',p:.25,cd:2,mp:18},{n:'Tổ Ong Cuồng Nộ',k:'multi',p:2,el:'nature',cd:4,mp:40,st:{t:'poison',v:.15,tr:3}}], ps:'Đòn thường gây độc', pk:'poisonbasic' },
  { i:'oc', n:'Ốc Sên', c:'earth', ro:'tank', b:'turtle', r:0, h:90, a:7, d:8, s:2, m:40, co:['#a1887f','#d7ccc8','#5d4037'], sk:[
    {n:'Va Chạm',k:'dmg',p:1,el:'earth'},{n:'Vỏ Chắc',k:'shield',cd:1,mp:10,st:{t:'defup',v:.4,tr:3}},{n:'Nhớt Độc',k:'debuff',cd:2,mp:15,st:{t:'poison',v:.1,tr:3}},{n:'Núi Ốc',k:'dmg',p:2,el:'earth',cd:4,mp:35}], ps:'-20% sát thương nhận', pk:'shieldup' },
  { i:'ech', n:'Ếch', c:'water', ro:'control', b:'slime', r:0, h:70, a:10, d:5, s:5, m:45, co:['#4caf50','#a5d6a7','#1b5e20'], sk:[
    {n:'Đớp Mồi',k:'dmg',p:1,el:'water'},{n:'Lưỡi Dài',k:'dmg',p:1.3,el:'water',cd:1,mp:10,st:{t:'spddown',v:.3,tr:2}},{n:'Ộp Ộp',k:'debuff',cd:2,mp:15,st:{t:'stun',tr:1}},{n:'Mưa Lớn',k:'dmg',p:2.1,el:'water',cd:4,mp:40}], ps:'Hồi 6% máu mỗi lượt', pk:'regen' },
  { i:'rua', n:'Rùa', c:'water', ro:'tank', b:'turtle', r:0, h:100, a:8, d:9, s:2, m:40, co:['#2e7d32','#81c784','#1b5e20'], sk:[
    {n:'Cắn Chậm',k:'dmg',p:1,el:'water'},{n:'Mai Rùa',k:'shield',p:.35,cd:1,mp:12},{n:'Hồi Sức',k:'heal',p:.15,cd:2,mp:15},{n:'Trường Thọ',k:'buff',cd:4,mp:35,st:{t:'defup',v:.5,tr:4}}], ps:'+10% phòng thủ', pk:'shieldup' },
  { i:'cuu', n:'Cừu', c:'nature', ro:'support', b:'beast', r:0, h:80, a:9, d:6, s:3, m:45, co:['#f5f5f5','#ffffff','#9e9e9e'], sk:[
    {n:'Húc',k:'dmg',p:1,el:'nature'},{n:'Len Ấm',k:'heal',p:.2,cd:1,mp:12},{n:'Đàn Cừu',k:'buff',cd:2,mp:15,st:{t:'defup',v:.3,tr:3}},{n:'Bình Yên Đồng Cỏ',k:'heal',p:.35,cd:4,mp:40}], ps:'-15% sát thương nhận', pk:'shieldup' },
  { i:'cao', n:'Cáo', c:'fire', ro:'dps', b:'beast', r:1, h:105, a:16, d:7, s:7, m:45, co:['#e07a1f','#ffcc80','#8a4b0a'], sk:[
    {n:'Cào Lửa',k:'dmg',p:1,el:'fire',st:{t:'burn',v:.1,tr:2}},{n:'Hỏa Cầu',k:'dmg',p:1.5,el:'fire',cd:1,mp:12,st:{t:'burn',v:.12,tr:2}},{n:'Ảo Ảnh',k:'buff',cd:2,mp:18,st:{t:'spdup',v:.4,tr:2}},{n:'Hồ Ly Bão Lửa',k:'dmg',p:2.5,el:'fire',cd:4,mp:42,st:{t:'burn',v:.15,tr:3}}], ps:'+25% với mục tiêu bỏng', pk:'burnbonus' },
  { i:'cu', n:'Cú Mèo', c:'dark', ro:'support', b:'bird', r:1, h:100, a:15, d:7, s:6, m:50, co:['#5d4037','#a1887f','#2e1d14'], sk:[
    {n:'Móng Vuốt',k:'dmg',p:1,el:'dark'},{n:'Tiếng Kêu Đêm',k:'debuff',cd:1,mp:12,st:{t:'atkdown',v:.25,tr:2}},{n:'Ánh Nhìn Trăng',k:'buff',cd:2,mp:18,st:{t:'atkup',v:.3,tr:2}},{n:'Bóng Tối Vĩnh Cửu',k:'dmg',p:2.3,el:'dark',cd:4,mp:42,st:{t:'stun',tr:1}}], ps:'+20% chính xác', pk:'critup' },
  { i:'dai', n:'Đại Bàng', c:'wind', ro:'dps', b:'bird', r:1, h:110, a:18, d:6, s:8, m:45, co:['#795548','#ffe0b2','#3e2723'], sk:[
    {n:'Mổ Sắc',k:'dmg',p:1,el:'wind'},{n:'Xé Gió',k:'dmg',p:1.5,el:'wind',cd:1,mp:12,st:{t:'bleed',v:.1,tr:2}},{n:'Sải Cánh',k:'buff',cd:2,mp:18,st:{t:'spdup',v:.35,tr:2}},{n:'Bão Trên Trời',k:'multi',p:2.2,el:'wind',cd:4,mp:42}], ps:'+15% khi máu > 50%', pk:'atkplus' },
  { i:'soi', n:'Sói', c:'ice', ro:'dps', b:'beast', r:1, h:120, a:17, d:8, s:7, m:45, co:['#607d8b','#cfd8dc','#263238'], sk:[
    {n:'Cắn Băng',k:'dmg',p:1,el:'ice',st:{t:'freeze',tr:1}},{n:'Vuốt Tuyết',k:'dmg',p:1.5,el:'ice',cd:1,mp:12},{n:'Tru Bầy',k:'buff',cd:2,mp:18,st:{t:'atkup',v:.3,tr:3}},{n:'Mùa Đông Sói',k:'dmg',p:2.4,el:'ice',cd:4,mp:42,st:{t:'freeze',tr:1}}], ps:'+10% tốc độ', pk:'spdup' },
  { i:'gau', n:'Gấu', c:'earth', ro:'tank', b:'beast', r:1, h:140, a:16, d:10, s:3, m:40, co:['#795548','#a1887f','#3e2723'], sk:[
    {n:'Tát Gấu',k:'dmg',p:1,el:'earth'},{n:'Da Dày',k:'shield',cd:1,mp:12,st:{t:'defup',v:.4,tr:3}},{n:'Gầm Vang',k:'debuff',cd:2,mp:18,st:{t:'atkdown',v:.3,tr:2}},{n:'Địa Chấn Gấu',k:'dmg',p:2.2,el:'earth',cd:4,mp:40,st:{t:'stun',tr:1}}], ps:'-15% sát thương nhận', pk:'shieldup' },
  { i:'panda', n:'Gấu Trúc', c:'nature', ro:'support', b:'beast', r:1, h:135, a:15, d:9, s:3, m:45, co:['#ffffff','#e0e0e0','#212121'], sk:[
    {n:'Vung Trúc',k:'dmg',p:1,el:'nature'},{n:'Trúc Xanh',k:'heal',p:.2,cd:1,mp:12},{n:'Tre Vững',k:'shield',cd:2,mp:18,st:{t:'defup',v:.35,tr:3}},{n:'Rừng Trúc Vĩnh Hằng',k:'heal',p:.4,cd:4,mp:42}], ps:'Hồi 5% máu mỗi lượt', pk:'regen' },
  { i:'sutu', n:'Sư Tử', c:'thunder', ro:'dps', b:'beast', r:1, h:130, a:19, d:8, s:6, m:45, co:['#f4a259','#ffd8a8','#8a4b0a'], sk:[
    {n:'Vồ Mồi',k:'dmg',p:1,el:'thunder'},{n:'Gầm Sấm',k:'dmg',p:1.5,el:'thunder',cd:1,mp:12,st:{t:'stun',tr:1}},{n:'Bờm Vua',k:'buff',cd:2,mp:18,st:{t:'atkup',v:.35,tr:3}},{n:'Sư Tử Sấm',k:'dmg',p:2.5,el:'thunder',cd:4,mp:45}], ps:'+10% chí mạng', pk:'critup' },
  { i:'ho', n:'Hổ', c:'fire', ro:'dps', b:'beast', r:1, h:125, a:20, d:7, s:7, m:45, co:['#ff7043','#ffccbc','#4e2b1f'], sk:[
    {n:'Vồ Lửa',k:'dmg',p:1,el:'fire'},{n:'Móng Vuốt Lửa',k:'dmg',p:1.5,el:'fire',cd:1,mp:12,st:{t:'burn',v:.12,tr:2}},{n:'Gầm Hổ',k:'debuff',cd:2,mp:18,st:{t:'defdown',v:.25,tr:2}},{n:'Hổ Bão Lửa',k:'multi',p:2.3,el:'fire',cd:4,mp:45}], ps:'+20% khi địch < 40% máu', pk:'execute' },
  { i:'kylan', n:'Kỳ Lân', c:'light', ro:'support', b:'beast', r:2, h:170, a:25, d:12, s:7, m:55, co:['#fff3e0','#ffe082','#8d6e63'], sk:[
    {n:'Húc Sáng',k:'dmg',p:1,el:'light'},{n:'Sừng Ánh Sáng',k:'heal',p:.25,cd:1,mp:15},{n:'Hào Quang',k:'shield',cd:2,mp:20,st:{t:'defup',v:.4,tr:3}},{n:'Phép Lành Cổ Đại',k:'heal',p:.5,cd:4,mp:50}], ps:'Hồi 8% máu mỗi lượt', pk:'regen' },
  { i:'bach', n:'Bạch Tuộc', c:'water', ro:'control', b:'bug', r:2, h:160, a:23, d:13, s:5, m:50, co:['#7b1fa2','#ce93d8','#4a148c'], sk:[
    {n:'Vòi Quất',k:'multi',p:1,el:'water'},{n:'Bám Chặt',k:'debuff',cd:1,mp:12,st:{t:'spddown',v:.4,tr:2}},{n:'Mực Đen',k:'debuff',cd:2,mp:18,st:{t:'atkdown',v:.3,tr:2}},{n:'Vực Sâu',k:'dmg',p:2.4,el:'water',cd:4,mp:45,st:{t:'stun',tr:1}}], ps:'Đánh 2 lần', pk:'doublehit' },
  { i:'bocap', n:'Bọ Cạp', c:'dark', ro:'poison', b:'bug', r:2, h:150, a:27, d:11, s:6, m:50, co:['#4e342e','#8d6e63','#1b1b1b'], sk:[
    {n:'Đốt Đuôi',k:'dmg',p:1,el:'dark',st:{t:'poison',v:.12,tr:2}},{n:'Nọc Độc',k:'dmg',p:1.4,el:'dark',cd:1,mp:12,st:{t:'poison',v:.18,tr:3}},{n:'Giáp Kitin',k:'shield',cd:2,mp:18,st:{t:'defup',v:.35,tr:2}},{n:'Sa Mạc Chết Chóc',k:'dmg',p:2.4,el:'dark',cd:4,mp:45,st:{t:'poison',v:.2,tr:3}}], ps:'Độc +30% sát thương', pk:'poisonbonus' },
  { i:'nhen', n:'Nhện', c:'dark', ro:'poison', b:'bug', r:2, h:145, a:26, d:10, s:7, m:50, co:['#212121','#616161','#000000'], sk:[
    {n:'Cắn Độc',k:'dmg',p:1,el:'dark',st:{t:'poison',v:.12,tr:2}},{n:'Tơ Trói',k:'debuff',cd:1,mp:12,st:{t:'spddown',v:.35,tr:2}},{n:'Lưới Bóng',k:'debuff',cd:2,mp:18,st:{t:'atkdown',v:.3,tr:2}},{n:'Mạng Nhện Địa Ngục',k:'dmg',p:2.4,el:'dark',cd:4,mp:45,st:{t:'poison',v:.2,tr:3}}], ps:'30% gây độc đòn thường', pk:'poisonbasic' },
  // 10 TOP
  { i:'ronglua', n:'Rồng Lửa', c:'fire', ro:'dps', b:'dragon', r:3, top:1, h:320, a:48, d:24, s:8, m:80, co:['#d32f2f','#ff8a65','#7f0000'], sk:[
    {n:'Cào Lửa',k:'dmg',p:1,el:'fire',st:{t:'burn',v:.15,tr:3}},{n:'Hỏa Cầu',k:'dmg',p:1.6,el:'fire',cd:1,mp:15,st:{t:'burn',v:.18,tr:3}},{n:'Hỏa Trụ',k:'dmg',p:1.9,el:'fire',cd:2,mp:25,st:{t:'burn',v:.22,tr:3}},{n:'Thiên Hỏa Diệt Thế',k:'dmg',p:3.2,el:'fire',cd:4,mp:60,st:{t:'burn',v:.25,tr:3}}], ps:'+40% với mục tiêu bỏng', pk:'burnbonus' },
  { i:'rongbang', n:'Rồng Băng', c:'ice', ro:'control', b:'dragon', r:3, top:1, h:310, a:46, d:26, s:7, m:80, co:['#42a5f5','#bbdefb','#0d47a1'], sk:[
    {n:'Băng Trảo',k:'dmg',p:1,el:'ice',st:{t:'freeze',tr:1}},{n:'Băng Tiễn',k:'dmg',p:1.6,el:'ice',cd:1,mp:15,st:{t:'freeze',tr:1}},{n:'Bão Tuyết',k:'dmg',p:1.9,el:'ice',cd:2,mp:25,st:{t:'spddown',v:.35,tr:3}},{n:'Tuyệt Đối Không Gian',k:'dmg',p:3.2,el:'ice',cd:4,mp:60,st:{t:'freeze',tr:2}}], ps:'20% đóng băng đối thủ', pk:'freezechance' },
  { i:'phuong', n:'Phượng Hoàng', c:'fire', ro:'support', b:'bird', r:3, top:1, h:280, a:44, d:20, s:9, m:80, co:['#ff7043','#ffab91','#bf360c'], sk:[
    {n:'Mổ Lửa',k:'dmg',p:1,el:'fire'},{n:'Lông Lửa',k:'dmg',p:1.6,el:'fire',cd:1,mp:15},{n:'Tái Sinh',k:'heal',p:.35,cd:2,mp:25},{n:'Phượng Hoàng Hỏa Vũ',k:'dmg',p:3.0,el:'fire',cd:4,mp:60,st:{t:'burn',v:.25,tr:3}}], ps:'Tái sinh 30% máu 1 lần', pk:'revive' },
  { i:'kylanas', n:'Kỳ Lân Ánh Sáng', c:'light', ro:'support', b:'beast', r:3, top:1, h:260, a:40, d:22, s:9, m:80, co:['#fff8e1','#ffe082','#8d6e63'], sk:[
    {n:'Sừng Sáng',k:'dmg',p:1,el:'light'},{n:'Phép Lành',k:'heal',p:.3,cd:1,mp:15},{n:'Khiên Thánh',k:'shield',p:.4,cd:2,mp:25,st:{t:'defup',v:.5,tr:3}},{n:'Ánh Sáng Vĩnh Cửu',k:'dmg',p:3.0,el:'light',cd:4,mp:60,st:{t:'stun',tr:1}}], ps:'Hồi 10% máu mỗi lượt', pk:'regen' },
  { i:'dabay', n:'Đại Bàng Sấm Sét', c:'thunder', ro:'dps', b:'bird', r:3, top:1, h:250, a:43, d:18, s:10, m:75, co:['#ffd54f','#fff59d','#f57f17'], sk:[
    {n:'Điện Kích',k:'dmg',p:1,el:'thunder'},{n:'Lôi Cầu',k:'dmg',p:1.6,el:'thunder',cd:1,mp:15},{n:'Sét Liên Hoàn',k:'multi',p:2.0,el:'thunder',cd:2,mp:25},{n:'Thiên Lôi Giáng Thế',k:'dmg',p:3.4,el:'thunder',cd:4,mp:60,st:{t:'stun',tr:1}}], ps:'+25% tốc độ', pk:'spdup' },
  { i:'sutuv', n:'Sư Tử Vương', c:'thunder', ro:'tank', b:'beast', r:3, top:1, h:300, a:42, d:22, s:6, m:70, co:['#ffb74d','#ffe0b2','#e65100'], sk:[
    {n:'Vồ Sấm',k:'dmg',p:1,el:'thunder'},{n:'Gầm Sét',k:'debuff',cd:1,mp:15,st:{t:'stun',tr:1}},{n:'Bờm Vua',k:'shield',p:.4,cd:2,mp:25,st:{t:'defup',v:.5,tr:3}},{n:'Sư Tử Vạn Lôi',k:'dmg',p:3.0,el:'thunder',cd:4,mp:60}], ps:'-20% sát thương nhận', pk:'shieldup' },
  { i:'honanh', n:'Hổ Nanh Kiếm', c:'ice', ro:'dps', b:'beast', r:3, top:1, h:290, a:45, d:19, s:7, m:75, co:['#b0bec5','#eceff1','#37474f'], sk:[
    {n:'Cắn Răng Kiếm',k:'dmg',p:1,el:'ice'},{n:'Nanh Băng',k:'dmg',p:1.6,el:'ice',cd:1,mp:15,st:{t:'bleed',v:.15,tr:3}},{n:'Vồ Băng',k:'dmg',p:1.9,el:'ice',cd:2,mp:25,st:{t:'freeze',tr:1}},{n:'Băng Hà Vĩnh Cửu',k:'multi',p:2.6,el:'ice',cd:4,mp:60}], ps:'+25% chí mạng', pk:'critup' },
  { i:'gautr', n:'Gấu Trúc Băng', c:'ice', ro:'tank', b:'beast', r:3, top:1, h:310, a:38, d:24, s:5, m:70, co:['#e0f7fa','#ffffff','#006064'], sk:[
    {n:'Đấm Băng',k:'dmg',p:1,el:'ice'},{n:'Trúc Băng',k:'shield',p:.4,cd:1,mp:15,st:{t:'defup',v:.4,tr:3}},{n:'Hơi Lạnh',k:'debuff',cd:2,mp:25,st:{t:'spddown',v:.4,tr:3}},{n:'Rừng Trúc Đóng Băng',k:'heal',p:.4,cd:4,mp:60}], ps:'-25% sát thương nhận', pk:'shieldup' },
  { i:'khung', n:'Khủng Long Cổ Đại', c:'earth', ro:'tank', b:'dragon', r:3, top:1, h:330, a:41, d:23, s:5, m:70, co:['#6d4c41','#a1887f','#3e2723'], sk:[
    {n:'Đuôi Quật',k:'dmg',p:1,el:'earth'},{n:'Húc Đất',k:'dmg',p:1.6,el:'earth',cd:1,mp:15,st:{t:'stun',tr:1}},{n:'Da Khủng Long',k:'shield',p:.4,cd:2,mp:25,st:{t:'defup',v:.5,tr:3}},{n:'Tuyệt Diệt Cổ Đại',k:'dmg',p:3.0,el:'earth',cd:4,mp:60}], ps:'+20% máu tối đa', pk:'hpup' },
  { i:'congvg', n:'Công Hoàng Gia', c:'light', ro:'dps', b:'bird', r:3, top:1, h:240, a:39, d:17, s:8, m:75, co:['#26c6da','#b2ebf2','#006064'], sk:[
    {n:'Mổ Ánh Sáng',k:'dmg',p:1,el:'light'},{n:'Xòe Đuôi',k:'buff',cd:1,mp:15,st:{t:'atkup',v:.4,tr:3}},{n:'Lông Công',k:'multi',p:2.0,el:'light',cd:2,mp:25},{n:'Vũ Điệu Hoàng Gia',k:'dmg',p:3.0,el:'light',cd:4,mp:60,st:{t:'stun',tr:1}}], ps:'+20% tốc độ', pk:'spdup' }
];
const PET_BY = id => PETS.find(p => p.i === id);
const PET_GACHA = PETS.filter(p => !p.top);
function petStats(inst) {
  const d = PET_BY(inst.id); if (!d) return { hp:10, atk:1, def:1, spd:1, mp:10, cls:'normal' };
  const lv = Math.max(1, inst.lv || 1), evo = inst.evo ? 1.35 : 1;
  let hpMul = 1 + (lv - 1) * .08; if (d.pk === 'hpup') hpMul *= 1.2;
  return { hp:Math.round(d.h * hpMul * evo), atk:Math.round(d.a * (1 + (lv - 1) * .08) * evo), def:Math.round(d.d * (1 + (lv - 1) * .05) * evo), spd:Math.round(d.s * (1 + (lv - 1) * .03)), mp:Math.round(d.m * (1 + (lv - 1) * .05)), cls:d.c };
}

/* ============ BATTLE ENGINE (fix shield + passive thật) ============ */
const EL_ADV = { fire:'nature', nature:'earth', earth:'thunder', thunder:'water', water:'fire', light:'dark', dark:'light' };
const EL_MUL = (a, b) => (EL_ADV[a] === b ? 1.3 : EL_ADV[b] === a ? 0.8 : 1);
function createBattle(myInst, enInst) {
  const myDef = PET_BY(myInst.id), enDef = PET_BY(enInst.id);
  const myS = petStats(myInst), enS = petStats(enInst);
  return {
    my:{ def:myDef, inst:myInst, st:myS, hp:myS.hp, max:myS.hp, mp:myS.mp, maxMp:myS.mp, cd:[0,0,0,0], sts:[], shield:0, revived:false },
    en:{ def:enDef, inst:enInst, st:enS, hp:enS.hp, max:enS.hp, mp:enS.mp, maxMp:enS.mp, cd:[0,0,0,0], sts:[], shield:0, revived:false },
    turn: myS.spd >= enS.spd ? 'my' : 'en', round:1, log:[], over:false, winner:null
  };
}
function hasSt(side, t) { return side.sts.find(s => s.t === t); }
function applySt(side, st) {
  if (!st) return;
  if (st.t === 'shield') { side.shield += Math.round(side.max * (st.v || .25)); return; }
  const ex = side.sts.find(s => s.t === st.t);
  if (ex) ex.tr = Math.max(ex.tr, st.tr || 2); else side.sts.push({ ...st, tr:st.tr || 2 });
}
function statusTick(side, log) {
  let dmg = 0, healed = 0;
  side.sts = side.sts.filter(st => {
    if (st.t === 'burn' || st.t === 'poison' || st.t === 'bleed') {
      let d = Math.max(1, Math.round(side.max * st.v));
      if (st.t === 'poison' && side.def.pk === 'poisonbonus') d = Math.round(d * 1.3);
      dmg += d; log.push(`${st.t === 'burn' ? '🔥' : st.t === 'poison' ? '☠️' : '🩸'} ${side.def.n} chịu ${d} sát thương ${st.t}`);
    }
    if (st.t === 'regen') { healed += Math.max(1, Math.round(side.max * st.v)); }
    st.tr--; return st.tr > 0;
  });
  if (dmg) {
    const absorb = Math.min(side.shield, dmg);
    side.shield -= absorb;
    side.hp = Math.max(0, side.hp - (dmg - absorb));
  }
  if (healed) { side.hp = Math.min(side.max, side.hp + healed); log.push(`💚 ${side.def.n} hồi ${healed} HP`); }
}
function computeDmg(att, def, skill) {
  const raw = att.st.atk * (skill.p || 1);
  let mul = EL_MUL(att.st.cls, def.st.cls);
  if (att.def.pk === 'atkplus' && att.hp > att.max * .5) mul *= 1.15;
  if (att.def.pk === 'execute' && def.hp < def.max * .4) mul *= 1.2;
  if (att.def.pk === 'burnbonus' && hasSt(def, 'burn')) mul *= 1.25;
  if (att.def.pk === 'shieldup') mul *= .9;
  const atkUp = hasSt(att, 'atkup'), atkDn = hasSt(att, 'atkdown'), defUp = hasSt(def, 'defup'), defDn = hasSt(def, 'defdown');
  if (atkUp) mul *= (1 + atkUp.v); if (atkDn) mul *= (1 - atkDn.v);
  if (defUp) mul *= (1 - defUp.v * .5); if (defDn) mul *= (1 + defDn.v);
  let d = raw * mul - def.st.def * .45;
  let critChance = .15 + (att.def.pk === 'critup' ? .1 : 0);
  const crit = Math.random() < critChance; if (crit) d *= 1.6;
  const dodgeChance = Math.min(.35, def.st.spd / 400) + (def.def.pk === 'dodgeup' ? .08 : 0);
  const dodged = Math.random() < dodgeChance;
  if (dodged) d = 0;
  return { d:Math.max(0, Math.round(d)), crit, dodged };
}
function useSkill(b, side, foe, idx) {
  const S = b[side], F = b[foe], skill = S.def.sk[idx];
  if (S.cd[idx] > 0) return false;
  if (skill.mp && S.mp < skill.mp) return false;
  if (skill.mp) S.mp -= skill.mp;
  S.cd[idx] = skill.cd || 0;
  const preLog = []; let dmgToFoe = 0;
  if (skill.k === 'dmg' || skill.k === 'multi') {
    const hits = skill.k === 'multi' ? 2 : (S.def.pk === 'doublehit' && idx === 0 ? 2 : 1);
    for (let i = 0; i < hits; i++) {
      const r = computeDmg(S, F, skill);
      if (r.dodged) preLog.push(`💨 ${F.def.n} né ${skill.n}!`);
      else {
        const absorb = Math.min(F.shield, r.d);
        F.shield -= absorb;
        F.hp = Math.max(0, F.hp - (r.d - absorb));
        dmgToFoe += (r.d - absorb);
        preLog.push(`${r.crit ? '💥 CHÍ MẠNG' : '⚔️'} ${S.def.n} dùng ${skill.n} → ${r.d - absorb} sát thương${absorb ? ' (khiên chặn ' + absorb + ')' : ''}`);
      }
    }
    if (skill.st) applySt(F, skill.st);
    if (S.def.pk === 'poisonbasic' && idx === 0) applySt(F, { t:'poison', v:.1, tr:2 });
    if (S.def.pk === 'freezechance' && Math.random() < .2) applySt(F, { t:'freeze', tr:1 });
  } else if (skill.k === 'heal') {
    const h = Math.round(S.max * (skill.p || .2)); S.hp = Math.min(S.max, S.hp + h);
    preLog.push(`💚 ${S.def.n} dùng ${skill.n} → hồi ${h} HP`);
  } else if (skill.k === 'shield') {
    const sh = Math.round(S.max * (skill.p || .25)); S.shield += sh;
    preLog.push(`🛡️ ${S.def.n} dùng ${skill.n} → khiên ${sh}`);
    if (skill.st) applySt(S, skill.st);
  } else if (skill.k === 'buff') { applySt(S, skill.st); preLog.push(`✨ ${S.def.n} dùng ${skill.n}`); }
  else if (skill.k === 'debuff') { applySt(F, skill.st); preLog.push(`🌀 ${S.def.n} dùng ${skill.n} lên ${F.def.n}`); }
  if (S.def.pk === 'burnbonus' && hasSt(F, 'burn') && dmgToFoe > 0) {
    const bonus = Math.round(dmgToFoe * .15); F.hp = Math.max(0, F.hp - bonus); preLog.push(`🔥 Nội tại bỏng cộng thêm ${bonus}`);
  }
  if (S.def.pk === 'revive' && S.hp <= 0 && !S.revived) { S.revived = true; S.hp = Math.round(S.max * .3); preLog.push(`🔥 ${S.def.n} TÁI SINH!`); }
  b.log.push(...preLog);
  return true;
}
function botChoose(b, difficulty) {
  const en = b.en, my = b.my;
  if (difficulty === 'easy') return Math.random() < .7 ? 0 : 1;
  if (difficulty === 'normal') {
    if (en.hp < en.max * .35 && en.def.sk[2].k === 'heal' && en.cd[2] <= 0) return 2;
    return (en.mp >= (en.def.sk[1].mp || 0) && Math.random() < .5) ? 1 : 0;
  }
  if (difficulty === 'hard') {
    if (en.hp < en.max * .4 && en.def.sk[2].k === 'heal' && en.cd[2] <= 0 && en.mp >= (en.def.sk[2].mp || 0)) return 2;
    if (en.mp >= (en.def.sk[3].mp || 0) && en.cd[3] <= 0 && (hasSt(my, 'freeze') || hasSt(my, 'stun') || my.hp < my.max * .6)) return 3;
    if (en.mp >= (en.def.sk[2].mp || 0) && en.cd[2] <= 0 && en.def.sk[2].k === 'shield') return 2;
    if (en.mp >= (en.def.sk[1].mp || 0) && en.cd[1] <= 0) return 1;
    return 0;
  }
  // demon
  if (en.hp < en.max * .45 && en.def.sk[2].k === 'heal' && en.cd[2] <= 0 && en.mp >= (en.def.sk[2].mp || 0)) return 2;
  if (en.mp >= (en.def.sk[3].mp || 0) && en.cd[3] <= 0) return 3;
  if (en.mp >= (en.def.sk[2].mp || 0) && en.cd[2] <= 0) return 2;
  if (en.mp >= (en.def.sk[1].mp || 0) && en.cd[1] <= 0) return 1;
  return 0;
}
function battleAction(b, idx) {
  if (b.over) return;
  const actor = b.turn === 'my' ? 'my' : 'en', foe = actor === 'my' ? 'en' : 'my';
  b[actor].mp = Math.min(b[actor].maxMp, b[actor].mp + 8);
  // passive regen
  if (b[actor].def.pk === 'regen') {
    const h = Math.round(b[actor].max * (b[actor].def.i === 'kylanas' ? .1 : b[actor].def.i === 'panda' ? .05 : .05));
    b[actor].hp = Math.min(b[actor].max, b[actor].hp + h);
  }
  const stunned = hasSt(b[actor], 'stun') || hasSt(b[actor], 'freeze');
  if (stunned) b.log.push(`❄️ ${b[actor].def.n} bị khống chế, mất lượt!`);
  else {
    const ok = useSkill(b, actor, foe, idx);
    if (!ok) {
      b.log.push(`⚔️ ${b[actor].def.n} đánh thường`);
      const r = computeDmg(b[actor], b[foe], { p:1 });
      if (r.dodged) b.log.push(`💨 ${b[foe].def.n} né!`);
      else {
        const absorb = Math.min(b[foe].shield, r.d); b[foe].shield -= absorb;
        b[foe].hp = Math.max(0, b[foe].hp - (r.d - absorb));
        b.log.push(`${r.crit ? '💥' : '⚔️'} → ${r.d - absorb}`);
      }
    }
  }
  ['my', 'en'].forEach(s => { for (let i = 0; i < 4; i++) if (b[s].cd[i] > 0) b[s].cd[i]--; });
  statusTick(b[foe], b.log); statusTick(b[actor], b.log);
  if (b[foe].hp <= 0) { b.over = true; b.winner = actor; b.log.push(`🏆 ${b[actor].def.n} THẮNG!`); return; }
  if (b[actor].hp <= 0) { b.over = true; b.winner = foe; b.log.push(`🏆 ${b[foe].def.n} THẮNG!`); return; }
  b.turn = foe; b.round++;
  if (b.turn === 'en' && !b.over) {
    setTimeout(() => {
      if (b.over) return;
      b.en.mp = Math.min(b.en.maxMp, b.en.mp + 8);
      if (b.en.def.pk === 'regen') { b.en.hp = Math.min(b.en.max, b.en.hp + Math.round(b.en.max * .05)); }
      const idx2 = botChoose(b, b.difficulty || 'normal');
      const st2 = hasSt(b.en, 'stun') || hasSt(b.en, 'freeze');
      if (st2) b.log.push(`❄️ ${b.en.def.n} bị khống chế`);
      else {
        const ok = useSkill(b, 'en', 'my', idx2);
        if (!ok) {
          const r = computeDmg(b.en, b.my, { p:1 });
          if (!r.dodged) { const ab = Math.min(b.my.shield, r.d); b.my.shield -= ab; b.my.hp = Math.max(0, b.my.hp - (r.d - ab)); b.log.push(`⚔️ Đối thủ đánh → ${r.d - ab}`); }
        }
      }
      ['my', 'en'].forEach(s => { for (let i = 0; i < 4; i++) if (b[s].cd[i] > 0) b[s].cd[i]--; });
      statusTick(b.my, b.log); statusTick(b.en, b.log);
      if (b.my.hp <= 0) { b.over = true; b.winner = 'en'; b.log.push(`💀 ${b.my.def.n} thua`); }
      else if (b.en.hp <= 0) { b.over = true; b.winner = 'my'; b.log.push(`🏆 ${b.my.def.n} THẮNG!`); }
      else { b.turn = 'my'; b.round++; }
      if (b.onUpdate) b.onUpdate();
    }, 500);
  }
  if (b.onUpdate) b.onUpdate();
}

/* ============ STATE ============ */
let me = null, G = null, unsubMe = null, unsubFriends = {}, friendsDocs = {}, lastLv = 0;
let unsubReq = null, unsubAcc = null, unsubInbox = null, unsubChat = null;
let modalUnsubs = [], reqDocs = [], wxCls = '', wxKey = '';
let petPos = { x:40, y:60 }, petDir = 1, petMove = null, petBubTimer = null;
let activeBattle = null, activeRoom = null, unsubRoom = null;

const DEF = () => ({
  username:'', c:50, xp:0, n:6, sel:'ca', seeds:{ ca:5 }, pl:NEWPL(6),
  harv:0, mus:1, musVol:.4, sfxVol:.6, friends:[], tut:0, inv:{}, fert:0, mis:null, ach:{},
  lastDay:'', items:{ can:0, heartlock:0 }, totals:{ harv:0, earn:0, plant:0, sold:0, water:0 }, redeemed:[],
  pets:[], petActive:null, pvp:{ rp:0, stars:0, wins:0, losses:0 }, sprinklers:[], perms:{}, pvpHistory:[],
  ownedSkins:['default'], petSkins:{}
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
  g.musVol = Number.isFinite(+g.musVol) ? g.musVol : .4;
  g.sfxVol = Number.isFinite(+g.sfxVol) ? g.sfxVol : .6;
  g.friends = Array.isArray(g.friends) ? [...new Set(g.friends.filter(x => typeof x === 'string'))] : [];
  g.ach = (g.ach && typeof g.ach === 'object') ? { ...g.ach } : {};
  g.items = (g.items && typeof g.items === 'object') ? { can:0, heartlock:0, ...g.items } : { can:0, heartlock:0 };
  if (typeof g.items.heartlock !== 'number') g.items.heartlock = 0;
  g.totals = { harv:0, earn:0, plant:0, sold:0, water:0, ...(g.totals || {}) };
  g.redeemed = Array.isArray(g.redeemed) ? [...new Set(g.redeemed.map(x => String(x).toUpperCase()))] : [];
  g.pets = Array.isArray(g.pets) ? g.pets.filter(p => p && PET_BY(p.id)).slice(0, 60).map(p => ({ uid:p.uid || ('p' + Math.random().toString(36).slice(2, 8)), id:p.id, lv:Math.max(1, +p.lv || 1), xp:Math.max(0, +p.xp || 0), mode:['roam','follow','sit'].includes(p.mode) ? p.mode : 'roam', evo:p.evo ? 1 : 0 })) : [];
  if (!g.pets.length) g.petActive = null;
  if (g.petActive && !g.pets.find(p => p.uid === g.petActive)) g.petActive = g.pets.length ? g.pets[0].uid : null;
  g.pvp = { rp:0, stars:0, wins:0, losses:0, ...(g.pvp || {}) };
  if (typeof g.pvp.stars !== 'number') g.pvp.stars = Math.max(0, Math.floor((g.pvp.rp || 0) / 5));
  g.sprinklers = Array.isArray(g.sprinklers) ? g.sprinklers.filter(s => s && s.end > Date.now()) : [];
  g.perms = (g.perms && typeof g.perms === 'object') ? { ...g.perms } : {};
  g.pvpHistory = Array.isArray(g.pvpHistory) ? g.pvpHistory.slice(-20) : [];
  g.ownedSkins = Array.isArray(g.ownedSkins) ? [...new Set(['default', ...g.ownedSkins])] : ['default'];
  g.petSkins = (g.petSkins && typeof g.petSkins === 'object') ? { ...g.petSkins } : {};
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
    const patch = { c:G.c, xp:G.xp, n:G.n, sel:G.sel, seeds:G.seeds, pl:G.pl, harv:G.harv, mus:G.mus, musVol:G.musVol, sfxVol:G.sfxVol, inv:G.inv, fert:G.fert, mis:G.mis, ach:G.ach, lastDay:G.lastDay, items:G.items, totals:G.totals, redeemed:G.redeemed, pets:G.pets, petActive:G.petActive, sprinklers:G.sprinklers, ownedSkins:G.ownedSkins, petSkins:G.petSkins, lastActive:serverTimestamp() };
    updateDoc(doc(db, 'users', me.uid), patch).catch(() => {});
  }, 900);
}
function addCoins(n) { if (!G) return; G.c += n; if (!G.totals) G.totals = {}; G.totals.earn = (G.totals.earn || 0) + n; }

/* ============ SKY & WEATHER ============ */
function updateSky() {
  const orb = $('#orb'), sky = $('#sky'), wtt = $('#wtt'); if (!sky) return;
  const hh = new Date().getHours(); let bg, o, ic;
  if (hh >= 5 && hh < 8) { bg = 'linear-gradient(#f4a460,#ffd5b0)'; o = '🌅'; ic = 'Bình minh'; }
  else if (hh >= 8 && hh < 17) { bg = 'linear-gradient(#7ec8e3,#c4ecff)'; o = '☀️'; ic = 'Nắng'; }
  else if (hh >= 17 && hh < 19) { bg = 'linear-gradient(#e8a060,#ffd0a0)'; o = '🌇'; ic = 'Hoàng hôn'; }
  else { bg = 'linear-gradient(#1a2340,#2a3a5c)'; o = '🌙'; ic = 'Đêm'; }
  sky.style.background = bg; if (orb) orb.textContent = o; if (wtt) wtt.textContent = ic;
  const dp = hh >= 6 && hh < 18 ? (hh - 6) / 12 : ((hh + 6) % 24) / 12;
  if (orb) { orb.style.left = (8 + dp * 78) + '%'; orb.style.top = (8 + Math.sin(dp * Math.PI) * 18) + '%'; }
}
function setFx(cls) {
  const fx = $('#wxfx'); if (!fx) return; fx.innerHTML = ''; if (!cls) return;
  const id = cls.replace('wx-', ''); const n = (id === 'wet' || id === 'snow' || id === 'storm') ? 20 : 12;
  for (let i = 0; i < n; i++) {
    const s = document.createElement('span'); s.className = 'p'; s.style.left = (Math.random() * 100) + '%';
    if (id === 'wind') s.style.top = (5 + Math.random() * 80) + '%';
    else if (id === 'heat' || id === 'blood') { s.style.top = 'auto'; s.style.bottom = (Math.random() * 60) + '%'; }
    else if (id === 'rainbow' || id === 'aurora') s.style.top = (Math.random() * 90) + '%';
    else s.style.top = (-10 + Math.random() * 30) + '%';
    s.style.animationDuration = rnd(.5, 3).toFixed(2) + 's'; s.style.animationDelay = (-Math.random() * 2).toFixed(2) + 's';
    fx.appendChild(s);
  }
}
function applyWeatherUI(ev) {
  const sc = $('#scene'); if (!sc) return; WEATHER.forEach(w => sc.classList.remove('wx-' + w.id));
  const cls = ev ? 'wx-' + ev.w.id : ''; if (cls) sc.classList.add(cls);
  if (cls !== wxCls) { wxCls = cls; setFx(cls); }
  const info = $('#wxinfo'); if (info) info.hidden = !ev;
}
function updateWxInfo(ev) {
  const info = $('#wxinfo'); if (!info) return; if (!ev) { info.hidden = true; return; }
  info.hidden = false; info.textContent = `${ev.w.ic} ${ev.w.n} ×${ev.w.mul} · ${Math.max(0, Math.ceil((ev.endAt - Date.now()) / 1000))}s`;
}
function tickWeather(force) {
  if (!G) return; const ev = currentWeather(); const key = ev ? ev.w.id + ':' + ev.slot : '';
  if (key !== wxKey || force) { wxKey = key; applyWeatherUI(ev); if (ev && !force) { sfx('open'); toast(`${ev.w.ic} ${ev.w.n} xuất hiện! ×${ev.w.mul}`); } }
  updateWxInfo(ev); let dirty = false;
  if (ev && ev.w.id === 'wet') { let cnt = 0; G.pl.forEach(p => { if (p && left(p) > 0 && !p.w) { p.w = 1; cnt++; } }); if (cnt) { prog('water', cnt); dirty = true; } }
  const hitList = [];
  G.pl.forEach((p, i) => { if (p && left(p) > 0) { const b = p.ec; if (processPlant(p, i, true)) hitList.push(i); if (p.ec !== b) dirty = true; } });
  if (hitList.length) { sfx('levelup'); toast(`✨ ${hitList.length} cây nhận hiệu ứng!`); dirty = true; }
  if (dirty) { queueSave(); draw(); hitList.forEach(i => fxPlot(i)); }
}
function openWxGuide() {
  if (!G) return; sfx('open');
  const rows = WEATHER.map(w => `<div class="it"><div class="ico" style="font-size:20px">${w.ic}</div><div class="inf"><b>${w.n} <span class="tag g">×${w.mul}</span></b><small>${Math.round(w.ch * 1000) / 10}%/cây · ${w.dur}s · ${w.d}</small></div></div>`).join('');
  openM(`<button class="cl" data-x>✕</button><h3>🌦️ Thời tiết</h3><p style="font-size:12px;opacity:.85">Mỗi 2 phút đổi 1 hiện tượng (chung toàn server). Cây đang trồng có thể nhận tối đa 3 hiệu ứng. Cây hiếm tỉ lệ ×0.6.</p>${rows}`);
}

/* ============ PLANT & QUESTS ============ */
function processPlant(p, i, silent) {
  if (!p) return false; const c = by(p.k); if (!c) return false;
  const ge = p.t + dur(p), s0 = p.ec != null ? p.ec : Math.floor(p.t / WSLOT), sEnd = Math.floor(Math.min(Date.now(), ge) / WSLOT);
  if (s0 > sEnd) return false; if (!Array.isArray(p.m)) p.m = [];
  let hit = false;
  for (let s = s0; s <= sEnd; s++) { const ev = weatherOfSlot(s); if (ev.endAt <= p.t || ev.startAt >= ge) continue; const ch = ev.w.ch * (c.r ? .6 : 1); if (p.m.length < 3 && !p.m.includes(ev.w.id) && Math.random() < ch) { p.m.push(ev.w.id); hit = true; if (!silent) { sfx('levelup'); toast(`✨ ${c.n} nhận ${ev.w.ic} ${ev.w.n} ×${ev.w.mul}!`); } } }
  p.ec = sEnd + 1; return hit;
}
function fxPlot(i) { const g = $('#grid'); if (!g) return; const d = g.children[i]; if (!d) return; d.classList.add('hit'); pixelParticle(d, '#ffd54a'); setTimeout(() => d.classList.remove('hit'), 700); }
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

let confirmTimer = null, confirmBtn = null;
function askConfirm(btn, fn) {
  if (confirmBtn === btn && btn.dataset.cf === '1') { clearTimeout(confirmTimer); confirmBtn = null; btn.dataset.cf = ''; btn.textContent = btn.dataset.orig || btn.textContent; fn(); return; }
  if (confirmBtn) { confirmBtn.dataset.cf = ''; confirmBtn.textContent = confirmBtn.dataset.orig || confirmBtn.textContent; }
  confirmBtn = btn; btn.dataset.cf = '1'; btn.dataset.orig = btn.textContent; btn.textContent = '✓ ?';
  confirmTimer = setTimeout(() => { if (btn.dataset.cf === '1') { btn.dataset.cf = ''; btn.textContent = btn.dataset.orig; } }, 2500);
}
function hideLockBadges() { document.querySelectorAll('.lock-badge').forEach(el => el.classList.remove('on')); }
function showLockBadges() { document.querySelectorAll('.lock-badge').forEach(el => el.classList.add('on')); }
function closeM() {
  modalUnsubs.forEach(u => u && u()); modalUnsubs = [];
  const m = $('#m'); if (m) m.hidden = true;
  if (activeBattle && !activeBattle.over) { activeBattle.over = true; activeBattle = null; }
  if (activeRoom && unsubRoom) { unsubRoom(); unsubRoom = null; activeRoom = null; }
  hideLockBadges(); sfx('close');
}
function openM(html, unsub) {
  modalUnsubs.forEach(u => u && u()); modalUnsubs = unsub ? [unsub] : [];
  const m = $('#m'); if (!m) return; m.innerHTML = '<div class="box">' + html + '</div>'; m.hidden = false;
}
const _mEl = $('#m'); if (_mEl) _mEl.addEventListener('click', e => { if (e.target.id === 'm' || e.target.dataset.x !== undefined) closeM(); });

/* ============ FAST HARVEST & LOCK ============ */
function hasFastHarvest() { return !!(G && G.perms && G.perms.fastHarvest === true); }
function hasHeartLockItem() { return !!(G && G.items && G.items.heartlock > 0); }
function toggleLockPlant(i) {
  if (!G) return; const p = G.pl[i]; if (!p) return;
  if (p.locked) { p.locked = 0; sfx('unlock'); queueSave(); draw(); toast('🔓 Đã mở khóa cây'); }
  else {
    if (!hasHeartLockItem()) { sfx('err'); return toast('Cần mua Khóa Trái Tim trong Cửa hàng'); }
    G.items.heartlock--; p.locked = 1; sfx('lock'); queueSave(); draw(); toast('🔒 Đã khóa (còn ' + G.items.heartlock + ')');
  }
}
function fastHarvestAll() {
  if (!G) return;
  if (!hasFastHarvest()) { sfx('err'); return toast('Bạn không có quyền nhặt nhanh'); }
  let totalXp = 0, count = 0;
  G.pl.forEach((p, i) => {
    if (!p || p.locked || left(p) > 0) return;
    const c = by(p.k); if (!c) { G.pl[i] = null; return; }
    processPlant(p, i, true);
    const muts = p.m || [], key = c.id + (muts.length ? '|' + muts.join('+') : '');
    G.inv[key] = (G.inv[key] || 0) + c.q;
    totalXp += Math.round(c.x * (muts.length ? 1.5 : 1)); count++; G.pl[i] = null;
  });
  if (!count) { sfx('err'); return toast('Không có cây chín nào'); }
  G.xp += totalXp; G.harv = (G.harv || 0) + count;
  sfx('harvest'); sfx('levelup'); toast('🧺 Nhặt nhanh ' + count + ' cây · +' + totalXp + ' XP');
  prog('harvest', count); queueSave(); draw();
  const grid = $('#grid'); if (grid) grid.querySelectorAll('.plot').forEach(d => pixelParticle(d, '#8aff7a'));
}
function openPlantMenu(i) {
  if (!G) return; const p = G.pl[i]; if (!p) return;
  const c = by(p.k); if (!c) return;
  const ready = left(p) <= 0, muts = p.m || [], mul = WMUL(muts), locked = !!p.locked, hasFast = hasFastHarvest();
  showLockBadges(); sfx('open');
  openM(`<button class="cl" data-x>✕</button>
    <div class="tc"><div style="display:inline-block;margin-bottom:6px">${tagCanvas(makeCropCanvas(c, 1, 64), 64)}</div>
      <h3>${c.n}${muts.length ? ' ' + WLBL(muts) + ' ×' + mul : ''}</h3>
      <p style="font-size:12px;opacity:.85">${ready ? '✨ Đã chín' : '⏳ Còn ' + fmt(left(p))}</p>
      ${locked ? '<p style="font-size:12px;color:#ffd54a;font-weight:800">🔒 Đang khóa</p>' : ''}
    </div>
    <div class="row" style="margin-top:8px;flex-wrap:wrap">
      ${ready && !locked ? `<button class="btn" id="pmHarvest" style="flex:1 1 100%">🧺 Thu hoạch</button>` : ''}
      ${hasFast && ready && !locked ? `<button class="btn" id="pmFast" style="flex:1 1 100%;background:linear-gradient(135deg,#ffd54a,#e65100);color:#fff">⚡ Nhặt tất cả</button>` : ''}
      <button class="btn g" id="pmLock" style="flex:1 1 48%">${locked ? '🔓 Mở khóa' : '🔒 Khóa cây'}</button>
      <button class="btn g" id="pmInfo" style="flex:1 1 48%">ℹ️ Thông tin</button>
    </div>
    <button class="btn g" id="pmClose" style="width:100%;margin-top:6px">✕ Đóng</button>`);
  on('#pmHarvest', 'onclick', () => { closeM(); tap(i); });
  on('#pmFast', 'onclick', () => { closeM(); fastHarvestAll(); });
  on('#pmLock', 'onclick', () => { toggleLockPlant(i); closeM(); });
  on('#pmInfo', 'onclick', () => {
    openM(`<button class="cl" data-x>✕</button><h3>ℹ️ ${c.n}</h3><p style="font-size:13px">${c.d}</p>
      <div class="it"><div class="inf"><b>Giá mua</b><small>${c.p} xu</small></div></div>
      <div class="it"><div class="inf"><b>Bán</b><small>${c.sv} xu/quả · ${c.q} quả</small></div></div>
      <div class="it"><div class="inf"><b>Thời gian</b><small>${fmt(c.s * 1000)}</small></div></div>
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
function tap(i) {
  if (!G) return; if (!Array.isArray(G.pl)) G.pl = NEWPL(G.n || 6);
  const p = G.pl[i];
  if (p && p.locked) return toast('🔒 Cây đã khóa — giữ 2 giây để mở khóa');
  if (p === null || p === undefined) {
    const c = by(G.sel); if (!c) return;
    if (lvl(G.xp) < c.l) { sfx('err'); return toast('Cần Level ' + c.l); }
    if (!(G.seeds[c.id] > 0)) { sfx('err'); return toast('Hết hạt ' + c.n); }
    G.seeds[c.id]--; G.pl[i] = { k:c.id, t:Date.now(), w:0, m:[], boost:0, locked:0 };
    processPlant(G.pl[i], i, false); sfx('plant'); prog('plant', 1); moveChar(i);
  } else if (left(p) <= 0) {
    const c = by(p.k); if (!c) { G.pl[i] = null; return draw(); }
    processPlant(p, i, true); const muts = p.m || [], mul = WMUL(muts), key = c.id + (muts.length ? '|' + muts.join('+') : '');
    G.inv[key] = (G.inv[key] || 0) + c.q;
    const xp = Math.round(c.x * (muts.length ? 1.5 : 1)); G.xp += xp; G.harv = (G.harv || 0) + 1; G.pl[i] = null; sfx('harvest');
    toast(muts.length ? `✨ Thu hoạch ${c.n} ${WLBL(muts)} ×${mul} · +${xp} XP` : `+${c.q} ${c.n} · +${xp} XP`);
    prog('harvest', 1); moveChar(i);
  } else if (!p.w) { p.w = 1; sfx('water'); toast('Đã tưới nước'); prog('water', 1); moveChar(i); }
  else if (G.fert > 0) { G.fert--; p.t -= Math.max(2000, left(p) * .35); sfx('buy'); toast('Đã bón phân'); moveChar(i); }
  else toast('Còn ' + fmt(left(p)));
  queueSave(); draw();
}
function moveChar(i) {
  const grid = $('#grid'), ch = $('#char'); const plot = grid && grid.children[i]; if (!plot || !ch) return;
  const pr = plot.getBoundingClientRect(), gr = grid.parentElement.getBoundingClientRect();
  ch.style.left = (pr.left - gr.left + pr.width / 2 - 20) + 'px';
}

/* ============ DRAW ============ */
let decorInit = false;
function initDecor() {
  if (decorInit) return; decorInit = true;
  const ch = $('#char'); if (ch) ch.innerHTML = tagCanvas(makePlayerCanvas(40), 40);
  ['shop','wh','mis','fr'].forEach(k => { const el = document.querySelector(`[data-bld="${k}"]`); if (el) el.innerHTML = tagCanvas(makeBldCanvas(k, 34), 34); });
  const t = $('#tree1'); if (t) t.innerHTML = tagCanvas(makeBldCanvas('tree', 44), 44);
  const f = $('#flower1'); if (f) f.innerHTML = tagCanvas(makeBldCanvas('flower', 32), 32);
  const b = $('#bush1'); if (b) b.innerHTML = tagCanvas(makeBldCanvas('bush', 36), 36);
}
function draw() {
  if (!G) return; if (!Array.isArray(G.pl)) G.pl = NEWPL(G.n || 6); while (G.pl.length < G.n) G.pl.push(null);
  initDecor(); ensureMis();
  const L = lvl(G.xp), a = 40 * (L - 1) * (L - 1), b = 40 * L * L;
  const elC = $('#c'), elLv = $('#lv'), elXp = $('#xp'), elFc = $('#fc'), elIc = $('#ic'), elBuy = $('#buy'), elWho = $('#who');
  if (elC) elC.textContent = G.c.toLocaleString('vi-VN'); if (elLv) elLv.textContent = L;
  if (elXp) elXp.style.width = Math.min(100, Math.max(0, (G.xp - a) / (b - a) * 100)) + '%';
  if (elFc) elFc.textContent = G.fert; if (elIc) elIc.textContent = Object.values(G.inv || {}).reduce((s, v) => s + v, 0);
  if (elWho) elWho.textContent = G.username || 'Nông dân';
  // Stars
  const stTxt = $('#starTxt'), rkTxt = $('#rankTxt'), starCv = $('#starCv');
  if (stTxt) stTxt.textContent = G.pvp.stars;
  const rk = rankOfStars(G.pvp.stars); if (rkTxt) rkTxt.textContent = rk.name;
  if (starCv && !starCv.dataset.done) { const c2 = makeStarCanvas(true, 14); const x = starCv.getContext('2d'); x.clearRect(0, 0, 14, 14); x.drawImage(c2, 0, 0, 14, 14); starCv.dataset.done = '1'; }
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
          const lockBadge = p.locked ? `<span class="lock-badge"><canvas width="14" height="14" data-lockcv="1"></canvas></span>` : '';
          d.innerHTML = badge + lockBadge + tagCanvas(makeCropCanvas(c, fr, 56), 56) + `<i><b style="width:${fr * 100}%"></b></i><small>${r <= 0 ? (p.locked ? '🔒 Khóa' : 'Thu hoạch' + (muts.length ? ' ×' + mul : '!')) : fmt(r)}</small>`;
          if (r <= 0) d.classList.add('rdy'); if (muts.length) d.classList.add('mut'); if (p.locked) d.classList.add('locked');
          if ((G.sprinklers || []).some(s => s.plots.includes(i) && s.end > Date.now())) { d.classList.add('sprinkled'); d.insertAdjacentHTML('afterbegin', '<span class="spr">💦</span>'); }
        }
      }
      bindPlotEvents(d, i); g.append(d);
    });
    // fill lock badge canvases
    const lc = makeHeartLockCanvas(14);
    document.querySelectorAll('[data-lockcv="1"]').forEach(cv => { const ctx = cv.getContext('2d'); ctx.drawImage(lc, 0, 0, 14, 14); });
  }
  const s = $('#seeds');
  if (s) {
    s.replaceChildren();
    CR.forEach(c => {
      const lock = L < c.l; const e = document.createElement('button');
      e.className = 'seed' + (G.sel === c.id ? ' on' : '') + (lock ? ' lk' : '');
      e.innerHTML = `<div class="pk" style="--c:${c.c}">${tagCanvas(makeCropCanvas(c, 1, 32), 32)}</div><small>${lock ? '🔒 Lv' + c.l : '×' + (G.seeds[c.id] || 0)}</small>`;
      e.onclick = () => { G.sel = c.id; sfx('click'); queueSave(); draw(); }; s.append(e);
    });
  }
  const cost = 300 * Math.pow(2, G.n - 6);
  if (elBuy) elBuy.textContent = G.n >= 12 ? 'Đã mở hết ô đất' : '＋ Ô đất · ' + cost + ' xu';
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

/* ============ PETS UI & LOGIC ============ */
function addPet(id, silent) {
  if (!G) return null; const d = PET_BY(id); if (!d) return null;
  if (G.pets.length >= 60) { toast('Tối đa 60 thú cưng'); return null; }
  const inst = { uid:'p' + Math.random().toString(36).slice(2, 8), id, lv:1, xp:0, mode:'roam', evo:0 };
  G.pets.push(inst); if (!G.petActive) G.petActive = inst.uid;
  if (!silent) { toast(`🐾 Nhận ${d.n}!`); sfx('levelup'); petCry(d.c); }
  queueSave(); draw(); return inst;
}
function petXpNeed(p) { const d = PET_BY(p.id); return Math.round(50 * p.lv * (1 + (d.r || 0) * .5)); }
function feedPet(uid, cropId) {
  const p = G.pets.find(x => x.uid === uid); const c = by(cropId); if (!p || !c) return;
  const key = Object.keys(G.inv || {}).find(k => k.split('|')[0] === cropId);
  if (!key || !(G.inv[key] > 0)) return toast('Không còn ' + c.n);
  G.inv[key]--; if (G.inv[key] <= 0) delete G.inv[key];
  p.xp += c.petXp; let up = false;
  while (p.xp >= petXpNeed(p)) { p.xp -= petXpNeed(p); p.lv++; up = true; }
  sfx('coin'); if (up) { toast(`⬆️ ${PET_BY(p.id).n} lên Lv ${p.lv}!`); sfx('levelup'); petCry(PET_BY(p.id).c); }
  else toast(`🍽️ ${PET_BY(p.id).n} ăn ${c.n} (+${c.petXp} XP)`);
  queueSave(); draw(); openPetModal(uid);
}
function petBub(text) {
  const el = $('#petmap .pet'); if (!el) return; const b = el.querySelector('.bub'); if (!b) return;
  b.textContent = text; b.classList.add('on'); clearTimeout(petBubTimer); petBubTimer = setTimeout(() => b.classList.remove('on'), 2000);
}
function currentSkinOf(petDefId) { return (G && G.petSkins && G.petSkins[petDefId]) || 'default'; }
function renderPetMap() {
  const box = $('#petmap'); if (!box || !G) return;
  const inst = G.pets.find(p => p.uid === G.petActive);
  if (!inst) { box.innerHTML = ''; return; }
  const d = PET_BY(inst.id); let el = box.querySelector('.pet');
  if (!el) { el = document.createElement('div'); el.className = 'pet'; el.innerHTML = `<span class="bub"></span>`; box.appendChild(el); el.onclick = () => { petCry(d.c); openPetModal(inst.uid); }; }
  el.dataset.uid = inst.uid;
  const sk = currentSkinOf(inst.id);
  const cv = makePetCanvas(d, 38, sk);
  let img = el.querySelector('img'); if (!img) { img = document.createElement('img'); img.className = 'pix'; img.style.width = img.style.height = '38px'; el.appendChild(img); }
  img.src = cv.toDataURL();
  el.classList.toggle('fly', d.b === 'bird' || d.b === 'dragon' || d.b === 'bug');
  el.classList.toggle('evo', !!inst.evo);
  const ch = $('#char'); const cl = ch ? parseFloat(ch.style.left || '16') : 16;
  if (inst.mode === 'sit') { petPos.x = Math.max(2, cl + 8); petPos.y = 78; el.style.left = petPos.x + '%'; el.style.top = petPos.y + '%'; }
  else if (inst.mode === 'follow') { petPos.x += (cl + 3 - petPos.x) * .08; petPos.y = 74; el.style.left = petPos.x + '%'; el.style.top = petPos.y + '%'; }
  else { el.style.left = petPos.x + '%'; el.style.top = petPos.y + '%'; }
}
function tickPets() {
  if (!G) return; const inst = G.pets.find(p => p.uid === G.petActive); if (!inst) return;
  const d = PET_BY(inst.id);
  if (inst.mode === 'roam') { if (!petMove || Date.now() > petMove.next) { const nx = Math.max(4, Math.min(80, petPos.x + rnd(-12, 12))); petDir = nx >= petPos.x ? 1 : -1; petPos.x = nx; petPos.y = Math.max(52, Math.min(86, petPos.y + rnd(-8, 8))); petMove = { next:Date.now() + rnd(1800, 3500) }; } }
  renderPetMap();
  if (Date.now() > (window.__petSndAt || 0)) { window.__petSndAt = Date.now() + 30000; if (Math.random() < .5) petBub(d.b === 'bird' ? '🎵' : d.n); }
}
function evolvePet(uid) {
  const p = G.pets.find(x => x.uid === uid); if (!p) return;
  if (p.evo) return toast('Đã tiến hóa');
  if (p.lv < 10) return toast('Cần Lv 10 (hiện Lv ' + p.lv + ')');
  p.evo = 1; sfx('evolve'); petCry(PET_BY(p.id).c); toast('🌟 ' + PET_BY(p.id).n + ' TIẾN HÓA (+35% chỉ số)!');
  queueSave(); draw(); openPetModal(uid);
}
function openPetSkins(petDefId) {
  if (!G) return;
  const owned = G.ownedSkins || ['default'];
  const cur = currentSkinOf(petDefId);
  const def = PET_BY(petDefId);
  const rows = SKINS.map(sk => {
    const has = owned.includes(sk.id);
    const sel = cur === sk.id;
    const preview = tagCanvas(makePetCanvas(def, 34, sk.id), 34);
    return `<div class="it"><div class="ico" style="background:#ffffff10">${preview}</div><div class="inf"><b>${sk.n} ${sel ? '✅ Đang dùng' : ''}</b><small>${has ? 'Đã sở hữu' : 'Chưa sở hữu · ' + sk.price + ' xu'}</small></div>${has ? `<button data-equip="${sk.id}">${sel ? 'Gỡ' : 'Dùng'}</button>` : `<button data-buysk="${sk.id}:${sk.price}">Mua</button>`}</div>`;
  }).join('');
  openM(`<button class="cl" data-x>✕</button><h3>🎨 Bộ sưu tập Skin · ${def.n}</h3>${rows}<p class="fine">Skin chỉ thay đổi màu sắc/ngoại hình, không thay đổi chỉ số.</p>`);
  document.querySelectorAll('[data-equip]').forEach(b => b.onclick = () => {
    const sid = b.dataset.equip;
    if (G.petSkins[petDefId] === sid) { delete G.petSkins[petDefId]; } else { G.petSkins[petDefId] = sid; }
    sfx('skin'); queueSave(); draw(); openPetSkins(petDefId);
  });
  document.querySelectorAll('[data-buysk]').forEach(b => b.onclick = () => {
    const [sid, priceStr] = b.dataset.buysk.split(':'); const price = +priceStr;
    if (G.c < price) { sfx('err'); return toast('Không đủ xu'); }
    G.c -= price; G.ownedSkins = [...new Set([...(G.ownedSkins || []), sid])];
    sfx('buy'); queueSave(); draw(); openPetSkins(petDefId); toast('Đã mua skin!');
  });
}
function openPetModal(uid) {
  if (!G) return; const p = G.pets.find(x => x.uid === uid); if (!p) return;
  const d = PET_BY(p.id), st = petStats(p), need = petXpNeed(p), sk = currentSkinOf(p.id);
  const foods = Object.entries(G.inv || {}).map(([key, q]) => { const c = by(key.split('|')[0]); return c && q > 0 ? `<button data-feed="${key}">${c.n} ×${q} (+${c.petXp})</button>` : ''; }).filter(Boolean).join('');
  openM(`<button class="cl" data-x>✕</button>
    <div class="tc"><div style="display:inline-block;margin-bottom:4px">${tagCanvas(makePetCanvas(d, 80, sk), 80)}</div>
    <h3>${d.n} ${p.evo ? '★' : ''} <span class="tag ${d.r >= 2 ? 'r' : ''}">${RAR[d.r || 0]}</span></h3>
    <p style="font-size:12px;opacity:.85">Lv ${p.lv} · XP ${p.xp}/${need}</p>
    <div class="bar"><b style="width:${Math.min(100, p.xp / need * 100)}%"></b></div>
    <p style="font-size:12px;margin-top:5px">❤️${st.hp} ⚔️${st.atk} 🛡️${st.def} 💨${st.spd} 💧${st.mp}</p></div>
    <div class="row" style="margin-top:8px">
      <button class="btn g" id="pmFollow">🙈 Ẩn</button>
      <button class="btn g" id="pmSit">${p.mode === 'sit' ? '🧍 Đứng' : '🪑 Ngồi'}</button>
    </div>
    <div class="row">
      <button class="btn" id="pmMain">⭐ Pet chính</button>
      <button class="btn" id="pmPvp">⚔️ Đối đầu</button>
    </div>
    <div class="row">
      <button class="btn g" id="pmSkin">🎨 Skin</button>
      ${p.lv >= 10 && !p.evo ? `<button class="btn" id="pmEvo" style="background:linear-gradient(135deg,#ffd54a,#e65100);color:#fff">🌟 Tiến hóa</button>` : ''}
    </div>
    <h3 style="margin-top:10px;font-size:13px">📜 Kỹ năng</h3>
    ${d.sk.map((s, i) => `<div class="it" style="padding:4px 0"><div class="inf"><b>${i === 0 ? '⚔️' : i === 3 ? '🌟' : '✨'} ${s.n}</b><small>${s.k === 'dmg' || s.k === 'multi' ? 'Sát thương ×' + s.p : s.k === 'heal' ? 'Hồi máu ' + Math.round((s.p || .2) * 100) + '%' : s.k === 'shield' ? 'Khiên ' + Math.round((s.p || .25) * 100) + '%' : s.k === 'buff' ? 'Buff bản thân' : 'Debuff địch'}${s.mp ? ' · 💧' + s.mp : ''}${s.cd ? ' · ⏳' + s.cd : ''}</small></div></div>`).join('')}
    <p class="fine">Nội tại: ${d.ps || 'Không'}</p>
    <h3 style="margin-top:10px;font-size:13px">🍽️ Cho ăn rau củ</h3>
    <div class="emoji-row" style="max-height:110px;overflow:auto">${foods || '<span class="fine">Kho không có rau củ.</span>'}</div>`);
  on('#pmFollow', 'onclick', () => { p.mode = 'follow'; G.petActive = p.uid; petPos.x = 40; sfx('click'); queueSave(); draw(); closeM(); });
  on('#pmSit', 'onclick', () => { p.mode = p.mode === 'sit' ? 'roam' : 'sit'; G.petActive = p.uid; sfx('click'); queueSave(); draw(); closeM(); });
  on('#pmMain', 'onclick', () => { G.petActive = p.uid; sfx('click'); queueSave(); draw(); closeM(); });
  on('#pmPvp', 'onclick', () => { closeM(); openPvp(); });
  on('#pmSkin', 'onclick', () => openPetSkins(p.id));
  on('#pmEvo', 'onclick', () => evolvePet(uid));
  document.querySelectorAll('[data-feed]').forEach(b => b.onclick = () => feedPet(uid, b.dataset.feed.split('|')[0]));
}
function openPetList() {
  if (!G) return; sfx('open');
  if (!G.pets.length) { openM(`<button class="cl" data-x>✕</button><h3>🐾 Thú cưng</h3><p class="fine">Chưa có thú cưng. Vào 🛒 → 🎰 Gacha để quay.</p>`); return; }
  const rows = G.pets.map(p => { const d = PET_BY(p.id), st = petStats(p); return `<div class="it"><div class="ico">${tagCanvas(makePetCanvas(d, 36, currentSkinOf(p.id)), 36)}</div><div class="inf"><b>${d.n} ${p.evo ? '★' : ''} <span class="tag ${d.r >= 2 ? 'r' : ''}">${RAR[d.r || 0]}</span>${p.uid === G.petActive ? ' ⭐' : ''}</b><small>Lv ${p.lv} · ❤️${st.hp} ⚔️${st.atk} 💧${st.mp}</small></div><button data-pet="${p.uid}">Chọn</button></div>`; }).join('');
  openM(`<button class="cl" data-x>✕</button><h3>🐾 Thú cưng (${G.pets.length}/60)</h3>${rows}`);
  document.querySelectorAll('[data-pet]').forEach(b => b.onclick = () => openPetModal(b.dataset.pet));
}

/* ============ GACHA & SPRINKLER ============ */
function gachaRollOnce() { const r = Math.random(), pool = PET_GACHA; const rr = r < .60 ? 0 : r < .90 ? 1 : r < .99 ? 2 : 3; let arr = pool.filter(p => (p.r || 0) === rr); if (!arr.length) arr = pool; return pick(arr); }
function doGacha(count) {
  if (!G) return; const cost = count === 10 ? 900 : 100;
  if (G.c < cost) { sfx('err'); return toast('Không đủ xu'); }
  G.c -= cost; const got = [];
  for (let i = 0; i < count; i++) { const d = count === 10 && i === 9 && !got.some(x => (x.r || 0) >= 1) ? pick(PET_GACHA.filter(p => (p.r || 0) >= 1)) : gachaRollOnce(); got.push(d); addPet(d.i, true); }
  sfx('levelup'); queueSave(); draw();
  const cards = got.map(d => `<div class="gcard r${d.r || 0}">${tagCanvas(makePetCanvas(d, 36, 'default'), 36)}${d.n}<br><small>${RAR[d.r || 0]}</small></div>`).join('');
  openM(`<button class="cl" data-x>✕</button><h3>🎰 Kết quả Gacha</h3><div class="gachaRes">${cards}</div><button class="btn" id="gAgain" style="width:100%;margin-top:8px">Quay tiếp (100 xu)</button><p class="fine">10 pet TOP chỉ nhận qua mã code Admin.</p>`);
  on('#gAgain', 'onclick', () => doGacha(1));
}
function buySprinkler(type) {
  if (!G) return;
  const price = type === 'rare' ? 1500 : 500, mul = type === 'rare' ? .599 : .85, durMs = type === 'rare' ? 600000 : 300000, maxPlots = type === 'rare' ? 6 : 1;
  if (G.c < price) { sfx('err'); return toast('Không đủ xu'); }
  const cand = G.pl.map((p, i) => ({ p, i })).filter(x => x.p && left(x.p) > 0).sort((a, b) => left(b.p) - left(a.p)).slice(0, maxPlots);
  if (!cand.length) { sfx('err'); return toast('Không có cây đang lớn'); }
  G.c -= price; cand.forEach(({ p, i }) => { p.boost = (p.boost || 0) + left(p) * (1 - mul); });
  G.sprinklers.push({ type, plots:cand.map(x => x.i), start:Date.now(), end:Date.now() + durMs });
  sfx('buy'); queueSave(); draw(); toast(type === 'rare' ? '💦 Vòi hiếm (-40.1%, 6 ô)' : '💦 Vòi thường (-15%, 1 ô)'); closeM();
}

/* ============ STARS, RANKS & BATTLE/PVP ============ */
const STAR_RANKS = [
  { name:'Bạc', icon:'🥈', min:0 }, { name:'Vàng', icon:'🥇', min:10 },
  { name:'Bạch kim', icon:'💠', min:25 }, { name:'Kim cương', icon:'💎', min:50 },
  { name:'Cao thủ', icon:'🏅', min:100 }, { name:'Nhà vua', icon:'👑', min:200 }
];
function rankOfStars(stars) { let r = STAR_RANKS[0]; for (const x of STAR_RANKS) if (stars >= x.min) r = x; return r; }
function openPvp() {
  if (!G) return; sfx('open');
  const p = G.pets.find(x => x.uid === G.petActive) || G.pets[0];
  if (!p) { openM(`<button class="cl" data-x>✕</button><h3>⚔️ Đối đầu</h3><p class="fine">Cần ít nhất 1 thú cưng. Quay Gacha trước.</p>`); return; }
  const rk = rankOfStars(G.pvp.stars);
  openM(`<button class="cl" data-x>✕</button><h3>⚔️ Đấu trường</h3>
    <p>Hạng: <b>${rk.icon} ${rk.name}</b> · ⭐ ${G.pvp.stars} sao · Thắng ${G.pvp.wins} / Thua ${G.pvp.losses}</p>
    <div class="it"><div class="ico">${tagCanvas(makePetCanvas(PET_BY(p.id), 38, currentSkinOf(p.id)), 38)}</div><div class="inf"><b>${PET_BY(p.id).n} Lv ${p.lv}${p.evo ? ' ★' : ''}</b><small>Pet hiện tại của bạn</small></div></div>
    <button class="btn" id="pvpModePvP" style="width:100%;margin-top:8px;background:linear-gradient(135deg,#42a5f5,#1565c0);color:#fff">🌐 1. Tìm người chơi (PvP thật)</button>
    <button class="btn g" id="pvpModeBot" style="width:100%;margin-top:6px">🤖 2. Đấu với Bot (4 độ khó)</button>
    <div id="pvpPanel" style="margin-top:8px"></div>`);
  on('#pvpModePvP', 'onclick', () => openPvpMatchmaking(p.uid));
  on('#pvpModeBot', 'onclick', () => openBotDifficulty(p.uid));
}
function openBotDifficulty(myUid) {
  const panel = $('#pvpPanel'); if (!panel) return;
  panel.innerHTML = `
    <p style="font-size:12px;font-weight:800;color:#ffd54a">Chọn độ khó Bot:</p>
    <button class="diff-btn d1" data-diff="easy"><b>🟢 Bình thường</b><small>Bot đánh ngẫu nhiên, ít dùng chiêu</small></button>
    <button class="diff-btn d2" data-diff="normal"><b>🟡 Hơi khó</b><small>Bot biết hồi máu khi thấp máu, dùng chiêu cơ bản</small></button>
    <button class="diff-btn d3" data-diff="hard"><b>🟠 Khó</b><small>Bot tối ưu khiên/buff/tuyệt kỹ, chỉ số cao hơn</small></button>
    <button class="diff-btn d4" data-diff="demon"><b>🔴 Quỷ (Demon)</b><small>Bot cực thông minh, chỉ số ×1.4, dùng ult chuẩn lúc</small></button>`;
  panel.querySelectorAll('[data-diff]').forEach(b => b.onclick = () => {
    const diff = b.dataset.diff;
    const p = G.pets.find(x => x.uid === myUid) || G.pets[0];
    const mult = { easy:.75, normal:1, hard:1.2, demon:1.4 }[diff] || 1;
    const lvBase = Math.max(1, p.lv + (diff === 'easy' ? -1 : diff === 'hard' ? 1 : diff === 'demon' ? 3 : 0));
    const pool = PET_GACHA.filter(x => (x.r || 0) <= (diff === 'demon' ? 2 : diff === 'hard' ? 2 : diff === 'normal' ? 1 : 0));
    const foeDef = pick(pool.length ? pool : PET_GACHA);
    const botInst = { id:foeDef.i, lv:lvBase };
    activeBattle = createBattle(p, botInst);
    activeBattle.difficulty = diff;
    activeBattle.botMult = mult;
    activeBattle.en.st.atk = Math.round(activeBattle.en.st.atk * mult);
    activeBattle.en.st.hp = Math.round(activeBattle.en.st.hp * mult); activeBattle.en.hp = activeBattle.en.max = activeBattle.en.st.hp;
    activeBattle.isBot = true;
    playTheme('battle'); renderBattleUI(); sfx('open');
  });
}
async function openPvpMatchmaking(myUid) {
  const panel = $('#pvpPanel'); if (!panel) return;
  panel.innerHTML = `<p class="fine">Đang tìm người chơi khác... (không dùng bot giả)</p><button class="btn g" id="cancelFind" style="width:100%">Hủy tìm</button>`;
  const p = G.pets.find(x => x.uid === myUid) || G.pets[0];
  try {
    // Search waiting room
    const q1 = query(collection(db, 'pvpRooms'), where('status', '==', 'waiting'), limit(5));
    const snap = await getDocs(q1);
    let roomDoc = null;
    for (const d of snap.docs) {
      const data = d.data();
      if (data.hostUid !== me.uid) { roomDoc = d; break; }
    }
    if (roomDoc) {
      const roomId = roomDoc.id;
      const roomRef = doc(db, 'pvpRooms', roomId);
      await updateDoc(roomRef, {
        status:'battle', guestUid:me.uid, guestName:G.username, guestPet:p,
        guestState:createBattle(p, roomDoc.data().hostPet).my
      });
      joinPvpRoom(roomId, p, 'guest');
    } else {
      const ref = await addDoc(collection(db, 'pvpRooms'), {
        status:'waiting', hostUid:me.uid, hostName:G.username, hostPet:p,
        createdAt:serverTimestamp()
      });
      const roomId = ref.id;
      let joined = false;
      unsubRoom = onSnapshot(doc(db, 'pvpRooms', roomId), s => {
        const d = s.data(); if (!d) return;
        if (!joined && d.status === 'battle' && d.guestUid) { joined = true; joinPvpRoom(roomId, p, 'host', d); }
      });
      panel.innerHTML = `<p class="fine">Đã tạo phòng chờ <b>${roomId.slice(0, 6)}</b>. Đang đợi người chơi khác vào...</p><button class="btn g" id="cancelFind" style="width:100%">Hủy</button>`;
      on('#cancelFind', 'onclick', async () => { if (unsubRoom) { unsubRoom(); unsubRoom = null; } try { await deleteDoc(doc(db, 'pvpRooms', roomId)); } catch (e) {} closeM(); });
    }
  } catch (e) { panel.innerHTML = '<p class="fine" style="color:#ff8da1">Không thể tạo phòng PvP. Kiểm tra Rules pvpRooms.</p>'; }
}
function joinPvpRoom(roomId, myPetInst, role, roomData) {
  if (unsubRoom) { unsubRoom(); unsubRoom = null; }
  activeRoom = { id:roomId, role };
  unsubRoom = onSnapshot(doc(db, 'pvpRooms', roomId), s => {
    const d = s.data(); if (!d) return;
    if (d.status === 'battle' && d.battleState) {
      activeBattle = { ...d.battleState, isBot:false, onUpdate:renderBattleUI, roomRef:doc(db, 'pvpRooms', roomId), myRole:role };
      activeBattle.my = role === 'host' ? d.battleState.hostSide : d.battleState.guestSide;
      activeBattle.en = role === 'host' ? d.battleState.guestSide : d.battleState.hostSide;
      // ensure def/sk refs exist
      activeBattle.my.def = PET_BY(activeBattle.my.inst.id);
      activeBattle.en.def = PET_BY(activeBattle.en.inst.id);
      renderBattleUI();
    }
  });
}
function renderBattleUI() {
  const b = activeBattle; if (!b) return;
  const elTag = el => ({ fire:'🔥', water:'💧', ice:'❄️', thunder:'⚡', nature:'🌿', light:'✨', dark:'🌑', wind:'🌪️', earth:'⛰️', normal:'⚔️' }[el] || '⚔️');
  const stLabel = t => ({ burn:'🔥', poison:'☠️', bleed:'🩸', freeze:'❄️', stun:'💫', atkup:'⬆️A', atkdown:'⬇️A', defup:'⬆️D', defdown:'⬇️D', spdup:'⬆️S', spddown:'⬇️S' }[t] || t);
  const sideHtml = s => `<div class="bSide">${tagCanvas(makePetCanvas(s.def, 60, currentSkinOf(s.def.i)), 60)}<b>${s.def.n} Lv ${s.inst.lv}${s.inst.evo ? ' ★' : ''}</b><small>❤️ ${Math.max(0, s.hp)}/${s.max}</small><div class="hpbar"><i style="width:${Math.max(0, s.hp / s.max * 100)}%"></i></div><small>💧 ${Math.max(0, s.mp)}/${s.maxMp}</small><div class="mpbar"><i style="width:${Math.max(0, s.mp / s.maxMp * 100)}%"></i></div><div class="sts">${s.sts.map(st => `<span class="st">${stLabel(st.t)}${st.tr}</span>`).join('')}${s.shield > 0 ? `<span class="st">🛡️${s.shield}</span>` : ''}</div></div>`;
  const logs = b.log.slice(-8).map(l => `<div class="chatline">${l}</div>`).join('');
  const canUse = i => { if (b.over || b.turn !== 'my') return false; const sk = b.my.def.sk[i]; if (b.my.cd[i] > 0) return false; if (sk.mp && b.my.mp < sk.mp) return false; return true; };
  const skillBtn = (sk, i) => { const dis = !canUse(i); const cls = i === 3 ? 'btn ult' : 'btn'; const cdT = b.my.cd[i] > 0 ? `⏳${b.my.cd[i]}` : ''; const mpT = sk.mp ? `💧${sk.mp}` : '⚔️'; return `<button class="${cls}" data-sk="${i}" ${dis ? 'disabled' : ''}>${elTag(sk.el)} ${sk.n}<small>${mpT} ${cdT}</small></button>`; };
  const resultHtml = b.over ? `<div class="battle-result ${b.winner === 'my' ? 'win' : 'lose'}"><b>${b.winner === 'my' ? '🏆 CHIẾN THẮNG!' : '💀 THẤT BẠI'}</b><p class="fine">${b.isBot ? (b.winner === 'my' ? '+1 ⭐ · +30 xu' : '-1 ⭐') : 'Kết quả PvP'}</p></div>` : '';
  openM(`<button class="cl" data-x>✕</button><h3>⚔️ Trận đấu · Vòng ${b.round} ${b.difficulty ? '(' + b.difficulty + ')' : ''}</h3>
    <div class="battle">${sideHtml(b.my)}${sideHtml(b.en)}</div>
    <div class="chatBox" style="height:120px;overflow-y:auto;margin-top:6px;font-size:12px">${logs || '<p class="fine">Chọn chiêu để đánh!</p>'}</div>
    ${!b.over ? `<div class="btns4">${skillBtn(b.my.def.sk[0], 0)}${skillBtn(b.my.def.sk[1], 1)}${skillBtn(b.my.def.sk[2], 2)}${skillBtn(b.my.def.sk[3], 3)}</div>` : resultHtml}
    <p class="fine">${b.turn === 'my' ? '👉 Lượt của bạn' : '⏳ Đối thủ...'}</p>`);
  document.querySelectorAll('[data-sk]').forEach(btn => btn.onclick = () => {
    if (!activeBattle || activeBattle.over) return;
    const i = +btn.dataset.sk, sk = activeBattle.my.def.sk[i];
    const sMap = { fire:'petFire', water:'petWater', ice:'petIce', thunder:'petThunder', nature:'petNature', light:'petLight', dark:'petDark', wind:'petWind', earth:'petNature', normal:'petNormal' };
    sfx(sMap[sk.el] || 'hit');
    if (activeBattle.isBot) battleAction(activeBattle, i);
    else { /* PvP action would update room doc; simplified local toggle if rules lack pvpRooms */ battleAction(activeBattle, i); }
  });
  if (b.over && !b._rewarded) {
    b._rewarded = true;
    if (b.winner === 'my') { G.pvp.stars += 1; G.pvp.wins++; addCoins(30); const inst = G.pets.find(x => x.uid === b.my.inst.uid); if (inst) { inst.xp += 30; while (inst.xp >= petXpNeed(inst)) { inst.xp -= petXpNeed(inst); inst.lv++; } } sfx('win'); }
    else { G.pvp.stars = Math.max(0, G.pvp.stars - 1); G.pvp.losses++; sfx('lose'); }
    queueSave(); draw(); setTimeout(() => playTheme('farm'), 2500);
  }
}

/* ============ SHOP & WAREHOUSE ============ */
let shopTab = 'seed';
function shopHTML() {
  const L = lvl(G.xp); let body = '';
  if (shopTab === 'seed') {
    body = CR.map(c => { const lock = L < c.l; return `<div class="it"><div class="ico" style="background:#fff8e6">${tagCanvas(makeCropCanvas(c, 1, 32), 32)}</div><div class="inf"><b>${c.n}${c.r ? '<span class="tag r">Hiếm</span>' : ''}</b><small>Mua ${c.p} · Bán ${c.sv}/quả · ${c.q} quả · ${fmt(c.s * 1000)}${lock ? ' · 🔒 Lv' + c.l : ''}</small></div>${lock ? '' : `<button data-buy="${c.id}:1">×1</button><button data-buy="${c.id}:5">×5</button>`}</div>`; }).join('');
  } else if (shopTab === 'item') {
    body = `<div class="it"><div class="ico" style="font-size:20px">🧪</div><div class="inf"><b>Phân bón</b><small>Tăng 35% tốc độ · 120 xu</small></div><button data-buyi="fert:1">×1</button><button data-buyi="fert:5">×5</button></div>
      <div class="it"><div class="ico" style="font-size:20px">💦</div><div class="inf"><b>Vòi phun thường</b><small>-15% · 5p · 1 ô · 500 xu</small></div><button data-spr="normal">Mua</button></div>
      <div class="it"><div class="ico" style="font-size:20px">💧</div><div class="inf"><b>Vòi phun hiếm</b><small>-40.1% · 10p · 6 ô · 1500 xu</small></div><button data-spr="rare">Mua</button></div>
      <div class="it"><div class="ico" style="background:#fff0f5">${tagCanvas(makeHeartLockCanvas(32), 32)}</div><div class="inf"><b>🔒 Khóa Trái Tim</b><small>Khóa cây khỏi thu hoạch nhầm · 200 xu · Có: ${G.items.heartlock || 0}</small></div><button data-buyhl="1">×1</button><button data-buyhl="3">×3</button></div>`;
  } else if (shopTab === 'gacha') {
    body = `<p style="font-size:12px;opacity:.85">Quay thú cưng Pixel Art. Thường 60% · Hiếm 30% · Sử thi 9% · Huyền thoại 1%. 10 pet TOP chỉ Admin cấp.</p><button class="btn" id="gx1" style="width:100%;margin-top:6px">🎰 Quay 1 lần · 100 xu</button><button class="btn g" id="gx10" style="width:100%;margin-top:6px">🎰 Quay 10 lần · 900 xu</button>`;
  } else if (shopTab === 'skin') {
    body = `<p style="font-size:12px;opacity:.85">Bạn có ${(G.ownedSkins || []).length}/${SKINS.length} skin. Mở pet → nút 🎨 Skin để xem trước và trang bị.</p>`;
  }
  return `<button class="cl" data-x>✕</button><h3>🛒 Cửa hàng</h3>
    <div class="tabs">
      <button class="btn ${shopTab === 'seed' ? '' : 'g'}" data-tab="seed">🌱 Hạt</button>
      <button class="btn ${shopTab === 'item' ? '' : 'g'}" data-tab="item">🧪 Vật phẩm</button>
      <button class="btn ${shopTab === 'gacha' ? '' : 'g'}" data-tab="gacha">🎰 Gacha</button>
      <button class="btn ${shopTab === 'skin' ? '' : 'g'}" data-tab="skin">🎨 Skin</button>
    </div>${body}<p class="fine">Chạm 2 lần để xác nhận mua.</p>`;
}
function bindShop() {
  const m = $('#m'); if (!m) return;
  m.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { shopTab = b.dataset.tab; sfx('tab'); openShop(); });
  m.querySelectorAll('[data-buy]').forEach(b => b.onclick = () => { const [id, q] = b.dataset.buy.split(':'), c = by(id), n = +q; askConfirm(b, () => { if (G.c < c.p * n) { sfx('err'); return toast('Không đủ xu'); } G.c -= c.p * n; G.seeds[id] = (G.seeds[id] || 0) + n; sfx('buy'); prog('bought', n); queueSave(); draw(); toast('Đã mua ' + n + ' hạt ' + c.n); closeM(); }); });
  m.querySelectorAll('[data-buyi]').forEach(b => b.onclick = () => { const [id, q] = b.dataset.buyi.split(':'), n = +q, price = 120; askConfirm(b, () => { if (G.c < price * n) { sfx('err'); return toast('Không đủ xu'); } G.c -= price * n; if (id === 'fert') G.fert += n; sfx('buy'); queueSave(); draw(); toast('Đã mua ' + n + ' phân bón'); closeM(); }); });
  m.querySelectorAll('[data-spr]').forEach(b => b.onclick = () => buySprinkler(b.dataset.spr));
  m.querySelectorAll('[data-buyhl]').forEach(b => b.onclick = () => { const n = +b.dataset.buyhl, price = 200 * n; askConfirm(b, () => { if (G.c < price) { sfx('err'); return toast('Không đủ xu'); } G.c -= price; G.items.heartlock = (G.items.heartlock || 0) + n; sfx('buy'); queueSave(); draw(); toast('Đã mua ' + n + ' Khóa Trái Tim'); closeM(); }); });
  on('#gx1', 'onclick', () => doGacha(1)); on('#gx10', 'onclick', () => doGacha(10));
}
function openShop() { if (!G) return; sfx('open'); playTheme('shop'); openM(shopHTML()); bindShop(); }
function openWarehouse() {
  if (!G) return; sfx('open');
  const entries = Object.entries(G.inv || {}).map(([key, q]) => { const parts = key.split('|'), id = parts[0], muts = parts.slice(1); const c = by(id); if (!c || !(q > 0)) return null; const mul = WMUL(muts); return { key, c, q, muts, mul, unit:Math.round(c.sv * mul) }; }).filter(Boolean).sort((x, y) => x.c.p - y.c.p);
  const total = entries.reduce((s, e) => s + e.q * e.unit, 0);
  const body = entries.length ? entries.map(e => `<div class="it"><div class="ico" style="background:#fff8e6">${tagCanvas(makeCropCanvas(e.c, 1, 32), 32)}</div><div class="inf"><b>${e.c.n} × ${e.q}${e.muts.length ? ` <span class="tag g">${WLBL(e.muts)} ×${e.mul}</span>` : ''}</b><small>${e.unit.toLocaleString('vi-VN')} xu/quả · tổng ${(e.q * e.unit).toLocaleString('vi-VN')} xu</small></div><button data-sell="${e.key}:1">Bán 1</button><button data-sell="${e.key}:${e.q}">Bán hết</button></div>`).join('') : '<p class="fine" style="text-align:center;padding:16px 0">Kho trống.</p>';
  openM(`<button class="cl" data-x>✕</button><h3>📦 Kho nông sản</h3>${body}${entries.length ? `<button class="btn" id="sellall" style="width:100%;margin-top:8px">💰 Bán tất cả (${total.toLocaleString('vi-VN')} xu)</button>` : ''}`);
  const m = $('#m'); if (!m) return;
  m.querySelectorAll('[data-sell]').forEach(b => b.onclick = () => { const raw = b.dataset.sell, i2 = raw.lastIndexOf(':'); const key = raw.slice(0, i2), n0 = +raw.slice(i2 + 1); const parts = key.split('|'), c = by(parts[0]); const n = Math.min(n0, G.inv[key] || 0); if (!c || n <= 0) return; const unit = Math.round(c.sv * WMUL(parts.slice(1))); G.inv[key] -= n; if (G.inv[key] <= 0) delete G.inv[key]; addCoins(n * unit); sfx('sell'); prog('sold', n); queueSave(); draw(); openWarehouse(); toast('Bán ' + n + ' ' + c.n + ' → +' + (n * unit).toLocaleString('vi-VN') + ' xu'); });
  const sa = $('#sellall'); if (sa) sa.onclick = () => { let sum = 0, cnt = 0; entries.forEach(e => { sum += e.q * e.unit; cnt += e.q; G.inv[e.key] = 0; }); G.inv = {}; addCoins(sum); sfx('sell'); prog('sold', cnt); queueSave(); draw(); openWarehouse(); toast('Bán tất cả → +' + sum.toLocaleString('vi-VN') + ' xu'); };
}

/* ============ MISSIONS & CODES & AI ============ */
function openMissions() {
  if (!G) return; ensureMis(); sfx('open');
  const md = G.mis.list.map(m => { const pg = m.done ? m.tg : m.pg, pct = pg / m.tg * 100; return `<div class="it"><div class="inf"><b>${m.label}</b><small>Thưởng: ${m.rc} xu · ${m.rx} XP</small><div class="bar"><b style="width:${pct}%"></b></div></div>${m.claimed ? '<span class="pill">Đã nhận</span>' : m.done ? `<button data-mclaim="${m.id}">Nhận</button>` : `<span class="pill">${pg}/${m.tg}</span>`}</div>`; }).join('');
  const ad = ACH.map(a => { const got = G.ach[a.id], cur = Math.min(a.tg, achProg(a)), done = cur >= a.tg, pct = cur / a.tg * 100; return `<div class="it${got ? ' claimed' : ''}"><div class="inf"><b>${a.n}</b><small>${a.d} · ${a.rc} xu${a.rx ? ' + ' + a.rx + ' XP' : ''}</small><div class="bar"><b style="width:${pct}%"></b></div></div>${got ? '<span class="pill">✓</span>' : done ? `<button data-aclaim="${a.id}">Nhận</button>` : `<span class="pill">${cur}/${a.tg}</span>`}</div>`; }).join('');
  openM(`<button class="cl" data-x>✕</button><h3>📋 Nhiệm vụ ngày</h3>${md}<h3 style="margin-top:12px">🏅 Thành tựu</h3>${ad}`);
  const m = $('#m'); if (!m) return;
  m.querySelectorAll('[data-mclaim]').forEach(b => b.onclick = () => { const x = G.mis.list.find(y => y.id === b.dataset.mclaim); if (!x || x.claimed || !x.done) return; x.claimed = 1; addCoins(x.rc); G.xp += x.rx; sfx('coin'); queueSave(); draw(); openMissions(); });
  m.querySelectorAll('[data-aclaim]').forEach(b => b.onclick = () => { const a = ACH.find(y => y.id === b.dataset.aclaim); if (!a || G.ach[a.id]) return; if (achProg(a) < a.tg) return; G.ach[a.id] = 1; addCoins(a.rc); G.xp += a.rx; sfx('coin'); queueSave(); draw(); openMissions(); });
}
const BUILTIN_CODES = {
  'HOAVIEN': { c:200, fert:2, xp:50 }, 'TIKTOK100': { c:100, xp:30, seeds:{ ca:5, lu:2 } },
  'DISCORD50': { c:50, fert:1 }, 'THOITIET': { c:150, fert:3, xp:100 }, 'GARDEN2026': { c:500, fert:5, xp:200 },
  'PETGA': { pet:'ga', c:50 }, 'PETONG': { pet:'ong', c:50 }, 'BANYEU': { pet:'rongbang', c:500, xp:200 },
};
function applyCodeReward(label, rw) {
  const parts = [];
  if (rw.c) { addCoins(rw.c); parts.push('+' + rw.c.toLocaleString('vi-VN') + ' xu'); }
  if (rw.xp) { G.xp += rw.xp; parts.push('+' + rw.xp + ' XP'); }
  if (rw.fert) { G.fert += rw.fert; parts.push('+' + rw.fert + ' phân bón'); }
  if (rw.seeds) { Object.entries(rw.seeds).forEach(([id, q]) => { G.seeds[id] = (G.seeds[id] || 0) + q; parts.push('+' + q + ' ' + (by(id) ? by(id).n : id)); }); }
  if (rw.pet) { const d = PET_BY(rw.pet); if (d) { addPet(rw.pet, true); parts.push(d.n); } }
  sfx('levelup'); queueSave(); draw(); toast('🎁 Nhập mã ' + label + ': ' + parts.join(', '));
}
async function redeemFirestoreCode(code) {
  const codeRef = doc(db, 'codes', code), claimRef = doc(db, 'codes', code, 'claims', me.uid);
  try {
    const data = await runTransaction(db, async (tx) => {
      const cs = await tx.get(codeRef); if (!cs.exists()) throw new Error('Mã không tồn tại');
      const d = cs.data(); if (d.active === false) throw new Error('Mã đã bị tắt');
      if (d.expiresAt && d.expiresAt.toMillis && d.expiresAt.toMillis() < Date.now()) throw new Error('Mã hết hạn');
      const maxUses = typeof d.maxUses === 'number' ? d.maxUses : 0, used = typeof d.used === 'number' ? d.used : 0;
      if (maxUses > 0 && used >= maxUses) throw new Error('Mã đã hết lượt');
      const cl = await tx.get(claimRef); if (cl.exists()) throw new Error('Bạn đã nhập mã này rồi');
      tx.set(claimRef, { ts:serverTimestamp(), username:G.username }); tx.update(codeRef, { used:used + 1 });
      return d;
    });
    return { ok:true, data };
  } catch (err) { return { ok:false, msg:(err && err.message) || 'Không thể nhập mã' }; }
}
function openCodeModal() {
  if (!G) return; sfx('open');
  const list = (G.redeemed || []).length ? (G.redeemed || []).map(x => `<span class="tag g">${esc(x)}</span>`).join(' ') : '<span class="fine">Chưa nhập mã nào.</span>';
  openM(`<button class="cl" data-x>✕</button><h3>🎟️ Nhập mã code</h3>
    <input id="codeIn" placeholder="Ví dụ: HOAVIEN" maxlength="24" autocomplete="off" style="text-transform:uppercase">
    <button class="btn" id="codeGo" style="width:100%">🎁 Nhập mã</button>
    <p class="fine" id="codeMsg"></p>
    <p style="font-size:12px;margin-top:6px"><b>Đã nhập:</b> ${list}</p>`);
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
function aiAnswer(raw) {
  const t = NO_ACC(raw);
  if (/thoi tiet|mua|tuyet|sam set|cau vong|dot bien/.test(t)) return 'Thời tiết đổi mỗi 2 phút. Cây đang trồng roll tỉ lệ (tối đa 3 hiệu ứng/cây), bán giá ×2 đến ×20.';
  if (/gacha|quay|thu cung|pet|skin/.test(t)) return 'Vào 🛒 → 🎰 Gacha để quay pet. Bấm pet trên bản đồ để Ẩn/Ngồi/Cho ăn/Đổi Skin/Tiến hóa (Lv 10).';
  if (/doi dau|pvp|rank|sao|bot/.test(t)) return 'Bấm ⚔️ Đối đầu: chọn Tìm người chơi (PvP phòng chờ) hoặc Đấu Bot 4 độ khó (Bình thường/Hơi khó/Khó/Quỷ). Thắng +1 sao.';
  if (/khoa|trai tim|heartlock/.test(t)) return 'Mua Khóa Trái Tim trong Cửa hàng (200 xu). Giữ cây 2 giây → Khóa cây.';
  if (/nhat nhanh|fast/.test(t)) return 'Chỉ tài khoản được Admin cấp quyền mới thấy nút Nhặt tất cả khi giữ cây chín 2 giây.';
  if (/code|ma qua/.test(t)) return 'Vào ⚙️ Cài đặt → 🎟️ Nhập mã code.';
  return 'Mình là Trợ lý Hoa Viên. Hỏi: cách trồng, thời tiết, gacha, skin, đối đầu, khóa cây, nhặt nhanh, nhập code.';
}
function openAiBot() {
  if (!G) return; sfx('open');
  openM(`<button class="cl" data-x>✕</button><h3>🤖 Trợ lý AI</h3>
    <div id="aiLog" class="chatBox" style="height:220px;overflow-y:auto;display:flex;flex-direction:column;gap:5px;margin-top:6px"></div>
    <div class="emoji-row" style="margin-top:6px"><button data-aiq="Cách chơi">❓</button><button data-aiq="Tỉ lệ thời tiết">🌦️</button><button data-aiq="Gacha thú cưng">🎰</button><button data-aiq="Đối đầu PvP">⚔️</button><button data-aiq="Khóa cây">🔒</button><button data-aiq="Nhặt nhanh">⚡</button><button data-aiq="Đổi skin">🎨</button><button data-aiq="Nhập code">🎟️</button></div>
    <div class="chatrow"><input id="aiIn" maxlength="300" placeholder="Hỏi..." autocomplete="off"><button class="btn" id="aiSend">Gửi</button></div>
    <div class="row" style="margin-top:6px"><button class="btn g" id="aiFb">📩 Góp ý Admin</button><button class="btn" id="aiDisc">💬 Discord</button></div>`);
  const log = $('#aiLog');
  const push = (who, text) => { if (!log) return; const d = document.createElement('div'); d.style.cssText = 'padding:5px 8px;border-radius:8px;font-size:12px;' + (who === 'bot' ? 'background:#ffffff12;align-self:flex-start' : 'background:#2f7d3d55;align-self:flex-end'); d.innerHTML = (who === 'bot' ? '🤖 ' : '👤 ') + esc(text); log.appendChild(d); log.scrollTop = log.scrollHeight; };
  push('bot', 'Xin chào ' + (G ? G.username : 'bạn') + '! Mình giúp gì?');
  const ask = (txt) => { const v = String(txt || '').trim(); if (!v) return; push('me', v); setTimeout(() => push('bot', aiAnswer(v)), 150); };
  on('#aiSend', 'onclick', () => { const i = $('#aiIn'); ask(i ? i.value : ''); if (i) i.value = ''; sfx('click'); });
  on('#aiIn', 'onkeydown', e => { if (e.key === 'Enter') { const i = $('#aiIn'); ask(i ? i.value : ''); if (i) i.value = ''; } });
  document.querySelectorAll('[data-aiq]').forEach(b => b.onclick = () => ask(b.dataset.aiq));
  on('#aiFb', 'onclick', async () => { const i = $('#aiIn'); const msg = (i && i.value.trim()) || 'Góp ý'; try { await addDoc(collection(db, 'feedbacks'), { uid:me.uid, username:G.username, msg, ts:serverTimestamp() }); toast('Đã gửi góp ý!'); } catch (e) { toast('Không gửi được'); } });
  on('#aiDisc', 'onclick', () => window.open('https://discord.gg/jhAwvwkEz', '_blank'));
}

/* ============ ADMIN PANEL (GIỐNG ẢNH) ============ */
async function logAdmin(action, target, before, after) {
  try { await addDoc(collection(db, 'adminLogs'), { admin:me.uid, target, action, before:String(before), after:String(after), ts:serverTimestamp() }); } catch (e) {}
}
async function adminFindUser(q) {
  q = String(q || '').trim(); if (!q) return null;
  try { const snap = await getDoc(doc(db, 'users', q)); if (snap.exists()) return { uid:q, ...snap.data() }; } catch (e) {}
  const r = await getDocs(query(collection(db, 'users'), where('username', '==', q), limit(1)));
  return r.empty ? null : { uid:r.docs[0].id, ...r.docs[0].data() };
}
function openAdminPanel() {
  if (!isAdmin(me && me.uid)) { toast('Không có quyền Admin'); return; }
  const win = $('#adm'); if (!win) return;
  let curTarget = null;
  win.innerHTML = `<div class="adm-win">
    <div class="adm-title">Admin Panel</div>
    <div class="adm-row">
      <div class="adm-col"><span class="adm-label">Name:</span><input class="adm-input" id="admName" placeholder="Username"></div>
      <div class="adm-col"><span class="adm-label">Access:</span><input class="adm-input" id="admAccess" placeholder="Level"></div>
    </div>
    <div class="adm-row">
      <button class="adm-btn" id="admKick">Kick</button>
      <button class="adm-btn" id="admBan">Ban</button>
    </div>
    <div class="adm-row">
      <button class="adm-btn" id="admWarp2Me">Warp2Me</button>
      <button class="adm-btn" id="admWarpMe2">WarpMe2</button>
    </div>
    <button class="adm-btn" id="admSetAccess" style="width:100%;margin-bottom:4px">Set Access</button>
    <div class="adm-row">
      <div class="adm-col"><span class="adm-label">Map#:</span><input class="adm-input" id="admMap" value="1"></div>
      <div class="adm-col"><span class="adm-label">Sprite#:</span><input class="adm-input" id="admSprite" value="1"></div>
    </div>
    <div class="adm-row">
      <button class="adm-btn" id="admWarpTo">Warp To</button>
      <button class="adm-btn" id="admSetSprite">Set Sprite</button>
    </div>
    <div class="adm-sep"></div>
    <div class="adm-label" style="margin-bottom:2px">Editors:</div>
    <div class="adm-row"><button class="adm-btn" id="admEdMap" style="grid-column:1/3">Map</button></div>
    <div class="adm-row"><button class="adm-btn" id="admEdItem">Item</button><button class="adm-btn" id="admEdRes">Resource</button></div>
    <div class="adm-row"><button class="adm-btn" id="admEdNpc">NPC</button><button class="adm-btn" id="admEdSpell">Spell</button></div>
    <div class="adm-row"><button class="adm-btn" id="admEdShop">Shop</button><button class="adm-btn" id="admEdAnim">Animation</button></div>
    <div class="adm-sep"></div>
    <div class="adm-row">
      <button class="adm-btn" id="admLoc">Loc</button>
      <button class="adm-btn" id="admReport">Map Report</button>
    </div>
    <div class="adm-row">
      <button class="adm-btn" id="admDelBans">Del Bans</button>
      <button class="adm-btn" id="admRespawn">Respawn</button>
    </div>
    <div class="adm-sep"></div>
    <div class="adm-label">Item: Credits</div>
    <div class="adm-slider"><input type="range" id="admCreditsR" min="0" max="100000" value="1000"><span class="val" id="admCreditsV">1000</span></div>
    <div class="adm-label">Amount: <span id="admAmtV">1</span></div>
    <div class="adm-slider"><input type="range" id="admAmtR" min="1" max="999" value="1"><span class="val" id="admAmtV2">1</span></div>
    <button class="adm-btn" id="admSpawnItem" style="width:100%;margin:4px 0">Spawn Item</button>
    <div class="adm-sep"></div>
    <button class="adm-btn" id="admLevelUp" style="width:100%;margin-bottom:3px">Level Up</button>
    <button class="adm-btn" id="admScreenshot" style="width:100%;margin-bottom:4px">Screenshot Map</button>
    <div class="adm-ext">
      <h4>Hoa Viên Admin — Mở rộng</h4>
      <div class="adm-row">
        <button class="adm-btn" id="admFindBtn" style="grid-column:1/3;background:#2b5230;color:#fff;border-color:#4c8a54">🔍 Tìm người chơi</button>
      </div>
      <div id="admTargetInfo" style="font-size:11px;margin:4px 0;color:#cfe8d2"></div>
      <div class="adm-row">
        <button class="adm-btn" id="admGiveC" style="background:#2b5230;color:#fff">+1000 xu</button>
        <button class="adm-btn" id="admTakeC" style="background:#2b5230;color:#fff">-1000 xu</button>
      </div>
      <div class="adm-row">
        <button class="adm-btn" id="admGiveXp" style="background:#2b5230;color:#fff">+500 XP</button>
        <button class="adm-btn" id="admGiveHL" style="background:#2b5230;color:#fff">+10 Khóa Tim</button>
      </div>
      <div class="adm-row">
        <button class="adm-btn" id="admFastHarvest" style="background:#1565c0;color:#fff">🔑 Cấp Nhặt Nhanh</button>
        <button class="adm-btn" id="admAddPet" style="background:#1565c0;color:#fff">🐾 Thêm Pet TOP</button>
      </div>
      <div class="adm-row">
        <button class="adm-btn" id="admGiveStar" style="background:#e65100;color:#fff">⭐ +10 Sao</button>
        <button class="adm-btn" id="admLogs" style="background:#4a148c;color:#fff">📜 Logs</button>
      </div>
      <button class="adm-btn" id="admClose" style="width:100%;margin-top:4px;background:#b71c1c;color:#fff">✕ Đóng Admin Panel</button>
    </div>
  </div>`;
  win.hidden = false;

  const updateTargetInfo = () => { document.getElementById('admTargetInfo').textContent = curTarget ? `Đang chọn: ${curTarget.username} (Lv ${lvl(curTarget.xp||0)} · ${(curTarget.c||0).toLocaleString()} xu · ${curTarget.uid.slice(0,8)}...)` : 'Chưa chọn người chơi (bấm Tìm người chơi)'; };
  document.getElementById('admCreditsR').oninput = e => { document.getElementById('admCreditsV').textContent = e.target.value; };
  document.getElementById('admAmtR').oninput = e => { document.getElementById('admAmtV').textContent = e.target.value; document.getElementById('admAmtV2').textContent = e.target.value; };

  document.getElementById('admFindBtn').onclick = async () => {
    const q = document.getElementById('admName').value || prompt('Nhập username hoặc UID:'); if (!q) return;
    const u = await adminFindUser(q); if (!u) return toast('Không tìm thấy');
    curTarget = u; document.getElementById('admAccess').value = isAdmin(u.uid) ? 'ADMIN' : 'USER';
    updateTargetInfo(); toast('Đã chọn ' + u.username);
  };
  document.getElementById('admLevelUp').onclick = async () => {
    if (!curTarget) return toast('Chọn người chơi trước');
    const add = 100 * curTarget.xp ? 500 : 500;
    curTarget.xp = (curTarget.xp || 0) + add;
    await updateDoc(doc(db, 'users', curTarget.uid), { xp:curTarget.xp });
    await logAdmin('levelup', curTarget.uid, curTarget.xp - add, curTarget.xp);
    toast('Đã tăng Level/XP cho ' + curTarget.username); updateTargetInfo();
  };
  document.getElementById('admSpawnItem').onclick = async () => {
    if (!curTarget) return toast('Chọn người chơi trước');
    const cr = +document.getElementById('admCreditsR').value, amt = +document.getElementById('admAmtR').value;
    curTarget.c = (curTarget.c || 0) + cr; curTarget.fert = (curTarget.fert || 0) + amt;
    await updateDoc(doc(db, 'users', curTarget.uid), { c:curTarget.c, fert:curTarget.fert });
    await logAdmin('spawn_item', curTarget.uid, cr, amt);
    toast(`Đã thêm ${cr} xu và ${amt} phân bón cho ${curTarget.username}`); updateTargetInfo();
  };
  document.getElementById('admGiveC').onclick = async () => { if (!curTarget) return toast('Chọn người chơi'); const b = curTarget.c || 0; curTarget.c = b + 1000; await updateDoc(doc(db, 'users', curTarget.uid), { c:curTarget.c }); await logAdmin('add_coin', curTarget.uid, b, curTarget.c); toast('+1000 xu'); updateTargetInfo(); };
  document.getElementById('admTakeC').onclick = async () => { if (!curTarget) return toast('Chọn người chơi'); const b = curTarget.c || 0; curTarget.c = Math.max(0, b - 1000); await updateDoc(doc(db, 'users', curTarget.uid), { c:curTarget.c }); await logAdmin('sub_coin', curTarget.uid, b, curTarget.c); toast('-1000 xu'); updateTargetInfo(); };
  document.getElementById('admGiveXp').onclick = async () => { if (!curTarget) return toast('Chọn người chơi'); const b = curTarget.xp || 0; curTarget.xp = b + 500; await updateDoc(doc(db, 'users', curTarget.uid), { xp:curTarget.xp }); await logAdmin('add_xp', curTarget.uid, b, curTarget.xp); toast('+500 XP'); updateTargetInfo(); };
  document.getElementById('admGiveHL').onclick = async () => { if (!curTarget) return toast('Chọn người chơi'); const items = { ...(curTarget.items || {}), heartlock:((curTarget.items || {}).heartlock || 0) + 10 }; curTarget.items = items; await updateDoc(doc(db, 'users', curTarget.uid), { items }); toast('+10 Khóa Trái Tim'); };
  document.getElementById('admFastHarvest').onclick = async () => {
    if (!curTarget) return toast('Chọn người chơi');
    const perms = { ...(curTarget.perms || {}), fastHarvest: !(curTarget.perms && curTarget.perms.fastHarvest) };
    curTarget.perms = perms;
    await updateDoc(doc(db, 'users', curTarget.uid), { perms });
    await logAdmin('fast_harvest_toggle', curTarget.uid, !perms.fastHarvest, perms.fastHarvest);
    toast('Nhặt nhanh: ' + (perms.fastHarvest ? 'BẬT' : 'TẮT')); updateTargetInfo();
  };
  document.getElementById('admAddPet').onclick = async () => {
    if (!curTarget) return toast('Chọn người chơi');
    const petId = prompt('Nhập ID pet TOP (ronglua, rongbang, phuong, kylanas, dabay, sutuv, honanh, gautr, khung, congvg):', 'ronglua');
    if (!petId || !PET_BY(petId)) return toast('ID pet không hợp lệ');
    const pets = [...(curTarget.pets || []), { uid:'p' + Math.random().toString(36).slice(2, 8), id:petId, lv:1, xp:0, mode:'roam', evo:0 }];
    curTarget.pets = pets;
    await updateDoc(doc(db, 'users', curTarget.uid), { pets, petActive:curTarget.petActive || pets[0].uid });
    await logAdmin('add_pet', curTarget.uid, 'none', petId);
    toast('Đã thêm pet ' + PET_BY(petId).n);
  };
  document.getElementById('admGiveStar').onclick = async () => { if (!curTarget) return toast('Chọn người chơi'); const pvp = { ...(curTarget.pvp || {}), stars:((curTarget.pvp && curTarget.pvp.stars) || 0) + 10 }; curTarget.pvp = pvp; await updateDoc(doc(db, 'users', curTarget.uid), { pvp }); await logAdmin('add_stars', curTarget.uid, pvp.stars - 10, pvp.stars); toast('+10 sao'); updateTargetInfo(); };
  document.getElementById('admLogs').onclick = async () => { const snap = await getDocs(query(collection(db, 'adminLogs'), limit(20))); const rows = snap.docs.map(d => { const x = d.data(); return `<div style="font-size:10px;border-bottom:1px solid #333;padding:2px 0">${x.action} · ${x.target?.slice(0,8)} · ${x.before}→${x.after}</div>`; }).join(''); const box = document.createElement('div'); box.innerHTML = `<div style="background:#000c;color:#fff;position:fixed;inset:0;z-index:99;padding:20px;overflow:auto"><h3>Admin Logs</h3>${rows}<button onclick="this.parentElement.remove()" style="margin-top:10px;padding:8px 16px">Đóng</button></div>`; document.body.appendChild(box); };
  document.getElementById('admClose').onclick = () => { win.hidden = true; };
  // Basic retro buttons feedback
  ['admKick','admBan','admWarp2Me','admWarpMe2','admSetAccess','admWarpTo','admSetSprite','admEdMap','admEdItem','admEdRes','admEdNpc','admEdSpell','admEdShop','admEdAnim','admLoc','admReport','admDelBans','admRespawn'].forEach(id => {
    const el = document.getElementById(id); if (el) el.onclick = () => { sfx('click'); toast(id.replace('adm','') + ' (chức năng RPG nền)'); };
  });
  updateTargetInfo(); sfx('open');
}

/* ============ SETTINGS, FRIENDS, CHAT, RANK ============ */
function openSettings() {
  if (!G) return; sfx('open');
  const isAdm = isAdmin(me && me.uid);
  openM(`<button class="cl" data-x>✕</button><h3>⚙️ Tài khoản & Cài đặt</h3>
    <p>👤 <b>${esc(G.username)}</b></p>
    <p>Lv ${lvl(G.xp)} · ${G.c.toLocaleString('vi-VN')} xu · ${G.pets.length} pet · ⭐ ${G.pvp.stars} sao</p>
    <div style="background:#0b160e;border-radius:10px;padding:8px;margin-top:8px">
      <label style="font-size:11px;font-weight:800">🔊 Nhạc nền: <span id="volMusV">${Math.round(G.musVol*100)}%</span></label>
      <input type="range" id="volMus" min="0" max="100" value="${Math.round(G.musVol*100)}" style="width:100%">
      <label style="font-size:11px;font-weight:800">🔔 Hiệu ứng: <span id="volSfxV">${Math.round(G.sfxVol*100)}%</span></label>
      <input type="range" id="volSfx" min="0" max="100" value="${Math.round(G.sfxVol*100)}" style="width:100%">
    </div>
    ${G.username.toLowerCase() === 'slaydolam' ? `<p class="fine">UID của bạn (để cài Admin): <b>${me.uid}</b></p>` : ''}
    ${isAdm ? `<button class="btn" id="btnAdmin" style="width:100%;margin-top:8px;background:#b71c1c;color:#fff">🛡️ Mở Admin Panel</button>` : ''}
    <div class="row" style="margin-top:8px"><button class="btn" id="btnCode">🎟️ Mã code</button><button class="btn g" id="btnAi">🤖 Trợ lý AI</button></div>
    <div class="row"><button class="btn g" id="btnPet">🐾 Pet</button><button class="btn g" id="btnPvp">⚔️ Đối đầu</button></div>
    <div class="row"><button class="btn g" id="btnDisc" style="width:100%">💬 Discord</button></div>
    <div class="row" style="margin-top:8px"><button class="btn g" id="lo">Đăng xuất</button><button class="btn g" id="rst">🔄 Tải lại</button></div>`);
  const vm = $('#volMus'), vs = $('#volSfx');
  if (vm) vm.oninput = e => { const v = e.target.value / 100; G.musVol = v; setVolumes(v, G.sfxVol); const lb = $('#volMusV'); if (lb) lb.textContent = Math.round(v * 100) + '%'; queueSave(); };
  if (vs) vs.oninput = e => { const v = e.target.value / 100; G.sfxVol = v; setVolumes(G.musVol, v); const lb = $('#volSfxV'); if (lb) lb.textContent = Math.round(v * 100) + '%'; sfx('click'); queueSave(); };
  on('#btnAdmin', 'onclick', () => { closeM(); openAdminPanel(); });
  on('#lo', 'onclick', () => signOut(auth)); on('#rst', 'onclick', () => location.reload());
  on('#btnCode', 'onclick', openCodeModal); on('#btnAi', 'onclick', openAiBot);
  on('#btnDisc', 'onclick', () => window.open('https://discord.gg/jhAwvwkEz', '_blank'));
  on('#btnPet', 'onclick', openPetList); on('#btnPvp', 'onclick', openPvp());
}
on('#addf', 'onclick', () => openFriends());
function watchFriend(uid) { if (unsubFriends[uid]) return; unsubFriends[uid] = onSnapshot(doc(db, 'users', uid), s => { friendsDocs[uid] = s.exists() ? s.data() : null; renderFriendList(); }); }
function renderFriendList() {
  const box = $('#flist'); if (!box || !G) return; const list = G.friends || [];
  if (!list.length) { box.innerHTML = '<p class="fine" style="text-align:center;padding:8px 0">Chưa có bạn bè.</p>'; return; }
  box.innerHTML = list.map(uid => { watchFriend(uid); const f = friendsDocs[uid]; if (f === undefined) return `<div class="it"><div class="inf"><b>Đang tải...</b></div></div>`; if (f === null) return `<div class="it"><div class="inf"><b>Không tìm thấy</b></div></div>`; const onl = f.lastActive && Date.now() - f.lastActive.toMillis() < 120000; return `<div class="it"><span style="width:8px;height:8px;border-radius:50%;background:${onl ? '#4caf50' : '#666'};flex:none"></span><div class="inf"><b>${esc(f.username || '?')}</b><small>Lv ${lvl(f.xp || 0)} · ${(f.c || 0).toLocaleString('vi-VN')} xu</small></div><button data-visit="${uid}">Xem</button></div>`; }).join('');
  box.querySelectorAll('[data-visit]').forEach(b => b.onclick = () => { const uid = b.dataset.visit, f = friendsDocs[uid]; if (!f) return toast('Chưa tải xong'); viewFriend(uid, f); });
}
function openFriends() {
  if (!G) return; sfx('open');
  const reqHtml = (reqDocs || []).length ? `<h3 style="margin-top:12px">📨 Lời mời</h3>` + reqDocs.map(d => `<div class="it"><div class="inf"><b>${esc(d.fromUsername || '?')}</b><small>Muốn kết bạn</small></div><button data-acc="${d.id}">Đồng ý</button></div>`).join('') : '';
  openM(`<button class="cl" data-x>✕</button><h3>👥 Bạn bè</h3><p style="font-size:12px;opacity:.8">Tên của bạn: <b>${esc(G.username)}</b></p><div id="flist"></div>${reqHtml}<h3 style="margin-top:12px">➕ Thêm bạn</h3><input id="fn" placeholder="Tên tài khoản" maxlength="15"><button class="btn" id="fg2" style="width:100%">Gửi lời mời</button><p class="fine" id="fe"></p>`);
  renderFriendList();
  on('#fg2', 'onclick', async () => { const n = $('#fn').value.trim(), e = $('#fe'); e.textContent = ''; if (!UOK(n)) return e.textContent = 'Tên 3–15 ký tự: chữ, số, _.'; if (n.toLowerCase() === G.username.toLowerCase()) return e.textContent = 'Không thể kết bạn với chính mình.'; try { const u = await findUser(n); if (!u) return e.textContent = 'Không tìm thấy người chơi.'; if ((G.friends || []).includes(u.uid)) return e.textContent = 'Đã là bạn bè.'; await setDoc(doc(db, 'users', u.uid, 'requests', me.uid), { fromUsername:G.username, ts:serverTimestamp() }); sfx('click'); toast('Đã gửi lời mời'); $('#fe').textContent = '✔ Đã gửi!'; $('#fn').value = ''; } catch (err) { e.textContent = 'Không gửi được lời mời'; } });
  const m = $('#m'); if (m) m.querySelectorAll('[data-acc]').forEach(b => b.onclick = async () => { await acceptRequest(b.dataset.acc); openFriends(); });
}
async function findUser(name) { const q = query(collection(db, 'users'), where('username', '==', name), limit(1)); const r = await getDocs(q); return r.empty ? null : { uid:r.docs[0].id, ...r.docs[0].data() }; }
function viewFriend(uid, f) {
  if (!G) return;
  openM(`<button class="cl" data-x>✕</button><h3>🌱 Vườn của ${esc(f.username || '?')}</h3>
    <p style="font-size:12px">Lv ${lvl(f.xp || 0)} · ${(f.c || 0).toLocaleString('vi-VN')} xu · ${f.harv || 0} cây</p>
    <div id="fg" class="fgrid"><p class="fine" style="text-align:center;padding:16px 0">Đang tải...</p></div>
    <button class="btn" id="gift" style="width:100%;margin-top:8px">🎁 Tặng 50 xu</button>
    <button class="btn g" id="reloadF" style="width:100%;margin-top:5px">🔄 Tải lại</button>
    <p class="fine">Cập nhật trực tiếp. UID người chơi được ẩn.</p>`);
  let unsub = null;
  const renderFriend = (d) => {
    const g = document.getElementById('fg'); if (!g) return;
    if (!d) { g.innerHTML = '<p class="fine" style="text-align:center;padding:16px 0">Không tải được dữ liệu.</p>'; return; }
    const pl = Array.isArray(d.pl) ? d.pl : [];
    if (!pl.length) { g.innerHTML = '<p class="fine" style="text-align:center;padding:16px 0">Vườn trống.</p>'; return; }
    g.replaceChildren(...pl.map(p => {
      const c = document.createElement('div'); c.className = 'fplot';
      if (!p) { c.innerHTML = '🟫'; return c; }
      const cr = by(p.k); if (!cr) { c.innerHTML = '❓'; return c; }
      const r = left(p), fr = Math.max(0, Math.min(1, 1 - r / Math.max(1, dur(p))));
      c.innerHTML = tagCanvas(makeCropCanvas(cr, fr, 44), 44);
      if (p.locked) c.style.boxShadow = 'inset 0 0 0 2px #ffd54a88';
      return c;
    }));
  };
  const start = () => { if (unsub) { unsub(); unsub = null; } try { unsub = onSnapshot(doc(db, 'users', uid), s => renderFriend(s.exists() ? s.data() : null), () => renderFriend(null)); } catch (e) { renderFriend(null); } };
  start(); modalUnsubs.push(() => { if (unsub) { unsub(); unsub = null; } });
  on('#gift', 'onclick', async () => { if (G.c < 50) { sfx('err'); return toast('Không đủ xu'); } try { await addDoc(collection(db, 'users', uid, 'inbox'), { type:'gift', amount:50, from:G.username, ts:serverTimestamp() }); G.c -= 50; queueSave(); draw(); sfx('coin'); toast('Đã tặng 50 xu'); } catch (e) { toast('Không gửi được quà'); } });
  on('#reloadF', 'onclick', () => { start(); toast('Đang tải lại...'); });
}
function watchRequests() { return onSnapshot(collection(db, 'users', me.uid, 'requests'), snap => { reqDocs = snap.docs.map(d => ({ id:d.id, ...d.data() })); const n = snap.size; const rq = $('#req'); if (rq) { rq.hidden = n === 0; rq.textContent = n; } }); }
async function acceptRequest(id) { if (!me || !G) return; try { G.friends = [...new Set([...(G.friends || []), id])]; await updateDoc(doc(db, 'users', me.uid), { friends:G.friends }); await setDoc(doc(db, 'users', id, 'accepted', me.uid), { username:G.username, ts:serverTimestamp() }); await deleteDoc(doc(db, 'users', me.uid, 'requests', id)); toast('Đã kết bạn'); sfx('click'); draw(); } catch (e) { toast('Không thể chấp nhận'); } }
function watchAccepted() { return onSnapshot(collection(db, 'users', me.uid, 'accepted'), snap => { snap.docChanges().forEach(async ch => { if (ch.type === 'added') { const id = ch.doc.id; try { G.friends = [...new Set([...(G.friends || []), id])]; await updateDoc(doc(db, 'users', me.uid), { friends:G.friends }); await deleteDoc(ch.doc.ref); draw(); toast('🤝 ' + (ch.doc.data().username || 'Bạn') + ' đã chấp nhận'); sfx('coin'); } catch (e) {} } }); }); }
function watchInbox() { return onSnapshot(collection(db, 'users', me.uid, 'inbox'), snap => { snap.docChanges().forEach(async ch => { if (ch.type === 'added') { const d = ch.doc.data(); try { if (d.type === 'gift') { addCoins(d.amount); queueSave(); draw(); toast('🎁 ' + (d.from || 'Ai đó') + ' tặng ' + d.amount + ' xu'); sfx('coin'); } await deleteDoc(ch.doc.ref); } catch (e) {} } }); }); }
async function openRank() { if (!me) return; sfx('open'); try { const snap = await getDocs(query(collection(db, 'users'), orderBy('xp', 'desc'), limit(20))); openM(`<button class="cl" data-x>✕</button><h3>🏆 Bảng xếp hạng</h3>` + snap.docs.map((d, i) => { const u = d.data(); return `<div class="it"><b style="width:24px;text-align:center">${i + 1}</b><div class="inf"><b>${esc(u.username || '?')}</b><small>Lv ${lvl(u.xp || 0)} · ${(u.c || 0).toLocaleString('vi-VN')} xu · ⭐ ${(u.pvp && u.pvp.stars) || 0}</small></div></div>`; }).join('')); } catch (e) { toast('Không tải được BXH'); } }
on('#rankBtn', 'onclick', openRank);
on('#chatb', 'onclick', () => openChat());
function openChat() {
  if (!G || !me) return; sfx('open');
  openM(`<button class="cl" data-x>✕</button><h3>💬 Chat toàn cục</h3><div id="chatlog"></div><div class="chatrow"><input id="cmsg" maxlength="180" placeholder="Nhập tin nhắn..." autocomplete="off"><button class="btn" id="csend">Gửi</button></div><div class="emoji-row"><button>👋</button><button>😀</button><button>🌱</button><button>🌻</button><button>🎁</button><button>🔥</button><button>❤️</button><button>😂</button></div><p class="fine">Chat chung mọi người chơi.</p>`);
  const log = $('#chatlog'); if (!log) return;
  const q = query(collection(db, 'chat'), orderBy('ts', 'desc'), limit(60));
  unsubChat = onSnapshot(q, snap => { const msgs = snap.docs.map(d => ({ id:d.id, ...d.data() })).reverse(); log.innerHTML = msgs.length ? msgs.map(m => { const isMe = m.uid === me.uid; const t = m.ts && m.ts.toDate ? m.ts.toDate().toLocaleTimeString('vi-VN', { hour:'2-digit', minute:'2-digit' }) : '...'; return `<div class="chatline${isMe ? ' me' : ''}"><b>${esc(m.username || '?')}</b> <small>${t}</small><br>${esc(m.msg || '')}</div>`; }).join('') : '<p class="fine" style="text-align:center;padding:10px 0">Chưa có tin nhắn.</p>'; log.scrollTop = log.scrollHeight; });
  modalUnsubs.push(() => { if (unsubChat) { unsubChat(); unsubChat = null; } });
  let lastSend = 0;
  const send = async () => { const inp = $('#cmsg'), txt = inp ? inp.value.trim() : ''; if (!txt) return; if (Date.now() - lastSend < 1500) return toast('Chờ chút...'); lastSend = Date.now(); if (inp) inp.value = ''; try { await addDoc(collection(db, 'chat'), { uid:me.uid, username:G.username, msg:txt, ts:serverTimestamp() }); sfx('click'); } catch (e) { toast('Không gửi được'); } };
  on('#csend', 'onclick', send); on('#cmsg', 'onkeydown', e => { if (e.key === 'Enter') send(); });
  document.querySelectorAll('.emoji-row button').forEach(b => b.onclick = () => { const inp = $('#cmsg'); if (inp) inp.value += b.textContent; });
}

/* ============ TUTORIAL & AUTH & BOOT ============ */
const TUT = [
  ['🌻', 'Chào mừng đến Hoa Viên Online!', 'Bạn có 5 hạt cà rốt và 50 xu.'],
  ['🌱', 'Gieo & chăm sóc', 'Chọn hạt dưới cùng, chạm ô đất để gieo. Chạm cây để tưới/bón, chạm cây chín để thu hoạch.'],
  ['📦', 'Bán nông sản', 'Thu hoạch vào Kho 📦 — mở Kho để bán lấy xu.'],
  ['🌦️', 'Thời tiết', 'Mỗi 2 phút có hiệu ứng thiên nhiên ×2–×20.'],
  ['🐾', 'Thú cưng, Skin & Đối đầu', 'Gacha thú cưng Pixel Art, đổi Skin, đấu Bot 4 độ khó hoặc PvP phòng chờ, leo hạng Sao.'],
  ['🔒', 'Khóa cây & Nhặt nhanh', 'Giữ cây 2 giây để mở bảng: Khóa Trái Tim hoặc Nhặt tất cả (nếu được Admin cấp quyền).'],
];
function tut(i) { if (!G) return; const o = $('#tu'); if (!o) return; if (i >= TUT.length) { o.hidden = true; if (G.tut < 2) { G.tut = 2; queueSave(); } return; } const t = TUT[i]; o.hidden = false; o.innerHTML = `<div class="box tc"><div class="big">${t[0]}</div><h3>${t[1]}</h3><p>${t[2]}</p><div class="row"><button class="btn g" id="sk">Bỏ qua</button><button class="btn" id="nx">${i === TUT.length - 1 ? 'Bắt đầu!' : 'Tiếp'}</button></div></div>`; on('#nx', 'onclick', () => { sfx('click'); tut(i + 1); }); on('#sk', 'onclick', () => tut(99)); }
function authScreen(mode) {
  const w = $('#auth'); if (!w) return; w.hidden = false;
  w.innerHTML = `<div class="box tc"><h1>🌻 Hoa Viên Online</h1><div class="tabs"><button class="btn ${mode === 'in' ? '' : 'g'}" id="ti">Đăng nhập</button><button class="btn ${mode === 'up' ? '' : 'g'}" id="tu2">Tạo tài khoản</button></div><input id="un" maxlength="15" placeholder="Tên tài khoản (3–15 ký tự)"><input id="pw" type="password" placeholder="Mật khẩu (≥ 6 ký tự)"><div class="err" id="ae"></div><button class="btn" id="go" style="width:100%">${mode === 'up' ? 'Tạo tài khoản' : 'Đăng nhập'}</button><p class="fine">Tài khoản dùng trên mọi thiết bị.</p></div>`;
  on('#ti', 'onclick', () => authScreen('in')); on('#tu2', 'onclick', () => authScreen('up'));
  on('#go', 'onclick', async () => { const e = $('#ae'); if (e) e.textContent = ''; const n = $('#un').value.trim(), p = $('#pw').value; if (!UOK(n)) return e.textContent = 'Tên 3–15 ký tự: chữ, số, _.'; if (p.length < 6) return e.textContent = 'Mật khẩu ≥ 6 ký tự.'; $('#go').textContent = 'Đang xử lý…'; try { if (mode === 'up') { const cred = await createUserWithEmailAndPassword(auth, emailOf(n), p); await setDoc(doc(db, 'users', cred.user.uid), { ...newGarden(), username:n }); } else await signInWithEmailAndPassword(auth, emailOf(n), p); } catch (err) { $('#go').textContent = mode === 'up' ? 'Tạo tài khoản' : 'Đăng nhập'; const m = { 'auth/email-already-in-use':'Tên tài khoản đã tồn tại.', 'auth/invalid-credential':'Sai tài khoản/mật khẩu.', 'auth/wrong-password':'Sai mật khẩu.', 'auth/user-not-found':'Không tìm thấy tài khoản.', 'auth/network-request-failed':'Không có mạng.' }[err.code]; e.textContent = m || ('Lỗi: ' + (err.code || err.message)); } });
}
onAuthStateChanged(auth, async user => {
  [unsubMe, unsubReq, unsubAcc, unsubInbox].forEach(u => u && u());
  Object.values(unsubFriends).forEach(u => u()); unsubFriends = {}; friendsDocs = {}; unsubMe = unsubReq = unsubAcc = unsubInbox = null; reqDocs = [];
  if (!user) { me = null; G = null; lastLv = 0; wxKey = ''; wxCls = ''; applyWeatherUI(null); closeM(); const g = $('#game'); if (g) g.hidden = true; authScreen('in'); return; }
  me = user; const au = $('#auth'); if (au) au.hidden = true; const gm = $('#game'); if (gm) gm.hidden = false;
  initAudio(); audioResume();
  const ref = doc(db, 'users', user.uid);
  try { const snap = await getDoc(ref); if (!snap.exists()) await setDoc(ref, { ...newGarden(), username:user.email ? user.email.split('@')[0] : 'NongDan' }); } catch (e) { toast('Lỗi tải dữ liệu'); }
  unsubMe = onSnapshot(ref, s => {
    if (!s.exists()) return; const raw = s.data();
    const needRepair = !raw || !Array.isArray(raw.pl) || !raw.username || (Array.isArray(raw.pl) && raw.pl.length !== (raw.n || 6));
    G = normalizeGarden(raw, user);
    if (needRepair) queueSave();
    setVolumes(G.musVol, G.sfxVol); setSoundOn(!!G.mus);
    if (G.mus) playTheme('farm'); else stopTheme();
    let retro = 0, dirty = false;
    G.pl.forEach((p, i) => { if (!p) return; const b = p.ec; if (processPlant(p, i, true)) retro++; if (p.ec !== b) dirty = true; });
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
document.querySelectorAll('.bld').forEach(b => { b.onclick = () => { sfx('click'); const k = b.dataset.b; if (k === 'shop') openShop(); else if (k === 'wh') openWarehouse(); else if (k === 'mis') openMissions(); else if (k === 'fr') openFriends(); }; });
on('#wxb', 'onclick', () => { sfx('click'); openWxGuide(); });
on('#wxinfo', 'onclick', () => { sfx('click'); openWxGuide(); });
on('#set', 'onclick', () => { sfx('click'); openSettings(); });
on('#petBtn', 'onclick', () => { sfx('click'); openPetList(); });
on('#pvpBtn', 'onclick', () => { sfx('click'); openPvp(); });
on('#starPill', 'onclick', () => { sfx('click'); openPvp(); });
on('#mu', 'onclick', () => { if (!G) return; G.mus = G.mus ? 0 : 1; setSoundOn(!!G.mus); if (G.mus) { playTheme('farm'); sfx('click'); } else stopTheme(); queueSave(); const b = $('#mu'); if (b) b.textContent = G.mus ? '🔊' : '🔇'; });
on('#buy', 'onclick', () => { if (!G) return; if (G.n >= 12) { sfx('err'); return toast('Đã mở hết ô đất'); } const cost = 300 * Math.pow(2, G.n - 6), reqLv = G.n - 3; if (lvl(G.xp) < reqLv) { sfx('err'); return toast('Cần Level ' + reqLv); } if (G.c < cost) { sfx('err'); return toast('Không đủ xu'); } G.c -= cost; G.n++; G.pl.push(null); sfx('coin'); queueSave(); draw(); toast('Đã mở ô đất mới!'); });
setInterval(() => { if (!G) return; tickWeather(false); const m = $('#m'), tu = $('#tu'); if ((!m || m.hidden) && (!tu || tu.hidden)) updateTimers(); }, 500);
setInterval(() => { if (!G) return; tickPets(); }, 600);
setInterval(updateSky, 60000);
if (window.__hvReady) window.__hvReady();
window.addEventListener('beforeunload', () => clearTimeout(saveTimer));
