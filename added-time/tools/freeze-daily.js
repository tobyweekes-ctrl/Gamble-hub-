/* Keep days that may already have been played exactly as they were.
   Run: node tools/freeze-daily.js <last day to keep> [git ref, default HEAD]
   It works each day out with the code and data at that git ref, and adds the days it doesn't
   already hold to data/daily-played.js. Days already in the file are never changed. */
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const upto = +process.argv[2], ref = process.argv[3] || 'HEAD';
if (!(upto > 0)) { console.error('usage: node tools/freeze-daily.js <day> [ref]'); process.exit(1); }
const here = path.resolve(__dirname, '..');
const top = cp.execSync('git rev-parse --show-toplevel', { cwd: here }).toString().trim();
const sub = path.relative(top, here);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'at-freeze-'));
cp.execSync(`git archive ${ref} ${sub} | tar -x -C ${tmp}`, { cwd: top });
const old = path.join(tmp, sub);
const data = require(path.join(old, 'data/categories.js'));
const S = require(path.join(old, 'js/logic/schedule.js'));
const file = path.join(here, 'data/daily-played.js');
let have = {};
try { have = require(file).days; } catch (e) { /* first run */ }
const L = { classic: 'c', nobig: 'n', switch: 's', quick: 'q' };
const enc = list => list.map(q => q.cat.id + ':' + L[q.type]).join(' ');
let added = 0;
for (let d = 1; d <= upto; d++) {
  if (have[d]) continue;
  const p = S.dailyPlan(data, d);
  have[d] = { r: enc(p.rounds), x: enc(p.extra.slice(0, 30)) };
  added++;
}
const keys = Object.keys(have).map(Number).sort((a, b) => a - b);
let out = `/* Daily games that may already have been played, kept exactly as they were (made by tools/freeze-daily.js).
   Each day: r = the six rounds, x = the first extra rounds, as id:type (c classic, n no big ones, s switch, q quick).
   Days after the last one here are worked out by js/logic/schedule.js. */
(function (root) {
  const days = {
`;
for (const d of keys) out += `    ${d}: { r: '${have[d].r}',\n         x: '${have[d].x}' },\n`;
out += `  };
  const api = { days, upto: ${keys[keys.length - 1]} };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { root.AT_DATA = root.AT_DATA || {}; root.AT_DATA.PLAYED = api; }
})(typeof window !== 'undefined' ? window : globalThis);
`;
fs.writeFileSync(file, out);
fs.rmSync(tmp, { recursive: true, force: true });
console.log('kept days 1 to', keys[keys.length - 1], '(' + added + ' new) from', ref);
