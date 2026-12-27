# PROTOTYPE - NOT FOR PRODUCTION
# Question: Is learning five very different vehicles through graded exams in one big neon world, then fighting on foot, fun for a whole rank?
# Date: 2026-12-26
# The modelling toolkit of OVERCLOCK GP (overclock-gp/blender/carlib.py), unchanged below this line: warlib.py builds on it.
# Lofted and folded shells, real cuts, trim that is laid onto the bodywork, baked occlusion.
# The frame is the game's: y up, z forward, x to the car's right, metres, the road at y = 0.
import random, bpy, math, json, base64, sys
import numpy as np
from mathutils import Vector, Matrix, geometry
from mathutils.bvhtree import BVHTree
from mathutils.interpolate import poly_3d_calc
V = Vector
TAU = math.tau
# Everything but paint and glass is drawn by one material; each point carries the number of its colour here.
SLOTS = ['carbon', 'dark', 'chrome', 'alloy', 'gold', 'rubber', 'glow', 'tail', 'head', 'seat', 'heat', 'trim', 'steel', 'white', 'amber', 'screen',
         'helmet', 'visor', 'suit', 'strap', 'glove', 'grip', 'stripe', 'disc', 'glass', 'void', 'hazard', 'copper']
GROUPS = ['paint', 'kit', 'canopy']
def group(m): return m if m in ('paint', 'canopy') else 'kit'

# ================================================================ a mesh, and the few things done to it
class Mesh:
    """Points, faces, a material name per face. ang: faces meeting at less than this many degrees shade as one."""
    def __init__(s, v, f, m, ang=50, cn=None, occ=True):
        s.v = [V(p) for p in v]; s.f = [tuple(q) for q in f]; s.m = [m] * len(s.f) if isinstance(m, str) else list(m); s.ang = ang; s.cn = cn; s.occ = occ
    def copy(s): return Mesh([p.copy() for p in s.v], s.f, s.m, s.ang, s.cn, s.occ)
    def tf(s, M):
        N = M.to_3x3().inverted().transposed(); fl = M.determinant() < 0
        cn = None if s.cn is None else [[(N @ n).normalized() for n in (r[::-1] if fl else r)] for r in s.cn]
        return Mesh([M @ p for p in s.v], [q[::-1] if fl else q for q in s.f], s.m, s.ang, cn, s.occ)
    def move(s, x=0, y=0, z=0): return s.tf(Matrix.Translation(V((x, y, z))))
    def rot(s, axis, deg, at=(0, 0, 0)): T = Matrix.Translation(V(at)); return s.tf(T @ Matrix.Rotation(math.radians(deg), 4, axis.upper()) @ T.inverted())
    def scale(s, x=1, y=1, z=1, at=(0, 0, 0)): T = Matrix.Translation(V(at)); return s.tf(T @ Matrix.Diagonal(V((x, y, z, 1))) @ T.inverted())
    def mir(s): return s.tf(Matrix.Diagonal(V((-1, 1, 1, 1))))
    def mat(s, m): r = s.copy(); r.m = [m] * len(r.f); return r
    def __add__(s, o):
        n = len(s.v); cn = None if s.cn is None and o.cn is None else corner_normals(s) + corner_normals(o)
        return Mesh(s.v + o.v, s.f + [tuple(i + n for i in q) for q in o.f], s.m + o.m, s.ang, cn, s.occ and o.occ)

def newell(P):
    n = V((0, 0, 0))
    for i in range(len(P)): a, b = P[i], P[(i + 1) % len(P)]; n += V(((a.y - b.y) * (a.z + b.z), (a.z - b.z) * (a.x + b.x), (a.x - b.x) * (a.y + b.y)))
    return n

def corner_normals(ms, key=None):
    """A normal per face corner: neighbours within ms.ang weighted by area, so a big flat panel stays flat and its bevel rolls over."""
    if ms.cn is not None: return ms.cn
    fn, fa = [], []
    for q in ms.f:
        n = newell([ms.v[i] for i in q]); L = n.length; fn.append(n / L if L > 1e-12 else V((0, 1, 0))); fa.append(L)
    vf = [[] for _ in ms.v]
    for i, q in enumerate(ms.f):
        for a in q: vf[a].append(i)
    c = math.cos(math.radians(ms.ang)); out = []
    for i, q in enumerate(ms.f):
        row = []
        for a in q:
            s = V((0, 0, 0))
            for j in vf[a]:
                if fn[i].dot(fn[j]) >= c and (key is None or key[i] == key[j]): s += fn[j] * fa[j]
            row.append(s.normalized() if s.length > 1e-12 else fn[i])
        out.append(row)
    return out

def triangulate(ms):
    """[(face, (corner, corner, corner))]: which corners of which face make each triangle."""
    out = []
    for i, q in enumerate(ms.f):
        if len(q) == 3: out.append((i, (0, 1, 2))); continue
        P = [ms.v[a] for a in q]
        if len(q) == 4:
            n = newell(P); ok = all((P[(k + 1) % 4] - P[k]).cross(P[(k + 2) % 4] - P[(k + 1) % 4]).dot(n) > 0 for k in range(4))
            if ok:
                if (P[0] - P[2]).length <= (P[1] - P[3]).length: out += [(i, (0, 1, 2)), (i, (0, 2, 3))]
                else: out += [(i, (0, 1, 3)), (i, (1, 2, 3))]
                continue
        n = newell(P)
        for t in geometry.tessellate_polygon([P]):
            a, b, c = t; w = (P[b] - P[a]).cross(P[c] - P[a])
            if w.length < 1e-12: continue
            out.append((i, (a, b, c) if w.dot(n) > 0 else (a, c, b)))
    return out

class Surf:
    """A finished surface that can be asked for its nearest point or what a ray meets, with smooth normals."""
    def __init__(s, *ms):
        s.v, s.t, s.n = [], [], []
        for m in ms:
            b = len(s.v); s.v += [tuple(p) for p in m.v]; cn = corner_normals(m)
            for i, t in triangulate(m): s.t.append(tuple(m.f[i][k] + b for k in t)); s.n.append([cn[i][k] for k in t])
        s.b = BVHTree.FromPolygons(s.v, s.t)
    def normal(s, i, p):
        w = poly_3d_calc([V(s.v[a]) for a in s.t[i]], p); n = sum((k * q for k, q in zip(w, s.n[i])), V((0, 0, 0)))
        return n.normalized() if n.length > 1e-9 else s.n[i][0].copy()
    def ray(s, o, d):
        p, n, i, _ = s.b.ray_cast(V(o), V(d)); return (None, None) if p is None else (p, s.normal(i, p))

# ================================================================ Blender's own tools, one call each
def _to(ms, crease=None):
    me = bpy.data.meshes.new('m'); me.from_pydata([tuple(p) for p in ms.v], [], ms.f); names = list(dict.fromkeys(ms.m))
    for n in names: me.materials.append(bpy.data.materials.get(n) or bpy.data.materials.new(n))
    me.polygons.foreach_set('material_index', [names.index(q) for q in ms.m]); me.update(calc_edges=True)
    if crease:
        at = me.attributes.new('crease_edge', 'FLOAT', 'EDGE')
        for e in me.edges: at.data[e.index].value = crease.get(tuple(sorted(e.vertices)), 0.0)
    ob = bpy.data.objects.new('m', me); bpy.context.collection.objects.link(ob); return ob
def _from(ob, ang):
    bpy.context.view_layer.update(); ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); me = ev.to_mesh()
    names = [m.name if m else 'dark' for m in me.materials] or ['dark']
    r = Mesh([p.co.copy() for p in me.vertices], [tuple(p.vertices) for p in me.polygons], [names[min(p.material_index, len(names) - 1)] for p in me.polygons], ang); ev.to_mesh_clear(); return r
def _kill(*obs):
    for o in obs: me = o.data; bpy.data.objects.remove(o); bpy.data.meshes.remove(me)
def bevel(ms, w, seg=1, deg=26, ang=None):
    if w <= 0: return ms
    ob = _to(ms); m = ob.modifiers.new('b', 'BEVEL'); m.width = w; m.segments = seg; m.limit_method = 'ANGLE'; m.angle_limit = math.radians(deg); m.use_clamp_overlap = True
    r = _from(ob, ang or ms.ang); _kill(ob); return r
def subsurf(ms, lv, crease=None, ang=42):
    ob = _to(ms, crease); m = ob.modifiers.new('s', 'SUBSURF'); m.levels = lv; m.render_levels = lv; r = _from(ob, ang); _kill(ob); return r
def cut(ms, *tools):
    """Take the tools out of a body. The skin keeps the shading it had before the cut; the walls take the tool's material."""
    ref = Surf(ms); ob = _to(ms); obs = []
    for t in tools:
        q = t.copy(); q.m = ['cut|' + k for k in t.m]; o = _to(q); obs.append(o)
        m = ob.modifiers.new('c', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.solver = 'EXACT'; m.object = o; m.material_mode = 'TRANSFER'
    r = _from(ob, ms.ang); _kill(ob, *obs); wall = [k.startswith('cut|') for k in r.m]; own = corner_normals(Mesh(r.v, r.f, r.m, 40), wall); cn = []
    for i, q in enumerate(r.f):
        if wall[i]: cn.append(own[i]); continue
        c = sum((r.v[a] for a in q), V((0, 0, 0))) / len(q); fn = newell([r.v[a] for a in q]); row = []
        for a in q:
            p = r.v[a]; _, _, k, _ = ref.b.find_nearest(p.lerp(c, 0.04)); nn = ref.normal(k, p) if k is not None else own[i][len(row)]; row.append(-nn if nn.dot(fn) < 0 else nn)
        cn.append(row)
    return Mesh(r.v, r.f, [k[4:] if k.startswith('cut|') else k for k in r.m], ms.ang, cn)

# ================================================================ shells: sections along the car, joined
def _rings(secs):
    v, rings = [], []
    for z, half in secs:
        R = [(p[0], p[1], z + (p[2] if len(p) > 2 else 0)) for p in half]; L = [(-x, y, w) for x, y, w in R[::-1] if x > 1e-6]
        ring = []
        for p in R + L: ring.append(len(v)); v.append(p)
        rings.append(ring)
    return v, rings
def _loft(secs, mat):
    secs = sorted(secs, key=lambda q: q[0]); v, R = _rings(secs); n = len(R[0]); f = []
    for a, b in zip(R, R[1:]): f += [(a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]) for i in range(n)]
    f.append(tuple(R[0][::-1])); f.append(tuple(R[-1])); ms = Mesh(v, f, mat)
    c = sum(ms.v, V((0, 0, 0))) / len(ms.v); s = sum((sum((ms.v[i] for i in q), V((0, 0, 0))) / len(q) - c).dot(newell([ms.v[i] for i in q])) for q in f)
    if s < 0: ms.f = [q[::-1] for q in ms.f]
    return ms, R
def fold(secs, mat='paint', bev=0.028, seg=1, ang=50, deg=16):
    """A shell folded from flat panels. secs: [(z, half section)], the half section from the middle of the floor out and up to the middle of the roof as (x, y) or (x, y, dz)."""
    ms, _ = _loft(secs, mat); ms.ang = ang; return bevel(ms, bev, seg, deg, ang)
def cage(secs, mat='paint', lv=2, rows=None, ends=(0.0, 0.0), ang=42):
    """A smooth shell. rows: {index in the half section: sharpness 0-1} for lines that stay crisp along the car."""
    ms, R = _loft(secs, mat); n = len(R[0]); cr = {}; h = len(sorted(secs, key=lambda q: q[0])[0][1])
    for i, s in (rows or {}).items():
        for a, b in zip(R, R[1:]):
            for k in {i, (n - (i if sorted(secs, key=lambda q: q[0])[0][1][0][0] <= 1e-6 else i + 1)) % n}: cr[tuple(sorted((a[k], b[k])))] = s
    for ring, s in ((R[0], ends[0]), (R[-1], ends[1])):
        if s:
            for i in range(n): cr[tuple(sorted((ring[i], ring[(i + 1) % n])))] = s
    return subsurf(ms, lv, cr, ang)

# ================================================================ solids
def box(c, s, mat, bev=0.014, rot=None, top=(1, 1), seg=1, ang=50):
    """A block: centre, size, chamfer; top: how much the upper face shrinks in x and z; rot: degrees about x, y, z."""
    hx, hy, hz = s[0] / 2, s[1] / 2, s[2] / 2; tx, tz = top
    v = [(-hx, -hy, -hz), (hx, -hy, -hz), (hx, hy, -hz), (-hx, hy, -hz), (-hx, -hy, hz), (hx, -hy, hz), (hx, hy, hz), (-hx, hy, hz)]
    v = [(x * (tx if y > 0 else 1), y, z * (tz if y > 0 else 1)) for x, y, z in v]
    ms = Mesh(v, [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (2, 3, 7, 6), (1, 2, 6, 5), (0, 4, 7, 3)], mat, ang)
    ms = bevel(ms, min(bev, min(s) * 0.32), seg, 30, ang)
    if rot:
        for ax, d in zip('xyz', rot):
            if d: ms = ms.rot(ax, d)
    return ms.move(*c)
def plate(pts, t, mat, bev=0.006, ang=50):
    """A flat outline in space given a thickness, half to each side."""
    P = [V(p) for p in pts]; n = newell(P).normalized(); k = len(P)
    v = [p + n * t / 2 for p in P] + [p - n * t / 2 for p in P]; f = [tuple(range(k)), tuple(range(2 * k - 1, k - 1, -1))] + [((i + 1) % k, i, i + k, (i + 1) % k + k) for i in range(k)]
    return bevel(Mesh(v, f, mat, ang), min(bev, t * 0.35), 1, 40, ang)
def side(pts, x, t, mat, bev=0.006): return plate([(x, y, z) for z, y in pts], t, mat, bev)       # an outline seen from the side, (z, y)
def flat(pts, y, t, mat, bev=0.006): return plate([(x, y, z) for x, z in pts], t, mat, bev)       # seen from above, (x, z)
def face(pts, z, t, mat, bev=0.006): return plate([(x, y, z) for x, y in pts], t, mat, bev)       # seen from the front, (x, y)
def both(pts): return list(pts) + [(-p[0],) + tuple(p[1:]) for p in pts[::-1] if abs(p[0]) > 1e-6]  # half an outline and its mirror
def basis(ax):
    a = V(ax).normalized(); u = a.cross(V((0, 1, 0)) if abs(a.y) < 0.95 else V((0, 0, 1))).normalized(); return a, u, a.cross(u)
AX = {'x': (1, 0, 0), 'y': (0, 1, 0), 'z': (0, 0, 1), '-x': (-1, 0, 0), '-y': (0, -1, 0), '-z': (0, 0, -1)}
def axis_of(a): return AX[a] if isinstance(a, str) else tuple(a)
def rev(prof, mat, at=(0, 0, 0), axis='y', seg=20, ang=38, a0=0, a1=360, phase=0.0, mats=None):
    """Turn a profile [(radius, height)] about an axis. mats: a material per band of the profile. A closed profile may run either way; an open one shows
    the side on its right when it climbs, and Car.pack turns it round if only its back can be seen."""
    shut = prof[0] == prof[-1] or (prof[0][0] < 1e-6 and prof[-1][0] < 1e-6)
    if shut and sum((r * r + r * q + q * q) * (k - h) for (r, h), (q, k) in zip(prof, prof[1:])) < 0: prof = prof[::-1]; mats = mats and list(mats)[::-1]
    a, u, w = basis(axis_of(axis)); at = V(at); full = abs(a1 - a0) >= 359.9; n = seg if full else seg + 1; v, idx, f, m = [], [], [], []
    for r, h in prof:
        if r < 1e-6: v.append(at + a * h); idx.append([len(v) - 1] * n); continue
        row = []
        for k in range(n):
            t = math.radians(a0 + (a1 - a0) * (k + phase) / seg); v.append(at + a * h + (u * math.cos(t) + w * math.sin(t)) * r); row.append(len(v) - 1)
        idx.append(row)
    for j in range(len(prof) - 1):
        for k in range(seg):
            k2 = (k + 1) % n; q = [idx[j][k], idx[j][k2], idx[j + 1][k2], idx[j + 1][k]]; q = [x for i, x in enumerate(q) if x != q[i - 1]]
            if len(q) > 2: f.append(tuple(q)); m.append(mats[j] if mats else mat)
    return Mesh(v, f, m, ang)
def drum(c, r, h, mat, axis='y', seg=18, bev=0.012, r2=None):
    """A capped cylinder with eased rims."""
    r2 = r if r2 is None else r2; b = min(bev, h * 0.3, r * 0.4, r2 * 0.4 if r2 > 0 else 9)
    return rev([(0, -h / 2), (max(r - b, 0), -h / 2), (r, -h / 2 + b), (r2, h / 2 - b), (max(r2 - b, 0), h / 2), (0, h / 2)], mat, c, axis, seg, 50)
def ball(c, r, mat, seg=20, rings=10, lo=-90, hi=90):
    """An ellipsoid, or the part of one between two latitudes."""
    r = (r, r, r) if not hasattr(r, '__len__') else r; pr = [(math.cos(math.radians(lo + (hi - lo) * i / rings)), math.sin(math.radians(lo + (hi - lo) * i / rings))) for i in range(rings + 1)]
    return rev([(max(a, 0) if a > 1e-4 else 0, b) for a, b in pr], mat, (0, 0, 0), 'y', seg, 60).scale(*r).move(*c)
def torus(c, R, r, mat, axis='y', seg=36, sides=8, a0=0, a1=360, flat_=1.0):
    a, u, w = basis(axis_of(axis)); c = V(c); full = abs(a1 - a0) >= 359.9; n = seg if full else seg + 1; v, f = [], []
    for i in range(n):
        t = math.radians(a0 + (a1 - a0) * i / seg); d = u * math.cos(t) + w * math.sin(t)
        for j in range(sides): b = TAU * j / sides; v.append(c + d * (R + r * math.cos(b)) + a * (r * flat_ * math.sin(b)))
    for i in range(seg):
        for j in range(sides): p, q = i * sides, ((i + 1) % n) * sides; f.append((p + j, q + j, q + (j + 1) % sides, p + (j + 1) % sides))
    if not full: f += [tuple(range(sides)), tuple(range((n - 1) * sides + sides - 1, (n - 1) * sides - 1, -1))]
    return Mesh(v, f, mat, 60)
def smooth(path, k=4, closed=False):
    """A curve through the points."""
    P = [V(p) for p in path]; n = len(P); out = []
    for i in range(n if closed else n - 1):
        a, b, c, d = (P[(i - 1) % n], P[i], P[(i + 1) % n], P[(i + 2) % n]) if closed else (P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, n - 1)])
        for j in range(k): t = j / k; out.append(0.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    if not closed: out.append(P[-1])
    return out
def fillet(path, r, k=3):
    """Round the corners of a bent tube."""
    P = [V(p) for p in path]; out = [P[0]]
    for a, b, c in zip(P, P[1:], P[2:]):
        d0, d1 = a - b, c - b; q = min(r, d0.length * 0.45, d1.length * 0.45); p0, p1 = b + d0.normalized() * q, b + d1.normalized() * q
        for j in range(k + 1): t = j / k; out.append(p0 * (1 - t) ** 2 + b * 2 * t * (1 - t) + p1 * t * t)
    return out + [P[-1]]
def tube(path, r, mat='chrome', seg=8, fil=0, closed=False, r2=None, sq=None):
    """A pipe along a path. r2: its radius at the far end; sq: (width, height) makes it a flat bar instead."""
    P = fillet(path, fil) if fil else [V(p) for p in path]; n = len(P); v, f = [], []; N = None
    T = [((P[(i + 1) % n] - P[i - 1]) if closed else (P[min(i + 1, n - 1)] - P[max(i - 1, 0)])).normalized() for i in range(n)]
    cs = [(math.cos(TAU * j / seg), math.sin(TAU * j / seg)) for j in range(seg)] if not sq else [(-sq[0] / 2, -sq[1] / 2), (sq[0] / 2, -sq[1] / 2), (sq[0] / 2, sq[1] / 2), (-sq[0] / 2, sq[1] / 2)]; seg = len(cs)
    for i in range(n):
        t = T[i]
        if N is None: N = (V((0, 1, 0)) if abs(t.y) < 0.9 else V((0, 0, 1)))
        N = (N - t * N.dot(t)).normalized(); B = t.cross(N); q = 1 if sq else r + ((r2 if r2 is not None else r) - r) * i / max(1, n - 1)
        for x, y in cs: v.append(P[i] + (B * x + N * y) * q)
    for i in range(n if closed else n - 1):
        for j in range(seg): a, b = i * seg, ((i + 1) % n) * seg; f.append((a + j, b + j, b + (j + 1) % seg, a + (j + 1) % seg))
    if not closed: f += [tuple(range(seg)), tuple(range(n * seg - 1, (n - 1) * seg - 1, -1))]
    ms = Mesh(v, f, mat, 40 if sq else 62); return bevel(ms, min(sq) * 0.2, 1, 60, 50) if sq and min(sq) > 0.03 else ms
def limb(path, radii, mat, seg=10, k=4, squash=1.0, mats=None, tip=True):
    """A tapering, bending arm: a neck, a tail, a leg. radii: one per point of the path; squash: its height against its width."""
    P = smooth(path, k); n = len(P); m = len(path) - 1; v, f, mt = [], [], []; N = None; rr = []
    for i in range(n): u = i / (n - 1) * m; j = min(int(u), m - 1); rr.append(radii[j] + (radii[j + 1] - radii[j]) * (u - j))
    for i in range(n):
        t = (P[min(i + 1, n - 1)] - P[max(i - 1, 0)]).normalized()
        if N is None: N = V((0, 1, 0)) if abs(t.y) < 0.9 else V((0, 0, 1))
        N = (N - t * N.dot(t)).normalized(); B = t.cross(N)
        for j in range(seg): a = TAU * j / seg; v.append(P[i] + (B * math.cos(a) + N * math.sin(a) * squash) * rr[i])
    for i in range(n - 1):
        for j in range(seg): a, b = i * seg, (i + 1) * seg; f.append((a + j, b + j, b + (j + 1) % seg, a + (j + 1) % seg)); mt.append(mats[int(i / (n - 1) * len(mats))] if mats else mat)
    f += [tuple(range(seg)), tuple(range(n * seg - 1, (n - 1) * seg - 1, -1))]; mt += [mt[0], mt[-1]]; return Mesh(v, f, mt, 62)
def wing(span, chord, at, mat='carbon', th=0.13, pitch=8, tip=1.0, sweep=0.0, droop=0.0, n=5):
    """A wing across the car, its section an upside-down aerofoil. pitch: degrees, tail up; sweep and droop: how far the tips go back and down."""
    pr = [(0, 0), (0.03, 0.35), (0.16, 0.5), (0.5, 0.36), (1, 0.06), (1, -0.06), (0.6, -0.3), (0.3, -0.62), (0.08, -0.42)]; v, f = [], []; k = len(pr); cp, sp = math.cos(math.radians(pitch)), math.sin(math.radians(pitch))
    for i in range(n * 2 + 1):
        u = i / n - 1; c = chord * (1 + (tip - 1) * abs(u)); x = u * span / 2; z0 = chord / 2 - sweep * abs(u) ** 1.5; y0 = -droop * u * u
        for a, b in pr: dz, dy = -a * c, b * th * c; v.append((at[0] + x, at[1] + y0 + dy * cp - dz * sp, at[2] + z0 + dz * cp + dy * sp))
    for i in range(n * 2):
        for j in range(k): f.append((i * k + j, (i + 1) * k + j, (i + 1) * k + (j + 1) % k, i * k + (j + 1) % k))
    f += [tuple(range(k)), tuple(range(2 * n * k + k - 1, 2 * n * k - 1, -1))]; return Mesh(v, f, mat, 48)

# ================================================================ laid onto the bodywork
class On:
    """A view of a body: a place on the picture plane becomes the point of the skin behind it. d: x, -x, y, z or -z, the side it is seen from."""
    def __init__(s, body, d): s.s = body if isinstance(body, Surf) else Surf(*(body if isinstance(body, (list, tuple)) else [body])); s.d = d; s.mid = None
    def _o(s, u, v): return {'x': ((9, v, u), (-1, 0, 0)), '-x': ((-9, v, u), (1, 0, 0)), 'y': ((u, 9, v), (0, -1, 0)), '-y': ((u, -9, v), (0, 1, 0)), 'z': ((u, v, 9), (0, 0, -1)), '-z': ((u, v, -9), (0, 0, 1))}[s.d]
    def at(s, u, v, c=None):
        p, n = s.s.ray(*s._o(u, v)); c = c or s.mid
        if p is None and c:
            for k in range(1, 13):  # just off the edge: walk back toward the middle of the shape until there is skin
                t = k / 12; p, n = s.s.ray(*s._o(u + (c[0] - u) * t, v + (c[1] - v) * t))
                if p: break
        if p is None: o, d = s._o(u, v); q, _, i, _ = s.s.b.find_nearest(V(o)); p, n = q, s.s.normal(i, q)
        return p, n
def hoop(body, z, y, w, mat, lift=0.003, h=0.0, a0=0, a1=360, n=32, x=0.0):
    """A band round a body at z, found by looking in toward its middle line at height y. h raises it."""
    s = body if isinstance(body, Surf) else Surf(*(body if isinstance(body, (list, tuple)) else [body])); full = a1 - a0 >= 359.9; m = n if full else n + 1; v, f = [], []
    rows = ((-w / 2, 0.0), (-w * 0.36, h), (w * 0.36, h), (w / 2, 0.0)) if h else ((-w / 2, lift), (w / 2, lift)); k = len(rows)
    for i in range(m):
        t = math.radians(a0 + (a1 - a0) * i / n); d = V((math.cos(t), math.sin(t), 0))
        for dz, up in rows:
            p, q = s.ray(V((x, y, z + dz)) + d * 9, -d)
            if p is None: p, _, i2, _ = s.b.find_nearest(V((x, y, z + dz)) + d); q = d
            v.append(p + d * up)
    for i in range(n if full else n):
        for j in range(k - 1): a, b = i * k, ((i + 1) % m) * k; f.append((a + j, b + j, b + j + 1, a + j + 1))
    ms = Mesh(v, f, mat, 45, None, False)
    if newell([ms.v[i] for i in f[1 if h else 0]]).dot(ms.v[f[0][0]] - V((x, y, z))) < 0: ms.f = [q[::-1] for q in ms.f]
    return ms
def resample(path, step, closed=False):
    P = [V((*p, 0)) for p in path]; P = P + [P[0]] if closed else P; out = []
    for a, b in zip(P, P[1:]): k = max(1, math.ceil((b - a).length / step)); out += [a.lerp(b, j / k) for j in range(k)]
    return [(p.x, p.y) for p in (out if closed else out + [P[-1]])]
def ribbon(on, path, w, mat, lift=0.003, h=0.0, step=0.09, closed=False, tip=1.0):
    """A strip that follows the skin: a panel gap (thin, dark), a pinstripe, or with h a raised bar. tip: its width at the far end."""
    P = resample(path, step, closed); mid = (sum(p[0] for p in P) / len(P), sum(p[1] for p in P) / len(P)); S = [on.at(u, v, mid) for u, v in P]; n = len(S); v, f, cn = [], [], []
    for i, (p, q) in enumerate(S):
        a, b = S[(i + 1) % n if closed else min(i + 1, n - 1)][0], S[i - 1 if closed or i else 0][0]; t = (a - b); t = t.normalized() if t.length > 1e-9 else V((0, 0, 1)); s = t.cross(q).normalized(); k = w / 2 * (1 + (tip - 1) * i / max(1, n - 1))
        v += [p + q * lift - s * k, p + q * lift + s * k] if not h else [p - s * k, p + q * h - s * k * 0.72, p + q * h + s * k * 0.72, p + s * k]
    k = 4 if h else 2
    for i in range(n if closed else n - 1):
        a, b = i * k, ((i + 1) % n) * k
        for j in range(k - 1): f.append((a + j, a + j + 1, b + j + 1, b + j)); cn.append([S[i][1], S[i][1], S[(i + 1) % n][1], S[(i + 1) % n][1]])
    if h and not closed: f += [(0, 3, 2, 1), ((n - 1) * 4, (n - 1) * 4 + 1, (n - 1) * 4 + 2, (n - 1) * 4 + 3)]
    ms = Mesh(v, f, mat, 40, None if h else cn, False)
    if f and (newell([ms.v[i] for i in f[1 if h else 0]]).dot(S[0][1]) < 0): ms.f = [q[::-1] for q in ms.f]; ms.cn = None if h else [r[::-1] for r in cn]
    return ms
def rounded(pts, r, k=3):
    P = [V((*p, 0)) for p in pts]; out = []; n = len(P)
    for i in range(n):
        a, b, c = P[i - 1], P[i], P[(i + 1) % n]; q = min(r, (a - b).length * 0.45, (c - b).length * 0.45); p0, p1 = b + (a - b).normalized() * q, b + (c - b).normalized() * q
        for j in range(k + 1): t = j / k; o = p0 * (1 - t) ** 2 + b * 2 * t * (1 - t) + p1 * t * t; out.append((o.x, o.y))
    return out
def patch(on, pts, mat, lift=0.003, h=0.0, step=0.16, r=0.0, inset=0.72):
    """A shape pressed onto the skin: a window, a lamp, a vent. h raises it with sloping sides; r rounds its corners."""
    pts = [tuple(p) for p in pts]; mid = (sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts)); grid = []; F = []; L = max((V((*a, 0)) - V((*b, 0))).length for a, b in zip(pts, pts[1:] + pts[:1]))
    if len(pts) == 4 and not r:  # a four-sided shape becomes a grid, which bends well
        a, b, c, d = [V((*p, 0)) for p in pts]; nu = max(1, math.ceil(max((b - a).length, (c - d).length) / step)); nv = max(1, math.ceil(max((d - a).length, (c - b).length) / step))
        for j in range(nv + 1):
            for i in range(nu + 1): p = a.lerp(b, i / nu).lerp(d.lerp(c, i / nu), j / nv); grid.append((p.x, p.y))
        F = [(j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i) for j in range(nv) for i in range(nu)]
    else:
        ring = rounded(pts, r) if r else pts; ring = resample(ring, step, True) if L > step else ring; grid = [mid] + ring; n = len(ring); F = [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)]  # a fan from the middle: these shapes are convex
        if L > step * 2: grid += [((p[0] + mid[0]) / 2, (p[1] + mid[1]) / 2) for p in ring]; F = [(0, 1 + n + i, 1 + n + (i + 1) % n) for i in range(n)] + [(1 + n + i, 1 + i, 1 + (i + 1) % n, 1 + n + (i + 1) % n) for i in range(n)]
    S = [on.at(u, v, mid) for u, v in grid]; ms = Mesh([p + q * (lift + h) for p, q in S], F, mat, 40, None, False)
    if newell([ms.v[i] for i in F[0]]).dot(S[F[0][0]][1]) < 0: ms.f = [q[::-1] for q in ms.f]
    if not h: ms.cn = [[S[i][1] for i in q] for q in ms.f]; return ms
    seen = {}
    for q in ms.f:
        for a, b in zip(q, q[1:] + q[:1]): seen[(a, b)] = 1
    rim = [e for e in seen if (e[1], e[0]) not in seen]; low = {}; c = sum((p for p, _ in S), V((0, 0, 0))) / len(S)
    for a, b in rim:
        for i in (a, b):
            if i not in low: low[i] = len(ms.v); ms.v.append(S[i][0] + (S[i][0] - c).normalized() * h * (1 - inset))
        ms.f.append((b, a, low[a], low[b])); ms.m.append(mat)
    return ms
def flare(on, y, z, R, w=0.07, out=0.035, a0=-18, a1=198, mat='paint', n=18, back=0.07, x=None):
    """A lip round a wheel arch: it rises out of the skin, turns over the edge and goes back into the arch."""
    v, f = [], []
    for i in range(n + 1):
        t = math.radians(a0 + (a1 - a0) * i / n); c, s = math.cos(t), math.sin(t); e = min(1, 3 * min(i, n - i) / n + 0.25); p, _ = on.at(z + c * (R + w), y + s * (R + w), (z, y + R)); px = p.x if x is None else x; sg = 1 if px >= 0 else -1
        for rad, dx in ((R + w, -0.004), (R + w * 0.55, out * 0.8 * e), (R + w * 0.12, out * e), (R - 0.012, out * 0.7 * e), (R - 0.012, -back)): v.append((px + sg * dx, y + s * rad, z + c * rad))
    for i in range(n):
        for j in range(4): a, b = i * 5, (i + 1) * 5; f.append((a + j, b + j, b + j + 1, a + j + 1))
    ms = Mesh(v, f, mat, 58); m = ms.f[n // 2 * 4 + 1]
    if newell([ms.v[i] for i in m]).x * (1 if ms.v[0].x >= 0 else -1) < 0: ms.f = [q[::-1] for q in ms.f]
    return ms
def fender(x0, x1, y, z, R, a0=10, a1=170, mat='paint', t=0.028, crown=0.05, n=12, m=4):
    """A mudguard: a curved sheet over the top of a wheel, bowed across its width."""
    v, f = [], []; k = 2 * (m + 1)
    for i in range(n + 1):
        a = math.radians(a0 + (a1 - a0) * i / n); c, s = math.cos(a), math.sin(a); rows = []
        for th in (0, -t):
            for j in range(m + 1): u = j / m * 2 - 1; r = R + crown * (1 - u * u) + th; rows.append((x0 + (x1 - x0) * j / m, y + s * r, z + c * r))
        v += rows[:m + 1] + rows[m + 1:][::-1]
    for i in range(n):
        for j in range(k): f.append((i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j))
    f += [tuple(range(k - 1, -1, -1)), tuple(range(n * k, n * k + k))]; ms = Mesh(v, f, mat, 45); c = sum(ms.v, V((0, 0, 0))) / len(ms.v)
    q = ms.f[(n // 2) * k + 1]
    if newell([ms.v[i] for i in q]).y < 0: ms.f = [g[::-1] for g in ms.f]
    return ms

# ================================================================ the car: its parts, its data, its file
def hemisphere(n):
    out = []
    for i in range(n): u = (i + 0.5) / n; t = TAU * ((i * 0.61803398875) % 1); r = math.sqrt(u); out.append((r * math.cos(t), r * math.sin(t), math.sqrt(1 - u)))
    k = next(q for q in range(n // 2 - 3, n) if math.gcd(q, n) == 1); return [out[i * k % n] for i in range(n)]  # shuffled, so the first few already look every way
def ground_shade(tris, bb, even=True, step=0.06, rays=36, reach=1.9, margin=0.42):
    """The car's shadow: how much of the sky it hides from each spot of road round it, one byte a spot, fading to nothing at the edge.
    tris: (points, triangles); bb: the box they fill; even: the car is the same on both sides, so half is worked out and mirrored."""
    tree = BVHTree.FromPolygons(*tris); H = hemisphere(rays); hx = max(abs(bb[0]), abs(bb[3])) + margin; x0, x1, z0, z1 = (-hx, hx, bb[2] - margin, bb[5] + margin) if even else (bb[0] - margin, bb[3] + margin, bb[2] - margin, bb[5] + margin)
    nx, nz = 2 * math.ceil((x1 - x0) / step / 2), math.ceil((z1 - z0) / step); g = np.zeros((nz, nx)); dirs = [V((x, z, y)) for x, y, z in H]
    for j in range(nz):
        for i in range(nx // 2 if even else nx):
            o = V((x0 + (x1 - x0) * (i + 0.5) / nx, 0.004, z0 + (z1 - z0) * (j + 0.5) / nz)); t = 0.0
            for d in dirs:
                q = tree.ray_cast(o, d, reach)
                if q[0] is not None: t += 1 - (q[3] / reach) ** 1.4
            g[j, i] = t / rays
    if even: g[:, nx // 2:] = g[:, :nx // 2][:, ::-1]
    p = np.pad(g, 1, mode='edge'); g = sum(p[1 + a:nz + 1 + a, 1 + b:nx + 1 + b] * (2 - abs(a)) * (2 - abs(b)) for a in (-1, 0, 1) for b in (-1, 0, 1)) / 16  # evens out the few rays
    ez, ex = np.minimum(np.arange(nz) + 0.5, nz - np.arange(nz) - 0.5) * step, np.minimum(np.arange(nx) + 0.5, nx - np.arange(nx) - 0.5) * step; e = np.clip(np.minimum.outer(ez, ex) / 0.28, 0, 1); g = np.clip(g * 1.12, 0, 1) * e * e * (3 - 2 * e)
    return dict(x0=round(x0, 3), x1=round(x1, 3), z0=round(z0, 3), z1=round(z1, 3), w=nx, h=nz, a=base64.b64encode(np.round(g * 255).astype('u1').tobytes()).decode('ascii'))
def face_out(ms, tree, ground=True, shots=48):
    """Each separate surface of a mesh, seen from outside: one that shows its back and never its front is inside out, and is turned round."""
    rnd = random.Random(7); spot = {}; at = [spot.setdefault((round(p.x, 4), round(p.y, 4), round(p.z, 4)), len(spot)) for p in ms.v]; par = list(range(len(spot)))
    def find(i):
        while par[i] != i: par[i] = par[par[i]]; i = par[i]
        return i
    for q in ms.f:
        for a in q[1:]: par[find(at[a])] = find(at[q[0]])
    comp = {}
    for i, t in triangulate(ms): comp.setdefault(find(at[ms.f[i][0]]), []).append([ms.v[ms.f[i][k]] for k in t])
    bad = set()
    for key, tr in comp.items():
        nn = [(b - a).cross(c - a) for a, b, c in tr]; ar = [n.length for n in nn]
        if sum(ar) < 1e-7: continue
        seen = [0, 0]
        for j in rnd.choices(range(len(tr)), ar, k=shots):
            a, b, c = tr[j]; u, v = rnd.random(), rnd.random(); n = nn[j].normalized()
            if u + v > 1: u, v = 1 - u, 1 - v
            p = a + (b - a) * u + (c - a) * v
            for side, m in enumerate((n, -n)):
                d = V((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized(); d = (d + m * 1.05).normalized()
                if (not ground or d.y > -0.1) and tree.ray_cast(p + m * 0.002, d, 40)[0] is None: seen[side] += 1
        if seen[1] >= shots * 0.08 and seen[0] < seen[1] * 0.25: bad.add(key)
    if not bad: return ms
    r = ms.copy(); r.cn = corner_normals(ms); flip = [find(at[q[0]]) in bad for q in ms.f]
    r.cn = [[-n for n in row[::-1]] if b else row for row, b in zip(r.cn, flip)]; r.f = [q[::-1] if b else q for q, b in zip(r.f, flip)]; r.turned = len(bad); return r
class Car:
    def __init__(s, id, maker='KIRO'):
        s.id = id; s.maker = maker; s.parts = []; s.odd = []; s.spins = []; s.own = {}; s.meta = {'wheels': [], 'exhaust': [], 'hover': False, 'deckY': 0.9, 'topZ': -0.95, 'fy': 0.42}
    def add(s, *ms, mir=False):
        for m in ms: s.parts.append(m); s.parts += [m.mir()] if mir else []
        return ms[0] if len(ms) == 1 else ms
    def one(s, *ms): s.odd += ms; return ms[0]          # a part on one side only: the rest of the car is stored as a half and mirrored
    def spin(s, name, at, axis, rate, *ms, tilt=(0, 0, 0)): s.spins.append((name, at, axis, rate, tilt, ms))  # a part that turns by itself
    def wheel(s, r, w, x, z, front=False, tyre='road', rim=None, pair=True, y=None, part=None, both=False):
        """part: a wheel of the car's own (own_wheel) in place of a tyre and rim; both: the rim shows on both sides."""
        for sg in ((1, -1) if pair and x else (1,)): s.meta['wheels'].append(dict(r=r, w=w, x=x * sg, z=z, y=r if y is None else y, front=front, tyre=tyre, rim=rim or s.maker, part=part, both=both or not x))
    def own_wheel(s, name, *ms): s.own[name] = ms                          # built round (0, 0, 0), its axle along x
    def take(s, other, x=0.0):
        """Everything on another car, moved sideways, as parts of one side only."""
        s.odd += [m.move(x) for m in other.parts + other.odd]
    def set(s, **k): s.meta.update(k)

    def pack(s, parts, half, occ=True, rays=40, reach=0.9, ground=True, others=()):
        """Triangles with normals and baked occlusion, welded, quantised and written as text."""
        bv, bt = [], []
        for m in list(parts) + list(others):
            if not m.occ: continue
            b = len(bv); bv += [tuple(p) for p in m.v]; bt += [tuple(m.f[i][k] + b for k in t) for i, t in triangulate(m)]
        tree = BVHTree.FromPolygons(bv, bt) if occ and bt else None; H = hemisphere(rays); memo = {}
        if tree: parts = [face_out(m, tree, ground) for m in parts]; k = sum(getattr(m, 'turned', 0) for m in parts); print('  turned round', s.id, k) if k else None
        def shade(p, n):
            key = (round(p.x, 3), round(p.y, 3), round(p.z, 3), round(n.x, 1), round(n.y, 1), round(n.z, 1))
            if key in memo: return memo[key]
            a, u, w = basis(n); o = p + n * 0.006; tot = 0.0; back = 0
            for j, (x, y, z) in enumerate(H):
                if j == 14 and tot < 0.05: memo[key] = 0.0; return 0.0  # open to the sky
                d = u * x + w * y + a * z; q, hn, _, dist = tree.ray_cast(o, d, reach)
                if q is not None:
                    if hn.dot(d) > 0: back += 1
                    tot += 1 - (dist / reach) ** 1.5
                elif ground and d.y < -0.05: g = -o.y / d.y; tot += 0.62 * max(0, 1 - max(g, 0) / 1.6)  # the road is close and dark
            r = min(1.0, tot / rays) if back < rays * 0.45 else 0.5                                     # a point buried in its neighbour says nothing
            memo[key] = r; return r
        keys, pos, nor, oc, sl = {}, [], [], [], []; tris = {g: [] for g in GROUPS}
        def vert(p, n, o, slot, ax):
            k = (round(p[0], 4), round(p[1], 4), round(p[2], 4), round(n[0], 2), round(n[1], 2), round(n[2], 2), slot, ax)
            if k not in keys: keys[k] = len(pos); pos.append(p); nor.append(n); oc.append(o); sl.append(slot | ax << 5)
            return keys[k]
        for m in parts:
            if half and max(p.x for p in m.v) <= 1e-5: continue
            cn = corner_normals(m)
            for i, t in triangulate(m):
                q = m.f[i]; P = [(m.v[q[k]], cn[i][k]) for k in t]
                if half:
                    if all(p.x <= 1e-5 for p, _ in P): continue
                    if any(p.x < -1e-5 for p, _ in P):  # a triangle across the middle: keep the right side
                        C = []
                        for (p, a), (r, b) in zip(P, P[1:] + P[:1]):
                            if p.x >= 0: C.append((p, a))
                            if (p.x >= 0) != (r.x >= 0): k = p.x / (p.x - r.x); e = p.lerp(r, k); e.x = 0; C.append((e, a.lerp(b, k).normalized()))
                        P = C
                g = group(m.m[i]); slot = SLOTS.index(m.m[i]) if g == 'kit' else 0
                fn = newell([p for p, _ in P]); ax = max(range(3), key=lambda k: abs(fn[k]))
                if fn.length < 1e-9: continue
                I = [vert(tuple(p), tuple(n), shade(p, n) if tree and m.m[i] not in ('glow', 'tail', 'head', 'amber', 'screen') else 0.0, slot, ax) for p, n in P]
                for k in range(1, len(I) - 1):
                    if len({I[0], I[k], I[k + 1]}) == 3: tris[g].append((I[0], I[k], I[k + 1]))
        if len(pos) > 65535: raise SystemExit(s.id + ' has too many points: %d' % len(pos))
        P = np.array(pos, np.float64); sc = float(np.abs(P).max()) / 32767; N = np.array(nor, np.float64); idx, gr = [], []
        for g in GROUPS:
            if tris[g]: gr.append([g, len(idx), len(tris[g]) * 3]); idx += [i for t in tris[g] for i in t]
        b64 = lambda a: base64.b64encode(a.tobytes()).decode('ascii')
        s.count = getattr(s, 'count', 0) + len(idx) // 3 * (2 if half else 1)
        return {'k': sc, 'p': b64(np.round(P / sc).astype('<i2')), 'n': b64(np.clip(np.round(N * 127), -127, 127).astype('i1')), 'o': b64(np.clip(np.round(np.array(oc) * 255), 0, 255).astype('u1')), 's': b64(np.array(sl, 'u1')), 'i': b64(np.array(idx, '<u2')), 'g': gr, 'h': 1 if half else 0}

    def write(s, path):
        W = [drum((w['x'], w['y'], w['z']), w['r'], w['w'], 'rubber', 'x', 16) for w in s.meta['wheels'] if not w['part']]
        out = {'body': s.pack(s.parts, True, others=W + s.odd)} if s.parts else {'body': None}
        if s.odd: out['odd'] = s.pack(s.odd, False, others=W + s.parts)
        s.meta['spins'] = []
        for name, ms in s.own.items(): out[name] = s.pack(ms, False, ground=False)
        for name, at, axis, rate, tilt, ms in s.spins: out[name] = s.pack(ms, False, ground=False); s.meta['spins'].append(dict(part=name, at=at, axis=axis, rate=rate, tilt=tilt))
        for w in s.meta['wheels']: w.update({k: round(w[k], 4) for k in 'rwxyz'})
        P = [p for m in s.parts for f, k in zip(m.f, m.m) if k == 'paint' for p in (m.v[i] for i in f)]; P += [V((-p.x, p.y, p.z)) for p in P] + [p for m in s.odd for f, k in zip(m.f, m.m) if k == 'paint' for p in (m.v[i] for i in f)]
        P = P or [p for m in s.parts for p in m.v]; s.meta['pbb'] = [round(f(p[k] for p in P), 3) for f in (min, max) for k in range(3)]
        A = [p for m in s.parts + s.odd for p in m.v]; s.meta['bb'] = [round(f(p[k] for p in A), 3) for f in (min, max) for k in range(3)]
        if not s.parts: del out['body']
        G = s.parts + s.odd + W + [(m if w['x'] > 0 else m.mir()).move(w['x'], w['y'], w['z']) for w in s.meta['wheels'] if w['part'] for m in s.own[w['part']]] + [m.move(*at) for _, at, _, _, _, ms in s.spins for m in ms]; gv, gt = [], []
        for m in G: b = len(gv); gv += [tuple(p) for p in m.v]; gt += [tuple(m.f[i][k] + b for k in t) for i, t in triangulate(m)]
        gb = [f(p[k] for p in gv) for f in (min, max) for k in range(3)]; s.meta['shade'] = ground_shade((gv, gt), gb, not s.odd)
        json.dump({'id': s.id, 'maker': s.maker, 'meta': s.meta, 'mesh': out}, open(path, 'w'), separators=(',', ':')); print('car', s.id, 'triangles', s.count, 'bytes', sum(len(str(q)) for q in out.values()))
