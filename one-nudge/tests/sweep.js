// Sweeps every selectable object x angle x power and prints the score landscape.
// usage: node sweep.js [scene=wedding] [angleStep=5] [powers=0.1,...,1]
const { Sim, SCENES, simulateNudge, medalFor, Matter } = require('./load');
const sc = SCENES[process.argv[2] || 'wedding'];
const angStep = +process.argv[3] || 5;
const powers = (process.argv[4] || '0.1,0.2,0.3,0.4,0.5,0.6,0.7,0.8,0.9,1').split(',').map(Number);

// stability: nothing moves without a nudge; waking everything doesn't explode
let s = new Sim(sc); const p0 = s.objs.map((o) => ({ ...o.body.position }));
s.started = true; for (let i = 0; i < 720; i++) s.step();
const idle = Math.max(...s.objs.map((o, i) => Math.hypot(o.body.position.x - p0[i].x, o.body.position.y - p0[i].y)));
console.log(`idle 12s: max movement ${idle}, damage £${s.damage}`);

const ids = new Sim(sc).objs.filter((o) => o.select).map((o) => o.id);
const rows = []; const t0 = Date.now();
for (const id of ids) for (let a = 0; a < 360; a += angStep) for (const p of powers) rows.push({ id, a, p, ...simulateNudge(sc, id, a, p) });
console.log(`${rows.length} nudges in ${((Date.now() - t0) / 1000).toFixed(1)}s`);

// determinism: re-run 200 of them in reverse order
const sample = rows.filter((_, i) => i % Math.ceil(rows.length / 200) === 0);
const bad = sample.slice().reverse().filter((r) => simulateNudge(sc, r.id, r.a, r.p).hash !== r.hash).length;
console.log(`determinism: ${bad}/${sample.length} mismatches`);

const by = {};
for (const r of rows) { const b = by[r.id] || (by[r.id] = { n: 0, sum: 0, max: 0, best: null }); b.n++; b.sum += r.score; if (r.score > b.max) { b.max = r.score; b.best = r; } }
for (const [id, b] of Object.entries(by).sort((x, y) => y[1].max - x[1].max)) {
  console.log(id.padEnd(12), 'avg', String(Math.round(b.sum / b.n)).padStart(6), 'max', String(b.max).padStart(6), b.best ? `@ ${b.best.a}° ${Math.round(b.best.p * 100)}% chain ${b.best.chain} ${b.best.secrets.join('+')}` : '');
}
const pct = (f) => (100 * rows.filter(f).length / rows.length).toFixed(2) + '%';
const m = sc.medals;
console.log(`medals: bronze ${pct((r) => r.score >= m.bronze)}  silver ${pct((r) => r.score >= m.silver)}  gold ${pct((r) => r.score >= m.gold)}`);
for (const sec of sc.secrets) console.log(`secret ${sec.name}: found in ${rows.filter((r) => r.secrets.includes(sec.id)).length} nudges`);
