// LIFE.EXE  the game: screens, menus, the ribbon, the loop, saving, the Guide.
(function () {
  'use strict';
  const E = window.LifeEngine, A = window.Art, BIO = window.BIO, SFX = window.SFX, SP = E.SPECIES;
  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const DIET = window.DIET_NAMES;
  const TPD = 600;

  // ---------- storage (localStorage, with a memory fallback) ----------
  const mem = {};
  const store = {
    get(k) { try { const v = localStorage.getItem(k); return v == null ? (mem[k] ?? null) : v; } catch (e) { return mem[k] ?? null; } },
    set(k, v) { mem[k] = v; try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
    del(k) { delete mem[k]; try { localStorage.removeItem(k); } catch (e) {} }
  };
  const P = 'lifeexe2.';
  const getIndex = () => { try { return JSON.parse(store.get(P + 'index') || '[]'); } catch (e) { return []; } };
  const setIndex = (a) => store.set(P + 'index', JSON.stringify(a));
  async function pack(str) {
    if (!window.CompressionStream) return 'J' + str;
    try {
      const buf = new Uint8Array(await new Response(new Blob([str]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
      let bin = ''; for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
      return 'D' + btoa(bin);
    } catch (e) { return 'J' + str; }
  }
  async function unpack(s) {
    if (s[0] === 'J') return s.slice(1);
    const bin = atob(s.slice(1)), buf = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
    return await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('deflate'))).text();
  }

  // ---------- options ----------
  const opts = { look: 'neon', hud: 'brutal', fx: 'high', sound: true, names: false };
  try { Object.assign(opts, JSON.parse(store.get(P + 'opts') || '{}')); } catch (e) {}
  const saveOpts = () => store.set(P + 'opts', JSON.stringify(opts));
  function applyOpts() {
    document.body.classList.toggle('hud-terminal', opts.hud === 'terminal');
    SFX.on = opts.sound; R.look = opts.look; R.fx = opts.fx; R.names = opts.names; R.resize();
  }

  // ---------- renderer ----------
  const view = $('view'), R = window.Renderer(view);
  addEventListener('resize', () => R.resize());

  // grain texture for the vignette overlay
  (function grain() { const c = document.createElement('canvas'); c.width = c.height = 160; const g = c.getContext('2d'), d = g.createImageData(160, 160); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); document.documentElement.style.setProperty('--grain', 'url(' + c.toDataURL() + ')'); })();

  // ---------- screens and the pixel dissolve ----------
  let screen = 'load';
  function show(id) { for (const s of ['sLoad', 'sTitle', 'sWorlds', 'sCreate', 'sGame']) $(s).classList.toggle('on', s === id); screen = id; document.body.classList.toggle('ingame', id === 'sGame'); $('corners').style.display = id === 'sGame' ? '' : 'none'; }
  const dz = $('dissolve'), dg = dz.getContext('2d'); let dissolving = false;
  function dissolve(mid) {
    if (dissolving || matchMedia('(prefers-reduced-motion: reduce)').matches) { mid(); return; }
    dissolving = true; dz.width = innerWidth; dz.height = innerHeight;
    const B = 26, cols = Math.ceil(innerWidth / B), rows = Math.ceil(innerHeight / B), cells = [];
    for (let i = 0; i < cols * rows; i++) cells.push(i);
    for (let i = cells.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [cells[i], cells[j]] = [cells[j], cells[i]]; }
    const T = 230; let t0 = performance.now(), phase = 0, drawn = 0;
    dg.fillStyle = '#000';
    const step = (now) => {
      const k = Math.min(1, (now - t0) / T), target = Math.floor(k * cells.length);
      if (phase === 0) { for (; drawn < target; drawn++) { const c = cells[drawn]; dg.fillRect((c % cols) * B, Math.floor(c / cols) * B, B, B); } if (k >= 1) { mid(); phase = 1; t0 = now; drawn = 0; } }
      else { for (; drawn < target; drawn++) { const c = cells[drawn]; dg.clearRect((c % cols) * B, Math.floor(c / cols) * B, B, B); } if (k >= 1) { dg.clearRect(0, 0, dz.width, dz.height); dissolving = false; return; } }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // ---------- sound on buttons ----------
  let lastHover = null;
  document.addEventListener('pointerover', (e) => { const b = e.target.closest('button'); if (b && b !== lastHover) { lastHover = b; SFX.blip(); } });
  document.addEventListener('click', (e) => { if (e.target.closest('button')) SFX.tick(); }, true);

  // ---------- loading screen ----------
  const blocks = $('blocks'); for (let i = 0; i < 20; i++) blocks.append(el('i'));
  const lfx = $('loadFx'), lg = lfx.getContext('2d'); let lparts = [], loadOn = false;
  function loadFrame() {
    if (!loadOn) return;
    lfx.width = innerWidth; lfx.height = innerHeight;
    if (lparts.length < 70) lparts.push({ x: Math.random() * innerWidth, y: innerHeight + 10, v: 20 + Math.random() * 60, s: 2 + Math.floor(Math.random() * 3) * 2, a: .2 + Math.random() * .6 });
    lg.fillStyle = '#fff';
    for (const p of lparts) { p.y -= p.v / 60; lg.globalAlpha = p.a * Math.min(1, p.y / innerHeight * 1.5); lg.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s); }
    lparts = lparts.filter(p => p.y > -10);
    requestAnimationFrame(loadFrame);
  }
  function setLoad(k, msg) {
    const n = Math.round(k * 20); [...blocks.children].forEach((b, i) => b.classList.toggle('on', i < n));
    $('pct').textContent = Math.round(k * 100) + '%'; if (msg) $('loadMsg').textContent = msg;
  }
  async function loading(msg, work) {
    show('sLoad'); loadOn = true; lparts = []; requestAnimationFrame(loadFrame); setLoad(0, msg);
    await work((k, m) => setLoad(k, m));
    setLoad(1); await new Promise(r => setTimeout(r, 260)); loadOn = false;
  }

  // ---------- the title screen: a live world behind the menu ----------
  let titleWorld = null;
  function makeTitleWorld() {
    const w = new E.World({ seed: 7, initialPopulation: 300, startSpecies: [0, 1, 3, 4, 5, 6, 7, 8, 9, 14, 15, 21, 22, 23, 28, 30, 31, 33, 36, 37, 39, 41, 44, 46, 47] });
    w.run(90); return w;
  }
  function typeText(node, text, speed = 42) { node.textContent = ''; let i = 0; const tick = () => { if (i <= text.length) { node.textContent = text.slice(0, i++); setTimeout(tick, speed + Math.random() * 40); } }; tick(); }
  function toTitle() {
    if (!titleWorld) titleWorld = makeTitleWorld();
    game = null; R.setWorld(titleWorld); R.tgt.z = R.cam.z = Math.max(R.minZoom(), innerWidth / 1000); R.drift = 1; R.names = false;
    show('sTitle'); typeText($('tag'), 'Watch life invent itself.');
    selMenu($('titleMenu'), 0);
  }
  function selMenu(nav, i) { const b = [...nav.children]; b.forEach((x, j) => x.classList.toggle('sel', j === i)); }
  function menuKeys(nav, e) {
    const b = [...nav.children], i = Math.max(0, b.findIndex(x => x.classList.contains('sel')));
    if (e.key === 'ArrowDown') { selMenu(nav, (i + 1) % b.length); SFX.blip(); e.preventDefault(); return true; }
    if (e.key === 'ArrowUp') { selMenu(nav, (i - 1 + b.length) % b.length); SFX.blip(); e.preventDefault(); return true; }
    if (e.key === 'Enter') { b[i].click(); e.preventDefault(); return true; }
    return false;
  }
  $('titleMenu').addEventListener('pointerover', (e) => { const b = e.target.closest('button'); if (b) selMenu($('titleMenu'), [...$('titleMenu').children].indexOf(b)); });
  $('titleMenu').onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const go = b.dataset.go;
    if (go === 'play') dissolve(() => { renderWorlds(); show('sWorlds'); });
    else if (go === 'book') openGuide('book');
    else if (go === 'guide') openGuide();
    else if (go === 'options') openOptions();
  };

  // ---------- worlds ----------
  let selWorld = null;
  function renderWorlds() {
    const list = getIndex().sort((a, b) => b.played - a.played), box = $('worldList'); box.innerHTML = '';
    if (!list.length) { box.append(el('div', 'empty', 'No worlds yet. Make your first one.')); selWorld = null; }
    if (selWorld && !list.some(w => w.id === selWorld)) selWorld = null;
    if (!selWorld && list.length) selWorld = list[0].id;
    for (const w of list) {
      const b = el('button', 'wcard' + (w.id === selWorld ? ' sel' : ''));
      b.innerHTML = '<div class="snap" style="background-image:url(' + (w.snap || '') + ')"></div><div><b>' + esc(w.name) + '</b><div class="wd">DAY ' + w.day + '  ' + w.pop + ' ALIVE</div><div class="wm">' + esc(w.mode) + ', ' + esc(w.type) + '</div></div>';
      b.onclick = () => { selWorld = w.id; renderWorlds(); };
      b.ondblclick = () => playWorld(w.id);
      box.append(b);
    }
    $('wPlay').disabled = !selWorld; $('wDelete').disabled = !selWorld; $('wDelete').textContent = 'Delete';
    $('wNew').classList.toggle('primary', !list.length); $('wPlay').classList.toggle('primary', !!list.length);
  }
  $('wPlay').onclick = () => selWorld && playWorld(selWorld);
  $('wNew').onclick = () => dissolve(() => { openCreate(); });
  $('wBack').onclick = () => dissolve(toTitle);
  $('wDelete').onclick = () => {
    const b = $('wDelete'); if (!selWorld) return;
    if (b.textContent !== 'Click again to delete') { b.textContent = 'Click again to delete'; return; }
    setIndex(getIndex().filter(w => w.id !== selWorld)); store.del(P + 'w.' + selWorld); selWorld = null; renderWorlds();
  };

  // ---------- create a world ----------
  const TYPES = {
    Balanced: {}, Paradise: { food: { max: 4200, initial: 3200, regenPerTick: 4.4 }, light: { rate: 0.55 } },
    Scarcity: { food: { max: 1600, initial: 1400, regenPerTick: 1.8 }, light: { rate: 0.36 } }, Wild: { food: { drift: true } }
  };
  const NAMES = ['Tide Pool', 'Glass Garden', 'Night Bloom', 'Pond Zero', 'Drift Field', 'Lumen Bay', 'Petri One', 'Deep Lantern', 'Coral Static', 'Quiet Swarm'];
  const cf = { mode: 'Creative', type: 'Balanced', start: 'Classic Nine', pop: 150, mut: 'Normal', sun: 'On', pick: new Set([0, 1, 2, 3, 4, 5, 6, 7, 8]) };
  function seg(box, items, cur, on) { box.innerHTML = ''; for (const it of items) { const b = el('button', it === cur ? 'on' : '', it); b.type = 'button'; b.onclick = () => on(it); box.append(b); } }
  function openCreate() {
    $('cName').value = NAMES[Math.floor(Math.random() * NAMES.length)];
    $('cSeed').value = String(Math.floor(Math.random() * 1e6));
    drawCreate(); show('sCreate'); setTimeout(() => $('cName').focus(), 50);
  }
  function drawCreate() {
    seg($('cMode'), ['Creative', 'Observer'], cf.mode, v => { cf.mode = v; if (v === 'Observer' && cf.start === 'Empty World') cf.start = 'Classic Nine'; drawCreate(); });
    seg($('cType'), Object.keys(TYPES), cf.type, v => { cf.type = v; drawCreate(); });
    seg($('cStart'), cf.mode === 'Creative' ? ['Classic Nine', 'Random Dozen', 'Choose', 'Empty World'] : ['Classic Nine', 'Random Dozen', 'Choose'], cf.start, v => { cf.start = v; drawCreate(); });
    seg($('cMut'), ['Low', 'Normal', 'High'], cf.mut, v => { cf.mut = v; drawCreate(); });
    seg($('cSun'), ['On', 'Off'], cf.sun, v => { cf.sun = v; drawCreate(); });
    $('cPickRow').style.display = cf.start === 'Choose' ? '' : 'none';
    $('cPopRow').style.display = cf.start === 'Empty World' ? 'none' : '';
    const pg = $('cPick');
    if (cf.start === 'Choose' && !pg.childElementCount) for (const sp of SP) { const b = el('button', cf.pick.has(sp.id) ? 'on' : ''); b.type = 'button'; b.title = sp.name; b.append(A.thumb(sp, 42, opts.look === 'abyss' ? 'abyss' : 'neon', false)); b.onclick = () => { if (cf.pick.has(sp.id)) { if (cf.pick.size > 1) cf.pick.delete(sp.id); } else cf.pick.add(sp.id); b.classList.toggle('on', cf.pick.has(sp.id)); }; pg.append(b); }
    $('cPop').value = cf.pop; $('cPopV').textContent = cf.pop;
  }
  $('cPop').oninput = () => { cf.pop = +$('cPop').value; $('cPopV').textContent = cf.pop; };
  $('cDice').onclick = () => { $('cSeed').value = String(Math.floor(Math.random() * 1e6)); };
  $('cBack').onclick = () => dissolve(() => { renderWorlds(); show('sWorlds'); });
  $('cGo').onclick = async () => {
    const seed = Math.abs(parseInt($('cSeed').value, 10)) || 1;
    let start = [0, 1, 2, 3, 4, 5, 6, 7, 8];
    if (cf.start === 'Random Dozen') { const r = new E.RNG(seed ^ 0x5bd1e995), ids = SP.map(s => s.id); for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(r.float() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; } start = ids.slice(0, 12).sort((a, b) => a - b); }
    if (cf.start === 'Choose') start = [...cf.pick].sort((a, b) => a - b);
    const cfg = E.deepMerge({ seed, startSpecies: start, initialPopulation: cf.start === 'Empty World' ? 0 : cf.pop, mutation: { weightProb: { Low: 0.03, Normal: 0.06, High: 0.12 }[cf.mut] }, light: { enabled: cf.sun === 'On' } }, JSON.parse(JSON.stringify(TYPES[cf.type])));
    const meta = { id: 'w' + Date.now().toString(36), name: ($('cName').value || 'New world').trim().slice(0, 28), mode: cf.mode, type: cf.type, created: Date.now(), nick: {} };
    let w = null;
    await loading('Seeding the world', async (prog) => {
      w = new E.World(cfg); prog(.15, 'Growing ' + (cf.start === 'Empty World' ? 'all 49' : start.length) + ' species');
      await A.prepare(cf.start === 'Empty World' ? SP : start.map(i => SP[i]), lookKey(), (k) => prog(.15 + k * .85));
    });
    startGame(w, meta, true);
  };
  const lookKey = () => opts.look === 'abyss' ? 'abyss' : 'neon';

  async function playWorld(id) {
    let w = null, meta = null;
    await loading('Waking the world', async (prog) => {
      try {
        const d = JSON.parse(store.get(P + 'w.' + id)); meta = d.meta; meta.nick = meta.nick || {};
        prog(.2, 'Unpacking'); const s = await unpack(d.state); w = E.World.deserialize(s);
        const used = [...new Set(w.orgs.map(o => o.genome.species))].map(i => SP[i]);
        await A.prepare(used, lookKey(), (k) => prog(.3 + k * .7, 'Growing creatures'));
      } catch (e) { w = null; }
    });
    if (!w) { toTitle(); toast('That world could not be opened'); return; }
    startGame(w, meta, false);
  }

  // ---------- the game ----------
  const SPEEDS = [.25, .5, 1, 2, 5, 10, 25, 50, 100, 0];
  let game = null;
  function startGame(w, meta, fresh) {
    game = { w, meta, running: true, si: 2, acc: 0, tab: 'home', tool: 'select', amount: 5, sp: 22, recent: [22, 0, 5, 33, 30, 46], hadLife: w.orgs.length > 0, lastSeq: 0, jump: null, tps: 0, tpsT: 0, tpsN: 0, lastToast: 0, dirty: fresh };
    game.lastSeq = w.events.length ? w.events[w.events.length - 1].seq : 0;
    R.setWorld(w); R.drift = 0; R.nick = meta.nick; R.names = opts.names; R.onSelectLost = () => closeCard();
    $('ribbon').classList.remove('folded'); document.body.classList.remove('nohud');
    $('tabs').querySelector('[data-tab=creatures]').style.display = meta.mode === 'Creative' ? '' : 'none';
    $('tabs').querySelector('[data-tab=world]').style.display = meta.mode === 'Creative' ? '' : 'none';
    setTab('home'); closeCard(); $('log').classList.remove('on'); logDraw(true);
    show('sGame'); updateStats(); if (fresh) { SFX.sweep(); toast(meta.name, 'DAY 0'); }
  }
  function setTab(t) { game.tab = t; [...$('tabs').children].forEach(b => b.classList.toggle('on', b.dataset.tab === t)); drawTools(); }
  $('tabs').onclick = (e) => { const b = e.target.closest('button'); if (b) setTab(b.dataset.tab); };
  $('rbFold').onclick = () => $('ribbon').classList.toggle('folded');
  $('rbMenu').onclick = () => openPause();
  const speedLabel = () => SPEEDS[game.si] === 0 ? 'MAX' : (SPEEDS[game.si] < 1 ? (SPEEDS[game.si] === .5 ? '1/2' : '1/4') : SPEEDS[game.si]) + 'X';

  function tool(label, on, act, cls) { const b = el('button', 'tool' + (on ? ' on' : '') + (cls ? ' ' + cls : ''), label); b.onclick = act; return b; }
  function drawTools() {
    const T = $('tools'); T.innerHTML = ''; if (!game) return; const g = game;
    if (g.tab === 'home') {
      T.append(tool(g.running ? 'Pause' : 'Play', false, togglePlay), tool('Step', false, stepOnce), el('i', 'sep'));
      T.append(tool('-', false, () => setSpeed(g.si - 1), 'pixnum'), el('span', 'tval', speedLabel()), tool('+', false, () => setSpeed(g.si + 1), 'pixnum'), el('i', 'sep'));
      const inp = el('input', 'daygo'); inp.placeholder = 'DAY'; inp.inputMode = 'numeric'; inp.title = 'Fast-forward to this day';
      const go = tool('Go', false, () => { const d = parseInt(inp.value, 10); if (d > g.w.tick / TPD) { g.jump = d; g.running = true; drawTools(); } });
      inp.onkeydown = (e) => { if (e.key === 'Enter') go.click(); e.stopPropagation(); };
      T.append(el('span', 'tlabel', 'Go to day'), inp, go, el('i', 'sep'));
      T.append(tool('Log', $('log').classList.contains('on'), () => { $('log').classList.toggle('on'); logDraw(true); drawTools(); }), tool('Save', false, () => saveGame(false)));
    } else if (g.tab === 'creatures') {
      for (const [k, n, key] of [['select', 'Select', 'V'], ['place', 'Place', 'P'], ['remove', 'Remove', 'X']]) { const b = tool(n, g.tool === k, () => setTool(k)); b.title = n + ' (' + key + ')'; T.append(b); }
      T.append(el('i', 'sep'));
      for (const n of [1, 5, 20]) T.append(tool(String(n), g.amount === n, () => { g.amount = n; drawTools(); }, 'pixnum'));
      T.append(el('i', 'sep'));
      const chip = el('button', 'chip'); chip.append(A.thumb(SP[g.sp], 28, lookKey(), false), document.createTextNode(SP[g.sp].name)); chip.title = 'Place this creature'; chip.onclick = () => setTool('place'); T.append(chip);
      for (const id of g.recent.filter(i => i !== g.sp).slice(0, 5)) { const b = el('button', 'tool'); b.style.padding = '0 2px'; b.title = SP[id].name; b.append(A.thumb(SP[id], 28, lookKey(), false)); b.onclick = () => chooseSpecies(id); T.append(b); }
      T.append(tool('All 49', false, openPicker));
    } else if (g.tab === 'world') {
      T.append(tool('Drop food', g.tool === 'food', () => setTool('food')), el('i', 'sep'));
      const mk = (label, path, min, max, step, show) => {
        const cur = path.split('.').reduce((o, k) => o[k], g.w.cfg), r = el('input'); r.type = 'range'; r.min = min; r.max = max; r.step = step; r.value = cur;
        const v = el('span', 'tval', show(cur)); r.oninput = () => v.textContent = show(+r.value);
        r.onchange = () => { g.w.intervene({ type: 'set', path, value: +r.value }); g.dirty = true; };
        T.append(el('span', 'tlabel', label), r, v);
      };
      mk('Food growth', 'food.regenPerTick', 0, 8, .1, v => v.toFixed(1)); T.append(el('i', 'sep'));
      mk('Sunlight', 'light.rate', 0, 1, .01, v => Math.round(v * 100) + '%'); T.append(el('i', 'sep'));
      T.append(el('span', 'tlabel', 'Seed'), el('span', 'tval', String(g.w.cfg.seed)));
    } else {
      T.append(el('span', 'tlabel', 'Look'));
      for (const [k, n] of [['neon', 'Neon Reef'], ['prism', 'Prism'], ['abyss', 'Abyss']]) T.append(tool(n, opts.look === k, () => setLook(k)));
      T.append(el('i', 'sep'), el('span', 'tlabel', 'Show'));
      for (const [k, n] of [['art', 'Art'], ['true', 'True size'], ['energy', 'Energy'], ['diet', 'Diet']]) T.append(tool(n, R.data === k, () => { R.data = k; drawTools(); }));
      T.append(el('i', 'sep'), tool('Names', R.names, toggleNames), tool('Overview', false, overview), tool('Follow', R.follow, toggleFollow), tool('Hide HUD', false, () => document.body.classList.add('nohud')));
    }
  }
  function setLook(k) { opts.look = k; saveOpts(); R.look = k; drawTools(); }
  function toggleNames() { opts.names = !opts.names; R.names = opts.names; saveOpts(); if (game && game.tab === 'view') drawTools(); }
  function overview() { R.follow = false; R.tgt.z = R.minZoom(); }
  function toggleFollow() { if (!R.sel) { toast('Select a creature first'); return; } R.follow = !R.follow; drawTools(); drawCard(true); }
  function setTool(k) { if (!game || game.meta.mode !== 'Creative') return; game.tool = k; R.ghost = null; R.brush = null; if (k !== 'select' && game.tab === 'home') setTab(k === 'food' ? 'world' : 'creatures'); else drawTools(); view.style.cursor = k === 'select' ? '' : 'crosshair'; }
  function chooseSpecies(id) { game.sp = id; game.recent = [id, ...game.recent.filter(i => i !== id)].slice(0, 8); setTool('place'); if (game.tab !== 'creatures') setTab('creatures'); else drawTools(); }
  function togglePlay() { if (!game) return; game.running = !game.running; game.jump = null; game.acc = 0; drawTools(); }
  function setSpeed(i) { game.si = Math.max(0, Math.min(SPEEDS.length - 1, i)); drawTools(); }
  function stepOnce() { if (!game) return; game.running = false; recordPrev(); game.w.step(); R.interp = 1; drawTools(); updateStats(); }
  function recordPrev() { for (const o of game.w.orgs) { o._px = o.x; o._py = o.y; } }

  // ---------- picker ----------
  function openPicker() {
    const body = $('pickBody'); body.innerHTML = ''; $('pickQ').value = '';
    for (const cls of ['Bacteria', 'Protists', 'Algae', 'Animals']) {
      const grp = el('div', 'pgroup'); grp.append(el('span', '', cls)); const gr = el('div', 'pgrid');
      for (const sp of SP.filter(s => BIO[s.name].cls === cls)) {
        const b = el('button', 'pitem' + (game.sp === sp.id ? ' on' : '')); b.dataset.q = (sp.name + ' ' + BIO[sp.name].sci + ' ' + BIO[sp.name].group).toLowerCase();
        b.append(A.thumb(sp, 48, lookKey(), true)); const t = el('div'); t.innerHTML = '<b>' + sp.name + '</b><i>' + DIET[sp.diet] + '</i>'; b.append(t);
        b.onclick = () => { chooseSpecies(sp.id); $('picker').classList.remove('on'); };
        gr.append(b);
      }
      grp.append(gr); body.append(grp);
    }
    $('picker').classList.add('on'); setTimeout(() => $('pickQ').focus(), 30);
  }
  $('pickQ').oninput = () => { const q = $('pickQ').value.trim().toLowerCase(); $('pickBody').querySelectorAll('.pitem').forEach(b => b.style.display = !q || b.dataset.q.includes(q) ? '' : 'none'); $('pickBody').querySelectorAll('.pgroup').forEach(g => g.style.display = [...g.querySelectorAll('.pitem')].some(b => b.style.display !== 'none') ? '' : 'none'); };
  $('pickQ').onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Escape') $('picker').classList.remove('on'); };
  $('pickClose').onclick = () => $('picker').classList.remove('on');
  $('picker').onclick = (e) => { if (e.target === $('picker')) $('picker').classList.remove('on'); };

  // ---------- pointer input on the world ----------
  const ptrs = new Map(); let drag = null, pinch = null;
  view.addEventListener('pointerdown', (e) => {
    if (screen !== 'sGame') return;
    view.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) }; drag = null; return; }
    drag = { x: e.clientX, y: e.clientY, moved: false, button: e.button };
  });
  view.addEventListener('pointermove', (e) => {
    const p = ptrs.get(e.pointerId); if (p) { p.x = e.clientX; p.y = e.clientY; }
    if (screen !== 'sGame' || !game) return;
    if (pinch && ptrs.size === 2) { const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y); R.zoomAt(d / pinch.d, (a.x + b.x) / 2, (a.y + b.y) / 2); pinch.d = d; return; }
    if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (drag.moved || Math.hypot(dx, dy) > 5) { drag.moved = true; R.pan(dx, dy); drag.x = e.clientX; drag.y = e.clientY; view.style.cursor = 'grabbing'; } }
    const t = game.tool;
    R.ghost = t === 'place' ? { sp: game.sp, sx: e.clientX, sy: e.clientY, spread: game.amount > 1 ? 30 + game.amount * 3 : 0 } : null;
    R.brush = t === 'remove' ? { sx: e.clientX, sy: e.clientY, r: 70 } : t === 'food' ? { sx: e.clientX, sy: e.clientY, r: 40 } : null;
  });
  const up = (e) => {
    ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null;
    if (screen !== 'sGame' || !game || !drag) { drag = null; return; }
    const d = drag; drag = null; view.style.cursor = game.tool === 'select' ? '' : 'crosshair';
    if (d.moved || d.button !== 0) return;
    const w = game.w, p = R.toWorld(e.clientX, e.clientY);
    if (game.tool === 'select') { const o = R.pick(e.clientX, e.clientY); if (o) openCard(o); else closeCard(); }
    else if (game.tool === 'place') { w.intervene({ type: 'spawn', species: game.sp, count: game.amount, x: p.x, y: p.y, spread: game.amount > 1 ? 30 + game.amount * 3 : 0 }); game.hadLife = true; game.dirty = true; SFX.place(); A.prepare([SP[game.sp]], lookKey()); }
    else if (game.tool === 'remove') { w.intervene({ type: 'remove', x: p.x, y: p.y, r: 70 }); game.dirty = true; SFX.back(); }
    else if (game.tool === 'food') { w.intervene({ type: 'food', count: 40, x: p.x, y: p.y, spread: 40 }); game.dirty = true; SFX.place(); }
    updateStats();
  };
  view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up);
  view.addEventListener('pointerleave', () => { R.ghost = null; R.brush = null; });
  view.addEventListener('wheel', (e) => { if (screen !== 'sGame') return; e.preventDefault(); R.zoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0016)), e.clientX, e.clientY); }, { passive: false });
  $('radar').addEventListener('click', (e) => { if (!game) return; const r = $('radar').getBoundingClientRect(), p = R.radarToWorld((e.clientX - r.left) / r.width * 256, (e.clientY - r.top) / r.height * 256, 256); R.glide(p.x, p.y); });

  // ---------- keyboard ----------
  const keys = new Set();
  addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT') return;
    if ($('sOptions').classList.contains('on')) { if (e.key === 'Escape') closeOptions(); return; }
    if ($('sGuide').classList.contains('on')) { if (e.key === 'Escape') closeGuide(); return; }
    if (screen === 'sTitle') { menuKeys($('titleMenu'), e); return; }
    if (screen === 'sWorlds' && e.key === 'Escape') { dissolve(toTitle); return; }
    if (screen === 'sCreate' && e.key === 'Escape') { dissolve(() => { renderWorlds(); show('sWorlds'); }); return; }
    if (screen !== 'sGame' || !game) return;
    if ($('pause').classList.contains('on')) { if (e.key === 'Escape') closePause(); else menuKeys($('pauseMenu'), e); return; }
    if ($('picker').classList.contains('on')) { if (e.key === 'Escape') $('picker').classList.remove('on'); return; }
    const k = e.key.toLowerCase();
    if (e.key === 'Escape') { if (document.body.classList.contains('nohud')) document.body.classList.remove('nohud'); else if ($('card').classList.contains('on')) closeCard(); else openPause(); return; }
    if (k === ' ') { togglePlay(); e.preventDefault(); }
    else if (k === '.') stepOnce();
    else if (k === '[') setSpeed(game.si - 1);
    else if (k === ']') setSpeed(game.si + 1);
    else if (k === 'f') toggleFollow();
    else if (k === 'n') toggleNames();
    else if (k === 'v') setTool('select');
    else if (k === 'p') setTool('place');
    else if (k === 'x') setTool('remove');
    else if (k === 'o') overview();
    else if (k === 'h') document.body.classList.toggle('nohud');
    else if (k === 'g') openGuide();
    else if (k === '=' || k === '+') R.zoomAt(1.25);
    else if (k === '-') R.zoomAt(.8);
    else if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) { keys.add(k); e.preventDefault(); }
  });
  addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  addEventListener('blur', () => keys.clear());

  // ---------- creature card ----------
  let cardCanvas = null, brainOn = false, renaming = false;
  function openCard(o) { R.sel = o; R.follow = false; brainOn = false; renaming = false; for (const x of game.w.orgs) x.track = false; o.track = true; $('card').classList.add('on'); drawCard(true); }
  function closeCard() { if (R.sel) R.sel.track = false; R.sel = null; R.follow = false; $('card').classList.remove('on'); if (game && game.tab === 'view') drawTools(); }
  function drawCard(full) {
    const o = R.sel, C = $('card'); if (!o || !game) return;
    const sp = SP[o.genome.species], bio = BIO[sp.name], g = o.genome, maxE = game.w.maxEnergy(g), ef = Math.max(0, Math.min(1, o.energy / maxE));
    if (full) {
      C.innerHTML = '';
      C.append(el('button', 'xclose', 'x')); C.firstChild.onclick = closeCard; C.firstChild.title = 'Close';
      const top = el('div', 'card-top'); cardCanvas = el('canvas'); cardCanvas.width = cardCanvas.height = 192; top.append(cardCanvas);
      const nm = el('div'); nm.innerHTML = '<div class="cname" id="cdName"></div><div class="csci">after ' + bio.sci + '</div><div class="tags"><span class="tag">' + bio.group + '</span><span class="tag">' + DIET[sp.diet] + '</span><span class="tag pix" style="font-size:8px;padding-top:4px">#' + o.id + '</span></div>';
      top.append(nm); C.append(top);
      C.append(el('div', 'elab', '<span>Energy</span><span class="pix" id="cdE"></span>'));
      const eb = el('div', 'ebar'); eb.id = 'cdBar'; for (let i = 0; i < 16; i++) eb.append(el('i')); C.append(eb);
      const cs = el('div', 'cstats'); cs.id = 'cdStats'; C.append(cs);
      C.append(el('div', 'cline', '', ''));
      C.lastChild.id = 'cdLine';
      const bb = el('div', 'brainbox' + (brainOn ? ' on' : '')); bb.id = 'cdBrain'; const bc = el('canvas'); bc.width = 568; bc.height = 460; bb.append(bc); C.append(bb);
      const btns = el('div', 'cbtns');
      const bf = el('button', 'btn' + (R.follow ? ' on' : ''), R.follow ? 'Following' : 'Follow'); bf.onclick = toggleFollow;
      const bbr = el('button', 'btn' + (brainOn ? ' on' : ''), 'Brain'); bbr.onclick = () => { brainOn = !brainOn; drawCard(true); };
      const bs = el('button', 'btn', 'Study'); bs.onclick = () => openGuide('book', sp.id);
      const bn = el('button', 'btn', 'Rename'); bn.onclick = startRename;
      btns.append(bf, bbr, bs, bn); C.append(btns);
    }
    if (!renaming) $('cdName').textContent = game.meta.nick[o.id] || sp.name;
    $('cdE').textContent = Math.round(o.energy) + '/' + Math.round(maxE);
    [...$('cdBar').children].forEach((b, i) => b.classList.toggle('on', i < Math.round(ef * 16)));
    const st = [[(o.age / TPD).toFixed(1), 'days old'], [o.generation, 'generation'], [o.children, 'babies'], [o.eaten, 'food eaten'], [o.hunted, 'hunted'], [g.radius.toFixed(1), 'size'], [g.maxSpeed.toFixed(2), 'top speed'], [Math.round(g.sensorRange), 'sensors'], [o.crowd, 'neighbours']];
    $('cdStats').innerHTML = st.map(s => '<div><b>' + s[0] + '</b><span>' + s[1] + '</span></div>').join('');
    $('cdLine').textContent = game.w.lineageName(o.lineage);
  }
  function startRename() {
    const o = R.sel; if (!o) return; renaming = true; const box = $('cdName'); box.innerHTML = '';
    const inp = el('input'); inp.value = game.meta.nick[o.id] || SP[o.genome.species].name; inp.maxLength = 24;
    Object.assign(inp.style, { width: '100%', height: '32px', background: '#000', border: '2px solid #777', color: '#fff', font: '800 16px Syne', padding: '0 6px', outline: 'none' });
    const done = (ok) => { if (ok) { const v = inp.value.trim(); if (v && v !== SP[o.genome.species].name) game.meta.nick[o.id] = v; else delete game.meta.nick[o.id]; game.dirty = true; } renaming = false; drawCard(false); };
    inp.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') done(true); if (e.key === 'Escape') done(false); };
    inp.onblur = () => renaming && done(true);
    box.append(inp); inp.focus(); inp.select();
  }
  function drawCardCanvas(t) {
    const o = R.sel; if (!o || !cardCanvas) return; const g = cardCanvas.getContext('2d'), sp = SP[o.genome.species];
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, 192, 192); g.globalCompositeOperation = 'lighter';
    const P = A.palette(sp, lookKey()); g.globalAlpha = .4; g.drawImage(A.aura(P[0]), 6, 6, 180, 180);
    const meta = A.META[sp.family] || {}; A.drawCreature(g, sp, 96, 96, 58, meta.spin ? t * meta.spin * 6.283 : -.5, (t * .7) % 1, 1, lookKey());
    if (brainOn && o.trackInputs) drawBrain($('cdBrain').firstChild, o);
  }
  function drawBrain(c, o) {
    const g = c.getContext('2d'), W = c.width, Hh = c.height, w = o.genome.w, x = o.trackInputs, h = o.trackHidden, y = o.trackOutputs;
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = '#000'; g.fillRect(0, 0, W, Hh);
    const X0 = 170, X1 = 320, X2 = 430, iy = (i) => 30 + i * 50, hy = (j) => 60 + j * 68, oy = (k) => 100 + k * 130;
    let kk = 0; g.lineCap = 'round';
    for (let j = 0; j < 6; j++) for (let i = 0; i < 9; i++) { const v = w[kk++] * x[i], a = Math.min(1, Math.abs(v)); if (a < .05) continue; g.globalAlpha = a; g.strokeStyle = v > 0 ? '#2EE6FF' : '#FF2FD6'; g.lineWidth = 1 + a * 3; g.beginPath(); g.moveTo(X0, iy(i)); g.lineTo(X1, hy(j)); g.stroke(); }
    kk += 6;
    for (let k = 0; k < 3; k++) for (let j = 0; j < 6; j++) { const v = w[kk++] * h[j], a = Math.min(1, Math.abs(v)); if (a < .05) continue; g.globalAlpha = a; g.strokeStyle = v > 0 ? '#2EE6FF' : '#FF2FD6'; g.lineWidth = 1 + a * 3; g.beginPath(); g.moveTo(X1, hy(j)); g.lineTo(X2, oy(k)); g.stroke(); }
    const IN = ['food near', 'food angle', 'other near', 'other angle', 'other size', 'energy', 'crowding', 'light', 'last turn'], OUT = ['turn', 'thrust', 'baby'];
    const node = (nx, ny, v) => { g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = '#000'; g.strokeStyle = '#4a4a4a'; g.lineWidth = 2; g.beginPath(); g.arc(nx, ny, 9, 0, 6.283); g.fill(); g.stroke(); g.globalCompositeOperation = 'lighter'; const s = 12 + Math.abs(v) * 26; g.globalAlpha = Math.min(1, .2 + Math.abs(v)); g.drawImage(A.bead(v >= 0 ? '#2EE6FF' : '#FF2FD6'), nx - s / 2, ny - s / 2, s, s); };
    g.font = '600 23px Syne, sans-serif'; g.textBaseline = 'middle';
    for (let i = 0; i < 9; i++) { node(X0, iy(i), x[i]); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.textAlign = 'right'; g.fillStyle = Math.abs(x[i]) > .01 ? '#d8d8d8' : '#5a5a5a'; g.fillText(IN[i], X0 - 18, iy(i)); }
    for (let j = 0; j < 6; j++) node(X1, hy(j), h[j]);
    for (let k = 0; k < 3; k++) { node(X2, oy(k), y[k]); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.textAlign = 'left'; g.fillStyle = '#eee'; g.font = '800 25px Syne, sans-serif'; g.fillText(OUT[k], X2 + 18, oy(k) - 14); g.fillStyle = '#aaa'; g.font = '15px "Press Start 2P", monospace'; g.fillText((y[k] >= 0 ? '+' : '') + y[k].toFixed(2), X2 + 18, oy(k) + 18); g.font = '600 23px Syne, sans-serif'; }
  }

  // ---------- stats, log, toasts ----------
  function stat(v, l, warn) { return '<div class="stat' + (warn ? ' warn' : '') + '"><b>' + v + '</b><span>' + l + '</span></div>'; }
  function updateStats() {
    if (!game) return; const w = game.w, sp = new Set(); let gen = 0;
    for (const o of w.orgs) { sp.add(o.genome.species); if (o.generation > gen) gen = o.generation; }
    const real = game.running && game.tps ? Math.round(game.tps / 60) : null, want = SPEEDS[game.si] || 999;
    $('stats').innerHTML = stat(w.orgs.length, 'alive') + stat(sp.size, 'species') + stat(w.day.births, 'born today') + stat(w.day.deaths, 'died today') + stat(gen, 'generation') + stat(w.food.length, 'food') + stat(Math.round(w.daylight() * 100) + '%', 'sunlight') + (game.running && real != null && real < want * .8 && want >= 2 ? stat(real + 'X', 'real speed', true) : '');
    $('dayN').textContent = 'DAY ' + Math.floor(w.tick / TPD);
    $('dayFill').style.width = (w.tick % TPD) / TPD * 100 + '%';
  }
  function toast(text, tag) {
    const t = el('div', 'toast'); if (tag) t.append(el('span', 'pix', tag)); t.append(document.createTextNode(text)); $('toasts').append(t);
    while ($('toasts').childElementCount > 3) $('toasts').firstChild.remove();
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 450); }, 3200);
  }
  const logRows = [];
  function stamp(e) { return 'D' + e.day + ' ' + String(e.tick % TPD).padStart(3, '0'); }
  function logDraw(full) {
    if (!game) return; const list = $('logList');
    if (full) { list.innerHTML = ''; const evs = game.w.events.slice(-160).reverse(); for (const e of evs) list.append(logRow(e)); }
    sparkDraw();
  }
  function logRow(e) { const d = el('div', 'k-' + e.type); d.innerHTML = '<span class="pix">' + stamp(e) + '</span><span></span>'; d.lastChild.textContent = e.text; return d; }
  function sparkDraw() {
    const c = $('spark'), g = c.getContext('2d'), w = game.w, pts = w.history.map(h => h.population).concat([w.orgs.length]);
    g.clearRect(0, 0, c.width, c.height); if (pts.length < 2) { g.fillStyle = '#333'; g.fillRect(0, c.height - 2, c.width, 2); return; }
    const mx = Math.max(...pts, 10); g.strokeStyle = '#e6e6e6'; g.lineWidth = 3; g.shadowColor = '#fff'; g.shadowBlur = 8; g.beginPath();
    pts.forEach((v, i) => { const x = i / (pts.length - 1) * (c.width - 6) + 3, y = c.height - 4 - v / mx * (c.height - 12); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); g.shadowBlur = 0;
  }
  function pumpEvents() {
    const w = game.w; if (!w.events.length) return; const last = w.events[w.events.length - 1].seq; if (last <= game.lastSeq) return;
    const fresh = w.events.filter(e => e.seq > game.lastSeq); game.lastSeq = last;
    const logOn = $('log').classList.contains('on'), list = $('logList');
    for (const e of fresh) {
      if (logOn) { const row = logRow(e); list.prepend(row); if (fresh.length < 4) { const sp = row.lastChild, full = e.text; sp.textContent = ''; let i = 0; const ty = () => { if (i <= full.length && sp.isConnected) { sp.textContent = full.slice(0, i); i += 2; SFX.type(); setTimeout(ty, 22); } }; ty(); } }
      if ((e.type === 'first' || e.type === 'species-gone') && performance.now() - game.lastToast > 1200) { game.lastToast = performance.now(); toast(e.text.split(':')[0], 'DAY ' + e.day); if (e.type === 'first') SFX.chime(); }
      if (e.type === 'day') sparkDraw();
    }
    while (list.childElementCount > 200) list.lastChild.remove();
  }

  // ---------- pause, save, quit ----------
  function openPause() { if (!game) return; game.wasRunning = game.running; game.running = false; $('pause').classList.add('on'); $('pauseKick').textContent = 'PAUSED  DAY ' + Math.floor(game.w.tick / TPD); selMenu($('pauseMenu'), 0); drawTools(); }
  function closePause() { $('pause').classList.remove('on'); if (game) { game.running = !!game.wasRunning; drawTools(); } }
  $('pauseMenu').addEventListener('pointerover', (e) => { const b = e.target.closest('button'); if (b) selMenu($('pauseMenu'), [...$('pauseMenu').children].indexOf(b)); });
  $('pauseMenu').onclick = async (e) => {
    const b = e.target.closest('button'); if (!b) return; const p = b.dataset.p;
    if (p === 'resume') closePause();
    else if (p === 'save') { await saveGame(false); }
    else if (p === 'guide') openGuide();
    else if (p === 'options') openOptions();
    else if (p === 'quit') { await saveGame(true); tvOff(); }
    else if (p === 'drop') { if (b.textContent.indexOf('again') < 0) { b.lastChild.textContent = 'Click again to quit'; return; } $('pause').classList.remove('on'); tvOff(); }
  };
  function tvOff() {
    SFX.tvoff(); document.body.classList.add('tvoff');
    setTimeout(() => { document.body.classList.remove('tvoff'); $('pause').classList.remove('on'); const b = $('pauseMenu').querySelector('[data-p=drop]'); b.lastChild.textContent = 'Quit without saving'; closeCard(); $('log').classList.remove('on'); toTitle(); }, 700);
  }
  async function saveGame(quiet) {
    if (!game) return false; const g = game, w = g.w;
    const snap = R.snapshot(), state = await pack(w.serialize());
    const ok = store.set(P + 'w.' + g.meta.id, JSON.stringify({ meta: g.meta, state }));
    if (!ok) { toast('Could not save: browser storage is full. Delete an old world and try again.'); return false; }
    const idx = getIndex().filter(x => x.id !== g.meta.id);
    idx.push({ id: g.meta.id, name: g.meta.name, mode: g.meta.mode, type: g.meta.type, day: Math.floor(w.tick / TPD), pop: w.orgs.length, created: g.meta.created, played: Date.now(), snap });
    if (!setIndex(idx)) { idx[idx.length - 1].snap = ''; setIndex(idx); }
    g.dirty = false; if (!quiet) toast('Saved', 'DAY ' + Math.floor(w.tick / TPD)); return true;
  }

  // ---------- options ----------
  let optFrom = null;
  function openOptions() {
    const rows = $('optRows'); rows.innerHTML = '';
    const row = (label, items, cur, on) => { const r = el('div', 'optrow'); r.append(el('div', 'ol', label)); const s = el('div', 'seg'); seg(s, items.map(i => i[1]), items.find(i => i[0] === cur)[1], (v) => { on(items.find(i => i[1] === v)[0]); saveOpts(); applyOpts(); openOptions(); if (game) drawTools(); }); r.append(s); rows.append(r); };
    row('Look', [['neon', 'Neon Reef'], ['prism', 'Prism'], ['abyss', 'Abyss']], opts.look, v => opts.look = v);
    row('HUD', [['brutal', 'Brutal'], ['terminal', 'Terminal']], opts.hud, v => opts.hud = v);
    row('Effects', [['high', 'High'], ['medium', 'Medium'], ['low', 'Low']], opts.fx, v => opts.fx = v);
    row('Sound', [[true, 'On'], [false, 'Off']], opts.sound, v => opts.sound = v);
    row('Names', [[true, 'On'], [false, 'Off']], opts.names, v => opts.names = v);
    $('sOptions').classList.add('on');
  }
  function closeOptions() { $('sOptions').classList.remove('on'); }
  $('optDone').onclick = closeOptions;

  // ---------- the guide ----------
  let guideFrom = null, guideWasRunning = false, gCur = null;
  function openGuide(id, spId) {
    if (game) { guideWasRunning = $('pause').classList.contains('on') ? !!game.wasRunning : game.running; game.running = false; }
    buildSide(); $('sGuide').classList.add('on'); showChapter(id || gCur || 'welcome', spId);
  }
  function closeGuide() { $('sGuide').classList.remove('on'); $('gDoc').innerHTML = ''; if (game && !$('pause').classList.contains('on')) { game.running = guideWasRunning; drawTools(); } }
  $('gClose').onclick = closeGuide;
  function buildSide() {
    const s = $('gSide'); if (s.childElementCount) return;
    s.append(el('div', 'gt', 'Guide')); let sec = null;
    for (const ch of window.GUIDE) {
      if (ch.sec !== sec) { sec = ch.sec; s.append(el('div', 'gsec', sec)); }
      const a = el('a', '', '<i class="parrow"></i>' + ch.title); a.dataset.id = ch.id; a.tabIndex = 0;
      a.onclick = () => showChapter(ch.id); a.onkeydown = (e) => { if (e.key === 'Enter') showChapter(ch.id); };
      s.append(a);
    }
  }
  function showChapter(id, spId) {
    const list = window.GUIDE, i = list.findIndex(c => c.id === id), ch = list[i]; if (!ch) return; gCur = id;
    $('gSide').querySelectorAll('a').forEach(a => a.classList.toggle('on', a.dataset.id === id));
    const doc = $('gDoc'); doc.innerHTML = ch.html; doc.classList.toggle('wide', id === 'book');
    if (id === 'book') buildBook(doc, spId);
    doc.querySelectorAll('.lab[data-lab]').forEach(box => { const f = window.Labs[box.dataset.lab]; if (f) f(box); });
    const nav = el('div', 'gnext');
    if (i > 0) { const b = el('button', 'btn sm ghost', 'Back: ' + list[i - 1].title); b.onclick = () => showChapter(list[i - 1].id); nav.append(b); } else nav.append(el('span'));
    if (i < list.length - 1) { const b = el('button', 'btn sm', 'Next: ' + list[i + 1].title); b.onclick = () => showChapter(list[i + 1].id); nav.append(b); }
    doc.append(nav); $('gMain').scrollTop = 0;
  }
  function traitBars(sp) { return '<div class="traits">' + [['size', sp.size], ['speed', sp.speed], ['senses', sp.sense]].map(([n, v]) => '<div>' + n + '<span class="tb">' + [1, 2, 3].map(k => '<i class="' + (k <= v ? 'on' : '') + '"></i>').join('') + '</span></div>').join('') + '</div>'; }
  function buildBook(doc, spId) {
    if (spId != null) return bookDetail(doc, spId);
    doc.innerHTML = '<p class="kick">CREATURE BOOK</p><h1>All 49 creatures</h1><p class="lead">Every species is modelled on a real organism. Choose one to see what it is, how it lives and why its game body is built the way it is.</p>';
    const f = el('div', 'seg bookfilter'), grid = el('div', 'bookgrid'); doc.append(f, grid);
    const fill = (cls) => {
      seg(f, ['All', 'Bacteria', 'Protists', 'Algae', 'Animals'], cls, fill); grid.innerHTML = '';
      for (const sp of SP.filter(s => cls === 'All' || BIO[s.name].cls === cls)) {
        const b = el('button', 'bcard'); b.append(A.thumb(sp, 176, lookKey(), true));
        const t = el('div'); t.innerHTML = '<b>' + sp.name + '</b><div class="s">' + BIO[sp.name].sci + '</div><div class="g">' + BIO[sp.name].group + ', ' + DIET[sp.diet].toLowerCase() + '</div>' + traitBars(sp); b.append(t);
        b.onclick = () => { $('gDoc').innerHTML = ''; bookDetail($('gDoc'), sp.id); $('gMain').scrollTop = 0; };
        grid.append(b);
      }
    };
    fill('All');
  }
  function bookDetail(doc, id) {
    const sp = SP[id], bio = BIO[sp.name];
    doc.innerHTML = '<p class="kick">CREATURE BOOK</p>';
    const d = el('div', 'bdetail'), c = el('canvas'); c.width = c.height = 640; d.append(c);
    const t = el('div'); t.innerHTML = '<h1 style="margin-top:0">' + sp.name + '</h1><p class="lead">' + bio.sci + '</p><p><b>' + bio.group + '.</b> ' + DIET[sp.diet] + ' in the game.</p>' + traitBars(sp) + '<h2>The real organism</h2><p>' + bio.fact + '</p><h2>Why it plays this way</h2><p>' + bio.why + '</p>';
    d.append(t); doc.append(d);
    const bar = el('div', 'mbar'); const back = el('button', 'btn', 'All creatures'); back.onclick = () => showChapter('book'); bar.append(back);
    if (game && game.meta.mode === 'Creative') { const pl = el('button', 'btn primary', 'Place in the world'); pl.onclick = () => { closeGuide(); chooseSpecies(id); }; bar.append(pl); }
    doc.append(bar);
    const g = c.getContext('2d'), P = A.palette(sp, lookKey()), meta = A.META[sp.family] || {}, t0 = performance.now();
    const fr = (now) => { if (!c.isConnected) return; const tt = (now - t0) / 1000; g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = '#000'; g.fillRect(0, 0, 640, 640); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .45; g.drawImage(A.aura(P[0]), 20, 20, 600, 600); A.drawDots(g, A.dots(sp, meta.anim ? (tt * .7) % 1 : 0, lookKey()), 320, 320, 180, meta.spin ? tt * meta.spin * 6.283 : (['coral', 'fruiting'].includes(sp.family) ? -Math.PI / 2 : -.35), 1, true); requestAnimationFrame(fr); };
    requestAnimationFrame(fr);
  }

  // ---------- the loop ----------
  let last = performance.now(), statT = 0, cardT = 0;
  // if the computer struggles with the High effects, step down once (the player can switch back in Options)
  const perf = { t: 0, n: 0, done: !!window.__noAutoFx };
  function watchPerf(dt) {
    if (perf.done || screen !== 'sGame' || opts.fx !== 'high' || document.hidden) { perf.t = 0; perf.n = 0; return; }
    perf.t += dt; perf.n++;
    if (perf.t > 5) { if (perf.n / perf.t < 32) { opts.fx = 'medium'; saveOpts(); applyOpts(); toast('Effects set to Medium so the world runs smoothly'); } perf.done = true; }
  }
  function frame(now) {
    const dt = Math.min(.1, (now - last) / 1000); last = now; watchPerf(dt);
    const w = R.world;
    if (screen !== 'sGame' && w === titleWorld && titleWorld) { titleWorld.step(); if (titleWorld.orgs.length < 60) { titleWorld = makeTitleWorld(); R.setWorld(titleWorld, true); } }
    if (game && screen === 'sGame') {
      const g = game, gw = g.w;
      for (const k of keys) { const s = 600 * dt; if (k === 'w' || k === 'arrowup') R.pan(0, s); if (k === 's' || k === 'arrowdown') R.pan(0, -s); if (k === 'a' || k === 'arrowleft') R.pan(s, 0); if (k === 'd' || k === 'arrowright') R.pan(-s, 0); }
      if (g.running) {
        const t0 = performance.now(); let n = 0;
        if (g.jump != null) {
          while (performance.now() - t0 < 30 && gw.tick < g.jump * TPD) { gw.step(); n++; }
          if (gw.tick >= g.jump * TPD) { g.jump = null; g.running = false; drawTools(); toast('Arrived', 'DAY ' + Math.floor(gw.tick / TPD)); }
          R.interp = 1; R.quiet = true;
        } else {
          const sp = SPEEDS[g.si];
          if (sp === 0) { while (performance.now() - t0 < 14) { gw.step(); n++; } g.acc = 0; R.interp = 1; }
          else {
            g.acc += dt * 60 * sp; const owe = Math.floor(g.acc), smooth = sp <= 1;
            while (n < owe && performance.now() - t0 < 14) { if (smooth && n === owe - 1) recordPrev(); gw.step(); n++; }
            g.acc -= n; if (g.acc > 60 * sp * .25) g.acc = 0;
            R.interp = smooth ? Math.min(1, g.acc) : 1;
          }
          R.quiet = SPEEDS[g.si] === 0 || SPEEDS[g.si] >= 50;
        }
        g.tpsN += n; g.tpsT += dt; if (g.tpsT > .5) { g.tps = g.tpsN / g.tpsT; g.tpsN = 0; g.tpsT = 0; }
        if (n) g.dirty = true;
        if (!gw.orgs.length && g.hadLife && !g.ended) { g.ended = true; toast('Life has ended in this world'); }
        if (gw.orgs.length) g.ended = false;
      } else R.interp = 1;
      pumpEvents();
      statT += dt; if (statT > .25) { statT = 0; updateStats(); }
      cardT += dt; if (cardT > .2 && R.sel) { cardT = 0; if (!renaming) drawCard(false); }
    }
    R.update(dt); R.draw(dt);
    if (game && screen === 'sGame') { R.radar($('radar'), R.time); if (R.sel) drawCardCanvas(R.time); }
    requestAnimationFrame(frame);
  }

  // ---------- boot ----------
  window.__life = { R, get game() { return game; }, openGuide, toTitle, startGame, TYPES, E };
  (async function boot() {
    applyOpts(); show('sLoad'); loadOn = true; requestAnimationFrame(loadFrame);
    try { await Promise.race([document.fonts && document.fonts.ready, new Promise(r => setTimeout(r, 1500))]); } catch (e) {}
    setLoad(0, 'Growing 49 creatures');
    await A.prepare(SP, lookKey(), (k) => setLoad(k * .9));
    setLoad(.95, 'Starting the world'); titleWorld = makeTitleWorld();
    setLoad(1); await new Promise(r => setTimeout(r, 350)); loadOn = false;
    requestAnimationFrame(frame);
    dissolve(toTitle);
  })();
})();
