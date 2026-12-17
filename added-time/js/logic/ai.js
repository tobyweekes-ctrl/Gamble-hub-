/* Computer opponents. They see what a person at the table would see:
   the category, answers already said, bans, how many passes there have been, their own cards.
   They are never told how much time is left. */
(function (root) {
  function knowledge(ch, sport, stage) {
    const k = ch.knowledge[sport] != null ? ch.knowledge[sport] : ch.knowledge._;
    return Math.min(0.97, k + 0.1 * (stage - 1));
  }

  /* Decide which answers this character happens to know for this category. */
  function learn(ch, index, stage, r) {
    const k = knowledge(ch, index.cat.sport, stage);
    const known = new Set();
    for (const e of index.entries) {
      let p = k * (e.big ? 1.25 : e.rare ? 0.5 : 0.95);
      if (index.cat.difficulty === 1) p += 0.15;
      if (r() < Math.min(0.98, p)) known.add(e.idx);
    }
    return known;
  }

  function lognorm(r, spread) { // multiplicative noise, median 1
    const u = Math.max(1e-6, r()), v = r();
    const z = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    return Math.exp(z * spread);
  }

  /* Plan a turn. Returns steps [{t, kind:'think'|'wrong'|'repeat'|'banned'|'answer', text, idx}] */
  function planTurn(ctx, r) {
    const { ch, index, known, used, banned, periodPasses, cards, stage, type, said } = ctx;
    const steps = [];
    const avail = index.entries.filter(e => !used.has(e.idx) && !banned.has(e.idx));
    const knownAvail = avail.filter(e => known.has(e.idx));
    const usedFrac = used.size / Math.max(1, index.entries.length - banned.size);

    let pressure = ch.nerves * (Math.min(periodPasses, 8) * 0.12 + (cards ? 0.7 : 0) + (type === 'nobig' ? 0.2 : 0));
    let speed = ch.speed * Math.pow(0.85, stage - 1);
    if (type === 'quick') speed *= 0.7;
    let blunder = ch.blunder * Math.pow(0.8, stage - 1) * (1 + pressure * 0.6);

    let t = speed * lognorm(r, 0.38) * (1 + pressure * 0.55) * (1 + usedFrac * 0.9) * (1 + Math.min(periodPasses, 12) * 0.11);  // long periods wear everyone down
    t = Math.max(0.7, t);

    // The freeze: under pressure, nervy characters sometimes go blank.
    // A long run of passes wears them down too: with ten seconds a turn, a freeze is usually the end of it.
    const freeze = r() < Math.min(0.5, 0.22 * pressure + Math.min(periodPasses, 16) * 0.025);
    if (freeze) t = Math.max(t * (2.2 + r() * 1.5), 9 + r() * 4);

    if (t > 2.8) steps.push({ t: Math.min(1.2, t * 0.3), kind: 'think' });

    // Mistakes
    if (r() < blunder) {
      const usedList = [...used];
      const roll = r();
      let wrong = null;
      if (roll < 0.4 && usedList.length && r() > ch.memory * 0.6) {
        const e = index.entries[usedList[Math.floor(r() * usedList.length)]];
        wrong = { kind: 'repeat', text: e.name, idx: e.idx };
      } else if (roll < 0.55 && banned.size) {
        const b = [...banned]; const e = index.entries[b[Math.floor(r() * b.length)]];
        wrong = { kind: 'banned', text: e.name, idx: e.idx };
      } else if (index.decoys.length) {
        const fresh = index.decoys.filter(d => !said.has(d.k));
        const d = (fresh.length ? fresh : index.decoys)[Math.floor(r() * (fresh.length || index.decoys.length))];
        wrong = { kind: 'wrong', text: d.name };
      }
      if (wrong) {
        const wt = Math.max(0.6, t * (0.45 + r() * 0.3));
        steps.push({ t: wt, ...wrong });
        t = wt + 0.9 + r() * 1.6 * (1 + pressure * 0.4);
      }
    }

    if (knownAvail.length) {
      // People reach for the famous ones first.
      const weights = knownAvail.map(e => e.big ? 3 : e.rare ? 0.6 : 1.4);
      let sum = weights.reduce((a, b) => a + b, 0), x = r() * sum, pick = knownAvail[0];
      for (let i = 0; i < knownAvail.length; i++) { x -= weights[i]; if (x <= 0) { pick = knownAvail[i]; break; } }
      // the last few things you know take longer to dredge up
      if (knownAvail.length <= 2) t += 1 + r() * 2.5;
      steps.push({ t, kind: 'answer', text: pick.name, idx: pick.idx });
    } else {
      // Out of ideas. Stall, maybe panic-guess, maybe dredge something up very late.
      steps.push({ t: Math.min(t, 1.5), kind: 'think' });
      let tt = 3 + r() * 3;
      if (index.decoys.length && r() < 0.6) {
        const d = index.decoys[Math.floor(r() * index.decoys.length)];
        steps.push({ t: tt, kind: 'wrong', text: d.name });
        tt += 1.5 + r() * 2;
      }
      const k = knowledge(ch, index.cat.sport, stage);
      if (avail.length && r() < 0.25 + k * 0.4) {
        const e = avail[Math.floor(r() * avail.length)];
        steps.push({ t: tt + 2 + r() * 6, kind: 'answer', text: e.name, idx: e.idx });
      }
    }
    steps.sort((a, b) => a.t - b.t);
    return steps;
  }

  const api = { planTurn, learn, knowledge };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { root.AT = root.AT || {}; root.AT.ai = api; }
})(typeof window !== 'undefined' ? window : globalThis);
