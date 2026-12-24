"""Six-second articulated pantomimes for the keeper of the sounding bell."""

from math import cos, pi, sin, sqrt, tau

from Marrow.linkage import arm, leg
from packet import V, beat, ease, identity, rx, ry, rz

CLIPS = (
    "Sound the Bell",
    "Shell Snap",
    "Tripod Scuttle",
    "Court Bow",
    "Hail the Ferry",
)
SAMPLE_STEP = 1
WALK_FRAMES = 36
STRIDE = 2.10
ROOT = "Marrow / the last sounding"
PIVOT = V((0, 203, 0))


def solve(a, b, goal, steer=0):
    """Aim the bend plane at the goal, then hinge in that plane. Never stretch a link."""
    distance = goal.length
    axis = goal.normalized()
    swivel = (a + b).rotation_difference(goal).to_matrix()
    along = (distance**2 + a.length_squared - b.length_squared) / (2 * distance)
    height2 = a.length_squared - along**2
    if height2 < 0:
        raise ValueError(
            f"Link out of reach by {distance - a.length - b.length:.2f} cm"
        )
    pole = swivel @ a + V((-100 * steer, 30 * steer, 0))
    bend = axis * along + (pole - axis * axis.dot(pole)).normalized() * sqrt(height2)
    proximal = pole.rotation_difference(bend).to_matrix() @ swivel
    distal = (swivel @ b).rotation_difference(goal - bend).to_matrix() @ swivel
    return proximal, proximal.transposed() @ distal, distal.transposed()


def tripod(t, s, pair):
    # Three feet stay planted while the others step. Both sets visit the
    # same placements. Ease the load on to a foot before lifting its mate.
    second = (s == 1) ^ (pair == 2)
    x = y = z = 0
    for i, (dx, dz) in enumerate(((42, 24), (-64, -32), (22, 8))):
        phase = (t - (0.05 + 0.29 * i + 0.145 * second)) / 0.145
        x += dx * ease(phase)
        z += dz * ease(phase)
        if 0 < phase < 1:
            arc = sin(pi * phase) ** 2
            y = 32 * arc
            x += s * 7 * arc
            z += (14, -14, 4)[pair] * arc
    return V((x, y, z))


def tick(t, s, pair):
    """Lift in alternating sets of three. Aft struts click down a tick after the beam struts."""
    opposite = (s == 1) ^ (pair == 2)
    phase = (t + 0.5 * opposite - (0, 2, 1)[pair] / WALK_FRAMES) % 1
    duty = 20 / WALK_FRAMES
    f = max(0, (phase - duty) / (1 - duty))
    lift = sin(pi * f) ** 2
    # The linear term cancels world travel. Ease only the airborne return.
    return V(
        (
            s * 6 * lift,
            (48, 40, 52)[pair] * lift,
            100 * STRIDE * (duty / 2 - phase + ease(f)),
        )
    )


def stance(out, offset, turn, stride=None, walk=None):
    offset = PIVOT + V(offset) - turn @ PIVOT
    out[ROOT] = (turn, offset)
    for s in (-1, 1):
        for pair in range(3):
            name, origin, swivel, knee, ankle, _, _ = leg(s, pair)
            target = origin + swivel @ ankle
            if stride is not None:
                target += tripod(stride, s, pair)
            if walk is not None:
                target += tick(walk, s, pair)
            goal = swivel.transposed() @ (
                turn.transposed() @ (target - offset) - origin
            )
            a, b, c = solve(knee, ankle - knee, goal)
            out[name + " / coxa"] = a
            out[name + " / knee"] = b
            out[name + " / ankle"] = (
                c @ swivel.transposed() @ turn.transposed() @ swivel
            )


def reach(out, s, offset, attitude, steer=0):
    side = "Striker" if s < 0 else "Rope tender"
    _, upper, lower = arm(s)
    a, b, c = solve(upper, lower, upper + lower + V(offset), steer)
    out[side + " / shoulder"] = a
    out[side + " / elbow"] = b
    out[side + " / wrist"] = c @ attitude


def haul(t):
    return (
        0.87 * beat(t, 0.087, 0.187, 0.20, 0.325)
        + 0.76 * beat(t, 0.328, 0.410, 0.42, 0.547)
        + 1.00 * beat(t, 0.58, 0.67, 0.70, 0.87)
    )


def shapes(clip, t):
    return {"Davit / winding sheave": {"Haul": haul(t)}} if clip == CLIPS[0] else {}


def pose(clip, t):
    out = {}
    breath = sin(t * tau)
    wake = beat(t, 0, 0.13, 0.81, 1)
    pull = 0
    bell = tilt = tongue = 0
    if clip == "Walk":
        beat_angle = tau * (t - 1 / WALK_FRAMES)
        rock = sin(beat_angle)
        impact = cos(2 * beat_angle)
        delayed = sin(beat_angle - 0.94)
        # Chassis drops under load. The sheave and tender stay locked together.
        turn = rz(2.5 * rock) @ rx(1.5 * impact) @ ry(-2.0 * rock)
        stance(out, (8 * rock, -24 - 8 * impact, 0), turn, walk=t)
        reach(out, -1, (6 * rock, 14 + 12 * delayed, 24 * rock), rz(-8 * delayed))
        jaw = 6 + 5 * delayed
        look = 7 * delayed
        nod = 3.5 * sin(2 * beat_angle)
        lean = -2 * rock
        spread = 4 + 3 * impact
        bell = -7 * delayed
        tilt = -3 * impact
        tongue = 12 * cos(beat_angle - 0.3)
        gauge = 24 * sin(2 * beat_angle - 0.3) + 8 * sin(4 * beat_angle)
        twitch = 6 * cos(beat_angle)
    elif clip == CLIPS[0]:
        # The tender hauls twice and takes a breath before one long stroke.
        # The wheel follows the rope. The tongue moves against the casting.
        pull = haul(t)
        toll = wake * sin(4 * tau * (t - 0.13))
        recoil = wake * cos(4 * tau * (t - 0.13))
        stance(out, (0, -11 * pull, -4 * pull), rz(-2.5 * pull) @ rx(2 * pull))
        reach(out, 1, (0, -60 * pull, 0), identity)
        out["Sheave"] = rz(-149 * pull)
        reach(out, -1, (12 * pull, 48 * pull, -8 * pull), rz(-12 * pull) @ rx(8 * pull))
        jaw = 10 * pull
        look = 12 * wake - 12 * pull
        nod = 7 * pull - 4 * wake
        lean = 3 * toll
        spread = 6 * pull
        bell = 9 * toll
        tilt = -7 * toll
        tongue = -17 * recoil
        gauge = -101 * pull + 18 * recoil
        twitch = 8 * recoil
    elif clip == CLIPS[1]:
        # Two quick snaps, with a slower, more emphatic second wind-up.
        load = beat(t, 0.02, 0.19, 0.22, 0.29) + beat(t, 0.385, 0.60, 0.62, 0.69)
        bite = beat(t, 0.22, 0.29, 0.33, 0.42) + beat(t, 0.62, 0.69, 0.81, 0.967)
        second = beat(t, 0.46, 0.55, 0.85, 0.97)
        recoil = beat(t, 0.30, 0.345, 0.346, 0.389) + beat(t, 0.70, 0.745, 0.749, 0.825)
        attack = bite * (0.85 + second * 0.15)
        stance(
            out, (0, -12 * load - 6 * bite, 12 * bite), ry(4 * attack) @ rx(3 * attack)
        )
        reach(
            out,
            -1,
            (20 * load + 43 * attack, 42 * load - 54 * attack, 78 * attack - 19 * load),
            rx(46 * attack - 8 * load - 4 * recoil)
            @ ry(16 * attack)
            @ rz(5 * load - 16 * attack),
        )
        jaw = -23 * load + 15 * bite - 3 * recoil
        look = -14 * wake + 5 * attack
        nod = 5 * attack - 2 * load
        lean = 6 * load - 2 * bite
        spread = -6 * load + 8 * attack
        bell = 3 * (attack - load)
        tilt = 6 * recoil - 4 * attack
        tongue = -5 * bell / 3 + 4 * recoil
        gauge = 32 * attack - 28 * load
        twitch = 11 * (load - attack)
    elif clip == CLIPS[2]:
        x, z, bob = 0, 0, 0
        for i, (dx, dz) in enumerate(((42, 24), (-64, -32), (22, 8))):
            phase = (t - (0.05 + 0.29 * i)) / 0.29
            x += dx * ease(phase)
            z += dz * ease(phase)
            if 0 < phase < 1:
                bob = sin(tau * phase) ** 2
        sway = wake * sin(tau * (t - 0.05) / 0.29)
        glance = (
            beat(t, 0, 0.11, 0.19, 0.35)
            - beat(t, 0.22, 0.37, 0.56, 0.69)
            + beat(t, 0.59, 0.71, 0.8, 0.97)
        )
        stance(out, (x, -20 * wake + bob * 12, z), rz(1.65 * sway), t)
        reach(
            out,
            -1,
            (11 * wake, 14 * wake + 19 * sway, 26 * wake),
            rx(20 * wake) @ rz(-9 * wake + 9 * sway),
            0.21 * wake,
        )
        jaw = 9 * bob - 6 * wake
        look = 10 * glance
        nod = 2 * sway
        lean = 4 * sway
        spread = 4 * bob
        bell = -6 * glance + 2 * sway
        tilt = 2 * bob
        tongue = -8 * sway
        gauge = 28 * sway
        twitch = 8 * sway - 4 * glance
    elif clip == CLIPS[3]:
        # First lift the hammer in acknowledgement. Crouch deeply, offering
        # the closed claw to the visitor, and let the heavy bell hang plumb.
        salute = beat(t, 0.01, 0.12, 0.15, 0.32)
        bow = beat(t, 0.14, 0.41, 0.59, 0.895)
        sink = beat(t, 0.21, 0.47, 0.56, 0.82)
        bounce = beat(t, 0.775, 0.91, 0.92, 1)
        pitch = 16 * bow + 2 * sink - 2 * salute
        stance(out, (0, -43 * bow - 9 * sink + 4 * bounce, -18 * bow), rx(pitch))
        reach(
            out,
            -1,
            (18 * salute + 18 * bow, 46 * salute + 10 * bow, 66 * bow),
            rx(33 * bow) @ rz(-49 * bow),
            0.72 * bow,
        )
        jaw = 14 * bow - 8 * salute
        look = -7 * wake
        nod = 8 * sink - 5 * salute
        lean = 4 * bow
        spread = -7 * sink
        bell = 2 * breath
        tilt = -pitch + 3.2 * sin(3 * tau * t) * wake
        tongue = -7 * sin(3 * tau * t) * wake
        gauge = 73 * bow
        twitch = -pitch
    else:
        # Three long signals with the inner jaw silhouetted against the sky.
        lift = beat(t, 0.05, 0.25, 0.74, 0.96)
        wave = sin(3 * tau * (t - 0.2) / 0.59 + 0.25 * sin(tau * t)) * beat(
            t, 0.16, 0.25, 0.71, 0.82
        )
        wave *= 0.84 + 0.16 * beat(t, 0.23, 0.39, 0.52, 0.66)
        start = beat(t, 0, 0.09, 0.10, 0.21)
        release = beat(t, 0.78, 0.88, 0.89, 1)
        stance(out, (0, -10 * start - 5 * release, 0), rz(-1.8 * lift + 0.6 * wave))
        reach(
            out,
            -1,
            (35 * lift + 18 * wave, 55 * lift - 18 * start - 8 * release, -26 * lift),
            rz(15 * wave - 9 * lift) @ ry(18 * wave) @ rx(-8 * lift),
        )
        jaw = 2 * lift + 11 * wave
        look = -15 * lift + 4 * wave
        nod = -3.5 * lift + 4 * start
        lean = -2 * lift - 3 * wave
        spread = 8 * lift + 2 * wave
        bell = -3 * wave + 4 * lift
        tilt = -3 * lift
        tongue = 8 * wave
        gauge = 38 * wave
        twitch = -6 * wave
    out["Listening"] = ry(look) @ rz(lean) @ rx(nod)
    out["Striker / cock"] = rz(jaw)
    out["Depth gauge"] = rz(gauge)
    out["Dead slow"] = rz(bell) @ rx(tilt)
    out["Clapper"] = rz(tongue) @ rx(-1.5 * sin(4 * tau * t))
    out["Tassel / lay"] = (rx(twitch) @ rz(-0.60 * twitch), (0, -60 * pull, 0))
    for s in (-1, 1):
        out[f"Votive ribbon {s}"] = rx(0.75 * twitch + s * breath * 3) @ rz(
            s * 4 * breath
        )
        out[f"Gill {s}"] = rz(s * spread) @ ry(s * 3 * breath)
        out[f"Ear weight {s}"] = rz(-s * spread - lean + 0.42 * twitch) @ rx(-nod)
    return out
