// Plays the built game in Chromium on phone sizes with real touch events.
// needs: playwright (pre-installed Chromium). usage: node browser-check.js
const { chromium, devices } = require('playwright');
const path = require('path');
const url = 'file://' + path.join(__dirname, '../index.html') + '?fresh';
(async () => {
  const b = await chromium.launch();
  for (const [dev, land] of [['iPhone SE', false], ['iPhone 13', true], ['Pixel 7', false]]) {
    const d = { ...devices[dev] }; if (land) d.viewport = { width: d.viewport.height, height: d.viewport.width };
    const ctx = await b.newContext(d); const p = await ctx.newPage(); const errs = [];
    p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(url); await p.waitForTimeout(300); await p.tap('#playDaily'); await p.waitForTimeout(300);
    const cdp = await ctx.newCDPSession(p);
    const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    const s0 = await p.evaluate(() => { const o = OneNudge.game.sim.byId.bottle.body.position; return OneNudge.toScreen(o.x, o.y); });
    await touch('touchStart', s0.x, s0.y); await touch('touchEnd'); await p.waitForTimeout(400);
    await touch('touchStart', 200, 300); for (let i = 1; i <= 8; i++) await touch('touchMove', 200 + i * 9, 300 + i * 9); await touch('touchEnd');
    await p.waitForFunction(() => OneNudge.game.state === 'result', null, { timeout: 40000 });
    await p.waitForTimeout(600); const r = await p.evaluate(() => OneNudge.game.lastResult);
    const fit = await p.evaluate(() => { const c = document.querySelector('#resultScreen .card').getBoundingClientRect(); return c.top >= 0 && c.bottom <= innerHeight; });
    console.log(dev, land ? 'landscape' : 'portrait', '| score', r.score, '| card fits', fit, '| errors', errs.length);
    await ctx.close();
  }
  await b.close();
})();
