/* Wires a room to the table, the sound and the page.

   Two halves, kept apart on purpose:
   - HOST: owns the Room (rules, timer, answers). In an online game this half moves to a server.
   - SCREEN: everything else. It only ever sees the messages for its own seat (state + events), sent through a
     link that turns them into JSON text and back, exactly as a network would. It never touches the game itself. */
(function (root) {
  const AT = root.AT, PUB = root.AT_PUBLIC, CH = root.AT_CHARACTERS;
  const SPORTS = PUB.SPORTS;
  const store = AT.store, audio = AT.audio, S = AT.schedule, R = AT.room;
  const $ = id => document.getElementById(id);
  const app = $('app'), input = $('answer'), goBtn = $('goBtn'), varBtn = $('varBtn'), dmyBtn = $('dmyBtn'), powBtn = $('powBtn'), choices = $('choices'), logEl = $('log');

  const today = new Date();
  const DAY = Math.max(1, S.dayNumber(today));
  $('dayNo').textContent = DAY;
  const ENV = { data: null, characters: CH.CHARACTERS, sub: CH.SUB };     // data: the answers, fetched only for a game run on this phone
  const CHAR = {}; CH.CHARACTERS.concat([CH.SUB]).forEach(c => { CHAR[c.id] = c; });
  const COUNTS = PUB.COUNTS;

  let scene = null, home = null, running = false;
  let last = performance.now(), tickAcc = 0;
  const perf = { n: 0, sum: 0, lastNow: performance.now() };
  const SPEED = Math.min(8, Math.max(1, +new URLSearchParams(location.search).get('speed') || 1)); // test aid only

  /* ================= HOST (would be the server) ================= */
  const host = {
    room: null, mode: null, lastSaved: 0,
    open(cfg, saved) {
      this.room = saved ? R.Room.restore(saved, ENV) : new R.Room(cfg, ENV);
      this.mode = this.room.cfg.mode; this.lastSaved = this.room.step;
      return this.room;
    },
    begin() { if (!this.room.game.round) this.room.start(); },
    advance(dt) { if (!this.room) return; this.room.advance(dt); if (this.room.step - this.lastSaved >= 30) this.save(); },
    // The daily game is saved as it goes: config + every action. A refresh replays it to the same point.
    save() {
      if (!this.room || this.mode !== 'daily') return;
      this.lastSaved = this.room.step;
      if (this.room.game.phase === 'over') store.del('run-' + DAY); else store.set('run-' + DAY, this.room.save());
    },
    close() { this.room = null; }
  };

  /* The answers stay on the server for today's game and online tables. Only a game run on this phone
     (pass-the-phone, or the practice table) needs them, so only then are they fetched. */
  let answersP = null;
  function loadAnswers() {
    if (ENV.data) return Promise.resolve(true);
    if (answersP) return answersP;
    const files = ['categories'].concat([2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => 'categories' + n));
    answersP = files.reduce((p, f) => p.then(() => new Promise((res, rej) => {
      const el = document.createElement('script'); el.src = 'data/' + f + '.js?v=33'; el.onload = res; el.onerror = rej; document.head.appendChild(el);
    })), Promise.resolve()).then(() => { ENV.data = root.AT_DATA; return true; }).catch(() => { answersP = null; return false; });
    return answersP;
  }

  /* ================= SCREEN ================= */
  let link = null, st = null, me = 0, mode = 'daily', tension = 0, shownT = 0, heartAcc = 0;
  // Pass the phone: other people on this device, each with their own link and their own private messages.
  let locals = {}, party = false;
  const isLocal = i => !!locals[i];
  const dock = $('dock');
  const actor = () => st && isLocal(st.holder) ? st.holder : me;       // whose hands the phone is in
  const mineOf = i => (locals[i] && locals[i].st && locals[i].st.mine) || (st && st.mine) || {};

  /* ---------------- layout that survives the on-screen keyboard ---------------- */
  function fit() {
    const vv = root.visualViewport;
    const h = vv ? vv.height : root.innerHeight;
    app.style.setProperty('--vh', h + 'px');
    app.style.top = (vv ? vv.offsetTop : 0) + 'px';
    if (scene) scene.resize();
    if (home && !$('titleScreen').hidden) home.resize();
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
  // Whose lines a seat speaks: its character, the Sub for an absent person, nobody for a person.
  const voice = i => { const s = st.seats[i]; return s.kind === 'bot' ? s.look : s.status === 'away' ? 'sub' : null; };
  const quip = (i, kind) => { const v = voice(i); return v ? line(v, kind) : null; };

  /* ---------------- the little log under the table ---------------- */
  function log(text, cls) {
    const d = document.createElement('div'); d.textContent = text; if (cls) d.className = cls;
    logEl.prepend(d);
    [...logEl.children].forEach((el, i) => { if (i > 0) el.classList.add('old'); if (i > 1) el.remove(); });
  }

  const nameOf = i => i === me && !party ? 'You' : st.seats[i].name;
  const possessive = i => i === me && !party ? 'Your' : st.seats[i].name + '\u2019s';
  const yourBall = i => party ? st.seats[i].name + '\u2019s ball' : 'Your ball';

  function legTally(legs) { return st.seats.map((x, j) => (j === me && !party ? 'You' : x.name) + ' ' + legs[j]).join(', '); }
  function setHolderLine(text, you) { const el = $('holderLine'); el.textContent = text; el.classList.toggle('you', !!you); }
  function renderCards() {
    const sx = st.seats[actor()], c = sx.cards;
    $('myCards').innerHTML = (c ? '<i class="yellow"></i>' + (c > 1 ? '<i class="red"></i>' : '') : '') + (sx.chance ? '<b class="chanceChip" title="Second chance">2nd chance</b>' : '') + (sx.power ? '<b class="powChip" title="Power-up">Power</b>' : '');
  }
  function setInputState() {
    const mine = st && st.phase === 'live' && isLocal(st.holder);
    goBtn.classList.toggle('idle', !mine);
    dmyBtn.hidden = !st || !mineOf(actor()).dummies || st.phase === 'over';
    dmyBtn.classList.toggle('idle', !mine);
    const mo = st ? mineOf(actor()) : {};
    powBtn.hidden = !st || !mo.power || st.phase === 'over';
    powBtn.classList.toggle('idle', !mine);
    // the hint is for whoever holds the phone, and only for this round
    const hl = $('hintLine'); hl.hidden = !mo.hint; hl.textContent = mo.hint ? 'Hint: ' + mo.hint : '';
    input.classList.toggle('waiting', !mine);
    input.placeholder = mine ? yourBall(st.holder) + '. Name one.' : st && st.phase === 'live' ? possessive(st.holder) + ' ball...' : 'Type ahead if you like';
  }
  function setLabel(rd, animate) {
    const cat = rd.cat;
    const lab = $('label');
    if (animate) { lab.classList.remove('flip'); void lab.offsetWidth; lab.classList.add('flip'); }
    $('sportName').textContent = SPORTS[cat.sport].name;
    const rt = $('roundType'); rt.textContent = rd.typeName; rt.className = 't-' + rd.rtype; if (animate) { void rt.offsetWidth; rt.classList.add('stamp'); }
    $('roundNo').textContent = (st.stage > 1 ? 'Table ' + st.stage + ' \u00b7 ' : '') + 'Round ' + rd.n;
    $('catTitle').textContent = cat.title;
    const hint = $('catHint');
    hint.innerHTML = '';
    if (rd.bannedNames.length) hint.innerHTML = '<b>Banned:</b> ' + rd.bannedNames.map(esc).join(', ');
    else hint.textContent = cat.hint || '';
    if (rd.rtype === 'quick') hint.textContent = (cat.hint ? cat.hint + '. ' : '') + 'Less time on the clock.';
    if (rd.rtype === 'switch') hint.textContent = (cat.hint ? cat.hint + '. ' : '') + 'Direction can flip.';
  }

  /* Put the table back exactly as the state says (after a refresh, or on joining). */
  function applySync() {
    scene.setPlayers(st.seats.map((s, i) => ({ name: s.name, look: s.look, custom: s.custom, kind: s.kind, status: s.status, local: isLocal(i) && i !== me })), me);
    scene.meName = party ? st.seats[me].name : null;
    scene.reset();
    st.seats.forEach((s, i) => { const f = scene.figs[i]; f.cards = s.cards; if (s.out) { f.out = true; f.hidden = true; scene.vacant.add(i); } });
    if (st.round) { setLabel(st.round, false); scene.changeSport(st.round.cat.sport, true); }
    scene.setHolder(st.phase === 'live' || st.phase === 'ambiguous' ? st.holder : -1);
    if (st.phase === 'live' || st.phase === 'ambiguous') setHolderLine(isLocal(st.holder) ? yourBall(st.holder) : nameOf(st.holder) + ' has it', isLocal(st.holder));
    scene.setDir(st.dir);
    $('score').textContent = st.seats[me].score;
    renderCards(); setInputState();
    if (st.mine.pending && st.mine.pending.kind === 'nutmeg') showNutmeg(st.mine.pending.options);
    if (st.mine.pending && st.mine.pending.kind === 'ambiguous') showAmbiguous('', st.mine.pending.options);
    if (st.mine.pending && st.mine.pending.kind === 'pick') showPick(st.mine.pending.options);
    if (st.chanceGame) startChance(st.chanceGame, st.chanceGame.t);
    if (st.result) showEnd(st.result);
  }

  /* The running order across the top: who has it, who's next, and the rest in the order the ball goes. */
  function renderOrder() {
    const el = $('order');
    if (!st || !st.seats || st.phase === 'over') { el.innerHTML = ''; scene && (scene.nextSeat = -1); return; }
    const n = st.seats.length, dir = st.dir || 1, list = [];
    let j = st.holder;
    for (let k = 0; k < n; k++) { if (!st.seats[j].out) list.push(j); j = ((j + dir) % n + n) % n; }
    const next = list.length > 1 ? list[1] : -1;
    if (scene) scene.nextSeat = next;
    const legs = st.bestOf3 ? st.seats.map(x => x.legs || 0) : null;
    const key = list.join(',') + '/' + party + '/' + me + '/' + (legs ? legs.join('') : '');
    if (el.dataset.key === key) return;
    el.dataset.key = key;
    el.innerHTML = list.map((s, k) => {
      const nm = esc(s === me && !party ? 'You' : st.seats[s].name);
      const cls = k === 0 ? 'has' : k === 1 ? 'next' : '';
      const pips = legs ? '<span class="legPips" aria-label="' + legs[s] + ' of 2 legs">' + '<i class="won"></i>'.repeat(Math.min(2, legs[s])) + '<i></i>'.repeat(Math.max(0, 2 - legs[s])) + '</span>' : '';
      return '<li class="' + cls + '">' + (k === 0 ? '<i class="ballDot" aria-hidden="true"></i>' : '') + (k === 1 ? '<small>next</small>' : '') + nm + pips + '</li>';
    }).join('');
    el.setAttribute('aria-label', 'Order of play: ' + list.map(s => s === me && !party ? 'you' : st.seats[s].name).join(', then '));
  }

  function onMessage(m) {
    if (m.state) { st = m.state; renderOrder(); }
    if (m.kind === 'sync') { applySync(); return; }
    if (m.kind === 'tension') { tension = m.t; return; }
    if (m.kind === 'ev') onEvent(m.ev);
  }

  function act(action, ...args) {
    const l = locals[actor()] ? locals[actor()].link : link;
    if (!l) return { ok: false };
    const r = l.act(action, ...args);
    host.save();
    return r;
  }

  /* ---------------- events for this seat ---------------- */
  function onEvent(e) {
    const i = e.seat;
    // the game has moved on: the second-chance card goes, even mid-replay
    if (chance && chance.done && !chance.tryIt && /^(round|restart|leg|stage|over|turn)$/.test(e.type)) finishChance();
    switch (e.type) {
      case 'round': {
        setLabel(Object.assign({}, st.round, { n: e.n, rtype: e.rtype, typeName: e.typeName, cat: e.cat, bannedNames: e.bannedNames }), true);
        scene.changeSport(e.cat.sport);
        scene.setHolder(-1);
        scene.setDir(1);
        audio.ratchet(); setTimeout(() => audio.wind(5), 500);
        rememberTopic(e.cat, e.n);
        log('Round ' + e.n + ': ' + e.typeName + (e.pickedBy != null ? ' \u00b7 picked by ' + (e.pickedBy === me && !party ? 'you' : st.seats[e.pickedBy].name) : ''), 'sys');
        setHolderLine('Winding up...');
        break;
      }
      case 'kickoff': scene.setHolder(i); audio.whistleShort && audio.whistleShort(); audio.knock(1.3); break;
      case 'restart': setHolderLine('Play on'); break;
      case 'turn': {
        scene.setHolder(i);
        if (isLocal(i)) { setHolderLine(yourBall(i), true); renderCards(); $('score').textContent = st.seats[i].score; if (document.activeElement !== input && !matchMedia('(pointer: coarse)').matches) input.focus(); }
        else setHolderLine(nameOf(i) + ' has it');
        varBtn.hidden = true;
        setInputState();
        break;
      }
      case 'think': {
        scene.think(i, true);
        const l = Math.random() < 0.45 ? quip(i, 'think') : null;
        scene.say(i, l || '...', l ? 'line' : 'think', 3);
        break;
      }
      case 'reject': {
        if (e.why === 'cancel') break;
        scene.say(i, e.text, 'no', 1.8); scene.react(i, 'wrong'); audio.wrong();
        const reasonText = e.why === 'used' ? 'already had' : e.why === 'banned' ? 'banned this round' : (e.reason || 'not on the list');
        log(nameOf(i) + ': ' + e.text + ' \u2014 ' + reasonText, 'no');
        if (isLocal(i)) { input.classList.remove('shake'); void input.offsetWidth; input.classList.add('shake'); if (i === me) offerVar(i, e); }
        else if (Math.random() < 0.5) { const l = quip(i, 'wrong'); if (l) setTimeout(() => scene.say(i, l, 'line', 1.4), 900); }
        break;
      }
      case 'ambiguous': if (i === me) showAmbiguous(e.text, e.options); else if (!isLocal(i)) scene.say(i, '?', 'think', 1.5); break;
      case 'accept': {
        scene.think(i, false);
        scene.say(i, e.name, e.rare ? 'rare' : e.viaVar ? 'var' : 'ok', 1.9);
        if (isLocal(i)) {
          input.value = ''; varBtn.hidden = true; $('score').textContent = e.score; audio[e.rare ? 'rare' : 'good']();
          if (e.rare && e.streak > 1) { log('Deep cut \u00d7' + e.streak + ': +' + e.bonus, 'rare'); setTimeout(() => scene.say('ref', 'Deep cut \u00d7' + e.streak, 'line', 1.2), 300); }
        } else audio.knock(0.9 + Math.random() * 0.3);
        log(nameOf(i) + ': ' + e.name + (e.rare ? '  (rare)' : '') + (e.viaVar ? '  (VAR)' : ''), e.rare ? 'rare' : '');
        if (e.rare) { scene.react(i, 'celebrate'); scene.crowdReact('rare', i); setTimeout(() => audio.cheer(), 150); }
        if (!isLocal(i) && Math.random() < 0.3) { const l = quip(i, 'pass'); if (l) setTimeout(() => scene.say(i, l, 'line', 1.2), 1300); }
        break;
      }
      case 'powerEarned': {
        if (isLocal(i)) { log((i === me && !party ? 'Rare find: you\u2019ve' : nameOf(i) + ' has') + ' earned a power-up.', 'rare'); audio.ratchet(); }
        else log(nameOf(i) + ' earns a power-up.', 'sys');
        renderCards(); setInputState(); break;
      }
      case 'hint': if (i === me) gotHint(e.hint); else log(nameOf(i) + ' used a hint.', 'sys'); break;
      case 'pick': if (i === me) showPick(e.options); else { setHolderLine(nameOf(i) + ' is picking the next category'); log(nameOf(i) + ' is picking the next category.', 'sys'); } break;
      case 'picked': {
        clearChoices();
        log(nameOf(i) + ' picked the next category: ' + e.name + ' (' + SPORTS[e.sport].name + ')', 'rare');
        scene.say(i, 'Next: ' + e.name, 'rare', 1.8); audio.ratchet();
        setHolderLine(isLocal(st.holder) ? yourBall(st.holder) : nameOf(st.holder) + ' has it', isLocal(st.holder));
        renderCards(); setInputState(); break;
      }
      case 'dummyEarned': if (i === me) { log('Two rare ones: you\u2019ve earned a Dummy.', 'sys'); audio.ratchet(); setInputState(); } break;
      case 'dummy': scene.say(i, 'Dummy!', 'rare', 1.2); scene.react(i, 'cheer'); log(nameOf(i) + ': dummy. It runs on to ' + nameOf(e.to) + '.', 'sys'); break;
      case 'var': scene.endVar && scene.endVar(); clearChoices(); log((i === me ? 'VAR' : nameOf(i) + '\u2019s VAR') + ': overturned.' + (i === me ? ' Added to the check list.' : ''), 'sys'); if (i === me && e.record) saveVar(e.record); break;
      case 'switch': scene.setDir(e.dir); audio.ratchet(); log('Switch! Play goes the other way.', 'sys'); break;
      case 'nutmeg': if (i === me) { audio.rare(); showNutmeg(e.options); } break;
      case 'varStart': {
        varBtn.hidden = true; scene.startVar && scene.startVar(); audio.whistleShort && audio.whistleShort();
        log('VAR: ' + nameOf(i) + ' wants “' + e.text + '”. Everyone votes.', 'sys');
        setHolderLine('VAR check', true);
        showVote(e.text, e.voters.filter(isLocal));
        break;
      }
      case 'varVote': scene.say(i, e.yes ? 'Yes' : 'No', 'line', 1.6); break;
      case 'varDenied': scene.endVar && scene.endVar(); clearChoices(); log('VAR: decision stands (' + e.yes + '–' + e.no + ').', 'sys'); scene.say('ref', 'No goal', 'line', 1.4); break;
      case 'swap': log('New topic.', 'sys'); break;
      case 'wrongCard': log(nameOf(i) + ': wrong answer. That\u2019s a card.', 'sys'); break;
      case 'status': {
        scene.setAway(i, e.status === 'away');
        log(nameOf(i) + (e.status === 'away' ? ' has dropped out. The Sub is on.' : ' is back.'), 'sys');
        break;
      }
      case 'pass': {
        if (choices.dataset.kind === 'power') clearChoices();
        clearChoices(); scene.highlight = null;
        scene.pass(e.from, e.to, e.sport, e.duration, e.nutmeg);
        if (e.close) {   // got rid of it with the whistle at the lips
          scene.crowdReact('close', e.from); audio.gasp();
          setTimeout(() => scene.say(e.from, ['Phew.', 'Close!', 'Too close.', 'Get in.'][Math.floor(Math.random() * 4)], 'line', 1.1), 250);
          log('Close one from ' + (e.from === me && !party ? 'you' : st.seats[e.from].name) + '.', 'sys');
        }
        setHolderLine((e.nutmeg ? 'Nutmeg! ' : e.dummy ? 'Dummy! ' : '') + '\u2192 ' + nameOf(e.to), isLocal(e.to));
        setInputState();
        break;
      }
      case 'land': break;
      case 'empty': log('That\u2019s the lot. Nothing left.', 'sys'); break;
      case 'whistle': {
        clearChoices(); scene.highlight = null; varBtn.hidden = true;
        const red = e.red;
        audio.whistle(); setTimeout(() => (red ? audio.groan() : audio.cheer()), 250);
        scene.whistle(i, red ? 'red' : 'yellow', e.exit, () => {});
        if (red && !e.chance) { scene.crowdReact('red', i); setTimeout(() => audio.jeer(), 700); }
        if (e.chance) { setHolderLine('Red card: ' + nameOf(i) + '. Second chance!', isLocal(i)); log((i === me && !party ? 'You get' : nameOf(i) + ' gets') + ' a second chance.', 'sys'); scene.say('ref', 'One shot.', 'line', 1.2); renderCards(); setInputState(); break; }
        setHolderLine((red ? 'Red card: ' : 'Yellow card: ') + nameOf(i), isLocal(i));
        log('Whistle. ' + (i === me && !party ? 'You\u2019re' : nameOf(i) + '\u2019s') + (red ? ' sent off.' : ' booked.'), 'sys');
        if (!isLocal(i)) {
          const l = quip(i, red ? 'red' : 'yellow');
          if (l) setTimeout(() => scene.say(i, l, 'line', 1.6), 500);
          if (red) {
            const others = st.seats.map((s, j) => j).filter(j => j !== me && j !== i && !st.seats[j].out && voice(j));
            if (others.length) { const g = others[Math.floor(Math.random() * others.length)]; const gl = quip(g, 'gloat'); if (gl) setTimeout(() => scene.say(g, gl, 'line', 1.3), 1700); }
          }
        } else { renderCards(); $('score').textContent = st.seats[i].score; }
        scene.say('ref', red ? 'Off!' : 'Booked.', 'line', 1.2);
        setInputState();
        break;
      }
      case 'chanceEarned': log(nameOf(i) + (i === me && !party ? ' earned' : ' earns') + ' a second chance.', 'rare'); audio.ratchet(); renderCards(); break;
      case 'chance': startChance(e, -e.lead); break;
      case 'chanceResult': endChance(e); break;
      case 'stagewon': {
        audio.cheer(); setTimeout(() => audio.wind(10), 900);
        setHolderLine('Last one standing', true);
        log('Table cleared. Winding them up tighter...', 'sys');
        scene.figs[me].cheer();
        break;
      }
      case 'legwon': {
        audio.cheer();
        const w = e.seat, who = w === me && !party ? 'You take' : nameOf(w) + ' takes';
        setHolderLine(who + ' leg ' + e.leg, isLocal(w));
        log(who + ' leg ' + e.leg + '. ' + legTally(e.legs) + '.', 'rare');
        scene.react && scene.react(w, 'celebrate');
        scene.say('ref', 'Leg ' + e.leg + ' to ' + (w === me && !party ? 'you' : nameOf(w)) + '.', 'line', 1.8);
        break;
      }
      case 'leg': {
        scene.reset();
        const decider = e.legs.filter(x => x > 0).length >= 2 && Math.max.apply(null, e.legs) === 1;
        log((decider ? 'Leg ' + e.leg + '. The decider.' : 'Leg ' + e.leg + '.') + ' Everyone back on, cards wiped. ' + nameOf(e.seat) + ' kicks off.', 'sys');
        if (decider) scene.crowdReact && scene.crowdReact('close', e.seat);
        break;
      }
      case 'stage': scene.reset(); log('Table ' + e.stage + '. They\u2019re quicker now.', 'sys'); break;
      case 'over': host.save(); setTimeout(() => showEnd(e.result), 2200); break;
    }
  }

  /* Private messages for the other people on this phone: their choices, VAR and Dummies. */
  function onLocal(seat, m) {
    if (m.state) locals[seat].st = m.state;
    if (m.kind !== 'ev' || m.ev.seat !== seat) return;
    const e = m.ev;
    if (e.type === 'ambiguous') showAmbiguous(e.text, e.options);
    else if (e.type === 'nutmeg') { audio.rare(); showNutmeg(e.options); }
    else if (e.type === 'reject') offerVar(seat, e);
    else if (e.type === 'dummyEarned') { log(nameOf(seat) + ' has earned a Dummy.', 'sys'); audio.ratchet(); }
    else if (e.type === 'hint') gotHint(e.hint);
    else if (e.type === 'pick') showPick(e.options);
    else if (e.type === 'var' && e.record) saveVar(e.record);
    setInputState();
  }

  /* ---------------- second chance: swipe games ---------------- */
  // The shot is worked out by the rules (AT.minigames); this shows it, takes the swipe, and reacts.
  let chance = null, sv = null, svLast = 0;
  const CH_NAME = { darts: 'Darts', penalty: 'Penalty', snooker: 'Snooker' };
  function swipeView() { if (!sv) sv = new AT.SwipeView($('chanceCv'), pts => onSwipe(pts)); return sv; }
  function openBox() {
    const box = $('chanceBox'); const was = !box.hidden;
    box.hidden = false; if (!was) { box.className = ''; void box.offsetWidth; box.classList.add('pop'); }
    input.blur(); swipeView().resize();
    if (!was) { svLast = performance.now(); requestAnimationFrame(svLoop); }
  }
  function closeBox() { $('chanceBox').hidden = true; }
  function svLoop(now) {
    if ($('chanceBox').hidden) return;
    const dt = Math.min(0.05, (now - svLast) / 1000); svLast = now;
    if (sv) {
      sv.tick(dt);
      // trying it out: the fuse burns down and it's a miss
      if (chance && chance.tryIt && sv.mode === 'aim' && sv.t > sv.limit) tryShot(null);
    }
    requestAnimationFrame(svLoop);
  }
  function startChance(e, t) {
    const mine = isLocal(e.seat) && st.seats[e.seat].kind === 'human' && st.seats[e.seat].status !== 'away';
    chance = { seat: e.seat, kind: e.kind, mine };
    $('tryBar').hidden = true;
    openBox();
    $('chanceHead').textContent = (mine && !party ? 'Your' : nameOf(e.seat) + '\u2019s') + ' second chance';
    $('chanceMsg').textContent = mine ? (party ? nameOf(e.seat) + ', it\u2019s yours.' : '') : 'Everyone\u2019s watching ' + nameOf(e.seat) + '.';
    swipeView().start(e.par, { mine, limit: e.limit, t: t || 0 });
    if (!mine) scene.say('ref', 'One shot.', 'line', 1.2);
  }
  function onSwipe(pts) {
    if (chance && chance.tryIt) return tryShot(pts);
    if (chance && chance.mine && !chance.done) act('chanceSwipe', pts);
  }
  function endChance(e) {
    if (!chance || chance.seat !== e.seat) startChance({ seat: e.seat, kind: e.kind, par: e.par, limit: 6 }, 99);
    chance.done = e;
    const who = e.seat === me && !party ? 'You' : nameOf(e.seat);
    $('chanceMsg').textContent = '';
    if (e.kind === 'snooker' && e.swipe) audio.clack();
    else if (e.swipe) audio.knock(0.8);
    swipeView().play(e.swipe, {
      onImpact: res => {
        const why = e.outcome === 'timeout' ? e.why : res.why;
        $('chanceMsg').textContent = why + ' ' + (e.hit ? who + ' stay' + (who === 'You' ? '' : 's') + ' on, on a yellow.' : 'Off ' + (who === 'You' ? 'you go' : 'they go') + '.');
        if (e.kind === 'darts' && res.land) audio.thud();
        if (res.outcome === 'post' || res.outcome === 'bar' || res.outcome === 'postin') audio.clank();
        if (res.outcome === 'rattle' || res.outcome === 'rattlein') audio.knock(1.4);
        if (e.hit) {
          audio.cheer(); scene.react(e.seat, 'celebrate'); scene.crowdReact('rare', e.seat);
          // the rest of the table: someone can't believe it
          const others = st.seats.map((x, j) => j).filter(j => j !== e.seat && !st.seats[j].out && voice(j));
          if (others.length) { const g = others[Math.floor(Math.random() * others.length)]; const gl = quip(g, 'red'); if (gl) setTimeout(() => scene.say(g, gl, 'line', 1.3), 500); }
        } else {
          audio.groan(); scene.crowdReact('red', e.seat); setTimeout(() => audio.jeer(), 300);
          const others = st.seats.map((x, j) => j).filter(j => j !== e.seat && !st.seats[j].out && voice(j));
          if (others.length) { const g = others[Math.floor(Math.random() * others.length)]; const gl = quip(g, 'gloat'); if (gl) setTimeout(() => scene.say(g, gl, 'line', 1.3), 600); }
        }
        if (res.close) audio.gasp();
        log(who + (e.hit ? ' took the second chance. ' + why : ' missed the second chance. ' + why), e.hit ? 'rare' : 'no');
      },
      onDone: () => { finishChance(); }
    });
  }
  function finishChance() {
    const e = chance && chance.done; if (!e || chance.closed) return;
    chance.closed = true; closeBox();
    if (e.hit) { scene.figs[e.seat].cards = 1; }
    else if (e.exit) scene.startExit(e.seat, e.exit);
    renderCards(); chance = null;
  }

  /* "Try the second chance" from the home screen: all three games, as many goes as you like */
  let tryRun = null;
  function tryChance(kind) {
    audio.init();
    tryRun = tryRun || { kind: 'penalty', hits: { penalty: 0, darts: 0, snooker: 0 }, goes: { penalty: 0, darts: 0, snooker: 0 } };
    if (typeof kind === 'string') tryRun.kind = kind;
    const k = tryRun.kind;
    chance = { seat: -1, kind: k, mine: true, tryIt: true };
    document.body.classList.add('trying');
    $('tryBar').hidden = false;
    document.querySelectorAll('#tryBar [data-game]').forEach(b => b.classList.toggle('on', b.dataset.game === k));
    openBox();
    $('chanceHead').textContent = 'Second chance';
    tryScore();
    const par = AT.minigames.setup(k, AT.schedule.rng((Math.random() * 4294967296) >>> 0));
    swipeView().start(par, { mine: true, limit: AT.minigames.LIMITS[par.kind] || AT.minigames.LIMIT, t: -0.3 });
  }
  function tryScore(extra) {
    const k = tryRun.kind, g = tryRun.goes[k];
    $('chanceMsg').textContent = (extra ? extra + ' ' : '') + (g ? tryRun.hits[k] + ' in from ' + g + '.' : '');
  }
  function tryShot(pts) {
    if (!chance || !chance.tryIt || chance.shot) return;
    chance.shot = true;
    const k = tryRun.kind;
    if (pts) audio[k === 'snooker' ? 'clack' : 'knock'](0.8);
    swipeView().play(pts, {
      onImpact: res => {
        tryRun.goes[k]++; if (res.hit) tryRun.hits[k]++;
        tryScore(pts ? res.why : 'Too slow.');
        if (k === 'darts' && res.land) audio.thud();
        if (res.outcome === 'post' || res.outcome === 'bar' || res.outcome === 'postin') audio.clank();
        res.hit ? audio.cheer() : audio.groan();
      },
      onDone: () => setTimeout(() => { if (chance && chance.tryIt) tryChance(); }, 250)
    });
  }
  function tryClose() {
    chance = null;
    closeBox(); $('tryBar').hidden = true;
    document.body.classList.remove('trying');
  }
  $('tryBtn').addEventListener('click', () => tryChance());
  document.querySelectorAll('#tryBar [data-game]').forEach(b => b.addEventListener('click', () => tryChance(b.dataset.game)));
  $('chanceDone').addEventListener('click', tryClose);
  document.addEventListener('keydown', ev => { if (chance && chance.tryIt && ev.key === 'Escape') tryClose(); });
  root.__swipe = () => sv;

  function showAmbiguous(text, options) {
    choices.innerHTML = options.length === 1 ? '<p>Did you mean&hellip;</p>' : '<p>Which ' + esc(text.trim() || 'one') + '?</p>';
    options.forEach((name, k) => choices.appendChild(mkBtn(options.length === 1 ? name + '? Yes' : name, () => { clearChoices(); act('chooseAmbiguous', k); })));
    choices.appendChild(mkBtn('Neither', () => { clearChoices(); act('chooseAmbiguous', null); }));
    choices.hidden = false;
  }
  function showNutmeg(options) {
    choices.innerHTML = '<p>Nutmeg. Who gets it?</p>';
    options.forEach(j => { const b = mkBtn(st.seats[j].name, () => pickNutmeg(j)); b.classList.add('nut'); choices.appendChild(b); });
    choices.hidden = false;
    scene.highlight = options;
    setHolderLine((party ? nameOf(actor()) + ': nutmeg' : 'Nutmeg') + '. Pick a victim', true);
  }
  /* power-up */
  function showPowers() {
    const mo = mineOf(actor());
    choices.innerHTML = '<p>Power-up</p>'; choices.dataset.kind = 'power';
    choices.appendChild(mkBtn('Hint', () => { clearChoices(); act('usePower', 'hint'); }));
    if (mo.canPick) choices.appendChild(mkBtn('Pick the next category', () => { clearChoices(); act('usePower', 'pick'); }));
    choices.appendChild(mkBtn('Not now', clearChoices));
    choices.hidden = false;
  }
  function gotHint(h) {
    audio.rare();
    log('Hint: ' + h, 'rare');
    setInputState();
  }
  function showPick(options) {
    choices.innerHTML = '<p>Pick the next category. The clock\u2019s stopped.</p>';
    options.forEach((c, k) => {
      const b = mkBtn('', () => { clearChoices(); act('choosePick', k); });
      b.classList.add('pickCat');
      b.innerHTML = '<small>' + esc(SPORTS[c.sport].name) + '</small>' + esc(c.title);
      choices.appendChild(b);
    });
    choices.hidden = false;
    setHolderLine((party ? nameOf(actor()) + ': p' : 'P') + 'ick the next category', true);
  }
  /* VAR vote: each person on this phone votes in turn; people on other phones vote on theirs. */
  function showVote(text, queue) {
    clearChoices();
    if (!queue.length) { choices.innerHTML = '<p>VAR: waiting for the votes…</p>'; choices.hidden = false; return; }
    const j = queue[0], rest = queue.slice(1);
    choices.innerHTML = '<p>VAR: does “' + esc(text) + '” count? ' + esc(st.seats[j].name) + ' votes</p>';
    const vote = yes => { const l = locals[j] && locals[j].link; if (l) { l.act('varVote', yes); host.save(); } if (st && st.phase === 'var') showVote(text, rest); };
    choices.appendChild(mkBtn('Yes', () => vote(true)));
    choices.appendChild(mkBtn('No', () => vote(false)));
    choices.dataset.kind = 'var'; choices.hidden = false;
  }
  /* After a wrong answer: call VAR, or take the card. Hidden again when the ball moves on. */
  function offerVar(seat, e) {
    varBtn.hidden = !e.canVar;
    if (!e.canVar) return;
    clearChoices();
    choices.innerHTML = '<p>' + (party ? esc(nameOf(seat)) + ': ' : '') + '\u201c' + esc(e.text) + '\u201d not having it. Call VAR? The rest of the table votes.</p>';
    const call = mkBtn('Call VAR', () => { clearChoices(); if (act('useVar').ok) { varBtn.hidden = true; input.value = ''; } });
    call.classList.add('varCall');
    choices.appendChild(call);
    choices.appendChild(mkBtn('Fair enough', () => { clearChoices(); varBtn.hidden = true; act('declineVar'); }));
    choices.dataset.kind = 'appeal'; choices.hidden = false;
  }
  function pickNutmeg(j) { clearChoices(); scene.highlight = null; act('chooseNutmeg', j); }
  function clearChoices() { choices.hidden = true; choices.innerHTML = ''; delete choices.dataset.kind; }
  function mkBtn(text, fn) {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = text;
    b.addEventListener('pointerdown', ev => ev.preventDefault()); // keep the keyboard open
    b.addEventListener('click', fn); return b;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch])); }

  /* ---------------- input ---------------- */
  [goBtn, varBtn, dmyBtn, powBtn].forEach(b => b.addEventListener('pointerdown', ev => ev.preventDefault()));
  $('form').addEventListener('submit', ev => {
    ev.preventDefault();
    if (!st || st.phase === 'ambiguous' || st.phase === 'pick') return;
    if (st.phase === 'chance') return;
    const v = input.value;
    if (!v.trim()) return;
    const r = act('submit', v);
    if (r.why === 'notyours') { input.classList.remove('shake'); void input.offsetWidth; input.classList.add('shake'); }
    else if (!r.ok && r.why !== 'ambiguous') input.select();
  });
  powBtn.addEventListener('click', () => {
    if (!st || st.phase !== 'live' || !isLocal(st.holder)) { log('Use it on your ball.', 'sys'); return; }
    showPowers();
  });
  dmyBtn.addEventListener('click', () => { if (act('useDummy').ok) { input.value = ''; setInputState(); } });
  varBtn.addEventListener('click', () => { if (act('useVar').ok) { varBtn.hidden = true; input.value = ''; } });
  $('cv').addEventListener('click', ev => {
    if (!st || st.phase !== 'nutmeg' || !scene.highlight) return;
    const r = $('cv').getBoundingClientRect();
    const i = scene.hitTest(ev.clientX - r.left, ev.clientY - r.top);
    if (i >= 0 && scene.highlight.includes(i)) pickNutmeg(i);
  });

  /* ---------------- sound toggle ---------------- */
  const muteBtn = $('muteBtn');
  function applyMute(m) { audio.setMuted(m); muteBtn.classList.toggle('off', m); muteBtn.setAttribute('aria-label', m ? 'Unmute sound' : 'Mute sound'); }
  applyMute(!!store.get('muted', false));
  muteBtn.addEventListener('pointerdown', ev => ev.preventDefault());
  muteBtn.addEventListener('click', () => { const m = !audio.muted; store.set('muted', m); applyMute(m); audio.init(); });

  /* ---------------- check list (VAR) ---------------- */
  function saveVar(rec) { const list = store.get('checklist', []); list.push(Object.assign({}, rec, { date: rec.date || S.dateKey(new Date()) })); store.set('checklist', list); }
  // Download the list as JSON, and also copy it (downloads are blocked inside some hosted frames).
  function exportVar(ev) {
    const list = store.get('checklist', []);
    const text = JSON.stringify({ exported: new Date().toISOString(), note: 'Answers accepted by VAR in Added Time. Check, then add to the data files if right.', items: list }, null, 2);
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
  function show(id) { ['titleScreen', 'howScreen', 'endScreen', 'setupScreen', 'onlineScreen', 'lobbyScreen'].forEach(s => $(s).hidden = s !== id); }

  function statsLine() {
    const sts = store.get('stats', { streak: 0, lastDay: null, best: 0, played: 0 });
    const done = store.get('daily-' + DAY, null);
    const dn = store.get('dailyNet', null), midway = !done && dn && dn.day === DAY;
    const bits = [];
    if (sts.played) bits.push('Played ' + sts.played);
    if (sts.streak) bits.push('Streak ' + sts.streak + (sts.streak === 1 ? ' day' : ' days'));
    if (sts.best) bits.push('Best ' + sts.best + ' pts');
    const cl = store.get('checklist', []).length;
    $('lidExport').hidden = !cl;
    if (cl) $('lidExport').textContent = 'Export VAR check list (' + cl + ')';
    if (done) bits.push('Today: done, ' + done.score + ' pts');
    if (midway) bits.push('Today: half-time. Carry on where you left off.');
    if (!store.persistent) bits.push('(Storage is blocked, so nothing will be kept)');
    $('stats').textContent = bits.join(' \u00b7 ');
    $('playBtn').innerHTML = (done ? 'Today\u2019s result' : midway ? 'Back to today\u2019s game' : 'Today\u2019s game')
      + '<small>' + (done ? 'See how you did' : midway ? 'Carry on where you left off' : 'Same table for everyone') + '</small>';
  }

  function seedFrom(s) { return S.hashStr(s) || 1; }

  /* The daily: you and the same five, the same categories for everyone. It runs on the server, so the answers
     never reach the phone; leave it and it waits for you (clock stopped) until tomorrow. */
  async function startDaily() {
    const done = store.get('daily-' + DAY, null);
    if (done) { showEnd(done, true); return; }
    $('stats').textContent = 'Setting up the table...';
    const saved = store.get('dailyNet', null);
    if (saved && saved.day === DAY && saved.code) { if (await netJoin(saved.code, { t: 'rejoin', token: saved.token }, 'daily')) return; }
    const r = await api('/api/daily', {});
    if (!r.code || !(await netJoin(r.code, { t: 'daily', day: DAY, look: loadPick().looks[0] || null }, 'daily'))) {
      statsLine(); $('stats').textContent = 'Can\u2019t reach the game server. Today\u2019s game needs a signal.';
    }
  }

  /* What this phone has played, so practice and party serve fresh topics first and the oldest after.
     Every round counts, whichever game it was in. */
  function rememberTopic(cat, n) {
    if (!cat || !cat.id) return;
    const order = store.get('played', []).filter(id => id !== cat.id);
    order.push(cat.id);
    store.set('played', order.slice(-600));
    if (n === 1 && mode !== 'daily') store.set('lastOpen', { id: cat.id, sport: cat.sport });
  }
  function topicMemory() { return { order: store.get('played', []), open: store.get('lastOpen', null) }; }

  /* Practice: your choice of sports and table size, you plus computer players. */
  async function startPractice() {
    if (!(await loadAnswers())) { $('needLine').textContent = 'Couldn\u2019t load the questions. Check the signal and try again.'; $('needLine').classList.add('short'); return; }
    const pick = loadPick();
    const n = pick.seats, k = Math.min(n, pick.people);
    const people = new Set(pick.names.slice(0, k).map(x => String(x || '').trim().toLowerCase()));
    const pool = CH.CHARACTERS.filter(c => k < 2 || !people.has(c.name.toLowerCase()));   // no computer player shares a person's name
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    // people spread round the table, computer players in the gaps
    const humanAt = new Set(); for (let j = 0; j < k; j++) humanAt.add(Math.round(j * n / k));
    let h = 0, b = 0;
    const seats = [];
    for (let i = 0; i < n; i++) seats.push(humanAt.has(i) ? { kind: 'human', name: k > 1 ? (pick.names[h] || 'Player ' + (h + 1)) : 'You', look: pick.looks[h++] || null } : { kind: 'bot', chId: pool[b++].id });
    openTable({ seats, mode: k > 1 ? 'party' : 'practice', day: DAY, seed: Math.floor(Math.random() * 4294967295) + 1, sports: pick.sports, date: S.dateKey(today), boost: !!pick.boost, memory: topicMemory() });
  }

  function openTable(cfg, saved) {
    audio.init(); audio.startCrowd();
    show(null);
    home = null;
    logEl.innerHTML = ''; clearChoices(); input.value = ''; varBtn.hidden = true; dmyBtn.hidden = true; powBtn.hidden = true; $('hintLine').hidden = true;
    if (link) link.close();
    const room = host.open(cfg, saved);
    mode = room.cfg.mode; me = 0; tension = 0; shownT = 0;
    locals = {}; party = false;
    if (mode === 'party') {
      party = true;
      room.cfg.seats.forEach((s, i) => { if (s.kind === 'human' && i !== me) locals[i] = { st: null }; });
      for (const i in locals) locals[i].link = R.localLink(room, +i, m => onLocal(+i, m));
    }
    locals[me] = { st: null };
    link = R.localLink(room, me, m => { if (m.state) locals[me].st = m.state; onMessage(m); });   // store first, so buttons read the new state     // sends a sync first, which sets up the table
    locals[me].link = link;
    host.begin();
    if (saved) log('Carrying on where you left off.', 'sys');
    setInputState();
    if (!matchMedia('(pointer: coarse)').matches) input.focus();
    running = true;
  }

  // a red card saved by the second chance shows as a target
  function cardsLine(r) { return r.cards.map(c => c === 'red' ? '\uD83D\uDFE5' : c === 'saved' ? '\uD83C\uDFAF' : '\uD83D\uDFE8').join(''); }
  function partyShare(r) {
    const lines = r.standings.map(x => x.place + '. ' + x.name + (x.kind === 'bot' ? ' (computer)' : '') + ': ' + (r.bestOf3 ? x.legs + (x.legs === 1 ? ' leg, ' : ' legs, ') : '') + x.score + ' pts');
    return 'Added Time party \u00b7 ' + r.seats + ' players' + (r.bestOf3 ? ', best of three' : '') + '\n' + lines.join('\n') + '\nBeat that.';
  }
  function shareText(r) {
    if (r.mode === 'party') return partyShare(r);
    const head = r.mode === 'daily' ? 'Added Time #' + r.day : 'Added Time (practice)';
    const end = r.out ? 'Sent off after ' + r.passes + (r.passes === 1 ? ' pass' : ' passes') : 'Still standing after ' + r.passes + (r.passes === 1 ? ' pass' : ' passes');
    const mid = (r.tablesWon ? 'Cleared ' + r.tablesWon + (r.tablesWon === 1 ? ' table. ' : ' tables. ') : '') + end;
    return head + '\n' + mid + '\n' + 'Score: ' + r.score + (r.score === 1 ? ' pt' : ' pts') + '\n' + cardsLine(r) + (r.bestSport ? ' Best sport: ' + r.bestSport : '') + '\n' + 'Beat that.';
  }
  const ordinal = n => n + (n % 10 === 1 && n % 100 !== 11 ? 'st' : n % 10 === 2 && n % 100 !== 12 ? 'nd' : n % 10 === 3 && n % 100 !== 13 ? 'rd' : 'th');

  let endedOnline = false;
  function showEnd(r, revisit) {
    running = false;
    endedOnline = net.kind === 'online' && !!(net.playing || net.ended);
    if (net.kind === 'daily') { net.leaving = true; store.del('dailyNet'); if (net.ws) net.ws.close(); net.playing = false; net.kind = null; }
    if (endedOnline) { net.playing = false; net.ended = true; }
    $('rematchBtn').hidden = !endedOnline; $('rematchBtn').disabled = false; $('rematchBtn').textContent = 'Rematch';
    $('rematchLine').textContent = '';
    app.classList.remove('panic'); dock.classList.remove('sweat');
    $('againBtn').textContent = endedOnline ? 'Find another game' : r.mode === 'daily' ? 'Play online' : 'Play again';
    host.close(); for (const i in locals) if (locals[i].link) locals[i].link.close(); locals = {}; link = null;
    if (!revisit && r.mode === 'daily') {
      if (!store.get('daily-' + r.day, null)) {
        store.set('daily-' + r.day, r);
        const sts = store.get('stats', { streak: 0, lastDay: null, best: 0, played: 0 });
        sts.played++; sts.streak = sts.lastDay === r.day - 1 ? sts.streak + 1 : sts.lastDay === r.day ? sts.streak : 1; sts.lastDay = r.day;
        sts.best = Math.max(sts.best || 0, r.score); store.set('stats', sts);
      }
      store.del('run-' + r.day);
    } else if (!revisit) { const pb = store.get('practiceBest', 0); if (r.score > pb) store.set('practiceBest', r.score); }
    $('endKicker').textContent = r.mode === 'daily' ? 'Added Time #' + r.day + (revisit ? ' \u00b7 already played' : '') : (endedOnline ? 'Online' : r.mode === 'party' ? 'Party' : 'Practice') + ' \u00b7 ' + r.seats + ' players';
    const champ = r.standings && r.standings[0];
    const legScore = r.bestOf3 && r.standings.length > 1 ? ' ' + r.standings[0].legs + '\u2013' + r.standings[1].legs : '';
    $('endTitle').textContent = r.mode === 'party' ? (champ ? champ.name + (champ.kind === 'bot' ? ' wins it' : ' wins') + legScore : 'Full time') : r.tablesWon ? 'Cleared ' + r.tablesWon + (r.tablesWon > 1 ? ' tables' : ' table') : r.solo ? 'Sent off' : r.bestOf3 ? (r.place === 1 ? 'You win' : ordinal(r.place) + ' of ' + r.seats) + legScore : r.place === 1 ? 'Last one standing' : ordinal(r.place) + ' of ' + r.seats;
    if (r.mode === 'party') $('endLine').textContent = r.bestOf3 ? 'Best of three legs, ' + r.legWinners.length + ' played. Everyone\u2019s points are below.' : 'Last one standing wins. Everyone\u2019s points are below.';
    else $('endLine').textContent = r.score + ' points from ' + r.passes + ' passes' + (r.rare ? ', ' + r.rare + ' rare' : '') + (r.bestStreak > 1 ? ', best deep-cut run ' + r.bestStreak : '') + '.' + (r.mode === 'daily' && revisit ? ' Same categories for everyone. New ones tomorrow.' : '');
    const fb = endedOnline && net.finalBets;
    if (fb && fb.board.length && st && st.seats && fb.board[0].pot > 100) { const top = fb.board[0]; $('endLine').textContent += ' Best punter: ' + (top.seat === me ? 'you' : st.seats[top.seat].name) + ', \u00a3' + top.pot + ' from \u00a3100.'; }
    $('shareText').textContent = shareText(r);
    const cl = store.get('checklist', []);
    $('varBlock').hidden = !cl.length; $('varCount').textContent = cl.length;
    const sts = store.get('stats', null);
    $('endStats').textContent = sts && r.mode === 'daily' ? 'Streak ' + sts.streak + ' \u00b7 best ' + sts.best + ' pts' : '';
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
  $('playBtn').addEventListener('click', startDaily);
  $('practiceBtn').addEventListener('click', () => openSetup(false));
  // Practice and the second-chance try-out are for testing: add ?dev to the link to see them
  if (new URLSearchParams(location.search).has('dev')) { $('practiceBtn').hidden = false; $('tryBtn').hidden = false; }
  $('onlinePass').addEventListener('click', () => openSetup(true));
  $('againBtn').addEventListener('click', () => {
    const daily = $('againBtn').textContent === 'Play online';
    if (endedOnline) { leaveOnline(); openOnlineScreen(); } else if (daily) openOnlineScreen(); else startPractice();
  });
  $('rematchBtn').addEventListener('click', () => { if (netSend({ t: 'rematch' })) { $('rematchBtn').disabled = true; $('rematchBtn').textContent = 'Waiting for the others...'; } });
  $('homeBtn').addEventListener('click', () => { if (net.ended) leaveOnline(); goHome(); });
  $('setupBack').addEventListener('click', () => (setupFromOnline ? openOnlineScreen() : goHome()));
  $('howBtn').addEventListener('click', () => show('howScreen'));
  document.querySelectorAll('.closeBtn').forEach(b => b.addEventListener('click', () => { show('titleScreen'); }));
  function goHome() { show('titleScreen'); statsLine(); startHome(); }

  /* ---------------- online: real people at one table on the server (and today's game) ---------------- */
  // The server runs the table; this phone only sends its own actions and shows what the server sends its seat.
  const net = { ws: null, kind: null, seat: null, code: null, lobby: null, id: 0, size: '3-5', hostMax: 6, open: true, want: null, retry: 0,
    playing: false, leaving: false, ended: false, bets: null, finalBets: null, quickTries: 0, paused: false };
  const REACTIONS = ['Get in!', 'Ooh!', 'Bottled it', 'Never in doubt', 'Ref!', 'Unlucky', 'Hurry up!', 'Ha!'];
  const ERRS = { nocode: 'No room with that code. Check the letters.', started: 'That game has already kicked off.', tablefull: 'That room is full.',
    full: 'The server is full right now. Try again in a minute.', needtwo: 'You need at least two at the table.', nothost: 'Only the host can kick off.', seated: 'You are already at a table.',
    name: 'Pick another name. That one isn\u2019t allowed.', kicked: 'The host took you off that table.', busy: 'Too many new tables from here. Give it a minute.', down: 'Can\u2019t reach the game server.',
    nosports: 'Not enough topics in those sports. Pick more.' };
  const onlineOk = /^https?:$/.test(location.protocol);
  const storeKey = kind => kind === 'daily' ? 'dailyNet' : 'online';
  function onMsgLine(t, bad) { $('onMsg').textContent = t || ''; $('onMsg').classList.toggle('short', !!bad); }
  function netSend(m) { if (net.ws && net.ws.readyState === 1) { net.ws.send(JSON.stringify(m)); return true; } return false; }
  async function api(path, body) {
    if (!onlineOk) return { error: 'down' };
    try {
      const r = await fetch(path, body === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      const j = await r.json().catch(() => ({}));
      return r.ok ? j : { error: j.error || 'down' };
    } catch (e) { return { error: 'down' }; }
  }
  /* One connection, to one table. */
  function netConnect(code) {
    return new Promise(res => {
      if (net.ws && net.ws.readyState === 1 && net.code === code) return res(true);
      if (!onlineOk) return res(false);
      if (net.ws) { const old = net.ws; net.ws = null; try { old.close(); } catch (e) { /* gone */ } }
      net.code = code;
      let done = false; const fin = v => { if (!done) { done = true; res(v); } };
      let ws; try { ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws/' + code); } catch (e) { return fin(false); }
      net.ws = ws;
      ws.onopen = () => { net.retry = 0; fin(true); };
      ws.onerror = () => fin(false);
      ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (err) { return; } if (net.ws === ws) netMessage(m); };
      ws.onclose = () => {
        fin(false);
        if (net.ws !== ws) return;
        net.ws = null;
        if (net.paused) return;
        const saved = store.get(storeKey(net.kind), null);
        if (!net.leaving && saved && saved.code === code && (net.playing || net.lobby || net.ended)) {     // lost signal: get the seat back
          if (net.playing) log('Lost the signal. Getting your seat back...', 'sys');
          const wait = Math.min(8000, 500 * Math.pow(2, net.retry++));
          setTimeout(() => { if (!net.ws && !net.leaving) netConnect(code).then(ok => { if (ok) { net.want = 'rejoin'; netSend({ t: 'rejoin', token: saved.token }); } }); }, wait);
        }
      };
      setTimeout(() => fin(false), 6000);
    });
  }
  async function netJoin(code, first, kind) {
    net.leaving = false; net.paused = false; net.kind = kind;
    if (!(await netConnect(code))) return false;
    net.want = first.t; netSend(first);
    return true;
  }
  const netLink = { act(action, ...args) { return { ok: netSend({ t: 'act', id: ++net.id, action, args }) }; }, close() {} };

  function netMessage(m) {
    switch (m.t) {
      case 'error': {
        const want = net.want; net.want = null;
        if (m.why === 'nocode' && want === 'rejoin') { store.del(storeKey(net.kind)); if (net.kind === 'daily') { net.kind = null; startDaily(); } else if (net.ended) $('rematchBtn').hidden = true; return; }
        if (m.why === 'tablefull' && want === 'join' && net.quickTries > 0 && net.quickTries < 4) { net.quickTries++; quickPlay(); return; }
        const t = ERRS[m.why] || 'That didn\u2019t work.';
        if (net.kind === 'daily') { $('stats').textContent = t; return; }
        onMsgLine(t, true); $('lobbyLine').textContent = t; return;
      }
      case 'joined':
        net.seat = m.seat; net.code = m.code; net.want = null; net.quickTries = 0;
        store.set(storeKey(net.kind), { code: m.code, token: m.token, day: m.daily || null });
        if (net.lobby && net.lobby.code === m.code) renderLobby();
        return;
      case 'lobby':
        net.lobby = m; net.ended = false; net.playing = false;
        renderLobby();
        if (!running && $('lobbyScreen').hidden) show('lobbyScreen');
        return;
      case 'msg':
        if (!net.playing && !net.ended) openOnline();
        if (m.m.state && locals[me]) locals[me].st = m.m.state;
        onMessage(m.m);
        return;
      case 'bets': net.bets = m; if (m.final) net.finalBets = m; if (m.why) log(m.why, 'sys'); renderBets(); return;
      case 'betPlaced': if (st && m.seat !== me) log(nameOf(m.seat) + ' puts \u00a3' + m.stake + ' on ' + (m.on === me ? 'you' : nameOf(m.on)) + ' getting booked.', 'sys'); return;
      case 'betResult':
        if (!st) return;
        log((m.seat === me ? 'Your' : possessive(m.seat)) + ' bet on ' + (m.on === me ? 'you' : nameOf(m.on)) + (m.win ? ' comes in: \u00a3' + m.back + '.' : ' goes down.'), m.win ? 'rare' : 'sys');
        if (m.seat === me) (m.win ? audio.cheer : audio.groan)();
        return;
      case 'react': showReact(m.seat, m.k); return;
      case 'rematch': $('rematchLine').textContent = m.names.length ? m.names.join(', ') + (m.names.length === 1 ? ' wants' : ' want') + ' another.' : ''; return;
      case 'kicked': store.del('online'); net.lobby = null; net.leaving = true; openOnlineScreen(); onMsgLine(ERRS.kicked, true); return;
      case 'closed':
        store.del(storeKey(net.kind)); net.leaving = true;
        if (m.why === 'rematch') { $('rematchBtn').hidden = true; $('rematchLine').textContent = 'They started the rematch without you.'; return; }
        if (!$('endScreen').hidden) { $('rematchBtn').hidden = true; return; }
        if (!$('lobbyScreen').hidden) { net.lobby = null; openOnlineScreen(); onMsgLine('That room has closed.', true); }
        return;
    }
  }

  function openOnline() {
    audio.init(); audio.startCrowd();
    show(null); home = null;
    logEl.innerHTML = ''; clearChoices(); input.value = ''; varBtn.hidden = true; dmyBtn.hidden = true; powBtn.hidden = true; $('hintLine').hidden = true;
    if (link && link !== netLink) link.close();
    host.close();
    const daily = net.kind === 'daily';
    mode = daily ? 'daily' : 'party'; me = net.seat; tension = 0; shownT = 0; party = false;
    locals = {}; locals[me] = { st: null, link: netLink }; link = netLink;
    net.playing = true; net.ended = false; net.bets = null; net.finalBets = null; running = true;
    $('reacts').hidden = daily; $('betBox').hidden = true; $('form').hidden = false;
    setInputState();
    if (!daily && !matchMedia('(pointer: coarse)').matches) input.focus();
  }

  /* Out of the game: a pot of pretend money, and a bet on who gets booked next. */
  let betStake = 10;
  function renderBets() {
    const b = net.bets, box = $('betBox');
    const show = !!(net.playing && b && b.mine && st && st.seats[me] && st.seats[me].out && st.phase !== 'over');
    box.hidden = !show; $('form').hidden = show;
    if (!show) return;
    const mine = b.mine;
    if (mine.open) { box.innerHTML = '<p>\u00a3' + mine.open.stake + ' on <b>' + esc(nameOf(mine.open.on)) + '</b> at ' + (mine.open.pays - 1) + '/1. Settles at the next booking. Pot \u00a3' + mine.pot + '.</p>'; return; }
    if (mine.pot <= 0) { box.innerHTML = '<p>Skint. You\u2019ll have to watch.</p>'; return; }
    const stakes = b.stakes.filter(x => x < mine.pot).concat([mine.pot]);
    if (!stakes.includes(betStake)) betStake = stakes[0];
    const alive = st.seats.map((x, i) => i).filter(i => !st.seats[i].out && i !== st.holder);
    box.innerHTML = '<p>You\u2019re out. Pot \u00a3' + mine.pot + '. Who gets booked next?</p>'
      + '<div class="row">' + stakes.map(x => '<button type="button" class="chip" data-stake="' + x + '" aria-pressed="' + (x === betStake) + '">' + (x === mine.pot && !b.stakes.includes(x) ? 'All \u00a3' + x : '\u00a3' + x) + '</button>').join('') + '</div>'
      + '<div class="row">' + alive.map(i => '<button type="button" data-on="' + i + '">' + esc(nameOf(i)) + '</button>').join('') + '</div>';
  }
  $('betBox').addEventListener('click', e => {
    const s1 = e.target.closest('[data-stake]'), on = e.target.closest('[data-on]');
    if (s1) { betStake = +s1.dataset.stake; renderBets(); }
    if (on) netSend({ t: 'bet', on: +on.dataset.on, stake: betStake });
  });

  /* Preset reactions: a speech bubble over your figure, on every phone. */
  $('reacts').innerHTML = REACTIONS.map((r, k) => '<button type="button" data-k="' + k + '">' + esc(r) + '</button>').join('');
  let reactAt = -1e9;
  $('reacts').addEventListener('click', e => {
    const b = e.target.closest('[data-k]'); if (!b) return;
    const n = performance.now(); if (n - reactAt < 1500) return; reactAt = n;
    netSend({ t: 'react', k: +b.dataset.k });
  });
  function showReact(seat, k) {
    if (!st || !REACTIONS[k] || !scene.figs[seat]) return;
    scene.say(seat, REACTIONS[k], 'react', 1.6);
    if (seat !== me) log(nameOf(seat) + ': ' + REACTIONS[k], 'react');
  }

  async function openOnlineScreen() {
    show('onlineScreen');
    $('onName').value = store.get('onlineName', '') || $('onName').value;
    sizeChips(); openChips(); $('hostN').textContent = net.hostMax;
    renderRooms(null);
    if (!onlineOk) { onMsgLine('Online play needs the Added Time server: this copy of the game isn\u2019t running on it. You can still pass one phone round.', true); disableOnline(true); return; }
    disableOnline(false);
    if (!(await refreshRooms())) onMsgLine('Can\u2019t reach the game server. Online play needs a signal. You can still pass one phone round.', true);
    listTimer();
  }
  async function refreshRooms() { const r = await api('/api/rooms'); if (r.error) return false; renderRooms(r.rooms || []); return true; }
  let listIv = null;
  function listTimer() { clearInterval(listIv); listIv = setInterval(() => { if ($('onlineScreen').hidden) { clearInterval(listIv); return; } refreshRooms(); }, 5000); }
  function disableOnline(off) { ['quickBtn', 'hostBtn', 'codeBtn'].forEach(id => { $(id).disabled = off; }); }
  function myName() {
    const n = $('onName').value.replace(/[<>]/g, '').trim().slice(0, 16);
    if (!n) { onMsgLine('Put your name in first.', true); $('onName').focus(); return null; }
    store.set('onlineName', n); return n;
  }
  function sizeChips() { document.querySelectorAll('[data-size]').forEach(b => b.setAttribute('aria-pressed', b.dataset.size === net.size ? 'true' : 'false')); }
  function openChips() { document.querySelectorAll('[data-open]').forEach(b => b.setAttribute('aria-pressed', (b.dataset.open === '1') === net.open ? 'true' : 'false')); }
  function renderRooms(rooms) {
    const el = $('roomList');
    if (!rooms) { el.innerHTML = '<li class="empty">Looking for rooms...</li>'; return; }
    if (!rooms.length) { el.innerHTML = '<li class="empty">No open rooms right now. Host one, or use Quick play and others will find you.</li>'; return; }
    el.innerHTML = rooms.map(r => {
      const full = r.n >= r.max, busy = r.playing || full;
      return '<li class="' + (busy ? 'busy' : '') + '"><span class="rc">' + esc(r.code) + '</span><span class="rw"><b>' + esc(r.host || 'Someone') + '\u2019s room</b><small>' + r.n + ' of ' + r.max + ' \u00b7 ' + (r.playing ? 'playing' : 'waiting to start') + '</small></span>'
        + (busy ? '<span class="tag2">' + (r.playing ? 'Playing' : 'Full') + '</span>' : '<button type="button" data-join="' + esc(r.code) + '">Join</button>') + '</li>';
    }).join('');
  }
  function renderLobby() {
    const L = net.lobby; if (!L) return;
    const amHost = L.host === net.seat;
    $('lobbyCode').textContent = L.code;
    $('lobbyKicker').textContent = L.rematch ? 'Rematch' : L.quick ? 'Quick play' : amHost ? 'Your room' : 'Room';
    $('lobbyOpen').textContent = L.open ? 'Listed: anyone can join' : 'Code only';
    $('lobbyCount').textContent = L.players.length + ' of ' + L.max;
    $('lobbyPlayers').innerHTML = L.players.map((n, i) => '<li class="' + (i === net.seat ? 'me' : '') + (L.away && L.away[i] ? ' away' : '') + '">'
      + (i === L.host ? '<small>Host</small>' : i === net.seat ? '<small>You</small>' : '') + esc(n) + (L.away && L.away[i] ? ' <small>(reconnecting)</small>' : '')
      + (amHost && i !== net.seat && !L.quick ? '<button type="button" class="kick" data-kick="' + i + '" aria-label="Remove ' + esc(n) + '">Remove</button>' : '') + '</li>').join('')
      + ('<li class="seatFree">' + (L.bots ? 'Computer player' : 'Empty seat') + '</li>').repeat(Math.max(0, Math.min(L.max - L.players.length, L.bots ? 9 : 4)));
    const preset = !L.sports ? 'all' : L.sports.join() === 'football,nba,nfl' ? 'big' : 'niche';
    document.querySelectorAll('#lobbySports .chip').forEach(b => { b.setAttribute('aria-pressed', b.dataset.preset === preset ? 'true' : 'false'); b.disabled = !amHost || L.quick; });
    $('botRow').hidden = !L.canBots;
    $('botsChip').setAttribute('aria-pressed', L.bots ? 'true' : 'false'); $('botsChip').disabled = !amHost;
    $('startBtn').hidden = !amHost || L.quick;
    $('startBtn').disabled = L.players.length < 2 && !L.bots;
    $('lobbyLine').textContent = L.startsIn != null ? 'Kicking off in ' + L.startsIn + 's...'
      : L.players.length < 2 && !L.bots ? (L.quick ? 'Waiting for someone to join...' : 'Waiting for players. Send them the code.')
      : amHost ? 'Kick off when everyone\u2019s in.' : 'Waiting for ' + L.players[L.host] + ' to kick off.';
    clearInterval(lobbyIv);
    if (L.startsIn != null) { let left = L.startsIn; lobbyIv = setInterval(() => { left = Math.max(0, left - 1); if (net.lobby === L && !$('lobbyScreen').hidden) $('lobbyLine').textContent = 'Kicking off in ' + left + 's...'; else clearInterval(lobbyIv); }, 1000); }
  }
  let lobbyIv = null;
  const PRESETS = { all: null, big: ['football', 'nba', 'nfl'], niche: COUNTS.filter(c => c.niche).map(c => c.id) };
  document.querySelectorAll('[data-size]').forEach(b => b.addEventListener('click', () => { net.size = b.dataset.size; sizeChips(); }));
  document.querySelectorAll('[data-open]').forEach(b => b.addEventListener('click', () => { net.open = b.dataset.open === '1'; openChips(); }));
  $('hostMinus').addEventListener('click', () => { net.hostMax = Math.max(2, net.hostMax - 1); $('hostN').textContent = net.hostMax; });
  $('hostPlus').addEventListener('click', () => { net.hostMax = Math.min(10, net.hostMax + 1); $('hostN').textContent = net.hostMax; });
  async function joinCode(code) {
    const n = myName(); if (!n) return;
    onMsgLine('');
    if (!(await netJoin(code, { t: 'join', name: n }, 'online'))) onMsgLine(ERRS.down, true);
  }
  async function quickPlay() {
    const n = myName(); if (!n) return;
    if (!net.quickTries) net.quickTries = 1;
    const r = await api('/api/quick', { size: net.size });
    if (r.error) { net.quickTries = 0; onMsgLine(ERRS[r.error] || ERRS.down, true); return; }
    if (!(await netJoin(r.code, { t: 'join', name: n }, 'online'))) onMsgLine(ERRS.down, true);
  }
  $('quickBtn').addEventListener('click', () => { net.quickTries = 0; quickPlay(); });
  $('hostBtn').addEventListener('click', async () => {
    if (!myName()) return;
    const r = await api('/api/create', { max: net.hostMax, open: net.open });
    if (r.error) { onMsgLine(ERRS[r.error] || ERRS.down, true); return; }
    joinCode(r.code);
  });
  $('codeBtn').addEventListener('click', () => { const c = $('codeIn').value.trim().toUpperCase(); if (!/^[A-Z]{4}$/.test(c)) { onMsgLine('Codes are four letters.', true); return; } joinCode(c); });
  $('codeIn').addEventListener('keydown', e => { if (e.key === 'Enter') $('codeBtn').click(); });
  $('roomList').addEventListener('click', e => { const b = e.target.closest('[data-join]'); if (b) joinCode(b.dataset.join); });
  $('roomsRefresh').addEventListener('click', refreshRooms);
  $('lobbySports').addEventListener('click', e => { const b = e.target.closest('[data-preset]'); if (b && !b.disabled) netSend({ t: 'sports', sports: PRESETS[b.dataset.preset] }); });
  $('lobbyPlayers').addEventListener('click', e => { const b = e.target.closest('[data-kick]'); if (b) netSend({ t: 'kick', seat: +b.dataset.kick }); });
  $('botsChip').addEventListener('click', () => { if (net.lobby) netSend({ t: 'bots', on: !net.lobby.bots }); });
  $('startBtn').addEventListener('click', () => netSend({ t: 'start' }));
  function leaveOnline() {
    net.leaving = true; netSend({ t: 'leave' }); store.del('online');
    if (net.ws) { const w = net.ws; net.ws = null; setTimeout(() => { try { w.close(); } catch (e) { /* gone */ } }, 200); }
    net.lobby = null; net.playing = false; net.ended = false; net.seat = null; net.kind = null; net.bets = null; net.finalBets = null;
  }
  $('leaveBtn').addEventListener('click', () => { leaveOnline(); openOnlineScreen(); });
  $('copyInvite').addEventListener('click', async () => {
    const url = location.origin + location.pathname + '?join=' + (net.lobby ? net.lobby.code : '');
    let ok = false; try { await navigator.clipboard.writeText(url); ok = true; } catch (e) { /* no clipboard */ }
    $('copyInvite').textContent = ok ? 'Copied' : url;
  });
  $('onlineBtn').addEventListener('click', openOnlineScreen);
  $('onlineBack').addEventListener('click', goHome);
  // today's game stops its clock while the page is hidden (another app, the phone locked), as it always has
  document.addEventListener('visibilitychange', () => {
    if (net.kind !== 'daily' || !net.playing) return;
    if (document.hidden && net.ws) { net.paused = true; const w = net.ws; net.ws = null; w.close(); }
    else if (!document.hidden && net.paused) { const saved = store.get('dailyNet', null); net.paused = false; if (saved) netJoin(saved.code, { t: 'rejoin', token: saved.token }, 'daily'); }
  });
  // an invite link (?join=CODE) or a seat to get back to after a refresh
  async function onlineBoot() {
    if (!onlineOk) return;
    const join = (new URLSearchParams(location.search).get('join') || '').toUpperCase();
    const saved = store.get('online', null);
    if (saved && saved.code && await netJoin(saved.code, { t: 'rejoin', token: saved.token }, 'online')) return;
    if (/^[A-Z]{4}$/.test(join)) { await openOnlineScreen(); $('codeIn').value = join; if ($('onName').value) $('codeBtn').click(); else onMsgLine('Put your name in, then Join.'); }
  }

  /* ---------------- the sports picker (a toy box of painted blocks) ---------------- */
  const MIN_P = AT.engine.MIN_SEATS, MAX_P = AT.engine.MAX_SEATS;
  function loadPick() {
    const p = store.get('sportsPick', null) || {};
    const valid = new Set(COUNTS.map(c => c.id));
    const sports = Array.isArray(p.sports) ? p.sports.filter(id => valid.has(id)) : COUNTS.map(c => c.id);
    const seats = Math.min(MAX_P, Math.max(MIN_P, +p.seats || 6));
    const people = Math.min(seats, Math.max(1, +p.people || 1));
    const names = Array.isArray(p.names) ? p.names.slice(0, MAX_P).map(x => String(x).slice(0, 14)) : [];
    const looks = Array.isArray(p.looks) ? p.looks.slice(0, MAX_P).map(l => (l && typeof l === 'object' ? { hair: l.hair | 0, hat: l.hat | 0, kit: l.kit | 0, col: l.col | 0, skin: l.skin | 0 } : null)) : [];
    return { sports: sports.length ? sports : COUNTS.map(c => c.id), seats, people, names, looks, boost: !!p.boost };
  }
  let pick = null, setupFromOnline = false;
  function picked() { return COUNTS.filter(c => pick.sports.includes(c.id)).reduce((a, c) => a + c.count, 0); }
  function openSetup(asParty) {
    pick = loadPick();
    pick.sports = [];   // every sport starts off; tap the ones you want
    if (asParty === true && pick.people < 2) { pick.people = 2; pick.seats = Math.max(pick.seats, 2); }
    if (asParty === false) pick.people = 1;
    // pass-the-phone now lives under Online; Practice is just you against the computer
    setupFromOnline = asParty === true;
    $('peopleRow').hidden = !setupFromOnline; $('passNote').hidden = !setupFromOnline;
    $('setupBack').textContent = setupFromOnline ? 'Back' : 'Home';
    $('boostBox').checked = !!pick.boost;
    buildToybox(); refreshSetup(); show('setupScreen');
  }
  /* One row per person on this phone: a painted preview, their name, and their look. */
  const F = AT.figures;
  const LOOK_PARTS = [['hair', 'Hair', l => F.LOOK.hair[l.hair % F.LOOK.hair.length][0]], ['hat', 'Hat', l => F.LOOK.hat[l.hat % F.LOOK.hat.length]],
    ['kit', 'Kit', l => F.LOOK.kit[l.kit % F.LOOK.kit.length]], ['col', 'Colour', l => F.LOOK.col[l.col % F.LOOK.col.length][0]], ['skin', 'Skin', () => '']];
  function lookFor(j) { if (!pick.looks[j]) pick.looks[j] = F.randomLook(); return pick.looks[j]; }
  function drawPreview(cv, look) {
    const c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height);
    const f = new F.Figure({ id: 'preview', name: '', look: 'custom', custom: look, paint: F.lookPaint(look) });
    c.fillStyle = 'rgba(20,12,6,.25)'; c.beginPath(); c.ellipse(cv.width / 2, cv.height - 10, 26, 6, 0, 0, Math.PI * 2); c.fill();
    f.draw(c, cv.width / 2, cv.height - 8, 2.15, 0, 1);
  }
  function buildNames() {
    const box = $('nameBox'); box.innerHTML = ''; box.hidden = false;
    for (let j = 0; j < pick.people; j++) {
      const row = document.createElement('div'); row.className = 'person';
      const cv = document.createElement('canvas'); cv.width = 104; cv.height = 128; cv.className = 'pv'; cv.setAttribute('aria-hidden', 'true');
      const body = document.createElement('div'); body.className = 'pbody';
      if (pick.people > 1) {
        const inp = document.createElement('input'); inp.type = 'text'; inp.maxLength = 14; inp.className = 'pname';
        inp.value = pick.names[j] || 'Player ' + (j + 1); inp.setAttribute('aria-label', 'Name of player ' + (j + 1));
        inp.addEventListener('input', () => { pick.names[j] = inp.value.trim() || 'Player ' + (j + 1); checkNames(); });
        body.appendChild(inp);
      } else { const h = document.createElement('p'); h.className = 'lookHead'; h.textContent = 'Your look'; body.appendChild(h); }
      const btns = document.createElement('div'); btns.className = 'lookBtns';
      const paint = () => {
        const l = lookFor(j);
        btns.querySelectorAll('button[data-k]').forEach(b => {
          const part = LOOK_PARTS.find(x => x[0] === b.dataset.k);
          if (part[0] === 'skin') b.querySelector('i').style.background = F.LOOK.skin[l.skin % F.LOOK.skin.length];
          else b.querySelector('span').textContent = part[2](l);
          if (part[0] === 'col') b.querySelector('i').style.background = F.LOOK.col[l.col % F.LOOK.col.length][1];
        });
        drawPreview(cv, l);
      };
      for (const [k, label] of LOOK_PARTS) {
        const b = document.createElement('button'); b.type = 'button'; b.dataset.k = k;
        b.innerHTML = '<small>' + label + '</small>' + (k === 'skin' || k === 'col' ? '<i></i>' : '') + (k === 'skin' ? '' : '<span></span>');
        b.setAttribute('aria-label', 'Change ' + label.toLowerCase() + (pick.people > 1 ? ' for player ' + (j + 1) : ''));
        b.addEventListener('click', () => { const l = lookFor(j), n = (F.LOOK[k] || []).length; l[k] = (l[k] + 1) % n; paint(); audio.init(); audio.knock && audio.knock(1.4); savePick(); });
        btns.appendChild(b);
      }
      const dice = document.createElement('button'); dice.type = 'button'; dice.className = 'dice'; dice.textContent = 'Surprise me';
      dice.addEventListener('click', () => { pick.looks[j] = F.randomLook(); paint(); savePick(); });
      btns.appendChild(dice);
      body.appendChild(btns);
      row.appendChild(cv); row.appendChild(body); box.appendChild(row);
      paint();
    }
    checkNames();
  }
  /* No two players at a table share a name: people against each other, and against the computer players. */
  function nameClash() {
    if (pick.people < 2) return null;
    const seen = {};
    for (let j = 0; j < pick.people; j++) {
      const n = (pick.names[j] || 'Player ' + (j + 1)).trim().toLowerCase();
      if (seen[n] != null) return pick.names[j] || 'Player ' + (j + 1);
      seen[n] = j;
    }
    return null;
  }
  function checkNames() {
    const clash = nameClash();
    document.querySelectorAll('#nameBox .pname').forEach((inp, j) => {
      const n = inp.value.trim().toLowerCase() || ('player ' + (j + 1));
      inp.classList.toggle('clash', [...document.querySelectorAll('#nameBox .pname')].some((o, k) => k !== j && (o.value.trim().toLowerCase() || 'player ' + (k + 1)) === n));
    });
    if ($('needLine')) refreshNeed(clash);
  }
  function buildToybox() {
    const box = $('toybox'); box.innerHTML = '';
    COUNTS.forEach(c => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'tile'; b.dataset.id = c.id;
      const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64; cv.className = 'tball'; cv.setAttribute('aria-hidden', 'true');
      b.appendChild(cv);
      const nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = c.name; b.appendChild(nm);
      const ct = document.createElement('span'); ct.className = 'ct'; ct.textContent = c.count; ct.title = c.count + ' categories'; b.appendChild(ct);
      if (c.niche) { const n = document.createElement('span'); n.className = 'niche'; n.textContent = 'Niche'; b.appendChild(n); }
      b.setAttribute('aria-label', c.name + ', ' + c.count + ' categories' + (c.niche ? ', niche' : ''));
      b.addEventListener('click', () => { const k = pick.sports.indexOf(c.id); if (k >= 0) pick.sports.splice(k, 1); else pick.sports.push(c.id); audio.init(); audio.knock && audio.knock(1.2); refreshSetup(); });
      box.appendChild(b);
      drawBall(cv, c.id);
    });
  }
  function drawBall(cv, sport) {
    const st = AT.themes.BALLS[sport] || AT.themes.BALLS.football, c = cv.getContext('2d');
    c.clearRect(0, 0, 64, 64);
    // every ball sits on a dark turned-wood token, so pale ones (sumo salt, a golf ball) read on the cream tile
    const g = c.createRadialGradient(28, 26, 4, 32, 32, 30); g.addColorStop(0, '#6b4a2c'); g.addColorStop(1, '#3b2a1c');
    c.fillStyle = g; c.beginPath(); c.arc(32, 32, 30, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#2a2118'; c.lineWidth = 2.5; c.stroke();
    c.strokeStyle = 'rgba(239,227,198,.18)'; c.lineWidth = 1.5; c.beginPath(); c.arc(32, 32, 25, Math.PI * 1.1, Math.PI * 1.7); c.stroke();
    c.save(); c.translate(32, 33); c.scale(2.4, 2.4);
    c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(1.5, 8, 8, 2.5, 0, 0, Math.PI * 2); c.fill();
    try { st.draw(c, (st.size || 5.5) * 1.15, 0.3); } catch (e) { /* a ball that needs more context: leave the shadow */ }
    c.restore();
  }
  function refreshSetup() {
    $('seatN').textContent = pick.seats;
    pick.people = Math.min(pick.people, pick.seats);
    const bots = pick.seats - pick.people;
    $('seatNote').textContent = pick.people === 1 ? 'You and ' + bots + ' computer player' + (bots === 1 ? '' : 's')
      : pick.people + ' people passing the phone' + (bots ? ' and ' + bots + ' computer player' + (bots === 1 ? '' : 's') : '');
    $('seatMinus').disabled = pick.seats <= MIN_P; $('seatPlus').disabled = pick.seats >= MAX_P;
    $('peopleN').textContent = pick.people;
    $('peopleMinus').disabled = pick.people <= 1; $('peoplePlus').disabled = pick.people >= pick.seats;
    $('setupKicker').textContent = pick.people > 1 ? 'Party table \u00b7 pass the phone' : 'Practice table';
    if ($('nameBox').children.length !== pick.people || $('nameBox').dataset.party !== String(pick.people > 1)) { $('nameBox').dataset.party = String(pick.people > 1); buildNames(); }
    document.querySelectorAll('#toybox .tile').forEach(t => t.setAttribute('aria-pressed', pick.sports.includes(t.dataset.id) ? 'true' : 'false'));
    refreshNeed(nameClash());
  }
  function refreshNeed(clash) {
    const need = AT.engine.categoriesNeeded(pick.seats), have = picked();
    const enough = have >= need && pick.sports.length > 0;
    $('needLine').textContent = clash ? 'Two players are called ' + clash.trim() + '. Change one name.'
      : !pick.sports.length ? 'Tap the sports you want to play.'
      : enough ? have + ' categories picked. ' + pick.seats + ' players need ' + need + '.'
      : 'Not enough: ' + pick.seats + ' players need ' + need + ' categories, these sports have ' + have + '. Add another.';
    $('needLine').classList.toggle('short', !enough || !!clash);
    $('windBtn').disabled = !enough || !!clash;
  }
  $('boostBox').addEventListener('change', () => { pick.boost = $('boostBox').checked; savePick(); });
  function savePick() { store.set('sportsPick', { sports: pick.sports.slice(), seats: pick.seats, people: pick.people, names: pick.names.slice(), looks: pick.looks.slice(), boost: !!pick.boost }); }
  $('peopleMinus').addEventListener('click', () => { pick.people = Math.max(1, pick.people - 1); refreshSetup(); });
  $('peoplePlus').addEventListener('click', () => { pick.people = Math.min(pick.seats, pick.people + 1); refreshSetup(); });
  $('seatMinus').addEventListener('click', () => { pick.seats = Math.max(MIN_P, pick.seats - 1); refreshSetup(); });
  $('seatPlus').addEventListener('click', () => { pick.seats = Math.min(MAX_P, pick.seats + 1); refreshSetup(); });
  $('pickAll').addEventListener('click', () => { pick.sports = COUNTS.map(c => c.id); refreshSetup(); });
  $('pickNone').addEventListener('click', () => { pick.sports = []; refreshSetup(); });
  $('pickNiche').addEventListener('click', () => { pick.sports = COUNTS.filter(c => c.niche).map(c => c.id); refreshSetup(); });
  $('pickSurprise').addEventListener('click', () => {
    // three to five sports at random, topped up until there are enough for the table
    const ids = COUNTS.map(c => c.id);
    for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
    const want = 3 + Math.floor(Math.random() * 3), need = AT.engine.categoriesNeeded(pick.seats);
    pick.sports = [];
    for (const id of ids) { if (pick.sports.length >= want && picked() >= need) break; pick.sports.push(id); }
    refreshSetup();
  });
  $('windBtn').addEventListener('click', () => { savePick(); startPractice(); });

  /* ---------------- home: figures idling on the box art ---------------- */
  let homeTimer = 0, homeHolder = 0;
  function startHome() {
    home = new AT.Scene($('lidArt'), { lid: true });
    const ps = [{ human: true }].concat(CH.CHARACTERS.slice(0, 5).map(c => ({ ch: c })));
    home.setPlayers(ps, 0);
    home.changeSport(['darts', 'snooker', 'football', 'sumo', 'oddball'][DAY % 5], true);
    home.setHolder(1); homeHolder = 1;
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
    if (running && (host.room || net.playing)) {
      if (host.room) host.advance(dt);
      shownT += (tension - shownT) * Math.min(1, dt * 6);       // the room sends tension in steps of 0.1; smooth it
      if (!st || (st.phase !== 'live' && st.phase !== 'ambiguous')) shownT = Math.min(shownT, tension);
      scene.frame(dt, shownT);
      // your own figure is behind the keyboard, so on your turn the answer box sweats instead
      const sweat = st && (st.phase === 'live' || st.phase === 'ambiguous') && isLocal(st.holder) ? shownT : 0;
      dock.classList.toggle('sweat', sweat > 0.05); dock.style.setProperty('--sweat', sweat.toFixed(2));
      // and the whole screen panics: red pulsing edges, drips, the table shakes
      if ((sweat > 0.05) !== app.classList.contains('panic') && sweat > 0.05 && navigator.vibrate) navigator.vibrate([60, 120, 60]);
      app.classList.toggle('panic', sweat > 0.05); app.style.setProperty('--p', Math.max(0.45, sweat).toFixed(2));
      audio.crowd(shownT);
      // clockwork ticking that hurries as the end approaches (never a visible countdown)
      if (st && (st.phase === 'live' || st.phase === 'ambiguous')) {
        tickAcc += dt; const iv = 0.55 - 0.4 * shownT;
        if (tickAcc >= iv) { tickAcc = 0; audio.tick(shownT); }
        // and late on, a heartbeat under it
        if (shownT > 0.55) { heartAcc += dt; if (heartAcc >= 1.0 - 0.45 * shownT) { heartAcc = 0; audio.heart(shownT); } } else heartAcc = 0;
      }
    }
    if (home && !$('titleScreen').hidden) {
      homeTimer += dt;
      if (homeTimer > 1.8 && !home.ball) { homeTimer = 0; let to = 1 + Math.floor(Math.random() * 5); if (to === homeHolder) to = to % 5 + 1; home.pass(homeHolder, to, home.sport, 0.8); homeHolder = to; }
      home.frame(dt, 0);
    }
    requestAnimationFrame(loop);
  }
  document.addEventListener('visibilitychange', () => { last = performance.now(); if (document.hidden) host.save(); });
  root.addEventListener('pagehide', () => host.save());

  /* ---------------- boot ---------------- */
  scene = new AT.Scene($('cv')); scene.reserveTop = 40; scene.resize();   // keep the top clear for the running order
  scene.setPlayers([{ human: true }].concat(CH.CHARACTERS.slice(0, 5).map(c => ({ ch: c }))), 0);
  scene.changeSport('darts', true);
  scene.onRelease = b => { const bs = AT.themes.BALLS[b.sport]; if (bs && audio[bs.sound]) audio[bs.sound](bs.sound === 'roll' ? 0.5 : bs.sound === 'wind' ? 4 : 1); };
  scene.onLand = () => audio.knock(1.1);
  scene.onSfx = k => audio[k] && audio[k]();
  scene.onThunk = () => audio.thud();
  fit();
  statsLine();
  startHome();
  show('titleScreen');
  requestAnimationFrame(loop);
  onlineBoot();

  // Test hook (harmless in play). `room` is the host side, for automated checks only; the screen never uses it.
  root.__AT = {
    get state() { return st; }, get scene() { return scene; }, get room() { return host.room; }, get me() { return me; }, get swipe() { return sv; },
    startDaily, startPractice, openSetup, act, openTable
  };
})(window);
