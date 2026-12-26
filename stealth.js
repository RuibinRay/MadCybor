// PROTOTYPE - NOT FOR PRODUCTION
// Question: Is learning five very different vehicles through graded exams in one big neon world, then fighting on foot, fun for a whole rank?
// Date: 2026-12-25
// Sneaking. A guard notices you a little at a time: it looks up, it comes over, then it knows, and a moment later it has
// called the others. NULL holds the town of SIFR with three cells, and each of them sees the world in its own way.
// They are machines, and they, their names and their senses are invented.
'use strict';

/** hp, ears: times the plain guard's. near: how close it comes in a fight. look: its colours. */
const CELLS = {
  odds: { id: 'odds', n: 'THE ODDS', who: 'ODD', eq: '2n + 1', c: '#ffb020', rgb: [1, 0.62, 0.1], hp: 1, ears: 1, near: 8, tip: 'THE ODDS: WIDE EYES, SHORT SIGHT. COME FROM BEHIND', look: { hull: '#4a3313', panel: '#7a561f', dark: '#1c130a', pale: '#d8b46c', glow: '#ffb020', edge: 0xffb020, coat: '#a26c1c' } },
  primes: { id: 'primes', n: 'THE PRIMES', who: 'PRIME', eq: 'p ∤ ab', c: '#c9a6ff', rgb: [0.7, 0.46, 1], hp: 0.8, ears: 0.6, near: 30, tip: 'THE PRIMES: FAR SIGHT, BUT ONLY WHERE THE VIOLET SPOT FALLS. MOVE WHEN IT HAS PASSED', look: { hull: '#2c2546', panel: '#4b4072', dark: '#14101f', pale: '#c4b4ee', glow: '#c9a6ff', edge: 0xc9a6ff, coat: '#56488c' } },
  hollow: { id: 'hollow', n: 'THE HOLLOW SET', who: 'HOLLOW', eq: '∅ = { }', c: '#ff6a3a', rgb: [1, 0.3, 0.12], hp: 1.7, ears: 1.8, near: 4, tip: 'THE HOLLOW SET: NO BACK TO COME FROM, AND SHARP EARS. CROUCH, KEEP AWAY, OR SHOOT FROM AFAR', look: { hull: '#171416', panel: '#2a2022', dark: '#0a0809', pale: '#7a5242', glow: '#ff5a2a', edge: 0xff5a2a, coat: '#2c2529' } },
};
const none2 = { edge: 0 }, _g1 = new THREE.Vector3(), _g2 = new THREE.Vector3(), CV = new THREE.Color(0.75, 0.5, 1), CR = new THREE.Color(1, 0.2, 0.12);
const inReeds = (x, z) => { for (const q of REEDS) if (Math.hypot(x - q[0], z - q[1]) < q[2]) return true; return false; };

/** The machine's body in a cell's colours, with the thing it sees with: a wide bar, a long tube, or a ring round the head. */
function guardModel(C) {
  const L = C.look, tag = 'guard_' + (C.skin || C.id), M = MODEL.droid(L, tag), D = '#2a2726', E = '#131112', Q = '#a39c92', none = { edge: 0 };
  part(tag + ':eyes', C.id === 'odds' ? k => { // a bar of eyes, wider than the head
    k.box(0.44, 0.092, 0.13, 0, 0.14, 0.04, L.coat, { paint: 1, edge: 0.8 }); k.box(0.42, 0.056, 0.02, 0, 0.14, 0.108, E, none); for (let i = 0; i < 5; i++) k.box(0.066, 0.03, 0.012, (i - 2) * 0.08, 0.14, 0.119, L.glow, { glow: 1, edge: 0 }); k.both(q => { q.cyl(0.052, 0.052, 0.045, 12, 0.236, 0.14, 0.036, D, { ax: 'x', edge: 0.4 }); q.cyl(0.032, 0.032, 0.05, 10, 0.24, 0.14, 0.036, L.glow, { ax: 'x', glow: 0.9, edge: 0 }); });
  } : C.id === 'primes' ? k => { // one long glass
    k.box(0.1, 0.1, 0.08, 0, 0.14, 0.1, D, { edge: 0.4 }); k.cyl(0.05, 0.05, 0.2, 14, 0, 0.14, 0.2, L.coat, { ax: 'z', paint: 1, edge: 0.4 }); k.cyl(0.058, 0.064, 0.12, 14, 0, 0.14, 0.36, D, { ax: 'z', edge: 0.4 }); k.cyl(0.05, 0.05, 0.006, 14, 0, 0.14, 0.422, L.glow, { ax: 'z', glow: 1, edge: 0 }); k.cyl(0.022, 0.022, 0.16, 10, 0.066, 0.186, 0.18, Q, { ax: 'z', edge: 0 }); k.cyl(0.016, 0.016, 0.004, 8, 0.066, 0.186, 0.262, L.glow, { ax: 'z', glow: 1, edge: 0 }); limb(k, [-0.07, 0.2, -0.05], [-0.1, 0.62, -0.12], 0.008, 0.003, Q, { n: 5 });
  } : k => { // eyes all round
    k.ring(0.205, 0.017, 32, 6, 0, 0.16, 0, D, { rx: Math.PI / 2 }); for (let i = 0; i < 10; i++) { const a = i * TAU / 10; k.box(0.064, 0.022, 0.012, Math.sin(a) * 0.217, 0.16, Math.cos(a) * 0.217, L.glow, { glow: 1, edge: 0, ry: a }); } for (let i = 0; i < 4; i++) { const a = (i + 0.5) * Math.PI / 2; limb(k, [Math.sin(a) * 0.07, 0.2, Math.cos(a) * 0.08], [Math.sin(a) * 0.2, 0.165, Math.cos(a) * 0.2], 0.01, 0.008, Q, { n: 5 }); }
  }, M.m, M.head);
  if (C.id === 'hollow') part(tag + ':heavy', k => { shell(k, [[0.12, 0.13, 0.026, 0, 0.132], [0.24, 0.185, 0.04, 0, 0.142], [0.37, 0.185, 0.036, 0, 0.13], [0.43, 0.13, 0.02, 0, 0.1]], L.coat, { paint: 1, edge: 0.9 }); k.ring(0.05, 0.01, 20, 6, 0, 0.29, 0.186, L.glow, { glow: 1, s: [0.86, 1.18, 1] }); k.box(0.011, 0.165, 0.008, 0, 0.29, 0.186, L.glow, { glow: 1, edge: 0, rz: -0.62 }); shell(k, [[0.42, 0.13, 0.115], [0.5, 0.15, 0.135, 0, -0.01]], D, { edge: 0.5 }); k.both(q => shell(q, [[0.24, 0.03, 0.075, 0.292, 0], [0.36, 0.062, 0.112, 0.272, 0], [0.47, 0.058, 0.1, 0.236, 0], [0.5, 0.03, 0.06, 0.205, 0]], L.coat, { paint: 1, edge: 0.9 })); }, M.m, M.torso);
  return M;
}
/** What is left of a guard that was shot. The others know what it means. */
function huskModel(C) {
  const L = C.look, M = new Model(L.coat, L.edge, { metal: 0.35, rough: 0.7, edgeK: 0.12, edgeW: 0.2 }), D = '#2a2726', Q = '#8d867d', P = { paint: 1, edge: 0.4 }; piece('husk_' + (C.skin || C.id), k => {
    k.at(0, 0.12, 0.2, q => { shell(q, [[0.125, 0.095, 0.078], [0.33, 0.172, 0.11], [0.445, 0.058, 0.054]], D); q.both(e => { shell(e, [[0.165, 0.04, 0.014, 0.056, 0.106], [0.36, 0.062, 0.02, 0.088, 0.112], [0.415, 0.036, 0.012, 0.072, 0.09]], L.coat, P); shell(e, [[0.28, 0.028, 0.058, 0.266, 0], [0.4, 0.05, 0.08, 0.23, 0], [0.455, 0.024, 0.048, 0.188, 0]], L.coat, P); }); q.ring(0.034, 0.0075, 14, 5, 0, 0.29, 0.139, '#4a4440', none2); shell(q, [[-0.16, 0.05, 0.06], [-0.05, 0.11, 0.088], [0.05, 0.08, 0.07]], D); }, { rx: -1.5, ry: 0.5, rz: 0.08 });
    k.at(0.42, 0.1, 0.16, q => { shell(q, [[-0.1, 0.05, 0.07], [0.0, 0.08, 0.104], [0.1, 0.036, 0.055]], D); shell(q, [[0.02, 0.084, 0.11], [0.12, 0.037, 0.058]], L.coat, P); }, { rx: 1.2, ry: 0.9 }); limb(k, [-0.1, 0.09, 0.3], [-0.34, 0.07, 0.66], 0.07, 0.05, L.coat, { paint: 1, n: 7, soft: false, edge: 0.3 }); limb(k, [-0.34, 0.07, 0.66], [-0.12, 0.06, 0.98], 0.05, 0.036, D); limb(k, [0.12, 0.09, 0.28], [0.3, 0.07, 0.68], 0.07, 0.05, L.coat, { paint: 1, n: 7, soft: false, edge: 0.3 }); limb(k, [0.3, 0.07, 0.68], [0.34, 0.06, 1.08], 0.05, 0.036, D); limb(k, [-0.24, 0.12, -0.08], [-0.5, 0.05, -0.2], 0.042, 0.03, Q); limb(k, [-0.5, 0.05, -0.2], [-0.44, 0.04, -0.5], 0.034, 0.024, D);
  }, M.m, M.g); return M;
}

/**
 * A guard. mood: 0 calm, 1 it wonders, 2 it knows and fights, 3 it searches. sus: how far it is on the way to knowing, 0 to 1.
 * o: cell, beat [[x, z], …] or nothing (it stays where it stands), yaw, stay (it never leaves its place).
 */
class Guard extends Trooper {
  constructor(o) {
    const C = CELLS[o.cell] || CELLS.odds; super(Object.assign({}, o, { as: 'guard', M: guardModel(C), hp: tune.guard_hp * C.hp })); this.C = C; this.name = o.name && o.name !== 'GUARD' ? o.name : C.who; this.near = C.near + rng() * 4; this.calm = !this.aware; if (this.calm) this.pop = 9; /* it was here before you came: only one that arrives builds itself up */ this.mood = this.aware ? 2 : 0; this.sus = 0; this.k = 0; this.eyeT = rng() * 0.2; this.held = 0; this.callT = 0; this.edgy = 0; this.post = { x: this.p.x, y: this.p.y, z: this.p.z, yaw: this.yaw }; this.rest = rng() * 2; this.loot = rng() < 0.4 ? 'any' : ''; this.reach = 95; this.aimT = 0; this.stay = !!o.stay || C.id === 'primes'; this.fan = null; this.pi = this.beat ? rng() * this.beat.length | 0 : 0;
    if (C.id === 'primes') { this.spots = this.places(); const s = this.spots[0]; this.gaze = { x: s[0], z: s[1], y: s[2], i: 0, t: rng() * 2, tx: s[0], tz: s[1] }; this.order = { x: this.p.x, z: this.p.z, r: 1.4, run: 2 }; }
  }
  /** Spots a watcher on a roof can look down at: open ground it can see from there. */
  places() { const L = [], p = this.p; for (let i = 0; i < 80 && L.length < 8; i++) { const a = this.yaw + (rng() - 0.5) * 4.6, r = 13 + rng() * 60, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r, g = groundAt(x, z, p.y - 1.4, 0.4); if (p.y - g < 2.2 || p.y - g > 14 || !sees(p.x, p.y + 1.7, p.z, x, g + 1, z)) continue; L.push([x, z, g]); } return L.length ? L : [[p.x + Math.sin(this.yaw) * 18, p.z + Math.cos(this.yaw) * 18, p.y]]; }

  // ---- What it senses ----
  /** From how far it would notice Y the way Y moves and stands now. */
  range(Y) {
    const C = this.C.id, foot = Y.kind === 'foot', b = C === 'primes' ? tune.primes_sight : C === 'hollow' ? tune.hollow_sight : tune.odds_sight; return b * LV.sight * tune.foe_sight * (this.mood === 3 ? 1.25 : 1 + 0.08 * this.edgy) * (C === 'primes' ? 1 : WAR.dark(Y)) * (foot ? (Y.low ? tune.low_sight : Y.run ? 1.15 : 1) : Y.kind === 'drone' ? 0.8 : 2.4);
  }
  /** How plainly it sees Y at this moment: 0 not at all, 1 right before its eyes. */
  clear(Y) {
    const C = this.C.id, p = this.p, dx = Y.p.x - p.x, dz = Y.p.z - p.z, d = Math.hypot(dx, dz), up = Y.p.y - p.y, foot = Y.kind === 'foot'; if (d > 230) return 0; let R = this.range(Y), k = 0;
    if (C === 'primes') { const g = this.gaze, r = tune.primes_spot * (foot && Y.low ? 0.8 : 1) + (foot ? 0 : 2), q = Math.hypot(Y.p.x - g.x, Y.p.z - g.z); if (q < r && d < R) k = 1 - 0.55 * q / r; else if (d < 6 && Math.abs(up) < 2.2 && dx * Math.sin(this.yaw) + dz * Math.cos(this.yaw) > 0) k = 0.8; else return 0; }
    else if (C === 'hollow') { if (d > R || Math.abs(up) > 3 && !(Y.flying && Y.flying())) return 0; k = 1 - 0.75 * d / R; }
    else { if (up > 2.8) R *= 0.5; if (d > R) return 0; if (d > 1.9 && dx * Math.sin(this.yaw) + dz * Math.cos(this.yaw) < Math.cos(tune.odds_angle * DEG) * d) return 0; k = 1 - 0.85 * d / R; }
    if (foot && Y.low && d > tune.reed_near && REEDS.length && inReeds(Y.p.x, Y.p.z)) return 0; return sees(p.x, p.y + 1.62, p.z, Y.p.x, Y.my + 0.33, Y.p.z) ? clamp(k, 0.05, 1) : 0;
  }
  note(x, y, z) { this.know.x = x; this.know.y = y; this.know.z = z; }
  /** A few times a second it looks; the meter fills while it sees you, and runs out again when it does not. */
  watch(dt, Y) {
    if (this.eyeT <= 0) { this.eyeT = 0.1 + rng() * 0.06; this.k = Y && Y.on && !Y.gone && !Y.safe ? this.clear(Y) : 0; if (this.k > 0) this.note(Y.p.x, Y.p.y, Y.p.z); else if (rng() < 0.3) this.findHusk(); }
    if (this.k > 0) { this.sus += dt * lerp(tune.guard_slow, tune.guard_fast, this.k * this.k) * (this.mood === 3 ? 1.5 : 1); if (this.sus >= 1) { this.wake(); return; } if (this.sus >= 0.4 && this.mood === 0) this.wonder(); } else this.sus = Math.max(this.mood === 3 ? 0.25 : 0, this.sus - tune.guard_calm * dt);
  }
  /** A sound at q that carries r metres. Soft ones make it look, a bang makes it come. */
  hears(q, r, bang) {
    if (this.aware || !this.on || this.held > 0) return; const R = r * this.C.ears, d = Math.hypot(q.x - this.p.x, q.z - this.p.z); if (d > R) return; this.note(q.x, q.y, q.z); if (bang || r >= 40) { if (r >= 40 && WAR.friends.length) this.wake(); else this.search(q.x, q.z); return; }
    this.sus = Math.min(0.96, this.sus + 0.1 + 0.3 * (1 - d / R)); if (this.sus >= 0.4 && this.mood === 0) this.wonder();
  }
  findHusk() { const p = this.p; for (const w of SNEAK.W) { if (w.seen) continue; const dx = w.x - p.x, dz = w.z - p.z, d = Math.hypot(dx, dz); if (d > tune.husk_sight * LV.sight || Math.abs(w.y - p.y) > 5 || this.C.id === 'odds' && dx * Math.sin(this.yaw) + dz * Math.cos(this.yaw) < 0.3 * d || !sees(p.x, p.y + 1.6, p.z, w.x, w.y + 0.5, w.z)) continue; w.seen = true; this.note(w.x, w.y, w.z); say('THEY FOUND ONE OF THEIR OWN', 2); sfx('spotted', p.x, p.y, p.z); for (const u of SNEAK.L) if (!u.aware && Math.hypot(u.p.x - w.x, u.p.z - w.z) < 48) u.search(w.x, w.z); return; } }

  // ---- Its moods ----
  wonder() { this.mood = 1; this.wT = 0; this.was = this.sus; sfx('huh', this.p.x, this.p.y, this.p.z); this.to = null; }
  wake() {
    if (this.aware || !this.on || this.held > 0) return; this.aware = true; this.calm = false; this.mood = 2; this.lost = 0; this.sus = 1; this.seenT = 0; this.T = null; this.cT = 0; this.fT = Math.max(this.fT, 0.5 + rng() * 0.5); this.callT = SNEAK.alarmT > 0 ? 0 : tune.guard_call; sfx('spotted', this.p.x, this.p.y, this.p.z); events.push('guard knows'); SNEAK.seen++; if (SNEAK.alarmT > 0) SNEAK.raise(this);
  }
  /** It lost you, or heard a bang: it looks about there for a while. */
  search(x, z, t) { if (this.aware || this.mood !== 3) this.to = null; this.aware = false; this.calm = false; this.mood = 3; this.T = null; this.see = false; this.burst = 0; this.aimT = 0; this.callT = 0; this.seek = { x, z }; this.seekT = t || tune.guard_search * (0.85 + 0.3 * rng()); this.sus = Math.max(0.3, Math.min(this.sus, 0.5)); }
  relax() { this.mood = 0; this.calm = true; this.sus = 0; this.k = 0; this.edgy = Math.min(3, this.edgy + 1); this.to = null; this.tr = null; if (this.dp < 50) sfx('calm', this.p.x, this.p.y, this.p.z); }

  hurt(n, o) { if (this.held > 0) return 0; const mine = o && (o.mine || o.by === GAME.you); if (!this.aware && mine) { n *= tune.guard_off; if (n >= this.hp) return Unit.prototype.hurt.call(this, n, o); } return super.hurt(n, o); } /* one that does not know you is not braced for it */
  /** Switched off by hand it is gone without a sound. Shot, it leaves a husk. */
  die(o) {
    if (!this.on) return; this.held = 0; const q = o && (o.quiet || o.hush); if (!q) { super.die(o); if (!this.sent) SNEAK.husk(this); return; } this.on = false; this.dying = o.quiet ? 0.9 : 0.5; GAME.st.kills++; FX.numbers(this.p.x, this.p.y + 0.9, this.p.z, 0.8, FXC.cyan, o.quiet ? 46 : 22); sfx('hush', this.p.x, this.p.y + 1, this.p.z); if (o.quiet) SNEAK.hushed++; else SNEAK.husk(this); if (this.loot) drop(this.p.x, this.p.y, this.p.z, this.loot); events.push('down guard'); if (GAME.onKill) GAME.onKill(this, o);
  }
  /** The Hollow Set fires three at once. Every shot of theirs is heard. */
  bolt(x, y, z, o = {}) { const c = this.C.id === 'primes' ? CV : null; if (this.C.id !== 'hollow') super.bolt(x, y, z, c ? Object.assign({ c }, o) : o); else for (let i = 0; i < 3; i++) { const d = _g1.copy(this.aim(x, y, z, 72, _f1)); d.x += (rng() - 0.5) * 0.1; d.y += (rng() - 0.5) * 0.06; d.z += (rng() - 0.5) * 0.1; super.bolt(x, y, z, { speed: 72, dmg: 0.62, dir: d.normalize() }); } SNEAK.noise(this.p, 45); }

  step(dt) {
    const p = this.p, Y = GAME.you; this.eyeT -= dt; if (this.held > 0) { this.held -= dt; this.v.set(0, 0, 0); this.dp = 1; this.ph = this.wd; return; }
    if (this.aware) {
      if (this.callT > 0) { const w = this.callT; this.callT -= dt; if (this.callT <= 0) SNEAK.raise(this); else if (Math.floor(w * 5) !== Math.floor(this.callT * 5)) sfx('callin', p.x, p.y, p.z); } if (this.C.id === 'primes') this.snipe(dt); else super.step(dt); if (this.on && this.lost > tune.guard_hold && !this.hunter && this.callT <= 0) this.search(this.know.x, this.know.z); return;
    }
    this.dp = Y ? Math.hypot(Y.p.x - p.x, Y.p.y - p.y, Y.p.z - p.z) : 999; if (this.dp > 480) return; this.watch(dt, Y); if (this.aware) return; let a = this.yaw, sp = 0, to = null, turn = 3; this.wayT -= dt; this.rest -= dt;
    if (this.mood === 3) { this.seekT -= dt; if (this.seekT <= 0) this.relax(); }
    if (this.C.id === 'primes') { this.look2(dt); a = Math.atan2(this.gaze.x - p.x, this.gaze.z - p.z); turn = 6; const q = this.post; if (Math.hypot(q.x - p.x, q.z - p.z) > 1.6) { to = q; sp = 1.8; } }
    else if (this.mood === 3) {
      if (!this.to || (this.toT -= dt) <= 0) this.stroll(); if (Math.hypot(this.to.x - p.x, this.to.z - p.z) < 1.3) { if (this.rest < -1) this.rest = 1.1 + rng() * 1.3; if (this.rest <= 0) this.stroll(); a = this.yaw + Math.sin(this.t * 3.2) * 2.2 * dt * 3; } else if (this.rest <= 0) { to = this.to; sp = 3.2; }
    } else if (this.mood === 1) { /* it stops and looks, then goes to see */
      this.wT += dt; this.was = Math.max(this.was, this.sus); const kx = this.know.x - p.x, kz = this.know.z - p.z, d = Math.hypot(kx, kz); a = Math.atan2(kx, kz); turn = 4; if (this.wT > 1.3) { if (this.was < 0.55 || this.stay || this.wT > 16) { if (this.sus < 0.2 || this.wT > 16) { this.mood = 0; this.tr = null; } } else if (d > 1.8 && !(this.atT > 0)) { to = this.know; sp = 2; } else { this.atT = (this.atT || 0) + dt; a = this.yaw + Math.sin(this.t * 2.4) * 2 * dt * 3; if (this.atT > 2.6 && this.sus < 0.3) { this.mood = 0; this.atT = 0; this.tr = null; } } } else this.atT = 0;
    } else if (this.beat) { const b = this.beat[this.pi % this.beat.length]; if (Math.hypot(b[0] - p.x, b[1] - p.z) < 1.3) { this.pi++; this.rest = b[2] != null ? b[2] : 1.2 + rng() * 2.2; this.turnY = this.yaw + (rng() < 0.5 ? -1 : 1) * (0.7 + rng()); } if (this.rest > 0) a = this.turnY != null ? this.turnY : a; else { to = { x: b[0], z: b[1] }; sp = this.pace || tune.guard_walk; } }
    else { const q = this.post; if (Math.hypot(q.x - p.x, q.z - p.z) > 1) { to = q; sp = this.pace || tune.guard_walk; } else { a = q.yaw + Math.sin(this.t * 0.55 + q.x) * 0.85; turn = 1.4; } }
    if (to) { if (this.wayT <= 0) { this.wayT = 0.24; this.way = headTo(this, to.x, to.z, 2); } a = this.way; } face(this, a, turn, dt); stride(this, dt, to ? Math.sin(this.way) * sp : 0, to ? Math.cos(this.way) * sp : 0, 0.4, 1.7, 8); if (this.sunk()) return; if (rng() < 0.3) apart(this, 1.5); this.lowK = damp(this.lowK, 0, 9, dt); this.ph = this.wd; this.wd += Math.hypot(this.v.x, this.v.z) * dt; this.q.setFromAxisAngle(_up, this.yaw);
  }
  /** The next place to look behind while it searches. */
  stroll() { const s = this.seek, N = navAt(this.p.x, this.p.z); let x = s.x, z = s.z; if (this.to) { const a = rng() * TAU, r = 3 + rng() * tune.search_wide; x += Math.sin(a) * r; z += Math.cos(a) * r; } if (N && N.has(x, z)) { const c = N.cell(x, z); if (c >= 0) { x = N.x0 + (c % N.n + 0.5) * N.C; z = N.z0 + ((c / N.n | 0) + 0.5) * N.C; } } this.to = { x, z }; this.toT = 9; this.rest = 0; if (this.stay && Math.hypot(this.post.x - x, this.post.z - z) > 6) this.to = { x: this.post.x, z: this.post.z }; }
  /** Moves the violet spot: from place to place, or after you once it has caught something. */
  look2(dt) {
    const g = this.gaze; let v = tune.primes_follow; if (this.k > 0 || this.mood === 1) { g.tx = this.know.x; g.tz = this.know.z; if (this.mood === 1) { this.wT += dt; if (this.wT > 3.4 && this.sus < 0.2) this.mood = 0; } } else { g.t -= dt; if (this.mood === 3) { if (g.t <= 0) { g.t = 1.3 + rng(); const a = rng() * TAU, r = rng() * tune.search_wide; g.tx = this.seek.x + Math.sin(a) * r; g.tz = this.seek.z + Math.cos(a) * r; } } else if (g.t <= 0) { const n = this.spots.length; g.i = (g.i + 1 + (rng() * Math.max(1, n - 1) | 0)) % n; g.t = tune.primes_rest * (0.75 + 0.5 * rng()); g.tx = this.spots[g.i][0]; g.tz = this.spots[g.i][1]; } }
    const dx = g.tx - g.x, dz = g.tz - g.z, d = Math.hypot(dx, dz); if (!(this.k > 0 || this.mood === 1)) v = Math.max(12, d * 2.2); if (d > 0.02) { const s = Math.min(1, v * dt / d); g.x += dx * s; g.z += dz * s; } g.y = heightAt(g.x, g.z);
  }
  /** A watcher's fight: it stays on its roof, a line grows towards you, then one hard shot along it. The line stands still just before: that is the moment to step aside. */
  snipe(dt) {
    const T = this.look(dt, 150, 1.6), p = this.p; this.fT -= dt; let a = this.yaw; if (T && this.see) { a = Math.atan2(this.dx, this.dz); if (this.aimT <= 0 && this.fT <= 0 && this.d < 170) { this.aimT = tune.prime_tell; this.lk = null; sfx('charge', p.x, p.y, p.z); } } if (this.aimT > 0) { this.aimT -= dt; if (!this.see && !this.lk) this.aimT = 0; this.spot(-0.1, 1.4, 1.1, _g2); if (this.aimT < 0.3 && !this.lk && this.see) { const e = this.err; this.err = 0.012; this.lk = this.aim(_g2.x, _g2.y, _g2.z, 260, new THREE.Vector3()).clone(); this.err = e; } if (this.aimT <= 0 && this.lk) { this.bolt(_g2.x, _g2.y, _g2.z, { speed: 260, dmg: tune.prime_shot, dir: this.lk, w: 0.16, snd: 'tang' }); this.lk = null; this.fT = 1.5 + rng() * 1.4; } }
    face(this, a, 5, dt); stride(this, dt, 0, 0, 0.4, 1.7, 8); this.ph = this.wd; this.lowK = damp(this.lowK, this.see ? 1 : 0, 6, dt); this.q.setFromAxisAngle(_up, this.yaw); if (this.gaze && T) { this.gaze.x = this.know.x; this.gaze.z = this.know.z; }
  }

  /** Where the head points while it is calm: the Primes at their spot, the Hollow Set all round, the Odds straight on, as their sight does. */
  gape() { const q = this.gaze; return q ? [0, Math.atan2(q.y - this.p.y - 1.6, Math.hypot(q.x - this.p.x, q.z - this.p.z))] : [this.C.id === 'odds' ? Math.sin(this.t * 0.9 + this.post.x) * 0.22 : 0, 0]; }
  nod(dt) { super.nod(dt); if (this.C.id === 'hollow' && !this.aware) this.M.head.rotation.y = this.t * (this.mood ? 2.6 : 1.1) + this.post.z; }
  animate(a, dt) {
    if (this.held > 0) { this.M.walk(this.wd, 0, 0.25); this.M.arms.rotation.x = 0.9; return; } super.animate(a, dt); if (this.C.id !== 'primes' || this.dp > 260 || !this.on) return; const g = this.M.g.position, q = this.gaze; _g1.set(0, 1.66 - this.lowK * 0.36, 0.5).applyQuaternion(this.M.g.quaternion).add(g);
    if (this.aimT > 0) { const T = this.T || GAME.you, d = this.lk ? _g2.copy(this.lk) : _g2.set(T.p.x - _g1.x, T.my - _g1.y, T.p.z - _g1.z).normalize(), l = rayWorld(_g1.x, _g1.y, _g1.z, d.x, d.y, d.z, 170), k = this.lk ? 3 : 1.3; RAYS.add(_g1.x, _g1.y, _g1.z, _g1.x + d.x * l, _g1.y + d.y * l, _g1.z + d.z * l, 0.02, 0.03, CR, k, k); } else if (!this.aware) { RAYS.add(_g1.x, _g1.y, _g1.z, q.x, q.y + 0.1, q.z, 0.02, 0.05, this.sus > 0.4 ? CR : CV, 1.2, 0.5); if (NIGHT.k > 0.45) POOLS.add(q.x, q.z, 0, tune.primes_spot, tune.primes_spot, CV, 6); }
  }
  /** Its sight on the small map. */
  cone(x, w, z, T) {
    if (this.aware || LV.id === 'hard' || !GAME.you) return; const C = this.C, p = this.p; ctx.fillStyle = C.c; const a0 = ctx.globalAlpha; ctx.globalAlpha = a0 * 0.3; ctx.beginPath(); if (C.id === 'primes') { const [u, v] = T(this.gaze.x, this.gaze.z); ctx.arc(u, v, Math.max(2, tune.primes_spot * z), 0, TAU); ctx.fill(); seg(x, w, u, v, C.c, 1); } else if (C.id === 'hollow') { ctx.arc(x, w, this.range(GAME.you) * z, 0, TAU); ctx.fill(); } else { const R = this.range(GAME.you), h = tune.odds_angle * DEG; ctx.moveTo(x, w); for (let i = -3; i <= 3; i++) { const b = this.yaw + h * i / 3, [u, v] = T(p.x + Math.sin(b) * R, p.z + Math.cos(b) * R); ctx.lineTo(u, v); } ctx.closePath(); ctx.fill(); } ctx.globalAlpha = a0;
  }
}
KINDS.guard = Guard; FOE_NAMES.guard = 'GUARD';

// ---- What {use} does near things that are no machine ---------------------------------------------------------------------------------------
/** { x, y, z, r, name, act(run), on(), hold }: hold: seconds the key must stay down. */
const USES = [];
const TAKE = { name: 'SWITCH IT OFF', u: null, act() { if (this.u && this.u.on && GAME.foot === GAME.you) GAME.foot.seize(this.u); } };
function handy(y) { const g = SNEAK.behind(y); if (g) { TAKE.u = g; return TAKE; } let b = null, bd = 1e9; for (const q of USES) { if (q.on && !q.on()) continue; const d = Math.hypot(q.x - y.p.x, q.z - y.p.z); if (d < (q.r || 2.2) && Math.abs(q.y - y.p.y) < 2.4 && d < bd) { bd = d; b = q; } } return b; }

// ---- All of them together --------------------------------------------------------------------------------------------------------------------
const SNEAK = {
  N: 12, S: 22, L: [], W: [], alarmT: 0, raised: 0, hushed: 0, seen: 0, state: 0, top: 0, told: {}, o: null, near: 999, seekT: 0,
  init(world) {
    const N = this.N, V = this.S + 2, id = []; this.pos = new Float32Array(N * V * 3); this.col = new Float32Array(N * V * 4); for (let i = 0; i < N; i++) for (let j = 0; j < this.S; j++) id.push(i * V, i * V + j + 1, i * V + j + 2); const g = this.geo = new THREE.BufferGeometry(); g.setIndex(id); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.col, 4));
    const o = this.o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); o.frustumCulled = false; o.renderOrder = 2; o.visible = false; world.add(o);
  },
  reset() { this.L.length = 0; for (const w of this.W) w.M.drop(); this.W.length = 0; USES.length = 0; this.alarmT = this.raised = this.hushed = this.seen = this.state = this.top = 0; this.near = 999; if (this.o) this.o.visible = false; },
  step(dt) {
    const L = this.L, Y = GAME.you; L.length = 0; for (const u of WAR.foes) if (u.C) L.push(u); this.state = 0; this.top = 0; this.near = 999; this.seekT = 0; if (!L.length) { this.alarmT = 0; return; } let hot = false; for (const u of L) { if (u.dp < this.near) this.near = u.dp; if (u.aware) { hot = true; this.state = 3; } else { if (u.mood === 3) { this.state = Math.max(this.state, 2); this.seekT = Math.max(this.seekT, u.seekT); } else if (u.mood === 1) this.state = Math.max(this.state, 1); this.top = Math.max(this.top, u.sus); } } this.alarmT = hot && this.alarmT > 0 ? Math.max(this.alarmT, 6) : Math.max(0, this.alarmT - dt);
    if (RUN && RUN.phase === 'go' && RUN.tipT <= 0 && Y && Y.on && soft(Y)) for (const u of L) if (!this.told[u.C.id] && u.dp < 50 && Math.abs(angDiff(Math.atan2(u.p.x - Y.p.x, u.p.z - Y.p.z), VIEW.yaw)) < 0.5 && sees(VIEW.at.x, VIEW.at.y, VIEW.at.z, u.p.x, u.p.y + 1.5, u.p.z)) { this.told[u.C.id] = 1; RUN.tip(u.C.tip, 9); break; }
  },
  noise(p, r) { for (const u of this.L) u.hears(p, r); },
  /** The call went out. Near ones come to fight, the rest go looking. */
  raise(u) {
    const first = this.alarmT <= 0; this.alarmT = tune.alarm_time; if (!first) { for (const w of this.L) if (!w.aware && w.mood === 3 && w !== u && Math.hypot(w.p.x - u.p.x, w.p.z - u.p.z) < 210) w.search(u.know.x, u.know.z); return; } /* they are up already: only the place is passed on */ { this.raised++; say('THE ALARM IS OUT', 2); sfx('alarm', u.p.x, u.p.y, u.p.z); events.push('alarm'); if (RUN && RUN.step && RUN.step.alarm) RUN.step.alarm(RUN, u); } const K = u.know; for (const w of this.L) { if (w.aware) w.callT = 0; if (w === u || w.aware || !w.on || w.held > 0) continue; const d = Math.hypot(w.p.x - u.p.x, w.p.z - u.p.z); if (d < tune.alarm_near) { w.note(K.x, K.y, K.z); w.aware = true; w.calm = false; w.mood = 2; w.lost = 0; w.sus = 1; w.callT = 0; w.fT = Math.max(w.fT, 0.8 + rng()); } else if (d < 210) w.search(K.x, K.z); }
  },
  /** One of the searchlights has you: they come and look. */
  lit(y) { for (const u of this.L) if (!u.aware && Math.hypot(u.p.x - y.p.x, u.p.z - y.p.z) < 90) { u.note(y.p.x, y.p.y, y.p.z); u.search(y.p.x, y.p.z); } },
  husk(u) { const M = huskModel(u.C); M.g.position.copy(u.p); M.g.rotation.y = u.yaw; GFX.world.add(M.g); this.W.push({ x: u.p.x, y: u.p.y, z: u.p.z, seen: false, M }); if (this.W.length > 14) this.W.shift().M.drop(); },
  /** The guard you could switch off by hand now: close, from behind, and it does not know. */
  behind(y) { let b = null, bd = tune.takedown_reach; if (y.busyT > 0) return null; for (const u of this.L) { if (u.aware || u.held > 0 || Math.abs(u.p.y - y.p.y) > 1.3) continue; const dx = y.p.x - u.p.x, dz = y.p.z - u.p.z, d = Math.hypot(dx, dz); if (d > bd || u.C.id !== 'hollow' && dx * Math.sin(u.yaw) + dz * Math.cos(u.yaw) > 0.2 * d || Math.abs(angDiff(Math.atan2(-dx, -dz), VIEW.yaw)) > 1.25) continue; bd = d; b = u; } return b; },
  /** After you were put back: whoever is left forgets, and goes back to its place. */
  forget() { this.alarmT = 0; for (const u of this.L) { if (u.hunter) continue; u.aware = false; u.relax(); u.edgy = 0; u.callT = 0; u.burst = 0; u.aimT = 0; u.T = null; if (u.beat) { const b = u.beat[u.pi % u.beat.length], g = groundAt(b[0], b[1], u.post.y + 1.2, 0.6); u.put(b[0], g, b[1], u.yaw); } else u.put(u.post.x, u.post.y, u.post.z, u.post.yaw); } },

  // ---- What they see, on the ground ----
  draw(dt) {
    if (!this.o) return; const Y = GAME.you, H0 = LV.id === 'hard' ? 0 : LV.id === 'easy' ? tune.cones_easy : tune.cones_normal; let n = 0; if (this.L.length && Y && Y.on && H0 > 0) { const L = this.L.filter(u => u.on && !u.aware && !(u.held > 0) && (u.C.id === 'primes' ? Math.hypot(u.gaze.x - Y.p.x, u.gaze.z - Y.p.z) : u.dp) < H0).sort((a, b) => a.dp - b.dp); for (const u of L) { if (n >= this.N) break; this.fan(n++, u, Y, dt); } }
    this.o.visible = n > 0; if (n) { this.geo.setDrawRange(0, n * this.S * 3); this.geo.attributes.position.needsUpdate = this.geo.attributes.color.needsUpdate = true; }
  },
  fan(i, u, Y, dt) {
    const S = this.S, V = S + 2, C = u.C, id = C.id, g = u.M.g.position, all = id !== 'odds', h = all ? Math.PI : tune.odds_angle * DEG, R = id === 'primes' ? tune.primes_spot * (Y.low ? 0.8 : 1) : u.range(Y), cx = id === 'primes' ? u.gaze.x : g.x, cz = id === 'primes' ? u.gaze.z : g.z, flat = id !== 'primes' && Math.abs(g.y - heightAt(g.x, g.z)) > 0.7 ? g.y + 0.1 : null, yaw = id === 'odds' ? u.yaw : 0; if (!u.fan) { u.fan = new Float32Array(S + 1).fill(R); u.fanN = 0; }
    if (id === 'primes') u.fan.fill(R); else { /* a third of its rays are looked at again in each picture */ for (let j = u.fanN % 3; j <= S; j += 3) { const a = yaw + lerp(-h, h, j / S), q = rayWorld(g.x, g.y + 1, g.z, Math.sin(a), 0, Math.cos(a), R); u.fan[j] = lerp(u.fan[j], Math.min(R, q), 0.6); } u.fanN++; }
    const p = this.pos, c = this.col, hot = clamp(u.sus, 0, 1), r = lerp(C.rgb[0], 1, hot), gr = lerp(C.rgb[1], 0.12, hot), b = lerp(C.rgb[2], 0.08, hot), k = (u.mood === 3 ? 1.25 : 1) * lerp(1, 0.6, NIGHT.k) * smooth(H0Of(), H0Of() * 0.6, id === 'primes' ? Math.hypot(cx - Y.p.x, cz - Y.p.z) : u.dp), in0 = id === 'odds' ? 0.42 : 0.12, rim = id === 'odds' ? 0.08 : 0.34; let o = i * V;
    const put = (x, z, al) => { p[o * 3] = x; p[o * 3 + 1] = flat != null ? flat : heightAt(x, z) + 0.11; p[o * 3 + 2] = z; c[o * 4] = r; c[o * 4 + 1] = gr; c[o * 4 + 2] = b; c[o * 4 + 3] = al * k; o++; }; put(cx, cz, in0); for (let j = 0; j <= S; j++) { const a = yaw + lerp(-h, h, j / S), q = u.fan[j]; put(cx + Math.sin(a) * q, cz + Math.cos(a) * q, id === 'odds' ? lerp(in0, rim, q / R) : rim); }
  },

  // ---- What you are told ----
  /** An arc for each guard that is noticing you, on the side where it stands, and a sign over its head. */
  arcs(y) {
    if (!this.L.length) return; const cx = W / 2, cy = H / 2, R = 96; for (const u of this.L) {
      if (!u.on || u.dp > 150) continue; const hot = u.aware, k = hot ? 1 : clamp(u.sus, 0, 1); if (k < 0.05 && u.mood !== 3 || hot && !u.see && u.lost > 3) continue; const a = angDiff(VIEW.yaw, Math.atan2(u.p.x - y.p.x, u.p.z - y.p.z)) - Math.PI / 2, c = hot ? COL.red : k > 0.4 ? COL.amber : '#eaf2ff'; ctx.globalAlpha = hot ? 0.75 : 0.35 + 0.6 * k; ring(cx, cy, R, 'rgba(5,8,22,0.55)', 9, a - 0.2, a + 0.2); ring(cx, cy, R, c, 5, a - 0.2 * k, a + 0.2 * k); ctx.globalAlpha = 1;
      if (u.mood && u.dp < 110) { const s = GFX.screen(u.M.g.position.x, u.M.g.position.y + 2.25, u.M.g.position.z, _g1); if (s.front && s.x > 20 && s.x < W - 20 && s.y > 40 && s.y < H - 60) { ink(hot ? '!' : u.mood === 3 ? '…' : '?', s.x, s.y - 6, hot ? 30 : 25, hot ? COL.red : COL.amber, 'center', 800); if (hot && u.callT > 0) ring(s.x, s.y - 6, 20, COL.red, 4, -Math.PI / 2, -Math.PI / 2 + TAU * u.callT / tune.guard_call); } }
    }
  },
  /** One line under the compass. Returns how much room it took. */
  words(cx, y0, y) {
    if (!this.L.length || this.near > 130 || !soft(y) || RUN.E && RUN.E.loud) return 0; let s = '', c = COL.dim; const call = this.L.find(u => u.aware && u.callT > 0); if (call) { s = 'STOP IT BEFORE IT CALLS THE OTHERS  ' + call.callT.toFixed(1); c = Math.floor(HUD.t * 7) % 2 ? COL.red : COL.amber; } else if (this.state === 3) { s = 'THEY KNOW YOU ARE HERE'; c = COL.red; } else if (this.state === 2) { s = 'THEY ARE SEARCHING  ' + Math.ceil(this.seekT); c = COL.amber; } else if (this.top > 0.4) { s = 'SOMETHING HAS CAUGHT ITS EYE'; c = COL.amber; } else { s = y.low && inReeds(y.p.x, y.p.z) ? 'HIDDEN IN THE REEDS' : y.low ? 'UNSEEN, CROUCHING' : 'UNSEEN'; c = 'rgba(125,255,170,0.9)'; } ink(s, cx, y0, 14.5, c, 'center', 700); return 26;
  },
};
const H0Of = () => (LV.id === 'easy' ? tune.cones_easy : tune.cones_normal);

// ---- Who holds SIFR -------------------------------------------------------------------------------------------------------------------------------
/** Ways the Odds walk, in metres from the middle of the town. */
const BEATS = [
  [[0, -106], [0, -26]], [[0, 26], [0, 106]], [[-26, 0], [-106, 0]], [[-20, -20], [-57, -20], [-57, -57], [-20, -57]], [[20, 20], [57, 20], [57, 57], [20, 57]], [[-10, -8], [9, -9], [11, 10], [-12, 9]], [[26, 0], [106, 0]], [[-20, 20], [-57, 20], [-57, 57], [-20, 57]],
  [[20, -20], [32, -20], [32, -76], [20, -76]], [[-76, -20], [-76, -76], [-38, -76], [-38, -20]], [[76, 20], [76, 76], [38, 76], [38, 20]], [[-94, 20], [-94, 50], [-57, 50], [-57, 20]], [[-38, 94], [38, 94]], [[46, -44], [66, -50], [82, -60], [66, -74], [48, -70]],
];
/** Roofs the Primes watch from, best first: a house in the net of the town, and which way they face. */
const PERCHES = [['-2,-1', 0.8], ['1,-3', -0.6], ['2,2', -2.4], ['-1,-4', 0.2], ['4,-1', -1.6], ['-2,2', 2.2], ['1,4', 3], ['-4,-2', 1.4]];
/** Where the Hollow Set stands: [x, z, yaw, never leaves its place]. The gate of the Kasbah, its jail, the counting house, the yard. */
const HOLLOWS = [[37, -61.6, -1.57], [37, -70.4, -1.57], [86.4, -49, -1.57, 1], [68.2, -81.6, 0, 1], [79.5, -75.5, 0], [58, -63, -1.57], [86.2, -56.5, -1.57], [48, -90, 0.8], [66, -88, 1.57], [90, -80, -1.2]];
/** Fills the town. o: odds, primes, hollow (how many on NORMAL), lamps (searchlights on the fort). Harder levels bring more. */
function garrison(o = {}) {
  const P = PLACES.sifr, S = SPOT.sifr, G = [], n = (k, d, L) => Math.min(L.length, Math.max(k === 0 ? 0 : 1, Math.round((k == null ? d : k) * LV.n))), put = (cell, x, y, z, q) => { const g = spawn('guard', x, z, Object.assign({ cell, y }, q)); G.push(g); return g; };
  BEATS.slice(0, n(o.odds, 8, BEATS)).forEach((L, i) => { const b = L.map(q => [P.x + q[0], P.z + q[1]]), s = b[i % b.length]; put('odds', s[0], groundAt(s[0], s[1], P.y + 1.4, 0.6), s[1], { beat: b, yaw: rng() * TAU }); });
  PERCHES.slice(0, n(o.primes, 4, PERCHES)).forEach(([id, yaw]) => { const r = S.roofs[id]; if (r) put('primes', r[0], groundAt(r[0], r[2], r[1] + 1.4, 0.6), r[2], { yaw }); }); if (LV.id !== 'easy' && o.primes !== 0) { const w = S.fort.walk[0]; put('primes', w[0], w[1] + 0.1, w[2], { yaw: 0 }); }
  HOLLOWS.slice(0, n(o.hollow, 6, HOLLOWS)).forEach(([x, z, yaw, stay]) => put('hollow', P.x + x, groundAt(P.x + x, P.z + z, P.y + 1.4, 0.6), P.z + z, { yaw, stay: !!stay }));
  if (o.lamps !== false) for (const [x, z, yaw, span, lo, hi] of S.lamps) spawn('lamp', P.x + x, P.z + z, { y: P.y + 10.3, yaw, span, lo, hi, rate: 0.2, seen: y => SNEAK.lit(y) }); return G;
}
