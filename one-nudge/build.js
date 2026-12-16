// Builds the single self-contained one-nudge/index.html from src/.
const fs = require('fs'), path = require('path');
const src = (f) => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');
let html = src('template.html');
const parts = { '/*CSS*/': src('style.css'), '/*MATTER*/': src('vendor/matter.min.js'), '/*SIM*/': src('sim.js') + '\n' + src('scenes.js'), '/*GAME*/': src('game.js') };
for (const [k, v] of Object.entries(parts)) html = html.replace(k, () => v);
fs.writeFileSync(path.join(__dirname, 'index.html'), html);
console.log('built index.html', (html.length / 1024).toFixed(0) + ' KB');
