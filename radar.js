// PROTOTYPE - NOT FOR PRODUCTION
// Question: Is learning five very different vehicles through graded exams in one big neon world, then fighting on foot, fun for a whole rank?
// Date: 2026-12-25
// Finding and hitting things from far away: the radar scope, the three kinds of seekers, the ring that shows what is flying
// at you, and the page of numbers. How a radar or a seeker works here is a rule of play and nothing else.
'use strict';

// ---- Seekers ---------------------------------------------------------------------------------------------------------------
/** What each one is good for. Its numbers are in config.js, under its short name. */
const SEEKERS = {
  cos: { id: 'cos', name: 'COSINE', eq: 'cos θ', what: 'QUICK AND NIMBLE, BUT SHORT. FLARES FOOL IT', c: '#ff4fdc', len: 3, w: 0.2 },
  sec: { id: 'sec', name: 'SECANT', eq: 'sec θ', what: 'FAR AND FAST, BUT TURNS WIDE. IT NEEDS YOUR RADAR', c: '#19e3ff', len: 4.6, w: 0.24 },
  int: { id: 'int', name: 'INTEGRAL', eq: '∫ f(x) dx', what: 'GROUND AND SEA ONLY. SLOW, WITH A WIDE BLAST. TAKES TWO', c: '#ffb020', len: 3.4, w: 0.36 },
};
for (const k in SEEKERS) SEEKERS[k].col = new THREE.Color(SEEKERS[k].c);
const CARRIES = { jet: ['cos', 'sec', 'int'], gunship: ['cos', 'int'], boat: ['cos', 'int'] }, sk = (K, n) => tune[K.id + '_' + n];
const seekerOf = m => { const L = CARRIES[m.kind]; return L ? SEEKERS[L[(m.msl || 0) % L.length]] : null; };
/** The next kind of seeker this machine carries. */
function nextSeeker(m) { const L = CARRIES[m.kind]; if (!L) return; m.msl = ((m.msl || 0) + 1) % L.length; m.lockU = null; m.lockK = 0; const K = seekerOf(m); sfx('swap'); say(K.name + '. ' + K.what, 2.6); }
/** Whether the seeker chosen now can be locked on that. */
function fits(m, u) { const K = seekerOf(m); if (u.small) return false; if (!K) return true; if (K.id === 'int') return !(u.flying && u.flying()); return K.id === 'sec' ? RADAR.knows(u) : true; }

// ---- The scope -------------------------------------------------------------------------------------------------------------------
/** A beam goes round, and what it touches lights up and fades. Hills hide things from it, and so does flying low. */
const RADAR = {
  a: 0, i: 1, reachT: 0,
  reset() { this.a = 0; this.i = 1; },
  /** Metres from the middle to the rim, for the machine you are in. */
  span(y, i = this.i) { return Math.min(74 / (MINI[y.kind] || 0.2) * [0.42, 1, 2.5][i], 5200); },
  /** How far the beam reaches. On foot the academy's own masts do the looking. */
  reach(y) { return (y.kind === 'foot' || y.kind === 'drone' ? tune.radar_foot : tune.radar_range) * (1 + tune.up_radar * (UP.radar || 0)); },
  turn() { this.i = (this.i + 1) % 3; const y = GAME.you; sfx('move'); if (y) say('RADAR  ' + far(this.span(y)), 1.2); },
  finds(y, u, d) {
    if (u.hidden || u.kind === 'popup' && !u.up || d > this.reach(y)) return false; if (d < 60) return true; if (u.flying && u.flying() && d > 350 && u.p.y - Math.max(0, floorAt(u.p.x, u.p.z, 9999)) < tune.radar_low) return false; if (y.kind === 'foot') return true;
    return sees(y.p.x, y.my + 3, y.p.z, u.p.x, u.tall ? u.p.y + u.tall : u.my + 1.6, u.p.z);
  },
  /** Seen by the beam not long ago, or near enough to need none. */
  knows(u) { return u.eT != null && u.eT < tune.radar_turn * 1.6 || (u.dp != null ? u.dp : u.d) < tune.radar_near; },
  step(dt) {
    const y = GAME.you; if (!y) return; const w = TAU * dt / tune.radar_turn, a0 = this.a; this.a = (a0 + w) % TAU;
    for (const u of WAR.foes) { u.eT = (u.eT == null ? 99 : u.eT) + dt; const dx = u.p.x - y.p.x, dz = u.p.z - y.p.z, b = (Math.atan2(dx, dz) - a0 + TAU * 2) % TAU; if (b >= w) continue; const d = Math.hypot(dx, u.p.y - y.p.y, dz); if (!this.finds(y, u, d)) continue; if (u.eT > 9 && u.big > 2 && u.flying && u.flying() && y.flying && y.flying() && d < this.span(y)) sfx('ping'); u.eT = 0; u.ex = u.p.x; u.ez = u.p.z; }
  },
  /** Draws what is known on the small map. T: world to screen, inside: in a cave, where there is no beam and only ears. */
  draw(cx, cy, R, y, z, T, inside) {
    const S = this.span(y), px = y.p.x, pz = y.p.z; if (!inside) {
      ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R - 1, 0, TAU); ctx.clip(); ctx.lineWidth = 2.4; for (let i = 0; i < 16; i++) { const a = this.a - i * 0.045, [x, w] = T(px + Math.sin(a) * R / z, pz + Math.cos(a) * R / z); ctx.strokeStyle = 'rgba(125,255,170,' + (0.4 * Math.pow(1 - i / 16, 1.6)).toFixed(3) + ')'; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(x, w); ctx.stroke(); } ctx.restore(); ring(cx, cy, R * 0.5, 'rgba(125,255,170,0.22)', 1);
    }
    for (const u of WAR.foes) {
      if (u.kind === 'popup' && !u.up) continue; const d = Math.hypot(u.p.x - px, u.p.y - y.p.y, u.p.z - pz), live = d < tune.radar_near || inside; if (u.calm != null && !u.tagged && !u.aware && d > 26) continue; if (!live && !(u.eT < tune.radar_turn * 2.1)) continue; const [x, w] = T(live ? u.p.x : u.ex, live ? u.p.z : u.ez), q = Math.hypot(x - cx, w - cy); if (q > R - 4) continue; ctx.globalAlpha = live ? 1 : clamp(1.15 - u.eT / (tune.radar_turn * 2.1), 0.12, 1);
      if (u.cone) u.cone(x, w, z, T); if (u.thing) { diamond(x, w, 4.4, COL.amber, true); continue; } const c = ctx.fillStyle = COL.red, r = u.small ? 2.5 : 4; if (u.flying && u.flying() && !u.small) { const up = u.p.y - y.p.y, h = Math.abs(up) < 60 ? 0 : up > 0 ? -9 : 9; ctx.beginPath(); ctx.moveTo(x, w - 5); ctx.lineTo(x + 5, w + 4); ctx.lineTo(x - 5, w + 4); ctx.closePath(); ctx.fill(); if (h) seg(x, w + (h > 0 ? 4 : -5), x, w + h + (h > 0 ? 3 : -3), c, 1.6); } else { ctx.beginPath(); ctx.arc(x, w, r, 0, TAU); if (u.aware || u.calm == null) ctx.fill(); else { ctx.lineWidth = 1.6; ctx.strokeStyle = c; ctx.stroke(); } }
    }
    for (const s of SHOT.L) { if (!s.on || s.k !== 'dart') continue; const [x, w] = T(s.x, s.z); if (Math.hypot(x - cx, w - cy) > R - 4) continue; const f = s.side === 'foe'; ctx.globalAlpha = f && Math.floor(HUD.t * 9) % 2 ? 0.35 : 1; ctx.fillStyle = f ? '#ffffff' : COL.cyan; ctx.fillRect(x - 1.6, w - 1.6, 3.2, 3.2); } ctx.globalAlpha = 1; this.said = far(S);
  },
  /** Under the scope: how far it shows, and how many of them are after you. */
  words(cx, y0) { ink(this.said || '', cx, y0, 12, 'rgba(125,255,170,0.95)', 'center', 700); if (WAR.aim > 0 && !(SNEAK.L.length && SNEAK.near < 130 && SNEAK.state < 3)) ink('SEEN BY ' + WAR.aim, cx, y0 + 16, 12, COL.red, 'center', 700); },
  /** A ring round the middle of the picture: an arrow for each seeker on its way to you, thicker the nearer it is. */
  incoming(y) {
    const cx = W / 2, cy = H / 2, R = 104; for (const s of SHOT.L) { if (!s.on || s.k !== 'dart' || s.side !== 'foe' || s.target !== y || s.decoy) continue; const d = Math.hypot(s.x - y.p.x, s.y - y.p.y, s.z - y.p.z), a = angDiff(VIEW.yaw, Math.atan2(s.x - y.p.x, s.z - y.p.z)) - Math.PI / 2, near = clamp(1 - d / 900, 0.15, 1), x = cx + Math.cos(a) * R, w = cy + Math.sin(a) * R; ctx.globalAlpha = 0.95; ring(cx, cy, R, COL.red, 2 + 5 * near, a - 0.1 - 0.16 * near, a + 0.1 + 0.16 * near); ctx.save(); ctx.translate(x, w); ctx.rotate(a); ctx.fillStyle = COL.red; ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(4, 8); ctx.lineTo(4, -8); ctx.closePath(); ctx.fill(); ctx.restore(); ink((d / Math.max(60, s.speed)).toFixed(1) + ' s', cx + Math.cos(a) * (R + 34), cy + Math.sin(a) * (R + 26), 14, COL.red, 'center', 700); ctx.globalAlpha = 1; }
  },
};

// ---- The page of numbers ----------------------------------------------------------------------------------------------------------------------
/** Adds what a run did to your record. Once for each run. */
function tally(R) { if (!R || R.tallied) return; R.tallied = true; const L = SAVE.log = Object.assign({ shots: 0, hits: 0, kills: 0, helped: 0, fell: 0, lost: 0, time: 0, runs: 0, wave: 0 }, SAVE.log), s = GAME.st; L.shots += s.shots; L.hits += s.hits; L.kills += Math.max(0, s.kills); L.helped += s.helped || 0; L.fell += s.fell || 0; L.lost += R.retakes || 0; L.time += R.clock || 0; L.runs++; }
const kmh = v => Math.round(v * 3.6) + '', per = v => Math.round(v) + '';
const NUMBERS = [
  { t: 'MACHINES', cols: ['TOP SPEED  km/h', 'HULL', 'GUN  a second', 'SECOND WEAPON'], rows() { const E = upK.engine(), A = upK.armour(), G = upK.guns(), g = tune.gun_damage * G, K = CARS[SAVE.car]; return [
    [K.name, tune.car_speed * K.speed * E, tune.car_hp * K.hp * A, g * K.gun * 11, 'THE DRONE'], ['TANK', tune.tank_speed * E, tune.tank_hp * A, tune.shell_damage * G / tune.shell_reload, 'SMALL GUN'], ['ATTACK BOAT', tune.boat_speed * E, tune.boat_hp * A, g * 1.1 / 0.09, 'SEEKERS'], ['PLANE', tune.plane_speed * E, tune.plane_hp * A, g * 1.1 / 0.08, 'LOGIC BLOCKS'], ['JET', tune.jet_speed * E, tune.jet_hp * A, g * 0.95 / 0.055, 'THREE KINDS OF SEEKER'], ['GUNSHIP', tune.gunship_speed * E, tune.gunship_hp * A, g * 0.95 / 0.06, 'SEEKERS'], ['DRONE', tune.drone_speed, tune.drone_hp * A, 0, 'LOGIC BOMBS']]; }, max: [240, 1100, 240], f: [kmh, per, per] },
  { t: 'WEAPONS', cols: ['DAMAGE', 'A SECOND', 'RANGE  m', 'MADE FOR'], rows() { return Object.keys(ARMS).map(id => { const K = ARMS[id]; return [K.name, K.dmg() * K.n, K.beam ? K.dmg() / K.rate : K.dmg() * K.n / K.rate, K.range, K.what + (K.tool ? ', FROM SURVIVAL' : '')]; }).concat([['GRENADE', tune.grenade_damage, 0, 35, 'ROUND A CORNER']]); }, max: [160, 260, 900], f: [per, per, per] },
  { t: 'SEEKERS', cols: ['DAMAGE', 'LOCKS FROM  m', 'SPEED  km/h', 'FLARES FOOL IT'], rows() { const D = tune.dart_damage * upK.guns() * upK.seek(); return Object.values(SEEKERS).map(K => [K.name, D * sk(K, 'damage'), 1900 * sk(K, 'range'), 190 * sk(K, 'speed'), K.id === 'int' ? 'NEVER' : sk(K, 'fool') > 0.8 ? 'ALWAYS' : Math.round(sk(K, 'fool') * 100) + '%']); }, max: [300, 4600, 330], f: [per, per, kmh], foot: () => 'YOUR RADAR REACHES ' + far(RADAR.reach({ kind: 'jet' })) + ' FROM A MACHINE AND ' + far(RADAR.reach({ kind: 'foot' })) + ' ON FOOT' },
  { t: 'MY RECORD', rec: true },
];
/** Bars beside figures: every machine, weapon and seeker as it is now, with your upgrades. */
function drawNumbers() {
  ctx.fillStyle = 'rgba(3,5,18,0.86)'; ctx.fillRect(0, 0, W, H); const P = NUMBERS[UI.num = (UI.num || 0) % NUMBERS.length]; screenTitle('NUMBERS', 'WITH ALL YOUR UPGRADES IN THEM'); const tw = Math.min(190, (W - 120) / NUMBERS.length); NUMBERS.forEach((q, i) => { const x = 60 + i * tw, on = q === P; label(q.t, x + tw / 2 - 8, 134, 16, on ? COL.text : COL.dim, 'center', 700); if (on) { ctx.fillStyle = COL.cyan; ctx.fillRect(x, 148, tw - 16, 3); } area(x, 118, tw - 10, 34, { pg: i }); });
  if (P.rec) { const L = Object.assign({ shots: 0, hits: 0, kills: 0, helped: 0, fell: 0, lost: 0, time: 0, runs: 0, wave: 0 }, SAVE.log), done = Object.keys(SAVE.ops || {}).length, S = [['TIME IN THE SIMULATION', Math.floor(L.time / 3600) + ' h ' + Math.floor(L.time / 60 % 60) + ' min'], ['SHOTS FIRED', L.shots], ['ON TARGET', (L.shots ? Math.round(100 * L.hits / L.shots) : 0) + '%'], ['MACHINES OF THEIRS YOU BROKE', L.kills], ['BROKEN BY YOUR FRIENDS', L.helped], ['FRIENDS LOST', L.fell], ['TIMES YOU WERE OUT', L.lost], ['EXAMS PASSED WITH S', Object.values(SAVE.ex).filter(e => e.g === 'S').length], ['OPERATIONS FINISHED', done], ['LONGEST SIEGE, IN NIGHTS', L.wave]]; S.forEach((q, i) => { const c = i % 2, r = i >> 1, x = 60 + c * Math.min(560, W / 2 - 40), y = 206 + r * 76; label(q[0], x, y, 14, COL.dim, 'left', 700); label(String(q[1]), x, y + 30, 32, COL.text, 'left', 700); }); }
  else { const R = P.rows(), x0 = 60, x1 = 230, cw = Math.min(250, (W - 330) / 4), lh = Math.min(58, (H - 290) / R.length); P.cols.forEach((s, i) => label(s, x1 + i * cw, 184, 12.5, COL.dim, 'left', 700)); R.forEach((r, j) => { const y = 214 + j * lh; label(r[0], x0, y, 17, COL.text, 'left', 700); for (let i = 0; i < 3; i++) { const v = r[i + 1]; if (!v) { label('–', x1 + i * cw, y, 16, COL.dim); continue; } label(P.f[i](v), x1 + i * cw, y - 5, 17, COL.text, 'left', 700); bar(x1 + i * cw, y + 8, cw - 40, 6, clamp(v / P.max[i], 0.02, 1), [COL.cyan, COL.green, COL.amber][i]); } label(r[4], x1 + 3 * cw, y, fitted(r[4], 14, Math.max(90, W - x1 - 3 * cw - 40), 600), COL.dim, 'left', 600); }); if (P.foot) label(P.foot(), x0, 214 + R.length * lh + 16, 14, COL.dim, 'left', 600); }
  if (IN.device !== 'touch') foot('LEFT AND RIGHT TURN THE PAGE     ' + (IN.device === 'pad' ? 'CIRCLE' : 'ESC') + ' BACK');
}
function numbersStep() { const n = NUMBERS.length, go = d => { UI.num = ((UI.num || 0) + d + n) % n; sfx('move'); }; if (IN.right || IN.tabR || IN.down) go(1); if (IN.left || IN.tabL || IN.up) go(-1); if (UI.wheel) { go(Math.sign(UI.wheel)); UI.wheel = 0; } if (UI.tap) { const b = hitArea(UI.tap); if (b && b.back) goBack(); else if (b && b.pg != null) { UI.num = b.pg; sfx('move'); } return; } if (IN.back || IN.ok || IN.pause) goBack(); }
