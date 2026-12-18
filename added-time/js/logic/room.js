/* Added Time — a room: one game, its clock, its log and its messages. No DOM.
   This is the part that would run on a server. It owns the rules, the hidden timer, the answer lists and
   the answer checking (engine.js, matcher.js, ai.js, schedule.js, the data files). Players never see those.

   - Time moves in fixed steps of 1/30 s, so the same seed and the same actions give the same game.
   - Every action is logged as {step, seat, action, args}. A game can be rebuilt from its config and log
     (Room.restore), which is how a refreshed daily game carries on where it was.
   - Each seat gets its own messages: {kind:'sync'|'ev'|'tension', ...}. They carry only what that seat may know.
     No answers, no decoys, no time left, nothing the computer players know or plan, no seed.
   - The one exception: once a round is over (the next topic goes up, or full time), every seat is sent that round's
     whole list, as ev.reveal = {n, title, sport, all, got}. Never while it can still be played. */
(function (root) {
  const isNode = typeof module !== 'undefined' && module.exports;
  const E = isNode ? require('./engine.js') : root.AT.engine;

  const STEP = 1 / 30;
  const ACTIONS = {                       // action -> number of arguments after the seat
    submit: 1, chooseAmbiguous: 1, chooseNutmeg: 1, useVar: 0, varVote: 1, declineVar: 1, useDummy: 0, setStatus: 1, chanceSwipe: 1, usePower: 1, choosePick: 1
  };
  // Keys an event may carry to a player. Anything else stays on the server.
  const EV_KEYS = ['seat', 'from', 'to', 'nutmeg', 'dummy', 'sport', 'duration', 'card', 'red', 'exit', 'name', 'said', 'rare', 'viaVar',
    'score', 'bonus', 'streak', 'dir', 'stage', 'leg', 'legs', 'status', 'person', 'text', 'why', 'reason', 'n', 'typeName', 'bannedNames', 'seats',
    'chance', 'kind', 'par', 'swipe', 'outcome', 'limit', 'lead', 'hit', 'pickedBy', 'close'];

  /* cfg is plain data, so it can be saved: {seats:[{kind, name, chId}], mode, day, seed, sports, date, memory}.
     env holds what the server has loaded: {data, characters, sub}. */
  /* What this phone has played (practice and party only): plain ids, kept short. */
  function cleanMemory(m) {
    if (!m || typeof m !== 'object') return null;
    const id = x => (typeof x === 'string' && x.length < 60 ? x : null);
    const order = Array.isArray(m.order) ? m.order.map(id).filter(Boolean).slice(-600) : [];
    const open = m.open && id(m.open.id) ? { id: m.open.id, sport: id(m.open.sport) } : null;
    return { order, open };
  }

  class Room {
    constructor(cfg, env) {
      this.cfg = JSON.parse(JSON.stringify(cfg));
      this.env = env;
      const byId = {}; (env.characters || []).forEach(c => { byId[c.id] = c; });
      const seats = this.cfg.seats.map(s => s.kind === 'bot'
        ? { kind: 'bot', name: s.name || (byId[s.chId] && byId[s.chId].name), ch: byId[s.chId] }
        : { kind: 'human', name: s.name, custom: s.look });
      this.game = new E.Game({ data: env.data, seats, sub: env.sub, mode: this.cfg.mode, day: this.cfg.day, seed: this.cfg.seed,
        sports: this.cfg.sports, date: this.cfg.date, boost: !!this.cfg.boost, memory: cleanMemory(this.cfg.memory) });
      this.step = 0; this.acc = 0; this.log = []; this.queued = []; this.inTick = false;
      this.clients = new Map();
      this.silent = false;
      this.lastTension = -1;
      this.curRound = null;
      this.game.on(ev => this.dispatch(ev));
    }

    start() { this.game.start(); return this; }

    /* ---------- players ---------- */
    connect(seat, send) {
      this.clients.set(seat, send);
      send({ kind: 'sync', state: this.publicState(seat) });
    }
    disconnect(seat) { this.clients.delete(seat); }

    /* An action from a seat. The seat comes from the connection, never from the message. */
    act(seat, action, args) {
      args = Array.isArray(args) ? args : [];
      if (!Number.isInteger(seat) || seat < 0 || seat >= this.game.seats.length) return { ok: false, why: 'noseat' };
      if (!Object.prototype.hasOwnProperty.call(ACTIONS, action)) return { ok: false, why: 'unknown' };
      args = args.slice(0, ACTIONS[action]);
      if (action === 'submit' && typeof args[0] !== 'string') return { ok: false, why: 'empty' };
      if (action === 'usePower' && args[0] !== 'hint' && args[0] !== 'pick') return { ok: false, why: 'bad' };
      if ((action === 'chooseAmbiguous' || action === 'chooseNutmeg' || action === 'choosePick') && args[0] != null && !Number.isInteger(args[0])) return { ok: false, why: 'bad' };
      if (action === 'varVote') args = [!!args[0]];
      if (action === 'chanceSwipe') {
        // a swipe is at most 80 points of three whole numbers; anything else is turned away before it is logged
        const pts = args[0];
        if (!Array.isArray(pts) || pts.length < 2 || pts.length > 400) return { ok: false, why: 'bad' };
        args = [pts.slice(0, 80).map(p => Array.isArray(p) ? p.slice(0, 3).map(v => Math.round(+v) || 0) : [0, 0, 0])];
      }
      if (this.game.phase === 'over') return { ok: false, why: 'over' };
      // An action that arrives while the clock is mid-step waits for the step to finish, so a replay sees it in the same place.
      if (this.inTick) { this.queued.push([seat, action, args]); return { ok: true, queued: true }; }
      this.log.push({ step: this.step, seat, action, args });
      const r = this.game[action](seat, ...args);
      // Send back only whether it worked and why not: never the answer it matched.
      return typeof r === 'object' && r ? { ok: !!r.ok, why: r.why || null, reason: r.reason || null } : { ok: !!r };
    }

    /* ---------- time ---------- */
    advance(dt) {
      this.acc += Math.min(dt, 0.25);
      while (this.acc >= STEP) { this.acc -= STEP; this.tickOnce(); }
    }
    tickOnce() {
      if (this.game.phase === 'over') return;
      this.inTick = true;
      try { this.game.tick(STEP); } finally { this.inTick = false; }
      this.step++;
      while (this.queued.length) { const [a, b, c] = this.queued.shift(); this.act(a, b, c); }
      const t = Math.round(this.game.tension() * 10) / 10;    // coarse on purpose
      if (t !== this.lastTension) { this.lastTension = t; this.broadcast(() => ({ kind: 'tension', t })); }
    }

    /* ---------- saving and replay ---------- */
    save() { return { v: 1, cfg: this.cfg, step: this.step, log: this.log.slice() }; }

    static restore(saved, env) {
      const room = new Room(saved.cfg, env);
      room.silent = true;
      room.start();
      const log = saved.log || [];
      let k = 0;
      for (let s = 0; s <= saved.step; s++) {
        while (k < log.length && log[k].step === s) { const a = log[k++]; room.act(a.seat, a.action, a.args); }
        if (s < saved.step) room.tickOnce();
      }
      room.silent = false;
      return room;
    }

    /* ---------- what each seat is told ---------- */
    broadcast(make) {
      if (this.silent) return;
      for (const [seat, send] of this.clients) send(make(seat));
    }
    dispatch(ev) {
      // a round has finished when the next one goes up, or at full time: only then is its list shown
      let reveal = null;
      if (ev.type === 'round' || ev.type === 'over') {
        const g = this.game;
        if (this.curRound && (ev.type === 'over' || this.curRound !== g.round)) reveal = revealOf(this.curRound);
        this.curRound = ev.type === 'over' ? null : g.round;
      }
      this.broadcast(seat => {
        const v = this.viewEvent(ev, seat);
        if (reveal) v.reveal = reveal;
        return { kind: 'ev', ev: v, state: this.publicState(seat) };
      });
    }

    viewEvent(ev, me) {
      const g = this.game, out = { type: ev.type };
      for (const k of EV_KEYS) if (ev[k] !== undefined) out[k] = ev[k];
      const mine = ev.seat === me;
      switch (ev.type) {
        case 'round': out.rtype = ev.rtype; out.cat = catView(ev.cat); break;
        case 'reject': if (mine) out.canVar = !!ev.canVar; break;
        case 'ambiguous': if (mine) out.options = ev.options.slice(); else delete out.text; break;
        case 'wrongCard': break;
        case 'nutmeg': if (mine) out.options = ev.options.slice(); break;
        case 'hint': if (mine) out.hint = ev.hint; break;                   // a hint is for the person who used it
        case 'pick': if (mine) out.options = ev.options.map(catView); break;
        case 'var': if (mine) out.record = Object.assign({}, ev.record); out.yes = ev.yes; out.no = ev.no; break;
        case 'varStart': out.text = ev.text; out.voters = ev.voters.slice(); break;
        case 'varVote': out.yes = ev.yes; break;
        case 'varDenied': out.yes = ev.yes; out.no = ev.no; break;
        case 'dummyEarned': case 'dummy': if (mine) out.dummies = ev.dummies; break;
        case 'over': out.result = g.resultFor(me); break;
      }
      // what someone typed goes to the whole table; an offensive one is shown only to whoever typed it
      const hide = this.env.hide;
      if (hide && !mine && typeof out.text === 'string' && hide(out.text)) out.text = '(not shown)';
      if (hide && !mine && ev.type === 'accept' && typeof out.said === 'string' && hide(out.said)) { out.said = '(not shown)'; if (out.name === ev.said) out.name = '(not shown)'; }
      return out;
    }

    publicState(me) {
      const g = this.game, rd = g.round, s = g.seats[me];
      const pend = g.pending && g.pending.seat === me ? g.pending : null;
      return {
        me, mode: g.mode, day: g.day, solo: g.solo, stage: g.stage, bestOf3: g.bestOf3, leg: g.leg, phase: g.phase, holder: g.holder, dir: g.dir,
        tension: Math.round(g.tension() * 10) / 10,
        round: rd ? {
          n: rd.n, rtype: rd.type, typeName: E.TYPE_NAMES[rd.type], cat: catView(rd.cat), whistles: rd.whistles,
          bannedNames: [...rd.banned].map(i => rd.index.entries[i].name),
          said: [...rd.used].map(i => rd.index.entries[i].name)          // answers already given aloud
        } : null,
        seats: g.seats.map(x => ({ name: x.name, kind: x.kind, look: x.ch ? x.ch.id : 'punter', custom: x.custom, status: x.status, cards: x.cards, out: x.out, score: x.score, legs: x.legs, passes: x.passes, chance: x.chance, power: x.power })),
        chanceGame: g.chanceGame ? (({ seat, kind, par, limit, t }) => ({ seat, kind, par, limit, t }))(g.chanceGame) : null,
        mine: s ? {
          dummies: s.dummies, varUsed: s.varUsed, power: s.power, canPick: g.mode !== 'daily',
          hint: s.hint && rd && s.hint.round === rd.n ? s.hint.text : null,
          canVar: !s.varUsed && !!s.lastRejected && g.holder === me && g.phase === 'appeal',
          pending: pend ? { kind: pend.kind, options: pend.kind === 'ambiguous' ? pend.options.map(e => e.name) : pend.kind === 'pick' ? pend.options.map(catView) : (pend.options || []).slice() } : null
        } : null,
        result: g.phase === 'over' ? g.resultFor(me) : null
      };
    }
  }

  function revealOf(rd) {
    const names = rd.index.entries.map(e => e.name);
    return { n: rd.n, title: rd.cat.title, sport: rd.cat.sport, all: names, got: [...rd.used].map(i => names[i]) };
  }
  function catView(c) { return { id: c.id, title: c.title, hint: c.hint || '', sport: c.sport, short: !!c.short }; }

  /* A link that behaves like a network: everything crosses as JSON text, both ways. */
  function localLink(room, seat, onMessage) {
    room.connect(seat, msg => onMessage(JSON.parse(JSON.stringify(msg))));
    return {
      seat,
      act(action, ...args) { return JSON.parse(JSON.stringify(room.act(seat, action, JSON.parse(JSON.stringify(args))))); },
      close() { room.disconnect(seat); }
    };
  }

  /* Keys that must never reach a player. Used by the tests. */
  const SECRET_KEYS = ['answers', 'decoys', 'entries', 'aliases', 'timeLeft', 'known', 'plan', 'seed', 'idx', 'wait', 'index', 'ch', 'knowledge', 'source'];

  const api = { Room, STEP, ACTIONS, localLink, SECRET_KEYS };
  if (isNode) module.exports = api;
  else { root.AT = root.AT || {}; root.AT.room = api; }
})(typeof window !== 'undefined' ? window : globalThis);
