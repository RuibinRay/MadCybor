// PROTOTYPE - NOT FOR PRODUCTION
// Question: Is learning five very different vehicles through graded exams in one big neon world, then fighting on foot, fun for a whole rank?
// Date: 2026-12-24
// THE PROVING GROUND as it is drawn: daylight skies with clouds that throw their shade on the land, ground that
// turns from snow to rock, pine wood, rainforest, grass and desert, shell holes, earth tracks, and water you can
// see into. Loaded for both maps; it only takes over from world.js when that map is the one being played.
'use strict';

// ---- The hours and the weather -----------------------------------------------------------------------------------------
// The names world.js uses, and: day: lit by a real sun. cov: how much cloud. expo: exposure. glow, lo: how strongly and from what brightness light blooms. sat: how strong colours are. snow, blow: falling snow and driven sand.
Object.assign(SKIES, {
  noon: { top: 0x1b58ad, mid: 0x5795d8, low: 0xb4cde0, dens: 0.000105, sun: 0xfff0d8, sunI: 4.7, amb: 1.55, up: 0xa9c6ea, dn: 0x746c56, stars: 0, sea: 0.8, dir: [0.46, 0.66, 0.42], day: 1, ground: 0x5c5a42, wet: 0, lamps: 0, dust: 0.4, dustC: 0x8a7658, wear: 0.5, cloudK: 0.5, cov: 0.38, glow: 0.4, lo: 2.4, neon: 0.16, veil: 0.62 },
  morning: { top: 0x24549f, mid: 0x86a8d2, low: 0xecccaa, dens: 0.000135, sun: 0xffcb92, sunI: 4.6, amb: 1.3, up: 0x9ab8e6, dn: 0x6a5a48, stars: 0, sea: 0.6, dir: [0.84, 0.36, 0.34], day: 1, ground: 0x5c543e, wet: 0.15, lamps: 0, dust: 0.35, dustC: 0x8a7658, wear: 0.5, cloudK: 0.4, cov: 0.36, glow: 0.5, lo: 2.2, neon: 0.2, veil: 0.45 },
  evening: { top: 0x27447c, mid: 0x8a92b4, low: 0xeeb486, dens: 0.00015, sun: 0xffb478, sunI: 4.3, amb: 1.25, up: 0x94a2c8, dn: 0x66523f, stars: 0.06, sea: 0.8, dir: [-0.84, 0.3, 0.4], day: 1, ground: 0x5a4636, wet: 0, lamps: 0.4, dust: 0.4, dustC: 0x8a6e50, wear: 0.5, cloudK: 0.3, cov: 0.41, glow: 0.7, lo: 1.9, neon: 0.3, veil: 0.3 },
  snowfall: { top: 0x8293a8, mid: 0xa2b1c2, low: 0xc2ccd6, dens: 0.0003, sun: 0xe6edf8, sunI: 1.7, amb: 2.1, up: 0xc4d2e2, dn: 0x98a0a8, stars: 0, sea: 1.1, dir: [0.4, 0.74, 0.3], day: 1, ground: 0x9aa2aa, wet: 0.2, lamps: 0.3, dust: 0.2, dustC: 0xc8d0d8, wear: 0.4, cloudK: 0, cov: 1, glow: 0.35, lo: 2.2, neon: 0.3, snow: 1 },
  monsoon: { top: 0x5c7080, mid: 0x7f9199, low: 0xa2b0ac, dens: 0.00042, sun: 0xdfe8e4, sunI: 1.35, amb: 1.85, up: 0xaebfc4, dn: 0x4c5444, stars: 0, sea: 1.3, dir: [0.3, 0.8, 0.25], day: 1, ground: 0x3c4434, wet: 1, lamps: 0.4, dust: 0.3, dustC: 0x4a3c2c, wear: 0.45, cloudK: 0, cov: 1, glow: 0.45, lo: 1.9, neon: 0.35, rain: 1 },
  dust: { top: 0xa88a60, mid: 0xbf9d70, low: 0xcaa97f, dens: 0.0012, sun: 0xffd49a, sunI: 2.7, amb: 1.75, up: 0xd8b88c, dn: 0x8a6c48, stars: 0, sea: 1, dir: [-0.4, 0.62, 0.5], day: 1, ground: 0x8a6c48, wet: 0, lamps: 0.2, dust: 0.7, dustC: 0xa88860, wear: 0.6, cloudK: 0, cov: 0.8, glow: 0.4, lo: 2.2, neon: 0.3, blow: 1 },
  moon: { top: 0x050a18, mid: 0x0e1c36, low: 0x1e3048, dens: 0.00014, sun: 0xa9c2ff, sunI: 1.15, amb: 0.62, up: 0x6f8cc8, dn: 0x1c2430, stars: 1, sea: 0.8, dir: [0.36, 0.7, -0.45], day: 0.25, ground: 0x10161e, wet: 0.25, lamps: 1, dust: 0.3, dustC: 0x55504a, wear: 0.4, cloudK: 0.3, cov: 0.44, glow: 1, lo: 0.8, neon: 0.6, expo: 1.25 },
});

if (MAP.field) {
  // Haze that thickens evenly with distance, as air does: far mountains turn blue bit by bit.
  THREE.ShaderChunk.fog_fragment = '#ifdef USE_FOG\n  float fogFactor = 1.0 - exp(-fogDensity * vFogDepth);\n  gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, fogFactor);\n#endif';
  Object.assign(U, { uReg: { value: null }, uCov: { value: 0.5 }, uTreeD: { value: 900 }, uShC: { value: new THREE.Vector3(0, 0, 80) }, uAmb: { value: new THREE.Color() }, uAmbS: { value: new THREE.Color() }, uAmbD: { value: new THREE.Color() }, uCoat: { value: 0 } }); // light from the sky, and from the ground; fresh snow over everything
}

// ---- What grows where: a coarse survey of the map, a point every 16 m ---------------------------------------------------------
const REG = { n: 513, snow: null, sand: null, rain: null, pine: null, mtn: null, wood: null,
  /** Works out every region once the heights are known. */
  survey() {
    const n = this.n, N = n * n, F = () => new Float32Array(N); Object.assign(this, { snow: F(), sand: F(), rain: F(), pine: F(), mtn: F(), wood: F() });
    for (let j = 0, o = 0; j < n; j++) for (let i = 0; i < n; i++, o++) {
      const x = i * 16 - HALF, z = j * 16 - HALF, q = Math.min(GN, j * 2) * GV + Math.min(GN, i * 2), h = HGT[q], a = Math.max(0, i * 2 - 2), b = Math.min(GN, i * 2 + 2), c = Math.max(0, j * 2 - 2), d = Math.min(GN, j * 2 + 2), st = Math.hypot(HGT[j * 2 * GV + b] - HGT[j * 2 * GV + a], HGT[d * GV + i * 2] - HGT[c * GV + i * 2]) / 32;
      const m = FIELD.mtn(x, z), s = FIELD.sand(x, z) * (1 - m), r = FIELD.rain(x, z), p = smooth(-330, -760, z + 170 * n2(x / 430, 7.7)) * (1 - s), over = h - FIELD.snowLine(x, z), f = fbm(x / 230 + 3, z / 230, 3);
      let w = Math.max(p * smooth(-0.44, -0.08, f) * smooth(1.05, 0.78, st) * smooth(26, -50, over - 40 * f), r * smooth(1.4, 1.05, st) * (0.82 + 0.18 * smooth(-0.3, 0.1, f)), (1 - p) * (1 - r) * (1 - s) * (0.85 * smooth(0.2, 0.4, f) + 0.5 * smooth(9.5, 6, h) * smooth(-0.1, 0.25, n2(x / 90, z / 90))));
      w *= smooth(2.2, 3.6, h) * smooth(17, 27, LAND.near[q]) * (z > 2500 ? 1 - smooth(6, 3, h) : 1);
      for (const k in PLACES) { const P = PLACES[k]; if (!P.r0) continue; const e = Math.hypot(x - P.x, z - P.z); if (e < P.r0 + 60) w *= k === 'academy' ? smooth(520, 700, e) : k === 'root' ? 0.3 + 0.7 * smooth(P.r0 * 0.7, P.r0 + 20, e) : smooth(P.r0 * 0.86, P.r0 + 24, e); }
      for (const S of STRIPS) w *= smooth(0, 60, Math.max(Math.abs(x - S.x) - S.hl, Math.abs(z - S.z) - S.hw)); for (const B of FIELD.bridges) w *= smooth(6, 30, Math.max(Math.abs(x - B.x) - B.l / 2, Math.abs(z - B.z) - B.w / 2));
      this.snow[o] = smooth(-26, 46, over); this.sand[o] = s; this.rain[o] = r; this.pine[o] = p; this.mtn[o] = m; this.wood[o] = w;
    }
  },
  /** One region's share at a point, 0 to 1. */
  at(A, x, z) { const n = this.n, u = clamp((x + HALF) / 16, 0, n - 1.001), v = clamp((z + HALF) / 16, 0, n - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * n + i; return (A[o] * (1 - a) + A[o + 1] * a) * (1 - b) + (A[o + n] * (1 - a) + A[o + n + 1] * a) * b; },
  /** What the ground is like here, for dust, sounds and camouflage: 'snow', 'sand', 'rain', 'pine' or 'grass'. */
  kind(x, z) { if (!this.snow) return 'grass'; if (this.at(this.snow, x, z) > 0.5) return 'snow'; if (this.at(this.sand, x, z) > 0.5) return 'sand'; if (this.at(this.rain, x, z) > 0.5) return 'rain'; if (U.uCoat && U.uCoat.value > 0) return 'snow'; return this.at(this.pine, x, z) > 0.5 ? 'pine' : 'grass'; },
};

// ---- Shader parts shared by the sky, the water and the ground -------------------------------------------------------------------
const CLOUD_Y = 2600, CLOUD_S = 6400; // how high the clouds hang, and how wide one copy of their picture is
const GLSL_CLOUDS = `
uniform float uCov;
// How thick the cloud is over a point of its layer; the same picture throws the shade on the ground.
float puff(vec2 u) { vec4 a = texture2D(uCloud, u); float b = texture2D(uCloud, u * 2.7 + 0.31).g, c = texture2D(uCloud, u * 0.37 + 0.13).r; return clamp((a.r * 0.72 + b * 0.3 + (c - 0.5) * 0.5) - mix(0.86, 0.18, uCov), 0.0, 1.0) * 2.6; }
vec4 clouds(vec3 d, vec3 from, vec3 sunD, vec3 sunC, vec3 amb) { // colour and cover, looking along d
  if (d.y < 0.012) return vec4(0.0); vec2 u = (from.xz + d.xz / d.y * (${CLOUD_Y}.0 - min(from.y, 2000.0))) / ${CLOUD_S}.0 + uWind; float t = puff(u); if (t < 0.004) return vec4(0.0);
  vec2 s = sunD.xz / max(sunD.y, 0.25) * 0.022; float th = puff(u + s) * 0.7 + puff(u + s * 2.4) * 0.5, lit = exp(-th * 1.5), a = 1.0 - exp(-t * 3.4), mu = max(dot(d, sunD), 0.0);
  vec3 c = amb * (0.62 + 0.38 * exp(-t * 1.6)) + sunC * lit * (0.62 + 0.5 * pow(mu, 6.0) + 1.6 * pow(mu, 40.0) * (1.0 - a)); return vec4(c, a * smoothstep(0.012, 0.13, d.y)); }
`;

const FIELD_F = GLSL_HASH + GLSL_SKY + GLSL_DET.replace(/float s = smoothstep\(-3\.0, 3\.5[\s\S]*?: s; \}/, `float s = smoothstep(-3.0, 3.5, p.y - texture2D(uSunH, uv).r); return uCloudK > 0.0 ? s * (1.0 - uCloudK * smoothstep(0.05, 0.75, puff((p.xz + uSunD.xz / max(uSunD.y, 0.2) * (${CLOUD_Y}.0 - p.y)) / ${CLOUD_S}.0 + uWind))) : s; }`).replace('float hillSun(', GLSL_CLOUDS + 'float hillSun(') + `
uniform sampler2D uReg, uRoad, uGrain; uniform float uTime, uTreeD, uCoat; uniform vec3 uShC; uniform vec4 uStrip[2], uApron[${FIELD.aprons.length}], uScar[${FIELD.scars.length}];
varying vec3 vW; vec3 gGlow = vec3(0.0); int kA = 0, kB = 0; float wA = 0.0, wB = 0.0;
void pick(int k, float w) { if (w > wA) { kB = kA; wB = wA; kA = k; wA = w; } else if (w > wB) { kB = k; wB = w; } }
float ln(float d, float w, float fw) { return (1.0 - smoothstep(w, w + fw * 1.35, d)) * min(1.0, (w * 8.0 + 0.6) / fw); }
vec4 roadTex(vec2 p) { vec2 g = clamp((p + 4096.0) / 8.0, 0.0, 1023.99); ivec2 i = ivec2(floor(g)); vec2 f = g - vec2(i); return mix(mix(texelFetch(uRoad, i, 0), texelFetch(uRoad, i + ivec2(1, 0), 0), f.x), mix(texelFetch(uRoad, i + ivec2(0, 1), 0), texelFetch(uRoad, i + ivec2(1, 1), 0), f.x), f.y); }
// A shell hole in a cell of size s: how far it tilts the ground (xy), how burnt it is (z), how much loose earth lies round it (w).
vec4 hole(vec2 p, float s, float rare) { vec2 c = floor(p / s); float h = hash1(c + s), r = s * (0.09 + 0.13 * hash1(c + 3.7)); if (h < rare) return vec4(0.0); vec2 q = p - (c + 0.5 + (vec2(hash1(c + 1.3), hash1(c + 9.1)) - 0.5) * (1.0 - 3.6 * r / s)) * s; float d = length(q) / r; if (d > 1.8) return vec4(0.0); vec2 n = q / max(length(q), 1e-3); float t = d < 1.0 ? 0.75 * d : -0.55 * exp(-(d - 1.0) * 5.0); return vec4(-n * t, smoothstep(1.15, 0.3, d), smoothstep(1.8, 1.05, d) * smoothstep(0.8, 1.05, d)); }
`;
const D_ = DET;
const FIELD_C = `
  { vec2 uvL = (vW.xz + 4100.0) / 8200.0, p = vW.xz, dpx = dFdx(p), dpy = dFdy(p), dsx = dFdx(vW.zy), dsy = dFdy(vW.zy), dtx = dFdx(vW.xy), dty = dFdy(vW.xy); vec3 V = vW - cameraPosition; float dist = length(V), fr = max(max(fwidth(p.x), fwidth(p.y)), 1e-4); V /= dist;
    vec4 rel = texture2D(uRelief, uvL), reg = texture2D(uReg, uvL), road = dist < 220.0 ? roadTex(p) : texture2D(uRoad, uvL); float g0 = texture2D(uGrain, p * 0.0047).r, g1 = texture2D(uGrain, p * 0.031 + 0.3).r, g2 = texture2D(uGrain, p * 0.0009 + 0.6).r, g3 = texture2D(uGrain, p * 0.23).r, n1 = g1 - 0.5, n0 = g0 - 0.5, y = vW.y; if (uCoat > 0.0) reg.r = max(reg.r, uCoat * (0.52 + 0.12 * (g2 - 0.5)) * (1.0 - reg.g) * (p.y > -300.0 ? 1.0 - reg.b : 1.0) * (1.0 - 0.3 * rel.a)); /* it has begun to settle */
    gN = reliefN(rel); gAO = rel.z; gSun = hillSun(vW, uvL); float slope = 1.0 - gN.y, wood = rel.a, edge = n1 * 0.6 + n0 * 0.45; bool south = p.y > -300.0;
    // How much of each kind of ground lies here: rock where it is steep, then snow, the water's edge, and the regions.
    float ds = smoothstep(0.36, 0.64, reg.g + edge * 0.6), jg = south ? smoothstep(0.36, 0.64, reg.b + edge * 0.6) : 0.0, mt = south ? 0.0 : reg.b, pn = smoothstep(0.36, 0.64, reg.a + edge * 0.7), sea = smoothstep(2620.0, 2820.0, p.y), dune = ds * smoothstep(560.0, 900.0, p.y + n0 * 260.0);
    // Snow lies thick on what is flat, thins on the walls, and holds on in their ledges and gullies.
    float hold = texture2D(uGrain, vec2(dot(p, vec2(0.0071, 0.0053)), y * 0.021)).r * 0.6 + g3 * 0.4 - 0.5, sn = smoothstep(0.4, 0.6, reg.r + edge * 0.45) * smoothstep(0.46, 0.3, slope + n1 * 0.12 - hold * 0.5 - (1.0 - rel.z) * 0.12), rl = mix(mix(0.2, 0.17, mt), 0.1, ds) + dune + jg * 0.08, rk = smoothstep(rl, rl + 0.1, slope + n1 * 0.12 + n0 * 0.05), low = smoothstep(4.4, 1.7, y + n1 * 2.6), soil = smoothstep(0.6, 0.74, g1 * 0.55 + g0 * 0.55);
    rk *= 1.0 - sn; float left = 1.0, w = rk; pick(${D_.ROCK}, w); left -= w; w = left * sn; pick(${D_.SNOW}, w); left -= w; w = left * low; pick(max(sea, ds) > 0.5 ? ${D_.SAND} : g0 > 0.5 ? ${D_.GRAVEL} : ${D_.MUD}, w); left -= w; w = left * ds; pick(${D_.SAND}, w * (1.0 - 0.5 * (1.0 - dune) * soil)); pick(${D_.GRAVEL}, w * 0.75 * (1.0 - dune) * soil); left -= w; w = left * jg; pick(${D_.JUNGLE}, w); left -= w; w = left * smoothstep(0.35, 0.8, mt + n0 * 0.5) * smoothstep(0.05, 0.13, slope + n1 * 0.08); pick(${D_.GRAVEL}, w); left -= w; w = left * pn * smoothstep(0.1, 0.45, wood + n1 * 0.5); pick(${D_.PINE}, w); left -= w; pick(${D_.GRASS}, left * (1.0 - 0.55 * soil)); pick(${D_.MUD}, left * 0.6 * soil);
    // Tints: straw and green in the meadows, layers in the desert's cliffs, cold grey in the mountains.
    float dry = smoothstep(0.36, 0.7, g2 * 0.6 + g0 * 0.5); vec3 tG = mix(vec3(0.82, 1.0, 0.72), vec3(1.75, 1.42, 1.0), dry * (0.35 + 0.65 * (1.0 - pn))), tR = mix(mix(vec3(0.72, 0.76, 0.86), vec3(1.0, 0.95, 0.88), g0), vec3(0.62, 0.66, 0.5), jg * 0.7);
    if (ds > 0.05) { float ly = y + 3.0 * sin(p.x * 0.0041 + p.y * 0.0023) + n0 * 3.0; vec3 st = mix(vec3(1.3, 0.8, 0.52), vec3(1.95, 1.5, 1.08), smoothstep(0.38, 0.62, texture2D(uGrain, vec2(ly * 0.0137, 0.37)).r)) * (0.74 + 0.52 * texture2D(uGrain, vec2(ly * 0.083, 0.71)).r); tR = mix(tR, st, ds); }
    else if (mt > 0.05) tR *= 0.8 + 0.4 * texture2D(uGrain, vec2(dot(vW, vec3(0.006, 0.023, 0.009)), 0.2)).r;
    vec3 tS = mix(vec3(1.12, 1.06, 0.98), mix(vec3(1.02, 0.86, 0.72), vec3(1.16, 1.0, 0.82), g2), ds); vec3 T[10]; T[0] = tG; T[1] = vec3(0.95, 0.95, 0.9); T[2] = vec3(1.05, 1.1, 1.0); T[3] = tS; T[4] = tR; T[5] = vec3(1.0); T[6] = vec3(1.25); T[7] = mix(vec3(0.95), vec3(1.55, 1.15, 0.85), ds); T[8] = vec3(0.92); T[9] = mix(vec3(1.0), vec3(1.6, 1.25, 1.0), ds);
    // Tracks and streets.
    float sd = abs(road.r), rut = 0.0, paint = 0.0, on = 0.0; vec3 pc = vec3(0.62);
    if (sd < 15.0 && road.a < 21.0) {
      if (road.g < -0.9) { float e = sd + n1 * 2.2; on = smoothstep(6.4, 3.8, e) * (1.0 - 0.55 * sn); float mid = smoothstep(1.0, 0.3, sd + n1 * 0.6) * (1.0 - ds); pick(jg + pn > 0.5 && g0 > 0.42 ? ${D_.MUD} : ${D_.GRAVEL}, on * (1.35 - 0.8 * mid)); rut = on * smoothstep(0.95, 0.25, abs(sd - 1.75 + n1 * 0.3)); }
      else { on = 1.0 - smoothstep(8.2, 8.8, sd + n1 * 0.7); if (on > 0.0) { pick(${D_.ASPHALT}, on * 3.0); gN = normalize(mix(gN, vec3(0.0, 1.0, 0.0), on * 0.5)); float worn = smoothstep(0.34, 0.56, g3 * 0.5 + g1 * 0.5); paint = max(ln(abs(sd - 7.5), 0.07, fr), ln(sd, 0.07, fr) * step(0.1, road.g)) * worn * 0.8; } } }
    bool paved = false; vec2 slab = vec2(9.0);
    for (int i = 0; i < 2; i++) { vec2 r = p - uStrip[i].xy, ar = abs(r); float hl = uStrip[i].z, hw = uStrip[i].w; if (ar.x < hl && ar.y < hw) { paved = true; pick(i == 0 ? ${D_.ASPHALT} : ${D_.CONCRETE}, 4.0); gN = vec3(0.0, 1.0, 0.0); float worn = smoothstep(0.32, 0.52, g3 * 0.45 + g1 * 0.55); paint = max(max(ln(ar.y, 0.4, fr) * step(mod(r.x, 50.0), 30.0) * step(ar.x, hl - 75.0), ln(abs(ar.y - hw + 1.2), 0.3, fr)), max(step(hl - 48.0, ar.x) * step(ar.x, hl - 14.0) * step(mod(r.y + 0.9, 3.6), 1.8) * step(ar.y, hw - 3.0), step(hl - 190.0, ar.x) * step(ar.x, hl - 150.0) * step(abs(ar.y - 8.0), 2.6))) * worn; rut = 0.8 * smoothstep(10.0, 3.0, ar.y) * smoothstep(hl - 260.0, hl - 160.0, ar.x) * smoothstep(hl - 20.0, hl - 90.0, ar.x) * smoothstep(0.35, 0.6, texture2D(uGrain, vec2(r.x * 0.004, r.y * 0.35)).r); } }
    if (!paved) for (int i = 0; i < ${FIELD.aprons.length}; i++) { vec2 q = abs(p - uApron[i].xy) - uApron[i].zw; if (max(q.x, q.y) < n1 * 0.6) { paved = true; pick(${D_.CONCRETE}, 4.0); slab = abs(fract(p / 7.5) - 0.5) * 7.5; gN = vec3(0.0, 1.0, 0.0); } }
    // Up close: the two strongest materials, whichever stands higher showing through.
    vec4 a, na, b, nb; float t = 0.0, far = smoothstep(14.0, 120.0, dist) * 0.72, sum = max(wA + wB, 1e-3); vec3 ca = DMEAN[kA] * T[kA], cb = DMEAN[kB] * T[kB]; a = b = vec4(0.5); na = nb = vec4(0.5, 0.5, 0.85, 1.0); float near = smoothstep(3400.0, 1800.0, dist);
    if (near > 0.0) { bool sx = abs(gN.x) + n1 * 0.2 > abs(gN.z), st = slope > 0.22;
      if (kA == ${D_.ROCK} && st) { if (sx) surf(kA, vW.zy, dsx, dsy, far, a, na); else surf(kA, vW.xy, dtx, dty, far, a, na); } else surf(kA, p, dpx, dpy, far, a, na);
      if (wB > 0.03) { if (kB == ${D_.ROCK} && st) { if (sx) surf(kB, vW.zy, dsx, dsy, far, b, nb); else surf(kB, vW.xy, dtx, dty, far, b, nb); } else surf(kB, p, dpx, dpy, far, b, nb); }
      ca = mix(ca, a.rgb * T[kA], near); cb = mix(cb, b.rgb * T[kB], near); t = smoothstep(-0.16, 0.16, (wB - wA) / sum + (b.a - a.a) * 0.75); }
    else t = wB / sum;
    if (wB < 0.03) t = 0.0; vec3 col = mix(ca, cb, t); na = mix(na, nb, t); float rocky = mix(kA == ${D_.ROCK} ? 1.0 : 0.0, kB == ${D_.ROCK} ? 1.0 : 0.0, t), snowy = mix(kA == ${D_.SNOW} ? 1.0 : 0.0, kB == ${D_.SNOW} ? 1.0 : 0.0, t), bump = near * mix(smoothstep(420.0, 25.0, dist) * (1.0 - 0.75 * smoothstep(1.4, 0.3, y + n1 * 0.6)), 1.0, rocky); /* the water smooths the ground at its edge */ gN = lean(gN, (na.xy * 2.0 - 1.0) * bump * (paved || on > 0.9 ? 0.5 : 1.0 + rocky * 0.35)); gAO *= mix(1.0, na.w, 0.85 * near);
    col *= 0.74 + 0.52 * g0; col = mix(col, vec3(dot(col, vec3(0.3, 0.59, 0.11))), 0.08); col *= 1.0 - 0.36 * rut; if (paint > 0.01) col = mix(col, pc * (0.7 + 0.5 * a.a), clamp(paint, 0.0, 1.0) * 0.85);
    if (paved && slab.x < 8.9) col *= 1.0 - 0.42 * (1.0 - smoothstep(0.03, 0.08 + fr, min(slab.x, slab.y))) * clamp(1.5 - fr * 2.5, 0.0, 1.0);
    // Shell holes and scorched earth where the fighting is.
    float war = 0.0; for (int i = 0; i < ${FIELD.scars.length}; i++) war = max(war, uScar[i].w * smoothstep(uScar[i].z, uScar[i].z * 0.5, distance(p, uScar[i].xy)));
    if (war > 0.02 && !paved && dist < 1400.0) { vec4 h = hole(p + n1 * 1.5, 31.0, 1.0 - 0.62 * war) + hole(p + 11.0 + n1, 15.0, 1.0 - 0.45 * war); float f = smoothstep(1400.0, 500.0, dist); gN = normalize(gN + vec3(h.x, 0.0, h.y) * 0.9 * f); col = mix(col, vec3(0.17, 0.128, 0.09) * (0.6 + 0.8 * g3) * (1.0 + ds), clamp(h.w * 0.75 * (0.4 + g3), 0.0, 1.0) * f); col = mix(col, col * 0.34 + vec3(0.03, 0.025, 0.02) * (0.6 + g3), clamp(h.z * 0.95, 0.0, 1.0) * f); col *= 1.0 - 0.3 * war * smoothstep(0.5, 0.75, g0); }
    // Woods: shade under the trees; far off, the crowns themselves.
    if (wood > 0.02) { float inside = smoothstep(uShC.z, uShC.z * 0.72, distance(p, uShC.xy)), fw = smoothstep(uTreeD * 0.6, uTreeD * 0.95, dist); gSun *= 1.0 - wood * 0.62 * (1.0 - inside) * (1.0 - fw); gAO *= 1.0 - 0.42 * wood * (1.0 - fw);
      if (fw > 0.0) { vec2 u = p / 83.0; float c0 = texture2D(uCloud, u).r, c1 = texture2D(uCloud, u + vec2(0.018, 0.0)).r, c2 = texture2D(uCloud, u + vec2(0.0, 0.018)).r, k = smoothstep(0.08, 0.5, wood + (c0 - 0.45) * 0.9) * fw, cr = smoothstep(0.2, 0.75, c0); vec3 leaf = mix(mix(vec3(0.066, 0.076, 0.029), vec3(0.027, 0.037, 0.022), pn), vec3(0.036, 0.054, 0.018), jg); leaf = mix(leaf, vec3(0.5, 0.55, 0.62), smoothstep(0.3, 0.8, reg.r) * 0.5); col = mix(col, leaf * (0.2 + 1.35 * cr) * (0.8 + 0.4 * g1), k); gN = normalize(mix(gN, normalize(gN + vec3(c0 - c1, 0.0, c0 - c2) * 9.0), k)); gAO = mix(gAO, (0.4 + 0.8 * cr) * rel.z, k); } }
    // Wet ground: by the water, and everywhere in the rain.
    float damp_ = max(smoothstep(1.5, 0.25, y + n1 * 0.5), uWet * (1.0 - snowy) * (1.0 - 0.5 * rocky)); if (damp_ > 0.01) { float pud = smoothstep(0.52, 0.68, texture2D(uGrain, p * 0.013 + 0.71).r + (0.5 - mix(a.a, b.a, t)) * 0.24) * uWet * smoothstep(0.06, 0.015, slope), sh = clamp(damp_ * 0.5 + pud * 0.6, 0.0, 1.0); col *= 1.0 - 0.5 * sh; vec3 n = normalize(mix(gN, vec3(0.0, 1.0, 0.0), pud)), R = reflect(V, n); R.y = abs(R.y); float F = (0.03 + 0.97 * pow(1.0 - clamp(dot(-V, n), 0.0, 1.0), 5.0)) * sh * smoothstep(1200.0, 200.0, dist); gGlow += skyCol(R) * F * (0.16 + 0.26 * pud * smoothstep(0.7, 0.35, mix(a.a, b.a, t))); gSpec = sh * 0.35 * smoothstep(400.0, 60.0, dist); gShine = 60.0; }
    if (snowy > 0.2) { gSpec = max(gSpec, 0.05 * snowy); gShine = 14.0; if (dist < 60.0) gGlow += uSunC * gSun * step(0.9975, hash1(floor(p * 70.0) + floor(V.xz * 40.0))) * snowy * 2.2 * smoothstep(60.0, 10.0, dist); }
    diffuseColor.rgb = col; }
`;

// ---- The sky: two layers of cloud, a sun with a glow round it, and haze along the ground ------------------------------------------
const FIELD_SKY = GLSL_HASH + GLSL_SKY + `
uniform float uTime, uStars, uFlash, uDay; uniform vec3 uSunD, uSunC, uSunL, uAmb; uniform sampler2D uCloud, uGrain; uniform vec2 uWind; varying vec3 vD;
${GLSL_CLOUDS}
void main() {
  vec3 d = normalize(vD), c = skyCol(d); float mu = dot(d, uSunD), s = max(mu, 0.0), low = 1.0 - smoothstep(0.0, 0.32, d.y), warm = uDay * (1.0 - 0.85 * smoothstep(0.7, 1.0, uCov));
  c += uSunC * (pow(s, 4.0) * 0.06 + pow(s, 28.0) * 0.16 + pow(s, 260.0) * 0.7) * (0.45 + 0.9 * low) * warm;
  vec2 hu = d.xz / max(d.y + 0.1, 0.06) * 0.17 + uWind * 0.35; float hi = texture2D(uCloud, hu).b * smoothstep(0.03, 0.3, d.y) * (1.0 - uCov * 0.8); c = mix(c, uAmb * 1.6 + uSunL * (0.75 + 0.6 * pow(s, 8.0)), clamp(hi * 0.75, 0.0, 0.6) * uDay);
  vec4 q = clouds(d, cameraPosition, uSunD, uSunL * 1.05, uAmb * 1.7); float gap = 1.0 - q.a;
  if (uDay > 0.5) c += uSunC * smoothstep(0.99986, 0.99996, mu) * 60.0 * gap * warm;
  else { vec3 X = normalize(cross(vec3(0.0, 1.0, 0.0), uSunD)); vec2 m = vec2(dot(d, X), dot(d, cross(uSunD, X))) / 0.021; float r = length(m); if (mu > 0.0 && r < 1.2) c = mix(c, vec3(0.86, 0.9, 1.0) * (0.75 + 0.7 * texture2D(uGrain, m * 0.21 + 0.4).r) * 1.25, smoothstep(1.02, 0.96, r)); c += vec3(0.3, 0.38, 0.55) * exp(-max(r - 1.0, 0.0) * 0.55) * 0.2; }
  c = mix(c, q.rgb, q.a); c = mix(c, uSkyL, smoothstep(0.085, -0.005, d.y) * 0.92); c += vec3(0.6, 0.68, 0.8) * uFlash * (0.4 + 0.6 * d.y); gl_FragColor = vec4(c, 1.0);
}`;

// ---- Water: clear at the edge and dark in the deep, with the sky and the far bank upside down in it ---------------------------------
const FIELD_SEA_V = 'attribute float aCell; uniform vec4 uW[4]; uniform float uSeaT, uSeaK; varying vec3 vW; void main() { vec3 p = (modelMatrix * vec4(position, 1.0)).xyz; float h = 0.0; for (int i = 0; i < 4; i++) { vec4 w = uW[i]; float L = 6.2832 / length(w.yz); h += w.x * sin(w.y * p.x + w.z * p.z - w.w * uSeaT) * smoothstep(L * 0.55, L * 0.22, aCell); } p.y += h * uSeaK * (0.06 + 0.94 * smoothstep(3050.0, 3500.0, p.z)); vW = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }';
const FIELD_SEA = GLSL_HASH + GLSL_SKY + `
uniform vec4 uHb[8], uHs[8]; uniform vec2 uHk[8]; uniform int uHn; // ships: [x, z, cos, sin], [half width, half length, bottom, top], [how much the bow narrows, how light]
// Where a line from the water goes into a ship and out again, and which way the side it meets is facing. A ship is a block that narrows to a bow.
vec4 ship(vec3 O, vec3 D, vec4 s, float k) { vec3 a = (vec3(-s.x, s.z, -s.y) - O) / D, b = (vec3(s.x, s.w, s.y) - O) / D, n = min(a, b), f = max(a, b); float t0 = max(max(n.x, n.y), n.z), t1 = min(min(f.x, f.y), f.z); vec2 m = n.x > n.z ? vec2(-sign(D.x), 0.0) : vec2(0.0, -sign(D.z)), w = normalize(vec2(0.7 * s.y, s.x * k)); float c = dot(w, vec2(s.x, 0.3 * s.y));
  for (int j = 0; j < 2; j++) { vec2 q = vec2(j == 0 ? w.x : -w.x, w.y); float d = dot(q, D.xz), t = (c - dot(q, O.xz)) / (abs(d) < 1e-5 ? 1e-5 : d); if (d < 0.0) { if (t > t0) { t0 = t; m = q; } } else t1 = min(t1, t); } return vec4(t0, t1, m); }
uniform vec4 uW[4]; uniform float uSeaT, uSeaK, uFogD, uTime, uDay, uWet; uniform vec3 uSunD, uSunC, uSunL, uAmb; uniform sampler2D uRoad, uReg, uRelief, uWaterN, uGrain, uCloud, uSunH; uniform vec2 uWind; varying vec3 vW;
${GLSL_CLOUDS}
vec2 mapUv(vec2 p) { return (p + 4100.0) / 8200.0; }
vec3 bank(vec2 u, vec3 q) { // roughly what the land looks like there: enough for a reflection
  vec4 rg = textureLod(uReg, u, 0.0), rl = textureLod(uRelief, u, 1.0); vec2 s = rl.xy * 2.0 - 1.0; vec3 n = vec3(s.x, sqrt(max(0.05, 1.0 - dot(s, s))), s.y), c = mix(vec3(0.1, 0.115, 0.05), vec3(0.42, 0.3, 0.18), rg.g); c = mix(c, vec3(0.15, 0.142, 0.13), smoothstep(0.16, 0.32, 1.0 - n.y)); c = mix(c, vec3(0.72, 0.77, 0.85), smoothstep(0.4, 0.6, rg.r) * smoothstep(0.4, 0.2, 1.0 - n.y)); c = mix(c, vec3(0.03, 0.044, 0.018), rl.a * 0.9); float sun = smoothstep(-3.0, 3.5, q.y - textureLod(uSunH, u, 0.0).r); return c * (uSunL * max(dot(n, uSunD), 0.0) * sun + uAmb * (0.6 + 0.4 * n.y)) * rl.z; }
void main() {
  vec3 V = vW - cameraPosition; float dist = length(V); V /= dist; vec2 p = vW.xz, u = mapUv(p); bool inMap = max(abs(p.x), abs(p.y)) < 4090.0; float open_ = 0.06 + 0.94 * smoothstep(3050.0, 3500.0, p.y), sea = smoothstep(2750.0, 3250.0, p.y), bed = inMap ? texture2D(uRoad, u).b : -38.0, deep = max(vW.y - bed, 0.0);
  vec2 g = vec2(0.0); float h = 0.0; for (int i = 0; i < 4; i++) { vec4 w = uW[i]; float ph = w.y * p.x + w.z * p.y - w.w * uSeaT; g += w.x * cos(ph) * w.yz; h += w.x * sin(ph); } g *= open_ * uSeaK * (0.4 + 1.15 * texture2D(uGrain, p * 0.0019 + 0.31).r);
  vec2 fl = mix(vec2(0.12, 1.0), vec2(0.5, -0.4), sea) * uTime; vec3 a = texture2D(uWaterN, (p - fl * 1.1) / 17.0).xyz, b = texture2D(uWaterN, (p.yx + fl.yx * 0.6) / 6.7 + 0.4).xyz, c3 = texture2D(uWaterN, (p - fl * 1.7) / 57.0 + 0.2).xyz; float patch_ = texture2D(uGrain, p * 0.0031 + uTime * 0.0007).r;
  vec2 r = (a.xy - 0.5) * 0.9 + (b.yx - 0.5) * 0.65 * smoothstep(140.0, 10.0, dist) + (c3.xy - 0.5) * 0.8; float rough = mix(0.075, 0.26 * (0.6 + 0.4 * uSeaK), sea) * (0.55 + 0.9 * patch_) + 0.12 * uWet;
  vec3 N = normalize(vec3(-(g.x + r.x * rough), 1.0, -(g.y + r.y * rough))); N = normalize(mix(N, vec3(0.0, 1.0, 0.0), smoothstep(150.0, 2600.0, dist) * 0.86));
  float F = 0.02 + 0.98 * pow(1.0 - clamp(dot(-V, N), 0.0, 1.0), 5.0); F *= mix(1.0, 0.72, sea * smoothstep(0.4, 0.05, -V.y)); vec3 R = reflect(V, N); R.y = abs(R.y) + 0.003; R = normalize(R);
  float shade = inMap ? smoothstep(-3.0, 3.5, vW.y - texture2D(uSunH, u).r) : 1.0; vec3 m = skyCol(R); if (dist < 3000.0) { vec4 cl = clouds(R, vW, uSunD, uSunL * 1.05, uAmb * 1.7); m = mix(m, cl.rgb, cl.a); } m = mix(m, uSkyL, smoothstep(0.085, 0.0, R.y) * 0.8); bool dry = false;
  if (inMap && dist < 1700.0 && p.y < 3650.0 && R.y < 0.8) { // walk along the mirrored ray; how nearly it touches the land gives a soft edge and not a speckled one
    float t = 3.0 + 1.6 * hash1(gl_FragCoord.xy * 0.37), best = 1.0, bt = 0.0, by = 0.0; vec2 bv = vec2(0.0); for (int i = 0; i < 18; i++) { vec3 q = vW + R * t; vec2 v = mapUv(q.xz); if (max(abs(q.x), abs(q.z)) > 4080.0) break; float y = textureLod(uRoad, v, 0.0).b, e = (q.y - y - smoothstep(0.25, 0.6, textureLod(uRelief, v, 0.0).a) * 10.0) / t; if (e < best) { best = e; bt = t; by = y; bv = v; } if (e < 0.0) break; t *= 1.26; }
    float hit = smoothstep(0.045, 0.0, best); if (hit > 0.0) { vec3 k = bank(bv, vec3(0.0, by + 1.0, 0.0)); k = mix(k, uSkyL, 1.0 - exp(-uFogD * bt)); m = mix(m, k, hit * smoothstep(1700.0, 1200.0, dist)); dry = hit > 0.5; } }
  float hug = 99.0; if (uHn > 0 && dist < 1800.0) for (int i = 0; i < 8; i++) { if (i >= uHn) break; vec4 hb = uHb[i], hs = uHs[i]; vec2 q = p - hb.xy; float reach = hs.y + 150.0, dq = dot(q, q); if (dq > reach * reach) continue;
    vec2 lq = vec2(q.x * hb.z - q.y * hb.w, q.x * hb.w + q.y * hb.z); float hw = max(hs.x * (1.0 - uHk[i].x * smoothstep(0.3, 1.0, lq.y / hs.y)), 0.4), fade = smoothstep(reach, reach * 0.5, sqrt(dq)); vec3 O = vec3(lq.x, vW.y, lq.y), D = vec3(R.x * hb.z - R.z * hb.w, R.y, R.x * hb.w + R.z * hb.z) + 1e-5, L = vec3(uSunD.x * hb.z - uSunD.z * hb.w, uSunD.y, uSunD.x * hb.w + uSunD.z * hb.z) + 1e-5;
    vec4 c0 = ship(O, D, hs, uHk[i].x), c1 = ship(O, L, hs, uHk[i].x); if (c0.y > max(c0.x, 0.0)) { vec2 fn = c0.z * vec2(hb.z, -hb.w) + c0.w * vec2(hb.w, hb.z); m = mix(m, uHk[i].y * (uSunL * max(dot(fn, uSunD.xz), 0.0) + uAmb), fade * 0.94); dry = dry || fade > 0.5; } if (c1.y > max(c1.x, 0.0)) shade *= 1.0 - 0.8 * fade;
    if (hs.z < 0.0) { vec2 e = abs(lq) - vec2(hw, hs.y); hug = min(hug, length(max(e, 0.0)) + min(max(e.x, e.y), 0.0)); } }
  float s = max(dot(R, uSunD), 0.0); if (!dry) m += uSunC * (pow(s, 1400.0) * 60.0 + pow(s, 180.0) * 1.6 + pow(s, 24.0) * 0.12) * shade * uDay * (1.0 - 0.9 * smoothstep(0.7, 1.0, uCov));
  vec3 light = uSunL * max(uSunD.y, 0.0) * shade + uAmb, body = mix(vec3(0.05, 0.068, 0.04), mix(vec3(0.02, 0.105, 0.115), vec3(0.006, 0.034, 0.056), smoothstep(2.0, 16.0, deep)), sea) * light * 1.5; body += vec3(0.002, 0.018, 0.017) * uSunL * smoothstep(0.3, 1.2, h) * sea * open_;
  float path = deep / max(-V.y, 0.28), T = exp(-path * mix(0.5, 0.17, sea)), al = 1.0 - T * (1.0 - F); vec3 col = m * F + body * (1.0 - F) * (1.0 - T);
  // Foam: a thin edge on the river, rollers on the beach, white tops out at sea.
  float n1 = texture2D(uGrain, p * 0.13 + fl * 0.02).r, n2_ = texture2D(uGrain, p * 0.031 - fl * 0.006).r, fo = smoothstep(0.42, 0.02, deep + (n1 - 0.5) * 0.7) * mix(0.28, 0.8, sea);
  if (sea > 0.1 && deep < 7.0) { float ph = deep * 1.15 + uTime * 0.42 + n2_ * 2.6, w = fract(ph); fo = max(fo, sea * smoothstep(0.0, 0.14, w) * smoothstep(0.62, 0.12, w) * smoothstep(6.0, 1.6, deep) * smoothstep(0.36, 0.62, n1 * 0.55 + n2_ * 0.5) * 0.95); }
  float lace = smoothstep(0.53, 0.72, texture2D(uGrain, vec2(dot(p, vec2(0.94, 0.34)) * 0.06, dot(p, vec2(-0.34, 0.94)) * 0.016) - fl * 0.004).r * 0.55 + texture2D(uGrain, p * 0.23 + fl * 0.03).r * 0.5); fo = max(fo, smoothstep(0.6, 1.1, h * (0.75 + 0.6 * n2_)) * lace * 0.85 * sea * open_ * smoothstep(0.6, 1.1, uSeaK) * smoothstep(1500.0, 200.0, dist));
  if (hug < 9.0) fo = max(fo, smoothstep(2.6, 0.2, hug + (n1 - 0.5) * 5.0 + 0.7 * sin(uTime * 0.9 + (p.x + p.y) * 0.19)) * 0.75); vec3 fc = light * vec3(0.8, 0.84, 0.86); col = mix(col, fc, fo); al = mix(al, 1.0, fo);
  float fg = 1.0 - exp(-uFogD * dist); col = col * (1.0 - fg) + uSkyL * fg * al; gl_FragColor = vec4(col, al);
}`;

// ---- What world.js builds, done this map's way --------------------------------------------------------------------------------------
if (MAP.field) {
  const BASE = { buildSky: WORLD.buildSky, setSky: WORLD.setSky, readySky: WORLD.readySky, update: WORLD.update }, V4 = a => new THREE.Vector4(...a), INTO = { night: 'moon', dusk: 'evening', dawn: 'morning', storm: 'monsoon', null: 'evening' };
  Object.assign(U, { uDay: { value: 1 }, uSunL: { value: new THREE.Color() } });
  Object.assign(WORLD, {
    landK: 1.5, plaza: { x: 216, z: 24, y: 24 }, towers: [], traffic: new THREE.Object3D(), cars: [],

    bakeLand() {
      const n = GV * GV, half = THREE.DataUtils.toHalfFloat, rd = new Uint16Array(n * 4); for (let o = 0; o < n; o++) { rd[o * 4] = half(LAND.road[o]); rd[o * 4 + 1] = half(LAND.dash[o]); rd[o * 4 + 2] = half(HGT[o]); rd[o * 4 + 3] = half(LAND.near[o]); }
      const t = this.tRoad = new THREE.DataTexture(rd, GV, GV, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; this.tGrain = U.uGrain.value;
      REG.survey(); const m = REG.n, a = new Uint8Array(m * m * 4); for (let j = 0, o = 0; j < m; j++) for (let i = 0; i < m; i++, o++) { a[o * 4] = 255 * REG.snow[o]; a[o * 4 + 1] = 255 * REG.sand[o]; a[o * 4 + 2] = 255 * (j * 16 - HALF > -300 ? REG.rain[o] : REG.mtn[o]); a[o * 4 + 3] = 255 * REG.pine[o]; }
      const r = U.uReg.value = new THREE.DataTexture(a, m, m, THREE.RGBAFormat); r.minFilter = THREE.LinearMipmapLinearFilter; r.magFilter = THREE.LinearFilter; r.generateMipmaps = true; r.needsUpdate = true;
      SURF.relief(o => REG.at(REG.wood, (o % GV) * CELL - HALF, Math.floor(o / GV) * CELL - HALF));
    },
    makeLandMat() {
      const mat = new THREE.MeshLambertMaterial({ color: 0xffffff }), u = Object.assign({ uReg: U.uReg, uRoad: { value: this.tRoad }, uGrain: U.uGrain, uTime: U.uTime, uCov: U.uCov, uTreeD: U.uTreeD, uCoat: U.uCoat, uShC: U.uShC, uStrip: { value: STRIPS.map(s => new THREE.Vector4(s.x, s.z, s.hl, s.hw)) }, uApron: { value: APRONS.map(V4) }, uScar: { value: FIELD.scars.map(V4) }, uSkyT: U.uSkyT, uSkyM: U.uSkyM, uSkyL: U.uSkyL }, detUniforms());
      mat.onBeforeCompile = sh => { Object.assign(sh.uniforms, u); sh.vertexShader = 'varying vec3 vW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vW = position;'); sh.fragmentShader = landLight(FIELD_F + sh.fragmentShader.replace('#include <color_fragment>', FIELD_C)); }; return mat;
    },
    /** Hills beyond the edge of the map on three sides, coarser the farther out. South of it is open sea. */
    buildFar(G) {
      const out = [32, 80, 144, 224, 320, 430, 556, 700, 860, 1040, 1240, 1480, 1760, 2100, 2500, 3050, 3800, 4800, 6200, 8200], A = []; for (const d of out.slice().reverse()) A.push(-HALF - d); for (let v = -HALF; v <= HALF; v += 64) A.push(v); for (const d of out) A.push(HALF + d);
      const n = A.length, P = new Float32Array(n * n * 3), C = new Float32Array(n * n * 3), N = new Float32Array(n * n * 3), id = [], H_ = new Float32Array(n * n), use = new Uint8Array(n * n), inside = v => v > -HALF - 1 && v < HALF + 1;
      for (let j = 0; j + 1 < n; j++) for (let i = 0; i + 1 < n; i++) { if (inside(A[i]) && inside(A[i + 1]) && inside(A[j]) && inside(A[j + 1])) continue; if (A[j] > 3560) continue; const a = j * n + i, b = a + 1, c = a + n, d = c + 1; id.push(a, c, b, b, c, d); use[a] = use[b] = use[c] = use[d] = 1; }
      for (let j = 0, o = 0; j < n; j++) for (let i = 0; i < n; i++, o++) {
        if (!use[o]) continue; const x = A[i], z = A[j], h = H_[o] = heightAt(x, z), e = 24, dx = FIELD.raw(x - e, z) - FIELD.raw(x + e, z), dz = FIELD.raw(x, z - e) - FIELD.raw(x, z + e), l = Math.hypot(dx, 2 * e, dz), st = 1 - 2 * e / l; P.set([x, h, z], o * 3); N.set([dx / l, 2 * e / l, dz / l], o * 3);
        C.set([FIELD.sand(x, z) * (1 - FIELD.mtn(x, z)), Math.max(FIELD.rain(x, z), 0.8 * FIELD.pine(x, z)), clamp((h - FIELD.snowLine(x, z)) / 160 + 0.5, 0, 1)], o * 3);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('aF', new THREE.BufferAttribute(C, 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(id), 1));
      // Sand, wood and height over the snow line go in; where snow gives way to rock is worked out for every pixel, as on the land itself.
      const m = new THREE.MeshLambertMaterial({ color: 0xffffff }); m.onBeforeCompile = sh => { sh.uniforms.uGrain = U.uGrain; sh.vertexShader = 'attribute vec3 aF; varying vec3 vW, vF;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vW = position; vF = aF;'); sh.fragmentShader = 'uniform sampler2D uGrain; varying vec3 vW, vF; vec3 gFn;\n' + sh.fragmentShader.replace('#include <color_fragment>', `
  { vec2 p = vW.xz; vec3 n = inverseTransformDirection(normalize(vNormal), viewMatrix); float g0 = texture2D(uGrain, p * 0.0009 + 0.2).r, g1 = texture2D(uGrain, p * 0.0043).r, g2 = texture2D(uGrain, p * 0.017 + vW.y * 0.004).r, h1_ = texture2D(uGrain, vec2(dot(p, vec2(0.0023, 0.0017)), vW.y * 0.009)).r, gx = texture2D(uGrain, (p + vec2(14.0, 0.0)) * 0.0043).r - g1, gz = texture2D(uGrain, (p + vec2(0.0, 14.0)) * 0.0043).r - g1, st = 1.0 - n.y + (g1 - 0.5) * 0.34 + (h1_ - 0.5) * 0.4, rk = smoothstep(0.16, 0.26, st), sn = smoothstep(0.38, 0.6, vF.z + (g0 - 0.5) * 0.5 + (g2 - 0.5) * 0.2) * smoothstep(0.36, 0.26, st);
    gFn = normalize(n - vec3(gx, 0.0, gz) * (1.2 + 2.4 * rk)); vec3 c = mix(vec3(0.115, 0.122, 0.056), vec3(0.036, 0.048, 0.024) * (0.5 + g2), vF.y); c = mix(c, vec3(0.46, 0.33, 0.2), vF.x); c = mix(c, vF.x > 0.5 ? vec3(0.34, 0.225, 0.14) * (0.7 + 0.6 * texture2D(uGrain, vec2(vW.y * 0.0137, 0.37)).r) : vec3(0.17, 0.162, 0.155), rk); c *= 0.7 + 0.6 * g2 * (0.6 + 0.8 * h1_); c = mix(c, vec3(0.74, 0.79, 0.87), sn); diffuseColor.rgb = c; }`).replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(gFn, 0.0)).xyz);').replace('#include <lights_fragment_maps>', ''); };
      const o = this.far = new THREE.Mesh(g, m); o.frustumCulled = false; G.add(o);
    },
    buildSky(scene, renderer) {
      BASE.buildSky.call(this, scene, renderer); const ball = this.sky.children[0], u = { uSkyT: U.uSkyT, uSkyM: U.uSkyM, uSkyL: U.uSkyL, uTime: U.uTime, uStars: U.uStars, uFlash: U.uFlash, uDay: U.uDay, uSunD: U.uSunD, uSunC: U.uSunC, uSunL: U.uSunL, uAmb: U.uAmbS, uCloud: U.uCloud, uGrain: U.uGrain, uWind: U.uWind, uCov: U.uCov };
      ball.material.dispose(); ball.material = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u, vertexShader: 'varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }', fragmentShader: FIELD_SKY }); this.signs.visible = false;
    },
    readySky(name) { BASE.readySky.call(this, INTO[name] || (SKIES[name] ? name : 'noon')); },
    /** The sky by name; the island's names mean the nearest thing here. */
    setSky(name) {
      BASE.setSky.call(this, INTO[name] || (SKIES[name] ? name : 'noon')); const k = this.skyK, q = (a, d) => (a == null ? d : a); this.sky0 = name; U.uCov.value = q(k.cov, 0.5); U.uDay.value = q(k.day, 1); U.uCoat.value = k.snow ? 1 : 0; U.uAmb.value.set(k.up).multiplyScalar(k.amb * 0.318); U.uAmbS.value.copy(U.uAmb.value); /* the clouds' own: a light that falls over a battle does not reach them */ U.uAmbD.value.set(k.dn).multiplyScalar(k.amb * 0.318); U.uSunL.value.set(k.sun).multiplyScalar(k.sunI * 0.318); this.rainK = 0;
      if (typeof AIR !== 'undefined') AIR.sky(k); if (GFX.gunHemi) { GFX.gunHemi.color.set(k.up); GFX.gunHemi.groundColor.set(k.dn); GFX.gunHemi.intensity = Math.max(k.amb * 1.1, 2.9); GFX.gunKey.color.set(k.sun); GFX.gunKey.intensity = Math.max(k.sunI * 0.7, 1.7); GFX.gun.environment = GFX.world.environment; GFX.gunRim.color.set(k.sun); GFX.gunRim.intensity = 0.5; } /* what you hold mirrors the sky too, and stays readable under a dark one */
    },
    buildSea(G) {
      const u = { uW: { value: WAVES.map(w => new THREE.Vector4(w.a, w.kx, w.kz, w.w)) }, uRoad: { value: this.tRoad }, uReg: U.uReg, uRelief: U.uRelief, uWaterN: U.uWaterN, uGrain: U.uGrain, uCloud: U.uCloud, uSunH: U.uSunH, uWind: U.uWind, uCov: U.uCov, uWet: U.uWet, uHb: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, uHs: { value: Array.from({ length: 8 }, () => new THREE.Vector4(1, 1, 0, 1)) }, uHk: { value: Array.from({ length: 8 }, () => new THREE.Vector2()) }, uHn: { value: 0 } }; this.seaU = u; for (const k of ['uSeaT', 'uSeaK', 'uFogD', 'uTime', 'uDay', 'uSunD', 'uSunC', 'uSunL', 'uAmb', 'uSkyT', 'uSkyM', 'uSkyL']) u[k] = U[k];
      const m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: FIELD_SEA_V, fragmentShader: FIELD_SEA, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }); this.sea = new THREE.Mesh(this.seaGeo(), m); this.sea.frustumCulled = false; this.sea.renderOrder = -5; G.add(this.sea);
    },
    /** Everything the other map does not have: the hills beyond, the woods, the weather. */
    *grow(G, renderer) { this.buildFar(G); yield 0.6; if (typeof WOODS !== 'undefined') { WOODS.init(G, renderer); yield 0.68; } if (typeof AIR !== 'undefined') AIR.init(G); yield 0.72; },
    buildCity() { this.traffic.visible = false; },
    /** Boulders, lying in heaps: a big one with its own rubble round it. */
    sowWild() {
      const R = mulberry(88), free = (x, z) => { const o = Math.round((z + HALF) / CELL) * GV + Math.round((x + HALF) / CELL); if (LAND.near[o] < 13) return false; for (const k in PLACES) { const p = PLACES[k]; if (p.r0 && Math.hypot(x - p.x, z - p.z) < (k === 'academy' ? 560 : p.r0 + 10)) return false; } return true; };
      const set = (x, z, s, tint) => { if (free(x, z)) SCAT.put('rock' + (1 + (R() * 3 | 0)), x, z, R() * TAU, s, { solid: s > 0.8, tint }); };
      for (let i = 0; i < 5200; i++) { const x = -4000 + R() * 8000, z = -4000 + R() * 7000, h = heightAt(x, z); if (h < 1.5 || !free(x, z)) continue; const s = REG.at(REG.sand, x, z), m = REG.at(REG.mtn, x, z), n = normalAt(x, z, _nrm).y; if (n < 0.72) continue; const want = s > 0.5 ? (z > 800 ? 0.04 : 0.34) : m > 0.4 ? 0.4 : REG.at(REG.rain, x, z) > 0.5 ? 0.16 : 0.1; if (R() > want) continue; const big = 0.7 + R() * R() * (s > 0.5 || m > 0.4 ? 4.2 : 2), tint = ROCK_TINT[REG.kind(x, z)]; set(x, z, big, tint); for (let q = R() * 5 | 0; q > 0; q--) { const a = R() * TAU, d = big * (1.1 + R() * 2.4); set(x + Math.cos(a) * d, z + Math.sin(a) * d, big * (0.14 + 0.32 * R() * R()), tint); } }
    },
    update(cam, dt, focus) {
      BASE.update.call(this, cam, dt, focus); const k = this.skyK; U.uNeon.value *= k.neon == null ? 1 : k.neon; U.uFoe.value *= k.neon == null ? 1 : Math.min(1, k.neon * 1.2); U.uWind.value.x = (U.uTime.value * 0.0012) % 100; U.uWind.value.y = (U.uTime.value * 0.0004) % 100; U.uTreeD.value = 900 * Math.min(1.15, 0.45 + 0.55 * this.detail);
      const t = this.sun.target.position; U.uShC.value.set(t.x, t.z, this.sun.castShadow ? this.shadowR * 0.94 : 1); if (typeof WOODS !== 'undefined') WOODS.update(cam, dt); if (typeof AIR !== 'undefined') AIR.update(cam, dt);
    },
  });
}
/** A boulder: a ball cut flat by a dozen planes, then roughened. */
function boulderGeo(seed, squash) {
  const g = new THREE.IcosahedronGeometry(1, CHEAP ? 1 : 6), P = g.attributes.position, N = g.attributes.normal, R = mulberry(seed), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), t = new THREE.Vector3(), q = new THREE.Vector3(), cut = Array.from({ length: 12 }, () => { const w = R() * TAU, h = R() * 2 - 1, k = Math.sqrt(1 - h * h); return [Math.cos(w) * k, h, Math.sin(w) * k, 0.64 + 0.28 * R()]; });
  const at = (d, o) => { let r = 1.05; for (const k of cut) { const e = d.x * k[0] + d.y * k[1] + d.z * k[2]; if (e > 0.25) { const v = k[3] / e, h = clamp(0.5 + (r - v) / 0.14, 0, 1); r = lerp(r, v, h) - 0.07 * h * (1 - h); } } r *= 1 + 0.08 * n3(d.x * 2.1 + seed, d.y * 2.1, d.z * 2.1) + 0.04 * n3(d.x * 6, d.y * 6 + seed, d.z * 6); return o.set(d.x * r, d.y * r * squash + 0.45, d.z * r); };
  for (let i = 0; i < P.count; i++) { t.fromBufferAttribute(P, i).normalize(); const u = Math.abs(t.y) > 0.9 ? q.set(1, 0, 0) : q.set(0, 1, 0), x = u.clone().cross(t).normalize(), y = t.clone().cross(x), e = 0.05; at(t, a); at(q.copy(t).addScaledVector(x, e).normalize(), b); at(q.copy(t).addScaledVector(y, e).normalize(), c); b.sub(a); c.sub(a); b.cross(c).normalize(); P.setXYZ(i, a.x, a.y, a.z); N.setXYZ(i, b.x, b.y, b.z); }
  return g;
}
/** The cliffs' own stone laid on from three sides, with what the ground has here lying on top: snow, moss or sand. */
function boulderMat() {
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff }), u = { uDet: U.uDet, uDetN: U.uDetN, uReg: U.uReg, uGrain: U.uGrain, uCoat: U.uCoat };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u); sunlit(sh); sh.vertexShader = 'varying float vRh;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vRh = position.y;');
    sh.fragmentShader = 'precision highp sampler2DArray; uniform sampler2DArray uDet, uDetN; uniform sampler2D uReg, uGrain; uniform float uCoat; varying float vRh; vec3 gRn;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  { vec3 wn = inverseTransformDirection(normalize(vNormal), viewMatrix), w = pow(abs(wn), vec3(5.0)); w /= w.x + w.y + w.z; vec3 q = vWp / 3.7; vec4 a = texture(uDet, vec3(q.zy, 4.0)) * w.x + texture(uDet, vec3(q.xz, 4.0)) * w.y + texture(uDet, vec3(q.xy, 4.0)) * w.z;
    vec2 nx = texture(uDetN, vec3(q.zy, 4.0)).xy * 2.0 - 1.0, ny = texture(uDetN, vec3(q.xz, 4.0)).xy * 2.0 - 1.0, nz = texture(uDetN, vec3(q.xy, 4.0)).xy * 2.0 - 1.0; gRn = normalize(wn + vec3(0.0, nx.y, nx.x) * w.x + vec3(ny.x, 0.0, ny.y) * w.y + vec3(nz.xy, 0.0) * w.z);
    vec4 rg = texture2D(uReg, (vWp.xz + 4100.0) / 8200.0); rg.r = max(rg.r, uCoat * 0.53 * (1.0 - rg.g)); float top = gRn.y + (a.a - 0.5) * 0.7, g = texture2D(uGrain, vWp.xz * 0.11).r; vec3 c = a.rgb * diffuseColor.rgb * (0.8 + 0.4 * g);
    c = mix(c, vec3(0.062, 0.088, 0.026) * (0.6 + g), smoothstep(0.35, 0.8, top) * 0.85 * max(vWp.z > -300.0 ? rg.b : 0.0, rg.a * 0.8) * smoothstep(0.3, 0.6, g)); c = mix(c, vec3(0.5, 0.36, 0.22), smoothstep(0.55, 0.95, top) * 0.6 * rg.g);
    c = mix(c, vec3(0.78, 0.82, 0.9), smoothstep(0.4, 0.6, rg.r) * smoothstep(0.3, 0.62, top)); c *= mix(0.4, 1.0, smoothstep(0.25, 0.8, vRh)); vec3 earth = rg.g > 0.5 ? vec3(0.44, 0.31, 0.185) : vec3(0.1, 0.083, 0.052); diffuseColor.rgb = mix(c, earth, smoothstep(0.62, 0.36, vRh + (g - 0.5) * 0.4) * 0.85 * (1.0 - smoothstep(0.4, 0.6, rg.r))); }`) // earth and sand heaped against its foot
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(gRn, 0.0)).xyz);').replace('#include <lights_fragment_maps>', '');
  }; m.userData.shared = true; return m;
}
if (MAP.field) { let mat = null; for (let i = 1; i < 4; i++) SCAT.kinds['rock' + i] = { max: 420, far: 620, tough: true, geo: () => boulderGeo(40 + i * 7, [0.78, 0.6, 0.92][i - 1]), mat: () => mat || (mat = boulderMat()) }; }
const ROCK_TINT = { snow: new THREE.Color(0.95, 1, 1.1), sand: new THREE.Color(1.9, 1.35, 0.9), rain: new THREE.Color(0.8, 0.95, 0.65), pine: new THREE.Color(0.95, 0.98, 0.92), grass: new THREE.Color(1.1, 1.08, 0.98) };
