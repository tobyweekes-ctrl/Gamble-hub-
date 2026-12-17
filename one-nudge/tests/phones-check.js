// Both scenes at phone sizes: aim with markers, mid-chain frames, go card.
const { chromium, devices } = require('playwright');
const base = 'file:///home/user/Gamble-hub-/one-nudge/index.html';
const runs = { wedding: ['bottle', 45, 0.8, '2026-12-16'], supermarket: ['cheese2', 293, 0.92, '2026-12-17'], evening: ['pan2', 320, 0.6, '2026-12-18'] };
(async () => {
  const b = await chromium.launch();
  for (const [dname, land] of [['iPhone SE', false], ['iPhone 13', true], ['Pixel 7', true]]) {
    const d = { ...devices[dname] }; if (land) d.viewport = { width: d.viewport.height, height: d.viewport.width };
    for (const [scene, [id, a, pw, date]] of Object.entries(runs)) {
      const ctx = await b.newContext(d); const p = await ctx.newPage(); const errs = [];
      p.on('pageerror', (e) => errs.push(e.message));
      await p.goto(`${base}?fresh&date=${date}`); await p.waitForTimeout(400);
      const tag = `${dname.replace(/ /g, '')}${land ? 'L' : 'P'}-${scene}`;
      await p.screenshot({ path: require('path').join(require('os').tmpdir(), `${tag}-0title.png`) });
      if (await p.$('.answer-card')) await p.click('[data-act=skip-answer]');
      await p.click('[data-act=scout]'); await p.waitForTimeout(200);
      await p.evaluate(() => (OneNudge.game.speed = 8));
      await p.evaluate(([id]) => OneNudge.nudge(id, 0, 0.3), [id]);
      await p.waitForFunction(() => OneNudge.game.state === 'result', null, { timeout: 60000 });
      await p.waitForTimeout(400); await p.screenshot({ path: require('path').join(require('os').tmpdir(), `${tag}-1card.png`) });
      await p.click('#gNext'); await p.waitForTimeout(300);
      const s0 = await p.evaluate(([id]) => { const o = OneNudge.game.sim.byId[id].body.position; return OneNudge.toScreen(o.x, o.y); }, [id]);
      await p.mouse.click(s0.x, s0.y); await p.waitForTimeout(300);
      await p.screenshot({ path: require('path').join(require('os').tmpdir(), `${tag}-2aim.png`) });
      await p.evaluate(() => (OneNudge.game.speed = 1));
      await p.evaluate(([id, a, pw]) => OneNudge.nudge(id, a, pw), [id, a, pw]);
      for (const t of [1500, 2500, 3500, 5000]) { await p.waitForTimeout(t === 1500 ? 1500 : 1000 + (t === 5000 ? 500 : 0)); await p.screenshot({ path: require('path').join(require('os').tmpdir(), `${tag}-3run${t}.png`) }); }
      await p.waitForFunction(() => OneNudge.game.state === 'result', null, { timeout: 60000 }); await p.waitForTimeout(500);
      await p.screenshot({ path: require('path').join(require('os').tmpdir(), `${tag}-4card.png`) });
      console.log(tag, await p.textContent('#gTotal'), await p.textContent('#gNote'), errs);
      await ctx.close();
    }
  }
  await b.close();
})();
