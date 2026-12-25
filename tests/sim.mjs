// 無畫面模擬：node tests/sim.mjs [局數] [年數] [aggr]；玩家由自動發展代打
import { newGame, step } from '../js/sim.js';
import * as K from '../js/core.js';
import * as D from '../js/data.js';
import { aiNation } from '../js/ai.js';
const N = +(process.argv[2] || 3), Y = +(process.argv[3] || 36), aggr = process.argv[4] || 'normal', base = +(process.argv[5] || 1000);
const tally = {};
for (let g = 0; g < N; g++) {
  const S = newGame({ seed: base + g * 37, aggr, nation: D.NATION_KEYS[g % 5], win: { conquer: false, econ: false, wonder: false } }), P = S.player, marks = {}, t0 = Date.now(); let wars = 0;
  for (let i = 0; i < Y * 800; i++) {
    step(S); if (S.st % 10 === 0) { const n = K.nat(S, P); if (n.alive) aiNation(S, P); for (const e of S.ev) if (e.text?.includes('宣戰')) wars++; S.ev.length = 0; if (S.over) S.over.seen = 1; if (n.alive && marks[n.tier] === undefined) marks[n.tier] = Math.floor(S.day);
      for (const c of S.cities) { if (!Number.isFinite(c.pop) || c.pop < 0) throw new Error('pop ' + c.name); for (const k in c.stock) if (!(c.stock[k] >= -1e-6)) throw new Error(`stock ${c.name} ${k} ${c.stock[k]}`); } }
    if ([4, 8, 16, 36].includes(S.st / 800)) console.log(`g${g} y${S.st / 800}`, K.natKeys(S).map((k) => { const n = K.nat(S, k); return `${k}${k === P ? '*' : ''} ${K.citiesOf(S, k).length}城 ${Math.round(K.natPop(S, k))}人 兵${Math.round(K.troops(S, k))} 金${Math.round(n.gold)}(${n.rep ? n.rep.net.toFixed(1) : ''})`; }).join(' | '));
  }
  for (const k of K.natKeys(S)) { tally[k] = tally[k] || [0, 0]; tally[k][0] += K.citiesOf(S, k).length; tally[k][1] += K.natPop(S, k); }
  console.log(`   tiers ${JSON.stringify(marks)} wars ${wars} ${Date.now() - t0}ms save ${(JSON.stringify(S).length / 1024).toFixed(0)}KB`);
}
console.log(Object.entries(tally).map(([k, v]) => `${k} 城${(v[0] / N).toFixed(1)} 人${Math.round(v[1] / N)}`).join('  '));
