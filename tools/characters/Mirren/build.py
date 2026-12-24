"""Mirren, maker of mourning hats. Run in Blender after paint.py."""

import sys
from math import cos, exp, pi, sin, tau
from pathlib import Path

import bpy

sys.path[:0] = [
    str(Path(__file__).resolve().parent),
    str(Path(__file__).resolve().parents[1]),
]
from motions import ARM, FORE, HEAD, HEEL, HIP, SHIN, THIGH, TORSO, WAIST, hands
from packet import (
    Skin,
    V,
    direction,
    glob,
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
root = joint("Mirren · the milliner")
belly = joint("Spring", root, (0, WAIST, 0), neutral=identity)
chest = joint(
    "Stay",
    belly,
    r=TORSO,
    neutral=identity,
    sway=lambda t: rx(1.15 * sin(t)) @ rz(1.5 * sin(t)),
)
head = joint(
    "Whiskers",
    chest,
    (0, 143, 0),
    HEAD,
    identity,
    lambda t: ry(-7 * sin(t)) @ rz(3 * sin(t)) @ rx(2 * sin(2 * t)),
)
bell = joint("Crinoline", belly, neutral=identity, sway=lambda t: ry(1.8 * sin(t)))


def gem(mesh, p, r, shade="gold", height=1, n=7):
    x, y, z = p
    mesh.cut(
        shade,
        [
            (y + d * r * height, w * r, w * r, x, z, k)
            for d, w, k in [
                (0.96, 0.34, 1.17),
                (0.3, 1, 1.21),
                (-0.3, 0.97, 0.96),
                (-0.96, 0.3, 0.76),
            ]
        ],
        n,
        caps=(shade, shade),
    )


def piping(mesh, path, r, shade="brass", n=5):
    rows = []
    for j, p in enumerate(path):
        tangent = (
            V(path[min(j + 1, len(path) - 1)]) - V(path[max(j - 1, 0)])
        ).normalized()
        a = tangent.cross(
            V((0, 0, 1)) if abs(tangent.z) < 0.96 else V((1, 0, 0))
        ).normalized()
        b = tangent.cross(a)
        radius = r[j] if isinstance(r, list) else r
        rows.append(
            [
                V(p) + radius * (a * cos(i * tau / n) + b * sin(i * tau / n))
                for i in range(n + 1)
            ]
        )
    mesh.grid(
        rows,
        shade,
        light=[[1 + 0.25 * sin(tau * i / n) for i in range(n + 1)]] * len(rows),
    )
    mesh.f(rows[0][:-1], shade)
    mesh.f(rows[-1][:-1][::-1], shade)


# The projecting muzzle is part of the same unbroken unwrap as the cheeks.
muzzle = Skin("Foxfire · winter mask", head)


def nose(p, i, j, a):
    length = [0, 0, 0, 0, 4, 18, 32, 35, 29, 17, 4, 0][i]
    return (
        p.x,
        p.y + 5 * sin(a) ** 2 * exp(-(((i - 6) / 3) ** 2)),
        p.z + length * exp(-((a / 0.48) ** 2)),
    )


muzzle.cut(
    "fox",
    [
        (122, 19, 16, 0, -4, 0.82),
        (116, 43, 31, 0, -4, 0.98),
        (102, 59, 44, 0, -2, 1.06),
        (81, 68, 52, 0, -2, 1.12),
        (66, 70, 53, 0, -1, 1.12),
        (53, 69, 53, 0, 0, 1.04),
        (45, 65, 50, 0, 0, 1.07),
        (38, 62, 48, 0, 0, 1.04),
        (29, 55, 44, 0, 1, 1.02),
        (21, 46, 38, 0, 3, 0.97),
        (12, 34, 31, 0, 3, 0.86),
        (6, 19, 22, 0, 0, 0.79),
    ],
    40,
    vs=[0, 0.05, 0.15, 0.31, 0.44, 0.55, 0.609, 0.683, 0.778, 0.845, 0.935, 1],
    warp=nose,
    caps=("rust", "cream"),
)
muzzle.cut(
    "ink",
    [(46, 10, 6, 0, 81, 1.8), (43, 12, 7, 0, 83, 1.21), (35, 4, 3, 0, 83, 0.86)],
    9,
)
gem(muzzle, (-4, 45, 88), 2.2, "cream", 0.63)
# A flaring ruff of three swept cheek locks, each with a closed underside.
for s in (-1, 1):
    for j, (x, y, w) in enumerate([(100, 57, 1), (93, 32, 0.94), (85, 8, 0.86)]):
        lock = []
        for cx, cy, cz, r in [
            (26, 41 - j * 5, -5, 9),
            (54, 41 - j * 9, -4, 16),
            (67, 37 - j * 9, -3, 10),
            (x, y, -4, 0.65),
        ]:
            lock.append(
                [
                    (
                        s * cx,
                        cy + r * w * sin(tau * k / 8),
                        cz + r * w * 1.63 * cos(tau * k / 8),
                    )
                    for k in range(9)
                ]
            )
        muzzle.grid(
            lock,
            "fur" if not j else "cream",
            vs=[0.28, 0.51, 0.67, 0.86],
            light=[[0.93 + 0.21 * sin(tau * k / 8) for k in range(9)]] * 4,
        )
        muzzle.f(lock[0][:-1], "rust")
        muzzle.f(lock[-1][:-1], "cream")
muzzle.finish(smooth=True, recalc=True)

for s in (-1, 1):
    pivot = joint(
        f"Tuft {s}",
        head,
        (s * 39, 86, -5),
        rz(-s * 14),
        rz(-s * 14),
        lambda t, s=s: rz(s * 3 * sin(t)),
    )
    ear = Skin(f"Collecting dreams {s}", pivot)
    # A deep triangular cup, with continuous dark guard hair around the outside.
    cuplines = [
        (111, 0.9, 1, -4),
        (91, 10, 5, -3),
        (66, 20, 9, -1),
        (43, 26, 11, 0),
        (21, 31, 15, 0),
        (-4, 29, 19, -2),
    ]
    rows = []
    for y, w, d, z in cuplines:
        rows.append(
            [
                V((w * k, y, z + d * h))
                for k, h in [
                    (-1, 0),
                    (-0.81, 0.79),
                    (-0.56, 0.74),
                    (0, 0.26),
                    (0.56, 0.74),
                    (0.81, 0.79),
                    (1, 0),
                ]
            ]
        )
    ear.grid(rows, "ear", light=[[0.63, 0.89, 0.91, 1.12, 1.18, 0.96, 0.74]] * 6)
    back = [
        [row[-1], V((0, y, z - d)), row[0]] for (y, w, d, z), row in zip(cuplines, rows)
    ]
    ear.grid(
        back,
        "fur",
        vs=[0.19, 0.21, 0.32, 0.36, 0.44, 0.49],
        light=[
            [0.42, 0.49, 0.34],
            [0.48, 0.49, 0.4],
            [0.71, 0.87, 0.63],
            [0.72, 0.85, 0.69],
            [1, 0.91, 0.77],
            [0.88, 0.99, 0.62],
        ],
    )
    for i in [0, -1]:
        ear.f(rows[i] + back[i][1:2], "ink")
    ear.finish(smooth=True, recalc=True)
    drop = joint(
        f"Bell {s}",
        head,
        (s * 75, 16, -1),
        neutral=identity,
        sway=lambda t: rz(5 * sin(t)),
    )
    e = Skin(f"Wind chime {s}", drop)
    gem(e, (0, 4, 2), 4.5, "gold")
    piping(e, [(0, 2, 0), (0, -10, 0)], 1.25, "gold")
    gem(e, (0, -13, 0), 5.7, "teal", 1.25)
    gem(e, (0, -12, 1.7), 4.7, "jade", 1.14)
    gem(e, (0, -22, 0), 2.4, "gold")
    e.finish(True)

crown = Skin("Hat · poppy seeds", head, (-7, 117, 32), rz(11) @ rx(7))
crown.cut(
    "jet", [(2, 48, 36, 0, 0, 1.31), (-3, 47, 35, 0, 0, 0.82)], 20, caps=("teal", "ink")
)
crown.cut(
    "velveteen",
    [(34, 34, 30, 0, 0, 1.1), (31, 38, 32, 0, 0, 1.23), (3, 31, 24, 0, 0, 0.97)],
    18,
    caps=("teal", "jet"),
)
crown.cut(
    "silk", [(16, 35.6, 29, 0, 0, 1.25), (6, 34, 27, 0, 0, 1.19)], 18, caps=(None, None)
)
crown.cut(
    "gold",
    [(18, 36, 29.9, 0, 0, 1.15), (15, 35.8, 29.6, 0, 0, 1.07)],
    18,
    caps=(None, None),
)


def flower(h, p, size):
    x, y, z = p
    for k in range(6):
        a = tau * k / 6
        gem(
            h,
            (x + size * 0.6 * sin(a), y + size * 0.6 * cos(a), z),
            0.53 * size,
            "bright" if k % 2 else "silk",
            0.91,
            5,
        )
    gem(h, (x, y, z + size * 0.35), 0.56 * size, "night", 1, 7)
    gem(h, (x, y + 1, z + size * 0.74), 0.32 * size, "gold", 1, 7)


flower(crown, (-19, 11, 24), 14)
flower(crown, (-5, 7, 29), 8)
crown.finish(True)
pom = joint("Pompon", head, (-28, 121, 54), rz(17), rz(17), lambda t: rz(5 * sin(t)))
pin = Skin("Milliner's pins", pom)
for x, y in [(-8, 40), (4, 54), (17, 47)]:
    piping(pin, [(0, 0, 0), (x, y, 0)], 1, "gold")
    gem(pin, (x, y, 0), 4, "jade", 1.25)
pin.finish(True)

gown = Skin("Bodice · lacquer and silk", chest)
gown.cut(
    "bodice",
    [
        (113, 24, 24, 0, 0, 0.9),
        (108, 44, 26, 0, 0, 0.96),
        (96, 57, 32, 0, 2, 1),
        (80, 59, 39, 0, 6, 1.1),
        (64, 55, 39, 0, 8, 1.14),
        (39, 43, 34, 0, 2, 1.05),
        (16, 36, 29, 0, 0, 0.97),
        (0, 39, 31, 0, 0, 1),
        (-16, 48, 36, 0, 0, 0.83),
    ],
    24,
    caps=("ink", "ink"),
)
gown.cut(
    "velveteen",
    [
        (18, 37, 30, 0, 0, 1.32),
        (3, 40, 32, 0, 0, 1),
        (-9, 51, 43, 0, 0, 0.95),
        (-10, 47, 41, 0, 0, 0.77),
    ],
    24,
    caps=(None, None),
)
gem(gown, (0, 8, 32), 10, "gold", 1.3)
gem(gown, (0, 8, 37), 8, "teal", 1.23)
gem(gown, (-1, 10, 41), 4, "jade", 1.25)
# Collar. A neck under the gimp and a turned, fluted outer rim.
gown.cut(
    "cream",
    [(177, 25, 22, 0, 0, 0.94), (138, 19, 19, 0, 0, 0.97), (104, 22, 21, 0, 0, 0.96)],
    16,
    caps=("cream", "cream"),
)


def plait(p, i, j, a):
    k = 1 + 0.075 * cos(j * pi)
    return p.x * k, p.y - 8 * max(0, cos(a)) ** 2, p.z * k


gown.cut(
    "taffeta",
    [
        (128, 21, 22, 0, 0, 0.86),
        (127, 34, 32, 0, 0, 1.05),
        (123, 62, 47, 0, 0, 1.11),
        (120, 73, 49, 0, 2, 0.96),
        (116, 69, 46, 0, 2, 0.85),
        (110, 38, 32, 0, 0, 0.79),
    ],
    40,
    vs=[0, 0.14, 0.8, 1, 0.8, 0],
    warp=plait,
    repeat=5,
    caps=(None, None),
)
gown.cut(
    "jet", [(134, 22, 22, 0, 0, 1.21), (126, 24, 24, 0, 0, 1.14)], 16, caps=(None, None)
)
for s in (-1, 1):
    gown.grid(
        [
            [(s * (x + u), y, z + abs(u) * 0.16) for u in (-w, 0, w)]
            for x, y, z, w in [
                (4, 114, 48, 4),
                (24, 97, 49, 11),
                (18, 87, 46, 10),
                (12, 63, 49, 7),
                (17, 46, 40, 6),
            ]
        ],
        "velveteen",
    )
flower(gown, (0, 107, 52), 13)
gown.finish(smooth=True, recalc=True)


def pleat(p, i, j, a):
    t = min(1, max(0, (-p.y - 9) / 45))
    k = 1 + 0.047 * t * cos(j * pi / 2)
    return p.x * k, p.y + 3.8 * t * cos(j * pi / 2), p.z * k


skirts = Skin("Crinoline · red poppies", bell)
skirts.cut(
    "brocade",
    [
        (-2, 36, 29, 0, 0, 0.82),
        (-28, 59, 49, 0, 0, 0.93),
        (-49, 99, 79, 0, -2, 1.14),
        (-85, 125, 111, 0, -3, 1.18),
        (-124, 143, 131, 0, -3, 1.13),
        (-157, 153, 145, 0, -1, 1.08),
        (-173, 152, 144, 0, -1, 1.02),
        (-176, 149, 141, 0, -1, 0.93),
    ],
    60,
    vs=[0, 0.07, 0.23, 0.44, 0.66, 0.86, 0.99, 1],
    warp=pleat,
    repeat=5,
    caps=(None, None),
)
skirts.cut(
    "taffeta",
    [
        (-149, 144, 135, 0, -2, 0.61),
        (-173, 147, 139, 0, 0, 0.87),
        (-190, 159, 151, 0, 0, 1.13),
        (-196, 158, 150, 0, 0, 1.04),
        (-200, 151, 144, 0, 0, 0.77),
    ],
    60,
    repeat=10,
    warp=pleat,
    caps=(None, None),
)
skirts.cut(
    "jet",
    [
        (-196, 151, 143, 0, 0, 0.96),
        (-170, 132, 125, 0, 0, 0.88),
        (-133, 123, 116, 0, 0, 0.72),
        (-76, 90, 80, 0, 0, 0.54),
    ],
    30,
    caps=(None, "ink"),
)
skirts.finish(True)
brush = joint(
    "Brush",
    belly,
    (0, -18, -49),
    neutral=identity,
    sway=lambda t: ry(8 * sin(t)) @ rz(4 * sin(t)),
)
tail = Skin("Brush · frosted tip", brush)
curve = [
    (0, 0, 18, 14),
    (-6, 7, -11, 28),
    (-18, 8, -61, 44),
    (-43, 5, -109, 54),
    (-85, -4, -143, 64),
    (-137, 2, -158, 74),
    (-188, 27, -159, 65),
    (-226, 65, -146, 54),
    (-246, 112, -132, 41),
    (-245, 156, -109, 20),
    (-231, 185, -94, 3),
]
rings = []
normal = V((0, 1, 0))
for i, (x, y, z, r) in enumerate(curve):
    p = V((x, y, z))
    aim = V(curve[min(i + 1, len(curve) - 1)][:3]) - V(curve[max(i - 1, 0)][:3])
    ortho = direction(aim, normal)
    normal = ortho.col[2].copy()
    rings.append(
        [
            p
            + ortho
            @ V((sin(j * tau / 20) * r, 0, cos(j * tau / 20) * r))
            * (1 + 0.08 * (j % 2))
            for j in range(21)
        ]
    )
for i in (0, 10):
    tail.grid(
        [row[i : i + 11] for row in rings],
        "fur",
        vs=[0, 0.06, 0.17, 0.24, 0.32, 0.42, 0.5, 0.62, 0.76, 0.87, 1],
        light=[[0.94 + 0.19 * sin(j * tau / 20 + 0.42) for j in range(i, i + 11)]]
        * len(rings),
    )
tail.f(rings[-1][:-1], "pearl")
tail.f(rings[0][:-1], "rust")
tail.finish(True, recalc=True)

for s in (-1, 1):
    thigh = joint(f"Hop {s}", root, (s * 26, HIP, 0), neutral=identity)
    knee = joint(f"Skip {s}", thigh, (0, -THIGH, 0), neutral=identity)
    heel = joint(f"Point {s}", knee, (0, -SHIN, 0), neutral=identity)
    leg = Skin(f"Dancing hose {s}", thigh)
    leg.cut(
        "stocking",
        [
            (2, 22, 22, 0, 0, 0.63),
            (-56, 24, 23, 0, 0, 0.67),
            (-98, 16, 16, 0, 0, 0.77),
            (-115, 15, 14, 0, 0, 0.93),
            (-123, 10, 10, 0, 0, 0.91),
        ],
        12,
    )
    leg.finish(True)
    leg = Skin(f"Candy stripe {s}", knee)
    leg.cut(
        "stocking",
        [
            (9, 12, 12, 0, 0, 0.86),
            (1, 15, 14, 0, 0, 0.92),
            (-22, 14, 14, 0, 0, 0.96),
            (-45, 17, 17, 0, -3, 1.12),
            (-62, 15, 15, 0, -3, 1.1),
            (-92, 10, 10, 0, -1, 0.95),
            (-120, 9, 9, 0, 0, 0.84),
        ],
        12,
        vs=[0, 0.07, 0.25, 0.43, 0.61, 0.82, 1],
    )
    leg.finish(True)
    slipper = Skin(f"Button boot {s}", heel, (0, -HEEL, 0))
    slipper.cut(
        "boot",
        [
            (76, 19, 20, 0, -3, 1.21),
            (68, 18, 19, 0, -3, 1.11),
            (48, 13, 14, 0, -1, 1.33),
            (30, 13, 15, 0, 1, 1.04),
            (22, 15, 22, 0, 9, 1.18),
            (14, 16, 31, 0, 21, 1.39),
            (7, 17, 33, 0, 21, 1.16),
            (2, 17, 30, 0, 24, 0.96),
            (0, 17, 28, 0, 25, 0.97),
        ],
        16,
        vs=[0, 0.115, 0.38, 0.60, 0.72, 0.78, 0.9, 0.96, 1],
        caps=(None, "ink"),
    )
    slipper.cut(
        "night",
        [(16, 12, 10, 0, -3, 1), (4, 10, 8, 0, -2, 0.9), (0, 11, 8, 0, -2, 0.87)],
        10,
    )
    slipper.cut(
        "brass",
        [(76, 19, 20, 0, -3, 1), (70, 14, 14, 0, -3, 0.82)],
        16,
        caps=(None, None),
    )
    for i in range(3):
        gem(slipper, (s * (18 - 2 * i), 65 - 11 * i, 2), 3.6, "gold", 1)
    flower(slipper, (0, 17, 39), 8)
    slipper.finish(True)


def track_release(owner, store):
    # Release the shaft and uncurl the grip on the neutral examination track.
    for clip, end in (("TPose", 1), ("Idle", 144)):
        for f in (0, end):
            store(int(clip == "Idle"), f)
        track(owner, clip)


def fingers(parent, s):
    hand = Skin(f"Kid glove {s}", parent)
    bent = {}

    def point(opened, grip=None):
        a = V((s * opened[0], -opened[1], opened[2]))
        if grip:
            bent[tuple(round(v, 5) for v in a)] = V((s * grip[0], -grip[1], grip[2]))
        return a

    web = []
    for row, (x, y, w, d) in enumerate(
        [(-0.6, -3, 6.7, 5), (-1.1, 6, 8.6, 5.5), (-1.2, 14, 10.5, 5), (0, 21, 10, 4)]
    ):
        web.append(
            [
                [
                    point(
                        (
                            x + w * (j * 0.5 - 1),
                            y + ([0, 1, 1, 0, -2][j] if row == 3 else 0),
                            k * d - 0.41 * (j - 2) ** 2,
                        )
                    )
                    for j in range(5)
                ]
                for k in (1, -1)
            ]
        )
    for k in (0, 1):
        hand.grid([r[k] for r in web], "jet", light=[[1.31] * 5] * 4)
    for i in range(3):
        for j in (0, 4):
            if (i, j) != (1, 0):
                hand.f(
                    [web[i][0][j], web[i + 1][0][j], web[i + 1][1][j], web[i][1][j]],
                    "jet",
                )

    def extend(loop, following):
        for layer in following:
            for j in range(4):
                hand.f(
                    [loop[j - 1], layer[j - 1], layer[j], loop[j]],
                    "jet",
                    light=[1.43, 1.37, 0.91, 0.76][j],
                )
            loop = layer
        hand.f(loop, "ink")

    corners = [(-1, 1), (1, 1), (1, -1), (-1, -1)]
    for j, L in enumerate((18, 20, 18, 14)):
        x = (j - 1.5) * 5
        base = [web[3][0][j], web[3][0][j + 1], web[3][1][j + 1], web[3][1][j]]
        steps = []
        for i, (p, d, dy, dz, ang) in enumerate(
            [
                (0.36, 2.38, 27, 0, 0.47),
                (0.67, 2.28, 29, -6, 1.52),
                (0.89, 2.14, 26, -11.9, 2.6),
                (1, 1.64, 20.8 + (j - 1) ** 2 * 0.5, -11.5, 3.05),
            ]
        ):
            steps.append(
                [
                    point(
                        (
                            x * (1 + 0.27 * p) + u * d,
                            21 + p * L - (j == 3) * 1.6,
                            v * d - 1 - 6 * p * p,
                        ),
                        (
                            x + u * d,
                            dy + sin(ang) * d * v - 0.31 * j,
                            dz + cos(ang) * d * v,
                        ),
                    )
                    for u, v in corners
                ]
            )
        extend(base, steps)
    # The thumb spreads from a broad rectangular opening on the radial edge.
    base = [web[1][0][0], web[2][0][0], web[2][1][0], web[1][1][0]]
    thumb = []
    for i, (x, y, z, d, dx, dy, dz) in enumerate(
        [
            (-14, 15, -2, 3.42, -12, 13, -4),
            (-17, 20, -3, 2.9, -11, 16, -8),
            (-19, 25, -5, 2.4, -9, 19, -12),
            (-19.4, 27, -6, 1.8, -4, 20, -13),
        ]
    ):
        k = (0.35, 0.73, 0.87, 1)[i]
        thumb.append(
            [
                point(
                    (x + k * u * d, y + (1 - k) * u * d, z + v * d),
                    (dx - v * d, dy + u * d, dz + 0.22 * d * u),
                )
                for u, v in corners
            ]
        )
    extend(base, thumb)
    mesh = hand.finish(True, recalc=True)
    # Subdivide the same connected cage twice. Carry the resulting positions
    # across as a morph so the glTF has identical topology in both grips.
    cage = mesh.data
    creases = cage.attributes.get("sharp_edge")
    if creases:
        cage.attributes.remove(creases)
    mod = mesh.modifiers.new(name="Glove seams", type="SUBSURF")
    mod.levels = 1

    def refine():
        bpy.context.view_layer.update()
        surface = mesh.evaluated_get(bpy.context.evaluated_depsgraph_get())
        return bpy.data.meshes.new_from_object(surface)

    opened = refine()
    if s > 0:
        for p, target in bent.items():
            cage.vertices[hand.index[p]].co = glob(target)
        cage.update()
        closed = refine()
    mesh.modifiers.remove(mod)
    mesh.data = opened
    bpy.data.meshes.remove(cage)
    opened.name = hand.label
    if s > 0:
        mesh.shape_key_add(name="Basis")
        close = mesh.shape_key_add(name="Handle")
        for v in closed.vertices:
            close.data[v.index].co = v.co
        bpy.data.meshes.remove(closed)

        def release(value, f):
            close.value = value
            close.keyframe_insert("value", frame=f)

        track_release(mesh.data.shape_keys, release)


for s in (-1, 1):
    upper, fore, palm = hands(s)
    shoulder = joint(
        f"Shoulder {s}", chest, (s * 52, 95, 0), upper, direction((s, 0, 0), (0, 1, 0))
    )
    elbow = joint(
        f"Cuff {s}", shoulder, (0, -ARM, 0), upper.transposed() @ fore, identity
    )
    wrist = joint(
        f"Fingers {s}", elbow, (0, -FORE, 0), fore.transposed() @ palm, identity
    )
    sleeve = Skin(f"Gigot {s}", shoulder)
    sleeve.cut(
        "silk",
        [
            (12, 11, 10, 0, 0, 0.84),
            (6, 21, 21, 0, 0, 1.12),
            (-6, 31, 30, 0, 0, 1.16),
            (-22, 34, 33, 0, 0, 1.06),
            (-40, 28, 28, 0, 0, 0.96),
            (-52, 16, 16, 0, 0, 0.78),
        ],
        16,
        repeat=2,
    )
    sleeve.cut(
        "taffeta",
        [
            (-47, 23, 23, 0, 0, 0.95),
            (-56, 16, 16, 0, 0, 1.14),
            (-65, 21, 21, 0, 0, 0.96),
            (-64, 18, 18, 0, 0, 0.76),
            (-59, 12, 12, 0, 0, 0.72),
        ],
        20,
        vs=[0, 0.34, 1, 0.86, 0.76],
        warp=pleat,
        repeat=4,
        caps=(None, None),
    )
    sleeve.cut(
        "jet",
        [
            (-51, 15, 15, 0, 0, 1.1),
            (-72, 13, 13, 0, 0, 1.36),
            (-79, 12, 12, 0, 0, 1.27),
            (-86, 8, 8, 0, 0, 0.84),
        ],
        12,
    )
    sleeve.finish(True)
    gauntlet = Skin(f"Piping {s}", elbow)
    gauntlet.cut(
        "jet",
        [
            (8, 9, 9, 0, 0, 1.12),
            (1, 12, 12, 0, 0, 1.17),
            (-26, 13, 12, 0, 0, 1.38),
            (-57, 8, 8, 0, 0, 1.33),
            (-73, 7, 7, 0, 0, 0.99),
        ],
        12,
    )
    gauntlet.cut(
        "velveteen",
        [
            (-46, 14, 14, 0, 0, 1.09),
            (-61, 12, 12, 0, 0, 1.05),
            (-69, 10, 10, 0, 0, 0.96),
        ],
        14,
        caps=(None, None),
    )
    gauntlet.cut(
        "brass",
        [(-46, 14, 14, 0, 0, 1.1), (-49, 14, 14, 0, 0, 1.3)],
        14,
        caps=(None, None),
    )
    for i in range(3):
        gem(gauntlet, (0, -50 - i * 6, 13 - i), 2.1, "gold")
    gauntlet.finish(True)
    fingers(wrist, s)

# In the grasp frame local -X runs between the curled fingertips and palm.
shaft = joint("Bumbershoot", wrist, (0, -23, -6.7), rz(90))


def release(value, f):
    shaft.scale = (0.001 if not value else 1.0,) * 3
    shaft.keyframe_insert("scale", frame=f)


track_release(shaft, release)
shade = Skin("Sunshade · poppy silk", shaft, (0, 89, 0))
piping(shade, [(0, -130, 0), (0, 357, 0)], 3.5, "mahogany", 8)
for y in [-125, -103, -72, 201, 205, 279, 349]:
    shade.cut("gold", [(y + 3, 5, 5, 0, 0, 1.25), (y - 3, 5, 5, 0, 0, 1.08)], 8)
gem(shade, (0, -135, 0), 7.5, "teal", 1.4)
gem(shade, (0, -146, 0), 3.5, "gold")
gem(shade, (0, 360, 0), 10, "teal", 1.5)
gem(shade, (0, 375, 0), 6, "gold", 1.34)
# A scalloped rim between twelve gilded stays. The underside is visible.
panels = [
    (5, 344),
    (36, 342),
    (92, 327),
    (151, 304),
    (194, 274),
    (202, 261),
    (201, 249),
]


def ray(angle, d, y, bow=0):
    return V(((d - bow) * sin(angle), y + bow, (d - bow) * cos(angle)))


for i in range(12):
    theta = tau * i / 12
    cloth = [
        [
            ray(
                theta + j * tau / 48,
                d,
                y,
                (-10 if d > 195 else 5) * sin(j * pi / 4) * d / 202,
            )
            for j in range(5)
        ]
        for d, y in panels
    ]
    shade.grid(
        cloth,
        "canopy",
        vs=[0, 0.12, 0.37, 0.64, 0.83, 0.91, 1],
        light=[[0.86, 1.06, 1.17, 1.09, 0.89]] * 7,
    )
    seam = [row[0] for row in cloth]
    piping(shade, seam, 1.62, "gold")
    piping(shade, [(0, 203, 0), ray(theta, 134, 308)], 1.34, "brass")
    piping(shade, [seam[-1], ray(theta, 202, 231)], 1.19, "gold")
    gem(shade, ray(theta, 202, 230), 5, "gold", 1.2)
    gem(shade, ray(theta, 202, 219), 6, "silk", 1.6)
shade.finish(True, recalc=True)
publish(center=4.21, span=9.5)
