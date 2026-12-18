/* Added Time — one online table, with no ties to any one kind of server.
   The same code runs inside a Cloudflare Durable Object (cloud/worker.js) and in the Node test server (server/server.js).
   It owns the lobby, the game (js/logic/room.js), the Sub, reactions, rematches and closing the table down.

   The server around it supplies `io`:
     send(cid, msg)    to one connection          drop(cid)     close one connection
     ticking(on)       start or stop the clock (about 20 times a second, calling tick(dt))
     alarm(atMs|null)  call alarm() at this time    save()        keep state() somewhere safe (it may throttle)
     report(info|null) tell the room list about this table (null: gone)          gone()        the table is finished: forget it
     now()             milliseconds              token()        a long random string        int(n)   a random 0..n-1
   Connections are plain ids (cid). A seat belongs to whoever holds its token; the seat comes from the connection, never the message.

   Phone -> table (JSON):
     {t:'join', name}                     take a seat in the lobby
     {t:'daily', day}                     (daily tables) start today's game: you and five computer players
     {t:'local', cfg}                     (local tables) a game for the people on one phone: pass-the-phone or practice.
                                          This connection plays every human seat; messages for each come as {t:'msg', seat, m}
     {t:'rejoin', token}                  your seat back, after a refresh or a dropped signal
     {t:'start'} {t:'sports', sports} {t:'bots', on} {t:'kick', seat}      host only, in the lobby
     {t:'act', id, action, args, seat}    a game action for your own seat (seat: only on a local table, one of yours)
     {t:'react', k}                       one of REACTIONS
     {t:'rematch'}                        after full time: same table again
     {t:'leave'}
   Table -> phone:
     {t:'joined', code, seat, token}  {t:'lobby', ...}  {t:'msg', m} (room.js, filtered for your seat)  {t:'ack', id, r}
     {t:'react', seat, k}  {t:'rematch', names}  {t:'kicked'}  {t:'closed', why}  {t:'error', why} */
'use strict';
const { Room } = require('../js/logic/room.js');
const S = require('../js/logic/schedule.js');
const N = require('./names.js');

const MAX_SEATS = 10;
const QUICK_WAIT = 30;            // s: quick play kicks off this long after the second person sits down (or when full)
const LOBBY_GRACE = 20;           // s: a seat in the lobby is held this long for a refresh
const EMPTY_GRACE = 180;          // s: a game with nobody connected waits this long, clock stopped, then closes
const OVER_KEEP = 180;            // s: the result (and the rematch button) stay up this long
const DAILY_KEEP = 26 * 3600;     // s: today's game, paused, can be picked up again for this long
const LOCAL_KEEP = 30 * 60;       // s: a pass-the-phone or practice game, paused, waits this long
const REACTIONS = ['Get in!', 'Ooh!', 'Bottled it', 'Never in doubt', 'Ref!', 'Unlucky', 'Hurry up!', 'Ha!'];
const REACT_GAP = 1500;           // ms between reactions from one seat

function cleanSports(x) {
  if (!Array.isArray(x)) return null;
  const out = [...new Set(x.filter(v => typeof v === 'string' && /^[a-z0-9-]{1,20}$/.test(v)))].slice(0, 30);
  return out.length ? out : null;
}

class Table {
  constructor(io, env) {
    this.io = io;
    this.env = Object.assign({ hide: N.rudeText }, env);   // hide: a typed answer the rest of the table shouldn't see
    this.ms = 1000 / (env.speed || 1);          // a second, in io.now() terms (shorter only in tests)
    this.s = null; this.room = null; this.lastSave = 0; this.reactAt = {}; this.actRate = {}; }

  /* A new table. o: {code, kind:'online'|'daily', max, min, open, quick} */
  init(o) {
    const max = Math.min(MAX_SEATS, Math.max(2, Math.floor(+o.max) || 6));
    this.s = { code: String(o.code), kind: o.kind === 'daily' || o.kind === 'local' ? o.kind : 'online', max, own: null, min: Math.min(max, Math.max(2, Math.floor(+o.min) || 2)),
      open: !!o.open, quick: !!o.quick, bots: false, sports: null, host: 0, players: [], banned: [], phase: 'lobby', goAt: null,
      closeAt: this.io.now() + 120 * this.ms,        // a code nobody uses goes after two minutes
      prev: null, overAt: null };
    this.schedule(); this.io.save(true);
    return this;
  }

  /* Back from storage. live: the connection ids still open (none after a restart). */
  load(saved, live) {
    this.s = saved.s;
    const alive = new Set(live || []);
    for (const p of this.s.players.concat(this.s.prev || [])) if (p.cid && !alive.has(p.cid)) { p.cid = null; p.goneAt = this.io.now(); }
    if (saved.game) {
      this.room = Room.restore(saved.game, this.env);
      this.attach();
      if (this.s.phase === 'playing') {
        if (this.s.kind === 'online') this.s.players.forEach((p, i) => { if (!p.cid) this.room.act(i, 'setStatus', ['away']); });
        if (this.connected().length) this.io.ticking(true); else this.pause();
      }
    }
    this.schedule();
    return this;
  }

  state() { return { s: this.s, game: this.room && this.s.phase !== 'lobby' ? this.room.save() : null }; }

  /* ---------------- connections ---------------- */
  seatOf(cid) { return cid ? this.s.players.findIndex(p => p.cid === cid) : -1; }
  connected() { return this.s.players.filter(p => p.cid); }
  // which game seats a player plays: their own, or on a local table every human seat on that phone
  seatsFor(i) { return this.s.kind === 'local' ? (i === 0 ? this.s.own || [] : []) : [i]; }
  to(seat, m) {
    if (this.s.kind === 'local') { const p = this.s.players[0]; if (p && p.cid) this.io.send(p.cid, m.t === 'msg' ? Object.assign({ seat }, m) : m); return; }
    const p = this.s.players[seat]; if (p && p.cid) this.io.send(p.cid, m);
  }
  toAll(m) { for (const p of this.s.players) if (p.cid) this.io.send(p.cid, m); }
  err(cid, why) { this.io.send(cid, { t: 'error', why }); }

  message(cid, ip, m) {
    if (!this.s || this.s.phase === 'closed') return this.err(cid, 'nocode');
    if (!m || typeof m !== 'object' || typeof m.t !== 'string') return;
    const seat = this.seatOf(cid);
    switch (m.t) {
      case 'join': return this.join(cid, ip, m);
      case 'daily': return this.daily(cid, m);
      case 'local': return this.local(cid, m);
      case 'rejoin': return this.rejoin(cid, m);
      case 'leave': return this.leave(cid);
      case 'start': return this.start(seat, cid);
      case 'sports': if (this.isHostInLobby(seat)) { this.s.sports = cleanSports(m.sports); this.lobby(); } return;
      case 'bots': if (this.isHostInLobby(seat) && !this.s.open && !this.s.quick) { this.s.bots = !!m.on; this.lobby(); } return;
      case 'kick': return this.kick(seat, m.seat);
      case 'act': return this.act(seat, cid, m);
      case 'react': return this.react(seat, m.k);
      case 'rematch': return this.rematch(cid);
    }
  }

  closed(cid) {                                   // a connection went (closed tab, lost signal)
    const seat = this.seatOf(cid);
    if (seat < 0) { const q = (this.s && this.s.prev || []).find(p => p.cid === cid); if (q) q.cid = null; this.schedule(); return; }
    this.away(seat);
  }

  away(seat) {
    const p = this.s.players[seat]; p.cid = null; p.goneAt = this.io.now();
    if (this.s.phase === 'lobby') { this.lobby(); return; }       // held for LOBBY_GRACE in case it's a refresh
    if (this.s.phase === 'playing') {
      for (const g of this.seatsFor(seat)) this.room.disconnect(g);
      if (this.s.kind === 'online') this.room.act(seat, 'setStatus', ['away']);   // the Sub plays their turns
      if (!this.connected().length) this.pause();
    }
    this.schedule(); this.io.save(true);
  }

  /* Nobody here: stop the clock (it costs nothing while stopped), and close if nobody comes back. */
  pause() {
    this.io.ticking(false);
    this.s.closeAt = this.io.now() + (this.s.kind === 'daily' ? DAILY_KEEP : this.s.kind === 'local' ? LOCAL_KEEP : EMPTY_GRACE) * this.ms;
    this.schedule(); this.io.save(true);
  }

  isHostInLobby(seat) { return seat >= 0 && seat === this.s.host && this.s.phase === 'lobby'; }

  join(cid, ip, m) {
    const s = this.s;
    if (s.kind !== 'online') return this.err(cid, 'nocode');
    if (this.seatOf(cid) >= 0) return this.err(cid, 'seated');
    if (s.phase !== 'lobby') return this.err(cid, 'started');
    if (ip && s.banned.includes(ip)) return this.err(cid, 'kicked');
    if (s.players.length >= s.max) return this.err(cid, 'tablefull');
    let nm = N.clean(m.name);
    if (!nm) nm = 'Player';
    if (N.rude(nm)) return this.err(cid, 'name');
    const base = nm; let k = 2;                    // no two seats share a name
    while (s.players.some(p => p.name.toLowerCase() === nm.toLowerCase())) nm = base.slice(0, 13) + ' ' + k++;
    const p = { name: nm, token: this.io.token(), cid, ip: ip || null };
    s.players.push(p);
    s.closeAt = null;
    this.io.send(cid, { t: 'joined', code: s.code, seat: s.players.length - 1, token: p.token });
    this.lobby();
  }

  /* Today's game, on the server so the answers never reach the phone: you and the same five computer players. */
  daily(cid, m) {
    const s = this.s;
    if (s.kind !== 'daily' || s.players.length) return this.err(cid, 'nocode');
    const today = S.dayNumber(new Date(this.io.now()));
    const day = Number.isInteger(m.day) && Math.abs(m.day - today) <= 1 ? m.day : today;      // the phone's own date, within a day
    const CH = this.env.characters;
    const p = { name: 'You', token: this.io.token(), cid, ip: null };
    s.players.push(p);
    const cfg = { seats: [{ kind: 'human', name: 'You', look: cleanLook(m.look) }].concat(CH.slice(0, 5).map(c => ({ kind: 'bot', chId: c.id }))), mode: 'daily', day,
      seed: S.hashStr('daily/' + day + '/' + this.io.token()) || 1, sports: null, date: S.dateKey(new Date(S.EPOCH + (day - 1) * 86400000)) };
    this.io.send(cid, { t: 'joined', code: s.code, seat: 0, token: p.token, daily: day });
    this.begin(cfg);
  }

  /* Pass-the-phone or practice: the people on one phone (each named, with a look) and computer players.
     The phone says who sits where; everything else (the topics, the answers, the clock) is decided here. */
  local(cid, m) {
    const s = this.s;
    if (s.kind !== 'local' || s.players.length) return this.err(cid, 'nocode');
    const c = m.cfg && typeof m.cfg === 'object' ? m.cfg : {};
    const list = Array.isArray(c.seats) ? c.seats : [];
    if (list.length < 2 || list.length > MAX_SEATS) return this.err(cid, 'seats');
    const byId = {}; for (const ch of this.env.characters) byId[ch.id] = ch;
    const humans = list.filter(x => x && x.kind === 'human').length;
    if (!humans) return this.err(cid, 'seats');
    const seats = [], names = new Set(), own = [];
    for (let i = 0; i < list.length; i++) {
      const x = list[i] || {};
      if (x.kind === 'bot') {
        const ch = byId[x.chId];
        if (!ch || names.has(ch.name.toLowerCase())) return this.err(cid, 'seats');
        names.add(ch.name.toLowerCase()); seats.push({ kind: 'bot', chId: ch.id });
      } else if (x.kind === 'human') {
        let nm = humans === 1 ? 'You' : N.clean(x.name) || 'Player ' + (own.length + 1);
        if (N.rude(nm)) return this.err(cid, 'name');
        if (names.has(nm.toLowerCase())) return this.err(cid, 'samename');
        names.add(nm.toLowerCase()); own.push(i); seats.push({ kind: 'human', name: nm, look: cleanLook(x.look) });
      } else return this.err(cid, 'seats');
    }
    const p = { name: 'Phone', token: this.io.token(), cid, ip: null };
    s.players.push(p); s.own = own;
    const today = new Date(this.io.now());
    const cfg = { seats, mode: humans > 1 ? 'party' : 'practice', day: S.dayNumber(today), date: S.dateKey(today), seed: 1 + this.io.int(2147483646),
      sports: cleanSports(c.sports), boost: !!c.boost, memory: c.memory && typeof c.memory === 'object' ? c.memory : null };
    try { if (JSON.stringify(cfg.memory || null).length > 40000) cfg.memory = null; } catch (e) { cfg.memory = null; }
    this.io.send(cid, { t: 'joined', code: s.code, seat: own[0], seats: own, token: p.token, local: true });
    const why = this.begin(cfg);
    if (why) { this.err(cid, why); this.shut('nosports'); }
  }

  rejoin(cid, m) {
    const s = this.s, token = String(m.token || '');
    if (!token) return this.err(cid, 'nocode');
    let seat = s.players.findIndex(p => p.token === token);
    if (seat < 0) {
      // at full time, before (or after) a rematch has been set up without you
      const q = (s.prev || []).find(p => p.token === token);
      if (!q) return this.err(cid, 'nocode');
      if (q.cid && q.cid !== cid) this.io.drop(q.cid);
      q.cid = cid;
      if (s.phase === 'over' && this.room) { this.io.send(cid, { t: 'joined', code: s.code, seat: s.prev.indexOf(q), token }); this.room.connect(s.prev.indexOf(q), msg => this.toPrev(q, msg)); }
      this.io.send(cid, { t: 'rematch', names: s.players.map(p => p.name), open: s.phase === 'lobby' });
      return;
    }
    const p = s.players[seat];
    if (p.cid && p.cid !== cid) this.io.drop(p.cid);
    p.cid = cid; p.goneAt = null;
    const local = s.kind === 'local';
    this.io.send(cid, { t: 'joined', code: s.code, seat: local ? s.own[0] : seat, seats: local ? s.own : undefined, local: local || undefined, token,
      daily: s.kind === 'daily' ? this.room && this.room.cfg.day : undefined });
    if (s.phase === 'lobby') { this.lobby(); return; }
    for (const g of this.seatsFor(seat)) this.room.connect(g, msg => this.to(g, { t: 'msg', m: msg }));           // a full picture of the table first
    if (s.phase === 'playing') {
      if (s.kind === 'online') this.room.act(seat, 'setStatus', ['here']);
      s.closeAt = null;
      this.io.ticking(true);
    }
    this.schedule(); this.io.save(true);
  }
  toPrev(q, msg) { if (q.cid) this.io.send(q.cid, { t: 'msg', m: msg }); }

  leave(cid) {
    const seat = this.seatOf(cid);
    if (seat < 0) { const q = (this.s.prev || []).find(p => p.cid === cid); if (q) { q.cid = null; q.token = null; } this.schedule(); return; }
    if (this.s.phase === 'lobby') { this.remove(seat); return; }
    this.away(seat);
  }

  /* A seat in the lobby goes: everyone after it moves up one. */
  remove(seat) {
    const s = this.s;
    s.players.splice(seat, 1);
    if (seat < s.host) s.host--;
    if (s.host >= s.players.length || seat === s.host) s.host = 0;
    s.players.forEach((p, i) => { if (p.cid && i >= seat) this.io.send(p.cid, { t: 'joined', code: s.code, seat: i, token: p.token }); });
    if (!s.players.length) { this.shut('empty'); return; }
    this.lobby();
  }

  kick(seat, target) {
    const s = this.s;
    if (!this.isHostInLobby(seat) || !Number.isInteger(target) || target === seat || !s.players[target]) return;
    const p = s.players[target];
    if (p.ip) s.banned.push(p.ip);
    if (p.cid) { this.io.send(p.cid, { t: 'kicked' }); this.io.drop(p.cid); }
    this.remove(target);
  }

  /* ---------------- the lobby ---------------- */
  lobby() {
    const s = this.s, now = this.io.now();
    if (s.phase !== 'lobby') return;
    if (s.quick) {
      if (s.players.length >= s.max) { this.start(s.host, null); return; }
      if (s.players.length >= Math.max(2, s.min)) { if (!s.goAt) s.goAt = now + QUICK_WAIT * this.ms; }
      else s.goAt = null;
    }
    const m = { t: 'lobby', code: s.code, players: s.players.map(p => p.name), away: s.players.map(p => !p.cid), host: s.host, max: s.max, open: s.open, quick: s.quick,
      bots: s.bots, canBots: !s.open && !s.quick, sports: s.sports, rematch: !!s.prev,
      startsIn: s.goAt ? Math.max(0, Math.ceil((s.goAt - now) / this.ms)) : null };
    this.toAll(m);
    if (s.prev) for (const q of s.prev) if (q.cid && this.seatOf(q.cid) < 0) this.io.send(q.cid, { t: 'rematch', names: m.players, open: true });
    this.report(); this.schedule(); this.io.save(true);
  }

  start(seat, cid) {
    const s = this.s;
    if (!this.isHostInLobby(seat)) return cid && this.err(cid, 'nothost');
    const people = s.players.length;
    if (people < 2 && !(s.bots && s.max >= 2)) return cid && this.err(cid, 'needtwo');
    const seats = s.players.map(p => ({ kind: 'human', name: p.name }));
    if (s.bots) {                                  // the host asked for computer players in the empty seats
      const taken = new Set(s.players.map(p => p.name.toLowerCase()));
      for (const c of this.env.characters) { if (seats.length >= s.max) break; if (!taken.has(c.name.toLowerCase())) seats.push({ kind: 'bot', chId: c.id }); }
    }
    const today = new Date(this.io.now());
    const cfg = { seats, mode: 'party', seed: 1 + this.io.int(2147483646), day: S.dayNumber(today), date: S.dateKey(today), sports: s.sports };
    const why = this.begin(cfg);
    if (why && cid) this.err(cid, why);
  }

  begin(cfg) {
    let room;
    try { room = new Room(cfg, this.env); } catch (e) { return 'nosports'; }
    const s = this.s;
    // anyone from the last game who didn't come back for the rematch is let go
    if (s.prev) { for (const q of s.prev) if (q.cid && this.seatOf(q.cid) < 0) { this.io.send(q.cid, { t: 'closed', why: 'rematch' }); this.io.drop(q.cid); } s.prev = null; }
    this.room = room; s.phase = 'playing'; s.goAt = null; s.closeAt = null; s.overAt = null;
    this.attach();
    room.start();
    if (s.kind === 'online') s.players.forEach((p, i) => { if (!p.cid) room.act(i, 'setStatus', ['away']); });
    this.io.ticking(true);
    this.report(); this.schedule(); this.io.save(true);
    return null;
  }

  attach() {
    const room = this.room;
    this.s.players.forEach((p, i) => { if (p.cid) for (const g of this.seatsFor(i)) room.connect(g, msg => this.to(g, { t: 'msg', m: msg })); });
  }

  /* ---------------- the game ---------------- */
  act(seat, cid, m) {
    if (seat < 0) return this.err(cid, 'noseat');
    if (this.s.kind === 'local') { seat = m.seat; if (!this.s.own.includes(seat)) return this.err(cid, 'noseat'); }
    if (!this.room || this.s.phase !== 'playing') return this.err(cid, 'notstarted');
    const action = String(m.action || '');
    if (action === 'setStatus') return;                                 // the server decides who is here
    // every action is kept in the game's log, so a phone can't flood it: a few a second is plenty for a person
    const n = this.io.now(), rate = this.actRate[seat] || (this.actRate[seat] = { at: n, k: 0 });
    if (n - rate.at > this.ms) { rate.at = n; rate.k = 0; }
    if (++rate.k > 6) return this.io.send(cid, { t: 'ack', id: typeof m.id === 'number' ? m.id : null, r: { ok: false, why: 'slow' } });
    let args = Array.isArray(m.args) ? m.args : [];
    if (action === 'submit') args = [N.cleanText(args[0])];
    const r = this.room.act(seat, action, args);
    this.io.send(cid, { t: 'ack', id: typeof m.id === 'number' ? m.id : null, r });
    this.io.save();
  }

  tick(dt) {
    if (!this.room || this.s.phase !== 'playing') { this.io.ticking(false); return; }
    this.room.advance(Math.min(0.25, Math.max(0, dt)));
    if (this.room.game.phase === 'over') this.finish();
    else this.io.save();
  }

  finish() {
    const s = this.s;
    s.phase = 'over'; s.overAt = this.io.now(); s.closeAt = s.overAt + OVER_KEEP * this.ms;
    s.prev = s.players.map(p => ({ name: p.name, token: p.token, cid: p.cid, ip: p.ip }));
    this.io.ticking(false);
    this.report(); this.schedule(); this.io.save(true);
  }

  /* ---------------- reactions ---------------- */
  react(seat, k) {
    if (seat < 0 || this.s.kind !== 'online' || !Number.isInteger(k) || k < 0 || k >= REACTIONS.length || this.s.phase === 'lobby') return;
    const now = this.io.now();
    if (now - (this.reactAt[seat] || 0) < REACT_GAP) return;
    this.reactAt[seat] = now;
    this.toAll({ t: 'react', seat, k });
  }

  /* ---------------- rematch ---------------- */
  rematch(cid) {
    const s = this.s;
    if (s.kind !== 'online' || !s.prev) return;
    const q = s.prev.find(p => p.cid === cid);
    if (!q || (s.phase === 'lobby' && this.seatOf(cid) >= 0)) return;
    if (s.phase === 'over') {                   // the first to ask: a fresh lobby at the same table, with them as host
      s.phase = 'lobby'; s.players = []; s.host = 0; s.goAt = null; s.quick = false;
      if (this.room) { for (let i = 0; i < s.prev.length; i++) this.room.disconnect(i); }
      this.room = null;
    }
    if (s.phase !== 'lobby' || s.players.length >= s.max) return this.err(cid, 'tablefull');
    s.players.push({ name: q.name, token: q.token, cid, ip: q.ip });
    s.closeAt = null;
    this.io.send(cid, { t: 'joined', code: s.code, seat: s.players.length - 1, token: q.token });
    this.lobby();
  }

  /* ---------------- time-outs ---------------- */
  alarm() {
    const s = this.s; if (!s || s.phase === 'closed') return;
    const now = this.io.now() + 250;              // timers can wake a touch early: anything due within a quarter of a second is due now
    if (s.phase === 'lobby') {
      for (let i = s.players.length - 1; i >= 0; i--) {
        const p = s.players[i];
        if (!p.cid && p.goneAt && now - p.goneAt >= LOBBY_GRACE * this.ms) { this.remove(i); if (s.phase === 'closed') return; }
      }
      if (s.quick && s.goAt && now >= s.goAt && s.players.length >= 2) { this.start(s.host, null); return; }
      if (!s.players.length && s.closeAt && now >= s.closeAt) { this.shut('empty'); return; }
      if (s.prev && !s.players.length) { this.shut('empty'); return; }
    }
    if (s.closeAt && now >= s.closeAt && (s.phase === 'over' || !this.connected().length)) { this.shut(s.phase === 'over' ? 'over' : 'empty'); return; }
    this.schedule();
  }

  schedule() {
    const s = this.s; if (!s || s.phase === 'closed') { this.io.alarm(null); return; }
    const t = [];
    if (s.goAt) t.push(s.goAt);
    if (s.closeAt) t.push(s.closeAt);
    if (s.phase === 'lobby') for (const p of s.players) if (!p.cid && p.goneAt) t.push(p.goneAt + LOBBY_GRACE * this.ms);
    this.io.alarm(t.length ? Math.min(...t) : null);
  }

  /* The table is done: tell everyone, close every connection, forget it. */
  shut(why) {
    const s = this.s;
    for (const p of s.players.concat(s.prev || [])) if (p.cid) { this.io.send(p.cid, { t: 'closed', why }); this.io.drop(p.cid); p.cid = null; }
    s.phase = 'closed'; this.room = null;
    this.io.ticking(false); this.io.alarm(null);
    this.io.report(null);
    this.io.gone();
  }

  report() {
    const s = this.s;
    if (s.kind !== 'online') return;
    this.io.report({ code: s.code, open: s.open, quick: s.quick, min: s.min, max: s.max, n: s.players.length, playing: s.phase !== 'lobby',
      host: s.players[s.host] ? s.players[s.host].name : '' });
  }
}

// a person's own look (colours and shapes, checked again by the engine); anything large or odd is dropped
function cleanLook(l) { try { return l && typeof l === 'object' && !Array.isArray(l) && JSON.stringify(l).length < 600 ? l : null; } catch (e) { return null; } }

/* ================= the room list: codes, quick play, open rooms ================= */
const SIZES = { '2': [2, 2], '3-5': [3, 5], '6-10': [6, 10] };
const CODE_LETTERS = 'BCDFGHJKLMNPQRSTVWXZ';      // no vowels: no rude codes, no 0/O mix-ups
const MAX_TABLES = 400;

class Hub {
  /* store: {get(code), put(code, entry), del(code), all()} — sync or async (all awaited) */
  constructor(store, io) { this.db = store; this.io = io; }

  async newCode() {
    for (let k = 0; k < 40; k++) {
      let c = ''; for (let i = 0; i < 4; i++) c += CODE_LETTERS[this.io.int(CODE_LETTERS.length)];
      if (!(await this.db.get(c))) return c;
    }
    return null;
  }
  async tidy() {                                   // anything not heard of for a while has gone
    const now = this.io.now(), all = await this.db.all();
    let n = 0;
    for (const e of all) {
      const stale = e.n === 0 ? now - e.at > 3 * 60 * 1000 : now - e.at > 3 * 3600 * 1000;
      if (stale) await this.db.del(e.code); else n++;
    }
    return n;
  }
  async create(o) {
    if ((await this.tidy()) >= MAX_TABLES) return { error: 'full' };
    const code = await this.newCode(); if (!code) return { error: 'full' };
    const max = Math.min(MAX_SEATS, Math.max(2, Math.floor(+o.max) || 6));
    const e = { code, open: o.open !== false, quick: false, min: 2, max, n: 0, playing: false, host: '', at: this.io.now() };
    await this.db.put(code, e);
    return { code, init: { code, kind: 'online', max, min: 2, open: e.open, quick: false } };
  }
  async quick(size) {
    const [lo, hi] = SIZES[size] || SIZES['3-5'];
    const all = await this.db.all();
    const pick = all.filter(e => e.quick && !e.playing && e.min === lo && e.max === hi && e.n < e.max && this.io.now() - e.at < 10 * 60 * 1000)
      .sort((a, b) => b.n - a.n)[0];
    if (pick) { pick.n++; pick.at = this.io.now(); await this.db.put(pick.code, pick); return { code: pick.code }; }   // counted now, so two at once don't both get the last seat
    if ((await this.tidy()) >= MAX_TABLES) return { error: 'full' };
    const code = await this.newCode(); if (!code) return { error: 'full' };
    const e = { code, open: true, quick: true, min: lo, max: hi, n: 1, playing: false, host: '', at: this.io.now() };
    await this.db.put(code, e);
    return { code, init: { code, kind: 'online', max: hi, min: lo, open: true, quick: true } };
  }
  async list() {
    const all = await this.db.all();
    return all.filter(e => e.open && e.n > 0).sort((a, b) => (a.playing - b.playing) || (b.n - a.n)).slice(0, 50)
      .map(e => ({ code: e.code, host: e.host, n: e.n, max: e.max, playing: e.playing, quick: e.quick }));
  }
  async report(code, info) {
    if (!/^[A-Z]{4}$/.test(String(code))) return;
    if (!info) { await this.db.del(code); return; }
    await this.db.put(code, { code, open: !!info.open, quick: !!info.quick, min: info.min | 0, max: info.max | 0, n: info.n | 0, playing: !!info.playing,
      host: N.clean(info.host), at: this.io.now() });
  }
}

module.exports = { Table, Hub, REACTIONS, SIZES, QUICK_WAIT, LOBBY_GRACE, EMPTY_GRACE, OVER_KEEP, cleanSports };
