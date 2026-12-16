// Loads vendored Matter.js + src/sim.js + src/scenes.js into a sandbox so the
// exact game simulation can be run headless in Node.
const fs = require('fs'), vm = require('vm'), path = require('path');
const ctx = { console };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '../src/vendor/matter.min.js'), 'utf8'), ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '../src/sim.js'), 'utf8') + '\n' +
  fs.readFileSync(path.join(__dirname, '../src/scenes.js'), 'utf8') +
  '\n;this.Sim=Sim;this.SCENES=SCENES;this.simulateNudge=simulateNudge;this.TUNE=TUNE;this.medalFor=medalFor;this.TYPES=TYPES;this.SCHEDULE=typeof SCHEDULE!=="undefined"?SCHEDULE:null;', ctx);
module.exports = ctx;
