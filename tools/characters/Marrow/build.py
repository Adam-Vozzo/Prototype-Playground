"""Marrow, keeper of the sounding bell. Build with Blender 5.3 from factory startup."""

import math
import sys
from math import cos, pi, sin, tau
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from Marrow.linkage import arm as arm_pivots
from Marrow.linkage import leg as leg_pivots
from packet import Skin, V, glob, identity, joint, publish, rx, ry, rz, setup, track

sc = setup(__file__)
root = joint("Marrow / the last sounding", neutral=identity)
sides = (-1, 1)
Z = V((0, 0, 1))
X = V((1, 0, 0))


def pipe(mesh, t, path, r=4, n=6, light=1, front=Z):
    """Sweep along the centre line with parallel-transported elliptic rings."""
    points = [V(p) for p in path]
    if isinstance(r, (float, int)):
        r = [r] * len(points)
    rows = []
    shades = []
    forward = V(front)
    for i, p in enumerate(points):
        down = (
            points[min(i + 1, len(points) - 1)] - points[max(0, i - 1)]
        ).normalized()
        if abs(down.dot(forward)) > 0.985:
            forward = X if abs(down.dot(X)) < 0.95 else Z
        right = forward.cross(down).normalized()
        forward = down.cross(right).normalized()
        row = []
        shade = []
        for j in range(n + 1):
            a = tau * j / n - pi
            w, d = r[i] if isinstance(r[i], tuple) else (r[i], r[i])
            row.append(p + right * w * sin(a) + forward * d * cos(a))
            normal = right * sin(a) + forward * cos(a)
            shade.append(
                (light[i] if isinstance(light, list) else light)
                * (0.79 + 0.18 * normal.y + 0.15 * normal.z - 0.115 * normal.x)
            )
        rows.append(row)
        shades.append(shade)
    mesh.grid(rows, t, light=shades)
    for k in (0, -1):
        mesh.f(rows[k][:-1] if k == 0 else rows[k][-2::-1], t, light=0.67)


def boss(mesh, p, r, depth, texture="pin", q=identity, n=8):
    # Turned axle with a recessed screw or tide seal. Join the bevels
    # to the cylindrical wall so that each axle is one closed solid.
    unit = [V((sin(tau * i / n), cos(tau * i / n), 0)) for i in range(n + 1)]
    profile = [(-depth - 2, 0.93), (-depth, 1), (depth, 1), (depth + 2, 0.93)]
    rows = [[V(p) + q @ (Z * z + u * r * k) for u in unit] for z, k in profile]
    light = [0.8 + (q @ u).y * 0.19 - (q @ u).x * 0.1 + (q @ u).z * 0.18 for u in unit]
    mesh.grid(rows[1:3], "iron", light=[light, light])
    for side in sides:
        mesh.grid(rows[:2] if side < 0 else rows[2:], "brass", light=[light, light])
        cap = rows[0 if side < 0 else -1][:-1]
        uv = [(0.5 + side * u.x * 0.49, 0.5 - u.y * 0.49) for u in unit[:-1]]
        mesh.f(cap[::-side], texture, uv[::-side])


def curl(mesh, t, p, r, thick, angle=identity, n=12):
    # Tubular closed ring, used for the bell shackle and votive halo.
    grid = []
    light = []
    for j in range(n + 1):
        a = tau * j / n
        out = V((sin(a), cos(a), 0))
        grid.append(
            [
                V(p)
                + angle
                @ (
                    out * (r + thick * cos(i * tau / 6))
                    + Z * (thick * sin(i * tau / 6))
                )
                for i in range(7)
            ]
        )
        light.append(
            [
                0.82 + 0.12 * cos(a) - 0.08 * sin(a) + 0.14 * sin(i * tau / 6)
                for i in range(7)
            ]
        )
    mesh.grid(grid[::-1], t, light=light[::-1])


# Keystone mask. The angular jaw and little projecting nose are modelled
# into the face, while the eye sockets are painted in a frontal projection.
head = joint(
    "Listening",
    root,
    (0, 437, 107),
    ry(7) @ rz(-5) @ rx(3),
    identity,
    lambda t: ry(-6 * sin(t)) @ rz(2 * sin(t * 2)) @ rx(3 * sin(t)),
)
mask = Skin("Salt porcelain / eyes", head)
sections = [
    (118, 22, 25, -4),
    (106, 48, 46, -1),
    (85, 60, 57, 0),
    (59, 62, 59, 1),
    (43, 58, 57, 3),
    (36, 55, 54, 7),
    (26, 47, 48, 11),
    (12, 33, 36, 16),
    (5, 20, 26, 18),
    (2, 9, 12, 25),
]
rings = []
for i, (y, w, d, z) in enumerate(sections):
    row = []
    for j in range(16):
        a = tau * (j / 16 - 0.5)
        row.append(
            (
                w * sin(a),
                y,
                z
                + d * math.copysign(abs(cos(a)) ** 0.64, cos(a))
                + (5 if i == 4 and j == 8 else 0),
            )
        )
    rings.append(row)
for i, row in enumerate(rings[:-1]):
    for j in range(16):
        idx = [(i, j), (i + 1, j), (i + 1, (j + 1) % 16), (i, (j + 1) % 16)]
        v = [rings[a][b] for a, b in idx]
        mask.f(
            v,
            "veil" if 4 <= j < 12 else "bone",
            [(0.5 + x / 126, (116 - y) / 114) for x, y, z in v],
            [
                (0.86 + 0.165 * cos((b - 8) * pi / 8) - 0.05 * sin((b - 8) * pi / 8))
                * (0.75 if a in (0, 1, 9) else 1)
                for a, b in idx
            ],
        )
mask.f(rings[0], "bone")
mask.f(rings[-1][::-1], "bone")
mask.finish(smooth=True)

hair = Skin("Sea grass / undercut", head)
hair.cut(
    "grass",
    [
        (115, 49, 45, 0, -3, 0.74),
        (91, 63, 65, 0, -5, 1),
        (65, 68, 67, 0, -8, 1),
        (28, 70, 63, 0, -13, 0.81),
        (-7, 56, 52, 0, -16, 0.66),
    ],
    16,
    warp=lambda p, i, j, a: (
        p.x,
        p.y + max(0, cos(a)) ** 2 * max(0, i - 1) * 33,
        p.z - 18 * max(0, cos(a)),
    ),
    caps=("ink", "ink"),
)
for j in range(6):
    row = []
    for i, (h, w, d) in enumerate(
        [(91, 62, 65), (60, 68, 74), (16, 72, 75), (-21, 81, 69)]
    ):
        row.append([])
        for k in range(4):
            a = 0.84 + (j + k / 3) * 0.78 + 0.04 * i
            row[-1].append(
                (
                    sin(a) * w,
                    h + 3 * i * sin(5 * a) - 6 * i * abs(sin(a)),
                    cos(a) * d - 6 - i * 3,
                )
            )
    hair.grid(row, "wisp", light=[[0.78] * 4, [1] * 4, [0.88] * 4, [0.75] * 4])
for s in sides:
    # Temple locks split round the painted sightline.
    for layer in (0, 1):
        rows = []
        for i, (x, y, z, w) in enumerate(
            [
                (38, 102, 43, 12),
                (51, 77, 42, 12),
                (57, 56, 39, 10),
                (58, 21, 40, 9),
                (50, -13, 43, 8),
            ]
        ):
            rows.append(
                [
                    (
                        s * (x + w * k + layer * (6 + 1.7 * i)),
                        y + layer * 4 + k * 3,
                        z - w * k - 15 * layer + 4 * (1 - abs(k)),
                    )
                    for k in (-1, 0, 1)
                ]
            )
        hair.grid(
            rows if s == 1 else [row[::-1] for row in rows],
            "wisp",
            vs=[0, 0.23, 0.39, 0.57, 1],
        )
    hair.grid(
        [
            [(s * x, y, z) for x, y, z in row][::s]
            for row in (
                [(0, 105, 63), (28, 105, 54), (52, 105, 43)],
                [(13, 88, 64), (35, 87, 58), (53, 82, 47)],
                [(30, 66 - s * 6, 62), (48, 63, 50), (58, 56, 39)],
            )
        ],
        "wisp",
        vs=[0, 0.48, 1],
    )
hair.finish()

for s in sides:
    ear = joint(
        "Gill " + str(s),
        head,
        (s * 54, 55, 7),
        ry(12 * s) @ rz(10 * s),
        ry(12 * s) @ rz(7 * s),
        lambda t, s=s: ry(s * 4 * sin(t * 2)) @ rz(3 * sin(2 * t)),
    )
    gill = Skin("Lionfish vanes", ear)
    web = []
    for h in range(5):
        web.append(
            [
                (s * 3, 23 - h * 11, 6),
                (s * (47 - 6 * h), 33 - h * 18, 10 - 2 * h),
                (s * (98 - 10 * h), 55 - h * 25, 2 - h * 3),
            ]
        )
    gill.grid(
        [row[::s] for row in web], "fin", us=[0, 0.49, 1] if s > 0 else [1, 0.49, 0]
    )
    for h, row in enumerate(web[:4]):
        pipe(gill, "bone", row, [6, 4, 1], 5)
    boss(gill, (s * 22, 0, 0), 21, 10, "pin")
    pipe(gill, "brass", [(s * 33, -10, 7), (s * 44, -12, 12), (s * 45, -14, 23)], 4, 6)
    gill.finish()
    drop = joint(
        "Ear weight " + str(s),
        ear,
        (s * 45, -14, 23),
        rz(-8 * s),
        identity,
        lambda t, s=s: rz(-3 * sin(t * 2) + s * 2 * sin(t)),
    )
    charm = Skin("Offering / drop", drop)
    curl(charm, "brass", (0, -9, 0), 10, 2.5)
    length = 29 - s * 4
    pipe(charm, "brass", [(0, -15, 0), (0, -length, 0)], 2, 5)
    pipe(
        charm,
        "silk",
        [(0, -length + 9, 0), (0, -length, 0), (0, -length - 23, 0)],
        [3, 8, 2],
    )
    charm.finish()

# Enamel mitre with a pilgrim's halo. The latter is bolted to the back
# plate, so the mask can turn independently inside the ring.
hat = Skin("Oilskin crown / sounding gauge", head)
hat.cut(
    "shell",
    [
        (154, 9, 12, 0, -18, 1.12),
        (145, 36, 40, 0, -14, 1.19),
        (129, 56, 52, 0, -11, 1.1),
        (106, 70, 67, 0, -7, 1.16),
        (98, 77, 72, 0, -4, 1.04),
        (88, 79, 73, 0, -3, 0.9),
    ],
    16,
    vs=[0, 0.1, 0.35, 0.7, 0.8, 1],
    repeat=2,
    warp=lambda p, i, j, a: (p.x, p.y + 5 * cos(a * 2) * (i / 5), p.z),
)
hat.cut(
    "brass",
    [(98, 79, 75, 0, -3, 1.06), (94, 81, 77, 0, -3, 1.14), (92, 82, 77, 0, -3, 0.82)],
    16,
    warp=lambda p, i, j, a: (p.x, p.y + 5 * cos(a * 2), p.z),
    caps=("coal", "ink"),
)
boss(hat, (0, 103, 69), 19, 7, "seal", rx(-16), 12)
pipe(
    hat,
    "brass",
    [(0, 146, -18), (0, 159, -18), (0, 164, -18), (0, 179, -18)],
    [14, 9, 12, 2],
)
for s in sides:
    # Three gill slots inset into the hood.
    for i in range(3):
        a = s * (0.7 + i * 0.29)
        q = ry(math.degrees(a)) @ rx(-22)
        p = V((sin(a) * 66, 116, cos(a) * 63 - 8))
        hat.box("iron", p, (10, 19, 5), q, "brass")
        hat.box("ink", p + q @ V((0, 0, 3)), (6, 14, 2), q, "rust")
hat.finish()
frame = Skin("Brass aureole", root)
curl(frame, "brass", (0, 522, 4), 119, 7, rx(-6), 20)
for k in range(-4, 5):
    a = k * pi / 10
    v = V((sin(a), cos(a), -0.12))
    p = V((0, 522, 4))
    pipe(
        frame,
        "brass",
        [p + v * 112, p + v * 124, p + v * (152 if k == 0 else 144 - 9 * (k % 2))],
        [5, 12 if k == 0 else 9, 1.3],
    )
    boss(frame, p + v * 120, 7.5, 8, "pin", n=6)
frame.finish()

# Four curved ribs in a pair of wishbones. The bell swings between
# these, leaving an open window beneath each shoulder.
hull = Skin("Belfry / ribs", root)
for s in sides:
    for front in sides:
        rows = [
            (s * x, y, front * z)
            for x, y, z in [
                (3, 449, 38),
                (69, 432, 50),
                (111, 399, 55),
                (126, 345, 57),
                (133, 252, 54),
                (126, 187, 45),
            ]
        ]
        pipe(
            hull,
            "blade",
            rows,
            [(19, 18), (24, 23), (20, 18), (16, 16), (12, 12), (19, 21)],
            8,
            front=Z * front,
        )
        pipe(
            hull,
            "brass",
            [(x, y, z + front * 16) for x, y, z in rows],
            [4, 9, 7, 4, 4, 7],
            6,
        )
        # Narrow members and a break between them make the open chest legible.
        pipe(
            hull,
            "iron",
            [
                (s * x, y, front * z)
                for x, y, z in [
                    (68, 435, 46),
                    (105, 429, 64),
                    (147, 366, 75),
                    (150, 275, 65),
                    (135, 189, 50),
                ]
            ],
            [7, 10, 9, 5, 12],
            6,
        )
    pipe(
        hull,
        "casing",
        [
            (s * 137, 184, -67),
            (s * 137, 191, -34),
            (s * 137, 196, 39),
            (s * 137, 186, 66),
        ],
        [21, 31, 31, 23],
        8,
    )
    pipe(
        hull,
        "green",
        [(s * 139, 195, 0), (s * 164, 248, -1), (s * 159, 320, -3), (s * 139, 343, -5)],
        [21, 17, 18, 20],
        8,
    )
    boss(hull, (s * 132, 339, 0), 37, 75, "seal", n=10)
    boss(hull, (s * 139, 197, 0), 23, 71, "pin")
    for x, y, z in [(131, 344, 0), (163, 210, 0)]:
        boss(hull, (s * x, y, z), 23, 49 if y > 300 else 17, "pin", ry(s * 90))
hull.finish()

# The rear drum carries the windlass. The axle is shared by both arches.
shell = Skin("Windlass / nave", root)
shell.cut(
    "shell",
    [
        (514, 15, 19, 0, -41, 1),
        (499, 55, 52, 0, -37, 1.16),
        (464, 101, 94, 0, -21, 1.08),
        (431, 124, 127, 0, -11, 0.98),
        (410, 128, 131, 0, -7, 0.94),
        (388, 86, 98, 0, -5, 0.74),
    ],
    16,
    repeat=4,
    vs=[0, 0.15, 0.44, 0.8, 0.95, 1],
    warp=lambda p, i, j, a: (p.x, p.y + (8 * sin(4 * a) if i == 4 else 0), p.z),
)
boss(shell, (0, 432, -124), 60, 22, "dial", rx(12), 14)
curl(shell, "rope", (0, 432, -142), 54, 6, rx(12), 16)
for s in sides:
    pipe(
        shell,
        "brass",
        [(0, 500, -45), (s * 39, 486, -90), (s * 66, 442, -123), (s * 77, 394, -91)],
        7,
        6,
    )
    pipe(
        shell,
        "iron",
        [(s * 36, 415, -109), (s * 66, 371, -87), (s * 122, 310, -52)],
        12,
        6,
    )
    pipe(
        shell,
        "wire",
        [
            (s * 43, 437, -122),
            (s * 68, 389, -115),
            (s * 72, 343, -111),
            (s * 88, 309, -96),
            (s * 142, 291, -45),
            (s * 155, 314, -18),
        ],
        6,
    )
shell.finish()
# The needle on the tide dial responds to the motion of the clapper.
gauge = joint(
    "Depth gauge",
    root,
    (0, 437, -149),
    rx(12) @ ry(180) @ rz(34),
    rx(12) @ ry(180),
    lambda t: rz(16 * sin(t) + 3 * cos(t * 2)),
)
needle = Skin("Lead and counterweight", gauge)
pipe(needle, "red", [(0, -20, 3), (0, -16, 3), (0, 0, 3), (0, 39, 3)], [4, 7, 4, 1])
boss(needle, (0, 0, 4), 8, 5, "pin")
needle.finish()

# The tongue and the casting are concentric at rest, then lag one
# another by a quarter cycle. The interior really returns to the crown.
shackle = Skin("Hanger and shackle", root)
curl(shackle, "brass", (0, 373, 0), 28, 8, identity, 12)
boss(shackle, (0, 388, 0), 13, 31, "pin")
shackle.finish()
bell_axis = joint(
    "Dead slow",
    root,
    (0, 377, 0),
    rz(-1),
    identity,
    lambda t: rz(2.6 * sin(t)) @ rx(2 * sin(t * 2)),
)
bell = Skin("Sounding bell / lip and throat", bell_axis)
profile = [
    (-18, 16, 0.75),
    (-28, 23, 0.84),
    (-34, 44, 1.06),
    (-47, 55, 1.1),
    (-56, 56, 0.95),
    (-61, 57, 1),
    (-94, 59, 0.92),
    (-129, 67, 0.99),
    (-147, 74, 1.03),
    (-157, 87, 1.12),
    (-166, 90, 1.1),
    (-173, 90, 0.88),
]
mouth = bell.cut(
    "bell",
    [(y, r, r, 0, 0, l) for y, r, l in profile],
    20,
    vs=[0, 0.05, 0.12, 0.18, 0.235, 0.27, 0.45, 0.67, 0.76, 0.88, 0.91, 1],
    caps=("iron", None),
)
inside = [mouth[-1]]
for r, y in [(81, -173), (64, -143), (52, -116), (44, -61), (20, -43)]:
    inside.append([(x * r / 90, y, z * r / 90) for x, _, z in mouth[-1]])
bell.grid(
    inside, "brass", light=[[l] * 21 for l in [0.88, 0.52, 0.37, 0.26, 0.19, 0.13]]
)
bell.f(inside[-1][-2::-1], "ink")
curl(bell, "iron", (0, -25, 0), 20, 8, ry(90))
bell.finish(smooth=True)
tongue = joint(
    "Clapper",
    bell_axis,
    (0, -36, 0),
    rz(4),
    identity,
    lambda t: rz(-7 * cos(t)) @ rx(-2 * sin(t * 2)),
)
clapper = Skin("Clapper / drop weight", tongue)
pipe(clapper, "iron", [(0, 0, 0), (0, -132, 0)], 10, 8)
clapper.cut(
    "casing",
    [
        (y, r, r, 0, 0, l)
        for y, r, l in [
            (-122, 11, 0.55),
            (-134, 23, 0.71),
            (-147, 27, 0.88),
            (-166, 21, 0.9),
            (-173, 11, 0.84),
        ]
    ],
    10,
)
curl(clapper, "brass", (0, -179, 0), 11, 3)
clapper.finish()

silk = Skin("Witness sash", root)
silk.cut(
    "silk",
    [
        (468, 50, 47, 0, 97, 0.72),
        (448, 69, 68, 0, 100, 0.98),
        (429, 77, 77, 0, 99, 1.15),
        (412, 63, 76, 0, 98, 0.98),
        (399, 43, 53, 0, 89, 0.79),
    ],
    14,
    warp=lambda p, i, j, a: (p.x, p.y + 6 * sin(a * 2 + i * 0.75) - 6 * cos(a), p.z),
    repeat=2,
)
boss(silk, (0, 419, 172), 16, 7, "seal")
silk.finish()
for s in sides:
    stream = joint(
        "Votive ribbon " + str(s),
        root,
        (s * 45, 424, 141),
        rz(s * 32),
        rz(26 * s),
        lambda t, s=s: rx(4 * sin(t) + s * 3 * sin(2 * t)),
    )
    cloth = Skin("Votive / torn hem", stream)
    cloth.grid(
        [
            [(x + s * 15 * sin(i * 0.7), -h, z - 5 * cos(x * 0.07)) for x in (-w, 0, w)]
            for i, (h, w, z) in enumerate(
                [
                    (0, 17, 0),
                    (23, 19, 22),
                    (52, 16, 13),
                    (85, 17, 7),
                    (114 + 13 * s, 19, 16),
                ]
            )
        ],
        "banner",
    )
    cloth.finish()


# Each pair shares a leg pattern and joint lengths. Only the hip azimuth
# changes between idle and the rest pose. The merus bows out to allow a
# free sliding rod beneath the plate, followed by a folded, pointed toe.
def walking_leg(s, pair):
    side, origin, swivel, knee, ankle, toe, flip = leg_pivots(s, pair)
    rest_yaw = [17, 163, 90][pair]
    base = joint(side + " / coxa", root, origin, swivel, ry(s * rest_yaw))
    roll = ry(flip * 90)
    thigh = Skin(side + " / rocker", base)
    pipe(
        thigh, "iron", [(0, 0, -11), knee * 0.6 + V((0, -15, 0)), knee], [18, 14, 19], 7
    )
    pipe(
        thigh,
        "shell",
        [(0, 4, 0), knee * 0.4 + V((0, 14, 0)), knee * 0.81 + V((0, 12, 0)), knee],
        [(18, 17), (23, 24), (19, 25), (19, 22)],
        8,
    )
    pipe(thigh, "brass", [(0, -10, 4), knee * 0.59 + V((0, -21, 0)), knee], [9, 7, 6])
    boss(thigh, knee, 19, 25, "pin", roll)
    thigh.finish()
    hingepin = joint(side + " / knee", base, knee, neutral=identity)
    shin = Skin(side + " / lance", hingepin)
    d = ankle - knee
    pipe(shin, "iron", [V((0, 0, 0)), d * 0.61 + V((0, 4, -9)), d], [16, 14, 9], 7)
    pipe(
        shin,
        "blade",
        [
            (0, 4, -2),
            d * 0.13 + V((0, 6, 10)),
            d * 0.38 + V((0, 7, 17)),
            d * 0.66 + V((0, 4, 13)),
            d * 0.87 + V((0, 0, 6)),
        ],
        [(17, 18), (21, 26), (18, 22), (11, 15), (6, 8)],
        8,
    )
    pipe(
        shin,
        "brass",
        [(0, -6, -7), d * 0.47 + V((0, -3, -14)), d * 0.92 + V((0, -4, -6))],
        [9, 7, 5],
    )
    pipe(
        shin,
        "bone",
        [
            d * 0.15 + V((0, 10, 17)),
            d * 0.17 + V((0, 15, 31)),
            d * 0.15 + V((0, 27, 43)),
        ],
        [9, 6, 1],
        5,
    )
    boss(shin, d, 13, 15, "pin", roll)
    shin.finish()
    hinge = joint(side + " / ankle", hingepin, d, neutral=identity)
    foot = Skin(side + " / split hoof", hinge)
    d = toe - ankle
    foot.cut(
        "casing",
        [
            (5, 12, 13, 0, 0, 0.74),
            (-9, 15, 17, 0, 8, 1.12),
            (-27, 15, 16, d.x * 0.25, d.z * 0.57, 1),
            (-44, 10, 11, d.x * 0.66, d.z * 0.76, 0.84),
        ],
        8,
    )
    foot.cut(
        "bone",
        [
            (-37, 11, 12, d.x * 0.4, d.z * 0.69, 0.68),
            (-56, 10, 12, d.x * 0.76, d.z * 1.01, 1),
            (-73, 6, 8, d.x, d.z * 1.06, 0.94),
            (-83, 3.5, 4, d.x, d.z, 0.7),
        ],
        7,
        caps=("ink", "ink"),
    )
    pipe(
        foot,
        "iron",
        [(0, 3, 0), (0, -27, 0), (0, -45, 9), (0, -61, 6)],
        [10, 8, 5, 1.3],
    )
    foot.finish()


for s in sides:
    for pair in range(3):
        walking_leg(s, pair)


# The right arm is a massive cast bell striker. The left is lighter,
# with opposing jaws cut to fit the round section of the pull rope.
# Pose the bones in their actual axes. The neutral unfolds each link
# to horizontal, preserving the clearance behind the lower pivots.
def outrig(s):
    title = "Striker" if s < 0 else "Rope tender"
    shoulder, a, b = arm_pivots(s)
    # Rotate each segment into the open rest frame in world space.
    u = a.rotation_difference(X * s).to_matrix()
    f = b.rotation_difference(X * s).to_matrix()
    q = rz(90) if s < 0 else ry(180)
    upper = joint(
        title + " / shoulder",
        root,
        shoulder,
        identity,
        u,
        (lambda t: rx(1.7 * sin(t))) if s < 0 else None,
    )
    lower = joint(title + " / elbow", upper, a, identity, u.transposed() @ f)
    hand = joint(
        title + " / wrist",
        lower,
        b,
        identity,
        f.transposed() @ q,
        (lambda t: rz(2.1 * sin(t)) @ ry(4.8 * sin(2 * t))) if s < 0 else None,
    )
    arm = Skin(title + " / boom", upper)
    pipe(arm, "iron", [(0, 0, 0), a * 0.37, a * 0.83, a], [29, 27, 15, 22], 8)
    pipe(
        arm,
        "casing",
        [a * 0.09, a * 0.19 + V((0, 5, 0)), a * 0.57 + V((0, 2, 0)), a * 0.77],
        [(26, 29), (33, 34), (23, 28), (17, 23)],
        8,
    )
    pipe(
        arm,
        "brass",
        [V((0, -17, 0)), a * 0.44 + V((0, -36, 0)), a + V((0, -8, 0))],
        [8, 8, 5],
    )
    pipe(
        arm,
        "wire",
        [
            V((0, 3, -8)),
            a * 0.37 + V((0, 36, -6)),
            a * 0.68 + V((0, 37, -5)),
            a + V((0, 8, 0)),
        ],
        [7, 6, 5, 6],
    )
    boss(arm, a, 24, 25, "pin", ry(17 * s))
    arm.finish()
    gauntlet = Skin(title + " / piston", lower)
    pipe(gauntlet, "iron", [(0, 0, 0), b * 0.55, b], [15, 16, 19], 8)
    pipe(
        gauntlet,
        "blade",
        [b * 0.13, b * 0.32, b * 0.61, b * 0.85],
        [(20, 18), (28, 24), (29, 28), (21, 21)],
        8,
    )
    pipe(gauntlet, "brass", [b * 0.78, b * 0.92], 25 if s < 0 else 21, 8)
    pipe(
        gauntlet,
        "brass",
        [
            V((15 * s, 0, -3)),
            b * 0.33 + V((29 * s, 2, -6)),
            b * 0.7 + V((24 * s, 0, -7)),
            b,
        ],
        [7, 8, 6, 5],
    )
    gauntlet.finish()
    return hand


wrist = outrig(-1)
striker = Skin("Fiddler / fixed hammer", wrist)
boss(striker, (0, 4, 0), 26, 27, "pin")
# The flanks are fluted and the hook is cast in a second alloy.
striker.cut(
    "shell",
    [
        (87, 26, 22, -19, 1, 1.14),
        (70, 42, 35, -8, 0, 1.18),
        (42, 55, 40, 0, 0, 1.06),
        (18, 46, 33, 0, 0, 0.93),
        (3, 26, 24, 0, 0, 0.74),
    ],
    10,
    repeat=2,
    vs=[0, 0.25, 0.5, 0.82, 1],
)
pipe(
    striker,
    "green",
    [(-21, 48, 0), (-39, 74, 1), (-50, 115, 2), (-43, 146, 1), (-21, 175, -4)],
    [(32, 32), (38, 35), (36, 32), (31, 25), (24, 19)],
    9,
    [0.95, 1.14, 1.2, 1.1, 0.88],
)
pipe(
    striker,
    "brass",
    [
        (-53, 90, 0),
        (-59, 122, 0),
        (-47, 154, -3),
        (-21, 186, -4),
        (8, 207, -6),
        (46, 221, -5),
        (68, 216, -1),
    ],
    [(15, 32), (23, 32), (23, 26), (25, 22), (20, 15), (11, 10), (1.8, 3)],
    8,
)
for i, (x, y, l) in enumerate(
    [(-59, 70, 19), (-74, 100, 24), (-73, 133, 27), (-61, 162, 20), (-42, 186, 14)]
):
    pipe(
        striker,
        "bone",
        [(x + 6, y - 2, 0), (x - l * 0.49, y + 4, 0), (x - l, y + 15 + i * 2, 0)],
        [12, 9, 1],
        5,
    )
# Chipped teeth along the inside and a recessed cheek hinge.
for x, y, r in [(-20, 102, 14), (-16, 132, 15), (-3, 156, 12), (18, 179, 10)]:
    pipe(
        striker,
        "bone",
        [(x - 5, y, 0), (x + r * 0.74, y - 2, 0), (x + r * 1.23, y - 11, 0)],
        [r, 8, 1.8],
        6,
    )
boss(striker, (-39, 102, 0), 24, 34, "seal", n=10)
boss(striker, (27, 53, 0), 28, 39, "pin", n=10)
for s in sides:
    pipe(
        striker,
        "brass",
        [
            (-4, 16, 26 * s),
            (-23, 50, 38 * s),
            (-54, 78, 31 * s),
            (-60, 125, 29 * s),
            (-41, 163, 23 * s),
        ],
        [5, 7, 5, 5, 4],
        5,
    )
    # Bundles tied off at the stationary jaw.
    pipe(
        striker,
        "wire",
        [(7, 24, 24 * s), (-3, 58, 37 * s), (-29, 78, 34 * s), (-35, 103, 31 * s)],
        5,
    )
striker.finish()
thumb = joint(
    "Striker / cock", wrist, (27, 53, 0), rz(-3), rz(-23), lambda t: rz(4 * sin(t * 2))
)
tooth = Skin("Fiddler / moving jaw", thumb)
pipe(
    tooth,
    "blade",
    [(0, 0, 0), (23, 22, 0), (41, 55, 0), (48, 88, 0)],
    [23, (28, 24), (24, 22), (17, 14)],
    8,
    [0.81, 1.16, 1.12, 1],
)
pipe(
    tooth,
    "brass",
    [(41, 55, 0), (48, 86, 0), (46, 109, 0), (32, 136, 0)],
    [(14, 19), (19, 18), (14, 13), (2.5, 3)],
    8,
)
for x, y in [(33, 37), (43, 65), (48, 86)]:
    pipe(
        tooth,
        "bone",
        [(x, y, 0), (x - 24, y + 5, 0), (x - 34, y + 19, 0)],
        [15, 9, 1],
        6,
    )
tooth.finish()

# A boom on the stationary windlass carries the pulley. The rope hangs
# along x=197, z=211 even when the clamp opens in the neutral pose.
davit = Skin("Davit / winding sheave", root)
pipe(
    davit,
    "iron",
    [(88, 437, -32), (176, 422, 17), (201, 427, 93), (200, 425, 183), (178, 425, 211)],
    [17, 15, 12, 11, 10],
    8,
)
pipe(davit, "brass", [(129, 357, 28), (166, 389, 62), (201, 423, 130)], [9, 6, 7], 6)
pipe(
    davit,
    "rope",
    [
        (41, 470, -116),
        (122, 454, -79),
        (179, 450, 25),
        (190, 450, 147),
        (185, 444, 188),
        (181, 438, 211),
    ],
    6,
)
wheel = joint("Sheave", root, (178, 418, 211), neutral=identity)
spool = Skin("Davit / sheave wheel", wheel)
boss(spool, (0, 0, 0), 23, 14, "pin")
spool.finish()
cord_start = len(davit.points)
pipe(
    davit,
    "rope",
    [
        (174, 438, 210),
        (189, 433, 211),
        (197, 419, 211),
        (197, 379, 211),
        (197, 329, 211),
        (197, 272, 211),
        (197, 218, 211),
    ],
    6,
    7,
)
pipe(
    davit,
    "silk",
    [(197, 316, 211), (197, 303, 211), (197, 243, 211), (197, 232, 211)],
    [8, 10, 10, 8],
    8,
)
for y in (313, 236):
    pipe(davit, "brass", [(197, y + 5, 211), (197, y - 5, 211)], 13, 8)
# Feed line past the pulley. Keep the red handle and both ferrules rigid.
rigging = davit.finish()
rigging.shape_key_add(name="Basis")
stroke = rigging.shape_key_add(name="Haul")
stroke.value = 0
for i in range(cord_start, len(davit.points)):
    p = stroke.data[i].co
    feed = min(1, max(0, (4.19 - p.z) / 0.90))
    p += glob((0, -60 * feed, 0))
for label, end in [("Idle", 144), ("TPose", 1)]:
    for f in (0, end):
        stroke.keyframe_insert("value", frame=f)
    track(rigging.data.shape_keys, label)
knot = joint(
    "Tassel / lay",
    root,
    (197, 222, 211),
    rz(7),
    identity,
    lambda t: rz(5 * sin(t * 2)) @ rx(3 * cos(t)),
)
tail = Skin("Bell pull / red horsehair", knot)
pipe(tail, "rope", [(0, 2, 0), (0, -8, 0), (0, -16, 0)], [9, 15, 9])
pipe(tail, "brass", [(0, -11, 0), (0, -23, 0)], [10, 12])
for i in range(5):
    a = tau * i / 5
    end = 54 + 6 * sin(a * 2)
    tail.grid(
        [
            [ry(i * 72) @ V((w * x, -h, z)) for x in (-1, 1)]
            for w, h, z in [(5, 20, 6), (10, 34, 12), (15, end + 12, 17)]
        ],
        "banner",
    )
tail.finish()

wrist = outrig(1)
clamp = Skin("Tender / throat", wrist)
boss(clamp, (0, 0, 0), 23, 20, "pin", ry(67))
pipe(
    clamp,
    "shell",
    [(6, 0, 0), (-14, 0, 0), (-29, 0, 0), (-39, 0, 0)],
    [18, (26, 30), (22, 37), (16, 28)],
    8,
    front=V((0, 1, 0)),
)
for s in sides:
    boss(clamp, (-28, 0, s * 24), 14, 21, "pin", rx(90))
clamp.finish()
for s in sides:
    j = joint("Tender / nip " + str(s), wrist, (-28, 0, s * 24), identity, ry(s * 24))
    finger = Skin("Tender / half round jaw", j)
    pipe(
        finger,
        "brass",
        [
            (0, 0, 0),
            (-16, 0, 0),
            (-32, 0, -2 * s),
            (-45, 0, -5 * s),
            (-58, 0, -7 * s),
            (-68, 0, -18 * s),
        ],
        [(13, 12), (14, 14), (15, 11), (15, 9), (13, 10), (6, 5)],
        8,
    )
    pipe(
        finger,
        "blade",
        [(-7, 0, 0), (-17, 0, s * 6), (-29, 0, s * 4), (-48, 0, -2 * s)],
        [9, 13, 10, 5],
        7,
    )
    # Kerf for the rope, bounded by a blunt hook at the tip.
    pipe(
        finger,
        "bone",
        [(-60, 0, -7 * s), (-69, 0, -14 * s), (-70, 0, -20 * s)],
        [9, 8, 2],
        6,
    )
    finger.finish()

publish(center=3.34, span=10.72)
