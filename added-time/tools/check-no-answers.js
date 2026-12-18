/* Checks that no answer reaches the browser: scans every file the site serves (cloud/public, made by cloud/build.js)
   for the answers of every topic. Short or everyday words (a number, "Wales") can turn up for other reasons, so
   names under 7 letters are left out, and a few hits that are only names in jokes are listed for a person to check.
   Run: node cloud/build.js && node tools/check-no-answers.js */
const fs = require('fs'), path = require('path');
const data = require('../data/categories.js');
const PUB = path.join(__dirname, '..', 'cloud', 'public');
const files = [];
(function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (/\.(js|html|css|txt|xml|json|webmanifest)$/.test(f) || f === '_headers') files.push(p); } })(PUB);
const text = files.map(f => [path.relative(PUB, f), fs.readFileSync(f, 'utf8')]);
const hits = {};
let names = 0;
for (const c of data.CATEGORIES) for (const a of c.answers) for (const n of a.split('|').filter(x => !x.startsWith('!'))) {
  const t = n.trim(); if (t.length < 7) continue; names++;
  for (const [f, body] of text) if (body.includes(t)) (hits[f] = hits[f] || new Set()).add(t);
}
let topics = 0;
for (const c of data.CATEGORIES) for (const [f, body] of text) if (body.includes(c.answers.slice(0, 3).map(a => JSON.stringify(a)).join(','))) { topics++; console.log('A WHOLE LIST in', f, c.id); }
console.log(files.length + ' files, ' + names + ' answer names checked');
for (const f in hits) console.log(f + ': ' + hits[f].size + ' names — ' + [...hits[f]].slice(0, 12).join(', '));
if (topics) process.exit(1);
