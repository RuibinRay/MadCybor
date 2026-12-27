// PROTOTYPE - NOT FOR PRODUCTION
// Question: Is learning five very different vehicles through graded exams in one big neon world, then fighting on foot, fun for a whole rank?
// Date: 2026-12-25
// Survival. By day you look for material in the town of SIFR and make things of it at a bench, by night NULL comes for you, more of it
// each time, and you have one life. Materials, recipes and weapons are invented: they are made of names out of a maths book.
'use strict';

// ---- What things are made of ------------------------------------------------------------------------------------------------------------------
const STUFF = { plate: { n: 'PLATE', c: '#c9d6ee' }, coil: { n: 'COIL', c: '#ffb020' }, prism: { n: 'PRISM', c: '#19e3ff' }, core: { n: 'NULL CORE', c: '#ff5adf' } }, STUFFS = Object.keys(STUFF);
for (const k of STUFFS) STUFF[k].fx = new THREE.Color(STUFF[k].c);
/**
 * All the bench can make. kind: arm (a weapon), pow (the weapon in your hands, better), now (used at once), kit (you put it up in the
 * yard), men (friends). old: known from the start. Every other one has to be learned from a blueprint that lies in the town.
 */
const RECIPES = [
  { id: 'divider', kind: 'arm', old: true, cost: { plate: 4, coil: 2 }, say: 'Ten pieces at once. Close by, nothing is better.' },
  { id: 'sine', kind: 'arm', cost: { plate: 3, coil: 4, prism: 3 }, say: 'A wave of light that goes through all of them. It is strongest at its crest.' },
  { id: 'tangent', kind: 'arm', cost: { plate: 5, coil: 2, prism: 4 }, say: 'One shot, very far, very hard. Look through its scope.' },
  { id: 'chain', kind: 'arm', cost: { plate: 3, coil: 7, prism: 2, core: 1 }, say: 'It takes the one you look at, then the next one, then the next.' },
  { id: 'factorial', kind: 'arm', cost: { plate: 8, coil: 4, core: 1 }, say: 'One shell becomes three, and each of the three once more.' },
  { id: 'disc', kind: 'arm', cost: { plate: 9, prism: 3, core: 2 }, say: 'It cuts through whoever is in the way and comes back from every wall.' },
  { id: 'square', kind: 'pow', n: 'SQUARE MY WEAPON', eq: 'x → x · x', cost: { coil: 4, prism: 3, core: 1 }, say: 'The weapon in your hands, times itself. It hits much harder for the rest of your life.' },
  { id: 'rounds', kind: 'now', old: true, n: 'ROUNDS', eq: 'x + n', cost: { plate: 3, coil: 2 }, say: 'Fills up every weapon you have.' },
  { id: 'nades', kind: 'now', old: true, n: 'INTEGRALS', eq: '∫ f(x) dx', cost: { plate: 2, coil: 2 }, say: 'Four grenades, as many as you can carry.' },
  { id: 'mend', kind: 'now', old: true, n: 'MENDING', eq: 'x → 1', cost: { coil: 1, prism: 1 }, say: 'Makes you whole again.' },
  { id: 'wall', kind: 'kit', old: true, n: 'WALL', eq: 'x ≥ 0', cost: { plate: 5 }, say: 'Nothing gets past zero. One of them closes the gap in the south wall. Their shots wear it down.' },
  { id: 'turret', kind: 'kit', n: 'TURRET', eq: 'θ = atan2(Δx, Δz)', cost: { plate: 5, coil: 4 }, say: 'Turns to whoever comes, and does not sleep. They will shoot at it instead of you.' },
  { id: 'slow', kind: 'kit', n: 'ASYMPTOTE', eq: 'v = −k · d', cost: { coil: 3, prism: 4 }, say: 'The nearer they come to its middle, the slower they go. They never arrive.' },
  { id: 'sum', kind: 'men', n: 'TWO CADETS', eq: 'Σ = you + 2', cost: { plate: 2, coil: 2, prism: 2, core: 1 }, say: 'Two friends come through the gate and hold the yard with you for as long as they stand.' },
];
/** In this order the blueprints are found. */
const PRINTS = ['turret', 'sine', 'tangent', 'slow', 'square', 'chain', 'sum', 'factorial', 'disc'];
const recipe = id => RECIPES.find(r => r.id === id), craftName = r => r.n || ARMS[r.id].name, craftEq = r => r.eq || ARMS[r.id].eq;
/** What it costs now. */
const costOf = r => { const o = {}; for (const k in r.cost) o[k] = Math.max(1, Math.round(r.cost[k] * tune.craft_cost)); return o; };
const knows = r => !!r.old || SAVE.all || (SAVE.known || []).includes(r.id);
const nightsText = n => (n === 0 ? 'NO NIGHT' : n === 1 ? 'ONE NIGHT' : n + ' NIGHTS');
/** What lies in the town each day, close to the yard and far from it: the rare things are a long way off. */
const CLOSEBY = [['plate', 4], ['coil', 3], ['plate', 4], ['prism', 2], ['coil', 3], ['plate', 4], ['coil', 3], ['plate', 4]], FARAWAY = [['prism', 3], ['core', 1], ['plate', 6], ['prism', 3], ['coil', 5], ['prism', 3]];
/** Where things can stand in the yard, in metres from the middle of the town: [what, x, z, turned]. No wall there ever shuts the last way in. */
const SLOTS = [['turret', 54, -60.4, -1.57], ['turret', 54, -71.8, -1.57], ['turret', 75, -45.5, 0], ['turret', 87, -45.5, -0.5], ['wall', 79.2, -36.3, 0], ['wall', 42.4, -67.9, 1.5708], ['wall', 57.6, -66, 1.5708], ['wall', 75, -51.5, 0], ['slow', 35.4, -66, 0], ['slow', 79.2, -42.5, 0]];

// ---- What they look like -------------------------------------------------------------------------------------------------------------------------
/** A chest with a band in the colour of what is in it. */
MODEL.cache = k => {
  const c = STUFF[k].c, M = new Model('#59604f', c, { metal: 0.25, rough: 0.7, edgeK: 0.25 }); piece('cache:' + k, q => { q.box(1.02, 0.5, 0.62, 0, 0.3, 0, '#59604f', { edge: 0.4 }); q.frus(1.06, 0.66, 0.94, 0.5, 0.13, 0, 0.55, 0, '#4a5043', { edge: 0.4 }); for (const s of [-1, 1]) { q.box(0.09, 0.56, 0.68, s * 0.34, 0.33, 0, '#33382e', { edge: 0.2 }); q.box(0.05, 0.05, 0.2, s * 0.55, 0.42, 0, '#23271f', { edge: 0 }); } q.box(0.5, 0.13, 0.02, 0, 0.36, 0.315, c, { edge: 0, glow: 0.55, lit: true }); q.box(0.5, 0.13, 0.02, 0, 0.36, -0.315, c, { edge: 0, glow: 0.55, lit: true }); q.box(0.4, 0.02, 0.3, 0, 0.69, 0, c, { edge: 0, glow: 0.55, lit: true }); }, M.m, M.g); M.shadow(1.1, 0.8); return M;
};
/** A blueprint: a sheet of white lines on blue that turns in the air. */
MODEL.print = () => {
  const M = new Model('#1c4fb4', 0x9fc4ff, { metal: 0, rough: 0.8, edgeK: 0.4 }); M.core = grp(M.g, 0, 1.15, 0); piece('print', q => { q.box(0.86, 0.6, 0.012, 0, 0, 0, '#1c4fb4', { edge: 0.8, glow: 0.35, lit: true }); for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) q.box(0.78, 0.006, 0.004, 0, -0.24 + i * 0.12, s * 0.008, '#8fb8ff', { edge: 0, glow: 0.7, lit: true }); for (let i = 0; i < 7; i++) q.box(0.006, 0.52, 0.004, -0.36 + i * 0.12, 0, s * 0.008, '#8fb8ff', { edge: 0, glow: 0.7, lit: true }); q.ring(0.16, 0.011, 30, 5, -0.1, 0.02, s * 0.012, '#ffffff', { edge: 0, glow: 1, lit: true }); q.box(0.3, 0.014, 0.006, 0.19, 0.02, s * 0.012, '#ffffff', { edge: 0, glow: 1, lit: true }); } }, M.m, M.core); return M;
};
/** The turret: a sentry of ours, in the blue of the academy. */
MODEL.turret = () => {
  const A = ALLY, M = new Model(A.hull, A.edge, { metal: 0.4, rough: 0.5 }); piece('turret:base', k => { for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + 0.5; k.box(0.14, 0.12, 1, Math.sin(a) * 0.62, 0.1, Math.cos(a) * 0.62, '#4b5664', { ry: a, edge: 0.4 }); k.cyl(0.13, 0.17, 0.08, 8, Math.sin(a) * 1.08, 0.04, Math.cos(a) * 1.08, '#333c48', { edge: 0.3 }); } k.cyl(0.42, 0.3, 0.3, 10, 0, 0.26, 0, '#5d6a7a', { edge: 0.5 }); k.cyl(0.17, 0.14, 1.1, 10, 0, 0.95, 0, '#8492a4', { edge: 0.3 }); k.cyl(0.24, 0.24, 0.07, 12, 0, 0.72, 0, A.glow, { glow: 0.8, lit: true, edge: 0 }); }, M.m, M.g);
  M.turret = grp(M.g, 0, 1.75, 0); M.gun = grp(M.turret); piece('turret:head', k => { k.box(0.62, 0.42, 0.7, 0, 0, 0, '#5d6a7a', { edge: 0.6 }); k.frus(0.5, 0.56, 0.34, 0.4, 0.14, 0, 0.21, -0.02, '#4b5664', { edge: 0.4 }); k.box(0.34, 0.12, 0.04, 0, 0.05, 0.36, A.glow, { glow: 0.9, lit: true, edge: 0 }); k.both(q => { q.box(0.17, 0.26, 0.76, 0.5, 0, 0.12, '#3d4856', { edge: 0.5 }); q.cyl(0.05, 0.05, 0.95, 8, 0.5, 0, 0.9, '#aab6c6', { ax: 'z', edge: 0.2 }); q.cyl(0.075, 0.075, 0.16, 8, 0.5, 0, 1.32, '#333c48', { ax: 'z', edge: 0.3 }); }); }, M.m, M.gun); M.shadow(2.2, 2.2); return M;
};
/** Three plates on feet, as high as your chest. */
MODEL.barrier = () => {
  const M = new Model('#5d6a7a', 0x19e3ff, { metal: 0.35, rough: 0.6, edgeK: 0.3 }); piece('barrier', k => { for (const s of [-1, 0, 1]) { k.box(1.02, 1.16, 0.16, s * 1.07, 0.62, 0, s ? '#66727f' : '#5a6572', { edge: 0.5 }); k.box(0.86, 0.14, 0.2, s * 1.07, 1.0, 0, '#ffb020', { edge: 0 }); for (let i = 0; i < 4; i++) k.box(0.1, 0.145, 0.205, s * 1.07 - 0.33 + i * 0.22, 1.0, 0, '#22282f', { edge: 0 }); k.box(0.7, 0.05, 0.19, s * 1.07, 0.34, 0, '#3b444e', { edge: 0 }); } for (const s of [-1.5, -0.54, 0.54, 1.5]) for (const e of [-1, 1]) k.box(0.09, 0.95, 0.09, s, 0.42, e * 0.3, '#3b444e', { rx: e * -0.42, edge: 0.3 }); }, M.m, M.g); M.shadow(3.4, 1.1); return M;
};
/** Rings on the ground that crowd towards an edge they never reach: each closes half of what is left. */
MODEL.asymptote = () => { const M = new Model('#22315a', 0x19e3ff, { metal: 0.2, rough: 0.6, edgeK: 0.3 }), R = tune.slow_reach; M.core = grp(M.g); piece('asymptote', k => { for (let i = 1; i < 8; i++) k.ring(R * (1 - Math.pow(0.5, i)), 0.05 - i * 0.004, 72, 4, 0, 0.05, 0, i % 2 ? '#19e3ff' : '#9ff3ff', { rx: Math.PI / 2, glow: 0.9, lit: true, edge: 0 }); }, M.m, M.core); piece('asymptote:post', k => { k.cyl(0.26, 0.34, 0.16, 12, 0, 0.08, 0, '#4b5664', { edge: 0.4 }); k.cyl(0.09, 0.09, 0.5, 8, 0, 0.4, 0, '#8492a4', { edge: 0.2 }); k.ball(0.15, 0, 0.74, 0, '#19e3ff', { glow: 1, lit: true, edge: 0, detail: 2 }); }, M.m, M.g); return M; };

/** A sentry on your side. Its shots count for more than a friend's rifle. */
class Turret extends Sentry {
  constructor(o) { super(Object.assign({ side: 'you', aware: true, war: true, M: MODEL.turret() }, o)); this.name = 'TURRET'; this.max = this.hp = tune.turret_hp; this.loot = ''; this.big = 1; }
  bolt(x, y, z, o = {}) { super.bolt(x, y, z, Object.assign({ dmg: tune.turret_power }, o)); }
}
KINDS.turret = Turret; FOE_NAMES.turret = 'TURRET';

// ---- The three weapons that only exist when somebody makes them ----------------------------------------------------------------------------------
for (const id of ['sine', 'chain', 'disc']) ARMS[id].fx = new THREE.Color(ARMS[id].c).multiplyScalar(MAP.field ? 2 : 1.3); // their light keeps its colour by day, too
/** Light that jumps: a jagged line from one point to another, white inside. */
function zap(ax, ay, az, bx, by, bz, c, w = 0.05, life = 0.12) { const d = Math.hypot(bx - ax, by - ay, bz - az), n = clamp(Math.round(d / 1.1), 3, 11), j = Math.min(0.5, d * 0.05); let x = ax, y = ay, z = az; for (let i = 1; i <= n; i++) { const t = i / n, k = i < n ? j : 0, u = lerp(ax, bx, t) + (vr() - 0.5) * 2 * k, v = lerp(ay, by, t) + (vr() - 0.5) * 2 * k, q = lerp(az, bz, t) + (vr() - 0.5) * 2 * k; FX.beam(x, y, z, u, v, q, w, c, life, 0.8); FX.beam(x, y, z, u, v, q, w * 0.3, HOTWHITE, life, 1); x = u; y = v; z = q; } }
const HOTWHITE = new THREE.Color(2.4, 2.4, 2.4);
/** A strip of light through a row of points, always turned to the eye. */
class Ribbon {
  constructor(world, n, color, k) { this.n = n; this.p = new Float32Array(n * 6); const g = this.geo = new THREE.BufferGeometry(), I = []; g.setAttribute('position', new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage)); for (let i = 0; i < n - 1; i++) { const q = i * 2; I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } g.setIndex(I); this.m = glowMat(color, 1); this.c = this.m.color.clone(); this.k = k; const o = this.o = new THREE.Mesh(g, this.m); o.frustumCulled = false; o.visible = false; world.add(o); }
  /** P: the points, three numbers each. wide(i): half the width at point i. bright: how strong the light is now. */
  set(P, wide, bright) {
    const n = this.n, p = this.p, e = VIEW.at; for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1) * 3, b = Math.min(n - 1, i + 1) * 3, j = i * 3, x = P[j], y = P[j + 1], z = P[j + 2], tx = P[b] - P[a], ty = P[b + 1] - P[a + 1], tz = P[b + 2] - P[a + 2], ex = x - e.x, ey = y - e.y, ez = z - e.z; let sx = ty * ez - tz * ey, sy = tz * ex - tx * ez, sz = tx * ey - ty * ex; const l = wide(i) / (Math.hypot(sx, sy, sz) || 1); sx *= l; sy *= l; sz *= l; const q = i * 6; p[q] = x + sx; p[q + 1] = y + sy; p[q + 2] = z + sz; p[q + 3] = x - sx; p[q + 4] = y - sy; p[q + 5] = z - sz; }
    this.geo.attributes.position.needsUpdate = true; this.m.color.copy(this.c).multiplyScalar(this.k * bright); this.o.visible = true;
  }
}
/** SINE: a beam that goes through everybody on its line. Its strength rises and falls like the wave it is drawn as. */
ARMS.sine.tool = (f, K, S, d, e, mx, my, mz, c) => {
  const ox = e.x, oy = e.y, oz = e.z, ph = f.fired * K.rate * tune.sine_omega, dm = f.force(K) * (1 + Math.sin(ph)), end = rayWorld(ox, oy, oz, d.x, d.y, d.z, K.range), box = RAY.box, wx = RAY.x, wy = RAY.y, wz = RAY.z, nx = RAY.nx, ny = RAY.ny, nz = RAY.nz, L = []; for (const u of GAME.units) { if (!u.on || u.side !== 'foe') continue; const k = u.sweep(ox, oy, oz, ox + d.x * end, oy + d.y * end, oz + d.z * end, 0.1 + c.soft * 0.1); if (k >= 0) L.push([k * end, u, u.part]); }
  L.sort((a, b) => a[0] - b[0]); let k = 1; for (const [t, u, part] of L.slice(0, 5)) { const x = ox + d.x * t, y = oy + d.y * t, z = oz + d.z * t; SHOT.strike(u, dm * k, S, x, y, z, part); FX.burst(x, y, z, 4, 5, S.c, { size: 0.1, life: 0.2 }); k *= tune.sine_through; }
  if (end < K.range) { if (box && box.ref && box.ref.hurt) box.ref.hurt(dm, S); if (f.fired % 3 === 0) { if (MAP.field) AIR.hit(wx, wy, wz, nx, ny, nz); else FX.burst(wx, wy, wz, 3, 4, S.c, { size: 0.16, life: 0.25 }); } }
  CRAFT.ray = { t: GAME.t, far: Math.min(end, 100), k: 0.62 + 0.38 * Math.sin(ph) }; // the wave itself is drawn in every picture, not only when it bites
};
/** CHAIN RULE: the one you look at, then whoever stands near it, then whoever stands near that one. */
ARMS.chain.tool = (f, K, S, d, e, mx, my, mz, c) => {
  const ox = e.x, oy = e.y, oz = e.z, wall = rayWorld(ox, oy, oz, d.x, d.y, d.z, K.range); let u = null, b = 1e9; const free = w => w.on && w.side === 'foe' && !w.hidden; for (const w of GAME.units) { if (!free(w)) continue; const x = w.p.x - ox, y = w.my - oy, z = w.p.z - oz, l = Math.hypot(x, y, z); if (l > K.range) continue; const a = Math.acos(clamp((x * d.x + y * d.y + z * d.z) / (l || 1), -1, 1)); if (a > tune.chain_cone + (w.r + c.soft * 0.3) / Math.max(2, l) || a * 40 + l * 0.05 > b || !sees(ox, oy, oz, w.p.x, w.my, w.p.z)) continue; b = a * 40 + l * 0.05; u = w; }
  f.links = 0; if (!u) { const l = Math.min(wall, 13); zap(mx, my, mz, ox + d.x * l, oy + d.y * l, oz + d.z * l, S.c, 0.022, 0.14); return; } const met = new Set(); let x = mx, y = my, z = mz, dm = f.force(K);
  while (u && f.links < tune.chain_links) { const ux = u.p.x, uy = u.my, uz = u.p.z; met.add(u); f.links++; zap(x, y, z, ux, uy, uz, S.c, f.links > 1 ? 0.075 : 0.045, 0.2); SHOT.strike(u, dm, S, ux, uy, uz, null); FX.burst(ux, uy, uz, 9, 6, S.c, { size: 0.13, life: 0.3 }); dm *= tune.chain_less; x = ux; y = uy; z = uz; let q = null, l = tune.chain_reach; for (const w of GAME.units) { if (!free(w) || met.has(w)) continue; const g = Math.hypot(w.p.x - x, w.my - y, w.p.z - z); if (g < l + w.r && sees(x, y + 0.3, z, w.p.x, w.my + 0.3, w.p.z)) { l = g; q = w; } } u = q; }
};
/** PI DISC: thrown flat. It goes on through whoever it cuts, and off every wall towards the next one. */
ARMS.disc.tool = (f, K, S, d, e) => { const s = f.reach(0.6); CRAFT.discs.push({ x: e.x + d.x * s, y: e.y + d.y * s - 0.1, z: e.z + d.z * s, px: e.x, py: e.y, pz: e.z, dx: d.x, dy: d.y, dz: d.z, t: 0, left: tune.disc_walls, dm: f.force(K), S, met: new Map() }); if (CRAFT.discs.length > CRAFT.N) CRAFT.discs.shift(); };

// ---- The yard, what is in it and what you carry ---------------------------------------------------------------------------------------------------
const CRAFT = {
  N: 14, NW: 150, ray: null, discs: [], have: { plate: 0, coil: 0, prism: 0, core: 0 }, kits: {}, slots: [], boxes: [], prints: [], blocks: [], o: null,
  init(world) { const o = this.o = new THREE.InstancedMesh(warGeo('arm_disc', 'disc'), hardMat({ metal: 0.4, rough: 0.4, edge: '#ffd37a' }), this.N); this.w1 = new Ribbon(world, this.NW, ARMS.sine.c, 0.5); this.w2 = new Ribbon(world, this.NW, '#ffffff', 2.2); this.wp = new Float32Array(this.NW * 3); o.count = 0; o.frustumCulled = false; world.add(o); this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler(); this._p = new THREE.Vector3(); this._s = new THREE.Vector3(1, 1, 1); },
  /** Everything away: a new run begins. */
  clear() { this.discs.length = 0; this.ray = null; for (const L of [this.boxes, this.prints]) { for (const b of L) this.lift(b); L.length = 0; } for (const s of this.slots) this.raze(s, true); this.slots.length = 0; },
  lift(b) { if (b.M && b.M.g.parent) b.M.g.parent.remove(b.M.g); if (b.M) b.M.drop(); b.M = null; },
  set(M, x, y, z, yaw) { M.g.position.set(x, y, z); M.g.rotation.y = yaw; if (GFX.world) GFX.world.add(M.g); return M; },
  /** A new yard: empty slots, and enough in your pockets for the first thing. */
  open() { const Z = PLACES.sifr; for (const k of STUFFS) this.have[k] = 0; this.have.plate = tune.first_plate; this.have.coil = tune.first_coil; this.kits = { turret: 0, wall: 0, slow: 0 }; this.slots = SLOTS.map(([kind, x, z, rot], i) => ({ i, kind, x: Z.x + x, z: Z.z + z, y: groundAt(Z.x + x, Z.z + z, Z.y + 1.4, 0.6), rot, it: null })); for (const s of this.slots) USES.push(this.useOf(s)); const b = SPOT.sifr.bench; USES.push({ x: b[0], y: b[1], z: b[2], r: 3.9, name: 'THE BENCH', act: openBench }); },
  /** What {use} does at a slot: put something up, or mend what stands there. */
  useOf(s) { const C = this, worn = () => s.it && s.kind !== 'slow' && s.it.hp < s.it.max * 0.75, fix = () => tune.fix_plate; return { x: s.x, y: s.y, z: s.z, r: 3.8, get name() { return s.it ? 'MEND THE ' + craftName(recipe(s.kind)) + ', ' + fix() + ' PLATE' : 'PUT UP THE ' + craftName(recipe(s.kind)); }, on: () => (s.it ? worn() && C.have.plate >= fix() : C.kits[s.kind] > 0), act: () => { if (s.it) { C.have.plate -= fix(); s.it.hp = s.it.max; sfx('shield', s.x, s.y + 1, s.z); FX.numbers(s.x, s.y + 1, s.z, 1.4, FXC.green, 30); } else C.build(s); } }; },
  build(s) {
    this.kits[s.kind]--; if (s.kind === 'turret') s.it = spawn('turret', s.x, s.z, { y: s.y, yaw: s.rot }); else if (s.kind === 'slow') s.it = { M: this.set(MODEL.asymptote(), s.x, s.y, s.z, 0), left: tune.slow_life };
    else { const C = this, b = this.blocks[s.i] = this.blocks[s.i] || addBox(s.x, s.z, s.y, s.y + 1.22, 3.3, 0.5, s.rot), it = s.it = { M: this.set(MODEL.barrier(), s.x, s.y - 0.1, s.z, s.rot), hp: tune.wall_hp, max: tune.wall_hp, hurt(n, q) { if (q && q.side !== 'foe') return 0; it.hp -= n; if (it.hp <= 0 && s.it === it) { FX.burst(s.x, s.y + 0.8, s.z, 40, 9, FXC.white, { size: 0.3, life: 0.7 }); sfx('boom', s.x, s.y, s.z); say('A WALL IS DOWN', 1.6); C.raze(s); } return n; } }; b.ref = it; b.on = true; this.shut(s, b); }
    FX.numbers(s.x, s.y + 1, s.z, 1.8, FXC.cyan, 50); sfx('clank', s.x, s.y, s.z); events.push('built ' + s.kind);
  },
  /** Takes away what stands in a slot. */
  raze(s) { const it = s.it; s.it = null; if (!it) return; if (s.kind === 'wall') { const b = this.blocks[s.i]; b.on = false; b.ref = null; for (const c of s.cells || []) NAVS[0].open[c] = 1; s.cells = null; } if (s.kind !== 'turret') this.lift(it); },
  /** Whoever walks through the town goes round a wall that you put up. */
  shut(s, b) { const N = NAVS[0], n = N.n, C = N.C, L = s.cells = [], pad = 0.34; if (!N.open) N.build(); for (let j = 0; j < n; j++) { const z = N.z0 + (j + 0.5) * C; if (Math.abs(z - b.z) > 3) continue; for (let i = 0; i < n; i++) { const x = N.x0 + (i + 0.5) * C, dx = x - b.x, dz = z - b.z; if (Math.abs(dx) > 3) continue; if (Math.abs(dx * b.c - dz * b.s) < b.hw + pad && Math.abs(dx * b.s + dz * b.c) < b.hd + pad && N.open[j * n + i]) { N.open[j * n + i] = 0; L.push(j * n + i); } } } for (const u of GAME.units) u.tr = null; },
  room(kind) { return this.slots.filter(s => s.kind === kind && !s.it).length - this.kits[kind]; },

  /** Something goes into your pockets. */
  gain(k, n) { this.have[k] += n; const R = RUN; if (!R) return true; R.found = (R.found || 0) + n; const q = R.pops.find(p => p.stuff === k && p.t < 1.2); if (q) { q.num += n; q.s = '+' + q.num + ' ' + STUFF[k].n; q.t = Math.min(q.t, 0.2); } else { R.pop('+' + n + ' ' + STUFF[k].n, STUFF[k].c); const p = R.pops[R.pops.length - 1]; p.stuff = k; p.num = n; } return true; },
  /** An open place in the streets or the houses, against a wall, away from all those in L and from..to metres from the gate of the yard. */
  nook(L, gap, from, to) {
    const N = NAVS[0], Z = PLACES.sifr; if (!N.open) N.build(); const n = N.n, O = N.open, gx = Z.x + 38, gz = Z.z - 66, home = N.part[N.cell(gx, gz)]; for (let t = 0; t < 900; t++) { const x = Z.x + (rng() - 0.5) * 226, z = Z.z + (rng() - 0.5) * 226, l = Math.hypot(x - gx, z - gz); if (l < from || l > to || x > Z.x + 34 && x < Z.x + 106 && z > Z.z - 101 && z < Z.z - 29) continue; const c = N.cell(x, z); if (c < 0 || N.part[c] !== home || O[c - 1] && O[c + 1] && O[c - n] && O[c + n]) continue; const a = N.x0 + (c % n + 0.5) * N.C, b = N.z0 + ((c / n | 0) + 0.5) * N.C; if (L.some(q => Math.hypot(q.x - a, q.z - b) < gap)) continue; const y = groundAt(a, b, Z.y + 1.4, 0.6); if (Math.abs(y - Z.y) > 1.2) continue; return { x: a, y, z: b, yaw: rng() * TAU, t: rng() * 9 }; } return null;
  },
  /** Fills the town for day n: chests, better ones further away, and one or two blueprints while there is something to learn. */
  strew(n) {
    for (const L of [this.boxes, this.prints]) { for (const b of L) this.lift(b); L.length = 0; } const all = [], put = (k, m, from, to) => { const q = this.nook(all, tune.crate_gap, from, to); if (!q) return; q.k = k; q.n = m; q.M = this.set(MODEL.cache(k), q.x, q.y, q.z, q.yaw); all.push(q); this.boxes.push(q); }, C = Math.round(tune.day_crates);
    const Z = PLACES.sifr; if (n === 1) for (const [k, x, z] of [['plate', 64.5, -62.5], ['coil', 47.5, -62.4]]) { const q = { x: Z.x + x, z: Z.z + z, yaw: x, t: 0, k, n: 2 }; q.y = groundAt(q.x, q.z, Z.y + 1.4, 0.6); q.M = this.set(MODEL.cache(k), q.x, q.y, q.z, q.yaw); this.boxes.push(q); }
    const near = Math.round(C * 0.6); for (let i = 0; i < near; i++) put(...CLOSEBY[i % CLOSEBY.length], 12, 80); for (let i = 0; i < C - near; i++) put(...FARAWAY[i % FARAWAY.length], 70, 190); /* where they lie changes, what there is does not: no day is a bad one */
    const L = PRINTS.filter(id => !knows(recipe(id))).slice(0, 2); L.forEach((id, i) => { const q = this.nook(all, 20, i ? 60 : 24, i ? 170 : 75); if (!q) return; q.id = id; q.M = this.set(MODEL.print(), q.x, q.y, q.z, q.yaw); all.push(q); this.prints.push(q); }); if (!L.length) put('core', 2, 60, 170);
  },
  /** Each step of a survival run: what you walk over, what your fields do, what has been shot to pieces. */
  step(R, dt) {
    const y = GAME.you, foot = y && y.on && y.kind === 'foot', by = q => foot && Math.hypot(q.x - y.p.x, q.z - y.p.z) < 1.9 && Math.abs(q.y - y.p.y) < 1.6;
    for (let i = this.boxes.length - 1; i >= 0; i--) { const q = this.boxes[i]; q.t += dt; if (!by(q)) continue; this.gain(q.k, q.n); sfx('pick'); FX.numbers(q.x, q.y + 0.5, q.z, 0.8, STUFF[q.k].fx, 26); this.lift(q); this.boxes.splice(i, 1); }
    for (let i = this.prints.length - 1; i >= 0; i--) { const q = this.prints[i]; q.t += dt; if (!by(q)) continue; const r = recipe(q.id), c = costOf(r); (SAVE.known = SAVE.known || []).push(q.id); R.learned = (R.learned || 0) + 1; save(); sfx('unlock'); FX.numbers(q.x, q.y + 1.1, q.z, 1.2, FXC.cyan, 60); say('YOU CAN MAKE: ' + craftName(r), 3); R.tip(STUFFS.filter(k => c[k]).map(k => c[k] + ' ' + STUFF[k].n).join(' + ') + ' = ' + craftName(r) + ', AT THE BENCH', 8); this.lift(q); this.prints.splice(i, 1); events.push('learned ' + q.id); }
    for (const s of this.slots) { const it = s.it; if (!it) continue; if (s.kind === 'turret') { if (!it.on) { s.it = null; say('A TURRET IS DOWN', 1.6); } } else if (s.kind === 'slow') { const L = tune.slow_reach; let n = 0; for (const u of GAME.units) { if (!u.on || u.side !== 'foe' || u.flying && u.flying()) continue; const d = Math.hypot(u.p.x - s.x, u.p.z - s.z); if (d > L) continue; n++; u.slowK = Math.max(tune.slow_least, d / L); u.slowT = GAME.t + 0.1; } it.left -= n * dt; it.hot = n; if (it.left <= 0) { FX.numbers(s.x, s.y + 0.6, s.z, 3, FXC.cyan, 60); sfx('miss', s.x, s.y, s.z); this.raze(s); } } }
  },
  /** The discs, on every step of every run. */
  fly(dt) {
    for (let i = this.discs.length - 1; i >= 0; i--) {
      const q = this.discs[i], l = tune.disc_speed * dt; q.t += dt; q.px = q.x; q.py = q.y; q.pz = q.z; let over = q.t > tune.disc_life; const nx = q.x + q.dx * l, ny = q.y + q.dy * l, nz = q.z + q.dz * l, w = rayWorld(q.x, q.y, q.z, q.dx, q.dy, q.dz, l + 0.32), hx = RAY.nx, hy = RAY.ny, hz = RAY.nz, box = RAY.box, k0 = Math.max(0, Math.min(l, w - 0.32));
      for (const u of GAME.units) { if (!u.on || u.side !== 'foe' || q.t - (q.met.has(u) ? q.met.get(u) : -9) < 0.45) continue; const k = u.sweep(q.x, q.y, q.z, nx, ny, nz, 0.42); if (k < 0) continue; q.met.set(u, q.t); q.S.scored = false; const x = lerp(q.x, nx, k), y = lerp(q.y, ny, k), z = lerp(q.z, nz, k); SHOT.strike(u, q.dm, q.S, x, y, z, u.part); FX.burst(x, y, z, 10, 7, q.S.c, { size: 0.14, life: 0.3 }); sfx('cut', x, y, z); }
      q.x += q.dx * k0; q.y += q.dy * k0; q.z += q.dz * k0; if (w < l + 0.32) { if (box && box.ref && box.ref.hurt) box.ref.hurt(q.dm, q.S); if (q.left-- <= 0) over = true; else { const n = 2 * (q.dx * hx + q.dy * hy + q.dz * hz); q.dx -= n * hx; q.dy -= n * hy; q.dz -= n * hz; this.lead(q); sfx('clink', q.x, q.y, q.z); FX.burst(q.x, q.y, q.z, 5, 5, q.S.c, { size: 0.1, life: 0.2 }); } }
      FX.beam(q.px, q.py, q.pz, q.x, q.y, q.z, 0.03, q.S.c, 0.22, 0.6); if (over) { FX.numbers(q.x, q.y, q.z, 0.5, FXC.amber, 14); this.discs.splice(i, 1); }
    }
  },
  /** Off a wall the disc turns to somebody it can see, if that is not too far off its way. */
  lead(q) { let b = tune.disc_turn, x = 0, y = 0, z = 0; for (const u of GAME.units) { if (!u.on || u.side !== 'foe' || u.hidden) continue; const dx = u.p.x - q.x, dy = u.my + 0.2 - q.y, dz = u.p.z - q.z, d = Math.hypot(dx, dy, dz); if (d < 0.8 || d > 42) continue; const a = Math.acos(clamp((dx * q.dx + dy * q.dy + dz * q.dz) / d, -1, 1)); if (a < b && sees(q.x, q.y, q.z, u.p.x, u.my + 0.2, u.p.z)) { b = a; x = dx / d; y = dy / d; z = dz / d; } } if (b < tune.disc_turn) { q.dx = x; q.dy = y; q.dz = z; } },
  /** y = A sin ωt, from the muzzle to where it bites: a glow with a white line in it. */
  wave() {
    const q = this.ray, f = GAME.you; if (!q || !f || !f.on || f.kind !== 'foot' || f.cur !== 'sine' || GAME.t - q.t > 0.11) { this.w1.o.visible = this.w2.o.visible = false; return; }
    const m = f.muzzle(this._p), mx = m.x, my = m.y, mz = m.z, e = f.from(), d = VIEW.dir, dx = e.x + d.x * q.far - mx, dy = e.y + d.y * q.far - my, dz = e.z + d.z * q.far - mz, L = Math.hypot(dx, dy, dz) || 1, h = Math.hypot(dx, dz) || 1, ux = -dx / h * dy / L, uy = h / L, uz = -dz / h * dy / L, P = this.wp, n = this.NW, K = 8 * Math.sqrt(L), at = i => { const t = i / (n - 1); return t * t * L; };
    for (let i = 0; i < n; i++) { const t = i / (n - 1), s = at(i), A = Math.min(0.2, 0.02 + s * 0.022) * Math.min(1, s * 0.7) * Math.min(1, (L - s) * 0.6), y = Math.sin(t * K - GAME.t * 34) * A, k = s / L; P[i * 3] = mx + dx * k + ux * y; P[i * 3 + 1] = my + dy * k + uy * y; P[i * 3 + 2] = mz + dz * k + uz * y; }
    this.w1.set(P, i => 0.012 + at(i) * 0.0085 * q.k, q.k); this.w2.set(P, i => 0.0022 + at(i) * 0.002, q.k); FX.beam(mx, my, mz, mx + dx, my + dy, mz + dz, 0.004, ARMS.sine.fx, 0.03, 0.3); FX.spark(mx + dx, my + dy, mz + dz, 0, 0, 0, 0.05, ARMS.sine.fx, { size: 0.55 * q.k, grav: 0 });
  },
  draw(a, dt) {
    const o = this.o; if (o) { this.wave(); let n = 0; for (const q of this.discs) { this._e.set(0.3 * Math.sin(q.t * 7), q.t * 30, 0.3); this._q.setFromEuler(this._e); this._m.compose(this._p.set(lerp(q.px, q.x, a), lerp(q.py, q.y, a), lerp(q.pz, q.z, a)), this._q, this._s.setScalar(lerp(1, 2.78, smooth(0, 0.12, q.t)))); /* it leaves as big as it lies in the weapon, and opens to 0.3 m */ o.setMatrixAt(n++, this._m); } o.count = n; o.visible = n > 0; o.instanceMatrix.needsUpdate = true; }
    if (!(dt > 0)) return; for (const q of this.prints) { q.M.core.rotation.y += dt * 1.6; q.M.core.position.y = 1.15 + 0.09 * Math.sin(q.t * 2.4); } for (const s of this.slots) if (s.kind === 'slow' && s.it) { const it = s.it, k = clamp(it.left / tune.slow_life, 0, 1); it.M.core.rotation.y += dt * 0.3; it.M.m.userData.u.uGlowK.value = (0.35 + 0.65 * k) * (it.hot ? 1.3 + 0.5 * Math.sin(GAME.t * 12) : 1); }
  },
};

// ---- Days and nights ------------------------------------------------------------------------------------------------------------------------------
/** Who comes in night n: groups [kind, how many], in the order they come. */
function horde(n) {
  const L = [], k = LV.n, add = (kind, m, size) => { for (m = Math.round(m); m > 0; m -= size) L.push([kind, Math.min(size, m)]); }; add('trooper', (tune.night_first + tune.night_more * (n - 1)) * k, 3); if (n > 1) add('skitter', Math.min(18, 3 * (n - 1)) * k, 4); if (n > 2) add('moth', Math.min(10, n - 1) * k, 2);
  for (let i = L.length - 1; i > 1; i--) { const j = 1 + Math.floor(rng() * i); [L[i], L[j]] = [L[j], L[i]]; } if (giants(n)) L.splice(Math.ceil(L.length * 0.6), 0, ...Array.from({ length: giants(n) }, () => ['golem', 1])); return L;
}
/** Every third night from the fourth on, something big. */
const giants = n => (n > 3 && n % 3 === 1 ? 1 + Math.floor((n - 4) / 6) : 0);
/** What they leave behind. */
const spoils = { trooper: () => (rng() < 0.78 ? (rng() < 0.56 ? 'plate' : 'coil') : ''), skitter: () => (rng() < 0.34 ? 'coil' : ''), moth: () => (rng() < 0.62 ? 'prism' : ''), golem: () => 'haul', guard: () => (rng() < 0.6 ? (rng() < 0.5 ? 'coil' : 'prism') : '') };
let SURVIVE = null;
/** Starts at day one, with one life. */
function startSurvive() { startRun(Object.assign({}, SURVIVE, { steps: [SURVIVE.day(1), SURVIVE.night(1)], level: SAVE.level || 'normal' })); }
if (MAP.field) {
  const Z = PLACES.sifr, P = (x, z) => [Z.x + x, Z.z + z], HOME = [Z.x + 62, Z.z - 64], DOOR = [[...P(24, -66), 1.57, Z.y + 2], [...P(79, -18), 3.14, Z.y + 2], [...P(20, -30), 1.2, Z.y + 2]], SKY_OF = n => (n % 2 ? 'morning' : 'noon');
  /** Where you can put up what you carry. */
  const free = R => { const L = CRAFT.slots.filter(s => !s.it && CRAFT.kits[s.kind] > 0), y = GAME.you; if (L.length && y) { const s = L.reduce((a, b) => (Math.hypot(b.x - y.p.x, b.z - y.p.z) < Math.hypot(a.x - y.p.x, a.z - y.p.z) ? b : a)); if (Math.hypot(s.x - y.p.x, s.z - y.p.z) < 40) ZONE.show(s.x, s.z, 1.5, 1, 1, s.y + 1); } return L.map(s => mark(s.x, s.y + 1.2, s.z, craftName(recipe(s.kind)) + ' HERE', '#7dff5a')); };
  const send = (R, kind, m, n) => {
    let L; if (kind === 'golem') { const q = P(49, -86); L = [spawn('golem', q[0], q[1], { from: Z.y + 2, yaw: 0.4, aware: true, name: 'GOLEM' })]; L[0].hp = L[0].max *= tune.night_golem; GFX.feed = 0.8; sfx('roar'); say('SOMETHING BIG IS IN THE YARD', 2.4); } else { const r = rng(); L = come({ [kind]: m }, [DOOR[r < 0.5 ? 0 : r < 0.82 ? 1 : 2]], HOME, { exact: true }); }
    for (const u of L) { u.goal = true; u.loot = spoils[kind](); u.hp = u.max *= 1 + tune.night_hull * (n - 1); R.L.push(u); }
  };
  SURVIVE = {
    id: 'survive', surv: true, t: 'SURVIVAL', kind: 'ONE LIFE', ride: 'foot', sky: 'morning', then: 'night', song: 'foot', arms: ['iterator', 'limit'], at: P(70, -65), what: 'The yard of the Kasbah is yours. By day, look for material in the town and make things of it at the bench. By night they come, and every night there are more of them. You have one life.',
    talk: [['abacus', 'The yard is yours, cadet. When it gets dark they will want it back.'], ['lemma', 'There are chests all over the town. A plate here, a coil there. It does not look like much. It adds up.']],
    begin(R) { seed = (seed + (SAVE.log.runs || 0) * 7919) | 0; R.nights = 0; R.L = []; R.made = {}; CRAFT.open(); R.put('foot', ...P(60, -63), 0, { from: Z.y + 2 }); },
    also(R, dt) { CRAFT.step(R, dt); },
    day: n => ({
      obj: 'DAY ' + n + ': FIND MATERIAL, MAKE THINGS', tip: n === 1 ? 'GO TO THE BENCH IN FRONT OF YOU. {use} OPENS IT' : 'NEW CHESTS ARE IN THE TOWN',
      begin(R) { R.E.loud = false; R.mem.rest = n === 1 ? tune.day_first : tune.day_length; R.L = []; if (n > 1) { WORLD.setSky(SKY_OF(n)); R.black = 1; musicPlay('foot'); sfx('dawn'); const f = GAME.foot; f.hp = Math.min(f.max, f.hp + tune.dawn_mend); } CRAFT.strew(n); for (const g of garrison({ odds: Math.min(Math.floor(13 / LV.n), 1 + 2 * n), primes: 0, hollow: 0, lamps: false })) g.loot = spoils.guard(); if (n === 2) talk('sum', 'Did you see their faces? I did not. They do not have any. Go on, look for more, there is time.'); if (n === 4) talk('rem', 'Four days. You could simply stop, you know.'); },
      tick(R, dt) {
        const M = R.mem, was = M.rest, at = t => was > t && M.rest <= t; if (!M.end) M.rest -= dt; else M.rest = Math.min(M.rest - dt, 1.2); R.wave = { name: 'DAY', n, rest: Math.max(0, M.rest), say: 'DARK IN' }; if (at(25)) { say('THE SUN IS GOING. GET BACK TO THE YARD', 3); sfx('alarm'); } if (M.rest < 10.5 && Math.ceil(was) !== Math.ceil(M.rest) && M.rest > 0) sfx('count'); if (M.rest < 1.1) R.black = clamp(1.1 - M.rest, 0, 1);
        if (n === 1 && !M.told && !R.menu && (M.seen || M.rest < tune.day_first - 12)) { M.told = true; if ((R.found || 0) < 5) R.tip('RUN OVER A CHEST TO EMPTY IT. BE BACK BEFORE DARK', 10); } return M.rest <= 0;
      },
      marks(R) { const y = GAME.you, b = SPOT.sifr.bench, L = []; for (const q of CRAFT.boxes) if (Math.hypot(q.x - y.p.x, q.z - y.p.z) < tune.crate_sight) L.push(Object.assign(mark(q.x, q.y + 1, q.z, q.n + ' ' + STUFF[q.k].n, STUFF[q.k].c), { faint: true })); for (const q of CRAFT.prints) L.push(mark(q.x, q.y + 2, q.z, 'BLUEPRINT', '#8fb8ff')); if (Math.hypot(b[0] - y.p.x, b[2] - y.p.z) > 6) L.push(mark(b[0], b[1] + 1.8, b[2], 'BENCH', '#19e3ff')); return L.concat(free(R)); },
    }),
    night: n => ({
      obj: 'NIGHT ' + n + ': HOLD THE YARD', tip: n === 1 ? 'THEY COME THROUGH THE GATE AND THE GAP IN THE SOUTH WALL. {nv} SEES IN THE DARK' : '',
      begin(R) { R.E.loud = true; setLevel(R.E.level); LV.dmg *= 1 + tune.night_sting * (n - 1); LV.aim *= 1 + tune.night_sharp * (n - 1); R.E.steps.push(SURVIVE.day(n + 1), SURVIVE.night(n + 1)); if (GAME.you.kind === 'drone') GAME.recall(); WORLD.setSky('night'); R.black = 1; musicPlay(giants(n) ? 'boss' : 'cave'); sfx('dusk'); sendOff(GAME.foes(u => !u.aware || u.dp > 60)); R.L = GAME.foes(); R.mem.pool = horde(n); R.mem.t = tune.night_calm; for (const b of CRAFT.boxes) CRAFT.lift(b); CRAFT.boxes.length = 0; if (n === 1) talk('abacus', 'Here they come. Stay near your walls, and use the bench when you need it.'); else if (n === 3) talk('rem', 'The ones with wings asked if they could come too.'); else if (giants(n)) talk('rem', 'I am sending somebody who does not need a gate.'); },
      tick(R, dt) {
        const M = R.mem, L = R.L.filter(u => u.on), up = L.length; GAME.droneCool = Math.max(GAME.droneCool, 0.4); /* tonight nobody hides in a drone */ M.t -= dt; const gap = Math.max(tune.night_gap_least, tune.night_gap - tune.night_faster * (n - 1)); if (M.pool.length && (M.t <= 0 && up < tune.night_most + tune.night_most_more * (n - 1) || M.sent && !up && M.t < gap - 2)) { M.sent = true; for (let k = 1 + Math.floor((n - 1) / tune.night_crowd); k > 0 && M.pool.length; k--) { const [kind, m] = M.pool.shift(); send(R, kind, m, n); } /* later on, several groups at once and from more than one side */ M.t = gap; return false; /* they count from the next step on */ }
        const y = GAME.you, far = y ? Math.hypot(y.p.x - HOME[0], y.p.z - HOME[1]) > tune.night_leash : false; M.away = far ? (M.away || 0) + dt : 0; if (M.away > 6 && !M.hunt) { M.hunt = true; say('THEY COME AFTER YOU', 2.2); } if (M.hunt || !M.pool.length && up < 4) for (const u of L) if (u.order) { u.order = null; u.hunter = true; } /* the last ones, and all of them when you run away, come and look for you */ const g = L.find(u => u.kind === 'golem'); R.giant = g || null; R.wave = { name: 'NIGHT', n, left: up + M.pool.reduce((a, q) => a + q[1], 0) }; if (M.pool.length || up) return false;
        if (!M.over) { R.nights = n; const B = SAVE.nights = Object.assign({}, SAVE.nights), pay = Math.round((tune.night_pay + tune.night_pay_more * (n - 1)) * LEVEL_PAY[LV.id]); B[LV.id] = Math.max(B[LV.id] || 0, n); SAVE.log.wave = Math.max(SAVE.log.wave || 0, n); R.earn(pay); save(); say('NIGHT ' + n + ' IS OVER. +' + Math.round(pay * tune.pay_scale) + ' CREDITS', 3); sfx('done'); events.push('night ' + n); } M.over = (M.over || 0) + dt; if (M.over > 2.4) R.black = clamp(M.over - 2.4, 0, 1); return M.over > 3.4;
      },
      marks(R) { const L = R.L.filter(u => u.on), y = GAME.you, b = SPOT.sifr.bench, m = !R.mem.pool.length && L.length < 5 ? marksOf(L) : []; if (Math.hypot(b[0] - y.p.x, b[2] - y.p.z) > 45) m.push(mark(b[0], b[1] + 1.8, b[2], 'THE YARD', '#19e3ff')); return m.concat(free(R)); },
    }),
  };
}
/** You fell: what you did is written down. Every night was paid for when it was over. */
function endSurvive(R) {
  tally(R); const n = R.nights, st = GAME.st, lv = R.E.level; SAVE.log.wave = Math.max(SAVE.log.wave || 0, n); R.res = { surv: true, nights: n, best: Math.max(n, (SAVE.nights || {})[lv] || 0), first: n > 0 && n >= ((SAVE.nights || {})[lv] || 0), pay: R.earned, sum: Math.min(100, 20 + n * 15), kills: st.kills, shots: st.shots, hits: st.hits, helped: st.helped || 0, fell: st.fell || 0, found: R.found || 0, learned: R.learned || 0, made: Object.values(R.made).reduce((a, b) => a + b, 0), clock: R.clock }; save(); R.phase = 'over'; UI.toastT = 0; ungrab(); UI.results(R);
}

// ---- The bench ---------------------------------------------------------------------------------------------------------------------------------------
function openBench() { if (!RUN || RUN.menu) return; if (RUN.mem) RUN.mem.seen = true; RUN.menu = 'bench'; sfx('ok'); ungrab(); }
/** Why there is no point in making it now, or ''. */
function enough(r) {
  const f = GAME.foot; if (r.kind === 'arm') return f.owned.includes(r.id) ? 'YOU HAVE IT' : ''; if (r.kind === 'pow') return f.pow[f.cur] ? 'ALREADY SQUARED' : ''; if (r.kind === 'kit') return CRAFT.room(r.id) > 0 ? '' : 'NO PLACE LEFT'; if (r.kind === 'men') return GAME.units.filter(u => u.on && u.kind === 'cadet').length > 2 ? 'ENOUGH FRIENDS' : '';
  return r.id === 'mend' ? (f.hp >= f.max ? 'NOTHING TO MEND' : '') : r.id === 'nades' ? (f.nades >= 4 ? 'HANDS FULL' : '') : f.owned.some(id => ARMS[id].pool !== Infinity && f.ammo[id].p < ARMS[id].pool) ? '' : 'ALL FULL';
}
/** The first material you have too little of, or nothing. */
const lacks = r => { const c = costOf(r); return STUFFS.find(k => (c[k] || 0) > CRAFT.have[k]); };
function craftIt(r) {
  const f = GAME.foot, R = RUN, c = costOf(r), no = s => { sfx('deny'); toast(s); }, e = enough(r), l = lacks(r); if (!knows(r)) return no('ITS BLUEPRINT IS SOMEWHERE IN THE TOWN'); if (e) return no(e); if (l) return no(c[l] - CRAFT.have[l] + ' MORE ' + STUFF[l].n + ' NEEDED'); for (const k in c) CRAFT.have[k] -= c[k]; R.made[r.id] = (R.made[r.id] || 0) + 1; sfx('craft'); events.push('made ' + r.id);
  if (r.kind === 'arm') { f.owned.push(r.id); f.ammo[r.id] = { m: ARMS[r.id].mag, p: ARMS[r.id].pool }; f.swap(r.id); if (!(SAVE.made = SAVE.made || []).includes(r.id)) { SAVE.made.push(r.id); save(); } toast(ARMS[r.id].name + ' IS IN YOUR HANDS'); } else if (r.kind === 'pow') { f.pow[f.cur] = tune.square_gain; toast(ARMS[f.cur].name + ' IS SQUARED'); }
  else if (r.kind === 'kit') { CRAFT.kits[r.id]++; toast('GO TO A GREEN MARK AND PUT IT UP'); } else if (r.kind === 'men') { const Z = PLACES.sifr; for (const s of [-1, 1]) spawn('cadet', Z.x + 30, Z.z - 66 + s * 1.4, { from: Z.y + 2, yaw: 1.57, order: { x: Z.x + 60 + s * 3, z: Z.z - 65 + s * 4, r: 15, run: 6, a: -1.57 } }); toast('THEY ARE COMING THROUGH THE GATE'); }
  else if (r.id === 'mend') { f.hp = f.max; toast('AS GOOD AS NEW'); } else if (r.id === 'nades') { f.nades = 4; toast('FOUR INTEGRALS'); } else { for (const id of f.owned) { f.ammo[id].p = ARMS[id].pool; f.ammo[id].m = ARMS[id].mag; } toast('EVERY WEAPON IS FULL'); }
}
function benchRows() {
  const L = RECIPES.filter(knows).map(r => { const s = enough(r) || (lacks(r) ? 'NOT YET' : ''); return { s: craftName(r), r, buy: true, v: () => s || 'MAKE IT', vc: s ? '#7d8db2' : COL.green, on: () => craftIt(r) }; }), more = RECIPES.filter(r => !knows(r)), day = RUN && RUN.wave && RUN.wave.name === 'DAY'; if (more.length) L.push({ s: more.length + ' MORE TO LEARN', r: more[0], v: () => 'FIND THE BLUEPRINTS', vc: '#8fb8ff', on: () => craftIt(more[0]) }); if (day) L.push({ s: 'LET THE NIGHT COME', buy: true, v: () => clockText(RUN.mem.rest) + ' LEFT', on: () => { RUN.mem.end = true; resume(); } }); L.push({ s: day ? 'BACK TO THE YARD' : 'BACK TO THE FIGHT', v: () => '', on: resume }); return L;
}
/** How much you have of each material, in a row. */
function stuffBar(x, y, size = 16) { for (const k of STUFFS) { const n = String(CRAFT.have[k]); diamond(x + 5, y, size * 0.32, STUFF[k].c, true); ink(n, x + 16, y + 0.5, size, CRAFT.have[k] ? COL.text : COL.dim, 'left', 700); x += 30 + wide(n, size, 700) + size * 0.4; } const K = CRAFT.kits, s = ['turret', 'wall', 'slow'].filter(k => K[k] > 0).map(k => (K[k] > 1 ? K[k] + ' × ' : '') + craftName(recipe(k))).join(', '); if (s) ink('TO PUT UP: ' + s, x + 4, y + 0.5, 12.5, COL.green, 'left', 700); }
/** The curve that a thing is named after, drawn in a square. */
function curveOf(id, x, y, w, h, c) {
  const X = t => x + t * w, Y = v => y + h - v * h, f = { divider: t => Math.min(1, 0.11 / (t + 0.03)), sine: t => 0.5 + 0.38 * Math.sin(t * TAU * 2), tangent: t => clamp(0.12 + 0.16 * Math.tan(t * 1.43), 0, 1), factorial: t => [0.04, 0.04, 0.08, 0.24, 0.96][Math.min(4, Math.floor(t * 5))], square: t => t * t * 0.96, rounds: t => 0.1 + 0.8 * t, nades: t => 0.35 + 0.3 * Math.sin(t * 7) + 0.3 * t, mend: t => 0.94 - 0.8 * Math.exp(-t * 5), slow: t => 0.94 * Math.exp(-t * 3.6) + 0.03, wall: t => (t < 0.5 ? 0 : (t - 0.5) * 1.8), turret: t => 0.5 + 0.46 * Math.atan((t - 0.5) * 9) / 1.36, sum: t => [0.3, 0.62, 0.94][Math.min(2, Math.floor(t * 3))] }[id]; seg(x, y + h, x + w, y + h, 'rgba(169,184,216,0.55)', 1.6); seg(x, y, x, y + h, 'rgba(169,184,216,0.55)', 1.6);
  if (id === 'chain') { for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(x + w * (0.17 + i * 0.22), y + h * 0.5, w * 0.15, h * 0.2, i % 2 ? 0.5 : -0.5, 0, TAU); ctx.lineWidth = 5; ctx.strokeStyle = c; ctx.stroke(); } return; } if (id === 'disc') { const r = h * 0.42, q = x + w / 2, z = y + h * 0.48; ctx.beginPath(); ctx.arc(q, z, r, 0, TAU); ctx.fillStyle = c + '33'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = c; ctx.stroke(); seg(q, z, q + r, z, COL.text, h > 60 ? 2 : 1.2); if (h > 60) label('r', q + r / 2, z - 13, 20, COL.text, 'center', 'italic 600', MATH_FONT); return; }
  if (!f) return; ctx.beginPath(); for (let i = 0; i <= 90; i++) ctx.lineTo(X(i / 90), Y(f(i / 90))); if (id === 'nades') { ctx.save(); ctx.lineTo(X(1), Y(0)); ctx.lineTo(X(0), Y(0)); ctx.closePath(); ctx.fillStyle = c + '44'; ctx.fill(); ctx.restore(); ctx.beginPath(); for (let i = 0; i <= 90; i++) ctx.lineTo(X(i / 90), Y(f(i / 90))); } ctx.lineWidth = 3.2; ctx.strokeStyle = c; ctx.stroke(); if (id === 'mend' || id === 'slow') { ctx.setLineDash([5, 6]); const v = id === 'mend' ? 0.95 : 0.02; seg(X(0), Y(v), X(1), Y(v), COL.amber, 1.4); ctx.setLineDash([]); }
}
function drawBench() {
  ctx.fillStyle = 'rgba(3,5,18,0.84)'; ctx.fillRect(0, 0, W, H); screenTitle('THE BENCH', RUN.wave ? RUN.wave.name + ' ' + RUN.wave.n + (RUN.wave.name === 'DAY' ? '. TIME STANDS STILL WHILE YOU WORK' : '. TIME STANDS STILL, BUT THEY ARE THERE') : ''); const R = benchRows(), lh = Math.min(46, 528 / R.length); drawRows(118, 132, 452, lh, lh > 36 ? 21 : 18.5);
  const r = (R[UI.sel] || R[0]).r, x = Math.max(650, W * 0.53), w = W - x - 52; let hx = x; for (const k of STUFFS) { const q = (w - 24) / 4; panel(hx, 40, q, 62, CRAFT.have[k] ? STUFF[k].c + '99' : COL.line, 10); diamond(hx + 18, 62, 6, STUFF[k].c, true); label(STUFF[k].n, hx + 32, 62, fitted(STUFF[k].n, 12.5, q - 42, 700), COL.dim, 'left', 700); label(String(CRAFT.have[k]), hx + 18, 84, 22, CRAFT.have[k] ? COL.text : COL.dim, 'left', 700); hx += q + 8; } if (!r) { foot('{ok} CHOOSE     ' + (IN.device === 'pad' ? 'CIRCLE' : 'ESC') + ' BACK'); return; }
  panel(x, 124, w, 512, COL.line, 14); const px = x + 28, pw = w - 56, K = ARMS[r.id], c = K ? K.c : r.kind === 'kit' ? '#7dff5a' : r.kind === 'now' ? '#ffb020' : '#19e3ff'; if (!knows(r)) { label('YOU DO NOT KNOW THESE YET', px, 170, fitted('YOU DO NOT KNOW THESE YET', 24, pw, 800), COL.text, 'left', 800); wrapText('Weapons, a turret, friends. Each is drawn on a sheet of blue paper with white lines, and the sheets lie in the town. By day the marks show you where. What you learn, you keep: you know it in your next life, too.', 17, pw).forEach((q, i) => label(q, px, 212 + i * 25, 17, '#c6d3ee')); curveOf('slow', px, 380, pw, 190, 'rgba(143,184,255,0.45)'); label('?', px + pw / 2, 470, 120, '#8fb8ff', 'center', 600, MATH_FONT); return; }
  label(craftName(r), px - 1, 164, fitted(craftName(r), 34, pw, 800), COL.text, 'left', 800); label((K ? K.what : { pow: 'FOR ' + ARMS[GAME.foot.cur].name, now: 'USED AT ONCE', kit: CRAFT.room(r.id) + ' FREE PLACES IN THE YARD', men: 'FRIENDS' }[r.kind]), px, 194, 14, c, 'left', 700); label(craftEq(r), px + pw, 194, 22, COL.text, 'right', 'italic 500', MATH_FONT); curveOf(r.id, px, 222, pw, 124, c); wrapText(r.say, 17, pw).forEach((q, i) => label(q, px, 378 + i * 24, 17, '#c6d3ee'));
  if (K) { const B = [['A HIT', K.dmg() * (r.id === 'sine' ? 1 : K.n), 180], ['SHOTS A SECOND', 1 / K.rate, 14], ['REACH', Math.min(400, K.proj || r.id === 'disc' ? 90 : K.range), 400]]; B.forEach((b, i) => { label(b[0], px + i * pw / 3, 440, 11.5, COL.dim, 'left', 700); label(i === 2 ? (K.range >= 400 ? '900 m' : Math.round(b[1]) + ' m') : fmt(b[1], i ? 1 : 0), px + i * pw / 3, 460, 19, COL.text, 'left', 700); bar(px + i * pw / 3, 476, pw / 3 - 26, 5, clamp(b[1] / b[2], 0.03, 1), c); }); }
  const q = costOf(r), L = STUFFS.filter(k => q[k]); label('IT TAKES', px, 512, 12, COL.dim, 'left', 700); L.forEach((k, i) => { const a = px + (i % 2) * pw / 2, b = 538 + Math.floor(i / 2) * 32, ok = CRAFT.have[k] >= q[k]; diamond(a + 7, b, 7, STUFF[k].c, true); label(STUFF[k].n, a + 24, b, 16, COL.text, 'left', 700); label(CRAFT.have[k] + ' / ' + q[k], a + pw / 2 - 30, b, 17, ok ? COL.green : COL.red, 'right', 700); }); const s = enough(r) || (lacks(r) ? 'YOU NEED MORE' : ''); label(s || L.map(k => q[k] + ' ' + STUFF[k].n).join(' + ') + ' = ' + craftName(r), px, 612, fitted(s || L.map(k => q[k] + ' ' + STUFF[k].n).join(' + ') + ' = ' + craftName(r), 15, pw, 700), s ? COL.dim : COL.green, 'left', 700);
  foot(IN.device === 'touch' ? 'ONE TAP CHOOSES, THE NEXT ONE MAKES IT' : '{ok} MAKE IT     ' + (IN.device === 'pad' ? 'CIRCLE' : 'ESC') + ' BACK');
}
/** Beside the pause menu. */
function stuffPanel(x, y) { const R = RUN; panel(x, y, 330, 286, COL.line, 14); [['NIGHTS SURVIVED', String(R.nights)], ['YOUR BEST', nightsText((SAVE.nights || {})[R.E.level] || 0)], ['LEVEL', LEVELS[R.E.level][0]]].forEach((q, i) => { label(q[0], x + 24, y + 32 + i * 32, 16, COL.text, 'left', 600); label(q[1], x + 306, y + 32 + i * 32, 16, COL.text, 'right', 700); }); seg(x + 24, y + 124, x + 306, y + 124, COL.line, 1); STUFFS.forEach((k, i) => { const b = y + 150 + i * 32; diamond(x + 32, b, 7, STUFF[k].c, true); label(STUFF[k].n, x + 52, b, 16, COL.text, 'left', 600); label(String(CRAFT.have[k]), x + 306, b, 18, CRAFT.have[k] ? COL.text : COL.dim, 'right', 700); }); }

// ---- The page before, and the paper after -------------------------------------------------------------------------------------------------------------
/** Opens the page. On the other map it first goes to the one where the town is. */
function openSurvive() { if (!MAP.field) { changeMap('survive'); return; } sfx('ok'); openScreen('survive'); }
const surviveRows = () => [levelRow(), { s: 'START', on: startSurvive }];
function drawSurvive() {
  shade(0, W * 0.8, 0.93, 0); const low = ctx.createLinearGradient(0, H * 0.3, 0, H * 0.68); low.addColorStop(0, 'rgba(3,5,18,0)'); low.addColorStop(1, 'rgba(3,5,18,0.88)'); ctx.fillStyle = low; ctx.fillRect(0, H * 0.3, W, H); const B = SAVE.nights || {}, l = SAVE.level || 'normal', n = RECIPES.filter(knows).length; screenTitle('SURVIVAL', 'GATHER BY DAY, HOLD OUT BY NIGHT, ONE LIFE'); drawRows(118, 138, 500, 58, 25); wrapText(LEVELS[l][1], 16, 480).forEach((q, k) => label(q, 118, 278 + k * 22, 16, '#c6d3ee'));
  label('YOUR BEST', 118, 352, 13, COL.dim, 'left', 700); LEVEL_IDS.forEach((k, i) => { const x = 118 + i * 170, b = B[k] || 0; label(String(b), x, 392, 44, b ? k === l ? COL.amber : COL.text : '#5c6b90', 'left', 800); label(LEVELS[k][0], x, 424, 13, k === l ? COL.amber : COL.dim, 'left', 700); });
  label('RECIPES YOU KNOW, ' + n + ' OF ' + RECIPES.length, 118, 476, 13, COL.dim, 'left', 700); const cw = Math.min(104, (W * 0.6 - 138) / 5); RECIPES.forEach((r, i) => { const x = 118 + (i % 5) * cw, y = 492 + Math.floor(i / 5) * 58, k = knows(r); panel(x, y, cw - 8, 50, k ? COL.line : 'rgba(92,107,144,0.4)', 8, 'rgba(6,9,24,0.72)'); if (k) curveOf(r.id, x + 10, y + 7, cw - 28, 22, ARMS[r.id] ? ARMS[r.id].c : '#19e3ff'); else label('?', x + cw / 2 - 4, y + 20, 22, '#5c6b90', 'center', 600, MATH_FONT); label(k ? craftName(r).replace('SQUARE MY WEAPON', 'SQUARE').replace('TWO CADETS', 'CADETS') : 'NOT YET', x + cw / 2 - 4, y + 41, 9.5, k ? COL.text : '#5c6b90', 'center', 700); });
  const x = W * 0.6, w = W - x - 48, T = wrapText(SURVIVE.what, 17, w), y = H - 96 - T.length * 23; label('THE KASBAH OF SIFR', x, y - 66, 15, COL.amber, 'left', 700); label('ONE LIFE', x - 2, y - 30, 46, COL.text, 'left', 800); T.forEach((q, k) => label(q, x, y + 12 + k * 23, 17, '#c6d3ee')); if (IN.device !== 'touch') foot('LEFT AND RIGHT CHANGE IT     {ok} CHOOSE     ' + (IN.device === 'pad' ? 'CIRCLE' : 'ESC') + ' BACK');
}
const nightRows = () => [{ s: 'ONE MORE LIFE', sub: 'FROM DAY ONE. YOU KEEP WHAT YOU LEARNED', on: () => { events.push('repeat'); startSurvive(); } }, { s: 'SURVIVAL', sub: 'LEVEL, YOUR BEST AND YOUR RECIPES', on: () => { sfx('ok'); endOver(); openScreen('survive', true); UI.from = ['title']; } }, { s: 'LAB', sub: SAVE.credits + ' CREDITS TO SPEND', on: () => { UI.car = SAVE.car; UI.paint = SAVE.paint; sfx('ok'); endOver(); openScreen('lab', true); UI.from = ['title']; } }, { s: 'TITLE', on: () => { sfx('back'); endOver(); openScreen('title', true); } }];
const NIGHT_SAY = ['Zero is a number too.', 'It counts. Literally.', 'You are getting the hang of it.', 'That is more than I expected.', 'I have told the others about this.', 'Induction: if n, then n + 1.'];
/** The paper: nights as strokes, the way one counts days on a wall. */
function drawNights() {
  const R = UI.res, r = R.res, t = UI.t, navy = '#18224a', red = '#c4142a', on = i => clamp((t - MARKED[i]) / 0.3, 0, 1), pw = 474, ph = 618, px = sheet(pw, ph, t); label('VECTOR ACADEMY', 64, 34, 14, navy, 'left', 700); label('SURVIVAL, ' + LEVELS[R.E.level][0] + '. ONE LIFE', 64, 54, 13, '#46527c', 'left', 600); label('NIGHTS', 63, 92, 42, navy, 'left', 800); seg(64, 122, pw - 26, 122, navy, 1.6);
  const n = r.nights, m = Math.min(n, 30), k = clamp((t - 0.6) / 1.4, 0, 1) * m; for (let i = 0; i < Math.ceil(k); i++) { const g = Math.floor(i / 5), q = i % 5, x = 78 + (g % 3) * 122, y = 146 + Math.floor(g / 3) * 58, e = clamp(k - i, 0, 1); if (q < 4) seg(x + q * 17 + Math.sin(i * 7) * 2, y, x + q * 17 + Math.sin(i * 5) * 3, y + 42 * e, red, 3.6); else seg(x - 10, y + 36, x - 10 + 76 * e, y + 36 - 30 * e, red, 3.6); } if (!n) label('none', 78, 170, 30, red, 'left', 700, PEN);
  const k3 = on(3), N = [['Time', clockText(r.clock)], ['Machines down', String(r.kills)], ['Shots that hit', r.shots ? r.hits + ' of ' + r.shots + ', ' + Math.round(100 * Math.min(1, r.hits / r.shots)) + '%' : 'none fired'], ['Material found', r.found + ' pieces'], ['Things made', String(r.made)], ['Recipes learned', String(r.learned)]]; if (r.helped) N.push(['Fell to your turrets and friends', String(r.helped)]); const y0 = n > 15 ? 326 : 280, lh = Math.min(30, (490 - y0) / N.length); ctx.globalAlpha = k3; seg(64, y0 - 22, pw - 26, y0 - 22, 'rgba(24,34,74,0.5)', 1.2); N.forEach((q, i) => { const y = y0 + i * lh; label(q[0], 64, y, 17, '#33406e', 'left', 'italic 500', MATH_FONT); label(q[1], pw - 36, y, 17, navy, 'right', 700); }); ctx.globalAlpha = 1; seg(64, 500, pw - 26, 500, navy, 1.6);
  const say2 = NIGHT_SAY[Math.min(NIGHT_SAY.length - 1, Math.ceil(n / 2))]; ctx.save(); ctx.translate(66, 538); ctx.rotate(-0.035); const w1 = clamp((t - 2.4) / 0.6, 0, 1), w2 = clamp((t - 3) / 0.4, 0, 1); label(say2.slice(0, Math.ceil(say2.length * w1)), 0, 0, fitted(say2, 24, 350, 700, PEN), red, 'left', 700, PEN); label('Dean Abacus'.slice(0, Math.ceil(11 * w2)), 206, 36, 17, red, 'left', 700, PEN); ctx.restore();
  const s = on(5); if (s > 0) { const z = 1 + 1.6 * Math.pow(1 - s, 3); ctx.save(); ctx.translate(pw - 86, 82); ctx.rotate(-0.16); ctx.scale(z, z); ctx.globalAlpha = s; ctx.beginPath(); ctx.ellipse(0, 0, 50, 44, 0.2, 0, TAU); ctx.lineWidth = 4; ctx.strokeStyle = red; ctx.stroke(); label(String(n), 0, 4, 54, red, 'center', 700, PEN); ctx.restore(); ctx.globalAlpha = 1; } ctx.restore();
  const x = px + pw + 96, w = Math.min(520, W - x - 56), q = smooth(3.2, 4.3, t); if (t < 2.9) return; ctx.globalAlpha = smooth(2.9, 3.3, t); const h = 'YOU HELD OUT FOR ' + nightsText(n); label(h, x, 96, fitted(h, 40, w, 800), COL.text, 'left', 800); label(r.first ? 'YOUR BEST ON ' + LEVELS[R.E.level][0] : 'YOUR BEST ON ' + LEVELS[R.E.level][0] + ': ' + nightsText(r.best), x, 146, 17, r.first ? COL.amber : COL.dim, 'left', 700); label('+' + Math.round(r.pay * q) + ' CREDITS', x, 206, 27, COL.amber, 'left', 700); label(SAVE.credits - r.pay + Math.round(r.pay * q) + ' IN ALL', x + w, 206, 15, COL.dim, 'right', 700); const u = RECIPES.filter(e => !knows(e)).length; label(u ? u + ' RECIPES ARE STILL OUT THERE' : 'YOU KNOW EVERY RECIPE', x, 244, 17, COL.text, 'left', 700); ctx.globalAlpha = 1; if (t >= 3.4) drawRows(x + 54, 290, w - 60, 66, 27); if (IN.device !== 'touch' && t > 3.4) foot('{ok} CHOOSE');
}
