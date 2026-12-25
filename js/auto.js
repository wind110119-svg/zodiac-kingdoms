// 自動發展：敵國城市與玩家的代理官員共用
import * as D from './data.js';
import * as K from './core.js';
import * as E from './econ.js';
const B = D.BUILDINGS;

function freePlot(c, t) { // 盡量和上下游放同街區
  const open = []; for (let i = 0; i < 140; i++) if (!c.plots[i] && K.plotOpen(i, c.lvl) && (t === 'wonder' || K.blockOf(i) !== 0)) open.push(i); // 左上角街區留給奇觀
  if (!open.length) return -1;
  if (t === 'wonder') return open.find((i) => (i % 10) % 2 === 0 && Math.floor(i / 10) % 2 === 0 && E.wonderPlots(i).every((j) => !c.plots[j] && K.plotOpen(j, c.lvl))) ?? -1;
  const b = B[t], score = (i) => { let s = 0; const bl = K.blockOf(i), x = bl % 5, y = Math.floor(bl / 5); s -= (Math.abs(x - 2) + Math.abs(y - 3)) * (b.cat === 'live' || b.cat === 'public' ? 1.2 : -0.3); c.plots.forEach((p, j) => { if (!p || K.blockOf(j) !== bl || p.t === 'part') return; const q = B[p.t]; if (b.in && b.in[q.out]) s += 5; if (q.in && q.in[b.out]) s += 5; if (p.t === t) s += 1; if ((t === 'garden' && p.t === 'house') || (t === 'house' && p.t === 'garden')) s += 3; }); return s; };
  return open.reduce((a, i) => (score(i) > score(a) ? i : a), open[0]);
}
const total = (S, c, g) => c.plots.reduce((a, p, i) => a + (p && p.t !== 'part' && B[p.t].out === g ? E.plotRate(S, c, i, null) : 0), 0);
const inUse = (S, c, g) => c.plots.reduce((a, p, i) => a + (p && p.t !== 'part' && B[p.t].in && B[p.t].in[g] ? E.plotRate(S, c, i, null) * B[p.t].in[g] : 0), 0);

// 找出最需要的下一項建設，依序回傳候選
export function wants(S, c, focus = 'balance') {
  const n = K.nat(S, c.owner), out = [], T = (t) => out.push({ t }), tier = n.tier, has = (t) => E.count(c, t), spec = D.TERRAIN[c.terr].spec;
  const need = E.foodNeed(S, c) * 1.2 + 0.4, bread = Math.min(total(S, c, 'bread'), total(S, c, 'wheat')), food = bread + total(S, c, 'fish'), size = Math.max(1, Math.floor(c.pop / 170));
  if (!has('lumber')) T('lumber');
  if (food < need * (focus === 'food' ? 1.6 : 1)) { if (spec.includes('fish')) T('fishery'); else T(total(S, c, 'wheat') < total(S, c, 'bread') + 0.5 ? 'wheat' : 'bakery'); }
  if (!has('sawmill')) T('sawmill');
  const cap = E.housing(c) + c.plots.filter((p) => p && p.t === 'house' && p.b > 0).length * 40; if (cap - c.pop < Math.max(14, c.pop * 0.1)) out.push({ house: 1 });
  if (!E.hallBlock(S, c)) out.push({ hall: 1 });
  if (total(S, c, 'wood') + 1 < inUse(S, c, 'wood') + 0.6 && has('lumber') < 2 + size) T('lumber');
  if (tier >= 1) {
    if (c.order < 66 && !has('yamen')) T('yamen'); if (!has('market') && c.pop > 180) T('market');
    const campWant = (c.pop + K.sum(c.gar)) * 0.2 * (focus === 'army' ? 1.4 : focus === 'balance' ? 1 : 0.6), fav = D.NATIONS[c.owner].fav; let campHave = 0; D.UKEYS.forEach((u) => { campHave += c.plots.reduce((a, p) => a + (p && p.t === D.UNITS[u].camp ? D.CAMP_CAP[p.l] : 0), 0); });
    if (campHave < campWant) { const order = [fav, ...D.UKEYS.filter((u) => u !== fav), fav]; T(D.UNITS[order[(has('barracks') + has('archery') + has('stable')) % 4]].camp); }
    if (spec.includes('iron')) { if (has('mine') < size) T('mine'); if (has('smith') < Math.ceil(size / 2)) T('smith'); if (has('toolshop') < Math.ceil(size / 2)) T('toolshop'); if (has('quarry') < size) T('quarry'); }
    if (spec.includes('clay')) { if (has('claypit') < size) T('claypit'); if (total(S, c, 'brick') < total(S, c, 'clay')) T('kiln'); }
  }
  if (tier >= 2 && spec.includes('cotton')) { if (has('cotton') < size) T('cotton'); if (total(S, c, 'cloth') < total(S, c, 'cotton')) T('weaver'); if (total(S, c, 'clothes') < total(S, c, 'cloth')) T('tailor'); }
  if (spec.includes('wood') && has('lumber') < 1 + size) T('lumber'); if (spec.includes('wheat') && has('wheat') < 1 + size) T('wheat');
  if (focus === 'industry' && has('sawmill') < 1 + size) T('sawmill');
  const tw = c.towers.findIndex((t, k) => k < D.TOWER_OPEN[c.lvl] && (!t || (!t.b && t.l < 1 + (tier > 1) + (tier > 3)))); if (tw >= 0 && c.pop > 160 && c.towers.filter((t) => t && t.l).length < Math.ceil(c.pop / 130) && !E.towerBlock(S, c, tw)) out.push({ tower: tw });
  if (c.pop > 150 * c.wall && !E.wallBlock(S, c)) out.push({ wall: 1 });
  if (c.order < 70 && has('garden') < 5) T('garden'); if (tier >= 3 && !has('temple')) T('temple'); if (tier >= 4 && c.lvl >= 5 && c.id === n.capital && !has('wonder')) out.unshift({ t: 'wonder' }); if (c.order < 66) out.push({ upt: 'yamen' });
  if (D.GOOD_KEYS.filter((g) => c.stock[g] > E.storeCap(c) * 0.9).length > 2 && has('store') < 1 + c.lvl) T('store');
  if (tier >= 1 && has('post') < 1 && K.citiesOf(S, c.owner).length > 1) T('post');
  out.push({ any: 1 }); return out;
}
export function costFor(S, c, w) { if (w.t) return E.costOf(w.t); if (w.hall) return D.HALL_UP[c.lvl + 1]; if (w.wall) return D.WALL_UP[c.wall + 1]; if (w.tower != null) return D.TOWER_UP[(c.towers[w.tower]?.l || 0) + 1]; return null; }
const bestUp = (S, c, f) => { let b = -1, bs = 99; c.plots.forEach((p, i) => { if (!p || p.b > 0 || p.up > 0 || p.t === 'part' || !f(p) || p.l >= E.maxLevel(S, c, p.t)) return; if (p.l < bs) { bs = p.l; b = i; } }); return b; };

function obtain(S, c, cost, keep) { // 向本地市場補足缺少的物資
  const n = K.nat(S, c.owner); let extra = 0; const buy = []; for (const [g, q] of Object.entries(cost.goods)) { const d = Math.ceil(q - c.stock[g]); if (d > 0) { if (n.tier < 1 && !['wood', 'plank'].includes(g)) return false; if (d > 200) return false; buy.push([g, d]); extra += d * E.localBuy(S, c, g) * (1 + d * 0.003); } }
  if (n.gold - keep < cost.gold + extra) return false; for (const [g, q] of buy) if (!E.marketBuy(S, c, g, q)) return false; return E.canPay(S, c, cost);
}
export function autoBuild(S, c, focus, keep = 0) {
  if (c.battle || E.buildQueue(c) >= E.slots(c)) return; const n = K.nat(S, c.owner), work = E.workforce(c) - E.workNeed(c) - c.plots.reduce((a, p) => a + (p && p.b > 0 && B[p.t] ? B[p.t].w : 0), 0);
  let saved = 0;
  for (let w of wants(S, c, focus)) {
    if (w.house) { const i = freePlot(c, 'house'), empty = c.plots.filter((p, j) => !p && K.plotOpen(j, c.lvl)).length, u = bestUp(S, c, (p) => p.t === 'house'); w = i >= 0 && (empty > 5 || u < 0) ? { t: 'house' } : { up: u }; if (w.up === -1) continue; }
    if (w.upt) { const u = bestUp(S, c, (p) => p.t === w.upt); if (u < 0) continue; w = { up: u }; }
    if (w.any) { if (n.gold < 260 + keep) return; const u = bestUp(S, c, (p) => p.t !== 'house' && p.t !== 'store'); if (u < 0) return; if (B[c.plots[u].t].w * 0.5 > work) return; w = { up: u }; }
    if (w.t) { if (E.buildBlock(S, c)(w.t)) continue; if (B[w.t].w > work && w.t !== 'house' && !(w.t === 'fishery' || w.t === 'wheat' || w.t === 'bakery')) continue; if (B[w.t].w > work + 6) continue; const i = freePlot(c, w.t); if (i < 0) { const u = bestUp(S, c, (p) => p.t === w.t); if (u < 0) continue; w = { up: u }; } else w.i = i; }
    const cost = w.up != null ? E.costOf(c.plots[w.up].t, c.plots[w.up].l + 1) : costFor(S, c, w); if (!cost) continue;
    if (n.gold - keep - saved < cost.gold || !(E.canPay(S, c, cost) || obtain(S, c, cost, keep + saved))) { saved += cost.gold * 0.5; if (saved > 400) return; continue; }
    if (w.t) E.build(S, c, w.i, w.t, true); else if (w.up != null) E.upgrade(S, c, w.up, true); else if (w.hall) E.upHall(S, c); else if (w.wall) E.upWall(S, c); else if (w.tower != null) E.upTower(S, c, w.tower);
    c.dirty = 1; return;
  }
}
// 為新產生的中立城市配置既有建築
export function presetCity(S, c, r) {
  const put = (t, l = 1) => { const i = freePlot(c, t); if (i >= 0) c.plots[i] = { t, l, b: 0 }; };
  put('lumber'); put('sawmill'); if (c.terr === 'coast') { put('fishery'); put('fishery'); } else { put('wheat'); put('wheat'); put('bakery'); }
  if (c.terr === 'hill') { put('quarry'); put('mine'); } if (c.terr === 'coast') put('claypit'); if (c.terr === 'forest') put('lumber');
  while (E.housing(c) < c.pop * 1.12) put('house'); if (r.next() < 0.5) put('garden'); put('barracks');
}
