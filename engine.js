// Engine cờ vua minimax alpha-beta tự viết (dùng chess.js để sinh nước hợp lệ)
import { Chess } from 'https://cdn.jsdelivr.net/npm/chess.js@1.0.0-beta.6/+esm';

const VALUES = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };

// Piece-square tables (white perspective; mirror for black)
const PST = {
  p: [0,0,0,0,0,0,0,0, 50,50,50,50,50,50,50,50, 10,10,20,30,30,20,10,10, 5,5,10,25,25,10,5,5, 0,0,0,20,20,0,0,0, 5,-5,-10,0,0,-10,-5,5, 5,10,10,-20,-20,10,10,5, 0,0,0,0,0,0,0,0],
  n: [-50,-40,-30,-30,-30,-30,-40,-50, -40,-20,0,0,0,0,-20,-40, -30,0,10,15,15,10,0,-30, -30,5,15,20,20,15,5,-30, -30,0,15,20,20,15,0,-30, -30,5,10,15,15,10,5,-30, -40,-20,0,5,5,0,-20,-40, -50,-40,-30,-30,-30,-30,-40,-50],
  b: [-20,-10,-10,-10,-10,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,10,10,5,0,-10, -10,5,5,10,10,5,5,-10, -10,0,10,10,10,10,0,-10, -10,10,10,10,10,10,10,-10, -10,5,0,0,0,0,5,-10, -20,-10,-10,-10,-10,-10,-10,-20],
  r: [0,0,0,0,0,0,0,0, 5,10,10,10,10,10,10,5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, 0,0,0,5,5,0,0,0],
  q: [-20,-10,-10,-5,-5,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,5,5,5,0,-10, -5,0,5,5,5,5,0,-5, 0,0,5,5,5,5,0,-5, -10,5,5,5,5,5,0,-10, -10,0,5,0,0,0,0,-10, -20,-10,-10,-5,-5,-10,-10,-20],
  k: [-30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -20,-30,-30,-40,-40,-30,-30,-20, -10,-20,-20,-20,-20,-20,-20,-10, 20,20,0,0,0,0,20,20, 20,30,10,0,0,10,30,20],
};

function mirror(sq) { // sq 0..63 from white; mirror index
  const f = sq % 8, r = Math.floor(sq / 8);
  return (7 - r) * 8 + f;
}

export function evaluate(chess) {
  if (chess.isCheckmate()) return chess.turn() === 'w' ? -99999 : 99999;
  if (chess.isDraw() || chess.isStalemate()) return 0;
  let score = 0;
  const board = chess.board();
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
    const p = board[r][f]; if (!p) continue;
    const idx = r * 8 + f;
    const val = VALUES[p.type];
    const pst = PST[p.type] ? PST[p.type][p.color === 'w' ? idx : mirror(idx)] : 0;
    score += (p.color === 'w' ? 1 : -1) * (val + pst);
  }
  // mobility
  const mobility = chess.moves().length;
  score += (chess.turn() === 'w' ? 1 : -1) * mobility * 2;
  return score;
}

function orderMoves(moves) {
  return moves.sort((a, b) => {
    const av = (a.captured ? VALUES[a.captured] * 10 - VALUES[a.piece] : 0) + (a.promotion ? 800 : 0);
    const bv = (b.captured ? VALUES[b.captured] * 10 - VALUES[b.piece] : 0) + (b.promotion ? 800 : 0);
    return bv - av;
  });
}

function quiesce(chess, alpha, beta, deadline) {
  if (performance.now() > deadline) throw new Error('timeout');
  const stand = evaluate(chess) * (chess.turn() === 'w' ? 1 : -1);
  if (stand >= beta) return beta;
  if (alpha < stand) alpha = stand;
  const moves = chess.moves({ verbose: true }).filter(m => m.captured || m.promotion);
  orderMoves(moves);
  for (const m of moves) {
    chess.move(m);
    const score = -quiesce(chess, -beta, -alpha, deadline);
    chess.undo();
    if (score >= beta) return beta;
    if (score > alpha) alpha = score;
  }
  return alpha;
}

function negamax(chess, depth, alpha, beta, deadline) {
  if (performance.now() > deadline) throw new Error('timeout');
  if (depth === 0) return quiesce(chess, alpha, beta, deadline);
  const moves = chess.moves({ verbose: true });
  if (moves.length === 0) {
    if (chess.inCheck()) return -99999 - depth;
    return 0;
  }
  orderMoves(moves);
  let best = -Infinity;
  for (const m of moves) {
    chess.move(m);
    const score = -negamax(chess, depth - 1, -beta, -alpha, deadline);
    chess.undo();
    if (score > best) best = score;
    if (best > alpha) alpha = best;
    if (alpha >= beta) break;
  }
  return best;
}

function rootSearch(chess, depth, deadline) {
  const moves = chess.moves({ verbose: true });
  if (!moves.length) return null;
  orderMoves(moves);
  let bestMove = moves[0], bestScore = -Infinity;
  for (const m of moves) {
    chess.move(m);
    let score;
    try {
      score = -negamax(chess, depth - 1, -Infinity, Infinity, deadline);
    } catch (e) {
      chess.undo();
      if (e.message === 'timeout') break;
      throw e;
    }
    chess.undo();
    if (score > bestScore) { bestScore = score; bestMove = m; }
  }
  return { move: bestMove, score: bestScore };
}

// level 1..6
const LEVELS = {
  1: { depth: 1, time: 250, noise: 120 },
  2: { depth: 2, time: 500, noise: 60 },
  3: { depth: 3, time: 900, noise: 25 },
  4: { depth: 3, time: 1600, noise: 8 },
  5: { depth: 4, time: 2600, noise: 0 },
  6: { depth: 4, time: 3800, noise: 0 },
};

export async function findBestMove(fen, level = 3) {
  const cfg = LEVELS[level] || LEVELS[3];
  // Yield UI before heavy compute
  await new Promise(r => setTimeout(r, 30));
  const chess = new Chess(fen);
  const deadline = performance.now() + cfg.time;
  const moves = chess.moves({ verbose: true });
  if (!moves.length) return null;

  // Level 1: evaluate each move with shallow search + noise
  if (level === 1) {
    let best = moves[0], bestScore = -Infinity;
    for (const m of moves) {
      chess.move(m);
      let s = -evaluate(chess);
      chess.undo();
      s += (Math.random() - 0.5) * cfg.noise;
      if (s > bestScore) { bestScore = s; best = m; }
    }
    return { from: best.from, to: best.to, promotion: best.promotion || 'q' };
  }

  let best = null;
  for (let d = 1; d <= cfg.depth; d++) {
    try {
      const res = rootSearch(chess, d, deadline);
      if (res) best = res.move;
    } catch (e) {
      if (e.message === 'timeout') break;
      throw e;
    }
  }
  if (!best) best = moves[Math.floor(Math.random() * moves.length)];
  return { from: best.from, to: best.to, promotion: best.promotion || 'q' };
}
