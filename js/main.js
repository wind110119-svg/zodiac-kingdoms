// 主程式：畫面、輸入、時間
import * as D from './data.js';
import * as K from './core.js';
import * as E from './econ.js';
import * as W from './war.js';
import * as A from './ai.js';
import { newGame, step, visibleArmy } from './sim.js';
import { W as MW, H as MH } from './mapgen.js';
import { paintMap, drawCityMark, drawArmyMark, drawCart, roadPath } from './art-map.js';
import { CW, CH, PLOT, ROAD, BLOCK, WALL, paintCity, plotXY, plotOpen, blockXY, towerXY, wallRect } from './art-city.js';
import { drawBattle } from './art-battle.js';
import { G, $, n0, toast, esc } from './app.js';
import * as U from './ui.js';
import * as Save from './save.js';
import { currentGoal } from './goals.js';
import { circle, rr, fill } from './draw-util.js';

if (!CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) { this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); };
const cv = $('#view'), ctx = cv.getContext('2d');
function resize() { const r = $('#app').getBoundingClientRect(); G.w = r.width; G.h = r.height; G.dpr = Math.min(3, window.devicePixelRatio || 1); cv.width = Math.round(G.w * G.dpr); cv.height = Math.round(G.h * G.dpr); G.dirty = true; }
addEventListener('resize', () => { resize(); if (G.S) fitCam(); });
const insets = () => { const s = getComputedStyle(document.documentElement), p = (k) => parseFloat(s.getPropertyValue(k)) || 0; const t = $('#top').getBoundingClientRect(); return { top: t.height ? t.bottom + 4 : 150, bot: 176 + p('--sb') }; };

// ---- 鏡頭 ----
const bounds = () => (G.view === 'map' ? [MW, MH] : [CW, CH]);
function fitCam() {
  const i = insets(), ah = G.h - i.top - i.bot; const zm = Math.min(G.w / MW, ah / MH * 1.12); G.min = { map: zm, city: 0.36 };
  if (!G.cam.map) { G.cam.map = { x: MW / 2, y: MH / 2, z: zm }; } if (!G.cam.city) camCity();
}
function camCity() { const c = G.S.cities[G.city], q = wallRect(c.lvl), i = insets(); G.cam.city = { x: q.x + q.w / 2, y: q.y + q.h / 2, z: Math.min(G.w / (q.w + WALL * 2 + 24), 1.25) }; }
const mid = () => { const i = insets(); return (i.top + G.h - i.bot) / 2; };
const cam = () => G.cam[G.view];
const toScreen = (x, y) => { const c = cam(); return [(x - c.x) * c.z + G.w / 2, (y - c.y) * c.z + mid()]; };
const toWorld = (x, y) => { const c = cam(); return [(x - G.w / 2) / c.z + c.x, (y - mid()) / c.z + c.y]; };
function clampCam() { const c = cam(), [bw, bh] = bounds(), mz = G.min[G.view]; c.z = K.clamp(c.z, mz, G.view === 'map' ? mz * 4 : 2.2); const hx = G.w / 2 / c.z * 0.8, hy = G.h / 2 / c.z * 0.6; c.x = bw < hx * 2 ? bw / 2 : K.clamp(c.x, hx, bw - hx); c.y = bh < hy * 2 ? bh / 2 : K.clamp(c.y, hy, bh - hy); }

// ---- 繪製 ----
function world() { const S = G.S; return { seed: S.map, cities: S.cities, edges: S.edges, blocked: S.blocked }; }
function draw() {
  const S = G.S; ctx.setTransform(G.dpr, 0, 0, G.dpr, 0, 0);
  if (!S) { if (!G.art.demo) G.art.demo = paintMap(G.demo, 9); const z = Math.max(G.w / MW, G.h / MH); ctx.drawImage(G.art.demo, (G.w - MW * z) / 2, (G.h - MH * z) / 2, MW * z, MH * z); return; }
  clampCam(); if (G.view === 'map') drawMap(S); else drawCityView(S);
}
function drawMap(S) {
  if (!G.art.map || G.art.mapFor !== S) { G.art.map = paintMap(world()); G.art.mapFor = S; }
  const c = cam(), [ox, oy] = toScreen(0, 0); ctx.fillStyle = '#4fb3bf'; ctx.fillRect(0, 0, G.w, G.h); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(G.art.map, ox, oy, MW * c.z, MH * c.z); const k = K.clamp(0.74 * Math.pow(c.z / G.min.map, 0.55), 0.62, 1.35);
  if (G.sheet?.k === 'march' && G.form.to != null) { const p = W.marchPath(S, S.player, G.form.from, G.form.to); if (p) { ctx.save(); ctx.translate(ox, oy); ctx.scale(c.z, c.z); ctx.strokeStyle = '#c8402f'; ctx.lineWidth = 1.1; ctx.setLineDash([2, 1.4]); for (let i = 1; i < p.length; i++) ctx.stroke(roadPath(K.edgeOf(S, p[i - 1], p[i]).pts)); ctx.restore(); } }
  for (const x of S.carts) { if (x.nat !== S.player && !(K.neighbors(S, x.path[x.leg]).some((i) => S.cities[i].owner === S.player))) continue; const [wx, wy] = W.edgeXY(S, x.path[x.leg], x.path[x.leg + 1], x.pos), [sx, sy] = toScreen(wx, wy); drawCart(ctx, sx, sy, k * 0.95); }
  const sel = G.sheet?.k === 'mapcity' ? G.sheet.id : -1;
  S.cities.slice().sort((a, b) => a.y - b.y).forEach((t) => { const [x, y] = toScreen(t.x, t.y); drawCityMark(ctx, x, y, { nation: t.owner, lvl: Math.min(5, t.lvl), name: t.name, capital: t.owner && S.nations[t.owner].capital === t.id, hub: t.hub, k, selected: sel === t.id, mark: t.battle ? '戰' : t.owner === S.player && t.hungry > 2 ? '餓' : '' }); });
  for (const a of S.armies) if (a.st !== 'siege' && visibleArmy(S, a)) { const [wx, wy] = W.armyXY(S, a), [x, y] = toScreen(wx, wy); drawArmyMark(ctx, x, y, a.nat, Math.round(K.sum(a.u)), k); if (a.st === 'field') { circle(ctx, x - 14 * k, y - 16 * k, 9 * k, '#c8402f'); ctx.fillStyle = '#fff'; ctx.font = `${12 * k}px Zodiac`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('戰', x - 14 * k, y - 15.5 * k); } }
}
function drawCityView(S) {
  const c = S.cities[G.city], c0 = cam(), wait = Object.fromEntries(E.buildJobs(c).slice(E.slots(c)).map((j, n) => [j.k + (j.i ?? ''), n + 1])), sig = `${c.id}|${c.lvl}|${c.wall}|${!!G.place}|${c.plots.map((p) => (p ? p.t[0] + p.t[1] + p.l + (p.b > 0 ? 'b' + Math.ceil(p.b) : '') + (p.up > 0 ? 'u' + Math.ceil(p.up) : '') : '')).join(',')}|${c.towers.map((t) => (t ? t.l + ':' + Math.ceil(t.b || 0) : '')).join(',')}|${c.owner}|${JSON.stringify(wait)}`;
  const now = performance.now(), hold = G.speed >= 20 && G.art.cityId === c.id && now - G.art.cityAt < 250; // 高速時限制重畫次數
  if (G.art.citySig !== sig && !hold) { G.art.cityId = c.id; G.art.cityAt = now; G.art.city = paintCity(c, 2.5, { build: !!G.place, wait }); G.art.citySig = sig; }
  const [ox, oy] = toScreen(0, 0), z = c0.z; ctx.fillStyle = { plain: '#a6d36a', forest: '#86c166', hill: '#bcc777', coast: '#a9d578' }[c.terr]; ctx.fillRect(0, 0, G.w, G.h); if (c.terr === 'coast') { ctx.fillStyle = '#4fb3bf'; ctx.fillRect(ox + (CW - 45) * z, 0, G.w * 2, G.h); }
  ctx.imageSmoothingQuality = 'high'; ctx.drawImage(G.art.city, ox, oy, CW * z, CH * z);
  // 街上的居民、炊煙與停工標記
  ctx.save(); ctx.translate(ox, oy); ctx.scale(z, z); const q = wallRect(c.lvl), N = Math.min(46, Math.round(c.pop / 22)), t = G.t, cols = ['#d2573f', '#3f7fa8', '#e2a52a', '#6b8f4e', '#8a5f9e'];
  for (let i = 0; i < N; i++) { const h = (i * 7919) % 97 / 97, v = (i * 104729) % 89 / 89, horiz = i % 2, sp = 7 + (i % 5) * 1.6, n = horiz ? Math.round(q.h / (BLOCK + ROAD)) : Math.round(q.w / (BLOCK + ROAD)), lane = Math.floor(v * (n + 0.99)), len = horiz ? q.w : q.h, raw = (h * len * 2 + t * sp) % (len * 2), d = raw < len ? raw : len * 2 - raw, o = (i % 3 - 1) * 4 + 9; const x = horiz ? q.x + d : q.x + Math.min(q.w - 6, lane * (BLOCK + ROAD) + o), y = horiz ? q.y + Math.min(q.h - 6, lane * (BLOCK + ROAD) + o) : q.y + d; circle(ctx, x + 0.8, y + 1.6, 2.6, 'rgba(60,45,20,.25)'); circle(ctx, x, y, 2.5, cols[i % 5]); circle(ctx, x, y - 2.6, 1.8, '#f3d3ae'); }
  c.plots.forEach((p, i) => { if (!p || p.b > 0) return; if (['bakery', 'kiln', 'smith', 'toolshop'].includes(p.t) && !p.idle && !p.off) { const [x, y] = plotXY(i), a = p.t === 'kiln' ? [16, 12] : p.t === 'bakery' ? [33, 3] : [10, 1]; for (let j = 0; j < 3; j++) { const f = (t * 0.35 + j / 3 + i * 0.13) % 1; circle(ctx, x + a[0] + f * 5, y + a[1] - f * 17, 2 + f * 4, `rgba(240,240,240,${0.55 * (1 - f)})`); } } if ((p.idle || p.off) && D.BUILDINGS[p.t]?.out) { const [x, y] = plotXY(i); circle(ctx, x + 37, y + 9, 7, p.off ? '#71808f' : '#c8402f'); ctx.fillStyle = '#fff'; ctx.font = '9px Zodiac'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(p.off ? '停' : '缺', x + 37, y + 9.4); } });
  if (G.sheet?.k === 'plot') { const [x, y] = plotXY(G.sheet.i), s = c.plots[G.sheet.i]?.t === 'wonder' ? BLOCK : PLOT; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; rr(ctx, x + 1, y + 1, s - 2, s - 2, 6); ctx.stroke(); }
  if (G.sheet?.k === 'build' && G.sheet.plot != null) { const [x, y] = plotXY(G.sheet.plot); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; rr(ctx, x + 1, y + 1, PLOT - 2, PLOT - 2, 6); ctx.stroke(); }
  ctx.restore();
}

// ---- 介面更新 ----
const cache = {}; const put = (id, html) => { if (cache[id] !== html) { cache[id] = html; $(id).innerHTML = html; } };
let heldAt = 0, scrollAt = 0, press = null; const held = () => heldAt > 0 && performance.now() - heldAt < 4000, scrolling = () => performance.now() - scrollAt < 350; // 手指按著或正在捲動時不重畫按鈕
function refresh(force) {
  const S = G.S; if (!S || held() || (scrolling() && !force)) return; const sc = $('#top .chips')?.scrollLeft; put('#top', U.topBar()); if (sc) { const e = $('#top .chips'); if (e) e.scrollLeft = sc; }
  put('#nav', U.navBar()); put('#speed', G.place ? '' : U.speedBar()); put('#fab', G.place ? '' : U.fabs());
  let h = ''; if (G.place) { const b = D.BUILDINGS[G.place], cost = E.costOf(G.place), c = S.cities[G.city]; h = `<div class="place"><div class="f">點空地蓋${b.n}<div class="s num">${cost.gold} 金幣${Object.entries(cost.goods).map(([g, n]) => `、${D.GOODS[g].n} ${n}（有 ${n0(c.stock[g])}）`).join('')}</div></div><button class="btn sm" style="background:var(--gold);color:var(--ink)" data-a="endplace">完成</button></div>`; } else if (G.sheet) { h = U.P[G.sheet.k](); if (!h) G.sheet = null; }
  if (cache['#sheet'] !== h) { const old = $('#sheet .bd'), top = old?.scrollTop || 0, xs = [...document.querySelectorAll('#sheet .tabs')].map((e) => e.scrollLeft), same = cache.sk === G.sheet?.k; put('#sheet', h); if (same) { const n = $('#sheet .bd'); if (n) n.scrollTop = top; document.querySelectorAll('#sheet .tabs').forEach((e, i) => { e.scrollLeft = xs[i] || 0; }); } cache.sk = G.sheet?.k; }
}
const open = (k, o = {}) => { const p = G.sheet; if (p && !o.page) o.from = p.page ? { k: p.k, page: 1, tab: p.tab, f: p.f } : p.from; G.sheet = { k, ...o }; G.place = null; G.form.sure = null; refresh(true); };
const close = () => { const f = G.sheet?.from; G.sheet = f || null; G.form.sure = null; refresh(true); };
const page = (k) => open(k, { page: 1 });
function modal(title, body, btns) { $('#modal').innerHTML = `<div class="box" role="dialog"><h2>${title}</h2>${body}<div class="btns">${btns.map(([a, t, c]) => `<button class="btn ${c || ''}" data-a="${a}">${t}</button>`).join('')}</div></div>`; G.modal = true; }
const unmodal = () => { $('#modal').innerHTML = ''; G.modal = false; };
function sure(k) { if (G.form.sure === k) { G.form.sure = null; return true; } G.form.sure = k; refresh(true); setTimeout(() => { if (G.form.sure === k) { G.form.sure = null; refresh(true); } }, 3500); return false; }

// ---- 事件訊息 ----
function drainEvents() {
  const S = G.S; for (const e of S.ev) { if (e.pause) { G.speed = 0; acc = 0; } if (e.slow && G.speed > 1 && (e.kind === 'bad' || e.battle || e.offer)) { G.speed = 1; toast('速度已降回 1 倍'); } if (e.big) { bigQ.push(e); } else if (e.text && (e.kind !== 'world' || e.slow)) toast(e.text, e.kind); } S.ev.length = 0;
  if (S.over && !S.over.seen && !G.modal) { const o = S.over, me = o.by === S.player, t = { conquer: '征服', econ: '經濟', wonder: '建設' }[o.type]; if (o.res === 'lose') modal('國家滅亡', `<p>最後一座城被${D.NATIONS[o.by].n}攻陷。你經營了 ${K.dateOf(S.day).y} 年。</p>`, [['quitnow', '回到標題', 'seal']]); else modal(me ? '達成勝利' : `${D.NATIONS[o.by].n}先達成目標`, `<p>${me ? `你達成了${t}勝利，用了 ${K.dateOf(S.day).y} 年。可以繼續經營下去。` : `${D.NATIONS[o.by].n}達成了${t}勝利。這局不會因此結束，你可以繼續經營。`}</p>`, [['overgo', '繼續經營', 'seal'], ['quitnow', '結束這局', 'lite']]); return; }
  if (G.modal || G.battle) return; if (bigQ.length) { const e = bigQ.shift(); modal(e.kind === 'bad' ? '重要消息' : e.text.startsWith('占領') ? '捷報' : '國家大事', `<p>${esc(e.text)}</p>${e.pause ? '<p>時間已暫停，按速度鍵繼續。</p>' : ''}`, [['bigok', '知道了', 'seal'], ...(e.city != null && S.cities[e.city].owner === S.player && e.text.startsWith('占領') ? [['biggo:' + e.city, '進城看看', 'lite']] : [])]); return; }
  const o = S.offers[0]; if (o && !o.shown) { o.shown = 1; const n = D.NATIONS[o.from].n; if (o.kind === 'peace') modal(`${n}提議停戰`, `<p>${o.gold ? `他們願意附上 ${o.gold} 金幣。` : ''}停戰後 80 天內雙方不能開戰。</p>`, [['offer:yes', '接受', 'seal'], ['offer:no', '拒絕', 'lite']]); else modal(`圍堵${n}`, `<p>${n}過於強大，各國邀請你一起對抗。加入等於向${n}宣戰，並和其他國家增進關係。</p>`, [['offer:yes', '加入', 'seal'], ['offer:no', '不參加', 'lite']]); }
}
const bigQ = [];

// ---- 動作 ----
const S_ = () => G.S, C_ = () => G.S.cities[G.city], done = (ok, t) => { if (ok) { if (t) toast(t, 'good'); } else toast('條件不足，無法執行', 'bad'); refresh(true); };
const queued = (k, i) => { const n = E.waitNo(C_(), k, i); return n ? `已排隊，順位第 ${n}` : ''; };
function buyMissing(c, cost) { for (const [g, v] of Object.entries(cost.goods)) { const d = Math.ceil(v - c.stock[g]); if (d > 0 && !E.marketBuy(S_(), c, g, d)) return false; } return true; }
function marchForm(from, to) { const c = S_().cities[from]; G.form = { from, to, u: { inf: 0, arc: 0, cav: 0 }, gen: null }; const g = K.gensIn(S_(), c).filter((x) => K.genReady(x.g) && !x.g.mayor); if (g.length) G.form.gen = g.sort((a, b) => K.genData(S_().player, b.i).cmd - K.genData(S_().player, a.i).cmd)[0].i; if (to != null) for (const u of D.UKEYS) G.form.u[u] = Math.floor(c.gar[u] * 0.8); if (G.view !== 'map') { G.view = 'map'; } open('march'); }
const ACT = {
  close, nav(k) { if (k === 'map' || k === 'city') { G.view = k; if (k === 'city' && C_().owner !== S_().player) G.city = K.nat(S_(), S_().player).capital; G.sheet = null; G.place = null; refresh(true); if (k === 'city' && !G.camFor) camCity(); G.camFor = G.city; } else page(k); },
  speed(v) { G.speed = +v; Save.pref('speed', +v); refresh(true); }, log() { page('state'); G.sheet.tab = 'log'; refresh(true); }, goal() { open('goal'); }, settings() { open('settings'); }, help() { open('help'); }, money() { page('state'); G.sheet.tab = 'money'; refresh(true); }, nation() { open('nation'); }, armypage() { page('army'); }, cityinfo() { open('cityinfo'); }, stock() { open('stock'); }, cities() { open('cities'); },
  good(g) { open('stock', { g }); }, stockof(i) { G.city = +i; open('stock'); }, stab(t) { G.sheet.tab = t; refresh(true); $('#sheet .bd').scrollTop = 0; }, genf(f) { G.sheet.f = f; refresh(true); }, skipgoal() { S_().goal++; close(); },
  gocity(i) { G.city = +i; G.view = 'city'; G.camFor = G.city; G.sheet = null; refresh(true); camCity(); }, buildmenu() { open('build', { cat: G.lastCat || 'food' }); }, cat(c) { G.sheet.cat = G.lastCat = c; refresh(true); $('#sheet .bd').scrollTop = 0; },
  pick(t) { const c = C_(), why = E.buildBlock(S_(), c, G.sheet.plot)(t); if (why) { toast(why, 'bad'); return; } if (G.sheet.plot != null) { const i = G.sheet.plot; if (tryBuild(i, t)) close(); } else { G.place = t; G.sheet = null; refresh(true); } }, endplace() { G.place = null; refresh(true); },
  upgrade(i) { done(E.upgrade(S_(), C_(), +i), queued('plot', +i) || '開始升級'); }, demolish(i) { if (!sure('d' + i)) return; E.demolish(S_(), C_(), +i); close(); },
  cancel(k, i) { const c = C_(), n = i == null ? undefined : +i, r = E.cancelInfo(c, k, n), key = `x${k}${i ?? ''}`, fresh = k === 'plot' && c.plots[n]?.b > 0; if (!r) { refresh(true); return; } if (r.begun && !sure(key)) return; E.cancelJob(S_(), c, k, n); toast(r.begun ? '已取消，退還七成' : '已取消，全額退還', 'good'); if (fresh) close(); else refresh(true); }, plotoff(i) { const p = C_().plots[i]; p.off = p.off ? 0 : 1; refresh(true); },
  uphall() { done(E.upHall(S_(), C_()), queued('hall') || '市政廳開始升級'); }, upwall() { done(E.upWall(S_(), C_()), queued('wall') || '城牆開始升級'); }, uptower(k) { done(E.upTower(S_(), C_(), +k), queued('tower', +k) || '箭塔開始施工'); },
  buyfor(k) { const c = C_(), i = G.sheet.i, cost = k === 'up' ? E.costOf(c.plots[i].t, c.plots[i].l + 1) : k === 'hall' ? D.HALL_UP[c.lvl + 1] : k === 'wall' ? D.WALL_UP[c.wall + 1] : D.TOWER_UP[(c.towers[i]?.l || 0) + 1]; done(buyMissing(c, cost), '已買齊'); },
  auto() { C_().auto = !C_().auto; refresh(true); }, focus(f) { C_().focus = f; refresh(true); }, q(v) { G.form.q = +v; refresh(true); }, rq(v) { G.form.rq = +v; refresh(true); }, gg(v) { G.form.gg = +v; refresh(true); },
  buy(g) { done(E.marketBuy(S_(), C_(), g, G.form.q || 10)); }, sell(g) { done(E.marketSell(S_(), C_(), g, G.form.q || 10)); }, buyw() { done(E.marketBuy(S_(), S_().cities[G.sheet.id], 'weapon', 10)); }, min(v) { const c = C_(), g = G.sheet.g; c.min[g] = K.clamp((c.min[g] || 0) + +v, 0, E.storeCap(c)); refresh(true); }, lim(v) { const c = C_(), g = G.sheet.g, n = (c.sell[g] ?? (+v > 0 ? 20 : 0)) + +v; if (n < 20) delete c.sell[g]; else c.sell[g] = Math.min(n, E.storeCap(c)); refresh(true); },
  mayorpick() { open('mayorpick'); }, setmayor(i) { i = +i; const g = K.nat(S_(), S_().player).gens[i], c = C_(); if (g.city === c.id) done(W.setMayor(S_(), S_().player, i), `${K.genData(S_().player, i).n}就任${c.name}市長`); else done(W.moveGen(S_(), S_().player, i, c.id, true), `${K.genData(S_().player, i).n}出發前往${c.name}`); open('cityinfo'); },
  general(i) { open('general', { i: +i, back: 'nav:gen' }); }, hire(i) { done(W.hire(S_(), S_().player, +i), `${K.genData(S_().player, +i).n}加入我國`); }, fire(i) { if (sure('f' + i)) { W.fire(S_(), S_().player, +i); page('gen'); } }, mayor(i) { done(W.setMayor(S_(), S_().player, +i), '已任命'); }, unmayor(i) { K.nat(S_(), S_().player).gens[i].mayor = 0; refresh(true); }, moveto(i) { open('moveto', { i: +i }); }, domove(i, c) { done(W.moveGen(S_(), S_().player, +i, +c, true), '出發了'); page('gen'); }, ransom(i) { done(W.ransom(S_(), S_().player, +i), '已贖回，正在回國'); }, swap(i, j) { done(W.swap(S_(), S_().player, +i, +j), '交換完成，雙方正在回國'); },
  captive(k, i) { open('captive', { nk: k, i: +i }); }, capsell(k, i) { done(W.ransom(S_(), k, +i), '已收到贖金'); page('gen'); }, capfree(k, i) { W.freeGen(S_(), k, K.nat(S_(), k).gens[i]); const r = K.rel(S_(), S_().player, k); r.v = Math.min(100, r.v + 12); page('gen'); toast('已釋放', 'good'); },
  garrison(i) { open('garrison', { id: +i }); }, train(u) { const n = E.train(S_(), S_().cities[G.sheet.id], u, G.form.rq || 10); done(n > 0, `開始訓練 ${n} 名${D.UNITS[u].n}`); }, dismiss(i) { if (!sure('s' + i)) return; const c = S_().cities[i]; for (const u of D.UKEYS) { const n = Math.floor(c.gar[u] / 2); c.gar[u] -= n; c.pop += n; } refresh(true); },
  march(i) { marchForm(+i, null); }, attack(t) { const S = S_(), l = K.citiesOf(S, S.player).filter((x) => !x.battle && W.marchPath(S, S.player, x.id, +t)); l.sort((a, b) => K.sum(b.gar) - K.sum(a.gar)); marchForm(l[0].id, +t); }, mfrom(i) { marchForm(+i, G.form.to); }, mto(i) { const z = K.sum(G.form.u) === 0; G.form.to = +i; if (z) ACT.mall(0.8); refresh(true); }, mgen(i) { G.form.gen = +i < 0 ? null : +i; refresh(true); }, mall(v) { const c = S_().cities[G.form.from]; for (const u of D.UKEYS) G.form.u[u] = Math.floor(c.gar[u] * v); refresh(true); },
  domarch() { const S = S_(), f = G.form, t = S.cities[f.to]; if (t.owner && t.owner !== S.player && !K.atWar(S, S.player, t.owner)) { if ((K.rel(S, S.player, t.owner).truce || 0) > S.day) return; A.setWar(S, S.player, t.owner); } const a = W.sendArmy(S, f.from, f.to, { ...f.u }, f.gen); done(!!a, '部隊出發了'); if (a) { G.sheet = null; refresh(true); } }, seearmy(i) { G.view = 'map'; G.sheet = null; open('maparmy', { id: +i }); }, recall(i) { const a = S_().armies.find((x) => x.id === +i); if (a && a.st === 'march') W.turnBack(S_(), a); close(); },
  ship(i) { G.form = { from: +i, to: null, load: {} }; const l = K.citiesOf(S_(), S_().player).filter((c) => c.id !== +i); if (l.length === 1) G.form.to = l[0].id; open('ship'); }, sto(i) { G.form.to = +i; refresh(true); }, load(g, v) { const f = G.form, t = Object.values(f.load).reduce((a, b) => a + b, 0), c = S_().cities[f.from]; f.load[g] = K.clamp((f.load[g] || 0) + Math.min(+v, D.RULES.caravanLoad - t), 0, Math.floor(c.stock[g])); refresh(true); }, doship() { const S = S_(), f = G.form; const ok = E.sendGoods(S, S.cities[f.from], S.cities[f.to], { ...f.load }); done(ok, '商隊出發了'); if (ok) close(); },
  newroute(t) { const S = S_(); G.form = { from: G.view === 'city' ? G.city : K.nat(S, S.player).capital, to: t ? +t : null, dir: 'sell', qty: 20 }; open('newroute'); }, rfrom(i) { G.form.from = +i; refresh(true); }, rto(i) { G.form.to = +i; refresh(true); }, rdir(d) { G.form.dir = d; refresh(true); }, rg(g) { G.form.g = g; refresh(true); }, rqty(q) { G.form.qty = +q; refresh(true); }, doroute() { const f = G.form; const ok = E.addRoute(S_(), S_().player, { from: f.from, to: f.to, g: f.g, dir: f.dir, qty: f.qty }); done(ok, '商路開通了'); if (ok) page('trade'); }, delroute(i) { S_().routes = S_().routes.filter((r) => r.id !== +i); refresh(true); },
  tax(t) { K.nat(S_(), S_().player).tax = t; refresh(true); }, diplo(k) { open('diplo', { nk: k }); }, gift(k, v) { const n = A.gift(S_(), S_().player, k, +v); done(n > 0, `關係 +${n}`); }, war(k) { if (sure('w' + k)) { A.setWar(S_(), S_().player, k); refresh(true); } }, peace(k) { const r = A.askPeace(S_(), S_().player, k, G.form.gg || 0); toast(r === 'yes' ? '對方同意停戰' : r === 'no' ? '對方拒絕了' : '現在不能談判', r === 'yes' ? 'good' : 'bad'); refresh(true); },
  opt(k) { S_().opts[k] = !S_().opts[k]; refresh(true); }, reserve(v) { S_().opts.reserve = K.clamp(S_().opts.reserve + +v, 0, 5000); refresh(true); }, saveto(s) { if (Save.peek(s) && !sure('o' + s)) return; done(Save.save(S_(), s), '已儲存'); }, loadfrom(s) { if (!sure('l' + s)) return; const p = Save.peek(s); if (p) begin(p.S); },
  async export() { const f = Save.exportFile(S_()); if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } } const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); },
  import() { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json'; i.onchange = async () => { try { begin(Save.importText(await i.files[0].text())); toast('已讀取存檔', 'good'); } catch { toast('這個檔案不是可用的存檔', 'bad'); } }; i.click(); },
  quit() { Save.save(S_()); title(); }, quitnow() { Save.drop('auto'); title(); }, overgo() { S_().over.seen = 1; unmodal(); }, bigok() { unmodal(); }, biggo(i) { unmodal(); ACT.gocity(i); }, offer(a) { const S = S_(), o = S.offers.shift(); unmodal(); if (!o || a !== 'yes') return; if (o.kind === 'peace') { if (!K.atWar(S, S.player, o.from)) return; if (o.gold) { const g = Math.min(o.gold, Math.max(0, K.nat(S, o.from).gold)); K.nat(S, o.from).gold -= g; K.nat(S, S.player).gold += g; } A.setPeace(S, S.player, o.from); } else if (S.contain && S.contain.target === o.from) { if ((K.rel(S, S.player, o.from).truce || 0) > S.day) { toast('停戰協議期間不能宣戰', 'bad'); return; } A.setWar(S, S.player, o.from); for (const k of K.natKeys(S)) if (k !== S.player && k !== o.from) { const r = K.rel(S, S.player, k); r.v = Math.min(100, r.v + 15); } } },
  battles() { const b = S_().battles.find((x) => x.att === S_().player || x.def === S_().player); if (b) ACT.battle(b.id); }, battle(i) { G.battle = +i; G.sheet = null; drawBattleUI(true); }, leavebattle() { G.battle = null; $('#modal').innerHTML = ''; cache.b = null; refresh(true); }, skill(i) { const S = S_(), b = S.battles.find((x) => x.id === +i); if (b && W.useSkill(S, b, b.att === S.player ? 'a' : 'd')) toast(b.flash.n, 'good'); drawBattleUI(true); }, retreat(i) { if (G.form.sure !== 'r' + i) { G.form.sure = 'r' + i; setTimeout(() => { G.form.sure = null; }, 3500); drawBattleUI(true); return; } G.form.sure = null; const b = S_().battles.find((x) => x.id === +i); if (b) W.retreat(S_(), b); },
  title() { title(); }, setup() { G.form = { nation: 'ox', count: 5, foes: [], pick: false, cities: 12, aggr: 'normal', win: { conquer: true, econ: true, wonder: true }, conquerPct: 60 }; setup(); }, continue() { const p = Save.peek('auto'); if (p) begin(p.S); }, loadmenu() { const l = Save.SLOTS.map((s) => [s, Save.peek(s)]).filter((x) => x[1]); modal('讀取存檔', l.length ? l.map(([s, p]) => `<button class="card" data-a="loadt:${s}"><span class="f"><span class="t">${s === 'auto' ? '自動存檔' : '存檔 ' + s}</span><br><span class="s">${U.saveText(p)}</span></span></button>`).join('') : '<p>這支手機裡沒有存檔。可以匯入之前匯出的檔案。</p>', [['import', '匯入檔案', ''], ['bigok', '取消', 'lite']]); }, loadt(s) { const p = Save.peek(s); if (p) begin(p.S); },
  fnation(k) { G.form.nation = k; G.form.foes = G.form.foes.filter((x) => x !== k); setup(); }, fcount(n) { G.form.count = +n; G.form.foes = G.form.foes.slice(0, +n - 1); setup(); }, fpick(v) { G.form.pick = !!v; setup(); }, ffoe(k) { const f = G.form.foes, i = f.indexOf(k); if (i >= 0) f.splice(i, 1); else if (f.length < G.form.count - 1) f.push(k); setup(); }, fcities(n) { G.form.cities = +n; setup(); }, faggr(a) { G.form.aggr = a; setup(); }, fwin(k) { G.form.win[k] = !G.form.win[k]; setup(); }, fpct(p) { G.form.conquerPct = +p; setup(); }, start() { const f = G.form; const S = newGame({ ...f, foes: f.pick && f.count < 5 ? f.foes : null }); begin(S, true); },
};
function tryBuild(i, t) { const S = S_(), c = C_(), cost = E.costOf(t); if (E.build(S, c, i, t)) { const w = queued('plot', t === 'wonder' ? E.wonderPlots(i)[0] : i); if (w) toast(w, 'good'); currentGoal(S); return true; } if (S.nations[S.player].gold < cost.gold) toast(`金幣不足，需要 ${cost.gold}`, 'bad'); else { const g = Object.entries(cost.goods).find(([k, v]) => c.stock[k] < v); toast(g ? `${D.GOODS[g[0]].n}不足，需要 ${g[1]}，可以到物資頁購買` : E.buildBlock(S, c, i)(t) || '這裡不能蓋', 'bad'); } return false; }
// 點擊：自己判斷按下與放開，不靠瀏覽器的 click。手指稍微滑動或畫面正在更新時，點擊才不會落空
let fired = 0; const act = (key) => { const [a, ...r] = key.split(':'); if (ACT[a]) ACT[a](...r); };
const NATIVE = /^(import|export)$/; // 選檔案與下載要由瀏覽器的 click 觸發
const dropPress = () => { if (press) press.el.classList.remove('press'); press = null; };
document.addEventListener('pointerdown', (e) => {
  heldAt = performance.now(); fired = 0; dropPress(); if (!e.isPrimary || e.button > 0) return; const b = e.target.closest?.('[data-a]'); if (!b || b.disabled || NATIVE.test(b.dataset.a) || heldAt - scrollAt < 120) return;
  if (b.dataset.a.startsWith('speed:')) { fired = heldAt; heldAt = 0; act(b.dataset.a); return; } // 暫停與速度鍵按下就生效
  press = { el: b, key: b.dataset.a, id: e.pointerId, x: e.clientX, y: e.clientY, slop: b.closest('.bd,.chips,.tabs,.setup,.box') ? 12 : 26 }; b.classList.add('press');
}, true);
addEventListener('pointermove', (e) => { if (heldAt) heldAt = performance.now(); if (press && e.pointerId === press.id && Math.hypot(e.clientX - press.x, e.clientY - press.y) > press.slop) dropPress(); }, true);
addEventListener('pointerup', (e) => { heldAt = 0; const p = press; dropPress(); if (p && p.id === e.pointerId) { fired = performance.now(); act(p.key); } }, true);
addEventListener('pointercancel', () => { heldAt = 0; dropPress(); }, true);
document.addEventListener('scroll', () => { scrollAt = performance.now(); }, true);
document.addEventListener('click', (e) => { if (e.detail > 0 && performance.now() - fired < 700) return; const b = e.target.closest('[data-a]'); if (b && !b.disabled) act(b.dataset.a); });
document.addEventListener('input', (e) => { const r = e.target.dataset?.r; if (!r) return; const [k, u] = r.split(':'); if (k === 'mu') { G.form.u[u] = +e.target.value; $('#mu-' + u).textContent = `${e.target.value}/${e.target.max}`; } });
document.addEventListener('change', (e) => { if (e.target.dataset?.r) refresh(true); });
document.addEventListener('gesturestart', (e) => e.preventDefault()); document.addEventListener('touchmove', (e) => { if (!e.target.closest('.bd,.tabs,.chips,.setup,.box,input')) e.preventDefault(); }, { passive: false });

// ---- 畫布手勢 ----
const ptr = new Map(); let moved = 0, from = [0, 0], pinch = null;
cv.addEventListener('pointerdown', (e) => { if (!G.S) return; cv.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); if (ptr.size === 1) { moved = 0; from = [e.clientX, e.clientY]; } else pinch = null; });
cv.addEventListener('pointermove', (e) => { const p = ptr.get(e.pointerId); if (!p) return; const c = cam(), dx = e.clientX - p[0], dy = e.clientY - p[1]; if (ptr.size === 1) { if (Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 10) moved = 99; if (moved > 7) { c.x -= dx / c.z; c.y -= dy / c.z; } } ptr.set(e.pointerId, [e.clientX, e.clientY]); if (ptr.size === 2) { moved = 99; const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), r = cv.getBoundingClientRect(), mx = (a[0] + b[0]) / 2 - r.left, my = (a[1] + b[1]) / 2 - r.top; if (pinch) { const w = toWorld(pinch.x, pinch.y); c.z = c.z * d / pinch.d; c.z = K.clamp(c.z, G.min[G.view], G.view === 'map' ? G.min.map * 4 : 2.2); const w2 = toWorld(mx, my); c.x += w[0] - w2[0]; c.y += w[1] - w2[1]; } pinch = { d, x: mx, y: my }; } });
const end = (e) => { if (!ptr.has(e.pointerId)) return; ptr.delete(e.pointerId); pinch = null; if (e.type === 'pointerup' && ptr.size === 0 && moved <= 7) { const r = cv.getBoundingClientRect(); tap(e.clientX - r.left, e.clientY - r.top); } }; cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
cv.addEventListener('wheel', (e) => { if (!G.S) return; e.preventDefault(); const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, w = toWorld(x, y), c = cam(); c.z = K.clamp(c.z * Math.exp(-e.deltaY * 0.0015), G.min[G.view], G.view === 'map' ? G.min.map * 4 : 2.2); const v = toWorld(x, y); c.x += w[0] - v[0]; c.y += w[1] - v[1]; }, { passive: false });
function tap(x, y) {
  const S = G.S; if (G.view === 'map') {
    let b = null, bd = 34; for (const c of S.cities) { const [sx, sy] = toScreen(c.x, c.y), d = Math.hypot(sx - x, sy - y); if (d < bd) { bd = d; b = { city: c.id }; } } for (const a of S.armies) if (visibleArmy(S, a) && a.st !== 'siege') { const [wx, wy] = W.armyXY(S, a), [sx, sy] = toScreen(wx, wy), d = Math.hypot(sx - x, sy - y) + 4; if (d < bd) { bd = d; b = { army: a }; } }
    if (!b) { if (G.sheet) close(); return; } if (b.army) { const bt = S.battles.find((q) => q.armies[0] === b.army.id || q.darmy === b.army.id); if (bt && (bt.att === S.player || bt.def === S.player)) ACT.battle(bt.id); else open('maparmy', { id: b.army.id }); return; }
    const c = S.cities[b.city]; if (G.sheet?.k === 'march' && c.id !== G.form.from && W.marchPath(S, S.player, G.form.from, c.id)) { ACT.mto(c.id); return; } const bt = c.battle && S.battles.find((q) => q.id === c.battle); if (bt && (bt.att === S.player || bt.def === S.player)) { ACT.battle(bt.id); return; } open('mapcity', { id: c.id }); return;
  }
  const [wx, wy] = toWorld(x, y), c = C_(); for (let k = 0; k < D.TOWER_OPEN[c.lvl]; k++) { const [tx, ty] = towerXY(k, c.lvl); if (Math.abs(tx - wx) < 24 && Math.abs(ty - wy) < 24) { if (!G.place) open('tower', { i: k }); return; } }
  const [hx, hy] = blockXY(2, 3); if (wx > hx && wx < hx + BLOCK && wy > hy && wy < hy + BLOCK) { if (!G.place) open('hall'); return; }
  for (let i = 0; i < 140; i++) { if (!plotOpen(i, c.lvl)) continue; const [px, py] = plotXY(i); if (wx < px || wy < py || wx > px + PLOT || wy > py + PLOT) continue; const p = c.plots[i]; if (G.place) { if (p) { toast('這塊地已經有建築', 'bad'); return; } if (tryBuild(i, G.place)) refresh(true); return; } if (!p) open('build', { cat: G.lastCat || 'food', plot: i }); else open('plot', { i: p.t === 'part' ? p.of : i }); return; }
  const q = wallRect(c.lvl); if (!G.place && wx > q.x - WALL && wx < q.x + q.w + WALL && wy > q.y - WALL && wy < q.y + q.h + WALL && !(wx > q.x && wx < q.x + q.w && wy > q.y && wy < q.y + q.h)) { open('wall'); return; } if (G.sheet) close();
}

// ---- 戰鬥畫面 ----
function drawBattleUI(force) {
  const S = G.S, b = S.battles.find((x) => x.id === G.battle), box = $('#modal'); if (!b) { ACT.leavebattle(); return; }
  if (!$('.battle')) { box.innerHTML = `<div class="battle"><div class="bh"><h2></h2><button class="pill" data-a="leavebattle" style="background:#31496b">離開畫面</button></div><canvas></canvas><div class="bs"></div></div>`; box.style.padding = 0; cache.b = null; }
  $('.battle h2').textContent = b.kind === 'siege' ? `${b.att === S.player ? '攻打' : '防守'}${S.cities[b.city].name}` : '野戰'; const h = U.battleBody(b); if (cache.b !== h && !held()) { cache.b = h; $('.battle .bs').innerHTML = h; }
  const hd = $('.battle .bh').getBoundingClientRect(), bs = $('.battle .bs').getBoundingClientRect(), ap = $('#app').getBoundingClientRect(), y0 = hd.bottom - ap.top + 6, hh = Math.max(200, bs.top - ap.top - y0 + 18), c = $('.battle canvas'); if (c._h !== hh || c._w !== G.w) { c._h = hh; c._w = G.w; c.width = G.w * G.dpr; c.height = hh * G.dpr; c.style.height = hh + 'px'; c.style.top = y0 + 'px'; }
  const x = c.getContext('2d'); x.setTransform(G.dpr, 0, 0, G.dpr, 0, 0); const a = W.attArmy(S, b), d = W.defUnits(S, b), ct = b.kind === 'siege' ? S.cities[b.city] : null; if (a && d) drawBattle(x, G.w, hh, { id: b.id, kind: b.kind, terr: b.terr, attN: b.att, defN: b.def, att: a.u, def: d, wall: ct ? ct.wallHp / E.wallMax(ct) : 0, wallLvl: ct?.wall, towers: ct ? ct.towers.filter((t) => t && t.l).length : 0, phase: b.phase }, G.t);
}

// ---- 流程 ----
function begin(S, fresh) { unmodal(); $('#modal').style.padding = ''; G.S = S; bigQ.length = 0; G.view = fresh ? 'city' : 'map'; G.city = K.nat(S, S.player).capital; G.camFor = G.city; G.cam = { map: null, city: null }; G.sheet = null; G.place = null; G.battle = null; G.form = {}; G.art = {}; G.speed = fresh ? 1 : 0; for (const o of S.offers) o.shown = 0; E.checkTier(S, S.player); document.querySelector('.title,.setup')?.remove(); refresh(true); fitCam(); camCity(); Save.save(S); if (fresh) modal(`${D.NATIONS[S.player].n}建國`, `<p>你從${S.cities[G.city].name}開始，有 100 位居民、${n0(K.nat(S, S.player).gold)} 金幣和 60 天的糧食。</p><p>先蓋伐木場和食物來源，再慢慢擴大。畫面上方的旗子會提示下一步。</p>`, [['bigok', '開始經營', 'seal']]); else toast('已暫停，按速度鍵繼續'); }
function overlay(h) { document.querySelector('.title,.setup')?.remove(); $('#app').insertAdjacentHTML('beforeend', h); }
function title() { unmodal(); G.S = null; G.battle = null; G.sheet = null; for (const k of ['#top', '#nav', '#speed', '#fab', '#sheet']) put(k, ''); overlay(U.titleScreen()); }
function setup() { const y = $('.setup')?.scrollTop || 0; overlay(U.setupScreen()); $('.setup').scrollTop = y; }
const menuOpen = () => !!(G.sheet || G.place); // 開著面板或正在選地點時，時間暫停；關閉後照原本的速度繼續
let last = 0, acc = 0, tUI = 0, tSave = 0, tDraw = 0;
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(0.25, (now - last) / 1000 || 0); last = now; const S = G.S; G.t += dt * (G.speed && !menuOpen() ? 1 : 0);
  if (S && G.speed && !menuOpen() && !(press && held()) && !(G.modal && !G.battle) && !(S.over && !S.over.seen)) { acc += dt * G.speed / (D.DAY_SECONDS * D.STEP); let n = 0; while (acc >= 1 && n++ < 12) { acc -= 1; step(S); if (S.ev.length) { drainEvents(); if (!G.speed || (G.modal && !G.battle)) break; } } if (acc > 2) acc = 0; }
  if (S && !(press && held()) && (S.ev.length || !G.modal)) drainEvents();
  if (now - tDraw > 30) { tDraw = now; if (G.battle) drawBattleUI(); else draw(); }
  if (S && now - tUI > 400) { tUI = now; if (!G.battle) refresh(); } if (S && now - tSave > 15000) { tSave = now; if (!S.over || S.over.seen) Save.save(S); }
}
document.addEventListener('visibilitychange', () => { if (document.hidden && G.S && !(S_().over && !S_().over.seen)) Save.save(G.S); }); addEventListener('pagehide', () => { if (G.S && !(S_().over && !S_().over.seen)) Save.save(G.S); });
import('./mapgen.js').then(async (m) => { G.demo = m.generateMap(33, 12, 5); resize(); await Promise.race([Promise.all([document.fonts.load('20px Zodiac', '城'), document.fonts.load('20px ZodiacTitle', '國')]), new Promise((r) => setTimeout(r, 2500))]); title(); requestAnimationFrame(frame); });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
window.__zk = G;
