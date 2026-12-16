/* Table tops, props and balls for each sport. Everything is painted in code.
   Table coordinates: origin at table centre, ellipse radii rx, ry (already foreshortened). */
(function (root) {
  const INK = '#2a2118';
  const TAU = Math.PI * 2;

  function rnd(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function ell(c, x, y, rx, ry) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, TAU); }
  function stripes(c, rx, ry, a, b, n, vertical) {
    c.fillStyle = a; c.fillRect(-rx, -ry, rx * 2, ry * 2);
    c.fillStyle = b;
    for (let i = 0; i < n; i += 2) {
      if (vertical) c.fillRect(-rx + (i / n) * rx * 2, -ry, (rx * 2) / n, ry * 2);
      else c.fillRect(-rx, -ry + (i / n) * ry * 2, rx * 2, (ry * 2) / n);
    }
  }
  function planks(c, rx, ry, base, line, n, seed) {
    const r = rnd(seed || 7);
    c.fillStyle = base; c.fillRect(-rx, -ry, rx * 2, ry * 2);
    const h = (ry * 2) / n;
    for (let i = 0; i < n; i++) {
      c.fillStyle = `rgba(0,0,0,${0.03 + r() * 0.07})`; c.fillRect(-rx, -ry + i * h, rx * 2, h);
      c.strokeStyle = line; c.lineWidth = 1; c.beginPath(); c.moveTo(-rx, -ry + i * h); c.lineTo(rx, -ry + i * h); c.stroke();
      const off = r() * rx * 2 - rx; c.beginPath(); c.moveTo(off, -ry + i * h); c.lineTo(off, -ry + (i + 1) * h); c.stroke();
      // grain
      c.strokeStyle = 'rgba(0,0,0,.08)';
      for (let g = 0; g < 3; g++) { const y = -ry + i * h + r() * h; c.beginPath(); c.moveTo(-rx, y); c.bezierCurveTo(-rx / 2, y + r() * 2 - 1, rx / 2, y + r() * 2 - 1, rx, y); c.stroke(); }
    }
  }
  function chalk(c, w) { c.strokeStyle = 'rgba(240,235,215,.82)'; c.lineWidth = w || 1.6; }
  function lineXY(c, x1, y1, x2, y2) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
  function grass(c, rx, ry, a, b) { stripes(c, rx, ry, a, b, 12, true); }

  /* ---------------- table tops ---------------- */
  const TOPS = {
    football(c, rx, ry) { grass(c, rx, ry, '#4e7a38', '#47712f'); chalk(c); lineXY(c, 0, -ry, 0, ry); ell(c, 0, 0, rx * 0.2, ry * 0.2); c.stroke();
      c.strokeRect(-rx * 0.98, -ry * 0.35, rx * 0.2, ry * 0.7); c.strokeRect(rx * 0.78, -ry * 0.35, rx * 0.2, ry * 0.7); },
    rugby(c, rx, ry) { grass(c, rx, ry, '#557c3b', '#4d7434'); chalk(c); for (const f of [-0.8, -0.45, 0, 0.45, 0.8]) lineXY(c, rx * f, -ry, rx * f, ry);
      c.setLineDash([4, 5]); for (const f of [-0.62, 0.62]) lineXY(c, rx * f, -ry, rx * f, ry); c.setLineDash([]); },
    nfl(c, rx, ry) { grass(c, rx, ry, '#4b7535', '#446d30'); chalk(c, 1.2); for (let i = -9; i <= 9; i++) lineXY(c, rx * i / 10, -ry, rx * i / 10, ry);
      c.fillStyle = '#7c241e'; c.fillRect(-rx, -ry, rx * 0.12, ry * 2); c.fillRect(rx * 0.88, -ry, rx * 0.12, ry * 2); },
    cricket(c, rx, ry) { grass(c, rx, ry, '#62883f', '#5b8139'); c.fillStyle = '#c9b07a'; c.fillRect(-rx * 0.45, -ry * 0.11, rx * 0.9, ry * 0.22);
      chalk(c, 1.4); for (const f of [-0.38, 0.38]) lineXY(c, rx * f, -ry * 0.16, rx * f, ry * 0.16); ell(c, 0, 0, rx * 0.72, ry * 0.75); c.setLineDash([3, 4]); c.stroke(); c.setLineDash([]); },
    golf(c, rx, ry) { c.fillStyle = '#4d7a35'; c.fillRect(-rx, -ry, rx * 2, ry * 2); ell(c, rx * 0.05, 0, rx * 0.7, ry * 0.7); c.fillStyle = '#67983f'; c.fill();
      for (let i = 0; i < 9; i++) { ell(c, rx * 0.05, 0, rx * (0.7 - i * 0.07), ry * (0.7 - i * 0.07)); c.strokeStyle = 'rgba(255,255,255,.04)'; c.stroke(); }
      ell(c, -rx * 0.55, ry * 0.45, rx * 0.16, ry * 0.12); c.fillStyle = '#d9c38a'; c.fill(); },
    darts(c, rx, ry) { planks(c, rx, ry, '#6e4a2e', 'rgba(30,18,10,.5)', 9, 3);
      // worn pub carpet runner
      c.fillStyle = '#7a2e2a'; c.fillRect(-rx * 0.5, -ry, rx * 1, ry * 2);
      c.fillStyle = 'rgba(214,169,58,.35)'; for (let x = -0.46; x < 0.5; x += 0.12) for (let y = -0.95; y < 1; y += 0.2) { c.beginPath(); c.arc(rx * x, ry * y, 2.2, 0, TAU); c.fill(); }
      c.fillStyle = '#c9a13b'; c.fillRect(-rx * 0.5, ry * 0.18, rx, ry * 0.07); c.fillStyle = INK; c.fillRect(-rx * 0.5, ry * 0.25, rx, 1.5); },
    snooker(c, rx, ry) { c.fillStyle = '#2f6b3c'; c.fillRect(-rx, -ry, rx * 2, ry * 2);
      c.strokeStyle = 'rgba(0,0,0,.06)'; for (let i = -rx; i < rx; i += 3) lineXY(c, i, -ry, i + 6, ry);
      chalk(c, 1.2); lineXY(c, -rx * 0.58, -ry, -rx * 0.58, ry); c.beginPath(); c.ellipse(-rx * 0.58, 0, rx * 0.16, ry * 0.3, 0, Math.PI / 2, Math.PI * 1.5); c.stroke(); },
    tennis(c, rx, ry) { c.fillStyle = '#b8613a'; c.fillRect(-rx, -ry, rx * 2, ry * 2);
      const r = rnd(11); for (let i = 0; i < 160; i++) { c.fillStyle = `rgba(${r() > .5 ? '255,230,200' : '90,40,20'},.08)`; c.fillRect(r() * rx * 2 - rx, r() * ry * 2 - ry, 3, 1); }
      chalk(c, 1.8); c.strokeRect(-rx * 0.78, -ry * 0.62, rx * 1.56, ry * 1.24); lineXY(c, -rx * 0.78, -ry * 0.46, rx * 0.78, -ry * 0.46); lineXY(c, -rx * 0.78, ry * 0.46, rx * 0.78, ry * 0.46);
      lineXY(c, -rx * 0.42, -ry * 0.46, -rx * 0.42, ry * 0.46); lineXY(c, rx * 0.42, -ry * 0.46, rx * 0.42, ry * 0.46); lineXY(c, -rx * 0.42, 0, rx * 0.42, 0); },
    boxing(c, rx, ry) { c.fillStyle = '#d8cdb0'; c.fillRect(-rx, -ry, rx * 2, ry * 2); const r = rnd(5);
      for (let i = 0; i < 26; i++) { ell(c, r() * rx * 1.6 - rx * .8, r() * ry * 1.6 - ry * .8, 4 + r() * 8, 2 + r() * 4); c.fillStyle = 'rgba(120,90,60,.08)'; c.fill(); }
      c.fillStyle = 'rgba(168,52,43,.85)'; c.fillRect(-rx * 0.12, -ry * 0.12, rx * 0.24, ry * 0.24); },
    ufc(c, rx, ry) { c.fillStyle = '#cfc5a6'; c.fillRect(-rx, -ry, rx * 2, ry * 2); c.strokeStyle = '#2a2118'; c.lineWidth = 2;
      c.beginPath(); for (let i = 0; i <= 8; i++) { const a = i / 8 * TAU + Math.PI / 8; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rx * 0.86, Math.sin(a) * ry * 0.86); } c.stroke();
      c.fillStyle = 'rgba(168,52,43,.18)'; ell(c, 0, 0, rx * 0.3, ry * 0.3); c.fill(); },
    wrestling(c, rx, ry) { c.fillStyle = '#ddd2b6'; c.fillRect(-rx, -ry, rx * 2, ry * 2); c.fillStyle = '#2f4a3c'; c.fillRect(-rx, -ry, rx * 2, ry * 0.16); c.fillRect(-rx, ry * 0.84, rx * 2, ry * 0.16);
      c.strokeStyle = 'rgba(0,0,0,.08)'; for (let i = -6; i < 7; i++) lineXY(c, rx * i / 6, -ry, rx * i / 6, ry); },
    nba(c, rx, ry) { planks(c, rx, ry, '#c58d52', 'rgba(110,60,20,.35)', 14, 9); c.strokeStyle = '#7c241e'; c.lineWidth = 1.8;
      lineXY(c, 0, -ry, 0, ry); ell(c, 0, 0, rx * 0.14, ry * 0.2); c.stroke(); c.fillStyle = 'rgba(124,36,30,.75)'; c.fillRect(-rx, -ry * 0.22, rx * 0.3, ry * 0.44); c.fillRect(rx * 0.7, -ry * 0.22, rx * 0.3, ry * 0.44);
      c.beginPath(); c.ellipse(-rx * 0.7, 0, rx * 0.12, ry * 0.22, 0, -Math.PI / 2, Math.PI / 2); c.stroke(); c.beginPath(); c.ellipse(rx * 0.7, 0, rx * 0.12, ry * 0.22, 0, Math.PI / 2, Math.PI * 1.5); c.stroke(); },
    f1(c, rx, ry) { c.fillStyle = '#57803a'; c.fillRect(-rx, -ry, rx * 2, ry * 2);
      ell(c, 0, 0, rx * 0.93, ry * 0.9); c.fillStyle = '#54514b'; c.fill(); ell(c, 0, 0, rx * 0.62, ry * 0.55); c.fillStyle = '#57803a'; c.fill();
      // kerbs
      for (let i = 0; i < 40; i++) { const a0 = i / 40 * TAU, a1 = (i + 1) / 40 * TAU; c.strokeStyle = i % 2 ? '#e8dcc0' : '#a8342b'; c.lineWidth = 3;
        c.beginPath(); c.ellipse(0, 0, rx * 0.62, ry * 0.55, 0, a0, a1); c.stroke(); }
      c.fillStyle = '#e8dcc0'; for (let i = 0; i < 6; i++) c.fillRect(rx * 0.64 + (i % 2) * 4, -2 + Math.floor(i / 2) * 3 - 3, 4, 3); },
    cycling(c, rx, ry) { c.fillStyle = '#3e5b3a'; c.fillRect(-rx, -ry, rx * 2, ry * 2);
      ell(c, 0, 0, rx * 0.95, ry * 0.92); c.fillStyle = '#b5844f'; c.fill();
      c.strokeStyle = 'rgba(90,50,20,.35)'; c.lineWidth = 1; for (let i = 0; i < 9; i++) { ell(c, 0, 0, rx * (0.95 - i * 0.03), ry * (0.92 - i * 0.03)); c.stroke(); }
      ell(c, 0, 0, rx * 0.66, ry * 0.6); c.fillStyle = '#3e5b3a'; c.fill();
      c.lineWidth = 2; c.strokeStyle = '#a8342b'; ell(c, 0, 0, rx * 0.72, ry * 0.66); c.stroke(); c.strokeStyle = '#2f4a3c'; ell(c, 0, 0, rx * 0.8, ry * 0.74); c.stroke(); },
    athletics(c, rx, ry) { c.fillStyle = '#4f7a37'; c.fillRect(-rx, -ry, rx * 2, ry * 2); ell(c, 0, 0, rx * 0.96, ry * 0.93); c.fillStyle = '#a8452f'; c.fill();
      chalk(c, 1); for (let i = 0; i < 6; i++) { ell(c, 0, 0, rx * (0.96 - i * 0.055), ry * (0.93 - i * 0.055)); c.stroke(); }
      ell(c, 0, 0, rx * 0.63, ry * 0.6); c.fillStyle = '#4f7a37'; c.fill(); },
    winter(c, rx, ry) { c.fillStyle = '#dfe3dc'; c.fillRect(-rx, -ry, rx * 2, ry * 2); const r = rnd(4);
      c.strokeStyle = 'rgba(80,90,90,.18)'; c.lineWidth = 0.8; for (let i = 0; i < 60; i++) { const x = r() * rx * 2 - rx, y = r() * ry * 2 - ry; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 10, y + r() * 6 - 3, x + 18 + r() * 20, y + r() * 8 - 4); c.stroke(); }
      c.strokeStyle = 'rgba(168,52,43,.7)'; c.lineWidth = 2.5; lineXY(c, 0, -ry, 0, ry);
      for (const f of [-0.7, 0.7]) { const cols = ['#a8342b', '#efe3c6', '#2f4a3c', '#efe3c6']; cols.forEach((col, i) => { ell(c, rx * f, 0, rx * (0.2 - i * 0.045), ry * (0.2 - i * 0.045)); c.fillStyle = col; c.fill(); }); } },
    sumo(c, rx, ry) { c.fillStyle = '#7b5a3b'; c.fillRect(-rx, -ry, rx * 2, ry * 2); ell(c, 0, 0, rx * 0.95, ry * 0.92); c.fillStyle = '#c9a46a'; c.fill();
      const r = rnd(3); for (let i = 0; i < 120; i++) { c.fillStyle = `rgba(120,80,40,${r() * .15})`; c.fillRect(r() * rx * 1.8 - rx * .9, r() * ry * 1.8 - ry * .9, 2, 1); }
      c.lineWidth = 6; c.strokeStyle = '#b39b5a'; ell(c, 0, 0, rx * 0.72, ry * 0.7); c.stroke(); c.lineWidth = 1; c.strokeStyle = 'rgba(60,40,10,.5)';
      for (let i = 0; i < 60; i++) { const a = i / 60 * TAU; lineXY(c, Math.cos(a) * rx * 0.69, Math.sin(a) * ry * 0.67, Math.cos(a) * rx * 0.75, Math.sin(a) * ry * 0.73); }
      c.fillStyle = '#efe7d3'; c.fillRect(-rx * 0.09, -ry * 0.07, 2.5, ry * 0.14); c.fillRect(rx * 0.09 - 2.5, -ry * 0.07, 2.5, ry * 0.14); },
    esports(c, rx, ry) { c.fillStyle = '#1f2826'; c.fillRect(-rx, -ry, rx * 2, ry * 2); c.strokeStyle = 'rgba(214,169,58,.25)'; c.lineWidth = 1;
      for (let i = -12; i <= 12; i++) lineXY(c, rx * i / 12, -ry, rx * i / 12, ry); for (let i = -6; i <= 6; i++) lineXY(c, -rx, ry * i / 6, rx, ry * i / 6);
      c.fillStyle = 'rgba(214,169,58,.5)'; const pix = [[0, 0], [1, 0], [2, 1], [-1, 1], [0, 2], [1, 2]]; pix.forEach(([x, y]) => c.fillRect(rx * x / 12 - 2, ry * (y - 1) / 6, rx / 12, ry / 6)); },
    strongman(c, rx, ry) { c.fillStyle = '#3b3a35'; c.fillRect(-rx, -ry, rx * 2, ry * 2); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1;
      for (let i = -8; i <= 8; i++) lineXY(c, rx * i / 8, -ry, rx * i / 8, ry); for (let i = -4; i <= 4; i++) lineXY(c, -rx, ry * i / 4, rx, ry * i / 4);
      const r = rnd(8); for (let i = 0; i < 14; i++) { ell(c, r() * rx * 1.6 - rx * .8, r() * ry * 1.6 - ry * .8, 6 + r() * 10, 3 + r() * 4); c.fillStyle = 'rgba(240,235,220,.10)'; c.fill(); } },
    oddball(c, rx, ry) { c.fillStyle = '#6d8f43'; c.fillRect(-rx, -ry, rx * 2, ry * 2); const r = rnd(12);
      for (let i = 0; i < 9; i++) { c.fillStyle = `rgba(${r() > .5 ? '40,70,20' : '150,180,90'},.25)`; ell(c, r() * rx * 2 - rx, r() * ry * 2 - ry, 20 + r() * 40, 8 + r() * 14); c.fill(); }
      c.strokeStyle = 'rgba(70,50,20,.5)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-rx, -ry * 0.6); c.bezierCurveTo(-rx * .3, -ry * .2, rx * .1, ry * .3, rx, ry * .5); c.stroke();
      for (let i = 0; i < 40; i++) { c.fillStyle = ['#d6a93a', '#efe3c6', '#a8342b'][i % 3]; c.fillRect(r() * rx * 2 - rx, r() * ry * 2 - ry, 2, 2); } }
  };

  /* ---------------- props (rise out of trapdoors) ---------------- */
  // each: [u, v, draw(c, s)] with u, v in -1..1 table space; draw origin at prop foot.
  function post(c, h, col) { c.fillStyle = col; c.fillRect(-1.5, -h, 3, h); c.strokeStyle = INK; c.lineWidth = 1; c.strokeRect(-1.5, -h, 3, h); }
  function goal(c, w, h) { c.strokeStyle = '#efe3c6'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-w, 0); c.lineTo(-w, -h); c.lineTo(w, -h); c.lineTo(w, 0); c.stroke();
    c.strokeStyle = 'rgba(239,227,198,.35)'; c.lineWidth = 0.7; for (let x = -w; x <= w; x += 3) lineXY(c, x, -h, x + 2, -2); }
  function hposts(c, col) { c.strokeStyle = col; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-6, 0); c.lineTo(-6, -30); c.moveTo(6, 0); c.lineTo(6, -30); c.moveTo(-6, -12); c.lineTo(6, -12); c.stroke(); }
  const PROPS = {
    football: [[-0.9, 0, c => goal(c, 7, 11)], [0.9, 0, c => goal(c, 7, 11)]],
    rugby: [[-0.92, 0, c => hposts(c, '#efe3c6')], [0.92, 0, c => hposts(c, '#efe3c6')]],
    nfl: [[-0.94, 0, c => { c.strokeStyle = '#d6a93a'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -12); c.moveTo(-7, -26); c.lineTo(-7, -12); c.lineTo(7, -12); c.lineTo(7, -26); c.stroke(); }],
      [0.94, 0, c => { c.strokeStyle = '#d6a93a'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -12); c.moveTo(-7, -26); c.lineTo(-7, -12); c.lineTo(7, -12); c.lineTo(7, -26); c.stroke(); }]],
    cricket: [[-0.38, 0, stumps], [0.38, 0, stumps]],
    golf: [[0.25, -0.05, c => { post(c, 30, '#e8dcc0'); c.fillStyle = '#a8342b'; c.beginPath(); c.moveTo(1.5, -30); c.lineTo(14, -26); c.lineTo(1.5, -22); c.fill(); c.strokeStyle = INK; c.stroke(); }]],
    darts: [[0, -0.92, c => { // dartboard on a stand at the far end
      post(c, 22, '#5a3b22'); const R = 11; c.save(); c.translate(0, -30);
      c.fillStyle = INK; c.beginPath(); c.arc(0, 0, R + 2, 0, TAU); c.fill();
      for (let i = 0; i < 20; i++) { c.fillStyle = i % 2 ? '#1c1612' : '#e6d7b0'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, R, i / 20 * TAU, (i + 1) / 20 * TAU); c.fill(); }
      for (let i = 0; i < 20; i++) { c.strokeStyle = i % 2 ? '#a8342b' : '#2f6b3c'; c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, R - 1, i / 20 * TAU, (i + 1) / 20 * TAU); c.stroke(); c.beginPath(); c.arc(0, 0, R * 0.6, i / 20 * TAU, (i + 1) / 20 * TAU); c.stroke(); }
      c.fillStyle = '#2f6b3c'; c.beginPath(); c.arc(0, 0, 2.2, 0, TAU); c.fill(); c.fillStyle = '#a8342b'; c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.fill(); c.restore(); }]],
    snooker: [[-0.86, -0.72, pocket], [0, -0.98, pocket], [0.86, -0.72, pocket], [-0.86, 0.72, pocket], [0, 0.98, pocket], [0.86, 0.72, pocket],
      [0.45, 0, c => { const cols = ['#a8342b', '#a8342b', '#a8342b', '#a8342b', '#a8342b', '#a8342b']; let k = 0; for (let row = 0; row < 3; row++) for (let i = 0; i <= row; i++) { ball3(c, row * 4.5, (i - row / 2) * 5 - 2, 2.4, cols[k++ % 6]); } ball3(c, -8, -2, 2.4, '#1a1a1a'); }]],
    tennis: [[0, 0, c => { c.fillStyle = 'rgba(30,25,20,.55)'; for (let y = -26; y < 0; y += 2) c.fillRect(-1, y, 2, 1); c.strokeStyle = '#efe3c6'; c.lineWidth = 1.6; lineXY(c, -1, -26, 1, -26); post(c, 10, '#2f4a3c'); }]],
    boxing: [[-0.78, -0.62, cornerPost('#a8342b')], [0.78, -0.62, cornerPost('#efe3c6')], [-0.78, 0.62, cornerPost('#efe3c6')], [0.78, 0.62, cornerPost('#2f4a3c')]],
    wrestling: [[-0.8, -0.6, cornerPost('#d6a93a')], [0.8, -0.6, cornerPost('#d6a93a')], [-0.8, 0.6, cornerPost('#d6a93a')], [0.8, 0.6, cornerPost('#d6a93a')]],
    ufc: [[-0.86, 0, c => post(c, 18, '#2a2118')], [0.86, 0, c => post(c, 18, '#2a2118')], [0, -0.86, c => post(c, 18, '#2a2118')]],
    nba: [[-0.93, 0, hoop], [0.93, 0, c => { c.scale(-1, 1); hoop(c); }]],
    f1: [[0.78, -0.08, c => { post(c, 16, '#5a3b22'); c.fillStyle = INK; c.fillRect(-10, -22, 20, 7); for (let i = 0; i < 5; i++) { c.fillStyle = '#a8342b'; c.beginPath(); c.arc(-7.5 + i * 3.8, -18.5, 1.3, 0, TAU); c.fill(); } }]],
    cycling: [[0.82, 0, c => { post(c, 22, '#efe3c6'); c.fillStyle = '#efe3c6'; c.fillRect(-1.5, -24, 30, 3); post(c, 1, '#efe3c6'); }]],
    athletics: [[-0.3, 0.7, hurdle], [0.3, 0.72, hurdle]],
    winter: [[0, -0.5, c => { c.fillStyle = '#d6a93a'; c.fillRect(-10, -6, 20, 6); c.strokeStyle = INK; c.strokeRect(-10, -6, 20, 6); }]],
    sumo: [[0, -0.95, c => { post(c, 34, '#a8342b'); c.fillStyle = '#efe3c6'; c.fillRect(-9, -40, 18, 7); c.fillStyle = INK; c.font = '700 6px sans-serif'; }]],
    esports: [[0, -0.9, c => { c.fillStyle = '#c7b38a'; c.fillRect(-16, -26, 32, 24); c.strokeStyle = INK; c.lineWidth = 1.5; c.strokeRect(-16, -26, 32, 24); c.fillStyle = '#2b3a33'; c.fillRect(-12, -23, 24, 16);
      c.fillStyle = '#d6a93a'; c.fillRect(-9, -19, 4, 4); c.fillRect(-3, -19, 4, 4); c.fillRect(3, -15, 4, 4); c.fillStyle = '#7a6a4c'; c.fillRect(-4, -2, 8, 3); }]],
    strongman: [[-0.82, -0.2, stone(9)], [0.82, -0.1, stone(7)], [0.7, 0.5, stone(5)]],
    oddball: [[-0.78, -0.55, c => { c.fillStyle = '#c9a13b'; ell(c, 0, -6, 8, 6); c.fill(); c.strokeStyle = INK; c.lineWidth = 1; c.stroke(); c.fillStyle = '#e2c168'; ell(c, 0, -8, 8, 3); c.fill(); c.stroke(); }],
      [0.82, 0.3, c => { c.fillStyle = '#c9a76a'; c.fillRect(-9, -9, 18, 9); c.strokeStyle = INK; c.strokeRect(-9, -9, 18, 9); c.strokeStyle = 'rgba(80,50,20,.6)'; for (let i = -7; i < 9; i += 3) lineXY(c, i, -9, i, 0); }]]
  };
  function stumps(c) { for (const x of [-3, 0, 3]) post(c, 14, '#e8dcc0'); c.fillStyle = '#e8dcc0'; c.fillRect(-4, -15.5, 8, 1.5); }
  function pocket(c) { c.fillStyle = '#120c08'; ell(c, 0, 0, 6, 3.2); c.fill(); }
  function ball3(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.arc(x - r * .35, y - r * .4, r * .3, 0, TAU); c.fill(); }
  function cornerPost(col) { return c => { post(c, 20, col); c.strokeStyle = '#efe3c6'; c.lineWidth = 1; for (const y of [-8, -13, -18]) lineXY(c, -4, y, 4, y); }; }
  function hoop(c) { c.fillStyle = '#efe3c6'; c.fillRect(-2, -34, 2, 34); c.fillStyle = '#efe3c6'; c.fillRect(-2, -40, 6, 14); c.strokeStyle = INK; c.lineWidth = 1; c.strokeRect(-2, -40, 6, 14);
    c.strokeStyle = '#a8342b'; c.lineWidth = 1.5; ell(c, 8, -30, 5, 1.6); c.stroke(); c.strokeStyle = 'rgba(239,227,198,.7)'; c.lineWidth = .7; for (let i = 0; i < 4; i++) lineXY(c, 4 + i * 2.6, -30, 5 + i * 2, -24); }
  function hurdle(c) { c.strokeStyle = '#efe3c6'; c.lineWidth = 1.6; lineXY(c, -7, 0, -7, -10); lineXY(c, 7, 0, 7, -10); c.fillStyle = '#efe3c6'; c.fillRect(-8, -12, 16, 3); c.fillStyle = INK; c.fillRect(-4, -12, 3, 3); c.fillRect(2, -12, 3, 3); }
  function stone(r) { return c => { c.fillStyle = '#8c8a80'; c.beginPath(); c.arc(0, -r, r, 0, TAU); c.fill(); c.strokeStyle = INK; c.lineWidth = 1; c.stroke(); c.fillStyle = 'rgba(255,255,255,.15)'; c.beginPath(); c.arc(-r * .35, -r * 1.35, r * .3, 0, TAU); c.fill(); }; }

  /* ---------------- balls / passed objects ----------------
     motion: arc (h = peak height), bounce (one bounce), roll (on surface), slide, dart (fast and flat), drive (round the rim) */
  function outline(c) { c.strokeStyle = INK; c.lineWidth = 1.2; c.stroke(); }
  const BALLS = {
    football: { motion: 'arc', h: 26, size: 5.5, sound: 'knock', draw(c, r, rot) { c.rotate(rot); c.fillStyle = '#efe7d3'; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.fillStyle = INK;
      for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; c.beginPath(); c.arc(Math.cos(a) * r * .62, Math.sin(a) * r * .62, r * .26, 0, TAU); c.fill(); } c.beginPath(); c.arc(0, 0, r * .3, 0, TAU); c.fill(); c.beginPath(); c.arc(0, 0, r, 0, TAU); outline(c); } },
    rugby: { motion: 'arc', h: 18, size: 6, sound: 'knock', spin: 9, draw(c, r, rot) { c.rotate(rot); c.fillStyle = '#e8dcc0'; ell(c, 0, 0, r * 1.35, r * .85); c.fill(); outline(c); c.strokeStyle = '#a8342b'; c.lineWidth = 1.2; lineXY(c, -r * .4, 0, r * .4, 0); } },
    nfl: { motion: 'arc', h: 32, size: 6, sound: 'knock', spin: 1, draw(c, r, rot) { c.rotate(-0.4); c.fillStyle = '#7a4527'; ell(c, 0, 0, r * 1.35, r * .8); c.fill(); outline(c); c.strokeStyle = '#efe3c6'; c.lineWidth = 1; lineXY(c, -r * .4, 0, r * .4, 0);
      for (let i = -2; i <= 2; i++) lineXY(c, i * r * .2, -r * .2, i * r * .2, r * .2); } },
    darts: { motion: 'dart', h: 10, size: 6, sound: 'clack', draw(c, r, rot, vx, vy) { c.rotate(Math.atan2(vy, vx)); c.fillStyle = '#b8b2a2'; c.fillRect(-r * 1.6, -0.9, r * 2.1, 1.8); c.fillStyle = INK; c.fillRect(r * .4, -0.5, r * .9, 1);
      c.fillStyle = '#a8342b'; c.beginPath(); c.moveTo(-r * 1.6, 0); c.lineTo(-r * 2.4, -r * .8); c.lineTo(-r * 2.1, 0); c.lineTo(-r * 2.4, r * .8); c.closePath(); c.fill(); outline(c); } },
    snooker: { motion: 'roll', size: 4.5, sound: 'clack', draw(c, r) { c.fillStyle = '#a8342b'; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); outline(c); c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(-r * .35, -r * .4, r * .3, 0, TAU); c.fill(); } },
    cricket: { motion: 'bounce', h: 18, size: 4.5, sound: 'knock', draw(c, r, rot) { c.rotate(rot); c.fillStyle = '#9e2b22'; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); outline(c); c.strokeStyle = '#efe3c6'; c.lineWidth = 0.8; c.setLineDash([1, 1]); lineXY(c, -r, 0, r, 0); c.setLineDash([]); } },
    tennis: { motion: 'arc', h: 40, size: 4.5, sound: 'knock', draw(c, r, rot) { c.rotate(rot); c.fillStyle = '#cdd45a'; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); outline(c); c.strokeStyle = '#efe3c6'; c.lineWidth = 1; c.beginPath(); c.arc(-r, 0, r * .8, -1, 1); c.stroke(); c.beginPath(); c.arc(r, 0, r * .8, Math.PI - 1, Math.PI + 1); c.stroke(); } },
    golf: { motion: 'arc', h: 44, size: 3.5, sound: 'clack', draw(c, r) { c.fillStyle = '#f4efe0'; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); outline(c); c.fillStyle = 'rgba(0,0,0,.2)'; for (let i = 0; i < 4; i++) c.fillRect(-r * .5 + i * 1.3, -r * .2 + (i % 2), .8, .8); } },
    nba: { motion: 'bounce', h: 14, size: 6, sound: 'thud', draw(c, r, rot) { c.rotate(rot); c.fillStyle = '#c7642c'; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); outline(c); c.strokeStyle = INK; c.lineWidth = 0.8; lineXY(c, -r, 0, r, 0); lineXY(c, 0, -r, 0, r); c.beginPath(); c.arc(-r * 1.3, 0, r, -0.8, 0.8); c.stroke(); c.beginPath(); c.arc(r * 1.3, 0, r, Math.PI - 0.8, Math.PI + 0.8); c.stroke(); } },
    boxing: { motion: 'arc', h: 16, size: 6, sound: 'thud', spin: 3, draw(c, r, rot) { c.rotate(rot * .3); c.fillStyle = '#a8342b'; ell(c, 0, 0, r * 1.1, r); c.fill(); outline(c); ell(c, -r * .7, r * .1, r * .45, r * .5); c.fill(); outline(c); c.fillStyle = '#efe3c6'; c.fillRect(r * .5, -r * .6, r * .5, r * 1.2); } },
    ufc: { motion: 'arc', h: 16, size: 5.5, sound: 'thud', spin: 3, draw(c, r, rot) { c.rotate(rot * .3); c.fillStyle = '#2a2118'; ell(c, 0, 0, r * 1.1, r * .9); c.fill(); c.strokeStyle = '#d6a93a'; c.lineWidth = 1.2; c.stroke(); for (let i = -1; i <= 1; i++) { c.fillStyle = '#d6a93a'; c.fillRect(-r * .6 + i * 0, -r * .7 + (i + 1) * r * .5, r * 1.2, 0.8); } } },
    wrestling: { motion: 'arc', h: 26, size: 7, sound: 'clank', spin: 2.2, draw(c, r, rot) { c.rotate(rot); c.fillStyle = '#2a2118'; c.fillRect(-r * 1.6, -r * .35, r * 3.2, r * .7); c.fillStyle = '#d6a93a'; ell(c, 0, 0, r * .8, r * .62); c.fill(); outline(c); c.fillStyle = '#efe3c6'; ell(c, 0, 0, r * .35, r * .25); c.fill(); } },
    f1: { motion: 'drive', size: 6, sound: 'wind', draw(c, r, rot, vx, vy) { c.rotate(Math.atan2(vy, vx)); c.fillStyle = '#a8342b'; c.beginPath(); c.moveTo(r * 1.6, 0); c.lineTo(-r * 1.2, -r * .45); c.lineTo(-r * 1.2, r * .45); c.closePath(); c.fill(); outline(c);
      c.fillStyle = INK; c.fillRect(-r * 1.4, -r * .9, r * .5, r * 1.8); c.fillRect(r * 1.2, -r * .7, r * .3, r * 1.4); c.fillRect(-r * .8, -r * .75, r * .6, r * .3); c.fillRect(-r * .8, r * .45, r * .6, r * .3); c.fillRect(r * .5, -r * .7, r * .5, r * .3); c.fillRect(r * .5, r * .4, r * .5, r * .3);
      c.fillStyle = '#d6a93a'; c.beginPath(); c.arc(-r * .1, 0, r * .22, 0, TAU); c.fill(); } },
    cycling: { motion: 'arc', h: 22, size: 5, sound: 'knock', spin: 6, draw(c, r, rot) { c.rotate(rot); c.fillStyle = '#efe3c6'; c.fillRect(-r * .55, -r * 1.2, r * 1.1, r * 2.2); c.strokeStyle = INK; c.lineWidth = 1; c.strokeRect(-r * .55, -r * 1.2, r * 1.1, r * 2.2); c.fillStyle = '#2f4a3c'; c.fillRect(-r * .55, -r * .2, r * 1.1, r * .6); c.fillStyle = INK; c.fillRect(-r * .25, -r * 1.55, r * .5, r * .35); } },
    athletics: { motion: 'arc', h: 12, size: 5, sound: 'clack', spin: 4, draw(c, r, rot) { c.rotate(rot); c.fillStyle = '#d6a93a'; c.fillRect(-r * 1.6, -r * .3, r * 3.2, r * .6); c.strokeStyle = INK; c.lineWidth = 1; c.strokeRect(-r * 1.6, -r * .3, r * 3.2, r * .6); } },
    winter: { motion: 'slide', size: 6, sound: 'roll', draw(c, r) { c.fillStyle = '#6f6d66'; ell(c, 0, 0, r * 1.1, r * .7); c.fill(); outline(c); c.fillStyle = '#a8342b'; c.fillRect(-r * .7, -r * 1.05, r * 1.4, r * .45); c.fillRect(r * .3, -r * 1.25, r * .3, r * .5); } },
    sumo: { motion: 'salt', h: 30, size: 3, sound: 'clack', draw(c, r) { c.fillStyle = '#f5f1e6'; for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(Math.cos(i * 2.4) * r * (i % 3), Math.sin(i * 2.4) * r * (i % 3) * .6, 1.2, 0, TAU); c.fill(); } } },
    esports: { motion: 'slide', size: 6, sound: 'clack', draw(c, r, rot, vx) { c.fillStyle = '#c7b38a'; c.beginPath(); c.moveTo(-r * 1.4, -r * .4); c.lineTo(r * 1.4, -r * .4); c.lineTo(r * 1.1, r * .7); c.lineTo(r * .4, r * .4); c.lineTo(-r * .4, r * .4); c.lineTo(-r * 1.1, r * .7); c.closePath(); c.fill(); outline(c);
      c.fillStyle = '#a8342b'; c.beginPath(); c.arc(r * .7, -r * .05, r * .2, 0, TAU); c.fill(); c.fillStyle = INK; c.fillRect(-r * .95, -r * .2, r * .5, r * .15); c.fillRect(-r * .78, -r * .38, r * .15, r * .5);
      c.strokeStyle = INK; c.lineWidth = 0.8; c.beginPath(); c.moveTo(0, -r * .4); c.quadraticCurveTo(-vx * .2, -r * 2, -vx * .5, -r * 1.2); c.stroke(); } },
    strongman: { motion: 'roll', size: 7, sound: 'thud', heavy: true, draw(c, r, rot) { c.rotate(rot); c.fillStyle = '#8c8a80'; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); outline(c); c.fillStyle = 'rgba(0,0,0,.15)'; c.beginPath(); c.arc(r * .2, r * .3, r * .4, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(-r * .5, -r * .6, r * .4, r * .2); } },
    oddball: { motion: 'roll', size: 7, sound: 'roll', wheel: true, draw(c, r, rot) { c.fillStyle = '#d6a93a'; ell(c, 0, 0, r * .55, r); c.fill(); outline(c); c.fillStyle = '#e8c56a'; ell(c, -r * .2, 0, r * .4, r * .85); c.fill(); c.save(); c.rotate(rot); c.fillStyle = '#a8342b'; c.fillRect(-1, -r * .5, 2, r); c.restore(); } }
  };

  // different ways of passing the same object, picked at random each pass
  const VARIANTS = {
    football: [{ motion: 'arc', h: 26 }, { motion: 'roll' }, { motion: 'arc', h: 48 }, { motion: 'bounce', h: 10 }],
    nba: [{ motion: 'bounce', h: 14 }, { motion: 'arc', h: 18 }, { motion: 'arc', h: 42 }],
    tennis: [{ motion: 'arc', h: 40 }, { motion: 'arc', h: 14 }, { motion: 'bounce', h: 20 }],
    cricket: [{ motion: 'bounce', h: 18 }, { motion: 'arc', h: 34 }, { motion: 'roll' }],
    golf: [{ motion: 'arc', h: 44 }, { motion: 'roll' }, { motion: 'arc', h: 60 }],
    rugby: [{ motion: 'arc', h: 18 }, { motion: 'arc', h: 8 }, { motion: 'bounce', h: 22 }],
    nfl: [{ motion: 'arc', h: 32 }, { motion: 'arc', h: 12 }, { motion: 'arc', h: 50 }],
    boxing: [{ motion: 'arc', h: 16 }, { motion: 'slide' }],
    ufc: [{ motion: 'arc', h: 16 }, { motion: 'slide' }],
    wrestling: [{ motion: 'arc', h: 26 }, { motion: 'arc', h: 44 }],
    cycling: [{ motion: 'arc', h: 22 }, { motion: 'arc', h: 10 }],
    athletics: [{ motion: 'arc', h: 12 }, { motion: 'arc', h: 30 }],
    darts: [{ motion: 'dart', h: 10 }, { motion: 'dart', h: 24 }],
    sumo: [{ motion: 'salt', h: 30 }, { motion: 'salt', h: 46 }],
    snooker: [{ motion: 'roll' }, { motion: 'slide' }]
  };

  const ACCENT = {
    football: '#4e7a38', f1: '#a8342b', darts: '#7a2e2a', snooker: '#2f6b3c', cricket: '#62883f', tennis: '#b8613a', boxing: '#a8342b', ufc: '#2a2118',
    nba: '#c58d52', nfl: '#4b7535', rugby: '#557c3b', golf: '#4d7a35', cycling: '#b5844f', athletics: '#a8452f', winter: '#8fa3a0', sumo: '#c9a46a',
    wrestling: '#2f4a3c', esports: '#1f2826', strongman: '#3b3a35', oddball: '#6d8f43'
  };

  root.AT = root.AT || {};
  root.AT.themes = { TOPS, PROPS, BALLS, VARIANTS, ACCENT, rnd, ell, INK };
})(window);
