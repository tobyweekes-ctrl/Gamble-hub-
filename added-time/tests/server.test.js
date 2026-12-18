/* Run: node tests/server.test.js   (needs: cd server && npm install)
   Phones on real WebSockets against the Node server (the same tables as the Cloudflare one, server/core.js):
   rooms by code, the list, quick play, a whole game, dropping out and coming back, reactions, names,
   kicking, computer players, rematches, today's game on the server, tables closing, and nothing secret on the wire. */
const { createServer } = require('../server/server.js');
const { findSecrets } = require('./people.js');
const N = require('../server/names.js');
const DATA = require('../data/categories.js');
const ANSWERS = {}; for (const c of DATA.CATEGORIES) ANSWERS[c.id] = new Set(c.answers.map(a => a.split('|')[0].trim()));

/* An answer of the round being played may reach a phone only once it's been given (or as the choices after an
   ambiguous guess, which name only what the player typed). The full list only comes after the round is over. */
function answerLeaks(m, cur) {
  const out = [], ev = m.ev || {};
  if (ev.reveal) {
    const r = ev.reveal;
    if (ev.type === 'round' ? !(m.state && m.state.round && r.n < m.state.round.n) : ev.type !== 'over') out.push('reveal too early: round ' + r.n);
  }
  const st = m.state, rd = st && st.round;
  if (!rd) return out;
  const names = ANSWERS[rd.cat.id] || new Set();
  const allowed = new Set(rd.said.concat(rd.bannedNames));
  if (ev.type === 'accept' && ev.name) allowed.add(ev.name);
  (ev.options || []).forEach(o => typeof o === 'string' && allowed.add(o));
  ((st.mine && st.mine.pending && st.mine.pending.options) || []).forEach(o => typeof o === 'string' && allowed.add(o));
  const walk = (v, path) => {
    if (path === '.ev.reveal') return;
    if (typeof v === 'string') { if (names.has(v) && !allowed.has(v)) out.push('answer "' + v + '" at ' + path); return; }
    if (v && typeof v === 'object') for (const k of Object.keys(v)) walk(v[k], path + '.' + k);
  };
  walk(m, '');
  return out;
}

let fails = 0, passes = 0;
const ok = (c, msg) => { if (c) passes++; else { fails++; console.log('FAIL', msg); } };
const wait = ms => new Promise(r => setTimeout(r, ms));
// BASE=http://127.0.0.1:8787 runs the same checks against the Cloudflare build (wrangler dev --var FAST:12)
const EXT = process.env.BASE || '';
async function gone(srv, code, ms) {
  for (let k = 0; k < (ms || 20000) / 250; k++) {
    if (srv) { if (!srv.tables.has(code)) return true; }
    else { const p = new Phone('probe'); await p.connect(code); p.send({ t: 'ping' }); await p.until(() => p.inbox.length, 800); p.close(); if (p.got(m => m.t === 'error' && m.why === 'nocode')) return true; }   // a live table ignores 'ping'; a closed one knows nothing
    await wait(250);
  }
  return false;
}

let BASE = '';
async function api(p, b) {
  const r = await fetch(BASE + p, b === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
  return r.json();
}

class Phone {
  constructor(name) { this.name = name; this.inbox = []; this.state = null; this.leaks = []; this.seat = null; this.id = 0; this.quiet = false; this.reveals = []; this.bySeat = {}; }
  connect(code) {
    this.code = code;
    return new Promise(res => {
      this.ws = new WebSocket(BASE.replace('http', 'ws') + '/ws/' + code);
      this.ws.onopen = () => res(true);
      this.ws.onerror = () => res(false);
      this.ws.onmessage = e => {
        const raw = String(e.data), m = JSON.parse(raw); this.inbox.push(m);
        if (/"(answers|decoys|aliases|entries|timeLeft|seed|known|plan)"/.test(raw)) this.leaks.push(raw.slice(0, 80));
        if (m.t === 'joined') { this.seat = m.seat; this.seats = m.seats || [m.seat]; this.code = m.code; this.token = m.token; }
        if (m.t === 'msg') {
          this.leaks.push(...findSecrets(m.m, m.m.kind), ...answerLeaks(m.m));
          if (m.m.ev && m.m.ev.reveal) this.reveals.push(m.m.ev.reveal);
          const mine = m.seat == null ? this.seat : m.seat;          // a pass-the-phone table: one phone, several seats
          if (m.seat != null) this.bySeat[m.seat] = (this.bySeat[m.seat] || 0) + 1;
          if (m.m.state && mine === this.seat) this.state = m.m.state;
          const ev = m.m.ev, who = m.seat != null ? { seat: mine } : {};
          // play like someone who never knows: a wrong guess on their own ball, and vote no on every VAR
          if (ev && ev.type === 'turn' && ev.seat === mine && !this.quiet) setTimeout(() => this.send(Object.assign({ t: 'act', id: ++this.id, action: 'submit', args: ['no idea at all'] }, who)), 20);
          if (ev && ev.type === 'varStart' && ev.voters.includes(mine)) this.send(Object.assign({ t: 'act', id: ++this.id, action: 'varVote', args: [false] }, who));
        }
      };
    });
  }
  send(m) { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(m)); }
  got(fn) { return this.inbox.some(fn); }
  last(t) { return this.inbox.filter(m => m.t === t).pop(); }
  async until(fn, ms) { const t0 = Date.now(); while (Date.now() - t0 < (ms || 5000)) { if (fn()) return true; await wait(20); } return false; }
  close() { if (this.ws) this.ws.close(); }
}
async function seat(name, code) { const p = new Phone(name); await p.connect(code); p.send({ t: 'join', name }); await p.until(() => p.token); return p; }

(async () => {
  // names
  ok(['Fuck', 'sh1t', 'C u n t', 'n1gger', 'rapist'].every(N.rude), 'offensive names are caught');
  ok(!['Scunthorpe', 'Dickie Bird', 'Nigel', 'Therapist', 'Pakistan'].some(N.rude), 'ordinary names get through');
  ok(['f\u0443ck', 'fvck', '\uff26\uff35\uff23\uff2b', 'f\u200bu\u200bc\u200bk', 'N i g g e r', 'Sh!thead', 'h1tl3r', 'k.k.k'].every(N.rude), 'look-alike letters, wide letters, hidden characters and spacing are caught');
  ok(N.clean('A\u202eB\u200bC\u0000D<script>') === 'ABCDscript', 'names lose control, direction and invisible characters, and markup');
  ok(N.clean('x'.repeat(50)).length === 16, 'names are 16 characters at most');
  const DATA_ALL = DATA.CATEGORIES.flatMap(c => c.answers.flatMap(a => a.split('|').filter(x => !x.startsWith('!'))));
  ok(!DATA_ALL.some(N.rudeText), 'no real answer is mistaken for an offensive one');

  let faults = 0;
  const srv = EXT ? null : createServer({ speed: 12, onFault: () => faults++ });
  if (srv) { await new Promise(r => srv.listen(0, r)); BASE = 'http://localhost:' + srv.server.address().port; } else BASE = EXT;

  ok((await fetch(BASE + '/')).status === 200, 'the page is served');
  ok((await fetch(BASE + '/server/core.js')).status === 404, 'the server code is not served');
  ok((await fetch(BASE + '/../README.md')).status === 404, 'no climbing out of the folder');
  for (const f of ['/data/categories.js', '/data/categories2.js', '/data/categories10.js', '/js/logic/engine.js', '/js/logic/matcher.js', '/js/logic/ai.js', '/js/logic/room.js'])
    ok((await fetch(BASE + f)).status === 404, 'not served (answers and checking stay on the server): ' + f);
  for (const f of ['/data/public.js', '/data/characters.js', '/js/logic/schedule.js', '/js/logic/minigames.js', '/js/view/ui.js'])
    ok((await fetch(BASE + f)).status === 200, 'the page has what it needs: ' + f);

  /* ---- a room by code ---- */
  const { code } = await api('/api/create', { max: 4, open: false });
  ok(/^[A-Z]{4}$/.test(code), 'a room gets a code');
  ok(!(await api('/api/rooms')).rooms.some(r => r.code === code), 'a private room is not listed');
  const a = await seat('Amy', code), b = await seat('Ben', code.toLowerCase());
  const c = new Phone('x'); await c.connect(code); c.send({ t: 'join', name: 'Sh1tface' });
  ok(await c.until(() => c.got(m => m.t === 'error' && m.why === 'name')), 'an offensive name is turned away');
  c.send({ t: 'join', name: '  Cal<b>\u202e ' });
  ok(await c.until(() => c.token), 'then a decent one gets in');
  ok(await a.until(() => (a.last('lobby') || {}).players && a.last('lobby').players.length === 3), 'three at the table');
  ok(a.last('lobby').players[2] === 'Calb', 'odd characters taken out of names: ' + a.last('lobby').players[2]);
  const dup = await seat('amy', code);
  ok(await a.until(() => a.last('lobby').players.length === 4 && a.last('lobby').players[3] !== 'amy'), 'names kept apart: ' + a.last('lobby').players.join(', '));
  // host controls
  b.send({ t: 'kick', seat: 3 });
  b.send({ t: 'start' });
  ok(await b.until(() => b.got(m => m.t === 'error' && m.why === 'nothost')), 'only the host can kick off');
  ok(a.last('lobby').players.length === 4, 'only the host can kick');
  a.send({ t: 'kick', seat: 3 });
  ok(await dup.until(() => dup.got(m => m.t === 'kicked')), 'the host can kick someone out');
  ok(await a.until(() => a.last('lobby').players.length === 3), 'and their seat goes');
  const back = new Phone('amy'); await back.connect(code); back.send({ t: 'join', name: 'Amy again' });
  ok(await back.until(() => back.got(m => m.t === 'error' && m.why === 'kicked')), 'a kicked phone can\u2019t walk straight back in');
  ok(a.last('lobby').canBots === true, 'a private room offers computer players');
  a.send({ t: 'bots', on: true });
  ok(await b.until(() => b.last('lobby').bots === true), 'the host turns them on, everyone sees');
  a.send({ t: 'sports', sports: ['football', 'nba'] });
  ok(await b.until(() => (b.last('lobby').sports || []).length === 2), 'the host picks the sports');
  a.send({ t: 'start' });
  ok(await a.until(() => a.state && a.state.round), 'the game starts on every phone');
  ok(a.state.seats.length === 4 && a.state.seats[3].kind === 'bot', 'the empty seat is filled by a computer player');
  ok(['football', 'nba'].includes(a.state.round.cat.sport), 'the picked sports are played');
  const late = new Phone('Dee'); await late.connect(code); late.send({ t: 'join', name: 'Dee' });
  ok(await late.until(() => late.got(m => m.t === 'error' && m.why === 'started')), 'no joining once it has started');

  a.send({ t: 'act', id: 9, action: 'setStatus', args: ['away'] });
  await wait(100);
  ok(a.state.seats[a.seat].status !== 'away', 'a phone cannot mark itself (or anyone) away');

  // reactions
  b.send({ t: 'react', k: 0 }); b.send({ t: 'react', k: 1 }); b.send({ t: 'react', k: 99 });
  ok(await a.until(() => a.got(m => m.t === 'react' && m.seat === b.seat && m.k === 0)), 'a reaction reaches everyone');
  await wait(150);
  ok(a.inbox.filter(m => m.t === 'react').length === 1, 'reactions are rationed, and made-up ones dropped');

  // Ben drops out and comes back
  const tok = b.token;
  b.quiet = true; b.close();
  ok(await a.until(() => a.state.seats[b.seat].status === 'away'), 'a dropped phone is marked away (the Sub covers)');
  const b2 = new Phone('Ben'); await b2.connect(code);
  b2.send({ t: 'rejoin', token: tok });
  ok(await b2.until(() => b2.state && b2.seat === b.seat), 'back in the same seat with a full picture');
  ok(await a.until(() => a.state.seats[b.seat].status === 'here'), 'and marked here again');
  const wrong = new Phone('X'); await wrong.connect(code);
  wrong.send({ t: 'rejoin', token: 'not-a-token' });
  ok(await wrong.until(() => wrong.got(m => m.t === 'error')), 'a made-up token gets nothing');

  ok(await a.until(() => a.state.phase === 'over', 120000), 'the game reaches the end');
  ok(await a.until(() => [a, b2, c].every(p => p.state.result), 3000), 'every phone gets the result');
  ok([a, b, b2, c].every(p => !p.leaks.length), 'nothing secret reached a phone: ' + [a, b, b2, c].flatMap(p => p.leaks).slice(0, 3).join(', '));

  // rematch
  c.send({ t: 'rematch' });
  ok(await c.until(() => c.last('lobby') && c.last('lobby').rematch && c.last('lobby').players.length === 1), 'a rematch opens the same table again');
  ok(await a.until(() => a.got(m => m.t === 'rematch' && m.names.includes('Calb'))), 'the others see who wants another');
  a.send({ t: 'rematch' });
  ok(await a.until(() => a.last('lobby') && a.last('lobby').players.length === 2), 'and can join it');
  c.send({ t: 'start' });
  ok(await b2.until(() => b2.got(m => m.t === 'closed' && m.why === 'rematch')), 'whoever didn\u2019t join is let go when it starts');
  ok(await a.until(() => a.state && a.state.phase !== 'over' && a.state.round && a.state.round.n === 1), 'the rematch is under way');

  // everyone drops: the clock stops, and the table goes if nobody comes back
  const h = srv && srv.tables.get(code);
  a.quiet = c.quiet = true; a.close(); c.close();
  await wait(300);
  if (h) ok(h.timer === null, 'nobody connected: the clock stops');
  ok(await gone(srv, code), 'then the empty table is closed');

  /* ---- the open list and quick play ---- */
  const { code: oc } = await api('/api/create', { max: 2, open: true });
  ok(!(await api('/api/rooms')).rooms.some(r => r.code === oc), 'an empty room is not listed');
  const h1 = await seat('Hal', oc);
  ok((await api('/api/rooms')).rooms.some(r => r.code === oc && r.n === 1 && r.max === 2 && !r.playing), 'it shows in the list once someone is in');
  const j1 = await seat('Jo', oc);
  const k1 = new Phone('Kit'); await k1.connect(oc); k1.send({ t: 'join', name: 'Kit' });
  ok(await k1.until(() => k1.got(m => m.t === 'error' && m.why === 'tablefull')), 'a room for two takes two');
  ok(h1.last('lobby').canBots === false, 'an open room has no computer players');
  h1.send({ t: 'bots', on: true });
  await wait(100);
  ok(h1.last('lobby').bots === false, 'and they can\u2019t be turned on');
  const q = [];
  for (const nm of ['Q1', 'Q2', 'Q3']) { const r = await api('/api/quick', { size: '3-5' }); const p = new Phone(nm); p.quiet = true; await p.connect(r.code); p.send({ t: 'join', name: nm }); await p.until(() => p.token); q.push(p); }
  ok(q[0].code === q[1].code && q[1].code === q[2].code, 'quick play fills one table');
  ok(await q[0].until(() => q[0].last('lobby') && q[0].last('lobby').startsIn != null), 'and counts down once two are in');
  ok(await q[0].until(() => q[0].state && q[0].state.round, 10000), 'then starts on its own');
  ok(q[0].state.seats.every(s => s.kind === 'human'), 'only real people at a quick-play table');
  const r4 = await api('/api/quick', { size: '3-5' });
  ok(r4.code && r4.code !== q[0].code, 'a started table takes no one: a new one opens');
  // a seat held for a refresh in the lobby, then given up
  const { code: lc } = await api('/api/create', { max: 4, open: true });
  const l1 = await seat('Lou', lc), l2 = await seat('Max', lc);
  l2.close();
  await wait(300);
  ok(l1.last('lobby').players.length === 2 && l1.last('lobby').away[1], 'a dropped seat in the lobby is held for a moment');
  ok(await l1.until(() => l1.last('lobby').players.length === 1, 6000), 'then given up');
  l1.close();
  ok(await gone(srv, lc, 5000), 'an empty lobby is closed');
  ok(!(await api('/api/rooms')).rooms.some(r => r.code === lc), 'and leaves the list');
  const unused = (await api('/api/create', { max: 4, open: true })).code;
  ok(await gone(srv, unused), 'a code nobody uses is closed');

  /* ---- today's game, on the server ---- */
  const d = await api('/api/daily', {});
  ok(/^d[0-9a-f]{24}$/.test(d.code), 'today\u2019s game gets its own private table');
  const me = new Phone('You'); await me.connect(d.code);
  me.send({ t: 'daily', day: 18 });
  ok(await me.until(() => me.state && me.state.round), 'today\u2019s game starts');
  ok(me.state.mode === 'daily' && me.state.seats.length === 6 && me.state.seats.slice(1).every(s => s.kind === 'bot'), 'you and five computer players');
  const intruder = new Phone('X'); await intruder.connect(d.code); intruder.send({ t: 'join', name: 'X' }); intruder.send({ t: 'daily', day: 18 });
  ok(await intruder.until(() => intruder.inbox.filter(m => m.t === 'error').length === 2), 'nobody else can sit at your daily table');
  const dt = srv && srv.tables.get(d.code), dtok = me.token, passesAt = JSON.stringify(me.state.seats.map(x => x.passes));
  me.quiet = true; me.close();
  await wait(200);
  if (dt) ok(dt.timer === null && srv.tables.has(d.code), 'leave today\u2019s game and it waits for you, clock stopped');
  const stepAt = dt && dt.core.room.step;
  await wait(EXT ? 3000 : 300);
  if (dt) ok(dt.core.room.step === stepAt, 'no time passes while you are away');
  const me2 = new Phone('You'); await me2.connect(d.code); me2.send({ t: 'rejoin', token: dtok });
  ok(await me2.until(() => me2.state && me2.state.mode === 'daily'), 'and carries on where you left off');
  ok(JSON.stringify(me2.state.seats.map(x => x.passes)) === passesAt, 'with nothing played while you were gone');
  ok(await me2.until(() => me2.state.phase === 'over', 120000), 'today\u2019s game reaches the end');
  ok(me2.state.result && me2.state.result.mode === 'daily', 'with a result to keep');
  ok(![me, me2].some(p => p.leaks.length), 'nothing secret reached the phone in today\u2019s game');

  ok(me2.reveals.length > 0 || me.reveals.length > 0, 'each finished round\u2019s list arrives afterwards');

  /* ---- pass-the-phone and practice, on the server ---- */
  const lo = await api('/api/local', {});
  ok(/^d[0-9a-f]{24}$/.test(lo.code), 'a pass-the-phone game gets its own private table');
  const ph = new Phone('phone'); await ph.connect(lo.code);
  ph.send({ t: 'local', cfg: { seats: [{ kind: 'human', name: 'Ann' }, { kind: 'bot', chId: 'reg' }, { kind: 'human', name: 'Bo<b>' }, { kind: 'bot', chId: 'dilys' }], sports: ['football', 'nba'] } });
  ok(await ph.until(() => ph.state && ph.state.round), 'it starts');
  ok(JSON.stringify(ph.seats) === '[0,2]' && ph.bySeat[0] > 0 && ph.bySeat[2] > 0, 'one phone gets the messages for both people, each marked with its seat');
  ok(ph.state.seats.map(x => x.name).join() === 'Ann,Reg,Bob,Dilys' && ph.state.mode === 'party', 'names cleaned, computer players seated');
  ok(['football', 'nba'].includes(ph.state.round.cat.sport), 'the picked sports are played');
  ph.send({ t: 'act', id: 99, seat: 1, action: 'submit', args: ['Reg answers'] });
  ok(await ph.until(() => ph.got(m => m.t === 'error' && m.why === 'noseat')), 'a phone can\u2019t play a computer player\u2019s seat');
  ph.send({ t: 'local', cfg: { seats: [{ kind: 'human', name: 'Again' }, { kind: 'bot', chId: 'reg' }] } });
  ok(await ph.until(() => ph.inbox.filter(m => m.t === 'error').length >= 2), 'and can\u2019t set the table up twice');
  const lt = srv && srv.tables.get(lo.code), ltok = ph.token;
  ph.quiet = true; ph.close(); await wait(200);
  if (lt) ok(lt.timer === null, 'close the page and the clock stops');
  const ph2 = new Phone('phone'); await ph2.connect(lo.code); ph2.send({ t: 'rejoin', token: ltok });
  ok(await ph2.until(() => ph2.state && ph2.bySeat[0] && ph2.bySeat[2]), 'come back and both people get their seats back');
  ok(await ph2.until(() => ph2.state.phase === 'over', 120000), 'the game reaches the end');
  ok(ph2.reveals.length > 0, 'with each finished round\u2019s list after it');
  ok(![ph, ph2].some(p => p.leaks.length), 'no answer reached the phone before its round was over: ' + [ph, ph2].flatMap(p => p.leaks).slice(0, 3).join(', '));
  const bad = [
    [{ seats: [{ kind: 'human', name: 'Sh1tface' }, { kind: 'human', name: 'Al' }] }, 'name'],
    [{ seats: Array.from({ length: 11 }, (x, i) => ({ kind: 'human', name: 'P' + i })) }, 'seats'],
    [{ seats: [{ kind: 'bot', chId: 'reg' }, { kind: 'bot', chId: 'dilys' }] }, 'seats'],
    [{ seats: [{ kind: 'human', name: 'Al' }, { kind: 'bot', chId: 'nobody' }] }, 'seats'],
    [{ seats: [{ kind: 'human', name: 'Al' }, { kind: 'human', name: 'al' }] }, 'samename']
  ];
  for (const [cfg, why] of bad) {
    const t = await api('/api/local', {}); const pb = new Phone('bad'); await pb.connect(t.code); pb.send({ t: 'local', cfg });
    ok(await pb.until(() => pb.got(m => m.t === 'error' && m.why === why)), 'a table that doesn\u2019t add up is turned away: ' + why);
    pb.close();
  }
  for (const p of [a, b2, c, me, me2]) ok(!p.leaks.length, 'no answer reached ' + p.name + ' early: ' + p.leaks.slice(0, 2).join(', '));

  /* ---- someone trying to break it ---- */
  const fz = await api('/api/create', { max: 10, open: false });
  const fh = await seat('Host', fz.code), fg = await seat('Guest', fz.code);
  const junk = [null, 0, -1, 1e308, NaN, 'x'.repeat(1000), [], [[[]]], {}, { __proto__: { admin: true } }, { constructor: 'x' }, true, '__proto__', 'constructor', 99, 2.5];
  const types = ['join', 'daily', 'local', 'rejoin', 'leave', 'start', 'sports', 'bots', 'kick', 'act', 'react', 'rematch', 'ping', '__proto__', 'toString', 'hasOwnProperty'];
  const fuzz = (p, seatSafe) => {
    for (const t of types) for (const v of junk) {
      if ((t === 'leave' || t === 'kick') && !seatSafe) continue;
      p.send({ t, name: v, token: v, seat: v, sports: v, on: v, k: v, id: v, action: v, args: v, cfg: v, day: v, look: v });
      p.send({ t: 'act', action: typeof v === 'string' ? v : 'submit', args: [v, v], seat: v });
      p.send({ t: 'act', action: ['chanceSwipe', 'chooseNutmeg', 'chooseAmbiguous', 'varVote', 'usePower', 'choosePick', 'useDummy', 'useVar'][(junk.indexOf(v)) % 8], args: [v] });
    }
  };
  fh.quiet = true; fg.quiet = true;                  // they hold the ball and wait, so the game runs on
  fh.send({ t: 'bots', on: true });
  const bad1 = new Phone('junk'); await bad1.connect(fz.code);
  fuzz(bad1, true); await wait(400);
  ok(faults === 0, 'junk of every kind in the lobby faults nothing (' + faults + ' faults)');
  fh.send({ t: 'sports', sports: ['football'] }); fh.send({ t: 'start' });
  ok(await fg.until(() => fg.state && fg.state.round, 10000), 'the room still starts');
  fuzz(fg, false); fuzz(bad1, false); await wait(800);
  ok(faults === 0, 'junk of every kind mid-game faults nothing (' + faults + ' faults)');
  const stepNow = () => fg.state && fg.state.seats.map(x => x.passes).join() + fg.inbox.length;
  const before = stepNow(); await wait(1500);
  ok(stepNow() !== before, 'and the game carries on');
  // a flood: hundreds of messages from one phone in a moment
  for (let k = 0; k < 600; k++) fg.send({ t: 'act', id: k, action: 'submit', args: ['flood ' + k] });
  for (let k = 0; k < 200; k++) fg.send({ t: 'react', k: k % 8 });
  await wait(1200);
  const acks = fg.inbox.filter(m => m.t === 'ack' && typeof m.id === 'number' && m.id < 600).length;
  ok(acks <= 50, 'a flood is mostly dropped (' + acks + ' of 600 answered)');
  ok(fh.inbox.filter(m => m.t === 'react' && m.seat === fg.seat).length <= 2, 'reactions stay rationed in a flood');
  const fresh = fh.inbox.length; await wait(1200);
  ok(fh.inbox.length > fresh, 'everyone else\u2019s game keeps going through it');
  // a message far too big
  const big = new Phone('big'); await big.connect(fz.code); big.send({ t: 'join', name: 'y'.repeat(100000) });
  await wait(500);
  ok(!big.token && big.ws.readyState !== 1, 'an oversized message closes that connection, nothing else');
  // an offensive typed answer: the rest of the table never sees it
  const oz = await api('/api/create', { max: 6, open: false });
  const oh = await seat('Olly', oz.code), og = await seat('Gina', oz.code);
  oh.quiet = true; og.quiet = true;
  oh.send({ t: 'bots', on: true }); await oh.until(() => oh.last('lobby').bots); oh.send({ t: 'start' });
  const turnOf = p => p.state && p.state.phase === 'live' && p.state.holder === p.seat;
  await oh.until(() => turnOf(oh) || turnOf(og), 30000);
  const typer = turnOf(oh) ? oh : og, watcher = typer === oh ? og : oh;
  typer.send({ t: 'act', id: 5000, action: 'submit', args: ['fucking n1gg3r'] });
  await wait(600);
  const rej = p => p.inbox.filter(m => m.t === 'msg' && m.m.ev && m.m.ev.type === 'reject' && m.m.ev.seat === typer.seat).map(m => m.m.ev.text);
  ok(rej(watcher).includes('(not shown)') && !rej(watcher).some(t => /fuck|n1gg/.test(t)), 'an offensive answer is hidden from the rest of the table: ' + rej(watcher).slice(-2).join(' / '));
  ok(rej(typer).some(t => /fuck/.test(t)), 'only whoever typed it sees it');
  ok(faults === 0, 'no faults through all of that');
  // a full room
  const full = await api('/api/create', { max: 2, open: false });
  const f1 = await seat('One', full.code), f2 = await seat('Two', full.code); const f3 = new Phone('Three'); await f3.connect(full.code); f3.send({ t: 'join', name: 'Three' });
  ok(await f3.until(() => f3.got(m => m.t === 'error' && m.why === 'tablefull')), 'a full room turns the next one away');

  [b, b2, h1, j1, k1, ...q, late, wrong, back, intruder, me2, ph2, fh, fg, bad1, big, f1, f2, f3, oh, og].forEach(p => p.close());
  if (srv) srv.close();
  console.log(`\n${passes} passed, ${fails} failed`);
  process.exit(fails ? 1 : 0);
})();
