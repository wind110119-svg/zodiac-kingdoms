// 手機畫面操作測試：先在專案根目錄啟動 http.server 8123，再執行 node tests/e2e.cjs [中局存檔.json]
const { chromium, devices } = require('playwright'), fs = require('fs'), assert = require('assert'), out = process.env.SHOTS;
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ ...devices['iPhone X'], acceptDownloads: true }), p = await ctx.newPage(), errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  const a = async (x) => p.locator(`[data-a="${x}"]`).first().click({ timeout: 4000 }), shot = async (n) => out && p.screenshot({ path: `${out}/e_${n}.png` }), G = (f) => p.evaluate(f);
  const plot = (i) => p.evaluate(async (i) => { const m = await import('/js/art-city.js'), g = __zk, c = g.cam.city, t = document.querySelector('#top').getBoundingClientRect().bottom + 4, mid = (t + g.h - 176) / 2, [x, y] = m.plotXY(i); return [(x + 23 - c.x) * c.z + g.w / 2, (y + 23 - c.y) * c.z + mid]; }, i);
  await p.goto('http://localhost:8123/'); await p.waitForSelector('.title'); await a('setup'); await a('fnation:pig'); await a('fcount:4'); await a('fpick:pick'); await a('ffoe:ox'); await a('ffoe:tiger'); await a('ffoe:horse'); await a('faggr:peace'); await a('start'); await a('bigok');
  assert.deepEqual(await G(() => Object.keys(__zk.S.nations)), ['pig', 'ox', 'tiger', 'horse']); assert.equal(await G(() => __zk.S.nations.pig.gold), 330);
  const spec = await G(() => __zk.S.cities[__zk.city].terr); // 照引導蓋
  const put = async (cat, t, i) => { await a('buildmenu'); await a('cat:' + cat); await a('pick:' + t); await p.touchscreen.tap(...(await plot(i))); await a('endplace'); };
  await put('raw', 'lumber', 42); if (spec === 'coast') { await put('food', 'fishery', 43); } else { await put('food', 'wheat', 52); await put('food', 'bakery', 53); } await put('make', 'sawmill', 44); await shot('open');
  await a('speed:8'); await p.waitForTimeout(12000); await shot('open2'); assert(await G(() => __zk.S.day > 3)); assert(await G(() => __zk.S.goal >= 2));
  await a('settings'); await a('saveto:1'); const [dl] = await Promise.all([p.waitForEvent('download'), a('export')]).catch(() => [null]); await a('close'); const day = await G(() => __zk.S.day);
  await p.reload(); await p.waitForSelector('.title'); await a('continue'); assert(Math.abs((await G(() => __zk.S.day)) - day) < 3, '重新開啟後接續進度'); assert.equal(await G(() => __zk.speed), 0);
  if (dl) { const f = await dl.path(); await a('settings'); const [fc] = await Promise.all([p.waitForEvent('filechooser'), a('import')]); await fc.setFiles({ name: 'save.json', mimeType: 'application/json', buffer: fs.readFileSync(f) }); await p.waitForTimeout(400); assert(await G(() => __zk.S.player === 'pig')); console.log('匯出與匯入正常'); }
  if (process.argv[2]) {
    await p.evaluate((s) => { __zk.S = null; localStorage.setItem('zodiac-kingdoms:auto', JSON.stringify({ at: Date.now(), v: 1, s })); }, fs.readFileSync(process.argv[2], 'utf8')); await p.reload(); await p.waitForSelector('.title'); await a('continue'); await a('battles'); await p.waitForSelector('.battle'); const id = await G(() => __zk.battle);
    await a('skill:' + id); assert(await G(() => __zk.S.battles.find((x) => x.id === __zk.battle).cd.a > 0)); await shot('battle'); await a('retreat:' + id); await a('retreat:' + id); await p.waitForFunction(() => !__zk.battle); await a('speed:8'); const f = await p.evaluate(() => new Promise((r) => { let n = 0; const t = performance.now(), k = () => { n++; performance.now() - t < 3000 ? requestAnimationFrame(k) : r(n / 3); }; k(); })); console.log('畫面更新', Math.round(f), '次/秒'); await p.waitForTimeout(3000); await shot('after');
  }
  assert.deepEqual(errs, []); console.log('操作測試通過'); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
