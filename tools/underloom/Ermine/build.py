"""Build the Ermine: two metres of white animal that lives under the lint, and the lint it pushes up. Run with Blender's Python.

Joints: Base > Body > Chest > Neck > Head; Spine0..Spine9 trail aft from the chest (their -Y points aft, +Z up), the last
four are tail. Base > Drift0..Drift6 carry the ridge, which the game lays over wherever the back is.
"""

import sys
from pathlib import Path
from random import Random

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fauna_kit import Model, Pin, aim, cos, mix, rx, ry, rz, sin, tau, vec

m = Model(__file__)
rand = Random(4)
base = m.joint("Base")
body = m.joint("Body", base)
chest = m.joint("Chest", body, (0, 21, 0))
aft = aim((0, 0, -1), (0, 1, 0))
SEG, N = 16.0, 10
spine = []
for i in range(N):
    spine.append(m.joint(f"Spine{i}", spine[-1] if spine else chest, (0, -SEG, 0) if i else (0, -0.5, -14), None if i else aft))


def back(s, x, y):
    """A point s cm aft of the first spine joint, shared by the joints either side."""
    k = max(0.0, min(N - 0.001, s / SEG + 0.5))
    i = int(k)
    t = k - i
    t = t * t * (3 - 2 * t)
    lead = spine[i - 1] if i else chest
    p = lambda j: (x, y - 0.5, -14 - s) if j is chest else (-x, -(s - spine.index(j) * SEG), y)  # their X points the other way
    return Pin((lead, p(lead), 1 - t), (spine[i], p(spine[i]), t)) if 0.01 < t < 0.99 else Pin((spine[i] if t >= 0.5 else lead, p(spine[i] if t >= 0.5 else lead), 1))


def rib(w, up, down, n=10):
    """Half-width, height of the back, depth of the belly: flat under, round over."""
    out = []
    for q in range(n):
        a = tau * q / n
        x, y = sin(a), cos(a)
        out.append((w * (abs(x) ** 0.85) * (1 if x >= 0 else -1), (up if y > 0 else down) * y))
    return out


# Trunk, one skin from the collar to the root of the tail.
rows, vs = [], []
front = [(18, 9.0, 10, 9), (10, 14.5, 13, 12), (0, 17.5, 15, 14)]
for z, w, u, d in front:
    rows.append([Pin((chest, (x, y, z), 1)) for x, y in rib(w, u, d)])
    vs.append((18 - z) / 118)
for s, w, u, d in ((-4, 17.6, 15.4, 14.5), (10, 17, 15, 14.5), (26, 16.2, 14.2, 14), (42, 16, 14.4, 13.6), (58, 16.4, 15, 13), (72, 14, 13, 11.5), (84, 8.5, 8.5, 7.5), (94, 4.6, 4.8, 4.4)):
    rows.append([back(s, x, y) for x, y in rib(w, u, d)])
    vs.append((32 + s) / 126)
m.rings(chest, rows, "coat", vs=vs, smooth=True, caps=("coat", None))
# Tail: thin, then a brush that has been in the ink.
m.rings(chest, [[back(s, x, y) for x, y in rib(w, w, w, 6)] for s, w in ((92, 4.4), (108, 3.6), (124, 3.2), (134, 4.2))], "coat", vs=[0.6, 0.75, 0.9, 1], smooth=True)
m.rings(chest, [[back(s, x, y) for x, y in rib(w, w, w, 6)] for s, w in ((131, 3.4), (137, 6.8), (147, 7.2), (158, 4.6), (171, 0.4))], "ink", smooth=True)


def tuft(hold, at, d, long, wide, tile, uv=(0.2, 0.8)):
    """A lock of wool: a three-sided spike."""
    d = vec(d).normalized()
    side = d.cross(vec((0.31, 0.9, 0.22))).normalized()
    lift = side.cross(d)
    a = [vec(at) + (side * cos(tau * k / 3) + lift * sin(tau * k / 3)) * wide for k in range(3)]
    tip = vec(at) + d * long
    for k in range(3):
        m.f(chest, [hold(p) for p in (a[k], a[(k + 1) % 3], tip)], tile, [(uv[0], 0.15), (uv[1], 0.15), (0.5, 0.95)])


on_back = lambda p: back(-14 - p.z, p.x, p.y)
on_chest = lambda p: Pin((chest, tuple(p), 1))
for z, s, y, long in ((8, 13, -5, 11), (0, 16, -8, 12), (-20, 16.5, -8, 11), (-42, 15.5, -7, 10), (-62, 15.5, -5, 12), (-78, 12.5, -3, 11)):
    for q in (-1, 1):
        k = 1 + rand.uniform(-0.2, 0.2)
        tuft(on_chest if z > -14 else on_back, (q * s, y, z), (q * 0.55, -0.35, -1), long * k, 4.2, "skirt")
for z, y in ((-6, 14.5), (-34, 13.5), (-58, 14), (-74, 12.5)):
    tuft(on_back, (rand.uniform(-3, 3), y, z), (rand.uniform(-0.2, 0.2), 0.42, -1), 11, 4, "skirt")
for a in range(5):
    t = tau * a / 5
    tuft(on_back, (4 * sin(t), 4 * cos(t), -14 - 146), (sin(t) * 0.5, cos(t) * 0.5, -1), 16, 2.6, "ink")

# The reed it still carries from when it was a Shuttlejaw: three fans, folded flat until it means it.
for i, (seat, at) in enumerate(((chest, (0, 13.5, -4)), (spine[1], (0, 0, 13.2)), (spine[3], (0, 0, 13.6)))):
    fan = m.joint(f"Comb{i}", seat, at, None if seat is chest else aft.inverted())
    for k in range(3):
        h = (17, 21, 18)[i] - abs(k - 1) * 3
        z = 4 - k * 6
        x = (0.8, -0.6, 0.4)[k]
        m.tube(fan, "bone", [(x, -2, z), (x * 1.6, h * 0.55, z - 1.4), (x * 2.6, h, z - 5)], [(0.8, 1.3), (0.65, 1.0), 0.12], 4)
        m.tube(fan, "glow", [(x * 1.6, h * 0.55, z - 1.4), (x * 2.6, h * 1.03, z - 5.2)], [(0.85, 1.25), 0.2], 4, mat="glow")

# Neck and head. Small, for the hands it has.
neck = m.joint("Neck", chest, (0, 0.5, 15))
head = m.joint("Head", neck, (0, 1.0, 12))
hold = lambda j, x, y, z: Pin((j, (x, y, z), 1))
m.rings(neck, [
    [Pin((chest, (x, y + 0.4, 11), 1)) for x, y in rib(13, 12, 11)],
    [Pin((neck, (x, y, 4), 1)) for x, y in rib(10.4, 9.6, 9)],
    [Pin((neck, (x, y + 0.6, 11), 1), (head, (x, y - 0.4, -1), 1)) for x, y in rib(9.6, 8.6, 8)],
    [Pin((head, (x, y, 5), 1)) for x, y in rib(9.2, 8.0, 5.5)],
], "coat", vs=[0, 0.1, 0.2, 0.3], smooth=True)  # fmt: skip
paint = lambda p: (0.5 + p[0] / 23, 0.40 - (p[1] - 1) / 21 + max(0, p[2] - 8) * 0.018)
g = m.group()


def half(z, w, up, n=9):
    """Top of the muzzle: an arch from lip to lip."""
    return [(w * sin(tau * (k / (n - 1) - 0.5) / 2), up * cos(tau * (k / (n - 1) - 0.5) / 2) - 1, z) for k in range(n)]


arch = [half(4, 9.8, 9.0), half(11, 9.0, 8.4), half(18, 6.6, 6.6), half(25, 4.4, 4.8), half(29.5, 2.8, 3.2)]
for a, b in zip(arch, arch[1:]):
    for k in range(8):
        pts = [a[k], a[k + 1], b[k + 1], b[k]]
        m.f(head, pts, "face", [paint(p) for p in pts], smooth=g, flip=True)
m.f(head, arch[-1], "nose", [(0.5, 0.5)] * 9)
m.grid(head, [[(x * 0.95, -1.0, z) for x in (-w, 0, w)] for z, w in ((4, 9.8), (11, 9.0), (18, 6.6), (25, 4.4), (29.5, 2.8))], "gum")
m.grid(head, [[(x * 0.7, -1.3, z) for x in (-w, 0, w)] for z, w in ((5, 9), (12, 8), (20, 5.5))], "glow", mat="glow")
jaw = m.joint("Jaw", head, (0, -1.4, 4))
low = [(0, 9.4, 5.6), (8, 8.2, 5.2), (15, 5.8, 4.0), (21, 3.6, 2.8), (24.5, 1.8, 1.4)]
m.rings(jaw, [[(w * cos(tau * k / 12), -d * sin(tau * k / 12), z) for k in range(7)] + [(w * 0.5, -0.8, z), (0, -1.2, z), (-w * 0.5, -0.8, z)][::-1] for z, w, d in low], "coat", vs=[0, 0.05, 0.1, 0.15, 0.2], smooth=True, caps=(None, "gum"))
m.grid(jaw, [[(x * 0.86, 0.12, z) for x in (-w, 0, w)] for z, w, _ in low], "gum", flip=False)
for j, y, sgn, zs in ((head, -0.8, -1, ((9, 8.8), (15, 7.2), (21, 5.2), (26.5, 3.4))), (jaw, 0, 1, ((4, 8.4), (10, 6.8), (16, 4.8), (21, 3.0)))):
    for z, x in zs:
        for q in (-1, 1):
            m.tube(j, "bone", [(q * x, y, z), (q * (x - 0.6), y + sgn * 4.4, z + 1.2)], [(0.9, 1.0), 0.12], 4, up=(0, 0, 1))
# Nose: a rose of eleven feelers, always asking.
nose = m.joint("Nose", head, (0, 1.4, 29.5))
m.dome(nose, "nose", 2.8, n=6, deep=0.7)
for k in range(11):
    a = tau * k / 11
    long = 6.4 if k % 2 else 4.6
    d = vec((sin(a), cos(a), 0.62)).normalized()
    m.tube(nose, "nose", [d * 1.8, d * long * 0.6 + vec((0, 0, 0.6)), d * long + vec((0, 0, 2.4))], [0.9, 0.95, 0.5], 4)
for q in (-1, 1):  # ears, laid flat, and whiskers
    tuft(lambda p: hold(head, *p), (q * 7.4, 6.4, 5), (q * 0.35, 0.3, -1), 9, 3.2, "skirt")
    for k in range(3):
        m.tube(head, "bone", [(q * 4.4, 0.6 + k, 23), (q * (15 + k * 2), 1 + k * 4, 21 - k * 3)], [0.35, 0.08], 3)

# Hands: a pair of wool cards on arms too short for them.
for side, q in (("L", 1), ("R", -1)):
    arm = m.joint(f"Arm{side}", chest, (q * 13, -5, 5), aim((q * 0.75, -0.6, 0.25), (0, 0, 1)))
    hand = m.joint(f"Hand{side}", arm, (0, -14, 0), aim((q * 0.75, -0.6, 0.25), (0, 0, 1)).inverted())
    m.tube(arm, "coat", [(0, 3, 0), (0, -5, 0), (0, -14, 0)], [(6.5, 7), (5.4, 6), (4.4, 4.6)], 7, vs=[0, 0.1, 0.2], smooth=True, caps=("coat", None))
    # The card lies level: pins down, handle towards the wrist.
    m.box(hand, "board", (q * 7, -1.0, 4), (17, 2.2, 25), ry(q * 14), sides="board")
    m.f(hand, [ry(q * 14) @ vec((x, -2.3, z)) + vec((q * 7, 0, 4)) for x, z in ((-7.6, -11.6), (7.6, -11.6), (7.6, 11.6), (-7.6, 11.6))], "card")
    for k in range(5):
        x = -6.6 + k * 3.3
        a, b = (ry(q * 14) @ vec(p) + vec((q * 7, 0, 4)) for p in ((x, -0.6, 11.5), (x * 1.15, -3.4, 19.5)))
        m.tube(hand, "bone", [a, (a + b) / 2 + vec((0, 1.2, 0)), b], [(1.1, 0.9), (0.9, 0.8), 0.15], 4, up=(0, 1, 0))
    tuft(lambda p: hold(hand, *p), (q * 1, 1, -4), (q * 0.4, 0.3, -1), 9, 4, "skirt")
    leg = m.joint(f"Leg{side}", spine[4], (-q * 10, 2, -6), aft.inverted())
    m.tube(leg, "coat", [(0, 2, 0), (q * 5, -4, -1), (q * 6, -8, 2)], [(5.5, 7), (3.6, 4.2), (2.8, 3)], 6, vs=[0, 0.1, 0.2], smooth=True)
    m.tube(leg, "bone", [(q * 6, -8, 1), (q * 7, -9, 8), (q * 7.4, -9.6, 12)], [(2.6, 1.4), (2.2, 1.0), 0.3], 5, up=(0, 1, 0))

# The ridge: lint, shouldered up. Each Drift is a rib of it lying across its own X.
D = 7
drift = [m.joint(f"Drift{i}", base, (0, 0, 34 - i * 34)) for i in range(D)]
prof = [(-56, -2.5), (-40, 3.5), (-22, 15), (-7, 21.5), (7, 21.5), (22, 15), (40, 3.5), (56, -2.5)]
ribs = [[hold(drift[0], x * 0.12, -2, 34) for x, _ in prof]]
for i, k in enumerate((0.72, 1, 1, 0.92, 0.8, 0.62, 0.4)):
    ribs.append([hold(drift[i], x * (0.62 + 0.38 * k), y * k + (rand.uniform(-1.4, 1.4) if y > 0 else 0), rand.uniform(-3, 3)) for x, y in prof])
ribs.append([hold(drift[-1], x * 0.2, -2, -44) for x, _ in prof])
m.grid(base, ribs, "lint", us=[0, 0.1, 0.28, 0.44, 0.56, 0.72, 0.9, 1], vs=[(k % 5) / 4 if k < 5 else (k - 4) / 4 for k in range(9)], smooth=True)
m.bake(reach=26, strength=0.6, skip=tuple(f"Drift{i}" for i in range(D)))
m.save()
