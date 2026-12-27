// PROTOTYPE - NOT FOR PRODUCTION
// Question: Is learning five very different vehicles through graded exams in one big neon world, then fighting on foot, fun for a whole rank?
// Date: 2026-12-24
// The forge: shapes put together from parts in code, the one "hard light" material they are drawn with
// (flat faces, glowing parts, changeable paint, neon along every sharp edge), and the loaders for the
// cars and street props modelled in Blender for OVERCLOCK GP.
'use strict';

// Numbers every shader in the world reads. world.js sets them each frame.
const U = {
  uTime: { value: 0 }, uNeon: { value: 1 }, uFoe: { value: 0.7 }, uInside: { value: 0 }, uHand: { value: 0 }, // uHand: 1 while what you hold is drawn, which stands in no hill's shade
  uSeaT: { value: 0 }, uSeaK: { value: 1 }, uStars: { value: 1 }, uFlash: { value: 0 },
  uSkyT: { value: new THREE.Color() }, uSkyM: { value: new THREE.Color() }, uSkyL: { value: new THREE.Color() }, uFogD: { value: 0.0002 },
  uSunD: { value: new THREE.Vector3(0.4, 0.7, 0.3).normalize() }, uSunC: { value: new THREE.Color() },
  // Surfaces (surface.js draws them): soft noise, the ten ground materials and their bumps, ripples, clouds, the land's slopes, and how high the hills' shade reaches.
  uGrain: { value: null }, uDet: { value: null }, uDetN: { value: null }, uWaterN: { value: null }, uCloud: { value: null }, uRelief: { value: null }, uSunH: { value: null },
  // The weather and the hour: cloud drift, how dark cloud shadows are, wet ground, dust in the air, street lamps mirrored in paint, how bright mirrors are, how worn things look.
  uWind: { value: new THREE.Vector2() }, uCloudK: { value: 0 }, uWet: { value: 0 }, uDustC: { value: new THREE.Color(0x5a5048) }, uDustK: { value: 0.25 }, uLamps: { value: 1 }, uShine: { value: 1 }, uWear: { value: 0.35 }, uBrake: { value: 0 },
};

const GLYPHS = '0123456789πΣ√∞∫Δ'; // what the falling code is made of
let _glyph = null;
function glyphTex() { // the glyphs in a 4 x 4 sheet
  return _glyph || (_glyph = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; [...GLYPHS].forEach((c, i) => { g.font = (i < 10 ? '700 112px ' + MONO_FONT : '700 104px ' + MATH_FONT); g.fillText(c, (i % 4 + 0.5) * 128, (Math.floor(i / 4) + 0.5) * 128 + 8); }); }, { data: true, clamp: true }));
}
const GLSL_HASH = 'float hash1(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }\n';
// Falling code on a surface: p in cells, returns how bright. Each column has its own speed and tail.
const GLSL_RAIN = `
uniform sampler2D uGlyph;
float codeRain(vec2 p, float t) {
  vec2 c = floor(p), f = p - c; float h = hash1(vec2(c.x, 7.0)), sp = 5.0 + 9.0 * h, tail = fract((c.y + t * sp + h * 60.0) / (18.0 + 22.0 * h));
  float g = floor(hash1(c + floor(t * (1.0 + 3.0 * hash1(c.yx)))) * 16.0), lit = pow(1.0 - tail, 2.6) + 0.9 * step(tail, 0.035);
  vec2 uv = (vec2(mod(g, 4.0), 3.0 - floor(g / 4.0)) + clamp(f, 0.04, 0.96)) * 0.25;
  return texture2D(uGlyph, uv).r * lit;
}
`;

// ---- The hard-light material ------------------------------------------------------------------------------
// Vertex data: color; aG = (glow, how much is paint, edge strength, part size / 40 m); aEdge = metres to each edge of the triangle.
// Shapes from Blender (warGeo) set the edge strength to -1, and aEdge = (baked shade, worn edge, ten times the metal + the roughness).
const HARD_V = 'attribute vec4 aG;\nattribute vec3 aEdge;\nvarying vec4 vG;\nvarying vec3 vEdge;\nvarying vec3 vObj;\nvarying vec3 vObjN;\n';
const HARD_F = GLSL_HASH + 'uniform vec3 uPaint, uEdgeC, uTint, uDustC; uniform vec3 uCamo[3]; uniform float uEdgeK, uEdgeW, uHit, uGone, uNeon, uGlowK, uFill, uFoe, uCamoS, uPanel, uGrit, uWear, uDustK, uShine; uniform sampler2D uGrain;\nvarying vec4 vG;\nvarying vec3 vEdge;\nvarying vec3 vObj;\nvarying vec3 vObjN;\nfloat gRough = 0.0, gSeam = 0.0, fOcc = 0.0, fWear = 0.0, fM = 0.0, fR = 0.0; vec2 gFace; bool fine = false;\n';
/** The material of every machine and building. o: paint, edge (colours), edgeK (how bright the edges glow), edgeW (how wide: 1 is for vehicles, less for what you hold), metal, rough, camo ([three colours] painted over the paint), camoS (the size of its blocks, metres), panel (metres between seams in big faces), grit (how stained and rough it is). Its live numbers are in userData.u. */
function hardMat(o = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, metalness: o.metal == null ? 0.4 : o.metal, roughness: o.rough == null ? 0.5 : o.rough, side: o.side || THREE.FrontSide });
  const u = { uPaint: { value: new THREE.Color(o.paint == null ? 0x24365e : o.paint) }, uEdgeC: { value: new THREE.Color(o.edge == null ? 0x19e3ff : o.edge) }, uTint: { value: new THREE.Color(0xffffff) }, uEdgeK: { value: o.edgeK == null ? 1 : o.edgeK }, uEdgeW: { value: o.edgeW == null ? 1 : o.edgeW }, uHit: { value: 0 }, uGone: { value: 0 }, uGlowK: { value: 1 }, uFill: { value: 0 }, uFoe: U.uFoe, uNeon: U.uNeon, uGrain: U.uGrain, uWear: U.uWear, uDustC: U.uDustC, uDustK: U.uDustK, uShine: U.uShine, uCamo: { value: (o.camo || [0, 0, 0]).map(c => new THREE.Color(c)) }, uCamoS: { value: o.camo ? o.camoS || 0.16 : 0 }, uPanel: { value: o.panel || 0 }, uGrit: { value: o.grit == null ? 0.6 : o.grit } };
  if (MAP.field) Object.assign(u, { uReg: U.uReg, uSunL: U.uSunL, uSunD: U.uSunD }); m.userData.u = u;
  // Second map: sunlit ground throws its own colour up at whatever stands on it, or every shaded wall would be as blue as the sky.
  const up = MAP.field ? `
  { vec3 wn = inverseTransformDirection(geometryNormal, viewMatrix); vec4 rg = texture2D(uReg, (vWp.xz + 4100.0) / 8200.0); vec3 gc = mix(mix(vec3(0.1, 0.112, 0.055), vec3(0.42, 0.3, 0.18), rg.g), vec3(0.72, 0.77, 0.85), smoothstep(0.4, 0.6, rg.r));
    iblIrradiance = mix(iblIrradiance, vec3(dot(iblIrradiance, vec3(0.3333))), 0.6); irradiance = mix(irradiance, vec3(dot(irradiance, vec3(0.3333))), 0.35) + gc * uSunL * max(uSunD.y, 0.0) * 3.1416 * (0.5 - 0.5 * wn.y) * (0.2 + 0.75 * vSunK); }` : '';
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u); sunlit(sh); if (up) sh.fragmentShader = 'uniform sampler2D uReg; uniform vec3 uSunL, uSunD;\n' + sh.fragmentShader;
    sh.vertexShader = HARD_V + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vG = aG; vEdge = aEdge; vObj = position; vObjN = normal;');
    sh.fragmentShader = HARD_F + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
  if (uGone > 0.0 && hash1(floor(vObj.xy * 5.0) + floor(vObj.z * 5.0) * 17.0) < uGone) discard;
  vec3 coat = uPaint; vec3 an = abs(vObjN); gFace = an.y > max(an.x, an.z) ? vObj.xz : (an.x > an.z ? vObj.zy : vObj.xy); float g1 = texture2D(uGrain, gFace * 0.09 + 0.37).r, g2 = texture2D(uGrain, gFace * 0.71).r;
  if (uCamoS > 0.0) { vec2 cp = floor(vec2(vObj.x * 0.92 + vObj.y * 0.55, vObj.z + vObj.y * 0.38) / uCamoS) * uCamoS; float cf = uCamoS < 0.05 ? 5.5 : 1.0; /* cloth has smaller patches than a hull */ float ca = textureLod(uGrain, cp * 0.062 * cf, 0.0).r + (hash1(cp * 7.0) - 0.5) * 0.12, cb = textureLod(uGrain, cp * 0.085 * cf + 0.43, 0.0).r + (hash1(cp * 9.0 + 3.0) - 0.5) * 0.12; coat = ca > 0.54 ? uCamo[1] : uCamo[0]; if (cb > 0.6) coat = uCamo[2]; }
  diffuseColor.rgb = mix(diffuseColor.rgb, coat, vG.y) * uTint;
  fine = vG.z < -0.5;
  if (fine) { // modelled in Blender: grime in the hollows, dust on top and low down, paint rubbed through to metal along the edges
    fOcc = clamp(vEdge.x, 0.0, 1.0); fWear = vEdge.y; float pk = vEdge.z + 0.0005; fM = floor(pk) * 0.1; fR = fract(pk);
    if (vG.x < 0.05) {
      if (vG.w < 0.045) { g1 = texture2D(uGrain, gFace * 0.6 + 0.37).r; g2 = texture2D(uGrain, gFace * 4.3).r; } float g3 = texture2D(uGrain, gFace * (vG.w < 0.045 ? 14.0 : 2.3) + 0.17).r, drip = an.y < 0.6 ? texture2D(uGrain, vec2(gFace.x * 1.3, gFace.y * 0.09)).r : 0.5;
      diffuseColor.rgb *= (1.0 + uGrit * ((g1 - 0.5) * 0.45 + (g2 - 0.5) * 0.3 + (g3 - 0.5) * 0.18 + (drip - 0.55) * 0.35)) * (1.0 - 0.5 * fOcc);
      float dust = clamp(uDustK * (smoothstep(1.4, 0.1, vObj.y) * 0.6 * step(0.045, vG.w) + fOcc * 0.9 + smoothstep(0.35, 0.9, vObjN.y) * 0.25) * smoothstep(0.2, 0.8, g1 * 0.6 + g2 * 0.5), 0.0, 0.75); diffuseColor.rgb = mix(diffuseColor.rgb, uDustC, dust);
      float px = max(max(fwidth(vObj.x), fwidth(vObj.y)), fwidth(vObj.z)), rub = fWear * smoothstep(0.38, 0.62, g2 * 0.6 + g3 * 0.4) * min(1.0, 0.45 + uWear) * 0.8 * (vG.w < 0.045 ? 1.0 : clamp(1.5 - px * 90.0, 0.12, 1.0)); /* thinner than a dot, a bright edge would only flicker */ diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.38, 0.385, 0.39), rub); fM = mix(fM, 0.75, rub); gRough = (g2 - 0.5) * 0.25 + (g1 - 0.5) * 0.22 + (g3 - 0.5) * 0.12 + dust * 0.35 - rub * 0.2; }
  } else if (vG.x < 0.05) { // stains, dust that settles low, seams between the plates of anything big, bright metal where edges are rubbed
    float eg = min(min(vEdge.x, vEdge.y), vEdge.z), big = step(0.09, vG.w), drip = an.y < 0.6 ? texture2D(uGrain, vec2(gFace.x * 0.6, gFace.y * 0.045)).r : 0.5; gRough = (g2 - 0.5) * 0.3 + (g1 - 0.5) * 0.35;
    diffuseColor.rgb *= 1.0 + uGrit * ((g1 - 0.5) * 0.7 + (g2 - 0.5) * 0.35 + (drip - 0.55) * 0.5 * big);
    if (uPanel > 0.0 && big > 0.5) { vec2 q = abs(fract(gFace / uPanel + 0.5) - 0.5) * uPanel; float sw = max(fwidth(gFace.x), fwidth(gFace.y)), s = 1.0 - smoothstep(0.012, 0.03 + sw, min(q.x, q.y)); s *= clamp(1.6 - sw * 9.0, 0.0, 1.0); gSeam = s; diffuseColor.rgb *= 1.0 - 0.6 * s; vec2 id = floor(gFace / uPanel + 0.5); diffuseColor.rgb *= 0.93 + 0.14 * hash1(id + vG.w * 91.0); }
    float dust = uDustK * smoothstep(1.5, 0.0, vObj.y) * smoothstep(0.25, 0.8, g1 * 0.6 + g2 * 0.5); diffuseColor.rgb = mix(diffuseColor.rgb, uDustC, dust); gRough += dust * 0.4;
    float rub = (1.0 - smoothstep(0.0, 0.05 * uEdgeW + 0.004, eg)) * smoothstep(0.42, 0.62, g2) * uWear * vG.z; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.37, 0.39), rub * 0.75); gRough -= rub * 0.25; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp((fine ? fR : roughness) + gRough, fine ? 0.05 : 0.12, 1.0);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = fine ? fM : metalness;')
      .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n  radiance *= uShine * (1.0 - 0.6 * gSeam);' + up)
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n  if (fine) { float ao = 1.0 - 0.8 * fOcc; reflectedLight.indirectDiffuse *= ao; reflectedLight.indirectSpecular *= ao * ao; reflectedLight.directDiffuse *= 1.0 - 0.25 * fOcc; reflectedLight.directSpecular *= 1.0 - 0.5 * fOcc; }')
      .replace('#include <emissivemap_fragment>', `
  { float e = min(min(vEdge.x, vEdge.y), vEdge.z), ew = fwidth(e), size = max(vG.w * 40.0, 0.05), keep = clamp(1.35 - ew * 9.0 / size, 0.0, 1.0);
    float line = (1.0 - smoothstep(0.008 * uEdgeW + ew * 0.35, 0.022 * uEdgeW + ew * 1.45, e)) * vG.z * keep + (1.0 - keep) * uFill * uFoe; // far off, thin lines fade out: enemies glow all over instead
    if (fine) { keep = clamp(1.35 - max(max(fwidth(vObj.x), fwidth(vObj.y)), fwidth(vObj.z)) * 9.0 / size, 0.0, 1.0); line = fWear * keep * ${MAP.field ? '0.0' : '0.3'} + (1.0 - keep) * uFill * uFoe; }
    totalEmissiveRadiance += diffuseColor.rgb * vG.x * 2.4 * uGlowK + uEdgeC * line * uNeon * uEdgeK * 1.25 + vec3(1.0, 0.85, 0.8) * uHit + uEdgeC * step(0.001, uGone) * 0.5; }`);
  };
  m.customProgramCacheKey = () => 'hard3';
  return m;
}

const _v = new THREE.Vector3(), _c = new THREE.Color();
/** On the second map the city's navy plates turn to gunmetal, and its strips of neon to dull paint. Changes the colour, returns how much it still glows. */
const dull = (c, glow) => { const { r, g, b } = c; if (glow > 0.3 && (b > r * 1.6 && g > r * 1.5 || b > 0.3 && b > g * 2 && r > g * 2.2 || g > r * 2 && g > b * 1.8)) { c.setRGB(0.3, 0.29, 0.23); return glow * 0.12; } if (glow <= 0.3 && b > Math.max(r, g) * 1.25) { const l = (0.3 * r + 0.55 * g + 0.15 * b) * 1.1; c.setRGB(l * 1.06, l * 1.02, l * 0.92); } return glow; };
/** What you hold on the second map: steel, tan and olive in place of the city's navy and neon, light enough to read against dark woods. */
const ARM_COAT = { '#24365e': '#62645f', '#121829': '#41423f', '#3a4f86': '#83857d', '#3a1c4c': '#94805c', '#1d4a34': '#666c46', '#5a3a14': '#80592f', '#141a2c': '#35322b', '#1c2440': '#443f34', '#22315a': '#716a50', '#1ae4ff': '#ff6a30', '#7efe5b': '#ffa040' };
/** Parts gathered into one geometry. Every shape call takes a colour and o: { rx, ry, rz, s, glow, paint, edge, soft }; soft rounds the light over a shape's corners. */
class Kit { // k.lean: small parts are left out and round ones get fewer corners, for figures far off
  constructor() { this.P = []; this.N = []; this.C = []; this.G = []; this.E = []; this.M = new THREE.Matrix4(); this.stack = []; }
  /** Run fn with everything it adds moved to (x, y, z), turned and scaled. */
  at(x, y, z, fn, o = {}) {
    this.stack.push(this.M.clone()); const s = o.s || 1;
    this.M.multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0)), new THREE.Vector3(o.flip ? -s : s, s, s)));
    fn(this); this.M = this.stack.pop(); return this;
  }
  /** Run fn twice, the second time mirrored left to right. */
  both(fn) { fn(this, 1); this.at(0, 0, 0, k => fn(k, -1), { flip: true }); return this; }
  add(geo, x, y, z, col, o = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo, a = g.attributes.position, n = a.count, s = o.s || 1;
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0)), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s)).premultiply(this.M);
    const flip = m.determinant() < 0, pts = []; for (let i = 0; i < n; i++) pts.push(_v.fromBufferAttribute(a, i).applyMatrix4(m).clone());
    _c.set(this.coat && this.coat[col] || col); const glow = this.plain && !o.lit ? dull(_c, o.glow || 0) : o.glow || 0, r = _c.r, gg = _c.g, b = _c.b, paint = o.paint || 0, edge = o.edge == null ? 0.8 : o.edge;
    // A flat normal for each triangle, then: which of its edges are sharp enough to draw?
    const T = [], seen = new Map(), key = q => Math.round(q.x * 500) + ',' + Math.round(q.y * 500) + ',' + Math.round(q.z * 500);
    let lo = new THREE.Vector3(1e9, 1e9, 1e9), hi = new THREE.Vector3(-1e9, -1e9, -1e9); pts.forEach(q => { lo.min(q); hi.max(q); }); const size = clamp(hi.distanceTo(lo) / 40, 0.004, 1);
    for (let i = 0; i < n; i += 3) {
      const A = pts[i], B = pts[flip ? i + 2 : i + 1], C = pts[flip ? i + 1 : i + 2], nx = new THREE.Vector3().subVectors(B, A).cross(_v.subVectors(C, A)), ar = nx.length(); if (ar < 1e-9) continue; nx.divideScalar(ar);
      const t = { q: [A, B, C], n: nx, ar, k: [key(A), key(B), key(C)] }; T.push(t);
      for (let e = 0; e < 3; e++) { const p = t.k[(e + 1) % 3], q = t.k[(e + 2) % 3], id = p < q ? p + '|' + q : q + '|' + p; if (!seen.has(id)) seen.set(id, []); seen.get(id).push(nx); }
    }
    const sharp = o.sharp == null ? 0.9 : o.sharp, soft = o.soft ? new Map() : null; if (soft) { for (const t of T) for (const k of t.k) { let v = soft.get(k); if (!v) soft.set(k, v = new THREE.Vector3()); v.addScaledVector(t.n, t.ar); } for (const v of soft.values()) v.normalize(); }
    for (const t of T) {
      const h = [1e3, 1e3, 1e3]; // metres from each corner to the edge across from it, or far when that edge is not drawn
      if (edge > 0) for (let e = 0; e < 3; e++) { const p = t.k[(e + 1) % 3], q = t.k[(e + 2) % 3], L = seen.get(p < q ? p + '|' + q : q + '|' + p); if (L.length < 2 || L.some(v => v.dot(t.n) < sharp)) h[e] = t.ar / Math.max(1e-6, t.q[(e + 1) % 3].distanceTo(t.q[(e + 2) % 3])); }
      for (let c = 0; c < 3; c++) {
        const q = t.q[c], w = soft ? soft.get(t.k[c]) : t.n; this.P.push(q.x, q.y, q.z); this.N.push(w.x, w.y, w.z); this.C.push(r, gg, b); this.G.push(glow, paint, edge, size);
        for (let e = 0; e < 3; e++) this.E.push(h[e] > 999 ? 1e3 : e === c ? h[e] : 0);
      }
    }
    if (g !== geo) g.dispose(); return this;
  }
  box(w, h, d, x, y, z, col, o) { if (this.lean && Math.max(w, h, d) < 0.075 && !(o && o.glow)) return this; return this.add(new THREE.BoxGeometry(w, h, d), x, y, z, col, o); }
  /** A block whose top (w2 x d2, moved by sx, sz) differs from its bottom (w1 x d1). Its base sits at y. */
  frus(w1, d1, w2, d2, h, x, y, z, col, o = {}) {
    const a = w1 / 2, b = d1 / 2, c = w2 / 2, e = d2 / 2, sx = o.sx || 0, sz = o.sz || 0, B = [[-a, 0, -b], [a, 0, -b], [a, 0, b], [-a, 0, b]], T = [[sx - c, h, sz - e], [sx + c, h, sz - e], [sx + c, h, sz + e], [sx - c, h, sz + e]];
    return this.quads([[B[3], B[2], T[2], T[3]], [B[1], B[0], T[0], T[1]], [B[2], B[1], T[1], T[2]], [B[0], B[3], T[3], T[0]], [T[3], T[2], T[1], T[0]], [B[0], B[1], B[2], B[3]]], x, y, z, col, o);
  }
  quads(qs, x, y, z, col, o) { const p = []; for (const [a, b, c, d] of qs) { p.push(...a, ...b, ...c); if (d) p.push(...a, ...c, ...d); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return this.add(g, x, y, z, col, o); }
  /** A round or many-sided bar, r1 at the bottom, r2 at the top. o.ax: 'x' or 'z' lays it along that axis. */
  cyl(r1, r2, h, n, x, y, z, col, o = {}) { if (this.lean) { if (Math.max(r1, r2) < 0.013 || Math.max(r1, r2, h) < 0.06 && !o.glow) return this; n = Math.min(n, 5); } const g = new THREE.CylinderGeometry(r2, r1, h, n, 1, !!o.open); if (o.turn) g.rotateY(o.turn); if (o.ax === 'z') g.rotateX(Math.PI / 2); else if (o.ax === 'x') g.rotateZ(-Math.PI / 2); return this.add(g, x, y, z, col, Object.assign({ sharp: n > 9 ? 0.75 : 0.9 }, o)); }
  ball(r, x, y, z, col, o = {}) { if (this.lean && r < 0.04 && !o.glow) return this; return this.add(new THREE.IcosahedronGeometry(r, this.lean ? 0 : o.detail == null ? 1 : o.detail), x, y, z, col, o); }
  ring(R, r, n, m, x, y, z, col, o = {}) { if (this.lean) { n = Math.min(n, 9); m = 3; } return this.add(new THREE.TorusGeometry(R, r, m, n, o.arc || TAU), x, y, z, col, Object.assign({ edge: 0 }, o)); }
  /** A flat outline [[x, z], ...] with thickness t: wings, fins, floors. */
  slab(pts, t, x, y, z, col, o = {}) { const s = new THREE.Shape(); pts.forEach((p, i) => (i ? s.lineTo(p[0], -p[1]) : s.moveTo(p[0], -p[1]))); const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, -t / 2, 0); return this.add(g, x, y, z, col, o); }
  /** A side view [[z, y], ...] pulled out to a width across x. */
  side(pts, w, x, y, z, col, o = {}) { const s = new THREE.Shape(); pts.forEach((p, i) => (i ? s.lineTo(-p[0], p[1]) : s.moveTo(-p[0], p[1]))); const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); g.translate(0, 0, -w / 2); g.rotateY(Math.PI / 2); return this.add(g, x, y, z, col, o); }
  /** A skin over cross-sections: rows of { z, p: [[x, y], ...] } running round the body, the same count in each. */
  loft(rows, x, y, z, col, o = {}) {
    const q = [], n = rows[0].p.length, V = (r, i) => { const a = rows[r].p[(i + n) % n]; return [a[0], a[1], rows[r].z]; };
    for (let r = 0; r + 1 < rows.length; r++) for (let i = 0; i < n; i++) q.push([V(r, i), V(r, i + 1), V(r + 1, i + 1), V(r + 1, i)]);
    if (!o.open) for (const [r, back] of [[0, true], [rows.length - 1, false]]) for (let i = 1; i + 1 < n; i++) q.push(back ? [V(r, 0), V(r, i + 1), V(r, i)] : [V(r, 0), V(r, i), V(r, i + 1)]);
    return this.quads(q, x, y, z, col, o);
  }
  geo() {
    const g = new THREE.BufferGeometry(), A = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
    A('position', this.P, 3); A('normal', this.N, 3); A('color', this.C, 3); A('aG', this.G, 4); A('aEdge', this.E, 3); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}
/** A cross-section for loft(): an eight-sided hull w wide and h high round (0, y), its corners cut by c (0 to 1). */
const oct = (w, h, y, c = 0.4) => { const a = w / 2, b = h / 2, i = a * (1 - c), j = b * (1 - c); return [[a, y - j], [a, y + j], [i, y + b], [-i, y + b], [-a, y + j], [-a, y - j], [-i, y - b], [i, y - b]]; };
const _forged = {};
/** Geometry made once and kept under a name. */
function forge(name, fn) { if (!_forged[name]) { const k = new Kit(); k.plain = MAP.field; if (MAP.field && name.startsWith('arm:')) k.coat = ARM_COAT; fn(k); _forged[name] = k.geo(); _forged[name].userData.shared = true; } return _forged[name]; }

// ---- Parts modelled in Blender ------------------------------------------------------------------------------------
const b64 = s => { const t = atob(s), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; };
const PROP_MATS = { metal: ['#7e8fae', 0], dark: ['#161c2e', 0], iron: ['#39435c', 0], rust: ['#5d3c40', 0], beacon: ['#ff3347', 1], light: ['#bfe6ff', 1], concrete: ['#5b647c', 0], stripe: ['#ffb020', 0.3], paint: ['#1c8fb8', 0.12], glowpanel: ['#19e3ff', 1], leaf: ['#1c9c86', 0.08], bark: ['#50405a', 0], stone: ['#56607e', 0], stem: ['#7a6cae', 0.1], glowcap: ['#a84cff', 0.8] };
/** A street prop from assets/kit.js in the hard-light material's format. */
function propGeo(name) {
  const key = 'prop:' + name; if (_forged[key]) return _forged[key];
  const M = window.MODELS && window.MODELS[name]; if (!M) return forge('prop:none', k => k.box(1, 1, 1, 0, 0.5, 0, '#56607e'));
  const pos = new Float32Array(b64(M.pos).buffer), nor = new Float32Array(b64(M.nor).buffer), idx = new Uint32Array(b64(M.idx).buffer), oc = M.col ? b64(M.col) : null, n = pos.length / 3, col = new Float32Array(n * 3), aG = new Float32Array(n * 4), aE = new Float32Array(n * 3).fill(1e3);
  for (const q of M.groups) { const [hex, glow] = PROP_MATS[q.mat] || PROP_MATS.metal; _c.set(hex); for (let t = q.start; t < q.start + q.count; t++) { const i = idx[t], k = oc && !glow ? oc[i * 3] / 255 : 1; col[i * 3] = _c.r * k; col[i * 3 + 1] = _c.g * k; col[i * 3 + 2] = _c.b * k; aG[i * 4] = glow; } }
  const g = new THREE.BufferGeometry(), A = (nm, a, k) => g.setAttribute(nm, new THREE.BufferAttribute(a, k)); A('position', pos, 3); A('normal', nor, 3); A('color', col, 3); A('aG', aG, 4); A('aEdge', aE, 3); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); g.userData.shared = true;
  return (_forged[key] = g);
}

// The machines and weapons of blender/build_war.py. What their faces are made of, in the order warlib.py numbers them: the colour on the
// island by night, the colour on the second map by day (@ takes it from NULL's), metal, roughness, glow on each map, how much is paint.
const WAR_LOOK = {
  paint: ['#24365e', '#8a7a5a', 0.2, 0.62, 0, 0, 1], paint2: ['#141d36', '#47412f', 0.2, 0.6, 0, 0, 0.45], dark: ['#0e1424', '#2a2925', 0.4, 0.55], steel: ['#6c7893', '#6d6c66', 0.8, 0.44], bright: ['#cfd8ea', '#bab8b0', 1, 0.22], rubber: ['#0c0d11', '#1d1c1a', 0, 0.92], glass: ['#0a1626', '#0b1216', 0.5, 0.07], lens: ['#1a5cff', '#1b3446', 0.4, 0.08, 0.5, 0.1],
  glow: ['#19e3ff', '#4d4a3b', 0, 0.8, 1, 0], head: ['#dff3ff', '#fff0cf', 0, 0.3, 1, 0.3], tail: ['#ff2440', '#8e1f1a', 0, 0.4, 1, 0.3], amber: ['#ffb020', '#c77a1a', 0, 0.4, 0.9, 0.25], mark: ['#b9cbee', '#d6cfba', 0, 0.75], mark2: ['#19e3ff', '#d9d1b8', 0, 0.75, 0.6, 0], cloth: ['#2a3352', '#6f684f', 0, 0.95], heat: ['#2c2430', '#453a33', 0.7, 0.55],
  void: ['#020308', '#070706', 0, 1], track: ['#1a2036', '#3a3733', 0.6, 0.6], brass: ['#d09a48', '#b08a44', 1, 0.3], poly: ['#141a2c', '#31312d', 0, 0.62], poly2: ['#2d3c66', '#7f6f52', 0, 0.68], glove: ['#141a2c', '#3a392f', 0, 0.88], glove2: ['#23406e', '#565040', 0, 0.8], sleeve: ['#1d2a4d', '#6b6248', 0, 0.95, 0, 0, 0.5],
  wood: ['#5a3a4a', '#6b4c2e', 0, 0.7], hot: ['#ff7a30', '#ff6a20', 0, 1, 1, 1], cloth2: ['#3a2f52', '#4f5238', 0, 0.9], foe: ['@panel', '@panel', 0.3, 0.6], foe2: ['@dark', '@dark', 0.4, 0.55], foeglow: ['@glow', '@glow', 0, 1, 1, 1], wire: ['#0e1220', '#1c1b18', 0.3, 0.6], coat: ['#24365e', '#62645f', 0.3, 0.55, 0, 0, 1], foe3: ['#6a1c3c', '#7a2226', 0.3, 0.58], pale: ['#b9a0b4', '#8f8779', 0.5, 0.45],
  lit: ['$', '$', 0, 0.5, 1, 0.8], sage: ['#3a1c4c', '#5d6250', 0.05, 0.64], moss: ['#1d4a34', '#4e5537', 0.05, 0.64], slate: ['#2a3350', '#43474a', 0.55, 0.4], ice: ['#1d3b52', '#59676c', 0.35, 0.46], plum: ['#33265a', '#5b5367', 0.3, 0.5], ochre: ['#4f4320', '#86713f', 0.3, 0.5], shell: ['#a83a4a', '#8c2f22', 0, 0.55], /* $: the weapon's own colour */
};
const LIT_OF = { arm_iterator: '#1ae4ff', arm_divider: '#ffb020', arm_tangent: '#ff5ad8', arm_factorial: '#7efe5b', arm_limit: '#dfe8ff', arm_sine: '#7fe9ff', arm_chain: '#b98cff', arm_disc: '#ffd37a' };
let _warLook = null;
const warLook = () => _warLook || (_warLook = Object.values(WAR_LOOK).map(q => { const h = MAP.field ? q[1] : q[0]; return { own: h === '$', c: new THREE.Color(h[0] === '@' ? FOE[h.slice(1)] : h === '$' ? '#ffffff' : h), glow: (MAP.field ? q[5] : q[4]) || 0, paint: q[6] || 0, pack: Math.round(q[2] * 10) + clamp(q[3], 0.02, 0.98) }; }));
/** One part of a machine or a weapon from assets/machines.js in the hard-light material's format. A half is mirrored to a whole, and what is not even (the same name with _odd) joins it. far: the light make. */
function warGeo(id, part, far) {
  const key = 'war:' + id + ':' + part + (far ? ':far' : ''); if (_forged[key]) return _forged[key]; const K = window.WARKIT && window.WARKIT[id], S = K ? K[far ? 'far' : 'mesh'] : {}, L = warLook(), own = new THREE.Color(LIT_OF[id] || '#19e3ff'); let n = 0, t = 0, v = 0, e = 0;
  const D = [S[part], S[part + '_odd']].filter(Boolean).map(r => { const q = { p: new Int16Array(b64(r.p).buffer), n: new Int8Array(b64(r.n).buffer), o: b64(r.o), s: b64(r.s), i: new Uint16Array(b64(r.i).buffer), k: r.k, h: r.h ? 2 : 1 }; n += q.o.length * q.h; t += q.i.length * q.h; return q; }); if (!n) return forge('war:none', k => k.box(0.01, 0.01, 0.01, 0, 0, 0, '#000000', { edge: 0 }));
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), aG = new Float32Array(n * 4), aE = new Float32Array(n * 3), idx = new (n > 65535 ? Uint32Array : Uint16Array)(t);
  for (const q of D) for (let h = 0; h < q.h; h++) {
    const f = h ? -1 : 1, a = v; for (let j = 0; j < q.i.length; j += 3) { idx[e++] = a + q.i[j]; idx[e++] = a + q.i[j + (h ? 2 : 1)]; idx[e++] = a + q.i[j + (h ? 1 : 2)]; }
    for (let j = 0; j < q.o.length; j++, v++) { const m = L[q.s[j] & 127], c = m.own ? own : m.c, i = v * 3; pos[i] = q.p[j * 3] * q.k * f; pos[i + 1] = q.p[j * 3 + 1] * q.k; pos[i + 2] = q.p[j * 3 + 2] * q.k; nor[i] = q.n[j * 3] / 127 * f; nor[i + 1] = q.n[j * 3 + 1] / 127; nor[i + 2] = q.n[j * 3 + 2] / 127; col[i] = c.r; col[i + 1] = c.g; col[i + 2] = c.b; aG[v * 4] = m.glow; aG[v * 4 + 1] = m.paint; aG[v * 4 + 2] = -1; aE[i] = q.o[j] / 255; aE[i + 1] = q.s[j] >> 7; aE[i + 2] = m.pack; }
  }
  const g = new THREE.BufferGeometry(), A = (nm, a, k) => g.setAttribute(nm, new THREE.BufferAttribute(a, k)); A('position', pos, 3); A('normal', nor, 3); A('color', col, 3); A('aG', aG, 4); A('aEdge', aE, 3); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); g.userData.shared = true;
  const size = clamp(g.boundingSphere.radius * 2 / 40, 0.004, 1); for (let i = 3; i < aG.length; i += 4) aG[i] = size; return (_forged[key] = g);
}

// The cars. Each point carries the number of its material; one shader looks up colour, metal, roughness and shine.
const KIT_SLOTS = ['carbon', 'dark', 'chrome', 'alloy', 'gold', 'rubber', 'glow', 'tail', 'head', 'seat', 'heat', 'trim', 'steel', 'white', 'amber', 'screen', 'helmet', 'visor', 'suit', 'strap', 'glove', 'grip', 'stripe', 'disc', 'glass', 'void', 'hazard', 'copper'];
const SLOT_LOOK = { // colour, metalness, roughness, shine (1 and up: a light)
  carbon: ['#14171f', 0.2, 0.42, 0], dark: ['#0b0d14', 0.3, 0.6, 0], chrome: ['#cfd8ea', 1, 0.12, 0], alloy: ['#9aa6bd', 0.95, 0.28, 0], gold: ['#e0a83a', 1, 0.25, 0], rubber: ['#0c0d11', 0, 0.92, 0], glow: ['#19e3ff', 0, 1, 2.2], tail: ['#ff1f3d', 0, 1, 2.4], head: ['#dff3ff', 0, 1, 2.6], seat: ['#1b1d29', 0, 0.8, 0], heat: ['#ff7a30', 0.6, 0.5, 0.7], trim: ['#2a3146', 0.6, 0.4, 0], steel: ['#77839b', 0.9, 0.35, 0], white: ['#dfe6f5', 0.1, 0.5, 0], amber: ['#ffb020', 0, 1, 1.6], screen: ['#19e3ff', 0, 1, 1.2], helmet: ['#dfe6f5', 0.2, 0.25, 0], visor: ['#19e3ff', 0.4, 0.15, 0.8], suit: ['#1c2540', 0, 0.8, 0], strap: ['#ffb020', 0, 0.8, 0.1], glove: ['#11131b', 0, 0.8, 0], grip: ['#11131b', 0, 0.9, 0], stripe: ['#19e3ff', 0.2, 0.4, 0.6], disc: ['#9aa6bd', 1, 0.3, 0], glass: ['#0c1a2c', 0.4, 0.06, 0], void: ['#020308', 0, 1, 0], hazard: ['#ffb020', 0, 0.7, 0.2], copper: ['#d07a48', 1, 0.3, 0],
};
function carGeo(rec, key, flip) { // one stored part as geometry; a half is mirrored to a whole. flip: the whole part mirrored, for the left-hand wheels
  key = 'car:' + key + (flip ? ':m' : ''); if (_forged[key]) return _forged[key];
  const q = new Int16Array(b64(rec.p).buffer), nn = new Int8Array(b64(rec.n).buffer), oc = b64(rec.o), sl = b64(rec.s), ix = new Uint16Array(b64(rec.i).buffer), n0 = oc.length, n = n0 * (rec.h ? 2 : 1);
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), slot = new Float32Array(n), occ = new Float32Array(n), idx = [], groups = [];
  for (let i = 0; i < n; i++) { const j = i % n0, sg = (i >= n0) !== !!flip ? -1 : 1; pos[i * 3] = q[j * 3] * rec.k * sg; pos[i * 3 + 1] = q[j * 3 + 1] * rec.k; pos[i * 3 + 2] = q[j * 3 + 2] * rec.k; nor[i * 3] = nn[j * 3] / 127 * sg; nor[i * 3 + 1] = nn[j * 3 + 1] / 127; nor[i * 3 + 2] = nn[j * 3 + 2] / 127; slot[i] = sl[j] & 31; occ[i] = oc[j] / 255; }
  for (const [name, a, c] of rec.g) {
    const start = idx.length;
    for (let h = 0; h < (rec.h ? 2 : 1); h++) for (let t = a; t < a + c; t += 3) { const o = h * n0; if ((h > 0) !== !!flip) idx.push(ix[t] + o, ix[t + 2] + o, ix[t + 1] + o); else idx.push(ix[t] + o, ix[t + 1] + o, ix[t + 2] + o); }
    groups.push([name, start, idx.length - start]);
  }
  const g = new THREE.BufferGeometry(), A = (nm, a, k) => g.setAttribute(nm, new THREE.BufferAttribute(a, k)); A('position', pos, 3); A('normal', nor, 3); A('aSlot', slot, 1); A('aOcc', occ, 1); g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), 1));
  groups.forEach((e, i) => g.addGroup(e[1], e[2], i)); g.computeBoundingSphere(); g.userData = { shared: true, mats: groups.map(e => e[0]) }; return (_forged[key] = g);
}
const CAR_V = 'attribute float aSlot;\nattribute float aOcc;\nvarying float vOcc;\nvarying float vSlot;\nvarying vec3 vObj;\nvarying vec3 vObjN;\n';
const CAR_F = 'uniform sampler2D uGrain; uniform vec3 uDustC, uSunC; uniform float uDustK, uLamps, uShine, uBrake, uTime, uInside;\nvarying float vOcc;\nvarying float vSlot;\nvarying vec3 vObj;\nvarying vec3 vObjN;\n';
/** Hollows between the panels stay dark, in plain light and in what is mirrored. */
const CAR_AO = `#include <aomap_fragment>
  { float ao = 1.0 - 0.82 * vOcc; reflectedLight.indirectDiffuse *= ao; reflectedLight.indirectSpecular *= ao; reflectedLight.directDiffuse *= 1.0 - 0.3 * vOcc;
  #ifdef USE_CLEARCOAT
    clearcoatSpecularIndirect *= ao * ao;
  #endif
  }`;
// Mirrors: a little brighter than life, and rows of street lamps that slide over the bodywork as the car moves. At night the neon glow
// along the horizon draws a soft line over every curve: cyan on the academy's side, magenta on the city's.
const CAR_MIRROR = k => `#include <lights_fragment_maps>
  radiance *= uShine * 1.15;
  #ifdef USE_CLEARCOAT
  { clearcoatRadiance *= uShine * ${k}; vec3 wn = inverseTransformDirection(geometryClearcoatNormal, viewMatrix), wr = reflect(normalize(vWp - cameraPosition), wn);
    ${MAP.field ? '' : 'clearcoatRadiance += mix(vec3(0.08, 0.62, 1.0), vec3(1.0, 0.2, 0.72), smoothstep(-0.75, 0.75, wr.x)) * smoothstep(-0.04, 0.03, wr.y) * smoothstep(0.62, 0.04, wr.y) * (1.0 - uInside) * 1.5;'}
    if (uLamps > 0.0 && wr.y > 0.12) { vec2 q = (vWp.xz + wr.xz / wr.y * 9.0) / vec2(30.0, 24.0), f = abs(fract(q) - 0.5); float g = smoothstep(0.17, 0.02, f.x) * smoothstep(0.06, 0.01, f.y) * smoothstep(0.12, 0.3, wr.y); vec2 id = floor(q); clearcoatRadiance += mix(vec3(0.75, 0.9, 1.0), vec3(1.0, 0.72, 0.42), step(0.5, fract(id.x * 0.37 + id.y * 0.61))) * g * uLamps * 2.2; } }
  #endif`;
/** The three materials of a car: paint, canopy, and one for everything else. */
function carMats(paint, glow) {
  const cols = KIT_SLOTS.map(n => new THREE.Color(n === 'glow' || n === 'screen' || n === 'visor' || n === 'stripe' ? glow : SLOT_LOOK[n][0])), pr = KIT_SLOTS.map(n => new THREE.Vector4(SLOT_LOOK[n][1], SLOT_LOOK[n][2], SLOT_LOOK[n][3], 0));
  const u = { uKitC: { value: cols }, uKitP: { value: pr }, uHit: { value: 0 }, uGone: { value: 0 }, uBrake: { value: 0 }, uGrain: U.uGrain, uDustC: U.uDustC, uDustK: U.uDustK, uSunC: U.uSunC, uLamps: U.uLamps, uShine: U.uShine, uTime: U.uTime, uInside: U.uInside }, kit = new THREE.MeshStandardMaterial({ color: 0xffffff }); kit.userData.u = u;
  const vert = (sh, more) => { Object.assign(sh.uniforms, u); sunlit(sh); sh.vertexShader = CAR_V + (more || '') + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vOcc = aOcc; vSlot = aSlot; vObj = position; vObjN = normal;' + (more ? ' { int k = int(aSlot + 0.5); vKitC = uKitC[k]; vKitP = vec4(uKitP[k].xyz, aOcc); }' : '')); sh.fragmentShader = CAR_F + sh.fragmentShader.replace('#include <aomap_fragment>', CAR_AO); };
  kit.onBeforeCompile = sh => {
    vert(sh, 'uniform vec3 uKitC[28];\nuniform vec4 uKitP[28];\nvarying vec3 vKitC;\nvarying vec4 vKitP;\n');
    sh.fragmentShader = 'uniform float uHit;\nvarying vec3 vKitC;\nvarying vec4 vKitP;\nfloat kR, kM, kE;\n' + sh.fragmentShader.replace('#include <color_fragment>', `
  { int sl = int(vSlot + 0.5); vec3 c = vKitC, an = abs(vObjN); vec2 sp = an.y > max(an.x, an.z) ? vObj.xz : (an.x > an.z ? vObj.zy : vObj.xy); float fw = max(fwidth(sp.x), fwidth(sp.y)), gr = texture2D(uGrain, sp * 1.7).r, gb = texture2D(uGrain, sp * 0.33 + 0.2).r; kM = vKitP.x; kR = vKitP.y; kE = vKitP.z;
    if (sl < 2) { vec2 w = sp / 0.03, q = floor(w), f = fract(w); float tw = step(2.0, mod(q.x + q.y, 4.0)), sh2 = tw > 0.5 ? 1.0 - abs(f.x - 0.5) * 1.4 : 1.0 - abs(f.y - 0.5) * 1.4, near = clamp(1.5 - fw * 60.0, 0.0, 1.0); c *= mix(1.0, (0.55 + 0.9 * tw) * sh2, near * 0.85); kR = mix(kR, 0.3 + 0.18 * tw, near); } /* carbon: a twill weave */
    else if (sl == 5) { float r = length(vObj.yz), side = smoothstep(0.75, 0.95, an.x); c = mix(vec3(0.012), vec3(0.03, 0.031, 0.034), gr * 0.7 + 0.2) * (1.0 + side * 0.35 * step(0.5, fract(r * 9.0))); c = mix(c, uDustC * 0.55, uDustK * (1.0 - side * 0.5) * smoothstep(0.35, 0.8, gb)); kR = 0.88 - 0.12 * gr; } /* rubber */
    else if (sl == 2 || sl == 3 || sl == 12 || sl == 23) { float r = length(vObj.yz), br = texture2D(uGrain, vec2(r * 7.0, 0.31)).r; kR = clamp(kR + (br - 0.5) * 0.3 + (gb - 0.5) * 0.12, 0.06, 0.9); c *= 0.86 + 0.28 * br; } /* turned metal */
    else if (sl == 7) { vec2 q = fract(sp * 26.0) - 0.5; kE *= (0.55 + uBrake * 2.6) * mix(1.0, 0.5 + 1.1 * smoothstep(0.5, 0.15, length(q)), clamp(1.4 - fw * 40.0, 0.0, 1.0)); } /* tail lamps: rows of small lights */
    else if (sl == 8) { vec2 q = fract(sp * 11.0) - 0.5; kE *= mix(1.0, 0.45 + 1.5 * smoothstep(0.42, 0.1, length(q)), clamp(1.4 - fw * 18.0, 0.0, 1.0)); }
    c *= 1.0 + (gb - 0.5) * 0.25; if (kE < 1.0 && sl != 5) c = mix(c, uDustC, uDustK * 0.5 * smoothstep(0.7, 0.1, abs(vObj.y)) * smoothstep(0.4, 0.8, gb));
    diffuseColor.rgb = kE >= 1.0 || vKitP.z >= 1.0 ? vec3(0.0) : c * (1.0 - 0.75 * vKitP.w); }`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = kR;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = kM;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = vKitC * kE + vec3(1.0, 0.85, 0.8) * uHit;').replace('#include <lights_fragment_maps>', CAR_MIRROR('1.0'));
  };
  kit.customProgramCacheKey = () => 'carkit2';
  const body = new THREE.MeshPhysicalMaterial({ color: paint, metalness: 0.32, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.035 }), canopy = new THREE.MeshPhysicalMaterial({ color: 0x050a12, metalness: 0, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02, specularIntensity: 1, ior: 1.7 });
  // Paint: a deep colour coat that darkens as it turns away, metal flakes that catch the light up close, dust along the sills, and clear lacquer over the top.
  body.onBeforeCompile = sh => {
    vert(sh); sh.fragmentShader = 'float gDust = 0.0;\n' + sh.fragmentShader.replace('#include <color_fragment>', `
  { float nv = abs(dot(normalize(vNormal), normalize(vViewPosition))), gb = texture2D(uGrain, vObj.xz * 0.6 + vObj.y).r; vec3 c = diffuseColor.rgb; float l = dot(c, vec3(0.3, 0.59, 0.11)); c = mix(c, c * c / max(max(c.r, c.g), c.b), 0.35); diffuseColor.rgb = c * mix(${MAP.field ? '0.16, 0.5' : '0.4, 1.0'}, smoothstep(0.05, 0.95, nv)) * mix(1.0, 0.8, smoothstep(0.5, 1.0, l)); gDust = uDustK * smoothstep(0.62, 0.16, vObj.y) * smoothstep(0.3, 0.75, gb); diffuseColor.rgb = mix(diffuseColor.rgb, uDustC, gDust * 0.8); diffuseColor.rgb *= 1.0 - 0.6 * vOcc; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = min(1.0, roughness + gDust * 0.5);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metalness * (1.0 - gDust);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  { float px = max(max(fwidth(vObj.x), fwidth(vObj.y)), max(fwidth(vObj.z), 1e-5)), near = clamp(1.6 - px * 110.0, 0.0, 1.0); if (near > 0.0) { vec3 q = floor(vObj * clamp(exp2(floor(log2(0.55 / px))), 32.0, 1024.0)); vec3 r = fract(sin(vec3(dot(q, vec3(12.99, 78.23, 37.72)), dot(q, vec3(39.35, 11.14, 83.16)), dot(q, vec3(73.16, 52.24, 9.15)))) * 43758.5453) - 0.5; normal = normalize(normal + r * 0.09 * near); } }`)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n  material.clearcoat *= 1.0 - gDust * 0.85;')
      .replace('#include <lights_fragment_maps>', CAR_MIRROR('2.1'));
  };
  body.customProgramCacheKey = () => 'carpaint2';
  canopy.onBeforeCompile = sh => { vert(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_maps>', CAR_MIRROR('2.2')); }; canopy.customProgramCacheKey = () => 'carglass2';
  return { paint: body, canopy, kit, u, glow: cols[KIT_SLOTS.indexOf('glow')] };
}

/** Frees what a group holds, except shapes kept by the forge. */
function dropGroup(g) { if (g.parent) g.parent.remove(g); g.traverse(o => { if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose(); if (o.material) for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (!m.userData.shared) m.dispose(); }); }
