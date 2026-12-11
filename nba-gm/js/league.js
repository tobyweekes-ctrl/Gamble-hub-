// ---------- League state: schedule, standings, stats, trades, draft, playoffs, offseason ----------
const L = (() => {
  const CAP = 165000000, TAX = 201000000, APRON = 222000000, MIN_SAL = 1272870;
  const ROSTER_MAX = 18, ROSTER_MIN = 13;
  const SAVE_KEY = 'nbagm_save_v1';
  let G = null;

  // ---------- basic access ----------
  const team = tid => G.teams[tid];
  const P = id => G.pmap[id];
  const roster = tid => G.players.filter(p => p.tid === tid);
  const payroll = tid => roster(tid).reduce((s, p) => s + p.sal, 0) + (G.teams[tid].dead || 0);
  const dateOf = day => U.addDays(G.start, day);
  const seasonKey = () => G.phase === 'playoffs' ? 'p' + G.season : String(G.season);
  const isUser = tid => tid === G.userTid;
  function news(text, type) { G.news.unshift({ day: G.day, date: dateOf(G.day), text, type: type || 'info' }); if (G.news.length > 300) G.news.length = 300; }
  function rebuildMap() { G.pmap = {}; G.players.forEach(p => G.pmap[p.id] = p); G.byDay = {}; G.games.forEach(g => { (G.byDay[g.day] = G.byDay[g.day] || []).push(g); }); }

  // ---------- new game ----------
  function newGame(userTid, opts) {
    const D = JSON.parse(JSON.stringify(window.NBA_DATA));
    G = {
      v: 1, season: D.season, start: (D.season - 1) + '-10-20', userTid, day: 0, phase: 'regular',
      teams: D.teams.map(t => Object.assign(t, { tactics: { pace: 0, focus: 'balanced', def: 'man', dbl: false }, rotation: null, autoRot: true, dead: 0 })),
      players: D.players.map(p => Object.assign(p, { st: {}, morale: 70, tradedDay: -99 })),
      games: [], news: [], history: [], picks: [], nextPid: D.players.length + 1, scoutPts: 8, scoutLevel: 2,
      settings: Object.assign({ clutch: 'normal', autoplayUser: false }, opts || {}),
      dropped: [],
    };
    G.teams[userTid].autoRot = false;
    G.teams.forEach((t, i) => t.rotation = autoRotation(i));
    rebuildMap();
    genSchedule();
    genPicks(G.season); genPicks(G.season + 1);
    G.draftClass = genDraftClass(G.season);
    rebuildMap();
    news(`Welcome, GM of the ${team(userTid).full}! The ${D.seasonLabel} season tips off ${U.fmtDate(G.start, { month: 'long', day: 'numeric' })}.`, 'big');
    return G;
  }

  // ---------- rotations ----------
  function healthy(p) { return !p.inj || p.inj.games <= 0; }
  function autoRotation(tid) {
    const ps = roster(tid).filter(healthy).sort((a, b) => b.ovr - a.ovr);
    const isG = p => p.pos === 'PG' || p.pos === 'SG', isB = p => p.pos === 'C' || (p.pos === 'PF' && p.hgt >= 81);
    let st = ps.slice(0, 5);
    const bench = ps.slice(5);
    const fix = (needFn, cond) => {
      if (cond(st)) return;
      const cand = bench.find(needFn); if (!cand) return;
      // swap out lowest non-critical
      const out = st.slice().reverse().find(p => !needFn(p));
      if (!out) return;
      st[st.indexOf(out)] = cand; bench.splice(bench.indexOf(cand), 1, out);
    };
    fix(isG, s => s.some(isG));
    fix(isB, s => s.some(isB));
    while (st.filter(isB).length > 3) { const out = st.slice().reverse().find(isB); const cand = bench.find(p => !isB(p)); if (!cand) break; st[st.indexOf(out)] = cand; bench.splice(bench.indexOf(cand), 1, out); }
    bench.sort((a, b) => b.ovr - a.ovr);
    const minutes = {};
    st.forEach(p => minutes[p.id] = U.clamp(Math.round(29 + (p.ovr - 76) * 0.55), 24, 37));
    const bm = [24, 20, 16, 13, 8, 0, 0, 0, 0, 0, 0, 0, 0];
    bench.forEach((p, i) => minutes[p.id] = bm[i] || 0);
    roster(tid).filter(p => !healthy(p)).forEach(p => minutes[p.id] = 0);
    // normalise to 240
    let sum = Object.values(minutes).reduce((a, b) => a + b, 0);
    const ids = Object.keys(minutes).filter(k => minutes[k] > 0);
    let guard = 0;
    while (sum !== 240 && guard++ < 500) {
      const id = ids[guard % ids.length];
      if (sum > 240 && minutes[id] > 6) { minutes[id]--; sum--; } else if (sum < 240 && minutes[id] < 38) { minutes[id]++; sum++; }
    }
    return { starters: st.map(p => p.id), minutes };
  }
  function sanitizeRotation(tid) {
    const t = team(tid);
    if (t.autoRot || !t.rotation) { t.rotation = autoRotation(tid); return; }
    const ids = new Set(roster(tid).map(p => p.id));
    t.rotation.starters = t.rotation.starters.filter(id => ids.has(id));
    Object.keys(t.rotation.minutes).forEach(id => { if (!ids.has(+id)) delete t.rotation.minutes[id]; });
    roster(tid).forEach(p => { if (t.rotation.minutes[p.id] == null) t.rotation.minutes[p.id] = 0; });
  }

  // ---------- schedule ----------
  function eulerOrient(n, edges) {
    // edges: [[a,b]] of a 4-regular multigraph; returns oriented edges with in=out
    const adj = Array.from({ length: n }, () => []);
    edges.forEach((e, i) => { adj[e[0]].push(i); adj[e[1]].push(i); });
    const used = new Array(edges.length).fill(false), out = [];
    for (let s = 0; s < n; s++) {
      const stack = [s];
      while (stack.length) {
        const v = stack[stack.length - 1];
        const ei = adj[v].find(i => !used[i]);
        if (ei == null) { stack.pop(); continue; }
        used[ei] = true;
        const w = edges[ei][0] === v ? edges[ei][1] : edges[ei][0];
        out.push([v, w]);
        stack.push(w);
      }
    }
    return out;
  }
  function genSchedule() {
    const T = G.teams, n = T.length;
    const matchups = []; // [home, away]
    const add = (h, a, k) => { for (let i = 0; i < k; i++) matchups.push([h, a]); };
    for (const conf of ['East', 'West']) {
      const ids = T.map((t, i) => i).filter(i => T[i].conf === conf);
      // choose 4-regular "3-game" graph among non-division conference opponents
      let edges = null;
      for (let tries = 0; tries < 500 && !edges; tries++) {
        const deg = {}; ids.forEach(i => deg[i] = 0);
        const cand = [];
        for (let x = 0; x < ids.length; x++) for (let y = x + 1; y < ids.length; y++) if (T[ids[x]].div !== T[ids[y]].div) cand.push([ids[x], ids[y]]);
        U.shuffle(cand);
        const e = [];
        for (const [a, b] of cand) if (deg[a] < 4 && deg[b] < 4) { e.push([a, b]); deg[a]++; deg[b]++; }
        if (ids.every(i => deg[i] === 4)) edges = e;
      }
      const three = new Set(edges.map(([a, b]) => a + '-' + b));
      const oriented = eulerOrient(n, edges);
      for (const [h, a] of oriented) { add(h, a, 2); add(a, h, 1); }
      for (let x = 0; x < ids.length; x++) for (let y = x + 1; y < ids.length; y++) {
        const a = ids[x], b = ids[y];
        if (T[a].div === T[b].div) { add(a, b, 2); add(b, a, 2); }
        else if (!three.has(a + '-' + b) && !three.has(b + '-' + a)) { add(a, b, 2); add(b, a, 2); }
      }
    }
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (T[a].conf !== T[b].conf) { add(a, b, 1); add(b, a, 1); }
    // assign dates
    const asbStart = daysBetween(G.start, G.season + '-02-13'), asbEnd = asbStart + 5;
    const lastDay = daysBetween(G.start, G.season + '-04-12');
    let pool = U.shuffle(matchups.slice());
    const remaining = new Array(n).fill(82);
    const lastPlayed = new Array(n).fill(-9), prevPlayed = new Array(n).fill(-9);
    G.games = [];
    let gid = 1;
    for (let d = 0; pool.length; d++) {
      if (d >= asbStart && d < asbEnd) continue;
      const daysLeft = Math.max(1, lastDay - d + 1 - (d < asbStart ? 5 : 0));
      let target = Math.max(2, Math.round(pool.length / daysLeft * U.r(0.6, 1.4)));
      if (U.dow(dateOf(d)) === 1 || U.dow(dateOf(d)) === 4) target = Math.round(target * 0.75);
      if (d >= lastDay) target = 15;
      const busy = new Set();
      pool.sort((x, y) => (remaining[y[0]] + remaining[y[1]]) - (remaining[x[0]] + remaining[x[1]]) + U.r(-6, 6));
      const left = [];
      let cnt = 0;
      for (const m of pool) {
        const [h, a] = m;
        let ok = cnt < target && !busy.has(h) && !busy.has(a);
        if (ok) for (const t of m) { if (lastPlayed[t] === d - 1 && (prevPlayed[t] === d - 2 || !U.chance(0.35))) ok = false; }
        if (ok) {
          busy.add(h); busy.add(a); cnt++;
          G.games.push({ id: gid++, day: d, h, a, played: false });
          for (const t of m) { prevPlayed[t] = lastPlayed[t]; lastPlayed[t] = d; remaining[t]--; }
        } else left.push(m);
      }
      pool = left;
      if (d > 400) break;
    }
    G.lastRegDay = Math.max(...G.games.map(g => g.day));
    G.deadlineDay = daysBetween(G.start, G.season + '-02-05');
    G.asb = [asbStart, asbEnd];
    rebuildMap();
  }
  function daysBetween(a, b) { return Math.round((new Date(b + 'T12:00:00Z') - new Date(a + 'T12:00:00Z')) / 86400000); }

  // ---------- standings ----------
  function standings() {
    const rec = G.teams.map((t, i) => ({ tid: i, w: 0, l: 0, hw: 0, hl: 0, aw: 0, al: 0, cw: 0, cl: 0, dw: 0, dl: 0, pf: 0, pa: 0, streak: 0, l10: [] }));
    for (const g of G.games) {
      if (!g.played || g.po) continue;
      const hw = g.hs > g.as, H = rec[g.h], A = rec[g.a];
      H.pf += g.hs; H.pa += g.as; A.pf += g.as; A.pa += g.hs;
      const sameConf = G.teams[g.h].conf === G.teams[g.a].conf, sameDiv = G.teams[g.h].div === G.teams[g.a].div;
      const upd = (R, win, home) => {
        if (win) { R.w++; home ? R.hw++ : R.aw++; if (sameConf) R.cw++; if (sameDiv) R.dw++; R.streak = R.streak > 0 ? R.streak + 1 : 1; }
        else { R.l++; home ? R.hl++ : R.al++; if (sameConf) R.cl++; if (sameDiv) R.dl++; R.streak = R.streak < 0 ? R.streak - 1 : -1; }
        R.l10.push(win ? 1 : 0); if (R.l10.length > 10) R.l10.shift();
      };
      upd(H, hw, true); upd(A, !hw, false);
    }
    rec.forEach(r => { r.pct = r.w + r.l ? r.w / (r.w + r.l) : 0; r.diff = r.w + r.l ? (r.pf - r.pa) / (r.w + r.l) : 0; });
    return rec;
  }
  function confRank(conf, st) {
    st = st || standings();
    return st.filter(r => G.teams[r.tid].conf === conf).sort((a, b) => b.pct - a.pct || b.w - a.w || b.cw - a.cw || b.diff - a.diff);
  }

  // ---------- simulation ----------
  function teamPlayersForGame(tid) { return roster(tid); }
  function makeSim(g, opts) {
    for (const tid of [g.h, g.a]) if (!isUser(tid) || team(tid).autoRot) team(tid).rotation = autoRotation(tid); else sanitizeRotation(tid);
    return new GameSim(Object.assign({
      home: { team: team(g.h), players: teamPlayersForGame(g.h) },
      away: { team: team(g.a), players: teamPlayersForGame(g.a) },
      userSide: g.h === G.userTid ? 0 : g.a === G.userTid ? 1 : -1,
      playoffs: !!g.po,
    }, opts || {}));
  }
  function applyResult(g, res) {
    g.played = true; g.hs = res.hs; g.as = res.as; g.ot = res.ot; g.qs = res.q;
    const sk = g.po ? 'p' + G.season : String(G.season);
    res.box.forEach((lines, side) => {
      const tid = side === 0 ? g.h : g.a;
      lines.forEach(l => {
        const p = P(l.pid); if (!p) return;
        const s = p.st[sk] = p.st[sk] || { g: 0, gs: 0, sec: 0, pts: 0, fgm: 0, fga: 0, tpm: 0, tpa: 0, ftm: 0, fta: 0, orb: 0, drb: 0, ast: 0, stl: 0, blk: 0, tov: 0, pf: 0, pm: 0, tid };
        if (l.sec > 0) { s.g++; for (const k of GameSim.BOX_KEYS) s[k] += l[k]; s.gs += l.gs; }
        s.tid = tid;
      });
    });
    // compact box: keep all for user games, top line otherwise (full box kept while recent)
    g.box = res.box.map(lines => lines.filter(l => l.sec > 0).map(l => [l.pid, l.sec, l.pts, l.fgm, l.fga, l.tpm, l.tpa, l.ftm, l.fta, l.orb, l.drb, l.ast, l.stl, l.blk, l.tov, l.pf, l.pm, l.gs]));
    g.top = res.box.map(lines => { const b = lines.slice().sort((x, y) => y.pts - x.pts)[0]; return b ? [b.pid, b.pts, b.orb + b.drb, b.ast] : null; });
    // injuries
    for (const inj of res.injuries) {
      const p = P(inj.pid); if (!p) continue;
      p.inj = { type: inj.type, games: inj.games };
      if (p.tid === G.userTid || p.ovr >= 84) news(`${p.name} (${team(p.tid).abbr}) suffered a ${inj.type.toLowerCase()} — out ~${inj.games} game${inj.games > 1 ? 's' : ''}.`, p.tid === G.userTid ? 'bad' : 'info');
    }
    // injured players on both teams miss a game
    for (const tid of [g.h, g.a]) roster(tid).forEach(p => { if (p.inj && p.inj.games > 0 && !res.injuries.some(i => i.pid === p.id)) { p.inj.games--; if (p.inj.games <= 0) { if (p.tid === G.userTid) news(`${p.name} has returned from injury.`, 'good'); p.inj = null; } } });
    if (g.po) seriesResult(g);
    if (g.h === G.userTid || g.a === G.userTid) {
      const us = g.h === G.userTid, w = us ? g.hs > g.as : g.as > g.hs;
      const opp = team(us ? g.a : g.h);
      news(`${w ? 'W' : 'L'} ${us ? g.hs : g.as}-${us ? g.as : g.hs} ${us ? 'vs' : '@'} ${opp.full}${g.ot ? ' (' + (g.ot > 1 ? g.ot : '') + 'OT)' : ''}`, w ? 'good' : 'bad');
    }
  }
  function trimBoxes() {
    for (const g of G.games) if (g.played && g.box && g.day < G.day - 14 && g.h !== G.userTid && g.a !== G.userTid && !g.po) g.box = null;
  }
  function gamesOn(day) { return G.byDay[day] || []; }
  function userGameOn(day) { return gamesOn(day).find(g => g.h === G.userTid || g.a === G.userTid); }

  // Simulate the current day. skipUser: leave the user's game unplayed (to be played live)
  function simDay(skipUser) {
    if (G.phase !== 'regular' && G.phase !== 'playoffs') return false;
    for (const g of gamesOn(G.day)) {
      if (g.played) continue;
      if (skipUser && (g.h === G.userTid || g.a === G.userTid)) continue;
      const sim = makeSim(g);
      applyResult(g, sim.runToEnd());
    }
    if (gamesOn(G.day).some(g => !g.played)) return false; // user game pending
    endDay();
    return true;
  }
  function endDay() {
    // weekly scouting points
    if (G.phase === 'regular' && G.day % 7 === 6) G.scoutPts += [1, 1, 2, 3][G.scoutLevel] || 2;
    // morale drift, AI moves
    if (G.phase === 'regular' && G.day < G.deadlineDay && U.chance(0.05)) aiTrade();
    G.day++;
    if (G.phase === 'regular' && G.day > G.lastRegDay) { startPlayoffs(); }
    else if (G.phase === 'playoffs') playoffDay();
    if (G.day % 5 === 0) trimBoxes();
  }

  // ---------- trade logic ----------
  const SAL_TABLE = [[55, 1.2], [60, 1.3], [65, 2.6], [70, 6.5], [75, 14], [80, 25], [85, 37], [90, 48], [95, 56], [99, 60]];
  function interp(tab, x) { if (x <= tab[0][0]) return tab[0][1]; for (let i = 1; i < tab.length; i++) if (x <= tab[i][0]) { const [x0, y0] = tab[i - 1], [x1, y1] = tab[i]; return y0 + (y1 - y0) * (x - x0) / (x1 - x0); } return tab[tab.length - 1][1]; }
  function marketSalary(p) {
    const eff = p.ovr + (p.age <= 24 ? (p.pot - p.ovr) * 0.25 : 0);
    let s = interp(SAL_TABLE, eff) * 1e6;
    if (p.age >= 31) s *= Math.max(0.45, 1 - (p.age - 30) * 0.08);
    return Math.max(MIN_SAL, Math.round(s / 10000) * 10000);
  }
  function playerValue(p, tid) {
    const f = p.age <= 20 ? 0.65 : p.age <= 22 ? 0.5 : p.age <= 24 ? 0.3 : p.age <= 26 ? 0.12 : 0;
    const eff = p.ovr + (p.pot - p.ovr) * f;
    let v = Math.pow(Math.max(0, eff - 55) / 10, 2.6);
    if (p.age > 30) v *= Math.max(0.3, 1 - (p.age - 30) * 0.1);
    const surplus = (marketSalary(p) - p.sal) / 1e6;
    v += surplus * Math.min(p.yrs, 3) * 0.06;
    if (p.inj && p.inj.games > 20) v *= 0.75;
    // rebuilding teams prefer youth, contenders prefer present
    if (tid != null && tid >= 0) {
      const st = standings()[tid];
      const contend = st.w + st.l > 10 ? st.pct > 0.55 : teamOvr(tid) >= 80;
      if (contend && p.age >= 27) v *= 1.08;
      if (!contend && p.age <= 24) v *= 1.1;
      if (!contend && p.age >= 30) v *= 0.85;
    }
    return Math.max(0.05, v);
  }
  function pickValue(pk) {
    const st = standings();
    const r = st[pk.orig];
    const games = r.w + r.l;
    const pct = games > 8 ? r.pct : (teamOvr(pk.orig) - 70) / 20;
    const projPick = U.clamp(Math.round(1 + (pct) * 29), 1, 30);
    let v = pk.round === 1 ? interp([[1, 14], [3, 10], [5, 8], [10, 5], [15, 3.5], [20, 2.6], [30, 1.6]], projPick) : 0.4;
    if (pk.season > G.season) v *= 0.85;
    return v;
  }
  function teamOvr(tid) {
    const r = roster(tid).filter(healthy).sort((a, b) => b.ovr - a.ovr).slice(0, 10);
    const w = [0.18, 0.16, 0.14, 0.12, 0.1, 0.08, 0.07, 0.06, 0.05, 0.04];
    let s = 0, ws = 0; r.forEach((p, i) => { s += p.ovr * w[i]; ws += w[i]; });
    return ws ? Math.round(s / ws * 10) / 10 : 0;
  }
  function tradeAllowed() {
    if (G.phase === 'regular') return G.day <= G.deadlineDay;
    return G.phase !== 'playoffs';
  }
  function evaluateTrade(a, b, aPids, bPids, aPicks, bPicks) {
    // a = proposer (user), b = AI. returns {ok, reason, give, get}
    const out = { ok: false, reason: '' };
    if (!tradeAllowed()) { out.reason = 'The trade deadline has passed.'; return out; }
    if (!aPids.length && !bPids.length && !aPicks.length && !bPicks.length) { out.reason = 'Add players or picks.'; return out; }
    const aSalOut = aPids.reduce((s, id) => s + P(id).sal, 0), bSalOut = bPids.reduce((s, id) => s + P(id).sal, 0);
    const aAfter = payroll(a) - aSalOut + bSalOut, bAfter = payroll(b) - bSalOut + aSalOut;
    const rsA = roster(a).length - aPids.length + bPids.length, rsB = roster(b).length - bPids.length + aPids.length;
    if (rsA > ROSTER_MAX) { out.reason = `You would have ${rsA} players (max ${ROSTER_MAX}). Release someone first.`; return out; }
    if (rsB > ROSTER_MAX) { out.reason = `${team(b).abbr} would have too many players (${rsB}).`; return out; }
    if (rsB < ROSTER_MIN - 1) { out.reason = `${team(b).abbr} would not have enough players.`; return out; }
    if (aAfter > CAP && bSalOut > aSalOut * 1.25 + 250000) { out.reason = `Salary mismatch: you're over the cap, so incoming salary (${U.money(bSalOut)}) can't exceed 125% of outgoing (${U.money(aSalOut)}) + $250K.`; return out; }
    if (bAfter > CAP && aSalOut > bSalOut * 1.25 + 250000) { out.reason = `Salary mismatch: ${team(b).abbr} are over the cap and can't take back ${U.money(aSalOut)} for ${U.money(bSalOut)}.`; return out; }
    const recent = [...aPids, ...bPids].map(P).find(p => G.day - p.tradedDay < 14 && G.phase === 'regular');
    if (recent) { out.reason = `${recent.name} was traded recently and can't be moved again yet.`; return out; }
    const get = aPids.reduce((s, id) => s + playerValue(P(id), b), 0) + aPicks.reduce((s, pk) => s + pickValue(pk), 0);
    let give = bPids.reduce((s, id) => s + playerValue(P(id), b), 0) + bPicks.reduce((s, pk) => s + pickValue(pk), 0);
    // AI values its own stars a little more; and roster-filler cost
    give *= 1.06 + (G.settings.tradeDiff === 'hard' ? 0.1 : G.settings.tradeDiff === 'easy' ? -0.05 : 0);
    give += 0.2;
    out.get = get; out.give = give;
    out.ratio = get / Math.max(0.01, give);
    if (get >= give) { out.ok = true; out.reason = U.pick([`${team(b).abbr} accept the deal.`, `"We have a deal." — ${team(b).abbr} front office`]); }
    else if (out.ratio > 0.85) out.reason = `${team(b).abbr}: "We're close. Add a little more value."`;
    else if (out.ratio > 0.6) out.reason = `${team(b).abbr}: "Not enough for us — we'd need significantly more."`;
    else out.reason = `${team(b).abbr}: "That's not a serious offer."`;
    return out;
  }
  function executeTrade(a, b, aPids, bPids, aPicks, bPicks) {
    aPids.forEach(id => { const p = P(id); p.tid = b; p.tradedDay = G.day; });
    bPids.forEach(id => { const p = P(id); p.tid = a; p.tradedDay = G.day; });
    aPicks.forEach(pk => pk.owner = b); bPicks.forEach(pk => pk.owner = a);
    [a, b].forEach(tid => { if (!team(tid).autoRot) sanitizeRotation(tid); else team(tid).rotation = autoRotation(tid); });
    const desc = (pids, picks) => [...pids.map(id => P(id).name), ...picks.map(pickLabel)].join(', ') || 'nothing';
    news(`TRADE: ${team(a).abbr} send ${desc(aPids, aPicks)} to ${team(b).abbr} for ${desc(bPids, bPicks)}.`, 'big');
  }
  function aiTrade() {
    // occasional AI-to-AI trade for a living league
    const tids = U.shuffle(G.teams.map((t, i) => i).filter(i => i !== G.userTid));
    const a = tids[0], b = tids[1];
    const pa = U.pick(roster(a).filter(p => p.ovr >= 70 && p.ovr < 88));
    if (!pa) return;
    const va = playerValue(pa, b);
    const cands = roster(b).filter(p => Math.abs(p.sal - pa.sal) < pa.sal * 0.25 + 2e6 && p.ovr < 88);
    const pb = cands.find(p => { const vb = playerValue(p, a); return vb > va * 0.85 && vb < va * 1.15 && playerValue(pa, b) > vb * 0.95; });
    if (!pb) return;
    executeTrade(a, b, [pa.id], [pb.id], [], []);
  }

  // ---------- picks ----------
  function genPicks(season) { G.teams.forEach((t, i) => { for (const r of [1, 2]) G.picks.push({ id: season + '-' + r + '-' + i, season, round: r, orig: i, owner: i }); }); }
  function pickLabel(pk) { return `${pk.season} ${pk.round === 1 ? '1st' : '2nd'}${pk.orig !== pk.owner ? ' (' + team(pk.orig).abbr + ')' : ''}`; }
  const teamPicks = tid => G.picks.filter(pk => pk.owner === tid && !pk.used).sort((x, y) => x.season - y.season || x.round - y.round);

  // ---------- draft class & scouting ----------
  const FIRST = ['Jalen', 'Marcus', 'Tyrese', 'Darius', 'Cam', 'Jayden', 'Kobe', 'Malik', 'Isaiah', 'Elijah', 'Jamal', 'Trey', 'Devin', 'Caleb', 'Zion', 'Amari', 'Jaylen', 'Keegan', 'Bryce', 'Dylan', 'Mason', 'Ethan', 'Luka', 'Nikola', 'Aleksej', 'Mamadou', 'Ousmane', 'Tidjane', 'Théo', 'Bilal', 'Kel\'el', 'Dashawn', 'Terrence', 'Andre', 'Xavier', 'Micah', 'Noah', 'Owen', 'Brandon', 'Chris', 'Reed', 'Tyler', 'Jordan', 'Kasparas', 'Matas', 'Yanic', 'Rayan', 'Ibou', 'Jahmai', 'Cooper', 'Ace', 'Boogie', 'Tre', 'Javon', 'Omari', 'Khalil', 'Desmond', 'Quentin', 'Rodney', 'Silas', 'Hugo', 'Mateo', 'Joan', 'Nolan', 'Cayden', 'Kiyan', 'Hudson', 'Nate', 'Paul', 'Grant'];
  const LAST = ['Williams', 'Johnson', 'Brown', 'Jackson', 'Harris', 'Robinson', 'Walker', 'Edwards', 'Mitchell', 'Carter', 'Bryant', 'Thompson', 'Coleman', 'Hayes', 'Sanders', 'Fletcher', 'Okafor', 'Diallo', 'Traoré', 'Ndiaye', 'Kovač', 'Petrović', 'Jovanović', 'Bianchi', 'Moreau', 'Dupont', 'Okonkwo', 'Adeyemi', 'Mensah', 'Sutton', 'Pierce', 'Gaines', 'Holloway', 'Banks', 'Whitfield', 'Grayson', 'Rowe', 'McCall', 'Strickland', 'Vaughn', 'Ellison', 'Lowry', 'Booker', 'Duncan', 'Rivers', 'Morrow', 'Kessler', 'Lindqvist', 'Tanaka', 'Haddad', 'Sarr', 'Bamba', 'Fofana', 'Reyes', 'Castillo', 'Ortega', 'Garrison', 'Shepherd', 'Dawkins', 'Prince', 'Lyles', 'Freeman', 'Knight', 'Hart', 'Bell', 'Webb', 'Monroe', 'Bridges', 'Fox', 'Wade'];
  const SCHOOLS = ['Duke', 'Kentucky', 'Kansas', 'North Carolina', 'UCLA', 'Arizona', 'Gonzaga', 'Houston', 'Baylor', 'Michigan', 'UConn', 'Auburn', 'Alabama', 'Tennessee', 'Texas', 'Arkansas', 'Villanova', 'Indiana', 'Purdue', 'Iowa State', 'St. John\'s', 'Florida', 'USC', 'Oregon', 'Louisville', 'Real Madrid (ESP)', 'Partizan (SRB)', 'ASVEL (FRA)', 'Mega Superbet (SRB)', 'NBL Next Stars (AUS)', 'G League Ignite', 'Overtime Elite', 'Žalgiris (LTU)', 'Ratiopharm Ulm (GER)', 'Barcelona (ESP)', 'Paris Basketball (FRA)'];
  function makeAttrs(pos, ovr, hgt) {
    const big = (hgt - 78) / 6;
    const r = (m, s = 7) => U.clamp(Math.round(m + U.gauss(0, s)), 25, 95);
    const b = ovr - 50;
    return {
      ins: r(55 + b * 0.6 + big * 6), mid: r(52 + b * 0.5), tp: r(50 + b * 0.5 - big * 8, 10), ft: r(68 - big * 6, 9),
      pas: r(50 + b * 0.5 - big * 8), hnd: r(54 + b * 0.5 - big * 10), orb: r(45 + big * 12), drb: r(50 + big * 12),
      stl: r(55 + b * 0.3), blk: r(42 + big * 14), pd: r(54 + b * 0.4 - big * 4), id: r(50 + b * 0.4 + big * 9),
      ath: r(72 + b * 0.3, 9), iq: r(48 + b * 0.5), sta: r(76, 8),
    };
  }
  function genProspect(season, i, forFA) {
    const pos = U.pick(['PG', 'SG', 'SF', 'PF', 'C', 'SG', 'SF', 'PF']);
    const hgt = { PG: 75, SG: 77, SF: 79, PF: 81, C: 83 }[pos] + U.ri(-2, 2);
    const age = U.wpick([19, 19, 20, 20, 21, 22, 23], () => 1);
    // talent distribution: a few elite prospects
    const tier = i < 3 ? 2 : i < 12 ? 1 : 0;
    const pot = U.clamp(Math.round(tier === 2 ? U.r(80, 92) : tier === 1 ? U.r(70, 84) : U.r(52, 76)), 45, 95);
    let ovr = U.clamp(Math.round(pot - U.r(10, 26) + (age - 19) * 2.2), 44, 74);
    if (ovr > pot) ovr = pot;
    const id = G.nextPid++;
    const usg = U.clamp(15 + (ovr - 55) * 0.4 + U.gauss(0, 2), 10, 28);
    const p = {
      id, espn: 0, name: U.pick(FIRST) + ' ' + U.pick(LAST), pos, age, hgt, wgt: Math.round(180 + (hgt - 72) * 6.5 + U.r(-10, 15)), jersey: '', exp: 0,
      college: U.pick(SCHOOLS), ovr, pot, a: makeAttrs(pos, ovr, hgt), usg: Math.round(usg * 10) / 10,
      t3: U.clamp(0.42 - (hgt - 77) * 0.06 + U.r(-0.1, 0.1), 0.02, 0.6), ftr: U.r(0.15, 0.4), sal: 0, yrs: 0, inj: null, real: null, st: {}, morale: 70, tradedDay: -99,
      tid: forFA ? -1 : -2, draftYear: season,
    };
    p.first = p.name.split(' ')[0]; p.last = p.name.split(' ').slice(1).join(' ');
    // scouting info: public (media) estimate and user's estimate
    const err = 7;
    p.sc = { err: 7, perr: 9, eo: Math.round(ovr + U.gauss(0, 4)), ep: Math.round(pot + U.gauss(0, 6)), mo: 0, mp: 0, times: 0 };
    p.sc.mo = Math.round(ovr + U.gauss(0, err)); p.sc.mp = Math.round(pot + U.gauss(0, err + 2));
    p.sc.uo = Math.round(ovr + U.gauss(0, p.sc.err)); p.sc.up = Math.round(pot + U.gauss(0, p.sc.perr));
    return p;
  }
  function genDraftClass(season) {
    const cls = [];
    for (let i = 0; i < 72; i++) { const p = genProspect(season, i); G.players.push(p); cls.push(p.id); }
    return cls;
  }
  const prospects = () => G.players.filter(p => p.tid === -2);
  function scout(pid) {
    const p = P(pid); if (!p || p.tid !== -2) return 'Not a prospect';
    if (G.scoutPts < 1) return 'No scouting points left — they refill weekly.';
    G.scoutPts--;
    p.sc.times++;
    p.sc.err = Math.max(1, p.sc.err * 0.55); p.sc.perr = Math.max(1.5, p.sc.perr * 0.6);
    p.sc.uo = Math.round(p.ovr + U.gauss(0, p.sc.err)); p.sc.up = Math.round(p.pot + U.gauss(0, p.sc.perr));
    return null;
  }

  // ---------- playoffs ----------
  function startPlayoffs() {
    G.phase = 'playoffs';
    const st = standings();
    G.po = { round: 0, series: [], seeds: {}, playin: [] };
    for (const conf of ['East', 'West']) {
      const r = confRank(conf, st).map(x => x.tid);
      G.po.seeds[conf] = r;
      // play-in: 7v8 (winner = 7 seed), 9v10, loser(7v8) v winner(9v10) => 8 seed
      G.po.playin.push({ conf, stage: 'A', h: r[6], a: r[7] }, { conf, stage: 'B', h: r[8], a: r[9] });
    }
    G.poDay = G.day + 2;
    news(`The regular season is over! Play-in tournament begins ${U.fmtDate(dateOf(G.poDay))}.`, 'big');
    awardsRegular(st);
    G.day = G.poDay;
    schedulePlayinGames();
  }
  function schedulePlayinGames() {
    let gid = Math.max(...G.games.map(g => g.id)) + 1;
    for (const pi of G.po.playin) if (!pi.gid && pi.h != null && pi.a != null) {
      const g = { id: gid++, day: G.day, h: pi.h, a: pi.a, played: false, po: { playin: pi.stage, conf: pi.conf } };
      pi.gid = g.id; G.games.push(g);
    }
    rebuildMap();
  }
  function seriesResult(g) {
    if (g.po.playin) {
      const pi = G.po.playin.find(x => x.gid === g.id);
      pi.w = g.hs > g.as ? g.h : g.a; pi.l = pi.w === g.h ? g.a : g.h;
      return;
    }
    const s = G.po.series.find(x => x.id === g.po.sid);
    if (g.hs > g.as ? g.h === s.hi : g.a === s.hi) s.wh++; else s.wl++;
    if (s.wh === 4 || s.wl === 4) {
      s.winner = s.wh === 4 ? s.hi : s.lo;
      news(`${team(s.winner).full} win the series ${Math.max(s.wh, s.wl)}-${Math.min(s.wh, s.wl)} over ${team(s.winner === s.hi ? s.lo : s.hi).full}.`, s.winner === G.userTid ? 'good' : s.hi === G.userTid || s.lo === G.userTid ? 'bad' : 'big');
    }
  }
  function playoffDay() {
    // called after each playoff day ends; schedule next games
    const po = G.po;
    if (po.round === 0) {
      for (const conf of ['East', 'West']) {
        const A = po.playin.find(x => x.conf === conf && x.stage === 'A'), B = po.playin.find(x => x.conf === conf && x.stage === 'B');
        let C = po.playin.find(x => x.conf === conf && x.stage === 'C');
        if (A.w != null && B.w != null && !C) { C = { conf, stage: 'C', h: A.l, a: B.w }; po.playin.push(C); }
      }
      if (po.playin.filter(x => x.stage === 'C').length === 2 && po.playin.every(x => x.w != null)) {
        for (const conf of ['East', 'West']) {
          const r = po.seeds[conf];
          const s7 = po.playin.find(x => x.conf === conf && x.stage === 'A').w, s8 = po.playin.find(x => x.conf === conf && x.stage === 'C').w;
          const seeds = [r[0], r[1], r[2], r[3], r[4], r[5], s7, s8];
          po.finalSeeds = po.finalSeeds || {}; po.finalSeeds[conf] = seeds;
          [[0, 7], [3, 4], [2, 5], [1, 6]].forEach(([x, y], k) => po.series.push({ id: conf + '1-' + k, round: 1, conf, slot: k, hi: seeds[x], lo: seeds[y], hs: x + 1, ls: y + 1, wh: 0, wl: 0 }));
        }
        po.round = 1;
        news('The playoffs begin! First-round matchups are set.', 'big');
      } else { schedulePlayinGames(); return; }
    }
    // advance rounds
    const cur = po.series.filter(s => s.round === po.round);
    if (cur.every(s => s.winner != null)) {
      if (po.round === 4) { finishPlayoffs(cur[0]); return; }
      po.round++;
      const prev = cur;
      if (po.round <= 3) {
        for (const conf of ['East', 'West']) {
          const pc = prev.filter(s => s.conf === conf).sort((a, b) => a.slot - b.slot);
          for (let k = 0; k < pc.length; k += 2) {
            const w1 = pc[k].winner, w2 = pc[k + 1].winner;
            const s1 = w1 === pc[k].hi ? pc[k].hs : pc[k].ls, s2 = w2 === pc[k + 1].hi ? pc[k + 1].hs : pc[k + 1].ls;
            const hiFirst = s1 < s2 || (s1 === s2 && standings()[w1].pct >= standings()[w2].pct);
            po.series.push({ id: conf + po.round + '-' + (k / 2), round: po.round, conf, slot: k / 2, hi: hiFirst ? w1 : w2, lo: hiFirst ? w2 : w1, hs: Math.min(s1, s2), ls: Math.max(s1, s2), wh: 0, wl: 0 });
          }
        }
      } else {
        const e = prev.find(s => s.conf === 'East').winner, w = prev.find(s => s.conf === 'West').winner;
        const st = standings();
        const hi = st[e].pct >= st[w].pct ? e : w;
        po.series.push({ id: 'F', round: 4, conf: 'Finals', slot: 0, hi, lo: hi === e ? w : e, wh: 0, wl: 0 });
        news(`NBA Finals: ${team(e).full} vs ${team(w).full}!`, 'big');
      }
    }
    // schedule next game of each active series
    let gid = Math.max(...G.games.map(g => g.id)) + 1;
    for (const s of po.series.filter(s => s.round === po.round && s.winner == null)) {
      const n = s.wh + s.wl; // 2-2-1-1-1
      const hiHome = [0, 1, 4, 6].includes(n);
      G.games.push({ id: gid++, day: G.day, h: hiHome ? s.hi : s.lo, a: hiHome ? s.lo : s.hi, played: false, po: { sid: s.id, round: s.round, game: n + 1 } });
    }
    rebuildMap();
  }
  function finishPlayoffs(fin) {
    const champ = fin.winner;
    G.phase = 'draft';
    const st = standings();
    const h = G.history.find(x => x.season === G.season) || { season: G.season };
    h.champ = champ; h.runnerUp = fin.winner === fin.hi ? fin.lo : fin.hi; h.finals = `${Math.max(fin.wh, fin.wl)}-${Math.min(fin.wh, fin.wl)}`;
    h.userRec = `${st[G.userTid].w}-${st[G.userTid].l}`;
    if (!G.history.includes(h)) G.history.push(h);
    news(`🏆 The ${team(champ).full} are NBA champions!`, champ === G.userTid ? 'good' : 'big');
    startOffseason();
  }
  function awardsRegular(st) {
    const sk = String(G.season);
    const score = p => { const s = p.st[sk]; if (!s || s.g < 50) return -1; const g = s.g; return (s.pts + 1.2 * (s.orb + s.drb) + 1.5 * s.ast + 2 * (s.stl + s.blk) - s.tov - (s.fga - s.fgm) * 0.4) / g + st[p.tid].pct * 12; };
    const pool = G.players.filter(p => p.tid >= 0);
    const mvp = pool.slice().sort((a, b) => score(b) - score(a))[0];
    const roy = pool.filter(p => p.exp === 0).sort((a, b) => score(b) - score(a))[0];
    const dscore = p => { const s = p.st[sk]; if (!s || s.g < 50) return -1; return (s.stl * 1.4 + s.blk * 1.4 + s.drb * 0.3) / s.g + (p.a.pd + p.a.id) / 40 + st[p.tid].pct * 3; };
    const dpoy = pool.slice().sort((a, b) => dscore(b) - dscore(a))[0];
    const h = { season: G.season, mvp: mvp && mvp.id, roy: roy && roy.id, dpoy: dpoy && dpoy.id };
    G.history.push(h);
    if (mvp) news(`${mvp.name} (${team(mvp.tid).abbr}) is named MVP.`, 'big');
    if (dpoy) news(`${dpoy.name} (${team(dpoy.tid).abbr}) wins Defensive Player of the Year.`, 'big');
    if (roy) news(`${roy.name} (${team(roy.tid).abbr}) wins Rookie of the Year.`, 'big');
  }

  // ---------- offseason ----------
  function startOffseason() {
    // progression & aging
    const changes = [];
    for (const p of G.players) {
      if (p.tid < -1 || p.retired) continue;
      const old = p.ovr;
      progressPlayer(p);
      if (p.tid === G.userTid && p.ovr !== old) changes.push(`${p.name} ${old}→${p.ovr}`);
    }
    if (changes.length) news('Player development: ' + changes.join(', '), 'info');
    // retirements
    for (const p of G.players) {
      if (p.tid < -1 || p.retired) continue;
      if ((p.age >= 36 && U.chance(0.35 + (p.age - 36) * 0.15)) || (p.age >= 33 && p.ovr < 68 && U.chance(0.5)) || (p.age >= 39)) {
        p.retired = true; p.prevTid = p.tid; p.tid = -3;
        if (p.ovr >= 78) news(`${p.name} has announced his retirement.`, 'big');
      }
    }
    // draft lottery & order
    const st = standings();
    const playoffTeams = new Set(G.po.series.filter(s => s.round === 1).flatMap(s => [s.hi, s.lo]));
    const lottery = st.filter(r => !playoffTeams.has(r.tid)).sort((a, b) => a.pct - b.pct || U.r(-1, 1)).map(r => r.tid);
    const odds = [140, 140, 140, 125, 105, 90, 75, 60, 45, 30, 20, 15, 10, 5];
    const top4 = [];
    while (top4.length < 4) { const t = U.wpick(lottery.filter(x => !top4.includes(x)), x => odds[lottery.indexOf(x)]); top4.push(t); }
    const lotOrder = top4.concat(lottery.filter(x => !top4.includes(x)));
    const po = G.po.series;
    const roundOut = tid => { let r = 0; po.forEach(s => { if ((s.hi === tid || s.lo === tid)) r = Math.max(r, s.round + (s.winner === tid ? 1 : 0)); }); return r; };
    const rest = st.filter(r => playoffTeams.has(r.tid)).sort((a, b) => roundOut(a.tid) - roundOut(b.tid) || a.pct - b.pct).map(r => r.tid);
    const order = lotOrder.concat(rest);
    G.draft = { order: [], idx: 0, lottery: lotOrder.slice(0, 14) };
    for (const round of [1, 2]) order.forEach((tid, i) => {
      const pk = G.picks.find(x => x.season === G.season && x.round === round && x.orig === tid);
      G.draft.order.push({ pick: (round - 1) * 30 + i + 1, round, orig: tid, owner: pk ? pk.owner : tid, pid: null });
    });
    const up = G.draft.order.find(o => o.orig === G.userTid && o.round === 1);
    news(`Draft lottery: ${team(lotOrder[0]).full} win the #1 pick!${up && up.pick <= 14 ? ` Your pick: #${up.pick}.` : ''}`, 'big');
    G.scoutPts += 10;
  }
  function progressPlayer(p) {
    p.age++;
    let d;
    if (p.age <= 21) d = U.gauss(4, 3); else if (p.age <= 24) d = U.gauss(2.5, 2.5); else if (p.age <= 27) d = U.gauss(0.8, 2);
    else if (p.age <= 30) d = U.gauss(-0.5, 2); else if (p.age <= 33) d = U.gauss(-2.2, 2); else d = U.gauss(-4, 2.5);
    if (p.age <= 25 && p.ovr + d > p.pot) d = Math.max(0, p.pot - p.ovr) + U.gauss(0, 1);
    d = Math.round(d);
    const nv = U.clamp(p.ovr + d, 40, 99);
    const delta = nv - p.ovr;
    p.ovr = nv;
    for (const k in p.a) { if (k === 'ath' && p.age > 28) p.a[k] = U.clamp(p.a[k] - U.ri(1, 4), 25, 99); else p.a[k] = U.clamp(p.a[k] + Math.round(delta * U.r(0.4, 1.3)), 25, 99); }
    if (p.age <= 24) p.pot = U.clamp(Math.round(p.pot + U.gauss(0, 2.5)), p.ovr, 99); else p.pot = Math.max(p.ovr, Math.min(p.pot, p.ovr + Math.max(0, 27 - p.age) * 2));
    if (p.inj) p.inj = null;
    p.usg = U.clamp(p.usg + delta * 0.35, 9, 38);
  }
  const ROOKIE_SCALE = [13.8, 12.3, 11.1, 10, 9.1, 8.3, 7.5, 6.9, 6.3, 5.9, 5.6, 5.3, 5, 4.8, 4.5, 4.3, 4.1, 3.9, 3.7, 3.5, 3.4, 3.2, 3.1, 3, 2.9, 2.8, 2.8, 2.7, 2.6, 2.6];
  function draftPlayer(pid) {
    const slot = G.draft.order[G.draft.idx];
    const p = P(pid);
    p.tid = slot.owner; p.exp = 0;
    p.sal = slot.round === 1 ? Math.round(ROOKIE_SCALE[slot.pick - 1] * 1e6) : MIN_SAL;
    p.yrs = slot.round === 1 ? 5 : 3; // incl. the season about to roll over p.draft = { year: G.season, pick: slot.pick, round: slot.round, tid: slot.owner };
    p.jersey = String(U.ri(0, 99));
    slot.pid = pid;
    const pk = G.picks.find(x => x.season === G.season && x.round === slot.round && x.orig === slot.orig); if (pk) pk.used = true;
    G.draft.idx++;
    if (slot.round === 1 && slot.pick <= 5 || slot.owner === G.userTid) news(`Pick #${slot.pick}: ${team(slot.owner).full} select ${p.name} (${p.pos}, ${p.college}).`, slot.owner === G.userTid ? 'good' : 'info');
  }
  function aiDraftPick() {
    const slot = G.draft.order[G.draft.idx];
    const pool = prospects();
    const best = pool.map(p => ({ p, v: p.sc.mp * 0.65 + p.sc.mo * 0.35 + U.gauss(0, 2.5) })).sort((a, b) => b.v - a.v)[0];
    if (best) draftPlayer(best.p.id);
    else G.draft.idx++;
    return slot;
  }
  function draftDone() { return !G.draft || G.draft.idx >= G.draft.order.length; }
  function finishDraft() {
    // undrafted prospects become free agents
    prospects().forEach(p => { p.tid = -1; p.sal = MIN_SAL; p.yrs = 1; });
    G.phase = 'resign';
    // expiring contracts
    G.expiring = G.players.filter(p => p.tid >= 0 && p.yrs <= 1 && !(p.draft && p.draft.year === G.season)).map(p => p.id);
    G.players.filter(p => G.expiring.includes(p.id)).forEach(p => { p.ask = askFor(p); });
    news(`The draft is complete. ${G.expiring.filter(id => P(id).tid === G.userTid).length} of your players have expiring contracts — decide who to re-sign.`, 'big');
  }
  function prefYears(p) { return p.age < 26 ? 4 : p.age < 29 ? 3 : p.age < 32 ? 2 : 1; }
  function askFor(p) { return { sal: Math.round(marketSalary(p) * U.r(0.95, 1.12) / 10000) * 10000, yrs: prefYears(p) }; }
  function offerAccepted(p, sal, yrs) {
    const ask = p.ask || askFor(p);
    const mult = 1 + Math.abs(yrs - ask.yrs) * 0.05;
    return sal >= ask.sal * mult;
  }
  function resign(pid, sal, yrs) {
    const p = P(pid);
    if (!offerAccepted(p, sal, yrs)) return false;
    p.sal = sal; p.yrs = yrs + 1; // +1: decremented at new season rollover
    p.resigned = true;
    G.expiring = G.expiring.filter(id => id !== pid);
    news(`${p.name} re-signs with the ${team(p.tid).full}: ${yrs} yr / ${U.money(sal)} per year.`, p.tid === G.userTid ? 'good' : 'info');
    return true;
  }
  function startFreeAgency() {
    // AI teams re-sign their own expiring players they value
    for (const id of G.expiring.slice()) {
      const p = P(id);
      if (p.tid === G.userTid) continue;
      if (p.ovr >= 72 && U.chance(0.7) && payroll(p.tid) + p.ask.sal < APRON) resign(id, p.ask.sal, p.ask.yrs);
    }
    for (const id of G.expiring) { const p = P(id); p.prevTid = p.tid; p.tid = -1; p.ask = askFor(p); }
    G.expiring = [];
    G.players.filter(p => p.tid === -1).forEach(p => { if (!p.ask) p.ask = askFor(p); });
    G.phase = 'fa';
    G.faDay = 0;
    news('Free agency is open!', 'big');
  }
  const freeAgents = () => G.players.filter(p => p.tid === -1 && !p.retired);
  function canSign(tid, sal) {
    if (roster(tid).length >= ROSTER_MAX) return 'Roster is full (max ' + ROSTER_MAX + ').';
    if (sal > MIN_SAL * 1.8 && payroll(tid) + sal > CAP) return `Not enough cap space (payroll ${U.money(payroll(tid))}, cap ${U.money(CAP)}). Only minimum deals allowed.`;
    return null;
  }
  function signFA(tid, pid, sal, yrs) {
    const p = P(pid);
    const why = canSign(tid, sal); if (why) return why;
    if (tid === G.userTid && !offerAccepted(p, sal, yrs)) return `${p.name} rejects the offer. He's asking ~${U.money(p.ask.sal)} for ${p.ask.yrs} yr.`;
    p.tid = tid; p.sal = sal; p.yrs = G.phase === 'fa' ? yrs + 1 : yrs; p.tradedDay = G.day;
    if (!team(tid).autoRot) sanitizeRotation(tid);
    news(`${team(tid).full} sign ${p.name} (${p.ovr} OVR): ${yrs} yr / ${U.money(sal)}.`, tid === G.userTid ? 'good' : 'info');
    return null;
  }
  function aiFreeAgency(rounds) {
    for (let r = 0; r < rounds; r++) {
      const fas = freeAgents().sort((a, b) => b.ovr - a.ovr);
      for (const tid of U.shuffle(G.teams.map((t, i) => i).filter(i => i !== G.userTid))) {
        const n = roster(tid).length;
        if (n >= 15) continue;
        const space = CAP - payroll(tid);
        const p = fas.find(x => x.tid === -1 && (x.ask.sal <= space || x.ask.sal <= MIN_SAL * 1.5 || (n < 13 && x.ovr < 70)));
        if (!p) continue;
        const sal = p.ask.sal <= space ? p.ask.sal : MIN_SAL;
        signFA(tid, p.id, sal, p.ask.yrs);
      }
    }
  }
  function autoFill(tid) {
    const signed = [];
    while (roster(tid).length < 13) {
      const p = freeAgents().sort((a, b) => b.ovr - a.ovr)[0];
      if (!p) break;
      p.ask = { sal: MIN_SAL, yrs: 1 };
      if (signFA(tid, p.id, MIN_SAL, 1)) break;
      signed.push(p.name);
    }
    return signed;
  }
  function startNewSeason() {
    aiFreeAgency(6);
    // AI teams trim rosters to 15
    G.teams.forEach((t, tid) => {
      if (tid === G.userTid) return;
      const r = roster(tid).sort((a, b) => playerValue(a) - playerValue(b));
      while (r.length > 15) { const p = r.shift(); p.tid = -1; }
    });
    G.season++;
    G.start = (G.season - 1) + '-10-20';
    G.day = 0; G.phase = 'regular';
    G.players.forEach(p => { if (p.tid >= 0) { p.yrs = Math.max(1, p.yrs - 1); p.exp = (p.exp || 0) + (p.st[String(G.season - 1)] ? 1 : 0); p.resigned = false; } });
    // reset remaining FA contracts
    G.players.filter(p => p.tid === -1).forEach(p => { p.ask = askFor(p); });
    G.teams.forEach(t => t.dead = 0);
    G.games = []; G.po = null; G.draft = null;
    genSchedule();
    G.picks = G.picks.filter(pk => pk.season >= G.season);
    genPicks(G.season + 1);
    // remove long-gone free agents to keep save small
    G.players = G.players.filter(p => !(p.tid === -3 && !p.st[String(G.season - 1)] && !p.st[String(G.season - 2)]));
    G.draftClass = genDraftClass(G.season);
    G.teams.forEach((t, i) => { if (t.autoRot || i !== G.userTid) t.rotation = autoRotation(i); else sanitizeRotation(i); });
    rebuildMap();
    news(`The ${G.season - 1}-${String(G.season).slice(2)} season begins!`, 'big');
  }
  function release(pid) {
    const p = P(pid);
    const t = team(p.tid);
    t.dead = (t.dead || 0) + (p.sal > MIN_SAL * 1.5 ? Math.round(p.sal * 0.5) : 0);
    news(`${t.full} release ${p.name}.`, 'info');
    const tid = p.tid;
    p.tid = -1; p.ask = askFor(p); p.ask.sal = Math.min(p.ask.sal, Math.max(MIN_SAL, Math.round(p.ask.sal * 0.6))); p.ask.yrs = 1;
    sanitizeRotation(tid);
  }

  // ---------- save/load ----------
  function save() {
    try {
      const s = Object.assign({}, G); delete s.pmap; delete s.byDay;
      localStorage.setItem(SAVE_KEY, JSON.stringify(s));
      return true;
    } catch (e) {
      // drop old box scores and retry
      G.games.forEach(g => { if (g.h !== G.userTid && g.a !== G.userTid) g.box = null; });
      try { const s = Object.assign({}, G); delete s.pmap; delete s.byDay; localStorage.setItem(SAVE_KEY, JSON.stringify(s)); return true; } catch (e2) { console.error(e2); return false; }
    }
  }
  function load(json) {
    const raw = json || localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    G = JSON.parse(raw); rebuildMap(); return G;
  }
  function hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } }
  function wipe() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { } G = null; }
  function exportSave() { const s = Object.assign({}, G); delete s.pmap; delete s.byDay; return JSON.stringify(s); }

  return {
    get G() { return G; }, CAP, TAX, APRON, MIN_SAL, ROSTER_MAX, ROSTER_MIN,
    newGame, team, P, roster, payroll, dateOf, seasonKey, standings, confRank, autoRotation, sanitizeRotation, makeSim, applyResult,
    simDay, endDay, gamesOn, userGameOn, teamOvr, playerValue, pickValue, evaluateTrade, executeTrade, teamPicks, pickLabel,
    prospects, scout, draftPlayer, aiDraftPick, draftDone, finishDraft, resign, offerAccepted, askFor, startFreeAgency, freeAgents,
    signFA, canSign, aiFreeAgency, autoFill, startNewSeason, release, marketSalary, save, load, hasSave, wipe, exportSave, healthy, news, rebuildMap, tradeAllowed, daysBetween,
  };
})();
if (typeof module !== 'undefined') module.exports = L;
