/* ==========================================================================
   ONE NUDGE — deterministic simulation + reusable object types
   Scenes live in scenes.js as plain data built from these types.
   Nothing in this file touches the DOM, time or Math.random, so the same
   nudge always produces the same result on the same device.
   ========================================================================== */
'use strict';

const { Engine, Bodies, Body, Composite, Constraint, Events, Sleeping, Common, Vertices } = Matter;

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
  nanSpeed: 4.6,       // a pensioner who has seen free cheese
  nanRunSteps: 420,
  noticeRadius: 420,
  ladderTip: 0.2,      // radians of ladder lean before the stacker loses it
  ladderLurch: 6,      // ...or this far a shove of its feet
  panicRadius: 200,    // a bang this close to someone up a ladder
  fishLaunch: { x: 6.2, y: -8.5 },
  fishKnock: 0.7,      // how hard the counter needs a knock before the salmon goes
  toppleAngle: 0.2,
  shelfGrab: 0.03,     // spin a grabbed shelf gets
  shelfHang: 0.0018,   // extra lean per step while he hangs on
  extKnock: 1.0,       // how hard something has to knock the extinguisher before the pin goes
  extSpeed: 8.5,       // how fast it skids once it's going
  extSteps: 170,       // how long it sprays for
  extStopMass: 8,      // ...unless it hits something this heavy
  plugKnock: 0.8,      // a knock to the overloaded extension lead
};

/* --------------------------------------------------------------------------
   OBJECT TYPES — physical + scoring properties. Scenes just place these, so
   any type can be reused in any scene. breakAt / hitAt are "severity"
   thresholds (relative impact speed weighted by the other body's mass).
   -------------------------------------------------------------------------- */
const TYPES = {
  // --- wedding ---
  pole:       { label: 'Tent pole', shape: 'rect', w: 14, density: 0.0012, friction: 0.5, value: 0, kind: 'pole', select: false, z: 0 },
  table:      { label: 'Table', shape: 'table', density: 0.0025, friction: 0.7, value: 150, breakAt: 9, fx: 'smash', z: 1 },
  chair:      { label: 'Gold chair', shape: 'chair', w: 52, h: 96, density: 0.0025, friction: 0.7, value: 45, breakAt: 8, fx: 'smash', nudgeAt: { x: 0, y: -30 }, z: 1 },
  bottle:     { label: 'Vintage fizz', shape: 'rect', w: 18, h: 58, chamfer: 5, density: 0.0012, friction: 0.55, value: 120, breakAt: 9, fx: 'shatter', kind: 'bottle', nudgeAt: { x: 0, y: -20 }, z: 3 },
  candle:     { label: 'Candlestick', shape: 'rect', w: 12, h: 46, density: 0.0015, friction: 0.6, value: 15, breakAt: 7, fx: 'snuff', kind: 'candle', nudgeAt: { x: 0, y: -15 }, z: 3 },
  balloon:    { label: 'Balloon', shape: 'circle', r: 22, density: 0.0002, friction: 0.1, frictionAir: 0.04, restitution: 0.5, value: 3, kind: 'balloon', z: 5 },
  uncle:      { label: 'Uncle Clive', shape: 'rect', w: 46, h: 66, chamfer: 6, density: 0.0022, friction: 0.8, value: 85, hitAt: 1.6, charge: 'Dry cleaning', kind: 'uncle', z: 4, character: true },
  dog:        { label: 'Biscuit the dog', shape: 'rect', w: 78, h: 34, chamfer: 14, density: 0.003, friction: 0.3, value: 45, hitAt: 3, charge: 'Dog groomer', kind: 'dog', z: 4, character: true,
                runner: { speed: TUNE.dogSpeed, steps: TUNE.dogRunSteps, delay: 10 } },
  waiter:     { label: 'Gerald the waiter', shape: 'rect', w: 42, h: 150, chamfer: 16, density: 0.002, friction: 0.5, value: 60, hitAt: 2.4, charge: 'Dry cleaning', kind: 'waiter', z: 4, character: true,
                tripper: { say: 'WHOA-OA!', spin: 0.08, push: 1.5, hop: 1 }, nudgeSay: 'Steady on!' },
  tray:       { label: 'Silver tray', shape: 'rect', w: 60, h: 6, density: 0.002, friction: 0.8, value: 25, breakAt: 10, fx: 'dent', kind: 'tray', z: 3 },
  flute:      { label: 'Champagne flute', shape: 'rect', w: 12, h: 30, chamfer: 3, density: 0.001, friction: 0.6, value: 15, breakAt: 3, fx: 'shatter', nudgeAt: { x: 0, y: -8 }, z: 3 },
  speaker:    { label: 'Speaker', shape: 'rect', w: 64, h: 66, chamfer: 4, density: 0.004, friction: 0.6, value: 600, breakAt: 6, fx: 'smash', kind: 'speaker', nudgeAt: { x: 0, y: -20 }, z: 2 },
  cake:       { label: 'Wedding cake', shape: 'rect', w: 76, h: 92, chamfer: 6, density: 0.0015, friction: 0.8, value: 400, breakAt: 4, fx: 'splat', nudgeAt: { x: 0, y: -25 }, z: 3 },
  coupe:      { label: 'Crystal coupe', shape: 'rect', w: 26, h: 22, chamfer: 3, density: 0.001, friction: 0.5, value: 20, breakAt: 3.2, fx: 'shatter', z: 3 },
  chandelier: { label: 'Chandelier', shape: 'rect', w: 96, h: 46, chamfer: 10, density: 0.003, friction: 0.4, value: 2500, breakAt: 4, selfFragile: true, fx: 'smash', kind: 'chandelier', hanging: true, z: 6 },
  plinth:     { label: 'Marble plinth', shape: 'rect', w: 50, h: 84, density: 0.003, friction: 0.7, value: 80, breakAt: 9, fx: 'smash', z: 1 },
  swan:       { label: 'Ice swan', shape: 'rect', w: 58, h: 56, chamfer: 10, density: 0.0015, friction: 0.2, value: 1200, breakAt: 3.5, fx: 'shatter', nudgeAt: { x: 0, y: -10 }, z: 3 },
  gift:       { label: 'Wedding gift', shape: 'rect', density: 0.001, friction: 0.7, value: 75, breakAt: 5, fx: 'crush', z: 2 },
  cork:       { label: 'Cork', shape: 'circle', r: 5, density: 0.003, friction: 0.3, frictionAir: 0.004, restitution: 0.35, value: 0, kind: 'cork', select: false, z: 7 },

  // --- supermarket ---
  tin:        { label: "Barnaby's Beans", shape: 'rect', w: 24, h: 28, chamfer: 2, density: 0.0016, friction: 0.5, value: 2, breakAt: 2.6, fx: 'dent', kind: 'tin', z: 3 },
  nan:        { label: 'Nan', shape: 'rect', w: 40, h: 104, chamfer: 12, density: 0.0024, friction: 0.7, value: 45, hitAt: 2.6, charge: 'Shampoo and set', kind: 'nan', z: 4, character: true,
                runner: { speed: TUNE.nanSpeed, steps: TUNE.nanRunSteps, delay: 0 }, nudgeSay: 'Do you mind?' },
  shopper:    { label: 'Tartan shopper', shape: 'rect', w: 34, h: 58, chamfer: 8, density: 0.0016, friction: 0.01, frictionAir: 0.006, value: 20, breakAt: 9, fx: 'dent', kind: 'cart', z: 3, nudgeAt: { x: 0, y: -12 } },
  trolley:    { label: 'Trolley', shape: 'rect', w: 86, h: 74, chamfer: 10, density: 0.0011, friction: 0.004, frictionAir: 0.004, value: 60, breakAt: 9, fx: 'dent', kind: 'cart', z: 3, nudgeAt: { x: 0, y: -16 } },
  stand:      { label: 'Free samples stand', shape: 'table', solid: true, density: 0.004, friction: 0.7, value: 60, breakAt: 12, fx: 'smash', kind: 'stand', z: 1 },
  sample:     { label: 'Cheese sample', shape: 'rect', w: 11, h: 11, chamfer: 2, density: 0.0012, friction: 0.6, value: 2, kind: 'sample', z: 4 },
  wetsign:    { label: 'Wet floor sign', shape: 'rect', w: 34, h: 54, chamfer: 4, density: 0.0012, friction: 0.5, value: 10, breakAt: 9, fx: 'dent', kind: 'wetsign', z: 3, nudgeAt: { x: 0, y: -14 } },
  ladder:     { label: 'Stepladder', shape: 'ladder', w: 50, h: 170, density: 0.0016, friction: 0.8, value: 40, breakAt: 10, fx: 'dent', kind: 'ladder', z: 2, nudgeAt: { x: 0, y: -60 } },
  stacker:    { label: 'Dev the shelf stacker', shape: 'rect', w: 36, h: 96, chamfer: 10, density: 0.002, friction: 0.9, value: 30, hitAt: 2, charge: 'Hi-vis laundry', kind: 'stacker', z: 5, character: true,
                tripper: { say: 'Woah woah WOAH!', spin: 0.07, push: 2.4, hop: 1.5 }, nudgeSay: 'Oi!' },
  shelf:      { label: 'Shelving unit', shape: 'shelf', w: 110, h: 230, density: 0.0011, friction: 0.8, value: 1500, breakAt: 14, fx: 'smash', kind: 'shelf', z: 1, nudgeAt: { x: 0, y: -90 } },
  jar:        { label: 'Posh pickle', shape: 'rect', w: 22, h: 30, chamfer: 4, density: 0.0014, friction: 0.6, value: 12, breakAt: 3, fx: 'shatter', kind: 'jar', z: 3 },
  sign:       { label: 'Hanging sign', shape: 'rect', w: 96, h: 36, chamfer: 4, density: 0.0016, friction: 0.5, value: 150, breakAt: 5, selfFragile: true, fx: 'smash', kind: 'sign', hanging: true, z: 6 },
  counter:    { label: 'Fish counter', shape: 'rect', w: 104, h: 100, chamfer: 4, density: 0.004, friction: 0.8, value: 700, breakAt: 6, fx: 'smash', kind: 'counter', z: 1 },
  fish:       { label: 'Whole salmon', shape: 'rect', w: 64, h: 16, chamfer: 7, density: 0.0016, friction: 0.04, value: 18, kind: 'fish', z: 4, nudgeAt: { x: 0, y: -4 } },
  freezer:    { label: 'Chest freezer', shape: 'rect', w: 96, h: 90, chamfer: 6, density: 0.005, friction: 0.8, value: 900, breakAt: 4, fx: 'dent', kind: 'freezer', z: 1 },
  guard:      { label: 'Keith from security', shape: 'rect', w: 42, h: 78, chamfer: 12, density: 0.002, friction: 0.9, value: 35, hitAt: 2.2, charge: 'New hat', kind: 'guard', z: 5, character: true,
                tripper: { say: 'I was on my break!', spin: 0.06, push: 1.6, hop: 2 }, nudgeSay: 'Mm.' },

  // --- the evening do ---
  ext:        { label: 'Fire extinguisher', shape: 'rect', w: 22, h: 54, chamfer: 6, density: 0.004, friction: 0.5, value: 90, kind: 'ext', z: 3, nudgeAt: { x: 0, y: -18 } },
  pan:        { label: 'Copper pan', shape: 'rect', w: 40, h: 14, chamfer: 4, density: 0.003, friction: 0.5, value: 20, kind: 'pan', hanging: true, z: 5 },
  range:      { label: 'Kitchen range', shape: 'rect', w: 150, h: 92, chamfer: 4, density: 0.006, friction: 0.8, value: 1400, breakAt: 9, fx: 'dent', kind: 'range', z: 1 },
  pot:        { label: 'Pot of soup', shape: 'rect', w: 50, h: 44, chamfer: 6, density: 0.002, friction: 0.6, value: 35, breakAt: 4, fx: 'splat', kind: 'pot', z: 3, nudgeAt: { x: 0, y: -12 } },
  chef:       { label: 'Chef Barry', shape: 'rect', w: 44, h: 124, chamfer: 14, density: 0.002, friction: 0.6, value: 70, hitAt: 2.4, charge: 'Whites, laundered', kind: 'chef', z: 4, character: true,
                tripper: { say: 'Not the soup!', spin: 0.07, push: 1.8, hop: 1 }, nudgeSay: 'Out of my kitchen.' },
  plates:     { label: 'Stack of plates', shape: 'rect', w: 30, h: 18, chamfer: 3, density: 0.0016, friction: 0.6, value: 40, breakAt: 3, fx: 'shatter', kind: 'plates', z: 3 },
  hostess:    { label: 'Hostess trolley', shape: 'rect', w: 90, h: 66, chamfer: 8, density: 0.0012, friction: 0.004, frictionAir: 0.004, value: 120, breakAt: 9, fx: 'dent', kind: 'cart', z: 3, nudgeAt: { x: 0, y: -14 } },
  trifle:     { label: 'Sherry trifle', shape: 'rect', w: 44, h: 34, chamfer: 8, density: 0.0012, friction: 0.7, value: 30, breakAt: 3, fx: 'splat', kind: 'trifle', z: 4 },
  fountain:   { label: 'Chocolate fountain', shape: 'rect', w: 40, h: 70, chamfer: 6, density: 0.0015, friction: 0.7, value: 350, breakAt: 4, fx: 'splat', kind: 'fountain', z: 3, nudgeAt: { x: 0, y: -22 } },
  disco:      { label: 'Mirror ball', shape: 'circle', r: 26, density: 0.003, friction: 0, frictionAir: 0.003, slide: true, restitution: 0.25, value: 900, breakAt: 11, fx: 'smash', kind: 'disco', hanging: true, z: 6 },
  plug:       { label: 'Extension lead', shape: 'rect', w: 34, h: 12, chamfer: 3, density: 0.0015, friction: 0.7, value: 15, kind: 'plug', z: 2 },
  decks:      { label: 'DJ decks', shape: 'rect', w: 70, h: 20, chamfer: 4, density: 0.002, friction: 0.7, value: 800, breakAt: 4, fx: 'smash', kind: 'decks', z: 3 },
  car:        { label: 'Wedding car', shape: 'rect', w: 236, h: 86, chamfer: 18, density: 0.0009, friction: 0, frictionAir: 0.006, value: 6000, breakAt: 4.5, fx: 'dent', kind: 'car', z: 2, nudgeAt: { x: 0, y: -20 } },
  cone:       { label: 'Traffic cone', shape: 'rect', w: 26, h: 36, chamfer: 5, density: 0.001, friction: 0.6, value: 8, kind: 'cone', z: 3, nudgeAt: { x: 0, y: -10 } },
  keg:        { label: 'Barrel of ale', shape: 'circle', r: 28, density: 0.004, friction: 0, frictionAir: 0.005, slide: true, restitution: 0.1, value: 60, breakAt: 14, fx: 'dent', kind: 'keg', z: 3 },
};

function rot(p, a) {
  const c = Math.cos(a), s = Math.sin(a);
  return { x: p.x * c - p.y * s, y: p.x * s + p.y * c };
}
function roofY(roof, x) {
  return x <= roof.apexX
    ? roof.eaveY - (x / roof.apexX) * (roof.eaveY - roof.apexY)
    : roof.apexY + ((x - roof.apexX) / (W - roof.apexX)) * (roof.eaveY - roof.apexY);
}
function chainMult(chain) {
  return Math.min(TUNE.chainCap, 1 + TUNE.chainStep * Math.max(0, chain - 1));
}
const angleOf = (b) => Math.atan2(Math.sin(b.angle), Math.cos(b.angle));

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
    this.collapse = null; this.items = []; this.flags = {};
    const SW = this.W = sc.width || W;                // world width for this scene
    this.maxSteps = sc.maxSteps || MAX_STEPS;

    const st = { isStatic: true, friction: 0.9, collisionFilter: { category: CAT.floor, mask: 0xffff } };
    this.floor = Bodies.rectangle(SW / 2, FLOOR_Y + 60, SW + 600, 120, { ...st, label: 'floor' });
    const wallL = Bodies.rectangle(-60, 0, 120, 1600, { ...st, label: 'wall' });
    const wallR = Bodies.rectangle(SW + 60, 0, 120, 1600, { ...st, label: 'wall' });
    Composite.add(this.world, [this.floor, wallL, wallR]);

    // marquee roof (two static slabs whose underside follows the roof line)
    this.roofBodies = [];
    if (sc.roof) {
      const r = sc.roof;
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
    }
    // flat ceiling
    if (sc.ceiling) Composite.add(this.world, Bodies.rectangle(W / 2, sc.ceiling.y - 20, W + 200, 40, { ...st, friction: 0.3, label: 'ceiling' }));
    // wide scenes: a ceiling per room, door headers between rooms, and raised kerbs with a slope
    for (const c of sc.ceilings || []) Composite.add(this.world, Bodies.rectangle((c.x0 + c.x1) / 2, c.y - 20, c.x1 - c.x0, 40, { ...st, friction: 0.3, label: 'ceiling' }));
    for (const h of sc.headers || []) Composite.add(this.world, Bodies.rectangle(h.x, (h.y0 + h.y1) / 2, h.w || 24, h.y1 - h.y0, { ...st, friction: 0.3, label: 'wall' }));
    for (const k of sc.kerbs || []) {
      const verts = [{ x: k.x0 - k.slope, y: FLOOR_Y + 2 }, { x: k.x0, y: k.y }, { x: k.x1, y: k.y }, { x: k.x1, y: FLOOR_Y + 10 }, { x: k.x0 - k.slope, y: FLOOR_Y + 10 }];
      Composite.add(this.world, Body.create({ ...st, label: 'floor', position: Vertices.centre(verts), vertices: verts }));
    }
    // wet floor: a frictionless puddle a hair above the floor, with shallow ramps so nothing snags on it
    this.wet = null;
    if (sc.wet) {
      const { x0, x1 } = sc.wet;
      const verts = [{ x: x0 - 24, y: FLOOR_Y + 4 }, { x: x0, y: FLOOR_Y - 1.5 }, { x: x1, y: FLOOR_Y - 1.5 }, { x: x1 + 24, y: FLOOR_Y + 4 }, { x: x1 + 24, y: FLOOR_Y + 10 }, { x: x0 - 24, y: FLOOR_Y + 10 }];
      const body = Body.create({ ...st, friction: 0, frictionStatic: 0, label: 'wet', position: Vertices.centre(verts), vertices: verts });
      body.friction = 0; body.frictionStatic = 0;   // setStatic() forces friction to 1, so set it after
      Composite.add(this.world, body);
      this.wet = { x0, x1, body };
    }

    for (const def of sc.objects) this.addObj(def);
    if (sc.zones) for (const o of this.objs) o.zone = this.zoneAt(o.x0);
    for (const l of sc.links || []) this.addLink(l);

    // the marquee as a virtual object for chains/damage
    if (sc.marquee) this.marquee = { id: 'marquee', label: sc.marquee.label, group: 'marquee', depth: 0, value: sc.marquee.value, virtual: true };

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
    } else if (t.shape === 'ladder') {
      const top = cy - h / 2;
      body = Body.create({ ...opts, parts: [
        Bodies.rectangle(x, top + 4, w - 10, 8),
        Bodies.rectangle(x - w / 2 + 4, cy + 4, 8, h - 8),
        Bodies.rectangle(x + w / 2 - 4, cy + 4, 8, h - 8)] });
    } else if (t.shape === 'shelf') {
      const top = cy - h / 2, parts = [
        Bodies.rectangle(x - w / 2 + 5, cy, 10, h),
        Bodies.rectangle(x + w / 2 - 5, cy, 10, h)];
      for (const sy of def.shelves || t.shelves || [0, 0.36, 0.7]) parts.push(Bodies.rectangle(x, top + 5 + sy * (h - 10), w - 20, 10));
      parts.push(Bodies.rectangle(x, cy + h / 2 - 6, w - 20, 12));
      body = Body.create({ ...opts, parts });
    } else {
      body = Bodies.rectangle(x, cy, w, h, t.chamfer ? { ...opts, chamfer: { radius: t.chamfer } } : opts);
    }
    // Matter ignores density given to a compound body, so the parts keep the default.
    // Older types rely on that; types marked solid get the weight they declare.
    if (t.solid && body.parts.length > 1) Body.setDensity(body, t.density);
    const o = {
      id: def.id, type: def.type, t, kind: t.kind || def.type, label: def.label || t.label,
      group: def.group || def.id, value: def.value ?? t.value, w, h, color: def.color,
      x0: x, y0: cy, off: { x: body.position.x - x, y: body.position.y - cy },
      body, depth: 0, cause: null, broken: false, dead: false, hit: false,
      select: t.select !== false, z: def.z ?? (t.z || 0), def,
    };
    if (o.kind === 'pole') {
      body.collisionFilter = { category: CAT.pole, mask: 0xffff & ~CAT.floor & ~CAT.roof, group: 0 };
      Body.setStatic(body, true);
      o.releasable = !!def.releasable;
    }
    if (t.slide || o.kind === 'car') Body.setInertia(body, Infinity);   // rolls on wheels/hoops: drawn turning, slides in the sim
    if (o.kind === 'dog') { o.state = 'sleep'; o.face = 1; Body.setInertia(body, Infinity); }
    if (o.kind === 'nan') { o.state = 'stand'; o.face = def.face || 1; o.inertia0 = body.inertia; Body.setInertia(body, Infinity); }
    if (t.tripper) { o.inertia0 = body.inertia; Body.setInertia(body, Infinity); o.state = o.kind === 'guard' ? 'bored' : 'stand'; o.face = def.face || 1; }
    if (o.kind === 'waiter') body.collisionFilter.group = -1;
    if (o.kind === 'tray') body.collisionFilter.group = -1;
    if (o.kind === 'bottle') { o.corked = true; body.collisionFilter.group = -2; }
    if (o.kind === 'candle') o.lit = true;
    if (o.kind === 'uncle') o.state = 'sleep';
    if (t.hanging) o.roped = true;
    if (o.kind === 'counter') o.fishReady = true;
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
      const ay = l.anchorY != null ? l.anchorY : roofY(this.scene.roof, l.anchorX);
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

  /* Secrets are data: each names the moment it listens for and a test. */
  moment(on, ctx) {
    this.flags[on] = true;
    for (const s of this.scene.secrets) if (s.on === on && !this.found.includes(s.id) && s.test(ctx, this)) this.secret(s.id);
  }

  secret(id) {
    if (this.found.includes(id)) return;
    const s = this.scene.secrets.find((q) => q.id === id);
    this.found.push(id); this.bonus += s.bonus;
    this.emit({ type: 'secret', id, name: s.name, bonus: s.bonus });
  }

  score() { return Math.round(this.damage * chainMult(this.chain)) + this.bonus; }

  say(o, text, big) { this.emit({ type: 'say', id: o.id, text, who: o.kind, big }); }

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
    if (o.t.nudgeSay) this.emit({ type: 'say', id, text: o.t.nudgeSay, who: o.kind });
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
    if (o.t.hanging && o.roped && other && (o.def.frayed ? vrel >= 0.3 : (sev >= 1.2 || vrel >= 2.5))) this.cutRope(o, other);
    // the extinguisher's pin is loose: knock it (not nudge it) and off it goes
    if (o.kind === 'ext' && !o.fired && other && this.nudgeInfo.id !== o.id && sev >= TUNE.extKnock) this.fireExt(o, other, otherBody);
    // the overloaded extension lead: a knock and the lights go
    if (o.kind === 'plug' && !o.blown && other && this.nudgeInfo.id !== o.id && sev >= TUNE.plugKnock) this.powerCut(o, other);
    if (o.kind === 'dog' && other && sev >= 1) o.lastHit = other;
    // (evening) a running dog that meets anything solid stops dead rather than bulldozing it
    if (o.kind === 'dog' && o.state === 'run' && o.def.bonkMass && other && !other.t.tripper && otherBody.mass >= o.def.bonkMass && o.runSteps > o.t.runner.delay) {
      o.state = 'dazed'; o.stateStep = this.stepN; this.emit({ type: 'say', id: o.id, text: 'Bonk.', who: 'dog' });
    }
    // a skidding extinguisher that hits something heavy stops there
    if (o.kind === 'ext' && o.spray > 0 && other && otherBody.mass >= TUNE.extStopMass) { o.spray = 1; }
    if (o.kind === 'dog' && other && (o.state === 'sleep' || o.state === 'grumble') && sev >= 3) {
      this.startle(o, other, other.body.position, false);
    }
    // a cheese sample on the floor: Nan has noticed
    if (o.kind === 'sample' && !other && otherBody && (otherBody.label === 'floor' || otherBody.label === 'wet') && !o.landed) {
      o.landed = true;
      for (const n of this.objs) if (n.kind === 'nan' && n.state === 'stand' && Math.abs(n.body.position.x - o.body.position.x) < TUNE.noticeRadius) this.notice(n, o);
    }
    if (o.t.tripper && (o.state === 'stand' || o.state === 'bored') && other) {
      const byRunner = other.t.runner && other.state === 'run';
      const byFish = o.kind === 'guard' && other.kind === 'fish' && vrel > 1;
      if (byRunner || byFish || sev >= o.t.hitAt) this.trip(o, other, otherBody);
      else if (vrel > 0.6 && !o.wobbled) { o.wobbled = true; this.emit({ type: 'wobble', id: o.id }); }
    }
    // a falling shelf stacker grabs the shelf on the way down, and it comes with him
    if (o.kind === 'shelf' && !o.grabbed && other && other.kind === 'stacker' && other.state === 'trip') {
      o.grabbed = true; o.grabStep = this.stepN;
      if (o.body.isSleeping) Sleeping.set(o.body, false);
      const dir = Math.sign(o.body.position.x - other.body.position.x) || 1;
      o.grabDir = dir; this.tipOver(o, dir, TUNE.shelfGrab);
      this.involve(o, other);
      this.emit({ type: 'grab', id: o.id });
    }
    if (o.kind === 'counter' && o.fishReady && other && otherBody.mass >= 2.5 && (sev >= TUNE.fishKnock || other.toppled)) this.launchFish(o, other, otherBody);
    if (o.kind === 'fish' && other && other.kind !== 'counter' && this.nudgeInfo.id !== o.id && otherBody.mass >= 2.5 && (sev >= TUNE.fishKnock || other.toppled)) {
      const c = this.objs.find((q) => q.kind === 'counter' && q.fishReady && Math.abs(q.body.position.x - o.body.position.x) < q.w / 2 + 10);
      if (c) this.launchFish(c, other, otherBody);
    }
    if (o.t.hitAt && !o.hit && sev >= o.t.hitAt && !(o.t.runner && o.state === 'run')) this.hitChar(o, other, sev);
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
    // a sleeping dog that gets squashed doesn't lie there dazed: he bolts
    if (o.kind === 'dog' && o.state === 'sleep' && o.lastHit) this.startle(o, o.lastHit, o.lastHit.body.position, false);
    else if (o.kind === 'dog' && o.state !== 'run') { o.state = 'dazed'; o.stateStep = this.stepN; }
    if (o.kind === 'nan' && o.state === 'stand') this.say(o, 'Oi!');
    this.emit({ type: 'ouch', id: o.id, kind: o.kind, x: o.body.position.x, y: o.body.position.y - o.h / 2 });
    this.addDamage(o, o.value, o.t.charge);
    this.moment('hit', { who: o, cause });
  }

  wakeUncle(o, text) {
    if (o.state !== 'sleep') return;
    o.state = 'awake'; o.stateStep = this.stepN;
    this.emit({ type: 'say', id: o.id, text, who: 'uncle' });
  }

  /* Anyone standing who gets knocked: inertia comes back and over they go. */
  trip(w, cause, causeBody, dirOverride) {
    w.state = 'trip'; w.stateStep = this.stepN;
    this.involve(w, cause);
    const tr = w.t.tripper;
    const dir = dirOverride || Math.sign(w.body.position.x - causeBody.position.x) || 1;
    if (w.body.isSleeping) Sleeping.set(w.body, false);
    Body.setInertia(w.body, w.inertia0);
    Body.setAngularVelocity(w.body, dir * tr.spin);
    Body.setVelocity(w.body, { x: w.body.velocity.x + dir * tr.push, y: w.body.velocity.y - tr.hop });
    const held = this.links.filter((l) => l.kind === 'hold' && l.a === w && !l.dead).map((l) => l.b);
    this.removeLinksOf(w, 'hold');
    const tray = held[0];
    if (tray && !tray.dead) {
      Sleeping.set(tray.body, false);
      Body.setVelocity(tray.body, { x: -dir * 2.2, y: -6.5 });
      Body.setAngularVelocity(tray.body, -dir * 0.12);
      this.involve(tray, w);
    }
    this.emit({ type: 'say', id: w.id, text: tr.say, who: w.kind, big: true });
    this.emit({ type: 'trip', id: w.id, dir });
    this.moment('trip', { who: w, cause });
  }

  pop(b, cause) {
    if (b.dead) return;
    if (cause) this.involve(b, cause);
    b.dead = true; b.broken = true; this.pendingRemove.push(b);
    this.removeLinksOf(b);
    const p = { x: b.body.position.x, y: b.body.position.y };
    this.emit({ type: 'pop', id: b.id, x: p.x, y: p.y, color: b.color });
    this.addDamage(b, b.value, 'Balloon');
    this.moment('pop', { cause, balloon: b });
    for (const dog of this.objs) {
      if (dog.kind !== 'dog' || !(dog.state === 'sleep' || dog.state === 'grumble')) continue;
      const d = Math.hypot(dog.body.position.x - p.x, dog.body.position.y - p.y);
      if (d < TUNE.startleRadius) this.startle(dog, b, p, true);
    }
    // a bang near someone up a ladder is all it takes
    for (const st of this.objs) {
      if (st.kind !== 'stacker' || st.state !== 'stand') continue;
      const d = Math.hypot(st.body.position.x - p.x, st.body.position.y - p.y);
      if (d < TUNE.panicRadius) { st.via = b; this.trip(st, b, b.body, st.def.fallDir || Math.sign(st.body.position.x - p.x) || 1); }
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

  notice(nan, sample) {
    nan.state = 'notice'; nan.stateStep = this.stepN; nan.runSteps = 0; nan.blocked = 0;
    nan.dir = Math.sign(sample.body.position.x - nan.body.position.x) || 1; nan.face = nan.dir;
    nan.target = sample;
    this.involve(nan, sample);
    this.say(nan, 'Ooh! Free!', true);
    this.emit({ type: 'notice', id: nan.id });
    this.moment('notice', { who: nan, cause: sample });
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

  launchFish(counter, cause, causeBody) {
    counter.fishReady = false;
    this.involve(counter, cause);
    const dir = Math.sign(counter.body.position.x - causeBody.position.x) || 1;
    for (const f of this.objs) {
      if (f.kind !== 'fish' || f.dead || Math.abs(f.body.position.x - counter.body.position.x) > counter.w) continue;
      Sleeping.set(f.body, false);
      Body.setVelocity(f.body, { x: dir * TUNE.fishLaunch.x, y: TUNE.fishLaunch.y });
      Body.setAngularVelocity(f.body, dir * 0.25);
      f.flung = true;
      this.involve(f, counter);
      this.emit({ type: 'fling', id: f.id, x: f.body.position.x, y: f.body.position.y });
    }
  }

  fireExt(o, cause, causeBody) {
    o.fired = true; o.spray = TUNE.extSteps; o.blocked = 0; o.sprayStep = this.stepN;
    o.dir = Math.sign(o.body.position.x - causeBody.position.x) || 1;
    this.involve(o, cause);
    if (o.body.isSleeping) Sleeping.set(o.body, false);
    o.inertia0 = o.body.inertia; Body.setInertia(o.body, Infinity); Body.setAngularVelocity(o.body, 0);
    this.emit({ type: 'spray', id: o.id, x: o.body.position.x, y: o.body.position.y, dir: o.dir });
    this.moment('ext', { who: o, cause });
  }

  powerCut(o, cause) {
    o.blown = true; this.flags.dark = this.stepN;
    this.involve(o, cause);
    this.emit({ type: 'powercut', id: o.id, x: o.body.position.x, y: o.body.position.y });
    for (const d of this.objs) {
      if (d.dead) continue;
      if (d.kind === 'dog' && (d.state === 'sleep' || d.state === 'grumble')) this.startle(d, o, o.body.position, false);
      if (d.kind === 'uncle' && d.state === 'sleep') { this.involve(d, o); this.wakeUncle(d, 'Who turned the lights off?'); }
    }
    this.moment('powercut', { who: o, cause });
  }

  zoneAt(x) {
    const zs = this.scene.zones; if (!zs) return null;
    for (const z of zs) if (x < z.x1) return z.id;
    return zs[zs.length - 1].id;
  }

  /* Rock something tall over its bottom corner (spinning about its middle would
     just grind it into the floor). */
  tipOver(o, dir, w) {
    const b = o.body, px = b.position.x + dir * o.w / 2, py = FLOOR_Y;
    const rx = b.position.x - px, ry = b.position.y - py;
    Body.setAngularVelocity(b, dir * w);
    Body.setVelocity(b, { x: b.velocity.x - dir * w * ry, y: b.velocity.y + dir * w * rx });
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
    this.moment('pole', { cause });
    // the whole marquee comes down
    const mq = this.marquee;
    if (mq) {
      if (!mq.depth) { mq.depth = 0; this.involve(mq, pole); }
      this.addDamage(mq, mq.value, mq.label, { big: true });
      for (const h of this.objs) if (h.t.hanging && h.roped) this.cutRope(h, mq);
      for (const o of this.objs) if (o.kind === 'balloon' && !o.dead) this.pop(o, mq);
    }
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
      if (o.t.runner) {
        if (o.state === 'notice' && this.stepN - o.stateStep >= 24) { o.state = 'run'; o.stateStep = this.stepN; if (b.isSleeping) Sleeping.set(b, false); }
        if (o.state === 'run') {
          o.runSteps++;
          if (o.runSteps > o.t.runner.delay) Body.setVelocity(b, { x: o.dir * o.t.runner.speed, y: b.velocity.y });
        }
        o.beforeX = b.position.x;
      }
      if (o.spray > 0) {
        if (b.isSleeping) Sleeping.set(b, false);
        Body.setAngle(b, 0); Body.setAngularVelocity(b, 0);
        const vx = b.velocity.x + (o.dir * TUNE.extSpeed - b.velocity.x) * 0.2;
        Body.setVelocity(b, { x: vx, y: b.velocity.y });
        o.beforeX = b.position.x;
      }
    }

    Engine.update(this.engine, STEP_MS);
    this.stepN++;

    for (const r of this.objs) {
      if (!r.t.runner || r.state !== 'run' || r.dead) continue;
      const moved = Math.abs(r.body.position.x - r.beforeX);
      if (r.runSteps > 20 && moved < 0.6) r.blocked++; else r.blocked = Math.max(0, r.blocked - 1);
      if (r.kind === 'dog') {
        if (r.blocked > 10) { r.state = 'dazed'; r.stateStep = this.stepN; this.emit({ type: 'say', id: r.id, text: 'Bonk.', who: 'dog' }); }
        else if (r.runSteps > r.t.runner.steps) { r.state = 'pant'; r.stateStep = this.stepN; }
      } else {
        const x = r.body.position.x;
        const tg = r.target;
        if (this.wet && x > this.wet.x0 + 6 && x < this.wet.x1 - 6) this.slip(r);
        else if (tg && !tg.dead && (tg.body.position.x - x) * r.dir < 4) {   // got there: she stops for her cheese
          r.state = 'got'; r.stateStep = this.stepN; Body.setVelocity(r.body, { x: 0, y: r.body.velocity.y }); this.say(r, 'Mine.');
        } else if (r.blocked > 10 || r.runSteps > r.t.runner.steps) { r.state = 'huff'; r.stateStep = this.stepN; this.say(r, 'Well!'); }
      }
    }
    for (const o of this.objs) {
      if (!(o.spray > 0)) continue;
      o.spray--;
      const moved = Math.abs(o.body.position.x - o.beforeX);
      if (this.stepN - o.sprayStep > 20 && moved < 0.6) o.blocked++; else o.blocked = Math.max(0, o.blocked - 1);
      if (o.blocked > 12) o.spray = 0;
      if (o.spray === 0) { Body.setInertia(o.body, o.inertia0); this.emit({ type: 'sputter', id: o.id }); }
    }
    // things set going by the chain that cross from one room to the next
    if (this.scene.zones) for (const o of this.objs) {
      if (o.dead || !o.depth || o.body.isStatic) continue;
      const bb = o.body.bounds, vx = o.body.velocity.x, m = Math.min(20, o.w / 2);   // the leading edge, once it's properly through
      const z = this.zoneAt(vx < 0 ? bb.min.x + m : vx > 0 ? bb.max.x - m : o.body.position.x);
      if (z !== o.zone) { const from = o.zone; o.zone = z; this.emit({ type: 'enter', id: o.id, zone: z }); this.moment('enter', { who: o, from, to: z }); }
    }
    for (const bottle of this.objs) {
      if (bottle.kind !== 'bottle' || !bottle.corked || bottle.dead || bottle.body.isSleeping) continue;
      if (Math.abs(angleOf(bottle.body)) > TUNE.corkTipAngle || bottle.knock) this.popCork(bottle);
    }
    for (const w of this.objs) {
      if (w.t.tripper && w.state === 'trip' && this.stepN - w.stateStep > 50 && w.body.speed < 0.5) { w.state = 'down'; this.emit({ type: 'land', id: w.id }); }
    }
    // someone standing on something that starts to lean
    for (const st of this.objs) {
      if (st.kind !== 'stacker' || st.state !== 'stand' || !st.def.on) continue;
      const lad = this.byId[st.def.on];
      const a = angleOf(lad.body), moved = lad.body.position.x - (lad.x0 + lad.off.x);
      if (Math.abs(a) > TUNE.ladderTip || Math.abs(moved) > TUNE.ladderLurch) {
        st.via = lad.cause; this.trip(st, lad, lad.body, st.def.fallDir || (Math.abs(a) > TUNE.ladderTip ? Math.sign(a) : Math.sign(moved)));
      }
    }
    // a grabbed shelf has a shelf stacker hanging off it: once it leans, it keeps going
    for (const o of this.objs) {
      if (o.kind !== 'shelf' || !o.grabbed || o.dead) continue;
      const a = angleOf(o.body) * o.grabDir, age = this.stepN - o.grabStep;
      if (age < 180 && a > -0.05 && a < 1.3) Body.setAngularVelocity(o.body, o.body.angularVelocity + o.grabDir * TUNE.shelfHang);
    }
    for (const o of this.objs) {
      if (o.kind !== 'shelf' || o.toppled || o.dead) continue;
      if (Math.abs(angleOf(o.body)) > TUNE.toppleAngle) {
        o.toppled = true; o.broken = true;
        this.emit({ type: 'break', fx: 'smash', id: o.id, kind: o.kind, x: o.body.position.x, y: o.body.position.y, sev: 10 });
        this.addDamage(o, o.value, o.label, { big: true });
        this.moment('topple', { who: o });
      }
    }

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
    for (const r of this.objs) if (r.t.runner && (r.state === 'run' || r.state === 'notice')) moving = true;
    for (const r of this.objs) if (r.spray > 0) moving = true;
    if (this.collapse && this.stepN - this.collapse.step < 90) moving = true;
    this.quiet = moving ? 0 : this.quiet + 1;
    if ((this.stepN >= 90 && this.quiet >= 45) || this.stepN >= this.maxSteps) {
      this.done = true;
      this.emit({ type: 'done' });
    }
  }

  slip(r) {
    r.state = 'slip'; r.stateStep = this.stepN; r.slipped = true;
    Body.setInertia(r.body, r.inertia0);
    Body.setAngularVelocity(r.body, -r.dir * 0.05);
    this.say(r, 'Whoops!', true);
    this.emit({ type: 'slip', id: r.id });
    this.moment('slip', { who: r });
  }

  summary() {
    let h = 5381;
    const str = this.objs.map((o) => `${o.id}:${o.body.position.x.toFixed(4)},${o.body.position.y.toFixed(4)},${o.body.angle.toFixed(4)}`).join('|') + `|${this.damage}|${this.chain}`;
    for (let i = 0; i < str.length; i++) h = ((h * 33) ^ str.charCodeAt(i)) >>> 0;
    return {
      score: this.score(), damage: this.damage, chain: this.chain, mult: chainMult(this.chain), bonus: this.bonus,
      secrets: this.found.slice(), steps: this.stepN, hash: h.toString(16),
      broken: this.objs.filter((o) => o.broken || o.hit).map((o) => o.id).concat(this.collapse ? ['marquee'] : []),
      note: noteFor(this),
    };
  }
}

/* The one true line about where the chain stopped: the scene's first matching note. */
function noteFor(sim) {
  for (const n of sim.scene.notes || []) {
    let hit = false;
    try { hit = n.when(sim); } catch (e) { hit = false; }
    if (hit) return typeof n.text === 'function' ? n.text(sim) : n.text;
  }
  return 'Everything settled down again.';
}

function medalFor(scene, score) {
  const m = scene.medals;
  return score >= m.gold ? 'gold' : score >= m.silver ? 'silver' : score >= m.bronze ? 'bronze' : null;
}

/* Run a whole nudge headless — used by tests, replays and resuming a go */
function simulateNudge(scene, id, angleDeg, power) {
  const s = new Sim(scene);
  s.nudge(id, angleDeg, power);
  while (!s.done) s.step();
  return s.summary();
}
