/*
 * LIFE.EXE  Simulation Core (v3)
 *
 * Rules of this file:
 *  - Creatures are NOT told what to do. They get senses, a body and possible
 *    actions; an inherited neural network decides how to use them.
 *  - Physics and biology rules are deterministic. All randomness comes from
 *    one seeded generator (world.rng). No Math.random, no clock time.
 *  - One call to step() = one fixed tick. Playback speed only changes how
 *    many ticks the caller runs per real second.
 *  - The world wraps around (a torus): there are no walls. Leave on the right,
 *    come back on the left.
 */
(function (root) {
  'use strict';

  // ---------- seeded pseudorandom numbers (sfc32) ----------
  class RNG {
    constructor(seed) {
      let s = seed >>> 0;
      const next = () => { s = (s + 0x9E3779B9) >>> 0; let z = s; z = Math.imul(z ^ (z >>> 16), 0x85EBCA6B); z = Math.imul(z ^ (z >>> 13), 0xC2B2AE35); return (z ^ (z >>> 16)) >>> 0; };
      this.a = next(); this.b = next(); this.c = next(); this.d = next();
      for (let i = 0; i < 12; i++) this.u32();
    }
    u32() {
      let a = this.a, b = this.b, c = this.c, d = this.d;
      const t = (((a + b) >>> 0) + d) >>> 0;
      d = (d + 1) >>> 0; a = b ^ (b >>> 9); b = (c + (c << 3)) >>> 0; c = ((c << 21) | (c >>> 11)) >>> 0; c = (c + t) >>> 0;
      this.a = a >>> 0; this.b = b >>> 0; this.c = c; this.d = d;
      return t;
    }
    float() { return this.u32() / 4294967296; }
    range(lo, hi) { return lo + (hi - lo) * this.float(); }
    int(n) { return Math.floor(this.float() * n); }
    gauss() { let u = this.float(); if (u < 1e-12) u = 1e-12; const v = this.float(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.283185307179586 * v); }
    getState() { return [this.a, this.b, this.c, this.d]; }
    setState(s) { [this.a, this.b, this.c, this.d] = s.map(x => x >>> 0); }
  }

  // ---------- configuration ----------
  const DEFAULTS = {
    seed: 4471,
    width: 2400, height: 1500,
    ticksPerDay: 600,
    initialPopulation: 150,
    initialEnergy: 150,
    populationCap: 1500,
    food: {
      max: 3000, initial: 2400,
      regenPerTick: 3.2,
      energy: 40,
      radius: 2.5,
      patchShare: 0.6,
      patches: [ { x: 0.18, y: 0.30, r: 0.08 }, { x: 0.45, y: 0.72, r: 0.09 }, { x: 0.72, y: 0.22, r: 0.07 }, { x: 0.86, y: 0.68, r: 0.08 }, { x: 0.30, y: 0.88, r: 0.06 }, { x: 0.58, y: 0.46, r: 0.06 } ],
      drift: false
    },
    body: { maxTurn: 0.18, reach: 2, maxAgeTicks: 4200 },
    // Sunlight: drifting beams of light plus a day and night cycle. Algae turn it into energy.
    light: { enabled: true, rate: 0.45, ambient: 0.16, beams: 5, beamSize: 0.13, shade: 0.08, spots: null },
    predation: { minRatio: 1.1, cooldown: 30 },
    metabolism: { base: 0.035, perSize: 0.006, perSensor: 0.0006, perMove: 0.012, brain: 0.004 },
    reproduction: { threshold: 170, childEnergy: 70, overhead: 25, minAge: 120, cooldown: 90 },
    mutation: { weightProb: 0.06, weightSigma: 0.3, traitProb: 0.12, traitSigma: 0.06 },
    lineageSplit: 0.3,
    startSpecies: [0, 1, 2, 3, 4, 5, 6, 7, 8],
    brain: { hidden: 6 },
    interventions: []
  };

  // Inputs and outputs are fixed by the rules.
  // crowding = how many other creatures are inside sensor range (like bacterial quorum sensing)
  const INPUTS = ['food_proximity', 'food_angle', 'neighbour_proximity', 'neighbour_angle', 'neighbour_size', 'energy', 'crowding', 'light', 'last_turn'];
  const OUTPUTS = ['turn', 'thrust', 'reproduce'];
  const TRAITS = { radius: [3, 12], maxSpeed: [0.4, 4], sensorRange: [25, 220] };

  // ---------- species ----------
  // Every species is modelled on a real microorganism or micro-animal. A species
  // fixes the creature's look (drawn by the game) and the RANGE its body traits
  // start in, chosen to echo the real organism. It never fixes behaviour: every
  // new creature gets a random brain.
  // [name, family, colours, size 1-3, speed 1-3, sense 1-3, shape params, diet]
  const SPECIES_DATA = [
    ['Volvox Halo', 'volvox', ['li', 'cy', 'mg', 'go'], 3, 1, 2, {}, 'photo'],
    ['Choano Rosette', 'rosette', ['cy', 'or', 'mg', 'wh'], 2, 2, 2, { petals: 6 }, 'graze'],
    ['Slime Mold', 'coral', ['li', 'cy', 'go', 'tq'], 3, 1, 2, { depth: 5 }, 'graze'],
    ['Sun Animalcule', 'heliozoa', ['vi', 'wh', 'mg', 'pk'], 2, 1, 3, { rays: 40 }, 'hunt'],
    ['Strepto Chain', 'chain', ['or', 'go', 'pk', 'rd'], 1, 1, 1, { beads: 8 }, 'graze'],
    ['Hydra Star', 'tentacle', ['cy', 'mg', 'go', 'or', 'li'], 3, 1, 2, { arms: 16 }, 'hunt'],
    ['Foram Spiral', 'spiral', ['cy', 'go', 'mg', 'or'], 2, 2, 2, { arms: 3 }, 'mixed'],
    ['Dino Ring', 'girdle', ['go', 'li', 'cy', 'wh'], 2, 2, 2, {}, 'photo'],
    ['Staph Cluster', 'grape', ['pk', 'or', 'cy', 'mg'], 2, 1, 1, { cells: 9 }, 'graze'],
    ['Spirillum Coil', 'corkscrew', ['cy', 'bl', 'wh'], 1, 3, 1, {}, 'graze'],
    ['E. coli Rod', 'bacillus', ['li', 'cy', 'go'], 1, 3, 2, {}, 'graze'],
    ['Vibrio Spark', 'vibrio', ['ic', 'cy', 'wh'], 1, 3, 2, {}, 'graze'],
    ['Magneto Spiral', 'magneto', ['bl', 'mg', 'wh'], 1, 2, 2, {}, 'graze'],
    ['Spirochete Whip', 'spirochete', ['tq', 'cy', 'li'], 1, 3, 1, {}, 'graze'],
    ['Pearl Chain', 'pearls', ['wh', 'go', 'cy'], 3, 1, 1, {}, 'graze'],
    ['Anabaena String', 'nostoc', ['li', 'tq', 'go'], 1, 1, 2, {}, 'photo'],
    ['Spirulina Twist', 'helix', ['cy', 'tq', 'bl'], 2, 2, 1, {}, 'photo'],
    ['Sarcina Cube', 'sarcina', ['mg', 'cy', 'go'], 1, 1, 1, {}, 'graze'],
    ['Diplo Pair', 'pair', ['li', 'go', 'cy'], 1, 2, 1, {}, 'graze'],
    ['Square Archaeon', 'square', ['pk', 'or', 'wh'], 1, 1, 2, {}, 'mixed'],
    ['Caulo Stalk', 'caulo', ['cy', 'vi', 'wh'], 1, 2, 2, {}, 'graze'],
    ['Myxo Fruit', 'fruiting', ['go', 'or', 'li'], 2, 1, 3, {}, 'hunt'],
    ['Paramecium Slipper', 'slipper', ['cy', 'mg', 'wh'], 2, 3, 2, {}, 'graze'],
    ['Euglena Whip', 'euglena', ['li', 'rd', 'cy', 'gr'], 1, 2, 3, {}, 'mixed'],
    ['Amoeba Drift', 'amoeba', ['ic', 'vi', 'mg'], 3, 1, 2, {}, 'hunt'],
    ['Stentor Horn', 'trumpet', ['bl', 'cy', 'vi'], 3, 2, 2, {}, 'graze'],
    ['Vorticella Bell', 'bell', ['cy', 'go', 'wh'], 1, 1, 2, {}, 'graze'],
    ['Didinium Barrel', 'barrel', ['or', 'go', 'mg'], 1, 3, 1, {}, 'hunt'],
    ['Rotifer Wheel', 'rotifer', ['mg', 'cy', 'li'], 2, 2, 2, {}, 'graze'],
    ['Water Bear', 'tardigrade', ['go', 'or', 'cy'], 2, 1, 1, {}, 'graze'],
    ['Comb Jelly', 'ctenophore', ['ic', 'wh', 'vi'], 2, 2, 2, {}, 'hunt'],
    ['Glow Medusa', 'jelly', ['gr', 'ic', 'wh'], 3, 2, 1, {}, 'hunt'],
    ['Obelia Bloom', 'jelly', ['vi', 'pk', 'cy'], 1, 2, 1, { saucer: 1 }, 'hunt'],
    ['Sea Sparkle', 'noctiluca', ['cy', 'bl', 'wh'], 3, 1, 2, {}, 'mixed'],
    ['Pyro Crescent', 'crescent', ['bl', 'cy', 'ic'], 1, 1, 2, {}, 'photo'],
    ['Ceratium Horns', 'horns', ['go', 'or', 'wh'], 2, 2, 2, {}, 'mixed'],
    ['Radiolarian Crown', 'radiolarian', ['wh', 'cy', 'vi'], 2, 1, 3, {}, 'mixed'],
    ['Acantharian Star', 'acantharian', ['mg', 'wh', 'pk'], 2, 1, 3, {}, 'mixed'],
    ['Coccolith Shield', 'coccolith', ['wh', 'ic', 'cy'], 1, 1, 2, {}, 'photo'],
    ['Diatom Wheel', 'centric', ['cy', 'or', 'wh'], 2, 1, 2, {}, 'photo'],
    ['Diatom Boat', 'pennate', ['go', 'li', 'cy'], 1, 2, 1, {}, 'photo'],
    ['Asterionella Star', 'asterion', ['li', 'go', 'cy'], 2, 1, 2, {}, 'photo'],
    ['Pediastrum Plate', 'pediastrum', ['go', 'mg', 'cy'], 2, 1, 1, {}, 'photo'],
    ['Desmid Lace', 'desmid', ['ic', 'cy', 'wh'], 2, 1, 2, {}, 'photo'],
    ['Gonium Plate', 'gonium', ['li', 'cy', 'go'], 1, 2, 1, {}, 'photo'],
    ['Pandorina Berry', 'pandorina', ['li', 'cy', 'mg'], 1, 2, 1, {}, 'photo'],
    ['Synura Burst', 'synura', ['go', 'or', 'pk'], 2, 2, 1, {}, 'mixed'],
    ['Trichodesmium Tuft', 'tuft', ['rd', 'pk', 'go'], 2, 1, 2, {}, 'photo'],
    ['Bdello Hunter', 'vibrio', ['mg', 'vi', 'wh'], 1, 3, 2, { hunter: 1 }, 'hunt']
  ];
  const SPECIES = SPECIES_DATA.map((s, id) => ({ id, name: s[0], family: s[1], colors: s[2], size: s[3], speed: s[4], sense: s[5], p: s[6], diet: s[7] }));
  // How much energy each way of feeding gets from food particles, sunlight and prey.
  const DIETS = {
    graze: { food: 1, light: 0, prey: 0 },     // eats particles (most bacteria and ciliates)
    photo: { food: 0, light: 1, prey: 0 },     // photosynthesis only (algae, cyanobacteria)
    mixed: { food: 0.6, light: 0.6, prey: 0 }, // both, less efficiently (mixotrophs like Euglena)
    hunt: { food: 0.55, light: 0, prey: 0.8 }  // eats smaller creatures it touches, scavenges a little
  };
  const PROFILE = {
    size: [null, [3.5, 5.5], [5.5, 8], [8, 11]],
    speed: [null, [0.5, 1.1], [1.0, 1.9], [1.8, 3.0]],
    sense: [null, [40, 70], [70, 110], [110, 170]]
  };
  const BODY_PLANS = SPECIES.length;

  function deepMerge(base, over) {
    const out = Array.isArray(base) ? base.slice() : Object.assign({}, base);
    if (!over) return out;
    for (const k of Object.keys(over)) {
      const v = over[k];
      out[k] = (v && typeof v === 'object' && !Array.isArray(v) && base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])) ? deepMerge(base[k], v) : v;
    }
    return out;
  }
  const clamp = (v, lo, hi) => v < lo ? lo : v > hi ? hi : v;
  const wrapAngle = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
  const wrap = (v, L) => { v = v % L; return v < 0 ? v + L : v; };      // position on the torus
  const wrapD = (d, L) => d - L * Math.round(d / L);                    // shortest signed distance

  // ---------- genome ----------
  function weightCount(hidden) { return INPUTS.length * hidden + hidden + hidden * OUTPUTS.length + OUTPUTS.length; }

  function randomGenome(rng, cfg, species) {
    const n = weightCount(cfg.brain.hidden);
    const w = new Array(n);
    for (let i = 0; i < n; i++) w[i] = rng.range(-1, 1);
    const sp = SPECIES[species == null ? rng.int(SPECIES.length) : species];
    const pick = (r) => rng.range(r[0], r[1]);
    return { w, radius: pick(PROFILE.size[sp.size]), maxSpeed: pick(PROFILE.speed[sp.speed]), sensorRange: pick(PROFILE.sense[sp.sense]), species: sp.id };
  }
  function cloneGenome(g) { return { w: g.w.slice(), radius: g.radius, maxSpeed: g.maxSpeed, sensorRange: g.sensorRange, species: g.species }; }

  function mutate(parent, rng, mcfg) {
    const g = cloneGenome(parent);
    let changes = 0;
    for (let i = 0; i < g.w.length; i++) if (rng.float() < mcfg.weightProb) { g.w[i] += rng.gauss() * mcfg.weightSigma; changes++; }
    for (const t of Object.keys(TRAITS)) if (rng.float() < mcfg.traitProb) { g[t] = clamp(g[t] * (1 + rng.gauss() * mcfg.traitSigma), TRAITS[t][0], TRAITS[t][1]); changes++; }
    return { genome: g, changes };
  }

  function genomeDistance(a, b) {
    let s = 0; const n = a.w.length;
    for (let i = 0; i < n; i++) { const d = a.w[i] - b.w[i]; s += d * d; }
    s += Math.pow((a.radius - b.radius) / 9, 2) + Math.pow((a.maxSpeed - b.maxSpeed) / 3.6, 2) + Math.pow((a.sensorRange - b.sensorRange) / 195, 2);
    return Math.sqrt(s / (n + 3));
  }

  // ---------- neural controller: one hidden tanh layer ----------
  function forward(w, hidden, x, outH, outY) {
    const nIn = INPUTS.length, nOut = OUTPUTS.length;
    let k = 0;
    for (let h = 0; h < hidden; h++) { let z = 0; for (let i = 0; i < nIn; i++) z += w[k++] * x[i]; outH[h] = z; }
    for (let h = 0; h < hidden; h++) outH[h] = Math.tanh(outH[h] + w[k++]);
    for (let o = 0; o < nOut; o++) { let z = 0; for (let h = 0; h < hidden; h++) z += w[k++] * outH[h]; outY[o] = z; }
    for (let o = 0; o < nOut; o++) outY[o] = Math.tanh(outY[o] + w[k++]);
  }

  // ---------- spatial grid on a torus ----------
  class Grid {
    constructor(w, h, cell) {
      this.w = w; this.h = h;
      this.cols = Math.max(1, Math.floor(w / cell)); this.rows = Math.max(1, Math.floor(h / cell));
      this.cw = w / this.cols; this.ch = h / this.rows;
      this.cells = new Array(this.cols * this.rows); this.clear();
    }
    clear() { for (let i = 0; i < this.cells.length; i++) this.cells[i] = []; }
    key(x, y) { const c = Math.min(this.cols - 1, Math.floor(x / this.cw)), r = Math.min(this.rows - 1, Math.floor(y / this.ch)); return r * this.cols + c; }
    add(item) { this.cells[this.key(item.x, item.y)].push(item); }
    remove(item) { const c = this.cells[this.key(item.x, item.y)]; const i = c.indexOf(item); if (i >= 0) c.splice(i, 1); }
    _span(lo, hi, n) { const out = []; if (hi - lo + 1 >= n) { for (let i = 0; i < n; i++) out.push(i); return out; } for (let k = lo; k <= hi; k++) out.push(((k % n) + n) % n); return out; }
    // nearest item within r of (x,y) across the wrap, excluding `skip`; ties broken by id.
    // With count=true also counts every item within r.
    nearest(x, y, r, skip, count) {
      const cols = this._span(Math.floor((x - r) / this.cw), Math.floor((x + r) / this.cw), this.cols);
      const rows = this._span(Math.floor((y - r) / this.ch), Math.floor((y + r) / this.ch), this.rows);
      let best = null, bd = r * r, bdx = 0, bdy = 0, n = 0; const r2 = r * r;
      for (const row of rows) for (const col of cols) {
        const cell = this.cells[row * this.cols + col];
        for (let i = 0; i < cell.length; i++) {
          const it = cell[i]; if (it === skip) continue;
          const dx = wrapD(it.x - x, this.w), dy = wrapD(it.y - y, this.h), d = dx * dx + dy * dy;
          if (count && d <= r2) n++;
          if (d < bd || (d === bd && best && it.id < best.id)) { bd = d; best = it; bdx = dx; bdy = dy; }
        }
      }
      return best ? { item: best, d2: bd, dx: bdx, dy: bdy, count: n } : (count ? { item: null, count: n } : null);
    }
  }

  // ---------- world ----------
  class World {
    constructor(config) {
      this.cfg = JSON.parse(JSON.stringify(deepMerge(DEFAULTS, config || {})));
      this.rng = new RNG(this.cfg.seed);
      this.tick = 0; this.nextId = 1; this.nextFoodId = 1; this.nextLineage = 1; this.foodAcc = 0;
      this.orgs = []; this.food = []; this.interventionIndex = 0;
      this.ledger = { initial: 0, foodIn: 0, overflow: 0, lightIn: 0, metabolism: 0, reproductionOverhead: 0, deathLoss: 0, predationLoss: 0 };
      this.events = []; this.eventSeq = 0; this.firsts = {};
      this.lineages = {};          // id -> { id, species, line, tag, founderId, foundedTick, parentLineage, alive, everBorn, extinctTick }
      this.anchors = {};           // anchor id -> genome that genetic drift is measured from
      this.day = { births: 0, deaths: 0, eaten: 0 };
      this.history = [];
      this._x = new Float64Array(INPUTS.length); this._h = new Float64Array(this.cfg.brain.hidden); this._y = new Float64Array(OUTPUTS.length);
      this.foodGrid = new Grid(this.cfg.width, this.cfg.height, 64);
      this.orgGrid = new Grid(this.cfg.width, this.cfg.height, 64);
      const L = this.cfg.light;
      if (L.enabled && !L.spots) { L.spots = []; for (let i = 0; i < L.beams; i++) L.spots.push({ x: this.rng.float(), y: this.rng.float() }); }
      this._seed();
    }

    // Daylight: 1 at the start of each day (midday), about 0.1 at midnight.
    daylight(tick) { return 0.55 + 0.45 * Math.cos(6.283185307179586 * (tick == null ? this.tick : tick) / this.cfg.ticksPerDay); }
    // Light reaching a point: (ambient + nearby sunbeams) x daylight, between 0 and 1.
    lightAt(x, y) {
      const L = this.cfg.light; if (!L.enabled) return 0;
      const W = this.cfg.width, H = this.cfg.height, s = L.beamSize * W, k = 1 / (2 * s * s);
      let v = L.ambient;
      for (const p of L.spots) { const dx = wrapD(p.x * W - x, W), dy = wrapD(p.y * H - y, H); v += Math.exp(-(dx * dx + dy * dy) * k); }
      return Math.min(1, v) * this.daylight();
    }

    _seed() {
      const c = this.cfg;
      const start = c.startSpecies && c.startSpecies.length ? c.startSpecies : [0];
      for (let i = 0; i < c.initialPopulation; i++) {
        const g = randomGenome(this.rng, c, start[i % start.length]);
        const lin = this._lineageFor(g, null, null);
        const o = this._makeOrg(g, this.rng.range(0, c.width), this.rng.range(0, c.height), c.initialEnergy, null, 0, lin);
        this.ledger.initial += o.energy;
      }
      for (let i = 0; i < c.food.initial; i++) this._spawnFood();
      this._log('world', 'World created', { population: this.orgs.length, food: this.food.length, seed: c.seed });
    }

    // Creatures of one species that start the world (or are placed together)
    // share one founding family line. A child whose genome has drifted further
    // than cfg.lineageSplit from its anchor ancestor starts a new line.
    _lineageFor(genome, founderId, parentLineage, tag) {
      if (founderId === null) {
        for (const k in this.lineages) { const L = this.lineages[k]; if (L.parentLineage === null && L.species === genome.species && L.tag === (tag || null)) return L.id; }
      }
      const id = this.nextLineage++;
      let line = 1; for (const k in this.lineages) if (this.lineages[k].species === genome.species) line++;
      this.lineages[id] = { id, species: genome.species, line, tag: tag || null, founderId, foundedTick: this.tick, parentLineage, alive: 0, everBorn: 0, extinctTick: null };
      return id;
    }
    lineageName(id) { const L = this.lineages[id]; return L ? SPECIES[L.species].name + ' line ' + L.line : '?'; }

    _makeOrg(genome, x, y, energy, parentId, generation, lineage, anchor, mut) {
      const id = this.nextId++;
      if (anchor == null) { anchor = id; this.anchors[id] = cloneGenome(genome); }
      const o = {
        id, anchor, x: wrap(x, this.cfg.width), y: wrap(y, this.cfg.height), heading: this.rng.range(-Math.PI, Math.PI), energy,
        age: 0, cooldown: 0, generation, parentId, lineage, genome, mut: mut || 0,
        lastTurn: 0, lastThrust: 0, speed: 0, children: 0, eaten: 0, hunted: 0, digest: 0, crowd: 0, alive: true, act: null
      };
      this.orgs.push(o);
      const L = this.lineages[lineage]; L.alive++; L.everBorn++;
      return o;
    }

    _spawnFood() {
      const c = this.cfg, f = c.food, r = this.rng;
      let x, y;
      if (r.float() < f.patchShare && f.patches.length) {
        const p = f.patches[r.int(f.patches.length)];
        x = (p.x + r.gauss() * p.r * 0.5) * c.width; y = (p.y + r.gauss() * p.r * 0.5) * c.height;
      } else { x = r.range(0, c.width); y = r.range(0, c.height); }
      const item = { id: this.nextFoodId++, x: wrap(x, c.width), y: wrap(y, c.height) };
      this.food.push(item); this.foodGrid.add(item);
    }

    _log(type, text, data) {
      const e = { seq: ++this.eventSeq, tick: this.tick, day: Math.floor(this.tick / this.cfg.ticksPerDay), type, text, data: data || {} };
      this.events.push(e);
      if (this.events.length > 5000) this.events.splice(0, this.events.length - 5000);
      return e;
    }
    _first(key, text, data) { if (!this.firsts[key]) { this.firsts[key] = this.tick; this._log('first', text, data); } }

    // Every human action is an intervention with an exact tick, kept in
    // cfg.interventions so a saved world (or a replay) repeats it exactly.
    _applyInterventions() {
      const list = this.cfg.interventions, c = this.cfg;
      while (this.interventionIndex < list.length && list[this.interventionIndex].tick <= this.tick) {
        const iv = list[this.interventionIndex++];
        const type = iv.type || 'set';
        if (type === 'set') {
          const parts = iv.path.split('.'); let o = c;
          for (let i = 0; i < parts.length - 1; i++) o = o[parts[i]];
          const old = o[parts[parts.length - 1]]; o[parts[parts.length - 1]] = iv.value;
          this._log('intervention', 'You changed ' + iv.path + ' from ' + old + ' to ' + iv.value, { path: iv.path, old, value: iv.value });
        } else if (type === 'spawn') {
          let made = 0;
          for (let i = 0; i < iv.count; i++) {
            if (this.orgs.length >= c.populationCap) break;
            const g = randomGenome(this.rng, c, iv.species);
            const lin = this._lineageFor(g, null, null, 'placed@' + iv.tick + ':' + iv.species);
            const a = this.rng.range(-Math.PI, Math.PI), d = (iv.spread || 0) * Math.sqrt(this.rng.float());
            const o = this._makeOrg(g, iv.x + Math.cos(a) * d, iv.y + Math.sin(a) * d, c.initialEnergy, null, 0, lin);
            this.ledger.initial += o.energy; made++;
          }
          this._log('intervention', 'You placed ' + made + ' ' + SPECIES[iv.species].name, { action: 'spawn', species: iv.species, count: made, x: iv.x, y: iv.y });
        } else if (type === 'food') {
          let made = 0;
          for (let i = 0; i < iv.count && this.food.length < c.food.max * 2; i++) {
            const a = this.rng.range(-Math.PI, Math.PI), d = (iv.spread || 30) * Math.sqrt(this.rng.float());
            const item = { id: this.nextFoodId++, x: wrap(iv.x + Math.cos(a) * d, c.width), y: wrap(iv.y + Math.sin(a) * d, c.height) };
            this.food.push(item); this.foodGrid.add(item); made++;
          }
          this._log('intervention', 'You added ' + made + ' food', { action: 'food', count: made });
        } else if (type === 'remove') {
          let n = 0; const r2 = iv.r * iv.r;
          for (const o of this.orgs) {
            const dx = wrapD(o.x - iv.x, c.width), dy = wrapD(o.y - iv.y, c.height);
            if (o.alive && dx * dx + dy * dy <= r2) { o.alive = false; o.removed = true; this.ledger.deathLoss += o.energy; o.energy = 0; n++; const L = this.lineages[o.lineage]; L.alive--; if (L.alive === 0) L.extinctTick = this.tick; }
          }
          if (n) this.orgs = this.orgs.filter(o => o.alive);
          this._log('intervention', 'You removed ' + n + ' creatures', { action: 'remove', count: n });
        }
      }
    }

    // Record a human action at the current tick and apply it now (identical to
    // applying it at the start of this tick, so replays match).
    intervene(action) {
      if (typeof action !== 'object' || !action) throw new Error('intervene expects an action object');
      this.cfg.interventions.push(Object.assign({ tick: this.tick }, action));
      this.cfg.interventions.sort((p, q) => p.tick - q.tick);
      this._applyInterventions();
    }

    metabolicCost(o) {
      const m = this.cfg.metabolism, g = o.genome;
      return m.base + m.perSize * g.radius + m.perSensor * g.sensorRange + m.perMove * o.speed * o.speed * g.radius / 6 + m.brain * this.cfg.brain.hidden;
    }
    maxEnergy(g) { return 180 + g.radius * 22; }

    // Fill the sensor vector for one creature. Only what is inside its sensor
    // range (plus its own internal state) is available to it.
    sense(o, x) {
      const g = o.genome, R = g.sensorRange;
      const f = this.foodGrid.nearest(o.x, o.y, R, null, false);
      if (f) { x[0] = 1 - Math.sqrt(f.d2) / R; x[1] = wrapAngle(Math.atan2(f.dy, f.dx) - o.heading) / Math.PI; } else { x[0] = 0; x[1] = 0; }
      const n = this.orgGrid.nearest(o.x, o.y, R, o, true);
      if (n && n.item) { x[2] = 1 - Math.sqrt(n.d2) / R; x[3] = wrapAngle(Math.atan2(n.dy, n.dx) - o.heading) / Math.PI; x[4] = clamp((n.item.genome.radius - g.radius) / 6, -1, 1); }
      else { x[2] = 0; x[3] = 0; x[4] = 0; }
      o.crowd = n ? n.count : 0;
      x[5] = o.energy / this.maxEnergy(g);
      x[6] = Math.min(1, o.crowd / 8);
      x[7] = this.lightAt(o.x, o.y);
      x[8] = o.lastTurn;
    }

    step() {
      const c = this.cfg;
      this._applyInterventions();

      // phase 0: index creatures
      this.orgGrid.clear();
      for (const o of this.orgs) this.orgGrid.add(o);

      // phase 1: everyone senses and decides from the same snapshot
      const x = this._x, h = this._h, y = this._y;
      for (const o of this.orgs) {
        this.sense(o, x);
        forward(o.genome.w, c.brain.hidden, x, h, y);
        o.act = { turn: y[0], thrust: y[1], reproduce: y[2] };
        if (o.track) { o.trackInputs = Array.from(x); o.trackHidden = Array.from(h); o.trackOutputs = Array.from(y); }
      }

      // phase 2: movement, eating and metabolism, in id order
      for (const o of this.orgs) {
        const g = o.genome, a = o.act;
        o.heading = wrapAngle(o.heading + a.turn * c.body.maxTurn);
        o.speed = Math.max(0, a.thrust) * g.maxSpeed;
        o.x = wrap(o.x + Math.cos(o.heading) * o.speed, c.width);
        o.y = wrap(o.y + Math.sin(o.heading) * o.speed, c.height);
        o.lastTurn = a.turn; o.lastThrust = a.thrust;
        const diet = DIETS[SPECIES[g.species].diet];
        if (diet.food > 0) {
          const near = this.foodGrid.nearest(o.x, o.y, g.radius + c.body.reach + c.food.radius, null, false);
          if (near) {
            this.foodGrid.remove(near.item);
            this.food.splice(this.food.indexOf(near.item), 1);
            const cap = this.maxEnergy(g), gain = c.food.energy * diet.food, room = cap - o.energy;
            const used = Math.min(gain, Math.max(0, room));
            o.energy += used; this.ledger.foodIn += gain; this.ledger.overflow += gain - used;
            o.eaten++; this.day.eaten++;
          }
        }
        if (diet.light > 0 && c.light.enabled) {
          // photosynthesis: more light and a bigger body give more; crowded neighbours shade each other
          const gain = c.light.rate * diet.light * this.lightAt(o.x, o.y) * (g.radius / 6) / (1 + c.light.shade * o.crowd);
          const used = Math.min(gain, Math.max(0, this.maxEnergy(g) - o.energy));
          o.energy += used; this.ledger.lightIn += used;
        }
        const cost = this.metabolicCost(o), paid = Math.min(cost, o.energy);
        o.energy -= paid; this.ledger.metabolism += paid;
        o.age++; if (o.cooldown > 0) o.cooldown--; if (o.digest > 0) o.digest--;
      }

      // phase 2b: predation. A hunter that touches a clearly smaller creature eats it.
      // This is a physical rule like eating food; only the brain decides where to swim.
      if (this.orgs.some(o => DIETS[SPECIES[o.genome.species].diet].prey > 0)) {
        this.orgGrid.clear();
        for (const o of this.orgs) this.orgGrid.add(o);
        for (const o of this.orgs) {
          if (!o.alive || o.digest > 0) continue;
          const diet = DIETS[SPECIES[o.genome.species].diet]; if (diet.prey <= 0) continue;
          const g = o.genome, hit = this.orgGrid.nearest(o.x, o.y, g.radius + c.body.reach + TRAITS.radius[1], o, false);
          if (!hit) continue;
          const p = hit.item;
          if (!p.alive || p.genome.radius * c.predation.minRatio > g.radius) continue;
          if (Math.sqrt(hit.d2) > g.radius + p.genome.radius + c.body.reach) continue;
          const take = p.energy, gain = take * diet.prey, used = Math.min(gain, Math.max(0, this.maxEnergy(g) - o.energy));
          o.energy += used; this.ledger.predationLoss += take - used;
          p.energy = 0; p.alive = false; p.cause = 'eaten'; p.eatenBy = o.id;
          o.hunted++; o.digest = c.predation.cooldown;
          this._first('predation', 'First hunt: ' + SPECIES[g.species].name + ' #' + o.id + ' ate ' + SPECIES[p.genome.species].name + ' #' + p.id, { hunter: o.id, prey: p.id });
        }
      }

      // phase 3: reproduction attempts (decided by the network, limited by physics)
      const r = c.reproduction, born = [];
      for (const o of this.orgs) {
        if (!o.alive || o.act.reproduce <= 0 || o.energy < r.threshold || o.age < r.minAge || o.cooldown > 0) continue;
        if (this.orgs.length + born.length >= c.populationCap) continue;
        const m = mutate(o.genome, this.rng, c.mutation);
        o.energy -= r.childEnergy + r.overhead; this.ledger.reproductionOverhead += r.overhead;
        o.cooldown = r.cooldown; o.children++;
        let lin = o.lineage, newLine = false;
        if (genomeDistance(m.genome, this.anchors[o.anchor]) > c.lineageSplit) { lin = this._lineageFor(m.genome, this.nextId, o.lineage); newLine = true; }
        const ang = this.rng.range(-Math.PI, Math.PI), off = o.genome.radius + 4;
        born.push({ anchor: newLine ? null : o.anchor, g: m.genome, x: o.x + Math.cos(ang) * off, y: o.y + Math.sin(ang) * off, parent: o, lin, changes: m.changes, newLine });
      }
      for (const b of born) {
        const child = this._makeOrg(b.g, b.x, b.y, r.childEnergy, b.parent.id, b.parent.generation + 1, b.lin, b.anchor, b.changes);
        this.day.births++;
        this._first('birth', 'First birth: ' + SPECIES[b.g.species].name + ' #' + child.id, { id: child.id, parent: b.parent.id });
        if (b.changes > 0) this._first('mutation', 'First inherited mutation: #' + child.id + ' (' + b.changes + ' genes changed)', { id: child.id, changes: b.changes });
        if (b.newLine) this._log('lineage', 'New family line: ' + this.lineageName(b.lin), { lineage: b.lin, founder: child.id, parentLineage: b.parent.lineage, species: b.g.species });
      }

      // phase 4: deaths
      const alive = [];
      for (const o of this.orgs) {
        let cause = o.alive ? null : (o.cause || 'eaten');
        if (!cause) { if (o.energy <= 1e-9) cause = 'starvation'; else if (o.age >= c.body.maxAgeTicks) cause = 'old age'; }
        if (cause) {
          o.alive = false; o.cause = cause; this.ledger.deathLoss += o.energy; o.energy = 0; this.day.deaths++;
          this._first('death', 'First death: ' + SPECIES[o.genome.species].name + ' #' + o.id + ' (' + cause + ')', { id: o.id, cause });
          const L = this.lineages[o.lineage]; L.alive--;
          if (L.alive === 0) {
            L.extinctTick = this.tick; this._log('extinction', this.lineageName(L.id) + ' died out', { lineage: L.id, species: L.species });
            if (!this.orgs.some(q => q.alive && q.genome.species === L.species)) this._log('species-gone', SPECIES[L.species].name + ' is extinct in this world', { species: L.species });
          }
        } else alive.push(o);
      }
      this.orgs = alive;
      if (alive.length === 0 && !this.firsts.extinct) this._first('extinct', 'Total extinction', {});

      // phase 5: environment
      this.foodAcc += c.food.regenPerTick;
      while (this.foodAcc >= 1) { this.foodAcc -= 1; if (this.food.length < c.food.max) this._spawnFood(); }

      this.tick++;
      if (this.tick % c.ticksPerDay === 0) this._endDay();
    }

    run(n) { for (let i = 0; i < n; i++) this.step(); }

    _endDay() {
      if (this.cfg.food.drift) {
        for (const p of this.cfg.food.patches) { p.x = wrap(p.x + this.rng.range(-0.15, 0.15), 1); p.y = wrap(p.y + this.rng.range(-0.15, 0.15), 1); }
      }
      if (this.cfg.light.enabled && this.cfg.light.spots) for (const p of this.cfg.light.spots) { p.x = wrap(p.x + this.rng.range(-0.04, 0.04), 1); p.y = wrap(p.y + this.rng.range(-0.04, 0.04), 1); }
      const used = new Set(this.orgs.map(o => o.anchor));
      for (const k in this.anchors) if (!used.has(+k)) delete this.anchors[k];
      const s = this.summary();
      this.history.push(s);
      this._log('day', 'Day ' + s.day + ' complete: ' + s.population + ' alive, ' + s.births + ' births, ' + s.deaths + ' deaths', s);
      this.day = { births: 0, deaths: 0, eaten: 0 };
    }

    summary() {
      const n = this.orgs.length, c = this.cfg;
      const mean = (f) => n ? this.orgs.reduce((a, o) => a + f(o), 0) / n : 0;
      const lin = {}, sp = {};
      for (const o of this.orgs) { lin[o.lineage] = (lin[o.lineage] || 0) + 1; sp[o.genome.species] = (sp[o.genome.species] || 0) + 1; }
      return {
        day: Math.floor(this.tick / c.ticksPerDay), tick: this.tick, population: n, food: this.food.length,
        births: this.day.births, deaths: this.day.deaths, eaten: this.day.eaten,
        meanEnergy: mean(o => o.energy), meanRadius: mean(o => o.genome.radius), meanSpeed: mean(o => o.genome.maxSpeed), meanSensor: mean(o => o.genome.sensorRange),
        maxGeneration: this.orgs.reduce((a, o) => Math.max(a, o.generation), 0),
        lineages: lin, species: sp, diversity: this.diversity()
      };
    }

    diversity() {
      const n = this.orgs.length; if (n < 2) return 0;
      const step = Math.max(1, Math.floor(n / 40)), s = [];
      for (let i = 0; i < n; i += step) s.push(this.orgs[i].genome);
      let tot = 0, cnt = 0;
      for (let i = 0; i < s.length; i++) for (let j = i + 1; j < s.length; j++) { tot += genomeDistance(s[i], s[j]); cnt++; }
      return cnt ? tot / cnt : 0;
    }
    totalOrgEnergy() { return this.orgs.reduce((a, o) => a + o.energy, 0); }

    // ---------- save / load / hash ----------
    serialize() {
      return JSON.stringify({
        v: 3, cfg: this.cfg, tick: this.tick, rng: this.rng.getState(), nextId: this.nextId, nextFoodId: this.nextFoodId, nextLineage: this.nextLineage,
        foodAcc: this.foodAcc, interventionIndex: this.interventionIndex, ledger: this.ledger, firsts: this.firsts, lineages: this.lineages, anchors: this.anchors, day: this.day,
        history: this.history, eventSeq: this.eventSeq,
        orgs: this.orgs.map(o => ({ id: o.id, anchor: o.anchor, x: o.x, y: o.y, heading: o.heading, energy: o.energy, age: o.age, cooldown: o.cooldown, generation: o.generation, parentId: o.parentId, lineage: o.lineage, genome: o.genome, mut: o.mut, lastTurn: o.lastTurn, lastThrust: o.lastThrust, speed: o.speed, children: o.children, eaten: o.eaten, hunted: o.hunted, digest: o.digest, crowd: o.crowd })),
        food: this.food
      });
    }
    static deserialize(json) {
      const s = typeof json === 'string' ? JSON.parse(json) : json;
      const w = Object.create(World.prototype);
      w.cfg = s.cfg; w.rng = new RNG(0); w.rng.setState(s.rng);
      Object.assign(w, { tick: s.tick, nextId: s.nextId, nextFoodId: s.nextFoodId, nextLineage: s.nextLineage, foodAcc: s.foodAcc, interventionIndex: s.interventionIndex, ledger: s.ledger, firsts: s.firsts, lineages: s.lineages, anchors: s.anchors || {}, day: s.day, history: s.history || [], eventSeq: s.eventSeq || 0 });
      w.events = [];
      w._x = new Float64Array(INPUTS.length); w._h = new Float64Array(w.cfg.brain.hidden); w._y = new Float64Array(OUTPUTS.length);
      w.foodGrid = new Grid(w.cfg.width, w.cfg.height, 64); w.orgGrid = new Grid(w.cfg.width, w.cfg.height, 64);
      w.orgs = s.orgs.map(o => Object.assign({ alive: true, act: null, mut: 0, hunted: 0, digest: 0, crowd: 0 }, o));
      w.food = s.food.map(f => ({ id: f.id, x: f.x, y: f.y }));
      for (const f of w.food) w.foodGrid.add(f);
      return w;
    }
    hash() {
      const buf = new DataView(new ArrayBuffer(8));
      let hsh = 0x811C9DC5;
      const num = (v) => { buf.setFloat64(0, v); for (let i = 0; i < 8; i++) { hsh ^= buf.getUint8(i); hsh = Math.imul(hsh, 0x01000193); } };
      num(this.tick); this.rng.getState().forEach(num); num(this.nextId); num(this.nextFoodId); num(this.foodAcc);
      for (const o of this.orgs) {
        num(o.id); num(o.anchor); num(o.x); num(o.y); num(o.heading); num(o.energy); num(o.age); num(o.cooldown); num(o.lineage); num(o.lastTurn); num(o.mut); num(o.digest); num(o.crowd);
        const g = o.genome; num(g.radius); num(g.maxSpeed); num(g.sensorRange); num(g.species); for (let i = 0; i < g.w.length; i++) num(g.w[i]);
      }
      for (const f of this.food) { num(f.id); num(f.x); num(f.y); }
      return (hsh >>> 0).toString(16).padStart(8, '0');
    }
  }

  const api = { World, RNG, Grid, DEFAULTS, INPUTS, OUTPUTS, TRAITS, BODY_PLANS, SPECIES, PROFILE, DIETS, forward, mutate, randomGenome, cloneGenome, genomeDistance, weightCount, deepMerge, wrap, wrapD, wrapAngle };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.LifeEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
