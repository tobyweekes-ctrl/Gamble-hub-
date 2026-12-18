/* Writes data/public.js: what the page needs to know about the sports (names, which are niche, how many topics),
   and how many topics a table of each size needs, without a single answer in it. The answers never leave the server.
   Run: node tools/public-data.js   (the Cloudflare build runs it too) */
const fs = require('fs');
const path = require('path');
const data = require('../data/categories.js');
const S = require('../js/logic/schedule.js');
const E = require('../js/logic/engine.js');

const counts = S.sportCounts(data);
const out = `/* Made by tools/public-data.js: sports and how many topics each has. No answers here. */
(function (root) {
  root.AT_PUBLIC = ${JSON.stringify({ SPORTS: data.SPORTS, COUNTS: counts, MIN_SEATS: E.MIN_SEATS, MAX_SEATS: E.MAX_SEATS,
    NEED: Array.from({ length: E.MAX_SEATS + 1 }, (x, n) => (n >= E.MIN_SEATS ? E.categoriesNeeded(n) : 0)) })};
})(typeof window !== 'undefined' ? window : globalThis);
`;
const file = path.join(__dirname, '..', 'data', 'public.js');
if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== out) { fs.writeFileSync(file, out); console.log('wrote data/public.js'); }
module.exports = { out };
