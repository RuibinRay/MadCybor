// PROTOTYPE - NOT FOR PRODUCTION
// Question: Is learning five very different vehicles through graded exams in one big neon world, then fighting on foot, fun for a whole rank?
// Date: 2026-12-24
// Sound, all made in code with Web Audio: a voice for every machine, effects that sit where they happen, and
// a score whose tune walks through the digits of pi. Nothing here is loaded from a file.
'use strict';

const SND = { ready: false, music: null, bus: null, eng: null, noise: null, song: null, nextT: 0, i: 0, heat: 0, heatT: 0, last: {}, v: 1, p: 0, lead: 0, late: 0, d: 0, loops: {} };

function sndInit() { // called once the audio context exists
  if (SND.ready || !audio) return; const ac = audio.ac, G = v => { const g = ac.createGain(); g.gain.value = v; return g; };
  SND.music = G(tune.music_volume * 1.5); SND.music.connect(audio.out); SND.bus = G(tune.sfx_volume); SND.bus.connect(audio.out);
  const len = ac.sampleRate * 2, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0), r = mulberry(4242); for (let i = 0; i < len; i++) d[i] = r() * 2 - 1; SND.noise = buf;
  // One rig plays every machine: two oscillators through a low-pass, noise beside them, and a slow oscillator that chops both.
  const e = SND.eng = { o1: ac.createOscillator(), o2: ac.createOscillator(), f: ac.createBiquadFilter(), chop: G(1), g: G(0), n: ac.createBufferSource(), nf: ac.createBiquadFilter(), nchop: G(1), ng: G(0), l: ac.createOscillator(), ld: G(0), lnd: G(0), wf: ac.createBiquadFilter(), wg: G(0), rf: ac.createBiquadFilter(), rc: G(1), rg: G(0), rl: ac.createOscillator(), rd: G(0.45) };
  e.o1.type = 'sawtooth'; e.o2.type = 'square'; e.f.type = 'lowpass'; e.o1.connect(e.f); e.o2.connect(e.f); e.f.connect(e.chop); e.chop.connect(e.g); e.g.connect(SND.bus);
  e.n.buffer = buf; e.n.loop = true; e.nf.type = 'bandpass'; e.n.connect(e.nf); e.nf.connect(e.nchop); e.nchop.connect(e.ng); e.ng.connect(SND.bus); e.l.type = 'sine'; e.l.connect(e.ld); e.l.connect(e.lnd); e.ld.connect(e.chop.gain); e.lnd.connect(e.nchop.gain);
  e.wf.type = 'lowpass'; e.wf.Q.value = 0.4; e.n.connect(e.wf); e.wf.connect(e.wg); e.wg.connect(SND.bus); e.rf.type = 'bandpass'; e.rf.frequency.value = 430; e.rf.Q.value = 0.8; e.n.connect(e.rf); e.rf.connect(e.rc); e.rc.connect(e.rg); e.rg.connect(SND.bus); e.rl.type = 'triangle'; e.rl.connect(e.rd); e.rd.connect(e.rc.gain); // the air that rushes by, and stones under the wheels
  for (const o of [e.o1, e.o2, e.l, e.n, e.rl]) o.start(); SND.ready = true;
}
function sndVolumes() { if (SND.ready) { SND.music.gain.value = tune.music_volume * 1.5; SND.bus.gain.value = tune.sfx_volume; } }

/** Where the next sounds come from, seen from the camera: loudness and side. False when it is too far to hear. */
function place(x, y, z) {
  SND.v = 1; SND.p = 0; if (x == null) return true; const c = GFX.cam, dx = x - c.position.x, dy = y - c.position.y, dz = z - c.position.z, d = Math.hypot(dx, dy, dz); if (d > 1100) return false; SND.v = 1 / (1 + Math.pow(d / 48, 1.35)); SND.d = d; if (SND.v < 0.012) return false;
  const e = c.matrixWorld.elements; SND.p = clamp((dx * e[0] + dy * e[1] + dz * e[2]) / Math.max(1, d) * 0.75 * Math.min(1, d / 10), -0.8, 0.8); return true;
}
function outTo(g, bus) { if (bus) { g.connect(bus); return; } if (Math.abs(SND.p) > 0.04 && audio.ac.createStereoPanner) { const p = audio.ac.createStereoPanner(); p.pan.value = SND.p; g.connect(p); p.connect(SND.bus); } else g.connect(SND.bus); }
function blip(freq, dur, type, vol, slide, delay) {
  const ac = audio.ac, t = ac.currentTime + (delay || 0) + SND.late, o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'square'; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + dur);
  g.gain.setValueAtTime(Math.max(0.0002, (vol || 0.2) * SND.v), t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); outTo(g); o.start(t); o.stop(t + dur + 0.02);
}
function hiss(dur, vol, freq, q, slide, delay, bus, type) {
  const ac = audio.ac, t = ac.currentTime + (delay || 0) + SND.late, n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = SND.noise; n.loop = true; f.type = type || 'bandpass'; f.frequency.setValueAtTime(freq, t); f.Q.value = q || 1; if (slide) f.frequency.exponentialRampToValueAtTime(slide, t + dur);
  g.gain.setValueAtTime(Math.max(0.0002, vol * (bus ? 1 : SND.v)), t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); n.connect(f); f.connect(g); outTo(g, bus); n.start(t, (t * 7.3) % 1.6); n.stop(t + dur + 0.02);
}

const low = (d, v, f, s, delay) => hiss(d, v, f, 0.7, s, delay || 0, null, 'lowpass');
/** Noise that comes, is loudest after a share `at` of its time, and goes. */
function whoosh(dur, vol, f0, f1, at, type, q) {
  const ac = audio.ac, t = ac.currentTime + SND.late, n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = SND.noise; n.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur * at); f.frequency.exponentialRampToValueAtTime(Math.max(40, f0 * 0.5), t + dur);
  g.gain.setValueAtTime(0.0002, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0003, vol * SND.v), t + dur * at); g.gain.exponentialRampToValueAtTime(0.0002, t + dur); n.connect(f); f.connect(g); outTo(g); n.start(t, (t * 5.1) % 1.6); n.stop(t + dur + 0.02);
}
const SFX = {
  // Menus
  move: () => blip(520, 0.045, 'square', 0.05), ok: () => { blip(660, 0.07, 'square', 0.09); blip(990, 0.1, 'square', 0.08, 0, 0.06); }, back: () => blip(440, 0.09, 'square', 0.08, 300), nv: () => { blip(900, 0.5, 'sine', 0.07, 5200); hiss(0.12, 0.1, 5200, 1.2); }, nvoff: () => blip(4200, 0.3, 'sine', 0.05, 500), pop: () => { blip(180, 0.16, 'sine', 0.35, 60); hiss(1.6, 0.12, 3000, 0.8, 900, 0.05); }, deny: () => blip(160, 0.16, 'sawtooth', 0.12, 110),
  // Survival: the bench, the light that goes and comes back, and what you made
  craft: () => { hiss(0.07, 0.3, 3200, 1.4, 900); low(0.09, 0.4, 700, 160); hiss(0.07, 0.26, 3600, 1.4, 1000, 0.13); low(0.09, 0.36, 760, 170); [440, 660, 880].forEach((f, i) => blip(f, 0.14, 'triangle', 0.13, 0, 0.26 + i * 0.05)); }, dusk: () => { [392, 330, 262, 196].forEach((f, i) => blip(f, 0.5, 'triangle', 0.13, 0, i * 0.22)); blip(98, 1.8, 'sine', 0.3, 60, 0.3); }, dawn: () => { [262, 330, 392, 523, 659].forEach((f, i) => blip(f, 0.45, 'triangle', 0.12, 0, i * 0.16)); },
  sine: () => { blip(620, 0.085, 'sine', 0.12, 700); blip(1240, 0.07, 'sine', 0.045, 1400); }, chain: () => { hiss(0.2, 0.36, 4200, 0.8, 1300); blip(1500, 0.05, 'sawtooth', 0.14, 300); blip(90, 0.2, 'square', 0.16, 45); hiss(0.07, 0.26, 6000, 2, 3000, 0.09); hiss(0.06, 0.2, 5200, 2, 2600, 0.17); }, disc: () => { blip(240, 0.13, 'triangle', 0.32, 720); hiss(0.24, 0.2, 2500, 2.4, 5200); blip(1900, 0.32, 'sine', 0.05, 2300, 0.05); }, cut: () => { hiss(0.09, 0.32, 4600, 2, 1700); blip(1300, 0.08, 'sawtooth', 0.1, 420); }, clink: () => { blip(2350, 0.16, 'triangle', 0.13, 2050); blip(3150, 0.1, 'sine', 0.06, 2900); }, clank: () => { low(0.16, 0.6, 900, 120); hiss(0.12, 0.3, 2100, 2.4, 1300); blip(410, 0.22, 'triangle', 0.18, 360); blip(655, 0.16, 'triangle', 0.1, 600, 0.02); },
  buy: () => [523, 659, 784, 1047].forEach((f, i) => blip(f, 0.12, 'triangle', 0.15, 0, i * 0.06)), unlock: () => { [392, 523, 659, 784, 1047, 1319].forEach((f, i) => blip(f, 0.2, 'square', 0.1, 0, i * 0.08)); hiss(0.9, 0.1, 6000, 2, 1200, 0.1); },
  type: () => blip(1500 + vr() * 500, 0.018, 'square', 0.02), radio: () => blip(260 + vr() * 240, 0.045, 'triangle', 0.06, 200 + vr() * 200), nulls: () => blip(90 + vr() * 60, 0.07, 'sawtooth', 0.06, 60), squelch: () => { hiss(0.09, 0.07, 2600, 2); blip(1180, 0.05, 'square', 0.05, 0, 0.07); },
  // The exam
  count: () => blip(440, 0.16, 'square', 0.14), go: () => { blip(880, 0.5, 'square', 0.16); blip(1320, 0.5, 'triangle', 0.1); }, gate: () => { const f = [523, 587, 659, 784, 880, 1047, 1175, 1319][SND.lead++ % 8]; blip(f, 0.16, 'triangle', 0.2); blip(f * 1.5, 0.22, 'triangle', 0.13, 0, 0.05); blip(f * 2, 0.3, 'sine', 0.1, 0, 0.1); }, miss: () => blip(220, 0.25, 'sawtooth', 0.12, 130),
  step: () => { [523, 784, 1047].forEach((f, i) => blip(f, 0.16, 'square', 0.1, 0, i * 0.08)); }, done: () => { [523, 659, 784, 1047, 784, 1047, 1319, 1568].forEach((f, i) => blip(f, 0.2, 'square', 0.12, 0, i * 0.09)); hiss(1.2, 0.08, 5000, 1, 900, 0.3); }, fail: () => { [330, 277, 220, 165].forEach((f, i) => blip(f, 0.26, 'sawtooth', 0.12, 0, i * 0.13)); }, stamp: () => { blip(90, 0.3, 'sine', 0.5, 40); low(0.16, 0.5, 900, 200); }, tally: () => blip(880, 0.04, 'square', 0.06),
  // Machines
  gun: () => { hiss(0.06, 0.2, 2600, 0.6, 700); blip(620, 0.07, 'sawtooth', 0.09, 150); }, pip: () => blip(1100, 0.05, 'square', 0.05, 400), cannon: () => { blip(120, 0.45, 'sine', 0.7, 34); low(0.5, 0.7, 1400, 120); hiss(0.1, 0.35, 3200, 0.5); }, dart: () => { hiss(0.9, 0.34, 700, 0.6, 3400); blip(240, 0.4, 'sawtooth', 0.1, 700); }, drop: () => blip(700, 0.28, 'triangle', 0.13, 240),
  flare: () => { for (let i = 0; i < 4; i++) hiss(0.24, 0.2, 3800, 1, 1400, i * 0.07); }, boom: () => { blip(95, 0.55, 'sine', 0.55, 28); low(0.6, 0.6, 1500, 110); }, boomBig: () => { blip(70, 1.1, 'sine', 0.8, 22); low(1.3, 0.8, 1300, 70); hiss(0.2, 0.3, 2400, 0.5, 500); }, crash: () => { blip(110, 0.16, 'square', 0.16, 55); hiss(0.18, 0.3, 1500, 0.7, 400); }, land: () => { blip(80, 0.2, 'sine', 0.4, 45); low(0.2, 0.3, 700, 160); }, lift: () => blip(300, 0.4, 'triangle', 0.12, 620),
  // The second map: jets and gunships that pass over, the ship's catapult, a hull going down
  flyby: () => { whoosh(4.6, 0.95, 380, 2300, 0.42, 'bandpass', 0.6); whoosh(5.4, 0.9, 150, 60, 0.46, 'lowpass', 0.7); }, chop: () => low(0.075, 0.9, 260, 80), cat: () => { whoosh(1.5, 0.7, 500, 3600, 0.3, 'bandpass', 0.7); blip(52, 0.7, 'sine', 0.7, 110); low(0.35, 0.7, 900, 120); }, groan: () => { blip(74, 2.6, 'sawtooth', 0.3, 34); blip(111, 2.1, 'sawtooth', 0.14, 48, 0.5); low(3, 0.7, 260, 50); },
  crack: () => { hiss(0.1, 0.5, 1900, 1.2, 500); hiss(0.34, 0.3, 900, 0.8, 200, 0.06); blip(140, 0.12, 'square', 0.12, 60); }, fell: () => { blip(70, 0.35, 'sine', 0.5, 30); low(0.55, 0.5, 700, 90); },
  enter: () => { blip(300, 0.1, 'triangle', 0.16, 600); blip(600, 0.14, 'triangle', 0.14, 900, 0.08); }, leave: () => { blip(700, 0.1, 'triangle', 0.14, 420); blip(420, 0.14, 'triangle', 0.12, 240, 0.08); }, drone: () => { [440, 660, 990].forEach((f, i) => blip(f, 0.12, 'sawtooth', 0.07, f * 1.3, i * 0.06)); }, lock: () => { blip(1760, 0.09, 'square', 0.1); blip(1760, 0.14, 'square', 0.1, 0, 0.11); }, seek: () => blip(1240, 0.04, 'square', 0.045), ping: () => { blip(1480, 0.16, 'sine', 0.09, 1440); blip(1480, 0.3, 'sine', 0.035, 1430, 0.16); }, empty: () => blip(240, 0.06, 'square', 0.07, 180), tick: () => blip(900, 0.03, 'triangle', 0.08, 500), reloaded: () => { blip(260, 0.06, 'square', 0.08); blip(390, 0.08, 'square', 0.08, 0, 0.06); },
  // Driving
  scrape: () => { hiss(0.12, 0.5, 2900 + vr() * 900, 1.6, 2100); hiss(0.11, 0.34, 700, 1.2, 480); blip(170 + vr() * 90, 0.09, 'sawtooth', 0.11, 140); }, shift: () => { low(0.07, 0.5, 700, 160); hiss(0.05, 0.13, 1500, 1, 700, 0.03); },
  // Hits
  hit: () => blip(1900, 0.035, 'square', 0.07, 1500), crit: () => { blip(2400, 0.05, 'square', 0.08, 1700); blip(3200, 0.06, 'sine', 0.06, 0, 0.02); }, kill: () => { blip(1300, 0.06, 'square', 0.1); blip(1950, 0.12, 'square', 0.09, 0, 0.05); }, hurt: () => { blip(170, 0.14, 'sawtooth', 0.16, 70); hiss(0.1, 0.18, 900, 0.7, 300); },
  // On foot
  iter: () => { hiss(0.07, 0.34, 2200, 0.5, 600); blip(340, 0.07, 'sawtooth', 0.16, 90); blip(1500, 0.03, 'square', 0.05, 700); }, divi: () => { low(0.3, 0.75, 2600, 200); blip(150, 0.22, 'sine', 0.5, 45); hiss(0.08, 0.3, 3600, 0.5); }, tang: () => { blip(1800, 0.32, 'sawtooth', 0.16, 160); hiss(0.4, 0.34, 4200, 0.6, 500); blip(110, 0.3, 'sine', 0.45, 40); }, fact: () => { blip(260, 0.22, 'triangle', 0.4, 80); low(0.2, 0.4, 900, 200); }, pump: () => { hiss(0.05, 0.16, 1700, 2); hiss(0.05, 0.16, 1200, 2, 0, 0.13); }, clip: () => hiss(0.12, 0.09, 1300, 1.2, 700), magout: () => { hiss(0.045, 0.24, 2700, 3, 1500); blip(330, 0.05, 'square', 0.06, 190); low(0.05, 0.2, 900, 300); }, magin: () => { hiss(0.03, 0.2, 1700, 3); low(0.06, 0.45, 1100, 200, 0.03); blip(210, 0.05, 'square', 0.1, 120, 0.03); hiss(0.03, 0.3, 3400, 3, 0, 0.035); }, bolt: () => { hiss(0.035, 0.26, 2900, 3, 1900); blip(520, 0.03, 'square', 0.06, 340); hiss(0.04, 0.34, 2100, 2.4, 1200, 0.085); low(0.05, 0.34, 1200, 300, 0.085); }, dry: () => blip(420, 0.035, 'square', 0.07, 300), swap: () => hiss(0.09, 0.12, 1600, 1.5, 2800), foot: () => low(0.07, 0.34 + vr() * 0.12, 420 + vr() * 160, 130), hop: () => hiss(0.1, 0.09, 700, 1, 1300), thud: () => { low(0.13, 0.4, 500, 110); blip(90, 0.1, 'sine', 0.25, 50); }, throw: () => hiss(0.18, 0.14, 800, 1, 2400),
  huh: () => { blip(330, 0.12, 'triangle', 0.2, 390); blip(440, 0.17, 'triangle', 0.18, 520, 0.12); }, spotted: () => { blip(620, 0.08, 'square', 0.17, 930); blip(930, 0.24, 'square', 0.17, 1240, 0.08); hiss(0.2, 0.1, 3000, 1); }, calm: () => blip(420, 0.34, 'sine', 0.09, 250), callin: () => { blip(1240, 0.05, 'square', 0.07); blip(1240, 0.05, 'square', 0.07, 0, 0.09); }, grab: () => { hiss(0.16, 0.2, 900, 1, 400); blip(150, 0.12, 'triangle', 0.2, 90); }, hush: () => { hiss(0.5, 0.18, 2600, 0.8, 300); blip(520, 0.5, 'sine', 0.13, 90); }, limit: () => { hiss(0.07, 0.26, 2400, 1.2, 900); blip(210, 0.07, 'triangle', 0.16, 110); },
  glass: () => { hiss(0.14, 0.34, 5200, 2, 2600); blip(2900, 0.08, 'triangle', 0.1, 1900); blip(3900, 0.18, 'sine', 0.06, 3300, 0.03); }, shield: () => blip(420, 0.5, 'sine', 0.1, 980), broke: () => { blip(980, 0.4, 'sawtooth', 0.16, 120); hiss(0.4, 0.28, 5200, 1, 700); }, pick: () => { blip(880, 0.07, 'triangle', 0.14); blip(1320, 0.12, 'triangle', 0.14, 0, 0.06); }, link: () => blip(700 + 60 * (SND.lead++ % 12), 0.06, 'triangle', 0.08),
  // The enemy
  mate: () => { hiss(0.07, 0.2, 2300, 0.6, 700); blip(440, 0.08, 'triangle', 0.14, 120); }, fgun: () => { hiss(0.08, 0.26, 1500, 0.7, 400); blip(280, 0.1, 'square', 0.12, 90); }, fshell: () => { blip(90, 0.5, 'sine', 0.8, 30); low(0.5, 0.7, 1000, 100); }, charge: () => blip(200, 0.7, 'sawtooth', 0.08, 900), wake: () => { blip(700, 0.08, 'square', 0.12, 1000); blip(1000, 0.12, 'square', 0.12, 700, 0.08); }, leap: () => blip(500, 0.2, 'sawtooth', 0.14, 1300), warn: () => blip(1050, 0.09, 'square', 0.09), alarm: () => [0, 0.2, 0.4].forEach(d => blip(1050, 0.11, 'square', 0.1, 0, d)), stomp: () => { blip(60, 0.5, 'sine', 1.1, 24); low(0.5, 0.9, 500, 60); }, orb: () => { blip(420, 0.26, 'sine', 0.24, 130); hiss(0.14, 0.14, 900, 1); }, beam: () => { blip(130, 0.24, 'sawtooth', 0.2, 124); hiss(0.24, 0.18, 2800, 3); }, roar: () => { blip(140, 1.7, 'sawtooth', 0.4, 38); blip(97, 1.9, 'square', 0.22, 31, 0.05); low(1.8, 0.5, 900, 80); }, gateOpen: () => { [220, 277, 330, 440].forEach((f, i) => blip(f, 0.4, 'sawtooth', 0.09, f * 1.01, i * 0.1)); hiss(0.9, 0.16, 500, 1, 3200); },
};
const GAP = { gun: 0.045, scrape: 0.06, fgun: 0.05, mate: 0.06, chop: 0.06, boom: 0.06, boomBig: 0.12, hit: 0.03, hurt: 0.09, crash: 0.1, warn: 0.14, tick: 0.06, stomp: 0.1, orb: 0.05, wake: 0.3, crit: 0.05, beam: 0.18, foot: 0.12, radio: 0.05, nulls: 0.06, type: 0.03, ping: 0.5 };
/** Plays an effect, at a place in the world when one is given. */
function sfx(name, x, y, z) {
  if (!SND.ready || muted || !SFX[name]) return; const t = audio.ac.currentTime, l = SND.last[name]; if (l != null && t - l < (GAP[name] || 0.025) && t >= l) return; if (!place(x, y, z)) return; SND.last[name] = t; if (MAP.field && LATE[name] && x != null && SND.d > 40) SND.late = SND.d / 340; SFX[name](); SND.v = 1; SND.p = 0; SND.late = 0;
}
const LATE = { boom: 1, boomBig: 1, cannon: 1, fshell: 1, crack: 1, fell: 1 }; // on THE PROVING GROUND these are heard as late as sound travels: 340 metres a second

// What each machine sounds like, from its speed (0 to 1 and over), throttle and boost: f oscillator pitch, b second pitch as a
// ratio, lp low-pass, v loudness, nf nq nv noise, l chop rate, ld lnd how deep it chops.
const RIGS = {
  car: (r, t, h, s) => { const g = Math.min(r, 1.4) * 4.2, k = Math.min(4, Math.floor(g)), v = 0.42 + 0.58 * Math.min(1, g - k); return { f: 50 + 62 * v + k * 7 + (h ? 16 : 0), b: 0.5, lp: 280 + 950 * v * (0.45 + 0.55 * t) + (h ? 1100 : 0), v: 0.045 + 0.05 * t, nf: s > 5 ? 2100 : 1400, nq: 0.8, nv: 0.02 * r + (s > 5 ? 0.09 : 0) + (h ? 0.06 : 0), l: 9, ld: 0, lnd: 0 }; },
  tank: (r, t, h) => ({ f: 34 + 26 * r + 5 * t, b: 1.51, lp: 220 + 260 * t + 200 * r, v: 0.1 + 0.05 * t, nf: 520, nq: 1.2, nv: 0.12 * Math.min(1, r * 2), l: 5 + 15 * r, ld: 0.3, lnd: 0.8 }),
  boat: (r, t, h) => ({ f: 46 + 70 * r + (h ? 18 : 0), b: 0.505, lp: 260 + 700 * r * (0.5 + 0.5 * t), v: 0.055 + 0.05 * t, nf: 900 + 900 * r, nq: 0.5, nv: 0.13 * Math.min(1, r * 1.3), l: 13, ld: 0.25, lnd: 0.12 }),
  prop: (r, t, h) => ({ f: 62 + 46 * r + 16 * t, b: 0.5, lp: 420 + 700 * t, v: 0.085 + 0.03 * t, nf: 700, nq: 0.6, nv: 0.04 + 0.06 * r, l: 22 + 22 * t, ld: 0.5, lnd: 0.4 }),
  jet: (r, t, h) => ({ f: 380 + 520 * r, b: 1.007, lp: 1500 + 1200 * r, v: 0.007, nf: 420 + 900 * t + 500 * r + (h ? 600 : 0), nq: 0.45, nv: 0.13 + 0.12 * t + (h ? 0.18 : 0), l: 31, ld: 0, lnd: h ? 0.3 : 0.06 }),
  rotor: (r, t, h) => ({ f: 54 + 9 * r, b: 2.01, lp: 380 + 240 * r, v: 0.07, nf: 340 + 260 * r, nq: 0.6, nv: 0.26 + 0.1 * r, l: 11.5 + 3 * r, ld: 0.6, lnd: 0.95 }),
  quad: (r, t, h) => ({ f: 205 + 170 * r + 40 * t + (h ? 60 : 0), b: 1.034, lp: 1500 + 900 * r, v: 0.03, nf: 2600, nq: 0.8, nv: 0.035 + 0.03 * r, l: 37, ld: 0.2, lnd: 0.2 }),
};
/** Once a frame: what the machine you are in is doing. s: how far it slides, for tyres; v: metres a second, for the wind; rough: 0 on a road to 1 beside it. */
function engineSet(kind, r, t, h, s, v, rough) {
  if (!SND.ready) return; const e = SND.eng, now = audio.ac.currentTime, rig = RIGS[kind]; if (!rig || muted) { e.g.gain.setTargetAtTime(0, now, 0.08); e.ng.gain.setTargetAtTime(0, now, 0.08); e.wg.gain.setTargetAtTime(0, now, 0.08); e.rg.gain.setTargetAtTime(0, now, 0.05); return; }
  const q = rig(r, t, h, s || 0), T = (p, v, k) => p.setTargetAtTime(v, now, k || 0.07); T(e.o1.frequency, q.f); T(e.o2.frequency, q.f * q.b); T(e.f.frequency, q.lp); T(e.g.gain, q.v); T(e.nf.frequency, q.nf); e.nf.Q.value = q.nq; T(e.ng.gain, q.nv); T(e.l.frequency, q.l); T(e.ld.gain, q.ld); T(e.lnd.gain, q.lnd);
  v = v || 0; const W = tune.wind_volume; T(e.wf.frequency, 220 + Math.min(2400, v * 13)); T(e.wg.gain, 0.3 * W * smooth(12, 95, v), 0.12); T(e.rl.frequency, 5 + v * 0.55); T(e.rf.frequency, 330 + v * 9); T(e.rg.gain, 0.26 * W * (rough || 0) * smooth(2, 26, v), 0.05);
}

// ---- The score --------------------------------------------------------------------------------------------------------
// A step sequencer. The lead line reads the digits of pi as steps of the scale; the enemy's own song reads 1/7, which
// never ends and never changes: 142857 142857. Layers come in with the heat of the fight.
const PI_D = '3141592653589793238462643383279502884197169399375105820974944592307816406286208998628034825342117067', SCALE = [0, 2, 3, 5, 7, 8, 10];
const SONGS = {
  menu: { bpm: 86, root: 45, prog: [0, -4, 3, -2], calm: true }, drive: { bpm: 122, root: 40, prog: [0, 0, -4, -2] }, sky: { bpm: 128, root: 42, prog: [0, 3, -4, -2] }, sea: { bpm: 112, root: 38, prog: [0, -2, -4, -2] }, foot: { bpm: 116, root: 41, prog: [0, 1, 0, -2] }, city: { bpm: 126, root: 43, prog: [0, -4, -2, 3] }, cave: { bpm: 98, root: 36, prog: [0, 0, 1, -2], dark: true }, boss: { bpm: 144, root: 38, prog: [0, 1, 3, 1], seven: true },
};
function musicPlay(name) { const s = SONGS[name] || null; if (s === SND.song) return; SND.song = s; SND.i = 0; SND.nextT = 0; }
function musicTick(dt) { // every frame: schedules a little ahead on the audio clock
  if (!SND.ready || muted || !SND.song) return; SND.heat = damp(SND.heat, SND.heatT, 0.8, dt || 0.016); const ac = audio.ac, s = SND.song, st = 60 / s.bpm / 4; if (SND.nextT < ac.currentTime) SND.nextT = ac.currentTime + 0.05;
  while (SND.nextT < ac.currentTime + 0.17) { musicStep(s, SND.i, SND.nextT, st); SND.nextT += st; SND.i++; }
}
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
function note(freq, t, dur, type, vol, cut) {
  const ac = audio.ac, o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter(); o.type = type; o.frequency.value = freq; f.type = 'lowpass'; f.frequency.setValueAtTime(cut, t); f.frequency.exponentialRampToValueAtTime(Math.max(120, cut * 0.35), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(f); f.connect(g); g.connect(SND.music); o.start(t); o.stop(t + dur + 0.03);
}
function musicStep(s, i, t, st) {
  const bar = Math.floor(i / 16), q = i % 16, root = s.root + s.prog[bar % 4], calm = s.calm, H = s.seven ? 1 : SND.heat, ac = audio.ac, at = t - ac.currentTime, deg = n => root + SCALE[((n % 7) + 7) % 7] + 12 * Math.floor(n / 7);
  if (calm ? q % 8 === 0 : q % 4 === 0 && (H > 0.25 || q % 8 === 0) || H > 0.7 && q === 14) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12); g.gain.setValueAtTime(calm ? 0.26 : 0.36 + 0.16 * H, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2); o.connect(g); g.connect(SND.music); o.start(t); o.stop(t + 0.22); }
  if (!calm && q % 8 === 4 && H > 0.2) hiss(0.15, 0.13 + 0.1 * H, 1900, 0.7, 900, at, SND.music); if (!calm && (q % 4 === 2 || H > 0.5 && q % 2 === 1)) hiss(0.035, 0.05 + 0.03 * H, 8200, 2, 0, at, SND.music);
  if (calm ? q % 4 === 0 : q % 2 === 0 || H > 0.5 && q % 4 === 3) note(mtof(root - 12 + (H > 0.6 && q % 8 === 6 ? 12 : 0)), t, st * 1.7, 'sawtooth', calm ? 0.13 : 0.15 + 0.07 * H, 380 + 340 * H);
  if (q === 0) for (const d of s.dark ? [0, 2, 6] : [0, 2, 4]) note(mtof(deg(d)), t, st * 15, 'sawtooth', 0.032, calm ? 800 : 620);
  const digits = s.seven ? '142857' : PI_D, k = calm ? q % 2 === 0 : s.seven ? q % 2 === 0 || q % 8 === 7 : (q % 4 !== 3); if (k && (calm || bar % 8 > 1 || H > 0.3)) { const n = +digits[(s.seven ? i : Math.floor(i * (calm ? 0.5 : 0.75))) % digits.length]; note(mtof(deg(n) + 12), t, st * (calm ? 3.2 : 1.5), calm ? 'triangle' : 'square', calm ? 0.075 : 0.036 + 0.02 * H, calm ? 1500 : 1700 + 1100 * H); }
  if (!calm && H > 0.55 && (q === 0 || q === 6 || q === 10)) note(mtof(deg([4, 2, 3][q % 3]) + 24), t, st * 3.5, 'triangle', 0.07, 3000);
}

/** Controller rumble, where the browser offers it. */
function rumble(k, s) {
  if (IN.device !== 'pad' || !SAVE.opts.rumble) return;
  try { const pads = navigator.getGamepads ? navigator.getGamepads() : []; for (const p of pads) if (p && p.vibrationActuator && p.vibrationActuator.playEffect) p.vibrationActuator.playEffect('dual-rumble', { startDelay: 0, duration: s * 1000, weakMagnitude: Math.min(1, k), strongMagnitude: Math.min(1, k * 0.8) }).catch(() => {}); } catch (e) { /* no rumble here */ }
}
