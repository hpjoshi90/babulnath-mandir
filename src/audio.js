/**
 * Synthesised temple sound: bronze ghantas, diya sparks, lift machinery and an optional ambient bed of
 * hill breeze with distant bells. No samples and no dependencies.
 *
 * Autoplay policy: the AudioContext is created or resumed only while a user gesture is active. Calls
 * made at any other time (page load, test hooks) are silent no-ops, as is everything if Web Audio is missing.
 */

// Inharmonic partials of a cast bronze bell: [ratio to strike tone, level, decay s]
const PARTIALS = [
  [0.5, 0.42, 5.2], [1, 0.8, 4.0], [1.19, 0.42, 3.0], [1.5, 0.2, 2.3], [2, 0.46, 2.0],
  [2.52, 0.17, 1.4], [2.67, 0.14, 1.2], [3.01, 0.13, 0.9], [4.17, 0.09, 0.55], [5.43, 0.05, 0.3],
];
const MAX_VOICES = 10;

export function createAudio({ onChange } = {}) {
  let ctx = null;
  let failed = false;
  let enabled = true;
  let ambientOn = false;
  let gestureAt = -Infinity;
  let voices = 0;
  let master;
  let dry;
  let reverb;
  let noise;
  let ambient = null;
  let altitude = 0;
  let nextToll = 0;

  const gestureActive = () => (navigator.userActivation ? navigator.userActivation.isActive : performance.now() - gestureAt < 400);

  /** The running context, creating or resuming it if a gesture allows; null means stay silent. */
  function wake() {
    if (failed) return null;
    const active = gestureActive();
    try {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) { failed = true; return null; }
        if (!active) return null;
        ctx = new AC();
        buildGraph();
      }
      if (ctx.state !== 'running') {
        if (!active) return null;
        ctx.resume()?.catch?.(() => {});
      }
      return ctx;
    } catch {
      failed = true;
      ctx = null;
      return null;
    }
  }

  function buildGraph() {
    master = ctx.createGain();
    master.gain.value = enabled ? 0.8 : 0;
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -12;
    limiter.ratio.value = 6;
    master.connect(limiter).connect(ctx.destination);
    dry = ctx.createGain();
    dry.connect(master);

    const rate = ctx.sampleRate;
    noise = ctx.createBuffer(1, rate * 4, rate);
    const n = noise.getChannelData(0);
    for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;

    // Stone-courtyard reverb from an exponentially decaying noise impulse
    const ir = ctx.createBuffer(2, Math.floor(rate * 2.2), rate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3.2);
    }
    reverb = ctx.createConvolver();
    reverb.buffer = ir;
    const wet = ctx.createGain();
    wet.gain.value = 0.3;
    reverb.connect(wet).connect(master);
  }

  /** Runs `fn(ctx, now)` when sound is possible; audio trouble never reaches the page. */
  function play(fn) {
    if (!enabled) return false;
    const c = wake();
    if (!c) return false;
    try {
      fn(c, c.currentTime);
      return true;
    } catch {
      return false;
    }
  }

  function noiseBurst(c, t, { type = 'bandpass', freq, q = 1, gain, attack = 0.002, decay, out }) {
    const src = c.createBufferSource();
    src.buffer = noise;
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
    src.connect(f).connect(g).connect(out);
    src.start(t, Math.random() * 3, attack + decay + 0.05);
    src.onended = () => g.disconnect();
  }

  function strike(c, t, { freq, gain, pan = 0, cutoff = 5200, send = 0.7, short = 1 }) {
    if (voices >= MAX_VOICES) return;
    voices++;
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = cutoff;
    const out = c.createGain();
    out.gain.value = gain * 0.32;
    let tail = lp.connect(out);
    if (c.createStereoPanner) {
      const p = c.createStereoPanner();
      p.pan.value = Math.max(-0.8, Math.min(0.8, pan));
      tail = out.connect(p);
    }
    const toReverb = c.createGain();
    toReverb.gain.value = send;
    tail.connect(dry);
    tail.connect(toReverb).connect(reverb);

    let last = null;
    let longest = 0;
    const voice = (f, level, decay) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(level, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + decay * short);
      o.connect(g).connect(lp);
      o.start(t);
      o.stop(t + decay * short + 0.02);
      if (decay > longest) { longest = decay; last = o; }
    };
    PARTIALS.forEach(([ratio, level, decay], i) => {
      voice(freq * ratio, level, decay);
      if (i < 2) voice(freq * ratio * 1.0035, level * 0.45, decay * 0.9); // slow warble of an uneven casting
    });
    noiseBurst(c, t, { freq: freq * 3.6, q: 1.2, gain: 0.9, decay: 0.06, out: lp });
    last.onended = () => {
      voices--;
      tail.disconnect();
      toReverb.disconnect();
    };
  }

  const near = (distance = 0) => 1 / (1 + distance / 9);

  /** A ghanta: the visitor's strike, then two fainter returns of the clapper as the bell swings. */
  function bell({ freq = 440, distance = 0, pan = 0 } = {}) {
    return play((c, t) => {
      const gain = near(distance);
      strike(c, t, { freq, gain, pan });
      strike(c, t + 1.06, { freq, gain: gain * 0.3, pan, cutoff: 2600 });
      strike(c, t + 2.1, { freq, gain: gain * 0.12, pan, cutoff: 1900 });
    });
  }

  function spark({ flare = false, distance = 0, pan = 0 } = {}) {
    return play((c, t) => {
      const g = near(distance);
      for (let i = 0; i < 4; i++) noiseBurst(c, t + i * 0.035 * (1 + Math.random()), { type: 'highpass', freq: 3800, gain: 0.05 * g, decay: 0.03, out: dry });
      noiseBurst(c, t + 0.05, { type: 'lowpass', freq: 620, gain: 0.16 * g, attack: 0.08, decay: 0.4, out: dry }); // soft whoomph
      if (!flare) strike(c, t + 0.08, { freq: 1175, gain: 0.16 * g, pan, short: 0.35 });
    });
  }

  function grille() {
    play((c, t) => {
      for (let i = 0; i < 11; i++) {
        noiseBurst(c, t + i * 0.075 + Math.random() * 0.02, { freq: 1500 + Math.random() * 1400, q: 5, gain: 0.16, decay: 0.05, out: dry });
      }
      noiseBurst(c, t + 0.9, { freq: 420, q: 2, gain: 0.35, decay: 0.12, out: dry });
    });
  }

  const liftBell = () => play((c, t) => strike(c, t, { freq: 988, gain: 0.3, short: 0.4 }));

  function liftHum(seconds) {
    play((c, t) => {
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.05, t + 0.8);
      g.gain.setValueAtTime(0.05, t + Math.max(0.9, seconds - 0.9));
      g.gain.linearRampToValueAtTime(0.0001, t + seconds);
      const lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 260;
      g.connect(dry);
      lp.connect(g);
      for (const f of [50, 100.6, 149]) {
        const o = c.createOscillator();
        o.type = 'triangle';
        o.frequency.value = f;
        o.connect(lp);
        o.start(t);
        o.stop(t + seconds + 0.1);
        o.onended = () => g.disconnect();
      }
    });
  }

  // --- Ambient bed ---------------------------------------------------------------------------

  function startAmbient() {
    if (ambient || !ambientOn || !enabled) return;
    play((c, t) => {
      const src = c.createBufferSource();
      src.buffer = noise;
      src.loop = true;
      const lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 320;
      lp.Q.value = 0.4;
      const gust = c.createGain(); // slow swell on the breeze
      gust.gain.value = 0.7;
      const lfo = c.createOscillator();
      lfo.frequency.value = 0.09;
      const depth = c.createGain();
      depth.gain.value = 0.3;
      lfo.connect(depth).connect(gust.gain);
      const level = c.createGain();
      level.gain.value = 0;
      src.connect(lp).connect(gust).connect(level).connect(master);
      src.start(t);
      lfo.start(t);
      ambient = { src, lfo, lp, level };
      nextToll = t + 1.2;
    });
  }

  function stopAmbient() {
    if (!ambient) return;
    const { src, lfo, level } = ambient;
    ambient = null;
    try {
      const t = ctx.currentTime;
      level.gain.setTargetAtTime(0, t, 0.35);
      src.stop(t + 2);
      lfo.stop(t + 2);
      src.onended = () => level.disconnect();
    } catch { /* context already gone */ }
  }

  /** `altitude01`: 0 on Babulnath Road, 1 in the hilltop courtyard. The bed opens up with the climb. */
  function update(altitude01) {
    altitude = Math.max(0, Math.min(1, altitude01));
    if (!ambient || !ctx || ctx.state !== 'running') return;
    const t = ctx.currentTime;
    ambient.level.gain.setTargetAtTime(0.05 + 0.13 * altitude, t, 1.2);
    ambient.lp.frequency.setTargetAtTime(280 + 520 * altitude, t, 1.2);
    if (t < nextToll) return;
    // Far bells from the shrine: muffled and rare on the road, clearer and closer at the top
    const freqs = [262, 311, 349, 392, 466];
    strike(ctx, t, {
      freq: freqs[Math.floor(Math.random() * freqs.length)],
      gain: 0.05 + 0.12 * altitude,
      pan: Math.random() * 1.2 - 0.6,
      cutoff: 700 + 1500 * altitude,
      send: 1.4,
    });
    nextToll = t + 4 + Math.random() * (9 - 4 * altitude);
  }

  // --- Switches --------------------------------------------------------------------------------

  function setMasterLevel() {
    if (!ctx) return;
    try {
      master.gain.setTargetAtTime(enabled && !document.hidden ? 0.8 : 0, ctx.currentTime, 0.06);
    } catch { /* ignore */ }
  }

  const getState = () => ({ enabled, ambient: ambientOn, context: ctx ? ctx.state : failed ? 'unavailable' : 'none' });

  function setEnabled(on) {
    enabled = !!on;
    if (enabled) wake();
    setMasterLevel();
    if (enabled) startAmbient();
    else stopAmbient();
    onChange?.(getState());
    return enabled;
  }

  function setAmbient(on) {
    ambientOn = !!on;
    if (ambientOn && !enabled) return setEnabled(true), ambientOn; // asking for the soundscape implies sound
    if (ambientOn) startAmbient();
    else stopAmbient();
    onChange?.(getState());
    return ambientOn;
  }

  // If ambience was switched on without a gesture, or the OS interrupted the context, the next one starts it
  const onGesture = () => {
    gestureAt = performance.now();
    if (enabled && ambientOn && (!ambient || ctx?.state !== 'running')) {
      if (wake()) startAmbient();
    }
  };
  for (const type of ['pointerup', 'touchend', 'keydown', 'click']) window.addEventListener(type, onGesture, { capture: true, passive: true });
  document.addEventListener('visibilitychange', setMasterLevel);

  return {
    bell, spark, grille, liftBell, liftHum, update, getState,
    toggle: (force) => setEnabled(force ?? !enabled),
    toggleAmbient: (force) => setAmbient(force ?? !ambientOn),
  };
}
