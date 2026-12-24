"""A brisk high step, with a weightless skirt and a heavy brush following behind."""

from math import cos, sin, sqrt, tau

from packet import V, beat, direction, ease, identity, rx, ry, rz

WALK_FRAMES = 26
SAMPLE_STEP = 1
STRIDE = 2.85
CLIPS = ()
HEAD = ry(-13) @ rz(-5) @ rx(4)
TORSO = ry(4)
THIGH, SHIN, HEEL = 113, 119, 28
HIP = THIGH + SHIN + HEEL
WAIST = HIP + 53
ARM, FORE = 78, 70


def hands(s):
    # All frames expressed in chest space. Hand-local +Z is the back.
    if s > 0:
        return (
            direction((43, -63, 20)),
            direction((21, 29, 63)),
            direction((0, 0.32, 0.95), (1, 0, 0)),
        )
    return (
        direction((-35, -68, -14)),
        direction((-42, -57, 27)),
        direction((-0.4, -0.95, 0.25), (-1, 0, 0)),
    )


def step(t, s, root, controls):
    u = (t + (0.5 if s < 0 else 0)) % 1
    # Quick transfer off a narrow heel, roll over the welt then kick back.
    angle = 34 * beat(u, 0.32, 0.57, 0.64, 0.88) - 10 * (
        1 - ease(u / 0.09) + ease((u - 0.85) / 0.15)
    )
    pivot = V((0, -HEEL, 53 if angle >= 0 else -10))
    foot = rx(angle)
    target = (
        V(
            (
                s * (21 + 8 * beat(u, 0.55, 0.7, 0.78, 0.98)),
                HEEL + 24 * beat(u, 0.52, 0.69, 0.76, 1),
                100 * STRIDE * (0.25 - u + ease((u - 0.54) / 0.46)),
            )
        )
        + pivot
        - foot @ pivot
    )
    offset = root + V((0, 0, 7 * cos(tau * u)))
    hip = V((s * 26, HIP, 0)) + offset
    axis = target - hip
    dist = axis.length
    axis.normalize()
    pole = V((s * 0.08, 0, 1))
    f = (THIGH**2 - SHIN**2 + dist**2) / (2 * dist)
    assert f < THIGH, (t, s, dist)
    knee = axis * f + (pole - axis * pole.dot(axis)).normalized() * sqrt(
        THIGH**2 - f**2
    )
    a = direction(knee)
    b = direction(target - hip - knee)
    controls[f"Hop {s}"] = a, offset
    controls[f"Skip {s}"] = a.transposed() @ b
    controls[f"Point {s}"] = b.transposed() @ foot


def pose(clip, t):
    a = t * tau
    shift = V((9 * sin(a - 0.24), -14 - 10 * cos(2 * a - 0.68), 0))
    toss = sin(2 * a - 1.32)
    turning = ry(7 * cos(a - 0.1)) @ rz(4 * sin(a)) @ rx(4 + 2.4 * toss)
    nod = ry(-4 * cos(a - 0.34)) @ rz(-6 * sin(a - 0.6)) @ rx(3.8 * sin(2 * a - 1.3))
    out = {
        "Spring": (identity, shift),
        "Stay": turning,
        "Whiskers": nod,
        "Crinoline": ry(-9 * cos(a - 0.7))
        @ rz(5.8 * cos(a + 0.92))
        @ rx(-4.2 + 2.8 * toss),
        "Brush": ry(12 * sin(a - 1.5)) @ rx(6 * toss) @ rz(4 * sin(a)),
        "Pompon": rz(13 * sin(2 * a - 1.9)),
    }
    for s in (-1, 1):
        step(t, s, shift, out)
        out[f"Tuft {s}"] = rz(s * 4.5 * toss) @ rx(-6 * sin(2 * a - 2.1))
        out[f"Bell {s}"] = rz(8 * sin(a - 0.86)) @ rx(-9 * cos(2 * a - 1.03))
        upper, fore, palm = hands(s)
        if s > 0:
            # Keep the stick steady as her shoulder turns beneath it.
            ua = rx(4 * sin(a - 0.6)) @ upper
            fa = rx(-5 * toss) @ fore
            hand = (
                turning.transposed() @ rz(-2.6 * sin(a - 0.34)) @ rx(-2 * toss) @ palm
            )
            out["Bumbershoot"] = ry(14 * sin(a - 0.76))
        else:
            ua = rz(-5.5 - 4 * sin(a - 1)) @ rx(-17 * cos(a - 0.42)) @ upper
            fa = rx(-24 * cos(a - 0.62) - 7 * toss) @ fore
            hand = rx(-27 * cos(a - 0.84) - 9 * toss) @ palm
        out[f"Shoulder {s}"] = upper.transposed() @ ua
        out[f"Cuff {s}"] = fore.transposed() @ upper @ ua.transposed() @ fa
        out[f"Fingers {s}"] = palm.transposed() @ fore @ fa.transposed() @ hand
    return out
