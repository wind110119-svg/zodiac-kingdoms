// 城市畫面：街區、建築、城牆
import { tree, rock, circle, shade, poly, fill, hipRoof, rr, banner } from './draw-util.js';
import { NATIONS, NEUTRAL_COLOR } from './data.js';
import { makeRng } from './rng.js';
export const PLOT = 46, ROAD = 18, BX = 5, BY = 7, GW = 10, GH = 14, WALL = 30, OUT = 90;
export const BLOCK = PLOT * 2;
export const CW = BX * BLOCK + (BX + 1) * ROAD + (WALL + OUT) * 2, CH = BY * BLOCK + (BY + 1) * ROAD + (WALL + OUT) * 2;
export const RANGE = [null, [1, 3, 2, 4], [1, 3, 1, 5], [0, 4, 1, 5], [0, 4, 0, 6], [0, 4, 0, 6]];
export const blockXY = (bx, by) => [OUT + WALL + ROAD + bx * (BLOCK + ROAD), OUT + WALL + ROAD + by * (BLOCK + ROAD)];
export const plotXY = (i) => { const gx = i % GW, gy = Math.floor(i / GW), [x, y] = blockXY(gx >> 1, gy >> 1); return [x + (gx & 1) * PLOT, y + (gy & 1) * PLOT]; };
export const plotOpen = (i, lvl) => { const bx = (i % GW) >> 1, by = Math.floor(i / GW) >> 1, r = RANGE[lvl]; return bx >= r[0] && bx <= r[1] && by >= r[2] && by <= r[3] && !(bx === 2 && by === 3); };
export function wallRect(lvl) { const r = RANGE[lvl], a = blockXY(r[0], r[2]), b = blockXY(r[1], r[3]); return { x: a[0] - ROAD, y: a[1] - ROAD, w: b[0] + BLOCK + ROAD * 2 - a[0], h: b[1] + BLOCK + ROAD * 2 - a[1] }; }
export function towerXY(k, lvl) { // 12 個城牆塔位：四角、四門旁、四邊
  const q = wallRect(lvl), o = WALL / 2, L = q.x - o, R = q.x + q.w + o, T = q.y - o, B = q.y + q.h + o, X = (t) => q.x + q.w * t, Y = (t) => q.y + q.h * t;
  return [[L, B], [R, B], [L, T], [R, T], [X(0.56), B], [X(0.79), B], [X(0.56), T], [X(0.79), T], [L, Y(0.2)], [R, Y(0.2)], [L, Y(0.7)], [R, Y(0.7)]][k];
}
const stripes = (c, x, y, w, h, a, b, step) => { c.fillStyle = a; rr(c, x, y, w, h, 3); c.fill(); c.fillStyle = b; for (let k = step / 2; k < h - 1; k += step) c.fillRect(x + 2, y + k, w - 4, step * 0.42); };
const ROOF = { house: '#5f6f7d', bakery: '#c98a4b', sawmill: '#9a6b42', kiln: '#b85f44', toolshop: '#5b6470', smith: '#4c4f5c', weaver: '#8a78b5', tailor: '#b0689a', market: '#d08a2e', post: '#7d8b4f', store: '#8b7355', yamen: '#2f7a78', temple: '#d3a22c', barracks: '#b0463a', archery: '#4d8a5a', stable: '#8d6239' };

export function drawBuilding(c, t, lvl, x, y) { // 在 46×46 的地塊上
  c.save(); c.translate(x, y); const R = (a, b, w, h, o) => hipRoof(c, a, b, w, h, ROOF[t], o); const L = lvl;
  switch (t) {
    case 'house':
      if (L === 1) { R(8, 9, 29, 20); }
      else if (L === 2) { R(5, 6, 22, 14); R(17, 20, 24, 15); }
      else if (L === 3) { R(4, 4, 38, 14); R(4, 24, 17, 12); R(26, 24, 16, 12); }
      else { hipRoof(c, 4, 4, 38, 15, '#496a86', { gold: 1 }); hipRoof(c, 3, 25, 18, 12, '#496a86'); hipRoof(c, 26, 25, 17, 12, '#496a86'); circle(c, 23.5, 31, 3, '#e57f9e'); }
      break;
    case 'wheat': case 'cotton': {
      const w = t === 'wheat'; stripes(c, 3, 3, 40, 40, w ? '#cf9f35' : '#9a7b4f', w ? '#f3d368' : '#7fae5a', 6.5);
      if (!w) for (let i = 0; i < 26; i++) circle(c, 7 + (i * 7.3) % 34, 6.5 + Math.floor(i / 5) * 6.6, 1.7, '#fff');
      if (L > 1) { hipRoof(c, 26, 25, 13, 9, '#a5713f', { front: 4, eave: 2 }); } if (L > 2) { circle(c, 10, 34, 5, 'rgba(60,40,10,.25)'); circle(c, 9, 32, 5, w ? '#ffe38a' : '#fff'); circle(c, 9, 32, 2.4, w ? '#d9ab3f' : '#d9dfe3'); }
    } break;
    case 'fishery': rr(c, 3, 3, 40, 40, 9); fill(c, '#f0ddae'); rr(c, 6, 6, 34, 34, 8); fill(c, '#46b1c4'); c.strokeStyle = 'rgba(255,255,255,.65)'; c.lineWidth = 1.4; c.lineCap = 'round'; [[11, 14], [23, 31], [12, 34]].forEach(([a, b]) => { c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo(a + 3, b - 3, a + 6, b); c.quadraticCurveTo(a + 9, b + 3, a + 12, b); c.stroke(); });
      c.fillStyle = '#8c5f36'; c.fillRect(27, 4, 6, 20); hipRoof(c, 21, 5, 18, 11, '#7a8d96', { front: 4, eave: 2 }); for (let i = 1; i < L; i++) { c.beginPath(); c.ellipse(14 + i * 7, 28 + i * 3, 6, 2.6, -0.4, 0, 7); fill(c, '#a56a35'); } break;
    case 'lumber': rr(c, 3, 4, 40, 39, 4); fill(c, '#c0a06a'); hipRoof(c, 5, 6, 20, 13, '#80613f', { front: 5 }); for (let j = 0; j < 2 + L; j++) { rr(c, 22 - (j % 2) * 4, 25 + j * 3.8, 20, 3.6, 1.8); fill(c, '#a86f3b'); circle(c, 42 - (j % 2) * 4, 26.8 + j * 3.8, 1.8, '#eccb92'); } tree(c, 35, 12, 6, 1); circle(c, 10, 33, 4, '#7d5632'); circle(c, 10, 33, 2.4, '#e2bd83'); break;
    case 'quarry': case 'mine': case 'claypit': {
      const col = t === 'claypit' ? '#c97b4e' : t === 'mine' ? '#77706e' : '#b0b3af'; rr(c, 3, 3, 40, 40, 8); fill(c, t === 'claypit' ? '#b5673e' : '#a29478'); rr(c, 8, 9, 30, 29, 7); fill(c, t === 'claypit' ? '#8f4a2b' : '#7d705a'); rr(c, 13, 15, 20, 18, 5); fill(c, t === 'claypit' ? '#733820' : '#5d5446');
      rock(c, 12, 12, 6, col); rock(c, 34, 33, 6.5, col); if (L > 1) rock(c, 12, 34, 5.5, col); if (L > 2) rock(c, 24, 9, 5, col);
      if (t === 'mine') [[12, 11], [34, 32], [36, 35], [11, 34]].forEach(([a, b]) => { poly(c, [[a, b - 2.6], [a + 2.4, b], [a, b + 2.4], [a - 2.2, b]]); fill(c, '#e8894a'); });
      hipRoof(c, 25, 6, 15, 9, '#8a6a45', { front: 4, eave: 2 });
    } break;
    case 'bakery': R(5, 10, 32, 21); c.fillStyle = '#8b4b36'; c.fillRect(30, 4, 7, 12); c.fillStyle = '#50291c'; c.fillRect(31, 4, 5, 3); if (L > 1) { circle(c, 11, 38, 3, '#e8b765'); circle(c, 17, 39, 3, '#d99f4b'); } break;
    case 'sawmill': rr(c, 3, 24, 40, 19, 3); fill(c, '#c7ab78'); R(5, 5, 34, 18); for (let i = 0; i < 3 + L; i++) { c.fillStyle = i % 2 ? '#e9c48a' : '#d9ac6a'; c.fillRect(6, 40 - i * 2.3, 20, 2); } circle(c, 35, 36, 5, '#cfd6da'); circle(c, 35, 36, 1.8, '#7d868c'); break;
    case 'kiln': rr(c, 4, 5, 38, 38, 4); fill(c, '#caa680'); circle(c, 18, 19, 14, 'rgba(60,30,20,.25)'); circle(c, 16, 17, 13, '#a9553c'); circle(c, 16, 17, 9.5, '#c3694b'); circle(c, 16, 17, 4.4, '#3a201a'); circle(c, 16, 17, 2.6, '#f09a3e'); hipRoof(c, 25, 21, 15, 11, ROOF.kiln, { front: 5, eave: 2 }); for (let i = 0; i < L + 1; i++) { c.fillStyle = i % 2 ? '#c4593a' : '#a9482d'; c.fillRect(6, 38 - i * 3, 14, 2.6); } break;
    case 'toolshop': case 'smith': R(5, 8, 34, 20); c.fillStyle = '#54433a'; c.fillRect(7, 2, 7, 12); circle(c, 10.5, 3.5, 2.4, '#f08a3c'); if (t === 'smith') { c.strokeStyle = '#dfe6ea'; c.lineWidth = 2; c.beginPath(); c.moveTo(12, 43); c.lineTo(20, 36); c.moveTo(20, 43); c.lineTo(12, 36); c.stroke(); } else { c.fillStyle = '#6b7780'; c.fillRect(10, 38, 12, 4); c.fillStyle = '#8f5f35'; c.fillRect(14, 36, 2.5, 8); } if (L > 1) hipRoof(c, 28, 31, 12, 7, ROOF[t], { front: 3, eave: 2 }); break;
    case 'weaver': case 'tailor': R(5, 6, 34, 18); { const cs = t === 'weaver' ? ['#f4f1ea', '#d9cdf0', '#a995d8'] : ['#e9738f', '#f4c452', '#5aa9c9']; cs.forEach((k, i) => { c.fillStyle = k; c.fillRect(6 + i * 12, 34, 10, 8 + (L > 1 ? 1 : 0)); }); c.fillStyle = '#7c5a3a'; c.fillRect(4, 33, 37, 1.6); } break;
    case 'market': rr(c, 2, 2, 42, 42, 3); fill(c, '#d9c08c'); R(12, 4, 22, 13, { gold: 1 }); [['#d8523f', 3, 26], ['#3f8fb0', 17, 27], ['#e3a62b', 31, 26]].slice(0, 1 + L).forEach(([k, a, b]) => { c.fillStyle = 'rgba(40,40,20,.2)'; c.fillRect(a + 2, b + 3, 11, 12); for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#fff' : k; c.fillRect(a + i * 2.8, b, 2.8, 9); } }); break;
    case 'post': rr(c, 3, 3, 40, 40, 3); fill(c, '#cdb883'); R(5, 6, 28, 15); c.strokeStyle = '#8c6236'; c.lineWidth = 1.6; c.strokeRect(6, 31, 34, 11); circle(c, 13, 36, 3, '#8a5a34'); circle(c, 24, 37, 3, '#5f3f26'); if (L > 1) circle(c, 33, 36, 3, '#b98a5a'); break;
    case 'store': R(5, 7, 34, 22, { front: 7, wall: '#d9c6a2', pillar: '#7a5c3a' }); if (L > 1) { c.fillStyle = '#b98850'; c.fillRect(6, 38, 6, 5); c.fillRect(13, 38, 6, 5); } if (L > 2) { circle(c, 34, 40, 3.6, '#c99a60'); circle(c, 34, 40, 1.6, '#8c6236'); } break;
    case 'garden': rr(c, 3, 3, 40, 40, 10); fill(c, '#86c564'); c.beginPath(); c.ellipse(20, 27, 12, 8, 0.3, 0, 7); fill(c, '#57b7c9'); circle(c, 16, 28, 2.4, '#8fd08a'); circle(c, 24, 25, 1.6, '#f3a5c0'); tree(c, 35, 33, 6, 0); [[11, 11], [36, 12]].forEach(([a, b]) => { circle(c, a + 1.5, b + 2, 6, 'rgba(24,60,40,.25)'); circle(c, a, b, 6, '#ee9fbb'); circle(c, a - 1.6, b - 1.8, 3, '#fbd0de'); }); hipRoof(c, 19, 8, 10, 7, '#b0463a', { front: 3, eave: 2, gold: 1 }); break;
    case 'yamen': rr(c, 2, 2, 42, 42, 2); fill(c, '#d5cbb6'); R(6, 5, 34, 16, { gold: 1, front: 7 }); c.fillStyle = '#efe9dc'; c.fillRect(19, 28, 8, 16); circle(c, 11, 36, 2.6, '#8f8a80'); circle(c, 35, 36, 2.6, '#8f8a80'); break;
    case 'temple': rr(c, 2, 2, 42, 42, 2); fill(c, '#e3d6b8'); hipRoof(c, 5, 10, 36, 20, ROOF.temple, { front: 8, gold: 1, pillar: '#b83226', wall: '#d95543' }); hipRoof(c, 12, 5, 22, 11, '#e2b63c', { front: 3, gold: 1, noShadow: 1 }); circle(c, 23, 41, 2.8, '#6d6a62'); break;
    case 'barracks': case 'archery': case 'stable': rr(c, 2, 2, 42, 42, 3); fill(c, '#c9ad77'); c.strokeStyle = '#80552f'; c.lineWidth = 2; c.strokeRect(3.5, 3.5, 39, 39); R(7, 7, 32, 12);
      for (let i = 0; i < Math.min(3, L); i++) { const a = 8 + i * 11; poly(c, [[a, 38], [a + 5, 28], [a + 10, 38]]); fill(c, '#f3ead6'); poly(c, [[a + 5, 28], [a + 10, 38], [a + 6, 38]]); fill(c, '#d3c5a6'); }
      circle(c, 38, 26, 5.6, ROOF[t]); c.strokeStyle = '#fff'; c.lineWidth = 1.6; c.lineCap = 'round'; c.beginPath(); if (t === 'barracks') { c.moveTo(35.4, 28.6); c.lineTo(40.6, 23.4); c.moveTo(35.4, 23.4); c.lineTo(40.6, 28.6); } else if (t === 'archery') { c.arc(36, 26, 3.6, -1.1, 1.1); c.moveTo(36, 26); c.lineTo(41.4, 26); } else { c.arc(38, 25.6, 2.8, 2.4, 0.8); } c.stroke(); break;
  }
  c.restore();
}
function waitBadge(c, x, y, n, r = 9) { circle(c, x, y, r, '#fff'); circle(c, x, y, r - 1.5, '#1d2b49'); c.fillStyle = '#fff'; c.font = `${n > 9 ? r : r * 1.3}px Zodiac,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(n), x, y + 0.5); } // 排隊順位
export function drawSite(c, x, y, p, big) { // 施工中
  const s = big ? BLOCK : PLOT; c.save(); c.translate(x, y); rr(c, 4, 4, s - 8, s - 8, 3); fill(c, '#cdaf78'); c.strokeStyle = '#8c6236'; c.lineWidth = 2; for (let i = 0; i < 4; i++) { const q = 8 + i * (s - 16) / 3; c.beginPath(); c.moveTo(q, 7); c.lineTo(q, s - 7); c.moveTo(7, q); c.lineTo(s - 7, q); c.stroke(); }
  circle(c, s / 2, s / 2, 12, '#fff'); c.beginPath(); c.moveTo(s / 2, s / 2); c.arc(s / 2, s / 2, 10, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p); c.closePath(); fill(c, '#e2a52a'); circle(c, s / 2, s / 2, 5.5, '#fff'); c.restore();
}
function hall(c, x, y, lvl, nation) {
  const N = nation ? NATIONS[nation] : { color: NEUTRAL_COLOR, dark: '#4f565c', ch: '' };
  rr(c, x + 2, y + 2, BLOCK - 4, BLOCK - 4, 3); fill(c, '#ddd2bb'); rr(c, x + 7, y + 7, BLOCK - 14, BLOCK - 14, 2); fill(c, '#cfc2a6');
  c.fillStyle = '#efe8d8'; c.fillRect(x + 39, y + 50, 14, 40);
  const g = lvl >= 3; hipRoof(c, x + 8, y + 58, 20, 11, N.color, { front: 5 }); hipRoof(c, x + 64, y + 58, 20, 11, N.color, { front: 5 });
  hipRoof(c, x + 14, y + 20, 64, 27, g ? '#d3a22c' : '#4c5a68', { front: 9, gold: 1, eave: 4, up: 4 }); hipRoof(c, x + 25, y + 10, 42, 16, g ? '#e2b63c' : '#5d6d7c', { front: 4, gold: 1, noShadow: 1, up: 3 });
  if (lvl >= 4) hipRoof(c, x + 33, y + 3, 26, 9, '#edc95a', { front: 3, gold: 1, noShadow: 1 });
  banner(c, x + 32, y + 88, 13, N.ch, N.color, N.dark); banner(c, x + 57, y + 88, 13, N.ch, N.color, N.dark);
}
function wonder(c, x, y) {
  rr(c, x + 2, y + 2, 88, 88, 4); fill(c, '#e6dcc4'); [[40, '#f4eee0'], [33, '#e0d5bd'], [26, '#f4eee0']].forEach(([r, k]) => { circle(c, x + 47, y + 49, r, 'rgba(80,70,40,.18)'); circle(c, x + 46, y + 46, r, k); });
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; circle(c, x + 46 + Math.cos(a) * 36.5, y + 46 + Math.sin(a) * 36.5, 2.6, '#c8402f'); }
  [[21, '#2f6f9f'], [14.5, '#3b84b8'], [8, '#4f9bd0']].forEach(([r, k], i) => { circle(c, x + 48, y + 45 - i * 4, r, 'rgba(20,40,60,.3)'); circle(c, x + 46, y + 42 - i * 4, r, k); c.strokeStyle = shade(k, -0.2); c.lineWidth = 0.7; for (let j = 0; j < 16; j++) { const a = j * 0.3927; c.beginPath(); c.moveTo(x + 46, y + 42 - i * 4); c.lineTo(x + 46 + Math.cos(a) * r, y + 42 - i * 4 + Math.sin(a) * r); c.stroke(); } }); circle(c, x + 46, y + 33, 3.2, '#f0c446');
}
function gate(c, x, y, vert, N) { if (vert) { rr(c, x - 18, y - 23, 36, 46, 3); fill(c, '#b8ac99'); hipRoof(c, x - 14, y - 17, 28, 26, '#4c5a68', { front: 6 }); } else { rr(c, x - 25, y - 18, 50, 36, 3); fill(c, '#b8ac99'); c.fillStyle = '#4b2f22'; c.beginPath(); c.arc(x, y + 12, 8, Math.PI, 0); c.fill(); c.fillRect(x - 8, y + 11, 16, 7); hipRoof(c, x - 20, y - 15, 40, 16, '#4c5a68', { front: 6, gold: 1 }); } }
export function drawTower(c, x, y, lvl, N) {
  const s = 15 + lvl * 2; rr(c, x - s + 4, y - s + 5, s * 2, s * 2, 3); fill(c, 'rgba(22,48,38,.28)'); rr(c, x - s, y - s, s * 2, s * 2, 3); fill(c, '#a89c89'); rr(c, x - s + 3, y - s + 3, s * 2 - 6, s * 2 - 6, 2); fill(c, '#d6ccba');
  hipRoof(c, x - s + 6, y - s + 3, s * 2 - 12, s * 2 - 16, lvl > 2 ? '#d3a22c' : N.color, { front: 6, eave: 3, gold: lvl > 1 });
}
export function paintCity(city, px = 3, view) {
  const cv = document.createElement('canvas'); cv.width = CW * px; cv.height = CH * px; const c = cv.getContext('2d'); c.scale(px, px); drawCity(c, city, view); return cv;
}
export function drawCity(c, city, o = {}) {
  const wait = o.wait || {};
  const rnd = makeRng((city.seed || 1) * 97 + 3), lvl = city.lvl, N = city.owner ? NATIONS[city.owner] : { color: NEUTRAL_COLOR, dark: '#4f565c', ch: '' }, q = wallRect(lvl);
  const base = { plain: '#a6d36a', forest: '#86c166', hill: '#bcc777', coast: '#a9d578' }[city.terr];
  c.fillStyle = base; c.fillRect(0, 0, CW, CH);
  for (let i = 0; i < 260; i++) { c.fillStyle = 'rgba(60,110,50,.16)'; const x = rnd.range(0, CW), y = rnd.range(0, CH); c.fillRect(x, y, 5, 1.6); }
  // 城外道路與地景
  const cx = q.x + q.w / 2, gy = blockXY(0, 3)[1] - ROAD / 2; c.fillStyle = '#e2c98f'; const vx = blockXY(2, 0)[0] - ROAD; c.fillRect(vx - 1, 0, ROAD + 2, CH); c.fillRect(0, gy - ROAD / 2 - 1, CW, ROAD + 2);
  if (city.terr === 'coast') { c.fillStyle = '#f3e3b5'; c.fillRect(CW - OUT * 0.72, 0, 99, CH); c.fillStyle = '#4fb3bf'; c.fillRect(CW - OUT * 0.5, 0, 99, CH); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2; for (let y = 20; y < CH; y += 46) { c.beginPath(); c.moveTo(CW - 34, y); c.quadraticCurveTo(CW - 28, y - 5, CW - 22, y); c.quadraticCurveTo(CW - 16, y + 5, CW - 10, y); c.stroke(); } }
  const outside = []; for (let i = 0; i < 520; i++) { const x = rnd.range(4, CW - 4), y = rnd.range(4, CH - 4), r = rnd.range(6, 11), kd = rnd.next(), m = WALL + 16; if (x > q.x - m && x < q.x + q.w + m && y > q.y - m && y < q.y + q.h + m) continue; if (Math.abs(x - vx - ROAD / 2) < 22 || Math.abs(y - gy) < 24 || (city.terr === 'coast' && x > CW - OUT * 0.9)) continue; if (city.terr === 'plain' && kd > 0.45) continue; outside.push([x, y, r, kd]); }
  if (city.terr === 'plain') for (let i = 0; i < 26; i++) { const x = rnd.range(0, CW - 60), y = rnd.range(0, CH - 40), m = WALL + 12; if (x + 62 > q.x - m && x < q.x + q.w + m && y + 34 > q.y - m && y < q.y + q.h + m) continue; if (Math.abs(x + 30 - vx) < 60 || Math.abs(y + 17 - gy) < 44) continue; stripes(c, x, y, 58, 30, '#cf9f35', '#f0cf62', 6.5); }
  outside.sort((a, b) => a[1] - b[1]).forEach(([x, y, r, kd]) => { if (city.terr === 'hill' && kd > 0.4) rock(c, x, y, r * 1.1, kd > 0.8 ? '#8f8580' : '#b0ada2'); else tree(c, x, y, r, kd > 0.5 ? 1 : 0); });
  // 城內地面
  c.fillStyle = 'rgba(22,48,38,.24)'; c.fillRect(q.x - WALL + 9, q.y - WALL + 12, q.w + WALL * 2, q.h + WALL * 2);
  c.fillStyle = '#e4cc95'; c.fillRect(q.x - 2, q.y - 2, q.w + 4, q.h + 4);
  for (let i = 0; i < 160; i++) circle(c, rnd.range(q.x, q.x + q.w), rnd.range(q.y, q.y + q.h), rnd.range(0.7, 1.5), 'rgba(150,115,60,.35)');
  const r = RANGE[lvl];
  for (let by = r[2]; by <= r[3]; by++) for (let bx = r[0]; bx <= r[1]; bx++) { const [x, y] = blockXY(bx, by); c.fillStyle = 'rgba(140,110,50,.4)'; c.fillRect(x - 1, y - 1, BLOCK + 2, BLOCK + 2); c.fillStyle = '#a3d169'; c.fillRect(x, y, BLOCK, BLOCK); }
  // 地塊
  const hasW = city.plots.findIndex((p) => p && p.t === 'wonder');
  for (let i = 0; i < GW * GH; i++) {
    if (!plotOpen(i, lvl)) continue; const [x, y] = plotXY(i), p = city.plots[i], rn = makeRng((city.seed || 1) * 131 + i * 17);
    if (p && p.t === 'part') continue;
    if (!p) { const k = rn.int(1, 4); for (let j = 0; j < k; j++) { const a = x + rn.range(9, 38), b = y + rn.range(9, 38); if (city.terr === 'hill' && rn.next() < 0.35) rock(c, a, b, rn.range(4, 7)); else tree(c, a, b, rn.range(4.5, 7.5), rn.next() < 0.6 ? 1 : 0); } if (o.build) { c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 2; c.setLineDash([5, 4]); rr(c, x + 3, y + 3, 40, 40, 6); c.stroke(); c.setLineDash([]); } continue; }
    if (p.b > 0) { drawSite(c, x, y, 1 - p.b / p.bt, p.t === 'wonder'); const n = wait['plot' + i]; if (n) { const h = (p.t === 'wonder' ? BLOCK : PLOT) / 2; waitBadge(c, x + h, y + h, n, 12); } continue; }
    if (p.t === 'wonder') { wonder(c, x, y); continue; }
    drawBuilding(c, p.t, p.l, x, y);
    if (p.up > 0 && wait['plot' + i]) waitBadge(c, x + 37, y + 9, wait['plot' + i]); else if (p.up > 0) { circle(c, x + 37, y + 9, 8, '#fff'); c.beginPath(); c.moveTo(x + 37, y + 9); c.arc(x + 37, y + 9, 6.5, -Math.PI / 2, -Math.PI / 2 + 6.283 * (1 - p.up / p.bt)); c.closePath(); fill(c, '#e2a52a'); }
  }
  const [hx, hy] = blockXY(2, 3); hall(c, hx, hy, lvl, city.owner); if (wait.hall) waitBadge(c, hx + BLOCK - 12, hy + 12, wait.hall, 11);
  // 城牆
  const wl = city.wall, stone = wl >= 4 ? '#c3bcae' : wl >= 2 ? '#cfc5b3' : '#c4a878', edge = wl >= 2 ? '#978c7c' : '#8f7347', X = q.x - WALL, Y = q.y - WALL, Wd = q.w + WALL * 2, Hd = q.h + WALL * 2;
  const ring = (a, b) => { c.beginPath(); c.rect(X + a, Y + a, Wd - a * 2, Hd - a * 2); c.rect(X + b, Y + b, Wd - b * 2, Hd - b * 2); c.fill('evenodd'); };
  c.fillStyle = edge; ring(2, WALL - 2); c.fillStyle = stone; ring(6, WALL - 7);
  c.fillStyle = edge; c.fillRect(X + 2, Y + Hd - 5, Wd - 4, 7);
  c.fillStyle = shade('#d8cfbf', wl >= 2 ? 0.2 : -0.08); const cren = (x, y, w, h) => c.fillRect(x, y, w, h);
  for (let a = X + 4; a < X + Wd - 8; a += 11) { cren(a, Y, 7, 5); cren(a, Y + Hd - 6, 7, 5); } for (let b = Y + 4; b < Y + Hd - 8; b += 11) { cren(X, b, 5, 7); cren(X + Wd - 5, b, 5, 7); }
  c.strokeStyle = 'rgba(90,75,50,.22)'; c.lineWidth = 1; for (let a = X + 14; a < X + Wd; a += 22) { c.beginPath(); c.moveTo(a, Y + 6); c.lineTo(a, Y + WALL - 8); c.moveTo(a, Y + Hd - WALL + 8); c.lineTo(a, Y + Hd - 7); c.stroke(); } for (let b = Y + 14; b < Y + Hd; b += 22) { c.beginPath(); c.moveTo(X + 6, b); c.lineTo(X + WALL - 8, b); c.moveTo(X + Wd - WALL + 8, b); c.lineTo(X + Wd - 6, b); c.stroke(); }
  const gxm = vx + ROAD / 2; gate(c, gxm, Y + WALL / 2, false, N); gate(c, X + WALL / 2, gy, true, N); gate(c, X + Wd - WALL / 2, gy, true, N); gate(c, gxm, Y + Hd - WALL / 2, false, N);
  const open = [0, 4, 6, 8, 12, 12][lvl]; for (let k = 0; k < open; k++) { const [x, y] = towerXY(k, lvl), t = city.towers[k]; if (t && t.l > 0) drawTower(c, x, y, t.l, N); else { rr(c, x - 14, y - 14, 28, 28, 4); fill(c, shade('#b8ac99', -0.05)); c.strokeStyle = '#fff'; c.setLineDash([4, 3]); c.lineWidth = 1.5; rr(c, x - 11, y - 11, 22, 22, 4); c.stroke(); c.setLineDash([]); if (t && t.b > 0) drawSite(c, x - 23, y - 23, 1 - t.b / t.bt); } if (wait['tower' + k]) waitBadge(c, x, y, wait['tower' + k]); }
  if (wait.wall) waitBadge(c, gxm + 34, Y + Hd - WALL / 2, wait.wall, 10);
}
