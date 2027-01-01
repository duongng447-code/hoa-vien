import { ref, set, get, update, push, onValue, onDisconnect, remove, runTransaction, serverTimestamp, query, orderByChild, limitToLast, equalTo } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js';
import { Chess } from 'https://cdn.jsdelivr.net/npm/chess.js@1.0.0-beta.6/+esm';

let db, uid, myProfile;
const listeners = [];

export function init(database, currentUid, profile) { db = database; uid = currentUid; myProfile = profile; }

export function presence() {
  const pRef = ref(db, 'presence/' + uid);
  set(pRef, { online: true, ts: Date.now() });
  onDisconnect(pRef).set({ online: false, ts: Date.now() });
}

export function generateRoomId() {
  return 'R' + Math.random().toString(36).slice(2, 7).toUpperCase();
}

export async function createRoom({ timeControl = { initial: 300, increment: 0 }, color = 'w', mode = 'online' }) {
  const roomId = generateRoomId();
  const room = {
    id: roomId, mode, status: 'waiting',
    host: { uid, name: myProfile.name, elo: myProfile.elo, avatar: myProfile.avatar || '', avatarColor: myProfile.avatarColor || '#4ade80' },
    guest: null, hostColor: color,
    fen: new Chess().fen(), moves: [], pgn: '', turn: 'w',
    clocks: { w: timeControl.initial * 1000, b: timeControl.initial * 1000 },
    timeControl, lastMoveAt: Date.now(),
    result: null, drawOffer: null,
    chat: {}, createdAt: Date.now(),
  };
  await set(ref(db, 'rooms/' + roomId), room);
  return roomId;
}

export async function joinRoom(roomId) {
  roomId = roomId.toUpperCase().trim();
  const roomRef = ref(db, 'rooms/' + roomId);
  let joined = false;
  await runTransaction(roomRef, (room) => {
    if (!room) throw new Error('Không tìm thấy phòng');
    if (room.status !== 'waiting') throw new Error('Phòng đã bắt đầu hoặc đã kết thúc');
    if (room.host.uid === uid) { joined = true; return room; }
    room.guest = { uid, name: myProfile.name, elo: myProfile.elo, avatar: myProfile.avatar || '', avatarColor: myProfile.avatarColor || '#4ade80' };
    room.status = 'playing';
    room.lastMoveAt = Date.now();
    joined = true;
    return room;
  });
  if (!joined) throw new Error('Không thể vào phòng');
  return roomId;
}

export function listenRoom(roomId, cb) {
  const r = ref(db, 'rooms/' + roomId);
  const un = onValue(r, (snap) => cb(snap.val(), snap.key));
  listeners.push(un);
  return un;
}

export function clearListeners() { listeners.forEach(u => u()); listeners.length = 0; }

export async function makeMove(roomId, move) {
  const roomRef = ref(db, 'rooms/' + roomId);
  let ok = false, err = null;
  await runTransaction(roomRef, (room) => {
    if (!room) { err = 'Phòng không tồn tại'; return room; }
    if (room.status !== 'playing') { err = 'Trận đấu đã kết thúc'; return room; }
    const myColor = room.host.uid === uid ? room.hostColor : (room.hostColor === 'w' ? 'b' : 'w');
    if (room.turn !== myColor) { err = 'Chưa đến lượt bạn'; return room; }
    const chess = new Chess(room.fen);
    let m = null;
    try { m = chess.move({ from: move.from, to: move.to, promotion: move.promotion || 'q' }); } catch (e) { m = null; }
    if (!m) { err = 'Nước đi không hợp lệ'; return room; }
    const now = Date.now();
    const elapsed = Math.max(0, now - room.lastMoveAt);
    const inc = (room.timeControl && room.timeControl.increment) || 0;
    const clocks = { ...room.clocks };
    clocks[myColor] = Math.max(0, (clocks[myColor] || 0) - elapsed) + inc * 1000;
    room.fen = chess.fen();
    room.pgn = chess.pgn();
    room.moves = [...(room.moves || []), m.san];
    room.turn = chess.turn();
    room.lastMoveAt = now;
    room.clocks = clocks;
    room.drawOffer = null;
    if (chess.isCheckmate()) {
      room.status = 'finished';
      room.result = { winner: chess.turn() === 'w' ? 'b' : 'w', reason: 'checkmate' };
      room.endedAt = now;
    } else if (chess.isDraw()) {
      room.status = 'finished';
      room.result = { winner: 'draw', reason: chess.isStalemate() ? 'stalemate' : 'draw' };
      room.endedAt = now;
    }
    ok = true;
    return room;
  });
  if (!ok && err) throw new Error(err);
  return true;
}

export async function resign(roomId) {
  const roomRef = ref(db, 'rooms/' + roomId);
  await runTransaction(roomRef, (room) => {
    if (!room || room.status !== 'playing') return room;
    const myColor = room.host.uid === uid ? room.hostColor : (room.hostColor === 'w' ? 'b' : 'w');
    room.status = 'finished';
    room.result = { winner: myColor === 'w' ? 'b' : 'w', reason: 'resign' };
    room.endedAt = Date.now();
    return room;
  });
}

export async function offerDraw(roomId) {
  await update(ref(db, 'rooms/' + roomId), { drawOffer: uid });
}

export async function acceptDraw(roomId) {
  const roomRef = ref(db, 'rooms/' + roomId);
  await runTransaction(roomRef, (room) => {
    if (!room || room.status !== 'playing') return room;
    if (!room.drawOffer || room.drawOffer === uid) return room;
    room.status = 'finished';
    room.result = { winner: 'draw', reason: 'agreement' };
    room.endedAt = Date.now();
    return room;
  });
}

export async function timeoutLoss(roomId, loserColor) {
  const roomRef = ref(db, 'rooms/' + roomId);
  await runTransaction(roomRef, (room) => {
    if (!room || room.status !== 'playing') return room;
    room.status = 'finished';
    room.result = { winner: loserColor === 'w' ? 'b' : 'w', reason: 'timeout' };
    room.endedAt = Date.now();
    return room;
  });
}

export function sendChat(roomId, text) {
  const cRef = push(ref(db, 'rooms/' + roomId + '/chat'));
  return set(cRef, { uid, name: myProfile.name, text: String(text).slice(0, 200), ts: Date.now() });
}

export async function startMatchmaking(timeControl) {
  await set(ref(db, 'matchmaking/' + uid), {
    uid, name: myProfile.name, elo: myProfile.elo || 1200,
    timeControl, ts: Date.now()
  });
}

export async function cancelMatchmaking() {
  await remove(ref(db, 'matchmaking/' + uid));
}

export function listenMatchmaking(cb) {
  const r = ref(db, 'matchmaking');
  const un = onValue(r, snap => cb(snap.val() || {}));
  listeners.push(un);
  return un;
}

export async function tryClaimMatch(timeControl) {
  const snap = await get(ref(db, 'matchmaking'));
  const all = snap.val() || {};
  const my = all[uid]; if (!my) return null;
  const candidates = Object.values(all).filter(o =>
    o.uid !== uid &&
    o.timeControl && o.timeControl.initial === timeControl.initial &&
    Math.abs((o.elo || 1200) - (my.elo || 1200)) <= 300
  ).sort((a, b) => Math.abs(a.elo - my.elo) - Math.abs(b.elo - my.elo));
  for (const opp of candidates) {
    // Try to claim opponent atomically
    let claimed = false;
    await runTransaction(ref(db, 'matchmaking/' + opp.uid), (val) => {
      if (val === null) return null;
      claimed = true;
      return null;
    });
    if (claimed) {
      await remove(ref(db, 'matchmaking/' + uid));
      const roomId = generateRoomId();
      const hostColor = Math.random() < 0.5 ? 'w' : 'b';
      const room = {
        id: roomId, mode: 'online', status: 'playing',
        host: { uid, name: myProfile.name, elo: myProfile.elo || 1200, avatar: myProfile.avatar || '', avatarColor: myProfile.avatarColor || '#4ade80' },
        guest: { uid: opp.uid, name: opp.name, elo: opp.elo || 1200, avatar: '', avatarColor: '#4ade80' },
        hostColor,
        fen: new Chess().fen(), moves: [], pgn: '', turn: 'w',
        clocks: { w: timeControl.initial * 1000, b: timeControl.initial * 1000 },
        timeControl, lastMoveAt: Date.now(),
        result: null, drawOffer: null, chat: {}, createdAt: Date.now(),
      };
      await set(ref(db, 'rooms/' + roomId), room);
      return roomId;
    }
  }
  return null;
}

export function listenIncomingMatches(cb) {
  const r = ref(db, 'rooms');
  const un = onValue(r, snap => {
    const all = snap.val() || {};
    for (const id in all) {
      const rm = all[id];
      if (rm && rm.guest && rm.guest.uid === uid && rm.status === 'playing') { cb(id, rm); return; }
    }
  });
  listeners.push(un);
  return un;
}

export async function sendFriendRequest(username) {
  const snap = await get(ref(db, 'usernames/' + username.toLowerCase()));
  if (!snap.exists()) throw new Error('Không tìm thấy người chơi');
  const targetUid = snap.val();
  if (targetUid === uid) throw new Error('Không thể kết bạn với chính mình');
  await set(ref(db, `friendRequests/${targetUid}/${uid}`), { from: uid, name: myProfile.name, ts: Date.now() });
}

export async function acceptFriendRequest(fromUid) {
  await update(ref(db, `users/${uid}/friends/${fromUid}`), { since: Date.now() });
  await update(ref(db, `users/${fromUid}/friends/${uid}`), { since: Date.now() });
  await remove(ref(db, `friendRequests/${uid}/${fromUid}`));
}

export async function rejectFriendRequest(fromUid) {
  await remove(ref(db, `friendRequests/${uid}/${fromUid}`));
}

export async function inviteFriend(friendUid, roomId) {
  await set(ref(db, `invites/${friendUid}/${roomId}`), { from: uid, name: myProfile.name, roomId, ts: Date.now() });
}

export async function removeInvite(roomId) {
  await remove(ref(db, `invites/${uid}/${roomId}`));
}

export async function saveGameResult(roomId, result, eloBefore, eloAfter, room) {
  const gameRef = ref(db, 'games/' + roomId);
  await set(gameRef, {
    roomId, mode: room.mode || 'online',
    white: room.hostColor === 'w' ? room.host.uid : (room.guest && room.guest.uid),
    black: room.hostColor === 'b' ? room.host.uid : (room.guest && room.guest.uid),
    whiteName: room.hostColor === 'w' ? room.host.name : (room.guest && room.guest.name),
    blackName: room.hostColor === 'b' ? room.host.name : (room.guest && room.guest.name),
    moves: room.moves || [], pgn: room.pgn || '', result,
    timeControl: room.timeControl, eloBefore, eloAfter,
    startedAt: room.createdAt || Date.now(), endedAt: Date.now()
  });
}
