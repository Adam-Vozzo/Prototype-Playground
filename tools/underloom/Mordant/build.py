"""Build the Mordant: a newt with a skein along its back and a bag under its chin. 1.1 m. Run with Blender's Python.

What takes the dye is a material of its own ('dye'); the game colours it. Joints: Chest > Neck > Head > (Jaw > Sac, EyeL/R > LidL/R);
Loin, Tail0..4 trail aft (-Y aft, +Z up), and Crest0..5 stand on the back, one to each, so the skein can droop.
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fauna_kit import Model, Pin, aim, cos, mix, rx, ry, rz, sin, tau, vec

m = Model(__file__)
DYE = {"mat": "dye"}
chest = m.joint("Chest", None, (0, 11, 0))
aft = aim((0, 0, -1), (0, 1, 0))
LENS = [12, 14, 10, 10, 10, 11]
back = []
for i, n in enumerate(["Loin", "Tail0", "Tail1", "Tail2", "Tail3", "Tail4"]):
    back.append(m.joint(n, back[-1] if back else chest, (0, -LENS[i - 1], 0) if back else (0, 0, -8), None if back else aft))
STARTS = [sum(LENS[:i]) for i in range(7)]


def on(s, x, y):
    """A point s cm aft of the loin joint, x to the left, y above the spine; shared near a joint."""
    if s <= -4:
        return Pin((chest, (x, y, -8 - s), 1))
    i = max(k for k in range(6) if STARTS[k] <= max(s, 0))
    here = lambda j: (x, y, -8 - s) if j is chest else (-x, -(s - STARTS[back.index(j)]), y)
    lead = back[i - 1] if i else chest
    into = s - STARTS[i]
    t = min(1, max(0, 0.5 + into / 8))
    nxt = back[i + 1] if i < 5 else None
    if nxt and STARTS[i + 1] - s < 4:
        t = 0.5 - (STARTS[i + 1] - s) / 8
        return Pin((back[i], here(back[i]), 1 - t), (nxt, here(nxt), max(t, 0.001)))
    return Pin((back[i], here(back[i]), t), (lead, here(lead), 1 - t)) if t < 0.999 else Pin((back[i], here(back[i]), 1))


def rib(w, up, down, n=10):
    out = []
    for q in range(n):
        a = tau * q / n
        x, y = sin(a), cos(a)
        out.append((w * abs(x) ** 0.8 * (1 if x >= 0 else -1), (up if y > 0 else down) * abs(y) ** 0.9 * (1 if y > 0 else -1)))
    return out


# Trunk and tail: one skin, broad and low, then a tail that is all blade.
SKIN = [(-20, 6.6, 4.6, 5.0), (-13, 9.4, 6.0, 6.6), (-4, 10.4, 6.4, 7.6), (5, 9.8, 6.0, 7.4), (13, 7.6, 5.4, 6.0), (20, 4.4, 4.8, 4.8), (32, 2.8, 4.0, 4.4), (46, 1.8, 2.9, 3.4), (58, 1.0, 1.9, 2.4), (67, 0.3, 0.7, 0.9)]
rows = [[on(s, x, y) for x, y in rib(w, u, d)] for s, w, u, d in SKIN]
vs = [(s + 20) / 87 for s, *_ in SKIN]
m.rings(chest, rows, "hide", vs=vs, smooth=True, parts=[("hide", 0, 4, 0, 0.42), ("belly", 4, 6, 0, 1), ("hide", 6, 10, 0.58, 1)], **DYE)

# The skein: a sheet stood on edge from the neck to the tip, its upper edge on joints that can lie down.
crest = [m.joint(f"Crest{i}", j, (0, 0, 5) if j is chest else (0, -3, (4.6, 4.2, 3.4, 2.6, 1.6)[i - 1]), None if j is chest else aft.inverted()) for i, j in enumerate([chest, *back[:5]])]
TOP = [(-19, 0.5), (-13, 7), (-5, 11), (4, 13), (13, 12), (22, 13.5), (33, 14), (45, 12), (57, 8.5), (69, 1)]


def up(s, y, lean):
    base = on(s, 0, y)
    i = min(range(6), key=lambda k: abs((-9 if k == 0 else STARTS[k - 1] + 3) - s))
    j = crest[i]
    q = m.place(chest, base)[0] + vec((lean, 0, 0))
    return Pin((j, j.world.inverted() @ q, 1))


root = [on(s, 0, (4.2, 5.4, 6, 5.8, 5.2, 4.4, 3.6, 2.6, 1.6, 0.6)[i]) for i, (s, _) in enumerate(TOP)]
tip = [up(s, (4.2, 5.4, 6, 5.8, 5.2, 4.4, 3.6, 2.6, 1.6, 0.6)[i] + h, 0.8 * (-1) ** i) for i, (s, h) in enumerate(TOP)]
us = [(s + 19) / 88 for s, _ in TOP]
m.grid(chest, [tip, root], "skein", us=us, vs=[0, 1], **DYE)
low = [on(s, 0, -d) for s, d in ((20, 4), (33, 9), (46, 9.5), (58, 7), (69, 1))]
high = [on(s, 0, -d) for s, d in ((20, 3), (33, 3.6), (46, 2.8), (58, 1.8), (69, 0.5))]
m.grid(chest, [high, low], "skein", us=[0.1, 0.3, 0.5, 0.7, 0.9], vs=[0.9, 0.3], **DYE)
# One hank has come off the hook and hangs down its left side.
hank = m.joint("Hank", crest[2], (0, 4, 0))
for f, x in ((False, 0), (True, 0.4)):
    m.grid(hank, [[(1 + x, 3, 3.4), (1 + x, 3, -3.4)], [(6 + x, 2, 3.8), (6 + x, 2, -3.8)], [(11 + x, -5, 3.2), (11 + x, -5, -3.4)], [(12.4 + x, -13, 2.2), (12.4 + x, -13, -2.6)]], "skein", us=[0.13, 0.36], vs=[1, 0.7, 0.4, 0], flip=f, **DYE)

# Head: a spade. The lid of it stays the colour it was born.
neck = m.joint("Neck", chest, (0, 0, 13))
head = m.joint("Head", neck, (0, 0.6, 6))
m.rings(neck, [
    [Pin((chest, (x, y, 11.5), 1)) for x, y in rib(6.8, 4.8, 5.1)],
    [Pin((neck, (x, y, 3), 1)) for x, y in rib(7.4, 4.6, 4.8)],
    [Pin((head, (x, y - 0.4, 2), 1)) for x, y in rib(8.4, 4.6, 2.4)],
], "hide", vs=[0, 0.08, 0.16], smooth=True, **DYE)  # fmt: skip
LOBE = [(0, 8.4, 4.4), (5, 10.4, 5.0), (10, 10.6, 4.4), (15, 8.6, 3.4), (19, 5.0, 2.4), (20.6, 1.6, 1.2)]
over = [[(w * sin(tau * (k / 8 - 0.5) / 2), h * max(0, cos(tau * (k / 8 - 0.5) / 2)) ** 0.8 - 0.8, z) for k in range(9)] for z, w, h in LOBE]
g = m.group()
for a, b in zip(over, over[1:]):
    for k in range(8):
        pts = [a[k], a[k + 1], b[k + 1], b[k]]
        m.f(head, pts, "crown", [(0.5 + p[0] / 22, p[2] / 21) for p in pts], smooth=g, flip=True)
m.f(head, over[-1], "crown", [(0.5, 0.98)] * 9)
m.grid(head, [[(-w * 0.96, -0.8, z), (0, -0.3, z), (w * 0.96, -0.8, z)] for z, w, _ in LOBE], "gum")
jaw = m.joint("Jaw", head, (0, -1.0, 1))
UNDER = [(-1, 8.0, 3.0), (4, 9.8, 3.4), (9, 10.0, 3.0), (14, 8.0, 2.4), (17.6, 4.6, 1.6), (19.2, 1.4, 0.7)]
m.rings(jaw, [[(w * cos(tau * k / 14), -d * sin(tau * k / 14), z) for k in range(8)] + [(w * 0.5, 0.1, z), (-w * 0.5, 0.1, z)][::-1] for z, w, d in UNDER], "hide", vs=[0.1, 0.14, 0.18, 0.22, 0.26, 0.3], smooth=True, **DYE)
m.grid(jaw, [[(-w * 0.94, 0.14, z), (0, -0.2, z), (w * 0.94, 0.14, z)] for z, w, _ in UNDER], "gum", flip=True)
m.tube(jaw, "gum", [(0, 0.4, 4), (0, 1.0, 9), (0.8, 0.8, 14)], [(3, 1.2), (3.4, 1.2), (1.6, 0.6)], 6, up=(0, 1, 0), caps=("gum", "gum"))
# The bag under its chin. It is a dye bag: drawn in by a cord, and full.
sac = m.joint("Sac", jaw, (0, -1.6, 5))
bag = [(0.4, 7.6, 8.0), (-1.4, 8.2, 8.6), (-3.6, 7.4, 7.8), (-5.4, 5.0, 5.4), (-6.4, 1.6, 1.8)]
m.lathe(sac, "sac", bag, n=10, smooth=True, caps=(None, "sac"), **DYE)
m.lathe(sac, "glow", [(y * 1.04 - 0.2, w * 1.035, d * 1.035) for y, w, d in bag[1:]], n=10, smooth=True, caps=(None, "glow"), mat="glow")
m.lathe(sac, "cord", [(0.5, 7.6, 8.0), (-0.3, 8.5, 8.9), (-1.0, 7.9, 8.3)], n=10)
m.tube(sac, "cord", [(7.8, -0.4, 3), (9.6, -2.4, 4), (9.8, -5.4, 3.6)], [0.5, 0.5, 0.35], 4)
for side, s in (("L", 1), ("R", -1)):
    out = ry(s * 52) @ rx(-24)
    at = vec((s * 6.6, 3.6, 6.4))
    m.lathe(head, "crown", [(0, 3.7, 3.7), (1.6, 3.5, 3.5), (2.4, 3.0, 3.0)], n=8, at=at - (out @ vec((0, 0, 1.6))), turn=out @ rx(90))
    eye = m.joint(f"Eye{side}", head, at, out)
    m.dome(eye, "eye", 3.1, n=8, deep=0.95)
    lid = m.joint(f"Lid{side}", eye, (0, 0, 0))
    # Half a cap: upper half of a ball, shut by turning it down.
    cap = [[(3.45 * cos(p) * sin(a), 3.45 * sin(a) * 0 + 3.45 * cos(a), 3.45 * sin(p) * sin(a)) for p in [k * tau / 8 for k in range(5)]] for a in (0.12, 0.8, 1.5)]
    m.grid(lid, cap, "lid", smooth=True, flip=True)

# Legs: short, bent, with hands that would like to help.
def ring(y, r, n=6):
    return [vec((r * sin(tau * i / n), y, r * cos(tau * i / n))) for i in range(n + 1)]


A, B = 9.0, 9.0
for name, j, hip, foot in (("F", chest, (7.4, 9.4, 5), (17.0, 0, 9)), ("H", back[0], (7.0, 9.0, -13), (16.0, 0, -16))):
    for side, s in (("L", 1), ("R", -1)):
        world = vec((s * hip[0], hip[1], hip[2]))
        ankle = vec((s * foot[0], 1.6, foot[2]))
        to = ankle - world
        d = min(to.length, A + B - 0.4)
        c = d / 2 / A
        pole = vec((s * 0.5, 1, -0.3 if name == "H" else 0.1))
        u = to.normalized()
        p = (pole - u * pole.dot(u)).normalized()
        knee = u * (A * c) + p * (A * (1 - c * c) ** 0.5)
        upj = j.world.inverted()
        femur = m.joint(f"Femur{name}{side}", j, upj @ world, upj.to_3x3().to_4x4() @ aim(knee, pole))
        m.grid(femur, [[r[i] for r in (ring(2.5, 2.8), ring(-1, 4.2), ring(-6, 3.3), ring(-9.4, 2.7))] for i in range(7)], "limb", us=[0, 0.3, 0.7, 1], smooth=True, **DYE)
        shin = femur.world.inverted() @ (world + u * d) - vec((0, -A, 0))
        tibia = m.joint(f"Tibia{name}{side}", femur, (0, -A, 0), aim(shin, (0, 0, 1)))
        m.grid(tibia, [[r[i] for r in (ring(1.4, 2.4), ring(-2, 3.0), ring(-7, 2.1), ring(-9.6, 2.2))] for i in range(7)], "limb", us=[0, 0.3, 0.8, 1], smooth=True, **DYE)
        hand = m.joint(f"Tip{name}{side}", tibia, (0, -B, 0), tibia.world.to_3x3().to_4x4().inverted() @ ry(s * (62 if name == "F" else 96)))
        # Palm, and four fingers with a bead at the end of each.
        m.lathe(hand, "limb", [(1.2, 2.2, 2.0), (0.2, 3.1, 2.9, 0, 0.6), (-1.5, 3.0, 3.0, 0, 0.8)], n=6, caps=("limb", None), **DYE)
        for k, a in enumerate((-58, -20, 18, 54)):
            q = ry(a)
            n = (5.0, 6.6, 6.8, 5.2)[k]
            m.tube(hand, "limb", [q @ vec((0, -0.8, 1.6)), q @ vec((0, 0.1, 1.6 + n * 0.55)), q @ vec((0, -1.1, 1.6 + n))], [(1.1, 0.9), (0.85, 0.8), (0.9, 0.6)], 4, up=(0, 1, 0), **DYE)
            m.lathe(hand, "crown", [(0.3, 0.7, 0.7), (-0.4, 1.45, 1.45), (-1.4, 1.1, 1.1)], n=5, at=q @ vec((0, -0.1, 1.9 + n)), caps=("crown", None))
        if name == "H" and side == "L":
            # Its ticket. Whoever tied it on meant to come back.
            m.lathe(tibia, "cord", [(-6.6, 2.5, 2.5), (-7.4, 3.0, 3.0), (-8.2, 2.5, 2.5)], n=6)
            tag = m.joint("Tag", tibia, (0, -7.4, 2.8), tibia.world.to_3x3().to_4x4().inverted())
            m.tube(tag, "cord", [(0, 0, 0), (0.6, -1.4, 0.8)], 0.3, 4)
            m.box(tag, "brass", (0.8, -4.4, 1.0), (4.4, 6.2, 0.5), ry(70) @ rx(8), sides="brass")
m.bake(reach=16, strength=0.62, skip=("Hank", "Tag"))
m.save()
