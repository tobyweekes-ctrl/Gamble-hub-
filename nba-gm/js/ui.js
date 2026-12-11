// ---------- Core UI: shell, dashboard, calendar, standings, stats, rosters, modals ----------
const UI = (() => {
  const $ = s => document.querySelector(s);
  const esc = U.esc;
  const st = { view: 'home', arg: null, calMonth: null, calSel: null, rosterTid: null, sort: null, leaders: 'pts', statsSort: 'pts', busy: false };
  const ACT = {}, CHG = {};
  const G = () => L.G;

  // ---------- small render helpers ----------
  const logo = (t, size = 28) => `<span class="tlogo" style="width:${size}px;height:${size}px;background:${t.color};color:${t.alt === '#ffffff' || t.alt === '#000000' ? '#fff' : t.alt};font-size:${size * 0.34}px">${esc(t.abbr)}<img src="https://a.espncdn.com/i/teamlogos/nba/500/${espnAbbr(t.abbr)}.png" onerror="this.remove()" loading="lazy" alt=""></span>`;
  function espnAbbr(a) { return ({ GSW: 'gs', NOP: 'no', NYK: 'ny', SAS: 'sa', UTA: 'utah', WAS: 'wsh' }[a] || a).toLowerCase(); }
  const head = (p, size = 40) => `<span class="head" style="width:${size}px;height:${size}px"><span class="init">${esc((p.first || p.name)[0] + (p.last || ' ')[0])}</span>${p.espn ? `<img src="https://a.espncdn.com/i/headshots/nba/players/full/${p.espn}.png" onerror="this.remove()" loading="lazy" alt="">` : ''}</span>`;
  const ovr = (o, cls = '') => `<span class="ovr ${cls}" style="background:${U.ovrColor(o)}">${o}</span>`;
  const plink = p => `<a class="plink" data-act="player" data-id="${p.id}">${esc(p.name)}</a>`;
  const tlink = tid => { const t = L.team(tid); return `<a class="tlink" data-act="team" data-tid="${tid}">${esc(t.abbr)}</a>`; };
  const injTag = p => p.inj && p.inj.games > 0 ? `<span class="tag red" title="${esc(p.inj.type)}">INJ ${p.inj.games}g</span>` : '';
  function rec(tid, s) { s = s || L.standings(); const r = s[tid]; return `${r.w}-${r.l}`; }
  function perGame(p, key) {
    const s = p.st[key || L.seasonKey()] || p.st[String(G().season)];
    if (!s || !s.g) return null;
    const g = s.g;
    return { g, gs: s.gs, min: s.sec / 60 / g, pts: s.pts / g, reb: (s.orb + s.drb) / g, ast: s.ast / g, stl: s.stl / g, blk: s.blk / g, tov: s.tov / g, fg: s.fga ? s.fgm / s.fga : 0, tp: s.tpa ? s.tpm / s.tpa : 0, ft: s.fta ? s.ftm / s.fta : 0, tpm: s.tpm / g, pm: s.pm / g, raw: s };
  }
  function toast(msg, type) {
    const el = document.createElement('div'); el.className = 'toast ' + (type || ''); el.innerHTML = msg;
    $('#toasts').appendChild(el); setTimeout(() => el.classList.add('out'), 3200); setTimeout(() => el.remove(), 3800);
  }
  function modal(html, cls) {
    const root = $('#modal-root');
    root.innerHTML = `<div class="modal-bg" data-act="closeModal"><div class="modal ${cls || ''}"><button class="x" data-act="closeModal">✕</button>${html}</div></div>`;
  }
  function ask(msg, yes) {
    return new Promise(res => {
      const el = document.createElement('div'); el.className = 'ask-bg';
      el.innerHTML = `<div class="ask"><p>${esc(msg)}</p><div class="btnrow center"><button class="btn primary" data-a="1">${esc(yes || 'Yes')}</button><button class="btn" data-a="0">Cancel</button></div></div>`;
      el.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b && e.target !== el) return; e.stopPropagation(); el.remove(); res(!!(b && b.dataset.a === '1')); });
      document.body.appendChild(el);
    });
  }
  function closeModal() { $('#modal-root').innerHTML = ''; }
  ACT.closeModal = (d, el, e) => { if (el && el.classList.contains('modal-bg') && e && e.target !== el) return; closeModal(); };

  // ---------- shell ----------
  const NAV = [
    ['home', '🏠', 'Dashboard'], ['calendar', '📅', 'Calendar'], ['roster', '👥', 'Roster'], ['rotation', '🔁', 'Rotation & Tactics'],
    ['trade', '🤝', 'Trades'], ['draft', '🔎', 'Scouting & Draft'], ['fa', '✍️', 'Free Agents'], ['standings', '📊', 'Standings'],
    ['playoffs', '🏆', 'Playoffs'], ['stats', '📈', 'League Stats'], ['teams', '🏀', 'Teams'], ['finances', '💰', 'Finances'], ['news', '📰', 'News'], ['history', '📜', 'History'], ['settings', '⚙️', 'Settings'],
  ];
  function shell() {
    const g = G(), t = L.team(g.userTid);
    document.documentElement.style.setProperty('--team', t.color);
    document.documentElement.style.setProperty('--team2', t.alt);
    const s = L.standings();
    const phaseLabel = { regular: 'Regular Season', playoffs: 'Playoffs', draft: 'Draft', resign: 'Re-signing', fa: 'Free Agency' }[g.phase];
    $('#topbar').innerHTML = `
      <div class="tb-team">${logo(t, 40)}<div><div class="tb-name">${esc(t.full)}</div><div class="tb-sub">${rec(g.userTid, s)} · ${phaseLabel} · ${g.season - 1}-${String(g.season).slice(2)}</div></div></div>
      <div class="tb-date">${g.phase === 'regular' || g.phase === 'playoffs' ? U.fmtDate(L.dateOf(g.day), { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) : 'Offseason'}</div>
      <div class="tb-actions">${simControls()}</div>`;
    $('#side').innerHTML = NAV.map(([v, i, n]) => `<a class="nav ${st.view === v ? 'on' : ''}" data-act="go" data-v="${v}"><span>${i}</span>${n}</a>`).join('');
  }
  function simControls() {
    const g = G();
    if (g.phase === 'regular' || g.phase === 'playoffs') {
      const ug = L.userGameOn(g.day);
      const main = ug && !ug.played ? `<button class="btn primary" data-act="playToday">▶ Play Today's Game</button>` : `<button class="btn primary" data-act="simNextGame">⏭ To Next Game</button>`;
      return `${main}
        <div class="dd"><button class="btn">Sim ▾</button><div class="dd-menu">
          <a data-act="simDays" data-n="1">Sim 1 day</a><a data-act="simDays" data-n="7">Sim 1 week</a><a data-act="simDays" data-n="30">Sim 1 month</a>
          ${g.phase === 'regular' && g.day <= g.deadlineDay ? '<a data-act="simTo" data-to="deadline">Sim to trade deadline</a>' : ''}
          ${g.phase === 'regular' ? '<a data-act="simTo" data-to="playoffs">Sim to playoffs</a>' : '<a data-act="simTo" data-to="end">Sim to end of playoffs</a>'}
        </div></div>
        <button class="btn ghost" data-act="save" title="Save">💾</button>`;
    }
    const next = { draft: L.draftDone() ? ['finishDraft', 'Finish Draft →'] : ['go', 'Go to Draft'], resign: ['startFA', 'Start Free Agency →'], fa: ['newSeason', 'Start Next Season →'] }[g.phase];
    return `<button class="btn primary" data-act="${next[0]}" data-v="draft">${next[1]}</button><button class="btn ghost" data-act="save">💾</button>`;
  }
  function render() {
    if (!G()) return;
    shell();
    const fn = VIEWS[st.view] || VIEWS.home;
    $('#main').innerHTML = fn(st.arg);
    $('#main').scrollTop = 0;
  }
  function go(v, arg) { st.view = v; st.arg = arg; render(); window.scrollTo(0, 0); }
  ACT.go = d => go(d.v, d.arg);

  const VIEWS = {};

  // ---------- dashboard ----------
  VIEWS.home = () => {
    const g = G(), tid = g.userTid, t = L.team(tid);
    const s = L.standings();
    const confR = L.confRank(t.conf, s);
    const rank = confR.findIndex(r => r.tid === tid) + 1;
    const next = g.games.filter(x => !x.played && (x.h === tid || x.a === tid)).sort((a, b) => a.day - b.day)[0];
    const last = g.games.filter(x => x.played && (x.h === tid || x.a === tid)).sort((a, b) => b.day - a.day).slice(0, 6);
    const r = L.roster(tid).sort((a, b) => b.ovr - a.ovr);
    let nextHtml = '<div class="muted">No upcoming games.</div>';
    if (g.phase !== 'regular' && g.phase !== 'playoffs') nextHtml = offseasonCard();
    else if (next) {
      const home = next.h === tid, opp = L.team(home ? next.a : next.h);
      const today = next.day === g.day;
      nextHtml = `<div class="nextgame">
        <div class="ng-date">${today ? 'TODAY' : U.fmtDate(L.dateOf(next.day), { weekday: 'long', month: 'short', day: 'numeric' })}${next.po ? ' · ' + poLabel(next) : ''}</div>
        <div class="ng-teams">
          <div class="ng-t">${logo(t, 64)}<b>${esc(t.name)}</b><span>${rec(tid, s)} · OVR ${L.teamOvr(tid)}</span></div>
          <div class="ng-vs">${home ? 'vs' : '@'}</div>
          <div class="ng-t">${logo(opp, 64)}<b>${esc(opp.name)}</b><span>${rec(home ? next.a : next.h, s)} · OVR ${L.teamOvr(home ? next.a : next.h)}</span></div>
        </div>
        <div class="ng-btns">${today ? `<button class="btn primary big" data-act="playLive" data-gid="${next.id}">▶ Play Live</button><button class="btn big" data-act="quickSim" data-gid="${next.id}">⚡ Quick Sim</button>` : `<button class="btn primary big" data-act="simToGame" data-gid="${next.id}">⏭ Sim to this game</button>`}</div>
      </div>`;
    }
    const lastHtml = last.map(x => { const us = x.h === tid, w = us ? x.hs > x.as : x.as > x.hs; return `<div class="res ${w ? 'w' : 'l'}" data-act="box" data-gid="${x.id}"><b>${w ? 'W' : 'L'}</b> ${us ? x.hs : x.as}-${us ? x.as : x.hs} ${us ? 'vs' : '@'} ${L.team(us ? x.a : x.h).abbr}</div>`; }).join('') || '<div class="muted">No games played yet.</div>';
    const leadersHtml = r.slice(0, 8).map(p => { const pg = perGame(p); return `<tr><td>${head(p, 28)}</td><td>${plink(p)} ${injTag(p)}</td><td>${p.pos}</td><td>${ovr(p.ovr)}</td><td>${pg ? U.f1(pg.pts) : '-'}</td><td>${pg ? U.f1(pg.reb) : '-'}</td><td>${pg ? U.f1(pg.ast) : '-'}</td></tr>`; }).join('');
    const confHtml = confR.slice(0, 10).map((x, i) => `<tr class="${x.tid === tid ? 'me' : ''} ${i === 5 ? 'cut' : ''} ${i === 9 ? 'cut2' : ''}"><td>${i + 1}</td><td>${logo(L.team(x.tid), 20)} ${tlink(x.tid)}</td><td>${x.w}-${x.l}</td><td>${(i ? ((confR[0].w - x.w + x.l - confR[0].l) / 2).toFixed(1) : '-')}</td></tr>`).join('');
    const newsHtml = g.news.slice(0, 12).map(n => `<div class="news ${n.type}"><span>${U.fmtDate(n.date)}</span>${esc(n.text)}</div>`).join('');
    return `<div class="grid2">
      <div class="card span2">${nextHtml}</div>
      <div class="card"><h3>Team Snapshot</h3>
        <div class="kpis"><div><b>${rec(tid, s)}</b><span>Record</span></div><div><b>#${rank}</b><span>${t.conf}</span></div><div><b>${L.teamOvr(tid)}</b><span>Team OVR</span></div><div><b>${U.money(L.payroll(tid))}</b><span>Payroll</span></div></div>
        <h4>Recent results</h4><div class="results">${lastHtml}</div>
        <h4>Key players</h4><table class="tbl"><tr><th></th><th>Player</th><th>Pos</th><th>OVR</th><th>PTS</th><th>REB</th><th>AST</th></tr>${leadersHtml}</table>
      </div>
      <div class="card"><h3>${t.conf}ern Conference</h3><table class="tbl">${confHtml}</table>
        <h3 style="margin-top:16px">League News</h3><div class="newslist">${newsHtml}</div></div>
    </div>`;
  };
  function poLabel(g) { if (!g.po) return ''; if (g.po.playin) return 'Play-In'; const names = ['', 'First Round', 'Conf. Semifinals', 'Conf. Finals', 'NBA Finals']; return `${names[g.po.round]} · Game ${g.po.game}`; }
  function offseasonCard() {
    const g = G();
    const msg = { draft: L.draftDone() ? 'The draft is complete.' : `The ${g.season} NBA Draft is underway.`, resign: 'Re-sign your expiring players before free agency opens.', fa: 'Free agency is open. Sign players, then start the next season.' }[g.phase];
    const btn = { draft: `<button class="btn primary big" data-act="go" data-v="draft">Go to Draft Board</button>`, resign: `<button class="btn primary big" data-act="go" data-v="fa">Manage Contracts</button>`, fa: `<button class="btn primary big" data-act="go" data-v="fa">Free Agent Market</button>` }[g.phase];
    return `<div class="nextgame"><div class="ng-date">OFFSEASON</div><h2>${msg}</h2><div class="ng-btns">${btn}</div></div>`;
  }

  // ---------- calendar ----------
  VIEWS.calendar = () => {
    const g = G();
    const allDays = g.games.map(x => x.day);
    const maxDay = Math.max(...allDays, g.day);
    const cur = L.dateOf(g.day);
    if (!st.calMonth) st.calMonth = cur.slice(0, 7);
    const [yy, mm] = st.calMonth.split('-').map(Number);
    const first = `${st.calMonth}-01`;
    const startDow = U.dow(first);
    const daysIn = new Date(Date.UTC(yy, mm, 0)).getUTCDate();
    const firstMonth = L.dateOf(0).slice(0, 7), lastMonth = L.dateOf(maxDay).slice(0, 7);
    const s = L.standings();
    let cells = '';
    for (let i = 0; i < startDow; i++) cells += '<div class="cal-cell empty"></div>';
    for (let d = 1; d <= daysIn; d++) {
      const iso = `${st.calMonth}-${String(d).padStart(2, '0')}`;
      const day = L.daysBetween(g.start, iso);
      const games = L.gamesOn(day);
      const ug = games.find(x => x.h === g.userTid || x.a === g.userTid);
      let inner = '';
      if (ug) {
        const home = ug.h === g.userTid, opp = L.team(home ? ug.a : ug.h);
        let res = '';
        if (ug.played) { const w = home ? ug.hs > ug.as : ug.as > ug.hs; res = `<div class="cal-res ${w ? 'w' : 'l'}">${w ? 'W' : 'L'} ${home ? ug.hs : ug.as}-${home ? ug.as : ug.hs}</div>`; }
        inner = `<div class="cal-game ${ug.po ? 'po' : ''}">${logo(opp, 30)}<div><b>${home ? 'vs' : '@'} ${opp.abbr}</b>${res}</div></div>`;
      }
      const isToday = day === g.day;
      const past = day < g.day;
      const special = day === g.deadlineDay ? '<div class="cal-tag">Trade deadline</div>' : day === g.asb[0] ? '<div class="cal-tag">All-Star break</div>' : '';
      cells += `<div class="cal-cell ${isToday ? 'today' : ''} ${past ? 'past' : ''} ${ug ? 'has' : ''} ${st.calSel === day ? 'sel' : ''}" data-act="calSel" data-day="${day}">
        <div class="cal-d">${d}${games.length ? `<span class="cal-n">${games.length} games</span>` : ''}</div>${special}${inner}</div>`;
    }
    const sel = st.calSel != null ? st.calSel : g.day;
    return `<div class="grid-cal">
      <div class="card"><div class="cal-head">
        <button class="btn" data-act="calNav" data-d="-1" ${st.calMonth <= firstMonth ? 'disabled' : ''}>◀</button>
        <h2>${new Date(first + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })}</h2>
        <button class="btn" data-act="calNav" data-d="1" ${st.calMonth >= lastMonth ? 'disabled' : ''}>▶</button>
        <button class="btn ghost" data-act="calToday">Today</button></div>
        <div class="cal-dow">${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(x => `<div>${x}</div>`).join('')}</div>
        <div class="cal-grid">${cells}</div>
        <div class="muted small">Click any day to see every game. Use “Sim to here” on a future day to simulate everything up to that date — your games in between are quick-simmed.</div>
      </div>
      <div class="card">${dayPanel(sel, s)}</div></div>`;
  };
  function dayPanel(day, s) {
    const g = G();
    const games = L.gamesOn(day);
    const iso = L.dateOf(day);
    let h = `<h3>${U.fmtDate(iso, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</h3>`;
    if (day > g.day && (g.phase === 'regular' || g.phase === 'playoffs')) {
      const ug = games.find(x => x.h === g.userTid || x.a === g.userTid);
      h += `<div class="btnrow"><button class="btn primary" data-act="simToDay" data-day="${day}">⏭ Sim to here${ug ? ' (then play your game)' : ''}</button></div>`;
    }
    if (day === g.day && L.userGameOn(day) && !L.userGameOn(day).played) h += `<div class="btnrow"><button class="btn primary" data-act="playLive" data-gid="${L.userGameOn(day).id}">▶ Play Live</button><button class="btn" data-act="quickSim" data-gid="${L.userGameOn(day).id}">⚡ Quick Sim</button></div>`;
    if (!games.length) return h + '<div class="muted">No games scheduled.</div>';
    h += games.map(x => {
      const H = L.team(x.h), A = L.team(x.a), me = x.h === g.userTid || x.a === g.userTid;
      const top = x.top ? x.top.map(t => t ? `${esc(L.P(t[0]) ? L.P(t[0]).last : '')} ${t[1]}` : '').join(' · ') : '';
      return `<div class="dg ${me ? 'me' : ''}" ${x.played ? `data-act="box" data-gid="${x.id}"` : ''}>
        <div class="dg-row">${logo(A, 24)} <span class="dg-n">${esc(A.name)} <small>${rec(x.a, s)}</small></span><b class="${x.played && x.as > x.hs ? 'win' : ''}">${x.played ? x.as : ''}</b></div>
        <div class="dg-row">${logo(H, 24)} <span class="dg-n">${esc(H.name)} <small>${rec(x.h, s)}</small></span><b class="${x.played && x.hs > x.as ? 'win' : ''}">${x.played ? x.hs : ''}</b></div>
        <div class="dg-foot">${x.po ? poLabel(x) + ' · ' : ''}${x.played ? 'Final' + (x.ot ? ' / ' + (x.ot > 1 ? x.ot : '') + 'OT' : '') + ' · ' + top : 'Scheduled'}</div></div>`;
    }).join('');
    return h;
  }
  ACT.calSel = d => { st.calSel = +d.day; render(); };
  ACT.calNav = d => { const [y, m] = st.calMonth.split('-').map(Number); const dt = new Date(Date.UTC(y, m - 1 + (+d.d), 1)); st.calMonth = dt.toISOString().slice(0, 7); render(); };
  ACT.calToday = () => { st.calMonth = L.dateOf(G().day).slice(0, 7); st.calSel = G().day; render(); };

  // ---------- box score ----------
  function boxScore(gid) {
    const g = G().games.find(x => x.id === gid);
    if (!g) return;
    const H = L.team(g.h), A = L.team(g.a);
    const qs = g.qs ? g.qs : null;
    const qh = qs ? `<table class="tbl qs"><tr><th></th>${qs[0].map((_, i) => `<th>${i < 4 ? 'Q' + (i + 1) : 'OT' + (i - 3)}</th>`).join('')}<th>T</th></tr>
      <tr><td>${A.abbr}</td>${qs[1].map(x => `<td>${x || 0}</td>`).join('')}<td><b>${g.as}</b></td></tr>
      <tr><td>${H.abbr}</td>${qs[0].map(x => `<td>${x || 0}</td>`).join('')}<td><b>${g.hs}</b></td></tr></table>` : '';
    const side = (lines, t) => {
      if (!lines) return '<div class="muted">Full box score no longer stored for this game.</div>';
      const rows = lines.slice().sort((a, b) => b[17] - a[17] || b[1] - a[1]).map(l => {
        const p = L.P(l[0]); if (!p) return '';
        return `<tr><td>${plink(p)}${l[17] ? '' : ''}</td><td>${Math.round(l[1] / 60)}</td><td><b>${l[2]}</b></td><td>${l[3]}-${l[4]}</td><td>${l[5]}-${l[6]}</td><td>${l[7]}-${l[8]}</td><td>${l[9] + l[10]}</td><td>${l[11]}</td><td>${l[12]}</td><td>${l[13]}</td><td>${l[14]}</td><td>${l[15]}</td><td>${l[16] > 0 ? '+' + l[16] : l[16]}</td></tr>`;
      }).join('');
      const tot = lines.reduce((a, l) => { for (let i = 2; i <= 15; i++) a[i] = (a[i] || 0) + l[i]; return a; }, []);
      return `<h4>${logo(t, 22)} ${esc(t.full)}</h4><table class="tbl box"><tr><th>Player</th><th>MIN</th><th>PTS</th><th>FG</th><th>3P</th><th>FT</th><th>REB</th><th>AST</th><th>STL</th><th>BLK</th><th>TO</th><th>PF</th><th>+/-</th></tr>${rows}
        <tr class="tot"><td>Team</td><td></td><td>${tot[2]}</td><td>${tot[3]}-${tot[4]} (${U.pct(tot[3], tot[4])}%)</td><td>${tot[5]}-${tot[6]}</td><td>${tot[7]}-${tot[8]}</td><td>${tot[9] + tot[10]}</td><td>${tot[11]}</td><td>${tot[12]}</td><td>${tot[13]}</td><td>${tot[14]}</td><td>${tot[15]}</td><td></td></tr></table>`;
    };
    modal(`<h2>${esc(A.full)} ${g.as} @ ${esc(H.full)} ${g.hs}${g.ot ? ' (OT)' : ''}</h2><div class="muted">${U.fmtDate(L.dateOf(g.day), { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}${g.po ? ' · ' + poLabel(g) : ''}</div>${qh}${side(g.box && g.box[1], A)}${side(g.box && g.box[0], H)}`, 'wide');
  }
  ACT.box = d => boxScore(+d.gid);

  // ---------- roster ----------
  VIEWS.roster = (tidArg) => {
    const g = G();
    const tid = tidArg != null ? +tidArg : g.userTid;
    const t = L.team(tid), mine = tid === g.userTid;
    const r = L.roster(tid);
    const sortKey = st.sort || 'ovr';
    const sorters = { ovr: (a, b) => b.ovr - a.ovr, pot: (a, b) => b.pot - a.pot, age: (a, b) => a.age - b.age, sal: (a, b) => b.sal - a.sal, pos: (a, b) => U.posOrder[a.pos] - U.posOrder[b.pos], pts: (a, b) => ((perGame(b) || {}).pts || 0) - ((perGame(a) || {}).pts || 0) };
    r.sort(sorters[sortKey] || sorters.ovr);
    const rows = r.map(p => {
      const pg = perGame(p);
      return `<tr><td>${head(p, 32)}</td><td>${plink(p)} ${injTag(p)}${p.exp === 0 ? '<span class="tag">R</span>' : ''}</td><td>${p.pos}</td><td>${p.age}</td><td>${U.ht(p.hgt)}</td><td>${ovr(p.ovr)}</td><td>${ovr(p.pot, 'pot')}</td>
        <td>${pg ? pg.g : 0}</td><td>${pg ? U.f1(pg.min) : '-'}</td><td>${pg ? U.f1(pg.pts) : '-'}</td><td>${pg ? U.f1(pg.reb) : '-'}</td><td>${pg ? U.f1(pg.ast) : '-'}</td><td>${pg ? U.pct(pg.raw.fgm, pg.raw.fga) : '-'}</td>
        <td>${U.money(p.sal)}</td><td>${p.yrs}</td>
        <td>${mine ? `<button class="btn sm" data-act="release" data-id="${p.id}">Release</button>` : `<button class="btn sm" data-act="tradeFor" data-id="${p.id}">Trade for</button>`}</td></tr>`;
    }).join('');
    const th = (k, n) => `<th class="sortable ${sortKey === k ? 'on' : ''}" data-act="sortRoster" data-k="${k}" data-tid="${tid}">${n}</th>`;
    const opts = g.teams.map((x, i) => `<option value="${i}" ${i === tid ? 'selected' : ''}>${esc(x.full)}</option>`).join('');
    return `<div class="card"><div class="card-head">${logo(t, 44)}<h2>${esc(t.full)} Roster</h2>
      <select data-chg="rosterTeam">${opts}</select>
      <span class="muted">${r.length}/${L.ROSTER_MAX} players · Team OVR ${L.teamOvr(tid)} · Payroll ${U.money(L.payroll(tid))}</span></div>
      <table class="tbl roster"><tr><th></th><th>Player</th>${th('pos', 'Pos')}${th('age', 'Age')}<th>Ht</th>${th('ovr', 'OVR')}${th('pot', 'POT')}<th>GP</th><th>MIN</th>${th('pts', 'PTS')}<th>REB</th><th>AST</th><th>FG%</th>${th('sal', 'Salary')}<th>Yrs</th><th></th></tr>${rows}</table></div>`;
  };
  ACT.sortRoster = d => { st.sort = d.k; go('roster', d.tid); };
  CHG.rosterTeam = el => go('roster', el.value);
  ACT.team = d => go('roster', d.tid);
  ACT.release = async d => {
    const p = L.P(+d.id);
    if (L.roster(G().userTid).length <= L.ROSTER_MIN) return toast(`You need at least ${L.ROSTER_MIN} players.`, 'bad');
    if (!(await ask(`Release ${p.name}? ${p.sal > L.MIN_SAL * 1.5 ? 'Half his salary (' + U.money(p.sal * 0.5) + ') stays on your books as dead money this season.' : ''}`, 'Release'))) return;
    L.release(p.id); render(); toast(`${p.name} released.`);
  };

  // ---------- player modal ----------
  const ATTR_NAMES = { ins: 'Inside Scoring', mid: 'Mid-Range', tp: 'Three Point', ft: 'Free Throw', pas: 'Passing', hnd: 'Ball Handle', orb: 'Off. Rebound', drb: 'Def. Rebound', stl: 'Steal', blk: 'Block', pd: 'Perimeter D', id: 'Interior D', ath: 'Athleticism', iq: 'Basketball IQ', sta: 'Stamina' };
  function playerModal(id) {
    const p = L.P(id); if (!p) return;
    const g = G();
    const t = p.tid >= 0 ? L.team(p.tid) : null;
    const bars = Object.entries(ATTR_NAMES).map(([k, n]) => {
      const v = p.tid === -2 ? null : p.a[k];
      return `<div class="attr"><span>${n}</span><div class="bar"><i style="width:${v || 0}%;background:${U.ovrColor(v || 0)}"></i></div><b>${v == null ? '?' : v}</b></div>`;
    }).join('');
    const seasons = Object.keys(p.st).sort().map(k => {
      const pg = perGame(p, k); if (!pg) return '';
      const lbl = k.startsWith('p') ? `${k.slice(1) - 1}-${k.slice(3)} PO` : `${k - 1}-${k.slice(2)}`;
      return `<tr><td>${lbl}</td><td>${L.team(pg.raw.tid) ? L.team(pg.raw.tid).abbr : ''}</td><td>${pg.g}</td><td>${U.f1(pg.min)}</td><td>${U.f1(pg.pts)}</td><td>${U.f1(pg.reb)}</td><td>${U.f1(pg.ast)}</td><td>${U.f1(pg.stl)}</td><td>${U.f1(pg.blk)}</td><td>${(pg.fg * 100).toFixed(1)}</td><td>${(pg.tp * 100).toFixed(1)}</td><td>${(pg.ft * 100).toFixed(1)}</td></tr>`;
    }).join('');
    const real = p.real ? Object.entries(p.real).map(([yr, s]) => `<tr><td>${yr - 1}-${yr.slice(2)} (real)</td><td>${s.g}</td><td>${U.f1(s.mp)}</td><td>${U.f1(s.pts)}</td><td>${U.f1(s.reb)}</td><td>${U.f1(s.ast)}</td><td>${U.f1(s.stl)}</td><td>${U.f1(s.blk)}</td><td>${(s.fg * 100).toFixed(1)}</td><td>${(s.tp * 100).toFixed(1)}</td><td>${(s.ftp * 100).toFixed(1)}</td><td>${U.f1(s.per)}</td></tr>`).join('') : '';
    const games = g.games.filter(x => x.box && x.played && (x.h === p.tid || x.a === p.tid)).sort((a, b) => b.day - a.day).slice(0, 8).map(x => {
      const side = x.h === p.tid ? 0 : 1; const l = x.box[side].find(r => r[0] === p.id); if (!l) return '';
      const opp = L.team(side === 0 ? x.a : x.h);
      return `<tr data-act="box" data-gid="${x.id}"><td>${U.fmtDate(L.dateOf(x.day))}</td><td>${side ? '@' : 'vs'} ${opp.abbr}</td><td>${Math.round(l[1] / 60)}</td><td>${l[2]}</td><td>${l[9] + l[10]}</td><td>${l[11]}</td><td>${l[3]}-${l[4]}</td><td>${l[5]}-${l[6]}</td></tr>`;
    }).join('');
    let actions = '';
    if (p.tid >= 0 && p.tid !== g.userTid) actions = `<button class="btn primary" data-act="tradeFor" data-id="${p.id}">Trade for him</button>`;
    if (p.tid === -1) actions = `<button class="btn primary" data-act="go" data-v="fa">Go to Free Agents</button>`;
    const scoutInfo = p.tid === -2 ? `<div class="card inner"><b>Scouting report</b><div>Your estimate: OVR ${p.sc.uo - Math.round(p.sc.err)}–${p.sc.uo + Math.round(p.sc.err)}, POT ${p.sc.up - Math.round(p.sc.perr)}–${p.sc.up + Math.round(p.sc.perr)} (scouted ${p.sc.times}×)</div></div>` : '';
    modal(`<div class="pm-head" style="--tc:${t ? t.color : '#333'}">${head(p, 110)}
      <div><h2>${esc(p.name)} ${p.jersey ? '<small>#' + esc(p.jersey) + '</small>' : ''}</h2>
      <div>${t ? logo(t, 22) + ' ' + esc(t.full) : p.tid === -1 ? 'Free Agent' : p.tid === -2 ? 'Draft Prospect' : 'Retired'} · ${p.pos} · ${U.ht(p.hgt)} · ${p.wgt} lbs · Age ${p.age}</div>
      <div class="muted">${esc(p.college || '')}${p.draft ? ` · Drafted ${p.draft.year} #${p.draft.pick}` : ''} · ${p.exp ? p.exp + ' yrs exp' : 'Rookie'}</div>
      ${p.tid >= 0 ? `<div>Contract: <b>${U.money(p.sal)}</b> × ${p.yrs} yr${p.yrs > 1 ? 's' : ''} · Market value ~${U.money(L.marketSalary(p))}</div>` : ''}
      ${p.inj && p.inj.games > 0 ? `<div class="tag red">Injured: ${esc(p.inj.type)} (${p.inj.games} games)</div>` : ''}</div>
      <div class="pm-ovr">${p.tid === -2 ? `<div class="big-ovr" style="background:#555">?</div>` : `<div class="big-ovr" style="background:${U.ovrColor(p.ovr)}">${p.ovr}</div>`}<span>OVR</span><div class="big-ovr pot" style="border-color:${U.ovrColor(p.pot)}">${p.tid === -2 ? '?' : p.pot}</div><span>POT</span></div></div>
      ${scoutInfo}
      <div class="pm-body"><div><h4>Ratings</h4><div class="attrs">${bars}</div><div class="muted small">Usage ${p.usg}% · 3PA rate ${(p.t3 * 100).toFixed(0)}% · FT rate ${(p.ftr * 100).toFixed(0)}%</div></div>
      <div><h4>Season stats (sim)</h4><table class="tbl"><tr><th>Season</th><th>Tm</th><th>G</th><th>MIN</th><th>PTS</th><th>REB</th><th>AST</th><th>STL</th><th>BLK</th><th>FG%</th><th>3P%</th><th>FT%</th></tr>${seasons || '<tr><td colspan=12 class="muted">No games yet</td></tr>'}</table>
      ${real ? `<h4>Real-life stats</h4><table class="tbl"><tr><th>Season</th><th>G</th><th>MIN</th><th>PTS</th><th>REB</th><th>AST</th><th>STL</th><th>BLK</th><th>FG%</th><th>3P%</th><th>FT%</th><th>PER</th></tr>${real}</table>` : ''}
      ${games ? `<h4>Recent games</h4><table class="tbl clickable"><tr><th>Date</th><th>Opp</th><th>MIN</th><th>PTS</th><th>REB</th><th>AST</th><th>FG</th><th>3P</th></tr>${games}</table>` : ''}
      </div></div><div class="btnrow">${actions}</div>`, 'wide');
  }
  ACT.player = d => playerModal(+d.id);

  // ---------- standings ----------
  VIEWS.standings = () => {
    const s = L.standings();
    const mode = st.arg || 'conf';
    const tbl = (rows, cut) => `<table class="tbl stand"><tr><th>#</th><th>Team</th><th>W</th><th>L</th><th>PCT</th><th>GB</th><th>Home</th><th>Away</th><th>Conf</th><th>PPG</th><th>OPP</th><th>DIFF</th><th>STRK</th><th>L10</th></tr>${rows.map((r, i) => {
      const gb = i ? ((rows[0].w - r.w + r.l - rows[0].l) / 2).toFixed(1) : '-';
      const gp = r.w + r.l || 1;
      return `<tr class="${r.tid === G().userTid ? 'me' : ''} ${cut && i === 5 ? 'cut' : ''} ${cut && i === 9 ? 'cut2' : ''}"><td>${i + 1}</td><td>${logo(L.team(r.tid), 22)} ${tlink(r.tid)} <span class="muted">${esc(L.team(r.tid).name)}</span></td><td>${r.w}</td><td>${r.l}</td><td>${r.pct.toFixed(3).replace(/^0/, '')}</td><td>${gb}</td><td>${r.hw}-${r.hl}</td><td>${r.aw}-${r.al}</td><td>${r.cw}-${r.cl}</td><td>${U.f1(r.pf / gp)}</td><td>${U.f1(r.pa / gp)}</td><td class="${r.diff >= 0 ? 'pos' : 'neg'}">${r.diff >= 0 ? '+' : ''}${U.f1(r.diff)}</td><td>${r.streak > 0 ? 'W' + r.streak : r.streak < 0 ? 'L' + -r.streak : '-'}</td><td>${r.l10.reduce((a, b) => a + b, 0)}-${r.l10.length - r.l10.reduce((a, b) => a + b, 0)}</td></tr>`;
    }).join('')}</table>`;
    let body = '';
    if (mode === 'conf') body = ['East', 'West'].map(c => `<div class="card"><h3>${c}ern Conference</h3>${tbl(L.confRank(c, s), true)}<div class="muted small">Top 6 qualify for the playoffs · 7–10 go to the play-in</div></div>`).join('');
    else if (mode === 'div') body = ['Atlantic', 'Central', 'Southeast', 'Northwest', 'Pacific', 'Southwest'].map(dv => `<div class="card"><h3>${dv}</h3>${tbl(s.filter(r => L.team(r.tid).div === dv).sort((a, b) => b.pct - a.pct))}</div>`).join('');
    else body = `<div class="card">${tbl(s.slice().sort((a, b) => b.pct - a.pct))}</div>`;
    return `<div class="tabs"><a class="${mode === 'conf' ? 'on' : ''}" data-act="go" data-v="standings" data-arg="conf">Conference</a><a class="${mode === 'div' ? 'on' : ''}" data-act="go" data-v="standings" data-arg="div">Division</a><a class="${mode === 'league' ? 'on' : ''}" data-act="go" data-v="standings" data-arg="league">League</a></div>${body}`;
  };

  // ---------- league stats ----------
  VIEWS.stats = () => {
    const g = G();
    const sk = st.arg || (g.phase === 'playoffs' && Object.values(g.pmap).some(p => p.st['p' + g.season]) ? 'p' + g.season : String(g.season));
    const pool = g.players.filter(p => p.st[sk] && p.st[sk].g > 0).map(p => ({ p, s: perGame(p, sk) }));
    const maxG = Math.max(1, ...pool.map(x => x.s.g));
    const qual = pool.filter(x => x.s.g >= Math.max(1, maxG * 0.5));
    const cats = [['pts', 'Points'], ['reb', 'Rebounds'], ['ast', 'Assists'], ['stl', 'Steals'], ['blk', 'Blocks'], ['tpm', '3PM'], ['fg', 'FG%'], ['tp', '3P%']];
    const leaders = cats.map(([k, n]) => {
      let list = qual;
      if (k === 'fg') list = qual.filter(x => x.s.raw.fga / x.s.g >= 7);
      if (k === 'tp') list = qual.filter(x => x.s.raw.tpa / x.s.g >= 3);
      const top = list.slice().sort((a, b) => b.s[k] - a.s[k]).slice(0, 5);
      return `<div class="card leader"><h4>${n}</h4>${top.map((x, i) => `<div class="lrow ${x.p.tid === g.userTid ? 'me' : ''}">${i === 0 ? head(x.p, 36) : ''}<span>${i + 1}. ${plink(x.p)} <small>${x.p.tid >= 0 ? L.team(x.p.tid).abbr : ''}</small></span><b>${k === 'fg' || k === 'tp' ? (x.s[k] * 100).toFixed(1) : U.f1(x.s[k])}</b></div>`).join('')}</div>`;
    }).join('');
    const sk2 = st.statsSort;
    const all = pool.slice().sort((a, b) => (b.s[sk2] || 0) - (a.s[sk2] || 0)).slice(0, 150);
    const th = (k, n) => `<th class="sortable ${sk2 === k ? 'on' : ''}" data-act="statsSort" data-k="${k}">${n}</th>`;
    const rows = all.map((x, i) => `<tr class="${x.p.tid === g.userTid ? 'me' : ''}"><td>${i + 1}</td><td>${plink(x.p)}</td><td>${x.p.tid >= 0 ? tlink(x.p.tid) : ''}</td><td>${x.p.pos}</td><td>${ovr(x.p.ovr)}</td><td>${x.s.g}</td><td>${U.f1(x.s.min)}</td><td>${U.f1(x.s.pts)}</td><td>${U.f1(x.s.reb)}</td><td>${U.f1(x.s.ast)}</td><td>${U.f1(x.s.stl)}</td><td>${U.f1(x.s.blk)}</td><td>${U.f1(x.s.tov)}</td><td>${(x.s.fg * 100).toFixed(1)}</td><td>${(x.s.tp * 100).toFixed(1)}</td><td>${(x.s.ft * 100).toFixed(1)}</td><td>${x.s.pm >= 0 ? '+' : ''}${U.f1(x.s.pm)}</td></tr>`).join('');
    const seasons = [...new Set(g.players.flatMap(p => Object.keys(p.st)))].sort();
    return `<div class="card-head"><h2>League Leaders</h2><select data-chg="statsSeason">${seasons.map(s => `<option value="${s}" ${s === sk ? 'selected' : ''}>${s.startsWith('p') ? (s.slice(1) - 1) + '-' + s.slice(3) + ' Playoffs' : (s - 1) + '-' + s.slice(2) + ' Regular Season'}</option>`).join('')}</select></div>
      ${pool.length ? `<div class="leaders">${leaders}</div><div class="card"><h3>All players</h3><table class="tbl"><tr><th>#</th><th>Player</th><th>Tm</th><th>Pos</th><th>OVR</th>${th('g', 'GP')}${th('min', 'MIN')}${th('pts', 'PTS')}${th('reb', 'REB')}${th('ast', 'AST')}${th('stl', 'STL')}${th('blk', 'BLK')}${th('tov', 'TOV')}${th('fg', 'FG%')}${th('tp', '3P%')}${th('ft', 'FT%')}${th('pm', '+/-')}</tr>${rows}</table></div>` : '<div class="card muted">No games played yet this season.</div>'}`;
  };
  ACT.statsSort = d => { st.statsSort = d.k; render(); };
  CHG.statsSeason = el => { st.arg = el.value; render(); };

  // ---------- teams ----------
  VIEWS.teams = () => {
    const s = L.standings();
    return `<div class="teamgrid">${G().teams.map((t, i) => `<div class="tcard" data-act="team" data-tid="${i}" style="--tc:${t.color}">${logo(t, 56)}<div><b>${esc(t.full)}</b><div class="muted">${rec(i, s)} · ${t.conf}</div><div>Team OVR <b>${L.teamOvr(i)}</b></div><div class="muted small">Best: ${esc(L.roster(i).sort((a, b) => b.ovr - a.ovr)[0]?.name || '')}</div></div></div>`).join('')}</div>`;
  };

  // ---------- playoffs bracket ----------
  VIEWS.playoffs = () => {
    const g = G();
    if (!g.po) {
      const s = L.standings();
      const proj = ['East', 'West'].map(c => `<div class="card"><h3>${c} — projected seeds</h3>${L.confRank(c, s).slice(0, 10).map((r, i) => `<div class="lrow ${r.tid === g.userTid ? 'me' : ''}">${i + 1}. ${logo(L.team(r.tid), 20)} ${esc(L.team(r.tid).full)} <b>${r.w}-${r.l}</b>${i === 5 ? '<hr>' : ''}</div>`).join('')}</div>`).join('');
      const last = g.history.filter(h => h.champ != null).slice(-1)[0];
      return `<div class="grid2">${proj}</div>${last ? `<div class="card">Last champion: ${esc(L.team(last.champ).full)}</div>` : ''}`;
    }
    const ser = s => {
      if (!s) return `<div class="series tbd">TBD</div>`;
      const row = (tid, seed, w) => `<div class="srow ${s.winner === tid ? 'win' : ''} ${tid === g.userTid ? 'me' : ''}">${seed ? `<i>${seed}</i>` : ''}${logo(L.team(tid), 20)} ${esc(L.team(tid).abbr)}<b>${w}</b></div>`;
      return `<div class="series">${row(s.hi, s.hs, s.wh)}${row(s.lo, s.ls, s.wl)}</div>`;
    };
    const col = (conf, round) => { const list = g.po.series.filter(s => s.conf === conf && s.round === round).sort((a, b) => a.slot - b.slot); const n = [0, 4, 2, 1][round]; let h = ''; for (let i = 0; i < n; i++) h += ser(list[i]); return `<div class="bcol r${round}">${h}</div>`; };
    const fin = g.po.series.find(s => s.round === 4);
    const playin = g.po.playin.map(pi => { const gm = g.games.find(x => x.id === pi.gid); return `<div class="lrow pi">${pi.conf} ${pi.stage === 'A' ? '7 v 8' : pi.stage === 'B' ? '9 v 10' : 'for 8th seed'}: ${esc(L.team(pi.h).abbr)} vs ${esc(L.team(pi.a).abbr)} ${gm && gm.played ? `— <b>${esc(L.team(pi.w).abbr)}</b> win ${Math.max(gm.hs, gm.as)}-${Math.min(gm.hs, gm.as)}` : ''}</div>`; }).join('');
    return `<div class="card"><h2>${g.season} NBA Playoffs</h2><div class="bracket">${col('West', 1)}${col('West', 2)}${col('West', 3)}<div class="bcol fin"><div class="muted">NBA Finals</div>${ser(fin)}${fin && fin.winner != null ? `<div class="champ">🏆 ${esc(L.team(fin.winner).full)}</div>` : ''}</div>${col('East', 3)}${col('East', 2)}${col('East', 1)}</div></div>
      <div class="card"><h3>Play-In Tournament</h3>${playin}</div>`;
  };

  // ---------- news / history ----------
  VIEWS.news = () => `<div class="card"><h2>News</h2><div class="newslist full">${G().news.map(n => `<div class="news ${n.type}"><span>${U.fmtDate(n.date)}</span>${esc(n.text)}</div>`).join('')}</div></div>`;
  VIEWS.history = () => {
    const g = G();
    const rows = g.history.filter(h => h.mvp != null || h.champ != null).map(h => { const nm = id => id && L.P(id) ? plink(L.P(id)) : '-'; return `<tr><td>${h.season - 1}-${String(h.season).slice(2)}</td><td>${h.champ != null ? logo(L.team(h.champ), 20) + ' ' + esc(L.team(h.champ).full) + ' (' + h.finals + ')' : '-'}</td><td>${h.runnerUp != null ? esc(L.team(h.runnerUp).abbr) : '-'}</td><td>${nm(h.mvp)}</td><td>${nm(h.dpoy)}</td><td>${nm(h.roy)}</td><td>${h.userRec || '-'}</td></tr>`; }).join('');
    return `<div class="card"><h2>League History</h2><table class="tbl"><tr><th>Season</th><th>Champion</th><th>Runner-up</th><th>MVP</th><th>DPOY</th><th>ROY</th><th>Your record</th></tr>${rows || '<tr><td colspan=7 class="muted">No completed seasons yet.</td></tr>'}</table></div>`;
  };

  // ---------- finances ----------
  VIEWS.finances = () => {
    const g = G();
    const rows = g.teams.map((t, i) => ({ t, i, pay: L.payroll(i) })).sort((a, b) => b.pay - a.pay).map(x => `<tr class="${x.i === g.userTid ? 'me' : ''}"><td>${logo(x.t, 20)} ${esc(x.t.full)}</td><td>${U.money(x.pay)}</td><td class="${x.pay > L.CAP ? 'neg' : 'pos'}">${x.pay > L.CAP ? '-' : ''}${U.money(Math.abs(L.CAP - x.pay))}</td><td>${x.pay > L.APRON ? '<span class="tag red">2nd apron</span>' : x.pay > L.TAX ? '<span class="tag orange">Tax</span>' : x.pay > L.CAP ? '<span class="tag">Over cap</span>' : '<span class="tag green">Cap space</span>'}</td></tr>`).join('');
    const mine = L.roster(g.userTid).sort((a, b) => b.sal - a.sal).map(p => `<tr><td>${plink(p)}</td><td>${ovr(p.ovr)}</td><td>${U.money(p.sal)}</td><td>${p.yrs}</td><td>${U.money(L.marketSalary(p))}</td></tr>`).join('');
    return `<div class="grid2"><div class="card"><h3>Your payroll — ${U.money(L.payroll(g.userTid))}</h3><div class="muted">Salary cap ${U.money(L.CAP)} · Luxury tax ${U.money(L.TAX)} · 2nd apron ${U.money(L.APRON)}${L.team(g.userTid).dead ? ' · Dead money ' + U.money(L.team(g.userTid).dead) : ''}</div>
      <table class="tbl"><tr><th>Player</th><th>OVR</th><th>Salary</th><th>Yrs</th><th>Market value</th></tr>${mine}</table></div>
      <div class="card"><h3>League payrolls</h3><table class="tbl"><tr><th>Team</th><th>Payroll</th><th>Cap room</th><th>Status</th></tr>${rows}</table></div></div>`;
  };

  // ---------- event wiring ----------
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const fn = ACT[el.dataset.act];
    if (fn) { e.preventDefault(); fn(el.dataset, el, e); }
  });
  document.addEventListener('change', e => { const el = e.target.closest('[data-chg]'); if (el && CHG[el.dataset.chg]) CHG[el.dataset.chg](el, e); });
  document.addEventListener('input', e => { const el = e.target.closest('[data-inp]'); if (el && CHG[el.dataset.inp]) CHG[el.dataset.inp](el, e); });

  return { ask, st, ACT, CHG, VIEWS, render, go, shell, modal, closeModal, toast, logo, head, ovr, plink, tlink, injTag, perGame, rec, boxScore, playerModal, poLabel, $ };
})();
