/* Daily schedule: same categories, order and round types for everyone on a given date.
   Pure functions, no DOM. */
(function (root) {
  const EPOCH = Date.UTC(2026, 11, 1); // Added Time #1 = 1 December 2026
  const COOLDOWN = 30;
  const PER_DAY = 6;
  const TYPES = ['classic', 'nobig', 'switch', 'quick'];

  function hashStr(s) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function dayNumber(date) {
    const d = date || new Date();
    const utc = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
    return Math.floor((utc - EPOCH) / 86400000) + 1;
  }
  function dateKey(date) {
    const d = date || new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function bigCount(cat) { return cat.answers.filter(a => a.includes('!big')).length; }
  function allowedTypes(cat) {
    const t = ['classic', 'switch'];
    const big = bigCount(cat);
    if (!cat.short && big >= 2 && cat.answers.length - big >= 10) t.push('nobig');
    if (cat.difficulty === 1) t.push('quick');
    return t;
  }

  /* Assign round types so no type repeats back to back and variety is spread. */
  function assignTypes(cats, r, prevType) {
    const used = {};
    let prev = prevType || null;
    return cats.map((c, i) => {
      let opts = allowedTypes(c).filter(t => t !== prev);
      if (i === 0 && opts.includes('classic') && !prevType) opts = ['classic'];
      // prefer types not yet seen today
      const fresh = opts.filter(t => !used[t]);
      const pool = fresh.length ? fresh : opts;
      const t = pool[Math.floor(r() * pool.length)] || 'classic';
      used[t] = (used[t] || 0) + 1; prev = t;
      return t;
    });
  }

  function pickDay(cats, sports, day, lastUsed, r) {
    const score = c => {
      const lu = lastUsed[c.id];
      const age = lu == null ? 9999 : day - lu;
      return age + r() * 0.9; // higher = longer ago
    };
    const scored = cats.map(c => ({ c, s: score(c), fresh: lastUsed[c.id] == null || day - lastUsed[c.id] > COOLDOWN }));
    scored.sort((a, b) => b.s - a.s);
    const enoughFresh = scored.filter(x => x.fresh).length >= PER_DAY + 4;
    const pool = enoughFresh ? scored.filter(x => x.fresh) : scored;

    const chosen = [], sportsUsed = new Set();
    let shorts = 0;
    const tryAdd = (x, needNiche) => {
      if (chosen.includes(x.c) || sportsUsed.has(x.c.sport)) return false;
      if (needNiche && !sports[x.c.sport].niche) return false;
      if (x.c.short && shorts >= 1) return false;
      chosen.push(x.c); sportsUsed.add(x.c.sport); if (x.c.short) shorts++;
      return true;
    };
    for (const x of pool) { if (chosen.length >= 3) break; tryAdd(x, true); }
    // Three niche sports matter more than the cooldown: if the fresh pool runs short, take the least recent.
    for (const x of scored) { if (chosen.length >= 3) break; tryAdd(x, true); }
    for (const x of pool) { if (chosen.length >= PER_DAY) break; tryAdd(x, false); }
    // fallback if constraints were too tight
    for (const x of scored) { if (chosen.length >= PER_DAY) break; if (!chosen.includes(x.c)) { chosen.push(x.c); } }

    // order: start with something approachable and not sudden death
    for (let i = chosen.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [chosen[i], chosen[j]] = [chosen[j], chosen[i]]; }
    const firstIdx = chosen.findIndex(c => !c.short && c.difficulty <= 2);
    if (firstIdx > 0) { const [f] = chosen.splice(firstIdx, 1); chosen.unshift(f); }
    return chosen;
  }

  /* From day LEGACY_DAYS + 1 the daily keeps every headline category at least GAP days apart.
     Days up to LEGACY_DAYS were already played, so they keep the old picks. */
  const LEGACY_DAYS = 17;
  const GAP = 21;
  const TRACK_EXTRA = 4; // rounds 7 to 10, which bigger tables reach, count as a use too

  function pickStrict(cats, sports, day, lastUsed, r) {
    const age = c => (lastUsed[c.id] == null ? 9999 : day - lastUsed[c.id]);
    const scored = cats.map(c => ({ c, s: age(c) + r() * 0.9, ok: age(c) >= GAP }));
    scored.sort((a, b) => b.s - a.s);
    const pool = scored.filter(x => x.ok);
    const chosen = [], sportsUsed = new Set();
    let shorts = 0;
    // niche sports have about 8 lists each, so 2 or 3 a day (8 every 3 days) is what a 21-day gap allows
    const target = Math.floor(day * 8 / 3) - Math.floor((day - 1) * 8 / 3);
    let niches = 0;
    const tryAdd = (x, needNiche, relax, noNiche) => {
      if (chosen.includes(x.c)) return false;
      if (!relax && sportsUsed.has(x.c.sport)) return false;
      if (needNiche && !sports[x.c.sport].niche) return false;
      if (noNiche && sports[x.c.sport].niche) return false;
      if (sports[x.c.sport].niche) niches++;
      if (!relax && x.c.short && shorts >= 1) return false;
      chosen.push(x.c); sportsUsed.add(x.c.sport); if (x.c.short) shorts++;
      return true;
    };
    for (const x of pool) { if (chosen.length >= target) break; tryAdd(x, true); }
    for (const x of pool) { if (chosen.length >= PER_DAY) break; tryAdd(x, false, false, true); }
    for (const x of pool) { if (chosen.length >= PER_DAY) break; tryAdd(x, false); }
    for (const x of pool) { if (chosen.length >= PER_DAY) break; tryAdd(x, false, true); }
    // only if the pool ran dry: the least recent
    for (const x of scored) { if (chosen.length >= PER_DAY) break; tryAdd(x, false, true); }
    for (let i = chosen.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [chosen[i], chosen[j]] = [chosen[j], chosen[i]]; }
    const firstIdx = chosen.findIndex(c => !c.short && c.difficulty <= 2);
    if (firstIdx > 0) { const [f] = chosen.splice(firstIdx, 1); chosen.unshift(f); }
    return chosen;
  }

  /* Headlines are worked out day by day and kept, so a long run of days costs nothing twice. */
  const hist = { key: null, heads: [null], last: {}, legacyLast: null };
  function headlines(data, upto) {
    const cats = data.CATEGORIES;
    if (hist.key !== cats) { hist.key = cats; hist.heads = [null]; hist.last = {}; }
    for (let d = hist.heads.length; d <= upto; d++) {
      const r = rng(hashStr('added-time/' + d));
      const chosen = d <= LEGACY_DAYS ? pickDay(cats, data.SPORTS, d, hist.last, r) : pickStrict(cats, data.SPORTS, d, hist.last, r);
      hist.heads[d] = chosen;
      chosen.forEach(c => { hist.last[c.id] = d; });
    }
    return hist.heads;
  }

  function legacyPlan(data, day) {
    const cats = data.CATEGORIES;
    const heads = headlines(data, day);
    const lastUsed = {};
    for (let d = 1; d < day; d++) heads[d].forEach(c => { lastUsed[c.id] = d; });
    const chosen = heads[day];
    const r = rng(hashStr('added-time/types/' + day));
    const types = assignTypes(chosen, r);
    const rounds = chosen.map((c, i) => ({ cat: c, type: types[i] }));
    const rest = cats.filter(c => !chosen.includes(c))
      .map(c => ({ c, s: (lastUsed[c.id] == null ? 9999 : day - lastUsed[c.id]) + r() * 1.5 }))
      .sort((a, b) => b.s - a.s).map(x => x.c);
    const extTypes = assignTypes(rest, r, types[types.length - 1]);
    return { day, rounds, extra: rest.map((c, i) => ({ cat: c, type: extTypes[i] })) };
  }

  /* Extras after the six: as far as possible from any use, past (headline or early extra) or coming (headline). */
  const ext = { key: null, plans: {}, lastAny: {}, done: LEGACY_DAYS };
  function strictPlan(data, day) {
    const cats = data.CATEGORIES;
    if (ext.key !== cats) { ext.key = cats; ext.plans = {}; ext.lastAny = {}; ext.done = LEGACY_DAYS; }
    const heads = headlines(data, day + GAP);
    if (ext.done === LEGACY_DAYS && !Object.keys(ext.lastAny).length) {
      for (let d = 1; d <= LEGACY_DAYS; d++) heads[d].forEach(c => { ext.lastAny[c.id] = d; });
    }
    for (let d = ext.done + 1; d <= day; d++) {
      const chosen = heads[d];
      const r = rng(hashStr('added-time/types/' + d));
      const types = assignTypes(chosen, r);
      const next = {};
      for (let k = GAP; k >= 1; k--) heads[d + k].forEach(c => { next[c.id] = k; });
      const rest = cats.filter(c => !chosen.includes(c)).map(c => {
        const since = ext.lastAny[c.id] == null ? 9999 : d - ext.lastAny[c.id];
        const until = next[c.id] == null ? 9999 : next[c.id];
        return { c, s: Math.min(since, until) + r() * 1.5 };
      }).sort((a, b) => b.s - a.s).map(x => x.c);
      // keep sports apart in the first extras where it costs nothing
      for (let i = 1; i < Math.min(rest.length, TRACK_EXTRA + 2); i++) {
        if (rest[i].sport === rest[i - 1].sport) {
          const j = rest.findIndex((c, k) => k > i && k < i + 6 && c.sport !== rest[i - 1].sport);
          if (j > 0) { const [m] = rest.splice(j, 1); rest.splice(i, 0, m); }
        }
      }
      const extTypes = assignTypes(rest, r, types[types.length - 1]);
      ext.plans[d] = { day: d, rounds: chosen.map((c, i) => ({ cat: c, type: types[i] })), extra: rest.map((c, i) => ({ cat: c, type: extTypes[i] })) };
      chosen.forEach(c => { ext.lastAny[c.id] = d; });
      rest.slice(0, TRACK_EXTRA).forEach(c => { ext.lastAny[c.id] = d; });
      ext.done = d;
    }
    return ext.plans[day];
  }

  /* Returns {day, rounds:[{cat, type}], extra:[{cat,type}]} */
  function dailyPlan(data, day) {
    if (day < 1) day = 1;
    return day <= LEGACY_DAYS ? legacyPlan(data, day) : strictPlan(data, day);
  }

  /* Practice: endless shuffled queue without repeats until exhausted. */
  function practiceQueue(data, r) {
    const cats = data.CATEGORIES.slice();
    for (let i = cats.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [cats[i], cats[j]] = [cats[j], cats[i]]; }
    // avoid same sport back to back where possible
    for (let i = 1; i < cats.length; i++) {
      if (cats[i].sport === cats[i - 1].sport) {
        const j = cats.findIndex((c, k) => k > i && c.sport !== cats[i - 1].sport);
        if (j > 0) [cats[i], cats[j]] = [cats[j], cats[i]];
      }
    }
    const first = cats.findIndex(c => !c.short && c.difficulty <= 2);
    if (first > 0) { const [f] = cats.splice(first, 1); cats.unshift(f); }
    const types = assignTypes(cats, r);
    return cats.map((c, i) => ({ cat: c, type: types[i] }));
  }

  /* A game on chosen sports: every category from those sports once, shuffled, before any comes back.
     sports: array of sport ids, or null for all of them. */
  function gameQueue(data, sports, r) {
    const pick = sports && sports.length ? new Set(sports) : null;
    const sub = pick ? { CATEGORIES: data.CATEGORIES.filter(c => pick.has(c.sport)) } : data;
    if (!sub.CATEGORIES.length) throw new Error('No categories for those sports');
    return practiceQueue(sub, r);
  }

  /* How many categories each sport has, and which are niche. */
  function sportCounts(data) {
    const n = {};
    for (const c of data.CATEGORIES) n[c.sport] = (n[c.sport] || 0) + 1;
    return Object.keys(data.SPORTS).map(id => ({ id, name: data.SPORTS[id].name, niche: !!data.SPORTS[id].niche, count: n[id] || 0 }));
  }

  const api = { EPOCH, TYPES, GAP, LEGACY_DAYS, rng, hashStr, dayNumber, dateKey, dailyPlan, practiceQueue, gameQueue, sportCounts, allowedTypes, assignTypes };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { root.AT = root.AT || {}; root.AT.schedule = api; }
})(typeof window !== 'undefined' ? window : globalThis);
