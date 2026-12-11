// ---------- GM screens: rotation & tactics, trades, scouting/draft, contracts, settings, sim controls ----------
(() => {
  const { ACT, CHG, VIEWS, st, render, go, modal, closeModal, toast, logo, head, ovr, plink } = UI;
  const esc = U.esc;
  const G = () => L.G;

  // ---------- rotation & tactics ----------
  VIEWS.rotation = () => {
    const g = G(), tid = g.userTid, t = L.team(tid);
    L.sanitizeRotation(tid);
    const rot = t.rotation;
    const r = L.roster(tid).sort((a, b) => (rot.starters.includes(b.id) - rot.starters.includes(a.id)) || (rot.minutes[b.id] || 0) - (rot.minutes[a.id] || 0) || b.ovr - a.ovr);
    const total = Object.entries(rot.minutes).reduce((s, [id, m]) => s + (L.healthy(L.P(+id)) ? m : 0), 0);
    const rows = r.map(p => {
      const isSt = rot.starters.includes(p.id);
      const m = rot.minutes[p.id] || 0;
      const pg = UI.perGame(p);
      return `<tr class="${isSt ? 'starter' : ''} ${!L.healthy(p) ? 'inj' : ''}">
        <td><input type="checkbox" data-chg="starter" data-id="${p.id}" ${isSt ? 'checked' : ''} ${t.autoRot ? 'disabled' : ''}></td>
        <td>${head(p, 30)}</td><td>${plink(p)} ${UI.injTag(p)}</td><td>${p.pos}</td><td>${ovr(p.ovr)}</td>
        <td class="mins"><input type="range" min="0" max="48" value="${m}" data-inp="minutes" data-id="${p.id}" ${t.autoRot ? 'disabled' : ''}><b id="m-${p.id}">${m}</b></td>
        <td>${pg ? U.f1(pg.min) : '-'}</td><td>${p.a.sta}</td></tr>`;
    }).join('');
    const tac = t.tactics;
    const opt = (k, v, n) => `<option value="${v}" ${String(tac[k]) === String(v) ? 'selected' : ''}>${n}</option>`;
    return `<div class="grid2">
      <div class="card span2"><div class="card-head"><h2>Rotation</h2>
        <label class="switch"><input type="checkbox" data-chg="autoRot" ${t.autoRot ? 'checked' : ''}> Let assistant coach manage rotation</label>
        <span class="mins-total ${Math.abs(total - 240) > 0 ? 'warn' : 'ok'}" id="mins-total">${total} / 240 min</span>
        <button class="btn sm" data-act="rotAuto">Suggest rotation</button><button class="btn sm" data-act="rotNormalize">Balance to 240</button></div>
        <div class="muted small">Tick 5 starters, then drag the sliders to set target minutes for each player. The engine subs based on these targets, fatigue (stamina), foul trouble and game situation (closers play crunch time; garbage time empties the bench). Injured players are skipped automatically.</div>
        <table class="tbl rot"><tr><th>Start</th><th></th><th>Player</th><th>Pos</th><th>OVR</th><th>Target minutes</th><th>Actual MPG</th><th>STA</th></tr>${rows}</table></div>
      <div class="card"><h3>Team Tactics</h3>
        <div class="form">
          <label>Pace<select data-chg="tac" data-k="pace">${opt('pace', -2, 'Very slow (grind it out)')}${opt('pace', -1, 'Slow')}${opt('pace', 0, 'Normal')}${opt('pace', 1, 'Fast')}${opt('pace', 2, 'Run and gun')}</select></label>
          <label>Offensive focus<select data-chg="tac" data-k="focus">${opt('focus', 'balanced', 'Balanced')}${opt('focus', 'inside', 'Pound it inside')}${opt('focus', 'perimeter', 'Bomb from three')}${opt('focus', 'star', 'Feed the star')}</select></label>
          <label>Defense<select data-chg="tac" data-k="def">${opt('def', 'man', 'Man-to-man')}${opt('def', 'zone', '2-3 Zone')}${opt('def', 'press', 'Full-court press')}</select></label>
          <label class="switch"><input type="checkbox" data-chg="tacDbl" ${tac.dbl ? 'checked' : ''}> Double-team the opponent's best scorer</label>
        </div>
        <div class="muted small tips"><b>Tips:</b> Zone protects the rim but gives up threes. The press forces turnovers but tires your players and gives up easy layups. Faster pace = more possessions (good for deeper/better teams). Doubling the star cuts his efficiency but leaves shooters open.</div>
      </div>
      <div class="card"><h3>Depth chart</h3>${['PG', 'SG', 'SF', 'PF', 'C'].map(pos => `<div class="depth"><b>${pos}</b>${r.filter(p => p.pos === pos).map(p => `<span class="${rot.starters.includes(p.id) ? 'st' : ''}">${esc(p.last || p.name)} ${p.ovr}</span>`).join('')}</div>`).join('')}</div>
    </div>`;
  };
  CHG.autoRot = el => { const t = L.team(G().userTid); t.autoRot = el.checked; if (t.autoRot) t.rotation = L.autoRotation(G().userTid); render(); };
  CHG.starter = el => {
    const t = L.team(G().userTid), id = +el.dataset.id;
    const s = t.rotation.starters;
    if (el.checked) { if (s.length >= 5) { el.checked = false; return UI.toast('You already have 5 starters — untick one first.', 'bad'); } s.push(id); if ((t.rotation.minutes[id] || 0) < 20) t.rotation.minutes[id] = 28; }
    else t.rotation.starters = s.filter(x => x !== id);
    render();
  };
  CHG.minutes = el => {
    const t = L.team(G().userTid); t.rotation.minutes[+el.dataset.id] = +el.value;
    document.getElementById('m-' + el.dataset.id).textContent = el.value;
    const total = Object.entries(t.rotation.minutes).reduce((s, [id, m]) => s + (L.healthy(L.P(+id)) ? m : 0), 0);
    const tot = document.getElementById('mins-total'); tot.textContent = total + ' / 240 min'; tot.className = 'mins-total ' + (total === 240 ? 'ok' : 'warn');
  };
  ACT.rotAuto = () => { const t = L.team(G().userTid); t.rotation = L.autoRotation(G().userTid); render(); UI.toast('Assistant coach suggested a rotation.'); };
  ACT.rotNormalize = () => {
    const t = L.team(G().userTid), m = t.rotation.minutes;
    const ids = Object.keys(m).filter(id => m[id] > 0 && L.healthy(L.P(+id)));
    let sum = ids.reduce((s, id) => s + m[id], 0); if (!sum) return;
    ids.forEach(id => m[id] = Math.min(48, Math.round(m[id] * 240 / sum)));
    sum = ids.reduce((s, id) => s + m[id], 0);
    let i = 0; while (sum !== 240 && i < 500) { const id = ids[i++ % ids.length]; if (sum < 240 && m[id] < 48) { m[id]++; sum++; } else if (sum > 240 && m[id] > 1) { m[id]--; sum--; } }
    render();
  };
  CHG.tac = el => { const t = L.team(G().userTid); const k = el.dataset.k; t.tactics[k] = k === 'pace' ? +el.value : el.value; UI.toast('Tactics updated.'); };
  CHG.tacDbl = el => { L.team(G().userTid).tactics.dbl = el.checked; };

  // ---------- trades ----------
  const tr = { partner: null, mine: new Set(), theirs: new Set(), myPicks: new Set(), theirPicks: new Set() };
  VIEWS.trade = () => {
    const g = G(), me = g.userTid;
    if (tr.partner == null || tr.partner === me) tr.partner = me === 0 ? 1 : 0;
    const them = tr.partner;
    const allowed = L.tradeAllowed();
    const side = (tid, set, pset, who) => {
      const r = L.roster(tid).sort((a, b) => b.ovr - a.ovr);
      return `<table class="tbl trade">${r.map(p => `<tr class="${set.has(p.id) ? 'sel' : ''}" data-act="trSel" data-who="${who}" data-id="${p.id}"><td><input type="checkbox" ${set.has(p.id) ? "checked" : ""}></td><td>${esc(p.name)} ${UI.injTag(p)}</td><td>${p.pos}</td><td>${p.age}</td><td>${ovr(p.ovr)}</td><td>${ovr(p.pot, 'pot')}</td><td>${U.money(p.sal)}</td><td>${p.yrs}y</td></tr>`).join('')}</table>
        <h4>Draft picks</h4><div class="picks">${L.teamPicks(tid).map(pk => `<span class="pick ${pset.has(pk.id) ? 'sel' : ''}" data-act="trPick" data-who="${who}" data-id="${pk.id}">${esc(L.pickLabel(pk))}</span>`).join('') || '<span class="muted">None</span>'}</div>`;
    };
    const sal = (set) => [...set].reduce((s, id) => s + L.P(id).sal, 0);
    const picksOf = set => [...set].map(id => g.picks.find(p => p.id === id));
    let ev = null;
    if (tr.mine.size || tr.theirs.size || tr.myPicks.size || tr.theirPicks.size) ev = L.evaluateTrade(me, them, [...tr.mine], [...tr.theirs], picksOf(tr.myPicks), picksOf(tr.theirPicks));
    const meter = ev && ev.ratio != null ? Math.min(100, ev.ratio * 80) : 0;
    const opts = g.teams.map((t, i) => i === me ? '' : `<option value="${i}" ${i === them ? 'selected' : ''}>${esc(t.full)} (${UI.rec(i)})</option>`).join('');
    return `${!allowed ? '<div class="card warnbox">The trade deadline has passed. Trades reopen after the playoffs.</div>' : ''}
      <div class="trade-wrap">
      <div class="card"><div class="card-head">${logo(L.team(me), 36)}<h3>You send</h3><span class="muted">${U.money(sal(tr.mine))}</span></div>${side(me, tr.mine, tr.myPicks, 'me')}</div>
      <div class="card trade-mid"><h3>Trade machine</h3>
        <label>Partner<select data-chg="trPartner">${opts}</select></label>
        <div class="muted small">Payroll after: you ${U.money(L.payroll(me) - sal(tr.mine) + sal(tr.theirs))} · them ${U.money(L.payroll(them) - sal(tr.theirs) + sal(tr.mine))} (cap ${U.money(L.CAP)})</div>
        <div class="meter"><i style="width:${meter}%;background:${meter >= 80 ? '#4caf50' : meter >= 60 ? '#ffb300' : '#e53935'}"></i><span>${ev ? (ev.ratio != null ? 'Interest' : '') : 'Select assets'}</span></div>
        <div class="trade-msg ${ev && ev.ok ? 'ok' : ''}">${ev ? esc(ev.reason) : 'Pick players and/or picks from both sides.'}</div>
        <button class="btn primary big" data-act="trPropose" ${ev && ev.ok && allowed ? '' : 'disabled'}>Propose trade</button>
        <button class="btn" data-act="trClear">Clear</button>
        <button class="btn" data-act="trAsk" ${tr.mine.size || tr.myPicks.size ? '' : 'disabled'} title="Ask what they would give for your selected assets">What would you give?</button>
        <div class="muted small tips">AI teams value overall rating, age & potential, contract value and draft picks (projected by record). Rebuilding teams love youth & picks; contenders want win-now veterans. Over-the-cap teams must match salaries within 125%.</div>
      </div>
      <div class="card"><div class="card-head">${logo(L.team(them), 36)}<h3>You receive</h3><span class="muted">${U.money(sal(tr.theirs))}</span></div>${side(them, tr.theirs, tr.theirPicks, 'them')}</div></div>`;
  };
  ACT.trSel = d => { const set = d.who === 'me' ? tr.mine : tr.theirs; const id = +d.id; set.has(id) ? set.delete(id) : set.add(id); render(); };
  ACT.trPick = d => { const set = d.who === 'me' ? tr.myPicks : tr.theirPicks; set.has(d.id) ? set.delete(d.id) : set.add(d.id); render(); };
  CHG.trPartner = el => { tr.partner = +el.value; tr.theirs.clear(); tr.theirPicks.clear(); render(); };
  ACT.trClear = () => { tr.mine.clear(); tr.theirs.clear(); tr.myPicks.clear(); tr.theirPicks.clear(); render(); };
  ACT.trPropose = () => {
    const g = G();
    const picksOf = set => [...set].map(id => g.picks.find(p => p.id === id));
    const ev = L.evaluateTrade(g.userTid, tr.partner, [...tr.mine], [...tr.theirs], picksOf(tr.myPicks), picksOf(tr.theirPicks));
    if (!ev.ok) return toast(esc(ev.reason), 'bad');
    L.executeTrade(g.userTid, tr.partner, [...tr.mine], [...tr.theirs], picksOf(tr.myPicks), picksOf(tr.theirPicks));
    ACT.trClear(); toast('Trade completed!', 'good'); L.save();
  };
  ACT.trAsk = () => {
    // AI builds a counter: best package from their roster they'd still accept
    const g = G(), them = tr.partner;
    const picksOf = set => [...set].map(id => g.picks.find(p => p.id === id));
    const myP = [...tr.mine], myPk = picksOf(tr.myPicks);
    const cands = L.roster(them).sort((a, b) => L.playerValue(b, them) - L.playerValue(a, them));
    let best = null;
    for (const p of cands) {
      const ev = L.evaluateTrade(g.userTid, them, myP, [p.id], myPk, []);
      if (ev.ok) { best = [p.id]; break; }
    }
    if (!best) {
      // try two lesser players
      outer: for (let i = 0; i < cands.length; i++) for (let j = i + 1; j < cands.length; j++) {
        const ev = L.evaluateTrade(g.userTid, them, myP, [cands[i].id, cands[j].id], myPk, []);
        if (ev.ok) { best = [cands[i].id, cands[j].id]; break outer; }
      }
    }
    if (!best) return toast(`${L.team(them).abbr} don't see a fit (check salary matching & roster sizes).`, 'bad');
    tr.theirs = new Set(best); tr.theirPicks.clear(); render(); toast(`${L.team(them).abbr} would offer this package.`);
  };
  ACT.tradeFor = d => {
    const p = L.P(+d.id); closeModal();
    tr.partner = p.tid; tr.theirs = new Set([p.id]); tr.theirPicks.clear(); tr.mine.clear(); tr.myPicks.clear();
    go('trade');
  };

  // ---------- scouting & draft ----------
  VIEWS.draft = () => {
    const g = G();
    const pros = L.prospects();
    const range = (v, e) => `${Math.max(30, v - Math.round(e))}–${Math.min(99, v + Math.round(e))}`;
    const mock = pros.slice().sort((a, b) => (b.sc.mp * 0.65 + b.sc.mo * 0.35) - (a.sc.mp * 0.65 + a.sc.mo * 0.35));
    const mockRank = {}; mock.forEach((p, i) => mockRank[p.id] = i + 1);
    const myRank = pros.slice().sort((a, b) => (b.sc.up * 0.65 + b.sc.uo * 0.35) - (a.sc.up * 0.65 + a.sc.uo * 0.35));
    const draftPhase = g.phase === 'draft';
    let top = '';
    if (draftPhase && g.draft) {
      const cur = g.draft.order[g.draft.idx];
      const myTurn = cur && cur.owner === g.userTid;
      const board = g.draft.order.map((o, i) => `<div class="dpick ${i === g.draft.idx ? 'cur' : ''} ${o.owner === g.userTid ? 'me' : ''}"><i>${o.pick}</i>${logo(L.team(o.owner), 20)} ${o.pid ? esc(L.P(o.pid).name) + ` <small>${L.P(o.pid).pos}</small>` : o.owner !== o.orig ? '<small>via ' + L.team(o.orig).abbr + '</small>' : ''}</div>`).join('');
      top = `<div class="card"><div class="card-head"><h2>${g.season} NBA Draft</h2>
        ${L.draftDone() ? '<button class="btn primary" data-act="finishDraft">Finish draft → Re-signing</button>' : myTurn ? `<span class="tag green big">YOU'RE ON THE CLOCK — Pick #${cur.pick}</span><button class="btn" data-act="autoPick">Auto-pick best available</button>` : `<button class="btn primary" data-act="simToMyPick">Sim to my pick</button><button class="btn" data-act="simDraftAll">Sim entire draft</button>`}
        </div><div class="muted small">Lottery winners: ${g.draft.lottery.slice(0, 4).map((t, i) => `#${i + 1} ${L.team(t).abbr}`).join(', ')}</div><div class="draftboard">${board}</div></div>`;
    }
    const myTurn = draftPhase && g.draft && g.draft.order[g.draft.idx] && g.draft.order[g.draft.idx].owner === g.userTid;
    const rows = myRank.map((p, i) => `<tr><td>${i + 1}</td><td>${mockRank[p.id]}</td><td>${UI.plink(p)}</td><td>${p.pos}</td><td>${p.age}</td><td>${U.ht(p.hgt)}</td><td>${esc(p.college)}</td>
      <td><span class="range">${range(p.sc.uo, p.sc.err)}</span></td><td><span class="range pot">${range(p.sc.up, p.sc.perr)}</span></td><td>${'★'.repeat(Math.min(3, p.sc.times))}${'☆'.repeat(Math.max(0, 3 - p.sc.times))}</td>
      <td><button class="btn sm" data-act="scout" data-id="${p.id}" ${g.scoutPts < 1 ? 'disabled' : ''}>Scout</button>${myTurn ? ` <button class="btn sm primary" data-act="draftPick" data-id="${p.id}">Draft</button>` : ''}</td></tr>`).join('');
    const myPicks = L.teamPicks(g.userTid).filter(pk => pk.season === g.season).map(L.pickLabel).join(', ') || 'none';
    return `${top}<div class="card"><div class="card-head"><h2>${g.season} Draft Prospects</h2>
      <span class="tag big">🔎 Scouting points: <b>${g.scoutPts}</b></span>
      <label>Scouting budget <select data-chg="scoutLevel">${['Minimal (+1/wk)', 'Low (+2/wk)', 'Standard (+3/wk)', 'Elite (+5/wk)'].map((n, i) => `<option value="${i}" ${g.scoutLevel === i ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <span class="muted">Your ${g.season} picks: ${esc(myPicks)}</span></div>
      <div class="muted small">Ratings are hidden — you only see your scouts' estimated ranges. Each scouting trip narrows the range (and may change your estimate!). Points refill weekly during the season, plus a bonus before the draft. "Media" = the public mock draft rank the AI teams roughly follow.</div>
      <table class="tbl"><tr><th>Your rank</th><th>Media</th><th>Prospect</th><th>Pos</th><th>Age</th><th>Ht</th><th>School / Club</th><th>OVR est.</th><th>POT est.</th><th>Scouted</th><th></th></tr>${rows}</table></div>`;
  };
  ACT.scout = d => { const err = L.scout(+d.id); if (err) return toast(err, 'bad'); render(); };
  CHG.scoutLevel = el => { G().scoutLevel = +el.value; };
  ACT.draftPick = d => { L.draftPlayer(+d.id); render(); toast(`You drafted ${esc(L.P(+d.id).name)}!`, 'good'); };
  ACT.autoPick = () => { L.aiDraftPick(); render(); };
  ACT.simToMyPick = () => { const g = G(); while (!L.draftDone() && g.draft.order[g.draft.idx].owner !== g.userTid) L.aiDraftPick(); render(); };
  ACT.simDraftAll = () => { while (!L.draftDone()) L.aiDraftPick(); render(); };
  ACT.finishDraft = () => {
    if (!L.draftDone()) { const g = G(); if (g.draft.order.slice(g.draft.idx).some(o => o.owner === g.userTid)) { go('draft'); return toast('You still have picks to make.', 'bad'); } while (!L.draftDone()) L.aiDraftPick(); }
    L.finishDraft(); L.save(); go('fa');
  };

  // ---------- contracts: re-sign + free agency ----------
  VIEWS.fa = () => {
    const g = G();
    if (g.phase === 'resign') {
      const mine = g.expiring.map(L.P).filter(p => p.tid === g.userTid);
      const rows = mine.map(p => `<tr><td>${head(p, 30)}</td><td>${plink(p)}</td><td>${p.pos}</td><td>${p.age}</td><td>${ovr(p.ovr)}</td><td>${ovr(p.pot, 'pot')}</td><td>${U.money(p.sal)}</td><td><b>${U.money(p.ask.sal)}</b> × ${p.ask.yrs}y</td>
        <td>${offerForm(p)}</td><td><button class="btn sm" data-act="offer" data-id="${p.id}" data-kind="resign">Offer</button> <button class="btn sm ghost" data-act="letGo" data-id="${p.id}">Let walk</button></td></tr>`).join('');
      return `<div class="card"><div class="card-head"><h2>Re-sign your players</h2><button class="btn primary" data-act="startFA">Open free agency →</button></div>
        <div class="muted small">You hold Bird rights — you can exceed the cap to re-sign your own players. Unsigned players hit free agency. Asking price rises if you offer a different length than they want.</div>
        <table class="tbl"><tr><th></th><th>Player</th><th>Pos</th><th>Age</th><th>OVR</th><th>POT</th><th>Current</th><th>Asking</th><th>Your offer</th><th></th></tr>${rows || '<tr><td colspan=10 class="muted">No expiring contracts.</td></tr>'}</table></div>`;
    }
    const fas = L.freeAgents().sort((a, b) => b.ovr - a.ovr).slice(0, 120);
    const space = L.CAP - L.payroll(g.userTid);
    const rows = fas.map(p => `<tr><td>${head(p, 30)}</td><td>${plink(p)}</td><td>${p.pos}</td><td>${p.age}</td><td>${ovr(p.ovr)}</td><td>${ovr(p.pot, 'pot')}</td><td><b>${U.money(p.ask.sal)}</b> × ${p.ask.yrs}y</td><td>${offerForm(p)}</td><td><button class="btn sm primary" data-act="offer" data-id="${p.id}" data-kind="fa">Sign</button></td></tr>`).join('');
    return `<div class="card"><div class="card-head"><h2>Free Agents</h2>${g.phase === 'fa' ? '<button class="btn primary" data-act="newSeason">Start next season →</button>' : ''}${L.roster(g.userTid).length < L.ROSTER_MIN ? '<button class="btn" data-act="autoFill">Fill roster to 13 (min deals)</button>' : ''}
      <span class="muted">Roster ${L.roster(g.userTid).length}/${L.ROSTER_MAX} · Cap space ${space > 0 ? U.money(space) : 'none (minimum deals only)'}</span></div>
      <div class="muted small">${g.phase === 'fa' ? 'Other teams sign players when you start the next season.' : 'In-season free agents: released players and undrafted rookies.'} Minimum contracts (${U.money(L.MIN_SAL)}) can always be offered if you have a roster spot.</div>
      <table class="tbl"><tr><th></th><th>Player</th><th>Pos</th><th>Age</th><th>OVR</th><th>POT</th><th>Asking</th><th>Your offer</th><th></th></tr>${rows || '<tr><td colspan=9 class="muted">No free agents available.</td></tr>'}</table></div>`;
  };
  function offerForm(p) {
    const a = p.ask || L.askFor(p);
    return `<span class="offer"><input type="number" step="0.1" min="${(L.MIN_SAL / 1e6).toFixed(2)}" value="${(a.sal / 1e6).toFixed(1)}" id="os-${p.id}">M × <select id="oy-${p.id}">${[1, 2, 3, 4, 5].map(y => `<option ${y === a.yrs ? 'selected' : ''}>${y}</option>`).join('')}</select>y</span>`;
  }
  ACT.offer = d => {
    const id = +d.id, p = L.P(id);
    const sal = Math.max(L.MIN_SAL, Math.round(parseFloat(document.getElementById('os-' + id).value) * 1e6));
    const yrs = +document.getElementById('oy-' + id).value;
    if (d.kind === 'resign') {
      if (L.resign(id, sal, yrs)) { toast(`${esc(p.name)} re-signed!`, 'good'); render(); }
      else toast(`${esc(p.name)} rejects the offer. Asking ~${U.money(p.ask.sal)} for ${p.ask.yrs} yrs.`, 'bad');
    } else {
      const err = L.signFA(G().userTid, id, sal, yrs);
      if (err) toast(esc(err), 'bad'); else { toast(`${esc(p.name)} signed!`, 'good'); render(); }
    }
  };
  ACT.letGo = d => { const g = G(); const p = L.P(+d.id); p.letGo = true; toast(`${esc(p.name)} will become a free agent.`); g.expiring = g.expiring; render(); };
  ACT.autoFill = () => { const n = L.autoFill(G().userTid); render(); toast(n.length ? 'Signed: ' + esc(n.join(', ')) : 'No free agents available.', n.length ? 'good' : 'bad'); };
  ACT.startFA = () => { L.startFreeAgency(); L.save(); go('fa'); };
  ACT.newSeason = () => {
    const g = G();
    const n = L.roster(g.userTid).length;
    if (n > L.ROSTER_MAX) return toast(`You have ${n} players — release down to ${L.ROSTER_MAX} first.`, 'bad');
    if (n < L.ROSTER_MIN) return toast(`You need at least ${L.ROSTER_MIN} players — sign free agents or use “Fill roster”.`, 'bad');
    L.startNewSeason(); L.save(); UI.st.calMonth = null; go('home'); toast('New season started!', 'good');
  };

  // ---------- settings ----------
  VIEWS.settings = () => {
    const s = G().settings;
    const sel = (k, opts) => `<select data-chg="setting" data-k="${k}">${opts.map(([v, n]) => `<option value="${v}" ${s[k] === v ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
    return `<div class="card"><h2>Settings</h2><div class="form">
      <label>Clutch shot difficulty ${sel('clutch', [['easy', 'Easy'], ['normal', 'Normal'], ['hard', 'Hard'], ['legend', 'Hall of Fame']])}</label>
      <label>Trade AI ${sel('tradeDiff', [['easy', 'Generous'], ['normal', 'Realistic'], ['hard', 'Tough negotiators']])}</label>
      <label>Live match default speed ${sel('liveSpeed', [['1', 'Slow'], ['2', 'Normal'], ['4', 'Fast'], ['hl', 'Highlights only']])}</label>
      </div><h3>Save data</h3><div class="btnrow">
      <button class="btn" data-act="save">💾 Save now</button><button class="btn" data-act="exportSave">⬇ Export save</button><button class="btn" data-act="importPaste">⬆ Paste save</button>
      <label class="btn">⬆ Import file<input type="file" accept=".json" data-chg="importSave" hidden></label>
      <button class="btn danger" data-act="newGameConfirm">Start a new game</button></div>
      <div class="muted small">The game autosaves to this browser after every sim. Export to keep a backup or move it to another device.</div>
      <h3>About the data</h3><div class="muted small">Rosters, contracts and injuries: ESPN, ${G().season - 1}-${String(G().season).slice(2)} season. Ratings are derived from real Basketball-Reference stats (2025-26 + 2026-27 to date: BPM, usage, shooting splits, rate stats), mapped onto a 2K-style 0–99 scale. Draft prospects are fictional.</div></div>`;
  };
  CHG.setting = el => { G().settings[el.dataset.k] = el.value; L.save(); toast('Saved.'); };
  ACT.exportSave = () => {
    modal(`<h2>Export save</h2><div class="muted small">Copy this text and keep it somewhere safe. Paste it into “Import save” to restore.</div><textarea id="exp-txt" class="savebox" readonly>${esc(L.exportSave())}</textarea><div class="btnrow"><button class="btn primary" data-act="copySave">Copy to clipboard</button></div>`);
  };
  ACT.copySave = async () => { const t = document.getElementById('exp-txt'); try { await navigator.clipboard.writeText(t.value); toast('Copied!', 'good'); } catch (e) { t.select(); toast('Select-all is done — press Ctrl/Cmd+C to copy.'); } };
  ACT.importPaste = () => {
    modal(`<h2>Import save</h2><div class="muted small">Paste a previously exported save.</div><textarea id="imp-txt" class="savebox"></textarea><div class="btnrow"><button class="btn primary" data-act="doImport">Import</button></div>`);
  };
  ACT.doImport = () => { try { L.load(document.getElementById('imp-txt').value.trim()); L.save(); closeModal(); go('home'); toast('Save imported.', 'good'); } catch (e) { toast('That text is not a valid save.', 'bad'); } };
  CHG.importSave = el => {
    const f = el.files[0]; if (!f) return;
    const rd = new FileReader(); rd.onload = () => { try { L.load(rd.result); L.save(); go('home'); toast('Save imported.', 'good'); } catch (e) { toast('Could not read that file.', 'bad'); } }; rd.readAsText(f);
  };
  ACT.newGameConfirm = async () => { if (await UI.ask('Start a new game? Your current save will be overwritten.', 'Start new game')) { L.wipe(); App.newGameScreen(); } };
  ACT.save = () => { const ok = L.save(); toast(ok ? 'Game saved.' : 'Save failed (storage full?) — try exporting.', ok ? 'good' : 'bad'); };

  // ---------- sim controls ----------
  function busy(on, text) {
    const el = document.getElementById('busy');
    el.style.display = on ? 'flex' : 'none';
    if (text) el.querySelector('span').textContent = text;
  }
  // simulate until predicate says stop. Stops before the user's game on stopDay if playUser.
  async function simUntil(stopFn, label) {
    const g = G();
    busy(true, label || 'Simulating…');
    let n = 0;
    while (g.phase === 'regular' || g.phase === 'playoffs') {
      if (stopFn()) break;
      const phase0 = g.phase;
      L.simDay(false);
      n++;
      if (g.phase !== phase0) break;
      if (n % 3 === 0) { busy(true, `Simulating… ${U.fmtDate(L.dateOf(g.day))}`); await new Promise(r => setTimeout(r, 0)); }
    }
    busy(false);
    L.save(); render();
  }
  ACT.simDays = d => { const g = G(), end = g.day + (+d.n); simUntil(() => g.day >= end); };
  ACT.simTo = d => {
    const g = G();
    if (d.to === 'deadline') simUntil(() => g.day > g.deadlineDay);
    else if (d.to === 'playoffs') simUntil(() => g.phase !== 'regular');
    else simUntil(() => g.phase !== 'playoffs');
  };
  ACT.simNextGame = async () => {
    const g = G();
    // sim days until the day of the user's next game (not including it)
    await simUntil(() => { const ug = L.userGameOn(g.day); return ug && !ug.played; });
    const ug = L.userGameOn(g.day);
    if (ug && !ug.played) gamePrompt(ug);
  };
  ACT.simToGame = async d => {
    const g = G(); const gm = g.games.find(x => x.id === +d.gid);
    await simUntil(() => g.day >= gm.day);
    if (!gm.played && gm.day === g.day) gamePrompt(gm);
  };
  ACT.simToDay = async d => {
    const g = G(), day = +d.day;
    await simUntil(() => g.day >= day);
    const ug = L.userGameOn(g.day);
    UI.st.calSel = g.day;
    render();
    if (ug && !ug.played) gamePrompt(ug);
  };
  ACT.playToday = () => { const ug = L.userGameOn(G().day); if (ug) gamePrompt(ug); };
  function gamePrompt(gm) {
    const g = G(), home = gm.h === g.userTid, opp = L.team(home ? gm.a : gm.h);
    modal(`<h2>Game day: ${home ? 'vs' : '@'} ${esc(opp.full)}</h2><div class="muted">${U.fmtDate(L.dateOf(gm.day), { weekday: 'long', month: 'long', day: 'numeric' })}${gm.po ? ' · ' + UI.poLabel(gm) : ''}</div>
      <div class="ng-teams">${logo(L.team(g.userTid), 70)}<div class="ng-vs">${home ? 'vs' : '@'}</div>${logo(opp, 70)}</div>
      <div class="btnrow center"><button class="btn primary big" data-act="playLive" data-gid="${gm.id}">▶ Play Live</button><button class="btn big" data-act="quickSim" data-gid="${gm.id}">⚡ Quick Sim</button><button class="btn big ghost" data-act="go" data-v="rotation">Set rotation first</button></div>`);
  }
  ACT.quickSim = d => {
    const g = G(); const gm = g.games.find(x => x.id === +d.gid);
    closeModal();
    L.simDay(false);
    L.save(); render();
    UI.boxScore(gm.id);
  };
  ACT.playLive = d => {
    const g = G(); const gm = g.games.find(x => x.id === +d.gid);
    closeModal();
    // sim the rest of today's league games first
    L.simDay(true);
    Live.start(gm);
  };
})();
