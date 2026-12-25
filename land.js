// PROTOTYPE - NOT FOR PRODUCTION
// Question: Is learning five very different vehicles through graded exams in one big neon world, then fighting on foot, fun for a whole rank?
// Date: 2026-12-24
// The land: 8 km by 8 km as a table of heights, the caves as a distance field, and every question the game asks of
// them (how high is the ground here, is this point inside rock). The island's shape is here; the other map's is in maps.js.
'use strict';

const WS = 8192, HALF = WS / 2, CELL = 8, GN = WS / CELL, GV = GN + 1; // the height table: a point every 8 m
const HGT = new Float32Array(GV * GV);

// Where things are. y: the height a place is levelled to; r0: level out to here; r1: back to the hills by here.
const PLACES = MAP.field ? FIELD.places : {
  academy: { name: 'THE ACADEMY', x: 0, z: 0, y: 24, r0: 650, r1: 900, col: '#19e3ff' },
  city: { name: 'SIGMA CITY', x: 1700, z: -1700, y: 24, r0: 930, r1: 1180, col: '#ff2bd6' },
  dock: { name: 'THE DOCKS', x: -1070, z: 160, y: 5, r0: 80, r1: 200, col: '#19e3ff' },
  outpost: { name: 'OUTPOST GAMMA', x: 250, z: -1450, y: 40, r0: 115, r1: 230, col: '#ff4b3e', foe: true },
  fort: { name: 'FORT DELTA', x: 2500, z: 2350, y: 32, r0: 190, r1: 330, col: '#ff4b3e', foe: true },
  rig: { name: 'THE RIG', x: -2300, z: 1500, y: 14, r0: 0, r1: 0, col: '#ff4b3e', foe: true },
  array: { name: 'OMEGA ARRAY', x: -190, z: -3080, y: 408, r0: 75, r1: 210, col: '#ff4b3e', foe: true },
  citadel: { name: 'NULL CITADEL', x: 3000, z: -3050, y: 48, r0: 320, r1: 350, col: '#ff4b3e', foe: true },
  hollow: { name: 'HOLLOW MOUNTAIN', x: -520, z: -2110, y: 40, r0: 46, r1: 130, col: '#ff4b3e', foe: true },
  burrow: { name: 'THE BURROW', x: 2915, z: 1450, y: 32, r0: 36, r1: 110, col: '#ff4b3e', foe: true },
  atoll: { name: 'PI ATOLL', x: -2300, z: -700, y: 0, r0: 0, r1: 0, col: '#ffb020' },
  bell: { name: 'THE BELL CURVE', x: 1180, z: -3330, y: 0, r0: 0, r1: 0, col: '#ffb020' },
  spiral: { name: 'GOLDEN SPIRAL', x: -250, z: 2450, y: 0, r0: 0, r1: 0, col: '#ffb020' },
  canyon: { name: 'SINE CANYON', x: 2500, z: -150, y: 0, r0: 0, r1: 0, col: '#ffb020' },
};
const CITY = MAP.field ? { x: 90000, z: 90000, pitch: 140, n: 0, street: 13 } : { x: 1700, z: -1700, pitch: 140, n: 9, street: 13 }; // blocks 140 m apart, streets 26 m wide; only the island has one
CITY.half = CITY.pitch * CITY.n / 2;

const ROADS = MAP.field ? FIELD.roads : [ // centre lines, smoothed into curves below; the first is a loop
  { id: 'loop', loop: true, pts: [[-420, -60], [-400, -330], [-150, -470], [150, -420], [400, -480], [560, -270], [470, -20], [250, 70], [0, 130], [-250, 90]] },
  { id: 'dock', pts: [[-420, -60], [-640, 20], [-860, 130], [-1040, 160]] },
  { id: 'city', pts: [[560, -270], [690, -560], [790, -940], [920, -1170], [1070, -1210]] },
  { id: 'fort', pts: [[470, -20], [600, 80], [620, 470], [900, 900], [1500, 1350], [2050, 1900], [2330, 2230]] },
  { id: 'cave', pts: [[-400, -330], [-480, -800], [-380, -1300], [-560, -1750], [-520, -2090]] },
  { id: 'gamma', pts: [[-380, -1300], [-70, -1400], [160, -1440]] },
  { id: 'burrow', pts: [[2050, 1900], [2450, 1620], [2880, 1450]] },
  { id: 'citadel', pts: [[2330, -2330], [2540, -2560], [2770, -2820]] },
];
function curve(pts, loop, step) { // Catmull-Rom through the points, a sample about every `step` metres
  const out = [], n = pts.length, at = i => (loop ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)]);
  for (let i = 0; i < (loop ? n : n - 1); i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), k = Math.max(2, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
    for (let j = 0; j < k; j++) { const t = j / k, t2 = t * t, t3 = t2 * t, f = q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3); out.push({ x: f(0), z: f(1) }); }
  }
  if (!loop) out.push({ x: pts[n - 1][0], z: pts[n - 1][1] });
  let s = 0; out.forEach((p, i) => { const q = out[i + 1] || (loop ? out[0] : out[i - 1]), sg = out[i + 1] || loop ? 1 : -1; p.s = s; const dx = (q.x - p.x) * sg, dz = (q.z - p.z) * sg, l = Math.hypot(dx, dz) || 1; p.tx = dx / l; p.tz = dz / l; s += l; });
  out.len = s; return out;
}
const ROAD = {}; for (const r of ROADS) ROAD[r.id] = curve(r.pts, r.loop, 4);
const GOLD = Math.log((1 + Math.sqrt(5)) / 2) / (Math.PI / 2); // how fast a golden spiral opens, a radian
const canyonZ = x => -150 + 230 * Math.sin((x - 1300) / 300); // the canyon really is a sine wave

// ---- Caves: a distance field --------------------------------------------------------------------------
// A cave is a few capsules (tunnels) and ellipsoids (halls) blended into one distance: negative inside the
// open space, positive in rock. The same field draws the walls and stops whoever walks into them.
class Cave {
  constructor(d) {
    Object.assign(this, d); let x0 = 9e9, x1 = -9e9, z0 = 9e9, z1 = -9e9, y0 = 9e9, y1 = -9e9;
    for (const p of this.parts) { const r = (p.rx || p.r) + 4, ry = (p.ry || p.r) + 4, rz = (p.rz || p.r) + 4; for (const q of p.b ? [p.a, p.b] : [p.a]) { x0 = Math.min(x0, q[0] - r); x1 = Math.max(x1, q[0] + r); z0 = Math.min(z0, q[2] - rz); z1 = Math.max(z1, q[2] + rz); y0 = Math.min(y0, q[1] - ry); y1 = Math.max(y1, q[1] + ry); } }
    Object.assign(this, { x0, x1, z0, z1, y0, y1 });
  }
  has(x, z) { return x > this.x0 && x < this.x1 && z > this.z0 && z < this.z1; }
  /** The floor's height here: each part's own floor, weighted by how near the part is. */
  floor(x, z) {
    let w = 0, s = 0;
    for (const p of this.parts) {
      let d, f;
      if (p.b) { const ax = p.b[0] - p.a[0], az = p.b[2] - p.a[2], t = clamp(((x - p.a[0]) * ax + (z - p.a[2]) * az) / (ax * ax + az * az || 1), 0, 1); d = Math.hypot(x - p.a[0] - ax * t, z - p.a[2] - az * t) - p.r; f = lerp(p.a[1], p.b[1], t) - p.r * 0.5; }
      else { d = (Math.hypot((x - p.a[0]) / p.rx, (z - p.a[2]) / p.rz) - 1) * Math.min(p.rx, p.rz); f = p.a[1] - p.ry * 0.42; }
      const k = Math.exp(-Math.max(d + 3, 0) * 0.32) + 1e-9; w += k; s += f * k;
    }
    return s / w;
  }
  /** Distance to the rock (negative: open space). */
  sdf(x, y, z) {
    let d = 1e9;
    for (const p of this.parts) {
      let q;
      if (p.b) { const ax = p.b[0] - p.a[0], ay = p.b[1] - p.a[1], az = p.b[2] - p.a[2], px = x - p.a[0], py = y - p.a[1], pz = z - p.a[2], t = clamp((px * ax + py * ay + pz * az) / (ax * ax + ay * ay + az * az || 1), 0, 1); q = Math.hypot(px - ax * t, py - ay * t, pz - az * t) - p.r; }
      else { const u = (x - p.a[0]) / p.rx, v = (y - p.a[1]) / p.ry, w = (z - p.a[2]) / p.rz, l = Math.hypot(u, v, w); q = (l - 1) * Math.min(p.rx, p.ry, p.rz) * (l > 0.01 ? 1 : 1); }
      const h = clamp(0.5 + 0.5 * (d - q) / 5, 0, 1); d = lerp(d, q, h) - 5 * h * (1 - h); // a smooth union, 5 m wide
    }
    if (Math.abs(d) < 6) { const m = this.mouth, calm = smooth(18, 60, Math.hypot(x - m[0], z - m[2])); d += n3(x / 11, y / 9, z / 11) * 1.9 * calm + n3(x / 4.3, y / 4, z / 4.3) * 0.5 * calm; }
    return d;
  }
}
const CAVES = MAP.field ? [] : [
  // A tunnel has to end inside its hall, not at the edge of it: the walls between them are solid rock.
  new Cave({
    id: 'hollow', name: 'HOLLOW MOUNTAIN', mouth: [-520, 44.5, -2150], dir: [0, -1], // the mouth faces south
    parts: [
      { a: [-520, 44.5, -2095], b: [-520, 42.5, -2240], r: 9 }, { a: [-500, 42, -2335], rx: 40, ry: 19, rz: 36 },
      { a: [-520, 42.5, -2240], b: [-505, 41, -2320], r: 8.5 }, { a: [-480, 38, -2350], b: [-346, 26, -2459], r: 7.5 },
      { a: [-330, 29, -2470], rx: 34, ry: 17, rz: 32 }, { a: [-525, 38, -2350], b: [-663, 28, -2461], r: 7.5 },
      { a: [-680, 31, -2475], rx: 36, ry: 18, rz: 33 }, { a: [-345, 25, -2490], b: [-455, 17, -2585], r: 7.5 },
      { a: [-665, 27, -2495], b: [-550, 17, -2590], r: 7.5 }, { a: [-500, 24, -2620], rx: 66, ry: 34, rz: 56 },
    ],
    halls: { primes: [-500, -2335], fibonacci: [-330, -2470], euler: [-680, -2475], core: [-500, -2620] },
  }),
  new Cave({
    id: 'burrow', name: 'THE BURROW', mouth: [2948, 36, 1450], dir: [1, 0],
    parts: [
      { a: [2895, 36, 1450], b: [3042, 33, 1443], r: 8 }, { a: [3062, 34, 1440], rx: 31, ry: 14, rz: 27 },
      { a: [3075, 31, 1430], b: [3168, 25, 1378], r: 7 }, { a: [3185, 27, 1372], rx: 32, ry: 15, rz: 28 },
      { a: [3080, 31, 1455], b: [3200, 21, 1525], r: 7 }, { a: [3190, 25, 1400], b: [3220, 21, 1504], r: 7 }, { a: [3225, 25, 1528], rx: 42, ry: 21, rz: 38 },
    ],
    halls: { gate: [3062, 1440], store: [3185, 1372], core: [3225, 1528] },
  }),
];
const caveOf = (x, z) => { for (const c of CAVES) if (c.has(x, z)) return c; return null; };

// ---- Building the height table ----------------------------------------------------------------------------
const inland = (x, z) => Math.min(x + 1150 + 230 * n2(z / 900, 3.3) + 70 * n2(z / 260, 9.1), 3860 - x + 160 * n2(z / 700, 21), 3860 - z + 160 * n2(x / 700, 33), z + 3960 + 130 * n2(x / 700, 47)); // metres from the shore; negative at sea
const ISLETS = Array.from({ length: 7 }, (_, i) => { const a = i * TAU / 7 + 0.3; return { x: -2300 + Math.cos(a) * 430, z: -700 + Math.sin(a) * 430, r: 90 + 40 * Math.sin(i * 2.4), h: 15 + 7 * Math.cos(i * 1.7) }; }).concat([{ x: -3300, z: 300, r: 260, h: 74 }, { x: -1900, z: 2900, r: 200, h: 46 }, { x: -3200, z: -2600, r: 300, h: 92 }, { x: -1750, z: 640, r: 70, h: 12 }]);
const desertAt = (x, z) => smooth(350, 850, z - 180 * n2(x / 600, z / 600)) * smooth(550, 1050, x);
const islet = (x, z, h) => { for (const i of ISLETS) { const d = Math.hypot(x - i.x, z - i.z) / i.r; if (d < 1.6) h = Math.max(h, -38 + (38 + i.h) * smooth(1.6, 0.1, d) + (d < 0.9 ? 6 * fbm(x / 60, z / 60, 2) : 0)); } return h; };
function rawHeight(x, z) {
  if (x < -1720) return islet(x, z, -38); // open sea
  const D = inland(x, z), md = desertAt(x, z);
  let h = 18 + 25 * fbm(x / 1100, z / 1100, 3) + 9 * fbm(x / 260, z / 260, 3) * (1 - md * 0.6) + 1.1 * fbm(x / 48, z / 48, 2);
  if (md > 0) { // dunes, and mesas standing out of them
    const w = (x * 0.82 + z * 0.57) / 118 + 1.25 * fbm(x / 420, z / 420, 2), s = 1 - Math.abs(Math.sin(w * Math.PI));
    h += md * (15 * Math.pow(s, 1.7) + 4); const m = fbm(x / 520 + 31, z / 520 - 12, 3); h += md * (70 * smooth(0.27, 0.34, m) + 8 * smooth(0.36, 0.42, m));
  }
  const dm = Math.hypot(x + 330, (z + 3020) * 1.05), mm = smooth(1330, 180, dm); // Hollow Mountain
  if (mm > 0) h += mm * (150 + 420 * ridge(x / 760 + 2.2, z / 760, 5) * (0.5 + mm * 0.6));
  if (x > 1080 && x < 3900) { // the sine canyon, cut through a long mesa
    const ends = smooth(1100, 1480, x), slope = 230 / 300 * Math.cos((x - 1300) / 300), d = Math.abs(z - canyonZ(x)) / Math.sqrt(1 + slope * slope) + 9 * n2(x / 60, z / 60);
    h += 74 * smooth(470, 210, d) * ends; h = lerp(h, 9 + 1.5 * n2(x / 40, z / 40), smooth(84, 47, d) * smooth(1080, 1300, x));
  }
  const cx = x - 3000, cz = z + 3050, cr = Math.hypot(cx, cz); // the citadel's crater, with a gap on the south-west
  if (cr < 900) { const gap = 1 - smooth(0.17, 0.3, Math.abs(angDiff(Math.atan2(cz, cx), Math.atan2(1, -1)))), rim = 92 * Math.exp(-Math.pow((cr - 430) / 74, 2)) * (1 - gap) * (0.85 + 0.3 * n2(x / 90, z / 90)); h = lerp(h, 48, smooth(900, 520, cr)) + rim; }
  { const c = Math.abs(x + 520), up = -2150 - z + 9 * n2(x / 45, 5); if (c < 430 && z > -2800 && z < -2140) h = lerp(h, Math.max(h, 40 + 74 * smooth(-2, 40, up)), smooth(430, 290, c) * smooth(-2800, -2720, z)); } // the cliff over the first cave
  { const d = Math.hypot(x - 3170, z - 1455); if (d < 270) h = Math.max(h, lerp(h, 96, smooth(252, 212, d + 5 * n2(x / 30, z / 30)))); } // the mesa over the second
  { const u = (x - 1180) / 190, v = (z + 3330) / 82; if (Math.abs(u) < 4 && Math.abs(v) < 4) h += 165 * Math.exp(-0.5 * (u * u + v * v)); } // the Bell Curve: a hill that is a normal distribution
  { const r = Math.hypot(x + 250, z - 2450); if (r < 860 && r > 14) { const t = Math.atan2(z - 2450, x + 250), k = Math.round((Math.log(r / 20) / GOLD - t) / TAU), d = r - 20 * Math.exp(GOLD * (t + TAU * k)); h += 38 * Math.exp(-(d * d) / (26 * 26 + r * 2.2)) * smooth(860, 640, r); } } // a ridge along a golden spiral
  h = lerp(clamp(D * 0.17 - 1.5, -38, 2.5), Math.max(h, 3.2), smooth(-6, 190, D)); // down to the beach, and on under the sea
  return D < 0 ? islet(x, z, h) : h;
}
/** Fills the height table. A generator: it stops now and then so the loading bar can move; run it to its end. */
function* buildHeights() {
  if (MAP.field) yield* FIELD.unpack(HGT, GV); else for (let j = 0; j < GV; j++) { for (let i = 0; i < GV; i++) HGT[j * GV + i] = rawHeight(i * CELL - HALF, j * CELL - HALF); if (j % 40 === 39) yield j / GV; }
  const BR = MAP.field ? FIELD.bridges : [], shoulder = BR.flatMap(b => [-1, 1].map(e => ({ x: b.x + e * (b.l / 2 + 12), z: b.z, y: b.y, r0: 20, r1: 74 }))), deckBy = (p, m) => BR.find(b => Math.abs(p.z - b.z) < 16 && Math.abs(p.x - b.x) < b.l / 2 + m), onDeck = p => deckBy(p, 4);
  for (const [k, p] of Object.entries(PLACES).concat(shoulder.map(s => ['shoulder', s]))) { // level ground for each place
    if (!p.r1) continue; const i0 = Math.max(0, Math.floor((p.x - p.r1 + HALF) / CELL)), i1 = Math.min(GN, Math.ceil((p.x + p.r1 + HALF) / CELL)), j0 = Math.max(0, Math.floor((p.z - p.r1 + HALF) / CELL)), j1 = Math.min(GN, Math.ceil((p.z + p.r1 + HALF) / CELL));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = i * CELL - HALF, z = j * CELL - HALF; let w = 1 - smooth(p.r0, p.r1, Math.hypot(x - p.x, z - p.z));
      if (k === 'hollow') w *= smooth(-2158, -2146, z); if (k === 'burrow') w *= smooth(2956, 2944, x); if (k === 'dock') w *= MAP.field ? smooth(-1142, -1116, x) : smooth(-1120, -1096, x);
      if (w > 0) HGT[j * GV + i] = lerp(HGT[j * GV + i], p.y, w);
    }
  }
  // Roads: a smooth line of heights along each, and the ground eased to meet it.
  const near = LAND.near.fill(60), sd = LAND.road, dash = LAND.dash; sd.fill(60);
  for (const r of ROADS) {
    const P = ROAD[r.id], n = P.length; let Y = P.map(p => heightAt(p.x, p.z));
    for (let k = 0; k < 14; k++) Y = Y.map((y, i) => { const a = r.loop ? Y[(i + n - 3) % n] : Y[Math.max(0, i - 3)], b = r.loop ? Y[(i + 3) % n] : Y[Math.min(n - 1, i + 3)]; return !r.loop && (i < 3 || i > n - 4) ? y : (a + y * 2 + b) / 4; });
    if (MAP.field) { const deck = P.map(p => deckBy(p, 20)), G = r.dirt ? 0.15 : 0.11, fix = () => { for (let i = 0; i < n; i++) if (deck[i]) Y[i] = deck[i].y - 0.1; }; /* the last stretch before a bridge already lies at its height, so that wheels roll onto it */ fix(); for (let k = 0; k < 60; k++) { for (let i = 1; i < n; i++) { const m = G * Math.max(0.5, P[i].s - P[i - 1].s), d = Y[i] - Y[i - 1]; if (Math.abs(d) > m) { const q = (Math.abs(d) - m) * 0.5 * Math.sign(d); Y[i] -= q; Y[i - 1] += q; } } for (let i = n - 1; i > 0; i--) { const m = G * Math.max(0.5, P[i].s - P[i - 1].s), d = Y[i] - Y[i - 1]; if (Math.abs(d) > m) { const q = (Math.abs(d) - m) * 0.5 * Math.sign(d); Y[i] -= q; Y[i - 1] += q; } } fix(); } } // no steeper than a truck can climb, and level with the bridges
    P.forEach((p, k) => {
      p.y = Y[k]; if (BR.length && onDeck(p)) return; const ci = Math.round((p.x + HALF) / CELL), cj = Math.round((p.z + HALF) / CELL);
      for (let j = cj - 7; j <= cj + 7; j++) for (let i = ci - 7; i <= ci + 7; i++) {
        if (i < 0 || j < 0 || i > GN || j > GN) continue; const dx = i * CELL - HALF - p.x, dz = j * CELL - HALF - p.z, d = Math.hypot(dx, dz), o = j * GV + i;
        if (d < near[o]) { near[o] = d; sd[o] = dx * p.tz - dz * p.tx; dash[o] = r.dirt ? -2 : Math.cos(p.s * TAU / 32); if (Math.abs(sd[o]) < d * 0.55) sd[o] = d * (sd[o] < 0 ? -1 : 1); LAND.roadY[o] = p.y; }
      }
    });
  }
  for (let o = 0; o < near.length; o++) if (near[o] < 52) HGT[o] = lerp(LAND.roadY[o], HGT[o], smooth(11, 50, near[o]));
}

const LAND = { near: new Float32Array(GV * GV), road: new Float32Array(GV * GV), dash: new Float32Array(GV * GV), roadY: new Float32Array(GV * GV) };

/** Height of the land's surface at a point (the caves do not count). Follows the same triangles the land is drawn with. */
function heightAt(x, z) {
  if (MAP.field && (x < -HALF || x > HALF || z < -HALF || z > HALF)) return FIELD.raw(x, z);
  const fx = clamp((x + HALF) / CELL, 0, GN - 1e-4), fz = clamp((z + HALF) / CELL, 0, GN - 1e-4), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, o = j * GV + i;
  const a = HGT[o], b = HGT[o + 1], c = HGT[o + GV], d = HGT[o + GV + 1];
  return u + v < 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
}
/** The land's slope at a point, as a unit vector pointing up out of it. */
function normalAt(x, z, out) { const e = 3, dx = heightAt(x - e, z) - heightAt(x + e, z), dz = heightAt(x, z - e) - heightAt(x, z + e), l = Math.hypot(dx, 2 * e, dz); out.x = dx / l; out.y = 2 * e / l; out.z = dz / l; return out; }
/** What is underfoot at (x, z) for something at height y: a cave's floor when it is in one, or the land. */
function floorAt(x, z, y) {
  const h = heightAt(x, z), c = caveOf(x, z); if (!c || y > h + 1.5 && h > c.y1) return h;
  const f = c.floor(x, z); if (y < f - 14) return f; return y < h - 0.4 || h > f + 0.05 && y < f + 13 ? (c.sdf(x, Math.max(y, f) + 1, z) < 0.6 ? f : h) : h;
}
/** Is this point under rock with open space round it: in a cave, past its mouth? */
function inCave(x, y, z) { const c = caveOf(x, z); return c && heightAt(x, z) > y + 3 && c.sdf(x, y, z) < 3 ? c : null; }
/** Is this point inside solid ground? */
function solidAt(x, y, z) { if (y > heightAt(x, z)) return false; const c = caveOf(x, z); if (!c) return true; return y < c.floor(x, z) || c.sdf(x, y, z) > 0; }

// ---- The sea: four sine waves, the same in the shader and for whatever floats --------------------------------
const WAVES = [[0.62, 71, 0.35], [0.4, 43, 1.25], [0.22, 23, -0.6], [0.12, 13, 2.3]].map(([a, l, dir]) => { const k = TAU / l; return { a, kx: Math.cos(dir) * k, kz: Math.sin(dir) * k, w: Math.sqrt(9.8 * k) }; });
let SEA_T = 0, SEA_K = 1; // the sea's clock, and how rough it is
/** How much of the open sea's swell gets here: the other map's river and delta lie calm. */
const swell = z => (MAP.field ? 0.06 + 0.94 * smooth(3050, 3500, z) : 1);
function seaAt(x, z) { let h = 0; for (const w of WAVES) h += w.a * Math.sin(w.kx * x + w.kz * z - w.w * SEA_T); return h * SEA_K * swell(z); }
