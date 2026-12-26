// PROTOTYPE - NOT FOR PRODUCTION
// Question: Is learning five very different vehicles through graded exams in one big neon world, then fighting on foot, fun for a whole rank?
// Date: 2026-12-24
// The machines you drive and fly, everything that is fired, and the camera that follows. All arcade: the
// numbers come from config.js and are picked for play. Yaw 0 faces +z; a machine's own +x is its left.
'use strict';

const _s1 = new THREE.Vector3(), _s2 = new THREE.Vector3(), _s3 = new THREE.Vector3(), _s4 = new THREE.Vector3(), _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e1 = new THREE.Euler(0, 0, 0, 'YXZ');
/** The direction a yaw and a pitch (up is positive) look in. */
const dirOf = (yaw, pitch, out) => { const c = Math.cos(pitch); return out.set(Math.sin(yaw) * c, Math.sin(pitch), Math.cos(yaw) * c); };
/** A pose from yaw, pitch (nose up) and roll (right side down). */
const setPose = (q, yaw, pitch, roll) => q.setFromEuler(_e1.set(-pitch, yaw, roll, 'YXZ'));

// What the player is asking for this step. ui.js fills it from keys, mouse, controller or touch.
const CT = { mx: 0, my: 0, lx: 0, ly: 0, fire: false, alt: false, altP: false, boost: false, jump: false, jumpP: false, down: false, use: false, drone: false, reload: false, flare: false, cam: false, msl: false, rad: false, nv: false, slot: 0, wheel: 0, soft: 0 };
const UP = { engine: 0, armour: 0, guns: 0, seek: 0, radar: 0 }; // levels bought in the lab
const upK = { engine: () => 1 + tune.up_engine * UP.engine, armour: () => 1 + tune.up_armour * UP.armour, guns: () => 1 + tune.up_guns * UP.guns, seek: () => 1 + tune.up_seek * UP.seek };

// ---- What meets what --------------------------------------------------------------------------------------
/** How far along a to b (0 to 1) a point first touches a ball, or -1. */
function sweepBall(ax, ay, az, bx, by, bz, cx, cy, cz, r) {
  const dx = bx - ax, dy = by - ay, dz = bz - az, px = ax - cx, py = ay - cy, pz = az - cz, c = px * px + py * py + pz * pz - r * r; if (c <= 0) return 0;
  const a = dx * dx + dy * dy + dz * dz, b = px * dx + py * dy + pz * dz; if (a < 1e-9 || b >= 0) return -1; const q = b * b - a * c; if (q < 0) return -1; const t = (-b - Math.sqrt(q)) / a; return t <= 1 ? t : -1;
}
/** The same for an upright capsule: round, from y0 to y1. */
function sweepCap(ax, ay, az, bx, by, bz, cx, y0, y1, cz, r) {
  const dx = bx - ax, dz = bz - az, px = ax - cx, pz = az - cz, c = px * px + pz * pz - r * r, a = dx * dx + dz * dz, b = px * dx + pz * dz; let s = -1;
  if (c <= 0) s = 0; else if (a > 1e-9 && b < 0) { const q = b * b - a * c; if (q >= 0) s = (-b - Math.sqrt(q)) / a; }
  if (s >= 0 && s <= 1) { const y = ay + (by - ay) * s; if (y >= y0 && y <= y1) return s; }
  const h = sweepBall(ax, ay, az, bx, by, bz, cx, y0, cz, r), k = sweepBall(ax, ay, az, bx, by, bz, cx, y1, cz, r); return h < 0 ? k : k < 0 ? h : Math.min(h, k);
}

/** Anything that can be hit. Its middle line runs from h0 to h1 above its place. */
class Unit {
  constructor(kind, M, o) {
    this.kind = kind; this.M = M; this.side = o.side || 'foe'; this.name = o.name || kind.toUpperCase(); this.on = true; this.t = 0; this.flash = 0; this.dying = 0; this.safe = false; this.flareT = 0; this.part = null; this.big = o.big || 0;
    this.p = new THREE.Vector3(o.x || 0, o.y || 0, o.z || 0); this.pp = this.p.clone(); this.v = new THREE.Vector3(); this.yaw = o.yaw || 0; this.q = new THREE.Quaternion().setFromAxisAngle(_up, this.yaw); this.pq = this.q.clone();
    this.hp = this.max = o.hp || 100; this.r = o.r || 1; this.h0 = o.h0 || 0; this.h1 = o.h1 || 0; if (M && GFX.world) GFX.world.add(M.g); if (M) this.draw(1);
  }
  get my() { return this.p.y + (this.h0 + this.h1) / 2; }
  keep() { this.pp.copy(this.p); this.pq.copy(this.q); }
  sweep(ax, ay, az, bx, by, bz, pad) { return sweepCap(ax, ay, az, bx, by, bz, this.p.x, this.p.y + this.h0, this.p.y + this.h1, this.p.z, this.r + pad); }
  step() {}
  draw(a) { const g = this.M.g; g.position.lerpVectors(this.pp, this.p, a); g.quaternion.slerpQuaternions(this.pq, this.q, a); }
  /** Puts it somewhere else at once, with nothing drawn in between. */
  put(x, y, z, yaw) { this.p.set(x, y, z); this.v.set(0, 0, 0); if (yaw != null) { this.yaw = yaw; this.q.setFromAxisAngle(_up, yaw); } this.keep(); return this; }
  /** Returns how much it really lost: never more than it had. */
  hurt(n, o) { if (!this.on || this.safe || n <= 0) return 0; const had = this.hp; this.hp -= n; this.flash = Math.max(this.flash, this.side === 'you' || this.big > 4 ? Math.min(1, 0.2 + n / this.max * 9) : 1); if (this.hp < 1) { this.hp = 0; this.die(o || {}); } /* less than one whole point is nothing */ return Math.min(n, had); }
  die() { if (!this.on) return; this.on = false; this.dying = 0.5; const c = this.side === 'you' ? FXC.cyan : FXC.red, s = (this.r < 1 ? 1.1 : 3) + this.r * 1.9 + this.big; /* a small enemy bursts small, or it hides the next one */ FX.blast(this.p.x, this.my, this.p.z, s, c); FX.shatter(this.p.x, this.p.y + this.h0, this.p.z, this.r * 0.9 + this.big * 0.4, c); sfx(s > 9 ? 'boomBig' : 'boom', this.p.x, this.my, this.p.z); GAME.jolt(this.p.x, this.p.y, this.p.z, s * 0.07); if (AIR.ready && this.r >= 1.3 && !this.thing) AIR.wreck(this); }
  /** A point given on the machine itself, as it stands in the world. */
  spot(x, y, z, out) { return out.set(x, y, z).applyQuaternion(this.q).add(this.p); }
}

/** The first unit along a ray that is not on this side: { t, u }. */
const RU = { t: 0, u: null };
function rayUnits(ox, oy, oz, dx, dy, dz, max, side, pad) {
  RU.t = max; RU.u = null; const bx = ox + dx * max, by = oy + dy * max, bz = oz + dz * max;
  for (const u of GAME.units) { if (!u.on || u.side === side || u.side === 'none') continue; const k = u.sweep(ox, oy, oz, bx, by, bz, pad || 0); if (k >= 0 && k * max < RU.t) { RU.t = k * max; RU.u = u; RU.part = u.part; } } return RU;
}
/** The enemy closest to a line of sight, within a cone (radians): what a gun leans towards. `per` makes distance count too (radians a kilometre), and `keep` is the one already being chased, which is not dropped lightly. */
function nearest(ox, oy, oz, dx, dy, dz, cone, range, test, per = 0, keep = null) {
  let best = null, s = Infinity; const k = Math.cos(cone); for (const u of GAME.units) { if (!u.on || u.side !== 'foe' || u.hidden) continue; const x = u.p.x - ox, y = u.my - oy, z = u.p.z - oz, d = Math.hypot(x, y, z); if (d > range || d < 1) continue; const c = (x * dx + y * dy + z * dz) / d; if (c <= k || test && !test(u)) continue; const q = Math.acos(Math.min(1, c)) + per * d / 1000 - (u === keep ? 0.12 : 0) - (u.goal ? 0.07 : 0); /* goal: what the step asks for comes first */ if (q < s) { s = q; best = u; } } return best;
}

// ---- Shots ---------------------------------------------------------------------------------------------------------
const FLARES = [];
const SHOT = {
  N: 260, L: [], h: 0, o: null,
  init(world) {
    for (let i = 0; i < this.N; i++) this.L.push({ on: false }); const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0, -0.5);
    const o = this.o = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), this.N); o.frustumCulled = false; o.renderOrder = 7; o.count = 0; o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.N * 3).fill(1), 3); world.add(o); this._m = new THREE.Matrix4(); this._z = new THREE.Vector3(0, 0, 1); this._c = new THREE.Color();
  },
  /** One shot. o: k (bolt, orb, shell, dart, cube, gren), x y z, dx dy dz (a unit vector), speed, dmg, side, and maybe blast, life, grav, target, c, len, w, mine. */
  fire(o) {
    let s = null; for (let i = 0; i < this.N; i++) { const q = this.L[(this.h + i) % this.N]; if (!q.on) { s = q; this.h = (this.h + i + 1) % this.N; break; } } if (!s) return null;
    s.on = true; s.k = o.k; s.x = s.px = o.x; s.y = s.py = o.y; s.z = s.pz = o.z; s.vx = o.dx * o.speed; s.vy = o.dy * o.speed; s.vz = o.dz * o.speed; s.speed = o.speed; s.dmg = o.dmg; s.side = o.side; s.by = o.by || null; s.blast = o.blast || 0; s.life = o.life || 3; s.grav = o.grav || 0; s.target = o.target || null; s.turn = o.turn || 0; s.c = o.c || FXC.cyan; s.len = o.len || 5; s.w = o.w || 0.09; s.t = 0; s.mine = !!o.mine; s.bounce = o.k === 'gren' && !o.direct; s.split = o.split || 0; s.c0 = o; s.decoy = null; s.trail = 0; s.spin = 0; s.scored = false; s.wise = false; s.fool = o.fool == null ? 1 : o.fool; s.hot = o.hot || 2.2; if (s.mine) GAME.st.shots++; if (AIR.ready) AIR.muzzle(o); if (o.by && o.k !== 'gren') NIGHT.flash(o.by, o.x, o.y, o.z); return s;
  },
  step(dt) {
    for (const s of this.L) {
      if (!s.on) continue; s.t += dt; s.px = s.x; s.py = s.y; s.pz = s.z;
      if (s.k === 'dart') this.home(s, dt); if (s.grav) s.vy -= tune.gravity * s.grav * dt;
      const nx = s.x + s.vx * dt, ny = s.y + s.vy * dt, nz = s.z + s.vz * dt, len = Math.hypot(nx - s.x, ny - s.y, nz - s.z); if (len < 1e-6) { if (s.t > s.life) this.end(s); continue; }
      let best = 2, who = null, part = null; const pad = s.k === 'dart' ? 1.8 : s.k === 'bolt' && s.mine ? 0.35 : 0.05;
      for (const u of GAME.units) { if (!u.on || u.side === s.side || u.side === 'none' || u === s.by || s.decoy && u === s.target) continue; /* chasing a flare, a seeker is blind to you, also when you fly between the two */ const k = u.sweep(s.x, s.y, s.z, nx, ny, nz, pad); if (k >= 0 && k < best) { best = k; who = u; part = u.part; } }
      const dx = (nx - s.x) / len, dy = (ny - s.y) / len, dz = (nz - s.z) / len, w = rayWorld(s.x, s.y, s.z, dx, dy, dz, len); let wall = false;
      if (w < len && w / len < best) { best = w / len; who = null; wall = true; }
      if (!wall && !who && ny < 2.5 && ny < seaAt(nx, nz) && !caveOf(nx, nz)) { FX.burst(nx, ny + 0.2, nz, s.blast ? 26 : 5, s.blast ? 16 : 6, FXC.foam, { size: s.blast ? 1.2 : 0.4 }); if (s.blast) boom(nx, ny, nz, s.blast, s.dmg, s); s.on = false; continue; }
      if (who) { const x = lerp(s.x, nx, best), y = lerp(s.y, ny, best), z = lerp(s.z, nz, best); s.on = false; if (s.blast) { boom(x, y, z, s.blast, s.dmg, s, who); if (s.split) this.scatter(s, x, y + 0.4, z); } else this.strike(who, s.dmg, s, x, y, z, part); if (!s.blast && !(who === GAME.you && who.kind === 'foot')) FX.burst(x, y, z, 7, 7, MAP.field ? FX_HOT : s.c, MAP.field ? { size: 0.11, life: 0.22 } : { size: 0.35, life: 0.35 }); /* not in your own face */ continue; }
      if (wall) {
        if (s.bounce && s.t < s.life) { const vn = s.vx * RAY.nx + s.vy * RAY.ny + s.vz * RAY.nz; s.vx = (s.vx - 1.45 * vn * RAY.nx) * 0.72; s.vy = (s.vy - 1.45 * vn * RAY.ny) * 0.72; s.vz = (s.vz - 1.45 * vn * RAY.nz) * 0.72; s.x = RAY.x + RAY.nx * 0.12; s.y = RAY.y + RAY.ny * 0.12; s.z = RAY.z + RAY.nz * 0.12; if (Math.abs(vn) > 3) sfx('tick', s.x, s.y, s.z); continue; }
        s.on = false; const x = RAY.x, y = RAY.y, z = RAY.z, nxx = RAY.nx, nyy = RAY.ny, nzz = RAY.nz, box = RAY.box; if (box && box.ref && box.ref.hurt) box.ref.hurt(s.dmg, s); if (s.mine && !s.blast) nearMiss(x, y, z); if (s.blast) { boom(x + nxx * 0.4, y + nyy * 0.4, z + nzz * 0.4, s.blast, s.dmg, s); if (s.split) this.scatter(s, x + nxx * 0.5, y + nyy * 0.5, z + nzz * 0.5); } else if (MAP.field) AIR.hit(x, y, z, nxx, nyy, nzz); else for (let i = 0; i < 5; i++) FX.spark(x, y, z, nxx * 6 + (vr() - 0.5) * 7, nyy * 6 + (vr() - 0.3) * 7, nzz * 6 + (vr() - 0.5) * 7, 0.3 + vr() * 0.2, s.c, { size: 0.3 }); continue;
      }
      s.x = nx; s.y = ny; s.z = nz; if (s.t > s.life) this.end(s);
    }
    for (let i = FLARES.length - 1; i >= 0; i--) { const f = FLARES[i]; f.t -= dt; f.vy -= 5 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; if (MAP.field) { FX.spark(f.x, f.y, f.z, 0, 0, 0, 0.06, FX_HOT, { size: 2.8, grav: 0 }); f.n = (f.n || 0) + 1; if (f.n % 4 === 0) AIR.puff('trail', f.x, f.y, f.z, (vr() - 0.5) * 0.8, 0.3, (vr() - 0.5) * 0.8, 0.32, 1.1 + vr() * 0.5); } /* by day a flare is a hot point on a string of thin smoke */ else FX.spark(f.x, f.y, f.z, 0, 0, 0, 0.5, FX_HOT, { size: 2.4, grav: 1 }); if (f.t <= 0) FLARES.splice(i, 1); }
  },
  /** A seeker turns towards its target, or towards a flare that caught its eye. */
  home(s, dt) {
    const T = s.target; let tx, ty, tz, want = false;
    if (!s.decoy && !s.wise && T && T.on && T.flareT > 0 && FLARES.length && Math.hypot(T.p.x - s.x, T.p.y - s.y, T.p.z - s.z) < 420) { if (s.fool >= 1 || rng() < s.fool) s.decoy = FLARES[Math.floor(rng() * FLARES.length)]; else s.wise = true; /* it has seen through them, and stays on you */ }
    if (s.decoy) { tx = s.decoy.x; ty = s.decoy.y; tz = s.decoy.z; want = true; if (Math.hypot(tx - s.x, ty - s.y, tz - s.z) < 9) { this.end(s); return; } } else if (T && T.on) { const d = Math.hypot(T.p.x - s.x, T.my - s.y, T.p.z - s.z), l = Math.min(1.2, d / s.speed); tx = T.p.x + T.v.x * l; ty = T.my + T.v.y * l; tz = T.p.z + T.v.z * l; want = true; }
    if (want && s.t > 0.12) { _s1.set(s.vx, s.vy, s.vz).divideScalar(s.speed); _s2.set(tx - s.x, ty - s.y, tz - s.z).normalize(); const a = _s1.angleTo(_s2), k = a < 1e-4 ? 1 : Math.min(1, s.turn * dt / a); _s1.lerp(_s2, k).normalize(); s.vx = _s1.x * s.speed; s.vy = _s1.y * s.speed; s.vz = _s1.z * s.speed; }
    s.trail += dt; if (s.trail > 0.028) { s.trail = 0; FX.beam(s.lx == null || s.t < 0.05 ? s.x : s.lx, s.ly == null || s.t < 0.05 ? s.y : s.ly, s.lz == null || s.t < 0.05 ? s.z : s.lz, s.x, s.y, s.z, 0.16, s.c, 0.8, 0.55); s.lx = s.x; s.ly = s.y; s.lz = s.z; if (AIR.ready) AIR.trail(s); }
  },
  /** n! : one burst becomes three, and each of those bursts once more. */
  scatter(s, x, y, z) { const n = s.split, a = rng() * TAU; for (let i = 0; i < n; i++) { const b = a + i * TAU / n; this.fire({ k: 'gren', x, y, z, dx: Math.cos(b) * 0.55, dy: 0.83, dz: Math.sin(b) * 0.55, speed: 9, dmg: s.dmg * 0.4, side: s.side, by: s.by, blast: s.blast * 0.7, grav: 0.8, life: 0.75, c: s.c, w: s.w * 0.7 }); } },
  end(s) { s.on = false; if (s.blast) boom(s.x, s.y, s.z, s.blast, s.dmg, s); },
  /** A direct hit. */
  strike(u, dmg, s, x, y, z, part) {
    const n = u.hurt(dmg * (part && part.k || 1), { by: s.by, x, y, z, part, mine: s.mine }); if (n > 0 && s.mine) { if (!s.scored) { s.scored = true; GAME.st.hits++; } GAME.mark(!u.on, part && part.k > 1); }
  },
  draw(a) {
    let n = 0; const o = this.o, c = this._c; for (const s of this.L) {
      if (!s.on) continue; const x = lerp(s.px, s.x, a), y = lerp(s.py, s.y, a), z = lerp(s.pz, s.z, a); let len = Math.min(s.len, Math.hypot(s.vx, s.vy, s.vz) * s.t + 0.2), w = s.w; const d = Math.hypot(x - GFX.cam.position.x, y - GFX.cam.position.y, z - GFX.cam.position.z); if (MAP.field) w *= 0.45 + 0.3 * NIGHT.k; /* by day: thin tracers, no beads */ w = Math.max(w, d * (s.side === 'you' ? 0.0026 : 0.0014));
      if (s.k === 'cube' || s.k === 'gren') { _q1.setFromEuler(_e1.set(s.t * 5, s.t * 3.4, 0)); len = w; } else { _q1.setFromUnitVectors(this._z, _s1.set(s.vx, s.vy, s.vz).normalize()); /* a bolt that passes your eye stays a line, not a plank */ const e = GFX.cam.position, q = clamp((e.x - x) * _s1.x + (e.y - y) * _s1.y + (e.z - z) * _s1.z, -len, 0); if (s.w <= 0.3 || MAP.field) w = Math.min(w, Math.max(0.006, Math.hypot(x + _s1.x * q - e.x, y + _s1.y * q - e.y, z + _s1.z * q - e.z) * 0.02)); }
      this._m.compose(_s2.set(x, y, z), _q1, _s3.set(w, w, len)); o.setMatrixAt(n, this._m); o.setColorAt(n, c.copy(s.c).multiplyScalar(s.hot)); n++;
    } o.count = n; o.visible = n > 0; o.instanceMatrix.needsUpdate = true; o.instanceColor.needsUpdate = true;
  },
  clear() { for (const s of this.L) s.on = false; FLARES.length = 0; },
};
/** A blast: hurts everything in reach that is not on the side that made it, less with distance. s: the shot, first: what it struck. */
function boom(x, y, z, r, dmg, s, first) {
  const c = s.side === 'you' ? s.c : FXC.red; FX.blast(x, y, z, r, c, { air: y > floorAt(x, z, y) + r }); sfx(r > 9 ? 'boomBig' : 'boom', x, y, z); GAME.jolt(x, y, z, r * 0.05); wreck(x, y, z, r * 0.8); WOODS.blast(x, y, z, r); if (MAP.field && s.side === 'you') alarm(x, y, z, 26 + r * 4);
  for (const u of GAME.units.slice()) {
    if (!u.on || u.side === 'none' || u.side === s.side && !(u === GAME.foot && (s.mine || s.by === u))) continue; /* your own blast hurts you, a friend's does not */ const big = u.closest ? u.closest(x, y, z) : null, qx = u.p.x, qy = clamp(y, u.p.y + u.h0, u.p.y + u.h1), d = u === first ? 0 : big ? big.d : Math.max(0, Math.hypot(qx - x, qy - y, u.p.z - z) - u.r); if (d > r) continue;
    const own = u.side === s.side; let part = big ? big.part : null; if (u.parts) { let b = 1e9; for (const q of u.parts()) { const e = Math.hypot(q.x - x, (q.y - y) * (q.f || 1), q.z - z) - q.r; if (e < b) { b = e; part = q; } } if (b > r) continue; }
    const n = dmg * (1 - 0.65 * d / r) * (own ? 0.45 : 1) * (s.k === 'cube' && (u.thing || u.kind === 'spire') ? tune.cube_break : 1); if (own) u.hurt(n, { by: null, x, y, z }); else SHOT.strike(u, n, s, x, y, z, part);
    if (u.push) { const l = Math.hypot(u.p.x - x, u.p.z - z) || 1; u.push((u.p.x - x) / l * 9 * (1 - d / r), 4 * (1 - d / r), (u.p.z - z) / l * 9 * (1 - d / r)); }
  }
}
/** Crates and drums within reach come apart. A drum goes up in turn. */
function wreck(x, y, z, r) {
  SCAT.each(x, z, r + 2, e => {
    if (!e.on || e.k === 'jrock' || e.k === 'jersey' || e.k === 'shard' || SCAT.kinds[e.k].tough || Math.hypot(e.x - x, e.z - z) > r + 0.6 || Math.abs(e.y - y) > r + 3) return; e.on = false; if (e.box) e.box.on = false; SCAT.dirty = true;
    FX.shatter(e.x, e.y, e.z, 1.1 * e.s, e.k === 'jpalm' ? FXC.green : e.k === 'drum' ? FXC.red : FXC.cyan, 20); if (e.k === 'drum') { const s = { side: 'drum', c: FX_HOT, mine: false }; boom(e.x, e.y + 0.8, e.z, 6.5, 70, s); }
  });
}

// ---- The camera --------------------------------------------------------------------------------------------------------------
const VIEW = {
  yaw: 0, pitch: 0, back: 8, up: 2, fov: 62, roll: 0, was: { yaw: 0, pitch: 0, back: 8, up: 2, fov: 62, roll: 0 }, shake: 0, still: 9, far: 0, at: new THREE.Vector3(), dir: new THREE.Vector3(0, 0, 1), room: 1, nk: 0, aim: { x: 0, y: 0, z: 0, d: 100, u: null }, title: 0, film: null,
  keep() { const w = this.was; w.yaw = this.yaw; w.pitch = this.pitch; w.back = this.back; w.up = this.up; w.fov = this.fov; w.roll = this.roll; },
  /** Behind a machine at once. */
  board(u, yaw, pitch) { this.yaw = yaw == null ? u.yaw : yaw; this.pitch = pitch == null ? u.cam.pitch || 0 : pitch; this.back = u.cam.back; this.up = u.cam.up; this.fov = u.cam.fov; this.roll = 0; this.still = 9; this.room = 1; this.nk = this.far === 2 && u.cam.nose ? 1 : 0; this.nose = u.cam.nose; this.side = u.cam.side || 0; this.keep(); this.place(u.p, u.q, this.yaw, this.pitch, this.back, this.up, this.at); dirOf(this.yaw, this.pitch, this.dir); },
  /** Where the eye is for a machine at p: back along the line of sight, pulled in when something solid is in the way. */
  place(p, q, yaw, pitch, back, up, out) {
    const d = dirOf(yaw, pitch, _s3), ox = p.x, oz = p.z; let oy = p.y + up; if (back < 0.05) return out.set(ox, oy, oz); let roof = false; { const c = (rayWorld.solid || rayWorld)(ox, p.y + 0.6, oz, 0, 1, 0, up); if (c < up) { oy = p.y + 0.6 + Math.max(0, c - 0.6); roof = true; } } /* under a deck the eye stays under it */ let k = back;
    const w = (rayWorld.solid || rayWorld)(ox, oy, oz, -d.x, -d.y, -d.z, back + 0.6); if (w < back + 0.6) k = Math.max(0.4, w - 0.6); this.hitK = k / back; const r = Math.min(this.room, this.hitK), e = back * r; out.set(ox - d.x * e, oy - d.y * e, oz - d.z * e); if (this.side > 0.01) { const rx = -Math.cos(yaw), rz = Math.sin(yaw), q = (rayWorld.solid || rayWorld)(out.x, out.y, out.z, rx, 0, rz, this.side + 0.35), f = clamp(q - 0.35, 0, this.side); out.x += rx * f; out.z += rz * f; } /* over the right shoulder */ if (roof) { const c = (rayWorld.solid || rayWorld)(out.x, out.y - 1, out.z, 0, 1, 0, 1.8); if (c < 1.8) out.y += c - 1.8; }
    const g = Math.max(floorAt(out.x, out.z, out.y), caveOf(out.x, out.z) ? -99 : seaAt(out.x, out.z)) + 0.5; if (out.y < g) out.y = g; if (this.nk > 0.002 && this.nose) { _s4.set(0, this.nose[0], this.nose[1]).applyQuaternion(q).add(p); out.lerp(_s4, this.nk); } return out;
  },
  /** Turns with the player's hand, then follows the machine. Once a step. */
  step(dt, u, c) {
    const C = u.cam, far = this.far === 1 && u.kind !== 'foot' ? 1.5 : 1; this.nose = C.nose; this.side = damp(this.side || 0, C.side || 0, 9, dt); this.nk = damp(this.nk, this.far === 2 && C.nose ? 1 : 0, 9, dt); if (this.nk > 0.995) this.nk = 1; this.yaw -= c.lx; this.pitch = clamp(this.pitch - c.ly, -1.38, 1.38); this.still = Math.abs(c.lx) + Math.abs(c.ly) > 0.0006 ? 0 : this.still + dt; if (u.steerView) u.steerView(dt, c);
    this.back = damp(this.back, C.back * far * (u.zoomed ? 0.6 : 1), 7, dt); this.up = damp(this.up, C.up * (C.back ? lerp(1, far, 0.5) : 1), 7, dt); this.fov = damp(this.fov, (C.fov + (u.wide || 0)) * (u.zoomed || 1), 9, dt); this.roll = damp(this.roll, u.leanView || 0, 5, dt);
    dirOf(this.yaw, this.pitch, this.dir); this.place(u.p, u.q, this.yaw, this.pitch, this.back, this.up, this.at); this.room = this.hitK == null ? 1 : this.hitK < this.room ? damp(this.room, this.hitK, 22, dt) : damp(this.room, this.hitK, 3, dt); this.shake = Math.max(0, this.shake - dt * (1.2 + this.shake * 2.4));
  },
  /** What the middle of the view rests on. */
  trace(u, max = 1700) {
    const d = this.dir, e = this.at, skip = Math.max(0, Math.hypot(u.p.x - e.x, u.p.y - e.y, u.p.z - e.z) - 1), ox = e.x + d.x * skip, oy = e.y + d.y * skip, oz = e.z + d.z * skip, A = this.aim; let t = rayWorld(ox, oy, oz, d.x, d.y, d.z, max), who = null; const r = rayUnits(ox, oy, oz, d.x, d.y, d.z, t, 'you', 0.45); if (r.u) { t = r.t; who = r.u; }
    if (!who && d.y < -0.002 && oy > 0) { const s = -oy / d.y; if (s < t) t = s; } A.x = ox + d.x * t; A.y = oy + d.y * t; A.z = oz + d.z * t; A.d = t + skip; A.u = who; return A;
  },
  /** Whether the picture is the last shot of an exam: seen from a little way off and not from your seat. */
  filming() { return !!this.film && this.film.t > 0; },
  shoot(a) { const F = this.film, cam = GFX.cam, t = F.t + a * STEP, b = F.a + t * F.turn, d = F.d * (1 - Math.min(0.2, t * 0.02)), x = F.x + Math.sin(b) * d, z = F.z + Math.cos(b) * d; cam.position.set(x, Math.max(floorAt(x, z, F.y + F.h), seaAt(x, z)) + F.h, z); cam.up.set(0, 1, 0); cam.lookAt(F.x, F.y, F.z); if (cam.fov !== 48 || cam.near !== 0.5) { cam.fov = 48; cam.near = 0.5; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); },
  /** Sets the real camera, between the last two steps. */
  draw(a, u) {
    if (this.filming()) return this.shoot(a); const w = this.was, cam = GFX.cam, yaw = lerp(w.yaw, this.yaw, a), pitch = lerp(w.pitch, this.pitch, a), g = u.M.g; this.place(g.position, g.quaternion, yaw, pitch, lerp(w.back, this.back, a), lerp(w.up, this.up, a) + (u.eyeBob ? u.eyeBob(a) : 0), cam.position); const k = this.shake * this.shake;
    dirOf(yaw + (k ? (vr() - 0.5) * k * 0.05 : 0), pitch + (k ? (vr() - 0.5) * k * 0.05 : 0), _s1).add(cam.position); cam.up.set(0, 1, 0); cam.lookAt(_s1); const r = lerp(w.roll, this.roll, a) + (k ? (vr() - 0.5) * k * 0.04 : 0); if (r) cam.rotateZ(-r);
    const f = lerp(w.fov, this.fov, a), n = u.cam.near || 0.3; if (Math.abs(cam.fov - f) > 0.01 || cam.near !== n) { cam.fov = f; cam.near = n; cam.updateProjectionMatrix(); } cam.updateMatrixWorld();
  },
};

// ---- The running game ---------------------------------------------------------------------------------------------------------------
const GAME = {
  units: [], you: null, foot: null, home: null, t: 0, st: null, hurtK: 0, hits: [], marks: { t: 0, kill: 0, crit: 0 }, warn: 0, lostT: 0, droneCool: 0, onKill: null, onLost: null, slow: 1, edge: 0, hint: '',
  fresh() { this.st = { shots: 0, hits: 0, taken: 0, kills: 0, helped: 0, fell: 0 }; },
  reset() { WAR.reset(); RADAR.reset(); NIGHT.reset(); SNEAK.reset(); for (const u of this.units) if (u.M) u.M.drop(); this.units.length = 0; SHOT.clear(); CRAFT.clear(); FX.clear(); SCAT.restore(); WOODS.restore(); this.you = this.home = this.foot = null; this.hurtK = this.warn = this.lostT = this.droneCool = this.edge = 0; this.hits.length = 0; this.hint = ''; GFX.hurt = GFX.speed = GFX.feed = 0; VIEW.film = null; this.fresh(); },
  add(u) { this.units.push(u); return u; },
  foes(test) { return this.units.filter(u => u.on && u.side === 'foe' && (!test || test(u))); },
  /** Shakes the view, less from further away. */
  jolt(x, y, z, k) { const c = GFX.cam.position, d = Math.hypot(x - c.x, y - c.y, z - c.z); VIEW.shake = Math.min(1.3, VIEW.shake + k * 1.6 * Math.max(0, 1 - d / 240)); },
  mark(kill, crit) { const m = this.marks; m.t = 0.22; if (kill) { m.kill = 0.5; } m.crit = crit ? 0.22 : 0; sfx(kill ? 'kill' : crit ? 'crit' : 'hit'); },
  /** Something on your side was hit. */
  felt(n, o) { this.st.taken += n; this.hurtK = Math.min(1, this.hurtK + 0.18 + n / 90); VIEW.shake = Math.min(1.2, VIEW.shake + 0.12 + n / 160); if (o && o.x != null) { this.hits.push({ x: o.x, z: o.z, t: 1 }); if (this.hits.length > 6) this.hits.shift(); } sfx('hurt'); rumble(0.3 + n / 80, 0.18); },
  /** Take the controls of a machine. */
  enter(m) { const old = this.you; if (old && old !== m && old.kind === 'foot') old.stow(); else if (old && old !== m && old.park) old.park(); m.board(); this.you = m; VIEW.board(m); sfx('enter'); events.push('enter ' + m.kind); return m; },
  /** Step out beside it. */
  leave() { const m = this.you, f = this.foot; if (!f || m === f || !m.exit || m.flying && m.flying()) return false; const e = m.exit(); if (!e) return false; m.park(); f.show(e.x, e.y, e.z, m.yaw); this.you = f; VIEW.board(f, VIEW.yaw, 0); sfx('leave'); events.push('leave'); return true; },
  /** Send the drone up from wherever you are; you are shielded while you fly it. */
  launch() { const u = this.you; if (u.kind === 'drone' || this.droneCool > 0 || !u.on || u.flying && u.flying()) return false; if (Math.hypot(u.v.x, u.v.y, u.v.z) > 26) { say('TOO FAST FOR THE DRONE. SLOW DOWN', 1.6); return false; } const y = u.my + (u.kind === 'foot' ? 1.2 : 3.2), d = new Drone({ x: u.p.x, y, z: u.p.z, yaw: VIEW.yaw, paint: u.paint }); this.home = u; u.idle = true; u.safe = true; this.add(d); d.board(); this.you = d; VIEW.board(d, VIEW.yaw, -0.1); say('', 0); sfx('drone'); events.push('drone'); return true; },
  /** Being put back is bad enough: for a moment nobody shoots. Not again right away, or the reset key would be a shield. */
  truce() { if (this.t - this.truceT < 12) return; this.truceT = this.t; for (const f of this.foes()) if (f.kind !== 'boss') { f.fT = Math.max(f.fT || 0, tune.reset_cover + rng()); f.burst = f.salvo = f.charge = 0; } },
  truceT: -99,
  recall() { const d = this.you, u = this.home; if (!u || d.kind !== 'drone') return; FX.numbers(d.p.x, d.p.y, d.p.z, 0.8, FXC.amber, 30); d.on = false; d.dying = 0.01; this.you = u; u.idle = false; u.safe = false; this.home = null; this.droneCool = 1.5; VIEW.board(u, u.kind === 'foot' ? VIEW.yaw : u.yaw, u.cam.pitch || 0); sfx('leave'); },
  step(dt) {
    this.t += dt; SEA_T += dt; FX.clock += dt; const you = this.you; for (const u of this.units) u.keep(); VIEW.keep(); const S = this.marks; S.t = Math.max(0, S.t - dt); S.kill = Math.max(0, S.kill - dt); S.crit = Math.max(0, S.crit - dt); this.warn = Math.max(0, this.warn - dt); this.hurtK = Math.max(0, this.hurtK - dt * 0.9); this.droneCool = Math.max(0, this.droneCool - dt); for (let i = this.hits.length - 1; i >= 0; i--) { this.hits[i].t -= dt * 0.9; if (this.hits[i].t <= 0) this.hits.splice(i, 1); }
    if (you && you.on) { VIEW.step(dt, you, CT); this.bounds(you, dt); if (you.aims) VIEW.trace(you); you.drive(dt, CT); you.t += dt; }
    else if (you) { VIEW.shake = Math.max(0, VIEW.shake - dt); CT.lx = CT.ly = 0; this.lostT += dt; }
    WAR.count(); RADAR.step(dt); NIGHT.step(dt); SNEAK.step(dt); for (const u of this.units.slice()) { if (u.flash > 0) u.flash = Math.max(0, u.flash - dt * 7); if (u.flareT > 0) u.flareT -= dt; if (!u.on) { u.dying -= dt; if (u.dieStep) u.dieStep(dt); if (u.dying <= 0 && u !== you) { u.M.drop(); this.units.splice(this.units.indexOf(u), 1); } continue; } if (u !== you) { u.t += dt; u.step(dt); } }
    SHOT.step(dt); CRAFT.fly(dt);
  },
  /** The simulation ends some way out to sea and some way up. */
  bounds(u, dt) { const x = u.p.x, z = u.p.z, lim = 4650, m = Math.max(Math.abs(x), Math.abs(z)); this.edge = m > lim - 350 ? 1 : 0; if (m > lim) { const a = Math.atan2(-x, -z), d = angDiff(a, VIEW.yaw); VIEW.yaw += clamp(d, -1, 1) * 2.2 * dt; const far = u.flying && u.flying() ? lim + 250 : lim; /* what flies has room to turn round */ u.p.x = clamp(x, -far, far); u.p.z = clamp(z, -far, far); } if (u.p.y > 1500) { VIEW.pitch = Math.min(VIEW.pitch, -0.05); this.edge = 1; } },
  draw(a, dt) {
    for (const u of this.units) { if (!u.M) continue; u.draw(a); if (u.M.hit) u.M.hit(u.flash * 0.7); if (!u.on && u.M.gone) u.M.gone(clamp(1 - u.dying / 0.5, 0, 1)); if ((u.on || u.dieStep) && u.animate) u.animate(a, dt); }
    if (this.you) VIEW.draw(a, this.you); SHOT.draw(a); CRAFT.draw(a, dt); VEC.begin(this.you); if (tune.vectors && VIEW.arrows !== false && !VIEW.filming() && this.you && this.you.on && this.you.arrows) this.you.arrows(); VEC.end();
    const y = this.you; if (WORLD.head && y) { const k = NIGHT.on ? 0 : Math.max(U.uInside.value, NIGHT.lamp(y)), g = y.M.g; dirOf(VIEW.yaw, VIEW.pitch, _s1); const h = WORLD.head, hy = g.position.y + (y.kind === 'foot' ? 1.5 : 1.8), near = k ? Math.max(coneReach(g.position.x, hy, g.position.z, _s1.x, _s1.y, _s1.z, 0.42, 14), 0.2 * coneReach(g.position.x, hy, g.position.z, _s1.x, _s1.y, _s1.z, 0.05, 60)) : 12; this.lampK = damp(this.lampK == null ? 1 : this.lampK, Math.pow(clamp(near / 12, 0.03, 1), 0.7), 9, dt); h.intensity = k * this.lampK * (y.kind === 'foot' ? tune.torch : tune.headlights); h.position.set(g.position.x, hy, g.position.z); WORLD.head.target.position.copy(WORLD.head.position).addScaledVector(_s1, 20); WORLD.head.target.updateMatrixWorld(); }
    if (dt > 0) { SNEAK.draw(dt); NIGHT.draw(); } /* a pause leaves the lights as they are */
  },
};
let say = () => {}; // missions.js puts words on the screen through this

// ---- What they all share ------------------------------------------------------------------------------------------------------------------
class Machine extends Unit {
  constructor(kind, M, o) { super(kind, M, Object.assign({ side: 'none' }, o)); this.max = this.hp = this.max * upK.armour(); this.paint = o.paint; this.gunT = 0; this.altT = 0; this.flareC = 0; this.side2 = 1; this.lockU = null; this.lockK = 0; this.safe = true; this.parked = true; this.seated(false); this.idle = false; this.boost = 1; this.wide = 0; this.leanView = 0; this.darts = 4; this.dartT = 0; this.bow = 0; this.oks = [[this.p.x, this.p.y, this.p.z, this.yaw]]; this.okT = 0; this.rightT = -99; }
  /** Drops a mark now and then where it stood well, for the reset key and for a bath in the sea. */
  good(dt, ok) { this.okT += dt; if (this.okT < 1 || !ok || 1 - 2 * (this.q.x * this.q.x + this.q.z * this.q.z) < tune.reset_flat) return; const L = this.oks, q = L[L.length - 1], p = this.p; if (Math.hypot(q[0] - p.x, q[2] - p.z) < 15) return; const f = tune.reset_room, d = _s1.set(0, 0, 1).applyQuaternion(this.q); if (f > 0 && rayWorld(p.x + d.x * 2, p.y + 1.2, p.z + d.z * 2, d.x, d.y, d.z, f) < f && !(RAY.land && RAY.ny > 0.6)) return; /* nose to a wall: no help */ this.okT = 0; L.push([p.x, p.y, p.z, this.yaw]); if (L.length > 9) L.shift(); }
  /** Back to the last good place, facing along. Asked again within a few seconds: one mark further back, out of whatever it is stuck in. */
  right() { const L = this.oks; if (L.length > 1 && this.t - this.rightT < 7) L.pop(); this.rightT = this.t; this.okT = 0; const [x, y, z, a] = L[L.length - 1]; this.put(x, y + 0.2, z, a); this.air = 0; this.gy = y; this.wr = this.vf = 0; VIEW.board(this); FX.numbers(x, y, z, 1.4, FXC.cyan, 30); sfx('enter'); GAME.truce(); }
  /** Somebody at the wheel, or nobody: an empty car has an empty seat. */
  seated(on) { if (this.M && this.M.driver) this.M.driver.visible = on; }
  board() { this.side = 'you'; this.safe = false; this.parked = false; this.idle = false; this.seated(true); }
  park() { this.parked = true; this.seated(false); this.side = 'none'; this.safe = true; this.v.set(0, 0, 0); this.lockU = null; this.lockK = 0; if (this.M.burn) this.M.burn(0); }
  /** Supplies picked up on the way: a repair gives back part of the hull, ammunition fills the seekers, the bombs and the boost. */
  take(k) { if (k === 'mend') { if (this.hp >= this.max) return false; this.hp = Math.min(this.max, this.hp + this.max * tune.mend_share); return true; } const n = this.dartTop || 4, low = this.darts < n || this.boost < 0.9 || this.cubes < 6 || this.crates < 6; this.darts = Math.max(this.darts, n); this.boost = 1; if (this.cubes != null) this.cubes = 6; if (this.crates != null) this.crates = 6; return low; }
  hurt(n, o) { const k = super.hurt(n * (o && o.by ? tune.foe_damage * LV.dmg : 1), o); if (k && this === GAME.you) GAME.felt(k, o); return k; }
  die(o) { const was = this.on; super.die(o); if (was && this.kind === 'drone' && GAME.home) { const h = GAME.home; GAME.home = null; GAME.you = h; h.idle = false; h.safe = false; GAME.droneCool = 7; VIEW.board(h, h.kind === 'foot' ? VIEW.yaw : h.yaw, h.cam.pitch || 0); say('DRONE LOST. A NEW ONE IS ON ITS WAY', 2); return; } if (was && this === GAME.you) { GAME.lostT = 0; events.push('lost ' + this.kind); rumble(1, 0.6); if (GAME.onLost) GAME.onLost(this); } }
  /** Boost drains while held and fills again. Returns true while it is burning. */
  burning(dt, on) { if (on && this.boost > 0.02 && !this.spent) { this.boost = Math.max(0, this.boost - dt / tune.boost_time); if (this.boost <= 0.02) this.spent = true; return true; } this.boost = Math.min(1, this.boost + tune.boost_refill * dt); if (this.boost > 0.2 || !on) this.spent = false; return false; }
  /** Pulse bolts from points on the machine to a place in the world. */
  bolts(pts, tx, ty, tz, dmg, o = {}) { for (const q of pts) { this.spot(q[0], q[1], q[2], _s1); this.inside(_s1); const dx = tx - _s1.x, dy = ty - _s1.y, dz = tz - _s1.z, l = Math.hypot(dx, dy, dz) || 1; SHOT.fire(Object.assign({ k: 'bolt', x: _s1.x, y: _s1.y, z: _s1.z, dx: dx / l, dy: dy / l, dz: dz / l, speed: 460, dmg: dmg * upK.guns(), side: 'you', by: this, life: 2.6, c: FXC.cyan, len: 7, w: 0.09, mine: true }, o)); FX.spark(_s1.x, _s1.y, _s1.z, this.v.x, this.v.y, this.v.z, 0.06, o.c || FXC.cyan, { size: 1.5, grav: 0 }); } sfx(o.snd || 'gun', this.p.x, this.p.y, this.p.z); }
  /** A muzzle that pokes into a wall comes back out of it, or its shots would start on the far side. */
  inside(m) { const p = this.p, x = m.x - p.x, z = m.z - p.z, l = Math.hypot(x, z); if (l < 0.3) return m; const w = (rayWorld.solid || rayWorld)(p.x, m.y, p.z, x / l, 0, z / l, l + 0.1); if (w < l + 0.1) { const k = Math.max(0, w - 0.15) / l; m.x = p.x + x * k; m.z = p.z + z * k; } return m; }
  /** Where to shoot to hit something that moves: s = p + vt + at²/2, with the turn it is in (`ac`) where a unit keeps one. */
  lead(u, speed, out) { const a = u.ac; let t = Math.hypot(u.p.x - this.p.x, u.my - this.p.y, u.p.z - this.p.z) / speed; for (let i = 0; i < 2; i++) { const h = a ? t * t / 2 : 0; out.set(u.p.x + u.v.x * t + (a ? a.x * h : 0), u.my + u.v.y * t + (a ? a.y * h : 0), u.p.z + u.v.z * t + (a ? a.z * h : 0)); t = Math.hypot(out.x - this.p.x, out.y - this.p.y, out.z - this.p.z) / speed; } return out; }
  /** Watch whatever is near the middle of the view until the seekers know it. */
  locking(dt, cone, range, per = 0) {
    const K = seekerOf(this); if (K) range *= sk(K, 'range'); const time = tune.lock_time * (K ? sk(K, 'lock') / upK.seek() : 1), d = VIEW.dir, e = VIEW.at, off = u => { const x = u.p.x - e.x, y = u.my - e.y, z = u.p.z - e.z; return Math.acos(clamp((x * d.x + y * d.y + z * d.z) / (Math.hypot(x, y, z) || 1), -1, 1)); }, A = VIEW.aim.u, on = A && A.on && A.side === 'foe' && Math.hypot(A.p.x - e.x, A.my - e.y, A.p.z - e.z) < range && fits(this, A) ? A : null, /* what the circle touches comes first, also with something bigger behind it */ near = u => u === on || Math.hypot(u.p.x - e.x, u.my - e.y, u.p.z - e.z) < range && off(u) < cone;
    if (this.lockU && this.lockU.on && near(this.lockU)) { /* the circle rests on somebody else: change over */ const o = on || nearest(e.x, e.y, e.z, d.x, d.y, d.z, 0.05, range, u => fits(this, u)); this.swT = o && o !== this.lockU && (o === on || off(o) + 0.04 < off(this.lockU)) ? (this.swT || 0) + dt : 0; if (this.swT > tune.lock_switch) { this.swT = 0; if (sees(this.p.x, this.p.y + this.h1 + 1, this.p.z, o.p.x, o.tall ? o.p.y + o.tall : o.my + 0.5, o.p.z)) { this.lockU = o; this.lockK = this.lockS = 0; } } }
    if (!this.lockU || !this.lockU.on || !near(this.lockU) || !fits(this, this.lockU)) { this.lockU = on || nearest(e.x, e.y, e.z, d.x, d.y, d.z, cone * 0.75, range, u => fits(this, u), per); this.lockK = 0; this.lockS = 0; }
    if (this.lockU) { this.lockS = (this.lockS || 0) - dt; if (this.lockS <= 0) { const see = u => sees(this.p.x, this.p.y + this.h1 + 1, this.p.z, u.p.x, u.tall ? u.p.y + u.tall : u.my + 0.5, u.p.z); this.lockS = 0.4; this.lockV = see(this.lockU); if (!this.lockV && this.lockK <= 0) { const o = nearest(e.x, e.y, e.z, d.x, d.y, d.z, cone * 0.75, range, u => u !== this.lockU && fits(this, u) && see(u), per); if (o) { this.lockU = o; this.lockV = true; } } /* it hides behind something: take one that does not */ } const was = this.lockK; this.lockK = clamp(this.lockK + (this.lockV ? dt / time : -dt), 0, 1); if (was < 1 && this.lockK >= 1) sfx('lock'); else if (this.lockK < 1 && this.lockV) { this.beepT = (this.beepT || 0) - dt; if (this.beepT <= 0) { this.beepT = 0.16; sfx('seek'); } } }
  }
  /** A seeker, at the locked target or straight ahead. */
  dart(q, dir, o = {}) { const K = seekerOf(this) || SEEKERS.cos, cost = K.id === 'int' ? 2 : 1; if (this.dartT > 0 || this.darts < cost) { if (this.darts < cost && CT.altP) { sfx('empty'); if (cost > 1 && this.darts) say('AN INTEGRAL TAKES TWO', 1.1); } return false; } if (this.lockU && this.lockK < 1) say('NO LOCK YET. IT FLIES STRAIGHT ON', 1.1); this.darts -= cost; this.dartT = 0.32 * cost; const dx = dir.x, dy = dir.y, dz = dir.z; /* copied first: dir may be the same scratch vector */ this.spot(q[0] * this.side2, q[1], q[2], _s1); this.side2 = -this.side2; const s = Math.hypot(this.v.x, this.v.y, this.v.z); SHOT.fire(Object.assign({ k: 'dart', x: _s1.x, y: _s1.y, z: _s1.z, dx, dy, dz, speed: (o.base || 190) * sk(K, 'speed') + s * 0.75, dmg: tune.dart_damage * upK.guns() * upK.seek() * sk(K, 'damage'), side: 'you', by: this, life: 9, blast: 6 * sk(K, 'blast'), turn: tune.seeker_turn * 1.5 * sk(K, 'turn'), fool: sk(K, 'fool'), target: this.lockK >= 1 ? this.lockU : null, c: K.col, len: K.len, w: K.w, mine: true }, o)); sfx('dart', this.p.x, this.p.y, this.p.z); VIEW.shake = Math.min(1, VIEW.shake + 0.12); return true; }
  reloadDarts(dt, n) { this.dartTop = n; this.dartT = Math.max(0, this.dartT - dt); if (this.darts < n) { this.dartN = (this.dartN || 0) + dt / (tune.dart_reload * 2.4); if (this.dartN >= 1) { this.dartN = 0; this.darts++; } } }
  flares(dt, on) { this.flareC = Math.max(0, this.flareC - dt); if (!on || this.flareC > 0) return; this.flareC = tune.flare_reload; this.flareT = 1.8; for (let i = 0; i < 7; i++) { const a = rng() * TAU; FLARES.push({ x: this.p.x, y: this.p.y - 1, z: this.p.z, vx: this.v.x * 0.35 + Math.cos(a) * 16, vy: this.v.y * 0.3 + 3 + rng() * 6, vz: this.v.z * 0.35 + Math.sin(a) * 16, t: 1.8 + rng() * 0.6 }); } sfx('flare', this.p.x, this.p.y, this.p.z); events.push('flares'); }
  exit() { for (const [x, z] of [[2.6 + this.r * 0.6, 0], [-2.6 - this.r * 0.6, 0], [0, -4 - this.r], [0, 4 + this.r]]) { this.spot(x, 0, z, _s1); const y = groundAt(_s1.x, _s1.z, this.p.y + 1.2, 0.8); if (Math.abs(y - this.p.y) > 4 || seaAt(_s1.x, _s1.z) > y + 0.7) continue; const c = { x: _s1.x, z: _s1.z }; if (pushOut(c, 0.5, y + 0.1, y + 1.8, 0.4) && Math.hypot(c.x - _s1.x, c.z - _s1.z) > 1.2) continue; if (solidAt(c.x, y + 1.4, c.z)) continue; return { x: c.x, y, z: c.z }; } return null; }
  step(dt) { if (this.M.spin) this.M.spin(dt, 0); }
}
const speedOf = u => Math.hypot(u.v.x, u.v.y, u.v.z);

// ---- Wheels and tracks -------------------------------------------------------------------------------------------------------------------------
const onRoad = (x, z) => { const o = Math.round((z + HALF) / CELL) * GV + Math.round((x + HALF) / CELL); if (LAND.near[o] < 11) return true; if (MAP.field) for (const b of FIELD.bridges) if (Math.abs(x - b.x) < b.l / 2 + 6 && Math.abs(z - b.z) < b.w / 2 + 1) return true; if (Math.max(Math.abs(x - CITY.x), Math.abs(z - CITY.z)) < CITY.half + 10) return true; for (const s of STRIPS) if (Math.abs(x - s.x) < s.hl && Math.abs(z - s.z) < s.hw) return true; for (const a of APRONS) if (Math.abs(x - a[0]) < a[2] && Math.abs(z - a[1]) < a[3]) return true; return false; };
const _pt = { x: 0, z: 0 };
const ROCK = { nx: 0, nz: 0 }; // which way the rock last pushed
/** Keeps a ball of radius r out of cave walls. up: how high above p its middle is. */
function rockPush(p, r, up, v) {
  const c = caveOf(p.x, p.z); if (!c || heightAt(p.x, p.z) < p.y + up + 0.5) return 0; const y = p.y + up, d = c.sdf(p.x, y, p.z); if (d < -r) return 0;
  const e = 0.5; let gx = c.sdf(p.x + e, y, p.z) - c.sdf(p.x - e, y, p.z), gz = c.sdf(p.x, y, p.z + e) - c.sdf(p.x, y, p.z - e); const l = Math.hypot(gx, gz) || 1; gx /= l; gz /= l; ROCK.nx = -gx; ROCK.nz = -gz; const k = Math.min(d + r, 1.5); p.x -= gx * k; p.z -= gz * k; const vn = v.x * gx + v.z * gz; if (vn > 0) { v.x -= gx * vn * 1.15; v.z -= gz * vn * 1.15; return vn; } return 0;
}
/** Moves something on wheels, tracks or feet: over the ground, off ramps, out of walls. o: r, L (half its length), tall. Returns how hard it ran into something. */
function travel(u, dt, o) {
  const p = u.p, v = u.v, sp = Math.hypot(v.x, v.z), cave = caveOf(p.x, p.z), under = cave && heightAt(p.x, p.z) > p.y + 2; let hit = 0; u.bumpX = u.bumpZ = 0; if (u.gy == null) { u.gy = p.y; u.climb = 0; u.air = 0; }
  if (!under && sp > 0.5) { // a cliff is a wall
    const nx = p.x + v.x * dt, nz = p.z + v.z * dt, h = heightAt(nx, nz); if (!cave && h - Math.max(p.y, u.gy) > 0.7 + sp * dt * 1.25 && !u.air) { normalAt(nx, nz, _nrm); const l = Math.hypot(_nrm.x, _nrm.z) || 1, ax = _nrm.x / l, az = _nrm.z / l, vn = v.x * ax + v.z * az; if (vn < 0) { hit = -vn; v.x -= ax * vn * 1.3; v.z -= az * vn * 1.3; u.bumpX = ax; u.bumpZ = az; } }
  }
  const s = Math.sin(u.yaw), c = Math.cos(u.yaw), ends = o.L ? 2 : 1, parts = Math.max(1, Math.ceil(sp * dt / (o.r * 0.95))), tail = ends > 1 && v.x * s + v.z * c < 0; let nx = 0, nz = 0; // something thin and very fast moves in parts, or it would be through a wall before it touched it
  for (let j = 0; j < parts; j++) for (let k = 0; k < ends; k++) {
    if (!k) { p.x += v.x * dt / parts; p.z += v.z * dt / parts; nx = nz = 0; } const i = tail ? 1 - k : k; // the end that goes ahead comes first
    const e = o.L ? (i ? -o.L : o.L) : 0; _pt.x = p.x + s * e; _pt.z = p.z + c * e; const x0 = _pt.x, z0 = _pt.z, met = pushOut(_pt, o.r, p.y + 0.2, p.y + o.tall, o.step || 0.45);
    if (met && k && nx * PUSH.nx + nz * PUSH.nz < -0.5) u.over = i + 1; else if (!met && u.over === i + 1) u.over = 0; /* a wall got between nose and tail, both push against each other: it may pass under the end that follows, or the two would never come apart */ if (met && !k) { nx = PUSH.nx; nz = PUSH.nz; }
    if (met && u.over !== i + 1) { p.x += _pt.x - x0; p.z += _pt.z - z0; const vn = v.x * PUSH.nx + v.z * PUSH.nz; if (vn < 0) { hit = Math.max(hit, -vn); v.x -= PUSH.nx * vn * 1.25; v.z -= PUSH.nz * vn * 1.25; u.bumpX = PUSH.nx; u.bumpZ = PUSH.nz; if (o.L) u.yaw += (c * PUSH.nx - s * PUSH.nz) * (i ? -1 : 1) * Math.min(0.05, 0.004 - vn * 0.003) * tune.wall_turn; } }
    if (cave) { _pt.x = p.x + s * e; _pt.y = p.y; _pt.z = p.z + c * e; const x1 = _pt.x, z1 = _pt.z, k = rockPush(_pt, o.r, Math.min(1.6, o.tall * 0.7), v); p.x += _pt.x - x1; p.z += _pt.z - z1; if (k > 0) { hit = Math.max(hit, k); u.bumpX = ROCK.nx; u.bumpZ = ROCK.nz; if (o.L) u.yaw += (c * ROCK.nx - s * ROCK.nz) * (i ? -1 : 1) * Math.min(0.05, 0.004 + k * 0.003) * tune.wall_turn; } }
  }
  const y0 = p.y, g = groundAt(p.x, p.z, Math.max(y0, u.gy) + 0.05, o.step || 0.55), rise = (g - u.gy) / dt; v.y -= tune.gravity * dt;
  if (u.air > 0) { p.y += v.y * dt; if (p.y <= g) { const fall = v.y - clamp(rise, -25, 25); p.y = g; u.air = 0; u.landed = -fall; u.climb = clamp(rise, -12, 14); v.y = u.climb; } else u.air += dt; }
  else if (u.climb - rise > (o.fly || 4.5) && g < y0 - 0.12) { u.air = dt; v.y = Math.min(u.climb, 22); p.y = y0 + v.y * dt; if (p.y < g) p.y = g; }
  else { p.y = g; u.climb = damp(u.climb, clamp(rise, -30, 30), 14, dt); v.y = u.climb; }
  u.gy = g; if (!u.air && !GROUND_BOX && !under) { const n = normalAt(p.x, p.z, _nrm); if (n.y < 0.72) { const k = (0.72 - n.y) * 70 * dt; v.x += n.x * k * 1.6; v.z += n.z * k * 1.6; } } return hit;
}
/** The tilt of the ground under something L long and B wide each way, eased. Sets u.gp (nose up) and u.gr (right side down). */
function settle(u, L, B, k, dt) {
  const p = u.p, s = Math.sin(u.yaw), c = Math.cos(u.yaw); if (u.gp == null) u.gp = u.gr = 0;
  if (u.air > 0.06) { const h = Math.hypot(u.v.x, u.v.z); u.gp = damp(u.gp, clamp(Math.atan2(u.v.y, h + 8) * 0.8, -0.6, 0.5), 1.6, dt); u.gr = damp(u.gr, 0, 1.5, dt); return; }
  const y = p.y + 0.6, f = groundAt(p.x + s * L, p.z + c * L, y), b = groundAt(p.x - s * L, p.z - c * L, y), l = groundAt(p.x + c * B, p.z - s * B, y), r = groundAt(p.x - c * B, p.z + s * B, y);
  u.gp = damp(u.gp, clamp(Math.atan2(f - b, 2 * L), -0.8, 0.8), k, dt); u.gr = damp(u.gr, clamp(Math.atan2(l - r, 2 * B), -0.7, 0.7), k, dt);
}
/** Runs into other things on the ground: small ones are thrown aside, big ones push back. */
function ram(u, r, power) {
  const v = u.v, sp = Math.hypot(v.x, v.z); for (const w of GAME.units) {
    if (w === u || !w.on || w.ghost || w.side === u.side || w.side === 'none' && (w.kind === 'foot' || !(w instanceof Machine))) continue; const dx = w.p.x - u.p.x, dz = w.p.z - u.p.z, d = Math.hypot(dx, dz), R = r + w.r; if (d > R || d < 1e-3 || Math.abs(w.my - u.my) > 3 + w.r) continue; const nx = dx / d, nz = dz / d, vn = (v.x - w.v.x) * nx + (v.z - w.v.z) * nz;
    if (w.small) { if (vn > 6) SHOT.strike(w, vn * 7 * power, { mine: false, by: u, side: u.side }, w.p.x, w.my, w.p.z); if (w.push && vn > 2) w.push(nx * vn, 4, nz * vn); continue; }
    const k = R - d; u.p.x -= nx * k; u.p.z -= nz * k; if (vn > 0) { v.x -= nx * vn * 1.1; v.z -= nz * vn * 1.1; if (vn > 8) { const o = { by: u, x: (u.p.x + w.p.x) / 2, y: u.my, z: (u.p.z + w.p.z) / 2 }; w.hurt((vn - 6) * 3.4 * power, o); u.hurt((vn - 8) * 1.4 / power, { by: null, x: o.x, z: o.z }); sfx('crash', o.x, o.y, o.z); FX.burst(o.x, o.y, o.z, 20, 12, FX_HOT); } }
  }
}

const CARS = { // three street cars, by what they are like
  vector: { name: 'VECTOR', speed: 1, accel: 1, turn: 1, grip: 1, hp: 1, gun: 1, cost: 0, r: 1.05, L: 0.9, say: 'Low, quick and honest.' },
  comet: { name: 'COMET', speed: 1.12, accel: 1.3, turn: 1.12, grip: 0.95, hp: 0.62, gun: 0.8, cost: 900, r: 0.75, L: 0.8, bike: true, say: 'A bike. Fastest on the road, and thinnest.', view: 0.92 },
  titan: { name: 'TITAN', speed: 0.86, accel: 0.9, turn: 0.86, grip: 1.15, hp: 1.8, gun: 1.7, cost: 1400, r: 1.35, L: 0.8, say: 'Slow to start, happy to be shot at.', view: 1.42 },
};
class Car extends Machine {
  constructor(id, o) { const K = CARS[id] || CARS.vector; super('car', MODEL.car(id, o.paint, o.glow || 0x19e3ff), Object.assign({ name: K.name, hp: tune.car_hp * K.hp, r: 1.5, h0: 0.6, h1: 1 }, o)); this.id = id; this.K = K; this.cam = { back: 6.8, up: 2.2, pitch: -0.14, fov: 64, near: 0.3, nose: [1.34, 0.35] }; this.snd = 'car'; this.steer = this.wr = this.slide = this.lp = this.lr = this.aLong = this.aLat = this.rollA = 0; this.skT = 0; this.wetT = 0; }
  steerView(dt) { const sp = Math.hypot(this.v.x, this.v.z), f = this.v.x * Math.sin(this.yaw) + this.v.z * Math.cos(this.yaw); if (VIEW.still > 0.9) { const t = sp > 5 && f > 0 ? this.yaw + clamp(angDiff(Math.atan2(this.v.x, this.v.z), this.yaw), -0.7, 0.7) * 0.6 : this.yaw; VIEW.yaw += angDiff(t, VIEW.yaw) * (1 - Math.exp(-dt * (sp > 5 ? 5.2 : 2.4))); VIEW.pitch = damp(VIEW.pitch, this.cam.pitch + clamp(this.gp || 0, -0.4, 0.4) * 0.75, 4, dt); } this.wide = 15 * smooth(20, 85, sp) + (this.hot ? 6 : 0); this.leanView = this.K.bike ? this.rollA * 0.12 : -this.aLat * 0.0012; }
  drive(dt, c) {
    const K = this.K, E = upK.engine(), v = this.v, s = Math.sin(this.yaw), co = Math.cos(this.yaw), road = onRoad(this.p.x, this.p.z) || caveOf(this.p.x, this.p.z), th = c.my, ground = !(this.air > 0.05); let vf = v.x * s + v.z * co, vs = -v.x * co + v.z * s; const vf0 = vf, hot = this.hot = this.burning(dt, c.boost && th > 0), hand = c.jump, top = tune.car_speed * K.speed * E * (hot ? tune.car_boost : 1) * (road ? 1 : 0.84), wet = this.wetT > 0;
    this.steer = damp(this.steer, c.mx, 10, dt);
    if (ground) {
      if (th > 0) { if (vf < top) vf = Math.min(top, vf + tune.car_accel * K.accel * E * th * (1.08 - Math.pow(clamp(vf / top, 0, 1), 2)) * (hot ? 1.9 : 1) * (road ? 1 : 0.8) * dt); else vf = damp(vf, top, 0.9, dt); } else if (th < 0) vf = vf > 1 ? Math.max(0, vf + tune.car_brake * th * dt) : Math.max(-17, vf + tune.car_accel * 0.7 * th * dt); else vf -= vf * 0.3 * dt; if (hand) vf -= Math.sign(vf) * Math.min(Math.abs(vf), 13 * dt); vf -= Math.sin(this.gp || 0) * tune.gravity * 0.75 * dt; if (wet) vf -= vf * 1.6 * dt; /* left alone it stays where it is, on a slope too */ if (!th && Math.abs(vf) < 1.6 && Math.abs(this.gp || 0) < 0.6) vf = 0;
      const grip = (hand ? tune.car_slide_grip : tune.car_grip * (Math.abs(vs) > 9 ? 0.55 : 1)) * K.grip * (road ? 1 : 0.7), k = Math.exp(-grip * dt), lost = Math.abs(vs) * (1 - k); vs *= k; vf += Math.sign(vf) * lost * 0.45;
      const a = Math.abs(vf), f = Math.max(clamp(a / 9, 0, 1) / (1 + Math.pow(a / 60, 2) * 0.85), this.bumpT > 0 && Math.abs(th) > 0.1 ? 0.5 : 0) /* pinned against a wall it can still swing its nose */, want = -this.steer * tune.car_turn * K.turn * f * (vf < -0.5 ? -1 : 1) * (hand ? 1.5 : 1); this.wr = damp(this.wr, want, hand ? 6 : 9, dt);
    } else { this.wr = damp(this.wr, -this.steer * 0.8, 2, dt); }
    v.x = s * vf - co * vs; v.z = co * vf + s * vs; this.yaw += this.wr * dt; this.slide = ground ? Math.abs(vs) : 0; this.vf = vf; this.vs = vs;
    const hit = travel(this, dt, { r: K.r, L: K.L, tall: 1.5, fly: 5 }); this.bumpT = hit > 0.1 ? 0.35 : Math.max(0, (this.bumpT || 0) - dt); settle(this, 1.4, 0.85, 11, dt); this.crash(hit); if (this.landed) { if (this.landed > 7) { sfx('land', this.p.x, this.p.y, this.p.z); VIEW.shake = Math.min(1, VIEW.shake + this.landed * 0.02); this.dust(12); this.lp -= 0.05; } if (this.landed > 26) this.hurt((this.landed - 26) * 3, { by: null }); this.landed = 0; }
    ram(this, 1.7, this.id === 'titan' ? 1.6 : 1); SCAT.smash(this.p.x, this.p.y, this.p.z, 1.3, v.x, v.z); this.water(dt);
    this.aLong = damp(this.aLong, clamp((vf - vf0) / dt, -45, 45), 8, dt); this.aLat = damp(this.aLat, clamp(this.wr * vf, -50, 50), 8, dt); this.lp = damp(this.lp, clamp(this.aLong * 0.0016, -0.07, 0.05), 9, dt); this.rollA = damp(this.rollA, K.bike ? clamp(-this.aLat * 0.024, -0.75, 0.75) : clamp(this.aLat * 0.0021, -0.09, 0.09), 9, dt); setPose(this.q, this.yaw, (this.gp || 0) + this.lp, (this.gr || 0) + this.rollA);
    if (ground && (this.slide > 6 || hand && Math.abs(vf) > 8)) { for (const w of [-1, 1]) { this.spot(w * (K.bike ? 0 : 0.86), 0, -1.06, _s1); const L = this['sk' + w]; if (L && this.skT > 0) SKID.add(L[0], L[1], L[2], _s1.x, _s1.y, _s1.z, 0.14, hot ? FXC.mag : FXC.cyan, Math.min(0.7, this.slide * 0.045)); this['sk' + w] = [_s1.x, _s1.y, _s1.z]; if (vr() < 0.4) FX.spark(_s1.x, _s1.y + 0.1, _s1.z, v.x * 0.2 + (vr() - 0.5) * 3, 1 + vr() * 2, v.z * 0.2 + (vr() - 0.5) * 3, 0.7, FXC.dust, { size: 1.6, grav: -0.5, drag: 2 }); } this.skT = 0.1; } else this.skT -= dt; if (!road && ground && Math.abs(vf) > 14 && vr() < 0.5) this.dust(1);
    this.gunT -= dt; if (c.fire && this.gunT <= 0) { this.gunT = 0.1; const f = _s2.set(0, 0, 1).applyQuaternion(this.q), u = nearest(this.p.x, this.p.y + 0.8, this.p.z, f.x, f.y, f.z, 0.3, 260), side = this.side2; this.side2 = -side; if (u) this.lead(u, 460, _s3); else _s3.set(this.p.x + f.x * 200, this.p.y + 0.6 + f.y * 200, this.p.z + f.z * 200); this.bolts([[side * 0.55, 0.62, 2]], _s3.x, _s3.y, _s3.z, tune.gun_damage * K.gun); }
    this.good(dt, ground && !wet && vf > 5 && !(this.bumpT > 0)); if (c.reload) this.right();
  }
  crash(hit) { if (hit > 6) { sfx('crash', this.p.x, this.p.y, this.p.z); FX.burst(this.p.x - this.bumpX * 1.2, this.p.y + 0.7, this.p.z - this.bumpZ * 1.2, 8 + hit, 6 + hit * 0.4, FX_HOT, { size: 0.4 }); VIEW.shake = Math.min(1.1, VIEW.shake + hit * 0.016); if (hit > 12) this.hurt((hit - 12) * 0.9, { by: null }); } }
  dust(n) { for (let i = 0; i < n; i++) FX.spark(this.p.x + (vr() - 0.5) * 2, this.p.y + 0.2, this.p.z + (vr() - 0.5) * 2, this.v.x * 0.15 + (vr() - 0.5) * 4, 1 + vr() * 2.5, this.v.z * 0.15 + (vr() - 0.5) * 4, 0.9, FXC.dust, { size: 2.2, grav: 0, drag: 1.6 }); }
  water(dt) { const d = caveOf(this.p.x, this.p.z) ? -1 : seaAt(this.p.x, this.p.z) - this.p.y; if (d > 0.45) { this.wetT += dt; if (vr() < 0.6) FX.spark(this.p.x + (vr() - 0.5) * 2, this.p.y + d, this.p.z + (vr() - 0.5) * 2, (vr() - 0.5) * 6, 3 + vr() * 5, (vr() - 0.5) * 6, 0.6, FXC.foam, { size: 0.9 }); if (d > 1.5) { this.hurt(tune.car_hp * 0.08, { by: null }); if (this.on) { this.right(); say(this.kind === 'tank' ? 'TANKS DO NOT FLOAT' : this.K.bike ? 'BIKES DO NOT FLOAT' : 'CARS DO NOT FLOAT', 1.8); } this.wetT = 0; } } else this.wetT = 0; }
  step(dt) { if (this.idle || this.parked) { this.v.x *= 0.94; this.v.z *= 0.94; } }
  animate(a, dt) { const M = this.M, w = (this.vf || 0) * dt; for (const q of M.wheels) { q.spin.rotation.x += w / q.r; if (q.front) q.piv.rotation.y = -this.steer * 0.42; } if (M.burn) M.burn(this === GAME.you && this.on ? (this.hot ? 2.2 : CT.my > 0 ? 0.55 : 0) : 0); if (M.pad) M.pad.material.opacity = this.air > 0.2 ? 0.15 : 0.6; }
  arrows() { const g = this.M.g.position, v = this.v, sp = Math.hypot(v.x, v.z), y = g.y + 1.1; if (sp > 3) VEC.draw(g.x, y, g.z, v.x * 0.12, 0, v.z * 0.12, FXC.cyan, 'v', 0.8); const a = this.wr * (this.vf || 0); if (Math.abs(a) > 3) { const c = Math.cos(this.yaw), s = Math.sin(this.yaw); VEC.draw(g.x, y, g.z, c * a * 0.075, 0, -s * a * 0.075, FXC.mag, 'a', 0.8); } }
  maths() { const v = Math.abs(this.vf || 0), w = Math.abs(this.wr), r = w > 0.04 ? v / w : 0; return { head: 'Turning', eq: 'a = v² / r', rows: [['v', fmt(v, 1) + ' m/s'], ['r', r ? fmt(r) + ' m' : '∞'], ['a', fmt(v * w, 1) + ' m/s²']], hot: v * w > 30 }; }
}

class Tank extends Machine {
  constructor(o) { super('tank', MODEL.tank(o.paint), Object.assign({ name: 'AXIOM', hp: tune.tank_hp, r: 2.5, h0: 0.8, h1: 1.8, big: 2 }, o)); this.cam = { back: 11, up: 4.2, pitch: -0.1, fov: 60, near: 0.3, nose: [3.5, 1.4] }; this.snd = 'tank'; this.aims = true; this.ty = this.yaw; this.tp = 0; this.ly = this.lp = 0; this.pl = [0, 0]; this.kick = 0; this.kv = 0; this.shellT = 0; this.arc = []; this.vf = 0; this.wr = 0; this.wetT = 0; this.rgU = null; this.rgT = 0; }
  drive(dt, c) {
    const E = upK.engine(), v = this.v, s = Math.sin(this.yaw), co = Math.cos(this.yaw), hot = this.hot = this.burning(dt, c.boost && c.my > 0), top = tune.tank_speed * E * (hot ? 1.45 : 1); let vf = v.x * s + v.z * co, vs = -v.x * co + v.z * s; const want = c.my > 0 ? top * c.my : top * 0.55 * c.my; this.zoomed = c.alt2 ? 0.45 : 0;
    if (!(this.air > 0.05)) { const a = tune.tank_accel * E * (Math.sign(want) !== Math.sign(vf) || !want ? 1.7 : 1) * (hot ? 1.7 : 1); vf = approach(vf, want, a * dt); vf -= Math.sin(this.gp || 0) * tune.gravity * 0.4 * dt; vs *= Math.exp(-9 * dt); this.wr = damp(this.wr, -c.mx * tune.tank_turn * (1 - 0.3 * Math.abs(vf) / top), 8, dt); }
    v.x = s * vf - co * vs; v.z = co * vf + s * vs; this.yaw += this.wr * dt; this.vf = vf; if (WOODS.ready && Math.abs(vf) > 1.5) { const f = Math.sign(vf), n = WOODS.fell(this.p.x + s * f * 1.6, this.p.z + co * f * 1.6, 2.3, v.x, v.z); if (n) { VIEW.shake = Math.min(1, VIEW.shake + 0.18 * n); v.x *= 0.94; v.z *= 0.94; } } const hit = travel(this, dt, { r: 1.9, L: 1.7, tall: 2.4, step: 0.9, fly: 7 }); settle(this, 2.7, 1.8, 8, dt); if (hit > 8) { sfx('crash', this.p.x, this.p.y, this.p.z); VIEW.shake = Math.min(1, VIEW.shake + 0.2); } if (this.landed) { if (this.landed > 6) { sfx('land', this.p.x, this.p.y, this.p.z); VIEW.shake = Math.min(1, VIEW.shake + 0.25); } this.landed = 0; }
    ram(this, 2.7, 3); SCAT.smash(this.p.x, this.p.y, this.p.z, 2.5, v.x, v.z); this.crush(); Car.prototype.water.call(this, dt); if (!this.on) return; this.good(dt, !(this.air > 0.05) && !(this.wetT > 0) && vf > 3 && hit < 0.1); if (c.reload) this.right();
    this.kv += (-this.kick * 90 - this.kv * 9) * dt; this.kick += this.kv * dt; setPose(this.q, this.yaw, (this.gp || 0) + this.kick, this.gr || 0);
    // The turret turns to where you look; the gun lifts until the arc comes down there. Aim beside an enemy, to lead it, and its range is used, not the hill's behind it.
    let A = VIEW.aim, nb = null; const eye = VIEW.at, dv = VIEW.dir, on = A.u; if (!on) nb = nearest(eye.x, eye.y, eye.z, dv.x, dv.y, dv.z, 0.16, 700); if (on || nb) { this.rgU = on || nb; this.rgT = tune.range_keep; } else if (this.rgT > 0) { this.rgT -= dt; const w = this.rgU, x = w.p.x - eye.x, y = w.my - eye.y, z = w.p.z - eye.z, l = Math.hypot(x, y, z); if (w.on && l < 700 && (x * dv.x + y * dv.y + z * dv.z) / l > 0.94) nb = w; } /* the circle runs ahead of it: its distance still counts for a while */ if (nb) { const d = Math.hypot(nb.p.x - eye.x, nb.my - eye.y, nb.p.z - eye.z); if (d < A.d) A = { x: eye.x + dv.x * d, y: eye.y + dv.y * d, z: eye.z + dv.z * d, d, u: null }; }
    this.spot(0, 2.1, -0.45, _s1); const bx = _s1.x, by = _s1.y, bz = _s1.z, dx = A.x - bx, dz = A.z - bz, R = Math.max(4, Math.hypot(dx, dz)), V = tune.shell_speed, g = tune.gravity, up = A.y - by, disc = V * V * V * V - g * (g * R * R + 2 * up * V * V), el = disc > 0 ? Math.atan((V * V - Math.sqrt(disc)) / (g * R)) : 0.7;
    const wy = Math.atan2(dx, dz), t = tune.turret_turn; this.ty += clamp(angDiff(wy, this.ty), -t * dt, t * dt); this.tp = approach(this.tp, clamp(el, -0.3, 0.62), 1.5 * dt); dirOf(this.ty, this.tp, _s2); const d = _s2, bl = clamp((rayWorld.solid || rayWorld)(bx, by, bz, d.x, d.y, d.z, 6) - 0.4, 0.5, 5.6) /* a barrel that touches a wall fires at the wall, not behind it */, mx = bx + d.x * bl, my = by + d.y * bl, mz = bz + d.z * bl;
    this.pl = [this.ly, this.lp]; _s3.copy(d).applyQuaternion(_q1.copy(this.q).invert()); this.ly += angDiff(Math.atan2(_s3.x, _s3.z), this.ly); this.lp = Math.asin(clamp(_s3.y, -1, 1)); this.off = Math.abs(angDiff(wy, this.ty)) + Math.abs(this.tp - clamp(el, -0.3, 0.62));
    this.trace(mx, my, mz, d.x * V, d.y * V, d.z * V); const end = this.arc[this.arc.length - 1], low = (A.u || nb) && disc > 0 && A.d < 900 && this.off < 0.02 && end.end && Math.hypot(end.x - bx, end.z - bz) < R - 9; this.maskT = clamp((this.maskT || 0) + (low ? dt : -2 * dt), 0, 0.4); /* the ring sees over a hill that the barrel does not */ this.trig = c.fireP ? tune.fire_buffer : Math.max(0, (this.trig || 0) - dt); /* a press a moment too early still counts */ this.shellT = Math.max(0, this.shellT - dt); this.gunT -= dt;
    if ((c.fire || this.trig > 0) && this.shellT <= 0) { this.trig = 0; this.shellT = tune.shell_reload; SHOT.fire({ k: 'shell', x: mx, y: my, z: mz, dx: d.x, dy: d.y, dz: d.z, speed: V, dmg: tune.shell_damage * upK.guns(), side: 'you', by: this, life: 8, blast: 8, grav: 1, c: FXC.amber, len: 6, w: 0.22, mine: true }); this.kv += 1.1 * Math.cos(angDiff(this.ty, this.yaw)); VIEW.shake = Math.min(1.1, VIEW.shake + 0.45); sfx('cannon', mx, my, mz); FX.flash(mx, my, mz, FX_HOT, 200, 0.12); for (let i = 0; i < 16; i++) FX.spark(mx, my, mz, d.x * 24 * vr() + (vr() - 0.5) * 9, d.y * 20 * vr() + (vr() - 0.5) * 9, d.z * 24 * vr() + (vr() - 0.5) * 9, 0.4, FX_HOT, { size: 1.4, grav: 0, drag: 5 }); rumble(0.8, 0.15); v.x -= d.x * 1.6; v.z -= d.z * 1.6; }
    if (c.alt && this.gunT <= 0) { this.gunT = 0.085; const u = A.u || nearest(eye.x, eye.y, eye.z, dv.x, dv.y, dv.z, 0.035 + c.soft * 0.05, 500); if (u) this.lead(u, 460, _s3); else _s3.set(A.x, A.y, A.z); _s1.set(bx + d.x * 2.6 - d.z * 0.42, by + 0.1, bz + d.z * 2.6 + d.x * 0.42); const ex = _s3.x - _s1.x, ey = _s3.y - _s1.y, ez = _s3.z - _s1.z, l = Math.hypot(ex, ey, ez) || 1, sp = 0.006; SHOT.fire({ k: 'bolt', x: _s1.x, y: _s1.y, z: _s1.z, dx: ex / l + (rng() - 0.5) * sp, dy: ey / l + (rng() - 0.5) * sp, dz: ez / l + (rng() - 0.5) * sp, speed: 460, dmg: tune.gun_damage * 0.9 * upK.guns(), side: 'you', by: this, life: 2.2, c: FXC.cyan, len: 7, w: 0.09, mine: true }); sfx('gun', this.p.x, this.p.y, this.p.z); }
  }
  /** Tracks go through crates. */
  crush() { if (Math.hypot(this.v.x, this.v.z) < 4) return; const f = this.vf > 0 ? 3.2 : -3.2, x = this.p.x + Math.sin(this.yaw) * f, z = this.p.z + Math.cos(this.yaw) * f; SCAT.each(x, z, 3, e => { if (e.on && e.k === 'crate' && Math.hypot(e.x - x, e.z - z) < 2.4 + e.s * 0.8 && Math.abs(e.y - this.p.y) < 2) { e.on = false; if (e.box) e.box.on = false; SCAT.dirty = true; FX.shatter(e.x, e.y, e.z, 1.1, FXC.cyan, 20); sfx('crash', e.x, e.y, e.z); } }); }
  /** Follows the shell's path before it is fired: the HUD draws it. */
  trace(x, y, z, vx, vy, vz) { const L = this.arc; L.length = 0; for (let i = 0; i < 70; i++) { const dt = i < 16 ? 0.025 : 0.07; /* short steps first: a hilltop close to the barrel counts */ L.push({ x, y, z }); const nx = x + vx * dt, ny = y + vy * dt, nz = z + vz * dt; vy -= tune.gravity * dt; if (ny < Math.max(floorAt(nx, nz, ny), i > 2 ? seaAt(nx, nz) : -99)) { L.push({ x: nx, y: Math.max(floorAt(nx, nz, y), 0.1), z: nz, end: true }); break; } x = nx; y = ny; z = nz; } }
  step(dt) { this.v.multiplyScalar(0.9); }
  animate(a, dt) { const M = this.M; M.turret.rotation.y = lerp(this.pl[0], this.ly, a); M.gun.rotation.x = -lerp(this.pl[1], this.lp, a); const k = this.shellT > tune.shell_reload - 0.35 ? (this.shellT - tune.shell_reload + 0.35) / 0.35 : 0; M.gun.position.z = 1.45 - k * 0.8; const w = this.wr * 1.9; if (Math.abs(this.vf) > 0.05 || Math.abs(w) > 0.05) M.tracks((this.vf - w) * dt, (this.vf + w) * dt); if (Math.abs(this.vf) > 6 && !(this.air > 0) && vr() < 0.5) Car.prototype.dust.call(this, 1); }
  arrows() { const g = this.M.g.position, v = this.v; if (Math.hypot(v.x, v.z) > 2) VEC.draw(g.x, g.y + 3.2, g.z, v.x * 0.25, 0, v.z * 0.25, FXC.cyan, 'v', 1); }
  maths() { const L = this.arc, e = L[L.length - 1], R = e ? Math.hypot(e.x - this.p.x, e.z - this.p.z) : 0; return { head: 'The shell’s arc', eq: 'y = x tan θ − g x² / 2v² cos² θ', rows: [['θ', fmt(this.tp / DEG, 1) + '°'], ['v', fmt(tune.shell_speed) + ' m/s'], ['x', fmt(R) + ' m']] }; }
}

// ---- Water -------------------------------------------------------------------------------------------------------------------------------------------
class Boat extends Machine {
  constructor(o) { super('boat', MODEL.boat(o.paint), Object.assign({ name: 'HARMONIC', hp: tune.boat_hp, r: 2.6, h0: 0.8, h1: 1.6, big: 1 }, o)); this.cam = { back: 12, up: 4.4, pitch: -0.12, fov: 62, near: 0.3, nose: [2.7, 1.8] }; this.snd = 'boat'; this.aims = true; this.wr = this.bp = this.br = this.vf = 0; this.gy2 = this.gp2 = 0; this.pl = [0, 0]; this.wk = 0; this.p.y = seaAt(this.p.x, this.p.z) - 0.1; this.keep(); }
  drive(dt, c) {
    const E = upK.engine(), v = this.v, s = Math.sin(this.yaw), co = Math.cos(this.yaw), hot = this.hot = this.burning(dt, c.boost && c.my > 0), top = tune.boat_speed * E * (hot ? 1.45 : 1), p = this.p; let vf = v.x * s + v.z * co, vs = -v.x * co + v.z * s;
    if (c.my > 0) vf += tune.boat_accel * E * c.my * (1.05 - clamp(vf / top, 0, 1.2)) * (hot ? 2 : 1) * dt; else if (c.my < 0) vf = Math.max(-9, vf + tune.boat_accel * (vf > 0 ? 1.7 : 0.6) * c.my * dt); vf -= vf * (c.my > 0 ? 0.05 : 0.45) * dt; if (vf > top) vf = damp(vf, top, 1, dt); const f = clamp(Math.abs(vf) / 10, 0.15, 1); this.wr = damp(this.wr, -c.mx * tune.boat_turn * f * (vf < -1 ? -1 : 1) * (c.jump ? 1.5 : 1), 3.6, dt); vs *= Math.exp(-(c.jump ? 0.9 : 2.3) * dt); if (c.jump) vf -= vf * 0.5 * dt;
    this.yaw += this.wr * dt; v.x = s * vf - co * vs; v.z = co * vf + s * vs; this.vf = vf; p.x += v.x * dt; p.z += v.z * dt; let hit = 0;
    for (const e of [2.6, -2.2]) { _pt.x = p.x + s * e; _pt.z = p.z + co * e; const x0 = _pt.x, z0 = _pt.z; if (pushOut(_pt, 1.7, p.y - 0.4, p.y + 2, 0.1)) { p.x += _pt.x - x0; p.z += _pt.z - z0; const vn = v.x * PUSH.nx + v.z * PUSH.nz; if (vn < 0) { hit = Math.max(hit, -vn); v.x -= PUSH.nx * vn * 1.35; v.z -= PUSH.nz * vn * 1.35; } } }
    const h = heightAt(p.x + s * 2.4, p.z + co * 2.4); if (h > -0.9) { normalAt(p.x + s * 2.4, p.z + co * 2.4, _nrm); const l = Math.hypot(_nrm.x, _nrm.z) || 1, ax = _nrm.x / l, az = _nrm.z / l, vn = v.x * ax + v.z * az, k = clamp(h + 0.9, 0, 3); p.x += ax * k * 6 * dt; p.z += az * k * 6 * dt; if (vn < 0) { hit = Math.max(hit, -vn * 0.7); v.x -= ax * vn * 1.2; v.z -= az * vn * 1.2; } }
    if (hit > 7) { sfx('crash', p.x, p.y, p.z); VIEW.shake = Math.min(1, VIEW.shake + hit * 0.015); this.hurt((hit - 7) * 1.1, { by: null }); FX.burst(p.x + s * 3, p.y + 0.6, p.z + co * 3, 14, 9, FXC.foam); }
    // The water holds it at four points; speed lifts the bow.
    const b1 = seaAt(p.x + s * 3.6, p.z + co * 3.6), b2 = seaAt(p.x - s * 3.4, p.z - co * 3.4), l1 = seaAt(p.x + co * 1.8, p.z - s * 1.8), r1 = seaAt(p.x - co * 1.8, p.z + s * 1.8), sit = (b1 + b2 + l1 + r1) / 4 - 0.1 + 0.35 * smooth(8, 34, vf); v.y += ((sit - p.y) * 52 - v.y * 7.5) * dt; if (p.y > sit + 0.25) v.y -= tune.gravity * 0.55 * dt; p.y += v.y * dt; if (p.y < sit - 0.8) p.y = sit - 0.8; this.fl = p.y - sit;
    this.bp = damp(this.bp, Math.atan2(b1 - b2, 7) * 0.9 + 0.11 * smooth(4, 22, vf) - 0.05 * smooth(24, 44, vf) + clamp(v.y * 0.012, -0.1, 0.1), 5, dt); this.br = damp(this.br, Math.atan2(l1 - r1, 3.6) * 0.8 - clamp(this.wr * vf * 0.013, -0.42, 0.42), 5, dt); setPose(this.q, this.yaw, this.bp, this.br); ram(this, 2.8, 1.4);
    if (Math.abs(vf) > 6) { this.wk += dt; for (const w of [-1, 1]) { if (vr() < 0.7) { this.spot(w * 1.5, -0.1, 2.2 - vr() * 2, _s1); FX.spark(_s1.x, seaAt(_s1.x, _s1.z) + 0.2, _s1.z, co * w * (3 + vr() * 5) + v.x * 0.35, 2 + vr() * 4 * Math.min(1, vf / 25), -s * w * (3 + vr() * 5) + v.z * 0.35, 0.5 + vr() * 0.4, FXC.foam, { size: 0.9, drag: 0.8 }); } } if (this.wk > 0.05) { this.wk = 0; for (const w of [-1, 1]) { this.spot(w * 1.2, 0, -4.4, _s1); FX.spark(_s1.x, seaAt(_s1.x, _s1.z) + 0.15, _s1.z, (vr() - 0.5) * 2, 0.4 + vr(), (vr() - 0.5) * 2, 2.2, FXC.foam, { size: 2.4, grav: 0.3, drag: 1 }); } } }
    const A = VIEW.aim; this.spot(0, 1.6, 2.35, _s1); const dx = A.x - _s1.x, dy = A.y - _s1.y, dz = A.z - _s1.z, l = Math.hypot(dx, dy, dz) || 1; _s3.set(dx / l, dy / l, dz / l).applyQuaternion(_q1.copy(this.q).invert()); this.pl = [this.gy2, this.gp2]; this.gy2 += angDiff(Math.atan2(_s3.x, _s3.z), this.gy2) * Math.min(1, 14 * dt); this.gp2 = clamp(Math.asin(clamp(_s3.y, -1, 1)), -0.3, 1);
    this.locking(dt, 0.16, 900); this.reloadDarts(dt, 4); this.flares(dt, c.flare); this.gunT -= dt; if (c.fire && this.gunT <= 0) { this.gunT = 0.09; const u = A.u || nearest(VIEW.at.x, VIEW.at.y, VIEW.at.z, VIEW.dir.x, VIEW.dir.y, VIEW.dir.z, 0.035 + c.soft * 0.05, 700); if (u) this.lead(u, 460, _s3); else _s3.set(A.x, A.y, A.z); this.side2 = -this.side2; _s1.set(this.side2 * 0.18, 1.56, 0).applyQuaternion(this.q); this.bolts([[this.side2 * 0.18 + Math.sin(this.gy2) * 1.3, 1.65 + Math.sin(this.gp2) * 1.3, 2.35 + Math.cos(this.gy2) * 1.3]], _s3.x, _s3.y, _s3.z, tune.gun_damage * 1.1); }
    if (c.altP || c.alt && this.lockK >= 1 && this.dartT <= 0) this.dart([0.9, 1.7, -2], dirOf(this.yaw + angDiff(VIEW.yaw, this.yaw) * 0.5, 0.35, _s2));
  }
  /** Look round and the view stays there; let go of it, with nobody to shoot at, and it swings back behind her. */
  steerView(dt, c) { const f = this.vf; this.wide = 11 * smooth(16, 58, f); if (f > 3 && VIEW.still > 1 && !c.fire && !VIEW.aim.u && !this.lockU) { VIEW.yaw += angDiff(this.yaw + this.wr * 0.3, VIEW.yaw) * (1 - Math.exp(-dt * 2.8)); VIEW.pitch = damp(VIEW.pitch, this.cam.pitch, 1.8, dt); } }
  step(dt) { const p = this.p; if (!this.parked || !this.idle) { p.y = damp(p.y, seaAt(p.x, p.z) - 0.1, 4, dt); this.bp = damp(this.bp, Math.sin(this.t * 0.9) * 0.02, 2, dt); this.br = damp(this.br, Math.sin(this.t * 0.7) * 0.03, 2, dt); setPose(this.q, this.yaw, this.bp, this.br); } }
  exit() { /* onto the nearest ground, and a few steps in from its edge if it goes on */ const p = this.p, dry = (x, z) => { const y = groundAt(x, z, p.y + 2.2, 1.6); return y > seaAt(x, z) + 0.1 && y < p.y + 4.5 ? y : null; }; for (let r = 4; r < 16; r += 2) for (let a = 0; a < 12; a++) { const c = Math.cos(a * TAU / 12), s = Math.sin(a * TAU / 12); let y = dry(p.x + c * r, p.z + s * r), q = r; if (y == null) continue; for (const e of [1.2, 2.4, 3.6]) { const n = dry(p.x + c * (r + e), p.z + s * (r + e)); if (n == null || Math.abs(n - y) > 0.6) break; q = r + e; y = n; } return { x: p.x + c * q, y, z: p.z + s * q }; } say('GET CLOSER TO LAND TO STEP OUT', 1.8); return null; }
  animate(a) { const M = this.M; M.gun.rotation.set(-lerp(this.pl[1], this.gp2, a), lerp(this.pl[0], this.gy2, a), 0, 'YXZ'); if (this !== GAME.you) { M.burn(0); return; } M.burn(this.hot ? 3 : CT.my > 0 ? 1.1 : 0); }
  arrows() { const g = this.M.g.position, v = this.v; if (Math.hypot(v.x, v.z) > 3) VEC.draw(g.x, g.y + 3, g.z, v.x * 0.17, 0, v.z * 0.17, FXC.cyan, 'v', 1); if (Math.abs(this.v.y) > 0.8) VEC.draw(g.x, g.y + 3, g.z, 0, this.v.y * 0.9, 0, FXC.amber, 'y′', 0.8); }
  maths() { return { head: 'The swell', eq: 'y = Σ Aᵢ sin(kᵢx − ωᵢt)', rows: [['y', fmt(seaAt(this.p.x, this.p.z), 2) + ' m'], ['v', fmt(Math.abs(this.vf), 1) + ' m/s'], ['θ', fmt(this.bp / DEG, 1) + '°']], wave: true }; }
}

// ---- Wings -----------------------------------------------------------------------------------------------------------------------------------------------
class Flyer extends Machine {
  constructor(id, o) { const jet = id === 'jet'; super(id, jet ? MODEL.jet(o.paint) : MODEL.prop(o.paint), Object.assign({ name: jet ? 'ASYMPTOTE' : 'PARABOLA', hp: jet ? tune.jet_hp : tune.plane_hp, r: jet ? 3.6 : 2.6, big: 2 }, o)); this.jet = jet; this.gh = jet ? 1.9 : 1.78; this.cam = jet ? { back: 19, up: 4.2, pitch: 0.02, fov: 66, near: 0.8, nose: [1.1, 7] } : { back: 13.5, up: 3.2, pitch: 0.02, fov: 64, near: 0.6, nose: [1.2, 3.4] }; this.snd = jet ? 'jet' : 'prop'; this.w = new THREE.Vector3(); this.s = 0; this.thr = 0; this.down = true; this.gear = 1; this.load = 1; this.stall = false; this.air = 0; this.crates = 6; this.crT = 0; this.shadow = 170; }
  /** Starts it in the air, level, at a speed. */
  loft(yaw, k) { this.down = false; this.gear = 0; this.yaw = yaw; this.q.setFromAxisAngle(_up, yaw); this.s = (this.jet ? tune.jet_speed : tune.plane_speed) * (k || 0.8); this.thr = 0.7; this.v.set(Math.sin(yaw) * this.s, 0, Math.cos(yaw) * this.s); this.keep(); return this; }
  flying() { return !this.down; }
  drive(dt, c) {
    const jet = this.jet, E = upK.engine(), top = (jet ? tune.jet_speed : tune.plane_speed) * E, turn = jet ? tune.jet_turn : tune.plane_turn, p = this.p, q = this.q, hot = this.hot = this.burning(dt, c.boost), n = _s1.set(0, 0, 1).applyQuaternion(q), nx = n.x, ny = n.y, nz = n.z; this.top = top;
    if (this.down) {
      this.thr = c.my > 0 || hot ? 1 : c.my < 0 ? 0 : this.thr > 0.5 && this.s > 5 ? 1 : 0; const want = this.thr ? top * 0.72 : 0; if (this.cat && this.thr && jet && this.s > 0.5 && !this.flung) { this.flung = true; sfx('cat'); VIEW.shake = Math.min(1.2, VIEW.shake + 0.8); rumble(1, 0.7); events.push('catapult'); } if (this.s < 1) this.flung = false; this.s = approach(this.s, want, (this.thr ? (jet ? 27 : 17) * (hot ? 1.5 : 1) * (this.cat && jet ? tune.catapult : 1) : c.my < 0 || c.jump ? (this.cat ? 58 : 26) : 7) * dt); /* cat: on the deck of a ship, with its catapult and its wires */ const a = clamp(angDiff(VIEW.yaw, this.yaw) * 1.6, -0.55, 0.55) - c.mx * 0.7; this.yaw += a * clamp(this.s / 7, 0, 1) * dt; this.v.set(Math.sin(this.yaw) * this.s, 0, Math.cos(this.yaw) * this.s); const gy0 = this.gy, py0 = p.y, hit = travel(this, dt, { r: 2.4, L: 0, tall: 2, fly: 99 }); this.cat = !!(GROUND_BOX && GROUND_BOX.cat); if (hit > 1) this.s = Math.max(0, this.v.x * Math.sin(this.yaw) + this.v.z * Math.cos(this.yaw)); /* a wall takes the speed, once */ if (this.gy < gy0 - 2.5) { /* over an edge: from here it falls */ this.down = false; this.gy = gy0; p.y = py0; this.air = this.climb = 0; this.v.y = 0; this.w.set(0, 0, 0); return this.arms(dt, c); } p.y = this.gy + this.gh; settle(this, 3, 2, 6, dt); setPose(q, this.yaw, this.gp || 0, this.gr || 0); if (hit > 9) this.hurt((hit - 9) * 4, { by: null }); if (seaAt(p.x, p.z) > this.gy + 0.5) { this.hurt(9999, { by: null }); return; }
      if (this.thr > 0 && this.s > top * 0.4 && (VIEW.pitch > 0.045 || this.s > top * 0.62)) { /* only with power on: a fast landing stays a landing */ this.down = false; this.v.y = 3; VIEW.pitch = Math.max(VIEW.pitch, 0.1); sfx('lift'); events.push('airborne'); p.y += 0.3; } this.gy -= 0; this.w.set(0, 0, 0); this.gear = approach(this.gear, 1, dt); this.load = 1; this.stall = false; this.gy = p.y - this.gh; return this.arms(dt, c);
    }
    // In the air: the nose turns towards where you look, rolling into the turn on its way.
    this.thr = clamp(this.thr + c.my * 0.75 * dt, 0, 1); const brake = c.jump, want = lerp(top * 0.45, top, this.thr) * (hot ? (jet ? 1.42 : 1.25) : 1) * (brake ? 0.55 : 1); this.s += (want - this.s) * (brake ? 0.9 : hot ? 0.8 : 0.42) * dt; this.s -= ny * tune.gravity * 0.5 * dt; this.s -= this.w.length() * this.s * 0.05 * dt; this.s = Math.max(6, this.s); this.stall = this.s < top * 0.33;
    const e = dirOf(VIEW.yaw, this.stall ? Math.min(VIEW.pitch, -0.35) : VIEW.pitch, _s2).applyQuaternion(_q1.copy(q).invert()), off = Math.acos(clamp(e.z, -1, 1)); let ex = e.x, ey = e.y; if (e.z < 0) { const l = Math.hypot(ex, ey) || 1; ex /= l; ey /= l; } const left = _s3.set(1, 0, 0).applyQuaternion(q).y, upy = 1 - 2 * (q.x * q.x + q.z * q.z), level = upy < 0 ? -(left >= 0 ? 1 : -1) : -clamp(left * 1.7, -1, 1), inf = smooth(0.02, 0.2, off), roll = Math.abs(c.mx) > 0.12 ? c.mx : lerp(level, -clamp(ex * 6, -1, 1), inf), au = clamp(this.s / (top * 0.52), 0.25, 1);
    const w = this.w; w.x = damp(w.x, -clamp(ey * 5, -0.65, 1) * turn * au, 6, dt); w.y = damp(w.y, clamp(ex * 5, -1, 1) * turn * 0.42 * au, 6, dt); w.z = damp(w.z, roll * (jet ? 3.6 : 2.6) * au, 6, dt); const wl = w.length(); if (wl > 1e-5) q.multiply(_q1.setFromAxisAngle(_s3.copy(w).divideScalar(wl), wl * dt)).normalize();
    n.set(0, 0, 1).applyQuaternion(q); this.v.lerp(_s3.copy(n).multiplyScalar(this.s), 1 - Math.exp(-7 * dt)); if (this.stall) this.v.y -= 7 * dt; this.load = clamp(1 + Math.hypot(w.x, w.y) * this.s / 32, 0, 9.9); this.yaw = Math.atan2(n.x, n.z); const ox = p.x, oy = p.y, oz = p.z; p.addScaledVector(this.v, dt);
    // What it might fly into: the ground, a wall, the sea.
    const sp = Math.max(1, speedOf(this)), g0 = groundAt(p.x, p.z, p.y, 0), roof = GROUND_BOX, sea = caveOf(p.x, p.z) ? -99 : seaAt(p.x, p.z), low = Math.max(g0, sea); this.high = p.y - low; let box = rayWorld(ox, oy, oz, this.v.x / sp, this.v.y / sp, this.v.z / sp, sp * dt + 2.2) < sp * dt + 2.2 ? { x: RAY.nx, y: RAY.ny, z: RAY.nz, b: RAY.box, top: RAY.y } : null;
    if (box && !box.b && !RAY.land) { /* a tree: it goes down, and takes some of the hull with it */ box = null; WOODS.fell(RAY.x, RAY.z, 2.4, this.v.x, this.v.z); this.hurt(jet ? 34 : 24, { by: null }); if (!this.on) return; this.s *= 0.93; sfx('crash', p.x, p.y, p.z); VIEW.shake = Math.min(1, VIEW.shake + 0.45); FX.burst(p.x, p.y - 1, p.z, 18, 14, FXC.green); }
    if (p.y - this.gh < low + 0.05 || box) {
      const onSea = sea > g0, wall = !!(box && box.b) && box.y < 0.5, top2 = !wall && (box && box.b || roof && !onSea), g = box && box.b && !wall ? Math.max(g0, box.top) : g0, N = wall ? _s3.set(box.x, box.y, box.z) : top2 || onSea ? _s3.set(0, 1, 0) : (normalAt(p.x, p.z, _nrm), _s3.set(_nrm.x, _nrm.y, _nrm.z)), vn = -(this.v.x * N.x + this.v.y * N.y + this.v.z * N.z), flat = N.y > 0.97 && (top2 || !onSea); /* a roof or a ship's deck will do as well as the ground */
      if (flat && this.v.y > -11 && Math.abs(left) < 0.5 && n.y > -0.3 && upy > 0.5 && this.s < top * 0.95) { this.down = true; this.gear = 1; this.gy = g; p.y = g + this.gh; this.thr = 0; this.climb = 0; this.air = 0; this.gp = this.gr = 0; sfx('land', p.x, p.y, p.z); VIEW.shake = Math.min(1, VIEW.shake + 0.25 - this.v.y * 0.03); events.push('landed'); for (let i = 0; i < 14; i++) FX.spark(p.x, g + 0.3, p.z, this.v.x * 0.3 + (vr() - 0.5) * 9, 1 + vr() * 3, this.v.z * 0.3 + (vr() - 0.5) * 9, 0.9, FXC.dust, { size: 3, grav: 0, drag: 1.4 }); }
      else if (vn < (jet ? 46 : 30) && vn > -5 || this.safe) { this.hurt(12 + vn * 1.5, { by: null }); if (this.on) { p.set(ox + N.x * 1.6, Math.max(oy, low + this.gh + 0.6) + N.y * 0.8, oz + N.z * 1.6); this.v.addScaledVector(N, Math.max(0, vn) * (this.safe ? 1.1 : 1.5) + 5); _s1.copy(this.v).normalize(); _q1.setFromUnitVectors(_s2.set(0, 0, 1).applyQuaternion(q), _s1); q.premultiply(_q1); this.s *= 0.86; VIEW.pitch = Math.max(VIEW.pitch, Math.asin(clamp(_s1.y, -1, 1)) + 0.05); if (box && box.b) VIEW.yaw += clamp(angDiff(Math.atan2(_s1.x, _s1.z), VIEW.yaw), -0.7, 0.7); sfx('crash', p.x, p.y, p.z); FX.burst(p.x, p.y - 1, p.z, 30, 20, onSea ? FXC.foam : FX_HOT); } }
      else { this.hurt(99999, { by: null }); return; }
    }
    this.gear = approach(this.gear, this.high < 45 && this.s < top * 0.7 ? 1 : 0, dt * 1.4); this.wide = 12 * smooth(top * 0.7, top * 1.4, this.s); this.leanView = clamp(-left * 0.35, -0.4, 0.4) * -1; this.arms(dt, c);
  }
  arms(dt, c) {
    this.reloadDarts(dt, this.jet ? 4 : 0); this.flares(dt, c.flare); this.gunT -= dt; this.crT = Math.max(0, this.crT - dt); if (this.crates < 6) { this.crN = (this.crN || 0) + dt / 2.4; if (this.crN >= 1) { this.crN = 0; this.crates++; } } if (this.jet) this.locking(dt, 0.17, 1900, tune.air_near); const n = _s1.set(0, 0, 1).applyQuaternion(this.q), nx = n.x, ny = n.y, nz = n.z, S = 460 + this.s; this.near = nearest(this.p.x, this.p.y, this.p.z, nx, ny, nz, 0.32, 1300, null, tune.air_near, this.near);
    if (c.fire && this.gunT <= 0 && !this.down) { this.gunT = this.jet ? 0.055 : 0.08; const onto = w => { this.lead(w, S, _s3); const x = _s3.x - this.p.x, y = _s3.y - this.p.y, z = _s3.z - this.p.z, k = (x * nx + y * ny + z * nz) / Math.hypot(x, y, z); if (k > Math.cos(0.06 + c.soft * 0.04)) return true; const e = VIEW.at, D = VIEW.dir, X = _s3.x - e.x, Y = _s3.y - e.y, Z = _s3.z - e.z; return k > 0.97 && (X * D.x + Y * D.y + Z * D.z) / Math.hypot(X, Y, Z) > Math.cos(0.045 + c.soft * 0.05); }, A = VIEW.trace(this, 1300), ax = A.x - this.p.x, ay = A.y - this.p.y, az = A.z - this.p.z, rests = A.d < 1290 && ax * nx + ay * ny + az * nz > Math.cos(0.1) * Math.hypot(ax, ay, az), u = rests && A.u && A.u.big > 8 ? null : this.near && onto(this.near) ? this.near : nearest(this.p.x, this.p.y, this.p.z, nx, ny, nz, 0.32, 1300, onto); /* the nose, or the circle it is turning towards, belongs on the ring and not on the plane. A ship is too big for that: there the gun hits what the circle rests on, and so it does on the ground */ if (u) this.lead(u, S, _s3); else if (rests) _s3.set(A.x, A.y, A.z); else _s3.set(this.p.x + nx * 600, this.p.y + ny * 600, this.p.z + nz * 600); this.side2 = -this.side2; const x = this.side2 * (this.jet ? 1.3 : 2.5); this.bolts([[x, this.jet ? 0.1 : -0.2, this.jet ? 2 : 2.2]], _s3.x, _s3.y, _s3.z, tune.gun_damage * (this.jet ? 0.95 : 1.1), { speed: S, c: this.jet ? FXC.cyan : FXC.amber }); }
    if (this.jet) { if (!this.down && (c.altP || c.alt && this.lockK >= 1 && this.dartT <= 0)) this.dart([3.7, -0.6, -1], n.set(nx, ny, nz)); }
    else if (c.altP && this.crT <= 0 && this.crates > 0 && !this.down) { this.crates--; this.crT = 0.35; SHOT.fire({ k: 'cube', x: this.p.x, y: this.p.y - 1.6, z: this.p.z, dx: this.v.x / this.s, dy: this.v.y / this.s, dz: this.v.z / this.s, speed: speedOf(this), dmg: tune.cube_damage * upK.guns(), side: 'you', by: this, life: 14, blast: 11, grav: 1, c: FXC.amber, w: 0.9, mine: true }); sfx('drop'); }
    if (!this.jet && !this.down) this.fall();
  }
  /** Where something let go now would land: the HUD marks it. */
  fall(vx = this.v.x, vy = this.v.y, vz = this.v.z, below = 1.6) { const x0 = this.p.x, y0 = this.p.y - below, z0 = this.p.z, g = tune.gravity; let was = 0, py = y0; for (let i = 1; i < 170; i++) { const t = i * 0.08, x = x0 + vx * t, z = z0 + vz * t, y = y0 + vy * t - 0.5 * g * t * (t + STEP), f = Math.max(floorAt(x, z, y), 0); if (y < f) { const k = clamp((py - f) / Math.max(0.01, py - y), 0, 1), q = lerp(was, t, k); this.mark = { x: x0 + vx * q, y: f, z: z0 + vz * q, t: q }; return; } was = t; py = y; } this.mark = null; }
  hurt(n, o) { return super.hurt(n, o); }
  step(dt) { this.M.spin(dt, this.idle ? 8 : 0); }
  animate(a, dt) { const M = this.M, g = this.gear; M.gear.visible = g > 0.02; M.gear.position.y = (1 - g) * 1.1; M.gear.scale.y = Math.max(0.05, g); if (this.jet) { M.burn(this === GAME.you ? (this.hot ? 7 : 1.2 + this.thr * 2.4) * (this.down && this.s < 1 ? 0.3 : 1) : 0); M.darts.forEach((d, i) => { d.visible = i < this.darts; }); if (this.load > 4 && !this.down) for (const s of [-1, 1]) { this.spot(s * 5.6, 0, -4.6, _s1); FX.spark(_s1.x, _s1.y, _s1.z, 0, 0, 0, 0.5, FXC.foam, { size: 0.9, grav: 0, drag: 0 }); } } else M.spin(dt, this === GAME.you ? 22 + this.s * 0.4 : 0); }
  arrows() { const g = this.M.g.position, q = this.M.g.quaternion; if (this.down) return; const k = this.jet ? 1.5 : 1.15, L = clamp(this.load, 0.4, 7); _s1.set(0, 1, 0).applyQuaternion(q); VEC.draw(g.x, g.y, g.z, _s1.x * (2.4 + L * 0.8) * k, _s1.y * (2.4 + L * 0.8) * k, _s1.z * (2.4 + L * 0.8) * k, FXC.cyan, 'L', k); VEC.draw(g.x, g.y, g.z, 0, -3.2 * k, 0, FXC.amber, 'mg', k); _s1.set(0, 0, 1).applyQuaternion(q); const T = (this.hot ? 7.5 : 3 + this.thr * 3) * k; VEC.draw(g.x + _s1.x * 3, g.y + _s1.y * 3, g.z + _s1.z * 3, _s1.x * T, _s1.y * T, _s1.z * T, FXC.green, 'T', k); }
  maths() { return this.jet ? { head: 'Load', eq: 'n = L / mg', rows: [['n', fmt(this.load, 1) + ' g'], ['v', fmt(this.s) + ' m/s'], ['h', fmt(this.p.y) + ' m']], hot: this.load > 6 } : { head: 'Lift', eq: 'L = ½ ρ v² S Cʟ', rows: [['v', fmt(this.s) + ' m/s'], ['v²', fmt(this.s * this.s)], ['h', fmt(this.p.y) + ' m']], hot: this.stall }; }
}

// ---- Rotors --------------------------------------------------------------------------------------------------------------------------------------------------
/** Keeps something that hovers out of the ground, walls and rock. Returns how hard it touched. */
function clearOf(u, r, low, floorOnSea) {
  const p = u.p, v = u.v; let hit = 0, roof = 1e9; nearBoxes(p.x, p.z, r, b => { if (b.y0 <= p.y || b.y0 >= p.y + r * 0.6) return; const dx = p.x - b.x, dz = p.z - b.z; if (Math.abs(dx * b.c - dz * b.s) < b.hw && Math.abs(dx * b.s + dz * b.c) < b.hd) roof = Math.min(roof, b.y0); }); if (roof < 1e9) { /* a deck or a roof overhead stops the climb */ p.y = roof - r * 0.6 - 0.01; if (v.y > 0) { hit = v.y * 0.5; v.y = 0; } }
  if (pushOut(p, r, p.y - r * 0.6, p.y + r * 0.6, 0)) { const vn = v.x * PUSH.nx + v.z * PUSH.nz; if (vn < 0) { hit = Math.max(hit, -vn); v.x -= PUSH.nx * vn * 1.3; v.z -= PUSH.nz * vn * 1.3; } }
  const c = caveOf(p.x, p.z); if (c && heightAt(p.x, p.z) > p.y + 0.5) { const d = c.sdf(p.x, p.y, p.z); if (d > -r) { const e = 0.5; let gx = c.sdf(p.x + e, p.y, p.z) - c.sdf(p.x - e, p.y, p.z), gy = c.sdf(p.x, p.y + e, p.z) - c.sdf(p.x, p.y - e, p.z), gz = c.sdf(p.x, p.y, p.z + e) - c.sdf(p.x, p.y, p.z - e); const l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l; const k = Math.min(1.5, d + r); p.x -= gx * k; p.y -= gy * k; p.z -= gz * k; const vn = v.x * gx + v.y * gy + v.z * gz; if (vn > 0) { hit = Math.max(hit, vn); v.x -= gx * vn * 1.3; v.y -= gy * vn * 1.3; v.z -= gz * vn * 1.3; } } }
  else { const h = heightAt(p.x, p.z), n = normalAt(p.x, p.z, _nrm); if (p.y < h + r && n.y < 0.75) { const vn = v.x * n.x + v.y * n.y + v.z * n.z; if (vn < 0) { hit = Math.max(hit, -vn); v.x -= n.x * vn * 1.2; v.y -= n.y * vn * 1.2; v.z -= n.z * vn * 1.2; } p.x += n.x * 0.4; p.z += n.z * 0.4; } }
  const g = Math.max(groundAt(p.x, p.z, p.y, 0.4), floorOnSea && !(c && heightAt(p.x, p.z) > p.y) ? seaAt(p.x, p.z) : -99); u.high = p.y - low - g; if (p.y < g + low) { if (v.y < -6) hit = Math.max(hit, -v.y); p.y = g + low; if (v.y < 0) v.y = 0; } return hit;
}
class Hover extends Machine {
  constructor(kind, M, o) { super(kind, M, o); this.aims = true; this.tx = this.tz = 0; this.rate = 30; this.wind = 0; }
  flying() { return this.high > 2.5; }
  /** Height belongs to the climb and sink keys, so you can look down to aim. This only lifts it over ground that rises ahead. */
  cushion(climb) { const p = this.p, v = this.v; if (Math.hypot(v.x, v.z) < 5) return -99; let g = -99; for (const t of [0, 0.5, 1]) { const x = p.x + v.x * t, z = p.z + v.z * t; g = Math.max(g, floorAt(x, z, p.y), caveOf(x, z) ? -99 : seaAt(x, z)); } const h = p.y - g, want = this.kind === 'drone' ? 2.4 : 9; return h < want ? Math.min(climb, (want - h) * 2.6) : -99; }
  /** Speed is what you ask for, taken up at a rate; the body leans the way it is pushed. */
  hover(dt, c, top, k, climb, r, low) {
    const v = this.v, s = Math.sin(this.yaw), co = Math.cos(this.yaw), keys = Math.hypot(c.mx, c.my) > 0.3; this.sat = this.kind === 'gunship' && !c.jump && (this.sat ? this.high < 0.8 && (c.down || !keys) : c.down && this.high < 0.3); /* she is down, and stays down on her skids until you ask for something */ if (this.sat) { top = 0; k = Math.max(k, 3.4); }
    this.yaw += angDiff(VIEW.yaw, this.yaw) * (1 - Math.exp(-(this.kind === 'drone' ? 9 : this.sat ? 1.2 : 4.5) * dt)); const wx = (s * c.my - co * c.mx) * top, wz = (co * c.my + s * c.mx) * top, sink = Math.min(climb, 3 + Math.max(0, this.high == null ? 99 : this.high) * 0.9) /* she slows down by herself close to the ground, so that a landing never hurts */, wy = this.sat ? -1.5 : c.down ? (c.jump ? 0 : -sink) : Math.max((c.jump ? 1 : 0) * climb, this.cushion(climb)), ax = (wx - v.x) * k, ay = (wy - v.y) * k * 1.4, az = (wz - v.z) * k; v.x += ax * dt; v.y += ay * dt; v.z += az * dt; this.p.addScaledVector(v, dt); if (this.p.y > 1450) this.p.y = 1450;
    const f = ax * s + az * co, l = ax * co - az * s, vf = v.x * s + v.z * co, vl = v.x * co - v.z * s, lean = this.sat ? 0 : 1; this.tx = damp(this.tx, lean * clamp(-(f * 0.011 + vf / (top || 1) * 0.22), -0.5, 0.5), 5, dt); this.tz = damp(this.tz, lean * clamp(-(l * 0.013 + vl / (top || 1) * 0.24), -0.55, 0.55), 5, dt); setPose(this.q, this.yaw, this.tx, this.tz); this.lift = Math.hypot(ax, ay + tune.gravity, az); return clearOf(this, r, low, true);
  }
  animate(a, dt) { this.wind = damp(this.wind, this.parked ? 0 : 1, 2, dt); this.M.spin(dt, this.wind * 34); }
}
class Gunship extends Hover {
  constructor(o) { super('gunship', MODEL.gunship(o.paint), Object.assign({ name: 'TENSOR', hp: tune.gunship_hp, r: 2.8, big: 2 }, o)); this.cam = { back: 15, up: 4.6, pitch: -0.08, fov: 64, near: 0.5, nose: [0.3, 5.2] }; this.snd = 'rotor'; this.shadow = 120; this.pl = [0, 0]; this.gy2 = this.gp2 = 0; this.darts = 6; this.sat = false; }
  /** Low over loose ground her rotors throw up dust, snow or spray. In that cloud she is hard to see: `veil` goes into every enemy's aim. */
  wash(dt) {
    const p = this.p, up = Math.max(0, this.high || 0), k = MAP.field ? smooth(11, 1.5, up) * smooth(26, 9, Math.hypot(this.v.x, this.v.z)) : 0; let paved = false; for (const s of STRIPS) if (Math.abs(p.x - s.x) < s.hl && Math.abs(p.z - s.z) < s.hw) paved = true; for (const a of APRONS) if (Math.abs(p.x - a[0]) < a[2] && Math.abs(p.z - a[1]) < a[3]) paved = true;
    const g = p.y - up, sea = g <= seaAt(p.x, p.z) + 0.6, land = paved ? 0 : sea ? 1 : { sand: 1, snow: 1, grass: 0.4, pine: 0.35, rain: 0.25 }[REG.kind(p.x, p.z)] || 0.4; this.veil = damp(this.veil || 0, k * land * tune.dust_veil, 2.4, dt); if (k * land < 0.05) return;
    this.washT = (this.washT || 0) + dt * 46 * k * land; while (this.washT > 1) { this.washT--; const a = vr() * TAU, r = 2.5 + vr() * 3.5, v = 7 + vr() * 9; AIR.puff(sea ? 'mist' : 'wash', p.x + Math.sin(a) * r, g + 0.35, p.z + Math.cos(a) * r, Math.sin(a) * v, 0.5 + vr() * 1.6, Math.cos(a) * v, 1.6 + vr() * 1.6, 1.5 + vr() * 1.4); }
  }
  drive(dt, c) {
    this.wash(dt); const E = upK.engine(), hot = this.hot = this.burning(dt, c.boost), top = tune.gunship_speed * E * (hot ? 1.5 : 1), hit = this.hover(dt, c, top, tune.gunship_accel, 24, 2.6, 1.6); if (hit > 7) { this.hurt((hit - 7) * 2.4, { by: null }); sfx('crash', this.p.x, this.p.y, this.p.z); VIEW.shake = Math.min(1, VIEW.shake + 0.3); } this.wide = 9 * smooth(top * 0.5, top * 1.3, speedOf(this));
    const A = VIEW.aim; this.spot(0, -0.78, 2.5, _s1); const dx = A.x - _s1.x, dy = A.y - _s1.y, dz = A.z - _s1.z, l = Math.hypot(dx, dy, dz) || 1; _s3.set(dx / l, dy / l, dz / l).applyQuaternion(_q1.copy(this.q).invert()); this.pl = [this.gy2, this.gp2]; this.gy2 = clamp(Math.atan2(_s3.x, _s3.z), -1.6, 1.6); this.gp2 = clamp(Math.asin(clamp(_s3.y, -1, 1)), -1.3, 0.3); this.locking(dt, 0.17, 1500); this.reloadDarts(dt, 6); this.flares(dt, c.flare); this.gunT -= dt;
    if (c.fire && this.gunT <= 0) { this.gunT = 0.06; const u = A.u || nearest(VIEW.at.x, VIEW.at.y, VIEW.at.z, VIEW.dir.x, VIEW.dir.y, VIEW.dir.z, 0.03 + c.soft * 0.05, 900); if (u && !(A.u === u && u.big > 8)) this.lead(u, 460, _s3); else _s3.set(A.x + (rng() - 0.5) * l * 0.008, A.y + (rng() - 0.5) * l * 0.008, A.z + (rng() - 0.5) * l * 0.008); this.bolts([[Math.sin(this.gy2) * 1.4, -0.78 + Math.sin(this.gp2) * 1.4, 2.5 + Math.cos(this.gy2) * 1.4]], _s3.x, _s3.y, _s3.z, tune.gun_damage * 0.95, { c: MAP.field ? FXC.cyan : FXC.green }); }
    if (c.altP || c.alt && this.dartT <= 0 && this.lockK >= 1) { _s2.set(A.x - this.p.x, A.y - this.p.y, A.z - this.p.z).normalize(); this.dart([1.25, -0.42, 1.2], _s2, { base: 170 }); }
  }
  /** Left alone she hangs where she is while your drone is out. Once you have got out she settles on her skids. */
  step(dt) { if (!this.parked) { this.v.multiplyScalar(0.95); setPose(this.q, this.yaw, 0, 0); } else if (this.high > 0.01) { const d = Math.min(this.high, 2.6 * dt); this.p.y -= d; this.high -= d; this.tx = damp(this.tx, 0, 4, dt); this.tz = damp(this.tz, 0, 4, dt); setPose(this.q, this.yaw, this.tx, this.tz); } }
  animate(a, dt) { super.animate(a, dt); this.M.gun.rotation.set(-lerp(this.pl[1], this.gp2, a), lerp(this.pl[0], this.gy2, a), 0, 'YXZ'); }
  arrows() { const g = this.M.g.position, v = this.v; _s1.set(0, 1, 0).applyQuaternion(this.M.g.quaternion); const k = (this.lift || 18) * 0.17; VEC.draw(g.x, g.y + 0.6, g.z, _s1.x * k, _s1.y * k, _s1.z * k, FXC.cyan, 'T', 1.1); VEC.draw(g.x, g.y - 1, g.z, 0, -3, 0, FXC.amber, 'mg', 1.1); if (speedOf(this) > 4) VEC.draw(g.x, g.y, g.z, v.x * 0.14, v.y * 0.14, v.z * 0.14, FXC.green, 'v', 1.1); }
  maths() { return { head: 'Leaning to move', eq: 'a = g tan θ', rows: [['θ', fmt(Math.hypot(this.tx, this.tz) / DEG, 1) + '°'], ['v', fmt(speedOf(this), 1) + ' m/s'], ['h', fmt(Math.max(0, this.high || 0)) + ' m']] }; }
}
class Drone extends Hover {
  constructor(o) { super('drone', MODEL.drone(o.paint), Object.assign({ name: 'EPSILON', hp: tune.drone_hp, r: 0.7 }, o)); this.cam = { back: 3.4, up: 0.95, pitch: -0.1, fov: 72, near: 0.12, nose: [0.06, 0.5] }; this.snd = 'quad'; this.cubes = 6; this.cubeN = 0; this.far = 0; this.small = false; }
  drive(dt, c) {
    const h = GAME.home, hot = this.hot = this.burning(dt, c.boost), top = tune.drone_speed * upK.engine() * (hot ? 1.7 : 1), hit = this.hover(dt, c, top, tune.drone_accel, 11, 0.55, 0.45); if (hit > 12) { this.hurt((hit - 12) * 2, { by: null }); sfx('tick', this.p.x, this.p.y, this.p.z); if (!this.on) return; }
    this.far = h ? Math.hypot(this.p.x - h.p.x, this.p.z - h.p.z) : 0; if (h && this.far > 1500) { const k = 1500 / this.far; this.p.x = h.p.x + (this.p.x - h.p.x) * k; this.p.z = h.p.z + (this.p.z - h.p.z) * k; } this.gunT -= dt; this.altT = Math.max(0, this.altT - dt); if (this.cubes < 6) { this.cubeN += dt / 2.2; if (this.cubeN >= 1) { this.cubeN = 0; this.cubes++; } }
    const A = VIEW.aim; if (c.fire && this.gunT <= 0) { this.gunT = 0.11; const u = A.u || nearest(VIEW.at.x, VIEW.at.y, VIEW.at.z, VIEW.dir.x, VIEW.dir.y, VIEW.dir.z, 0.035 + c.soft * 0.05, 260); if (u) this.lead(u, 460, _s3); else _s3.set(A.x, A.y, A.z); this.bolts([[0, -0.04, 0.6]], _s3.x, _s3.y, _s3.z, tune.gun_damage * 0.75, { c: FXC.amber, len: 4, w: 0.05, snd: 'pip' }); }
    if (c.altP && this.altT <= 0 && this.cubes > 0) { this.cubes--; this.altT = 0.22; const l = Math.max(1, speedOf(this)); SHOT.fire({ k: 'cube', x: this.p.x, y: this.p.y - 0.4, z: this.p.z, dx: this.v.x / l * 0.9, dy: -0.3, dz: this.v.z / l * 0.9, speed: l, dmg: tune.cube_damage * upK.guns(), side: 'you', by: this, life: 12, blast: 7, grav: 1, c: FXC.mag, w: 0.42, mine: true }); sfx('drop'); }
    { const l = Math.max(1, speedOf(this)); Flyer.prototype.fall.call(this, this.v.x * 0.9, -0.3 * l, this.v.z * 0.9, 0.4); } this.wide = 8 * smooth(15, 45, speedOf(this));
  }
  exit() { return null; }
  animate(a, dt) { super.animate(a, dt); this.M.cube.visible = this.cubes > 0; this.M.cube.rotation.y += dt * 2; }
  arrows() { const g = this.M.g, q = g.quaternion; _s1.set(0, 1, 0).applyQuaternion(q); const k = (this.lift || 18) * 0.045; for (const x of [-0.52, 0.52]) for (const z of [-0.52, 0.52]) { const t = k * (1 + (z > 0 ? 1 : -1) * this.tx * 0.9 + (x > 0 ? -1 : 1) * this.tz * 0.9); _s2.set(x, 0.12, z).applyQuaternion(q).add(g.position); VEC.draw(_s2.x, _s2.y, _s2.z, _s1.x * t, _s1.y * t, _s1.z * t, FXC.cyan, '', 0.28); } VEC.draw(g.position.x, g.position.y - 0.3, g.position.z, 0, -1.05, 0, FXC.amber, 'mg', 0.32); }
  maths() { return { head: 'Four rotors', eq: 'F₁ + F₂ + F₃ + F₄ = mg', rows: [['ΣF / mg', fmt((this.lift || tune.gravity) / tune.gravity, 2)], ['v', fmt(speedOf(this), 1) + ' m/s'], ['h', fmt(Math.max(0, this.high || 0), 1) + ' m']] }; }
}

/** Builds a machine by name: car:vector, tank, boat, prop, jet, gunship, drone. */
function machine(id, o) { const [k, sub] = id.split(':'); return k === 'car' ? new Car(sub || 'vector', o) : k === 'tank' ? new Tank(o) : k === 'boat' ? new Boat(o) : k === 'jet' || k === 'prop' ? new Flyer(k, o) : k === 'gunship' ? new Gunship(o) : new Drone(o); }
const RIDES = { car: 'STREET CAR', tank: 'TANK', boat: 'ATTACK BOAT', prop: 'PROPELLER PLANE', jet: 'JET', gunship: 'GUNSHIP', drone: 'DRONE', foot: 'ON FOOT' };
