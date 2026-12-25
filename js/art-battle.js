// 攻城與野戰場景
import { rr, fill, circle, shade, poly, hipRoof, banner, tree, rock } from './draw-util.js';
import { NATIONS, NEUTRAL_COLOR } from './data.js';
import { makeRng } from './rng.js';
const NEU = { color: NEUTRAL_COLOR, dark: '#4f565c', ch: '' };
const SKIN = { ox: '#a9744c', tiger: '#f0a03c', horse: '#b0713f', rooster: '#fbf0d8', pig: '#f5b0b8' };
export function soldier(c, x, y, t, nat, dir, k = 1, bob = 0) {
  const N = nat ? NATIONS[nat] : NEU, f = SKIN[nat] || '#e6c29b'; c.save(); c.translate(x, y); c.scale(k * dir, k);
  c.beginPath(); c.ellipse(1, 1, t === 'cav' ? 11 : 7, 2.8, 0, 0, 7); fill(c, 'rgba(30,50,30,.28)'); c.translate(0, -bob);
  if (t === 'cav') { rr(c, -9, -11, 17, 7, 3.4); fill(c, '#7a4e2e'); poly(c, [[6, -9], [10, -17], [14, -15], [12, -12], [8, -6]]); fill(c, '#7a4e2e'); c.fillStyle = '#54341d'; [-8, -4, 3, 6].forEach((a, i) => c.fillRect(a, -5, 2.4, 5 + (i % 2 ? bob * 0.6 : 0))); rr(c, -4, -14, 8, 4, 1); fill(c, N.dark); c.translate(-0.5, -11); }
  rr(c, -4.5, -10, 9, 9.5, 2.6); fill(c, N.color); c.fillStyle = N.dark; c.fillRect(-4.5, -4.5, 9, 2);
  circle(c, 0, -13, 4.6, f);
  if (nat === 'ox') { c.strokeStyle = '#f3e6c8'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-4, -15); c.quadraticCurveTo(-7, -16, -6.5, -19.5); c.moveTo(4, -15); c.quadraticCurveTo(7, -16, 6.5, -19.5); c.stroke(); }
  else if (nat === 'tiger') { circle(c, -3.6, -16.8, 1.9, f); circle(c, 3.6, -16.8, 1.9, f); c.strokeStyle = '#3a2a26'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, -17); c.lineTo(0, -15); c.stroke(); }
  else if (nat === 'horse') { poly(c, [[-3.8, -15.5], [-3.6, -20], [-1, -16.6]]); fill(c, f); poly(c, [[3.8, -15.5], [3.6, -20], [1, -16.6]]); fill(c, f); }
  else if (nat === 'rooster') { circle(c, -1.8, -18, 1.8, '#d93a35'); circle(c, 1.2, -18.6, 1.9, '#d93a35'); poly(c, [[3.6, -14], [7.4, -12.6], [3.8, -11.4]]); fill(c, '#f2ac2e'); }
  else if (nat === 'pig') { poly(c, [[-4, -15], [-5, -19], [-0.8, -17]]); fill(c, f); poly(c, [[4, -15], [5, -19], [0.8, -17]]); fill(c, f); c.beginPath(); c.ellipse(2, -12, 2.2, 1.6, 0, 0, 7); fill(c, '#e08a96'); }
  if (nat !== 'rooster') { c.beginPath(); c.arc(0, -14, 4.7, Math.PI, 0); fill(c, N.dark); }
  circle(c, 1.8, -13, 0.8, '#2a2024');
  if (t === 'inf') { rr(c, 2.4, -9.5, 6, 8.4, 2); fill(c, N.dark); circle(c, 5.4, -5.4, 1.5, '#f0c446'); c.strokeStyle = '#8d6239'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-5, 0); c.lineTo(-5, -21); c.stroke(); poly(c, [[-6.6, -20], [-5, -25], [-3.4, -20]]); fill(c, '#dbe2e6'); }
  else if (t === 'arc') { c.strokeStyle = '#8d5a2c'; c.lineWidth = 1.7; c.beginPath(); c.arc(3, -8, 7, -1.25, 1.25); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(5.2, -14.6); c.lineTo(3, -8); c.lineTo(5.2, -1.4); c.stroke(); }
  else { c.strokeStyle = '#8d6239'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-3, -4); c.lineTo(14, -14); c.stroke(); poly(c, [[13, -15.4], [18, -16.6], [15, -12.4]]); fill(c, '#dbe2e6'); }
  c.restore();
}
const shown = (n) => Math.min(24, Math.ceil(n / 8) + (n > 0 ? 1 : 0));
// b: {kind, terr, attN, defN, att:{inf,arc,cav}, def:{...}, wall:0..1, wallLvl, towers, phase}
export function drawBattle(c, w, h, b, t = 0) {
  const r = makeRng(b.id || 7), siege = b.kind === 'siege', DN = b.defN ? NATIONS[b.defN] : NEU, AN = NATIONS[b.attN];
  const g = { plain: '#a9d56d', forest: '#8bc46a', hill: '#c0c87c', coast: '#acd77b' }[b.terr]; c.fillStyle = g; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) { c.fillStyle = 'rgba(60,110,50,.18)'; c.fillRect(r.range(0, w), r.range(0, h), 5, 1.5); }
  const wy = h * 0.4;
  c.beginPath(); c.moveTo(w * 0.43, wy); c.lineTo(w * 0.57, wy); c.lineTo(w * 0.7, h); c.lineTo(w * 0.3, h); c.closePath(); fill(c, '#e4cc95');
  const sc = []; for (let i = 0; i < 34; i++) { const x = r.next() < 0.5 ? r.range(0, w * 0.09) : r.range(w * 0.91, w), y = r.range(siege ? wy + 20 : 20, h); sc.push([x, y, r.range(6, 11), r.next()]); }
  if (siege) {
    c.fillStyle = '#dcc592'; c.fillRect(0, 0, w, wy - 40);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++) { const hx = i * w / 8.3 - 18 + (j % 2) * 16, hy = 4 + j * 28; if (Math.abs(hx + 14 - w / 2) < 42 && j > 0) continue; hipRoof(c, hx, hy, 29, 15, i % 3 === 0 ? DN.color : '#66747f', { front: 6, noShadow: 1 }); }
    hipRoof(c, w / 2 - 36, wy - 96, 72, 26, '#d3a22c', { front: 9, gold: 1, eave: 5, up: 4 });
    const col = b.wallLvl > 1 ? '#c9bfae' : '#c4a878', top = wy - 40, H = 58; // 城牆正面
    c.fillStyle = shade(col, 0.22); c.fillRect(0, top - 12, w, 16);
    const defs = []; ['arc', 'inf', 'cav'].forEach((u) => { for (let i = 0; i < Math.min(12, shown(b.def[u])); i++) defs.push(u); });
    const onWall = b.wall > 0 ? defs.slice(0, 22) : []; onWall.forEach((u, i) => { const x = 16 + i * (w - 32) / Math.max(1, onWall.length - 1); if (Math.abs(x - w / 2) > 32) soldier(c, x, top + 2, u === 'cav' ? 'inf' : u, b.defN, i < onWall.length / 2 ? 1 : -1, 1.05, 0); });
    c.fillStyle = col; c.fillRect(0, top, w, H); c.fillStyle = shade(col, -0.18); c.fillRect(0, top + H - 6, w, 8);
    c.strokeStyle = 'rgba(80,65,45,.28)'; c.lineWidth = 1; for (let j = 0; j < 4; j++) for (let i = 0; i < w / 26 + 1; i++) { const x = i * 26 - (j % 2) * 13; c.strokeRect(x, top + 8 + j * 12, 26, 12); }
    c.fillStyle = shade(col, 0.12); for (let x = 1; x < w; x += 17) c.fillRect(x, top - 6, 11, 12);
    const dmg = 1 - b.wall; const hr = makeRng(3); for (let i = 0; i < Math.round(dmg * 16); i++) { const x = hr.range(10, w - 10), y = top + hr.range(4, H - 14), s = hr.range(5, 12); poly(c, [[x - s, y], [x - s * 0.2, y - s * 0.7], [x + s, y - s * 0.1], [x + s * 0.4, y + s * 0.8], [x - s * 0.5, y + s * 0.6]]); fill(c, shade('#8a7a63', -0.25)); rock(c, x, top + H + 3, s * 0.45, '#b3a894'); }
    const nT = Math.min(4, b.towers); [[0.1], [0.9], [0.27], [0.73]].slice(0, nT).forEach(([p]) => { const x = w * p; c.fillStyle = shade(col, 0.1); c.fillRect(x - 19, top - 26, 38, H + 27); c.fillStyle = shade(col, -0.2); c.fillRect(x + 10, top - 26, 9, H + 27); c.fillStyle = '#54402c'; c.fillRect(x - 3, top + 2, 5, 13); hipRoof(c, x - 19, top - 50, 38, 17, DN.color, { front: 9, gold: 1, noShadow: 1 }); });
    // 城門
    c.fillStyle = shade(col, 0.16); c.fillRect(w / 2 - 34, top - 14, 68, H + 16); hipRoof(c, w / 2 - 30, top - 44, 60, 22, '#4c5a68', { front: 11, gold: 1, eave: 5, up: 4, noShadow: 1 });
    c.beginPath(); c.arc(w / 2, top + 26, 17, Math.PI, 0); c.lineTo(w / 2 + 17, top + H + 2); c.lineTo(w / 2 - 17, top + H + 2); c.closePath(); fill(c, b.wall > 0 ? '#6b3a26' : '#2b1f1a'); if (b.wall > 0) { c.fillStyle = '#e2b63c'; for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { circle(c, w / 2 - 11 + j * 8 + (j ? 6 : 0), top + 24 + i * 10, 1.6, '#e2b63c'); } c.fillStyle = '#4a2618'; c.fillRect(w / 2 - 1, top + 9, 2, H - 7); }
    banner(c, w * 0.18, top - 4, 17, DN.ch, DN.color, DN.dark); banner(c, w * 0.79, top - 4, 17, DN.ch, DN.color, DN.dark);
    if (b.wall <= 0) drawBlock(b.def, b.defN, w / 2, wy + 64, 1);
  } else drawBlock(b.def, b.defN, w / 2, h * 0.3, 1);
  sc.sort((p, q) => p[1] - q[1]).forEach(([x, y, s, k]) => (b.terr === 'hill' && k > 0.5 ? rock(c, x, y, s) : tree(c, x, y, s, k > 0.5 ? 1 : 0)));
  function drawBlock(u, nat, cx, y0, flip) { // 三兵種分列
    const cols = [['inf', cx], ['arc', cx], ['cav', cx]]; let y = y0; cols.forEach(([t]) => { const n = shown(u[t]); for (let i = 0; i < n; i++) { const row = Math.floor(i / 12), k = Math.min(12, n - row * 12), x = cx + (i % 12 - (k - 1) / 2) * (t === 'cav' ? 25 : 21); soldier(c, x + Math.sin(i * 7 + t.length) * 2, y + row * 19, t, nat, x < cx ? 1 : -1, 1.12, Math.abs(Math.sin(t0(i))) * 2.4); } y += (Math.ceil(n / 12)) * 19 * (flip ? 1 : 1) + (n ? 9 : 0); });
  }
  function t0(i) { return t * 5 + i * 1.7; }
  const ay = siege ? (b.phase === 'approach' ? wy + 120 : wy + 74) : h * 0.62; if (siege && b.wall > 0 && b.phase !== 'approach') { const x = w / 2, y = wy + 40 + Math.sin(t * 4) * 5; c.save(); c.translate(x, y); rr(c, -13, -4, 30, 34, 4); fill(c, 'rgba(30,50,30,.25)'); c.fillStyle = '#7a4e2b'; c.fillRect(-4, -22, 8, 46); circle(c, 0, -22, 6, '#6b7780'); hipRoof(c, -15, 0, 30, 19, '#8a5c34', { front: 5, noShadow: 1 }); c.restore(); }
  drawBlock(b.att, b.attN, w / 2, ay, 0); banner(c, w * 0.17, ay + 40, 24, AN.ch, AN.color, AN.dark); banner(c, w * 0.78, ay + 40, 24, AN.ch, AN.color, AN.dark);
  // 箭矢
  if (b.phase !== 'approach' || siege) { c.lineCap = 'round'; for (let i = 0; i < 16; i++) { const p = (t * 0.9 + i / 16) % 1, up = i % 2, x0 = w * (0.14 + ((i * 0.37) % 0.72)), y0 = up ? ay + 30 : siege ? wy - 48 : h * 0.33, x1 = w * (0.14 + ((i * 0.61 + 0.2) % 0.72)), y1 = up ? (siege ? wy - 44 : h * 0.33) : ay + 16, X = x0 + (x1 - x0) * p, Y = y0 + (y1 - y0) * p - Math.sin(p * Math.PI) * 42, q = p + 0.02, X2 = x0 + (x1 - x0) * q, Y2 = y0 + (y1 - y0) * q - Math.sin(q * Math.PI) * 42, L = Math.hypot(X2 - X, Y2 - Y) || 1, ux = (X2 - X) / L * 13, uy = (Y2 - Y) / L * 13; c.strokeStyle = '#4d3420'; c.lineWidth = 1.7; c.beginPath(); c.moveTo(X - ux, Y - uy); c.lineTo(X, Y); c.stroke(); circle(c, X, Y, 1.5, '#eef2f4'); c.strokeStyle = '#fff'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(X - ux, Y - uy); c.lineTo(X - ux * 0.7, Y - uy * 0.7); c.stroke(); } }
}
