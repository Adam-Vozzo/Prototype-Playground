"""Wick, watcher of the long lights. All distances in cm except stride metadata."""

from math import cos, pi, sin, sqrt, tau

from packet import V, ease, identity, rx, ry, rz

CLIPS = ()
WALK_FRAMES = 40
STRIDE = 3.40
SAMPLE_STEP = 1

ROOT = "Wick / long lights"
HEIGHT = 358
KNEE = V((0, -61, 47))
HOCK = V((0, -120, -96))
FOOT = V((0, -155, 67))
HANDLE = V((0, -22, 0))


def hip(s):
    return V((s * 36, 0, 0))


def shoulder(s):
    # The lamp is presented in the left hand. The right arm trails loose.
    return ry(12 * s) @ rz(s * (21 if s > 0 else 23)) @ rx(9 if s > 0 else 18)


def elbow(s):
    return rx(-80 if s > 0 else -14)


def wrist(s):
    if s > 0:
        # Keep the crosspiece parallel to the row of knuckles.
        return (shoulder(s) @ elbow(s)).transposed() @ rx(-55)
    return rx(-10) @ rz(10)


def level():
    return (shoulder(1) @ elbow(1) @ wrist(1)).transposed()


def idle(t):
    breath = sin(2 * t)
    tilt = sin(t)
    lean = rz(-1.7 * breath) @ rx(1.2 * breath)
    arm = rx(-3.7 * tilt)
    held = lean @ shoulder(1) @ arm @ elbow(1) @ wrist(1)
    return {
        "Breast": lean,
        "Neck": rx(-3.5 * breath) @ ry(8 * tilt),
        "Watch": ry(17 * tilt) @ rx(4 * breath) @ rz(5 * sin(t * 3)),
        "Plumes": rx(-4.5 * breath),
        "Tails": rx(-6 * tilt),
        "Arm 1": arm,
        "Arm -1": rx(6 * tilt),
        "Forearm -1": rx(-6.3 * breath),
        "Hand 1": held.transposed() @ rz(-3 * breath) @ rx(-55),
        "Beacon": rx(8 * tilt),
    }


def leg(out, t, s, weight, shift):
    """Plant the full pad in world space. Choose the reverse hock bend in the sagittal plane."""
    phase = (t + (0.5 if s > 0 else 0)) % 1
    duty = 0.55
    swing = max(0, (phase - duty) / (1 - duty))
    arch = sin(pi * swing) ** 2
    # Gather the leg, suspend it for a moment, then reach past the weighted foot.
    lift = 103 * arch * (1 + 0.18 * sin(tau * swing))
    z = 100 * STRIDE * (0.5 * duty - phase + ease(swing))
    target = hip(s) + KNEE + HOCK + FOOT + V((s * 6 * arch, lift, z))
    fold = rx(-29 * arch - 4 * weight * s)
    goal = target - (shift + hip(s) + fold @ KNEE)
    axis = goal.normalized()
    along = (goal.length_squared + HOCK.length_squared - FOOT.length_squared) / (
        2 * goal.length
    )
    pole = V((0, 0, -1))
    rise = sqrt(HOCK.length_squared - along**2)
    bend = axis * along + (pole - axis * axis.dot(pole)).normalized() * rise
    high = HOCK.rotation_difference(bend).to_matrix()
    low = FOOT.rotation_difference(goal - bend).to_matrix()
    out[f"Thigh {s}"] = fold
    out[f"Knee {s}"] = fold.transposed() @ high
    out[f"Hock {s}"] = high.transposed() @ low
    out[f"Pad {s}"] = low.transposed() @ rx(arch * (13 + 26 * sin(tau * swing)))


def pose(clip, t):
    assert clip == "Walk"
    theta = tau * (t - 0.025)
    weight = sin(theta)
    drop = cos(2 * theta)
    shift = V((-16 * weight, -2 - 9 * drop, 0))
    out = {ROOT: (identity, shift)}
    for s in (-1, 1):
        leg(out, t, s, weight, shift)
    body = rz(2.5 * weight) @ ry(8 * cos(theta)) @ rx(1.7 * sin(2 * theta))
    out["Breast"] = body
    # Head steadies between the heron's quick forward thrusts. Feather and
    # coat tips follow on a delay while the free arm swings opposite the leg.
    bob = sin(2 * theta - 0.8)
    out["Neck"] = rx(6 * bob) @ ry(-6 * cos(theta))
    out["Watch"] = (
        rx(-8 * bob + 2 * sin(4 * theta)) @ ry(-8 * cos(theta - 0.45)) @ rz(-3 * weight)
    )
    out["Plumes"] = rx(8 * cos(2 * theta))
    out["Tails"] = ry(7 * weight) @ rx(3 - 5 * cos(2 * theta - 0.38))
    out["Arm -1"] = rx(26 * cos(theta - 0.24))
    out["Forearm -1"] = rx(-8 + 7 * cos(theta - 0.72))
    out["Arm 1"] = rx(-10 * cos(theta - 0.2))
    out["Forearm 1"] = rx(-4 * cos(theta - 0.81))
    world = body @ shoulder(1) @ out["Arm 1"] @ elbow(1) @ out["Forearm 1"] @ wrist(1)
    out["Hand 1"] = world.transposed() @ rz(-4 * weight) @ ry(4 * cos(theta)) @ rx(-55)
    out["Beacon"] = rx(16 * sin(theta - 0.55) + 2 * drop)
    return out
