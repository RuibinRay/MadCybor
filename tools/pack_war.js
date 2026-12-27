// PROTOTYPE - NOT FOR PRODUCTION
// Question: Is learning five very different vehicles through graded exams in one big neon world, then fighting on foot, fun for a whole rank?
// Date: 2026-12-26
// Gathers what blender/build_war.py wrote into the one script the game loads.
// Run: node tools/pack_war.js <folder of json files>
'use strict';
const fs = require('fs'), path = require('path'), dir = process.argv[2], to = path.join(__dirname, '../assets/machines.js'), K = {};
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort()) { const j = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); K[j.id] = { mesh: j.mesh, far: j.far, meta: j.meta }; }
const head = '// PROTOTYPE - NOT FOR PRODUCTION\n// Question: Is learning five very different vehicles through graded exams in one big neon world, then fighting on foot, fun for a whole rank?\n// Date: 2026-12-26\n' +
  '// The machines and the weapons, modelled in Blender by blender/build_war.py. Each part twice: mesh for close by, far for far away.\n// Quantised points (p, times k), normals (n), baked shade (o), materials and worn edges (s) and triangles (i) as base64; h: the right half only, mirrored when it is loaded (forge.js).\n';
fs.writeFileSync(to, head + 'window.WARKIT = ' + JSON.stringify(K) + ';\n'); console.log('packed', Object.keys(K).join(' '), Math.round(fs.statSync(to).size / 1024) + ' KB');
