/* Solo balance: one person against five computer players, daily rules. node tests/sim.js [games]
   The person is scripted (see people.js) and only sees what the room sends their seat. */
const { playTable } = require('./people.js');
const N = +process.argv[2] || 200;
const profiles = { casual: { skill: 0.45, think: 4.2 }, fan: { skill: 0.65, think: 3.4 }, expert: { skill: 0.85, think: 2.8 } };
for (const [name, prof] of Object.entries(profiles)) {
  let won = 0, passes = 0, score = 0, rounds = 0, stages = 0, secs = 0, dummies = 0;
  for (let i = 0; i < N; i++) {
    const g = playTable('HBBBBB', 1000 + i, { cfg: { mode: 'daily', day: 1 + (i % 60) }, person: prof, maxMinutes: 40 });
    const me = g.room.game.seats[0];
    if (g.room.game.stage > 1) won++;
    passes += me.passes; score += me.score; rounds += g.rounds; stages += g.room.game.stage; secs += g.seconds; dummies += me.dummiesUsed;
  }
  console.log(`${name.padEnd(7)} cleared table 1: ${(100 * won / N).toFixed(0)}%  avg passes ${(passes / N).toFixed(1)}  avg score ${(score / N).toFixed(1)}  avg tables reached ${(stages / N).toFixed(2)}  categories/game ${(rounds / N).toFixed(1)}  avg length ${(secs / N / 60).toFixed(1)} min  dummies ${(dummies / N).toFixed(2)}`);
}
