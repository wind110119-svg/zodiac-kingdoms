// 大島地圖的靜態底圖
import { W, H, landField } from './mapgen.js';
import { makeRng, makeNoise } from './rng.js';
import { tree, circle, shade, poly, fill, hipRoof, banner, rr } from './draw-util.js';
import { NATIONS, NEUTRAL_COLOR } from './data.js';

function contour(f, step = 1) { // marching squares → 平滑 Path2D
  const nx = Math.floor(W / step) + 1, ny = Math.floor(H / step) + 1, g = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) g.push(i === 0 || j === 0 || i === nx - 1 || j === ny - 1 ? Math.min(-0.01, f(i * step, j * step)) : f(i * step, j * step));
  const seg = new Map(), at = (i, j) => g[j * nx + i];
  const key = (e) => e.join(',');
  const pt = (e) => { const [i, j, d] = e, a = at(i, j), b = d ? at(i, j + 1) : at(i + 1, j), t = a / (a - b); return d ? [i * step, (j + t) * step] : [(i + t) * step, j * step]; };
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const c = (at(i, j) > 0) | ((at(i + 1, j) > 0) << 1) | ((at(i + 1, j + 1) > 0) << 2) | ((at(i, j + 1) > 0) << 3);
    const T = [i, j, 0], R = [i + 1, j, 1], B = [i, j + 1, 0], L = [i, j, 1];
    const m = { 1: [[L, T]], 2: [[T, R]], 3: [[L, R]], 4: [[R, B]], 5: [[L, T], [R, B]], 6: [[T, B]], 7: [[L, B]], 8: [[B, L]], 9: [[B, T]], 10: [[T, R], [B, L]], 11: [[B, R]], 12: [[R, L]], 13: [[R, T]], 14: [[T, L]] }[c];
    if (m) m.forEach(([a, b]) => seg.set(key(a), [a, b]));
  }
  const p = new Path2D(); let biggest = 0;
  while (seg.size) {
    const loop = []; let [k, s] = seg.entries().next().value;
    while (s) { loop.push(pt(s[0])); seg.delete(k); k = key(s[1]); s = seg.get(k); }
    if (loop.length < 8) continue; biggest = Math.max(biggest, loop.length);
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; const n = loop.length;
    let m = mid(loop[n - 1], loop[0]); p.moveTo(m[0], m[1]);
    for (let i = 0; i < n; i++) { m = mid(loop[i], loop[(i + 1) % n]); p.quadraticCurveTo(loop[i][0], loop[i][1], m[0], m[1]); }
    p.closePath();
  }
  return p;
}
function mountain(c, x, y, r, rnd, snow) {
  const h = r * 1.5, L = [x - r, y], T = [x + rnd.range(-0.15, 0.15) * r, y - h], R = [x + r * 1.05, y], M = [x + r * 0.2, y + r * 0.22];
  poly(c, [[x - r * 0.7, y + 0.2], [x + r * 1.6, y + r * 0.35], [x + r * 0.9, y - r * 0.25]]); fill(c, 'rgba(25,60,45,.22)');
  poly(c, [L, T, M]); fill(c, '#a9aea9'); poly(c, [R, T, M]); fill(c, '#6f7a7c');
  poly(c, [[x - r * 0.55, y - r * 0.18], [T[0] - r * 0.2, T[1] + h * 0.45], [x - r * 0.18, y - r * 0.1]]); fill(c, '#8f9793');
  if (snow) { poly(c, [T, [T[0] - r * 0.33, T[1] + h * 0.34], [T[0] - r * 0.12, T[1] + h * 0.27], [T[0] + r * 0.05, T[1] + h * 0.42], [T[0] + r * 0.2, T[1] + h * 0.28], [T[0] + r * 0.36, T[1] + h * 0.35]]); fill(c, '#f4f7f7'); }
}
function hill(c, x, y, r) {
  c.beginPath(); c.ellipse(x + r * 0.25, y + r * 0.1, r * 1.1, r * 0.42, 0, 0, 7); fill(c, 'rgba(40,70,30,.2)');
  c.beginPath(); c.moveTo(x - r, y + r * 0.15); c.quadraticCurveTo(x - r * 0.5, y - r * 1.05, x, y - r * 0.95); c.quadraticCurveTo(x + r * 0.55, y - r * 0.95, x + r, y + r * 0.15); c.quadraticCurveTo(x, y + r * 0.42, x - r, y + r * 0.15); fill(c, '#c0a05e');
  c.beginPath(); c.moveTo(x - r, y + r * 0.15); c.quadraticCurveTo(x - r * 0.5, y - r * 1.05, x, y - r * 0.95); c.quadraticCurveTo(x - r * 0.25, y - r * 0.3, x - r * 0.35, y + r * 0.28); fill(c, '#d8bd7c');
}
export function roadPath(pts, k = 1) {
  const p = new Path2D(); p.moveTo(pts[0][0] * k, pts[0][1] * k);
  for (let i = 1; i < pts.length - 1; i++) p.quadraticCurveTo(pts[i][0] * k, pts[i][1] * k, (pts[i][0] + pts[i + 1][0]) / 2 * k, (pts[i][1] + pts[i + 1][1]) / 2 * k);
  const e = pts[pts.length - 1]; p.lineTo(e[0] * k, e[1] * k); return p;
}
export const MAP_PX = 13;
export function paintMap(world, px = MAP_PX) {
  const cv = document.createElement('canvas'); cv.width = W * px; cv.height = H * px;
  const c = cv.getContext('2d'); c.scale(px, px);
  const land = landField(world.seed), rnd = makeRng(world.seed + 5), nz = makeNoise(world.seed + 9);
  c.fillStyle = '#4fb3bf'; c.fillRect(0, 0, W, H);
  c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 0.28; c.lineCap = 'round';
  for (let i = 0; i < 150; i++) { const x = rnd.range(1, W - 5), y = rnd.range(2, H - 2); if (land(x, y) > -0.16) continue; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 1, y - 0.8, x + 2, y); c.quadraticCurveTo(x + 3, y + 0.8, x + 4, y); c.stroke(); }
  const coast = contour(land);
  c.lineJoin = 'round';
  [[7.5, '#5fbfc8'], [4.6, '#79ced2'], [2.2, '#f3e3b5']].forEach(([w, col]) => { c.strokeStyle = col; c.lineWidth = w; c.stroke(coast); });
  c.fillStyle = '#9fcf66'; c.fill(coast);
  c.save(); c.clip(coast);
  // 色塊：城市周邊依地形上色
  const near = (x, y) => { let b = null, bd = 1e9; for (const t of world.cities) { const d = Math.hypot(t.x - x, t.y - y); if (d < bd) { bd = d; b = t; } } return [b, bd]; };
  const zone = (kind, reach) => (x, y) => { const [b, d] = near(x + (nz(x / 6, y / 6) - 0.5) * 9, y + (nz(x / 6 + 40, y / 6) - 0.5) * 9); return b.terr === kind ? reach - d : -1; };
  const soft = [['plain', '#b5d86c', 11], ['forest', '#7dbb63', 14], ['hill', '#c5c777', 13], ['coast', '#aad578', 9]];
  soft.forEach(([k, col, r]) => { c.fillStyle = col; c.fill(contour(zone(k, r))); });
  // 平原田畝
  world.cities.filter((t) => t.terr === 'plain').forEach((t) => { for (let i = 0; i < 9; i++) { const a = rnd.range(0, 6.28), d = rnd.range(5.5, 9.5), x = t.x + Math.cos(a) * d, y = t.y + Math.sin(a) * d; if (roadDist(world, x + 1.5, y + 1) < 2.1 || land(x, y) < 0.08) continue; const w = rnd.range(2.4, 3.6), h = 2.2, col = rnd.pick(['#e8c95a', '#dcb948', '#cfd46a']); c.fillStyle = 'rgba(80,90,30,.18)'; c.fillRect(x + 0.2, y + 0.25, w, h); c.fillStyle = col; c.fillRect(x, y, w, h); c.strokeStyle = 'rgba(140,105,20,.35)'; c.lineWidth = 0.16; for (let k = 0.45; k < h; k += 0.45) { c.beginPath(); c.moveTo(x, y + k); c.lineTo(x + w, y + k); c.stroke(); } } });
  c.restore();
  // 道路
  world.edges.forEach((e) => { const p = roadPath(e.pts); c.lineCap = 'round'; c.strokeStyle = 'rgba(110,95,45,.35)'; c.lineWidth = 1.5; c.stroke(p); c.strokeStyle = '#ecd6a0'; c.lineWidth = 1.05; c.stroke(p); });
  // 立體地物，由上往下畫
  const items = [], ok = (x, y, rd, cd) => land(x, y) > 0.05 && roadDist(world, x, y) > rd && near(x, y)[1] > cd;
  const add = (x, y, f) => items.push({ y, f: () => f(x, y) });
  // 被擋住的兩城之間是高山
  world.blocked.forEach(([a, b]) => { const A = world.cities[a], B = world.cities[b], mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2, L = Math.hypot(A.x - B.x, A.y - B.y), nx = -(B.y - A.y) / L, ny = (B.x - A.x) / L; for (let k = -8; k <= 8; k++) { const x = mx + nx * k * 1.7 + rnd.range(-1, 1), y = my + ny * k * 1.7 + rnd.range(-1, 1); if (ok(x, y - 1, 2.6, 6)) { const r = rnd.range(1.9, 3.1); add(x, y, (X, Y) => mountain(c, X, Y, r, rnd, r > 2.4)); } } });
  for (let i = 0; i < 900; i++) {
    const x = rnd.range(3, W - 3), y = rnd.range(4, H - 3), [b, d] = near(x, y);
    if (land(x, y) < 0.05) continue;
    if (d > 9.5 && nz(x / 7, y / 7, 2) > 0.56 && ok(x, y - 1, 2.8, 7) && !items.some((t) => t.m && Math.hypot(t.x - x, t.y - y) < 1.9)) { const r = rnd.range(1.6, 2.9); items.push({ m: 1, x, y, f: () => mountain(c, x, y, r, rnd, r > 2.4) }); continue; }
    if (b.terr === 'hill' && d < 13 && ok(x, y - 0.5, 1.8, 4.6) && rnd.next() < 0.6) { const r = rnd.range(1.2, 2); add(x, y, (X, Y) => hill(c, X, Y, r)); continue; }
    if (ok(x, y, 1.3, 4) && (b.terr === 'forest' ? d < 14 : nz(x / 5 + 9, y / 5, 2) > 0.62)) { const n = b.terr === 'forest' ? 3 : 1; for (let k = 0; k < n; k++) { const X = x + rnd.range(-1.6, 1.6), Y = y + rnd.range(-1.3, 1.3), r = rnd.range(0.55, 0.95), kd = rnd.next() < 0.6 ? 1 : 0; if (ok(X, Y, 1.3, 3.6)) add(X, Y, () => tree(c, X, Y, r, kd)); } }
  }
  world.edges.forEach((e) => { if (e.terr === 'plain') return; for (let i = 3; i < 14; i++) for (const s of [-1, 1]) { const p = e.pts[i], q = e.pts[i + 1], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, o = rnd.range(1.6, 3.2) * s, x = p[0] - (q[1] - p[1]) / L * o, y = p[1] + (q[0] - p[0]) / L * o; if (!ok(x, y, 1.3, 4)) continue; if (e.terr === 'forest') { const r = rnd.range(0.6, 1), k = rnd.next() < 0.6 ? 1 : 0; add(x, y, () => tree(c, x, y, r, k)); } else if (i % 2) { const r = rnd.range(1.1, 1.6); if (roadDist(world, x, y) > 1.7) add(x, y, () => hill(c, x, y, r)); } } });
  items.sort((a, b) => a.y - b.y).forEach((t) => t.f());
  return cv;
}
function roadDist(world, x, y) { let m = 1e9; for (const e of world.edges) for (let i = 0; i < e.pts.length - 1; i++) { const [ax, ay] = e.pts[i], [bx, by] = e.pts[i + 1], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))), d = (x - ax - dx * t) ** 2 + (y - ay - dy * t) ** 2; if (d < m) m = d; } return Math.sqrt(m); }

// 地圖上的城市標記；s 為螢幕縮放（1 單位 = s px）
export function drawCityMark(c, x, y, o) {
  const { nation, lvl = 1, name, capital, hub, k = 1, selected, mark } = o, col = nation ? NATIONS[nation].color : NEUTRAL_COLOR, dark = nation ? NATIONS[nation].dark : '#4f565c';
  c.save(); c.translate(x, y); c.scale(k, k);
  const w = 30 + lvl * 4, h = 17 + lvl * 2.2;
  if (selected) { c.beginPath(); c.ellipse(0, 3, w * 0.86, h * 1.05, 0, 0, 7); c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke(); c.strokeStyle = '#c8402f'; c.lineWidth = 1.4; c.stroke(); }
  rr(c, -w / 2 + 3, -h / 2 + 5, w, h + 5, 4); fill(c, 'rgba(22,48,38,.3)');
  rr(c, -w / 2, -h / 2, w, h + 6, 3); fill(c, '#8d8478'); rr(c, -w / 2, -h / 2, w, h, 3); fill(c, '#d3cabb'); rr(c, -w / 2 + 3, -h / 2 + 3, w - 6, h - 5, 2); fill(c, '#cdb98a');
  const roofs = lvl + 2; for (let i = 0; i < roofs; i++) { const rx = -w / 2 + 6 + (i % 3) * (w - 18) / 2.2, ry = -h / 2 + 4 + Math.floor(i / 3) * 6; c.fillStyle = shade(col, -0.05 - (i % 2) * 0.15); c.fillRect(rx, ry, 7, 4); }
  c.fillStyle = '#b9ae9d'; for (let i = 0; i < Math.floor(w / 6); i++) c.fillRect(-w / 2 + 1 + i * 6, h / 2 - 2.5, 3.6, 3);
  if (capital) hipRoof(c, -10, -h / 2 - 9, 20, 10, '#c9573d', { front: 5, eave: 2, up: 2, gold: 1, noShadow: 1 }); else hipRoof(c, -7, -h / 2 - 5, 14, 7, '#66727c', { front: 4, eave: 1.6, up: 1.6, noShadow: 1 });
  c.fillStyle = '#4b2f22'; c.beginPath(); c.arc(0, h / 2 + 3, 3, Math.PI, 0); c.fillRect(-3, h / 2 + 3, 6, 3); c.fill();
  banner(c, w / 2 - 1, h / 2, 15, nation ? NATIONS[nation].ch : '', col, dark);
  c.font = '12.5px Zodiac,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; const tw = c.measureText(name).width + 14 + (hub ? 13 : 0);
  rr(c, -tw / 2, h / 2 + 9, tw, 18, 9); fill(c, 'rgba(23,38,60,.9)'); c.fillStyle = '#fff'; c.fillText(name, hub ? 6 : 0, h / 2 + 18.5);
  if (hub) { c.save(); c.translate(-tw / 2 + 11, h / 2 + 18); c.rotate(0.785); c.fillStyle = '#f0b934'; c.fillRect(-3.6, -3.6, 7.2, 7.2); c.restore(); }
  if (mark) { circle(c, -w / 2, -h / 2 - 4, 8, '#c8402f'); c.fillStyle = '#fff'; c.font = '12px Zodiac'; c.fillText(mark, -w / 2, -h / 2 - 3.5); }
  c.restore();
}
export function drawArmyMark(c, x, y, nation, n, k = 1, dirX = 1) {
  const N = NATIONS[nation]; c.save(); c.translate(x, y); c.scale(k, k);
  c.beginPath(); c.ellipse(1, 3, 15, 5, 0, 0, 7); fill(c, 'rgba(22,48,38,.3)');
  for (let i = 0; i < 5; i++) { const X = -10 + i * 5, Y = i % 2 ? 1 : -2; circle(c, X, Y, 2.9, N.dark); circle(c, X, Y - 3.8, 2.3, '#f3d3ae'); c.strokeStyle = '#5b4630'; c.lineWidth = 1; c.beginPath(); c.moveTo(X + 2.6, Y + 2); c.lineTo(X + 2.6, Y - 9); c.stroke(); }
  banner(c, 11 * dirX, 2, 14, N.ch, N.color, N.dark);
  c.font = '11px Zodiac,sans-serif'; const t = String(n), tw = c.measureText(t).width + 10; rr(c, -tw / 2, 6, tw, 14, 7); fill(c, N.dark); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, 0, 13.5);
  c.restore();
}
export function drawCart(c, x, y, k = 1) {
  c.save(); c.translate(x, y); c.scale(k, k); c.beginPath(); c.ellipse(1, 4, 9, 3, 0, 0, 7); fill(c, 'rgba(22,48,38,.3)');
  rr(c, -7, -4, 11, 6, 1.5); fill(c, '#a8703a'); rr(c, -6, -8, 9, 5, 2); fill(c, '#f1e3c2'); circle(c, -4, 3, 2.6, '#5b3a20'); circle(c, 2, 3, 2.6, '#5b3a20'); circle(c, 8, 0, 2.6, '#7b5a3a'); c.restore();
}
