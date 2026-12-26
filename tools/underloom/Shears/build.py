"""Build the Shears: a heron in deep mourning whose beak is a tailor's shears. Run with Blender's Python after paint.py."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fauna_kit import Model, Pin, aim, cos, mix, rx, ry, rz, sin, tau, vec

m = Model(__file__)
HIP = 104
body = m.joint("Body", None, (0, HIP + 10, 0))


def mix_v(a, b, t):
    return a + (b - a) * t


def hoop(n, z, w, d, y):
    return [vec((w * sin(tau * (k / n - 0.5)), y + d * cos(tau * (k / n - 0.5)), z)) for k in range(n)]


# A narrow, round-shouldered bodice.
rows = [(-34, 2.6, 2.4, 5), (-27, 6.6, 5.6, 4), (-14, 10.5, 10.5, 1), (2, 12.6, 13.8, -1), (15, 11.6, 13.2, 0), (25, 8.6, 9.6, 3.5), (32, 6.2, 6.6, 6.5)]
m.rings(body, [hoop(12, *r) for r in rows], "bodice", vs=[1, 0.88, 0.68, 0.42, 0.24, 0.1, 0], smooth=True, caps=("bodice", "bodice"))
# Coat tails: two, cut long, each on two joints.
for side, s in (("L", 1), ("R", -1)):
    a = m.joint(f"Tail{side}1", body, (s * 5, 6, -24), aim((s * 0.12, -0.12, -1), (0, 1, 0)))
    b = m.joint(f"Tail{side}2", a, (0, -34, 0))
    strip = [(0, 5.5, 0.2), (10, 7.4, 0.9), (22, 7.8, 0.9), (34, 6.8, 0.5), (48, 5, 0.2), (62, 2.8, 0), (74, 0.4, 0)]
    rows = []
    for x in (-1, 0, 1):
        line = []
        for d, w, lift in strip:
            p = vec((x * w + s * 1.2, -d, lift * (1.4 if x == 0 else 0)))
            q = vec((x * w + s * 1.2, 34 - d, lift * (1.4 if x == 0 else 0)))
            k = min(1, max(0, (d - 24) / 20))
            line.append(Pin(*(e for e in ((a, p, 1 - k), (b, q, k)) if e[2] > 0)))
        rows.append(line)
    m.grid(a, rows, "bodice", us=[d / 74 * 0.5 + 0.02 for d, _, _ in strip], vs=[0.2, 0.5, 0.8], smooth=True)

# Neck: four long bones in a stocking. It rests straight; the S is a pose.
NECK, L = [], 26
up = aim((0, 0.86, 0.5), (0, 0, 1))
base = vec((0, 6.5, 29))
for k in range(4):
    NECK.append(m.joint(f"Neck{k + 1}", NECK[-1] if NECK else body, (0, -L, 0) if NECK else base, None if NECK else up))
stops = []
for i in range(17):
    d = i / 16 * 4 * L
    k = min(3, int(d // L))
    f = d / L - k
    # Shared between neighbours near a joint, so that it bends like a hose and not like a pipe.
    parts = [(NECK[k], (0, -(d - k * L), 0), 1.0)]
    if f < 0.45 and k:
        parts = [(NECK[k], (0, -(d - k * L), 0), 0.5 + f / 0.9), (NECK[k - 1], (0, -(d - (k - 1) * L), 0), 0.5 - f / 0.9)]
    if f > 0.55 and k < 3:
        parts = [(NECK[k], (0, -(d - k * L), 0), 0.5 + (1 - f) / 0.9), (NECK[k + 1], (0, -(d - (k + 1) * L), 0), 0.5 - (1 - f) / 0.9)]
    stops.append(Pin(*(p for p in parts if p[2] > 1e-3)))
girth = [mix(7.0, 3.6, min(1, i / 8) ** 0.7) + (0.7 if i > 14 else 0) for i in range(17)]
m.tube(NECK[0], "stocking", stops, girth, 7, up=(0, 0, 1), smooth=True, lengthwise=True)

# Head, level in the rest pose.
last = NECK[-1]
flat = last.world.to_3x3().inverted().to_4x4()
head = m.joint("Head", last, (0, -L, 0), flat)
skull = [(-7, 3.4, 3.4, 0.4), (-3.5, 5.6, 5.4, 0.8), (2, 6.2, 5.8, 0.8), (8, 4.8, 4.8, 0.2), (13, 3.0, 3.2, -0.4)]
m.rings(head, [hoop(10, *r) for r in skull], "cap", vs=[0, 0.2, 0.45, 0.75, 1], smooth=True, caps=("cap", "cap"))
for side, s in (("L", 1), ("R", -1)):
    eye = m.joint(f"Eye{side}", head, (s * 5.3, 1.6, 4.6), ry(s * 74) @ rx(-6))
    m.dome(eye, "pearl", 3.1, n=10, deep=0.34, swell=((-0.7, 1.02), (0.55, 1.0), (1.0, 0.82), (0.8, 0.6)))

# The shears stand on edge. Bent handles, as tailors like them, sweep up and back over the skull for a crest.
pivot = m.joint("Pivot", head, (0, 0.6, 14))
for s in (1, -1):
    m.lathe(pivot, "jet", [(2.9, 0.01, 0.01), (2.9, 2.2, 2.2), (1.6, 2.7, 2.7), (0, 2.7, 2.7)], n=8, turn=rz(-90 * s), vs=[0.5, 0.95, 0.97, 1])
# (z, back edge, cutting edge) from the pivot to the tip; `s` 1 is the upper blade.
prof = [(-3, 3.0, 2.2), (4, 3.9, 0.7), (16, 4.3, 0.15), (30, 3.6, 0.05), (44, 2.4, 0), (55, 1.1, 0), (62, 0.15, 0)]
for name, s, big in (("Upper", 1, 0), ("Lower", -1, 1)):
    half = m.joint(name, pivot, (0.55 * s, 0, 0))
    faces = {1: [], -1: []}
    for z, out, inn in prof:
        t = 0.62 if z < 58 else 0.12
        droop = -0.0011 * z * z
        for q in (1, -1):
            faces[q].append([vec((0, s * out + droop, z)), vec((q * t, s * out * 0.42 + droop, z)), vec((q * 0.1, -s * inn + droop, z))])
    z01 = [(p[0] + 3) / 65 for p in prof]
    for q in (1, -1):
        m.grid(half, [[r[k] for r in faces[q]] for k in range(3)], "blade", us=z01, vs=[0, 0.5, 1], flip=(q * s) > 0)
    # Handle: over the skull. The big bow belongs to the lower blade, so opening the beak lifts the crest.
    rise, r, thick = (17, 9.6, 1.6) if big else (8.6, 5.6, 1.35)
    centre = vec((0, 6.8 + rise * 0.62, -17 - r * (1.25 if big else 0.6)))
    # The shank runs into the lower front of the bow.
    meet = centre + (rx(-22) @ vec((0, sin(-0.7) * (0.72 if big else 0.9), cos(-0.7) * (1.2 if big else 1)))) * r
    root = [vec((0, 1.2, -1)), vec((0, 5.6, -8)), mix_v(vec((0, 5.6, -8)), meet, 0.55) + vec((0, 0.8, 0)), meet]
    m.tube(half, "enamel", root, [(1.0, 2.0), (1.1, 1.8), (1.2, 1.7), (1.3, 1.5)], 5, up=(0, 1, 0))
    loop = []
    for k in range(13):
        a = tau * k / 12
        spoke = vec((0, sin(a) * (0.72 if big else 0.9), cos(a) * (1.2 if big else 1)))
        c = centre + (rx(-22) @ spoke) * r
        d = (rx(-22) @ spoke).normalized()
        loop.append([c + d * (thick * sin(tau * q / 5)) + vec((thick * 1.05 * cos(tau * q / 5), 0, 0)) for q in range(5)])
    loop[12] = loop[0]
    m.rings(half, loop, "enamel", smooth=True)

# A bow at the throat, tied behind, whose ends are too long.
knot = NECK[1]
m.lathe(knot, "ribbon", [(-1, 5.9, 5.9), (-5, 5.6, 5.6)], n=8)
for side, s in (("L", 1), ("R", -1)):
    a = m.joint(f"Band{side}1", knot, (s * 1.6, -3, -5.2), knot.world.to_3x3().inverted().to_4x4() @ aim((s * 0.25, -0.75, -0.6), (0, 1, 0)))
    b = m.joint(f"Band{side}2", a, (0, -20, 0))
    c = m.joint(f"Band{side}3", b, (0, -20, 0))
    ks = [(a, 0), (a, 10), (a, 20, b, 0), (b, 10), (b, 20, c, 0), (c, 10), (c, 21 if s > 0 else 28)]
    pins = lambda x: [Pin((e[0], (x, -e[1], 0), 1), *([(e[2], (x, -e[3], 0), 1)] if len(e) > 2 else [])) for e in ks]
    m.grid(a, [pins(-2.5), pins(2.5)], "ribbon", smooth=True)
    m.box(knot, "ribbon", (s * 3.4, -3, -6.4), (6, 4.2, 1.4), ry(s * 24))

# Wings: arm, forearm and three wires, crape above and lining below.
UPPER, FORE = 46, 60
for side, s in (("L", 1), ("R", -1)):
    out = lambda x, y, z, s=s: vec((s * x, y, z))
    arm = m.joint(f"Arm{side}", body, out(8.5, 9, 14))
    fore = m.joint(f"Fore{side}", arm, out(UPPER, 0, 7))
    m.tube(arm, "joint", [out(-3, -1, 0), out(5, 0, 0.6), out(24, 0.6, 3.6), out(UPPER, 0, 7)], [5.2, 4.2, 2.4, 1.9], 6, up=(0, 1, 0), smooth=True)
    m.tube(fore, "wire", [out(0, 0, 0), out(28, 0.8, 1), out(FORE, 0, 0)], [2.0, 1.5, 1.4], 5, up=(0, 1, 0))
    m.lathe(fore, "joint", [(2.8, 0.4, 0.4), (1.6, 2.8, 2.8), (-1.6, 2.8, 2.8), (-2.8, 0.4, 0.4)], n=7)
    # The cuff opens towards the hand.
    m.lathe(fore, "cuff", [(0, 2.2, 2.2), (5, 4.6, 4.4), (12, 6.4, 6)], n=10, at=out(FORE - 13, 0, 0), turn=rz(-s * 90), vs=[0, 0.4, 1], smooth=True, repeat=2)
    tips = ((84, 0, -8), (76, 0, -36), (54, 0, -58))
    wires = []
    for k, tip in enumerate(tips):
        f = m.joint(f"Wire{side}{k + 1}", fore, out(FORE, 0, 0))
        wires.append((f, out(*tip)))
        m.tube(f, "wire", [out(0, 0, 0), out(tip[0] * 0.5, 0.8, tip[2] * 0.5), out(*tip)], [1.1, 0.85, 0.3], 4, up=(0, 1, 0))
    m.lathe(wires[0][0], "joint", [(2.4, 0.4, 0.4), (1.4, 2.3, 2.3), (-1.4, 2.3, 2.3), (-2.4, 0.4, 0.4)], n=6)
    # The trailing edge hangs from two joints of its own, so it can arrive late.
    hem1 = m.joint(f"Hem{side}1", arm, out(UPPER * 0.55, 0, 2))
    hem2 = m.joint(f"Hem{side}2", fore, out(FORE * 0.5, 0, 0))

    def between(a, b, k, t, inset):
        return Pin((a[0], a[1] * k * inset, 1 - t), (b[0], b[1] * k * inset, t))

    def lay(tile, dy, face, us, vs):
        off = vec((0, dy, 0))
        lift = lambda p: p.moved(off)
        ks = (0.03, 0.34, 0.68, 1.0)
        for i in range(2):
            a, b = wires[i], wires[i + 1]
            grid = [[lift(Pin((a[0], a[1] * k, 1))), lift(between(a, b, k, 0.5, 0.98 if k < 0.9 else 0.83)), lift(Pin((b[0], b[1] * k, 1)))] for k in ks]
            u0, u1 = us[i], us[i + 1]
            m.grid(fore, grid, tile, us=[u0, (u0 + u1) / 2, u1], vs=vs, smooth=True, flip=(s < 0) != face)
        # From the last wire in to the ribs: rows go from the arm back to the hem.
        rows = []
        for k in ks:
            w = wires[2]
            row = [Pin((w[0], w[1] * k, 1))]
            for t, chord in ((0.8, 60), (0.55, 52), (0.25, 60)):
                x = FORE * t
                row.append(Pin((fore, out(x, 0, -chord * k), 1 - k * 0.9), (hem2, out(x - FORE * 0.5, 0, -chord * k), k * 0.9)))
            # Elbow: half and half.
            row.append(Pin((fore, out(0, 0, -53 * k), 0.5), (arm, out(UPPER, 0, 7 - 53 * k), 0.5)))
            for t, chord in ((0.6, 58), (0.28, 50)):
                x, z = UPPER * t, 7 * t
                row.append(Pin((arm, out(x, 0, z - chord * k), 1 - k * 0.8), (hem1, out(x - UPPER * 0.55, 0, z - 2 - chord * k), k * 0.8)))
            row.append(Pin((body, out(9 - 4 * k, 9 - 2 * k, 14 - 46 * k), 1)))
            rows.append([lift(p) for p in row])
        n = len(rows[0])
        m.grid(arm, rows, tile, us=[us[2] * (1 - i / (n - 1)) for i in range(n)], vs=vs, smooth=True, flip=(s < 0) != face)

    lay("crape", 0.5, False, (1.0, 0.84, 0.68), (0.02, 0.36, 0.7, 1))
    lay("lining", -0.5, True, (1.0, 0.84, 0.68), (0.02, 0.36, 0.7, 1))

# Legs like knitting needles, and laundry tongs to finish.
THIGH, SHIN = 46, 50
for side, s in (("L", 1), ("R", -1)):
    leg = m.joint(f"Leg{side}", body, (s * 6, -10, -6))
    shin = m.joint(f"Shin{side}", leg, (0, -THIGH, 0))
    foot = m.joint(f"Foot{side}", shin, (0, -SHIN, 0))
    m.tube(leg, "bodice", [(0, 5, 0), (0, -5, 0), (0, -17, 0), (0, -23, 0)], [(5.6, 6.4), (4.6, 5.4), (2.6, 3), (2.9, 3.2)], 7, smooth=True, vs=[0.3, 0.5, 0.8, 0.9])
    m.tube(leg, "wire", [(0, -20, 0), (0, -THIGH, 0)], [1.15, 1.1], 5)
    m.lathe(shin, "joint", [(2.2, 0.4, 0.4), (1.3, 2.2, 2.2), (-1.3, 2.2, 2.2), (-2.2, 0.4, 0.4)], n=6, turn=rz(90))
    m.tube(shin, "wire", [(0, 0, 0), (0, -SHIN, 0)], [1.1, 1.25], 5)
    m.lathe(foot, "joint", [(2.0, 0.4, 0.4), (1.2, 2.0, 2.0), (-1.2, 2.0, 2.0), (-2.0, 0.4, 0.4)], n=6, turn=rz(90))
    for name, d in (("A", 1), ("B", -1)):
        claw = m.joint(f"Claw{side}{name}", foot, (0, 0, 0))
        long = 1.0 if d > 0 else 0.62
        pts = [vec((0, -0.6, d * 0.8)), vec((0, -1.0, d * 9 * long)), vec((0, -2.6, d * 17 * long)), vec((0, -6.4, d * 21 * long))]
        for x in (-1.5, 1.5) if d > 0 else (0,):
            fan = [vec((p.x + x * (0.3 + 0.13 * abs(p.z)), p.y, p.z)) for p in pts]
            m.tube(claw, "wire", fan, [1.2, 1.0, 0.85, 0.12], 4, up=(0, 1, 0))
            m.tube(claw, "glow", [p + vec((0, -0.35, 0)) for p in fan[1:]], [1.25, 1.1, 0.3], 4, up=(0, 1, 0), mat="glow")

m.joint("Grip", body, (0, -10 - THIGH - SHIN, -6))
loose = [j.name for j in m.joints if j.name[:3] in ("Arm", "For", "Wir", "Hem", "Leg", "Shi", "Foo", "Cla", "Ban")]
m.bake(reach=22, strength=0.6, floor=False, skip=loose)
m.save()
