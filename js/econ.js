// 經濟：生產、人口、稅收、建設、運輸、貿易
import * as D from './data.js';
import * as K from './core.js';
const { RULES: R, BUILDINGS: B } = D;

export const housing = (c) => D.HALL_HOUSING[c.lvl] + c.plots.reduce((a, p) => a + (p && p.t === 'house' && !(p.b > 0) ? D.HOUSE_CAP[p.l] : 0), 0);
export const count = (c, t, done = false) => c.plots.reduce((a, p) => a + (p && p.t === t && !(done && p.b > 0) ? 1 : 0), 0);
export const levels = (c, t) => c.plots.reduce((a, p) => a + (p && p.t === t && !(p.b > 0) ? p.l : 0), 0);
export const workNeed = (c) => c.plots.reduce((a, p) => a + (p && p.t !== 'part' && !(p.b > 0) ? B[p.t].w * (1 + 0.5 * (p.l - 1)) : 0), 0);
export const workforce = (c) => c.pop * 0.6;
export const efficiency = (c) => { const n = workNeed(c); return n <= 0 ? 1 : Math.min(1, workforce(c) / n) * (c.order < 40 ? 0.6 + c.order / 100 : 1); };
export const storeCap = (c) => R.store + 60 * (c.lvl - 1) + 150 * levels(c, 'store');
export const campCap = (c, u) => c.plots.reduce((a, p) => a + (p && p.t === D.UNITS[u].camp && !(p.b > 0) ? D.CAMP_CAP[p.l] : 0), 0);
export const overflow = (c) => D.UKEYS.reduce((a, u) => a + Math.max(0, c.gar[u] - campCap(c, u)), 0);
export const canMake = (c, t) => !B[t].spec || D.TERRAIN[c.terr].spec.includes(B[t].out);
export const wallMax = (c) => D.WALL_HP[c.wall];
export const slots = (c) => 2 + (c.lvl >= 3 ? 1 : 0) + (c.lvl >= 5 ? 1 : 0);
export const maxLevel = (S, c, t) => Math.min(B[t].max, [1, 2, 3, 4, 4][K.nat(S, c.owner).tier]);
export const PROD_KEY = { wheat: 'farm', fish: 'fish', wood: 'wood', stone: 'mine', iron: 'mine', bread: 'industry', plank: 'industry', brick: 'industry', tool: 'industry', weapon: 'industry', cloth: 'industry', clothes: 'industry' };

export function plotRate(S, c, i, mayor = K.mayorOf(S, c)) { // 這座建築全力運作時的日產量
  const p = c.plots[i], b = B[p.t]; if (!b.out) return 0;
  const base = b.in ? b.rate : D.TERRAIN[c.terr].spec.includes(b.out) ? 2 : 1;
  let k = 1; const key = PROD_KEY[b.out]; if (key) k += K.bonus(S, c.owner, key, mayor);
  if (b.in && adjacent(c, i)) k += 0.1;
  return base * D.LEVEL_OUT[p.l] * k;
}
export function adjacent(c, i) { // 同街區有原料來源
  const b = B[c.plots[i].t]; if (!b.in) return false; const bl = K.blockOf(i);
  return c.plots.some((p, j) => p && j !== i && !(p.b > 0) && K.blockOf(j) === bl && B[p.t] && b.in[B[p.t].out]);
}

export function costOf(t, l = 1) {
  const b = B[t]; if (l === 1) return { gold: b.cost.gold, goods: Object.fromEntries(Object.entries(b.cost).filter(([k]) => k !== 'gold')) };
  if (t === 'house') return [null, null, { gold: 30, goods: { plank: 12, brick: 4 } }, { gold: 70, goods: { plank: 18, brick: 14 } }, { gold: 160, goods: { plank: 25, brick: 25, cloth: 5 } }][l];
  const g = [0, 1, 1.8, 3.2, 5][l]; const goods = { plank: Math.round(Math.max(10, b.cost.plank || 8) * [0, 1, 1.3, 1.8, 2.4][l]), brick: [0, 0, 6, 15, 30][l] };
  if (l > 1 && (b.cat === 'make' || b.cat === 'army' || l > 2)) goods.tool = [0, 0, 2, 4, 8][l];
  return { gold: Math.round(b.cost.gold * g / 5) * 5, goods };
}
export const canPay = (S, c, cost) => K.nat(S, c.owner).gold >= cost.gold && Object.entries(cost.goods).every(([g, n]) => c.stock[g] >= n);
export function pay(S, c, cost) { K.nat(S, c.owner).gold -= cost.gold; for (const [g, n] of Object.entries(cost.goods)) c.stock[g] -= n; }
export const buildQueue = (c) => c.plots.filter((p) => p && (p.b > 0 || p.up > 0)).length + c.towers.filter((t) => t && t.b > 0).length + (c.hallUp > 0 ? 1 : 0) + (c.wallUp > 0 ? 1 : 0);
// 施工清單：依點擊先後排序。舊存檔的工程沒有順位，維持原本的施工順序並排在新工程前面
export function buildJobs(c) {
  const j = []; if (c.hallUp > 0) j.push({ k: 'hall', o: c.hallO || 0 }); if (c.wallUp > 0) j.push({ k: 'wall', o: c.wallO || 0 });
  c.towers.forEach((t, i) => { if (t && t.b > 0) j.push({ k: 'tower', i, o: t.o || 0 }); });
  c.plots.forEach((p, i) => { if (p && p.t !== 'part' && (p.b > 0 || p.up > 0)) j.push({ k: 'plot', i, o: p.o || 0 }); });
  return j.sort((a, b) => a.o - b.o);
}
const nextOrder = (c) => (c.seq = (c.seq || 0) + 1);
// 等候中的工程排第幾個；0 代表正在施工或沒有工程
export const waitNo = (c, k, i) => Math.max(0, buildJobs(c).findIndex((j) => j.k === k && (i == null || j.i === i)) - slots(c) + 1);
// 取消施工：還沒動工全額退還，已動工退七成。退還的建材可以超過倉庫上限，才不會被截掉
export function cancelInfo(c, k, i) {
  const p = c.plots[i], t = c.towers[i]; let left, total, cost;
  if (k === 'hall' && c.hallUp > 0) [left, total, cost] = [c.hallUp, c.hallT, D.HALL_UP[c.lvl + 1]];
  else if (k === 'wall' && c.wallUp > 0) [left, total, cost] = [c.wallUp, c.wallT, D.WALL_UP[c.wall + 1]];
  else if (k === 'tower' && t && t.b > 0) [left, total, cost] = [t.b, t.bt, D.TOWER_UP[t.l + 1]];
  else if (k === 'plot' && p && p.t !== 'part' && (p.b > 0 || p.up > 0)) [left, total, cost] = [p.b > 0 ? p.b : p.up, p.bt, costOf(p.t, p.b > 0 ? 1 : p.l + 1)];
  else return null;
  const begun = left < total - 1e-6, r = begun ? 0.7 : 1;
  return { begun, gold: Math.round(cost.gold * r), goods: Object.fromEntries(Object.entries(cost.goods).map(([g, n]) => [g, Math.round(n * r)]).filter(([, n]) => n > 0)) };
}
export function cancelJob(S, c, k, i) {
  const r = cancelInfo(c, k, i); if (!r) return false; K.nat(S, c.owner).gold += r.gold; for (const [g, n] of Object.entries(r.goods)) c.stock[g] += n; c.dirty = 1;
  if (k === 'hall') c.hallUp = 0; else if (k === 'wall') c.wallUp = 0;
  else if (k === 'tower') c.towers[i] = c.towers[i].l > 0 ? { l: c.towers[i].l, b: 0 } : null;
  else if (c.plots[i].b > 0) { if (c.plots[i].t === 'wonder') wonderPlots(i).forEach((j) => { c.plots[j] = null; }); else c.plots[i] = null; } else c.plots[i].up = 0;
  return true;
}

export function buildBlock(S, c, i) { // 回傳不能建造的原因，可建造時為 null
  return (t) => {
    const b = B[t], n = K.nat(S, c.owner);
    if (!canMake(c, t)) return `只能蓋在${Object.values(D.TERRAIN).find((x) => x.spec.includes(b.out)).n}城市`;
    if (n.tier < b.tier) return `全國人口 ${D.TIERS[b.tier].toLocaleString()} 人後開放`;
    if (b.one && count(c, t)) return '這座城已經有了';
    if (t === 'wonder') { if (c.id !== n.capital) return '只能蓋在首都'; if (c.lvl < 5) return '首都要先升到 5 級'; if (i != null && wonderPlots(i).some((j) => c.plots[j] || !K.plotOpen(j, c.lvl))) return '需要一整個空街區'; }
    return null;
  };
}
export const wonderPlots = (i) => { const x = (i % K.GW) & ~1, y = Math.floor(i / K.GW) & ~1, o = y * K.GW + x; return [o, o + 1, o + K.GW, o + K.GW + 1]; };
export function build(S, c, i, t, auto = false) {
  if (c.plots[i] || !K.plotOpen(i, c.lvl) || buildBlock(S, c, i)(t)) return false;
  const cost = costOf(t); if (!canPay(S, c, cost)) return false; pay(S, c, cost);
  const p = { t, l: 1, b: B[t].days, bt: B[t].days, o: nextOrder(c) }; if (auto) p.auto = 1;
  if (t === 'wonder') { const w = wonderPlots(i); w.forEach((j) => { c.plots[j] = { t: 'part', of: w[0], l: 1 }; }); c.plots[w[0]] = p; } else c.plots[i] = p;
  return true;
}
export function upgrade(S, c, i, auto = false) {
  const p = c.plots[i]; if (!p || p.b > 0 || p.up > 0 || p.l >= maxLevel(S, c, p.t)) return false;
  const cost = costOf(p.t, p.l + 1); if (!canPay(S, c, cost)) return false; pay(S, c, cost);
  p.up = p.bt = Math.round(B[p.t].days * (1 + 0.5 * p.l)); p.o = nextOrder(c); p.auto = auto ? 1 : 0; return true;
}
export function demolish(S, c, i) {
  const p = c.plots[i]; if (!p) return; const cost = costOf(p.t, 1);
  K.nat(S, c.owner).gold += Math.round(cost.gold * 0.3); for (const [g, n] of Object.entries(cost.goods)) give(c, g, Math.round(n * 0.3));
  if (p.t === 'wonder') wonderPlots(i).forEach((j) => { c.plots[j] = null; }); else c.plots[i] = null;
}
export function hallBlock(S, c) {
  const u = D.HALL_UP[c.lvl + 1], n = K.nat(S, c.owner); if (!u) return '已達最高等級'; if (c.hallUp > 0) return '升級中';
  if (u.capital && c.id !== n.capital) return '只有首都能升到 5 級';
  if (n.tier < u.tier) return `全國人口要達到 ${D.TIERS[u.tier].toLocaleString()} 人`; if (c.pop < u.pop) return `城市人口要達到 ${u.pop.toLocaleString()} 人`; return null;
}
export function upHall(S, c) { const u = D.HALL_UP[c.lvl + 1]; if (hallBlock(S, c) || !canPay(S, c, u)) return false; pay(S, c, u); c.hallUp = c.hallT = u.days; c.hallO = nextOrder(c); return true; }
export function wallBlock(S, c) { const u = D.WALL_UP[c.wall + 1], n = K.nat(S, c.owner); if (!u) return '已達最高等級'; if (c.wallUp > 0) return '升級中'; if (n.tier < u.tier) return `全國人口 ${D.TIERS[u.tier].toLocaleString()} 人後開放`; if (c.battle) return '戰鬥中不能施工'; return null; }
export function upWall(S, c) { const u = D.WALL_UP[c.wall + 1]; if (wallBlock(S, c) || !canPay(S, c, u)) return false; pay(S, c, u); c.wallUp = c.wallT = u.days; c.wallO = nextOrder(c); return true; }
export function towerBlock(S, c, k) { const t = c.towers[k], l = t ? t.l + 1 : 1, u = D.TOWER_UP[l], n = K.nat(S, c.owner); if (k >= D.TOWER_OPEN[c.lvl]) return '市政廳升級後開放'; if (!u) return '已達最高等級'; if (t && t.b > 0) return '施工中'; if (n.tier < u.tier) return `全國人口 ${D.TIERS[u.tier].toLocaleString()} 人後開放`; if (c.battle) return '戰鬥中不能施工'; return null; }
export function upTower(S, c, k) { if (towerBlock(S, c, k)) return false; const t = c.towers[k], l = t ? t.l + 1 : 1, u = D.TOWER_UP[l]; if (!canPay(S, c, u)) return false; pay(S, c, u); c.towers[k] = { l: l - 1, b: u.days, bt: u.days, o: nextOrder(c) }; return true; }

export const give = (c, g, n) => { const m = storeCap(c), a = Math.max(0, Math.min(n, m - c.stock[g])); c.stock[g] += a; return a; };

// ---- 市場 ----
export const localBuy = (S, c, g) => D.GOODS[g].p * R.buy * Math.max(1, c.mkt[g]) * (1 - Math.max(0, K.bonus(S, c.owner, 'trade', K.mayorOf(S, c))));
export const localSell = (S, c, g) => D.GOODS[g].p * R.sell * c.mkt[g] * (1 + K.bonus(S, c.owner, 'trade', K.mayorOf(S, c)));
const press = (c, g, q) => { c.mkt[g] = K.clamp(c.mkt[g] + q * 0.012 * 300 / Math.max(250, c.pop), 0.08, 2.2); };
export function marketBuy(S, c, g, q) { const n = K.nat(S, c.owner); q = Math.min(q, Math.floor(storeCap(c) - c.stock[g])); const cost = localBuy(S, c, g) * q; if (q <= 0 || n.gold < cost) return 0; n.gold -= cost; c.stock[g] += q; press(c, g, q); return q; }
export function marketSell(S, c, g, q) { q = Math.min(q, c.stock[g]); if (q <= 0) return 0; const mine = K.isPlayer(S, c.owner), v = localSell(S, c, g) * q * (mine ? 1 : 0.5); const n = K.nat(S, c.owner); n.gold += v; n.inc += v; n.season += v; c.stock[g] -= q; press(c, g, mine ? -q : -q * 0.3); return v; }
const CHAIN = { wheat: 'plain', bread: 'plain', cotton: 'plain', cloth: 'plain', clothes: 'plain', wood: 'forest', plank: 'forest', stone: 'hill', iron: 'hill', tool: 'hill', weapon: 'hill', fish: 'coast', clay: 'coast', brick: 'coast' };
export const foreignPrice = (c, g) => D.GOODS[g].p * (CHAIN[g] === c.terr ? 0.78 : 1.2) * c.mkt[g];
export const routeSell = (S, k, from, c, g) => foreignPrice(c, g) * 0.95 * (1 + K.bonus(S, k, 'trade', K.mayorOf(S, from)));
export const routeBuy = (S, k, from, c, g) => Math.max(routeSell(S, k, from, c, g) * 1.08, foreignPrice(c, g) / c.mkt[g] * Math.max(0.85, c.mkt[g]) * 1.05 * (1 - Math.max(0, K.bonus(S, k, 'trade', K.mayorOf(S, from)))));
export const routeCap = (S, k) => K.citiesOf(S, k).reduce((a, c) => a + levels(c, 'market'), 0);
export const cartCap = (c) => 1 + levels(c, 'post');
export const cartsOut = (S, c) => S.carts.filter((x) => x.from === c.id && x.kind === 'move').length;
export const cartPath = (S, k, a, b) => K.findPath(S, a, b, (c) => c.owner === k || K.canTrade(S, k, c.owner));
export function sendGoods(S, a, b, load) {
  const path = cartPath(S, a.owner, a.id, b.id); if (!path || a.battle || b.battle) return false;
  for (const g in load) { load[g] = Math.min(load[g], Math.floor(a.stock[g])); if (load[g] <= 0) delete load[g]; else a.stock[g] -= load[g]; }
  if (!Object.keys(load).length) return false;
  S.carts.push({ id: K.nextId(S), nat: a.owner, kind: 'move', from: a.id, to: b.id, path, leg: 0, pos: 0, load }); return true;
}
export function addRoute(S, k, r) { if (S.routes.filter((x) => x.nat === k).length >= routeCap(S, k)) return false; S.routes.push({ id: K.nextId(S), nat: k, on: 1, earn: 0, trips: 0, ...r }); return true; }

function transport(S, k) {
  const list = K.citiesOf(S, k); if (list.length < 2 || K.nat(S, k).tier < 1) return;
  const inc = {}; for (const x of S.carts) if (x.kind === 'move' && x.nat === k) { inc[x.to] = inc[x.to] || {}; for (const g in x.load) inc[x.to][g] = (inc[x.to][g] || 0) + x.load[g]; }
  for (const c of list) {
    if (c.battle) continue;
    const need = {}; for (const g of D.GOOD_KEYS) { const m = c.min[g] || 0, h = c.stock[g] + ((inc[c.id] || {})[g] || 0); if (m > 0 && h < m) need[g] = Math.ceil(m * 1.4 - h); }
    if (!Object.keys(need).length) continue;
    const src = list.filter((x) => x !== c && !x.battle && cartsOut(S, x) < cartCap(x)).map((x) => ({ x, d: Math.abs(x.x - c.x) + Math.abs(x.y - c.y) })).sort((p, q) => p.d - q.d);
    for (const { x } of src) {
      const load = {}; let room = R.caravanLoad;
      for (const g in need) { const keep = Math.max(x.min[g] || 0, g === 'bread' || g === 'fish' ? foodNeed(S, x) * 8 : 6); const n = Math.floor(Math.min(room, need[g], x.stock[g] - keep)); if (n >= 4) { load[g] = n; room -= n; } }
      if (room < R.caravanLoad && sendGoods(S, x, c, load)) break;
    }
  }
}
function runRoutes(S) {
  for (const r of S.routes.slice()) {
    const a = S.cities[r.from], b = S.cities[r.to];
    if (a.owner !== r.nat || b.owner === r.nat) { S.routes.splice(S.routes.indexOf(r), 1); if (K.isPlayer(S, r.nat)) K.log(S, `${a.name}到${b.name}的商路已結束`, { kind: 'trade' }); continue; }
    if (!r.on || S.carts.some((x) => x.route === r.id)) continue;
    if (!K.canTrade(S, r.nat, b.owner)) { r.note = '對方不願交易'; continue; } if (a.battle || b.battle) { r.note = '戰事中斷'; continue; }
    const path = cartPath(S, r.nat, r.from, r.to); if (!path) { r.note = '路線被擋住'; continue; }
    let load = {}; if (r.dir === 'sell') { if (a.stock[r.g] < r.qty + (r.keep || 0)) { r.note = '等待備貨'; continue; } a.stock[r.g] -= r.qty; load = { [r.g]: r.qty }; } else if (K.nat(S, r.nat).gold < routeBuy(S, r.nat, a, b, r.g) * r.qty) { r.note = '金幣不足'; continue; }
    r.note = ''; S.carts.push({ id: K.nextId(S), nat: r.nat, kind: 'trade', route: r.id, from: r.from, to: r.to, path, leg: 0, pos: 0, load });
  }
}
export function moveCarts(S, dt) {
  for (const x of S.carts.slice()) {
    const e = K.edgeOf(S, x.path[x.leg], x.path[x.leg + 1]); x.pos += R.caravanSpeed * D.TERRAIN[e.terr].speed * dt / e.len;
    if (x.pos < 1) continue; x.pos = 0; x.leg++; if (x.leg < x.path.length - 1) continue;
    S.carts.splice(S.carts.indexOf(x), 1); const c = S.cities[x.to], n = K.nat(S, x.nat);
    if (!n.alive) continue;
    if (x.kind === 'move' || x.back) { const t = c.owner === x.nat ? c : S.cities[n.capital]; for (const g in x.load) give(t, g, x.load[g]); continue; }
    const r = S.routes.find((y) => y.id === x.route), a = S.cities[x.from]; let load = x.load;
    if (r && K.canTrade(S, x.nat, c.owner)) {
      if (r.dir === 'sell') { const q = x.load[r.g] || 0, v = routeSell(S, x.nat, a, c, r.g) * q; n.gold += v; n.inc += v; n.season += v; r.earn += v; r.last = v; load = {}; press(c, r.g, -q); }
      else { const v = routeBuy(S, x.nat, a, c, r.g) * r.qty; if (n.gold >= v) { n.gold -= v; r.earn -= v; r.last = -v; load = { [r.g]: r.qty }; press(c, r.g, r.qty); } }
      r.trips++; if (c.owner) K.rel(S, x.nat, c.owner).v = Math.min(100, K.rel(S, x.nat, c.owner).v + 0.6);
    }
    S.carts.push({ ...x, id: K.nextId(S), back: 1, from: x.to, to: x.from, path: x.path.slice().reverse(), leg: 0, pos: 0, load });
  }
}

// ---- 每日結算 ----
export function foodNeed(S, c) {
  const m = K.mayorOf(S, c), s = K.sum(c.gar), o = overflow(c);
  return (c.pop * (1 + K.bonus(S, c.owner, 'eat', m)) + (s + o * (R.overCap - 1)) * (1 + K.bonus(S, c.owner, 'ration', m))) / 100 * R.food;
}
export function eat(c, need) { // 回傳缺口
  const have = c.stock.bread + c.stock.fish; if (have <= 0) return need; const k = Math.min(1, need / have); c.stock.bread -= c.stock.bread * k; c.stock.fish -= c.stock.fish * k; return Math.max(0, need - have);
}
export function distLoss(S, c, m = K.mayorOf(S, c)) { let v = Math.min(R.distMax, K.distFromCapital(S, c) * R.distTax); if (m != null) v *= 1 - 0.5 * Math.min(1, K.genData(c.owner, m).pol / 90); return v; }
export function orderTarget(S, c) {
  const n = K.nat(S, c.owner), m = K.mayorOf(S, c), parts = [['基本', 62]];
  const add = (k, v) => { if (Math.round(v * 10)) parts.push([k, v]); };
  add('稅率', R.taxRate[n.tax][1]);
  if (m != null) add('市長', K.genData(c.owner, m).pol / 12 + (K.genData(c.owner, m).fx.order || 0));
  let g = 0; c.plots.forEach((p, i) => { if (p && p.t === 'garden' && !(p.b > 0)) g += 2 + (c.plots.some((q, j) => q && q.t === 'house' && K.blockOf(j) === K.blockOf(i)) ? 1 : 0); }); add('園林', Math.min(15, g));
  add('衙門', levels(c, 'yamen') * 6); add('廟宇', count(c, 'temple', true) * 10); add('奇觀', count(c, 'wonder', true) * 15);
  add('離首都距離', -Math.min(12, K.distFromCapital(S, c) * 2)); add('人口擁擠', -Math.max(0, c.pop - 400) / 220);
  if (c.stock.bread > 1 && c.stock.fish > 1) add('食物多樣', 4);
  if (c.hungry > 0) add('缺糧', -Math.min(35, 8 + c.hungry * 2)); if (c.lvl >= 3) add('衣服', c.clad > 0.95 ? 4 : -10 * (1 - c.clad));
  if (c.taken > 0) add('剛被占領', -c.taken * 0.5);
  return { v: K.clamp(parts.reduce((a, p) => a + p[1], 0), 0, 100), parts };
}
export function growthRate(S, c, m = K.mayorOf(S, c)) {
  if (c.hungry > 0) return 0; const room = housing(c) - c.pop; if (room <= 0) return 0;
  return Math.min(room, R.growth * Math.pow(c.pop / 100, 0.4) * K.clamp(c.order / 62, 0, 1.35) * (1 + K.bonus(S, c.owner, 'grow', m, count(c, 'temple', true) ? 0.1 : 0)) * Math.min(1, room / Math.max(8, c.pop * 0.06)));
}
export function cityTax(S, c, m = K.mayorOf(S, c)) {
  const n = K.nat(S, c.owner);
  const base = c.pop / 100 * R.tax * R.taxRate[n.tax][0] * (1 + K.bonus(S, c.owner, 'tax', m)) * (1 - distLoss(S, c, m)) * (0.55 + 0.45 * Math.min(1, c.order / 60)) * (m == null ? R.autoTax : 1);
  const mk = levels(c, 'market') * 1.2 * Math.min(1, c.pop / 300) * (1 + K.bonus(S, c.owner, 'trade', m)); return { tax: base, market: mk };
}
export function dailyCity(S, c) {
  const m = K.mayorOf(S, c), eff = efficiency(c), cap = storeCap(c), before = { ...c.stock }, raw = [], made = [];
  c.eff = eff; const blocked = !!c.battle;
  c.plots.forEach((p, i) => { if (!p || p.b > 0 || p.t === 'part' || p.off) return; const b = B[p.t]; if (b.out) (b.in ? made : raw).push(i); });
  give(c, 'wood', 1);
  for (const i of raw) give(c, B[c.plots[i].t].out, plotRate(S, c, i, m) * eff);
  const depth = (i) => (c.plots[i].t === 'tailor' ? 1 : 0); made.sort((a, b) => depth(a) - depth(b));
  for (const i of made) { const b = B[c.plots[i].t]; let q = Math.min(plotRate(S, c, i, m) * eff, cap - c.stock[b.out]); for (const g in b.in) q = Math.min(q, c.stock[g] / b.in[g]); c.plots[i].idle = q < 0.05 ? 1 : 0; if (q <= 0) continue; for (const g in b.in) c.stock[g] -= q * b.in[g]; c.stock[b.out] += q; }
  // 食物與衣服
  const need = foodNeed(S, c), lack = eat(c, need); if (lack > need * 0.05) c.hungry = Math.min(60, (c.hungry || 0) + 1); else c.hungry = Math.max(0, (c.hungry || 0) - 2);
  if (c.hungry === 3 && K.isPlayer(S, c.owner)) K.log(S, `${c.name}缺糧，人口停止成長`, { kind: 'bad', city: c.id, slow: 1 });
  if (c.lvl >= 3) { const q = c.pop / 400, u = Math.min(q, c.stock.clothes); c.stock.clothes -= u; c.clad = c.clad * 0.9 + (u / q) * 0.1; }
  // 治安與人口
  const t = orderTarget(S, c).v; c.order += K.clamp(t - c.order, -2, 1.2); if (c.taken > 0) c.taken--;
  const g = blocked ? 0 : growthRate(S, c, m); c.pop += g; c.grow = g;
  if (c.hungry > 15) { c.pop -= c.pop * 0.005; c.grow = -c.pop * 0.005; D.UKEYS.forEach((u) => { c.gar[u] = Math.floor(c.gar[u] * 0.97); }); }
  if (c.order < 25 && K.chance(S, 0.04)) { const l = Math.min(K.nat(S, c.owner).gold * 0.05, 60); K.nat(S, c.owner).gold -= Math.max(0, l); c.pop *= 0.985; if (K.isPlayer(S, c.owner)) K.log(S, `${c.name}治安太差，發生騷亂，損失 ${Math.round(l)} 金幣`, { kind: 'bad', city: c.id }); }
  // 市場行情回復
  for (const k of D.GOOD_KEYS) c.mkt[k] += (1 - c.mkt[k]) * 0.02;
  // 自動出售
  for (const k of D.GOOD_KEYS) { const lim = c.sell[k] ?? (c.auto ? cap * 0.8 : null); if (lim != null && c.stock[k] > lim) marketSell(S, c, k, Math.min(15, c.stock[k] - lim)); }
  // 施工
  const sp = 1 + K.bonus(S, c.owner, 'build', m);
  if (!blocked) {
    for (const j of buildJobs(c).slice(0, slots(c))) {
      c.dirty = 1;
      if (j.k === 'hall') { c.hallUp -= sp; if (c.hallUp <= 0) { c.hallUp = 0; c.lvl++; if (K.isPlayer(S, c.owner)) K.log(S, `${c.name}的市政廳升到 ${c.lvl} 級，城區擴大了`, { kind: 'good', city: c.id }); } }
      else if (j.k === 'wall') { c.wallUp -= sp; if (c.wallUp <= 0) { c.wallUp = 0; c.wall++; c.wallHp = wallMax(c); if (K.isPlayer(S, c.owner)) K.log(S, `${c.name}的城牆升到 ${c.wall} 級`, { kind: 'good', city: c.id }); } }
      else if (j.k === 'tower') { const w = c.towers[j.i]; w.b -= sp; if (w.b <= 0) { w.b = 0; w.l++; } }
      else { const p = c.plots[j.i], s = p.auto && m == null ? sp * R.autoSpeed : sp; if (p.b > 0) { p.b -= s; if (p.b <= 0) { p.b = 0; if (p.t === 'wonder') finishWonder(S, c); } } else { p.up -= s; if (p.up <= 0) { p.up = 0; p.l++; } } }
    }
    if (c.wallHp < wallMax(c)) c.wallHp = Math.min(wallMax(c), c.wallHp + wallMax(c) * (c.stock.stone >= 0.5 ? 0.04 : 0.015)), c.stock.stone = Math.max(0, c.stock.stone - 0.5);
  }
  c.net = {}; for (const k of D.GOOD_KEYS) c.net[k] = c.stock[k] - before[k];
}
function finishWonder(S, c) { const n = K.nat(S, c.owner); n.wonder = 1; K.log(S, `${D.NATIONS[c.owner].n}在${c.name}完成了生肖天壇`, { kind: 'good', city: c.id, slow: 1 }); }
export function train(S, c, u, n) {
  const U = D.UNITS[u], N = K.nat(S, c.owner), q = trainMax(S, c, u); n = Math.min(n, q); if (n < 1) return 0;
  const lv = levels(c, U.camp), gold = recruitGold(S, c, u) * n; N.gold -= gold; c.stock.weapon -= U.weapon * n; c.pop -= n; const d = Math.max(0.5, n / (12 * lv)); c.train.push({ u, n, left: d, tot: d }); return n;
}
export const recruitGold = (S, c, u) => D.UNITS[u].gold * (1 + K.bonus(S, c.owner, 'recruit', K.mayorOf(S, c)));
export function trainMax(S, c, u) {
  const N = K.nat(S, c.owner), U = D.UNITS[u], room = campCap(c, u) - c.gar[u] - c.train.filter((t) => t.u === u).reduce((a, t) => a + t.n, 0);
  return Math.max(0, Math.floor(Math.min(room, K.troopCap(S, c.owner) - K.troops(S, c.owner), N.gold / recruitGold(S, c, u), c.stock.weapon / U.weapon, c.pop - 50)));
}
export function moveTrain(c, dt) { const t = c.train[0]; if (!t || c.battle) return; t.left -= dt; if (t.left <= 0) { c.gar[t.u] += t.n; c.train.shift(); } }

// 人口一到門檻就開放；開放後人口下降也不會再鎖住
export function checkTier(S, k) {
  const n = K.nat(S, k), pop = K.natPop(S, k) + K.troops(S, k);
  while (n.tier + 1 < D.TIERS.length && pop + 1e-6 >= D.TIERS[n.tier + 1]) { n.tier++; if (K.isPlayer(S, k)) K.log(S, `全國人口達到 ${D.TIERS[n.tier].toLocaleString()}，開放：${D.TIER_NEWS[n.tier]}`, { kind: 'good', big: 1, pause: 1 }); }
}
export function dailyNation(S, k) {
  const n = K.nat(S, k), list = K.citiesOf(S, k); if (!list.length) return; n.inc = 0; n.season = n.season || 0;
  let tax = 0, mk = 0, up = 0, svc = 0; for (const c of list) {
    const m = K.mayorOf(S, c), t = cityTax(S, c, m); c.tax = t.tax + t.market; tax += t.tax; mk += t.market; svc += Math.min(0.00035 * Math.pow(c.pop, 1.5), t.tax * 0.5);
    for (const p of c.plots) if (p && p.t !== 'part' && !(p.b > 0)) up += (D.UPKEEP[p.t] ?? D.UPKEEP.default) * (0.6 + 0.4 * p.l); for (const w of c.towers) if (w && w.l) up += 0.08 * w.l; dailyCity(S, c);
  }
  const step = 1 + R.adminStep * Math.max(0, list.length - R.adminFree), sal = K.onField(n).length * R.salary, sol = K.troops(S, k) * R.soldierPay, adm = (tax * 0.08 + svc + up + sal) * step;
  n.inc += tax + mk; n.season += tax + mk; const exp = adm + sol; n.gold += tax + mk - exp;
  n.rep = { tax, market: mk, upkeep: up * step, admin: (tax * 0.08 + svc) * step, salary: sal * step, army: sol, other: n.inc - tax - mk, net: tax + mk - exp, step };
  if (n.gold < 0) { n.debt = (n.debt || 0) + 1; if (n.gold < -100) n.gold = -100; for (const c of list) { c.order -= 0.6; if (n.debt > 10) D.UKEYS.forEach((u) => { c.gar[u] = Math.floor(c.gar[u] * 0.98); }); } if (n.debt === 1 && K.isPlayer(S, k)) K.log(S, '國庫見底，治安會下降，士兵也會離開', { kind: 'bad', slow: 1 }); } else n.debt = 0;
  checkTier(S, k);
  transport(S, k);
}
export function dailyNeutral(S, c) { c.pop = Math.min(housing(c), c.pop * 1.0006); if (!c.battle) c.wallHp = Math.min(wallMax(c), c.wallHp + 6); for (const k of D.GOOD_KEYS) c.mkt[k] += (1 - c.mkt[k]) * 0.02; if (!c.battle && K.sum(c.gar) < c.garMax) c.gar[K.pick(S, D.UKEYS)] += 1; }
export { runRoutes };
