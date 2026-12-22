"""Assemble the Carve rider and pack it for the game.

    python cloth.py pants pants.npz ; python cloth.py jacket jacket.npz
    python rider.py <npz dir> <output rider.bin> [preview.npz]

Every vertex carries its rest position, a normal, baked ambient occlusion, a part id and four
bone weights. Colours, stripes, knit and the board graphic are drawn by the shader from the rest
position, so there are no textures to load and edges stay sharp in close-ups.
"""
import json
import struct
import sys
import bpy
import numpy as np
from body import *

src, out = sys.argv[1:3]
J = joints()
BONES = ['pelvis', 'spine', 'chest', 'neck', 'head'] + [b + k for k in 'LR' for b in ('upper', 'fore', 'hand', 'thigh', 'shin', 'foot')] + ['board']
B = {b: i for i, b in enumerate(BONES)}
HEADS = dict(pelvis=J['pelvis'], spine=J['spine'], chest=J['chest'], neck=J['neck'], head=J['head'], board=V(0, 0, 0))
for k in 'LR':
    HEADS |= {'upper' + k: J['shoulder' + k], 'fore' + k: J['elbow' + k], 'hand' + k: J['wrist' + k],
              'thigh' + k: J['hip' + k], 'shin' + k: J['knee' + k], 'foot' + k: J['ankle' + k]}
PART = dict(jacket=0, pants=1, boot=2, glove=3, beanie=4, pompom=5, frame=6, lens=7, skin=8, scarf=9, binding=10, board=11, trim=12, hair=13)
parts = []


def noise3(P, f, seed=0):
    a = np.sin(P @ np.array([1.7, 2.3, .9]) * f + seed) * np.sin(P @ np.array([-1.1, .8, 2.1]) * f * 1.13 + seed * 2.1)
    return (a + .5 * np.sin(P @ np.array([2.9, -1.3, 1.7]) * f * 2.1 + seed * 3.3)) / 1.5


def decimate(v, t, tris, smooth=0):
    me = bpy.data.meshes.new('m')
    me.from_pydata(v.tolist(), [], t.tolist())
    ob = bpy.data.objects.new('m', me)
    bpy.context.scene.collection.objects.link(ob)
    if smooth:
        m = ob.modifiers.new('s', 'SMOOTH'); m.factor, m.iterations = .5, smooth
    if len(t) > tris:
        m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = tris / len(t)
    ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    ev.calc_loop_triangles()
    n = len(ev.vertices)
    co, no, tr = np.empty(n * 3), np.empty(n * 3), np.empty(len(ev.loop_triangles) * 3, int)
    ev.vertices.foreach_get('co', co); ev.vertices.foreach_get('normal', no); ev.loop_triangles.foreach_get('vertices', tr)
    bpy.data.objects.remove(ob)
    return co.reshape(-1, 3), no.reshape(-1, 3), tr.reshape(-1, 3)


def add(part, v, t, tris, bone, smooth=1):
    """bone: a bone name, or a function of positions returning {bone: weight}."""
    v, n, t = decimate(v, t, tris, smooth)
    W = np.zeros((len(v), len(BONES)))
    if isinstance(bone, str):
        W[:, B[bone]] = 1
    else:
        for b, w in bone(v).items():
            W[:, B[b]] += w
    parts.append((part, v, n, t, W))
    print(f'{part:8s} {len(v):6d} verts {len(t):6d} tris', flush=True)


def sdf(part, f, lo, hi, h, tris, bone, smooth=1):
    v, t = mesh_sdf(f, lo, hi, h)
    add(part, v, t, tris, bone, smooth)


around = lambda c, r: (np.array(c) - r, np.array(c) + r)
bpy.ops.wm.read_factory_settings(use_empty=True)


# ---------- weights for the clothes ----------
def cloth_weights(v):
    ramp = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
    z = v[:, 2]
    torso = np.minimum(ellipsoid(v, V(-.04, 0, 1.0), V(.15, .185, .36)), ellipsoid(v, J['chest'] + V(0, 0, .05), V(.14, .15, .24)))
    W = {}
    arms = 0
    for k, s in (('L', 1), ('R', -1)):
        a, m, e = J['shoulder' + k], J['elbow' + k], J['wrist' + k]
        d = np.minimum(capsule(v, a, m, .085, .08), capsule(v, m, e, .08, .07))
        w = 1 / (1 + np.exp((d - np.maximum(torso, -.02)) / .016)) * ramp(.12, .235, v[:, 1] * s)
        bend = ramp(-.055, .055, (v - m) @ unit(unit(m - a) + unit(e - m)))
        W['upper' + k], W['fore' + k] = w * (1 - bend), w * bend
        arms = arms + w
    rest = 1 - arms
    c, p = ramp(1.0, 1.2, z), 1 - ramp(.84, 1.0, z)
    W |= {'chest': rest * c, 'spine': rest * (1 - c) * (1 - p), 'pelvis': rest * (1 - c) * p}
    # The hem rides on the thighs a little.
    for k, s in (('L', 1), ('R', -1)):
        t = W['pelvis'] * .35 * ramp(.86, .70, z) * ramp(-.02, .12, v[:, 1] * s)
        W['thigh' + k] = t
        W['pelvis'] = W['pelvis'] - t
    return W


def pant_weights(v):
    ramp = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
    W, legs = {}, 0
    for k, s in (('L', 1), ('R', -1)):
        a, m, e = J['hip' + k], J['knee' + k], J['ankle' + k]
        w = ramp(-.02, .045, v[:, 1] * s) * ramp(-.09, .10, (v - a) @ unit(unit(m - a) + V(0, 0, -.8)))
        bend = ramp(-.07, .07, (v - m) @ unit(unit(m - a) + unit(e - m)))
        f = ramp(.16, .08, v[:, 2]) * .6
        W['thigh' + k], W['shin' + k], W['foot' + k] = w * (1 - bend), w * bend * (1 - f), w * bend * f
        legs = legs + w
    W['pelvis'] = np.maximum(1 - legs, 0)
    return W


for g, n, w in (('jacket', 9500, cloth_weights), ('pants', 7500, pant_weights)):
    d = np.load(f'{src}/{g}.npz')
    add(g, d['v'], d['t'], n, w, 2)

# ---------- trims that finish the raw edges ----------
for k in 'LR':
    e, u = J['wrist' + k], unit(J['wrist' + k] - J['elbow' + k])
    f = lambda P: smax(np.abs(capsule(P, e - u * .2, e + u * .2, .060, .056)) - .010 - .0025 * np.sin((P @ u) * 420), np.abs((P - e) @ u + .012) - .028, .006)
    sdf('trim', f, *around(e, .12), .0065, 500, 'fore' + k)


jk = parts[0][1]
jk = jk[(jk[:, 2] < .88) & (np.abs(jk[:, 1]) < .33)]
bins = np.linspace(-np.pi, np.pi, 41)
mid = (bins[1:] + bins[:-1]) / 2
HR, HZ = [], []
for c in mid:
    a = np.arctan2(jk[:, 1], jk[:, 0] + .04)
    q = jk[np.abs((a - c + np.pi) % (2 * np.pi) - np.pi) < .17]
    z = np.quantile(q[:, 2], .06)
    q = q[q[:, 2] < z + .03]
    HZ.append(z)
    HR.append(np.median(np.hypot(q[:, 0] + .04, q[:, 1])))
HR, HZ = np.array(HR), np.array(HZ)
soft = lambda a: (np.roll(a, 1) + 2 * a + np.roll(a, -1)) / 4
HR, HZ = soft(soft(HR)), soft(soft(HZ))


def hem(P):
    """A drawcord band that follows wherever the simulated hem ended up."""
    q = P - V(-.04, 0, 0)
    ang = np.arctan2(q[..., 1], q[..., 0])
    r = np.interp(ang, mid, HR, period=2 * np.pi)
    z = np.interp(ang, mid, HZ, period=2 * np.pi)
    return np.hypot(np.hypot(q[..., 0], q[..., 1]) - r - .002, (q[..., 2] - z - .008) / 1.7) - .0145 - .0022 * np.sin(ang * 60)


sdf('trim', hem, (-.34, -.36, .64), (.30, .36, .82), .0078, 1500, cloth_weights)

# ---------- hood, folded down behind the neck ----------
def hood(P):
    q = P - V(-.055, 0, 1.44)
    ang = np.arctan2(q[..., 1], -q[..., 0])
    r = np.hypot(q[..., 0], q[..., 1] * .84)
    ring = np.hypot(r - .112, (q[..., 2] - .012 + .035 * np.abs(ang) ** 1.5 * .35) / 1.15) - .046 * np.clip(1.25 - np.abs(ang) / 2.3, 0, 1)
    bag = ellipsoid(P, V(-.165, 0, 1.36), V(.062, .125, .105))
    return smin(ring, bag, .05) - .006 * noise3(P, 24, 2) - .003 * noise3(P, 60, 5)


sdf('jacket', hood, (-.32, -.24, 1.2), (.14, .24, 1.56), .009, 1500, lambda v: {'chest': np.full(len(v), .82), 'neck': np.full(len(v), .18)}, 2)

# ---------- head ----------
C = J['head'] + V(.012, 0, .115)  # centre of the skull


def skull(P):
    d = ellipsoid(P, C, V(.098, .077, .108))
    d = smin(d, ellipsoid(P, C + V(.030, 0, -.075), V(.060, .054, .056)), .04)
    d = smin(d, capsule(P, C + V(.090, 0, -.008), C + V(.116, 0, -.040), .009, .014), .016)
    return smin(d, capsule(P, J['neck'], C - V(.02, 0, .05), .055, .056), .03)


sdf('skin', lambda P: smax(skull(P), P[..., 2] - C[2] - .05, .01), *around(C - V(0, 0, .03), .16), .0075, 1100, 'head')


def beanie(P):
    q = P - C
    dome = ellipsoid(P, C + V(-.010, 0, .030), V(.119, .100, .137))
    ang = np.arctan2(q[..., 1], q[..., 0])
    top = smax(dome + .0022 * np.sin(ang * 30), -(q[..., 2] - .022 + q[..., 0] * .10), .008)
    cuffz = q[..., 2] - .036 + q[..., 0] * .12
    cuff = smax(np.abs(ellipsoid(P, C + V(-.008, 0, .012), V(.124, .103, .150)) - .002) - .011 - .0032 * np.sin(ang * 44), np.abs(cuffz) - .034, .012)
    return smin(top, cuff, .006) + .0016 * noise3(P, 30, 1)


sdf('beanie', beanie, *around(C + V(-.01, 0, .06), .185), .0058, 3400, 'head', 0)
sdf('pompom', lambda P: np.linalg.norm(P - C - V(-.022, 0, .196), axis=-1) - .037 - .006 * noise3(P, 150, 3) - .005 * noise3(P, 240, 8), *around(C + V(-.022, 0, .196), .06), .0055, 1300, 'head', 0)


def visor(P, g):
    """Shell in front of the eyes. g grows it into the frame."""
    q = P - C
    outer = ellipsoid(P, C + V(.010, 0, -.002), V(.122, .096, .12))
    slab = box(P, C + V(.10, 0, -.002), V(.075, .083 + g, .036 + g), .030)
    nose = np.linalg.norm((q - V(.135, 0, -.052)) * V(1, 1, 1), axis=-1) - .030 + g
    return smax(smax(np.abs(outer) - .009 + g * .3, slab, .005), -nose, .006)


sdf('lens', lambda P: visor(P, 0.0) , *around(C + V(.06, 0, 0), .125), .0055, 900, 'head')
sdf('frame', lambda P: smax(visor(P, .009), -(visor(P, .0005) - .0), .003), *around(C + V(.06, 0, 0), .13), .0048, 1300, 'head', 0)
sdf('frame', lambda P: smax(smax(np.abs(ellipsoid(P, C + V(-.006, 0, .004), V(.130, .108, .155))) - .0035, np.abs(P[..., 2] - C[2] - .004) - .018, .003), P[..., 0] - C[0] - .062, .003), *around(C, .15), .0055, 700, 'head')
sdf('hair', lambda P: smax(ellipsoid(P, C + V(-.020, 0, -.035), V(.092, .088, .085)) - .006 * noise3(P * V(1, 1, .25), 90, 4), P[..., 0] - C[0] - .012, .012), *around(C - V(.02, 0, .04), .13), .0075, 700, 'head')


# ---------- scarf wrapped twice, over the nose of the gaiter ----------
def scarf(P):
    d = 1e9
    for c, rx, ry, w, tilt, s in ((V(.022, 0, 1.462), .102, .108, .040, .22, 1), (V(.034, 0, 1.512), .094, .092, .034, .34, 4)):
        q = P - c
        ang = np.arctan2(q[..., 1], q[..., 0])
        z = q[..., 2] - tilt * -q[..., 0] * .5 - .008 * np.sin(ang * 2 + s)
        fold = .006 * np.sin(ang * 5 + z * 90 + s) + .004 * np.sin(z * 190 + ang * 3)
        r = np.hypot(q[..., 0] / rx, q[..., 1] / ry)
        d = smin(d, np.hypot((r - 1) * (rx + ry) / 2, z / 1.35) - w * .78 - fold, .012)
    return d


neckish = lambda v: {'chest': np.clip((1.50 - v[:, 2]) / .10, 0, 1) * .7, 'neck': 1 - np.clip((1.50 - v[:, 2]) / .10, 0, 1) * .7}
sdf('scarf', scarf, (-.14, -.17, 1.38), (.18, .17, 1.58), .0068, 2400, neckish)
sdf('scarf', lambda P: smax(skull(P) - .010, P[..., 2] - C[2] + .046 - .35 * np.maximum(P[..., 0] - C[0] - .07, 0), .006), *around(C - V(-.01, 0, .06), .15), .0075, 700, 'head')
sdf('scarf', lambda P: ellipsoid(P, V(-.070, .085, 1.475), V(.042, .034, .040)) - .005 * noise3(P, 70, 6), *around((-.07, .085, 1.475), .07), .007, 350, neckish)


# ---------- gloves, boots, bindings ----------
for k, s in (('L', 1), ('R', -1)):
    w = J['wrist' + k]
    R = frame(J['fingers' + k] - w, V(.5, s * 1.0, .4))  # x: along the hand, z: back of the hand

    def glove(P):
        q = (P - w) @ R / 1.2
        d = box(q, V(.070, 0, 0), V(.045, .042, .017), .016)
        d = smin(d, capsule(q, V(-.045, 0, 0), V(.030, 0, 0), .047, .036), .02)
        for i, y in enumerate((-.033, -.011, .011, .033)):
            L = (.066, .078, .074, .058)[i]
            a, m, e = V(.108, y, 0), V(.108 + L * .55, y * 1.12, -.014), V(.108 + L * .80, y * 1.1, -.044)
            d = smin(d, np.minimum(capsule(q, a, m, .0148, .0142), capsule(q, m, e, .0142, .0125)), .007)
        d = smin(d, np.minimum(capsule(q, V(.030, -.038 * s, -.004), V(.075, -.066 * s, -.020), .018, .016), capsule(q, V(.075, -.066 * s, -.020), V(.108, -.066 * s, -.034), .016, .014)), .012)
        cuff = smax(np.abs(capsule(q, V(-.08, 0, 0), V(.03, 0, 0), .060, .043)) - .006, np.abs(q[..., 0] + .032) - .030, .004)
        return smin(d, cuff, .006) * 1.2 - .003

    sdf('glove', glove, *around(w + R[:, 0] * .07, .20), .0062, 2000, 'hand' + k)

    a = J['ankle' + k]
    R2 = frame(V(1, .14 * s, 0), V(0, 0, 1))
    o = V(a[0], a[1], 0)

    def boot(P, g=0.0):
        q = (P - o) @ R2
        foot = box(q, V(.050, 0, .062), V(.158, .050, .044), .040)
        foot = smin(foot, ellipsoid(q, V(.130, 0, .066), V(.082, .056, .050)), .03)
        shaft = capsule(q, V(-.032, 0, .08), V(.050, 0, .275), .064, .066)
        d = smin(foot, shaft, .05)
        d = smax(d, q[..., 2] - .292, .010)
        sole = box(q, V(.050, 0, .018), V(.166, .054, .017), .012)
        return smin(d, sole, .006) - g

    laces = lambda P: boot(P) - .003 * np.maximum(0, np.sin(((P - o) @ R2)[..., 2] * 150)) * (np.abs(((P - o) @ R2)[..., 1]) < .024) * (((P - o) @ R2)[..., 0] > -.02)
    sdf('boot', laces, *around(o + R2[:, 0] * .05 + V(0, 0, .16), .25), .0085, 1900, 'foot' + k)

    def binding(P):
        q = (P - o) @ R2
        base = smax(box(q, V(.04, 0, .006), V(.150, .066, .012), .010), -box(q, V(.05, 0, .03), V(.13, .040, .03), .01), .003)
        rails = np.minimum(box(q, V(.0, .064, .038), V(.115, .006, .034), .005), box(q, V(.0, -.064, .038), V(.115, .006, .034), .005))
        shell = boot(P)
        back = smax(np.abs(shell - .012) - .0055, np.maximum(q[..., 0] + .044 - .42 * (q[..., 2] - .10), np.maximum(q[..., 2] - .285 + 2.2 * q[..., 1] ** 2 * 6, .05 - q[..., 2])), .004)
        n1, n2 = unit(V(.72, 0, .69)), unit(V(.50, 0, .86))
        ankle = smax(np.abs(shell - .008) - .006, np.maximum(np.abs((q - V(.035, 0, .135)) @ n1) - .026, .035 - q[..., 2]), .003)
        toe = smax(np.abs(shell - .008) - .005, np.maximum(np.abs((q - V(.150, 0, .10)) @ n2 - q[..., 0] * .0) - .019, .030 - q[..., 2]), .003)
        ladder = np.minimum(box(q, V(.045, .078 * s, .115), V(.024, .008, .016), .004), box(q, V(.150, .068 * s, .080), V(.018, .008, .013), .004))
        return np.minimum(np.minimum(np.minimum(base, rails), np.minimum(back, ladder)), np.minimum(ankle, toe))

    sdf('binding', binding, *around(o + V(.03, 0, .16), .24), .0062, 3000, 'foot' + k, 0)

# ---------- board ----------
nu, nv = 73, 11
half = .775
grid = []
for i in range(nu):
    y = (i / (nu - 1) * 2 - 1) * half
    a = abs(y)
    side = .1275 + .010 * (a / .58) ** 2
    if a > .58:
        q = (a - .58) / (half - .58)
        side = max(.1375 * max(1 - q ** 2.6, 0) ** (1 / 2.2), .012)
    kick = .058 * max(0, (a - .54) / (half - .54)) ** 1.9 + .004 * max(0, 1 - a / .5)
    grid.append([(x * side, y, kick) for x in np.linspace(-1, 1, nv)])
G = np.array(grid).reshape(-1, 3)
top, bot = G + V(0, 0, .0), G - V(0, 0, .0135)
idx = lambda i, j: i * nv + j
T = []
for i in range(nu - 1):
    for j in range(nv - 1):
        p, q, r, s = idx(i, j), idx(i, j + 1), idx(i + 1, j + 1), idx(i + 1, j)
        T += [(p, q, r), (p, r, s)]
T = np.array(T)
rim = [idx(i, 0) for i in range(nu)] + [idx(i, nv - 1) for i in reversed(range(nu))]
E = []
for a, b in zip(rim, rim[1:] + rim[:1]):
    E += [(a, b), ]
nT = len(G)
walls_v = np.vstack([top[rim], bot[rim]])
m = len(rim)
walls_t = np.array([t for i in range(m) for t in ((i, (i + 1) % m, m + i), ((i + 1) % m, m + (i + 1) % m, m + i))])
for v_, t_ in ((top, T), (bot, T[:, ::-1]), (walls_v, walls_t)):
    fn = np.cross(v_[t_[:, 1]] - v_[t_[:, 0]], v_[t_[:, 2]] - v_[t_[:, 0]])
    n_ = np.zeros_like(v_)
    for c in range(3):
        np.add.at(n_, t_[:, c], fn)
    n_ /= np.maximum(np.linalg.norm(n_, axis=1, keepdims=True), 1e-12)
    W = np.zeros((len(v_), len(BONES))); W[:, B['board']] = 1
    if v_ is top and n_[:, 2].mean() < 0:
        raise SystemExit('board is inside out')
    if v_ is walls_v and (n_[:, :2] * v_[:, :2]).sum() < 0:
        t_, n_ = t_[:, ::-1], -n_
    parts.append(('board', v_, n_, t_, W))

# ---------- merge, occlude, pack ----------
vs, ns, ts, ws, pid = [], [], [], [], []
o = 0
for part, v, n, t, W in parts:
    vs.append(v); ns.append(n); ts.append(t + o); ws.append(W); pid.append(np.full(len(v), PART[part]))
    o += len(v)
v, n, t, W, pid = np.vstack(vs), np.vstack(ns), np.vstack(ts), np.vstack(ws), np.concatenate(pid)
from mathutils import Vector
from mathutils.bvhtree import BVHTree
bvh = BVHTree.FromPolygons(v.tolist(), t.tolist())
r = np.random.default_rng(1)
RAYS = 28
z = 1 - 2 * (np.arange(RAYS) + .5) / RAYS
ph = np.arange(RAYS) * 2.39996
D = np.stack([np.sqrt(1 - z * z) * np.cos(ph), np.sqrt(1 - z * z) * np.sin(ph), z], 1)
ao = np.empty(len(v))
for i in range(len(v)):
    if not n[i].any():
        n[i] = (0, 0, 1)
    d = D[(D @ n[i]) > .08]
    o_ = Vector(v[i] + n[i] * .006)
    hit = wt = 0
    for q in d:
        c = q @ n[i]
        h = bvh.ray_cast(o_, Vector(q), .34)[3]
        wt += c
        if h is not None:
            hit += c * (1 - h / .34) ** .7
    ao[i] = 1 - hit / wt
# Diffuse the occlusion and weights a little over the surface.
e = np.vstack([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]])
e = np.vstack([e, e[:, ::-1]])
deg = np.bincount(e[:, 0], minlength=len(v))[:, None]
def spread(a, k):
    for _ in range(k):
        s = np.zeros_like(a); np.add.at(s, e[:, 0], a[e[:, 1]]); a = .5 * a + .5 * s / np.maximum(deg, 1)
    return a
ao = spread(ao[:, None], 2)[:, 0]
soft = np.isin(pid, [0, 1, 12])[:, None]
W = np.where(soft, spread(W, 5), W)
order = np.argsort(-W, 1)[:, :4]
w4 = np.take_along_axis(W, order, 1)
w4 /= w4.sum(1, keepdims=True)
q8 = np.round(w4 * 255).astype(int); q8[:, 0] += 255 - q8.sum(1)
lo, hi = v.min(0), v.max(0)
pos = np.round((v - lo) / (hi - lo) * 65535).astype('<u2')
head = json.dumps(dict(verts=len(v), tris=len(t), lo=lo.round(5).tolist(), hi=hi.round(5).tolist(), bones=BONES,
                       heads=[HEADS[b].round(5).tolist() for b in BONES],
                       joints={k: J[k].round(5).tolist() for k in J})).encode()
head += b' ' * (-len(head) % 4)
pad = lambda b: b + b'\0' * (-len(b) % 4)
with open(out, 'wb') as fh:
    fh.write(struct.pack('<I', len(head)) + head)
    fh.write(pad(pos.tobytes()))
    fh.write(pad(np.round(np.c_[n, ao * 2 - 1] * 127).astype('i1').tobytes()))
    fh.write(pad(order.astype('u1').tobytes()) + pad(q8.astype('u1').tobytes()) + pad(pid.astype('u1').tobytes()))
    fh.write(t.astype('<u2').tobytes())
print('total', len(v), 'verts', len(t), 'tris', round(struct.calcsize('B') * fh.closed and __import__('os').path.getsize(out) / 1024), 'KB')
if len(sys.argv) > 3:
    pal = np.array([(.75, .16, .03), (.10, .05, .17), (.05, .04, .04), (.45, .36, .22), (.02, .22, .22), (.85, .5, .03), (.02, .02, .02), (.6, .2, .05), (.6, .35, .25), (.8, .45, .04), (.06, .06, .07), (.02, .2, .2), (.3, .06, .02), (.03, .02, .015)])
    np.savez(sys.argv[3], v=v, t=t, c=pal[pid] * (ao[:, None] * .9 + .1))
