"""Build the Moth: a bedspread that fell in love with a lamp. Seventy centimetres of wing and very little else."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fauna_kit import Model, Pin, cos, rx, ry, rz, sin, tau, vec

m = Model(__file__)
body = m.joint("Body", None, (0, 9, 0))


def hoop(n, z, w, d, y):
    return [vec((w * sin(tau * (k / n - 0.5)), y + d * cos(tau * (k / n - 0.5)), z)) for k in range(n)]


# A bolster, fat in the middle.
rows = [(-19, 0.9, 0.9, -1.6), (-14, 3.6, 3.4, -1.0), (-6, 5.2, 5.0, 0), (2, 5.4, 5.4, 0.6), (7, 4.2, 4.2, 1.0)]
m.rings(body, [hoop(7, *r) for r in rows], "fluff", vs=[1, 0.8, 0.5, 0.2, 0], smooth=True, caps=(None, "fluff"))
head = m.joint("Head", body, (0, 1.8, 8))
m.rings(head, [hoop(8, -1.0, 6.6, 6.2, 0.4), hoop(8, 1.6, 4.6, 4.4, 0.2)], "ruff", repeat=2, vs=[1, 0], smooth=True)
skull = [hoop(8, 0, 3.9, 3.8, 0), hoop(8, 3.6, 4.3, 4.0, -0.1), hoop(8, 6.0, 3.0, 2.8, -0.6)]
soft = m.group()
flat = lambda p: (0.5 + p.x / 9.4, 0.45 - p.y / 9.0)
for a, b in zip(skull, skull[1:]):
    for k in range(8):
        o = (k + 1) % 8
        pts = [a[k], a[o], b[o], b[k]]
        m.f(head, pts, "face", [flat(p) for p in pts], smooth=soft, flip=True)
m.f(head, skull[-1], "face", [flat(p) for p in skull[-1]], smooth=soft, flip=True)
for side, s in (("L", 1), ("R", -1)):
    m.dome(head, "eye", 2.5, at=(s * 3.2, 0.5, 3.8), turn=ry(s * 48) @ rx(-6), n=7, deep=0.7, swell=((0, 1), (0.6, 0.82), (0.95, 0.35)))
    # Antennae are combs, for the look of the thing.
    ant = m.joint(f"Comb{side}", head, (s * 1.7, 3.3, 2.6), rz(-s * 34) @ rx(24))
    leaf = [[vec((x * 3.6, y, 1.8 * (y / 15) ** 2 + 0.5 * abs(x))) for x in (-1, 0, 1)] for y in (0, 7.5, 15)]
    m.grid(ant, leaf, "comb", us=[0, 0.5, 1], vs=[0, 0.5, 1], smooth=True)

# Wings: (step out along x, leading edge z, trailing edge z). The outer half hangs on a second joint so the cloth can lag.
FORE = ((0, 5, 1), (13, 9, -7), (27, 10.5, -12), (39, 6, -10), (46, -1, -6))
HIND = ((0, -1, -5), (9, -1, -17), (19, -4, -26), (28, -11, -28), (32, -19, -25))
for side, s in (("L", 1), ("R", -1)):
    for name, prof, tile, at, half in (("Fore", FORE, "fore", (3.2, 3.4, 4), 20), ("Hind", HIND, "hind", (3.2, 2.6, 0), 14)):
        a = m.joint(f"{name}{side}1", body, (s * at[0], at[1], at[2]))
        b = m.joint(f"{name}{side}2", a, (s * half, 0, 0))
        out = prof[-1][0]
        rows = []
        for x, lead, trail in prof:
            k = min(1, max(0, (x - half * 0.55) / (half * 0.9)))
            row = []
            for c in range(4):
                t = c / 3
                puff = 1.5 * sin(t * tau / 2) * sin(min(1, x / out) * tau / 2.4)
                p = vec((s * x, puff, lead + (trail - lead) * t))
                parts = [(a, p, 1 - k), (b, p - vec((s * half, 0, 0)), k)]
                row.append(Pin(*(e for e in parts if e[2] > 0)))
            rows.append(row)
        m.grid(a, rows, tile, us=[0.02, 0.34, 0.67, 0.98], vs=[x / out for x, _, _ in prof], smooth=True, flip=s > 0)
    # Three legs a side, one of them real.
    for k, z in enumerate((5, 1.5, -2)):
        m.tube(body, "leg", [(s * 2.6, -3.4, z), (s * (5.4 + k * 0.4), -5.4, z + 2 - k * 2), (s * (6.4 + k * 0.6), -8.8, z + 3 - k * 3)], [0.5, 0.42, 0.3], 3)
m.joint("Grip", body, (0, -9, 0))
m.bake(reach=14, strength=0.5, floor=False, skip=[j.name for j in m.joints if j.name[:4] in ("Fore", "Hind")])
m.save()
