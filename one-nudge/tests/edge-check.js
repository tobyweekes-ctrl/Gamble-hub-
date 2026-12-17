// Storage blocked, a day with no new scene, the real midnight check, and Node vs browser.
const { chromium, devices } = require('playwright');
const base = 'file:///home/user/Gamble-hub-/one-nudge/index.html';
(async () => {
  const b = await chromium.launch();
  const d = { ...devices['iPhone SE'] };
  // 1. storage blocked: localStorage throws on every call
  let ctx = await b.newContext(d);
  await ctx.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } }); });
  let p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(base + '?date=2026-12-16'); await p.waitForTimeout(400);
  await p.click('[data-act=go]'); await p.evaluate(() => { OneNudge.game.speed = 8; OneNudge.nudge('bottle', 45, 0.8); });
  await p.waitForFunction(() => OneNudge.game.state === 'result', null, { timeout: 60000 });
  console.log('blocked storage:', await p.textContent('#gTotal'), await p.textContent('#gPct'), 'errors', errs);
  await p.screenshot({ path: require('path').join(require('os').tmpdir(), 'blocked.png') }); await ctx.close();
  // 2. no new scene (day 4)
  ctx = await b.newContext(d); p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(base + '?fresh&date=2026-12-19'); await p.waitForTimeout(400);
  console.log('day 4 title:', (await p.textContent('#titleBody')).replace(/\s+/g, ' '));
  await p.screenshot({ path: require('path').join(require('os').tmpdir(), 'noscene.png') });
  await p.click('[data-scene=supermarket][data-act=practice-scene]'); await p.waitForTimeout(300);
  console.log('past practice:', (await p.textContent('#pAnswer')).replace(/\s+/g, ' '));
  await p.screenshot({ path: require('path').join(require('os').tmpdir(), 'noscene-practice.png') });
  await ctx.close();
  // 3. real clock: 23:59:50 UK on day 1 -> wait for the 15s check to roll over
  ctx = await b.newContext({ ...d, timezoneId: 'Europe/London' });
  await ctx.addInitScript(() => { const real = Date.now; const start = Date.parse('2026-12-16T23:59:50Z'); const t0 = real(); Date.now = () => start + (real() - t0); });
  p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(base + '?fresh'); await p.waitForTimeout(400);
  console.log('before midnight:', await p.evaluate(() => [OneNudge.todayStr(), OneNudge.game.day.scene]));
  await p.waitForTimeout(16500);
  console.log('after midnight:', await p.evaluate(() => [OneNudge.todayStr(), OneNudge.game.day.scene]), await p.textContent('#notice'));
  // 4. same nudges in the page and in Node
  const pairs = [['supermarket', 'trolley', 0, 1], ['supermarket', 'signA', 170, 0.5], ['wedding', 'uncle', 312, 0.95], ['supermarket', 'tins4_0', 300, 0.9]];
  const web = await p.evaluate((pairs) => pairs.map(([s, id, a, pw]) => OneNudge.simulateNudge(OneNudge.SCENES[s], id, a, pw).score), pairs);
  const { SCENES, simulateNudge } = require('/home/user/Gamble-hub-/one-nudge/tests/load');
  console.log('browser', web, 'node', pairs.map(([s, id, a, pw]) => simulateNudge(SCENES[s], id, a, pw).score));
  console.log('errors', errs);
  await b.close();
})();
