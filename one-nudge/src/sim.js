/* ==========================================================================
   ONE NUDGE — data + deterministic simulation
   Nothing in this file touches the DOM, time or Math.random, so the same
   nudge always produces the same result on the same device.
   ========================================================================== */
'use strict';

const { Engine, Bodies, Body, Composite, Constraint, Events, Sleeping, Common } = Matter;

const W = 1000;              // world width (scene units)
const FLOOR_Y = 600;         // top of the floor
const STEP_MS = 1000 / 60;   // fixed physics timestep
const MAX_STEPS = 720;       // 12 seconds
const GRAV = 0.001;          // matter gravity scale
const CAT = { floor: 0x1, roof: 0x2, pole: 0x4, thing: 0x8 };

/* Tuning knobs for the nudge and scripted behaviours */
const TUNE = {
  nudgeMaxSpeed: 10,   // speed = power * max * min(1, refMass/mass)^0.75
  nudgeRefMass: 2,     // so light things fly and heavy things barely budge
  poleMomentum: 35,    // momentum needed to knock the king pole loose
  dogSpeed: 6.5,
  dogRunSteps: 210,
  startleRadius: 330,
  corkSpeed: 15,
  corkTipAngle: 1.45,  // radians of tilt before the cork goes
  balloonLift: 2.4,    // x gravity
  chainStep: 0.2,      // multiplier gained per chain link
  chainCap: 4,
};

/* --------------------------------------------------------------------------
   OBJECT TYPES — physical + scoring properties. Scenes just place these.
   breakAt / hitAt are "severity" thresholds (relative impact speed weighted
   by the other body's mass).
   -------------------------------------------------------------------------- */
const TYPES = {
  pole:       { label: 'Tent pole', shape: 'rect', w: 14, density: 0.0012, friction: 0.5, value: 0, kind: 'pole', select: false, z: 0 },
  table:      { label: 'Table', shape: 'table', density: 0.0025, friction: 0.7, value: 150, breakAt: 9, fx: 'smash', z: 1 },
  chair:      { label: 'Gold chair', shape: 'chair', w: 52, h: 96, density: 0.0025, friction: 0.7, value: 45, breakAt: 8, fx: 'smash', nudgeAt: { x: 0, y: -30 }, z: 1 },
  bottle:     { label: 'Vintage fizz', shape: 'rect', w: 18, h: 58, chamfer: 5, density: 0.0012, friction: 0.55, value: 120, breakAt: 9, fx: 'shatter', kind: 'bottle', nudgeAt: { x: 0, y: -20 }, z: 3 },
  candle:     { label: 'Candlestick', shape: 'rect', w: 12, h: 46, density: 0.0015, friction: 0.6, value: 15, breakAt: 7, fx: 'snuff', kind: 'candle', nudgeAt: { x: 0, y: -15 }, z: 3 },
  balloon:    { label: 'Balloon', shape: 'circle', r: 22, density: 0.0002, friction: 0.1, frictionAir: 0.04, restitution: 0.5, value: 3, kind: 'balloon', z: 5 },
  uncle:      { label: 'Uncle Clive', shape: 'rect', w: 46, h: 66, chamfer: 6, density: 0.0022, friction: 0.8, value: 85, hitAt: 1.6, charge: 'Dry cleaning', kind: 'uncle', z: 4 },
  dog:        { label: 'Biscuit the dog', shape: 'rect', w: 78, h: 34, chamfer: 14, density: 0.003, friction: 0.3, value: 45, hitAt: 3, charge: 'Dog groomer', kind: 'dog', z: 4 },
  waiter:     { label: 'Gerald the waiter', shape: 'rect', w: 42, h: 150, chamfer: 16, density: 0.002, friction: 0.5, value: 60, hitAt: 2.4, charge: 'Dry cleaning', kind: 'waiter', z: 4 },
  tray:       { label: 'Silver tray', shape: 'rect', w: 60, h: 6, density: 0.002, friction: 0.8, value: 25, breakAt: 10, fx: 'dent', kind: 'tray', z: 3 },
  flute:      { label: 'Champagne flute', shape: 'rect', w: 12, h: 30, chamfer: 3, density: 0.001, friction: 0.6, value: 15, breakAt: 3, fx: 'shatter', nudgeAt: { x: 0, y: -8 }, z: 3 },
  speaker:    { label: 'Speaker', shape: 'rect', w: 64, h: 66, chamfer: 4, density: 0.004, friction: 0.6, value: 600, breakAt: 6, fx: 'smash', kind: 'speaker', nudgeAt: { x: 0, y: -20 }, z: 2 },
  cake:       { label: 'Wedding cake', shape: 'rect', w: 76, h: 92, chamfer: 6, density: 0.0015, friction: 0.8, value: 400, breakAt: 4, fx: 'splat', nudgeAt: { x: 0, y: -25 }, z: 3 },
  coupe:      { label: 'Crystal coupe', shape: 'rect', w: 26, h: 22, chamfer: 3, density: 0.001, friction: 0.5, value: 20, breakAt: 3.2, fx: 'shatter', z: 3 },
  chandelier: { label: 'Chandelier', shape: 'rect', w: 96, h: 46, chamfer: 10, density: 0.003, friction: 0.4, value: 2500, breakAt: 4, selfFragile: true, fx: 'smash', kind: 'chandelier', z: 6 },
  plinth:     { label: 'Marble plinth', shape: 'rect', w: 50, h: 84, density: 0.003, friction: 0.7, value: 80, breakAt: 9, fx: 'smash', z: 1 },
  swan:       { label: 'Ice swan', shape: 'rect', w: 58, h: 56, chamfer: 10, density: 0.0015, friction: 0.2, value: 1200, breakAt: 3.5, fx: 'shatter', nudgeAt: { x: 0, y: -10 }, z: 3 },
  gift:       { label: 'Wedding gift', shape: 'rect', density: 0.001, friction: 0.7, value: 75, breakAt: 5, fx: 'crush', z: 2 },
  cork:       { label: 'Cork', shape: 'circle', r: 5, density: 0.003, friction: 0.3, frictionAir: 0.004, restitution: 0.35, value: 0, kind: 'cork', select: false, z: 7 },
};

/* --------------------------------------------------------------------------
   SCENES — pure data. x = centre, b = bottom edge (or y = centre).
   -------------------------------------------------------------------------- */
function coupeTower(x, b, rows, prefix) {
  const out = []; const cw = 26, ch = 22;
  for (let r = 0; r < rows; r++) {
    const n = rows - r;
    for (let i = 0; i < n; i++) {
      out.push({ id: `${prefix}${r}_${i}`, type: 'coupe', x: x + (i - (n - 1) / 2) * cw, b: b - r * ch, group: prefix });
    }
  }
  return out;
}

const SCENES = {
  wedding: {
    number: 1,
    name: 'The Wedding Reception',
    roof: { eaveY: 205, apexY: 45, apexX: 500 },
    marquee: { value: 10000, label: 'The marquee' },
    objects: [
      { id: 'poleL', type: 'pole', x: 28, b: 600, h: 395 },
      { id: 'poleC', type: 'pole', x: 500, b: 600, h: 555, releasable: true },
      { id: 'poleR', type: 'pole', x: 972, b: 600, h: 395 },

      { id: 'drinksTable', type: 'table', x: 110, b: 600, w: 120, h: 72, label: 'Drinks table' },
      { id: 'candle1', type: 'candle', x: 76, b: 528 },
      { id: 'bottle', type: 'bottle', x: 140, b: 528 },
      { id: 'chair', type: 'chair', x: 222, b: 600 },
      { id: 'uncle', type: 'uncle', x: 228, b: 550 },
      { id: 'balloon1', type: 'balloon', x: 214, y: 334, color: '#ff5d8f', group: 'balloons' },
      { id: 'balloon2', type: 'balloon', x: 250, y: 298, color: '#ffd23f', group: 'balloons' },
      { id: 'balloon3', type: 'balloon', x: 322, y: 352, color: '#33c3c9', group: 'balloons' },
      { id: 'dog', type: 'dog', x: 300, b: 600 },
      { id: 'waiter', type: 'waiter', x: 374, b: 600 },
      { id: 'tray', type: 'tray', x: 320, y: 495 },
      { id: 'flute1', type: 'flute', x: 300, b: 492, group: 'flutes' },
      { id: 'flute2', type: 'flute', x: 320, b: 492, group: 'flutes' },
      { id: 'flute3', type: 'flute', x: 340, b: 492, group: 'flutes' },
      { id: 'spk1', type: 'speaker', x: 452, b: 600, group: 'speakers' },
      { id: 'spk2', type: 'speaker', x: 452, b: 534, group: 'speakers' },
      { id: 'spk3', type: 'speaker', x: 452, b: 468, group: 'speakers' },

      { id: 'cakeTable', type: 'table', x: 590, b: 600, w: 110, h: 72, label: 'Cake table' },
      { id: 'candle2', type: 'candle', x: 546, b: 528 },
      { id: 'cake', type: 'cake', x: 600, b: 528 },
      { id: 'towerTable', type: 'table', x: 750, b: 600, w: 150, h: 72, label: 'Fizz table' },
      ...coupeTower(750, 528, 4, 'tower'),
      { id: 'candle3', type: 'candle', x: 815, b: 528 },
      { id: 'chandelier', type: 'chandelier', x: 750, y: 300 },
      { id: 'plinth', type: 'plinth', x: 880, b: 600 },
      { id: 'swan', type: 'swan', x: 880, b: 516 },
      { id: 'gift1', type: 'gift', x: 938, b: 600, w: 36, h: 30, color: '#7b4fd6', group: 'gifts' },
      { id: 'gift2', type: 'gift', x: 936, b: 570, w: 28, h: 24, color: '#33c3c9', group: 'gifts' },
      { id: 'gift3', type: 'gift', x: 940, b: 546, w: 20, h: 18, color: '#ff5d8f', group: 'gifts' },
    ],
    links: [
      { kind: 'string', obj: 'balloon1', to: 'chair', at: { x: 200, y: 506 } },
      { kind: 'string', obj: 'balloon2', to: 'chair', at: { x: 200, y: 506 } },
      { kind: 'string', obj: 'balloon3', to: 'chair', at: { x: 200, y: 506 } },
      { kind: 'rope', obj: 'chandelier', anchorX: 750, objPoint: { x: 0, y: -23 } },
      { kind: 'hold', obj: 'tray', to: 'waiter', pairs: [[{ x: 349, y: 495 }, { x: 349, y: 495 }], [{ x: 362, y: 470 }, { x: 291, y: 495 }]] },
    ],
    secrets: [
      { id: 'corkBlimey', name: 'Cork Blimey!', desc: 'A flying cork popped a balloon.', bonus: 1500 },
      { id: 'walkies', name: 'Walkies!', desc: 'A balloon bang sent Biscuit charging into Gerald.', bonus: 2500 },
      { id: 'houseDown', name: 'Bring the House Down', desc: 'The speaker stack took out the king pole.', bonus: 5000 },
    ],
    // Medal thresholds (set from the automated sweep — see README)
    medals: { bronze: 500, silver: 3000, gold: 40000 },
  },
};

function roofY(roof, x) {
  return x <= roof.apexX
    ? roof.eaveY - (x / roof.apexX) * (roof.eaveY - roof.apexY)
    : roof.apexY + ((x - roof.apexX) / (W - roof.apexX)) * (roof.eaveY - roof.apexY);
}

function chainMult(chain) {
  return Math.min(TUNE.chainCap, 1 + TUNE.chainStep * Math.max(0, chain - 1));
}

function rot(p, a) {
  const c = Math.cos(a), s = Math.sin(a);
  return { x: p.x * c - p.y * s, y: p.x * s + p.y * c };
}

/* --------------------------------------------------------------------------
   SIM
   -------------------------------------------------------------------------- */
class Sim {
  constructor(scene) {
    this.scene = scene;
    this.build();
  }

  build() {
    const sc = this.scene;
    Common._nextId = 0; Common._seed = 0;            // identical ids every build
    const engine = Engine.create({ enableSleeping: true, positionIterations: 10, velocityIterations: 8, constraintIterations: 4 });
    engine.gravity.y = 1; engine.gravity.scale = GRAV;
    this.engine = engine; this.world = engine.world;
    this.objs = []; this.byId = {}; this.map = new Map();
    this.links = []; this.events = []; this.pendingRemove = [];
    this.stepN = 0; this.started = false; this.done = false; this.quiet = 0;
    this.damage = 0; this.bonus = 0; this.chain = 0; this.found = [];
    this.collapse = null; this.items = [];

    const st = { isStatic: true, friction: 0.9, collisionFilter: { category: CAT.floor, mask: 0xffff } };
    this.floor = Bodies.rectangle(W / 2, FLOOR_Y + 60, W + 600, 120, { ...st, label: 'floor' });
    const wallL = Bodies.rectangle(-60, 0, 120, 1600, { ...st, label: 'wall' });
    const wallR = Bodies.rectangle(W + 60, 0, 120, 1600, { ...st, label: 'wall' });
    Composite.add(this.world, [this.floor, wallL, wallR]);

    // roof (two static slabs whose underside follows the roof line)
    const r = sc.roof; this.roofBodies = [];
    const segs = [[{ x: -40, y: roofY(r, 0) + 40 * (r.eaveY - r.apexY) / r.apexX }, { x: r.apexX, y: r.apexY }],
                  [{ x: r.apexX, y: r.apexY }, { x: W + 40, y: roofY(r, W) + 40 * (r.eaveY - r.apexY) / (W - r.apexX) }]];
    for (const [p, q] of segs) {
      const len = Math.hypot(q.x - p.x, q.y - p.y), ang = Math.atan2(q.y - p.y, q.x - p.x);
      const nx = Math.sin(ang), ny = -Math.cos(ang); // upward normal
      const b = Bodies.rectangle((p.x + q.x) / 2 + nx * 8, (p.y + q.y) / 2 + ny * 8, len + 20, 16,
        { isStatic: true, angle: ang, friction: 0.3, label: 'roof', collisionFilter: { category: CAT.roof, mask: 0xffff } });
      this.roofBodies.push(b);
    }
    Composite.add(this.world, this.roofBodies);

    for (const def of sc.objects) this.addObj(def);
    for (const l of sc.links) this.addLink(l);

    // the marquee as a virtual object for chains/damage
    this.marquee = { id: 'marquee', label: sc.marquee.label, group: 'marquee', depth: 0, value: sc.marquee.value, virtual: true };

    // everything starts asleep: nothing can move until it is nudged or hit
    for (const o of this.objs) if (!o.body.isStatic) Sleeping.set(o.body, true);

    Events.on(engine, 'collisionStart', (e) => this.onCollisions(e.pairs));
  }

  addObj(def) {
    const t = TYPES[def.type];
    const w = def.w || t.w || (t.r * 2), h = def.h || t.h || (t.r * 2);
    const x = def.x, cy = def.y != null ? def.y : def.b - h / 2;
    const opts = {
      label: def.id, friction: t.friction ?? 0.5, frictionStatic: 1, restitution: t.restitution ?? 0.05,
      frictionAir: t.frictionAir ?? 0.012, density: t.density ?? 0.001,
      collisionFilter: { category: CAT.thing, mask: 0xffff, group: 0 }, sleepThreshold: 60,
    };
    let body;
    if (t.shape === 'circle') body = Bodies.circle(x, cy, t.r, opts);
    else if (t.shape === 'table') {
      const top = cy - h / 2;
      body = Body.create({ ...opts, parts: [
        Bodies.rectangle(x, top + 5, w, 10),
        Bodies.rectangle(x - w / 2 + 12, top + 10 + (h - 10) / 2, 8, h - 10),
        Bodies.rectangle(x + w / 2 - 12, top + 10 + (h - 10) / 2, 8, h - 10)] });
    } else if (t.shape === 'chair') {
      const b = cy + h / 2, seatTop = b - 50;
      body = Body.create({ ...opts, parts: [
        Bodies.rectangle(x, seatTop + 25, 52, 50),
        Bodies.rectangle(x - 22, seatTop - 23, 8, 46)] });
    } else {
      body = Bodies.rectangle(x, cy, w, h, t.chamfer ? { ...opts, chamfer: { radius: t.chamfer } } : opts);
    }
    const o = {
      id: def.id, type: def.type, t, kind: t.kind || def.type, label: def.label || t.label,
      group: def.group || def.id, value: def.value ?? t.value, w, h, color: def.color,
      x0: x, y0: cy, off: { x: body.position.x - x, y: body.position.y - cy },
      body, depth: 0, cause: null, broken: false, dead: false, hit: false,
      select: t.select !== false, z: t.z || 0, def,
    };
    if (o.kind === 'pole') {
      body.collisionFilter = { category: CAT.pole, mask: 0xffff & ~CAT.floor & ~CAT.roof, group: 0 };
      Body.setStatic(body, true);
      o.releasable = !!def.releasable;
    }
    if (o.kind === 'dog') { o.state = 'sleep'; o.face = 1; Body.setInertia(body, Infinity); }
    if (o.kind === 'waiter') { o.inertia0 = body.inertia; Body.setInertia(body, Infinity); body.collisionFilter.group = -1; o.state = 'stand'; }
    if (o.kind === 'tray') body.collisionFilter.group = -1;
    if (o.kind === 'bottle') { o.corked = true; body.collisionFilter.group = -2; }
    if (o.kind === 'candle') o.lit = true;
    if (o.kind === 'uncle') o.state = 'sleep';
    if (o.kind === 'chandelier') o.roped = true;
    Composite.add(this.world, body);
    this.objs.push(o); this.byId[o.id] = o; this.map.set(body.id, o);
    return o;
  }

  addLink(l) {
    const o = this.byId[l.obj];
    if (l.kind === 'string') {
      const to = this.byId[l.to];
      const pa = { x: l.at.x - to.body.position.x, y: l.at.y - to.body.position.y };
      const len = Math.hypot(o.body.position.x - l.at.x, (o.body.position.y + 22) - l.at.y);
      const c = Constraint.create({ bodyA: to.body, pointA: pa, bodyB: o.body, pointB: { x: 0, y: 22 }, length: len, stiffness: 0.6, damping: 0.05 });
      this.links.push({ kind: 'string', c, a: to, b: o });
    } else if (l.kind === 'rope') {
      const ay = roofY(this.scene.roof, l.anchorX);
      const pb = l.objPoint;
      const len = Math.hypot(o.body.position.x + pb.x - l.anchorX, o.body.position.y + pb.y - ay);
      const c = Constraint.create({ pointA: { x: l.anchorX, y: ay }, bodyB: o.body, pointB: { ...pb }, length: len, stiffness: 0.9, damping: 0.02 });
      this.links.push({ kind: 'rope', c, a: null, b: o });
    } else if (l.kind === 'hold') {
      const to = this.byId[l.to];
      for (const [pw, pt] of l.pairs) {
        const c = Constraint.create({
          bodyA: to.body, pointA: { x: pw.x - to.body.position.x, y: pw.y - to.body.position.y },
          bodyB: o.body, pointB: { x: pt.x - o.body.position.x, y: pt.y - o.body.position.y },
          length: Math.hypot(pw.x - pt.x, pw.y - pt.y), stiffness: 1 });
        this.links.push({ kind: 'hold', c, a: to, b: o });
      }
    }
  }

  removeLinksOf(o, kind) {
    for (const l of this.links) {
      if (l.dead) continue;
      if ((l.a === o || l.b === o) && (!kind || l.kind === kind)) { if (l.live) Composite.remove(this.world, l.c); l.dead = true; l.live = false; }
    }
  }

  emit(ev) { ev.step = this.stepN; this.events.push(ev); }

  pos(o) { return o.virtual ? { x: 500, y: 140 } : { x: o.body.position.x, y: o.body.position.y }; }

  involve(o, src) {
    if (!o || o.depth || !src || !src.depth) return;
    o.depth = src.depth + (src.group === o.group ? 0 : 1);
    o.cause = src;
    if (o.depth > this.chain) {
      this.chain = o.depth;
      this.emit({ type: 'chain', chain: this.chain });
    }
  }

  addDamage(o, value, label, extra) {
    if (!value) return;
    this.damage += value;
    const p = this.pos(o);
    this.emit({ type: 'damage', value, label, x: p.x, y: p.y - (o.h || 0) / 2, id: o.id, ...extra });
  }

  secret(id) {
    if (this.found.includes(id)) return;
    const s = this.scene.secrets.find((q) => q.id === id);
    this.found.push(id); this.bonus += s.bonus;
    this.emit({ type: 'secret', id, name: s.name, bonus: s.bonus });
  }

  score() { return Math.round(this.damage * chainMult(this.chain)) + this.bonus; }

  /* ---------------- the nudge ---------------- */
  nudge(id, angleDeg, power) {
    const o = this.byId[id];
    if (!o || !o.select || this.started) return false;
    angleDeg = ((Math.round(angleDeg) % 360) + 360) % 360;
    power = Math.min(1, Math.max(0.01, Math.round(power * 100) / 100));
    const b = o.body;
    const a = angleDeg * Math.PI / 180;
    const speed = power * TUNE.nudgeMaxSpeed * Math.pow(Math.min(1, TUNE.nudgeRefMass / b.mass), 0.75);
    const dv = { x: Math.cos(a) * speed, y: Math.sin(a) * speed };
    Sleeping.set(b, false);
    Body.setVelocity(b, dv);
    if (o.t.nudgeAt && isFinite(b.inertia)) {
      const r = rot(o.t.nudgeAt, b.angle);
      let w = (r.x * dv.y - r.y * dv.x) * b.mass / b.inertia;
      w = Math.max(-0.35, Math.min(0.35, w));
      Body.setAngularVelocity(b, w);
    }
    o.depth = 1; this.chain = 1; this.started = true;
    this.nudgeInfo = { id, angleDeg, power };
    this.emit({ type: 'nudge', id, x: b.position.x, y: b.position.y, power });
    if (o.kind === 'dog') { o.state = 'grumble'; o.stateStep = 0; this.emit({ type: 'say', id, text: 'Hmph.', who: 'dog' }); }
    if (o.kind === 'uncle') this.wakeUncle(o, 'Eh?');
    if (o.kind === 'waiter') this.emit({ type: 'say', id, text: 'Steady on!', who: 'waiter' });
    return true;
  }

  /* ---------------- collisions ---------------- */
  onCollisions(pairs) {
    for (const pair of pairs) {
      const A = pair.bodyA.parent, B = pair.bodyB.parent;
      const oa = this.map.get(A.id), ob = this.map.get(B.id);
      if (!oa && !ob) continue;
      if ((oa && oa.dead) || (ob && ob.dead)) continue;
      const n = pair.collision.normal;
      const vrel = Math.abs((A.velocity.x - B.velocity.x) * n.x + (A.velocity.y - B.velocity.y) * n.y);
      const mA = A.isStatic ? Infinity : A.mass, mB = B.isStatic ? Infinity : B.mass;
      const sevA = isFinite(mB) ? vrel * 2 * mB / (mA + mB) : vrel * 2;
      const sevB = isFinite(mA) ? vrel * 2 * mA / (mA + mB) : vrel * 2;
      if (oa) this.impact(oa, ob, sevA, vrel, B);
      if (ob) this.impact(ob, oa, sevB, vrel, A);
    }
  }

  impact(o, other, sev, vrel, otherBody) {
    if (o.dead) return;
    if (other && vrel > 0.6) this.involve(o, other);
    if (o.t.selfFragile && !o.roped) sev = Math.max(sev, vrel);   // breaks on landing, whatever it lands on
    if (o.kind === 'cork') { if (!other || other.kind !== 'balloon') o.spent = true; return; }

    if (o.kind === 'pole') {
      if (o.releasable && !o.released && other && !otherBody.isStatic && other.kind !== 'pole') {
        const p = otherBody.mass * vrel;
        if (p >= TUNE.poleMomentum) this.releasePole(o, other, otherBody);
      }
      return;
    }
    if (o.kind === 'balloon') {
      if (other && ((other.kind === 'cork' && !other.spent) || (other.kind === 'candle' && other.lit))) this.pop(o, other);
      else if (sev >= 6 && otherBody.mass >= 2) this.pop(o, other);
      return;
    }
    if (sev > 2.2 && !o.t.breakAt && !o.t.hitAt) this.emit({ type: 'thud', sev, id: o.id, x: o.body.position.x, y: o.body.position.y });
    if (o.kind === 'bottle' && sev >= 3.5) o.knock = true;
    if (o.kind === 'chandelier' && o.roped && other && (sev >= 1.2 || vrel >= 2.5)) this.cutRope(o, other);
    if (o.kind === 'dog' && other && (o.state === 'sleep' || o.state === 'grumble') && sev >= 3) {
      this.startle(o, other, other.body.position, false);
    }
    if (o.kind === 'waiter' && o.state === 'stand' && other &&
        ((other.kind === 'dog' && other.state === 'run') || sev >= o.t.hitAt)) this.trip(o, other, otherBody);
    if (o.t.hitAt && !o.hit && sev >= o.t.hitAt && !(o.kind === 'dog' && o.state === 'run')) this.hitChar(o, other, sev);
    if (o.t.breakAt && !o.broken && sev >= o.t.breakAt) this.breakObj(o, other, sev);
    else if (o.t.breakAt && sev > 1.4) this.emit({ type: 'clink', sev, id: o.id, x: o.body.position.x, y: o.body.position.y });
  }

  breakObj(o, cause, sev) {
    if (cause) this.involve(o, cause);
    o.broken = true; o.brokeStep = this.stepN;
    const fx = o.t.fx;
    if (o.kind === 'bottle' && o.corked) this.popCork(o);
    if (fx === 'shatter') { o.dead = true; this.pendingRemove.push(o); }
    if (fx === 'snuff') o.lit = false;
    if (o.kind === 'chandelier') { o.lit = false; }
    const p = o.body.position;
    this.emit({ type: 'break', fx, id: o.id, kind: o.kind, x: p.x, y: p.y, sev, w: o.w, h: o.h, color: o.color });
    this.addDamage(o, o.value, o.label);
  }

  hitChar(o, cause, sev) {
    o.hit = true; o.hitStep = this.stepN;
    if (o.kind === 'uncle') this.wakeUncle(o, 'EH?!');
    if (o.kind === 'dog' && o.state !== 'run') { o.state = 'dazed'; o.stateStep = this.stepN; }
    this.emit({ type: 'ouch', id: o.id, kind: o.kind, x: o.body.position.x, y: o.body.position.y - o.h / 2 });
    this.addDamage(o, o.value, o.t.charge);
  }

  wakeUncle(o, text) {
    if (o.state !== 'sleep') return;
    o.state = 'awake'; o.stateStep = this.stepN;
    this.emit({ type: 'say', id: o.id, text, who: 'uncle' });
  }

  trip(w, cause, causeBody) {
    w.state = 'trip'; w.stateStep = this.stepN;
    this.involve(w, cause);
    const dir = Math.sign(w.body.position.x - causeBody.position.x) || 1;
    Body.setInertia(w.body, w.inertia0);
    Body.setAngularVelocity(w.body, dir * 0.08);
    Body.setVelocity(w.body, { x: w.body.velocity.x + dir * 1.5, y: w.body.velocity.y - 1 });
    this.removeLinksOf(w, 'hold');
    const tray = this.byId.tray;
    if (tray && !tray.dead) {
      Sleeping.set(tray.body, false);
      Body.setVelocity(tray.body, { x: -dir * 2.2, y: -6.5 });
      Body.setAngularVelocity(tray.body, -dir * 0.12);
      this.involve(tray, w);
    }
    this.emit({ type: 'say', id: w.id, text: 'WHOA-OA!', who: 'waiter', big: true });
    this.emit({ type: 'trip', id: w.id });
    if (cause.kind === 'dog' && cause.state === 'run' && cause.startledByPop) this.secret('walkies');
  }

  pop(b, cause) {
    if (b.dead) return;
    if (cause) this.involve(b, cause);
    b.dead = true; b.broken = true; this.pendingRemove.push(b);
    this.removeLinksOf(b);
    const p = { x: b.body.position.x, y: b.body.position.y };
    this.emit({ type: 'pop', id: b.id, x: p.x, y: p.y, color: b.color });
    this.addDamage(b, b.value, 'Balloon');
    if (cause && cause.kind === 'cork') this.secret('corkBlimey');
    const dog = this.byId.dog;
    if (dog && (dog.state === 'sleep' || dog.state === 'grumble')) {
      const d = Math.hypot(dog.body.position.x - p.x, dog.body.position.y - p.y);
      if (d < TUNE.startleRadius) this.startle(dog, b, p, true);
    }
  }

  startle(dog, src, p, byPop) {
    dog.state = 'run'; dog.stateStep = this.stepN; dog.runSteps = 0; dog.blocked = 0;
    dog.dir = Math.sign(dog.body.position.x - p.x) || 1; dog.face = dog.dir;
    dog.startledByPop = byPop;
    this.involve(dog, src);
    Sleeping.set(dog.body, false);
    Body.setVelocity(dog.body, { x: 0, y: -4 });
    this.emit({ type: 'say', id: dog.id, text: 'YIP!', who: 'dog', big: true });
    this.emit({ type: 'bark', id: dog.id });
  }

  popCork(bottle) {
    if (!bottle.corked) return;
    bottle.corked = false;
    const b = bottle.body;
    const axis = rot({ x: 0, y: -1 }, b.angle);
    const tip = rot({ x: 0, y: -bottle.h / 2 - 6 }, b.angle);
    const cork = this.addObj({ id: 'cork', type: 'cork', x: b.position.x + tip.x, y: b.position.y + tip.y });
    cork.body.collisionFilter.group = -2;
    Body.setVelocity(cork.body, { x: axis.x * TUNE.corkSpeed + b.velocity.x, y: axis.y * TUNE.corkSpeed + b.velocity.y });
    Body.setAngularVelocity(cork.body, 0.3);
    cork.depth = 0; this.involve(cork, bottle);
    this.emit({ type: 'cork', id: 'cork', x: cork.body.position.x, y: cork.body.position.y });
  }

  cutRope(ch, cause) {
    if (!ch.roped) return;
    ch.roped = false;
    this.removeLinksOf(ch, 'rope');
    Sleeping.set(ch.body, false);
    if (cause) this.involve(ch, cause);
    this.emit({ type: 'snap', id: ch.id, x: ch.body.position.x, y: ch.body.position.y - 30 });
  }

  releasePole(pole, cause, causeBody) {
    pole.released = true;
    this.involve(pole, cause);
    const b = pole.body;
    Body.setStatic(b, false);
    const dir = Math.sign(causeBody.velocity.x) || Math.sign(b.position.x - causeBody.position.x) || 1;
    const hinge = Constraint.create({ pointA: { x: b.position.x, y: FLOOR_Y }, bodyB: b, pointB: { x: 0, y: pole.h / 2 }, length: 0, stiffness: 1 });
    Composite.add(this.world, hinge);
    Body.setAngularVelocity(b, dir * 0.012);
    Composite.remove(this.world, this.roofBodies);
    this.collapse = { step: this.stepN, dir };
    this.emit({ type: 'timber', x: b.position.x, y: 200, dir });
    if (cause.group === 'speakers') this.secret('houseDown');
    // the whole marquee comes down
    const mq = this.marquee;
    if (!mq.depth) { mq.depth = 0; this.involve(mq, pole); }
    this.addDamage(mq, mq.value, mq.label, { big: true });
    const ch = this.byId.chandelier;
    if (ch && ch.roped) this.cutRope(ch, mq);
    for (const o of this.objs) if (o.kind === 'balloon' && !o.dead) this.pop(o, mq);
  }

  /* A constraint only joins the world once one of its bodies is awake, and then
     wakes the other. (Matter would otherwise nudge sleeping bodies by tiny
     float errors, so a scene could creep before the player touched it.) */
  syncLinks() {
    for (const l of this.links) {
      if (l.dead || l.live) continue;
      const A = l.a && l.a.body, B = l.b.body;
      const awake = (A && !A.isStatic && !A.isSleeping) || (!B.isStatic && !B.isSleeping);
      if (!awake) continue;
      if (A && A.isSleeping) Sleeping.set(A, false);
      if (B.isSleeping) Sleeping.set(B, false);
      Composite.add(this.world, l.c); l.live = true;
    }
  }

  /* ---------------- stepping ---------------- */
  step() {
    if (this.done) return;
    this.syncLinks();
    for (const o of this.objs) {
      if (o.dead) continue;
      const b = o.body;
      if (o.kind === 'balloon' && !b.isSleeping) b.force.y -= b.mass * GRAV * TUNE.balloonLift;
      if (o.kind === 'dog' && o.state === 'run') {
        o.runSteps++;
        if (o.runSteps > 10) Body.setVelocity(b, { x: o.dir * TUNE.dogSpeed, y: b.velocity.y });
      }
    }
    const before = this.byId.dog ? this.byId.dog.body.position.x : 0;

    Engine.update(this.engine, STEP_MS);
    this.stepN++;

    const dog = this.byId.dog;
    if (dog && dog.state === 'run') {
      const moved = Math.abs(dog.body.position.x - before);
      if (dog.runSteps > 20 && moved < 0.6) dog.blocked++; else dog.blocked = Math.max(0, dog.blocked - 1);
      if (dog.blocked > 10) { dog.state = 'dazed'; dog.stateStep = this.stepN; this.emit({ type: 'say', id: 'dog', text: 'Bonk.', who: 'dog' }); }
      else if (dog.runSteps > TUNE.dogRunSteps) { dog.state = 'pant'; dog.stateStep = this.stepN; }
    }
    const bottle = this.byId.bottle;
    if (bottle && bottle.corked && !bottle.dead && !bottle.body.isSleeping) {
      const a = Math.atan2(Math.sin(bottle.body.angle), Math.cos(bottle.body.angle));
      if (Math.abs(a) > TUNE.corkTipAngle || bottle.knock) this.popCork(bottle);
    }
    const w = this.byId.waiter;
    if (w && w.state === 'trip' && this.stepN - w.stateStep > 50 && w.body.speed < 0.5) { w.state = 'down'; }

    for (const o of this.pendingRemove) {
      Composite.remove(this.world, o.body);
      this.removeLinksOf(o);
    }
    this.pendingRemove.length = 0;

    // finished? (everything has stopped, or 12 seconds)
    let moving = false;
    for (const o of this.objs) {
      if (o.dead || o.body.isStatic && !o.released) continue;
      const b = o.body;
      if (b.isSleeping) continue;
      if (o.kind === 'balloon' ? b.speed > 0.3 : (b.speed > 0.12 || b.angularSpeed > 0.004)) { moving = true; break; }
    }
    if (dog && dog.state === 'run') moving = true;
    if (this.collapse && this.stepN - this.collapse.step < 90) moving = true;
    this.quiet = moving ? 0 : this.quiet + 1;
    if ((this.stepN >= 90 && this.quiet >= 45) || this.stepN >= MAX_STEPS) {
      this.done = true;
      this.emit({ type: 'done' });
    }
  }

  summary() {
    let h = 5381;
    const str = this.objs.map((o) => `${o.id}:${o.body.position.x.toFixed(4)},${o.body.position.y.toFixed(4)},${o.body.angle.toFixed(4)}`).join('|') + `|${this.damage}|${this.chain}`;
    for (let i = 0; i < str.length; i++) h = ((h * 33) ^ str.charCodeAt(i)) >>> 0;
    return {
      score: this.score(), damage: this.damage, chain: this.chain, mult: chainMult(this.chain), bonus: this.bonus,
      secrets: this.found.slice(), steps: this.stepN, hash: h.toString(16),
      broken: this.objs.filter((o) => o.broken || o.hit).map((o) => o.id).concat(this.collapse ? ['marquee'] : []),
    };
  }
}

function medalFor(scene, score) {
  const m = scene.medals;
  return score >= m.gold ? 'gold' : score >= m.silver ? 'silver' : score >= m.bronze ? 'bronze' : null;
}

/* Run a whole nudge headless — used by tests and by the share/replay logic */
function simulateNudge(scene, id, angleDeg, power) {
  const s = new Sim(scene);
  s.nudge(id, angleDeg, power);
  while (!s.done) s.step();
  return s.summary();
}
