/* Run: node tests/room.test.js
   The room: seats, filtered messages, replay, and whole games at 2, 6 and 10 seats with several people. */
const { Room, localLink } = require('../js/logic/room.js');
const { Game, categoriesNeeded } = require('../js/logic/engine.js');
const S = require('../js/logic/schedule.js');
const { ENV, makeTable, playTable, findSecrets } = require('./people.js');

let fails = 0, passes = 0;
const ok = (c, msg) => { if (c) passes++; else { fails++; console.log('FAIL', msg); } };

/* ---- seat limits ---- */
let threw = false; try { makeTable('H', 1); } catch (e) { threw = true; } ok(threw, 'one seat refused');
threw = false; try { makeTable('HHHHHHHHHHH', 1); } catch (e) { threw = true; } ok(threw, 'eleven seats refused');
ok(categoriesNeeded(2) === 5 && categoriesNeeded(10) === 21, 'categories needed');

/* ---- actions must come from the right seat ---- */
{
  const room = makeTable('HHB', 5).start();
  let st = null; localLink(room, 0, m => { if (m.state) st = m.state; });
  while (room.game.phase !== 'live') room.tickOnce();
  const h = room.game.holder, other = (h + 1) % 3;
  ok(room.act(other, 'submit', ['anything']).why === 'notyours' || room.game.seats[other].kind === 'bot', 'not your ball');
  ok(room.act(1.5, 'submit', ['x']).why === 'noseat', 'bad seat');
  ok(room.act(0, 'deleteEverything', []).why === 'unknown', 'unknown action');
  ok(room.act(0, 'submit', [{ evil: 1 }]).why === 'empty', 'non-text answer');
  ok(room.log.every(a => Number.isInteger(a.seat)), 'every logged action has a seat');
}

/* ---- no secrets in any message, at any seat ---- */
{
  const g = playTable('HHBBBB', 77);
  ok(g.leaks.length === 0, 'no secret keys reach players: ' + g.leaks.slice(0, 5).join(', '));
  ok(g.result && g.result.standings.length === 6, 'standings for every seat');
  // ambiguous options and nutmeg choices only go to the seat concerned
  const room = makeTable('HHBB', 91);
  const got = { 0: [], 1: [] };
  localLink(room, 0, m => m.kind === 'ev' && got[0].push(m.ev));
  localLink(room, 1, m => m.kind === 'ev' && got[1].push(m.ev));
  room.start();
  for (let i = 0; i < 30 * 600 && room.game.phase !== 'over'; i++) {
    const G = room.game;
    if (G.phase === 'live' && G.seats[G.holder].kind === 'human' && G.turnTime > 1) {
      const cat = G.round.cat; const sur = cat.answers.map(a => a.split('|')[0].split(' ').pop());
      const dup = sur.find((s, k) => sur.indexOf(s) !== k);
      room.act(G.holder, 'submit', [dup || cat.answers[Math.floor(G.r() * cat.answers.length)].split('|')[0]]);
      if (room.game.phase === 'ambiguous') room.act(room.game.holder, 'chooseAmbiguous', [0]);
    }
    room.tickOnce();
  }
  for (const s of [0, 1]) {
    const other = 1 - s;
    ok(!got[s].some(e => (e.type === 'ambiguous' || e.type === 'nutmeg') && e.seat === other && e.options), 'seat ' + s + ' never sees seat ' + other + '\u2019s private options');
    ok(!got[s].some(e => e.type === 'reject' && e.seat === other && 'canVar' in e), 'seat ' + s + ' never sees another seat\u2019s VAR');
  }
}

/* ---- replay: a saved game rebuilds exactly ---- */
{
  const g = playTable('HHHBBB', 12345, { maxMinutes: 3 });
  const saved = JSON.parse(JSON.stringify(g.room.save()));
  const back = Room.restore(saved, ENV);
  const a = g.room.game, b = back.game;
  ok(back.step === g.room.step, 'same step');
  ok(a.phase === b.phase && a.holder === b.holder && a.qi === b.qi, 'same phase, holder and round');
  ok(Math.abs(a.timeLeft - b.timeLeft) < 1e-9, 'same hidden clock');
  ok(JSON.stringify(a.seats.map(s => [s.score, s.cards, s.out])) === JSON.stringify(b.seats.map(s => [s.score, s.cards, s.out])), 'same scores and cards');
  // carry on both for a while with no input: they must stay identical
  for (let i = 0; i < 30 * 60; i++) { g.room.tickOnce(); back.tickOnce(); }
  ok(a.phase === b.phase && a.holder === b.holder && a.qi === b.qi && Math.abs(a.timeLeft - b.timeLeft) < 1e-9, 'still identical a minute later');
}

/* ---- replay of a daily game, part way ---- */
{
  const cfg = { seats: [{ kind: 'human', name: 'You' }].concat(ENV.characters.slice(0, 5).map(c => ({ kind: 'bot', chId: c.id }))), mode: 'daily', day: 17, seed: 99, date: '2026-12-17' };
  const room = new Room(cfg, ENV).start();
  for (let i = 0; i < 30 * 90; i++) {
    const G = room.game;
    if (G.phase === 'live' && G.holder === 0 && G.turnTime > 2) room.act(0, 'submit', [G.round.cat.answers[(i >> 4) % G.round.cat.answers.length].split('|')[0]]);
    room.tickOnce();
  }
  const back = Room.restore(JSON.parse(JSON.stringify(room.save())), ENV);
  ok(back.game.round.cat.id === room.game.round.cat.id && back.game.seats[0].score === room.game.seats[0].score && back.game.phase === room.game.phase, 'daily restores mid-game');
  ok(S.dailyPlan(ENV.data, 17).rounds[0].cat.id === new Room(cfg, ENV).start().game.round.cat.id, 'daily first category is the same for everyone');
}

/* ---- someone drops out: the Sub plays for them, then they come back ---- */
{
  let wentAway = false, cameBack = false, subPlayed = 0;
  const g = playTable('HHHB', 4242, {
    each(room) {
      const G = room.game;
      if (!wentAway && G.phase === 'live' && room.step > 30 * 20) { room.act(1, 'setStatus', ['away']); wentAway = true; }
      if (wentAway && !cameBack && room.step > 30 * 80) { room.act(1, 'setStatus', ['here']); cameBack = true; }
      if (wentAway && !cameBack && G.holder === 1 && G.plan.length) subPlayed++;
    }
  });
  ok(wentAway && (cameBack || g.room.game.phase === 'over'), 'away and back');
  ok(subPlayed > 0 || g.room.game.seats[1].out, 'the Sub took the turns while they were away');
  ok(g.result != null, 'game still finishes');
}

/* ---- the game ends when no person is left, even if computers are ---- */
{
  const g = playTable('HBBBBB', 8, { person: { skill: 0.05, think: 9 } });
  ok(g.result && g.room.game.seats[0].out, 'person out ends a solo game');
  const p = playTable('HHBBBB', 9, { person: { skill: 0.05, think: 9 } });
  ok(p.result && p.room.game.humansIn().length === 0 || p.result.winner != null, 'party ends when people are all out or one is left');
}

/* ---- sports choice: only those sports come up ---- */
{
  const room = makeTable('HHB', 3, { sports: ['darts', 'sumo'] }).start();
  const ids = room.game.queue.map(q => q.cat.sport);
  ok(ids.every(s => s === 'darts' || s === 'sumo'), 'only darts and sumo');
  ok(new Set(room.game.queue.map(q => q.cat.id)).size === room.game.queue.length, 'no repeats in a queue');
  const counts = S.sportCounts(ENV.data);
  ok(counts.every(c => c.count >= 8), 'every sport has at least 8 categories');
}

/* ---- full games at 2, 6 and 10 seats ---- */
const tables = { 'HH': 2, 'HHHBBB': 6, 'HHHHBBBBBB': 10, 'HHHHHHHHHH': 10 };
for (const kinds of Object.keys(tables)) {
  for (let k = 0; k < 4; k++) {
    const g = playTable(kinds, 500 + k);
    ok(g.result, kinds + ' game ' + k + ' finished');
    ok(g.leaks.length === 0, kinds + ' no leaks');
    const winners = g.result.standings.filter(s => !s.out);
    ok(winners.length >= 1, kinds + ' someone is still standing');
    const ids = g.room.game.queue.slice(0, g.rounds).map(q => q.cat.id);
    ok(new Set(ids).size === ids.length, kinds + ' no category repeated in a game (' + g.rounds + ' rounds)');
  }
}

console.log(`\n${passes} passed, ${fails} failed`);
process.exit(fails ? 1 : 0);
