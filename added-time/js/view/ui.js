/* Wires the engine to the table, the sound and the page. */
(function (root) {
  const AT = root.AT, DATA = root.AT_DATA, CH = root.AT_CHARACTERS;
  const store = AT.store, audio = AT.audio, S = AT.schedule;
  const $ = id => document.getElementById(id);
  const app = $('app'), input = $('answer'), goBtn = $('goBtn'), varBtn = $('varBtn'), dmyBtn = $('dmyBtn'), choices = $('choices'), logEl = $('log');

  const today = new Date();
  const DAY = Math.max(1, S.dayNumber(today));
  $('dayNo').textContent = DAY;

  let game = null, scene = null, lid = null, mode = 'daily';
  let last = performance.now(), tickAcc = 0, running = false;
  const perf = { n: 0, sum: 0, lastNow: performance.now() };
  const SPEED = Math.min(8, Math.max(1, +new URLSearchParams(location.search).get('speed') || 1)); // test aid only

  /* ---------------- layout that survives the on-screen keyboard ---------------- */
  function fit() {
    const vv = root.visualViewport;
    const h = vv ? vv.height : root.innerHeight;
    app.style.setProperty('--vh', h + 'px');
    app.style.top = (vv ? vv.offsetTop : 0) + 'px';
    if (scene) scene.resize();
    if (lid && !$('titleScreen').hidden) lid.resize();
  }
  if (root.visualViewport) { root.visualViewport.addEventListener('resize', fit); root.visualViewport.addEventListener('scroll', fit); }
  root.addEventListener('resize', fit);
  if (root.ResizeObserver) new ResizeObserver(() => scene && scene.resize()).observe($('stage'));

  /* ---------------- reaction lines that don't repeat too often ---------------- */
  const decks = {};
  function line(charId, kind) {
    const key = charId + '/' + kind;
    const pool = (CH.LINES[charId] || {})[kind];
    if (!pool || !pool.length) return null;
    if (!decks[key] || !decks[key].length) {
      const d = pool.slice(); for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
      if (decks[key + '_last'] && d[d.length - 1] === decks[key + '_last'] && d.length > 1) [d[0], d[d.length - 1]] = [d[d.length - 1], d[0]];
      decks[key] = d;
    }
    const l = decks[key].pop(); decks[key + '_last'] = l; return l;
  }

  /* ---------------- the little log under the table ---------------- */
  function log(text, cls) {
    const d = document.createElement('div'); d.textContent = text; if (cls) d.className = cls;
    logEl.prepend(d);
    [...logEl.children].forEach((el, i) => { if (i > 0) el.classList.add('old'); if (i > 1) el.remove(); });
  }

  const nameOf = i => i === 0 ? 'You' : game.players[i].name;
  const possessive = i => i === 0 ? 'Your' : game.players[i].name + '\u2019s';

  function setHolderLine(text, you) { const el = $('holderLine'); el.textContent = text; el.classList.toggle('you', !!you); }
  function renderCards() {
    const me = game.players[0];
    $('myCards').innerHTML = me.cards ? '<i class="yellow"></i>' + (me.cards > 1 ? '<i class="red"></i>' : '') : '';
  }
  function setInputState() {
    const mine = game && game.phase === 'live' && game.holder === 0;
    goBtn.classList.toggle('idle', !mine);
    dmyBtn.hidden = !game || !game.dummies || game.phase === 'over';
    dmyBtn.classList.toggle('idle', !mine);
    input.classList.toggle('waiting', !mine);
    input.placeholder = mine ? 'Your ball. Name one.' : game && game.holder >= 0 && game.phase === 'live' ? possessive(game.holder) + ' ball...' : 'Type ahead if you like';
  }

  /* ---------------- engine events ---------------- */
  function onEvent(e) {
    switch (e.type) {
      case 'round': {
        const rd = e.round, cat = rd.cat;
        const lab = $('label'); lab.classList.remove('flip'); void lab.offsetWidth; lab.classList.add('flip');
        $('sportName').textContent = DATA.SPORTS[cat.sport].name;
        const rt = $('roundType'); rt.textContent = e.typeName; rt.className = 't-' + rd.type; void rt.offsetWidth; rt.classList.add('stamp');
        $('roundNo').textContent = (game.stage > 1 ? 'Table ' + game.stage + ' · ' : '') + 'Round ' + rd.n;
        $('catTitle').textContent = cat.title;
        const hint = $('catHint');
        hint.innerHTML = '';
        if (e.bannedNames.length) { hint.innerHTML = '<b>Banned:</b> ' + e.bannedNames.map(esc).join(', '); }
        else hint.textContent = cat.hint || '';
        if (rd.type === 'quick') hint.textContent = (cat.hint ? cat.hint + '. ' : '') + 'Less time on the clock.';
        if (rd.type === 'switch') hint.textContent = (cat.hint ? cat.hint + '. ' : '') + 'Direction can flip.';
        scene.changeSport(cat.sport);
        scene.setHolder(-1);
        scene.setDir(1);
        audio.ratchet(); setTimeout(() => audio.wind(5), 500);
        log('Round ' + rd.n + ': ' + e.typeName, 'sys');
        setHolderLine('Winding up...');
        break;
      }
      case 'kickoff': scene.setHolder(e.holder); audio.whistleShort && audio.whistleShort(); audio.knock(1.3); break;
      case 'restart': setHolderLine('Play on'); break;
      case 'turn': {
        scene.setHolder(e.holder);
        if (e.human) { setHolderLine('Your ball', true); if (document.activeElement !== input && !matchMedia('(pointer: coarse)').matches) input.focus(); }
        else setHolderLine(nameOf(e.holder) + ' has it');
        varBtn.hidden = true;
        setInputState();
        break;
      }
      case 'think': {
        scene.think(e.player, true);
        const l = Math.random() < 0.45 ? line(game.players[e.player].id, 'think') : null;
        scene.say(e.player, l || '...', l ? 'line' : 'think', 3);
        break;
      }
      case 'reject': {
        if (e.why === 'cancel') break;
        const who = e.player;
        scene.say(who, e.text, 'no', 1.8); scene.react(who, 'wrong'); audio.wrong();
        const reasonText = e.why === 'used' ? 'already had' : e.why === 'banned' ? 'banned this round' : (e.reason || 'not on the list');
        log(nameOf(who) + ': ' + e.text + ' \u2014 ' + reasonText, 'no');
        if (who === 0) { input.classList.remove('shake'); void input.offsetWidth; input.classList.add('shake'); varBtn.hidden = !e.canVar; }
        else if (Math.random() < 0.5) { const l = line(game.players[who].id, 'wrong'); if (l) setTimeout(() => scene.say(who, l, 'line', 1.4), 900); }
        break;
      }
      case 'ambiguous': {
        const surname = e.text.trim();
        choices.innerHTML = '<p>Which ' + esc(surname) + '?</p>';
        e.options.forEach(o => { const b = mkBtn(o.name, () => { clearChoices(); game.chooseAmbiguous(o.idx); }); choices.appendChild(b); });
        choices.appendChild(mkBtn('Neither', () => { clearChoices(); game.chooseAmbiguous(null); }));
        choices.hidden = false;
        break;
      }
      case 'accept': {
        const who = e.player;
        scene.think(who, false);
        scene.say(who, e.name, e.rare ? 'rare' : e.viaVar ? 'var' : 'ok', 1.9);
        if (who === 0) {
          input.value = ''; varBtn.hidden = true; $('score').textContent = e.score; audio[e.rare ? 'rare' : 'good']();
          if (e.rare && e.streak > 1) { log('Deep cut \u00d7' + e.streak + ': +' + e.bonus, 'rare'); setTimeout(() => scene.say('ref', 'Deep cut \u00d7' + e.streak, 'line', 1.2), 300); }
        }
        else audio.knock(0.9 + Math.random() * 0.3);
        log(nameOf(who) + ': ' + e.name + (e.rare ? '  (rare)' : '') + (e.viaVar ? '  (VAR)' : ''), e.rare ? 'rare' : '');
        if (who !== 0 && Math.random() < 0.3) { const l = line(game.players[who].id, 'pass'); if (l) setTimeout(() => scene.say(who, l, 'line', 1.2), 1300); }
        break;
      }
      case 'dummyEarned': log('Two rare ones: you\u2019ve earned a Dummy.', 'sys'); audio.ratchet(); setInputState(); break;
      case 'dummy': scene.say(0, 'Dummy!', 'rare', 1.2); scene.react(0, 'cheer'); log('You: dummy. It runs on to ' + nameOf(e.to) + '.', 'sys'); break;
      case 'var': log('VAR: overturned. Added to the check list.', 'sys'); saveVar(e.record); break;
      case 'switch': scene.setDir(e.dir); audio.ratchet(); log('Switch! Play goes the other way.', 'sys'); break;
      case 'nutmeg': {
        audio.rare();
        choices.innerHTML = '<p>Nutmeg. Who gets it?</p>';
        e.options.forEach(j => { const b = mkBtn(game.players[j].name, () => pickNutmeg(j)); b.classList.add('nut'); choices.appendChild(b); });
        choices.hidden = false;
        scene.highlight = e.options;
        setHolderLine('Nutmeg: pick a victim', true);
        break;
      }
      case 'pass': {
        clearChoices(); scene.highlight = null;
        const lead = scene.pass(e.from, e.to, e.sport, e.duration, e.nutmeg);
        setHolderLine((e.nutmeg ? 'Nutmeg! ' : e.dummy ? 'Dummy! ' : '') + '\u2192 ' + (e.to === 0 ? 'You' : nameOf(e.to)), e.to === 0);
        setInputState();
        break;
      }
      case 'land': break;
      case 'empty': log('That\u2019s the lot. Nothing left.', 'sys'); break;
      case 'whistle': {
        clearChoices(); scene.highlight = null; varBtn.hidden = true;
        const i = e.player, red = e.red;
        audio.whistle(); setTimeout(() => (red ? audio.groan() : audio.cheer()), 250);
        scene.whistle(i, red ? 'red' : 'yellow', e.exit, () => {});
        setHolderLine((red ? 'Red card: ' : 'Yellow card: ') + nameOf(i), i === 0);
        log('Whistle. ' + (i === 0 ? 'You\u2019re' : nameOf(i) + '\u2019s') + (red ? ' sent off.' : ' booked.'), 'sys');
        if (i !== 0) {
          const l = line(game.players[i].id, red ? 'red' : 'yellow');
          if (l) setTimeout(() => scene.say(i, l, 'line', 1.6), 500);
          if (red) { const others = game.active().filter(j => j !== 0 && j !== i); if (others.length) { const g = others[Math.floor(Math.random() * others.length)]; const gl = line(game.players[g].id, 'gloat'); if (gl) setTimeout(() => scene.say(g, gl, 'line', 1.3), 1700); } }
        } else renderCards();
        scene.say('ref', red ? 'Off!' : 'Booked.', 'line', 1.2);
        setInputState();
        break;
      }
      case 'stagewon': {
        audio.cheer(); setTimeout(() => audio.wind(10), 900);
        setHolderLine('Last one standing', true);
        log('Table cleared. Winding them up tighter...', 'sys');
        scene.figs[0].cheer();
        break;
      }
      case 'stage': scene.reset(); log('Table ' + e.stage + '. They\u2019re quicker now.', 'sys'); break;
      case 'over': setTimeout(() => showEnd(e.result), 2200); break;
    }
  }

  function pickNutmeg(j) { clearChoices(); scene.highlight = null; game.chooseNutmeg(j); }
  function clearChoices() { choices.hidden = true; choices.innerHTML = ''; }
  function mkBtn(text, fn) {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = text;
    b.addEventListener('pointerdown', ev => ev.preventDefault()); // keep the keyboard open
    b.addEventListener('click', fn); return b;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch])); }

  /* ---------------- input ---------------- */
  [goBtn, varBtn, dmyBtn].forEach(b => b.addEventListener('pointerdown', ev => ev.preventDefault()));
  $('form').addEventListener('submit', ev => {
    ev.preventDefault();
    if (!game) return;
    if (game.phase === 'ambiguous') return;
    const v = input.value;
    if (!v.trim()) return;
    const r = game.submit(v);
    if (r.why === 'notyours') { input.classList.remove('shake'); void input.offsetWidth; input.classList.add('shake'); }
    else if (!r.ok && r.why !== 'ambiguous') input.select();
  });
  dmyBtn.addEventListener('click', () => { if (game && game.useDummy()) { input.value = ''; setInputState(); } });
  varBtn.addEventListener('click', () => { if (game && game.useVar()) { varBtn.hidden = true; input.value = ''; } });
  $('cv').addEventListener('click', ev => {
    if (!game || game.phase !== 'nutmeg') return;
    const r = $('cv').getBoundingClientRect();
    const i = scene.hitTest(ev.clientX - r.left, ev.clientY - r.top);
    if (i > 0 && scene.highlight && scene.highlight.includes(i)) pickNutmeg(i);
  });

  /* ---------------- sound toggle ---------------- */
  const muteBtn = $('muteBtn');
  function applyMute(m) { audio.setMuted(m); muteBtn.classList.toggle('off', m); muteBtn.setAttribute('aria-label', m ? 'Unmute sound' : 'Mute sound'); }
  applyMute(!!store.get('muted', false));
  muteBtn.addEventListener('pointerdown', ev => ev.preventDefault());
  muteBtn.addEventListener('click', () => { const m = !audio.muted; store.set('muted', m); applyMute(m); audio.init(); });

  /* ---------------- check list (VAR) ---------------- */
  function saveVar(rec) { const list = store.get('checklist', []); list.push(rec); store.set('checklist', list); }
  // Download the list as JSON, and also copy it (downloads are blocked inside some hosted frames).
  function exportVar(ev) {
    const list = store.get('checklist', []);
    const text = JSON.stringify({ exported: new Date().toISOString(), note: 'Answers accepted by VAR in Added Time. Check, then add to data/categories.js if right.', items: list }, null, 2);
    try {
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
      a.download = 'added-time-check-list.json'; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    } catch (e) { /* blocked: the copy below still works */ }
    const btn = ev && ev.currentTarget, was = btn && btn.textContent;
    const done = msg => { if (btn) { btn.textContent = msg; setTimeout(() => { btn.textContent = was; }, 1800); } };
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => done('Saved, and copied too'), () => done('Saved'));
  }
  $('exportBtn').addEventListener('click', exportVar);
  $('lidExport').addEventListener('click', exportVar);

  /* ---------------- screens ---------------- */
  function show(id) { ['titleScreen', 'howScreen', 'endScreen'].forEach(s => $(s).hidden = s !== id); }

  function statsLine() {
    const st = store.get('stats', { streak: 0, lastDay: null, best: 0, played: 0 });
    const done = store.get('daily-' + DAY, null);
    const bits = [];
    if (st.played) bits.push('Played ' + st.played);
    if (st.streak) bits.push('Streak ' + st.streak + (st.streak === 1 ? ' day' : ' days'));
    if (st.best) bits.push('Best ' + st.best + ' pts');
    const cl = store.get('checklist', []).length;
    $('lidExport').hidden = !cl;
    if (cl) $('lidExport').textContent = 'Export VAR check list (' + cl + ')';
    if (done) bits.push('Today: done, ' + done.score + ' pts');
    if (!store.persistent) bits.push('(Storage is blocked, so nothing will be kept)');
    $('stats').textContent = bits.join(' \u00b7 ');
    $('playBtn').textContent = done ? 'Today\u2019s result' : 'Today\u2019s game';
  }

  function startGame(m) {
    audio.init(); audio.startCrowd();
    mode = m;
    if (m === 'daily') { const done = store.get('daily-' + DAY, null); if (done) { showEnd(done, true); return; } }
    show(null);
    lid = null;
    logEl.innerHTML = ''; clearChoices(); input.value = ''; varBtn.hidden = true; dmyBtn.hidden = true;
    game = new AT.engine.Game({ data: DATA, characters: CH.CHARACTERS, mode: m, day: DAY });
    scene.setPlayers(game.players);
    scene.reset();
    $('score').textContent = '0'; renderCards();
    game.on(onEvent);
    game.start();
    scene.changeSport(game.round.cat.sport, true);
    setInputState();
    if (!matchMedia('(pointer: coarse)').matches) input.focus();
    running = true;
  }

  function shareText(r) {
    const head = r.mode === 'daily' ? 'Added Time #' + r.day : 'Added Time (practice)';
    const cards = r.cards.map(c => c === 'red' ? '\uD83D\uDFE5' : '\uD83D\uDFE8').join('');
    const mid = (r.tablesWon ? 'Cleared ' + r.tablesWon + (r.tablesWon === 1 ? ' table. ' : ' tables. ') : '') + 'Sent off after ' + r.passes + (r.passes === 1 ? ' pass' : ' passes');
    return head + '\n' + mid + '\n' + cards + (r.bestSport ? ' Best sport: ' + r.bestSport : '') + '\n' + 'Beat that.';
  }

  function showEnd(r, revisit) {
    running = false;
    if (!revisit && r.mode === 'daily') {
      store.set('daily-' + r.day, r);
      const st = store.get('stats', { streak: 0, lastDay: null, best: 0, played: 0 });
      st.played++; st.streak = st.lastDay === r.day - 1 ? st.streak + 1 : st.lastDay === r.day ? st.streak : 1; st.lastDay = r.day;
      st.best = Math.max(st.best || 0, r.score); store.set('stats', st);
    } else if (!revisit) { const pb = store.get('practiceBest', 0); if (r.score > pb) store.set('practiceBest', r.score); }
    $('endKicker').textContent = r.mode === 'daily' ? 'Added Time #' + r.day + (revisit ? ' \u00b7 already played' : '') : 'Practice';
    $('endTitle').textContent = r.tablesWon ? 'Cleared ' + r.tablesWon + (r.tablesWon > 1 ? ' tables' : ' table') : 'Sent off';
    $('endLine').textContent = r.score + ' points from ' + r.passes + ' passes' + (r.rare ? ', ' + r.rare + ' rare' : '') + (r.bestStreak > 1 ? ', best deep-cut run ' + r.bestStreak : '') + '.' + (r.mode === 'daily' && revisit ? ' Same categories for everyone. New ones tomorrow.' : '');
    $('shareText').textContent = shareText(r);
    const cl = store.get('checklist', []);
    $('varBlock').hidden = !cl.length; $('varCount').textContent = cl.length;
    const st = store.get('stats', null);
    $('endStats').textContent = st && r.mode === 'daily' ? 'Streak ' + st.streak + ' \u00b7 best ' + st.best + ' pts' : '';
    $('shareBtn').textContent = 'Copy result';
    show('endScreen');
    input.blur();
  }

  $('shareBtn').addEventListener('click', async () => {
    const t = $('shareText').textContent;
    let ok = false;
    try { await navigator.clipboard.writeText(t); ok = true; } catch (e) {
      const ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select();
      try { ok = document.execCommand('copy'); } catch (e2) { ok = false; } ta.remove();
    }
    $('shareBtn').textContent = ok ? 'Copied' : 'Select and copy it';
  });
  $('playBtn').addEventListener('click', () => startGame('daily'));
  $('practiceBtn').addEventListener('click', () => startGame('practice'));
  $('againBtn').addEventListener('click', () => startGame('practice'));
  $('homeBtn').addEventListener('click', () => { show('titleScreen'); statsLine(); startLid(); });
  $('howBtn').addEventListener('click', () => show('howScreen'));
  document.querySelectorAll('.closeBtn').forEach(b => b.addEventListener('click', () => { show('titleScreen'); }));

  /* ---------------- the lid: figures idling on the box art ---------------- */
  let lidTimer = 0, lidHolder = 0;
  function startLid() {
    lid = new AT.Scene($('lidArt'), { lid: true });
    const ps = [{ human: true }].concat(CH.CHARACTERS.map(c => ({ ch: c })));
    lid.setPlayers(ps);
    lid.changeSport(['darts', 'snooker', 'football', 'sumo', 'oddball'][DAY % 5], true);
    lid.setHolder(1); lidHolder = 1;
  }

  /* ---------------- main loop ---------------- */
  function loop(now) {
    const dt = Math.min(0.1, (now - last) / 1000) * SPEED; last = now;
    // adaptive quality: if frames run slow for a couple of seconds, draw fewer pixels
    if (running && !document.hidden) {
      perf.n++; perf.sum += (now - perf.lastNow); 
      if (perf.n >= 120) { const avg = perf.sum / perf.n; if (avg > 24 && scene.maxDpr !== 1) { scene.maxDpr = (scene.maxDpr || 2) > 1.5 ? 1.5 : 1; scene.resize(); } perf.n = 0; perf.sum = 0; }
    }
    perf.lastNow = now;
    if (game && running) {
      game.tick(dt);
      const t = game.tension();
      scene.frame(dt, t);
      audio.crowd(t);
      // clockwork ticking that hurries as the end approaches (never a visible countdown)
      if (game.phase === 'live' || game.phase === 'ambiguous') {
        tickAcc += dt; const iv = 0.55 - 0.4 * t;
        if (tickAcc >= iv) { tickAcc = 0; audio.tick(t); }
      }
    }
    if (lid && !$('titleScreen').hidden) {
      lidTimer += dt;
      if (lidTimer > 1.8 && !lid.ball) { lidTimer = 0; let to = 1 + Math.floor(Math.random() * 5); if (to === lidHolder) to = to % 5 + 1; lid.pass(lidHolder, to, lid.sport, 0.8); lidHolder = to; }
      lid.frame(dt, 0);
    }
    requestAnimationFrame(loop);
  }
  document.addEventListener('visibilitychange', () => { last = performance.now(); });

  /* ---------------- boot ---------------- */
  scene = new AT.Scene($('cv'));
  scene.setPlayers([{ human: true }].concat(CH.CHARACTERS.map(c => ({ ch: c }))));
  scene.changeSport('darts', true);
  scene.onRelease = b => { const st = AT.themes.BALLS[b.sport]; if (st && audio[st.sound]) audio[st.sound](st.sound === 'roll' ? 0.5 : st.sound === 'wind' ? 4 : 1); };
  scene.onLand = () => audio.knock(1.1);
  scene.onSfx = k => audio[k] && audio[k]();
  scene.onThunk = () => audio.thud();
  fit();
  statsLine();
  startLid();
  show('titleScreen');
  requestAnimationFrame(loop);

  // test hook (harmless in play): lets automated checks drive the engine
  root.__AT = { get game() { return game; }, get scene() { return scene; }, startGame };
})(window);
