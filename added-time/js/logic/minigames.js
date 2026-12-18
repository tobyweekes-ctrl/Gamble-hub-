/* Second-chance swipe games: penalty, darts, snooker.
   Rules side only. The result of a swipe is worked out here, with fixed steps and plain arithmetic
   (+ - * / and Math.sqrt, which every browser rounds the same way), so one swipe gives the same
   result on every phone. No trig, no Math.random, no clock. The view draws what this returns.

   A swipe is a list of points [x, y, ms] on a pad 1000 wide and 1333 tall (the canvas is always 3:4),
   whole numbers only, starting at ms 0. */
(function (root) {
  const PAD_W = 1000, PAD_H = 1333;
  const LIMIT = 6;                 // seconds to take the shot
  const LIMITS = { penalty: 6, darts: 6, snooker: 10 };   // snooker: line it up, then the power

  /* ---------------- swipe helpers ---------------- */
  function cleanSwipe(pts) {
    if (!Array.isArray(pts)) return null;
    const out = [];
    for (const p of pts.slice(0, 80)) {
      if (!Array.isArray(p) || p.length < 3) return null;
      const x = Math.round(+p[0]), y = Math.round(+p[1]), t = Math.round(+p[2]);
      if (!isFinite(x) || !isFinite(y) || !isFinite(t)) return null;
      out.push([Math.max(-500, Math.min(1500, x)), Math.max(-500, Math.min(1900, y)), Math.max(0, Math.min(10000, t))]);
    }
    if (out.length < 2) return null;
    const t0 = out[0][2];
    for (const p of out) p[2] -= t0;
    for (let i = 1; i < out.length; i++) if (out[i][2] < out[i - 1][2]) out[i][2] = out[i - 1][2];
    return out;
  }

  /* What a swipe means: the overall direction (chord), how fast it was going when let go, and how much it bowed. */
  function readSwipe(pts) {
    const a = pts[0], b = pts[pts.length - 1];
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const len = Math.sqrt(dx * dx + dy * dy);
    // speed over the last 110 ms of the stroke
    let k = pts.length - 1;
    while (k > 0 && b[2] - pts[k - 1][2] <= 110) k--;
    if (k === pts.length - 1 && k > 0) k--;
    const c = pts[k];
    let path = 0;
    for (let i = k + 1; i < pts.length; i++) { const ex = pts[i][0] - pts[i - 1][0], ey = pts[i][1] - pts[i - 1][1]; path += Math.sqrt(ex * ex + ey * ey); }
    const dt = Math.max(16, b[2] - c[2]);
    const speed = path / dt;                       // pad units per ms
    // bow: the furthest point from the chord, signed (+ = bulges to the right of the direction of travel)
    let bow = 0;
    if (len > 1) {
      for (const p of pts) {
        const px = p[0] - a[0], py = p[1] - a[1];
        const cross = (dx * py - dy * px) / len;  // >0 left of travel in screen coords (y down)
        if (Math.abs(cross) > Math.abs(bow)) bow = cross;
      }
    }
    return { dx, dy, len, speed, bow: len > 1 ? -bow / len : 0, dur: b[2] };
  }

  /* ---------------- penalty ---------------- */
  // Metres. Ball on the spot at z = 0, goal line at z = 11. Camera behind the ball.
  const PEN = { goalZ: 11, postX: 3.66, barY: 2.44, r: 0.11, camZ: -3.2, camY: 1.25, f: 1824, hy: 500, cx: 500 };
  function penProject(x, y, z) {
    const d = z - PEN.camZ;
    return [PEN.cx + PEN.f * x / d, PEN.hy - PEN.f * (y - PEN.camY) / d, PEN.f / d];
  }
  // where the ball sits on screen, and how a screen slope maps to the goal line
  const PEN_BALL = penProject(0, PEN.r, 0);
  const PEN_LINE = penProject(0, 0, PEN.goalZ);

  function penSetup(r) {
    // the keeper changes every time: where he stands, which way he goes, how quick and how big
    const g = r();
    const guess = g < 0.4 ? -1 : g < 0.8 ? 1 : 0;
    return {
      kind: 'penalty',
      kx: Math.round((r() - 0.5) * 100) / 100,             // -0.5 .. 0.5 m off centre
      guess,
      react: Math.round((0.19 + r() * 0.1) * 1000) / 1000,
      dive: Math.round((3.9 + r() * 1.1) * 100) / 100,      // m/s across
      reach: Math.round((0.95 + r() * 0.2) * 100) / 100,
      kit: Math.floor(r() * 4)
    };
  }

  function penShot(sw) {
    const up = -sw.dy;
    if (up < 40 || sw.len < 60) return null;               // not a shot at goal
    const slope = Math.max(-1.6, Math.min(1.6, sw.dx / up));
    // the swipe direction points at a spot on the goal line, as drawn
    const gx = slope * (PEN_BALL[1] - PEN_LINE[1]) / PEN_LINE[2];
    const p = Math.max(0.12, Math.min(1.7, sw.speed * up / sw.len / 4));   // the forward part of the flick
    const S = 13 + 15 * p;                                  // m/s
    const vz = S;
    const t = PEN.goalZ / vz;
    // power sets the height it arrives at: soft along the ground, too hard over the bar
    const h = -0.25 + 3.4 * (p - 0.3);
    const vy = (h - PEN.r + 4.9 * t * t) / t;
    const bow = Math.max(-0.45, Math.min(0.45, sw.bow));
    // a curled swipe starts out wider and bends back in late
    const vx = gx / t + bow * 0.55 * S * 0.45;
    const ax = -2 * (bow * 0.55 * S * 0.45) / t * 0.85;
    return { vx, vy, vz, ax, p, S };
  }

  function penSimulate(par, pts) {
    const sw = pts ? readSwipe(pts) : null;
    const sh = sw && penShot(sw);
    const frames = [];
    // The keeper leans his guessed way, then after his reaction time goes for where the ball looks
    // to be going (he reads the strike, not the curl), as fast as he can, up to a full-stretch dive.
    const read = sh ? (sh.vx * (PEN.goalZ / sh.vz)) : 0;
    const keeperAt = t => {
      const lean = par.guess * par.dive * 0.35 * Math.min(t, par.react);
      let x = par.kx + lean;
      if (t > par.react) {
        const off = read - par.kx, arm = Math.min(Math.abs(off), 0.8 * par.reach);
        const want = par.kx + Math.max(-2.3, Math.min(2.3, off - (off > 0 ? arm : -arm)));
        const step = par.dive * (t - par.react);
        x = want > x ? Math.min(want, x + step) : Math.max(want, x - step);
      }
      return x;
    };
    if (!sh) return { kind: 'penalty', hit: false, outcome: 'scuff', close: false, frames: [[0, PEN.r, 0, par.kx]], cross: null, power: 0, why: 'Barely touched it.' };
    let x = 0, y = PEN.r, z = 0, vx = sh.vx, vy = sh.vy, vz = sh.vz;
    const dt = 1 / 240;
    let t = 0, cross = null, outcome = null, close = false, near = 9;
    for (let i = 0; i < 240 * 3 && !cross; i++) {
      vx += sh.ax * dt; vy -= 9.8 * dt;
      vz -= vz * 0.06 * dt; vx -= vx * 0.06 * dt;
      x += vx * dt; y += vy * dt; z += vz * dt; t += dt;
      if (y < PEN.r) { y = PEN.r; vy = -vy * 0.45; vz *= 0.97; vx *= 0.97; }
      if (i % 4 === 3) frames.push([x, y, z, keeperAt(t)]);
      if (z >= PEN.goalZ) cross = { x, y, t };
    }
    if (!cross) return { kind: 'penalty', hit: false, outcome: 'short', close: false, frames, cross: null, power: sh.p, why: 'Didn\u2019t reach.' };
    const ax = Math.abs(cross.x), r = PEN.r;
    // the keeper: a body from his feet out to his hands, at the moment the ball arrives
    const kc = keeperAt(cross.t);
    const moved = kc - par.kx, diving = Math.abs(read - par.kx) > 0.55, dirn = (diving ? read - par.kx : moved) > 0 ? 1 : -1;
    const span = Math.min(1, Math.abs(moved) / 2.3);
    const readY = sh.vy * (PEN.goalZ / sh.vz) - 4.9 * (PEN.goalZ / sh.vz) * (PEN.goalZ / sh.vz) + PEN.r;
    const handX = kc + (diving ? dirn * 0.8 * par.reach : 0), handY = diving ? Math.max(0.25, Math.min(2.05 - 0.95 * span, readY)) : 2.25 * par.reach;
    const footX = par.kx + (diving ? dirn * 0.3 * span : 0), footY = 0.1;
    // distance from the ball to the body segment, and to the other arm when standing tall
    const seg = (px, py, x1, y1, x2, y2) => {
      const ux = x2 - x1, uy = y2 - y1, L = ux * ux + uy * uy;
      let u = L > 0 ? ((px - x1) * ux + (py - y1) * uy) / L : 0; u = Math.max(0, Math.min(1, u));
      const qx = x1 + u * ux - px, qy = y1 + u * uy - py; return Math.sqrt(qx * qx + qy * qy);
    };
    let kd = seg(cross.x, cross.y, footX, footY, handX, handY);
    if (!diving) kd = Math.min(kd, seg(cross.x, cross.y, kc - 0.75 * par.reach, 1.7, kc + 0.75 * par.reach, 1.7));
    const grab = (diving ? 0.3 : 0.3) * par.reach - Math.max(0, sh.S - 24) * 0.008;   // a hard shot can beat a hand
    const inside = ax < PEN.postX - r && cross.y < PEN.barY - r;
    const postGap = Math.abs(ax - PEN.postX), barGap = Math.abs(cross.y - PEN.barY);
    let why = '';
    if (ax <= PEN.postX + r && cross.y <= PEN.barY + r && kd < grab) { outcome = 'saved'; close = kd > grab - 0.1; why = close ? 'Fingertips.' : 'Keeper\u2019s got it.'; }
    else if (inside) { outcome = 'goal'; close = kd < grab + 0.35 || postGap < 0.4 || barGap < 0.3; why = close ? 'Squeezed in.' : 'Top bins.'; }
    else if (postGap <= r && cross.y < PEN.barY + r) {
      // off the post: in if it was more inside than out
      outcome = ax < PEN.postX - 0.02 ? 'postin' : 'post'; close = true; why = outcome === 'postin' ? 'In off the post!' : 'Off the post.';
    } else if (barGap <= r && ax < PEN.postX + r) { outcome = cross.y < PEN.barY - 0.02 ? 'postin' : 'bar'; close = true; why = outcome === 'postin' ? 'In off the bar!' : 'Off the bar.'; }
    else if (cross.y > PEN.barY) { outcome = 'over'; close = cross.y < PEN.barY + 0.45; why = sh.p > 1.15 ? 'Too much on it. Row Z.' : 'Over.'; }
    else { outcome = 'wide'; close = ax < PEN.postX + 0.5; why = 'Wide.'; }
    near = kd;
    const hit = outcome === 'goal' || outcome === 'postin';
    // a few frames after the line so the view can show the net, the save or the rebound
    let fx = cross.x, fy = cross.y, fz = PEN.goalZ, fvx = vx, fvy = vy, fvz = vz;
    for (let i = 0; i < 36; i++) {
      const tt = cross.t + (i + 1) / 60;
      if (hit) { fvz *= 0.8; fvx *= 0.85; fvy = fvy * 0.85 - 0.08; fx += fvx / 60; fy = Math.max(PEN.r, fy + fvy / 60); fz = Math.min(PEN.goalZ + 1.6, fz + fvz / 60); }
      else if (outcome === 'saved') { fvz = -Math.abs(fvz) * 0.25; fvx = (cross.x - handX) * 6 + dirn * 2; fx += fvx / 60; fz += fvz / 60; fy = Math.max(PEN.r, fy + (fvy -= 0.16) / 60); }
      else if (outcome === 'post' || outcome === 'bar') { fvz = -Math.abs(fvz) * 0.35; fx += (cross.x > 0 ? -1 : 1) * 3 / 60; fz += fvz / 60; fy = Math.max(PEN.r, fy + (fvy = fvy * 0.9 - 0.16) / 60); }
      else { fx += fvx / 60; fy += fvy / 60; fz += fvz / 60; }
      frames.push([fx, fy, fz, keeperAt(tt)]);
    }
    return { kind: 'penalty', hit, outcome, close, frames, cross, power: sh.p, near, keeper: { handX, handY, footX, kc, diving, span, dirn }, why };
  }

  /* ---------------- darts ---------------- */
  // Millimetres on the board face; the board centre is 1730 mm up, 2370 mm away. Throw from 1550 mm up.
  const DART = { dist: 2370, boardY: 1730, throwY: 1600, camZ: -620, camY: 1650, f: 3900, hy: 560, cx: 500 };
  const RINGS = { bull: 6.35, outer: 15.9, trebleIn: 99, trebleOut: 107, doubleIn: 162, doubleOut: 170 };
  const NUMBERS = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
  // unit vectors for the 20 segment edges, clockwise from 9 degrees left of straight up (written out, not computed)
  const EDGE = [[-0.156434, 0.987688], [0.156434, 0.987688], [0.453990, 0.891007], [0.707107, 0.707107], [0.891007, 0.453990],
    [0.987688, 0.156434], [0.987688, -0.156434], [0.891007, -0.453990], [0.707107, -0.707107], [0.453990, -0.891007],
    [0.156434, -0.987688], [-0.156434, -0.987688], [-0.453990, -0.891007], [-0.707107, -0.707107], [-0.891007, -0.453990],
    [-0.987688, -0.156434], [-0.987688, 0.156434], [-0.891007, 0.453990], [-0.707107, 0.707107], [-0.453990, 0.891007]];
  function dartProject(x, y, z) {
    const d = z - DART.camZ;
    return [DART.cx + DART.f * x / d, DART.hy - DART.f * (y - DART.camY) / d, DART.f / d];
  }
  /* Which segment (0..19, index into NUMBERS) a point on the board is in; x right, y up, mm from the centre. */
  function segmentOf(x, y) {
    for (let i = 0; i < 20; i++) {
      const a = EDGE[i], b = EDGE[(i + 1) % 20];
      // inside the wedge from edge a clockwise to edge b
      if (a[0] * y - a[1] * x <= 0 && b[0] * y - b[1] * x > 0) return i;
    }
    return 0;
  }
  function scoreAt(x, y) {
    const d = Math.sqrt(x * x + y * y);
    if (d <= RINGS.bull) return { ring: 'bull', seg: -1, mult: 2, n: 25, d };
    if (d <= RINGS.outer) return { ring: 'outer', seg: -1, mult: 1, n: 25, d };
    if (d > RINGS.doubleOut) return { ring: 'off', seg: -1, mult: 0, n: 0, d };
    const seg = segmentOf(x, y);
    const ring = d >= RINGS.doubleIn ? 'double' : d >= RINGS.trebleIn && d <= RINGS.trebleOut ? 'treble' : 'single';
    return { ring, seg, mult: ring === 'double' ? 2 : ring === 'treble' ? 3 : 1, n: NUMBERS[seg], d };
  }
  // the targets: a whole number (any ring of it), or the bull's eye with its outer ring; sized so the board does the work
  function dartSetup(r) {
    const roll = r();
    const seg = Math.floor(r() * 20);
    // three numbers side by side (any ring of them), or the bull and a little round it
    const segs = [(seg + 19) % 20, seg, (seg + 1) % 20];
    const target = roll < 0.75 ? { type: 'bed', seg, segs, label: NUMBERS[segs[0]] + ', ' + NUMBERS[seg] + ' or ' + NUMBERS[segs[2]] } : { type: 'bullring', r: 40, label: 'the bull' };
    return { kind: 'darts', target, sway: Math.round((r() - 0.5) * 40) / 1000, flight: Math.floor(r() * 4) };
  }
  function inTarget(tg, sc) {
    if (tg.type === 'bed') return tg.segs.includes(sc.seg) && sc.ring !== 'off' && sc.d > RINGS.outer;
    if (tg.type === 'bullring') return sc.d <= tg.r;   // bull, outer bull, and a little of the board round them
    return false;
  }
  /* Where a dart goes: where you let go of the flick, on the board as drawn. A flick that's too soft drops,
     one that's flung far too hard flies a little high, and a bowed flick drifts sideways. That's all,
     so the aim is in your hands, not in guessing a speed. */
  function boardFromPad(px, py) {
    const c = dartProject(0, DART.boardY, DART.dist);
    return [(px - c[0]) / c[2], (c[1] - py) / c[2]];          // mm right, mm up from the bull
  }
  function dartShot(sw, par, pts) {
    const up = -sw.dy;
    if (up < 40 || sw.len < 60) return null;
    const p = Math.max(0.1, Math.min(2.2, sw.speed * up / sw.len / 2.4));
    const end = pts[pts.length - 1], aim = boardFromPad(end[0], end[1]);
    let lx = aim[0], ly = aim[1];
    if (p < 0.4) ly -= (0.4 - p) * 900;                         // soft: it dips
    if (p > 2.0) ly += (p - 2.0) * 250;                         // properly flung: it rises a touch
    lx += Math.max(-0.4, Math.min(0.4, sw.bow)) * 90 + (par.sway || 0) * 600 * (p - 0.9);
    const vz = 6800 + 2600 * Math.min(1.5, p), t = DART.dist / vz;
    const vy = (DART.boardY + ly - DART.throwY + 4900 * t * t) / t;
    return { vx: lx / t, vy, vz, p, t };
  }
  function dartSimulate(par, pts) {
    const sw = pts ? readSwipe(pts) : null;
    const sh = sw && dartShot(sw, par, pts);
    if (!sh) return { kind: 'darts', hit: false, outcome: 'drop', close: false, frames: [[0, DART.throwY, 0]], land: null, why: 'Dropped it.' };
    let x = 0, y = DART.throwY, z = 0, vy = sh.vy, t = 0;
    const dt = 1 / 480, frames = [];
    let i = 0;
    while (z < DART.dist && y > 0 && i < 4000) {
      vy -= 9800 * dt; x += sh.vx * dt; y += vy * dt; z += sh.vz * dt; t += dt; i++;
      if (i % 8 === 0) frames.push([x, y, z]);
    }
    const bx = x, by = y - DART.boardY;
    frames.push([x, y, Math.min(z, DART.dist)]);
    const sc = scoreAt(bx, by);
    const hit = z >= DART.dist && inTarget(par.target, sc);
    // how near: distance to the target's edge (rough), for slow motion
    let close = false, why;
    if (sc.ring === 'off') { why = by < -170 ? (sh.p < 0.4 ? 'Too soft. It dropped.' : 'Low.') : by > 170 ? (sh.p > 2.1 ? 'Too hard. Over the top.' : 'High.') : 'Off the board.'; close = sc.d < 200; }
    else if (hit) { why = sc.ring === 'treble' ? 'Treble! In.' : sc.ring === 'double' ? 'Double! In.' : sc.ring === 'bull' ? 'Bull!' : 'In the bed.'; }
    else why = sc.n === 25 ? 'Bull, wrong target.' : 'Hit the ' + sc.n + '.';
    if (par.target.type === 'bed' && sc.ring !== 'off') {
      const a = EDGE[par.target.segs[0]], b = EDGE[(par.target.segs[2] + 1) % 20];
      const da = Math.abs(a[0] * by - a[1] * bx), db = Math.abs(b[0] * by - b[1] * bx);
      if (Math.min(da, db) < 9 || sc.d > 155 || sc.d < 24) close = true;
    } else if (par.target.type === 'bullring' && Math.abs(sc.d - par.target.r) < 12) close = true;
    return { kind: 'darts', hit, outcome: hit ? 'in' : sc.ring === 'off' ? 'off' : 'out', close, frames, land: { x: bx, y: by }, score: sc, power: sh.p, why };
  }

  /* ---------------- snooker ---------------- */
  // Millimetres, table seen from above: x across (0..1778), y along (0..3569), the baulk end at y = 0.
  // a short table that fits the screen whole, so you see every bounce; pockets a little generous
  const SNK = { W: 1778, L: 1986, R: 26.25, pocketR: 50, jawR: 9, mouthC: 62, mouthM: 62 };
  const POCKETS = [
    { x: 0, y: 0, corner: true }, { x: SNK.W, y: 0, corner: true },
    { x: 0, y: SNK.L / 2, corner: false }, { x: SNK.W, y: SNK.L / 2, corner: false },
    { x: 0, y: SNK.L, corner: true }, { x: SNK.W, y: SNK.L, corner: true }
  ];
  // jaws: two small round knuckles either side of each pocket mouth; a ball clipping one rattles
  const JAWS = [];
  for (const p of POCKETS) {
    if (p.corner) {
      const sx = p.x === 0 ? 1 : -1, sy = p.y === 0 ? 1 : -1, m = SNK.mouthC + 30;
      JAWS.push({ x: p.x + sx * m, y: p.y + sy * 6 }, { x: p.x + sx * 6, y: p.y + sy * m });
    } else {
      const sx = p.x === 0 ? 1 : -1;
      JAWS.push({ x: p.x + sx * 4, y: p.y - SNK.mouthM - 8 }, { x: p.x + sx * 4, y: p.y + SNK.mouthM + 8 });
    }
  }
  function nearPocket(x, y) {
    for (const p of POCKETS) {
      if (p.corner) { if (Math.abs(x - p.x) < 100 && Math.abs(y - p.y) < 100 && Math.abs(x - p.x) + Math.abs(y - p.y) < 135) return p; }
      else if (Math.abs(x - p.x) < 40 && Math.abs(y - p.y) < SNK.mouthM + 10) return p;
    }
    return null;
  }
  function potted(x, y) {
    for (const p of POCKETS) {
      const dx = x - p.x, dy = y - p.y;
      if (p.corner ? dx * dx + dy * dy < 64 * 64 : (dx * dx < 30 * 30 && dy * dy < 60 * 60)) return p;
    }
    return null;
  }

  /* The shot: you're snookered. A colour sits in the way, so the white has to come off a cushion to reach
     the red and put it in the marked pocket. Hit the colour first and it's a foul.
     Seen from above, the baulk half of the table. You line it up, then pick the power.
     The shot travels as two points: [500 + 1000*dx, 700 + 1000*dy, 0] the aim, [1000*power, 0, 1] the power. */
  const SNKPAD = { x0: 55.5, y0: 172, s: 0.5 };                // table mm -> pad units (top-down view)
  const toPad = (x, y) => [SNKPAD.x0 + x * SNKPAD.s, SNKPAD.y0 + y * SNKPAD.s];
  const fromPad = (px, py) => [(px - SNKPAD.x0) / SNKPAD.s, (py - SNKPAD.y0) / SNKPAD.s];
  const COLOURS = ['yellow', 'green', 'brown', 'blue', 'pink', 'black'];
  const SNK_LINES = new WeakMap();      // table -> aims known to pot it (kept here, never sent to a phone)
  function snkSetup(r) {
    const R = SNK.R, H = SNK.L;
    for (let tries = 0; tries < 400; tries++) {
      const pi = Math.floor(r() * 6), P = POCKETS[pi];
      // the red: 180 to 480 mm out from the pocket, on a line the pocket will take
      const dist = 180 + r() * 300;
      let ux, uy;
      if (P.corner) { const a = 0.25 + r() * 0.5; ux = P.x === 0 ? a : -a; uy = (P.y === 0 ? 1 : -1) * (1 - Math.abs(ux) * 0.6); }
      else { ux = P.x === 0 ? 1 : -1; uy = (r() - 0.5) * 0.9; }
      let ul = Math.sqrt(ux * ux + uy * uy); ux /= ul; uy /= ul;
      const ox = P.x + ux * dist, oy = P.y + uy * dist;
      if (ox < 90 || ox > SNK.W - 90 || oy < 90 || oy > H - 90) continue;
      // the white: well away, somewhere in the half
      const cx = 140 + r() * (SNK.W - 280), cy = 160 + r() * (H - 320);
      const dx = ox - cx, dy = oy - cy, dd = Math.sqrt(dx * dx + dy * dy);
      if (dd < 600) continue;
      // the colour: on the straight line from the white to the red, a little off dead centre
      const f = 0.4 + r() * 0.25, off = (r() - 0.5) * 18;
      const bx = cx + dx * f - dy / dd * off, by = cy + dy * f + dx / dd * off;
      const par = { kind: 'snooker', cue: [Math.round(cx), Math.round(cy)], obj: [Math.round(ox), Math.round(oy)], block: [Math.round(bx), Math.round(by)], col: COLOURS[Math.floor(r() * 6)], pocket: pi };
      // fair but not easy: a few lines pot it at a sensible weight, and the straight line doesn't
      // (each try is capped, so a table that won't work is dropped quickly; the lines found are kept for the computer players)
      const cands = snkRanked(par);
      if (cands.length < 5) continue;
      const hits = [];
      for (let k = 0; k < cands.length && k < 24 && hits.length < 5; k++) {
        const a = cands[k];
        if (snkSimulate(par, snkPts(Math.cos(a), Math.sin(a), 0.55), true).hit) hits.push(a);
      }
      if (hits.length >= 5) { SNK_LINES.set(par, hits); return par; }
    }
    return { kind: 'snooker', cue: [900, 1500], obj: [300, 260], block: [640, 900], col: 'blue', pocket: 0 };
  }
  /* Aims worth trying: off a cushion (with the cushion's 0.75 bounce) to somewhere near the red. Cheap geometry first. */
  function snkCandidates(par) {
    const out = [];
    for (let k = 0; k < 1440; k++) {
      const a = k / 1440 * 6.2831853, g = snkGuide(par, Math.cos(a), Math.sin(a));
      if (!g.bounce || !g.ghost) continue;
      const dx = g.ghost[0] - par.obj[0], dy = g.ghost[1] - par.obj[1];
      if (dx * dx + dy * dy < 4 * SNK.R * SNK.R + 400) out.push(a);           // the bounce line meets the red
    }
    return out;
  }
  /* The same aims, best first: those that send the red (along the line of centres) closest to straight at the pocket. */
  function snkRanked(par) {
    const P = POCKETS[par.pocket], px = P.x - par.obj[0], py = P.y - par.obj[1], pl = Math.sqrt(px * px + py * py) || 1;
    return snkCandidates(par).map(a => {
      const g = snkGuide(par, Math.cos(a), Math.sin(a));
      if (!g.red) return [a, 9];
      const ux = g.red[1][0] - par.obj[0], uy = g.red[1][1] - par.obj[1], ul = Math.sqrt(ux * ux + uy * uy) || 1;
      return [a, 1 - (ux * px + uy * py) / (ul * pl)];
    }).filter(x => x[1] < 0.02).sort((x, y) => x[1] - y[1]).map(x => x[0]);
  }
  function snkPts(dx, dy, power) { return [[Math.round(500 + 1000 * dx), Math.round(700 + 1000 * dy), 0], [Math.round(1000 * power), 0, 1]]; }
  function snkShot(par, pts) {
    if (!pts || pts.length < 2) return null;
    let fx = (pts[0][0] - 500) / 1000, fy = (pts[0][1] - 700) / 1000;
    const fd = Math.sqrt(fx * fx + fy * fy); if (fd < 0.2) return null;
    fx /= fd; fy /= fd;
    const power = Math.max(0, Math.min(1, pts[1][0] / 1000));
    if (power < 0.03) return null;
    return { fx, fy, power, speed: 600 + power * 3600 };     // mm/s
  }
  /* What the aim line shows while lining up: from the white to the first cushion or ball, and a short way after. */
  function snkRay(par, x, y, fx, fy) {
    const R = SNK.R;
    let best = 1e9, ghost = null, ball = null;
    for (const b of [par.obj, par.block]) {
      if (!b) continue;
      const ox = b[0] - x, oy = b[1] - y, along = ox * fx + oy * fy, perp = Math.abs(ox * fy - oy * fx);
      if (along > 0 && perp < 2 * R) { const d = along - Math.sqrt(4 * R * R - perp * perp); if (d > 1 && d < best) { best = d; ghost = [x + fx * d, y + fy * d]; ball = b; } }
    }
    let wall = 1e9, side = 0;
    if (fx > 1e-9) { const d = (SNK.W - R - x) / fx; if (d < wall) { wall = d; side = 1; } }
    if (fx < -1e-9) { const d = (R - x) / fx; if (d < wall) { wall = d; side = 1; } }
    if (fy > 1e-9) { const d = (SNK.L - R - y) / fy; if (d < wall) { wall = d; side = 2; } }
    if (fy < -1e-9) { const d = (R - y) / fy; if (d < wall) { wall = d; side = 2; } }
    if (best < wall) return { end: ghost, ghost, ball };
    const end = [x + fx * wall, y + fy * wall];
    return { end, side, pocket: !!nearPocket(end[0] + (side === 1 ? (fx > 0 ? R : -R) : 0), end[1] + (side === 2 ? (fy > 0 ? R : -R) : 0)) };
  }
  function snkGuide(par, fx, fy) {
    // the white's path: to the first ball, or off one cushion (as it really comes off: the cushion keeps
    // 0.75 of the pace across it) and on to the next thing it meets
    // and when it reaches the red, which way the red goes (along the line of centres)
    const redGoes = h => {
      if (!h.ghost || h.ball !== par.obj) return null;
      let ux = par.obj[0] - h.ghost[0], uy = par.obj[1] - h.ghost[1]; const ul = Math.sqrt(ux * ux + uy * uy) || 1; ux /= ul; uy /= ul;
      return [par.obj, [par.obj[0] + ux * 520, par.obj[1] + uy * 520]];
    };
    const a = snkRay(par, par.cue[0], par.cue[1], fx, fy);
    if (a.ghost) return { pts: [par.cue, a.end], ghost: a.ghost, bounce: false, red: redGoes(a) };
    if (a.pocket) return { pts: [par.cue, a.end], ghost: null, bounce: false, red: null, pocket: true };
    let rx = a.side === 1 ? -fx * 0.75 : fx, ry = a.side === 2 ? -fy * 0.75 : fy;
    const rl = Math.sqrt(rx * rx + ry * ry); rx /= rl; ry /= rl;
    const b = snkRay(par, a.end[0], a.end[1], rx, ry);
    return { pts: [par.cue, a.end, b.end], ghost: b.ghost || null, bounce: true, red: redGoes(b) };
  }
  const nearEdge = b => b.x < 160 || b.x > SNK.W - 160 || b.y < 160 || b.y > SNK.L - 160;   // jaws are only here (corners and the middle pockets on the long sides)
  function snkSimulate(par, pts, quick) {
    const sh = snkShot(par, pts);
    const balls = [{ x: par.cue[0], y: par.cue[1], vx: 0, vy: 0, in: null }, { x: par.obj[0], y: par.obj[1], vx: 0, vy: 0, in: null }];
    if (par.block) balls.push({ x: par.block[0], y: par.block[1], vx: 0, vy: 0, in: null });
    const snap = () => { const f = []; for (const b of balls) f.push(Math.round(b.x), Math.round(b.y), b.in ? 1 : 0); return f; };
    if (!sh) return { kind: 'snooker', hit: false, outcome: 'nothing', close: false, frames: [snap()], why: 'Never struck it.', key: 0 };
    balls[0].vx = sh.fx * sh.speed; balls[0].vy = sh.fy * sh.speed;
    const R = SNK.R, dt = 1 / 600, frames = [];
    let first = null, cushionsFirst = 0, rattle = 0, keyPot = null, keyJaw = null, keyNear = null, nearD = 1e9;
    const TP = POCKETS[par.pocket];
    for (let i = 0; i < 600 * 9; i++) {
      for (const b of balls) {
        if (b.in) continue;
        const sp = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
        if (sp > 0) { const ns = Math.max(0, sp - 520 * dt); b.vx *= ns / sp; b.vy *= ns / sp; }
        b.x += b.vx * dt; b.y += b.vy * dt;
        if (nearEdge(b)) for (const j of JAWS) {
          const jx = b.x - j.x, jy = b.y - j.y, m = R + SNK.jawR;
          if (jx > m || jx < -m || jy > m || jy < -m) continue;
          const jd = Math.sqrt(jx * jx + jy * jy);
          if (jd < m && jd > 0) {
            const nx = jx / jd, ny = jy / jd, vn = b.vx * nx + b.vy * ny;
            if (vn < 0) { b.vx -= 1.6 * vn * nx; b.vy -= 1.6 * vn * ny; if (b === balls[1]) { rattle++; if (keyJaw == null) keyJaw = frames.length; } }
            b.x = j.x + nx * m; b.y = j.y + ny * m;
          }
        }
        const pk = potted(b.x, b.y);
        if (pk) { b.in = pk; b.vx = 0; b.vy = 0; if (b === balls[1] && keyPot == null) keyPot = frames.length; continue; }
        if (!nearPocket(b.x, b.y)) {
          let bounced = false;
          if (b.x < R) { b.x = R; b.vx = -b.vx * 0.75; bounced = true; }
          if (b.x > SNK.W - R) { b.x = SNK.W - R; b.vx = -b.vx * 0.75; bounced = true; }
          if (b.y < R) { b.y = R; b.vy = -b.vy * 0.75; bounced = true; }
          if (b.y > SNK.L - R) { b.y = SNK.L - R; b.vy = -b.vy * 0.75; bounced = true; }
          if (bounced && b === balls[0] && !first) cushionsFirst++;
        } else if (b.x < -30 || b.x > SNK.W + 30 || b.y < -30 || b.y > SNK.L + 30) { b.in = nearPocket(b.x, b.y) || POCKETS[0]; b.vx = b.vy = 0; }
      }
      for (let a = 0; a < balls.length; a++) for (let c = a + 1; c < balls.length; c++) {
        const A = balls[a], B = balls[c]; if (A.in || B.in) continue;
        const dx = B.x - A.x, dy = B.y - A.y, d = Math.sqrt(dx * dx + dy * dy);
        if (d < 2 * R && d > 0) {
          const nx = dx / d, ny = dy / d, rel = (A.vx - B.vx) * nx + (A.vy - B.vy) * ny;
          if (rel > 0) { const k = rel * 0.97; A.vx -= k * nx; A.vy -= k * ny; B.vx += k * nx; B.vy += k * ny; if (a === 0 && !first) first = c === 1 ? 'red' : 'colour'; }
          const push = (2 * R - d) / 2; A.x -= nx * push; A.y -= ny * push; B.x += nx * push; B.y += ny * push;
        }
      }
      const B = balls[1];
      if (!B.in) { const nd = (B.x - TP.x) * (B.x - TP.x) + (B.y - TP.y) * (B.y - TP.y); if (nd < nearD) { nearD = nd; keyNear = frames.length; } }
      if (i % 10 === 0) frames.push(snap());
      if (i > 30 && !balls.some(b => !b.in && (b.vx * b.vx + b.vy * b.vy) > 1)) break;
      if (quick && (first === 'colour' || (B.in && !balls[0].in && balls[0].vx * balls[0].vx + balls[0].vy * balls[0].vy < 250000))) break;   // decided, for a quick look only
    }
    frames.push(snap());
    const A = balls[0], B = balls[1], P = POCKETS[par.pocket];
    const left = Math.sqrt((B.x - P.x) * (B.x - P.x) + (B.y - P.y) * (B.y - P.y));
    let outcome, why, close = false, hit = false;
    if (first === 'colour') { outcome = 'foul'; why = 'Hit the ' + (par.col || 'colour') + ' first. Foul.'; close = !!B.in; }
    else if (!first) { outcome = 'missed'; why = sh.power < 0.45 && !A.in ? 'Not enough on it. It stopped short.' : cushionsFirst ? 'Off the cushion... and missed the red.' : 'Missed the red altogether.'; }
    else if (B.in === P && !A.in) { hit = true; outcome = rattle ? 'rattlein' : 'potted'; why = rattle ? 'Rattled... and in!' : cushionsFirst ? 'Off the cushion and in. Lovely.' : 'Potted.'; close = rattle > 0; }
    else if (B.in && A.in) { outcome = 'inoff'; why = 'Potted, but the white went in too.'; close = true; }
    else if (B.in) { outcome = 'wrongpocket'; why = 'In, but the wrong pocket.'; close = true; }
    else if (rattle) { outcome = 'rattle'; why = 'Rattled in the jaws. Stayed out.'; close = true; }
    else { outcome = 'out'; why = left < 160 ? (sh.power < 0.3 ? 'Not enough on it.' : 'Just wide.') : 'Nowhere near.'; close = left < 160; }
    const key = Math.min(frames.length - 1, keyPot != null ? keyPot : keyJaw != null ? keyJaw + 4 : keyNear != null ? keyNear : frames.length - 1);
    return { kind: 'snooker', hit, outcome, close, frames, why, key, shot: { fx: sh.fx, fy: sh.fy, power: sh.power } };
  }

  /* ---------------- one entry point ---------------- */
  const KINDS = ['penalty', 'darts', 'snooker'];
  function setup(kind, r) { return kind === 'darts' ? dartSetup(r) : kind === 'snooker' ? snkSetup(r) : penSetup(r); }
  function simulate(par, pts) {
    const sw = pts == null ? null : cleanSwipe(pts);
    return par.kind === 'darts' ? dartSimulate(par, sw) : par.kind === 'snooker' ? snkSimulate(par, sw) : penSimulate(par, sw);
  }

  /* A computer player (or the Sub) has a go: the swipe a person would make for a good shot, plus wobble.
     skill 0..1: 1 shoots like a practised player, 0 like a first-timer. */
  function flick(slope, speed, r) {
    const up = 380 + Math.floor(r() * 200), dur = Math.max(40, Math.round(up / Math.max(0.3, speed))), pts = [];
    for (let k = 0; k <= 8; k++) { const u = k / 8; pts.push([Math.round(500 + slope * up * u), Math.round(1180 - up * u), Math.round(dur * u)]); }
    return pts;
  }
  function botSwipe(par, r, skill) {
    const sk = Math.max(0, Math.min(1, skill == null ? 0.5 : skill));
    const g = () => (r() + r() + r() + r() - 2) * 1.73;
    if (par.kind === 'penalty') {
      const side = r() < 0.5 ? -1 : 1;
      const gx = side * (2.1 + 0.8 * r()) + g() * (1.7 - 1.15 * sk);
      const h = 0.7 + r() * 1.3 + g() * (0.95 - 0.65 * sk);
      const slope = gx * PEN_LINE[2] / (PEN_BALL[1] - PEN_LINE[1]);
      return flick(slope, 4 * ((h + 0.25) / 3.4 + 0.3), r);
    }
    if (par.kind === 'darts') {
      let ax = 0, ay = 0;
      if (par.target.type === 'bed') { const e1 = EDGE[par.target.seg], e2 = EDGE[(par.target.seg + 1) % 20]; const mx = e1[0] + e2[0], my = e1[1] + e2[1], m = Math.sqrt(mx * mx + my * my); ax = mx / m * 133; ay = my / m * 133; }
      ax += g() * (52 - 34 * sk); ay += g() * (58 - 38 * sk);
      const c = dartProject(0, DART.boardY, DART.dist), ex = Math.round(c[0] + ax * c[2]), ey = Math.round(c[1] - ay * c[2]);
      const sx = 500 + Math.round(g() * 30), sy = 1250, n = 8, dur = 150 + Math.floor(r() * 60), pts = [];
      for (let k = 0; k <= n; k++) { const u = k / n; pts.push([Math.round(sx + (ex - sx) * u), Math.round(sy + (ey - sy) * u), Math.round(dur * u)]); }
      return pts;
    }
    // snooker: find the lines that pot it, take one, and miss it by a bit
    let hits = SNK_LINES.get(par);
    if (!hits) {                                   // a table set up elsewhere: find some lines, but not all of them
      const c = snkRanked(par); hits = [];
      for (let k = 0; k < c.length && k < 24 && hits.length < 5; k++) if (snkSimulate(par, snkPts(Math.cos(c[k]), Math.sin(c[k]), 0.55), true).hit) hits.push(c[k]);
      SNK_LINES.set(par, hits);
    }
    const a = (hits.length ? hits[Math.floor(r() * hits.length)] : r() * 6.28) + g() * (0.006 - 0.0042 * sk);
    return snkPts(Math.cos(a), Math.sin(a), Math.max(0.15, Math.min(1, 0.55 + g() * (0.22 - 0.12 * sk))));
  }

  const api = { PAD_W, PAD_H, LIMIT, LIMITS, KINDS, SNKPAD, toPad, fromPad, snkPts, snkGuide, boardFromPad, PEN, DART, SNK, POCKETS, JAWS, RINGS, NUMBERS, EDGE, setup, simulate, botSwipe, cleanSwipe, readSwipe,
    penProject, dartProject, snkShot, scoreAt, segmentOf, inTarget };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { root.AT = root.AT || {}; root.AT.minigames = api; }
})(typeof window !== 'undefined' ? window : globalThis);
