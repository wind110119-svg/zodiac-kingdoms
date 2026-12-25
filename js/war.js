// 軍隊、野戰、攻城、將領命運
import * as D from './data.js';
import * as K from './core.js';
import * as E from './econ.js';
const { RULES: R } = D, U0 = () => ({ inf: 0, arc: 0, cav: 0 });
export const BK = 0.012;   // 每回合（0.1 天）每名士兵的擊倒數

export const armySpeed = (S, a) => { const only = a.u.cav > 0 && a.u.inf + a.u.arc < 0.5; return R.marchSpeed * (1 + K.bonus(S, a.nat, 'march', a.gen)) * (only ? D.UNITS.cav.speed * (1 + (D.NATIONS[a.nat].fx.cavspd || 0)) : 1); };
export const marchPath = (S, k, a, b) => K.findPath(S, a, b, (c) => c.owner === k);
export function sendArmy(S, from, to, u, gen = null) {
  const c = S.cities[from], k = c.owner, path = marchPath(S, k, from, to); if (!path || from === to || c.battle) return null;
  for (const t of D.UKEYS) u[t] = Math.min(Math.floor(u[t] || 0), Math.floor(c.gar[t])); if (K.sum(u) < 1) return null;
  for (const t of D.UKEYS) c.gar[t] -= u[t]; const a = { id: K.nextId(S), nat: k, u: { ...u }, n0: K.sum(u), gen, path, leg: 0, pos: 0, st: 'march', home: from };
  if (gen != null) { const g = K.nat(S, k).gens[gen]; g.army = a.id; g.mayor = 0; } S.armies.push(a);
  const t = S.cities[to]; if (t.owner && K.isPlayer(S, t.owner) && t.owner !== k) a.hid = 1; return a;
}
export const armyXY = (S, a) => { const p = a.path[a.leg], q = a.path[a.leg + 1]; if (q === undefined) { const c = S.cities[p]; return [c.x, c.y]; } return edgeXY(S, p, q, a.pos); };
export function edgeXY(S, p, q, t) { const e = K.edgeOf(S, p, q), pts = e.pts, r = e.a === p ? t : 1 - t, f = r * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), o = f - i; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * o, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * o]; }
export function etaOf(S, a) { let d = 0; const sp = armySpeed(S, a); for (let i = a.leg; i < a.path.length - 1; i++) { const e = K.edgeOf(S, a.path[i], a.path[i + 1]); d += e.len / D.TERRAIN[e.terr].speed / sp * (i === a.leg ? 1 - a.pos : 1); } return d; }
export const pathEta = (S, k, path, u, gen) => etaOf(S, { nat: k, path, leg: 0, pos: 0, u, gen });
export function removeArmy(S, a) { const i = S.armies.indexOf(a); if (i >= 0) S.armies.splice(i, 1); }
function settle(S, a, c) { // 進駐自己的城
  for (const t of D.UKEYS) c.gar[t] += Math.round(a.u[t]); if (a.gen != null) { const g = K.nat(S, a.nat).gens[a.gen]; g.army = null; g.city = c.id; } removeArmy(S, a);
}
export function turnBack(S, a) { // 掉頭；回最近的自己城市
  a.st = 'march'; a.back = 1; const p = a.path[a.leg], q = a.path[a.leg + 1];
  if (q !== undefined && S.cities[p].owner === a.nat) { a.path = [q, p]; a.leg = 0; a.pos = 1 - a.pos; return; }
  const at = q === undefined ? p : a.pos > 0.5 ? q : p, own = S.cities[at].owner === a.nat ? S.cities[at] : K.nearestOwn(S, a.nat, at); if (!own) { removeArmy(S, a); return; }
  const path = K.findPath(S, at, own.id, () => true); if (!path || path.length < 2) { settle(S, a, own); return; } a.path = path; a.leg = 0; a.pos = 0;
}
export function moveArmies(S, dt) {
  for (const a of S.armies.slice()) {
    if (a.st !== 'march' || !S.armies.includes(a)) continue; const e = K.edgeOf(S, a.path[a.leg], a.path[a.leg + 1]);
    const p0 = a.pos; a.pos += armySpeed(S, a) * D.TERRAIN[e.terr].speed * dt / e.len;
    const foe = S.armies.find((b) => b !== a && b.st === 'march' && K.atWar(S, a.nat, b.nat) && !b.back && !a.back && meets(a, b, p0)); if (foe) { startField(S, a, foe, e); continue; }
    if (a.pos < 1) continue; a.pos = 0; a.leg++; const c = S.cities[a.path[a.leg]], last = a.leg === a.path.length - 1;
    if (c.owner === a.nat) { if (last) { settle(S, a, c); if (K.isPlayer(S, a.nat)) S.ev.push({ text: `部隊抵達${c.name}`, kind: 'info' }); } continue; }
    if (a.back) { if (last) { const o = K.nearestOwn(S, a.nat, c.id); if (!o) { removeArmy(S, a); continue; } a.path = K.findPath(S, c.id, o.id, () => true); a.leg = 0; } continue; }
    if (K.hostile(S, a.nat, c.owner)) arrive(S, a, c); else { a.leg--; a.pos = 0.99; turnBack(S, a); }
  }
}
function meets(a, b, p0) { const [p, q] = [a.path[a.leg], a.path[a.leg + 1]], [r, s] = [b.path[b.leg], b.path[b.leg + 1]]; if (p === s && q === r) { const bp = 1 - b.pos; return a.pos >= bp && p0 <= bp + 0.12; } return p === r && q === s && Math.abs(a.pos - b.pos) < 0.02; }

function defGeneral(S, c) { const l = K.gensIn(S, c).filter((x) => !x.g.hurt); if (!l.length) return null; const v = (x) => { const g = K.genData(c.owner, x.i); return g.cmd + g.mig; }; return l.reduce((a, x) => (v(x) > v(a) ? x : a)).i; }
function arrive(S, a, c) {
  const b = c.battle && S.battles.find((x) => x.id === c.battle);
  if (b) { if (b.att === a.nat) { const m = S.armies.find((x) => x.id === b.armies[0]); for (const t of D.UKEYS) m.u[t] += a.u[t]; m.n0 += K.sum(a.u); b.a0 += K.sum(a.u); if (a.gen != null) { const g = K.nat(S, a.nat).gens[a.gen]; if (m.gen == null) { m.gen = a.gen; g.army = m.id; b.ag = a.gen; } else { b.extra = b.extra || []; b.extra.push(a.gen); g.army = m.id; } } removeArmy(S, a); } else { a.leg--; a.pos = 0.97; } return; }
  a.st = 'siege'; const id = K.nextId(S); c.battle = id; const player = K.isPlayer(S, a.nat) || K.isPlayer(S, c.owner);
  S.battles.push({ id, kind: 'siege', att: a.nat, def: c.owner, armies: [a.id], city: c.id, terr: c.terr, phase: 'approach', r: 0, a0: K.sum(a.u), d0: K.sum(c.gar), ag: a.gen, dg: defGeneral(S, c), buffs: [], cd: { a: 5, d: 5 }, hist: [] });
  if (player) K.log(S, K.isPlayer(S, a.nat) ? `我軍抵達${c.name}，開始攻城` : `${D.NATIONS[a.nat].n}正在攻打${c.name}`, { kind: K.isPlayer(S, a.nat) ? 'war' : 'bad', city: c.id, battle: id, slow: 1 });
}
function startField(S, a, b, e) {
  a.st = b.st = 'field'; const own = (x) => (S.cities[x.path[x.leg]].owner === x.nat ? 1 : 0) + (S.cities[x.path[x.leg + 1]].owner === x.nat ? 1 : 0); let [at, df] = own(a) > own(b) ? [b, a] : [a, b]; const id = K.nextId(S);
  S.battles.push({ id, kind: 'field', att: at.nat, def: df.nat, armies: [at.id], darmy: df.id, edge: S.edges.indexOf(e), terr: e.terr, phase: 'field', r: 0, a0: K.sum(at.u), d0: K.sum(df.u), ag: at.gen, dg: df.gen, buffs: [], cd: { a: 3, d: 3 }, hist: [] });
  if (K.isPlayer(S, a.nat) || K.isPlayer(S, b.nat)) K.log(S, `我軍在路上遇到${D.NATIONS[K.isPlayer(S, a.nat) ? b.nat : a.nat].n}的部隊，展開野戰`, { kind: 'war', battle: id, slow: 1 });
}
export const attArmy = (S, b) => S.armies.find((x) => x.id === b.armies[0]);
export const defUnits = (S, b) => (b.kind === 'siege' ? S.cities[b.city].gar : S.armies.find((x) => x.id === b.darmy)?.u);
const buff = (b, side) => { const o = {}; for (const f of b.buffs) if (f.side === side) o[f.k] = (o[f.k] || 0) + f.v; return o; };
function hits(S, k, gi, u, e, x, eff) { // 造成的傷亡（依對方兵種）
  const te = K.sum(e) || 1, out = U0(); for (const t of D.UKEYS) { if (u[t] <= 0) continue; const w = eff ? eff[t] : 1, base = u[t] * BK * w * (1 + K.atkBonus(S, k, t, gi, x)); for (const f of D.UKEYS) if (e[f] > 0) out[f] += base * (e[f] / te) * (D.UNITS[t].beats === f ? D.COUNTER : D.UNITS[f].beats === t ? D.COUNTERED : 1); } return out;
}
const lose = (u, h, k = 1) => { let n = 0; for (const t of D.UKEYS) { const v = Math.min(u[t], h[t] * k); u[t] -= v; n += v; } return n; };
const scale = (u, f) => { const n = K.sum(u) * f; for (const t of D.UKEYS) u[t] *= 1 - f; return n; };

export function useSkill(S, b, side) {
  const k = side === 'a' ? b.att : b.def, gi = side === 'a' ? b.ag : b.dg; if (!k || gi == null || b.cd[side] > 0) return false; const id = K.genData(k, gi).act; if (!id) return false;
  const s = D.ACTIVES[id], me = side === 'a' ? attArmy(S, b).u : defUnits(S, b), foe = side === 'a' ? defUnits(S, b) : attArmy(S, b).u, m0 = side === 'a' ? b.a0 : b.d0, c = b.kind === 'siege' ? S.cities[b.city] : null, atWall = side === 'a' && c && b.phase === 'wall';
  b.cd[side] = s.cd; const other = side === 'a' ? 'd' : 'a';
  if (s.fx && !(s.ram && !s.fx.inf && atWall)) for (const x in s.fx) b.buffs.push({ side, k: x, v: s.fx[x], left: s.dur }); if (s.foe) for (const x in s.foe) b.buffs.push({ side: other, k: x, v: s.foe[x], left: s.dur });
  if (s.heal) { const lost = Math.max(0, m0 - K.sum(me)), h = Math.min(lost, m0 * s.heal), t = K.sum(me) || 1; for (const u of D.UKEYS) me[u] += h * me[u] / t; }
  if (s.hit) scale(foe, s.hit); if (s.ram && atWall) c.wallHp -= E.wallMax(c) * s.ram; if (s.hitField && !atWall) scale(foe, s.hitField);
  b.flash = { side, n: s.n, r: b.r }; return true;
}
export function battleStep(S) {
  for (const b of S.battles.slice()) {
    const a = attArmy(S, b), D0 = defUnits(S, b), c = b.kind === 'siege' ? S.cities[b.city] : null; if (!a || !D0) { endBattle(S, b, 'void'); continue; }
    b.r++; b.cd.a = Math.max(0, b.cd.a - 1); b.cd.d = Math.max(0, b.cd.d - 1); b.buffs = b.buffs.filter((f) => f.left-- > 0);
    if (b.ag == null || !K.isPlayer(S, b.att) || S.opts.autoSkill) { if (b.r > 6 && b.phase !== 'approach') useSkill(S, b, 'a'); } if (b.def && (!K.isPlayer(S, b.def) || S.opts.autoSkill)) { if (b.r > 8 && b.phase !== 'approach') useSkill(S, b, 'd'); }
    const xa = buff(b, 'a'), xd = buff(b, 'd'), tdef = D.TERRAIN[b.terr].def, dDef = (1 + tdef) * (1 + K.bonus(S, b.def, 'def', b.dg, xd.guard || 0)), aDef = 1 + K.clamp(xa.guard || 0, 0, 0.2);
    if (c && b.phase !== 'city') { // 箭塔
      let dmg = 0; for (const t of c.towers) if (t && t.l > 0) dmg += D.TOWER_DMG[t.l]; dmg = dmg / 10 * (1 + K.bonus(S, b.def, 'tower')) * (b.phase === 'approach' ? 0.7 : 1); const n = K.sum(a.u); if (n > 0) scale(a.u, Math.min(1, dmg / aDef / n));
    }
    if (b.phase === 'approach') { if (b.r >= 10) b.phase = 'wall'; }
    else if (b.phase === 'wall') {
      const ha = hits(S, b.att, b.ag, a.u, D0, xa, { inf: 0.22, arc: 0.45, cav: 0.15 }), hd = hits(S, b.def, b.dg, D0, a.u, xd, { inf: 0.35, arc: 0.9, cav: 0.25 }); lose(D0, ha, 1 / dDef); lose(a.u, hd, 1 / aDef);
      let w = 0; for (const t of D.UKEYS) w += a.u[t] * D.UNITS[t].wall; c.wallHp -= w * (1 + K.bonus(S, b.att, 'siege', b.ag)) * (K.sum(D0) < 1 ? 3 : 1);
      if (c.wallHp <= 0) { c.wallHp = 0; b.phase = 'city'; if (K.isPlayer(S, b.att) || K.isPlayer(S, b.def)) S.ev.push({ text: `${c.name}的城牆被攻破`, kind: K.isPlayer(S, b.att) ? 'war' : 'bad', battle: b.id }); }
    } else { const ha = hits(S, b.att, b.ag, a.u, D0, xa), hd = hits(S, b.def, b.dg, D0, a.u, xd); lose(D0, ha, 1 / dDef); lose(a.u, hd, 1 / aDef); }
    const na = K.sum(a.u), nd = K.sum(D0); if (b.r % 5 === 0) b.hist.push([Math.round(na), Math.round(nd)]);
    if (na < 1) { endBattle(S, b, 'd'); continue; } if (nd < Math.max(1, b.d0 * 0.06) && (!c || b.phase === 'city')) { endBattle(S, b, 'a'); continue; }
    if (b.kind === 'field' && nd < b.d0 * (b.dg == null ? 0.5 : 0.25)) { endBattle(S, b, 'a'); continue; }
    if (na < b.a0 * (b.ag == null ? 0.5 : 0.25) && na < nd * 1.5 + (b.phase === 'wall' ? 10 : 0)) { retreat(S, b, true); continue; }
    if (!K.isPlayer(S, b.att) && b.r > 25 && b.r % 10 === 0 && na < b.a0 * 0.55 && na < nd * 0.8) retreat(S, b, true);
  }
}
export function retreat(S, b, forced = false) { // 攻方撤退；野戰時玩家為守方也可撤
  endBattle(S, b, forced ? 'd' : 'ret');
}
export function fate(S, k, i, captor, soft = false) {
  const n = K.nat(S, k), g = n.gens[i], N = D.GENERALS[k][i].n, r = K.rnd(S), P = soft ? [0.85, 0.98, 1] : [0.6, 0.85, 0.97]; g.army = null; const mine = K.isPlayer(S, k), say = (t, kd) => { if (mine || K.isPlayer(S, captor)) K.log(S, t, { kind: kd }); };
  if (r < P[0]) return 'safe'; if (r < P[1] || (r < P[2] && !captor)) { g.hurt = S.day + R.hurtDays; g.mayor = 0; say(`${mine ? '' : D.NATIONS[k].n}將領${N}受傷，需休養 ${R.hurtDays} 天`, mine ? 'bad' : 'info'); return 'hurt'; }
  g.mayor = 0; if (r < P[2]) { g.cap = { by: captor, until: S.day + R.captiveDays }; say(mine ? `將領${N}被${D.NATIONS[captor].n}俘虜` : `我軍俘虜了${D.NATIONS[k].n}將領${N}`, mine ? 'bad' : 'good'); return 'cap'; }
  g.s = 'dead'; say(`${mine ? '' : D.NATIONS[k].n}將領${N}戰死`, mine ? 'bad' : 'good'); return 'dead';
}
const xp = (S, k, i, v) => { if (!k || i == null) return; const g = K.nat(S, k).gens[i]; g.xp = (g.xp || 0) + v; const lv = 1 + [60, 160, 320, 600].filter((x) => g.xp >= x).length; if (lv > (g.lv || 1)) { g.lv = lv; if (K.isPlayer(S, k)) K.log(S, `將領${D.GENERALS[k][i].n}升到 ${lv} 級，能力提高`, { kind: 'good' }); } };
export { xp as gainXp };
export function endBattle(S, b, res) {
  S.battles.splice(S.battles.indexOf(b), 1); const c = b.kind === 'siege' ? S.cities[b.city] : null, a = attArmy(S, b); if (c) c.battle = null;
  const pl = K.isPlayer(S, b.att) || K.isPlayer(S, b.def), df = b.darmy != null ? S.armies.find((x) => x.id === b.darmy) : null, lostA = Math.round(b.a0 - (a ? K.sum(a.u) : 0)), dn = defUnits(S, b), lostD = Math.round(b.d0 - (dn ? K.sum(dn) : 0));
  if (b.att && b.def) { const r = K.rel(S, b.att, b.def); r.loss = r.loss || {}; r.loss[b.att] = (r.loss[b.att] || 0) + lostA; r.loss[b.def] = (r.loss[b.def] || 0) + lostD; }
  if (res === 'void') { if (a) turnBack(S, a); if (df) df.st = 'march'; return; }
  const extra = b.extra || [], where = c ? c.name : '野外', rec = { d: S.day, att: b.att, def: b.def, where, a0: Math.round(b.a0), d0: Math.round(b.d0), la: lostA, ld: lostD, win: res === 'a' ? b.att : b.def, kind: b.kind };
  if (pl) { S.hist.unshift(rec); S.hist.length = Math.min(30, S.hist.length); }
  if (res === 'a') {
    xp(S, b.att, b.ag, 10 + lostD * 0.25); for (const t of D.UKEYS) a.u[t] = Math.round(a.u[t] + (a.n0 - K.sum(a.u)) * 0.2 * (a.u[t] / (K.sum(a.u) || 1)));
    if (c) capture(S, b, a, c, extra); else { if (df) { if (K.sum(df.u) < 1) { if (df.gen != null) { if (fate(S, b.def, df.gen, b.att) === 'safe') home(S, b.def, df.gen); } removeArmy(S, df); } else { if (df.gen != null) { const f = fate(S, b.def, df.gen, b.att); if (f !== 'safe') { if (f === 'hurt') home(S, b.def, df.gen); df.gen = null; } } if (df.gen != null) K.nat(S, b.def).gens[df.gen].army = df.id; turnBack(S, df); } } a.st = 'march'; }
    if (pl && !c) K.log(S, `野戰${K.isPlayer(S, b.att) ? '獲勝' : '戰敗'}，敵我損失 ${K.isPlayer(S, b.att) ? lostD : lostA}／${K.isPlayer(S, b.att) ? lostA : lostD} 人`, { kind: K.isPlayer(S, b.att) ? 'good' : 'bad', slow: 1 });
    return;
  }
  // 攻方失敗或撤退
  xp(S, b.def, b.dg, 8 + lostA * 0.2); const soft = res === 'ret'; if (dn) { const h = lostD * 0.25, t = K.sum(dn) || 1; for (const u of D.UKEYS) dn[u] = Math.round(dn[u] + h * dn[u] / t); }
  if (a) {
    const all = [a.gen, ...extra].filter((x) => x != null); let keep = null; if (soft) scale(a.u, 0.06); for (const t of D.UKEYS) a.u[t] = Math.round(a.u[t]);
    for (const i of all) { const f = fate(S, b.att, i, b.def, soft); if (f === 'safe' && keep == null && K.sum(a.u) >= 1) keep = i; else if (f === 'safe' || f === 'hurt') home(S, b.att, i); } a.gen = keep; if (keep != null) K.nat(S, b.att).gens[keep].army = a.id; if (K.sum(a.u) < 1) removeArmy(S, a); else turnBack(S, a);
  }
  if (df) { df.st = 'march'; }
  if (pl) { const w = K.isPlayer(S, b.def); K.log(S, c ? (w ? `守住了${c.name}，敵軍損失 ${lostA} 人` : `攻打${c.name}${soft ? '後撤退' : '失敗'}，損失 ${lostA} 人`) : `野戰${w ? '獲勝' : soft ? '撤退' : '戰敗'}`, { kind: w ? 'good' : 'bad', city: c?.id, slow: 1 }); }
}
function home(S, k, i) { const n = K.nat(S, k), g = n.gens[i]; g.army = null; g.city = n.capital; g.mv = { to: n.capital, arr: S.day + 6 }; }
function capture(S, b, a, c, extra) {
  const old = c.owner, k = b.att, P = K.isPlayer(S, k), oldName = old ? D.NATIONS[old].n : '中立';
  const inside = old ? K.gensIn(S, c) : []; c.owner = k; c.taken = 60; c.order = Math.min(c.order, 38); c.wallHp = E.wallMax(c) * 0.25; c.train = []; c.gar = U0(); c.auto = !P || !!S.opts.autoNew; c.sell = {}; c.hungry = 0; c.pop *= 0.92; c.dirty = 1; if (P) c.min = { bread: 20, plank: 10 };
  c.plots.forEach((p, i) => { if (!p || p.t === 'part') return; if (p.b > 0) { if (p.t === 'wonder') E.wonderPlots(i).forEach((j) => { c.plots[j] = null; }); else c.plots[i] = null; return; } p.up = 0; if (p.t !== 'house' && p.t !== 'wonder' && K.chance(S, 0.18)) { if (p.l > 1) p.l--; else c.plots[i] = null; } }); c.towers = c.towers.map((t) => (t && t.l > 0 && !K.chance(S, 0.4) ? { l: t.l, b: 0 } : null)); for (const g of D.GOOD_KEYS) c.stock[g] = Math.floor(c.stock[g] * 0.6); if (c.stock.bread + c.stock.fish < 20) c.stock.bread += 20; c.hallUp = c.wallUp = 0;
  settle(S, a, c); for (const i of extra) { const g = K.nat(S, k).gens[i]; g.army = null; g.city = c.id; }
  S.routes = S.routes.filter((r) => !(r.from === c.id || (r.to === c.id && r.nat === k))); K.nat(S, k).lastWin = S.day;
  if (old) {
    const n = K.nat(S, old), left = K.citiesOf(S, old); if (n.capital === c.id && left.length) { n.capital = left.reduce((p, q) => (q.pop > p.pop ? q : p)).id; if (K.isPlayer(S, old)) K.log(S, `首都失守，遷都${K.cityName(S, n.capital)}`, { kind: 'bad' }); }
    for (const x of inside) { const f = fate(S, old, x.i, k); if (left.length && (f === 'safe' || f === 'hurt')) { x.g.mayor = 0; home(S, old, x.i); } }
    if (!left.length) eliminate(S, old, k); if (c.plots.every((p) => !p || p.t !== 'wonder')) n.wonder = K.citiesOf(S, old).some((q) => E.count(q, 'wonder', true)) ? 1 : 0;
  }
  if (E.count(c, 'wonder', true)) K.nat(S, k).wonder = 1;
  const msg = P ? `占領了${c.name}` : K.isPlayer(S, old) ? `${c.name}被${D.NATIONS[k].n}攻陷` : `${D.NATIONS[k].n}占領了${oldName}的${c.name}`; K.log(S, msg, { kind: P ? 'good' : K.isPlayer(S, old) ? 'bad' : 'world', city: c.id, slow: P || K.isPlayer(S, old) ? 1 : 0, big: P ? 1 : 0 });
}
function eliminate(S, k, by) {
  const n = K.nat(S, k); n.alive = false; for (const a of S.armies.filter((x) => x.nat === k)) { const bt = S.battles.find((b) => b.armies[0] === a.id || b.darmy === a.id); if (bt) { S.battles.splice(S.battles.indexOf(bt), 1); if (bt.city != null) S.cities[bt.city].battle = null; const o = S.armies.find((x) => x.id !== a.id && (bt.armies[0] === x.id || bt.darmy === x.id)); if (o) o.st = 'march'; } removeArmy(S, a); }
  S.carts = S.carts.filter((x) => x.nat !== k); S.routes = S.routes.filter((r) => r.nat !== k); for (const g of n.gens) if (g.s === 'on') g.s = 'gone'; for (const m of K.natKeys(S)) for (const g of K.nat(S, m).gens) if (g.cap && g.cap.by === k) freeGen(S, m, g);
  if (S.contain && S.contain.target === k) S.contain = null; K.log(S, `${D.NATIONS[k].n}滅亡了`, { kind: 'world', slow: 1, big: 1 }); if (K.isPlayer(S, k)) S.over = { res: 'lose', by };
}
export function freeGen(S, k, g) { g.cap = null; if (!K.nat(S, k).alive) return; g.city = K.nat(S, k).capital; g.mv = { to: g.city, arr: S.day + 8 }; }

// ---- 將領管理 ----
export const hireCost = (S, k) => 80 + 40 * Math.max(0, K.onField(K.nat(S, k)).length - 1);
export function hire(S, k, i) { const n = K.nat(S, k), g = n.gens[i], c = hireCost(S, k); if (g.s !== 'pool' || K.onField(n).length >= R.maxGenerals || n.gold < c) return false; n.gold -= c; g.s = 'on'; g.city = n.capital; g.mayor = 0; g.lv = 1; g.xp = 0; return true; }
export function fire(S, k, i) { const g = K.nat(S, k).gens[i]; if (g.s !== 'on' || g.army != null) return false; g.s = 'fired'; g.cap = null; g.mayor = 0; g.mv = null; return true; }
export function setMayor(S, k, i) { const g = K.nat(S, k).gens[i]; if (!K.genReady(g)) return false; for (const x of K.gensIn(S, S.cities[g.city])) x.g.mayor = 0; g.mayor = 1; return true; }
export function moveGen(S, k, i, to, mayor = false) { const g = K.nat(S, k).gens[i]; if (!K.genReady(g) || g.city === to) return false; const p = K.findPath(S, g.city, to, (c) => c.owner === k || K.canTrade(S, k, c.owner)); if (!p) return false; g.mv = { to, arr: S.day + Math.max(1, K.pathDays(S, p, 9)), mayor: mayor ? 1 : 0, tot: K.pathDays(S, p, 9) }; g.mayor = 0; return true; }
export const ransomCost = (S, k, i) => { const g = D.GENERALS[k][i]; return Math.round((g.pol + g.cmd + g.mig) * 0.8 + 40 * ((K.nat(S, k).gens[i].lv || 1) - 1)); };
export function ransom(S, k, i) { const g = K.nat(S, k).gens[i], c = ransomCost(S, k, i), n = K.nat(S, k); if (!g.cap || n.gold < c) return false; n.gold -= c; const by = K.nat(S, g.cap.by); if (by) by.gold += c; freeGen(S, k, g); return true; }
export function swap(S, k, i, i2) { const g = K.nat(S, k).gens[i]; if (!g.cap) return false; const by = g.cap.by, h = K.nat(S, by).gens[i2]; if (!h.cap || h.cap.by !== k) return false; freeGen(S, k, g); freeGen(S, by, h); return true; }
export function dailyGens(S) {
  for (const k of K.natKeys(S)) { const n = K.nat(S, k); if (!n.alive) continue; n.gens.forEach((g, i) => {
    if (g.s !== 'on') return; const N = D.GENERALS[k][i].n, P = K.isPlayer(S, k);
    if (g.hurt && S.day >= g.hurt) { g.hurt = 0; if (P) K.log(S, `將領${N}傷勢痊癒`, { kind: 'good' }); } if (g.cap && S.day >= g.cap.until) { freeGen(S, k, g); if (P) K.log(S, `將領${N}獲釋，正在回國`, { kind: 'good' }); }
    if (g.mv && S.day >= g.mv.arr) { const c = S.cities[g.mv.to], mk = g.mv.mayor; g.mv = null; if (c.owner === k) { g.city = c.id; if (mk && !g.hurt && K.mayorOf(S, c) == null) { K.gensIn(S, c).forEach((x) => { x.g.mayor = 0; }); g.mayor = 1; } if (P) K.log(S, `將領${N}抵達${c.name}${g.mayor ? '，就任市長' : ''}`, { kind: 'info' }); } else { g.city = n.capital; } }
    if (g.city != null && g.army == null && !g.mv && !g.cap && S.cities[g.city].owner !== k) { g.city = n.capital; g.mayor = 0; } if (g.mayor) xp(S, k, i, 0.12);
  }); }
}
export function dailyArmies(S) { // 出征糧食：由最近、存糧最多的城市供應
  for (const a of S.armies.slice()) {
    const list = K.citiesOf(S, a.nat); if (!list.length) continue; let need = K.sum(a.u) / 100 * 2 * (1 + K.bonus(S, a.nat, 'ration', a.gen)); const h = S.cities[a.home]; const src = [h.owner === a.nat ? h : null, ...list.slice().sort((p, q) => q.stock.bread + q.stock.fish - p.stock.bread - p.stock.fish)].filter((c) => c && !c.battle);
    for (const c of src) { need = E.eat(c, need); if (need < 0.01) break; } a.hungry = need > 0.2 ? (a.hungry || 0) + 1 : 0; if (a.hungry > 2) { for (const t of D.UKEYS) a.u[t] *= 0.95; if (a.hungry === 3 && K.isPlayer(S, a.nat)) K.log(S, '出征部隊缺糧，士兵開始逃離', { kind: 'bad', slow: 1 }); if (K.sum(a.u) < 1 && a.st === 'march') { if (a.gen != null) home(S, a.nat, a.gen); removeArmy(S, a); } }
  }
}
