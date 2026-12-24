"""Brine, the low-tide merchant. Build in Blender after running paint.py."""

import sys
from itertools import pairwise
from math import cos, pi, sin, tau
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from packet import Skin, V, direction, identity, joint, publish, rx, ry, rz, setup

sc = setup(__file__)
root = joint("Mudflat", neutral=identity)
body = joint(
    "Breath",
    root,
    (0, 143, 0),
    neutral=identity,
    sway=lambda a: rx(1.25 * sin(a * 2)) @ rz(0.75 * sin(a)),
)
head = joint(
    "Watch",
    body,
    (0, 149, 15),
    ry(-6),
    identity,
    lambda a: ry(7 * sin(a)) @ rx(2 * sin(2 * a)),
)


def bulb(mesh, tile, p, r, n=8, k=5):
    x, y, z = p
    a, b, c = r
    vals = [(pi * 0.90 * (i / k - 0.5)) for i in range(k + 1)]
    mesh.cut(
        tile,
        [
            (y - b * sin(t), a * cos(t), c * cos(t), x, z, 1 - 0.22 * sin(t))
            for t in vals
        ],
        n,
        caps=(tile, tile),
    )


def pipe(mesh, tile, points, n=6, normal=(0, 0, 1)):
    ps = [V(p[:3]) for p in points]
    rows, lights = [], []
    for i, (p, (_, _, _, r)) in enumerate(zip(ps, points)):
        t = (ps[min(i + 1, len(ps) - 1)] - ps[max(i - 1, 0)]).normalized()
        u = t.cross(V(normal)).normalized()
        v = t.cross(u)
        rows.append(
            [
                p + r * (u * cos(j * tau / n) + v * sin(j * tau / n))
                for j in range(n + 1)
            ]
        )
        lights.append([0.89 + 0.17 * cos(tau * j / n) for j in range(n + 1)])
    mesh.grid(rows, tile, light=lights)
    mesh.f(rows[0][:-1], tile)
    mesh.f(rows[-1][:-1], tile)


# Broad shoulders, belly and a striped sea jersey under waxed waders.
chest = Skin("Sea jersey", body)
chest.cut(
    "wool",
    [
        (155, 58, 50, 0, 10, 0.76),
        (143, 87, 67, 0, 6, 1),
        (122, 103, 78, 0, 5, 1.12),
        (94, 108, 84, 0, 5, 1),
        (64, 106, 85, 0, 6, 0.84),
        (44, 99, 84, 0, 7, 0.82),
    ],
    16,
    repeat=2,
)
chest.finish(True, True)
coat = Skin("Tarred waders", body)
coat.cut(
    "canvas",
    [
        (88, 111, 91, 0, 6, 0.95),
        (80, 114, 93, 0, 6, 1.10),
        (41, 123, 99, 0, 9, 1.16),
        (10, 120, 97, 0, 9, 1.04),
        (-14, 109, 86, 0, 5, 0.92),
        (-31, 87, 63, 0, 0, 0.69),
        (-40, 61, 52, 0, 0, 0.53),
    ],
    16,
)
coat.cut(
    "hide",
    [
        (26, 124, 100, 0, 10, 0.9),
        (23, 126, 102, 0, 10, 1.1),
        (3, 124, 100, 0, 10, 1),
        (0, 120, 98, 0, 10, 0.74),
    ],
    16,
    repeat=2,
)
coat.box("brass", (0, 14, 113), (41, 28, 9), sides="leather")
coat.box("hide", (0, 14, 119), (32, 19, 5))
coat.box("brass", (-10, 14, 123), (19, 5, 3))
for s in [-1, 1]:
    path = [
        (51, 69, 87),
        (52, 88, 86),
        (53, 108, 77),
        (54, 134, 65),
        (55, 149, 47),
        (55, 157, 15),
        (55, 152, -26),
        (55, 133, -52),
        (55, 110, -65),
        (56, 72, -78),
    ]
    rows = [[(s * (x - 10), y, z + 4), (s * (x + 10), y, z - 4)] for x, y, z in path]
    coat.grid(rows, "hide")
    coat.box("brass", (s * 51, 89, 89), (28, 23, 7), ry(s * 23), "leather")
    coat.box("hide", (s * 52, 89, 93), (21, 16, 5), ry(s * 23))
    coat.medal((s * 53, 74, 95), 6, "scale", ry(s * 23))
# The stall sign is embroidered on his bib.
coat.grid(
    [
        [(x, 65, 108 - x * x * 0.0038) for x in [-32, -16, 0, 16, 32]],
        [(x, 48, 111 - x * x * 0.0038) for x in [-32, -16, 0, 16, 32]],
        [(x, 31, 112 - x * x * 0.0038) for x in [-32, -16, 0, 16, 32]],
    ],
    "crest",
)
coat.finish(False, True)

# A slack throat and a crescent lip under the great, marbled brow.
face = Skin("Bullfrog", head)
face.cut(
    "marsh",
    [
        (140, 54, 51, 0, -14, 0.49),
        (114, 88, 73, 0, -7, 0.72),
        (75, 104, 86, 0, -1, 0.86),
        (58, 120, 96, 0, 6, 1),
        (43, 134, 101, 0, 14, 1.18),
        (24, 137, 98, 0, 16, 1.09),
        (7, 120, 86, 0, 11, 0.96),
        (-7, 86, 66, 0, 10, 0.64),
    ],
    20,
    repeat=2,
    caps=("kelp", "kelp"),
)
face.cut(
    "throat",
    [
        (27, 122, 86, 0, 31, 0.95),
        (18, 117, 86, 0, 33, 1.14),
        (5, 101, 81, 0, 31, 1.15),
        (-10, 74, 60, 0, 30, 0.85),
        (-15, 64, 56, 0, 29, 0.66),
    ],
    16,
    caps=("moss", "throat"),
)
lip = []
for j in range(-8, 9):
    theta = 1.12 * j / 8
    lip.append(
        (
            131 * sin(theta),
            30 + 9 * sin(theta) ** 2 - 4 * sin(3 * theta) ** 2,
            19 + 102 * cos(theta),
            4,
        )
    )
pipe(face, "moss", [(x, y + 4, z - 2, 6) for x, y, z, _ in lip])
pipe(face, "throat", [(x, y - 5, z - 1, 6.2) for x, y, z, _ in lip])
pipe(face, "shadow", [(x, y, z + 2, 2.6 + abs(x) / 104) for x, y, z, _ in lip])
for s in [-1, 1]:
    bulb(face, "moss", (s * 20, 51, 111), (11, 9, 7), 8, 4)
    bulb(face, "ink", (s * 21, 54, 117), (5, 4, 2), 6, 3)
    for x, y, z, d in [
        (92, 50, 86, 7),
        (105, 47, 76, 5),
        (105, 57, 72, 3),
        (84, 44, 95, 3),
        (119, 34, 66, 4),
        (123, 31, 58, 6),
        (131, 31, 43, 6),
        (122, 50, 44, 7),
    ]:
        bulb(face, "amber" if d < 5 else "moss", (s * x, y, z), (d, d * 0.8, d), 6, 3)
face.finish(True, True)
for s in [-1, 1]:
    socket = joint("Orbit " + str(s), head, (s * 73, 78, 68), ry(22 * s) @ rz(6 * s))
    brow = Skin("Bottle green hood", socket)
    bulb(brow, "marsh", (0, 0, -6), (46, 44, 44), 12, 6)
    bulb(brow, "kelp", (0, 0, 14), (39, 35, 29), 12, 6)
    arc = [
        (33 * cos(j * pi / 10), 29 * sin(j * pi / 10), 30, 6 + 6 * sin(j * pi / 10))
        for j in range(11)
    ]
    pipe(brow, "moss", arc, 7)
    pipe(brow, "throat", [(x, -y * 0.87 - 2, z, r * 0.44) for x, y, z, r in arc])
    brow.finish(True, True)
    # Draw the iris over a curved, inset cornea. The outer two rings
    # are shadowed under the raised ridge and taper to meet the socket.
    gaze = Skin("Moon eye", socket)
    rings = []
    for r, z in [(1.14, 22), (1, 34), (0.92, 40), (0.61, 46), (0.27, 48.5)]:
        rings.append(
            [(30 * r * cos(j * pi / 8), 26 * r * sin(j * pi / 8), z) for j in range(17)]
        )
    for i, (outer, inner) in enumerate(pairwise(rings)):
        for j in range(16):
            vs = [outer[j], outer[j + 1], inner[j + 1], inner[j]]
            gaze.f(
                vs,
                "eye" if i > 1 else "ink",
                [(0.5 + x / 56, 0.5 - y / 48) for x, y, z in vs],
                [(0.96 - 0.11 * y / 26) for x, y, z in vs],
            )
    cap = rings[-1][:-1]
    gaze.f(cap, "eye", [(0.5 + x / 56, 0.5 - y / 48) for x, y, z in cap])
    gaze.finish(True, True)

# Crooked, twice-stitched sou'wester. The long back brim sheds water.
crown = joint(
    "Squall",
    head,
    (0, 127, -15),
    rx(-21) @ rz(-4),
    rx(-21) @ rz(-4),
    lambda a: rx(0.9 * sin(2 * a)),
)
hat = Skin("Old yellow", crown)
hat.cut(
    "oil",
    [
        (66, 16, 13, -19, -2, 1),
        (63, 67, 49, -11, -2, 1.12),
        (44, 87, 71, -4, 0, 1.23),
        (20, 96, 77, 0, 1, 1),
        (2, 101, 82, 0, 0, 0.97),
        (-11, 99, 80, 0, 0, 0.76),
    ],
    16,
    repeat=2,
    caps=("amber", "leather"),
)
hat.cut(
    "wine",
    [(22, 98, 80, 0, 0, 1.08), (19, 100, 81, 0, 0, 1.24), (4, 104, 84, 0, 0, 0.88)],
    16,
    repeat=2,
)


def sweep(p, i, j, a):
    return p.x, p.y + (5 * sin(3 * a) + 6 * cos(a) - 7) * min(i / 2, 1), p.z


hat.cut(
    "oil",
    [
        (7, 96, 79, 0, 0, 1),
        (1, 121, 100, 0, -1, 1.1),
        (-6, 142, 119, 0, -4, 1.2),
        (-11, 155, 137, 0, -7, 1),
        (-19, 155, 137, 0, -7, 0.66),
        (-19, 134, 106, 0, -4, 0.57),
        (-12, 94, 77, 0, 0, 0.48),
    ],
    24,
    repeat=4,
    warp=sweep,
    caps=(None, None),
)
hat.medal((0, 17, 85), 14, "scale", rx(-9))
for s in [-1, 1]:
    hat.medal((s * 49, 15, 74), 5, "scale", ry(s * 29))
hat.finish(True, True)

# Two quill floats tucked into the oilskin band.
for i in range(2):
    lure = Skin("Balsa bobber", crown, (90 + i * 7, 17, 28 - i * 26), rz(-22 - 27 * i))
    lure.cut("plank", [(49, 2, 2, 0, 0, 1), (-12, 2, 2, 0, 0, 1)], 6)
    lure.cut(
        "rouge",
        [(42, 4, 4, 0, 0, 1), (32, 11, 11, 0, 0, 1.21), (25, 11, 11, 0, 0, 0.98)],
        8,
    )
    lure.cut(
        "salt",
        [(26, 11, 11, 0, 0, 1.17), (19, 9, 9, 0, 0, 1), (12, 3, 3, 0, 0, 0.82)],
        8,
    )
    lure.finish(True, True)

# Back creel with a few forked tails already peeking out.
pack = joint(
    "Creel", body, (0, 54, -114), rx(-10), rx(-10), lambda a: rz(1.1 * sin(2 * a))
)
basket = Skin("Wicker", pack)
basket.cut(
    "basket",
    [
        (72, 94, 51, 0, 0, 1.15),
        (39, 92, 50, 0, 0, 1),
        (0, 84, 45, 0, 0, 1.12),
        (-51, 61, 37, 0, 0, 0.83),
    ],
    16,
    caps=("ink", "leather"),
    repeat=2,
    flat=0.8,
)
for y, w, d in [(75, 95, 52), (-47, 64, 39)]:
    basket.cut(
        "rope",
        [
            (y + 6, w - 1, d - 1, 0, 0, 1),
            (y + 3, w + 2, d + 2, 0, 0, 1.21),
            (y - 4, w + 1, d + 2, 0, 0, 0.98),
            (y - 7, w, d, 0, 0, 0.79),
        ],
        16,
        caps=("ink", "leather"),
        repeat=4,
        flat=0.8,
    )
# A doubled sling reaches over the shoulder and ties through the rim.
for side in [-1, 1]:
    path = [
        (65 * side, 55, 32, 6),
        (72 * side, 62, 39, 6),
        (76 * side, 68, 58, 7),
        (74 * side, 67, 81, 6),
        (65 * side, 65, 94, 6),
    ]
    pipe(basket, "rope", path, 6, (1, 0, 0))
    pipe(
        basket,
        "rope",
        [(x + side * 7, y - 3, z + 3, r * 0.9) for x, y, z, r in path],
        6,
        (1, 0, 0),
    )
    pipe(
        basket,
        "hide",
        [
            (side * 56, 76, -43, 6),
            (side * 53, 54, -47, 6),
            (side * 48, 4, -43, 6),
            (side * 38, -44, -36, 6),
        ],
    )
    basket.medal((side * 53, 54, -52), 7, "scale", ry(180))
basket.finish(True, True)


def bream(parent, p, angle, scale):
    fish = Skin("Silver bream", parent, p, angle)

    def size(rows):
        return [tuple(k * scale for k in row) for row in rows]

    stem = [
        (0, 5, 3, 0, 1),
        (-10, 17, 8, 0, 0),
        (-23, 23, 12, -1, 0),
        (-44, 24, 13, -4, 0),
        (-63, 17, 10, -7, 0),
        (-76, 8, 6, -6, 0),
        (-82, 6, 4, -4, 0),
    ]
    fish.cut(
        "fish",
        [(*row, v) for row, v in zip(size(stem), [1, 1, 1.12, 1.21, 1.19, 1, 0.88])],
        10,
        caps=("salt", "denim"),
    )
    for s in [-1, 1]:
        fish.medal(
            V((6, -16, s * 11)) * scale,
            5.5 * scale,
            "eye",
            ry(0 if s > 0 else 180),
            n=8,
        )
        pipe(
            fish,
            "salt",
            size(
                [
                    (-15, -14, s * 7, 1.2),
                    (-9, -20, s * 10, 1.6),
                    (0, -24, s * 12, 1.3),
                    (17, -24, s * 7, 0.8),
                ]
            ),
            4,
        )
        fish.f(
            size(
                [
                    (-1, -27, s * 12),
                    (12, -30, s * 12),
                    (16, -52, s * 10),
                    (-1, -40, s * 15),
                ]
            ),
            "fin",
        )
    fish.f(size([(-16, -19, 0), (-36, -23, 0), (-33, -55, 0), (-19, -66, 0)]), "fin")
    fish.f(size([(13, -54, 0), (22, -64, 0), (6, -73, 0), (4, -66, 0)]), "fin")
    fish.grid(
        [
            size(row)
            for row in [
                [(-10, -76, 0), (-5, -81, 0), (1, -77, 0)],
                [(-18, -91, 0), (-2, -89, 0), (12, -90, 0)],
                [(-22, -111, 0), (-1, -98, 0), (24, -108, 0)],
            ]
        ],
        "fin",
    )
    fish.finish(True, True)


for i in [-1, 0, 1]:
    if i == 1:
        bream(pack, (54, 125, -24), ry(215) @ rz(17), 1.1)
    else:
        bream(
            pack,
            (36 * i, 41 + i * 6, -19),
            ry(15 + i * 37) @ rz(177 - i * 24),
            0.8 - 0.27 * i,
        )

for s in [-1, 1]:
    foot = joint(
        "Sole " + str(s),
        root,
        (s * 61, 0, 0),
        ry(s * 18),
        identity,
        rest=(s * 55, 0, 0),
    )
    boot = Skin("Deck boot", foot)
    boot.cut(
        "boot",
        [
            (76, 42, 43, 0, 1, 0.81),
            (71, 44, 45, 0, 1, 1.12),
            (56, 37, 40, 0, 0, 1.03),
            (42, 35, 41, 0, 4, 0.9),
            (32, 42, 56, 0, 16, 1.12),
            (21, 45, 62, 0, 22, 1),
            (13, 45, 63, 0, 22, 0.89),
            (0, 44, 62, 0, 22, 0.69),
        ],
        12,
        vs=[0, 0.07, 0.25, 0.43, 0.66, 0.74, 0.81, 1],
        flat=0.77,
        repeat=2,
    )
    boot.cut(
        "amber", [(68, 42, 44, 0, 1, 1.20), (61, 41, 43, 0, 1, 1.08)], 12, flat=0.74
    )
    boot.finish(True, True)
    knee = joint("Knee " + str(s), foot, (0, 63, 0), neutral=identity)
    thigh = Skin("Trouser", knee)
    thigh.cut(
        "denim",
        [
            (91, 41, 44, 0, 0, 0.71),
            (62, 51, 55, 0, 0, 0.94),
            (44, 51, 54, 0, 3, 1.1),
            (24, 42, 41, 0, 0, 1.02),
            (-10, 31, 30, 0, 0, 0.68),
        ],
        12,
        repeat=2,
    )
    thigh.finish(True, True)

    carry = s == 1
    high = direction((s * 57, -60, -14))
    low = direction((s * 25, -12, 64) if carry else (s * 12, -62, 26))
    arm = joint(
        "Shoulder " + str(s),
        body,
        (s * 94, 112, 1),
        high,
        rz(90 * s),
        lambda a: rx(1.6 * sin(a * 2)),
    )
    elbow = joint(
        "Elbow " + str(s), arm, (0, -83, 0), high.transposed() @ low, identity
    )
    wrist = joint(
        "Wrist " + str(s),
        elbow,
        (0, -69, 0),
        low.transposed(),
        identity,
        lambda a: rz(1.8 * sin(a * 2)),
    )
    sleeve = Skin("Breton", arm)
    sleeve.cut(
        "wool",
        [
            (18, 12, 16, 0, 0, 0.86),
            (11, 32, 34, 0, 0, 1.02),
            (-15, 40, 40, 0, 0, 1.16),
            (-40, 37, 36, 0, 0, 1.02),
            (-70, 33, 34, 0, 0, 0.89),
            (-87, 29, 27, 0, 0, 0.74),
            (-100, 15, 13, 0, 0, 0.7),
        ],
        12,
        repeat=2,
    )
    sleeve.cut(
        "slate",
        [
            (-56, 36, 36, 0, 0, 1.24),
            (-64, 38, 37, 0, 0, 1.11),
            (-80, 35, 36, 0, 0, 0.92),
        ],
        12,
    )
    sleeve.finish(True, True)
    arm_skin = Skin("Mottled arm", elbow)
    arm_skin.cut(
        "marsh",
        [
            (20, 16, 19, 0, 0, 0.72),
            (7, 29, 30, 0, 0, 0.93),
            (-15, 29, 28, 0, 0, 1.1),
            (-37, 25, 24, 0, 0, 1.04),
            (-67, 18, 18, 0, 0, 0.97),
            (-79, 14, 14, 0, 0, 0.86),
        ],
        12,
    )
    arm_skin.cut(
        "rope", [(-49, 24, 24, 0, 0, 1.11), (-61, 22, 22, 0, 0, 1)], 12, repeat=3
    )
    arm_skin.finish(True, True)
    hand = Skin("Webbed hand", wrist)

    # The last palm ring branches over shared webbing into three
    # short, tapering frog fingers. The grip curls around the dowel.
    def section(x, z, y, s=s):
        return [(s * x * j / 3, y, z * (1 - 0.33 * (j / 3) ** 2)) for j in range(-3, 4)]

    def arc(x, z, y, s=s):
        front = section(x, z, y)
        return (
            front
            + [(x * s, y, 0)]
            + [(u, v, -w) for u, v, w in front[::-1]]
            + [(-x * s, y, 0), front[0]]
        )

    pl = [arc(13, 11, 10), arc(17, 14, 3), arc(21, 15, -8), arc(21, 12, -18)]
    hand.grid(pl, "moss", vs=[0.52, 0.40, 0.35, 0.47])
    hand.f(pl[0][:-1], "moss")
    outer = section(21, 12, -18)
    for j in range(3):
        x = s * (j - 1) * 14
        a = outer[j * 2 : j * 2 + 3]
        ring = (
            a
            + [(x + s * 7, -18, 0)]
            + [(u, v, -w) for u, v, w in a[::-1]]
            + [(x - s * 7, -18, 0)]
        )
        sections = [ring + [ring[0]]]
        q = 6 - 6 * abs(j - 1)
        if carry:
            pts = [
                (x, -25, 10, 7.5),
                (x, -34, 11, 7),
                (x, -40, 4, 6.5),
                (x, -39, -5, 5.5),
                (x, -35, -8, 2.8),
            ]
        else:
            pts = [
                (x * 1.05, -26, 3, 7),
                (x * 1.18, -33, 5, 6.5),
                (x * 1.26, -44 - q, 8, 4.6),
                (x * 1.32, -49 - q, 5, 6.2),
                (x * 1.34, -54 - q, 3, 3),
            ]
        for i, (cx, cy, cz, r) in enumerate(pts):
            rot = rx(([0, 25, 77, 126, 146] if carry else [-15, -16, 0, 15, 22])[i])
            sections.append(
                [
                    V((cx, cy, cz))
                    + rot @ V((s * r * sin(k * pi / 4), 0, r * cos(k * pi / 4)))
                    for k in range(-1, 8)
                ]
            )
        hand.grid(
            sections,
            "moss",
            vs=[0.47, 0.42, 0.39, 0.52, 0.35, 0.20],
            light=[[0.93 - 0.14 * cos(k * pi / 4) for k in range(9)] for _ in sections],
        )
        hand.f(sections[-1][:-1], "moss")
    pipe(
        hand,
        "moss",
        [
            (-s * 12, -6, 4, 9),
            (-s * 21, -14, 5, 8),
            (-s * 25, -24, 11, 6),
            (-s * 24, -30, 10, 4),
        ],
    )
    hand.finish(True, True)
    if carry:
        sling = joint(
            "Stringer",
            wrist,
            (0, -30, 0),
            neutral=rz(-90),
            sway=lambda a: rx(3 * sin(a)),
        )
        rod = Skin("Basket handle", sling)
        pipe(rod, "plank", [(-40, 0, 0, 6), (40, 0, 0, 6)], 8)
        for side in (-1, 1):
            pipe(
                rod,
                "rope",
                [
                    (side * 30, 4, 0, 2.5),
                    (side * 30, -8, 0, 2.5),
                    (side * 22, -21, 0, 2),
                ],
                5,
            )
        rod.finish(True, True)
        bream(sling, (-22, -19, 0), ry(17) @ rz(6), 0.76)
        bream(sling, (22, -19, 0), ry(-18) @ rz(16), 0.92)

publish(center=2.34, span=5.65)
