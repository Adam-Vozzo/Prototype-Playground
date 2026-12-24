"""Wick, lamplighter of the Packet Landing. Blender --background --python build.py."""

import sys
from math import cos, pi, sin, tau
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from packet import Skin, V, identity, joint, publish, rx, ry, rz, setup
from Wick.motions import (
    FOOT,
    HANDLE,
    HEIGHT,
    HOCK,
    KNEE,
    ROOT,
    elbow,
    hip,
    idle,
    level,
    shoulder,
    wrist,
)

sc = setup(__file__)
sides = (-1, 1)
X, Y, Z = V((1, 0, 0)), V((0, 1, 0)), V((0, 0, 1))


def hinge(name, *args, **kwargs):
    return joint(name, *args, sway=lambda t: idle(t).get(name, identity), **kwargs)


def sweep(mesh, tile, path, r, n=7, axis=Z, k=1):
    """Elliptical cross sections with a transported front and continuous pigment."""
    p = [V(a) for a in path]
    if isinstance(r, (int, float)):
        r = [r] * len(p)
    rows = []
    shades = []
    for i, v in enumerate(p):
        tangent = (p[min(i + 1, len(p) - 1)] - p[max(0, i - 1)]).normalized()
        if abs(tangent.dot(axis)) > 0.98:
            axis = Y if abs(tangent.y) < 0.9 else X
        right = axis.cross(tangent).normalized()
        axis = tangent.cross(right).normalized()
        w, d = r[i] if isinstance(r[i], tuple) else (r[i], r[i])
        row = []
        shade = []
        for j in range(n + 1):
            a = tau * (j / n - 0.5)
            row.append(v + right * (w * sin(a)) + axis * (d * cos(a)))
            normal = right * sin(a) + axis * cos(a)
            shade.append(
                k * (0.80 + normal.y * 0.17 + normal.z * 0.15 - normal.x * 0.12)
            )
        rows.append(row)
        shades.append(shade)
    mesh.grid(rows, tile, light=shades)
    for i in (0, -1):
        mesh.f(rows[i][:-1], tile, light=k * 0.74)


def band(mesh, tile, y, w, d, h, z=0, x=0, n=12, repeat=1):
    return mesh.cut(
        tile, [(y, w, d, x, z, 1.1), (y - h, w, d, x, z, 0.90)], n, repeat=repeat
    )


def loop(mesh, tile, p, r, thick, q=identity, n=12):
    rows = []
    lights = []
    for i in range(n + 1):
        a = i * tau / n
        radial = V((sin(a), cos(a), 0))
        rows.append(
            [
                V(p)
                + q
                @ (
                    radial * (r + thick * cos(j * tau / 5))
                    + Z * (thick * sin(j * tau / 5))
                )
                for j in range(6)
            ]
        )
        lights.append([0.85 + 0.13 * cos(a) + 0.1 * sin(j * tau / 5) for j in range(6)])
    mesh.grid(rows, tile, light=lights)


def pivot(mesh, p, r, s):
    x, y, z = p
    sweep(
        mesh,
        "leather",
        [(x - r, y, z), (x - 0.68 * r, y, z), (x + 0.68 * r, y, z), (x + r, y, z)],
        [r * 0.76, r, r, r * 0.76],
        8,
    )
    mesh.medal((x + 1.04 * s * r, y, z), 0.76 * r, "pin", ry(s * 90))


root = joint(ROOT, p=(0, HEIGHT, 0), neutral=identity)
breast = hinge("Breast", root)


def stilts(s):
    thigh = joint(f"Thigh {s}", root, hip(s))
    knee = joint(f"Knee {s}", thigh, KNEE)
    hock = joint(f"Hock {s}", knee, HOCK)
    foot = joint(f"Pad {s}", hock, FOOT)
    m = Skin(f"Breeches {s}", thigh)
    m.cut(
        "wings",
        [
            (22, 28, 32, 0, -10, 0.7),
            (-9, 35, 36, 0, 7, 1),
            (-35, 31, 31, 0, 27, 0.98),
            (-53, 21, 22, 0, 40, 0.77),
            (-61, 16, 17, 0, 47, 0.6),
        ],
        12,
        repeat=2,
    )
    band(m, "frieze", -48, 24, 27, 11, 42, repeat=2)
    m.finish(True, True)
    m = Skin(f"Greave {s}", knee)
    pivot(m, (0, 0, 0), 18, s)
    sweep(
        m,
        "gaiter",
        [HOCK * t for t in [0.03, 0.18, 0.39, 0.78, 0.97]],
        [13, 17, 14, 9, 10],
        9,
    )
    for a, b, r in [
        (0.085, 0.15, 18),
        (0.22, 0.24, 17),
        (0.81, 0.84, 11),
        (0.87, 0.94, 12),
    ]:
        sweep(m, "brass", [HOCK * a, HOCK * b], r, 9)
    m.finish(True, True)
    m = Skin(f"Reed {s}", hock)
    pivot(m, (0, 0, 0), 14, s)
    sweep(
        m,
        "brass",
        [FOOT * t for t in [0.02, 0.16, 0.7, 0.86, 0.97]],
        [8, 7, 6, 8, 10],
        8,
    )
    sweep(m, "leather", [FOOT * t for t in [0.12, 0.28, 0.53, 0.68]], [9, 8, 8, 9], 8)
    for a, b, r in [
        (0.13, 0.16, 10),
        (0.24, 0.26, 9),
        (0.62, 0.66, 10),
        (0.79, 0.81, 9),
        (0.86, 0.94, 12),
    ]:
        sweep(m, "frieze", [FOOT * a, FOOT * b], r, 8)
    m.finish(True, True)
    m = Skin(f"Tread {s}", foot)
    m.cut(
        "leather",
        [
            (10, 7, 9, 0, -4, 1),
            (2, 13, 16, 0, 1, 1),
            (-12, 16, 22, 0, 3, 0.93),
            (-21, 13, 20, 0, 3, 0.7),
            (-22, 10, 14, 0, 3, 0.6),
        ],
    )
    m.medal((0, 1, 14), 8, "pin")
    # Flattened toes and one rear spur. Angular changes are at the joints.
    for finger in (-1, 0, 1, 2):
        a, b = (finger * 23, 64 - 14 * abs(finger)) if finger != 2 else (0, -34)
        sweep(
            m,
            "gaiter",
            [
                (a * t, h, b * t)
                for t, h in [(0.1, -10), (0.44, -12), (0.7, -15), (0.85, -15)]
            ],
            [7, 6.4, 5, 5.5],
            7,
            Y,
        )
        sweep(
            m,
            "brass",
            [
                (a * t, h, b * t)
                for t, h in [(0.82, -15), (0.91, -15), (1.03, -18), (1.08, -21.3)]
            ],
            [5, 5, 3, 0.54],
            7,
            Y,
        )
    m.finish(True, True)


for s in sides:
    stilts(s)


def frock():
    # Fitted cutaway with a swallowtail train. Rear panels swing behind
    # the hocks, front hem stays clear of both rising knees.
    m = Skin("Midnight / double breasted", breast)
    m.cut(
        "frock",
        [
            (153, 44, 40, 0, 13, 0.74),
            (147, 71, 48, 0, 13, 1.07),
            (126, 89, 55, 0, 12, 1.11),
            (98, 83, 61, 0, 10, 1.03),
            (52, 60, 48, 0, 1, 0.97),
            (30, 60, 46, 0, 0, 0.84),
            (4, 70, 55, 0, -2, 0.95),
            (-17, 73, 60, 0, -6, 0.86),
        ],
        16,
    )
    band(m, "leather", 38, 65, 51, 22, n=16)
    band(m, "brass", 39, 66, 52, 3, n=16)
    band(m, "brass", 18, 67, 53, 3, n=16)
    m.medal((0, 27, 55), 16, "lamp")
    # Two lapels taper to the belt. Pick out the outer seam in gold.
    for s in sides:
        rows = [
            [(s * x, y, z) for x, y, z in row]
            for row in (
                [(24, 152, 42), (35, 159, 35), (65, 154, 33)],
                [(15, 130, 68), (39, 138, 63), (63, 132, 55)],
                [(10, 102, 72), (30, 115, 70), (51, 118, 62)],
                [(6, 85, 69), (31, 98, 71), (56, 105, 59)],
                [(3, 49, 50), (13, 56, 56), (31, 71, 57)],
            )
        ]
        m.grid(rows, "lapel")
        sweep(m, "brass", [r[2] for r in rows], 1.8, 5)
        for x, y, z in ((38, 84, 60), (32, 66, 55), (26, 49, 49)):
            q = ry(27 * s)
            pin = V((s * x, y, z))
            sweep(m, "brass", [pin - q @ Z * 10, pin - q @ Z], 4.85, 6, Y)
            m.medal(pin, 4.7, "pin", q, 7)
        m.medal((s * 26, 27, -49), 9, "pin", ry(180 - s * 21), 10)
        sweep(
            m,
            "brass",
            [
                (s * 15, 31, 51),
                (s * 25, 15, 54),
                (s * 47, 4, 48),
                (s * 63, 12, 29),
                (s * 65, 24, 5),
            ],
            2,
            5,
        )
    m.finish(True, True)
    tail = hinge("Tails", root, (0, 24, -39))
    m = Skin("Midnight / forked train", tail)
    for s in sides:
        rows = []
        for y, lo, hi, z, arch in [
            (-3, -1, 49, 12, 25),
            (-26, -2, 70, -26, 36),
            (-81, 3, 85, -76, 49),
            (-144, 14, 93, -118, 43),
            (-181, 23, 89, -145, 37),
            (-211, 68, 83, -171, 12),
        ]:
            rows.append(
                [
                    (
                        s * (lo + (hi - lo) * t),
                        y + 8 * t,
                        z + t * t * arch + (5 if y < -26 else 0) * cos(t * 2 * tau),
                    )
                    for t in (0, 0.25, 0.5, 0.75, 1)
                ]
            )
        m.grid(rows, "wings")
        lining = [[(x, y + 1, z + 3) for x, y, z in row] for row in rows]
        m.grid(lining, "sash")
        for j in (0, -1):
            m.grid([[r[j], l[j]] for r, l in zip(rows, lining)], "brass")
            sweep(m, "brass", [r[j] for r in rows], 2.2, 5)
        m.grid([rows[-1], lining[-1]], "brass")
        sweep(
            m,
            "brass",
            [(s * 75, -204, -162), (s * 78, -216, -175), (s * 78, -228, -177)],
            [5, 8, 0.8],
        )
    m.finish(True, True)


frock()


def collar():
    m = Skin("Blood orange / folded stock", breast)
    m.cut(
        "sash",
        [
            (188, 38, 39, 0, 35, 1.04),
            (175, 46, 46, 0, 32, 1.12),
            (152, 45, 49, 0, 26, 0.95),
            (143, 44, 48, 0, 22, 0.82),
        ],
        14,
        repeat=2,
    )
    band(m, "brass", 155, 46, 50, 5, 26, n=14)
    m.cut(
        "lapel",
        [
            (151, 12, 7, 0, 72, 0.94),
            (135, 21, 9, 0, 77, 1.23),
            (113, 15, 7, 0, 77, 1),
            (82, 3, 3, 0, 68, 0.82),
        ],
        8,
    )
    m.medal((0, 153, 81), 18, "lamp", n=12)
    m.finish(True, True)
    neck = hinge("Neck", breast, (0, 166, 29))
    m = Skin("Crook / hackles", neck)
    m.cut(
        "quills",
        [
            (130, 28, 29, 0, 34, 0.6),
            (109, 22, 28, 0, 17, 0.78),
            (85, 18, 23, 0, 0, 0.84),
            (64, 19, 26, 0, -4, 0.92),
            (38, 25, 31, 0, 5, 1.14),
            (20, 33, 37, 0, 8, 1.12),
            (-6, 34, 38, 0, 1, 0.70),
        ],
        14,
    )
    for s in sides:
        for i in range(3):
            sweep(
                m,
                "quills",
                [
                    (s * (9 + i * 5), 52, 16 - i * 6),
                    (s * (14 + i * 6), 37, 30 - i * 5),
                    (s * (16 + i * 10), 20, 48 - i * 5),
                    (s * (20 + i * 12), 5 + i * 4, 62 - i * 5),
                ],
                [(6, 5), (11, 5), (8, 4), (0.7, 0.5)],
                6,
            )
    m.finish(True, True)
    head = hinge("Watch", neck, (0, 125, 37))
    return head


def portrait(head):
    m = Skin("Watchglass / winter plumage", head)
    m.cut(
        "quills",
        [
            (53, 25, 26, 0, -8, 0.62),
            (37, 49, 50, 0, -8, 0.9),
            (13, 59, 62, 0, -3, 1.08),
            (-10, 55, 63, 0, 1, 1.15),
            (-31, 45, 52, 0, 2, 0.97),
            (-48, 27, 32, 0, -2, 0.72),
        ],
        16,
        caps=("quills", "quills"),
    )
    for s in sides:
        # Mask extends from the bill to a swept point behind the eyes.
        sweep(
            m,
            "ink",
            [
                (s * x, y, z)
                for x, y, z in (
                    (7, 6, 60),
                    (34, 4, 49),
                    (52, 6, 22),
                    (53, 7, -22),
                    (46, 11, -56),
                    (34, 20, -89),
                )
            ],
            [(11, 7), (25, 7), (24, 8), (18, 11), (10, 7), (0.7, 0.6)],
            8,
            X,
        )
        q = ry(40 * s)
        eye = V((s * 43, 5, 57))
        sweep(
            m,
            "ink",
            [eye - q @ Z * 19, eye - q @ Z * 7, eye - q @ Z * 1.8],
            [21, 25, 23],
            16,
            Y,
        )
        m.medal(eye, 22.5, "eye", q, n=16)
        loop(m, "brass", eye, 20, 1.5, q, 16)
        sweep(m, "brass", [(s * 6, 9, 66), (s * 17, 14, 71), (s * 27, 10, 70)], 2.5, 7)
        sweep(
            m,
            "quills",
            [
                (s * x, y, z)
                for x, y, z in [
                    (13, 28, 52),
                    (39, 31, 47),
                    (57, 30, 12),
                    (58, 27, -27),
                    (51, 28, -70),
                ]
            ],
            [(4, 5), (8, 10), (8, 11), (6, 6), (0.6, 0.5)],
            6,
            X,
        )
        for i in range(3):
            sweep(
                m,
                "quills",
                [
                    (s * (34 + i * 5), -14 - i * 2, 32 - i * 8),
                    (s * (50 + i * 4), -23 + i * 3, 0 - i * 12),
                    (s * (51 + i * 5), -28 + i * 5, -30 - i * 10),
                    (s * (35 + i * 7), -43 + i * 5, -59 - 11 * i),
                ],
                [(7, 5), (17, 8), (14, 7), (1, 0.8)],
                6,
                X,
                0.93 + i * 0.05,
            )
    m.finish(True, True)
    m = Skin("Penknife / long bill", head)
    # Split upper ridge and coal-black cutting line. The long downturned
    # profile gives Wick a different expression from each side.
    for offset, base, d, shade in [(0, "bill", 1.0, 1.06), (-3, "brass", -0.65, 0.78)]:
        rows = []
        lights = []
        for z, y, w, h in [
            (39, -11, 30, 29),
            (68, -12, 23, 25),
            (113, -20, 14, 17),
            (162, -33, 7, 9),
            (207, -51, 0.9, 1),
        ]:
            rows.append(
                [
                    (w * x, y + offset + v * h * d, z)
                    for x, v in [(-1, 0), (-0.74, 0.51), (0, 1), (0.74, 0.51), (1, 0)]
                ]
            )
            lights.append([i * shade for i in [0.67, 0.95, 1.18, 0.82, 0.59]])
        m.grid(rows, base, light=lights)
        m.grid([[row[0], row[-1]] for row in rows], "ink")
        m.f(rows[0], base)
        m.f(rows[-1], base)
        if offset == 0:
            upper = rows
        else:
            for j in (0, -1):
                m.grid([[u[j], r[j]] for u, r in zip(upper, rows)], "ink")
    m.f([upper[-1][0], upper[-1][-1], rows[-1][-1], rows[-1][0]], "ink")
    m.finish(False, True)
    crest = hinge("Plumes", head, (0, 1, -41))
    m = Skin("Trailing plumes", crest)
    for s in sides:
        for i in range(2):
            x = s * (19 + 13 * i)
            sweep(
                m,
                "plume" if i else "satin",
                [
                    (x, 0, 0),
                    (x * 1.24, 2, -45),
                    (x * 1.52, 7, -102),
                    (x * 1.66, -39, -139 + 14 * i),
                    (x * 1.46, -83, -152 + 19 * i),
                    (x * 1.8, -124 + 24 * i, -177 + 19 * i),
                ],
                [
                    (8, 6),
                    (17 - 5 * i, 6),
                    (16 - 4 * i, 5),
                    (14 - 5 * i, 4),
                    (9 - 3 * i, 3),
                    (0.4, 0.4),
                ],
                6,
                Y,
            )
    m.finish(True, True)


def chimney(head):
    m = Skin("Chimney / lampwright's cap", head, (0, 45, -8), rz(-5) @ rx(-5))
    m.cut(
        "ink",
        [(7, 76, 76, 0, 0, 0.87), (-1, 78, 78, 0, 0, 1), (-5, 47, 48, 0, 0, 0.51)],
        20,
    )
    band(m, "brass", 5, 78, 78, 3, n=20)
    m.cut(
        "satin",
        [
            (101, 48, 47, 0, 0, 1.03),
            (84, 45, 44, 0, 0, 0.93),
            (50, 40, 40, 0, 0, 0.92),
            (12, 47, 46, 0, 0, 1),
            (3, 51, 50, 0, 0, 0.7),
        ],
        16,
    )
    band(m, "sash", 28, 48, 48, 19, n=16)
    band(m, "frieze", 101, 50, 49, 18, n=16, repeat=4)
    band(m, "brass", 103, 50, 50, 4, n=16)
    sweep(m, "brass", [(0, 30, 41), (0, 30, 51)], 19.3, 12, Y)
    m.medal((0, 30, 52), 19, "lamp", n=12)
    for s in sides:
        sweep(
            m,
            "brass",
            [(s * 13, 42, 43), (s * 24, 55, 36), (s * 31, 75, 30), (s * 34, 86, 28)],
            2.5,
            6,
        )
        for i in range(3):
            a = 26 + 36 * i
            q = ry(s * a)
            sweep(m, "ink", [q @ V((0, 70, 40)), q @ V((0, 49, 41))], (4 + i), 6)
    m.finish(True, True)


head = collar()
portrait(head)
chimney(head)


def claw(hand, s):
    m = Skin(f"Gauntlet {s}", hand)
    m.cut(
        "leather",
        [
            (9, 14, 12, 0, 0, 0.85),
            (-4, 14, 13, 0, 0, 0.95),
            (-11, 20, 13, 0, 0, 0.96),
            (-16, 19, 11, 0, 1, 0.85),
        ],
        10,
    )
    band(m, "brass", 6, 16, 15, 6, n=10)
    m.finish(True, True)
    # Three curved front talons and one opposing dewclaw. Spread each ray
    # around its own knuckle for the inspection pose.
    for j in (-1, 0, 1, 2):
        opposed = j == 2
        d = -1 if opposed else 1
        base = (s * j * 12 if not opposed else 0, -12, d * 6)
        curl = rx(1 * d if s == 1 else -7 * d) @ rz(0 if opposed else j * s * 5)
        ray = joint(
            f"Ray {s} {j}", hand, base, curl, neutral=rz(0 if opposed else j * s * 9)
        )
        m = Skin(f"Knuckle {s} {j}", ray)
        sweep(
            m,
            "leather",
            [(0, 2, -d * 1.5), (0, -5, d * 3.5), (0, -14, d * 5)],
            [7, 6, 5],
            7,
        )
        joint_angle = 49 * d if s == 1 else 12 * d
        tip = joint(
            f"Hook {s} {j}", ray, (0, -14, d * 5), rx(joint_angle), neutral=rx(d * 4)
        )
        sweep(m, "brass", [(0, -12, d * 4.5), (0, -15, d * 5)], 5.4)
        m.finish(True, True)
        m = Skin(f"Claw {s} {j}", tip)
        length = 0.5 if j in (0, 2) else 0.66
        sweep(
            m,
            "brass",
            [
                (0, 1, 0),
                (0, -8 * length, 0),
                (0, -15 * length, -d * 1.4),
                (0, -19 * length, -d * 3),
            ],
            [4.8, 3.5, 2.5, 0.5],
            7,
        )
        m.finish(True, True)


def sleeve(s):
    arm = hinge(f"Arm {s}", breast, (s * 82, 122, 10), shoulder(s), neutral=rz(s * 90))
    forearm = hinge(f"Forearm {s}", arm, (0, -102, 0), elbow(s), neutral=identity)
    hand = hinge(f"Hand {s}", forearm, (0, -91, 0), wrist(s), neutral=identity)
    m = Skin(f"Mantle {s}", arm)
    m.cut(
        "wings",
        [
            (27, 13, 16, 0, 0, 0.86),
            (15, 33, 36, 0, 0, 1.1),
            (-9, 34, 35, 0, 0, 0.96),
            (-42, 28, 28, 0, 0, 0.88),
            (-81, 19, 21, 0, 0, 0.88),
            (-106, 19, 20, 0, 0, 0.57),
        ],
        12,
        repeat=2,
    )
    m.cut(
        "frieze",
        [(24, 29, 34, 0, 0, 1), (10, 38, 40, 0, 0, 1), (2, 37, 40, 0, 0, 0.92)],
        12,
        repeat=3,
    )
    m.cut(
        "satin",
        [(31, 13, 15, 0, 0, 1.03), (27, 27, 31, 0, 0, 0.97), (22, 30, 35, 0, 0, 0.82)],
        12,
    )
    m.medal((0, 30, 0), 13, "pin", rx(-90))
    # Short bullion fringe at the epaulette.
    for i in range(7):
        a = pi * (i + 0.5) / 7
        x, z = s * 36 * sin(a), 36 * cos(a)
        sweep(
            m,
            "brass",
            [
                (x, 5, z),
                (1.04 * x, -7, z * 1.08),
                (1.07 * x, -18 - 4 * sin(a), z * 1.12),
            ],
            [3, 4, 2],
            5,
        )
    m.finish(True, True)
    m = Skin(f"Turnback {s}", forearm)
    m.cut(
        "satin",
        [
            (15, 11, 12, 0, 0, 0.84),
            (1, 21, 21, 0, 0, 0.87),
            (-22, 20, 22, 0, 0, 1),
            (-61, 17, 19, 0, 0, 0.92),
            (-86, 18, 18, 0, 0, 0.83),
            (-91, 15, 15, 0, 0, 0.52),
        ],
        10,
    )
    band(m, "lapel", -57, 23, 24, 24, n=12, repeat=3)
    band(m, "brass", -55, 24, 25, 5)
    band(m, "frieze", -77, 23, 24, 11, repeat=3)
    for j in range(3):
        m.medal((19 * s, -28 - 9 * j, 2), 4, "pin", ry(90 * s), 7)
    m.finish(True, True)
    claw(hand, s)
    return hand


def lantern(hand):
    lamp = hinge("Beacon", hand, HANDLE, level(), neutral=rz(-90), rest=(0, 0, -180))
    m = Skin("Lantern / bail", lamp)
    # Clearance on the long crosspiece keeps the return bend outside the claws.
    sweep(m, "leather", [(-32, 0, 0), (32, 0, 0)], 5.75, 12)
    bend = [(26, 0), (33, 0), (40, -6), (40, -18), (35, -35), (15, -56)]
    sweep(
        m,
        "brass",
        [(x, y, 0) for x, y in bend] + [(-x, y, 0) for x, y in reversed(bend)],
        3.3,
        6,
    )
    for s in sides:
        m.medal((s * 33, -1, 5), 6, "pin", n=7)
    loop(m, "brass", (0, -56, 0), 10, 3, ry(90))
    m.finish(True, True)
    m = Skin("Lantern / crown and foot", lamp)
    m.cut(
        "brass",
        [
            (-60, 7, 7, 0, 0, 1.2),
            (-71, 14, 14, 0, 0, 1),
            (-82, 36, 36, 0, 0, 1.11),
            (-88, 43, 43, 0, 0, 0.89),
        ],
        12,
    )
    band(m, "frieze", -86, 45, 45, 14, n=12, repeat=3)
    band(m, "frieze", -163, 36, 36, 14, n=12, repeat=3)
    m.cut(
        "brass",
        [
            (-177, 35, 35, 0, 0, 1.1),
            (-188, 14, 14, 0, 0, 0.88),
            (-196, 6, 6, 0, 0, 0.77),
        ],
        12,
    )
    loop(m, "brass", (0, -203, 0), 9, 2.6)
    for i in range(6):
        q = ry(30 + i * 60)
        sweep(
            m,
            "brass",
            [
                q @ V((0, y, z))
                for y, z in [
                    (-78, 42),
                    (-92, 44),
                    (-105, 43),
                    (-156, 35),
                    (-175, 35),
                    (-187, 36),
                ]
            ],
            [0.5, 5, 4, 3.6, 5, 0.4],
            6,
            q @ Z,
        )
    m.finish(True, True)
    m = Skin("Lantern / six lights", lamp, rot=ry(30))
    m.cut("glass", [(-97, 43, 43, 0, 0, 1.22), (-164, 34, 34, 0, 0, 1.22)], 6, repeat=6)
    m.finish(False, True)


sleeve(-1)
lantern(sleeve(1))
publish(center=4.0, span=9.0)
