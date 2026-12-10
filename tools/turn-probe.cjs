// Probe: given food on the left vs right (all else equal), does the brain turn toward it?
const E = require('../src/engine.cjs'); const { World } = E;
const DAYS = 30, seeds = [101, 202, 303, 404, 505];
function towardScore(g) {
  const h = new Float64Array(6), y = new Float64Array(3); let toward = 0, n = 0;
  for (const prox of [0.2, 0.5, 0.8]) for (const ang of [0.15, 0.35, 0.6]) for (const en of [0.3, 0.6]) {
    const base = [prox, 0, 0, 0, 0, en, 0, 0.5, 0];
    const L = base.slice(); L[1] = -ang; E.forward(g.w, 6, L, h, y); const tl = y[0];
    const R = base.slice(); R[1] = ang; E.forward(g.w, 6, R, h, y); const tr = y[0];
    n++; if (tr - tl > 0.05) toward++;            // turns more to the right when food is on the right
  }
  return toward / n;
}
for (const s of seeds) {
  const w = new World({ seed: s, startSpecies: [1, 10, 22] }); const a = w.orgs.map(o => towardScore(o.genome));
  w.run(DAYS * 600); const b = w.orgs.map(o => towardScore(o.genome));
  const m = x => (x.reduce((p, q) => p + q, 0) / x.length).toFixed(2);
  const share = x => (x.filter(v => v > 0.8).length / x.length * 100).toFixed(0) + '%';
  console.log(`seed ${s}: day 0 mean ${m(a)} (strong steerers ${share(a)})  →  day 30 mean ${m(b)} (strong steerers ${share(b)})`);
}
