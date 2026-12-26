// 自動暫停測試：node tests/pause.cjs 存檔.json [網址]
const { chromium, devices } = require('playwright'), fs = require('fs'), assert = require('assert'), U = process.argv[3] || 'http://localhost:8123/';
(async () => {
  const b = await chromium.launch(), x = await b.newContext({ ...devices['iPhone X'] }), p = await x.newPage(), er = []; p.on('pageerror', (e) => er.push(e.message)); const G = (f, a) => p.evaluate(f, a), a = (s) => p.locator(`[data-a="${s}"]`).first().click({ timeout: 4000 });
  const old = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')); old.nations[old.player].tier = 0; // 模擬已過門檻卻還沒開放的存檔
  await p.goto(U); await p.waitForSelector('.title'); await G((s) => { __zk.S = null; localStorage.setItem('zodiac-kingdoms:auto', JSON.stringify({ at: Date.now(), v: 1, s })); }, JSON.stringify(old)); await p.reload(); await p.waitForSelector('.title'); await a('continue'); await p.waitForTimeout(500);
  assert(await G(() => __zk.S.nations[__zk.S.player].tier >= 1), '舊存檔載入就開放'); await p.locator('text=時間已暫停').waitFor({ timeout: 3000 }); while (await p.locator('[data-a="bigok"]').count()) { await a('bigok'); await p.waitForTimeout(150); }
  const calm = () => G(() => { const S = __zk.S; S.battles = []; S.armies = []; S.offers = []; S.ev = []; for (const c of S.cities) c.battle = null; }), day = () => G(() => __zk.S.day), moves = async () => { await calm(); const d = await day(); await p.waitForTimeout(700); return (await day()) > d; };
  await a('nav:city'); await calm(); await a('speed:50'); assert(await moves(), '50 倍速會走');
  for (const m of ['buildmenu', 'cityinfo', 'settings', 'nav:gen', 'nav:army', 'nav:trade', 'nav:state']) { await calm(); await a(m); const d = await day(); await p.waitForTimeout(600); assert.equal(await day(), d, m + ' 要暫停'); if (m.startsWith('nav')) await a('nav:city'); else await a('close'); assert.equal(await G(() => __zk.speed), 50, m + ' 關閉後恢復'); assert(await moves(), m + ' 關閉後繼續走'); }
  await calm(); await a('buildmenu'); await a('cat:house').catch(() => {}); await p.locator('[data-a^="pick:"]:not(.dim)').first().click(); assert(await G(() => !!__zk.place)); const d2 = await day(); await p.waitForTimeout(600); assert.equal(await day(), d2, '選地點時要暫停'); await a('endplace'); assert(await moves(), '選完繼續走');
  await calm(); await a('speed:0'); await a('buildmenu'); await a('close'); assert.equal(await G(() => __zk.speed), 0); assert(!(await moves()), '原本暫停就維持暫停');
  // 到達門檻：馬上暫停，並等玩家自己按繼續
  await G(() => { const S = __zk.S, k = S.player, n = S.nations[k]; n.tier = 1; const cs = S.cities.filter((c) => c.owner === k); cs[0].pop = 0; const o = cs.reduce((s, c) => s + c.pop, 0); for (const c of cs) { c.gar = { inf: 0, arc: 0, cav: 0 }; c.train = []; } cs[0].pop = 1499.9 - o; cs[0].hungry = 0; cs[0].stock.bread = 200; cs[0].order = 95; for (let i = 0; i < 140; i++) if (cs[0].plots[i]?.t === 'garden') cs[0].plots[i] = { t: 'house', l: 4, b: 0 }; });
  await calm(); await a('speed:50'); await p.locator('text=1,500').first().waitFor({ timeout: 9000 }); assert.equal(await G(() => __zk.speed), 0, '到門檻要暫停'); await a('bigok'); assert(!(await moves()), '確認後仍暫停'); await a('speed:8'); assert(await moves(), '按速度鍵才繼續');
  // 相同提示只留一則
  await G(async (u) => { const m = await import(u + 'js/app.js'); for (let i = 0; i < 4; i++) m.toast('同樣的提示', 'bad'); }, U); assert.equal(await p.locator('.toast', { hasText: '同樣的提示' }).count(), 1);
  assert.deepEqual(er, []); console.log('自動暫停測試通過'); await b.close();
})().catch((e) => { console.log(e); process.exit(1); });
