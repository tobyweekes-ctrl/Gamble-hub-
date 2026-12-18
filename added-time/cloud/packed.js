// Worker entry that serves the page from packed.gen.js instead of the ASSETS binding.
import app, { TableDO, HubDO } from './worker.js';
import { FILES, HEADERS } from './packed.gen.js';
export { TableDO, HubDO };

const bytes = {};
function body(f, p) {
  if (f.text != null) return f.text;
  return bytes[p] || (bytes[p] = Uint8Array.from(atob(f.b64), c => c.charCodeAt(0)));
}
const ASSETS = {
  async fetch(req) {
    let p = new URL(req.url).pathname;
    if (p.endsWith('/')) p += 'index.html';
    const f = FILES[p];
    if (!f || (req.method !== 'GET' && req.method !== 'HEAD')) return new Response('Not found', { status: 404, headers: HEADERS });
    const h = new Headers(HEADERS);
    h.set('Content-Type', f.type);
    h.set('ETag', f.etag);
    // a file asked for by version (?v=35) never changes, so the browser keeps it; fonts change seldom; the page itself is always checked
    const url = new URL(req.url);
    if (url.searchParams.has('v')) h.set('Cache-Control', 'public, max-age=31536000, immutable');
    else if (p.startsWith('/fonts/') || p.startsWith('/img/')) h.set('Cache-Control', 'public, max-age=604800');
    if (req.headers.get('If-None-Match') === f.etag) return new Response(null, { status: 304, headers: h });
    return new Response(req.method === 'HEAD' ? null : body(f, p), { headers: h });
  }
};

export default {
  fetch(req, env, ctx) { return app.fetch(req, Object.assign({}, env, { ASSETS }), ctx); }
};
