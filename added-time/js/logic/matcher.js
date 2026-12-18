/* Answer matching: forgiving about spelling, accents, punctuation, surnames and nicknames.
   Pure functions, no DOM. */
(function (root) {
  const PARTICLES = new Set(['van', 'von', 'de', 'di', 'da', 'der', 'den', 'le', 'la', 'del', 'dos', 'du']);
  // Stars known by their first name alone. Keyed by first name, with the surname it must go with,
  // so "LeBron" finds LeBron James but "Kevin" doesn't pick a Kevin.
  const FIRST_NAMES = { lebron: 'james', kobe: 'bryant', giannis: 'antetokounmpo', dirk: 'nowitzki', kareem: 'abduljabbar',
    wilt: 'chamberlain', hakeem: 'olajuwon', steph: 'curry', stephen: 'curry', luka: 'doncic', zion: 'williamson', kawhi: 'leonard',
    shaquille: 'oneal', wemby: 'wembanyama', victor: 'wembanyama', tiger: 'woods', serena: 'williams', venus: 'williams', usain: 'bolt',
    zlatan: 'ibrahimovic', thierry: 'henry', kylian: 'mbappe', erling: 'haaland', cristiano: 'ronaldo', peyton: 'manning',
    rafa: 'nadal', novak: 'djokovic', roger: 'federer', ronnie: 'osullivan', jalen: 'hurts', patrick: 'mahomes' };
  const FIRST_ALIAS = { steph: 'stephen', shaq: 'shaquille' };
  // the one-word names a full name answers to ("LeBron James" -> lebron)
  function firstNames(name) {
    const toks = norm(name).split(' ');
    if (toks.length < 2) return [];
    const first = toks[0], last = toks.slice(1).join('');
    return Object.keys(FIRST_NAMES).filter(k => FIRST_NAMES[k] === last && (k === first || FIRST_ALIAS[k] === first));
  }
  const NUM_WORDS = { zero: 0, nought: 0, nil: 0, none: 0, miss: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
    eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
    twenty: 20, thirty: 30, forty: 40, fourty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100 };

  function norm(s) {
    return String(s || '')
      .replace(/[øØ]/g, 'o').replace(/ß/g, 'ss').replace(/[æÆ]/g, 'ae').replace(/[łŁ]/g, 'l').replace(/đ/g, 'd')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/&/g, ' and ')
      .replace(/['’‘`´.]/g, '')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim()
      .replace(/^the /, '');
  }
  const compact = s => norm(s).replace(/ /g, '');

  function parseNumber(s) {
    const n = norm(s);
    if (/^\d+$/.test(n)) return parseInt(n, 10);
    const parts = n.replace(/ and /g, ' ').split(' ');
    // allow "treble 20" style: return the computed score
    const mult = { single: 1, double: 2, treble: 3, triple: 3, t: 3, d: 2, s: 1 };
    if (parts.length === 2 && mult[parts[0]] && /^\d+$/.test(parts[1])) return mult[parts[0]] * parseInt(parts[1], 10);
    if (n === 'bull' || n === 'bullseye' || n === 'inner bull' || n === 'double bull') return 50;
    if (n === 'outer bull' || n === 'single bull') return 25;
    let total = 0, any = false;
    for (const p of parts) {
      if (!(p in NUM_WORDS)) return null;
      any = true;
      if (p === 'hundred') total = (total || 1) * 100; else total += NUM_WORDS[p];
    }
    return any ? total : null;
  }

  // Optimal string alignment distance with a cap for early exit.
  function dist(a, b, cap) {
    const la = a.length, lb = b.length;
    if (Math.abs(la - lb) > cap) return cap + 1;
    let prev2 = null, prev = new Array(lb + 1), cur = new Array(lb + 1);
    for (let j = 0; j <= lb; j++) prev[j] = j;
    for (let i = 1; i <= la; i++) {
      cur[0] = i; let rowMin = cur[0];
      for (let j = 1; j <= lb; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
        if (prev2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
        cur[j] = v; if (v < rowMin) rowMin = v;
      }
      if (rowMin > cap) return cap + 1;
      prev2 = prev; prev = cur; cur = new Array(lb + 1);
    }
    return prev[lb];
  }

  function allowance(len, weak) {
    if (weak) return len <= 4 ? 0 : len <= 8 ? 1 : 2;
    return len <= 2 ? 0 : len <= 5 ? 1 : len <= 10 ? 2 : 3;
  }

  /* How many letters differ between two words, ignoring order. */
  function letterGap(a, b) {
    const n = {};
    for (const ch of a) n[ch] = (n[ch] || 0) + 1;
    for (const ch of b) n[ch] = (n[ch] || 0) - 1;
    let d = 0; for (const k in n) d += Math.abs(n[k]);
    return d;
  }

  function parseEntry(str, idx) {
    const parts = str.split('|').map(s => s.trim()).filter(Boolean);
    const e = { idx, name: parts[0], aliases: [], big: false, rare: false, reason: null };
    for (const p of parts.slice(1)) {
      if (p === '!big') e.big = true; else if (p === '!rare') e.rare = true; else e.aliases.push(p);
    }
    return e;
  }

  /* Build the lookup for one category. */
  function buildIndex(cat) {
    const entries = cat.answers.map(parseEntry);
    const keys = []; // {k, weak, e}
    for (const e of entries) {
      const strong = new Set([compact(e.name), ...e.aliases.map(compact), ...(cat.people ? firstNames(e.name) : [])]);
      strong.forEach(k => k && keys.push({ k, weak: false, e }));
      if (cat.people) {
        const toks = norm(e.name).split(' ');
        if (toks.length > 1) {
          const last = toks[toks.length - 1];
          const weak = new Set([last]);
          if (toks.length > 2 && PARTICLES.has(toks[toks.length - 2])) weak.add(toks[toks.length - 2] + last);
          weak.forEach(k => { if (!strong.has(k)) keys.push({ k, weak: true, e }); });
        }
      }
    }
    const decoys = (cat.decoys || []).map(d => {
      const [name, reason] = d.split('|');
      return { name: name.trim(), reason: reason ? reason.trim() : null, k: compact(name), ks: [compact(name), ...firstNames(name)] };
    });
    return { cat, entries, keys, decoys };
  }

  /* Returns {matches: [entry...]} (possibly several = ambiguous) or {decoy} or {} */
  function lookup(index, input) {
    let q = compact(input);
    if (!q) return { matches: [] };
    if (index.cat.numeric) {
      const n = parseNumber(input);
      if (n == null) return { matches: [] };
      q = String(n);
      const hit = index.keys.filter(x => x.k === q).map(x => x.e);
      if (hit.length) return { matches: hit };
      return { matches: [], decoy: { name: q, reason: n > 60 ? 'That\'s more than one dart.' : 'Not with one dart.' } };
    }
    const strongHits = new Set(), weakHits = new Set();
    for (const x of index.keys) if (x.k === q) (x.weak ? weakHits : strongHits).add(x.e);
    if (strongHits.size) return { matches: [...strongHits] };
    if (weakHits.size) return { matches: [...weakHits] };

    // decoys checked exactly before fuzzy, so "Jimmy White" isn't fuzzed into something real
    const exactDecoy = index.decoys.find(d => d.ks.includes(q));
    if (exactDecoy) return { matches: [], decoy: exactDecoy };

    let best = 99, found = new Set(), shortWeak = false;
    for (const x of index.keys) {
      const cap = allowance(x.k.length, x.weak);
      if (cap === 0) continue;
      const d = dist(q, x.k, cap);
      // four letters or fewer: only a swapped pair counts ("bleu" -> "blue", not "pint" -> "pink")
      if (d <= cap && x.k.length <= 4 && [...q].sort().join() !== [...x.k].sort().join()) continue;
      if (d <= cap) {
        if (d < best) { best = d; found = new Set([x.e]); shortWeak = x.weak && x.k.length <= 5; } else if (d === best) { found.add(x.e); if (x.weak && x.k.length <= 5) shortWeak = true; }
      }
    }
    // a typo in a short surname is a guess worth checking with the player ("Jerez" isn't Perez)
    if (found.size) return { matches: [...found], fuzzy: best, confirm: shortWeak };
    // Spelt by ear: the right letters in a muddled order ("richasare" for Risacher). Long words only, same first
    // letter, and the letters must match bar one (two for long names). Only taken if it points at one answer.
    if (q.length >= 6) {
      const ear = new Set();
      for (const x of index.keys) {
        if (x.k.length < 6 || x.k[0] !== q[0] || Math.abs(x.k.length - q.length) > 2) continue;
        if (letterGap(q, x.k) <= (x.k.length >= 9 ? 2 : 1)) ear.add(x.e);
      }
      if (ear.size === 1) return { matches: [...ear], fuzzy: 3, confirm: true };
    }
    const fuzzyDecoy = index.decoys.find(d => d.k.length > 5 && dist(q, d.k, 1) <= 1);
    if (fuzzyDecoy) return { matches: [], decoy: fuzzyDecoy };
    return { matches: [] };
  }

  const api = { norm, compact, parseNumber, dist, buildIndex, lookup, parseEntry };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { root.AT = root.AT || {}; root.AT.matcher = api; }
})(typeof window !== 'undefined' ? window : globalThis);
