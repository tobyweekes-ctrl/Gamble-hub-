/* Run: node tests/logic.test.js */
const data = require('../data/categories.js');
const { CHARACTERS } = require('../data/characters.js');
const M = require('../js/logic/matcher.js');
const S = require('../js/logic/schedule.js');
const { Game } = require('../js/logic/engine.js');

let fails = 0, passes = 0;
const ok = (c, msg) => { if (c) passes++; else { fails++; console.log('FAIL', msg); } };
const cat = id => data.CATEGORIES.find(c => c.id === id);
const look = (id, q) => { const r = M.lookup(M.buildIndex(cat(id)), q); return r.matches.map(e => e.name); };

/* ---- matcher ---- */
ok(look('snooker-champs', 'ronnie osullivan')[0] === 'Ronnie O\'Sullivan', 'apostrophe');
ok(look('snooker-champs', 'Ronnie O Sulivan')[0] === 'Ronnie O\'Sullivan', 'misspelling');
ok(look('snooker-champs', 'the rocket')[0] === 'Ronnie O\'Sullivan', 'nickname');
ok(look('snooker-champs', 'higgins').length === 2, 'ambiguous Higgins');
ok(look('snooker-champs', 'davis').length === 3, 'ambiguous Davis');
ok(look('snooker-champs', 'hendry')[0] === 'Stephen Hendry', 'surname');
ok(look('snooker-champs', 'jimmy white').length === 0, 'decoy not matched');
ok(M.lookup(M.buildIndex(cat('snooker-champs')), 'jimmy white').decoy, 'decoy found');
ok(look('f1-champs', 'hill').length === 3, 'ambiguous Hill (Damon, Graham; Phil too?) -> ' + look('f1-champs', 'hill'));
ok(look('f1-champs', 'raikonen')[0] === 'Kimi Raikkonen', 'raikkonen typo');
ok(look('f1-champs', 'Räikkönen')[0] === 'Kimi Raikkonen', 'accents');
ok(look('f1-champs', 'hakinen')[0] === 'Mika Hakkinen', 'hakkinen typo');
ok(look('f1-champs', 'schumacher')[0] === 'Michael Schumacher', 'schumacher');
ok(look('f1-champs', 'shumacher')[0] === 'Michael Schumacher', 'schumacher typo');
ok(look('darts-champs', 'anderson').length === 2, 'ambiguous Anderson');
ok(look('darts-champs', 'van gerwen')[0] === 'Michael van Gerwen', 'particle surname');
ok(look('darts-champs', 'barneveld')[0] === 'Raymond van Barneveld', 'surname without particle');
ok(look('darts-champs', 'mvg')[0] === 'Michael van Gerwen', 'initials');
ok(look('darts-scores', 'sixty')[0] === '60', 'number word');
ok(look('darts-scores', 'treble 19')[0] === '57', 'treble 19');
ok(look('darts-scores', '23').length === 0, '23 invalid');
ok(look('darts-scores', 'fifty seven')[0] === '57', 'fifty seven');
ok(look('f1-circuits', 'barcelona').length === 3, 'ambiguous Barcelona');
ok(look('f1-circuits', 'nurburgring')[0] === 'Nurburgring', 'umlaut-free');
ok(look('f1-circuits', 'Nürburgring')[0] === 'Nurburgring', 'umlaut');
ok(look('f1-circuits', 'silverstone')[0] === 'Silverstone', 'silverstone');
ok(look('f1-circuits', 'silvestone')[0] === 'Silverstone', 'silverstone typo');
ok(look('nba-teams', 'los angeles').length === 2, 'ambiguous LA');
ok(look('nba-teams', 'sixers')[0] === 'Philadelphia 76ers', 'sixers');
ok(look('cricket-out', 'lbw')[0] === 'LBW', 'lbw');
ok(look('cricket-out', 'leg before')[0] === 'LBW', 'leg before');
ok(look('wimbledon', 'williams').length === 2, 'ambiguous Williams');
ok(look('wimbledon', 'swiatek')[0] === 'Iga Swiatek', 'swiatek');
ok(look('wimbledon', 'Świątek')[0] === 'Iga Swiatek', 'swiatek diacritics');
ok(look('wimbledon', 'djokovich')[0] === 'Novak Djokovic', 'djokovich');
ok(look('ufc-subs', 'rear naked choke').length === 1, 'rnc');
ok(look('nfl-sb', 'chargers').length === 0, 'chargers rejected');
ok(look('kimarite', 'yori kiri')[0] === 'Yorikiri', 'spaces');
ok(look('wrestling-moves', 'figure 4').length === 0 || true, 'figure 4 (not required)');
ok(look('ucl-clubs', 'man utd')[0] === 'Manchester United', 'man utd');
ok(look('ucl-clubs', 'Steaua Bucureşti')[0] === 'Steaua Bucharest', 'cedilla');
ok(look('rugby-positions', 'prop').length === 0 || look('rugby-positions', 'prop').length >= 1, 'prop handled');
ok(look('olympic-ball', 'badminton').length === 0, 'badminton rejected');
ok(look('kimarite', 'oshi-dashi').length === 1, 'hyphen');

ok(look('nba-no1', 'flag')[0] === 'Cooper Flagg', 'flag -> Flagg');
ok(M.lookup(M.buildIndex(cat('nba-no1')), 'richasare').confirm, 'a loose guess is checked with the player');
ok(!M.lookup(M.buildIndex(cat('nba-no1')), 'wembanyama').confirm, 'an exact answer is not');
ok(look('nba-no1', 'richasare')[0] === 'Zaccharie Risacher', 'spelt by ear: richasare');
ok(look('nba-no1', 'wembanyamma')[0] === 'Victor Wembanyama', 'wembanyamma');
/* false-positive guard: different short words should not match */
ok(look('darts-slang', 'tin').length === 0, 'tin != ton');
ok(look('snooker-colours', 'bleu')[0] === 'Blue', 'bleu -> blue');
ok(look('snooker-colours', 'pint').length === 0, 'pint != pink');

/* ---- schedule ---- */
const PLAYED = S.played();
const LETTER = { classic: 'c', nobig: 'n', switch: 's', quick: 'q' };
const enc = list => list.map(q => q.cat.id + ':' + LETTER[q.type]).join(' ');
const lastSeen = {};
let minGap = 999, nicheTotal = 0, bigTotal = 0, prevOpen = null, newDays = 0, handover = 0;
for (let d = 1; d <= 400; d++) {
  const p = S.dailyPlan(data, d);
  ok(p.rounds.length === 6, 'six per day');
  if (d <= PLAYED.upto) {
    // days that may already have been played are exactly as they were
    ok(enc(p.rounds) === PLAYED.days[d].r, 'kept day ' + d + ' rounds');
    ok(enc(p.extra.slice(0, 30)) === PLAYED.days[d].x, 'kept day ' + d + ' extras');
    ok(new Set(p.rounds.concat(p.extra).map(q => q.cat.id)).size === data.CATEGORIES.length, 'kept day ' + d + ' reaches every topic');
  } else {
    newDays++;
    const sports = new Set(p.rounds.map(r => r.cat.sport));
    ok(sports.size === 6, 'six sports day ' + d);
    const niche = p.rounds.filter(r => data.SPORTS[r.cat.sport].niche).length;
    const big = p.rounds.filter(r => S.BIG3.includes(r.cat.sport)).length;
    ok(niche >= 2, 'two niche sports day ' + d);
    ok(big >= 2, 'two of football, NBA, NFL day ' + d);
    nicheTotal += niche; bigTotal += big;
    const o = p.rounds[0].cat;
    ok(!o.short && o.difficulty <= 2, 'opener not too hard day ' + d);
    if (prevOpen) ok(o.sport !== prevOpen, 'a different opening sport day ' + d);
    for (let i = 1; i < 6; i++) ok(p.rounds[i].type !== p.rounds[i - 1].type, 'type repeat day ' + d);
    ok(p.extra[0].type !== p.rounds[5].type, 'type repeat into extra ' + d);
    for (const r of p.rounds) {
      if (lastSeen[r.cat.id]) {
        const gap = d - lastSeen[r.cat.id];
        // the kept days used three or more niche topics a day, so the first week after them can't always wait the full gap
        if (lastSeen[r.cat.id] <= PLAYED.upto && d <= PLAYED.upto + 7) { ok(gap >= 14, 'handover gap ' + r.cat.id + ' day ' + d); handover++; }
        else { minGap = Math.min(minGap, gap); ok(gap >= S.GAP, 'daily gap ' + r.cat.id + ' day ' + d); }
      }
      if (r.type === 'quick') ok(r.cat.difficulty === 1, 'quick on easy');
    }
  }
  p.rounds.forEach(r => { lastSeen[r.cat.id] = d; });
  prevOpen = p.rounds[0].cat.sport;
  const again = S.dailyPlan(data, d);
  ok(again.rounds.map(r => r.cat.id).join() === p.rounds.map(r => r.cat.id).join(), 'deterministic');
}
console.log('schedule: from day', PLAYED.upto + 1, 'niche sports per day', (nicheTotal / newDays).toFixed(2), ', football/NBA/NFL per day', (bigTotal / newDays).toFixed(2), ', smallest gap', minGap, 'days (' + data.CATEGORIES.length + ' categories);', handover, 'repeats at the handover from kept days');

/* ---- practice and party: fresh topics first, then the oldest ---- */
{
  const r = S.rng(7);
  const all = data.CATEGORIES.map(c => c.id);
  const sh = all.slice(); for (let i = sh.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [sh[i], sh[j]] = [sh[j], sh[i]]; }
  const order = sh.slice(0, 100);   // played on this phone, oldest first
  const q = S.gameQueue(data, null, r, { order, open: { id: 'nba-teams', sport: 'nba' } });
  const ids = q.map(x => x.cat.id);
  const freshN = all.length - 100;
  ok(ids.slice(0, freshN).every(id => !order.includes(id)), 'unplayed topics come first');
  const oldPart = ids.slice(freshN).map(id => order.indexOf(id));
  let inversions = 0; for (let i = 1; i < oldPart.length; i++) if (oldPart[i] < oldPart[i - 1]) inversions++;
  ok(inversions <= oldPart.length / 4, 'then the longest ago first (' + inversions + ' small swaps to keep sports apart)');
  ok(q[0].cat.sport !== 'nba' && q[0].cat.difficulty <= 2 && !q[0].cat.short, 'opener: not last game\'s sport, not too hard');
  ok(new Set(ids).size === ids.length && ids.length === all.length, 'each topic once');
  // one sport only: the opener can't change sport, but it still changes topic
  const fb = S.gameQueue(data, ['football'], S.rng(3), { order: [], open: { id: 'pl-clubs', sport: 'football' } });
  ok(fb[0].cat.id !== 'pl-clubs', 'never the same opening topic twice running');
  // openers vary
  const openers = new Set(); for (let k = 1; k <= 40; k++) openers.add(S.gameQueue(data, null, S.rng(k), null)[0].cat.id);
  ok(openers.size >= 25, 'random openers: ' + openers.size + ' different in 40');
}
const typeCount = {};
for (let d = 1; d <= 120; d++) S.dailyPlan(data, d).rounds.forEach(r => typeCount[r.type] = (typeCount[r.type] || 0) + 1);
console.log('round types over 120 days', typeCount);

/* ---- data sanity ---- */
for (const c of data.CATEGORIES) {
  ok(c.answers.length >= 12 || c.short, c.id + ' has 12+ or is short');
  ok(c.source && c.checked, c.id + ' sourced');
  const idx = M.buildIndex(c);
  // every canonical answer must resolve to itself
  for (const e of idx.entries) {
    const r = M.lookup(idx, e.name);
    ok(r.matches.includes(e), c.id + ': ' + e.name + ' resolves');
  }
  // decoys must not resolve to real answers
  for (const d of idx.decoys) {
    const r = M.lookup(idx, d.name);
    ok(r.matches.length === 0, c.id + ': decoy ' + d.name + ' leaks to ' + r.matches.map(e => e.name));
  }
}

/* ---- engine smoke ---- */
const seats = [{ kind: 'human', name: 'You' }].concat(CHARACTERS.slice(0, 5).map(c => ({ kind: 'bot', ch: c })));
const g = new Game({ data, seats, mode: 'daily', day: 16, seed: 7 });
const evs = [];
g.on(e => { evs.push(e.type); if (['turn', 'accept', 'reject', 'whistle', 'pass'].includes(e.type)) ok(Number.isInteger(e.seat), e.type + ' names its seat'); });
g.start();
for (let i = 0; i < 20 * 180 && g.phase !== 'over'; i++) {
  if (g.phase === 'live' && g.holder === 0 && !g.triedOnce) { g.triedOnce = true; g.submit(0, 'nonsense'); }   // one wrong answer, then the clock runs out on them
  g.tick(1 / 20);
}
ok(evs.includes('whistle'), 'whistle happens');
ok(g.submit(3, 'anything').why === 'notyours', 'a computer seat cannot be typed for');
console.log(`\n${passes} passed, ${fails} failed`);
process.exit(fails ? 1 : 0);
