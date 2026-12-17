/* Daily schedule: same categories, order and round types for everyone on a given date.
   Pure functions, no DOM. */
(function (root) {
  const EPOCH = Date.UTC(2026, 11, 1); // Added Time #1 = 1 December 2026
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

  /* Days that may already have been played are kept exactly as they were (data/daily-played.js). */
  const GAP = 21;          // a headline topic waits at least this many days before it's a headline again
  const TRACK_EXTRA = 4;   // rounds 7 to 10, which bigger tables reach, count as a use too
  const BIG3 = ['football', 'nba', 'nfl'];
  const LETTER = { c: 'classic', n: 'nobig', s: 'switch', q: 'quick' };
  function played() {
    if (typeof module !== 'undefined' && module.exports) return require('../../data/daily-played.js');
    return (root.AT_DATA && root.AT_DATA.PLAYED) || { days: {}, upto: 0 };
  }
  const frozenCache = { key: null, plans: {} };
  function frozenPlan(data, day) {
    if (frozenCache.key !== data.CATEGORIES) { frozenCache.key = data.CATEGORIES; frozenCache.plans = {}; }
    if (frozenCache.plans[day]) return frozenCache.plans[day];
    const P = played().days[day], byId = {};
    data.CATEGORIES.forEach(c => { byId[c.id] = c; });
    const dec = str => str.split(' ').filter(Boolean).map(t => { const [id, l] = t.split(':'); return byId[id] ? { cat: byId[id], type: LETTER[l] || 'classic' } : null; }).filter(Boolean);
    const rounds = dec(P.r), extra = dec(P.x);
    // past the kept extras (only very long games get there): everything else, shuffled the same way for everyone
    const seen = new Set(rounds.concat(extra).map(q => q.cat.id));
    const r = rng(hashStr('added-time/rest/' + day));
    const rest = data.CATEGORIES.filter(c => !seen.has(c.id)).map(c => ({ c, s: r() })).sort((a, b) => a.s - b.s).map(x => x.c);
    const types = assignTypes(rest, r, extra.length ? extra[extra.length - 1].type : null);
    frozenCache.plans[day] = { day, rounds, extra: extra.concat(rest.map((c, i) => ({ cat: c, type: types[i] }))) };
    return frozenCache.plans[day];
  }

  /* A new day: opens with the sport that opened longest ago, then at least two of football, NBA and NFL,
     at least two niche sports, and the rest from elsewhere. One topic per sport, at most one sudden death. */
  function pickDay(cats, sports, day, lastUsed, opened, r) {
    const age = c => (lastUsed[c.id] == null ? 9999 : day - lastUsed[c.id]);
    const scored = cats.map(c => ({ c, s: age(c) + r() * 0.9, ok: age(c) >= GAP })).sort((a, b) => b.s - a.s);
    const pool = scored.filter(x => x.ok);
    const group = c => (BIG3.includes(c.sport) ? 'big' : sports[c.sport].niche ? 'niche' : 'other');
    const easy = c => !c.short && c.difficulty <= 2;
    // the opener: a sport that hasn't opened for longest, with a fresh topic that isn't too hard
    const tie = {}; Object.keys(sports).forEach(id => { tie[id] = r(); });
    const openable = Object.keys(sports).filter(id => pool.some(x => x.c.sport === id && easy(x.c)))
      .sort((a, b) => ((opened[a] == null ? -1e6 : opened[a]) - (opened[b] == null ? -1e6 : opened[b])) || (tie[a] - tie[b]));
    const chosen = [], sportsUsed = new Set();
    let shorts = 0;
    const add = (x, relax) => {
      if (chosen.includes(x.c)) return false;
      if (!relax && (sportsUsed.has(x.c.sport) || (x.c.short && shorts >= 1))) return false;
      chosen.push(x.c); sportsUsed.add(x.c.sport); if (x.c.short) shorts++;
      return true;
    };
    const first = openable.length ? pool.find(x => x.c.sport === openable[0] && easy(x.c)) : scored.find(x => easy(x.c));
    add(first);
    const count = g => chosen.filter(c => group(c) === g).length;
    for (const [g, n] of [['big', 2], ['niche', 2]]) {
      for (const list of [pool, scored]) for (const x of list) { if (count(g) >= n) break; if (group(x.c) === g) add(x); }
    }
    for (const x of pool) { if (chosen.length >= PER_DAY) break; if (group(x.c) === 'other') add(x); }
    for (const x of pool) { if (chosen.length >= PER_DAY) break; add(x); }
    for (const x of scored) { if (chosen.length >= PER_DAY) break; add(x, true); }
    const rest = chosen.slice(1);
    for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
    return [chosen[0]].concat(rest);
  }

  /* Headlines are worked out day by day and kept, so a long run of days costs nothing twice. */
  const hist = { key: null, heads: [null], last: {}, opened: {} };
  function headlines(data, upto) {
    const cats = data.CATEGORIES, P = played();
    if (hist.key !== cats) { hist.key = cats; hist.heads = [null]; hist.last = {}; hist.opened = {}; }
    for (let d = hist.heads.length; d <= upto; d++) {
      const chosen = d <= P.upto ? frozenPlan(data, d).rounds.map(q => q.cat)
        : pickDay(cats, data.SPORTS, d, hist.last, hist.opened, rng(hashStr('added-time/v3/' + d)));
      hist.heads[d] = chosen;
      chosen.forEach(c => { hist.last[c.id] = d; });
      if (chosen.length) hist.opened[chosen[0].sport] = d;
    }
    return hist.heads;
  }

  /* Extras after the six: as far as possible from any use, past (headline or early extra) or coming (headline). */
  const ext = { key: null, plans: {}, lastAny: {}, done: 0 };
  function newPlan(data, day) {
    const cats = data.CATEGORIES, P = played();
    if (ext.key !== cats) {
      ext.key = cats; ext.plans = {}; ext.lastAny = {}; ext.done = P.upto;
      for (let d = 1; d <= P.upto; d++) { const p = frozenPlan(data, d); p.rounds.concat(p.extra.slice(0, TRACK_EXTRA)).forEach(q => { ext.lastAny[q.cat.id] = d; }); }
    }
    const heads = headlines(data, day + GAP);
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
    return day <= played().upto ? frozenPlan(data, day) : newPlan(data, day);
  }

  /* Practice and party: topics this phone hasn't played come first, in a shuffled order; then the ones it has,
     the longest ago first. Sports are kept apart where they can be.
     mem (optional): { order: [ids played on this phone, oldest first], open: {id, sport} of the last game's opener }.
     The opener is any fresh topic that isn't too hard, never last game's opening topic or (if there's a choice) sport. */
  function practiceQueue(data, r, mem) {
    const m = mem || {}, order = Array.isArray(m.order) ? m.order : [], last = m.open || {};
    const when = {}; order.forEach((id, i) => { when[id] = i; });
    const fresh = [], old = [];
    for (const c of data.CATEGORIES) (when[c.id] == null ? fresh : old).push(c);
    for (let i = fresh.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [fresh[i], fresh[j]] = [fresh[j], fresh[i]]; }
    old.sort((a, b) => when[a.id] - when[b.id]);
    // the opener
    const easy = c => !c.short && c.difficulty <= 2;
    const src = fresh.length ? fresh : old;
    const tiers = [c => easy(c) && c.sport !== last.sport && c.id !== last.id, c => easy(c) && c.id !== last.id, c => c.id !== last.id, () => true];
    let k = -1;
    for (const t of tiers) {
      // from the fresh ones: any of them; from the old ones: the longest ago that fits
      const okIdx = src.map((c, i) => (t(c) ? i : -1)).filter(i => i >= 0);
      if (okIdx.length) { k = src === fresh ? okIdx[Math.floor(r() * okIdx.length)] : okIdx[0]; break; }
    }
    const first = src.splice(k, 1)[0];
    const cats = [first].concat(fresh, old), seg = q => (q <= fresh.length ? 0 : 1); // never pull an old one ahead of a fresh one
    // no sport twice running where a later topic can swap in (only looks a few ahead, so oldest-first mostly holds)
    for (let i = 1; i < cats.length; i++) {
      if (cats[i].sport === cats[i - 1].sport) {
        const j = cats.findIndex((c, q) => q > i && q < i + 8 && seg(q) === seg(i) && c.sport !== cats[i - 1].sport);
        if (j > 0) { const [mv] = cats.splice(j, 1); cats.splice(i, 0, mv); }
      }
    }
    const types = assignTypes(cats, r);
    return cats.map((c, i) => ({ cat: c, type: types[i] }));
  }

  /* A game on chosen sports. sports: array of sport ids, or null for all of them. */
  function gameQueue(data, sports, r, mem) {
    const pick = sports && sports.length ? new Set(sports) : null;
    const sub = pick ? { CATEGORIES: data.CATEGORIES.filter(c => pick.has(c.sport)) } : data;
    if (!sub.CATEGORIES.length) throw new Error('No categories for those sports');
    return practiceQueue(sub, r, mem);
  }

  /* How many categories each sport has, and which are niche. */
  function sportCounts(data) {
    const n = {};
    for (const c of data.CATEGORIES) n[c.sport] = (n[c.sport] || 0) + 1;
    return Object.keys(data.SPORTS).map(id => ({ id, name: data.SPORTS[id].name, niche: !!data.SPORTS[id].niche, count: n[id] || 0 }));
  }

  const api = { EPOCH, TYPES, GAP, BIG3, played, rng, hashStr, dayNumber, dateKey, dailyPlan, practiceQueue, gameQueue, sportCounts, allowedTypes, assignTypes };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { root.AT = root.AT || {}; root.AT.schedule = api; }
})(typeof window !== 'undefined' ? window : globalThis);
