// LIFE.EXE  sound: tiny synthesised 8-bit blips, ticks, typewriter clicks and synth sweeps.
(function (root) {
  'use strict';
  let ctx = null, master = null, on = true;
  function ac() {
    if (!on) return null;
    if (!ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; try { ctx = new A(); master = ctx.createGain(); master.gain.value = .55; master.connect(ctx.destination); } catch (e) { return null; } }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }
  function tone(type, f0, f1, dur, vol, delay, lp) {
    const c = ac(); if (!c) return;
    const t = c.currentTime + (delay || 0), o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    let node = o; if (lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; o.connect(f); node = f; }
    node.connect(g); g.connect(master); o.start(t); o.stop(t + dur + .03);
  }
  function noise(dur, vol, hp) {
    const c = ac(); if (!c) return;
    const n = Math.max(1, Math.floor(c.sampleRate * dur)), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = buf; f.type = 'highpass'; f.frequency.value = hp || 2000; g.gain.value = vol;
    s.connect(f); f.connect(g); g.connect(master); s.start();
  }
  let lastBlip = 0;
  root.SFX = {
    blip() { const n = performance.now(); if (n - lastBlip < 45) return; lastBlip = n; tone('square', 880, 0, .045, .025); },
    tick() { tone('triangle', 1700, 900, .035, .05); },
    type() { noise(.018, .03, 3500); },
    back() { tone('square', 560, 280, .09, .025); },
    chime() { tone('square', 660, 0, .07, .022); tone('square', 990, 0, .11, .022, .07); },
    sweep() { tone('sawtooth', 110, 1500, .75, .045, 0, 2200); tone('sine', 220, 2600, .7, .025, .05); },
    tvoff() { tone('sine', 1400, 50, .38, .05); noise(.22, .035, 600); },
    place() { tone('square', 330, 660, .07, .025); },
    set on(v) { on = !!v; if (on) ac(); }, get on() { return on; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
