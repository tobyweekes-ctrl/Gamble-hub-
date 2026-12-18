/* Real browsers at one online table. Run against a server that is already up:
     node tests/browsers.js <base url> <players> [--slow k] [--drop k]
   e.g. cd cloud && npx wrangler dev --var FAST:2   then   node tests/browsers.js http://127.0.0.1:8787 6 --slow 2 --drop 2
   - player 0 hosts a code-only room; everyone else comes in on the invite link (?join=CODE)
     (with 2 players they use Quick play 1 v 1 instead)
   - every phone answers on its own ball (wrong on purpose, so the game ends) and sends a reaction
   - --slow k: the first k joiners are on a slow, laggy connection (400 ms each way, ~40 KB/s)
   - --drop k: k players lose the page mid-game (one closes the tab and comes back, the others go offline for a while)
   Checks: everyone sees the same table, dropped players get their seat back, the game ends on every phone with the same winner,
   two of them rematch, nothing secret crosses the wire, and no page throws an error. */
const { chromium } = require('playwright');

const [base, nArg] = process.argv.slice(2);
const N = +nArg || 2;
const flag = k => { const i = process.argv.indexOf(k); return i > 0 ? +process.argv[i + 1] : 0; };
const SLOW = flag('--slow'), DROP = flag('--drop');
const SECRET = /"(answers|decoys|aliases|entries|timeLeft|seed|known|plan|knowledge|source)"/;
let fails = 0, passes = 0;
const ok = (c, msg) => { if (c) passes++; else { fails++; console.log('FAIL', msg); } };
const wait = ms => new Promise(r => setTimeout(r, ms));

async function phone(br, i) {
  const ctx = await br.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 1, hasTouch: true, ignoreHTTPSErrors: /^https:/.test(base) });
  const pg = await ctx.newPage();
  const p = { i, ctx, pg, errors: [], leaks: 0, frames: 0, name: 'P' + (i + 1) };
  p.watch = page => {
    page.on('pageerror', e => p.errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error' && !/WebSocket|ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(m.text())) p.errors.push(m.text()); });
    page.on('websocket', ws => ws.on('framereceived', f => {
      const t = String(f.payload); p.frames++;
      if (SECRET.test(t)) p.leaks++;
      if (t.startsWith('{"t":"react"')) p.reacts = (p.reacts || 0) + 1;
    }));
  };
  p.watch(pg);
  if (i > 0 && i <= SLOW) {
    const cdp = await ctx.newCDPSession(pg);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 400, downloadThroughput: 40 * 1024, uploadThroughput: 20 * 1024 });
    p.slow = true;
  }
  await pg.addInitScript(name => { try { localStorage.setItem('addedtime.onlineName', JSON.stringify(name)); } catch (e) { /* */ } }, p.name);
  return p;
}

/* In the page: answer (wrongly) on your own ball, wave at the others, shrug off VAR. */
async function autoplay(pg) {
  await pg.evaluate(() => {
    if (window.__auto) return; window.__auto = true;
    let reacted = false;
    setInterval(() => {
      const A = window.__AT, s = A && A.state; if (!s) return;
      const $ = id => document.getElementById(id);
      // on your ball: think for a second or two (like a person), then get it wrong
      if (s.phase === 'live' && s.holder === A.me && !$('form').hidden) {
        const inp = $('answer'), key = (s.round && s.round.n) + ':' + s.seats[A.me].passes + ':' + s.seats[A.me].cards;
        if (inp.dataset.key !== key) { inp.dataset.key = key; inp.dataset.at = Date.now() + 1000 + Math.random() * 1500; }
        else if (inp.dataset.sent !== key && Date.now() > +inp.dataset.at) { inp.value = 'Nobody at all'; inp.dataset.sent = key; $('form').requestSubmit(); }
      }
      if (!reacted && !$('reacts').hidden) { const b = $('reacts').querySelector('button'); if (b) { b.click(); reacted = true; } }
      const fair = [...document.querySelectorAll('#choices button')].find(b => /Fair enough|No/.test(b.textContent)); if (fair) fair.click();
    }, 250);
  });
}
const S = pg => pg.evaluate(() => { const s = window.__AT && window.__AT.state; return s ? { phase: s.phase, holder: s.holder, me: window.__AT.me, seats: s.seats.map(x => ({ n: x.name, st: x.status, out: x.out, cards: x.cards })), round: s.round && s.round.n, result: s.result } : null; });
async function until(fn, ms, every) { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await fn()) return true; } catch (e) { /* page busy */ } await wait(every || 300); } return false; }

(async () => {
  const px = /^https:/.test(base) && (process.env.HTTPS_PROXY || process.env.https_proxy);
  const br = await chromium.launch(px ? { proxy: { server: px } } : {});
  const t0 = Date.now();
  const ps = [];
  for (let i = 0; i < N; i++) ps.push(await phone(br, i));
  const host = ps[0];
  let code;
  if (N === 2) {
    for (const p of ps) {
      await p.pg.goto(base + '/', { waitUntil: 'load' });
      await p.pg.click('#onlineBtn');
      await p.pg.click('[data-size="2"]');
      await p.pg.click('#quickBtn');
      await p.pg.waitForFunction(() => !document.getElementById('lobbyScreen').hidden || (window.__AT.state && window.__AT.state.round), null, { timeout: 20000 });   // the second one fills it: straight in
    }
    code = await host.pg.textContent('#lobbyCode');
    ok(await until(async () => { const a = await S(ps[0].pg), b = await S(ps[1].pg); return a && b && a.seats.map(x => x.n).join() === b.seats.map(x => x.n).join(); }, 20000), 'quick play 1 v 1 puts both at one table');
  } else {
    await host.pg.goto(base + '/');
    await host.pg.click('#onlineBtn');
    for (let k = 6; k < N; k++) await host.pg.click('#hostPlus');
    for (let k = 6; k > N; k--) await host.pg.click('#hostMinus');
    await host.pg.click('[data-open="0"]');
    await host.pg.click('#hostBtn');
    await host.pg.waitForSelector('#lobbyScreen:not([hidden])');
    code = await host.pg.textContent('#lobbyCode');
    ok(/^[A-Z]{4}$/.test(code), 'room code ' + code);
    await Promise.all(ps.slice(1).map(async p => { await p.pg.goto(base + '/?join=' + code, { timeout: 60000 }); await p.pg.waitForSelector('#lobbyScreen:not([hidden])', { timeout: 60000 }); }));
    ok(await until(async () => (await host.pg.$$eval('#lobbyPlayers li:not(.seatFree)', l => l.length)) === N, 20000), 'all ' + N + ' in the lobby');
    for (const id of ['football', 'nba', 'nfl']) await host.pg.click('#lobbyPicker [data-only="' + id + '"]');
    const tilesOf = pg => pg.$$eval('#lobbyPicker .tile', l => l.filter(t => t.getAttribute('aria-pressed') === 'true').map(t => t.dataset.id).join());
    ok(await until(async () => (await tilesOf(ps[N - 1].pg)) === 'football,nba,nfl', 15000), 'the host\u2019s sports reach everyone');
    ok(await ps[N - 1].pg.$eval('#lobbyPicker', el => el.classList.contains('readonly')), 'only the host can change them');
    await host.pg.screenshot({ path: process.env.SHOTS ? process.env.SHOTS + '/lobby-' + N + '.png' : '/dev/null' }).catch(() => {});
    await host.pg.click('#startBtn');
  }
  ok(await until(async () => (await Promise.all(ps.map(p => S(p.pg)))).every(s => s && s.round), 60000), 'the game starts on every phone');
  console.log('started after', ((Date.now() - t0) / 1000).toFixed(0) + 's');
  const s0 = await S(host.pg);
  ok(s0.seats.length === N && s0.seats.every(x => x.st === 'here'), 'everyone at the table, nobody away');
  await Promise.all(ps.map(p => autoplay(p.pg)));
  if (process.env.SHOTS) { await wait(2500); await ps[N - 1].pg.screenshot({ path: process.env.SHOTS + '/game-' + N + '.png' }); }

  // dropouts
  const droppers = ps.slice(1).filter(p => !p.slow).slice(0, DROP).concat(DROP > 0 && ps.slice(1).every(p => p.slow) ? [ps[1]] : []);
  for (const [k, p] of droppers.entries()) {
    await wait(3000);
    const seat = (await S(p.pg)).me;
    if (k === 0) {                                  // closes the tab, opens the game again
      await p.pg.close();
      ok(await until(async () => (await S(host.pg)).seats[seat].st === 'away', 15000), p.name + ' closes the tab: the Sub takes the seat');
      const pg = await p.ctx.newPage(); p.watch(pg); p.pg = pg;
      await pg.goto(base + '/');
      ok(await until(async () => { const s = await S(pg); return s && s.me === seat; }, 30000), p.name + ' opens the game again: straight back to the same seat');
      await autoplay(pg);
    } else {                                        // signal gone for ten seconds
      await p.ctx.setOffline(true);
      await p.pg.evaluate(() => { const w = window.__AT; return w && w.state && w.state.me; }).catch(() => {});
      await wait(10000);
      await p.ctx.setOffline(false);
    }
    ok(await until(async () => (await S(host.pg)).seats[seat].st === 'here', 40000), p.name + ' is back (here again), mid-game');
    ok((await S(host.pg)).phase !== 'over', 'the game was still on when ' + p.name + ' came back');
  }

  // to the end
  const end = await until(async () => (await Promise.all(ps.map(p => S(p.pg)))).every(s => s && s.phase === 'over'), 15 * 60000, 1000);
  ok(end, 'the game ends on every phone');
  console.log('ended after', ((Date.now() - t0) / 1000).toFixed(0) + 's');
  const fin = await Promise.all(ps.map(p => S(p.pg)));
  const winners = new Set(fin.map(s => s && s.result && s.result.standings && s.result.standings[0].name));
  ok(winners.size === 1, 'every phone has the same winner: ' + [...winners].join(' / '));
  ok(await until(async () => (await Promise.all(ps.map(p => p.pg.isVisible('#endScreen')))).every(Boolean), 15000), 'every phone shows full time');
  const reacts = ps[N - 1].reacts || 0;
  console.log('reactions seen by the last phone:', reacts);
  ok(reacts > 0, 'reactions reach the other phones');
  if (process.env.SHOTS) await host.pg.screenshot({ path: process.env.SHOTS + '/end-' + N + '.png' });

  // rematch: two of them go again
  await ps[1].pg.click('#rematchBtn');
  ok(await until(() => ps[1].pg.isVisible('#lobbyScreen'), 15000), 'rematch opens a lobby');
  ok(await until(async () => /want/.test(await host.pg.textContent('#rematchLine')), 15000), 'the others see who wants another');
  await host.pg.click('#rematchBtn');
  ok(await until(async () => (await host.pg.$$eval('#lobbyPlayers li:not(.seatFree)', l => l.length)) === 2, 15000), 'and two are in for the rematch');

  const errs = ps.flatMap(p => p.errors.map(e => p.name + ': ' + e));
  ok(!errs.length, 'no page errors: ' + errs.slice(0, 3).join(' | '));
  ok(ps.every(p => !p.leaks), 'nothing secret crossed the wire (' + ps.reduce((a, p) => a + p.frames, 0) + ' messages checked)');
  await br.close();
  console.log(`\n${N} players${SLOW ? ', ' + SLOW + ' slow' : ''}${DROP ? ', ' + DROP + ' dropping out' : ''}: ${passes} passed, ${fails} failed, ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message); process.exit(1); });
