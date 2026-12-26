// PROTOTYPE - NOT FOR PRODUCTION
// Question: Is learning five very different vehicles through graded exams in one big neon world, then fighting on foot, fun for a whole rank?
// Date: 2026-12-24
// The world as it is drawn and touched: land in tiles of falling detail with contour lines, the sea, the
// sky, the city, cave walls, props scattered near the camera, solid blocks, and rays through all of it.
'use strict';

// ---- Solid blocks -----------------------------------------------------------------------------------------------
const BOX = { grid: new Map(), S: 64, stamp: 0, n: 0 };
const cellKey = (i, j) => (i + 500) * 1000 + j + 500;
/** A solid block centred on (x, z), y0 to y1, w by d, turned by rot. o.slope: its top climbs from y0 at the back to y1 at the front. */
function addBox(x, z, y0, y1, w, d, rot = 0, o = {}) {
  const b = { x, z, y0, y1, hw: w / 2, hd: d / 2, c: Math.cos(rot), s: Math.sin(rot), rot, on: true, slope: !!o.slope, ref: o.ref || null, thin: !!o.thin, q: 0 };
  const ex = Math.abs(b.c) * b.hw + Math.abs(b.s) * b.hd, ez = Math.abs(b.s) * b.hw + Math.abs(b.c) * b.hd, S = BOX.S;
  for (let i = Math.floor((x - ex) / S); i <= Math.floor((x + ex) / S); i++) for (let j = Math.floor((z - ez) / S); j <= Math.floor((z + ez) / S); j++) { const k = cellKey(i, j); if (!BOX.grid.has(k)) BOX.grid.set(k, []); BOX.grid.get(k).push(b); }
  BOX.n++; return b;
}
/** Every block near a point, once each. fn returning true stops the search. */
function nearBoxes(x, z, r, fn) {
  const S = BOX.S, q = ++BOX.stamp;
  for (let i = Math.floor((x - r) / S); i <= Math.floor((x + r) / S); i++) for (let j = Math.floor((z - r) / S); j <= Math.floor((z + r) / S); j++) { const L = BOX.grid.get(cellKey(i, j)); if (L) for (const b of L) if (b.on && b.q !== q) { b.q = q; if (fn(b)) return true; } }
  return false;
}
const boxTop = (b, lz) => (b.slope ? lerp(b.y0, b.y1, clamp((lz + b.hd) / (2 * b.hd), 0, 1)) : b.y1);
let GROUND_BOX = null; // the block the last groundAt stood on, or null for land
/** What something at height y stands on at (x, z): land, a cave floor, or the top of a block no more than a step up. */
function groundAt(x, z, y, step = 0.6) {
  let g = floorAt(x, z, y); GROUND_BOX = null;
  nearBoxes(x, z, 0.5, b => { const dx = x - b.x, dz = z - b.z, lx = dx * b.c - dz * b.s, lz = dx * b.s + dz * b.c; if (Math.abs(lx) > b.hw || Math.abs(lz) > b.hd) return; const t = boxTop(b, lz); if (t > g && t <= y + step) { g = t; GROUND_BOX = b; } });
  return g;
}
const PUSH = { hit: false, nx: 0, nz: 0, box: null };
/** Moves a circle at p (x, z) of radius r, from height y0 to y1, out of every block it is in. What it did is in PUSH. */
function pushOut(p, r, y0, y1, step = 0.5) {
  PUSH.hit = false; PUSH.nx = PUSH.nz = 0; PUSH.box = null;
  nearBoxes(p.x, p.z, r + 1, b => {
    if (b.y0 >= y1) return; const dx = p.x - b.x, dz = p.z - b.z, lx = dx * b.c - dz * b.s, lz = dx * b.s + dz * b.c, qx = clamp(lx, -b.hw, b.hw), qz = clamp(lz, -b.hd, b.hd);
    if (boxTop(b, qz) <= y0 + step) return; let ox = lx - qx, oz = lz - qz, d = Math.hypot(ox, oz); if (d >= r) return;
    if (d < 1e-5) { const ax = b.hw - Math.abs(lx), az = b.hd - Math.abs(lz); if (ax < az) { ox = Math.sign(lx) || 1; oz = 0; d = -ax; } else { ox = 0; oz = Math.sign(lz) || 1; d = -az; } } else { ox /= d; oz /= d; }
    const k = r - d, wx = ox * b.c + oz * b.s, wz = -ox * b.s + oz * b.c; p.x += wx * k; p.z += wz * k; PUSH.hit = true; PUSH.nx += wx; PUSH.nz += wz; PUSH.box = b;
  });
  if (PUSH.hit) { const l = Math.hypot(PUSH.nx, PUSH.nz) || 1; PUSH.nx /= l; PUSH.nz /= l; } return PUSH.hit;
}
/** About how far to the nearest rock from a point in the open; negative inside it. */
function gapAt(x, y, z) { const h = heightAt(x, z); if (y > h) return (y - h) * 0.45; const c = caveOf(x, z); return c ? Math.min(-c.sdf(x, y, z) * 0.75, y - c.floor(x, z)) : -1; }
/** How far a lamp reaches in a cave before its cone (slope k) meets a wall. */
function coneReach(x, y, z, dx, dy, dz, k, max) { for (let t = 1.2; t < max; t *= 1.2) { const px = x + dx * t, pz = z + dz * t, c = caveOf(px, pz); if (!c) return max; if (-c.sdf(px, y + dy * t, pz) < t * k) return t; } return max; }
const RAY = { t: 0, x: 0, y: 0, z: 0, nx: 0, ny: 1, nz: 0, box: null, land: false };
/** The first solid thing along a ray. Returns how far, or max; the point, its normal and its block are in RAY. */
function rayWorld(ox, oy, oz, dx, dy, dz, max) {
  let hit = max; RAY.box = null; RAY.land = false;
  for (let i = 0, t = 0; i < 900 && t < max; i++) { const g = gapAt(ox + dx * t, oy + dy * t, oz + dz * t); if (g < 0.05) { hit = t; RAY.land = true; break; } t += Math.max(g, 0.1 + t * 0.0015); } /* longer steps far out, or a low ray would never get there */
  const S = BOX.S, q = ++BOX.stamp, sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1; let i = Math.floor(ox / S), j = Math.floor(oz / S), tx = Math.abs(dx) < 1e-9 ? 1e9 : ((i + (sx > 0 ? 1 : 0)) * S - ox) / dx, tz = Math.abs(dz) < 1e-9 ? 1e9 : ((j + (sz > 0 ? 1 : 0)) * S - oz) / dz, at = 0;
  const ax = Math.abs(dx) < 1e-9 ? 1e9 : S / Math.abs(dx), az = Math.abs(dz) < 1e-9 ? 1e9 : S / Math.abs(dz);
  while (at < hit) {
    const L = BOX.grid.get(cellKey(i, j));
    if (L) for (const b of L) {
      if (!b.on || b.q === q) continue; b.q = q; const px = ox - b.x, pz = oz - b.z, lx = px * b.c - pz * b.s, lz = px * b.s + pz * b.c, vx = dx * b.c - dz * b.s, vz = dx * b.s + dz * b.c; let a = 0, e = hit, n = -1, sg = 0;
      const slab = (o, d, lo, hi, k) => { if (Math.abs(d) < 1e-9) return o >= lo && o <= hi; let t0 = (lo - o) / d, t1 = (hi - o) / d, s = -1; if (t0 > t1) { const w = t0; t0 = t1; t1 = w; s = 1; } if (t0 > a) { a = t0; n = k; sg = s; } if (t1 < e) e = t1; return a <= e; };
      if (!slab(lx, vx, -b.hw, b.hw, 0) || !slab(oy, dy, b.y0, b.y1, 1) || !slab(lz, vz, -b.hd, b.hd, 2)) continue;
      if (b.slope) { const k = (b.y1 - b.y0) / (2 * b.hd), f = oy - b.y0 - k * (lz + b.hd), fd = dy - k * vz; if (fd < -1e-9) { const t = -f / fd; if (t > a) { a = t; n = 1; sg = 1; } } else if (fd > 1e-9) e = Math.min(e, -f / fd); else if (f > 0) continue; if (a > e) continue; }
      if (n < 0 || a >= hit) continue; hit = a; RAY.box = b; RAY.land = false; if (n === 1) { RAY.nx = RAY.nz = 0; RAY.ny = sg; } else { const ux = n === 0 ? sg : 0, uz = n === 2 ? sg : 0; RAY.nx = ux * b.c + uz * b.s; RAY.nz = -ux * b.s + uz * b.c; RAY.ny = 0; }
    }
    if (tx < tz) { at = tx; tx += ax; i += sx; } else { at = tz; tz += az; j += sz; }
  }
  RAY.t = hit; RAY.x = ox + dx * hit; RAY.y = oy + dy * hit; RAY.z = oz + dz * hit;
  if (RAY.land) { const c = inCave(RAY.x, RAY.y, RAY.z); if (c) { const e = 0.6, f = c.floor(RAY.x, RAY.z); if (RAY.y < f + 0.3) { RAY.nx = RAY.nz = 0; RAY.ny = 1; } else { const s = (a, b, d) => c.sdf(RAY.x + a, RAY.y + b, RAY.z + d), gx = s(-e, 0, 0) - s(e, 0, 0), gy = s(0, -e, 0) - s(0, e, 0), gz = s(0, 0, -e) - s(0, 0, e), l = Math.hypot(gx, gy, gz) || 1; RAY.nx = gx / l; RAY.ny = gy / l; RAY.nz = gz / l; } } else { normalAt(RAY.x, RAY.z, _nrm); RAY.nx = _nrm.x; RAY.ny = _nrm.y; RAY.nz = _nrm.z; } }
  return hit;
}
const _nrm = { x: 0, y: 1, z: 0 };
/** Can a see b, with nothing solid between them? */
function sees(ax, ay, az, bx, by, bz) { const dx = bx - ax, dy = by - ay, dz = bz - az, d = Math.hypot(dx, dy, dz); return d < 0.5 || rayWorld(ax, ay, az, dx / d, dy / d, dz / d, d) >= d - 0.6; }

// ---- The sky's colours ---------------------------------------------------------------------------------------------------
// dens: haze. sunI, amb: the sun's (or the moon's) light and the sky's. lamps: street lamps mirrored in paint. wet: how wet the ground is. shine: how bright mirrors are. glow: how strongly bright things bloom. gleam: the bright strips that car bodies mirror at night. dust: dirt on machines. neon: glowing lines.
const SKIES = {
  night: { top: 0x04061c, mid: 0x0d1a5c, low: 0x1c3a9c, dens: 0.00021, sun: 0xc4d2ff, sunI: 2.3, amb: 1.05, up: 0x6f86f0, dn: 0x182052, stars: 1, sea: 1, dir: [0.45, 0.66, 0.38], lamps: 1, wet: 0.75, gleam: 1, dust: 0.07 },
  dusk: { top: 0x0d0a30, mid: 0x4b1a72, low: 0xc2486a, dens: 0.00023, sun: 0xffa27a, sunI: 3.2, amb: 1.15, up: 0xb07ae0, dn: 0x2a1640, stars: 0.6, sea: 0.8, dir: [-0.75, 0.34, 0.3], lamps: 0.8, wet: 0.35, gleam: 0.7 },
  dawn: { top: 0x0f1c4c, mid: 0x3a66ac, low: 0xe59a7c, dens: 0.0002, sun: 0xffd9a8, sunI: 3.4, amb: 1.25, up: 0x9ab8f4, dn: 0x3a2c4a, stars: 0.25, sea: 0.7, dir: [0.8, 0.36, 0.25], lamps: 0.5, wet: 0.3, gleam: 0.5 },
  storm: { top: 0x060a16, mid: 0x12233c, low: 0x25455c, dens: 0.00042, sun: 0x9cc4dc, sunI: 1.5, amb: 1.3, up: 0x6a94b4, dn: 0x101a26, stars: 0, sea: 2.1, dir: [0.2, 0.75, -0.35], rain: 1, lamps: 1, wet: 1, gleam: 0.8 },
  null: { top: 0x12030c, mid: 0x3c0a26, low: 0x8c1c30, dens: 0.0003, sun: 0xff9a9a, sunI: 2.3, amb: 1.2, up: 0xd0708c, dn: 0x2a0a1c, stars: 0.8, sea: 1.3, dir: [-0.4, 0.6, 0.5], lamps: 0.8, wet: 0.4, gleam: 0.8 },
};
const GLSL_SKY = 'uniform vec3 uSkyT, uSkyM, uSkyL;\nvec3 skyCol(vec3 d) { float e = max(d.y, 0.0); vec3 c = mix(uSkyL, uSkyM, smoothstep(0.0, 0.24, e)); return mix(c, uSkyT, smoothstep(0.1, 0.72, e)); }\n';

// ---- The land's look -------------------------------------------------------------------------------------------------------
const RUNWAY = { x: 60, z: -180, hl: 400, hw: 23 }, STRIPS = MAP.field ? FIELD.strips : [RUNWAY]; // every runway on the map
const APRONS = MAP.field ? FIELD.aprons : [[-70, -274, 215, 48], [300, -60, 74, 42], [-1040, 160, 52, 62], [0, 46, 92, 56]]; // paved ground: middle, half width, half depth
// The city's shop fronts: a colour for every 6 m of kerb, the same for the fronts themselves and for the wet street that mirrors them.
const GLSL_SHOPS = `vec3 hueOf(float h) { return h < 0.2 ? vec3(0.1, 0.77, 1.0) : h < 0.4 ? vec3(1.0, 0.03, 0.68) : h < 0.6 ? vec3(0.26, 0.1, 1.0) : h < 0.8 ? vec3(1.0, 0.43, 0.015) : vec3(0.02, 1.0, 0.43); }
float shopLine(vec2 c, bool alongZ, float side) { vec2 st = floor((c + ${CITY.half + 70}.0) / 140.0); return (alongZ ? st.x : st.y * 17.0) * 2.0 + side; }
`;
const LAND_F = GLSL_HASH + GLSL_SKY + GLSL_DET + `
uniform sampler2D uLand, uAcc, uRoad, uGrain; uniform float uNeon, uTime, uInside; uniform vec4 uMouthA[2], uMouthB[2], uApron[4];
varying vec3 vW; varying vec3 vWN; vec3 gGlow = vec3(0.0);
float ln(float d, float w, float fw) { return (1.0 - smoothstep(w, w + fw * 1.35, d)) * min(1.0, (w * 8.0 + 0.6) / fw); }
vec4 roadTex(vec2 p) { vec2 g = clamp((p + 4096.0) / 8.0, 0.0, 1023.99); ivec2 i = ivec2(floor(g)); vec2 f = g - vec2(i); return mix(mix(texelFetch(uRoad, i, 0), texelFetch(uRoad, i + ivec2(1, 0), 0), f.x), mix(texelFetch(uRoad, i + ivec2(0, 1), 0), texelFetch(uRoad, i + ivec2(1, 1), 0), f.x), f.y); }
float grid(vec2 p, float s, float w, vec2 fw) { vec2 q = abs(fract(p / s - 0.5) - 0.5) * s, l = vec2(ln(q.x, w, fw.x), ln(q.y, w, fw.y)) * clamp(1.3 - fw / (s * 0.14), 0.0, 1.0); return max(l.x, l.y); }
${GLSL_SHOPS}// What a wet street mirrors: the lit fronts across the way, upside down. c: metres from the city's middle; R: the mirrored line of sight.
vec3 fronts(vec2 c, vec3 R) {
  vec2 q = mod(c + ${CITY.half + 70}.0, 140.0) - 70.0; bool alongZ = abs(q.x) < abs(q.y); float d = alongZ ? R.x : R.z, o = alongZ ? q.x : q.y; if (abs(d) < 0.004) return vec3(0.0); float side = sign(d), t = (side * 20.0 - o) / d, y = R.y * t, u = alongZ ? c.y + R.z * t : c.x + R.x * t; float line = shopLine(c, alongZ, side), blk = floor((u + ${CITY.half}.0) / 140.0), m = abs(mod(u + ${CITY.half}.0, 140.0) - 70.0);
  if (t < 0.0 || t > 900.0 || m > 50.0) return vec3(0.0); float hb = hash1(vec2(blk, line * 3.1)), tall = 16.0 + 90.0 * hb * hb; if (y > tall) return vec3(0.0); vec3 hue = hueOf(hash1(vec2(blk * 1.7, line))), g = vec3(0.0);
  float sc = floor(u / 6.0), hs = hash1(vec2(sc, line * 5.0 + 1.0)); if (y < 5.0) g = hueOf(hs) * step(0.25, hs) * smoothstep(0.2, 1.0, y) * smoothstep(5.0, 4.0, y) * 0.55; else { vec2 w = vec2(floor(u / 3.4), floor(y / 3.1)); float lit = hash1(w + line * 7.0), fx = fract(u / 3.4), fy = fract(y / 3.1); g = mix(vec3(1.0, 0.62, 0.25), hue, step(0.8, lit)) * step(0.62, lit) * smoothstep(0.1, 0.3, fx) * smoothstep(0.95, 0.75, fx) * smoothstep(0.2, 0.4, fy) * 0.5; }
  g += hue * (smoothstep(1.2, 0.0, abs(y - tall)) * 1.3 + smoothstep(1.0, 0.0, 50.0 - m) * 0.9); return g * exp(-t * 0.0032);
}
`;
const LAND_C = `
  for (int i = 0; i < 2; i++) { vec3 pa = vW - uMouthA[i].xyz, ba = uMouthB[i].xyz - uMouthA[i].xyz; float k = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); if (length(pa - ba * k) < uMouthA[i].w && vW.y > uMouthB[i].w) discard; }
  { vec2 uvL = (vW.xz + 4100.0) / 8200.0, p = vW.xz, dpx = dFdx(p), dpy = dFdy(p), fp = max(fwidth(p), vec2(1e-4)), dsx = dFdx(vW.zy), dsy = dFdy(vW.zy), dtx = dFdx(vW.xy), dty = dFdy(vW.xy); float dist = length(vW - cameraPosition); vec4 land = texture2D(uLand, uvL), rel = texture2D(uRelief, uvL), road = dist < 170.0 ? roadTex(p) : texture2D(uRoad, uvL); vec3 acc = texture2D(uAcc, uvL).rgb * uNeon;
    float gr = texture2D(uGrain, p * 0.17).r * 0.55 + texture2D(uGrain, p * 0.021).r * 0.45, patch_ = texture2D(uGrain, p * 0.0061 + 0.3).r, fy = max(fwidth(vW.y), 1e-4), wild = land.a; gN = reliefN(rel); gAO = rel.z; gSun = hillSun(vW, uvL); float slope = 1.0 - gN.y;
    vec3 col = land.rgb; float line = 0.0, keep = 1.0; int kind = rel.a + (gr - 0.5) * 0.3 > 0.5 ? ${DET.SAND} : vW.y > 335.0 + (gr - 0.5) * 60.0 ? ${DET.SNOW} : vW.y < 4.0 + gr * 3.0 ? ${DET.SAND} : ${DET.GRAVEL}; float rock = smoothstep(0.14, 0.3, slope + (gr - 0.5) * 0.14);
    float y5 = abs(fract((vW.y - 1.0) / 5.0 - 0.5) - 0.5) * 5.0, y25 = abs(fract((vW.y - 1.0) / 25.0 - 0.5) - 0.5) * 25.0, hill = smoothstep(0.0015, 0.02, slope);
    line = ln(y5, 0.05, fy) * clamp(1.4 - fy / 0.8, 0.0, 1.0) * 0.55 + ln(y25, 0.12, fy) * clamp(1.4 - fy / 5.0, 0.0, 1.0) * 1.15; line *= hill * wild;
    float g = grid(p, 16.0, 0.035, fp) * 0.32 * smoothstep(420.0, 60.0, dist) + grid(p, 128.0, 0.1, fp) * 0.5; g *= wild * smoothstep(-3.0, 3.0, vW.y);
    gGlow += acc * (line + g * 0.62); bool street = false; float wet = 0.0; vec2 c = p - vec2(${CITY.x}.0, ${CITY.z}.0);
    // Roads: a dark strip, bright edges, a dashed middle.
    float sd = abs(road.r), fr = max(fp.x, fp.y); if (sd < 14.0 && road.a < 19.0) { float on = 1.0 - smoothstep(8.6, 9.2, sd); if (on > 0.5) { kind = ${DET.ASPHALT}; rock = 0.0; keep = 0.0; } col = mix(col, vec3(0.036, 0.04, 0.056) * (1.0 - 0.3 * smoothstep(0.9, 0.0, abs(sd - 4.1))), on); wet = on; gN = normalize(mix(gN, vec3(0.0, 1.0, 0.0), on * 0.6)); gGlow *= 1.0 - on; gGlow += acc * (ln(abs(sd - 8.2), 0.09, fr) * 1.5 + exp(-abs(sd - 8.2) * 1.5) * 0.05) + vec3(1.0, 0.86, 0.62) * ln(sd, 0.1, fr) * step(0.1, road.g) * 0.75; }
    // The city: streets every 140 m, paving between them.
    float H = ${CITY.half}.0;
    if (max(abs(c.x), abs(c.y)) < H + 17.0) {
      vec2 s = abs(mod(c + H + 70.0, 140.0) - 70.0); float m = min(s.x, s.y), along = s.x < s.y ? c.y : c.x, across = m, cross_ = max(s.x, s.y); gGlow = vec3(0.0); rock = 0.0; keep = 0.0; gN = vec3(0.0, 1.0, 0.0);
      if (m < 13.0) { kind = ${DET.ASPHALT}; street = true; wet = 1.0; col = vec3(0.032, 0.035, 0.048); float open_ = step(15.0, cross_);
        gGlow += vec3(1.0, 0.62, 0.15) * (ln(abs(across - 0.32), 0.07, fr)) * open_ * 0.6 + vec3(0.5, 0.75, 1.0) * ln(abs(across - 6.6), 0.06, fr) * step(mod(along, 11.0), 4.5) * open_ * 0.45;
        gGlow += vec3(0.75, 0.85, 1.0) * step(14.6, cross_) * step(cross_, 18.4) * step(mod(across, 1.9), 0.95) * step(across, 12.0) * 0.2 * clamp(1.4 - fr * 2.2, 0.0, 1.0); }
      else { kind = ${DET.CONCRETE}; wet = 0.6; vec2 sl = abs(fract(c / 3.5) - 0.5) * 3.5; col = vec3(0.07, 0.076, 0.105) * (1.0 - 0.45 * (1.0 - smoothstep(0.02, 0.05 + fr, min(sl.x, sl.y))) * clamp(1.4 - fr * 3.0, 0.0, 1.0)) * (0.86 + 0.28 * hash1(floor(c / 3.5 + 0.5))); gGlow += acc * grid(c, 3.5, 0.02, fp) * 0.05 * smoothstep(90.0, 20.0, dist); }
      vec3 kerb = mix(vec3(0.1, 0.8, 1.0), vec3(1.0, 0.16, 0.72), step(s.x, s.y)); gGlow += kerb * (ln(abs(m - 13.0), 0.11, fr) * 1.5 + exp(-abs(m - 13.0) * 1.1) * 0.05) * step(12.9, cross_); }
    // The runway and the paved yards.
    vec2 r = p - vec2(${RUNWAY.x}.0, ${RUNWAY.z}.0), ar = abs(r);
    if (ar.x < ${RUNWAY.hl}.0 && ar.y < ${RUNWAY.hw}.0) { kind = ${DET.ASPHALT}; rock = 0.0; keep = 0.0; wet = 0.7; col = vec3(0.034, 0.037, 0.05) * (1.0 - 0.45 * smoothstep(9.0, 2.0, ar.y) * smoothstep(0.35, 0.6, gr) * step(150.0, ar.x)); gGlow = vec3(0.75, 0.9, 1.0) * (ln(ar.y, 0.35, fr) * step(mod(r.x, 40.0), 22.0) * step(ar.x, 330.0) * 0.6 + step(345.0, ar.x) * step(ar.x, 385.0) * step(mod(r.y + 0.9, 3.6), 1.8) * step(ar.y, 19.0) * 0.4 * smoothstep(0.2, 0.45, gr)) + vec3(0.1, 0.8, 1.0) * (ln(abs(ar.y - 22.4), 0.12, fr) + ln(abs(ar.x - 399.4), 0.2, fr)) * 1.7 + vec3(1.0, 0.75, 0.3) * step(length(vec2(mod(r.x, 25.0) - 12.5, ar.y - 21.0)), 0.35) * 5.0; }
    else for (int i = 0; i < 4; i++) { vec2 q = abs(p - uApron[i].xy) - uApron[i].zw; float e = max(q.x, q.y); if (e < 0.0) { kind = ${DET.CONCRETE}; rock = 0.0; keep = 0.0; wet = 0.5; vec2 sl = abs(fract(p / 8.0) - 0.5) * 8.0; col = vec3(0.066, 0.072, 0.1) * (0.84 + 0.32 * hash1(floor(p / 8.0 + 0.5))) * (1.0 - 0.5 * (1.0 - smoothstep(0.03, 0.07 + fr, min(sl.x, sl.y))) * clamp(1.4 - fr * 2.0, 0.0, 1.0)); gGlow = vec3(0.12, 0.7, 1.0) * (grid(p, 8.0, 0.03, fp) * 0.1 + ln(-e, 0.14, fr) * 1.1); } }
    // The ground itself, up close: two materials, whichever stands higher showing through.
    vec3 V = (vW - cameraPosition) / dist; vec4 a, na; float far = smoothstep(16.0, 110.0, dist);
    if (dist < 1500.0) {
      surf(kind, p, dpx, dpy, far * 0.7, a, na); vec3 k = a.rgb / DMEAN[kind];
      if (rock > 0.01) { vec4 b, nb; bool sx = abs(gN.x) + (gr - 0.5) * 0.24 > abs(gN.z); if (slope < 0.24) surf(${DET.ROCK}, p, dpx, dpy, far * 0.6, b, nb); else if (sx) surf(${DET.ROCK}, vW.zy, dsx, dsy, far * 0.6, b, nb); else surf(${DET.ROCK}, vW.xy, dtx, dty, far * 0.6, b, nb); float t = smoothstep(-0.12, 0.12, rock * 1.5 - 0.75 + (b.a - a.a) * 0.6); k = mix(k, b.rgb / DMEAN[${DET.ROCK}], t); na = mix(na, nb, t); }
      float fade = smoothstep(1500.0, 700.0, dist); col *= mix(vec3(1.0), clamp(k, 0.0, 2.6), 0.85 * fade); gN = lean(gN, (na.xy * 2.0 - 1.0) * (kind == ${DET.ASPHALT} ? 0.55 : 1.0) * fade * smoothstep(260.0, 20.0, dist)); gAO *= mix(1.0, na.w, 0.8 * fade); }
    else na = vec4(0.5, 0.5, 0.8, 1.0);
    col *= 0.72 + 0.56 * patch_; vec3 dry = col;
    // Wet ground: darker, and it mirrors the sky and the lit fronts, most of all in the puddles.
    wet *= uWet; if (wet > 0.01) { float pud = smoothstep(0.5, 0.66, texture2D(uGrain, p * 0.016 + 0.71).r + (0.5 - a.a) * 0.18) * wet, sh = clamp(wet * 0.55 + pud * 0.6, 0.0, 1.0); col *= 1.0 - 0.45 * sh; vec3 n = normalize(mix(gN, vec3(0.0, 1.0, 0.0), 0.72 + 0.26 * pud)); n = normalize(n + vec3((texture2D(uGrain, p * 0.9).r - 0.5) * 0.05, 0.0, (texture2D(uGrain, p * 0.9 + 0.4).r - 0.5) * 0.05) * (1.0 - pud)); vec3 R = reflect(V, n); R.y = abs(R.y); float F = 0.035 + 0.965 * pow(1.0 - clamp(dot(-V, n), 0.0, 1.0), 5.0); F *= sh * smoothstep(900.0, 200.0, dist);
      vec3 m = skyCol(R) * 0.9; if (street) { vec3 f = fronts(c, R); f = f * 0.5 + 0.25 * (fronts(c, normalize(R + vec3(0.0, 0.035, 0.0))) + fronts(c, normalize(R - vec3(0.0, 0.02, 0.0)))); m = m * 0.5 + f * 1.9 * uNeon; } gGlow += m * F; gSpec = sh * 0.5; gShine = 50.0; }
    gGlow *= mix(1.0, 0.35, smoothstep(1400.0, 5200.0, dist)); diffuseColor.rgb = col; }
`;
/** A lamp at eye height would give every ripple in the sand a white and a black side, like waves on water: for its light the battlefield's ground is smoother. */
const lowLamp = s => (MAP.field ? s.replace('getSpotLightInfo( spotLight, geometryPosition, directLight );', 'getSpotLightInfo( spotLight, geometryPosition, directLight ); geometryNormal = normalize(mix(normal, (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz, 0.62));').replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); geometryNormal = normal;') : s);
/** The ground's light: its own slope and hollows, the hills' shade, and a glint of the sun where it is wet. */
const landLight = f => f.replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(gN, 0.0)).xyz);').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += gGlow;').replace('#include <lights_fragment_begin>', lowLamp(sunTimes('gSun')) + '\n  if (gSpec > 0.0) totalEmissiveRadiance += directLight.color * pow(max(dot(normal, normalize(directLight.direction + geometryViewDir)), 0.0), gShine) * gSpec;').replace('#include <lights_fragment_maps>', '').replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= gAO;');

const WORLD = {
  scene: null, chunks: [], queue: [], sun: null, hemi: null, head: null, sky: null, sea: null, holos: [], pillars: [], sky0: 'night', skyK: null, group: null, ready: false, shadowR: 80, rainK: 0,
  camX: 0, camY: 0, camZ: 0, detail: 1, landK: 1, // landK: how much farther than usual fine land reaches

  /** Builds everything that never moves. A generator: each yield is how far along it is, 0 to 1. */
  *build(scene, renderer) {
    this.scene = scene; const G = this.group = new THREE.Group(); scene.add(G);
    for (const p of buildHeights()) yield p * 0.38;
    SURF.make(renderer); yield 0.42; this.bakeLand(); yield 0.46;
    this.buildLand(G); yield 0.5;
    this.buildSky(scene, renderer); this.buildSea(G); yield 0.55; if (this.grow) yield* this.grow(G, renderer);
    for (const c of CAVES) { this.buildCave(c, G); yield 0.7; }
    this.buildCity(G); yield 0.8;
    SCAT.init(G); this.sowWild(); yield 0.86;
    for (const p of PLACE_MAKERS) { p(G); yield 0.94; }
    SCAT.index(); this.setSky('night'); this.ready = true; yield 1;
  },

  // ---- Land ----
  bakeLand() {
    const n = GV * GV, half = THREE.DataUtils.toHalfFloat, rd = new Uint16Array(n * 4), al = new Uint8Array(n * 4);
    const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)], grass = [0.045, 0.1, 0.125], sand = [0.2, 0.135, 0.115], rock = [0.105, 0.115, 0.17], ice = [0.42, 0.52, 0.72], beach = [0.17, 0.15, 0.15], bed = [0.02, 0.075, 0.11], ash = [0.085, 0.05, 0.08];
    for (let j = 0, o = 0; j < GV; j++) for (let i = 0; i < GV; i++, o++) {
      const x = i * CELL - HALF, z = j * CELL - HALF, h = HGT[o], sx = HGT[j * GV + Math.min(GN, i + 1)] - HGT[j * GV + Math.max(0, i - 1)], sz = HGT[Math.min(GN, j + 1) * GV + i] - HGT[Math.max(0, j - 1) * GV + i], st = Math.hypot(sx, sz) / 16;
      rd[o * 4] = half(LAND.road[o]); rd[o * 4 + 1] = half(LAND.dash[o]); rd[o * 4 + 2] = half(h); rd[o * 4 + 3] = half(LAND.near[o]);
      let c = mix(grass, sand, desertAt(x, z)); c = mix(c, rock, smooth(0.42, 0.85, st)); c = mix(c, ice, smooth(300, 400, h) * smooth(1.1, 0.6, st)); c = mix(beach, c, smooth(3, 7, h)); if (h < 0.5) c = mix(bed, c, smooth(-6, 0.5, h));
      const d = Math.hypot(x - PLACES.citadel.x, z - PLACES.citadel.z); if (d < 900) c = mix(c, ash, smooth(900, 480, d));
      al[o * 4] = clamp(c[0] * 255, 0, 255); al[o * 4 + 1] = clamp(c[1] * 255, 0, 255); al[o * 4 + 2] = clamp(c[2] * 255, 0, 255); al[o * 4 + 3] = 255 * clamp(1 - smooth(34, 14, Math.abs(LAND.road[o])) * 0.35, 0, 1);
    }
    const T = (a, w, type) => { const t = new THREE.DataTexture(a, w, w, THREE.RGBAFormat, type); t.minFilter = type === THREE.HalfFloatType ? THREE.LinearFilter : THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = type !== THREE.HalfFloatType; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 4; t.needsUpdate = true; return t; };
    this.tRoad = T(rd, GV, THREE.HalfFloatType); this.tLand = T(al, GV, THREE.UnsignedByteType);
    // The colour of the lines, a place at a time.
    const m = 257, ac = new Uint8Array(m * m * 4), cy = [0.07, 0.62, 1], am = [1, 0.5, 0.1], mg = [1, 0.15, 0.7], rd2 = [1, 0.12, 0.1], vi = [0.42, 0.4, 1], gd = [1, 0.72, 0.2];
    for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) {
      const x = i * 32 - HALF, z = j * 32 - HALF; let c = mix(cy, am, desertAt(x, z)); c = mix(c, vi, smooth(1350, 600, Math.hypot(x + 330, z + 3020))); c = mix(c, am, smooth(520, 260, Math.abs(z - canyonZ(x))) * smooth(1000, 1300, x)); c = mix(c, mg, smooth(1150, 860, Math.max(Math.abs(x - CITY.x), Math.abs(z - CITY.z))));
      for (const k in PLACES) { const p = PLACES[k]; if (p.foe) c = mix(c, rd2, smooth(Math.max(200, p.r1 * 1.35), Math.max(90, p.r0 * 0.9), Math.hypot(x - p.x, z - p.z))); } c = mix(c, gd, smooth(300, 170, Math.hypot(x - PLACES.bell.x, (z - PLACES.bell.z) * 1.6)));
      { const r = Math.hypot(x + 250, z - 2450); c = mix(c, gd, smooth(900, 700, r)); } const o = (j * m + i) * 4; for (let q = 0; q < 3; q++) ac[o + q] = clamp(c[q] * 255, 0, 255); ac[o + 3] = 255;
    }
    this.tAcc = T(ac, m, THREE.UnsignedByteType);
    this.tGrain = U.uGrain.value; SURF.relief(o => desertAt((o % GV) * CELL - HALF, Math.floor(o / GV) * CELL - HALF));
  },
  buildLand(G) {
    const mat = this.landMat = this.makeLandMat(), N = GN / 64; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const o = new THREE.Mesh(undefined, mat); o.matrixAutoUpdate = false; o.receiveShadow = true; const c = { i, j, o, g: [], lod: -1, x: (i + 0.5) * 512 - HALF, z: (j + 0.5) * 512 - HALF }; this.setLod(c, 3); G.add(o); this.chunks.push(c); }
  },
  makeLandMat() {
    const mat = new THREE.MeshLambertMaterial({ color: 0xffffff }), M = CAVES.map(c => c.parts[0]);
    const u = { uLand: { value: this.tLand }, uAcc: { value: this.tAcc }, uRoad: { value: this.tRoad }, uGrain: { value: this.tGrain }, uNeon: U.uNeon, uTime: U.uTime, uInside: U.uInside, uMouthA: { value: M.map(p => new THREE.Vector4(...p.a, p.r - 0.1)) }, uMouthB: { value: M.map((p, i) => new THREE.Vector4(...p.b, [40.7, 32.7][i])) }, uApron: { value: APRONS.map(a => new THREE.Vector4(...a)) } };
    Object.assign(u, detUniforms(), { uSkyT: U.uSkyT, uSkyM: U.uSkyM, uSkyL: U.uSkyL });
    mat.onBeforeCompile = sh => { Object.assign(sh.uniforms, u); sh.vertexShader = 'varying vec3 vW;\nvarying vec3 vWN;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vW = position; vWN = normal;'); sh.fragmentShader = landLight(LAND_F + sh.fragmentShader.replace('#include <color_fragment>', LAND_C)); }; return mat;
  },
  chunkGeo(c, L) {
    const s = 1 << L, n = 64 / s, w = n + 1, tot = w * w + w * 4, P = new Float32Array(tot * 3), Q = new Int8Array(tot * 4), drop = 5 * s; let k = 0;
    const put = (i, j, dy) => { const gi = c.i * 64 + i * s, gj = c.j * 64 + j * s, o = gj * GV + gi, e = Math.min(s, 2), dx = HGT[gj * GV + Math.max(0, gi - e)] - HGT[gj * GV + Math.min(GN, gi + e)], dz = HGT[Math.max(0, gj - e) * GV + gi] - HGT[Math.min(GN, gj + e) * GV + gi], u = 2 * e * CELL, l = Math.hypot(dx, u, dz); P[k * 3] = gi * CELL - HALF; P[k * 3 + 1] = HGT[o] - dy; P[k * 3 + 2] = gj * CELL - HALF; Q[k * 4] = 127 * dx / l; Q[k * 4 + 1] = 127 * u / l; Q[k * 4 + 2] = 127 * dz / l; k++; };
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) put(i, j, 0);
    for (let q = 0; q <= n; q++) put(q, 0, drop); for (let q = 0; q <= n; q++) put(q, n, drop); for (let q = 0; q <= n; q++) put(0, q, drop); for (let q = 0; q <= n; q++) put(n, q, drop);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Q, 4, true)); g.setIndex(this.lodIndex(L)); g.computeBoundingSphere(); return g;
  },
  lodIndex(L) {
    const I = this._ix || (this._ix = []); if (I[L]) return I[L]; const n = 64 >> L, w = n + 1, id = [], at = (i, j) => j * w + i;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = at(i, j), b = at(i + 1, j), c = at(i, j + 1), d = at(i + 1, j + 1); id.push(a, c, b, b, c, d); }
    [[q => at(q, 0), 1], [q => at(q, n), 0], [q => at(0, q), 0], [q => at(n, q), 1]].forEach(([f, flip], e) => { const k = w * w + e * w; for (let q = 0; q < n; q++) { const a = f(q), b = f(q + 1), c = k + q, d = c + 1; if (flip) id.push(a, b, c, b, d, c); else id.push(a, c, b, b, c, d); } });
    return (I[L] = new THREE.BufferAttribute(new Uint16Array(id), 1));
  },
  setLod(c, L) { if (!c.g[L]) c.g[L] = this.chunkGeo(c, L); c.o.geometry = c.g[L]; c.lod = L; },
  /** Picks each tile's detail for a camera. all: build what is missing now, not a little a frame. */
  updateLand(x, y, z, all) {
    let left = all ? 999 : 2; const k = this.detail * this.landK;
    for (const c of this.chunks) { const d = Math.hypot(Math.max(0, Math.abs(x - c.x) - 256), Math.max(0, Math.abs(z - c.z) - 256), Math.max(0, y - 300) * 0.8), L = d < 330 * k ? 0 : d < 900 * k ? 1 : d < 2200 * k ? 2 : 3; if (L === c.lod) continue; if (c.g[L]) this.setLod(c, L); else if (left > 0) { left--; this.setLod(c, L); } }
  },

  // ---- Sky and light ----
  buildSky(scene, renderer) {
    this.sun = new THREE.DirectionalLight(0xffffff, 1.5); this.hemi = new THREE.HemisphereLight(0xffffff, 0x111122, 1); scene.add(this.sun, this.sun.target, this.hemi); scene.fog = new THREE.FogExp2(0x101840, 0.0002);
    if (!CHEAP) { this.sun.castShadow = true; const s = this.sun.shadow; s.mapSize.set(2048, 2048); s.camera.near = 10; s.camera.far = 760; s.bias = -0.0005; s.normalBias = 0.22; s.radius = 1.6; }
    this.head = new THREE.SpotLight(0xe6f4ff, 0, 150, 0.52, 0.75, 0.6); this.lamp = new THREE.PointLight(0xffd9a8, 0, 34, 1.3); scene.add(this.head, this.head.target, this.lamp);
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uSkyT: U.uSkyT, uSkyM: U.uSkyM, uSkyL: U.uSkyL, uTime: U.uTime, uStars: U.uStars, uSunD: U.uSunD, uSunC: U.uSunC, uFlash: U.uFlash, uInside: U.uInside }, vertexShader: 'varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }', fragmentShader: GLSL_SKY + `
uniform float uTime, uStars, uFlash, uInside; uniform vec3 uSunD, uSunC; varying vec3 vD;
void main() {
  vec3 d = normalize(vD), c = skyCol(d); float s = dot(d, uSunD); if (s > 0.6) c += uSunC * (pow(s, 900.0) * 6.0 + pow(s, 24.0) * 0.12);
  // The planet: a ball of meridians and parallels, with a ring.
  vec3 P = vec3(-0.6177, 0.3985, -0.6779); if (dot(d, P) > 0.86) {
    vec3 X = normalize(cross(vec3(0.25, 1.0, 0.0), P)), Y = cross(P, X); vec2 q = vec2(dot(d, X), dot(d, Y)) / 0.2; float r = length(q), fr = max(fwidth(r), 1e-6); vec3 pc = vec3(0.16, 0.5, 1.0);
    if (r < 1.0) { vec3 n = vec3(q, sqrt(1.0 - r * r)); float lit = clamp(dot(n, vec3(0.7206, 0.5147, 0.4632)), 0.0, 1.0); n = vec3(n.x, n.y * 0.9131 - n.z * 0.4078, n.y * 0.4078 + n.z * 0.9131); float la = asin(clamp(n.y, -1.0, 1.0)) * 5.7296, lo = atan(n.x, n.z) * 3.8197 + uTime * 0.05, fa = max(fwidth(la), 1e-5), fo = clamp(fwidth(lo), 1e-5, 0.4), L = max(1.0 - smoothstep(0.0, fa * 1.6, abs(fract(la) - 0.5)), (1.0 - smoothstep(0.0, fo * 1.6, abs(fract(lo) - 0.5))) * smoothstep(0.99, 0.9, abs(n.y))); c = mix(c, c * 0.25 + pc * (0.05 + 0.2 * lit), 1.0 - smoothstep(1.0 - fr, 1.0, r)) + pc * L * (0.18 + 0.9 * lit) * (0.35 + 0.65 * uStars); }
    c += pc * (exp(-abs(r - 1.0) * 14.0) * 0.32) * (0.4 + 0.6 * uStars);
    vec2 e = vec2(q.x * 0.94 + q.y * 0.34, (q.y * 0.94 - q.x * 0.34) * 4.2); float rr = length(e), band = smoothstep(1.42, 1.46, rr) * (1.0 - smoothstep(2.2, 2.26, rr)) * (0.35 + 0.65 * step(0.4, fract(rr * 9.0))) * (r < 1.0 && e.y > 0.0 ? 0.0 : 1.0); c += mix(vec3(0.95, 0.25, 0.8), vec3(0.35, 0.3, 1.0), smoothstep(1.45, 2.2, rr)) * band * (0.1 + 0.1 * step(0.5, fract(rr * 3.1 + 0.2))) * (0.35 + 0.65 * uStars); }
  // Curves of sine along the sky.
  if (d.y > 0.3 && d.y < 0.72) { float az = atan(d.x, d.z); for (int i = 1; i < 4; i++) { float k = float(i), f = 0.3 + 0.1 * k + 0.045 * sin(az * 3.0 * k + uTime * 0.12 * k) / k, w = abs(d.y - f); c += mix(vec3(0.1, 0.9, 0.8), vec3(0.6, 0.3, 1.0), k * 0.33) * (exp(-w * 260.0) * 0.16 + exp(-w * 26.0) * 0.022) * uStars * smoothstep(0.3, 0.36, d.y) * smoothstep(0.72, 0.66, d.y); } }
  c += vec3(0.5, 0.6, 0.8) * uFlash * (0.4 + 0.6 * d.y); gl_FragColor = vec4(c * (1.0 - uInside), 1.0);
}` });
    const dome = this.sky = new THREE.Group(), ball = new THREE.Mesh(new THREE.SphereGeometry(4000, 48, 32), m); ball.renderOrder = 9; dome.add(ball); ball.frustumCulled = false;
    const n = 1900, p = [], cs = [], r = mulberry(31); for (let i = 0; i < n; i++) { const a = r() * TAU, y = 0.02 + 0.98 * Math.pow(r(), 0.8), q = Math.sqrt(1 - y * y), v = 0.25 + 0.75 * Math.pow(r(), 5); p.push(Math.cos(a) * q * 3900, y * 3900, Math.sin(a) * q * 3900); cs.push(v * (0.75 + 0.25 * r()), v * 0.9, v); }
    // Constellations in the shape of symbols: Σ, π, √, ∞, Δ and an integral sign, as dots joined by lines.
    const shapes = [[[1, 1], [-1, 1], [0.2, 0], [-1, -1], [1, -1]], [[-1, 0.7], [1, 0.75], null, [-0.45, 0.72], [-0.6, -1], null, [0.45, 0.74], [0.5, -0.7], [0.8, -1]], [[-1.1, 0], [-0.8, 0.15], [-0.4, -1], [0, 1], [1.2, 1]], [[0, 0], [0.5, 0.45], [1, 0.4], [1.2, 0], [1, -0.4], [0.5, -0.45], [0, 0], [-0.5, 0.45], [-1, 0.4], [-1.2, 0], [-1, -0.4], [-0.5, -0.45], [0, 0]], [[0, 1], [0.95, -0.8], [-0.95, -0.8], [0, 1]], [[0.7, 0.9], [0.4, 1.15], [0.1, 0.8], [-0.1, -0.8], [-0.4, -1.15], [-0.7, -0.9]]], at = [[0.9, 0.55], [2.4, 0.75], [3.5, 0.5], [4.6, 0.62], [5.6, 0.85], [0, 1.0]], lp = [];
    shapes.forEach((s, i) => { const [az, el] = at[i], D = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)), X = new THREE.Vector3().crossVectors(D, new THREE.Vector3(0, 1, 0)).normalize(), Y = new THREE.Vector3().crossVectors(X, D); let last = null; for (const q of s) { if (!q) { last = null; continue; } const v = D.clone().addScaledVector(X, q[0] * 0.13).addScaledVector(Y, q[1] * 0.13).normalize().multiplyScalar(3850); p.push(v.x, v.y, v.z); cs.push(1.1, 1.4, 1.7); if (last) lp.push(last.x, last.y, last.z, v.x, v.y, v.z); last = v; } });
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); sg.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3)); this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, map: softDot(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); const far = q => { q.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <fog_vertex>', 'gl_Position.z = gl_Position.w * 0.9999999;\n#include <fog_vertex>'); }; }; far(this.stars.material); // behind everything, however far that is
    this.stars.frustumCulled = false; this.stars.renderOrder = -4; dome.add(this.stars);
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); this.signs = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x3f7fd8, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); far(this.signs.material); this.signs.renderOrder = -4; this.signs.frustumCulled = false; dome.add(this.signs); scene.add(dome);
    this.renderer = renderer; this.envs = {};
  },
  /** What shiny things mirror under a sky: its colours, the sun, the ground, and at night long strips of light like a studio's. Made once for each sky. */
  makeEnv(name) {
    if (!this.renderer || this.envs[name]) return this.envs[name]; const k = SKIES[name], S = new THREE.Scene(), C = c => new THREE.Color(c), E = (c, n) => new THREE.MeshBasicMaterial({ color: C(c).multiplyScalar(n), side: THREE.DoubleSide }), day = k.day || 0;
    S.add(new THREE.Mesh(new THREE.SphereGeometry(60, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { uSkyT: { value: C(k.top) }, uSkyM: { value: C(k.mid) }, uSkyL: { value: C(k.low) }, uD: { value: new THREE.Vector3(...k.dir).normalize() }, uS: { value: C(k.sun) }, uG: { value: C(k.ground || k.dn) }, uK: { value: day ? 1 : 1.25 }, uDay: { value: day }, uCl: { value: new THREE.Vector4(...['r', 'g', 'b'].map(c => C(k.low)[c] * 0.55 + C(k.sun)[c] * k.sunI * 0.08), day ? k.veil || 0 : 0) } }, vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: GLSL_SKY + 'uniform vec3 uD, uS, uG; uniform vec4 uCl; uniform float uK, uDay; varying vec3 d; void main() { vec3 n = normalize(d); vec3 c = skyCol(n) * uK; c = mix(c, uCl.rgb, uCl.a * smoothstep(0.03, 0.22, n.y)); /* the clouds, or all shade would be blue */ float s = max(dot(n, uD), 0.0); c += uS * (pow(s, 260.0) * mix(3.0, 26.0, uDay) + pow(s, 12.0) * mix(0.1, 0.35, uDay)); vec3 g = uG * mix(0.55, 1.0, uDay); c = mix(c, g, smoothstep(0.015, -0.03, n.y)); c += uSkyL * exp(-abs(n.y - 0.02) * 22.0) * mix(0.9, 0.12, uDay); gl_FragColor = vec4(c, 1.0); }' })));
    if (k.gleam) for (const [c, n, x, y, z, w, h] of [[0xcfe4ff, 3, 0, 42, 4, 26, 5], [0x9fdcff, 3, -44, 13, 0, 74, 1.2], [0xff8ae0, 2, 44, 12, 4, 74, 1.2], [0xffffff, 2.4, 8, 21, -44, 44, 1.2], [0x7fe8ff, 1.8, -10, 9, 46, 46, 1.2], [0xffc27a, 2, 30, 7, 34, 8, 2], [0xffffff, 1.2, -32, 30, -20, 4, 12]]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), E(c, n * k.gleam)); o.position.set(x, y, z); o.lookAt(0, 0, 0); S.add(o); }
    if (k.gleam) { const R = mulberry(64), hue = [0x19e3ff, 0xff2bd6, 0xffb020, 0x8a5bff, 0x24ffb0, 0xffffff]; for (let i = 0; i < 70; i++) { const a = R() * TAU, e = 0.02 + 0.32 * R() * R(), o = new THREE.Mesh(new THREE.PlaneGeometry(1.2 + R() * 5, 0.6 + R() * 2.2), E(hue[Math.floor(R() * 6)], (1.2 + 3 * R()) * k.gleam)); o.position.set(Math.cos(a) * 50, 50 * e, Math.sin(a) * 50); o.lookAt(0, 0, 0); S.add(o); } } // the lights of a town along the horizon
    const pm = this.pm || (this.pm = new THREE.PMREMGenerator(this.renderer)), old = this.renderer.getRenderTarget(); const t = pm.fromScene(S, 0.012).texture; this.renderer.setRenderTarget(old); S.traverse(o => { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); } }); return (this.envs[name] = t);
  },
  /** Works out a sky ahead of time, for one that changes in the middle of a fight. */
  readySky(name) { const k = SKIES[name]; if (!k) return; this.makeEnv(name); SURF.shade(new THREE.Vector3(...k.dir).normalize(), true); },
  /** Changes the hour or the weather. */
  setSky(name) { const k = SKIES[name] || SKIES.night; this.sky0 = name; this.skyK = k; U.uSkyT.value.set(k.top); U.uSkyM.value.set(k.mid); U.uSkyL.value.set(k.low); U.uSunC.value.set(k.sun); U.uSunD.value.set(...k.dir).normalize(); U.uStars.value = k.stars; SEA_K = k.sea; this.sun.color.set(k.sun); this.hemi.color.set(k.up); this.hemi.groundColor.set(k.dn); this.scene.fog.color.set(k.low); this.rainK = k.rain || 0; this.stars.material.opacity = k.stars; this.signs.material.opacity = 0.35 * k.stars; const q = (a, d) => (a == null ? d : a); U.uCloudK.value = q(k.cloudK, 0); U.uWet.value = q(k.wet, 0); U.uLamps.value = q(k.lamps, 0); U.uShine.value = q(k.shine, 1); U.uDustK.value = q(k.dust, 0.22); U.uWear.value = q(k.wear, 0.3); if (k.dustC) U.uDustC.value.set(k.dustC); SURF.shade(U.uSunD.value); if (this.renderer) this.scene.environment = this.makeEnv(name); },

  // ---- Sea ----
  /** The sea's sheet: rings round the camera, wider the farther out. */
  seaGeo() {
    const R = [0]; for (let r = 3; r < 9500; r *= 1.115) R.push(r); const A = 104, P = [], id = [], ce = []; R.forEach((r, i) => { for (let a = 0; a < A; a++) { P.push(Math.cos(a * TAU / A) * r, 0, Math.sin(a * TAU / A) * r); ce.push(Math.max(r * TAU / A, i ? r - R[i - 1] : 1)); } });
    for (let i = 0; i + 1 < R.length; i++) for (let a = 0; a < A; a++) { const b = (a + 1) % A, p = i * A + a, q = i * A + b, s = p + A, t = q + A; id.push(p, q, s, q, t, s); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aCell', new THREE.Float32BufferAttribute(ce, 1)); g.setIndex(id); return g;
  },
  buildSea(G) {
    const g = this.seaGeo(), W4 = WAVES.map(w => new THREE.Vector4(w.a, w.kx, w.kz, w.w)), m = new THREE.ShaderMaterial({ uniforms: { uW: { value: W4 }, uSeaT: U.uSeaT, uSeaK: U.uSeaK, uSkyT: U.uSkyT, uSkyM: U.uSkyM, uSkyL: U.uSkyL, uSunD: U.uSunD, uSunC: U.uSunC, uFogD: U.uFogD, uRoad: { value: this.tRoad }, uAcc: { value: this.tAcc }, uGrain: { value: this.tGrain }, uNeon: U.uNeon, uTime: U.uTime },
      vertexShader: 'attribute float aCell; uniform vec4 uW[4]; uniform float uSeaT, uSeaK; varying vec3 vW; void main() { vec3 p = (modelMatrix * vec4(position, 1.0)).xyz; float h = 0.0; for (int i = 0; i < 4; i++) { vec4 w = uW[i]; float L = 6.2832 / length(w.yz); h += w.x * sin(w.y * p.x + w.z * p.z - w.w * uSeaT) * smoothstep(L * 0.55, L * 0.22, aCell); } p.y += h * uSeaK; vW = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }',
      fragmentShader: GLSL_SKY + `uniform vec4 uW[4]; uniform float uSeaT, uSeaK, uFogD, uNeon, uTime; uniform vec3 uSunD, uSunC; uniform sampler2D uRoad, uAcc, uGrain; varying vec3 vW;
void main() {
  vec3 V = vW - cameraPosition; float dist = length(V); V /= dist; vec2 g = vec2(0.0); float h = 0.0;
  for (int i = 0; i < 4; i++) { vec4 w = uW[i]; float ph = w.y * vW.x + w.z * vW.z - w.w * uSeaT; g += w.x * cos(ph) * w.yz; h += w.x * sin(ph); }
  vec2 rp = vW.xz; for (int i = 0; i < 4; i++) { float a = 0.7 + float(i) * 1.9, k = 1.1 + float(i) * 0.83; vec2 d = vec2(cos(a), sin(a)); g += d * cos(dot(d, rp) * k - uSeaT * (2.0 + float(i) * 0.7)) * 0.045 * smoothstep(420.0, 20.0, dist); }
  vec3 N = normalize(vec3(-g.x * uSeaK, 1.0, -g.y * uSeaK)); N = normalize(mix(N, vec3(0.0, 1.0, 0.0), smoothstep(300.0, 2600.0, dist) * 0.8));
  float F = 0.03 + 0.97 * pow(1.0 - clamp(dot(-V, N), 0.0, 1.0), 5.0); vec3 R = reflect(V, N); R.y = abs(R.y); vec3 c = mix(uSkyM * 0.1 + vec3(0.0, 0.018, 0.035), skyCol(R), F * 0.85);
  float s = max(dot(R, uSunD), 0.0); c += uSunC * (pow(s, 420.0) * 3.0 + pow(s, 40.0) * 0.12);
  vec2 uvL = (vW.xz + 4100.0) / 8200.0; bool inMap = max(abs(vW.x), abs(vW.z)) < 4090.0; float deep = inMap ? -texture2D(uRoad, uvL).b : 38.0; vec3 acc = (inMap ? texture2D(uAcc, uvL).rgb : vec3(0.07, 0.62, 1.0)) * uNeon;
  float crest = smoothstep(0.55, 1.15, h) * smoothstep(500.0, 30.0, dist); c += vec3(0.25, 0.55, 0.7) * crest * 0.22 * texture2D(uGrain, vW.xz * 0.06).r;
  float hl = h * uSeaK / 0.4, fh = max(fwidth(hl), 1e-5), iso = (1.0 - smoothstep(0.02, 0.02 + fh * 1.4, abs(fract(hl) - 0.5))) * clamp(1.3 - fh * 3.0, 0.0, 1.0) * smoothstep(260.0, 30.0, dist); c += acc * iso * 0.3;
  if (deep < 30.0) { float q = pow(max(deep, 0.0), 0.62) * 1.25 - uTime * 0.22, fq = max(fwidth(q), 1e-5); c += acc * (1.0 - smoothstep(0.03, 0.03 + fq * 1.5, abs(fract(q) - 0.5))) * clamp(1.3 - fq * 3.0, 0.0, 1.0) * smoothstep(30.0, 2.0, deep) * 0.6; c = mix(c, vec3(0.32, 0.55, 0.66), smoothstep(1.1, 0.1, deep + 0.4 * sin(uTime * 0.9 + vW.x * 0.05)) * 0.5); }
  vec2 fp = max(fwidth(vW.xz), vec2(1e-4)), q2 = abs(fract(vW.xz / 128.0 - 0.5) - 0.5) * 128.0, l2 = (1.0 - smoothstep(vec2(0.12), vec2(0.12) + fp * 1.4, q2)) * clamp(1.3 - fp / 16.0, 0.0, 1.0); c += acc * max(l2.x, l2.y) * 0.22;
  c = mix(c, uSkyL, 1.0 - exp(-uFogD * uFogD * dist * dist)); gl_FragColor = vec4(c, 1.0);
}` });
    this.sea = new THREE.Mesh(g, m); this.sea.frustumCulled = false; this.sea.renderOrder = 6; G.add(this.sea);
  },

  // ---- Caves ----
  buildCave(c, G) { // surface nets: a corner grid of distances, a point in every cell the wall passes through, joined into quads
    const s = 2.7, x0 = c.x0 - s, y0 = c.y0 - s, z0 = c.z0 - s, nx = Math.ceil((c.x1 - x0) / s) + 2, ny = Math.ceil((c.y1 - y0) / s) + 2, nz = Math.ceil((c.z1 - z0) / s) + 2, F = new Float32Array(nx * ny * nz).fill(9);
    const at = (x, y, z) => ((x) * nz + z) * ny + y; // x, then z, then y
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { const x = x0 + i * s, z = z0 + k * s; let near = 1e9; for (const p of c.parts) { let d; if (p.b) { const ax = p.b[0] - p.a[0], az = p.b[2] - p.a[2], t = clamp(((x - p.a[0]) * ax + (z - p.a[2]) * az) / (ax * ax + az * az || 1), 0, 1); d = Math.hypot(x - p.a[0] - ax * t, z - p.a[2] - az * t) - p.r; } else d = (Math.hypot((x - p.a[0]) / p.rx, (z - p.a[2]) / p.rz) - 1) * Math.min(p.rx, p.rz); near = Math.min(near, d); } if (near > 9) continue; const f = c.floor(x, z); for (let j = 0; j < ny; j++) { const y = y0 + j * s; F[at(i, j, k)] = Math.max(c.sdf(x, y, z), f - y); } }
    const vid = new Int32Array(nx * ny * nz).fill(-1), P = [], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], q = new Float32Array(8);
    for (let i = 0; i + 1 < nx; i++) for (let k = 0; k + 1 < nz; k++) for (let j = 0; j + 1 < ny; j++) {
      let mask = 0; for (let b = 0; b < 8; b++) { q[b] = F[at(i + (b & 1), j + (b >> 1 & 1), k + (b >> 2))]; if (q[b] < 0) mask |= 1 << b; } if (mask === 0 || mask === 255) continue; let x = 0, y = 0, z = 0, n = 0;
      for (const [a, b] of E) { if ((q[a] < 0) === (q[b] < 0)) continue; const t = q[a] / (q[a] - q[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++; } vid[at(i, j, k)] = P.length / 3; P.push(x0 + (i + x / n) * s, y0 + (j + y / n) * s, z0 + (k + z / n) * s);
    }
    const id = [], quad = (a, b, d, e, flip) => { if (a < 0 || b < 0 || d < 0 || e < 0) return; const mx = (P[a * 3] + P[d * 3]) / 2, my = (P[a * 3 + 1] + P[d * 3 + 1]) / 2, mz = (P[a * 3 + 2] + P[d * 3 + 2]) / 2; if (heightAt(mx, mz) < my + 0.15) return; flip ? id.push(a, d, b, a, e, d) : id.push(a, b, d, a, d, e); };
    for (let i = 1; i + 1 < nx; i++) for (let k = 1; k + 1 < nz; k++) for (let j = 1; j + 1 < ny; j++) { const o = F[at(i, j, k)] < 0; if (o !== F[at(i + 1, j, k)] < 0) quad(vid[at(i, j - 1, k - 1)], vid[at(i, j, k - 1)], vid[at(i, j, k)], vid[at(i, j - 1, k)], o); if (o !== F[at(i, j + 1, k)] < 0) quad(vid[at(i - 1, j, k - 1)], vid[at(i - 1, j, k)], vid[at(i, j, k)], vid[at(i, j, k - 1)], o); if (o !== F[at(i, j, k + 1)] < 0) quad(vid[at(i - 1, j - 1, k)], vid[at(i, j - 1, k)], vid[at(i, j, k)], vid[at(i - 1, j, k)], o); }
    // Lamps along the tunnels and in the halls, baked into the walls' colours.
    const L = c.lamps = [], R = mulberry(c.id.length * 77), tone = [new THREE.Color(0x19d8ff), new THREE.Color(0xff3a50), new THREE.Color(0xb04cff), new THREE.Color(0xffa030)];
    for (const p of c.parts) { if (p.b) { const len = Math.hypot(p.b[0] - p.a[0], p.b[2] - p.a[2]), n = Math.max(1, Math.round(len / 34)); for (let i = 0; i < n; i++) { const t = (i + 0.7) / n; L.push({ x: lerp(p.a[0], p.b[0], t), y: lerp(p.a[1], p.b[1], t) + p.r * 0.62, z: lerp(p.a[2], p.b[2], t), c: tone[0], r: 17, k: 1.15 }); } } else for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + R(), col = tone[i % 3 === 0 ? 1 : i % 3 === 1 ? 2 : 0]; L.push({ x: p.a[0] + Math.cos(a) * p.rx * 0.66, y: p.a[1] + p.ry * 0.12, z: p.a[2] + Math.sin(a) * p.rz * 0.66, c: col, r: 13 + p.rx * 0.24, k: 1.25 }); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(id); g.computeVertexNormals(); const N = g.attributes.normal, C = new Float32Array(P.length);
    for (let v = 0; v < P.length / 3; v++) { let r = 0.035, gg = 0.045, b = 0.09; for (const l of L) { const dx = l.x - P[v * 3], dy = l.y - P[v * 3 + 1], dz = l.z - P[v * 3 + 2], d = Math.hypot(dx, dy, dz); if (d > l.r * 3.4) continue; const w = l.k * Math.max(0, 0.35 + 0.65 * (dx * N.getX(v) + dy * N.getY(v) + dz * N.getZ(v)) / (d || 1)) / (1 + Math.pow(d / l.r * 1.9, 2)); r += l.c.r * w; gg += l.c.g * w; b += l.c.b * w; } C[v * 3] = r; C[v * 3 + 1] = gg; C[v * 3 + 2] = b; }
    g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeBoundingSphere();
    const mat = this.caveMat || (this.caveMat = this.makeCaveMat()), o = new THREE.Mesh(g, mat); G.add(o); c.mesh = o;
  },
  makeCaveMat() {
    const m = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, flatShading: true }), noSun = THREE.ShaderChunk.lights_fragment_begin.replace(/NUM_DIR_LIGHTS/g, '0');
    m.onBeforeCompile = sh => { Object.assign(sh.uniforms, { uGrain: { value: this.tGrain }, uNeon: U.uNeon, uTime: U.uTime }); sh.vertexShader = 'varying vec3 vW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vW = position;');
      sh.fragmentShader = 'uniform sampler2D uGrain; uniform float uNeon, uTime; varying vec3 vW;\n' + sh.fragmentShader.replace('#include <lights_fragment_begin>', noSun).replace('#include <color_fragment>', 'vec3 lamp = vColor.rgb; { float gr = texture2D(uGrain, vW.xz * 0.13 + vW.y * 0.07).r; diffuseColor.rgb = vec3(0.12, 0.125, 0.17) * (0.5 + gr); }').replace('#include <emissivemap_fragment>', `
  { float fy = max(fwidth(vW.y), 1e-4), y2 = abs(fract(vW.y / 2.0 - 0.25) - 0.5) * 2.0, L = (1.0 - smoothstep(0.02, 0.02 + fy * 1.4, y2)) * clamp(1.5 - fy / 0.35, 0.0, 1.0); vec3 fn = cross(dFdx(vW), dFdy(vW)); fn /= max(length(fn), 1e-12); L *= smoothstep(0.98, 0.9, abs(fn.y)); vec2 fp = max(fwidth(vW.xz), vec2(1e-4)), q = abs(fract(vW.xz / 8.0 - 0.5) - 0.5) * 8.0, g = (1.0 - smoothstep(vec2(0.03), vec2(0.03) + fp * 1.4, q)) * clamp(1.3 - fp, 0.0, 1.0); L += max(g.x, g.y) * smoothstep(0.86, 0.96, abs(fn.y)) * 0.5;
    totalEmissiveRadiance += lamp * lamp * diffuseColor.rgb * 3.4 + lamp * diffuseColor.rgb * 0.7 + (lamp * 0.7 + vec3(0.02, 0.07, 0.11)) * L * uNeon * 0.62; }`); };
    m.customProgramCacheKey = () => 'cave1'; return m;
  },

  // ---- The city ----
  buildCity(G) {
    const R = mulberry(1701), B = [], P = CITY.pitch, base = PLACES.city.y; this.towers = B;
    const put = (x, z, y, w, h, d, kind, o = {}) => { B.push({ x, z, y, w, h, d, layer: o.layer == null ? Math.floor(R() * 3) : o.layer, kind, hue: o.hue == null ? Math.floor(R() * 5) : o.hue, seed: R() }); if (!o.ghost) addBox(x, z, y, y + h, w, d); };
    const ad = (x, z, y, s, side) => { const T = 0.8, dx = side === 0 ? 1 : side === 1 ? -1 : 0, dz = side === 2 ? 1 : side === 3 ? -1 : 0; B.push({ x: x + dx * T / 2, z: z + dz * T / 2, y, w: dx ? T : s, h: s, d: dz ? T : s, layer: 3 + Math.floor(R() * 4), kind: 2, hue: Math.floor(R() * 5), seed: R() }); };
    for (let i = 0; i < CITY.n; i++) for (let j = 0; j < CITY.n; j++) {
      const cx = CITY.x - CITY.half + (i + 0.5) * P, cz = CITY.z - CITY.half + (j + 0.5) * P, mid = Math.hypot(i - 4, j - 4) / 5.6, tall = 1.35 - mid, hue = Math.floor(R() * 5);
      if (i === 4 && j === 4) { this.plaza = { x: cx, z: cz }; continue; } // the square in the middle
      if ((i === 1 && j === 6) || (i === 7 && j === 2)) { for (let q = 0; q < 14; q++) SCAT.put('jpalm', cx - 44 + R() * 88, cz - 44 + R() * 88, R() * TAU, 0.8 + R() * 0.5); continue; } // two parks
      const t = R();
      if (t < 0.3) { const w = 52 + R() * 26, d = 52 + R() * 26, h = (110 + R() * 150) * tall + 24, k = R() < 0.42 ? 1 : 0; put(cx, cz, base, 100, 13 + R() * 6, 100, 0, { hue }); put(cx, cz, base + 12, w, h, d, k, { hue }); if (R() < 0.7) put(cx, cz, base + 12 + h, w * 0.62, h * 0.24, d * 0.62, 0, { hue }); ad(cx + (R() < 0.5 ? w / 2 : 0), cz, base + 34 + R() * 30, 24, 0); if (R() < 0.6) ad(cx, cz + d / 2, base + 30 + R() * 30, 22, 2); }
      else if (t < 0.62) for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const w = 40 + R() * 12, d = 40 + R() * 12, h = (26 + R() * 80) * tall + 10; put(cx + sx * 29, cz + sz * 29, base, w, h, d, R() < 0.12 ? 1 : 0, { hue }); if (R() < 0.3) ad(cx + sx * (29 + w / 2 * (sx > 0 ? 1 : 1)), cz + sz * 29, base + 8 + R() * h * 0.3, 14, sx > 0 ? 0 : 1); }
      else if (t < 0.82) for (const s of [-1, 1]) { const h = (40 + R() * 90) * tall + 10, turn = R() < 0.5; put(cx + (turn ? s * 31 : 0), cz + (turn ? 0 : s * 31), base, turn ? 38 : 104, h, turn ? 104 : 38, R() < 0.22 ? 1 : 0, { hue }); if (R() < 0.5) ad(cx + (turn ? s * 50 : 0), cz + (turn ? 0 : s * 50), base + 12 + R() * 12, 18, turn ? (s > 0 ? 0 : 1) : (s > 0 ? 2 : 3)); }
      else for (let a = 0; a < 3; a++) for (const s of [-1, 1]) put(cx - 36 + a * 36, cz + s * 28, base, 28 + R() * 5, (16 + R() * 46) * tall + 8, 40 + R() * 8, 0, { hue });
    }
    // Lamps down both kerbs, bins and machines on the paving.
    for (let i = 0; i <= CITY.n; i++) for (let q = 0; q < CITY.n * 4; q++) { const s = -CITY.half + (q + 0.5) * 35, c = -CITY.half + i * P, e = q & 1 ? 1 : -1; SCAT.put('lamp', CITY.x + c + e * 14.2, CITY.z + s, e > 0 ? -Math.PI / 2 : Math.PI / 2, 1); SCAT.put('lamp', CITY.x + s, CITY.z + c + e * 14.2, e > 0 ? Math.PI : 0, 1); if (R() < 0.24) SCAT.put(R() < 0.5 ? 'vending' : 'dumpster', CITY.x + c - e * 15.4, CITY.z + s + 6, e > 0 ? Math.PI / 2 : -Math.PI / 2, 1); }
    for (const b of B) if (b.kind < 2 && b.w > 24 && R() < 0.7) for (let q = 0; q < 2; q++) SCAT.put(['hvac', 'tank', 'ac', 'mast'][Math.floor(R() * 4)], b.x + (R() - 0.5) * b.w * 0.6, b.z + (R() - 0.5) * b.d * 0.6, R() * TAU, 1, { y: b.y + b.h, far: 260 });
    const geo = new THREE.BoxGeometry(1, 1, 1); geo.translate(0, 0.5, 0); const o = new THREE.InstancedMesh(geo, this.makeCityMat(), B.length), aB = new Float32Array(B.length * 4), m = new THREE.Matrix4();
    B.forEach((b, i) => { m.makeScale(b.w, b.h, b.d); m.setPosition(b.x, b.y - (b.kind < 2 && b.y === base ? 0.5 : 0), b.z); o.setMatrixAt(i, m); aB.set([b.layer, b.kind, b.hue, b.seed], i * 4); }); geo.setAttribute('aB', new THREE.InstancedBufferAttribute(aB, 4)); o.computeBoundingSphere(); o.receiveShadow = o.castShadow = true; G.add(o); this.city = o;
    // Signs in light over the roofs.
    const tops = B.filter(b => b.kind < 2).sort((a, b) => b.y + b.h - a.y - a.h).slice(0, 16), SG = 'ΣπΔ∞√∫λθ'; tops.forEach((b, i) => { if (i % 2 === 0) this.addSign(G, SG[(i / 2) % 8], b.x, b.y + b.h + 26, b.z, 34, ['#ff2bd6', '#19e3ff', '#ffb020', '#7dff5a'][(i / 2) % 4]); });
    this.addSign(G, 'Σ', this.plaza.x, base + 30, this.plaza.z, 46, '#ff2bd6');
    // Traffic: lights that fly down the streets.
    const tg = forge('traffic', k => { k.box(1.9, 0.7, 4.4, 0, 0, 0, '#0d1220', { edge: 0 }); k.box(1.5, 0.12, 0.2, 0, 0.05, 2.25, '#dff3ff', { edge: 0, glow: 1 }); k.box(1.6, 0.12, 0.2, 0, 0.05, -2.25, '#ff2440', { edge: 0, glow: 1 }); k.box(1.2, 0.08, 3, 0, -0.4, 0, '#19e3ff', { edge: 0, glow: 0.8 }); }); this.traffic = new THREE.InstancedMesh(tg, hardMat({ edgeK: 0 }), 130); this.traffic.frustumCulled = false; G.add(this.traffic); this.cars = Array.from({ length: 130 }, () => ({ along: R() < 0.5, line: Math.floor(R() * 10), y: 18 + Math.floor(R() * 4) * 11 + R() * 3, s: R() * 1260, v: (16 + R() * 22) * (R() < 0.5 ? 1 : -1) }));
  },
  makeCityMat() {
    const m = new THREE.MeshLambertMaterial({ color: 0xffffff }), A = window.ART || {}, imgs = [...(A.facades || []), ...(A.ads || [])], S = 512, data = new Uint8Array(S * S * 4 * 7).fill(20), t = new THREE.DataArrayTexture(data, S, S, 7); t.format = THREE.RGBAFormat; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
    const cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d', { willReadFrequently: true });
    this.artLeft = imgs.length; imgs.forEach((uri, i) => { const im = new Image(); im.onload = () => { g.save(); g.setTransform(1, 0, 0, -1, 0, S); g.drawImage(im, 0, 0, S, S); g.restore(); data.set(g.getImageData(0, 0, S, S).data, i * S * S * 4); if (--this.artLeft === 0) t.needsUpdate = true; }; im.onerror = () => { this.artLeft--; }; im.src = uri; });
    const hues = [0x19e3ff, 0xff2bd6, 0x8a5bff, 0xffb020, 0x24ffb0].map(c => new THREE.Color(c)), u = { uFac: { value: t }, uHue: { value: hues }, uGlyph: { value: glyphTex() }, uTime: U.uTime, uNeon: U.uNeon };
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, u); sunlit(sh); sh.vertexShader = 'attribute vec4 aB; varying vec4 vB; varying vec3 vL, vS, vNo;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vS = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vL = position * vS; vNo = normal; vB = aB;');
      sh.fragmentShader = GLSL_HASH + GLSL_SHOPS + GLSL_RAIN + 'precision highp sampler2DArray; uniform sampler2DArray uFac; uniform vec3 uHue[5]; uniform float uTime, uNeon; varying vec4 vB; varying vec3 vL, vS, vNo; vec3 gGlow;\n' + sh.fragmentShader.replace('#include <color_fragment>', `
  { bool sx = abs(vNo.x) > 0.5, side = abs(vNo.y) < 0.5; float u = sx ? vL.z + vS.z * 0.5 : vL.x + vS.x * 0.5, W = sx ? vS.z : vS.x, v = vL.y, H = vS.y, kind = floor(vB.y + 0.5); vec3 hue = uHue[int(vB.z + 0.5)]; if ((sx && vNo.x > 0.0) || (!sx && vNo.z < 0.0)) u = W - u;
    vec2 uv = kind > 1.5 ? vec2(u / W, v / H) : vec2(u / 25.0 + vB.w * 5.0, v / 25.0 + vB.w * 3.0); vec3 f = texture(uFac, vec3(uv, floor(vB.x + 0.5))).rgb; float mx = max(f.r, max(f.g, f.b)), fu = fwidth(u) + 1e-4, fv = fwidth(v) + 1e-4; gGlow = vec3(0.0);
    if (side) {
      diffuseColor.rgb = f * 0.5 + vec3(0.012, 0.014, 0.024);
      if (kind > 1.5) { gGlow = f * f * 1.5 + f * 0.25; gGlow *= 0.85 + 0.15 * step(0.08, fract(v * 1.5 - uTime * 0.6)); }
      else if (kind > 0.5) { vec2 c = vec2(u / 1.7, v / 2.3); float r = codeRain(c, uTime), far = clamp(1.6 - max(fu, fv) * 1.6, 0.0, 1.0); float cx = floor(u / 5.1), h1s = hash1(vec2(cx, vB.w * 37.0)), st = pow(1.0 - fract(v / (46.0 + 50.0 * h1s) + uTime * (0.05 + 0.1 * h1s) + h1s * 9.0), 3.0) * step(0.2, h1s) * smoothstep(0.0, 0.3, fract(u / 5.1)); gGlow = hue * (r * 1.7 * far + (1.0 - far) * (0.42 * st * clamp(6.0 / fu, 0.0, 1.0) + 0.05) + 0.015); diffuseColor.rgb = vec3(0.012, 0.016, 0.026); }
      else { gGlow = f * smoothstep(0.16, 0.75, mx) * 1.25; if (v < 5.0) { vec2 cc = vWp.xz - vec2(${CITY.x}.0, ${CITY.z}.0); float wu = sx ? cc.y : cc.x, sc = floor(wu / 6.0), hs = hash1(vec2(sc, shopLine(cc, sx, -sign(sx ? vNo.x : vNo.z)) * 5.0 + 1.0)); vec3 sh2 = hueOf(hs); float fx = fract(wu / 6.0); gGlow = sh2 * (step(0.08, fx) * step(fx, 0.92) * (step(0.6, v) * step(v, 3.0) * (0.1 + 0.3 * smoothstep(0.6, 3.0, v)) * (0.55 + 0.45 * step(0.06, abs(fx - 0.5))) * (0.45 + 0.55 * step(0.35, hash1(floor(vec2(u * 1.6, v * 1.7)) + sc * 3.0) + step(1.9, v))) + step(3.5, v) * step(v, 4.5) * (0.45 + 0.75 * step(0.45, hash1(floor(vec2(u * 2.2, v * 2.5)) + sc))))) * step(0.25, hs); diffuseColor.rgb = vec3(0.02, 0.022, 0.035); } }
      float eu = min(u, W - u), ev = H - v; gGlow += hue * uNeon * (max((1.0 - smoothstep(0.1, 0.1 + fu * 1.6, eu)) * clamp(2.2 / fu, 0.0, 1.0), (1.0 - smoothstep(0.16, 0.16 + fv * 1.6, ev)) * clamp(2.2 / fv, 0.0, 1.0)) * 1.25 + exp(-min(eu, ev) * 1.4) * 0.09);
    } else { vec2 e = vS.xz * 0.5 - abs(vL.xz), q = abs(fract(vL.xz / 4.0) - 0.5) * 4.0, fw = max(fwidth(vL.xz), vec2(1e-4)); diffuseColor.rgb = vec3(0.03, 0.034, 0.055); float ed = min(e.x, e.y); gGlow = hue * uNeon * (1.0 - smoothstep(0.12, 0.12 + max(fw.x, fw.y) * 1.5, ed)) * 1.2 + hue * 0.03; }
  }`).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += gGlow;'); };
    return m;
  },
  /** A symbol made of light that turns in the air. */
  addSign(G, ch, x, y, z, size, color) {
    const S = this._signs || (this._signs = {}), key = ch + color; if (!S[key]) S[key] = canvasTex(256, 256, (g, w, h) => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 190px ' + MATH_FONT; g.shadowColor = color; g.shadowBlur = 26; g.strokeStyle = color; g.lineWidth = 5; for (let i = 0; i < 3; i++) g.strokeText(ch, w / 2, h / 2 + 8); g.globalAlpha = 0.16; g.fillStyle = color; g.fillText(ch, w / 2, h / 2 + 8); }, { clamp: true });
    const o = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: S[key], transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: true })); o.material.color.setScalar(1.6); o.position.set(x, y, z); G.add(o); const e = { o, y, rate: 0.25 + (x % 7) * 0.01 }; this.holos.push(e); return e;
  },
  /** A column of falling code round a place the enemy holds. */
  addPillar(G, x, y, z, r, h, color) {
    const u = { uC: { value: new THREE.Color(color) }, uK: { value: 1 }, uTime: U.uTime, uGlyph: { value: glyphTex() }, uR: { value: r }, uH: { value: h } }, g = new THREE.CylinderGeometry(r, r, h, 48, 1, true); g.translate(0, h / 2, 0);
    const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 vUv; varying float vD, vF; void main() { vUv = uv; vec4 p = modelViewMatrix * vec4(position, 1.0); vD = -p.z; vF = abs(normalize(normalMatrix * normal).z); gl_Position = projectionMatrix * p; }', fragmentShader: GLSL_HASH + GLSL_RAIN + 'uniform vec3 uC; uniform float uK, uTime, uR, uH; varying vec2 vUv; varying float vD, vF; void main() { float cell = 5.0; vec2 p = vec2((gl_FrontFacing ? vUv.x : 1.0 - vUv.x) * floor(6.2832 * uR / cell), vUv.y * uH / (cell * 1.3)); float g = codeRain(p, uTime * 0.6) * step(0.55, hash1(vec2(floor(p.x), 3.0))), far = smoothstep(2600.0, 700.0, vD); float a = (g * far + (1.0 - far) * 0.09 * vF * vF * vF + 0.012 * vF) * pow(max(1.0 - vUv.y, 0.0), 1.3) * smoothstep(30.0, 160.0, vD); gl_FragColor = vec4(uC * a * uK * 0.8, 1.0); }' })); o.position.set(x, y, z); o.renderOrder = 3; G.add(o); const e = { o, k: 1, on: 1, u }; this.pillars.push(e); return e;
  },

  // ---- Things that grow and lie about ----
  sowWild() {
    const R = mulberry(88), road = (x, z) => Math.abs(LAND.road[Math.round((z + HALF) / CELL) * GV + Math.round((x + HALF) / CELL)]) < 22, taken = (x, z) => { for (const k in PLACES) { const p = PLACES[k]; if (p.r0 && k !== 'academy' && Math.hypot(x - p.x, z - p.z) < p.r0 + 20) return true; } return Math.max(Math.abs(x - CITY.x), Math.abs(z - CITY.z)) < CITY.half + 40 || (Math.abs(x) < 640 && z > -520 && z < 680) || road(x, z); };
    for (let i = 0; i < 5200; i++) { const x = -1250 + R() * 5050, z = -3850 + R() * 7650, h = heightAt(x, z); if (h < 2.2 || taken(x, z)) continue; const d = desertAt(x, z), n = normalAt(x, z, _nrm).y, f = fbm(x / 330 + 7, z / 330, 2); if (n < 0.8 || h > 330) continue; if (d > 0.5) { if (R() < 0.3) SCAT.put('jrock', x, z, R() * TAU, 0.8 + R() * R() * 3.4, { solid: 1 }); else if (R() < 0.05) SCAT.put('jpalm', x, z, R() * TAU, 0.7 + R() * 0.4); } else if (f > 0.12 || h < 7) SCAT.put('jpalm', x, z, R() * TAU, 0.75 + R() * 0.65); else if (f < -0.22) SCAT.put('jshroom', x, z, R() * TAU, 1.4 + R() * 3.4); else if (R() < 0.12) SCAT.put('jrock', x, z, R() * TAU, 0.7 + R() * 1.8, { solid: 1 }); }
    for (const i of ISLETS) for (let q = 0; q < 14; q++) { const a = R() * TAU, r = R() * i.r * 0.75, x = i.x + Math.cos(a) * r, z = i.z + Math.sin(a) * r; if (heightAt(x, z) > 2.4) SCAT.put('jpalm', x, z, R() * TAU, 0.7 + R() * 0.5); }
    for (const r of ROADS) { const P = ROAD[r.id]; for (let k = 5; k < P.length - 3; k += 12) { const p = P[k], e = (k / 12 | 0) % 2 ? 1 : -1, x = p.x + p.tz * e * 10.4, z = p.z - p.tx * e * 10.4; if (Math.max(Math.abs(x - CITY.x), Math.abs(z - CITY.z)) < CITY.half + 20) continue; SCAT.put('lamp', x, z, Math.atan2(-p.tz * e, p.tx * e), 1); } }
    for (const c of CAVES) for (const l of c.lamps) { const f = c.floor(l.x, l.z); for (let q = 0; q < 2; q++) { const a = R() * TAU, r = 2 + R() * 4, x = l.x + Math.cos(a) * r, z = l.z + Math.sin(a) * r; if (c.sdf(x, f + 1, z) < -1.2 && q) SCAT.put('jshroom', x, z, R() * TAU, 0.8 + R() * 1.8, { y: c.floor(x, z) }); } SCAT.put('shard', l.x, l.z, R() * TAU, 1, { y: l.y, tint: l.c }); }
  },

  // ---- Every frame ----
  /** One lamp that moves: it stands in for whichever street lamp is nearest, so that what passes beneath is lit from above. */
  lamps(f, o) { const L = this.lamp; if (!(U.uLamps.value > 0) || o < 0.5) { L.intensity = 0; return; } let a = null, da = 60, db = 60; SCAT.each(f.x, f.z, 60, e => { if (e.k !== 'lamp' || !e.on) return; const d = Math.hypot(e.x - f.x, e.z - f.z); if (d < da) { db = da; da = d; a = e; } else if (d < db) db = d; }); if (!a) { L.intensity = 0; return; } const s = Math.sin(a.rot), c = Math.cos(a.rot); L.position.set(a.x + c * LAMP_ARM[0] + s * LAMP_ARM[2], a.y + LAMP_ARM[1], a.z - s * LAMP_ARM[0] + c * LAMP_ARM[2]); L.intensity = tune.lamp_light * U.uLamps.value * smooth(0, 7, db - da) * smooth(34, 14, da); },
  update(cam, dt, focus) {
    const x = cam.position.x, y = cam.position.y, z = cam.position.z, k = this.skyK; this.camX = x; this.camY = y; this.camZ = z; U.uTime.value += dt; U.uNeon.value = tune.neon; U.uFoe.value = tune.foe_glow; U.uSeaT.value = SEA_T; U.uSeaK.value = SEA_K;
    this.updateLand(x, y, z, false); SCAT.update(x, y, z);
    const cave = inCave(x, y, z) ? 1 : 0, f = U.uInside; f.value = damp(f.value, cave, 5, dt); const o = 1 - f.value;
    this.sun.intensity = k.sunI * o; this.hemi.intensity = k.amb * (0.3 + 0.7 * o); this.scene.environmentIntensity = (0.25 + 0.75 * o) * (k.env || 1); this.lamps(focus || cam.position, o); U.uFogD.value = this.scene.fog.density = k.dens * tune.fog * o + 0.004 * f.value; this.scene.fog.color.set(k.low).multiplyScalar(o); this.sky.visible = f.value < 0.99; this.sea.visible = f.value < 0.99;
    if (this.rainK && !cave) { this.boltT = (this.boltT == null ? 9 : this.boltT) + dt; if (this.boltT > 2 && vr() < dt * 0.14) this.boltT = 0; U.uFlash.value = 0.75 * boltGlow(this.boltT); this.sun.intensity += U.uFlash.value * 3; for (this.rainN = Math.min(40, (this.rainN || 0) + 540 * dt); this.rainN >= 1; this.rainN--) { const a = vr() * TAU, r = 4 + vr() * 26, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, py = y + 8 + vr() * 8; FX.beam(px, py, pz, px + 0.7, py - 9, pz + 0.3, 0.012, FXC.foam, 0.16, 0.22); } } else U.uFlash.value = 0;
    this.sky.position.set(x, y, z); this.sea.position.set(Math.round(x / 3) * 3, 0, Math.round(z / 3) * 3);
    if (focus && this.sun.castShadow) { // the shadow picture moves in whole dots of its own, or every edge would crawl while you drive
      const s = this.shadowR, c = this.sun.shadow.camera, q = 2 * s / 2048, D = U.uSunD.value, l = Math.hypot(D.x, D.z) || 1, rx = D.z / l, rz = -D.x / l, ux = D.y * rz, uy = D.z * rx - D.x * rz, uz = -D.y * rx, a = focus.x * rx + focus.z * rz, b = focus.x * ux + focus.y * uy + focus.z * uz, da = Math.round(a / q) * q - a, db = Math.round(b / q) * q - b; if (c.right !== s) { c.left = c.bottom = -s; c.right = c.top = s; c.updateProjectionMatrix(); } this.sun.target.position.set(focus.x + rx * da + ux * db, focus.y + uy * db, focus.z + rz * da + uz * db); this.sun.position.copy(U.uSunD.value).multiplyScalar(320).add(this.sun.target.position); }
    else { this.sun.target.position.set(x, y, z); this.sun.position.copy(U.uSunD.value).multiplyScalar(320).add(this.sun.target.position); }
    for (const h of this.holos) { h.o.rotation.y = Math.atan2(x - h.o.position.x, z - h.o.position.z) + Math.sin(U.uTime.value * h.rate * 1.6 + h.y) * 0.5; h.o.position.y = h.y + Math.sin(U.uTime.value * 0.8 + h.y) * 0.8; }
    for (const p of this.pillars) { p.k = damp(p.k, p.on, 1.2, dt); p.u.uK.value = p.k; p.o.visible = p.k > 0.02; }
    if (Math.hypot(x - CITY.x, z - CITY.z) < 2600) { this.traffic.visible = true; const m = _tm, H = CITY.half; this.cars.forEach((c, i) => { c.s = (c.s + c.v * dt + 1260) % 1260; const l = -H + c.line * CITY.pitch + (c.v > 0 ? -5 : 5), s = -H + c.s; if (c.along) { m.makeRotationY(c.v > 0 ? 0 : Math.PI); m.setPosition(CITY.x + l, PLACES.city.y + c.y, CITY.z + s); } else { m.makeRotationY(c.v > 0 ? Math.PI / 2 : -Math.PI / 2); m.setPosition(CITY.x + s, PLACES.city.y + c.y, CITY.z + l); } this.traffic.setMatrixAt(i, m); }); this.traffic.instanceMatrix.needsUpdate = true; } else this.traffic.visible = false;
  },
};
const _tm = new THREE.Matrix4();
/** How bright the sky is t seconds after lightning struck: two soft beats, and never a flicker. */
const boltGlow = t => (t > 1.4 ? 0 : Math.max(Math.exp(-t * 9), t > 0.24 ? 0.65 * Math.exp(-(t - 0.24) * 7) : 0));

// ---- Props drawn only near the camera -----------------------------------------------------------------------------------------
const LAMP_ARM = [0, 7.7, 2.95]; // where a street lamp's light hangs, from its foot
const SCAT = {
  kinds: { lamp: { max: 400, far: 420 }, jpalm: { max: 420, far: 620 }, jrock: { max: 420, far: 620 }, jshroom: { max: 260, far: 330 }, vending: { max: 60, far: 170 }, dumpster: { max: 60, far: 170 }, hvac: { max: 90, far: 300 }, tank: { max: 60, far: 300 }, ac: { max: 60, far: 160 }, mast: { max: 60, far: 460 }, jersey: { max: 160, far: 300 }, crate: { max: 200, far: 300 }, shard: { max: 60, far: 200 }, drum: { max: 80, far: 220 } },
  list: [], S: 96, at: null, dirty: true,
  /** Sets a prop down. o: y (else on the land), solid (a block of its own), tint. */
  put(k, x, z, rot, s, o = {}) { const T = this.kinds[k].tough, y = o.y == null ? heightAt(x, z) - (k === 'jrock' ? 0.2 * s : T ? 0.3 * s : 0.05) : o.y, e = { k, x, y, z, rot, s, on: true, tint: o.tint || null, box: null, grit: k !== 'jrock' && k !== 'crate' && !T }; if (o.solid) e.box = T ? addBox(x, z, y, y + 1.1 * s, 1.6 * s, 1.6 * s, rot, { ref: e }) : addBox(x, z, y, y + 1.6 * s, 1.9 * s, 1.5 * s, rot, { ref: e }); else if (k === 'crate') e.box = addBox(x, z, y, y + 1.7 * s, 1.7 * s, 1.7 * s, rot, { ref: e }); else if (k === 'jersey') { e.box = addBox(x, z, y, y + 0.95 * s, 3 * s, 0.6 * s, rot, { ref: e }); e.grit = false; } this.list.push(e); this.dirty = true; return e; },
  init(G) {
    if (MAP.field) forge('prop:crate', k => { k.box(1.56, 1.56, 1.56, 0, 0.85, 0, '#5c573b', { edge: 0.4 }); for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(0.16, 1.7, 0.16, x * 0.77, 0.85, z * 0.77, '#4a4530', { edge: 0.3 }); for (const y of [0.1, 0.85, 1.6]) for (const s of [-1, 1]) { k.box(1.7, 0.16, 0.09, 0, y, s * 0.8, '#4a4530', { edge: 0.2 }); k.box(0.09, 0.16, 1.7, s * 0.8, y, 0, '#4a4530', { edge: 0.2 }); } k.box(0.7, 0.3, 0.03, 0, 1.22, 0.79, '#cbbf94', { edge: 0 }); });
    else forge('prop:crate', k => { k.box(1.7, 1.7, 1.7, 0, 0.85, 0, '#28324e', { edge: 1 }); for (const s of [-1, 1]) { k.box(1.2, 0.22, 0.04, 0, 0.85, s * 0.86, '#19e3ff', { glow: 0.7, edge: 0 }); k.box(0.04, 0.22, 1.2, s * 0.86, 0.85, 0, '#19e3ff', { glow: 0.7, edge: 0 }); } });
    forge('prop:shard', k => { k.cyl(0.05, 0.05, 1.4, 5, 0, 0.7, 0, '#2a3350', { edge: 0 }); k.add(new THREE.OctahedronGeometry(0.62), 0, -0.3, 0, '#ffffff', { glow: 1, s: [1, 1.5, 1], edge: 0 }); });
    forge('prop:drum', k => { k.cyl(0.42, 0.42, 1.15, 10, 0, 0.58, 0, '#4a2434', { edge: 0.6 }); k.cyl(0.44, 0.44, 0.16, 10, 0, 0.72, 0, '#ff3b30', { glow: 0.9, edge: 0 }); });
    const m = this.mat = hardMat({ edgeK: 0.7, metal: 0.25, rough: 0.7 }); m.userData.shared = true;
    for (const k in this.kinds) { const q = this.kinds[k], g = q.geo ? q.geo() : _forged['prop:' + k] || propGeo('kit:' + k), o = q.o = new THREE.InstancedMesh(g, q.mat ? q.mat() : m, q.max); o.count = o.near = 0; o.frustumCulled = false; o.receiveShadow = true; if (k !== 'shard' && k !== 'ac' && k !== 'hvac') { o.castShadow = true; o.onBeforeShadow = function () { this.all = this.count; this.count = this.near; }; o.onAfterShadow = function () { this.count = this.all; }; } o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(q.max * 3).fill(1), 3); G.add(o); }
    const m2 = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.78, 0.5).multiplyScalar(0.15), map: softDot(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), pg = new THREE.PlaneGeometry(1, 1); pg.rotateX(-Math.PI / 2); const P = this.pools = new THREE.InstancedMesh(pg, m2, this.kinds.lamp.max); P.count = 0; P.frustumCulled = false; P.renderOrder = 1; G.add(P); // the light each lamp throws on the ground
  },
  index() { const g = this.grid = new Map(); for (const e of this.list) { const k = cellKey(Math.floor(e.x / this.S), Math.floor(e.z / this.S)); if (!g.has(k)) g.set(k, []); g.get(k).push(e); } this.dirty = true; },
  each(x, z, r, fn) { const S = this.S; if (!this.grid) return; for (let i = Math.floor((x - r) / S); i <= Math.floor((x + r) / S); i++) for (let j = Math.floor((z - r) / S); j <= Math.floor((z + r) / S); j++) { const L = this.grid.get(cellKey(i, j)); if (L) for (const e of L) fn(e); } },
  update(x, y, z) {
    if (!this.dirty && this.at && Math.hypot(this.at[0] - x, this.at[1] - z) < 20) return; this.at = [x, z]; this.dirty = false; this.lamps.length = 0; const N = {}, q = _sq, m = _tm; for (const k in this.kinds) N[k] = 0;
    const far = []; this.each(x, z, 640, e => { const K = this.kinds[e.k]; if (!e.on) return; const d = Math.hypot(e.x - x, e.z - z); if (d > K.far * (0.6 + 0.4 * WORLD.detail)) return; if (d > 100) { far.push(e); return; } this.set(e, K, N, q, m); });
    for (const k in this.kinds) this.kinds[k].o.near = N[k]; for (const e of far) this.set(e, this.kinds[e.k], N, q, m); // the near ones come first: only they throw shadows
    for (const k in this.kinds) { const o = this.kinds[k].o; o.count = N[k]; o.visible = N[k] > 0; o.instanceMatrix.needsUpdate = true; if (this.kinds[k].tinted) o.instanceColor.needsUpdate = true; }
    const P = this.pools; P.count = U.uLamps.value > 0 ? this.lamps.length : 0; P.visible = P.count > 0; q.identity(); this.lamps.forEach((e, i) => { const s = Math.sin(e.rot), c = Math.cos(e.rot), px = e.x + s * LAMP_ARM[2], pz = e.z + c * LAMP_ARM[2]; m.compose(_sp.set(px, heightAt(px, pz) + 0.08, pz), q, _ss.set(13, 1, 13)); P.setMatrixAt(i, m); }); P.instanceMatrix.needsUpdate = true; P.material.opacity = Math.min(1, U.uLamps.value);
  },
  lamps: [],
  set(e, K, N, q, m) { if (N[e.k] >= K.max) return; q.setFromAxisAngle(_up, e.rot); m.compose(_sp.set(e.x, e.y, e.z), q, _ss.setScalar(e.s)); const i = N[e.k]++; K.o.setMatrixAt(i, m); if (e.tint) { K.o.setColorAt(i, e.tint); K.tinted = true; } else if (K.tinted) K.o.setColorAt(i, _white); if (e.k === 'lamp') this.lamps.push(e); },
  /** Knocks over whatever a machine of radius r runs into. Returns how many broke. */
  smash(x, y, z, r, vx, vz) { let n = 0; this.each(x, z, r + 2, e => { if (!e.on || !e.grit || Math.abs(e.y - y) > 4 || Math.hypot(e.x - x, e.z - z) > r + 0.4 * e.s) return; e.on = false; this.dirty = true; n++; const c = e.k === 'jpalm' ? FXC.green : e.k === 'jshroom' ? FXC.violet : FXC.cyan; for (let i = 0; i < 22; i++) FX.digit(e.x + (vr() - 0.5) * 1.5, e.y + vr() * 5 * e.s, e.z + (vr() - 0.5) * 1.5, vx * 0.35 + (vr() - 0.5) * 5, 2 + vr() * 5, vz * 0.35 + (vr() - 0.5) * 5, 0.8 + vr() * 0.9, c, 0.35 + vr() * 0.4, 11); }); return n; },
  restore() { for (const e of this.list) { if (e.hp != null) e.hp = null; if (!e.on) { e.on = true; this.dirty = true; if (e.box) e.box.on = true; } } },
};
const _white = new THREE.Color(1, 1, 1), _sq = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0), _sp = new THREE.Vector3(), _ss = new THREE.Vector3();
