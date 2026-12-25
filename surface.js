// PROTOTYPE - NOT FOR PRODUCTION
// Question: Is learning five very different vehicles through graded exams in one big neon world, then fighting on foot, fun for a whole rank?
// Date: 2026-12-24
// Surfaces: what the ground is made of up close (ten materials, each with colour, height, bumps, roughness and
// hollows), ripples for water and puffs for clouds. No image files: the graphics card draws them once at the start
// from noise, and every tile fits its neighbour. Also here: the shade that hills throw, worked out from the height table.
'use strict';

// The ten materials, in the order they are stored. size: metres one tile covers. mean: its average colour, so that a map can tint it.
const DET = { GRASS: 0, PINE: 1, JUNGLE: 2, SAND: 3, ROCK: 4, SNOW: 5, ASPHALT: 6, GRAVEL: 7, CONCRETE: 8, MUD: 9 };
const DET_SIZE = [2.8, 3.2, 2.5, 5.5, 13, 9, 4.2, 3.4, 6, 4.4];
const DET_MEAN = [[0.105, 0.125, 0.044], [0.115, 0.082, 0.05], [0.066, 0.068, 0.034], [0.47, 0.335, 0.2], [0.2, 0.185, 0.165], [0.76, 0.8, 0.87], [0.06, 0.06, 0.064], [0.17, 0.145, 0.115], [0.3, 0.29, 0.27], [0.11, 0.078, 0.05]];

const BAKE_LIB = `
precision highp float; precision highp int; uniform float uL; varying vec2 vUv;
float h1(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float vn(vec2 p, float per) { vec2 i = floor(p), f = p - i; f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); vec2 a = mod(i, per), b = mod(i + 1.0, per); return mix(mix(h1(a), h1(vec2(b.x, a.y)), f.x), mix(h1(vec2(a.x, b.y)), h1(b), f.x), f.y); }
float fb(vec2 uv, float s, int o) { float a = 0.5, v = 0.0, n = 0.0; for (int i = 0; i < 9; i++) { if (i >= o) break; v += a * vn(uv * s + float(i) * 13.0, s); n += a; a *= 0.5; s *= 2.0; } return v / n; }
float rdg(vec2 uv, float s, int o) { float a = 0.5, v = 0.0, n = 0.0, w = 1.0; for (int i = 0; i < 9; i++) { if (i >= o) break; float r = 1.0 - abs(vn(uv * s + float(i) * 7.0, s) * 2.0 - 1.0); r *= r; v += a * r * w; n += a; w = clamp(r * 1.5, 0.0, 1.0); a *= 0.5; s *= 2.0; } return v / n; }
// Cells: distance to the nearest point, to the second nearest, and the nearest one's own number.
vec3 vor(vec2 uv, float s, float jit) { vec2 p = uv * s, i = floor(p), f = p - i; float a = 9.0, b = 9.0, id = 0.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)), c = mod(i + g, s), r = g + 0.5 + (h2(c + 3.1) - 0.5) * jit - f; float d = dot(r, r); if (d < a) { b = a; a = d; id = h1(c + 17.3); } else if (d < b) b = d; } return vec3(sqrt(a), sqrt(b), id); }
// The same, with its own number of repeats each way.
float vn2(vec2 p, vec2 per) { vec2 i = floor(p), f = p - i; f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); vec2 a = mod(i, per), b = mod(i + 1.0, per); return mix(mix(h1(a), h1(vec2(b.x, a.y)), f.x), mix(h1(vec2(a.x, b.y)), h1(b), f.x), f.y); }
float fb2(vec2 uv, vec2 s, int o) { float a = 0.5, v = 0.0, n = 0.0; for (int i = 0; i < 9; i++) { if (i >= o) break; v += a * vn2(uv * s + float(i) * 13.0, s); n += a; a *= 0.5; s *= 2.0; } return v / n; }
float rdg2(vec2 uv, vec2 s, int o) { float a = 0.5, v = 0.0, n = 0.0, w = 1.0; for (int i = 0; i < 9; i++) { if (i >= o) break; float r = 1.0 - abs(vn2(uv * s + float(i) * 7.0, s) * 2.0 - 1.0); r *= r; v += a * r * w; n += a; w = clamp(r * 1.5, 0.0, 1.0); a *= 0.5; s *= 2.0; } return v / n; }
vec3 vor2(vec2 uv, vec2 s, float jit) { vec2 p = uv * s, i = floor(p), f = p - i; float a = 9.0, b = 9.0, id = 0.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)), c = mod(i + g, s), r = g + 0.5 + (h2(c + 3.1) - 0.5) * jit - f; float d = dot(r, r); if (d < a) { b = a; a = d; id = h1(c + 17.3); } else if (d < b) b = d; } return vec3(sqrt(a), sqrt(b), id); }
// Blades, needles, twigs: thin strokes thrown down at every angle. Returns how high the top one is, its own number, and how far along it we are.
vec3 strokes(vec2 uv, float s, float len, float wid, float bend, float seed) {
  vec2 p = uv * s, i = floor(p); vec3 best = vec3(0.0);
  for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec2 g = vec2(float(x), float(y)), c = mod(i + g, s) + seed, q = p - i - g - h2(c); float an = h1(c + 3.7) * 6.2832, hh = h1(c + 9.1); vec2 d = vec2(cos(an), sin(an)); float u = dot(q, d), v = dot(q, vec2(-d.y, d.x)) + bend * u * u * (hh - 0.5), t = u / len + 0.5; if (t < 0.0 || t > 1.0) continue; float w = wid * (1.0 - t * t) + 0.006, z = smoothstep(w, w * 0.45, abs(v)) * (0.45 + 0.55 * hh) * (0.55 + 0.45 * t); if (z > best.x) best = vec3(z, hh, t); }
  return best;
}
// Fallen leaves: pointed ovals with a rib down the middle.
vec4 leaves(vec2 uv, float s, float len, float wid, float seed) {
  vec2 p = uv * s, i = floor(p); vec4 best = vec4(0.0);
  for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec2 g = vec2(float(x), float(y)), c = mod(i + g, s) + seed, q = p - i - g - h2(c); float an = h1(c + 5.7) * 6.2832, hh = h1(c + 1.1), k = 0.6 + 0.6 * h1(c + 8.8); vec2 d = vec2(cos(an), sin(an)); float u = dot(q, d) / (len * k), v = dot(q, vec2(-d.y, d.x)) / (wid * k); if (abs(u) > 1.0) continue; float e = 1.0 - pow(abs(u), 1.6) - abs(v); if (e < 0.0) continue; float rib = (0.7 + 0.3 * smoothstep(0.0, 0.12, abs(v))) * (0.9 + 0.1 * smoothstep(0.1, 0.4, abs(fract((u * 4.0 + abs(v) * 1.4)) - 0.5))), z = (0.35 + 0.65 * hh) * (0.82 + 0.18 * min(1.0, e * 4.0)); if (z > best.x) best = vec4(z, hh, rib, e); }
  return best;
}
`;
const BAKE_COLOR = BAKE_LIB + `
void main() {
  vec2 uv = vUv; vec3 c = vec3(0.5); float h = 0.5; int L = int(uL + 0.5); float big = fb(uv, 3.0, 4), mid = fb(uv + 0.31, 9.0, 4), fine = fb(uv + 0.67, 64.0, 3);
  if (L == 0) { // grass
    float soil = 0.18 + 0.1 * fine; vec3 a = strokes(uv, 22.0, 1.9, 0.11, 0.9, 0.0), b = strokes(uv + 0.37, 34.0, 1.8, 0.12, 0.8, 11.0), d = strokes(uv + 0.71, 48.0, 1.7, 0.14, 0.7, 23.0); d.x *= 0.62; b.x *= 0.82; vec3 k = a.x > b.x ? a : b; if (d.x > k.x) k = d; h = max(soil, 0.18 + 0.8 * k.x);
    vec3 g = mix(vec3(0.052, 0.078, 0.02), vec3(0.17, 0.2, 0.062), k.x * (0.5 + 0.7 * k.z)); g = mix(g, vec3(0.3, 0.26, 0.12) * (0.5 + 0.6 * k.x), smoothstep(0.66, 0.9, k.y + (big - 0.5) * 0.7)); c = mix(vec3(0.075, 0.055, 0.034) * (0.6 + 0.8 * fine), g, smoothstep(0.04, 0.2, k.x)); c *= 0.75 + 0.5 * mid; }
  else if (L == 1) { // a pine wood's floor: needles, twigs, moss
    vec3 a = strokes(uv, 40.0, 1.9, 0.055, 0.5, 2.0), b = strokes(uv + 0.43, 58.0, 1.8, 0.06, 0.4, 31.0), t = strokes(uv + 0.2, 7.0, 1.9, 0.05, 0.6, 5.0); float moss = smoothstep(0.52, 0.66, fb(uv + 0.13, 5.0, 5)); vec3 k = a.x > b.x ? a : b; h = 0.25 + 0.32 * k.x + 0.12 * fine;
    c = mix(vec3(0.05, 0.033, 0.02), mix(vec3(0.17, 0.1, 0.048), vec3(0.27, 0.17, 0.085), k.y), k.x); c = mix(c, vec3(0.06, 0.085, 0.022) * (0.5 + 1.1 * fine), moss * 0.85); h += moss * 0.12 * fine; if (t.x > 0.2) { c = mix(c, vec3(0.15, 0.115, 0.082) * (0.6 + 0.7 * fine), smoothstep(0.2, 0.4, t.x)); h = max(h, 0.45 + 0.5 * t.x); } c *= 0.75 + 0.5 * mid; }
  else if (L == 2) { // the rainforest's floor: wet leaves, roots, mud
    vec4 a = leaves(uv, 11.0, 0.95, 0.36, 1.0), b = leaves(uv + 0.39, 17.0, 0.9, 0.4, 21.0), d = leaves(uv + 0.77, 25.0, 0.85, 0.42, 47.0); b.x *= 0.8; d.x *= 0.62; vec4 k = a.x > b.x ? a : b; if (d.x > k.x) k = d; float root = smoothstep(0.86, 0.96, rdg(uv + 0.17, 3.0, 2)); h = 0.16 + 0.66 * k.x + 0.06 * fine;
    vec3 g = k.y < 0.4 ? mix(vec3(0.1, 0.055, 0.028), vec3(0.19, 0.12, 0.055), fract(k.y * 13.0)) : k.y < 0.8 ? mix(vec3(0.03, 0.06, 0.018), vec3(0.075, 0.12, 0.03), fract(k.y * 9.0)) : vec3(0.24, 0.2, 0.06); c = mix(vec3(0.035, 0.024, 0.015) * (0.6 + 0.8 * fine), g * k.z, smoothstep(0.02, 0.12, k.x)); c = mix(c, vec3(0.1, 0.07, 0.045) * (0.5 + fine), root); h = mix(h, 0.85, root * 0.8); c *= 0.7 + 0.6 * mid; }
  else if (L == 3) { // sand: wind ripples with a long and a short side
    float w = (uv.y * 26.0 + uv.x * 5.0) + (fb(uv, 4.0, 4) - 0.5) * 7.0, f = fract(w), r = f < 0.68 ? f / 0.68 : (1.0 - f) / 0.32; r = smoothstep(0.0, 1.0, r); float am = 0.35 + 0.65 * smoothstep(0.3, 0.7, big); h = 0.35 + 0.4 * r * am + 0.1 * fine;
    c = mix(vec3(0.42, 0.29, 0.165), vec3(0.55, 0.405, 0.245), 0.35 + 0.5 * r * am + 0.5 * (fine - 0.5)); float gr = h1(floor(uv * 512.0)); c *= 0.9 + 0.16 * gr; c = mix(c, vec3(0.3, 0.2, 0.12), step(0.985, h1(floor(uv * 256.0) + 5.0)) * 0.7); c *= 0.88 + 0.24 * mid; }
  else if (L == 4) { // rock: broken faces, cracks, lichen
    // Layers one above the other, each sticking out a little, broken by upright joints and worn ribs.
    vec2 w = vec2(fb(uv, 4.0, 5), fb(uv + 0.5, 4.0, 5)) - 0.5, q = uv + w * vec2(0.11, 0.06); float t = q.y * 7.0 + (fb(uv + 0.2, 3.0, 4) - 0.5) * 1.7, f = fract(t), lay = h1(vec2(mod(floor(t), 7.0), 3.0)), t2 = q.y * 23.0 + (fb(uv + 0.6, 5.0, 4) - 0.5) * 3.4, f2 = fract(t2), lay2 = h1(vec2(mod(floor(t2), 23.0), 9.0));
    float ribs = rdg2(q, vec2(6.0, 2.0), 7), rough = rdg(uv + 0.37, 9.0, 6), led = smoothstep(0.0, 0.1, f) * (1.0 - 0.6 * f), le2 = smoothstep(0.0, 0.16, f2) * (1.0 - 0.6 * f2), some = smoothstep(0.35, 0.65, fb(uv + 0.85, 4.0, 4)); vec3 b = vor2(q + 0.21, vec2(11.0, 6.0), 0.95); float jo = mix(1.0, smoothstep(0.0, 0.06, b.y - b.x), some);
    h = clamp((0.34 * ribs + 0.26 * led * (0.4 + 0.6 * lay) + 0.17 * le2 * lay2 + 0.06 * b.z * some + 0.22 * rough + 0.12 * fine) * mix(0.93, 1.0, jo), 0.0, 1.0);
    c = mix(vec3(0.094, 0.09, 0.088), vec3(0.31, 0.29, 0.262), clamp(0.1 + 0.34 * lay + 0.14 * lay2 + 0.42 * (h - 0.3) + (fine - 0.5) * 0.45 + 0.3 * rough, 0.0, 1.0)); c *= 1.0 - 0.36 * smoothstep(0.82, 1.0, f) - 0.18 * smoothstep(0.75, 1.0, f2) * lay2; c = mix(c, vec3(0.235, 0.18, 0.125), smoothstep(0.52, 0.78, fb2(uv + 0.3, vec2(9.0, 3.0), 5)) * 0.45); c = mix(c, vec3(0.2, 0.2, 0.14), smoothstep(0.62, 0.74, fb(uv + 0.8, 14.0, 5)) * 0.35); c *= mix(0.9, 1.0, jo); }
  else if (L == 5) { // snow: soft drifts, a crust, grains that catch the sun
    float dr = fb(uv + (vec2(big, mid) - 0.5) * 0.12, 4.0, 5), cr = rdg(uv + 0.4, 6.0, 4); h = 0.3 + 0.5 * dr + 0.12 * cr + 0.05 * fine; c = mix(vec3(0.6, 0.68, 0.82), vec3(0.88, 0.905, 0.94), clamp(h * 1.35 - 0.05, 0.0, 1.0)); c *= 0.965 + 0.05 * h1(floor(uv * 512.0)); }
  else if (L == 6) { // asphalt: small stones in tar, cracks, mended strips
    vec3 a = vor(uv, 128.0, 0.95), b = vor(uv + 0.3, 210.0, 0.95); float st = smoothstep(0.55, 0.2, a.x) * a.z; vec2 q = uv + (vec2(fb(uv, 8.0, 4), fb(uv + 0.5, 8.0, 4)) - 0.5) * 0.12; vec3 k = vor(q, 3.0, 1.0); float crack = smoothstep(0.012, 0.0, k.y - k.x) * smoothstep(0.45, 0.6, fb(uv + 0.9, 4.0, 3)); h = 0.45 + 0.35 * st + 0.12 * b.z;
    c = mix(vec3(0.034, 0.034, 0.037), vec3(0.125, 0.122, 0.118), st * 0.8 + 0.2 * b.z); c *= 0.72 + 0.56 * fb(uv + 0.2, 5.0, 5); float tar = smoothstep(0.045, 0.03, k.y - k.x) * smoothstep(0.52, 0.62, fb(uv + 0.9, 4.0, 3)); c = mix(c, vec3(0.018, 0.018, 0.02), tar * 0.8); h = mix(h, 0.5, tar); c *= 1.0 - 0.85 * crack; h *= 1.0 - 0.8 * crack; float oil = smoothstep(0.68, 0.8, fb(uv + 0.55, 3.0, 5)); c *= 1.0 - 0.35 * oil; }
  else if (L == 7) { // gravel and dry earth
    vec3 a = vor(uv, 13.0, 0.9), b = vor(uv + 0.27, 29.0, 0.95), d = vor(uv + 0.61, 61.0, 0.95); float s1 = sqrt(max(0.0, 1.0 - pow(a.x / (0.24 + 0.24 * a.z), 2.0))) * step(0.42, a.z), s2 = sqrt(max(0.0, 1.0 - pow(b.x / (0.22 + 0.26 * b.z), 2.0))) * step(0.3, b.z), s3 = sqrt(max(0.0, 1.0 - pow(d.x / 0.45, 2.0))) * step(0.35, d.z); h = 0.2 + 0.1 * fine; c = vec3(0.155, 0.118, 0.08) * (0.55 + 0.8 * fine) * (0.8 + 0.4 * mid);
    if (s3 > 0.01) { h = max(h, 0.22 + 0.2 * s3); c = mix(vec3(0.16, 0.135, 0.105), vec3(0.24, 0.215, 0.18), fract(d.z * 7.0)) * (0.55 + 0.45 * s3); } if (s2 > 0.01) { h = max(h, 0.25 + 0.36 * s2); c = mix(vec3(0.15, 0.13, 0.11), vec3(0.29, 0.265, 0.23), fract(b.z * 9.0)) * (0.5 + 0.5 * s2) * (0.85 + 0.3 * fine); } if (s1 > 0.01) { h = max(h, 0.3 + 0.62 * s1); c = mix(vec3(0.17, 0.155, 0.14), vec3(0.32, 0.295, 0.26), fract(a.z * 11.0)) * (0.5 + 0.5 * s1) * (0.8 + 0.4 * fine); } }
  else if (L == 8) { // concrete: stains, pits, hair cracks
    float st = fb(uv + 0.1, 4.0, 6), pit = step(0.93, vor(uv, 60.0, 1.0).z) * smoothstep(0.3, 0.1, vor(uv, 60.0, 1.0).x); vec2 q = uv + (vec2(mid, big) - 0.5) * 0.1; vec3 k = vor(q, 2.0, 1.0); float crack = smoothstep(0.008, 0.0, k.y - k.x) * smoothstep(0.5, 0.6, big); h = 0.6 + 0.12 * fine + 0.1 * st - 0.4 * pit - 0.4 * crack; c = mix(vec3(0.2, 0.19, 0.172), vec3(0.37, 0.36, 0.338), smoothstep(0.25, 0.75, st) * 0.8 + 0.2 * fine); c *= (1.0 - 0.45 * pit) * (1.0 - 0.7 * crack); c = mix(c, c * vec3(0.72, 0.6, 0.47), smoothstep(0.62, 0.76, fb(uv + 0.4, 6.0, 5)) * 0.55); }
  else { // mud: puddles, clods, small stones
    float n = fb(uv, 5.0, 6), cl = rdg(uv + 0.3, 7.0, 5), st = vor(uv + 0.4, 34.0, 1.0).x; h = 0.22 + 0.45 * n + 0.22 * cl + 0.1 * smoothstep(0.3, 0.12, st) * smoothstep(0.45, 0.6, big); c = mix(vec3(0.05, 0.033, 0.02), vec3(0.17, 0.122, 0.08), clamp(h * 1.3 - 0.1, 0.0, 1.0)); c *= 0.8 + 0.4 * fine; }
  gl_FragColor = vec4(pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2)), clamp(h, 0.0, 1.0));
}`;
// Bumps, roughness and hollows from the heights just drawn.
const BAKE_NORMAL = `precision highp float; uniform sampler2D t; uniform float uL, uN; varying vec2 vUv;
float H(vec2 o) { return texture2D(t, fract(vUv + o / uN)).a; }
void main() {
  float k[10]; k[0] = 4.0; k[1] = 3.2; k[2] = 4.0; k[3] = 3.4; k[4] = 9.0; k[5] = 5.0; k[6] = 1.6; k[7] = 4.2; k[8] = 1.4; k[9] = 6.0; float r[10]; r[0] = 0.86; r[1] = 0.9; r[2] = 0.6; r[3] = 0.92; r[4] = 0.84; r[5] = 0.62; r[6] = 0.78; r[7] = 0.9; r[8] = 0.82; r[9] = 0.55; int L = int(uL + 0.5); float s = k[0], q = r[0]; for (int i = 0; i < 10; i++) if (i == L) { s = k[i]; q = r[i]; }
  float h = H(vec2(0.0)), dx = (H(vec2(-1.0, 0.0)) - H(vec2(1.0, 0.0))) + 0.5 * (H(vec2(-2.0, 0.0)) - H(vec2(2.0, 0.0))), dy = (H(vec2(0.0, -1.0)) - H(vec2(0.0, 1.0))) + 0.5 * (H(vec2(0.0, -2.0)) - H(vec2(0.0, 2.0))); vec3 n = normalize(vec3(dx * s, dy * s, 1.0));
  float m = 0.0; for (int i = 0; i < 12; i++) { float a = float(i) * 2.399, d = 2.0 + float(i) * 1.4; m += H(vec2(cos(a), sin(a)) * d); } m /= 12.0; float ao = clamp(1.0 - (m - h) * 2.4, 0.25, 1.0); if (L == 9 || L == 2) q = mix(0.18, q, smoothstep(0.28, 0.42, h)); // puddles shine
  gl_FragColor = vec4(n.xy * 0.5 + 0.5, q, ao);
}`;
// Ripples: a crowd of small waves, all of which repeat at the tile's edge. xy: the slope, z: the height.
const BAKE_WATER = BAKE_LIB + `void main() { vec2 g = vec2(0.0); float h = 0.0; for (int i = 0; i < 46; i++) { vec2 r = h2(vec2(float(i), 7.0)); float m = 2.0 + floor(pow(float(i) / 46.0, 1.5) * 34.0), a = (r.x - 0.5) * 3.6 + 0.6; vec2 k = floor(vec2(cos(a), sin(a)) * m + 0.5); if (dot(k, k) < 0.5) k = vec2(1.0, 0.0); float am = 0.9 / pow(length(k), 1.05), ph = dot(k, vUv) * 6.2832 + r.y * 6.2832; h += am * sin(ph); g += am * cos(ph) * k; } gl_FragColor = vec4(clamp(g * 0.024 + 0.5, 0.0, 1.0), clamp(h * 0.12 + 0.5, 0.0, 1.0), 1.0); }`;
// Clouds: r heaped, g fine wisps, b high streaks.
const BAKE_CLOUD = BAKE_LIB + `void main() { vec2 uv = vUv; float w = 0.0, a = 0.55, s = 4.0; for (int i = 0; i < 4; i++) { w += a * (1.0 - smoothstep(0.0, 0.95, vor(uv + float(i) * 0.173, s, 1.0).x)); a *= 0.5; s *= 2.0; } float f = fb(uv, 4.0, 7), big = fb(uv + 0.37, 2.0, 3); float heap = clamp((f * 0.62 + w * 0.5) * (0.62 + 0.76 * big), 0.0, 1.0), wisp = fb(uv + 0.21, 16.0, 6); vec2 q = vec2(uv.x, uv.y) + (vec2(fb(uv, 3.0, 4), fb(uv + 0.5, 3.0, 4)) - 0.5) * 0.2; float st = fb(vec2(q.x, q.y * 6.0), 6.0, 6) * smoothstep(0.35, 0.7, fb(uv + 0.6, 3.0, 4)); gl_FragColor = vec4(heap, wisp, st, 1.0); }`;

const SURF = {
  /** Draws every material once and hands the results to the shaders through U. */
  make(renderer) {
    U.uGrain.value = this.grain(); if (!renderer) return;
    const N = CHEAP ? 256 : 512, cam = new THREE.Camera(), sc = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; sc.add(quad);
    const V = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', M = (f, u) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
    const RT = () => { const t = new THREE.WebGLRenderTarget(N, N, { depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); t.texture.wrapS = t.texture.wrapT = THREE.RepeatWrapping; return t; }, a = RT(), b = RT(), mc = M(BAKE_COLOR, { uL: { value: 0 } }), mn = M(BAKE_NORMAL, { uL: { value: 0 }, uN: { value: N }, t: { value: a.texture } });
    const tone = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; const n = DET_SIZE.length, C = new Uint8Array(N * N * 4 * n), D = new Uint8Array(N * N * 4 * n), one = new Uint8Array(N * N * 4), go = (m, rt) => { quad.material = m; renderer.setRenderTarget(rt); renderer.render(sc, cam); renderer.readRenderTargetPixels(rt, 0, 0, N, N, one); return one; };
    for (let i = 0; i < n; i++) { mc.uniforms.uL.value = mn.uniforms.uL.value = i; C.set(go(mc, a), i * N * N * 4); D.set(go(mn, b), i * N * N * 4); }
    const A = (d, srgb) => { const t = new THREE.DataArrayTexture(d, N, N, n); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };
    U.uDet.value = A(C, true); U.uDetN.value = A(D, false);
    const F = f => { const m = M(f, { uL: { value: 0 } }), t = new THREE.DataTexture(new Uint8Array(go(m, a)), N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; m.dispose(); return t; };
    U.uWaterN.value = F(BAKE_WATER); U.uCloud.value = F(BAKE_CLOUD);
    renderer.setRenderTarget(null); renderer.toneMapping = tone; for (const x of [a, b, mc, mn, quad.geometry]) x.dispose();
  },
  /** Soft noise that repeats: scratches, stains and patches on everything built. */
  grain() { return canvasTex(256, 256, (g, w, h) => { const d = g.createImageData(w, h), r = mulberry(5); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0, a = 0.5; for (const s of [4, 8, 16, 32, 64]) { const p = (x / w) * s, q = (y / h) * s, xi = Math.floor(p), yi = Math.floor(q), f = p - xi, e = q - yi, H = (i, j) => PERM[(PERM[((i % s) + s) % s + s] + ((j % s) + s) % s) & 255] / 255, u = f * f * (3 - 2 * f), t = e * e * (3 - 2 * e); v += a * lerp(lerp(H(xi, yi), H(xi + 1, yi), u), lerp(H(xi, yi + 1), H(xi + 1, yi + 1), u), t); a *= 0.6; } v = clamp((v / 1.15 - 0.5) * 1.5 + 0.5 + (r() - 0.5) * 0.16, 0, 1) * 255; const o = (y * w + x) * 4; d.data[o] = d.data[o + 1] = d.data[o + 2] = v; d.data[o + 3] = 255; } g.putImageData(d, 0, 0); }, { data: true, aniso: 8 }); },
  /** The land's slopes and hollows at every point of the height table: distant hills keep their creases however coarse their shape is drawn. extra(o): a number 0 to 1 to carry along. */
  relief(extra) {
    const a = new Uint8Array(GV * GV * 4), soft = this.blur(HGT, 5), wide = this.blur(soft, 14);
    for (let j = 0, o = 0; j < GV; j++) for (let i = 0; i < GV; i++, o++) { const dx = HGT[j * GV + Math.max(0, i - 1)] - HGT[j * GV + Math.min(GN, i + 1)], dz = HGT[Math.max(0, j - 1) * GV + i] - HGT[Math.min(GN, j + 1) * GV + i], l = Math.hypot(dx, 16, dz); a[o * 4] = 127.5 + 127.5 * dx / l; a[o * 4 + 1] = 127.5 + 127.5 * dz / l; a[o * 4 + 2] = 255 * clamp(1 - Math.max(0, soft[o] - HGT[o]) * 0.045 - Math.max(0, wide[o] - HGT[o]) * 0.0065, 0.28, 1); a[o * 4 + 3] = extra ? 255 * clamp(extra(o), 0, 1) : 0; }
    const t = new THREE.DataTexture(a, GV, GV, THREE.RGBAFormat); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; U.uRelief.value = t;
  },
  /** A box blur of the height table, r cells each way: two passes of running sums. */
  blur(src, r) {
    const t = new Float32Array(GV * GV), d = new Float32Array(GV * GV), n = 2 * r + 1;
    for (let j = 0; j < GV; j++) { const b = j * GV; let s = src[b] * r; for (let i = 0; i <= r; i++) s += src[b + i]; for (let i = 0; i < GV; i++) { t[b + i] = s / n; s += src[b + Math.min(GN, i + r + 1)] - src[b + Math.max(0, i - r)]; } }
    for (let i = 0; i < GV; i++) { let s = t[i] * r; for (let j = 0; j <= r; j++) s += t[j * GV + i]; for (let j = 0; j < GV; j++) { d[j * GV + i] = s / n; s += t[Math.min(GN, j + r + 1) * GV + i] - t[Math.max(0, j - r) * GV + i]; } } return d;
  },
  /** How high the hills' shade reaches over every point for a sun in direction d: whatever stands lower is in shadow. One sweep, from the sun's side to the far side. ahead: only work it out, for a sky that comes later. */
  shade(d, ahead) {
    const key = [d.x, d.y, d.z].map(v => v.toFixed(3)).join(), A = this.next || (this.next = { key: '', S: null, u: null }), n2_ = GV * GV; if (!ahead && A.key === key) { [this.SH, A.S] = [A.S, this.SH]; [this.SU, A.u] = [A.u, this.SU]; A.key = ''; this.tS.image.data = this.SU; this.tS.needsUpdate = true; return; } if (ahead && (A.key === key || !this.tS)) return;
    const S = ahead ? A.S || (A.S = new Float32Array(n2_)) : this.SH || (this.SH = new Float32Array(n2_)), half = THREE.DataUtils.toHalfFloat, h = Math.hypot(d.x, d.z) || 1e-6, tan = Math.min(20, d.y / h), xMain = Math.abs(d.x) >= Math.abs(d.z), a = xMain ? d.x : d.z, b = xMain ? d.z : d.x, dir = a > 0 ? 1 : -1, slip = b / Math.abs(a), drop = CELL * Math.hypot(1, slip) * tan, sm = xMain ? 1 : GV, sn = xMain ? GV : 1;
    for (let k = 0, m = dir > 0 ? GN : 0; k < GV; k++, m -= dir) for (let n = 0; n < GV; n++) { const o = m * sm + n * sn; if (!k) { S[o] = -999; continue; } const q = clamp(n + slip, 0, GN - 1e-3), n0 = q | 0, f = q - n0, p0 = (m + dir) * sm + n0 * sn, p1 = p0 + sn; S[o] = lerp(Math.max(S[p0], HGT[p0]), Math.max(S[p1], HGT[p1]), f) - drop; }
    const u = ahead ? A.u || (A.u = new Uint16Array(n2_)) : this.SU || (this.SU = new Uint16Array(n2_)); for (let o = 0; o < u.length; o++) u[o] = half(clamp(S[o], -900, 2000)); if (ahead) { A.key = key; return; }
    if (!this.tS) { const t = this.tS = new THREE.DataTexture(u, GV, GV, THREE.RedFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; U.uSunH.value = t; } this.tS.needsUpdate = true;
  },
  /** Is the sun hidden by a hill at this point? */
  shaded(x, y, z) { if (!this.SH) return false; const i = clamp(Math.round((x + HALF) / CELL), 0, GN), j = clamp(Math.round((z + HALF) / CELL), 0, GN); return y < this.SH[j * GV + i]; },
};

// ---- Shader parts shared by the ground of both maps ------------------------------------------------------------------
const GLSL_DET = `precision highp sampler2DArray;
uniform sampler2DArray uDet, uDetN; uniform sampler2D uRelief, uSunH, uCloud; uniform vec2 uWind; uniform float uCloudK, uWet; uniform vec3 uSunD, uSunC;
const float DSIZE[10] = float[10](${DET_SIZE.map(v => v.toFixed(2)).join(', ')});
const vec3 DMEAN[10] = vec3[10](${DET_MEAN.map(v => 'vec3(' + v.map(q => q.toFixed(3)).join(', ') + ')').join(', ')});
vec3 gN = vec3(0.0, 1.0, 0.0); float gAO = 1.0, gSun = 1.0, gSpec = 0.0, gShine = 40.0, gMir = 0.0;
// One material at p (metres). c: colour and height; n: bumps, roughness, hollows. far: mix in a much larger copy, so that the tiles do not show.
void surf(int k, vec2 p, vec2 dx, vec2 dy, float far, out vec4 c, out vec4 n) { float s = 1.0 / DSIZE[k], l = float(k); c = textureGrad(uDet, vec3(p * s, l), dx * s, dy * s); n = textureGrad(uDetN, vec3(p * s, l), dx * s, dy * s); if (far > 0.02) { vec3 q = vec3(p * s * 0.137 + 0.37, l); vec2 ex = dx * s * 0.137, ey = dy * s * 0.137; vec4 c2, n2;
  if (k < 3) { float L = max(5.0, 0.5 * log2(max(max(dot(ex, ex), dot(ey, ey)), 1e-12)) + log2(float(textureSize(uDet, 0).x))); c2 = textureLod(uDet, q, L); n2 = textureLod(uDetN, q, L); } // blades and leaves this large would look like a giant's: only their blotches
  else { c2 = textureGrad(uDet, q, ex, ey); n2 = textureGrad(uDetN, q, ex, ey); } c = mix(c, c2, far); n = mix(n, n2, far); } }
// The land's own slope here, from the relief map: finer than the triangles it is drawn with.
vec3 reliefN(vec4 r) { vec2 q = r.xy * 2.0 - 1.0; return vec3(q.x, sqrt(max(0.02, 1.0 - dot(q, q))), q.y); }
// Leans a slope by a material's bumps: b.x along x and b.y along z on flat ground, or up and along a cliff.
vec3 lean(vec3 n, vec2 b) { return normalize(vec3(n.x + b.x * n.y, n.y, n.z + b.y * n.y)); }
float hillSun(vec3 p, vec2 uv) { float s = smoothstep(-3.0, 3.5, p.y - texture2D(uSunH, uv).r); return uCloudK > 0.0 ? s * (1.0 - uCloudK * smoothstep(0.5, 0.72, texture2D(uCloud, (p.xz + uSunD.xz / max(uSunD.y, 0.2) * (900.0 - p.y)) / 5200.0 + uWind).r)) : s; }
`;
/** A material's light code with the sun dimmed by k (a shader expression). */
const sunTimes = k => THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= ' + k + ';');
/** The uniforms GLSL_DET needs. */
const detUniforms = () => ({ uDet: U.uDet, uDetN: U.uDetN, uRelief: U.uRelief, uSunH: U.uSunH, uCloud: U.uCloud, uWind: U.uWind, uCloudK: U.uCloudK, uWet: U.uWet, uSunD: U.uSunD, uSunC: U.uSunC });
/** For anything lit that stands in the world: hills throw their shade on it. Adds vWp, its place in the world. */
function sunlit(sh) {
  sh.uniforms.uSunH = U.uSunH; sh.uniforms.uHand = U.uHand;
  sh.vertexShader = 'uniform sampler2D uSunH;\nuniform float uHand;\nvarying float vSunK;\nvarying vec3 vWp;\n' + sh.vertexShader.replace('#include <fog_vertex>', `#include <fog_vertex>
  { vec4 wq = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    wq = instanceMatrix * wq;
  #endif
    wq = modelMatrix * wq; vWp = wq.xyz; vSunK = max(uHand, smoothstep(-2.5, 3.5, wq.y - textureLod(uSunH, (wq.xz + 4100.0) / 8200.0, 0.0).r)); }`);
  sh.fragmentShader = 'varying float vSunK;\nvarying vec3 vWp;\n' + sh.fragmentShader.replace('#include <lights_fragment_begin>', sunTimes('vSunK'));
}
