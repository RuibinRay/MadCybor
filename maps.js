// PROTOTYPE - NOT FOR PRODUCTION
// Question: Is learning five very different vehicles through graded exams in one big neon world, then fighting on foot, fun for a whole rank?
// Date: 2026-12-24
// The two maps, and which one is loaded: THE ISLAND (land.js) and THE PROVING GROUND, whose shape is set down
// here: snow mountains, pine forest, rainforest, desert, a river from the peaks to the delta, and the sea.
// It is an invented place. tools/make_field.js reads this file too, and works out the heights in assets/field.js.
'use strict';

const MAP = (() => {
  let id = null; try { id = params.get('map') || (JSON.parse(localStorage.getItem('vector-academy.1') || '{}') || {}).map; } catch (e) { /* no storage: the island */ }
  const field = id === 'field'; return { id: field ? 'field' : 'island', field, name: field ? 'THE PROVING GROUND' : 'THE ISLAND', other: field ? 'THE ISLAND' : 'THE PROVING GROUND' };
})();

const FIELD = {
  // Where things are, in land.js's terms: y: the height a place is levelled to; r0: level out to here; r1: back to the hills by here. foe: held by NULL.
  places: {
    academy: { name: 'CAMP AXIOM', x: 0, z: 0, y: 24, r0: 650, r1: 960, col: '#8fd0ff' },
    dock: { name: 'RIVER DOCK', x: -1070, z: 160, y: 5, r0: 80, r1: 200, col: '#8fd0ff' },
    town: { name: 'QUOTIENT', x: 1300, z: -500, y: 30, r0: 175, r1: 320, col: '#ff6a4a', foe: true },
    zero: { name: 'ZERO FIELD', x: 2700, z: 1000, y: 22, r0: 430, r1: 640, col: '#ff6a4a', foe: true },
    log: { name: 'LOG BASE TWO', x: -1900, z: -900, y: 58, r0: 115, r1: 240, col: '#ff6a4a', foe: true },
    root: { name: 'ROOT CAMP', x: -2300, z: 1700, y: 84, r0: 105, r1: 230, col: '#ff6a4a', foe: true },
    summit: { name: 'SUMMIT ARRAY', x: 344, z: -3152, y: 634, r0: 74, r1: 170, col: '#ff6a4a', foe: true },
    delta: { name: 'DELTA GUNS', x: -1160, z: 2820, y: 17, r0: 60, r1: 110, col: '#ff6a4a', foe: true },
    fleet: { name: 'NULL FLEET', x: 2250, z: 3700, y: 0, r0: 0, r1: 0, col: '#ff6a4a', foe: true, big: 420 },
    sifr: { name: 'SIFR', x: 2080, z: 1950, y: 19, r0: 172, r1: 320, col: '#ff6a4a', foe: true },
    line: { name: 'THE NUMBER LINE', x: 890, z: 330, y: 0, r0: 0, r1: 0, col: '#ffb84a' },
    euler: { name: 'OUR SHIP, THE EULER', x: -60, z: 3560, y: 0, r0: 0, r1: 0, col: '#8fd0ff' },
  },
  // Centre lines. dirt: an earth track, with ruts and no paint.
  roads: [
    { id: 'loop', loop: true, pts: [[-420, -60], [-400, -330], [-150, -470], [150, -420], [400, -480], [560, -270], [470, -20], [250, 70], [0, 130], [-250, 90]] },
    { id: 'dock', pts: [[-420, -60], [-640, 20], [-860, 130], [-1040, 160]] },
    { id: 'town', pts: [[560, -270], [720, -350], [880, -490], [1090, -510], [1300, -500]] },
    { id: 'zero', dirt: true, pts: [[1300, -500], [1372, -400], [1388, -240], [1400, -60], [1398, 140], [1450, 320], [1600, 560], [1830, 750], [2060, 830], [2290, 930]] },
    { id: 'front', dirt: true, pts: [[470, -20], [620, 90], [760, 300], [960, 420], [1240, 640], [1560, 850], [1830, 860], [2060, 830]] },
    { id: 'sifr', dirt: true, pts: [[2290, 930], [2338, 1090], [2300, 1290], [2200, 1470], [2112, 1640], [2080, 1800], [2080, 1950], [2080, 2090]] },
    { id: 'log', dirt: true, pts: [[-400, -330], [-500, -620], [-600, -780], [-680, -870], [-735, -896], [-785, -900], [-868, -900], [-951, -900], [-1005, -905], [-1090, -930], [-1240, -960], [-1560, -900], [-1820, -900]] },
    { id: 'root', dirt: true, pts: [[-250, 90], [-420, 330], [-700, 600], [-810, 668], [-880, 689], [-950, 692], [-1040, 692], [-1130, 692], [-1190, 700], [-1245, 742], [-1300, 830], [-1345, 1020], [-1400, 1230], [-1480, 1430], [-1620, 1580], [-1760, 1645], [-1900, 1630], [-2040, 1530], [-2170, 1590], [-2250, 1680]] },
    { id: 'pass', dirt: true, pts: [[-150, -470], [-230, -860], [-420, -1260], [-560, -1500], [-625, -1680], [-640, -1860], [-600, -2030], [-535, -2170], [-485, -2300], [-415, -2430], [-352, -2590], [-332, -2760], [-335, -2870], [-395, -2970], [-395, -3090], [-340, -3230]] },
    { id: 'coast', dirt: true, pts: [[-420, 330], [-520, 900], [-640, 1500], [-620, 2050], [-520, 2520], [-240, 2840]] },
  ],
  // Bridges carry a road over the river: x, z (the middle), length along x, width, deck height. The one in the south is two decks side by side, an equals sign from the air.
  bridges: [{ x: -868, z: -900, l: 176, w: 10, y: 12 }, { x: -1040, z: 685, l: 184, w: 9, y: 12 }, { x: -1040, z: 699, l: 184, w: 9, y: 12 }],
  strips: [{ x: 60, z: -180, hl: 400, hw: 23 }, { x: 2700, z: 1010, hl: 360, hw: 21 }], // runways: middle, half length, half width
  aprons: [[-70, -274, 215, 48], [300, -60, 74, 42], [-1040, 160, 52, 62], [0, 46, 92, 56], [2620, 905, 190, 46], [2940, 1130, 80, 52], [120, -30, 22, 22], [184, -30, 42, 3.6], [216, 6, 3.6, 32.4]], // paved yards: middle, half width, half depth
  scars: [[1300, -500, 420, 1], [890, 330, 440, 1], [2290, 1310, 260, 0.45], [1560, 850, 400, 0.75], [2700, 1000, 580, 0.55], [-1900, -900, 230, 0.7], [-1160, 2800, 190, 0.8], [-1345, 1020, 170, 0.6], [260, 2780, 460, 0.6]], // where the ground is torn up by the fighting: x, z, how far, how badly
  // The river: x, z, half its width. It starts as a lake between the peaks and ends in a delta with two side arms.
  rivers: [
    [[-330, -3440, 24], [-560, -3020, 62], [-430, -2620, 54], [-640, -2210, 42], [-830, -1780, 44], [-1010, -1340, 46], [-870, -900, 46], [-1080, -480, 48], [-1190, -60, 50], [-1195, 260, 52], [-1035, 660, 50], [-1200, 1080, 54], [-1060, 1520, 56], [-1285, 1960, 60], [-1080, 2420, 66], [-900, 2820, 90], [-820, 3300, 150], [-800, 3900, 220]],
    [[-1120, 2370, 40], [-1400, 2660, 42], [-1570, 3060, 62], [-1620, 3560, 100]],
    [[-1070, 2440, 40], [-680, 2620, 38], [-390, 2920, 58], [-300, 3440, 100]],
  ],
  /** The middle of the river at z. */
  river(z) { const R = this.rivers[0]; for (let i = 1; i < R.length; i++) if (z <= R[i][1]) return lerp(R[i - 1][0], R[i][0], clamp((z - R[i - 1][1]) / (R[i][1] - R[i - 1][1]), 0, 1)); return R[R.length - 1][0]; },
  /** Metres from the shore; negative at sea. */
  shore(x, z) { return 3060 + 210 * n2(x / 900, 3.3) + 80 * n2(x / 260, 9.1) + 24 * n2(x / 80, 2.2) + 130 * smooth(1500, 3500, x) - z; },
  /** The regions, each 0 to 1: mountains, desert, rainforest, and where pines may grow. */
  mtn(x, z) { return smooth(-1250, -2450, z + 240 * n2(x / 820, 5.1) + 90 * n2(x / 240, z / 240 + 1.7)); },
  sand(x, z) { return smooth(900, 1650, x + 300 * n2(z / 760, 8.8) + 120 * n2(x / 260, z / 260)) * smooth(-2300, -1550, z + 160 * n2(x / 500, 4.4)); },
  rain(x, z) { return smooth(-1330, -1720, x + 120 * n2(z / 420, 2.2)) * smooth(60, 520, z + 130 * n2(x / 420, 6.6)); },
  pine(x, z) { return smooth(-330, -760, z + 170 * n2(x / 430, 7.7)) * (1 - this.sand(x, z)); },
  /** How low snow lies: higher over the dry east. */
  snowLine(x, z) { return 215 + 190 * smooth(700, 3000, x) + 46 * n2(x / 420, z / 420) - 60 * smooth(-2600, -3700, z) + 500 * smooth(-600, 200, z); },
  /** The dry canyon through the mesas: its middle at x. */
  wadi(x) { return -640 + 210 * Math.sin((x - 1500) / 340) + 60 * Math.sin((x - 1500) / 137); },
  /** The desert's own shape: dunes in the south, mesas and a dry canyon in the north. */
  dunes(x, z) {
    let h = 17 + 9 * fbm(x / 900 + 3, z / 900, 3) + 1.6 * fbm(x / 120, z / 120, 2);
    const dn = smooth(760, 1350, z + 200 * n2(x / 600, 1.1)) * smooth(1450, 2100, x + 160 * n2(z / 500, 5)) * (0.55 + 0.45 * smooth(-0.3, 0.35, n2(x / 800, z / 800 + 4)));
    if (dn > 0) { const w = (x * 0.86 + z * 0.51) / 138 + 1.35 * fbm(x / 560, z / 560, 2) + 0.3 * fbm(x / 170, z / 170 + 5, 2), f = w - Math.floor(w), up = f < 0.7 ? smooth(0, 0.7, f) * 0.5 + f / 1.4 : 1 - smooth(0.7, 1, f), tall = 0.55 + 0.6 * smooth(-0.4, 0.5, n2(Math.floor(w) * 7.7 + z / 420, x / 420)); h += dn * (21 * up * tall + 4 * n2(x / 260, z / 260)); }
    const me = smooth(760, 120, z + 160 * n2(x / 500, 3.7)), m = fbm(x / 640 + 31, z / 640 - 12, 4) + 0.07 * fbm(x / 95, z / 95, 3);
    if (me > 0) h += me * (17 * smooth(-0.04, 0.1, m) + 58 * smooth(0.1, 0.135, m) + 9 * smooth(0.135, 0.24, m) + 44 * smooth(0.25, 0.285, m) + 8 * smooth(0.285, 0.5, m));
    const c = Math.abs(z - this.wadi(x)) * 0.86 + 16 * n2(x / 70, z / 70), cut = smooth(1450, 1800, x) * smooth(4400, 3900, x); if (c < 170) h = lerp(h, 9 + 3 * smooth(0, 60, c) + 1.2 * n2(x / 40, z / 40), smooth(96, 44, c) * cut);
    return h;
  },
  /** A quick version of the whole land, for the far hills beyond the table's edge and as the tool's first guess. */
  raw(x, z) {
    const m = this.mtn(x, z), s = this.sand(x, z), j = this.rain(x, z), d = this.shore(x, z); let h = 17 + 15 * fbm(x / 1300, z / 1300, 3) + 5 * fbm(x / 300, z / 300, 3);
    if (m > 0) { const wx = x + 170 * n2(x / 700, z / 700), wz = z + 170 * n2(x / 700 + 9, z / 700 - 4); h += m * (50 + (330 + 330 * m) * ridge(wx / 1050 + 2.2, wz / 1050, 5) * lerp(1, 0.62, smooth(1300, 3300, x))); }
    if (j > 0) h += j * (16 + 120 * ridge(x / 760 + 4, z / 760 + 8, 4)); if (s > 0) h = lerp(h, this.dunes(x, z), s * (1 - m));
    return lerp(clamp(d * 0.05 - 1.5, -40, 2), Math.max(h, 3), smooth(-10, 210, d));
  },
  /** Unpacks the heights in assets/field.js, n points a side: the reverse of what tools/make_field.js does. Stops now and then, so the loading bar can move. */
  *unpack(out, n) {
    const s = atob(window.FIELD_HEIGHTS), q = new Int32Array(n * n); let at = 0, cur = 0, left = 0, mean = 6; const bit = () => { if (!left) { cur = s.charCodeAt(at++); left = 8; } return (cur >> --left) & 1; };
    for (let j = 0, o = 0; j < n; j++) {
      for (let i = 0; i < n; i++, o++) {
        const a = i ? q[o - 1] : j ? q[o - n] : 0, b = j ? q[o - n] : a, c = i && j ? q[o - n - 1] : b, p = i && j ? (c >= Math.max(a, b) ? Math.min(a, b) : c <= Math.min(a, b) ? Math.max(a, b) : a + b - c) : a, k = Math.max(0, Math.floor(Math.log2(mean * 0.7 + 0.5)));
        let t = 0; while (t < 24 && bit()) t++; let u = 0; if (t === 24) for (let w = 0; w < 18; w++) u = (u << 1) | bit(); else { u = t; for (let w = 0; w < k; w++) u = (u << 1) | bit(); }
        const v = q[o] = p + (u & 1 ? -(u + 1) / 2 : u / 2); mean += (u - mean) / 16; out[o] = v < 0 ? v / 4 : v < 512 ? v / 8 : 64 + (v - 512) / 2.5;
      }
      if (j % 100 === 99) yield j / n;
    }
  },
};
