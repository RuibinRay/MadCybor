// PROTOTYPE - NOT FOR PRODUCTION
// Question: Is learning five very different vehicles through graded exams in one big neon world, then fighting on foot, fun for a whole rank?
// Date: 2026-12-24
// Hands: keyboard and mouse, a PS5 DualSense (or any standard controller) and touch, folded into one record of
// controls (CT, in sim.js) and one of menu presses (IN) each step.
'use strict';

const IN = { up: false, down: false, left: false, right: false, ok: false, back: false, tabL: false, tabR: false, pause: false, map: false, vec: false, digit: null, device: 'key' };
const PRESSED = { fire: false, alt: false, jump: false, down: false }; // what was held a step ago, also while the game took the controls away: a button that is still down is not a new press
const PAD = { prev: [], navCd: 0, sx: 0, sy: 0 }, MOUSE = { dx: 0, dy: 0, b: [false, false, false], tap: [false, false, false], x: 0, y: 0, locked: false, wheel: 0, moved: 0, free: false }, KEYLOOK = { x: 0, y: 0 };
const TOUCH = { seen: false, move: null, look: null, mx: 0, my: 0, x0: 0, y0: 0, lx: 0, ly: 0, px: 0, py: 0, ids: {}, held: {}, tap: {} };
const touchOn = () => SAVE.opts.touch === 'on' || SAVE.opts.touch === 'auto' && TOUCH.seen;
/** Whether the touch buttons are on the screen now, and whether this pointer counts as a finger: a pen does, and with the buttons set to ALWAYS every pointer does. */
const touchNow = () => SAVE.opts.touch === 'on' || touchOn() && IN.device === 'touch', finger = e => e.pointerType === 'touch' || e.pointerType === 'pen' || SAVE.opts.touch === 'on';

/** The buttons a thumb needs for the machine it is in. */
function touchPads() {
  const k = GAME.you ? GAME.you.kind : 'car', fly = k === 'jet' || k === 'prop', hov = k === 'gunship' || k === 'drone', foot = k === 'foot', L = [['fire', W - 92, H - 128, 54, 'FIRE']];
  if (k !== 'car') L.push(['alt', W - 208, H - 92, 42, foot ? 'AIM' : k === 'tank' ? 'BOLTS' : k === 'prop' || k === 'drone' ? 'DROP' : 'SEEK']); L.push(['boost', W - 92, H - 246, 40, foot ? 'RUN' : 'BOOST']);
  if (k !== 'tank') L.push(['jump', W - 206, H - 200, 40, foot ? 'JUMP' : hov ? 'UP' : fly ? 'BRAKE' : 'SLIDE']); if (hov || foot) L.push(['down', W - 306, H - 74, 34, foot ? 'DUCK' : 'DOWN']); if (foot || fly || k === 'gunship' || k === 'boat') L.push(['flare', W - 306, H - 160, 34, foot ? 'NADE' : 'FLARE']); if (foot) L.push(['next', W - 190, H - 300, 32, 'NEXT'], ['reload', W - 292, H - 246, 32, 'LOAD']);
  L.push(['use', W - 50, H - 336, 32, k === 'drone' ? 'LEAVE' : foot ? 'USE' : 'EXIT']); if (k !== 'drone' && !fly) L.push(['drone', W - (CARRIES[k] ? 202 : 126), H - 336, 32, 'DRONE']); if (k === 'car' || k === 'tank') L.push(['reload', W - 202, H - 336, 32, 'RESET']); if (CARRIES[k]) L.push(['msl', W - 126, H - 336, 32, 'KIND']); L.push(['pause', 44, 190, 26, 'II'], ['map', 104, 190, 26, 'MAP']); if (NIGHT.on || NIGHT.dark() > 0.45) L.push(['nv', 168, 190, 28, 'EYES']); return L;
}

const bend = (v, d = 0.14, p = 1.4) => (Math.abs(v) < d ? 0 : Math.sign(v) * Math.pow((Math.abs(v) - d) / (1 - d), p));
/** Reads every device. Once a step, before the scene. */
function readInput(dt) {
  const kd = c => down.has(c), kp = c => hit.has(c), you = scene === 'play' ? GAME.you : null, k = you ? you.kind : '', car = k === 'car', foot = k === 'foot', hov = k === 'gunship' || k === 'drone', c = CT, bit = (a, b) => (a ? 1 : 0) - (b ? 1 : 0);
  if (hit.size) { let real = false; for (const h of hit) if (!h.startsWith('Mouse')) real = true; if (real) IN.device = 'key'; }
  // Menus
  IN.up = kp('ArrowUp') || kp('KeyW'); IN.down = kp('ArrowDown') || kp('KeyS'); IN.left = kp('ArrowLeft') || kp('KeyA'); IN.right = kp('ArrowRight') || kp('KeyD'); IN.ok = kp('Enter') || kp('Space') || kp('NumpadEnter'); IN.back = kp('Escape') || kp('Backspace'); IN.tabL = kp('KeyQ'); IN.tabR = kp('KeyE'); IN.pause = kp('Escape') || kp('KeyP'); IN.map = kp('Tab'); IN.vec = kp('KeyN'); IN.digit = null; for (let d = 0; d <= 9; d++) if (kp('Digit' + d) || kp('Numpad' + d)) IN.digit = d;
  // Keyboard and mouse
  let mx = bit(kd('KeyD'), kd('KeyA')), my = bit(kd('KeyW'), kd('KeyS')), lx = 0, ly = 0, ax = bit(kd('ArrowRight'), kd('ArrowLeft')), ay = bit(kd('ArrowDown'), kd('ArrowUp')), soft = 0.2; if (car) { mx = clamp(mx + ax, -1, 1); my = clamp(my - ay, -1, 1); ax = ay = 0; }
  const zoom = tune.mouse_sens * clamp(VIEW.fov / 66, 0.16, 1.2), rate = foot ? 2.5 : 1.7; /* LOOK SPEED counts for every device */ KEYLOOK.x = ax ? approach(KEYLOOK.x, ax, dt * 3.5) : 0; KEYLOOK.y = ay ? approach(KEYLOOK.y, ay, dt * 3.5) : 0; if (ax || ay) soft = 0.9; lx += KEYLOOK.x * rate * zoom * dt; ly += KEYLOOK.y * rate * 0.7 * zoom * dt;
  const ms = 0.0021 * zoom; lx += MOUSE.dx * ms; ly += MOUSE.dy * ms * (SAVE.opts.flip ? -1 : 1); if (MOUSE.free && !MOUSE.locked && you && MOUSE.moved > 0 && !touchNow()) { const ex = MOUSE.x < 40 ? -1 : MOUSE.x > W - 40 ? 1 : 0, ey = MOUSE.y < 30 ? -1 : MOUSE.y > H - 30 ? 1 : 0; lx += ex * 1.6 * dt; ly += ey * 1 * dt; } MOUSE.dx = MOUSE.dy = 0;
  const kt = c => kd(c) || kp(c), mt = MOUSE.tap; // a tap shorter than a step still counts
  let fire = MOUSE.b[0] || mt[0] || kt('KeyJ') || kt('Enter'), alt = MOUSE.b[2] || mt[2] || kt('KeyK'), boost = kd('ShiftLeft') || kd('ShiftRight') || kd('KeyZ'), jump = kt('Space'), dn = kt('KeyC'), use = kp('KeyF') || kp('KeyE'), drone = kp('KeyG'), reload = kp('KeyR'), flare = kp('KeyX') || kp('KeyQ'), cam = kp('KeyV'), msl = kp('KeyY'), rad = kp('KeyT'), nv = kp('KeyB'), useH = kd('KeyF') || kd('KeyE'), slot = 0, wheel = MOUSE.wheel; MOUSE.wheel = 0; for (let d = 1; d <= 8; d++) if (kp('Digit' + d)) slot = d;
  // A controller, in the standard layout a DualSense reports: 0 cross, 1 circle, 2 square, 3 triangle, 4 L1, 5 R1, 6 L2, 7 R2, 8 create, 9 options, 10 L3, 11 R3, 12 to 15 the d-pad.
  let gp = null; try { for (const p of navigator.getGamepads ? navigator.getGamepads() : []) if (p && p.connected && p.buttons.length >= 16) { gp = p; break; } } catch (e) { gp = null; }
  if (gp) {
    const b = i => { const q = gp.buttons[i]; return q ? Math.max(q.value || 0, q.pressed ? 1 : 0) : 0; }, on = i => b(i) > 0.4, edge = i => b(i) > 0.4 && !(PAD.prev[i] > 0.4), X = gp.axes[0] || 0, Y = gp.axes[1] || 0, sx = bend(X, 0.14, 1.3), sy = bend(Y, 0.14, 1.3), rx = bend(gp.axes[2] || 0, 0.12, 1.7), ry = bend(gp.axes[3] || 0, 0.12, 1.7);
    let any = sx || sy || rx || ry; for (let i = 0; i < 17; i++) if (edge(i)) any = 1; if (any) IN.device = 'pad'; if (sx) mx = sx; if (IN.device === 'pad') soft = 1;
    if (car) { if (b(7) > 0.05 || b(6) > 0.05) my = b(7) - b(6); fire = fire || on(5); jump = jump || on(0); boost = boost || on(1); reload = reload || edge(2); }
    else { if (sy) my = -sy; fire = fire || on(7); alt = alt || on(6); jump = jump || on(0); if (foot) { dn = dn || on(1); boost = boost || on(10) || on(4); flare = flare || edge(5); reload = reload || edge(2); } else if (hov) { dn = dn || on(1); boost = boost || on(4) || on(10); flare = flare || edge(5) || edge(2); } else { boost = boost || on(1); dn = dn || on(4); flare = flare || edge(5) || k !== 'tank' && edge(2); if (k === 'tank') reload = reload || edge(2); } }
    use = use || edge(3); useH = useH || on(3); drone = drone || edge(12); cam = cam || edge(11); if (edge(13)) { if (you && (NIGHT.on || NIGHT.dark() > 0.45)) nv = true; else IN.vec = true; } if (foot) wheel += (edge(15) ? 1 : 0) - (edge(14) ? 1 : 0); else { msl = msl || edge(14); rad = rad || edge(15); } if (gp.buttons.length > 17 && b(17) > 0.4) { if (!PAD.pad) rad = true; PAD.pad = true; } else PAD.pad = false; /* the touchpad of a DualSense: the radar, also on foot */ IN.pause = IN.pause || edge(9); IN.map = IN.map || edge(8); const r = foot ? 3.1 : 2.2; lx += rx * r * zoom * dt; ly += ry * r * 0.72 * zoom * dt * (SAVE.opts.flip ? -1 : 1);
    IN.ok = IN.ok || edge(0); IN.back = IN.back || edge(1); IN.tabL = IN.tabL || edge(4); IN.tabR = IN.tabR || edge(5); IN.up = IN.up || edge(12); IN.down = IN.down || edge(13); IN.left = IN.left || edge(14); IN.right = IN.right || edge(15);
    const nx = Math.abs(X) > 0.6 ? Math.sign(X) : 0, ny = Math.abs(Y) > 0.6 ? Math.sign(Y) : 0; PAD.navCd -= dt; if ((nx || ny) && (PAD.navCd <= 0 || nx !== PAD.sx || ny !== PAD.sy)) { if (ny < 0) IN.up = true; else if (ny > 0) IN.down = true; else if (nx < 0) IN.left = true; else IN.right = true; PAD.navCd = 0.24; } if (!nx && !ny) PAD.navCd = 0; PAD.sx = nx; PAD.sy = ny; for (let i = 0; i < 17; i++) PAD.prev[i] = b(i);
  }
  // Touch: the left thumb moves, the right one looks, and the buttons do the rest.
  if (touchOn()) {
    const T = TOUCH, h = T.held, t = T.tap; if (T.move != null) { mx = clamp(T.mx, -1, 1); my = clamp(T.my, -1, 1); if (car && my > -0.5) my = 1; } /* a thumb on the stick is the gas, no thumb rolls to a stop */ if (car && h.jump) my = Math.min(my, 0.4); lx += T.lx * 0.0062 * zoom; ly += T.ly * 0.0048 * zoom * (SAVE.opts.flip ? -1 : 1); T.lx = T.ly = 0; if (IN.device === 'touch') soft = 1;
    fire = fire || h.fire || t.fire; alt = alt || h.alt || t.alt; boost = boost || h.boost; jump = jump || h.jump || t.jump; dn = dn || h.down || t.down; use = use || t.use; useH = useH || h.use; drone = drone || t.drone; flare = flare || t.flare; reload = reload || t.reload; if (t.next) wheel = 1; msl = msl || t.msl; rad = rad || t.rad; nv = nv || t.nv; IN.pause = IN.pause || t.pause; IN.map = IN.map || t.map; T.tap = {};
  }
  mt[0] = mt[1] = mt[2] = false;
  const P0 = PRESSED; c.altP = !!alt && !P0.alt; c.jumpP = !!jump && !P0.jump; c.fireP = !!fire && !P0.fire; c.downP = !!dn && !P0.down; P0.alt = !!alt; P0.jump = !!jump; P0.fire = !!fire; P0.down = !!dn; c.mx = mx; c.my = my; c.lx = you ? lx : 0; c.ly = you ? ly : 0; c.fire = !!fire; c.alt = !!alt; c.boost = !!boost; c.jump = !!jump; c.down = !!dn; c.alt2 = !!dn; c.use = use; c.useH = !!useH; c.drone = drone; c.reload = reload; c.flare = flare; c.cam = cam; c.msl = !!msl; c.rad = !!rad; c.nv = !!nv; c.slot = slot; c.wheel = Math.sign(wheel); c.soft = soft;
}
/** Nothing held: used when a machine is taken away from you for a moment. */
function idleCT() { const c = CT; c.mx = c.my = c.lx = c.ly = c.wheel = c.slot = 0; c.fire = c.alt = c.altP = c.fireP = c.boost = c.jump = c.jumpP = c.down = c.downP = c.alt2 = c.use = c.useH = c.drone = c.reload = c.flare = c.cam = c.msl = c.rad = c.nv = false; }

/** What a control is called on the device in use. */
const KEYS = { fire: ['LEFT CLICK', 'R2', 'FIRE'], firecar: ['LEFT CLICK', 'R1', 'FIRE'], alt: ['RIGHT CLICK', 'L2', 'THE LOWER BUTTON'], go: ['W', 'R2', 'THE LEFT THUMB'], power: ['W', 'THE LEFT STICK', 'THE LEFT THUMB'], move: ['W A S D', 'THE LEFT STICK', 'THE LEFT THUMB'], turn: ['A AND D', 'THE LEFT STICK', 'THE LEFT THUMB'], look: ['THE MOUSE OR THE ARROW KEYS', 'THE RIGHT STICK', 'THE RIGHT THUMB'], boost: ['SHIFT', 'CIRCLE', 'BOOST'], run: ['SHIFT', 'L1', 'RUN'], slide: ['SPACE', 'CROSS', 'SLIDE'], brake: ['S', 'THE LEFT STICK BACK', 'THE LEFT THUMB DOWN'], airbrake: ['SPACE', 'CROSS', 'BRAKE'], up: ['SPACE', 'CROSS', 'UP'], jump: ['SPACE', 'CROSS', 'JUMP'], duck: ['C', 'CIRCLE', 'DUCK'], down: ['C', 'CIRCLE', 'DOWN'], use: ['F', 'TRIANGLE', 'USE'], drone: ['G', 'D-PAD UP', 'DRONE'], flare: ['X', 'R1', 'FLARE'], nade: ['X', 'R1', 'NADE'], reload: ['R', 'SQUARE', 'LOAD'], cam: ['V', 'R3', 'V'], map: ['TAB', 'CREATE', 'MAP'], pause: ['ESC', 'OPTIONS', 'II'], ok: ['ENTER', 'CROSS', 'TAP'], swap: ['1 TO 4', 'THE D-PAD', 'NEXT'], msl: ['Y', 'D-PAD LEFT', 'KIND'], radar: ['T', 'D-PAD RIGHT', 'THE RADAR'], nv: ['B', 'D-PAD DOWN', 'EYES'] };
const PAD_OF = { fire: 'fire', firecar: 'fire', alt: 'alt', boost: 'boost', run: 'boost', slide: 'jump', airbrake: 'jump', up: 'jump', jump: 'jump', down: 'down', use: 'use', drone: 'drone', flare: 'flare', nade: 'flare', reload: 'reload', swap: 'next', msl: 'msl', nv: 'nv' }; // on a phone a hint says what is written on the button itself
const keyName = a => { if (IN.device === 'touch' && PAD_OF[a] && playing()) { const p = touchPads().find(q => q[0] === PAD_OF[a]); if (p) return p[4]; } return KEYS[a][IN.device === 'pad' ? 1 : IN.device === 'touch' ? 2 : 0]; };
/** Fills {fire}, {move} and the rest into a line. */
const withKeys = s => s.replace(/\{(\w+)\}/g, (_, a) => (KEYS[a] ? keyName(a) : a));

// ---- Pointer ----------------------------------------------------------------------------------------------------------------
const playing = () => scene === 'play' && RUN && !RUN.menu;
function grab() { if (MOUSE.locked || !canvas.requestPointerLock || touchNow()) return; try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => { MOUSE.free = true; }); } catch (e) { MOUSE.free = true; } }
function ungrab() { if (MOUSE.locked && document.exitPointerLock) document.exitPointerLock(); }
document.addEventListener('pointerlockchange', () => { const was = MOUSE.locked; MOUSE.locked = document.pointerLockElement === canvas; MOUSE.b[0] = MOUSE.b[1] = MOUSE.b[2] = false; if (was && !MOUSE.locked && playing()) RUN.pause(); }); // Esc gives the mouse back: that is a pause
document.addEventListener('pointerlockerror', () => { MOUSE.free = true; });
function logical(e) { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; }
addEventListener('pointerdown', e => {
  startAudio(); const p = logical(e); MOUSE.x = p.x; MOUSE.y = p.y;
  if (finger(e)) {
    TOUCH.seen = true; if (touchOn()) IN.device = 'touch'; if (playing()) { let n = null, bd = 1e9; for (const b of touchPads()) { const d = Math.hypot(p.x - b[1], p.y - b[2]); if (d < b[3] + 12 && d < bd) { bd = d; n = b[0]; } } if (n) { TOUCH.ids[e.pointerId] = n; TOUCH.held[n] = true; TOUCH.tap[n] = true; } else if (HUD.miniAt && Math.hypot(p.x - HUD.miniAt[0], p.y - HUD.miniAt[1]) < HUD.miniAt[2]) TOUCH.tap.rad = true; else if (p.x < W * 0.45 && TOUCH.move == null) { TOUCH.move = e.pointerId; TOUCH.x0 = p.x; TOUCH.y0 = p.y; TOUCH.mx = TOUCH.my = 0; } else if (TOUCH.look == null) { TOUCH.look = e.pointerId; TOUCH.px = p.x; TOUCH.py = p.y; } e.preventDefault(); return; }
  } else if (playing()) { if (IN.device !== 'pad') IN.device = 'key'; const first = !MOUSE.locked && !MOUSE.free; grab(); if (!first || e.button) MOUSE.b[e.button] = MOUSE.tap[e.button] = true; e.preventDefault(); return; }
  p.finger = finger(e); UI.tap = p;
}, { passive: false });
addEventListener('pointermove', e => {
  if (e.pointerId === TOUCH.move) { const p = logical(e), dx = p.x - TOUCH.x0, dy = p.y - TOUCH.y0, l = Math.hypot(dx, dy); if (l > 74) { TOUCH.x0 = p.x - dx / l * 74; TOUCH.y0 = p.y - dy / l * 74; } TOUCH.mx = clamp(dx / 62, -1, 1); TOUCH.my = clamp(-dy / 62, -1, 1); return; }
  if (e.pointerId === TOUCH.look) { const p = logical(e); TOUCH.lx += p.x - TOUCH.px; TOUCH.ly += p.y - TOUCH.py; TOUCH.px = p.x; TOUCH.py = p.y; return; }
  if (e.pointerType === 'touch' || finger(e) && playing()) return; if (e.button >= 0 && e.button < 3 && playing()) { const on = !!(e.buttons & [1, 4, 2][e.button]); MOUSE.b[e.button] = on; if (on) MOUSE.tap[e.button] = true; } /* a second button, while one is held, arrives as a move: aim and fire together */ const p = logical(e); MOUSE.x = p.x; MOUSE.y = p.y; MOUSE.moved = 1; if (!playing()) { UI.hover = p; return; } if (MOUSE.locked || MOUSE.free) { MOUSE.dx += clamp(e.movementX || 0, -300, 300); MOUSE.dy += clamp(e.movementY || 0, -300, 300); }
});
function pointerEnd(e) { if (e.pointerId === TOUCH.move) { TOUCH.move = null; TOUCH.mx = TOUCH.my = 0; } if (e.pointerId === TOUCH.look) TOUCH.look = null; const n = TOUCH.ids[e.pointerId]; if (n) { delete TOUCH.ids[e.pointerId]; TOUCH.held[n] = false; } if (e.pointerType !== 'touch') MOUSE.b[0] = MOUSE.b[1] = MOUSE.b[2] = false; } // it comes when the last button is up
addEventListener('pointerup', pointerEnd); for (const k of ['pointerup', 'touchend']) addEventListener(k, () => startAudio()); /* phones allow sound only once a finger lifts */ addEventListener('pointercancel', pointerEnd); addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('pointerleave', () => { MOUSE.moved = 0; });
addEventListener('wheel', e => { if (playing()) MOUSE.wheel += Math.sign(e.deltaY); else UI.wheel = (UI.wheel || 0) + Math.sign(e.deltaY); e.preventDefault(); }, { passive: false });
