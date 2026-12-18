/* Added Time — game engine. No DOM, no drawing, no sound, no clock, no Math.random.
   Runs the same in a browser or on a server. Everything random comes from the seed, so a game can be
   replayed exactly from its seed and its list of actions (see room.js).

   A table has 2 to 10 seats. Each seat is a person ('human') or a computer player ('bot').
   A person can drop out ('away'); a stand-in (the Sub) plays for them until they come back.
   Every input method takes the seat that made it, and every event says which seat it is about. */
(function (root) {
  const isNode = typeof module !== 'undefined' && module.exports;
  const M = isNode ? require('./matcher.js') : root.AT.matcher;
  const AI = isNode ? require('./ai.js') : root.AT.ai;
  const S = isNode ? require('./schedule.js') : root.AT.schedule;
  const MG = isNode ? require('./minigames.js') : root.AT.minigames;

  const T = {
    intro: 1.6,      // category card on screen
    flight: 0.6,     // ball in the air (timer paused)
    whistle: 1.1,    // whistle + card
    exit: 1.3,       // extra time for a red-card exit
    between: 0.3,
    stageWon: 2.6,
    legWon: 3.2,
    nutmeg: 8,       // a person gets this long to pick a nutmeg victim, then it picks itself
    chance: 6,       // the second-chance swipe game: one shot within this long
    chanceShow: 4.6, // the shot, a slow-motion finish if it's close, and a short replay, watched by everyone
    appeal: 5,       // after a wrong answer, this long to call VAR (or say fair enough) before the ball moves on
    varVote: 12,     // VAR: this long for everyone to vote, then missing votes don't count
    pick: 8          // power-up: this long to choose the next category (the clock is stopped), then the first is taken
  };
  /* A hint shows the first letter of each word and a dot for every other letter: "Kevin Durant" -> "K···· D·····". */
  function hintPattern(name) { return String(name).replace(/[A-Za-z\u00C0-\u024F]+/g, w => w[0] + '\u00b7'.repeat(w.length - 1)); }
  const CHANCE_GAMES = MG.KINDS;
  const TIMER = {
    classic: { min: 8, max: 22, floor: 7, minFloor: 4 },
    nobig:   { min: 8, max: 22, floor: 7, minFloor: 4 },
    switch:  { min: 8, max: 22, floor: 7, minFloor: 4 },
    quick:   { min: 6, max: 12, floor: 5, minFloor: 3 }
  };
  /* Every turn gets the same clock, topped up in full on each pass. */
  const TURN = { classic: 10, nobig: 10, switch: 10, quick: 7 };
  const TYPE_NAMES = { classic: 'Classic', nobig: 'No Big Ones', switch: 'Switch', quick: 'Quick Feet' };
  const MIN_SEATS = 2, MAX_SEATS = 10;
  const EXITS = ['trapdoor', 'hook', 'spring', 'flip', 'claw', 'topple', 'sulk', 'spinout'];

  /* Categories a full game needs without repeating one: every whistle ends a round, and a table of n
     can see up to 2(n-1)+1 whistles. Two spare for rounds that run dry without a whistle. */
  /* A person's look is five small numbers; anything else is dropped. */
  function cleanLook(l) {
    if (!l || typeof l !== 'object') return null;
    const o = {}; for (const k of ['hair', 'hat', 'kit', 'col', 'skin']) o[k] = Math.max(0, Math.min(20, l[k] | 0));
    return o;
  }
  /* Two or three at the table play best of three legs, so they need about two legs' worth. */
  function categoriesNeeded(n) { const leg = 2 * (n - 1) + 1; return n <= LEG_SEATS ? 2 * leg + 2 : leg + 2; }
  const LEG_SEATS = 3, LEGS_TO_WIN = 2;

  class Game {
    constructor(opts) {
      this.data = opts.data;
      this.mode = opts.mode || 'daily';               // 'daily' | 'practice' | 'party'
      this.day = opts.day || 1;
      this.seed = (opts.seed >>> 0) || 1;
      this.r = S.rng(this.seed);
      this.date = opts.date || null;
      this.sub = opts.sub || null;                    // character that stands in for someone who has gone
      const list = opts.seats;
      if (!Array.isArray(list) || list.length < MIN_SEATS || list.length > MAX_SEATS) throw new Error('A table needs 2 to 10 seats');
      this.seats = list.map((s, i) => ({
        i, kind: s.kind === 'bot' ? 'bot' : 'human', name: String(s.name || (s.ch && s.ch.name) || 'Player ' + (i + 1)).trim().slice(0, 14) || 'Player ' + (i + 1),
        custom: s.kind === 'bot' ? null : cleanLook(s.custom),
        ch: s.kind === 'bot' ? s.ch : null, status: 'here',
        cards: 0, out: false, score: 0, legs: 0, passes: 0, rare: 0, rareStreak: 0, bestStreak: 0, rareCharge: 0,
        dummies: 0, dummiesUsed: 0, power: 0, powersUsed: 0, hint: null, picked: [], chance: false, chanceUsed: false, varUsed: false, varLog: [], bySport: {}, cardsLog: [], lastRejected: null
      }));
      // a house rule for practice and party (and for trying things out): every person starts with both
      if (opts.boost && this.mode !== 'daily') for (const s of this.seats) if (s.kind === 'human') { s.power = 1; s.chance = true; }
      // no two seats share a name (whatever the case): a later clash gets a number
      const taken = new Set();
      for (const s of this.seats) {
        let nm = s.name, k = 2;
        while (taken.has(nm.toLowerCase())) nm = s.name.slice(0, 11) + ' ' + k++;
        s.name = nm; taken.add(nm.toLowerCase());
      }
      if (this.seats.some(s => s.kind === 'bot' && !s.ch)) throw new Error('A computer seat needs a character');
      const humans = this.seats.filter(s => s.kind === 'human').length;
      // One person against the computer: clear the table and a tougher one is set up. Otherwise one table, last one standing.
      this.solo = humans === 1 && this.mode !== 'party';
      this.listeners = [];
      this.stage = 1;
      // two or three at the table: best of three legs, each one last one standing
      this.bestOf3 = !this.solo && this.seats.length <= LEG_SEATS;
      this.leg = 1; this.legWinners = [];
      this.phase = 'idle'; this.wait = 0;
      this.sports = opts.sports && opts.sports.length ? opts.sports.slice() : null;
      this.queue = this.mode === 'daily'
        ? (() => { const p = S.dailyPlan(this.data, this.day); return p.rounds.concat(p.extra); })()
        : S.gameQueue(this.data, this.sports, this.r, opts.memory);
      this.seenBefore = (opts.memory && Array.isArray(opts.memory.order)) ? opts.memory.order.slice() : [];   // this phone's earlier games, oldest first
      this.qi = -1;
      this.round = null;
      this.holder = 0; this.dir = 1; this.starter = null;
      this.timeLeft = 0; this.turnTime = 0; this.periodPasses = 0;
      this.plan = [];
      this.pending = null;   // {kind:'ambiguous'|'nutmeg', seat, ...}
      this.exitsUsed = [];
      this.outOrder = [];
      this.result = null;
    }

    on(fn) { this.listeners.push(fn); }
    emit(type, payload) { const ev = Object.assign({ type }, payload || {}); this.listeners.forEach(f => f(ev, this)); }

    /* Who is thinking for a seat: a character for a computer seat or an absent person, null for a person at the table. */
    brain(i) { const s = this.seats[i]; return s.kind === 'bot' ? s.ch : s.status === 'away' ? this.sub : null; }
    controlledByPerson(i) { return this.seats[i].kind === 'human' && this.seats[i].status === 'here'; }
    active() { return this.seats.filter(s => !s.out).map(s => s.i); }
    humansIn() { return this.seats.filter(s => s.kind === 'human' && !s.out).map(s => s.i); }
    nextFrom(i, dir) {
      const n = this.seats.length;
      for (let k = 1; k <= n; k++) { const j = ((i + dir * k) % n + n) % n; if (!this.seats[j].out) return j; }
      return i;
    }

    start() {
      this.starter = this.solo ? this.seats.find(s => s.kind === 'human').i : Math.floor(this.r() * this.seats.length);
      this.emit('start', { stage: this.stage, seats: this.seats.length });
      this.nextRound();
    }

    nextRound() {
      this.qi++;
      if (this.qi >= this.queue.length) this.queue = this.queue.concat(S.gameQueue(this.data, this.sports, this.r, { order: this.queue.map(q => q.cat.id) })); // marathon games only: everything's been played, oldest first
      const q = this.queue[this.qi];
      const index = M.buildIndex(q.cat);
      const type = q.type === 'nobig' ? 'classic' : q.type;   // no banned answers any more; old schedules still say nobig
      const banned = new Set();
      this.round = {
        n: this.qi + 1, cat: q.cat, type, t: 0,
        fuse: this.solo ? Infinity : 30 + this.r() * 30,   // hidden fuse: at a table, whoever holds the ball after 30-60 s of play on a topic is booked
        index, banned, used: new Set(), custom: new Set(), said: new Set(),
        whistles: 0, maxWhistles: 1, known: {}, wrongBy: new Set(), wrongs: 0,  // a new topic after every card
        powerGiven: false, pickedBy: q.pickedBy != null ? q.pickedBy : null
      };
      for (const s of this.seats) if (!s.out && this.brain(s.i)) this.knownFor(s.i);
      this.dir = 1;
      this.phase = 'intro'; this.wait = T.intro;
      const st = this.starter != null ? this.starter : 0;
      this.holder = this.seats[st].out ? this.nextFrom(st, 1) : st;
      this.emit('round', {
        seat: this.holder, n: this.round.n, cat: q.cat, rtype: type, typeName: TYPE_NAMES[type],
        bannedNames: [...banned].map(i => index.entries[i].name), sport: q.cat.sport, pickedBy: this.round.pickedBy
      });
    }

    knownFor(i) {
      const rd = this.round;
      if (!rd.known[i]) rd.known[i] = AI.learn(this.brain(i), rd.index, this.stage, this.r);
      return rd.known[i];
    }

    startPeriod() {
      this.timeLeft = TURN[this.round.type] || 10;
      this.periodPasses = 0; this.periodT = 0;
      this.phase = 'live';
      this.emit('kickoff', { seat: this.holder });
      this.beginTurn();
    }

    available() {
      const rd = this.round;
      return rd.index.entries.filter(e => !rd.used.has(e.idx) && !rd.banned.has(e.idx)).length;
    }

    beginTurn() {
      this.turnTime = 0; this.pending = null;
      this.seats[this.holder].lastRejected = null;
      // a new topic when the answers run out, or when the ball comes back round to someone who got this one wrong
      if (this.available() === 0 || this.round.wrongBy.has(this.holder)) {
        this.emit(this.available() === 0 ? 'empty' : 'swap', { seat: this.holder });
        this.swapTopic(this.holder); return;
      }
      this.makePlan();
      this.emit('turn', { seat: this.holder, person: this.controlledByPerson(this.holder) });
    }

    makePlan() {
      const i = this.holder, ch = this.brain(i), s = this.seats[i];
      this.plan = ch ? AI.planTurn({
        ch, index: this.round.index, known: this.knownFor(i), used: this.round.used, banned: this.round.banned,
        periodPasses: this.periodPasses, cards: s.cards, stage: this.stage, type: this.round.type, said: this.round.said
      }, this.r).map(st => Object.assign({}, st, { t: st.t + this.turnTime })) : [];
    }

    /* Tension 0..1 for the view only (rattles, sweat, whistle rising). Never given to the AI. */
    /* Tension 0..1 for the view only (rattles, sweat, the lights going down). It grows with how long this period
       has run, never with the time left, so nothing on screen can tell anyone when the whistle will go. */
    tension() {
      if (this.phase !== 'live' && this.phase !== 'ambiguous') return 0;
      return Math.max(0, Math.min(1, (3 - this.timeLeft) / 3));   // nothing until the last three seconds
    }

    tick(dt) {
      if (this.phase === 'idle' || this.phase === 'over') return;
      if (this.phase === 'live' || this.phase === 'ambiguous') {
        this.timeLeft -= dt; this.turnTime += dt; this.periodT = (this.periodT || 0) + dt; this.round.t += dt;
        if (this.timeLeft <= 0 || this.round.t >= this.round.fuse) { this.whistle(); return; }   // the clock, or the topic's hidden fuse
        while (this.phase === 'live' && this.plan.length && this.plan[0].t <= this.turnTime) this.aiStep(this.plan.shift());
        return;
      }
      if (this.phase === 'chance') {
        const c = this.chanceGame; c.t += dt;
        if (c.botAt != null && c.t >= c.botAt) { const b = this.brain(c.seat); this.resolveChance(MG.botSwipe(c.par, this.r, b && b.skill != null ? b.skill : 0.5)); return; }
      }
      if (this.phase === 'var') {      // computer players vote after a moment's thought
        const v = this.pending;
        for (const j of v.voters) if (!(j in v.votes) && v.botAt[j] != null && v.t >= v.botAt[j]) this.varVote(j, this.r() < 0.45, true);
        if (this.phase === 'var') v.t += dt;
      }
      this.wait -= dt;
      if (this.wait > 0) return;
      switch (this.phase) {
        case 'intro': this.startPeriod(); break;
        case 'flight': this.land(); break;
        case 'whistle': this.afterWhistle(); break;
        case 'between': this.startPeriod(); break;
        case 'stagewon': this.nextStage(); break;
        case 'legwon': this.nextLeg(); break;
        case 'nutmeg': this.chooseNutmeg(this.pending.seat, null); break;   // too slow: it picks itself
        case 'chance': this.resolveChance(null); break;                     // no shot in time
        case 'pick': this.choosePick(this.pending.seat, null); break;       // too slow: the first option
        case 'appeal': this.wrongOut(this.pending.seat); break;               // no VAR called: the ball moves on
        case 'var': this.resolveVar(); break;                                // time up: the votes in are the votes
      }
    }

    aiStep(s) {
      const i = this.holder;
      if (s.kind === 'think') { this.emit('think', { seat: i }); return; }
      this.round.said.add(M.compact(s.text));
      if (s.kind === 'answer') {
        if (this.round.used.has(s.idx)) { this.emit('reject', { seat: i, text: s.text, why: 'used' }); return; }
        this.accept(i, this.round.index.entries[s.idx], s.text);
      } else {
        const why = s.kind === 'repeat' ? 'used' : s.kind === 'banned' ? 'banned' : 'wrong';
        const d = this.round.index.decoys.find(x => x.name === s.text);
        this.emit('reject', { seat: i, text: s.text, why, reason: d && d.reason });
        if (why === 'wrong') this.wrongOut(i);
      }
    }

    /* ---------------- inputs: every one names its seat ---------------- */
    mayAct(seat) { return seat === this.holder && this.controlledByPerson(seat); }

    submit(seat, text) {
      text = String(text || '').trim().slice(0, 80);
      if (!text) return { ok: false, why: 'empty' };
      if (this.phase !== 'live' || !this.mayAct(seat)) return { ok: false, why: 'notyours' };
      const rd = this.round, me = this.seats[seat];
      this.round.said.add(M.compact(text));
      const res = M.lookup(rd.index, text);
      if (!res.matches.length) {
        if (rd.custom.has(M.compact(text))) return this.reject(seat, text, 'used');
        me.lastRejected = { text, cat: rd.cat.id };
        const out = this.reject(seat, text, 'wrong', res.decoy && res.decoy.reason, true);
        // a wrong answer: a moment to call VAR, then the ball moves on (with nothing to appeal, straight away)
        if (!me.varUsed) { this.phase = 'appeal'; this.wait = T.appeal; this.plan = []; this.pending = { kind: 'appeal', seat }; }
        else this.wrongOut(seat);
        return out;
      }
      const free = res.matches.filter(e => !rd.used.has(e.idx) && !rd.banned.has(e.idx));
      if (free.length === 1 && !res.confirm) return this.accept(seat, free[0], text);
      if (free.length > 1 || (free.length === 1 && res.confirm)) {   // several fit, or a loose guess: ask
        this.phase = 'ambiguous';
        this.pending = { kind: 'ambiguous', seat, options: free, text };
        this.emit('ambiguous', { seat, text, options: free.map(e => e.name) });
        return { ok: false, why: 'ambiguous', options: free.map(e => e.name) };
      }
      const anyUsed = res.matches.find(e => rd.used.has(e.idx));
      if (anyUsed) return this.reject(seat, anyUsed.name, 'used');
      return this.reject(seat, res.matches[0].name, 'banned');
    }

    reject(seat, text, why, reason, varable) {
      this.emit('reject', { seat, text, why, reason, canVar: !!varable && !this.seats[seat].varUsed });
      return { ok: false, why, reason };
    }

    /* k is the option's position in the list the seat was shown; null means neither. */
    chooseAmbiguous(seat, k) {
      if (this.phase !== 'ambiguous' || !this.pending || this.pending.seat !== seat) return false;
      const e = k == null ? null : this.pending.options[k];
      this.phase = 'live'; this.pending = null;
      if (!e) { this.emit('reject', { seat, text: '', why: 'cancel' }); return true; }
      this.accept(seat, e, e.name);
      return true;
    }

    /* A wrong answer is a card, the same as being caught by the whistle: a yellow, or a red on your second.
       Every card brings a new topic. (Built for online tables of real people, where nobody freezes for long.) */
    wrongOut(seat) {
      const rd = this.round;
      this.pending = null; this.phase = 'live';
      rd.wrongBy.add(seat); rd.wrongs++;
      this.holder = seat;
      this.emit('wrongCard', { seat });
      this.wrongCardBy = seat;   // booked, but the topic carries on
      this.whistle();
    }

    /* A fresh topic straight away, with the ball staying where it is. */
    swapTopic(seat) {
      this.starter = seat;
      this.nextRound();
    }

    /* VAR: everyone else at the table votes. More yes than no, and the answer stands. */
    /* "Fair enough": no VAR, take the card now. */
    declineVar(seat) {
      if (this.phase !== 'appeal' || !this.pending || this.pending.seat !== seat || !this.controlledByPerson(seat)) return false;
      this.wrongOut(seat);
      return true;
    }

    useVar(seat) {
      const me = this.seats[seat];
      if (!me || me.varUsed || !me.lastRejected || this.phase !== 'appeal' || !this.pending || this.pending.seat !== seat || !this.controlledByPerson(seat)) return false;
      me.varUsed = true;
      const voters = this.active().filter(j => j !== seat), botAt = {};
      for (const j of voters) if (!this.controlledByPerson(j)) botAt[j] = 1.2 + this.r() * 2.5;
      this.phase = 'var'; this.wait = T.varVote;
      this.pending = { kind: 'var', seat, text: me.lastRejected.text, voters, votes: {}, botAt, t: 0 };
      this.emit('varStart', { seat, text: me.lastRejected.text, voters });
      return true;
    }

    varVote(seat, yes, bot) {
      const v = this.pending;
      if (this.phase !== 'var' || !v || !v.voters.includes(seat) || seat in v.votes) return false;
      if (!bot && !this.controlledByPerson(seat)) return false;
      v.votes[seat] = !!yes;
      this.emit('varVote', { seat, yes: !!yes });
      if (Object.keys(v.votes).length === v.voters.length) this.resolveVar();
      return true;
    }

    resolveVar() {
      const v = this.pending, seat = v.seat, me = this.seats[seat];
      const yes = Object.values(v.votes).filter(x => x).length, no = Object.values(v.votes).filter(x => !x).length;
      this.pending = null; this.phase = 'live';
      if (yes <= no) { this.emit('varDenied', { seat, yes, no }); this.wrongOut(seat); return; }
      const rec = { text: me.lastRejected.text, category: this.round.cat.title, categoryId: this.round.cat.id,
        sport: this.round.cat.sport, day: this.mode === 'daily' ? this.day : null, date: this.date };
      me.varLog.push(rec);
      this.round.custom.add(M.compact(rec.text));
      this.emit('var', { seat, record: rec, yes, no });
      this.accept(seat, null, rec.text, true);
      return true;
    }

    accept(i, entry, said, viaVar) {
      const rd = this.round, s = this.seats[i];
      if (entry) rd.used.add(entry.idx);
      const rare = !!(entry && entry.rare);
      let bonus = 0, earned = false;
      s.passes++;
      if (rare) {
        s.rareStreak++; s.bestStreak = Math.max(s.bestStreak, s.rareStreak);
        bonus = Math.min(5, 1 + s.rareStreak);          // +2, +3, +4, then +5
        s.rare++;
        // Dummies are for people: two rare answers earn one, and you can hold one at a time.
        if (s.kind === 'human' && s.dummies < 1 && ++s.rareCharge >= 2) { s.dummies = 1; s.rareCharge = 0; earned = true; }
        // The first rare answer of the game earns a second chance (one per person per game).
        if (s.kind === 'human' && !s.chance && !s.chanceUsed) { s.chance = true; this.emit('chanceEarned', { seat: i }); }
        // The round's first rare find by a person earns a power-up (hold one): a hint, or pick the next category.
        if (s.kind === 'human' && !rd.powerGiven && s.power < 1) { s.power = 1; rd.powerGiven = true; this.emit('powerEarned', { seat: i }); }
      } else if (entry) s.rareStreak = 0;
      s.score += 1 + bonus;
      s.bySport[rd.cat.sport] = (s.bySport[rd.cat.sport] || 0) + 1;
      this.periodPasses++;
      this.emit('accept', { seat: i, name: entry ? entry.name : said, said, rare, viaVar: !!viaVar, score: s.score, bonus, streak: s.rareStreak });
      if (earned) this.emit('dummyEarned', { seat: i, dummies: s.dummies });
      if (rd.type === 'switch' && this.r() < 0.3) { this.dir *= -1; this.emit('switch', { seat: i, dir: this.dir }); }
      const others = this.active().filter(j => j !== i);
      if (rare && others.length > 1) {
        if (this.controlledByPerson(i)) {
          this.phase = 'nutmeg'; this.wait = T.nutmeg;
          this.pending = { kind: 'nutmeg', seat: i, options: others };
          this.emit('nutmeg', { seat: i, options: others });
          return { ok: true, nutmeg: true };
        }
        this.passTo(others[Math.floor(this.r() * others.length)], true);   // the computer picks a victim at random
        return { ok: true, rare };
      }
      this.passTo(this.nextFrom(i, this.dir));
      return { ok: true, rare };
    }

    chooseNutmeg(seat, j) {
      if (this.phase !== 'nutmeg' || !this.pending || this.pending.seat !== seat) return false;
      if (j == null || j === seat || !this.seats[j] || this.seats[j].out) j = this.nextFrom(seat, this.dir);
      this.pending = null;
      this.passTo(j, true);
      return true;
    }

    /* Dummy: step over the ball and let it run on to the next player. No points, and the clock is NOT
       topped up, so whoever gets it inherits whatever time is left. */
    useDummy(seat) {
      const me = this.seats[seat];
      if (!me || me.dummies < 1 || this.phase !== 'live' || !this.mayAct(seat)) return false;
      me.dummies--; me.dummiesUsed++;
      const j = this.nextFrom(seat, this.dir);
      this.emit('dummy', { seat, to: j, dummies: me.dummies });
      this.passTo(j, false, true);
      return true;
    }

    /* Power-up, on your own ball. 'hint': the first letters of one answer still to be had, for you only.
       'pick': choose the next category from three, any sport (not in the daily, which stays the same for everyone). */
    usePower(seat, kind) {
      const me = this.seats[seat], rd = this.round;
      if (!me || me.power < 1 || this.phase !== 'live' || !this.mayAct(seat)) return false;
      if (kind === 'hint') {
        const free = rd.index.entries.filter(e => !rd.used.has(e.idx) && !rd.banned.has(e.idx));
        if (!free.length) return false;
        const easy = free.filter(e => e.big), pool = easy.length ? easy : free.filter(e => !e.rare).length ? free.filter(e => !e.rare) : free;
        const e = pool[Math.floor(this.r() * pool.length)];
        me.power--; me.powersUsed++;
        me.hint = { round: rd.n, text: hintPattern(e.name) };
        this.emit('hint', { seat, hint: me.hint.text });
        return true;
      }
      if (kind === 'pick') {
        if (this.mode === 'daily') return false;
        const played = new Set(this.queue.slice(0, this.qi + 1).map(q => q.cat.id));
        // offer topics this phone hasn't had yet; once there aren't enough, the ones it had longest ago
        const age = new Map(this.seenBefore.map((id, k) => [id, k]));
        const left = this.data.CATEGORIES.filter(c => !played.has(c.id));
        let pool = left.filter(c => !age.has(c.id));
        if (pool.length < 3) pool = pool.concat(left.filter(c => age.has(c.id)).sort((x, y) => age.get(x.id) - age.get(y.id)).slice(0, 3 - pool.length));
        const opts = [], sports = new Set();
        while (pool.length && opts.length < 3) {
          const c = pool.splice(Math.floor(this.r() * pool.length), 1)[0];
          if (sports.has(c.sport) && pool.some(x => !sports.has(x.sport))) continue;
          sports.add(c.sport); opts.push(c);
        }
        if (!opts.length) return false;
        me.power--; me.powersUsed++;
        this.phase = 'pick'; this.wait = T.pick;
        this.pending = { kind: 'pick', seat, options: opts };
        this.emit('pick', { seat, options: opts });
        return true;
      }
      return false;
    }

    /* k is the option's position; null (or too slow) takes the first. Play carries on with the clock where it was. */
    choosePick(seat, k) {
      if (this.phase !== 'pick' || !this.pending || this.pending.seat !== seat) return false;
      const opts = this.pending.options, c = opts[Number.isInteger(k) && opts[k] ? k : 0];
      this.queue = this.queue.slice(0, this.qi + 1).concat([{ cat: c, type: 'classic', pickedBy: seat }], this.queue.slice(this.qi + 1).filter(q => q.cat.id !== c.id));
      this.seats[seat].picked.push(c.id);
      this.pending = null; this.phase = 'live';
      this.emit('picked', { seat, name: c.title, sport: c.sport });
      return true;
    }

    /* A person drops out or comes back. While away, the Sub plays their turns. */
    setStatus(seat, status) {
      const s = this.seats[seat];
      if (!s || s.kind !== 'human' || (status !== 'here' && status !== 'away') || s.status === status) return false;
      s.status = status;
      this.emit('status', { seat, status });
      if (seat === this.holder && this.phase !== 'over') {
        if (status === 'away') {
          if (this.phase === 'ambiguous') { this.phase = 'live'; this.pending = null; }
          if (this.phase === 'nutmeg') { this.chooseNutmeg(seat, null); return true; }
          if (this.phase === 'pick') this.choosePick(seat, null);
          if (this.phase === 'chance' && this.chanceGame && this.chanceGame.seat === seat) this.chanceGame.botAt = Math.max(0, this.chanceGame.t) + 0.5 + this.r() * 2;
          if (this.phase === 'live') this.makePlan();
        } else if (this.phase === 'live') this.plan = [];
      }
      return true;
    }

    passTo(j, nutmeg, dummy) {
      // The reset floor shrinks as a period goes on (one second every 3 passes), so a long run of quick
      // passes can't hold the whistle off for ever.
      const cfg = TIMER[this.round.type];
      const floor = Math.max(cfg.minFloor, cfg.floor - this.periodPasses / 3);
      const from = this.holder;
      // a near miss: passed with under a second on the clock. Said after the fact, and the clock has just been topped up.
      // (never for a dummy: the clock isn't topped up, so it would tell the next person they're nearly out of time)
      const close = !dummy && this.timeLeft < 1;
      if (!dummy) this.timeLeft = TURN[this.round.type] || 10;
      this.phase = 'flight'; this.wait = T.flight; this.nextHolder = j; this.plan = [];
      this.emit('pass', { seat: from, from, to: j, nutmeg: !!nutmeg, dummy: !!dummy, sport: this.round.cat.sport, duration: T.flight, close });
    }

    land() {
      this.holder = this.nextHolder;
      this.phase = 'live';
      this.emit('land', { seat: this.holder });
      this.beginTurn();
    }

    whistle() {
      const i = this.holder, s = this.seats[i];
      this.phase = 'whistle'; this.plan = []; this.pending = null;
      s.cards++; s.rareStreak = 0;
      const red = s.cards >= 2;
      s.cardsLog.push(red ? 'red' : 'yellow');
      this.round.whistles++;
      if (red && s.chance) {
        // Second chance: one swipe at a penalty, a dart or a pot to stay in on a yellow.
        s.chance = false; s.chanceUsed = true;
        const sp = this.round.cat.sport;
        const kind = sp === 'darts' ? 'darts' : sp === 'football' ? 'penalty' : sp === 'snooker' ? 'snooker' : CHANCE_GAMES[Math.floor(this.r() * 3)];
        const lim = (MG.LIMITS && MG.LIMITS[kind]) || T.chance;
        const c = { seat: i, kind, par: MG.setup(kind, this.r), limit: lim, t: -T.whistle, botAt: null };
        if (!this.controlledByPerson(i)) c.botAt = 1.2 + this.r() * 2.5;   // the Sub (or a computer player) has a go
        this.chanceGame = c;
        this.phase = 'chance'; this.wait = T.whistle + lim;
        this.emit('whistle', { seat: i, card: 'red', red: true, exit: null, chance: true });
        this.emit('chance', { seat: i, kind, par: c.par, limit: c.limit, lead: T.whistle });
        return;
      }
      let exit = null;
      if (red) exit = this.sendOff(i);
      this.wait = T.whistle + (red ? T.exit : 0);
      this.emit('whistle', { seat: i, card: red ? 'red' : 'yellow', red, exit });
    }

    sendOff(i) {
      const s = this.seats[i];
      s.out = true; this.outOrder.push(i);
      // a computer player always leaves their own way; anyone else gets one not seen yet this game
      const own = s.kind === 'bot' && s.ch && s.ch.style && EXITS.includes(s.ch.style.exit) ? s.ch.style.exit : null;
      const left = EXITS.filter(x => !this.exitsUsed.includes(x));
      const pool = left.length ? left : EXITS;
      const exit = own || pool[Math.floor(this.r() * pool.length)];
      this.exitsUsed.push(exit);
      return exit;
    }

    /* The person sent off swipes once. The rules work out where it went; in, and they're back on a yellow. */
    chanceSwipe(seat, pts) {
      const c = this.chanceGame;
      if (this.phase !== 'chance' || !c || c.seat !== seat || !this.controlledByPerson(seat) || c.t < 0) return false;
      const sw = MG.cleanSwipe(pts);
      if (!sw) return false;
      this.resolveChance(sw);
      return true;
    }

    resolveChance(sw) {
      const c = this.chanceGame, s = this.seats[c.seat];
      const res = sw ? MG.simulate(c.par, sw) : { hit: false, outcome: 'timeout', close: false, why: 'Ran out of time.' };
      const hit = !!res.hit;
      let exit = null;
      if (hit) { s.cards = 1; s.cardsLog[s.cardsLog.length - 1] = 'saved'; }
      else exit = this.sendOff(c.seat);
      // everyone gets the same shot: the set-up and the swipe, so each screen can play it back exactly
      this.emit('chanceResult', { seat: c.seat, hit, kind: c.kind, par: c.par, swipe: sw, outcome: res.outcome, close: !!res.close, why: res.why, exit });
      this.chanceGame = null;
      this.phase = 'whistle'; this.wait = T.chanceShow + (hit ? 0 : T.exit);
    }

    afterWhistle() {
      const i = this.holder, w = this.wrongCardBy;
      this.wrongCardBy = null;
      const left = this.active();
      if (this.solo) {
        const me = this.seats.find(s => s.kind === 'human');
        if (me.out) { this.finish(); return; }
        if (left.length === 1) {
          this.phase = 'stagewon'; this.wait = T.stageWon;
          this.emit('stagewon', { seat: me.i, stage: this.stage, score: me.score });
          return;
        }
      } else if (left.length <= 1 || !this.humansIn().length) {
        if (this.bestOf3) {
          const w = left.slice().sort((a, b) => this.seats[b].score - this.seats[a].score)[0];
          this.seats[w].legs++; this.legWinners.push(w);
          if (this.seats[w].legs < LEGS_TO_WIN) {
            this.phase = 'legwon'; this.wait = T.legWon;
            this.emit('legwon', { seat: w, leg: this.leg, legs: this.seats.map(s => s.legs) });
            return;
          }
        }
        this.finish(); return;
      }
      if (w != null) {
        // a wrong answer: booked, and the ball moves on with the same topic.
        // New topic after two wrong answers, when answers run out, or (in beginTurn) when it gets back to someone who got it wrong.
        this.round.whistles--;
        const next = this.nextFrom(w, this.dir);
        if (this.round.wrongs >= 2 || this.available() === 0) { this.starter = next; this.nextRound(); return; }
        this.holder = next;
        this.phase = 'between'; this.wait = T.between;
        this.emit('restart', { seat: this.holder });
        return;
      }
      this.starter = this.seats[i].out ? this.nextFrom(i, 1) : i;
      if (this.round.whistles >= this.round.maxWhistles || this.available() < 3) { this.nextRound(); return; }
      this.holder = this.starter;
      this.phase = 'between'; this.wait = T.between;
      this.emit('restart', { seat: this.holder });
    }

    nextStage() {
      this.stage++;
      for (const s of this.seats) { s.out = false; s.cards = 0; }
      this.exitsUsed = []; this.outOrder = [];
      this.starter = this.seats.find(s => s.kind === 'human').i;
      this.emit('stage', { stage: this.stage });
      this.nextRound();
    }

    /* Everyone back on, cards wiped; whoever went off first in the last leg starts. */
    nextLeg() {
      const first = this.outOrder.length ? this.outOrder[0] : this.legWinners[this.legWinners.length - 1];
      this.leg++;
      for (const s of this.seats) { s.out = false; s.cards = 0; }
      this.exitsUsed = []; this.outOrder = [];
      this.starter = first;
      this.emit('leg', { leg: this.leg, seat: first, legs: this.seats.map(s => s.legs) });
      this.nextRound();
    }

    bestSport(s) {
      let best = null, bestN = 0;
      for (const k in s.bySport) if (s.bySport[k] > bestN) { best = k; bestN = s.bySport[k]; }
      return best ? this.data.SPORTS[best].name : null;
    }

    finish() {
      this.phase = 'over';
      // Places: anyone still in first (by score), then the last to be sent off, and so on.
      const still = this.active().sort((a, b) => this.seats[b].score - this.seats[a].score);
      let order = still.concat(this.outOrder.slice().reverse());
      // best of three: legs won first, then how the last leg went
      if (this.bestOf3) { const pos = i => order.indexOf(i); order = order.slice().sort((a, b) => (this.seats[b].legs - this.seats[a].legs) || (pos(a) - pos(b))); }
      const standings = order.map((i, k) => {
        const s = this.seats[i];
        return { seat: i, place: k + 1, name: s.name, kind: s.kind, score: s.score, legs: s.legs, passes: s.passes, rare: s.rare, cards: s.cardsLog.slice(), out: s.out };
      });
      this.result = {
        mode: this.mode, day: this.day, stage: this.stage, tablesWon: this.solo ? this.stage - 1 : 0, rounds: this.round ? this.round.n : 0,
        winner: this.bestOf3 ? order[0] : !this.solo && still.length === 1 ? still[0] : null, standings,
        bestOf3: this.bestOf3, legWinners: this.legWinners.slice()
      };
      this.emit('over', { result: this.result });
    }

    /* The end-of-game summary for one seat (what the share line and the end screen need). */
    resultFor(i) {
      const s = this.seats[i], R = this.result;
      if (!R || !s) return null;
      const st = R.standings.find(x => x.seat === i);
      return {
        mode: R.mode, day: R.day, seat: i, seats: this.seats.length, solo: this.solo, place: st ? st.place : null, winner: R.winner,
        passes: s.passes, score: s.score, rare: s.rare, stage: R.stage, tablesWon: R.tablesWon, cards: s.cardsLog.slice(),
        bestSport: this.bestSport(s), varLog: s.varLog.slice(), bestStreak: s.bestStreak, legs: s.legs, bestOf3: R.bestOf3, legWinners: R.legWinners, dummiesUsed: s.dummiesUsed, powersUsed: s.powersUsed, out: s.out,
        standings: R.standings
      };
    }
  }

  const api = { Game, T, TIMER, TYPE_NAMES, MIN_SEATS, MAX_SEATS, categoriesNeeded, hintPattern };
  if (isNode) module.exports = api;
  else { root.AT = root.AT || {}; root.AT.engine = api; }
})(typeof window !== 'undefined' ? window : globalThis);
