const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../src/engine.cjs');
const { World, RNG } = E;

const TPD = 600;

test('RNG: same seed gives the same sequence, different seed differs', () => {
  const a = new RNG(7), b = new RNG(7), c = new RNG(8);
  const sa = [], sb = [], sc = [];
  for (let i = 0; i < 1000; i++) { sa.push(a.u32()); sb.push(b.u32()); sc.push(c.u32()); }
  assert.deepEqual(sa, sb);
  assert.notDeepEqual(sa, sc);
});

test('RNG: float is in [0,1) and roughly uniform; gauss has mean≈0, sd≈1', () => {
  const r = new RNG(1); let s = 0, s2 = 0, lo = 1, hi = 0; const N = 100000;
  for (let i = 0; i < N; i++) { const f = r.float(); lo = Math.min(lo, f); hi = Math.max(hi, f); s += f; }
  assert.ok(lo >= 0 && hi < 1); assert.ok(Math.abs(s / N - 0.5) < 0.01);
  s = 0; for (let i = 0; i < N; i++) { const g = r.gauss(); s += g; s2 += g * g; }
  assert.ok(Math.abs(s / N) < 0.02); assert.ok(Math.abs(Math.sqrt(s2 / N) - 1) < 0.02);
});

test('Determinism: two worlds with the same seed have identical hashes every day', () => {
  const a = new World({ seed: 99 }), b = new World({ seed: 99 });
  for (let d = 0; d < 10; d++) { a.run(TPD); b.run(TPD); assert.equal(a.hash(), b.hash(), 'day ' + d); }
  assert.notEqual(new World({ seed: 100 }).hash(), new World({ seed: 99 }).hash());
});

test('Speed independence: 1 tick per frame, 25 per frame, MAX in one go and random chunks all reach the same state', () => {
  const total = 6 * TPD;
  const w1 = new World({ seed: 5 }); for (let i = 0; i < total; i++) w1.step();
  const w25 = new World({ seed: 5 }); for (let i = 0; i < total; i += 25) w25.run(Math.min(25, total - i));
  const wMax = new World({ seed: 5 }); wMax.run(total);
  const wRand = new World({ seed: 5 }); const pick = new RNG(123); let done = 0;
  while (done < total) { const n = Math.min(total - done, 1 + pick.int(300)); wRand.run(n); done += n; }
  const h = w1.hash();
  assert.equal(w25.hash(), h); assert.equal(wMax.hash(), h); assert.equal(wRand.hash(), h);
});

test('Interventions are applied at their exact tick and keep runs reproducible', () => {
  const iv = [{ tick: 2 * TPD, path: 'food.regenPerTick', value: 0.55, note: 'halve food' }];
  const a = new World({ seed: 11, interventions: iv }), b = new World({ seed: 11, interventions: iv });
  a.run(4 * TPD); for (let i = 0; i < 4 * TPD; i += 7) b.run(Math.min(7, 4 * TPD - i));
  assert.equal(a.hash(), b.hash());
  const ev = a.events.find(e => e.type === 'intervention');
  assert.ok(ev); assert.equal(ev.tick, 2 * TPD); assert.equal(a.cfg.food.regenPerTick, 0.55);
  assert.notEqual(a.hash(), (() => { const c = new World({ seed: 11 }); c.run(4 * TPD); return c.hash(); })());
});

test('Save/load: a restored world continues to exactly the same future', () => {
  const a = new World({ seed: 21 }); a.run(3 * TPD + 137);
  const saved = a.serialize();
  const b = World.deserialize(saved);
  assert.equal(b.hash(), a.hash());
  a.run(2 * TPD); b.run(2 * TPD);
  assert.equal(b.hash(), a.hash());
});

test('Energy accounting balances to within floating-point error at every checkpoint', () => {
  const w = new World({ seed: 31 });
  for (let k = 0; k < 40; k++) {
    w.run(150);
    const L = w.ledger;
    const expected = L.initial + L.foodIn - L.overflow + L.lightIn - L.metabolism - L.reproductionOverhead - L.deathLoss - L.predationLoss;
    assert.ok(Math.abs(w.totalOrgEnergy() - expected) < 1e-6 * Math.max(1, expected), 'tick ' + w.tick);
  }
});

test('Reproduction: parent pays child energy + overhead; child starts with child energy and inherits lineage', () => {
  const w = new World({ seed: 41, initialPopulation: 1, food: { initial: 0, regenPerTick: 0 }, light: { enabled: false } });
  const o = w.orgs[0];
  o.energy = 300; o.age = 500; o.cooldown = 0;
  // force a reproduce decision by making the output bias huge
  const k = E.weightCount(w.cfg.brain.hidden); o.genome.w[k - 1] = 50;
  const before = o.energy;
  w.step();
  assert.equal(w.orgs.length, 2);
  const child = w.orgs[1], R = w.cfg.reproduction;
  assert.equal(child.energy, R.childEnergy);
  assert.equal(child.parentId, o.id); assert.equal(child.generation, 1);
  const metab = w.ledger.metabolism; // parent's metabolism this tick
  assert.ok(Math.abs((before - metab) - R.childEnergy - R.overhead - o.energy) < 1e-9);
  assert.equal(child.genome.species, o.genome.species, 'species never changes');
});

test('Reproduction is refused below the energy threshold', () => {
  const w = new World({ seed: 42, initialPopulation: 1, food: { initial: 0, regenPerTick: 0 } });
  const o = w.orgs[0]; o.energy = w.cfg.reproduction.threshold - 1; o.age = 500;
  const k = E.weightCount(w.cfg.brain.hidden); o.genome.w[k - 1] = 50;
  w.step(); assert.equal(w.orgs.length, 1);
});

test('Mutation: rate matches the configured probability; zero probability copies exactly', () => {
  const r = new RNG(3), cfg = E.DEFAULTS;
  const g = E.randomGenome(r, cfg);
  let changed = 0, total = 0;
  for (let i = 0; i < 3000; i++) { const m = E.mutate(g, r, cfg.mutation); for (let j = 0; j < g.w.length; j++) { total++; if (m.genome.w[j] !== g.w[j]) changed++; } }
  const rate = changed / total;
  assert.ok(Math.abs(rate - cfg.mutation.weightProb) < 0.005, 'rate ' + rate);
  const zero = { weightProb: 0, weightSigma: 1, traitProb: 0, traitSigma: 1 };
  const m = E.mutate(g, r, zero);
  assert.deepEqual(m.genome, g); assert.equal(m.changes, 0);
  assert.notEqual(m.genome.w, g.w, 'child must not share the parent array');
});

test('Mutation keeps traits inside their physical limits', () => {
  const r = new RNG(4); let g = E.randomGenome(r, E.DEFAULTS);
  const wild = { weightProb: 1, weightSigma: 1, traitProb: 1, traitSigma: 2 };
  const sp0 = g.species;
  for (let i = 0; i < 2000; i++) {
    g = E.mutate(g, r, wild).genome;
    for (const t of Object.keys(E.TRAITS)) assert.ok(g[t] >= E.TRAITS[t][0] && g[t] <= E.TRAITS[t][1], t);
    assert.equal(g.species, sp0);
  }
});

test('Death: starving organisms die and leave the population; nothing has NaN state', () => {
  const w = new World({ seed: 51, food: { initial: 0, regenPerTick: 0 }, light: { enabled: false } });
  w.run(5000);
  assert.equal(w.orgs.length, 0, 'with no food and no light everyone must starve');
  assert.ok(w.firsts.extinct !== undefined);
  const v = new World({ seed: 52 }); v.run(5 * TPD);
  for (const o of v.orgs) for (const k of ['x', 'y', 'heading', 'energy']) assert.ok(Number.isFinite(o[k]), k);
});

test('Population consistency: lineage alive-counts always match the organisms present', () => {
  const w = new World({ seed: 61 });
  for (let k = 0; k < 8; k++) {
    w.run(TPD);
    const count = {}; for (const o of w.orgs) count[o.lineage] = (count[o.lineage] || 0) + 1;
    for (const id in w.lineages) assert.equal(w.lineages[id].alive, count[id] || 0, 'lineage ' + id);
    const ids = w.orgs.map(o => o.id); assert.deepEqual(ids, [...ids].sort((a, b) => a - b), 'update order is id order');
  }
});

test('Neural controller: forward pass matches a hand calculation', () => {
  const hidden = 1, nIn = E.INPUTS.length, nOut = E.OUTPUTS.length;
  const w = new Array(nIn * hidden + hidden + hidden * nOut + nOut).fill(0);
  w[0] = 0.5; w[1] = -0.25; w[nIn] = 0.1;           // hidden = tanh(0.5*x0 - 0.25*x1 + 0.1)
  w[nIn + 1] = 2; w[nIn + 1 + nOut] = -0.3;          // out0 = tanh(2*h - 0.3)
  const x = [0.8, 0.4, 0, 0, 0, 0, 0, 0, 0], h = new Float64Array(1), y = new Float64Array(nOut);
  E.forward(w, hidden, x, h, y);
  const hh = Math.tanh(0.5 * 0.8 - 0.25 * 0.4 + 0.1);
  assert.ok(Math.abs(h[0] - hh) < 1e-12);
  assert.ok(Math.abs(y[0] - Math.tanh(2 * hh - 0.3)) < 1e-12);
});

test('Senses: an organism cannot see food outside its sensor range', () => {
  const w = new World({ seed: 71, initialPopulation: 1, food: { initial: 0, regenPerTick: 0 } });
  const o = w.orgs[0]; o.x = 500; o.y = 500; o.heading = 0; o.genome.sensorRange = 50;
  const far = { id: 99999, x: 600, y: 500 }; w.food.push(far); w.foodGrid.add(far);
  const x = new Float64Array(E.INPUTS.length); w.orgGrid.clear(); w.orgGrid.add(o);
  w.sense(o, x); assert.equal(x[0], 0);
  o.genome.sensorRange = 150; w.sense(o, x);
  assert.ok(x[0] > 0 && Math.abs(x[1]) < 1e-9, 'food straight ahead, angle 0');
});

test('Species: 49 named species; new creatures start inside their species trait ranges', () => {
  assert.equal(E.SPECIES.length, 49);
  assert.equal(new Set(E.SPECIES.map(s => s.name)).size, 49, 'names are unique');
  const r = new RNG(9);
  for (const sp of E.SPECIES) {
    const g = E.randomGenome(r, E.DEFAULTS, sp.id);
    assert.equal(g.species, sp.id);
    const within = (v, rg) => v >= rg[0] && v <= rg[1];
    assert.ok(within(g.radius, E.PROFILE.size[sp.size]) && within(g.maxSpeed, E.PROFILE.speed[sp.speed]) && within(g.sensorRange, E.PROFILE.sense[sp.sense]), sp.name);
  }
});

test('Placing creatures is recorded and replays exactly after save/load', () => {
  const a = new World({ seed: 81 }); a.run(TPD);
  const before = a.orgs.length;
  a.intervene({ type: 'spawn', species: 29, x: 400, y: 300, count: 5, spread: 20 });
  assert.equal(a.orgs.length, before + 5);
  assert.equal(a.orgs.filter(o => o.genome.species === 29).length, 5);
  const ev = a.events[a.events.length - 1]; assert.equal(ev.type, 'intervention'); assert.equal(ev.tick, TPD);
  a.intervene({ type: 'food', x: 800, y: 500, count: 40, spread: 60 });
  a.intervene({ type: 'remove', x: 400, y: 300, r: 10 });
  const saved = a.serialize();
  a.run(TPD);
  const b = World.deserialize(saved); b.run(TPD);
  assert.equal(b.hash(), a.hash());
  // a fresh world built from the same config (including the recorded actions) reaches the same state
  const c = new World({ seed: 81, interventions: JSON.parse(JSON.stringify(a.cfg.interventions)) });
  c.run(2 * TPD); assert.equal(c.hash(), a.hash());
});

test('Family lines: a child far enough from its line founder starts a new line of the same species', () => {
  const w = new World({ seed: 91, lineageSplit: 0.0001, initialPopulation: 1, food: { initial: 0, regenPerTick: 0 }, mutation: { weightProb: 1 } });
  const o = w.orgs[0]; o.energy = 300; o.age = 500;
  const k = E.weightCount(w.cfg.brain.hidden); o.genome.w[k - 1] = 50;
  w.step();
  const child = w.orgs[1];
  assert.notEqual(child.lineage, o.lineage);
  assert.equal(w.lineages[child.lineage].species, o.genome.species);
  assert.ok(w.events.some(e => e.type === 'lineage'));
});

test('Infinite world: the edges wrap around for movement and for senses', () => {
  const w = new World({ seed: 101, initialPopulation: 1, food: { initial: 0, regenPerTick: 0 } });
  const o = w.orgs[0], W = w.cfg.width;
  // food 10 units away across the left/right seam is seen, straight behind
  o.x = 5; o.y = 300; o.heading = 0; o.genome.sensorRange = 60;
  const f = { id: 77777, x: W - 5, y: 300 }; w.food.push(f); w.foodGrid.add(f);
  w.orgGrid.clear(); w.orgGrid.add(o);
  const x = new Float64Array(E.INPUTS.length); w.sense(o, x);
  assert.ok(x[0] > 0.8, 'food across the seam is close');
  assert.ok(Math.abs(Math.abs(x[1]) - 1) < 1e-9, 'and directly behind');
  // moving off the right edge comes back on the left
  w.food.length = 0; w.foodGrid.clear();
  o.x = W - 0.5; o.heading = 0; o.genome.maxSpeed = 2;
  const k = E.weightCount(w.cfg.brain.hidden); o.genome.w.fill(0); o.genome.w[k - 2] = 10; // thrust bias: full speed, no turn
  w.step();
  assert.ok(o.x >= 0 && o.x < 2, 'wrapped to the left side, x=' + o.x);
});

test('Crowding sense counts neighbours inside sensor range (like quorum sensing)', () => {
  const w = new World({ seed: 102, initialPopulation: 0, food: { initial: 0, regenPerTick: 0 } });
  const lin = w._lineageFor({ species: 0 }, null, null);
  const me = w._makeOrg(E.randomGenome(w.rng, w.cfg, 0), 500, 500, 120, null, 0, lin);
  me.genome.sensorRange = 100;
  for (let i = 0; i < 4; i++) w._makeOrg(E.randomGenome(w.rng, w.cfg, 0), 520 + i * 10, 500, 120, null, 0, lin);
  w._makeOrg(E.randomGenome(w.rng, w.cfg, 0), 900, 500, 120, null, 0, lin); // far away
  w.orgGrid.clear(); for (const o of w.orgs) w.orgGrid.add(o);
  const x = new Float64Array(E.INPUTS.length); w.sense(me, x);
  assert.equal(x[6], 4 / 8);
  assert.ok(x[2] > 0.75, 'nearest neighbour is close');
});

test('Sunlight: photosynthesisers gain energy in light, grazers do not; nights are darker', () => {
  const w = new World({ seed: 103, initialPopulation: 0, food: { initial: 0, regenPerTick: 0 } });
  assert.ok(w.daylight(0) > 0.99 && w.daylight(w.cfg.ticksPerDay / 2) < 0.11, 'day and night');
  const alga = E.randomGenome(w.rng, w.cfg, 0), grazer = E.randomGenome(w.rng, w.cfg, 10);
  assert.equal(E.SPECIES[0].diet, 'photo'); assert.equal(E.SPECIES[10].diet, 'graze');
  alga.w.fill(0); grazer.w.fill(0); // brains that do nothing: no thrust, no babies
  const spot = w.cfg.light.spots[0], x = spot.x * w.cfg.width, y = spot.y * w.cfg.height;
  const a = w._makeOrg(alga, x, y, 100, null, 0, w._lineageFor(alga, null, null));
  const g = w._makeOrg(grazer, x + 1, y, 100, null, 0, w._lineageFor(grazer, null, null));
  w.step();
  assert.ok(a.energy > 100, 'alga gained energy: ' + a.energy);
  assert.ok(g.energy < 100, 'grazer only paid its costs: ' + g.energy);
  assert.ok(w.ledger.lightIn > 0);
});

test('Predation: a hunter that touches a clearly smaller creature eats it; energy stays accounted', () => {
  const w = new World({ seed: 104, initialPopulation: 0, food: { initial: 0, regenPerTick: 0 } });
  const hunterG = E.randomGenome(w.rng, w.cfg, 27), preyG = E.randomGenome(w.rng, w.cfg, 4);
  assert.equal(E.SPECIES[27].diet, 'hunt');
  hunterG.w.fill(0); preyG.w.fill(0); hunterG.radius = 8; preyG.radius = 4;
  const h = w._makeOrg(hunterG, 500, 500, 100, null, 0, w._lineageFor(hunterG, null, null));
  const p = w._makeOrg(preyG, 506, 500, 90, null, 0, w._lineageFor(preyG, null, null));
  w.ledger.initial = 190;
  w.step();
  assert.equal(w.orgs.length, 1, 'prey was eaten');
  assert.equal(p.cause, 'eaten'); assert.equal(h.hunted, 1);
  assert.ok(h.energy > 100, 'hunter gained energy');
  const L = w.ledger, expected = L.initial + L.foodIn - L.overflow + L.lightIn - L.metabolism - L.reproductionOverhead - L.deathLoss - L.predationLoss;
  assert.ok(Math.abs(w.totalOrgEnergy() - expected) < 1e-9);
  // a creature too big to swallow is safe
  const w2 = new World({ seed: 105, initialPopulation: 0, food: { initial: 0, regenPerTick: 0 } });
  const h2 = E.cloneGenome(hunterG), big = E.cloneGenome(preyG); big.radius = 7.5;
  w2._makeOrg(h2, 500, 500, 100, null, 0, w2._lineageFor(h2, null, null)); w2._makeOrg(big, 506, 500, 90, null, 0, w2._lineageFor(big, null, null));
  w2.step(); assert.equal(w2.orgs.length, 2);
});
