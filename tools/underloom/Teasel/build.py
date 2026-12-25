"""Build the Teasel: a hooked egg in a basket of its own long thorns, with a face at one end and a cut stem at the other.
Walking, the basket stands open. Curled, it shuts. Run with Blender's Python after paint.py."""

import sys
from pathlib import Path
from random import Random

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fauna_kit import Model, Pin, aim, clamp, cos, ease, mix, pi, rx, ry, rz, sin, tau, vec

m = Model(__file__)
rand = Random(9)
MID = 47
body = m.joint("Body", None, (0, MID, 0))
hooks = m.joint("Hooks", body)
BACK, FRONT, R = -36, 33, 32


def egg(a, s):
    """Point at angle `a` round the long axis (0 is up) and `s` along it, tail to face; relative to the middle."""
    r = R * max(0, sin(pi * clamp(s) ** 0.86)) ** 0.62
    return vec((sin(a) * r, cos(a) * r, mix(BACK, FRONT, s)))


def out(a, s):
    d = (egg(a, s + 0.02) - egg(a, s - 0.02)).normalized()
    side = vec((cos(a), -sin(a), 0))
    n = side.cross(d)
    return n.normalized() * (1 if n.dot(vec((sin(a), cos(a), 0))) >= 0 else -1), d


N = 14
stack = [0.015, 0.09, 0.2, 0.33, 0.46, 0.59, 0.72, 0.84, 0.93, 0.985]
m.rings(body, [[egg(tau * k / N, s) for k in range(N)] for s in stack], "husk", vs=[s for s in stack], smooth=True, caps=("under", "under"))

# Hooks, set the way a seed head sets them: each a golden angle on from the last. They lean forward and curl back.
count = 104
for k in range(count):
    s = 0.07 + 0.88 * (k + 0.5) / count
    a = k * 2.39996
    down = -cos(a)
    if s > 0.8 and down > 0.1:
        continue  # room for the face
    n, d = out(a, s)
    side = n.cross(d)
    big = mix(0.8, 1.15, sin(pi * s)) * rand.uniform(0.88, 1.12)
    if s > 0.8:
        big *= 1.25  # the brow
    root = egg(a, s) - n * 1.5
    line = [(root, 2.9), (root + (n * 6.2 + d * 3.2) * big, 1.9), (root + (n * 10.6 + d * 1.2) * big, 0)]
    w = [[p + (side * sin(tau * q / 3) + d * cos(tau * q / 3)) * r for q in range(3)] for p, r in line]
    g = m.group()
    for q in range(3):
        o = (q + 1) % 3
        # The same paint at the same corner, so the corners are shared: there are a great many of these.
        m.f(hooks, [w[0][q], w[0][o], w[1][o], w[1][q]], "hook", [(q / 2, 0), (o / 2, 0), (o / 2, 0.55), (q / 2, 0.55)], smooth=g, flip=True)
        m.f(hooks, [w[1][q], w[1][o], w[2][0]], "hook", [(q / 2, 0.55), (o / 2, 0.55), (0.5, 1)], smooth=g, flip=True)

# The basket: seven long bracts from the root of the stem, out and forward. Twice as long as anybody needs.
for k, (deg, size) in enumerate(((0, 1.08), (43, 0.98), (-47, 1.0), (88, 0.92), (-84, 0.86), (127, 0.6), (-131, 0.63))):
    a = tau * deg / 360
    r = vec((sin(a), cos(a), 0))
    side = vec((cos(a), -sin(a), 0))
    base = m.joint(f"Bract{k}A", body, r * 9 + vec((0, 0, -33)))
    curve = [(0, 0), (16, 2), (30, 13), (39, 29), (45, 46), (54, 61), (67, 71)]  # out from the axis, forward
    curve = [(x * size, z * size) for x, z in curve]
    x, z = curve[3]
    tip = m.joint(f"Bract{k}B", base, r * x + vec((0, 0, z)))
    rings = []
    for i, (x, z) in enumerate(curve):
        q = i / (len(curve) - 1)
        p = r * x + vec((0, 0, z))
        i0, i1 = max(0, i - 1), min(len(curve) - 1, i + 1)
        d = (r * (curve[i1][0] - curve[i0][0]) + vec((0, 0, curve[i1][1] - curve[i0][1]))).normalized()
        n = side.cross(d).normalized()
        w = [4.4, 5.2, 5.0, 4.2, 3.3, 2.1, 0.25][i] * mix(0.8, 1, size)
        pts = [p + side * w, p + n * w * 0.62, p - side * w, p - n * w * 0.3]
        held = (lambda v: Pin((base, v, 1))) if i < 3 else (lambda v: Pin((base, v, 1), (tip, tip.local.inverted() @ v, 1))) if i == 3 else (lambda v: Pin((tip, tip.local.inverted() @ v, 1)))
        rings.append([held(v) for v in pts])
    m.rings(base, rings, "bract", parts=[("bract", 0, 2, 0, 1), ("bract", 2, 4, 1, 0)], smooth=True)
    # Thorns on the outside of it.
    for i, sgn in ((1, 1), (2, -1), (3, 1), (4, -1)):
        x, z = curve[i]
        at, j = r * x + vec((0, 0, z)), base if i < 3 else tip
        p = [at + side * sgn * 3, at + side * sgn * 3 + vec((0, 0, 5)), at + side * sgn * 8.5 + r * 3.5 + vec((0, 0, 5))]
        if j is tip:
            p = [tip.local.inverted() @ v for v in p]
        for flip in (False, True):
            m.f(j, p, "hook", [(0.2, 0.4), (0.7, 0.4), (0.5, 1)], flip=flip)

# The stem it was cut from, and the ferrule of the mill that had it.
stem = m.joint("Stem", body, (0, -1, -33))
m.tube(stem, "stem", [(0, 0, 4), (0, 1, -9), (0, 4, -19), (0, 9, -28)], [6, 4.4, 3.8, 3.6], 6, up=(0, 1, 0), smooth=True, lengthwise=True)
m.tube(stem, "brass", [(0, 6.4, -23.5), (0, 10.5, -31)], [5.2, 5.4], 8, up=(0, 1, 0), smooth=True, caps=("under", "under"))
for z, y, s in ((-7, 1, 1), (-12, 2, -1), (-16, 3, 1)):
    for flip in (False, True):
        m.f(stem, [(s * 3, y, z), (s * 3, y + 1, z - 4), (s * 8, y + 3, z)], "hook", [(0.2, 0.4), (0.7, 0.4), (0.5, 1)], flip=flip)

# A small cross face, set low, looking out from under everything.
head = m.joint("Head", body, (0, -9, 22))
line = [(-6, 0, 15.5, 14), (4, 0, 17.5, 16), (12, -0.5, 16.5, 14.5), (18, -2, 13, 11), (22.5, -3.5, 8, 7)]
H = 12
g = m.group()
rings = [[vec((w * sin(tau * q / H), y + h * cos(tau * q / H), z)) for q in range(H)] for z, y, w, h in line]
for i in range(len(line) - 1):
    v0, v1 = i / 4 * 0.98, (i + 1) / 4 * 0.98
    for q in range(H):
        o = (q + 1) % H
        f = lambda k: 0.5 + 0.5 * (((k + H / 2) % H) - H / 2) / (H / 2)
        uq, uo = f(q), f(q) + 1 / H
        m.f(head, [rings[i][q], rings[i + 1][q], rings[i + 1][o], rings[i][o]], "face", [(uq, v0), (uq, v1), (uo, v1), (uo, v0)], smooth=g)
m.f(head, rings[-1], "muzzle", [(0.5 + 0.5 * sin(tau * q / H), 0.5 - 0.5 * cos(tau * q / H)) for q in range(H)], smooth=0, flip=True)
for side, s in (("L", 1), ("R", -1)):
    socket = ry(s * 30) @ rx(-4)
    at = (s * 9.2, 3, 13)
    eye = m.joint(f"Eye{side}", head, at, socket)
    m.dome(eye, "eye", 7.2, n=9, deep=0.62)
    lid = m.joint(f"Lid{side}", head, at, socket @ rz(s * 13))
    rows = []
    for e in (30, 52, 74, 94):
        r = 7.9
        rows.append([vec((r * sin(tau * a / 360) * cos(tau * e / 360), r * sin(tau * e / 360), r * 0.74 * cos(tau * a / 360) * cos(tau * e / 360))) for a in (-86, -44, 0, 44, 86)])
    m.grid(lid, rows, "lid", vs=[1, 0.6, 0.3, 0], smooth=True)
    # Eyebrows: two hooks that have found something to do.
    brow = m.joint(f"Brow{side}", head, (s * 8.5, 12, 13))
    w = [[p + vec((0, sin(tau * q / 3), cos(tau * q / 3))) * r for q in range(3)] for p, r in ((vec((-s * 6.5, -1.5, 2.5)), 2.0), (vec((s * 1, 1.5, 3)), 1.7), (vec((s * 9.5, 6.5, 0)), 0.1))]
    m.rings(brow, w, "hook", smooth=True)

# Four twigs.
A, B = 16.5, 17
for fore, z in ((1, 13), (0, -15)):
    for side, s in (("L", 1), ("R", -1)):
        k = f"{'F' if fore else 'H'}{side}"
        hip, ankle = vec((s * 15, 27, z)), vec((s * 19, 3, z + (3 if fore else -4)))
        pole = vec((s * 0.8, 0.2, 1 if fore else -1)).normalized()
        d = ankle - hip
        half = d.length / 2
        d.normalize()
        bend = (pole - d * pole.dot(d)).normalized()
        knee = hip + d * half + bend * (A * A - half * half) ** 0.5
        thigh = m.joint(f"Thigh{k}", body, hip - vec((0, MID, 0)), aim(knee - hip, bend))
        shin = m.joint(f"Shin{k}", thigh, (0, -A, 0), thigh.world.to_3x3().to_4x4().inverted() @ aim(ankle - knee, bend))
        foot = m.joint(f"Foot{k}", shin, (0, -B, 0), shin.world.to_3x3().to_4x4().inverted())
        m.tube(thigh, "leg", [Pin((thigh, (0, 5, 0), 1)), Pin((thigh, (0, -8, 0), 1)), Pin((thigh, (0, -A, 0), 1), (shin, (0, 0, 0), 1)), Pin((shin, (0, -8, 0), 1)), Pin((shin, (0, -B, 0), 1))], [4.4, 3.2, 3.7, 2.5, 2.7], 5, smooth=True)
        m.lathe(foot, "leg", [(3, 2.6, 2.6, 0, 0), (-1, 3.8, 4.6, 0, 1), (-3, 3.4, 4.6, 0, 1.5)], n=6, smooth=True, caps=(None, "under"))

# Something it picked up. Not all of them.
p = egg(1.9, 0.36)
snag = m.joint("Snag", body, p)
n, d = out(1.9, 0.36)
for lean, long, wide in ((-0.4, 25, 6), (0.35, 19, 7)):
    top = [n * 8 + d * (lean * 10 + w * wide) for w in (-1, 0, 1)]
    rows = [top, [q + n * 2.5 + vec((0, -long * 0.5, 0)) for q in top], [q + vec((0, -long, lean * 8)) for q in top]]
    for flip in (False, True):
        m.grid(snag, rows, "snag", smooth=True, flip=flip)
m.joint("Mouth", head, (0, -8, 24))
loose = [j.name for j in m.joints if j.name[:3] in ("Thi", "Shi", "Foo", "Bra", "Sna", "Ste")]
m.bake(reach=26, strength=0.62, floor=False, skip=loose)
m.save()
