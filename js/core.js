// 共用查詢：國家、城市、加成、路徑
import * as D from './data.js';
import { hops } from './mapgen.js';
import { makeRng } from './rng.js';

const hopCache = new WeakMap();
export const GW = 10, GH = 14;
export const RANGE = [null, [1, 3, 2, 4], [1, 3, 1, 5], [0, 4, 1, 5], [0, 4, 0, 6], [0, 4, 0, 6]]; // 各市政廳等級開放的街區
export const plotOpen = (i, lvl) => { const bx = (i % GW) >> 1, by = Math.floor(i / GW) >> 1, r = RANGE[lvl]; return bx >= r[0] && bx <= r[1] && by >= r[2] && by <= r[3] && !(bx === 2 && by === 3); };
export const blockOf = (i) => Math.floor(i / GW / 2) * 5 + ((i % GW) >> 1);
export const sum = (u) => u.inf + u.arc + u.cav;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const relKey = (a, b) => (a < b ? a + '|' + b : b + '|' + a);

export function rnd(S) { const r = makeRng(S.rng); const v = r.next(); S.rng = r.s; return v; }
export const chance = (S, p) => rnd(S) < p;
export const pick = (S, a) => a[Math.floor(rnd(S) * a.length)];
export const nextId = (S) => S.nid++;

export const nat = (S, k) => S.nations[k];
export const natKeys = (S) => Object.keys(S.nations);
export const citiesOf = (S, k) => S.cities.filter((c) => c.owner === k);
export const natPop = (S, k) => citiesOf(S, k).reduce((a, c) => a + c.pop, 0);
export const armiesOf = (S, k) => S.armies.filter((a) => a.nat === k);
export function troops(S, k) {
  let n = 0; for (const c of citiesOf(S, k)) { n += sum(c.gar); for (const t of c.train) n += t.n; }
  for (const a of armiesOf(S, k)) n += sum(a.u); return n;
}
export const troopCap = (S, k) => Math.floor((natPop(S, k) + troops(S, k)) * D.RULES.troopShare);
export const rel = (S, a, b) => S.rel[relKey(a, b)];
export const atWar = (S, a, b) => a !== b && !!a && !!b && rel(S, a, b)?.st === 'war';
export const hostile = (S, a, b) => a !== b && (!b || !a || atWar(S, a, b));
export const canTrade = (S, a, b) => { if (a === b) return false; if (!b || !a) return true; const r = rel(S, a, b); return r.st === 'peace' && r.v > -30 && !(S.contain && (S.contain.target === a || S.contain.target === b)); };

export const genData = (k, i) => D.GENERALS[k][i];
export const onField = (n) => n.gens.map((g, i) => ({ g, i })).filter((x) => x.g.s === 'on');
export const genReady = (g) => g.s === 'on' && !g.cap && !g.hurt && !g.mv && g.army == null;
export function gensIn(S, c) { if (!c.owner) return []; return onField(nat(S, c.owner)).filter((x) => x.g.city === c.id && !x.g.mv && !x.g.cap && x.g.army == null); }
export function mayorOf(S, c) { if (!c.owner) return null; const x = gensIn(S, c).find((y) => y.g.mayor && !y.g.hurt); return x ? x.i : null; }

// 國家＋將領（＋技能）加成，同一項合計上限 20%
export function bonus(S, k, key, gi = null, extra = 0) {
  let v = extra; if (k) v += D.NATIONS[k].fx[key] || 0;
  if (k && gi != null) {
    const g = genData(k, gi), lv = 1 + 0.06 * ((nat(S, k).gens[gi].lv || 1) - 1);
    v += (g.fx[key] || 0) * lv;
    if (key === 'tax') v += g.pol / 2000 * lv;
    if (key === 'atk') v += g.cmd / 1600 * lv;
    if (key === 'def') v += g.mig / 1600 * lv;
  }
  return clamp(v, -D.RULES.capBonus, D.RULES.capBonus);
}
export function atkBonus(S, k, u, gi, extra = {}) {
  let v = (extra[u] || 0) + (extra.atk || 0);
  if (k) v += D.NATIONS[k].fx[u] || 0;
  if (k && gi != null) { const g = genData(k, gi), lv = 1 + 0.06 * ((nat(S, k).gens[gi].lv || 1) - 1); v += ((g.fx[u] || 0) + (g.fx.atk || 0) + g.cmd / 1600) * lv; }
  return clamp(v, -D.RULES.capBonus, D.RULES.capBonus);
}

export const neighbors = (S, id) => S.edges.filter((e) => e.a === id || e.b === id).map((e) => (e.a === id ? e.b : e.a));
export const edgeOf = (S, a, b) => S.edges.find((e) => (e.a === a && e.b === b) || (e.a === b && e.b === a));
const edgeDays = (e) => e.len / D.TERRAIN[e.terr].speed;
// 只能經過 pass(city) 為真的中途城市
export function findPath(S, from, to, pass) {
  const dist = { [from]: 0 }, prev = {}, open = new Set([from]);
  while (open.size) {
    let u = null; for (const x of open) if (u === null || dist[x] < dist[u]) u = x;
    open.delete(u); if (u === to) break;
    if (u !== from && !pass(S.cities[u])) continue;
    for (const e of S.edges) { const v = e.a === u ? e.b : e.b === u ? e.a : -1; if (v < 0) continue; const nd = dist[u] + edgeDays(e); if (dist[v] === undefined || nd < dist[v]) { dist[v] = nd; prev[v] = u; open.add(v); } }
  }
  if (dist[to] === undefined) return null;
  const p = [to]; while (p[0] !== from) p.unshift(prev[p[0]]); return p;
}
export const pathDays = (S, p, speed) => { let d = 0; for (let i = 1; i < p.length; i++) d += edgeDays(edgeOf(S, p[i - 1], p[i])); return d / speed; };
export function distFromCapital(S, c) { const k = nat(S, c.owner).capital; if (!hopCache.has(S)) hopCache.set(S, {}); const m = hopCache.get(S); if (!m[k]) m[k] = hops(S.cities.length, S.edges, k); return m[k][c.id]; }

export function log(S, text, o = {}) {
  S.log.unshift({ d: +S.day.toFixed(1), text, k: o.kind || '', c: o.city ?? null }); if (S.log.length > 120) S.log.length = 120;
  S.ev.push({ text, ...o });
}
export const isPlayer = (S, k) => k === S.player;
export const cityName = (S, id) => S.cities[id].name;
export function nearestOwn(S, k, from) {
  const h = hops(S.cities.length, S.edges, from); let b = null; for (const c of citiesOf(S, k)) if (c.id !== from && (!b || h[c.id] < h[b.id])) b = c; return b;
}
export const dateOf = (day) => { const d = Math.floor(day), y = Math.floor(d / D.YEAR_DAYS), s = Math.floor((d % D.YEAR_DAYS) / D.SEASON_DAYS); return { y: y + 1, s, d: (d % D.SEASON_DAYS) + 1 }; };
