// audio.js — Web Audio procedural: UI, farm, pet theo hệ, battle, nhạc theo cảnh
let AC = null, master = null, sfxG = null, musG = null;
let musTimer = null, curTheme = null, volMus = .5, volSfx = .7, on = true;
const fq = m => 440 * 2 ** ((m - 69) / 12);

export function initAudio() {
  if (AC) return AC;
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
  master = AC.createGain(); master.gain.value = 1;
  sfxG = AC.createGain(); sfxG.gain.value = volSfx;
  musG = AC.createGain(); musG.gain.value = volMus;
  const comp = AC.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4;
  master.connect(comp); comp.connect(AC.destination);
  sfxG.connect(master); musG.connect(master);
  return AC;
}
export function setVolumes(m, s) { volMus = m; volSfx = s; if (musG) musG.gain.value = m; if (sfxG) sfxG.gain.value = s; }
export function setSoundOn(v) { on = v; if (master) master.gain.value = v ? 1 : 0; }
export function resume() { if (AC && AC.state === 'suspended') AC.resume(); }
function tone(f, d, v, type = 'sine', delay = 0, gainNode) {
  if (!AC || !on) return;
  const t = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .012);
  g.gain.exponentialRampToValueAtTime(.0008, t + d);
  o.connect(g); g.connect(gainNode || sfxG); o.start(t); o.stop(t + d + .05);
}
function noise(d, v, delay = 0) {
  if (!AC || !on) return;
  const t = AC.currentTime + delay, len = AC.sampleRate * d, buf = AC.createBuffer(1, len, AC.sampleRate);
  const data = buf.getChannelData(0); for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = AC.createBufferSource(); src.buffer = buf;
  const g = AC.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d);
  src.connect(g); g.connect(sfxG); src.start(t);
}
const SFX = {
  click: () => tone(660, .05, .1, 'square'),
  open: () => { tone(440, .1, .12); tone(660, .15, .1, 'sine', .07); },
  close: () => { tone(550, .1, .1); tone(330, .14, .08, 'sine', .06); },
  tab: () => tone(740, .06, .09, 'triangle'),
  buy: () => { tone(880, .08, .12); tone(1180, .14, .1, 'sine', .06); },
  sell: () => { tone(990, .08, .1); tone(760, .16, .1, 'sine', .07); },
  err: () => { tone(200, .2, .15, 'sawtooth'); },
  plant: () => tone(520, .1, .12, 'triangle'),
  water: () => { noise(.15, .08); tone(700, .1, .08, 'sine', .05); },
  harvest: () => { tone(880, .08, .12); tone(1320, .15, .1, 'sine', .07); },
  coin: () => { tone(1046, .08, .12); tone(1568, .18, .1, 'sine', .07); },
  levelup: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, .18, .14, 'triangle', i * .09)),
  code: () => { tone(784, .1, .12); tone(1046, .2, .12, 'sine', .08); },
  hit: () => { noise(.08, .15); tone(140, .1, .12, 'sawtooth'); },
  crit: () => { noise(.12, .2); tone(180, .18, .18, 'sawtooth'); tone(900, .15, .1, 'sine', .05); },
  dodge: () => { noise(.08, .06); tone(1200, .08, .06, 'sine'); },
  heal: () => { tone(660, .2, .1, 'sine'); tone(880, .3, .09, 'sine', .1); },
  shield: () => tone(320, .2, .12, 'triangle'),
  freeze: () => { tone(1400, .15, .1, 'sine'); tone(1000, .3, .08, 'sine', .08); noise(.1, .05); },
  poison: () => { tone(220, .2, .1, 'sawtooth'); noise(.12, .06); },
  win: () => [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, .25, .14, 'triangle', i * .12)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, .3, .12, 'sine', i * .15)),
  evolve: () => [262, 392, 523, 784, 1046, 1318].forEach((f, i) => tone(f, .3, .13, 'triangle', i * .1)),
  petWind: () => tone(880, .1, .08, 'sine'),
  petWater: () => tone(660, .14, .08, 'sine'),
  petFire: () => { noise(.1, .06); tone(300, .12, .1, 'sawtooth'); },
  petIce: () => tone(1400, .12, .08, 'sine'),
  petThunder: () => { tone(220, .08, .12, 'sawtooth'); noise(.06, .12); },
  petNature: () => tone(523, .12, .08, 'triangle'),
  petLight: () => { tone(784, .14, .1, 'sine'); tone(1175, .25, .08, 'sine', .08); },
  petDark: () => { tone(160, .2, .12, 'sawtooth'); noise(.12, .05); },
  petNormal: () => tone(587, .1, .08, 'triangle')
};
export function sfx(k) { if (!AC || !on) return; const fn = SFX[k]; if (fn) fn(); }
export function petCry(cls) {
  const key = { fire:'petFire', water:'petWater', ice:'petIce', thunder:'petThunder', nature:'petNature', light:'petLight', dark:'petDark', wind:'petWind', earth:'petNature', normal:'petNormal' }[cls] || 'petNormal';
  sfx(key);
}
const THEMES = {
  farm: { bpm: 96, chords: [[262,330,392],[294,370,440],[330,415,494],[392,494,587]], bass: [131,147,165,196], wave: 'sine' },
  battle: { bpm: 130, chords: [[220,262,330],[247,294,370],[262,330,392],[196,247,294]], bass: [110,123,131,98], wave: 'triangle' },
  shop: { bpm: 110, chords: [[330,392,494],[370,440,554],[392,494,587],[294,370,440]], bass: [165,185,196,147], wave: 'sine' }
};
export function playTheme(name) {
  if (!AC || !on) return; if (curTheme === name && musTimer) return;
  stopTheme(); curTheme = name;
  const T = THEMES[name] || THEMES.farm, b = 60 / T.bpm;
  let bar = 0, next = AC.currentTime + .2;
  musTimer = setInterval(() => {
    if (!AC || !on) return;
    while (next < AC.currentTime + 2) {
      const ch = T.chords[bar % 4], bs = T.bass[bar % 4];
      ch.forEach((f, i) => tone(f, 1.4 * b, .05, 'sine', next - AC.currentTime + i * .02, musG));
      tone(bs, 1.5 * b, .09, 'triangle', next - AC.currentTime, musG);
      tone(bs, 1.5 * b, .07, 'triangle', next - AC.currentTime + 2 * b, musG);
      next += 4 * b; bar++;
    }
  }, 250);
}
export function stopTheme() { if (musTimer) { clearInterval(musTimer); musTimer = null; } curTheme = null; }
export function currentTheme() { return curTheme; }
