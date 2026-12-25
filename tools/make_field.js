// PROTOTYPE - NOT FOR PRODUCTION
// Question: Is learning five very different vehicles through graded exams in one big neon world, then fighting on foot, fun for a whole rank?
// Date: 2026-12-24
// Works out the land of THE PROVING GROUND and writes it to assets/field.js: node tools/make_field.js [preview.png] [--quick]
// Rock rises and rivers cut into it until the two balance, which is how real ranges get their branching valleys;
// then rain drops carry loose ground downhill. The shape comes from maps.js. Only the game's maker runs this.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), zlib = require('zlib'), root = path.join(__dirname, '..');
const lib = vm.runInNewContext(['util.js', 'maps.js'].map(f => fs.readFileSync(path.join(root, f), 'utf8').replace("'use strict';", '')).join('\n') + '\n;({ FIELD, n2, fbm, ridge, smooth, clamp, lerp, mulberry })', { params: { get: () => 'field' }, console });
const { FIELD: F, n2, fbm, ridge, smooth, clamp, lerp, mulberry } = lib, HALF = 4096, T0 = Date.now(), say = s => console.log(((Date.now() - T0) / 1000).toFixed(1).padStart(6) + ' s  ' + s);

/** How far from the river's edge every point is, metres: negative in the water. */
function river(n, dx) {
  const out = new Float32Array(n * n).fill(1e4);
  for (const R of F.rivers) for (let i = 0; i + 1 < R.length; i++) {
    const at = q => R[clamp(q, 0, R.length - 1)], a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), k = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 6);
    for (let j = 0; j <= k; j++) { const t = j / k, cr = q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t), x = cr(0), z = cr(1), w = lerp(b[2], c[2], t), r = Math.ceil((w + 260) / dx), ci = Math.round((x + HALF) / dx), cj = Math.round((z + HALF) / dx); for (let q = Math.max(0, cj - r); q <= Math.min(n - 1, cj + r); q++) for (let p = Math.max(0, ci - r); p <= Math.min(n - 1, ci + r); p++) { const e = Math.hypot(p * dx - HALF - x, q * dx - HALF - z) - w; if (e < out[q * n + p]) out[q * n + p] = e; } }
  }
  for (let j = 0, o = 0; j < n; j++) for (let i = 0; i < n; i++, o++) if (out[o] < 900) { const x = i * dx - HALF, z = j * dx - HALF; out[o] += 9 * n2(x / 74, z / 74) + 4 * n2(x / 27, z / 27); } // a ragged bank
  return out;
}

/** Rising rock against running water, solved in big steps that stay stable (Braun and Willett's method). Points in base keep their height: water, and the table's rim. */
function carve(h, n, dx, U, base, tan, steps, dt, calm) {
  const N = n * n, rec = new Int32Array(N), area = new Float64Array(N), first = new Int32Array(N + 1), put = new Int32Array(N), don = new Int32Array(N), order = new Int32Array(N), stack = new Int32Array(N), D = Math.SQRT2 * dx, a = 1 / dx, b = 1 / D;
  for (let s = 0; s < steps; s++) {
    first.fill(0); for (let o = 0; o < N; o++) rec[o] = o;
    for (let j = 1; j < n - 1; j++) for (let o = j * n + 1, e = o + n - 2; o < e; o++) {
      if (base[o]) continue; const v = h[o]; let best = 0, r = o, g = (v - h[o - 1]) * a; if (g > best) { best = g; r = o - 1; } g = (v - h[o + 1]) * a; if (g > best) { best = g; r = o + 1; } g = (v - h[o - n]) * a; if (g > best) { best = g; r = o - n; } g = (v - h[o + n]) * a; if (g > best) { best = g; r = o + n; }
      g = (v - h[o - n - 1]) * b; if (g > best) { best = g; r = o - n - 1; } g = (v - h[o - n + 1]) * b; if (g > best) { best = g; r = o - n + 1; } g = (v - h[o + n - 1]) * b; if (g > best) { best = g; r = o + n - 1; } g = (v - h[o + n + 1]) * b; if (g > best) { best = g; r = o + n + 1; } if (r !== o) { rec[o] = r; first[r + 1]++; }
    }
    for (let o = 0; o < N; o++) { first[o + 1] += first[o]; put[o] = first[o]; } for (let o = 0; o < N; o++) if (rec[o] !== o) don[put[rec[o]]++] = o;
    let c = 0; for (let o = 0; o < N; o++) { if (rec[o] !== o) continue; let t = 0; stack[t++] = o; while (t) { const q = stack[--t]; order[c++] = q; for (let k = first[q], e = first[q + 1]; k < e; k++) stack[t++] = don[k]; } }
    area.fill(dx * dx); for (let k = N - 1; k >= 0; k--) { const o = order[k], r = rec[o]; if (r !== o) area[r] += area[o]; }
    for (let k = 0; k < N; k++) { const o = order[k], r = rec[o]; if (base[o]) continue; if (r === o) { h[o] += dt * U[o] * 0.25; continue; } const w = r - o, l = w === 1 || w === -1 || w === n || w === -n ? dx : D, A = area[o], f = dt * Math.sqrt(A) * A / (A + calm) / l, v = (h[o] + dt * U[o] + f * h[r]) / (1 + f), m = h[r] + tan[o] * l; h[o] = v > m ? m : v; }
  }
  return area;
}
/** A box blur, r points each way. */
function blur(a, n, r) { const t = new Float32Array(n * n), d = new Float32Array(n * n), w = 2 * r + 1; for (const [src, dst, p, q] of [[a, t, 1, n], [t, d, n, 1]]) for (let j = 0; j < n; j++) { const b = j * q; let s = src[b] * r; for (let i = 0; i <= r; i++) s += src[b + i * p]; for (let i = 0; i < n; i++) { dst[b + i * p] = s / w; s += src[b + Math.min(n - 1, i + r + 1) * p] - src[b + Math.max(0, i - r) * p]; } } return d; }
/** Rain: each drop runs downhill, picks up ground where it speeds up and lays it down where it slows. */
function rain(h, n, dx, drops, R, where) {
  const at = [], wt = []; { let s = 0; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) { const w = 2.2 - Math.hypot(x, y); if (w > 0) { at.push(y * n + x); wt.push(w); s += w; } } for (let k = 0; k < wt.length; k++) wt[k] /= s; } const bn = at.length, bo = Int32Array.from(at), bw = Float32Array.from(wt);
  for (let k = 0; k < drops; k++) {
    let x = 3 + R() * (n - 7), y = 3 + R() * (n - 7); if (R() > where[(y | 0) * n + (x | 0)]) continue; let vx = 0, vy = 0, sp = 1, wa = 1, sed = 0;
    for (let s = 0; s < 56; s++) {
      const i = x | 0, j = y | 0, u = x - i, v = y - j, o = j * n + i, a = h[o], b = h[o + 1], c = h[o + n], d = h[o + n + 1], gx = (b - a) * (1 - v) + (d - c) * v, gy = (c - a) * (1 - u) + (d - b) * u, H = (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
      vx = vx * 0.08 - gx * 0.92; vy = vy * 0.08 - gy * 0.92; const l = Math.hypot(vx, vy); if (l < 1e-6) break; vx /= l; vy /= l; x += vx; y += vy; if (x < 3 || y < 3 || x > n - 4 || y > n - 4) break;
      const i2 = x | 0, j2 = y | 0, u2 = x - i2, v2 = y - j2, q = j2 * n + i2, H2 = (h[q] * (1 - u2) + h[q + 1] * u2) * (1 - v2) + (h[q + n] * (1 - u2) + h[q + n + 1] * u2) * v2, dh = H2 - H, cap = Math.max(-dh / dx, 0.012) * sp * wa * 3.2 * dx;
      if (sed > cap || dh > 0) { const m = dh > 0 ? Math.min(dh, sed) : (sed - cap) * 0.3; sed -= m; h[o] += m * (1 - u) * (1 - v); h[o + 1] += m * u * (1 - v); h[o + n] += m * (1 - u) * v; h[o + n + 1] += m * u * v; if (H2 < -0.5) break; }
      else { const m = Math.min((cap - sed) * 0.26, -dh); for (let e = 0; e < bn; e++) h[o + bo[e]] -= m * bw[e]; sed += m; }
      sp = Math.min(6, Math.sqrt(Math.max(0, sp * sp - dh * 0.5))); wa *= 0.985;
    }
  }
}
const grow = (a, n) => { const m = 2 * n - 1, b = new Float32Array(m * m); for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const x = i / 2, y = j / 2, p = Math.min(n - 2, x | 0), q = Math.min(n - 2, y | 0), u = x - p, v = y - q, o = q * n + p; b[j * m + i] = (a[o] * (1 - u) + a[o + 1] * u) * (1 - v) + (a[o + n] * (1 - u) + a[o + n + 1] * u) * v; } return b; };

const quick = process.argv.includes('--quick'), pic = process.argv.find(a => a.endsWith('.png')); let h = null, n = 257;
for (const [size, steps, dt] of quick ? [[257, 150, 2], [513, 16, 1.5]] : [[257, 150, 2], [513, 40, 1.5], [1025, 18, 1.2]]) {
  const dx = 2 * HALF / (size - 1), N = size * size, U = new Float32Array(N), tan = new Float32Array(N), base = new Uint8Array(N), rv = river(size, dx), g = h ? grow(h, n) : new Float32Array(N), R = mulberry(size); n = size;
  for (let j = 0, o = 0; j < n; j++) for (let i = 0; i < n; i++, o++) {
    const x = i * dx - HALF, z = j * dx - HALF, d = F.shore(x, z), rim = !i || !j || i === n - 1 || j === n - 1; base[o] = d < 0 || rv[o] < 0 || rim ? 1 : 0; if (base[o]) { g[o] = d < 0 || rv[o] < 0 ? 0 : F.raw(x, z); continue; }
    const m = F.mtn(x, z), r = F.rain(x, z), v = n2(x / 610 + 3, z / 610 - 7), v2 = n2(x / 1250 - 3, z / 1250 + 1), east = smooth(1300, 3300, x);
    U[o] = 1.25 + 0.95 * n2(x / 540, z / 540) + r * (4.6 + 2.9 * v) * smooth(0, 420, d) + 4.4 * F.pine(x, z) * smooth(0, 420, rv[o]) * (1 - m) + m * (58 + 20 * v + 24 * v2) * lerp(1, 0.72, east); tan[o] = lerp(0.5, 1.12 + 0.22 * n2(x / 130, z / 130), Math.max(m, r * 0.45)); g[o] = h ? g[o] + (R() - 0.5) * dx * 0.08 * tan[o] * (0.1 + m) : F.raw(x, z) * 0.7 + 2 * R();
  }
  carve(g, n, dx, U, base, tan, steps, dt, 9000); h = g; let hi = 0; for (let o = 0; o < N; o++) hi = Math.max(hi, h[o]); say(size + ' points a side, highest ' + hi.toFixed(0) + ' m');
}
const N = n * n, dx = 2 * HALF / (n - 1), rv = river(n, dx), where = new Float32Array(N), soft = blur(blur(h, n, Math.round(32 / dx)), n, Math.round(24 / dx)); let hard = blur(h, n, 1);
// Hills of earth are round, mountains are not; the desert has its own shape; and rock is rough.
for (let j = 0, o = 0; j < n; j++) for (let i = 0; i < n; i++, o++) {
  const x = i * dx - HALF, z = j * dx - HALF, m = F.mtn(x, z), s = F.sand(x, z) * (1 - m), r = F.rain(x, z), rock = smooth(0.12, 0.6, m), v = lerp(lerp(soft[o], hard[o], r * 0.65), h[o], rock); h[o] = v + rock * (9 * (ridge(x / 96, z / 96, 3) - 0.5) + 2 * n2(x / 25, z / 25)) + (1 - rock) * 0.45 * n2(x / 34, z / 34);
  if (s > 0) h[o] = lerp(h[o], F.dunes(x, z), s); where[o] = clamp(0.06 + rock + 0.5 * r, 0, 1) * (1 - s) + s * 0.3 * smooth(26, 34, h[o]) * smooth(900, 500, z);
}
rain(h, n, dx, quick ? 90000 : 420000, mulberry(11), where); say('rain done');
// Loose ground slides until it lies no steeper than it can.
for (let k = 0; k < 12; k++) for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { const o = j * n + i, t = 1.5 * dx; for (let e = 1; e <= n; e += n - 1) { const d = h[o] - h[o + e]; if (d > t || d < -t) { const q = (d > 0 ? d - t : d + t) * 0.25; h[o] -= q; h[o + e] += q; } } }
// The river and the sea get their beds.
for (let j = 0, o = 0; j < n; j++) for (let i = 0; i < n; i++, o++) {
  const x = i * dx - HALF, z = j * dx - HALF, d = F.shore(x, z), e = rv[o]; let v = Math.max(h[o], 1.6);
  if (e < 34) v = e < 0 ? -0.7 - 6.8 * smooth(0, 34, -e) : lerp(-0.7, v, Math.pow(smooth(0, 34, e), 0.8));
  if (d < 150) v = d < 0 ? Math.min(v, clamp(d * 0.05 - 0.9, -40, -0.9)) : lerp(-0.9, v, smooth(0, 150, d) * 0.55 + 0.45 * smooth(0, 60, d) * clamp(d / 150, 0, 1)); h[o] = v;
}
say('beds and dunes done');

// ---- Pack: an eighth of a metre low down, coarser steps in the mountains; each point guessed from its neighbours, the miss written in few bits (Rice codes) ----
const q = new Int32Array(N); for (let o = 0; o < N; o++) q[o] = Math.round(h[o] < 0 ? h[o] * 4 : h[o] < 64 ? h[o] * 8 : 512 + (h[o] - 64) * 2.5); const bits = []; let cur = 0, nb = 0; const out = [], bit = b => { cur = (cur << 1) | b; if (++nb === 8) { out.push(cur); cur = 0; nb = 0; } }; let mean = 6;
for (let j = 0, o = 0; j < n; j++) for (let i = 0; i < n; i++, o++) { const a = i ? q[o - 1] : j ? q[o - n] : 0, b = j ? q[o - n] : a, c = i && j ? q[o - n - 1] : b, p = i && j ? (c >= Math.max(a, b) ? Math.min(a, b) : c <= Math.min(a, b) ? Math.max(a, b) : a + b - c) : a, e = q[o] - p, u = e < 0 ? -2 * e - 1 : 2 * e; const k = Math.max(0, Math.floor(Math.log2(mean * 0.7 + 0.5))); let top = u >> k; if (top > 23) { for (let t = 0; t < 24; t++) bit(1); for (let t = 17; t >= 0; t--) bit((u >> t) & 1); } else { for (let t = 0; t < top; t++) bit(1); bit(0); for (let t = k - 1; t >= 0; t--) bit((u >> t) & 1); } mean += (u - mean) / 16; }
while (nb) bit(0); const b64 = Buffer.from(out).toString('base64');
if (!quick) fs.writeFileSync(path.join(root, 'assets', 'field.js'), "// PROTOTYPE - NOT FOR PRODUCTION\n// Question: Is learning five very different vehicles through graded exams in one big neon world, then fighting on foot, fun for a whole rank?\n// Date: 2026-12-24\n// The heights of THE PROVING GROUND, a point every 8 m, packed small. Written by tools/make_field.js from maps.js: change those, not this.\nwindow.FIELD_HEIGHTS = '" + b64 + "';\n"); say('packed: ' + (b64.length / 1024).toFixed(0) + ' KB');

// ---- A picture of it, lit from the north-west ----
if (pic) {
  const px = Buffer.alloc(n * (n * 3 + 1)); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = j * n + i, x = i * dx - HALF, z = j * dx - HALF, up = 2 * dx, X = h[o - (i ? 1 : 0)] - h[o + (i < n - 1 ? 1 : 0)], Z = h[o - (j ? n : 0)] - h[o + (j < n - 1 ? n : 0)], l = Math.hypot(X, up, Z), lit = clamp((-0.5 * X + 0.72 * up - 0.48 * Z) / l, 0, 1.2), y = h[o], st = 1 - up / l; let c = [92, 112, 58]; const mix = (a, t) => { c = c.map((v, k) => lerp(v, a[k], t)); }; mix([50, 74, 42], F.pine(x, z)); mix([38, 72, 34], F.rain(x, z)); mix([206, 164, 106], F.sand(x, z) * (1 - F.mtn(x, z))); mix([112, 104, 94], smooth(0.14, 0.3, st)); mix([238, 242, 250], smooth(-20, 30, y - F.snowLine(x, z)) * smooth(0.42, 0.28, st) * (1 - F.rain(x, z))); if (y < 0) c = [30 + y, 88 + y * 1.4, 120 + y]; const p = j * (n * 3 + 1) + 1 + i * 3; for (let k = 0; k < 3; k++) px[p + k] = clamp(c[k] * (y < 0 ? 1 : 0.25 + 0.95 * lit), 0, 255); }
  const crc = b => { let c = ~0; for (const v of b) { c ^= v; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1; } return ~c >>> 0; }, chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), L = Buffer.alloc(4), C = Buffer.alloc(4); L.writeUInt32BE(d.length); C.writeUInt32BE(crc(b)); return Buffer.concat([L, b, C]); }, hd = Buffer.alloc(13); hd.writeUInt32BE(n, 0); hd.writeUInt32BE(n, 4); hd[8] = 8; hd[9] = 2; fs.writeFileSync(pic, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', hd), chunk('IDAT', zlib.deflateSync(px)), chunk('IEND', Buffer.alloc(0))])); say('picture written');
}
