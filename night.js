// PROTOTYPE - NOT FOR PRODUCTION
// Question: Is learning five very different vehicles through graded exams in one big neon world, then fighting on foot, fun for a whole rank?
// Date: 2026-12-25
// The battlefield at night. Your lamps show you the way and show you to them; the goggles do neither. Lights on
// parachutes fall over a battle, searchlights feel along the ground, and whoever fires can be seen firing.
// All numbers are a game's numbers.
'use strict';

for (const [k, d] of [['moon', 1], ['evening', 0.18], ['monsoon', 0.3], ['dust', 0.3], ['snowfall', 0.2]]) if (SKIES[k]) SKIES[k].dark = d; // the island has none of these: its night is made of neon

const _n1 = new THREE.Vector3(), _n2 = new THREE.Vector3(), _n3 = new THREE.Vector3();
const GLOW = { ours: new THREE.Color(1, 0.88, 0.66), theirs: new THREE.Color(1, 0.46, 0.26), lamp: new THREE.Color(1, 0.94, 0.8), lantern: new THREE.Color(1, 0.66, 0.3), sky: new THREE.Color(0.62, 0.8, 1), red: new THREE.Color(1, 0.12, 0.08), green: new THREE.Color(0.2, 1, 0.45) };

// ---- Beams in the air: quads between two points, turned to the camera, wider at the far end ------------------------------
const RAYS = {
  N: 30, n: 0, o: null,
  init(world) {
    const n = this.N, F = k => new Float32Array(n * 4 * k), g = this.geo = new THREE.BufferGeometry(), id = new Uint16Array(n * 6); this.a = F(3); this.b = F(3); this.k = F(2); this.c = F(4); for (let i = 0; i < n; i++) { const v = i * 4; id.set([v, v + 1, v + 2, v + 2, v + 1, v + 3], i * 6); }
    g.setIndex(new THREE.BufferAttribute(id, 1)); g.setAttribute('position', new THREE.BufferAttribute(this.a, 3)); g.setAttribute('aEnd', new THREE.BufferAttribute(this.b, 3)); g.setAttribute('aK', new THREE.BufferAttribute(this.k, 2)); g.setAttribute('aC', new THREE.BufferAttribute(this.c, 4));
    const m = new THREE.ShaderMaterial({ uniforms: { uFogD: U.uFogD }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: 'attribute vec3 aEnd; attribute vec2 aK; attribute vec4 aC; uniform float uFogD; varying vec4 vC; varying float vX; void main() { vX = aK.x; vec4 p = modelViewMatrix * vec4(position, 1.0), q = modelViewMatrix * vec4(aEnd, 1.0); vC = vec4(aC.rgb, aC.a * exp(-uFogD * length(p.xyz)) * smoothstep(0.5, 9.0, length(p.xyz))); vec3 d = q.xyz - p.xyz, s = normalize(cross(d + vec3(1e-5), -p.xyz)); p.xyz += s * aK.x * max(aK.y, -p.z * 0.0012); gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec4 vC; varying float vX; void main() { float e = 1.0 - vX * vX; gl_FragColor = vec4(vC.rgb * vC.a * e * e, 1.0); }' });
    const o = this.o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 6; o.visible = false; world.add(o);
  },
  /** From a to b: half as wide as w0 there and w1 here, as bright as k0 there and k1 here. */
  add(ax, ay, az, bx, by, bz, w0, w1, c, k0, k1) { const i = this.n; if (i >= this.N || !this.o) return; this.n++; for (let j = 0; j < 4; j++) { const s = j < 2, v = (i * 4 + j) * 3, q = (i * 4 + j) * 4; this.a[v] = s ? ax : bx; this.a[v + 1] = s ? ay : by; this.a[v + 2] = s ? az : bz; this.b[v] = s ? bx : bx * 2 - ax; this.b[v + 1] = s ? by : by * 2 - ay; this.b[v + 2] = s ? bz : bz * 2 - az; this.k[(i * 4 + j) * 2] = j & 1 ? 1 : -1; this.k[(i * 4 + j) * 2 + 1] = s ? w0 : w1; this.c[q] = c.r; this.c[q + 1] = c.g; this.c[q + 2] = c.b; this.c[q + 3] = s ? k0 : k1; } },
  done() { if (!this.o) return; this.o.visible = this.n > 0; if (this.n) { this.geo.setDrawRange(0, this.n * 6); for (const k of ['position', 'aEnd', 'aK', 'aC']) this.geo.attributes[k].needsUpdate = true; } this.n = 0; },
};
// ---- What a beam lights on the ground: a small net laid over the land that makes what is under it brighter -----------------
const POOLS = {
  N: 24, S: 9, n: 0, o: null,
  init(world) {
    const n = this.N, S = this.S, V = S * S, uv = new Float32Array(n * V * 2), id = []; this.p = new Float32Array(n * V * 3); this.c = new Float32Array(n * V * 3); for (let i = 0; i < n; i++) { for (let j = 0; j < V; j++) { uv[(i * V + j) * 2] = (j % S) / (S - 1) * 2 - 1; uv[(i * V + j) * 2 + 1] = (j / S | 0) / (S - 1) * 2 - 1; } for (let y = 0; y < S - 1; y++) for (let x = 0; x < S - 1; x++) { const a = i * V + y * S + x; id.push(a, a + S, a + 1, a + 1, a + S, a + S + 1); } }
    const g = this.geo = new THREE.BufferGeometry(); g.setIndex(id); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('aC', new THREE.BufferAttribute(this.c, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const o = this.o = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor, vertexShader: 'attribute vec3 aC; varying vec2 vU; varying vec3 vC; void main() { vU = uv; vC = aC; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vU; varying vec3 vC; void main() { float d = dot(vU, vU), e = smoothstep(1.0, 0.1, d); gl_FragColor = vec4(vC * e * e, 1.0); }' })); o.frustumCulled = false; o.renderOrder = 1; o.visible = false; world.add(o);
  },
  /** Round (x, z): l metres along the heading a and w across it, k times as bright. */
  add(x, z, a, l, w, c, k) { const i = this.n; if (i >= this.N || !this.o || heightAt(x, z) < 0.3) return; this.n++; const S = this.S, s = Math.sin(a), q = Math.cos(a); for (let j = 0; j < S * S; j++) { const u = ((j % S) / (S - 1) * 2 - 1) * w, v = ((j / S | 0) / (S - 1) * 2 - 1) * l, px = x + q * u + s * v, pz = z - s * u + q * v, o = (i * S * S + j) * 3; this.p[o] = px; this.p[o + 1] = heightAt(px, pz) + 0.09; this.p[o + 2] = pz; this.c[o] = c.r * k; this.c[o + 1] = c.g * k; this.c[o + 2] = c.b * k; } },
  done() { if (!this.o) return; this.o.visible = this.n > 0; if (this.n) { this.geo.setDrawRange(0, this.n * (this.S - 1) * (this.S - 1) * 6); this.geo.attributes.position.needsUpdate = this.geo.attributes.aC.needsUpdate = true; } this.n = 0; },
};

/** Where a machine's lamps sit (across, up, along), and how far they reach. */
const DRIVES = { ntank: [0.95, 1.15, 3, 26], ftank: [1.1, 1.2, 3.1, 28], ally: [1.1, 1.2, 3.1, 28], raider: [0.6, 0.75, 1.9, 24], hauler: [0.9, 1.3, 3.6, 28], car: [0.66, 0.62, 2, 36], tank: [1.1, 1.2, 3.1, 36] };
/** Wing tips, for the small lights of what flies. */
const WINGS = { ace: [5.6, 0.1, -4.5], hawk: [4.6, 0, -3.6], njet: [4.6, 0, -3.6], jet: [5.6, 0.1, -4.5], prop: [5.2, 0.5, 0.4], rotor: [2.6, 0.2, 0], fcopter: [2.6, 0.2, 0], gunship: [2.6, 0.2, 0] };

const NIGHT = {
  on: false, gog: 0, k: 0, near: 0, L: [], dropT: 5, told: false,
  init(world) { RAYS.init(world); POOLS.init(world); },
  /** 0 in daylight, 1 under the moon or under the ground. */
  dark() { return Math.max(WORLD.skyK && WORLD.skyK.dark || 0, U.uInside.value); },
  reset() { for (const l of LANTERNS) l.on = true; if (RAYS.o) RAYS.o.visible = POOLS.o.visible = false; this.on = false; this.gog = 0; this.L.length = 0; this.dropT = 4; this.near = 0; this.told = false; },
  /** On with the goggles and out with your lamps, or the other way round. */
  flip() { if (!this.on && this.dark() < 0.45) { say(MAP.field ? 'TOO BRIGHT FOR THE GOGGLES' : 'THE ISLAND GLOWS. NO GOGGLES NEEDED', 1.4); sfx('deny'); return; } this.on = !this.on; sfx(this.on ? 'nv' : 'nvoff'); say(this.on ? 'GOGGLES ON, LAMPS OUT' : 'GOGGLES OFF, LAMPS ON', 1.3); },
  /** How strongly your own lamps burn. */
  lamp(y) { if (this.on) return 0; const k = Math.max(this.k > 0.45 ? this.k : 0, U.uInside.value); return y.kind === 'jet' || y.kind === 'prop' ? k * smooth(140, 50, y.high || 0) : k; },
  /** Whoever fires is seen: for a moment the flash gives the place away, and lights it up. */
  flash(u, x, y, z) { if (this.k < 0.2) return; u.flT = GAME.t + tune.flash_time; const e = GFX.cam.position; if (FX.lightT <= 0 && Math.hypot(x - e.x, y - e.y, z - e.z) < 170) FX.flash(x, y, z, u.side === 'foe' ? FXC.red : FX_HOT, 34, 0.07); },
  /** How well lit somebody is: 0 a shape in the dark, 1 as by day. */
  lit(u) {
    if (u.nlT > GAME.t) return u.nl; u.nlT = GAME.t + 0.25; const p = u.p; let k = u.flT > GAME.t ? 0.85 : u.small || u.kind === 'drone' ? 0 : 0.35; if (u === GAME.you && !this.on) k = Math.max(k, u.kind === 'foot' ? 0.4 : 0.6); if (u.beamT > GAME.t) k = 1;
    for (const l of LANTERNS) if (l.on && Math.abs(l.x - p.x) < 8 && Math.abs(l.z - p.z) < 8 && Math.abs(l.y - p.y) < 5) { const d = Math.hypot(l.x - p.x, l.z - p.z); if (d < tune.lantern_reach && (u !== GAME.you || sees(p.x, p.y + 1.1, p.z, l.x, l.y - 0.5, l.z))) k = Math.max(k, 0.95 * smooth(tune.lantern_reach, tune.lantern_reach * 0.5, d)); }
    for (const f of this.L) k = Math.max(k, f.k * smooth(260, 70, Math.hypot(f.x - p.x, f.z - p.z))); if (AIR.ready && k < 0.6) { const T = U.uTime.value; for (const c of AIR.cols) if (c.t1 > T && Math.abs(c.x - p.x) < 15 && Math.abs(c.z - p.z) < 15) { k = 0.6; break; } } return (u.nl = k);
  },
  /** From how many metres a soldier of theirs would notice you now. */
  seenAt(y) { return 95 * tune.foe_sight * LV.sight * WAR.dark(y) * (y.kind === 'drone' ? 0.62 : y.low ? 0.6 : 1); },
  /** A light on a small parachute: it bursts high up, burns, and swings down. */
  drop(x, z, o = {}) { const g = Math.max(floorAt(x, z, 9999), 0), f = { x, z, y: g + (o.up || tune.flare_up), t: 0, k: 0, c: o.c || GLOW.ours, s: 0, w: vr() * 9 }; if (this.L.length > 3) this.L.shift(); this.L.push(f); sfx('pop', x, f.y, z); FX.burst(x, f.y, z, 26, 26, f.c, { size: 1.6, life: 0.9 }); return f; },
  /** Over a battle one side or the other lights up the ground every so often. */
  fight(B, dt) { if (this.k < 0.5 || !tune.flare_every) return; this.dropT -= dt; if (this.dropT > 0) return; this.dropT = tune.flare_every * (0.7 + 0.6 * rng()); const s = rng() < 0.5 ? 0 : 1, q = B.at(s, (rng() - 0.5) * B.wide, 6 + rng() * 26); this.drop(q.x, q.z, { c: s ? GLOW.theirs : GLOW.ours }); },
  step(dt) {
    this.k = WORLD.skyK && WORLD.skyK.dark || 0; const G = this.on ? 1 : 0; if (this.on && this.dark() < 0.3) { this.on = false; say('IT IS LIGHT ENOUGH WITHOUT', 1.4); } this.gog = approach(this.gog, G, dt * 5);
    for (let i = this.L.length - 1; i >= 0; i--) { const f = this.L[i], n = tune.flare_life; f.t += dt; f.y -= tune.flare_fall * dt; f.x += (0.9 + Math.sin(f.t * 0.7 + f.w) * 1.6) * dt; f.z += (0.4 + Math.cos(f.t * 0.6 + f.w) * 1.6) * dt; f.k = smooth(0, 0.5, f.t) * smooth(n, n - 2.5, f.t) * (0.92 + 0.08 * Math.sin(f.t * 31)); f.s -= dt; if (f.s <= 0) { f.s = 0.16; if (AIR.ready) AIR.add(f.x, f.y + 0.6, f.z, (vr() - 0.5) * 0.6, 0.5, (vr() - 0.5) * 0.6, 0.5, 1.6, 6.5, 0.6, 0.58, 0.55, 0.3, 0, 0.3, 0.1); } if (f.t > n || f.y < Math.max(floorAt(f.x, f.z, f.y + 2), 0) + 0.5) this.L.splice(i, 1); }
    if (this.k > 0.5 && !this.told && RUN && RUN.range && RUN.phase === 'go' && RUN.pt > 1) { this.told = true; RUN.tip('IT IS NIGHT. {nv}: GOGGLES ON, LAMPS OUT. THEY NOTICE YOU LATER', 7); }
  },
  /** The light the nearest of the falling ones sheds. It takes the place of the island's moving street lamp. */
  shine(e) {
    const L = WORLD.lamp; let b = null, d0 = 1e9; this.lampA = null; for (const f of this.L) { const d = Math.hypot(f.x - e.x, f.z - e.z) / (0.3 + f.k); if (d < d0) { d0 = d; b = f; } } if (!b && this.k > 0.45) { let q = null; d0 = 70; for (const l of LANTERNS) { const d = l.on ? Math.hypot(l.x - e.x, l.z - e.z) : 99; if (d < d0) { d0 = d; q = l; } } if (q) { this.near = 0.001; this.lampA = q; this.lampK = smooth(70, 40, d0); L.color.copy(GLOW.lantern); L.position.set(q.x, q.y - 0.2, q.z); L.distance = 17; L.decay = 1.2; L.intensity = tune.lantern_light * smooth(70, 40, d0); const k = WORLD.skyK; if (U.uAmb) U.uAmb.value.set(k.up).multiplyScalar(k.amb * 0.318); return; } } if (!b) { if (this.near) { this.near = 0; L.color.set(0xffd9a8); L.distance = 34; L.decay = 1.3; L.intensity = 0; const k = WORLD.skyK; if (U.uAmb) U.uAmb.value.set(k.up).multiplyScalar(k.amb * 0.318); } return; }
    this.near = b.k * smooth(1500, 260, Math.hypot(b.x - e.x, b.z - e.z)); L.position.set(b.x, b.y, b.z); L.color.copy(b.c); L.distance = 620; L.decay = 1; L.intensity = tune.flare_light * b.k; const k = WORLD.skyK; if (U.uAmb) { U.uAmb.value.set(k.up).multiplyScalar(k.amb * 0.318); const q = tune.flare_glow * this.near; U.uAmb.value.r += b.c.r * q; U.uAmb.value.g += b.c.g * q; U.uAmb.value.b += b.c.b * q; }
  },
  draw() {
    if (CHEAP && !this.k) return; const e = GFX.cam.position; for (const f of this.L) { const d = Math.hypot(f.x - e.x, f.y - e.y, f.z - e.z), s = 3.2 + d * 0.012; FX.spark(f.x, f.y, f.z, 0, 0, 0, 0.034, _nc.copy(f.c).multiplyScalar(4.5 * f.k), { size: s, grav: 0 }); FX.spark(f.x, f.y, f.z, 0, 0, 0, 0.034, _nc.copy(f.c).multiplyScalar(0.9 * f.k), { size: s * 5, grav: 0 }); }
    if (this.k > 0.45) { this.lanterns(e); this.traffic(e); } RAYS.done(); POOLS.done();
  },
  /** The small lamps on the walls of a town: a warm patch under each. */
  lanterns(e) {
    if (!LANTERNS.length || Math.abs(LANTERNS[0].x - e.x) > 900) return; const L = []; for (const l of LANTERNS) if (l.on) { const d = Math.hypot(l.x - e.x, l.y - e.y, l.z - e.z); if (d < 700) L.push([d, l]); }
    L.sort((a, b) => a[0] - b[0]); L.forEach(([d, l], i) => { const q = 0.92 + 0.08 * Math.sin(U.uTime.value * 7 + l.x); FX.spark(l.x, l.y, l.z, 0, 0, 0, 0.034, _nc.copy(GLOW.lantern).multiplyScalar(1.5 * q), { size: 0.75 + d * 0.007, grav: 0 }); if (i < 14 && d < 190) POOLS.add(l.x, l.z, 0, tune.lantern_reach, tune.lantern_reach, GLOW.lantern, 11 * q * smooth(190, 120, d) * (l === this.lampA ? 1 - this.lampK : 1)); }); /* the nearest one has a true light: a painted patch on top of it would burn white */
  },
  /** Headlights of whoever drives, small lights on whatever flies, and the searchlights. */
  traffic(e) {
    const L = []; for (const u of GAME.units) {
      if (!u.on || !u.M || !u.M.g.visible) continue; const g = u.M.g.position, d = Math.hypot(g.x - e.x, g.y - e.y, g.z - e.z), me = u === GAME.you; if (u.ray) { if (u.lit9 && d < 3200) u.ray(d); continue; } if (me && this.on || u.parked || u.out > 0) continue; const D = DRIVES[u.kind], F = WINGS[u.kind];
      if (D && d < 460) L.push([d, u, D]); else if (F && d < 1900 && (!me || VIEW.nk < 0.5) && u.flying && u.flying()) { const q = u.M.g.quaternion, z = 0.35 + d * 0.0032; for (const s of [-1, 1]) { _n1.set(F[0] * s, F[1], F[2]).applyQuaternion(q).add(g); FX.spark(_n1.x, _n1.y, _n1.z, 0, 0, 0, 0.034, s > 0 ? GLOW.red : GLOW.green, { size: z, grav: 0 }); } if ((U.uTime.value * 0.9 + (u.hand || 0) * 0.3) % 1 < 0.08) FX.spark(g.x, g.y + 0.6, g.z, 0, 0, 0, 0.034, FXC.white, { size: z * 3.4, grav: 0 }); }
    }
    L.sort((a, b) => a[0] - b[0]); for (let i = 0; i < Math.min(8, L.length); i++) { const [d, u, D] = L[i], g = u.M.g, foe = u.side === 'foe', c = foe ? GLOW.theirs : GLOW.ours, k = smooth(460, 300, d), dn = 0.05; for (const s of [-1, 1]) { _n1.set(D[0] * s, D[1], D[2]).applyQuaternion(g.quaternion).add(g.position); _n2.set(D[0] * s * 1.9, D[1] - D[3] * dn, D[2] + D[3]).applyQuaternion(g.quaternion).add(g.position); RAYS.add(_n1.x, _n1.y, _n1.z, _n2.x, _n2.y, _n2.z, 0.14, 2.6, c, 0.2 * k, 0); FX.spark(_n1.x, _n1.y, _n1.z, 0, 0, 0, 0.034, c, { size: 0.9 + d * 0.006, grav: 0 }); } if (u !== GAME.you) { _n3.set(0, 0, 1).applyQuaternion(g.quaternion); const a = Math.atan2(_n3.x, _n3.z); POOLS.add(g.position.x + _n3.x * (D[2] + 12), g.position.z + _n3.z * (D[2] + 12), a, 12, 5.5, c, 5 * k); } }
  },
};
const _nc = new THREE.Color();
WAR.dark = T => { const k = NIGHT.k; return k < 0.05 ? 1 : lerp(1, lerp(tune.night_sight, 1, NIGHT.lit(T)), k); };

// ---- Searchlights ----------------------------------------------------------------------------------------------------------------
THINGS.lamp = { r: 0.75, h0: 0.35, h1: 1.35, big: 2, name: 'SEARCHLIGHT' };
MODEL.lamp = function () {
  const own = Lamp.own, C = own ? ALLY : FOE, M = new Model(C.hull, C.edge, { metal: 0.4, rough: 0.5 }), n = own ? 'lampo:' : 'lamp:'; piece(n + 'base', k => { k.cyl(0.6, 0.34, 0.3, 8, 0, 0.15, 0, C.dark, { edge: 0.6 }); k.box(1.3, 0.1, 0.32, 0, 0.36, 0, C.panel); k.both(q => q.box(0.1, 0.92, 0.24, 0.6, 0.8, 0, C.panel, { edge: 0.7 })); }, M.m, M.g);
  M.head = grp(M.g, 0, 1.08, 0); piece(n + 'drum', k => { k.cyl(0.48, 0.48, 0.7, 14, 0, 0, 0, C.hull, { ax: 'z', edge: 0.6 }); k.cyl(0.41, 0.41, 0.05, 14, 0, 0, 0.37, '#fff2cf', { ax: 'z', glow: 1, edge: 0 }); k.cyl(0.22, 0.32, 0.22, 10, 0, 0, -0.44, C.dark, { ax: 'z', edge: 0.5 }); }, M.m, M.head); return M;
};
/**
 * A lamp on a tower. It feels its way over the ground; when its light falls on you it stays on you for as long as it can,
 * and everybody near looks. It can be shot out. o: yaw (the middle of its sweep), span, rate, lo and hi (how near and far
 * it searches), sky (it only paints the clouds), seen(y) (called when it has found you).
 */
class Lamp extends Thing {
  constructor(o) { Lamp.own = o.side === 'you'; super('lamp', Object.assign({ loot: '' }, o)); this.a0 = this.yaw; this.span = o.span || 1.15; this.rate = o.rate || 0.24; this.lo = o.lo || 34; this.hi = o.hi || 130; this.sky = !!o.sky; this.found = o.seen || null; this.chase = 0; this.sx = this.p.x + Math.sin(this.yaw) * this.lo; this.sz = this.p.z + Math.cos(this.yaw) * this.lo; this.sy = this.p.y; this.ph = rng() * 6; this.far = 3200; this.lit9 = false; this.yaw = 0; this.q.identity(); if (this.sky) this.safe = true; }
  step(dt) {
    super.step(dt); this.lit9 = NIGHT.k > 0.45; if (!this.lit9 || this.dp > 3000) return; const p = this.p, Y = GAME.you, t = this.t * this.rate + this.ph; if (this.sky) { this.sx = p.x + Math.sin(this.a0 + Math.sin(t) * 0.9) * 420; this.sz = p.z + Math.cos(this.a0 + Math.sin(t * 0.83 + 2) * 0.9) * 420; this.sy = p.y + 900; return; }
    const low = Y && Y.on && !(Y.flying && Y.flying() && Y.high > 25); let x, z; if (this.chase > 0 && low) { x = Y.p.x; z = Y.p.z; } else { const a = this.a0 + Math.sin(t) * this.span, r = lerp(this.lo, this.hi, 0.5 + 0.5 * Math.sin(t * 1.7 + 1)); x = p.x + Math.sin(a) * r; z = p.z + Math.cos(a) * r; } const dx = x - this.sx, dz = z - this.sz, d = Math.hypot(dx, dz) || 1, v = Math.min(d, Math.max(tune.lamp_speed, d * 0.4) * dt) / d; this.sx += dx * v; this.sz += dz * v; this.sy = Math.max(heightAt(this.sx, this.sz), 0); this.chase -= dt; if (!low) return;
    const R = tune.lamp_spot * (0.8 + Math.hypot(this.sx - p.x, this.sz - p.z) / 260); if (Math.hypot(Y.p.x - this.sx, Y.p.z - this.sz) < R && sees(p.x, p.y + 1.1, p.z, Y.p.x, Y.my + 0.2, Y.p.z)) { if (this.chase <= 0) { say('THE LIGHT HAS YOU', 1.4); sfx('alarm', p.x, p.y, p.z); if (this.found) this.found(Y); else alarm(Y.p.x, Y.p.y, Y.p.z, 90); } this.chase = 2.6; Y.beamT = GAME.t + 0.5; Y.nlT = 0; }
  }
  /** Its beam and the bright patch at the end of it. d: how far the camera is. */
  ray(d) { const g = this.M.g.position, y = g.y + 1.08, dx = this.sx - g.x, dy = this.sy - y, dz = this.sz - g.z, l = Math.hypot(dx, dy, dz) || 1, own = this.side === 'you', c = own ? GLOW.sky : GLOW.lamp, k = smooth(3200, 1800, d), R = this.sky ? 26 : tune.lamp_spot * (0.8 + l / 260); RAYS.add(g.x + dx / l * 0.4, y + dy / l * 0.4, g.z + dz / l * 0.4, this.sx, this.sy, this.sz, 0.36, R * 0.92, c, (this.sky ? 0.2 : 0.3) * k, this.sky ? 0 : 0.045 * k); FX.spark(g.x + dx / l * 0.5, y + dy / l * 0.5, g.z + dz / l * 0.5, 0, 0, 0, 0.034, c, { size: 2 + d * 0.008, grav: 0 }); if (!this.sky && d < 900) { const a = Math.atan2(dx, dz), f = clamp(l / Math.max(6, -dy), 1, 2.4); POOLS.add(this.sx, this.sz, a, R * f, R, c, 9 * k); } }
  animate() { const g = this.M.g.position, dx = this.sx - g.x, dy = this.sy - g.y - 1, dz = this.sz - g.z; if (!this.lit9) return; this.M.g.rotation.set(0, Math.atan2(dx, dz), 0); this.M.head.rotation.x = -Math.atan2(dy, Math.hypot(dx, dz)); }
}
KINDS.lamp = Lamp;
/** Searchlights for a place, on the first n of its towers, looking away from its middle. */
function lampsFor(k, n = 2) { const S = SPOT[k], b = BASES[k]; if (!S || !S.towers || !b) return []; return S.towers.slice(0, n).map((q, i) => spawn('lamp', q[0], q[2], { y: q[1] + tune.lamp_lift, yaw: Math.atan2(q[0] - b.x, q[2] - b.z), rate: 0.2 + 0.05 * i })); }

// ---- The hour, on the open range -------------------------------------------------------------------------------------------------
const HOURS = MAP.field ? [['noon', 'NOON'], ['evening', 'EVENING'], ['night', 'NIGHT'], ['morning', 'MORNING'], ['snowfall', 'SNOWFALL'], ['storm', 'RAINSTORM'], ['dust', 'SANDSTORM']] : [['night', 'NIGHT'], ['dusk', 'DUSK'], ['dawn', 'DAWN'], ['storm', 'STORM'], ['null', 'RED SKY']];
const mapKey = () => (MAP.field ? 'field' : 'island'), hourOf = () => { const h = (SAVE.hour || {})[mapKey()]; return HOURS.some(q => q[0] === h) ? h : HOURS[0][0]; };
function setHour(d) { const i = HOURS.findIndex(q => q[0] === hourOf()), n = HOURS[(i + d + HOURS.length) % HOURS.length][0]; SAVE.hour = Object.assign({}, SAVE.hour, { [mapKey()]: n }); save(); if (RUN && RUN.range) { WORLD.setSky(n); NIGHT.told = false; } sfx('move'); }
/** After everything else has set its light: the falling ones. */
{ const base = WORLD.update; WORLD.update = function (cam, dt, focus) { base.call(this, cam, dt, focus); if (this.lamp && MAP.field) NIGHT.shine(cam.position); }; }
