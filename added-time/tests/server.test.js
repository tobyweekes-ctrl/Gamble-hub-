/* Run: node tests/server.test.js   (needs: cd server && npm install)
   Three phones on real WebSockets: make a table, join by code, start, play a whole game to the end,
   one phone drops out and comes back mid-game, and nothing secret ever reaches a phone. */
const { createServer } = require('../server/server.js');
const { findSecrets } = require('./people.js');

let fails = 0, passes = 0;
const ok = (c, msg) => { if (c) passes++; else { fails++; console.log('FAIL', msg); } };
const wait = ms => new Promise(r => setTimeout(r, ms));

class Phone {
  constructor(url, name) {
    this.name = name; this.inbox = []; this.state = null; this.leaks = []; this.seat = null; this.id = 0;
    this.open = new Promise(res => { this.connect(url, res); });
  }
  connect(url, onOpen) {
    this.ws = new WebSocket(url);
    this.ws.onopen = () => onOpen && onOpen();
    this.ws.onmessage = e => {
      const m = JSON.parse(e.data); this.inbox.push(m);
      if (m.t === 'joined') { this.seat = m.seat; this.code = m.code; this.token = m.token; }
      if (m.t === 'msg') {
        this.leaks.push(...findSecrets(m.m, m.m.kind));
        if (m.m.state) this.state = m.m.state;
        const ev = m.m.ev;
        // play like someone who never knows: a wrong guess on their own ball, and vote no on every VAR
        if (ev && ev.type === 'turn' && ev.seat === this.seat && !this.quiet) setTimeout(() => this.send({ t: 'act', id: ++this.id, action: 'submit', args: ['no idea at all'] }), 20);
        if (ev && ev.type === 'varStart' && ev.voters.includes(this.seat)) this.send({ t: 'act', id: ++this.id, action: 'varVote', args: [false] });
      }
    };
  }
  send(m) { if (this.ws.readyState === 1) this.ws.send(JSON.stringify(m)); }
  async until(fn, ms) { const t0 = Date.now(); while (Date.now() - t0 < (ms || 5000)) { if (fn()) return true; await wait(20); } return false; }
}

(async () => {
  const srv = createServer({ speed: 12 });
  await new Promise(r => srv.listen(0, r));
  const url = 'ws://localhost:' + srv.server.address().port + '/ws';

  // the page itself is served, and nothing outside the game's folders
  const base = url.replace('ws:', 'http:').replace('/ws', '');
  ok((await fetch(base + '/')).status === 200, 'the page is served');
  ok((await fetch(base + '/server/server.js')).status === 404, 'the server code is not served');
  ok((await fetch(base + '/../README.md')).status === 404, 'no climbing out of the folder');

  const a = new Phone(url, 'Amy'), b = new Phone(url, 'Ben'), c = new Phone(url, 'Cal');
  await Promise.all([a.open, b.open, c.open]);
  a.send({ t: 'create', name: 'Amy' });
  ok(await a.until(() => a.code), 'a table gets a code');
  b.send({ t: 'join', code: a.code.toLowerCase(), name: 'Ben' });
  c.send({ t: 'join', code: a.code, name: 'amy' });
  ok(await c.until(() => c.inbox.some(m => m.t === 'lobby' && m.players.length === 3)), 'three at the table');
  const lob = c.inbox.filter(m => m.t === 'lobby').pop();
  ok(new Set(lob.players.map(n => n.toLowerCase())).size === 3, 'names kept apart: ' + lob.players.join(', '));
  b.send({ t: 'start' });
  ok(await b.until(() => b.inbox.some(m => m.t === 'error' && m.why === 'nothost')), 'only the host can start');
  const late = new Phone(url, 'Dee'); await late.open;
  a.send({ t: 'start' });
  ok(await a.until(() => a.state && a.state.round), 'the game starts on every phone');
  late.send({ t: 'join', code: a.code, name: 'Dee' });
  ok(await late.until(() => late.inbox.some(m => m.t === 'error' && m.why === 'started')), 'no joining once it has started');
  ok(a.state.seats.every(s => s.kind === 'human'), 'only real people at an online table');

  // someone else's seat can't be played from your phone: the server only ever uses the seat it gave you
  a.send({ t: 'act', id: 99, action: 'setStatus', args: ['away'] });
  await wait(100);
  ok(a.state.seats[a.seat].status !== 'away', 'a phone cannot mark itself (or anyone) away');

  // Ben's signal drops and comes back with his token
  await a.until(() => a.state.phase === 'live', 3000);
  const tok = b.token, code = b.code;
  b.quiet = true; b.ws.close();
  ok(await a.until(() => a.state.seats[b.seat].status === 'away'), 'a dropped phone is marked away (the Sub covers)');
  const b2 = new Phone(url, 'Ben'); await b2.open;
  b2.send({ t: 'rejoin', code, token: tok });
  ok(await b2.until(() => b2.state && b2.seat === b.seat), 'back in the same seat with a full picture');
  ok(await a.until(() => a.state.seats[b.seat].status === 'here'), 'and marked here again');
  const wrong = new Phone(url, 'X'); await wrong.open;
  wrong.send({ t: 'rejoin', code, token: 'not-a-token' });
  ok(await wrong.until(() => wrong.inbox.some(m => m.t === 'error')), 'a made-up token gets nothing');

  // play it out: every wrong answer is a card, so this ends
  ok(await a.until(() => a.state.phase === 'over', 120000), 'the game reaches the end');
  ok(a.state.result && b2.state.result && c.state.result, 'every phone gets the result');
  ok([a, b, b2, c].every(p => !p.leaks.length), 'nothing secret reached a phone: ' + [a, b, b2, c].flatMap(p => p.leaks).slice(0, 3).join(', '));

  // hosting, the room list and quick play
  {
    const h = new Phone(url, 'Hal'), j = new Phone(url, 'Jo'), k = new Phone(url, 'Kit'), q1 = new Phone(url, 'Q1'), q2 = new Phone(url, 'Q2'), q3 = new Phone(url, 'Q3'), q4 = new Phone(url, 'Q4');
    await Promise.all([h, j, k, q1, q2, q3, q4].map(p => p.open));
    h.send({ t: 'create', name: 'Hal', max: 2, open: true });
    ok(await h.until(() => h.code), 'host a room for two');
    j.send({ t: 'list' });
    ok(await j.until(() => j.inbox.some(m => m.t === 'rooms' && m.rooms.some(r => r.code === h.code && r.n === 1 && r.max === 2 && !r.playing))), 'it shows in the list');
    j.send({ t: 'join', code: h.code, name: 'Jo' });
    k.send({ t: 'join', code: h.code, name: 'Kit' });
    ok(await k.until(() => k.inbox.some(m => m.t === 'error' && m.why === 'tablefull')), 'a room for two takes two');
    h.send({ t: 'sports', sports: ['football'] });
    ok(await j.until(() => j.inbox.some(m => m.t === 'lobby' && m.sports && m.sports[0] === 'football')), 'the host picks the sports, everyone sees');
    h.send({ t: 'start', sports: ['football'] });
    ok(await j.until(() => j.state && j.state.round && j.state.round.cat.sport === 'football'), 'and it plays them');
    const priv = new Phone(url, 'P'); await priv.open; priv.send({ t: 'create', name: 'P', max: 4, open: false });
    await priv.until(() => priv.code); k.inbox = []; k.send({ t: 'list' });
    await k.until(() => k.inbox.some(m => m.t === 'rooms'));
    ok(!k.inbox.find(m => m.t === 'rooms').rooms.some(r => r.code === priv.code), 'a private room is not listed');
    [q1, q2, q3].forEach(p => { p.quiet = true; p.send({ t: 'quick', name: p.name, size: '3-5' }); });
    ok(await q3.until(() => q3.code), 'quick play finds a seat');
    ok(q1.code === q2.code && q2.code === q3.code, 'quick play fills one table');
    ok(await q1.until(() => q1.inbox.some(m => m.t === 'lobby' && m.startsIn != null)), 'and counts down once two are in');
    ok(await q1.until(() => q1.state && q1.state.round, 10000), 'then starts on its own');
    q4.send({ t: 'quick', name: 'Q4', size: '3-5' });
    ok(await q4.until(() => q4.code) && q4.code !== q1.code, 'a started table takes no one: a new one opens');
    [h, j, k, q1, q2, q3, q4, priv].forEach(p => p.ws.close());
  }

  [a, b2, c, late, wrong].forEach(p => p.ws.close());
  srv.close();
  console.log(`\n${passes} passed, ${fails} failed`);
  process.exit(fails ? 1 : 0);
})();
