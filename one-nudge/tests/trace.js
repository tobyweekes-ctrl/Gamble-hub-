// Prints the event log of one nudge. usage: node trace.js <scene> <id> <angle> <power>
const { Sim, SCENES } = require('./load');
const [sc, id, a, p] = process.argv.slice(2);
const s = new Sim(SCENES[sc]);
const quiet = new Set(['clink', 'chain', 'thud']);
const idle = []; { const t = new Sim(SCENES[sc]); const p0 = t.objs.map((o) => ({ ...o.body.position })); t.started = true; for (let i = 0; i < 300; i++) t.step(); t.objs.forEach((o, i) => { const d = Math.hypot(o.body.position.x - p0[i].x, o.body.position.y - p0[i].y); if (d > 0.01) idle.push(o.id + ':' + d.toFixed(2)); }); }
console.log('idle drift (all woken):', idle.join(' ') || 'none');
s.nudge(id, +a, +p);
while (!s.done) s.step();
for (const e of s.events) if (!quiet.has(e.type)) console.log(String(e.step).padStart(4), e.type, e.id || '', e.text || e.label || e.name || '', e.value ? '£' + e.value : '');
const r = s.summary(); console.log('score', r.score, 'damage', r.damage, 'chain', r.chain, r.secrets, '|', r.note);
for (const o of s.objs.filter((o) => ['nan', 'shopper', 'trolley', 'ladder', 'stacker', 'shelf', 'guard', 'fish', 'wetsign'].includes(o.id))) console.log('  ', o.id, o.state || '', Math.round(o.body.position.x), Math.round(o.body.position.y), o.body.angle.toFixed(2));
