"""The dead-letter clerk. Local swing arcs in the coat's frame, no limb scaling."""

from math import cos, pi, sin, tau

from packet import V, beat, direction, ease, rx, ry, rz

SAMPLE_STEP = 1
WALK_FRAMES = 28
STRIDE = 1.84
CLIPS = (
    "Read the Seal",
    "Special Delivery",
    "Startled Quills",
    "Last Ferry",
    "Moth Mail",
)


def swing(base, aim):
    # Parallel transport the rolled sleeve to the requested direction.
    start = base @ V((0, -1, 0))
    return start.rotation_difference(V(aim).normalized()).to_matrix() @ base


def blend(a, b, k):
    return a.to_quaternion().slerp(b.to_quaternion(), k).to_matrix()


def arm(side, upper, forearm, wrist, normal=(0, 0, 1)):
    if side < 0:
        u, f = direction((-31, -85, 8)), direction((49, 19, 56))
    else:
        u, f = direction((35, -84, -5)), direction((27, -73, 2))
    return swing(u, upper), swing(f, forearm), direction(wrist, normal)


CARRY = arm(-1, (-31, -85, 8), (49, 19, 56), (1, 0.18, -0.028), (0, 0.21, 1))
LOOSE = arm(1, (35, -84, -5), (27, -73, 2), (0.078, -1, 0.23), (0.91, 0.12, 0.56))
STUDY = arm(-1, (-0.31, -1, 0.33), (0.30, 0.84, 0.72), (1, 0.27, 0.18), (0, 0.34, 1))
OFFER = arm(
    -1, (-0.32, -1, 0.69), (-0.27, 0.48, 1), (0.6, 0.21, 0.79), (-0.56, 0.1, 0.85)
)
CATCH = arm(-1, (-0.43, -1, 0.12), (0.54, 0.4, 0.85), (0.94, 0.12, 0.05), (0, -0.15, 1))
RECEIVE = arm(1, (0.45, -1, 0.36), (0.18, 0.22, 1), (-0.12, 0.05, 1), (0, -1, 0))
GUARD = arm(1, (0.5, -1, 0.25), (0.28, 0.8, 0.83), (0.21, 1, 0.06), (0.2, 0.02, -1))
POINT = arm(1, (0.73, -1, 0.14), (1, 0.26, 0.27), (1, 0.12, 0.05), (0.1, -1, 0.05))
WAVE = arm(1, (0.78, -1, 0.12), (0.64, 1, 0.36), (0.35, 1, 0.15), (0, 0.05, -1))
PERCH = arm(1, (0.44, -1, 0.19), (0.12, 0.8, 0.74), (-0.32, 0.74, 0.78), (0, -1, 0.66))


def pose(clip, t):
    def b(*times):
        return beat(t, *times)

    def gesture(rest, *steps):
        for target, weight in steps:
            rest = tuple(blend(a, c, weight) for a, c in zip(rest, target, strict=True))
        return rest

    # Leading motion, then settle through the spine, gloves and antennae.
    slow = sin(tau * t)
    breath = 0.8 * slow
    lean, turn, side = breath, 0, 0.42 * slow
    pitch, look, tilt = 0, -2 * slow, 0
    tuck, flick = 0, 1.8 * slow
    left, right = CARRY, LOOSE
    if clip == "Walk":
        # A clerk late for the crossing. Protect the seals with one elbow
        # while the other hand swings outside the strap.
        arc = cos(tau * (t - 0.035))
        lean = 6 - 1.2 * sin(2 * tau * t)
        turn, side = -5 * arc, 1.8 * slow
        tilt, look = -2.6 * slow, 5 + 8 * sin(tau * (t - 0.13))
        pitch = -4 + 2.4 * sin(2 * tau * (t - 0.12))
        tuck = 6 + 5 * sin(2 * tau * (t - 0.18))
        flick = 4 * sin(tau * (t - 0.14))
        left = gesture(CARRY, (STUDY, 0.32 + 0.07 * arc))
        right = arm(
            1,
            (44, -82, 24 * arc + 1),
            (36, -68, 7 + 40 * arc),
            (0.1, -1, 0.33 + 0.55 * cos(tau * (t - 0.12))),
            (0.91, 0.12, 0.56),
        )
    elif clip == CLIPS[0]:
        raise_up = b(0.05, 0.28, 0.69, 0.95)
        inspect = b(0.135, 0.36, 0.68, 0.84)
        squint = b(0.32, 0.45, 0.51, 0.61)
        check = b(0.54, 0.64, 0.73, 0.83)
        lean += 5 * inspect - 5 * check
        side += 3 * raise_up
        turn = -6 * raise_up
        look += -15 * inspect + 14 * squint + 20 * check
        pitch = 8 * inspect - 13 * check
        tilt = 11 * squint - 7 * check
        tuck = 13 * inspect - 18 * check
        flick += 9 * sin(tau * t * 4) * check
        left = gesture(CARRY, (STUDY, raise_up))
        u, f, w = left
        left = u, f, ry(15 * squint) @ rz(8 * squint - 11 * check) @ w
    elif clip == CLIPS[1]:
        draw = b(0.02, 0.14, 0.19, 0.29)
        offer = b(0.15, 0.39, 0.69, 0.92)
        tip = b(0.22, 0.42, 0.55, 0.82)
        ask = b(0.43, 0.54, 0.67, 0.78)
        lean += -4 * draw + 9 * tip
        turn = 12 * offer
        side += 4 * offer
        pitch = 6 * tip - 9 * ask
        look += -24 * offer
        tilt = -10 * ask
        tuck = -14 * tip + 8 * ask
        left = gesture(CARRY, (CATCH, draw), (OFFER, offer))
        right = gesture(LOOSE, (RECEIVE, b(0.26, 0.5, 0.68, 0.94)))
        u, f, w = right
        right = u, f, rx(-14 * ask) @ w
    elif clip == CLIPS[2]:
        hear = b(0.02, 0.13, 0.23, 0.34)
        shock = b(0.24, 0.31, 0.39, 0.55)
        ward = b(0.25, 0.4, 0.56, 0.85)
        search = b(0.43, 0.55, 0.68, 0.84)
        peek = b(0.62, 0.72, 0.79, 0.97)
        lean += 3 * hear - 10 * shock + 4 * peek
        turn = 5 * hear - 9 * shock + 11 * search - 7 * peek
        side += 6 * shock - 4 * search
        look += -34 * hear - 14 * shock + 36 * search - 29 * peek
        tilt = -10 * hear + 12 * shock - 6 * search
        pitch = -9 * shock + 5 * search
        tuck = 13 * hear - 26 * shock + 6 * ward + 6 * sin(tau * t * 7) * ward
        flick += 9 * hear + 5 * peek
        left = gesture(CARRY, (CATCH, ward))
        right = gesture(LOOSE, (GUARD, ward))
        u, f, w = right
        right = u, f, rz(12 * shock + 6 * peek) @ w
    elif clip == CLIPS[3]:
        sight = b(0.05, 0.25, 0.7, 0.86)
        invite = b(0.08, 0.32, 0.71, 0.94)
        wave = b(0.25, 0.38, 0.58, 0.72)
        curl = b(0.36, 0.46, 0.46, 0.55) + b(0.5, 0.58, 0.58, 0.66)
        leave = b(0.59, 0.73, 0.76, 0.88)
        lean += -3 * sight + 6 * leave
        side += -6 * invite + 4 * wave
        turn = 14 * invite
        look += 29 * sight - 39 * leave
        tilt = 5 * invite + 7 * leave
        pitch = -7 * sight + 11 * leave
        tuck = -13 * sight + 11 * leave
        # The raised sleeve carries the far corner of the mantle forward.
        # Advance the envelopes with it, keeping the seal clear of the folds.
        u, f, w = left
        left = rx(-6 * invite) @ u, f, w
        right = gesture(LOOSE, (POINT, invite), (WAVE, wave))
        u, f, w = right
        right = u, rz(12 * curl) @ f, rz(43 * curl - 11 * wave) @ w
    elif clip == CLIPS[4]:
        cast = b(0.045, 0.25, 0.6, 0.91)
        watch = b(0.19, 0.42, 0.66, 0.85)
        rest = b(0.39, 0.56, 0.65, 0.82)
        launch = b(0.13, 0.29, 0.34, 0.49)
        settle = b(0.7, 0.78, 0.84, 0.95)
        left = gesture(CARRY, (STUDY, 0.61 * cast))
        right = gesture(LOOSE, (PERCH, b(0.23, 0.49, 0.68, 0.91)))
        turn = 7 * watch
        lean += 4 * cast - 8 * launch
        look += -12 * cast + 45 * watch - 22 * launch
        pitch = 5 * cast - 17 * launch + 3 * settle
        tilt = 7 * rest - 6 * launch
        tuck = 8 * rest - 13 * launch
    if clip in (CLIPS[1], CLIPS[4]):
        # Sweep around the near hip instead of through the satchel.
        start = 0.26 if clip == CLIPS[1] else 0.23
        clear = b(start, start + 0.055, start + 0.07, start + 0.16) + b(
            0.765, 0.837, 0.86, 0.94
        )
        u, f, w = right
        right = u, rz(16 * clear) @ f, w
    out = {
        "Breath": ry(turn) @ rx(lean) @ rz(side),
        "Listening": (
            ry(look) @ rx(pitch) @ rz(tilt),
            (0, 0.55 * max(pitch, 0) + 0.18 * abs(tilt), 0),
        ),
        "Plumose antenna -1": rz(-tuck + flick),
        "Plumose antenna 1": rz(tuck + flick),
    }
    for s, rest, current in [(-1, CARRY, left), (1, LOOSE, right)]:
        u0, f0, w0 = rest
        u, f, w = current
        out[f"Shoulder {s}"] = u0.transposed() @ u
        out[f"Elbow {s}"] = f0.transposed() @ u0 @ u.transposed() @ f
        out[f"Wrist {s}"] = w0.transposed() @ f0 @ f.transposed() @ w

    if clip == "Walk":
        bounce = -cos(2 * tau * (t - 0.055))
        out["Breath"] = (out["Breath"], (-6 * slow, 2 + 4 * bounce, 1.5 * slow))
        for s in (-1, 1):
            offset, lift, roll = step(t, s)
            out[f"Step {s}"] = (
                ry(-s * 9 - 7) @ rx(roll),
                (-10 * s - 4, lift, offset + s * 18),
            )
    if clip == CLIPS[4]:
        u, f, w = left
        glove = V((-49, 94, 0)) + u @ V((0, -91, 0)) + f @ V((0, -76.5, 0))
        seal = glove + w @ (V((2, -50, -6.4)) + rz(-85) @ V((4, 6, 3)))
        u, f, w = right
        finger = (
            V((49, 94, 0))
            + u @ V((0, -91, 0))
            + f @ V((0, -76.5, 0))
            + w @ V((-3, -40, -3))
        )
        alight = finger + V((0, 18, 9))
        # An arc outward from the letters, a lighter landing, then a quick dive home.
        air = b(0.16, 0.52, 0.64, 0.87)
        travel = ease((t - 0.16) / 0.36) if t < 0.56 else ease((0.87 - t) / 0.23)
        arc = sin(travel * tau * 0.5)
        pos = seal.lerp(alight, air)
        pos += V(
            (
                (-111 if t < 0.56 else 37) * arc,
                (165 if t < 0.56 else 58) * arc,
                (45 if t < 0.56 else 75) * arc,
            )
        )
        pos.y += sin(tau * t * 6) * 5 * arc
        wing = 1 - b(0.51, 0.54, 0.62, 0.68) * 0.72
        flap = 12 + 52 * wing * sin(tau * 16 * t)
        scale = max(0.001, b(0.135, 0.245, 0.787, 0.90))
        reveal = b(0.02, 0.12, 0.91, 0.98)
        out["Express post"] = (
            ry(-18 * reveal + arc * 34)
            @ rz(21 * sin(tau * 3 * t) * arc)
            @ rx(-9 * arc),
            pos * reveal,
            (scale,) * 3,
        )
        for s in (-1, 1):
            out["Wing " + str(s)] = ry(-s * flap * reveal)
    return out


def step(t, side):
    phase = (t + (0.5 if side > 0 else 0)) % 1
    if phase <= 0.54:
        return STRIDE * 100 * (0.27 - phase), 0, 0
    u = (phase - 0.54) / 0.46
    up = sin(pi * u)
    return (
        STRIDE * 100 * (ease(u) - 0.46 * u - 0.27),
        21 * up,
        10 * sin(tau * u) + 3 * up,
    )


def shapes(clip, t):
    controls = pose(clip, t)
    folds = {}
    for s, base in [(-1, CARRY), (1, LOOSE)]:
        u = base[0] @ controls["Shoulder " + str(s)]
        v = u @ V((0, -1, 0))
        initial = base[0] @ V((0, -1, 0))
        movement = max(0, s * (v.x - initial.x)) + max(0, v.z - initial.z)
        if clip == "Walk" and s == 1:
            movement += max(0, initial.z - v.z) * 1.3
        folds["Lift " + str(s)] = min(1, 2.5 * movement)
    result = {"Red dispatch · shoulder cape": folds}
    if clip == "Walk":
        drape = {}
        for s in (-1, 1):
            offset, _lift, roll = step(t, s)

            def slide(distance):
                return {
                    "Ahead": max(0, distance / 70),
                    "Behind": max(0, -distance / 70),
                }

            result[f"Gaiter {s}"] = slide(offset + roll * 2.35)
            for k, w in slide(offset + 1.5 * roll).items():
                drape[f"{k} {s}"] = w
        drape["Sway"] = 0.5 + 0.5 * sin(tau * (t - 0.12))
        result["Rain-stained wool · fluted skirt"] = drape
    return result
