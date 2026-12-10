// Extract one evolved brain for the Guide's Brain Lab: a Day 30 grazer that clearly steers toward food.
const E = require('../src/engine.cjs');
const w = new E.World({ seed: 404, startSpecies: [1, 10, 22] });
w.run(30 * 600);
const h = new Float64Array(6), y = new Float64Array(3);
function steer(g) { let ok = 0, n = 0; for (const p of [.2, .5, .8]) for (const a of [.15, .35, .6]) { const L = [p, -a, 0, 0, 0, .6, 0, .5, 0], R = [p, a, 0, 0, 0, .6, 0, .5, 0]; E.forward(g.w, 6, L, h, y); const tl = y[0]; E.forward(g.w, 6, R, h, y); n++; if (y[0] - tl > .05) ok++; } return ok / n; }
const best = w.orgs.filter(o => steer(o.genome) === 1).sort((a, b) => b.eaten - a.eaten)[0];
console.log(JSON.stringify({ seed: 404, day: 30, id: best.id, species: E.SPECIES[best.genome.species].name, generation: best.generation, eaten: best.eaten, genome: { w: best.genome.w.map(v => +v.toFixed(4)), radius: +best.genome.radius.toFixed(3), maxSpeed: +best.genome.maxSpeed.toFixed(3), sensorRange: +best.genome.sensorRange.toFixed(2), species: best.genome.species } }));
