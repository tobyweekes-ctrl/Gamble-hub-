/* Added Time on Cloudflare.
   - The page: static files (cloud/public, made by build.js).
   - /api/rooms, /api/quick, /api/create, /api/daily, /api/local: the room list (one HubDO) hands out codes.
   - /ws/<code>: a WebSocket to that table's own TableDO, which runs server/core.js: lobby, game, Sub, reactions, rematch.
   A table only keeps its clock running while someone is connected and the game is on; otherwise it sleeps (no cost)
   and closes itself (storage wiped) once nobody is coming back. */
import { DurableObject } from 'cloudflare:workers';
import core from '../server/core.js';
import data from '../data/categories.js';
import CH from '../data/characters.js';

const { Table, Hub } = core;
const ENV = { data, characters: CH.CHARACTERS, sub: CH.SUB };
const CODE = /^[BCDFGHJKLMNPQRSTVWXZ]{4}$/, DAILY = /^d[0-9a-f]{24}$/;
const MAX_MSG = 16 * 1024, RATE = 40, TICK_MS = 50, MAX_SOCKETS = 30, SAVE_EVERY = 3000;

const hex = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, '0')).join('');
function randInt(n) { const a = new Uint32Array(1); const lim = Math.floor(0x100000000 / n) * n; do crypto.getRandomValues(a); while (a[0] >= lim); return a[0] % n; }
const json = (o, status) => new Response(JSON.stringify(o), { status: status || 200, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
// an address is only ever kept hashed, and salted with what it's for (a table's code, or the room list), so the same
// address can't be matched up across tables; it goes when the table goes
async function hashIp(ip, salt) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('added-time:' + salt + ':' + ip));
  return [...new Uint8Array(d)].slice(0, 8).map(b => b.toString(16).padStart(2, '0')).join('');
}
async function readJson(req) {
  if (+(req.headers.get('content-length') || 0) > 2048 || !req.body) return {};      // never read a large body
  const rd = req.body.getReader(), parts = [];
  let size = 0;
  for (;;) {
    const { done, value } = await rd.read();
    if (done) break;
    size += value.length;
    if (size > 2048) { rd.cancel().catch(() => {}); return {}; }
    parts.push(value);
  }
  const t = new TextDecoder().decode(parts.length === 1 ? parts[0] : new Uint8Array(parts.flatMap(p => [...p])));
  try { const o = JSON.parse(t || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; }
}

// One address can only ask so often (the Rate Limiting binding, per Cloudflare location): enough for a household
// on one wifi, nowhere near enough to flood the tables. A limiter that isn't there or fails lets the request through.
async function tooMany(rl, ip) {
  if (!rl || !ip) return false;
  try { return !(await rl.limit({ key: ip })).success; } catch (e) { return false; }
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), p = url.pathname;
    const ip = req.headers.get('CF-Connecting-IP') || '';
    if ((p.startsWith('/api/') || p.startsWith('/ws/')) && await tooMany(p.startsWith('/ws/') ? env.RL_WS : env.RL_API, ip)) {
      return p.startsWith('/ws/') ? new Response('Slow down', { status: 429 }) : json({ error: 'busy' }, 429);
    }
    const hub = env.HUB.getByName('hub');
    if (p.startsWith('/api/')) {
      if (p === '/api/rooms' && req.method === 'GET') return json({ rooms: await hub.list() });
      if (req.method !== 'POST') return json({ error: 'method' }, 405);
      // only from our own page
      const origin = req.headers.get('Origin');
      if (origin && origin !== url.origin) return json({ error: 'origin' }, 403);
      const b = await readJson(req), who = await hashIp(ip, 'hub');
      let r;
      if (p === '/api/quick') r = await hub.quick(String(b.size || ''), who);
      else if (p === '/api/create') r = await hub.create({ max: b.max, open: b.open !== false }, who);
      else if (p === '/api/daily') r = (await hub.allow(who, 'daily')) ? { code: 'd' + hex(12), init: { kind: 'daily', max: 6 } } : { error: 'busy' };
      else if (p === '/api/local') r = (await hub.allow(who, 'local')) ? { code: 'd' + hex(12), init: { kind: 'local', max: 10 } } : { error: 'busy' };
      else return json({ error: 'nothing' }, 404);
      if (r.error) return json({ error: r.error }, r.error === 'busy' ? 429 : 503);
      if (r.init) await env.TABLE.getByName(r.code).init(Object.assign({ code: r.code }, r.init));
      return json({ code: r.code });
    }
    if (p.startsWith('/ws/')) {
      if (req.headers.get('Upgrade') !== 'websocket') return new Response('Expected a WebSocket', { status: 426 });
      const origin = req.headers.get('Origin');
      if (origin && origin !== url.origin) return new Response('Not from here', { status: 403 });
      let code = p.slice(4);
      if (code.length === 4) code = code.toUpperCase();
      if (!CODE.test(code) && !DAILY.test(code)) return new Response('No such table', { status: 404 });
      const fwd = new Request(req, { headers: new Headers(req.headers) });
      fwd.headers.set('x-at-who', await hashIp(ip, code));
      fwd.headers.set('x-at-code', code);
      return env.TABLE.getByName(code).fetch(fwd);
    }
    return env.ASSETS.fetch(req);
  }
};

/* ================= one table ================= */
export class TableDO extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.socks = new Map();            // cid -> WebSocket (rebuilt after a sleep)
    this.rate = new Map();
    this.timer = null; this.last = 0; this.lastSave = 0; this.saveTimer = null; this.alarmAt = undefined;
    for (const ws of ctx.getWebSockets()) { const a = ws.deserializeAttachment(); if (a && a.cid) this.socks.set(a.cid, ws); }
    // FAST (tests only, set by wrangler dev --var): everything runs that many times quicker
    this.fast = Math.min(20, Math.max(1, +env.FAST || 1));
    this.core = new Table(this.io(), Object.assign({ speed: this.fast }, ENV));
    ctx.blockConcurrencyWhile(async () => {
      const saved = await ctx.storage.get('state');
      if (saved && saved.s) this.core.load(saved, [...this.socks.keys()]);
    });
  }

  io() {
    return {
      send: (cid, m) => { const ws = this.socks.get(cid); if (ws) { try { ws.send(JSON.stringify(m)); } catch (e) { /* closing */ } } },
      drop: cid => { const ws = this.socks.get(cid); this.socks.delete(cid); if (ws) { try { ws.close(4000, 'bye'); } catch (e) { /* gone */ } } },
      ticking: on => {
        if (on && !this.timer) { this.last = Date.now(); this.timer = setInterval(() => { const n = Date.now(); this.guard(() => this.core.tick((n - this.last) / 1000 * this.fast)); this.last = n; }, TICK_MS); }
        if (!on && this.timer) { clearInterval(this.timer); this.timer = null; this.save(true); }
      },
      alarm: at => {
        if (at != null) at = Math.max(at, Date.now() + 100);      // never in the past (it might not fire)
        if (at === this.alarmAt && !this.inAlarm) return;
        this.alarmAt = at;
        (at == null ? this.ctx.storage.deleteAlarm() : this.ctx.storage.setAlarm(at)).catch(() => {});
      },
      save: force => this.save(force),
      report: info => { const code = this.core.s && this.core.s.code; if (code && CODE.test(code)) this.env.HUB.getByName('hub').report(code, info).catch(() => {}); },
      gone: () => {
        if (this.timer) { clearInterval(this.timer); this.timer = null; }
        clearTimeout(this.saveTimer); this.core.s = null; this.gone = true;
        this.ctx.storage.deleteAlarm().catch(() => {});
        this.ctx.storage.deleteAll().catch(() => {});
      },
      now: () => Date.now(), token: () => hex(16), int: randInt
    };
  }

  /* State is written at once for anything that matters (joins, leaves, phase changes), and at most every few seconds mid-game. */
  save(force) {
    if (this.gone || !this.core.s) return;
    const n = Date.now();
    if (!force && n - this.lastSave < SAVE_EVERY) { if (!this.saveTimer) this.saveTimer = setTimeout(() => { this.saveTimer = null; this.save(true); }, SAVE_EVERY); return; }
    clearTimeout(this.saveTimer); this.saveTimer = null;
    this.lastSave = n;
    this.ctx.storage.put('state', this.core.state()).catch(e => console.log('save failed', String(e)));
  }

  async init(o) {
    if (this.core.s) return false;
    this.gone = false;
    this.core.init(o);
    return true;
  }

  async fetch(req) {
    if (this.socks.size >= MAX_SOCKETS) return new Response('Table busy', { status: 503 });
    const pair = new WebSocketPair(), [client, server] = Object.values(pair);
    const cid = hex(16), who = req.headers.get('x-at-who') || '';
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ cid, who });
    this.socks.set(cid, server);
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, raw) {
    const a = ws.deserializeAttachment() || {};
    if (!a.cid) return;
    if (typeof raw !== 'string' || raw.length > MAX_MSG) { try { ws.close(1009, 'too big'); } catch (e) { /* gone */ } return; }
    const n = Date.now(), r = this.rate.get(a.cid) || { at: n, k: 0 };
    if (n - r.at > 1000) { r.at = n; r.k = 0; }
    this.rate.set(a.cid, r);
    if (++r.k > RATE) return;                                   // too chatty: dropped
    let m; try { m = JSON.parse(raw); } catch (e) { return; }
    if (!this.socks.has(a.cid)) this.socks.set(a.cid, ws);
    if (!this.core.s) { try { ws.send(JSON.stringify({ t: 'error', why: 'nocode' })); } catch (e) { /* gone */ } return; }
    this.guard(() => this.core.message(a.cid, a.who, m));
  }

  // Nothing a phone sends may take the table down: a fault is logged and the table carries on
  guard(fn) { try { fn(); } catch (e) { console.log('table fault', this.core.s && this.core.s.code, String(e && e.stack || e).slice(0, 500)); } }

  async webSocketClose(ws) { this.lost(ws); try { ws.close(); } catch (e) { /* already closed */ } }
  async webSocketError(ws) { this.lost(ws); }
  lost(ws) {
    const a = ws.deserializeAttachment() || {};
    if (!a.cid) return;
    // (after a sleep the closing socket may not be in socks any more: the table still needs to hear it went)
    this.socks.delete(a.cid); this.rate.delete(a.cid);
    if (this.core.s) this.guard(() => this.core.closed(a.cid));
  }

  async alarm() {
    this.alarmAt = undefined; this.inAlarm = true;
    try { if (this.core.s) this.guard(() => this.core.alarm()); } finally { this.inAlarm = false; }
  }
}

/* ================= the room list ================= */
export class HubDO extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    const st = ctx.storage;
    this.hub = new Hub({
      get: c => st.get('r:' + c), put: (c, e) => st.put('r:' + c, e), del: c => st.delete('r:' + c),
      all: async () => [...(await st.list({ prefix: 'r:' })).values()]
    }, { now: () => Date.now(), int: randInt });
    this.counts = new Map();             // who -> {at, n}: a limit on new tables per minute from one address
  }
  allow(who, kind) {
    const k = kind + ':' + who, n = Date.now(), c = this.counts.get(k) || { at: n, n: 0 };
    if (n - c.at > 60000) { c.at = n; c.n = 0; }
    c.n++; this.counts.set(k, c);
    if (this.counts.size > 5000) this.counts.clear();
    return c.n <= (kind === 'quick' ? 30 : kind === 'local' ? 20 : 12);
  }
  async list() { return this.hub.list(); }
  async quick(size, who) { if (!this.allow(who, 'quick')) return { error: 'busy' }; return this.hub.quick(size); }
  async create(o, who) { if (!this.allow(who, 'create')) return { error: 'busy' }; return this.hub.create(o); }
  async report(code, info) { return this.hub.report(code, info); }
}
