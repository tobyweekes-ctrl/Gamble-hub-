/* ==========================================================================
   ONE NUDGE — scenes. Pure data built from the reusable TYPES in sim.js.
   x = centre, b = bottom edge (or y = centre). Each scene also carries its
   secrets, the true "where it stopped" notes, practice routes with hints,
   the best nudge found by the automated sweep, and its medal thresholds.
   ========================================================================== */
'use strict';

/* --------------------------------------------------------------------------
   SCENES — pure data. x = centre, b = bottom edge (or y = centre).
   -------------------------------------------------------------------------- */
function coupeTower(x, b, rows, prefix) {
  const out = []; const cw = 26, ch = 22;
  for (let r = 0; r < rows; r++) {
    const n = rows - r;
    for (let i = 0; i < n; i++) {
      out.push({ id: `${prefix}${r}_${i}`, type: 'coupe', x: x + (i - (n - 1) / 2) * cw, b: b - r * ch, group: prefix });
    }
  }
  return out;
}

const SCENES = {
  wedding: {
    number: 1,
    id: 'wedding',
    difficulty: 'A gentle start',
    // Best nudge found by the automated sweep (tests/explore.js). Shown only the
    // day after, as "yesterday's answer". bestFound is the 100% mark.
    best: { id: 'bottle', angle: 45, power: 0.8 },
    bestFound: 63032,
    routes: [
      { name: 'The fizz', blurb: 'Small, expensive, under pressure.',
        hints: ['Far left, on the drinks table.', 'The vintage fizz.', 'Tip it down and to the right. Firmly.'],
        check: { id: 'bottle', a: [35, 55], p: [0.6, 1] } },
      { name: 'Uncle Clive', blurb: 'Let sleeping uncles lie. Or don\u2019t.',
        hints: ['Left side, under the balloons.', 'Uncle Clive, asleep in his chair.', 'Up and to the right, nearly flat out.'],
        check: { id: 'uncle', a: [306, 318], p: [0.9, 1] } },
      { name: 'The drinks table', blurb: 'Go big. Literally.',
        hints: ['The far left of the marquee.', 'The drinks table itself.', 'Shove it hard to the left.'],
        check: { id: 'drinksTable', a: [145, 175], p: [0.9, 1] } },
    ],

    name: 'The Wedding Reception',
    roof: { eaveY: 205, apexY: 45, apexX: 500 },
    marquee: { value: 10000, label: 'The marquee' },
    objects: [
      { id: 'poleL', type: 'pole', x: 28, b: 600, h: 395 },
      { id: 'poleC', type: 'pole', x: 500, b: 600, h: 555, releasable: true },
      { id: 'poleR', type: 'pole', x: 972, b: 600, h: 395 },

      { id: 'drinksTable', type: 'table', x: 110, b: 600, w: 120, h: 72, label: 'Drinks table' },
      { id: 'candle1', type: 'candle', x: 76, b: 528 },
      { id: 'bottle', type: 'bottle', x: 140, b: 528 },
      { id: 'chair', type: 'chair', x: 222, b: 600 },
      { id: 'uncle', type: 'uncle', x: 228, b: 550 },
      { id: 'balloon1', type: 'balloon', x: 214, y: 334, color: '#ff5d8f', group: 'balloons' },
      { id: 'balloon2', type: 'balloon', x: 250, y: 298, color: '#ffd23f', group: 'balloons' },
      { id: 'balloon3', type: 'balloon', x: 322, y: 352, color: '#33c3c9', group: 'balloons' },
      { id: 'dog', type: 'dog', x: 300, b: 600 },
      { id: 'waiter', type: 'waiter', x: 374, b: 600 },
      { id: 'tray', type: 'tray', x: 320, y: 495 },
      { id: 'flute1', type: 'flute', x: 300, b: 492, group: 'flutes' },
      { id: 'flute2', type: 'flute', x: 320, b: 492, group: 'flutes' },
      { id: 'flute3', type: 'flute', x: 340, b: 492, group: 'flutes' },
      { id: 'spk1', type: 'speaker', x: 452, b: 600, group: 'speakers' },
      { id: 'spk2', type: 'speaker', x: 452, b: 534, group: 'speakers' },
      { id: 'spk3', type: 'speaker', x: 452, b: 468, group: 'speakers' },

      { id: 'cakeTable', type: 'table', x: 590, b: 600, w: 110, h: 72, label: 'Cake table' },
      { id: 'candle2', type: 'candle', x: 546, b: 528 },
      { id: 'cake', type: 'cake', x: 600, b: 528 },
      { id: 'towerTable', type: 'table', x: 750, b: 600, w: 150, h: 72, label: 'Fizz table' },
      ...coupeTower(750, 528, 4, 'tower'),
      { id: 'candle3', type: 'candle', x: 815, b: 528 },
      { id: 'chandelier', type: 'chandelier', x: 750, y: 300 },
      { id: 'plinth', type: 'plinth', x: 880, b: 600 },
      { id: 'swan', type: 'swan', x: 880, b: 516 },
      { id: 'gift1', type: 'gift', x: 938, b: 600, w: 36, h: 30, color: '#7b4fd6', group: 'gifts' },
      { id: 'gift2', type: 'gift', x: 936, b: 570, w: 28, h: 24, color: '#33c3c9', group: 'gifts' },
      { id: 'gift3', type: 'gift', x: 940, b: 546, w: 20, h: 18, color: '#ff5d8f', group: 'gifts' },
    ],
    links: [
      { kind: 'string', obj: 'balloon1', to: 'chair', at: { x: 200, y: 506 } },
      { kind: 'string', obj: 'balloon2', to: 'chair', at: { x: 200, y: 506 } },
      { kind: 'string', obj: 'balloon3', to: 'chair', at: { x: 200, y: 506 } },
      { kind: 'rope', obj: 'chandelier', anchorX: 750, objPoint: { x: 0, y: -23 } },
      { kind: 'hold', obj: 'tray', to: 'waiter', pairs: [[{ x: 349, y: 495 }, { x: 349, y: 495 }], [{ x: 362, y: 470 }, { x: 291, y: 495 }]] },
    ],
    secrets: [
      { id: 'corkBlimey', name: 'Cork Blimey!', desc: 'A flying cork popped a balloon.', bonus: 1500, title: ['Pop Idol', 'One cork, one balloon, one very startled aunt.'],
        on: 'pop', test: (c) => !!c.cause && c.cause.kind === 'cork' },
      { id: 'walkies', name: 'Walkies!', desc: 'A balloon bang sent Biscuit charging into Gerald.', bonus: 2500, title: ['Dog Whisperer', 'You weaponised a sausage dog. He is fine. The glasses are not.'],
        on: 'trip', test: (c) => c.who.kind === 'waiter' && c.cause.kind === 'dog' && c.cause.state === 'run' && c.cause.startledByPop },
      { id: 'houseDown', name: 'Bring the House Down', desc: 'The speaker stack took out the king pole.', bonus: 5000, title: ['Wrecking Ballroom', 'You brought the house down. Literally.'],
        on: 'pole', test: (c) => c.cause.group === 'speakers' },
    ],
    // Medal thresholds (set from the automated sweep — see README)
    medals: { bronze: 500, silver: 3000, gold: 40000 },
    // One true line about where the chain stopped. First match wins, so the
    // furthest-along facts come first. Never names the answer.
    notes: [
      { when: (s) => !!s.collapse, text: (s) => {
        const ch = s.byId.chandelier, sw = s.byId.swan;
        if (ch && !ch.broken) return 'The marquee came down. The chandelier, somehow, did not break.';
        if (sw && !sw.broken) return 'The marquee came down. The ice swan made it through.';
        return 'The marquee came down. Not much left to break.';
      } },
      { when: (s) => s.objs.some((o) => o.group === 'speakers' && o.depth), text: 'The speakers took a knock, but the tent pole held.' },
      { when: (s) => ['trip', 'down'].includes(s.byId.waiter.state), text: 'Gerald went down, but the speakers stayed put.' },
      { when: (s) => s.byId.waiter.wobbled, text: 'Gerald wobbled but stayed up.' },
      { when: (s) => s.byId.dog.runSteps !== undefined, text: 'Biscuit bolted, but never reached Gerald.' },
      { when: (s) => s.objs.some((o) => o.kind === 'balloon' && o.dead) && ['sleep', 'grumble'].includes(s.byId.dog.state), text: 'A balloon went bang. Biscuit slept through it.' },
      { when: (s) => !s.byId.bottle.corked, text: 'The cork flew, but missed every balloon.' },
      { when: (s) => s.byId.bottle.depth && s.byId.bottle.corked, text: 'The bottle rocked but kept its cork in.' },
      { when: (s) => s.byId.dog.state === 'dazed', text: 'Biscuit took a knock and stayed put.' },
      { when: (s) => s.byId.chandelier.depth, text: (s) => (s.byId.chandelier.broken ? 'The chandelier came down, and that was the end of it.' : 'The chandelier swung, then settled.') },
      { when: (s) => s.byId.uncle.state !== 'sleep', text: 'Uncle Clive woke up, grumbled, and that was that.' },
      { when: (s) => s.objs.some((o) => o.group === 'tower' && o.broken), text: 'The champagne tower took the hit. The party carried on.' },
      { when: (s) => s.chain <= 1, text: 'Only the thing you nudged moved.' },
      { when: () => true, text: (s) => `The chain fizzled out after ${s.chain}.` },
    ],
  },
};

function tinPyramid(x, b, rows, prefix) {
  const out = []; const tw = 24, th = 28;
  for (let r = 0; r < rows; r++) {
    const n = rows - r;
    for (let i = 0; i < n; i++) out.push({ id: `${prefix}${r}_${i}`, type: 'tin', x: x + (i - (n - 1) / 2) * tw, b: b - r * th, group: prefix });
  }
  return out;
}

SCENES.supermarket = {
  number: 2,
  id: 'supermarket',
  difficulty: 'Trickier',
  best: { id: 'cheese2', angle: 293, power: 0.92 },
  bestFound: 14191,
  routes: [
    { name: 'Free cheese', blurb: 'Never underestimate a pensioner.',
      hints: ['The free samples stand, on the left.', 'A cheese sample. Yes, the tiny one.', 'Flick it up and to the right, hard enough to clear Nan.'],
      check: { id: 'cheese2', a: [285, 315], p: [0.7, 1] } },
    { name: 'The runaway trolley', blurb: 'Reliable. Not the best, mind.',
      hints: ['Middle of the shop, on the wet floor.', 'The empty trolley.', 'Send it right. Firmly.'],
      check: { id: 'trolley', a: [-25, 5], p: [0.7, 1] } },
    { name: 'Aisle 3', blurb: 'What goes out must swing back.',
      hints: ['Up in the air, middle of the shop.', 'The Aisle 3 sign.', 'Push it away from Dev, not too hard. It comes back.'],
      check: { id: 'signA', a: [160, 200], p: [0.4, 0.7] } },
  ],
  name: 'The Supermarket',
  ceiling: { y: 70 },
  wet: { x0: 380, x1: 560 },
  objects: [
    ...tinPyramid(54, 600, 5, 'tins'),
    { id: 'stand', type: 'stand', x: 190, b: 600, w: 80, h: 92, group: 'samples' },
    { id: 'cheese1', type: 'sample', x: 172, b: 508, group: 'samples', color: '#ffd23f' },
    { id: 'cheese2', type: 'sample', x: 189, b: 508, group: 'samples', color: '#ffb02e' },
    { id: 'cheese3', type: 'sample', x: 206, b: 508, group: 'samples', color: '#ffe680' },
    { id: 'balloonA', type: 'balloon', x: 168, y: 372, color: '#ff5d8f', group: 'balloons' },
    { id: 'balloonB', type: 'balloon', x: 216, y: 344, color: '#33c3c9', group: 'balloons' },
    { id: 'nan', type: 'nan', x: 286, b: 600, face: 1 },
    { id: 'wetsign', type: 'wetsign', x: 404, b: 600 },
    { id: 'trolley', type: 'trolley', x: 485, b: 600 },
    { id: 'ladder', type: 'ladder', x: 622, b: 600 },
    { id: 'stacker', type: 'stacker', x: 622, b: 430, on: 'ladder', face: 1, fallDir: 1 },
    { id: 'shelf', type: 'shelf', x: 730, b: 600, w: 90 },
    { id: 'jar1', type: 'jar', x: 713, b: 370, group: 'jars', color: '#7fbf4d' },
    { id: 'jar2', type: 'jar', x: 747, b: 370, group: 'jars', color: '#e2603b' },
    { id: 'jar3', type: 'jar', x: 707, b: 449, group: 'jars', color: '#7fbf4d' },
    { id: 'jar4', type: 'jar', x: 730, b: 449, group: 'jars', color: '#f2b33d' },
    { id: 'jar5', type: 'jar', x: 753, b: 449, group: 'jars', color: '#e2603b' },
    { id: 'jar6', type: 'jar', x: 707, b: 524, group: 'jars', color: '#f2b33d' },
    { id: 'jar7', type: 'jar', x: 730, b: 524, group: 'jars', color: '#7fbf4d' },
    { id: 'jar8', type: 'jar', x: 753, b: 524, group: 'jars', color: '#e2603b' },
    { id: 'jar9', type: 'jar', x: 707, b: 588, group: 'jars', color: '#e2603b' },
    { id: 'jar10', type: 'jar', x: 730, b: 588, group: 'jars', color: '#f2b33d' },
    { id: 'jar11', type: 'jar', x: 753, b: 588, group: 'jars', color: '#7fbf4d' },
    { id: 'signA', type: 'sign', x: 560, y: 345, label: 'Aisle 3 sign', text: 'AISLE 3', group: 'signA' },
    { id: 'signB', type: 'sign', x: 858, y: 250, label: 'Half price sign', text: 'HALF PRICE', group: 'signB' },
    { id: 'counter', type: 'counter', x: 860, b: 600, w: 84 },
    { id: 'fish', type: 'fish', x: 858, b: 500 },
    { id: 'freezer', type: 'freezer', x: 952, b: 600 },
    { id: 'guard', type: 'guard', x: 954, b: 510, face: -1 },
  ],
  links: [
    { kind: 'string', obj: 'balloonA', to: 'stand', at: { x: 212, y: 508 } },
    { kind: 'string', obj: 'balloonB', to: 'stand', at: { x: 212, y: 508 } },
    { kind: 'rope', obj: 'signA', anchorX: 560, anchorY: 70, objPoint: { x: 0, y: -18 } },
    { kind: 'rope', obj: 'signB', anchorX: 858, anchorY: 70, objPoint: { x: 0, y: -18 } },
  ],
  secrets: [
    { id: 'frenzy', name: 'Free Sample Frenzy', desc: 'Nan spotted free cheese on the floor and went for it.', bonus: 1500, title: ['Cheese Course', 'Nan has never moved so fast.'],
      on: 'notice', test: (c) => c.who.kind === 'nan' },
    { id: 'aisle3', name: 'Clean-up on Aisle 3', desc: 'Nan hit the wet floor and the whole aisle went with her, ladder and all.', bonus: 2500, title: ['Mop and Bucket', 'Somebody will be filling in a form about this.'],
      on: 'trip', test: (c, s) => c.who.kind === 'stacker' && !!c.who.via && ['cart', 'wetsign', 'nan'].includes(c.who.via.kind) && !!s.byId.nan.slipped },
    { id: 'catch', name: 'Catch of the Day', desc: 'The fish counter launched a salmon and it knocked Keith off his freezer.', bonus: 5000, title: ['Off the Scale', 'Keith is fine. Keith is taking the rest of the day off.'],
      on: 'trip', test: (c) => c.who.kind === 'guard' && c.cause.kind === 'fish' && !!c.cause.flung },
  ],
  medals: { bronze: 500, silver: 3000, gold: 12000 },  notes: [
    { when: (s) => ['trip', 'down'].includes(s.byId.guard.state), text: (s) => (s.byId.freezer.broken ? 'Keith went over and took the freezer with him.' : 'Keith went over. The freezer, annoyingly, survived.') },
    { when: (s) => !s.byId.counter.fishReady, text: 'The salmon flew, but missed Keith.' },
    { when: (s) => s.byId.shelf.toppled, text: 'The shelf went over, but the fish counter stood firm.' },
    { when: (s) => s.byId.shelf.grabbed, text: 'Dev grabbed the shelf. It leaned, then held.' },
    { when: (s) => ['trip', 'down'].includes(s.byId.stacker.state), text: 'Dev came off the ladder, but missed the shelf.' },
    { when: (s) => s.byId.stacker.wobbled, text: 'The ladder wobbled, but Dev stayed up.' },
    { when: (s) => s.byId.nan.slipped, text: 'Nan slipped on the wet floor, but nothing reached the ladder.' },
    { when: (s) => s.byId.nan.state !== 'stand', text: (s) => (s.byId.nan.state === 'got' ? 'Nan got her free cheese without going near the wet floor.' : s.byId.nan.state === 'huff' ? 'Nan went for the cheese, and stayed on her feet.' : 'Nan was disturbed. She will be writing in.') },
    { when: (s) => s.byId.trolley.depth, text: 'The trolley rolled, but stopped short of the ladder.' },
    { when: (s) => s.byId.signA.depth || s.byId.signB.depth, text: 'A sign swung about, but hit nothing worth hitting.' },
    { when: (s) => s.objs.some((o) => o.kind === 'sample' && o.depth), text: 'The cheese moved. Nobody was looking.' },
    { when: (s) => s.objs.some((o) => o.group === 'tins' && o.depth), text: 'The tins went everywhere. Tins are cheap.' },
    { when: (s) => s.objs.some((o) => o.group === 'jars' && o.broken), text: 'A few jars broke. The rest stayed on the shelf.' },
    { when: (s) => s.chain <= 1, text: 'Only the thing you nudged moved.' },
    { when: () => true, text: (s) => `The chain fizzled out after ${s.chain}.` },
  ],
};

/* #3 — the same wedding, later on. Three rooms wide: you pan about, and four
   weak points are hidden in it for anyone who looks closely. */
SCENES.evening = {
  number: 3,
  id: 'evening',
  difficulty: 'Bigger. Look around first',
  name: 'The Evening Do',
  width: 2400,
  maxSteps: 960,
  best: { id: 'pan2', angle: 320, power: 0.6 },
  bestFound: 14124,
  zones: [
    { id: 'kitchen', name: 'Kitchen', x0: 0, x1: 760 },
    { id: 'hall', name: 'Function room', x0: 760, x1: 1680 },
    { id: 'carpark', name: 'Car park', x0: 1680, x1: 2400 },
  ],
  ceilings: [{ x0: 0, x1: 772, y: 100 }, { x0: 748, x1: 1692, y: 60 }],
  headers: [{ x: 760, y0: 40, y1: 330 }, { x: 1680, y0: -400, y1: 330 }],
  kerbs: [{ x0: 2240, x1: 2460, y: 500, slope: 170 }],
  routes: [
    { name: 'Fire drill', blurb: 'Pull the pin. Well, don\u2019t. Let something else.',
      hints: ['The kitchen.', 'The middle hanging pan.', 'Up and to the right, just over half power. It is touchy: try small changes.'],
      check: { id: 'pan2', a: [300, 340], p: [0.5, 0.7] } },
    { name: 'Reversing', blurb: 'Nobody checked the handbrake. Reliable, not the best.',
      hints: ['The car park.', 'The barrel by the cellar door.', 'Left, down the slope. Hard.'],
      check: { id: 'keg', a: [160, 200], p: [0.7, 1] } },
    { name: 'Lights out', blurb: 'Too many plugs, not enough fuses.',
      hints: ['The function room.', 'The buffet table.', 'Nearly straight up, leaning right. Hard.'],
      check: { id: 'buffet', a: [280, 300], p: [0.8, 1] } },
  ],
  weak: [
    { id: 'pin', obj: 'ext', at: { x: 7, y: -22 }, name: 'Loose pin', text: 'Barely in. Knock the extinguisher with something and it goes off. Nudging it yourself is too gentle.' },
    { id: 'lead', obj: 'plug', at: { x: 6, y: -2 }, name: 'Overloaded extension lead', text: 'Six plugs, one lead. A good knock and the lights go out. Anything asleep wakes up.' },
    { id: 'fray', obj: 'disco', at: { x: 0, y: -70 }, name: 'Frayed rope', text: 'Hanging by a thread. The lightest touch brings the mirror ball down, and it rolls.' },
    { id: 'brake', obj: 'car', at: { x: -64, y: 8 }, name: 'Handbrake off', text: 'Somebody left it off. Hit the car hard enough and it rolls.' },
  ],
  objects: [
    // kitchen
    { id: 'rack', type: 'shelf', x: 72, b: 600, w: 100, h: 210, label: 'Plate rack', look: 'wood' },
    { id: 'plates1', type: 'plates', x: 52, b: 390, group: 'plates' },
    { id: 'plates2', type: 'plates', x: 92, b: 390, group: 'plates' },
    { id: 'plates3', type: 'plates', x: 52, b: 462, group: 'plates' },
    { id: 'plates4', type: 'plates', x: 92, b: 462, group: 'plates' },
    { id: 'plates5', type: 'plates', x: 52, b: 530, group: 'plates' },
    { id: 'plates6', type: 'plates', x: 92, b: 530, group: 'plates' },
    { id: 'range', type: 'range', x: 250, b: 600 },
    { id: 'pot', type: 'pot', x: 222, b: 508 },
    { id: 'pan1', type: 'pan', x: 324, y: 360, group: 'pans' },
    { id: 'pan2', type: 'pan', x: 368, y: 360, group: 'pans' },
    { id: 'pan3', type: 'pan', x: 412, y: 360, group: 'pans' },
    { id: 'chef', type: 'chef', x: 392, b: 600, face: -1 },
    { id: 'ext', type: 'ext', x: 450, b: 600 },
    { id: 'hostess', type: 'hostess', x: 612, b: 600 },
    { id: 'trifle', type: 'trifle', x: 612, b: 534 },
    // function room
    { id: 'buffet', type: 'table', x: 880, b: 600, w: 170, h: 72, label: 'Buffet table' },
    { id: 'cake', type: 'cake', x: 836, b: 528 },
    { id: 'fountain', type: 'fountain', x: 920, b: 528 },
    { id: 'plug', type: 'plug', x: 976, b: 600 },
    { id: 'dog', type: 'dog', x: 1036, b: 600, bonkMass: 2 },
    { id: 'waiter', type: 'waiter', x: 1124, b: 600 },
    { id: 'tray', type: 'tray', x: 1070, y: 495 },
    { id: 'flute1', type: 'flute', x: 1050, b: 492, group: 'flutes' },
    { id: 'flute2', type: 'flute', x: 1070, b: 492, group: 'flutes' },
    { id: 'flute3', type: 'flute', x: 1090, b: 492, group: 'flutes' },
    { id: 'disco', type: 'disco', x: 1172, y: 430, frayed: true },
    { id: 'plinth', type: 'plinth', x: 1330, b: 600 },
    { id: 'swan', type: 'swan', x: 1330, b: 516 },
    { id: 'booth', type: 'table', x: 1480, b: 600, w: 130, h: 72, label: 'DJ booth' },
    { id: 'decks', type: 'decks', x: 1452, b: 528 },
    { id: 'spk1', type: 'speaker', x: 1514, b: 528, group: 'speakers' },
    { id: 'spk2', type: 'speaker', x: 1514, b: 462, group: 'speakers' },
    { id: 'chair', type: 'chair', x: 1620, b: 600 },
    { id: 'uncle', type: 'uncle', x: 1626, b: 550 },
    { id: 'balloon1', type: 'balloon', x: 1628, y: 334, color: '#ff5d8f', group: 'balloons' },
    { id: 'balloon2', type: 'balloon', x: 1590, y: 298, color: '#ffd23f', group: 'balloons' },
    { id: 'balloon3', type: 'balloon', x: 1548, y: 352, color: '#33c3c9', group: 'balloons' },
    // car park
    { id: 'car', type: 'car', x: 1960, b: 600 },
    { id: 'keg', type: 'keg', x: 2330, b: 500 },
  ],
  links: [
    { kind: 'rope', obj: 'pan1', anchorX: 324, anchorY: 100, objPoint: { x: 0, y: -7 } },
    { kind: 'rope', obj: 'pan2', anchorX: 368, anchorY: 100, objPoint: { x: 0, y: -7 } },
    { kind: 'rope', obj: 'pan3', anchorX: 412, anchorY: 100, objPoint: { x: 0, y: -7 } },
    { kind: 'rope', obj: 'disco', anchorX: 1172, anchorY: 60, objPoint: { x: 0, y: -26 } },
    { kind: 'hold', obj: 'tray', to: 'waiter', pairs: [[{ x: 1099, y: 495 }, { x: 1099, y: 495 }], [{ x: 1112, y: 470 }, { x: 1041, y: 495 }]] },
    { kind: 'string', obj: 'balloon1', to: 'chair', at: { x: 1598, y: 506 } },
    { kind: 'string', obj: 'balloon2', to: 'chair', at: { x: 1598, y: 506 } },
    { kind: 'string', obj: 'balloon3', to: 'chair', at: { x: 1598, y: 506 } },
  ],
  secrets: [
    { id: 'fireDrill', name: 'Fire Drill', desc: 'The extinguisher went off in the kitchen and took itself to the party.', bonus: 2500, title: ['Fire Marshal', 'Everybody out. Well, everybody down.'],
      on: 'enter', test: (c) => c.who.kind === 'ext' && c.to === 'hall' },
    { id: 'strike', name: 'Mirror Ball Bowling', desc: 'The mirror ball came down, rolled off and bowled somebody over.', bonus: 3000, title: ['Ten-Pin Disco', 'Strike. Somebody is keeping score.'],
      on: 'hit', test: (c) => !!c.cause && c.cause.kind === 'disco' },
    { id: 'parked', name: 'Just Married, Just Parked', desc: 'Something sent the wedding car rolling into the function room.', bonus: 5000, title: ['Valet Parking', 'Left it right by the dance floor. Very handy.'],
      on: 'enter', test: (c) => c.who.kind === 'car' && c.who.depth >= 2 && c.to === 'hall' },
  ],
  medals: { bronze: 500, silver: 3000, gold: 9000 },
  notes: [
    { when: (s) => s.byId.car.broken, text: 'The wedding car took a dent. There goes the honeymoon fund.' },
    { when: (s) => s.byId.car.depth && s.byId.car.body.bounds.min.x < 1660, text: 'The car rolled into the do, then ran out of push.' },
    { when: (s) => s.found.includes('strike'), text: 'The mirror ball bowled somebody over, then rolled to a stop.' },
    { when: (s) => !s.byId.disco.roped, text: 'The mirror ball came down, but rolled past everyone.' },
    { when: (s) => ['trip', 'down'].includes(s.byId.waiter.state), text: 'Gerald went down, but missed the mirror ball.' },
    { when: (s) => s.byId.dog.state === 'run' || s.byId.dog.runSteps !== undefined, text: (s) => (s.flags.dark != null ? 'The lights went, Biscuit bolted, and never reached Gerald.' : 'Biscuit bolted, but never reached Gerald.') },
    { when: (s) => s.flags.dark != null, text: 'The lights went out. That was the exciting bit.' },
    { when: (s) => s.byId.ext.fired && s.byId.ext.zone !== 'kitchen', text: 'The extinguisher made it out of the kitchen, then ran out of puff.' },
    { when: (s) => s.byId.ext.fired, text: 'The extinguisher went off, but never left the kitchen.' },
    { when: (s) => ['trip', 'down'].includes(s.byId.chef.state), text: 'Chef Barry went over, but missed the extinguisher.' },
    { when: (s) => s.byId.car.depth, text: 'The car rolled, but stopped short of the doors.' },
    { when: (s) => s.byId.keg.depth && s.nudgeInfo.id !== 'keg', text: 'The barrel rolled. The car never noticed.' },
    { when: (s) => s.byId.keg.depth, text: 'The barrel rolled, but missed the car.' },
    { when: (s) => s.byId.swan.broken, text: 'The ice swan went. The party carried on.' },
    { when: (s) => s.chain <= 1, text: 'Only the thing you nudged moved.' },
    { when: () => true, text: (s) => `The chain fizzled out after ${s.chain}.` },
  ],
};

/* Which scene runs on which UK date. Index = days since start. When the list
   runs out, the game says there is no new scene rather than repeating one. */
const SCHEDULE = { start: '2026-12-16', order: ['wedding', 'supermarket', 'evening'] };
