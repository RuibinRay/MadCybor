# PROTOTYPE - NOT FOR PRODUCTION
# Question: Is learning five very different vehicles through graded exams in one big neon world, then fighting on foot, fun for a whole rank?
# Date: 2026-12-26
# What the war machines and the weapons are modelled with, on top of carlib.py: edges that know they are worn, a light
# make of every part for far away, the small things that sit on armour, and the writer for the game's format.
# The frame is the game's: y up, z forward, metres. Every machine here is invented.
import carlib, os
from carlib import *
from carlib import _to, _from, _kill, _loft

# What a face is made of. forge.js says how each of these looks, by night on the island and by day on the field. A name that ends in * is a worn edge.
WAR = ['paint', 'paint2', 'dark', 'steel', 'bright', 'rubber', 'glass', 'lens', 'glow', 'head', 'tail', 'amber', 'mark', 'mark2', 'cloth', 'heat',
       'void', 'track', 'brass', 'poly', 'poly2', 'glove', 'glove2', 'sleeve', 'wood', 'hot', 'cloth2', 'foe', 'foe2', 'foeglow', 'wire', 'coat', 'foe3', 'pale',
       'lit', 'sage', 'moss', 'slate', 'ice', 'plum', 'ochre', 'shell']
LIT = ('glow', 'head', 'tail', 'amber', 'hot', 'foeglow', 'lit')
LEAN = [False]
def lean(): return LEAN[0]
def few(n, lo=6): return max(lo, n // 2) if LEAN[0] else n

# ---- edges ----
def bevel(ms, w, seg=1, deg=26, ang=None):
    """The toolkit's bevel, but the new strip along an outward edge is marked as worn. The light make keeps its sharp edges."""
    if w <= 0 or LEAN[0]: return ms
    ob = _to(ms); ob.data.materials.append(bpy.data.materials.get('|b') or bpy.data.materials.new('|b')); m = ob.modifiers.new('b', 'BEVEL'); m.width = w; m.segments = seg; m.limit_method = 'ANGLE'
    m.angle_limit = math.radians(deg); m.use_clamp_overlap = True; m.material = len(ob.data.materials) - 1
    r = _from(ob, ang or ms.ang); _kill(ob); new = [i for i, k in enumerate(r.m) if k == '|b']
    if not new: return r
    by = {}
    for i, q in enumerate(r.f):
        for a, b in zip(q, q[1:] + q[:1]): by.setdefault((a, b) if a < b else (b, a), []).append(i)
    mid = [sum((r.v[a] for a in q), V((0, 0, 0))) / len(q) for q in r.f]; nn = [newell([r.v[a] for a in q]) for q in r.f]; ar = [n.length for n in nn]; got = {}
    for turn in range(4):
        left = []
        for i in new:
            q = r.f[i]; near = [j for a, b in zip(q, q[1:] + q[:1]) for j in by[(a, b) if a < b else (b, a)] if j != i and (r.m[j] != '|b' or j in got)]
            if not near: left.append(i); continue
            j = max(near, key=lambda k: ar[k]); base = (got[j] if r.m[j] == '|b' else r.m[j]).rstrip('*'); n = nn[i].normalized() if ar[i] > 1e-12 else V((0, 1, 0)); out = sum((mid[k] - mid[i]).dot(n) for k in near) < 1e-9; got[i] = base + ('*' if out else '')
        new = left
        if not left: break
    r.m = [got.get(i, 'dark') if k == '|b' else k for i, k in enumerate(r.m)]; return harden(r)
def harden(ms):
    """Flat panels stay flat and the worn strip between two of them rolls from one to the other: it takes their normals, which also halves the points."""
    worn = [k.endswith('*') for k in ms.m]
    if not any(worn): return ms
    ms.cn = None; own = corner_normals(ms, worn); at = {}
    for i, q in enumerate(ms.f):
        if not worn[i]:
            for k, a in enumerate(q): at.setdefault(a, []).append(own[i][k])
    cn = []
    for i, q in enumerate(ms.f):
        if not worn[i]: cn.append(own[i]); continue
        n = newell([ms.v[a] for a in q]); cn.append([max(at[a], key=lambda t: t.dot(n)) if a in at else own[i][k] for k, a in enumerate(q)])
    ms.cn = cn; return ms
carlib.bevel = bevel
FINE = [0.10]  # blocks smaller than this keep their sharp edges: weapons, seen from close by, set it lower
_box = carlib.box
def box(c, s, mat, bev=0.014, rot=None, top=(1, 1), seg=1, ang=50): return _box(c, s, mat, bev if max(s) >= FINE[0] and sorted(s)[1] >= FINE[0] * 0.4 else 0, rot, top, seg, ang)
carlib.box = box
_rev = carlib.rev
def rev(prof, mat, at=(0, 0, 0), axis='y', seg=20, ang=38, a0=0, a1=360, phase=0.0, mats=None):
    return _rev(prof, mat, at, axis, few(seg, 6 if seg < 20 else 9), ang if not LEAN[0] else max(ang, 50), a0, a1, phase, mats)
carlib.rev = rev
def drum(c, r, h, mat, axis='y', seg=18, bev=0.012, r2=None, worn=True):
    """A capped cylinder; its rims are worn."""
    r2 = r if r2 is None else r2
    if LEAN[0]: return rev([(0, -h / 2), (r, -h / 2), (r2, h / 2), (0, h / 2)], mat, c, axis, seg, 40)
    b = min(bev, h * 0.3, r * 0.4, r2 * 0.4 if r2 > 0 else 9); w = mat + '*' if worn else mat
    return harden(rev([(0, -h / 2), (max(r - b, 0), -h / 2), (r, -h / 2 + b), (r2, h / 2 - b), (max(r2 - b, 0), h / 2), (0, h / 2)], mat, c, axis, seg, 50, mats=[mat, w, mat, w, mat]))
carlib.drum = drum
_tube, _torus, _ball, _limb = carlib.tube, carlib.torus, carlib.ball, carlib.limb
def tube(path, r, mat='steel', seg=8, fil=0, closed=False, r2=None, sq=None): return _tube(path, r, mat, few(seg, 4), 0 if LEAN[0] else fil, closed, r2, sq)
def torus(c, R, r, mat, axis='y', seg=36, sides=8, a0=0, a1=360, flat_=1.0): return _torus(c, R, r, mat, axis, few(seg, 10), few(sides, 4), a0, a1, flat_)
def ball(c, r, mat, seg=20, rings=10, lo=-90, hi=90): return _ball(c, r, mat, few(seg, 8), few(rings, 4), lo, hi)
def limb(path, radii, mat, seg=10, k=4, squash=1.0, mats=None, tip=True): return _limb(path, radii, mat, few(seg, 5), 2 if LEAN[0] else k, squash, mats, tip)
carlib.tube, carlib.torus, carlib.ball, carlib.limb = tube, torus, ball, limb

# ---- a machine: its moving parts, each a list of meshes ----
class Kit:
    """parts: name -> meshes; a part made even is stored as one half and mirrored when it is loaded. small(): a thing left out of the light make."""
    def __init__(s, id): s.id = id; s.P = {}; s.even = set(); s.meta = {}; s.by = {}; s.cur = None; s.cost = {}
    def part(s, name, even=True, by=()):
        """Everything added from now on belongs to this part. by: other parts that stand close and shade it, as (name, x, y, z)."""
        s.cur = s.P.setdefault(name, []); s.by[name] = by; s.by['|even'] = even
        if even: s.even.add(name)
        return s
    def add(s, *ms, mir=False):
        for m in ms:
            if m is None: continue
            f = sys._getframe(1 if sys._getframe(1).f_code.co_name != 'small' else 2); key = (LEAN[0], f.f_code.co_name, f.f_lineno); s.cost[key] = s.cost.get(key, 0) + sum(len(q) - 2 for q in m.f) * (2 if mir or s.by.get('|even') else 1)
            s.cur.append(m)
            if mir: s.cur.append(m.mir())
        return ms[0] if ms else None
    def small(s, fn, mir=False):
        if LEAN[0]: return
        r = fn(); s.add(*(r if isinstance(r, (list, tuple)) else [r]), mir=mir)

def pack(id, parts, half, others=(), rays=40, reach=0.9, floor=None):
    """Triangles with normals, baked shade and wear, welded, quantised and written as text. floor: the height of the ground below, which is close and dark."""
    bv, bt = [], []
    for m in list(parts) + list(others):
        if not m.occ: continue
        b = len(bv); bv += [tuple(p) for p in m.v]; bt += [tuple(m.f[i][k] + b for k in t) for i, t in triangulate(m)]
    tree = BVHTree.FromPolygons(bv, bt); parts = [face_out(m, tree, False) for m in parts]; H = hemisphere(rays); memo = {}
    def shade(p, n):
        key = (round(p.x, 3), round(p.y, 3), round(p.z, 3), round(n.x, 1), round(n.y, 1), round(n.z, 1))
        if key in memo: return memo[key]
        a, u, w = basis(n); o = p + n * min(0.004, reach * 0.01); tot = 0.0; back = 0
        for j, (x, y, z) in enumerate(H):
            if j == 14 and tot < 0.05: memo[key] = 0.0; return 0.0
            d = u * x + w * y + a * z; q, hn, _, dist = tree.ray_cast(o, d, reach)
            if q is not None:
                if hn.dot(d) > 0: back += 1
                tot += 1 - (dist / reach) ** 1.5
            elif floor is not None and d.y < -0.05: g = -(o.y - floor) / d.y; tot += 0.62 * max(0, 1 - max(g, 0) / 1.6)
        r = min(1.0, tot / rays) if back < rays * 0.45 else 0.5; memo[key] = r; return r
    keys, pos, nor, oc, sl, tri = {}, [], [], [], [], []
    def vert(p, n, o, slot):
        k = (round(p[0], 4), round(p[1], 4), round(p[2], 4), round(n[0], 2), round(n[1], 2), round(n[2], 2), slot)
        if k not in keys: keys[k] = len(pos); pos.append(p); nor.append(n); oc.append(o); sl.append(slot)
        return keys[k]
    for m in parts:
        if half and max(p.x for p in m.v) <= 1e-5: continue
        cn = corner_normals(m)
        for i, t in triangulate(m):
            q = m.f[i]; P = [(m.v[q[k]], cn[i][k]) for k in t]
            if half:
                if all(p.x <= 1e-5 for p, _ in P): continue
                if any(p.x < -1e-5 for p, _ in P):
                    C = []
                    for (p, a), (r, b) in zip(P, P[1:] + P[:1]):
                        if p.x >= 0: C.append((p, a))
                        if (p.x >= 0) != (r.x >= 0): k = p.x / (p.x - r.x); e = p.lerp(r, k); e.x = 0; C.append((e, a.lerp(b, k).normalized()))
                    P = C
            if newell([p for p, _ in P]).length < 1e-10: continue
            name = m.m[i]; base = name.rstrip('*'); slot = WAR.index(base) | (128 if name != base else 0)
            I = [vert(tuple(p), tuple(n), 0.0 if base in LIT else shade(p, n), slot) for p, n in P]
            for k in range(1, len(I) - 1):
                if len({I[0], I[k], I[k + 1]}) == 3: tri += [I[0], I[k], I[k + 1]]
    if len(pos) > 65535: raise SystemExit(id + ' has too many points: %d' % len(pos))
    P = np.array(pos, np.float64); sc = float(np.abs(P).max()) / 32767; N = np.array(nor, np.float64); b64 = lambda a: base64.b64encode(a.tobytes()).decode('ascii')
    return {'k': sc, 'p': b64(np.round(P / sc).astype('<i2')), 'n': b64(np.clip(np.round(N * 127), -127, 127).astype('i1')), 'o': b64(np.clip(np.round(np.array(oc) * 255), 0, 255).astype('u1')), 's': b64(np.array(sl, 'u1')), 'i': b64(np.array(tri, '<u2')), 'h': 1 if half else 0}, len(tri) // 3 * (2 if half else 1), len(pos)

def write(make, id, path, reach=0.9, floor=None):
    """Builds a machine twice, the fine make and the light one, and writes both."""
    out = {'id': id, 'mesh': {}, 'far': {}, 'meta': {}}; say = []
    for LEAN[0], to in ((False, 'mesh'), (True, 'far')):
        if LEAN[0] and id == 'hands': continue  # never seen from far off
        k = Kit(id); make(k); out['meta'].update(k.meta); n = v = 0
        for name, ms in k.P.items():
            if not ms: continue
            others = [m.move(*at) for o, *at in k.by.get(name, ()) for m in k.P.get(o, [])]
            out[to][name], a, b = pack(id + ':' + name, ms, name in k.even, others, 24 if LEAN[0] else 40, reach, floor if name in ('hull', 'body') else None); n += a; v += b
        say.append('%s %d triangles %d points' % (to, n, v))
        if os.environ.get('COST'): print('   cost', to, ' '.join('%d:%d' % (key[2], c) for key, c in sorted(((q, c) for q, c in k.cost.items() if q[0] == LEAN[0]), key=lambda z: -z[1])[:22]))
    LEAN[0] = False; json.dump(out, open(path, 'w'), separators=(',', ':')); print('BUILT', id, '; '.join(say), round(sum(len(json.dumps(q)) for w in ('mesh', 'far') for q in out[w].values()) / 1024), 'KB', flush=True)

# ---- small things ----
def stud(at, axis='y', r=0.02, h=0.012, mat='steel', seg=5): return rev([(r, 0), (r * 0.8, h), (0, h)], mat, at, axis, seg, 40)
def studs(k, pts, axis='y', r=0.02, h=0.012, mat='paint', mir=True): k.small(lambda: [stud(p, axis, r, h, mat) for p in pts], mir=mir)
def pad(c, u, v, w, h, up=0.03, slope=0.04, mat='paint', cut=0.0):
    """A raised field with sloping sides on a flat panel: its middle, the directions across and up, its size. Slopes this wide do not flicker from a distance."""
    c, u, v = V(c), V(u).normalized(), V(v).normalized(); n = u.cross(v); q = lambda a, b, z: [c + u * x + v * y + n * z for x, y in ([(-a, -b), (a, -b), (a, b), (-a, b)] if not cut else [(-a + cut, -b), (a - cut, -b), (a, -b + cut), (a, b - cut), (a - cut, b), (-a + cut, b), (-a, b - cut), (-a, -b + cut)])]
    lo, hi = q(w / 2, h / 2, 0), q(w / 2 - slope, h / 2 - slope, up); k = len(lo); return Mesh(lo + hi, [tuple(range(k, 2 * k))] + [(i, (i + 1) % k, (i + 1) % k + k, i + k) for i in range(k)], mat, 20)
def line(a, b, n): a, b = V(a), V(b); return [tuple(a.lerp(b, i / max(1, n - 1))) for i in range(n)]
def grab(a, b, up, r=0.012, mat='steel'):
    """A handle: a rod from a to b that stands off by up."""
    a, b, u = V(a), V(b), V(up); return tube([a, a + u, b + u, b], r, mat, 4, 0.0)
def slats(at, w, l, n, mat='dark', t=0.016, h=0.05, tilt=35, along='z', back='void', frame='paint', fw=0.035):
    """A grille lying flat: a dark hole, slats across it, a frame round it. w across x, l along z."""
    x, y, z = at
    if LEAN[0]: return [box((x, y + h * 0.2, z), (w, h * 0.5, l), mat, 0)]
    out = [box((x, y - 0.012, z), (w, 0.02, l), back, 0)]
    if along == 'z': out += [box((x, y + h * 0.2, z - l / 2 + l * (i + 0.5) / n), (w, t, l / n * 0.86), mat, 0.004, rot=(tilt, 0, 0)) for i in range(n)]
    else: out += [box((x - w / 2 + w * (i + 0.5) / n, y + h * 0.2, z), (w / n * 0.86, t, l), mat, 0.004, rot=(0, 0, tilt)) for i in range(n)]
    for s in (-1, 1): out += [box((x + s * (w / 2 + fw / 2), y + h * 0.3, z), (fw, h, l + fw * 2), frame, 0.008), box((x, y + h * 0.3, z + s * (l / 2 + fw / 2)), (w, h, fw), frame, 0.008)]
    return out
def fan(at, r, blades=9, axis='y', mat='dark', frame='paint', h=0.07, guard=2):
    """A round air intake: a raised ring, blades below, rings of wire over it."""
    if LEAN[0]: return [rev([(r * 1.16, 0), (r * 1.1, h), (r, h * 0.6), (0, h * 0.5)], mat, at, axis, 18, 40, mats=[frame, frame, mat])]
    out = [rev([(r * 1.16, -0.02), (r * 1.16, h * 0.7), (r * 1.1, h), (r, h), (r * 0.96, h * 0.7), (r * 0.96, -0.06)], frame, at, axis, 22, 40, mats=[frame, frame + '*', frame, frame + '*', 'dark']), rev([(0, -0.05), (r, -0.05)], 'void', at, axis, 14)]
    a, u, w = basis(axis_of(axis)); c = V(at)
    for i in range(blades if not LEAN[0] else 0):
        t = TAU * i / blades; d = u * math.cos(t) + w * math.sin(t); e = u * math.cos(t + 0.5) + w * math.sin(t + 0.5); out.append(plate([c + d * r * 0.2 - a * 0.005, c + d * r * 0.94 - a * 0.005, c + e * r * 0.94 - a * 0.04, c + e * r * 0.2 - a * 0.04], 0.008, mat, 0))
    out.append(drum(tuple(c + a * 0.0), r * 0.24, 0.05, 'steel', axis, 12))
    if not LEAN[0]:
        out += [torus(tuple(c + a * (h * 0.8)), r * (j + 1) / (guard + 1), 0.0075, 'steel', axis, 18, 3) for j in range(guard)]
        for i in range(4): t = TAU * (i + 0.5) / 8; d = u * math.cos(t) + w * math.sin(t); out.append(tube([c + d * r + a * h * 0.8, c - d * r + a * h * 0.8], 0.0085, 'steel', 4))
    return out
def hatch(at, r, mat='paint', hinge=(0, 1), h=0.05, seg=20):
    """A round lid on a collar, its hinge toward (x, z), a handle across it."""
    if LEAN[0]: return [rev([(r * 1.12, 0), (r, h * 1.3), (0, h * 1.6)], mat, at, 'y', 16, 40)]
    x, y, z = at; hx, hz = hinge; out = [rev([(r * 1.14, 0), (r * 1.14, h * 0.5), (r * 1.06, h * 0.7), (r * 1.02, h * 0.7)], mat, at, 'y', seg, 40), rev([(r, h * 0.4), (r, h * 1.1), (r * 0.9, h * 1.5), (0, h * 1.7)], mat, at, 'y', seg, 40, mats=[mat, mat + '*', mat])]
    if not LEAN[0]: out += [box((x + hx * r * 1.05, y + h, z + hz * r * 1.05), (0.05 + abs(hz) * 0.16, 0.07, 0.05 + abs(hx) * 0.16), 'steel', 0.012), grab((x - 0.09 * hz - hx * r * 0.45, y + h * 1.5, z + 0.09 * hx - hz * r * 0.45), (x + 0.09 * hz - hx * r * 0.45, y + h * 1.5, z - 0.09 * hx - hz * r * 0.45), (0, 0.04, 0), 0.01)]
    return out
def eye(at, w=0.13, h=0.09, d=0.09, yaw=0, mat='dark', lens='glass'):
    """A little block with a window in it."""
    return (box((0, h / 2, 0), (w, h, d), mat, 0.012, top=(0.92, 0.8)) + box((0, h * 0.55, d / 2 - 0.002), (w * 0.76, h * 0.5, 0.012), lens, 0)).rot('y', yaw).move(*at)
def can(at, yaw=0, mat='cloth2'):
    """A fuel can: a flat box with a cross pressed into it, three handles and a cap."""
    out = box((0, 0.22, 0), (0.17, 0.42, 0.34), mat, 0.03, seg=1)
    if not LEAN[0]:
        for s in (-1, 1): out = out + tube([(s * 0.084, 0.07, -0.12), (s * 0.084, 0.37, 0.12)], 0.011, mat, 4) + tube([(s * 0.084, 0.37, -0.12), (s * 0.084, 0.07, 0.12)], 0.011, mat, 4)
        out = out + grab((0, 0.42, -0.1), (0, 0.42, 0.06), (0, 0.055, 0), 0.012, mat) + drum((0, 0.445, 0.12), 0.035, 0.04, 'dark', 'y', 8)
    return out.rot('y', yaw).move(*at)
def roll(at, r, l, axis='x', mat='cloth', straps=2, strap='dark'):
    """Something rolled up in canvas, tied with straps."""
    out = drum((0, 0, 0), r, l, mat, 'x', 10, r * 0.25, worn=False)
    if not LEAN[0]:
        out = out + sum((rev([(r * 0.8, -0.018), (r * 1.05, -0.018), (r * 1.05, 0.018), (r * 0.8, 0.018)], strap, (l * ((i + 0.5) / straps - 0.5), 0, 0), 'x', 10, 40) for i in range(1, straps)), rev([(r * 0.8, -0.018), (r * 1.05, -0.018), (r * 1.05, 0.018), (r * 0.8, 0.018)], strap, (l * (0.5 / straps - 0.5), 0, 0), 'x', 10, 40))
        out = out + rev([(0, 0), (r * 0.42, 0.004), (r * 0.5, -0.01)], strap, (l / 2 + 0.002, 0, 0), 'x', 10)
    return (out if axis == 'x' else out.rot('y', 90)).move(*at)
def chest(at, s, mat='paint', lid=True, latches=2, yaw=0):
    """A stowage box: a body, a lid with a lip, latches at the front (toward +z)."""
    w, h, d = s; out = box((0, h * 0.42, 0), (w, h * 0.84, d), mat, 0.014) + box((0, h * 0.92, 0), (w + 0.02, h * 0.16, d + 0.02), mat, 0.016)
    if not LEAN[0]:
        for i in range(latches): x = w * ((i + 0.5) / latches - 0.5) * 0.8; out = out + box((x, h * 0.78, d / 2 + 0.012), (0.035, 0.09, 0.014), 'steel', 0.004)
    return out.rot('y', yaw).move(*at)
def hook(at, s=1.0, mat='steel'): x, y, z = at; return torus((x, y, z), 0.065 * s, 0.019 * s, mat, 'x', 12, 5)
def whip(at, h, lean_=0.0, mat='wire'):
    """An aerial on a spring."""
    x, y, z = at; out = [drum((x, y + 0.03, z), 0.04, 0.06, 'dark', 'y', 10)]
    if not LEAN[0]: out += [drum((x, y + 0.10, z), 0.018, 0.09, 'steel', 'y', 6, 0.0)]
    return out + [tube([(x, y + 0.06, z), (x, y + h * 0.5, z - lean_ * 0.3), (x, y + h, z - lean_)], 0.0095, mat, 3, 0, False, 0.004)]
LIFT = [0.003]  # how far signs and numbers lie above what they are put on
SEG = {'0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc', '5': 'afgcd', '6': 'afgedc', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg', '-': 'g', 'E': 'afged', 'A': 'abcefg', 'C': 'afed', 'F': 'afge', 'L': 'fed', 'P': 'abfge', 'U': 'bcdef', 'H': 'bcefg'}
def digits(text, at, h, u, v, mat='mark', t=0.16, gap=0.24):
    """Numbers as a stencil cut from bars. at: the middle; u, v: the directions across and up; they lie just above whatever they are put on."""
    u, v = V(u).normalized(), V(v).normalized(); n = u.cross(v); w = h * 0.52; b = h * t; W = []; at = V(at); m = len(text); x0 = -(m * w + (m - 1) * h * gap) / 2; g = b * 0.22
    bar = lambda ax, ay, bx, by: [(ax, ay), (bx, by)]
    for i, ch in enumerate(text):
        x = x0 + i * (w + h * gap)
        for s in SEG.get(ch, ''):
            if s in 'agd': y = {'a': h - b, 'g': h / 2 - b / 2, 'd': 0}[s]; P = [(x + b * 0.9, y), (x + w - b * 0.9, y), (x + w - b * 0.35, y + b / 2), (x + w - b * 0.9, y + b), (x + b * 0.9, y + b), (x + b * 0.35, y + b / 2)] if s == 'g' else ([(x + b + g, y), (x + w - b - g, y), (x + w - g, y + b), (x + g, y + b)] if s == 'a' else [(x + g, y), (x + w - g, y), (x + w - b - g, y + b), (x + b + g, y + b)])
            else:
                top = s in 'bf'; right = s in 'bc'; y0, y1 = (h / 2, h) if top else (0, h / 2); a, c = (x + w - b, x + w) if right else (x, x + b)
                P = [(a, y0 + b * 0.55 + g * 0.5), (c, y0 + b * 0.2 + g * 0.5), (c, y1 - g), (a, y1 - b - g)] if top and right else [(a, y0 + b * 0.2 + g * 0.5), (c, y0 + b * 0.55 + g * 0.5), (c, y1 - b - g), (a, y1 - g)] if top else [(a, y0 + b + g), (c, y0 + g), (c, y1 - b * 0.2 - g * 0.5), (a, y1 - b * 0.55 - g * 0.5)] if right else [(a, y0 + g), (c, y0 + b + g), (c, y1 - b * 0.55 - g * 0.5), (a, y1 - b * 0.2 - g * 0.5)]
            W.append([at + u * p[0] + v * (p[1] - h / 2) + n * LIFT[0] for p in P])
    v2, f = [], []
    for P in W: f.append(tuple(range(len(v2), len(v2) + len(P)))); v2 += P
    return Mesh(v2, f, mat, 20, None, False)
def arrow(at, s, u, v, mat='mark2'):
    """The academy's sign: a vector, an arrow over a bar."""
    u, v = V(u).normalized(), V(v).normalized(); n = u.cross(v); at = V(at); P = [[(0, 0.5), (-0.42, -0.2), (-0.24, -0.28), (0, 0.12)], [(0, 0.5), (0, 0.12), (0.24, -0.28), (0.42, -0.2)], [(-0.42, -0.36), (0.42, -0.36), (0.42, -0.5), (-0.42, -0.5)]]; vs, f = [], []
    for q in P[:2] + [P[2][::-1]]: f.append(tuple(range(len(vs), len(vs) + 4))); vs += [at + u * a * s + v * b * s + n * LIFT[0] for a, b in q]
    return Mesh(vs, f, mat, 20, None, False)
def null(at, s, u, v, mat='foeglow'):
    """NULL's sign: a nought struck through."""
    u, v = V(u).normalized(), V(v).normalized(); n = u.cross(v); at = V(at); vs, f = [], []; m = 16
    for i in range(m):
        for r in (0.5, 0.36): t = TAU * i / m; vs.append(at + (u * math.sin(t) * 0.72 + v * math.cos(t)) * r * s + n * LIFT[0])
    for i in range(m): a, b = i * 2, ((i + 1) % m) * 2; f.append((a, a + 1, b + 1, b))
    k = len(vs); vs += [at + (u * a + v * b) * s + n * LIFT[0] * 1.17 for a, b in [(-0.36, -0.52), (-0.28, -0.56), (0.36, 0.52), (0.28, 0.56)]]; f.append((k, k + 1, k + 2, k + 3)); return Mesh(vs, f, mat, 20, None, False)
def turned(ms, u, v):
    """Flat shapes are seen from one side only: turn them round when they look the wrong way."""
    n = V(u).cross(V(v)); return Mesh(ms.v, [q[::-1] if newell([ms.v[i] for i in q]).dot(n) < 0 else q for q in ms.f], ms.m, ms.ang, None, False)
def sign(fn, text_or_at, *a, **k): ms = fn(text_or_at, *a, **k); return ms
def shell(rows, mat='paint', bev=0.02, ang=40, deg=14, n=None):
    """A hull folded from rows of (z, half section), like fold(), kept sharp in the light make."""
    ms, _ = _loft(rows, mat); ms.ang = ang if not LEAN[0] else 20; return bevel(ms, bev, 1, deg, ang)
def ngon(n, r, y=0.0, sx=1.0, sy=1.0, a0=0.0): return [(r * sx * math.cos(TAU * i / n + a0), y + r * sy * math.sin(TAU * i / n + a0)) for i in range(n)]

# ---- aircraft and hulls ----
def oval(w, h, y=0.0, n=7, p=2.2, flat_=1.0):
    """Half a rounded cross-section, from the middle of the belly out and up to the middle of the back. p: 2 is an ellipse, more is boxier; flat_: how much less deep the lower half is."""
    n = max(4, n - 2) if LEAN[0] else n; out = []
    for i in range(n):
        t = -math.pi / 2 + math.pi * i / (n - 1); c, s = max(0.0, math.cos(t)), math.sin(t); out.append((w * c ** (2 / p) if 0 < i < n - 1 else 0.0, y + h * math.copysign(abs(s) ** (2 / p), s) * (flat_ if s < 0 else 1)))
    return out
def hull_(rows, mat='paint', ang=50, by=None):
    """A smooth body over rows of (z, half section). by: a function of the middle of a face that names its material."""
    ms, _ = _loft(rows, mat); ms.ang = ang if not LEAN[0] else 60
    if by: ms.m = [by(sum((ms.v[i] for i in q), V((0, 0, 0))) / len(q)) or mat for q in ms.f]
    return ms
def foil(secs, mat='paint', up=(0, 1, 0), edge=True, tail=None, prof=None):
    """A wing or a fin through sections (its leading edge (x, y, z), chord running back along -z, thickness along up). Its leading edge is worn; tail names the material of the rearmost band."""
    pr = [(0, 0), (0.025, 0.3), (0.14, 0.48), (0.42, 0.5), (0.78, 0.26), (1, 0.03)] if not LEAN[0] else [(0, 0), (0.25, 0.5), (0.78, 0.26), (1, 0.03)]; pr = prof or pr
    ring = pr + [(a, -b) for a, b in pr[:0:-1]]; k = len(ring); v, f, m = [], [], []; u = V(up).normalized()
    for p, c, t in secs: v += [V(p) + V((0, 0, -c * a)) + u * (t * b) for a, b in ring]
    h = len(pr) - 1
    for i in range(len(secs) - 1):
        for j in range(k):
            q = (i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j); band = j if j < h else (k - 1 - j if j > h else h); f.append(q); m.append(mat + '*' if edge and band == 0 else (tail if tail and h - 1 <= band <= h and j != h else mat))
    f += [tuple(range(k))[::-1], tuple(range((len(secs) - 1) * k, len(secs) * k))]; m += [mat, mat]; ms = Mesh(v, f, m, 42); c = sum(ms.v, V((0, 0, 0))) / len(ms.v); s = 0.0
    for q in ms.f: a = sum((ms.v[i] for i in q), V((0, 0, 0))) / len(q); s += (a - c).dot(newell([ms.v[i] for i in q]))
    if s < 0: ms.f = [q[::-1] for q in ms.f]
    return ms
def half_box(w, h, c=0.05, y=0.0): return [(0, y - h), (w - c, y - h), (w, y - h + c), (w, y + h - c), (w - c, y + h), (0, y + h)]
def nozzle(at, r, z0, z1, petals=12, back='heat'):
    """A jet pipe pointing back: from z0 at the body to its lip at z1, its petals, a dark throat."""
    x, y = at; L = z0 - z1; out = [rev([(r * 1.32, z0), (r * 1.34, z0 - L * 0.2), (r * 1.22, z0 - L * 0.62), (r * 1.06, z1), (r * 0.98, z1), (r * 0.96, z1 + L * 0.35), (r * 0.8, z0 - L * 0.1), (0, z0 - L * 0.1)], back, (x, y, 0), 'z', 20 if not LEAN[0] else 20, 34, mats=[back, back, back, 'steel*', 'dark', 'void', 'void'])]
    if not LEAN[0]:
        for i in range(petals): t = TAU * (i + 0.5) / petals; c, s = math.cos(t), math.sin(t); out.append(tube([(x + c * r * 1.355, y + s * r * 1.355, z0 - L * 0.2), (x + c * r * 1.235, y + s * r * 1.235, z0 - L * 0.62), (x + c * r * 1.07, y + s * r * 1.07, z1 + 0.01)], 0.014, 'steel', 3))
        out.append(rev([(r * 1.36, z0 - 0.02), (r * 1.40, z0 - 0.05), (r * 1.40, z0 - 0.12), (r * 1.34, z0 - 0.15)], 'dark', (x, y, 0), 'z', 20, 40))
    return out
def wheel(at, r, w, face=1):
    """A tyre with its rim, lying across x."""
    x, y, z = at; out = [rev([(r * 0.62, -w / 2), (r * 0.9, -w / 2), (r, -w * 0.3), (r, w * 0.3), (r * 0.9, w / 2), (r * 0.62, w / 2)], 'rubber', at, 'x', 18, 40), rev([(0, w * 0.30), (r * 0.2, w * 0.36), (r * 0.26, w * 0.2), (r * 0.55, w * 0.24), (r * 0.62, w * 0.46)], 'paint2', at, 'x', 14, 34, mats=['steel', 'steel', 'paint2', 'steel'])]
    out.append(rev([(0, -w * 0.4), (r * 0.62, -w * 0.4)], 'dark', at, 'x', 12)); return out
def blades(n, r, chord, r0=0.12, th=0.035, twist=(38, 12), mat='poly', tip='amber', hub=None, axis_up=True):
    """The blades of a fan or a propeller about the y axis, twisted from the root to the tip."""
    out = []
    for i in range(n):
        a = TAU * i / n; d = V((math.cos(a), 0, -math.sin(a))); s = V((-math.sin(a), 0, -math.cos(a))); v, f, m = [], [], []; K = [(0.0, 0.55), (0.25, 0.95), (0.6, 1.0), (0.88, 0.86), (1.0, 0.5)] if not LEAN[0] else [(0.0, 0.7), (1.0, 0.8)]
        for t, w in K:
            q = math.radians(twist[0] + (twist[1] - twist[0]) * t); c = chord * w; o = d * (r0 + (r - r0) * t); e = s * math.cos(q) + V((0, 1, 0)) * math.sin(q); g = e.cross(d).normalized(); h = th * (1.2 - 0.7 * t); v += [o + e * c * 0.5, o + g * h * 0.5 + e * c * 0.12, o - e * c * 0.5, o - g * h * 0.5 + e * c * 0.12]
        for j in range(len(K) - 1):
            for k in range(4): f.append((j * 4 + k, j * 4 + (k + 1) % 4, j * 4 + 4 + (k + 1) % 4, j * 4 + 4 + k)); m.append(tip if tip and j == len(K) - 2 and not LEAN[0] else mat)
        f += [(3, 2, 1, 0), tuple(range(len(K) * 4 - 4, len(K) * 4))]; m += [mat, tip or mat]; ms = Mesh(v, f, m, 30); c = sum(ms.v, V((0, 0, 0))) / len(ms.v)
        if sum((sum((ms.v[k] for k in q), V((0, 0, 0))) / len(q) - c).dot(newell([ms.v[k] for k in q])) for q in ms.f) < 0: ms.f = [q[::-1] for q in ms.f]
        out.append(ms)
    return out
