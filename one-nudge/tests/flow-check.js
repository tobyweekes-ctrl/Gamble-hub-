// Plays the whole daily flow: title, scout, 5 goes (closing the page mid-go),
// results, share, practice + hints, midnight change, next day's answer.
const { chromium, devices } = require('playwright');
const base = 'file:///home/user/Gamble-hub-/one-nudge/index.html';
const shot = (p, n) => p.screenshot({ path: require('path').join(require('os').tmpdir(), n + '.png') });
(async () => {
  const b = await chromium.launch();
  const dev = { ...devices['iPhone 13'] }; dev.viewport = { width: dev.viewport.height, height: dev.viewport.width };
  const ctx = await b.newContext(dev);
  let p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  const st = () => p.evaluate(() => ({ state: OneNudge.game.state, kind: OneNudge.game.kind, day: JSON.stringify(OneNudge.game.day && { s: OneNudge.game.day.scout && OneNudge.game.day.scout.score, g: OneNudge.game.day.goes.map((g) => g.score), pend: OneNudge.game.day.pending }) }));
  const waitResult = () => p.waitForFunction(() => OneNudge.game.state === 'result', null, { timeout: 60000 });
  const go = async (id, a, pw) => { await p.evaluate(([id, a, pw]) => { OneNudge.game.speed = 6; return OneNudge.nudge(id, a, pw); }, [id, a, pw]); await waitResult(); await p.waitForTimeout(300); };
  await p.goto(base + '?fresh&date=2026-12-16'); await p.waitForTimeout(500);
  await shot(p, 'a-title'); console.log('title', await st(), await p.textContent('#titleBody'));
  await p.click('[data-act=scout]'); await p.waitForTimeout(300);
  // tap the bottle for info, using a real touch-like click
  const s0 = await p.evaluate(() => { const o = OneNudge.game.sim.byId.bottle.body.position; return OneNudge.toScreen(o.x, o.y); });
  await p.mouse.click(s0.x, s0.y); await p.waitForTimeout(200); console.log('hint:', await p.textContent('#hint'));
  await shot(p, 'b-info');
  await go('uncle', 300, 0.6); await shot(p, 'c-scoutcard'); console.log('scout card', await p.textContent('#goScreen .card'));
  await p.click('#gNext'); await p.waitForTimeout(300);
  await go('chair', 0, 0.3); console.log('go1', await p.textContent('#gNote'));
  await p.click('#gNext'); await p.waitForTimeout(300);
  await shot(p, 'd-markers');
  await go('dog', 180, 0.5); await p.click('#gNext'); await p.waitForTimeout(300);
  // start go 3 and close mid-run
  await p.evaluate(() => { OneNudge.game.speed = 0.2; OneNudge.nudge('bottle', 45, 0.8); });
  await p.waitForTimeout(400); console.log('mid go3', await st());
  await p.close();
  p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(base + '?date=2026-12-16'); await p.waitForTimeout(600);
  console.log('reopened', await st(), await p.textContent('#notice'));
  await shot(p, 'e-reopen');
  await p.click('[data-act=go]'); await p.waitForTimeout(300);
  await go('candle1', 25, 0.8); await p.click('#gNext'); await p.waitForTimeout(300);
  await go('tower3_0', 275, 1); console.log('go5 next:', await p.textContent('#gNext'));
  await p.click('#gNext'); await p.waitForTimeout(800);
  await shot(p, 'f-final'); console.log('final', await p.textContent('#finalScreen .card'));
  console.log('share:\n' + await p.evaluate(() => OneNudge.shareText()));
  await p.click('#fPractice'); await p.waitForTimeout(400);
  await p.click('[data-hint="1"]'); await p.waitForTimeout(100); await p.click('[data-hint="1"]'); await p.waitForTimeout(200);
  await shot(p, 'g-practice'); console.log('practice', await p.textContent('#practiceScreen .card'));
  await p.click('[data-act=practise]'); await p.waitForTimeout(300); console.log('practice hint:', await p.textContent('#hint'));
  await go('uncle', 315, 1); console.log('practice card', await p.textContent('#goScreen .card'));
  console.log('ERRS so far', errs);
  console.log('share unchanged:\n' + await p.evaluate(() => OneNudge.shareText()));
  // midnight: move the clock forward a day
  await p.click('#gNext'); await p.waitForTimeout(300);
  await p.evaluate(() => { OneNudge.setClockShift(864e5); OneNudge.checkDay(); });
  await p.waitForTimeout(600); console.log('after midnight', await st(), await p.textContent('#titleBody'));
  await shot(p, 'h-nextday');
  await p.click('.answer-card [data-act=answer]'); await p.waitForTimeout(900); await shot(p, 'i-answer-aim');
  console.log('answer bar', await p.textContent('#answerBar'));
  await p.evaluate(() => (OneNudge.game.speed = 4));
  await waitResult(); await p.waitForTimeout(300); await shot(p, 'j-answer-done'); console.log('answer card', await p.textContent('#goScreen .card'));
  await p.click('#gNext'); await p.waitForTimeout(400); await shot(p, 'k-day2'); console.log('day2', await p.textContent('#titleBody'));
  console.log('errors', errs);
  await b.close();
})();
