/* ==========================================================================
   ONE NUDGE — rendering, input, audio, UI
   Visual-only randomness uses a seeded generator; physics lives in sim.js.
   ========================================================================== */
'use strict';
(function () {

let SCENE = SCENES.wedding;
const INK = '#2b1838';
const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fmt = (n) => '£' + Math.round(n).toLocaleString('en-GB');
// short form for tight spaces: £940, £9.3k, £14.2k
const fmtK = (n) => (n < 1000 ? fmt(n) : '£' + (Math.round(n / 100) / 10).toLocaleString('en-GB') + 'k');

/* ---------------- seeded RNG (visuals only) ---------------- */
let seed = 1234567;
function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
const rr = (a, b) => a + rnd() * (b - a);

/* ---------------- storage that survives being blocked ---------------- */
const Store = (() => {
  const mem = {}; let ok = false;
  try { const k = '__on_t'; localStorage.setItem(k, '1'); localStorage.removeItem(k); ok = true; } catch (e) { ok = false; }
  return {
    get(k, d) { try { const v = ok ? localStorage.getItem(k) : mem[k]; return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { const s = JSON.stringify(v); mem[k] = s; if (ok) { try { localStorage.setItem(k, s); } catch (e) { /* full or blocked */ } } },
    del(k) { delete mem[k]; if (ok) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } } },
    clear(prefix) {
      for (const k of Object.keys(mem)) if (k.startsWith(prefix)) delete mem[k];
      if (ok) { try { for (let i = localStorage.length - 1; i >= 0; i--) { const k = localStorage.key(i); if (k && k.startsWith(prefix)) localStorage.removeItem(k); } } catch (e) { /* ignore */ } }
    },
  };
})();

/* ======================================================================
   AUDIO — tiny synth, no files
   ====================================================================== */
const Sfx = {
  ctx: null, out: null, muted: !!Store.get('onenudge:muted', false), last: {}, noiseBuf: null,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try {
      this.ctx = new AC();
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -14; comp.ratio.value = 6;
      this.out = this.ctx.createGain(); this.out.gain.value = this.muted ? 0 : 0.55;
      this.out.connect(comp); comp.connect(this.ctx.destination);
      const len = this.ctx.sampleRate; this.noiseBuf = this.ctx.createBuffer(1, len, len);
      const ch = this.noiseBuf.getChannelData(0); for (let i = 0; i < len; i++) ch[i] = rnd() * 2 - 1;
    } catch (e) { this.ctx = null; }
  },
  setMuted(m) { this.muted = m; Store.set('onenudge:muted', m); if (this.out) this.out.gain.value = m ? 0 : 0.55; },
  ok(name, gap) {
    if (!this.ctx || this.muted) return false;
    const t = this.ctx.currentTime; if (this.last[name] && t - this.last[name] < (gap || 0.04)) return false;
    this.last[name] = t; return true;
  },
  tone(type, f0, f1, dur, vol, delay = 0, curve = 'exp') {
    const c = this.ctx, t = c.currentTime + delay;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) { if (curve === 'exp') o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur); else o.frequency.linearRampToValueAtTime(f1, t + dur); }
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.out); o.start(t); o.stop(t + dur + 0.02);
    return o;
  },
  noise(dur, ftype, f0, f1, vol, q = 1, delay = 0) {
    const c = this.ctx, t = c.currentTime + delay;
    const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
    const f = c.createBiquadFilter(); f.type = ftype; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.out); s.start(t, rnd()); s.stop(t + dur + 0.02);
  },
  // a cartoon voice: a pitch glide with a wobble on it
  voice(type, f0, f1, dur, vol, delay = 0, vibHz = 7, vibDepth = 18) {
    const o = this.tone(type, f0, f1, dur, vol, delay, 'lin'); if (!o) return;
    const c = this.ctx, lfo = c.createOscillator(), lg = c.createGain(), t = c.currentTime + delay;
    lfo.frequency.value = vibHz; lg.gain.value = vibDepth; lfo.connect(lg); lg.connect(o.frequency); lfo.start(t); lfo.stop(t + dur + 0.02);
  },
  play(name, k = 1) {
    if (!this.ok(name, name === 'glass' ? 0.03 : name === 'tick' ? 0.03 : 0.06)) return;
    const v = clamp(k, 0.2, 1.5);
    switch (name) {
      case 'select': this.tone('sine', 660, 990, 0.08, 0.25); break;
      case 'aim': this.tone('triangle', 300 + 600 * k, 300 + 600 * k, 0.04, 0.08); break;
      case 'nudge': this.tone('sine', 220, 520, 0.12, 0.4); this.noise(0.12, 'bandpass', 900, 2400, 0.15, 2); break;
      case 'glass':
        for (let i = 0; i < 4; i++) this.tone('sine', rr(2200, 4800), rr(2000, 4400), rr(0.08, 0.25), 0.12 * v, i * rr(0.01, 0.04));
        this.noise(0.18, 'highpass', 4000, 6000, 0.25 * v, 1); break;
      case 'crash': this.noise(0.45, 'lowpass', 2500, 200, 0.6 * v, 1); this.tone('sine', 120, 40, 0.3, 0.6 * v); break;
      case 'thud': this.tone('sine', 140, 45, 0.16, 0.45 * v); this.noise(0.08, 'lowpass', 800, 150, 0.25 * v); break;
      case 'clink': this.tone('sine', rr(2600, 3400), rr(2600, 3400), 0.07, 0.08 * v); break;
      case 'splat': this.noise(0.25, 'lowpass', 900, 120, 0.6, 3); this.tone('sine', 200, 60, 0.2, 0.4); break;
      case 'crunch': this.noise(0.2, 'bandpass', 1500, 400, 0.5, 2); break;
      case 'clang': this.tone('square', 520, 500, 0.25, 0.12); this.tone('sine', 1310, 1290, 0.35, 0.15); break;
      case 'pop': this.noise(0.06, 'bandpass', 1400, 700, 0.9, 1.5); this.tone('sine', 900, 200, 0.05, 0.4); break;
      case 'cork': this.tone('sine', 280, 1100, 0.09, 0.6); this.noise(0.25, 'highpass', 3000, 7000, 0.18, 1, 0.05); break;
      case 'bark': this.tone('sawtooth', 700, 520, 0.09, 0.25); this.tone('sawtooth', 760, 560, 0.1, 0.25, 0.13); break;
      case 'whoa': { const o = this.tone('sawtooth', 380, 160, 0.75, 0.16, 0, 'lin'); o.detune && o.detune.setValueAtTime(0, this.ctx.currentTime); break; }
      case 'eh': this.tone('sawtooth', 160, 260, 0.22, 0.18, 0, 'lin'); break;
      case 'hmph': this.tone('sawtooth', 180, 120, 0.18, 0.15); break;
      case 'boing': { const o = this.tone('sine', 180, 520, 0.35, 0.3, 0, 'lin'); break; }
      case 'twang': this.tone('triangle', 420, 140, 0.4, 0.3); break;
      case 'screech': this.tone('sine', 1800, 2600, 0.5, 0.12, 0, 'lin'); break;
      case 'timber': this.noise(1.6, 'lowpass', 600, 60, 0.8, 1); this.tone('sine', 70, 30, 1.4, 0.7); this.tone('sawtooth', 220, 90, 0.9, 0.1, 0.1); break;
      case 'kaching':
        this.tone('square', 1318, 1318, 0.12, 0.12); this.tone('square', 1760, 1760, 0.4, 0.12, 0.09);
        this.noise(0.15, 'highpass', 5000, 8000, 0.2, 1, 0.09); break;
      case 'tick': this.tone('triangle', 500 + 90 * k, 500 + 90 * k, 0.06, 0.15); break;
      case 'fanfare': [523, 659, 784, 1046].forEach((f, i) => this.tone('square', f, f, 0.22, 0.09, i * 0.11)); break;
      case 'sad': [392, 370, 349].forEach((f, i) => this.tone('triangle', f, f * 0.98, 0.3, 0.15, i * 0.22)); break;
      // Nan: bright and quick, with a tremble
      case 'nan': this.voice('triangle', 620, 820, 0.12, 0.22, 0, 9, 30); this.voice('triangle', 700, 980, 0.16, 0.22, 0.14, 9, 30); break;
      case 'nanfall': this.voice('triangle', 900, 380, 0.5, 0.24, 0, 10, 45); break;
      // Dev: three panicky rising 'woah's
      case 'dev': [0, 0.16, 0.32].forEach((d, i) => this.voice('sawtooth', 240 + i * 50, 330 + i * 70, 0.14, 0.12, d, 6, 10)); break;
      // Keith: one low, put-upon grumble
      case 'keith': this.voice('square', 130, 95, 0.4, 0.09, 0, 5, 8); this.tone('sine', 110, 80, 0.4, 0.15); break;
      case 'squelch': this.noise(0.3, 'bandpass', 500, 2200, 0.35, 4); this.tone('sine', 260, 520, 0.18, 0.12, 0.04, 'lin'); break;
      case 'snuff': this.noise(0.2, 'highpass', 2000, 800, 0.12, 1); break;
      case 'hiss': this.noise(1.6, 'highpass', 2500, 5200, 0.32, 0.7); this.noise(0.35, 'bandpass', 1200, 3200, 0.3, 2); break;
      case 'zap': this.tone('sawtooth', 120, 55, 0.45, 0.2, 0, 'lin'); this.noise(0.25, 'highpass', 3000, 1500, 0.35, 1); this.tone('square', 60, 48, 0.6, 0.08, 0.06); break;
      // Chef Barry: one long, wounded vowel
      case 'chef': this.voice('sawtooth', 300, 170, 0.4, 0.13, 0, 6, 14); break;
      case 'rumble': this.noise(0.9, 'lowpass', 320, 80, 0.4, 1); this.tone('sine', 55, 40, 0.8, 0.3); break;
      case 'find': [880, 1175, 1568].forEach((f, i) => this.tone('sine', f, f, 0.14, 0.14, i * 0.07)); break;
    }
  },
};

/* ======================================================================
   CANVAS + CAMERA
   ====================================================================== */
const cv = $('c'), ctx = cv.getContext('2d');
const VIEW = { x: -10, y: 22, w: 1020, h: 628 };
const cam = { s: 1, ox: 0, oy: 0, cw: 0, ch: 0, dpr: 1, base: { s: 1, ox: 0, oy: 0 }, portrait: false,
  wide: false, sW: 1, availTop: 0, availH: 0, v: null, t: null, focus: null, userT: -1e9 };
const sceneW = () => SCENE.width || 1000;
let bg = null;

function resize() {
  cam.dpr = Math.min(2, window.devicePixelRatio || 1);
  cam.cw = window.innerWidth; cam.ch = window.innerHeight;
  cv.width = Math.round(cam.cw * cam.dpr); cv.height = Math.round(cam.ch * cam.dpr);
  const landscape = cam.cw > cam.ch * 1.25;
  const topI = landscape ? 0 : 96, botI = landscape ? 0 : 84;
  cam.portrait = !landscape;
  cam.s = Math.min(cam.cw / VIEW.w, (cam.ch - topI - botI) / VIEW.h);
  cam.ox = (cam.cw - VIEW.w * cam.s) / 2 - VIEW.x * cam.s;
  cam.oy = topI + ((cam.ch - topI - botI) - VIEW.h * cam.s) / 2 - VIEW.y * cam.s;
  cam.base = { s: cam.s, ox: cam.ox, oy: cam.oy };
  // wide scenes: height fills the screen and you pan along; see updateCamera
  cam.availTop = topI; cam.availH = cam.ch - topI - botI; cam.sW = cam.availH / VIEW.h;
  cam.wide = sceneW() > 1000;
  if (cam.wide) { if (!cam.v) camOverview(true); else { camClamp(cam.t); camClamp(cam.v); } }
  $('rotate').classList.toggle('show', !landscape && G.state === 'title');
  buildBackground();
  updateRooms();
}

/* ---- wide-scene camera: a target view the real view eases towards ---- */
function zLimits() { return { zMin: Math.min(1, cam.cw / (sceneW() + 40) / cam.sW), zMax: 2.4 }; }
function camClamp(v) {
  const L = zLimits(); v.z = clamp(v.z, L.zMin, L.zMax);
  const s = cam.sW * v.z, hw = cam.cw / s / 2, hh = cam.availH / s / 2, W = sceneW();
  v.cx = 2 * hw >= W + 40 ? W / 2 : clamp(v.cx, -20 + hw, W + 20 - hw);
  v.cy = 2 * hh >= VIEW.h ? VIEW.y + VIEW.h / 2 : clamp(v.cy, VIEW.y + hh, VIEW.y + VIEW.h - hh);
  return v;
}
function camSet(cx, cy, z, snap) { cam.t = camClamp({ cx, cy, z }); if (snap || !cam.v) cam.v = { ...cam.t }; }
function camOverview(snap) { camSet(sceneW() / 2, VIEW.y + VIEW.h / 2, 0.01, snap); }
function camLook(x, y, z, snap) { camSet(x, y == null ? VIEW.y + VIEW.h / 2 : y, z == null ? Math.max(1, cam.t ? cam.t.z : 1) : z, snap); }
const overview = () => cam.wide && cam.t && cam.t.z < 0.9;
/* While a chain plays out, keep the newest moving link of it on screen. */
function followAction() {
  const s = G.sim; let best = null, bs = -1;
  for (const o of s.objs) {
    if (o.dead || !o.depth || o.body.isStatic || o.kind === 'balloon' || o.kind === 'cork') continue;
    const sp = o.body.speed, active = sp > 0.6 || o.spray > 0 || (o.t.runner && o.state === 'run');
    if (!active) continue;
    const sc = o.depth * 10 + Math.min(sp, 9);
    if (sc > bs) { bs = sc; best = o; }
  }
  if (best) cam.focus = { x: best.body.position.x, y: best.body.position.y };
  if (!cam.focus) return;
  const t = cam.t, sz = cam.sW * t.z, hw = cam.cw / sz / 2, hh = cam.availH / sz / 2;
  t.cx = clamp(t.cx, cam.focus.x - hw * 0.45, cam.focus.x + hw * 0.45);
  if (t.z > 1) t.cy = clamp(t.cy, cam.focus.y - hh * 0.4, cam.focus.y + hh * 0.4);
  camClamp(t);
}
/* On narrow portrait screens the camera eases in on the picked object while
   aiming, then back out to the whole marquee for the chain reaction. */
const ZOOM = 2.1;
function updateCamera(dt) {
  if (cam.wide) {
    if (G.state === 'run' && G.sim && performance.now() - cam.userT > 2500) followAction();
    const v = cam.v, t = cam.t, k = 1 - Math.exp(-dt / (G.state === 'run' ? 240 : 160));
    v.z = Math.exp(Math.log(v.z) + (Math.log(t.z) - Math.log(v.z)) * k);
    v.cx += (t.cx - v.cx) * k; v.cy += (t.cy - v.cy) * k;
    camClamp(v);
    cam.s = cam.sW * v.z;
    cam.ox = cam.cw / 2 - v.cx * cam.s;
    cam.oy = cam.availTop + cam.availH / 2 - v.cy * cam.s;
    updateRoomView();
    return;
  }
  const want = cam.portrait && G.state === 'aim' && G.sel ? 1 : 0;
  G.zoomT += (want - G.zoomT) * Math.min(1, dt / (want ? 140 : 90));
  if (Math.abs(want - G.zoomT) < 0.002) G.zoomT = want;
  const b = cam.base, t = G.zoomT * G.zoomT * (3 - 2 * G.zoomT);
  if (G.sel) G.focus = { x: G.sel.body.position.x, y: G.sel.body.position.y - 40 };
  const z = 1 + (ZOOM - 1) * t, s = b.s * z;
  const vcx = VIEW.x + VIEW.w / 2, vcy = VIEW.y + VIEW.h / 2;
  const scx = vcx * b.s + b.ox, scy = vcy * b.s + b.oy;
  let fx = vcx, fy = vcy;
  if (G.focus) {
    const halfW = cam.cw / s / 2, halfH = (VIEW.h * b.s) / s / 2;
    fx = clamp(G.focus.x, VIEW.x + halfW, VIEW.x + VIEW.w - halfW);
    fy = clamp(G.focus.y, VIEW.y + halfH, VIEW.y + VIEW.h - halfH);
    fx = vcx + (fx - vcx) * t; fy = vcy + (fy - vcy) * t;
  }
  cam.s = s; cam.ox = scx - fx * s; cam.oy = scy - fy * s;
}
const toWorld = (sx, sy) => ({ x: (sx - cam.ox) / cam.s, y: (sy - cam.oy) / cam.s });
const toScreen = (wx, wy) => ({ x: wx * cam.s + cam.ox, y: wy * cam.s + cam.oy });

/* ======================================================================
   DRAW HELPERS
   ====================================================================== */
const LW = 3.2;
function rrect(c, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function fs(c, fill, lw) { if (fill) { c.fillStyle = fill; c.fill(); } if (lw !== 0) { c.lineWidth = lw || LW; c.strokeStyle = INK; c.stroke(); } }
function box(c, x, y, w, h, r, fill, lw) { c.beginPath(); rrect(c, x, y, w, h, r); fs(c, fill, lw); }
function circ(c, x, y, r, fill, lw) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); fs(c, fill, lw); }
function ell(c, x, y, rx, ry, fill, lw, rotA = 0) { c.beginPath(); c.ellipse(x, y, rx, ry, rotA, 0, Math.PI * 2); fs(c, fill, lw); }
function shine(c, x, y, w, h, a = 0.45) { c.fillStyle = `rgba(255,255,255,${a})`; c.beginPath(); rrect(c, x, y, w, h, Math.min(w, h) / 2); c.fill(); }
function line(c, pts, w, col) { c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.lineWidth = w; c.strokeStyle = col || INK; c.stroke(); }
/* thick limb: ink outline then colour */
function limb(c, pts, w, col) {
  c.lineCap = 'round'; c.lineJoin = 'round';
  const path = () => { c.beginPath(); c.moveTo(pts[0], pts[1]); if (pts.length === 6) c.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]); else for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); };
  path(); c.lineWidth = w + LW * 2; c.strokeStyle = INK; c.stroke();
  path(); c.lineWidth = w; c.strokeStyle = col; c.stroke();
}
function eye(c, x, y, r, mode, look = 0, T = 0) {
  c.lineCap = 'round';
  if (mode === 'closed') { c.beginPath(); c.arc(x, y - r * 0.3, r, 0.15 * Math.PI, 0.85 * Math.PI); c.lineWidth = 2.6; c.strokeStyle = INK; c.stroke(); return; }
  if (mode === 'half') {
    circ(c, x, y, r, '#fff', 2.4); circ(c, x + look * r * 0.35, y + r * 0.2, r * 0.45, INK, 0);
    c.beginPath(); c.moveTo(x - r - 1, y - 1); c.lineTo(x + r + 1, y - 1); c.arc(x, y, r + 1, 0, Math.PI, true); c.fillStyle = '#f0b898'; c.fill(); c.lineWidth = 2.4; c.strokeStyle = INK; c.stroke();
    return;
  }
  if (mode === 'spiral') {
    circ(c, x, y, r * 1.1, '#fff', 2.4);
    c.beginPath(); for (let i = 0; i < 26; i++) { const a = i * 0.55 + T * 0.012, rad = (i / 26) * r; c.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad); }
    c.lineWidth = 1.8; c.strokeStyle = INK; c.stroke(); return;
  }
  const big = mode === 'wide';
  circ(c, x, y, big ? r * 1.35 : r, '#fff', 2.4);
  circ(c, x + look * r * 0.3, y, big ? r * 0.38 : r * 0.55, INK, 0);
  circ(c, x + look * r * 0.3 - r * 0.15, y - r * 0.2, r * 0.16, '#fff', 0);
}

/* ======================================================================
   OBJECT ARTWORK (local coordinates, design centre at 0,0)
   ====================================================================== */
const DRAW = {
  pole(c, o) {
    const h = o.h;
    box(c, -7, -h / 2, 14, h, 4, '#c98b52');
    c.fillStyle = '#a86c39'; for (let y = -h / 2 + 30; y < h / 2 - 10; y += 70) c.fillRect(-5, y, 10, 3);
    shine(c, -4, -h / 2 + 6, 3, h - 12, 0.3);
    box(c, -10, -h / 2 - 6, 20, 10, 3, '#f5b82e');
    box(c, -10, h / 2 - 8, 20, 8, 2, '#8a5a32');
  },
  table(c, o) {
    const w = o.w, h = o.h, top = -h / 2;
    box(c, -w / 2 + 8, h / 2 - 12, 8, 12, 2, '#9a6235'); box(c, w / 2 - 16, h / 2 - 12, 8, 12, 2, '#9a6235');
    c.beginPath(); c.moveTo(-w / 2 - 4, top); c.lineTo(w / 2 + 4, top); c.lineTo(w / 2 + 6, h / 2 - 14);
    const n = Math.max(4, Math.round(w / 22)); const step = (w + 12) / n;
    for (let i = 0; i < n; i++) { const x0 = w / 2 + 6 - i * step; c.quadraticCurveTo(x0 - step / 2, h / 2 - 4, x0 - step, h / 2 - 14); }
    c.closePath(); fs(c, '#fffaf2');
    c.save(); c.clip(); c.fillStyle = '#f3e6d6'; for (let x = -w / 2 + 6; x < w / 2; x += 22) c.fillRect(x, top + 16, 3, h); c.restore();
    box(c, -w / 2 - 4, top + 8, w + 8, 9, 2, '#ff8fb8', 2.4);
    box(c, -w / 2 - 5, top - 2, w + 10, 8, 3, '#fff', 2.8);
    if (o.broken) {
      c.beginPath(); c.moveTo(-4, top); c.lineTo(4, top + 14); c.lineTo(-6, top + 26); c.lineTo(6, top + 40); c.lineTo(-2, h / 2 - 12);
      c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
    }
  },
  chair(c, o) {
    const g = '#e9b949';
    box(c, -26, -48, 8, 48, 3, g); box(c, -26, -48, 8, 8, 3, '#f5d06a');
    for (const y of [-38, -26, -14]) box(c, -25, y, 6, 3, 1, '#c9962e', 1.5);
    if (o.broken) { c.save(); c.translate(19, 6); c.rotate(0.5); box(c, 0, 0, 6, 42, 2, g); c.restore(); }
    else box(c, 19, 6, 6, 42, 2, g);
    box(c, -25, 6, 6, 42, 2, g);
    box(c, -22, 26, 44, 4, 2, '#c9962e', 2);
    box(c, -27, -4, 54, 10, 4, '#ff8fb8');
    shine(c, -22, -2, 30, 3, 0.5);
  },
  bottle(c, o) {
    c.beginPath(); c.moveTo(-9, 27); c.lineTo(-9, -4); c.quadraticCurveTo(-9, -14, -4, -17); c.lineTo(-4, -27); c.lineTo(4, -27); c.lineTo(4, -17);
    c.quadraticCurveTo(9, -14, 9, -4); c.lineTo(9, 27); c.quadraticCurveTo(9, 29, 7, 29); c.lineTo(-7, 29); c.quadraticCurveTo(-9, 29, -9, 27); fs(c, '#2f8a55');
    box(c, -5, -28, 10, 13, 2, '#f5b82e', 2.4);
    box(c, -8, 1, 16, 15, 2, '#fff4e0', 2.2);
    c.fillStyle = '#ff5d8f'; c.beginPath(); c.arc(-2, 7, 2.2, 0, 7); c.arc(2, 7, 2.2, 0, 7); c.moveTo(-4.2, 7.6); c.lineTo(0, 12.5); c.lineTo(4.2, 7.6); c.fill();
    shine(c, -6, -4, 3, 26, 0.35);
    if (o.corked) box(c, -3.5, -34, 7, 7, 2, '#d9a066', 2.2);
  },
  candle(c, o, T) {
    box(c, -9, 17, 18, 6, 2, '#f5b82e', 2.6);
    box(c, -2.5, -6, 5, 24, 2, '#f5b82e', 2.4);
    box(c, -7, -9, 14, 4, 2, '#f5b82e', 2.4);
    box(c, -4, -23, 8, 15, 2, '#fffdf6', 2.4);
    line(c, [0, -23, 0, -26], 1.6);
    if (o.lit) drawFlame(c, 0, -27, 1, T + o.x0 * 13);
  },
  balloon(c, o) {
    const col = o.color || '#ff5d8f';
    c.beginPath(); c.moveTo(0, 20); c.lineTo(-4, 26); c.lineTo(4, 26); c.closePath(); fs(c, col, 2.2);
    c.beginPath(); c.ellipse(0, 0, 21, 23, 0, 0, Math.PI * 2); fs(c, col);
    c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(-8, -9, 5, 8, 0.5, 0, Math.PI * 2); c.fill();
  },
  uncle(c, o, T) {
    const awake = o.state !== 'sleep', t = (T - (o.stateT || 0));
    limb(c, [10, 22, 30, 24, 30, 40], 11, '#6b5a3a');
    box(c, 24, 38, 16, 8, 4, '#3a2a20', 2.4);
    ell(c, 0, 10, 23, 24, '#8a9a4b');
    c.save(); c.beginPath(); c.ellipse(0, 10, 23, 24, 0, 0, 7); c.clip();
    c.strokeStyle = 'rgba(43,24,56,.25)'; c.lineWidth = 1.5;
    for (let i = -24; i < 24; i += 7) { line(c, [i, -20, i + 8, 40], 1.5, 'rgba(43,24,56,.2)'); }
    c.restore();
    ell(c, 10, 14, 11, 15, '#fff4e0', 2.4);
    circ(c, 10, 6, 1.6, INK, 0); circ(c, 11, 14, 1.6, INK, 0); circ(c, 11, 22, 1.6, INK, 0);
    // arm
    if (awake && t < 1500) limb(c, [-6, 0, -18, -14, -10, -30], 9, '#8a9a4b');
    else limb(c, [-10, 0, -6, 16, 6, 22], 9, '#8a9a4b');
    // head
    circ(c, 4, -20, 15, '#ffcfae');
    ell(c, -9, -22, 4, 6, '#e8e8e8', 2);
    circ(c, 15, -18, 5, '#ff8a8a', 2.4);
    // party hat
    c.save(); c.translate(2, -33); c.rotate(-0.35);
    c.beginPath(); c.moveTo(-9, 0); c.lineTo(0, -22); c.lineTo(9, 0); c.closePath(); fs(c, '#33c3c9', 2.4);
    circ(c, -2, -8, 2, '#ffd23f', 0); circ(c, 3, -4, 2, '#ff5d8f', 0); circ(c, 0, -22, 3.5, '#ffd23f', 2);
    c.restore();
    // moustache
    c.beginPath(); c.ellipse(10, -12, 9, 4, 0.1, 0, Math.PI * 2); fs(c, '#f2f2f2', 2.2);
    if (awake) {
      eye(c, 3, -23, 4.2, 'wide', 1);
      eye(c, 12, -24, 4.2, 'wide', 1);
      ell(c, 10, -5, 4, 5, '#7a2030', 2.2);
      line(c, [-1, -32, 7, -31], 2.4); line(c, [10, -32, 17, -33], 2.4);
    } else {
      eye(c, 4, -22, 3.5, 'closed'); eye(c, 12, -22, 3.5, 'closed');
      const s = 1 + 0.25 * Math.sin(T / 400); ell(c, 10, -5, 2.5 * s, 2 * s, '#7a2030', 2);
    }
  },
  dog(c, o, T) {
    const st = o.state, run = st === 'run', f = o.face || 1;
    c.save(); c.scale(f, 1);
    const ph = run ? T / 40 : 0;
    const legs = [-26, -16, 14, 24];
    legs.forEach((x, i) => {
      const sw = run ? Math.sin(ph + i * 1.6) * 6 : 0;
      limb(c, [x, 6, x + sw, 15], 5, '#a8521f');
    });
    // tail
    const wag = st === 'sleep' ? 0 : Math.sin(T / (run ? 50 : 120)) * 0.6;
    c.save(); c.translate(-33, -3); c.rotate(-0.6 + wag); limb(c, [0, 0, -6, -6, -10, -14], 4, '#c8692c'); c.restore();
    box(c, -36, -11, 66, 22, 11, '#c8692c');
    ell(c, -4, 4, 18, 5, '#e89a5c', 0);
    box(c, 15, -11, 6, 22, 3, '#ff5d8f', 2.2);
    circ(c, 18, 10, 3, '#ffd23f', 1.8);
    // head
    circ(c, 30, -7, 12, '#c8692c');
    ell(c, 41, -3, 10, 6.5, '#d77c3e');
    circ(c, 50, -5, 3.2, INK, 0);
    // ear
    const flap = run ? -0.9 + Math.sin(T / 60) * 0.3 : st === 'sleep' ? 0.1 : -0.2;
    c.save(); c.translate(24, -12); c.rotate(flap); ell(c, 0, 8, 5, 10, '#8f4419', 2.4); c.restore();
    if (run || st === 'pant') { c.beginPath(); c.ellipse(42, 4, 3.5, 6, 0.3, 0, 7); fs(c, '#ff7aa0', 2); }
    if (st === 'sleep') eye(c, 33, -10, 3.5, 'closed');
    else if (st === 'dazed') eye(c, 33, -10, 4, 'spiral', 0, T);
    else if (st === 'grumble') { eye(c, 33, -10, 3.5, 'half', 1); }
    else eye(c, 33, -10, 3.8, 'wide', 1);
    c.restore();
  },
  waiter(c, o, T) {
    const st = o.state, flail = st === 'trip', down = st === 'down';
    // tails + legs
    c.beginPath(); c.moveTo(6, 10); c.lineTo(20, 44); c.lineTo(10, 40); c.lineTo(4, 30); fs(c, '#2a2340', 2.6);
    box(c, -12, 28, 10, 42, 3, '#2a2340'); box(c, 2, 28, 10, 42, 3, '#2a2340');
    box(c, -18, 66, 16, 9, 4, '#120d1c'); box(c, 0, 66, 15, 9, 4, '#120d1c');
    // body
    box(c, -17, -38, 34, 70, 12, '#2a2340');
    c.beginPath(); c.moveTo(-11, -38); c.lineTo(7, -38); c.lineTo(-2, 2); c.closePath(); fs(c, '#fff', 2.4);
    circ(c, -2, -12, 1.6, INK, 0); circ(c, -2, -4, 1.6, INK, 0);
    // bow tie
    c.beginPath(); c.moveTo(-2, -35); c.lineTo(-9, -39); c.lineTo(-9, -31); c.closePath(); c.moveTo(-2, -35); c.lineTo(5, -39); c.lineTo(5, -31); c.closePath(); fs(c, '#ff5d8f', 2.2);
    // arms
    const w1 = Math.sin(T / 70) * 0.6, w2 = Math.cos(T / 60) * 0.6, wob = !flail && !down ? wobbling(o) : null;
    if (down) {                       // landed: a still, splayed heap
      limb(c, [-12, -30, -32, -40, -44, -58], 8, '#2a2340'); circ(c, -45, -60, 5, '#fff', 2.4);
      limb(c, [10, -30, 30, -42, 40, -60], 8, '#2a2340'); circ(c, 41, -62, 5, '#fff', 2.4);
    } else if (wob !== null) {        // balancing: tray arm stays put, the other windmills
      limb(c, [-10, -32, -14, -8, -25, -31], 8, '#2a2340'); circ(c, -25, -31, 5, '#fff', 2.4);
      limb(c, [10, -30, 28, -36 - wob * 10, 44, -44 - wob * 16], 8, '#2a2340'); circ(c, 45, -46 - wob * 16, 5, '#fff', 2.4);
    } else if (flail) {
      limb(c, [-12, -30, -30 + w1 * 10, -52, -26 + w1 * 14, -70], 8, '#2a2340');
      circ(c, -26 + w1 * 14, -72, 5, '#fff', 2.4);
      limb(c, [10, -30, 26 + w2 * 8, -48, 22 + w2 * 14, -66], 8, '#2a2340');
      circ(c, 22 + w2 * 14, -68, 5, '#fff', 2.4);
    } else {
      limb(c, [-10, -32, -14, -8, -25, -31], 8, '#2a2340');
      circ(c, -25, -31, 5, '#fff', 2.4);
      limb(c, [10, -30, 16, -10, 12, 4], 8, '#2a2340');
      circ(c, 12, 6, 5, '#fff', 2.4);
    }
    // head
    circ(c, -2, -56, 17, '#ffc9a0');
    c.beginPath(); c.moveTo(-18, -60); c.quadraticCurveTo(-14, -78, 2, -74); c.quadraticCurveTo(16, -72, 15, -56); c.quadraticCurveTo(8, -66, -18, -60); fs(c, '#1b1426', 2.4);
    ell(c, -18, -54, 5, 4, '#ffb48a', 2.2);
    // moustache
    c.beginPath(); c.moveTo(-6, -47); c.quadraticCurveTo(-12, -52, -18, -46); c.quadraticCurveTo(-21, -43, -23, -47); c.quadraticCurveTo(-18, -41, -12, -45); c.quadraticCurveTo(-8, -43, -6, -47); fs(c, '#1b1426', 1.8);
    if (flail) { eye(c, -9, -60, 4, 'wide', -1); eye(c, 1, -61, 4, 'wide', -1); ell(c, -10, -42, 4, 5, '#7a2030', 2.2); }
    else if (down) { eye(c, -9, -60, 4, 'spiral', 0, T); eye(c, 1, -61, 4, 'spiral', 0, T); }
    else if (wob !== null) { eye(c, -9, -60, 4, 'wide', -1); eye(c, 1, -61, 4, 'wide', -1); line(c, [-15, -70, -6, -73], 2.4); wavyMouth(c, -9, -40); }
    else { eye(c, -9, -60, 3.6, 'half', -1); eye(c, 0, -61, 3.6, 'half', -1); line(c, [-14, -67, -5, -69], 2.4); }
  },
  tray(c, o) {
    if (o.broken) { c.beginPath(); c.moveTo(-30, -2); c.quadraticCurveTo(0, 8, 30, -2); c.lineTo(30, 3); c.quadraticCurveTo(0, 12, -30, 3); c.closePath(); fs(c, '#dfe3ec', 2.4); return; }
    box(c, -31, -3, 62, 6, 3, '#dfe3ec', 2.6); shine(c, -24, -2, 40, 2, 0.8);
  },
  flute(c) {
    c.beginPath(); c.moveTo(-5, -15); c.lineTo(5, -15); c.lineTo(4, 2); c.quadraticCurveTo(0, 5, -4, 2); c.closePath();
    c.fillStyle = 'rgba(225,245,255,.6)'; c.fill();
    c.save(); c.clip(); c.fillStyle = '#ffd96b'; c.fillRect(-6, -9, 12, 16); c.fillStyle = '#fff'; c.fillRect(-2, -6, 1.5, 1.5); c.fillRect(1, -2, 1.5, 1.5); c.restore();
    c.lineWidth = 2.2; c.strokeStyle = INK; c.stroke();
    line(c, [0, 4, 0, 13], 2.2); ell(c, 0, 13.5, 5.5, 1.6, '#e8f6ff', 1.8);
  },
  coupe(c) {
    c.beginPath(); c.moveTo(-12, -10); c.quadraticCurveTo(-11, -1, 0, -1); c.quadraticCurveTo(11, -1, 12, -10); c.closePath();
    c.fillStyle = 'rgba(225,245,255,.6)'; c.fill();
    c.save(); c.clip(); c.fillStyle = '#ffd96b'; c.fillRect(-13, -7.5, 26, 8); c.restore();
    c.lineWidth = 2.2; c.strokeStyle = INK; c.stroke();
    line(c, [0, -1, 0, 9], 2.2); ell(c, 0, 9.5, 8, 1.8, '#e8f6ff', 1.8);
    shine(c, -8, -9, 5, 2, 0.8);
  },
  speaker(c, o) {
    box(c, -32, -33, 64, 66, 6, '#2d2a3a');
    box(c, -26, -27, 52, 54, 5, '#3d3950', 2);
    circ(c, 0, 8, 17, '#5a5670', 2.6); circ(c, 0, 8, 8, '#25222f', 2.2);
    circ(c, 0, -16, 6, '#5a5670', 2.2);
    circ(c, 21, -22, 2.5, o.broken ? '#555' : '#4dffd2', 0);
    shine(c, -28, -30, 40, 3, 0.2);
    if (o.broken) { line(c, [-20, -27, -8, -10, -14, 4, 2, 20], 2.4, '#fff4e0'); line(c, [18, 27, 10, 14, 20, 4], 2.4, '#fff4e0'); }
  },
  cake(c, o, T) {
    if (o.broken) {
      c.beginPath(); c.moveTo(-44, 46); c.quadraticCurveTo(-46, 22, -24, 24); c.quadraticCurveTo(-18, 6, 0, 14); c.quadraticCurveTo(20, 2, 26, 22); c.quadraticCurveTo(48, 22, 44, 46); c.closePath(); fs(c, '#fff6e8');
      c.beginPath(); c.moveTo(-30, 26); c.quadraticCurveTo(-20, 34, -12, 24); c.quadraticCurveTo(0, 34, 10, 20); c.quadraticCurveTo(20, 32, 30, 24); c.lineWidth = 3; c.strokeStyle = '#ff8fb8'; c.stroke();
      circ(c, -8, 30, 3, '#ff5d8f', 1.8); circ(c, 14, 34, 3, '#ff5d8f', 1.8); circ(c, 30, 38, 2.5, '#ff5d8f', 1.8);
      c.save(); c.translate(24, 14); c.rotate(1.2); drawHeart(c, 0, 0, 7, '#ff5d8f'); c.restore();
      return;
    }
    const tier = (x, y, w, h) => {
      box(c, x, y, w, h, 6, '#fff6e8');
      c.beginPath(); c.moveTo(x + 2, y + 2); const n = Math.round(w / 12);
      for (let i = 0; i < n; i++) { const xa = x + 2 + (i + 0.5) * (w - 4) / n, xb = x + 2 + (i + 1) * (w - 4) / n; c.quadraticCurveTo(xa, y + 14, xb, y + 3); }
      c.lineTo(x + w - 2, y + 2); c.closePath(); c.fillStyle = '#ff9cc0'; c.fill();
      for (let i = 0; i < n; i++) circ(c, x + 6 + i * (w - 12) / Math.max(1, n - 1), y + h - 6, 2, '#fff', 1.2);
    };
    tier(-38, 10, 76, 36); tier(-29, -18, 58, 28); tier(-20, -40, 40, 22);
    drawHeart(c, 0, -48, 8, '#ff5d8f');
  },
  chandelier(c, o, T) {
    const br = o.broken;
    circ(c, 0, -21, 4, null, 2.6);
    box(c, -4, -18, 8, 20, 3, '#f5b82e', 2.6);
    c.lineCap = 'round';
    const arm = () => { c.beginPath(); c.moveTo(-44, -6); c.quadraticCurveTo(0, br ? 36 : 26, 44, br ? 4 : -6); };
    arm(); c.lineWidth = 9; c.strokeStyle = INK; c.stroke(); arm(); c.lineWidth = 4.5; c.strokeStyle = '#f5b82e'; c.stroke();
    circ(c, 0, 6, 7, '#f5b82e', 2.6);
    for (const x of [-33, -11, 11, 33]) {
      if (br && (x === -11 || x === 33)) continue;
      const y = 8 + (1 - Math.pow(x / 44, 2)) * 6;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x - 4, y + 7); c.lineTo(x, y + 14); c.lineTo(x + 4, y + 7); c.closePath(); fs(c, '#bdf0ff', 2);
    }
    for (const x of [-44, 44, 0]) {
      const y = x === 0 ? -6 : -6;
      if (x === 0) continue;
      box(c, x - 3, y - 12, 6, 12, 2, '#fffdf6', 2.2);
      if (!br) drawFlame(c, x, y - 15, 0.8, T + x * 31);
    }
  },
  plinth(c, o) {
    box(c, -22, -36, 44, 70, 2, '#efe9f3');
    c.strokeStyle = 'rgba(123,79,214,.35)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-14, -30); c.quadraticCurveTo(-4, -6, -12, 10); c.moveTo(8, -10); c.quadraticCurveTo(14, 10, 6, 30); c.stroke();
    box(c, -28, -44, 56, 10, 3, '#f8f4fb'); box(c, -28, 32, 56, 10, 3, '#f8f4fb');
    if (o.broken) line(c, [-6, -34, 4, -14, -4, 4, 6, 30], 2.6);
  },
  swan(c, o, T) {
    const ice = 'rgba(178,234,255,.92)';
    ell(c, 4, 14, 26, 13, ice);
    c.beginPath(); c.moveTo(-2, 8); c.quadraticCurveTo(14, -6, 28, 4); c.quadraticCurveTo(20, 16, 2, 16); c.closePath(); fs(c, 'rgba(210,245,255,.95)', 2.4);
    limb(c, [-14, 10, -22, -8, -10, -18], 7, ice);
    circ(c, -8, -21, 7, ice);
    c.beginPath(); c.moveTo(-14, -22); c.lineTo(-22, -19); c.lineTo(-14, -18); fs(c, '#9fdcf5', 2);
    circ(c, -8, -23, 1.6, INK, 0);
    const s = (Math.sin(T / 300) + 1) / 2;
    c.fillStyle = `rgba(255,255,255,${0.5 + s * 0.5})`; c.beginPath(); c.moveTo(14, -2); c.lineTo(16, 3); c.lineTo(21, 5); c.lineTo(16, 7); c.lineTo(14, 12); c.lineTo(12, 7); c.lineTo(7, 5); c.lineTo(12, 3); c.fill();
    box(c, -22, 24, 46, 5, 2, 'rgba(178,234,255,.8)', 2);
  },
  gift(c, o) {
    const w = o.w, h = o.h;
    if (o.broken) { c.save(); c.translate(0, h * 0.2); c.scale(1.15, 0.6); }
    box(c, -w / 2, -h / 2, w, h, 3, o.color || '#7b4fd6');
    c.fillStyle = '#ffd23f'; c.fillRect(-3, -h / 2 + 1.5, 6, h - 3); c.fillRect(-w / 2 + 1.5, -3, w - 3, 6);
    c.beginPath(); c.ellipse(-5, -h / 2 - 3, 5, 3.5, -0.4, 0, 7); c.moveTo(10, -h / 2 - 3); c.ellipse(5, -h / 2 - 3, 5, 3.5, 0.4, 0, 7); fs(c, '#ffd23f', 2);
    if (o.broken) { line(c, [-w / 2 + 3, -4, -2, 2, w / 2 - 4, -5], 2); c.restore(); }
  },
  cork(c) { box(c, -5, -4, 10, 8, 3, '#d9a066', 2.2); },
};

/* ---------------- supermarket artwork ---------------- */
const SKIN = '#ffcfae';
// a character's current reaction, for poses (render-only; never touches the sim)
function reactOf(o) { const r = G.react[o.id]; return r ? { type: r.type, age: (G.animT - r.t0) / 16.67 } : null; }
function wobbling(o) { const r = reactOf(o); return r && r.type === 'wobble' && r.age < 90 ? Math.sin(r.age / 3.2) * Math.exp(-r.age / 40) : null; }
function wavyMouth(c, x, y) { c.beginPath(); c.moveTo(x - 6, y); c.quadraticCurveTo(x - 3, y - 3, x, y); c.quadraticCurveTo(x + 3, y + 3, x + 6, y); c.lineWidth = 2.2; c.strokeStyle = INK; c.stroke(); }
function face(c, x, y, mood, T, look = 1) {
  // mood: calm | bored | wide | spiral | shut | grit
  if (mood === 'spiral') { eye(c, x - 5, y, 3.6, 'spiral', 0, T); eye(c, x + 5, y, 3.6, 'spiral', 0, T); return; }
  if (mood === 'shut') { eye(c, x - 5, y, 3.2, 'closed'); eye(c, x + 5, y, 3.2, 'closed'); return; }
  if (mood === 'bored') { eye(c, x - 5, y, 3.4, 'half', look); eye(c, x + 5, y, 3.4, 'half', look); return; }
  if (mood === 'wide') { eye(c, x - 5, y, 3.6, 'wide', look); eye(c, x + 5, y, 3.6, 'wide', look); return; }
  eye(c, x - 5, y, 3.2, 'open', look); eye(c, x + 5, y, 3.2, 'open', look);
  if (mood === 'grit') { line(c, [x - 9, y - 7, x - 2, y - 5], 2.4); line(c, [x + 2, y - 5, x + 9, y - 7], 2.4); }
}
Object.assign(DRAW, {
  tin(c, o) {
    const dent = o.broken;
    if (dent) { c.save(); c.rotate(0.06); }
    box(c, -12, -14, 24, 28, 3, '#c9ced8');
    box(c, -12, -9, 24, 17, 1, o.def.color || '#e8503a', 2);
    c.fillStyle = '#fff4e0'; c.font = `900 6px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('BEANS', 0, -1);
    c.fillStyle = '#f2b33d'; c.beginPath(); c.arc(0, 4, 2.4, 0, 7); c.fill();
    shine(c, -9, -12, 3, 22, 0.35);
    if (dent) { line(c, [4, -14, 2, -6, 6, 0], 2); c.restore(); }
  },
  sample(c, o) {
    box(c, -5.5, -5.5, 11, 11, 2, o.color || '#ffd23f', 2);
    line(c, [0, -5, 1, -14], 1.6, '#c9962e'); circ(c, 1, -15, 1.6, '#ff5d8f', 1.2);
  },
  stand(c, o) {
    const w = o.w, h = o.h, top = -h / 2;
    box(c, -w / 2 + 8, top + 8, 8, h - 8, 2, '#d6d1c8'); box(c, w / 2 - 16, top + 8, 8, h - 8, 2, '#d6d1c8');
    box(c, -w / 2 + 2, top + 22, w - 4, h - 30, 4, '#fff8ea');
    c.fillStyle = '#ff5d8f'; c.font = `900 13px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('FREE', 0, top + 42);
    c.fillStyle = INK; c.font = `800 9px ${FONT}`; c.fillText('TRY ME', 0, top + 56);
    box(c, -w / 2 - 3, top - 2, w + 6, 10, 3, '#33c3c9');
    if (o.broken) line(c, [-6, top + 24, 4, top + 40, -4, top + 58, 6, h / 2 - 8], 2.6);
  },
  nan(c, o, T) {
    const st = o.state, f = o.face || 1, run = st === 'run', down = st === 'slip' || o.hit && st !== 'run' && st !== 'notice';
    c.save(); c.scale(f, 1);
    const ph = run ? T / 55 : 0;
    // legs + sensible shoes
    const l1 = run ? Math.sin(ph) * 7 : 0, l2 = -l1;
    limb(c, [-7, 30, -7 + l1, 50], 6, '#f2c2a0'); limb(c, [7, 30, 7 + l2, 50], 6, '#f2c2a0');
    box(c, -13 + l1, 46, 14, 7, 3, '#5a3a2a', 2.2); box(c, 1 + l2, 46, 14, 7, 3, '#5a3a2a', 2.2);
    // coat
    c.beginPath(); c.moveTo(-17, -18); c.quadraticCurveTo(-22, 20, -19, 34); c.lineTo(19, 34); c.quadraticCurveTo(22, 20, 17, -18); c.closePath(); fs(c, '#7f5ab8');
    for (const y of [-8, 6, 20]) circ(c, 4, y, 2, '#ffd23f', 1.4);
    // handbag: hangs, or flies up when she goes
    if (st === 'slip') { const fl = Math.sin(T / 50) * 4; line(c, [-14, -14, -26, -44 + fl], 2); box(c, -34, -56 + fl, 14, 12, 3, '#e8503a', 2.2); }
    else { line(c, [-16, -8, -24, 4], 2); box(c, -30, 2, 14, 12, 3, '#e8503a', 2.2); }
    // arms: pushing forward when running, up when noticing, everywhere when slipping
    if (st === 'slip') {
      const w = Math.sin(T / 45) * 5;
      limb(c, [12, -12, 22, -28 + w, 18, -42 + w], 6, '#7f5ab8'); circ(c, 18, -44 + w, 4, SKIN, 2);
      limb(c, [-12, -12, -18, -26 - w], 6, '#7f5ab8'); circ(c, -18, -28 - w, 4, SKIN, 2);
    } else if (st === 'notice') { limb(c, [12, -12, 22, -30], 6, '#7f5ab8'); circ(c, 23, -32, 4, SKIN, 2); }
    else if (run) { limb(c, [12, -10, 28, -4], 6, '#7f5ab8'); circ(c, 30, -4, 4, SKIN, 2); }
    else limb(c, [12, -12, 16, 8], 6, '#7f5ab8');
    // head, curls, specs
    circ(c, 0, -32, 15, SKIN);
    for (const [x, y] of [[-12, -42], [-5, -48], [3, -49], [11, -44], [-14, -33]]) circ(c, x, y, 6, '#e9e6f2', 2);
    const mood = st === 'slip' ? 'wide' : down ? 'spiral' : st === 'notice' || run ? 'grit' : 'calm';
    face(c, 4, -32, mood, T, 1);
    if (st === 'notice') { line(c, [-4, -43, 2, -45], 2.2); line(c, [7, -45, 13, -43], 2.2); }
    if (mood !== 'spiral') { c.beginPath(); c.arc(-1, -32, 5, 0, 7); c.moveTo(14, -32); c.arc(9, -32, 5, 0, 7); c.lineWidth = 1.6; c.strokeStyle = INK; c.stroke(); }
    if (st === 'slip') ell(c, 6, -21, 3.5, 4.5, '#7a2030', 1.8); else if (run || st === 'notice') ell(c, 6, -22, 3, 2, '#7a2030', 1.6); else line(c, [2, -22, 9, -22], 2);
    c.restore();
  },
  shopper(c, o) {
    box(c, -13, -26, 26, 44, 6, '#3f8a5c');
    c.save(); c.beginPath(); rrect(c, -13, -26, 26, 44, 6); c.clip();
    c.strokeStyle = 'rgba(230,80,58,.7)'; c.lineWidth = 3; for (let x = -12; x < 14; x += 8) { c.beginPath(); c.moveTo(x, -26); c.lineTo(x, 18); c.stroke(); }
    c.strokeStyle = 'rgba(255,210,63,.6)'; c.lineWidth = 2; for (let y = -22; y < 18; y += 8) { c.beginPath(); c.moveTo(-13, y); c.lineTo(13, y); c.stroke(); }
    c.restore(); c.beginPath(); rrect(c, -13, -26, 26, 44, 6); c.lineWidth = LW; c.strokeStyle = INK; c.stroke();
    limb(c, [-10, -26, -14, -29], 3, '#9aa0ad');
    circ(c, -6, 22, 6, '#2d2a3a', 2.4); circ(c, 8, 22, 6, '#2d2a3a', 2.4);
    if (o.broken) line(c, [-6, -20, 2, -10, -4, 0], 2);
  },
  trolley(c, o) {
    // basket
    c.beginPath(); c.moveTo(-40, -34); c.lineTo(36, -34); c.lineTo(28, 12); c.lineTo(-32, 12); c.closePath(); fs(c, 'rgba(201,206,216,.35)');
    c.save(); c.clip(); c.strokeStyle = '#9aa0ad'; c.lineWidth = 2;
    for (let x = -40; x < 40; x += 9) { c.beginPath(); c.moveTo(x, -34); c.lineTo(x - 4, 12); c.stroke(); }
    for (let y = -26; y < 12; y += 9) { c.beginPath(); c.moveTo(-42, y); c.lineTo(40, y); c.stroke(); }
    c.restore();
    c.beginPath(); c.moveTo(-40, -34); c.lineTo(36, -34); c.lineTo(28, 12); c.lineTo(-32, 12); c.closePath(); c.lineWidth = LW; c.strokeStyle = INK; c.stroke();
    limb(c, [-40, -34, -46, -40], 4, '#e8503a');
    line(c, [-28, 12, -24, 26], 3.5); line(c, [24, 12, 22, 26], 3.5); line(c, [-30, 22, 28, 22], 3);
    circ(c, -24, 31, 6, '#2d2a3a', 2.4); circ(c, 22, 31, 6, '#2d2a3a', 2.4);
    if (o.broken) line(c, [10, -34, 4, -18, 12, -4], 2.4);
  },
  wetsign(c, o) {
    c.beginPath(); c.moveTo(-6, -27); c.lineTo(6, -27); c.lineTo(17, 27); c.lineTo(-17, 27); c.closePath(); fs(c, '#ffd23f');
    c.beginPath(); c.moveTo(0, -14); c.lineTo(9, 4); c.lineTo(-9, 4); c.closePath(); fs(c, '#fff', 2);
    c.fillStyle = INK; c.font = `900 11px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('!', 0, -2);
    c.font = `900 6.5px ${FONT}`; c.fillText('WET', 0, 12); c.fillText('FLOOR', 0, 19);
  },
  ladder(c, o) {
    const h = o.h, w = o.w;
    limb(c, [-w / 2 + 4, h / 2, -w / 2 + 10, -h / 2 + 6], 5, '#9aa0ad');
    limb(c, [w / 2 - 4, h / 2, w / 2 - 10, -h / 2 + 6], 5, '#9aa0ad');
    for (let y = -h / 2 + 28; y < h / 2 - 8; y += 26) { const k = (y + h / 2) / h; line(c, [-w / 2 + 10 - k * 6, y, w / 2 - 10 + k * 6, y], 4); line(c, [-w / 2 + 10 - k * 6, y, w / 2 - 10 + k * 6, y], 1.8, '#c9ced8'); }
    box(c, -w / 2 + 4, -h / 2, w - 8, 9, 2, '#ff5d8f');
  },
  stacker(c, o, T) {
    const st = o.state, f = o.face || 1, flail = st === 'trip', down = st === 'down';
    c.save(); c.scale(f, 1);
    limb(c, [-6, 26, -6, 46], 7, '#2d3e66'); limb(c, [6, 26, 6, 46], 7, '#2d3e66');
    box(c, -12, 42, 12, 6, 3, '#2d2a3a', 2); box(c, 1, 42, 12, 6, 3, '#2d2a3a', 2);
    box(c, -16, -18, 32, 46, 10, '#ff8a1f');
    line(c, [-15, 0, 15, 0], 4, '#f5f0a0'); line(c, [-15, 12, 15, 12], 4, '#f5f0a0');
    const w1 = Math.sin(T / 60) * 0.6, w2 = Math.cos(T / 55) * 0.6, wob = !flail && !down ? wobbling(o) : null;
    if (down) {
      limb(c, [-12, -12, -28, -20, -36, -34], 6, '#ff8a1f'); circ(c, -37, -36, 4, SKIN, 2);
      limb(c, [12, -12, 28, -18, 36, -32], 6, '#ff8a1f'); circ(c, 37, -34, 4, SKIN, 2);
    } else if (wob !== null) {
      limb(c, [12, -12, 22, -26], 6, '#ff8a1f'); box(c, 16, -42 - wob * 4, 18, 16, 2, '#c9a06a', 2.2);
      limb(c, [-12, -12, -28, -16 + wob * 8, -38, -22 + wob * 12], 6, '#ff8a1f'); circ(c, -39, -23 + wob * 12, 4, SKIN, 2);
    } else if (flail) {
      limb(c, [-12, -12, -24 + w1 * 8, -30, -20 + w1 * 10, -46], 6, '#ff8a1f'); circ(c, -20 + w1 * 10, -48, 4, SKIN, 2);
      limb(c, [12, -12, 24 + w2 * 8, -30, 20 + w2 * 10, -46], 6, '#ff8a1f'); circ(c, 20 + w2 * 10, -48, 4, SKIN, 2);
    } else {
      limb(c, [12, -12, 22, -26], 6, '#ff8a1f'); box(c, 16, -42, 18, 16, 2, '#c9a06a', 2.2);
      limb(c, [-12, -12, -16, 6], 6, '#ff8a1f');
    }
    circ(c, 0, -30, 13, SKIN);
    c.beginPath(); c.arc(0, -33, 13.5, Math.PI, 0); c.lineTo(17, -33); c.lineTo(17, -30); c.lineTo(-13, -30); c.closePath(); fs(c, '#33c3c9', 2.4);
    face(c, 3, -28, flail || wob !== null ? 'wide' : down ? 'spiral' : 'calm', T, 1);
    if (flail) ell(c, 4, -19, 3, 3.5, '#7a2030', 1.6); else if (wob !== null) wavyMouth(c, 4, -19); else line(c, [0, -20, 7, -20], 2);
    c.restore();
  },
  shelf(c, o) {
    const w = o.w, h = o.h, top = -h / 2;
    if (o.def.look === 'wood') {
      box(c, -w / 2, top, w, h, 3, '#b0703f');
      box(c, -w / 2 + 8, top + 8, w - 16, h - 14, 2, '#e9c89a', 2);
      for (const sy of [0, 0.36, 0.7]) box(c, -w / 2 + 4, top + sy * (h - 10), w - 8, 10, 2, '#8a5a32', 2.2);
      box(c, -w / 2 + 4, h / 2 - 12, w - 8, 12, 2, '#8a5a32', 2.2);
      if (o.broken) line(c, [-w / 2 + 12, top + 30, -w / 2 + 30, top + 60, -w / 2 + 16, top + 90], 2.4);
      return;
    }
    box(c, -w / 2, top, w, h, 3, '#8d97a8');
    box(c, -w / 2 + 8, top + 8, w - 16, h - 14, 2, '#dfe3ea', 2);
    for (const sy of [0, 0.36, 0.7]) box(c, -w / 2 + 4, top + sy * (h - 10), w - 8, 10, 2, '#b8bfcc', 2.2);
    box(c, -w / 2 + 4, h / 2 - 12, w - 8, 12, 2, '#b8bfcc', 2.2);
    for (const sy of [0.36, 0.7]) { box(c, -12, top + sy * (h - 10) + 9, 24, 9, 1, '#fff', 1.6); c.fillStyle = '#e8503a'; c.font = `900 6px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('£2.49', 0, top + sy * (h - 10) + 14); }
    if (o.broken) { line(c, [-w / 2 + 12, top + 30, -w / 2 + 30, top + 60, -w / 2 + 16, top + 90], 2.4); }
  },
  jar(c, o) {
    box(c, -9, -13, 18, 4, 2, '#d6d1c8', 2);
    box(c, -11, -10, 22, 25, 5, 'rgba(225,245,255,.55)');
    c.save(); c.beginPath(); rrect(c, -11, -10, 22, 25, 5); c.clip(); c.fillStyle = o.color || '#7fbf4d'; c.fillRect(-11, -3, 22, 18);
    c.fillStyle = 'rgba(255,255,255,.35)'; for (const [x, y] of [[-5, 4], [3, 9], [5, 1]]) { c.beginPath(); c.arc(x, y, 2.4, 0, 7); c.fill(); } c.restore();
    c.beginPath(); rrect(c, -11, -10, 22, 25, 5); c.lineWidth = 2.4; c.strokeStyle = INK; c.stroke();
    box(c, -8, 1, 16, 8, 1, '#fff4e0', 1.4);
    shine(c, -8, -7, 2.5, 18, 0.5);
  },
  sign(c, o) {
    const w = o.w, h = o.h;
    box(c, -w / 2, -h / 2, w, h, 5, o.def.text === 'AISLE 3' ? '#33c3c9' : '#ffd23f');
    c.fillStyle = INK; c.font = `900 ${o.def.text.length > 7 ? 13 : 16}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(o.def.text, 0, 1);
    if (o.broken) line(c, [-10, -h / 2, -2, 0, -8, h / 2], 2.4);
  },
  counter(c, o) {
    const w = o.w, h = o.h;
    box(c, -w / 2, -h / 2 + 14, w, h - 14, 3, '#f2f2f2');
    box(c, -w / 2 + 6, -h / 2 + 22, w - 12, 34, 3, 'rgba(190,232,255,.6)', 2);
    c.fillStyle = '#dff3ff'; for (let x = -w / 2 + 10; x < w / 2 - 10; x += 10) { c.beginPath(); c.arc(x, -h / 2 + 50, 4, 0, 7); c.fill(); }
    box(c, -w / 2 - 3, -h / 2 + 8, w + 6, 8, 3, '#e8503a');
    c.fillStyle = INK; c.font = `900 9px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('FRESH FISH', 0, h / 2 - 22);
    if (o.broken) line(c, [-20, -h / 2 + 24, -8, -h / 2 + 40, -18, -h / 2 + 54], 2.4);
  },
  fish(c, o, T) {
    c.beginPath(); c.moveTo(-26, 0); c.quadraticCurveTo(-8, -10, 18, -4); c.lineTo(32, -9); c.lineTo(28, 0); c.lineTo(32, 9); c.lineTo(18, 4); c.quadraticCurveTo(-8, 10, -26, 0); c.closePath(); fs(c, '#f08a6a');
    c.beginPath(); c.moveTo(-14, -3); c.quadraticCurveTo(2, -7, 14, -2); c.lineWidth = 2; c.strokeStyle = '#ffd0be'; c.stroke();
    circ(c, -18, -1, 2.6, '#fff', 1.6); circ(c, -18.5, -1, 1.2, INK, 0);
    line(c, [-24, 3, -20, 2], 1.6);
  },
  freezer(c, o) {
    const w = o.w, h = o.h;
    box(c, -w / 2, -h / 2, w, h, 6, '#f6fbff');
    box(c, -w / 2 - 2, -h / 2 - 2, w + 4, 14, 5, '#c9e9ff');
    box(c, -w / 2 + 8, -h / 2 + 22, w - 16, h - 34, 4, '#e8f4fc', 2);
    c.fillStyle = '#33c3c9'; c.font = `900 9px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ICE LOLLIES', 0, -h / 2 + 38);
    for (const [x, col] of [[-26, '#ff5d8f'], [-8, '#ffd23f'], [10, '#7fbf4d'], [28, '#ff8a1f']]) { box(c, x - 5, -h / 2 + 50, 10, 16, 4, col, 1.8); line(c, [x, -h / 2 + 66, x, -h / 2 + 72], 2, '#c9a06a'); }
    if (o.broken) { c.beginPath(); c.moveTo(-w / 2 + 14, -h / 2); c.quadraticCurveTo(-w / 2 + 24, -h / 2 + 12, -w / 2 + 34, -h / 2); c.lineWidth = 2.6; c.strokeStyle = INK; c.stroke(); }
  },
  guard(c, o, T) {
    const st = o.state, f = o.face || 1, flail = st === 'trip', down = st === 'down';
    c.save(); c.scale(f, 1);
    // sitting: legs forward over the freezer edge
    limb(c, [-4, 26, 16, 30, 18, 38], 8, '#2d2a3a'); box(c, 12, 34, 16, 7, 3, '#141018', 2);
    box(c, -17, -14, 34, 44, 10, '#3d4a6b');
    box(c, -6, -10, 12, 6, 2, '#ffd23f', 1.6);
    line(c, [0, -14, 0, 28], 1.6, 'rgba(255,255,255,.35)');
    const w1 = Math.sin(T / 60) * 0.6;
    if (down) { limb(c, [-12, -8, -30, -14, -38, -26], 7, '#3d4a6b'); limb(c, [12, -8, 30, -12, 38, -24], 7, '#3d4a6b'); }
    else if (flail) { limb(c, [-12, -8, -26 + w1 * 8, -28], 7, '#3d4a6b'); limb(c, [12, -8, 26 - w1 * 8, -28], 7, '#3d4a6b'); }
    else { limb(c, [12, -8, 20, 8, 8, 10], 7, '#3d4a6b'); limb(c, [-12, -8, -6, 10], 7, '#3d4a6b'); box(c, 2, 4, 12, 10, 3, '#fff', 2); }
    circ(c, 0, -26, 13, '#d9a27c');
    box(c, -15, -40, 30, 10, 3, '#2d3550'); box(c, -4, -48, 22, 10, 4, '#2d3550'); box(c, 10, -34, 12, 4, 2, '#141018', 1.6);
    face(c, 3, -24, flail ? 'wide' : down ? 'spiral' : 'bored', T, 1);
    if (flail) ell(c, 4, -14, 3, 3, '#7a2030', 1.6); else line(c, [-1, -15, 7, -14], 2);
    c.restore();
  },
});

function drawMarketBg(c) {
  const wet = SCENE.wet;
  // walls
  c.fillStyle = '#3a3f4f'; c.fillRect(-3000, -2000, 7000, 5000);
  c.fillStyle = '#f3efe2'; c.fillRect(0, 70, 1000, 530);
  c.fillStyle = '#e6e0cd'; for (let y = 90; y < 600; y += 40) c.fillRect(0, y, 1000, 2);
  c.fillStyle = '#e6e0cd'; for (let x = 0, i = 0; x < 1000; x += 40, i++) for (let y = 70 + (i % 2) * 20; y < 600; y += 40) c.fillRect(x, y, 2, 20);
  // green band + store name
  c.fillStyle = '#3f8a5c'; c.fillRect(0, 110, 1000, 34);
  c.fillStyle = '#fff4e0'; c.font = `900 22px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('BASKETFUL', 250, 128); c.font = `800 13px ${FONT}`; c.fillText('Open till ten. Mostly.', 700, 128);
  // background shelving, flat and faded so the real objects read first
  for (const [x0, x1] of [[150, 360], [600, 1000]]) {
    c.fillStyle = '#d9d3c2'; c.fillRect(x0, 200, x1 - x0, 400);
    for (let y = 240; y < 600; y += 70) {
      c.fillStyle = '#c4bda9'; c.fillRect(x0, y, x1 - x0, 8);
      for (let x = x0 + 6, k = 0; x < x1 - 14; x += 16, k++) { c.fillStyle = ['#e9b7a3', '#b9d3b0', '#f1d9a0', '#b7c6e0'][(k + y / 70) % 4 | 0]; c.fillRect(x, y - 26, 12, 26); }
    }
  }
  // ceiling + strip lights
  c.fillStyle = '#d7d9de'; c.fillRect(-3000, -2000, 7000, 2070);
  c.fillStyle = '#c3c6cd'; for (let x = 0; x < 1000; x += 100) c.fillRect(x, 0, 2, 70);
  for (const x of [120, 380, 640, 900]) { box(c, x - 60, 52, 120, 12, 4, '#fffbe6', 2.4); }
  line(c, [-1000, 70, 4000, 70], LW);
  // floor tiles
  c.fillStyle = '#c7ccd6'; c.fillRect(-3000, 600, 7000, 3000);
  c.strokeStyle = '#aeb4c0'; c.lineWidth = 2;
  for (let x = -40; x < 1040; x += 40) { c.beginPath(); c.moveTo(x, 600); c.lineTo(x - 30, 650); c.stroke(); }
  for (const y of [616, 634]) { c.beginPath(); c.moveTo(-40, y); c.lineTo(1040, y); c.stroke(); }
  // wet patch: a puddle with highlights
  if (wet) {
    c.fillStyle = 'rgba(120,190,235,.55)'; c.beginPath(); c.ellipse((wet.x0 + wet.x1) / 2, 604, (wet.x1 - wet.x0) / 2 + 18, 9, 0, 0, 7); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2.4;
    for (const x of [wet.x0 + 30, wet.x0 + 90, wet.x1 - 40]) { c.beginPath(); c.moveTo(x, 603); c.lineTo(x + 22, 603); c.stroke(); }
  }
  c.lineWidth = LW; c.strokeStyle = INK; c.beginPath(); c.moveTo(-1000, 600); c.lineTo(4000, 600); c.stroke();
}

/* ---- #3 The Evening Do: object artwork ---- */
Object.assign(DRAW, {
  ext(c, o, T) {
    // red cylinder, black hose, and the pin that is barely in
    box(c, -11, -22, 22, 49, 8, '#e8402f');
    shine(c, -7, -16, 4, 36, 0.35);
    box(c, -8, -2, 16, 14, 2, '#fff4e0', 2); c.fillStyle = INK; c.font = `900 5px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('FIRE', 0, 2); c.fillText('FOAM', 0, 8);
    box(c, -6, -30, 12, 9, 2, '#2d2a3a', 2.4);
    limb(c, [-4, -28, -14, -30, -18, -18], 3.5, '#2d2a3a');
    box(c, -22, -20, 8, 8, 2, '#2d2a3a', 2);
    box(c, 2, -34, 14, 4, 2, '#c9ced8', 2);                       // handle
    if (!o.fired) {                                                 // pin + tag, hanging on by a thread
      c.beginPath(); c.arc(7, -26, 3.5, 0, 7); c.lineWidth = 2; c.strokeStyle = '#c9ced8'; c.stroke();
      line(c, [7, -23, 10, -14], 1.4);
      c.save(); c.translate(10, -14); c.rotate(0.35); box(c, -3, 0, 7, 9, 1.5, '#ffd23f', 1.6); c.restore();
    }
  },
  pan(c, o) {
    limb(c, [14, 0, 34, -2], 5, '#5a3a2a');
    c.beginPath(); c.moveTo(-20, -6); c.lineTo(16, -6); c.quadraticCurveTo(14, 7, 6, 7); c.lineTo(-10, 7); c.quadraticCurveTo(-18, 7, -20, -6); fs(c, '#d9844a');
    shine(c, -14, -4, 20, 3, 0.4);
    circ(c, 0, -9, 3, null, 2);
  },
  range(c, o, T) {
    const w = o.w, h = o.h;
    box(c, -w / 2, -h / 2, w, h, 4, '#c9ced8');
    box(c, -w / 2 - 3, -h / 2 - 4, w + 6, 10, 3, '#8d97a8');
    // hob flames: little blue crowns either side of the pot
    for (const x of [-38, 38]) { ell(c, x, -h / 2 - 6, 15, 3, '#5d6576', 2); if (!o.broken) for (let i = -2; i <= 2; i++) { const f = 1 + Math.sin(T / 70 + i * 2 + x) * 0.25; c.fillStyle = '#5fb0ff'; c.beginPath(); c.ellipse(x + i * 5, -h / 2 - 10, 2, 4 * f, 0, 0, 7); c.fill(); } }
    box(c, -w / 2 + 12, -h / 2 + 20, w - 24, h - 34, 4, '#2d2a3a', 2.6);
    box(c, -w / 2 + 22, -h / 2 + 28, w - 44, h - 52, 3, '#ff9a2e', 2);
    shine(c, -w / 2 + 26, -h / 2 + 30, 30, 4, 0.5);
    box(c, -26, -h / 2 + 12, 52, 5, 2, '#e6e9ee', 2);
    for (const x of [-56, -44, 44, 56]) circ(c, x, -h / 2 + 12, 4, '#2d2a3a', 1.8);
    if (o.broken) line(c, [-10, -h / 2 + 22, 2, -4, -6, 10, 6, h / 2 - 10], 2.6);
  },
  pot(c, o, T) {
    box(c, -25, -14, 50, 36, 6, '#b8bfcc');
    shine(c, -20, -10, 6, 26, 0.4);
    box(c, -27, -20, 54, 8, 3, '#8d97a8');
    box(c, -6, -26, 12, 7, 3, '#2d2a3a', 2);
    limb(c, [-25, -6, -32, -6], 4, '#2d2a3a'); limb(c, [25, -6, 32, -6], 4, '#2d2a3a');
    if (!o.broken && !o.depth) for (let i = 0; i < 3; i++) {          // steam
      const t = ((T / 1400 + i / 3) % 1); c.globalAlpha = Math.sin(t * Math.PI) * 0.5;
      c.beginPath(); c.moveTo(-10 + i * 10, -28); c.quadraticCurveTo(-16 + i * 10 + Math.sin(t * 6) * 6, -40 - t * 20, -8 + i * 10, -54 - t * 22); c.lineWidth = 4; c.strokeStyle = '#fff'; c.stroke();
      c.globalAlpha = 1;
    }
  },
  chef(c, o, T) {
    const st = o.state, f = o.face || 1, flail = st === 'trip', down = st === 'down', wob = !flail && !down ? wobbling(o) : null;
    c.save(); c.scale(f, 1);
    // check trousers + clogs
    for (const x of [-12, 2]) { box(c, x, 22, 11, 38, 3, '#e9e6f2'); c.save(); c.beginPath(); rrect(c, x, 22, 11, 38, 3); c.clip(); c.fillStyle = 'rgba(43,24,56,.35)'; for (let y = 24; y < 60; y += 6) c.fillRect(x, y, 11, 2); for (let xx = x + 2; xx < x + 11; xx += 5) c.fillRect(xx, 22, 2, 38); c.restore(); }
    box(c, -16, 56, 16, 8, 4, '#2d2a3a'); box(c, 1, 56, 16, 8, 4, '#2d2a3a');
    // whites: double-breasted with two rows of buttons, and an apron
    box(c, -19, -30, 38, 58, 12, '#fffdf6');
    box(c, -15, 4, 30, 26, 4, '#e9e6f2', 2.2);
    for (const y of [-20, -10, 0]) { circ(c, -5, y, 2, INK, 0); circ(c, 7, y, 2, INK, 0); }
    box(c, -12, -32, 24, 6, 3, '#e8503a', 2);                       // neckerchief
    if (down) {
      limb(c, [-14, -22, -30, -34, -40, -50], 8, '#fffdf6'); circ(c, -41, -52, 5, SKIN, 2.2);
      limb(c, [14, -22, 30, -34, 38, -52], 8, '#fffdf6'); circ(c, 39, -54, 5, SKIN, 2.2);
    } else if (flail) {
      const w1 = Math.sin(T / 60) * 0.6, w2 = Math.cos(T / 55) * 0.6;
      limb(c, [-14, -22, -28 + w1 * 8, -42, -22 + w1 * 12, -60], 8, '#fffdf6'); circ(c, -22 + w1 * 12, -62, 5, SKIN, 2.2);
      limb(c, [14, -22, 28 + w2 * 8, -42, 24 + w2 * 12, -60], 8, '#fffdf6'); circ(c, 24 + w2 * 12, -62, 5, SKIN, 2.2);
    } else if (wob !== null) {
      limb(c, [14, -22, 30, -28 - wob * 8, 42, -38 - wob * 14], 8, '#fffdf6'); circ(c, 43, -40 - wob * 14, 5, SKIN, 2.2);
      limb(c, [-14, -22, -22, -2, -18, 10], 8, '#fffdf6'); circ(c, -18, 12, 5, SKIN, 2.2);
    } else {                                                        // stirring, ladle raised
      limb(c, [14, -22, 26, -10, 24, 4], 8, '#fffdf6'); circ(c, 24, 6, 5, SKIN, 2.2);
      limb(c, [-14, -22, -26, -22, -32, -34], 8, '#fffdf6'); circ(c, -33, -36, 5, SKIN, 2.2);
      line(c, [-33, -36, -36, -2], 3, '#8d97a8'); ell(c, -36, 0, 6, 4, '#8d97a8', 2);
    }
    // head + toque
    circ(c, 0, -44, 15, SKIN);
    ell(c, -13, -42, 4, 5, '#ffb48a', 2);
    const hatTilt = flail ? Math.sin(T / 80) * 0.2 : down ? -0.5 : 0;
    c.save(); c.translate(0, -56); c.rotate(hatTilt);
    box(c, -13, -8, 26, 10, 3, '#fffdf6');
    for (const [x, y, r] of [[-10, -16, 9], [0, -22, 11], [10, -16, 9]]) circ(c, x, y, r, '#fffdf6');
    c.fillStyle = '#fffdf6'; c.fillRect(-12, -16, 24, 10);
    c.restore();
    // moustache, eyes
    c.beginPath(); c.ellipse(-6, -36, 8, 3.5, 0.1, 0, 7); fs(c, '#8a5a32', 2);
    if (flail) { face(c, -4, -47, 'wide', T, -1); ell(c, -6, -29, 3.5, 4.5, '#7a2030', 2); }
    else if (down) face(c, -4, -47, 'spiral', T);
    else if (wob !== null) { face(c, -4, -47, 'wide', T, -1); wavyMouth(c, -6, -29); }
    else { face(c, -4, -47, 'grit', T, -1); }
    c.restore();
  },
  plates(c, o) {
    for (let i = 0; i < 4; i++) { const y = 6 - i * 4.5; ell(c, 0, y, 15, 3.4, '#fffdf6', 2); c.beginPath(); c.ellipse(0, y, 11, 2, 0, 0, 7); c.lineWidth = 1.4; c.strokeStyle = '#5a7fd6'; c.stroke(); }
  },
  hostess(c, o) {
    box(c, -45, -33, 90, 8, 3, '#b0703f');
    box(c, -45, 0, 90, 7, 3, '#b0703f');
    for (const x of [-40, 34]) box(c, x, -30, 6, 50, 2, '#8a5a32', 2.2);
    limb(c, [44, -33, 52, -44], 4, '#c9ced8');
    for (const x of [-32, 30]) { circ(c, x, 26, 6.5, '#2d2a3a', 2.4); circ(c, x, 26, 2, '#c9ced8', 0); }
    if (o.broken) line(c, [-20, -33, -10, -20, -18, -6], 2.4);
  },
  trifle(c, o) {
    c.beginPath(); c.moveTo(-22, -16); c.lineTo(22, -16); c.quadraticCurveTo(20, 10, 8, 12); c.lineTo(-8, 12); c.quadraticCurveTo(-20, 10, -22, -16); c.closePath();
    c.save(); c.clip();
    c.fillStyle = '#e8503a'; c.fillRect(-24, -2, 48, 16); c.fillStyle = '#ffd23f'; c.fillRect(-24, -9, 48, 8); c.fillStyle = '#fffdf6'; c.fillRect(-24, -17, 48, 9);
    c.restore();
    c.beginPath(); c.moveTo(-22, -16); c.lineTo(22, -16); c.quadraticCurveTo(20, 10, 8, 12); c.lineTo(-8, 12); c.quadraticCurveTo(-20, 10, -22, -16); c.closePath(); c.lineWidth = LW; c.strokeStyle = INK; c.stroke();
    box(c, -8, 12, 16, 5, 2, '#dfe9f2', 2);
    circ(c, 0, -19, 4, '#e8503a', 2);
    shine(c, -17, -12, 3, 16, 0.5);
  },
  fountain(c, o, T) {
    box(c, -18, 26, 36, 9, 3, '#c9ced8');
    box(c, -3, -30, 6, 58, 2, '#c9ced8', 2.2);
    for (const [y, r] of [[18, 17], [0, 13], [-18, 9]]) { ell(c, 0, y, r, 4, '#c9ced8', 2.2); }
    if (!o.broken) {
      c.fillStyle = '#6b3a1f';
      for (const [y, r] of [[-18, 9], [0, 13], [18, 17]]) { c.beginPath(); c.ellipse(0, y - 1, r - 2, 2.4, 0, 0, 7); c.fill(); for (const s of [-1, 1]) { const k = (T / 300 + y) % 1; c.fillRect(s * (r - 2) - 1.5, y, 3, 10 + Math.sin(T / 200 + y) * 2); } }
      circ(c, 0, -32, 4, '#6b3a1f', 2);
    }
  },
  disco(c, o, T) {
    const r = 26, a = o.body.angle ? 0 : 0, spin = (o.body.position.x - o.x0) / r + T / 1500 * (o.roped ? 1 : 0);
    circ(c, 0, 0, r, '#c9d3e0');
    c.save(); c.beginPath(); c.arc(0, 0, r - 1.5, 0, 7); c.clip();
    for (let y = -r; y < r; y += 7) for (let x = -r; x < r; x += 7) {
      const k = Math.sin((x + y) * 0.21 + spin * 3) * 0.5 + 0.5, row = Math.round((y + r) / 7);
      c.fillStyle = `hsl(${(row * 47 + x * 3) % 360},40%,${62 + k * 30}%)`; c.fillRect(x + ((spin * 7) % 7) + 0.6, y + 0.6, 5.8, 5.8);
    }
    c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.ellipse(-9, -10, 7, 5, -0.6, 0, 7); c.fill();
    c.restore();
    circ(c, 0, 0, r, null, LW);
    if (o.roped) box(c, -4, -r - 6, 8, 7, 2, '#8d97a8', 2);
    if (o.broken) line(c, [-6, -r + 4, 2, -8, -4, 6, 6, r - 6], 2.2);
  },
  plug(c, o, T) {
    box(c, -17, -6, 34, 12, 4, '#fffdf6');
    const cols = ['#e8503a', '#2d2a3a', '#ffd23f', '#33c3c9', '#7b4fd6'];
    for (let i = 0; i < 5; i++) { box(c, -15 + i * 6.4, -12, 5.6, 8, 1.5, cols[i], 1.6); line(c, [-12 + i * 6.4, -12, -12 + i * 6.4 + (i - 2) * 3, -22], 1.6); }
    circ(c, 13, 0, 2.2, o.blown ? '#555' : '#ff4040', 1.2);
  },
  decks(c, o, T) {
    box(c, -35, -10, 70, 20, 4, '#2d2a3a');
    for (const x of [-18, 18]) { circ(c, x, -1, 8, '#55506a', 2); const a = o.depth ? 0 : T / 300; line(c, [x, -1, x + Math.cos(a) * 6, -1 + Math.sin(a) * 6], 1.8, '#ffd23f'); }
    box(c, -3, -6, 6, 10, 1, '#ff5d8f', 1.6);
  },
  car(c, o, T) {
    const roll = (o.body.position.x - o.x0) / 17;
    // body: long bonnet to the left, cab, running board, boot to the right
    c.beginPath();
    c.moveTo(-116, 4); c.lineTo(-114, -14); c.quadraticCurveTo(-110, -22, -96, -22); c.lineTo(-20, -22);
    c.lineTo(-8, -40); c.quadraticCurveTo(-4, -44, 4, -44); c.lineTo(66, -44); c.quadraticCurveTo(80, -44, 86, -30);
    c.lineTo(110, -26); c.quadraticCurveTo(118, -24, 118, -12); c.lineTo(118, 4); c.closePath(); fs(c, '#fffdf6');
    box(c, -2, -38, 30, 16, 4, '#bfe0ef', 2.4); box(c, 34, -38, 36, 16, 4, '#bfe0ef', 2.4);
    box(c, -110, 2, 228, 8, 3, '#2d2a3a', 2.4);
    box(c, -122, -14, 8, 16, 2, '#c9ced8', 2.2);                      // grille
    circ(c, -104, -16, 6, '#ffe680', 2.2);                            // headlamp
    // ribbons over the bonnet
    line(c, [-92, -22, -46, -22], 4, '#ff8fb8'); line(c, [-92, -22, -46, -22], 1.4, '#fff');
    c.beginPath(); c.moveTo(-58, -24); c.lineTo(-68, -34); c.lineTo(-66, -22); c.lineTo(-48, -34); c.lineTo(-50, -22); c.closePath(); fs(c, '#ff8fb8', 2);
    // JUST MARRIED on the boot
    box(c, 74, -22, 40, 14, 3, '#fff', 1.8); c.fillStyle = '#d63f72'; c.font = `900 5.5px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('JUST', 94, -18); c.fillText('MARRIED', 94, -12);
    shine(c, -90, -18, 50, 3, 0.4);
    // wheels with spokes that turn as it rolls
    for (const x of [-78, 74]) {
      circ(c, x, 22, 21, '#2d2a3a'); circ(c, x, 22, 12, '#fffdf6', 2.2);
      for (let i = 0; i < 6; i++) { const a = roll + i * Math.PI / 3; line(c, [x, 22, x + Math.cos(a) * 11, 22 + Math.sin(a) * 11], 1.8); }
      ell(c, x, 2, 26, 9, '#fffdf6', 2.4);
    }
    // the handbrake you can see through the window if you look
    line(c, [30, -24, 22, -32], 2.6, '#8d97a8');
    if (o.broken) { line(c, [-60, -20, -52, -8, -62, 0], 2.6); line(c, [96, -26, 104, -14, 98, -6], 2.4); }
  },
  keg(c, o) {
    c.save(); c.rotate((o.body.position.x - o.x0) / 28);
    circ(c, 0, 0, 28, '#b0703f');
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; line(c, [Math.cos(a) * 9, Math.sin(a) * 9, Math.cos(a) * 26, Math.sin(a) * 26], 1.6, '#8a5a32'); }
    c.beginPath(); c.arc(0, 0, 21, 0, 7); c.lineWidth = 4; c.strokeStyle = '#5d6576'; c.stroke();
    circ(c, 0, 0, 9, '#d9a066', 2.2); circ(c, 4, -2, 2.5, INK, 0);
    c.restore(); circ(c, 0, 0, 28, null, LW);
  },
});

/* ---- #3 The Evening Do: three rooms of background, drawn in depth layers ---- */
// far layer: night garden, hills and the marquee from #1, moving slower than the rooms
function drawEveningFar(c, T) {
  const W = sceneW();
  c.fillStyle = '#26315a'; c.beginPath(); c.moveTo(-1200, 620); for (let x = -1200; x <= W + 1400; x += 160) c.lineTo(x, 470 + Math.sin(x / 260) * 34 + Math.sin(x / 90) * 8); c.lineTo(W + 1400, 620); c.fill();
  c.fillStyle = '#1e2a4a'; c.beginPath(); c.moveTo(-1200, 620); for (let x = -1200; x <= W + 1400; x += 120) c.lineTo(x, 520 + Math.sin(x / 180 + 2) * 22); c.lineTo(W + 1400, 620); c.fill();
  // the marquee from #1, still lit, far off
  const mx = W * 0.62;
  c.fillStyle = '#fff0dc'; c.beginPath(); c.moveTo(mx - 90, 540); c.lineTo(mx - 90, 500); c.lineTo(mx, 460); c.lineTo(mx + 90, 500); c.lineTo(mx + 90, 540); c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,200,120,.35)'; c.beginPath(); c.arc(mx, 510, 120, 0, 7); c.fill();
  c.fillStyle = '#ff8fb8'; for (let x = mx - 84; x < mx + 84; x += 24) c.fillRect(x, 500, 12, 40);
  // trees
  c.fillStyle = '#16203a';
  for (let x = -900, i = 0; x < W + 1200; x += 210, i++) { const h = 70 + (i * 37) % 50; c.beginPath(); c.arc(x, 520 - h, 36 + (i % 3) * 8, 0, 7); c.fill(); c.fillRect(x - 5, 520 - h, 10, h); }
  // garden fairy lights
  for (let x = -600, i = 0; x < W + 800; x += 26, i++) {
    const y = 470 + Math.sin(x / 70) * 10, tw = 0.5 + 0.5 * Math.sin(T / 600 + i);
    c.fillStyle = ['#ffd23f', '#ff5d8f', '#33c3c9', '#fff4e0'][i % 4]; c.globalAlpha = 0.45 + 0.4 * tw; c.beginPath(); c.arc(x, y, 2.6, 0, 7); c.fill();
  }
  c.globalAlpha = 1;
}
function brickWall(c, x0, y0, x1, y1, col, mortar) {
  c.fillStyle = col; c.fillRect(x0, y0, x1 - x0, y1 - y0);
  c.fillStyle = mortar;
  for (let y = y0, r = 0; y < y1; y += 16, r++) { c.fillRect(x0, y, x1 - x0, 2); for (let x = x0 + (r % 2) * 16; x < x1; x += 32) c.fillRect(x, y, 2, 16); }
}
function drawEveningBg(c, T) {
  const W = sceneW(), sc = SCENE;
  // ---- kitchen (0-760): white tiles, a window on the night, extractor hood, pan rail
  c.save(); c.beginPath(); c.rect(0, 100, 760, 500); c.rect(560, 170, 130, 150); c.clip('evenodd');
  c.fillStyle = '#eef3f2'; c.fillRect(0, 100, 760, 500);
  c.fillStyle = '#d5dfdd'; for (let y = 100; y < 600; y += 24) c.fillRect(0, y, 760, 2); for (let x = 0; x < 760; x += 24) c.fillRect(x, 100, 2, 500);
  c.fillStyle = '#3f8a5c'; c.fillRect(0, 420, 760, 10);
  c.restore();
  box(c, 556, 166, 138, 158, 4, null, LW); line(c, [625, 166, 625, 324], 4); line(c, [556, 245, 694, 245], 4);
  c.fillStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.moveTo(566, 316); c.lineTo(600, 176); c.lineTo(616, 176); c.lineTo(582, 316); c.fill();
  c.beginPath(); c.moveTo(160, 100); c.lineTo(340, 100); c.lineTo(360, 190); c.lineTo(140, 190); c.closePath(); fs(c, '#c9ced8'); shine(c, 160, 176, 180, 5, 0.5);
  line(c, [290, 104, 450, 104], 6, '#8d97a8');
  box(c, 600, 380, 120, 40, 4, '#fffdf6', 2.4); c.fillStyle = INK; c.font = `900 11px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('NOW WASH', 660, 394); c.fillText('YOUR HANDS', 660, 408);
  // ceiling void + strip light
  c.fillStyle = '#4a4f63'; c.fillRect(-400, -600, 772 + 400, 700); box(c, 520, 100, 140, 10, 3, '#fffbe6', 2.4);
  // lino
  for (let x = 0, i = 0; x < 760; x += 40, i++) for (let r = 0; r < 2; r++) { c.fillStyle = (i + r) % 2 ? '#e8503a' : '#fff4e0'; c.fillRect(x - r * 20, 600 + r * 25, 40, 25); }
  c.fillStyle = '#3a2a2a'; c.fillRect(0, 650, 760, 400);

  // ---- function room (760-1680): damask, tall windows, fairy swags, a dance floor that lights up
  c.save(); c.beginPath(); c.rect(760, 60, 920, 540); c.rect(860, 150, 110, 260); c.rect(1360, 150, 110, 260); c.clip('evenodd');
  c.fillStyle = '#2f5e62'; c.fillRect(760, 60, 920, 540);
  c.fillStyle = 'rgba(255,244,224,.08)'; for (let x = 770, i = 0; x < 1680; x += 40, i++) for (let y = 80 + (i % 2) * 30; y < 560; y += 60) { c.beginPath(); c.ellipse(x, y, 7, 12, 0, 0, 7); c.fill(); }
  c.fillStyle = '#7a2e3a'; c.fillRect(760, 460, 920, 140); c.fillStyle = '#f5b82e'; c.fillRect(760, 456, 920, 6);
  c.restore();
  for (const x of [860, 1360]) {
    box(c, x - 4, 146, 118, 268, 4, null, LW); line(c, [x + 55, 146, x + 55, 414], 4); line(c, [x - 4, 280, x + 114, 280], 4);
    for (const dx of [-28, 116]) { box(c, x + dx, 128, 24, 300, 6, '#c8324f', 2.6); c.fillStyle = 'rgba(0,0,0,.15)'; c.fillRect(x + dx + 8, 132, 3, 290); box(c, x + dx - 2, 300, 28, 8, 3, '#f5b82e', 2); }
    line(c, [x - 34, 128, x + 144, 128], 5, '#f5b82e');
  }
  // fairy-light swags
  for (let k = 0; k < 2; k++) {
    const y0 = 96 + k * 26; c.strokeStyle = 'rgba(255,244,224,.35)'; c.lineWidth = 1.5; c.beginPath();
    const pts = [];
    for (let x = 770; x <= 1670; x += 10) { const y = y0 + Math.abs(Math.sin((x - 770) / 900 * Math.PI * 5)) * 30; pts.push([x, y]); c.lineTo(x, y); }
    c.stroke();
    const dark = G.sim && G.sim.flags.dark != null;
    pts.forEach((p, i) => { if (i % 3) return; c.fillStyle = dark ? '#3a3f4f' : ['#ffd23f', '#ff5d8f', '#33c3c9', '#fff4e0'][(i / 3 + k) % 4]; c.beginPath(); c.arc(p[0], p[1] + 3, 3.2, 0, 7); c.fill(); });
  }
  // the dance floor
  for (let x = 1180, i = 0; x < 1420; x += 40, i++) {
    const on = !(G.sim && G.sim.flags.dark != null) && ((Math.floor(T / 480) + i) % 3 === 0);
    c.fillStyle = on ? ['#ff5d8f', '#33c3c9', '#ffd23f'][i % 3] : '#3a3050'; c.fillRect(x, 600, 38, 22);
    c.fillStyle = on ? 'rgba(255,255,255,.35)' : 'rgba(255,255,255,.06)'; c.fillRect(x - 12, 624, 38, 22);
  }
  // parquet
  c.fillStyle = '#b8743f'; c.fillRect(760, 600, 420, 50); c.fillRect(1420, 600, 260, 50);
  c.strokeStyle = '#8f552a'; c.lineWidth = 2;
  for (const [a, b] of [[760, 1180], [1420, 1680]]) { for (let y = 611; y < 650; y += 11) { c.beginPath(); c.moveTo(a, y); c.lineTo(b, y); c.stroke(); } for (let x = a + 12, i = 0; x < b; x += 46, i++) { const y = 600 + (i % 3) * 11; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 11); c.stroke(); } }
  c.fillStyle = '#4a2d1a'; c.fillRect(760, 650, 920, 400);
  // ceiling + spotlights
  c.fillStyle = '#3d3550'; c.fillRect(748, -600, 944, 660);
  for (const x of [900, 1172, 1450]) { box(c, x - 14, 60, 28, 16, 4, '#2d2a3a', 2.4); }
  // the door between: swing doors, propped
  brickWall(c, 748, 40, 772, 330, '#c9ced8', '#aeb4c0');
  box(c, 740, 326, 40, 8, 2, '#8d97a8', 2.4);
  c.fillStyle = INK; c.font = `900 10px ${FONT}`; c.textAlign = 'center';
  box(c, 712, 290, 88, 22, 4, '#fff4e0', 2.2); c.fillStyle = INK; c.fillText('STAFF ONLY', 756, 302);

  // ---- car park (1680-2400): hotel wall, tarmac, kerb, lamp post, garden wall
  brickWall(c, 1668, -600, 1700, 330, '#b5533c', '#8f3f2c');
  box(c, 1662, 326, 44, 9, 2, '#e6e0cd', 2.4);
  box(c, 1700, 240, 110, 30, 4, '#fff4e0', 2.4); c.fillStyle = INK; c.font = `900 12px ${FONT}`; c.fillText('RECEPTION →', 1755, 256);
  // lamp post and its pool of light
  c.fillStyle = 'rgba(255,230,150,.16)'; c.beginPath(); c.moveTo(2090, 200); c.lineTo(1990, 600); c.lineTo(2200, 600); c.closePath(); c.fill();
  line(c, [2090, 600, 2090, 190, 2070, 180], 9); line(c, [2090, 600, 2090, 190, 2070, 180], 4, '#55506a');
  box(c, 2050, 176, 34, 14, 4, '#ffe680', 2.4);
  // hedge along the back
  for (let x = 1720, i = 0; x < 2420; x += 34, i++) circ(c, x, 556 - (i % 2) * 8, 26, '#2f6b45', 0);
  c.fillStyle = '#2f6b45'; c.fillRect(1700, 560, 720, 40);
  // tarmac + bays
  c.fillStyle = '#4a4f63'; c.fillRect(1680, 600, 760, 50);
  c.strokeStyle = '#e6e0cd'; c.lineWidth = 3; for (let x = 1760; x < 2240; x += 140) { c.beginPath(); c.moveTo(x, 600); c.lineTo(x - 26, 650); c.stroke(); }
  c.fillStyle = '#2e3140'; c.fillRect(1680, 650, 760, 400);
  // the kerb by the cellar door (matches the physics)
  for (const k of sc.kerbs || []) {
    c.beginPath(); c.moveTo(k.x0 - k.slope, 602); c.lineTo(k.x0, k.y); c.lineTo(k.x1, k.y); c.lineTo(k.x1, 650); c.lineTo(k.x0 - k.slope, 650); c.closePath(); fs(c, '#9aa0ad');
    c.fillStyle = '#c9ced8'; c.fillRect(k.x0, k.y, k.x1 - k.x0, 6);
    box(c, k.x0 + 120, k.y - 120, 80, 120, 4, '#5a3a2a'); c.fillStyle = '#fff4e0'; c.font = `900 9px ${FONT}`; c.fillText('CELLAR', k.x0 + 160, k.y - 104);
  }
  brickWall(c, 2400, 380, 2500, 650, '#b5533c', '#8f3f2c'); line(c, [2400, 380, 2400, 650], LW);
  // floor line
  c.lineWidth = LW; c.strokeStyle = INK; c.beginPath(); c.moveTo(-200, 600); c.lineTo(2240 - 170, 600); c.stroke();
  // room ceilings' edges
  line(c, [0, 100, 760, 100], LW); line(c, [772, 60, 1668, 60], LW);
}
// front layer: in the dark after a power cut, and a few props passing in front as you pan
function drawEveningFront(c, s, T) {
  if (s && s.flags.dark != null) {
    const age = s.stepN - s.flags.dark;
    const flick = age < 24 ? (Math.floor(age / 3) % 2 ? 0.12 : 0.55) : 0.4;
    c.fillStyle = `rgba(12,10,30,${flick})`; c.fillRect(760, -600, 920, 1300);
  }
  const k = 1.3, cx = cam.v ? cam.v.cx : sceneW() / 2;
  c.save(); c.translate(-(k - 1) * cx, 0);
  c.globalAlpha = 0.92;
  for (const [x, kind] of [[380, 'counter'], [1120, 'table'], [1500, 'table'], [2060, 'bollard'], [2600, 'bush']]) {
    // silhouettes, a step nearer than the room
    if (kind === 'counter') { box(c, x - 130, 630, 260, 60, 6, '#2b2a3e'); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(x - 124, 634, 248, 4); }
    else if (kind === 'table') { ell(c, x, 644, 100, 14, '#2a1e33'); box(c, x - 120, 622, 14, 60, 5, '#2a1e33'); box(c, x + 106, 622, 14, 60, 5, '#2a1e33'); }
    else if (kind === 'bollard') { box(c, x - 12, 622, 24, 70, 8, '#3a3324'); c.fillStyle = 'rgba(255,210,63,.5)'; c.fillRect(x - 12, 634, 24, 6); }
    else { circ(c, x, 652, 40, '#1a2e26'); circ(c, x + 40, 658, 34, '#1a2e26'); }
  }
  c.globalAlpha = 1; c.restore();
}
function drawWideSky(c) {
  const g = c.createLinearGradient(0, 0, 0, cam.ch);
  g.addColorStop(0, '#141a33'); g.addColorStop(0.6, '#2c3a62'); g.addColorStop(1, '#5a4a6e');
  c.fillStyle = g; c.fillRect(0, 0, cam.cw, cam.ch);
  seed = 77;
  for (let i = 0; i < 70; i++) { const x = rnd() * cam.cw, y = rnd() * cam.ch * 0.55, r = rnd() * 1.5 + 0.4; c.fillStyle = `rgba(255,244,224,${0.3 + rnd() * 0.5})`; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
  c.fillStyle = '#fff4e0'; c.beginPath(); c.arc(cam.cw * 0.82, 60, 22, 0, 7); c.fill();
  c.fillStyle = '#2c3a62'; c.beginPath(); c.arc(cam.cw * 0.82 + 9, 54, 19, 0, 7); c.fill();
}

function drawFlame(c, x, y, k, T) {
  const f = 1 + Math.sin(T / 90) * 0.12 + Math.sin(T / 37) * 0.06;
  c.save(); c.translate(x, y); c.scale(k, k * f);
  c.fillStyle = 'rgba(255,200,80,.25)'; c.beginPath(); c.arc(0, -3, 9, 0, 7); c.fill();
  c.beginPath(); c.moveTo(0, -11); c.quadraticCurveTo(6, -2, 0, 3); c.quadraticCurveTo(-6, -2, 0, -11); c.fillStyle = '#ff9a2e'; c.fill();
  c.beginPath(); c.moveTo(0, -6); c.quadraticCurveTo(3, -1, 0, 2); c.quadraticCurveTo(-3, -1, 0, -6); c.fillStyle = '#ffe66b'; c.fill();
  c.restore();
}
function drawHeart(c, x, y, s, col) {
  c.beginPath(); c.moveTo(x, y + s * 0.9);
  c.bezierCurveTo(x - s * 1.4, y - s * 0.1, x - s * 0.7, y - s * 1.2, x, y - s * 0.4);
  c.bezierCurveTo(x + s * 0.7, y - s * 1.2, x + s * 1.4, y - s * 0.1, x, y + s * 0.9);
  fs(c, col, 2.4);
}

/* ======================================================================
   BACKGROUND (cached) + ROOF (live, so it can collapse)
   ====================================================================== */
function buildBackground() {
  bg = document.createElement('canvas'); bg.width = cv.width; bg.height = cv.height;
  const c = bg.getContext('2d');
  c.scale(cam.dpr, cam.dpr);
  const horizon = 560 * cam.base.s + cam.base.oy;
  if (!SCENE.roof) {
    c.fillStyle = '#3a3f4f'; c.fillRect(0, 0, cam.cw, cam.ch);
    bgSky = document.createElement('canvas'); bgSky.width = bg.width; bgSky.height = bg.height; bgSky.getContext('2d').drawImage(bg, 0, 0);
    c.save(); c.translate(cam.base.ox, cam.base.oy); c.scale(cam.base.s, cam.base.s); c.lineJoin = 'round'; c.lineCap = 'round'; drawWorldBg(c); c.restore();
    roofCache = null; return;
  }
  const g = c.createLinearGradient(0, 0, 0, Math.max(horizon, 1));
  g.addColorStop(0, '#1f2a4a'); g.addColorStop(0.55, '#3d4f7c'); g.addColorStop(0.85, '#c9786a'); g.addColorStop(1, '#ffb27a');
  c.fillStyle = g; c.fillRect(0, 0, cam.cw, cam.ch);
  seed = 99;
  for (let i = 0; i < 90; i++) {
    const x = rnd() * cam.cw, y = rnd() * horizon * 0.8, r = rnd() * 1.6 + 0.4;
    c.fillStyle = `rgba(255,244,224,${0.3 + rnd() * 0.6})`; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  }
  // moon
  const m = { x: -200 * cam.base.s + cam.base.ox, y: 80 * cam.base.s + cam.base.oy }; c.fillStyle = '#fff4e0'; c.beginPath(); c.arc(Math.max(40, m.x), Math.max(40, m.y), 26, 0, 7); c.fill();
  c.fillStyle = '#2c3a62'; c.beginPath(); c.arc(Math.max(40, m.x) + 10, Math.max(40, m.y) - 6, 22, 0, 7); c.fill();
  bgSky = document.createElement('canvas'); bgSky.width = bg.width; bgSky.height = bg.height; bgSky.getContext('2d').drawImage(bg, 0, 0);
  c.save(); c.translate(cam.base.ox, cam.base.oy); c.scale(cam.base.s, cam.base.s); c.lineJoin = 'round'; c.lineCap = 'round'; drawWorldBg(c); c.restore();
  roofCache = document.createElement('canvas'); roofCache.width = bg.width; roofCache.height = bg.height;
  const rc = roofCache.getContext('2d'); rc.setTransform(cam.dpr * cam.base.s, 0, 0, cam.dpr * cam.base.s, cam.base.ox * cam.dpr, cam.base.oy * cam.dpr);
  rc.lineJoin = 'round'; rc.lineCap = 'round'; drawRoof(rc, 0, 0);
}
let bgSky = null, roofCache = null;

let glowGrad = null;
function drawWorldBg(c) {
  if (!SCENE.roof) { drawMarketBg(c); return; }
  // hills + grass
  c.fillStyle = '#34446a'; c.beginPath(); c.moveTo(-1000, 600); for (let x = -1000; x <= 2000; x += 200) c.lineTo(x, 520 + Math.sin(x / 300) * 30); c.lineTo(2000, 600); c.fill();
  c.fillStyle = '#2f6b45'; c.fillRect(-3000, 596, 7000, 3000);
  c.fillStyle = '#245a39'; for (let x = -600; x < 1600; x += 18) { c.beginPath(); c.moveTo(x, 600); c.lineTo(x + 5, 590); c.lineTo(x + 9, 600); c.fill(); }
  // marquee interior
  const r = SCENE.roof;
  c.save(); c.beginPath(); c.moveTo(28, 600); c.lineTo(28, r.eaveY); c.lineTo(r.apexX, r.apexY); c.lineTo(972, r.eaveY); c.lineTo(972, 600); c.closePath(); c.clip();
  for (let x = 28, i = 0; x < 972; x += 36, i++) { c.fillStyle = i % 2 ? '#ffd8e2' : '#fff0dc'; c.fillRect(x, 0, 36, 600); }
  if (!glowGrad) { glowGrad = c.createRadialGradient(500, 420, 40, 500, 420, 520); glowGrad.addColorStop(0, 'rgba(255,220,150,.35)'); glowGrad.addColorStop(1, 'rgba(90,60,60,.2)'); }
  c.fillStyle = glowGrad; c.fillRect(0, 0, 1000, 600);
  // fairy lights
  for (let k = 0; k < 2; k++) {
    const y0 = 245 + k * 50; c.strokeStyle = 'rgba(43,24,56,.5)'; c.lineWidth = 1.5; c.beginPath();
    const pts = [];
    for (let x = 30; x <= 970; x += 10) { const sw = Math.abs(Math.sin((x - 30) / 940 * Math.PI * 4)) * 26; const y = y0 + sw - (k ? 0 : Math.abs(x - 500) * -0.02); pts.push([x, y]); c.lineTo(x, y); }
    c.stroke();
    pts.forEach((p, i) => { if (i % 4) return; const col = ['#ffd23f', '#ff5d8f', '#33c3c9', '#fff4e0'][(i / 4 + k) % 4]; c.fillStyle = col; c.globalAlpha = 0.25; c.beginPath(); c.arc(p[0], p[1] + 4, 9, 0, 7); c.fill(); c.globalAlpha = 1; c.beginPath(); c.arc(p[0], p[1] + 4, 3.5, 0, 7); c.fill(); });
  }
  c.restore();
  // floor
  c.fillStyle = '#b8743f'; c.fillRect(28, 600, 944, 44);
  c.strokeStyle = '#8f552a'; c.lineWidth = 2;
  for (let y = 611; y < 644; y += 11) { c.beginPath(); c.moveTo(28, y); c.lineTo(972, y); c.stroke(); }
  for (let x = 40, i = 0; x < 972; x += 46, i++) { const y = 600 + (i % 3) * 11; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 11); c.stroke(); }
  c.fillStyle = '#5b3720'; c.fillRect(28, 644, 944, 3000);
  c.lineWidth = 3.2; c.strokeStyle = INK; c.beginPath(); c.moveTo(-1000, 600); c.lineTo(4000, 600); c.stroke();
  }

function roofLine(x, sag) {
  const base = roofY(SCENE.roof, x);
  const droop = 220 + 130 * (1 - Math.pow((x - 500) / 540, 2));
  return base + (droop - base) * sag;
}
function drawRoof(c, sag, T) {
  const xs = []; for (let x = -70; x <= 1070; x += 15) xs.push(x);
  // canvas band
  for (let i = 0; i < xs.length - 1; i++) {
    const a = xs[i], b = xs[i + 1];
    c.beginPath(); c.moveTo(a, roofLine(a, sag) - 34); c.lineTo(b, roofLine(b, sag) - 34); c.lineTo(b, roofLine(b, sag) + 1); c.lineTo(a, roofLine(a, sag) + 1); c.closePath();
    c.fillStyle = Math.floor((a + 70) / 45) % 2 ? '#ff6f9c' : '#fff4e0'; c.fill();
  }
  c.lineWidth = LW; c.strokeStyle = INK;
  c.beginPath(); xs.forEach((x, i) => i ? c.lineTo(x, roofLine(x, sag) - 34) : c.moveTo(x, roofLine(x, sag) - 34)); c.stroke();
  // scalloped valance
  c.beginPath(); c.moveTo(xs[0], roofLine(xs[0], sag));
  for (let x = -70; x < 1070; x += 30) {
    const y0 = roofLine(x, sag), y1 = roofLine(x + 30, sag);
    c.quadraticCurveTo(x + 15, (y0 + y1) / 2 + 18, x + 30, y1);
  }
  c.lineTo(1070, roofLine(1070, sag) - 2); c.lineTo(-70, roofLine(-70, sag) - 2); c.closePath();
  c.fillStyle = '#fff4e0'; c.fill(); c.stroke();
  for (let x = -70, i = 0; x < 1070; x += 30, i++) {
    if (i % 2) continue; const y0 = roofLine(x, sag), y1 = roofLine(x + 30, sag);
    c.beginPath(); c.moveTo(x, y0); c.quadraticCurveTo(x + 15, (y0 + y1) / 2 + 18, x + 30, y1); c.closePath(); c.fillStyle = '#ff6f9c'; c.fill(); c.stroke();
  }
  // bunting
  const cols = ['#ffd23f', '#33c3c9', '#ff5d8f', '#7b4fd6'];
  c.beginPath(); for (let x = 30; x <= 970; x += 10) { const y = roofLine(x, sag) + 30 + Math.sin((x - 30) / 940 * Math.PI * 3) * -8; x === 30 ? c.moveTo(x, y) : c.lineTo(x, y); }
  c.lineWidth = 2; c.stroke();
  for (let x = 40, i = 0; x < 960; x += 34, i++) {
    const y = roofLine(x, sag) + 30 + Math.sin((x - 30) / 940 * Math.PI * 3) * -8;
    const sw = Math.sin(T / 500 + i) * 1.5;
    c.beginPath(); c.moveTo(x - 9, y); c.lineTo(x + 9, y + 1); c.lineTo(x + sw, y + 20); c.closePath(); c.fillStyle = cols[i % 4]; c.fill(); c.lineWidth = 2.2; c.stroke();
  }
}

/* ======================================================================
   EFFECTS
   ====================================================================== */
const G = {
  state: 'title', mode: 'daily', ripples: [], roomsFor: null, sim: null, sel: null, drag: null, aim: null,
  acc: 0, tScale: 1, slowmo: 0, shake: 0, evIdx: 0, particles: [], popups: [], bubbles: [],
  shown: 0, endTimer: 0, last: null, replay: false, newSecrets: [], T: 0, zoomT: 0, focus: null,
  trauma: 0, animT: 0, alpha: 1, squash: {}, aimShow: null, marks: [], pmarks: {}, react: {}, kind: null, day: null,
};

function burst(type, x, y, n, opts = {}) {
  for (let i = 0; i < n; i++) {
    const a = rr(0, Math.PI * 2), sp = rr(opts.min || 1, opts.max || 5);
    G.particles.push({
      type, x, y, vx: Math.cos(a) * sp + (opts.vx || 0), vy: Math.sin(a) * sp - (opts.up || 2), rot: rr(0, 6), vr: rr(-0.3, 0.3),
      life: rr(opts.life || 40, (opts.life || 40) * 1.6), age: 0, size: rr(opts.s0 || 3, opts.s1 || 7),
      color: opts.colors ? opts.colors[Math.floor(rnd() * opts.colors.length)] : opts.color || '#fff', g: opts.g ?? 0.25,
      flip: rr(0, 6), ph: rr(0, 6),
    });
    const q = G.particles[G.particles.length - 1];
    if (type === 'shard' || type === 'blob' || type === 'confetti') q.life *= 2.2;   // debris settles and lingers
  }
  if (G.particles.length > 500) G.particles.splice(0, G.particles.length - 500);
}
function popup(x, y, text, opts = {}) { G.popups.push({ x, y, text, age: 0, life: opts.life || 80, big: !!opts.big, color: opts.color || '#ffd23f', sub: opts.sub }); }
function bubble(id, text, big) { G.bubbles = G.bubbles.filter((b) => b.id !== id); G.bubbles.push({ id, text, age: 0, life: big ? 90 : 70, big }); }
// camera shake is 'trauma' based: hits add trauma, it drains linearly and the
// offset follows smooth layered sine noise rather than per-frame random jitter.
function shake(k) { G.trauma = Math.min(1, G.trauma + k / 18); }
function squash(id, k) { if (id) G.squash[id] = { t0: G.animT, k: Math.min(0.16, k) }; }
function react(id, type) { if (id) G.react[id] = { type, t0: G.animT }; }
function slowmo(ms) { G.slowmo = Math.max(G.slowmo, ms); }

function handleEvent(e) {
  const s = G.sim;
  switch (e.type) {
    case 'nudge': Sfx.play('nudge'); burst('spark', e.x, e.y, 8, { colors: ['#fff', '#ffd23f'], max: 4, life: 18, g: 0 }); break;
    case 'damage': {
      const big = e.value >= 1000;
      const near = !big && G.popups.find((p) => p.sub && p.sub.startsWith(e.label) && p.age < 30 && Math.abs(p.x - e.x) < 120);
      if (near) { near.sum += e.value; near.n++; near.text = '+' + fmt(near.sum); near.sub = `${e.label} ×${near.n}`; near.age = Math.min(near.age, 4); }
      else {
        const y = e.id === 'marquee' ? 330 : e.y - 10;
        popup(e.x, y, '+' + fmt(e.value), { big, sub: e.label, color: big ? '#ff5d8f' : '#ffd23f', life: big ? 120 : 80 });
        G.popups[G.popups.length - 1].sum = e.value; G.popups[G.popups.length - 1].n = 1;
      }
      shake(Math.min(14, 1.5 + Math.log10(e.value + 1) * 2.4));
      squash(e.id, 0.05 + Math.log10(e.value + 1) * 0.025);
      if (big) slowmo(1100);
      bumpScore();
      break;
    }
    case 'break': {
      const x = e.x, y = e.y;
      if (e.fx === 'shatter') {
        const ice = e.kind === undefined && e.id === 'swan';
        burst('shard', x, y, e.id === 'swan' ? 26 : e.kind === 'bottle' ? 16 : 10, { colors: e.id === 'swan' ? ['#bdf0ff', '#fff', '#8fd8f5'] : e.kind === 'bottle' ? ['#2f8a55', '#5fc98a', '#fff'] : ['#e8f6ff', '#fff', '#ffd96b'], max: e.id === 'swan' ? 7 : 5, life: 50 });
        Sfx.play('glass', e.id === 'swan' ? 1.4 : 1); if (ice) Sfx.play('crash', 0.5);
      } else if (e.fx === 'splat') { burst('blob', x, y + 20, 24, { colors: ['#fff6e8', '#ff9cc0', '#ff5d8f'], max: 6, life: 50, s0: 4, s1: 9 }); Sfx.play('splat'); popup(x, y - 60, 'SPLAT!', { color: '#fff6e8', life: 60 }); }
      else if (e.fx === 'smash') {
        burst('dust', x, y, 14, { color: '#d8c6b0', max: 3, life: 50, g: -0.02, s0: 6, s1: 14 });
        if (e.kind === 'chandelier') { burst('shard', x, y, 30, { colors: ['#bdf0ff', '#fff', '#f5b82e'], max: 7, life: 60 }); Sfx.play('glass', 1.5); Sfx.play('crash'); popup(x, y - 50, 'KER-RASH!', { color: '#bdf0ff', life: 80, big: true }); }
        else if (e.kind === 'speaker') { burst('dust', x, y, 10, { color: '#7a7590', max: 2, life: 70, g: -0.05, s0: 8, s1: 16 }); Sfx.play('crash', 0.8); Sfx.play('screech'); }
        else Sfx.play('crash', 0.7);
      } else if (e.fx === 'crush') { Sfx.play('crunch'); burst('confetti', x, y, 10, { colors: ['#ffd23f', e.color || '#7b4fd6'], max: 3, life: 50 }); }
      else if (e.fx === 'dent') Sfx.play('clang');
      else if (e.fx === 'snuff') { Sfx.play('snuff'); burst('dust', x, y - 26, 5, { color: '#bbb', max: 1, life: 50, g: -0.05, s0: 3, s1: 6 }); }
      break;
    }
    case 'pop': burst('confetti', e.x, e.y, 26, { colors: [e.color, '#fff', '#ffd23f'], max: 6, life: 60 }); popup(e.x, e.y - 30, 'POP!', { color: '#fff', life: 50 }); Sfx.play('pop'); shake(3); break;
    case 'cork': burst('spark', e.x, e.y, 14, { colors: ['#fff', '#ffe66b'], max: 5, life: 30, g: 0.05 }); popup(e.x, e.y - 20, 'THWOP!', { color: '#ffe66b', life: 50 }); Sfx.play('cork'); break;
    case 'say': {
      bubble(e.id, e.text, e.big);
      const w = e.who;
      Sfx.play(w === 'dog' ? (e.text === 'Hmph.' ? 'hmph' : 'bark') : w === 'waiter' ? (e.big ? 'whoa' : 'eh')
        : w === 'nan' ? (e.text === 'Whoops!' ? 'nanfall' : 'nan') : w === 'stacker' ? 'dev' : w === 'guard' ? 'keith' : w === 'chef' ? 'chef' : 'eh');
      break;
    }
    case 'ouch': squash(e.id, 0.13); burst('star', e.x, e.y - 10, 5, { color: '#ffd23f', max: 2, life: 60, g: 0, s0: 5, s1: 7 }); Sfx.play('boing'); break;
    case 'snap': Sfx.play('twang'); popup(e.x, e.y - 20, 'SNAP!', { color: '#fff', life: 50 }); break;
    case 'timber': popup(500, 270, 'TIMBER!', { big: true, color: '#ff5d8f', life: 140 }); Sfx.play('timber'); shake(20); slowmo(1600); break;
    case 'secret': showToast(e.name, e.bonus); Sfx.play('kaching'); slowmo(1400); bumpScore(); break;
    case 'chain': if (e.chain >= 2) Sfx.play('tick', e.chain); updateLive(0); break;
    case 'thud': squash(e.id, Math.min(0.12, e.sev * 0.012)); if (e.sev > 3) { Sfx.play('thud', e.sev / 8); burst('dust', e.x, e.y + 10, 3, { color: '#e0cdb5', max: 1.5, life: 30, g: -0.02, s0: 4, s1: 8 }); } break;
    case 'clink': Sfx.play('clink', e.sev / 3); break;
    case 'trip': shake(4); squash(e.id, 0.1); react(e.id, 'alarm'); break;
    case 'bark': react(e.id, 'alarm'); break;
    case 'notice': react(e.id, 'spot'); break;
    case 'wobble': react(e.id, 'wobble'); Sfx.play('whoa', 0.6); break;
    case 'slip': react(e.id, 'alarm'); Sfx.play('squelch'); break;
    case 'land': {
      const o = s.byId[e.id]; if (!o) break;
      react(e.id, 'land'); squash(e.id, 0.16); shake(5); Sfx.play('thud', 1);
      burst('dust', o.body.position.x, 596, 10, { color: '#e0cdb5', max: 2.4, life: 45, g: -0.02, s0: 6, s1: 13, up: 0.3 });
      break;
    }
    case 'grab': Sfx.play('screech'); break;
    case 'spray': popup(e.x, e.y - 50, 'PSSSHHH!', { color: '#fff', life: 70, big: true }); Sfx.play('hiss'); shake(5); slowmo(600); break;
    case 'sputter': { const o = s.byId[e.id]; if (o) popup(o.body.position.x, o.body.position.y - 40, 'pfft.', { color: '#fff4e0', life: 50 }); break; }
    case 'powercut': burst('spark', e.x, e.y - 10, 24, { colors: ['#fff', '#ffe66b', '#5fb0ff'], max: 5, life: 34, g: 0.1 }); popup(e.x, e.y - 70, 'POWER CUT!', { color: '#ffe66b', life: 110, big: true }); Sfx.play('zap'); shake(8); slowmo(900); break;
    case 'enter': {
      const o = s.byId[e.id]; if (!o || !['ext', 'car', 'disco', 'keg', 'dog'].includes(o.kind)) break;
      const z = (SCENE.zones || []).find((q) => q.id === e.zone); if (!z) break;
      popup(o.body.position.x, o.body.position.y - (o.h || 40) / 2 - 40, `Into the ${z.name.toLowerCase()}!`, { color: '#bfeff1', life: 80 });
      if (o.kind === 'car') Sfx.play('rumble');
      break;
    }
    case 'fling': popup(e.x || 860, (e.y || 480) - 30, 'SPLOSH!', { color: '#bdf0ff', life: 50 }); Sfx.play('splat'); break;
  }
}

/* ======================================================================
   RENDER
   ====================================================================== */
// Render-side interpolation: the physics runs at a fixed 60 Hz, the screen may not.
// Each object remembers where it was before the last step; we draw it part-way
// between that and where it is now. Purely visual — the simulation never sees it.
function ip(o) {
  const b = o.body, t = G.alpha;
  if (o.px === undefined || t >= 1) return { x: b.position.x, y: b.position.y, a: b.angle };
  let da = b.angle - o.pa; if (da > Math.PI) da -= 2 * Math.PI; else if (da < -Math.PI) da += 2 * Math.PI;
  return { x: o.px + (b.position.x - o.px) * t, y: o.py + (b.position.y - o.py) * t, a: o.pa + da * t };
}
function snapshot(s) { for (const o of s.objs) { const b = o.body; o.px = b.position.x; o.py = b.position.y; o.pa = b.angle; } }
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const easeOutBack = (t) => { const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
// layered sines: smooth, non-repeating-looking noise in [-1, 1]
function snoise(t, seed) { return Math.sin(t * 0.0817 + seed) * 0.5 + Math.sin(t * 0.1313 + seed * 2.3) * 0.3 + Math.sin(t * 0.2071 + seed * 4.1) * 0.2; }

function render() {
  const c = ctx, T = G.animT;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = '#1b2030'; c.fillRect(0, 0, cv.width, cv.height);
  const tr = Math.pow(G.trauma, 1.6) * 16;
  const sx = tr ? snoise(G.T, 1.7) * tr : 0, sy = tr ? snoise(G.T, 5.2) * tr * 0.8 : 0;
  const zoomed = G.zoomT > 0;
  c.setTransform(1, 0, 0, 1, sx * cam.dpr, sy * cam.dpr);
  if (cam.wide) {
    c.setTransform(cam.dpr, 0, 0, cam.dpr, 0, 0); drawWideSky(c);
    const kF = 0.5;                                     // the garden outside moves at half speed
    c.setTransform(cam.dpr * cam.s, 0, 0, cam.dpr * cam.s, (cam.ox + cam.v.cx * cam.s * (1 - kF) + sx) * cam.dpr, (cam.oy + sy) * cam.dpr);
    c.lineJoin = 'round'; c.lineCap = 'round'; drawEveningFar(c, T);
  } else if (zoomed) { if (bgSky) c.drawImage(bgSky, 0, 0); } else if (bg) c.drawImage(bg, 0, 0);
  c.setTransform(cam.dpr * cam.s, 0, 0, cam.dpr * cam.s, (cam.ox + sx) * cam.dpr, (cam.oy + sy) * cam.dpr);
  c.lineJoin = 'round'; c.lineCap = 'round';
  if (cam.wide) drawEveningBg(c, T);
  else if (zoomed) drawWorldBg(c);
  const s = G.sim; if (!s) return;
  const P = {}; for (const o of s.objs) if (!o.dead) P[o.id] = ip(o);
  const dxOf = (o) => P[o.id].x - o.body.position.x, dyOf = (o) => P[o.id].y - o.body.position.y;

  // soft contact shadows: tighter and darker the closer to the floor
  for (const o of s.objs) {
    if (o.dead || o.kind === 'balloon' || o.kind === 'chandelier' || o.kind === 'pole' || o.kind === 'cork') continue;
    const b = o.body; const bottom = b.bounds.max.y + dyOf(o); if (bottom < 540) continue;
    const k = clamp(1 - (600 - bottom) / 60, 0, 1);
    const w = (b.bounds.max.x - b.bounds.min.x) * 0.5 * (0.7 + 0.3 * k);
    c.fillStyle = `rgba(43,24,56,${(0.08 + 0.16 * k).toFixed(3)})`;
    c.beginPath(); c.ellipse(P[o.id].x, 601, w, 2 + 3 * k, 0, 0, 7); c.fill();
  }

  // strings + ropes
  for (const l of s.links) {
    if (l.dead) continue;
    if (l.kind === 'string') {
      const A = l.a.body, pA = P[l.a.id] || { x: A.position.x, y: A.position.y }, pB = P[l.b.id]; if (!pB) continue;
      const ax = pA.x + l.c.pointA.x, ay = pA.y + l.c.pointA.y;
      const pb = rot({ x: 0, y: 26 }, pB.a); const bx = pB.x + pb.x, by = pB.y + pb.y;
      // string slack sways with the balloon's motion
      const sway = clamp((l.b.body.velocity.x || 0) * -3, -14, 14) + 8;
      c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo((ax + bx) / 2 + sway, (ay + by) / 2, bx, by); c.lineWidth = 1.6; c.strokeStyle = '#fff4e0'; c.stroke();
    } else if (l.kind === 'rope') {
      const pB = P[l.b.id]; if (!pB) continue;
      const bx = pB.x + l.c.pointB.x, by = pB.y + l.c.pointB.y;
      const chain = l.b.kind === 'pan' || l.b.kind === 'disco';
      line(c, [l.c.pointA.x, l.c.pointA.y, bx, by], chain ? 4 : 5); line(c, [l.c.pointA.x, l.c.pointA.y, bx, by], chain ? 1.8 : 2.4, chain ? '#c9ced8' : '#f5b82e');
      // the frayed one: a few loose strands where it's going
      if (l.b.def.frayed) { const fx = (l.c.pointA.x + bx) / 2, fy = by - 44; for (let i = -1; i <= 1; i++) line(c, [fx, fy, fx + i * 6, fy + 5 + Math.abs(i) * 2], 1.4); }
    }
  }

  // objects sorted by layer
  const list = s.objs.filter((o) => !o.dead).sort((a, b) => a.z - b.z);
  for (const o of list) {
    const p = P[o.id];
    c.save(); c.translate(p.x, p.y); c.rotate(p.a);
    // squash & stretch: a damped spring after a knock, scaled about the object's base
    let sqx = 1, sqy = 1;
    const q = G.squash[o.id];
    if (q) {
      const age = (T - q.t0) / 16.67;
      if (age > 60) delete G.squash[o.id];
      else { const v = q.k * Math.exp(-age / 9) * Math.cos(age / 2.6); sqy = 1 - v; sqx = 1 + v * 0.7; }
    }
    // characters breathe; the running dog bobs on its stride
    if (o.t.character && o.state !== 'down' && o.state !== 'slip') {
      const rate = o.state === 'sleep' ? 900 : 520;
      sqy *= 1 + Math.sin(T / rate + o.z) * (o.state === 'sleep' ? 0.022 : 0.012);
      if (o.kind === 'dog' && o.state === 'run') c.translate(0, -Math.abs(Math.sin(T / 40)) * 3.5);
    }
    const rc = G.react[o.id];
    if (rc && rc.type === 'wobble') {          // a wobble sways about the feet and dies away
      const age = (T - rc.t0) / 16.67, hb = (o.h || 0) / 2;
      if (age < 90) { c.translate(0, hb); c.rotate(Math.sin(age / 3.2) * 0.09 * Math.exp(-age / 30)); c.translate(0, -hb); }
    }
    if (sqx !== 1 || sqy !== 1) { const hb = (o.h || 0) / 2; c.translate(0, hb); c.scale(sqx, sqy); c.translate(0, -hb); }
    c.translate(-o.off.x, -o.off.y);
    (DRAW[o.type] || DRAW.gift)(c, o, T);
    c.restore();
  }

  // roof: the canvas drops and settles like heavy fabric (damped spring), not a cartoon bounce
  let sag = 0;
  if (s.collapse) {
    const t = Math.max(0, s.stepN - s.collapse.step - 1 + G.alpha);
    sag = Math.max(0, 1 - Math.exp(-t / 16) * Math.cos(t / 10));
  }
  if (!SCENE.roof) { /* flat ceiling is part of the background */ }
  else if (sag > 0 || zoomed || !roofCache) drawRoof(c, sag, T);
  else { c.save(); c.setTransform(1, 0, 0, 1, sx * cam.dpr, sy * cam.dpr); c.drawImage(roofCache, 0, 0); c.restore(); }

  // zzz
  for (const id of ['uncle', 'dog']) {
    const o = s.byId[id]; if (!o || o.dead || o.state !== 'sleep') continue;
    const p = P[id];
    for (let i = 0; i < 3; i++) {
      const t = ((G.T / 1800 + i / 3) % 1);
      c.globalAlpha = Math.sin(t * Math.PI) * 0.9;
      c.font = `900 ${10 + t * 10}px ${FONT}`; c.fillStyle = '#fff4e0'; c.strokeStyle = INK; c.lineWidth = 3;
      const x = p.x + (id === 'dog' ? 40 : 18) + t * 18 + Math.sin(t * 5) * 4, y = p.y - (id === 'dog' ? 20 : 44) - easeOutCubic(t) * 34;
      c.strokeText('z', x, y); c.fillText('z', x, y);
    }
    c.globalAlpha = 1;
  }

  // particles
  for (const p of G.particles) {
    const t = p.age / p.life;
    c.globalAlpha = p.type === 'dust' ? Math.pow(1 - t, 2) * 0.55 : clamp((1 - t) / 0.3, 0, 1);
    c.save(); c.translate(p.x, p.y); c.rotate(p.rot);
    if (p.type === 'shard') {
      c.scale(Math.cos(p.flip) || 0.05, 1);            // tumbling edge-on
      c.beginPath(); c.moveTo(-p.size / 2, 0); c.lineTo(p.size / 2, -p.size / 3); c.lineTo(0, p.size / 2); c.closePath(); c.fillStyle = p.color; c.fill(); c.lineWidth = 1.2; c.strokeStyle = INK; c.stroke();
    } else if (p.type === 'confetti') {
      c.scale(1, Math.cos(p.flip));                     // paper flipping as it flutters
      c.fillStyle = p.color; c.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
    } else if (p.type === 'blob') { circ(c, 0, 0, p.size / 2 * (p.rest ? 1.25 : 1), p.color, 1.6); }
    else if (p.type === 'dust') { c.fillStyle = p.color; c.beginPath(); c.arc(0, 0, p.size * (0.6 + 0.9 * easeOutCubic(t)), 0, 7); c.fill(); }
    else if (p.type === 'star') { star(c, 0, 0, p.size * (t < 0.15 ? easeOutBack(t / 0.15) : 1), p.color); }
    else { c.fillStyle = p.color; c.beginPath(); c.arc(0, 0, p.size / 2 * (1 - t * 0.6), 0, 7); c.fill(); }
    c.restore();
  }
  c.globalAlpha = 1;

  if (cam.wide) drawEveningFront(c, s, T);
  // foam behind a skidding extinguisher
  for (const o of s.objs) if (o.spray > 0 && P[o.id] && rnd() < 0.9) G.particles.push({ type: 'dust', x: P[o.id].x - o.dir * 14, y: P[o.id].y - 18 + rr(-4, 4), vx: -o.dir * rr(3, 6), vy: rr(-1.2, 0.4), g: -0.01, age: 0, life: 40, size: rr(6, 11), color: '#ffffff', rot: 0, vr: 0, flip: 0, ph: 0 });
  if (G.particles.length > 500) G.particles.splice(0, G.particles.length - 500);

  // dizzy stars over hit characters
  for (const o of s.objs) {
    if (!o.t.character || o.dead) continue; const id = o.id;
    const dazed = o.state === 'down' || o.state === 'dazed' || (o.kind === 'uncle' && o.hit) || (o.state === 'slip' && s.stepN - o.stateStep > 50);
    if (!dazed) continue;
    const b = o.body, top = { x: P[id].x, y: b.bounds.min.y + dyOf(o) - 8 };
    for (let i = 0; i < 3; i++) {
      const a = T / 380 + i * 2.094, depth = Math.sin(a);
      c.globalAlpha = 0.55 + 0.45 * (depth + 1) / 2;
      star(c, top.x + Math.cos(a) * 16, top.y + depth * 5, 4 + depth * 1.2, '#ffd23f');
    }
    c.globalAlpha = 1;
  }

  // reactions: a '!' when someone notices or panics (the rest is in their poses)
  for (const id in G.react) {
    const rc = G.react[id], o = s.byId[id]; if (!o || o.dead || !P[id]) continue;
    const age = (T - rc.t0) / 16.67; if (age > 70) { if (rc.type !== 'wobble' || age > 90) delete G.react[id]; continue; }
    if (rc.type !== 'spot' && rc.type !== 'alarm') continue;
    const top = o.body.bounds.min.y + dyOf(o) - 10, x = P[id].x + 22 * (o.face || 1);
    const k = age < 8 ? easeOutBack(age / 8) : 1;
    c.globalAlpha = clamp((70 - age) / 15, 0, 1);
    c.save(); c.translate(x, top - 6 - Math.min(age, 10)); c.scale(k, k); c.rotate(-0.12);
    c.font = `900 30px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 7; c.strokeStyle = INK; c.strokeText('!', 0, 0); c.fillStyle = rc.type === 'spot' ? '#ffd23f' : '#ff5d8f'; c.fillText('!', 0, 0);
    c.restore();
    c.globalAlpha = 1;
  }

  // markers: where you've already nudged today, which way, and what it did
  if (G.state === 'aim' && G.marks.length) {
    const seen = {};
    for (const m of G.marks) {
      const o = s.byId[m.id]; if (!o || !P[m.id]) continue;
      const n = (seen[m.id] = (seen[m.id] || 0) + 1) - 1;
      const x = P[m.id].x, y = o.body.bounds.min.y - 16 - n * 22, a = m.a * Math.PI / 180;
      c.save(); c.translate(x, y); c.globalAlpha = 0.92;
      const label = `${m.tag} ${fmt(m.score)}`;
      c.font = `900 11px ${FONT}`; const w = c.measureText(label).width + 30;
      c.beginPath(); rrect(c, -w / 2, -9, w, 18, 8); fs(c, m.tag === 'P' ? '#bfeff1' : '#fff4e0', 2.2);
      c.save(); c.translate(-w / 2 + 10, 0); c.rotate(a);
      line(c, [-5, 0, 5, 0], 2.6); line(c, [1, -3.5, 5, 0, 1, 3.5], 2.6); c.restore();
      c.fillStyle = INK; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(label, -w / 2 + 19, 0.5);
      c.restore();
    }
    c.globalAlpha = 1;
  }

  // weak points: a faint glint until found, a badge after; and search ripples
  if (SCENE.weak && G.state === 'aim' && G.kind !== 'answer') {
    const found = weakFound();
    SCENE.weak.forEach((w, i) => {
      const p = weakPos(w); if (!p) return;
      if (found.includes(w.id)) {
        c.save(); c.translate(p.x, p.y); const k = 1 + Math.sin(G.T / 300 + i) * 0.08; c.scale(k, k);
        c.setLineDash([4, 4]); c.beginPath(); c.arc(0, 0, 13, 0, 7); c.lineWidth = 2.4; c.strokeStyle = '#ffd23f'; c.stroke(); c.setLineDash([]);
        circ(c, 15, -15, 8, '#ffd23f', 2.2); c.fillStyle = INK; c.font = `900 11px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('!', 15, -14.5);
        c.restore();
      } else {
        const ph = ((G.T / 1000 + i * 1.37) % 4.2);
        if (ph < 0.5) { c.globalAlpha = Math.sin(ph / 0.5 * Math.PI) * 0.75; star(c, p.x, p.y, 3 + ph * 8, '#fffbe6'); c.globalAlpha = 1; }
      }
    });
  }
  for (const r of G.ripples) {
    const a = (G.T - r.t0) / 500; if (a > 1) continue;
    c.globalAlpha = 1 - a; c.beginPath(); c.arc(r.x, r.y, 6 + a * 26, 0, 7); c.lineWidth = 3; c.strokeStyle = '#fff4e0'; c.stroke(); c.globalAlpha = 1;
  }
  if (G.ripples.length && G.T - G.ripples[0].t0 > 600) G.ripples.shift();

  // speech bubbles
  for (const bb of G.bubbles) {
    const o = s.byId[bb.id]; if (!o || !P[bb.id]) continue;
    const b = o.body;
    const sc = bb.age < 12 ? easeOutBack(bb.age / 12) : 1;
    c.globalAlpha = clamp((bb.life - bb.age) / 12, 0, 1);
    const x = P[bb.id].x + (bb.id === 'waiter' ? -10 : 10), y = b.bounds.min.y + dyOf(o) - 18;
    c.save(); c.translate(x, y); c.scale(sc * (bb.big ? 1.15 : 1), sc * (bb.big ? 1.15 : 1));
    c.font = `900 16px ${FONT}`; const w = c.measureText(bb.text).width + 18;
    c.beginPath(); rrect(c, -w / 2, -30, w, 26, 10); c.moveTo(-4, -4); c.lineTo(2, 6); c.lineTo(6, -4); fs(c, '#fff', 3);
    c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(bb.text, 0, -16);
    c.restore();
  }
  c.globalAlpha = 1;

  // money popups: pop in, drift up and ease off, fade out
  c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const p of G.popups) {
    const t = p.age / p.life;
    const a = (t > 0.7 ? 1 - (t - 0.7) / 0.3 : 1) * (p.big ? 1 : 1 - 0.55 * (G.toastDim || 0));
    const sc = p.age < 10 ? 0.4 + 0.6 * easeOutBack(p.age / 10) : 1;
    c.globalAlpha = a;
    c.save(); c.translate(p.x, p.y - easeOutCubic(t) * 46); c.scale(sc, sc);
    const size = p.big ? 34 : 20;
    c.font = `900 ${size}px ${FONT}`; c.lineWidth = p.big ? 8 : 6; c.strokeStyle = INK; c.strokeText(p.text, 0, 0); c.fillStyle = p.color; c.fillText(p.text, 0, 0);
    if (p.sub) { c.font = `800 ${p.big ? 16 : 12}px ${FONT}`; c.lineWidth = 4; c.strokeText(p.sub, 0, size * 0.75); c.fillStyle = '#fff4e0'; c.fillText(p.sub, 0, size * 0.75); }
    c.restore();
  }
  c.globalAlpha = 1;

  // selection ring + aim arrow
  if (G.state === 'aim' && G.sel) {
    const p = P[G.sel.id]; const r = Math.max(G.sel.w, G.sel.h) / 2 + 10 + Math.sin(G.T / 260) * 1.5;
    c.save(); c.translate(p.x, p.y);
    c.setLineDash([8, 7]); c.lineDashOffset = -G.T / 40;
    c.beginPath(); c.arc(0, 0, r, 0, 7); c.lineWidth = 7; c.strokeStyle = INK; c.stroke();
    c.beginPath(); c.arc(0, 0, r, 0, 7); c.lineWidth = 3.5; c.strokeStyle = '#ffd23f'; c.stroke();
    c.restore();
  }
  c.setTransform(cam.dpr, 0, 0, cam.dpr, 0, 0);
  if (G.state === 'aim' && G.sel && G.aimShow && G.aimShow.p > 0.004) drawArrow(c);
}
const FONT = getComputedStyle(document.documentElement).getPropertyValue('--font') || 'sans-serif';

function star(c, x, y, r, col) {
  c.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad); }
  c.closePath(); fs(c, col, 1.8);
}
function drawArrow(c) {
  const b = G.sel.body, p = toScreen(b.position.x, b.position.y), a = G.aimShow.a * Math.PI / 180, pw = G.aimShow.p;
  const len = 26 + pw * 120, w = 9 + pw * 6;
  const col = `hsl(${120 - pw * 120},92%,58%)`;
  c.save(); c.translate(p.x, p.y); c.rotate(a);
  const start = Math.max(G.sel.w, G.sel.h) / 2 * cam.s + 6;
  const path = () => { c.beginPath(); c.moveTo(start, -w / 2); c.lineTo(start + len, -w / 2); c.lineTo(start + len, -w); c.lineTo(start + len + w * 1.6, 0); c.lineTo(start + len, w); c.lineTo(start + len, w / 2); c.lineTo(start, w / 2); c.closePath(); };
  path(); c.lineWidth = 7; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); path(); c.fillStyle = col; c.fill();
  c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(start + 3, -w / 2 + 2, len - 6, 2.5);
  c.restore();
  // power label
  const lx = p.x + Math.cos(a) * (Math.max(G.sel.w, G.sel.h) / 2 * cam.s + len + w * 2 + 26), ly = p.y + Math.sin(a) * (Math.max(G.sel.w, G.sel.h) / 2 * cam.s + len + w * 2 + 18);
  c.font = `900 18px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 6; c.strokeStyle = INK;
  const t = Math.round((G.aim ? G.aim.power : pw) * 100) + '%'; c.strokeText(t, lx, ly); c.fillStyle = '#fff4e0'; c.fillText(t, lx, ly);
}

/* ======================================================================
   LOOP
   ====================================================================== */
let lastT = 0;
function frame(now) {
  const dt = Math.min(50, now - (lastT || now)); lastT = now; G.T = now;
  updateCamera(dt);
  if (cam.wide || G.roomsFor) updateRooms();
  const running = G.state === 'run' && G.sim;
  if (running) {
    // slow-mo eases in quickly and out gently (frame-rate independent)
    const target = G.slowmo > 0 ? 0.25 : 1;
    G.tScale += (target - G.tScale) * (1 - Math.exp(-dt / (target < G.tScale ? 70 : 320)));
    if (Math.abs(target - G.tScale) < 0.002) G.tScale = target;
    G.slowmo = Math.max(0, G.slowmo - dt);
    G.acc += dt * G.tScale * (G.speed || 1);
    let n = 0;
    while (G.acc >= STEP_MS && n < (G.speed ? 4 * G.speed : 4) && !G.sim.done) {
      snapshot(G.sim);
      G.sim.step(); G.acc -= STEP_MS; n++;
      while (G.evIdx < G.sim.events.length) handleEvent(G.sim.events[G.evIdx++]);
    }
    if (n === 4 && !G.speed) G.acc = Math.min(G.acc, STEP_MS);
    updateLive(dt);
    if (G.sim.done) { G.endTimer += dt * (G.speed || 1); if (G.endTimer > 1400) finishRun(); }
  }
  G.alpha = running && !G.sim.done ? clamp(G.acc / STEP_MS, 0, 1) : 1;
  G.animT += dt * (running ? G.tScale : 1);
  // aim arrow eases toward the finger instead of snapping
  if (G.state === 'aim' && G.aim) {
    if (!G.aimShow) G.aimShow = { a: G.aim.angle, p: 0 };
    const f = 1 - Math.exp(-dt / 45);
    let da = G.aim.angle - G.aimShow.a; da = ((da + 540) % 360) - 180;
    G.aimShow.a += da * f; G.aimShow.p += (G.aim.power - G.aimShow.p) * f;
  } else if (G.aimShow) { G.aimShow.p *= Math.exp(-dt / 40); if (G.aimShow.p < 0.004 || G.state !== 'aim') G.aimShow = null; }
  // effects advance with the (slowed) clock
  const k = (dt / STEP_MS) * (running ? G.tScale : 1);
  for (const p of G.particles) stepParticle(p, k);
  G.particles = G.particles.filter((p) => p.age < p.life);
  for (const p of G.popups) p.age += k; G.popups = G.popups.filter((p) => p.age < p.life);
  for (const b of G.bubbles) b.age += k; G.bubbles = G.bubbles.filter((b) => b.age < b.life);
  G.trauma = Math.max(0, G.trauma - dt / 850);
  G.toastDim = (G.toastDim || 0) + ((G.toastOn ? 1 : 0) - (G.toastDim || 0)) * (1 - Math.exp(-dt / 120));
  render();
  requestAnimationFrame(frame);
}
const FLOOR_Y = 600;
function stepParticle(p, k) {
  p.age += k;
  if (p.rest) return;                                  // debris lying on the floor just fades
  if (p.type === 'confetti') {
    // paper: heavy air drag, low terminal speed, side-to-side flutter
    p.vx *= Math.pow(0.94, k); p.vy *= Math.pow(0.94, k);
    p.vy += 0.09 * k; p.vx += Math.sin(p.age * 0.16 + p.ph) * 0.12 * k;
    p.flip += 0.22 * k;
  } else if (p.type === 'dust') {
    p.vx *= Math.pow(0.93, k); p.vy *= Math.pow(0.93, k); p.vy += p.g * k;
  } else {
    p.vx *= Math.pow(0.99, k); p.vy += p.g * k; p.flip += 0.25 * k;
  }
  p.x += p.vx * k; p.y += p.vy * k; p.rot += p.vr * k;
  if (p.type !== 'dust' && p.type !== 'spark' && p.y > FLOOR_Y - 2 && p.x > (cam.wide ? -40 : 28) && p.x < (cam.wide ? sceneW() + 40 : 972) && p.vy > 0) {
    p.y = FLOOR_Y - 2; p.vy *= -0.28; p.vx *= 0.55; p.vr *= 0.5;
    if (p.vy > -0.7) { p.rest = true; p.vy = 0; p.vx = 0; if (p.type === 'confetti') p.flip = 0.35; p.age = Math.max(p.age, p.life * 0.45); }
  }
}

/* ======================================================================
   UI
   ====================================================================== */
function setHint(html) { const h = $('hint'); if (html) { h.innerHTML = html; h.classList.remove('off'); } else h.classList.add('off'); }
let lastScoreShown = -1;
function updateLive(dt = 16.7) {
  const s = G.sim; if (!s) return;
  const target = s.score();
  G.shown += (target - G.shown) * (1 - Math.exp(-dt / 110)); if (Math.abs(target - G.shown) < 1) G.shown = target;
  const v = Math.round(G.shown);
  if (v !== lastScoreShown) { $('liveScore').textContent = fmt(v); lastScoreShown = v; }
  $('liveChain').textContent = s.chain >= 2 ? `Chain ${s.chain} · ×${chainMult(s.chain).toFixed(1)}` : '';
  $('timebar').firstElementChild.style.transform = `scaleX(${Math.max(0, 1 - s.stepN / s.maxSteps)})`;
}
function bumpScore() { const el = $('liveScore'); el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
let toastTimer = 0;
// Secret banners queue up rather than replacing each other, and wait a beat if a
// big world popup (TIMBER!, a £10,000 hit) has just appeared so the two never pile up.
const toastQ = [];
function showToast(name, bonus) { toastQ.push({ name, bonus }); if (!G.toastOn && !toastTimer) nextToast(); }
function nextToast() {
  const t = $('toast'); const n = toastQ.shift();
  if (!n) { toastTimer = 0; return; }
  const fresh = G.popups.some((p) => p.big && p.age < 24);
  toastTimer = setTimeout(() => {
    t.querySelector('.t2').textContent = n.name; t.querySelector('.t3').textContent = '+' + fmt(n.bonus) + ' bonus';
    t.classList.add('on'); G.toastOn = true;
    toastTimer = setTimeout(() => { t.classList.remove('on'); G.toastOn = false; toastTimer = setTimeout(nextToast, 220); }, toastQ.length ? 1500 : 2000);
  }, fresh ? 600 : 0);
}
function clearToasts() { toastQ.length = 0; clearTimeout(toastTimer); toastTimer = 0; G.toastOn = false; $('toast').classList.remove('on'); }
function show(id, on) { $(id).classList.toggle('on', on); }

/* ======================================================================
   DAYS, STORAGE, SCHEDULE
   A day is a UK calendar day (Europe/London). Each day keeps its own record:
   the scouting go, the five proper goes, hints used and practice best.
   ====================================================================== */
const V = 'onenudge:v2:';
const QS = new URLSearchParams(location.search);
const TOTAL = 5;
for (const k in SCENES) SCENES[k].id = k;
if (QS.has('fresh')) Store.clear(V);

let clockShift = 0;                                   // test hook only
const DATE_Q = /^\d{4}-\d{2}-\d{2}$/.test(QS.get('date') || '') ? QS.get('date') : null;
function ukDate(ms) {
  try {
    const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(ms));
    const g = (t) => p.find((x) => x.type === t).value;
    return `${g('year')}-${g('month')}-${g('day')}`;
  } catch (e) { return new Date(ms).toISOString().slice(0, 10); }
}
const dayMs = (s) => Date.parse(s + 'T12:00:00Z');
const addDays = (s, n) => new Date(dayMs(s) + n * 864e5).toISOString().slice(0, 10);
function todayStr() { return DATE_Q ? addDays(DATE_Q, Math.round(clockShift / 864e5)) : ukDate(Date.now() + clockShift); }
function dayIndex(s) { return Math.round((dayMs(s) - dayMs(SCHEDULE.start)) / 864e5); }
function sceneOn(s) { const i = Math.max(0, dayIndex(s)); return i < SCHEDULE.order.length ? SCENES[SCHEDULE.order[i]] : null; }
function weekday(s) { return new Date(dayMs(s)).toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' }); }
function pastScenes(s) { const i = dayIndex(s); return SCHEDULE.order.slice(0, Math.max(0, Math.min(i, SCHEDULE.order.length))).map((k) => SCENES[k]); }

function blankDay(date, sc) { return { v: 2, date, scene: sc ? sc.id : null, scout: null, goes: [], pending: null, answerSeen: false, practiceBest: 0, route: 0, hints: {} }; }
function loadDay(date) {
  const sc = sceneOn(date);
  let d = Store.get(V + 'day:' + date, null);
  if (!d || d.v !== 2 || d.scene !== (sc ? sc.id : null)) d = blankDay(date, sc);
  return d;
}
function saveDay(d) { Store.set(V + 'day:' + d.date, d); }

const massCache = {};
function objInfo(sc, id) {
  if (!massCache[sc.id]) { const s = new Sim(sc); massCache[sc.id] = {}; for (const o of s.objs) massCache[sc.id][o.id] = { mass: o.body.mass, type: o.type, label: o.label, value: o.value, t: o.t }; }
  return massCache[sc.id][id] || { mass: 1, type: '', label: id, value: 0, t: {} };
}
function weightOf(mass) { return mass < 1.5 ? 'light' : mass < 6 ? 'medium' : 'heavy'; }
function pctOf(sc, score) { return Math.round(100 * score / sc.bestFound); }
function dirWords(a) {
  const names = ['right', 'down and right', 'down', 'down and left', 'left', 'up and left', 'up', 'up and right'];
  return names[Math.round(((a % 360) + 360) % 360 / 45) % 8];
}

function makeRec(sc, p, r) {
  return { id: p.id, a: p.a, p: p.p, score: r.score, chain: r.chain, secrets: r.secrets, note: r.note, title: styleTitle(r, p, sc).title };
}
function bestOf(d) { return d.goes.reduce((b, g) => (g.score > (b ? b.score : -1) ? g : b), null); }
function bumpStreak(d) {
  const s = Store.get(V + 'streak', { last: null, n: 0 });
  if (s.last !== d.date) { s.n = s.last === addDays(d.date, -1) ? s.n + 1 : 1; s.last = d.date; Store.set(V + 'streak', s); }
  return s.n;
}
function streakNow() { const s = Store.get(V + 'streak', { last: null, n: 0 }); const t = todayStr(); return s.last === t || s.last === addDays(t, -1) ? s.n : 0; }

/* A go that was still playing when the page closed is finished headless on the
   next visit. The same nudge gives the same result, so nothing is lost. */
function settlePending(d) {
  if (!d.pending) return null;
  const p = d.pending, sc = SCENES[d.scene]; d.pending = null;
  const rec = makeRec(sc, p, simulateNudge(sc, p.id, p.a, p.p));
  if (p.kind === 'scout' && !d.scout) d.scout = rec;
  else if (p.kind === 'go' && d.goes.length < TOTAL) d.goes.push(rec);
  saveDay(d);
  if (d.goes.length >= TOTAL) bumpStreak(d);
  return { kind: p.kind, rec };
}

/* ======================================================================
   STYLE TITLES — a joke about how you played. Uses only the nudge and result.
   ====================================================================== */
const OBJ_TITLES = {
  uncle: ['Rude Awakening', 'You poked a sleeping uncle. He will remember this.'],
  dog: ['Let Sleeping Dogs Lie', 'You did not.'],
  waiter: ['Tip Withheld', 'He was only trying to serve drinks.'],
  tray: ['Service Charge', 'Added to the bill. Not optional.'],
  flute: ['Glass Act', 'Fiddly little glass, fiddly little result.'],
  coupe: ['Tower Tickler', 'The champagne tower barely noticed.'],
  candle: ['Mood Killer', 'Nothing says romance like a knocked candle.'],
  balloon: ['Full of Hot Air', 'You pushed a balloon. It went where balloons go.'],
  speaker: ['Sound Check', 'One two, one two. Nothing.'],
  chandelier: ['Light Touch', 'Swing, swing, sigh.'],
  swan: ['Ice Breaker', 'Cold, calculated, mostly harmless.'],
  plinth: ['Pillar of Society', 'Steady as a rock. Literally.'],
  gift: ['Regifter', 'It is the thought that counts.'],
  table: ['Table Manners', 'Elbows off, then shove.'],
  chair: ['Musical Chairs', 'The music stopped. So did everything else.'],
  bottle: ['Vintage Vandal', 'Good year. Bad idea.'],
  cake: ['Cake Botherer', 'Everyone pushes the cake. The cake is fine.'],
  tin: ['Bean Counter', 'Everyone goes for the pyramid. Nobody learns.'],
  nan: ['Queue Jumper', 'She has been through worse. She will tell you about it.'],
  shopper: ['Tartan Menace', 'Wheeled it six inches. Exhausting.'],
  trolley: ['Trolley Dash', 'Some push. Not much dash.'],
  stand: ['Sample Size', 'Small. Like the damage.'],
  sample: ['Cheese Course', 'You fiddled with the cheese. Nobody noticed.'],
  wetsign: ['Health & Safety Breach', 'It said wet floor. It meant it.'],
  ladder: ['Ladder Kicker', 'Dev held on. This time.'],
  stacker: ['Workplace Hazard', 'He has filled in a form about you.'],
  shelf: ['Shelf Life', 'Shorter than expected. Not short enough.'],
  jar: ['In a Pickle', 'One jar. One sad little jar.'],
  sign: ['Sign of the Times', 'It swung. It stopped.'],
  counter: ["Fishmonger's Nightmare", 'Mostly just a nightmare for you.'],
  fish: ['Something Fishy', 'The salmon remains unbothered.'],
  freezer: ['Cold Caller', 'Nobody answered.'],
  guard: ['Security Breach', 'Keith did not get up. Keith rarely does.'],
  ext: ['Pin Pusher', 'You nudged it. Gently. It wanted a knock.'],
  pan: ['Pots and Pans', 'Clang. Lovely tone. No damage.'],
  range: ['Hot Under the Collar', 'You shoved an oven. It is an oven.'],
  pot: ['Too Many Cooks', 'Chef Barry would like a word.'],
  chef: ['Kitchen Nightmare', 'He was mid-stir. He has not forgotten.'],
  plates: ['Smashing Time', 'One stack of plates. Hardly Greek.'],
  hostess: ['Trolley Dolly', 'It rolled. The trifle wobbled. That was it.'],
  trifle: ['Trifling Matter', 'Custard on the lino. Hardly a disaster.'],
  fountain: ['Chocolate Teapot', 'About as useful as one.'],
  disco: ['Disco Biscuit', 'It spun. It sparkled. It stayed up.'],
  plug: ['Live Wire', 'Do not touch the plugs. Noted for next time.'],
  decks: ['Scratch DJ', 'The DJ was in the loo. Lucky.'],
  car: ['Push Start', 'You pushed a car. By hand. Respect.'],
  keg: ['Roll Out the Barrel', 'Everyone pushes the barrel. Everyone.'],
};
function styleTitle(r, n, sc) {
  const info = objInfo(sc, n.id), p = n.p, type = info.type;
  const has = (id) => r.secrets.includes(id), gold = sc.medals.gold;
  const T = (title, line) => ({ title, line });
  const obj = OBJ_TITLES[type] ? T(...OBJ_TITLES[type]) : null;
  if (r.score >= gold && p <= 0.45) return T('Silent Assassin', 'A whisper of a nudge. Total devastation.');
  if (r.secrets.length === sc.secrets.length) return T('Agent of Chaos', 'Every secret in one go. Someone will have to write this up.');
  const big = sc.secrets.slice().sort((a, b) => b.bonus - a.bonus).find((s) => has(s.id));
  if (big && big === sc.secrets.reduce((a, b) => (b.bonus > a.bonus ? b : a))) return T(...big.title);
  if ((type === 'cake' || type === 'tin') && r.score < 1000) return obj;
  if (r.score === 0) {
    if (p >= 0.8) return T('Sledgehammer, Meet Walnut', 'Full power. Not a scratch. Impressive, in a way.');
    if (p <= 0.25) return T('The Wallflower', 'So gentle nobody noticed you were here.');
    return obj || T('Health & Safety Officer', 'Nothing broken. The insurers love you.');
  }
  if (r.score >= gold) return T('Chaos Architect', 'Big shove, bigger bill.');
  if (r.chain >= 8) return T('Domino Whisperer', `${r.chain} things in a row. Beautiful, horrible.`);
  if (big) return T(...big.title);
  if (r.score >= 1000 && r.chain <= 2) return T('Bull in a China Shop', 'Direct. Expensive. Zero finesse.');
  if (r.score < 500) {
    if (p >= 0.9) return T('Big Swing, Small Ding', 'All that effort for a dented napkin.');
    if (p <= 0.2) return T('Gentle Menace', 'Barely touched it. Still owes money.');
    if (r.chain >= 4) return T('Chain Gang', 'One thing led to another. And another.');
    if (obj && (r.damage + n.a) % 2) return obj;
    return T('Health & Safety Hazard', 'Small damage, big paperwork.');
  }
  if (info.mass > 8) return T('Furniture Remover', 'Why nudge a glass when you can shove a table?');
  if (r.chain >= 4) return T('Chain Gang', 'One thing led to another. And another.');
  return T('Gatecrasher', 'Not invited. Made an impression anyway.');
}

/* ======================================================================
   UI
   ====================================================================== */
const D0 = { day: null };       // today's record lives in G.day
function updateHud() {
  const el = $('tries'); el.innerHTML = ''; const pill = $('modePill');
  const sc = SCENE, d = G.day;
  pill.classList.toggle('practice', G.kind === 'practice' || G.kind === 'answer');
  if (G.kind === 'practice') { pill.textContent = `#${sc.number} Practice`; return; }
  if (G.kind === 'answer') { pill.textContent = `#${sc.number} Yesterday's answer`; return; }
  pill.textContent = `#${sc.number}` + (G.kind === 'scout' ? ' · Scouting go' : G.kind === 'go' ? ` · Go ${Math.min(TOTAL, d.goes.length + (G.state === 'aim' ? 1 : 0))} of ${TOTAL}` : '');
  if (!d || d.scene !== sc.id) return;
  const s = document.createElement('i'); s.className = 'scout' + (d.scout ? ' used' : ''); s.title = 'Scouting go'; el.appendChild(s);
  for (let i = 0; i < TOTAL; i++) { const p = document.createElement('i'); if (i < d.goes.length) p.className = 'used'; el.appendChild(p); }
}

/* Markers: where you already nudged today, which way, and what it did. */
function buildMarks() {
  const d = G.day, out = [];
  if (G.kind !== 'answer' && d && d.scene === SCENE.id) {
    if (d.scout) out.push({ ...d.scout, tag: 'S' });
    d.goes.forEach((g, i) => out.push({ ...g, tag: String(i + 1) }));
  }
  if (G.kind === 'practice') (G.pmarks[SCENE.id] || []).slice(-4).forEach((g) => out.push({ ...g, tag: 'P' }));
  G.marks = out.slice(-8);
}

function newScene() {
  G.sim = new Sim(SCENE); G.evIdx = 0; G.sel = null; G.aim = null; G.drag = null;
  G.particles = []; G.popups = []; G.bubbles = []; G.ripples = []; cam.focus = null; G.squash = {}; G.react = {}; G.trauma = 0; G.toastDim = 0; clearToasts(); G.aimShow = null; G.shown = 0; G.tScale = 1; G.slowmo = 0; G.acc = 0; G.endTimer = 0;
  lastScoreShown = -1; $('liveScore').textContent = fmt(0); $('liveChain').textContent = '';
}
function setScene(sc) {
  if (SCENE === sc && bg) return;
  SCENE = sc; glowGrad = null; cam.v = null; G.roomsFor = null; cam.focus = null;
  resize(); updateBook();
  $('c').setAttribute('aria-label', sc.name);
  valueList();
}
function hideOverlays() {
  document.body.classList.add('playing'); for (const id of ['titleScreen', 'goScreen', 'finalScreen', 'practiceScreen', 'helpScreen', 'bookScreen', 'scenesScreen']) show(id, false); }

function startGo(kind) {
  const d = G.day;
  if (kind === 'scout' && (d.scout || d.goes.length)) kind = 'go';
  if (kind === 'go' && d.goes.length >= TOTAL) { showFinal(); return; }
  G.kind = kind;
  if (kind !== 'practice') setScene(SCENES[d.scene]);
  newScene(); G.state = 'aim'; $('rotate').classList.remove('show'); $('answerBar').classList.remove('on');
  hideOverlays(); $('live').classList.remove('on');
  buildMarks(); updateHud();
  const wide = cam.wide ? '<small>Drag to look around · tap close up to hunt for weak points</small>' : null;
  setHint(kind === 'scout' ? '<b>Scouting go</b> · tap anything to pick it' + (wide || '<small>Plays out in full. Does not count.</small>')
    : kind === 'practice' ? practiceHint() : `<b>Go ${d.goes.length + 1} of ${TOTAL}</b> · tap anything to pick it` + (wide || '<small>Tapping only looks. It never uses a go.</small>'));
}

function fire() {
  const o = G.sel, a = G.aim; if (!o || !a) return;
  const n = { id: o.id, a: a.angle, p: a.power };
  if (G.kind === 'scout' || G.kind === 'go') {
    const d = G.day;
    if (G.kind === 'go' && d.goes.length >= TOTAL) return;
    d.pending = { kind: G.kind, ...n }; saveDay(d);     // survives the page closing mid-go
    G.runDay = d;
  }
  G.last = { ...n, kind: G.kind, scene: SCENE.id };
  if (cam.wide) { const b = G.sim.byId[n.id].body; cam.userT = -1e9; cam.focus = { x: b.position.x, y: b.position.y }; if (overview()) camLook(b.position.x, null, 1); }
  G.sim.nudge(n.id, n.a, n.p);
  G.state = 'run'; G.sel = null; G.aim = null; G.marks = [];
  setHint(''); $('live').classList.add('on');
  while (G.evIdx < G.sim.events.length) handleEvent(G.sim.events[G.evIdx++]);
}

function replay() {
  if (!G.last) return;
  setScene(SCENES[G.last.scene]);
  newScene(); G.kind = 'replay'; G.marks = [];
  if (cam.wide) { cam.userT = -1e9; camLook(G.sim.byId[G.last.id].body.position.x, null, Math.max(1, cam.t.z), true); }
  hideOverlays();
  G.sim.nudge(G.last.id, G.last.a, G.last.p);
  G.state = 'run'; $('live').classList.add('on'); setHint('');
  while (G.evIdx < G.sim.events.length) handleEvent(G.sim.events[G.evIdx++]);
}

function finishRun() {
  if (G.state !== 'run') return;
  G.state = 'result'; $('live').classList.remove('on'); $('answerBar').classList.remove('on');
  const r = G.sim.summary(), sc = SCENE, n = G.last;
  G.lastResult = r;
  if (G.kind === 'answer') { showAnswerDone(r); return; }
  let rec = makeRec(sc, n, r);
  if (G.kind === 'scout' || G.kind === 'go') {
    const d = G.runDay;
    if (d.pending) {
      d.pending = null;
      if (G.kind === 'scout') d.scout = rec; else d.goes.push(rec);
      saveDay(d);
      if (d.goes.length >= TOTAL) G.streak = bumpStreak(d);
    }
  } else if (G.kind === 'practice') {
    const key = V + 'pbest:' + sc.id + ':' + G.day.date;
    Store.set(key, Math.max(Store.get(key, 0), r.score));
    (G.pmarks[sc.id] = G.pmarks[sc.id] || []).push(rec);
  }
  showGoCard(r, rec);
}

/* ---------------- after each go ---------------- */
function showGoCard(r, rec) {
  const sc = SCENE, d = G.day, kind = G.kind, pct = pctOf(sc, r.score);
  const st = styleTitle(r, G.last, sc);
  const label = kind === 'scout' ? 'Scouting go · does not count' : kind === 'go' ? `Go ${d.goes.length} of ${TOTAL}` : kind === 'replay' ? 'Replay' : 'Practice';
  $('gLabel').textContent = label;
  $('gTotal').textContent = fmt(r.score);
  $('gPct').innerHTML = r.score > sc.bestFound ? `<b>${pct}%</b> · better than the best we found` : `${pct}% of the best found so far`;
  $('gNote').textContent = r.note;
  $('gTitle').textContent = st.title; $('gTitleLine').textContent = st.line;
  const tb = $('gTitleBox'); tb.classList.remove('in'); void tb.offsetWidth; tb.classList.add('in');
  $('gSecrets').innerHTML = r.secrets.map((id) => `<span>${sc.secrets.find((s) => s.id === id).name}</span>`).join('');
  let next = '', act = '';
  if (kind === 'scout') { next = `Start go 1 of ${TOTAL}`; act = 'go'; }
  else if (kind === 'go') { if (d.goes.length >= TOTAL) { next = "Today's result"; act = 'final'; } else { next = `Go ${d.goes.length + 1} of ${TOTAL}`; act = 'go'; } }
  else if (kind === 'practice') { next = 'Practise again'; act = 'practice'; }
  else { next = G.day.goes.length >= TOTAL ? "Today's result" : 'Back'; act = G.day.goes.length >= TOTAL ? 'final' : 'title'; }
  $('gNext').textContent = next; $('gNext').dataset.act = act;
  $('gHints').style.display = kind === 'practice' ? '' : 'none';
  show('goScreen', true);
  if (r.score > sc.bestFound && (kind === 'go' || kind === 'practice')) celebrate();
  Sfx.play(r.score >= sc.medals.silver ? 'fanfare' : r.score ? 'tick' : 'sad', 3);
  if (G.dayChanged) checkDay(true);
}

function celebrate() {
  for (let i = 0; i < 4; i++) burst('confetti', 200 + i * 200, 120, 30, { colors: ['#ffd23f', '#ff5d8f', '#33c3c9', '#fff'], max: 7, life: 90 });
  Sfx.play('kaching');
}

/* ---------------- today's result ---------------- */
function showFinal() {
  const d = G.day, sc = SCENES[d.scene], best = bestOf(d);
  if (!best) { showTitle(); return; }
  G.state = 'final'; hideOverlays(); setHint(''); $('live').classList.remove('on');
  const medal = medalFor(sc, best.score), pct = pctOf(sc, best.score);
  const m = $('fMedal'); m.className = 'medal ' + (medal || 'none'); void m.offsetWidth; m.classList.add('pop');
  $('fMedalDisc').textContent = medal ? { gold: '1', silver: '2', bronze: '3' }[medal] : '–';
  $('fMedalName').textContent = medal ? medal + ' medal' : `${fmt(sc.medals.bronze)} for bronze`;
  $('fTotal').textContent = fmt(best.score);
  $('fPct').innerHTML = best.score > sc.bestFound ? `<b>${pct}%.</b> You beat the best we found. Properly impressive.` : `You found <b>${pct}%</b> of the best found so far`;
  const shown = d.goes.length;
  $('fGoes').innerHTML = Array.from({ length: TOTAL }, (_, i) => {
    const g = d.goes[i];
    return `<div class="${g ? '' : 'empty'}${g && g === best ? ' best' : ''}"${g ? ` title="${fmt(g.score)}"` : ''}><small>Go ${i + 1}</small>${g ? fmtK(g.score) : '—'}</div>`;
  }).join('');
  const chain = Math.max(0, ...d.goes.map((g) => g.chain));
  const found = new Set(); d.goes.forEach((g) => g.secrets.forEach((s) => found.add(s)));
  $('fChain').textContent = chain;
  $('fSecretCount').textContent = `${found.size}/${sc.secrets.length}`;
  $('fStreak').textContent = streakNow();
  $('fSecrets').innerHTML = sc.secrets.map((s) => `<div class="${found.has(s.id) ? 'found' : ''}">${found.has(s.id) ? s.name : '???'}</div>`).join('')
    + (sc.weak ? `<div class="weakline">Weak points found: ${weakFound(sc).length} of ${sc.weak.length}</div>` : '');
  const st = styleTitle({ ...best, damage: 0 }, best, sc);
  $('fTitle').textContent = st.title; $('fTitleLine').textContent = st.line;
  $('fDone').textContent = shown >= TOTAL ? 'Score locked for today. Tomorrow: the best nudge we found, played back.' : `${TOTAL - shown} go${TOTAL - shown === 1 ? '' : 's'} left.`;
  $('fPractice').style.display = shown >= TOTAL ? '' : 'none';
  $('fShare').textContent = 'Share';
  show('finalScreen', true);
  if (best.score > sc.bestFound) celebrate();
}

function shareText() {
  const d = G.day, sc = SCENES[d.scene], best = bestOf(d);
  if (!best) return '';
  const medal = medalFor(sc, best.score);
  const em = medal ? ' ' + { gold: '🥇', silver: '🥈', bronze: '🥉' }[medal] : '';
  return `One Nudge #${sc.number}${em} ${pctOf(sc, best.score)}%\n` + d.goes.map((g) => fmt(g.score)).join(' → ');
}
async function share() {
  const t = shareText(); let ok = false;
  try { if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(t); ok = true; } } catch (e) { ok = false; }
  if (!ok) {
    try {
      const ta = document.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, 999); ok = document.execCommand('copy'); ta.remove();
    } catch (e) { ok = false; }
  }
  const btn = $('fShare');
  if (ok) { btn.textContent = 'Copied'; setTimeout(() => (btn.textContent = 'Share'), 1600); }
  else { $('fDone').textContent = t.replace(/\n/g, '  ·  '); btn.textContent = 'Copy the line above'; setTimeout(() => (btn.textContent = 'Share'), 2400); }
}

/* ---------------- practice: routes and hints ---------------- */
function practiceScene() { return G.practiceScene || SCENES[G.day.scene]; }
function hintState(sc) {
  const d = G.day;
  if (d.scene === sc.id) return d;
  const k = V + 'hints:' + sc.id; const h = Store.get(k, { route: 0, hints: {} });
  h.save = () => Store.set(k, { route: h.route, hints: h.hints });
  return h;
}
function practiceHint() {
  const sc = practiceScene(), h = hintState(sc), r = sc.routes[h.route || 0];
  const shown = (r.hints || []).slice(0, h.hints[h.route || 0] || 0);
  return `<b>Practice</b> · ${r.name}${shown.length ? '<small>' + shown.join(' · ') + '</small>' : '<small>Tap anything to pick it. Nothing here counts.</small>'}`;
}
function showPractice(sc) {
  G.practiceScene = sc || practiceScene(); sc = G.practiceScene;
  setScene(sc);
  const d = G.day, h = hintState(sc), today = d.scene === sc.id;
  const todayBest = today ? (bestOf(d) || { score: 0 }).score : null;
  const pbest = Store.get(V + 'pbest:' + sc.id + ':' + d.date, 0);
  $('pHead').textContent = `Practice · #${sc.number} ${sc.name}`;
  $('pStats').innerHTML = (today ? `<div class="stat"><b>${fmt(todayBest)}</b><span>Today</span></div>` : '') + `<div class="stat"><b>${fmt(pbest)}</b><span>Practice best</span></div>`;
  $('pRoutes').innerHTML = sc.routes.map((r, i) => {
    const n = h.hints[i] || 0, sel = (h.route || 0) === i;
    return `<div class="route${sel ? ' sel' : ''}" data-route="${i}">
      <div class="rh"><b>${r.name}</b><span>${r.blurb}</span></div>
      <ol>${r.hints.slice(0, n).map((t, j) => `<li><small>${['Where', 'What', 'Which way'][j]}</small>${t}</li>`).join('')}</ol>
      ${n < 3 ? `<button class="btn plain small" data-hint="${i}">Hint ${n + 1} of 3</button>` : '<div class="note">That is every hint for this one.</div>'}
    </div>`;
  }).join('');
  $('pAnswer').innerHTML = today ? 'No exact answer today. The best nudge we found is played back tomorrow.'
    : `Answer: <b>${objInfo(sc, sc.best.id).label}</b>, ${dirWords(sc.best.angle)} (${sc.best.angle}°), ${Math.round(sc.best.power * 100)}% power.`;
  hideOverlays(); show('practiceScreen', true); G.state = 'title';
}

/* ---------------- all scenes ---------------- */
const GRID_ICON = '<svg class="gi" viewBox="0 0 24 24" aria-hidden="true"><g fill="#fff4e0" stroke="#2b1838" stroke-width="2.6" stroke-linejoin="round"><rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/></g></svg>';
function scenesLink(d, withToday) {
  const n = pastScenes(d.date).length; if (!n) return '';
  return `<button class="scenes-link" data-act="scenes">${GRID_ICON}<span>All scenes</span><b>${n + (withToday ? 1 : 0)}</b></button>`;
}
function showScenes() {
  const d = G.day, n = Math.min(dayIndex(d.date) + 1, SCHEDULE.order.length);
  const rows = [];
  for (let i = n - 1; i >= 0; i--) {
    const sc = SCENES[SCHEDULE.order[i]], date = addDays(SCHEDULE.start, i), today = date === d.date;
    const rec = today ? d : loadDay(date), best = bestOf(rec), medal = best ? medalFor(sc, best.score) : null;
    const played = best ? `${medal ? { gold: '🥇 ', silver: '🥈 ', bronze: '🥉 ' }[medal] : ''}You scored ${fmt(best.score)}` : today ? (rec.goes.length || rec.scout ? 'In progress' : 'Not played yet') : 'Not played on the day';
    const weak = sc.weak ? ` · ${weakFound(sc).length}/${sc.weak.length} weak points` : '';
    const btns = today
      ? `<button class="btn pink small" data-act="title">Play today's</button>${d.goes.length >= TOTAL ? '<button class="btn teal small" data-act="practice-scene" data-scene="' + sc.id + '">Practise</button>' : ''}`
      : `<button class="btn teal small" data-act="practice-scene" data-scene="${sc.id}">Practise</button>${sc.best ? `<button class="btn plain small" data-act="answer" data-scene="${sc.id}">Watch answer</button>` : ''}`;
    rows.push(`<div class="scene-row${today ? ' today' : ''}"><div class="sr-top"><span class="sr-num">#${sc.number}</span><div class="sr-name"><b>${sc.name}</b><span>${today ? 'Today' : weekday(date)} · ${sc.difficulty}</span></div></div>
      <div class="sr-stat">${played}${weak}</div><div class="row">${btns}</div></div>`);
  }
  $('sceneList').innerHTML = rows.join('');
  hideOverlays(); document.body.classList.remove('playing'); show('scenesScreen', true); G.state = 'title';
  updateHud();
}

/* ---------------- yesterday's answer ---------------- */
function answerScene() {
  const d = G.day, i = dayIndex(d.date);
  if (i < 1) return null;                                   // day one: nothing to show
  const prev = sceneOn(addDays(d.date, -1));
  return prev && prev.best ? prev : null;
}
function watchAnswer(sc) {
  sc = sc || answerScene(); if (!sc) return;
  G.answerScene = sc;
  setScene(sc); newScene(); G.kind = 'answer'; G.marks = [];
  hideOverlays(); updateHud();
  const b = sc.best, o = G.sim.byId[b.id];
  if (cam.wide) { cam.userT = -1e9; camLook(o.body.position.x, null, 1, true); }
  $('answerText').innerHTML = `<b>#${sc.number}'s best:</b> ${o.label} · ${dirWords(b.angle)} (${b.angle}°) · ${Math.round(b.power * 100)}% power`;
  $('answerBar').classList.add('on');
  G.state = 'aim'; G.sel = o; G.aim = { angle: b.angle, power: b.power }; G.aimShow = { a: b.angle, p: 0 }; G.answerLock = true;
  setHint('');
  clearTimeout(G.answerTimer);
  G.answerTimer = setTimeout(() => {
    if (G.kind !== 'answer' || G.state !== 'aim') return;
    G.answerLock = false; G.last = { id: b.id, a: b.angle, p: b.power, kind: 'answer', scene: sc.id };
    G.sim.nudge(b.id, b.angle, b.power); G.state = 'run'; G.sel = null; G.aim = null; $('live').classList.add('on');
    while (G.evIdx < G.sim.events.length) handleEvent(G.sim.events[G.evIdx++]);
  }, 1800);
}
function skipAnswer() {
  clearTimeout(G.answerTimer); G.answerLock = false;
  if (G.day.scene && answerScene() === G.answerScene) { G.day.answerSeen = true; saveDay(G.day); }
  $('answerBar').classList.remove('on'); $('live').classList.remove('on');
  if (G.answerFromMenu) showScenes(); else showTitle();
}
function showAnswerDone(r) {
  const sc = G.answerScene;
  if (G.day.scene && answerScene() === sc) { G.day.answerSeen = true; saveDay(G.day); }
  $('gLabel').textContent = `#${sc.number} ${sc.name} · the answer`;
  $('gTotal').textContent = fmt(r.score);
  $('gPct').innerHTML = `Chain of ${r.chain}. The best we found by testing.`;
  $('gNote').textContent = `${objInfo(sc, sc.best.id).label}, ${dirWords(sc.best.angle)} (${sc.best.angle}°), ${Math.round(sc.best.power * 100)}% power.`;
  $('gTitle').textContent = 'Now you know'; $('gTitleLine').textContent = 'It is never the thing you think.';
  $('gSecrets').innerHTML = r.secrets.map((id) => `<span>${sc.secrets.find((s) => s.id === id).name}</span>`).join('');
  const menu = G.answerFromMenu;
  $('gNext').textContent = menu ? 'Back to all scenes' : G.day.scene ? "On to today's scene" : 'Back'; $('gNext').dataset.act = menu ? 'scenes' : 'title';
  $('gHints').style.display = 'none';
  show('goScreen', true);
}

/* ---------------- title ---------------- */
function showTitle() {
  const d = G.day, sc = d.scene ? SCENES[d.scene] : null;
  G.state = 'title'; G.kind = null; G.marks = []; G.sel = null; G.aim = null;
  if (cam.wide) camOverview(true);
  hideOverlays(); setHint(''); $('live').classList.remove('on'); $('answerBar').classList.remove('on');
  let html = '';
  if (!sc) {
    const past = pastScenes(d.date), last = past[past.length - 1];
    if (last) { setScene(last); newScene(); }
    html += `<div class="scene-tag">${weekday(d.date)}</div>${scenesLink(d, false)}
      <p class="lead">No new scene today. The next one isn't finished, and we'd rather say so than pass off an old one as new.</p>
      <p class="sub">Every past scene is open for practice, answers included.</p>
      ${past.map((p) => `<button class="btn plain" data-act="practice-scene" data-scene="${p.id}">Practise #${p.number} ${p.name}</button>`).join('')}`;
    if (last && last.best && dayIndex(d.date) === SCHEDULE.order.length) html += `<button class="btn teal" data-act="answer" data-scene="${last.id}">Watch #${last.number}'s answer</button>`;
  } else {
    setScene(sc); newScene();
    const best = bestOf(d), ans = answerScene();
    html += `<div class="scene-tag">#${sc.number} · ${sc.name}</div>
      <div class="dayline">${weekday(d.date)} · ${sc.difficulty}</div>${scenesLink(d, true)}`;
    if (ans && !d.answerSeen) html += `<div class="answer-card"><b>Yesterday's answer</b><span>The best nudge we found for #${ans.number} ${ans.name}.</span>
      <div class="row"><button class="btn teal small" data-act="answer">Watch it</button><button class="btn plain small" data-act="skip-answer">Skip</button></div></div>`;
    if (!d.scout && !d.goes.length) {
      html += `<button class="btn pink" data-act="scout">Scouting go</button>
        <p class="sub">Plays out in full and shows the damage, but never counts. Then you get ${TOTAL} proper goes; the best one counts.</p>
        <button class="btn plain small" data-act="go">Skip scouting</button>`;
    } else if (d.goes.length < TOTAL) {
      html += `<button class="btn pink" data-act="go">Go ${d.goes.length + 1} of ${TOTAL}</button>
        <p class="sub">${best ? `Best so far ${fmt(best.score)} · ${pctOf(sc, best.score)}% of the best found` : d.scout ? `Scouting go: ${fmt(d.scout.score)}. That one didn't count.` : ''}</p>`;
    } else {
      html += `<button class="btn pink" data-act="final">Today's result · ${fmt(best.score)}</button>
        <button class="btn teal" data-act="practice">Practice, with hints</button>`;
    }
    if (d.goes.length < TOTAL) html += `<p class="locked">Practice opens after your ${TOTAL} goes.</p>`;
    else if (ans && d.answerSeen) html += `<button class="btn plain small" data-act="answer">Watch yesterday's answer again</button>`;
  }
  $('titleBody').innerHTML = html;
  document.body.classList.remove('playing');
  show('titleScreen', true);
  $('rotate').classList.toggle('show', cam.portrait);
  updateHud();
}

/* ---------------- day change at UK midnight ---------------- */
function checkDay(force) {
  const t = todayStr();
  if (G.day && G.day.date === t) return;
  if (G.state === 'run' || (G.state === 'aim' && G.kind !== 'practice' && G.sel)) { G.dayChanged = true; return; }
  if (!force && G.state === 'result') { G.dayChanged = true; return; }
  G.dayChanged = false;
  enterDay(true);
}
function enterDay(rolled) {
  G.day = loadDay(todayStr());
  const settled = settlePending(G.day);
  showTitle();
  if (settled) notice(`Your last ${settled.kind === 'scout' ? 'scouting go' : 'go'} finished while you were away: ${fmt(settled.rec.score)}.`);
  else if (rolled) notice('Midnight in the UK. New day, new scene.');
}
let noticeTimer = 0;
function notice(text) { const n = $('notice'); n.textContent = text; n.classList.add('on'); clearTimeout(noticeTimer); noticeTimer = setTimeout(() => n.classList.remove('on'), 4200); }

/* ---------------- buttons (one delegate for everything) ---------------- */
function act(name, el) {
  Sfx.init();
  switch (name) {
    case 'scout': startGo('scout'); break;
    case 'go': startGo('go'); break;
    case 'final': showFinal(); break;
    case 'title': showTitle(); break;
    case 'practice': if (G.day.goes.length >= TOTAL || !G.day.scene) showPractice(G.kind === 'practice' || G.state === 'result' ? practiceScene() : (G.day.scene ? SCENES[G.day.scene] : practiceScene())); break;
    case 'practice-scene': showPractice(SCENES[el.dataset.scene]); break;
    case 'practise': if (G.day.goes.length >= TOTAL || !G.day.scene || practiceScene().id !== G.day.scene) startGo('practice'); break;
    case 'answer': G.answerFromMenu = !!(el && el.closest('#scenesScreen')); watchAnswer(el && el.dataset.scene ? SCENES[el.dataset.scene] : null); break;
    case 'skip-answer': G.answerFromMenu = false; G.answerScene = answerScene(); skipAnswer(); break;
    case 'replay': replay(); break;
    case 'share': share(); break;
    case 'hints': showPractice(practiceScene()); break;
    case 'scenes': showScenes(); break;
  }
}
document.addEventListener('click', (e) => {
  const h = e.target.closest('[data-hint]');
  if (h) { const sc = practiceScene(), st = hintState(sc), i = +h.dataset.hint; st.hints[i] = Math.min(3, (st.hints[i] || 0) + 1); st.route = i; st.save ? st.save() : saveDay(st); showPractice(sc); return; }
  const r = e.target.closest('[data-route]');
  if (r && !e.target.closest('button')) { const sc = practiceScene(), st = hintState(sc); st.route = +r.dataset.route; st.save ? st.save() : saveDay(st); showPractice(sc); return; }
  const b = e.target.closest('[data-act]'); if (b) act(b.dataset.act, b);
});

/* ---------------- help + values ---------------- */
function valueList() {
  const rows = []; const seen = new Set();
  if (SCENE.marquee) rows.push(['The marquee', SCENE.marquee.value]);
  for (const def of SCENE.objects) { const t = TYPES[def.type]; const label = def.label || t.label; const v = def.value ?? t.value; if (!v || seen.has(label)) continue; seen.add(label); rows.push([t.charge ? `${label} (${t.charge.toLowerCase()})` : label, v]); }
  rows.sort((a, b) => b[1] - a[1]);
  $('valueList').innerHTML = rows.map(([l, v]) => `<span>${l}</span><span>${fmt(v)}</span>`).join('');
  $('helpScene').textContent = `What things cost in #${SCENE.number} ${SCENE.name}`;
}

/* ---------------- weak points: hidden in plain sight, found by tapping close up ---------------- */
function weakFound(sc) { sc = sc || SCENE; return Store.get(V + 'weak:' + sc.id, []); }
function weakPos(w) {
  const o = G.sim && G.sim.byId[w.obj]; if (!o || o.dead) return null;
  const r = rot(w.at, o.body.angle); return { x: o.body.position.x + r.x, y: o.body.position.y + r.y };
}
function nearestWeak(wp, withFound) {
  if (!SCENE.weak || !G.sim) return null;
  const found = weakFound(); let best = null;
  for (const w of SCENE.weak) {
    if (!withFound && found.includes(w.id)) continue;
    const p = weakPos(w); if (!p) continue;
    const d = Math.hypot(p.x - wp.x, p.y - wp.y);
    if (!best || d < best.d) best = { w, p, d };
  }
  return best;
}
function zoneName(sc, x) { const z = (sc.zones || []).find((q) => x < q.x1) || (sc.zones || [])[sc.zones.length - 1]; return z ? z.name : ''; }
function findWeak(wp) {
  const n = nearestWeak(wp, false);
  if (!n || n.d > Math.max(16, 26 / cam.s)) return false;
  const found = weakFound(); found.push(n.w.id); Store.set(V + 'weak:' + SCENE.id, found);
  Sfx.play('find');
  burst('spark', n.p.x, n.p.y, 16, { colors: ['#ffd23f', '#fff'], max: 4, life: 36, g: 0 });
  popup(n.p.x, n.p.y - 24, 'WEAK POINT!', { color: '#ffd23f', life: 90, sub: n.w.name });
  setHint(`<b>Found: ${n.w.name}</b> · ${found.length} of ${SCENE.weak.length}<small>${n.w.text}</small>`);
  updateBook();
  return true;
}
function updateBook() {
  const b = $('bookBtn'), sc = SCENE;
  b.style.display = sc.weak ? '' : 'none';
  if (sc.weak) $('bookCount').textContent = `${weakFound(sc).length}/${sc.weak.length}`;
}
function showBook() {
  const sc = SCENE, found = weakFound(sc); if (!sc.weak) return;
  const objs = {}; for (const d of sc.objects) objs[d.id] = d;
  $('bookHead').textContent = `Weak points · #${sc.number} ${sc.name}`;
  $('bookList').innerHTML = sc.weak.map((w) => found.includes(w.id)
    ? `<li class="found"><b>${w.name}</b><span>${w.text}</span></li>`
    : `<li><b>???</b><span>Somewhere in the ${zoneName(sc, objs[w.obj].x).toLowerCase()}.</span></li>`).join('');
  $('bookNote').textContent = found.length === sc.weak.length ? 'All found. Now make something hit them.' : 'Tap the exact spot, close up. Looking never uses a go.';
  show('bookScreen', true);
}

/* ---------------- rooms bar (wide scenes): where you are, tap to go ---------------- */
function updateRooms() {
  const el = $('rooms'), sc = SCENE;
  if (!cam.wide || !sc.zones) { el.classList.remove('on'); el.innerHTML = ''; G.roomsFor = null; return; }
  if (G.roomsFor !== sc.id) {
    G.roomsFor = sc.id;
    el.innerHTML = '<button class="all" data-room="all" aria-label="Whole venue"><svg viewBox="0 0 24 24" fill="none" stroke="#2b1838" stroke-width="2.6" stroke-linecap="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button><div class="strip">'
      + sc.zones.map((z) => `<button data-room="${z.id}" style="flex:${z.x1 - z.x0}">${z.name}</button>`).join('') + '<i id="roomView"></i></div>';
  }
  el.classList.toggle('on', G.state === 'aim' && document.body.classList.contains('playing') && !document.querySelector('.overlay.on'));
}
function updateRoomView() {
  const v = $('roomView'); if (!v || !cam.v) return;
  const W = sceneW(), hw = cam.cw / cam.s / 2;
  const a = clamp((cam.v.cx - hw) / W, 0, 1), b = clamp((cam.v.cx + hw) / W, 0, 1);
  v.style.left = (a * 100).toFixed(2) + '%'; v.style.width = ((b - a) * 100).toFixed(2) + '%';
}
$('rooms').addEventListener('click', (e) => {
  const b = e.target.closest('[data-room]'); if (!b) return;
  Sfx.init(); cam.userT = performance.now();
  if (b.dataset.room === 'all') { camOverview(); return; }
  const z = SCENE.zones.find((q) => q.id === b.dataset.room);
  camLook((z.x0 + z.x1) / 2, null, Math.max(1, cam.t.z));
});

/* ---------------- input ---------------- */
function pick(wp, tol) {
  const s = G.sim; let best = null, bestScore = Infinity;
  for (const o of s.objs) {
    if (!o.select || o.dead) continue;
    const b = o.body;
    const inside = Matter.Query.point([b], wp).length > 0;
    const dx = Math.max(b.bounds.min.x - wp.x, 0, wp.x - b.bounds.max.x), dy = Math.max(b.bounds.min.y - wp.y, 0, wp.y - b.bounds.max.y);
    const dist = inside ? 0 : Math.hypot(dx, dy);
    if (dist > tol) continue;
    const area = (b.bounds.max.x - b.bounds.min.x) * (b.bounds.max.y - b.bounds.min.y);
    const score = dist * 1000 + area;          // inside wins, then smaller things win
    if (score < bestScore) { bestScore = score; best = o; }
  }
  return best;
}
function maxDrag() { return clamp(Math.min(cam.cw, cam.ch) * 0.34, 90, 190); }
function aimHint() {
  const o = G.sel; if (!o) return;
  const info = objInfo(SCENE, o.id), what = `${fmt(info.value)} · ${weightOf(info.mass)}`;
  const tail = G.kind === 'practice' ? 'Practice' : 'Looking is free. Only letting go uses a go.';
  if (!G.aim) { setHint(`<b>${o.label}</b> · ${what}<small>${cam.wide ? 'drag from it to aim' : 'drag anywhere to aim'} · further = harder · ${tail}</small>`); return; }
  if (G.aim.power <= 0) setHint(`<b>${o.label}</b> · let go here to cancel`);
  else setHint(`<b>${o.label}</b> · power ${Math.round(G.aim.power * 100)}% · ${G.aim.angle}°<small>let go to nudge · drag back to cancel</small>`);
}

function downAim(e) {
  if (G.state !== 'aim' || G.kind === 'answer' || (G.drag && G.drag.id !== e.pointerId)) return;
  const wp = toWorld(e.clientX, e.clientY);
  const tol = 22 / cam.s;
  const o = pick(wp, tol);
  let cand = null;
  if (o && !G.sel) { G.sel = o; Sfx.play('select'); }
  else if (o && o !== G.sel) cand = o;          // switch only if this turns out to be a tap
  if (!G.sel) { setHint('<b>Tap</b> an object to pick it'); return; }
  G.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, cand };
  G.aim = null; aimHint();
  try { cv.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  e.preventDefault();
}
function moveAim(e) {
  if (!G.drag || e.pointerId !== G.drag.id || G.state !== 'aim') return;
  const dx = e.clientX - G.drag.x, dy = e.clientY - G.drag.y, len = Math.hypot(dx, dy);
  if (len < 14) { if (G.aim) { G.aim = { angle: G.aim.angle, power: 0 }; aimHint(); } return; }
  const angle = ((Math.round(Math.atan2(dy, dx) * 180 / Math.PI) % 360) + 360) % 360;
  const power = clamp(Math.round(((len - 14) / (maxDrag() - 14)) * 100) / 100, 0.01, 1);
  const prev = G.aim ? Math.round(G.aim.power * 10) : -1;
  G.aim = { angle, power };
  if (Math.round(power * 10) !== prev) Sfx.play('aim', power);
  aimHint();
}
function endDrag(e) {
  if (!G.drag || e.pointerId !== G.drag.id) return;
  const moved = Math.hypot(e.clientX - G.drag.x, e.clientY - G.drag.y) >= 14;
  const cand = G.drag.cand;
  G.drag = null;
  if (G.state !== 'aim') return;
  if (G.aim && G.aim.power > 0) fire();
  else {
    if (!moved && cand) { G.sel = cand; Sfx.play('select'); }
    G.aim = null; aimHint();
  }
}
/* ---- wide scenes: drag empty space to look around, pinch or wheel to zoom,
   tap close up to search for weak points. Small scenes keep the old controls. ---- */
const ptrs = new Map();
function canAim() { return G.state === 'aim' && G.kind !== 'answer'; }
function startPinch() {
  const [a, b] = [...ptrs.values()];
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  G.pinch = { d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, z0: cam.t.z, wp: toWorld(mid.x, mid.y) };
  G.pan = null; if (G.drag) { G.drag = null; G.aim = null; aimHint(); }
}
function screenCY() { return cam.availTop + cam.availH / 2; }
function pinchMove() {
  const [a, b] = [...ptrs.values()];
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, pz = G.pinch;
  const z = clamp(pz.z0 * Math.hypot(a.x - b.x, a.y - b.y) / pz.d0, zLimits().zMin, zLimits().zMax), sz = cam.sW * z;
  camSet(pz.wp.x - (mid.x - cam.cw / 2) / sz, pz.wp.y - (mid.y - screenCY()) / sz, z, true);
  cam.userT = performance.now();
}
cv.addEventListener('pointerdown', (e) => {
  Sfx.init();
  if (!cam.wide) { downAim(e); return; }
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  try { cv.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  e.preventDefault();
  if (ptrs.size === 2) { startPinch(); return; }
  if (ptrs.size > 2 || G.pinch) return;
  const wp = toWorld(e.clientX, e.clientY);
  if (canAim() && !overview()) {
    if (findWeak(wp, e)) return;
    // aiming starts on (or right by) the picked thing; anywhere else, a drag looks around
    const hit = pick(wp, 22 / cam.s);
    const onSel = G.sel && !G.sel.dead && Math.hypot(wp.x - G.sel.body.position.x, wp.y - G.sel.body.position.y) < Math.max(G.sel.w, G.sel.h) / 2 + 60 / cam.s;
    if (hit || onSel) { downAim(e); if (G.drag) G.drag.hit = true; return; }
  }
  G.pan = { id: e.pointerId, x: e.clientX, y: e.clientY, cx: cam.t.cx, cy: cam.t.cy, moved: false };
});
cv.addEventListener('pointermove', (e) => {
  if (!cam.wide) { moveAim(e); return; }
  if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (G.pinch && ptrs.size >= 2) { pinchMove(); return; }
  const p = G.pan;
  if (p && p.id === e.pointerId) {
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    if (!p.moved && Math.hypot(dx, dy) < 8) return;
    p.moved = true; cam.userT = performance.now();
    camSet(p.cx - dx / cam.s, p.cy - dy / cam.s, cam.t.z, true);
    return;
  }
  moveAim(e);
});
function upWide(e) {
  ptrs.delete(e.pointerId);
  if (G.pinch) { if (ptrs.size < 2) { G.pinch = null; G.gestureEnd = true; } if (!ptrs.size) G.gestureEnd = false; return; }
  if (G.gestureEnd) { if (!ptrs.size) G.gestureEnd = false; G.pan = null; return; }
  const p = G.pan;
  if (p && p.id === e.pointerId) { G.pan = null; if (!p.moved) tapEmpty(toWorld(e.clientX, e.clientY)); return; }
  const d = G.drag;
  if (d && d.id === e.pointerId && !d.hit && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 14) { G.drag = null; G.aim = null; tapEmpty(toWorld(e.clientX, e.clientY)); return; }
  endDrag(e);
}
cv.addEventListener('pointerup', (e) => { if (cam.wide) upWide(e); else endDrag(e); });
cv.addEventListener('pointercancel', (e) => {
  ptrs.delete(e.pointerId); if (ptrs.size < 2) G.pinch = null; if (G.pan && G.pan.id === e.pointerId) G.pan = null;
  if (G.drag && e.pointerId === G.drag.id) { G.drag = null; G.aim = null; aimHint(); }
});
cv.addEventListener('wheel', (e) => {
  if (!cam.wide) return;
  e.preventDefault();
  const wp = toWorld(e.clientX, e.clientY), z = clamp(cam.t.z * Math.exp(-e.deltaY * 0.0016), zLimits().zMin, zLimits().zMax), sz = cam.sW * z;
  camSet(wp.x - (e.clientX - cam.cw / 2) / sz, wp.y - (e.clientY - screenCY()) / sz, z);
  cam.userT = performance.now();
}, { passive: false });
/* A tap on nothing: zoom in from the overview, drop the pick, or say if you're warm. */
function tapEmpty(wp) {
  if (overview()) { camLook(wp.x, null, 1); return; }
  if (!canAim()) return;
  G.ripples.push({ x: wp.x, y: wp.y, t0: G.T });
  if (G.sel) { G.sel = null; G.aim = null; }
  const w = nearestWeak(wp, false);
  if (w && w.d < 120) setHint(`<b>Hmm.</b> Something here isn't right<small>Look closer. Tap the exact spot.</small>`);
  else setHint(SCENE.weak ? `<b>Nothing here</b><small>Tap anything to pick it, or keep looking for weak points</small>` : '<b>Tap</b> an object to pick it');
}


/* ---------------- buttons ---------------- */
function muteIcon() {
  $('muteBtn').innerHTML = Sfx.muted
    ? '<svg viewBox="0 0 24 24" fill="none" stroke="#2b1838" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h4l5-4v14l-5-4H4z" fill="#ffd23f"/><path d="M17 9l5 6M22 9l-5 6"/></svg>'
    : '<svg viewBox="0 0 24 24" fill="none" stroke="#2b1838" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h4l5-4v14l-5-4H4z" fill="#ffd23f"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19.5 5.5a9 9 0 0 1 0 13"/></svg>';
  $('muteBtn').setAttribute('aria-label', Sfx.muted ? 'Unmute' : 'Mute');
}
$('muteBtn').onclick = () => { Sfx.init(); Sfx.setMuted(!Sfx.muted); muteIcon(); };
$('helpBtn').onclick = () => show('helpScreen', true);
$('helpClose').onclick = () => show('helpScreen', false);
$('bookBtn').onclick = () => { Sfx.init(); showBook(); };
$('bookClose').onclick = () => show('bookScreen', false);
$('bookScreen').addEventListener('click', (e) => { if (e.target.id === 'bookScreen') show('bookScreen', false); });
$('helpScreen').addEventListener('click', (e) => { if (e.target.id === 'helpScreen') show('helpScreen', false); });
$('answerSkip').onclick = () => skipAnswer();
$('backBtn').onclick = () => { if (G.state === 'run') return; clearTimeout(G.answerTimer); if (G.kind === 'practice') showPractice(practiceScene()); else if (G.kind === 'answer' && G.answerFromMenu) { $('answerBar').classList.remove('on'); showScenes(); } else showTitle(); };

window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 150));
document.addEventListener('visibilitychange', () => {
  if (document.hidden && Sfx.ctx) Sfx.ctx.suspend(); else if (Sfx.ctx && !Sfx.muted) Sfx.ctx.resume();
  if (!document.hidden) checkDay();
});
setInterval(() => checkDay(), 15000);

resize(); muteIcon();
enterDay(false);
requestAnimationFrame(frame);

// test hooks (used by the automated checks; harmless in play)
window.OneNudge = {
  SCENES, SCHEDULE, TYPES, TUNE, Sim, simulateNudge, medalFor, chainMult, styleTitle, game: G, pick, toWorld, toScreen, cam, Store,
  todayStr, sceneOn, shareText, checkDay, camLook, camOverview, setClockShift(ms) { clockShift = ms; }, objInfo, act,
  nudge(id, a, p) { if (G.state !== 'aim' || G.kind === 'answer') return false; G.sel = G.sim.byId[id]; G.aim = { angle: a, power: p }; fire(); return true; },
};
})();
