"""Six-second rehearsals for the singer of the Pearl.

Targets are in centimetres, relative to the waist. A mark specifies the wrist,
a point for the elbow to aim at, the finger direction and the back of the hand.
"""

from functools import lru_cache
from math import cos, radians, sin, sqrt, tau

from packet import V, beat, direction, ease, identity, rx, ry, rz

CLIPS = ("Curtain Call", "Pearl Aria", "Blown Kiss", "Velvet Sway", "Fan Flourish")
length, reach = 101, 89
down = V((0, -1, 0))
origin = {
    -1: ((-69, -57, 33), (44, 60, 46), (0.89, 0.64, 0.04), (-0.1, 0.38, 1)),
    1: ((58, -90, -15), (-28, -79, 54), (-0.47, -0.73, 0.18), (0.52, 0, 1)),
}
starts = {}
for side, (a, b, c, n) in origin.items():
    elbow = V((side * 54, 105, 0)) + V(a).normalized() * length
    wrist = elbow + V(b).normalized() * reach
    starts[side] = (wrist, elbow, V(c).normalized(), V(n).normalized())


def mark(t, side, keys):
    """Cubic ease between blocking marks, with slope-limited tangent handles."""
    keys = [(0, *starts[side]), *keys, (1, *starts[side])]
    i = next(i for i, k in enumerate(keys[1:]) if t <= k[0])
    lo = max(i - 1, 0)
    hi = min(i + 2, len(keys) - 1)
    a, b, c, d = keys[lo], keys[i], keys[i + 1], keys[hi]
    span = c[0] - b[0]
    u = (t - b[0]) / span

    def through(j):
        p, q, r, s = map(V, (a[j], b[j], c[j], d[j]))
        tangent = 0 if i == 0 else 0.88 * span / (c[0] - a[0])
        follow = 0 if hi == i + 1 else 0.88 * span / (d[0] - b[0])
        return (
            q.lerp(r, ease(u))
            + (r - p) * (u * (1 - u) ** 2 * tangent)
            - (s - q) * (u * u * (1 - u) * follow)
        )

    # Interpolate the whole hand frame to keep dorsal roll continuous as the
    # fingers sweep from pointing down to reaching toward the balcony.
    qa = direction(b[3], b[4]).to_quaternion()
    qb = direction(c[3], c[4]).to_quaternion()
    rot = qa.slerp(qb, ease(u))
    return through(1), through(2), rot @ down, rot @ V((0, 0, 1))


def swing(axis, side):
    x, y, z = axis
    scale = 1 / (1 + side * x)
    return (
        side * x,
        side * y,
        side * z,
        1 - y * y * scale,
        -y * z * scale,
        1 - z * z * scale,
    )


def perform_arm(s, desire, pose, weights):
    target, pole, fingers, back = desire
    upper, forearm, tip, norm = origin[s]
    a, b, c = direction(upper), direction(forearm), direction(tip, norm)
    shoulder = V((s * 54, 105, 0))
    z = target - shoulder
    distance = min(z.length, length + reach - 1)
    z.normalize()
    along = (distance * distance + length * length - reach * reach) / (2 * distance)
    hint = pole - shoulder
    elbow = z * along + (hint - z * hint.dot(z)).normalized() * sqrt(
        length * length - along * along
    )
    fore = z * distance - elbow
    arm_rot = (a @ down).rotation_difference(elbow.normalized()).to_matrix() @ a
    fore_rot = (b @ down).rotation_difference(fore.normalized()).to_matrix() @ b
    # Let a reach lead the hand when an interpolated mark is beyond a
    # relaxed wrist's range. Keep the existing twist of the glove.
    fingers.normalize()
    angle = fore.angle(fingers)
    limit = radians(42)
    if angle > limit:
        arc = fore.normalized().rotation_difference(fingers)
        turn = arc.slerp(arc.__class__(), 1 - limit / angle)
        fingers = turn @ fore.normalized()
        back = (turn @ arc.inverted()) @ back
    palm = direction(fingers, back)
    pose[f"Shoulder {s}"] = a.transposed() @ arm_rot
    pose[f"Elbow {s}"] = b.transposed() @ a @ arm_rot.transposed() @ fore_rot
    pose[f"Wrist {s}"] = c.transposed() @ b @ fore_rot.transposed() @ palm
    current = swing(elbow.normalized(), s)
    previous = swing(a @ down, s)
    for j, (u, v) in enumerate(zip(current, previous)):
        weights[f"Arm {s} / {j}"] = u - v


def bow(t):
    invite = beat(t, 0, 0.17, 0.18, 0.36)
    dip = beat(t, 0.16, 0.44, 0.53, 0.82)
    up = beat(t, 0.69, 0.82, 0.835, 1)
    left = mark(
        t,
        -1,
        [
            (0.15, (-142, 61, 93), (-159, 43, 18), (-1, 0.16, 0.35), (-0.05, -1, 0.5)),
            (0.32, (-70, 60, 110), (-135, 33, 43), (0.93, 0.15, -0.27), (-0.2, 0.1, 1)),
            (0.43, (-34, 77, 74), (-127, 38, 31), (0.98, 0.28, -0.16), (0.12, -0.1, 1)),
            (0.58, (-33, 78, 73), (-131, 36, 28), (0.98, 0.24, -0.17), (0.1, -0.1, 1)),
            (0.79, (-69, 89, 95), (-136, 32, 29), (0.83, 0.45, -0.09), (-0.1, 0.2, 1)),
        ],
    )
    right = mark(
        t,
        1,
        [
            (0.17, (135, -26, 33), (136, 39, -10), (0.12, -1, 0.21), (0.54, -0.14, 1)),
            (
                0.38,
                (186, 8, -22),
                (154, 82, -4),
                (0.89, -0.51, -0.12),
                (0.4, 0.78, 0.4),
            ),
            (
                0.56,
                (201, 25, -31),
                (153, 94, -12),
                (0.83, -0.57, -0.13),
                (0.27, 0.94, 0.18),
            ),
            (0.74, (196, 61, 26), (152, 98, -5), (1, 0.13, 0.25), (0.3, -0.9, 0.74)),
            (0.89, (120, -36, 36), (132, 33, -22), (0.02, -1, 0.14), (0.87, 0.13, 0.6)),
        ],
    )
    return (
        left,
        right,
        (27 * dip - 4 * invite - 3 * up, 12 * invite - 6 * dip, -5 * invite + 4 * dip),
        (11 * dip - 5 * invite, -16 * dip - 8 * up, -9 * dip + 5 * up),
    )


def aria(t):
    intake = beat(t, 0, 0.14, 0.18, 0.37)
    peak = beat(t, 0.23, 0.49, 0.69, 0.91)
    lift = beat(t, 0.39, 0.54, 0.56, 0.82)
    low = beat(t, 0.71, 0.86, 0.88, 1)
    left = mark(
        t,
        -1,
        [
            (0.16, (-46, 78, 89), (-125, 43, 21), (0.83, 0.46, -0.19), (0.15, 0.16, 1)),
            (
                0.34,
                (-129, 83, 121),
                (-147, 41, 36),
                (-0.5, 0.56, 0.41),
                (-0.7, -0.5, 0.7),
            ),
            (
                0.53,
                (-219, 141, 59),
                (-154, 113, 14),
                (-0.8, 0.58, 0.19),
                (-0.4, -0.35, 1),
            ),
            (
                0.67,
                (-216, 128, 66),
                (-153, 111, 15),
                (-0.94, 0.37, 0.14),
                (-0.24, -0.57, 1),
            ),
            (0.82, (-152, 55, 83), (-144, 52, 5), (-0.81, -0.45, 0.3), (-0.2, -0.5, 1)),
            (0.93, (-89, 74, 102), (-138, 35, 26), (0.26, 0.91, 0.18), (-0.1, 0, 1)),
        ],
    )
    right = mark(
        t,
        1,
        [
            (0.19, (58, 35, 94), (137, 37, 7), (-0.75, 0.59, -0.33), (-0.1, 0.5, 1)),
            (0.35, (147, 59, 103), (157, 63, 16), (0.45, 0.32, 0.81), (-0.2, -1, 0.3)),
            (0.5, (225, 80, 61), (149, 80, 7), (0.94, 0.25, 0.14), (0.3, -0.87, 0.65)),
            (0.65, (222, 94, 71), (147, 84, 7), (0.81, 0.51, 0.25), (0.4, -1, 0.64)),
            (
                0.82,
                (162, 10, 58),
                (145, 62, -2),
                (0.64, -0.77, 0.07),
                (0.5, 0.42, 0.82),
            ),
        ],
    )
    return (
        left,
        right,
        (
            5 * intake - 10 * peak + 5 * low,
            -11 * peak + 10 * intake,
            7 * peak - 3 * lift,
        ),
        (-14 * peak - 4 * lift + 3 * low, 8 * lift - 14 * low, -8 * peak),
    )


def kiss(t):
    approach = beat(t, 0.07, 0.29, 0.58, 0.87)
    hand = beat(t, 0.13, 0.27, 0.38, 0.52)
    send = beat(t, 0.37, 0.57, 0.65, 0.87)
    left = mark(
        t,
        -1,
        [
            (0.1, (-111, 98, 103), (-130, 38, 27), (0.78, 0.63, 0.12), (-0.2, 0.03, 1)),
            (
                0.23,
                (-57, 142, 104),
                (-123, 69, 60),
                (0.8, 0.44, -0.35),
                (0.18, 0.38, 1),
            ),
            (
                0.32,
                (-39, 152, 82),
                (-115, 88, 51),
                (0.88, 0.42, -0.28),
                (0.17, 0.22, 1),
            ),
            (
                0.385,
                (-38, 152, 82),
                (-108, 88, 53),
                (0.88, 0.42, -0.28),
                (0.17, 0.22, 1),
            ),
            (0.47, (-58, 141, 125), (-131, 71, 51), (0.67, 0.61, 0.4), (-1, 0.18, 1)),
            (
                0.59,
                (-136, 133, 154),
                (-131, 74, 70),
                (-0.52, 0.18, 0.89),
                (-0.44, -0.84, -0.1),
            ),
            (
                0.7,
                (-169, 111, 126),
                (-137, 62, 41),
                (-0.79, 0.17, 0.59),
                (-0.49, -0.8, 0.08),
            ),
            (
                0.83,
                (-144, 57, 90),
                (-136, 36, 29),
                (-0.53, 0.2, 0.63),
                (-0.51, -0.24, 0.7),
            ),
            (0.92, (-99, 87, 97), (-130, 37, 32), (0.52, 0.69, 0.16), (-0.42, 0.0, 1)),
        ],
    )
    right = mark(
        t,
        1,
        [
            (0.31, (90, -39, 45), (144, 29, -10), (-0.55, -0.79, 0.08), (0.51, 0.2, 1)),
            (0.65, (126, -47, 16), (132, 33, -12), (0.02, -1, 0.05), (0.63, 0.14, 1)),
        ],
    )
    return (
        left,
        right,
        (9 * approach + 4 * send, 8 * hand - 12 * send, 3 * hand + 5 * send),
        (-2 * hand - 7 * send, -19 * hand - 23 * send, -10 * hand + 5 * send),
    )


def sway(t):
    weight = beat(t, 0, 0.15, 0.83, 1)
    f = tau * t * 2
    h = sin(f - 0.96)
    left = mark(
        t,
        -1,
        [
            (
                0.15,
                (-128, 122, 103),
                (-147, 75, 26),
                (-0.61, 0.72, 0.16),
                (0.3, 0.35, 1),
            ),
            (
                0.29,
                (-186, 61, 107),
                (-150, 74, 8),
                (-0.84, -0.35, 0.46),
                (-0.4, 0.24, 1),
            ),
            (
                0.46,
                (-148, -27, 69),
                (-140, 53, 8),
                (-0.77, -0.62, 0.22),
                (-0.22, 0.19, 1),
            ),
            (
                0.59,
                (-159, 55, 97),
                (-152, 56, 16),
                (-0.27, 0.96, 0.15),
                (-0.27, -0.08, 1),
            ),
            (
                0.72,
                (-184, 142, 89),
                (-146, 98, 5),
                (-0.61, 0.47, 0.63),
                (0.54, -0.14, 1),
            ),
            (
                0.88,
                (-138, 96, 99),
                (-151, 75, 36),
                (0.37, 0.87, 0.33),
                (-0.58, 0.18, 1),
            ),
        ],
    )
    right = mark(
        t,
        1,
        [
            (
                0.14,
                (161, -18, 28),
                (137, 52, -13),
                (0.82, -0.52, 0.15),
                (0.14, 0.28, 1),
            ),
            (0.29, (169, 87, 101), (150, 75, 25), (0.53, 0.83, 0.04), (0.22, -0.46, 1)),
            (0.41, (152, 161, 78), (155, 109, 6), (0.25, 1, 0.04), (0.34, -0.17, 1)),
            (0.57, (141, 155, 91), (149, 111, 12), (-0.29, 0.93, 0.1), (0.23, 0.05, 1)),
            (0.71, (205, 106, 94), (157, 94, 17), (0.88, 0.37, 0.13), (0.11, -0.14, 1)),
            (0.85, (167, 19, 60), (145, 70, 7), (0.79, -0.49, 0.31), (0.2, 0.52, 1)),
        ],
    )
    return (
        left,
        right,
        (4 * weight * sin(2 * f), -22 * weight * h, weight * (5 + 12 * sin(f))),
        (
            -7 * weight * sin(f),
            weight * (14 * h - 5),
            weight * (-10 + 13 * sin(f + 0.85)),
        ),
    )


def flourish(t):
    raise_fan = beat(t, 0.11, 0.39, 0.72, 0.91)
    cover = beat(t, 0.30, 0.45, 0.54, 0.69)
    flutter = sin(tau * 5 * t) * beat(t, 0.3, 0.43, 0.59, 0.72)
    left = mark(
        t,
        -1,
        [
            (
                0.27,
                (-125, 66, 88),
                (-139, 48, 39),
                (-0.38, 0.51, 0.68),
                (-0.41, 0.23, 0.85),
            ),
            (
                0.47,
                (-149, -25, 39),
                (-136, 52, 0),
                (-0.68, -0.71, 0.25),
                (-0.27, 0.09, 1),
            ),
            (0.65, (-126, -31, 42), (-126, 41, -8), (-0.3, -1, 0.05), (-0.33, 0.16, 1)),
            (0.87, (-101, 77, 97), (-142, 42, 24), (0.59, 0.7, 0.22), (-0.52, 0.24, 1)),
        ],
    )
    right = mark(
        t,
        1,
        [
            (
                0.105,
                (119, -44, 20),
                (134, 32, -4),
                (0.76, -0.61, 0.32),
                (0.45, 0.18, 1),
            ),
            (0.238, (173, 41, 61), (158, 75, 13), (0.75, 0.48, 0.53), (0.12, -0.41, 1)),
            (
                0.34,
                (104, 108, 111),
                (152, 70, 34),
                (-0.38, 0.89, 0.17),
                (0.28, -0.19, 1),
            ),
            (0.46, (37, 125, 114), (134, 53, 41), (-0.36, 0.9, 0.26), (0.26, -0.13, 1)),
            (
                0.57,
                (43, 127, 109),
                (132, 55, 43),
                (-0.29, 0.97, 0.21),
                (0.22, -0.16, 1),
            ),
            (
                0.72,
                (154, 115, 103),
                (151, 69, 31),
                (0.46, 0.89, 0.15),
                (0.44, -0.25, 1),
            ),
            (0.83, (154, 24, 70), (154, 74, 20), (0.91, -0.26, 0.19), (0.18, -0.13, 1)),
            (0.91, (116, -29, 62), (144, 38, 11), (0.24, -1, 0.08), (0.5, 0.13, 1)),
        ],
    )
    return (
        left,
        right,
        (
            -4 * raise_fan + 7 * cover,
            -13 * raise_fan + 26 * cover,
            8 * raise_fan - 4 * cover,
        ),
        (
            2 * raise_fan - 5 * cover,
            -25 * cover + 5 * flutter,
            6 * raise_fan - 12 * cover,
        ),
    )


WALK_FRAMES = 36
STRIDE = 3.0


def runway_step(t, s, shift, controls):
    # The sole rolls over two real contact points. Their ground positions
    # move back by one stride per cycle, including the toe-off.
    u = (t + (0.5 if s < 0 else 0)) % 1
    z = STRIDE * 100 * (0.25 - u + ease((u - 0.56) / 0.44))
    pitch = 24 * beat(u, 0.42, 0.61, 0.66, 0.89) - 8 * (
        1 - ease(u / 0.09) + ease((u - 0.83) / 0.17)
    )
    pivot = V((0, -39, 46 if pitch >= 0 else -7))
    yaw = ry(s * 8)
    foot = yaw @ rx(pitch)
    roll = yaw @ pivot - foot @ pivot
    ankle = V((s * 16, 39 + 13 * beat(u, 0.56, 0.73, 0.8, 1), z)) + roll
    hip = V((s * 25 - 5, 324, 0.1 + 1 * cos(tau * u))) + shift
    axis = ankle - hip
    dist = axis.length
    axis.normalize()
    pole = V((0.064 * s, 0, 1))
    tangent = (pole - axis * axis.dot(pole)).normalized()
    d = (dist * dist + 141**2 - 145**2) / (2 * dist)
    assert d < 141, (t, s, dist)
    knee = axis * d + tangent * sqrt(141**2 - d**2)
    a, b = direction(knee), direction(ankle - hip - knee)
    bend = rz(2) @ rx(-13) if s > 0 else rz(-1.6) @ rx(1)
    shin = rz(1.5) @ rx(2.5) if s > 0 else rz(0.75) @ rx(-2)
    rest = V((s * 25, 39, 1)) - bend @ (141 * down) - shin @ (145 * down)
    rest.x, rest.z = s * 25, 1
    controls[f"Step {s}"] = bend.transposed() @ a, hip - rest
    controls[f"Knee {s}"] = shin.transposed() @ bend @ a.transposed() @ b
    controls[f"Ankle {s}"] = ry(-s * 15) @ shin @ b.transposed() @ foot
    return (hip + knee).z, ankle.z


def promenade(t):
    a = tau * t
    hips = sin(a - 0.2)
    swing = cos(a - 0.32)
    drop = 13 + 6.5 * cos(2 * a - 0.47)
    shift = V((hips * 9, -drop, 0))
    trunk = ry(9 * swing) @ rz(4.5 * hips) @ rx(1.3 * sin(2 * a))
    inv = trunk.transposed()
    controls = {
        "Breath": (trunk, shift),
        "Chain keeper": (identity, shift),
        "Band keeper": inv,
        "Encore": ry(-15 - 7 * swing) @ rz(-4 * hips) @ rx(-6 + 2 * sin(2 * a - 1)),
        "Earring": rz(3 * sin(a - 0.92)) @ rx(-5 + 7 * sin(2 * a - 1)),
    }
    body = {
        f"Waist {i}{j}": inv[i][j] - identity[i][j] for i in range(3) for j in range(3)
    }
    # One elbow cocked high and the other counterbalancing the long stride.
    left = (
        V((-60, 63 + 4 * sin(2 * a), 65)),
        V((-136, 28, 35)),
        V((0.76, 0.71, -0.05)),
        V((-0.36, 0.43, 1)),
    )
    right = (
        V((108 + 4 * hips, -66 + 4 * swing**2, 13 - 52 * swing)),
        V((138, 10, -64)),
        V((-0.16, -1, 0.33 - 0.45 * cos(a - 0.66))),
        V((0.98, -0.1, 0.51)),
    )
    perform_arm(-1, left, controls, body)
    perform_arm(1, right, controls, body)
    legs = [runway_step(t, side, shift, controls) for side in (-1, 1)]
    stride = {
        "Hips": hips,
        "Hem": sin(a - 1.85),
        "Gather": drop / 20,
        "Sweep": 1,
        "Knee": max(k for k, z in legs) / 100,
        "Step": max(z for k, z in legs) / 100,
        "Trail": -min(z for k, z in legs) / 100,
    }
    return controls, {
        "Sweetheart · shell corselet": body,
        "Marcel · midnight blue": {"Lift": 0.85 + 0.14 * sin(a - 0.32)},
        "Wine velvet · low tide": stride,
        "Festoon · garnet and pearl": {"Knee": stride["Knee"]},
    }


@lru_cache(maxsize=2)
def sample(clip, t):
    if clip == "Walk":
        return promenade(t)
    index = CLIPS.index(clip)
    left, right, (x, y, z), (hx, hy, hz) = (bow, aria, kiss, sway, flourish)[index](t)
    breathe = sin(tau * 2 * t) * beat(t, 0, 0.11, 0.9, 1)
    trunk = ry(y) @ rz(z) @ rx(x + 0.62 * breathe)
    inv = trunk.transposed()
    live = beat(t, 0, 0.18, 0.81, 1)
    hips = [
        -0.41 * beat(t, 0.2, 0.48, 0.55, 0.82),
        0.65 * beat(t, 0.13, 0.44, 0.61, 0.89),
        0.67 * beat(t, 0.14, 0.48, 0.71, 0.95),
        live * (0.22 + 0.96 * sin(2 * tau * t - 1.09)),
        0.68 * live * sin(tau * t - 0.3),
    ][index]
    follow = live * (
        0.21 * sin(tau * t - 0.39)
        + (0.83 if index == 3 else 0.29) * sin(2 * tau * t - 2)
    )
    shift = (hips * 9, 0, 0)
    lift = (
        live * 0.26
        + [
            0.51 * beat(t, 0.18, 0.41, 0.58, 0.8),
            0.54 * beat(t, 0.62, 0.77, 0.94, 1),
            0.88 * beat(t, 0.1, 0.32, 0.76, 0.98),
            0.69 * beat(t, 0.16, 0.35, 0.63, 0.85),
            0.61 * beat(t, 0.27, 0.36, 0.63, 0.82),
        ][index]
    )
    pose = {
        "Breath": (trunk, shift),
        "Chain keeper": (identity, shift),
        "Band keeper": inv,
        "Encore": ry(hy) @ rz(hz) @ rx(hx),
        "Earring": rz(-0.68 * (hz + z) + 5 * breathe) @ rx(-0.55 * (x + hx)),
    }
    body = {
        f"Waist {i}{j}": inv[i][j] - identity[i][j] for i in range(3) for j in range(3)
    }
    perform_arm(-1, left, pose, body)
    perform_arm(1, right, pose, body)
    eye = beat(t, 0.77, 0.792, 0.812, 0.84)
    if index == 0:
        eye += beat(t, 0.26, 0.31, 0.54, 0.6)
    if index == 1:
        eye += beat(t, 0.38, 0.43, 0.63, 0.67)
    if index == 2:
        eye += beat(t, 0.25, 0.32, 0.38, 0.43)
    if index == 3:
        eye += beat(t, 0.18, 0.24, 0.45, 0.52)
    wink = beat(t, 0.54, 0.58, 0.61, 0.66) if index == 2 else 0.0
    if index == 4:
        wink = beat(t, 0.44, 0.48, 0.51, 0.55)
    mouth = 0
    if index == 1:
        mouth = (
            0.4 * beat(t, 0.08, 0.16, 0.20, 0.25)
            + beat(t, 0.25, 0.39, 0.69, 0.76) * (0.94 + 0.05 * sin(tau * 11 * t))
            + 0.45 * beat(t, 0.76, 0.8, 0.82, 0.91)
        )
    lip = beat(t, 0.23, 0.3, 0.52, 0.69) if index == 2 else 0
    face = {"Lid -1": eye, "Lid 1": eye + wink, "Aria": mouth, "Kiss": lip}
    visible = beat(t, 0.12, 0.20, 0.83, 0.91) if index == 4 else 0
    opening = beat(t, 0.19, 0.30, 0.71, 0.80) if index == 4 else 0
    wave = beat(t, 0.31, 0.42, 0.61, 0.73) * sin(5 * tau * t)
    reveal = beat(t, 0.05, 0.115, 0.915, 0.975) if index == 4 else 0
    size = max(0.001, visible)
    pose["Fan stud"] = (
        rz(visible * (8 + 17 * wave)) @ rx(visible * (9 + 4 * wave)),
        (0, 0, -10 * reveal),
        (size,) * 3,
    )
    cloth = {
        "Marcel \u00b7 midnight blue": {"Lift": lift},
        "Wine velvet \u00b7 low tide": {"Hips": hips, "Hem": follow},
    }
    for s in (-1, 1):
        cloth[f"Thigh {s}"] = {"Hips": hips}
    return pose, {
        **cloth,
        "Opera glove 1": {"Pinch": visible},
        "Powder · cheeks and brow": face,
        "Sweetheart · shell corselet": body,
        "Pleated silk": {"Shut": reveal * (1 - opening)},
    }


def pose(clip, t):
    return sample(clip, t)[0]


def shapes(clip, t):
    return sample(clip, t)[1]
