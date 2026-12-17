/* Test players that sit at a Room like a real person would: they only see the messages their seat is sent,
   and what they "know" comes from their own head (here: the data files, thinned out by skill). */
const data = require('../data/categories.js');
const CH = require('../data/characters.js');
const S = require('../js/logic/schedule.js');
const { Room, localLink, SECRET_KEYS } = require('../js/logic/room.js');
const { hintPattern } = require('../js/logic/engine.js');

const ENV = { data, characters: CH.CHARACTERS, sub: CH.SUB };
const byId = {}; data.CATEGORIES.forEach(c => { byId[c.id] = c; });
const nameOf = a => a.split('|')[0];

/* Walk a message and report any key that must stay on the server. */
function findSecrets(obj, path, out) {
  out = out || [];
  if (obj && typeof obj === 'object') {
    for (const k of Object.keys(obj)) {
      if (SECRET_KEYS.includes(k)) out.push((path || '') + '.' + k);
      findSecrets(obj[k], (path || '') + '.' + k, out);
    }
  }
  return out;
}

class Person {
  constructor(room, seat, opts) {
    this.room = room; this.seat = seat;
    this.skill = opts.skill != null ? opts.skill : 0.65;
    this.think = opts.think != null ? opts.think : 3.4;      // seconds
    this.r = S.rng(opts.seed || seat + 1);
    this.state = null; this.known = []; this.plan = null; this.leaks = []; this.events = 0; this.seen = {};
    this.link = localLink(room, seat, m => this.receive(m));
  }
  receive(m) {
    const bad = findSecrets(m, m.kind);
    if (bad.length) this.leaks.push(...bad);
    if (m.state) this.state = m.state;
    if (m.kind !== 'ev') return;
    const e = m.ev; this.events++; this.seen[e.type] = (this.seen[e.type] || 0) + 1;
    if (e.type === 'round') {
      const cat = byId[e.cat.id];
      this.known = cat.answers.filter(a => this.r() < this.skill * (a.includes('!big') ? 1.3 : a.includes('!rare') ? 0.4 : 1)).map(nameOf);
    }
    if (e.type === 'turn' && e.seat === this.seat && e.person) this.planTurn();
    if (e.type === 'reject' && e.seat === this.seat && e.why !== 'cancel') this.planTurn(0.6);
    if (e.type === 'ambiguous' && e.seat === this.seat) this.link.act('chooseAmbiguous', 0);
    if (e.type === 'chance' && e.seat === this.seat) {
      // aim for a moment the marker passes the target, with a reaction error that shrinks with skill
      const th = Math.asin(2 * e.centre - 1), P = e.period, two = 2 * Math.PI;
      const ts = [th, Math.PI - th].map(a => (((a - e.phase0) % two) + two) % two / two * P).sort((a, b) => a - b);
      const aim = e.lead + ts[0] + (this.r() - 0.5) * (1.1 - this.skill) * 0.5;
      this.chancePlan = this.room.step + Math.max(1, Math.round(aim * 30));
      this.chances = (this.chances || 0) + 1;
    }
    if (e.type === 'chanceResult' && e.seat === this.seat) { this.chancePlan = null; if (e.hit) this.saves = (this.saves || 0) + 1; }
    // power-ups: pick a category at random; a hint jogs the memory (they still have to know it)
    if (e.type === 'pick' && e.seat === this.seat) { this.picks = (this.picks || 0) + 1; if (this.r() < 0.9) this.link.act('choosePick', Math.floor(this.r() * e.options.length)); }
    if (e.type === 'hint' && e.seat === this.seat) {
      this.hints = (this.hints || 0) + 1;
      const hit = byId[this.state.round.cat.id].answers.map(nameOf).find(n => hintPattern(n) === e.hint);
      if (hit && this.r() < 0.5 + this.skill / 2) this.known.push(hit);
      this.planTurn(0.5);
    }
    if (e.type === 'nutmeg' && e.seat === this.seat) {
      if (this.r() < 0.8) this.link.act('chooseNutmeg', e.options[Math.floor(this.r() * e.options.length)]);  // otherwise let it time out
    }
  }
  planTurn(scale) {
    const st = this.state, rd = st.round;
    const taken = new Set(rd.said.concat(rd.bannedNames));
    const avail = this.known.filter(n => !taken.has(n));
    const t = (scale || 1) * this.think * Math.exp((this.r() - 0.5) * 0.8) * (1 + rd.said.length / 20);
    let act = null;
    if (st.mine.power && st.phase === 'live' && st.holder === this.seat) {
      if (!avail.length) { this.plan = { at: this.room.step + Math.round(t * 15), act: ['usePower', 'hint'] }; return; }
      const u = this.r();
      if (st.mine.canPick && u < 0.45) this.link.act('usePower', 'pick');
      else if (u < 0.75) { this.plan = { at: this.room.step + Math.round(t * 10), act: ['usePower', 'hint'] }; return; }
    }
    if (avail.length) act = ['submit', avail[Math.floor(this.r() * avail.length)]];
    else if (st.mine.dummies) act = ['useDummy'];
    else if (this.r() < 0.5) act = ['submit', 'no idea'];
    this.plan = act ? { at: this.room.step + Math.round(t * 30), act } : null;
  }
  update() {
    const st = this.state;
    if (this.chancePlan && this.room.step >= this.chancePlan) { this.chancePlan = null; this.link.act('chanceTap'); }
    if (!this.plan || this.room.step < this.plan.at) return;
    if (st.holder !== this.seat || st.phase !== 'live') { this.plan = null; return; }
    const [a, ...args] = this.plan.act; this.plan = null;
    this.link.act(a, ...args);
  }
}

/* Build a table. kinds: string like 'HHBBBB' (H person, B computer). */
function makeTable(kinds, seed, extra) {
  const bots = CH.CHARACTERS.slice();
  let b = 0, h = 0;
  const seats = kinds.split('').map(k => k === 'B' ? { kind: 'bot', chId: bots[b++ % bots.length].id } : { kind: 'human', name: 'Player ' + (++h) });
  const cfg = Object.assign({ seats, mode: 'party', day: 17, seed, sports: null, date: '2026-12-17' }, extra || {});
  return new Room(cfg, ENV);
}

/* Play one whole game with scripted people. Returns length, rounds, result, and anything that leaked. */
function playTable(kinds, seed, opts) {
  opts = opts || {};
  const room = makeTable(kinds, seed, opts.cfg);
  const people = [];
  kinds.split('').forEach((k, i) => { if (k === 'H') people.push(new Person(room, i, Object.assign({ seed: seed * 31 + i }, typeof opts.person === 'function' ? opts.person(i) : opts.person || {}))); });
  room.start();
  const maxSteps = (opts.maxMinutes || 60) * 60 * 30;
  while (room.game.phase !== 'over' && room.step < maxSteps) {
    if (opts.each) opts.each(room, people);
    room.tickOnce();
    for (const p of people) p.update();
  }
  return { room, people, seconds: room.step / 30, rounds: room.game.round.n, result: room.game.result, leaks: people.flatMap(p => p.leaks) };
}

module.exports = { ENV, Person, makeTable, playTable, findSecrets };
