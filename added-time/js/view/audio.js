/* All sound is synthesised: wooden knocks, clockwork, crowd, whistle. No files to load. */
(function (root) {
  let ctx = null, master = null, crowdGain = null, muted = false, noiseBuf = null, crowdOn = false;

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.9; master.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = i % 2 ? w : last * 3.5; }
  }
  const now = () => ctx.currentTime;

  function noise(dur, filterType, freq, q, gain, when) {
    if (!ctx) return;
    const t = when || now();
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = filterType; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t, Math.random()); src.stop(t + dur + 0.05);
  }
  function tone(freq, dur, type, gain, when, glideTo) {
    if (!ctx) return;
    const t = when || now();
    const o = ctx.createOscillator(); o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
  }

  const S = {
    knock(pitch) { // wooden knock: short resonant body + click
      const p = pitch || 1;
      tone(190 * p, 0.12, 'sine', 0.5); tone(420 * p, 0.05, 'triangle', 0.25);
      noise(0.04, 'bandpass', 1800 * p, 3, 0.5);
    },
    clack() { noise(0.03, 'highpass', 3000, 1, 0.35); tone(900, 0.03, 'square', 0.06); },
    thud() { tone(70, 0.25, 'sine', 0.7, null, 45); noise(0.12, 'lowpass', 400, 1, 0.6); },
    roll(dur) { if (!ctx) return; const t = now(); for (let i = 0; i < dur * 22; i++) noise(0.02, 'bandpass', 900 + Math.random() * 500, 4, 0.08, t + i / 22); },
    wind(n) { // clockwork winding clicks
      if (!ctx) return; const t = now();
      for (let i = 0; i < (n || 6); i++) { noise(0.018, 'highpass', 4200, 2, 0.32, t + i * 0.07); tone(2400, 0.015, 'square', 0.03, t + i * 0.07); }
    },
    tick(strength) { noise(0.012, 'highpass', 5200, 3, 0.08 + 0.16 * (strength || 0)); },
    ratchet() { if (!ctx) return; const t = now(); for (let i = 0; i < 14; i++) { noise(0.02, 'bandpass', 2600 - i * 60, 5, 0.25, t + i * 0.055); } tone(140, 0.2, 'sine', 0.3, t + 0.8); noise(0.06, 'bandpass', 700, 2, 0.5, t + 0.8); },
    whistle() { // pea whistle: two close partials trilled by a fast LFO
      if (!ctx) return; const t = now(), dur = 0.62;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.34, t + 0.02);
      g.gain.setValueAtTime(0.34, t + dur - 0.08); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
      const trem = ctx.createGain(); trem.gain.value = 0.6;
      const lfo = ctx.createOscillator(); lfo.frequency.value = 34; const lg = ctx.createGain(); lg.gain.value = 0.4; lfo.connect(lg); lg.connect(trem.gain);
      [2850, 3020].forEach((f, i) => { const o = ctx.createOscillator(); o.type = i ? 'triangle' : 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 1.02, t + dur);
        o.connect(trem); o.start(t); o.stop(t + dur + 0.02); });
      trem.connect(g); g.connect(master); lfo.start(t); lfo.stop(t + dur + 0.02);
      noise(dur, 'bandpass', 3000, 2, 0.06, t);
    },
    card() { noise(0.08, 'highpass', 2500, 1, 0.25); },
    boing() { tone(160, 0.45, 'triangle', 0.35, null, 620); tone(180, 0.4, 'sine', 0.2, now() + 0.05, 90); },
    trapdoor() { tone(120, 0.08, 'square', 0.12); noise(0.1, 'bandpass', 500, 2, 0.6); tone(60, 0.5, 'sine', 0.5, now() + 0.35, 40); },
    clank() { tone(520, 0.3, 'square', 0.08); tone(780, 0.25, 'triangle', 0.15); noise(0.15, 'bandpass', 2500, 6, 0.3); },
    wrong() { tone(150, 0.16, 'square', 0.07, null, 120); knockLow(); },
    good() { tone(660, 0.07, 'triangle', 0.15); tone(990, 0.09, 'triangle', 0.12, now() + 0.06); },
    rare() { [660, 830, 990, 1320].forEach((f, i) => tone(f, 0.12, 'triangle', 0.14, now() + i * 0.06)); },
    cheer() { if (!ctx) return; const t = now(); noise(1.4, 'bandpass', 900, 0.6, 0.35, t); noise(1.0, 'bandpass', 1800, 0.8, 0.15, t + 0.1); },
    gasp() { if (!ctx) return; const t = now(); noise(0.5, 'bandpass', 1400, 1.2, 0.28, t); noise(0.4, 'bandpass', 700, 1, 0.18, t + 0.05); },
    heart(strength) { if (!ctx) return; const t = now(), v = 0.25 + 0.35 * (strength || 0); tone(55, 0.12, 'sine', v, t, 40); tone(52, 0.12, 'sine', v * 0.7, t + 0.17, 38); },
    jeer() { if (!ctx) return; const t = now(); noise(1.1, 'lowpass', 380, 1, 0.32, t); for (let k = 0; k < 3; k++) noise(0.18, 'bandpass', 900, 2, 0.2, t + 0.25 + k * 0.32); },
    groan() { if (!ctx) return; noise(0.9, 'lowpass', 500, 1, 0.3); tone(180, 0.9, 'sawtooth', 0.03, null, 120); }
  };
  function knockLow() { tone(110, 0.1, 'sine', 0.3); noise(0.03, 'bandpass', 900, 3, 0.3); }

  // crowd murmur loop: band-passed noise whose level follows the tension
  function startCrowd() {
    if (!ctx || crowdOn) return; crowdOn = true;
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 650; f.Q.value = 0.7;
    const f2 = ctx.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.value = 1400;
    crowdGain = ctx.createGain(); crowdGain.gain.value = 0.03;
    src.connect(f); f.connect(f2); f2.connect(crowdGain); crowdGain.connect(master); src.start();
  }
  function crowd(level) { if (crowdGain) crowdGain.gain.setTargetAtTime(0.025 + level * 0.11, now(), 0.3); }

  function setMuted(m) { muted = m; if (master) master.gain.setTargetAtTime(m ? 0 : 0.9, now(), 0.02); }

  root.AT = root.AT || {};
  root.AT.audio = Object.assign({ init, startCrowd, crowd, setMuted, get muted() { return muted; } }, S);
})(window);
