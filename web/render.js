// LIFE.EXE renderer. Draws a world on a canvas: infinite (torus) camera, parallax dust, sunbeams,
// food, glowing creatures with auras, birth and death particles, bloom, and the radar.
// It only reads the simulation; drawing never changes what happens.
(function (root) {
  'use strict';
  const E = root.LifeEngine, A = root.Art, TAU = Math.PI * 2, SP = E.SPECIES;
  const SCALE = 3.3;
  const wrapD = E.wrapD, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const DIET_COL = { photo: '#4DFF7A', graze: '#F4FBFF', mixed: '#2EE6FF', hunt: '#FF4D6D' };
  const RAINBOW = []; for (let i = 0; i < 24; i++) RAINBOW.push(A.hsl(i * 15, 100, 62));
  const FOOD = ['#D8FFC2', '#B6FF2E', '#9FF7FF', '#2EE6FF', '#FFE27A', '#FF9ED2', '#E2FFD9'], FOOD_ABYSS = ['#9FD4FF', '#5FA8FF', '#CFF3FF'];
  const lookKey = (look) => look === 'abyss' ? 'abyss' : 'neon';
  const mainCol = new Map();
  function colOf(sp, look) { const k = sp.id + lookKey(look); let c = mainCol.get(k); if (!c) { c = A.palette(sp, lookKey(look)); mainCol.set(k, c); } return c; }

  function makeDust() {
    let s = 1234567; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const keys = Object.keys(A.COL), layers = [];
    for (const [p, n, size] of [[.12, 60, 1.1], [.3, 70, 1.6], [.6, 50, 2.3]]) {
      const pts = []; for (let i = 0; i < n; i++) pts.push({ x: r() * 1400, y: r() * 1400, s: size * (.6 + r() * .8), c: A.COL[keys[Math.floor(r() * keys.length)]], ph: r() * TAU, a: .25 + r() * .5 });
      layers.push({ p, pts, tile: 1400 });
    }
    const bokeh = []; for (let i = 0; i < 16; i++) bokeh.push({ x: r() * 2600, y: r() * 2600, s: 40 + r() * 110, c: A.COL[keys[Math.floor(r() * keys.length)]], a: .035 + r() * .05, ph: r() * TAU });
    return { layers, bokeh };
  }

  function Renderer(canvas) {
    const ctx = canvas.getContext('2d', { alpha: false });
    const b1 = document.createElement('canvas'), b2 = document.createElement('canvas');
    const g1 = b1.getContext('2d'), g2 = b2.getContext('2d');
    const dust = makeDust();
    const R = {
      canvas, ctx, world: null, dpr: 1, w: 1, h: 1,
      cam: { x: 0, y: 0, z: 1 }, tgt: { x: 0, y: 0, z: 1 },
      look: 'neon', data: 'art', fx: 'high', names: false, nick: {},
      sel: null, follow: false, ghost: null, brush: null, drift: 0,
      parts: [], known: new Map(), frame: 0, time: 0, interp: 1, quiet: false,
      onSelectLost: null
    };

    R.resize = function () {
      const d = Math.min(window.devicePixelRatio || 1, R.fx === 'low' ? 1 : 2);
      R.dpr = d; R.w = Math.max(1, Math.round(innerWidth * d)); R.h = Math.max(1, Math.round(innerHeight * d));
      canvas.width = R.w; canvas.height = R.h;
      b1.width = Math.max(1, R.w >> 2); b1.height = Math.max(1, R.h >> 2); b2.width = Math.max(1, R.w >> 3); b2.height = Math.max(1, R.h >> 3);
      if (R.world) { const m = R.minZoom(); R.cam.z = Math.max(R.cam.z, m); R.tgt.z = Math.max(R.tgt.z, m); }
    };
    R.minZoom = function () { const W = R.world ? R.world.cfg.width : 2400, H = R.world ? R.world.cfg.height : 1500; return Math.max(innerWidth / W, innerHeight / H); };
    R.maxZoom = () => 9;
    R.setWorld = function (w, keepCam) {
      R.world = w; R.known.clear(); R.parts.length = 0; R.sel = null; R.follow = false;
      for (const o of w.orgs) R.known.set(o.id, [o.x, o.y, o.genome.species, R.frame]);
      if (!keepCam) { R.cam.x = R.tgt.x = w.cfg.width / 2; R.cam.y = R.tgt.y = w.cfg.height / 2; R.cam.z = R.tgt.z = Math.max(R.minZoom(), innerWidth / 1100); }
    };
    R.zoomAt = function (f, sx, sy) {
      const w = R.world; if (!w) return;
      const z0 = R.tgt.z, z1 = clamp(z0 * f, R.minZoom(), R.maxZoom());
      if (sx != null && !R.follow) { const ox = (sx - innerWidth / 2), oy = (sy - innerHeight / 2); R.tgt.x += ox / z0 - ox / z1; R.tgt.y += oy / z0 - oy / z1; }
      R.tgt.z = z1;
    };
    R.pan = function (dx, dy) { R.follow = false; R.tgt.x -= dx / R.cam.z; R.tgt.y -= dy / R.cam.z; R.cam.x -= dx / R.cam.z; R.cam.y -= dy / R.cam.z; };
    R.glide = function (x, y, z) { R.follow = false; const W = R.world.cfg.width, H = R.world.cfg.height; R.tgt.x = R.cam.x + wrapD(x - R.cam.x, W); R.tgt.y = R.cam.y + wrapD(y - R.cam.y, H); if (z) R.tgt.z = clamp(z, R.minZoom(), R.maxZoom()); };
    R.toWorld = function (sx, sy) { const w = R.world, z = R.cam.z; return { x: E.wrap(R.cam.x + (sx - innerWidth / 2) / z, w.cfg.width), y: E.wrap(R.cam.y + (sy - innerHeight / 2) / z, w.cfg.height) }; };
    R.toScreen = function (x, y) { const w = R.world, z = R.cam.z; return { x: innerWidth / 2 + wrapD(x - R.cam.x, w.cfg.width) * z, y: innerHeight / 2 + wrapD(y - R.cam.y, w.cfg.height) * z }; };
    R.pick = function (sx, sy) {
      const w = R.world; if (!w) return null; const p = R.toWorld(sx, sy); let best = null, bd = Infinity;
      for (const o of w.orgs) { const dx = wrapD(o.x - p.x, w.cfg.width), dy = wrapD(o.y - p.y, w.cfg.height), d = Math.hypot(dx, dy), lim = o.genome.radius * SCALE * 1.05 + 8 / R.cam.z; if (d < lim && d < bd) { bd = d; best = o; } }
      return best;
    };

    function burst(x, y, cols, n, speed, life, size, ring) {
      if (R.parts.length > 900) return;
      for (let i = 0; i < n; i++) { const a = i / n * TAU + Math.random() * .3, v = speed * (.55 + Math.random() * .6); R.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: life * (.7 + Math.random() * .5), c: cols[i % cols.length], s: size * (.6 + Math.random() * .7) }); }
      if (ring) R.parts.push({ x, y, vx: 0, vy: 0, t: 0, life: life * .9, c: cols[0], cols, s: 0, ring });
    }
    // find creatures that appeared or vanished since the last frame
    function diff() {
      const w = R.world, f = ++R.frame; let nb = 0, nd = 0; const many = w.orgs.length > 900;
      for (const o of w.orgs) {
        const k = R.known.get(o.id);
        if (k) { k[0] = o.x; k[1] = o.y; k[3] = f; continue; }
        R.known.set(o.id, [o.x, o.y, o.genome.species, f]);
        if (R.quiet || nb > (many ? 6 : 24)) continue; nb++;
        const sp = SP[o.genome.species], P = colOf(sp, R.look);
        if (o.parentId != null) { const rain = o.mut > 0 || R.look === 'prism'; burst(o.x, o.y, rain ? RAINBOW : P, rain ? 16 : 10, 26, .9, 2.2, o.genome.radius * SCALE * 1.6); }
        else burst(o.x, o.y, P, 12, 34, 1.1, 2.4, o.genome.radius * SCALE * 2.2);
      }
      for (const [id, k] of R.known) {
        if (k[3] === f) continue; R.known.delete(id);
        if (R.sel && R.sel.id === id) { R.sel = null; R.follow = false; if (R.onSelectLost) R.onSelectLost(); }
        if (R.quiet || nd > (many ? 6 : 24)) continue; nd++;
        const P = colOf(SP[k[2]], R.look); burst(k[0], k[1], [P[0], '#ffffff', P[1] || P[0]], 8, 14, 1.4, 1.6, 0);
      }
    }

    // ---------- drawing ----------
    function drawBackground(t) {
      const d = R.dpr, z = R.cam.z, abyss = R.look === 'abyss', W = R.w, H = R.h;
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      if (R.fx !== 'low') for (const b of dust.bokeh) {
        const T = 2600 * d, ox = ((b.x * d - R.cam.x * z * d * .06) % T + T) % T, oy = ((b.y * d - R.cam.y * z * d * .06 + (abyss ? t * 6 * d : 0)) % T + T) % T, s = b.s * d;
        for (let ix = ox - T; ix < W + s; ix += T) for (let iy = oy - T; iy < H + s; iy += T) { if (ix < -s || iy < -s) continue; ctx.globalAlpha = b.a * (.75 + .25 * Math.sin(t * .4 + b.ph)); ctx.drawImage(A.glow(abyss ? '#2E6BFF' : b.c), ix - s, iy - s, s * 2, s * 2); }
      }
      for (const L of dust.layers) {
        const T = L.tile * d, px = R.cam.x * z * d * L.p, py = R.cam.y * z * d * L.p - (abyss ? t * 10 * d * L.p : 0);
        for (const p of L.pts) {
          const ox = ((p.x * d - px) % T + T) % T, oy = ((p.y * d - py) % T + T) % T, s = p.s * d * 3;
          ctx.globalAlpha = p.a * (.55 + .45 * Math.sin(t * 1.3 + p.ph));
          const img = A.bead(abyss ? '#7FB8FF' : p.c);
          for (let ix = ox; ix < W + s; ix += T) for (let iy = oy; iy < H + s; iy += T) ctx.drawImage(img, ix - s / 2, iy - s / 2, s, s);
        }
      }
    }
    function eachImage(x, y, m, fn) {
      const w = R.world, z = R.cam.z * R.dpr, Wz = w.cfg.width * z, Hz = w.cfg.height * z;
      const sx = R.w / 2 + wrapD(x - R.cam.x, w.cfg.width) * z, sy = R.h / 2 + wrapD(y - R.cam.y, w.cfg.height) * z;
      for (let kx = -1; kx <= 1; kx++) { const X = sx + kx * Wz; if (X < -m || X > R.w + m) continue; for (let ky = -1; ky <= 1; ky++) { const Y = sy + ky * Hz; if (Y < -m || Y > R.h + m) continue; fn(X, Y); } }
    }
    function drawLight(t) {
      const w = R.world, L = w.cfg.light; if (!L.enabled || !L.spots) return;
      const day = w.daylight(), z = R.cam.z * R.dpr, s = L.beamSize * w.cfg.width * z * 2.3;
      const col = R.look === 'abyss' ? '#3C7DFF' : R.look === 'prism' ? '#FFFFFF' : '#FFE7B0';
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < L.spots.length; i++) {
        const p = L.spots[i];
        eachImage(p.x * w.cfg.width, p.y * w.cfg.height, s, (X, Y) => { ctx.globalAlpha = (.15 + .03 * Math.sin(t * .5 + i)) * day; ctx.drawImage(A.aura(col), X - s, Y - s, s * 2, s * 2); });
      }
    }
    function drawFood(t) {
      const w = R.world, z = R.cam.z * R.dpr, s = Math.max(2, 2.6 * z * 1.6), abyss = R.look === 'abyss';
      const cols = abyss ? FOOD_ABYSS : R.look === 'prism' ? RAINBOW : FOOD, small = s < 3.2, imgs = cols.map(c => A.bead(c));
      ctx.globalCompositeOperation = 'lighter';
      for (const f of w.food) eachImage(f.x, f.y, s, (X, Y) => {
        ctx.globalAlpha = small ? .5 : .34 + .3 * Math.sin(t * 2.2 + f.id * 1.7);
        ctx.drawImage(imgs[(f.id * 7) % imgs.length], X - s / 2, Y - s / 2, s, s);
      });
    }
    function drawCreatures(t) {
      const w = R.world, z = R.cam.z * R.dpr, look = R.look, key = lookKey(look), data = R.data, fx = R.fx, it = R.interp;
      ctx.globalCompositeOperation = 'screen';
      for (const o of w.orgs) {
        const g = o.genome, sp = SP[g.species], P = colOf(sp, look);
        let x = o.x, y = o.y;
        if (it < 1 && o._px !== undefined) { x = o._px + wrapD(o.x - o._px, w.cfg.width) * it; y = o._py + wrapD(o.y - o._py, w.cfg.height) * it; }
        const ef = clamp(o.energy / (180 + g.radius * 22), 0, 1);
        if (data !== 'art') {
          const r = data === 'true' ? g.radius * z : g.radius * SCALE * z * .55;
          eachImage(x, y, r + 4, (X, Y) => {
            ctx.globalCompositeOperation = 'source-over';
            const c = data === 'diet' ? DIET_COL[sp.diet] : data === 'energy' ? A.mix('#262626', '#FFFFFF', ef) : P[0];
            ctx.globalAlpha = data === 'true' ? .9 : 1; ctx.fillStyle = data === 'true' ? 'rgba(0,0,0,0)' : c; ctx.strokeStyle = c; ctx.lineWidth = Math.max(1, R.dpr);
            ctx.beginPath(); ctx.arc(X, Y, Math.max(1.2, r), 0, TAU);
            if (data === 'true') { ctx.stroke(); ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X + Math.cos(o.heading) * Math.max(3, r * 1.6), Y + Math.sin(o.heading) * Math.max(3, r * 1.6)); ctx.stroke(); }
            else { ctx.fill(); if (data === 'energy') { ctx.strokeStyle = P[0]; ctx.globalAlpha = .7; ctx.stroke(); } }
            ctx.globalCompositeOperation = 'screen';
            if (data === 'diet' && r > 2) { ctx.globalAlpha = .35; const a = r * 4; ctx.drawImage(A.aura(c), X - a / 2, Y - a / 2, a, a); }
          });
          continue;
        }
        const Rd = g.radius * SCALE * z, meta = A.META[sp.family] || {};
        const alpha = .42 + .58 * ef;
        eachImage(x, y, Rd * 2.4, (X, Y) => {
          if (Rd < 2.6) { const s = Math.max(2.2, Rd * 3.2); ctx.globalAlpha = alpha; ctx.drawImage(A.bead(P[0]), X - s / 2, Y - s / 2, s, s); return; }
          if (fx !== 'low') {
            const ac = look === 'prism' ? RAINBOW[Math.floor((t * 40 + o.id * 23 + o.lineage * 41) / 15) % 24] : look === 'abyss' ? '#1E5BFF' : P[0];
            const a = Rd * (look === 'prism' ? 4.8 : 4.2); ctx.globalAlpha = (look === 'prism' ? .22 : .16) * (.35 + .65 * ef); ctx.drawImage(A.aura(ac), X - a / 2, Y - a / 2, a, a);
          }
          const rot = meta.spin ? t * meta.spin * TAU + o.id * .7 : o.heading;
          A.drawCreature(ctx, sp, X, Y, Rd, rot, (t * .7 + o.id * .137) % 1, alpha, key);
          if (look === 'prism' && o.mut > 0 && Rd > 7 && fx === 'high') {
            for (let k = 0; k < 2; k++) { const a = t * 1.6 + k * Math.PI + o.id, rr = Rd * 1.25, s = Math.max(3, Rd * .22); ctx.globalAlpha = .85; ctx.drawImage(A.bead(RAINBOW[(Math.floor(t * 30) + k * 12 + o.id) % 24]), X + Math.cos(a) * rr - s / 2, Y + Math.sin(a) * rr * .6 - s / 2, s, s); }
          }
        });
      }
    }
    function drawParticles(dt) {
      const z = R.cam.z * R.dpr; ctx.globalCompositeOperation = 'lighter';
      for (let i = R.parts.length - 1; i >= 0; i--) {
        const p = R.parts[i]; p.t += dt; if (p.t >= p.life) { R.parts[i] = R.parts[R.parts.length - 1]; R.parts.pop(); continue; }
        const k = p.t / p.life, fade = 1 - k;
        if (p.ring) {
          const rr = p.ring * z * (.4 + k * .9), n = Math.max(10, Math.min(36, Math.round(rr / (5 * R.dpr)))), bs = Math.max(2, 3.2 * R.dpr * (1 - k * .5));
          eachImage(p.x, p.y, rr + bs, (X, Y) => { ctx.globalAlpha = fade * fade * .9; for (let q = 0; q < n; q++) { const a = q / n * TAU + k * .8; ctx.drawImage(A.bead(p.cols[q % p.cols.length]), X + Math.cos(a) * rr - bs / 2, Y + Math.sin(a) * rr - bs / 2, bs, bs); } });
          continue;
        }
        p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .97; p.vy *= .97;
        const s = Math.max(2, p.s * z * (1 + k * .4) * 2.2);
        eachImage(p.x, p.y, s, (X, Y) => { ctx.globalAlpha = fade; ctx.drawImage(A.bead(p.c), X - s / 2, Y - s / 2, s, s); });
      }
    }
    function bloom() {
      if (R.fx !== 'high') return;
      g1.globalCompositeOperation = 'copy'; g1.imageSmoothingEnabled = true; g1.drawImage(canvas, 0, 0, b1.width, b1.height);
      g1.globalCompositeOperation = 'multiply'; g1.drawImage(b1, 0, 0);
      g2.globalCompositeOperation = 'copy'; g2.imageSmoothingEnabled = true; g2.drawImage(b1, 0, 0, b2.width, b2.height);
      ctx.globalCompositeOperation = 'screen'; ctx.imageSmoothingEnabled = true;
      ctx.globalAlpha = .75; ctx.drawImage(b2, 0, 0, R.w, R.h);
      ctx.globalAlpha = .4; ctx.drawImage(b1, 0, 0, R.w, R.h);
    }
    function drawOverlays(t) {
      const w = R.world, z = R.cam.z * R.dpr, d = R.dpr;
      ctx.globalCompositeOperation = 'source-over';
      if (R.names || R.sel) {
        ctx.font = '600 ' + (11 * d) + 'px Syne, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        const taken = new Set();
        for (const o of w.orgs) {
          const isSel = R.sel && o.id === R.sel.id; if (!R.names && !isSel) continue;
          const Rd = o.genome.radius * SCALE * z; if (Rd < 4 * d && !isSel) continue;
          eachImage(o.x, o.y, 60 * d, (X, Y) => {
            const cell = Math.floor(X / (150 * d)) + ':' + Math.floor(Y / (40 * d)); if (taken.has(cell) && !isSel) return; taken.add(cell);
            ctx.globalAlpha = isSel ? 1 : .7; ctx.fillStyle = isSel ? '#ffffff' : '#9a9a9a';
            ctx.fillText(R.nick[o.id] || SP[o.genome.species].name, X, Y + Rd * .95 + 6 * d);
          });
        }
      }
      if (R.sel) {
        const o = R.sel, Rd = o.genome.radius * SCALE * z;
        let x = o.x, y = o.y; if (R.interp < 1 && o._px !== undefined) { x = o._px + wrapD(o.x - o._px, w.cfg.width) * R.interp; y = o._py + wrapD(o.y - o._py, w.cfg.height) * R.interp; }
        eachImage(x, y, o.genome.sensorRange * z + 40, (X, Y) => {
          ctx.globalAlpha = .28; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = d; ctx.setLineDash([3 * d, 6 * d]); ctx.lineDashOffset = -t * 20 * d;
          ctx.beginPath(); ctx.arc(X, Y, o.genome.sensorRange * z, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
          const r = Rd * 1.05 + 10 * d, L = Math.max(7 * d, r * .32), a0 = t * .6;
          ctx.globalAlpha = 1; ctx.lineWidth = 2 * d; ctx.shadowColor = '#fff'; ctx.shadowBlur = 8 * d;
          for (let k = 0; k < 4; k++) {
            const a = a0 + k * Math.PI / 2, cx = X + Math.cos(a + Math.PI / 4) * r * 1.41, cy = Y + Math.sin(a + Math.PI / 4) * r * 1.41;
            const ux = Math.cos(a + Math.PI), uy = Math.sin(a + Math.PI), vx = Math.cos(a - Math.PI / 2), vy = Math.sin(a - Math.PI / 2);
            ctx.beginPath(); ctx.moveTo(cx + ux * L, cy + uy * L); ctx.lineTo(cx, cy); ctx.lineTo(cx + vx * L, cy + vy * L); ctx.stroke();
          }
          ctx.shadowBlur = 0;
        });
      }
      if (R.ghost) {
        const g = R.ghost, sp = SP[g.sp], Rd = (SP[g.sp] && E.PROFILE.size[sp.size] ? (E.PROFILE.size[sp.size][0] + E.PROFILE.size[sp.size][1]) / 2 : 6) * SCALE * z;
        ctx.globalCompositeOperation = 'lighter'; A.drawCreature(ctx, sp, g.sx * d, g.sy * d, Rd, -.3 + t * .3, (t * .7) % 1, .55, lookKey(R.look));
        ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = .5; ctx.strokeStyle = '#fff'; ctx.lineWidth = d; ctx.setLineDash([4 * d, 4 * d]);
        ctx.beginPath(); ctx.arc(g.sx * d, g.sy * d, Rd * 1.3 + (g.spread || 0) * z, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      }
      if (R.brush) {
        const b = R.brush; ctx.globalAlpha = .65; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5 * d; ctx.setLineDash([5 * d, 5 * d]); ctx.lineDashOffset = t * 12 * d;
        ctx.beginPath(); ctx.arc(b.sx * d, b.sy * d, b.r * z, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      }
      ctx.globalAlpha = 1;
    }

    R.update = function (dt) {
      const w = R.world; if (!w) return; const W = w.cfg.width, H = w.cfg.height;
      if (R.follow && R.sel) { R.tgt.x = R.cam.x + wrapD(R.sel.x - R.cam.x, W); R.tgt.y = R.cam.y + wrapD(R.sel.y - R.cam.y, H); }
      if (R.drift) { R.tgt.x += R.drift * dt * 14; R.tgt.y += R.drift * dt * 5; }
      const k = 1 - Math.exp(-dt * (R.follow ? 6 : 9));
      R.cam.x += (R.tgt.x - R.cam.x) * k; R.cam.y += (R.tgt.y - R.cam.y) * k; R.cam.z += (R.tgt.z - R.cam.z) * k;
      if (Math.abs(R.cam.x - R.tgt.x) < 1e-3) R.cam.x = R.tgt.x;
      const nx = E.wrap(R.cam.x, W), ny = E.wrap(R.cam.y, H); R.tgt.x += nx - R.cam.x; R.tgt.y += ny - R.cam.y; R.cam.x = nx; R.cam.y = ny;
    };
    R.draw = function (dt) {
      const w = R.world; R.time += dt; const t = R.time;
      if (!w) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, R.w, R.h); return; }
      diff();
      drawBackground(t); drawLight(t); drawFood(t); drawCreatures(t); drawParticles(Math.min(dt, .1));
      bloom(); drawOverlays(t);
    };
    // a small JPEG of the current view, for the world list
    R.snapshot = function () { try { const c = document.createElement('canvas'); c.width = 272; c.height = 154; const g = c.getContext('2d'); g.drawImage(canvas, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .72); } catch (e) { return ''; } };

    // ---------- radar ----------
    R.radar = function (rc, t) {
      const g = rc.getContext('2d'), S = rc.width, h = S / 2, w = R.world; g.clearRect(0, 0, S, S); if (!w) return;
      const RR = Math.max(700, innerWidth / R.cam.z * .9), sc = (h - 6) / RR;
      g.strokeStyle = '#2b2b2b'; g.lineWidth = 2; for (const f of [1, .66, .33]) { g.beginPath(); g.arc(h, h, (h - 6) * f, 0, TAU); g.stroke(); }
      g.beginPath(); g.moveTo(h, 6); g.lineTo(h, S - 6); g.moveTo(6, h); g.lineTo(S - 6, h); g.stroke();
      const vw = innerWidth / R.cam.z * sc / 2, vh = innerHeight / R.cam.z * sc / 2; g.strokeStyle = '#5a5a5a'; g.strokeRect(h - vw, h - vh, vw * 2, vh * 2);
      const a = t * 1.4 % TAU; const grd = g.createConicGradient ? g.createConicGradient(a - .9, h, h) : null;
      if (grd) { grd.addColorStop(0, 'rgba(255,255,255,0)'); grd.addColorStop(.14, 'rgba(255,255,255,.16)'); grd.addColorStop(.145, 'rgba(255,255,255,0)'); g.fillStyle = grd; g.beginPath(); g.arc(h, h, h - 6, 0, TAU); g.fill(); }
      g.strokeStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.moveTo(h, h); g.lineTo(h + Math.cos(a) * (h - 6), h + Math.sin(a) * (h - 6)); g.stroke();
      g.globalCompositeOperation = 'lighter';
      for (const o of w.orgs) {
        const dx = wrapD(o.x - R.cam.x, w.cfg.width) * sc, dy = wrapD(o.y - R.cam.y, w.cfg.height) * sc; if (dx * dx + dy * dy > (h - 8) * (h - 8)) continue;
        g.fillStyle = colOf(SP[o.genome.species], R.look)[0]; g.globalAlpha = .9; g.fillRect(h + dx - 1.5, h + dy - 1.5, 3, 3);
      }
      g.globalCompositeOperation = 'source-over';
      if (R.sel) { const dx = wrapD(R.sel.x - R.cam.x, w.cfg.width) * sc, dy = wrapD(R.sel.y - R.cam.y, w.cfg.height) * sc; if (dx * dx + dy * dy < h * h) { g.globalAlpha = .5 + .5 * Math.sin(t * 8); g.fillStyle = '#fff'; g.fillRect(h + dx - 3, h + dy - 3, 6, 6); } }
      g.globalAlpha = 1; return RR;
    };
    R.radarToWorld = function (rx, ry, size) { const h = size / 2, RR = Math.max(700, innerWidth / R.cam.z * .9), sc = (h - 6) / RR; return { x: R.cam.x + (rx - h) / sc, y: R.cam.y + (ry - h) / sc }; };

    return R;
  }
  root.Renderer = Renderer; root.Renderer.SCALE = SCALE;
})(window);
