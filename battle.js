// battle.js — Engine chiến đấu turn-based (mana, buff/debuff, khắc hệ, crit, dodge, shield, dot, ult)
import { PET_BY } from './pets.js';

const EL_ADV = { fire:'nature', nature:'earth', earth:'thunder', thunder:'water', water:'fire', light:'dark', dark:'light' };
const EL_MUL = (a, b) => (EL_ADV[a] === b ? 1.3 : EL_ADV[b] === a ? 0.8 : 1);
const rand = (a, b) => a + Math.random() * (b - a);

export function petStats(inst) {
  const d = PET_BY(inst.id); const lv = Math.max(1, inst.lv || 1);
  const evo = inst.evo ? 1.35 : 1;
  return {
    hp: Math.round(d.h * (1 + (lv - 1) * .08) * evo),
    atk: Math.round(d.a * (1 + (lv - 1) * .08) * evo),
    def: Math.round(d.d * (1 + (lv - 1) * .05) * evo),
    spd: Math.round(d.s * (1 + (lv - 1) * .03)),
    mp: Math.round(d.m * (1 + (lv - 1) * .05)),
    cls: d.c
  };
}

export function createBattle(myInst, enInst, enLv) {
  const myDef = PET_BY(myInst.id), enDef = PET_BY(enInst.id || enInst);
  const myS = petStats(myInst), enS = petStats({ id: enInst.id || enInst, lv: enLv || 1 });
  return {
    my: { def: myDef, inst: myInst, st: myS, hp: myS.hp, max: myS.hp, mp: myS.mp, maxMp: myS.mp, cd: [0, 0, 0, 0], sts: [], shield: 0, revived: false },
    en: { def: enDef, inst: { id: enDef.i, lv: enLv || 1 }, st: enS, hp: enS.hp, max: enS.hp, mp: enS.mp, maxMp: enS.mp, cd: [0, 0, 0, 0], sts: [], shield: 0, revived: false },
    turn: myS.spd >= enS.spd ? 'my' : 'en', round: 1, log: [], over: false, winner: null
  };
}
function statusTick(side, log) {
  let dmg = 0, healed = 0;
  side.sts = side.sts.filter(st => {
    if (st.t === 'burn' || st.t === 'poison' || st.t === 'bleed') {
      const d = Math.max(1, Math.round(side.max * st.v)); dmg += d;
      log.push(`${st.t === 'burn' ? '🔥' : st.t === 'poison' ? '☠️' : '🩸'} ${side.def.n} chịu ${d} sát thương ${st.t}`);
    }
    if (st.t === 'regen') { const h = Math.max(1, Math.round(side.max * st.v)); healed += h; }
    st.tr--; return st.tr > 0;
  });
  if (dmg) { side.hp = Math.max(0, side.hp - (side.shield ? (side.shield = Math.max(0, side.shield - dmg), 0) : dmg)); }
  if (healed) { side.hp = Math.min(side.max, side.hp + healed); log.push(`💚 ${side.def.n} hồi ${healed} HP`); }
}
function hasSt(side, t) { return side.sts.find(s => s.t === t); }
function applySt(side, st) {
  if (!st) return;
  if (st.t === 'shield' || st.t === 'defup' || st.t === 'atkup' || st.t === 'spdup') {
    if (st.t === 'shield') { side.shield += Math.round(side.max * (st.v || .25)); }
    else {
      const ex = side.sts.find(s => s.t === st.t);
      if (ex) ex.tr = Math.max(ex.tr, st.tr); else side.sts.push({ ...st, tr: st.tr || 2 });
    }
    return;
  }
  side.sts.push({ ...st, tr: st.tr || 2 });
}
function computeDmg(att, def, skill, attSt, defSt) {
  const raw = (attSt.atk * (skill.p || 1));
  let mul = EL_MUL(attSt.cls, defSt.cls);
  const atkUp = hasSt(att, 'atkup'); const atkDn = hasSt(att, 'atkdown');
  const defUp = hasSt(def, 'defup'); const defDn = hasSt(def, 'defdown');
  if (atkUp) mul *= (1 + atkUp.v); if (atkDn) mul *= (1 - atkDn.v);
  if (defUp) mul *= (1 - defUp.v * .5); if (defDn) mul *= (1 + defDn.v);
  let d = raw * mul - defSt.def * .45;
  const crit = Math.random() < .15;
  if (crit) d *= 1.6;
  const dodge = Math.min(.35, defSt.spd / 400 + (Math.random() < .05 ? .1 : 0));
  const dodged = Math.random() < dodge;
  if (dodged) d = 0;
  return { d: Math.max(0, Math.round(d)), crit, dodged };
}
function useSkill(b, side, foe, idx) {
  const S = b[side], F = b[foe]; const skill = S.def.sk[idx];
  if (S.cd[idx] > 0) return false;
  if (skill.mp && S.mp < skill.mp) return false;
  if (skill.mp) S.mp -= skill.mp;
  S.cd[idx] = skill.cd || 0;
  const preLog = []; let dmgToFoe = 0;
  if (skill.k === 'dmg' || skill.k === 'multi') {
    const hits = skill.k === 'multi' ? 2 : 1; let total = 0;
    for (let i = 0; i < hits; i++) {
      const r = computeDmg(S, F, skill, S.st, F.st);
      if (r.dodged) preLog.push(`💨 ${F.def.n} né ${skill.n}!`);
      else {
        const absorbed = Math.min(F.shield, r.d);
        F.shield -= absorbed;
        F.hp = Math.max(0, F.hp - (r.d - absorbed));
        total += r.d;
        preLog.push(`${r.crit ? '💥 CHÍ MẠNG' : '⚔️'} ${S.def.n} dùng ${skill.n} → ${r.d - absorbed} sát thương${absorbed ? ' (khiên chặn ' + absorbed + ')' : ''}`);
      }
    }
    dmgToFoe = total;
    if (skill.st) applySt(F, skill.st);
  } else if (skill.k === 'heal') {
    const h = Math.round(S.max * (skill.p || .2)); S.hp = Math.min(S.max, S.hp + h);
    preLog.push(`💚 ${S.def.n} dùng ${skill.n} → hồi ${h} HP`);
  } else if (skill.k === 'shield') {
    S.shield += Math.round(S.max * (skill.p || .25)); preLog.push(`🛡️ ${S.def.n} dùng ${skill.n} → khiên ${Math.round(S.max * (skill.p || .25))}`);
    if (skill.st) applySt(S, skill.st);
  } else if (skill.k === 'buff') {
    applySt(S, skill.st); preLog.push(`✨ ${S.def.n} dùng ${skill.n}`);
  } else if (skill.k === 'debuff') {
    applySt(F, skill.st); preLog.push(`🌀 ${S.def.n} dùng ${skill.n} lên ${F.def.n}`);
  }
  // Nội tại đặc trưng
  if (S.def.i === 'cao' && hasSt(F, 'burn')) preLog.push('🔥 Hồ Ly: +25% với mục tiêu bỏng');
  if (S.def.i === 'ronglua' && hasSt(F, 'burn')) { const bonus = Math.round(dmgToFoe * .2); F.hp = Math.max(0, F.hp - bonus); preLog.push(`🐉 Rồng Lửa cộng thêm ${bonus}`); }
  if (S.def.i === 'bach' && skill.k === 'dmg' && idx === 0) { const r = computeDmg(S, F, { p: .6 }, S.st, F.st); if (!r.dodged) { F.hp = Math.max(0, F.hp - r.d); preLog.push(`🐙 Vòi thứ 2 → ${r.d}`); } }
  if (S.def.i === 'phuong' && S.hp <= 0 && !S.revived) { S.revived = true; S.hp = Math.round(S.max * .3); preLog.push('🔥 Phượng hoàng tái sinh!'); }
  b.log.push(...preLog);
  return true;
}
function botChoose(b) {
  const en = b.en, my = b.my;
  if (en.hp < en.max * .35 && en.mp >= (en.def.sk[2].mp || 0) && en.def.sk[2].k === 'heal') return 2;
  if (en.mp >= (en.def.sk[3].mp || 0) && en.cd[3] <= 0) return 3;
  const opts = [0, 1, 2].filter(i => en.cd[i] <= 0 && (!en.def.sk[i].mp || en.mp >= en.def.sk[i].mp));
  return opts.length ? opts[Math.floor(Math.random() * opts.length)] : 0;
}
export function battleAction(b, idx) {
  if (b.over) return;
  const actor = b.turn === 'my' ? 'my' : 'en';
  const foe = actor === 'my' ? 'en' : 'my';
  // Hồi MP tự động đầu lượt
  b[actor].mp = Math.min(b[actor].maxMp, b[actor].mp + 8);
  // Stun/freeze
  const stunned = hasSt(b[actor], 'stun') || hasSt(b[actor], 'freeze');
  if (stunned) { b.log.push(`❄️ ${b[actor].def.n} bị khống chế, mất lượt!`); }
  else {
    const ok = useSkill(b, actor, foe, idx);
    if (!ok) { b.log.push(`⚔️ ${b[actor].def.n} đánh thường`); const r = computeDmg(b[actor], b[foe], { p: 1 }, b[actor].st, b[foe].st); if (!r.dodged) { b[foe].hp = Math.max(0, b[foe].hp - r.d); b.log.push(`${r.crit ? '💥' : '⚔️'} → ${r.d}`); } }
  }
  // Giảm CD cho cả 2
  ['my', 'en'].forEach(s => { for (let i = 0; i < 4; i++) if (b[s].cd[i] > 0) b[s].cd[i]--; });
  // Tick trạng thái
  statusTick(b[foe], b.log); statusTick(b[actor], b.log);
  // Kiểm tra kết thúc
  if (b[foe].hp <= 0) { b.over = true; b.winner = actor; b.log.push(`🏆 ${b[actor].def.n} THẮNG!`); return; }
  if (b[actor].hp <= 0) { b.over = true; b.winner = foe; b.log.push(`🏆 ${b[foe].def.n} THẮNG!`); return; }
  b.turn = foe; b.round++;
  // Bot tự đánh
  if (b.turn === 'en' && !b.over) {
    setTimeout(() => {
      if (b.over) return;
      const idx2 = botChoose(b);
      b.en.mp = Math.min(b.en.maxMp, b.en.mp + 8);
      const st2 = hasSt(b.en, 'stun') || hasSt(b.en, 'freeze');
      if (st2) b.log.push(`❄️ ${b.en.def.n} bị khống chế`);
      else useSkill(b, 'en', 'my', idx2);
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
