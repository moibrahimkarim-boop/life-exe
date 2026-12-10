// Does evolution actually happen? Controlled comparison of genomes taken from
// the start of a world vs the same world after N days, each tested ALONE in
// identical arenas (same food layout, same start position, no reproduction).
// Usage: node tools/evolution-check.cjs [days] [seeds...]
const E = require('../src/engine.cjs');
const { World } = E;

const DAYS = +process.argv[2] || 30;
const SEEDS = process.argv.slice(3).map(Number).filter(Boolean);
const WORLD_SEEDS = SEEDS.length ? SEEDS : [101, 202, 303, 404, 505];
const ARENA_SEEDS = [9001, 9002, 9003, 9004];
const SAMPLE = 60, ARENA_TICKS = 1800;
// grazers only, so every creature can be scored on the same task (finding food)
const GRAZERS = [1, 10, 22];

function arenaScore(genome) {
  let eaten = 0, survived = 0;
  for (const s of ARENA_SEEDS) {
    const w = new World({ seed: s, width: 1600, height: 1000, initialPopulation: 0, populationCap: 1, food: { initial: 160, regenPerTick: 0.25 }, reproduction: { threshold: 1e9 } });
    const o = w._makeOrg(E.cloneGenome(genome), 800, 500, 120, null, 0, w._lineageFor(genome, null, null));
    o.heading = 0;
    let t = 0;
    while (t < ARENA_TICKS && w.orgs.length) { w.step(); t++; }
    eaten += o.eaten; survived += t;
  }
  return { eaten: eaten / ARENA_SEEDS.length, survived: survived / ARENA_SEEDS.length };
}

function sample(orgs) { const out = []; const step = Math.max(1, Math.floor(orgs.length / SAMPLE)); for (let i = 0; i < orgs.length && out.length < SAMPLE; i += step) out.push(orgs[i].genome); return out; }
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const sd = (a) => { const m = mean(a); return Math.sqrt(a.reduce((x, y) => x + (y - m) * (y - m), 0) / (a.length - 1)); };
// bootstrap 95% interval for difference in means (seeded, deterministic)
function bootDiff(a, b, seed) {
  const r = new E.RNG(seed), ds = [];
  for (let k = 0; k < 2000; k++) { let sa = 0, sb = 0; for (let i = 0; i < a.length; i++) sa += a[r.int(a.length)]; for (let i = 0; i < b.length; i++) sb += b[r.int(b.length)]; ds.push(sb / b.length - sa / a.length); }
  ds.sort((x, y) => x - y); return [ds[50], ds[1949]];
}

function runCondition(label, extra) {
  const rows = [];
  for (const seed of WORLD_SEEDS) {
    const w = new World(Object.assign({ seed, startSpecies: GRAZERS }, extra));
    const initial = sample(w.orgs);
    w.run(DAYS * w.cfg.ticksPerDay);
    if (!w.orgs.length) { rows.push({ seed, extinct: true }); continue; }
    const evolved = sample(w.orgs);
    const A = initial.map(arenaScore), B = evolved.map(arenaScore);
    const ea = A.map(x => x.eaten), eb = B.map(x => x.eaten);
    const last = w.history[w.history.length - 1];
    rows.push({ seed, initialEaten: mean(ea), initialSd: sd(ea), evolvedEaten: mean(eb), evolvedSd: sd(eb), ci: bootDiff(ea, eb, seed), initialSurvive: mean(A.map(x => x.survived)), evolvedSurvive: mean(B.map(x => x.survived)), population: last.population, maxGen: last.maxGeneration, meanSpeed0: mean(initial.map(g => g.maxSpeed)), meanSpeed: last.meanSpeed, meanSensor0: mean(initial.map(g => g.sensorRange)), meanSensor: last.meanSensor });
    process.stderr.write(label + ' seed ' + seed + ' done\n');
  }
  return rows;
}

const t0 = Date.now();
const evo = runCondition('evolution', {});
const ctrl = runCondition('no-mutation', { mutation: { weightProb: 0, traitProb: 0 } });
const fmt = (x) => x.toFixed(1);
const out = { days: DAYS, worldSeeds: WORLD_SEEDS, arenaSeeds: ARENA_SEEDS, sample: SAMPLE, arenaTicks: ARENA_TICKS, evolution: evo, noMutation: ctrl, ms: Date.now() - t0 };
require('fs').writeFileSync(__dirname + '/../evolution-results.json', JSON.stringify(out, null, 2));
for (const [name, rows] of [['WITH MUTATION', evo], ['NO MUTATION (selection only)', ctrl]]) {
  console.log('\n' + name + ` — food eaten alone in arena (${ARENA_TICKS} ticks, mean of ${ARENA_SEEDS.length} arenas), ${SAMPLE} genomes each`);
  for (const r of rows) {
    if (r.extinct) { console.log(`seed ${r.seed}: world went extinct`); continue; }
    console.log(`seed ${r.seed}: day 0 ${fmt(r.initialEaten)} ± ${fmt(r.initialSd)}  →  day ${DAYS} ${fmt(r.evolvedEaten)} ± ${fmt(r.evolvedSd)}  diff 95% CI [${fmt(r.ci[0])}, ${fmt(r.ci[1])}]  survival ${fmt(r.initialSurvive)} → ${fmt(r.evolvedSurvive)} ticks  gen ${r.maxGen}  speed ${r.meanSpeed0.toFixed(2)}→${r.meanSpeed.toFixed(2)}  sensor ${fmt(r.meanSensor0)}→${fmt(r.meanSensor)}`);
  }
}
console.log('\nms', out.ms);
