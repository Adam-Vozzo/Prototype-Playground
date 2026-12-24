"""Six-second performances for the breakwater warden, in centimetres and degrees."""

from math import cos, pi, radians, sin, sqrt, tau

from mathutils import Matrix
from packet import V, beat, direction, identity, rx, ry, rz

CLIPS = (
    "Moonlit Howl",
    "Breakwater Thrust",
    "Scan the Horizon",
    "Salt Oath",
    "Storm Signal",
)

# These are the rest bases of the offset arm pivots, in chest space.
chest = ry(-8)
shoulder = V((96, 180, 0))
upper = direction((58, -114, -28))
lower = direction((76, 8, 85), (0, 1, 0))
grip = direction((0, 0, 1), (1, 0, 0)) @ ry(5)
elbow = upper @ V((0, -132, 0))
wrist = elbow + lower @ V((0, -113, 0))
wrist_origin = chest @ (shoulder + wrist)
post = chest @ grip @ V((0, -30, -21))
# Pole progresses downward from the hand's local +X axis.
butt = chest @ grip @ V((425.6, 0, 0))
axis = wrist.normalized()
plane = (elbow - axis * elbow.dot(axis)).normalized()
free_upper = direction((-49, -117, -33))
free_lower = direction((-21, -105, 34))


def swing(before, after):
    """Shortest arc that transports the local twist of a segment."""
    return before.rotation_difference(after).to_matrix()


def weapon(out, spine, mass, tilt=identity, lift=(0, 0, 0), angle=0):
    # Tilt the gaff about the ferrule when braced. In free motion lift
    # and carry the whole weapon, including the paw, as one rigid unit.
    handle = wrist_origin + post + butt + V(lift) - tilt @ (post + butt)
    aim = spine.transposed() @ (handle - mass) - shoulder
    n = aim.normalized()
    d = aim.length
    assert 26 < d < 244.8, (d, tuple(aim))
    along = (132**2 - 113**2 + d * d) / (2 * d)
    side = swing(axis, n) @ plane
    if angle:
        side = Matrix.Rotation(radians(angle), 3, n) @ side
    bend = n * along + side * sqrt(132**2 - along**2)
    u = swing(elbow, bend) @ upper
    l = swing(wrist - elbow, aim - bend) @ lower
    out["Shoulder 1"] = upper.transposed() @ u
    out["Elbow 1"] = lower.transposed() @ upper @ u.transposed() @ l
    out["Wrist 1"] = (
        grip.transposed()
        @ lower
        @ l.transposed()
        @ spine.transposed()
        @ tilt
        @ chest
        @ grip
    )


def reach(out, upper_dir, fore_dir, a, b, turn=identity):
    # Independent anticipation and drag on the unarmed gauntlet.
    def swing_to(rest, target, weight):
        q = (rest @ V((0, -1, 0))).rotation_difference(V(target))
        return identity.to_quaternion().slerp(q, weight).to_matrix() @ rest

    u = swing_to(free_upper, upper_dir, a)
    l = swing_to(free_lower, fore_dir, b)
    out["Shoulder -1"] = free_upper.transposed() @ u
    out["Elbow -1"] = free_lower.transposed() @ free_upper @ u.transposed() @ l
    out["Wrist -1"] = turn


def pose(clip, t):
    if clip == "Walk":
        return patrol(t)
    # Slow movement of breath and wind between the beats. All tracks
    # start and settle on idle frame zero, including the tips of the ears.
    out = {}
    wave = sin(t * tau)
    swell = sin(t * tau / 2) ** 2
    luff = sin(t * tau * 3) * swell
    prance = sin((t + 0.03) * tau * 2) * swell
    drop = V()
    pole, lift, pole_twist = identity, V(), 0
    traveller = rx(4 * prance) @ ry(7 * wave) @ rz(2 * wave)
    tail, flag, fold, call = 0, 0, 0, 0

    if clip == CLIPS[0]:
        # Drop the shoulders for a sharp intake, then follow the call
        # up from the ribs. The ears pin back just behind the jaw.
        air = beat(t, 0, 0.125, 0.145, 0.285)
        arch = beat(t, 0.13, 0.335, 0.62, 0.885)
        howl = beat(t, 0.155, 0.30, 0.64, 0.84)
        exhale = beat(t, 0.68, 0.83, 0.835, 0.988)
        echo = beat(t, 0.385, 0.46, 0.48, 0.56)
        call = howl * (23 + 2 * luff - 7 * echo)
        fold = beat(t, 0.19, 0.36, 0.62, 0.9)
        body = (
            ry(-9 * arch)
            @ rx(5 * air - 8 * arch + 4 * exhale)
            @ rz(-2 * air + 2 * arch)
        )
        look = (
            ry(-19 * arch + 3 * air)
            @ rx(5 * air - 39 * howl + 3 * echo + 4 * exhale)
            @ rz(4 * howl)
        )
        reach(
            out,
            (-80, -87, -55),
            (-53, -62, 55),
            beat(t, 0.06, 0.32, 0.58, 0.86),
            beat(t, 0.10, 0.39, 0.56, 0.92),
            rx(-12 * arch),
        )
        drop = V((-3 * arch, -4 * air, 3 * air - 4 * arch))
        flag = 14 * arch
        tail = 24 * arch - 5 * exhale
        pole = rx(-4 * arch + 3 * air + 2 * exhale)

    elif clip == CLIPS[1]:
        # Hook across the current, draw back to load, drive the point
        # out and recover it in a smaller arc. The butt clears the ground.
        cock = beat(t, 0.01, 0.20, 0.265, 0.39)
        thrust = beat(t, 0.248, 0.385, 0.475, 0.71)
        ready = beat(t, 0.042, 0.211, 0.615, 0.895)
        recoil = beat(t, 0.414, 0.502, 0.52, 0.62)
        land = beat(t, 0.765, 0.88, 0.895, 0.99)
        body = (
            ry(15 * cock - 14 * thrust + 6 * recoil)
            @ rx(-4 * cock + 13 * thrust + 3 * land)
            @ rz(3 * cock - 2 * thrust)
        )
        look = ry(7 * ready - 9 * cock + 8 * thrust) @ rx(
            5 * cock - 11 * thrust + 4 * land
        )
        drop = V((5 * thrust, -6 * thrust - 3 * cock, 6 * thrust - 4 * cock))
        aim = 48 * ready + 32 * thrust - 10 * recoil
        pole = (
            ry(-30 * ready - 7 * thrust)
            @ rx(aim)
            @ rz(8 * ready)
            @ ry(82 * ready + 9 * thrust)
        )
        # Free pivot at the grip throughout the strike.
        lift = (
            pole @ (post + butt)
            - (post + butt)
            + V(
                (
                    -20 * thrust,
                    33 * ready + 21 * thrust,
                    -45 * cock + 158 * thrust - 14 * recoil,
                )
            )
        )
        pole_twist = -8 * ready
        roll = beat(t, 0.068, 0.253, 0.6, 0.878)
        drag = beat(t, 0.312, 0.445, 0.494, 0.697)
        traveller = (
            ry(-132 * roll - 29 * drag + 6 * luff)
            @ rz(21 * roll + 28 * drag)
            @ rx(9 * prance)
        )
        reach(
            out,
            (-82, -90, 8),
            (-4, -20, 100),
            ready * 0.67,
            ready * 0.68,
            ry(-10 * ready),
        )
        tail = 21 * thrust + 6 * ready
        flag = 15 * thrust - 6 * cock
        fold = 0.87 * ready
        call = 12 * thrust

    elif clip == CLIPS[2]:
        # Shade the eyes, scan two different tips of the breakwater,
        # then follow the sound behind the second beacon.
        salute = beat(t, 0.065, 0.30, 0.735, 0.926)
        first = beat(t, 0.085, 0.28, 0.34, 0.535)
        second = beat(t, 0.356, 0.59, 0.69, 0.894)
        alert = beat(t, 0.607, 0.656, 0.688, 0.788)
        body = (
            ry(-8 * first + 7 * second)
            @ rx(5 * salute + 3 * alert)
            @ rz(2 * first - 2 * second)
        )
        look = (
            ry(-14 * first + 17 * second)
            @ rx(-8 * salute - 5 * alert)
            @ rz(-3 * first + 4 * alert)
        )
        reach(
            out,
            (-70 - 37 * sin(salute * tau / 2), 9, 112),
            (-13 + 64 * salute, 102, 22),
            salute,
            beat(t, 0.069, 0.276, 0.717, 0.928),
            ry(20 * salute) @ rz(-40 * salute),
        )
        drop = V((-2 * first + 4 * second, -2 * salute, 5 * salute))
        pole = rx(4 * salute) @ rz(first - 2 * second)
        tail = 11 * salute + 7 * prance
        flag = -9 * salute + 5 * luff
        fold = -0.27 * alert

    elif clip == CLIPS[3]:
        # Carry the gauntlet to the postal seal, lower the eyes and bow.
        cross = beat(t, 0.05, 0.295, 0.79, 0.958)
        bow = beat(t, 0.33, 0.527, 0.58, 0.77)
        raise_head = beat(t, 0.64, 0.794, 0.83, 0.964)
        body = ry(6 * cross) @ rx(18 * bow - 2 * raise_head) @ rz(-2 * cross)
        look = ry(6 * cross) @ rx(8 * bow + 4 * cross - 10 * raise_head)
        reach(
            out,
            (-29 - 112 * sin(cross * tau / 2), -116, 82),
            (82, 61, 41 + 17 * sin(cross * tau / 2)),
            cross,
            beat(t, 0.113, 0.285, 0.774, 0.896),
            ry(-7 * cross) @ rz(4 * cross) @ rx(6.5 * cross),
        )
        drop = V((-2 * cross, -6 * bow, -6 * bow))
        pole = rx(8 * bow)
        flag = -9 * bow
        tail = 18 * bow
        fold = 0.61 * bow

    else:
        # A double strike against the boards. The heel of the gaff
        # lands sharply and the weight follows through after each hit.
        up = beat(t, 0.03, 0.197, 0.242, 0.335)
        up2 = beat(t, 0.367, 0.53, 0.565, 0.655)
        lift_height = 74 * up + 102 * up2
        strike = beat(t, 0.272, 0.356, 0.37, 0.477) + beat(t, 0.587, 0.675, 0.71, 0.922)
        signal = beat(t, 0.05, 0.28, 0.646, 0.91)
        body = (
            ry(-5 * signal)
            @ rz(5 * up + 8 * up2 - 3 * strike)
            @ rx(-4 * up2 + 8 * strike)
        )
        look = ry(22 * signal) @ rx(-8 * signal + 16 * strike) @ rz(-3 * up - 5 * up2)
        pole = rz(4 * up + 6 * up2) @ rx(4 * strike)
        lift = V((0, lift_height, 0))
        jolt = beat(t, 0.303, 0.379, 0.391, 0.501) + beat(t, 0.637, 0.7, 0.728, 0.862)
        traveller = ry(20 * prance) @ rz(19 * jolt - 3 * up) @ rx(11 * strike)
        drop = V((3 * signal, -6 * strike, 2 * strike))
        reach(
            out,
            (-102, -46, 57),
            (-78, 26, 58),
            signal,
            beat(t, 0.087, 0.282, 0.68, 0.957),
            ry(-21 * signal),
        )
        flag = 9 * strike
        tail = 14 * signal
        fold = 0.86 * strike
        call = 17 * strike

    spine = chest @ body @ rx(0.66 * wave)
    out["Breakwater warden"] = (identity, drop)
    out["Breath"] = chest.transposed() @ spine
    out["Watch"] = look @ ry(1.25 * wave)
    out["Gale"] = rz(-flag + 3 * wave + 2 * luff) @ rx(4 * wave + 6 * prance)
    out["Low swish"] = ry(6 * wave - 8 * prance) @ rx(tail + 2 * wave)
    out["Call"] = rx(call)
    out["Traveller"] = traveller
    for s in (-1, 1):
        out[f"Listen {s}"] = ry(s * (4 * wave - 22 * fold)) @ rz(
            -s * (23 * fold + 4 * luff)
        )
        out[f"Sea leg {s}"] = (identity, -drop)
    weapon(out, spine, drop, pole, lift, pole_twist)
    return out


WALK_FRAMES = 40
STRIDE = 3.60


def plant(phase):
    # Stance lasts eleven of twenty samples, giving double support at
    # each transfer. Preserve ground velocity through lift-off and strike.
    u = max(0, (phase - 0.55) / 0.45)
    return STRIDE * 100 * (0.275 - phase + u**2 * (3 - 2 * u)), sin(pi * u) ** 2, u


def patrol(t):
    out = {}
    a = tau * t
    sweep = cos(a - 0.18)
    load = sin(a - 0.20)
    sink = cos(2 * a - 0.76)
    mass = V((-16 * load, -12 - 10 * sink, 2 * sin(2 * a)))
    out["Breakwater warden"] = (identity, mass)
    spine = ry(-5 - 8 * sweep) @ rz(2 * load) @ rx(5 + 1.5 * sink)
    out["Breath"] = chest.transposed() @ spine
    out["Watch"] = ry(8 + 6 * sweep) @ rx(-6 - 2 * sin(2 * a)) @ rz(-load)
    out["Low swish"] = ry(19 * sin(a + 0.7)) @ rx(14 - 6 * cos(2 * a + 0.35))
    out["Gale"] = rz(-12 - 7 * sin(2 * a)) @ rx(7 * cos(a + 0.25))
    out["Traveller"] = rx(9 * sin(a)) @ rz(8 * cos(2 * a))
    out["Call"] = rx(2 + 2 * load)
    for s in (-1, 1):
        out[f"Listen {s}"] = rz(-s * (8 + 5 * cos(2 * a + 0.5)))
        z, rise, u = plant((t + (0.5 if s > 0 else 0)) % 1)
        sole = ry(9 * s) @ rx(rise * (7 + 16 * cos(pi * u)))
        foot = V((s * (56 + 6 * rise), 40 * rise, z))
        out[f"Sea leg {s}"] = ry(-s * 16) @ sole, foot - mass - V((s * 73, 0, s * 24))

        # Transport the knee along a two-link arc between planted ankle
        # and moving hip. The shaft rotates inside the boot above the sole.
        ankle = foot + sole @ V((0, 39, 0))
        hip = mass + V((s * 46, 309, 0))
        line = hip - ankle
        rest = V((-s * 4, 108, 4))
        reach_len = line.length
        axis = line.normalized()
        front = V((s * 0.24, 0, 1))
        pole = (front - axis * axis.dot(front)).normalized()
        along = (rest.length_squared + reach_len**2 - 167**2) / (2 * reach_len)
        knee = (
            ankle + axis * along + pole * sqrt(max(0, rest.length_squared - along**2))
        )
        shin = swing(sole @ rest, knee - ankle) @ sole
        thigh = swing(V((0, 1, 0)), hip - knee) @ ry(s * 8)
        out[f"Spats {s}"] = sole.transposed() @ shin
        out[f"Splay {s}"] = rx(8 * s) @ rz(-10 * s) @ shin.transposed() @ thigh

    out["Line"] = rx(-26 - 16 * cos(a + 0.52)) @ rz(-8), V((-5, 1, 7))
    out["Pouch"] = rx(-28 + 16 * cos(a + 0.52)) @ rz(8), V((5, 1, 7))
    # The gaff stamps down opposite the unarmed leg. Rotate it around
    # the travelling ferrule so the hand can stay well inside its reach.
    z, rise, u = plant(t % 1)
    weapon(
        out, spine, mass, rx(-0.109 * z + 2.5 * load), (0, 24 * rise + 0.7, z + 49), 0
    )
    reach(
        out,
        (-67, -110, -22 - 31 * sweep),
        (-34, -97, 35 - 51 * sweep),
        1,
        1,
        rx(-6 * sweep),
    )
    return out


def shapes(clip, t):
    if clip != "Walk":
        return {}
    return {
        "Split skirts": {
            f"Gust {s}": 0.68 - 0.32 * s * cos(tau * t + 0.52) for s in (-1, 1)
        }
    }
