/* Added Time online server.
   Serves the game's files and runs every online table here, so no phone holds the answers or the clock.
   Run: cd server && npm install && npm start   (PORT, default 8080; SPEED, default 1, only for tests)

   Messages are JSON over one WebSocket per phone (path /ws).
   Phone -> server:
     {t:'create', name}                 open a table; you are its host
     {t:'join', code, name}             take a seat at a table that hasn't started
     {t:'rejoin', code, token}          come back to your seat (after a refresh or a dropped signal)
     {t:'start', sports}                host only, 2 to 10 people seated
     {t:'act', id, action, args}        any game action (submit, useVar, varVote, ...), for your own seat only
     {t:'leave'}
   Server -> phone:
     {t:'joined', code, seat, token}    keep the token: it is how you get your seat back
     {t:'lobby', code, players:[names], host}
     {t:'msg', m}                       the room's own message for your seat (sync / ev / tension), unchanged
     {t:'ack', id, r}                   the result of an action
     {t:'error', why}
   Everything a seat sees is filtered by room.js exactly as on one phone; nothing else is ever sent. */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { WebSocketServer } = require('ws');
const { Room } = require('../js/logic/room.js');
const data = require('../data/categories.js');
const CH = require('../data/characters.js');
const S = require('../js/logic/schedule.js');

const ROOT = path.join(__dirname, '..');
const ENV = { data, characters: CH.CHARACTERS, sub: CH.SUB };
const MAX_SEATS = 10, MAX_TABLES = 500, MAX_MSG = 16 * 1024, RATE = 40;   // RATE: messages a second per phone
const CODE_LETTERS = 'BCDFGHJKLMNPQRSTVWXZ';                                // no vowels: no rude codes, no 0/O mix-ups
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json' };
const SERVED = /^\/(index\.html|css\/[\w.-]+|js\/(logic|view)\/[\w.-]+|data\/[\w.-]+\.js|fonts\/[\w.-]+)$/;

function cleanName(n) { return String(n || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 16) || 'Player'; }

function createServer(opts) {
  opts = opts || {};
  const speed = +opts.speed || 1;
  const tables = new Map();

  const server = http.createServer((req, res) => {
    let p = decodeURIComponent((req.url || '/').split('?')[0]);
    if (p === '/') p = '/index.html';
    if (p === '/health') { res.writeHead(200, { 'content-type': 'text/plain' }); res.end('ok ' + tables.size); return; }
    if (!SERVED.test(p)) { res.writeHead(404); res.end(); return; }
    fs.readFile(path.join(ROOT, p), (err, buf) => {
      if (err) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-cache' });
      res.end(buf);
    });
  });

  const wss = new WebSocketServer({ server, path: '/ws', maxPayload: MAX_MSG });
  const send = (ws, m) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); };

  function newCode() {
    for (let k = 0; k < 50; k++) {
      let c = ''; for (let i = 0; i < 4; i++) c += CODE_LETTERS[crypto.randomInt(CODE_LETTERS.length)];
      if (!tables.has(c)) return c;
    }
    return null;
  }
  function lobby(t) {
    const m = { t: 'lobby', code: t.code, players: t.players.map(p => p.name), host: t.host, started: !!t.room };
    t.players.forEach(p => send(p.ws, m));
  }
  function closeTable(t) { if (t.timer) clearInterval(t.timer); tables.delete(t.code); }

  function start(t, sports) {
    const today = new Date();
    const cfg = { seats: t.players.map(p => ({ kind: 'human', name: p.name })), mode: 'party', seed: crypto.randomInt(1, 2 ** 31),
      day: S.dayNumber(today), date: S.dateKey(today), sports: Array.isArray(sports) ? sports.filter(x => typeof x === 'string').slice(0, 20) : null };
    let room;
    try { room = new Room(cfg, ENV); } catch (e) { return 'nosports'; }
    t.room = room;
    t.players.forEach((p, seat) => room.connect(seat, msg => send(p.ws, { t: 'msg', m: msg })));
    room.start();
    let last = Date.now();
    t.timer = setInterval(() => {
      const now = Date.now(); room.advance(Math.min(0.25, (now - last) / 1000) * speed); last = now;
      if (room.game.phase === 'over' && !t.overAt) t.overAt = now;
      if (t.overAt && now - t.overAt > 10 * 60 * 1000) closeTable(t);          // keep the result up for ten minutes
    }, Math.round(1000 / 30 / Math.min(speed, 4)));
    lobby(t);
    return null;
  }

  wss.on('connection', ws => {
    let me = null, count = 0, windowStart = Date.now();   // me: {table, seat}
    ws.on('message', raw => {
      const now = Date.now(); if (now - windowStart > 1000) { windowStart = now; count = 0; }
      if (++count > RATE) return;                                          // too chatty: drop it
      let m; try { m = JSON.parse(raw); } catch (e) { return; }
      if (!m || typeof m !== 'object') return;
      const t = me && tables.get(me.table);
      switch (m.t) {
        case 'create': {
          if (me) return send(ws, { t: 'error', why: 'seated' });
          if (tables.size >= MAX_TABLES) return send(ws, { t: 'error', why: 'full' });
          const code = newCode(); if (!code) return send(ws, { t: 'error', why: 'full' });
          const token = crypto.randomBytes(12).toString('hex');
          tables.set(code, { code, host: 0, players: [{ name: cleanName(m.name), token, ws }], room: null });
          me = { table: code, seat: 0 };
          send(ws, { t: 'joined', code, seat: 0, token }); lobby(tables.get(code));
          return;
        }
        case 'join': {
          if (me) return send(ws, { t: 'error', why: 'seated' });
          const tj = tables.get(String(m.code || '').toUpperCase());
          if (!tj) return send(ws, { t: 'error', why: 'nocode' });
          if (tj.room) return send(ws, { t: 'error', why: 'started' });
          if (tj.players.length >= MAX_SEATS) return send(ws, { t: 'error', why: 'tablefull' });
          // no two seats share a name
          let name = cleanName(m.name), k = 2; const base = name;
          while (tj.players.some(p => p.name.toLowerCase() === name.toLowerCase())) name = base.slice(0, 14) + ' ' + k++;
          const token = crypto.randomBytes(12).toString('hex');
          tj.players.push({ name, token, ws });
          me = { table: tj.code, seat: tj.players.length - 1 };
          send(ws, { t: 'joined', code: tj.code, seat: me.seat, token }); lobby(tj);
          return;
        }
        case 'rejoin': {
          const tr = tables.get(String(m.code || '').toUpperCase());
          const seat = tr ? tr.players.findIndex(p => p.token === m.token) : -1;
          if (seat < 0) return send(ws, { t: 'error', why: 'nocode' });
          const p = tr.players[seat];
          if (p.ws && p.ws !== ws) { try { p.ws.close(); } catch (e) { /* already gone */ } }
          p.ws = ws; me = { table: tr.code, seat };
          send(ws, { t: 'joined', code: tr.code, seat, token: p.token });
          if (tr.room) {
            tr.room.disconnect(seat);
            tr.room.connect(seat, msg => send(ws, { t: 'msg', m: msg }));      // connect sends a full sync
            tr.room.act(seat, 'setStatus', ['here']);
          }
          lobby(tr);
          return;
        }
        case 'start': {
          if (!t || me.seat !== t.host || t.room) return send(ws, { t: 'error', why: 'nothost' });
          if (t.players.length < 2) return send(ws, { t: 'error', why: 'needtwo' });
          const why = start(t, m.sports); if (why) send(ws, { t: 'error', why });
          return;
        }
        case 'act': {
          if (!t || !t.room) return send(ws, { t: 'error', why: 'notstarted' });
          if (m.action === 'setStatus') return;                               // the server decides who is here
          const r = t.room.act(me.seat, String(m.action), Array.isArray(m.args) ? m.args : []);
          send(ws, { t: 'ack', id: m.id, r });
          return;
        }
        case 'leave': gone(true); return;
      }
    });
    function gone(leaving) {
      const t = me && tables.get(me.table); if (!t) { me = null; return; }
      const p = t.players[me.seat];
      if (!t.room) {                       // not started: give the seat up
        t.players.splice(me.seat, 1);
        if (!t.players.length) closeTable(t);
        else { t.players.forEach((q, i) => { if (q.ws && q.ws._seatFix) q.ws._seatFix(i); }); t.host = 0; lobby(t); }
      } else if (p && p.ws === ws) {       // mid-game: the Sub keeps their seat warm until they rejoin
        p.ws = null; t.room.disconnect(me.seat); t.room.act(me.seat, 'setStatus', ['away']);
        if (t.players.every(q => !q.ws)) closeTable(t);
      }
      if (leaving) me = null;
    }
    ws._seatFix = seat => { if (me) me.seat = seat; send(ws, { t: 'joined', code: me.table, seat, token: tables.get(me.table).players[seat].token }); };
    ws.on('close', () => gone(false));
  });

  return { server, wss, tables, listen: (port, cb) => server.listen(port, cb), close: cb => { for (const t of tables.values()) closeTable(t); wss.close(); server.close(cb); } };
}

if (require.main === module) {
  const port = +process.env.PORT || 8080;
  createServer({ speed: +process.env.SPEED || 1 }).listen(port, () => console.log('Added Time on http://localhost:' + port));
}
module.exports = { createServer };
