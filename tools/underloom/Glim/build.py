"""Build one Glim, nose along +z. The game draws it a dozen times over, so it is one joint and as little as will do."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fauna_kit import Model, rx, ry, rz, vec

m = Model(__file__)
b = m.joint("Fish", None, (0, 0, 0))
along = rx(90)
m.lathe(b, "glass", [(12.5, 3.6, 3.2), (9.5, 5.9, 5.2), (3.5, 7.0, 6.2), (-3, 5.4, 4.8), (-9, 2.0, 1.8)], n=8, turn=along, vs=[0, 0.16, 0.42, 0.72, 1], smooth=True, caps=(None, "glass"))
m.lathe(b, "cap", [(15.2, 0.9, 0.9), (14.4, 2.9, 2.6), (12.2, 4.1, 3.7)], n=8, turn=along, smooth=True, caps=("cap", None))
for s in (1, -1):
    e = ry(s * 62)
    p = vec((s * 4.4, 1.6, 10.6))
    m.f(b, [tuple(p + e @ vec(q)) for q in ((-1.7, -1.7, 0.2), (1.7, -1.7, 0.2), (1.7, 1.7, 0.2), (-1.7, 1.7, 0.2))], "eye", [(0, 1), (1, 1), (1, 0), (0, 0)])
    # What it rows with.
    m.f(b, [(s * 5.2, -2.2, 3.4), (s * 5.4, -1.2, -0.6), (s * 12.5, -5.2, -5.6), (s * 11.5, -6.8, -2.2)], "lace", [(0.1, 0), (0.6, 0), (0.6, 0.6), (0.1, 0.6)])
# The tail: two leaves, one a little longer than the other.
m.f(b, [(0, 1.6, -7.5), (0, 0, -7.5), (0, 1.2, -16), (0, 9.4, -23)], "lace", [(0.9, 0), (0.5, 0), (0.5, 0.55), (1, 1)])
m.f(b, [(0, 0, -7.5), (0, -1.6, -7.5), (0, -8.2, -20), (0, 1.2, -16)], "lace", [(0.5, 0), (0.1, 0), (0, 0.9), (0.5, 0.55)])
m.f(b, [(0, 5.4, 3), (0, 4.4, -4), (0, 9.8, -9), (0, 9.6, -5)], "lace", [(0, 0), (0.5, 0), (0.5, 0.6), (0.1, 0.55)])
m.bake(reach=4, strength=0.3, floor=False, skip=[])
m.save()
