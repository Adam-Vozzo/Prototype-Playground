"""Rook • breaker of booms. Build with Blender in factory startup."""

import sys
from math import cos, pi, radians, sin, tau
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from packet import (
    Skin,
    V,
    direction,
    identity,
    joint,
    publish,
    rx,
    ry,
    rz,
    setup,
    track,
)

sc = setup(__file__)
root = joint("Breakwater warden", neutral=identity)
chest = joint(
    "Breath",
    root,
    (0, 350, 0),
    ry(-8),
    identity,
    lambda t: rx(0.72 * sin(t)) @ rz(0.48 * sin(t)),
)
skull = joint(
    "Watch",
    chest,
    (0, 276, 28),
    ry(-3) @ rx(1.8) @ rz(-2),
    identity,
    lambda t: ry(-3 * sin(t)) @ rx(1.2 * sin(t * 2)),
)


def path(obj, rows, tex, axis=(0, 0, 1), n=6, shade=1, repeat=1, caps="ink"):
    """Transport elliptical rings along fur clumps, rope, teeth and hooks."""
    rings, light = [], []
    pts = [V(row[:3]) for row in rows]
    for i, pt in enumerate(pts):
        w, h = rows[i][3:5]
        k = shade * (rows[i][5] if len(rows[i]) == 6 else 1)
        tangent = pts[max(0, i - 1)] - pts[min(i + 1, len(pts) - 1)]
        u = tangent.cross(V(axis)).normalized()
        v = u.cross(tangent).normalized()
        assert v.length > 0.99
        angles = [tau * (j / n - 0.5) for j in range(n + 1)]
        rings.append([pt + u * (w * sin(a)) + v * (h * cos(a)) for a in angles])
        light.append([k * (0.81 + 0.17 * cos(a) - 0.11 * sin(a)) for a in angles])
    for i in range(repeat):
        a, b = n // repeat * i, n // repeat * (i + 1) + 1
        obj.grid([r[a:b] for r in rings], tex, light=[r[a:b] for r in light])
    if caps:
        obj.f(rings[0][:-1], caps, light=shade)
        obj.f(rings[-1][::-1][1:], caps, light=shade)
    return rings


def lock(obj, tex, base, bend, tip, w, d, k=1, axis=(0, 0, 1)):
    path(
        obj,
        [
            (*base, w * 0.78, d * 0.86, 0.81),
            (*bend, w, d, 1.08),
            (*tip, 0.6, 0.45, 0.78),
        ],
        tex,
        axis,
        6,
        k,
    )


# Match painting coordinates across the forehead, orbital ridge and cheek arc.
head = Skin("Storm mask", skull)
rings = []
shades = []
for y, w, d, z, val in [
    (65, 8, 7, -6, 0.92),
    (59, 37, 32, -4, 1.09),
    (44, 56, 46, -2, 1.05),
    (27, 64, 53, 0, 1.09),
    (18, 65, 56, 0, 1),
    (11, 64, 51, 0, 0.96),
    (2, 66, 52, 0, 1.03),
    (-10, 69, 53, 0, 0.98),
    (-25, 62, 50, -2, 0.97),
    (-43, 48, 40, -4, 0.82),
    (-55, 28, 30, -5, 0.57),
]:
    row, light = [], []
    for j in range(17):
        a = tau * (j / 16 - 0.5)
        x = w * sin(a)
        forward = d * cos(a)
        if forward > 0:
            forward += sin(2 * a) ** 2 * 6
        row.append((x, y, z + forward))
        light.append(val * (0.88 + 0.16 * cos(a) - 0.03 * sin(a)))
    rings.append(row)
    shades.append(light)
for j in (0, 12):
    head.grid(
        [r[j : j + 5] for r in rings], "pelt", light=[r[j : j + 5] for r in shades]
    )
for i in range(len(rings) - 1):
    for j in range(4, 12):
        ij = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
        quad = [rings[a][b] for a, b in ij]
        head.f(
            quad,
            "mask",
            [(0.5 + x / 138, (65 - y) / 120) for x, y, z in quad],
            [shades[a][b] for a, b in ij],
        )
head.f(rings[0][:-1], "coal")
head.f(rings[-1][:-1][::-1], "ink")
head.finish(smooth=True, recalc=True)

# Lengthwise rows follow the muzzle. The line of the mouth rises towards the cheeks.
jaw = Skin("Salt muzzle", skull)


# Keep the lower teeth and the paired clumps of beard on the actual hinge.
mandible = (0, -33, 29)
hinge = joint("Call", skull, mandible, identity, identity)
chin = Skin("Chin", hinge, -V(mandible))


def muzzle(rows, tex, part=jaw):
    rings, light = [], []
    for z, y, w, h, c in rows:
        a = [tau * (j / 12 - 0.5) for j in range(13)]
        rings.append([(w * sin(t), y + h * cos(t), z) for t in a])
        light.append([c * (0.84 + 0.21 * cos(t) - 0.04 * sin(t)) for t in a])
    part.grid(rings, tex, light=light)
    part.f(rings[0][:-1], "ink")
    part.f(
        rings[-1][:-1][::-1], "bone" if tex in {"snout", "salt"} else "ink", light=0.86
    )
    return rings


muzzle(
    [
        (25, -12, 48, 21, 0.89),
        (49, -13, 37, 21, 1.02),
        (64, -13, 29, 18, 1),
        (84, -15, 27, 16, 1.06),
        (99, -16, 25, 15, 1.05),
        (104, -18, 19, 12, 0.96),
        (106, -14, 2, 4, 0.93),
    ],
    "snout",
)
muzzle(
    [
        (25, -28, 43, 12, 0.81),
        (53, -31, 35, 13, 0.91),
        (75, -31, 26, 10, 0.86),
        (94, -31, 24, 9, 0.95),
        (100, -30, 19, 6, 0.94),
    ],
    "ink",
)
muzzle(
    [
        (25, -40, 43, 17, 0.64),
        (50, -37, 34, 15, 0.91),
        (72, -39, 26, 12, 0.85),
        (91, -40, 24, 10, 0.91),
        (98, -40, 17, 7, 0.84),
        (101, -38, 0.6, 0.6, 0.84),
    ],
    "salt",
    chin,
)
# The dark, inset mouth lining rises as the jaw opens. Its edge remains
# behind the white whisker plane and teeth even at full extension.
muzzle(
    [(28, -31, 34, 8, 0.78), (59, -30, 31, 8, 0.78), (90, -33, 21, 4, 0.8)], "ink", chin
)
# Black nose pad with a bevel and a downward centre point.
nose = []
for z, y, w, h in [(95, -8, 16, 8), (104, -7, 21, 12), (111, -8, 17, 10)]:
    nose.append(
        [
            (x * w, y + v * h, z)
            for x, v in [
                (-1, 0.3),
                (-0.77, 0.92),
                (0, 1),
                (0.77, 0.92),
                (1, 0.3),
                (0.75, -0.6),
                (0, -1.12),
                (-0.75, -0.6),
                (-1, 0.3),
            ]
        ]
    )
jaw.grid(nose, "ink", light=[[0.77] * 9, [1.2] * 9, [1] * 9])
jaw.f(nose[0][:-1], "ink")
jaw.f(
    nose[-1][:-1][::-1],
    "nose",
    [(0.5 + x / 35, 0.5 + (-8 - y) / 22.4) for x, y, z in nose[-1][:-1][::-1]],
)
for s in (-1, 1):
    for x, y, z, h, w in [
        (23, -21, 85, 20, 5.8),
        (27, -22, 69, 10, 4),
        (16, -24, 98, 10, 4),
    ]:
        path(
            jaw,
            [
                (s * x, y, z, w, w, 0.84),
                (s * (x + 1), y - 6, z + 1, 0.78 * w, 0.96 * w, 1.04),
                (s * x, y - h, z - 3, 0.65, 0.8, 0.85),
            ],
            "tooth",
            (0, 0, 1),
            5,
            caps="bone",
        )
    path(
        chin,
        [(s * 22, -36, 93, 4, 5), (s * 23, -32, 93, 3, 4), (s * 22, -27, 92, 0.5, 0.5)],
        "bone",
        n=5,
    )
    lock(
        chin, "salt", (s * 9, -41, 56), (s * 11, -51, 64), (s * 7, -73, 48), 14, 9, 0.89
    )
jaw.finish(smooth=True, recalc=True)
chin.finish(smooth=True, recalc=True)

# Paired listening ears. His right ear is shorter at the old notch.
for s in (-1, 1):
    ear = joint(
        "Listen " + str(s),
        skull,
        (s * 42, 42, -8),
        rz(-s * (13 - 4 * s)) @ ry(s * 23),
        None,
        lambda t, s=s: ry(s * 4 * sin(t) ** 3) @ rz(s * 3 * sin(2 * t) ** 5),
    )
    obj = Skin("Ear leather " + str(s), ear)
    rim = [
        (-28, -10, 0),
        (-18, 41, 0),
        (s * 6, 90 + 5 * s, -14),
        (s * 19, 87 + 6 * s, -15),
        (s * 25, 65, -7),
        (s * (13 if s < 0 else 26), 56, -7),
        (s * 26, 51, -2),
        (s * 32, 18, 2),
        (s * 31, -12, 1),
    ]
    rim[0] = (-s * 28, -10, 0)
    rim[1] = (-s * 18, 41, 0)
    inset = [(x * 0.74, y * 0.82 + 3, z + 5) for x, y, z in rim]
    for j in range(len(rim)):
        obj.f([rim[j - 1], rim[j], inset[j], inset[j - 1]], "shale", light=0.96)
        obj.f([rim[j - 1], (s * 9, 29, -18), rim[j]], "pelt", light=0.82)
        tri = [inset[j - 1], inset[j], (s * 5, 31, -6)]
        obj.f(
            tri,
            "ear",
            [(0.5 + s * x / 50, 1 - y / 74) for x, y, z in tri],
            [1, 0.96, 0.57],
        )
    lock(obj, "tarn", (s * 3, 0, 0), (s * 7, 16, 3), (s * 13, 38, -2), 13, 5)
    lock(obj, "salt", (s * 7, -2, 5), (s * 1, 11, 8), (-s * 4, 27, 2), 10, 4)
    if s < 0:
        for h in [22, 34]:
            obj.box("brass", (-27, h, 0), (15, 6, 16), rz(-10), "rust")
            obj.box("glint", (-28, h + 1.7, 8.2), (11, 1.25, 1), rz(-10), "brass")
    obj.finish(recalc=True)

# Broad swept cheek shapes with darker guard hairs above and behind them.
mane = Skin("Salt and smoke • whiskers", skull)
for s in (-1, 1):
    for tex, a, b, c, w, d, k in [
        ("blackfur", (38, 26, -29), (65, 2, -43), (97, 8, -75), 32, 25, 0.99),
        ("slate", (39, 8, -33), (70, -18, -47), (98, -38, -86), 30, 22, 1),
        ("blackfur", (22, -7, -38), (49, -36, -51), (64, -80, -70), 33, 23, 0.93),
        ("slate", (42, 29, 3), (68, 19, -4), (97, 26, -35), 20, 16, 0.95),
        ("pelt", (45, 20, 15), (70, 5, 6), (99, -4, -18), 19, 18, 1),
        ("tarn", (45, -6, -18), (71, -29, -11), (84, -58, -44), 27, 22, 0.94),
        ("salt", (37, -6, 25), (63, -13, 27), (100, -7, -2), 17, 14, 0.94),
        ("salt", (38, -15, 22), (64, -28, 20), (94, -38, -9), 23, 16, 1.04),
        ("tarn", (30, -29, 12), (53, -48, 12), (65, -83, -13), 24, 22, 1.04),
        ("salt", (32, -23, 26), (54, -41, 30), (79, -57, 11), 17, 16, 1),
        ("salt", (22, -26, 24), (33, -53, 30), (31, -77, 16), 18, 12, 0.92),
        ("pelt", (10, 52, -17), (28, 55, -35), (44, 64, -67), 25, 15, 1),
    ]:
        lock(mane, tex, *((s * x, y, z) for x, y, z in (a, b, c)), w, d, k)
# Wind-swept forehead, kept clear of the eyes.
lock(mane, "slate", (-7, 43, 8), (-8, 60, -8), (-29, 80, -40), 23, 16, 1)
lock(mane, "pelt", (12, 40, 0), (14, 55, -24), (13, 71, -76), 24, 20, 1.14)
lock(mane, "blackfur", (-6, 36, -22), (-4, 39, -57), (-9, 42, -88), 36, 19, 1.05)
lock(mane, "slate", (1, 43, 28), (-2, 55, 21), (-17, 71, 8), 17, 14)
mane.finish(recalc=True)


# Fitted, double-thickness sea coat. Fasten the dropped skirt to the stationary belt.
coat = Skin("Pilot cloth", chest)
coat.cut(
    "coat",
    [
        (216, 42, 38, 0, 5, 0.76),
        (200, 85, 51, 0, 4, 0.93),
        (177, 110, 60, 0, 2, 1.1),
        (146, 112, 67, 0, 3, 1.05),
        (117, 100, 64, 0, 3, 1),
        (80, 79, 53, 0, 0, 0.91),
        (37, 68, 48, 0, 1, 0.99),
        (-2, 75, 47, 0, 1, 0.84),
        (-22, 72, 46, 0, 1, 0.75),
    ],
    16,
    flat=0.89,
    vs=[0, 0.08, 0.18, 0.32, 0.43, 0.57, 0.73, 0.79, 0.83],
    caps=("green", "green"),
)
coat.cut(
    "pelt",
    [
        (287, 47, 47, 0, 19, 0.88),
        (246, 62, 55, 0, 12, 0.78),
        (216, 64, 57, 0, 7, 0.64),
        (155, 43, 41, 0, 8, 0.42),
    ],
    12,
)
coat.finish(True, True)

# Carry strap of the shoulder guard, riveted to the waist.
strap = Skin("Load strap", chest)
rungs = []
for x, y, z, a in [
    (-82, 160, 55, -25),
    (-66, 142, 65, -23),
    (-53, 130, 68, -18),
    (-31, 106, 68, -8),
    (-9, 85, 59, 0),
    (16, 61, 54, 11),
    (37, 35, 48, 22),
    (49, 21, 43, 29),
    (56, 9, 31, 35),
]:
    center = V((x, y, z))
    tip = ry(a) @ rz(43) @ V((10, 0, 0))
    rungs.append([center - tip, center, center + tip])
strap.grid(
    [list(row) for row in zip(*rungs)],
    "band",
    light=[
        [0.54, 0.76, 0.88, 0.95, 1, 1, 0.94, 0.94, 0.81],
        [0.65, 0.81, 1, 1.05, 1.05, 1.1, 1.04, 1, 0.89],
        [0.44, 0.69, 0.84, 0.91, 0.9, 0.9, 0.87, 0.78, 0.75],
    ],
)
for side in (0, 2):
    strap.grid([[r[side], r[side] - V((0, 0, 6))] for r in rungs], "leather")
strap.box("brass", (10, 67, 57), (27, 20, 6), ry(9) @ rz(43), "rust")
strap.box("leather", (11, 67, 61), (19, 13, 4), ry(9) @ rz(43))
strap.box("glint", (9, 67, 63), (3, 15, 2), ry(9) @ rz(43), "brass")
strap.finish(recalc=True)

# Hood thrown back. A raised loop under the jaw folds down into a longer back flap.
hood = Skin("Marigold • storm hood", chest)


def drape(p, i, j, a):
    t = i / 7
    arch = max(0, sin(a)) ** 3
    drop = 72 * max(0, -cos(a)) ** 3 + 26 * max(0, cos(a)) ** 2
    return (
        p.x - 6 * t + 24 * t * arch,
        p.y
        + 12 * sin(a + 1.9 * t)
        + 5 * sin(a * 3)
        - t * t * drop
        + (106 * t - 2) * arch,
        p.z - 7 * t + 38 * t * arch * cos(a) - 11 * t * arch * max(0, -sin(2 * a)),
    )


hood_rows = hood.cut(
    "slicker",
    [
        (228, 50, 37, 0, 2, 0.55),
        (245, 68, 55, 1, 5, 0.97),
        (234, 88, 72, 1, 3, 1.12),
        (215, 92, 77, 0, 0, 0.94),
        (198, 105, 81, 0, 4, 0.97),
        (176, 110, 86, 0, 5, 1.04),
        (159, 113, 86, 0, 7, 1),
        (155, 101, 75, 0, 7, 0.76),
    ],
    16,
    vs=[0, 0.05, 0.19, 0.31, 0.5, 0.77, 0.98, 1],
    warp=drape,
    caps=("rust", None),
)
hood.grid(
    [
        hood_rows[-1],
        [(0.88 * x, y + 8, 0.87 * z) for x, y, z in hood_rows[-1]],
        [(0.56 * x, y + 3, 0.56 * z) for x, y, z in hood_rows[-1]],
    ],
    "leather",
    light=[[0.77] * 17, [0.65] * 17, [0.39] * 17],
)
hood.medal((-25, 162, 88), 18, "seal", ry(-12) @ rx(-6), 14)
hood.finish(True, True)
# Pulled ends of the hood cord, each threaded through a brass toggle.
cord = Skin("Drawstrings", chest)
for s in (-1, 1):
    x = -25 + 12 * s
    y = 115 + s * 12
    path(
        cord, [(x, 163, 84, 3, 3), (x - 1, 141, 84, 3, 3), (x - 3, y, 77, 3, 3)], "rope"
    )
    path(
        cord,
        [(x - 3, y + 3, 77, 5, 5), (x - 4, y - 9, 76, 5, 5), (x - 5, y - 10, 75, 3, 3)],
        "brass",
        caps="rust",
    )
cord.finish(recalc=True)
# A slip of the same oilcloth whips out to his right.
flap = joint(
    "Gale",
    chest,
    (-37, 197, -59),
    ry(-16),
    ry(-12),
    lambda t: rz(3 * sin(t)) @ rx(5 * sin(t)),
)
sail = Skin("Reef knot • loose end", flap)
for i in [0, 1]:
    rows = []
    for x, y, z, w in [
        (0, 7, 0, 22),
        (-59, -9, -56, 25),
        (-125, -28, -70, 27),
        (-172, -20, -68, 22),
        (-220, -7, -65, 20),
        (-252, -16, -72, 13),
    ]:
        y += i * (x * 0.24 - 6)
        x *= 1 - 0.14 * i
        z += i * 5
        rows.append(
            [(x + q * 3, y + w * q, z - q * q * 3) for q in (-1, -0.5, 0, 0.5, 1)]
        )
    sail.grid(
        [list(r) for r in zip(*rows[::-1])],
        "slicker",
        vs=[0, 0.22, 0.48, 0.77, 1],
        light=[[0.72, 0.99, 1, 0.93, 0.82, 0.62]] * 5,
    )
sail.finish(True)

waist = Skin("Split skirts", root)
# The waist faces join in a dark inseam and are covered by a wide belt.
waist.cut(
    "wool",
    [
        (354, 69, 45, 0, 0, 0.56),
        (317, 78, 48, 0, 0, 0.8),
        (288, 70, 43, 0, 0, 0.69),
        (273, 51, 32, 0, 0, 0.61),
    ],
    12,
    repeat=2,
)
for s in (-1, 1):
    rings = []
    lights = []
    for i, (y, w, d, z) in enumerate(
        [
            (356, 69, 43, 0),
            (325, 83, 53, 0),
            (280, 107, 68, -2),
            (233, 120, 79, -5),
            (180, 121, 86, -8),
        ]
    ):
        rings.append([])
        lights.append([])
        for j in range(13):
            t = i / 4
            a = 0.12 + t * 0.47 + (pi - 0.16 - t * 0.69) * j / 12
            k = 1 + 0.018 * sin(a * 8 + t * 2)
            rings[-1].append(
                (
                    s * (w + (13 * t**4 if s < 0 else 0)) * sin(a) * k,
                    y
                    + t * t * (36 * cos(a) + 16 * cos(2 * a) + s * 11 - 9 * sin(3 * a)),
                    z
                    + d * k * cos(a)
                    + ((40 * max(t - 0.25, 0)) if s > 0 else 4 * t)
                    * max(0, cos(a)) ** 0.6,
                )
            )
            lights[-1].append(
                (0.74 + 0.2 * sin(a * 5 + 0.7 * t) ** 2 + 0.09 * cos(a))
                * (1 if i else 0.71)
            )
    waist.grid(rings, "skirt", vs=[0, 0.26, 0.5, 0.75, 1], light=lights)
    for j in (0, 12):
        hem = [r[j] for r in rings]
        waist.grid([[v, (v[0] - s * 7, v[1], v[2] - 1)] for v in hem], "green")
    hem = rings[-1]
    waist.grid([hem, [(0.95 * x, y + 4, 0.94 * z) for x, y, z in hem]], "green")
# The parted, double-faced skirts ride off the leading knee. Carry
# both edges of each hem together and leave the sewn waist fixed.
mantle = waist.finish(True, True)
mantle.shape_key_add(name="Basis")
for side in (-1, 1):
    key = mantle.shape_key_add(name="Gust " + str(side), from_mix=False)
    key.value = 0
    for v in key.data:
        x, y, z = v.co.x, v.co.z, -v.co.y
        if x * side > 0 and abs(x) > 0.35:
            drape = min(1, max(0, (3.40 - y) / 1.12))
            cut = min(1, max(0, (z + 0.48) / 0.7))
            v.co.x += side * 0.24 * drape
            v.co.y -= drape * (1.33 * cut - 0.60)
            v.co.z += 0.22 * drape * cut

for label, end in [("Idle", 144), ("TPose", 1)]:
    for key in mantle.data.shape_keys.key_blocks[1:]:
        for f in (0, end):
            key.keyframe_insert("value", frame=f)
    track(mantle.data.shape_keys, label)
belt = Skin("Broad belt", root)
belt.cut(
    "band",
    [
        (370, 74, 53, 0, 1, 0.87),
        (365, 77, 54, 0, 1, 1.09),
        (333, 85, 58, 0, 1, 1.05),
        (328, 85, 58, 0, 1, 0.88),
    ],
    16,
    repeat=2,
    flat=0.88,
    caps=("leather", "leather"),
)
belt.box("brass", (-4, 350, 57), (50, 32, 9), sides="rust")
belt.box("leather", (-4, 350, 63), (40, 24, 5))
belt.box("brass", (-16, 350, 66), (26, 6, 4), sides="rust")
belt.box("glint", (-6, 364, 61.5), (43, 2, 1), sides="brass")
belt.box("leather", (42, 356, 47), (25, 28, 10), ry(22))
belt.box("brass", (44, 364, 53), (22, 5, 4), ry(22), "rust")
belt.finish(recalc=True)
satchel = Skin(
    "Flare case",
    joint("Pouch", root, (64, 347, 58)),
    (0, -26, 1),
    ry(32) @ rz(-6) @ rx(-19),
)
satchel.box("leather", (0, 20, -17), (22, 27, 25))
satchel.box("band", (0, 0, 0), (47, 66, 26))
satchel.box("band", (0, 16, 14), (50, 29, 8))
satchel.box("brass", (0, 3, 19), (16, 18, 5), sides="rust")
satchel.box("leather", (0, 3, 22), (8, 10, 3))
satchel.finish(recalc=True)
coil = Skin(
    "Coiled line",
    joint("Line", root, (-73, 352, 63)),
    (0, -42, 0),
    ry(-32) @ rz(-12) @ rx(-14),
)
for i in range(3):
    path(
        coil,
        [
            (
                (35 - i * 8) * cos(tau * j / 16),
                (51 - i * 8) * sin(tau * j / 16),
                i * 2,
                4.9,
                5,
            )
            for j in range(17)
        ],
        "rope",
        repeat=1,
        caps=None,
    )
coil.box("leather", (0, 41, -9), (19, 36, 39))
coil.box("brass", (0, 30, 12), (12, 5, 3))
coil.finish(True, True)

for s in (-1, 1):
    # Foot rotation and leg splay are separate. Both soles remain level through the loop.
    ankle = joint(
        "Sea leg " + str(s),
        root,
        (s * 73, 0, s * 24),
        ry(s * 16),
        identity,
        rest=(s * 48, 0, 0),
    )
    shaft = joint("Spats " + str(s), ankle, (0, 39, 0), neutral=identity)
    knee = joint(
        "Splay " + str(s), shaft, (-s * 4, 108, 4), rz(10 * s) @ rx(-8 * s), identity
    )
    leg = Skin("Breeches " + str(s), knee)
    leg.cut(
        "wool",
        [
            (186, 36, 36, 0, -4, 0.59),
            (159, 42, 46, 0, -2, 0.66),
            (118, 42, 45, 0, 0, 0.91),
            (78, 38, 42, 0, 6, 1),
            (50, 35, 36, 0, 9, 1.04),
            (27, 37, 38, 0, 4, 0.9),
            (11, 30, 33, 0, 0, 0.87),
            (-8, 26, 29, 0, 0, 0.71),
        ],
        10,
        repeat=2,
    )
    leg.finish(True, True)
    leg = Skin("Caulk boots " + str(s), shaft, (0, -39, 0))
    leg.cut(
        "boot",
        [
            (163, 40, 41, -s * 4, 5, 0.78),
            (151, 41, 42, -s * 4, 5, 1),
            (136, 37, 38, -s * 2, 3, 0.96),
            (114, 34, 36, 0, 0, 1.1),
            (82, 29, 31, 0, -4, 0.99),
            (59, 25, 26, 0, -3, 0.89),
            (45, 29, 29, 0, -1, 1),
            (34, 28, 29, 0, 3, 0.93),
        ],
        12,
        vs=[0, 0.095, 0.19, 0.32, 0.53, 0.67, 0.83, 1],
        caps=("leather", "ink"),
    )
    leg.finish(True, True)
    leg = Skin("Sole " + str(s), ankle)
    leg.cut(
        "shoe",
        [
            (55, 24, 26, 0, -3, 0.74),
            (43, 30, 37, 0, 6, 1.01),
            (32, 34, 56, 0, 20, 1.05),
            (24, 36, 63, 0, 26, 0.94),
            (13, 37, 64, 0, 26, 1.04),
            (9, 38, 65, 0, 25, 0.89),
            (0, 38, 64, 0, 25, 0.65),
        ],
        12,
        flat=0.77,
        vs=[0, 0.18, 0.34, 0.43, 0.62, 0.72, 1],
        caps=("leather", "ink"),
    )
    # Replaceable steel toe strip and welt.
    leg.cut(
        "iron",
        [
            (38, 18, 20, 0, 46, 0.89),
            (33, 31, 32, 0, 51, 1.13),
            (25, 36, 37, 0, 55, 1.11),
            (14, 36, 38, 0, 55, 0.96),
        ],
        10,
        flat=0.72,
        vs=[0.12, 0.22, 0.37, 1],
        caps=("steel", "ink"),
    )
    leg.finish(True, True)

brush = joint(
    "Low swish",
    root,
    (0, 309, -44),
    ry(9),
    identity,
    lambda t: ry(9 * sin(t)) @ rx(2 * sin(t * 2)),
)
tail = Skin("Brush", brush)
path(
    tail,
    [
        (0, 0, 0, 17, 17, 0.57),
        (-6, -10, -44, 21, 22, 0.76),
        (-12, -47, -81, 29, 30),
        (-28, -122, -103, 37, 38),
        (-56, -177, -118, 42, 41),
        (-83, -200, -134, 39, 38),
    ],
    "pelt",
    (0, 0, -1),
    10,
    repeat=2,
    caps="coal",
)
path(
    tail,
    [
        (-66, -187, -124, 40, 41),
        (-86, -201, -135, 39, 38),
        (-124, -212, -153, 26, 27),
        (-153, -209, -160, 1, 1),
    ],
    "tarn",
    (0, 0, -1),
    10,
    repeat=2,
    caps="coal",
)
lock(tail, "salt", (-88, -189, -128), (-118, -201, -144), (-143, -198, -148), 20, 14)
lock(tail, "slate", (-23, -107, -114), (-50, -157, -151), (-79, -186, -162), 26, 16)
tail.finish(True, True)


def in_pose(obj, neutral):
    """Swap paw silhouettes at the wrist. Stow the hook in the same action."""
    for label, on, frames in [
        ("Idle", not neutral, [0, 144]),
        ("TPose", neutral, [0, 1]),
    ]:
        obj.scale = (1 if on else 0.000001,) * 3
        for frame in frames:
            obj.keyframe_insert("scale", frame=frame)
        track(obj, label)
    obj.scale = (0.000001 if neutral else 1,) * 3


def paw(wrist, s, neutral):
    state = "Spread" if neutral else ("Clasp" if s == 1 else "Relax")
    skin = Skin(state + " " + str(s), wrist)

    def p(x, y, z):
        return V((-s * x, -y, z))

    # Both faces of the paw share edges with the digit roots.
    palm = []
    grip = s == 1 and not neutral
    for i, (y, w, h, x) in enumerate(
        [(-7, 18, 12, 0), (10, 23, 14, 2), (26, 28, 12, 1), (41, 28, 9, 0)]
    ):
        section = []
        for k in (1, -1):
            section.append(
                [
                    p(
                        x + w * (j / 2 - 1),
                        y + ([-2, 1, 2, 0, 0][j] if i == 3 else 0),
                        k * h
                        + 1
                        - 0.68 * (j - 2) ** 2
                        + (0, 2, 2, -3 if grip else 0)[i],
                    )
                    for j in range(5)
                ]
            )
        palm.append(section)
    for i, tex in enumerate(["paw", "pelt"]):
        skin.grid(
            [r[i] for r in palm],
            tex,
            light=[
                [0.66, 0.74, 0.76, 0.74, 0.66],
                [0.94, 1, 1.1, 1, 0.96],
                [0.9, 1, 1.1, 1, 0.9],
                [0.82, 0.91, 1, 0.91, 0.85],
            ],
        )
    for i in range(3):
        for j in (0, 4):
            if i == 1 and j == 4:
                continue
            skin.f(
                [palm[i][0][j], palm[i + 1][0][j], palm[i + 1][1][j], palm[i][1][j]],
                "slate",
            )
    skin.f(palm[0][0] + palm[0][1][::-1], "ink")

    # Brush rings perpendicular to each bent digit. The final two sections are horn.
    def digit(base, points, axis):
        centres = [sum(base, V()) * 0.25] + [p(*row[:3]) for row in points]
        for i, (x, y, z, w, h) in enumerate(points, 1):
            normal = (centres[min(i + 1, len(points))] - centres[i - 1]).normalized()
            a = V(axis).cross(normal).normalized()
            b = normal.cross(a).normalized()
            i0 = centres[i]
            opts = [
                i0 + sx * a * h + sy * b * w
                for sx, sy in [(1, -1), (1, 1), (-1, 1), (-1, -1)]
            ]
            # Minimise twist at the broad web and around the claw.
            ring = min(
                [v[j:] + v[:j] for v in [opts, opts[::-1]] for j in range(4)],
                key=lambda o: sum((o[k] - base[k]).length_squared for k in range(4)),
            )
            claw = i > len(points) - 2
            for j in range(4):
                skin.f(
                    [base[j - 1], ring[j - 1], ring[j], base[j]],
                    "bone" if claw else "paw",
                    [
                        (0.15, (i - 1) / 6),
                        (0.15, i / 6),
                        (0.43, i / 6),
                        (0.43, (i - 1) / 6),
                    ],
                    light=[0.74, 1, 0.86, 0.74][j] * (1 if i % 2 else 0.89),
                )
            base = ring
        skin.f(base, "fog")

    for j, reach in enumerate([43, 50, 53, 48]):
        x = (j - 1.5) * 14
        y = [39, 42, 43, 41][j]
        base = [palm[-1][0][j], palm[-1][0][j + 1], palm[-1][1][j + 1], palm[-1][1][j]]
        if grip:
            drop = [1, 0, 0, 0][j]
            tip = [31, 25, 24, 28][j]
            seq = [
                (x, 47, -10 - drop, 6.7, 7.1),
                (x, 48, -21, 6.3, 7),
                (x, 44, -30, 6.1, 6.6),
                (x, tip + 10, -35, 5.4, 5.3),
                (x, tip + 5, -37, 4.1, 3.6),
                (x, tip, -35, 0.65, 0.65),
            ]
        else:
            curl = 0 if neutral else (3 - j) * 6 + 14
            seq = []
            off = (j - 1.5) * (3.1 if neutral else 1.8)
            u = 0
            z = -0.78 * (j - 1.5) ** 2
            for m, (fraction, w, h) in enumerate(
                [
                    (0.22, 6.4, 7),
                    (0.22, 6, 6.3),
                    (0.2, 5.5, 5.8),
                    (0.16, 5, 5.2),
                    (0.08, 4, 3.6),
                    (0.12, 0.65, 0.65),
                ]
            ):
                tilt = radians(
                    curl * [0.38, 0.72, 1.54, 2.32, 2.6, 2.8][m]
                    + [2, 6, 7, 9, 14, 32][m]
                )
                u += reach * fraction * cos(tilt)
                z -= reach * fraction * sin(tilt)
                seq.append((x + off * (m + 1) / 6, y + u, z, w, h))
        digit(base, seq, (1, 0, 0))
    base = [palm[1][0][4], palm[2][0][4], palm[2][1][4], palm[1][1][4]]
    seq = (
        [
            (31, 18, -14, 9, 8),
            (31, 19, -25, 8, 8),
            (23, 22, -32, 7, 7),
            (17, 23, -34, 6, 6),
            (13, 23, -34, 4, 4),
            (8, 23, -32, 0.6, 0.6),
        ]
        if grip
        else [
            (33, 19, -7, 9, 8),
            (39, 24, -15, 8, 8),
            (41, 32, -20, 7, 7),
            (42, 38, -23, 6, 6),
            (42, 42, -24, 4, 4),
            (41, 48, -26, 0.6, 0.6),
        ]
    )
    digit(base, seq, (0, 1, 0))
    in_pose(skin.finish(True, True), neutral)


def hook(wrist):
    staff = joint("Gaff", wrist, (0, -30, -21), rz(90) @ ry(-90))
    pole = Skin("Ash and iron", staff)
    pole.cut(
        "haft",
        [
            (171, 10, 10, 0, 0, 1),
            (0, 10, 10, 0, 0, 1.08),
            (-210, 9, 9, 0, 0, 0.92),
            (-395, 9, 9, 0, 0, 0.85),
        ],
        10,
        vs=[0, 0.33, 0.67, 1],
    )
    pole.cut(
        "wrap",
        [
            (62, 10.5, 10.5, 0, 0, 1),
            (53, 10.5, 10.5, 0, 0, 0.94),
            (-56, 10.5, 10.5, 0, 0, 1),
            (-64, 10.5, 10.5, 0, 0, 0.95),
        ],
        10,
    )
    for y in [157, 82, 64, -63, -222, -375]:
        pole.cut(
            "brass",
            [
                (y + 5, 11.5, 11.5, 0, 0, 1.3),
                (y + 3, 12, 12, 0, 0, 1.12),
                (y, 12, 12, 0, 0, 0.91),
                (y - 5, 11, 11, 0, 0, 0.65),
            ],
            10,
            caps=("rust", "leather"),
        )
    pole.cut(
        "iron",
        [
            (-380, 13, 13, 0, 0, 0.96),
            (-402, 13, 13, 0, 0, 1),
            (-421, 8, 8, 0, 0, 0.81),
            (-425.6, 3.4, 3.4, 0, 0, 0.67),
        ],
        10,
        caps=("rust", "ink"),
    )
    pole.cut(
        "iron",
        [
            (207, 12, 13, 0, 0, 0.9),
            (188, 17, 17, 0, 0, 1.05),
            (167, 16, 16, 0, 0, 1.17),
            (150, 17, 17, 0, 0, 1.13),
            (137, 14, 14, 0, 0, 1),
        ],
        10,
        caps=("steel", "rust"),
    )
    pole.medal((0, 170, 17), 11, "seal", identity, 12)
    pole.cut(
        "rope",
        [(138, 14, 14, 0, 0, 1), (124, 13, 13, 0, 0, 1.1), (108, 12, 12, 0, 0, 0.89)],
        10,
        repeat=2,
        caps=("rust", "rust"),
    )
    # Separate the loose loop from the fixed whipping. Its pivot is on
    # the shaft centreline so the knot can turn without leaving the wood.
    pulley = joint("Traveller", staff, (0, 125, 0), neutral=identity)
    loop = Skin("Lanyard", pulley, (0, -125, 0))
    path(
        loop,
        [
            (11, 123, 0, 3, 3),
            (21, 103, 3, 3, 3),
            (23, 67, 4, 3, 3),
            (26, 47, 4, 3, 3),
            (35, 43, 5, 3, 3),
            (45, 50, 4, 3, 3),
            (41, 84, 3, 3, 3),
            (25, 110, 0, 3, 3),
            (9, 130, 0, 3, 3),
        ],
        "rope",
        n=6,
    )
    loop.box("brass", (13, 125, 0), (14, 17, 12), rz(34), "rust")
    in_pose(loop.finish(recalc=True), False)
    in_pose(pole.finish(recalc=True), False)

    # A long splitting spike with opposed flukes. Each side has an inset bevel.
    blade = Skin("Grapnel • salvaged steel", staff)

    def blade_part(rows):
        shape = []
        values = []
        for x, y, w, d, a in rows:
            r = rz(a)
            shape.append(
                [
                    V((x, y, 0)) + r @ V((i * w, 0, j * d))
                    for i, j in [
                        (-1, 0),
                        (-0.68, 0.66),
                        (-0.06, 1),
                        (0.75, 0.56),
                        (1, 0),
                        (0.7, -0.54),
                        (0.04, -1),
                        (-0.64, -0.65),
                        (-1, 0),
                    ]
                ]
            )
            values.append([1.18, 1.04, 0.96, 0.64, 1, 0.68, 0.82, 0.73, 1.18])
        for i, t in enumerate(
            ["edge", "blade", "blade", "edge", "steel", "blade", "blade", "steel"]
        ):
            blade.grid(
                [r[i : i + 2] for r in shape],
                t,
                us=[0.16, 0.51],
                light=[v[i : i + 2] for v in values],
            )
        blade.f(shape[0][:-1], "steel")
        blade.f(shape[-1][:-1], "steel")

    blade_part(
        [
            (4, 318, 1, 1, 0),
            (-3, 289, 11, 7, 0),
            (-4, 247, 22, 11, 0),
            (0, 212, 24, 12, 0),
            (0, 185, 12, 10, 0),
        ]
    )
    blade_part(
        [
            (4, 273, 6, 4, -28),
            (24, 245, 15, 9, 34),
            (46, 214, 13, 8, 30),
            (60, 180, 10, 6, 7),
            (59, 143, 7, 5, -16),
            (44, 117, 1, 1, -34),
        ]
    )
    blade_part(
        [
            (-1, 238, 9, 6, 15),
            (-17, 213, 13, 9, -46),
            (-40, 193, 11, 7, -36),
            (-47, 167, 7, 6, 1),
            (-39, 143, 0.7, 0.6, 23),
        ]
    )
    # The fork is riveted to the ash socket through a blackened spine.
    path(
        blade,
        [
            (0, 188, 7, 9, 5),
            (-2, 210, 11, 9, 5),
            (-5, 239, 11, 6, 4),
            (-5, 277, 8, 0.6, 0.6),
        ],
        "steel",
        n=6,
        caps="steel",
    )
    for x, y, z in [(-2, 208, 16), (-4, 231, 15.5)]:
        blade.medal((x, y, z), 4, "brass", identity, 8)
    in_pose(blade.finish(recalc=True), False)


for s in (-1, 1):
    # Segment lengths stay fixed. The neutral grip opens with thumbs forward.
    arm_length, fore_length = 132, 113
    tilt = direction((58, -114, -28) if s == 1 else (-49, -117, -33))
    reach = direction((76, 8, 85), (0, 1, 0)) if s == 1 else direction((-21, -105, 34))
    hand = (
        direction((0, 0, 1), (1, 0, 0)) @ ry(5)
        if s == 1
        else direction((0.05, -1, 0.08), (-0.93, 0, 0.33))
    )
    upper = joint(
        "Shoulder " + str(s),
        chest,
        (s * 96, 180, 0),
        tilt,
        direction((s, 0, 0), (0, 1, 0)),
        (lambda t: rx(1.6 * sin(t))) if s < 0 else None,
    )
    elbow = joint(
        "Elbow " + str(s),
        upper,
        (0, -arm_length, 0),
        tilt.transposed() @ reach,
        identity,
    )
    wrist = joint(
        "Wrist " + str(s),
        elbow,
        (0, -fore_length, 0),
        reach.transposed() @ hand,
        identity,
    )
    sleeve = Skin("Barrel sleeve " + str(s), upper)
    sleeve.cut(
        "pelt",
        [
            (10, 30, 32, 0, 0, 0.63),
            (-25, 40, 41, 0, 0, 0.88),
            (-63, 49, 46, 0, 2, 1.09),
            (-81, 46, 43, 0, 4, 1.11),
            (-108, 36, 36, 0, -1, 0.97),
            (-130, 31, 32, 0, 0, 0.87),
            (-148, 20, 23, 0, 0, 0.79),
            (-155, 11, 13, 0, 0, 0.69),
        ],
        12,
        repeat=2,
    )
    sleeve.cut(
        "skirt",
        [
            (43, 15, 18, 0, 0, 0.79),
            (33, 37, 39, 0, 0, 0.95),
            (10, 48, 51, 0, 0, 1.12),
            (-15, 51, 52, 0, 0, 1.02),
            (-34, 48, 48, 0, 0, 0.9),
            (-47, 49, 47, 0, 2, 0.91),
        ],
        12,
        vs=[0, 0.09, 0.27, 0.42, 0.59, 0.74],
        caps=("green", "ink"),
    )
    sleeve.cut(
        "band",
        [(-31, 50, 52, 0, 0, 1), (-44, 53, 53, 0, 0, 1.1), (-57, 52, 51, 0, 1, 0.96)],
        12,
        repeat=2,
        caps=("leather", "leather"),
    )
    if s == 1:
        sleeve.cut(
            "wrap",
            [
                (-81, 48, 46, 0, 4, 0.72),
                (-91, 46, 44, 0, 2, 1.07),
                (-103, 42, 42, 0, 1, 0.99),
            ],
            12,
        )
    sleeve.finish(True, True)
    if s < 0:
        armour = Skin("Bell iron • pauldron", upper, (-14, -6, 0), rz(-12))
        armour.cut(
            "iron",
            [
                (67, 18, 17, 0, 0, 1.11),
                (60, 36, 37, 0, 0, 1.19),
                (43, 54, 56, 0, 0, 1.25),
                (21, 62, 67, 0, 0, 1.1),
                (-11, 66, 69, 0, 0, 1.08),
                (-24, 70, 70, 0, 0, 1.06),
                (-33, 70, 70, 0, 0, 0.94),
            ],
            12,
            vs=[0, 0.1, 0.32, 0.58, 0.76, 0.84, 1],
            repeat=2,
            caps=("brass", "ink"),
        )
        turn = armour.cut(
            "iron",
            [
                (-23, 66, 68, 0, 0, 0.92),
                (-49, 65, 67, 0, 0, 0.97),
                (-63, 66, 69, 0, 0, 1.07),
                (-71, 63, 64, 0, 0, 0.91),
            ],
            12,
            repeat=2,
            caps=("steel", None),
        )
        armour.grid(
            [
                turn[-1],
                [(x * 0.81, y + 6, z * 0.81) for x, y, z in turn[-1]],
                [(x * 0.55, y + 32, z * 0.55) for x, y, z in turn[-1]],
            ],
            "coal",
            light=[[0.96] * 13, [0.59] * 13, [0.45] * 13],
        )
        armour.medal((-19, 13, 65), 26, "seal", ry(-16) @ rx(-10), 14)
        armour.finish(recalc=True)
    fore = Skin("Striking arm " + str(s), elbow)
    fore.cut(
        "slate",
        [
            (23, 19, 19, 0, 0, 0.72),
            (6, 37, 34, 0, 0, 0.97),
            (-19, 43, 45, 0, 1, 1.06),
            (-47, 44, 44, 0, 3, 1.08),
            (-78, 33, 36, 0, 1, 0.92),
            (-109, 22, 23, 0, 0, 0.81),
        ],
        10,
        repeat=2,
    )
    if s < 0:
        for j in [0, 1]:
            w = 52 - 9 * j
            y = -8 - 37 * j
            fore.cut(
                "iron",
                [
                    (y, w - 5, w - 5, -2, 2, 0.94),
                    (y - 9, w, w + 2, -2, 2, 1.1),
                    (y - 39, w - 7, w - 8, -2, 2, 1.12),
                    (y - 46, w - 9, w - 9, -2, 2, 0.89),
                ],
                10,
                vs=[0, 0.13, 0.8, 1],
                repeat=2,
                caps=("steel", "ink"),
            )
    else:
        fore.cut(
            "band",
            [
                (-9, 43, 45, 0, 1, 0.91),
                (-21, 48, 48, 0, 1, 1.12),
                (-31, 49, 48, 0, 1, 0.93),
            ],
            10,
            repeat=2,
            caps=("leather", "ink"),
        )
        for side in (-1, 1):
            lock(
                fore,
                "slate",
                (side * 24, -55, 4),
                (side * 37, -37, 2),
                (side * 53, -11, -14),
                16,
                15,
            )
        fore.cut(
            "wrap",
            [
                (-64, 42, 43, 0, 1, 0.87),
                (-80, 39, 39, 0, 1, 1.03),
                (-100, 32, 32, 0, 1, 0.96),
            ],
            10,
        )
    fore.cut(
        "band",
        [
            (-82, 38, 38, 0, 0, 1.04),
            (-106, 33, 32, 0, 0, 1.07),
            (-115, 28, 27, 0, 0, 0.93),
        ],
        10,
        repeat=2,
        caps=("leather", "ink"),
    )
    fore.finish(True, True)
    paw(wrist, s, False)
    paw(wrist, s, True)
    if s == 1:
        hook(wrist)

publish(3.8, 8.4)
