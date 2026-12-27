// PROTOTYPE - NOT FOR PRODUCTION
// Question: Is learning five very different vehicles through graded exams in one big neon world, then fighting on foot, fun for a whole rank?
// Date: 2026-12-24
// What hangs in the air over THE PROVING GROUND: snow, rain, driven sand and lightning; smoke that is lit by the sun,
// fires, dust in the colour of the ground, explosions of fire, smoke and earth, marks left by them, and the sound of
// each kind of country. Nothing here changes the game: everything is only seen or heard.
'use strict';

/** The colour of what a wheel or a shell throws up, by the kind of ground (REG.kind). */
const EARTH = { snow: [0.78, 0.82, 0.9], sand: [0.47, 0.35, 0.22], grass: [0.27, 0.225, 0.15], pine: [0.19, 0.15, 0.105], rain: [0.16, 0.115, 0.075], road: [0.27, 0.26, 0.245] };
/** Kinds of puff: colour (null: the ground's), cover, growth in metres a second for each metre of size, drag, lift (metres a second a second). */
const PUFFS = {
  dust: { c: null, a: 0.42, grow: 0.9, drag: 1.7, lift: 0.5 }, wash: { c: null, a: 1.5, grow: 0.8, drag: 1.5, lift: 0.35 }, mist: { c: [0.86, 0.9, 0.94], a: 1.2, grow: 0.9, drag: 1.4, lift: -0.8 }, spray: { c: [0.86, 0.9, 0.94], a: 0.5, grow: 1.1, drag: 1.3, lift: -6 }, vapour: { c: [0.9, 0.92, 0.95], a: 0.34, grow: 0.7, drag: 0, lift: 0 }, trail: { c: [0.72, 0.72, 0.73], a: 0.5, grow: 1.3, drag: 2.5, lift: 0.5 },
  smoke: { c: [0.2, 0.195, 0.19], a: 0.6, grow: 0.8, drag: 1.6, lift: 1.4 }, gun: { c: [0.62, 0.61, 0.59], a: 0.55, grow: 1.4, drag: 3.2, lift: 0.7 }, leaf: { c: [0.1, 0.12, 0.05], a: 0.45, grow: 0.8, drag: 2.4, lift: -1 },
};

const GLSL_PUFF_F = `
uniform sampler2D uPuff; uniform vec3 uSunV, uUpV, uSunL, uAmb, uAmbD, uSkyL; varying vec2 vUv, vRot; varying vec4 vC; varying vec3 vK;
void main() { // a lump of smoke lit from the sun's side; where it is hot it shines by itself
  vec4 t = texture2D(uPuff, vUv); float a = min(1.0, t.r * vC.a * smoothstep(-0.05, 0.55, vK.y)); if (a < 0.004) discard;
  vec2 m = t.gb * 2.0 - 1.0; vec3 n = normalize(vec3(m.x * vRot.x - m.y * vRot.y, m.x * vRot.y + m.y * vRot.x, 0.7)); float l = clamp(dot(n, uSunV) * 0.62 + 0.38, 0.0, 1.0), h = clamp(vK.x * (0.4 + 0.85 * t.a), 0.0, 1.3);
  vec3 c = vC.rgb * (mix(uAmbD, uAmb, 0.5 + 0.5 * dot(n, uUpV)) * (0.75 + 0.35 * t.a) + uSunL * l * l * (0.5 + 0.6 * t.a)); c = mix(c, uSkyL, vK.z);
  float g = smoothstep(0.22, 0.75, h); vec3 e = (vec3(1.0, 0.27, 0.045) * g * 3.2 + vec3(1.0, 0.7, 0.32) * pow(max(h - 0.55, 0.0), 2.0) * 26.0) * (1.0 - 0.8 * vK.z); gl_FragColor = vec4((c + e) * a, a * (1.0 - 0.5 * g));
}`;
const GLSL_PUFF_V = `
void face(vec3 at, float size, float turn, float cell, float ground) { // a square turned to the eye
  vec2 r = vec2(cos(turn), sin(turn)), q = vec2(position.x * r.x - position.y * r.y, position.x * r.y + position.y * r.x) * size; vec4 p = viewMatrix * vec4(at, 1.0); p.xy += q; vRot = r; vUv = (position.xy * 0.485 + 0.5 + vec2(mod(cell, 2.0), floor(cell * 0.5))) * 0.5;
  vK.y = (at.y + q.x * viewMatrix[1][0] + q.y * viewMatrix[1][1] - ground) / max(0.4, size * 0.7); vK.z = 1.0 - exp(-uFogD * length(p.xyz)); vC.a *= smoothstep(0.25, 1.0, -p.z / max(1.2, size * 0.8)) * mix(0.07, 1.0, smoothstep(8.0, 30.0, -p.z)); /* thin close to the eye, so that a hit never hides the fight */ gl_Position = projectionMatrix * p;
}`;

/** The smoke behind a missile: one ribbon for each, turned to the eye. It is laid down as the missile flies, then widens, drifts and thins out. */
const TRAILS = {
  N: 22, S: 64, L: [], now: 0, o: null, live: 0,
  init(G, u) {
    const N = this.N, S = this.S, n = N * S * 2, g = this.g = new THREE.BufferGeometry(), A = (k, name) => { const a = new THREE.BufferAttribute(new Float32Array(n * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a; }, I = new Uint16Array(N * (S - 1) * 6); this.aP = A(3, 'position'); this.aD = A(3, 'aDir'); this.aI = A(4, 'aInf'); let q = 0;
    for (let r = 0; r < N; r++) { for (let i = 0; i < S - 1; i++) { const v = (r * S + i) * 2; I.set([v, v + 1, v + 2, v + 2, v + 1, v + 3], q); q += 6; } this.L.push({ s: null, key: null, end: -99, n: 0, d: 0, seed: r * 1.7 }); } g.setIndex(new THREE.BufferAttribute(I, 1)); this.aI.array.fill(-999);
    this.u = { uNow: { value: 0 }, uLife: { value: 3 }, uGrain: U.uGrain, uSunL: u.uSunL, uAmb: u.uAmb, uAmbD: u.uAmbD, uSkyL: u.uSkyL, uFogD: u.uFogD, uBlow: u.uBlow };
    const m = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: `attribute vec3 aDir; attribute vec4 aInf; uniform float uNow, uLife, uFogD; uniform vec2 uBlow; varying vec4 vT; varying vec2 vF;
void main() { // aInf: when it was laid down, which side, metres along the trail, seed
  float age = uNow - aInf.x, t = clamp(age / max(uLife, 0.01), 0.0, 1.0), e = 1.0 - exp(-age * 0.9), a = aInf.z; vec3 p = position + vec3(uBlow.x, 0.16, uBlow.y) * age * 0.8 + e * 0.55 * vec3(sin(a * 0.11 + aInf.w), sin(a * 0.083 + aInf.w * 2.0 + 1.7), cos(a * 0.097 + aInf.w));
  vec4 v = modelViewMatrix * vec4(p, 1.0); vec3 d = mat3(modelViewMatrix) * aDir, s = cross(d, normalize(v.xyz)); float l = length(s); s = l > 1e-4 ? s / l : vec3(1.0, 0.0, 0.0); float w0 = 0.13 + 1.05 * e, w = max(w0, -v.z * 0.0012);
  vT = vec4(aInf.y, a, smoothstep(0.0, 0.05, age) * pow(1.0 - t, 1.5) * step(age, uLife) * mix(0.8, 0.5, e) * (w0 / w) * smoothstep(0.02, 0.16, l) * smoothstep(1.5, 7.0, -v.z), aInf.w); vF = vec2(1.0 - exp(-uFogD * length(v.xyz)), e); v.xyz += s * aInf.y * w; gl_Position = projectionMatrix * v;
}`, fragmentShader: `uniform sampler2D uGrain; uniform vec3 uSunL, uAmb, uAmbD, uSkyL; varying vec4 vT; varying vec2 vF;
void main() { // thick in the middle, ragged at the sides
  float n = texture2D(uGrain, vec2(vT.y * 0.021, vT.x * 0.09 + vT.w)).r * 0.65 + texture2D(uGrain, vec2(vT.y * 0.083, vT.x * 0.21 + vT.w * 3.0)).r * 0.35, x = abs(vT.x), a = vT.z * smoothstep(1.0, 0.25 + 0.2 * n, x + (n - 0.45) * (0.5 + 0.7 * vF.y)); if (a < 0.004) discard;
  vec3 c = vec3(0.76) * (mix(uAmbD, uAmb, 0.62 + 0.2 * n) + uSunL * (0.24 + 0.3 * n) * (1.0 - 0.45 * x)); c = mix(c, uSkyL, vF.x); gl_FragColor = vec4(c * a, a);
}` }); this.o = new THREE.Mesh(g, m); this.o.frustumCulled = false; this.o.renderOrder = 4; this.o.visible = false; G.add(this.o);
  },
  /** Puts down one more point behind the missile s. */
  add(s) {
    if (!this.o || !(tune.trail_time > 0)) return; let r = s.rib; if (!r || r.key !== s.c0) { r = this.L[0]; for (const q of this.L) if (q.end < r.end) r = q; r.s = s; r.key = s.c0; r.n = 0; r.d = 0; s.rib = r; const i0 = this.L.indexOf(r) * this.S * 2; for (let i = 0; i < this.S * 2; i++) this.aI.array[(i0 + i) * 4] = -999; }
    const i0 = this.L.indexOf(r) * this.S * 2, S = this.S; if (r.n >= S) { for (const a of [this.aP, this.aD, this.aI]) { const k = a.itemSize, b = i0 * k; a.array.copyWithin(b, b + 2 * k, b + S * 2 * k); } r.n = S - 1; } r.n++; r.end = this.now; this.head(r, i0, s);
  },
  /** The newest point stays at the missile's tail. */
  head(r, i0, s) {
    const l = Math.hypot(s.vx, s.vy, s.vz) || 1, dx = s.vx / l, dy = s.vy / l, dz = s.vz / l, x = s.x - dx, y = s.y - dy, z = s.z - dz, P = this.aP.array, D = this.aD.array, Q = this.aI.array, i = r.n - 1; if (i > 0) { const b = (i0 + (i - 1) * 2) * 3; r.d = Q[(i0 + (i - 1) * 2) * 4 + 2] + Math.hypot(x - P[b], y - P[b + 1], z - P[b + 2]); }
    for (let k = 0; k < 2; k++) { const v = i0 + i * 2 + k; P[v * 3] = x; P[v * 3 + 1] = y; P[v * 3 + 2] = z; D[v * 3] = dx; D[v * 3 + 1] = dy; D[v * 3 + 2] = dz; Q[v * 4] = this.now; Q[v * 4 + 1] = k * 2 - 1; Q[v * 4 + 2] = r.d; Q[v * 4 + 3] = r.seed; }
    for (let q = i + 1; q < this.S; q++) for (let k = 0; k < 2; k++) { const v = i0 + q * 2 + k; P[v * 3] = x; P[v * 3 + 1] = y; P[v * 3 + 2] = z; Q[v * 4] = -999; } // what is not used yet lies folded up at the end
  },
  step(dt) {
    if (!this.o) return; this.now += dt; let any = false; for (let j = 0; j < this.N; j++) { const r = this.L[j]; if (!r.key || this.now - r.end > tune.trail_time) { r.key = null; continue; } any = true; if (r.s.on && r.s.c0 === r.key) { r.end = this.now; this.head(r, j * this.S * 2, r.s); } }
    this.o.visible = any; if (any) { this.u.uNow.value = this.now; this.u.uLife.value = tune.trail_time; this.aP.needsUpdate = this.aD.needsUpdate = this.aI.needsUpdate = true; }
  },
  clear() { for (const r of this.L) { r.key = null; r.end = -99; } if (this.o) { this.aI.array.fill(-999); this.o.visible = false; } },
};

const AIR = {
  N: 460, NC: 30, SM: 20, FL: 6, ready: false, P: [], h: 0, list: [], cols: [], war: [], warT: 5, k: { snow: 0, rain: 0, blow: 0 }, now: { snow: 0, rain: 0, blow: 0 }, boltT: 9, bits: [], burning: [], amb: null, chirpT: 3, vx: 0, vy: 0, vz: 0,

  // ---- Building it ----
  /** Four lumps of cloud on one sheet: r how thick, g and b which way the surface leans, a how deep in the lump. */
  sheet() {
    const n = CHEAP ? 64 : 192, D = new Uint8Array(n * n * 16), R = mulberry(5150), H = new Float32Array(n * n);
    for (let c = 0; c < 4; c++) {
      const B = Array.from({ length: 30 }, (_, i) => { const a = R() * TAU, q = 0.6 * Math.sqrt(R()), r = 0.13 + 0.24 * R() * (1.15 - q); return [Math.cos(a) * q, Math.sin(a) * q, r, 0.2 * R()]; }); B.push([0, 0, 0.5, 0]);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = (x + 0.5) / n * 2 - 1, v = (y + 0.5) / n * 2 - 1, w = 0.07 * n2(u * 5 + c * 9, v * 5), wu = u + w, wv = v + 0.07 * n2(u * 5, v * 5 + c * 7 + 40); let h = 0, s = 0; for (const b of B) { const d = b[2] * b[2] - (wu - b[0]) * (wu - b[0]) - (wv - b[1]) * (wv - b[1]); if (d <= 0) continue; const e = Math.sqrt(d) + b[3]; s += e * 0.16; if (e > h) h = e; } H[y * n + x] = (h + s * 0.35) * (1 + 0.24 * n2(u * 13 + c * 3, v * 13)); }
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const o = ((y + (c >> 1) * n) * n * 2 + x + (c & 1) * n) * 4, h = H[y * n + x], at = (i, j) => H[clamp(y + j, 0, n - 1) * n + clamp(x + i, 0, n - 1)], u = (x + 0.5) / n * 2 - 1, v = (y + 0.5) / n * 2 - 1, k = n / 192; D[o] = 255 * smooth(0.02, 0.42, h) * smooth(1, 0.72, Math.hypot(u, v)); D[o + 1] = 127.5 + 127 * clamp((at(-2, 0) - at(2, 0)) * 3.6 * k + u * 0.35, -1, 1); D[o + 2] = 127.5 + 127 * clamp((at(0, -2) - at(0, 2)) * 3.6 * k + v * 0.35, -1, 1); D[o + 3] = 255 * clamp(h * 1.5, 0, 1); }
    }
    const t = new THREE.DataTexture(D, n * 2, n * 2); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  },
  init(G) {
    this.G = G; const quad = () => { const g = new THREE.InstancedBufferGeometry(); g.setIndex([0, 1, 2, 2, 1, 3]); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]), 3)); return g; }, I = (n, k) => new THREE.InstancedBufferAttribute(new Float32Array(n * k), k);
    const u = this.u = { uPuff: { value: this.sheet() }, uSunV: { value: new THREE.Vector3() }, uUpV: { value: new THREE.Vector3() }, uSunL: U.uSunL, uAmb: U.uAmb, uAmbD: U.uAmbD, uSkyL: U.uSkyL, uFogD: U.uFogD, uTime: U.uTime, uBlow: { value: new THREE.Vector2(1, 0.3) } };
    const mat = v => new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: 'uniform float uFogD, uTime; uniform vec2 uBlow; varying vec2 vUv, vRot; varying vec4 vC; varying vec3 vK;\n' + v, fragmentShader: GLSL_PUFF_F });
    // Loose puffs: moved here, sorted far to near, drawn in one go.
    { const g = quad(), n = this.N; this.iA = I(n, 4); this.iB = I(n, 4); this.iC = I(n, 4); g.setAttribute('iA', this.iA); g.setAttribute('iB', this.iB); g.setAttribute('iC', this.iC); g.instanceCount = 0; for (let i = 0; i < n; i++) this.P.push({ on: false }); this.o = new THREE.Mesh(g, mat('attribute vec4 iA, iB, iC;' + GLSL_PUFF_V + 'void main() { vC = iB; vK.x = iC.z; face(iA.xyz, iA.w, iC.x, iC.y, iC.w); }')); this.o.frustumCulled = false; this.o.renderOrder = 4; G.add(this.o); }
    TRAILS.init(G, u);
    // Standing columns of smoke with fire at the foot: the graphics card moves them by the clock alone.
    { const g = quad(), n = this.NC * (this.SM + this.FL); this.cA = I(n, 4); this.cB = I(n, 4); this.cC = I(n, 4); g.setAttribute('iA', this.cA); g.setAttribute('iB', this.cB); g.setAttribute('iC', this.cC); g.instanceCount = 0;
      this.co = new THREE.Mesh(g, mat('attribute vec4 iA, iB, iC;' + GLSL_PUFF_V + `
void main() { // iA: foot, width; iB: height, phase, seed, how dark; iC: from, until, fire, flame or smoke
  float live = smoothstep(iC.x, iC.x + 4.0, uTime) * (1.0 - smoothstep(iC.y - 9.0, iC.y, uTime)), t, size; vec3 at = iA.xyz; vC = vec4(0.0); vK.x = 0.0; if (live <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vUv = vRot = vec2(0.0); return; }
  if (iC.w > 0.5) { t = fract(uTime * (0.95 + 0.3 * iB.z) + iB.y); float w = iA.w * 0.62; at += vec3(sin(iB.z * 40.0 + floor(uTime + iB.y) * 2.1) * w * 0.5, w * (0.1 + 2.1 * t), cos(iB.z * 57.0) * w * 0.5); size = w * (0.75 - 0.4 * t) * (0.6 + 0.4 * live); vK.x = iC.z * (1.15 - 0.75 * t); vC = vec4(vec3(0.03), 0.85 * smoothstep(0.0, 0.12, t) * smoothstep(1.0, 0.55, t) * live * iC.z); }
  else { t = fract(uTime * 9.0 / (iB.x + 60.0) + iB.y); float e = 1.0 - pow(1.0 - t, 1.5); at += vec3(uBlow.x, 0.0, uBlow.y) * iB.x * 0.55 * pow(t, 1.35) + vec3(sin(uTime * 0.21 + iB.z * 31.0 + t * 7.0), 0.0, cos(uTime * 0.17 + iB.z * 23.0 + t * 6.0)) * iA.w * (0.25 + 1.3 * t); at.y += iB.x * e + iA.w * 0.4; size = max(iA.w * (0.85 + 3.0 * pow(t, 0.8)), iB.x * (0.022 + 0.13 * t)) * (0.8 + 0.4 * iB.z); vK.x = iC.z * 0.7 * smoothstep(0.09, 0.0, t);
    vC = vec4(mix(vec3(0.3, 0.29, 0.28), vec3(0.028, 0.026, 0.025), iB.w) * (0.8 + 0.6 * t), 0.94 * smoothstep(0.0, 0.03, t) * pow(1.0 - t, 1.3) * live); }
  face(at, size, iB.z * 6.28 + (iB.z - 0.5) * uTime * 0.24, floor(iB.z * 3.99), iA.y - 0.4);
}`)); this.co.frustumCulled = false; this.co.renderOrder = 3; G.add(this.co); }
    // Sheets of driven sand, blown snow or mist: a few wide soft lumps low over the ground, going with the camera.
    { const g = quad(), n = CHEAP ? 8 : 26, r = I(n, 4), R = mulberry(77); for (let i = 0; i < n; i++) r.setXYZW(i, R(), R(), R(), R()); g.setAttribute('iA', r); g.instanceCount = n; const m = mat('attribute vec4 iA; uniform vec3 uCam, uHC; uniform float uHA, uHV; uniform highp sampler2D uRoad;' + GLSL_PUFF_V + `
void main() { vec2 o = iA.xy * 180.0 + normalize(uBlow) * uHV * uTime * (0.7 + 0.6 * iA.z), r = mod(o - uCam.xz, 180.0) - 90.0, p = uCam.xz + r; float gy = max(0.0, texelFetch(uRoad, ivec2(clamp((p + 4096.0) / 8.0, 0.0, 1024.0)), 0).b), s = 9.0 + 9.0 * iA.w, d = length(vec3(r.x, uCam.y - gy, r.y)); vC = vec4(uHC, uHA * smoothstep(88.0, 60.0, length(r)) * smoothstep(5.0, 22.0, d)); vK.x = 0.0; face(vec3(p.x, gy + s * (0.25 + 0.3 * iA.z), p.y), s, iA.z * 6.28 + 0.1 * sin(uTime * 0.3 + iA.w * 9.0), floor(iA.w * 3.99), gy - 0.5); }`);
      m.uniforms = Object.assign({ uCam: { value: new THREE.Vector3() }, uHC: { value: new THREE.Color() }, uHA: { value: 0 }, uHV: { value: 12 }, uRoad: { value: WORLD.tRoad } }, u); this.sheets = new THREE.Mesh(g, m); this.sheets.frustumCulled = false; this.sheets.renderOrder = 3; this.sheets.visible = false; G.add(this.sheets); }
    this.drops(G); this.stones(G); this.marks(G); this.ready = true; if (WORLD.skyK) this.sky(WORLD.skyK);
  },
  /** Snow, rain and sand: a cloud of streaks that goes with the camera and wraps round it. */
  drops(G) {
    const mk = (n, o) => { const g = new THREE.InstancedBufferGeometry(), r = new Float32Array(n * 4), R = mulberry(n); for (let i = 0; i < r.length; i++) r[i] = R(); g.setIndex([0, 1, 2, 2, 1, 3]); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0]), 3)); g.setAttribute('aR', new THREE.InstancedBufferAttribute(r, 4)); g.instanceCount = 0;
      const u = { uCam: { value: new THREE.Vector3() }, uMove: { value: new THREE.Vector3() }, uFall: { value: new THREE.Vector3(...o.fall) }, uC: { value: new THREE.Vector4() }, uBox: { value: o.box }, uWide: { value: o.wide }, uShut: { value: o.shut }, uSway: { value: o.sway }, uT: { value: 0 }, uPix: { value: 0.0014 } };
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: `attribute vec4 aR; uniform vec3 uCam, uMove, uFall; uniform float uBox, uWide, uShut, uSway, uT, uPix; varying vec3 vQ;
void main() { float k = 0.8 + 0.4 * aR.w; vec3 o = aR.xyz * uBox + uFall * (uT * k); o.xz += sin(uT * (0.6 + aR.w) + aR.yx * 40.0) * uSway; vec3 r = mod(o - uCam, uBox) - 0.5 * uBox, s = (uFall * k - uMove) * uShut; float l = length(s); s *= max(l, uWide * 2.0) / max(l, 1e-4);
  vec3 a = mat3(viewMatrix) * r, b = mat3(viewMatrix) * (r - s), d = cross(b - a, a); float w = max(uWide, -a.z * uPix); d = d / max(length(d), 1e-5); vQ = vec3(position.xy, smoothstep(1.0, 0.6, length(r) * 2.0 / uBox) * smoothstep(0.5, 1.8, -a.z) * min(1.0, uWide / w + 0.3)); gl_Position = projectionMatrix * vec4(mix(a, b, position.y) + d * position.x * w, 1.0); }`, fragmentShader: 'uniform vec4 uC; varying vec3 vQ; void main() { float y = vQ.y * 2.0 - 1.0; gl_FragColor = vec4(uC.rgb, uC.a * vQ.z * (1.0 - vQ.x * vQ.x) * (1.0 - y * y)); }' })); m.frustumCulled = false; m.renderOrder = 7; m.visible = false; m.userData.max = n; m.userData.o = o; G.add(m); return m; };
    this.fallers = { snow: mk(4200, { fall: [1.5, -1.8, 0.7], box: 27, wide: 0.026, shut: 0.014, sway: 0.5, c: [1, 1, 1], a: 0.95 }), rain: mk(3600, { fall: [1.8, -15, 0.9], box: 23, wide: 0.0055, shut: 0.034, sway: 0, c: [0.7, 0.76, 0.82], a: 0.42 }), blow: mk(1900, { fall: [16, -0.5, 6], box: 20, wide: 0.007, shut: 0.022, sway: 0.3, c: [0.8, 0.6, 0.38], a: 0.6 }) };
  },
  /** Bits thrown out by an explosion: they fly, bounce once or twice and lie still. */
  stones(G) {
    const g = new THREE.IcosahedronGeometry(1, 0), P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setXYZ(i, P.getX(i) * (0.8 + 0.5 * Math.abs(n2(P.getX(i) * 9, P.getZ(i) * 9))), P.getY(i) * 0.62, P.getZ(i) * 0.85); g.computeVertexNormals(); const n = this.NB = CHEAP ? 40 : 150, o = this.so = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ color: 0xffffff }), n); o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); o.frustumCulled = false; o.count = 0; G.add(o); this.bh = 0; for (let i = 0; i < n; i++) this.bits.push({ on: false });
  },
  /** Burnt ground: small nets of triangles laid over the land, that only darken what is under them. */
  marks(G) {
    const n = this.NM = 44, v = 25, p = this.mp = new Float32Array(n * v * 3).fill(-9999), c = this.mc = new Float32Array(n * v), t = new Float32Array(n * v * 2), id = []; for (let i = 0; i < n; i++) { for (let j = 0; j < v; j++) { t[(i * v + j) * 2] = (j % 5) / 4; t[(i * v + j) * 2 + 1] = (j / 5 | 0) / 4; } for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const a = i * v + y * 5 + x; id.push(a, a + 5, a + 1, a + 1, a + 5, a + 6); } }
    const g = this.mg = new THREE.BufferGeometry(); g.setIndex(id); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aA', new THREE.BufferAttribute(c, 1)); g.setAttribute('uv', new THREE.BufferAttribute(t, 2)); this.mh = 0; this.ml = new Float32Array(n); this.mL = []; this.m0 = new Float32Array(n * v); /* how much each corner may darken: less where soot lies already */
    const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uGrain: U.uGrain, uFogD: U.uFogD }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, vertexShader: 'attribute float aA; uniform float uFogD; varying vec2 vU, vW; varying float vA; void main() { vU = uv * 2.0 - 1.0; vW = position.xz; vec4 p = viewMatrix * vec4(position, 1.0); vA = aA * exp(-uFogD * length(p.xyz)); gl_Position = projectionMatrix * p; }', fragmentShader: 'uniform sampler2D uGrain; varying vec2 vU, vW; varying float vA; void main() { float g = texture2D(uGrain, vW * 0.06).r, a = atan(vU.y, vU.x), r = length(vU) * (0.8 + 0.5 * texture2D(uGrain, vec2(a * 0.35, vW.x * 0.0007)).r) + (g - 0.5) * 0.35, k = smoothstep(1.0, 0.25, r) * vA; gl_FragColor = vec4(mix(vec3(1.0), vec3(0.13, 0.115, 0.1) + 0.12 * g, k), 1.0); }' })); o.frustumCulled = false; o.renderOrder = -2; G.add(o);
  },

  // ---- What the game asks for ----
  /** How much snow, rain and sand the hour brings. */
  sky(k) { this.k = { snow: k.snow || 0, rain: k.rain || 0, blow: k.blow || 0 }; this.storm = (k.rain || 0) > 0.5; this.first = true; },
  /** One puff with every number given: place, speed, size, growth, life, colour, cover, heat, drag, lift. */
  add(x, y, z, vx, vy, vz, size, grow, life, r, g, b, a, heat, drag, lift) {
    if (!this.ready) return null; const p = this.P[this.h]; this.h = (this.h + 1) % this.N; p.on = true; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.s = size; p.g = grow; p.t = 0; p.l = life; p.r = r; p.gg = g; p.b = b; p.a = a; p.e = heat || 0; p.d = drag || 0; p.f = lift || 0; p.q = vr() * TAU; p.w = (vr() - 0.5) * 1.1; p.c = vr() * 4 | 0; return p;
  },
  /** One puff by its kind (PUFFS). */
  puff(kind, x, y, z, vx, vy, vz, size, life) { const k = PUFFS[kind] || PUFFS.smoke, c = k.c || EARTH[REG.kind(x, z)], q = 0.85 + 0.3 * vr(); return this.add(x, y, z, vx, vy, vz, size, size * k.grow, life, c[0] * q, c[1] * q, c[2] * q, k.a, 0, k.drag, k.lift); },
  /** A column of smoke, with fire at its foot when fire is above 0. For `secs` seconds, or for good. */
  column(x, y, z, w, h, dark, fire, secs) {
    if (!this.ready) return -1; const T = U.uTime.value, n = this.SM + this.FL; let i = this.cols.findIndex(c => c.t1 < T); if (i < 0) { if (this.cols.length < this.NC) { i = this.cols.length; this.cols.push({}); } else { i = -1; let b = 1e9; this.cols.forEach((c, j) => { if (!c.keep && c.t1 < b) { b = c.t1; i = j; } }); if (i < 0) return -1; } }
    const c = this.cols[i]; c.keep = !secs; c.t0 = secs ? T : T - 60; c.t1 = secs ? T + secs : 1e8; c.x = x; c.y = y; c.z = z; c.w = w; for (let q = 0; q < n; q++) { const o = i * n + q, f = q >= this.SM; this.cA.setXYZW(o, x, y, z, w); this.cB.setXYZW(o, h, f ? (q - this.SM) / this.FL : q / this.SM, vr(), dark); this.cC.setXYZW(o, c.t0, c.t1, fire, f ? 1 : 0); } this.cA.needsUpdate = this.cB.needsUpdate = this.cC.needsUpdate = true; this.co.geometry.instanceCount = this.cols.length * n; return i;
  },
  /** Burnt ground of radius r. */
  scorch(x, z, r) {
    if (!this.ready || heightAt(x, z) < 0.4) return; const i = this.mh, b = i * 25, near = this.mL.filter((m, k) => m && k !== i && this.ml[k] > 0 && Math.hypot(m.x - x, m.z - z) < m.r + r); if (near.some(m => Math.hypot(m.x - x, m.z - z) < m.r * 0.25 && m.r > r * 0.8)) return; /* burnt already */ this.mh = (i + 1) % this.NM; this.ml[i] = 1; this.mL[i] = { x, z, r }; for (let j = 0; j < 25; j++) { const px = x + ((j % 5) / 2 - 1) * r, pz = z + ((j / 5 | 0) / 2 - 1) * r; let s = 0; for (const m of near) s += smooth(m.r, m.r * 0.3, Math.hypot(m.x - px, m.z - pz)); /* soot on soot is hardly blacker than soot */ this.mp[(b + j) * 3] = px; this.mp[(b + j) * 3 + 1] = heightAt(px, pz) + 0.05; this.mp[(b + j) * 3 + 2] = pz; this.m0[b + j] = clamp(1 - s, 0, 1); this.mc[b + j] = 0.92 * this.m0[b + j]; } this.mg.attributes.position.needsUpdate = this.mg.attributes.aA.needsUpdate = true;
  },
  /** One thrown bit. */
  bit(x, y, z, vx, vy, vz, s, c, life) { const b = this.bits[this.bh]; if (!b) return; this.bh = (this.bh + 1) % this.NB; Object.assign(b, { on: true, x, y, z, vx, vy, vz, s, r: c[0], g: c[1], b: c[2], t: life || 2.6, a: vr() * 6, q: vr() * 6, w: 4 + vr() * 9 }); },
  /** An explosion `size` metres across the reach of its blast. */
  blast(x, y, z, size, c, o = {}) {
    if (!this.ready) return; const land = heightAt(x, z), sea = land < 0 ? seaAt(x, z) : -99, wet = sea > land && y - sea < size * 0.5, lv = Math.max(land, sea, y > land + 1.5 ? floorAt(x, z, y + 1) : land), low_ = !o.air && y - lv < size * 0.8, s = Math.min(size, 34), e = GFX.cam.position, far = Math.hypot(e.x - x, e.y - y, e.z - z), k = clamp(1.15 - far / 1600, 0.35, 1) * (CHEAP ? 0.4 : 1), m = q => Math.max(2, Math.round(q * k)), dir = up => { const a = vr() * TAU, h = lerp(up, 1, vr()), w = Math.sqrt(Math.max(0, 1 - h * h)); return [Math.cos(a) * w, h, Math.sin(a) * w]; };
    if (wet) { // a tall column of white water, and a ring of spray round it
      for (let i = m(6 + s * 0.7); i > 0; i--) { const a = vr() * TAU, q = s * 0.1 * vr(), v = s * (1.1 + 1.9 * vr()); this.add(x + Math.cos(a) * q, sea + 0.3, z + Math.sin(a) * q, Math.cos(a) * s * 0.22, v, Math.sin(a) * s * 0.22, s * (0.12 + 0.1 * vr()), s * 0.3, 1.3 + 0.05 * s, 0.86, 0.9, 0.94, 0.8, 0, 0.5, -9); }
      for (let i = m(8 + s * 0.3); i > 0; i--) { const a = vr() * TAU; this.add(x, sea + 0.3, z, Math.cos(a) * s * 1.5, 1.5, Math.sin(a) * s * 1.5, s * 0.16, s * 0.42, 1.3, 0.86, 0.9, 0.94, 0.5, 0, 2.4, -1); }
    }
    for (let i = m(3 + s * 0.5) * (wet ? 0.5 : 1); i > 0; i--) { const d = dir(low_ ? 0.05 : -1), v = s * (1.3 + 1.8 * vr()); this.add(x + d[0] * s * 0.1, y + 0.3 + Math.max(0, d[1]) * s * 0.1, z + d[2] * s * 0.1, d[0] * v, d[1] * v * 0.9 + s * 0.2, d[2] * v, s * (0.19 + 0.16 * vr()), s * 0.6, 0.5 + 0.022 * s + 0.3 * vr(), 0.05, 0.045, 0.04, 1, 1.35, 4.6, 3); }
    if (!wet) for (let i = m(3 + s * 0.42); i > 0; i--) { const d = dir(low_ ? 0.1 : -1), v = s * (0.5 + 0.8 * vr()), g = 0.07 + 0.09 * vr(); this.add(x + d[0] * s * 0.2, y + 0.3 + Math.max(0, d[1]) * s * 0.2, z + d[2] * s * 0.2, d[0] * v, d[1] * v + s * 0.16, d[2] * v, s * (0.22 + 0.17 * vr()), s * 0.19, 2.1 + 0.1 * s + 1.2 * vr(), g, g * 0.96, g * 0.92, 0.9, 0.5, 2.1, 1.9); }
    if (low_ && !wet) {
      const E = EARTH[REG.kind(x, z)]; for (let i = m(4 + s * 0.5); i > 0; i--) { const a = vr() * TAU, q = 0.3 + 0.7 * vr(), v = s * (1 + 1.5 * vr()); this.add(x, lv + 0.2, z, Math.cos(a) * v * 0.42 * q, v, Math.sin(a) * v * 0.42 * q, s * (0.09 + 0.08 * vr()), s * 0.3, 1.1 + 0.04 * s + 0.5 * vr(), E[0] * 0.8, E[1] * 0.8, E[2] * 0.8, 0.85, 0, 1, -8); }
      for (let i = m(7 + s * 0.35), n = i; i > 0; i--) { const a = (i + vr()) / n * TAU, v = s * (1.6 + vr()); this.add(x + Math.cos(a) * s * 0.15, lv + s * 0.05, z + Math.sin(a) * s * 0.15, Math.cos(a) * v, s * 0.09, Math.sin(a) * v, s * 0.15, s * 0.33, 1.2 + 0.04 * s, E[0], E[1], E[2], 0.5, 0, 2.9, 0.6); }
      for (let i = m(Math.min(18, 3 + s * 0.9)); i > 0; i--) { const a = vr() * TAU, v = s * (0.6 + 1.1 * vr()); this.bit(x, lv + 0.4, z, Math.cos(a) * v, v * (0.9 + vr()), Math.sin(a) * v, 0.05 + 0.012 * s * vr(), [E[0] * 0.5, E[1] * 0.5, E[2] * 0.5]); } if (size > 3) this.scorch(x, z, Math.min(9, size * 0.62));
    }
    FX.burst(x, y + 0.2, z, Math.round(Math.min(44, 6 + size * 1.6) * k), 8 + size * 1.9, FX_HOT, { size: 0.2 + size * 0.024, life: 0.45 + size * 0.02 }); if (c && c !== FX_HOT) FX.burst(x, y + 0.2, z, Math.round(Math.min(16, 3 + size * 0.7) * k), 7 + size * 1.5, c, { size: 0.22 + size * 0.03, life: 0.5 + size * 0.02 }); FX.flash(x, y + 1, z, FX_HOT, 90 + size * 60, 0.24);
  },
  /** Pieces of a machine: dark plates, and one or two that burn as they fall when it was big. */
  shatter(x, y, z, r, c, n) { const m = Math.round(Math.min(26, 5 + r * 5) * (CHEAP ? 0.4 : 1)); for (let i = 0; i < m; i++) { const a = vr() * TAU, v = 3 + vr() * (5 + r * 2.4), g = 0.05 + 0.12 * vr(); this.bit(x + (vr() - 0.5) * r, y + vr() * r, z + (vr() - 0.5) * r, Math.cos(a) * v, 3 + vr() * (6 + r * 1.6), Math.sin(a) * v, 0.06 + 0.05 * Math.min(5, r) * vr(), [g, g, g * 1.1], 3); } if (r > 1.4) for (let i = 0; i < Math.min(4, r); i++) this.ember(x, y + r * 0.5, z, (vr() - 0.5) * 22, 8 + vr() * 12, (vr() - 0.5) * 22); },
  /** A burning piece that trails smoke until it lands. */
  ember(x, y, z, vx, vy, vz) { if (this.burning.length < 14) this.burning.push({ x, y, z, vx, vy, vz, t: 0, e: 0 }); },
  /** A machine that has been knocked out burns where it stands. */
  wreck(u) { const big = clamp(u.r, 1, 6), g = floorAt(u.p.x, u.p.z, u.p.y + 1); if (u.p.y - g > 5) { for (let i = 0; i < 3; i++) this.ember(u.p.x, u.p.y, u.p.z, u.v.x * 0.6 + (vr() - 0.5) * 16, u.v.y * 0.5 + 4 * vr(), u.v.z * 0.6 + (vr() - 0.5) * 16); return; } if (g < 0.5 && heightAt(u.p.x, u.p.z) < 0) return; this.column(u.p.x, g, u.p.z, 0.9 + big * 0.35, 34 + big * 12, 0.85, 1, 26 + big * 5); this.scorch(u.p.x, u.p.z, 1.6 + big); },
  /** What a gun throws out when it goes off. */
  muzzle(o) {
    if (!this.ready) return; const big = o.k === 'shell' || o.k === 'cube', d = Math.hypot(o.x - GFX.cam.position.x, o.y - GFX.cam.position.y, o.z - GFX.cam.position.z); if (d > 900) return;
    if (big) { for (let i = 0; i < 9; i++) { const v = 26 * vr(); this.puff('gun', o.x + o.dx * i * 0.35, o.y + o.dy * i * 0.35, o.z + o.dz * i * 0.35, o.dx * v + (vr() - 0.5) * 5, o.dy * v + (vr() - 0.5) * 4, o.dz * v + (vr() - 0.5) * 5, 0.55 + 0.5 * vr(), 0.8 + 0.7 * vr()); } this.add(o.x + o.dx, o.y + o.dy, o.z + o.dz, o.dx * 9, o.dy * 9, o.dz * 9, 0.9, 6, 0.13, 0.1, 0.09, 0.08, 0.95, 1.3, 2, 0); const g = floorAt(o.x, o.z, o.y); if (o.y - g < 4.5) for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; this.puff('dust', o.x - o.dx * 2 + Math.cos(a) * 1.5, g + 0.25, o.z - o.dz * 2 + Math.sin(a) * 1.5, Math.cos(a) * 8, 0.5, Math.sin(a) * 8, 0.7 + 0.4 * vr(), 1.1 + 0.6 * vr()); } }
    else if (o.k === 'dart') for (let i = 0; i < 5; i++) this.puff('trail', o.x - o.dx * i * 0.5, o.y - o.dy * i * 0.5, o.z - o.dz * i * 0.5, -o.dx * 8 * vr() + (vr() - 0.5) * 3, (vr() - 0.5) * 2, -o.dz * 8 * vr() + (vr() - 0.5) * 3, 0.5 + 0.4 * vr(), 0.9 + 0.5 * vr());
  },
  /** A bullet strikes the ground, a wall or a tree: grit flies and a little dust hangs. */
  hit(x, y, z, nx, ny, nz, wall) {
    const e = GFX.cam.position, d = Math.hypot(x - e.x, y - e.y, z - e.z); if (!this.ready || d > 240) return; const c = wall ? [0.4, 0.38, 0.34] : EARTH[REG.kind(x, z)], q = clamp(d / 7, 0.4, 1);
    for (let i = 0; i < 2; i++) this.puff('dust', x + nx * 0.1, y + ny * 0.1, z + nz * 0.1, nx * 2.6 + (vr() - 0.5) * 1.6, ny * 2.6 + 0.4 + (vr() - 0.5), nz * 2.6 + (vr() - 0.5) * 1.6, (0.12 + 0.1 * vr()) * q, 0.45 + 0.4 * vr());
    for (let i = 0; i < 3; i++) this.bit(x, y, z, nx * 3 + (vr() - 0.5) * 4, ny * 3 + 1 + vr() * 3, nz * 3 + (vr() - 0.5) * 4, 0.006 + 0.011 * vr(), [c[0] * 0.7, c[1] * 0.7, c[2] * 0.7], 0.9); FX.spark(x, y, z, nx * 5, ny * 5 + 1, nz * 5, 0.09, FX_HOT, { size: 0.09, grav: 4 });
  },
  /** Smoke behind a missile in flight. */
  trail(s) { s.puffN = (s.puffN || 0) + 1; if (s.puffN % 2 === 0) TRAILS.add(s); if (s.t > 0.35 && s.puffN % 3) return; this.add(s.x, s.y, s.z, (vr() - 0.5) * 0.8, (vr() - 0.5) * 0.8, (vr() - 0.5) * 0.8, 0.28, 0.85, 1.25 + 0.4 * vr(), 0.74, 0.74, 0.75, 0.5, s.t < 0.3 ? 0.5 : 0, 0.5, 0.3); },
  clear() { for (const p of this.P) p.on = false; TRAILS.clear(); for (const b of this.bits) b.on = false; this.burning.length = 0; if (!this.ready) return; this.cols.forEach((c, i) => { if (c.keep) return; c.t1 = -1; for (let q = 0; q < this.SM + this.FL; q++) this.cC.setY(i * (this.SM + this.FL) + q, -1); }); this.cC.needsUpdate = true; this.mp.fill(-9999); this.mg.attributes.position.needsUpdate = true; },

  // ---- Every step and every frame ----
  /** Moves what flies. Called with the game's own clock, so that a pause holds it still. */
  step(dt) {
    if (!this.ready || !(dt > 0)) return; dt = Math.min(dt, 0.1); TRAILS.step(dt); const wx = this.u.uBlow.value.x * 2.2, wz = this.u.uBlow.value.y * 2.2;
    for (const p of this.P) { if (!p.on) continue; p.t += dt; if (p.t >= p.l) { p.on = false; continue; } const k = Math.exp(-p.d * dt); p.vx = p.vx * k + wx * (1 - k); p.vz = p.vz * k + wz * (1 - k); p.vy = p.vy * k + p.f * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.s += p.g * dt * (1 - 0.6 * p.t / p.l); p.q += p.w * dt; }
    for (const b of this.bits) { if (!b.on) continue; b.t -= dt; if (b.t <= 0) { b.on = false; continue; } if (b.w === 0) continue; b.vy -= 12 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.a += b.w * dt; b.q += b.w * 0.7 * dt; const g = heightAt(b.x, b.z); if (b.y < g + b.s * 0.4) { b.y = g + b.s * 0.4; if (b.vy < -4) { b.vy *= -0.32; b.vx *= 0.55; b.vz *= 0.55; b.w *= 0.5; } else { b.w = 0; b.vx = b.vz = b.vy = 0; } } }
    for (let i = this.burning.length - 1; i >= 0; i--) { const b = this.burning[i]; b.t += dt; b.vy -= 11 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.e -= dt; if (b.e <= 0) { b.e = 0.045; this.add(b.x, b.y, b.z, b.vx * 0.15, b.vy * 0.15 + 0.6, b.vz * 0.15, 0.3, 0.9, 1.3, 0.12, 0.115, 0.11, 0.65, 1.1, 1.2, 1.2); } if (b.y < Math.max(heightAt(b.x, b.z), 0) || b.t > 7) { this.burning.splice(i, 1); for (let q = 0; q < 4; q++) this.puff(heightAt(b.x, b.z) < 0 ? 'spray' : 'dust', b.x, b.y + 0.3, b.z, (vr() - 0.5) * 6, 1 + vr() * 2, (vr() - 0.5) * 6, 0.6, 1); } }
    for (let i = 0; i < this.NM; i++) if (this.ml[i] > 0) { this.ml[i] -= dt / 70; if (this.ml[i] < 0.25 || this.ml[i] + dt / 70 >= 1) { const a = 0.92 * clamp(this.ml[i] * 4, 0, 1); for (let j = 0; j < 25; j++) this.mc[i * 25 + j] = a * this.m0[i * 25 + j]; this.mg.attributes.aA.needsUpdate = true; } }
  },
  update(cam, dt) {
    if (!this.ready) return; const e = cam.position, x = e.x, y = e.y, z = e.z, u = this.u, W3 = cam.matrixWorldInverse, B = u.uBlow.value; u.uSunV.value.copy(U.uSunD.value).transformDirection(W3); u.uUpV.value.set(0, 1, 0).transformDirection(W3);
    { const L = this.list; L.length = 0; for (const p of this.P) if (p.on) { p.far = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y) + (p.z - z) * (p.z - z); L.push(p); } L.sort((a, b) => b.far - a.far); L.forEach((p, i) => { const f = p.t / p.l; this.iA.setXYZW(i, p.x, p.y, p.z, p.s); this.iB.setXYZW(i, p.r, p.gg, p.b, p.a * Math.min(1, p.t * 14 + 0.3) * (1 - f * f) * (1 - 0.35 * f)); this.iC.setXYZW(i, p.q, p.c, p.e > 0 ? p.e * Math.max(0, 1 - f * (p.e > 1 ? 1.2 : 3.2)) : 0, p.y - p.s < 900 ? Math.max(heightAt(p.x, p.z), heightAt(p.x, p.z) < 0 ? 0 : -99) - 0.1 : -99); }); this.o.geometry.instanceCount = L.length; this.o.visible = L.length > 0; if (L.length) for (const a of [this.iA, this.iB, this.iC]) { a.clearUpdateRanges(); a.addUpdateRange(0, L.length * 4); a.needsUpdate = true; } }
    { let n = 0; const o = this.so; for (const b of this.bits) { if (!b.on) continue; const s = b.s * Math.min(1, b.t * 2); _am.compose(_ap.set(b.x, b.y, b.z), _aq.setFromEuler(_ae.set(b.a, b.q, 0)), _as.set(s, s, s)); o.setMatrixAt(n, _am); o.instanceColor.setXYZ(n, b.r, b.g, b.b); n++; } o.count = n; o.visible = n > 0; if (n) o.instanceMatrix.needsUpdate = o.instanceColor.needsUpdate = true; }
    this.co.visible = this.cols.length > 0;
    // The weather is the hour's, bent by the country: rain falls as snow up high, and hardly at all in the desert.
    const snow = REG.at(REG.snow, x, z), sand = REG.at(REG.sand, x, z), K = this.k, cold = Math.max(snow, smooth(420, 620, y) * (1 - sand)), want = { snow: Math.max(K.snow * (1 - sand) * lerp(0.6, 1, cold), K.rain * cold, 0.13 * cold), rain: K.rain * (1 - cold) * (1 - 0.85 * sand), blow: Math.max(K.blow * (0.35 + 0.65 * sand), 0.22 * sand) }, high = smooth(900, 700, y - Math.max(0, heightAt(x, z)));
    if (dt > 0) { const m = this.last || (this.last = new THREE.Vector3(x, y, z)), q = Math.min(1, dt * 8); if (m.distanceTo(e) > 60) m.copy(e); this.vx += ((x - m.x) / dt - this.vx) * q; this.vy += ((y - m.y) / dt - this.vy) * q; this.vz += ((z - m.z) / dt - this.vz) * q; m.copy(e); }
    for (const k in this.fallers) {
      const f = this.fallers[k], n = this.now, o = f.userData.o, v = f.material.uniforms; n[k] = this.first ? want[k] : damp(n[k], want[k], 0.8, dt); const c = Math.round(f.userData.max * Math.min(1, n[k]) * high * (CHEAP ? 0.3 : 0.5 + 0.5 * Math.min(1, WORLD.detail))); f.visible = c > 8; f.geometry.instanceCount = c; if (!f.visible) continue;
      v.uCam.value.copy(e); v.uMove.value.set(this.vx, this.vy, this.vz); v.uT.value = U.uTime.value % 600; const l = U.uAmb.value, s = U.uSunL.value; v.uC.value.set(o.c[0] * (l.r * 1.1 + s.r * 0.35), o.c[1] * (l.g * 1.1 + s.g * 0.35), o.c[2] * (l.b * 1.1 + s.b * 0.35), o.a);
    }
    { const N = this.now, wet = N.rain * REG.at(REG.rain, x, z), drift = Math.max(0, N.snow - 0.1) * 0.55 * smooth(0.2, 0.7, snow), sand_ = N.blow * 1.0, s = this.sheets, v = s.material.uniforms, sum = wet + drift + sand_, near = smooth(220, 90, y - Math.max(0, heightAt(x, z))); s.visible = sum * near > 0.06; if (s.visible) { v.uCam.value.copy(e); const w = [[sand_, 0.5, 0.375, 0.24], [drift, 0.8, 0.84, 0.9], [wet, 0.52, 0.56, 0.55]]; let r = 0, g_ = 0, b = 0; for (const q of w) { r += q[0] * q[1]; g_ += q[0] * q[2]; b += q[0] * q[3]; } v.uHC.value.setRGB(r / sum, g_ / sum, b / sum); v.uHA.value = Math.min(1, sum) * near * lerp(0.34, 0.2, wet / sum); v.uHV.value = 15 - 12 * wet / sum; } }
    this.first = false; const g = 0.32 + 0.5 * Math.max(K.snow * 0.6, K.rain * 0.8, K.blow, 0.35 * snow); U.uGust.value = damp(U.uGust.value, g, 0.7, dt); B.set(0.94, 0.34).multiplyScalar(0.5 + g);
    this.thunder(dt, x, y, z); this.battle(dt, x, y, z); this.hear(dt, x, y, z);
  },
  /** Lightning in a storm: the sky lights up, a bolt stands far off, and the thunder comes when sound would. */
  thunder(dt, x, y, z) {
    this.boltT += dt; if (this.storm && this.boltT > 2 && vr() < dt * 0.11) { this.boltT = 0; const a = vr() * TAU, d = 700 + vr() * 1900; let px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, py = 1300; const g = Math.max(0, heightAt(px, pz)); for (let i = 0; i < 13 && py > g; i++) { const nx = px + (vr() - 0.5) * 90, nz = pz + (vr() - 0.5) * 90, ny = Math.max(g, py - 60 - vr() * 90); FX.beam(px, py, pz, nx, ny, nz, 1.6, FXC.white, 0.32, 3); if (vr() < 0.3) FX.beam(nx, ny, nz, nx + (vr() - 0.5) * 220, ny - 90, nz + (vr() - 0.5) * 220, 0.8, FXC.white, 0.2, 1.6); px = nx; py = ny; pz = nz; } thump(d, 0.5); }
    const f = 0.8 * boltGlow(this.boltT); U.uFlash.value = f; if (f) { WORLD.sun.intensity += f * 4; WORLD.hemi.intensity += f * 2; }
  },
  /** The rest of the battle: shells that fall where nobody plays, seen from afar. `war`: places [x, z, how wide]. */
  battle(dt, x, y, z) {
    this.warT -= dt; if (this.warT > 0 || !this.war.length) return; this.warT = 0.9 + vr() * 4.2; const w = this.war[Math.floor(vr() * this.war.length)], a = vr() * TAU, r = w[2] * Math.sqrt(vr()), px = w[0] + Math.cos(a) * r, pz = w[1] + Math.sin(a) * r, d = Math.hypot(px - x, pz - z); if (d < 620 || d > 4200) return; this.blast(px, Math.max(0, heightAt(px, pz)) + 0.5, pz, 14 + vr() * 12, FX_HOT); thump(d, 0.32);
  },
  /** What the country sounds like: wind, rain, surf, running water, leaves, birds and insects. */
  hear(dt, x, y, z) {
    if (!SND.ready) return; const ac = audio.ac, t = ac.currentTime; let A = this.amb; if (!A) { A = this.amb = {}; for (const [k, f, q, ty] of [['wind', 320, 0.4, 'lowpass'], ['air', 2400, 0.5, 'bandpass'], ['water', 760, 0.5, 'bandpass']]) { const n = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = SND.noise; n.loop = true; b.type = ty; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; n.connect(b); b.connect(g); g.connect(SND.bus); n.start(0, vr()); A[k] = { b, g }; } }
    const still = !!(RUN && RUN.menu); if (still !== this.still) { this.still = still; this.hearT = 0; } /* a pause is quiet */ this.hearT = (this.hearT || 0) - dt; if (this.hearT > 0) return; this.hearT = 0.12; const on = muted || still || GFX.fade > 0.9 ? 0 : 1, foot = GAME.you && GAME.you.kind === 'foot', k = on * (foot ? 1 : 0.4), h = Math.max(0, y - Math.max(0, heightAt(x, z))), wood = REG.at(REG.wood, x, z) * smooth(60, 12, h), N = this.now, S = (p, v, c) => p.setTargetAtTime(v, t, c || 0.4), s1 = 0.5 + 0.5 * Math.sin(U.uTime.value * 0.37) * Math.sin(U.uTime.value * 0.13 + 1);
    S(A.wind.g.gain, k * (0.05 + 0.1 * REG.at(REG.snow, x, z) + 0.09 * N.blow + 0.05 * N.rain + 0.06 * smooth(20, 200, h)) * (0.5 + s1)); S(A.wind.b.frequency, 220 + 320 * s1 + 260 * N.blow); S(A.air.g.gain, k * (0.1 * N.rain + 0.022 * wood * (0.6 + 0.8 * s1) + 0.03 * N.blow)); S(A.air.b.frequency, 2100 + 1500 * N.rain);
    const surf = z > 2300 ? smooth(500, 40, Math.abs(z - 2980)) * smooth(120, 10, h) : 0, near = z < 2700 ? smooth(150, 40, Math.abs(x - FIELD.river(z))) * smooth(90, 8, h) : 0; S(A.water.g.gain, k * (0.09 * surf * (0.45 + 0.55 * Math.sin(U.uTime.value * 0.62)) + 0.045 * near)); S(A.water.b.frequency, 520 + 380 * near + 200 * s1);
    this.chirpT -= 0.12; if (this.chirpT > 0 || !k || wood < 0.25 || U.uDay.value < 0.5) return; this.chirpT = 1.2 + vr() * 5; SND.v = k * (0.5 + 0.5 * vr()); SND.p = vr() * 1.4 - 0.7; if (REG.at(REG.rain, x, z) > 0.5) { if (vr() < 0.55) for (let i = 0; i < 9; i++) blip(4700 + 60 * i, 0.035, 'triangle', 0.018, 4500, i * 0.055); else { const f = 700 + vr() * 500; blip(f, 0.32, 'sine', 0.05, f * 1.7); blip(f * 1.5, 0.26, 'sine', 0.04, f * 0.9, 0.36); } } else { const f = 2500 + vr() * 1500, n = 2 + vr() * 4 | 0; for (let i = 0; i < n; i++) blip(f * (1 + 0.12 * (vr() - 0.5)), 0.07 + 0.05 * vr(), 'sine', 0.035, f * (0.8 + 0.5 * vr()), i * (0.11 + 0.04 * vr())); } SND.v = 1; SND.p = 0;
  },
};
const _am = new THREE.Matrix4(), _ap = new THREE.Vector3(), _aq = new THREE.Quaternion(), _ae = new THREE.Euler(), _as = new THREE.Vector3();
/** A far-off thump that arrives as late as sound would: 340 metres a second. */
function thump(d, v) { if (!SND.ready || muted || d > 5200) return; const k = v / (1 + Math.pow(d / 900, 1.2)), at = d / 340; hiss(1.5, k, 190, 0.7, 48, at, null, 'lowpass'); hiss(2.6, k * 0.5, 90, 0.7, 40, at + 0.2, null, 'lowpass'); }

// On this map explosions, dust and spray are drawn as what they are, and tyres leave dark marks and not lit ones.
if (MAP.field) {
  const base = { spark: FX.spark, update: FX.update, clear: FX.clear, init: SKID.init };
  FX.blast = (x, y, z, size, c, o) => AIR.blast(x, y, z, size, c, o); FX.shatter = (x, y, z, r, c, n) => AIR.shatter(x, y, z, r, c, n);
  FX.spark = function (x, y, z, vx, vy, vz, life, c, o) {
    if (c === FXC.dust) { if (vr() < 0.6) AIR.puff('dust', x, y, z, vx, vy, vz, (o && o.size || 1.6) * 0.42, life * 1.7); return; }
    if (c === FXC.foam) { if (o && o.drag === 0) AIR.puff('vapour', x, y, z, vx, vy, vz, 0.34, 0.9); else if (vr() < 0.5) AIR.puff('spray', x, y, z, vx, vy, vz, (o && o.size || 0.8) * 0.6, life * 1.3); return; } base.spark.call(this, x, y, z, vx, vy, vz, life, c, o);
  };
  FX.update = function (dt) { base.update.call(this, dt); AIR.step(dt); }; FX.clear = function () { base.clear.call(this); AIR.clear(); };
  SKID.init = function (world) { base.init.call(this, world); const m = world.children[world.children.length - 1].material; m.blending = THREE.CustomBlending; m.blendSrc = THREE.ZeroFactor; m.blendDst = THREE.OneMinusSrcColorFactor; m.fog = false; m.toneMapped = false; };
  const add = SKID.add; SKID.add = function (ax, ay, az, bx, by, bz, w, c, k) { add.call(this, ax, ay, az, bx, by, bz, w, SKID.dark || (SKID.dark = new THREE.Color(0.42, 0.44, 0.46)), 1); };
}
