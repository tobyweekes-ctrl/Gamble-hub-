// Packs cloud/public into one module, so the Worker can serve the page itself
// (used when the deploy can't use Cloudflare's separate static-file upload).
// Run after build.js:  node build.js && node pack.js && npx wrangler deploy -c wrangler.packed.jsonc
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const PUB = path.join(__dirname, 'public');
const TYPES = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', woff2: 'font/woff2', png: 'image/png', jpg: 'image/jpeg',
  txt: 'text/plain; charset=utf-8', xml: 'application/xml; charset=utf-8' };
const BINARY = t => t.startsWith('font') || t.startsWith('image');
const headers = {};
for (const line of fs.readFileSync(path.join(PUB, '_headers'), 'utf8').split('\n')) {
  const m = line.match(/^\s+([\w-]+):\s*(.+)$/);
  if (m) headers[m[1]] = m[2];
}
const files = {};
(function walk(dir) {
  for (const f of fs.readdirSync(dir)) {
    const full = path.join(dir, f);
    if (fs.statSync(full).isDirectory()) { walk(full); continue; }
    if (f === '_headers') continue;
    const ext = f.split('.').pop(), type = TYPES[ext];
    if (!type) throw new Error('No type for ' + f);
    const buf = fs.readFileSync(full);
    const rel = '/' + path.relative(PUB, full).split(path.sep).join('/');
    files[rel] = { type, etag: '"' + crypto.createHash('sha1').update(buf).digest('hex').slice(0, 16) + '"',
      b64: BINARY(type) ? buf.toString('base64') : null, text: BINARY(type) ? null : buf.toString('utf8') };
  }
})(PUB);
fs.writeFileSync(path.join(__dirname, 'packed.gen.js'),
  '// made by pack.js; do not edit\nexport const HEADERS = ' + JSON.stringify(headers) + ';\nexport const FILES = ' + JSON.stringify(files) + ';\n');
console.log('packed', Object.keys(files).length, 'files');
