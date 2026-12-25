"""Build the Scald: a held breath. Pudding cloth tied at the neck, with a face in it, and curtain weights to keep it honest."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fauna_kit import Model, Pin, clamp, cos, ease, rx, ry, sin, tau, vec

m = Model(__file__)
NECK = 40
tie = m.joint("Tie", None, (0, NECK, 0))
# Full to bursting is how it is built; the rig lets the air out.
bag = m.joint("Bag", tie, (0, 1, 0))
crown = m.joint("Crown", bag, (0, 52, 0))
# height above the string, radius
ROWS = [(0, 5), (4, 13), (13, 27), (27, 40), (44, 47), (61, 45.5), (76, 37), (87, 24), (93, 10)]
N = 16


def hold(p):
    """Between the bag and its crown."""
    k = ease(clamp((p.y - 26) / 46))
    parts = [(bag, p, 1 - k), (crown, p - vec((0, 52, 0)), k)]
    return Pin(*(q for q in parts if q[2] > 0.01))


def skin(y, r, a, out=0.0):
    # Eight gores: it bulges between the seams.
    r = r * (1 + 0.035 * abs(sin(a * 4 + tau / 4))) + out
    return hold(vec((r * sin(a), y, r * cos(a))))


rings = [[skin(y, r, tau * (k / N - 0.5)) for k in range(N)] for y, r in reversed(ROWS)]
m.rings(bag, rings, "bag", vs=[1 - y / 93 for y, _ in reversed(ROWS)], smooth=True, caps=("bag", None))
# Between the stitches, when it is about to go, the light gets out.
for g in range(8):
    a = tau * ((g + 0.5) / 8 - 0.5)
    rows = []
    for y, r in ROWS[1:-1]:
        w = 1.1 / max(r, 6)
        rows.append([skin(y, r, a - w, 0.7), skin(y, r, a + w, 0.7)])
    m.grid(bag, rows, "glow", mat="glow", flip=True)

# The face is where the cloth is tightest. It gets wider the more there is behind it.
def on(y, a, out=0.0):
    for (y0, r0), (y1, r1) in zip(ROWS, ROWS[1:]):
        if y0 <= y <= y1:
            r = r0 + (r1 - r0) * (y - y0) / (y1 - y0) + out
            return vec((r * sin(a), y, r * cos(a)))


for side, s in (("L", 1), ("R", -1)):
    a = s * 0.62
    eye = m.joint(f"Eye{side}", bag, tuple(on(33, a, -0.6)), ry(s * 35) @ rx(24))
    m.dome(eye, "eye", 6.4, n=8, deep=0.5, swell=((0, 1), (0.55, 0.84), (0.9, 0.4)))
    lid = m.joint(f"Lid{side}", eye, (0, 0, -0.8))
    rows = []
    for t in (0, 0.5, 1):
        b = t * tau * 0.24
        rows.append([vec((7.3 * sin(h) * 1.02, 7.3 * cos(h) * cos(b), 7.3 * cos(h) * sin(b) * 0.62 + 0.4)) for h in (-1.35, -0.8, 0, 0.8, 1.35)])
    m.grid(lid, rows, "lid", smooth=True, flip=True)
lips = m.joint("Lips", bag, tuple(on(19, 0, -0.4)), rx(38))
m.dome(lips, "lips", 5.2, n=8, deep=0.7, swell=((0, 1), (0.8, 0.72), (1.0, 0.4), (0.55, 0.16)))

# The string, three times round, and what hangs out under it.
m.lathe(tie, "twine", [(4.2, 6.2, 6.2), (2.2, 7.4, 7.4), (-0.6, 7.2, 7.2), (-2.4, 5.4, 5.4)], n=10, smooth=True)
m.lathe(tie, "ruffle", [(-1.5, 5.6, 5.6), (-8, 11, 11), (-16, 19, 19)], n=16, warp=lambda p, i, a: (p[0] * (1 + 0.16 * i * sin(a * 4)), p[1] + 1.8 * i * sin(a * 4 + 1), p[2] * (1 + 0.16 * i * sin(a * 4))), vs=[0, 0.45, 1], smooth=True)
# The two ends of it, with curtain weights: feet, on the days it has to walk.
for side, s in (("L", 1), ("R", -1)):
    a = m.joint(f"Cord{side}1", tie, (s * 6.5, -1, 1))
    b = m.joint(f"Cord{side}2", a, (0, -16, 0))
    c = m.joint(f"Foot{side}", b, (0, -16, 0))
    m.tube(a, "cord", [Pin((a, (0, 1, 0), 1)), Pin((a, (0, -9, 0), 1)), Pin((a, (0, -16, 0), 1), (b, (0, 0, 0), 1)), Pin((b, (0, -9, 0), 1)), Pin((b, (0, -16, 0), 1))], 1.1, 4)
    m.lathe(c, "weight", [(1.5, 1.4, 1.6), (0.4, 4.2, 5.2), (-5, 4.8, 6), (-6.6, 4.0, 5.2)], n=8, caps=("weight", "weight"), smooth=True)
m.joint("Grip", tie, (0, -10, 0))
m.bake(reach=30, strength=0.55, floor=False, skip=["FootL", "FootR", "CordL1", "CordR1", "CordL2", "CordR2"])
m.save()
