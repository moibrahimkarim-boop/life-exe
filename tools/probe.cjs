const E = require('../src/engine.cjs'); const { World } = E;
const seed = +process.argv[2] || 4471, days = +process.argv[3] || 30;
const start = process.argv[4] ? process.argv[4].split(',').map(Number) : undefined;
const w = new World(Object.assign({ seed }, start ? { startSpecies: start } : {}));
const t0 = Date.now();
for (let d = 0; d < days; d++) {
  w.run(w.cfg.ticksPerDay);
  const s = w.history[w.history.length - 1];
  const sp = Object.entries(s.species).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => E.SPECIES[k].name + ' ' + v).join(', ');
  console.log(`D${s.day} pop ${s.population} food ${s.food} b ${s.births} d ${s.deaths} gen ${s.maxGeneration} v ${s.meanSpeed.toFixed(2)} sr ${s.meanSensor.toFixed(0)} lines ${Object.keys(s.lineages).length} | ${sp}`);
  if (!s.population) break;
}
console.log('ms', Date.now() - t0, 'ticks/s', Math.round(days * 600 / ((Date.now() - t0) / 1000)), 'hash', w.hash());
