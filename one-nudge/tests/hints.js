// Follows every practice hint: sweeps the window each route's three hints
// point at (1 degree x 2% power) and reports how well it scores.
const { SCENES, simulateNudge, medalFor } = require('./load');
let total = 0;
for (const sc of Object.values(SCENES)) {
  console.log(`\n${sc.name} (best found £${sc.bestFound})`);
  for (const r of sc.routes) {
    const { id, a, p } = r.check; const rs = [];
    for (let ang = a[0]; ang <= a[1]; ang++) for (let pw = p[0]; pw <= p[1] + 1e-9; pw += 0.02) rs.push(simulateNudge(sc, id, (ang + 360) % 360, +pw.toFixed(2)).score);
    total += rs.length; rs.sort((x, y) => x - y);
    const share = (m) => Math.round(100 * rs.filter((v) => medalFor(sc, v) && ['silver', 'gold'].indexOf(medalFor(sc, v)) >= (m === 'gold' ? 1 : 0)).length / rs.length);
    console.log(`  ${r.name.padEnd(20)} ${id} ${a[0]}..${a[1]}deg ${p[0]}..${p[1]}: ${rs.length} nudges, best £${rs[rs.length - 1]} (${Math.round(100 * rs[rs.length - 1] / sc.bestFound)}%), median £${rs[rs.length >> 1]}, silver+ ${share('silver')}%, gold ${share('gold')}%`);
  }
}
console.log(`\n${total} nudges checked`);
