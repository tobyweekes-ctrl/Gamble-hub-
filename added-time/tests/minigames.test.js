/* Run: node tests/minigames.test.js
   The second-chance swipe games: same swipe, same result; set-ups vary; roughly 1 in 3 for a first-timer
   and 2 in 3 for a practised player (simulated swipes, see botSwipe). */
const MG = require('../js/logic/minigames.js');
const S = require('../js/logic/schedule.js');
let fails = 0, passes = 0;
const ok = (c, msg) => { if (c) passes++; else { fails++; console.log('FAIL', msg); } };

const r = S.rng(2026);
for (const kind of MG.KINDS) {
  // same swipe, same result, every time (and through JSON, as it travels between phones)
  for (let i = 0; i < (kind === 'snooker' ? 10 : 40); i++) {
    const par = MG.setup(kind, r), sw = MG.botSwipe(par, r, r());
    const a = MG.simulate(par, sw), b = MG.simulate(JSON.parse(JSON.stringify(par)), JSON.parse(JSON.stringify(sw)));
    ok(JSON.stringify(a) === JSON.stringify(b), kind + ': same swipe, same result');
    ok(typeof a.hit === 'boolean' && a.outcome && a.why, kind + ': result has an outcome and a reason');
  }
  // the set-up changes each time
  const seen = new Set();
  for (let i = 0; i < 20; i++) seen.add(JSON.stringify(MG.setup(kind, r)));
  ok(seen.size >= 15, kind + ': set-ups vary (' + seen.size + ' of 20)');
  // no swipe, a tap, or rubbish: a miss, never a crash
  const par = MG.setup(kind, r);
  ok(MG.simulate(par, null).hit === false, kind + ': no swipe misses');
  ok(MG.simulate(par, [[500, 600, 0], [500, 600, 10]]).hit === false, kind + ': a tap misses');
  ok(MG.simulate(par, 'junk').hit === false, kind + ': junk misses');
  // how often it goes in
  const N = kind === 'snooker' ? 70 : 800, rate = sk => { let h = 0; for (let i = 0; i < N; i++) { const p = MG.setup(kind, r); if (MG.simulate(p, MG.botSwipe(p, r, sk)).hit) h++; } return h / N; };
  const lo = rate(0), hi = rate(1);
  console.log(kind + ': first-timer ' + Math.round(lo * 100) + '%, practised ' + Math.round(hi * 100) + '%');
  ok(lo > 0.15 && lo < 0.5, kind + ' first-timer rate ' + lo);
  ok(hi > 0.55 && hi < 0.9, kind + ' practised rate ' + hi);
}
// penalty: the full range of outcomes turns up
{
  const out = {};
  for (let i = 0; i < 2000; i++) { const p = MG.setup('penalty', r); out[MG.simulate(p, MG.botSwipe(p, r, r())).outcome] = 1; }
  for (const k of ['goal', 'saved', 'over', 'wide', 'post']) ok(out[k], 'penalty can end ' + k);
}
// snooker: the ball can rattle in the jaws and stay out; hitting the colour first is a foul
{
  let rattled = 0;
  for (let i = 0; i < 60; i++) { const p = MG.setup('snooker', r); if (MG.simulate(p, MG.botSwipe(p, r, r())).outcome === 'rattle') rattled++; }
  ok(rattled > 0, 'snooker: rattles in the jaws happen (' + rattled + ')');
  const p = MG.setup('snooker', r), dx = p.block[0] - p.cue[0], dy = p.block[1] - p.cue[1], d = Math.sqrt(dx * dx + dy * dy);
  ok(MG.simulate(p, MG.snkPts(dx / d, dy / d, 0.5)).outcome === 'foul', 'snooker: straight at the colour is a foul');
}
// darts board: the segment maths agrees with the board layout
ok(MG.scoreAt(0, 100).n === 20 && MG.scoreAt(100, 0).n === 6 && MG.scoreAt(0, -100).n === 3 && MG.scoreAt(-100, 0).n === 11, 'darts: 20 at the top, 6 right, 3 bottom, 11 left');
ok(MG.scoreAt(0, 103).ring === 'treble' && MG.scoreAt(0, 166).ring === 'double' && MG.scoreAt(0, 3).ring === 'bull', 'darts: rings');

console.log('\n' + passes + ' passed, ' + fails + ' failed');
process.exit(fails ? 1 : 0);
