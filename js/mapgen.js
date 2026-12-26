// 隨機大島：地形、城市、路線、樞紐與起點
import { makeRng, makeNoise } from './rng.js';
export const W = 100, H = 140;

export function landField(seed) {
  const n = makeNoise(seed);
  return (x, y) => {
    const dx = (x - W / 2) / (W * 0.455), dy = (y - H / 2) / (H * 0.445);
    const d = Math.pow(Math.pow(Math.abs(dx), 2.6) + Math.pow(Math.abs(dy), 2.6), 1 / 2.6);
    const v = 1 - d + (n(x / 17, y / 17, 4) - 0.5) * 0.62;
    return Math.min(v, (y - 4) * 0.05, (H - 4 - y) * 0.05, (x - 3) * 0.05, (W - 3 - x) * 0.05);   // > 0 為陸地
  };
}
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const SHORE = 4, QUAY = 1.6, INLAND = 7;    // 沿海城市離海的距離；其他城市至少離海多遠
export function shoreOf(land, p, max = 14) { // 最近的海：距離與方向
  for (let d = 1; d <= max; d += 0.5) for (let a = 0; a < 32; a++) { const u = Math.cos(a * Math.PI / 16), v = Math.sin(a * Math.PI / 16); if (land(p.x + u * d, p.y + v * d) <= 0) return { d, u, v }; }
  return { d: max + 1, u: 0, v: 0 };
}
export function segDist(x, y, ax, ay, bx, by) { const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - ax - dx * t, y - ay - dy * t); }
export const pathDist = (pts, x, y) => { let m = 1e9; for (let i = 0; i < pts.length - 1; i++) m = Math.min(m, segDist(x, y, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1])); return m; };
// 畫地圖用的海岸：沿海城市前面一定有海，內陸城市周圍一定是陸地。舊存檔的城市位置不變，由海岸線遷就城市
export function islandField(world) {
  const base = landField(world.seed), bays = [], pads = world.cities.filter((t) => t.terr !== 'coast' && shoreOf(base, t, INLAND).d < INLAND);
  for (const t of world.cities) {
    if (t.terr !== 'coast') continue; let best = null;
    for (let a = 0; a < 32; a++) {
      const u = Math.cos(a * Math.PI / 16), v = Math.sin(a * Math.PI / 16); let d = SHORE; while (d < 22 && base(t.x + u * d, t.y + v * d) > 0) d += 0.5; if (d >= 22) continue;
      let cost = d; for (let k = SHORE; k <= d; k += 1) { const x = t.x + u * k, y = t.y + v * k; for (const e of world.edges) if (pathDist(e.pts, x, y) < 5) cost += 4; for (const o of world.cities) if (o !== t && Math.hypot(o.x - x, o.y - y) < 11) cost += 8; }
      if (!best || cost < best.cost) best = { cost, u, v, d };
    }
    if (best) { const R = 9, s = QUAY + R, e = Math.max(s + 1, best.d + 5); bays.push([t.x + best.u * s, t.y + best.v * s, t.x + best.u * e, t.y + best.v * e, R]); }
  }
  if (!bays.length && !pads.length) return base;
  return (x, y) => {
    let v = base(x, y); for (const b of bays) v = Math.min(v, (segDist(x, y, b[0], b[1], b[2], b[3]) - b[4]) * 0.05);
    for (const t of pads) v = Math.max(v, (INLAND - Math.hypot(t.x - x, t.y - y)) * 0.05);
    if (v < 0.1 && bays.length) { for (const e of world.edges) v = Math.max(v, Math.min(0.1, (2 - pathDist(e.pts, x, y)) * 0.05)); for (const t of world.cities) v = Math.max(v, Math.min(0.1, (QUAY - 0.2 - Math.hypot(t.x - x, t.y - y)) * 0.05)); }
    return v;
  };
}

export function articulation(n, edges) {
  const adj = Array.from({ length: n }, () => []);
  edges.forEach((e) => { adj[e.a].push(e.b); adj[e.b].push(e.a); });
  const out = [];
  for (let k = 0; k < n; k++) {
    const seen = new Set([k]); const sizes = [];
    for (let s = 0; s < n; s++) if (!seen.has(s)) {
      const q = [s]; seen.add(s); let c = 0;
      while (q.length) { const u = q.pop(); c++; for (const v of adj[u]) if (!seen.has(v)) { seen.add(v); q.push(v); } }
      sizes.push(c);
    }
    if (sizes.length > 1) { sizes.sort((a, b) => b - a); out.push({ i: k, cut: n - 1 - sizes[0] }); }
  }
  return out;
}
export function hops(n, edges, from) {
  const d = Array(n).fill(99); d[from] = 0; const q = [from];
  while (q.length) { const u = q.shift(); for (const e of edges) { const v = e.a === u ? e.b : e.b === u ? e.a : -1; if (v >= 0 && d[v] > d[u] + 1) { d[v] = d[u] + 1; q.push(v); } } }
  return d;
}

function tryMap(seed, count, nationCount) {
  const r = makeRng(seed), land = landField(seed);
  // 城市位置
  const pts = []; let min = 25, fails = 0;
  const inland = (x, y, m) => { for (let a = 0; a < 8; a++) if (land(x + Math.cos(a * 0.785) * m, y + Math.sin(a * 0.785) * m) <= 0) return false; return land(x, y) > 0; };
  while (pts.length < count) {
    const p = { x: r.range(8, W - 8), y: r.range(10, H - 10) };
    if (inland(p.x, p.y, INLAND + 0.5) && pts.every((q) => dist(p, q) > min)) { pts.push(p); fails = 0; }
    else if (++fails > 400) { min -= 1; fails = 0; if (min < 15) return null; }
  }
  const n = count;
  // 沿海城市：挑離海近的城市，直接移到海岸線上
  const coast = new Set(), coastN = Math.max(2, Math.round(n * 0.27));
  for (const i of r.shuffle(pts.map((_, i) => i))) {
    if (coast.size >= coastN) break; const s = shoreOf(land, pts[i], 13); if (s.d > 13) continue;
    const p = { x: pts[i].x + s.u * (s.d - SHORE), y: pts[i].y + s.v * (s.d - SHORE) }, q = shoreOf(land, p, 7);
    if (p.x < 7 || p.x > W - 7 || p.y < 9 || p.y > H - 11 || q.d < SHORE - 0.5 || q.d > SHORE + 0.5 || pts.some((o, j) => j !== i && dist(o, p) < 15)) continue;
    pts[i] = p; coast.add(i);
  }
  if (coast.size < coastN || pts.some((p, i) => !coast.has(i) && shoreOf(land, p, INLAND).d < INLAND)) return null;
  // Gabriel 圖：不會交叉的候選路線
  const cand = [];
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) {
    const m = { x: (pts[a].x + pts[b].x) / 2, y: (pts[a].y + pts[b].y) / 2 }, rad = dist(pts[a], pts[b]) / 2;
    if (pts.some((q, i) => i !== a && i !== b && dist(q, m) < rad * 0.98)) continue;
    let ok = true; for (let t = 0.05; t < 1; t += 0.05) if (land(pts[a].x + (pts[b].x - pts[a].x) * t, pts[a].y + (pts[b].y - pts[a].y) * t) < 0.03) { ok = false; break; }
    if (ok) cand.push({ a, b, d: rad * 2 });
  }
  const par = pts.map((_, i) => i), find = (i) => (par[i] === i ? i : (par[i] = find(par[i])));
  const edges = [], rest = [];
  cand.slice().sort((p, q) => p.d * r.range(0.8, 1.25) - q.d).forEach((e) => { const A = find(e.a), B = find(e.b); if (A !== B) { par[A] = B; edges.push(e); } else rest.push(e); });
  if (edges.length !== n - 1) return null;
  const target = n + 1 + (n > 12 ? 1 : 0);
  const blocked = [];
  for (const e of r.shuffle(rest)) {
    const next = edges.concat(e);
    if (edges.length < target && articulation(n, next).filter((x) => x.cut >= 2).length >= 2) edges.push(e); else blocked.push(e);
  }
  const arts = articulation(n, edges).filter((x) => x.cut >= 2);
  if (arts.length < 2) return null;
  // 樞紐：最能切開地圖的 2–3 座
  arts.sort((a, b) => b.cut - a.cut);
  const hub = new Set(arts.slice(0, 3).map((a) => a.i));
  // 起點
  const D = pts.map((_, i) => hops(n, edges, i));
  const free = pts.map((_, i) => i).filter((i) => !hub.has(i));
  if (free.length < nationCount) return null;
  let best = null;
  for (let t = 0; t < 500; t++) {
    const s = r.shuffle(free).slice(0, nationCount);
    let mn = 99, sum = 0; for (let i = 0; i < s.length; i++) for (let j = i + 1; j < s.length; j++) { mn = Math.min(mn, D[s[i]][s[j]]); sum += dist(pts[s[i]], pts[s[j]]); }
    const nb = s.map((c) => edges.filter((e) => e.a === c || e.b === c).map((e) => (e.a === c ? e.b : e.a)).filter((v) => !s.includes(v)).length);
    if (Math.min(...nb) < 1 || mn < 2) continue;
    const sc = mn * 40 + sum / s.length + Math.min(...nb) * 15;
    if (!best || sc > best.sc) best = { s, sc };
  }
  if (!best) return null;
  // 城市地形
  const terr = pts.map((_, i) => (coast.has(i) ? 'coast' : null));
  const kinds = ['plain', 'forest', 'hill'];
  const c = { plain: 0, forest: 0, hill: 0 };
  // 起點與中立城市各自平均分配，讓各國附近資源相近
  [best.s, pts.map((_, i) => i).filter((i) => !best.s.includes(i))].forEach((grp) => r.shuffle(grp).forEach((i) => {
    if (terr[i]) return;
    const near = edges.filter((e) => e.a === i || e.b === i).map((e) => terr[e.a === i ? e.b : e.a]);
    const k = kinds.slice().sort((x, y) => (c[x] + near.filter((t) => t === x).length * 0.8 + r.next() * 0.4) - (c[y] + near.filter((t) => t === y).length * 0.8 + r.next() * 0.4))[0];
    terr[i] = k; c[k]++;
  }));
  const cities = pts.map((p, i) => ({ x: +p.x.toFixed(2), y: +p.y.toFixed(2), terr: terr[i], hub: hub.has(i) }));
  // 路線曲線與地形
  const nz = makeNoise(seed + 77);
  const out = edges.map((e) => {
    const A = cities[e.a], B = cities[e.b], L = dist(A, B), nx = -(B.y - A.y) / L, ny = (B.x - A.x) / L;
    const amp = L * 0.09 * (r.next() < 0.5 ? -1 : 1), ph = r.range(0.7, 1.4), P = [];
    for (let i = 0; i <= 16; i++) { const t = i / 16, o = Math.sin(t * Math.PI * 2 * ph) * Math.sin(t * Math.PI) * amp; P.push([+(A.x + (B.x - A.x) * t + nx * o).toFixed(2), +(A.y + (B.y - A.y) * t + ny * o).toFixed(2)]); }
    const m = P[8], v = nz(m[0] / 9, m[1] / 9, 2);
    const near = [A.terr, B.terr].filter((t) => t === 'hill' || t === 'forest');
    const t = v < 0.42 ? 'plain' : near.length ? near[Math.floor(r.next() * near.length)] : v > 0.62 ? 'forest' : 'plain';
    let len = 0; for (let i = 1; i < P.length; i++) len += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
    return { a: e.a, b: e.b, len: +len.toFixed(2), terr: t, pts: P };
  });
  return { seed, n, cities, edges: out, starts: best.s, blocked: blocked.map((e) => [e.a, e.b]) };
}

export function generateMap(seed, count = 12, nationCount = 5) {
  for (let k = 0; k < 3000; k++) { const m = tryMap((seed + k * 7919) >>> 0, count, nationCount); if (m) { m.tries = k + 1; return m; } }
  throw new Error('map generation failed');
}
