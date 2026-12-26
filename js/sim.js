// 遊戲主體：開新局、推進時間、勝利判定
import * as D from './data.js';
import * as K from './core.js';
import * as E from './econ.js';
import * as W from './war.js';
import * as A from './ai.js';
import { generateMap, hops } from './mapgen.js';
import { makeRng } from './rng.js';
import { autoBuild, presetCity } from './auto.js';

export const DEFAULTS = { nation: 'ox', count: 5, foes: null, cities: 12, aggr: 'normal', win: { conquer: true, econ: true, wonder: true }, conquerPct: 60 };
export function newGame(o = {}) {
  o = { ...DEFAULTS, ...o, win: { ...DEFAULTS.win, ...(o.win || {}) } }; const seed = (o.seed ?? Math.floor(Math.random() * 1e9)) >>> 0, r = makeRng(seed + 11);
  const foes = o.foes && o.foes.length ? o.foes : r.shuffle(D.NATION_KEYS.filter((k) => k !== o.nation)).slice(0, o.count - 1), keys = [o.nation, ...foes], m = generateMap(seed, o.cities, keys.length), names = r.shuffle(D.NEUTRAL_NAMES);
  const S = { v: D.VERSION, seed: m.seed, rng: (seed ^ 0x5bd1e995) >>> 0, nid: 1, day: 0, st: 0, player: o.nation, map: m.seed, opts: { aggr: o.aggr, win: o.win, conquerPct: o.conquerPct, autoSkill: false, autoNew: false, reserve: 150 }, blocked: m.blocked, edges: m.edges, cities: [], nations: {}, rel: {}, armies: [], battles: [], carts: [], routes: [], offers: [], log: [], hist: [], ev: [], contain: null, containCool: {}, won: [], goal: 0 };
  const st = r.shuffle(m.starts), D0 = m.starts.map((s) => hops(m.n, m.edges, s));
  m.cities.forEach((t, i) => {
    const z = st.indexOf(i), k = z >= 0 ? keys[z] : null, far = Math.min(...D0.map((d) => d[i]));
    const c = { id: i, x: t.x, y: t.y, terr: t.terr, hub: t.hub, name: k ? D.NATIONS[k].cities[0] : names.pop(), owner: k, seed: r.int(1, 99999), pop: k ? 100 : Math.round(r.range(130, 210) + (t.hub ? 90 : 0)), lvl: k || !t.hub ? 1 : 2, wall: t.hub ? 2 : 1, wallHp: 0, order: 65, plots: Array(140).fill(null), towers: Array(12).fill(null), stock: Object.fromEntries(D.GOOD_KEYS.map((g) => [g, 0])), mkt: Object.fromEntries(D.GOOD_KEYS.map((g) => [g, 1])), min: {}, sell: {}, gar: { inf: 0, arc: 0, cav: 0 }, garMax: 0, train: [], auto: false, focus: 'balance', hungry: 0, clad: 1, taken: 0, hallUp: 0, wallUp: 0, battle: null, net: {}, tax: 0, grow: 0 };
    c.wallHp = E.wallMax(c);
    if (k) { Object.assign(c.stock, { wood: 80, plank: 20, bread: 60 }); }
    else { const g = Math.round((t.hub ? r.range(62, 84) : r.range(24, 38)) * (1 + 0.1 * Math.max(0, far - 1))), a = r.range(0.3, 0.5), b = r.range(0.25, 0.4); c.gar = { inf: Math.round(g * a), arc: Math.round(g * b), cav: 0 }; c.gar.cav = g - c.gar.inf - c.gar.arc; c.garMax = Math.round(g * 1.35); presetCity(S, c, r); if (t.hub) { c.towers[0] = { l: 1, b: 0 }; c.towers[1] = { l: 1, b: 0 }; } Object.assign(c.stock, { bread: 40, wood: 30, plank: 20 }); }
    S.cities.push(c);
  });
  keys.forEach((k, z) => {
    const n = S.nations[k] = { key: k, alive: true, gold: 300 * D.NATIONS[k].startGold, capital: st[z], tax: 'mid', tier: 0, gens: D.GENERALS[k].map(() => ({ s: 'pool', city: null, mayor: 0, army: null, hurt: 0, cap: null, mv: null, xp: 0, lv: 1 })), inc: 0, season: 0, seasons: [], wonder: 0, streak: 0, ai: { off: z * 2 + 1 }, rep: null };
    const i = D.GENERALS[k].findIndex((g) => g.type === 'c'); Object.assign(n.gens[i], { s: 'on', city: st[z], mayor: 1 });
  });
  for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) S.rel[K.relKey(keys[i], keys[j])] = { v: Math.round(r.range(-5, 15)), st: 'peace', since: 0 };
  return S;
}
function daily(S) {
  for (const k of K.natKeys(S)) if (K.nat(S, k).alive) E.dailyNation(S, k);
  for (const c of S.cities) if (!c.owner) E.dailyNeutral(S, c);
  W.dailyArmies(S); W.dailyGens(S); A.dailyDiplo(S); E.runRoutes(S);
  for (const k of K.natKeys(S)) { if (!K.nat(S, k).alive) continue; if (!K.isPlayer(S, k)) A.aiNation(S, k); else for (const c of K.citiesOf(S, k)) if (c.auto && K.nat(S, k).tier >= 2) autoBuild(S, c, c.focus, S.opts.reserve); }
  // 來襲警告
  for (const a of S.armies) if (a.hid && visibleArmy(S, a)) { a.hid = 0; const t = S.cities[a.path[a.path.length - 1]]; if (K.isPlayer(S, t.owner) && !a.back) K.log(S, `${D.NATIONS[a.nat].n}約 ${Math.round(K.sum(a.u))} 人正朝${t.name}前進，約 ${Math.ceil(W.etaOf(S, a))} 天後抵達`, { kind: 'bad', city: t.id, slow: 1 }); }
  if (Math.floor(S.day) % D.SEASON_DAYS === 0) seasonEnd(S); victory(S);
}
export function visibleCity(S, c) { if (!c.owner || c.owner !== S.player) return K.neighbors(S, c.id).some((i) => S.cities[i].owner === S.player); return true; }
export function visibleArmy(S, a) {
  if (a.nat === S.player) return true; const p = a.path[a.leg], q = a.path[a.leg + 1] ?? p, own = (i) => S.cities[i].owner === S.player; if (own(p) || own(q)) return true;
  if (D.NATIONS[S.player].scout) return [...K.neighbors(S, p), ...K.neighbors(S, q)].some(own); return false;
}
function seasonEnd(S) {
  const live = K.natKeys(S).filter((k) => K.nat(S, k).alive), all = live.reduce((a, k) => a + Math.max(0, K.nat(S, k).season), 0);
  for (const k of live) { const n = K.nat(S, k); n.share = all > 0 ? n.season / all : 0; n.streak = n.share > 0.5 && live.length > 1 ? n.streak + 1 : 0; n.seasons.push(Math.round(n.season)); if (n.seasons.length > 40) n.seasons.shift(); n.season = 0; if (k === S.player && n.streak > 0 && n.streak < 4 && S.opts.win.econ) K.log(S, `我國收入占各國合計 ${Math.round(n.share * 100)}%，已連續 ${n.streak} 季過半`, { kind: 'good' }); }
}
export const conquerNeed = (S) => Math.ceil(S.cities.length * S.opts.conquerPct / 100);
function victory(S) {
  const w = S.opts.win, hit = (k, t) => { const id = k + ':' + t; if (S.won.includes(id)) return; S.won.push(id); if (S.over) return; S.over = { res: k === S.player ? 'win' : 'foe', by: k, type: t }; };
  for (const k of K.natKeys(S)) { const n = K.nat(S, k); if (!n.alive) continue; if (w.conquer && K.citiesOf(S, k).length >= conquerNeed(S)) hit(k, 'conquer'); if (w.econ && n.streak >= 4) hit(k, 'econ'); if (w.wonder && n.wonder && S.cities[n.capital].lvl >= 5) hit(k, 'wonder'); }
}
// 推進一步（0.1 天）
export function step(S) {
  if (S.over && !S.over.seen) return; const dt = D.STEP; S.st++; S.day = Math.round(S.st) / 10;
  W.moveArmies(S, dt); if (S.battles.length) W.battleStep(S); E.moveCarts(S, dt); for (const c of S.cities) if (c.train.length) E.moveTrain(c, dt);
  if (S.st % 10 === 0) daily(S);
  if (K.nat(S, S.player).alive) E.checkTier(S, S.player);
}
