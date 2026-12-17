/* How long party games last. node tests/party.js [games per table]
   People are scripted (see people.js): a mix of casual, fan and expert players. */
const { playTable } = require('./people.js');
const N = +process.argv[2] || 30;
const MIX = [{ skill: 0.45, think: 4.2 }, { skill: 0.65, think: 3.4 }, { skill: 0.85, think: 2.8 }];
const tables = [['HH', '2 seats, 2 people'], ['HHHBBB', '6 seats, 3 people + 3 computer'], ['HHHHHH', '6 seats, 6 people'],
  ['HHHHBBBBBB', '10 seats, 4 people + 6 computer'], ['HHHHHHHHHH', '10 seats, 10 people']];
const q = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
const mmss = s => { s = Math.round(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
for (const [kinds, label] of tables) {
  const secs = [], rounds = [], passes = [];
  for (let i = 0; i < N; i++) {
    const g = playTable(kinds, 9000 + i * 7, { person: seat => MIX[(i + seat) % 3] });
    secs.push(g.seconds); rounds.push(g.rounds);
    passes.push(g.room.game.seats.reduce((a, s) => a + s.passes, 0));
  }
  console.log(`${label.padEnd(34)} median ${mmss(q(secs, 0.5))}  (middle half ${mmss(q(secs, 0.25))}-${mmss(q(secs, 0.75))}, longest ${mmss(Math.max(...secs))})  rounds ${q(rounds, 0.5)}  passes ${q(passes, 0.5)}`);
}
