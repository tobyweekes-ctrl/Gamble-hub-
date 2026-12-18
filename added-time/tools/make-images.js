/* Draws the share picture (img/share.jpg, 1200 x 630, shown when the link is posted) and the icons
   (img/icon-192.png, img/icon-512.png, img/favicon.png) with the game's own drawing code and type: the toy table,
   the figures, the slab title. Needs the Node server's packages (cd server && npm install) and Playwright.
   Run: node tools/make-images.js */
const path = require('path');
const { chromium } = require('playwright');
const { createServer } = require('../server/server.js');
const OUT = path.join(__dirname, '..', 'img');

(async () => {
  const srv = createServer(); await new Promise(r => srv.listen(0, r));
  const base = 'http://localhost:' + srv.server.address().port;
  const br = await chromium.launch();
  const pg = await (await br.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })).newPage();
  await pg.goto(base + '/');
  await pg.waitForFunction(() => window.AT && window.AT.Scene && document.fonts.status === 'loaded');
  await pg.evaluate(async () => {
    await document.fonts.load('400 120px "Alfa Slab One"'); await document.fonts.load('600 30px "Archivo Narrow"');
    const AT = window.AT, CH = window.AT_CHARACTERS;
    const wrap = document.createElement('div');
    wrap.id = 'share';
    wrap.innerHTML = `
      <canvas id="shareCv"></canvas>
      <div class="card">
        <p class="mk">Clockwork table game</p>
        <h1>Added<br>Time</h1>
        <p class="tg">Name one. Pass it on.<br>Don't be holding it when he blows.</p>
        <p class="ft">Sports quiz · daily game · online for 2 to 10</p>
      </div>`;
    const css = document.createElement('style');
    css.textContent = `
      #share { position: fixed; inset: 0; z-index: 99; background: #231a14 repeating-linear-gradient(90deg, rgba(0,0,0,.18) 0 2px, transparent 2px 46px); }
      #shareCv { position: absolute; right: 0; top: 0; width: 700px; height: 630px; }
      #share .card { position: absolute; left: 48px; top: 70px; width: 520px; padding: 30px 34px 26px; background: #efe3c6; border: 4px solid #2a2118; box-shadow: 10px 10px 0 #120c08;
        background-image: radial-gradient(rgba(42,33,24,.08) 0.7px, transparent 0.8px); background-size: 4px 4px; font-family: 'Archivo Narrow', sans-serif; color: #2a2118; }
      #share .mk { margin: 0; font: 700 20px 'Archivo Narrow'; letter-spacing: .16em; text-transform: uppercase; color: #a8342b; }
      #share h1 { margin: 18px 0 14px; font: 400 128px/0.86 'Alfa Slab One'; color: #a8342b; text-shadow: 5px 5px 0 #2a2118; transform: rotate(-2deg); transform-origin: left; }
      #share .tg { margin: 0 0 18px; font: 600 30px/1.2 'Archivo Narrow'; }
      #share .ft { margin: 0; padding-top: 12px; border-top: 3px solid #2a2118; font: 700 21px 'Archivo Narrow'; color: #5e4d38; }`;
    document.head.appendChild(css); document.body.appendChild(wrap);
    const sc = new AT.Scene(document.getElementById('shareCv'), { lid: true });
    sc.setPlayers([{ human: true }].concat(CH.CHARACTERS.slice(0, 5).map(c => ({ ch: c }))), 0);
    sc.changeSport('football', true);
    sc.setHolder(2);
    for (let i = 0; i < 90; i++) sc.frame(1 / 30, 0.55);
    window.__shareScene = sc;
  });
  await pg.waitForTimeout(300);
  await pg.screenshot({ path: path.join(OUT, 'share.jpg'), type: 'jpeg', quality: 82 });   // a JPEG: link previews want it small

  // the icon: the title's slab letters, AT, on the cream of the box
  for (const [size, name] of [[512, 'icon-512.png'], [192, 'icon-192.png'], [48, 'favicon.png']]) {
    await pg.setViewportSize({ width: size, height: size });
    await pg.evaluate(size => {
      document.getElementById('share') && document.getElementById('share').remove();
      let el = document.getElementById('iconCv');
      if (!el) { el = document.createElement('canvas'); el.id = 'iconCv'; el.style.cssText = 'position:fixed;left:0;top:0;z-index:100'; document.body.appendChild(el); }
      el.width = size; el.height = size; el.style.width = size + 'px'; el.style.height = size + 'px';
      const c = el.getContext('2d'), k = size / 64;
      c.save(); c.scale(k, k);
      c.fillStyle = '#efe3c6'; c.fillRect(0, 0, 64, 64);
      c.strokeStyle = '#2a2118'; c.lineWidth = 4; c.strokeRect(2, 2, 60, 60);
      c.font = '400 33px "Alfa Slab One"'; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
      c.translate(32, 44); c.rotate(-0.05);
      c.fillStyle = '#2a2118'; c.fillText('AT', 2, 2);
      c.fillStyle = '#a8342b'; c.fillText('AT', 0, 0);
      c.restore();
    }, size);
    await (await pg.$('#iconCv')).screenshot({ path: path.join(OUT, name) });
  }
  await br.close(); srv.close();
  console.log('wrote img/share.jpg, img/icon-512.png, img/icon-192.png, img/favicon.png');
})();
