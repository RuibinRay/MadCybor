// PROTOTYPE - NOT FOR PRODUCTION
// Question: Is learning five very different vehicles through graded exams in one big neon world, then fighting on foot, fun for a whole rank?
// Date: 2026-12-24
// Light and dust: sparks, falling digits, beams, blasts, tyre marks, and the arrows that show a machine's
// vectors. Pools of a fixed size, one draw call each. Nothing here changes the game.
'use strict';

const FX = {
  world: null, NS: 1400, ND: 1500, NB: 420, NR: 26, clock: 0, // the clock is moved on by the game's step, so that a beam ages by its own age and not by the whole frame
  init(world) {
    this.world = world; const nF = n => new Float32Array(n);
    // Sparks: soft points that fly and fade.
    { const n = this.NS, s = this.s = { h: 0, p: nF(n * 3).fill(-9999), c: nF(n * 3), v: nF(n * 3), l: nF(n), m: nF(n).fill(1), rgb: nF(n * 3), z: nF(n), g: nF(n), dr: nF(n), nw: new Uint8Array(n) };
      const g = s.geo = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(s.p, 3)); g.setAttribute('color', new THREE.BufferAttribute(s.c, 3)); g.setAttribute('aS', new THREE.BufferAttribute(s.z, 1));
      s.mat = new THREE.ShaderMaterial({ uniforms: { uMap: { value: softDot() }, uH: { value: 720 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute vec3 color; attribute float aS; uniform float uH; varying vec3 vC; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; float q = aS * projectionMatrix[1][1] * 0.5 / max(0.1, -p.z); vC = color * (1.0 - 0.9 * smoothstep(0.2, 0.55, q)); gl_PointSize = clamp(q, 0.0, 0.6) * uH; }', fragmentShader: 'uniform sampler2D uMap; varying vec3 vC; void main() { gl_FragColor = vec4(vC * texture2D(uMap, gl_PointCoord).a, 1.0); }' });
      const o = new THREE.Points(g, s.mat); o.frustumCulled = false; o.renderOrder = 6; world.add(o); }
    // Digits: what broken things turn into.
    { const n = this.ND, d = this.d = { h: 0, p: nF(n * 3).fill(-9999), v: nF(n * 3), l: nF(n), m: nF(n).fill(1), c: nF(n * 4), z: nF(n), gl: nF(n), gr: nF(n) };
      const g = d.geo = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(d.p, 3)); g.setAttribute('aC', new THREE.BufferAttribute(d.c, 4)); g.setAttribute('aS', new THREE.BufferAttribute(d.z, 1)); g.setAttribute('aG', new THREE.BufferAttribute(d.gl, 1));
      d.mat = new THREE.ShaderMaterial({ uniforms: { uGlyph: { value: glyphTex() }, uH: { value: 720 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute vec4 aC; attribute float aS, aG; uniform float uH; varying vec4 vC; varying float vG; void main() { vC = aC; vG = floor(aG + 0.5); vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; gl_PointSize = clamp(aS * uH * projectionMatrix[1][1] * 0.5 / max(0.1, -p.z), 0.0, uH * 0.25); }', fragmentShader: 'uniform sampler2D uGlyph; varying vec4 vC; varying float vG; void main() { vec2 f = gl_PointCoord; f.x = clamp((f.x - 0.5) * 1.3 + 0.5, 0.02, 0.98); vec2 uv = (vec2(mod(vG, 4.0), 3.0 - floor(vG / 4.0)) + vec2(f.x, 1.0 - f.y)) * 0.25; float a = texture2D(uGlyph, uv).r; gl_FragColor = vec4(vC.rgb * vC.a * a * 1.7, 1.0); }' });
      const o = new THREE.Points(g, d.mat); o.frustumCulled = false; o.renderOrder = 6; world.add(o); }
    // Beams: tracers, trails, lasers and arrows' shafts. Each is a quad between two points, turned to the camera.
    { const n = this.NB, b = this.b = { h: 0, a: nF(n * 12), e: nF(n * 12), k: nF(n * 8), c: nF(n * 16), l: nF(n), m: nF(n).fill(1), al: nF(n), at: nF(n), nw: new Uint8Array(n), n: 0 };
      const g = b.geo = new THREE.BufferGeometry(), id = new Uint16Array(n * 6), K = b.k; for (let i = 0; i < n; i++) { const v = i * 4; id.set([v, v + 1, v + 2, v + 2, v + 1, v + 3], i * 6); for (let j = 0; j < 4; j++) K[(v + j) * 2] = j & 1 ? 1 : -1; }
      g.setIndex(new THREE.BufferAttribute(id, 1)); g.setAttribute('position', new THREE.BufferAttribute(b.a, 3)); g.setAttribute('aEnd', new THREE.BufferAttribute(b.e, 3)); g.setAttribute('aK', new THREE.BufferAttribute(K, 2)); g.setAttribute('aC', new THREE.BufferAttribute(b.c, 4));
      b.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: 'attribute vec3 aEnd; attribute vec2 aK; attribute vec4 aC; varying vec4 vC; varying float vX; void main() { vC = aC; vX = aK.x; vec4 p = modelViewMatrix * vec4(position, 1.0), q = modelViewMatrix * vec4(aEnd, 1.0); vec3 d = q.xyz - p.xyz; vec3 s = normalize(cross(d + vec3(1e-5), -p.xyz)); float w = max(aK.y, -p.z * 0.0009); p.xyz += s * aK.x * w; gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec4 vC; varying float vX; void main() { float a = 1.0 - abs(vX); gl_FragColor = vec4(vC.rgb * vC.a * (a * a + 0.35 * step(0.6, a)), 1.0); }' });
      const o = new THREE.Mesh(g, b.mat); o.frustumCulled = false; o.renderOrder = 5; world.add(o); }
    // Blasts: a wire ball that swells, with a ring along the ground.
    this.r = []; const ico = new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(1, 2)), ringG = new THREE.RingGeometry(0.93, 1, 56); ringG.rotateX(-Math.PI / 2);
    for (let i = 0; i < this.NR; i++) { const m = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), m2 = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), a = new THREE.LineSegments(ico, m), b = new THREE.Mesh(ringG, m2); a.visible = b.visible = false; world.add(a, b); this.r.push({ a, b, t: 0, life: 0, size: 1, col: new THREE.Color() }); }
    this.rh = 0; this.light = new THREE.PointLight(0xffffff, 0, 90, 1.5); world.add(this.light); this.lightT = 0;
    SKID.init(world); ZONE.init(world);
  },
  /** One spark. o: size, grav, drag. */
  spark(x, y, z, vx, vy, vz, life, c, o) {
    const s = this.s; if (!s) return; const i = s.h, j = i * 3; s.h = (i + 1) % this.NS; s.p[j] = x; s.p[j + 1] = y; s.p[j + 2] = z; s.v[j] = vx; s.v[j + 1] = vy; s.v[j + 2] = vz; s.l[i] = s.m[i] = life; s.rgb[j] = c.r; s.rgb[j + 1] = c.g; s.rgb[j + 2] = c.b; s.z[i] = o && o.size || 0.4; s.g[i] = o && o.grav != null ? o.grav : 9; s.dr[i] = o && o.drag != null ? o.drag : 1.2; s.nw[i] = 1;
  },
  burst(x, y, z, n, speed, c, o) { for (let i = 0; i < n; i++) { const a = vr() * TAU, u = vr() * 2 - 1, q = Math.sqrt(1 - u * u), v = speed * (0.25 + 0.75 * vr()); this.spark(x, y, z, Math.cos(a) * q * v, (u * 0.7 + 0.45) * v, Math.sin(a) * q * v, (o && o.life || 0.7) * (0.5 + 0.7 * vr()), c, o); } },
  /** One glyph falling out of something that broke. */
  digit(x, y, z, vx, vy, vz, life, c, size, grav) {
    const d = this.d; if (!d) return; const i = d.h, j = i * 3; d.h = (i + 1) % this.ND; d.p[j] = x; d.p[j + 1] = y; d.p[j + 2] = z; d.v[j] = vx; d.v[j + 1] = vy; d.v[j + 2] = vz; d.l[i] = d.m[i] = life; d.c[i * 4] = c.r; d.c[i * 4 + 1] = c.g; d.c[i * 4 + 2] = c.b; d.z[i] = size || 0.5; d.gl[i] = Math.floor(vr() * 16); d.gr[i] = grav == null ? 9 : grav;
  },
  /** Something the size r comes apart into digits. */
  /** Something breaks. On the second map real pieces fly instead (air.js). */
  shatter(x, y, z, r, c, n) { this.numbers(x, y, z, r, c, n); },
  /** A burst of numbers in light: a gate passed, supplies, a machine that arrives. */
  numbers(x, y, z, r, c, n) { n = n || Math.round(26 + r * 16); for (let i = 0; i < n; i++) { const a = vr() * TAU, q = r * Math.sqrt(vr()), v = 1.5 + vr() * (3 + r * 1.4); this.digit(x + Math.cos(a) * q, y + vr() * r * 1.6, z + Math.sin(a) * q, Math.cos(a) * v, 2 + vr() * (4 + r), Math.sin(a) * v, 1.1 + vr() * 1.6, c, 0.22 + 0.2 * r * (0.4 + vr() * 0.6), 7 + vr() * 5); } },
  /** A line of light from a to b. w: half its width in metres. */
  beam(ax, ay, az, bx, by, bz, w, c, life, alpha) {
    const b = this.b; if (!b) return; const i = b.h, v = i * 12; b.h = (i + 1) % this.NB; for (let j = 0; j < 4; j++) { const s = j < 2; b.a[v + j * 3] = s ? ax : bx; b.a[v + j * 3 + 1] = s ? ay : by; b.a[v + j * 3 + 2] = s ? az : bz; b.e[v + j * 3] = s ? bx : bx * 2 - ax; b.e[v + j * 3 + 1] = s ? by : by * 2 - ay; b.e[v + j * 3 + 2] = s ? bz : bz * 2 - az; b.k[(i * 4 + j) * 2 + 1] = w; const q = (i * 4 + j) * 4; b.c[q] = c.r; b.c[q + 1] = c.g; b.c[q + 2] = c.b; }
    b.l[i] = b.m[i] = life; b.al[i] = alpha == null ? 1 : alpha; b.at[i] = this.clock; b.nw[i] = 1;
  },
  blast(x, y, z, size, c, o = {}) {
    const e = this.r[this.rh]; if (!e) return; this.rh = (this.rh + 1) % this.NR; e.a.position.set(x, y, z); e.b.position.set(x, Math.max(y - size * 0.3, floorAt(x, z, y + 1) + 0.4), z); e.a.rotation.set(vr() * 6, vr() * 6, 0); e.size = size; e.t = 0; e.life = o.life || 0.45 + size * 0.022; e.col.copy(c); e.a.visible = true; e.b.visible = !o.air; e.a.scale.setScalar(0.1); e.b.scale.setScalar(0.1);
    this.burst(x, y, z, Math.min(70, 12 + size * 3), 6 + size * 1.7, c, { size: 0.3 + size * 0.06, life: 0.5 + size * 0.03 });
    for (let i = 0; i < Math.min(26, 5 + size * 1.4); i++) { const a = vr() * TAU, v = size * (0.5 + vr()); this.spark(x, y + 0.4, z, Math.cos(a) * v, vr() * v * 0.7, Math.sin(a) * v, 0.35 + vr() * 0.5, FX_HOT, { size: 1 + size * 0.24 * vr(), grav: -1, drag: 3.2 }); }
    this.flash(x, y + 1, z, c, 40 + size * 30, 0.22);
  },
  flash(x, y, z, c, power, t) { if (!this.light) return; this.light.position.set(x, y, z); this.light.color.copy(c); this.lightP = power; this.light.intensity = power; this.light.distance = 30 + power * 0.25; this.lightT = this.lightM = t || 0.1; },
  update(dt) {
    const s = this.s; if (!s) return;
    for (let i = 0; i < this.NS; i++) { if (s.l[i] <= 0) continue; const j = i * 3; s.l[i] -= s.nw[i] ? Math.min(dt, 1 / 60) : dt; s.nw[i] = 0; if (s.l[i] <= 0) { s.p[j + 1] = -9999; s.c[j] = s.c[j + 1] = s.c[j + 2] = 0; continue; } const k = Math.exp(-s.dr[i] * dt), f = s.l[i] / s.m[i]; s.v[j] *= k; s.v[j + 1] = s.v[j + 1] * k - s.g[i] * dt; s.v[j + 2] *= k; s.p[j] += s.v[j] * dt; s.p[j + 1] += s.v[j + 1] * dt; s.p[j + 2] += s.v[j + 2] * dt; s.c[j] = s.rgb[j] * f; s.c[j + 1] = s.rgb[j + 1] * f; s.c[j + 2] = s.rgb[j + 2] * f; }
    for (const a of ['position', 'color', 'aS']) s.geo.attributes[a].needsUpdate = true;
    const d = this.d; for (let i = 0; i < this.ND; i++) { if (d.l[i] <= 0) continue; const j = i * 3; d.l[i] -= dt; if (d.l[i] <= 0) { d.p[j + 1] = -9999; d.c[i * 4 + 3] = 0; continue; } d.v[j] *= 1 - 0.9 * dt; d.v[j + 2] *= 1 - 0.9 * dt; d.v[j + 1] -= d.gr[i] * dt; d.p[j] += d.v[j] * dt; d.p[j + 1] += d.v[j + 1] * dt; d.p[j + 2] += d.v[j + 2] * dt; if (vr() < dt * 7) d.gl[i] = Math.floor(vr() * 16); d.c[i * 4 + 3] = Math.min(1, 1.6 * d.l[i] / d.m[i]); }
    for (const a of ['position', 'aC', 'aS', 'aG']) d.geo.attributes[a].needsUpdate = true;
    const b = this.b; for (let i = 0; i < this.NB; i++) { if (b.l[i] <= 0) continue; b.l[i] -= b.nw[i] ? Math.min(dt, this.clock - b.at[i] + 1 / 60) : dt; b.nw[i] = 0; const f = b.l[i] <= 0 ? 0 : b.al[i] * b.l[i] / b.m[i]; for (let j = 0; j < 4; j++) b.c[(i * 4 + j) * 4 + 3] = f; }
    for (const a of ['position', 'aEnd', 'aK', 'aC']) b.geo.attributes[a].needsUpdate = true;
    for (const e of this.r) { if (!e.a.visible) continue; e.t += dt; const f = e.t / e.life; if (f >= 1) { e.a.visible = e.b.visible = false; continue; } const k = 1 - Math.pow(1 - f, 3); e.a.scale.setScalar(e.size * k); e.b.scale.setScalar(e.size * 1.5 * k); e.a.material.color.copy(e.col).multiplyScalar(1.5 * (1 - f)); e.b.material.color.copy(e.col).multiplyScalar(1.3 * (1 - f) * (1 - f)); }
    if (this.lightT > 0) { this.lightT -= dt; this.light.intensity = Math.max(0, this.lightP * this.lightT / this.lightM); }
    SKID.update(dt); ZONE.update(dt);
  },
  sizes(h) { if (this.s) { this.s.mat.uniforms.uH.value = h; this.d.mat.uniforms.uH.value = h; } }, // points are sized in the pixels really drawn
  clear() { if (!this.s) return; this.s.l.fill(0.0001); this.d.l.fill(0.0001); this.b.l.fill(0.0001); for (const e of this.r) e.a.visible = e.b.visible = false; this.light.intensity = 0; this.lightT = 0; SKID.clear(); ZONE.t = 0; ZONE.hit = false; },
};
const FX_HOT = new THREE.Color(1, 0.62, 0.3), FXC = { cyan: new THREE.Color(0x19e3ff), mag: new THREE.Color(0xff2bd6), amber: new THREE.Color(0xffb020), red: new THREE.Color(0xff3b30), green: new THREE.Color(0x7dff5a), white: new THREE.Color(0xdff3ff), dust: new THREE.Color(0x4a4666), foam: new THREE.Color(0x9fe8ff), violet: new THREE.Color(0x9a6bff) };
if (MAP.field) { FXC.cyan.setRGB(1, 0.74, 0.4); FXC.mag.setRGB(1, 0.56, 0.3); FXC.green.setRGB(0.72, 1, 0.42); FXC.dust.setRGB(0.2, 0.16, 0.11); FXC.foam.setRGB(0.62, 0.68, 0.7); FXC.red.setRGB(1, 0.16, 0.05); } // on the second map our tracers burn pale gold; red is NULL's everywhere

// A place to hold or to land in: a low curtain of light on the ground. It shows for as long as a mission asks for it.
const ZONE = {
  N: 128, H: 1.7, t: 0, key: '', o: null,
  init(world) {
    const n = this.N, k = new Float32Array((n + 1) * 4), id = new Uint16Array(n * 6); this.p = new Float32Array((n + 1) * 6); for (let i = 0; i <= n; i++) k.set([i / n, 0, i / n, 1], i * 4); for (let i = 0; i < n; i++) id.set([i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3], i * 6);
    const g = this.geo = new THREE.BufferGeometry(); g.setIndex(new THREE.BufferAttribute(id, 1)); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('aK', new THREE.BufferAttribute(k, 2));
    this.u = { uK: { value: 0 }, uOn: { value: 0 }, uTime: U.uTime };
    this.o = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'attribute vec2 aK; varying vec2 vK; void main() { vK = aK; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float uK, uOn, uTime; varying vec2 vK; void main() { float full = step(vK.x, uK), v = clamp(vK.y, 0.0, 1.0), a = pow(1.0 - v, 2.4) * mix(0.14, 0.42, full) + (1.0 - smoothstep(0.03, 0.09, v)) * mix(0.35, 0.85, full) + step(0.92, fract(vK.x * 32.0)) * pow(1.0 - v, 1.4) * 0.35; vec3 c = mix(vec3(1.0, 0.55, 0.1), vec3(0.1, 0.89, 1.0), uOn); gl_FragColor = vec4(c * 1.25, a * (0.88 + 0.12 * sin(uTime * 4.0))); }' }));
    this.o.frustumCulled = false; this.o.renderOrder = 5; this.o.visible = false; world.add(this.o);
  },
  /** Shows the ring round (x, z) on the ground under the height y. k: how much of it is full, 0 to 1. on: is the player in it? Call it on every step. */
  show(x, z, r, k, on, y) {
    if (!this.o) return; this.hit = true; this.u.uK.value = k; this.u.uOn.value = on ? 1 : 0; const key = x + ' ' + z + ' ' + r; if (key === this.key) return; this.key = key;
    for (let i = 0; i <= this.N; i++) { const a = i / this.N * TAU, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r, h = floorAt(px, pz, y); this.p.set([px, h + 0.05, pz, px, h + this.H, pz], i * 6); } this.geo.attributes.position.needsUpdate = true;
  },
  update(dt) { if (!this.o) return; this.t = this.hit ? 0.2 : this.t - dt; this.hit = false; this.o.visible = this.t > 0; },
};

// Marks left on the ground: short quads, the oldest replaced first.
const SKID = {
  N: 700, h: 0,
  init(world) {
    const n = this.N; this.p = new Float32Array(n * 12).fill(-9999); this.c = new Float32Array(n * 12); this.l = new Float32Array(n); const id = new Uint16Array(n * 6); for (let i = 0; i < n; i++) id.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3], i * 6);
    const g = this.geo = new THREE.BufferGeometry(); g.setIndex(new THREE.BufferAttribute(id, 1)); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.c, 3)); this.base = new Float32Array(n * 3);
    const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); o.frustumCulled = false; o.renderOrder = 2; world.add(o);
  },
  add(ax, ay, az, bx, by, bz, w, c, k) {
    if (!this.p) return; const i = this.h, j = i * 12; this.h = (i + 1) % this.N; const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1, nx = -dz / l * w, nz = dx / l * w, lift = 0.07;
    this.p.set([ax + nx, ay + lift, az + nz, ax - nx, ay + lift, az - nz, bx + nx, by + lift, bz + nz, bx - nx, by + lift, bz - nz], j); this.l[i] = 1; k = k || 1; this.base[i * 3] = c.r * k; this.base[i * 3 + 1] = c.g * k; this.base[i * 3 + 2] = c.b * k; this.geo.attributes.position.needsUpdate = true;
  },
  update(dt) { for (let i = 0; i < this.N; i++) { if (this.l[i] <= 0) continue; this.l[i] -= dt / 5; const f = Math.max(0, this.l[i]); for (let v = 0; v < 4; v++) for (let q = 0; q < 3; q++) this.c[i * 12 + v * 3 + q] = this.base[i * 3 + q] * f; } this.geo.attributes.color.needsUpdate = true; },
  clear() { if (this.l) { this.l.fill(0.001); this.p.fill(-9999); this.geo.attributes.position.needsUpdate = true; } },
};

// The vectors: a few arrows redrawn every frame. Each call adds one; the HUD writes its name at the tip.
const VEC = {
  N: 24, n: 0, labels: [],
  init(world) {
    const g = this.geo = new THREE.InstancedMesh(forge('vec:arrow', k => { k.cyl(0.045, 0.045, 1, 6, 0, 0.5, 0, '#ffffff', { edge: 0, glow: 1 }); }), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, depthTest: false }), this.N);
    this.tip = new THREE.InstancedMesh(forge('vec:tip', k => { k.cyl(0.17, 0, 0.5, 8, 0, 0.25, 0, '#ffffff', { edge: 0, glow: 1 }); }), g.material, this.N);
    for (const o of [g, this.tip]) { o.frustumCulled = false; o.renderOrder = 8; o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.N * 3).fill(1), 3); world.add(o); } this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._u = new THREE.Vector3(0, 1, 0); this._d = new THREE.Vector3(); this._p = new THREE.Vector3(); this._s = new THREE.Vector3();
  },
  /** Starts a frame. From the nose of u the arrows would fill the view, so there they shrink to a small instrument hung ahead of the eye, under the crosshair. */
  begin(u) {
    this.n = 0; this.labels.length = 0; this.o = null; if (!u || !(VIEW.nk > 0.5)) return; const e = GFX.cam.matrixWorld.elements, far = 7, low = 1.55; this.o = u.M.g.position; this.s = 3 / (u.cam.back || 3); this.ox = e[12] - e[8] * far - e[4] * low; this.oy = e[13] - e[9] * far - e[5] * low; this.oz = e[14] - e[10] * far - e[6] * low;
  },
  /** An arrow from (x, y, z) along (dx, dy, dz), in metres, with a short name. k: thickness. */
  draw(x, y, z, dx, dy, dz, c, name, k) {
    if (!this.geo || this.n >= this.N) return; const l = Math.hypot(dx, dy, dz); if (l < 0.35) return; const i = this.n++; k = k || 1;
    if (this.o) { const s = this.s, o = this.o; x = this.ox + (x - o.x) * s; y = this.oy + (y - o.y) * s; z = this.oz + (z - o.z) * s; dx *= s; dy *= s; dz *= s; k *= Math.max(0.3, s); return this.put(i, x, y, z, dx, dy, dz, l * s, c, name, k); }
    this.put(i, x, y, z, dx, dy, dz, l, c, name, k);
  },
  put(i, x, y, z, dx, dy, dz, l, c, name, k) {
    this._d.set(dx / l, dy / l, dz / l); this._q.setFromUnitVectors(this._u, this._d); const sl = Math.max(0.05, l - 0.5 * k);
    this.geo.setMatrixAt(i, this._m.compose(this._p.set(x, y, z), this._q, this._s.set(k, sl, k))); this.tip.setMatrixAt(i, this._m.compose(this._p.set(x + this._d.x * sl, y + this._d.y * sl, z + this._d.z * sl), this._q, this._s.set(k, k, k)));
    this.geo.setColorAt(i, c); this.tip.setColorAt(i, c); if (name) this.labels.push({ x: x + dx, y: y + dy + 0.35 * k, z: z + dz, name, c });
  },
  end() { if (!this.geo) return; for (const o of [this.geo, this.tip]) { o.count = this.n; o.visible = this.n > 0; o.instanceMatrix.needsUpdate = true; o.instanceColor.needsUpdate = true; } },
};
