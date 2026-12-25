// 外交、圍堵、敵國決策
import * as D from './data.js';
import * as K from './core.js';
import * as E from './econ.js';
import * as W from './war.js';
import { autoBuild } from './auto.js';
const { RULES: R } = D;

export function setWar(S, a, b, why) { const r = K.rel(S, a, b); if (r.st === 'war') return; r.st = 'war'; r.since = S.day; r.v = Math.min(r.v, -50); r.loss = {}; r.by = a; const P = K.isPlayer(S, a) || K.isPlayer(S, b); K.log(S, `${D.NATIONS[a].n}${why || ''}向${D.NATIONS[b].n}宣戰`, { kind: P ? (K.isPlayer(S, a) ? 'war' : 'bad') : 'world', slow: P ? 1 : 0 }); }
export function setPeace(S, a, b) {
  const r = K.rel(S, a, b); if (r.st !== 'war') return; r.st = 'peace'; r.truce = S.day + 80; r.v = Math.max(r.v, -20); const P = K.isPlayer(S, a) || K.isPlayer(S, b);
  for (const x of S.armies.slice()) { if (x.nat !== a && x.nat !== b) continue; const o = x.nat === a ? b : a; const bt = S.battles.find((q) => q.armies[0] === x.id || q.darmy === x.id); if (bt && [bt.att, bt.def].includes(o)) { if (bt.armies[0] === x.id) W.endBattle(S, bt, 'void'); } else if (S.cities[x.path[x.path.length - 1]].owner === o && !x.back) W.turnBack(S, x); }
  K.log(S, `${D.NATIONS[a].n}與${D.NATIONS[b].n}停戰`, { kind: P ? 'good' : 'world' });
}
export const strength = (S, k) => K.troops(S, k) + K.natPop(S, k) * 0.04;
export const warScore = (S, a, b) => { const r = K.rel(S, a, b), l = r.loss || {}; return (l[b] || 0) - (l[a] || 0); };
export function peaceOdds(S, me, foe, gold) { // 敵國 foe 是否接受玩家 me 的停戰
  const r = K.rel(S, me, foe), days = S.day - r.since; if (S.contain && (S.contain.target === me || S.contain.target === foe) && S.day < S.contain.until - 40) return 0.05 + gold / 4000;
  let p = 0.1 + Math.min(0.35, days / 200) + (strength(S, me) / (strength(S, foe) + 1) - 1) * 0.35 + warScore(S, me, foe) / 400 + gold / (400 + K.natPop(S, foe) * 0.6); if (S.opts.aggr === 'peace') p += 0.4; if (S.opts.aggr === 'war') p -= 0.12; return K.clamp(p, 0.02, 0.95);
}
export function askPeace(S, me, foe, gold) { const r = K.rel(S, me, foe); if (r.ask && S.day < r.ask) return 'wait'; r.ask = S.day + 10; if (K.nat(S, me).gold < gold) return 'gold'; if (!K.chance(S, peaceOdds(S, me, foe, gold))) return 'no'; K.nat(S, me).gold -= gold; K.nat(S, foe).gold += gold; setPeace(S, me, foe); return 'yes'; }
export function gift(S, me, k, gold) { const n = K.nat(S, me); if (n.gold < gold) return 0; n.gold -= gold; K.nat(S, k).gold += gold; const r = K.rel(S, me, k), v = Math.round(gold / (8 + K.natPop(S, k) / 150)); r.v = K.clamp(r.v + v, -100, 100); return v; }

function contain(S) { // 後期圍堵
  const n = S.cities.length, active = K.natKeys(S).filter((k) => K.nat(S, k).alive);
  if (S.contain) { const t = S.contain.target; if (K.citiesOf(S, t).length / n < R.containOff || S.day >= S.contain.until) { S.containCool[t] = S.day + R.containCool; const who = S.contain; S.contain = null; K.log(S, `對${D.NATIONS[t].n}的圍堵結束`, { kind: K.isPlayer(S, t) ? 'good' : 'world' }); if (who.war) for (const k of who.war) if (K.atWar(S, k, t) && K.nat(S, k).alive && !K.isPlayer(S, k)) setPeace(S, k, t); } return; }
  if (active.length < 3) return;
  for (const k of active) { if (K.citiesOf(S, k).length / n < R.containOn - 1e-9 || S.day < (S.containCool[k] || 0)) continue;
    S.contain = { target: k, until: S.day + R.containDays, war: [] }; K.log(S, `${D.NATIONS[k].n}過於強大，各國結盟圍堵${S.opts.aggr === 'peace' ? '，停止與它貿易' : ''}，最多 2 年`, { kind: K.isPlayer(S, k) ? 'bad' : 'world', slow: 1, big: K.isPlayer(S, k) ? 1 : 0 });
    if (S.opts.aggr !== 'peace') for (const m of active) if (m !== k) { if (K.isPlayer(S, m)) { S.offers.push({ id: K.nextId(S), kind: 'contain', from: k, until: S.day + 30 }); S.ev.push({ offer: 1, slow: 1 }); } else if (!K.atWar(S, m, k) && S.day > (K.rel(S, m, k).truce || 0)) { setWar(S, m, k, '加入圍堵，'); S.contain.war.push(m); } }
    return; }
}
export function dailyDiplo(S) {
  for (const key in S.rel) { const r = S.rel[key]; if (r.st === 'peace') { r.v += (5 - r.v) * 0.004; } }
  if (Math.floor(S.day) % 5 === 0) contain(S); S.offers = S.offers.filter((o) => o.until > S.day);
}

const tot = (u) => u.inf + u.arc + u.cav;
export function defenseOf(S, c) { let tw = 0; for (const t of c.towers) if (t && t.l > 0) tw += D.TOWER_DMG[t.l]; const best = c.owner ? K.gensIn(S, c).length > 0 : false; return tot(c.gar) * (1.12 + D.TERRAIN[c.terr].def) * (best ? 1.12 : 1) + c.wallHp * 0.085 + tw * 3.2 + 4; }
const frontier = (S, c) => K.neighbors(S, c.id).some((i) => S.cities[i].owner !== c.owner);
function threat(S, k, c) { let t = 0; for (const a of S.armies) if (K.atWar(S, a.nat, k) && a.path.slice(a.leg).includes(c.id) && !a.back) t += tot(a.u); for (const i of K.neighbors(S, c.id)) { const o = S.cities[i]; if (o.owner && K.atWar(S, k, o.owner)) t = Math.max(t, tot(o.gar) * 0.6); } return t; }

export function aiNation(S, k) {
  const n = K.nat(S, k), A = n.ai, list = K.citiesOf(S, k), aggr = S.opts.aggr; if (!list.length) return;
  for (const c of list) autoBuild(S, c, c.focus || 'balance', K.atWar(S, k, S.player) ? 40 : 0);
  if (Math.floor(S.day) % 3 !== A.off % 3) return;
  // 稅率、庫存
  n.tax = n.gold < 40 && list.every((c) => c.order > 60) ? 'high' : list.some((c) => c.order < 45) && n.gold > 150 ? 'low' : 'mid';
  for (const c of list) { c.min = { bread: 20 + c.pop * 0.06, plank: 20, wood: 10, brick: n.tier ? 14 : 0, tool: n.tier ? 5 : 0, weapon: n.tier ? 10 : 0, stone: 16, clothes: c.lvl >= 3 ? 8 : 0 }; const hu = D.HALL_UP[c.lvl + 1]; if (hu && !E.hallBlock(S, c)) for (const g in hu.goods) c.min[g] = Math.max(c.min[g] || 0, hu.goods[g]); if (c.lvl === 5 && c.id === n.capital && !E.count(c, 'wonder')) Object.assign(c.min, { plank: 200, brick: 300, stone: 300, tool: 60 }); for (const g of ['bread', 'plank', 'wood']) { if (n.gold > 60 && c.stock[g] < (g === 'bread' ? 12 + E.foodNeed(S, c) * 3 : 0) && (g !== 'bread' || c.stock.bread + c.stock.fish < 12 + E.foodNeed(S, c) * 3)) E.marketBuy(S, c, g, 8); } const cap = E.storeCap(c); for (const g of D.GOOD_KEYS) if (c.stock[g] > Math.max(cap * 0.55, (c.min[g] || 0) * 1.1)) E.marketSell(S, c, g, 25); }
  // 將領
  const on = K.onField(n), pool = n.gens.map((g, i) => ({ g, i })).filter((x) => x.g.s === 'pool'), wantG = Math.min(R.maxGenerals, 1 + list.length + (n.tier ? 1 : 0));
  if (on.length < wantG && pool.length && n.gold > W.hireCost(S, k) + 120) { const needM = on.filter((x) => D.GENERALS[k][x.i].type !== 'm').length < list.length, v = (x) => { const g = D.GENERALS[k][x.i]; return needM ? g.pol : g.cmd + g.mig * 0.5; }; W.hire(S, k, pool.reduce((a, x) => (v(x) > v(a) ? x : a)).i); }
  for (const x of on) { if (x.g.cap && n.gold > W.ransomCost(S, k, x.i) + 300 && K.chance(S, 0.1) && !K.isPlayer(S, x.g.cap.by)) W.ransom(S, k, x.i); }
  const idle = on.filter((x) => K.genReady(x.g) && !x.g.mayor).sort((a, b) => D.GENERALS[k][b.i].pol - D.GENERALS[k][a.i].pol);
  for (const c of list.slice().sort((a, b) => b.pop - a.pop)) if (K.mayorOf(S, c) == null && !on.some((x) => x.g.mv && x.g.mv.to === c.id)) { const x = idle.find((y) => D.GENERALS[k][y.i].type !== 'm'); if (!x) break; idle.splice(idle.indexOf(x), 1); if (x.g.city === c.id) W.setMayor(S, k, x.i); else W.moveGen(S, k, x.i, c.id, true); }
  // 徵兵
  const war = K.natKeys(S).some((m) => m !== k && K.atWar(S, k, m)), share = war ? 0.98 : { peace: 0.6, normal: 0.75, war: 0.92 }[aggr], room = K.troopCap(S, k) * share - K.troops(S, k);
  if (room > 4 && n.gold > 70 && n.tier) for (const c of list.slice().sort((a, b) => threat(S, k, b) - threat(S, k, a) || (frontier(S, b) ? 1 : 0) - (frontier(S, a) ? 1 : 0))) { if (c.train.length) continue; const us = D.UKEYS.filter((u) => E.campCap(c, u) - c.gar[u] > 3); if (!us.length) continue; const u = K.pick(S, us), q = Math.min(20, room, E.campCap(c, u) - c.gar[u]), nw = Math.ceil(q * D.UNITS[u].weapon - c.stock.weapon); if (nw > 0 && n.gold > 140) E.marketBuy(S, c, 'weapon', nw); E.train(S, c, u, Math.floor(q)); if (n.gold < 70) break; }
  if (Math.floor(S.day) % 6 !== A.off % 6 || n.tier < 1) return;
  military(S, k, n, list, aggr); politics(S, k, n, list, aggr);
}
function bestGen(S, k, c) { const l = K.gensIn(S, c).filter((x) => K.genReady(x.g) && (!x.g.mayor || D.GENERALS[k][x.i].cmd > 80)); if (!l.length) return null; const v = (x) => { const g = D.GENERALS[k][x.i]; return g.cmd + g.mig * 0.5 - (x.g.mayor ? 60 : 0); }; return l.reduce((a, x) => (v(x) > v(a) ? x : a)).i; }
function military(S, k, n, list, aggr) {
  // 支援受威脅的城
  for (const c of list) { const t = threat(S, k, c); if (t > tot(c.gar) * 0.9 && t > 5) for (const i of K.neighbors(S, c.id)) { const o = S.cities[i]; if (o.owner !== k || o.battle || threat(S, k, o) > tot(o.gar) * 0.6) continue; const u = part(o.gar, 0.55); if (tot(u) > 8) W.sendArmy(S, o.id, c.id, u, null); } }
  if (K.armiesOf(S, k).some((a) => a.goal)) return; const wars = K.natKeys(S).filter((m) => K.atWar(S, k, m));
  const targets = []; for (const c of list) if (!c.battle) for (const i of K.neighbors(S, c.id)) { const t = S.cities[i]; if (t.owner === k || t.battle) continue; if (t.owner && !wars.includes(t.owner)) continue; targets.push({ t, c }); }
  if (!targets.length) { gather(S, k, list); return; } if (S.day - (n.lastWin ?? -99) < (aggr === 'war' ? 45 : 90) && !wars.length) return;
  const need = { peace: 1.35, normal: 1.25, war: 1.1 }[aggr]; let best = null;
  for (const { t, c } of targets) { const hold = threat(S, k, c) > 0 ? 0.35 : 0.12, f = tot(c.gar) * (1 - hold), d = defenseOf(S, t), q = f / d; const v = q + (t.hub ? (aggr === 'war' ? 0.25 : 0.1) : 0) + (t.owner ? 0.1 : 0); if (!best || v > best.v) best = { v, q, t, c, hold, d }; }
  if (best.q >= need) { const g = bestGen(S, k, best.c); if (g == null && !K.chance(S, 0.35)) { fetchGen(S, k, best.c); return; } const a = W.sendArmy(S, best.c.id, best.t.id, part(best.c.gar, 1 - best.hold), g); if (a) a.goal = 1; } else gather(S, k, list, best.c, best.d * need);
}
function fetchGen(S, k, c) { const l = K.onField(K.nat(S, k)).filter((x) => K.genReady(x.g) && !x.g.mayor && x.g.city !== c.id); if (l.length) W.moveGen(S, k, l.sort((a, b) => D.GENERALS[k][b.i].cmd - D.GENERALS[k][a.i].cmd)[0].i, c.id); }
const part = (g, f) => ({ inf: Math.floor(g.inf * f), arc: Math.floor(g.arc * f), cav: Math.floor(g.cav * f) });
function gather(S, k, list, to) { if (!to) { const fr = list.filter((c) => frontier(S, c)); if (!fr.length) return; to = fr.reduce((a, c) => (tot(c.gar) > tot(a.gar) ? c : a)); } const cap = D.UKEYS.reduce((a, u) => a + E.campCap(to, u), 0); if (tot(to.gar) > cap * 1.4) return; for (const c of list) { if (c === to || c.battle || threat(S, k, c) > 0) continue; const u = part(c.gar, frontier(S, c) ? 0.4 : 0.75); if (tot(u) > 14) W.sendArmy(S, c.id, to.id, u, bestGenFree(S, k, c)); } }
const bestGenFree = (S, k, c) => { const l = K.gensIn(S, c).filter((x) => K.genReady(x.g) && !x.g.mayor); return l.length ? l[0].i : null; };
function politics(S, k, n, list, aggr) {
  const me = strength(S, k), adj = new Set(); for (const c of list) for (const i of K.neighbors(S, c.id)) { const o = S.cities[i].owner; if (o && o !== k) adj.add(o); }
  for (const m of K.natKeys(S)) { if (m === k || !K.atWar(S, k, m) || K.nat(S, m).alive === false) continue; const r = K.rel(S, k, m), days = S.day - r.since; if (S.contain && [k, m].includes(S.contain.target) && S.day < S.contain.until - 40) continue;
    const tired = days > (aggr === 'war' ? 110 : aggr === 'normal' ? 60 : 30) && (warScore(S, k, m) < 0 || days > 200 || !adj.has(m) || me < strength(S, m)); if (!tired || !K.chance(S, 0.25)) continue;
    if (K.isPlayer(S, m)) { if (!S.offers.some((o) => o.kind === 'peace' && o.from === k)) { const pay = me < strength(S, m) * 0.7 ? Math.floor(Math.min(n.gold * 0.3, 400) / 10) * 10 : 0; S.offers.push({ id: K.nextId(S), kind: 'peace', from: k, gold: pay, until: S.day + 20 }); S.ev.push({ offer: 1, slow: 1 }); } } else setPeace(S, k, m); }
  if (aggr === 'peace') return; const start = aggr === 'war' ? 240 : 400; if (S.day < start || K.natKeys(S).some((m) => K.atWar(S, k, m))) return;
  // 有中立目標時優先擴張
  for (const m of adj) { const r = K.rel(S, k, m); if (S.day < (r.truce || 0) || (r.v > 35 && aggr !== 'war') || r.v > 70) continue; const q = me / (strength(S, m) + 1), need = aggr === 'war' ? 1.15 : 1.5, border = list.some((c) => K.neighbors(S, c.id).some((i) => S.cities[i].owner === m && tot(c.gar) * 1.2 > defenseOf(S, S.cities[i]))); const hub = list.some((c) => K.neighbors(S, c.id).some((i) => S.cities[i].owner === m && S.cities[i].hub)); if ((q > need || (aggr === 'war' && hub && q > 1)) && border && K.chance(S, aggr === 'war' ? 0.14 : 0.06)) { setWar(S, k, m); return; } }
}
