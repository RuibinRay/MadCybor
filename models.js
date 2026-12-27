// PROTOTYPE - NOT FOR PRODUCTION
// Question: Is learning five very different vehicles through graded exams in one big neon world, then fighting on foot, fun for a whole rank?
// Date: 2026-12-24
// Every figure in the game, built from parts: your machines, the rogue AI's machines and androids, and what
// you carry on foot. All of them are invented. A figure faces +z, its left is +x, and stands on y = 0 unless it flies.
'use strict';

/** One mesh kept in the forge, in a material of its own. */
const ALLY = { hull: '#24365e', panel: '#3a4f86', dark: '#121829', pale: '#cfe0ff', glow: '#19e3ff', edge: 0x19e3ff }; // a cadet: the same suit in the academy's blue
function piece(name, fn, mat, parent) { const o = new THREE.Mesh(forge(name, fn), mat); o.castShadow = true; if (parent) parent.add(o); return o; }
const grp = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); if (parent) parent.add(g); return g; };
/** Light that adds to what is behind it: flames, rotor discs, glows. */
const glowMat = (color, k = 1, o = {}) => { const m = new THREE.MeshBasicMaterial(Object.assign({ color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }, o)); m.color.multiplyScalar(k); return m; };
/** The thin glass of a sight: a breath of light, no more. */
const paneMat = c => new THREE.MeshBasicMaterial({ color: c || 0xbfe4ff, transparent: true, opacity: 0.05, depthWrite: false, side: THREE.DoubleSide });
let _flameG = null, _discG = null, _padG = null;
const flameGeo = () => _flameG || (_flameG = (() => { const g = new THREE.ConeGeometry(1, 1, 12, 1, true); g.translate(0, 0.5, 0); g.rotateX(-Math.PI / 2); g.userData.shared = true; return g; })()); // its wide end at the origin, pointing back
const discGeo = () => _discG || (_discG = (() => { const g = new THREE.RingGeometry(0.12, 1, 28, 1); g.rotateX(-Math.PI / 2); g.userData.shared = true; return g; })());
const padGeo = () => _padG || (_padG = (() => { const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); g.userData.shared = true; return g; })());

/** What every figure has: its group, the numbers its materials read, and ways to flash, fade and recolour it. */
class Model {
  constructor(paint, edge, o = {}) { this.g = new THREE.Group(); this.m = hardMat(Object.assign({ paint, edge }, o)); this.us = [this.m.userData.u]; this.flames = []; this.rotors = []; this.t = 0; this.lods = []; this.fine = []; this.afar = false; }
  /** A part modelled in Blender: in full near by, in its light make far off. */
  kit(id, part, parent) { const near = warGeo(id, part), o = new THREE.Mesh(near, this.m); o.castShadow = true; if (parent) parent.add(o); this.lods.push({ o, near, far: warGeo(id, part, true) }); return o; }
  /** Changes between the two makes. d: metres from the eye, counted as nearer when the view is zoomed in. */
  near(d) { const far = d > tune.far_make * (this.afar ? 0.92 : 1); if (far === this.afar) return; this.afar = far; for (const q of this.lods) q.o.geometry = far ? q.far : q.near; for (const o of this.fine) o.visible = !far; if (!far && this.tracks) this.tracks(0, 0); }
  hit(k) { if (MAP.field) k *= 0.32; /* by day a full flash would turn the whole machine white */ for (const u of this.us) u.uHit.value = k; if (this.paintMat) this.paintMat.emissive.setScalar(k * 0.8); }
  gone(k) { for (const u of this.us) if (u.uGone) u.uGone.value = k; }
  flame(parent, x, y, z, r, color) { const m = new THREE.Mesh(flameGeo(), glowMat(color, 1.6)), c = new THREE.Mesh(flameGeo(), glowMat(0xffffff, 1.2)); const g = grp(parent, x, y, z); g.add(m, c); c.scale.set(0.5, 0.5, 0.6); g.visible = false; this.flames.push({ g, r }); return g; }
  /** Length of the exhaust flames, metres. */
  burn(len) { for (const f of this.flames) { const k = len * (0.85 + 0.3 * vr()); f.g.visible = len > 0.05; f.g.scale.set(f.r, f.r, Math.max(0.01, k)); } }
  rotor(parent, x, y, z, r, blades, color, o = {}) { const g = grp(parent, x, y, z), b = grp(g); if (o.kit) this.kit(o.kit, 'rotor', b).castShadow = false; else piece('rotor:' + r + ':' + blades, k => { for (let i = 0; i < blades; i++) k.box(r * 0.94, r * 0.03, r * 0.16, r * 0.5 * Math.cos(i * TAU / blades), 0, -r * 0.5 * Math.sin(i * TAU / blades), '#8fa6dc', { ry: i * TAU / blades, edge: 0.5, rx: 0 }); }, this.m, b).castShadow = false; const d = new THREE.Mesh(discGeo(), MAP.field ? new THREE.MeshBasicMaterial({ color: 0x34332e, transparent: true, depthWrite: false, side: THREE.DoubleSide }) : glowMat(color, 0.16, { fog: false })); d.scale.setScalar(r); g.add(d); /* by day a blur of dark blades, on the island a disc of light */ if (o.rx) g.rotation.x = o.rx; this.rotors.push({ b, d, dir: o.dir || 1 }); return g; }
  spin(dt, rate) { for (const r of this.rotors) { r.b.rotation.y += r.dir * rate * dt; r.d.material.opacity = clamp(rate / 30, 0, 1) * (MAP.field ? 0.24 : 1); } }
  /** The dark under a machine that stands on the ground, w by l metres: it stays when the sun is behind a hill. */
  shadow(w, l) { const s = new THREE.Mesh(padGeo(), _shadeM || (_shadeM = Object.assign(new THREE.MeshBasicMaterial({ color: 0x000000, map: underTex(), transparent: true, opacity: 0.8, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { userData: { shared: true } }))); s.scale.set(w * 1.5, 1, l * 1.35); s.position.y = 0.045; s.renderOrder = -1; this.g.add(s); this.under = s; return s; }
  drop() { dropGroup(this.g); }
}
let _shadeM = null, _under = null;
const underTex = () => _under || (_under = canvasTex(64, 64, (g, w, h) => { const d = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = Math.abs(x / (w - 1) - 0.5) * 2, v = Math.abs(y / (h - 1) - 0.5) * 2, a = smooth(1, 0.42, u) * smooth(1, 0.5, v), o = (y * w + x) * 4; d.data[o] = d.data[o + 1] = d.data[o + 2] = 255; d.data[o + 3] = 255 * a; } g.putImageData(d, 0, 0); }, { clamp: true }));

// ---- Tracks ----
/** The road wheels [z, y, r] of each tracked machine from front to back, the two wheels its tracks turn round, how far out they run, and a link's pitch. */
const TRACKS = { tank: { road: [2.25, 1.35, 0.45, -0.45, -1.35, -2.25].map(z => [z, 0.44, 0.36]), front: [3.02, 0.8, 0.31], rear: [-3.02, 0.8, 0.31], x: 1.88, r: 0.36, pitch: 0.196, link: 0.17 } };
/** A belt round wheels [[z, y, r], ...] in the order it passes them, over the top first: its length, and points on it as [z, y, slope], evenly spread. */
function belt(C, n = 256) {
  const k = C.length, N = C.map((a, i) => { const b = C[(i + 1) % k], dz = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dz, dy), s = (a[2] - b[2]) / l, c = Math.sqrt(1 - s * s); return Math.atan2(-dz / l * c + dy / l * s, dy / l * c + dz / l * s); }), P = []; // the angle at which each straight run leaves its wheel
  C.forEach((a, i) => { const a0 = N[(i + k - 1) % k]; let a1 = N[i]; while (a1 < a0) a1 += TAU; const m = Math.max(1, Math.ceil((a1 - a0) / 0.16)); for (let j = 0; j <= m; j++) { const t = a0 + (a1 - a0) * j / m; P.push([a[0] + a[2] * Math.cos(t), a[1] + a[2] * Math.sin(t)]); } });
  const S = [0]; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; S.push(S[i] + Math.hypot(q[0] - p[0], q[1] - p[1])); }); const L = S[P.length], T = []; let j = 0;
  for (let i = 0; i < n; i++) { const d = i / n * L; while (S[j + 1] < d) j++; const p = P[j], q = P[(j + 1) % P.length], t = (d - S[j]) / Math.max(1e-6, S[j + 1] - S[j]); T.push([lerp(p[0], q[0], t), lerp(p[1], q[1], t), Math.atan2(q[1] - p[1], q[0] - p[0])]); } return { L, T };
}
const _belts = {};
/** Wheels that turn and links that run: M.tracks(l, r) moves each side on by so many metres. Far off both stand still in the light make of the hull. */
function runningGear(M, id, parent, R) {
  const h = 0.02, B = _belts[id] || (_belts[id] = belt([[R.front[0], R.front[1], R.front[2] + h], [R.rear[0], R.rear[1], R.rear[2] + h], ...[R.road[R.road.length - 1], R.road[0]].map(w => [w[0], w[1], w[2] + h])])), n = Math.round(B.L / R.pitch), W = [R.front, ...R.road, R.rear], nt = B.T.length;
  const add = (part, c) => { const o = new THREE.InstancedMesh(warGeo(id, part), M.m, c); o.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.6, 0), 4.4); o.receiveShadow = false; parent.add(o); M.fine.push(o); return o; }, links = M.cleats = add('link', n * 2), wheels = add('wheel', W.length * 2), m = new THREE.Matrix4(), t = new THREE.Matrix4(), run = M.run = [0, 0]; wheels.castShadow = true;
  M.tracks = (l, r) => {
    run[0] += l; run[1] += r; if (M.afar) return; const e = m.elements;
    for (let s = 0; s < 2; s++) {
      const x = s ? -R.x : R.x; for (let i = 0; i < n; i++) { const d = (((i / n * B.L - run[s]) % B.L + B.L) % B.L) / B.L * nt, a = Math.floor(d) % nt, p = B.T[a], q = B.T[(a + 1) % nt], f = d - Math.floor(d); m.makeRotationX(-(p[2] + angDiff(q[2], p[2]) * f)); for (const c of [8, 9, 10]) e[c] *= R.pitch / R.link; m.setPosition(x, lerp(p[1], q[1], f), lerp(p[0], q[0], f)); links.setMatrixAt(s * n + i, m); }
      W.forEach((w, i) => { const k = w[2] / R.r; m.makeRotationX(run[s] / w[2]); if (s) m.multiply(t.makeRotationY(Math.PI)); m.scale(_v.set(1, k, k)); m.setPosition(x, w[1], w[0]); wheels.setMatrixAt(s * W.length + i, m); });
    }
    links.instanceMatrix.needsUpdate = wheels.instanceMatrix.needsUpdate = true;
  }; M.tracks(0, 0);
}

const MODEL = {
  // ---- Your machines ----
  car(id, paint, glow) {
    const K = window.CARKIT && window.CARKIT.cars[id], M = new Model(paint, glow), body = M.body = grp(M.g), g = new THREE.Color(glow);
    M.wheels = []; const pad = new THREE.Mesh(padGeo(), glowMat(glow, 0.2, { map: softDot() })); pad.scale.set(4.4, 1, 6); pad.position.y = 0.07; M.g.add(pad); M.pad = pad; M.shadow(id === 'comet' ? 1.1 : id === 'titan' ? 3.4 : 2.4, id === 'comet' ? 2.6 : 4.9);
    if (!K) { piece('car:none', k => { k.loft([{ z: -2, p: oct(1.8, 0.6, 0.6) }, { z: 0, p: oct(1.9, 0.9, 0.7) }, { z: 2.1, p: oct(1.6, 0.3, 0.4) }], 0, 0, 0, '#24365e', { paint: 1 }); }, M.m, body); return M; }
    const mt = carMats(paint, '#' + g.getHexString()), mat = n => (n === 'paint' ? mt.paint : n === 'canopy' ? mt.canopy : mt.kit), add = (rec, key, parent, flip) => { const ge = carGeo(rec, key, flip), o = new THREE.Mesh(ge, ge.userData.mats.map(mat)); o.castShadow = true; parent.add(o); return o; };
    M.us.push(mt.u); M.paintMat = mt.paint; M.mats = mt; const Q = K.meta; for (const n of ['body', 'odd']) if (K.mesh[n]) add(K.mesh[n], id + ':' + n, body);
    for (const q of Q.wheels) { const piv = grp(body, q.x, q.y, q.z), spin = grp(piv), flip = q.x < 0, W = window.CARKIT.wheels; M.wheels.push({ piv, spin, r: q.r, front: q.front, x: q.x, z: q.z }); if (q.part) { add(K.mesh[q.part], id + ':' + q.part, spin, flip); continue; } for (const n of ['tyre:' + q.tyre, 'rim:' + q.rim]) add(W[n], n, spin, flip).scale.set(q.w, q.r, q.r); if (q.both) add(W['rim:' + q.rim], 'rim:' + q.rim, spin, true).scale.set(q.w, q.r, q.r); }
    if (Q.pilot) { const d = M.driver = grp(body, ...Q.pilot); add(window.CARKIT.wheels.driver, 'driver', d); }
    for (const e of Q.exhaust) M.flame(body, e[0], e[1], e[2], 0.13, glow); M.deckY = Q.deckY; M.topZ = Q.topZ; return M;
  },
  tank(paint) {
    const M = new Model(paint, 0x19e3ff, { metal: 0.5, rough: 0.42 }), b = M.body = grp(M.g); M.kit('tank', 'hull', b); M.turret = grp(b, 0, 1.64, -0.45); M.kit('tank', 'turret', M.turret); M.gun = grp(M.turret, 0, 0.46, 1.45); M.kit('tank', 'gun', M.gun); M.barrel = M.kit('tank', 'barrel', M.gun); runningGear(M, 'tank', b, TRACKS.tank); return M;
  },
  boat(paint) {
    const M = new Model(paint, 0x19e3ff, { metal: 0.4, rough: 0.36 }), b = M.body = grp(M.g); M.kit('boat', 'hull', b); M.gun = grp(b, 0, 1.3, 2.35); M.kit('boat', 'gun', M.gun); for (const s of [-1, 1]) M.flame(b, s * 0.72, 1.5, -4.8, 0.3, 0x19e3ff); return M;
  },
  /** The island on our carrier's deck: it is parked like a machine, so that it too has a light make for far away. */
  tower(paint) { const M = new Model(paint, 0x19e3ff, { metal: 0.3, rough: 0.6 }); M.body = grp(M.g); M.kit('tower', 'hull', M.body); return M; },
  prop(paint) {
    const M = new Model(paint, 0xffb020, { metal: 0.35, rough: 0.45 }), b = M.body = grp(M.g); M.kit('prop', 'hull', b); M.gear = grp(b); M.kit('prop', 'gear', M.gear); const hub = grp(b, 0, 0.03, 3.66); hub.rotation.x = Math.PI / 2; M.rotor(hub, 0, 0, 0, 1.55, 3, 0xffd890, { kit: 'prop' }); return M;
  },
  jet(paint) {
    const M = new Model(paint, 0x19e3ff, { metal: 0.6, rough: 0.35 }), b = M.body = grp(M.g); M.kit('jet', 'hull', b); M.darts = [-3.7, -2.5, 2.5, 3.7].map(x => { const o = M.kit('jet', 'dart', b); o.position.set(x, -0.46, -2.7); return o; }); M.gear = grp(b); M.kit('jet', 'gear', M.gear); for (const s of [-1, 1]) M.flame(b, s * 0.64, 0.12, -7.3, 0.42, 0x4aa8ff); return M;
  },
  gunship(paint) {
    const M = new Model(paint, 0x7dff5a, { metal: 0.5, rough: 0.42 }), b = M.body = grp(M.g); M.kit('gunship', 'hull', b); for (const s of [1, -1]) M.rotor(b, s * 3.2, 0.46, 0.12, 1.55, 5, 0x9fffc0, { kit: 'gunship', dir: s }); M.gun = grp(b, 0, -0.78, 2.5); M.kit('gunship', 'gun', M.gun); return M;
  },
  drone(paint) {
    const M = new Model(paint, 0xffb020, { metal: 0.4, rough: 0.45 }), b = M.body = grp(M.g); M.kit('drone', 'hull', b);
    for (const x of [-1, 1]) for (const z of [-1, 1]) M.rotor(b, x * 0.52, 0.05, z * 0.52, 0.3, 2, 0xffe0a0, { dir: x * z, kit: 'drone' }); M.cube = piece('drone:cube', k => k.box(0.24, 0.24, 0.24, 0, 0, 0, '#ff2bd6', { glow: 0.6, edge: 1 }), M.m, b); M.cube.position.set(0, -0.22, 0); return M;
  },

  // ---- The rogue AI's machines, all dark red and sharp ----
  skitter() {
    const M = new Model(FOE.hull, 0xff8a30, { metal: 0.4, rough: 0.4 }), b = M.body = grp(M.g, 0, 0.46, 0); M.kit('skitter', 'hull', b);
    M.legs = []; for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2, l = grp(b, Math.cos(a) * 0.22, 0.02, Math.sin(a) * 0.3); l.rotation.y = -a; const j = grp(l); M.kit('skitter', 'leg', j); M.legs.push(j); } M.walk = d => M.legs.forEach((j, i) => { const p = d * 4 + (i % 2 ? Math.PI : 0); j.rotation.z = Math.max(0, Math.sin(p)) * 0.4; j.rotation.y = Math.cos(p) * 0.45; }); return M;
  },
  sentry() {
    const M = new Model(FOE.hull, FOE.edge, { metal: 0.4, rough: 0.5 }); M.kit('sentry', 'hull', M.g); M.turret = grp(M.g, 0, 1.75, 0); M.gun = grp(M.turret); M.kit('sentry', 'gun', M.gun); return M;
  },
  moth() {
    const M = new Model(FOE.hull, FOE.edge, { metal: 0.4, rough: 0.4 }), b = M.body = grp(M.g); M.kit('moth', 'hull', b);
    M.wings = [1, -1].map(s => { const w = grp(b, s * 0.12, 0.08, 0.05), f = grp(w); if (s < 0) f.scale.x = -1; M.kit('moth', 'wing', f); return w; }); M.flap = p => { const a = Math.sin(p) * 0.55 + 0.15; M.wings[0].rotation.z = a; M.wings[1].rotation.z = -a; }; return M;
  },
  raider(kind) { // the scrap-built buggy, or the six-wheeled hauler
    const M = MODEL.car(kind === 'hauler' ? 'brick' : 'scrap', 0x5a1424, 0xff3b30); M.turret = grp(M.body, 0, (M.deckY || 1.5) + 0.05, (M.topZ || -0.3)); M.gun = grp(M.turret, 0, 0.35, 0); M.kit('mount', 'hull', M.turret); M.kit('mount', 'gun', M.gun); M.m.userData.u.uEdgeC.value.set(FOE.edge); return M;
  },
  ntank() {
    const M = new Model(FOE.hull, FOE.edge, { metal: 0.45, rough: 0.5 }), b = M.body = grp(M.g); M.kit('ntank', 'hull', b); M.turret = grp(b, 0, 1.9, -0.1); M.kit('ntank', 'turret', M.turret); M.gun = grp(M.turret, 0, 0.5, 0.9); M.kit('ntank', 'gun', M.gun); return M;
  },
  njet() {
    const M = new Model(FOE.hull, FOE.edge, { metal: 0.5, rough: 0.4 }), b = M.body = grp(M.g); M.kit('njet', 'hull', b); for (const s of [-1, 1]) M.flame(b, s * 0.42, 0, -3.4, 0.3, 0xff5a30); return M;
  },
  nboat() {
    const M = new Model(FOE.hull, FOE.edge, { metal: 0.4, rough: 0.45 }), b = M.body = grp(M.g); M.kit('nboat', 'hull', b); M.turret = grp(b, 0, 1.55, 2.4); M.kit('nboat', 'turret', M.turret); M.gun = grp(M.turret, 0, 0.5, 0.2); M.kit('nboat', 'gun', M.gun); return M;
  },
  spire() { // anti-air: it stares, then lets seekers go
    const M = new Model(FOE.hull, FOE.edge, { metal: 0.4, rough: 0.5 }); M.kit('spire', 'hull', M.g); M.turret = grp(M.g, 0, 11.4, 0); M.gun = grp(M.turret); M.kit('spire', 'gun', M.gun);
    M.halo = grp(M.g, 0, 13.4, 0); piece('spire:halo', k => { k.ring(1.9, 0.07, 36, 6, 0, 0, 0, FOE.dark, { rx: Math.PI / 2 }); k.ring(1.96, 0.05, 36, 5, 0, 0, 0, FOE.glow, { rx: Math.PI / 2, glow: 1 }); for (let i = 0; i < 6; i++) { const a = i * TAU / 6; k.box(0.5, 0.2, 0.24, Math.cos(a) * 1.9, 0, Math.sin(a) * 1.9, FOE.panel, { ry: Math.PI / 2 - a, edge: 0.6 }); } }, M.m, M.halo); return M;
  },
  relay() { // what holds a base's signal up: the usual target
    const M = new Model(FOE.hull, 0xff8a30, { metal: 0.4, rough: 0.4 }); piece('relay:base', k => { k.cyl(1.7, 1.3, 0.7, 8, 0, 0.35, 0, FOE.dark, { edge: 1 }); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78; k.frus(0.4, 0.4, 0.16, 0.16, 3.6, Math.cos(a) * 1.15, 0.5, Math.sin(a) * 1.15, FOE.panel, { edge: 1, sx: -Math.cos(a) * 0.5, sz: -Math.sin(a) * 0.5 }); } }, M.m, M.g); M.core = grp(M.g, 0, 2.7, 0); piece('relay:core', k => { k.add(new THREE.OctahedronGeometry(0.85), 0, 0, 0, '#ff8a30', { s: [1, 1.7, 1], glow: 0.75, edge: 1 }); k.ring(1.35, 0.06, 28, 5, 0, 0, 0, FOE.glow, { rx: Math.PI / 2, glow: 1 }); }, M.m, M.core); return M;
  },
  silo() { const M = new Model(FOE.hull, FOE.edge, { metal: 0.4, rough: 0.5 }); piece('silo:all', k => { k.cyl(7, 7, 15, 14, 0, 7.5, 0, FOE.panel, { edge: 0.8 }); k.cyl(7, 2.8, 3.5, 14, 0, 16.7, 0, FOE.hull, { edge: 0.8 }); for (const y of [3.7, 10.5]) k.cyl(7.1, 7.1, 0.5, 14, 0, y, 0, FOE.glow, { glow: 0.9, edge: 0 }); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; k.box(1.2, 14, 0.8, Math.cos(a) * 7.1, 7, Math.sin(a) * 7.1, FOE.dark, { ry: -a + Math.PI / 2, edge: 0.6 }); } }, M.m, M.g); return M; },
  core() { const M = new Model(FOE.hull, 0xff5ad0, { metal: 0.4, rough: 0.3 }); M.core = grp(M.g, 0, 3.4, 0); piece('core:mid', k => { k.add(new THREE.IcosahedronGeometry(1.7, 0), 0, 0, 0, '#ff2b60', { glow: 0.6, edge: 1.4 }); }, M.m, M.core); M.shell = grp(M.g, 0, 3.4, 0); piece('core:shell', k => { for (let i = 0; i < 3; i++) k.ring(2.7 + i * 0.4, 0.09, 40, 6, 0, 0, 0, i % 2 ? '#ff8a30' : FOE.glow, { rx: i * 1.05, ry: i * 0.7, glow: 1 }); }, M.m, M.shell); piece('core:feet', k => { for (let i = 0; i < 3; i++) { const a = i * TAU / 3; k.frus(0.7, 0.7, 0.3, 0.3, 1.8, Math.cos(a) * 2.6, 0, Math.sin(a) * 2.6, FOE.panel, { edge: 1, sx: -Math.cos(a) * 0.9, sz: -Math.sin(a) * 0.9 }); } }, M.m, M.g); return M; },
  target() { const M = new Model(0x2a3f70, 0xffb020, { metal: 0.3, rough: 0.6 }); M.body = grp(M.g); piece('target:all', k => { k.box(0.2, 2.2, 0.2, 0, 1.1, -0.15, '#33456f', { edge: 0.5 }); k.cyl(1.7, 1.7, 0.2, 20, 0, 3.0, 0, '#1b2747', { ax: 'z', edge: 1 }); for (const [r, c] of [[1.4, '#ffb020'], [0.95, '#19e3ff'], [0.45, '#ff2bd6']]) k.ring(r, 0.09, 30, 6, 0, 3.0, 0.13, c, { glow: 1 }); k.ball(0.18, 0, 3.0, 0.14, '#ffffff', { glow: 1, edge: 0 }); }, M.m, M.body); return M; },
  popup() { const M = new Model(0x2a3f70, 0xffb020, { metal: 0.2, rough: 0.7 }); M.body = grp(M.g); piece('popup:all', k => { k.frus(0.5, 0.06, 0.62, 0.06, 1.0, 0, 0.3, 0, '#24365e', { edge: 1 }); k.frus(0.62, 0.06, 0.24, 0.06, 0.24, 0, 1.3, 0, '#24365e', { edge: 1 }); k.cyl(0.2, 0.2, 0.06, 6, 0, 1.72, 0, '#ffb020', { ax: 'z', glow: 0.7, edge: 1 }); k.ring(0.17, 0.025, 20, 5, 0, 1.05, 0.05, '#ffb020', { glow: 1 }); k.box(0.1, 0.4, 0.1, 0, 0.15, 0, '#33456f', { edge: 0 }); }, M.m, M.body); return M; },
  /** Two legs, a gun on each side: feet are planted by the walker code in foes.js. */
  golem() {
    const M = new Model(FOE.hull, FOE.edge, { metal: 0.45, rough: 0.5 }), b = M.body = grp(M.g, 0, 4.4, 0); M.kit('golem', 'hull', b); M.arms = [-1, 1].map(s => { const a = grp(b, s * 2.0, 0.9, 0.1); M.kit('golem', 'arm', a); return a; });
    M.legs = [-1, 1].map(s => ({ hip: [s * 0.95, -0.5, 0], home: [s * 1.25, 0, 0.1], a: 2.5, b: 2.28, up: M.kit('golem', 'thigh', M.g), lo: M.kit('golem', 'shin', M.g), ft: M.kit('golem', 'foot', M.g), bend: 1 })); return M;
  },
  /** The Remainder: what is left when everything else has been divided out. */
  boss() {
    const M = new Model(FOE.hull, 0xff2b50, { metal: 0.5, rough: 0.42 }), b = M.body = grp(M.g, 0, 15, 0);
    piece('boss:body', k => { k.cyl(4.6, 6.2, 2.6, 8, 0, -1.2, 0, FOE.panel, { edge: 1.2 }); k.cyl(6.2, 3.4, 2.4, 8, 0, 1.3, 0, FOE.hull, { edge: 1.2 }); k.cyl(3.6, 4.6, 1.8, 8, 0, -3.3, 0, FOE.dark, { edge: 1 }); k.cyl(6.3, 6.3, 0.4, 8, 0, 0.1, 0, FOE.glow, { glow: 1, edge: 0 }); for (let i = 0; i < 8; i++) { const a = i * TAU / 8; k.box(1.0, 1.6, 0.6, Math.cos(a) * 5.4, 1.5, Math.sin(a) * 5.4, FOE.dark, { ry: -a + Math.PI / 2, edge: 0.8, rx: 0 }); } k.frus(3.4, 3.4, 1.6, 1.6, 2.6, 0, 2.4, 0, FOE.panel, { edge: 1.2 }); }, M.m, b);
    M.head = grp(b, 0, 5.6, 0); piece('boss:head', k => { k.add(new THREE.OctahedronGeometry(2.1), 0, 0, 0, FOE.hull, { s: [1.1, 0.9, 1.3], edge: 1.4 }); k.box(2.2, 0.24, 0.3, 0, 0.25, 2.0, FOE.glow, { glow: 1, edge: 0 }); k.both(q => q.frus(0.6, 0.6, 0.05, 0.05, 3.0, 1.4, 0.8, -0.4, FOE.pale, { sx: 1.4, sz: -0.8, edge: 1 })); }, M.m, M.head);
    M.eye = grp(b, 0, -4.6, 0); M.eyeM = hardMat({ edge: 0xffb020, edgeK: 1.4 }); M.us.push(M.eyeM.userData.u); piece('boss:eye', k => { k.add(new THREE.IcosahedronGeometry(1.9, 1), 0, 0, 0, '#ffb020', { glow: 0.9, edge: 1 }); }, M.eyeM, M.eye); M.lids = [0, 1, 2].map(i => { const l = grp(b, 0, -4.6, 0); l.rotation.y = i * TAU / 3; const j = grp(l, 0, 1.2, 0); piece('boss:lid', k => { k.frus(3.2, 0.4, 2.2, 0.4, 3.4, 0, -3.4, 2.1, FOE.hull, { edge: 1.2, sz: -0.4 }); }, M.m, j); return j; });
    M.ring = grp(b, 0, 0.4, 0); piece('boss:ring', k => { k.ring(10.5, 0.45, 48, 8, 0, 0, 0, FOE.panel, { rx: Math.PI / 2 }); k.ring(10.5, 0.16, 48, 6, 0, 0.45, 0, FOE.glow, { rx: Math.PI / 2, glow: 1 }); for (let i = 0; i < 6; i++) { const a = i * TAU / 6; k.frus(1.6, 1.6, 0.6, 0.6, 1.8, Math.cos(a) * 10.5, 0.2, Math.sin(a) * 10.5, FOE.hull, { ry: -a, edge: 1.2 }); k.ball(0.55, Math.cos(a) * 10.5, -0.7, Math.sin(a) * 10.5, '#ff8a30', { glow: 1, edge: 0 }); } }, M.m, M.ring);
    M.legs = [0, 1, 2, 3].map(i => { const a = Math.PI / 4 + i * Math.PI / 2; return { hip: [Math.cos(a) * 5.2, -0.4, Math.sin(a) * 5.2], home: [Math.cos(a) * 14.5, 0, Math.sin(a) * 14.5], a: 12, b: 17, up: piece('boss:thigh', k => { k.frus(1.6, 1.8, 2.4, 2.6, 12, 0, -12, 0, FOE.panel, { edge: 1.2 }); k.box(0.3, 9, 0.2, 0, -6, 1.2, FOE.glow, { glow: 0.8, edge: 0 }); }, M.m, M.g), lo: piece('boss:shin', k => { k.frus(0.7, 0.7, 2.0, 2.2, 15.4, 0, -15.4, 0, FOE.hull, { edge: 1.2 }); k.frus(0.1, 0.1, 1.6, 1.6, 2.4, 0, -17.2, 0, FOE.dark, { edge: 1.2 }); k.cyl(1.3, 1.3, 0.3, 6, 0, -4, 0, FOE.glow, { glow: 1, edge: 0 }); }, M.m, M.g), bend: -1 }; }); return M;
  },

  // ---- On foot ----
  /** What is in your hands, drawn close to the eye. */
  arm(id) {
    const kid = 'arm_' + id, K = window.WARKIT[kid], m = K.meta, H = window.WARKIT.hands.meta, M = new Model(0x24365e, 0x19e3ff, { metal: 0.4, rough: 0.5, edgeK: 0.8, edgeW: 0.12, grit: 0.8 }), b = M.body = grp(M.g), has = p => K.mesh[p] || K.mesh[p + '_odd'], put = (kit, p, mat, parent) => { const o = new THREE.Mesh(warGeo(kit, p), mat); o.castShadow = false; o.frustumCulled = false; parent.add(o); return o; };
    put(kid, 'body', M.m, b); M.us[0].uEdgeC.value.set(LIT_OF[kid]); M.meta = m; M.P = {}; M.muzzle = m.muzzle; M.sight = m.sight;
    for (const p of ['bolt', 'mag', 'pump', 'drum', 'disc', 'links', 'core', 'dot']) if (has(p)) { const at = p === 'drum' ? [0, m.drum[1], 0] : p === 'disc' ? [0, 0, m.spin[1]] : [0, 0, 0], g = M.P[p] = grp(b, ...at); g.userData.at = at; const o = put(kid, p, M.m, g); if (p === 'drum') o.position.y = -at[1]; }
    // Two gloved hands, each with a sleeve that runs back to its elbow.
    const S = M.skin = hardMat({ paint: 0x24365e, edge: 0x19e3ff, metal: 0, rough: 0.95, edgeK: 0, grit: 1.3 }), u = S.userData.u; M.us.push(u); u.uCamo.value = CLOTH.coat.map(q => new THREE.Color(q)); u.uCamoS.value = CLOTH.coatS;
    const hand = (at, L) => { const g = grp(b, ...at); g.userData.at = at; g.userData.pose = {}; for (const p of L) { const q = grp(g); put('hands', p, S, q); const w = H[p], s = grp(q, w[0][0] + w[1][0] * 0.052, w[0][1] + w[1][1] * 0.052, w[0][2] + w[1][2] * 0.052); put('hands', 'sleeve', S, s); q.userData.sleeve = s; q.visible = p === L[0]; g.userData.pose[p] = q; } return g; };
    M.right = hand([0, ...m.grip], ['grip']); M.left = hand(m.hold || m.fist || [0, ...m.cup], m.hold ? ['hold', 'fist'] : m.fist ? ['fist'] : ['cup', 'fist']); M.pose = p => { const L = M.left.userData.pose; if (M.held === p || !L[p]) return; M.held = p; for (const q in L) L[q].visible = q === p; }; M.held = m.hold ? 'hold' : m.fist ? 'fist' : 'cup'; if (FEEL[id].flash) M.fire = flashOn(M, ARMS[id].fx || ARMS[id].c); if (!CASES.o && GFX.gun) CASES.make(); /* made now, so that the first shot does not wait for them */
    if (m.pane) { const g = new THREE.Mesh(new THREE.PlaneGeometry(m.pane[2], m.pane[3]), paneMat()); g.position.set(0, m.pane[0], m.pane[1]); g.rotation.y = Math.PI; g.renderOrder = 3; b.add(g); }
    if (m.count && m.count[5]) { const c = m.count, g = grp(b, c[0], c[1], c[2]), W = 96, Hh = 54, cv = document.createElement('canvas'); cv.width = W; cv.height = Hh; const x = cv.getContext('2d'), t = M.tex = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; g.rotation.set(c[3] * DEG, -c[4] * DEG, 0, 'YXZ'); const p = new THREE.Mesh(new THREE.PlaneGeometry(c[5], c[6]), new THREE.MeshBasicMaterial({ map: t, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); p.rotation.y = Math.PI; p.position.z = -0.0006; g.add(p);
      M.count = (n, of) => { const s = n + '/' + of; if (M.told === s) return; M.told = s; const col = n <= Math.max(1, of * 0.25) ? '#ff5a4a' : LIT_OF[kid]; x.clearRect(0, 0, W, Hh); x.textAlign = 'right'; x.textBaseline = 'middle'; x.font = '700 40px ' + UI_FONT; x.fillStyle = col; x.fillText(n, 62, 25); x.globalAlpha = 0.7; x.font = '600 17px ' + UI_FONT; x.textAlign = 'left'; x.fillText(of, 66, 31); for (let i = 0; i < of && i < 40; i++) { x.globalAlpha = i < n ? 0.95 : 0.16; const w = 88 / Math.min(of, 40); x.fillRect(4 + i * w, 46, Math.max(1, w - 1.2), 5); } x.globalAlpha = 1; t.needsUpdate = true; }; }
    return M;
  },
};

// ---- Gates: curves you fly, drive and sail through, each with its equation ---------------------------------------
const CURVES = {
  circle: { eq: 'r = a', f: t => [Math.cos(t), Math.sin(t)] },
  rose3: { eq: 'r = a cos 3θ', f: t => { const r = Math.cos(3 * t); return [r * Math.cos(t), r * Math.sin(t)]; }, turn: Math.PI },
  rose4: { eq: 'r = a cos 2θ', f: t => { const r = Math.cos(2 * t); return [r * Math.cos(t), r * Math.sin(t)]; } },
  heart: { eq: 'r = a(1 − sin θ)', f: t => { const r = 0.62 * (1 - Math.sin(t)); return [r * Math.cos(t), r * Math.sin(t) + 0.62]; } },
  infinity: { eq: 'r² = a² cos 2θ', f: t => { const d = 1 + Math.sin(t) ** 2; return [1.35 * Math.cos(t) / d, 1.7 * Math.sin(t) * Math.cos(t) / d]; } },
  star: { eq: 'x^⅔ + y^⅔ = a^⅔', f: t => [1.2 * Math.cos(t) ** 3, 1.2 * Math.sin(t) ** 3] },
  squircle: { eq: 'x⁴ + y⁴ = a⁴', f: t => { const c = Math.cos(t), s = Math.sin(t); return [Math.sign(c) * Math.sqrt(Math.abs(c)), Math.sign(s) * Math.sqrt(Math.abs(s))]; } },
  snail: { eq: 'r = b + a cos θ', f: t => { const r = 0.5 + 0.72 * Math.cos(t); return [r * Math.cos(t) - 0.3, r * Math.sin(t)]; } },
  spiro: { eq: 'r = a + b cos 8θ', f: t => { const r = 0.88 + 0.12 * Math.cos(8 * t); return [r * Math.cos(t), r * Math.sin(t)]; } },
};
class Curve3 extends THREE.Curve { constructor(f, R, turn) { super(); this.f = f; this.R = R; this.T = turn || TAU; } getPoint(t, out) { const p = this.f(t * this.T); return (out || new THREE.Vector3()).set(p[0] * this.R, p[1] * this.R, 0); } }
const _gateG = {};
/** A gate of light: curve kind, radius in metres, colour. Its equation floats above it. */
function gateModel(kind, R, color) {
  const C = CURVES[kind], key = kind + R; if (!_gateG[key]) { _gateG[key] = new THREE.TubeGeometry(new Curve3(C.f, R, C.turn), 128, R * 0.018 + 0.09, 6, true); _gateG[key].userData.shared = true; }
  const g = new THREE.Group(), m = glowMat(color, 1.5, { blending: THREE.NormalBlending, transparent: false, depthWrite: true }), o = new THREE.Mesh(_gateG[key], m), e = textPlate(C.eq, color); g.add(o); e.position.y = R * (kind === 'heart' ? 0.9 : 1.05) + 1.6 + R * 0.12; e.scale.setScalar(1 + R * 0.16); g.add(e);
  const fill = new THREE.Mesh(new THREE.CircleGeometry(R * 0.96, 40), glowMat(color, 0.05, { fog: false })); g.add(fill); return { g, m, e, fill, R, set(c, k) { m.color.set(c).multiplyScalar(k); fill.material.color.set(c).multiplyScalar(0.05 * k); } };
}
const _plates = {};
/** Writes maths with the part after each ^ (up to the next space) small and raised. */
function raised(g, s, x, y, size) {
  const big = 'italic 600 ' + size + 'px ' + MATH_FONT, small = 'italic 600 ' + Math.round(size * 0.62) + 'px ' + MATH_FONT, L = s.split(/(\^\S+)/).filter(Boolean).map(q => q[0] === '^' ? [q.slice(1), small, -size * 0.3] : [q, big, 0]); let w = 0; g.textAlign = 'left';
  for (const q of L) { g.font = q[1]; q[3] = g.measureText(q[0]).width; w += q[3]; } x -= w / 2; for (const q of L) { g.font = q[1]; g.fillText(q[0], x, y + q[2]); x += q[3]; }
}
/** Words in light, two sides, for the world. */
function textPlate(s, color, w = 7) { const key = s + color; if (!_plates[key]) { _plates[key] = canvasTex(512, 96, (g, a, b) => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'italic 600 58px ' + MATH_FONT; g.shadowColor = color; g.shadowBlur = 14; g.fillStyle = '#f2fbff'; raised(g, s, a / 2, b / 2 + 4, 58); }, { clamp: true }); } const o = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 96 / 512), new THREE.MeshBasicMaterial({ map: _plates[key], transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); o.renderOrder = 4; return o; }

// ---- On the second map: camouflage where no paint was bought, and hardly any light on the edges ----
const COATS = { tank: [0x94805a, 0x7a6644, 0x584b33, 0.3], boat: [0x68757e, 0x55626b, 0x7d8a92, 0.5], tower: [0x7a858b, 0x737e85, 0x818c92, 4], prop: [0x70744f, 0x595d3e, 0x8a7d59, 0.4], jet: [0x7a858d, 0x67727a, 0x8b959b, 0.55], gunship: [0x5e6243, 0x494d34, 0x72694a, 0.36], drone: [0x5f645a, 0x4b5046, 0x74786a, 0.09] }; // three colours, and the size of a block in metres
if (MAP.field) {
  for (const k in COATS) { const make = MODEL[k], c = COATS[k]; MODEL[k] = paint => { const M = make(paint), u = M.us[0]; u.uEdgeK.value = 0.3; if (paint === 0x2b6fd6) { u.uCamo.value = c.slice(0, 3).map(q => new THREE.Color(q)); u.uCamoS.value = c[3]; M.m.roughness = 0.74; M.m.metalness = 0.12; } return M; }; }
  const car = MODEL.car; MODEL.car = (id, paint, glow) => { const own = paint === 0x2b6fd6, M = car(id, own ? 0x6f6a49 : paint === 0x5a1424 ? 0x6b563e : paint, paint === 0x5a1424 ? glow : 0xffd9a0); if (M.pad) M.pad.visible = false; if (M.paintMat && (own || paint === 0x5a1424)) { M.paintMat.clearcoat = 0.12; M.paintMat.clearcoatRoughness = 0.5; M.paintMat.roughness = 0.8; M.paintMat.metalness = 0.05; } return M; };
}
