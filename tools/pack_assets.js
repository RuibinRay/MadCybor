// PROTOTYPE - NOT FOR PRODUCTION
// Question: Is learning five very different vehicles through graded exams in one big neon world, then fighting on foot, fun for a whole rank?
// Date: 2026-12-24
// Copies the pieces this game reuses out of OVERCLOCK GP: five cars and their wheels, some of the city and
// rainforest kits, and the painted building fronts and adverts. Run from the studio root:
//   node prototypes/vector-academy/tools/pack_assets.js
'use strict';
const fs = require('fs'), path = require('path');
const from = path.join(__dirname, '../../overclock-gp/assets'), to = path.join(__dirname, '../assets');
const HEAD = why => `// PROTOTYPE - NOT FOR PRODUCTION\n// Question: Is learning five very different vehicles through graded exams in one big neon world, then fighting on foot, fun for a whole rank?\n// Date: 2026-12-24\n// ${why}\n`;
global.window = {};
require(path.join(from, 'carkit.js')); require(path.join(from, 'citykit.js')); require(path.join(from, 'junglekit.js'));

const K = window.CARKIT, CARS = ['vector', 'comet', 'titan', 'scrap', 'brick'], out = { cars: {}, wheels: {} };
for (const id of CARS) {
  const c = K.cars[id], m = Object.assign({}, c.meta); delete m.shade;
  out.cars[id] = { maker: c.maker, meta: m, mesh: c.mesh };
  for (const w of c.meta.wheels) { if (w.part) continue; out.wheels['tyre:' + w.tyre] = K.wheels['tyre:' + w.tyre]; out.wheels['rim:' + w.rim] = K.wheels['rim:' + w.rim]; }
}
out.wheels.driver = K.wheels.driver;
fs.writeFileSync(path.join(to, 'cars.js'), HEAD('Five cars, their wheels and a driver from OVERCLOCK GP (modelled in Blender there), packed by tools/pack_assets.js.') + 'window.CARKIT = ' + JSON.stringify(out) + ';\n');

const KIT = ['kit:ac', 'kit:hvac', 'kit:tank', 'kit:mast', 'kit:lamp', 'kit:jersey', 'kit:dumpster', 'kit:vending', 'kit:jpalm', 'kit:jrock', 'kit:jshroom'], M = {};
for (const n of KIT) M[n] = window.MODELS[n];
fs.writeFileSync(path.join(to, 'kit.js'), HEAD('Roof, street and island pieces from OVERCLOCK GP (modelled in Blender there), packed by tools/pack_assets.js.') + 'window.MODELS = ' + JSON.stringify(M) + ';\n');

const uri = f => 'data:image/jpeg;base64,' + fs.readFileSync(path.join(from, f)).toString('base64');
const ART = { facades: ['facade_a.jpg', 'facade_b.jpg', 'facade_c.jpg'].map(uri), ads: ['ad_android.jpg', 'ad_cell.jpg', 'ad_hover.jpg', 'ad_noodle.jpg'].map(uri) };
fs.writeFileSync(path.join(to, 'art.js'), HEAD('Building fronts and adverts from OVERCLOCK GP as data URIs, so the game plays from a double-click. Packed by tools/pack_assets.js.') + 'window.ART = ' + JSON.stringify(ART) + ';\n');
for (const f of ['cars.js', 'kit.js', 'art.js']) console.log(f, Math.round(fs.statSync(path.join(to, f)).size / 1024) + ' KB');
for (const n of KIT) { const p = Buffer.from(M[n].pos, 'base64'), a = new Float32Array(p.buffer.slice(p.byteOffset, p.byteOffset + p.length)); let lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9]; for (let i = 0; i < a.length; i++) { lo[i % 3] = Math.min(lo[i % 3], a[i]); hi[i % 3] = Math.max(hi[i % 3], a[i]); } console.log(n, 'verts', a.length / 3, 'mats', M[n].groups.map(g => g.mat).join(','), lo.map(v => v.toFixed(2)).join(' '), '..', hi.map(v => v.toFixed(2)).join(' ')); }
