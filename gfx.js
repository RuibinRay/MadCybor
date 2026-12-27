// PROTOTYPE - NOT FOR PRODUCTION
// Question: Is learning five very different vehicles through graded exams in one big neon world, then fighting on foot, fun for a whole rank?
// Date: 2026-12-24
// Drawing: the renderer, the two scenes (the world, and whatever is in your hands), glow and lens effects,
// the graphics presets, the warm-up before play, and AUTO, which gives up a little sharpness when drawing is too slow.
'use strict';

// res: share of the screen's own pixels drawn (cap: the most per CSS pixel); msaa: extra edge smoothing; detail: how far fine land and props reach.
const GFX_PRESETS = {
  low: { res: 0.62, cap: 1, bloom: false, msaa: 0, shadow: false, detail: 0.55 },
  medium: { res: 0.8, cap: 1.1, bloom: true, msaa: 0, shadow: true, detail: 0.8 },
  high: { res: 1, cap: 1.5, bloom: true, msaa: 0, shadow: true, detail: 1 },
  ultra: { res: 1, cap: 2, bloom: true, msaa: 4, shadow: true, detail: 1.5 },
};
const GS = Object.assign({ preset: 'auto', auto: true, dyn: 0.85, bloomOff: false }, GFX_PRESETS.high);

// After the world is drawn: glow gathered down a small pyramid of images and back up, then one last pass that
// smooths edges, adds the glow and the lens effects, and maps light to the screen's colours.
const POST = {
  N: 5,
  init() {
    const V = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', M = (u, f, o) => new THREE.ShaderMaterial(Object.assign({ uniforms: u, vertexShader: V, fragmentShader: f, depthTest: false, depthWrite: false }, o));
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.scene = new THREE.Scene(); this.scene.add(this.quad); this.cam = new THREE.Camera();
    this.mBright = M({ t: { value: null }, p: { value: new THREE.Vector2() }, lo: { value: 0.62 } }, 'uniform sampler2D t; uniform vec2 p; uniform float lo; varying vec2 vUv; vec3 g(vec2 o) { vec3 c = texture2D(t, vUv + o * p).rgb; c = all(lessThan(abs(c), vec3(1e5))) ? min(c, vec3(14.0)) : vec3(0.0); /* one broken pixel must not spread over the whole picture */ float l = max(c.r, max(c.g, c.b)); c *= smoothstep(lo, lo * 1.86, l); return c / (1.0 + 0.18 * l); } void main() { gl_FragColor = vec4((g(vec2(-1.0, -1.0)) + g(vec2(1.0, -1.0)) + g(vec2(-1.0, 1.0)) + g(vec2(1.0, 1.0))) * 0.25, 1.0); }');
    this.mDown = M({ t: { value: null }, p: { value: new THREE.Vector2() } }, 'uniform sampler2D t; uniform vec2 p; varying vec2 vUv; void main() { vec3 c = texture2D(t, vUv).rgb * 4.0 + texture2D(t, vUv - p).rgb + texture2D(t, vUv + p).rgb + texture2D(t, vUv + vec2(p.x, -p.y)).rgb + texture2D(t, vUv - vec2(p.x, -p.y)).rgb; gl_FragColor = vec4(c * 0.125, 1.0); }');
    this.mUp = M({ t: { value: null }, p: { value: new THREE.Vector2() }, k: { value: 1 } }, 'uniform sampler2D t; uniform vec2 p; uniform float k; varying vec2 vUv; void main() { vec3 c = texture2D(t, vUv + vec2(-p.x, -p.y)).rgb + texture2D(t, vUv + vec2(p.x, -p.y)).rgb + texture2D(t, vUv + vec2(-p.x, p.y)).rgb + texture2D(t, vUv + p).rgb + 2.0 * (texture2D(t, vUv + vec2(p.x * 1.6, 0.0)).rgb * 0.5 + texture2D(t, vUv - vec2(p.x * 1.6, 0.0)).rgb * 0.5); gl_FragColor = vec4(c * k / 6.0, 1.0); }', { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true });
    this.mLast = M({ tS: { value: null }, tB: { value: null }, uPx: { value: new THREE.Vector2() }, uGlow: { value: 0.4 }, uHurt: { value: 0 }, uSpeed: { value: 0 }, uFeed: { value: 0 }, uFade: { value: 0 }, uT: { value: 0 }, uAA: { value: 1 }, uFringe: { value: 0.011 }, uNV: { value: 0 }, uNG: { value: 15 } }, `
uniform sampler2D tS, tB; uniform vec2 uPx; uniform float uGlow, uHurt, uSpeed, uFeed, uFade, uT, uAA, uFringe, uNV, uNG; varying vec2 vUv;
float h1(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float lum(vec3 c) { float l = dot(c, vec3(0.3, 0.59, 0.11)); return l / (1.0 + l); }
vec3 tm(vec3 c) { return c / (1.0 + dot(c, vec3(0.3, 0.59, 0.11))); }
vec3 seen(vec2 uv) { // the picture, its stair-steps smoothed along the edge
  vec3 m = texture2D(tS, uv).rgb; if (uAA < 0.5) return m;
  float a = lum(texture2D(tS, uv + vec2(-uPx.x, -uPx.y)).rgb), b = lum(texture2D(tS, uv + vec2(uPx.x, -uPx.y)).rgb), c = lum(texture2D(tS, uv + vec2(-uPx.x, uPx.y)).rgb), d = lum(texture2D(tS, uv + uPx).rgb), e = lum(m), lo = min(e, min(min(a, b), min(c, d))), hi = max(e, max(max(a, b), max(c, d)));
  if (hi - lo < max(0.035, hi * 0.16)) return m;
  vec2 dir = vec2((c + d) - (a + b), (a + c) - (b + d)); dir = clamp(dir / (min(abs(dir.x), abs(dir.y)) + max((a + b + c + d) * 0.03, 0.008)), -6.0, 6.0) * uPx;
  vec3 p = 0.5 * (tm(texture2D(tS, uv - dir * 0.1667).rgb) + tm(texture2D(tS, uv + dir * 0.1667).rgb)), q = p * 0.5 + 0.25 * (tm(texture2D(tS, uv - dir * 0.5).rgb) + tm(texture2D(tS, uv + dir * 0.5).rgb)); float l = dot(q, vec3(0.3, 0.59, 0.11)); if (l < lo || l > hi) q = p; return q / max(0.02, 1.0 - dot(q, vec3(0.3, 0.59, 0.11)));
}
void main() {
  vec2 uv = vUv; if (uFeed > 0.0) { float b = floor(uv.y * 34.0); uv.x += (h1(vec2(b, floor(uT * 14.0))) - 0.5) * 0.02 * step(0.94, h1(vec2(b, floor(uT * 9.0) + 3.0))) * uFeed; }
  vec2 d = uv - 0.5; float r2 = dot(d, d); vec3 c;
  if (uSpeed > 0.01 && r2 > 0.05) { vec2 s = d * smoothstep(0.05, 0.32, r2) * 0.05 * uSpeed; float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); c = vec3(0.0); for (int i = 0; i < 7; i++) c += texture2D(tS, uv - s * (float(i) + j) * 0.36).rgb; c /= 7.0; } else c = seen(uv);
  float ab = r2 * uFringe + 0.03 * uHurt * r2; if (r2 > 0.09 && ab > 3e-4) { c.r = mix(c.r, texture2D(tS, uv + d * ab).r, 0.75); c.b = mix(c.b, texture2D(tS, uv - d * ab).b, 0.75); }
  c += texture2D(tB, uv).rgb * uGlow;
  if (uFeed > 0.0) { float l = dot(c, vec3(0.3, 0.6, 0.1)); c = mix(c, vec3(0.35, 1.0, 0.8) * l * 1.15 + 0.01, 0.42 * uFeed); c *= 1.0 - 0.14 * uFeed * step(0.5, fract(uv.y * 210.0)); c += (h1(uv * 900.0 + uT) - 0.5) * 0.03 * uFeed; }
  if (uNV > 0.0) { // the goggles: little light made into much, all of it green, with grain, and dark round the rim
    float l = dot(max(c, 0.0), vec3(0.36, 0.48, 0.16)), g = 1.0 - exp(-l * uNG), n = h1(floor(gl_FragCoord.xy / 2.0) + floor(uT * 24.0) * 7.3) - 0.5; g = max(0.0, g + n * (0.1 - 0.06 * g)) * (1.0 - 0.07 * step(0.5, fract(gl_FragCoord.y / 3.0)));
    vec3 q = mix(vec3(0.03, 0.42, 0.13), vec3(0.62, 1.0, 0.66), g * g) * g * 0.78 + vec3(0.0, 0.012, 0.004); q *= 1.0 - 0.94 * smoothstep(0.2, 0.42, r2 * 1.12); c = mix(c, q, uNV); }
  c *= 1.0 - r2 * 1.15; float edge = smoothstep(0.1, 0.5, r2 * 1.5); c = mix(c, vec3(1.0, 0.07, 0.1) * (0.25 + min(0.42, dot(c, vec3(0.5)))), edge * uHurt * 0.75);
  gl_FragColor = vec4(max(c, 0.0) * (1.0 - uFade), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb += (h1(gl_FragCoord.xy + fract(uT) * 61.0) - 0.5) / 190.0; // hides the steps in dark skies
}`);
  },
  size(w, h, msaa) { // in drawn pixels
    this.free(); const T = (a, b, o) => new THREE.WebGLRenderTarget(Math.max(2, a | 0), Math.max(2, b | 0), Object.assign({ type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }, o));
    this.rt = T(w, h, { depthBuffer: true, samples: msaa }); this.lv = []; for (let i = 0; i < this.N; i++) this.lv.push(T(w / (2 << i), h / (2 << i), SMALL_HDR)); this.none = this.none || new THREE.DataTexture(new Uint8Array(4), 1, 1); this.none.needsUpdate = true;
  },
  free() { if (this.rt) { this.rt.dispose(); this.lv.forEach(l => l.dispose()); } },
  pass(r, mat, from, to) { mat.uniforms.t.value = from.texture; mat.uniforms.p.value.set(1 / from.width, 1 / from.height); this.quad.material = mat; r.setRenderTarget(to); r.render(this.scene, this.cam); },
  render(r, world, cam, gun, gunCam, glow) {
    r.setRenderTarget(this.rt); r.autoClear = true; r.render(world, cam); r.autoClear = false; if (gun) { r.clearDepth(); U.uHand.value = 1; r.render(gun, gunCam); U.uHand.value = 0; }
    const L = this.lv, u = this.mLast.uniforms; if (glow) { this.pass(r, this.mBright, this.rt, L[0]); for (let i = 1; i < this.N; i++) this.pass(r, this.mDown, L[i - 1], L[i]); for (let i = this.N - 1; i > 0; i--) { this.mUp.uniforms.k.value = [0, 0.95, 0.9, 0.85, 0.8][i]; this.pass(r, this.mUp, L[i], L[i - 1]); } }
    u.tS.value = this.rt.texture; u.tB.value = glow ? L[0].texture : this.none; u.uPx.value.set(1 / this.rt.width, 1 / this.rt.height); this.quad.material = this.mLast; r.setRenderTarget(null); r.render(this.scene, this.cam); r.autoClear = true;
  },
};
const SMALL_HDR = { type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat }; // half the memory of the full format: enough for blurred light

/** One of every model this map's exams bring on: [how to make it, is it held in the hands]. For the warm-up. */
const stockList = () => {
  const P = 0x2b6fd6, one = k => [() => MODEL[k]()], L = ['vector', 'comet', 'titan'].map(k => [() => MODEL.car(k, P, 0x19e3ff)]).concat(['tank', 'boat', 'prop', 'jet', 'gunship', 'drone'].map(k => [() => MODEL[k](P)]), ['scrap', 'hauler'].map(k => [() => MODEL.raider(k)]), ['trooper', 'skitter', 'sentry', 'moth', 'ntank', 'njet', 'nboat', 'spire', 'golem', 'boss', 'relay'].map(one));
  if (MAP.field) L.push(...['gunpit', 'radar', 'fuel', 'parked', 'rack', 'frigate', 'divisor', 'lamp', 'origin', 'turret', 'barrier', 'asymptote', 'print'].map(one), ...STUFFS.map(k => [() => MODEL.cache(k)]), [() => MODEL.trooper(ALLY, 'cadet')], ...Object.keys(CELLS).map(k => [() => guardModel(CELLS[k])]), [() => redden(MODEL.gunship(0x5a1424))], [() => ({ g: new THREE.InstancedMesh(flameGeo(), glowMat(0xffa860, 1.5), 1) })]); else L.push(...['silo', 'core', 'target', 'popup'].map(one)); return L.concat([[() => gateModel('circle', 8, '#19e3ff')]], ARM_IDS.map(id => [() => MODEL.arm(id), true]));
};

const GFX = {
  ok: false, renderer: null, world: null, cam: null, gun: null, gunCam: null, w: 1, h: 1, pr: 1, hurt: 0, speed: 0, feed: 0, fade: 0, gunOn: false,
  init(glCanvas) {
    try { this.renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: false, depth: false, powerPreference: 'high-performance' }); } catch (e) { this.ok = false; }
    this.world = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(62, 16 / 9, 0.3, 9000); this.gun = new THREE.Scene(); this.gunCam = new THREE.PerspectiveCamera(52, 16 / 9, 0.02, 12);
    if (!this.renderer) return false;
    const r = this.renderer; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.12; r.shadowMap.enabled = !CHEAP; r.shadowMap.type = THREE.PCFShadowMap; r.info.autoReset = false; POST.init(); this.ok = true; glCanvas.addEventListener('webglcontextrestored', () => { if (!WORLD.skyK) return; WORLD.envs = {}; WORLD.pm = null; WORLD.setSky(WORLD.sky0); }); /* after a graphics card reset the mirrored skies are drawn again */
    // What you hold is lit on its own: a soft sky, a key light from the upper left and a rim of colour.
    this.gunHemi = new THREE.HemisphereLight(0x9ab4ff, 0x1a1c3a, 1.5); const k = this.gunKey = new THREE.DirectionalLight(0xdfe8ff, 2); k.position.set(-1, 2, 1.4); const rim = this.gunRim = new THREE.DirectionalLight(0xff5ad0, 1.2); rim.position.set(2, 0.4, -1); this.gunFlash = new THREE.PointLight(0xffc27a, 0, 5, 1.4); this.gun.add(this.gunHemi, k, rim, this.gunFlash);
    return true;
  },
  applySettings(g) { const key = g.preset || 'auto', v = GFX_PRESETS[key] || GFX_PRESETS.high; if (key !== GS.preset) { GS.dyn = key === 'auto' ? 0.85 : 1; GS.bloomOff = false; } Object.assign(GS, v, { preset: key, auto: key === 'auto' }); WORLD.detail = CHEAP ? 0.6 : GS.detail; if (this.ok) { this.renderer.shadowMap.enabled = !CHEAP && GS.shadow; if (WORLD.sun) WORLD.sun.castShadow = !CHEAP && GS.shadow; } this.resize(this.w, this.h); },
  resize(w, h) {
    this.w = w; this.h = h; if (!this.ok) return; const pr = this.pr = CHEAP ? 0.5 : Math.max(0.45, Math.min(devicePixelRatio || 1, GS.cap) * GS.res * (GS.auto ? GS.dyn : 1)), r = this.renderer;
    r.setPixelRatio(pr); r.setSize(w, h, false); for (const c of [this.cam, this.gunCam]) { c.aspect = w / h; c.updateProjectionMatrix(); } POST.size(Math.floor(w * pr), Math.floor(h * pr), CHEAP ? 0 : GS.msaa); FX.sizes(h * pr);
  },
  render(gun) {
    if (!this.ok) return; this.gunOn = gun; const u = POST.mLast.uniforms; u.uHurt.value = this.hurt * (WORLD.skyK && WORLD.skyK.day ? 0.62 : 1); u.uSpeed.value = CHEAP ? 0 : this.speed; u.uFeed.value = this.feed; u.uNV.value = NIGHT.gog; u.uNG.value = tune.goggles_gain; u.uFade.value = this.fade; u.uT.value = U.uTime.value % 100; { const k = WORLD.skyK || {}; u.uGlow.value = tune.bloom * (k.glow == null ? 1 : k.glow); u.uFringe.value = k.day ? 0 : 0.011; POST.mBright.uniforms.lo.value = k.lo || 0.62; this.renderer.toneMappingExposure = 1.12 * (k.expo || 1) * (WORLD.eye || 1); } u.uAA.value = CHEAP || GS.msaa ? 0 : 1; this.renderer.info.reset(); POST.render(this.renderer, this.world, this.cam, gun ? this.gun : null, this.gunCam, !CHEAP && GS.bloom && !GS.bloomOff);
  },
  /** What one picture costs the graphics card, in milliseconds: the last one is drawn again and waited for. */
  cost() {
    const gl = this.renderer.getContext(), px = this._px || (this._px = new Uint8Array(4)), done = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); this.renderer.setRenderTarget(null); done(); const t = performance.now(); this.render(this.gunOn); done(); return performance.now() - t;
  },
  /** AUTO's first guess, from what the picture behind the loading bar costs. */
  guess() { if (!this.ok || !GS.auto || CHEAP) return; const c = Math.min(this.cost(), this.cost()); GS.dyn = clamp(GS.dyn * Math.sqrt(tune.auto_first / Math.max(0.5, c)), 0.5, 1); this.resize(this.w, this.h); },
  // AUTO: once a second it looks at the frame rate. When that is low it measures what a picture costs. Only if drawing takes the time does the resolution go down a step, and at the lowest step the glow goes. A steady fast rate brings both back, but for a minute not past a step that was too much.
  autoTick(ms, playing) {
    if (!this.ok || !GS.auto || CHEAP) return; const a = this._a || (this._a = { ema: 16.7, t: 0, since: 0, slow: 0, skip: 0, rest: 0, top: 1, topT: 0 }); if (!playing || ms > 250) return; if (a.skip > 0) { a.skip--; return; }
    const s = ms / 1000, slow = 1000 / tune.auto_fps_low, fast = 1000 / tune.auto_fps_high, to = d => { GS.dyn = clamp(d, 0.5, 1); a.since = 0; a.skip = 2; this.resize(this.w, this.h); }; a.ema += (ms - a.ema) * 0.08; a.t += s; a.since += s; a.rest -= s; a.topT -= s; if (a.topT <= 0) a.top = 1; if (a.t < 1) return; a.t = 0;
    if (a.ema > slow) {
      if (a.rest > 0) return; const c = this.cost(), up = Math.min(1, GS.dyn + 0.1); a.skip = 2;
      if (c < a.ema * tune.auto_share) { a.rest = 8; a.slow = 0; if (GS.bloomOff) GS.bloomOff = false; else if (GS.dyn < 1 && c * Math.pow(up / GS.dyn, 2) < Math.min(fast, a.ema * tune.auto_share)) to(up); } // something else sets the pace, and a blurry picture would come no faster
      else if (GS.dyn > 0.51) { a.top = GS.dyn - 0.05; a.topT = 60; to(GS.dyn - (a.ema > slow * 1.5 ? 0.15 : 0.08)); }
      else { a.rest = 2; if (++a.slow >= 3 && !GS.bloomOff) { GS.bloomOff = true; a.topT = 60; } }
    } else { a.slow = 0; if (a.ema >= fast || a.since < 6) return; if (GS.bloomOff) { if (a.topT <= 0) { GS.bloomOff = false; a.since = 3; } } else if (GS.dyn < a.top - 0.01) { to(Math.min(a.top, GS.dyn + 0.05)); a.since = 3; } }
  },
  /**
   * Readies what play will bring on, while the loading picture is still up: one of every model and weapon, and every effect that is hidden now, is drawn once, very small. Otherwise the first of each would stop the picture while the graphics card gets ready for it.
   * A generator: each yield is how far along it is, 0 to 1. patient: it may come back later, so that the card can work on many things at once.
   */
  *warm(patient) {
    if (!this.ok || CHEAP) return; const r = this.renderer, A = new THREE.Group(), B = new THREE.Group(), L = stockList(), small = new THREE.WebGLRenderTarget(64, 36, { type: THREE.HalfFloatType, samples: GS.msaa }); this.world.add(A); this.gun.add(B);
    for (let i = 0; i < L.length; i++) { const M = L[i][0](); (L[i][1] ? B : A).add(M.g); yield 0.5 * i / L.length; }
    r.setRenderTarget(small); r.compile(this.world, this.cam); r.compile(this.gun, this.gunCam); r.setRenderTarget(null); for (const t = performance.now(); patient && performance.now() - t < 6000 && r.info.programs.some(p => !p.isReady());) yield 0.55;
    for (const [scene, cam, own] of [[this.world, this.cam, A], [this.gun, this.gunCam, B]]) {
      const was = [], todo = [], seen = new Set(), geo = new Map();
      const walk = (o, up, mine) => { // everything takes part, seen or not: all of the stock, and of the rest one thing of each kind
        const on = up && o.visible, m = o.material, g = o.geometry; was.push([o, o.visible, o.frustumCulled, o.layers.mask, o.count, o.near]);
        if (o.isLight) o.visible = on; else { o.visible = true; o.frustumCulled = false; if (o.isInstancedMesh && !o.count) o.count = 1; if (o.near === 0) o.near = 1; }
        if (m && g) { o.layers.mask = 0; if (!geo.has(g)) { geo.set(g, [g.instanceCount, g.drawRange.count]); if (g.instanceCount === 0) g.instanceCount = 1; if (g.drawRange.count === 0) g.drawRange.count = 3; } const q = r.properties.get(m).currentProgram, key = [q ? q.id : m.uuid, o.type, !!o.instanceColor, o.castShadow, o.receiveShadow, m.map ? m.map.uuid : 0, Object.keys(g.attributes).join()].join(); if (mine || !seen.has(key)) { seen.add(key); todo.push(o); } }
        for (const c of o.children) walk(c, on, mine || c === own);
      };
      try { walk(scene, true, false); for (let i = 0; i < todo.length; i += 24) { const now = todo.slice(i, i + 24); for (const o of now) o.layers.mask = 1; r.setRenderTarget(small); r.render(scene, cam); r.setRenderTarget(null); for (const o of now) o.layers.mask = 0; yield (scene === this.world ? 0.6 : 0.9) + 0.3 * i / todo.length * (scene === this.world ? 1 : 0.3); } }
      finally { for (const [o, v, f, k, n, c] of was) { o.visible = v; o.frustumCulled = f; o.layers.mask = k; if (n !== undefined) o.count = n; if (c !== undefined) o.near = c; } for (const [g, [n, d]] of geo) { if (n !== undefined) g.instanceCount = n; g.drawRange.count = d; } }
    }
    A.visible = B.visible = false; small.dispose(); /* the stock stays, unseen: what the card has readied is kept for as long as somebody uses it */
  },
  /** Where a point of the world lands on the HUD canvas: { x, y, front, d }. */
  screen(x, y, z, out) { const v = _sv.set(x, y, z).applyMatrix4(this.cam.matrixWorldInverse), d = -v.z; out = out || {}; v.applyMatrix4(this.cam.projectionMatrix); out.front = d > 0.05; out.d = d; out.x = (v.x * 0.5 + 0.5) * W; out.y = (0.5 - v.y * 0.5) * H; return out; },
};
const _sv = new THREE.Vector3();
