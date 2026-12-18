/* Added Time — the Node version of the online server, for playing on your own network and for the tests.
   The real one runs on Cloudflare (cloud/worker.js). Both use the same tables (server/core.js), so they behave the same.
   Run: cd server && npm install && npm start   (PORT, default 8080; SPEED, default 1, only for tests)

   HTTP:  GET  /api/rooms                  the open rooms             -> {rooms:[{code, host, n, max, playing, quick}]}
          POST /api/quick   {size}         a seat at a quick-play table ('2', '3-5', '6-10')   -> {code}
          POST /api/create  {max, open}    a new room you host        -> {code}
          POST /api/daily                  today's game, run here     -> {code}
          POST /api/local                  pass-the-phone or practice, run here   -> {code}
   Then a WebSocket to /ws/<code>, and {t:'join'|'daily'|'rejoin', ...} (see server/core.js). */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { WebSocketServer } = require('ws');
const { Table, Hub } = require('./core.js');
const data = require('../data/categories.js');
const CH = require('../data/characters.js');

const ROOT = path.join(__dirname, '..');
const ENV = { data, characters: CH.CHARACTERS, sub: CH.SUB };
const MAX_MSG = 16 * 1024, RATE = 40, TICK_MS = 50;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json' };
const SERVED = /^\/(index\.html|css\/[\w.-]+|js\/view\/[\w.-]+|js\/logic\/(schedule|minigames)\.js|data\/(public|characters)\.js|fonts\/[\w.-]+|img\/[\w.-]+\.(png|jpg)|robots\.txt|sitemap\.xml)$/;
const NAME_OK = /^([BCDFGHJKLMNPQRSTVWXZ]{4}|d[0-9a-f]{24})$/;

function createServer(opts) {
  opts = opts || {};
  const speed = +opts.speed || 1, t0 = Date.now();
  const now = () => t0 + (Date.now() - t0) * speed;
  const rnd = { token: () => crypto.randomBytes(16).toString('hex'), int: n => crypto.randomInt(n) };

  // the room list, kept in memory here
  const listMap = new Map();
  const hub = new Hub({ get: c => listMap.get(c), put: (c, e) => listMap.set(c, e), del: c => listMap.delete(c), all: () => [...listMap.values()] }, { now, int: rnd.int });

  const tables = new Map();            // code -> {core, timer, alarm}
  const sockets = new Map();           // cid -> ws
  // nothing a phone sends may take the server down: a fault is logged and the table carries on
  const guard = (code, fn) => { try { fn(); } catch (e) { console.log('table fault', code, String(e && e.stack || e).slice(0, 500)); if (opts.onFault) opts.onFault(e); } };
  function makeTable(code) {
    const h = { core: null, timer: null, alarm: null, last: 0 };
    const io = {
      send: (cid, m) => { const ws = sockets.get(cid); if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); },
      drop: cid => { const ws = sockets.get(cid); if (ws) { ws._table = null; try { ws.close(4000); } catch (e) { /* gone */ } } },
      ticking: on => {
        if (on && !h.timer) { h.last = Date.now(); h.timer = setInterval(() => { const n = Date.now(); guard(code, () => h.core.tick((n - h.last) / 1000 * speed)); h.last = n; }, Math.max(8, TICK_MS / Math.min(speed, 6))); }
        if (!on && h.timer) { clearInterval(h.timer); h.timer = null; }
      },
      alarm: at => { clearTimeout(h.alarm); h.alarm = at == null ? null : setTimeout(() => guard(code, () => h.core.alarm()), Math.max(0, (at - now()) / speed)); },
      save: () => {},
      report: info => hub.report(code, info),
      gone: () => { clearInterval(h.timer); clearTimeout(h.alarm); tables.delete(code); },
      now, token: rnd.token, int: rnd.int
    };
    h.core = new Table(io, ENV);
    tables.set(code, h);
    return h;
  }

  async function body(req) {
    let s = ''; for await (const c of req) { s += c; if (s.length > 2048) return {}; }
    try { const o = JSON.parse(s || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; }
  }
  const json = (res, code, o) => { res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(o)); };

  const server = http.createServer(async (req, res) => {
    let p; try { p = decodeURIComponent((req.url || '/').split('?')[0]); } catch (e) { res.writeHead(400); res.end(); return; }
    if (p === '/') p = '/index.html';
    if (p === '/health') { res.writeHead(200, { 'content-type': 'text/plain' }); res.end('ok ' + tables.size); return; }
    if (p.startsWith('/api/')) {
      if (p === '/api/rooms' && req.method === 'GET') return json(res, 200, { rooms: await hub.list() });
      if (req.method !== 'POST') return json(res, 405, { error: 'method' });
      const b = await body(req);
      let r;
      if (p === '/api/quick') r = await hub.quick(b.size);
      else if (p === '/api/create') r = await hub.create({ max: b.max, open: b.open });
      else if (p === '/api/daily') r = { code: 'd' + crypto.randomBytes(12).toString('hex'), init: { kind: 'daily', max: 6 } };
      else if (p === '/api/local') r = { code: 'd' + crypto.randomBytes(12).toString('hex'), init: { kind: 'local', max: 10 } };
      else return json(res, 404, { error: 'nothing' });
      if (r.error) return json(res, 503, { error: r.error });
      if (r.init) makeTable(r.code).core.init(Object.assign({ code: r.code }, r.init));
      return json(res, 200, { code: r.code });
    }
    if (!SERVED.test(p)) { res.writeHead(404); res.end(); return; }
    fs.readFile(path.join(ROOT, p), (err, buf) => {
      if (err) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-cache' });
      res.end(buf);
    });
  });

  const wss = new WebSocketServer({ noServer: true, maxPayload: MAX_MSG });
  server.on('upgrade', (req, sock, head) => {
    const m = /^\/ws\/([A-Za-z0-9]+)$/.exec((req.url || '').split('?')[0]);
    const code = m && (m[1].length === 4 ? m[1].toUpperCase() : m[1]);
    if (!code || !NAME_OK.test(code)) { sock.destroy(); return; }
    wss.handleUpgrade(req, sock, head, ws => {
      const cid = rnd.token(); sockets.set(cid, ws); ws._table = code;
      const ip = crypto.createHash('sha256').update(String(req.socket.remoteAddress || '')).digest('hex').slice(0, 16);
      let count = 0, windowStart = Date.now();
      ws.on('message', raw => {
        const n = Date.now(); if (n - windowStart > 1000) { windowStart = n; count = 0; }
        if (++count > RATE) return;
        let msg; try { msg = JSON.parse(raw); } catch (e) { return; }
        const t = tables.get(ws._table);
        if (!t) { ws.send(JSON.stringify({ t: 'error', why: 'nocode' })); return; }
        guard(ws._table, () => t.core.message(cid, ip, msg));
      });
      ws.on('error', () => { try { ws.terminate(); } catch (e) { /* gone */ } });     // a message too big, a broken frame: that connection goes, nothing else
      ws.on('close', () => { sockets.delete(cid); const t = ws._table && tables.get(ws._table); if (t) guard(ws._table, () => t.core.closed(cid)); });
    });
  });

  return {
    server, tables, hub, listen: (port, cb) => server.listen(port, cb),
    close: cb => { for (const t of tables.values()) { clearInterval(t.timer); clearTimeout(t.alarm); } for (const ws of wss.clients) ws.terminate(); wss.close(); server.close(cb); }
  };
}

if (require.main === module) {
  const port = +process.env.PORT || 8080;
  createServer({ speed: +process.env.SPEED || 1 }).listen(port, () => console.log('Added Time on http://localhost:' + port));
}
module.exports = { createServer };
