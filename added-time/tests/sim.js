/* Balance simulation. node tests/sim.js [games]
   A simulated human: knows answers with a probability set by skill, takes time to think and type. */
const data = require('../data/categories.js');
const { CHARACTERS } = require('../data/characters.js');
const { Game } = require('../js/logic/engine.js');
const S = require('../js/logic/schedule.js');

const N = +process.argv[2] || 300;
const profiles = {
  casual:  { skill: 0.45, think: 4.2 },
  fan:     { skill: 0.65, think: 3.4 },
  expert:  { skill: 0.85, think: 2.8 }
};

function play(profile, seed, day) {
  const r = S.rng(seed);
  const g = new Game({ data, characters: CHARACTERS, mode: 'daily', day, random: r });
  const stats = { whistles: 0, cardsBy: {}, maxStage: 1, rounds: 0, aiWrong: 0, aiPass: 0, turnTimes: [] };
  let myKnown = null, plan = null;
  g.on(e => {
    if (e.type === 'round') {
      stats.rounds++;
      myKnown = new Set(g.round.index.entries.filter(x => r() < profile.skill * (x.big ? 1.3 : x.rare ? 0.4 : 1)).map(x => x.idx));
    }
    if (e.type === 'whistle') { stats.whistles++; const n = g.players[e.player].name; stats.cardsBy[n] = (stats.cardsBy[n] || 0) + 1; }
    if (e.type === 'turn' && e.human) {
      const avail = g.round.index.entries.filter(x => myKnown.has(x.idx) && !g.round.used.has(x.idx) && !g.round.banned.has(x.idx));
      const t = profile.think * Math.exp((r() - 0.5) * 0.8) * (1 + g.round.used.size / g.round.index.entries.length);
      plan = avail.length ? { t, ans: avail[Math.floor(r() * avail.length)].name } : g.dummies ? { t: 1 + r(), dummy: true } : null;
    }
    if (e.type === 'reject' && e.player !== 0) stats.aiWrong++;
    if (e.type === 'accept' && e.player !== 0) stats.aiPass++;
    if (e.type === 'stage') stats.maxStage = e.stage;
    if (e.type === 'nutmeg') setImmediateChoose = true;
  });
  let setImmediateChoose = false;
  g.start();
  const dt = 0.05;
  for (let i = 0; i < 60 * 60 * 20 && g.phase !== 'over'; i++) {
    if (setImmediateChoose && g.phase === 'nutmeg') { setImmediateChoose = false; const o = g.active().filter(j => j); g.chooseNutmeg(o[Math.floor(r() * o.length)]); }
    if (g.phase === 'ambiguous') g.chooseAmbiguous(g.pending.options[0].idx);
    if (g.phase === 'live' && g.holder === 0 && plan && g.turnTime >= plan.t) { if (plan.dummy) g.useDummy(); else g.submit(plan.ans); plan = null; }
    g.tick(dt);
    if (stats.maxStage > 6) break;
  }
  return { ...stats, result: g.result, score: g.score, passes: g.passes, dummies: g.dummiesUsed };
}

for (const [name, prof] of Object.entries(profiles)) {
  let dummies = 0, won = 0, passes = 0, score = 0, whistles = 0, rounds = 0, stages = 0;
  const cards = {};
  for (let i = 0; i < N; i++) {
    const s = play(prof, 1000 + i, 1 + (i % 60));
    if (s.maxStage > 1) won++;
    passes += s.passes; dummies += s.dummies; score += s.score; whistles += s.whistles; rounds += s.rounds; stages += s.maxStage;
    for (const k in s.cardsBy) cards[k] = (cards[k] || 0) + s.cardsBy[k];
  }
  console.log(`${name.padEnd(7)} cleared table 1: ${(100 * won / N).toFixed(0)}%  avg passes ${(passes / N).toFixed(1)}  avg score ${(score / N).toFixed(1)}  avg tables reached ${(stages / N).toFixed(2)}  whistles/game ${(whistles / N).toFixed(1)}  categories/game ${(rounds / N).toFixed(1)}  dummies used ${(dummies / N).toFixed(2)}`);
  console.log('         cards per game:', Object.fromEntries(Object.entries(cards).map(([k, v]) => [k, (v / N).toFixed(2)])));
}
