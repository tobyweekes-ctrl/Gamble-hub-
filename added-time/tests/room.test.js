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
ok(categoriesNeeded(2) === 8 && categoriesNeeded(3) === 12 && categoriesNeeded(4) === 9 && categoriesNeeded(10) === 21, 'categories needed');

/* ---- two or three at the table: best of three legs ---- */
{
  const legsSeen = {};
  for (const [kinds, seeds] of [['HH', [1, 2, 3, 4, 5, 6]], ['HHH', [7, 8, 9, 10]], ['HHB', [11, 12]]]) {
    for (const seed of seeds) {
      const g = playTable(kinds, seed);
      const R = g.result, G = g.room.game;
      ok(R && R.bestOf3, 'best of three at ' + kinds.length);
      const top = R.standings[0];
      ok(top.legs === 2 && R.winner === top.seat, 'winner took two legs (' + kinds + ' seed ' + seed + '): ' + R.standings.map(x => x.name + ' ' + x.legs).join(', '));
      ok(R.legWinners.length >= 2 && R.legWinners.length <= (kinds.length === 2 ? 3 : 4), 'legs played ' + R.legWinners.length);
      ok(R.standings.every((x, k) => k === 0 || x.legs <= R.standings[k - 1].legs), 'standings by legs');
      ok(g.leaks.length === 0, 'no leaks in best of three');
      legsSeen[R.legWinners.length] = (legsSeen[R.legWinners.length] || 0) + 1;
      // the same actions give the same match
      const again = Room.restore(g.room.save(), ENV);
      ok(JSON.stringify(again.game.result.legWinners) === JSON.stringify(R.legWinners), 'best of three replays the same');
    }
  }
  console.log('best of three: legs played', legsSeen);
  const four = playTable('HHBB', 21);
  ok(!four.result.bestOf3 && four.result.legWinners.length === 0, 'four seats: one leg');
}

/* ---- no two seats share a name, and a look is only five small numbers ---- */
{
  const { Room } = require('../js/logic/room.js');
  const room = new Room({ seats: [{ kind: 'human', name: 'Sam', look: { hair: 2, hat: 1, kit: 3, col: 4, skin: 1, evil: '<script>' } }, { kind: 'human', name: 'sam' }, { kind: 'human', name: 'Reg' }, { kind: 'bot', chId: 'reg' }], mode: 'party', day: 1, seed: 3 }, ENV);
  const names = room.game.seats.map(s => s.name.toLowerCase());
  ok(new Set(names).size === names.length, 'names made unique: ' + names.join(', '));
  ok(JSON.stringify(room.game.seats[0].custom) === '{"hair":2,"hat":1,"kit":3,"col":4,"skin":1}', 'look cleaned');
  ok(room.game.seats[1].custom === null, 'no look is fine');
}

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
  // carry on both for a while with no input: they must stay identical (drop anything sent but not yet applied, which a save doesn't hold)
  g.room.queued = []; g.room.act = () => ({ ok: false }); // and the scripted people in the first copy go quiet too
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

/* ---- second chance: earned by the first rare answer, one swipe to stay in ---- */
{
  const MG = require('../js/logic/minigames.js');
  const SR = S.rng(4242);
  const run = (shootWell, seed) => {
    const room = makeTable('HHB', seed).start();
    const G = room.game, evs = [];
    G.on(e => evs.push(e));
    while (G.phase !== 'live') room.tickOnce();
    // give the bomb to a person, whoever the order of topics happened to start with
    if (G.seats[G.holder].kind !== 'human') G.holder = G.seats.findIndex(s => s.kind === 'human');
    const i = G.holder; G.seats[i].chance = true; G.seats[i].cards = 1;
    G.timeLeft = 0.01; room.tickOnce();                       // the whistle goes on them
    ok(G.phase === 'chance', 'a red card with a second chance starts the swipe game');
    ok(G.chanceGame.par && MG.KINDS.includes(G.chanceGame.kind), 'the game is set up in the rules');
    ok(room.act(i, 'chanceSwipe', [[[500, 1200, 0], [500, 800, 120]]]).ok === false, 'no shot before the whistle has gone');
    while (G.chanceGame.t < 0.3) room.tickOnce();
    // a good one: try swipes until one goes in; a bad one: straight down the screen
    let pts = [[500, 900, 0], [500, 1200, 150]];
    if (shootWell) for (let k = 0; k < 400; k++) { const p = MG.botSwipe(G.chanceGame.par, SR, 1); if (MG.simulate(G.chanceGame.par, p).hit) { pts = p; break; } }
    // some layouts are hard enough that the bot can't find a way in: deal another table
    if (shootWell && pts.length === 2 && pts[0][1] === 900) return null;
    ok(room.act(i === 0 ? 1 : 0, 'chanceSwipe', [pts]).ok === false, 'only the person sent off can shoot');
    room.act(i, 'chanceSwipe', [pts]);
    const res = evs.find(e => e.type === 'chanceResult');
    // every screen can play the same shot back from what it was sent
    if (res) ok(MG.simulate(res.par, res.swipe).hit === res.hit, 'the shot replays the same from the event');
    return { res, seat: G.seats[i], room };
  };
  let good = null;
  for (let seed = 31; !good && seed < 60; seed++) good = run(true, seed);
  const bad = run(false, 31);
  if (good) {
    ok(good.res && good.res.hit && !good.seat.out && good.seat.cards === 1, 'a good shot keeps you in on a yellow');
    ok(bad.res && !bad.res.hit && bad.seat.out, 'a bad shot and you are off');
    ok(good.seat.chanceUsed && !good.seat.chance, 'one second chance per game');
    // a whole game where everyone starts with a second chance: replaying its log gives the same shots and results
    let shotGames = 0;
    for (const seed of [41, 42, 43, 44]) {
      const g = playTable('HHHB', seed, { cfg: { boost: true } });
      const shots = g.room.log.filter(a => a.action === 'chanceSwipe').length;
      if (shots) shotGames++;
      const back = Room.restore(JSON.parse(JSON.stringify(g.room.save())), ENV);
      ok(JSON.stringify(back.game.result.standings) === JSON.stringify(g.result.standings), 'replay with swipes matches (seed ' + seed + ', ' + shots + ' swipes)');
    }
    ok(shotGames > 0, 'swipes happened in the replayed games');
    ok(good.room.act(0, 'chanceSwipe', ['nonsense']).ok === false, 'a swipe that is not a list of points is turned away');
  }
  // earned by a rare answer
  const room = makeTable('HHB', 32).start(); const G = room.game;
  while (G.phase !== 'live') room.tickOnce();
  const h = G.holder;
  if (G.seats[h].kind === 'human') {
    const rare = G.round.index.entries.find(e => e.rare && !G.round.banned.has(e.idx));
    if (rare) { room.act(h, 'submit', [rare.name]); if (G.phase === 'ambiguous') room.act(h, 'chooseAmbiguous', [0]); ok(G.seats[h].chance, 'a rare answer earns a second chance'); }
  }
  // scripted people use it in whole games
  let chances = 0, saves = 0;
  for (let k = 0; k < 20; k++) { const g = playTable('HHHBBB', 700 + k); g.people.forEach(p => { chances += p.chances || 0; saves += p.saves || 0; }); }
  ok(chances > 0, 'second chances happen in real games (' + chances + ', ' + saves + ' saved)');
  console.log('second chances in 20 six-seat games:', chances, 'taken,', saves, 'saved');
}

/* ---- power-up: the round's first rare find by a person; a hint, or pick the next category ---- */
{
  const setup = (kinds, seed, extra) => {
    const room = makeTable(kinds, seed, extra); const msgs = {};
    kinds.split('').forEach((k, i) => { msgs[i] = []; localLink(room, i, m => msgs[i].push(m)); });
    room.start(); const G = room.game;
    while (G.phase !== 'live' || G.seats[G.holder].kind !== 'human') room.tickOnce();
    return { room, G, msgs, h: G.holder };
  };
  // earned by a rare answer, once a round
  {
    const { room, G, h } = setup('HHH', 41);
    const rare = G.round.index.entries.find(e => e.rare && !G.round.banned.has(e.idx));
    if (rare) {
      room.act(h, 'submit', [rare.name]); if (G.phase === 'ambiguous') room.act(h, 'chooseAmbiguous', [0]);
      ok(G.seats[h].power === 1, 'a rare find earns a power-up');
      ok(G.round.powerGiven, 'one power-up a round');
    }
  }
  // hint: only the person who used it sees it, and it fits an answer still to be had
  {
    const { room, G, msgs, h } = setup('HHB', 42);
    G.seats[h].power = 1;
    const other = h === 0 ? 1 : 0;
    ok(room.act(other, 'usePower', ['hint']).ok === false, 'not on someone else\'s ball');
    ok(room.act(h, 'usePower', ['nonsense']).why === 'bad', 'unknown power refused');
    ok(room.act(h, 'usePower', ['hint']).ok, 'hint used');
    const mine = msgs[h].filter(m => m.kind === 'ev' && m.ev.type === 'hint').pop();
    const theirs = msgs[other].filter(m => m.kind === 'ev' && m.ev.type === 'hint').pop();
    ok(mine && typeof mine.ev.hint === 'string' && mine.state.mine.hint === mine.ev.hint, 'the user gets the hint');
    ok(theirs && theirs.ev.hint === undefined && theirs.state.mine.hint == null, 'nobody else does');
    const free = G.round.index.entries.filter(e => !G.round.used.has(e.idx)).map(e => e.name);
    const { hintPattern } = require('../js/logic/engine.js');
    ok(mine && free.some(n => hintPattern(n) === mine.ev.hint), 'the hint fits an answer still to be had');
    ok(G.seats[h].power === 0 && room.act(h, 'usePower', ['hint']).ok === false, 'used up');
  }
  // pick: the clock stops, three options from different sports, the choice is the next round
  {
    const { room, G, msgs, h } = setup('HHB', 43);
    G.seats[h].power = 1;
    const t0 = G.timeLeft;
    ok(room.act(h, 'usePower', ['pick']).ok && G.phase === 'pick', 'pick opens');
    for (let k = 0; k < 60; k++) room.tickOnce();
    ok(G.timeLeft === t0, 'the clock stops while choosing');
    const ev = msgs[h].filter(m => m.kind === 'ev' && m.ev.type === 'pick').pop().ev;
    const other = h === 0 ? 1 : 0, seenByOther = msgs[other].filter(m => m.kind === 'ev' && m.ev.type === 'pick').pop().ev;
    ok(ev.options.length === 3 && new Set(ev.options.map(o => o.sport)).size === 3, 'three options, three sports');
    ok(!seenByOther.options, 'the options are private');
    ok(room.act(h, 'choosePick', [2]).ok && G.phase === 'live', 'chosen, play on');
    ok(G.queue[G.qi + 1].cat.id === ev.options[2].id, 'it is the next round');
    ok(G.queue.filter(q => q.cat.id === ev.options[2].id).length === 1, 'and it does not come up again');
    const n = G.round.n;
    while (G.round.n === n && G.phase !== 'over') room.tickOnce();
    ok(G.phase === 'over' || (G.round.cat.id === ev.options[2].id && G.round.pickedBy === h), 'the next round is the pick');
    // too slow takes the first
    const b = setup('HHB', 44); b.G.seats[b.h].power = 1; b.room.act(b.h, 'usePower', ['pick']);
    const first = b.G.pending.options[0].id;
    for (let k = 0; k < 30 * 9; k++) b.room.tickOnce();
    ok(b.G.queue.some((q, k) => k > b.G.qi - 1 && q.cat.id === first), 'too slow: the first option');
  }
  // the choices are topics this phone hasn't had: with all but five played before, all three are from those five
  {
    const all = require('../data/categories.js').CATEGORIES.map(c => c.id);
    const fresh = all.slice(-5), order = all.slice(0, -5);
    const { room, G, h } = setup('HHB', 46, { memory: { order } });
    G.seats[h].power = 1; room.act(h, 'usePower', ['pick']);
    const offered = G.pending ? G.pending.options.map(c => c.id) : [];
    const freshLeft = fresh.filter(id => !G.queue.slice(0, G.qi + 1).some(q => q.cat.id === id));
    ok(offered.length === 3 && offered.every(id => freshLeft.includes(id) || freshLeft.length < 3), 'pick offers topics not played on this phone: ' + offered.join(', '));
  }
  // VAR is a vote: a wrong answer, VAR called, everyone else votes yes, and it stands
  {
    const { room, G, h } = setup('HHH', 47);
    room.act(h, 'submit', ['zzqx nonsense']);
    ok(G.phase === 'appeal', 'a wrong answer waits a moment for VAR');
    ok(room.act(h, 'useVar', []).ok && G.phase === 'var', 'VAR opens a vote');
    const others = [0, 1, 2].filter(j => j !== h);
    ok(room.act(h, 'varVote', [true]).ok === false, 'you cannot vote on your own');
    others.forEach(j => room.act(j, 'varVote', [true]));
    ok(G.phase === 'flight' && G.seats[h].varLog.length === 1 && G.seats[h].cards === 0, 'all yes: the answer stands, no card, and the ball moves on');
  }
  // a wrong answer: a card, same topic, ball moves on; a second wrong answer brings a new topic
  {
    const { room, G, h } = setup('HHHH', 48);
    G.seats.forEach(x => { x.varUsed = true; });
    const n = G.round.n, cards = G.seats[h].cards; room.act(h, 'submit', ['zzqx nonsense']);
    ok(G.seats[h].cards === cards + 1, 'a wrong answer is a card');
    while (G.phase !== 'live') room.tickOnce();
    ok(G.round.n === n, 'but the topic stays');
    ok(G.holder !== h, 'and the ball moves on');
    const h2 = G.holder; room.act(h2, 'submit', ['zzqx nonsense']);
    ok(G.seats[h2].cards === 1, 'the second wrong answer is a card too');
    while (G.phase !== 'live') room.tickOnce();
    ok(G.round.n === n + 1, 'and two wrong answers bring a new topic');
  }
  // not in the daily (it stays the same for everyone); the hint still works there
  {
    const { room, G, h } = setup('HB', 45, { mode: 'daily' });
    G.seats[h].power = 1;
    ok(room.act(h, 'usePower', ['pick']).ok === false, 'no pick in the daily');
    ok(room.act(h, 'usePower', ['hint']).ok, 'hint in the daily');
  }
  // replays the same
  {
    const { room, G, h } = setup('HHB', 46);
    // earn it for real, so a replay of the log gets it too
    const rare = G.round.index.entries.find(e => e.rare && !G.round.banned.has(e.idx));
    if (rare) {
      room.act(h, 'submit', [rare.name]); if (G.phase === 'ambiguous') room.act(h, 'chooseAmbiguous', [0]);
      for (let k = 0; k < 30 * 120 && !(G.phase === 'live' && G.holder === h); k++) room.tickOnce();
      if (G.phase === 'live' && G.holder === h && G.seats[h].power) {
        room.act(h, 'usePower', ['pick']); room.act(h, 'choosePick', [1]);
        for (let k = 0; k < 90; k++) room.tickOnce();
        const R2 = Room.restore(JSON.parse(JSON.stringify(room.save())), require('./people.js').ENV);
        ok(R2.game.queue.slice(0, R2.game.qi + 3).map(q => q.cat.id).join() === G.queue.slice(0, G.qi + 3).map(q => q.cat.id).join(), 'a pick replays the same');
      }
    }
  }
  // the start-with-power-ups house rule: people only, never the daily
  {
    const G1 = makeTable('HBH', 47, { boost: true }).game;
    ok(G1.seats[0].power === 1 && G1.seats[0].chance && G1.seats[1].power === 0 && !G1.seats[1].chance, 'boost: people start with both, computer players do not');
    const G2 = makeTable('HB', 47, { boost: true, mode: 'daily' }).game;
    ok(G2.seats[0].power === 0 && !G2.seats[0].chance, 'boost: not in the daily');
  }
  // in whole games
  let picks = 0, hints = 0;
  for (let k = 0; k < 20; k++) { const g = playTable('HHHBBB', 800 + k); ok(g.result && !g.leaks.length, 'power game ' + k + ' finishes clean'); g.people.forEach(p => { picks += p.picks || 0; hints += p.hints || 0; }); }
  ok(picks > 0 && hints > 0, 'power-ups get used in real games');
  console.log('power-ups in 20 six-seat games:', picks, 'picks,', hints, 'hints');
}

/* ---- full games at 2, 6 and 10 seats ---- */
const tables = { 'HH': 2, 'HHHBBB': 6, 'HHHHBBBBBB': 10, 'HHHHHHHHHH': 10 };
for (const kinds of Object.keys(tables)) {
  for (let k = 0; k < 4; k++) {
    const g = playTable(kinds, 500 + k, { maxMinutes: 120 });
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
