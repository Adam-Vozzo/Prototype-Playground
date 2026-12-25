"""Mother Oakum: a seated tortoise-woman whose shell is a stove. Run after paint.py."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "folk"))
from model import Figure, I3, V, cos, curve, lerp, pi, rx, ry, rz, sin, tau

fig = Figure(__file__)
fig.joint("root")
fig.joint("shell", "root", (0, 0, -25))
fig.joint("chest", "root", (0, 60, 18))
fig.joint("neck1", "chest", (0, 62, 20))
fig.joint("neck2", "neck1", (0, 18, 17))
fig.joint("head", "neck2", (0, 17, 16))
fig.joint("jaw", "head", (0, -5, 0))


# ---- the stove

shell = fig.part("shell", sharp=16)
prof = [(172, 40, 38), (166, 58, 54), (148, 81, 75), (124, 96, 88), (92, 103, 94), (56, 102, 92), (28, 92, 82), (12, 80, 70)]
OPEN = 0.13  # turns left open either side of her front
# Two courses of cast scutes, seven round the back, and a crown that runs right round and shelters her neck.
shell.loft("scute", [(*p, 0, 0, 1) for p in prof[1:4]], 14, vs=[0.05, 0.5, 1], repeat=7)
start = 0.5 + OPEN - 1
shell.loft("scute", [(*p, 0, 0, 1) for p in prof[3:5]], 14, vs=[0, 1], repeat=7, start=start + 1, arc=1 - 2 * OPEN)
shell.loft("scute", [(*p, 0, 0, 1) for p in (prof[4], prof[5])], 14, vs=[0, 1], repeat=7, start=start + 1, arc=1 - 2 * OPEN)
shell.loft("iron", [(*p, 0, 0, 1) for p in prof[5:]], 14, vs=[0, 0.6, 1], repeat=7, start=start + 1, arc=1 - 2 * OPEN)
shell.loft("iron", [(173, 40, 38), (172, 59, 55, 0, 0, 1.15), (167, 60, 56), (165, 58, 54, 0, 0, 0.8)], 14, repeat=7, vs=[0, 0.4, 0.7, 1], caps=("plate", None))
for y in (124, 92):
    q = dict((p[0], p) for p in prof)[y]
    shell.loft("iron", [(y + 2.4, q[1], q[2], 0, 0, 1.2), (y + 1, q[1] + 2.6, q[2] + 2.6, 0, 0, 1.2), (y - 2.6, q[1] + 2.2, q[2] + 2.2)], 14, vs=[0, 0.3, 1], repeat=7, start=start + 1, arc=1 - 2 * OPEN)
inner = fig.part("shell")
inner.loft("soot", [(150, 70, 64), (92, 96, 87), (12, 74, 64)], 14, start=start + 2 - 2 * OPEN, arc=-(1 - 2 * OPEN))
inner.loft("soot", [(168, 40, 36), (126, 90, 82)], 14, start=1, arc=-1, caps=("soot", None))
# The rim she sits inside, up one side, over, and down the other.
ends = []
for s in (-1, 1):
    a = tau * OPEN * s
    ends.append([(sin(a) * p[1], p[0], cos(a) * p[2]) for p in prof[3:]])
for side in ends:
    shell.tube("iron", [(x, y, z, 6 if i else 5) for i, (x, y, z) in enumerate(side)], 4, ("iron", "iron"), light=1.05)
shell.tube("iron", [(sin(t) * 97, 123 - 2 * cos(t * 2), cos(t) * 89, 5) for t in (tau * OPEN * k / 4 for k in range(-4, 5))], 4, light=1.1)

# Stove door on her left, where she can get at it over her own elbow.
DOOR = tau * 0.173
FACES = 65
at = V((sin(DOOR) * 101, 72, cos(DOOR) * 92))
hatch = fig.part("shell", at, ry(FACES))
hatch.box("iron", (0, 0, 1), (46, 38, 6), skip="B")
fig.joint("ember", "shell", at + ry(FACES) @ V((0, -1, 4.6)), ry(FACES))
glow = fig.part("ember")
glow.grid([[(-19, 14, 0), (19, 14, 0)], [(-19, -14, 0), (19, -14, 0)]], "glow_ember")
fig.joint("door", "shell", at + ry(FACES) @ V((-21, 0, 5)), ry(FACES))
door = fig.part("door")
door.grid([[(0, 17, 1.5), (42, 17, 1.5)], [(0, -17, 1.5), (42, -17, 1.5)]], "grille")
door.tube("iron", [(0, 18, 0.5, 1.6), (0, -18, 0.5, 1.6)], 5, ("iron", "iron"))
door.tube("copper", [(40, 3, 3, 1.4), (40, 0, 7, 1.7), (40, -6, 7, 1.7), (40, -9, 3, 1.4)], 5)
# A damper on her right, a rail, and the household's mugs on hooks.
rail = fig.part("shell")
a0 = -tau * 0.19
for i in range(3):
    a = a0 - tau * 0.055 * i
    turn = ry(a * 360 / tau)
    hook = rail.sub((sin(a) * 104, 97, cos(a) * 95), turn)
    hook.tube("copper", [(0, 3, -4, 0.9), (0, 3, 3, 0.9), (0, -3, 5, 0.9), (0, -4, 8, 0.8), (0, -1, 9, 0.7)], 4)
    mug = hook.sub((0, -14, 8), rz((-9, 6, 14)[i]))
    tile = ("copper", "knit", "copper")[i]
    mug.loft(tile, [(7, 6.4, 6.4, 0, 0, 1.1), (5, 6, 6), (-6, 5.6, 5.6), (-7, 4, 4)], 6, vs=[0, 0.1, 0.9, 1], caps=("dark", "iron"))
damp = rail.sub((sin(-1.02) * 104, 60, cos(-1.02) * 95), ry(-58))
damp.disc("plate", (0, 0, 3), 13, n=9, thick=5, edge="iron")
damp.box("copper", (0, 0, 5), (17, 3, 3), rz(35))

# Stovepipe with a doubtful elbow and a cap, and a sock that has been drying since spring.
pipe = fig.part("shell")
pipe.tube("iron", [(-44, 150, -34, 10), (-44, 176, -34, 10), (-46, 204, -34, 9.6), (-54, 226, -36, 9.6), (-57, 262, -36, 9.4)], 7, turns=3)
for x, y, z in ((-44, 178, -34), (-50, 215, -35), (-57, 254, -36))[:3:2]:
    pipe.loft("iron", [(y + 2, 11.4, 11.4, x, z, 1.15), (y - 2, 12, 12, x, z)], 7)
pipe.loft("soot", [(262, 9, 9, -57, -36), (256, 9, 9, -57, -36)], 8, start=1, arc=-1, caps=("soot", None))
cap = pipe.sub((-57, 271, -36), rz(9))
cap.loft("iron", [(9, 1, 1, 0, 0, 1.1), (0, 19, 19, 0, 0, 1), (-1.5, 18, 18, 0, 0, 0.7)], 9, caps=(None, "soot"), vs=[0, 0.8, 1])
for t in (0.4, 2.5, 4.6):
    cap.tube("iron", [(sin(t) * 9, 1, cos(t) * 9, 0.8), (sin(t) * 9, -11, cos(t) * 9, 0.8)], 4)

# ---- kettle, on the flat of her back

fig.joint("kettle", "shell", (16, 174, 4))
kettle = fig.part("kettle", turn=ry(-32))
kettle.loft("copper", [(27, 11, 11, 0, 0, 1.05), (25, 17, 17, 0, 0, 1.12), (17, 23, 23), (7, 25.5, 25.5), (0.5, 23.5, 23.5, 0, 0, 0.75)], 10, repeat=2, caps=("dark", None), vs=[0, 0.1, 0.4, 0.75, 1])
kettle.tube("copper", [(20, 10, 0, 6), (32, 15, 0, 4.4), (38, 26, 0, 3), (45, 31, 0, 3.2)], 5, (None, "dark"))
kettle.tube("copper", [(-15, 25, 0, 1.7), (-17, 38, 0, 1.7), (-8, 49, 0, 1.7), (8, 49, 0, 1.7), (17, 38, 0, 1.7), (15, 25, 0, 1.7)], 4)
kettle.tube("wood", [(-9, 49, 0, 2.6), (9, 49, 0, 2.6)], 6, ("wood", "wood"))
fig.joint("lid", "kettle", (0, 27, 0))
lid = fig.part("lid")
lid.loft("copper", [(5.4, 2, 2, 0, 0, 1.15), (4, 7, 7, 0, 0, 1.1), (0, 12, 12)], 9, caps=("copper", "dark"), vs=[0, 0.1, 0.35])
lid.loft("wood", [(11, 2, 2), (9.6, 3.2, 3.2), (7, 2.8, 2.8), (5, 1.4, 1.4)], 6, caps=("wood", None))
fig.joint("spout", "kettle", V((0, 0, 0)) + ry(-32) @ V((46, 32, 0)))

# ---- herself


def soft(p):
    """Neck: chest, two joints and the skull share it, so it can stretch out or be drawn right in."""
    t = max(0.0, min(2.999, (p.y - 116) / 16))
    i = int(t)
    names = ("chest", "neck1", "neck2", "head")
    return [(names[i], 1 - t % 1), (names[i + 1], t % 1)]


body = fig.part("chest", sharp=36)
body.loft("dress", [(62, 30, 26, 0, 0, 0.9), (54, 48, 36, 0, -2, 1.04), (38, 57, 41, 0, -2, 1.04), (2, 64, 50, 0, 0), (-34, 70, 60, 0, 4)], 12, repeat=4, mirror=True, vs=[0, 0.08, 0.25, 0.6, 0.95], caps=("dress", None))
lap = fig.part("root", sharp=36)
lap.loft("dress", [(31, 69, 58, 0, 21, 1.0), (22, 76, 74, 0, 26, 1.05), (8, 80, 84, 0, 26, 1), (1, 81, 85, 0, 26, 0.9)], 12, repeat=4, mirror=True, vs=[0.4, 0.6, 0.9, 1], warp=lambda p, i, t: (p.x * (1 + 0.02 * i * cos(t * 9)), p.y, p.z - 12 * i / 3 * max(0, cos(t)) ** 10))
bib = fig.part("chest", sharp=36)
bib.loft("apron", [(48, 44, 38.6, 0, -1.4, 1.02), (32, 60, 44, 0, -1.4, 1.05), (10, 64.4, 49, 0, -0.6, 1), (-14, 69, 56, 0, 1.4, 1), (-33, 72, 62, 0, 4.4, 1)], 8, vs=[0, 0.14, 0.32, 0.52, 0.68], start=0.36, arc=0.28)
skirt = fig.part("root", sharp=36)
skirt.loft("apron", [(27, 72, 62.4, 0, 22.4, 1), (20, 78, 77, 0, 26, 1.05), (6, 81, 82, 0, 26, 0.95)], 8, vs=[0.68, 0.8, 1], start=0.36, arc=0.28)
for s in (-1, 1):
    bib.tube("cuff", [(s * 27, 47, 33, 2.6, 1.2), (s * 26, 59, 26, 2.6, 1.2), (s * 20, 66, 12, 2.6, 1.2)], 4)

neck = fig.part("chest", sharp=50, soft=soft)
path = curve([(0, 52, 8, 27, 23), (0, 64, 20, 21, 18.5), (0, 74, 34, 15.5, 14.5), (0, 86, 43, 13.6, 13), (0, 98, 48, 13, 12), (0, 104, 52, 11, 10)], 4)
neck.tube("hide", path, 8, repeat=2)
# A kerchief where the neck comes out, because there is always a draught.
scarf = fig.part("chest", sharp=30)
scarf.tube("knit", [(sin(t) * 30, 57 - 7 * cos(t), 11 + cos(t) * 26, 6.4, 5.4) for t in (tau * k / 10 for k in range(11))], 5, turns=5)
for dx, turn in ((-5, 14), (5, -12)):
    end = scarf.sub((dx, 48, 40), rz(turn) @ rx(-14))
    end.grid([[(-5, 0, 0), (0, 0, 2), (5, 0, 0)], [(-8, -14, 1), (0, -14, 3), (8, -14, 1)], [(-10, -25, 0), (0, -26, 1.6), (10, -25, 0)]], "knit")
scarf.loft("knit", [(50, 5, 5, 0, 41), (46, 7, 6, 0, 41), (41, 5, 5, 0, 41)], 6, caps=("knit", "knit"))

# ---- head: small, heavy, kind

skull = fig.part("head", sharp=58)
rings = [(-19, 9, 7, 6, 2), (-13, 17, 13, 11, 2), (-3, 21, 16.5, 14, 2), (7, 21.5, 15.6, 13, 1.4), (15, 18, 11, 11, 0.4), (20, 12.6, 6.6, 7.4, -1)]
grid = []
for z, w, up, dn, y in rings:
    row = []
    for j in range(13):
        a = tau * j / 12
        c = -cos(a)
        row.append((-w * sin(a), y + (up * c if c > 0 else dn * c), z))
    grid.append(row)
skull.face(grid[0][:-1][::-1], "hide")
for lo, hi, tile, u0, u1 in ((0, 4, "hide", 0, 1), (4, 8, "face", 0.1, 0.9), (8, 12, "hide", 0, 1)):
    us = [lerp(u0, u1, k / 4) for k in range(5)]
    vs = [i / 5 for i in range(6)]
    skull.grid([row[lo : hi + 1] for row in grid], tile, us, vs)
# Beak: a blunt hook, turned up at the corners.
beak = fig.part("head", sharp=30)
nose = [(18, 11.6, 7, 0, -4.4), (22.5, 9.2, 5.6, 0, -4.8), (26, 5.8, 2.6, -0.6, -5.8), (27, 2.6, -0.6, -0.8, -7)]
rows = []
for z, w, up, cy, low in nose:
    rows.append([(-w, low + 1.6 * abs(w) / 12, z - 3), (-w * 0.94, cy + up * 0.3, z - 1), (-w * 0.5, cy + up, z), (w * 0.5, cy + up, z), (w * 0.94, cy + up * 0.3, z - 1), (w, low + 1.6 * abs(w) / 12, z - 3)])
beak.grid(rows, "horn", vs=[0, 0.3, 0.6, 0.82])
beak.face(rows[3], "horn", [(0.2 + 0.12 * i, 0.7) for i in range(6)])
beak.face([rows[0][0], rows[1][0], rows[2][0], rows[3][0], rows[3][5], rows[2][5], rows[1][5], rows[0][5]], "lip")
for s in (-1, 1):
    beak.disc("lip", (s * 3, 3, 25.4), 1, rx(-32) @ ry(s * 14), n=5)
chin = fig.part("jaw", sharp=40)
under = []
for z, w, top, low in ((0, 18, 1, -9), (9, 16.4, 0.6, -8.4), (17, 12, 0.4, -6), (22, 7.4, 0.2, -3.4), (24, 3.4, 0, -1)):
    under.append([(w, top, z), (w * 0.86, lerp(top, low, 0.7), z - 0.4), (0, low, z - 1), (-w * 0.86, lerp(top, low, 0.7), z - 0.4), (-w, top, z)])
chin.grid(under, "hide", vs=[0, 0.12, 0.25, 0.34, 0.4])
chin.face([r[0] for r in under] + [r[-1] for r in under][::-1], "lip")
for s in (-1, 1):
    # Pouches, wet eyes, and lids that are mostly down.
    spot = (s * 12.6, 5.4, 14)
    look = ry(s * 30) @ rx(-3)
    ball = fig.part("head", spot, look, sharp=60, ao=0.6)
    ball.dome("eye", 5, 0.8, n=8, k=2)
    fig.joint("lid" + ("L" if s > 0 else "R"), "head", spot, look @ rz(-s * 17))
    # The lids slope down at the outside, which is most of what makes a face kind.
    fold = fig.part("lid" + ("L" if s > 0 else "R"), sharp=50)
    rows = []
    for k in range(3):
        t = pi * 0.5 * k / 2
        rows.append([(-6 * cos(pi * j / 6) * (0.4 + 0.6 * cos(t)), 5.8 * sin(t) + 1.2, 5.3 * sin(pi * j / 6) * cos(t) + 0.2) for j in range(7)])
    fold.grid(rows[::-1], "face", us=[0.3 + 0.4 * j / 6 for j in range(7)], vs=[0.36, 0.42, 0.5])
    bag = fig.part("head", spot, look, sharp=50)
    bag.tube("face", [(-6.2, 0.6, -0.6, 1), (-4, -4.2, 2.0, 1.8), (0, -5.8, 3.0, 2), (4, -4.2, 2.0, 1.8), (6.2, 0.6, -0.6, 1)], 5)
    beak.tube("lip", [(s * 19.6, 2.4, 6, 0.7), (s * 17.4, -1.6, 12.4, 0.9), (s * 12.6, -4, 18.6, 0.8), (s * 9.4, -4.6, 22, 0.6)], 4)

# Hair: rope, parted in the middle, picked soft at the ends. It is what her name means.
hair = fig.part("head", sharp=40)
for s in (-1, 1):
    for k, (z0, drop, r) in enumerate(((4, 0, 3.8), (-4, -2, 4.4), (-12, -4, 4.2))):
        w = (20, 22.4, 18)[k]
        hair.tube("rope", curve([(s * 0.6, 19 - (0.6, 0, 1.6)[k], z0, r * 0.7), (s * w * 0.66, 16 - k * 0.6, z0 - 1.5, r), (s * w * 1.06, 5 + drop * 0.5, z0 - 4, r), (s * 21, -9 + drop, -9 - k * 0.6, r * 0.9)], 3), 5, turns=1, caps=("rope", None))
    side = "L" if s > 0 else "R"
    fig.joint("braid" + side + "1", "head", (s * 21, -9, -9))
    fig.joint("braid" + side + "2", "braid" + side + "1", (0, -25, 0))
    b1 = fig.part("braid" + side + "1", sharp=40)
    b1.tube("rope", [(0, 4, 0, 4.6), (0, -1, 0, 5.8), (0, -7, 0, 4.6), (0, -13, 0, 5.6), (0, -19, 0, 4.4), (0, -26, 0, 4.8)], 5, ("rope", None), turns=1)
    b2 = fig.part("braid" + side + "2", sharp=40)
    b2.tube("rope", [(0, 1, 0, 4.2), (0, -4, 0, 5), (0, -9, 0, 4), (0, -13, 0, 4.4), (0, -17, 0, 3)], 5, turns=1)
    b2.tube("knit", [(0, -15, 0, 4.4), (0, -19, 0, 4.4)], 6, ("knit", "knit"))
    for t in (20, 110):
        q = ry(t)
        b2.grid([[q @ V((-4.4, -18, 0)), q @ V((4.4, -18, 0))], [q @ V((-7, -31, 0)), q @ V((7, -31, 0))]], "tassel")
# A coil on top with a splicing fid through it.
coil = fig.part("head", (0, 17.6, -11), rx(-16), sharp=40)
coil.tube("rope", [(sin(t) * (10 - 0.62 * t), 1 + t * 0.7, cos(t) * (10 - 0.62 * t), 4.2) for t in (tau * k / 6 for k in range(12))], 5, ("rope", "rope"), turns=5)
coil.tube("wood", [(-23, 1.6, 3, 0.7), (-8, 4.4, 1, 2.1), (13, 8, -1, 2.8), (18, 9.2, -1.6, 3.1)], 5, (None, "wood"))

# ---- arms


def arm(side):
    s = 1 if side == "L" else -1
    f = s < 0
    fig.joint("arm" + side, "chest", (s * 47, 46, 2), rz(s * 16) @ rx(-14))
    fig.joint("fore" + side, "arm" + side, (0, -42, 0), rx(-48))
    fig.joint("hand" + side, "fore" + side, (0, -38, 0), rx(-6))
    up = fig.part("arm" + side, sharp=36, flip=f)
    up.loft("sleeve", [(12, 8, 10, -6, 0, 0.95), (7, 17, 18, -2, 0, 1.05), (-6, 18.5, 19), (-22, 16.5, 17), (-35, 17.5, 17.5)], 8, caps=("sleeve", None))
    up.loft("cuff", [(-33, 17.6, 17.6, 0, 0, 1.05), (-36, 19, 19, 0, 0, 1.1), (-41, 18.4, 18.4), (-42, 14, 14, 0, 0, 0.7)], 9, vs=[0, 0.2, 0.9, 1], repeat=3, caps=(None, "dark"))
    low = fig.part("fore" + side, sharp=50, flip=f)
    low.loft("hide", [(6, 11, 11), (0, 13, 13.4), (-11, 12.6, 13), (-27, 9.6, 10), (-42, 7.4, 8.4)], 8, caps=("hide", "hide"))
    paw = fig.part("hand" + side, sharp=45, flip=f)
    paw.loft("hide", [(3, 8, 8.6, 0, 0), (-3, 8.4, 9.8), (-11, 7.6, 10.6), (-15, 5.6, 9.4)], 8, flat=0.8, caps=(None, "hide"), vs=[0.1, 0.25, 0.45, 0.55])
    for z in (-7, 0, 7):
        paw.tube("hide", [(1.6, -11, z, 3.8), (0.6, -18, z, 3.9), (-5, -21.6, z, 3.7), (-10, -19, z, 3)], 4, (None, "hide"), vs=[0.4, 0.5, 0.6, 0.7])
        paw.tube("claw", [(-9, -19.8, z, 2.3), (-14, -14.4, z, 0.5)], 3)
    paw.tube("hide", [(-1, -4, 9, 4), (-5, -9, 13, 3.9), (-10, -13, 12, 3.2)], 6, (None, "hide"), vs=[0.4, 0.55, 0.7])
    paw.tube("claw", [(-9, -12.4, 12.2, 2), (-13, -14.5, 11, 0.5)], 5, ("claw", None))


arm("L")
arm("R")

# Her tools leave the hands in the file and are carried by code: the poker and the ladle.
fig.joint("poker", "root", (112, 60, 60), rx(8))
poker = fig.part("poker")
poker.tube("iron", [(0, 0, 0, 1.6), (0, -78, 0, 1.5)], 5, turns=3)
poker.tube("iron", [(0, -76, 0, 1.6), (0, -84, 1, 1.5), (0, -86, 6, 1.2), (0, -82, 9, 0.7)], 5, (None, "iron"))
poker.tube("wood", [(0, 22, 0, 2.4), (0, 14, 0, 3), (0, -2, 0, 2.6)], 6, ("wood", "wood"))
poker.tube("iron", [(0, 21, 0, 1), (0, 27, 0, 1.5), (0, 29, 0, 0.8)], 5, (None, "iron"))

# Soup, always.
fig.joint("pot", "root", (-4, 0, 122))
pot = fig.part("pot", sharp=30)
pot.loft("iron", [(42, 25, 25, 0, 0, 1.15), (39, 27, 27, 0, 0, 1.1), (36, 24.6, 24.6), (24, 30, 30), (12, 27, 27), (7, 17, 17)], 10, repeat=2, caps=(None, "iron"), vs=[0, 0.1, 0.25, 0.55, 0.9, 1])
pot.loft("soot", [(42, 24, 24), (33, 23, 23)], 10, start=1, arc=-1)
pot.disc("soup", (0, 34, 0), 23.6, rx(-90), n=10)
for k in range(3):
    t = tau * k / 3 + 0.5
    pot.tube("iron", [(sin(t) * 19, 11, cos(t) * 19, 3), (sin(t) * 25, 0, cos(t) * 25, 2.2)], 5)
for s in (-1, 1):
    pot.tube("iron", [(s * 26, 38, -6, 1.5), (s * 33, 36, -3, 1.6), (s * 33, 36, 3, 1.6), (s * 26, 38, 6, 1.5)], 4)
fig.joint("ladle", "pot", (6, 34, 0), rz(-16) @ rx(-14))
ladle = fig.part("ladle")
ladle.tube("wood", [(0, -20, 0, 1.6), (0, 20, 0, 1.7), (0, 56, 0, 2), (0, 60, 0, 1.6)], 6, ("wood", "wood"), turns=2)

# Feet the size of footstools, in socks that gave up at the toes.
for s in (-1, 1):
    side = "L" if s > 0 else "R"
    fig.joint("foot" + side, "root", (s * 56, 21, 96), ry(s * 15) @ rx(-7))
    foot = fig.part("foot" + side, sharp=40, flip=s < 0)
    leg = foot.sub(turn=rx(90))
    leg.loft("knit", [(16, 19, 19.6, 0, 0, 1), (8, 20.6, 21), (-8, 19, 19.4), (-26, 20, 20), (-34, 18, 18, 0, 0, 0.8)], 8, vs=[0, 0.2, 0.55, 0.9, 1], repeat=2)
    leg.loft("hide", [(21, 13, 13.6), (19.6, 17, 17.6, 0, 0, 1.05), (12, 18.6, 19.2)], 8, vs=[0, 0.1, 0.3], caps=("hide", None), repeat=2)
    for k in range(4):
        t = (-0.95, -0.32, 0.32, 0.95)[k]
        toe = foot.sub((sin(t) * 13, 12 * cos(t) + 1, 16), rz(-t * 40))
        toe.dome("hide", 5.4, 1.3, n=6, k=2)
        toe.sub((0, 2, 5.4), rx(24)).box("claw", (0, 1.6, 0), (6.4, 5.4, 2), taper=(0.7, 0.8), skip="BD")
towel = fig.part("shell")
towel.grid([[(sin(t) * (105 + d), 98 - y, cos(t) * (96 + d)) for t in (-2.05, -1.9, -1.75)] for y, d in ((0, 2), (14, 4), (31, 3))], "towel")
# A stool by the pot, with a bowl on it for whoever comes through the door. The other one stays on the shelf until she says so.
fig.joint("place", "root", (-46, 0, 146), ry(-14))
place = fig.part("place", sharp=30)
place.box("wood", (0, 21, 0), (42, 3, 17), rz(1.2))
for x in (-16, 16):
    for z in (-5.5, 5.5):
        place.tube("wood", [(x, 20, z, 1.4), (x * 1.12, 0, z * 1.3, 1.2)], 4)


def bowl(part, tile, r):
    part.loft(tile, [(r * 0.92, r, r, 0, 0, 1.1), (r * 0.5, r * 0.86, r * 0.86), (r * 0.12, r * 0.45, r * 0.45), (0, r * 0.5, r * 0.5, 0, 0, 0.8)], 9)
    part.loft(tile, [(r * 0.92, r, r), (r * 0.62, r * 0.84, r * 0.84, 0, 0, 0.7)], 9, start=1, arc=-1)
    part.disc("soup", (0, r * 0.66, 0), r * 0.84, rx(-90), n=9)


bowl(place.sub((-10.5, 22.6, 0)), "wood", 8.6)
place.tube("horn", [(-6, 27, 1, 0.6), (0, 32.5, 3, 0.5), (2.4, 34, 3.6, 0.9)], 4)
# The second is a small one.
fig.joint("bowl2", "place", (10.5, 22.6, 0.6))
bowl(fig.part("bowl2", sharp=30), "apron", 7.4)
fig.joint("mouth", "head", (0, -4, 30))
fig.finish(reach=44, floor=34)
