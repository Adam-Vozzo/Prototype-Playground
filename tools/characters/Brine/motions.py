"""Low, short steps under a full creel. Travel in metres per cycle."""

from math import cos, pi, sin, tau

from packet import V, direction, identity, rx, ry, rz

CLIPS = ()
WALK_FRAMES = 28
STRIDE = 1.42


def pose(clip, t):
    if clip != "Walk":
        return {}
    a = t * tau
    load = sin(a - 0.26)
    toss = cos(2 * a - 0.78)
    roll = rz(5.4 * load)
    spine = roll @ ry(-6 * cos(a)) @ rx(3 + 1.85 * toss)
    mass = V((-16 * load, -6 - 5 * toss, 0))
    out = {
        "Mudflat": (identity, mass),
        "Breath": spine,
        "Watch": ry(5 * cos(a)) @ rz(-3.6 * load) @ rx(-3 - 2 * sin(2 * a)),
        "Squall": rz(-2.7 * cos(a)) @ rx(-1.8 * sin(2 * a - 0.7)),
        "Creel": rz(-3.0 * sin(a - 0.4)) @ rx(2.5 * sin(2 * a)),
    }
    for s in [-1, 1]:
        # Short steps, with a high-kneed kick out to the side between plants.
        phase = (t + (0.5 if s > 0 else 0)) % 1
        u = max(0, (phase - 4 / 7) * 7 / 3)
        up = sin(pi * u) ** 2
        z = 100 * STRIDE * (2 / 7 - phase + u * u * (3 - 2 * u))
        foot = V((s * (61 + 10 * up), 22 * up, z))
        turn = ry(s * (18 + 9 * up)) @ rx(12 * up * cos(pi * u))
        out[f"Sole {s}"] = ry(-s * 18) @ turn, foot - V((s * 61, 0, 0)) - mass
        leg = mass + V((s * 56, 143, 0)) - (foot + turn @ V((0, 63, 0)))
        out[f"Knee {s}"] = (
            turn.transposed() @ V((0, 1, 0)).rotation_difference(leg).to_matrix()
        )

        # The creel arm balances a pair of bream and their stringer.
        arm = direction((s * 57, -60, -14))
        low = direction((s * 25, -12, 64) if s > 0 else (s * 12, -62, 26))
        shift = rx((-6 if s > 0 else 13) * cos(a - 0.16)) @ rz(s * 1.7 * toss)
        elbow = rx(-2.5 * toss)
        out[f"Shoulder {s}"] = arm.transposed() @ shift @ arm
        out[f"Elbow {s}"] = low.transposed() @ elbow @ low
        if s > 0:
            out["Stringer"] = (
                (spine @ shift @ elbow).transposed()
                @ rz(-6 * sin(a - 0.1))
                @ rx(9 * sin(a))
            )
        else:
            out["Wrist -1"] = rx(-7 * sin(a))
    return out
