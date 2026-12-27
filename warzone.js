// PROTOTYPE - NOT FOR PRODUCTION
// Question: Is learning five very different vehicles through graded exams in one big neon world, then fighting on foot, fun for a whole rank?
// Date: 2026-12-24
// What stands on the second map: our camp, its river dock and our ship at sea; the bridges; a shelled town; and what
// NULL holds: an airfield, a drone base in the pines, a jungle camp, radar on a summit and guns on the coast.
// Every place, building and badge here is invented. Each place is one mesh, and leaves solid blocks behind.
'use strict';

if (MAP.field) { // no neon cities here: olive, sand and concrete on our side, soot and rust on the other
  Object.assign(OWN, { hull: '#6a6853', panel: '#8d8467', dark: '#2a2c27', pale: '#b8b19c', glow: '#ffe0ae', warm: '#ffb020', edge: 0x8fd0ff });
  Object.assign(FOE, { hull: '#45413c', panel: '#5d564d', dark: '#1d1b1a', pale: '#8f8779', glow: '#ff3b30', warm: '#ff8a30', edge: 0xff3b46 });
}
const HUE = { stone: '#8f8c82', old: '#79756b', sand: '#a48e66', cloth: '#666449', net: '#4b5135', rust: '#5d3c2a', char: '#1f1c1b', wood: '#5c4732', thatch: '#7c6b45', white: '#d2d2c9', brick: '#8c6b55', plaster: '#b4a68d', steel: '#5f676d', tyre: '#151515', hazard: '#d49a24' };

/** One still shape from a whole figure, for machines that only stand about or fly past. */
function fuse(M) {
  M.g.updateMatrixWorld(true); const A = { position: [], normal: [], color: [], aG: [], aEdge: [] }, I = [], v = new THREE.Vector3(), nm = new THREE.Matrix3(), w = new THREE.Matrix4(), t = new THREE.Matrix4();
  M.g.traverse(o => {
    if (!o.isMesh || !o.geometry.attributes.aG) return; for (let q = o; q; q = q.parent) if (!q.visible) return; const g = o.geometry, a = g.attributes, n = a.position.count, many = o.isInstancedMesh;
    for (let c = 0; c < (many ? o.count : 1); c++) {
      w.copy(o.matrixWorld); if (many) { o.getMatrixAt(c, t); w.multiply(t); } nm.getNormalMatrix(w); const b = A.position.length / 3;
      for (let i = 0; i < n; i++) { v.fromBufferAttribute(a.position, i).applyMatrix4(w); A.position.push(v.x, v.y, v.z); v.fromBufferAttribute(a.normal, i).applyMatrix3(nm).normalize(); A.normal.push(v.x, v.y, v.z); } for (const k of ['color', 'aG', 'aEdge']) for (const x of a[k].array) A[k].push(x); if (g.index) for (const i of g.index.array) I.push(b + i); else for (let i = 0; i < n; i++) I.push(b + i);
    }
  });
  const g = new THREE.BufferGeometry(); for (const k in A) g.setAttribute(k, new THREE.Float32BufferAttribute(A[k], k === 'aG' ? 4 : 3)); g.setIndex(I); g.computeBoundingSphere(); g.userData.shared = true; return g;
}
/** Rows of parked machines that have two makes: those near the eye are drawn in full, the others in the light make. */
const ROWS = [];
function rowsNear(c) {
  for (const r of ROWS) {
    let bits = 0; r.L.forEach((m, i) => { const e = m.elements; if (Math.hypot(e[12] - c.x, e[13] - c.y, e[14] - c.z) < tune.far_make * 0.8 * r.see) bits |= 1 << i; }); if (bits === r.bits) continue; r.bits = bits; let a = 0, b = 0;
    r.L.forEach((m, i) => { if (bits >> i & 1) r.near.setMatrixAt(a++, m); else r.far.setMatrixAt(b++, m); }); r.near.count = a; r.far.count = b; r.near.visible = a > 0; r.far.visible = b > 0; r.near.instanceMatrix.needsUpdate = r.far.instanceMatrix.needsUpdate = true;
  }
}

/** A place on this map: the island's building site, and everything a battlefield is made of. */
class Post extends Site {
  constructor(x, y, z, look, seed) { super(x, y, z, look); this.R = mulberry(seed || 7); }
  /** The land's height at a point of this place, counted from its own ground. */
  gy(x, z) { return heightAt(this.x + x, this.z + z) - this.y; }
  /** A point given across and along a heading, as metres from the middle of the place. */
  turn(x, z, rot, a, b) { const c = Math.cos(rot), s = Math.sin(rot); return [x + a * c + b * s, z - a * s + b * c]; }
  arch(w, h, n = 7) { return Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * i / n; return [Math.cos(a) * w / 2, Math.sin(a) * h]; }); }
  done(G, o = {}) { const m = hardMat(Object.assign({ edge: this.L.edge, edgeK: 0.12, metal: 0.05, rough: 0.86, grit: 1.1 }, o)); m.userData.shared = true; const q = new THREE.Mesh(this.k.geo(), m); q.position.set(this.x, this.y, this.z); q.castShadow = q.receiveShadow = true; q.matrixAutoUpdate = false; q.updateMatrix(); G.add(q); this.mesh = q; return q; }

  // ---- Cloth, earth and concrete ----
  /** A tunnel of canvas on hoops, its door towards its heading. */
  tent(x, z, w, l, rot, col = HUE.cloth, y = 0) {
    const h = w * 0.5, n = Math.max(1, Math.round(l / 3.4)); this.k.at(x, y, z, k => { k.loft([{ z: -l / 2, p: this.arch(w, h) }, { z: l / 2, p: this.arch(w, h) }], 0, 0, 0, col, { edge: 0.3 }); for (let q = 0; q <= n; q++) { const e = -l / 2 + 0.14 + q * (l - 0.28) / n; k.loft([{ z: e - 0.1, p: this.arch(w + 0.18, h + 0.09) }, { z: e + 0.1, p: this.arch(w + 0.18, h + 0.09) }], 0, 0, 0, '#4a4936', { edge: 0 }); } k.box(1.5, 2.1, 0.12, 0, 1.05, l / 2 + 0.1, this.L.dark, { edge: 0 }); if (y) k.box(w - 0.1, 2.2, l - 0.1, 0, -1.1, 0, '#6d6447', { edge: 0 }); /* on a slope it stands on banked earth */ }, { ry: rot }); this.wall(x, y, z, w * 0.84, h * 0.86, l, rot);
  }
  /** Baskets of earth in a row from one point to another, each on its own bit of ground when `land` is set. */
  berm(x1, z1, x2, z2, h = 2, t = 1.5, land) {
    const dx = x2 - x1, dz = z2 - z1, l = Math.hypot(dx, dz), r = Math.atan2(dx, dz), n = Math.max(1, Math.round(l / 2.2)), R = this.R; let y = 0; for (let i = 0; i < n; i++) { const s = (i + 0.5) / n, hh = h * (0.94 + 0.1 * R()), x = lerp(x1, x2, s), z = lerp(z1, z2, s); if (land) y = this.gy(x, z) - 0.25; this.k.box(t, hh, l / n - 0.05, x, y + hh / 2, z, R() < 0.5 ? '#877a5d' : '#938568', { ry: r, edge: 0.4 }); this.k.box(t - 0.24, 0.16, l / n - 0.3, x, y + hh + 0.04, z, '#8b7a58', { ry: r, edge: 0 }); if (land && i % 3 === 1) this.wall(x, y, z, t, h, l / n * 3, r); } if (!land) this.wall((x1 + x2) / 2, 0, (z1 + z2) / 2, t, h, l, r);
  }
  /** Sandbags, n rows high, l long across their heading: full in the middle, pinched at the ends, each row lying over the joints of the one below, and closed off at both ends by bags laid the other way. */
  bags(x, z, l, rot, n = 4, y = 0) {
    const m = Math.max(2, Math.round(l / 0.74)), D = mulberry(Math.abs(Math.round(x * 731 + z * 197)) + n), hue = ['#8f8060', '#817255', '#988968', '#7a6c51'], six = (w, h) => [[w, -0.01], [w * 0.7, h / 2], [-w * 0.7, h / 2], [-w, -0.01], [-w * 0.72, -h / 2], [w * 0.72, -h / 2]], rows = [{ z: -0.43, p: six(0.13, 0.08) }, { z: -0.27, p: six(0.245, 0.27) }, { z: 0.27, p: six(0.245, 0.27) }, { z: 0.43, p: six(0.13, 0.08) }];
    for (let j = 0; j < n; j++) for (let i = 0; i < 3 * (m - (j & 1)); i++) this.R(); /* the place's own dice go on as before, so nothing else in it moves */
    const bag = (k, u, j, ry, len) => k.loft(rows, u, 0.125 + j * 0.23, (D() - 0.5) * 0.06, hue[Math.floor(D() * 4)], { edge: 0, soft: true, ry: ry + (D() - 0.5) * 0.12, rz: (D() - 0.5) * 0.05, s: [1, 0.97 + D() * 0.09, len] });
    this.k.at(x, y, z, k => { k.box(m * 0.74 - 0.36, n * 0.23 - 0.08, 0.22, 0, n * 0.115 - 0.04, 0, '#4f4531', { edge: 0 }); for (let j = 0; j < n; j++) { const c = m - (j & 1); for (let i = 0; i < c; i++) bag(k, (i - (c - 1) / 2) * 0.74, j, Math.PI / 2, 1); if (j & 1) for (const s of [-1, 1]) bag(k, s * (m * 0.37 - 0.19), j, 0, 0.7); } }, { ry: rot }); this.wall(x, y, z, l, n * 0.23 + 0.05, 0.6, rot);
  }
  /** A ring of sandbags with a gap behind. */
  nest(x, z, r, rot, y = 0) { for (const a of [-1.15, -0.4, 0.4, 1.15]) { const b = rot + a; this.bags(x + Math.sin(b) * r, z + Math.cos(b) * r, r * 0.82, b, 4, y); } }
  /** A concrete shelter for aircraft, open towards its heading: w wide, l long and h high inside. */
  shelter(x, z, w, l, h, rot, col = HUE.stone) {
    const n = 8, A = this.arch(w + 2.6, h + 1.3, n), B = this.arch(w, h, n), f = l / 2, g = -l / 2, q = []; for (let i = 0; i < n; i++) { const a = A[i], b = A[i + 1], c = B[i], d = B[i + 1]; q.push([[...a, f], [...a, g], [...b, g], [...b, f]], [[...c, f], [...d, f], [...d, g], [...c, g]], [[...a, f], [...b, f], [...d, f], [...c, f]]); }
    this.k.at(x, 0, z, k => { k.quads(q, 0, 0, 0, col, { edge: 0.5 }); k.loft([{ z: g - 0.4, p: this.arch(w + 2, h + 1, n) }, { z: g + 0.6, p: this.arch(w + 2, h + 1, n) }], 0, 0, 0, HUE.old, { edge: 0.4 }); for (const s of [-1, 1]) { k.box(3.4, h * 0.62, 0.5, s * (w / 2 + 3), h * 0.31, f + 0.5, '#5f604e', { edge: 0.6 }); k.box(0.7, 0.5, l * 0.9, s * (w / 2 + 1.7), 0.25, 0, HUE.old, { edge: 0 }); } for (let i = 0; i < 3; i++) k.box(w * 0.5, 0.14, 0.4, 0, h - 0.5, g + 5 + i * (l - 9) / 2, '#ffe9c4', { glow: 0.8, edge: 0 }); }, { ry: rot });
    for (const s of [-1, 1]) { const p = this.turn(x, z, rot, s * (w / 2 + 0.5), 0); this.wall(p[0], 0, p[1], 1.7, h * 0.66, l, rot); } const b = this.turn(x, z, rot, 0, g); this.wall(b[0], 0, b[1], w, h, 1, rot); this.wall(x, h * 0.9, z, w * 0.74, 1.4, l, rot);
  }
  /** A low bunker with a slit to look out of. */
  bunker(x, z, w, d, rot, y = 0) { this.k.at(x, y, z, k => { k.frus(w + 1.6, d + 1.6, w, d, 2.1, 0, -0.1, 0, HUE.stone, { edge: 0.5 }); k.box(w * 0.72, 0.44, 0.4, 0, 1.42, d / 2 + 0.26, '#080808', { edge: 0 }); k.box(w + 0.7, 0.62, d + 0.7, 0, 2.26, 0, HUE.old, { edge: 0.6 }); k.frus(w * 0.9, d * 0.9, w * 0.5, d * 0.5, 0.5, 0, 2.55, 0, '#77694c', { edge: 0 }); k.box(1.1, 1.8, 0.3, w * 0.2, 0.9, -d / 2 - 0.36, '#26231f', { edge: 0 }); }, { ry: rot }); this.wall(x, y, z, w + 0.9, 2.6, d + 0.9, rot); }
  /** Beams crossed against tanks. */
  trap(x, z, y = 0) { const a = this.R() * TAU; this.k.at(x, y + 0.78, z, k => { for (const [rx, rz] of [[0.62, 0], [-0.62, 0.9], [-0.62, -0.9]]) k.box(0.17, 2.3, 0.17, 0, 0, 0, '#4b3b31', { rx, rz, edge: 0.4 }); }, { ry: a }); this.wall(x, y, z, 1.3, 1.2, 1.3, a); }
  /** Posts under a flat roof: a shed for vehicles, w across its heading. */
  shed(x, z, w, d, h, rot, col = '#5d5f4c') { this.k.at(x, 0, z, k => { const n = Math.max(1, Math.round(w / 9)); for (let i = 0; i <= n; i++) for (const s of [-1, 1]) k.box(0.3, h, 0.3, -w / 2 + 0.3 + i * (w - 0.6) / n, h / 2, s * (d / 2 - 0.3), HUE.steel, { edge: 0 }); k.box(w + 1, 0.28, d + 1.4, 0, h + 0.3, 0, col, { rx: 0.05, edge: 0.6 }); k.box(w, h * 0.7, 0.16, 0, h * 0.35, -d / 2, '#6d6b58', { edge: 0.3 }); for (let i = 0; i < n; i++) k.box(1.6, 0.1, 0.3, -w / 2 + (i + 0.5) * w / n, h + 0.05, 0, '#ffe9c4', { glow: 0.8, edge: 0 }); }, { ry: rot }); const b = this.turn(x, z, rot, 0, -d / 2); this.wall(b[0], 0, b[1], w, h * 0.7, 0.4, rot); this.wall(x, h + 0.1, z, w + 1, 0.4, d + 1.4, rot); }

  // ---- Towers, masts, tanks ----
  mast(x, z, h, w = 1.3, y = 0, col = HUE.steel) { const K = this.k, n = Math.round(h / 3), a = w / 2; for (const [u, v] of [[a, a], [-a, a], [-a, -a], [a, -a]]) K.box(0.13, h, 0.13, x + u, y + h / 2, z + v, col, { edge: 0 }); for (let i = 0; i < n; i++) { const m = y + (i + 0.5) * h / n, l = Math.hypot(w, h / n), t = Math.atan2(w, h / n) * (i % 2 ? 1 : -1); for (const s of [-1, 1]) { K.box(0.07, l, 0.07, x, m, z + s * a, col, { rz: t, edge: 0 }); K.box(0.07, l, 0.07, x + s * a, m, z, col, { rx: t, edge: 0 }); } } K.box(0.34, 0.34, 0.34, x, y + h + 0.17, z, '#ff3b30', { glow: 1, edge: 0 }); this.wall(x, y, z, w, h, w); }
  /** A watch tower. Returns the point where somebody can stand on it. */
  watch(x, z, h, y = 0) {
    const K = this.k, c = HUE.wood; for (const [u, v] of [[1.4, 1.4], [-1.4, 1.4], [-1.4, -1.4], [1.4, -1.4]]) { K.box(0.24, h + 3, 0.24, x + u, y + (h + 3) / 2, z + v, c, { edge: 0 }); } for (const s of [-1, 1]) { K.box(0.12, Math.hypot(2.8, h * 0.8), 0.12, x, y + h * 0.45, z + s * 1.4, c, { rz: s * Math.atan2(2.8, h * 0.8), edge: 0 }); K.box(0.12, Math.hypot(2.8, h * 0.8), 0.12, x + s * 1.4, y + h * 0.45, z, c, { rx: s * Math.atan2(2.8, h * 0.8), edge: 0 }); K.box(3.5, 1, 0.16, x, y + h + 0.5, z + s * 1.7, '#7c6f52', { edge: 0.3 }); K.box(0.16, 1, 3.5, x + s * 1.7, y + h + 0.5, z, '#7c6f52', { edge: 0.3 }); }
    K.box(3.6, 0.24, 3.6, x, y + h - 0.12, z, c, { edge: 0.4 }); K.frus(4.6, 4.6, 1.2, 1.2, 0.9, x, y + h + 2.9, z, '#4c4f3e', { edge: 0.5 }); this.wall(x, y + h - 0.24, z, 3.6, 0.24, 3.6); this.wall(x, y, z, 0.5, h, 0.5); return [this.x + x, this.y + y + h, this.z + z];
  }
  /** A radar under its white ball. */
  radome(x, z, r, y = 0) { this.k.cyl(r * 0.92, r * 0.84, r * 0.8, 12, x, y + r * 0.4, z, HUE.stone, { edge: 0.5 }); this.k.ball(r, x, y + r * 1.42, z, HUE.white, { detail: 3, edge: 0.5, sharp: 0.9999 }); this.wall(x, y, z, r * 1.6, r * 2.2, r * 1.6); }
  /** A round tank for fuel or water. */
  vat(x, z, r, h, col = HUE.white, y = 0) { const K = this.k; K.cyl(r, r, h, 18, x, y + h / 2, z, col, { edge: 0.4 }); K.cyl(r, r * 0.2, r * 0.22, 18, x, y + h + r * 0.11, z, HUE.pale || '#b8b19c', { edge: 0.2 }); K.box(0.6, h, 0.12, x + r + 0.05, y + h / 2, z, HUE.steel, { ry: Math.PI / 2, edge: 0 }); K.cyl(0.16, 0.16, 5, 6, x, y + 0.4, z + r + 2.2, HUE.steel, { ax: 'z', edge: 0 }); this.wall(x, y, z, r * 1.72, h, r * 1.72); }
  flag(x, z, h, col, y = 0) { this.k.cyl(0.09, 0.05, h, 6, x, y + h / 2, z, HUE.white, { edge: 0 }); this.k.box(2.6, 1.6, 0.05, x + 1.35, y + h - 0.95, z, col, { edge: 0 }); this.k.box(2.6, 0.3, 0.07, x + 1.35, y + h - 0.95, z, '#e8e8e0', { edge: 0 }); }
  /** A painted board on two legs, facing its heading. */
  sign(G, s, x, y, z, w, h, rot, back = '#3f4433', ink = '#e9e4d2', bare = false) { const t = canvasTex(512, Math.round(512 * h / w), (g, a, b) => { g.fillStyle = back; g.fillRect(0, 0, a, b); g.strokeStyle = ink; g.lineWidth = 5; g.strokeRect(9, 9, a - 18, b - 18); g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; let f = b * 0.6; g.font = '800 ' + f + 'px ' + UI_FONT; const m = g.measureText(s).width; if (m > a - 56) { f *= (a - 56) / m; g.font = '800 ' + f + 'px ' + UI_FONT; } g.fillText(s, a / 2, b / 2 + f * 0.04); }, { clamp: true, aniso: 8 }), o = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.12), new THREE.MeshLambertMaterial({ map: t })); o.position.set(this.x + x, this.y + y, this.z + z); o.rotation.y = rot; o.castShadow = true; G.add(o); if (!bare && y - h / 2 > 0.4) for (const e of [-1, 1]) { const p = this.turn(x, z, rot, e * w * 0.36, -0.14); this.k.box(0.14, y - h / 2 + 0.3, 0.14, p[0], (y - h / 2 + 0.3) / 2, p[1], HUE.steel, { edge: 0 }); } return o; }

  // ---- Machines that will not move again, and some that might ----
  truck(x, z, rot, col, y = 0, burnt) {
    this.k.at(x, y, z, k => {
      const c = burnt ? HUE.char : col, d = burnt ? HUE.rust : '#26271f'; k.box(1.9, 0.34, 7, 0, 0.86, 0, d, { edge: 0.3 }); k.frus(2.3, 1.9, 2.2, 1.4, 1.75, 0, 1.0, 1.9, c, { edge: 0.6, sz: -0.12 }); k.box(1.9, 0.62, 0.1, 0, 2.1, 2.72, burnt ? '#090909' : '#1a2428', { rx: -0.16, edge: 0 }); k.box(2.1, 0.95, 1.2, 0, 1.4, 3.1, c, { edge: 0.6 });
      if (burnt) for (let i = 0; i < 4; i++) k.loft([{ z: -3.2 + i * 1.25, p: this.arch(2.3, 1.5, 5) }, { z: -3.1 + i * 1.25, p: this.arch(2.2, 1.42, 5) }], 0, 1.1, 0, HUE.rust, { edge: 0 }); else k.loft([{ z: -3.4, p: this.arch(2.4, 1.75, 6) }, { z: 0.75, p: this.arch(2.4, 1.75, 6) }], 0, 1.1, 0, HUE.cloth, { edge: 0.3 });
      for (const s of [-1, 1]) for (const e of [-2.5, -1.3, 2.5]) k.cyl(0.52, 0.52, 0.36, 9, s * 1.02, burnt ? 0.4 : 0.52, e, HUE.tyre, { ax: 'x', edge: 0 });
    }, { ry: rot }); this.wall(x, y, z, 2.3, 2.5, 7.2, rot);
  }
  wreck(kind, x, z, rot, y = 0) {
    const R = this.R; if (kind === 'truck') return this.truck(x, z, rot, '', y, true); if (kind === 'jet') { this.k.at(x, y, z, k => { k.loft([{ z: -5.4, p: oct(1.9, 1.2, 0.8) }, { z: 0.4, p: oct(1.8, 1.3, 0.6) }, { z: 2.2, p: oct(1.4, 0.9, 0.5) }], 0, 0, 0, HUE.char, { edge: 0.4, rz: 0.2 }); k.slab([[0.6, -4.4], [5.6, -4.6], [5.2, -3], [0.9, 1.4]], 0.2, 0, 0.9, 0, HUE.rust, { edge: 0.5, rz: -0.12 }); k.loft([{ z: 0, p: oct(1.1, 0.9, 0.4) }, { z: 3.6, p: oct(0.2, 0.2, 0.2) }], -2.6, 0, 4.4, HUE.char, { edge: 0.4, ry: -0.7 }); k.side([[-1.4, 0], [1.2, 0], [-0.8, 2.5], [-1.7, 2.5]], 0.14, 0.6, 1.1, -4.4, HUE.char, { edge: 0.4, rz: 0.3 }); }, { ry: rot }); this.wall(x, y, z, 2.4, 1.7, 7, rot); return; }
    this.k.at(x, y, z, k => { const a = R() * 2 - 1; k.frus(2.3, 6.2, 2.1, 5.2, 1.0, 0, 0.5, 0, HUE.char, { edge: 0.5 }); for (const s of [-1, 1]) { k.side([[-3.2, 0.5], [-2.6, 0], [2.6, 0], [3.3, 0.6], [2.9, 1.15], [-2.9, 1.15]], 0.66, s * 1.5, 0, 0, '#241d19', { edge: 0.3 }); for (let i = 0; i < 4; i++) k.cyl(0.36, 0.36, 0.1, 8, s * 1.86, 0.46, -1.9 + i * 1.25, HUE.rust, { ax: 'x', edge: 0 }); } k.at(a * 0.5, 1.45, -0.4, t => { t.frus(2.3, 3.0, 1.6, 2.0, 0.72, 0, 0, 0, HUE.rust, { edge: 0.5 }); t.cyl(0.12, 0.09, 4.2, 7, 0, 0.18, 3.2, HUE.char, { ax: 'z', edge: 0, rx: 0.1 }); t.cyl(0.42, 0.42, 0.12, 8, 0.5, 0.86, -0.4, HUE.char, { edge: 0.3, rx: 0.9 }); }, { ry: a * 2.6, rz: a * 0.16 }); }, { ry: rot }); this.wall(x, y, z, 3.4, 1.9, 6.2, rot);
  }
  /** Still machines of one kind, all in one mesh. L: [across, along, heading, height]; size: the block each one leaves, or a list of blocks [across, bottom, along, width, height, length]. */
  /** size: [wide, high, long] of what you bump into, or a list of [x, y, z, wide, high, long]. see: how many times farther than usual it is drawn in full. */
  row(G, make, L, up, size, see = 1) { const H = size[0].length ? size : [[0, 0, 0, ...size]], M = make(), o = new THREE.InstancedMesh(fuse(M), M.m, L.length), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), all = []; M.m.userData.shared = true; L.forEach(([x, z, r, y], i) => { const m = new THREE.Matrix4().compose(new THREE.Vector3(this.x + x, this.y + (y || 0) + up, this.z + z), q.setFromAxisAngle(_up, r), s); all.push(m); o.setMatrixAt(i, m); for (const q of H) { const p = this.turn(x, z, r, q[0], q[2]); this.wall(p[0], (y || 0) + q[1], p[1], q[3], q[4], q[5], r); } }); o.computeBoundingSphere(); o.castShadow = o.receiveShadow = true; G.add(o); if (M.lods.length) { M.near(1e9); const f = new THREE.InstancedMesh(fuse(M), M.m, L.length); f.boundingSphere = o.boundingSphere.clone(); f.castShadow = f.receiveShadow = true; G.add(f); ROWS.push({ near: o, far: f, L: all, bits: -1, see }); } return o; }

  // ---- A shelled house ----
  /** Walls with holes for windows, torn off at the top, and what fell out of them. hurt: 0 whole, 1 hardly there. */
  ruin(x, z, w, d, f, rot, hurt, y = 0) {
    const R = this.R, K = this.k, T = 0.36, H = 3.1, one = L => L[R() * L.length | 0], col = one(['#b4a68d', '#a58e6c', '#c0b59d', '#9c8468', '#ad9576', '#a08a72', HUE.brick]), trim = one(['#4f6a62', '#566577', '#6b4f36', '#75705a']), peak = R() * TAU, whole = hurt < 0.22, S = [[-w / 2, -d / 2, w / 2, -d / 2], [w / 2, -d / 2, w / 2, d / 2], [w / 2, d / 2, -w / 2, d / 2], [-w / 2, d / 2, -w / 2, -d / 2]];
    // How much still stands, all the way round, in floors: it falls away towards one side, along one torn line.
    const N = S.map(([x1, z1, x2, z2]) => Math.max(2, Math.round(Math.hypot(x2 - x1, z2 - z1) / 3))), rim = S.map(([x1, z1, x2, z2], q) => Array.from({ length: N[q] + 1 }, (_, i) => (whole ? f : f * clamp(1 - hurt * (0.75 - 0.6 * Math.cos(Math.atan2(lerp(x1, x2, i / N[q]), lerp(z1, z2, i / N[q])) - peak)) * (0.6 + 0.9 * R()), 0.1, 1)))); rim.forEach((r, q) => { r[N[q]] = rim[(q + 1) % 4][0]; });
    S.forEach(([x1, z1, x2, z2], q) => {
      const n = N[q], p = Math.hypot(x2 - x1, z2 - z1) / n, a = Math.atan2(x2 - x1, z2 - z1), sa = Math.sin(a), ca = Math.cos(a), door = 1 + (R() * (n - 1) | 0);
      for (let i = 0; i < n; i++) {
        const lx = lerp(x1, x2, (i + 0.5) / n), lz = lerp(z1, z2, (i + 0.5) / n), A = rim[q][i], B = rim[q][i + 1], M = whole ? f : clamp((A + B) / 2 + (R() - 0.62) * 0.9 * hurt, 0.08, f), at = (off, out = 0) => this.turn(x, z, rot, lx + sa * off + ca * out, lz + ca * off - sa * out), put = (off, y0, len, h, solid) => { const c = at(off); K.box(T, h, len, c[0], y + y0 + h / 2, c[1], col, { ry: a + rot, edge: 0.35 }); if (solid) this.wall(c[0], y + y0, c[1], T, h, len, a + rot); };
        const torn = (u, v, h0, h1, y0) => { if (Math.max(h0, h1) < 0.05) return; const c = at(0), e = at((u + v) / 2); K.side([[u, 0], [v, 0], [v, Math.max(0.02, h1) * H], [u, Math.max(0.02, h0) * H]], T, c[0], y + y0, c[1], col, { ry: a + rot, edge: 0.35 }); this.wall(e[0], y + y0, e[1], T, (h0 + h1) / 2 * H, v - u, a + rot); }, bit = (off, out, y0, bw, h, len, c, o) => { const e = at(off, out); K.box(bw, h, len, e[0], y + y0, e[1], c, Object.assign({ ry: a + rot, edge: 0 }, o)); };
        for (let j = 0; j < f; j++) {
          const hA = clamp(A - j, 0, 1), hB = clamp(B - j, 0, 1), hM = clamp(M - j, 0, 1), y0 = j * H; if (Math.max(hA, hB, hM) < 0.06) break; if (Math.min(hA, hB, hM) < 0.97) { torn(-p / 2, 0, hA, hM, y0); torn(0, p / 2, hM, hB, y0); continue; }
          if (!j && i === door) { put(0, 2.3, p, H - 2.3); for (const s of [-1, 1]) put(s * (p / 2 - (p - 1.5) / 4), 0, (p - 1.5) / 2, 2.3, true); if (q % 2) { const e = at(0); DOORS.push({ x: this.x + e[0], y: this.y + y, z: this.z + e[1] }); } if (R() < 0.5) bit(0, 0.85, 2.5, 1.4, 0.07, 2.3, one(['#8c4a34', '#4f6a62', '#8d7a4a']), { rz: -0.2 }); else bit(0, 0.02, 2.36, T + 0.12, 0.16, 1.9, HUE.wood); }
          else if (R() < 0.68) { put(0, y0, p, 1, !j); put(0, y0 + 2.35, p, H - 2.35); for (const s of [-1, 1]) put(s * (p / 2 - (p - 1.25) / 4), y0 + 1, (p - 1.25) / 2, 1.35, !j); if (j) { const c = at(0); this.wall(c[0], y + y0, c[1], T, H, p, a + rot); } bit(0, 0.05, y0 + 0.96, T + 0.16, 0.1, 1.5, HUE.old); const u = R(); if (u < 0.5) for (const s of [-1, 1]) if (R() < 0.8) bit(s * 0.95, 0.22, y0 + 1.68, 0.06, 1.36, 0.6, trim); if (u > 0.8) bit(0, -0.08, y0 + 1.68, 0.05, 1.3, 1.2, trim); } else put(0, y0, p, H, true);
        }
      }
    });
    const c0 = this.turn(x, z, rot, w * 0.12 * Math.sin(peak), d * 0.12 * Math.cos(peak)); for (let j = 1; j < f; j++) { const k = 0.9 - hurt * 0.4; K.box(w * k, 0.24, d * k, c0[0], y + j * H, c0[1], HUE.old, { ry: rot, edge: 0.4 }); this.wall(c0[0], y + j * H - 0.12, c0[1], w * k, 0.24, d * k, rot); }
    if (whole && R() < 0.2) { K.at(x, y, z, k => k.side([[-d / 2 - 0.5, f * H - 0.1], [d / 2 + 0.5, f * H - 0.1], [0, f * H + d * 0.22]], w + 0.9, 0, 0, 0, '#7b5a48', { edge: 0.5 }), { ry: rot }); this.wall(x, y + f * H, z, w, d * 0.16, d * 0.6, rot); }
    else if (whole) { // a flat roof with a wall round it, and what people keep up there
      K.at(x, y + f * H, z, k => { k.box(w + 0.4, 0.26, d + 0.4, 0, 0.13, 0, HUE.old, { edge: 0.4 }); for (const s of [-1, 1]) { k.box(w + 0.4, 0.62, 0.26, 0, 0.55, s * (d / 2 + 0.07), col, { edge: 0.4 }); k.box(0.26, 0.62, d + 0.4, s * (w / 2 + 0.07), 0.55, 0, col, { edge: 0.4 }); } const e = R() < 0.5 ? 1 : -1; if (R() < 0.6) { k.box(2.6, 2.3, 3, e * (w / 2 - 1.6), 1.4, -d / 2 + 1.8, col, { edge: 0.4 }); k.box(0.1, 1.8, 0.9, e * (w / 2 - 2.95), 1.15, -d / 2 + 1.8, '#2a2722', { edge: 0 }); } if (R() < 0.7) { const c = R() < 0.5 ? '#2a2b2b' : HUE.white; k.cyl(0.72, 0.72, 1.4, 10, -e * (w / 2 - 1.3), 1.5, d / 2 - 1.4, c, { edge: 0 }); k.box(1.2, 0.6, 1.2, -e * (w / 2 - 1.3), 0.5, d / 2 - 1.4, HUE.steel, { edge: 0 }); } if (R() < 0.6) { k.cyl(0.05, 0.05, 1.5, 5, 0, 1, d / 2 - 0.9, HUE.steel, { edge: 0 }); k.cyl(0.62, 0.12, 0.16, 10, 0.1, 1.8, d / 2 - 0.8, HUE.white, { rx: 0.9, edge: 0 }); } }, { ry: rot }); this.wall(x, y + f * H, z, w + 0.4, 0.26, d + 0.4, rot);
    }
    else for (let i = 0; i < 5 + hurt * 9; i++) { const a = R() * TAU, r = Math.min(w, d) * (0.2 + 0.52 * R()), s = 0.4 + 1.5 * R() * R(); K.box(s * 1.4, s * 0.7, s, x + Math.sin(a) * r, y + s * 0.2, z + Math.cos(a) * r, R() < 0.5 ? col : HUE.old, { rx: R(), ry: R() * 3, rz: R() * 0.8, edge: 0.2 }); }
    if (hurt > 0.5) K.frus(w * 0.7, d * 0.6, w * 0.2, d * 0.15, 1.1, c0[0], y - 0.1, c0[1], '#6f6759', { ry: rot + 0.3, edge: 0 });
  }
  /** A hut on legs with a roof of leaves. */
  hut(x, z, w, d, rot, y = 0) { this.k.at(x, y, z, k => { for (const u of [-1, 0, 1]) for (const v of [-1, 1]) k.cyl(0.13, 0.11, 1.9, 6, u * (w / 2 - 0.3), 0.6, v * (d / 2 - 0.3), HUE.wood, { edge: 0 }); k.box(w, 0.2, d, 0, 1.4, 0, HUE.wood, { edge: 0.4 }); k.box(w - 0.4, 2.1, 0.12, 0, 2.5, -d / 2 + 0.25, '#6b563b', { edge: 0.3 }); for (const s of [-1, 1]) { k.box(0.12, 2.1, d - 0.5, s * (w / 2 - 0.25), 2.5, 0, '#6b563b', { edge: 0.3 }); k.box((w - 1.6) / 2, 1, 0.12, s * (w / 4 + 0.35), 1.95, d / 2 - 0.25, '#6b563b', { edge: 0.3 }); } k.side([[-d / 2 - 1.2, 3.1], [d / 2 + 1.2, 3.1], [0, 5.4]], w + 1.6, 0, 0, 0, HUE.thatch, { edge: 0.3 }); k.box(1.4, 0.14, 2.6, 0, 0.7, d / 2 + 1.1, HUE.wood, { rx: 0.56, edge: 0 }); }, { ry: rot }); this.wall(x, y + 1.3, z, w, 0.2, d, rot); const b = this.turn(x, z, rot, 0, -d / 2 + 0.25); this.wall(b[0], y + 1.4, b[1], w, 2.2, 0.3, rot); for (const s of [-1, 1]) { const p = this.turn(x, z, rot, s * (w / 2 - 0.25), 0); this.wall(p[0], y + 1.4, p[1], 0.3, 2.2, d, rot); } const r = this.turn(x, z, rot, 0, d / 2 + 1.5); addBox(this.x + r[0], this.z + r[1], this.y + y, this.y + y + 1.5, 1.6, 3, rot + Math.PI, { slope: true }); }
  /** Netting on poles, to hide what is under it. */
  net(x, z, w, d, h, y = 0) { const K = this.k, R = this.R, n = 9, q = [[], [], []], T = Array.from({ length: 100 }, () => [(R() - 0.5) * 0.5, (R() - 0.5) * 0.5, (R() - 0.5) * 0.34]), P = (i, j) => { const u = Math.abs(i / n * 2 - 1), v = Math.abs(j / n * 2 - 1), e = T[i * 10 + j]; return [(i / n - 0.5) * w * (1 + 0.1 * v * v) + e[0], y + h * (0.94 - 0.34 * Math.max(u, v) ** 3 - 0.1 * Math.abs(Math.sin(i / n * Math.PI * 2)) - 0.08 * Math.abs(Math.sin(j / n * Math.PI * 2))) + e[2], (j / n - 0.5) * d * (1 + 0.1 * u * u) + e[1]]; }; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { if (R() < 0.07) continue; const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), e = P(i, j + 1); q[R() * 3 | 0].push([a, e, c, b], [a, b, c, e]); } ['#454b2f', '#565439', '#3a4229'].forEach((c, i) => K.quads(q[i], x, 0, z, c, { edge: 0 })); for (const u of [-0.5, 0, 0.5]) for (const v of [-0.5, 0.5]) K.cyl(0.07, 0.07, h * 0.8, 5, x + u * w * 0.98, y + h * 0.36, z + v * d * 0.98, HUE.wood, { edge: 0 }); }
}

/** The hull of a big ship, along +z: rows of [z, half width at the deck, half width at the water, height of the deck]. */
function hullOf(k, rows, low, col, o) { const sec = q => rows.map(([z, a, b, h]) => ({ z, p: q(a, b, h) })); k.loft(sec((a, b, h) => [[b * 0.55, -low], [b, 0.4], [a, h], [-a, h], [-b, 0.4], [-b * 0.55, -low]]), 0, 0, 0, col, o); k.loft(sec((a, b) => [[b * 1.012, -0.9], [b * 1.02, 0.9], [-b * 1.02, 0.9], [-b * 1.012, -0.9]]), 0, 0, 0, '#17181a', { edge: 0 }); }

const RAIL = { w: 0.34, h: 0.9 }; // the kerbs of a bridge
if (MAP.field) {
  PLACE_MAKERS.length = 0; FIELD.places.fleet.x = PLACES.fleet.x = 2250; FIELD.places.fleet.z = PLACES.fleet.z = 3700;
  PLACE_MAKERS.push(
    // ---- Camp Axiom ----
    G => {
      const S = new Post(0, 24, 0, OWN, 11), K = S.k, sp = SPOT.academy = { yard: [220, 24, 10], pads: [[264, 24, -60], [336, 24, -60]] };
      for (let i = 0; i < 5; i++) S.shelter(-262 + i * 46, -347, 23, 30, 9.5, 0); S.hangar(-6, -350, 58, 44, 17, 0);
      { const x = 196, z = -306; S.block(x, 0, z, 26, 6.4, 16, HUE.stone); S.block(x, 6.4, z, 8, 19, 8, HUE.old); K.frus(9, 9, 13.4, 13.4, 2.4, x, 25.4, z, HUE.stone, { edge: 0.6 }); K.frus(12.4, 12.4, 14.4, 14.4, 3.2, x, 27.8, z, '#1b2a30', { edge: 0.8 }); K.box(15.4, 0.7, 15.4, x, 31.3, z, HUE.stone, { edge: 0.6 }); S.wall(x, 25.4, z, 13.6, 6.2, 13.6); for (let i = 0; i < 5; i++) K.box(3, 1.5, 0.2, x - 9.6 + i * 4.8, 3.8, z + 8.05, '#1a262b', { edge: 0.3 }); K.cyl(0.14, 0.08, 9, 6, x + 4, 36, z + 4, HUE.white, { edge: 0 }); K.ball(1.7, x - 3.4, 33.2, z - 3, HUE.white, { detail: 2, edge: 0.4, sharp: 0.9999 }); K.box(5, 1.3, 0.3, x + 1, 33.4, z - 4.6, '#a8442e', { edge: 0.4 }); }
      for (const [x, z] of [[256, -338], [276, -338], [266, -320]]) S.vat(x, z, 6.4, 7.6); S.berm(244, -352, 290, -352, 1.6); S.berm(290, -352, 290, -308, 1.6); S.berm(244, -352, 244, -308, 1.6);
      // Headquarters, its masts and flags; the rows of tents.
      S.block(-18, 0, -84, 48, 6, 22, HUE.stone); S.block(-26, 6, -86, 22, 4, 14, HUE.old); for (let i = 0; i < 9; i++) if (i !== 4) K.box(2.6, 1.4, 0.2, -38 + i * 5, 3.6, -72.9, '#1a262b', { edge: 0.3 }); K.box(4, 3, 0.4, -18, 1.5, -72.9, '#2a2c27', { edge: 0.4 }); S.bags(-23, -69, 5, 0.3); S.bags(-13, -69, 5, -0.3); S.mast(2, -88, 15, 1.2, 6); K.cyl(0.4, 0.4, 2, 8, -30, 11, -86, HUE.steel, { edge: 0 }); K.cyl(0.3, 2.6, 1.1, 14, -30, 12.6, -85.4, HUE.white, { rx: 0.8, edge: 0.3 }); S.flag(-34, -58, 13, '#2f6db5'); S.flag(-18, -58, 13, '#2f6db5'); S.flag(-2, -58, 13, '#2f6db5'); S.sign(G, 'CAMP AXIOM', -18, 8, -72.4, 17, 2.6, 0);
      for (let i = 0; i < 6; i++) for (const z of [-104, -62]) S.tent(-312 + i * 30, z, 9, 17, z < -80 ? 0 : Math.PI); for (const [x, z, c] of [[-120, -112, '#6a6f58'], [-108, -112, '#7a7459'], [-120, -52, '#6a6f58']]) { S.box40(x, 0, z, 0, c); } S.vat(-126, -84, 3, 4.6, '#75785f');
      // The motor pool, the pads, what is parked about.
      for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + 0.5; S.bags(120 + Math.sin(a) * 13, -30 + Math.cos(a) * 13, 7, a); } /* round the point everything is measured from */
      S.shed(229, 46, 72, 9, 5, Math.PI); for (const x of [264, 336]) { K.cyl(13, 13, 0.12, 28, x, 0.02, -60, '#6f6d66', { edge: 0 }); decal(G, x, 24.1, -60, 26, 26, 0, (g, w) => { const c = w / 2; g.strokeStyle = '#b9b7ae'; g.lineWidth = 12; g.beginPath(); g.arc(c, c, w * 0.45, 0, TAU); g.stroke(); g.lineWidth = 28; g.beginPath(); g.moveTo(c - 72, c - 105); g.lineTo(c, c + 105); g.lineTo(c + 72, c - 105); g.stroke(); }); } S.berm(300, -92, 300, -28, 1.8); S.berm(376, -96, 376, -24, 1.8);
      S.row(G, () => MODEL.jet(0x2b6fd6), [0, 1, 2, 3, 4].map(i => [-250 + i * 46, -290, 0.35]), 1.9, [3, 3, 14]); S.row(G, () => MODEL.tank(0x2b6fd6), [[292, 22, Math.PI], [299, 22, Math.PI], [306, 22, Math.PI], [-60, 26, 0.4], [-52, 26, 0.4], [432, 34, 1.9]], 0, [4.6, 2.4, 7]); S.row(G, () => MODEL.gunship(0x2b6fd6), [[98, -286, 2.6], [122, -268, 2.6]], 1.6, [3, 2.4, 9]);
      for (const [x, z, r] of [[180, 24, 0], [186, 24, 0], [60, 84, 1.6], [62, 90, 1.5], [-130, -138, 1.57], [-150, -138, 1.57], [160, -286, 0.2]]) S.truck(x, z, r, '#6b6b50');
      for (const [x, z, r] of [[-60, 66, 0.2], [-54, 68, 0.5], [-57, 72, 0], [150, -250, 0], [153, -250, 0.1], [151, -246, 0.6]]) S.crate(x, z, r, 1);
      // The gates, where the roads leave: a chicane, a nest, a tower.
      for (const [id, s, side] of [['dock', 40, 1], ['town', 40, 1], ['front', 40, -1], ['log', 40, 1], ['pass', 40, -1], ['root', 60, -1]]) { const p = onTrack(id, s, 9.5), q = onTrack(id, s + 16, -9.5), t = onTrack(id, s + 6, 17 * side), b = onTrack(id, s + 24, 14 * side); for (const c of [p, q]) { const dx = Math.cos(c.yaw) * 6, dz = -Math.sin(c.yaw) * 6, e = c === p ? -1 : 1; S.berm(c.x, c.z, c.x + dx * e, c.z + dz * e, 1.8); } S.watch(t.x, t.z, 7); S.nest(b.x, b.z, 2.6, b.yaw); }
      S.done(G, { panel: 4 });
    },
    // ---- The yard of the Origin, in Camp Axiom: what the first mission is fought over. It has its own dice, so nothing else in the camp moves. ----
    G => {
      const S = new Post(120, 24, -30, OWN, 71), K = S.k, U2 = 17, white = '#c4c1b4';
      // The axes, and the unit circle round them, painted on the ground.
      decal(G, 120, 24.02, -30, 44, 44, 0, (g, w) => {
        const c = w / 2, m = w / 44, r = U2 * m, line = (a, b, d, e, l) => { g.lineWidth = l; g.beginPath(); g.moveTo(a, b); g.lineTo(d, e); g.stroke(); }; g.strokeStyle = g.fillStyle = white; g.lineWidth = 0.34 * m; g.beginPath(); g.arc(c, c, r, 0, TAU); g.stroke(); line(c - 21 * m, c, c + 20.4 * m, c, 0.26 * m); line(c, c + 21 * m, c, c - 20.4 * m, 0.26 * m);
        for (const [x, y, q] of [[c + 21.4 * m, c, 0], [c, c - 21.4 * m, -Math.PI / 2]]) { g.save(); g.translate(x, y); g.rotate(q); g.beginPath(); g.moveTo(0, 0); g.lineTo(-1.5 * m, 0.62 * m); g.lineTo(-1.5 * m, -0.62 * m); g.fill(); g.restore(); }
        for (let i = 0; i < 24; i++) { const a = i * TAU / 24, k = i % 6 ? i % 2 ? 0.5 : 0.9 : 1.5; line(c + Math.cos(a) * r, c + Math.sin(a) * r, c + Math.cos(a) * (r + k * m), c + Math.sin(a) * (r + k * m), 0.16 * m); }
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'italic 700 ' + 1.9 * m + 'px ' + MATH_FONT; for (const [s, x, y] of [['0', 18.2, 1.7], ['\u03c0/2', 2.3, -18.2], ['\u03c0', -18.2, 1.7], ['3\u03c0/2', 2.9, 18.2], ['x', 20.4, -1.6], ['y', -1.6, -20]]) g.fillText(s, c + x * m, c + y * m);
      }, 1024);
      // Baskets of earth at the four corners, low enough to shoot over; the way in is open on every side.
      for (const a of [-1, 1]) for (const b of [-1, 1]) { S.berm(a * 20.6, b * 11, a * 20.6, b * 21, 1.14, 1.3); S.berm(a * 11, b * 21, a * 19.6, b * 21, 1.14, 1.3); }
      // Two towers, a lamp mast at each of the other corners, flags and the sign.
      S.watch(26, -26, 6.4); S.watch(-26.5, 25, 6.4); for (const [x, z] of [[25.5, 25.5], [-26, -26]]) { S.mast(x, z, 10.5, 0.9); const q = Math.atan2(-x, -z); K.at(x, 10.7, z, k => { k.box(2.7, 0.16, 0.16, 0, 0, 0, HUE.steel, { edge: 0 }); for (const s of [-1, 0, 1]) { k.box(0.7, 0.52, 0.34, s * 0.9, 0.12, 0.2, '#30332c', { rx: 0.5, edge: 0.5 }); k.box(0.56, 0.38, 0.06, s * 0.9, 0.04, 0.4, '#ffe9c4', { rx: 0.5, glow: 0.9, edge: 0 }); } }, { ry: q }); }
      S.flag(15, 24.5, 9, '#2f6db5'); S.flag(18, 24.5, 9, '#2f6db5'); S.sign(G, 'x = 0   y = 0', 24.6, 1.7, 9.4, 4.4, 1.2, 1.25); for (const s of [-1, 1]) K.box(0.12, 2.3, 0.12, 24.5 - s * 0.6, 1.15, 9.4 + s * 1.8, HUE.wood, { edge: 0 });
      // The lane you wake up beside: tents, stores under a net, a truck that did not make it, cans and crates.
      S.tent(80, 28, 8, 14, -2.6); S.tent(47, 46, 9, 15, 2.55, '#6d6b50'); S.tent(35, 38, 9, 15, 2.55); S.net(63, 34, 11, 9, 4); for (const [x, z, r] of [[61, 33, 0.2], [62.6, 33.4, 0.5], [61.6, 35.4, 1.2], [65.4, 35.6, 0], [66.2, 33, 0.7], [29, 13, 0.4], [30.6, 14.2, 1.1], [30, -9, 0.2]]) S.crate(x, z, r, 1);
      S.box40(66, 0, -24, 1.35, '#6a6f58'); S.box40(69, 0, -29, 1.45, '#7a5a3e'); S.vat(84, 10, 2.1, 3.2, '#75785f'); S.truck(50, -21, 1.9, '#6b6b50', 0, true); S.truck(-36, 17, 2.7, '#6b6b50'); S.berm(38, -26, 47, -33, 1.5); S.berm(-30, -14, -30, -23, 1.14, 1.3);
      for (const [x, z] of [[33, -19], [35.6, -14.6], [-24, -33], [-19.4, -35], [30, 21], [-32, 4], [-33.4, 8.4]]) S.trap(x, z); for (const [x, z, a] of [[44, 4.6, 1.75], [58, -1.6, 1.5], [-8, -36, 0.15], [10, 33, 3.1]]) S.bags(x, z, 5.2, a, 5);
      S.done(G, { panel: 4 });
    },
    // ---- River Dock ----
    G => {
      const S = new Post(-1070, 5, 160, OWN, 12), K = S.k; SPOT.dock = { boat: [-1180, 0, 182] }; S.block(-50, -9, 0, 9, 9.05, 126, HUE.stone); for (let i = 0; i < 13; i++) { K.cyl(0.34, 0.42, 0.9, 8, -52.4, 0.45, -58 + i * 9.6, '#2b2b2a', { edge: 0 }); K.box(0.5, 3, 0.9, -54.8, -1.4, -58 + i * 9.6, HUE.tyre, { edge: 0 }); }
      S.block(-66, -4.6, 22, 23, 1.3, 7, '#6a5b45'); S.ramp(-57, -3.4, 13, 3.4, 11, 3.4, Math.PI, { col: HUE.steel }); for (const x of [-76, -56]) K.cyl(0.35, 0.35, 9, 8, x, -3.4, 26.2, HUE.wood, { edge: 0 });
      { const z = -24, x = -45; for (const u of [-5, 5]) for (const v of [-6, 6]) S.block(x + u, 0, z + v, 1, 13, 1, HUE.hazard); K.box(12, 1.2, 1.2, x, 13.4, z - 6, HUE.hazard, { edge: 0.4 }); K.box(12, 1.2, 1.2, x, 13.4, z + 6, HUE.hazard, { edge: 0.4 }); K.box(34, 1.4, 1.6, x - 6, 15, z, HUE.hazard, { edge: 0.5 }); K.box(4, 3, 4, x + 4, 16.4, z, HUE.old, { edge: 0.5 }); K.box(1.6, 0.8, 1.6, x - 15, 13.8, z, '#2b2b2a', { edge: 0 }); K.box(0.08, 8, 0.08, x - 15, 9.6, z, '#111111', { edge: 0 }); }
      const C = ['#6f7a5a', '#8a5a3a', '#5a6b78', '#8d8467', '#77604a']; for (let i = 0; i < 4; i++) { S.box40(-26 + i * 3.4, 0, -40, 0, C[i]); if (i < 3) S.box40(-24.4 + i * 3.4, 2.7, -40, 0, C[(i + 2) % 5]); } S.box40(-14, 0, -20, 1.2, C[1]);
      S.shed(-8, 46, 34, 14, 6, 0); S.vat(34, -44, 5, 6.4); S.vat(46, -44, 5, 6.4); S.tent(30, 44, 8, 15, 0); S.truck(6, 8, 1.7, '#6b6b50'); S.truck(6, 14, 1.6, '#6b6b50'); S.flag(-42, 40, 12, '#2f6db5'); S.sign(G, 'RIVER DOCK', -8, 7.6, 54.4, 13, 1.9, 0); S.watch(-38, -58, 7); S.nest(38, 6, 2.6, 1.6);
      for (const [x, z] of [[-30, 20], [-27, 22], [-28, 25], [-12, 30]]) S.crate(x, z, S.R() * 3, 1); S.row(G, () => MODEL.boat(0x2b6fd6), [[-64, 42, 0, -4.6], [-64, 56, 0.05, -4.6]], 0, [4, 2.4, 9]); S.done(G, { panel: 4 });
    },
    // ---- The bridges ----
    G => {
      const S = new Post(0, 0, 0, OWN, 13), K = S.k, B = FIELD.bridges, span = (x, z, l, w, y, far) => {
        S.block(x, y - 0.95, z, l, 0.95, w, HUE.stone, { edge: 0.4 }); K.box(l, 0.9, 0.5, x, y - 1.35, z - w * 0.3, HUE.steel, { edge: 0 }); K.box(l, 0.9, 0.5, x, y - 1.35, z + w * 0.3, HUE.steel, { edge: 0 });
        for (const s of far) { const e = z + s * (w / 2 - RAIL.w / 2); S.block(x, y, e, l, RAIL.h, RAIL.w, HUE.old, { edge: 0.3 }); const n = Math.round(l / 9), p = (l - 16) / n; K.box(l - 16, 0.34, 0.3, x, y + 5.4, e, '#59605a', { edge: 0.3 }); for (let i = 0; i <= n; i++) { const u = x - l / 2 + 8 + i * p; K.box(0.26, 4.6, 0.26, u, y + 3.1, e, '#59605a', { edge: 0 }); if (i < n) K.box(0.18, Math.hypot(p, 4.6), 0.18, u + p / 2, y + 3.1, e, '#59605a', { rz: Math.atan2(p, 4.6) * (i < n / 2 ? -1 : 1), edge: 0 }); } }
        for (const u of [-0.29, 0, 0.29]) { const px = x + u * l; S.block(px, -14, z, 4.2, y + 12.6, w * 0.86, HUE.stone, { edge: 0.4 }); K.frus(7.4, w + 2.4, 4.6, w, 3.4, px, -3.2, z, HUE.old, { edge: 0.3 }); }
      }; span(B[0].x, B[0].z, B[0].l, B[0].w, B[0].y, [-1, 1]); span(B[1].x, B[1].z, B[1].l, B[1].w, B[1].y, [-1]); span(B[2].x, B[2].z, B[2].l, B[2].w, B[2].y, [1]);
      S.block(-1040, 11.4, 692, 184, 0.6, 5.2, '#33363a', { edge: 0 }); // the dark strip between the two decks: driven over like the rest
      // Guard rails that open towards the road, so that you slide onto the bridge and not into the end of its kerb.
      const rail = (x1, z1, x2, z2) => { const l = Math.hypot(x2 - x1, z2 - z1), r = Math.atan2(x2 - x1, z2 - z1), n = Math.round(l / 2.5), P = Array.from({ length: n + 1 }, (_, i) => { const x = lerp(x1, x2, i / n), z = lerp(z1, z2, i / n); return [x, S.gy(x, z), z]; }); P.forEach(([x, y, z], i) => { K.box(0.13, 1.5, 0.16, x, y + 0.2, z, '#5b5f59', { ry: r, edge: 0 }); K.box(0.2, 0.12, 0.05, x, y + 0.78, z, i % 2 ? '#d8d2bf' : '#b8452e', { ry: r, edge: 0 }); if (!i) return; const [a, b, c] = P[i - 1], m = [(a + x) / 2, (b + y) / 2, (c + z) / 2], t = Math.hypot(x - a, z - c); for (const u of [0.56, 0.74]) K.box(0.1, 0.13, t + 0.08, m[0], m[1] + u, m[2], '#8b9089', { ry: r, rx: -Math.atan2(y - b, t), edge: 0.25 }); S.wall(m[0], m[1] - 0.8, m[2], 0.3, 1.75, t + 0.1, r); }); };
      for (const [b, sides] of [[B[0], [-1, 1]], [B[1], [-1]], [B[2], [1]]]) for (const s of sides) for (const e of [-1, 1]) { const x = b.x + e * b.l / 2, z = b.z + s * (b.w / 2 - RAIL.w / 2); rail(x, z, x + e * 21, z + s * 4.2); K.box(0.12, 1.2, RAIL.w + 0.1, x + e * 0.07, b.y + 0.6, z, '#c79a2a', { edge: 0 }); for (const q of [0.25, 0.65, 1.05]) K.box(0.14, 0.17, RAIL.w + 0.12, x + e * 0.07, b.y + q, z, '#1f1f1d', { rx: 0.5, edge: 0 }); }
      S.done(G, { panel: 5 });
    },
    // ---- Quotient: a town with nothing left over ----
    G => {
      const S = new Post(1300, 30, -500, FOE, 14), K = S.k, R = S.R, sp = SPOT.town = { relays: [], towers: [], posts: [], tanks: [], pillar: null }, near = (x, z) => LAND.near[Math.round((S.z + z + HALF) / CELL) * GV + Math.round((S.x + x + HALF) / CELL)], spots = [];
      for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) { const x = i * 30 + (R() - 0.5) * 9 + (j % 2) * 7, z = j * 28 + (R() - 0.5) * 7, r = Math.hypot(x, z); if (r > 158 || r < 34 || near(x, z) < 15) continue; if (R() < 0.32) { spots.push([x, z]); continue; } const w = 9 + R() * 5, d = 8 + R() * 4; const rot = (R() * 4 | 0) * Math.PI / 2 + (R() - 0.5) * 0.2, h = R(); S.ruin(x, z, w, d, R() < 0.4 ? 1 : R() < 0.75 ? 2 : 3, rot, h < 0.36 ? 0.1 : clamp(0.1 + 0.85 * h, 0, 1)); if (R() < 0.6) for (const [u, v, l, r] of [[w / 2 + 3.2, 0, d + 3, 0], [-1.5, d / 2 + 3.4, w - 1, Math.PI / 2]]) { const c = S.turn(x, z, rot, u, v); if (near(c[0], c[1]) > 14 && Math.hypot(c[0], c[1]) > 30) S.block(c[0], 0, c[1], 0.3, 1.2 + 0.8 * R(), l, R() < 0.5 ? HUE.plaster : '#a08a6a', { ry: rot + r, edge: 0.3 }); } } /* a yard wall for some */
      // The square: the sign the town is named after.
      S.block(0, 0, -20, 9, 1, 9, HUE.stone); S.block(0, 1, -20, 13, 1.7, 2.2, HUE.stone); K.ball(1.5, 0, 5.4, -20, HUE.stone, { detail: 2, edge: 0 }); K.ball(1.5, 0, -0.4, -20, HUE.stone, { detail: 2, edge: 0 }); K.cyl(0.18, 0.18, 2, 6, 0, 3.4, -20, HUE.rust, { edge: 0 });
      { const x = -104, z = -84; for (const [u, v] of [[3, 3], [-3, 3], [-3, -3], [3, -3]]) S.block(x + u, 0, z + v, 0.6, 15, 0.6, HUE.steel); K.cyl(5, 5, 5.4, 14, x, 17.6, z, '#7c6a55', { edge: 0.4 }); K.cyl(5.3, 0.3, 2.4, 14, x, 21.5, z, HUE.rust, { edge: 0.3 }); S.wall(x, 15, z, 9, 5.6, 9); } // the water tower
      spots.sort((a, b) => Math.hypot(...a) - Math.hypot(...b)); const W = ([x, z]) => [S.x + x, S.y, S.z + z]; for (const i of [1, Math.floor(spots.length * 0.45), Math.floor(spots.length * 0.8)]) sp.relays.push(W(spots[i])); for (const q of spots) if (!sp.relays.some(r => Math.hypot(r[0] - S.x - q[0], r[2] - S.z - q[1]) < 3)) sp.posts.push([S.x + q[0], S.z + q[1]]);
      for (const [x, z] of [[-70, 14], [62, -44], [18, 62]]) sp.towers.push(S.watch(x, z, 8)); sp.tanks = [[1330, -512], [1268, -470]];
      for (const [k, s, side, r] of [['tank', 600, 3, 0.7], ['truck', 640, -5, 2.4], ['truck', 690, 4, 0.2], ['tank', 720, -4, 1.9]]) { const p = onTrack('town', s, side); S.wreck(k, p.x - S.x, p.z - S.z, p.yaw + r, p.y - S.y); } for (const [x, z, r] of [[40, 30, 0.4], [58, 60, 1.4], [-34, 40, 2]]) S.wreck(R() < 0.5 ? 'truck' : 'tank', x, z, r); for (let i = 0; i < 7; i++) { const p = onTrack('town', 604 + i * 0.2, -9 + i * 3); S.trap(p.x - S.x, p.z - S.z, p.y - S.y); } for (const [s, side] of [[655, 8], [705, -8], [745, 8]]) { const p = onTrack('town', s, side); S.bags(p.x - S.x, p.z - S.z, 5, p.yaw, 4, p.y - S.y); }
      S.done(G, { edgeK: 0.06, grit: 1.25 });
    },
    // ---- The Number Line: the front, with zero where the road crosses it ----
    G => {
      const S = new Post(890, 0, 330, OWN, 15), R = S.R, P = [[-60, -300], [-24, -236], [-52, -168], [-14, -104], [-44, -40], [-14, 20], [-22, 78], [18, 132], [-4, 200], [36, 262], [22, 330]]; // west of it is ours
      for (let i = 0; i + 1 < P.length; i++) { const [a, b] = P[i], [c, d] = P[i + 1], m = near2(S, (a + c) / 2, (b + d) / 2); if (m > 26) { S.berm(a, b, c, d, 1.7, 1.5, true); const nx = (d - b), nz = -(c - a), l = Math.hypot(nx, nz); for (const q of [0.25, 0.75]) { const x = lerp(a, c, q) - nx / l * 4, z = lerp(b, d, q) - nz / l * 4; S.bags(x, z, 4, Math.atan2(nx, nz), 4, S.gy(x, z) - 0.1); } } }
      [[-3, 1], [-2, 3], [-1, 4], [1, 7], [2, 8], [3, 9]].forEach(([n, i]) => { const [x, z] = P[i], y = S.gy(x - 12, z) - 0.3; S.bunker(x - 12, z, 7, 5, Math.PI / 2, y); S.sign(G, n < 0 ? '−' + -n : '+' + n, x - 14, y + 4.4, z + 6, 2.4, 1.8, -Math.PI / 2, '#d9d4c2', '#23261f'); }); { const p = onTrack('front', 470, 11); S.sign(G, '0', p.x - S.x, p.y + 3.4, p.z - S.z, 2.6, 2.6, p.yaw + Math.PI, '#d9d4c2', '#23261f'); }
      for (let i = 0; i < 46; i++) { const z = -290 + i * 13.6 + (R() - 0.5) * 7, x = 34 + 22 * R() + 0.1 * z; if (near2(S, x, z) > 11) S.trap(x, z, S.gy(x, z)); }
      for (const [k, x, z, r] of [['tank', 74, -210, 1.1], ['tank', 110, -60, 2.2], ['truck', 96, 40, 0.3], ['tank', 150, 96, 1.8], ['jet', 190, -150, 0.6], ['tank', 128, 226, 2.9], ['tank', -90, -120, 0.4], ['truck', -120, 90, 1.2], ['tank', 230, 120, 2.4], ['truck', 260, 200, 0.9]]) if (near2(S, x, z) > 8) S.wreck(k, x, z, r, S.gy(x, z) - 0.15);
      for (const [x, z] of [[-80, -60], [-84, 30], [-70, 190]]) S.net(x, z, 14, 11, 4, S.gy(x, z)); for (const [x, z] of [[-118, -42], [-110, -51]]) S.tent(x, z, 7, 13, 0.81, HUE.cloth, S.gy(x, z)); /* beside the road, 13 m from its middle */ S.done(G);
    },
    // ---- More of the war: along the desert road, at the river, on the beach ----
    G => {
      const S = new Post(0, 0, 0, FOE, 16), R = S.R; for (const [k, id, s, side, r] of [['tank', 'front', 1010, 14, 0.6], ['tank', 'front', 1120, -16, 2.1], ['truck', 'front', 1150, 12, 0.2], ['tank', 'front', 1260, 20, 1.3], ['jet', 'front', 1330, -40, 2.6], ['truck', 'front', 1390, -12.5, 3], ['tank', 'zero', 900, 15, 0.4], ['truck', 'zero', 560, -8, 1], ['tank', 'zero', 420, 14, 2.5], ['truck', 'root', 1370, 7, 0.4], ['tank', 'root', 1450, -8, 2.6], ['truck', 'log', 760, 8, 0.4]]) { const p = onTrack(id, s, side); S.wreck(k, p.x, p.z, p.yaw + r, heightAt(p.x, p.z) - 0.12); }
      for (let i = 0; i < 62; i++) { const x = -260 + i * 17 + R() * 6; let z = 2700; while (heightAt(x, z) > 1.1 && z < 3300) z += 4; S.trap(x, z - 8 + R() * 14, heightAt(x, z) - 0.3); } // the beach
      for (const [x, z, r] of [[90, 0, 0.1], [300, 0, -0.2], [470, 0, 0.3]]) { let q = 2700; while (heightAt(x, q) > 0.5 && q < 3300) q += 3; const y = heightAt(x, q + 6); S.k.at(x, y, q + 6, k => { k.box(7, 0.4, 16, 0, 0.5, 0, '#4d5148', { edge: 0.4 }); for (const s of [-1, 1]) k.box(0.4, 2.8, 16, s * 3.4, 1.8, 0, '#565a50', { edge: 0.5 }); k.box(7, 3.2, 2.6, 0, 2, 6.8, '#565a50', { edge: 0.5 }); k.box(6.4, 0.3, 4.6, 0, 0.9, -9.8, '#4d5148', { rx: -0.2, edge: 0.4 }); }, { ry: r }); for (const s of [-1, 1]) { const p = S.turn(x, q + 6, r, s * 3.4, 0); addBox(p[0], p[1], y, y + 3.2, 0.5, 16, r); } } // landing boats, beached
      S.done(G); AIR.war = [[900, 330, 330], [1660, 850, 300], [1330, -480, 240], [2650, 1000, 400], [-1345, 1020, 150], [380, 2820, 260]];
      for (const [x, z, w, h, d, f] of [[1240, -545, 9, 260, 0.9, 0.6], [1385, -455, 7, 190, 0.75, 0], [960, 300, 5, 120, 0.8, 0.4], [1118, 446, 5, 130, 0.9, 0.5], [2985, 1170, 11, 330, 1, 0.7], [2420, 830, 7, 210, 0.85, 0.3], [-1366, 1052, 4.5, 110, 0.7, 0.3], [330, 2806, 6, 160, 0.8, 0.4], [1700, 905, 6, 170, 0.95, 0.4]]) AIR.column(x, heightAt(x, z), z, w, h, d, f);
    },
    // ---- Zero Field ----
    G => {
      const S = new Post(2700, 22, 1000, FOE, 17), K = S.k, sp = SPOT.zero = { spires: [], towers: [], posts: [], pillar: null }; for (let i = 0; i < 4; i++) S.shelter(-248 + i * 50, -164, 23, 30, 9.5, 0, '#7c776c'); S.hangar(62, -168, 56, 44, 16, 0);
      { const x = 128, z = -170; S.block(x, 0, z, 22, 6, 15, HUE.old); S.block(x, 6, z, 7.4, 17, 7.4, '#5d564d'); K.frus(8.4, 8.4, 12.6, 12.6, 2.2, x, 23, z, HUE.old, { edge: 0.5 }); K.frus(11.6, 11.6, 13.4, 13.4, 3, x, 25.2, z, '#241012', { edge: 0.8 }); K.box(14.4, 0.7, 14.4, x, 28.5, z, HUE.old, { edge: 0.5 }); K.box(12.6, 0.3, 0.2, x, 26.6, z + 6.7, FOE.glow, { glow: 0.8, edge: 0 }); S.wall(x, 23, z, 13, 6, 13); S.mast(x + 16, z, 26); }
      sp.radars = [[2466, 22, 1112], [2890, 22, 880]]; sp.depots = [[2888, 22, 1108], [2924, 22, 1108], [2960, 22, 1108], [2942, 22, 1150]]; sp.jets = [0, 1, 2, 3, 4, 5].map(i => [2466 + i * 44, 22, 902, 0.5]); sp.spires = [[2372, 22, 1088], [3066, 22, 940]]; sp.gate = onTrack('front', 1838, 0); sp.pad = [2700, 22, 1096];
      for (const [a, b, c, d] of [[-416, -110, -416, -78], [-416, -56, -416, 20], [-416, 20, -396, 90], [-396, 90, -372.5, 115.2], [-353.5, 135.5, -340, 150], /* a way out for the road to Sifr */ [170, 72, 340, 72], [340, 72, 340, 190], [170, 190, 340, 190], [170, 72, 170, 100], [170, 150, 170, 190]]) S.berm(a, b, c, d, 2.3, 1.8);
      for (const [x, z, r] of [[-404, -96, -1.57], [-409.5, -40, -1.57], [-300, 108, -2.4], [-120, 74, Math.PI], [90, 74, Math.PI], [350, -40, 1.57]]) { S.bunker(x, z, 7, 5, r); sp.posts.push([2700 + x - Math.sin(r) * 7, 1000 + z - Math.cos(r) * 7]); } for (const [x, z] of [[-408, -122], [-380, 118], [356, -120], [150, 206]]) sp.towers.push(S.watch(x, z, 9)); for (const [x, z] of [[-200, 70], [-160, 96], [-40, 96], [20, 110], [60, 90], [-250, -60], [-60, -60], [120, -60]]) sp.posts.push([2700 + x, 1000 + z]);
      // The middle: a round yard with a zero laid out in it.
      K.cyl(26, 26, 0.14, 36, 0, 0.03, 96, '#6d675c', { edge: 0 }); K.ring(17, 1.5, 40, 6, 0, 0.16, 96, '#b8482f', { rx: Math.PI / 2, s: [1, 1.35, 0.14] }); for (const a of [0.6, 1.9, 3.6, 5.1]) S.nest(Math.sin(a) * 31, 96 + Math.cos(a) * 31, 2.8, a);
      for (const [x, z, w, l, r] of [[-60, 150, 9, 18, 1.57], [-60, 164, 9, 18, 1.57], [60, 154, 9, 18, 1.57]]) S.tent(x, z, w, l, r, '#5b5546'); for (const [x, z, r] of [[-150, 130, 0.2], [-144, 131, 0.1], [200, -60, 1.4]]) S.truck(x, z, r, '#59534a'); S.wreck('jet', 40, -40, 0.9); S.wreck('tank', -330, -30, 0.7); for (let i = 0; i < 16; i++) S.trap(-428 + (i % 2) * 5, -124 + i * 7 > -86 && -124 + i * 7 < -48 ? 30 + i * 6 : -124 + i * 7, 0);
      for (const [x, z] of [[-90, 120], [-88, 123], [100, 130], [103, 131], [101, 134]]) S.crate(x, z, S.R(), 1); S.done(G, { panel: 4 });
    },
    // ---- Log Base Two: drones among the pines ----
    G => {
      const S = new Post(-1900, 58, -900, FOE, 18), K = S.k, sp = SPOT.log = { pillar: null }; sp.launchers = [[-1936, 58, -934], [-1950, 58, -900], [-1936, 58, -866]]; sp.towers = [S.watch(72, -26, 9), S.watch(-20, 74, 9), S.watch(-30, -78, 9)]; sp.posts = [[-1880, -930], [-1874, -876], [-1910, -900], [-1920, -846], [-1960, -880], [-1964, -920], [-1900, -960]];
      for (const [x, z, r] of [[30, -40, 0], [44, -40, 0], [22, 42, Math.PI], [36, 42, Math.PI]]) S.tent(x, z, 8, 15, r, '#545540'); S.box40(-4, 0, -34, 0.1, '#5b5a4c'); S.box40(-4, 0, 34, -0.1, '#4d5148'); S.box40(-12, 0, 36, 0.05, '#5d5046'); S.mast(6, -56, 27); S.mast(12, 58, 21); S.radome(-6, 0, 4.4); S.bunker(82, 14, 7, 5, 1.57); S.nest(80, -12, 2.8, 1.57); S.berm(92, -60, 92, -16, 2.1); S.berm(92, 18, 92, 62, 2.1);
      for (const [x, z, r] of [[-76, 32, 0.3], [56, 78, 1.2], [60, -78, -0.4]]) for (let j = 0; j < 4; j++) for (let i = 0; i < 6 - j; i++) K.at(x, 0, z, k => k.cyl(0.42, 0.42, 8, 8, (i - (5 - j) / 2) * 0.88, 0.42 + j * 0.76, (S.R() - 0.5) * 0.7, j % 2 ? '#6a5138' : '#5c4732', { ax: 'z', edge: 0 }), { ry: r }); for (const [x, z, r] of [[-76, 32, 0.3], [56, 78, 1.2], [60, -78, -0.4]]) S.wall(x, 0, z, 5.2, 3, 8, r); // logs, in piles
      S.net(-38, -34, 12, 12, 4.6); S.net(-38, 34, 12, 12, 4.6); S.truck(54, 4, 1.4, '#59534a'); for (const [x, z] of [[20, -10], [22, -12], [16, 14]]) S.crate(x, z, S.R(), 1); S.sign(G, 'log₂ 1 = 0', 88, 4.4, 26, 6, 1.6, 1.57, '#2b2523', '#ff8a70'); S.done(G);
    },
    // ---- Root Camp ----
    G => {
      const S = new Post(-2300, 84, 1700, FOE, 19), sp = SPOT.root = { pillar: null }; for (const [x, z, r] of [[-44, -26, 0.6], [-52, 10, 1.3], [-30, 48, 2.3], [14, 58, 3.0], [46, 34, -2.0], [-14, -52, 0.2]]) S.hut(x, z, 8, 6, r); sp.relays = [[-2300, 84, 1700], [-2338, 84, 1732], [-2272, 84, 1668]]; sp.towers = [S.watch(58, -22, 8), S.watch(-66, -46, 8), S.watch(-4, 78, 8)]; sp.posts = [[-2290, 1690], [-2320, 1712], [-2264, 1690], [-2336, 1690], [-2306, 1740], [-2280, 1732], [-2320, 1664]];
      S.net(0, 0, 13, 13, 4.8); S.net(-38, 32, 11, 11, 4.8); S.net(28, -32, 11, 11, 4.8); S.bunker(64, -8, 6, 4.6, 1.2); S.nest(50, -30, 2.6, 1.4); S.nest(-20, 24, 2.6, -1); S.mast(-20, -10, 24); S.box40(24, 0, 12, 0.7, '#4d5148'); S.truck(40, -8, 1.9, '#545540'); for (const [x, z] of [[-10, 14], [-12, 16], [16, 18], [32, 50], [-40, -8]]) S.crate(x, z, S.R() * 3, 1); S.sign(G, '√ 2 = 1.4142…', 60, 3.6, 8, 6, 1.5, 1.4, '#2b2523', '#ff8a70'); S.done(G, { edgeK: 0.06 });
      AIR.column(-2296, 84.2, 1719, 1.6, 46, 0.35, 0.3);
    },
    // ---- Summit Array ----
    G => {
      const S = new Post(344, 634, -3152, FOE, 20), K = S.k, sp = SPOT.summit = { pillar: null }; S.block(0, 0, -34, 44, 5, 13, HUE.old); S.block(14, 5, -34, 12, 4, 11, '#5d564d'); S.radome(-34, -22, 7.4); /* off to the side: in the middle it hid two radars from everyone who came from the west */ S.radome(-20, 30, 5.2); S.mast(24, -14, 30); S.mast(-6, -22, 22); sp.radars = [[344, 634, -3128], [372, 634, -3142], [326, 634, -3154]]; sp.spires = [[386, 634, -3168], [304, 634, -3114]]; sp.posts = [[340, -3140], [356, -3150], [330, -3130], [366, -3126], [318, -3160]]; sp.pad = [386, 634, -3126];
      K.cyl(9, 9, 0.14, 24, 42, 0.03, 26, '#6d675c', { edge: 0 }); S.bunker(-8, 50, 7, 5, 0); S.nest(34, 44, 2.6, 0.4); for (let i = 0; i < 6; i++) K.box(2.8, 1.4, 0.2, -16 + i * 5.4, 3, -27.4, '#241012', { edge: 0.4 }); for (const [x, z] of [[12, -8], [14, -10], [-24, -14]]) S.crate(x, z, S.R(), 1); S.done(G, { panel: 4 });
    },
    // ---- Delta Guns ----
    G => {
      const S = new Post(-1160, 17, 2820, FOE, 21), sp = SPOT.delta = { pillar: null, guns: [[-1196, 17.4, 2846], [-1160, 17.4, 2862], [-1124, 17.4, 2846]], radars: [[-1160, 17, 2796]], posts: [[-1170, 2810], [-1146, 2816], [-1184, 2822], [-1130, 2806], [-1160, 2784]] }; for (const [x, , z] of sp.guns) { S.k.cyl(8.4, 8.4, 0.5, 20, x - S.x, 0.15, z - S.z, HUE.stone, { edge: 0.3 }); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.35; if (Math.cos(a) < -0.72) continue; S.block(x - S.x + Math.sin(a) * 9, 0, z - S.z + Math.cos(a) * 9, 5.6, 1.5, 1.2, HUE.stone, { ry: a, edge: 0.3 }); } }
      S.bunker(-18, -14, 9, 6, 0.2); S.bunker(20, -12, 9, 6, -0.2); sp.towers = [S.watch(-44, -14, 9), S.watch(44, -20, 9)]; S.berm(-40, 6, -52, 36, 2); S.berm(40, 6, 52, 36, 2); S.box40(0, 0, -44, 1.57, '#4d5148'); S.tent(-24, -38, 8, 14, 0.3, '#545540'); for (const [x, z, l] of [[108, -48, 5.2], [94, -36, 4.4], [82, -44, 5.2], [68, -28, 5.2], [58, -40, 4.4], [70, -8, 5.2]]) S.bags(x, z, l, -1.1 + (S.R() - 0.5) * 0.5, 5, S.gy(x, z) - 0.12); /* cover on the way up from the beach */ S.done(G, { panel: 4 });
    },
    // ---- The Euler: our ship, head to the east ----
    G => {
      const S = new Post(-60, 0, 3560, OWN, 22), Q = Math.PI / 2, D = 15, grey = '#6d767c', deck = '#3c4044', W = (a, b) => S.turn(0, 0, Q, a, b), sp = SPOT.euler = { deck: D, start: [...W(3, -62), Q], pad: W(8, -96) }; // built facing +z and turned; its right-hand side is -x
      S.k.at(0, 0, 0, k => {
        hullOf(k, [[-124, 12, 11, 13.8], [-116, 15, 14, 13.8], [-40, 17, 16, 13.8], [40, 17, 16, 13.8], [86, 13.5, 10, 13.8], [112, 8.5, 4, 14], [128, 2.6, 0.5, 14.2]], 7, grey, { edge: 0.5 });
        k.slab([[-19, -125], [19, -125], [21.5, -96], [25, -60], [25, 24], [18, 92], [11, 124], [-11, 124], [-16, 96], [-22, 60], [-22, -100]], 1.2, 0, D - 0.6, 0, deck, { edge: 0.6 });
        for (const [x, z, w, d] of [[-11, -34, 13, 15], [-11, 58, 13, 15]]) k.box(w, 0.06, d, x, D + 0.02, z, '#4b5054', { edge: 0.8 }); // the lifts
        for (const x of [2.1, 3.9]) k.box(0.14, 0.05, 176, x, D + 0.03, 34, '#c9c9bf', { edge: 0 }); for (let i = 0; i < 15; i++) k.box(0.5, 0.05, 5, 3, D + 0.03, -48 + i * 12, '#d49a24', { edge: 0 }); k.box(0.3, 0.05, 236, 15, D + 0.03, -4, '#c9c9bf', { edge: 0 }); k.box(0.3, 0.05, 236, -4.6, D + 0.03, -4, '#c9c9bf', { edge: 0 }); for (let i = 0; i < 4; i++) k.box(24, 0.1, 0.12, 5, D + 0.06, -100 + i * 11, '#20211f', { edge: 0 }); k.box(9, 1.9, 0.3, 3, D + 0.72, -74, '#55595c', { rx: -0.5, edge: 0.4 });
        for (const [x, z] of [[-20, -112], [20, -108], [-15, 104], [17, 88]]) { k.cyl(1.2, 1, 1.3, 8, x, D + 0.2, z, '#5a6267', { edge: 0.4 }); k.box(0.9, 0.9, 1.6, x, D + 1.3, z, HUE.white, { edge: 0.4 }); k.cyl(0.14, 0.12, 2, 6, x, D + 1.4, z + 1.6, '#2b2b2a', { ax: 'z', edge: 0 }); } for (const s of [-1, 1]) for (let i = 0; i < 9; i++) k.box(0.2, 2.4, 6, s * 16.9, 8.4, -92 + i * 18, '#2a3034', { edge: 0.3 });
      }, { ry: Q });
      const B = (a, b, w, h, d, y, o) => { const p = W(a, b); return addBox(S.x + p[0], S.z + p[1], y, y + h, w, d, Q, o); }; B(1, -34, 46, 1.6, 182, D - 1.6, { ref: null }).cat = true; B(0, 90, 32, 1.6, 68, D - 1.6).cat = true; B(0, -10, 32, 20, 226, -7); B(0, 112, 12, 20, 26, -7);
      for (const [id, s] of [['e', -112], ['2.718', 100]]) { const p = W(3, s); decal(G, S.x + p[0], D, S.z + p[1], id === 'e' ? 16 : 18, id === 'e' ? 16 : 8, Q + (id === 'e' ? 0 : Math.PI), (g, w, h) => { g.fillStyle = '#c9c9bf'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = (id === 'e' ? 'italic 800 ' : '800 ') + h * 0.9 + 'px ' + (id === 'e' ? MATH_FONT : UI_FONT); g.fillText(id, w / 2, h / 2, w * 0.96); }, 256); }
      const park = L => L.map(([a, b, r]) => { const p = W(a, b); return [p[0], p[1], Q + r, D]; }); S.row(G, () => MODEL.jet(0x2b6fd6), park([[19, -92, -1.1], [19, -78, -1.1], [19, -64, -1.1], [20, -50, -1.1], [20, -36, -1.1], [-14, -92, 1.2]]), 1.9, [3, 3, 13]); S.row(G, () => MODEL.gunship(0x2b6fd6), park([[-14, -62, 0.4], [19, 24, -0.6]]), 1.6, [3, 2.4, 9]); S.row(G, () => MODEL.tower(0x2b6fd6), park([[-17, 12, 0]]), 0, [[0, 0, 0, 7, 15, 34.8], [0, 0, -10, 5, 17, 9]], 3); /* the island: bridge, funnel, mast and radar */ S.done(G, { panel: 5, metal: 0.1, rough: 0.68, grit: 0.42 });
      const own = L => L.map(([a, b, r]) => { const p = W(a, b); return [p[0], p[1], Q + r, 0]; }); S.row(G, () => MODEL.frigate(true), own([[-175, -190, 0.05], [190, 250, -0.06]]), 0, HULLS.frigate.H);
      // For the water: what it has to mirror, shade and foam around. [across, along, half width, half length, bottom, top, how much the bow narrows, how light]
      WORLD.hulls = []; const H = (a, b, L) => { const p = W(a, b); for (const [u, v, hw, hl, y0, y1, taper, tone] of L) { const c = S.turn(p[0], p[1], Q, u, v); WORLD.hulls.push({ x: S.x + c[0], z: S.z + c[1], yaw: Q, hw, hl, y0, y1, taper, tone }); } }; H(0, 0, [[0, 2, 17, 126, -7, 13.8, 0.8, 0.15], [1, -4, 22, 122, 13.6, 15, 0.5, 0.05], [-17, 11, 3.6, 17, 15, 28, 0, 0.15]]); for (const [a, b] of [[-175, -190], [190, 250]]) H(a, b, [[0, 0, 6, 46, -3, 5.4, 0.9, 0.13], [0, 11.5, 4.8, 6, 5, 14, 0, 0.13], [0, -13, 4.6, 12, 4, 10.6, 0, 0.13]]);
    },
  );
}
/** Metres from the nearest road at a point of a place. */
function near2(S, x, z) { return LAND.near[clamp(Math.round((S.z + z + HALF) / CELL), 0, GN) * GV + clamp(Math.round((S.x + x + HALF) / CELL), 0, GN)]; }
