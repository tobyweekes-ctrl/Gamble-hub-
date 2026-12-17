/* Second chance: the swipe games, drawn from behind the player in the same painted-toy style as the table.
   This file only draws and collects the swipe. Where the ball goes is worked out by AT.minigames
   (rules side); the view asks it for the frames of a shot and plays them back. */
(function (root) {
  const MG = root.AT.minigames;
  const PW = MG.PAD_W, PH = MG.PAD_H;
  const INK = '#2a2118', CREAM = '#f3e6c4', RED = '#a8342b', MUSTARD = '#d6a93a', WOOD = '#6e4a2e';
  const KITS = [['#3d7a4f', '#e9dcb5'], ['#d6a93a', '#2a2118'], ['#5b4a8c', '#e9dcb5'], ['#c8642a', '#2a2118']];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // a fixed scatter of numbers for crowds and grain, so every redraw looks the same
  const hashes = []; { let a = 7; for (let i = 0; i < 600; i++) { a = (a * 1103515245 + 12345) & 0x7fffffff; hashes.push(a / 0x7fffffff); } }
  const H = i => hashes[((i % 600) + 600) % 600];

  class SwipeView {
    constructor(canvas, onShot) {
      this.cv = canvas; this.c = canvas.getContext('2d'); this.onShot = onShot;
      this.mode = 'idle'; this.trail = []; this.down = false; this.clock = 0;
      const pad = ev => { const b = canvas.getBoundingClientRect(); return [(ev.clientX - b.left) / b.width * PW, (ev.clientY - b.top) / b.height * PH]; };
      canvas.addEventListener('pointerdown', ev => {
        if (this.mode !== 'aim' || !this.mine || this.t < 0) return;
        ev.preventDefault(); try { canvas.setPointerCapture(ev.pointerId); } catch (e) { /* older browsers */ }
        this.down = true; this.t0 = ev.timeStamp; const p = pad(ev); this.trail = [[p[0], p[1], 0]]; this.touched = true;
      });
      canvas.addEventListener('pointermove', ev => {
        if (!this.down) return; ev.preventDefault();
        if (this.mode !== 'aim' || !this.trail.length) { this.down = false; return; } // the window closed mid-swipe
        const p = pad(ev), last = this.trail[this.trail.length - 1], t = Math.round(ev.timeStamp - this.t0);
        if (Math.abs(p[0] - last[0]) + Math.abs(p[1] - last[1]) > 3 || t - last[2] > 30) this.trail.push([p[0], p[1], t]);
        if (this.trail.length > 120) this.trail.splice(1, 1);
      });
      const up = ev => {
        if (!this.down) return; this.down = false; ev.preventDefault();
        if (this.mode !== 'aim' || !this.trail.length) return;
        const p = pad(ev); this.trail.push([p[0], p[1], Math.round(ev.timeStamp - this.t0)]);
        const pts = this.trail.map(q => [Math.round(q[0]), Math.round(q[1]), Math.round(q[2])]);
        // a tap or a dab is not a shot: let them go again
        const a = pts[0], b = pts[pts.length - 1];
        if (Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]) < 30) { this.trail = []; return; }
        this.mode = 'sent';
        if (this.onShot) this.onShot(thin(pts));
      };
      canvas.addEventListener('pointerup', up);
      canvas.addEventListener('pointercancel', ev => { this.down = false; this.trail = []; });
    }

    resize() {
      const dpr = Math.min(2, root.devicePixelRatio || 1), w = Math.round(this.cv.clientWidth * dpr), h = Math.round(this.cv.clientHeight * dpr);
      if (w && h && (this.cv.width !== w || this.cv.height !== h)) { this.cv.width = w; this.cv.height = h; }
    }

    /* A new shot to take (mine) or to watch. t: seconds since the shot opened (negative while the whistle is still going). */
    start(par, opts) {
      this.par = par; this.kind = par.kind; this.mine = !!opts.mine; this.limit = opts.limit || MG.LIMIT; this.t = opts.t || 0;
      this.mode = 'aim'; this.trail = []; this.down = false; this.res = null; this.touched = false; this.clock = 0;
      this.who = opts.who || ''; this.replay = false; this.flash = 0; this.shake = 0;
      this.resize();
    }
    /* Play a shot back: the same set-up and the same swipe give the same frames on every screen. */
    play(swipe, opts) {
      this.swipe = swipe; this.res = swipe ? MG.simulate(this.par, swipe) : MG.simulate(this.par, null);
      this.onImpact = opts && opts.onImpact; this.onDone = opts && opts.onDone;
      this.down = false; this.mode = 'fly'; this.ft = 0; this.replay = false; this.impacted = false; this.hold = 0; this.trail = swipe ? swipe.map(p => p.slice()) : [];
      const F = this.res.frames.length;
      this.impactAt = impactIndex(this.res);
      // long snooker shots play quicker, so the whole thing (and its replay) fits in the time the table waits
      // snooker stops a beat after the moment that matters, so the white trundling on doesn't eat the replay
      this.endAt = this.kind === 'snooker' ? Math.min(F - 1, this.impactAt + 70) : F - 1;
      this.rate = this.kind === 'snooker' ? Math.max(1, this.endAt / 60 / 1.8) : 1;
    }

    /* how fast the frames go right now: slow near the moment that matters, if it's a close one */
    speedAt(fi) {
      let s = this.rate;
      if (this.res.close && fi > this.impactAt - 14 && fi < this.impactAt + 5) s *= 0.3;
      if (this.replay) s *= 0.6;
      return s;
    }

    tick(dt) {
      this.clock += dt;
      if (this.mode === 'aim' || this.mode === 'sent') this.t += dt;
      if (this.mode === 'fly' || this.mode === 'replaying') {
        const F = this.endAt + 1;
        this.ft += dt * 60 * this.speedAt(this.ft);
        if (!this.impacted && this.ft >= this.impactAt) {
          this.impacted = true;
          if (!this.replay) { this.flash = 1; if (!this.res.hit && (this.res.outcome === 'post' || this.res.outcome === 'bar' || this.res.outcome === 'rattle')) this.shake = 1; if (this.onImpact) this.onImpact(this.res); }
        }
        if (this.ft >= F - 1) {
          this.ft = F - 1; this.hold += dt;
          if (this.hold > (this.replay ? 0.5 : 0.55)) {
            if (!this.replay) { this.replay = true; this.mode = 'replaying'; this.impacted = false; this.hold = 0; this.ft = Math.max(0, this.impactAt - (this.kind === 'snooker' ? 50 * this.rate : 30)); }
            else { this.mode = 'done'; if (this.onDone) this.onDone(this.res); }
          }
        }
      }
      this.flash = Math.max(0, this.flash - dt * 1.6); this.shake = Math.max(0, this.shake - dt * 2.5);
      this.draw();
    }

    draw() {
      const c = this.c, k = this.cv.width / PW;
      if (!this.par || !k) return;
      c.setTransform(k, 0, 0, k, 0, 0);
      c.save();
      if (this.shake) c.translate(Math.sin(this.clock * 70) * 8 * this.shake, 0);
      const fi = this.res ? Math.floor(this.ft) : -1;
      if (this.kind === 'penalty') drawPenalty(this, c, fi);
      else if (this.kind === 'darts') drawDarts(this, c, fi);
      else drawSnooker(this, c, fi);
      c.restore();
      // the swipe itself, in chalk: live while aiming, ghosted during the flight
      if (this.trail.length > 1 && (this.mode === 'aim' || this.mode === 'sent' || (this.mode === 'fly' && this.ft < 20))) {
        c.save(); c.globalAlpha = this.mode === 'fly' ? Math.max(0, 1 - this.ft / 20) * 0.7 : 0.85;
        c.strokeStyle = CREAM; c.lineWidth = 12; c.lineCap = 'round'; c.lineJoin = 'round'; c.setLineDash([2, 18]);
        c.beginPath(); this.trail.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); c.restore();
      }
      if (this.mode === 'aim' && this.mine && !this.touched && this.t > 0) drawHint(this, c);
      if ((this.mode === 'aim' || this.mode === 'sent') && this.t > -0.2) drawFuse(this, c);
      if (this.replay) drawReplayBadge(this, c);
      if (this.flash) { c.fillStyle = this.res && this.res.hit ? 'rgba(255,240,190,' + this.flash * 0.35 + ')' : 'rgba(120,20,10,' + this.flash * 0.25 + ')'; c.fillRect(0, 0, PW, PH); }
      if (this.res && this.res.close && this.mode === 'fly' && Math.abs(this.ft - this.impactAt) < 14) drawSlowmo(c);
    }
  }

  function thin(pts) {
    if (pts.length <= 60) return pts;
    const out = [], step = (pts.length - 1) / 59;
    for (let i = 0; i < 60; i++) out.push(pts[Math.round(i * step)]);
    return out;
  }

  function impactIndex(res) {
    const F = res.frames;
    if (res.kind === 'penalty') { for (let i = 0; i < F.length; i++) if (F[i][2] >= MG.PEN.goalZ - 0.05) return i; return F.length - 1; }
    if (res.kind === 'darts') return F.length - 1;
    // snooker: the moment the red drops, rattles, or passes closest to the pocket (worked out by the rules)
    return res.key != null ? res.key : F.length - 1;
  }

  /* ---------------- shared bits ---------------- */
  function drawFuse(v, c) {
    // a lit fuse along the bottom: about six seconds of it
    const left = clamp(1 - v.t / v.limit, 0, 1), x0 = 70, x1 = PW - 70, y = PH - 40, x = x0 + (x1 - x0) * left;
    c.save();
    c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 14; c.lineCap = 'round'; c.beginPath(); c.moveTo(x0, y + 3); c.lineTo(x1, y + 3); c.stroke();
    c.strokeStyle = '#b89a6a'; c.lineWidth = 10; c.setLineDash([10, 6]); c.beginPath(); c.moveTo(x0, y); c.lineTo(x, y); c.stroke(); c.setLineDash([]);
    c.strokeStyle = '#3a2a1c'; c.lineWidth = 8; c.beginPath(); c.moveTo(x, y); c.lineTo(x1, y); c.stroke();
    if (left > 0) {
      const f = 0.6 + 0.4 * Math.sin(v.clock * 40);
      c.fillStyle = 'rgba(255,200,80,' + (0.5 * f) + ')'; c.beginPath(); c.arc(x, y, 26 * f, 0, 7); c.fill();
      c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill();
      for (let i = 0; i < 5; i++) { const a = v.clock * 9 + i * 1.3, rr = 14 + 18 * ((v.clock * 3 + i * 0.2) % 1); c.fillStyle = MUSTARD; c.fillRect(x + Math.cos(a) * rr, y + Math.sin(a) * rr - 6, 4, 4); }
    }
    c.restore();
  }
  function drawHint(v, c) {
    // a chalk finger-stroke that shows the move once, then again every so often
    const cyc = (v.t % 2.2) / 1.4; if (cyc > 1) return;
    c.save(); c.globalAlpha = 0.9 * Math.sin(Math.PI * Math.min(1, cyc * 1.1));
    c.strokeStyle = CREAM; c.fillStyle = CREAM; c.lineWidth = 10; c.lineCap = 'round';
    let a, b, ctl;
    if (v.kind === 'snooker') { const s = snkScreen(v, v.par.cue[0], v.par.cue[1], 0); a = [s[0] + 10, s[1] - 120]; b = [s[0] + 10, s[1] + 40]; ctl = [s[0] + 10, s[1] - 40]; }
    else if (v.kind === 'darts') { const s = MG.dartProject(0, MG.DART.throwY, 0); a = [s[0] + 40, s[1] + 40]; b = [s[0] + 60, s[1] - 300]; ctl = [s[0] + 40, s[1] - 120]; }
    else { const s = MG.penProject(0, 0.11, 0); a = [s[0] + 10, s[1] + 20]; b = [s[0] + 230, s[1] - 430]; ctl = [s[0] - 60, s[1] - 250]; }
    const u = Math.min(1, cyc * 1.3), q = (t) => [(1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * ctl[0] + t * t * b[0], (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * ctl[1] + t * t * b[1]];
    c.setLineDash([4, 18]); c.beginPath(); for (let i = 0; i <= 20; i++) { const p = q(u * i / 20); i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); } c.stroke(); c.setLineDash([]);
    // the fingertip
    const p = q(u); c.globalAlpha *= 0.9; c.beginPath(); c.arc(p[0], p[1], 26, 0, 7); c.fill();
    c.strokeStyle = INK; c.lineWidth = 4; c.stroke();
    c.restore();
  }
  function drawReplayBadge(v, c) {
    c.save();
    c.fillStyle = 'rgba(60,40,20,.18)'; c.fillRect(0, 0, PW, PH);
    c.translate(PW - 170, 70); c.rotate(-0.06);
    c.fillStyle = CREAM; c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.rect(-120, -34, 240, 68); c.fill(); c.stroke();
    c.fillStyle = RED; c.beginPath(); c.arc(-88, 0, 12 * (0.7 + 0.3 * Math.sin(v.clock * 8)), 0, 7); c.fill();
    c.fillStyle = INK; c.font = '400 40px "Alfa Slab One", Georgia, serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('Replay', -62, 3);
    c.restore();
  }
  function drawSlowmo(c) {
    c.save(); c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(0, 0, PW, 46); c.fillRect(0, PH - 46, PW, 46); c.restore();
  }
  function ball3d(c, x, y, r, base, spin) {
    c.save();
    const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, base); g.addColorStop(1, shadeHex(base, -0.45));
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    if (spin != null) {
      c.fillStyle = 'rgba(30,24,18,.8)';
      for (let i = 0; i < 3; i++) { const a = spin + i * 2.1, d = r * 0.5; c.beginPath(); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8, r * 0.22, 0, 7); c.fill(); }
    }
    c.strokeStyle = 'rgba(42,33,24,.6)'; c.lineWidth = Math.max(1, r * 0.08); c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke();
    c.restore();
  }
  function shadeHex(hex, amt) {
    const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const f = v => Math.round(clamp(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt, 0, 255));
    return 'rgb(' + f(r) + ',' + f(g) + ',' + f(b) + ')';
  }
  function crowdBand(c, y0, y1, seed, cheer, t) {
    const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, '#120d09'); g.addColorStop(1, '#2b2016');
    c.fillStyle = g; c.fillRect(0, y0, PW, y1 - y0);
    const cols = ['#a8342b', '#d6a93a', '#e9dcb5', '#3d7a4f', '#5b4a8c', '#c8642a', '#7a5a3a'];
    for (let row = 0; row < 7; row++) {
      const yy = y0 + 18 + row * (y1 - y0 - 20) / 7, n = 26 + row * 2, sz = 9 + row * 1.6;
      for (let i = 0; i < n; i++) {
        const h = H(seed + row * 53 + i), x = (i + 0.5 + (h - 0.5) * 0.6) * PW / n;
        const jump = cheer ? Math.max(0, Math.sin(t * 14 + h * 9)) * 12 * cheer : 0;
        c.fillStyle = cols[Math.floor(h * cols.length)]; c.beginPath(); c.arc(x, yy - jump, sz, 0, 7); c.fill();
        c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x - sz, yy + sz * 0.6 - jump, sz * 2, sz * 0.8);
      }
    }
  }

  /* ---------------- penalty ---------------- */
  function drawPenalty(v, c, fi) {
    const P = MG.PEN, pj = MG.penProject, par = v.par, res = v.res;
    const fr = res ? res.frames[clamp(fi, 0, res.frames.length - 1)] : null;
    const scored = res && res.hit && v.impacted;
    // night sky, stand, floodlit glow
    c.fillStyle = '#0d0a08'; c.fillRect(0, 0, PW, PH);
    crowdBand(c, 0, 380, 11 + par.kit * 7, scored ? 1 : (v.res && v.impacted && !v.res.hit ? 0.25 : 0), v.clock);
    const glow = c.createRadialGradient(500, 200, 50, 500, 200, 600); glow.addColorStop(0, 'rgba(255,236,190,.18)'); glow.addColorStop(1, 'rgba(255,236,190,0)'); c.fillStyle = glow; c.fillRect(0, 0, PW, 700);
    // advertising boards: plain painted boards along the front of the stand
    const by = pj(0, 0, 22)[1];
    c.fillStyle = '#1f3a2a'; c.fillRect(0, by - 70, PW, 70);
    for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? CREAM : MUSTARD; c.fillRect(i * 170 - 20, by - 62, 150, 54); c.fillStyle = INK; c.font = '400 26px "Alfa Slab One", Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(i % 2 ? 'ADDED' : 'TIME', i * 170 + 55, by - 34); }
    // the pitch, mown in stripes that get closer together with distance
    const hy = P.hy;
    c.fillStyle = '#2f6a35'; c.fillRect(0, by, PW, PH - by);
    for (let z = -6; z < 30; z += 2) {
      const a = pj(0, 0, z)[1], b = pj(0, 0, z + 1)[1];
      if (a < by) continue;
      c.fillStyle = '#3a7a3e'; c.fillRect(0, Math.min(a, b), PW, Math.abs(a - b));
    }
    // lines: the goal line, the six-yard box and the spot
    c.strokeStyle = 'rgba(240,235,215,.85)'; c.lineWidth = 5;
    const L = (x1, z1, x2, z2) => { const a = pj(x1, 0, z1), b = pj(x2, 0, z2); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); };
    L(-30, P.goalZ, 30, P.goalZ); L(-9.16, P.goalZ, -9.16, P.goalZ - 5.5); L(9.16, P.goalZ, 9.16, P.goalZ - 5.5); L(-9.16, P.goalZ - 5.5, 9.16, P.goalZ - 5.5);
    L(-20.16, P.goalZ, -20.16, -4); L(20.16, P.goalZ, 20.16, -4);
    const spot = pj(0, 0, 0); c.fillStyle = 'rgba(240,235,215,.85)'; c.beginPath(); c.ellipse(spot[0], spot[1], 14, 5, 0, 0, 7); c.fill();
    // the net, behind the goal: bulges where the ball hits
    const bulge = (x, y, z) => {
      if (!scored || !res.cross) return [x, y, z];
      const dx = x - res.cross.x, dy = y - res.cross.y, d = Math.sqrt(dx * dx + dy * dy);
      const amt = Math.max(0, 1 - d / 1.4) * 0.9 * Math.min(1, (fi - v.impactAt) / 6) * (1 - Math.min(1, Math.max(0, fi - v.impactAt - 12) / 30) * 0.4);
      return [x, y, z + amt];
    };
    const back = 1.8, topBack = 1.0;
    c.strokeStyle = 'rgba(235,230,215,.45)'; c.lineWidth = 2;
    for (let x = -P.postX; x <= P.postX + 0.01; x += 0.4) {
      c.beginPath(); for (let y = 0; y <= P.barY + 0.01; y += 0.2) { const zz = P.goalZ + back - (back - topBack) * y / P.barY, q = bulge(x, y, zz), s = pj(q[0], q[1], q[2]); y ? c.lineTo(s[0], s[1]) : c.moveTo(s[0], s[1]); } c.stroke();
    }
    for (let y = 0; y <= P.barY + 0.01; y += 0.3) {
      c.beginPath(); for (let x = -P.postX; x <= P.postX + 0.01; x += 0.25) { const zz = P.goalZ + back - (back - topBack) * y / P.barY, q = bulge(x, y, zz), s = pj(q[0], q[1], q[2]); x > -P.postX ? c.lineTo(s[0], s[1]) : c.moveTo(s[0], s[1]); } c.stroke();
    }
    // keeper, on his line
    const kx = fr ? fr[3] : par.kx;
    drawKeeper(c, v, kx, fi);
    // posts and bar: painted white, with a shadow side
    const post = (x) => { const a = pj(x, 0, P.goalZ), b = pj(x, P.barY, P.goalZ), w = 0.12 * a[2]; c.fillStyle = '#f4f0e4'; c.fillRect(a[0] - w / 2, b[1], w, a[1] - b[1]); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(a[0] + w * 0.1, b[1], w * 0.4, a[1] - b[1]); };
    post(-P.postX); post(P.postX);
    { const a = pj(-P.postX, P.barY, P.goalZ), b = pj(P.postX, P.barY, P.goalZ), w = 0.12 * a[2]; c.fillStyle = '#f4f0e4'; c.fillRect(a[0] - w / 2, a[1] - w / 2, b[0] - a[0] + w, w); c.fillStyle = 'rgba(0,0,0,.15)'; c.fillRect(a[0], a[1], b[0] - a[0], w * 0.4); }
    // the ball, and its shadow
    const bx = fr ? fr[0] : 0, by2 = fr ? fr[1] : P.r, bz = fr ? fr[2] : 0;
    const sh = pj(bx, 0, bz), bs = pj(bx, by2, bz), r = P.r * bs[2];
    c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(sh[0], sh[1], r * 1.1, r * 0.35, 0, 0, 7); c.fill();
    const behindNet = scored && fi > v.impactAt;
    if (behindNet) c.globalAlpha = 0.85;
    ball3d(c, bs[0], bs[1], r, '#f7f3ea', bz * 1.9);
    c.globalAlpha = 1;
    // the taker, from behind, at the bottom left: run-up, then the kick
    drawTaker(c, v, fi);
  }
  function drawKeeper(c, v, kx, fi) {
    const P = MG.PEN, par = v.par, res = v.res, pj = MG.penProject;
    const foot = pj(kx, 0, P.goalZ - 0.3), s = foot[2];
    let lean = 0, drop = 0;
    if (res && res.keeper && fi >= 0) {
      const prog = clamp((fi - 6) / Math.max(1, v.impactAt - 6), 0, 1);
      if (res.keeper.diving) { lean = res.keeper.dirn * (0.35 + 0.95 * res.keeper.span) * prog; drop = 0.25 * prog * res.keeper.span; }
      else lean = Math.sin(v.clock * 12) * 0.05;
    } else lean = Math.sin(v.clock * 3) * 0.06;   // bouncing on his line
    const kit = KITS[par.kit % KITS.length];
    c.save(); c.translate(foot[0], foot[1] - drop * s); c.rotate(lean);
    const u = s;  // pixels per metre
    c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(0, 0, 0.5 * u, 0.1 * u, 0, 0, 7); c.fill();
    // legs, shorts, shirt, arms up, gloves, head: a peg doll
    c.fillStyle = INK; c.fillRect(-0.24 * u, -0.85 * u, 0.16 * u, 0.85 * u); c.fillRect(0.08 * u, -0.85 * u, 0.16 * u, 0.85 * u);
    c.fillStyle = kit[1]; c.fillRect(-0.28 * u, -1.05 * u, 0.56 * u, 0.28 * u);
    c.fillStyle = kit[0]; roundRect(c, -0.32 * u, -1.65 * u, 0.64 * u, 0.66 * u, 0.12 * u); c.fill();
    c.strokeStyle = INK; c.lineWidth = Math.max(2, 0.03 * u); c.stroke();
    const arm = (side) => { c.strokeStyle = kit[0]; c.lineWidth = 0.16 * u; c.lineCap = 'round'; c.beginPath(); c.moveTo(side * 0.3 * u, -1.55 * u); c.lineTo(side * 0.62 * u, -2.15 * u); c.stroke(); c.fillStyle = MUSTARD; c.beginPath(); c.arc(side * 0.66 * u, -2.22 * u, 0.13 * u, 0, 7); c.fill(); c.strokeStyle = INK; c.lineWidth = Math.max(2, 0.025 * u); c.stroke(); };
    arm(-1); arm(1);
    c.fillStyle = '#e8b98c'; c.beginPath(); c.arc(0, -1.86 * u, 0.2 * u, 0, 7); c.fill(); c.strokeStyle = INK; c.stroke();
    c.fillStyle = INK; c.beginPath(); c.arc(0, -1.92 * u, 0.2 * u, Math.PI, 0); c.fill();
    c.restore();
  }
  function drawTaker(c, v, fi) {
    // the shirt from behind: big, close to the camera, swinging the right leg through
    const kicked = v.res && fi >= 0, sw = kicked ? clamp(fi / 6, 0, 1) : 0;
    const x = 190, y = 1333;
    c.save(); c.translate(x, y); c.scale(0.72, 0.72);
    c.fillStyle = INK;
    c.save(); c.translate(70, -260); c.rotate(-0.5 + sw * 1.3); c.fillRect(-28, 0, 56, 260); c.fillStyle = '#1a1410'; roundRect(c, -40, 240, 90, 44, 18); c.fill(); c.restore();
    c.fillRect(-90, -270, 60, 270);
    c.fillStyle = '#f3e6c4'; c.fillRect(-110, -330, 210, 90);
    c.fillStyle = RED; roundRect(c, -130, -560, 250, 260, 40); c.fill(); c.strokeStyle = INK; c.lineWidth = 6; c.stroke();
    c.fillStyle = CREAM; c.font = '400 110px "Alfa Slab One", Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('2', -5, -430);
    c.fillStyle = '#e8b98c'; c.beginPath(); c.arc(-5, -610, 62, 0, 7); c.fill(); c.stroke();
    c.fillStyle = '#4a2f1d'; c.beginPath(); c.arc(-5, -625, 62, Math.PI * 0.95, Math.PI * 2.05); c.fill();
    c.restore();
  }

  /* ---------------- darts ---------------- */
  function boardXY(x, y) { const s = MG.dartProject(x, MG.DART.boardY + y, MG.DART.dist); return s; }
  function drawDarts(v, c, fi) {
    const par = v.par, res = v.res, D = MG.DART;
    const ctr = boardXY(0, 0), k = ctr[2];                 // pad units per mm on the board
    // the pub wall: panelling, a lamp, the board cabinet
    c.fillStyle = '#2a1d14'; c.fillRect(0, 0, PW, PH);
    for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? '#3a2819' : '#33231a'; c.fillRect(i * 115, 0, 115, PH); }
    const lamp = c.createRadialGradient(ctr[0], ctr[1] - 40, 30, ctr[0], ctr[1], 520); lamp.addColorStop(0, 'rgba(255,226,160,.42)'); lamp.addColorStop(1, 'rgba(255,226,160,0)');
    c.fillStyle = lamp; c.fillRect(0, 0, PW, PH);
    // cabinet doors, open
    c.fillStyle = WOOD; c.strokeStyle = INK; c.lineWidth = 6;
    const R = 250 * k;
    c.fillRect(ctr[0] - R - 150, ctr[1] - R - 20, 120, 2 * R + 40); c.strokeRect(ctr[0] - R - 150, ctr[1] - R - 20, 120, 2 * R + 40);
    c.fillRect(ctr[0] + R + 30, ctr[1] - R - 20, 120, 2 * R + 40); c.strokeRect(ctr[0] + R + 30, ctr[1] - R - 20, 120, 2 * R + 40);
    // a chalk scoreboard on the left door: what to hit
    c.fillStyle = '#1d2a22'; c.fillRect(ctr[0] - R - 140, ctr[1] - R - 8, 100, 2 * R + 16);
    c.save(); c.translate(ctr[0] - R - 90, ctr[1]); c.rotate(-Math.PI / 2); c.fillStyle = CREAM; c.font = '400 40px "Alfa Slab One", Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(par.target.type === 'bed' ? par.target.label : 'Bull', 0, 0); c.restore();
    // the board
    c.fillStyle = '#111'; c.beginPath(); c.arc(ctr[0], ctr[1], R, 0, 7); c.fill();
    const ang = i => Math.atan2(-MG.EDGE[i][1], MG.EDGE[i][0]);       // screen angle of edge i
    const ring = (r0, r1, colA, colB) => {
      for (let i = 0; i < 20; i++) {
        c.fillStyle = i % 2 ? colB : colA; c.beginPath();
        c.arc(ctr[0], ctr[1], r1 * k, ang(i), ang((i + 1) % 20), false); c.arc(ctr[0], ctr[1], r0 * k, ang((i + 1) % 20), ang(i), true); c.closePath(); c.fill();
      }
    };
    const Rg = MG.RINGS;
    ring(Rg.outer, Rg.doubleOut, '#1d1a16', '#e9dcb5');
    ring(Rg.trebleIn, Rg.trebleOut, RED, '#2f6b45');
    ring(Rg.doubleIn, Rg.doubleOut, RED, '#2f6b45');
    c.fillStyle = '#2f6b45'; c.beginPath(); c.arc(ctr[0], ctr[1], Rg.outer * k, 0, 7); c.fill();
    c.fillStyle = RED; c.beginPath(); c.arc(ctr[0], ctr[1], Rg.bull * k, 0, 7); c.fill();
    // wires
    c.strokeStyle = 'rgba(210,205,190,.6)'; c.lineWidth = 1.5;
    for (const r0 of [Rg.outer, Rg.trebleIn, Rg.trebleOut, Rg.doubleIn, Rg.doubleOut]) { c.beginPath(); c.arc(ctr[0], ctr[1], r0 * k, 0, 7); c.stroke(); }
    for (let i = 0; i < 20; i++) { const e = MG.EDGE[i]; c.beginPath(); c.moveTo(ctr[0] + e[0] * Rg.outer * k, ctr[1] - e[1] * Rg.outer * k); c.lineTo(ctr[0] + e[0] * Rg.doubleOut * k, ctr[1] - e[1] * Rg.doubleOut * k); c.stroke(); }
    // numbers
    c.fillStyle = '#efe6cf'; c.font = '400 ' + Math.round(26 * k * 1.25) + 'px "Alfa Slab One", Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let i = 0; i < 20; i++) { const e1 = MG.EDGE[i], e2 = MG.EDGE[(i + 1) % 20], mx = (e1[0] + e2[0]) / 2, my = (e1[1] + e2[1]) / 2, m = Math.sqrt(mx * mx + my * my); c.fillText(String(MG.NUMBERS[i]), ctr[0] + mx / m * 198 * k, ctr[1] - my / m * 198 * k); }
    // the target: lit up in mustard, gently pulsing
    const pulse = 0.55 + 0.25 * Math.sin(v.clock * 5);
    c.save(); c.globalAlpha = pulse;
    c.fillStyle = 'rgba(214,169,58,.55)'; c.strokeStyle = '#ffd86a'; c.lineWidth = 6;
    if (par.target.type === 'bed') {
      const s0 = par.target.segs[0], s2 = par.target.segs[2];
      c.beginPath(); c.arc(ctr[0], ctr[1], Rg.doubleOut * k, ang(s0), ang((s2 + 1) % 20), false); c.arc(ctr[0], ctr[1], Rg.outer * k, ang((s2 + 1) % 20), ang(s0), true); c.closePath(); c.fill(); c.stroke();
    } else { c.beginPath(); c.arc(ctr[0], ctr[1], par.target.r * k, 0, 7); c.fill(); c.stroke(); }
    c.restore();
    // the dart: held at the bottom, then in flight, then stuck and wobbling
    if (!res) { const s = MG.dartProject(0, D.throwY, 0); drawDart(c, s[0] + 30 + Math.sin(v.clock * 2) * 4, s[1] + 40, 1.0, -0.15, par.flight); }
    else {
      const F = res.frames, f = F[clamp(fi, 0, F.length - 1)];
      const s = MG.dartProject(f[0], f[1], f[2]);
      const landed = fi >= F.length - 1 && res.land;
      if (landed && res.outcome !== 'drop') {
        const since = (fi - v.impactAt) / 60 + v.hold, wob = Math.sin(since * 38) * Math.exp(-since * 5) * 0.25;
        drawStuck(c, s[0], s[1], k * 6, wob, par.flight);
      } else drawDart(c, s[0], s[1], s[2] / 6.3, 0, par.flight);
    }
  }
  function drawDart(c, x, y, sc, tilt, flight) {
    // seen from behind: flights as a cross, barrel pointing away
    const fl = ['#a8342b', '#2f6b45', '#d6a93a', '#5b4a8c'][flight % 4], s = Math.max(0.12, sc);
    c.save(); c.translate(x, y); c.rotate(tilt); c.scale(s, s);
    c.fillStyle = '#8a8f96'; c.beginPath(); c.moveTo(-8, 0); c.lineTo(8, 0); c.lineTo(3, -150); c.lineTo(-3, -150); c.closePath(); c.fill();
    c.fillStyle = '#c9ccd1'; c.fillRect(-10, -40, 20, 60);
    c.fillStyle = fl; c.strokeStyle = INK; c.lineWidth = 4;
    for (const [dx, dy] of [[-60, 0], [60, 0], [0, -44], [0, 44]]) { c.beginPath(); c.moveTo(0, 30); c.lineTo(dx, 30 + dy * 0.5 - 30 * (dx ? 0 : 0)); c.lineTo(dx * 0.6, 60 + dy * 0.6); c.closePath(); c.fill(); c.stroke(); }
    c.restore();
  }
  function drawStuck(c, x, y, sc, wob, flight) {
    const fl = ['#a8342b', '#2f6b45', '#d6a93a', '#5b4a8c'][flight % 4];
    c.save(); c.translate(x, y); c.rotate(wob);
    c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(4, 3, 7, 4, 0, 0, 7); c.fill();
    c.strokeStyle = '#c9ccd1'; c.lineWidth = 5; c.beginPath(); c.moveTo(0, 0); c.lineTo(10, 26); c.stroke();
    c.fillStyle = fl; c.strokeStyle = INK; c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(10, 26); c.lineTo(-8, 40); c.lineTo(14, 44); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(10, 26); c.lineTo(28, 34); c.lineTo(14, 44); c.closePath(); c.fill(); c.stroke();
    c.restore();
  }

  /* ---------------- snooker ---------------- */
  const SNKCAM = { back: 700, h: 520, f: 1100, hy: 300, cx: 500 };
  function snkScreen(v, x, y, z) {
    const vw = MG.snkView(v.par), cx = v.par.cue[0] - vw.ax * SNKCAM.back, cy = v.par.cue[1] - vw.ay * SNKCAM.back;
    const rx = x - cx, ry = y - cy, fz = rx * vw.ax + ry * vw.ay, side = rx * vw.px + ry * vw.py;
    const d = Math.max(30, fz);
    return [SNKCAM.cx + SNKCAM.f * side / d, SNKCAM.hy + SNKCAM.f * (SNKCAM.h - z) / d, SNKCAM.f / d, fz];
  }
  function snkPoly(v, c, pts) {
    // a table-plane polygon, clipped to what's in front of the camera
    const vw = MG.snkView(v.par), cx = v.par.cue[0] - vw.ax * SNKCAM.back, cy = v.par.cue[1] - vw.ay * SNKCAM.back;
    const depth = p => (p[0] - cx) * vw.ax + (p[1] - cy) * vw.ay, near = 60, out = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], da = depth(a), db = depth(b);
      if (da >= near) out.push(a);
      if ((da >= near) !== (db >= near)) { const t = (near - da) / (db - da); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
    }
    c.beginPath(); out.forEach((p, i) => { const s = snkScreen(v, p[0], p[1], 0); i ? c.lineTo(s[0], s[1]) : c.moveTo(s[0], s[1]); }); c.closePath();
  }
  function drawSnooker(v, c, fi) {
    const par = v.par, res = v.res, K = MG.SNK;
    // the hall: dark, one lamp over the table
    c.fillStyle = '#140f0b'; c.fillRect(0, 0, PW, PH);
    const lamp = c.createRadialGradient(500, 520, 40, 500, 600, 760); lamp.addColorStop(0, 'rgba(255,232,170,.25)'); lamp.addColorStop(1, 'rgba(255,232,170,0)'); c.fillStyle = lamp; c.fillRect(0, 0, PW, PH);
    c.fillStyle = '#2a1f17'; c.fillRect(0, 0, PW, 110); c.fillStyle = '#3b2a1c'; c.beginPath(); c.moveTo(250, 110); c.lineTo(750, 110); c.lineTo(680, 40); c.lineTo(320, 40); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,230,160,.7)'; c.fillRect(280, 108, 440, 8);
    // spectators in the gloom
    for (let i = 0; i < 9; i++) { const x = 60 + i * 110 + H(i) * 30, y = 330 + H(i + 9) * 40; c.fillStyle = 'rgba(70,52,38,.8)'; c.beginPath(); c.arc(x, y, 26, 0, 7); c.fill(); c.fillRect(x - 38, y + 22, 76, 90); }
    // wooden rail, cushions, cloth
    const W = K.W, L = K.L;
    c.fillStyle = '#5a3a22'; snkPoly(v, c, [[-110, -110], [W + 110, -110], [W + 110, L + 110], [-110, L + 110]]); c.fill();
    c.fillStyle = '#245a2f'; snkPoly(v, c, [[-36, -36], [W + 36, -36], [W + 36, L + 36], [-36, L + 36]]); c.fill();
    const cloth = c.createLinearGradient(0, 400, 0, PH); cloth.addColorStop(0, '#2f7a3c'); cloth.addColorStop(1, '#3d8f47');
    c.fillStyle = cloth; snkPoly(v, c, [[0, 0], [W, 0], [W, L], [0, L]]); c.fill();
    // baulk line
    c.strokeStyle = 'rgba(240,235,215,.5)'; c.lineWidth = 2; snkPoly(v, c, [[0, 737], [W, 737], [W, 739], [0, 739]]); c.stroke();
    // pockets: the marked one glows
    MG.POCKETS.forEach((p, i) => {
      const s = snkScreen(v, p.x, p.y, 0); if (s[3] < 60) return;
      const r = 62 * s[2], squash = SNKCAM.h / Math.sqrt(SNKCAM.h * SNKCAM.h + s[3] * s[3]);
      if (i === par.pocket) { const g = 0.5 + 0.4 * Math.sin(v.clock * 5); c.fillStyle = 'rgba(214,169,58,' + g + ')'; c.beginPath(); c.ellipse(s[0], s[1], r * 1.9, r * 1.9 * Math.max(0.3, squash), 0, 0, 7); c.fill(); }
      c.fillStyle = '#050403'; c.beginPath(); c.ellipse(s[0], s[1], r, r * Math.max(0.3, squash), 0, 0, 7); c.fill();
      if (i === par.pocket && !res) { const by = s[1] - 70 - 10 * Math.sin(v.clock * 4); c.fillStyle = MUSTARD; c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.moveTo(s[0], by + 40); c.lineTo(s[0] - 22, by); c.lineTo(s[0] + 22, by); c.closePath(); c.fill(); c.stroke(); }
    });
    // balls, far ones first
    let cue = [par.cue[0], par.cue[1]], red = [par.obj[0], par.obj[1]], cueIn = 0, redIn = 0;
    if (res) { const f = res.frames[clamp(fi, 0, res.frames.length - 1)]; cue = [f[0], f[1]]; red = [f[2], f[3]]; cueIn = f[4]; redIn = f[5]; }
    // aim line while lining up
    if (!res && v.mine && v.trail.length > 1) {
      const sh = MG.snkShot(par, v.trail.map(p => [Math.round(p[0]), Math.round(p[1]), p[2]]));
      if (sh) drawAim(v, c, sh);
    }
    const list = [];
    if (!redIn) list.push(['#b3261e', red]); if (!cueIn) list.push(['#f5f0e0', cue]);
    list.sort((a, b) => snkScreen(v, b[1][0], b[1][1], 0)[3] - snkScreen(v, a[1][0], a[1][1], 0)[3]);
    for (const [col, p] of list) {
      const sh = snkScreen(v, p[0], p[1], 0), s = snkScreen(v, p[0], p[1], K.R); if (s[3] < 40) continue;
      c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(sh[0], sh[1], K.R * s[2], K.R * s[2] * 0.35, 0, 0, 7); c.fill();
      ball3d(c, s[0], s[1], K.R * s[2], col, null);
    }
    // the cue: pulled back while aiming, thrust through on the shot, then gone
    let pull = 0, thrust = 0;
    if (!res && v.trail.length > 1) { const a = v.trail[0], b = v.trail[v.trail.length - 1]; pull = clamp(b[1] - a[1], 0, 520); }
    if (res && fi < 10) thrust = 1 - fi / 10;
    if (!res || fi < 10) drawCue(v, c, pull, thrust, res);
  }
  function drawAim(v, c, sh) {
    // dotted line from the white along the aim, to where it would meet the red (a ghost ball there)
    const K = MG.SNK, par = v.par;
    const ox = par.obj[0] - par.cue[0], oy = par.obj[1] - par.cue[1];
    const along = ox * sh.fx + oy * sh.fy, perp = Math.abs(ox * sh.fy - oy * sh.fx);
    let len = 2400;
    if (along > 0 && perp < 2 * K.R) len = along - Math.sqrt(4 * K.R * K.R - perp * perp);
    c.save(); c.strokeStyle = 'rgba(245,240,224,.75)'; c.lineWidth = 3; c.setLineDash([6, 10]);
    c.beginPath();
    for (let d = 0; d <= len; d += 40) { const s = snkScreen(v, par.cue[0] + sh.fx * Math.min(d, len), par.cue[1] + sh.fy * Math.min(d, len), K.R); d ? c.lineTo(s[0], s[1]) : c.moveTo(s[0], s[1]); }
    c.stroke(); c.setLineDash([]);
    if (len < 2400) { const g = snkScreen(v, par.cue[0] + sh.fx * len, par.cue[1] + sh.fy * len, K.R); c.strokeStyle = 'rgba(245,240,224,.8)'; c.lineWidth = 2; c.beginPath(); c.arc(g[0], g[1], K.R * g[2], 0, 7); c.stroke(); }
    c.restore();
  }
  function drawCue(v, c, pull, thrust, res) {
    const par = v.par, s = snkScreen(v, par.cue[0], par.cue[1], MG.SNK.R);
    let turn = 0;
    if (!res && v.trail.length > 1) { const sh = MG.snkShot(par, v.trail.map(p => [Math.round(p[0]), Math.round(p[1]), p[2]])); if (sh) turn = sh.turn; }
    const back = 30 + pull * 0.35 - thrust * 40;
    c.save(); c.translate(s[0], s[1]); c.rotate(-turn * 2.2);
    const g = c.createLinearGradient(-14, 0, 14, 0); g.addColorStop(0, '#6e4a2e'); g.addColorStop(0.5, '#d8b07a'); g.addColorStop(1, '#6e4a2e');
    c.fillStyle = g; c.beginPath(); c.moveTo(-9, back); c.lineTo(9, back); c.lineTo(46, back + 700); c.lineTo(-46, back + 700); c.closePath(); c.fill();
    c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
    c.fillStyle = '#e9dcb5'; c.fillRect(-9, back, 18, 8); c.fillStyle = '#3a6fa8'; c.fillRect(-9, back - 4, 18, 5);
    c.fillStyle = '#1d1712'; c.beginPath(); c.moveTo(-30, back + 400); c.lineTo(30, back + 400); c.lineTo(46, back + 700); c.lineTo(-46, back + 700); c.closePath(); c.fill();
    c.restore();
  }

  function roundRect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

  root.AT = root.AT || {};
  root.AT.SwipeView = SwipeView;
})(typeof window !== 'undefined' ? window : globalThis);
