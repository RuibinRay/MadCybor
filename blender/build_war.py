# PROTOTYPE - NOT FOR PRODUCTION
# Question: Is learning five very different vehicles through graded exams in one big neon world, then fighting on foot, fun for a whole rank?
# Date: 2026-12-26
# Builds the machines and the weapons. Run: blender -b --factory-startup --python build_war.py -- <folder for the json files> [names...]
# Then: node ../tools/pack_war.js <folder>
import sys, os, time, traceback
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from warlib import *
import importlib
ALL = {}; GROUND = {'tank', 'ntank', 'tower'}; REACH = {'tower': 2.2}  # these stand on the ground: their undersides are dark. What flies or floats is lit from below too
for f in ('machines', 'nullkit', 'weapons'):
    if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), f + '.py')): ALL.update(importlib.import_module(f).KITS)
def main(a):
    out = a[0]; os.makedirs(out, exist_ok=True); bpy.ops.wm.read_factory_settings(use_empty=True); bad = 0
    for id in a[1:] or list(ALL):
        t = time.time(); small = id.startswith('arm_') or id.startswith('hand')
        try: write(ALL[id], id, os.path.join(out, id + '.json'), 0.12 if small else REACH.get(id, 0.9), 0.0 if id in GROUND else None); print('   ', round(time.time() - t, 1), 's', flush=True)
        except Exception: traceback.print_exc(); print('FAILED', id, flush=True); bad += 1
    if bad: sys.exit(1)
if __name__ == '__main__': main(sys.argv[sys.argv.index('--') + 1:])
