/* Painted wooden figures on weighted bases. Spring physics for weight, lag and settle.
   Local space: origin = centre of the base on the table surface; up is negative y. */
(function (root) {
  const { rnd, ell, INK } = root.AT.themes;
  const TAU = Math.PI * 2;
  const WOOD = '#b8915f', WOOD_DK = '#9c7448';

  class Spring {
    constructor(k, c, x) { this.k = k; this.c = c; this.x = x || 0; this.v = 0; this.t = x || 0; }
    step(dt) { const a = -this.k * (this.x - this.t) - this.c * this.v; this.v += a * dt; this.x += this.v * dt; }
    kick(v) { this.v += v; }
  }

  /* A person's own look, picked on the set-up screen: {hair, hat, kit, col, skin} as positions in these lists. */
  const LOOK = {
    hair: [['Short', 's', '#3a2a1c'], ['Short, fair', 's', '#c9a25a'], ['Long', 'l', '#3a2a1c'], ['Long, red', 'l', '#a4502a'],
      ['Bun', 'b', '#4a3424'], ['Mohawk', 'm', '#2a2118'], ['Curly', 'c', '#2a2118'], ['Bald', 'x', '#3a2a1c'], ['Grey', 's', '#bfb8a8']],
    hat: ['No hat', 'Flat cap', 'Bobble hat', 'Headband', 'Bucket hat'],
    kit: ['Hoops', 'Stripes', 'Sash', 'Number'],
    col: [['Red', '#a8342b', '#efe3c6'], ['Green', '#2f5e3e', '#efe3c6'], ['Navy', '#2c3e5c', '#d6a93a'], ['Mustard', '#d6a93a', '#2a2118'],
      ['Claret', '#6a2438', '#8fb8d8'], ['Sky', '#6f9ec2', '#efe3c6'], ['Orange', '#c8642a', '#2a2118'], ['White', '#e8dfca', '#a8342b'],
      ['Purple', '#5b3a78', '#d6a93a'], ['Black', '#2b2622', '#d6a93a']],
    skin: ['#f0c9a8', '#e2b48f', '#c98f68', '#a46a45', '#7a4a2e']
  };
  function lookOf(l) {
    l = l || {};
    const at = (list, k) => list[((k | 0) % list.length + list.length) % list.length];
    const hair = at(LOOK.hair, l.hair), col = at(LOOK.col, l.col);
    return { hair: hair[1], hairName: hair[0], hairCol: hair[2], hat: ((l.hat | 0) % LOOK.hat.length + LOOK.hat.length) % LOOK.hat.length,
      kit: ((l.kit | 0) % LOOK.kit.length + LOOK.kit.length) % LOOK.kit.length, body: col[1], trim: col[2], colName: col[0], skin: at(LOOK.skin, l.skin) };
  }
  function lookPaint(l) { const L = lookOf(l); return { body: L.body, trim: L.trim, skin: L.skin, hair: L.hairCol, base: L.body, accent: L.trim }; }
  function randomLook(r) { r = r || Math.random; return { hair: Math.floor(r() * LOOK.hair.length), hat: Math.floor(r() * LOOK.hat.length), kit: Math.floor(r() * LOOK.kit.length), col: Math.floor(r() * LOOK.col.length), skin: Math.floor(r() * LOOK.skin.length) }; }

  let REDUCED = false;
  function setReduced(r) { REDUCED = r; }

  class Figure {
    constructor(spec) {
      this.spec = spec;           // {id, name, look, paint, human, ref}
      const r = rnd(hash(spec.id));
      this.r = r;
      this.lean = new Spring(90, 9);       // radians
      this.squash = new Spring(260, 13);   // + squashed, - stretched
      this.hop = new Spring(140, 10);      // px up
      this.head = new Spring(70, 6);       // head lag (radians)
      this.armL = new Spring(110, 9, 0.35);
      this.armR = new Spring(110, 9, -0.35);
      this.phase = r() * 10;
      this.keyAngle = r() * TAU;
      this.blink = 0; this.nextBlink = 1 + r() * 3;
      this.mood = 'idle';                  // idle, think, panic, sad, happy, hold
      this.moodT = 0;
      this.timeline = [];
      this.time = 0;
      this.sweat = [];
      this.placard = null;
      this.cards = 0;
      this.out = false;
      this.exit = null;   // {kind, t}
      this.hidden = false;
      this.holding = false;
      this.look = 0;      // -1..1 glance direction
      this.nextHopIn = 1.5 + r() * 2;
      // wonk: fixed asymmetries painted in at the factory
      this.wonk = { eyeDy: (r() - 0.5) * 1.6, headTilt: (r() - 0.5) * 0.12, mouthTilt: (r() - 0.5) * 0.3, noseDx: (r() - 0.5) * 1.6, misreg: (r() - 0.5) * 1.4 };
      this.chips = [];
      const nChips = spec.ref ? 1 : 3;
      for (let i = 0; i < nChips; i++) { const edge = r() < 0.5 ? -1 : 1; this.chips.push({ x: edge * (7 + r() * 4), y: -4 - r() * 30, s: 1.2 + r() * 1.6, a: r() * TAU }); }
      this.baseChips = [];
      for (let i = 0; i < 4; i++) this.baseChips.push({ a: 0.3 + r() * (Math.PI - 0.6), s: 1 + r() * 1.6 });
    }

    after(delay, fn) { this.timeline.push({ at: this.time + delay, fn }); }

    say(text, kind, life) {
      this.placard = { text, kind: kind || 'ok', life: life || 2.4, age: 0, pop: new Spring(320, 14, 0) };
      this.placard.pop.t = 1;
    }

    /* ---- actions ---- */
    anticipate(dir) { const m = REDUCED ? 0.3 : 1; this.squash.t = 0.16 * m; this.lean.t = -dir * 0.16 * m; (dir > 0 ? this.armR : this.armL).t = dir > 0 ? -2.4 : 2.4; }
    release(dir) {
      const m = REDUCED ? 0.3 : 1;
      this.squash.t = 0; this.squash.kick(-6 * m); this.lean.t = 0; this.lean.kick(dir * 5 * m); this.hop.kick(40 * m);
      (dir > 0 ? this.armR : this.armL).t = dir > 0 ? 1.1 : -1.1;
      this.after(0.35, () => { this.armR.t = -0.35; this.armL.t = 0.35; });
    }
    receive(dir) {
      const m = REDUCED ? 0.3 : 1;
      this.squash.kick(7 * m); this.lean.kick(-dir * 4 * m); this.head.kick(-dir * 5 * m);
      this.armL.t = -0.9; this.armR.t = 0.9;
      this.after(0.4, () => { this.armL.t = 0.5; this.armR.t = -0.5; });
    }
    wrong() { const m = REDUCED ? 0.3 : 1; this.head.kick(7 * m); this.after(0.12, () => this.head.kick(-12 * m)); this.after(0.26, () => this.head.kick(8 * m)); this.squash.kick(3 * m); this.setMood('sad', 1.2); }
    cheer() { const m = REDUCED ? 0.3 : 1; this.hop.kick(90 * m); this.squash.kick(-5 * m); this.armL.t = 2.6; this.armR.t = -2.6; this.after(0.7, () => { this.armL.t = 0.35; this.armR.t = -0.35; }); this.setMood('happy', 1.5); }
    jolt() { const m = REDUCED ? 0.3 : 1; this.hop.kick(70 * m); this.squash.kick(-6 * m); this.head.kick(9 * m); this.setMood('sad', 2.5); }
    /* A deep cut: each character celebrates their own way. */
    celebrate() {
      const st = (this.spec.style && this.spec.style.celebrate) || 'jump', m = REDUCED ? 0.3 : 1;
      this.setMood('happy', 1.9); this.panicking = false;
      const rest = (d) => this.after(d, () => { this.armL.t = 0.35; this.armR.t = -0.35; this.lean.t = 0; this.squash.t = 0; });
      switch (st) {
        case 'bow': this.armR.t = -1.2; this.lean.t = 0.55 * m; this.after(0.55, () => { this.lean.t = 0; this.hop.kick(30 * m); this.armR.t = -2.4; }); rest(1.1); break;
        case 'clap': for (let k = 0; k < 5; k++) { this.after(k * 0.17, () => { this.armL.t = 1.7; this.armR.t = -1.7; }); this.after(k * 0.17 + 0.08, () => { this.armL.t = 0.9; this.armR.t = -0.9; }); } rest(0.95); break;
        case 'chest': for (let k = 0; k < 3; k++) this.after(k * 0.24, () => { this.armL.t = 1.25; this.armR.t = -1.25; this.squash.kick(-7 * m); this.hop.kick(24 * m); this.after(0.1, () => { this.armL.t = 0.4; this.armR.t = -0.4; }); }); this.after(0.75, () => { this.armL.t = 2.8; this.armR.t = -2.8; }); rest(1.3); break;
        case 'pump': for (let k = 0; k < 3; k++) { this.after(k * 0.22, () => { this.armR.t = -2.9; this.hop.kick(30 * m); }); this.after(k * 0.22 + 0.11, () => { this.armR.t = -1.4; }); } rest(0.8); break;
        case 'wave': this.armL.t = 2.7; this.armR.t = -2.7; for (let k = 0; k < 5; k++) this.after(k * 0.18, () => this.lean.kick((k % 2 ? 4 : -4) * m)); rest(1.0); break;
        case 'spin': for (let k = 0; k < 6; k++) this.after(k * 0.09, () => { this.head.kick((k % 2 ? 12 : -12) * m); this.lean.kick((k % 2 ? 3 : -3) * m); this.hop.kick(14 * m); }); this.armL.t = 1.8; this.armR.t = -1.8; rest(0.8); break;
        default: for (let k = 0; k < 3; k++) this.after(k * 0.26, () => { this.hop.kick(75 * m); this.squash.kick(-5 * m); }); this.armL.t = 2.6; this.armR.t = -2.6; rest(0.85);
      }
    }

    /* Holding it late: each character panics their own way. p is 0..1 how bad it's got. */
    panic(p) {
      const st = (this.spec.style && this.spec.style.panic) || 'shake', t = this.time;
      this.panicking = true;
      switch (st) {
        case 'pace': this.lean.t = Math.sin(t * 5) * 0.16 * p; break;
        case 'fan': this.armR.t = -2.5 + Math.sin(t * 18) * 0.45; break;
        case 'bounce': this.nextHopIn = Math.min(this.nextHopIn, 0.22); break;
        case 'freeze': this.nextHopIn = 1; if (this.r() < 0.02 + p * 0.03) { this.head.kick((this.r() - 0.5) * 30); this.squash.kick(4); } break;
        case 'clutch': this.armL.t = 2.9; this.armR.t = -2.9; this.lean.t = Math.sin(t * 3) * 0.06 * p; break;
        case 'shake': this.head.kick((this.r() - 0.5) * 14 * p); this.lean.kick((this.r() - 0.5) * 1.2 * p); break;
        case 'pearls': this.armL.t = 1.85; this.head.kick((this.r() - 0.5) * 5 * p); break;
        case 'windmill': this.armL.t = Math.sin(t * 11) * 2.6; this.armR.t = Math.cos(t * 11) * -2.6; break;
        case 'shrink': this.squash.t = 0.2 * p; this.head.t = 0; break;
        case 'wipe': this.armR.t = -2.65 + Math.sin(t * 7) * 0.3; break;
      }
    }
    calm() {
      if (!this.panicking) return;
      this.panicking = false;
      this.lean.t = 0; this.squash.t = 0; if (this.mood !== 'think') { this.armL.t = 0.35; this.armR.t = -0.35; }
    }

    nudge(strength) { if (REDUCED) return; this.hop.kick(strength * (20 + this.r() * 25)); this.lean.kick((this.r() - 0.5) * strength * 3); this.head.kick((this.r() - 0.5) * strength * 3); }
    think(on) { if (on) { this.armR.t = -2.2; this.setMood('think', 99); } else { if (this.armR.t < -1.5) this.armR.t = -0.35; if (this.mood === 'think') this.setMood('idle', 0); } }
    setMood(m, dur) { this.mood = m; this.moodT = dur; }

    update(dt, tension) {
      this.time += dt;
      for (let i = this.timeline.length - 1; i >= 0; i--) if (this.timeline[i].at <= this.time) { const f = this.timeline[i].fn; this.timeline.splice(i, 1); f(); }
      const n = Math.max(1, Math.ceil(dt / (1 / 120))), h = dt / n;
      for (let i = 0; i < n; i++) { this.lean.step(h); this.squash.step(h); this.hop.step(h); this.head.step(h); this.armL.step(h); this.armR.step(h); }
      if (this.hop.x < 0) { this.hop.x = 0; if (this.hop.v < -30) { this.squash.kick(-this.hop.v * 0.02); } this.hop.v = Math.abs(this.hop.v) * 0.25; }
      // clockwork idle: little stepping hops and a turning key
      this.keyAngle += dt * (this.holding ? 6 + tension * 10 : 1.6);
      this.nextHopIn -= dt;
      if (this.nextHopIn <= 0 && !this.out && !REDUCED) {
        this.nextHopIn = (this.holding ? 0.5 : 1.6) + this.r() * 2.4;
        this.hop.kick(14 + this.r() * 10 + tension * 25); this.lean.kick((this.r() - 0.5) * 1.2);
      }
      if (this.moodT > 0) { this.moodT -= dt; if (this.moodT <= 0 && this.mood !== 'think') this.mood = 'idle'; }
      this.blink -= dt; if (this.blink < -0.12) { this.nextBlink -= dt; if (this.nextBlink < 0) { this.blink = 0.12; this.nextBlink = 1.5 + this.r() * 3.5; } }
      // panic, each to their own
      if (this.holding && tension > 0.45 && !REDUCED && !this.out && this.mood !== 'happy') this.panic((tension - 0.45) / 0.55);
      else this.calm();
      // sweat
      if (this.holding && tension > 0.35 && !REDUCED && this.r() < dt * (2 + tension * 10)) {
        const s = this.r() < 0.5 ? -1 : 1;
        this.sweat.push({ x: s * 9, y: -60, vx: s * (25 + this.r() * 30), vy: -50 - this.r() * 40, life: 0.8 });
      }
      for (const d of this.sweat) { d.vy += 300 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.life -= dt; }
      this.sweat = this.sweat.filter(d => d.life > 0);
      if (this.placard) { this.placard.age += dt; const p = this.placard.pop; for (let i = 0; i < n; i++) p.step(h); if (this.placard.age > this.placard.life) this.placard = null; }
    }

    /* ---- drawing ---- */
    draw(c, x, y, s, tension, light) {
      if (this.hidden) return;
      const sp = this.spec, P = sp.paint;
      const hop = this.hop.x, sq = this.squash.x;
      const wob = REDUCED ? 0 : Math.sin(this.time * 2.1 + this.phase) * 0.025 + (this.holding ? Math.sin(this.time * 31) * tension * 0.05 : 0);
      c.save(); c.translate(x, y); c.scale(s, s);

      // shadow on the table: offset away from the lamp, shrinks and softens with height
      const sh = Math.max(0.35, 1 - hop / 90);
      c.fillStyle = `rgba(20,12,6,${0.32 * sh})`;
      ell(c, 5 + hop * 0.12, 2.5, 19 * sh, 6.5 * sh); c.fill();


      // weighted base
      c.save(); c.translate(0, -0.5);
      c.fillStyle = shade(P.base, -0.35); ell(c, 0, 0, 17, 6.5); c.fill();
      c.fillRect(-17, -5, 34, 5);
      c.fillStyle = P.base; ell(c, 0, -5, 17, 6.5); c.fill();
      c.strokeStyle = INK; c.lineWidth = 1.2; ell(c, 0, -5, 17, 6.5); c.stroke();
      c.beginPath(); c.moveTo(-17, -5); c.lineTo(-17, 0); c.ellipse(0, 0, 17, 6.5, 0, Math.PI, 0, true); c.lineTo(17, -5); c.stroke();
      c.fillStyle = WOOD; for (const ch of this.baseChips) { const bx = Math.cos(ch.a) * 16.5, by = Math.sin(ch.a) * 6 - 2; c.beginPath(); c.moveTo(bx - ch.s, by); c.lineTo(bx, by - ch.s); c.lineTo(bx + ch.s * 0.8, by + 0.6); c.lineTo(bx, by + ch.s * 0.7); c.fill(); }
      // cards stuck to the front of the base
      for (let i = 0; i < this.cards; i++) { c.fillStyle = i ? '#c8352a' : '#e8c23a'; c.save(); c.translate(-9 + i * 6, -2); c.rotate(-0.15 + i * 0.3); c.fillRect(-2.5, -3.5, 5, 7); c.strokeStyle = INK; c.lineWidth = 0.8; c.strokeRect(-2.5, -3.5, 5, 7); c.restore(); }
      c.restore();

      // body pivot on top of the base
      c.translate(0, -5 - hop);
      c.rotate(this.lean.x + wob + (this.extraRot || 0));
      c.scale(1 + sq * 0.55, 1 - sq);

      const wide = sp.look === 'kev' ? 3 : sp.look === 'baz' ? 2 : sp.look === 'gordon' ? 1.5 : sp.look === 'ref' ? 1 : 0;
      // wind-up key behind the body
      if (!sp.ref) this.drawKey(c, sp.human);
      // arms behind for the far side? keep simple: left arm behind body
      this.drawArm(c, -10 - wide, -33, this.armL.x, P, -1);
      this.drawTorso(c, P, wide, sp);
      this.drawArm(c, 10 + wide, -33, this.armR.x, P, 1);
      // head with its own lagging spring
      c.save(); c.translate(0, -40); c.rotate(this.head.x * 0.06 + this.wonk.headTilt + this.look * 0.08);
      this.drawHead(c, P, sp, tension);
      c.restore();

      c.restore();

      // sweat drops (unscaled space math)
      for (const d of this.sweat) { c.fillStyle = '#e9f1ee'; c.strokeStyle = INK; c.lineWidth = 0.8; c.beginPath(); c.ellipse(x + d.x * s, y + (d.y - hop) * s, 1.6 * s, 2.3 * s, 0, 0, TAU); c.fill(); c.stroke(); }
    }

    drawKey(c, big) {
      const k = big ? 1.4 : 1;
      c.save(); c.translate(big ? 0 : 9, -24);
      c.fillStyle = '#b08d3c'; c.strokeStyle = INK; c.lineWidth = 1;
      if (big) {
        // seen from behind: the key faces us, wings spin edge-on
        const w = Math.cos(this.keyAngle);
        c.fillRect(-1.5, -2, 3, 4);
        c.beginPath(); c.ellipse(-6 * w * k, 0, Math.abs(5 * w) * k + 0.5, 4 * k, 0, 0, TAU); c.fill(); c.stroke();
        c.beginPath(); c.ellipse(6 * w * k, 0, Math.abs(5 * w) * k + 0.5, 4 * k, 0, 0, TAU); c.fill(); c.stroke();
      } else {
        c.fillRect(0, -1, 8, 2); c.strokeRect(0, -1, 8, 2);
        const w = Math.cos(this.keyAngle);
        c.beginPath(); c.ellipse(10, -4 * w, 2.5, Math.abs(4 * w) + 0.4, 0, 0, TAU); c.fill(); c.stroke();
        c.beginPath(); c.ellipse(10, 4 * w, 2.5, Math.abs(4 * w) + 0.4, 0, 0, TAU); c.fill(); c.stroke();
      }
      c.restore();
    }

    drawArm(c, sx, sy, ang, P, side) {
      c.save(); c.translate(sx, sy); c.rotate(ang);
      c.fillStyle = P.body; c.strokeStyle = INK; c.lineWidth = 1.2;
      roundRect(c, -3, -1, 6, 17, 3); c.fill(); c.stroke();
      c.fillStyle = shade(P.body, -0.25); c.fillRect(side > 0 ? 0.5 : -3, 2, 2.5, 12);
      c.fillStyle = P.skin; c.beginPath(); c.arc(0, 18, 3.6, 0, TAU); c.fill(); c.stroke();
      // brass joint pin
      c.fillStyle = '#b08d3c'; c.beginPath(); c.arc(0, 1.5, 1.6, 0, TAU); c.fill(); c.lineWidth = 0.7; c.stroke();
      if (this.spec.ref && this.cardInHand && side < 0) { c.save(); c.translate(0, 24); c.rotate(0.15); c.fillStyle = this.cardInHand; c.fillRect(-4.5, -1, 9, 12); c.lineWidth = 1; c.strokeRect(-4.5, -1, 9, 12); c.restore(); }
      c.restore();
    }

    drawTorso(c, P, wide, sp) {
      c.save();
      const path = () => { c.beginPath(); c.moveTo(-11 - wide * 0.4, 0); c.lineTo(-10 - wide, -30); c.quadraticCurveTo(-10 - wide, -37, -4, -37); c.lineTo(4, -37); c.quadraticCurveTo(10 + wide, -37, 10 + wide, -30); c.lineTo(11 + wide * 0.4, 0); c.closePath(); };
      path(); c.fillStyle = P.body; c.fill();
      c.save(); path(); c.clip();
      // painted details by character
      const m = this.wonk.misreg;
      if (sp.custom) this.drawKit(c, P, lookOf(sp.custom), m, !!sp.human);
      else if (sp.human) { c.fillStyle = P.trim; c.fillRect(-14, -24 + m, 28, 4); c.fillRect(-14, -14 + m, 28, 4); }
      else if (sp.look === 'grandad') { c.fillStyle = P.trim; c.fillRect(-1 + m, -36, 2, 36); c.fillStyle = P.accent; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(2.5 + m, -28 + i * 8, 1.2, 0, TAU); c.fill(); }
        c.fillStyle = '#e8e4d8'; c.beginPath(); c.moveTo(-5, -37); c.lineTo(0, -30); c.lineTo(5, -37); c.fill(); }
      else if (sp.look === 'prof') { c.fillStyle = P.trim; c.beginPath(); c.moveTo(-7, -37); c.lineTo(0, -26 + m); c.lineTo(7, -37); c.fill(); c.fillStyle = '#2a2118'; c.fillRect(-12, -9, 24, 2); }
      else if (sp.look === 'kev') { c.fillStyle = P.skin; c.beginPath(); c.moveTo(-6, -37); c.quadraticCurveTo(0, -28, 6, -37); c.fill(); c.fillRect(-14, -37, 5, 12); c.fillRect(9, -37, 5, 12);
        c.fillStyle = P.trim; c.font = '700 9px Alfa Slab One, serif'; c.textAlign = 'center'; c.fillText('7', m, -14); }
      else if (sp.look === 'nadia') { c.fillStyle = P.trim; c.fillRect(-6, -14 + m, 12, 6); c.fillStyle = shade(P.body, -0.2); c.fillRect(-7, -37, 2, 10); c.fillRect(5, -37, 2, 10); }
      else if (sp.look === 'thelma') { c.fillStyle = P.trim; c.fillRect(-14, -12, 28, 12); c.fillStyle = '#f1ead8'; for (let i = -3; i <= 3; i++) { c.beginPath(); c.arc(i * 2.2, -34 + Math.abs(i) * -0.4 + 2, 1.3, 0, TAU); c.fill(); } }
      else if (sp.look === 'mo') { // cab jacket: zip, collar, a pen in the top pocket
        c.fillStyle = P.trim; c.fillRect(-0.6 + m, -36, 1.2, 36); c.beginPath(); c.moveTo(-8, -37); c.lineTo(-2, -31); c.lineTo(-1, -37); c.fill(); c.beginPath(); c.moveTo(8, -37); c.lineTo(2, -31); c.lineTo(1, -37); c.fill();
        c.fillStyle = shade(P.body, -0.25); c.fillRect(3, -26, 6, 5); c.fillStyle = '#e8dcc0'; c.fillRect(6, -29, 1.2, 4); }
      else if (sp.look === 'pam') { // club blazer, crest and pearls
        c.fillStyle = P.trim; c.beginPath(); c.moveTo(-6, -37); c.lineTo(0, -27); c.lineTo(6, -37); c.fill();
        c.fillStyle = '#efe3c6'; c.fillRect(-9 + m, -26, 5, 6); c.fillStyle = '#a8342b'; c.fillRect(-8 + m, -25, 3, 1.4); c.fillRect(-7.2 + m, -25, 1.4, 4);
        c.fillStyle = '#fbf6ea'; for (let i = -3; i <= 3; i++) { c.beginPath(); c.arc(i * 1.9, -35 + Math.abs(i) * -0.6 + 3.2, 1.1, 0, TAU); c.fill(); } }
      else if (sp.look === 'baz') { // tracksuit stripes and a whistle on a cord
        c.fillStyle = P.trim; c.fillRect(-12, -36, 2.4, 36); c.fillRect(9.6, -36, 2.4, 36);
        c.strokeStyle = P.trim; c.lineWidth = 0.9; c.beginPath(); c.moveTo(-5, -37); c.quadraticCurveTo(0, -22, 5, -37); c.stroke();
        c.fillStyle = '#c9c2b0'; c.fillRect(-2 + m, -25, 4, 2.4); c.strokeStyle = INK; c.lineWidth = 0.6; c.strokeRect(-2 + m, -25, 4, 2.4); }
      else if (sp.look === 'yuki') { // cream jumper, long scarf
        c.fillStyle = P.trim; c.fillRect(-10, -37, 20, 5); c.fillRect(2 + m, -33, 5, 22); c.fillStyle = P.accent; c.fillRect(2 + m, -16, 5, 1.5); c.fillRect(2 + m, -13, 5, 1.5);
        c.fillStyle = 'rgba(42,33,24,.12)'; for (let i = -9; i < 10; i += 3) c.fillRect(i, -30, 1, 28); }
      else if (sp.look === 'gordon') { // cardigan over a tie, ring binder pen
        c.fillStyle = '#e8dcc0'; c.beginPath(); c.moveTo(-5, -37); c.lineTo(0, -12); c.lineTo(5, -37); c.fill();
        c.fillStyle = P.accent; c.beginPath(); c.moveTo(-1.3, -35); c.lineTo(1.3, -35); c.lineTo(2, -20); c.lineTo(0, -17); c.lineTo(-2, -20); c.fill();
        c.fillStyle = '#efe3c6'; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(-6.5, -26 + i * 7, 1, 0, TAU); c.fill(); } }
      else if (sp.look === 'punter') { // supporter's scarf in the seat's colour
        c.fillStyle = P.trim; c.fillRect(-10, -37, 20, 5); c.fillRect(-7 + m, -33, 5, 18); c.fillStyle = '#efe3c6'; c.fillRect(-7 + m, -29, 5, 2); c.fillRect(-7 + m, -23, 5, 2); }
      else if (sp.ref) { c.fillStyle = '#efe3c6'; c.beginPath(); c.moveTo(-6, -37); c.lineTo(0, -32); c.lineTo(6, -37); c.fill(); c.fillStyle = '#e8c23a'; c.fillRect(6 + m, -30, 3, 4); }
      // paint shading: darker right flank, a highlight stroke on the left
      c.fillStyle = 'rgba(20,10,0,.2)'; c.fillRect(4 + wide, -40, 12, 40);
      c.fillStyle = 'rgba(255,245,220,.16)'; c.fillRect(-9 - wide, -33, 2.5, 28);
      // chipped paint: bare wood showing through
      c.fillStyle = WOOD;
      for (const ch of this.chips) { c.save(); c.translate(ch.x, ch.y); c.rotate(ch.a); c.beginPath(); c.moveTo(-ch.s, 0); c.lineTo(-ch.s * 0.2, -ch.s * 0.8); c.lineTo(ch.s, -ch.s * 0.2); c.lineTo(ch.s * 0.3, ch.s * 0.7); c.closePath(); c.fill(); c.restore(); }
      c.restore();
      path(); c.strokeStyle = INK; c.lineWidth = 1.4; c.stroke();
      // neck peg
      c.fillStyle = WOOD_DK; c.fillRect(-3, -40, 6, 4); c.strokeRect(-3, -40, 6, 4);
      c.restore();
    }

    drawKit(c, P, L, m, back) {
      c.fillStyle = L.trim;
      if (L.kit === 0) { c.fillRect(-14, -26 + m, 28, 4.5); c.fillRect(-14, -15 + m, 28, 4.5); }
      else if (L.kit === 1) { for (const x of [-8.5, -2, 4.5]) c.fillRect(x + m, -37, 3.6, 37); }
      else if (L.kit === 2) { c.beginPath(); c.moveTo(back ? 12 : -12, -37); c.lineTo(back ? 5 : -5, -37); c.lineTo(back ? -12 : 12, -6); c.lineTo(back ? -12 : 12, 0); c.lineTo(back ? -6 : 6, 0); c.closePath(); c.fill(); }
      else {
        c.fillRect(-6, -37, 12, 3);    // collar
        c.font = (back ? '700 15px' : '700 9px') + ' "Alfa Slab One", serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(back ? '10' : '10', m + (back ? 0 : 4), back ? -19 : -26);
      }
    }

    /* hair and hat for a person's own look. front: seen from the front (other seats); otherwise from behind. */
    drawLookHead(c, L, R, cy, front, layer) {
      c.strokeStyle = INK; c.lineWidth = 1.2;
      const hatOn = L.hat > 0, covers = L.hat === 1 || L.hat === 2 || L.hat === 4;
      if (layer === 'behind') {
        c.fillStyle = L.hairCol;
        if (L.hair === 'l') { c.beginPath(); c.moveTo(-R - 2, cy); c.lineTo(-R - 1, cy + 12); c.quadraticCurveTo(0, cy + 15, R + 1, cy + 12); c.lineTo(R + 2, cy); c.arc(0, cy, R + 2, 0, Math.PI, true); c.fill(); c.stroke(); }
        if (L.hair === 'b' && !covers) { c.beginPath(); c.arc(0, cy - R - 3, 4.5, 0, TAU); c.fill(); c.stroke(); }
        return;
      }
      // hair on top
      c.fillStyle = L.hairCol;
      if (!covers) {
        if (L.hair === 's' || L.hair === 'l' || L.hair === 'b') { c.beginPath(); c.arc(0, cy - 1.5, R, Math.PI * 1.02, Math.PI * 1.98); c.quadraticCurveTo(0, cy - (front ? 6 : 1), -R, cy - 1.5); c.fill(); c.stroke(); }
        else if (L.hair === 'm') { c.beginPath(); c.moveTo(-2.4, cy - R + 2); c.lineTo(-2, cy - R - 6); c.lineTo(0, cy - R - 7); c.lineTo(2, cy - R - 6); c.lineTo(2.4, cy - R + 2); c.closePath(); c.fill(); c.stroke(); }
        else if (L.hair === 'c') { for (let i = -2; i <= 2; i++) { c.beginPath(); c.arc(i * 4.3, cy - R + 1.5 + Math.abs(i) * 1.5, 3.8, 0, TAU); c.fill(); c.stroke(); } }
        else if (L.hair === 'x') { c.fillStyle = 'rgba(255,250,235,.4)'; c.beginPath(); c.ellipse(-3, cy - R + 3, 3, 1.6, -0.3, 0, TAU); c.fill(); }
      } else if (L.hair !== 'x') { c.fillRect(-R, cy - 2, 2.5, 5); c.fillRect(R - 2.5, cy - 2, 2.5, 5); }
      if (!hatOn) return;
      c.fillStyle = L.hat === 3 ? L.trim : L.body;
      if (L.hat === 1) {            // flat cap, peak forward
        c.beginPath(); c.moveTo(-R - 1, cy - 2); c.quadraticCurveTo(-1, cy - R - 6, R + 1, cy - 2); c.closePath(); c.fill(); c.stroke();
        if (front) { c.beginPath(); c.moveTo(-R + 1, cy - 2); c.quadraticCurveTo(0, cy + 2, R + 3, cy - 1); c.lineTo(R - 1, cy - 3); c.closePath(); c.fill(); c.stroke(); }
        c.fillStyle = 'rgba(0,0,0,.16)'; for (let i = -6; i < 8; i += 3) c.fillRect(i, cy - 8, 1, 4);
      } else if (L.hat === 2) {     // bobble hat
        c.beginPath(); c.arc(0, cy - 2, R + 0.5, Math.PI, 0); c.lineTo(-R - 0.5, cy - 2); c.fill(); c.stroke();
        c.fillStyle = L.trim; c.fillRect(-R, cy - 4.5, R * 2, 2.6); c.beginPath(); c.arc(0, cy - R - 3.5, 3.8, 0, TAU); c.fill(); c.stroke();
      } else if (L.hat === 3) {     // headband
        c.fillRect(-R, cy - 5, R * 2, 3.2); c.strokeRect(-R, cy - 5, R * 2, 3.2);
        if (!front) { c.beginPath(); c.moveTo(0, cy - 3.5); c.lineTo(-3, cy + 5); c.lineTo(1, cy + 4); c.closePath(); c.fill(); c.stroke(); }
      } else if (L.hat === 4) {     // bucket hat
        c.beginPath(); c.moveTo(-R + 1, cy - 2); c.lineTo(-R + 3, cy - R - 3); c.lineTo(R - 3, cy - R - 3); c.lineTo(R - 1, cy - 2); c.closePath(); c.fill(); c.stroke();
        c.beginPath(); c.ellipse(0, cy - 1.5, R + 4, 3, 0, 0, TAU); c.fill(); c.stroke();
        c.fillStyle = L.trim; c.fillRect(-R + 2, cy - 5, R * 2 - 4, 1.8);
      }
    }

    drawHead(c, P, sp, tension) {
      const R = sp.ref ? 10 : 11;
      const cy = -R + 1;
      const CL = sp.custom ? lookOf(sp.custom) : null;
      // back-of-head hair for the player figure
      if (sp.human && CL) {
        this.drawLookHead(c, CL, R, cy, false, 'behind');
        c.fillStyle = P.skin; c.beginPath(); c.arc(0, cy, R, 0, TAU); c.fill();
        // from behind most of the head is hair
        if (CL.hair !== 'x' && CL.hair !== 'm') { c.fillStyle = CL.hairCol; c.beginPath(); c.arc(0, cy - 1, R, Math.PI * 0.95, Math.PI * 2.05); c.lineTo(R, cy + 3); c.quadraticCurveTo(0, cy + (CL.hair === 'l' ? 9 : 6), -R, cy + 3); c.fill(); }
        if (CL.hair === 'c') { c.fillStyle = CL.hairCol; for (let i = -2; i <= 2; i++) { c.beginPath(); c.arc(i * 4.3, cy - R + 2 + Math.abs(i) * 1.5, 3.8, 0, TAU); c.fill(); } }
        c.strokeStyle = INK; c.lineWidth = 1.3; c.beginPath(); c.arc(0, cy, R, 0, TAU); c.stroke();
        c.fillStyle = P.skin; for (const sx of [-1, 1]) { c.beginPath(); c.ellipse(sx * R, cy + 1, 2, 3.2, 0, 0, TAU); c.fill(); c.stroke(); }
        if (CL.hair === 'm' || CL.hair === 'b' || CL.hat) this.drawLookHead(c, CL, R, cy, false, 'top');
        return;
      }
      if (sp.human) {
        c.fillStyle = P.skin; c.beginPath(); c.arc(0, cy, R, 0, TAU); c.fill();
        c.fillStyle = P.hair; c.beginPath(); c.arc(0, cy - 1, R, Math.PI * 0.95, Math.PI * 2.05); c.lineTo(R, cy + 3); c.quadraticCurveTo(0, cy + 6, -R, cy + 3); c.fill();
        c.strokeStyle = INK; c.lineWidth = 1.3; c.beginPath(); c.arc(0, cy, R, 0, TAU); c.stroke();
        // ears
        c.fillStyle = P.skin; for (const sx of [-1, 1]) { c.beginPath(); c.ellipse(sx * R, cy + 1, 2, 3.2, 0, 0, TAU); c.fill(); c.stroke(); }
        return;
      }
      // hair behind
      if (CL) this.drawLookHead(c, CL, R, cy, true, 'behind');
      c.fillStyle = P.hair;
      if (sp.look === 'thelma') { c.beginPath(); c.ellipse(0, cy - 9, 10, 13, 0, 0, TAU); c.fill(); c.strokeStyle = INK; c.lineWidth = 1.2; c.stroke(); }
      if (sp.look === 'nadia') { c.beginPath(); c.ellipse(-R + 1, cy + 4, 4, 9, 0.5, 0, TAU); c.fill(); c.strokeStyle = INK; c.lineWidth = 1; c.stroke(); }
      if (sp.look === 'baz') { c.beginPath(); c.ellipse(0, cy + 6, R + 1, 9, 0, 0, Math.PI); c.fill(); c.strokeStyle = INK; c.lineWidth = 1; c.stroke(); }   // the mullet
      if (sp.look === 'yuki') { c.beginPath(); c.moveTo(-R - 2, cy); c.lineTo(-R - 2, cy + 9); c.lineTo(R + 2, cy + 9); c.lineTo(R + 2, cy); c.arc(0, cy, R + 2, 0, Math.PI, true); c.fill(); c.strokeStyle = INK; c.lineWidth = 1; c.stroke(); }
      // face
      c.fillStyle = P.skin; c.beginPath(); c.ellipse(0, cy, R, R * 1.02, 0, 0, TAU); c.fill();
      c.fillStyle = 'rgba(20,10,0,.14)'; c.beginPath(); c.ellipse(R * 0.45, cy + 1, R * 0.55, R * 0.95, 0, -Math.PI / 2, Math.PI / 2); c.fill();
      c.strokeStyle = INK; c.lineWidth = 1.3; c.beginPath(); c.ellipse(0, cy, R, R * 1.02, 0, 0, TAU); c.stroke();
      // hair / hats on top
      c.fillStyle = P.hair; c.strokeStyle = INK; c.lineWidth = 1.2;
      if (CL) this.drawLookHead(c, CL, R, cy, true, 'top');
      else if (sp.look === 'grandad') { c.fillStyle = '#7d6a4a'; c.beginPath(); c.moveTo(-R - 1, cy - 3); c.quadraticCurveTo(-2, cy - R - 7, R, cy - 5); c.lineTo(R + 5, cy - 2); c.quadraticCurveTo(2, cy - 4, -R - 1, cy - 3); c.fill(); c.stroke();
        c.fillStyle = 'rgba(0,0,0,.18)'; for (let i = -6; i < 8; i += 3) c.fillRect(i, cy - 9, 1, 4); }
      else if (sp.look === 'prof') { c.beginPath(); c.arc(0, cy - 2, R, Math.PI, 0); c.lineTo(R, cy - 1); c.quadraticCurveTo(0, cy - 6, -R, cy - 1); c.fill(); c.stroke(); c.beginPath(); c.arc(3, cy - R - 3, 4.5, 0, TAU); c.fill(); c.stroke(); }
      else if (sp.look === 'kev') { c.beginPath(); c.arc(0, cy - 3, R - 1, Math.PI * 1.05, Math.PI * 1.95); c.fill(); c.fillStyle = P.accent; c.fillRect(-R, cy - 6, R * 2, 3); c.strokeRect(-R, cy - 6, R * 2, 3); }
      else if (sp.look === 'nadia') { c.beginPath(); c.arc(0, cy - 1, R, Math.PI, 0); c.quadraticCurveTo(2, cy - 4, -R, cy); c.fill(); c.stroke();
        c.strokeStyle = '#2a2118'; c.lineWidth = 2.4; c.beginPath(); c.arc(0, cy, R + 1.5, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); c.fillStyle = '#2a2118'; c.fillRect(-R - 3, cy - 2, 4, 7); c.fillRect(R - 1, cy - 2, 4, 7); }
      else if (sp.look === 'thelma') { c.beginPath(); c.arc(0, cy - 2, R, Math.PI * 0.95, Math.PI * 2.05); c.quadraticCurveTo(0, cy - 4, -R, cy); c.fill(); c.stroke(); }
      else if (sp.look === 'mo') { c.beginPath(); c.arc(0, cy - 2, R, Math.PI * 1.02, Math.PI * 1.98); c.quadraticCurveTo(0, cy - 7, -R, cy - 2); c.fill(); c.stroke(); c.fillRect(-R, cy - 3, 2.5, 6); c.fillRect(R - 2.5, cy - 3, 2.5, 6); }
      else if (sp.look === 'pam') { for (let i = -2; i <= 2; i++) { c.beginPath(); c.arc(i * 4.4, cy - R + 1 + Math.abs(i) * 1.6, 4.2, 0, TAU); c.fill(); c.stroke(); } }
      else if (sp.look === 'baz') { c.beginPath(); c.arc(0, cy - 2, R, Math.PI * 1.05, Math.PI * 1.95); c.fill(); c.fillStyle = P.trim; c.fillRect(-R, cy - 5, R * 2, 3); c.strokeRect(-R, cy - 5, R * 2, 3); }
      else if (sp.look === 'yuki') { c.beginPath(); c.moveTo(-R - 1, cy - 1); c.arc(0, cy - 1, R + 1, Math.PI, 0); c.lineTo(R + 1, cy - 3); c.lineTo(-R - 1, cy - 3); c.fill(); c.fillRect(-R + 1, cy - 4, R * 2 - 2, 3); }
      else if (sp.look === 'gordon') { c.fillStyle = P.hair; c.fillRect(-R - 0.5, cy - 3, 3.5, 7); c.fillRect(R - 3, cy - 3, 3.5, 7); c.strokeRect(-R - 0.5, cy - 3, 3.5, 7); c.strokeRect(R - 3, cy - 3, 3.5, 7);
        c.fillStyle = 'rgba(255,250,235,.35)'; c.beginPath(); c.ellipse(-3, cy - R + 3, 3, 1.6, -0.3, 0, TAU); c.fill(); }
      else if (sp.look === 'punter') { c.fillStyle = P.trim; c.beginPath(); c.arc(0, cy - 2, R + 0.5, Math.PI, 0); c.lineTo(-R - 0.5, cy - 2); c.fill(); c.stroke(); c.fillStyle = '#efe3c6'; c.fillRect(-R, cy - 4, R * 2, 2.5);
        c.fillStyle = P.trim; c.beginPath(); c.arc(0, cy - R - 3.5, 3.6, 0, TAU); c.fill(); c.stroke(); }
      else if (sp.ref) { c.fillStyle = '#3a2c20'; c.fillRect(-R, cy - 2, 3, 6); c.fillRect(R - 3, cy - 2, 3, 6); }

      // face features with the factory wonk
      const w = this.wonk, panic = tension > 0.55 && this.holding;
      const ey = cy + 1;
      const eyeR = panic ? 2.2 : 1.5;
      if (this.blink > 0) { c.strokeStyle = INK; c.lineWidth = 1.2; lineXY(c, -6, ey, -2, ey); lineXY(c, 2, ey + w.eyeDy, 6, ey + w.eyeDy); }
      else {
        if (panic || this.mood === 'think') { c.fillStyle = '#f6f0e0'; c.beginPath(); c.arc(-4, ey, eyeR + 1, 0, TAU); c.arc(4, ey + w.eyeDy, eyeR + 1, 0, TAU); c.fill(); }
        c.fillStyle = INK; const look = this.mood === 'think' ? -1 : this.look * 1.2;
        c.beginPath(); c.arc(-4 + look, ey - (this.mood === 'think' ? 1 : 0), panic ? 1.2 : eyeR, 0, TAU); c.arc(4 + look, ey + w.eyeDy - (this.mood === 'think' ? 1 : 0), panic ? 1.2 : eyeR, 0, TAU); c.fill();
      }
      if (sp.look === 'prof') { c.strokeStyle = INK; c.lineWidth = 1.1; c.beginPath(); c.arc(-4, ey, 3.4, 0, TAU); c.moveTo(7.4, ey + w.eyeDy); c.arc(4, ey + w.eyeDy, 3.4, 0, TAU); c.stroke(); lineXY(c, -0.6, ey, 0.6, ey); }
      // brows
      c.strokeStyle = sp.look === 'grandad' ? '#efe9db' : INK; c.lineWidth = sp.look === 'grandad' ? 2.2 : 1.1;
      const bro = this.mood === 'sad' ? 1 : this.mood === 'happy' ? -1 : panic ? -1.5 : 0;
      lineXY(c, -6.5, ey - 4 - bro * 0.5, -2, ey - 4.5 + bro); lineXY(c, 2, ey - 4.5 + bro + w.eyeDy, 6.5, ey - 4 - bro * 0.5 + w.eyeDy);
      // nose
      c.fillStyle = shade(P.skin, -0.18); c.beginPath(); c.ellipse(w.noseDx, ey + 3.5, sp.look === 'prof' ? 1.4 : 1.9, sp.look === 'prof' ? 2.6 : 1.8, sp.look === 'prof' ? 0.3 : 0, 0, TAU); c.fill();
      // mouth
      c.save(); c.translate(w.noseDx * 0.5, ey + 7); c.rotate(w.mouthTilt);
      c.strokeStyle = sp.look === 'thelma' ? '#a8342b' : INK; c.lineWidth = sp.look === 'thelma' ? 1.8 : 1.2; c.fillStyle = '#5a2620';
      if (panic || this.mood === 'shout') { c.beginPath(); c.ellipse(0, 0.5, 1.8, 2.4, 0, 0, TAU); c.fill(); c.stroke(); }
      else if (this.mood === 'happy') { c.beginPath(); c.arc(0, -1.5, 3.5, 0.2, Math.PI - 0.2); c.stroke(); }
      else if (this.mood === 'sad') { c.beginPath(); c.arc(0, 2.5, 3, Math.PI + 0.4, -0.4); c.stroke(); }
      else if (this.mood === 'think') { lineXY(c, -2, 0.5, 2.5, -0.5); }
      else { lineXY(c, -2.6, 0, 2.6, 0); }
      c.restore();
      if (sp.look === 'grandad') { c.fillStyle = '#efe9db'; c.beginPath(); c.moveTo(-5, ey + 5.5); c.quadraticCurveTo(0, ey + 3.5, 5, ey + 5.5); c.quadraticCurveTo(0, ey + 8, -5, ey + 5.5); c.fill(); }
      if (sp.ref) { c.fillStyle = '#3a2c20'; c.beginPath(); c.moveTo(-4.5, ey + 5.5); c.quadraticCurveTo(0, ey + 4, 4.5, ey + 5.5); c.lineTo(0, ey + 6.5); c.fill(); }
      if (sp.look === 'mo') { c.fillStyle = P.hair; c.beginPath(); c.moveTo(-5.5, ey + 6.2); c.quadraticCurveTo(0, ey + 3.4, 5.5, ey + 6.2); c.quadraticCurveTo(0, ey + 5.4, -5.5, ey + 6.2); c.fill(); c.lineWidth = 1.6; c.strokeStyle = P.hair; c.stroke(); }
      if (sp.look === 'gordon') { c.strokeStyle = INK; c.lineWidth = 1; c.beginPath(); c.moveTo(-7, ey + 1.5); c.lineTo(-1, ey + 1.5); c.arc(-4, ey + 1.5, 3, 0, Math.PI); c.moveTo(1, ey + 1.5 + w.eyeDy); c.lineTo(7, ey + 1.5 + w.eyeDy); c.arc(4, ey + 1.5 + w.eyeDy, 3, 0, Math.PI); c.stroke(); }
      if (sp.look === 'kev') { c.fillStyle = 'rgba(40,25,15,.35)'; for (let i = 0; i < 8; i++) c.fillRect(-5 + i * 1.4, ey + 8 + (i % 2), 0.8, 0.8); }
      if (sp.look === 'thelma') { c.fillStyle = 'rgba(200,80,70,.35)'; c.beginPath(); c.arc(-6, ey + 4, 2, 0, TAU); c.arc(6, ey + 4 + w.eyeDy, 2, 0, TAU); c.fill(); }
    }
  }

  function lineXY(c, x1, y1, x2, y2) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
  function roundRect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const f = amt < 0 ? 0 : 255, p = Math.abs(amt);
    r = Math.round((f - r) * p + r); g = Math.round((f - g) * p + g); b = Math.round((f - b) * p + b);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }

  root.AT.figures = { Figure, Spring, shade, roundRect, setReduced, lineXY, LOOK, lookOf, lookPaint, randomLook };
})(window);
