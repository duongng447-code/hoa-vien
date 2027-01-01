const { onCall } = require('firebase-functions/v2/https');
const admin = require('firebase-admin');
const { Chess } = require('chess.js');

admin.initializeApp();
const db = admin.database();

exports.finishGame = onCall(async (request) => {
  const uid = request.auth && request.auth.uid;
  if (!uid) throw new Error('unauthenticated');
  const roomId = request.data && request.data.roomId;
  if (!roomId) throw new Error('missing roomId');

  const roomSnap = await db.ref('rooms/' + roomId).get();
  const room = roomSnap.val();
  if (!room) throw new Error('room not found');
  if (room.status !== 'finished') throw new Error('room not finished');
  if (!room.result) throw new Error('missing result');
  if (room.host.uid !== uid && (!room.guest || room.guest.uid !== uid)) throw new Error('not a player');
  if (room.gameFinalized) return { ok: true, already: true };

  // Verify result with chess.js from moves
  const chess = new Chess();
  for (const san of (room.moves || [])) {
    try { chess.move(san); } catch (e) { throw new Error('invalid move history'); }
  }
  const isMate = chess.isCheckmate();
  const isDraw = chess.isDraw();
  let winner = room.result.winner;
  if (isMate) winner = chess.turn() === 'w' ? 'b' : 'w';
  else if (isDraw) winner = 'draw';

  // Compute Elo
  const hostUid = room.host.uid;
  const guestUid = room.guest && room.guest.uid;
  if (!guestUid) throw new Error('missing guest');
  const hostColor = room.hostColor;
  const hostScore = winner === 'draw' ? 0.5 : (winner === hostColor ? 1 : 0);
  const guestScore = 1 - hostScore;
  const K = 32;
  const hostEloSnap = await db.ref('users/' + hostUid + '/elo').get();
  const guestEloSnap = await db.ref('users/' + guestUid + '/elo').get();
  const hostEloBefore = hostEloSnap.val() || 1200;
  const guestEloBefore = guestEloSnap.val() || 1200;
  const expHost = 1 / (1 + Math.pow(10, (guestEloBefore - hostEloBefore) / 400));
  const expGuest = 1 - expHost;
  const hostDelta = Math.round(K * (hostScore - expHost));
  const guestDelta = Math.round(K * (guestScore - expGuest));
  const hostEloAfter = Math.max(100, hostEloBefore + hostDelta);
  const guestEloAfter = Math.max(100, guestEloBefore + guestDelta);

  await db.ref('users/' + hostUid + '/elo').set(hostEloAfter);
  await db.ref('users/' + guestUid + '/elo').set(guestEloAfter);

  const updateStats = async (uid, outcome) => {
    const ref = db.ref('users/' + uid + '/stats');
    const snap = await ref.get();
    const st = snap.val() || { games: 0, wins: 0, losses: 0, draws: 0 };
    st.games = (st.games || 0) + 1;
    if (outcome === 'win') st.wins = (st.wins || 0) + 1;
    else if (outcome === 'loss') st.losses = (st.losses || 0) + 1;
    else st.draws = (st.draws || 0) + 1;
    await ref.set(st);
    await db.ref('users/' + uid + '/lastGameAt').set(Date.now());
  };
  const hostOutcome = winner === 'draw' ? 'draw' : (winner === hostColor ? 'win' : 'loss');
  const guestOutcome = winner === 'draw' ? 'draw' : (winner !== hostColor ? 'win' : 'loss');
  await updateStats(hostUid, hostOutcome);
  await updateStats(guestUid, guestOutcome);

  await db.ref('games/' + roomId).set({
    roomId, mode: room.mode || 'online',
    white: hostColor === 'w' ? hostUid : guestUid,
    black: hostColor === 'b' ? hostUid : guestUid,
    whiteName: hostColor === 'w' ? room.host.name : room.guest.name,
    blackName: hostColor === 'b' ? room.host.name : room.guest.name,
    moves: room.moves || [], pgn: room.pgn || '',
    result: { winner, reason: room.result.reason || 'unknown' },
    timeControl: room.timeControl,
    eloBefore: { [hostUid]: hostEloBefore, [guestUid]: guestEloBefore },
    eloAfter: { [hostUid]: hostEloAfter, [guestUid]: guestEloAfter },
    startedAt: room.createdAt || Date.now(), endedAt: Date.now()
  });

  await db.ref('rooms/' + roomId + '/gameFinalized').set(true);

  return { ok: true, hostDelta, guestDelta, hostEloAfter, guestEloAfter };
});
