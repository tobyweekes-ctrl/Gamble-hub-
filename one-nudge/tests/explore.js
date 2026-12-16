// Sweeps one scene: every selectable object x every angle step x 12 powers,
// spread over all CPU cores. Prints the best results per nudged object.
// usage: node explore.js <scene> [angleStep] [out.json]
const { fork } = require('child_process');
const os = require('os');
const powers = [0.05, 0.1, 0.15, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1];

if (process.env.EXPLORE_WORKER) {
  const { Sim, SCENES, simulateNudge } = require('./load');
  const sc = SCENES[process.argv[2]]; const step = +process.argv[3];
  const [k, n] = process.env.EXPLORE_WORKER.split('/').map(Number);
  const ids = new Sim(sc).objs.filter((o) => o.select).map((o) => o.id).filter((_, i) => i % n === k);
  const rows = [];
  for (const id of ids) for (let a = 0; a < 360; a += step) for (const p of powers) { const r = simulateNudge(sc, id, a, p); rows.push({ id, a, p, s: r.score, c: r.chain, sec: r.secrets }); }
  process.send(rows);
  return;
}

const sceneName = process.argv[2] || 'wedding', step = +process.argv[3] || 5;
const { SCENES } = require('./load');
const sc = SCENES[sceneName];
const n = Math.max(1, os.cpus().length); const t0 = Date.now();
const parts = Array.from({ length: n }, (_, k) => new Promise((res) => {
  const w = fork(__filename, [sceneName, String(step)], { env: { ...process.env, EXPLORE_WORKER: `${k}/${n}` } });
  w.on('message', (rows) => { res(rows); w.kill(); });
}));
Promise.all(parts).then((all) => {
  const rows = all.flat();
  console.log(`${rows.length} nudges in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  const by = {};
  for (const r of rows) (by[r.id] = by[r.id] || []).push(r);
  for (const [id, rs] of Object.entries(by).sort((a, b) => Math.max(...b[1].map((r) => r.s)) - Math.max(...a[1].map((r) => r.s)))) {
    rs.sort((a, b) => b.s - a.s);
    console.log(id.padEnd(12), rs.slice(0, 4).map((r) => `£${r.s} @${r.a}°/${Math.round(r.p * 100)}% c${r.c} ${r.sec.join('+')}`).join(' | '));
  }
  const sorted = rows.map((r) => r.s).sort((a, b) => b - a);
  console.log('max', sorted[0], 'top1%', sorted[Math.floor(rows.length * 0.01)], 'top3%', sorted[Math.floor(rows.length * 0.03)], 'top10%', sorted[Math.floor(rows.length * 0.1)], 'median', sorted[Math.floor(rows.length / 2)]);
  for (const s of sc.secrets) console.log('secret', s.id, rows.filter((r) => r.sec.includes(s.id)).length);
  if (process.argv[4]) require('fs').writeFileSync(process.argv[4], JSON.stringify(rows));
});
