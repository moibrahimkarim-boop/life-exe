// LIFE.EXE  creature art.
// Every species is drawn from glowing beads, modelled on a real microorganism.
// Shapes are lists of dots in "unit" space (body radius 1, forward = +x):
//   [x, y, radius, colour, alpha, glow]
// Drawing never changes the simulation.
(function (root) {
  'use strict';
  const TAU = Math.PI * 2;
  const COL = { cy: '#2EE6FF', tq: '#1FFFC8', bl: '#3D7BFF', ic: '#9FF7FF', vi: '#A64DFF', mg: '#FF2FD6', pk: '#FF5FA8', rd: '#FF4D6D', or: '#FF9A1F', go: '#FFD02E', li: '#B6FF2E', gr: '#4DFF7A', wh: '#F4FBFF' };

  // ---------- colour helpers ----------
  const h2r = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const r2h = (r, g, b) => '#' + ((1 << 24) | (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b)).toString(16).slice(1);
  const mixCache = new Map();
  function mix(a, b, t) {
    t = Math.max(0, Math.min(1, t)); const q = Math.round(t * 32) / 32, key = a + b + q;
    let v = mixCache.get(key); if (v) return v;
    const A = h2r(a), B = h2r(b); v = r2h(A[0] + (B[0] - A[0]) * q, A[1] + (B[1] - A[1]) * q, A[2] + (B[2] - A[2]) * q);
    mixCache.set(key, v); return v;
  }
  function hsl(h, s, l) {
    h = ((h % 360) + 360) % 360 / 360; s /= 100; l /= 100;
    const f = (n) => { const k = (n + h * 12) % 12, a = s * Math.min(l, 1 - l); return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
    return r2h(f(0) * 255, f(8) * 255, f(4) * 255);
  }
  function luminance(h) { const c = h2r(h); return (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255; }
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  // ---------- shape builder ----------
  const GAP = 2.6;
  const fit = (n, len, r, gap) => n <= 2 ? n : Math.max(2, Math.min(n, Math.round(len / (r * gap)) + 1));
  function Builder(seed) {
    const d = [], R = rng(seed);
    const b = {
      d, R,
      dot(x, y, r, c, a = 1, g = 1) { d.push([x, y, r, c, a, g]); },
      // n is a maximum: beads are thinned so neighbours never melt into a line (the photo look)
      seg(x1, y1, x2, y2, n, r1, r2, c1, c2, a1 = 1, a2 = a1, g = 1) {
        n = fit(n, Math.hypot(x2 - x1, y2 - y1), (r1 + r2) / 2, GAP);
        for (let i = 0; i < n; i++) { const t = n === 1 ? 0 : i / (n - 1); b.dot(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, r1 + (r2 - r1) * t, c1 === c2 ? c1 : mix(c1, c2, t), a1 + (a2 - a1) * t, g); }
      },
      path(fn, n, r1, r2, c1, c2, a1 = 1, a2 = a1, g = 1) {
        if (n > 2) { let L = 0, p0 = fn(0); for (let k = 1; k <= 24; k++) { const p1 = fn(k / 24); L += Math.hypot(p1[0] - p0[0], p1[1] - p0[1]); p0 = p1; } n = fit(n, L, (r1 + r2) / 2, GAP); }
        for (let i = 0; i < n; i++) { const t = n === 1 ? 0 : i / (n - 1), p = fn(t); b.dot(p[0], p[1], r1 + (r2 - r1) * t, c1 === c2 ? c1 : mix(c1, c2, t), a1 + (a2 - a1) * t, g); }
      },
      ring(cx, cy, rad, n, r, c, a = 1, off = 0, jit = 0) {
        n = Math.max(3, Math.min(n, Math.floor(TAU * rad / (r * GAP))));
        for (let i = 0; i < n; i++) { const t = (i + off) / n * TAU, j = jit ? (R() - .5) * jit : 0; b.dot(cx + Math.cos(t) * (rad + j), cy + Math.sin(t) * (rad + j), r, c, a); }
      },
      ell(cx, cy, ax, ay, rot, n, r, c, a = 1, t0 = 0, t1 = TAU) {
        const cs = Math.cos(rot), sn = Math.sin(rot), full = t1 - t0 >= TAU - 1e-9;
        { const h = ((ax - ay) / (ax + ay)) ** 2, per = Math.PI * (ax + ay) * (1 + 3 * h / (10 + Math.sqrt(4 - 3 * h))) * (t1 - t0) / TAU; n = Math.max(full ? 3 : 2, Math.min(n, Math.floor(per / (r * GAP)) + (full ? 0 : 1))); }
        for (let i = 0; i < n; i++) { const t = t0 + (t1 - t0) * (i / (full ? n : Math.max(1, n - 1))); const x = Math.cos(t) * ax, y = Math.sin(t) * ay; b.dot(cx + x * cs - y * sn, cy + x * sn + y * cs, r, c, a); }
      },
      disk(cx, cy, rad, n, r1, r2, c1, c2, a = 1) {
        { const ra = (r1 + r2) / 2; n = Math.max(1, Math.min(n, Math.floor(Math.PI * (rad + ra) * (rad + ra) / ((ra * 2.15) ** 2)))); }
        for (let i = 0; i < n; i++) { const t = i * 2.39996, f = Math.sqrt((i + .5) / n); b.dot(cx + Math.cos(t) * f * rad, cy + Math.sin(t) * f * rad, r1 + (r2 - r1) * f, c1 === c2 ? c1 : mix(c1, c2, f), a); }
      },
      dust(cx, cy, r1, r2, n, r, c, a = .5) {
        for (let i = 0; i < n; i++) { const t = R() * TAU, dd = r1 + (r2 - r1) * Math.sqrt(R()); b.dot(cx + Math.cos(t) * dd, cy + Math.sin(t) * dd, r * (.6 + R() * .8), c, a * (.5 + R() * .5)); }
      },
      inside(test, n, r, c, a = .5, box = 1) {
        let k = 0, guard = 0;
        while (k < n && guard++ < n * 40) { const x = (R() * 2 - 1) * box, y = (R() * 2 - 1) * box; if (test(x, y)) { b.dot(x, y, r * (.7 + R() * .6), c, a * (.6 + R() * .4)); k++; } }
      }
    };
    return b;
  }

  const W = '#ffffff';
  const S = (x) => Math.sin(x), C = (x) => Math.cos(x);

  // ---------- the 47 body families ----------
  const F = {
    // Volvox: hollow sphere of cells, baby colonies inside, radial strands
    volvox(b, P) {
      const [cO, cI, cC, cA] = P;
      b.dust(0, 0, 1.04, 1.24, 46, .012, cO, .5);
      [[1.0, 72, .04, cO, 1], [.92, 64, .034, mix(cO, cA, .4), .85], [.84, 56, .028, mix(cO, cI, .5), .7]].forEach(([R, n, r, c, a], k) => b.ring(0, 0, R, n, r, c, a, k * .5, .014));
      b.ring(0, 0, .72, 46, .026, cI, .8, .25, .01); b.ring(0, 0, .62, 38, .021, cI, .6);
      for (let k = 0; k < 28; k++) { const a = k / 28 * TAU; b.seg(C(a) * .3, S(a) * .3, C(a) * .58, S(a) * .58, 6, .011, .015, cI, cI, .55, .3); }
      for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + .6, x = C(a) * .44, y = S(a) * .44; b.ring(x, y, .11, 13, .017, cO, .9); b.disk(x, y, .06, 6, .02, .015, cA, cO, .9); }
      b.disk(0, 0, .26, 48, .06, .034, mix(cC, W, .4), cC, 1);
    },
    // choanoflagellate rosette: collar cells in a flower-like colony
    rosette(b, P, p) {
      const [cP, cC, cM, cW] = P, k = p.petals || 6;
      b.ring(0, 0, .98, 90, .011, cP, .4);
      for (let q = 0; q < k; q++) {
        const a = q / k * TAU, x = C(a) * .6, y = S(a) * .6;
        b.ring(x, y, .28, 24, .025, cP, 1, q * .1); b.ring(x, y, .2, 15, .016, cP, .55);
        b.disk(x, y, .085, 10, .042, .03, mix(cM, cW, .45), cM, 1); b.dust(x, y, .1, .17, 6, .01, cM, .6);
        const a2 = (q + .5) / k * TAU; b.seg(C(a2) * .3, S(a2) * .3, C(a2) * .5, S(a2) * .5, 3, .012, .012, cP, cP, .6);
      }
      b.disk(0, 0, .2, 32, .056, .04, mix(cC, '#FFF4C0', .5), cC, 1);
      b.ring(0, 0, .27, 24, .017, cP, .9);
    },
    // slime mould: a fan of branching veins that grows toward its front
    coral(b, P, p) {
      const [cT, cM, cK, cL] = P, D = Math.min(4, p.depth || 4);
      const br = (x, y, ang, len, d) => {
        const r = .024 + .008 * d, n = Math.max(2, Math.round(len / (r * 2.8)));
        let ex = x, ey = y;
        for (let i = 1; i <= n; i++) { const s = i / n; ex = x + C(ang) * len * s; ey = y + S(ang) * len * s + S(s * 3 + d * 1.3) * .012; b.dot(ex, ey, r, mix(cM, cT, (D - d + s) / (D + 1)), 1); }
        if (d > 0) { const sp = .42 + b.R() * .2; br(ex, ey, ang - sp, len * .8, d - 1); br(ex, ey, ang + sp, len * .79, d - 1); }
        else { const tc = b.R() < .5 ? cK : cL; b.dot(ex + C(ang) * .06, ey + S(ang) * .06, .046, tc, 1); b.dot(ex + C(ang + .5) * .1, ey + S(ang + .5) * .1, .022, tc, .8); }
      };
      br(-.95, 0, 0, .47, D);
      b.dust(-.2, 0, .0, .95, 22, .012, cT, .35);
    },
    // heliozoan: stiff needle arms (axopodia) radiating like sunbeams
    heliozoa(b, P, p) {
      const [cR, cC, cG, cT] = P, n = p.rays || 40;
      b.dot(0, 0, .4, cG, .2, 3);
      for (let q = 0; q < n; q++) {
        const a = q / n * TAU + (q % 2 ? .04 : 0), L = .82 + .18 * ((q * 7) % 5) / 4;
        b.seg(C(a) * .24, S(a) * .24, C(a) * L, S(a) * L, 13, .011, .006, mix(cG, cR, .3), cR, .9, .45);
        b.dot(C(a) * L, S(a) * L, .014, cT, .9);
        if (q % 3 === 0) b.dot(C(a) * L * .6, S(a) * L * .6, .016, cT, .8);
      }
      b.ring(0, 0, .22, 28, .016, cG, .8);
      b.disk(0, 0, .17, 36, .04, .03, W, mix(cC, cG, .3), 1);
    },
    // streptococci: round cells stuck together in a chain
    chain(b, P, p, t) {
      const [c1, c2, c3, c4] = P, n = p.beads || 8;
      for (let i = 0; i < n; i++) {
        const s = i / (n - 1), x = .92 - s * 1.84, y = S(s * 5.2 + t * TAU) * .14 + S(s * 2.1) * .07, r = .13 - Math.abs(s - .45) * .04;
        const c = s < .5 ? mix(c1, c2, s * 2) : mix(c2, c3, (s - .5) * 2);
        b.dot(x, y, r, c, 1); b.ring(x, y, r * 1.35, 11, .011, mix(c, W, .3), .4, i * .2);
        if (i < n - 1) b.dot(x - .115, (y + S((i + 1) / (n - 1) * 5.2 + t * TAU) * .14) / 2, .02, c4, .6);
      }
    },
    // hydra: bead tentacles around a dense body
    tentacle(b, P, p, t) {
      const [cB, cC, t1, t2, t3] = P, k = p.arms || 16, tips = [t1, t2, t3 || t1];
      for (let q = 0; q < k; q++) {
        const a0 = q / k * TAU, m = 8, tip = tips[q % 3];
        for (let j = 1; j <= m; j++) {
          const s = j / m, a = a0 + S(s * 2.6 + q * 1.7 + t * TAU) * .28 * s, d = .36 + s * .7;
          b.dot(C(a) * d, S(a) * d, j === m ? .064 : .036 - s * .012, j === m ? tip : mix(cB, tip, s * s * .6), 1);
        }
      }
      b.disk(0, 0, .29, 22, .046, .04, cB, mix(cB, cC, .25), 1);
      b.disk(0, 0, .12, 6, .052, .048, mix(cC, W, .2), cC, 1);
    },
    // foraminiferan: spiral of chambers, like a little galaxy
    spiral(b, P, p) {
      const [cA, cH, cM, cK] = P, k = p.arms || 3, tw = 3.6;
      b.dust(0, 0, .1, 1.05, 80, .008, cA, .45);
      for (let arm = 0; arm < k; arm++) for (let i = 1; i <= 34; i++) {
        const s = i / 34, a = arm * TAU / k + s * tw, d = .1 + s * .92;
        const c = s < .18 ? mix(cK, cM, s / .18) : s < .4 ? mix(cM, cA, (s - .18) / .22) : mix(cA, '#3D7BFF', (s - .4) / .9);
        b.dot(C(a) * d, S(a) * d, .048 - s * .018, c, 1);
        b.dot(C(a - .18) * d * .95, S(a - .18) * d * .95, .013, cA, .6);
        if (i % 5 === 0) b.dot(C(a + .12) * d * 1.04, S(a + .12) * d * 1.04, .02, cH, .85);
      }
      b.ring(0, 0, .2, 18, .02, cM, .8);
      b.disk(0, 0, .16, 30, .06, .04, '#FFF6D6', cK, 1);
    },
    // dinoflagellate: a girdle groove and its flagellum circle the cell like a planet's ring
    girdle(b, P) {
      const [cB, cB2, cR] = P, tilt = -.35, cs = C(tilt), sn = S(tilt);
      const ring = (sc, n, front) => { for (let i = 0; i < n; i++) { const a = i / n * TAU, isFront = S(a) > 0; if (isFront !== front) continue; const x = C(a) * sc, y = S(a) * .3 * sc; b.dot(x * cs - y * sn, x * sn + y * cs, .024, cR, front ? 1 : .35); } };
      ring(1, 64, false); ring(.9, 58, false);
      b.disk(0, 0, .48, 120, .03, .023, mix(cB, W, .25), cB2, 1);
      b.disk(-.16, -.16, .18, 20, .022, .018, W, cB, .5);
      ring(1, 64, true); ring(.9, 58, true);
    },
    // staphylococci: round cells in grape-like bunches
    grape(b, P, p) {
      const n = p.cells || 9, cells = [{ x: 0, y: 0, r: .27 }];
      while (cells.length < n) {
        const base = cells[Math.floor(b.R() * cells.length)], r = .17 + b.R() * .12, a = b.R() * TAU, x = base.x + C(a) * (base.r + r) * .92, y = base.y + S(a) * (base.r + r) * .92;
        if (cells.every(c => Math.hypot(c.x - x, c.y - y) > (c.r + r) * .85)) cells.push({ x, y, r });
      }
      let mx = 0, my = 0; cells.forEach(c => { mx += c.x; my += c.y; }); mx /= n; my /= n;
      let ext = 0; cells.forEach(c => { ext = Math.max(ext, Math.hypot(c.x - mx, c.y - my) + c.r); }); const k = .98 / ext;
      cells.forEach((c, i) => {
        const x = (c.x - mx) * k, y = (c.y - my) * k, r = c.r * k, col = P[i % P.length];
        b.ring(x, y, r, Math.round(r * 95), .021, col, 1, b.R());
        b.disk(x, y, r * .72, Math.round(r * 30), .011, .011, col, col, .3);
        if (i % 3 === 0) b.dot(x, y, .045, mix(col, W, .4), .85);
      });
    },
    // spirillum: a rigid corkscrew with a tuft of flagella at each end
    corkscrew(b, P, p, t) {
      const [c1, c2, cW] = P;
      for (let i = 0; i < 48; i++) { const s = i / 47, x = .82 - s * 1.64, ph = s * TAU * 1.5 + t * TAU, dep = C(ph); b.dot(x, S(ph) * .2, .045 * (.8 + .2 * dep), mix(c1, c2, s), .5 + .5 * (dep + 1) / 2); }
      for (const e of [1, -1]) for (let f = 0; f < 4; f++) {
        const a0 = (e > 0 ? 0 : Math.PI) + (f - 1.5) * .28;
        b.path((s) => [e * .82 + C(a0) * s * .42 + S(s * 10 - t * TAU * 2 + f) * .025, S(a0) * s * .42 + C(s * 10 - t * TAU * 2 + f) * .025], 10, .012, .007, cW, c2, .8, .3);
      }
    },
    // E. coli: a rod with many flagella that bundle behind it
    bacillus(b, P, p, t) {
      const [cB, cI, cN] = P, hw = .22, half = .5;
      const per = []; for (let i = 0; i < 60; i++) { const u = i / 60, L = 2 * half * 2 + TAU * hw, s = u * L; let x, y; if (s < 2 * half) { x = -half + s; y = -hw; } else if (s < 2 * half + Math.PI * hw) { const a = -Math.PI / 2 + (s - 2 * half) / hw; x = half + C(a) * hw; y = S(a) * hw; } else if (s < 4 * half + Math.PI * hw) { x = half - (s - 2 * half - Math.PI * hw); y = hw; } else { const a = Math.PI / 2 + (s - 4 * half - Math.PI * hw) / hw; x = -half + C(a) * hw; y = S(a) * hw; } per.push([x, y]); }
      for (let f = 0; f < 6; f++) {
        const p0 = per[(f * 11 + 30) % 60], dir = Math.PI + (f - 2.5) * .22;
        b.path((s) => [p0[0] + C(dir) * s * .75, p0[1] + S(dir) * s * .75 + S(s * 11 - t * TAU * 2 + f) * .05 * s], 16, .011, .007, mix(cI, W, .3), cI, .75, .2);
      }
      per.forEach(([x, y]) => b.dot(x, y, .03, cB, 1));
      per.forEach(([x, y], i) => { if (i % 2 === 0) b.dot(x * .85, y * .78, .016, cB, .45); });
      b.inside((x, y) => Math.abs(x) < half + hw * .3 && Math.abs(y) < hw * .65, 26, .012, cI, .65);
      b.disk(0, 0, .09, 9, .03, .024, cN, cN, .95);
    },
    // vibrio: a comma with one polar flagellum; V. fischeri glows
    vibrio(b, P, p, t) {
      const [c1, c2, cW] = P, hunt = !!p.hunter, th = hunt ? .055 : .075;
      if (!hunt) b.dot(0, 0, .5, c1, .16, 3);
      for (let i = 0; i < 18; i++) {
        const s = i / 17, x = .5 - s * 1.0, y = -.26 * S(s * Math.PI), a = Math.atan2(-.26 * Math.PI * C(s * Math.PI), -1), nx = -S(a), ny = C(a);
        for (const o of [-1, 0, 1]) b.dot(x + nx * th * o, y + ny * th * o, o ? .025 : .03, mix(c1, c2, s), o ? .8 : 1);
      }
      b.dot(.5, 0, .045, mix(c1, W, .5), 1);
      const L = hunt ? 1.0 : .7, sp = hunt ? 3 : 2;
      b.path((s) => [-.5 - s * L, S(s * 12 - t * TAU * sp) * .08 * s], 22, .012, .006, mix(c2, W, .2), c2, .85, .25);
    },
    // magnetotactic bacterium: a spiral holding a chain of magnet crystals
    magneto(b, P, p, t) {
      const [c1, c2, cW] = P;
      for (let i = 0; i < 44; i++) { const s = i / 43, ph = s * TAU * 2 + t * TAU, dep = C(ph); b.dot(.78 - s * 1.56, S(ph) * .13, .032, c1, .45 + .55 * (dep + 1) / 2); }
      for (let i = 0; i < 12; i++) { const x = -.52 + i * (1.04 / 11); b.dot(x, 0, .028, i % 2 ? c2 : cW, 1); if (i < 11) b.dot(x + .047, 0, .008, cW, .6); }
      for (const e of [1, -1]) b.path((s) => [e * (.78 + s * .35), S(s * 9 - t * TAU * 2) * .04], 9, .01, .006, cW, c1, .7, .2);
    },
    // spirochete: a thin, tightly coiled cell that twists itself forward
    spirochete(b, P, p, t) {
      const [c1, c2, c3] = P;
      for (let i = 0; i < 110; i++) {
        const s = i / 109, x = .95 - s * 1.9; let y = S(s * TAU * 4 + t * TAU) * .1;
        if (s < .07) y += (.07 - s) * 3.2; if (s > .93) y -= (s - .93) * 3.2;
        b.dot(x, y, .02, s < .5 ? mix(c1, c2, s * 2) : mix(c2, c3, (s - .5) * 2), 1);
        if (i % 3 === 0) b.dot(x, y * .6, .011, c2, .3);
      }
    },
    // Thiomargarita: giant pearl-like cells holding sulfur grains
    pearls(b, P) {
      const [cS, cG, cA] = P;
      for (let i = 0; i < 5; i++) {
        const x = .8 - i * .4, y = S(i * .9) * .08, R = .19;
        b.ring(x, y, R, 28, .022, cS, 1); b.ring(x, y, R * .82, 20, .013, mix(cS, cA, .5), .4);
        b.inside((u, v) => u * u + v * v < (R * .7) * (R * .7), 11, .024, cG, .9, R);
        b.d.slice(-11).forEach(d => { d[0] += x; d[1] += y; });
        b.dot(x - R * .35, y - R * .35, .05, W, .3);
        if (i < 4) b.dot(x - .2, (y + S((i + 1) * .9) * .08) / 2, .018, cA, .5);
      }
    },
    // Anabaena: bead threads with nitrogen-fixing heterocysts
    nostoc(b, P, p, t) {
      const [cC, cA, cH] = P;
      for (let i = 0; i < 13; i++) {
        const s = i / 12, x = .95 - s * 1.9, y = S(s * 6 + t * TAU) * .12, het = i % 5 === 3;
        if (het) { b.dot(x, y, .1, cH, 1); b.ring(x, y, .13, 12, .012, mix(cH, W, .4), .7); }
        else b.dot(x, y, .075, mix(cC, cA, (i % 2) * .4), 1);
        b.dot(x, y + .14, .009, cA, .25); b.dot(x, y - .14, .009, cA, .25);
      }
    },
    // Spirulina: a loose spiral thread (cyanobacterium)
    helix(b, P, p, t) {
      const [c1, c2, c3] = P;
      for (let i = 0; i < 62; i++) {
        const s = i / 61, x = .95 - s * 1.9, ph = s * TAU * 3 + t * TAU, d1 = C(ph);
        b.dot(x, S(ph) * .28, .034 * (.8 + .2 * d1), c1, .45 + .55 * (d1 + 1) / 2);
        b.dot(x, S(ph + Math.PI) * .28, .034 * (.8 - .2 * d1), c2, .45 + .55 * (1 - d1) / 2);
        if (i % 4 === 0) b.seg(x, S(ph) * .28, x, S(ph + Math.PI) * .28, 4, .009, .009, c3, c3, .3);
      }
    },
    // Sarcina: packets of eight cells, like tiny cubes
    sarcina(b, P) {
      const [c1, c2, c3] = P, cells = [[-.24, -.24], [.24, -.24], [-.24, .24], [.24, .24]];
      const cell = (x, y, c, a) => { b.ring(x, y, .19, 11, .032, c, a); b.dot(x, y, .075, mix(c, W, .25), a); };
      cells.forEach(([x, y], i) => cell(x + .15, y - .15, i % 2 ? c3 : c2, .45));
      cells.forEach(([x, y], i) => cell(x, y, i % 2 ? c2 : c1, 1));
      b.dust(0, 0, .55, .85, 16, .014, c2, .4);
    },
    // diplococci: round cells that stay in pairs
    pair(b, P) {
      const [c1, c2, c3] = P;
      for (const [x, c] of [[.34, c1], [-.34, c2]]) { b.ring(x, 0, .31, 16, .034, c, 1); b.disk(x, 0, .2, 7, .045, .035, mix(c, W, .35), c, .9); }
      b.ell(0, 0, .82, .5, 0, 40, .016, c3, .45);
    },
    // Haloquadratum: a flat square archaeon with gas vesicles
    square(b, P) {
      const [c1, c2, cW] = P, h = .64;
      for (let s = 0; s < 4; s++) for (let i = 0; i < 16; i++) { const u = -h + i * (2 * h / 16), pts = [[u, -h], [h, u], [-u, h], [-h, -u]][s]; b.dot(pts[0], pts[1], .026, c1, 1); b.dot(pts[0] * .9, pts[1] * .9, .013, c1, .35); }
      for (let i = 0; i < 14; i++) { const x = (b.R() * 2 - 1) * .48, y = (b.R() * 2 - 1) * .48; b.ring(x, y, .05, 6, .01, cW, .8); }
      b.inside((x, y) => Math.abs(x) < .5 && Math.abs(y) < .5, 16, .02, c2, .7, .5);
    },
    // Caulobacter: a crescent with a sticky stalk
    caulo(b, P, p, t) {
      const [c1, c2, cW] = P;
      for (let i = 0; i < 15; i++) { const s = i / 14, x = .45 - s * .9, y = -.22 * S(s * Math.PI); for (const o of [-1, 0, 1]) b.dot(x, y + o * .085, .03, mix(c1, c2, s), o ? .8 : 1); }
      b.path((s) => [-.45 - s * .62, S(s * 4 + t * TAU) * .05 * s], 16, .012, .009, cW, cW, .85, .6);
      b.disk(-1.08, S(4 + t * TAU) * .05, .05, 5, .025, .02, c2, c2, .9);
      b.path((s) => [.45 + s * .36, S(s * 10 - t * TAU * 2) * .04], 8, .01, .006, c1, cW, .7, .25);
    },
    // Myxococcus fruiting body: a stalk topped by a head of spores
    fruiting(b, P) {
      const [cH, cS, cP] = P;
      b.dust(-1.0, 0, 0, .24, 22, .012, cS, .5);
      b.path((s) => [-1.0 + s * .8, S(s * 3) * .05], 14, .042, .03, cS, mix(cS, cH, .5), 1);
      b.dust(.25, 0, .48, .72, 40, .012, cP, .45);
      b.ring(.25, 0, .5, 44, .012, cP, .7);
      b.disk(.25, 0, .42, 95, .028, .024, mix(cH, W, .3), cH, 1);
    },
    // Paramecium: a slipper covered in beating cilia
    slipper(b, P, p, t) {
      const [cB, cV, cW] = P, n = 74;
      const pt = (th) => { const g = 1 - .16 * Math.exp(-Math.pow(th - 1.9, 2) * 6); return [C(th) * .95, S(th) * .42 * g * (1 - .1 * C(th))]; };
      for (let i = 0; i < n; i++) {
        const th = i / n * TAU, [x, y] = pt(th), [x2, y2] = pt(th + .01), tx = x2 - x, ty = y2 - y, L = Math.hypot(tx, ty), nx = ty / L, ny = -tx / L;
        b.dot(x, y, .022, cB, 1);
        const tilt = .55 * S(i * .35 - t * TAU), cx = nx * C(tilt) - ny * S(tilt) * .3, cy = ny * C(tilt) + nx * S(tilt) * .3;
        b.dot(x + cx * .05, y + cy * .05, .009, cW, .55); b.dot(x + cx * .09, y + cy * .09, .007, cW, .35);
      }
      b.disk(.05, .02, .14, 18, .02, .018, mix(cB, W, .4), cB, .7); b.dot(.18, .06, .03, cW, .8);
      for (const sx of [.55, -.55]) { b.dot(sx, 0, .045, cV, 1); for (let r = 0; r < 6; r++) { const a = r / 6 * TAU; b.seg(sx + C(a) * .05, S(a) * .05, sx + C(a) * .13, S(a) * .13, 3, .009, .006, cV, cV, .7, .3); } }
      for (let i = 0; i < 6; i++) b.ring((b.R() - .5) * 1.0, (b.R() - .5) * .4, .045, 7, .009, cV, .6);
      b.path((s) => [.75 - s * .7, -.33 + s * .25], 8, .01, .01, cW, cW, .5);
    },
    // Euglena: green spindle with a red eyespot and a front flagellum
    euglena(b, P, p, t) {
      const [cB, cE, cF, cG] = P;
      for (let i = 0; i < 52; i++) { const th = i / 52 * TAU, x = C(th) * .75, y = S(th) * .3 * (.72 + .28 * C(th)); b.dot(x, y, .022, cB, 1); }
      for (let k = 0; k < 7; k++) b.path((s) => [-.6 + s * 1.2 + k * .02, (-.22 + s * .44) * (.72 + .28 * C(Math.PI * (1 - s)))], 8, .008, .008, cB, cB, .3);
      for (let i = 0; i < 11; i++) { const x = -.45 + i * .085, y = (b.R() - .5) * .3; b.seg(x - .03, y - .015, x + .03, y + .015, 3, .02, .02, cG, cG, .85); }
      b.dot(.55, -.08, .055, cE, 1, 2); b.ring(.62, .03, .05, 7, .01, cF, .7);
      b.path((s) => [.75 + s * .72, S(s * 9 - t * TAU * 2) * .09 * s], 24, .012, .006, cF, mix(cF, W, .5), .9, .3);
    },
    // amoeba: flows into its pseudopods
    amoeba(b, P, p, t) {
      const [cR, cI, cN] = P, ph = [0, 1.3, 2.6, 3.9, 5.2].map((v, i) => v + (i % 2 ? .3 : -.2));
      const rad = (th) => { let r = .62; ph.forEach((pp, k) => { const c = Math.max(0, C(th - pp)); r += .24 * Math.pow(c, 6) * (.55 + .45 * S(t * TAU + k * 1.4)); }); return r; };
      for (let i = 0; i < 92; i++) { const th = i / 92 * TAU, r = rad(th); b.dot(C(th) * r, S(th) * r, .02, cR, .95); b.dot(C(th) * r * .88, S(th) * r * .88, .012, cR, .35); }
      b.inside((x, y) => { const th = Math.atan2(y, x); return Math.hypot(x, y) < rad(th) * .78; }, 64, .011, cI, .65);
      b.disk(-.1, .05, .13, 15, .026, .02, mix(cN, W, .3), cN, 1);
      b.ring(.25, -.2, .06, 8, .01, cI, .7); b.ring(-.3, -.25, .05, 7, .01, cN, .6);
    },
    // Stentor: a striped trumpet with a crown of cilia and a beaded nucleus
    trumpet(b, P, p, t) {
      const [c1, c2, cA] = P, hw = (x) => .06 + .55 * Math.pow((x + 1) / 1.55, 2.1);
      for (let i = 0; i <= 24; i++) { const x = -1 + i / 24 * 1.55, c = mix(c1, c2, i / 24); b.dot(x, hw(x), .036, c, 1); b.dot(x, -hw(x), .036, c, 1); }
      for (const f of [-.55, 0, .55]) for (let i = 2; i <= 16; i++) { const x = -1 + i / 16 * 1.45; b.dot(x, hw(x) * f, .022, f ? c2 : c1, .55); }
      b.ell(.56, 0, .12, .64, 0, 24, .032, cA, 1);
      b.ell(.6, 0, .2, .76, 0, 26, .018, c2, .9, t * TAU, t * TAU + TAU);
      for (let i = 0; i < 5; i++) b.dot(-.35 + i * .13, S(i * 1.2) * .05, .045, cA, .95);
      b.dot(-1.05, 0, .045, cA, .9);
    },
    // Vorticella: a bell on a spring-like stalk
    bell(b, P, p, t) {
      const [cB, cS, cW] = P, k = .55 + .45 * S(t * TAU);
      for (let i = 0; i <= 30; i++) { const a = Math.PI / 2 + i / 30 * Math.PI; b.dot(.42 + C(a) * .38, S(a) * .38, .026, cB, 1); }
      b.seg(.42, -.38, .62, -.48, 4, .022, .018, cB, cB, 1); b.seg(.42, .38, .62, .48, 4, .022, .018, cB, cB, 1);
      b.ell(.6, 0, .07, .46, 0, 30, .01, cW, .9, t * TAU * 2, t * TAU * 2 + TAU);
      b.path((s) => [.38 + C(Math.PI / 2 + s * Math.PI) * .2, S(Math.PI / 2 + s * Math.PI) * .2], 10, .024, .024, cS, cS, .9);
      b.ring(.3, .15, .04, 6, .009, cW, .6);
      const L = .45 + .62 * k;
      b.path((s) => [.04 - s * L, S(s * TAU * 5) * .06 * (1.2 - k)], 32, .012, .012, cS, cW, .85, .6);
    },
    // Didinium: a barrel-shaped hunter with two belts of cilia and a snout
    barrel(b, P, p, t) {
      const [c1, c2, cA] = P;
      b.ell(-.05, 0, .55, .48, 0, 48, .026, c1, 1);
      b.inside((x, y) => ((x + .05) / .5) ** 2 + (y / .43) ** 2 < 1, 30, .011, c2, .5);
      for (const bx of [.22, -.3]) { b.ell(bx, 0, .05, .47, 0, 24, .016, cA, 1); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, w = .04 * S(i * .7 - t * TAU * 2); b.dot(bx + w, S(a) * .52, .008, cA, .7); } }
      b.seg(.5, 0, .8, 0, 6, .03, .014, c2, mix(c2, W, .5), 1);
    },
    // rotifer: a crown of cilia that looks like two spinning wheels
    rotifer(b, P, p, t) {
      const [c1, c2, c3] = P;
      for (let i = 0; i <= 26; i++) { const x = .45 - i / 26 * 1.05, w = .28 * (1 - Math.pow((i / 26 - .35), 2) * 1.1); b.dot(x, w, .022, c1, 1); b.dot(x, -w, .022, c1, 1); }
      for (const x of [.2, -.1, -.4]) b.seg(x, -.25, x, .25, 7, .01, .01, c1, c1, .35);
      for (let i = 0; i < 5; i++) b.dot(-.62 - i * .08, 0, .035 - i * .003, c2, 1);
      b.dot(-1.0, .05, .018, c2, .9); b.dot(-1.0, -.05, .018, c2, .9);
      for (const [sy, dir] of [[.2, 1], [-.2, -1]]) { b.ring(.68, sy, .17, 16, .018, c3, 1); b.ring(.68, sy, .22, 20, .01, mix(c3, W, .4), .9, dir * t * 20 / 1); }
      b.disk(.2, 0, .07, 8, .022, .018, c2, c2, .9);
    },
    // tardigrade (water bear): eight stubby clawed legs
    tardigrade(b, P, p, t) {
      const [c1, c2, c3] = P;
      b.ell(0, 0, .8, .42, 0, 54, .026, c1, 1);
      for (const x of [-.45, -.15, .15, .45]) b.ell(x, 0, .04, .4, 0, 9, .01, c2, .4, -Math.PI / 2, Math.PI / 2);
      b.dot(.62, .1, .025, c3, 1); b.dot(.62, -.1, .025, c3, 1); b.dot(.84, 0, .03, c2, .9);
      [.45, .15, -.15, -.45].forEach((x, i) => { for (const sd of [1, -1]) { const st = .06 * S(t * TAU + i * Math.PI / 2 + (sd > 0 ? 0 : Math.PI)); b.seg(x, sd * .42, x + st, sd * .64, 3, .045, .035, c2, c2, 1); for (let c = -1; c <= 1; c++) b.dot(x + st + c * .03, sd * .7, .01, c3, .9); } });
    },
    // comb jelly: eight rows of beating plates that scatter light into rainbows
    ctenophore(b, P, p, t) {
      const [cB, cW, cT] = P;
      b.dot(0, 0, .5, cB, .1, 3);
      b.ell(0, 0, .72, .5, 0, 54, .016, cB, .55);
      [-1, -.66, -.33, -.1, .1, .33, .66, 1].forEach((k, row) => {
        for (let i = 0; i < 15; i++) { const s = (i + .5) / 15, x = .72 - s * 1.44, y = .5 * S(Math.PI * s) * k * .95; b.dot(x, y, .028, hsl(s * 300 + row * 45 + t * 360, 100, 64), 1); }
      });
      for (const sd of [1, -1]) b.path((s) => [-.3 - s * 1.05, sd * (.38 + s * .25) + S(s * 6 + t * TAU) * .05], 22, .01, .006, cT, cT, .8, .3);
      for (const sd of [1, -1]) for (let k = 3; k < 22; k += 3) { const s = k / 21, x = -.3 - s * 1.05, y = sd * (.38 + s * .25); b.seg(x, y, x - .05, y + sd * .09, 3, .007, .005, cT, cT, .5, .2); }
      b.dot(.72, 0, .03, cW, 1); b.dot(-.72, 0, .03, cW, .8);
    },
    // jellyfish: Aequorea's green fluorescent rim (GFP); Obelia's saucer of tentacles
    jelly(b, P, p, t) {
      const [cR, cB, cW] = P, pulse = 1 - .1 * S(t * TAU);
      if (p.saucer) {
        // Obelia medusa seen from above: a saucer fringed with short tentacles
        const R = .5 * pulse;
        b.ring(0, 0, R, 30, .034, cR, 1); b.ring(0, 0, R * .62, 18, .026, cB, .8);
        for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + .4; b.seg(C(a) * .1, S(a) * .1, C(a) * R * .9, S(a) * R * .9, 5, .024, .024, cW, cB, .9); b.dot(C(a) * R * .62, S(a) * R * .62, .045, cW, 1); }
        for (let k = 0; k < 28; k++) { const a = k / 28 * TAU, w = S(t * TAU + k) * .08; b.path((s) => { const d = R + .05 + s * .38; return [C(a + w * s) * d, S(a + w * s) * d]; }, 4, .022, .014, cB, cW, .9, .4); }
        b.disk(0, 0, .09, 5, .04, .035, W, cW, 1);
        return;
      }
      // Aequorea seen from the side: a glassy bell swimming forward, a green fluorescent rim, trailing tentacles
      const R = .6, sx = .9 * pulse, cx = .15;
      for (const [f, r, a] of [[1, .036, 1], [.74, .026, .55], [.48, .022, .35]]) for (let i = 0; i <= 24; i++) { const ang = -Math.PI / 2 + i / 24 * Math.PI; b.dot(cx + C(ang) * R * sx * f, S(ang) * R * f, r, f === 1 ? cB : mix(cB, cW, .5), a); }
      for (let i = 0; i <= 14; i++) { const y = -R + i / 14 * 2 * R; b.dot(cx, y, .042, cR, 1, 1.8); }
      for (let q = 0; q < 9; q++) { const y0 = -R * .9 + q / 8 * R * 1.8, L = .75 + (q % 3) * .2; b.path((s) => [cx - .05 - s * L, y0 * (1 + s * .25) + S(s * 6 + q + t * TAU) * .07 * s], 10, .026, .014, cR, cW, .95, .35); }
      b.path((s) => [cx - .05 - s * .5, S(s * 4 + t * TAU) * .05], 6, .05, .03, cW, cB, 1);
    },
    // Noctiluca: a glassy sphere that flashes blue when disturbed
    noctiluca(b, P, p, t) {
      const [c1, c2, cW] = P, nx = .35, ny = -.1;
      b.ring(0, 0, 1, 98, .014, c1, .85); b.ring(0, 0, .96, 90, .01, c1, .35);
      for (let k = 0; k < 18; k++) { const a = b.R() * TAU, ex = C(a) * .92, ey = S(a) * .92; b.path((s) => [nx + (ex - nx) * s + S(s * 6 + k) * .04, ny + (ey - ny) * s], 12, .009, .007, c2, c2, .55, .25); }
      b.disk(nx, ny, .1, 12, .024, .02, cW, c1, 1);
      b.path((s) => [.95 + s * .22, .1 + s * s * .3 + S(t * TAU) * .04 * s], 8, .04, .02, c1, c2, 1);
      for (let k = 0; k < 14; k++) { const a = k * 2.4, d = .2 + (k * 37 % 10) / 14, f = Math.pow(Math.max(0, S(t * TAU + k * 1.7)), 4); if (f > .05) b.dot(C(a) * d, S(a) * d, .035, cW, f, 2); }
    },
    // Pyrocystis: a drifting crescent full of light-making scintillons
    crescent(b, P, p, t) {
      const [c1, c2, c3] = P, inC = (x, y) => x * x + y * y < .78 && (x - .42) * (x - .42) + y * y > .53;
      for (let i = 0; i <= 34; i++) { const a = Math.PI - 2.05 + i / 34 * 4.1; b.dot(C(a) * .89, S(a) * .89, .036, c1, 1); }
      for (let i = 0; i <= 24; i++) { const a = Math.PI - 1.6 + i / 24 * 3.2; b.dot(.42 + C(a) * .71, S(a) * .71, .03, c2, .9); }
      b.inside(inC, 44, .03, mix(c1, c2, .5), .7, .95);
      for (let k = 0; k < 16; k++) { const a = Math.PI - 1.2 + (k * .157) % 2.4, d = .8 - (k * 13 % 7) / 70, f = .25 + .75 * Math.pow(Math.max(0, S(t * TAU + k * 1.3)), 3); b.dot(C(a) * d, S(a) * d, .042, c3, f, 1.6); }
    },
    // Ceratium: an armoured dinoflagellate stretched into horns
    horns(b, P) {
      const [c1, c2, cW] = P;
      b.disk(0, 0, .3, 14, .05, .04, mix(c1, W, .2), c1, 1);
      b.ring(0, 0, .36, 16, .03, c2, .8);
      b.seg(.38, 0, 1.2, 0, 12, .04, .02, c1, c2, 1); b.dot(1.25, 0, .035, cW, 1);
      b.path((s) => [-.25 - s * .8, .2 + s * .5 + s * s * .1], 12, .04, .02, c1, c2, 1); b.dot(-1.08, .82, .035, cW, 1);
      b.path((s) => [-.25 - s * .55, -.2 - s * .32], 9, .04, .02, c1, c2, 1); b.dot(-.83, -.54, .035, cW, 1);
    },
    // radiolarian: glassy lattice shells with spines
    radiolarian(b, P) {
      const [cW, c2, c3] = P;
      b.disk(0, 0, .3, 44, .03, .026, mix(c2, W, .3), c2, .95);
      b.ring(0, 0, .55, 36, .02, cW, 1);
      for (let i = 0; i < 36; i += 2) { const a = i / 36 * TAU; b.seg(C(a) * .58, S(a) * .58, C(a) * .82, S(a) * .82, 4, .009, .009, cW, cW, .6); }
      b.ring(0, 0, .85, 54, .018, cW, .95, .5);
      for (let k = 0; k < 12; k++) { const a = k / 12 * TAU + .13; b.seg(C(a) * .3, S(a) * .3, C(a) * 1.18, S(a) * 1.18, 18, .016, .008, cW, cW, 1, .7); b.dot(C(a) * 1.18, S(a) * 1.18, .022, c3, 1); }
    },
    // acantharian: twenty strontium-sulfate spines in a precise pattern
    acantharian(b, P) {
      const [c1, cW, c2] = P;
      for (let k = 0; k < 20; k++) {
        const a = k / 20 * TAU + (k % 2) * .08, L = .55 + .6 * Math.abs(C(k * 2.39996));
        b.seg(0, 0, C(a) * L, S(a) * L, 14, .025, .008, cW, c1, 1, .8);
        const m = L * .55, px = -S(a) * .045, py = C(a) * .045;
        b.dot(C(a) * m + px, S(a) * m + py, .014, c2, .9); b.dot(C(a) * m - px, S(a) * m - py, .014, c2, .9);
      }
      b.ring(0, 0, .25, 22, .01, c2, .6);
      b.disk(0, 0, .18, 26, .032, .026, W, c1, 1);
    },
    // coccolithophore: a cell armoured with chalk plates
    coccolith(b, P) {
      const [cW, c2, c3] = P;
      b.disk(0, 0, .55, 50, .02, .018, c3, c3, .35);
      for (let i = 0; i < 16; i++) {
        const a = i * 2.39996, f = Math.sqrt((i + .5) / 16) * .78, x = C(a) * f, y = S(a) * f, rot = a + Math.PI / 2;
        b.ell(x, y, .2, .13, rot, 13, .017, cW, .95); b.ell(x, y, .1, .06, rot, 7, .011, c2, .7); b.dot(x, y, .018, cW, .8);
      }
      b.ring(0, 0, .95, 64, .01, cW, .35);
    },
    // centric diatom: a glass wheel with rows of pores
    centric(b, P) {
      const [cC, cR, cW] = P;
      b.ring(0, 0, .95, 64, .016, cW, .9);
      for (let k = 0; k < 36; k++) { const a = k / 36 * TAU; b.seg(C(a) * .4, S(a) * .4, C(a) * .9, S(a) * .9, 7, .009, .009, cW, cW, .5); }
      b.ring(0, 0, .62, 24, .055, cR, 1);
      b.disk(0, 0, .3, 38, .05, .042, mix(cC, W, .35), cC, 1);
      b.path((s) => { const a = s * TAU * 1.25, r = 1.02 + s * .22; return [C(a) * r, S(a) * r]; }, 34, .014, .006, mix(cC, cW, .5), cC, .75, .25);
    },
    // pennate diatom (Navicula): a glass boat that glides on slime
    pennate(b, P) {
      const [c1, c2, c3] = P;
      for (let i = 0; i < 58; i++) { const th = i / 58 * TAU, sy = S(th); b.dot(C(th) * 1.0, .3 * sy * Math.pow(Math.abs(sy), .3), .02, c1, 1); }
      b.seg(-.85, 0, -.08, 0, 10, .01, .01, c3, c3, .7); b.seg(.08, 0, .85, 0, 10, .01, .01, c3, c3, .7);
      b.dot(0, 0, .05, c2, 1); b.dot(.88, 0, .025, c2, .9); b.dot(-.88, 0, .025, c2, .9);
      for (let x = -.75; x <= .76; x += .1) { const hw = .26 * Math.sqrt(Math.max(0, 1 - x * x)); for (const sd of [1, -1]) b.seg(x, sd * .05, x, sd * hw, 3, .008, .008, c2, c2, .45); }
      b.seg(-.6, .15, .6, .15, 10, .016, .016, c2, c2, .5); b.seg(-.6, -.15, .6, -.15, 10, .016, .016, c2, c2, .5);
    },
    // Asterionella: rod-shaped diatoms joined at their tips into a star
    asterion(b, P) {
      const [c1, c2, c3] = P;
      for (let k = 0; k < 8; k++) {
        const a = k / 8 * TAU;
        b.seg(C(a) * .12, S(a) * .12, C(a) * .95, S(a) * .95, 17, .026, .022, c1, c1, 1);
        b.disk(C(a) * .14, S(a) * .14, .05, 4, .03, .025, c2, c2, 1);
        b.dot(C(a) * .96, S(a) * .96, .03, c3, 1);
        for (let j = 3; j < 16; j += 3) { const d = .12 + j / 16 * .83; b.dot(C(a) * d, S(a) * d, .02, c2, .7); }
      }
      b.dot(0, 0, .06, c3, .8, 2);
    },
    // Pediastrum: a flat star-edged plate of algal cells
    pediastrum(b, P) {
      const [c1, c2, c3] = P;
      const cell = (x, y, r, c) => { b.ring(x, y, r, 8, .014, c, .9); b.dot(x, y, .03, c, 1); };
      cell(0, 0, .1, c2);
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; cell(C(a) * .28, S(a) * .28, .12, mix(c2, c1, .3)); }
      for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * TAU; cell(C(a) * .56, S(a) * .56, .12, mix(c2, c1, .65)); }
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; cell(C(a) * .84, S(a) * .84, .13, c1); for (const sd of [-.12, .12]) b.seg(C(a + sd) * .9, S(a + sd) * .9, C(a + sd) * 1.06, S(a + sd) * 1.06, 3, .012, .008, c3, c3, .9); }
    },
    // Micrasterias: one cell made of two lacy mirror halves
    desmid(b, P) {
      const [c1, c2, cW] = P;
      for (const sd of [1, -1]) {
        for (let i = 0; i <= 64; i++) {
          const th = -Math.PI / 2 + .12 + i / 64 * (Math.PI - .24), lob = .82 + .18 * Math.pow(Math.abs(C(5 * th)), .6), notch = 1 - .7 * Math.exp(-Math.pow((Math.abs(th) - Math.PI / 2) * 8, 2));
          const r = .86 * lob * notch; b.dot(sd * (.07 + C(th) * r), S(th) * r, .02, c1, 1);
        }
        b.inside((x, y) => x * sd > .1 && x * x + y * y < .42, 40, .012, c2, .45);
      }
      b.dot(0, 0, .04, cW, .9); b.seg(0, -.2, 0, .2, 5, .012, .012, cW, cW, .5);
    },
    // Gonium: a flat plate of sixteen cells that row together
    gonium(b, P, p, t) {
      const [c1, c2, c3] = P, pos = [[-.18, -.18], [.18, -.18], [-.18, .18], [.18, .18]];
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + .26; pos.push([C(a) * .54, S(a) * .54]); }
      b.ell(0, 0, .8, .8, Math.PI / 4, 40, .01, c2, .25);
      pos.forEach(([x, y], i) => {
        b.dot(x, y, .12, c1, 1); b.dot(x, y, .04, c3, .9); b.dot(x + .05, y - .05, .015, c2, .9);
        if (i >= 4) { const a = Math.atan2(y, x); for (const sd of [-.25, .25]) b.path((s) => [x + C(a + sd) * (.12 + s * .2) + S(s * 8 - t * TAU * 2) * .02, y + S(a + sd) * (.12 + s * .2)], 4, .008, .005, c2, c2, .6, .25); }
      });
    },
    // Pandorina: a tight ball of sixteen cells in clear jelly
    pandorina(b, P) {
      const [c1, c2, c3] = P;
      b.ring(0, 0, .84, 40, .02, c2, .5);
      for (let i = 0; i < 16; i++) { const a = i * 2.39996, f = Math.sqrt((i + .5) / 16) * .56, x = C(a) * f, y = S(a) * f, c = i % 2 ? mix(c1, c2, .4) : c1; b.dot(x, y, .062, mix(c, W, .2), 1); b.ring(x, y, .1, 6, .022, c, .75, i * .3); if (i % 4 === 1) b.dot(x + .08, y, .02, c3, 1); }
    },
    // Synura: pear-shaped golden cells joined at their tips
    synura(b, P) {
      const [c1, c2, c3] = P;
      for (let k = 0; k < 14; k++) {
        const a = k / 14 * TAU + (k % 2) * .1;
        [[.14, .03], [.3, .045], [.46, .06], [.62, .07]].forEach(([d, r], j) => b.dot(C(a) * d, S(a) * d, r, mix(c1, c2, j / 3), 1));
        for (const sd of [-.28, .28]) b.seg(C(a) * .68, S(a) * .68, C(a + sd * .4) * .95, S(a + sd * .4) * .95, 4, .009, .006, c3, c3, .7, .3);
      }
      b.disk(0, 0, .08, 6, .02, .02, c2, c2, .9);
    },
    // Trichodesmium: a floating tuft of threads
    tuft(b, P, p, t) {
      const [c1, c2, c3] = P;
      for (let i = 0; i < 7; i++) {
        const yi = (i - 3) * .075, f = (x) => yi * (1 + 2.6 * x * x) + S(x * 3 + i) * .025 + S(t * TAU + i) * .035 * Math.abs(x);
        b.path((s) => { const x = .92 - s * 1.84; return [x, f(x)]; }, 24, .032, .032, mix(c1, c2, i / 6), mix(c2, c1, i / 6), 1);
        b.dot(.99, f(.99), .042, c3, 1); b.dot(-.99, f(-.99), .042, c3, 1);
      }
    }
  };

  // spin: radially symmetric species turn slowly on their own; others face their heading
  const META = {
    volvox: { spin: .12 }, rosette: { spin: .08 }, coral: {}, heliozoa: { spin: .05 }, chain: { anim: 1 }, tentacle: { anim: 1, spin: .04, dense: 1 }, spiral: { spin: .25 }, girdle: { spin: .3 }, grape: { spin: .05, dense: 1 },
    corkscrew: { anim: 1 }, bacillus: { anim: 1 }, vibrio: { anim: 1 }, magneto: { anim: 1 }, spirochete: { anim: 1 }, pearls: { dense: 1 }, nostoc: { anim: 1 }, helix: { anim: 1 }, sarcina: { spin: .06 }, pair: {}, square: { spin: .03 },
    caulo: { anim: 1 }, fruiting: {}, slipper: { anim: 1 }, euglena: { anim: 1 }, amoeba: { anim: 1 }, trumpet: { anim: 1 }, bell: { anim: 1 }, barrel: { anim: 1 }, rotifer: { anim: 1 }, tardigrade: { anim: 1 },
    ctenophore: { anim: 1 }, jelly: { anim: 1 }, noctiluca: { anim: 1, spin: .03 }, crescent: { anim: 1 }, horns: {}, radiolarian: { spin: .05 }, acantharian: { spin: .07 }, coccolith: { spin: .05 }, centric: { spin: .1 },
    pennate: {}, asterion: { spin: .06 }, pediastrum: { spin: .05 }, desmid: {}, gonium: { anim: 1, spin: .1 }, pandorina: { spin: .15 }, synura: { spin: .12 }, tuft: { anim: 1 }
  };
  const FRAMES = 4;

  // ---------- looks ----------
  // neon: the species' own colours. abyss: bioluminescent blues. prism shares neon bodies.
  function palette(sp, look) {
    const base = sp.colors.map(k => COL[k] || k);
    if (look !== 'abyss') return base;
    return base.map((c, i) => { const L = luminance(c); return mix(mix('#1E5BFF', '#2EE6FF', Math.min(1, L * 1.25 + i * .12)), '#E8FFFF', Math.max(0, L - .72) * 2.2); });
  }

  // Bead pass: every body is turned into separate glowing pearls, like the reference photo.
  // Thin beads are fattened a little, then beads that would touch a brighter neighbour are dropped,
  // so lines become strings of distinct beads instead of solid strokes. Soft glow dots are kept as they are.
  const SPACE = 1.32, CELL = .1, RMAX = .14;
  function beadify(list) {
    const soft = [], hard = [];
    for (let i = 0; i < list.length; i++) { const d = list[i]; ((d[4] < .35 && d[2] > .12) || d[5] > 1.5 ? soft : hard).push(i); }
    hard.sort((a, b) => (list[b][2] * Math.max(.3, list[b][4]) - list[a][2] * Math.max(.3, list[a][4])) || a - b);
    const H = new Map(), kept = new Set(soft), out = new Map();
    for (const i of hard) {
      const d = list[i], x = d[0], y = d[1]; let r = d[2]; if (r < .05) r = r * .8 + .012;
      const gx = Math.floor(x / CELL), gy = Math.floor(y / CELL), reach = Math.ceil((r + RMAX) * SPACE / CELL);
      let ok = true;
      for (let u = -reach; u <= reach && ok; u++) for (let v = -reach; v <= reach && ok; v++) {
        const L = H.get((gx + u) * 4096 + gy + v); if (!L) continue;
        for (const k of L) { const dx = k[0] - x, dy = k[1] - y, m = (k[2] + r) * SPACE; if (dx * dx + dy * dy < m * m) { ok = false; break; } }
      }
      if (!ok) continue;
      const nd = [x, y, r, d[3], d[4], d[5]], key = gx * 4096 + gy;
      (H.get(key) || H.set(key, []).get(key)).push(nd); kept.add(i); out.set(i, nd);
    }
    const res = []; for (let i = 0; i < list.length; i++) if (kept.has(i)) res.push(out.get(i) || list[i]);
    return res;
  }

  const shapeCache = new Map();
  function dots(sp, t, look) {
    const fam = F[sp.family], meta = META[sp.family] || {};
    const tt = meta.anim ? ((t % 1) + 1) % 1 : 0;
    const key = sp.id + ':' + (look || 'neon') + ':' + (meta.anim ? Math.round(tt * 1000) : 0);
    if (!meta.anim || Math.round(tt * FRAMES) === tt * FRAMES) { const c = shapeCache.get(key); if (c) return c; }
    const b = Builder(9001 + sp.id * 7919);
    fam(b, palette(sp, look), sp.p || {}, tt);
    const out = meta.dense ? b.d : beadify(b.d);
    if (!meta.anim || Math.round(tt * FRAMES) === tt * FRAMES) shapeCache.set(key, out);
    return out;
  }

  // ---------- glow sprites ----------
  const beadS = new Map(), glowS = new Map(), auraS = new Map();
  function canvas(n) { const c = document.createElement('canvas'); c.width = c.height = n; return c; }
  function bead(color) {
    let c = beadS.get(color); if (c) return c;
    c = canvas(64); const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, mix(color, '#ffffff', .8)); gr.addColorStop(.2, mix(color, '#ffffff', .3)); gr.addColorStop(.38, color);
    gr.addColorStop(.43, color + 'B3'); gr.addColorStop(.56, color + '33'); gr.addColorStop(.8, color + '0D'); gr.addColorStop(1, color + '00');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); beadS.set(color, c); return c;
  }
  function glow(color) {
    let c = glowS.get(color); if (c) return c;
    c = canvas(64); const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, color + 'E6'); gr.addColorStop(.3, color + '59'); gr.addColorStop(.6, color + '1A'); gr.addColorStop(1, color + '00');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); glowS.set(color, c); return c;
  }
  function aura(color) {
    let c = auraS.get(color); if (c) return c;
    c = canvas(128); const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, color + '80'); gr.addColorStop(.25, color + '40'); gr.addColorStop(.55, color + '14'); gr.addColorStop(1, color + '00');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128); auraS.set(color, c); return c;
  }

  // draw a dot list centred at (x,y); scale = pixels per unit; glowPass adds soft light
  function drawDots(ctx, list, x, y, scale, rot, alpha, glowPass) {
    const cs = Math.cos(rot), sn = Math.sin(rot);
    if (glowPass) for (let i = 0; i < list.length; i++) {
      const d = list[i]; if (d[4] * d[5] < .25) continue;
      const s = Math.max(5, d[2] * scale * 8.5), px = x + (d[0] * cs - d[1] * sn) * scale, py = y + (d[0] * sn + d[1] * cs) * scale;
      ctx.globalAlpha = Math.min(1, alpha * d[4] * .085 * d[5]); ctx.drawImage(glow(d[3]), px - s / 2, py - s / 2, s, s);
    }
    for (let i = 0; i < list.length; i++) {
      const d = list[i], s = Math.max(1.4, d[2] * scale * 4.8), px = x + (d[0] * cs - d[1] * sn) * scale, py = y + (d[0] * sn + d[1] * cs) * scale;
      ctx.globalAlpha = Math.min(1, alpha * d[4]); ctx.drawImage(bead(d[3]), px - s / 2, py - s / 2, s, s);
    }
  }

  // ---------- sprite cache: each species pre-drawn once per animation frame ----------
  const RS = 56, EXT = 1.5, PAD = 18, SIZE = Math.ceil((RS * EXT + PAD) * 2);
  const sprites = new Map();
  function spriteKey(sp, f, look) { return sp.id + ':' + f + ':' + (look === 'abyss' ? 'a' : 'n'); }
  function buildSprite(sp, f, look) {
    const c = canvas(SIZE), g = c.getContext('2d'); g.globalCompositeOperation = 'lighter';
    drawDots(g, dots(sp, f / FRAMES, look), SIZE / 2, SIZE / 2, RS, 0, 1, true);
    sprites.set(spriteKey(sp, f, look), c); return c;
  }
  function sprite(sp, f, look) { return sprites.get(spriteKey(sp, f, look)) || buildSprite(sp, f, look); }
  function framesOf(sp) { return (META[sp.family] || {}).anim ? FRAMES : 1; }
  function hasSprites(sp, look) { for (let f = 0; f < framesOf(sp); f++) if (!sprites.has(spriteKey(sp, f, look))) return false; return true; }
  // build sprites for a list of species a little at a time; onProgress(0..1); resolves when done
  function prepare(list, look, onProgress) {
    const jobs = []; for (const sp of list) for (let f = 0; f < framesOf(sp); f++) if (!sprites.has(spriteKey(sp, f, look))) jobs.push([sp, f]);
    const total = jobs.length || 1; let done = 0;
    return new Promise((res) => {
      const work = () => { const t0 = performance.now(); while (jobs.length && performance.now() - t0 < 14) { const [sp, f] = jobs.shift(); buildSprite(sp, f, look); done++; } if (onProgress) onProgress(done / total); if (jobs.length) requestAnimationFrame(work); else res(); };
      work();
    });
  }
  function clearLook(look) { for (const k of [...sprites.keys()]) if (k.endsWith(look === 'abyss' ? ':a' : ':n')) sprites.delete(k); }

  // draw a creature. R = on-screen radius in device pixels; t = animation phase (0..1)
  function drawCreature(ctx, sp, x, y, R, rot, t, alpha, look) {
    if (R > RS * 1.2) { drawDots(ctx, dots(sp, (META[sp.family] || {}).anim ? t : 0, look), x, y, R, rot, alpha, true); return; }
    const fr = framesOf(sp), f = fr > 1 ? Math.floor((((t % 1) + 1) % 1) * fr) % fr : 0, img = sprite(sp, f, look), k = R / RS, s = SIZE * k;
    ctx.globalAlpha = alpha;
    if (rot) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.drawImage(img, -s / 2, -s / 2, s, s); ctx.restore(); }
    else ctx.drawImage(img, x - s / 2, y - s / 2, s, s);
  }

  // a canvas element showing one species (for menus, cards and the Creature Book)
  function thumb(sp, px, look, withAura) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2), c = document.createElement('canvas');
    c.width = c.height = Math.round(px * dpr); c.style.width = c.style.height = px + 'px';
    const g = c.getContext('2d'); g.globalCompositeOperation = 'lighter';
    const R = px * dpr * .3, P = palette(sp, look);
    if (withAura !== false) { g.globalAlpha = .55; const a = Math.min(R * 4.2, c.width); g.drawImage(aura(P[0]), c.width / 2 - a / 2, c.height / 2 - a / 2, a, a); }
    const upright = ['coral', 'fruiting'].includes(sp.family);
    drawDots(g, dots(sp, 0, look), c.width / 2, c.height / 2, R, upright ? -Math.PI / 2 : -.35, 1, true);
    return c;
  }

  root.Art = { COL, F, META, FRAMES, RS, mix, hsl, palette, dots, drawDots, sprite, prepare, hasSprites, clearLook, drawCreature, thumb, aura, bead, glow, framesOf };
})(typeof window !== 'undefined' ? window : globalThis);
