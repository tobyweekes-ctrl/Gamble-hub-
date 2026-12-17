/* Added Time — game engine. No DOM, no drawing, no sound.
   The view calls tick(dt) and the input methods; the engine emits events.
   Every player is a seat; a seat is driven by a human, the AI, or (later) the network. */
(function (root) {
  const isNode = typeof module !== 'undefined' && module.exports;
  const M = isNode ? require('./matcher.js') : root.AT.matcher;
  const AI = isNode ? require('./ai.js') : root.AT.ai;
  const S = isNode ? require('./schedule.js') : root.AT.schedule;

  const T = {
    intro: 1.6,      // category card on screen
    flight: 0.6,     // ball in the air (timer paused)
    whistle: 1.1,    // whistle + card
    exit: 1.3,       // extra time for a red-card exit
    between: 0.3,
    stageWon: 2.6
  };
  const TIMER = {
    classic: { min: 8, max: 22, floor: 7, minFloor: 4 },
    nobig:   { min: 8, max: 22, floor: 7, minFloor: 4 },
    switch:  { min: 8, max: 22, floor: 7, minFloor: 4 },
    quick:   { min: 6, max: 12, floor: 5, minFloor: 3 }
  };
  const TYPE_NAMES = { classic: 'Classic', nobig: 'No Big Ones', switch: 'Switch', quick: 'Quick Feet' };

  class Game {
    constructor(opts) {
      this.data = opts.data;
      this.chars = opts.characters;
      this.mode = opts.mode || 'daily';
      this.day = opts.day || 1;
      this.r = opts.random || Math.random;
      this.listeners = [];
      this.players = [{ id: 'you', name: 'You', human: true, cards: 0, out: false }]
        .concat(this.chars.map(c => ({ id: c.id, name: c.name, human: false, cards: 0, out: false, ch: c })));
      this.stage = 1;
      this.score = 0; this.passes = 0; this.rareCount = 0;
      this.bySport = {};
      this.varUsed = false; this.varLog = [];
      this.playerCards = [];          // ['yellow','red'] history for the share line
      this.phase = 'idle'; this.wait = 0;
      this.queue = this.mode === 'daily'
        ? (() => { const p = S.dailyPlan(this.data, this.day); return p.rounds.concat(p.extra); })()
        : S.practiceQueue(this.data, this.r);
      this.qi = -1;
      this.round = null;
      this.holder = 0; this.dir = 1;
      this.timeLeft = 0; this.turnTime = 0;
      this.pending = null;   // {kind:'ambiguous'|'nutmeg', ...}
      this.lastRejected = null;
      this.exitsUsed = [];
      // Deep cuts: rare answers in a row score more. Every two rare answers earn a Dummy (hold one at a time).
      this.rareStreak = 0; this.bestStreak = 0; this.rareCharge = 0; this.dummies = 0; this.dummiesUsed = 0;
    }

    on(fn) { this.listeners.push(fn); }
    emit(type, payload) { const ev = Object.assign({ type }, payload || {}); this.listeners.forEach(f => f(ev, this)); }

    active() { return this.players.map((p, i) => i).filter(i => !this.players[i].out); }
    nextFrom(i, dir) {
      const n = this.players.length;
      for (let k = 1; k <= n; k++) { const j = ((i + dir * k) % n + n) % n; if (!this.players[j].out) return j; }
      return i;
    }

    start() { this.emit('start', { stage: this.stage }); this.nextRound(); }

    nextRound() {
      this.qi++;
      if (this.qi >= this.queue.length) {
        this.queue = this.queue.concat(S.practiceQueue(this.data, this.r)); // only reached in marathon games
      }
      const q = this.queue[this.qi];
      const index = M.buildIndex(q.cat);
      const banned = new Set(q.type === 'nobig' ? index.entries.filter(e => e.big).map(e => e.idx) : []);
      this.round = {
        n: this.qi + 1, cat: q.cat, type: q.type, index, banned, used: new Set(), custom: new Set(), said: new Set(),
        whistles: 0, maxWhistles: 1, known: {}  // a new topic after every card
      };
      for (const p of this.players) if (!p.human && !p.out) this.round.known[p.id] = AI.learn(p.ch, index, this.stage, this.r);
      this.dir = 1;
      this.phase = 'intro'; this.wait = T.intro;
      const starter = this.round.n === 1 ? 0 : (this.starter != null ? this.starter : 0);
      this.holder = this.players[starter].out ? this.nextFrom(starter, 1) : starter;
      this.emit('round', {
        round: this.round, typeName: TYPE_NAMES[q.type], holder: this.holder,
        bannedNames: [...banned].map(i => index.entries[i].name), sport: q.cat.sport
      });
    }

    startPeriod() {
      const cfg = TIMER[this.round.type];
      this.timeLeft = cfg.min + this.r() * (cfg.max - cfg.min);
      this.periodPasses = 0;
      this.phase = 'live';
      this.emit('kickoff', { holder: this.holder });
      this.beginTurn();
    }

    available() {
      const rd = this.round;
      return rd.index.entries.filter(e => !rd.used.has(e.idx) && !rd.banned.has(e.idx)).length;
    }

    beginTurn() {
      this.turnTime = 0; this.lastRejected = null; this.pending = null;
      const p = this.players[this.holder];
      if (this.available() === 0) {
        this.timeLeft = Math.min(this.timeLeft, 1.4);
        this.emit('empty', { holder: this.holder });
      }
      if (!p.human) {
        this.plan = AI.planTurn({
          ch: p.ch, index: this.round.index, known: this.round.known[p.id] || new Set(), used: this.round.used,
          banned: this.round.banned, periodPasses: this.periodPasses, cards: p.cards, stage: this.stage,
          type: this.round.type, said: this.round.said
        }, this.r);
      } else this.plan = [];
      this.emit('turn', { holder: this.holder, human: p.human });
    }

    /* Tension 0..1 for the view only (rattles, sweat, whistle rising). Never given to the AI. */
    tension() {
      if (this.phase !== 'live' && this.phase !== 'ambiguous') return 0;
      return Math.max(0, Math.min(1, 1 - this.timeLeft / 6));
    }

    tick(dt) {
      if (this.phase === 'idle' || this.phase === 'over') return;
      if (this.phase === 'live' || this.phase === 'ambiguous') {
        this.timeLeft -= dt; this.turnTime += dt;
        if (this.timeLeft <= 0) { this.whistle(); return; }
        while (this.plan.length && this.plan[0].t <= this.turnTime) {
          const s = this.plan.shift();
          this.aiStep(s);
          if (this.phase !== 'live') break;
        }
        return;
      }
      if (this.phase === 'nutmeg') return; // timer paused while you choose
      this.wait -= dt;
      if (this.wait > 0) return;
      switch (this.phase) {
        case 'intro': this.startPeriod(); break;
        case 'flight': this.land(); break;
        case 'whistle': this.afterWhistle(); break;
        case 'between': this.startPeriod(); break;
        case 'stagewon': this.nextStage(); break;
      }
    }

    aiStep(s) {
      const i = this.holder, p = this.players[i];
      if (s.kind === 'think') { this.emit('think', { player: i }); return; }
      this.round.said.add(M.compact(s.text));
      if (s.kind === 'answer') {
        if (this.round.used.has(s.idx)) { this.emit('reject', { player: i, text: s.text, why: 'used' }); return; }
        this.accept(i, this.round.index.entries[s.idx], s.text);
      } else {
        const why = s.kind === 'repeat' ? 'used' : s.kind === 'banned' ? 'banned' : 'wrong';
        const d = this.round.index.decoys.find(x => x.name === s.text);
        this.emit('reject', { player: i, text: s.text, why, reason: d && d.reason });
      }
    }

    /* Human input. Returns a result object the UI can explain. */
    submit(text) {
      text = String(text || '').trim();
      if (!text) return { ok: false, why: 'empty' };
      if (this.phase !== 'live' || !this.players[this.holder].human) return { ok: false, why: 'notyours' };
      const rd = this.round;
      const res = M.lookup(rd.index, text);
      if (!res.matches.length) {
        if (rd.custom.has(M.compact(text))) return this.reject(text, 'used');
        this.lastRejected = { text, cat: rd.cat.id };
        return this.reject(text, 'wrong', res.decoy && res.decoy.reason, true);
      }
      const free = res.matches.filter(e => !rd.used.has(e.idx) && !rd.banned.has(e.idx));
      if (free.length === 1) return this.accept(0, free[0], text);
      if (free.length > 1) {
        this.phase = 'ambiguous';
        this.pending = { kind: 'ambiguous', options: free, text };
        this.emit('ambiguous', { text, options: free.map(e => ({ idx: e.idx, name: e.name })) });
        return { ok: false, why: 'ambiguous', options: free };
      }
      const anyUsed = res.matches.find(e => rd.used.has(e.idx));
      if (anyUsed) return this.reject(anyUsed.name, 'used');
      return this.reject(res.matches[0].name, 'banned');
    }

    reject(text, why, reason, varable) {
      this.emit('reject', { player: 0, text, why, reason, canVar: !!varable && !this.varUsed });
      return { ok: false, why, reason };
    }

    chooseAmbiguous(idx) {
      if (this.phase !== 'ambiguous') return;
      const e = this.round.index.entries[idx];
      this.phase = 'live'; this.pending = null;
      if (idx == null || !e) { this.emit('reject', { player: 0, text: '', why: 'cancel' }); return; }
      this.accept(0, e, e.name);
    }

    useVar() {
      if (this.varUsed || !this.lastRejected || this.phase !== 'live' || !this.players[this.holder].human) return false;
      this.varUsed = true;
      const rec = { text: this.lastRejected.text, category: this.round.cat.title, categoryId: this.round.cat.id,
        sport: this.round.cat.sport, day: this.mode === 'daily' ? this.day : null, date: new Date().toISOString().slice(0, 10) };
      this.varLog.push(rec);
      this.round.custom.add(M.compact(rec.text));
      this.emit('var', { record: rec });
      this.accept(0, null, rec.text, true);
      return true;
    }

    accept(i, entry, said, viaVar) {
      const rd = this.round, p = this.players[i];
      if (entry) rd.used.add(entry.idx);
      const rare = !!(entry && entry.rare);
      let bonus = 0, earned = false;
      if (p.human) {
        this.passes++;
        if (rare) {
          this.rareStreak++; this.bestStreak = Math.max(this.bestStreak, this.rareStreak);
          bonus = Math.min(5, 1 + this.rareStreak);          // +2, +3, +4, then +5
          if (this.dummies < 1 && ++this.rareCharge >= 2) { this.dummies = 1; this.rareCharge = 0; earned = true; }
        } else if (entry) this.rareStreak = 0;
        this.score += 1 + bonus;
        if (rare) this.rareCount++;
        this.bySport[rd.cat.sport] = (this.bySport[rd.cat.sport] || 0) + 1;
      }
      this.periodPasses++;
      this.emit('accept', { player: i, name: entry ? entry.name : said, said, rare, viaVar: !!viaVar, score: this.score, bonus, streak: p.human ? this.rareStreak : 0 });
      if (earned) this.emit('dummyEarned', { dummies: this.dummies });
      if (rd.type === 'switch' && this.r() < 0.3) { this.dir *= -1; this.emit('switch', { dir: this.dir }); }
      if (p.human && rare && this.active().length > 2) {
        this.phase = 'nutmeg';
        this.pending = { kind: 'nutmeg' };
        this.emit('nutmeg', { options: this.active().filter(j => j !== 0) });
        return { ok: true, nutmeg: true };
      }
      this.passTo(this.nextFrom(i, this.dir));
      return { ok: true, rare };
    }

    chooseNutmeg(j) {
      if (this.phase !== 'nutmeg') return;
      if (j == null || j === 0 || this.players[j].out) j = this.nextFrom(0, this.dir);
      this.passTo(j, true);
    }

    /* Dummy: step over the ball and let it run on to the next player. No points, and the clock is NOT
       topped up, so whoever gets it inherits whatever time is left. */
    useDummy() {
      if (this.dummies < 1 || this.phase !== 'live' || !this.players[this.holder].human) return false;
      this.dummies--; this.dummiesUsed++;
      const j = this.nextFrom(0, this.dir);
      this.emit('dummy', { from: 0, to: j, dummies: this.dummies });
      this.passTo(j, false, true);
      return true;
    }

    passTo(j, nutmeg, dummy) {
      // The reset floor shrinks as a period goes on (one second every 3 passes), so a long run of quick
      // passes can't hold the whistle off for ever.
      const cfg = TIMER[this.round.type];
      const floor = Math.max(cfg.minFloor, cfg.floor - this.periodPasses / 3);
      if (!dummy && this.timeLeft < floor) this.timeLeft = floor;
      const from = this.holder;
      this.phase = 'flight'; this.wait = T.flight; this.nextHolder = j;
      this.emit('pass', { from, to: j, nutmeg: !!nutmeg, dummy: !!dummy, sport: this.round.cat.sport, duration: T.flight });
    }

    land() {
      this.holder = this.nextHolder;
      this.phase = 'live';
      this.emit('land', { holder: this.holder });
      this.beginTurn();
    }

    whistle() {
      const i = this.holder, p = this.players[i];
      this.phase = 'whistle'; this.plan = []; this.pending = null;
      p.cards++;
      if (p.human) this.rareStreak = 0;
      const red = p.cards >= 2;
      if (p.human) this.playerCards.push(red ? 'red' : 'yellow');
      let exit = null;
      if (red) {
        p.out = true;
        const all = ['trapdoor', 'hook', 'spring', 'flip', 'claw', 'topple'];
        const left = all.filter(x => !this.exitsUsed.includes(x));
        exit = (left.length ? left : all)[Math.floor(this.r() * (left.length || all.length))];
        this.exitsUsed.push(exit);
      }
      this.wait = T.whistle + (red ? T.exit : 0);
      this.round.whistles++;
      this.emit('whistle', { player: i, card: red ? (p.cards === 2 ? 'second' : 'red') : 'yellow', red, exit });
    }

    afterWhistle() {
      const i = this.holder;
      if (this.players[0].out) { this.finish(); return; }
      const left = this.active();
      if (left.length === 1) { // only you
        this.phase = 'stagewon'; this.wait = T.stageWon;
        this.emit('stagewon', { stage: this.stage, score: this.score });
        return;
      }
      this.starter = this.players[i].out ? this.nextFrom(i, 1) : i;
      if (this.round.whistles >= this.round.maxWhistles || this.available() < 3) { this.nextRound(); return; }
      this.holder = this.starter;
      this.phase = 'between'; this.wait = T.between;
      this.emit('restart', { holder: this.holder });
    }

    nextStage() {
      this.stage++;
      for (const p of this.players) { p.out = false; p.cards = 0; }
      this.exitsUsed = [];
      this.starter = 0;
      this.emit('stage', { stage: this.stage });
      this.nextRound();
    }

    finish() {
      this.phase = 'over';
      let best = null, bestN = 0;
      for (const k in this.bySport) if (this.bySport[k] > bestN) { best = k; bestN = this.bySport[k]; }
      this.result = {
        mode: this.mode, day: this.day, passes: this.passes, score: this.score, rare: this.rareCount, stage: this.stage,
        tablesWon: this.stage - 1, cards: this.playerCards.slice(), bestSport: best ? this.data.SPORTS[best].name : null, varLog: this.varLog,
        bestStreak: this.bestStreak, dummiesUsed: this.dummiesUsed
      };
      this.emit('over', { result: this.result });
    }
  }

  const api = { Game, T, TIMER, TYPE_NAMES };
  if (isNode) module.exports = api;
  else { root.AT = root.AT || {}; root.AT.engine = api; }
})(typeof window !== 'undefined' ? window : globalThis);
