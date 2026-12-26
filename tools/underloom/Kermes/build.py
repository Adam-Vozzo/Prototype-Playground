"""Build the Kermes: a pincushion with six legs folded under it, which it is hoping you won't mention."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fauna_kit import Model, cos, rx, ry, rz, sin, tau, vec

m = Model(__file__)
body = m.joint("Body", None, (0, 4.5, 0))
rows = [(14.2, 2.4), (15.6, 6), (14.6, 10.2), (10.6, 14), (5.6, 15.2), (1.4, 12.8), (-0.8, 8)]
pull = lambda p, i, a: (p[0] * (0.86 + 0.16 * abs(sin(a * 4))), p[1] * (0.95 + 0.06 * abs(sin(a * 4))), p[2] * (0.86 + 0.16 * abs(sin(a * 4))))
m.lathe(body, "velvet", [(y, r, r) for y, r in rows], n=16, warp=pull, vs=[0, 0.12, 0.3, 0.52, 0.72, 0.9, 1], smooth=True, caps=("velvet", "under"))
for k in range(6):
    a = k * tau / 6 + 0.2
    q = ry(a * 360 / tau)
    long = 7.6 if k != 2 else 4.4
    pts = [q @ vec(p) for p in ((-2.2, 14.6, 0.2), (2.2, 14.6, 0.2), (2.6, 16.2, long * 0.55), (-2.6, 16.2, long * 0.55))]
    m.f(body, pts, "leaf", [(0.1, 0), (0.9, 0), (1, 0.5), (0, 0.5)])
    tip = q @ vec((0, 14.6 if k % 2 else 17.6, long))
    m.f(body, [pts[3], pts[2], tip], "leaf", [(0, 0.5), (1, 0.5), (0.5, 1)])
# Somebody else's pins.
for a, tilt, h in ((40, 26, 9.5), (-105, 44, 7)):
    j = ry(a) @ rx(tilt)
    m.tube(body, "steel", [tuple(j @ vec((0, 11, 0))), tuple(j @ vec((0, 15 + h, 0)))], 0.38, 3)
    m.lathe(body, "bead", [(15.4 + h, 0.6, 0.6), (16.4 + h, 1.5, 1.5), (17.8 + h, 1.4, 1.4), (18.6 + h, 0.4, 0.4)], n=6, turn=j, smooth=True, caps=("bead", None))
for side, s in (("L", 1), ("R", -1)):
    e = m.joint(f"Eye{side}", body, tuple(ry(s * 17) @ vec((0, 5.4, 14.4))), ry(s * 17) @ rx(-4))
    m.dome(e, "eye", 1.75, n=6, deep=0.6, swell=((0, 1), (0.6, 0.8), (0.95, 0.35)))
    for k, z in enumerate((36, 88, 140)):
        q = ry(s * z)
        leg = m.joint(f"Leg{side}{k + 1}", body, tuple(q @ vec((0, 0.6, 10.5))), q)
        # Out, and down to a point, as if on tiptoe.
        m.tube(leg, "leg", [(0, 0, -1), (0, 1.6, 4.2), (0, -5.0, 6.6)], [1.7, 1.5, 0.35], 4)
m.joint("Grip", body, (0, 0, 0))
m.bake(reach=12, strength=0.6, floor=True, skip=[j.name for j in m.joints if j.name.startswith("Leg")])
m.save()
