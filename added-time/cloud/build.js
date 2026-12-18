/* Puts the page's files in cloud/public for Cloudflare to serve. Only what a phone needs:
   no server code, no tests, no tools, and not the list of days already played. */
const fs = require('fs');
const path = require('path');
require('../tools/public-data.js');

const ROOT = path.join(__dirname, '..'), OUT = path.join(__dirname, 'public');
fs.rmSync(OUT, { recursive: true, force: true });
const copy = (rel) => { const to = path.join(OUT, rel); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(path.join(ROOT, rel), to); };
copy('index.html'); copy('robots.txt'); copy('sitemap.xml');
for (const f of fs.readdirSync(path.join(ROOT, 'img'))) copy('img/' + f);
for (const dir of ['css', 'fonts', 'js/view']) for (const f of fs.readdirSync(path.join(ROOT, dir))) copy(dir + '/' + f);
// of the rules, only the calendar and the swipe games run on the phone; the rest (answers, checking, timer) is server-only
for (const f of ['schedule.js', 'minigames.js']) copy('js/logic/' + f);
// only what the page needs: the answers stay inside the Worker
for (const f of ['public.js', 'characters.js']) copy('data/' + f);

// headers for every file: no framing, no guessing types, scripts and sockets only from here
fs.writeFileSync(path.join(OUT, '_headers'), `/*
  Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Cache-Control: no-cache
`);
console.log('cloud/public ready:', fs.readdirSync(OUT).join(' '));
