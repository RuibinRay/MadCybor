// PROTOTYPE - NOT FOR PRODUCTION
// Question: Is learning five very different vehicles through graded exams in one big neon world, then fighting on foot, fun for a whole rank?
// Date: 2026-12-25
// Two armies. Everybody in them picks whom to fight, you are only one of the choices. Friends are the enemy's own kinds of
// thinking in the academy's blue: soldiers, tanks, jets, gunships and drones. A Battle keeps a line between the two sides
// going, and moves it. All machines, names and numbers are invented.
'use strict';

/** How hard the enemy is: many, sharp-eyed, well aimed, hard-hitting, tough. The exams always run on NORMAL. */
const LV = { id: 'normal', n: 1, aim: 1, dmg: 1, sight: 1, hull: 1 }, LEVEL_IDS = ['easy', 'normal', 'hard'];
function setLevel(id) { LV.id = id; for (const k of ['n', 'aim', 'dmg', 'sight', 'hull']) LV[k] = id === 'normal' ? 1 : tune[id + '_' + k]; }

const soft = u => u.kind === 'foot' || u.kind === 'drone' || !!u.small, fastJet = u => u.kind === 'jet' || !!u.n;

// ---- Whom to fight ---------------------------------------------------------------------------------------------------------
/** How much u likes w as a target: 0 never, 1 plainly, more is less (it counts as extra distance). */
function taste(u, w) {
  if (w.thing && !w.prize || w.calm && !w.aware) return 0; const air = w.flying && w.flying(); if (u.kind === 'spire') return air ? 1 : 0; if (u.n) return air ? 0.5 : w.small ? 0 : 1.2; if (u.K) return air ? 0.8 : 1;
  if (air) return w.n ? 0 : u.small ? 1.6 : u.big >= 2 && u.kind !== 'raider' && u.kind !== 'rotor' && u.kind !== 'fcopter' ? 0 : 1.2; /* nothing on the ground catches a jet */ return w.small === u.small || !!w.small === !!u.small ? 1 : 1.5;
}
/** The one a unit is after: kept for a while, then looked for again. The enemy weighs you against your friends, near ones first, and only so many aim at you at once. */
function whom(u, dt, range) {
  const Y = GAME.you, foe = u.side === 'foe', L = foe ? WAR.friends : WAR.foes; let y = foe && Y && Y.on && !Y.gone ? Y : null; if (foe && (!L.length || u.single)) return u.strafer && y && soft(y) ? null : y; if (u.strafer && y && soft(y)) y = null; /* a jet does not chase one soldier */
  const T = u.T; u.cT -= dt; if (!T && u.none && u.cT > 0) return null; u.none = false; if (T && u.cT > 0 && T.on && !T.gone && !T.hidden && !(T.out > 0) && T.side !== 'none' && T.side !== u.side && (T === Y || !T.board)) return T;
  u.cT = 1.6 + rng() * 2; const p = u.p, R = range * 1.5, see = w => sees(p.x, u.my + 0.7, p.z, w.p.x, w.my + 0.3, w.p.z); let a = null, b = null, A = 1e9, B = 1e9, dA = 0;
  for (const w of L) { const k = taste(u, w); if (!k) continue; const d = Math.hypot(w.p.x - p.x, w.p.y - p.y, w.p.z - p.z); if (d > R) continue; const s = d * k * (1 + 0.3 * w.aimN) * (0.85 + 0.3 * rng()) * (w === T ? 0.8 : 1); if (s < A) { b = a; B = A; a = w; A = s; } else if (s < B) { b = w; B = s; } }
  if (a && b && !see(a) && see(b)) a = b; if (!a && !y) { u.none = true; u.cT = 0.6 + rng() * 0.4; return null; } if (!a || !y) return a || y; dA = Math.hypot(a.p.x - p.x, a.p.y - p.y, a.p.z - p.z); const dY = u.dp; if (dY > R || T !== y && WAR.aim >= tune.npc_most) return a;
  return rng() < clamp(tune.foe_share * (u.big > 3 && u.kind !== 'gunpit' ? 0.6 : 1) + (dY - dA) / Math.max(dY, dA, 1) * 0.8, 0.04, 0.97) ? a : y;
}
const WAR = {
  friends: [], foes: [], aim: 0, on: null, skyT: 20, restT: 0, last: null,
  /** Once a step: who can be fought, how many are already after each of them, and how many are after you. */
  count() {
    const F = this.friends, E = this.foes, Y = GAME.you; F.length = E.length = 0; this.aim = 0; for (const u of GAME.units) { u.aimN = 0; if (!u.on || u.hidden) continue; if (u.side === 'foe') E.push(u); else if (u.side === 'you' && u !== Y && u.npc && !u.safe && !(u.out > 0)) F.push(u); }
    if (F.length) for (const u of GAME.units) { const T = u.on && u.T; if (!T) continue; if (T !== Y) T.aimN++; else if (u.aware && !u.thing) this.aim++; }
  },

  /** One of ours is lost. */
  fell(u) { GAME.st.fell = (GAME.st.fell || 0) + 1; if (RUN && RUN.fell) RUN.fell(u); },
  reset() { this.on = null; this.friends.length = this.foes.length = 0; this.skyT = 14; this.restT = 0; },
};
Foe.prototype.npc = true;

/** Somebody who is not lost for good: at the end of its hull it is out of the fight for t seconds. Returns what it lost. */
function knock(u, n, o, t) { if (!u.on || u.safe || u.out > 0 || n <= 0) return 0; const had = u.hp; u.hp -= n; u.flash = Math.max(u.flash, 0.5); if (u.hp < 1) { u.hp = 0; u.out = t; u.burst = 0; FX.blast(u.p.x, u.my, u.p.z, u.small ? 1.6 : 6, FX_HOT, { air: true }); sfx(u.small ? 'hurt' : 'boom', u.p.x, u.my, u.p.z); if (!u.small && AIR.ready) AIR.column(u.p.x, u.p.y + 1.4, u.p.z, 1.7, 34, 0.9, 0.5, t); if (u.dp == null || u.dp < 420) RUN && RUN.pop && RUN.pop(u.name + ' IS DOWN', '#ffb020'); } return Math.min(n, had); }
/** Counts the seconds until it is back in the fight. True while it is not. */
function mending(u, dt) { if (!(u.out > 0)) return false; u.out -= dt; if (u.out > 0) return true; u.out = 0; u.hp = u.max * 0.75; FX.numbers(u.p.x, u.p.y + 0.6, u.p.z, 1.2, FXC.green, 24); sfx('shield', u.p.x, u.my, u.p.z); return false; }

// ---- Friends on foot ---------------------------------------------------------------------------------------------------------
/** A soldier of yours. `tough`: one with a name, who goes down and gets up again. */
class Cadet extends Trooper {
  constructor(o) { super(Object.assign({ side: 'you', as: o.tough ? 'buddy' : 'cadet', M: MODEL.trooper(ALLY, 'cadet'), name: 'CADET' }, o)); this.aware = this.hunter = true; this.war = true; this.tough = !!o.tough; this.out = 0; this.lie = 0; this.loot = ''; this.far = 460; this.reach = o.reach || 105; if (o.tough) this.war = false; if (this.M.hold && vr() < 0.3) this.M.hold('tangent'); }
  hurt(n, o) { return this.tough ? knock(this, o && o.by && o.by.npc ? n * tune.npc_damage : n, o, tune.buddy_mend) : super.hurt(n, o); }
  step(dt) {
    if (mending(this, dt)) { this.look(dt, 1, 1.6); this.lie = approach(this.lie, 1, dt * 3.5); this.v.set(0, 0, 0); this.ph = this.wd; stride(this, dt, 0, 0, 0.4, 1.7, 9); setPose(this.q, this.yaw, -1.42 * this.lie, 0); return; } this.aware = true; super.step(dt); if (this.lie > 0) { this.lie = approach(this.lie, 0, dt * 2.5); setPose(this.q, this.yaw, -1.42 * this.lie, 0); }
  }
}
/** Friends who go where you go. names: what they are called. */
class Squad {
  constructor(names, x, z, yaw, o = {}) { this.L = names.map((name, i) => spawn('cadet', x - Math.sin(yaw) * (3 + i * 2) + Math.cos(yaw) * (i % 2 ? 2.6 : -2.6), z - Math.cos(yaw) * (3 + i * 2) - Math.sin(yaw) * (i % 2 ? 2.6 : -2.6), Object.assign({ yaw, name, tough: true }, o))); this.hold = null; this.t = 0; }
  /** Beside and behind you, or round the place they were told to hold. They catch up when they fall far behind and nobody looks. */
  step(dt) {
    const Y = GAME.you; if (!Y) return; const H = this.hold, y = H || Y.p, a = H ? H.a || 0 : VIEW.yaw, fast = !H && speedOf(Y) > 6; this.t -= dt;
    this.L.forEach((u, i) => { if (!u.on) return; const s = i % 2 ? 1 : -1, w = 2.6 + 2.2 * Math.floor(i / 2), b = H ? 0 : 2.4 + 1.6 * Math.floor(i / 2), x = y.x + Math.cos(a) * s * w - Math.sin(a) * b, z = y.z - Math.sin(a) * s * w - Math.cos(a) * b; if (!u.order) u.order = { x, z, r: 15 }; if (this.t <= 0) { u.order.x = x; u.order.z = z; u.order.run = fast ? 9.4 : 5.6; u.order.r = H ? H.r || 14 : fast ? 8 : 15; u.order.low = !H && !!Y.low; u.order.a = H && H.a != null ? H.a : null; }
      if (this.t <= 0) u.late = H && Math.hypot(u.p.x - H.x, u.p.z - H.z) > (H.r || 14) + 14 ? (u.late || 0) + 0.3 : 0; if (this.t <= 0 && !(u.out > 0) && (H ? u.late > 14 : Y.kind === 'foot' && Math.hypot(u.p.x - Y.p.x, u.p.z - Y.p.z) > 70)) { u.late = 0; const q = { x: Y.p.x - Math.sin(VIEW.yaw) * 14, z: Y.p.z - Math.cos(VIEW.yaw) * 14 }, g = groundAt(q.x, q.z, Y.p.y + 2, 0.6); if (Math.abs(g - Y.p.y) < 3 && !solidAt(q.x, g + 1, q.z)) u.put(q.x, g, q.z, VIEW.yaw); } });
    if (this.t <= 0) this.t = 0.3;
  }
}

// ---- Friends in tanks -------------------------------------------------------------------------------------------------------------
/** A tank of yours that goes where it is told (`order`) and shoots at what it sees. */
class FTank extends NTank {
  constructor(o) { super(Object.assign({ side: 'you', as: 'ftank', M: MODEL.tank(0x2b6fd6), name: 'TANK', h0: 0.8, h1: 1.8 }, o)); this.aware = this.hunter = true; this.kick = 0; this.wr = 0; this.loot = ''; }
  /** The gun is laid for the drop of the shell and for where the target will be. */
  cannon(dt, F) {
    const p = this.p; this.kick = Math.max(0, this.kick - dt * 3); if (!F || !this.see) { this.ty += clamp(angDiff(this.yaw, this.ty), -0.5 * dt, 0.5 * dt); this.tp = damp(this.tp, 0, 2, dt); return; }
    const y0 = p.y + 2.1, V = tune.shell_speed, g = tune.gravity, dx = F.p.x - p.x, dz = F.p.z - p.z, R = Math.max(6, Math.hypot(dx, dz)), up = F.my - y0, disc = V * V * V * V - g * (g * R * R + 2 * up * V * V), el = disc > 0 ? Math.atan((V * V - Math.sqrt(disc)) / (g * R)) : 0.6, t = R / V, wy = Math.atan2(dx + F.v.x * t, dz + F.v.z * t); this.ty += clamp(angDiff(wy, this.ty), -1.1 * dt, 1.1 * dt); this.tp = approach(this.tp, clamp(el, -0.3, 0.6), dt);
    if (this.fT > 0 || Math.abs(angDiff(wy, this.ty)) > 0.03 || this.d > 420) return; this.fT = 3 + rng() * 1.8; const D = dirOf(this.ty, this.tp, _f1), x = p.x + D.x * 5.6, y = y0 + D.y * 5.6, z = p.z + D.z * 5.6, e = 0.012 / tune.friend_aim; SHOT.fire({ k: 'shell', x, y, z, dx: D.x + (rng() - 0.5) * e, dy: D.y, dz: D.z + (rng() - 0.5) * e, speed: V, dmg: tune.ally_damage, side: 'you', by: this, life: 8, blast: 6, grav: 1, c: FXC.amber, len: 6, w: 0.22 }); sfx('cannon', x, y, z); FX.flash(x, y, z, FX_HOT, 160, 0.12); this.kick = 1;
  }
  animate(a, dt) { const M = this.M; M.turret.rotation.y = lerp(this.pt || this.ty, this.ty, a) - this.yaw; M.gun.rotation.x = -this.tp; M.gun.position.z = 1.45 - this.kick * 0.7; if (Math.abs(this.vf) > 0.05) M.tracks(this.vf * dt, this.vf * dt); if (this.vf > 5 && this.dp < 260 && vr() < 0.35) { this.spot((vr() - 0.5) * 3, 0.2, -3, _f1); FX.spark(_f1.x, _f1.y, _f1.z, 0, 0.8, 0, 0.9, FXC.dust, { size: 1.8 }); } }
}

// ---- In the air ------------------------------------------------------------------------------------------------------------------------
/** Hot decoys, for whoever has no pilot's hand to drop them. */
function popFlares(u) { u.flareT = 1.8; for (let i = 0; i < 6; i++) { const a = rng() * TAU; FLARES.push({ x: u.p.x, y: u.p.y - 1, z: u.p.z, vx: u.v.x * 0.35 + Math.cos(a) * 16, vy: u.v.y * 0.3 + 3 + rng() * 6, vz: u.v.z * 0.35 + Math.sin(a) * 16, t: 1.8 + rng() * 0.6 }); } sfx('flare', u.p.x, u.p.y, u.p.z); }
const redden = M => { const u = M.us[0]; u.uTint.value.set(MAP.field ? 0.62 : 1.2, 0.34, 0.36); u.uEdgeC.value.set(FOE.edge); return M; };
/** A pilot of either side: holds a station or flies on somebody's wing, hunts what comes near, fires seekers after a long look, drops flares. */
class Ace extends NJet {
  constructor(o) { const f = o.side === 'you', M = f ? MODEL.jet(0x2b6fd6) : MODEL.njet(); if (M.gear) M.gear.visible = false; super(Object.assign({ M, as: f ? 'ace' : 'hawk', name: f ? 'WINGMAN' : 'HUNTER' }, o)); this.aware = this.hunter = true; this.post = o.post || { x: this.p.x, y: this.p.y, z: this.p.z, r: 620 }; this.lead = o.lead || null; this.slot = o.slot || 0; this.darts = o.darts == null ? 4 : o.darts; this.dartT2 = 3 + rng() * 5; this.lk = 0; this.fC = 0; this.hT = rng() * 0.3; this.far = 5200; this.loot = f ? '' : 'big'; this.strafer = true; this.tough = !!o.tough; this.reach = o.reach || 1300; if (f) this.tips = [5.6, 0.13, -4.5]; }
  /** A named wingman limps home instead of falling. */
  hurt(n, o) { if (this.tough && this.hp - n < this.max * 0.12) n = Math.max(0, this.hp - this.max * 0.12); return super.hurt(n, o); }
  /** Nobody to hunt: on the wing of the one it follows, or round its station. */
  cruise(dt) {
    const L = this.lead && this.lead() || null, p = this.p, w = _f1; this.mode = 'hunt'; this.mT = 0; if (L && L.flying && L.flying() && speedOf(L) > 40) { const s = this.slot % 2 ? 1 : -1, k = 1 + Math.floor(this.slot / 2), a = L.yaw, x = L.p.x + Math.cos(a) * s * 34 * k - Math.sin(a) * 26 * k, z = L.p.z - Math.sin(a) * s * 34 * k - Math.cos(a) * 26 * k, y = L.p.y + 5, ahead = (x - p.x) * Math.sin(a) + (z - p.z) * Math.cos(a); w.set(x + L.v.x * 1.4 - p.x, y + L.v.y * 1.2 - p.y, z + L.v.z * 1.4 - p.z).normalize(); this.fly(dt, w, clamp(speedOf(L) + ahead * 0.35, 80, 340), 1.5); return; }
    const c = L ? { x: L.p.x, y: Math.max(260, L.p.y + 180), z: L.p.z, r: 560 } : this.post, a = Math.atan2(p.x - c.x, p.z - c.z) + 0.75 * this.hand; w.set(c.x + Math.sin(a) * c.r - p.x, c.y + this.slot * 24 - p.y, c.z + Math.cos(a) * c.r - p.z).normalize(); this.fly(dt, w, 135, 1);
  }
  step(dt) {
    super.step(dt); this.hT -= dt; this.fC -= dt; if (this.hT <= 0) { this.hT = 0.3; if (this.fC <= 0 && SHOT.L.some(s => s.on && s.k === 'dart' && s.target === this && !s.decoy && Math.hypot(s.x - this.p.x, s.y - this.p.y, s.z - this.p.z) < 360)) { if (rng() < tune.ace_flares) { popFlares(this); this.fC = 9; } else this.hT = 1.4; } }
    const T = this.T, n = this.n; this.dartT2 -= dt; if (!T || !T.on || !this.see || this.mode !== 'hunt' || this.darts < 1 || this.dartT2 > 0 || T.small) { this.lk = Math.max(0, this.lk - dt); return; } const l = this.d || 1, f = (this.dx * n.x + this.dy * n.y + this.dz * n.z) / l, good = f > 0.93 && l > 230 && l < 1500, me = T === GAME.you; this.lk = clamp(this.lk + (good ? dt : -dt * 2), 0, 2); if (me && good) { GAME.warn = Math.max(GAME.warn, 0.25); GAME.stare = this; this.bp = (this.bp || 0) - dt; if (this.bp <= 0) { this.bp = lerp(0.42, 0.12, clamp(this.lk / 1.7, 0, 1)); sfx('warn'); } }
    if (this.lk < 1.7) return; this.lk = 0; this.darts--; this.dartT2 = 8 + rng() * 6; const s = this.darts % 2 ? 2.6 : -2.6; this.spot(s, -0.6, 1, _f2); SHOT.fire({ k: 'dart', x: _f2.x, y: _f2.y, z: _f2.z, dx: n.x, dy: n.y, dz: n.z, speed: fastJet(T) ? 290 : 190, dmg: me ? tune.foe_dart_damage : tune.ace_dart, side: this.side, by: this, target: T, turn: tune.seeker_turn * 0.85, blast: 7, life: 7, c: this.side === 'you' ? FXC.cyan : FXC.red, len: 3.4, w: 0.26, hot: 3 }); if (this.dp < 1500) sfx('dart', _f2.x, _f2.y, _f2.z); if (me) sfx('alarm');
  }
}
/** A gunship of either side: circles what it is after, the nose always on it, and lets two rockets go now and then. */
class Rotor extends Foe {
  constructor(o) { const f = o.side === 'you', M = MODEL.gunship(f ? 0x2b6fd6 : 0x5a1424); if (!f) redden(M); super(f ? 'fcopter' : 'rotor', M, Object.assign({ r: 2.8, h0: -0.6, h1: 1, big: 2.5, name: f ? 'GUNSHIP' : 'HORNET' }, o)); this.aware = this.hunter = true; this.war = o.war !== false; this.far = 2600; this.a = rng() * TAU; this.dir = rng() < 0.5 ? -1 : 1; this.alt = o.alt || 24 + rng() * 14; this.lead = o.lead || null; this.R = 85 + rng() * 40; this.burst = this.bT = this.pitch = this.roll = this.gp = 0; this.rkT = 4 + rng() * 6; this.err = 0.024; this.loot = f ? '' : 'big'; this.ch = 0; }
  flying() { return true; }
  step(dt) {
    if (this.lead) { const L = this.lead(); if (L) { const o = this.order || (this.order = { r: 260 }); o.x = L.p.x; o.z = L.p.z; } } const T = this.look(dt, 640, -0.4, true), p = this.p, v = this.v, G = this.order; if (this.idle(2000)) return; this.fT -= dt; this.rkT -= dt; const off = G ? Math.hypot(G.x - p.x, G.z - p.z) : 0, go = T && !(G && off > (G.r || 380)); let tx, tz, sp, low = 0;
    if (go) { this.a += this.dir * dt * 0.3; tx = this.know.x + Math.cos(this.a) * this.R; tz = this.know.z + Math.sin(this.a) * this.R; sp = 30 + speedOf(T) * 0.8; low = this.know.y - 4; /* never above it: two of them would climb for ever */ } else { const c = G || this.home; this.a += this.dir * dt * 0.22; tx = c.x + Math.cos(this.a) * 42; tz = c.z + Math.sin(this.a) * 42; sp = 40; }
    const g = Math.max(floorAt(p.x, p.z, 9999), floorAt(p.x + v.x * 1.6, p.z + v.z * 1.6, 9999), 0), ty = Math.max(g + this.alt, Math.min(low, g + tune.rotor_top)), dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz) || 1, k = Math.min(sp, d * 0.9) / d; v.x = damp(v.x, dx * k, 1.1, dt); v.z = damp(v.z, dz * k, 1.1, dt); v.y = damp(v.y, clamp((ty - p.y) * 0.9, -14, 18), 1.8, dt); p.addScaledVector(v, dt); if (p.y < g + 6) p.y = g + 6;
    const l = Math.hypot(v.x, v.z); face(this, go && this.see ? Math.atan2(this.dx, this.dz) : l > 3 ? Math.atan2(v.x, v.z) : this.yaw, 1.7, dt); const s = Math.sin(this.yaw), c = Math.cos(this.yaw), vf = v.x * s + v.z * c, vr1 = v.x * c - v.z * s; this.pitch = damp(this.pitch, clamp(-vf * 0.011, -0.36, 0.3), 2.4, dt); this.roll = damp(this.roll, clamp(-vr1 * 0.012, -0.4, 0.4), 2.4, dt); setPose(this.q, this.yaw, this.pitch, this.roll);
    this.ch -= dt; if (this.ch <= 0 && this.dp < 360) { this.ch = 0.095; sfx('chop', p.x, p.y, p.z); } if (!go) return; const on = this.see && Math.abs(angDiff(Math.atan2(this.dx, this.dz), this.yaw)) < 0.3; this.gp = Math.atan2(this.dy, Math.hypot(this.dx, this.dz));
    if (on && this.fT <= 0 && this.burst <= 0 && this.d < 330) { this.burst = 8; this.bT = 0.25; this.turns(0.6); } if (this.burst > 0 && (this.bT -= dt) <= 0) { this.bT = 0.1; this.burst--; this.spot(0, -0.8, 3.4, _f2); this.bolt(_f2.x, _f2.y, _f2.z, { speed: soft(T) ? 120 : 230, dmg: 0.8 }); if (!this.burst) this.fT = 1.9 + rng() * 1.6; }
    if (on && this.rkT <= 0 && this.d < 300 && !(T.flying && T.flying())) { this.rkT = 9 + rng() * 6; for (const q of [-1.25, 1.25]) { this.spot(q, -0.42, 1.4, _f2); const e = this.aim(_f2.x, _f2.y, _f2.z, 130, _f1); SHOT.fire({ k: 'dart', x: _f2.x, y: _f2.y, z: _f2.z, dx: e.x, dy: e.y, dz: e.z, speed: 130, dmg: (T === GAME.you ? 0.6 : 1) * tune.foe_dart_damage, side: this.side, by: this, blast: 5, life: 5, c: this.side === 'you' ? FXC.cyan : FXC.red, len: 2.4, w: 0.2 }); } sfx('dart', p.x, p.y, p.z); }
  }
  animate(a, dt) { this.M.spin(dt, 34); this.M.gun.rotation.x = -clamp((this.gp || 0) - this.pitch, -1.2, 0.4); }
}
/** A small drone of yours: the moth's flight, four rotors instead of wings. */
class Wasp extends Moth { constructor(o) { const M = MODEL.drone(0x2b6fd6); M.cube.visible = false; M.flap = () => {}; super(Object.assign({ side: 'you', as: 'wasp', M, name: 'DRONE' }, o)); this.aware = this.hunter = this.war = true; this.loot = ''; } animate(a, dt) { this.M.spin(dt, 40); } }
Object.assign(KINDS, { cadet: Cadet, ftank: FTank, ace: class extends Ace { constructor(o) { super(Object.assign({ side: 'you' }, o)); } }, hawk: Ace, rotor: Rotor, fcopter: class extends Rotor { constructor(o) { super(Object.assign({ side: 'you' }, o)); } }, wasp: Wasp });
Object.assign(FOE_NAMES, { hawk: 'HUNTER', rotor: 'HORNET' });
const SKYBORN = { hawk: 300, ace: 300, rotor: 34, fcopter: 34, wasp: 10 };

// ---- The line ----------------------------------------------------------------------------------------------------------------------------
const WEIGHT = { cadet: 1, trooper: 1, skitter: 0.4, ftank: 5, ntank: 5, rotor: 4, fcopter: 4, wasp: 0.6, moth: 0.6, raider: 2, golem: 7, sentry: 2 };
/**
 * Two armies and the line between them. o: x, z (the middle), a (the way your side looks), deep (metres from the middle to where
 * each side comes from), wide (how long the line is), us and them (how many of each kind stand at once), pool (how many come
 * in all: [yours, theirs]), move (how far the line may move either way), from (height to look for the ground from).
 */
class Battle {
  constructor(o) { Object.assign(this, { deep: 125, wide: 84, pool: [1e9, 1e9], move: 55, front: 0, t: 0, us: {}, them: {}, from: 9999 }, o); this.L = [[], []]; this.want = [this.us, this.them]; this.cool = [0, 0]; this.moveT = 9; this.tick = 0; this.lost = [0, 0]; this.over = false; for (const s of [0, 1]) for (const k in this.want[s]) for (let i = 0; i < this.want[s][k]; i++) this.add(s, k, i, true); }
  /** A place on the field: back metres behind the side's own line (towards where it came from), lat metres along it. */
  at(s, lat, back) { const d = this.front + (s ? back : -back), c = Math.cos(this.a), q = Math.sin(this.a); return { x: this.x + q * d + c * lat, z: this.z + c * d - q * lat }; }
  /** Where number i of a kind belongs. */
  slot(s, k, i) { const n = Math.max(1, this.want[s][k] || 1), W = this.wide; if (k === 'ftank' || k === 'ntank' || k === 'golem' || k === 'raider') return this.at(s, ((i + 0.5) / n - 0.5) * W * 1.1, 34 + (i % 2) * 12); if (k === 'rotor' || k === 'fcopter') return this.at(s, ((i + 0.5) / n - 0.5) * W, 70); const m = Math.min(8, n); return this.at(s, ((i % m + 0.5) / m - 0.5) * W, 13 + (i % 2) * 7 + Math.floor(i / m) * 12); }
  add(s, k, i, first) {
    if (this.pool[s] <= 0) return null; this.pool[s]--; const q = this.slot(s, k, i), c = first ? q : (() => { let b = this.at(s, (rng() - 0.5) * this.wide, this.deep); const Y = GAME.you; if (Y && Math.hypot(b.x - Y.p.x, b.z - Y.p.z) < 40) b = this.at(s, (rng() < 0.5 ? -1 : 1) * this.wide * 0.9, this.deep + 30); return b; })();
    const g = groundAt(c.x, c.z, this.from, 0.6), u = spawn(k, c.x, c.z, { y: SKYBORN[k] ? Math.max(0, floorAt(c.x, c.z, 9999)) + SKYBORN[k] : k === 'moth' ? g + 9 : g, yaw: this.a + (s ? Math.PI : 0), aware: true, war: true, order: { x: q.x, z: q.z, r: k === 'rotor' || k === 'fcopter' ? 300 : k === 'skitter' ? 60 : WEIGHT[k] > 1 ? 26 : 22, low: true, a: this.a + (s ? Math.PI : 0) } }); u.slot2 = i; u.fT = 1 + rng() * 3; this.L[s].push(u); return u;
  }
  power(s) { let n = 0; for (const u of this.L[s]) if (u.on) n += WEIGHT[u.kind] || 1; return n; }
  step(dt) {
    this.t += dt; NIGHT.fight(this, dt); this.tick -= dt; if (this.tick > 0) return; this.tick = 0.6; for (const s of [0, 1]) { const L = this.L[s], n = L.length; for (let i = n - 1; i >= 0; i--) if (!L[i].on) L.splice(i, 1); this.lost[s] += n - L.length; this.cool[s] -= 0.6; if (this.cool[s] <= 0) for (const k in this.want[s]) { const here = L.filter(u => u.kind === k), miss = this.want[s][k] - here.length; if (miss <= 0) continue; const free = []; for (let i = 0; i < this.want[s][k]; i++) if (!here.some(u => u.slot2 === i)) free.push(i); for (const i of free.slice(0, WEIGHT[k] > 1 ? 1 : 3)) this.add(s, k, i); this.cool[s] = 4.5; } const late = s && this.pool[1] <= 0 && L.length <= 2 && GAME.you; /* the last ones come for you */ for (const u of L) if (u.order) { const q = late ? GAME.you.p : this.slot(s, u.kind, u.slot2); u.order.x = q.x; u.order.z = q.z; if (late) u.order.r = Math.min(u.order.r || 99, 110); } }
    if ((this.moveT -= 0.6) <= 0) { this.moveT = 7; const a = this.power(0), b = this.power(1); this.front = clamp(this.front + (a - b) / (a + b + 1) * 15 + (this.pool[1] <= 0 ? 10 : 0), -this.move, this.move); } if (!this.L[1].length && this.pool[1] <= 0) this.over = true;
  }
  /** Everybody leaves. Ours walk home unseen, theirs come apart. */
  end() { sendOff(this.L[1]); for (const u of this.L[0]) if (u.on) { u.on = false; u.dying = 0.01; } this.L = [[], []]; this.over = true; }
}
const sized = (W, k) => { const o = {}; for (const q in W) o[q] = Math.max(1, Math.round(W[q] * k)); return o; };

// ---- The war on the open range ----------------------------------------------------------------------------------------------------------------
/** Where the two armies meet when nobody asks them to. tours.js fills this in. */
const FRONTS = [];
/** The battle nearest to you wakes up, one at a time, and jets of both sides meet overhead every so often. */
WAR.range = function (dt) {
  const Y = GAME.you; if (!Y || !FRONTS.length || !tune.war_size) return; const B = this.on; if (B) {
    B.step(dt); const d = Math.hypot(Y.p.x - B.x, Y.p.z - B.z); if (B.over) { this.on = null; this.last = B; this.restT = tune.war_rest; if (d < 500) { const n = Math.round(tune.war_pay * tune.pay_scale); RUN.earn(n); RUN.pop('THE LINE HOLDS  +' + n, '#7dff5a'); sfx('done'); } for (const u of B.L[0]) u.order = null; B.L[0].forEach(u => { u.gone9 = true; }); this.old = B; } else if (d > 1250) { B.end(); this.on = null; this.restT = 0; }
  } else if ((this.restT -= dt) <= 0) {
    let b = 720, F = null; for (const f of FRONTS) { const d = Math.hypot(Y.p.x - f.x, Y.p.z - f.z); if (d < b) { b = d; F = f; } } this.restT = 1; if (F) { if (this.old) { for (const u of this.old.L[0]) if (u.on) { u.on = false; u.dying = 0.01; } this.old = null; } this.on = new Battle(Object.assign({}, F, { us: sized(F.us, tune.war_size), them: sized(F.them, tune.war_size), pool: [1e9, Math.round(tune.war_pool * tune.war_size)] })); if (b < 720 && !F.told) { F.told = true; say(F.say || 'A BATTLE IS ON AHEAD', 2.4); } }
  }
  if (!tune.sky_every) return; this.skyT -= dt; if (this.skyT > 0) return; this.skyT = tune.sky_every * (0.7 + 0.6 * rng()); const n = k => GAME.units.filter(u => u.on && u.kind === k).length; if (n('hawk') || n('ace') > 2) return; this.dogfight(Y.p.x, Y.p.z, 2, 2 + (rng() < 0.4 ? 1 : 0));
};
/** Jets of both sides, coming at each other over a place. */
WAR.dogfight = function (x, z, ours, theirs, o = {}) { const a = o.a != null ? o.a : rng() * TAU, s = Math.sin(a), c = Math.cos(a), g = Math.max(floorAt(x, z, 9999), 0), y = g + (o.up || 230), L = []; const put = (k, i, d) => L.push(spawn(k, x + s * d + c * (i - 0.5) * 60, z + c * d - s * (i - 0.5) * 60, { y: Math.max(y + i * 16, floorAt(x + s * d, z + c * d, 9999) + 120), yaw: a + (d > 0 ? Math.PI : 0), post: { x, y, z, r: 520 }, slot: i })); for (let i = 0; i < ours; i++) put('ace', i, -(o.from || 1100)); for (let i = 0; i < theirs; i++) put('hawk', i, o.from || 1300); return L; };

/** Small signs over your friends' heads, so that nobody shoots at them. */
WAR.marks = function (y) {
  for (const u of this.friends.concat(GAME.units.filter(w => w.on && w.out > 0))) { if (u.dp == null) u.dp = Math.hypot(u.p.x - y.p.x, u.p.z - y.p.z); const far1 = u.small ? 130 : u.n ? 1500 : 420, d = Math.hypot(u.p.x - y.p.x, u.p.z - y.p.z); if (d > far1 || u.prize) continue; const g = u.M.g.position, q = GFX.screen(g.x, g.y + (u.small ? 2.25 : u.h1 + 2.2), g.z, SCR); if (!q.front || q.x < 8 || q.x > W - 8 || q.y < 8 || q.y > H - 8) continue; const k = clamp(1.25 - d / far1, 0.25, 0.9), down1 = u.out > 0, s = u.small ? 4.5 : 6; ctx.globalAlpha = k; ctx.strokeStyle = down1 ? COL.amber : COL.cyan; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(q.x - s, q.y - s); ctx.lineTo(q.x, q.y); ctx.lineTo(q.x + s, q.y - s); ctx.stroke(); if (u.tough && d < 60 || down1 && d < 90) ink(down1 ? u.name + '  ' + Math.ceil(u.out) : u.name, q.x, q.y - 16, 12, down1 ? COL.amber : COL.cyan, 'center'); ctx.globalAlpha = 1; }
};
const SCR = {};
