// LIFE.EXE  Guide labs: live experiments that use the real engine functions.
(function (root) {
  'use strict';
  const E = root.LifeEngine, A = root.Art, TAU = Math.PI * 2;
  const POS = '#2EE6FF', NEG = '#FF2FD6';
  const IN_NAMES = ['food near', 'food angle', 'other near', 'other angle', 'other size', 'energy', 'crowding', 'light', 'last turn'];
  const OUT_NAMES = ['turn', 'thrust', 'reproduce'];
  const fmt = (v, d = 2) => (v >= 0 ? '+' : '') + v.toFixed(d);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const demo = () => root.DEMO_BRAIN.genome;
  const H = 6;
  function run(w, x) { const h = new Float64Array(H), y = new Float64Array(3); E.forward(w, H, x, h, y); return { h, y }; }
  function head(title, tag) { const d = el('div', 'labhead'); d.append(el('b', '', title), el('span', 'pix', tag || 'LIVE')); return d; }
  function slider(label, min, max, step, val, on, show) {
    const l = el('label'); const r = el('input'); r.type = 'range'; r.min = min; r.max = max; r.step = step; r.value = val;
    const v = el('span', 'pix', show(val)); r.oninput = () => { v.textContent = show(+r.value); on(+r.value); };
    l.append(label, r, v); return l;
  }
  // results of the evolution study (tools/evolution-check.cjs and tools/turn-probe.cjs)
  // copied from evolution-latest.txt and steering-latest.txt (Day 0 against Day 30, 60 creatures each, 4 arenas)
  root.EVO_RESULTS = { rows: [
    { seed: 101, d0: 1.5, d30: 47.3, d30n: 19.3, s0: 21, s30: 98 }, { seed: 202, d0: 1.6, d30: 34.3, d30n: 5.2, s0: 24, s30: 98 },
    { seed: 303, d0: 1.7, d30: 13.5, d30n: 6.8, s0: 24, s30: 96 }, { seed: 404, d0: 1.1, d30: 17.9, d30n: 4.5, s0: 25, s30: 97 },
    { seed: 505, d0: 3.2, d30: 34.4, d30n: 27.1, s0: 29, s30: 94 }] };

  // ---------- 1. brain lab ----------
  function brainLab(box) {
    const g = demo(), sp = E.SPECIES.find(s => s.name === root.DEMO_BRAIN.species) || E.SPECIES[22];
    const c = el('canvas'); c.width = 1300; c.height = 980; c.style.aspectRatio = '1300 / 980';
    const st = { food: { x: 70, y: 40, on: true }, other: { x: -60, y: -80, on: true }, energy: .6, light: .5, crowd: 1, size: -.3, drag: null, turn: 0 };
    const ctl = el('div', 'labctl');
    ctl.append(
      slider('Energy', 0, 1, .01, st.energy, v => st.energy = v, v => Math.round(v * 100) + '%'),
      slider('Light', 0, 1, .01, st.light, v => st.light = v, v => Math.round(v * 100) + '%'),
      slider('Crowding', 0, 8, 1, st.crowd, v => st.crowd = v, v => String(v)),
      slider('Other size', -1, 1, .05, st.size, v => st.size = v, v => v > .05 ? 'bigger' : v < -.05 ? 'smaller' : 'same'));
    const tf = el('button', 'btn sm', 'Hide food'), to = el('button', 'btn sm', 'Hide other');
    tf.onclick = () => { st.food.on = !st.food.on; tf.textContent = st.food.on ? 'Hide food' : 'Show food'; };
    to.onclick = () => { st.other.on = !st.other.on; to.textContent = st.other.on ? 'Hide other' : 'Show other'; };
    ctl.append(tf, to);
    box.append(head('A real evolved brain', 'DRAG THE FOOD AND THE OTHER CREATURE'), c, ctl);
    const ctx = c.getContext('2d'), CX = 300, CY = 500, RING = 250, k = RING / g.sensorRange;
    const pt = (e) => { const r = c.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * c.width - CX, y: (e.clientY - r.top) / r.height * c.height - CY }; };
    c.addEventListener('pointerdown', (e) => { const p = pt(e); for (const n of ['food', 'other']) { const o = st[n]; if (o.on && Math.hypot(p.x - o.x, p.y - o.y) < 44) { st.drag = n; c.setPointerCapture(e.pointerId); } } });
    c.addEventListener('pointermove', (e) => { if (!st.drag) return; const p = pt(e); st[st.drag].x = Math.max(-280, Math.min(300, p.x)); st[st.drag].y = Math.max(-440, Math.min(440, p.y)); });
    c.addEventListener('pointerup', () => st.drag = null);
    c.style.touchAction = 'none'; c.style.cursor = 'grab';
    function inputs() {
      const x = new Float64Array(9);
      if (st.food.on) { const d = Math.hypot(st.food.x, st.food.y) / k; if (d < g.sensorRange) { x[0] = 1 - d / g.sensorRange; x[1] = Math.atan2(st.food.y, st.food.x) / Math.PI; } }
      if (st.other.on) { const d = Math.hypot(st.other.x, st.other.y) / k; if (d < g.sensorRange) { x[2] = 1 - d / g.sensorRange; x[3] = Math.atan2(st.other.y, st.other.x) / Math.PI; x[4] = st.size; } }
      x[5] = st.energy; x[6] = Math.min(1, st.crowd / 8); x[7] = st.light; x[8] = st.turn; return x;
    }
    let t0 = performance.now();
    function frame(now) {
      if (!c.isConnected) return;
      const t = (now - t0) / 1000; const x = inputs(); let r = run(g.w, x);
      for (let i = 0; i < 3; i++) { x[8] = r.y[0]; r = run(g.w, x); } st.turn += (r.y[0] - st.turn) * .2;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, c.width, c.height);
      // arena
      ctx.strokeStyle = '#3a3a3a'; ctx.lineWidth = 2; ctx.setLineDash([8, 10]); ctx.beginPath(); ctx.arc(CX, CY, RING, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#6a6a6a'; ctx.font = '700 26px Syne, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('sensor range', CX, CY + RING + 44);
      ctx.globalCompositeOperation = 'lighter';
      if (st.food.on) { ctx.globalAlpha = 1; const s = 40; ctx.drawImage(A.bead('#B6FF2E'), CX + st.food.x - s / 2, CY + st.food.y - s / 2, s, s); ctx.globalAlpha = .4; ctx.drawImage(A.aura('#B6FF2E'), CX + st.food.x - 50, CY + st.food.y - 50, 100, 100); }
      if (st.other.on) A.drawCreature(ctx, E.SPECIES[4], CX + st.other.x, CY + st.other.y, 44 * (1 + st.size * .5), t * .4, (t * .7) % 1, 1, 'neon');
      ctx.globalAlpha = .3; ctx.drawImage(A.aura(A.palette(sp)[0]), CX - 150, CY - 150, 300, 300);
      A.drawCreature(ctx, sp, CX, CY, 70, st.turn * .35, (t * .7) % 1, 1, 'neon');
      // decision arrow
      const thr = Math.max(0, r.y[1]), ang = st.turn * .18 * 4, L = 110 + thr * 120;
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = .35 + .65 * thr; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6; ctx.shadowColor = '#fff'; ctx.shadowBlur = 16;
      const ex = CX + Math.cos(ang) * L, ey = CY + Math.sin(ang) * L;
      ctx.beginPath(); ctx.moveTo(CX + Math.cos(ang) * 80, CY + Math.sin(ang) * 80); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(ex + Math.cos(ang + 2.5) * 22, ey + Math.sin(ang + 2.5) * 22); ctx.lineTo(ex, ey); ctx.lineTo(ex + Math.cos(ang - 2.5) * 22, ey + Math.sin(ang - 2.5) * 22); ctx.stroke(); ctx.shadowBlur = 0;
      // network
      const X0 = 790, X1 = 1000, X2 = 1165, iy = (i) => 110 + i * 98, hy = (j) => 190 + j * 128, oy = (o) => 300 + o * 220;
      ctx.lineCap = 'round';
      let kk = 0;
      for (let j = 0; j < H; j++) for (let i = 0; i < 9; i++) { const wv = g.w[kk++], a = Math.min(1, Math.abs(wv * x[i]) * .9); if (a < .03) continue; ctx.globalAlpha = a; ctx.strokeStyle = wv * x[i] > 0 ? POS : NEG; ctx.lineWidth = 1 + a * 4; ctx.beginPath(); ctx.moveTo(X0 + 12, iy(i)); ctx.lineTo(X1 - 12, hy(j)); ctx.stroke(); }
      kk += H;
      for (let o = 0; o < 3; o++) for (let j = 0; j < H; j++) { const wv = g.w[kk++], a = Math.min(1, Math.abs(wv * r.h[j]) * .8); if (a < .03) continue; ctx.globalAlpha = a; ctx.strokeStyle = wv * r.h[j] > 0 ? POS : NEG; ctx.lineWidth = 1 + a * 5; ctx.beginPath(); ctx.moveTo(X1 + 12, hy(j)); ctx.lineTo(X2 - 12, oy(o)); ctx.stroke(); }
      const node = (nx, ny, v) => { ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#000'; ctx.strokeStyle = '#4a4a4a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(nx, ny, 18, 0, TAU); ctx.fill(); ctx.stroke(); ctx.globalCompositeOperation = 'lighter'; const s = 24 + Math.abs(v) * 52; ctx.globalAlpha = Math.min(1, .2 + Math.abs(v)); ctx.drawImage(A.bead(v >= 0 ? POS : NEG), nx - s / 2, ny - s / 2, s, s); };
      ctx.font = '600 28px Syne, sans-serif'; ctx.textBaseline = 'middle';
      for (let i = 0; i < 9; i++) { node(X0, iy(i), x[i]); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.textAlign = 'right'; ctx.fillStyle = Math.abs(x[i]) > .01 ? '#dedede' : '#5a5a5a'; ctx.fillText(IN_NAMES[i], X0 - 30, iy(i) - 12); ctx.fillStyle = '#8a8a8a'; ctx.font = '17px "Press Start 2P", monospace'; ctx.fillText(fmt(x[i]), X0 - 30, iy(i) + 22); ctx.font = '600 28px Syne, sans-serif'; }
      for (let j = 0; j < H; j++) node(X1, hy(j), r.h[j]);
      for (let o = 0; o < 3; o++) { node(X2, oy(o), r.y[o]); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.textAlign = 'center'; ctx.fillStyle = '#f0f0f0'; ctx.font = '800 27px Syne, sans-serif'; ctx.fillText(OUT_NAMES[o], X2, oy(o) - 48); ctx.fillStyle = '#b0b0b0'; ctx.font = '18px "Press Start 2P", monospace'; ctx.fillText(fmt(r.y[o]), X2, oy(o) + 50); }
      ctx.font = '700 20px Syne, sans-serif'; ctx.fillStyle = '#5a5a5a'; ctx.textAlign = 'center'; ctx.globalAlpha = 1;
      ctx.fillText('9 senses', X0 - 90, 40); ctx.fillText('6 hidden neurons', X1 - 15, 40); ctx.fillText('3 actions', X2 + 15, 40);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  // ---------- 2. the maths of one decision ----------
  function mathLab(box) {
    const g = demo(), x = new Float64Array([.6, .25, 0, 0, 0, .6, 0, .5, 0]), r = run(g.w, x);
    box.append(head('One decision, every number', 'REAL WEIGHTS'));
    const wrap = el('div'); wrap.style.padding = '6px 14px 14px'; wrap.style.overflowX = 'auto';
    let html = '<div class="mutinfo" style="margin:8px 0 16px;border:1px solid #1a1a1a">' + IN_NAMES.map((n, i) => '<div><b>' + x[i].toFixed(2) + '</b><span>' + n + '</span></div>').join('') + '</div>';
    html += '<table class="mathtab"><tr><th>Neuron</th><th>Sum of sense times weight</th><th>Plus bias</th><th>Total</th><th>After tanh</th></tr>';
    for (let j = 0; j < H; j++) { let s = 0; for (let i = 0; i < 9; i++) s += g.w[j * 9 + i] * x[i]; const b = g.w[54 + j]; html += '<tr><td><b>hidden ' + (j + 1) + '</b></td><td class="pix">' + fmt(s) + '</td><td class="pix">' + fmt(b) + '</td><td class="pix">' + fmt(s + b) + '</td><td class="pix" style="color:#fff">' + fmt(r.h[j]) + '</td></tr>'; }
    for (let o = 0; o < 3; o++) { let s = 0; for (let j = 0; j < H; j++) s += g.w[60 + o * H + j] * r.h[j]; const b = g.w[78 + o]; html += '<tr><td><b>' + OUT_NAMES[o] + '</b></td><td class="pix">' + fmt(s) + '</td><td class="pix">' + fmt(b) + '</td><td class="pix">' + fmt(s + b) + '</td><td class="pix" style="color:#fff;text-shadow:0 0 8px #fff">' + fmt(r.y[o]) + '</td></tr>'; }
    html += '</table>';
    wrap.innerHTML = html; box.append(wrap);
    const verdict = el('div', 'labctl'); verdict.innerHTML = '<span>Turn is <b>' + fmt(r.y[0]) + '</b>, so it turns ' + (r.y[0] > 0 ? 'right, toward the food' : 'left') + '. Thrust is <b>' + fmt(r.y[1]) + '</b>' + (r.y[1] > 0 ? ', so it swims forward.' : ', so it stops.') + ' Reproduce is <b>' + fmt(r.y[2]) + '</b>' + (r.y[2] > 0 ? ', so it would try to have a baby if it could afford one.' : ', so it does not try to have a baby.') + '</span>';
    box.append(verdict);
  }

  // ---------- 3. energy calculator ----------
  function energyLab(box) {
    const m = E.DEFAULTS.metabolism, st = { r: 7, v: 2, s: 90, th: .6 };
    box.append(head('Energy calculator', 'SAME FORMULAS AS THE GAME'));
    const out = el('div'); out.style.padding = '16px';
    const ctl = el('div', 'labctl');
    const draw = () => {
      const speed = st.v * st.th, parts = [['Being alive', m.base], ['Body size', m.perSize * st.r], ['Sensors', m.perSensor * st.s], ['Brain', m.brain * 6], ['Moving', m.perMove * speed * speed * st.r / 6]];
      const tot = parts.reduce((a, p) => a + p[1], 0), maxE = 180 + st.r * 22, mx = Math.max(...parts.map(p => p[1]), .05);
      out.innerHTML = '<div class="chart" style="padding:0 0 6px">' + parts.map(p => '<div class="cr"><span>' + p[0].toUpperCase() + '</span><div class="bar"><i style="width:' + (p[1] / mx * 70) + '%;background:#e6e6e6;box-shadow:0 0 8px rgba(255,255,255,.5)"></i><em>' + p[1].toFixed(3) + '</em></div></div>').join('') + '</div>' +
        '<div class="mutinfo"><div><b>' + tot.toFixed(3) + '</b><span>energy per tick</span></div><div><b>' + Math.round(tot * 600) + '</b><span>energy per day</span></div><div><b>' + (tot * 600 / 40).toFixed(1) + '</b><span>food pieces per day</span></div><div><b>' + Math.round(maxE) + '</b><span>biggest tank</span></div><div><b>' + (maxE / (tot * 600)).toFixed(1) + '</b><span>days on a full tank</span></div><div><b>' + speed.toFixed(2) + '</b><span>speed now</span></div></div>';
    };
    ctl.append(slider('Size', 3, 12, .1, st.r, v => { st.r = v; draw(); }, v => v.toFixed(1)), slider('Top speed', .4, 4, .05, st.v, v => { st.v = v; draw(); }, v => v.toFixed(2)), slider('Sensors', 25, 220, 1, st.s, v => { st.s = v; draw(); }, v => String(v)), slider('Thrust', 0, 1, .01, st.th, v => { st.th = v; draw(); }, v => Math.round(v * 100) + '%'));
    box.append(out, ctl); draw();
  }

  // ---------- 4. mutation lab ----------
  function mutationLab(box) {
    const orig = E.cloneGenome(demo()); let cur = E.cloneGenome(orig), gen = 0, rate = .06; const rng = new E.RNG(2024);
    box.append(head('Mutation lab', '81 BRAIN NUMBERS'));
    const grid = el('div', 'wgrid'); const cells = []; for (let i = 0; i < 81; i++) { const c = el('i'); cells.push(c); grid.append(c); }
    const info = el('div', 'mutinfo'); const ctl = el('div', 'labctl');
    const paint = (changed) => {
      for (let i = 0; i < 81; i++) { const v = cur.w[i], a = Math.min(1, Math.abs(v) / 1.6); cells[i].style.background = A.mix('#000000', v >= 0 ? POS : NEG, .15 + a * .85); cells[i].classList.toggle('chg', !!(changed && changed.has(i))); cells[i].title = 'number ' + (i + 1) + ': ' + v.toFixed(3); }
      const d = E.genomeDistance(orig, cur);
      info.innerHTML = '<div><b>' + gen + '</b><span>generations</span></div><div><b>' + (changed ? changed.size : 0) + '</b><span>numbers changed in this birth</span></div><div><b' + (d > .3 ? ' style="text-shadow:0 0 10px #fff"' : '') + '>' + d.toFixed(3) + '</b><span>' + (d > .3 ? 'distance: a new family line' : 'distance from the original') + '</span></div>';
    };
    const baby = el('button', 'btn sm primary', 'Have a baby'), again = el('button', 'btn sm', 'Start again');
    baby.onclick = () => { const r = E.mutate(cur, rng, { weightProb: rate, weightSigma: .3, traitProb: .12, traitSigma: .06 }); const ch = new Set(); for (let i = 0; i < 81; i++) if (r.genome.w[i] !== cur.w[i]) ch.add(i); cur = r.genome; gen++; paint(ch); if (root.SFX) root.SFX.tick(); };
    again.onclick = () => { cur = E.cloneGenome(orig); gen = 0; paint(null); };
    const seg = el('div', 'seg'); [['Low', .03], ['Normal', .06], ['High', .12]].forEach(([n, v]) => { const b = el('button', v === rate ? 'on' : '', n); b.onclick = () => { rate = v; seg.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); }; seg.append(b); });
    ctl.append(baby, again, seg);
    box.append(grid, info, ctl); paint(null);
  }

  // ---------- 5. results chart ----------
  function resultsLab(box) {
    const R = root.EVO_RESULTS; box.append(head('The evolution test', 'MEASURED, NOT ESTIMATED'));
    if (!R) { box.append(el('div', 'labctl', 'Results are not available in this build.')); return; }
    const mx = Math.max(...R.rows.map(r => Math.max(r.d30, r.d30n))) * 1.08, w = (v) => (v / mx * 78) + '%';
    const ch = el('div', 'chart');
    ch.innerHTML = R.rows.map(r => '<div class="cr"><span>SEED<br>' + r.seed + '</span><div class="bars">' +
      '<div class="bar"><i style="width:' + w(r.d0) + ';background:#4a4a4a"></i><em>' + r.d0.toFixed(1) + '</em></div>' +
      '<div class="bar"><i style="width:' + w(r.d30n) + ';background:#9a9a9a"></i><em>' + r.d30n.toFixed(1) + '</em></div>' +
      '<div class="bar"><i style="width:' + w(r.d30) + ';background:linear-gradient(90deg,#2EE6FF,#B6FF2E);box-shadow:0 0 12px rgba(46,230,255,.6)"></i><em>' + r.d30.toFixed(1) + '</em></div></div></div>').join('');
    const lg = el('div', 'legend', '<span><i style="background:#4a4a4a"></i>Day 0</span><span><i style="background:#9a9a9a"></i>Day 30 without mutation</span><span><i style="background:linear-gradient(90deg,#2EE6FF,#B6FF2E)"></i>Day 30 with mutation</span><span>Food eaten alone in a test arena, average of 60 creatures</span>');
    const st = el('div', 'chart'); st.style.borderTop = '2px solid #1a1a1a';
    st.innerHTML = '<div class="cr" style="margin-bottom:4px"><span>STEERS<br>TO FOOD</span><div class="bars">' + R.rows.map(r => '<div class="bar"><i style="width:' + (r.s0 * .78) + '%;background:#4a4a4a"></i><em>' + r.s0 + '%</em></div><div class="bar" style="margin-bottom:6px"><i style="width:' + (r.s30 * .78) + '%;background:#e8e8e8;box-shadow:0 0 10px rgba(255,255,255,.5)"></i><em>' + r.s30 + '%</em></div>').join('') + '</div></div>';
    const lg2 = el('div', 'legend', '<span><i style="background:#4a4a4a"></i>Day 0</span><span><i style="background:#e8e8e8"></i>Day 30</span><span>Share of brains that turn toward food, seeds 101 to 505 from top to bottom</span>');
    box.append(ch, lg, st, lg2);
  }

  root.Labs = { brain: brainLab, math: mathLab, energy: energyLab, mutation: mutationLab, results: resultsLab };
})(window);
