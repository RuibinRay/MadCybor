// PROTOTYPE - NOT FOR PRODUCTION
// Question: Is learning five very different vehicles through graded exams in one big neon world, then fighting on foot, fun for a whole rank?
// Date: 2026-12-26
// What your hands and a weapon's moving parts do: recoil on springs, bolts, pumps, drums and discs, the steps of a
// reload, the flash at the muzzle and the empty cases. All of it is only to be looked at: the rules are in foot.js.
'use strict';

/** How each weapon moves. act: the seconds its bolt or pump waits after a shot, and takes. shell: radius, length and colour of the empty case.
 *  hand: where the left hand takes hold, from the magazine's own place. pull: which way the magazine leaves. knob: where the hand goes to work the bolt. */
const FEEL = {
  iterator: { act: [0, 0.08], shell: [0.0042, 0.026, 0xc09a50], hand: [0, 0.006, 0.004], knob: [0.062, 0.032, 0.176], flash: 0.2 },
  divider: { act: [0.2, 0.36], shell: [0.0094, 0.05, 0xa83426], late: 0.3, hand: [0, 0.02, 0], flash: 0.34 },
  tangent: { act: [0.2, 0.44], shell: [0.0062, 0.052, 0xc09a50], late: 0.36, hand: [0, 0.012, 0], knob: [0.072, 0.0, 0.1], flash: 0.38 },
  factorial: { act: [0.05, 0.2], hand: [0.098, 0.036, 0], pull: [1, 0, 0], flash: 0.26 },
  limit: { act: [0, 0.1], shell: [0.0046, 0.018, 0xc09a50], hand: [0, 0.006, 0], flash: 0.07, lift: 0.075, nose: 0.34 },
  sine: { act: [0, 0.07], hand: [0, 0.012, 0], flash: 0 },
  chain: { act: [0, 0.3], hand: [0, 0.012, 0], flash: 0.16 },
  disc: { act: [0.1, 0.24], hand: [0.112, 0.056, 0], pull: [0.8, 0.5, 0], flash: 0 },
};
/** The way through places in time, L = [[t, x, y, ...], ...], eased between each two of them. */
function waypath(L, t, out) { let i = 0; while (i < L.length - 2 && t > L[i + 1][0]) i++; const a = L[i], b = L[i + 1], k = smooth(a[0], b[0], t); for (let j = 1; j < a.length; j++) out[j - 1] = a[j] + (b[j] - a[j]) * k; return out; }

let _starT = null, _tongueT = null, _flashG = null;
/** The flash at a muzzle: a ragged star seen from behind, and a tongue of fire along the barrel. */
const starTex = () => _starT || (_starT = canvasTex(128, 128, (g, w) => {
  const c = w / 2, r = mulberry(77); g.translate(c, c); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + (r() - 0.5) * 0.5, l = c * (0.5 + 0.48 * r()), b = 0.1 + 0.12 * r(), q = g.createLinearGradient(0, 0, Math.cos(a) * l, Math.sin(a) * l); q.addColorStop(0, 'rgba(255,255,255,0.9)'); q.addColorStop(0.35, 'rgba(255,255,255,0.4)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(Math.cos(a - b * 3) * l * 0.2, Math.sin(a - b * 3) * l * 0.2); g.lineTo(Math.cos(a) * l, Math.sin(a) * l); g.lineTo(Math.cos(a + b * 3) * l * 0.2, Math.sin(a + b * 3) * l * 0.2); g.fill(); }
  const q = g.createRadialGradient(0, 0, 0, 0, 0, c * 0.6); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.3, 'rgba(255,255,255,0.5)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(-c, -c, w, w);
}, { clamp: true }));
const tongueTex = () => _tongueT || (_tongueT = canvasTex(128, 64, (g, w, h) => { const d = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = x / (w - 1), v = Math.abs(y / (h - 1) - 0.5) * 2, half = 0.16 + 0.62 * Math.sin(Math.PI * Math.pow(u, 0.6)) * (1 - 0.4 * u), a = smooth(half, half * 0.15, v) * smooth(1, 0.35, u) * smooth(0, 0.05, u), o = (y * w + x) * 4; d.data[o] = d.data[o + 1] = d.data[o + 2] = 255; d.data[o + 3] = 255 * a; } g.putImageData(d, 0, 0); }, { clamp: true }));
/** Puts a flash at the muzzle of a weapon model. It stays unseen until a shot. */
function flashOn(M, color) {
  if (!_flashG) { const a = new THREE.PlaneGeometry(1, 1), b = new THREE.PlaneGeometry(1.7, 0.62); a.rotateY(Math.PI); b.translate(0.85, 0, 0); b.rotateY(-Math.PI / 2); a.userData.shared = b.userData.shared = true; _flashG = [a, b]; }
  const g = grp(M.body, ...M.muzzle), mat = t => { const m = new THREE.MeshBasicMaterial({ map: t, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }); return m; }, s = new THREE.Mesh(_flashG[0], mat(starTex())), m = mat(tongueTex()); g.add(s); for (let i = 0; i < 2; i++) { const o = new THREE.Mesh(_flashG[1], m); o.rotation.z = i * Math.PI / 2; g.add(o); } g.traverse(o => { o.frustumCulled = false; o.renderOrder = 5; }); g.visible = false; g.userData.c = new THREE.Color(color); return g;
}

/** Empty cases, in the scene of what you hold: x to the right, y up, z towards you. */
const CASES = {
  N: 18, L: [], o: null, i: 0,
  make() { const g = new THREE.CylinderGeometry(1, 1, 1, 9, 1); g.userData.shared = true; const o = this.o = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ metalness: 0.85, roughness: 0.34 }), this.N); o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.N * 3).fill(1), 3); o.frustumCulled = false; o.count = 0; this.L = Array.from({ length: this.N }, () => ({ t: 0 })); GFX.gun.add(o); },
  throw(p, S) { if (!GFX.gun) return; if (!this.o) this.make(); const c = this.L[this.i = (this.i + 1) % this.N]; Object.assign(c, { t: 0.75, x: p.x, y: p.y, z: p.z, vx: 0.9 + vr() * 0.7, vy: 1.5 + vr() * 0.7, vz: 0.35 + vr() * 0.5, a: vr() * TAU, b: vr() * TAU, w: 14 + vr() * 16, r: S[0], l: S[1], c: S[2] }); },
  move(dt) {
    if (!this.o) return; let n = 0; for (const c of this.L) { if (c.t <= 0) continue; c.t -= dt; if (c.t <= 0) continue; c.vy -= 9.8 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.a += c.w * dt; c.b += c.w * 0.4 * dt; _hm.compose(_hp.set(c.x, c.y, c.z), _hq.setFromEuler(_he.set(c.a, c.b, 1.2)), _hs.set(c.r, c.l, c.r)); this.o.setMatrixAt(n, _hm); this.o.setColorAt(n, _hc.set(c.c)); n++; }
    this.o.count = n; this.o.visible = n > 0; if (n) this.o.instanceMatrix.needsUpdate = this.o.instanceColor.needsUpdate = true;
  },
};
const _hm = new THREE.Matrix4(), _hp = new THREE.Vector3(), _hq = new THREE.Quaternion(), _he = new THREE.Euler(), _hs = new THREE.Vector3(), _hc = new THREE.Color(), _ht = [0, 0, 0], _hl = [0, 0, 0], _hw = [0, 0, 0, 0, 0, 0], _hw3 = new THREE.Vector3(), _hz = new THREE.Vector3(0, 0, -1), _hone = new THREE.Quaternion();

Object.assign(Foot.prototype, {
  /** The weapon in front of you: sway, recoil, reload, sights. */
  animate(a, dt) {
    this.figure(a, dt); if (this !== GAME.you || !this.rig) { if (this.rig) this.rig.visible = false; return; }
    const K = this.arm, id = this.cur, M = this.arms[id], F = FEEL[id], P = M.P, m = M.meta, am = this.ammo[id], hide = K.scope && this.adsK > 0.85, back = VIEW.back > 0.3 && this.apart, H = this.H || (this.H = { x: [0, 0, 0, 0, 0], v: [0, 0, 0, 0, 0], fired: this.fired, since: 9, t: 0, load: 0, turn: 0, turnTo: 0, spin: 4, heat: 0, flash: 0, out: true });
    this.rig.visible = !hide && !back && this.on; for (const k in this.arms) this.arms[k].g.visible = k === id; H.t += dt; H.since += dt; this.seizing();
    // A shot pushes the springs; each part then finds its own way back.
    if (this.fired !== H.fired) { H.fired = this.fired; this.jolt(K, F, H, M); }
    for (let left = Math.min(dt, 0.1); left > 1e-6;) { const h = Math.min(left, 1 / 240); left -= h; for (let i = 0; i < 5; i++) { H.v[i] -= (tune.recoil_spring * H.x[i] + tune.recoil_damp * H.v[i]) * h; H.x[i] += H.v[i] * h; } }
    const k = this.adsK * this.adsK * (3 - 2 * this.adsK), ph = lerp(this.pph, this.ph, a), sp = clamp(Math.hypot(this.v.x, this.v.z) / 9, 0, 1), bob = (1 - k * 0.85) * sp, t = this.loadT > 0 ? clamp(1 - this.loadT / K.load, 0, 1) : 0, sw = this.swapT > 0 ? this.swapT / 0.42 : 0, w = sw * sw * (3 - 2 * sw), calm = 1 - 0.75 * k;
    this.runK = damp(this.runK || 0, this.run && this.fireT <= 0 && this.loadT <= 0 && this.nadeT < 0.3 ? 1 : 0, 9, dt); this.sway[0] = damp(this.sway[0], clamp(-CT.lx * 1.4, -0.05, 0.05), 9, dt); this.sway[1] = damp(this.sway[1], clamp(CT.ly * 1.4, -0.05, 0.05), 9, dt); H.low = damp(H.low || 0, this.slideT > 0 ? 1 : this.low ? 0.3 : 0, 9, dt);
    const r = this.reloading(M, F, H, t, dt), run = this.runK, step = ph * Math.PI / 2.3, still = (1 - sp) * calm, gx = this.sway[0] * calm, gy = this.sway[1] * calm;
    const x = lerp(K.hip[0], 0, k) + gx + Math.sin(step) * 0.012 * bob - run * 0.02 - r * tune.reload_lift * 0.8, y = lerp(K.hip[1], -M.sight[1], k) + gy - Math.abs(Math.cos(step)) * 0.013 * bob + Math.sin(H.t * 1.5) * 0.0011 * still - w * 0.28 + r * (tune.reload_lift + (F.lift || 0)) - run * 0.035 + H.x[1] - H.low * 0.012 * (1 - k), z = lerp(K.hip[2], -K.eye, k) + H.x[0] + r * 0.03;
    const g = M.g; g.position.set(-x, y, -z); g.rotation.set(H.x[2] + w * 0.8 - r * (tune.reload_nose + (F.nose || 0)) + run * 0.16 + this.lean + gy * 1.3 + Math.sin(H.t * 1.1 + 1) * 0.0022 * still, H.x[3] + r * 0.22 + run * tune.sprint_turn - gx * 1.1, H.x[4] + r * tune.reload_tilt - run * 0.28 + gx * 1.6 + H.low * 0.24 * (1 - k) - w * 0.3 + Math.sin(step) * 0.02 * bob, 'YXZ');
    this.workings(K, F, H, M, dt); if (M.count) M.count(am.m, K.mag); CASES.move(dt);
    // The flash: a star of fire for three pictures, and light on the weapon and the hands.
    H.flash = Math.max(0, H.flash - dt); const f = GFX.gunFlash, L = M.fire; if (f) { f.intensity = H.flash > 0 ? (K.hush ? 1.5 : 7) : 0; f.color.set(K.fx || K.c); f.position.set(x, y + 0.05, z - 0.9); } if (L) { L.visible = H.flash > 0 && !hide; if (L.visible) { const k = 3.2 * (1 - 0.72 * NIGHT.k); /* in the dark the same fire would glow into a ball */ for (const o of L.children) o.material.color.copy(L.userData.c).multiplyScalar(k); } }
  },
  /** One shot, as the weapon feels it. */
  jolt(K, F, H, M) {
    const j = Math.pow(clamp(K.kick / 0.05, 0.004, 1.2), 0.6), aim = 1 - 0.6 * this.adsK; H.v[0] += j * tune.recoil_back * (1 - 0.35 * this.adsK); H.v[1] -= j * 0.12 * aim; H.v[2] -= j * tune.recoil_rise * aim; H.v[3] += (vr() - 0.5) * j * tune.recoil_side * aim; H.v[4] += (vr() - 0.5) * j * tune.recoil_side * 2 * aim;
    H.since = 0; H.out = false; H.pumped = false; H.turnTo += TAU / 6; H.spin = 46; H.heat = 1; if (!F.flash) return; if (!M.fire) M.fire = flashOn(M, K.fx || K.c); H.flash = 0.045; M.fire.rotation.z = vr() * TAU; M.fire.scale.setScalar(F.flash * tune.flash_size * (0.75 + 0.5 * vr()) * (this.adsK > 0.5 ? 0.7 : 1));
  },
  /** Bolt, pump, drum, disc, links and light. A bolt stays back when the last round is gone. */
  workings(K, F, H, M, dt) {
    const P = M.P, m = M.meta, q = clamp((H.since - F.act[0]) / F.act[1], 0, 1), go = q > 0 && q < 1 ? Math.sin(Math.PI * Math.pow(q, 0.62)) : 0, empty = this.ammo[this.cur].m <= 0 && H.since > F.act[0] + F.act[1] * 0.3; let b = Math.max(go, H.bolt);
    if (P.bolt) { if (empty && this.loadT <= 0 || H.dry) b = Math.max(b, 1); P.bolt.position.z = -m.stroke * b; }
    if (P.pump) { P.pump.position.z = -m.stroke * b; if (M.held === 'hold') M.left.position.z -= m.stroke * b; if (!H.pumped && H.since > F.act[0] && H.since < 1) { H.pumped = true; sfx('pump'); } M.g.rotation.x += b * 0.045; M.g.position.y -= b * 0.008; }
    if (!H.out && F.shell && H.since >= (F.late || 0)) { H.out = true; if (this.rig.visible) { M.g.updateWorldMatrix(true, false); CASES.throw(M.g.localToWorld(_hp.set(-0.022, 0.034, (m.mag || [0, 0, 0.12])[2] - 0.02)), F.shell); } }
    if (P.drum) { H.turn = damp(H.turn, H.turnTo, 15, dt); P.drum.rotation.z = -H.turn; } if (P.disc) { H.spin = damp(H.spin, 5, 1.6, dt); H.ang = (H.ang || 0) + H.spin * dt; P.disc.rotation.y = H.ang; const u = clamp((H.since - F.act[0]) / F.act[1], 0, 1); P.disc.visible = H.since > F.act[0] && this.ammo[this.cur].m > 0; P.disc.position.y = 0.024 * (1 - u) * (1 - u); }
    if (P.links) P.links.position.z = -0.089 * (1 - smooth(0, 0.3, H.since)); if (P.core || P.links) { H.heat = damp(H.heat, 0, 7, dt); M.us[0].uGlowK.value = 1 + H.heat * 1.6; if (P.core) { const s = 1 + H.heat * 0.5; P.core.scale.set(s, s, 1); P.core.position.y = m.muzzle[1] * (1 - s); } }
  },
  /** Where the left hand and the magazine are, t from 0 to 1 of a reload. Returns how far the weapon is held up to it. */
  reloading(M, F, H, t, dt) {
    const m = M.meta, P = M.P, L = M.left, at = L.userData.at, home = m.hold ? 'hold' : m.fist ? 'fist' : 'cup', mag = P.mag || P.drum, base = mag.userData.at, dry = this.ammo[this.cur].m <= 0, was = H.load; H.load = t; H.bolt = 0; H.dry = false; L.rotation.set(0, 0, 0); mag.position.set(base[0], base[1], base[2]); mag.rotation.x = 0;
    if (t <= 0) { M.pose(home); L.position.set(at[0], at[1], at[2]); if (this.nadeT > 0) this.lobbing(M, L, at, 1 - this.nadeT / 0.8); else if (H.threw) this.reachTo(M, L, 0, 0, 0, 0); H.threw = this.nadeT > 0; return 0; }
    if (H.threw) { H.threw = false; for (const q in L.userData.pose) { const s = L.userData.pose[q].userData.sleeve; s.quaternion.identity(); s.scale.z = 1; } if (M.gren) M.gren.visible = false; }
    const pull = F.pull || m.pull || [0, -1, 0], off = smooth(0.2, 0.34, t) - smooth(0.44, 0.6, t), fall = off * off * 0.34, d = off * 0.13, mx = pull[0] * d, my = pull[1] * d - fall, mz = pull[2] * d, h = [m.mag[0] + F.hand[0], m.mag[1] + F.hand[1], m.mag[2] + F.hand[2]], knob = dry && F.knob;
    if (P.drum) mag.position.set(base[0] + mx, base[1] + my, base[2] + mz); else mag.position.set(mx, my, mz); mag.rotation.x = off * 0.35; mag.visible = !(t > 0.36 && t < 0.42);
    // The left hand: to the magazine, away with it, back with a full one, a slap, and to the bolt when the weapon was empty.
    const w1 = [[0, ...at], [0.07, at[0] + 0.03, (at[1] + h[1]) / 2 - 0.05, (at[2] + h[2]) / 2], [0.16, ...h], [0.6, ...h], [0.64, h[0], h[1] - 0.03, h[2]]];
    if (knob) w1.push([0.73, ...knob], [0.76, ...knob], [0.81, knob[0], knob[1], knob[2] - m.stroke], [0.85, knob[0] + 0.02, knob[1], knob[2] - m.stroke - 0.01], [1, ...at]); else w1.push([0.76, at[0] + 0.02, at[1] - 0.05, (at[2] + h[2]) / 2], [m.pump && dry ? 0.84 : 0.9, ...at], [1, ...at]);
    waypath(w1, t, _hl); L.position.set(_hl[0] + mx, _hl[1] + my, _hl[2] + mz); M.pose(t > 0.075 && t < (knob ? 0.93 : 0.77) ? 'fist' : home);
    if (knob) { H.bolt = smooth(0.76, 0.81, t) * (t < 0.83 ? 1 : 0); H.dry = t < 0.76; } else if (P.bolt && dry) H.dry = t < 0.8; if (m.pump && dry) H.bolt = Math.sin(Math.PI * clamp((t - 0.85) / 0.13, 0, 1));
    const past = q => was < q && t >= q; if (past(0.2)) { sfx('magout'); H.v[1] -= 0.12; } if (past(0.59)) { sfx('magin'); H.v[1] += 0.3; H.v[2] -= 0.7; H.v[4] += 0.5; } if (dry && (P.bolt || m.pump) && past(m.pump ? 0.86 : knob ? 0.82 : 0.8)) { sfx(m.pump ? 'pump' : 'bolt'); H.v[0] -= 0.35; H.v[2] += 0.5; }
    return smooth(0, 0.14, t) * (1 - smooth(0.82, 1, t));
  },
  /** The left hand throws: it goes back with the grenade, swings up and forward, lets go when tune.throw_wait is over, and comes home. The arm always runs to an elbow below the edge of your sight. */
  lobbing(M, L, at, t) {
    const go = tune.throw_wait / 0.8; M.pose(t < 0.74 ? 'fist' : L.userData.pose.hold ? 'hold' : L.userData.pose.cup ? 'cup' : 'fist'); if (!M.gren) { M.gren = new THREE.Mesh(forge('shot:gren1', k => FLYERS.gren(k, '#19e3ff')), SHOT.bodies.gren1.material); M.gren.frustumCulled = false; M.gren.position.set(0, 0.012, 0.012); M.gren.rotation.set(-1.1, 0, 0.5); L.add(M.gren); } M.gren.visible = !!this.nadeUp && t < go + 0.03;
    waypath([[0, ...at], [go * 0.5, 0.34, -0.06, 0.12], [go, 0.2, 0.17, 0.5], [go + 0.12, 0.1, 0.03, 0.6], [go + 0.3, 0.12, -0.24, 0.42], [0.74, 0.08, -0.26, 0.3], [0.96, ...at], [1, ...at]], t, _hl); L.position.set(_hl[0], _hl[1], _hl[2]);
    const cock = smooth(0, go * 0.6, t) * (1 - smooth(go * 0.7, go + 0.1, t)), over = smooth(go * 0.7, go + 0.12, t) * (1 - smooth(go + 0.2, 0.74, t)); L.rotation.set(-1.0 * cock + 0.7 * over, 0, -0.35 * cock); this.reachTo(M, L, 0.34, -0.5, -0.06, smooth(0, go * 0.4, t) * (1 - smooth(0.72, 0.96, t)));
  },
  /** Both hands, while they switch a guard off: up from below, a firm hold, one turn, and away. The right one is the left one in a mirror. */
  seizing() {
    let A = this.paws; const on = this.busyT > 0; if (!A) { if (!on) return; const S = this.arms.iterator.skin, w = window.WARKIT.hands.meta.fist, put = (p, to) => { const o = new THREE.Mesh(warGeo('hands', p), S); o.frustumCulled = false; to.add(o); }; A = this.paws = { g: grp(this.rig), M: { held: 'fist' } }; A.L = [1, -1].map(s => { const m = grp(A.g); m.scale.x = s; const L = grp(m), q = grp(L, ...w[0].map((v, i) => v + w[1][i] * 0.052)); put('fist', L); put('sleeve', q); L.userData.pose = { fist: { userData: { sleeve: q } } }; return L; }); }
    A.g.visible = on; if (!on) return; const t = clamp(1 - this.busyT / tune.takedown_time, 0, 1), k = smooth(0, 0.24, t) * (1 - smooth(0.88, 1, t)), turn = smooth(0.5, 0.68, t), jerk = Math.sin(t * 46) * 0.006 * smooth(0.2, 0.3, t) * (1 - turn);
    A.L.forEach((L, i) => { const s = i ? -1 : 1; L.position.set(lerp(0.34, 0.088, k) + jerk * s - turn * 0.02 * s, lerp(-0.5, -0.035, k) + turn * 0.04 * s, lerp(0.16, 0.62, k) + turn * 0.06 * s); L.rotation.set(-0.55 * k - turn * 0.2, 0.5 * k + turn * 0.4 * s, 0.3 * k - turn * 0.25 * s); this.reachTo(A.M, L, 0.4, -0.62, 0.02, 1); });
  },
  /** Turns the sleeve of the left hand towards an elbow at (x, y, z) in the weapon's own measure, and makes it as long as that needs. k: 0 leaves it as it was modelled. */
  reachTo(M, L, x, y, z, k) {
    const s = L.userData.pose[M.held].userData.sleeve; if (k <= 0) { s.quaternion.identity(); s.scale.z = 1; return; } _hq.setFromEuler(L.rotation); _hp.copy(s.position).applyQuaternion(_hq).add(L.position); _hw3.set(x, y, z).sub(_hp); const l = _hw3.length(); _hw3.divideScalar(l).applyQuaternion(_hq.invert()); s.quaternion.setFromUnitVectors(_hz, _hw3); s.quaternion.slerp(_hone, 1 - k); s.scale.z = lerp(1, Math.max(1, l / 0.45), k);
  },
  /** Where a shot leaves, in the world: the place that looks as if it were the muzzle you see. */
  muzzle(out) {
    const e = VIEW.at, d = VIEW.dir, s = Math.sin(VIEW.yaw), c = Math.cos(VIEW.yaw); if (VIEW.back > 0.3 && this.body && this.body.g.visible && this.body.gunEnd) return this.body.gunEnd(out); if (VIEW.back > 0.3 && this.apart) return out.set(this.p.x + d.x * 0.95 - c * 0.14, this.p.y + this.h - 0.24 + d.y * 0.95, this.p.z + d.z * 0.95 + s * 0.14);
    const M = this.arms[this.cur]; let X = 0.12, Y = -0.1, D = 0.9; if (M) { const q = _hp.set(M.muzzle[0], M.muzzle[1], M.muzzle[2]).applyEuler(M.g.rotation).add(M.g.position), k = Math.tan(GFX.cam.fov * DEG / 2) / Math.tan(GFX.gunCam.fov * DEG / 2); D = Math.max(0.3, q.z); X = -q.x * k; Y = q.y * k; } const u = Math.cos(VIEW.pitch);
    return out.set(e.x + d.x * D - c * X - s * d.y * Y, e.y + d.y * D + u * Y, e.z + d.z * D + s * X - c * d.y * Y);
  },
});
