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
let _flameG = null, _discG = null, _padG = null;
const flameGeo = () => _flameG || (_flameG = (() => { const g = new THREE.ConeGeometry(1, 1, 12, 1, true); g.translate(0, 0.5, 0); g.rotateX(-Math.PI / 2); g.userData.shared = true; return g; })()); // its wide end at the origin, pointing back
const discGeo = () => _discG || (_discG = (() => { const g = new THREE.RingGeometry(0.12, 1, 28, 1); g.rotateX(-Math.PI / 2); g.userData.shared = true; return g; })());
const padGeo = () => _padG || (_padG = (() => { const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); g.userData.shared = true; return g; })());

/** What every figure has: its group, the numbers its materials read, and ways to flash, fade and recolour it. */
class Model {
  constructor(paint, edge, o = {}) { this.g = new THREE.Group(); this.m = hardMat(Object.assign({ paint, edge }, o)); this.us = [this.m.userData.u]; this.flames = []; this.rotors = []; this.t = 0; }
  hit(k) { if (MAP.field) k *= 0.32; /* by day a full flash would turn the whole machine white */ for (const u of this.us) u.uHit.value = k; if (this.paintMat) this.paintMat.emissive.setScalar(k * 0.8); }
  gone(k) { for (const u of this.us) if (u.uGone) u.uGone.value = k; }
  flame(parent, x, y, z, r, color) { const m = new THREE.Mesh(flameGeo(), glowMat(color, 1.6)), c = new THREE.Mesh(flameGeo(), glowMat(0xffffff, 1.2)); const g = grp(parent, x, y, z); g.add(m, c); c.scale.set(0.5, 0.5, 0.6); g.visible = false; this.flames.push({ g, r }); return g; }
  /** Length of the exhaust flames, metres. */
  burn(len) { for (const f of this.flames) { const k = len * (0.85 + 0.3 * vr()); f.g.visible = len > 0.05; f.g.scale.set(f.r, f.r, Math.max(0.01, k)); } }
  rotor(parent, x, y, z, r, blades, color, o = {}) { const g = grp(parent, x, y, z), b = grp(g); piece('rotor:' + r + ':' + blades, k => { for (let i = 0; i < blades; i++) k.box(r * 0.94, r * 0.03, r * 0.16, r * 0.5 * Math.cos(i * TAU / blades), 0, -r * 0.5 * Math.sin(i * TAU / blades), '#8fa6dc', { ry: i * TAU / blades, edge: 0.5, rx: 0 }); }, this.m, b).castShadow = false; const d = new THREE.Mesh(discGeo(), glowMat(color, 0.16, { fog: false })); d.scale.setScalar(r); g.add(d); if (o.rx) g.rotation.x = o.rx; this.rotors.push({ b, d, dir: o.dir || 1 }); return g; }
  spin(dt, rate) { for (const r of this.rotors) { r.b.rotation.y += r.dir * rate * dt; r.d.material.opacity = clamp(rate / 30, 0, 1); } }
  /** The dark under a machine that stands on the ground, w by l metres: it stays when the sun is behind a hill. */
  shadow(w, l) { const s = new THREE.Mesh(padGeo(), _shadeM || (_shadeM = Object.assign(new THREE.MeshBasicMaterial({ color: 0x000000, map: underTex(), transparent: true, opacity: 0.8, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { userData: { shared: true } }))); s.scale.set(w * 1.5, 1, l * 1.35); s.position.y = 0.045; s.renderOrder = -1; this.g.add(s); this.under = s; return s; }
  drop() { dropGroup(this.g); }
}
let _shadeM = null, _under = null;
const underTex = () => _under || (_under = canvasTex(64, 64, (g, w, h) => { const d = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = Math.abs(x / (w - 1) - 0.5) * 2, v = Math.abs(y / (h - 1) - 0.5) * 2, a = smooth(1, 0.42, u) * smooth(1, 0.5, v), o = (y * w + x) * 4; d.data[o] = d.data[o + 1] = d.data[o + 2] = 255; d.data[o + 3] = 255 * a; } g.putImageData(d, 0, 0); }, { clamp: true }));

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
    const M = new Model(paint, 0x19e3ff, { metal: 0.5, rough: 0.42 }), b = M.body = grp(M.g);
    piece('tank:hull', k => {
      k.loft([{ z: -3.3, p: oct(2.5, 0.8, 1.0, 0.3) }, { z: -2.5, p: oct(2.8, 1.05, 1.02, 0.3) }, { z: 2.3, p: oct(2.8, 0.95, 0.98, 0.3) }, { z: 3.6, p: oct(1.8, 0.3, 0.92, 0.3) }], 0, 0, 0, '#162036');
      k.slab([[-1.5, -3.2], [1.5, -3.2], [1.5, 1.7], [0.55, 3.75], [-0.55, 3.75], [-1.5, 1.7]], 0.24, 0, 1.52, 0, '#24365e', { paint: 1, edge: 1 });
      k.both(q => { q.side([[-3.35, 0.62], [-2.7, 0.04], [2.5, 0.04], [3.45, 0.8], [3.0, 1.3], [-3.0, 1.3]], 0.72, 1.88, 0, 0, '#0c1120', { edge: 0.35 }); q.slab([[1.45, -3.35], [2.42, -3.15], [2.42, 2.5], [1.95, 3.5], [1.45, 3.1]], 0.16, 0, 1.42, 0, '#2c4070', { paint: 1, edge: 1 }); for (let i = 0; i < 5; i++) q.cyl(0.4, 0.4, 0.2, 8, 2.22, 0.5, -2.1 + i * 1.05, '#33456f', { ax: 'x', edge: 0.6 }); q.box(0.1, 0.12, 4.2, 2.45, 1.18, -0.3, '#19e3ff', { glow: 0.9, edge: 0 }); q.box(0.5, 0.16, 0.1, 1.1, 1.2, 3.02, '#dff3ff', { glow: 1, edge: 0 }); q.cyl(0.24, 0.24, 0.5, 8, 0.75, 1.15, -3.4, '#0c1120', { ax: 'z', edge: 0.6 }); });
      k.box(1.5, 0.14, 0.08, 0, 1.15, -3.34, '#ff2440', { glow: 1, edge: 0 }); k.box(2, 0.1, 1.1, 0, 1.68, -2.55, '#0e1528', { edge: 0.6 });
    }, M.m, b);
    M.turret = grp(b, 0, 1.64, -0.45); piece('tank:turret', k => {
      k.cyl(1.05, 0.95, 0.2, 12, 0, 0.05, 0, '#0e1528', { edge: 0.4 }); k.loft([{ z: -2.0, p: oct(1.5, 0.5, 0.48) }, { z: -1.1, p: oct(2.4, 0.74, 0.5) }, { z: 0.5, p: oct(2.3, 0.72, 0.48) }, { z: 1.75, p: oct(0.8, 0.34, 0.42) }], 0, 0, 0, '#2a3d6c', { paint: 1, edge: 1 });
      k.both(q => { q.box(0.4, 0.42, 1.3, 1.32, 0.52, -0.5, '#16203a', { edge: 0.8 }); for (let i = 0; i < 3; i++) q.box(0.08, 0.24, 0.24, 1.55, 0.52, -0.92 + i * 0.42, '#ffb020', { glow: 0.8, edge: 0 }); });
      k.cyl(0.36, 0.32, 0.2, 8, 0.5, 0.95, -0.55, '#16203a', { edge: 0.8 }); k.box(0.34, 0.26, 0.4, -0.55, 0.98, 0.1, '#16203a', { edge: 0.8 }); k.box(0.24, 0.14, 0.04, -0.55, 0.99, 0.31, '#19e3ff', { glow: 1, edge: 0 }); k.cyl(0.018, 0.012, 1.9, 4, 0.9, 1.7, -1.4, '#8fa6dc', { edge: 0 });
    }, M.m, M.turret);
    M.gun = grp(M.turret, 0, 0.46, 1.45); piece('tank:gun', k => { k.box(0.72, 0.5, 0.7, 0, 0, 0.1, '#1b2747', { edge: 0.9 }); for (const s of [-1, 1]) k.box(0.13, 0.26, 4.3, s * 0.17, 0, 2.4, '#32477c', { edge: 0.9 }); k.box(0.12, 0.07, 4.1, 0, 0, 2.4, '#19e3ff', { glow: 1, edge: 0 }); for (const z of [1.3, 2.7, 4.35]) k.box(0.6, 0.42, 0.24, 0, 0, z, '#1b2747', { edge: 0.8 }); k.cyl(0.05, 0.05, 1.6, 6, 0.42, 0.06, 0.8, '#0c1120', { ax: 'z', edge: 0.4 }); }, M.m, M.gun);
    const path = [[-3.35, 0.62], [-2.7, 0.04], [2.5, 0.04], [3.45, 0.8], [3.0, 1.3], [-3.0, 1.3]], seg = []; let L = 0; path.forEach((p, i) => { const q = path[(i + 1) % path.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); seg.push({ p, q, l, s: L }); L += l; });
    const cl = M.cleats = new THREE.InstancedMesh(forge('tank:cleat', k => k.box(0.78, 0.07, 0.16, 0, 0, 0, '#3a4c7c', { edge: 0.5 })), M.m, 52); cl.frustumCulled = false; b.add(cl); M.run = [0, 0]; const mm = new THREE.Matrix4();
    M.tracks = (l, r) => { M.run[0] += l; M.run[1] += r; for (let s = 0; s < 2; s++) for (let i = 0; i < 26; i++) { const d = ((i / 26 * L - M.run[s]) % L + L) % L, e = seg.find(q => d >= q.s && d <= q.s + q.l) || seg[0], t = (d - e.s) / e.l; mm.makeRotationX(-Math.atan2(e.q[1] - e.p[1], e.q[0] - e.p[0])); mm.setPosition(s ? -1.88 : 1.88, lerp(e.p[1], e.q[1], t), lerp(e.p[0], e.q[0], t)); cl.setMatrixAt(s * 26 + i, mm); } cl.instanceMatrix.needsUpdate = true; }; M.tracks(0, 0); return M;
  },
  boat(paint) {
    const M = new Model(paint, 0x19e3ff, { metal: 0.4, rough: 0.36 }), b = M.body = grp(M.g);
    piece('boat:hull', k => {
      k.both(q => { q.loft([{ z: -4.3, p: oct(0.9, 1.0, 0.35) }, { z: -1, p: oct(1.02, 1.15, 0.38) }, { z: 2.6, p: oct(0.8, 1.0, 0.5) }, { z: 5.0, p: oct(0.1, 0.36, 0.95) }], 1.4, 0, 0, '#24365e', { paint: 1, edge: 1 }); q.box(0.06, 0.1, 7.2, 1.9, 0.42, -0.4, '#19e3ff', { glow: 1, edge: 0 }); q.cyl(0.44, 0.36, 1.7, 10, 0.72, 1.18, -3.95, '#162036', { ax: 'z', edge: 0.8 }); q.cyl(0.47, 0.47, 0.12, 10, 0.72, 1.18, -4.5, '#19e3ff', { ax: 'z', glow: 1, edge: 0 }); q.box(0.1, 1.15, 0.5, 1.3, 1.65, -3.2, '#16203a', { edge: 0.8, rx: -0.2 }); });
      k.slab([[-1.9, -3.9], [1.9, -3.9], [1.78, 1.6], [0.75, 3.5], [-0.75, 3.5], [-1.78, 1.6]], 0.26, 0, 0.96, 0, '#1b2747', { edge: 1 }); k.slab([[-1.55, -0.42], [1.55, -0.42], [1.3, 0.42], [-1.3, 0.42]], 0.1, 0, 2.24, -3.35, '#2c4070', { paint: 1, edge: 1, rx: 0.1 });
      k.loft([{ z: -2.2, p: oct(1.5, 0.7, 1.35) }, { z: -0.6, p: oct(1.7, 1.05, 1.5) }, { z: 0.6, p: oct(1.5, 0.8, 1.35) }, { z: 1.9, p: oct(0.8, 0.12, 1.12) }], 0, 0, 0, '#0a1a30', { edge: 0.9 }); k.box(1.4, 0.05, 0.05, 0, 1.76, 0.35, '#19e3ff', { glow: 1, edge: 0 }); k.box(0.9, 0.14, 0.06, 0, 0.94, 3.5, '#dff3ff', { glow: 1, edge: 0 });
    }, M.m, b);
    M.gun = grp(b, 0, 1.3, 2.35); piece('boat:gun', k => { k.cyl(0.42, 0.34, 0.3, 8, 0, 0, 0, '#16203a', { edge: 0.8 }); k.box(0.62, 0.3, 0.6, 0, 0.24, 0, '#2c4070', { paint: 1, edge: 0.9 }); for (const s of [-1, 1]) k.cyl(0.055, 0.055, 1.3, 6, s * 0.18, 0.26, 0.85, '#8fa6dc', { ax: 'z', edge: 0.3 }); }, M.m, M.gun);
    for (const s of [-1, 1]) M.flame(b, s * 0.72, 1.18, -4.8, 0.3, 0x19e3ff); return M;
  },
  prop(paint) {
    const M = new Model(paint, 0xffb020, { metal: 0.35, rough: 0.45 }), b = M.body = grp(M.g);
    piece('prop:body', k => {
      k.loft([{ z: -4.6, p: oct(0.22, 0.34, 0.5) }, { z: -2, p: oct(0.75, 0.95, 0.34) }, { z: 0.4, p: oct(1.1, 1.3, 0.2) }, { z: 2.5, p: oct(1.06, 1.12, 0.06) }, { z: 3.0, p: oct(0.96, 0.96, 0.02) }], 0, 0, 0, '#24365e', { paint: 1, edge: 0.9 });
      k.cyl(0.6, 0.52, 0.7, 12, 0, 0.02, 3.25, '#162036', { ax: 'z', edge: 0.7 }); k.cyl(0.61, 0.61, 0.09, 12, 0, 0.02, 3.0, '#ffb020', { ax: 'z', glow: 1, edge: 0 });
      k.loft([{ z: -1.3, p: oct(0.34, 0.16, 0.92) }, { z: -0.2, p: oct(0.7, 0.62, 0.98) }, { z: 0.7, p: oct(0.66, 0.5, 0.92) }, { z: 1.5, p: oct(0.4, 0.1, 0.72) }], 0, 0, 0, '#0a1a30', { edge: 0.8 });
      k.both(q => { q.slab([[0.3, -1.0], [2.05, -0.9], [2.05, 0.9], [0.3, 1.15]], 0.2, 0, 0.02, 0.35, '#2c4070', { paint: 1, edge: 1, rz: -0.2 }); q.at(2.0, -0.39, 0.35, w => { w.slab([[0, -0.9], [3.9, -0.5], [4.1, -0.1], [3.7, 0.28], [0, 0.9]], 0.14, 0, 0, 0, '#24365e', { paint: 1, edge: 1 }); w.box(0.5, 0.05, 0.7, 3.55, 0.09, -0.1, '#ffb020', { glow: 0.9, edge: 0 }); w.box(0.9, 0.05, 0.16, 2, 0.09, 0.5, '#0e1528', { edge: 0 }); }, { rz: 0.15 }); q.cyl(0.05, 0.05, 1.1, 6, 2.5, -0.28, 1.5, '#8fa6dc', { ax: 'z', edge: 0.3 }); q.slab([[0, -0.55], [1.7, -0.45], [1.6, 0.05], [0, 0.45]], 0.09, 0.08, 0.55, -4.1, '#2c4070', { paint: 1, edge: 1 }); });
      k.side([[-0.75, 0], [0.7, 0], [-0.25, 1.5], [-0.85, 1.5]], 0.1, 0, 0.62, -4.05, '#24365e', { paint: 1, edge: 1 }); k.box(0.14, 0.3, 0.5, 0, 1.95, -4.6, '#ffb020', { glow: 0.7, edge: 0 });
    }, M.m, b);
    M.gear = grp(b); piece('prop:gear', k => { k.both(q => { q.box(0.1, 1.1, 0.14, 1.55, -0.85, 0.4, '#33456f', { edge: 0.5, rz: 0.12 }); q.cyl(0.36, 0.36, 0.2, 10, 1.62, -1.42, 0.4, '#0c1120', { ax: 'x', edge: 0.5 }); }); k.box(0.1, 1.0, 0.12, 0, -0.9, 2.5, '#33456f', { edge: 0.5 }); k.cyl(0.3, 0.3, 0.16, 10, 0, -1.48, 2.5, '#0c1120', { ax: 'x', edge: 0.5 }); }, M.m, M.gear);
    const hub = grp(b, 0, 0.02, 3.72); hub.rotation.x = Math.PI / 2; M.rotor(hub, 0, 0, 0, 1.55, 3, 0xffd890); piece('prop:hub', k => k.cyl(0.24, 0.03, 0.5, 8, 0, 0.12, 0, '#ffb020', { glow: 0.3 }), M.m, hub); return M;
  },
  jet(paint) {
    const M = new Model(paint, 0x19e3ff, { metal: 0.6, rough: 0.35 }), b = M.body = grp(M.g);
    piece('jet:body', k => {
      k.loft([{ z: -6.6, p: oct(2.5, 0.8, 0.12) }, { z: -4, p: oct(2.8, 1.1, 0.12) }, { z: 0, p: oct(2.1, 1.25, 0.15) }, { z: 3, p: oct(1.25, 1.05, 0.12) }, { z: 5.8, p: oct(0.66, 0.6, 0.02) }, { z: 8.4, p: oct(0.06, 0.06, -0.1) }], 0, 0, 0, '#24365e', { paint: 1, edge: 0.9 });
      k.loft([{ z: 0.9, p: oct(0.5, 0.14, 0.8) }, { z: 2.4, p: oct(0.82, 0.62, 0.82) }, { z: 3.5, p: oct(0.68, 0.44, 0.7) }, { z: 4.8, p: oct(0.3, 0.08, 0.42) }], 0, 0, 0, '#0a1a30', { edge: 0.9 });
      k.both(q => {
        q.slab([[0.9, -5.6], [5.3, -5.3], [5.75, -4.1], [2.3, 1.2], [0.9, 3.1]], 0.17, 0, 0.02, 0, '#2c4070', { paint: 1, edge: 1 }); q.box(0.3, 0.05, 2.0, 5.2, 0.13, -4.5, '#19e3ff', { glow: 1, edge: 0, ry: 0.32 }); q.slab([[0.45, 3.1], [2.15, 2.5], [2.0, 3.15], [0.45, 4.5]], 0.1, 0, 0.18, 0, '#24365e', { paint: 1, edge: 1 });
        q.at(1.25, 0.5, -4.7, f => { f.side([[-1.6, 0], [1.5, 0], [-0.7, 2.4], [-1.8, 2.4]], 0.12, 0, 0, 0, '#24365e', { paint: 1, edge: 1 }); f.box(0.16, 0.24, 0.9, 0, 2.3, -1.2, '#ff2bd6', { glow: 0.9, edge: 0 }); }, { rz: -0.42 });
        q.frus(0.85, 1.0, 0.65, 0.9, 2.8, 1.3, -0.1, 1.6, '#162036', { rx: Math.PI / 2, edge: 0.8 }); q.cyl(0.6, 0.5, 0.9, 10, 0.64, 0.12, -6.85, '#162036', { ax: 'z', edge: 0.8 }); q.cyl(0.42, 0.42, 0.06, 10, 0.64, 0.12, -7.28, '#ffd2a0', { ax: 'z', glow: 0.9, edge: 0 }); for (const x of [2.5, 3.7]) { q.box(0.12, 0.26, 1.2, x, -0.2, -2.8, '#16203a', { edge: 0.5 }); }
      });
    }, M.m, b);
    M.darts = [-3.7, -2.5, 2.5, 3.7].map(x => { const o = piece('jet:dart', k => { k.cyl(0.13, 0.13, 2.1, 8, 0, 0, 0, '#dfe6f5', { ax: 'z', edge: 0.4 }); k.cyl(0.13, 0.01, 0.5, 8, 0, 0, 1.3, '#ff2bd6', { ax: 'z', glow: 0.8, edge: 0 }); for (const r of [0.785, 2.356]) k.box(0.62, 0.03, 0.4, 0, 0, -0.85, '#8fa6dc', { rz: r, edge: 0 }); }, M.m, b); o.position.set(x, -0.46, -2.7); return o; });
    M.gear = grp(b); piece('jet:gear', k => { k.both(q => { q.box(0.16, 1.2, 0.2, 1.7, -0.95, -2.2, '#33456f', { edge: 0.5 }); q.cyl(0.42, 0.42, 0.26, 10, 1.82, -1.48, -2.2, '#0c1120', { ax: 'x', edge: 0.5 }); }); k.box(0.14, 1.1, 0.16, 0, -0.95, 3.6, '#33456f', { edge: 0.5 }); k.cyl(0.34, 0.34, 0.2, 10, 0, -1.56, 3.6, '#0c1120', { ax: 'x', edge: 0.5 }); }, M.m, M.gear);
    for (const s of [-1, 1]) M.flame(b, s * 0.64, 0.12, -7.3, 0.42, 0x4aa8ff); return M;
  },
  gunship(paint) {
    const M = new Model(paint, 0x7dff5a, { metal: 0.5, rough: 0.42 }), b = M.body = grp(M.g);
    piece('gunship:body', k => {
      k.loft([{ z: -5.2, p: oct(0.3, 0.44, 0.8) }, { z: -2.4, p: oct(0.9, 0.85, 0.5) }, { z: 0, p: oct(1.55, 1.65, 0.1) }, { z: 1.9, p: oct(1.35, 1.35, 0) }, { z: 3.6, p: oct(0.5, 0.4, -0.22) }], 0, 0, 0, '#24365e', { paint: 1, edge: 0.9 }); k.loft([{ z: 0.5, p: oct(0.8, 0.2, 0.92) }, { z: 1.5, p: oct(1.14, 0.8, 0.55) }, { z: 2.7, p: oct(0.8, 0.4, 0.22) }, { z: 3.3, p: oct(0.4, 0.1, 0.05) }], 0, 0, 0, '#0a1a30', { edge: 0.9 });
      k.both(q => { q.slab([[0.6, -0.75], [1.6, -0.5], [1.6, 0.75], [0.6, 1.0]], 0.24, 0, 0.42, 0, '#2c4070', { paint: 1, edge: 1 }); q.ring(1.75, 0.2, 26, 8, 3.2, 0.46, 0.12, '#2c4070', { rx: Math.PI / 2, paint: 1 }); q.ring(1.78, 0.07, 30, 6, 3.2, 0.68, 0.12, '#7dff5a', { rx: Math.PI / 2, glow: 1 }); for (const r of [0, 1.05, 2.1]) q.box(3.3, 0.07, 0.12, 3.2, 0.3, 0.12, '#33456f', { ry: r, edge: 0 }); q.box(0.8, 0.62, 1.5, 1.25, -0.42, 0.3, '#16203a', { edge: 0.9 }); for (const u of [-0.18, 0.18]) for (const v of [-0.14, 0.14]) q.cyl(0.1, 0.1, 0.06, 6, 1.25 + u, -0.42 + v, 1.08, '#ff2bd6', { ax: 'z', glow: 0.9, edge: 0 }); q.box(0.09, 0.09, 3.2, 0.95, -1.42, 0.2, '#33456f', { edge: 0.5 }); for (const z of [-0.8, 1.1]) q.box(0.07, 0.7, 0.07, 0.86, -1.1, z, '#33456f', { edge: 0, rz: 0.2 }); q.slab([[0, -0.4], [1.3, -0.5], [1.2, 0], [0, 0.4]], 0.08, 0, 0.85, -4.9, '#2c4070', { paint: 1, edge: 1 }); });
      k.side([[-0.7, 0], [0.6, 0], [-0.6, 1.5], [-1.1, 1.5]], 0.1, 0, 0.9, -4.8, '#24365e', { paint: 1, edge: 1 }); k.box(0.12, 0.2, 0.5, 0, 2.3, -5.6, '#ff2440', { glow: 1, edge: 0 });
    }, M.m, b);
    M.rotor(b, 3.2, 0.46, 0.12, 1.55, 5, 0x9fffc0); M.rotor(b, -3.2, 0.46, 0.12, 1.55, 5, 0x9fffc0, { dir: -1 }); M.gun = grp(b, 0, -0.78, 2.5); piece('gunship:gun', k => { k.ball(0.26, 0, 0, 0, '#16203a', { edge: 0.6 }); for (let i = 0; i < 3; i++) k.cyl(0.045, 0.045, 1.2, 5, Math.cos(i * 2.094) * 0.08, Math.sin(i * 2.094) * 0.08, 0.7, '#8fa6dc', { ax: 'z', edge: 0 }); }, M.m, M.gun); return M;
  },
  drone(paint) {
    const M = new Model(paint, 0xffb020, { metal: 0.4, rough: 0.45 }), b = M.body = grp(M.g);
    piece('drone:body', k => { k.cyl(0.42, 0.3, 0.16, 3, 0, 0.02, -0.02, '#24365e', { paint: 1, edge: 1, turn: 0 }); k.cyl(0.24, 0.16, 0.12, 6, 0, 0.14, 0, '#16203a', { edge: 0.8 }); for (const r of [0.785, 2.356]) k.box(1.42, 0.07, 0.11, 0, 0, 0, '#33456f', { ry: r, edge: 0.6 }); for (const x of [-1, 1]) for (const z of [-1, 1]) { k.ring(0.33, 0.035, 20, 6, x * 0.52, 0.02, z * 0.52, '#2c4070', { rx: Math.PI / 2, paint: 1 }); k.ring(0.34, 0.014, 20, 5, x * 0.52, 0.065, z * 0.52, z > 0 ? '#ffb020' : '#ff2bd6', { rx: Math.PI / 2, glow: 1 }); k.cyl(0.05, 0.05, 0.14, 6, x * 0.52, 0.02, z * 0.52, '#16203a', { edge: 0 }); } k.ball(0.13, 0, -0.04, 0.4, '#0a1a30', { edge: 0.6 }); k.ball(0.07, 0, -0.04, 0.49, '#19e3ff', { glow: 1, edge: 0 }); }, M.m, b);
    for (const x of [-1, 1]) for (const z of [-1, 1]) M.rotor(b, x * 0.52, 0.05, z * 0.52, 0.3, 2, 0xffe0a0, { dir: x * z }); M.cube = piece('drone:cube', k => k.box(0.24, 0.24, 0.24, 0, 0, 0, '#ff2bd6', { glow: 0.6, edge: 1 }), M.m, b); M.cube.position.set(0, -0.22, 0); return M;
  },

  // ---- The rogue AI's machines, all dark red and sharp ----
  trooper(C = FOE, tag = 'trooper') {
    const M = new Model(C.hull, C.edge, { metal: 0.35, rough: 0.5 }), h = M.hips = grp(M.g, 0, 0.96, 0);
    piece(tag + ':body', k => { k.frus(0.22, 0.2, 0.34, 0.24, 0.2, 0, -0.06, 0, C.dark, { edge: 0.7 }); k.frus(0.26, 0.2, 0.56, 0.32, 0.44, 0, 0.14, 0, C.panel, { edge: 1 }); k.frus(0.2, 0.05, 0.04, 0.03, 0.2, 0, 0.26, 0.15, C.glow, { glow: 1, edge: 0 }); k.frus(0.2, 0.22, 0.12, 0.16, 0.32, 0, 0.62, 0.0, C.hull, { edge: 1, sz: -0.05 }); k.box(0.2, 0.045, 0.05, 0, 0.75, 0.1, C.glow, { glow: 1, edge: 0 }); k.box(0.3, 0.3, 0.14, 0, 0.36, -0.2, C.dark, { edge: 0.7 }); k.both(q => { q.frus(0.26, 0.28, 0.08, 0.14, 0.2, 0.36, 0.44, 0, C.hull, { edge: 1, sx: -0.05 }); q.box(0.035, 0.24, 0.05, 0.07, 0.92, -0.08, C.pale, { rz: -0.3, edge: 0 }); }); }, M.m, h);
    M.arms = grp(h, 0, 0.46, 0); piece(tag + ':arms', k => { k.box(0.11, 0.3, 0.12, -0.33, -0.12, 0.05, C.panel, { rx: -0.5, edge: 0.7 }); k.box(0.1, 0.1, 0.34, -0.25, -0.2, 0.28, C.hull, { ry: 0.35, edge: 0.7 }); k.box(0.11, 0.28, 0.12, 0.33, -0.1, 0.08, C.panel, { rx: -0.8, edge: 0.7 }); k.box(0.1, 0.1, 0.42, 0.2, -0.16, 0.38, C.hull, { ry: -0.55, edge: 0.7 }); k.box(0.08, 0.15, 0.72, -0.1, -0.1, 0.48, C.dark, { edge: 0.8 }); k.box(0.05, 0.05, 0.4, -0.1, -0.06, 0.98, C.pale, { edge: 0.3 }); k.box(0.06, 0.03, 0.34, -0.1, 0.0, 0.42, C.glow, { glow: 1, edge: 0 }); }, M.m, M.arms);
    M.legs = [-1, 1].map(s => { const t = grp(h, s * 0.13, -0.04, 0), n = grp(t, 0, -0.44, 0); piece(tag + ':thigh', k => k.frus(0.12, 0.14, 0.17, 0.19, 0.44, 0, -0.44, 0, C.panel, { edge: 0.8 }), M.m, t); piece(tag + ':shin', k => { k.frus(0.09, 0.1, 0.13, 0.15, 0.4, 0, -0.42, 0, C.hull, { edge: 0.8 }); k.box(0.12, 0.08, 0.28, 0, -0.44, 0.05, C.dark, { edge: 0.7 }); k.box(0.05, 0.2, 0.03, 0, -0.18, 0.08, C.glow, { glow: 0.8, edge: 0 }); }, M.m, n); return { t, n }; });
    /** Legs and lean from how far it has walked, how fast, and how low it crouches. */
    M.walk = (d, k, low) => { const s = Math.sin(d * 2.6), A = 0.72 * k; M.legs.forEach((l, i) => { const p = i ? s : -s, c = i ? Math.cos(d * 2.6) : -Math.cos(d * 2.6); l.t.rotation.x = -p * A - low * 1.05; l.n.rotation.x = Math.max(0, c) * A * 1.5 + low * 1.9 + 0.06; }); h.position.y = 0.96 - low * 0.36 + Math.abs(Math.cos(d * 2.6)) * 0.05 * k; h.rotation.x = 0.1 * k + low * 0.12; }; return M;
  },
  skitter() {
    const M = new Model(FOE.hull, 0xff8a30, { metal: 0.4, rough: 0.4 }), b = M.body = grp(M.g, 0, 0.46, 0); piece('skitter:body', k => { k.add(new THREE.OctahedronGeometry(0.36), 0, 0, 0, FOE.panel, { s: [1.1, 0.72, 1.3], edge: 1 }); k.ball(0.16, 0, 0.12, 0, '#ff8a30', { glow: 1, edge: 0 }); k.both(q => q.box(0.05, 0.05, 0.2, 0.1, 0.06, 0.4, FOE.glow, { glow: 1, edge: 0, rx: 0.3 })); }, M.m, b);
    M.legs = []; for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2, l = grp(b, Math.cos(a) * 0.22, 0.02, Math.sin(a) * 0.3); l.rotation.y = -a; const j = grp(l); piece('skitter:leg', k => { k.box(0.46, 0.055, 0.07, 0.2, 0.09, 0, FOE.pale, { rz: 0.5, edge: 0.5 }); k.frus(0.03, 0.03, 0.07, 0.07, 0.62, 0.44, -0.46, 0, FOE.hull, { sx: -0.06, edge: 0.7 }); }, M.m, j); M.legs.push(j); } M.walk = d => M.legs.forEach((j, i) => { const p = d * 4 + (i % 2 ? Math.PI : 0); j.rotation.z = Math.max(0, Math.sin(p)) * 0.4; j.rotation.y = Math.cos(p) * 0.45; }); return M;
  },
  sentry() {
    const M = new Model(FOE.hull, FOE.edge, { metal: 0.4, rough: 0.5 }); piece('sentry:base', k => { k.cyl(1.0, 0.6, 0.5, 6, 0, 0.25, 0, FOE.dark, { edge: 1 }); k.cyl(0.34, 0.26, 1.2, 6, 0, 1.0, 0, FOE.panel, { edge: 0.8 }); k.cyl(0.4, 0.4, 0.1, 6, 0, 0.62, 0, FOE.glow, { glow: 1, edge: 0 }); }, M.m, M.g);
    M.turret = grp(M.g, 0, 1.75, 0); M.gun = grp(M.turret); piece('sentry:head', k => { k.add(new THREE.OctahedronGeometry(0.6), 0, 0, 0, FOE.hull, { s: [1.1, 0.78, 1.05], edge: 1 }); k.ball(0.2, 0, 0, 0.5, FOE.glow, { glow: 1, edge: 0 }); k.both(q => { q.box(0.2, 0.3, 0.8, 0.62, 0, 0.15, FOE.dark, { edge: 0.8 }); q.cyl(0.06, 0.06, 0.9, 6, 0.62, 0, 0.95, FOE.pale, { ax: 'z', edge: 0.3 }); }); }, M.m, M.gun); return M;
  },
  moth() {
    const M = new Model(FOE.hull, FOE.edge, { metal: 0.4, rough: 0.4 }), b = M.body = grp(M.g); piece('moth:body', k => { k.loft([{ z: -0.9, p: oct(0.08, 0.1, 0.02) }, { z: -0.1, p: oct(0.36, 0.34, 0) }, { z: 0.5, p: oct(0.26, 0.26, 0) }, { z: 0.72, p: oct(0.08, 0.1, 0) }], 0, 0, 0, FOE.panel, { edge: 1 }); k.ball(0.13, 0, 0.02, 0.56, FOE.glow, { glow: 1, edge: 0 }); k.both(q => q.box(0.025, 0.025, 0.55, 0.1, 0.16, 0.85, FOE.pale, { ry: 0.35, rx: -0.4, edge: 0 })); }, M.m, b);
    M.wings = [1, -1].map(s => { const w = grp(b, s * 0.12, 0.08, 0.05), f = grp(w); if (s < 0) f.scale.x = -1; piece(s < 0 ? 'moth:wingR' : 'moth:wing', k => { const F = q => { q.slab([[0, -0.2], [0.5, -0.95], [1.5, -0.7], [1.25, 0.1], [0.2, 0.36]], 0.045, 0, 0, 0, FOE.hull, { edge: 1 }); q.slab([[0.5, -0.65], [1.15, -0.55], [0.95, -0.12], [0.45, -0.1]], 0.06, 0, 0, 0, FOE.glow, { glow: 0.55, edge: 0 }); }; F(k); }, M.m, f); return w; }); M.flap = p => { const a = Math.sin(p) * 0.55 + 0.15; M.wings[0].rotation.z = a; M.wings[1].rotation.z = -a; }; return M;
  },
  raider(kind) { // the scrap-built buggy, or the six-wheeled hauler
    const M = MODEL.car(kind === 'hauler' ? 'brick' : 'scrap', 0x5a1424, 0xff3b30); M.turret = grp(M.body, 0, (M.deckY || 1.5) + 0.05, (M.topZ || -0.3)); M.gun = grp(M.turret, 0, 0.35, 0); piece('raider:post', k => { k.cyl(0.3, 0.2, 0.3, 6, 0, 0.12, 0, FOE.dark, { edge: 0.8 }); }, M.m, M.turret); M.m.userData.u.uEdgeC.value.set(FOE.edge); piece('raider:gun', k => { k.box(0.34, 0.3, 0.7, 0, 0, 0, FOE.panel, { edge: 1 }); for (const s of [-1, 1]) k.cyl(0.05, 0.05, 1.1, 6, s * 0.1, 0.02, 0.8, FOE.pale, { ax: 'z', edge: 0.2 }); k.box(0.7, 0.5, 0.06, 0, 0.12, 0.34, FOE.hull, { edge: 1 }); }, M.m, M.gun); return M;
  },
  ntank() {
    const M = new Model(FOE.hull, FOE.edge, { metal: 0.45, rough: 0.5 }), b = M.body = grp(M.g); piece('ntank:hull', k => { k.frus(2.6, 5.6, 1.7, 3.6, 1.15, 0, 0.75, 0, FOE.panel, { edge: 1 }); k.both(q => { for (const z of [-1.95, 1.95]) { q.side([[-1.35, 0], [1.35, 0], [0.4, 1.35], [-0.4, 1.35]], 0.85, 1.75, 0.02, z, FOE.dark, { edge: 1 }); q.cyl(0.3, 0.3, 0.9, 6, 1.75, 0.42, z, FOE.glow, { ax: 'x', glow: 0.6, edge: 0 }); } q.box(0.8, 0.3, 0.8, 1.2, 1.0, 0, FOE.hull, { edge: 0.6 }); }); k.box(1.2, 0.14, 0.1, 0, 1.12, 2.6, FOE.glow, { glow: 1, edge: 0, rx: -0.6 }); }, M.m, b);
    M.turret = grp(b, 0, 1.9, -0.1); piece('ntank:turret', k => { k.cyl(1.35, 1.0, 0.95, 8, 0, 0.45, 0, FOE.hull, { edge: 1 }); k.cyl(1.0, 0.3, 0.6, 8, 0, 1.2, 0, FOE.panel, { edge: 1 }); k.box(0.7, 0.16, 0.1, 0, 0.98, 1.0, FOE.glow, { glow: 1, edge: 0 }); }, M.m, M.turret); M.gun = grp(M.turret, 0, 0.5, 0.9); piece('ntank:gun', k => { k.cyl(0.36, 0.26, 2.9, 8, 0, 0, 1.4, FOE.dark, { ax: 'z', edge: 0.9 }); k.cyl(0.42, 0.42, 0.5, 8, 0, 0, 2.8, FOE.panel, { ax: 'z', edge: 1 }); k.cyl(0.2, 0.2, 0.06, 8, 0, 0, 3.07, FOE.glow, { ax: 'z', glow: 1, edge: 0 }); }, M.m, M.gun); return M;
  },
  njet() {
    const M = new Model(FOE.hull, FOE.edge, { metal: 0.5, rough: 0.4 }), b = M.body = grp(M.g); piece('njet:body', k => { k.loft([{ z: -3.0, p: oct(1.3, 0.5, 0) }, { z: 0, p: oct(1.5, 0.95, 0) }, { z: 3.4, p: oct(0.2, 0.2, -0.1) }], 0, 0, 0, FOE.panel, { edge: 1 }); k.both(q => { q.slab([[0.5, -2.9], [2.4, -1.0], [5.2, 2.9], [5.6, 2.7], [4.4, -1.5], [2.9, -4.6], [2.2, -3.0], [0.5, -4.2]], 0.16, 0, 0, 0, FOE.hull, { edge: 1 }); q.box(0.14, 0.08, 1.4, 4.9, 0.05, 1.6, FOE.glow, { glow: 1, edge: 0, ry: -0.6 }); q.cyl(0.34, 0.34, 0.5, 8, 0.42, 0, -3.2, FOE.dark, { ax: 'z', edge: 0.7 }); }); k.box(0.5, 0.1, 0.5, 0, 0.48, 1.1, FOE.glow, { glow: 1, edge: 0, rx: 0.24 }); }, M.m, b); for (const s of [-1, 1]) M.flame(b, s * 0.42, 0, -3.4, 0.3, 0xff5a30); return M;
  },
  nboat() {
    const M = new Model(FOE.hull, FOE.edge, { metal: 0.4, rough: 0.45 }), b = M.body = grp(M.g); piece('nboat:hull', k => { k.loft([{ z: -6, p: oct(3.0, 1.6, 0.5, 0.25) }, { z: 1.5, p: oct(3.2, 1.8, 0.55, 0.25) }, { z: 5, p: oct(1.8, 1.6, 0.8, 0.25) }, { z: 7.4, p: oct(0.1, 0.8, 1.35, 0.25) }], 0, 0, 0, FOE.hull, { edge: 1 }); k.frus(2.2, 3.4, 1.0, 1.5, 2.8, 0, 1.4, -1.8, FOE.panel, { edge: 1, sz: -0.5 }); k.box(1.5, 0.24, 0.1, 0, 3.1, -0.35, FOE.glow, { glow: 1, edge: 0, rx: -0.4 }); k.cyl(0.05, 0.03, 2.6, 5, 0, 5.4, -2.4, FOE.pale, { edge: 0 }); k.both(q => q.box(0.08, 0.12, 8.6, 1.62, 0.9, -1.4, FOE.glow, { glow: 0.9, edge: 0 })); }, M.m, b);
    M.turret = grp(b, 0, 1.55, 2.4); M.gun = grp(M.turret, 0, 0.5, 0.2); piece('nboat:turret', k => k.cyl(0.8, 0.55, 0.8, 6, 0, 0.35, 0, FOE.panel, { edge: 1 }), M.m, M.turret); piece('nboat:gun', k => { for (const s of [-1, 1]) k.cyl(0.09, 0.08, 1.9, 6, s * 0.22, 0, 1.1, FOE.pale, { ax: 'z', edge: 0.4 }); }, M.m, M.gun); return M;
  },
  spire() { // anti-air: it stares, then lets seekers go
    const M = new Model(FOE.hull, FOE.edge, { metal: 0.4, rough: 0.5 }); piece('spire:base', k => { k.cyl(3.0, 2.2, 1.2, 3, 0, 0.6, 0, FOE.dark, { edge: 1 }); k.cyl(1.3, 0.55, 9, 3, 0, 5.7, 0, FOE.panel, { edge: 1 }); for (let i = 0; i < 3; i++) k.cyl(1.2 - i * 0.2, 1.1 - i * 0.2, 0.2, 3, 0, 3 + i * 2.4, 0, FOE.glow, { glow: 1, edge: 0 }); }, M.m, M.g);
    M.turret = grp(M.g, 0, 11.4, 0); M.gun = grp(M.turret); piece('spire:head', k => { k.ball(0.95, 0, 0, 0, FOE.glow, { glow: 0.7, detail: 1, edge: 0.6 }); k.both(q => { q.box(0.9, 1.5, 2.2, 1.7, 0, 0.1, FOE.hull, { edge: 1 }); for (const u of [-0.22, 0.22]) for (const v of [-0.4, 0, 0.4]) q.cyl(0.14, 0.14, 0.08, 6, 1.7 + u, v, 1.24, '#ff8a30', { ax: 'z', glow: 0.9, edge: 0 }); }); k.box(2.6, 0.3, 0.3, 0, 0, -0.2, FOE.pale, { edge: 0.5 }); }, M.m, M.gun); M.halo = grp(M.g, 0, 13.4, 0); piece('spire:halo', k => k.ring(1.9, 0.12, 30, 6, 0, 0, 0, FOE.glow, { rx: Math.PI / 2, glow: 1 }), M.m, M.halo); return M;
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
    const M = new Model(FOE.hull, FOE.edge, { metal: 0.45, rough: 0.5 }), b = M.body = grp(M.g, 0, 4.4, 0);
    piece('golem:body', k => { k.frus(1.2, 1.2, 2.4, 1.8, 0.8, 0, -0.6, 0, FOE.dark, { edge: 1 }); k.frus(2.6, 1.9, 3.2, 2.3, 1.3, 0, 0.2, 0, FOE.panel, { edge: 1 }); k.frus(3.0, 2.2, 1.2, 1.2, 0.9, 0, 1.5, 0, FOE.hull, { edge: 1 }); k.frus(1.0, 0.9, 0.7, 0.6, 0.6, 0, 1.3, 1.1, FOE.dark, { edge: 1 }); k.box(0.8, 0.14, 0.1, 0, 1.62, 1.52, FOE.glow, { glow: 1, edge: 0 }); k.frus(0.8, 0.1, 0.1, 0.05, 0.7, 0, 0.5, 1.12, FOE.glow, { glow: 0.9, edge: 0 }); k.box(1.6, 1.1, 0.6, 0, 0.9, -1.2, FOE.dark, { edge: 0.8 }); for (const s of [-1, 1]) k.cyl(0.16, 0.1, 0.9, 6, s * 0.5, 1.9, -1.2, FOE.pale, { edge: 0.4 }); }, M.m, b);
    M.arms = [-1, 1].map(s => { const a = grp(b, s * 2.0, 0.9, 0.1); piece('golem:arm', k => { k.box(0.9, 1.0, 1.1, 0, 0, 0, FOE.hull, { edge: 1 }); k.cyl(0.34, 0.26, 2.2, 8, 0, -0.35, 1.2, FOE.dark, { ax: 'z', edge: 0.9 }); k.cyl(0.2, 0.2, 0.06, 8, 0, -0.35, 2.33, FOE.glow, { ax: 'z', glow: 1, edge: 0 }); }, M.m, a); return a; });
    M.legs = [-1, 1].map(s => ({ hip: [s * 0.95, -0.5, 0], home: [s * 1.25, 0, 0.1], a: 2.5, b: 2.6, up: piece('golem:thigh', k => { k.frus(0.5, 0.6, 0.8, 0.95, 2.5, 0, -2.5, 0, FOE.panel, { edge: 1 }); }, M.m, M.g), lo: piece('golem:shin', k => { k.frus(0.34, 0.4, 0.6, 0.7, 2.4, 0, -2.4, 0, FOE.hull, { edge: 1 }); k.frus(1.0, 1.5, 0.5, 0.6, 0.45, 0, -2.6, 0.2, FOE.dark, { edge: 1 }); }, M.m, M.g), bend: 1 })); return M;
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
    const M = new Model(0x24365e, 0x19e3ff, { metal: 0.45, rough: 0.42, edgeK: 0.8, edgeW: 0.12 }), b = M.body = grp(M.g), P = '#24365e', D = '#121829', A = '#3a4f86', V = '#3a1c4c', N = '#1d4a34', O = '#5a3a14', X = '#141a2c', F = '#1c2440', Y = '#22315a', Z = '#050609', BRASS = '#c8a250', none = { edge: 0 }, soft = { edge: 0, soft: true };
    // What every weapon is made of. z runs forward, y up, x to your left; metres. body: chamfered blocks [z, width, height, middle]; bar: round, along z; hoop: a frame you look through.
    const rowsOf = (L, c) => L.map(r => ({ z: r[0], p: oct(r[1], r[2], r[3] || 0, c) })), body = (k, L, col, edge = 0.35) => k.loft(rowsOf(L, 0.36), 0, 0, 0, col, { edge }), lump = (k, L, col) => k.loft(rowsOf(L, 0.5), 0, 0, 0, col, soft);
    const bar = (k, r, z0, z1, y, col, x = 0, r2 = r) => k.cyl(r, r2, z1 - z0, 14, x, y, (z0 + z1) / 2, col, { ax: 'z', edge: 0, soft: true }), glow = (k, w, h, l, x, y, z, col) => k.box(w, h, l, x, y, z, col, { glow: 1, edge: 0 });
    const rail = (k, y, z0, z1) => { k.box(0.015, 0.008, z1 - z0, 0, y, (z0 + z1) / 2, D, none); for (let z = z0 + 0.008; z < z1 - 0.004; z += 0.018) k.frus(0.021, 0.0095, 0.016, 0.0085, 0.006, 0, y + 0.003, z, D, none); };
    const grip = (k, y, z, col) => k.side([[0.022, 0.01], [-0.032, 0.01], [-0.07, -0.098], [-0.024, -0.11], [0.008, -0.03]], 0.031, 0, y, z, col, { edge: 0.35 }), guard = (k, y, z) => { k.box(0.008, 0.004, 0.075, 0, y - 0.047, z + 0.05, D, none); k.box(0.008, 0.038, 0.004, 0, y - 0.029, z + 0.087, D, none); k.box(0.005, 0.024, 0.005, 0, y - 0.023, z + 0.043, A, { edge: 0, rx: 0.3 }); };
    const hoop = (k, z0, z1, W0, H0, w, h, y, col) => { const a = oct(W0, H0, y, 0.3), c = oct(w, h, y, 0.3), q = []; for (let i = 0; i < 8; i++) { const j = (i + 1) % 8, a0 = [...a[i], z0], a1 = [...a[i], z1], b0 = [...a[j], z0], b1 = [...a[j], z1], c0 = [...c[i], z0], c1 = [...c[i], z1], d0 = [...c[j], z0], d1 = [...c[j], z1]; q.push([a1, a0, b0, b1], [c1, d1, d0, c0], [a1, b1, d1, c1], [a0, c0, d0, b0]); } return k.quads(q, 0, 0, 0, col, { edge: 0.35 }); };
    const sleeve = (k, x, y, z, ry, rx) => k.at(x, y, z, q => { lump(q, [[-0.62, 0.132, 0.126], [-0.3, 0.112, 0.108], [-0.1, 0.09, 0.086], [-0.08, 0.084, 0.08]], Y); lump(q, [[-0.098, 0.094, 0.09], [-0.084, 0.094, 0.09]], F); lump(q, [[-0.09, 0.068, 0.064], [-0.045, 0.07, 0.068], [-0.01, 0.056, 0.058]], X); }, { ry, rx });
    // A fist round an upright grip (s: 1 your left hand, -1 your right), and a hand laid under a fore-end.
    const fist = (k, y, z, s, ry) => { lump(k, [[z - 0.068, 0.046, 0.06, y - 0.046], [z - 0.045, 0.062, 0.084, y - 0.05], [z - 0.004, 0.058, 0.082, y - 0.056], [z + 0.014, 0.046, 0.07, y - 0.058]], X); for (let i = 0; i < 3; i++) k.cyl(0.0115, 0.0115, 0.056, 8, 0, y - 0.036 - i * 0.0225, z + 0.017 - i * 0.006, F, { ax: 'x', edge: 0, soft: true }); k.cyl(0.0095, 0.008, 0.062, 8, s * 0.025, y - 0.01, z + 0.03, F, { ax: 'z', edge: 0, soft: true }); k.cyl(0.0115, 0.01, 0.055, 8, -s * 0.028, y - 0.012, z - 0.014, X, { ax: 'z', edge: 0, soft: true, rx: 0.2 }); sleeve(k, s * 0.004, y - 0.052, z - 0.05, ry, -0.42); };
    const palm = (k, y, z) => { lump(k, [[z - 0.058, 0.054, 0.038, y - 0.022], [z - 0.03, 0.078, 0.05, y - 0.022], [z + 0.03, 0.08, 0.048, y - 0.02], [z + 0.054, 0.06, 0.034, y - 0.016]], X); for (let i = 0; i < 4; i++) k.at(-0.036, y + 0.007, z - 0.031 + i * 0.022, q => lump(q, [[-0.0098, 0.015, 0.046], [0.0098, 0.015, 0.046]], F), { rz: 0.16 }); k.cyl(0.0115, 0.0095, 0.07, 8, 0.037, y + 0.012, z + 0.018, X, { ax: 'z', edge: 0, soft: true }); sleeve(k, 0.012, y - 0.03, z - 0.035, -0.5, -0.5); };
    if (id === 'iterator') {
      piece('arm:iterator', k => {
        body(k, [[-0.1, 0.036, 0.046, 0.02], [-0.086, 0.046, 0.058, 0.02], [0.3, 0.046, 0.058, 0.02], [0.312, 0.04, 0.05, 0.02]], P); k.side([[-0.075, -0.004], [0.27, -0.004], [0.27, -0.044], [0.215, -0.056], [0.02, -0.056], [-0.06, -0.036]], 0.037, 0, 0, 0, D, { edge: 0.35 }); body(k, [[0.312, 0.046, 0.056, 0.016], [0.325, 0.053, 0.063, 0.016], [0.655, 0.05, 0.058, 0.016], [0.67, 0.042, 0.048, 0.016]], A);
        for (let i = 0; i < 5; i++) { const z = 0.362 + i * 0.061; for (const s of [-1, 1]) k.box(0.003, 0.013, 0.042, s * 0.0258, 0.017, z, Z, none); k.box(0.013, 0.003, 0.042, 0, -0.0148, z, Z, none); } rail(k, 0.052, -0.07, 0.655);
        bar(k, 0.0095, 0.66, 0.84, 0.016, D); body(k, [[0.685, 0.022, 0.034, 0.02], [0.712, 0.022, 0.034, 0.02]], D); bar(k, 0.0145, 0.83, 0.895, 0.016, D); for (let i = 0; i < 3; i++) k.box(0.0305, 0.006, 0.008, 0, 0.016, 0.848 + i * 0.016, Z, none);
        k.box(0.003, 0.02, 0.066, -0.0233, 0.022, 0.15, Z, none); k.box(0.006, 0.014, 0.014, -0.0245, 0.026, 0.1, D, none); k.box(0.044, 0.007, 0.014, 0, 0.044, -0.104, D, { edge: 0.3 }); k.cyl(0.007, 0.007, 0.01, 8, 0.02, -0.03, 0.005, A, { ax: 'x', edge: 0 });
        bar(k, 0.0135, -0.2, -0.095, 0.012, D); k.side([[-0.125, 0.034], [-0.29, 0.034], [-0.304, 0.024], [-0.304, -0.092], [-0.288, -0.098], [-0.205, -0.034], [-0.125, -0.014]], 0.031, 0, 0, 0, P, { edge: 0.35 }); k.box(0.036, 0.13, 0.013, 0, -0.033, -0.31, D, none);
        grip(k, -0.045, 0.012, D); guard(k, -0.045, 0.012); for (let i = 0; i < 4; i++) k.box(0.024, 0.046, 0.06, 0, -0.07 - i * 0.038, 0.168 + i * i * 0.0048, D, { rx: -0.05 - i * 0.08, edge: 0.3 });
        k.box(0.03, 0.018, 0.075, 0, 0.065, 0.2, D, { edge: 0.3 }); hoop(k, 0.168, 0.236, 0.066, 0.057, 0.055, 0.046, 0.1, D); k.cyl(0.009, 0.009, 0.012, 10, -0.038, 0.092, 0.2, D, { ax: 'x', edge: 0 }); k.ring(0.0115, 0.0008, 28, 4, 0, 0.1, 0.21, '#1ae4ff', { glow: 1 }); glow(k, 0.0018, 0.0018, 0.0018, 0, 0.1, 0.21, '#1ae4ff');
        if (!MAP.field) for (const s of [-1, 1]) glow(k, 0.002, 0.006, 0.3, s * 0.0264, 0.034, 0.49, '#19e3ff'); fist(k, -0.045, 0.012, -1, 0.22); palm(k, -0.014, 0.47);
      }, M.m, b); M.muzzle = [0, 0.016, 0.9]; M.sight = [0, 0.1];
    } else if (id === 'divider') {
      piece('arm:divider', k => {
        body(k, [[-0.085, 0.038, 0.056, 0.002], [-0.07, 0.048, 0.07, 0.004], [0.2, 0.048, 0.072, 0.004], [0.214, 0.042, 0.064, 0.006]], A); k.side([[-0.07, -0.028], [0.2, -0.028], [0.17, -0.046], [-0.04, -0.046]], 0.03, 0, 0, 0, D, { edge: 0.3 });
        for (const s of [-1, 1]) { bar(k, 0.0145, 0.21, 0.83, 0.022, D, s * 0.0152); bar(k, 0.0105, 0.829, 0.8313, 0.022, Z, s * 0.0152); } bar(k, 0.013, 0.21, 0.66, -0.012, D); k.box(0.011, 0.005, 0.61, 0, 0.039, 0.52, D, none); body(k, [[0.79, 0.064, 0.036, 0.022], [0.81, 0.064, 0.036, 0.022]], A);
        body(k, [[0.36, 0.05, 0.042, -0.01], [0.372, 0.06, 0.05, -0.01], [0.55, 0.06, 0.05, -0.01], [0.562, 0.05, 0.04, -0.01]], O); for (let i = 0; i < 7; i++) body(k, [[0.386 + i * 0.024, 0.0608, 0.0508, -0.01], [0.392 + i * 0.024, 0.0608, 0.0508, -0.01]], Z, 0);
        k.side([[-0.08, 0.026], [-0.16, 0.014], [-0.33, 0.004], [-0.345, -0.006], [-0.345, -0.128], [-0.328, -0.134], [-0.17, -0.056], [-0.08, -0.03]], 0.036, 0, 0, 0, O, { edge: 0.35 }); k.box(0.038, 0.13, 0.012, 0, -0.066, -0.351, D, none); grip(k, -0.035, -0.01, O); guard(k, -0.035, -0.01); k.box(0.003, 0.024, 0.075, -0.0245, 0.012, 0.09, Z, none);
        k.box(0.006, 0.05, 0.14, 0.027, 0.004, 0.07, D, none); for (let i = 0; i < 5; i++) { k.cyl(0.0095, 0.0095, 0.046, 10, 0.037, 0.008, 0.018 + i * 0.026, '#a83a24', soft); k.cyl(0.0102, 0.0102, 0.013, 10, 0.037, -0.02, 0.018 + i * 0.026, BRASS, soft); }
        k.box(0.01, 0.03, 0.01, 0, 0.055, 0.024, D, none); hoop(k, 0.02, 0.028, 0.036, 0.036, 0.026, 0.026, 0.085, D); k.box(0.004, 0.036, 0.006, 0, 0.062, 0.8, D, none); k.ball(0.0042, 0, 0.0835, 0.8, '#ffb020', { glow: 1, edge: 0 });
        if (!MAP.field) { glow(k, 0.066, 0.008, 0.02, 0, 0.022, 0.8, '#ffb020'); glow(k, 0.004, 0.004, 0.5, 0, 0.044, 0.5, '#ffb020'); } fist(k, -0.035, -0.01, -1, 0.22); palm(k, -0.035, 0.46);
      }, M.m, b); M.muzzle = [0, 0.022, 0.84]; M.sight = [0, 0.085]; M.m.userData.u.uEdgeC.value.set(0xffb020);
    } else if (id === 'tangent') {
      piece('arm:tangent', k => {
        body(k, [[-0.1, 0.038, 0.05, 0.012], [-0.085, 0.046, 0.058, 0.012], [0.34, 0.046, 0.058, 0.012], [0.352, 0.042, 0.05, 0.01]], V); body(k, [[0.352, 0.042, 0.046, 0.004], [0.7, 0.036, 0.038, 0.006], [0.715, 0.028, 0.028, 0.006]], V); rail(k, 0.043, -0.06, 0.34); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) k.box(0.003, 0.012, 0.05, s * (0.0205 - i * 0.0006), 0.004, 0.41 + i * 0.075, Z, none);
        bar(k, 0.0125, 0.7, 1.3, 0.016, D, 0, 0.0105); body(k, [[1.29, 0.03, 0.026, 0.016], [1.3, 0.036, 0.032, 0.016], [1.39, 0.036, 0.032, 0.016], [1.4, 0.03, 0.026, 0.016]], A); for (let i = 0; i < 3; i++) k.box(0.038, 0.014, 0.012, 0, 0.016, 1.318 + i * 0.027, Z, none);
        k.cyl(0.005, 0.005, 0.05, 8, -0.045, 0.012, 0.06, A, { ax: 'x', edge: 0 }); k.ball(0.0095, -0.074, 0.008, 0.06, D, soft); k.box(0.003, 0.018, 0.08, -0.0233, 0.018, 0.16, Z, none);
        k.side([[-0.09, 0.03], [-0.2, 0.03], [-0.215, 0.052], [-0.33, 0.052], [-0.345, 0.034], [-0.345, -0.1], [-0.325, -0.106], [-0.2, -0.036], [-0.09, -0.014]], 0.036, 0, 0, 0, V, { edge: 0.35 }); k.box(0.04, 0.15, 0.014, 0, -0.032, -0.352, D, none); grip(k, -0.018, 0.005, D); guard(k, -0.018, 0.005); k.box(0.028, 0.075, 0.075, 0, -0.05, 0.19, D, { rx: -0.08, edge: 0.3 });
        bar(k, 0.017, 0.02, 0.31, 0.1, D); bar(k, 0.017, 0.3, 0.35, 0.1, D, 0, 0.027); bar(k, 0.027, 0.35, 0.41, 0.1, D); bar(k, 0.0235, 0.409, 0.4115, 0.1, '#2b4a6e'); bar(k, 0.022, -0.02, 0.03, 0.1, D, 0, 0.017); bar(k, 0.0225, -0.06, -0.02, 0.1, D); k.cyl(0.012, 0.012, 0.028, 12, 0, 0.126, 0.16, D, soft); k.cyl(0.0125, 0.0125, 0.006, 12, 0, 0.138, 0.16, A, soft); k.cyl(0.011, 0.011, 0.026, 12, -0.028, 0.1, 0.16, D, { ax: 'x', edge: 0, soft: true }); for (const z of [0.07, 0.26]) { k.box(0.03, 0.034, 0.02, 0, 0.066, z, A, { edge: 0.3 }); k.box(0.042, 0.012, 0.018, 0, 0.1, z, A, none); }
        for (const s of [-1, 1]) { bar(k, 0.0055, 0.45, 0.7, -0.026, D, s * 0.02); k.ball(0.008, s * 0.02, -0.026, 0.45, D, soft); } if (!MAP.field) for (const s of [-1, 1]) glow(k, 0.002, 0.005, 0.3, s * 0.0222, 0.018, 0.52, '#ff2bd6'); fist(k, -0.018, 0.005, -1, 0.22); palm(k, -0.016, 0.5);
      }, M.m, b); M.muzzle = [0, 0.016, 1.41]; M.sight = [0, 0.1]; M.m.userData.u.uEdgeC.value.set(0xff2bd6);
    } else {
      piece('arm:factorial', k => {
        const cy = -0.018; k.cyl(0.082, 0.082, 0.15, 18, 0, cy, 0.2, N, { ax: 'z', edge: 0.3 }); for (let i = 0; i < 6; i++) { const a = (i + 0.5) * TAU / 6, u = Math.cos(a) * 0.05, v = cy + Math.sin(a) * 0.05, c = i * TAU / 6; bar(k, 0.0225, 0.121, 0.1254, v, BRASS, u); bar(k, 0.008, 0.1195, 0.1216, v, D, u); bar(k, 0.0215, 0.2745, 0.2766, v, Z, u); bar(k, 0.012, 0.13, 0.27, cy + Math.sin(c) * 0.079, D, Math.cos(c) * 0.079); }
        k.box(0.03, 0.016, 0.3, 0, 0.074, 0.19, D, { edge: 0.3 }); k.box(0.034, 0.024, 0.29, 0, -0.112, 0.185, D, { edge: 0.3 }); k.box(0.03, 0.2, 0.026, 0, cy, 0.096, D, { edge: 0.3 }); body(k, [[0.28, 0.07, 0.186, -0.02], [0.305, 0.06, 0.16, -0.016]], D);
        bar(k, 0.034, 0.3, 0.61, 0.032, N); bar(k, 0.04, 0.6, 0.645, 0.032, D); bar(k, 0.0285, 0.6444, 0.6466, 0.032, Z); bar(k, 0.04, 0.3, 0.325, 0.032, D); k.frus(0.028, 0.034, 0.032, 0.04, 0.1, 0, -0.1, 0.43, D, { edge: 0.3 }); grip(k, -0.112, 0.05, D); guard(k, -0.112, 0.05);
        for (const s of [-1, 1]) bar(k, 0.0075, -0.27, 0.09, -0.004, D, s * 0.016); k.side([[-0.262, 0.034], [-0.285, 0.026], [-0.285, -0.1], [-0.262, -0.092]], 0.04, 0, 0, 0, D, { edge: 0.3 });
        k.box(0.02, 0.012, 0.05, 0, 0.086, 0.3, D, none); hoop(k, 0.298, 0.306, 0.064, 0.106, 0.052, 0.092, 0.138, D); for (const [y, w] of [[0.15, 0.034], [0.128, 0.022], [0.112, 0.014]]) glow(k, w, 0.0012, 0.0015, 0, y, 0.302, '#7efe5b'); glow(k, 0.0012, 0.05, 0.0015, 0, 0.135, 0.302, '#7efe5b');
        if (!MAP.field) k.ring(0.041, 0.002, 28, 5, 0, 0.032, 0.646, '#7dff5a', { glow: 1 }); fist(k, -0.112, 0.05, -1, 0.22); fist(k, -0.004, 0.43, 1, -0.5);
      }, M.m, b); M.muzzle = [0, 0.032, 0.66]; M.sight = [0, 0.15]; M.m.userData.u.uEdgeC.value.set(0x7dff5a);
    }
    b.traverse(o => { o.castShadow = false; o.frustumCulled = false; }); return M;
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
const COATS = { tank: [0x94805a, 0x7a6644, 0x584b33, 0.3], boat: [0x68757e, 0x55626b, 0x7d8a92, 0.5], prop: [0x70744f, 0x595d3e, 0x8a7d59, 0.4], jet: [0x7a858d, 0x67727a, 0x8b959b, 0.55], gunship: [0x5e6243, 0x494d34, 0x72694a, 0.36], drone: [0x5f645a, 0x4b5046, 0x74786a, 0.09] }; // three colours, and the size of a block in metres
if (MAP.field) {
  for (const k in COATS) { const make = MODEL[k], c = COATS[k]; MODEL[k] = paint => { const M = make(paint), u = M.us[0]; u.uEdgeK.value = 0.3; if (paint === 0x2b6fd6) { u.uCamo.value = c.slice(0, 3).map(q => new THREE.Color(q)); u.uCamoS.value = c[3]; M.m.roughness = 0.74; M.m.metalness = 0.12; } return M; }; }
  const arm = MODEL.arm; MODEL.arm = id => { const M = arm(id), u = M.us[0]; u.uEdgeK.value = 0.07; u.uEdgeW.value = 0.08; u.uEdgeC.value.set(0xcfc7ae); M.m.roughness = 0.62; M.m.metalness = 0.28; return M; };
  const car = MODEL.car; MODEL.car = (id, paint, glow) => { const own = paint === 0x2b6fd6, M = car(id, own ? 0x6f6a49 : paint === 0x5a1424 ? 0x6b563e : paint, paint === 0x5a1424 ? glow : 0xffd9a0); if (M.pad) M.pad.visible = false; if (M.paintMat && (own || paint === 0x5a1424)) { M.paintMat.clearcoat = 0.12; M.paintMat.clearcoatRoughness = 0.5; M.paintMat.roughness = 0.8; M.paintMat.metalness = 0.05; } return M; };
}
