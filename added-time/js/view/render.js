/* The table scene. Knows nothing about rules: the UI tells it what happened. */
(function (root) {
  const { TOPS, PROPS, BALLS, VARIANTS, rnd, ell, INK } = root.AT.themes;
  const { Figure, Spring, shade, setReduced, lineXY } = root.AT.figures;
  const CHARS = {}; ((root.AT_CHARACTERS && root.AT_CHARACTERS.CHARACTERS) || []).forEach(c => { CHARS[c.id] = c; });
  const TAU = Math.PI * 2;
  const W = 400;
  const CX = 200, RX = 186, TH = 20, SEAT_RX = 142;
  // vertical layout adapts to the space left (tall phone vs keyboard open); set per scene
  let H = 352, CY = 200, RY = 98, SEAT_RY = 72, FIG = 1.2;
  const REF_POS = { x: CX + 74, y: 88 };
  // Seats go round the table clockwise from the viewer, who always sits at the front (90 degrees).
  function seatAngle(rel, n) { return (90 + rel * 360 / n) * Math.PI / 180; }
  // Painted colours for people at the table who aren't the viewer (bobble hat and scarf in their colour).
  const HUMAN_STYLES = [{ panic: 'shake', celebrate: 'pump' }, { panic: 'clutch', celebrate: 'jump' }, { panic: 'wipe', celebrate: 'wave' },
    { panic: 'pace', celebrate: 'chest' }, { panic: 'fan', celebrate: 'clap' }, { panic: 'bounce', celebrate: 'spin' }];
  const PUNTER_COLS = ['#3e5b7a', '#a8342b', '#2f4a3c', '#d6a93a', '#6a3b5c', '#7a4527', '#24384a', '#5d6b3a', '#b8862f', '#5a2f4a'];
  function useLayout(L) { H = L.H; CY = L.CY; RY = L.RY; SEAT_RY = L.SEAT_RY; FIG = L.FIG; REF_POS.y = L.REFY; }

  const ease = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);
  const easeOut = t => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);

  class Scene {
    constructor(canvas, opts) {
      this.cv = canvas; this.c = canvas.getContext('2d');
      this.opts = opts || {};
      this.reduced = !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
      setReduced(this.reduced);
      this.figs = []; this.seats = [];
      this.sport = 'darts'; this.prevSport = null;
      this.flip = null;
      this.props = [];
      this.ball = null;      // in-flight
      this.holder = -1;
      this.flyers = [];
      this.crank = 0; this.crankV = 0;
      this.time = 0; this.tension = 0;
      this.shake = { x: 0, y: 0 };
      this.highlight = null;
      this.vacant = new Set();
      this.dir = 1; this.dirFlash = 0;
      this.crowdJump = 0;
      const cr = rnd(4242), cols = ['#a8342b', '#2f4a3c', '#d6a93a', '#6a3b5c', '#efe3c6', '#3e5b7a', '#7a4527'];
      this.crowd = [];
      for (let row = 0; row < 3; row++) for (let i = 0; i < 17 - row; i++) this.crowd.push({ row, x: 14 + i * 23 + row * 11 + (cr() - 0.5) * 6, col: cols[Math.floor(cr() * cols.length)], skin: ['#e2b48f', '#c98f68', '#8d5a3b', '#f0c9a8'][Math.floor(cr() * 4)], hat: cr() < 0.3 ? cols[Math.floor(cr() * cols.length)] : null, ph: cr() * 10, sp: 2 + cr() * 3 });
      // the back of the stand: more rows, only drawn when a tall phone leaves room above the table
      for (let row = -1; row >= -5; row--) for (let i = 0; i < 18 - row; i++) this.crowd.push({ row, x: 6 + i * (400 / (18 - row)) + (row % 2) * 9 + (cr() - 0.5) * 5, col: cols[Math.floor(cr() * cols.length)], skin: ['#e2b48f', '#c98f68', '#8d5a3b', '#f0c9a8'][Math.floor(cr() * 4)], hat: cr() < 0.3 ? cols[Math.floor(cr() * cols.length)] : null, ph: cr() * 10, sp: 2 + cr() * 3 });
      this.ref = new Figure({ id: 'ref', name: 'Ref', look: 'ref', ref: true, paint: { body: '#25211d', trim: '#efe3c6', skin: '#e0b391', hair: '#3a2c20', base: '#5a5248', accent: '#e8c23a' } });
      this.ref.armR.t = -0.35;
      this.topCache = {};
      this.resize();
    }

    /* players: [{name, look, kind, status}] in seat order; me: the seat drawn at the front, seen from behind.
       (Older callers pass {human:true} or {ch}; both still work.) */
    setPlayers(players, me) {
      if (me == null) me = Math.max(0, players.findIndex(p => p.human));
      this.me = me;
      this.figs = players.map((p, i) => {
        let spec;
        const F = root.AT.figures;
        if (i === me) spec = p.custom ? { id: 'you', name: 'You', human: true, custom: p.custom, paint: F.lookPaint(p.custom) }
          : { id: 'you', name: 'You', human: true, paint: { body: '#e2d2ac', trim: '#a8342b', skin: '#e2b48f', hair: '#5a3b22', base: '#a8342b' } };
        else if (p.custom) spec = { id: 'custom' + i, name: p.name || 'Player ' + (i + 1), look: 'custom', custom: p.custom, paint: F.lookPaint(p.custom) };
        else if (p.ch) spec = { id: p.ch.id, name: p.ch.name, look: p.ch.look, paint: p.ch.paint };
        else if (p.look && p.look !== 'punter' && CHARS[p.look]) { const c = CHARS[p.look]; spec = { id: c.id, name: p.name || c.name, look: c.look, paint: c.paint }; }
        else {
          const col = PUNTER_COLS[i % PUNTER_COLS.length];
          spec = { id: 'punter' + i, name: p.name || 'Player ' + (i + 1), look: 'punter', paint: { body: '#d8c8a5', trim: col, skin: ['#e2b48f', '#c98f68', '#8d5a3b', '#f0c9a8'][i % 4], hair: '#3a2c20', base: col, accent: col } };
        }
        // how they panic, celebrate and leave: a character's own, a person gets one by seat
        const cs = p.ch ? p.ch.style : (p.look && CHARS[p.look] && !p.custom && i !== me ? CHARS[p.look].style : null);
        spec.style = cs || HUMAN_STYLES[i % HUMAN_STYLES.length];
        const f = new Figure(spec); f.seat = i; f.away = p.status === 'away'; return f;
      });
      this.vacant = new Set();
    }
    setAway(i, away) { const f = this.figs[i]; if (f) f.away = !!away; }

    resize() {
      const r = this.cv.getBoundingClientRect();
      const dpr = Math.min(this.maxDpr || 2, root.devicePixelRatio || 1);
      this.cw = Math.max(50, r.width); this.ch = Math.max(50, r.height);
      this.cv.width = Math.round(this.cw * dpr); this.cv.height = Math.round(this.ch * dpr);
      this.dpr = dpr;
      // fit the width, then let the table tilt towards the viewer when there's height to spare
      // room kept clear at the top for the running order strip (the page sets reserveTop), when the stage is tall enough
      const top0 = this.ch > 330 ? (this.reserveTop || 0) : 0, usable = this.ch - top0;
      let k = this.cw / W, avail = usable / k;
      const MIN_H = 300;
      if (avail < MIN_H) { k = usable / MIN_H; avail = MIN_H; }
      const ry = Math.max(80, Math.min(150, 80 + (avail - MIN_H) * 0.42));
      const fig = Math.max(0.92, Math.min(1.38, 0.92 + (avail - MIN_H) * 0.0034));
      const top = 70 * fig + 40;       // room for the referee and far placards
      const cy = top + ry;
      const h = cy + ry + TH + 30;
      this.L = { H: h, CY: cy, RY: ry, SEAT_RY: ry * 0.79, FIG: fig, REFY: cy - ry - 14 };
      this.k = k;
      this.ox = (this.cw - W * k) / 2; this.oy = top0 + Math.max(0, (usable - h * k) / 2);
      useLayout(this.L);
      this.topCache = {};
      this.bg = null; this.bodyKey = null;
    }

    seatPos(i) {
      useLayout(this.L);
      const n = Math.max(2, this.figs.length), rel = ((i - (this.me || 0)) % n + n) % n;
      const a = seatAngle(rel, n);
      // more seats: smaller figures, pushed a little further out
      const crowd = n <= 6 ? 1 : 1 - (n - 6) * 0.07;
      const rx = SEAT_RX * (n <= 6 ? 1 : 1 + (n - 6) * 0.025), ry = SEAT_RY * (n <= 6 ? 1 : 1 + (n - 6) * 0.03);
      return { x: CX + Math.cos(a) * rx, y: CY + Math.sin(a) * ry, s: FIG * crowd * (0.88 + 0.14 * Math.sin(a)), a };
    }

    /* ---------- events from the UI ---------- */
    changeSport(sport, instant) {
      if (sport === this.sport && !this.flip && this.props.length) return;
      if (instant || this.reduced) { this.sport = sport; this.makeProps(true); return; }
      this.flip = { t: 0, from: this.sport, to: sport, swapped: false };
      this.crankV = 14;
      this.props.forEach(p => { p.rise.t = 0; });
      this.figs.forEach((f, i) => f.after(0.18 + i * 0.05, () => f.nudge(1.6)));
    }
    makeProps(instant) {
      this.props = (PROPS[this.sport] || []).map(([u, v, draw], i) => {
        const p = { u, v, draw, rise: new Spring(170, 9, instant ? 1 : 0), delay: instant ? 0 : 0.15 + i * 0.09 };
        p.rise.t = instant ? 1 : 0; return p;
      });
    }
    setHolder(i) { this.holder = i; this.figs.forEach((f, j) => { f.holding = j === i; if (j !== i) f.think(false); }); }
    setDir(d) { if (d !== this.dir) { this.dir = d; this.dirFlash = 1.4; this.crankV = -10; } }

    pass(from, to, sport, duration, nutmeg) {
      useLayout(this.L);
      const A = this.seatPos(from), B = this.seatPos(to);
      const fa = this.figs[from], fb = this.figs[to];
      const dir = B.x >= A.x ? 1 : -1;
      fa.think(false);
      fa.anticipate(dir);
      const base = BALLS[sport] || BALLS.football;
      const vs = VARIANTS[sport];
      const v = vs ? vs[Math.floor(Math.random() * vs.length)] : {};
      const style = Object.assign({}, base, v, { h: (v.h || base.h || 20) * (0.8 + Math.random() * 0.4) });
      const lead = this.reduced ? 0.05 : 0.15;
      this.holder = -1; fa.holding = false;
      this.ball = { from, to, A, B, style, t: -lead, dur: Math.max(0.3, duration - lead), sport, nutmeg, dir, rot: 0, released: false };
      return lead;
    }

    /* VAR: the ref walks over to a pitchside monitor and stays there until the vote is in. */
    startVar() { this.varRef = { t: 0, back: null }; }
    endVar() { if (this.varRef) this.varRef.back = this.varRef.t; }
    say(i, text, kind, life) { const f = i === 'ref' ? this.ref : this.figs[i]; if (f) f.say(text, kind, life); }
    think(i, on) { const f = this.figs[i]; if (f) f.think(on); }
    react(i, what) { const f = this.figs[i]; if (!f) return; if (what === 'wrong') f.wrong(); else if (what === 'cheer') f.cheer(); else if (what === 'celebrate') f.celebrate(); else if (what === 'jolt') f.jolt(); }

    /* ---------- the crowd and the referee ---------- */
    crowdReact(kind, seat) {
      if (this.reduced) return;
      const ref = this.ref;
      if (kind === 'rare') {             // a Mexican wave, and a nod from the man in black
        this.wave = { t: 0, dir: Math.random() < 0.5 ? 1 : -1 };
        ref.after(0.2, () => { ref.head.kick(9); ref.armL.t = 1.6; }); ref.after(0.45, () => ref.head.kick(9)); ref.after(1.1, () => { ref.armL.t = 0.35; });
      } else if (kind === 'close') {     // a gasp, and the whistle comes back down
        this.gasp = 0.7;
        ref.armR.t = -0.35; ref.head.kick(-10); ref.setMood('sad', 0.9);
        const f = this.figs[seat]; if (f && !f.out) { f.armR.t = -2.6; f.after(0.5, () => { f.armR.t = -0.35; }); }
      } else if (kind === 'red') {       // jeers, boards up, and a long pointing arm
        this.crowdJump = 1.6;
        this.boards = { t: 0, text: ['OFF!', 'OFF!', 'TA-RA!', 'OFF!'][Math.floor(Math.random() * 4)], who: [0, 0, 0].map(() => Math.floor(Math.random() * 40)) };
        const P = this.seatPos(seat);
        ref.after(1.15, () => { ref.armR.t = -1.6; ref.armL.t = P.x < REF_POS.x ? 1.7 : 0.35; ref.setMood('shout', 0.8); });
        ref.after(2.0, () => { ref.armR.t = -0.35; ref.armL.t = 0.35; });
      }
    }

    whistle(i, card, exit, onExitStart) {
      useLayout(this.L);
      this.crowdJump = 1.2;
      const ref = this.ref;
      ref.setMood('shout', 0.6); ref.squash.kick(-6); ref.hop.kick(30); ref.armR.t = -2.7;
      ref.after(0.35, () => { ref.cardInHand = card === 'yellow' ? '#e8c23a' : '#c8352a'; ref.armL.t = 3.0; ref.armR.t = -0.35; ref.setMood('idle', 0); });
      const f = this.figs[i];
      f.after(0.1, () => f.jolt());
      const P = this.seatPos(i);
      ref.after(0.6, () => {
        const from = this.refHand();
        this.flyers.push({ x0: from.x, y0: from.y, x1: P.x - 9 * P.s, y1: P.y - 4 * P.s, t: 0, dur: 0.4, color: ref.cardInHand, done: () => {
          f.cards = card === 'yellow' ? 1 : 2;
          ref.cardInHand = null; ref.armL.t = 0.35;
          if (exit) { onExitStart && onExitStart(); this.startExit(i, exit); }
        } });
      });
    }

    refHand() { return { x: REF_POS.x - 14 * FIG, y: REF_POS.y - 70 * FIG }; }

    startExit(i, kind) {
      const f = this.figs[i];
      f.exit = { kind, t: 0, dx: 0, dy: 0, rot: 0, drop: 0 };
      if (this.reduced) f.exit.kind = 'trapdoor';
      f.holding = false;
    }

    reset() { this.figs.forEach(f => { f.out = false; f.hidden = false; f.exit = null; f.cards = 0; f.extraRot = 0; f.hop.kick(60); f.armL.t = 0.35; f.armR.t = -0.35; f.setMood('idle', 0); }); this.vacant.clear(); }

    hitTest(px, py) {
      useLayout(this.L);
      const x = (px - this.ox) / this.k, y = (py - this.oy) / this.k;
      let best = -1, bd = 1e9;
      this.figs.forEach((f, i) => { if (f.hidden) return; const p = this.seatPos(i); const d = Math.hypot(x - p.x, (y - (p.y - 28 * p.s)) * 0.8); if (d < bd) { bd = d; best = i; } });
      return bd < 42 ? best : -1;
    }

    /* ---------- per frame ---------- */
    frame(dt, tension) {
      useLayout(this.L);
      dt = Math.min(dt, 0.05);
      this.time += dt; this.tension = tension;
      // crank and flip
      this.crank += this.crankV * dt; this.crankV *= Math.pow(0.08, dt);
      if (this.flip) {
        this.flip.t += dt / 0.9;
        if (!this.flip.swapped && this.flip.t >= 0.5) { this.flip.swapped = true; this.sport = this.flip.to; this.makeProps(false); this.figs.forEach(f => f.nudge(2.2)); this.onThunk && this.onThunk(); }
        if (this.flip.t >= 1) this.flip = null;
      }
      for (const p of this.props) { if (p.delay > 0) { p.delay -= dt; if (p.delay <= 0) p.rise.t = 1; } p.rise.step(Math.min(dt, 1 / 60)); if (dt > 1 / 60) p.rise.step(dt - 1 / 60); }
      // rattle: the table shakes as time runs short (visual only)
      const rattle = this.reduced ? 0 : Math.max(0, (tension - 0.5) * 2);
      this.shake.x = rattle ? (Math.random() - 0.5) * rattle * 3.2 : 0;
      this.shake.y = rattle ? (Math.random() - 0.5) * rattle * 1.6 : 0;
      if (rattle > 0) this.figs.forEach(f => { if (Math.random() < dt * rattle * 3) f.nudge(rattle * 0.6); });
      // everyone glances at the ball
      const bx = this.ballX();
      this.figs.forEach((f, i) => { const p = this.seatPos(i); f.look += ((bx == null ? 0 : Math.max(-1, Math.min(1, (bx - p.x) / 120))) - f.look) * Math.min(1, dt * 4); f.update(dt, f.holding ? tension : tension * 0.3); });
      // referee slowly raises the whistle
      if (!this.ref.cardInHand && this.ref.mood !== 'shout') this.ref.armR.t = -0.35 - ease(tension) * 2.3;
      this.ref.update(dt, 0);
      if (this.varRef) { this.varRef.t += dt; if (this.varRef.back != null && this.varRef.t - this.varRef.back > 0.9) this.varRef = null; }
      // ball
      if (this.ball) {
        const b = this.ball; b.t += dt;
        if (!b.released && b.t >= 0) { b.released = true; const fa = this.figs[b.from]; fa.release(b.dir); this.onRelease && this.onRelease(b); }
        if (b.t >= b.dur) { const fb = this.figs[b.to]; fb.receive(b.dir); this.onLand && this.onLand(b); this.ball = null; this.setHolder(b.to); }
      }
      this.flyers.forEach(f => { f.t += dt; if (f.t >= f.dur && !f.fired) { f.fired = true; f.done && f.done(); } });
      this.flyers = this.flyers.filter(f => f.t < f.dur + 0.05);
      this.figs.forEach((f, i) => { if (f.exit) this.updateExit(f, i, dt); });
      if (this.dirFlash > 0) this.dirFlash -= dt;
      if (this.crowdJump > 0) this.crowdJump -= dt;
      if (this.wave) { this.wave.t += dt; if (this.wave.t > 1.8) this.wave = null; }
      if (this.gasp > 0) this.gasp -= dt;
      if (this.boards) { this.boards.t += dt; if (this.boards.t > 2.2) this.boards = null; }
      this.draw();
    }

    ballX() { if (this.ball && this.ball.t > 0) return this.ballPos().x; if (this.holder >= 0) return this.seatPos(this.holder).x; return null; }

    updateExit(f, i, dt) {
      const e = f.exit; e.t += dt; const t = e.t;
      const P = this.seatPos(i);
      switch (e.kind) {
        case 'trapdoor':
          e.door = Math.min(1, t / 0.25);
          if (t > 0.3) { e.drop = Math.pow((t - 0.3) * 4, 2) * 18; }
          if (t > 0.3 && !e.s1) { e.s1 = 1; this.onSfx && this.onSfx('trapdoor'); }
          if (t > 0.95) { e.door = Math.max(0, 1 - (t - 0.95) / 0.2); f.hidden = true; }
          break;
        case 'hook':
          e.hook = Math.min(1, t / 0.4);
          if (t > 0.45) { if (!e.s1) { e.s1 = 1; this.onSfx && this.onSfx('clank'); f.hop.kick(80); } const u = (t - 0.45) / 0.8; e.dx = -Math.pow(u, 2) * 520; e.dy = -Math.sin(Math.min(1, u) * Math.PI) * 26 - u * 20; e.rot = Math.sin(t * 14) * 0.35 * (1 - Math.min(1, u)) + 0.4 * u; }
          if (t > 1.3) f.hidden = true;
          break;
        case 'spring':
          if (t < 0.35) { f.squash.t = 0.35; e.coil = t / 0.35; }
          else { if (!e.s1) { e.s1 = 1; f.squash.t = 0; f.squash.kick(-14); this.onSfx && this.onSfx('boing'); } const u = t - 0.35; e.coil = Math.max(0, 1 - u * 6); e.dy = -(560 * u - 300 * u * u * 0.5); e.dx = u * 90 * (P.x < CX ? -1 : 1); e.rot = u * 9; }
          if (t > 1.3) f.hidden = true;
          break;
        case 'flip':
          e.panel = Math.min(1, t / 0.3);
          if (t > 0.18) { if (!e.s1) { e.s1 = 1; this.onSfx && this.onSfx('knock'); } const u = t - 0.18; e.dy = -(330 * u - 520 * u * u); e.rot = -u * 8; e.dx = u * 40; }
          if (t > 1.2) { f.hidden = true; e.panel = Math.max(0, 1 - (t - 1.2) / 0.2); }
          break;
        case 'claw':
          e.claw = Math.min(1, t / 0.45);
          if (t > 0.5) { if (!e.s1) { e.s1 = 1; this.onSfx && this.onSfx('clank'); } const u = t - 0.5; e.dy = -Math.pow(u, 1.6) * 420; e.rot = Math.sin(t * 9) * 0.25; }
          if (t > 1.45) f.hidden = true;
          break;
        case 'sulk': {                 // head down, trudges to the edge and steps off
          const side = P.x < CX ? -1 : 1;
          if (t < 0.3) { f.head.t = 6; f.setMood('sad', 3); }
          else if (t < 1.05) { const u = t - 0.3; e.dx = side * u * 85; e.dy = -Math.abs(Math.sin(u * 14)) * 3; e.rot = side * 0.08 + Math.sin(u * 14) * 0.05; if (!e.s1) { e.s1 = 1; this.onSfx && this.onSfx('knock'); } }
          else { const u = t - 1.05; e.dx = side * (64 + u * 60); e.drop = u * u * 900; e.rot = side * u * 3; }
          if (t > 1.45) { f.hidden = true; f.head.t = 0; }
          break;
        }
        case 'spinout': {              // spins like a top and skids off the table
          const side = P.x < CX ? -1 : 1;
          if (t < 0.25) { e.rot = Math.sin(t * 40) * 0.1; }
          else { const u = t - 0.25; if (!e.s1) { e.s1 = 1; this.onSfx && this.onSfx('clank'); } e.rot = side * u * u * 40; e.dx = side * u * u * 380; e.dy = -Math.sin(Math.min(1, u * 1.4) * Math.PI) * 18; }
          if (t > 1.35) f.hidden = true;
          break;
        }
        case 'topple': {
          const side = P.x < CX ? -1 : 1;
          if (t < 0.5) { e.rot = Math.sin(t * 26) * 0.18 * t * 2; }
          else { const u = t - 0.5; e.rot = side * Math.min(Math.PI / 2, u * u * 14); if (!e.s1 && u > 0.35) { e.s1 = 1; this.onSfx && this.onSfx('thud'); } if (u > 0.4) { const v = u - 0.4; e.dx = side * v * 260; e.dy = v > 0.25 ? Math.pow(v - 0.25, 2) * 900 : 0; } }
          if (t > 1.5) f.hidden = true;
          break;
        }
      }
      if (f.hidden && !this.vacant.has(i)) { this.vacant.add(i); f.exit = null; f.out = true; }
    }

    /* ---------- drawing ---------- */
    draw() {
      const c = this.c, k = this.k;
      c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.drawBackground(c);
      c.translate(this.ox, this.oy); c.scale(k, k);
      c.save(); c.translate(this.shake.x, this.shake.y);

      this.drawCrowd(c);
      this.drawRef(c);
      this.drawTable(c);

      // props rise through trapdoors
      for (const p of this.props) {
        const x = CX + p.u * RX * 0.92, y = CY + p.v * RY * 0.92, r = Math.max(0, p.rise.x);
        if (r < 0.98) { c.fillStyle = 'rgba(10,6,3,.75)'; ell(c, x, y, 11, 4); c.fill(); }
        if (r > 0.02) { c.save(); c.translate(x, y); c.scale(1, r); p.draw(c); c.restore(); }
      }

      // vacant seats
      for (const i of this.vacant) { const p = this.seatPos(i); c.fillStyle = 'rgba(10,6,3,.45)'; ell(c, p.x, p.y, 8 * p.s, 3 * p.s); c.fill(); c.fillStyle = '#b08d3c'; ell(c, p.x, p.y - 1, 2.5 * p.s, 1.2 * p.s); c.fill(); }

      // seat markers and names
      this.figs.forEach((f, i) => {
        if (f.hidden && this.vacant.has(i)) return;
        const p = this.seatPos(i);
        if (i === this.holder && !f.exit && !this.vacant.has(i)) { c.strokeStyle = '#d6a93a'; c.lineWidth = 2.5; c.setLineDash([5, 3]); ell(c, p.x, p.y, 24 * p.s, 9 * p.s); c.stroke(); c.setLineDash([]); }
        if (this.highlight && this.highlight.includes(i)) { const pulse = 1 + Math.sin(this.time * 8) * 0.08; c.strokeStyle = '#efe3c6'; c.lineWidth = 2; ell(c, p.x, p.y, 27 * p.s * pulse, 11 * p.s * pulse); c.stroke(); }
      });

      // draw figures far to near
      const order = this.figs.map((f, i) => i).sort((a, b) => this.seatPos(a).y - this.seatPos(b).y);
      for (const i of order) this.drawFigure(c, i);
      this.drawSpotlight(c);
      for (const i of order) this.drawNamePlate(c, i);   // plates on top, so a crowded table can still be read

      this.drawBall(c);
      // flying cards
      for (const f of this.flyers) {
        const u = easeOut(f.t / f.dur), x = f.x0 + (f.x1 - f.x0) * u, y = f.y0 + (f.y1 - f.y0) * u - Math.sin(u * Math.PI) * 30;
        c.save(); c.translate(x, y); c.rotate(u * 7); c.fillStyle = f.color; c.fillRect(-4, -6, 8, 12); c.strokeStyle = INK; c.lineWidth = 1; c.strokeRect(-4, -6, 8, 12); c.restore();
      }
      if (this.dirFlash > 0) this.drawDirection(c);
      for (const i of order) this.drawPlacard(c, i);
      this.drawPlacard(c, 'ref');
      c.restore();
    }

    drawBackground(c) {
      if (!this.bg) {
        const b = document.createElement('canvas'); b.width = this.cv.width; b.height = this.cv.height;
        const g = b.getContext('2d'); g.scale(this.dpr, this.dpr);
        g.fillStyle = '#2a2019'; g.fillRect(0, 0, this.cw, this.ch);
        // wallpaper: faint printed stripes and sprigs
        g.fillStyle = 'rgba(214,169,58,.05)'; for (let x = 0; x < this.cw; x += 22) g.fillRect(x, 0, 8, this.ch);
        const wallEnd = this.oy + (CY - 40) * this.k;
        // floorboards
        g.fillStyle = '#3a2819'; g.fillRect(0, wallEnd, this.cw, this.ch - wallEnd);
        g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1;
        for (let y = wallEnd; y < this.ch; y += 14 + (y - wallEnd) * 0.15) { g.beginPath(); g.moveTo(0, y); g.lineTo(this.cw, y); g.stroke(); }
        g.fillStyle = '#1d150f'; g.fillRect(0, wallEnd - 6, this.cw, 7);
        // lamp light falling on the scene from the upper left
        const lg = g.createRadialGradient(this.cw * 0.4, this.oy + CY * this.k * 0.7, 10, this.cw * 0.4, this.oy + CY * this.k * 0.7, Math.max(this.cw, this.ch) * 0.75);
        lg.addColorStop(0, 'rgba(255,220,160,.10)'); lg.addColorStop(1, 'rgba(0,0,0,.35)');
        g.fillStyle = lg; g.fillRect(0, 0, this.cw, this.ch);
        this.bg = b;
      }
      c.drawImage(this.bg, 0, 0, this.cw, this.ch);
    }

    drawTable(c) {
      const key = this.k + '/' + this.dpr + '/' + CY + '/' + RY;
      if (this.bodyKey !== key) {
        const pad = 30, sc = this.k * this.dpr;
        const cv = document.createElement('canvas'); cv.width = Math.ceil((W + pad * 2) * sc); cv.height = Math.ceil((RY * 2 + TH + 60 + pad) * sc);
        const g = cv.getContext('2d'); g.scale(sc, sc); g.translate(pad, -(CY - RY) + pad);
        this.drawTableBody(g);
        this.body = cv; this.bodyKey = key; this.bodyPad = pad;
      }
      c.drawImage(this.body, -this.bodyPad, CY - RY - this.bodyPad, W + this.bodyPad * 2, RY * 2 + TH + 60 + this.bodyPad);
      this.drawTableTop(c);
    }

    drawTableBody(c) {
      // floor shadow
      c.fillStyle = 'rgba(8,5,2,.5)'; ell(c, CX + 10, CY + TH + 16, RX * 0.98, RY * 0.55); c.fill();
      // side of the table: worn painted wood
      c.fillStyle = '#5e3c24'; ell(c, CX, CY + TH, RX, RY); c.fill(); c.fillRect(CX - RX, CY, RX * 2, TH);
      c.save(); c.beginPath(); c.ellipse(CX, CY + TH, RX, RY, 0, 0, Math.PI); c.lineTo(CX - RX, CY); c.ellipse(CX, CY, RX, RY, 0, Math.PI, 0, true); c.closePath(); c.clip();
      c.fillStyle = '#7c2a24'; c.fillRect(CX - RX, CY + 4, RX * 2, 7);   // painted band
      c.fillStyle = '#d6a93a'; c.fillRect(CX - RX, CY + 12, RX * 2, 1.5);
      const r = rnd(99); c.fillStyle = '#b08458';
      for (let i = 0; i < 26; i++) { const x = CX - RX + r() * RX * 2, y = CY + 3 + r() * (RY + TH - 4); c.beginPath(); c.moveTo(x, y); c.lineTo(x + 2 + r() * 4, y + 1); c.lineTo(x + 1, y + 2 + r() * 2); c.fill(); }
      c.strokeStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 30; i++) { const x = CX - RX + i * (RX * 2 / 30) + 3; lineXY(c, x, CY, x + 1, CY + TH + RY); }
      // shading: the right side is further from the lamp
      c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(CX + RX * 0.3, CY, RX, TH + RY);
      c.restore();
      c.strokeStyle = INK; c.lineWidth = 1.5; c.beginPath(); c.ellipse(CX, CY + TH, RX, RY, 0, 0, Math.PI); c.stroke(); lineXY(c, CX - RX, CY, CX - RX, CY + TH); lineXY(c, CX + RX, CY, CX + RX, CY + TH);
      // brass maker's plate
      c.fillStyle = '#b08d3c'; c.fillRect(CX - 26, CY + RY + 3, 52, 11); c.strokeStyle = INK; c.lineWidth = 1; c.strokeRect(CX - 26, CY + RY + 3, 52, 11);
      c.fillStyle = INK; c.font = '7px "Alfa Slab One", serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ADDED TIME', CX, CY + RY + 9);
      c.fillStyle = '#6e5420'; for (const x of [-23, 23]) { c.beginPath(); c.arc(CX + x, CY + RY + 8.5, 1.1, 0, TAU); c.fill(); }
    }

    drawTableTop(c) {
      this.drawCrank(c);

      // top: cavity with clockwork, then the panel at its current flip angle
      const flip = this.flip;
      let sy = 1, sportTop = this.sport;
      if (flip) { const u = flip.t; sy = Math.abs(Math.cos(Math.min(1, u) * Math.PI)); if (u > 0.5) sy = Math.min(1.06, sy * 1.06); sportTop = u < 0.5 ? flip.from : flip.to; }
      if (sy < 0.999) this.drawCavity(c);
      const img = this.topImage(sportTop);
      c.save(); c.translate(CX, CY); c.scale(1, sy);
      c.drawImage(img, -RX - 4, -RY - 4, RX * 2 + 8, RY * 2 + 8);
      if (flip && sy < 0.5) { c.fillStyle = `rgba(0,0,0,${(0.5 - sy) * 0.9})`; ell(c, 0, 0, RX, RY); c.fill(); }
      c.restore();
    }

    drawCavity(c) {
      c.fillStyle = '#140d08'; ell(c, CX, CY, RX - 2, RY - 2); c.fill();
      c.save(); c.beginPath(); c.ellipse(CX, CY, RX - 3, RY - 3, 0, 0, TAU); c.clip();
      const gears = [[CX - 60, CY + 10, 30, 12], [CX + 5, CY - 10, 22, 9], [CX + 70, CY + 18, 34, 14], [CX - 120, CY - 20, 18, 8]];
      gears.forEach(([x, y, R, n], i) => {
        const a = this.crank * (i % 2 ? -1 : 1) * (20 / R);
        c.save(); c.translate(x, y); c.scale(1, 0.55); c.rotate(a);
        c.fillStyle = i % 2 ? '#8a6a2a' : '#a7853a';
        c.beginPath(); for (let t = 0; t < n * 2; t++) { const ang = t / (n * 2) * TAU, rr = t % 2 ? R : R * 0.82; c.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr); } c.closePath(); c.fill();
        c.strokeStyle = INK; c.lineWidth = 1.5; c.stroke(); c.fillStyle = '#140d08'; c.beginPath(); c.arc(0, 0, R * 0.25, 0, TAU); c.fill();
        c.restore();
      });
      c.restore();
    }

    drawCrank(c) {
      const x = CX + RX - 24, y = CY + RY * 0.46 + TH * 0.55;
      c.fillStyle = '#8a6a2a'; c.beginPath(); c.ellipse(x, y, 5, 4, 0, 0, TAU); c.fill(); c.strokeStyle = INK; c.lineWidth = 1; c.stroke();
      const a = this.crank, hx = x + Math.cos(a) * 14, hy = y + Math.sin(a) * 9;
      c.strokeStyle = '#b08d3c'; c.lineWidth = 3; lineXY(c, x, y, hx, hy); c.strokeStyle = INK; c.lineWidth = 0.8; lineXY(c, x, y, hx, hy);
      c.fillStyle = '#7c2a24'; c.beginPath(); c.ellipse(hx + 3, hy, 4, 3, 0, 0, TAU); c.fill(); c.stroke();
    }

    topImage(sport) {
      const key = sport + '@' + this.k;
      if (this.topCache[key]) return this.topCache[key];
      const sc = this.k * this.dpr;
      const cv = document.createElement('canvas'); cv.width = Math.ceil((RX * 2 + 8) * sc); cv.height = Math.ceil((RY * 2 + 8) * sc);
      const g = cv.getContext('2d'); g.scale(sc, sc); g.translate(RX + 4, RY + 4);
      g.save(); ell(g, 0, 0, RX, RY); g.clip();
      (TOPS[sport] || TOPS.football)(g, RX, RY);
      // wear: grime toward the rim, scuffs where hands have been
      g.strokeStyle = 'rgba(20,10,0,.22)'; g.lineWidth = 14; ell(g, 0, 0, RX - 4, RY - 4); g.stroke();
      const r = rnd(sport.length * 31);
      g.strokeStyle = 'rgba(255,240,210,.10)'; g.lineWidth = 1.2;
      for (let i = 0; i < 18; i++) { const x = r() * RX * 1.6 - RX * 0.8, y = r() * RY * 1.6 - RY * 0.8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6 + r() * 14, y + r() * 4 - 2); g.stroke(); }
      // lamp falloff painted into the top
      const lf = g.createLinearGradient(-RX, 0, RX, 0); lf.addColorStop(0, 'rgba(255,230,180,.07)'); lf.addColorStop(0.5, 'rgba(0,0,0,0)'); lf.addColorStop(1, 'rgba(0,0,0,.22)');
      g.fillStyle = lf; g.fillRect(-RX, -RY, RX * 2, RY * 2);
      g.restore();
      // the wooden lip around the top
      g.strokeStyle = '#8a5b34'; g.lineWidth = 6; ell(g, 0, 0, RX - 2, RY - 2); g.stroke();
      g.strokeStyle = 'rgba(255,230,190,.25)'; g.lineWidth = 1; g.beginPath(); g.ellipse(0, 0, RX - 3, RY - 3, 0, Math.PI * 1.05, Math.PI * 1.7); g.stroke();
      g.strokeStyle = INK; g.lineWidth = 1.5; ell(g, 0, 0, RX, RY); g.stroke(); ell(g, 0, 0, RX - 5, RY - 5); g.lineWidth = 0.8; g.stroke();
      // chips in the lip
      g.fillStyle = '#c9a273'; for (let i = 0; i < 9; i++) { const a = r() * TAU; g.beginPath(); g.arc(Math.cos(a) * (RX - 2), Math.sin(a) * (RY - 2), 1.4 + r() * 1.5, 0, TAU); g.fill(); }
      this.topCache[key] = cv;
      return cv;
    }

    spectator(p, s) {
      const key = this.k + '/' + this.dpr;
      if (p.spr && p.sprKey === key) return p.spr;
      const sc = s * this.k * this.dpr, cv = document.createElement('canvas');
      cv.width = Math.ceil(18 * sc); cv.height = Math.ceil(32 * sc);
      const c = cv.getContext('2d'); c.scale(sc, sc); c.translate(9, 31);
      c.fillStyle = p.col; c.beginPath(); c.moveTo(-7, 0); c.lineTo(-6, -14); c.quadraticCurveTo(0, -18, 6, -14); c.lineTo(7, 0); c.fill(); c.strokeStyle = INK; c.lineWidth = 1.2; c.stroke();
      c.fillStyle = p.skin; c.beginPath(); c.arc(0, -21, 6, 0, TAU); c.fill(); c.stroke();
      if (p.hat) { c.fillStyle = p.hat; c.fillRect(-6.5, -29, 13, 4); c.strokeRect(-6.5, -29, 13, 4); }
      c.fillStyle = INK; c.fillRect(-2.5, -22, 1.4, 1.4); c.fillRect(1.5, -22, 1.4, 1.4);
      c.fillStyle = 'rgba(30,20,12,.38)'; c.fillRect(-9, -31, 18, 32);
      p.spr = cv; p.sprKey = key; return cv;
    }

    drawCrowd(c) {
      // a tin grandstand of peg spectators behind the table; only drawn if there's wall to put it on
      const bottom = CY - RY - 6, rowH = 26;
      const top = bottom - rowH * 3;
      if (top < -this.oy / this.k - 10) return;
      // how many extra rows fit between the running order strip and the stand
      const skyTop = ((this.ch > 330 ? this.reserveTop || 0 : 0) - this.oy) / this.k;
      const extra = Math.max(0, Math.min(5, Math.floor((top - skyTop - 4) / (rowH * 0.85))));
      for (let row = -extra; row < 3; row++) {
        const y = top + row * rowH * (row < 0 ? 0.85 : 1);
        c.fillStyle = (row + 10) % 2 ? '#4a3322' : '#55392a'; c.fillRect(0, y + rowH - 6, W, 6); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(0, y + rowH, W, 2);
      }
      const t = this.time, ten = this.tension, jump = Math.max(0, this.crowdJump);
      for (const p of this.crowd) {
        if (p.row < -extra) continue;
        const y = top + p.row * rowH * (p.row < 0 ? 0.85 : 1) + rowH - 6;
        let bob = this.reduced ? 0 : Math.abs(Math.sin(t * (p.sp + ten * 6) + p.ph)) * (1 + ten * 3) + jump * 10 * Math.abs(Math.sin(p.ph + t * 9));
        if (this.wave) { const at = this.wave.dir > 0 ? p.x / W : 1 - p.x / W, d = this.wave.t * 0.9 - at; if (d > 0 && d < 0.22) bob += Math.sin(d / 0.22 * Math.PI) * 12; }
        if (this.gasp > 0) bob += Math.min(1, this.gasp * 3) * 4;   // everyone up off their seat
        const s = 0.62 + p.row * 0.06;
        const spr = this.spectator(p, s);
        c.drawImage(spr, p.x - 9 * s, y - bob - 31 * s, 18 * s, 32 * s);
      }
      c.fillStyle = 'rgba(30,20,12,.3)'; c.fillRect(0, top - 30 - extra * rowH * 0.85, W, bottom - top + 32 + extra * rowH * 0.85);
      // boards held up in the front rows after a red card
      if (this.boards) {
        const b = this.boards, up = Math.min(1, b.t * 5) * (b.t > 1.8 ? Math.max(0, 1 - (b.t - 1.8) * 3) : 1);
        const front = this.crowd.filter(q => q.row >= 1);
        c.font = '12px "Alfa Slab One", serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        b.who.forEach((k, j) => {
          const q = front[k % front.length]; if (!q) return;
          const x = q.x, y = top + q.row * rowH - 18 * up - Math.abs(Math.sin(t * 8 + j)) * 3;
          c.save(); c.translate(x, y); c.rotate((j - 1) * 0.12);
          const bw = c.measureText(b.text).width / 2 + 6; c.fillStyle = '#efe3c6'; c.fillRect(-bw, -8, bw * 2, 16); c.strokeStyle = INK; c.lineWidth = 1.2; c.strokeRect(-bw, -8, bw * 2, 16);
          c.fillStyle = '#a8342b'; c.fillText(b.text, 0, 1); c.fillStyle = '#7a4527'; c.fillRect(-1, 8, 2, 10);
          c.restore();
        });
      }
      // the far rows sit in the gloom
      if (extra) { const gy = top - extra * rowH * 0.85 - 10, gr = c.createLinearGradient(0, gy, 0, top + 6); gr.addColorStop(0, 'rgba(26,18,12,.75)'); gr.addColorStop(1, 'rgba(26,18,12,0)'); c.fillStyle = gr; c.fillRect(0, gy, W, top + 6 - gy); }
    }

    drawRef(c) {
      const { x, y } = REF_POS;
      // brass post and platform
      c.fillStyle = '#8a6a2a'; c.fillRect(x - 2.5, y, 5, CY - y); c.strokeStyle = INK; c.lineWidth = 1; c.strokeRect(x - 2.5, y, 5, CY - y);
      c.fillStyle = '#a7853a'; ell(c, x, y + 1, 16 * FIG, 5 * FIG); c.fill(); c.stroke();
      const t = this.tension;
      let dx = 0;
      if (this.varRef) {
        const v = this.varRef, go = Math.min(1, v.t / 0.9), home = v.back == null ? 0 : Math.min(1, (v.t - v.back) / 0.9);
        dx = 40 * ease(go) * (1 - ease(home));
        // the monitor on its stand, screen flickering
        const mx = x + 58, my = y - 30;
        c.fillStyle = '#5a5248'; c.fillRect(mx - 1.5, my + 14, 3, CY - my - 14);
        c.fillStyle = '#25211d'; c.strokeStyle = INK; c.lineWidth = 1; c.fillRect(mx - 13, my - 2, 26, 18); c.strokeRect(mx - 13, my - 2, 26, 18);
        c.fillStyle = this.reduced ? '#7fb3c9' : 'hsl(200,45%,' + (55 + 10 * Math.sin(this.time * 9)) + '%)'; c.fillRect(mx - 10, my + 1, 20, 12);
        c.fillStyle = '#efe3c6'; c.font = 'bold 7px sans-serif'; c.textAlign = 'center'; c.fillText('VAR', mx, my - 5);
      }
      if (dx) { c.save(); c.translate(dx, 0); }
      this.ref.draw(c, x, y - 3, 0.86 * FIG, 0, 0);
      // whistle on a lanyard, in the raised hand
      const ref = this.ref; const a = ref.armR.x;
      const hx = x + (10 + Math.sin(-a) * -18 * -1) * 0.86, hy = y - 3 + (-5 - 33 + Math.cos(a) * 18) * 0.86 - ref.hop.x * 0.86;
      c.fillStyle = '#c8c2b0'; c.strokeStyle = INK; c.lineWidth = 0.8; c.beginPath(); c.ellipse(hx - 2, hy - 1, 3, 2, 0.3, 0, TAU); c.fill(); c.stroke();
      if (ref.mood === 'shout') { c.strokeStyle = '#efe3c6'; c.lineWidth = 1.5; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(x - 6, y - 52, 10 + i * 6, -0.9, 0.2); c.stroke(); } }
      // sweat on the ref's brow too, near the end
      if (t > 0.8 && !this.reduced) { c.fillStyle = '#e9f1ee'; c.beginPath(); c.arc(x + 9, y - 62 + (this.time * 30 % 10), 1.3, 0, TAU); c.fill(); }
      if (dx) c.restore();
    }

    drawFigure(c, i) {
      const f = this.figs[i]; if (f.hidden) return;
      const p = this.seatPos(i);
      const e = f.exit;
      if (e) {
        if (e.door != null) { c.fillStyle = '#0d0805'; ell(c, p.x, p.y, 20 * p.s * e.door, 7.5 * p.s * e.door); c.fill(); }
        if (e.panel != null) { c.save(); c.translate(p.x, p.y); c.scale(1, Math.cos(e.panel * Math.PI)); c.fillStyle = '#5e3c24'; c.fillRect(-20 * p.s, -7 * p.s, 40 * p.s, 14 * p.s); c.strokeStyle = INK; c.strokeRect(-20 * p.s, -7 * p.s, 40 * p.s, 14 * p.s); c.restore(); }
        if (e.coil != null) { c.strokeStyle = '#8f8a7d'; c.lineWidth = 2; c.beginPath(); for (let k = 0; k <= 24; k++) { const yy = p.y - k * (1 - e.coil * 0.6) * 0.8; c.lineTo(p.x + Math.sin(k * 1.6) * 7 * p.s, yy); } c.stroke(); }
        c.save();
        if (e.kind === 'trapdoor') { c.beginPath(); c.rect(p.x - 60, p.y - 260, 120, 262); c.clip(); }
        f.extraRot = e.rot || 0;
        f.draw(c, p.x + (e.dx || 0), p.y + (e.dy || 0) + (e.drop || 0), p.s, this.tension, 1);
        c.restore();
        if (e.hook != null) this.drawHook(c, p, e);
        if (e.claw != null) this.drawClaw(c, p, e);
        return;
      }
      f.extraRot = 0;
      f.draw(c, p.x, p.y, p.s, f.holding ? this.tension : 0, 1);
      // ball resting in the holder's hands
      if (i === this.holder && !this.ball) {
        const st = BALLS[this.sport] || BALLS.football;
        const bob = Math.sin(this.time * 6) * 1.5;
        const bx = p.x + 12 * p.s, by = p.y - (26 + f.hop.x) * p.s + bob;
        if (st.motion !== 'drive' && st.motion !== 'slide' && st.motion !== 'roll') { c.save(); c.translate(bx, by); st.draw(c, st.size * p.s, this.time * 0.5, 1, 0); c.restore(); }
        else { c.save(); c.translate(p.x + 16 * p.s, p.y + 2); st.draw(c, st.size * p.s, 0, 1, 0); c.restore(); }
      }
    }

    drawHook(c, p, e) {
      const hx = p.x + (e.dx || 0), hy = p.y - 66 * p.s + (e.dy || 0);
      const startX = hx - 140 * (1 - e.hook), topY = -40;
      const crook = () => { c.beginPath(); c.moveTo(startX - 260, topY + 30); c.lineTo(startX, hy - 26); c.lineTo(startX, hy - 6); c.arc(startX + 14, hy - 6, 14, Math.PI, Math.PI * 2.15, false); };
      c.lineCap = 'round';
      crook(); c.strokeStyle = INK; c.lineWidth = 10; c.stroke();
      crook(); c.strokeStyle = '#8a5b34'; c.lineWidth = 7; c.stroke();
      c.beginPath(); c.moveTo(startX, hy - 26); c.lineTo(startX, hy - 6); c.arc(startX + 14, hy - 6, 14, Math.PI, Math.PI * 2.15, false); c.strokeStyle = '#b08d3c'; c.lineWidth = 6; c.stroke();
      c.lineCap = 'butt';
    }
    drawClaw(c, p, e) {
      const x = p.x, top = -60, y = p.y - 70 * p.s + (e.dy || 0) - (1 - e.claw) * 140;
      c.strokeStyle = '#3d3a33'; c.lineWidth = 2; lineXY(c, x, top, x, y - 8);
      c.fillStyle = '#a7853a'; c.fillRect(x - 6, y - 12, 12, 6); c.strokeStyle = INK; c.lineWidth = 1; c.strokeRect(x - 6, y - 12, 12, 6);
      const closed = e.t > 0.45 ? 1 : 0;
      c.strokeStyle = '#8f8a7d'; c.lineWidth = 2.5;
      for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + s * 4, y - 6); c.quadraticCurveTo(x + s * (14 - closed * 5), y + 2, x + s * (8 - closed * 3), y + 12); c.stroke(); }
    }

    /* The lights go down on everyone but whoever's holding it, a little more the longer it goes on. */
    drawSpotlight(c) {
      const k = this.reduced ? 0.6 : 1, a = Math.max(0, (this.tension - 0.3) / 0.7) * 0.5 * k;
      if (a < 0.01 || this.holder < 0) return;
      const p = this.seatPos(this.holder), x0 = -this.ox / this.k, y0 = -this.oy / this.k, w = this.cw / this.k, h = this.ch / this.k;
      const g = c.createRadialGradient(p.x, p.y - 30 * p.s, 22 * p.s, p.x, p.y - 30 * p.s, 150);
      g.addColorStop(0, 'rgba(14,9,5,0)'); g.addColorStop(1, 'rgba(14,9,5,' + a.toFixed(3) + ')');
      c.fillStyle = g; c.fillRect(x0, y0, w, h);
    }

    drawNamePlate(c, i) {
      const f = this.figs[i]; if (f.hidden || f.exit) return;
      const p = this.seatPos(i);
      let name = f.spec.human ? (this.meName || 'You').toUpperCase() : f.away ? 'SUB' : f.spec.name.toUpperCase();
      const n = this.figs.length, has = i === this.holder, next = i === this.nextSeat && !has;
      if (n > 6 && name.length > 9) name = name.slice(0, 8) + '\u2026';
      // never smaller than about 10 px on screen; the holder and whoever is next a size up
      const minPx = has || next ? 12.5 : 10;
      // the holder's plate throbs as it gets tense
      const pulse = has && !this.reduced ? 1 + Math.max(0, this.tension - 0.4) * 0.12 * (0.5 + 0.5 * Math.sin(this.time * (5 + this.tension * 9))) : 1;
      const fs = Math.max(8.5 * p.s, minPx / this.k) * pulse, hgt = fs * 1.3;
      c.font = `${Math.round(fs * 10) / 10}px "Alfa Slab One", serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
      const w = c.measureText(name).width + fs;
      const y = p.y + 12 * p.s + (hgt - 11 * p.s) * 0.4;
      c.fillStyle = has ? '#d6a93a' : next ? '#efe3c6' : f.spec.human ? '#e7cf8a' : '#efe3c6';
      c.fillRect(p.x - w / 2, y - hgt / 2, w, hgt);
      c.strokeStyle = has || next ? '#a8342b' : INK; c.lineWidth = has || next ? 2.2 / this.k + 0.6 : 1; c.strokeRect(p.x - w / 2, y - hgt / 2, w, hgt);
      c.fillStyle = INK; c.fillText(name, p.x, y + 0.5);
      if (next) {   // a small red tab: you're next
        const tw = fs * 2.6, th = fs * 1.05, tx = p.x + w / 2 - tw * 0.35, ty = y - hgt / 2 - th * 0.55;
        c.fillStyle = '#a8342b'; c.fillRect(tx - tw / 2, ty - th / 2, tw, th);
        c.fillStyle = '#efe3c6'; c.font = `700 ${Math.round(fs * 0.72 * 10) / 10}px "Archivo Narrow", sans-serif`; c.fillText('next', tx, ty + 0.5);
      }
    }

    ballPos() {
      const b = this.ball, st = b.style;
      const u = Math.max(0, Math.min(1, b.t / b.dur));
      const A = b.A, B = b.B;
      const handA = { x: A.x + 12 * A.s * b.dir, y: A.y - 30 * A.s }, handB = { x: B.x - 10 * B.s * b.dir, y: B.y - 26 * B.s };
      const footA = { x: A.x + (CX - A.x) * 0.12, y: A.y + (CY - A.y) * 0.12 }, footB = { x: B.x + (CX - B.x) * 0.12, y: B.y + (CY - B.y) * 0.12 };
      let x, y, gx, gy, h = 0, rot = 0, vx = B.x - A.x, vy = B.y - A.y;
      switch (st.motion) {
        case 'roll': case 'slide': {
          const e = st.motion === 'slide' ? easeOut(u) : u;
          gx = footA.x + (footB.x - footA.x) * e; gy = footA.y + (footB.y - footA.y) * e; x = gx; y = gy - st.size; rot = e * Math.hypot(vx, vy) / st.size; break; }
        case 'drive': {
          const a0 = A.a, a1raw = B.a; let d = a1raw - a0; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU;
          const e = ease(u), a = a0 + d * e, R = 1.08;
          gx = CX + Math.cos(a) * SEAT_RX * R; gy = CY + Math.sin(a) * SEAT_RY * R; x = gx; y = gy - 3;
          vx = -Math.sin(a) * Math.sign(d) * SEAT_RX; vy = Math.cos(a) * Math.sign(d) * SEAT_RY; break; }
        case 'bounce': {
          gx = handA.x + (handB.x - handA.x) * u; const gyA = footA.y, gyB = footB.y; gy = gyA + (gyB - gyA) * u;
          const lineY = handA.y + (handB.y - handA.y) * u;
          if (u < 0.5) { const v = u / 0.5; y = lineY + (gy - lineY) * v * v; } else { const v = (u - 0.5) / 0.5; y = gy + (lineY - gy) * (1 - (1 - v) * (1 - v)) - Math.sin(v * Math.PI) * (st.h || 14); }
          x = gx; rot = u * 12; break; }
        default: { // arc, dart, salt
          gx = handA.x + (handB.x - handA.x) * u; gy = footA.y + (footB.y - footA.y) * u;
          const lineY = handA.y + (handB.y - handA.y) * u;
          h = (st.h || 20) * 4 * u * (1 - u) * (b.nutmeg ? 1.5 : 1);
          x = gx; y = lineY - h; rot = u * (st.spin || 5) * TAU * 0.25;
          vy = (handB.y - handA.y) - (st.h || 20) * 4 * (1 - 2 * u); }
      }
      return { x, y, gx, gy, rot, vx, vy, u };
    }

    drawBall(c) {
      if (!this.ball || this.ball.t < 0) return;
      const b = this.ball, st = b.style, p = this.ballPos();
      const s = FIG * (0.88 + 0.14 * Math.sin(Math.atan2((p.gy - CY) / SEAT_RY, (p.gx - CX) / SEAT_RX)));
      // shadow on the table surface under the ball
      const hgt = Math.max(0, p.gy - p.y);
      c.fillStyle = `rgba(15,8,3,${Math.max(0.1, 0.35 - hgt / 200)})`; ell(c, p.gx + 3 + hgt * 0.1, p.gy, st.size * s * (1 + hgt / 120), st.size * s * 0.4); c.fill();
      if (b.nutmeg) { c.strokeStyle = 'rgba(214,169,58,.6)'; c.lineWidth = 2; c.setLineDash([2, 4]); lineXY(c, b.A.x, b.A.y - 26, p.x, p.y); c.setLineDash([]); }
      c.save(); c.translate(p.x, p.y);
      if (st.motion === 'salt') { const spread = p.u * 8; for (let i = 0; i < 12; i++) { c.fillStyle = '#f5f1e6'; c.beginPath(); c.arc(Math.cos(i * 2.2) * spread * (i % 4) / 2, Math.sin(i * 1.7) * spread * 0.6, 1.3, 0, TAU); c.fill(); } }
      else st.draw(c, st.size * s, p.rot, p.vx, p.vy);
      c.restore();
    }

    drawDirection(c) {
      const a = Math.min(1, this.dirFlash);
      c.save(); c.globalAlpha = a; c.translate(CX, CY); c.scale(1, RY / RX);
      c.strokeStyle = '#efe3c6'; c.lineWidth = 6; c.setLineDash([14, 10]);
      const start = this.time * 2 * this.dir;
      c.beginPath(); c.arc(0, 0, 60, start, start + Math.PI * 1.4 * (this.dir > 0 ? 1 : 1)); c.stroke(); c.setLineDash([]);
      const endA = start + Math.PI * 1.4; const ex = Math.cos(endA) * 60, ey = Math.sin(endA) * 60;
      c.translate(ex, ey); c.rotate(endA + (this.dir > 0 ? Math.PI / 2 : -Math.PI / 2));
      c.fillStyle = '#efe3c6'; c.beginPath(); c.moveTo(0, -12); c.lineTo(10, 6); c.lineTo(-10, 6); c.fill();
      c.restore();
      c.save(); c.globalAlpha = a; c.font = '16px "Alfa Slab One", serif'; c.textAlign = 'center'; c.fillStyle = '#efe3c6'; c.strokeStyle = INK; c.lineWidth = 3;
      c.strokeText('SWITCH', CX, CY + 5); c.fillText('SWITCH', CX, CY + 5); c.restore();
    }

    drawPlacard(c, i) {
      const f = i === 'ref' ? this.ref : this.figs[i];
      if (!f || !f.placard || f.hidden) return;
      const pl = f.placard;
      const p = i === 'ref' ? { x: REF_POS.x, y: REF_POS.y - 4, s: 0.86 * FIG } : this.seatPos(i);
      const pop = Math.max(0, pl.pop.x);
      const fs = 12.5;
      c.font = `600 ${fs}px "Archivo Narrow", sans-serif`;
      const text = pl.kind === 'think' ? '.'.repeat(1 + Math.floor(this.time * 3) % 3) : pl.text;
      const tw = Math.min(150, c.measureText(text).width);
      const w = tw + 12, h = fs + 8;
      let x = p.x, y = p.y - 84 * p.s - (f.hop ? f.hop.x : 0) * p.s;
      if (i !== 'ref' && p.y < CY) y = p.y - 78 * p.s;
      x = Math.max(w / 2 + 2, Math.min(W - w / 2 - 2, x));
      y = Math.max(h / 2 + 2 - this.oy / this.k, y);
      c.save(); c.translate(x, y); c.scale(pop, pop); c.rotate((f.wonk.misreg || 0) * 0.02);
      const bg = pl.kind === 'rare' ? '#d6a93a' : pl.kind === 'var' ? '#d6a93a' : pl.kind === 'line' ? '#2a2118' : '#efe3c6';
      c.fillStyle = 'rgba(10,6,3,.35)'; c.fillRect(-w / 2 + 2, -h / 2 + 2, w, h);
      c.fillStyle = bg; c.fillRect(-w / 2, -h / 2, w, h);
      c.strokeStyle = INK; c.lineWidth = 1.4; c.strokeRect(-w / 2, -h / 2, w, h);
      // tail
      const tx = Math.max(-w / 2 + 6, Math.min(w / 2 - 6, p.x - x));
      c.fillStyle = bg; c.beginPath(); c.moveTo(tx - 4, h / 2 - 1); c.lineTo(tx, h / 2 + 6); c.lineTo(tx + 4, h / 2 - 1); c.fill(); c.beginPath(); c.moveTo(tx - 4, h / 2); c.lineTo(tx, h / 2 + 6); c.lineTo(tx + 4, h / 2); c.stroke();
      c.fillStyle = pl.kind === 'line' ? '#efe3c6' : INK; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(text, 0, 1, 150);
      if (pl.kind === 'no') { c.strokeStyle = '#a8342b'; c.lineWidth = 2.2; lineXY(c, -tw / 2 - 2, 1, tw / 2 + 2, -1); }
      c.restore();
    }
  }

  root.AT.Scene = Scene;
})(window);
