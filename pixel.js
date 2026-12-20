// pixel.js — Pixel art procedural 12x12 cho pet, cây, công trình, nhân vật
const B = {
  beast:["000000000000","010000000010","011100001110","012211112210","012262226210","012222222210","001222222100","001222222100","000112211000","000010010000","000000000000","000000000000"],
  bird:["000010010000","000111111000","001222222100","012226222210","012222222210","001222222100","000112211000","000011100000","000010100000","000000000000","000000000000","000000000000"],
  dragon:["010000000010","011000001100","001100011000","001222221000","001266221000","001222221000","000122210000","000122210000","000012100000","000011100000","000010100000","000000000000"],
  bug:["000100100000","001110111000","001222222100","000122221000","000122221000","001222222100","001110111000","000100100000","000000000000","000000000000","000000000000","000000000000"],
  slime:["000000000000","000011110000","000122221000","001222222100","012226222210","012222222210","012222222210","001222222100","000111111000","000000000000","000000000000","000000000000"],
  fish:["000000000000","000011100000","000122210000","001222221100","012226221210","001222221100","000122210000","000011100000","000000000000","000000000000","000000000000","000000000000"],
  plant:["000030300000","000333330000","001222221000","012222222100","012226222100","012222222100","001222221000","000122210000","000112110000","000010100000","000000000000","000000000000"],
  turtle:["000022200000","000233320000","001222221000","012222222100","012226222100","001222221000","000122210000","000011100000","000000000000","000000000000","000000000000","000000000000"],
  human:["000011100000","000122210000","001222221000","001226221000","001222221000","000122210000","000122210000","001222221000","000100100000","000100100000","000000000000","000000000000"]
};
const PAL = { '1':'#141414','2':'#ffffff','3':'#ffffff','4':'#ffffff','5':'#ffffff','6':'#e53935' };
function paint(cv, rows, pal, size) {
  cv.width = cv.height = 12; const x = cv.getContext('2d'); x.imageSmoothingEnabled = false;
  for (let y = 0; y < 12; y++) for (let i = 0; i < 12; i++) {
    const ch = (rows[y] || '000000000000')[i]; if (!ch || ch === '0') continue;
    x.fillStyle = pal[ch] || '#fff'; x.fillRect(i, y, 1, 1);
  }
  cv.style.width = cv.style.height = (size || 36) + 'px';
  cv.style.imageRendering = 'pixelated'; cv.className = 'pix';
  return cv;
}
export function petCanvas(pet, size = 40) {
  const cv = document.createElement('canvas');
  const col = pet.co || ['#8d6e63','#c8a98a','#5d4037'];
  return paint(cv, B[pet.b] || B.beast, { '1':'#141414','2':col[0],'3':col[1],'4':col[2],'5':'#fff','6':'#e53935' }, size);
}
export function playerCanvas(size = 44) {
  const cv = document.createElement('canvas');
  return paint(cv, B.human, { '1':'#141414','2':'#f0c27a','3':'#fff2cc','4':'#c68b3c','5':'#fff','6':'#2b2b2b' }, size);
}
export function cropCanvas(c, prog, size = 56) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 16;
  const x = cv.getContext('2d'); x.imageSmoothingEnabled = false;
  x.fillStyle = '#6b4423'; x.fillRect(4, 14, 8, 2);
  const h = Math.max(2, Math.round(prog * 11));
  x.fillStyle = '#3fae4a'; x.fillRect(7, 15 - h, 2, h);
  if (prog > .25) { x.fillStyle = '#5fd068'; x.fillRect(4, 14 - h + 1, 3, 2); x.fillRect(9, 14 - h + 2, 3, 2); }
  if (prog > .55) { x.fillStyle = '#2e7d32'; x.fillRect(5, 14 - h + 4, 2, 2); x.fillRect(9, 14 - h + 5, 2, 2); }
  if (prog >= .99) { x.fillStyle = c.c; x.fillRect(6, 12 - h, 4, 4); x.fillStyle = '#ffffff55'; x.fillRect(7, 13 - h, 1, 1); }
  cv.style.width = cv.style.height = size + 'px'; cv.style.imageRendering = 'pixelated';
  return cv;
}
export function bldCanvas(kind, size = 44) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 16;
  const x = cv.getContext('2d'); x.imageSmoothingEnabled = false;
  const R = (c, a, b, w, h) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
  if (kind === 'shop') { R('#8d5524', 3, 8, 10, 7); R('#c0392b', 2, 5, 12, 3); R('#f4c542', 7, 10, 2, 5); R('#ffffff', 5, 6, 6, 2); }
  else if (kind === 'wh') { R('#795548', 3, 7, 10, 8); R('#5d4037', 2, 5, 12, 2); R('#f4c542', 7, 10, 2, 3); R('#d9a441', 5, 10, 6, 2); }
  else if (kind === 'mis') { R('#8d6e63', 4, 6, 8, 9); R('#ffffff', 5, 7, 6, 6); R('#3fae4a', 6, 9, 4, 1); R('#3fae4a', 6, 11, 3, 1); }
  else if (kind === 'fr') { R('#3fae4a', 4, 6, 8, 9); R('#2e7d32', 4, 6, 8, 1); R('#fff', 6, 8, 2, 2); R('#fff', 9, 8, 2, 2); R('#fff', 6, 11, 5, 2); }
  else if (kind === 'chat') { R('#2f7d3d', 3, 6, 10, 7); R('#1b4d26', 3, 13, 2, 2); R('#fff', 5, 8, 6, 1); R('#fff', 5, 10, 4, 1); }
  else { R('#8d5524', 3, 8, 10, 7); R('#c0392b', 2, 5, 12, 3); R('#f4c542', 7, 10, 2, 5); }
  cv.style.width = cv.style.height = size + 'px'; cv.style.imageRendering = 'pixelated';
  return cv;
}
export function pixelParticle(host, col) {
  if (!host) return;
  for (let i = 0; i < 10; i++) {
    const d = document.createElement('span'); d.className = 'pxp';
    d.style.left = (Math.random() * 100) + '%'; d.style.top = (Math.random() * 100) + '%';
    d.style.background = col || '#ffd54a';
    d.style.animationDelay = (-Math.random() * .5) + 's';
    host.appendChild(d); setTimeout(() => d.remove(), 900);
  }
}
