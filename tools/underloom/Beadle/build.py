"""Build the Beadle: a muffled bell on a parish coat, with arms far too long. Run after paint.py."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "folk"))
from model import Figure, V, cos, curve, lerp, pi, rx, ry, rz, sin

# Bell profile from the lip up: height above the lip, radius.
BELL = [(70, 12), (67, 20), (60, 24.5), (45, 27.5), (29, 31.5), (15, 37.5), (6, 42.5), (2, 45), (0, 44.5)]
SIDES = 16


def bell(fig, retired):
    """The head hangs from its crown, so it swings the way a bell should."""
    top = BELL[0][0]
    vs = [1 - y / 72 for y, _ in BELL]
    rows = [(y - top, r, r, 0, 0, k) for (y, r), k in zip(BELL, (0.95, 1.05, 1.04, 1, 1, 1.02, 1.08, 1.12, 0.9))]
    shell = fig.part("bell", sharp=20)
    # Five eighths of the way round is one picture and its reflection; the back quarter has the crack.
    shell.loft("bell", rows, 10, vs, start=3 / 16, arc=10 / 16, repeat=2, mirror=True, caps=("brass", None))
    shell.loft("back", rows, 6, vs, start=13 / 16, arc=6 / 16)
    inner = fig.part("bell", ao=1)
    inner.loft("lining", [(y, a - 4, b - 4, x, z, 1) for y, a, b, x, z, _ in rows[1:]], SIDES, start=1, arc=-1, repeat=4, mirror=True, caps=("dark", None))
    # Rolled lip.
    shell.loft("brass", [(-69.2, 44.8, 44.8, 0, 0, 1.1), (-71.5, 45.5, 45.5, 0, 0, 1), (-72, 43, 43, 0, 0, 0.7)], SIDES, repeat=2, vs=[0.8, 0.95, 1])

    # The piece that comes loose, hinged on its left edge as you look at the back.
    def around(t, y):
        r = next(lerp(r0, r1, (y0 - y) / (y0 - y1)) for (y0, r0), (y1, r1) in zip(BELL, BELL[1:]) if y1 <= y <= y0) + 0.5
        return V((r * sin(t), y - top, r * cos(t)))

    if not retired:
        u0, u1, v0, v1 = 25 / 72, 53 / 72, 21 / 88, 1.0
        turn = 6 / 16 * 2 * pi
        begin = 13 / 16 * 2 * pi - pi
        hinge = around(begin + u0 * turn, 30)
        fig.joint("shard", "bell", hinge)
        plate = fig.part("shard", at=-hinge, sharp=20)
        ys = [72 * (1 - lerp(v0, v1, i / 6)) for i in range(7)]
        ys[-1] = 0.2
        plate.grid([[around(begin + lerp(u0, u1, j / 3) * turn, y) for j in range(4)] for y in ys], "shard")

        # Behind the hole: quilted felt, pale as a throat. This is the part that minds being hit.
        quilt = fig.part("bell", ao=0.35)
        ys = [72 * (1 - lerp(v0 + 0.02, v1, i / 4)) for i in range(5)]
        inward = [[around(begin + lerp(u0 - 0.06, u1 + 0.06, j / 4) * turn, max(0.4, y)) for j in range(5)] for y in ys]
        quilt.grid([[V((p.x * 0.96, p.y + 0.5, p.z * 0.96)) for p in row] for row in inward], "felt")

    # Canons, headstock and iron straps: half a beam, worn like a cocked hat.
    crown = fig.part("bell")
    crown.loft("brass", [(6, 7, 6, 0, 0, 1), (0, 14, 13, 0, 0, 0.9)], 8, caps=("brass", None))
    for s in (-1, 1):
        crown.tube("brass", [(s * 4, -1, 0, 2.6), (s * 13, 4, 0, 2.6), (s * 13, 10, 0, 2.6), (s * 5, 13, 0, 2.6)], 5)
    beam = crown.sub((0, 14, 0), rz(-7) @ ry(5))
    beam.box("wood", (-10, 5, 0), (62, 13, 14), side="wood", taper=(0.94, 0.8))
    # Snapped end: splinters instead of a cap.
    for z, k in ((6.8, 1), (0, 0.7), (-6.8, 0.9)):
        beam.face([(20.5, 11, z * 0.9), (20.5, -1.5, z), (20.5 + 15 * k, -2, z), (20.5 + 12 * k, 10, z * 0.9)], "splint", [(0, 0), (1, 0), (1, 1), (0, 1)])
    beam.face([(20.5, 11, 5.6), (20.5, 11, -5.6), (33, 9, -5), (31, 10, 5)], "splint", [(0, 0), (1, 0), (1, 1), (0, 1)])
    for x in (-30, 8):
        beam.box("iron", (x, 5, 0), (5, 14.6, 15.4), taper=(1, 0.84))
    beam.tube("iron", [(-41, 5, 0, 2), (-50, 5, 0, 2), (-52, 1, 0, 1.6)], 5, caps=(None, "iron"))

    # The alms slot: the only face it was issued.
    face = fig.part("bell", (0, -42, 33), rx(-14))
    face.box("alms", (0, 0, 0), (50, 25, 3.4), side="iron", skip="B")
    face.box("dark", (0, -0.6, 1.6), (37, 6.6, 1.2), side="dark", skip="B")
    face.box("iron", (0, 3.9, 3.2), (42, 2, 4.4))
    face.box("iron", (0, -5.2, 2.6), (42, 2, 2.8))

    # Its own rope, with a woollen sally, hanging where an ear-ring would.
    fig.joint("rope", "bell", (-51, 13, 4.5))
    rope = fig.part("rope")
    rope.tube("rope", [(0, 0, 0, 1.3), (0, -34, 0, 1.3)], 5, turns=1)
    rope.tube("sally", [(0, -33, 0, 1.4), (0, -37, 0, 4.2), (0, -46, 0, 4.8), (0, -58, 0, 4.4), (0, -64, 0, 3), (0, -66, 0, 1)], 6, vs=[0, 0.08, 0.35, 0.75, 0.93, 1])
    rope.tube("rope", [(0, -65, 0, 1.2), (0, -74, 0, 1.2), (0, -78, 0, 2.2), (0, -80, 0, 0.8)], 5)

    # Clapper, wrapped in felt.
    fig.joint("clapper", "bell", (0, -10, 0))
    tongue = fig.part("clapper")
    tongue.tube("iron", [(0, 0, 0, 2.4), (0, -34, 0, 2.6)], 5)
    tongue.loft("felt", [(-26, 4, 4), (-33, 9, 9), (-46, 12, 12), (-57, 11, 11), (-64, 6, 6), (-67, 3, 3)], 8, repeat=2, caps=("felt", "felt"))


def limb(fig, side, retired):
    s = 1 if side == "L" else -1
    flip = s < 0
    fig.joint("arm" + side, "chest", (s * 25, 31, 0), rz(s * 24) @ rx(6))
    fig.joint("fore" + side, "arm" + side, (0, -52, 0), rx(-16) @ rz(-s * 16))
    fig.joint("hand" + side, "fore" + side, (0, -56, 0), rx(-2) @ rz(-s * 7))
    arm = fig.part("arm" + side, flip=flip)
    arm.loft(
        "sleeve",
        [(9, 5, 7, -4, 0, 1), (5, 11, 12, -1, 0, 1.04), (-6, 12.5, 13, 0, 0, 1), (-24, 8.4, 9.4, 0, 0, 0.98), (-42, 9.6, 10.4, 0, 0, 1), (-53, 13, 13.5, 0, 0, 1.05), (-54, 11, 11.5, 0, 0, 0.5)],
        8,
        caps=("sleeve", "dark"),
    )
    arm.disc("button", (12.2, -46, 3), 2.4, ry(90), thick=1.2, edge="brass")
    fore = fig.part("fore" + side, flip=flip)
    fore.loft("wrap", [(5, 6, 6), (0, 6.6, 6.4), (-18, 5.4, 5.6), (-40, 4.4, 4.6), (-54, 4, 4.4), (-58, 3.4, 3.6)], 7, caps=("wrap", None))
    fore.loft("glove", [(-46, 7.6, 7.6, 0, 0, 1.05), (-48, 7, 7, 0, 0, 0.9), (-58, 4.8, 5.2, 0, 0, 0.9)], 7, vs=[0, 0.1, 0.3], caps=("dark", None))

    # Big parish gloves. Thumb towards the front, palm towards the thigh.
    hand = fig.part("hand" + side, flip=flip)
    hand.loft("glove", [(2, 4.4, 5, 0, 0, 0.95), (-4, 4.6, 6.6), (-13, 4.4, 8.4, 0, 0.6), (-19, 3.6, 8.2, -0.4, 0.4)], 8, vs=[0, 0.2, 0.45, 0.6], flat=0.7, caps=(None, "glove"))
    grip = fig.joint("grip" + side, "hand" + side, (s * -0.4, -18, 0))
    fingers = fig.part(grip, flip=flip)
    hold = side == "R"
    for i, z in enumerate((-6, -0.8, 4.4)):
        k = (0.92, 1.06, 1)[i]
        if hold:
            path = [(0.6, 1, z, 2.9), (1, -5, z, 2.8), (-3, -9.5, z, 2.7), (-9, -9, z, 2.5), (-10.5, -4, z, 2)]
        else:
            path = [(0.6, 1, z, 2.9), (1.2, -8 * k, z, 2.8), (-0.8, -15 * k, z * 1.05, 2.5), (-4, -21 * k, z * 1.08, 1.9)]
        fingers.tube("glove", path, 5, (None, "glove"), vs=[0.45 + 0.13 * j for j in range(len(path))])
    thumb = [(0, -3, 6, 2.8), (-1.5, -9, 10.5, 2.7), (-3, -15, 11, 2.3), (-4.5, -19, 10, 1.6)] if not hold else [(0, -3, 6, 2.8), (-3, -9, 10.5, 2.7), (-8, -14, 9.5, 2.4), (-10.5, -17, 5, 1.8)]
    hand.tube("glove", thumb, 5, (None, "glove"), vs=[0.3, 0.5, 0.7, 0.9])

    # Trousers and iron-shod clogs, mostly seen when it runs.
    fig.joint("thigh" + side, "hips", (s * 11, -2, 0))
    fig.joint("shin" + side, "thigh" + side, (0, -43, 0))
    fig.joint("foot" + side, "shin" + side, (0, -40, 0))
    fig.part("thigh" + side, flip=flip).loft("trouser", [(4, 11, 12), (-20, 9, 10), (-44, 7.4, 8)], 7)
    fig.part("shin" + side, flip=flip).loft("trouser", [(3, 7.4, 7.8), (-18, 6.6, 7), (-34, 7.4, 8, 0, 0, 0.9), (-37, 5, 5.4, 0, 0, 0.7)], 7)
    foot = fig.part("foot" + side, turn=ry(9), flip=flip)
    foot.loft("clog", [(4, 7, 8, 0, -1), (-1, 9, 14, 0, 4), (-5, 10.4, 18.5, 0, 8), (-9, 10.8, 20, 0, 9)], 10, vs=[0, 0.25, 0.7, 1], flat=0.75, repeat=2, caps=("dark", "sole"))
    foot.box("clog", (0, 0, 24), (13, 5, 7), rx(-24), taper=(0.6, 0.6))


def body(fig, retired=False):
    fig.joint("root")
    fig.joint("hips", "root", (0, 94, 0))
    # Cloth sits on joints of its own, so game code can squash the coat without squashing what it holds up.
    fig.joint("skirt", "hips")
    fig.joint("chest", "hips", (0, 14, -1))
    fig.joint("torso", "chest")
    fig.joint("neck", "chest", (0, 46, 6))
    # The bell's pivot is its crown, 61 above the collar: the lip sits below the chin line like a deep hood.
    fig.joint("bell", "neck", (0, 61, 3))
    bell(fig, retired)
    collar = fig.part("neck")
    collar.loft("neck", [(48, 7, 7, 0, 3), (18, 8, 8, 0, 2), (4, 10, 10), (-8, 14, 13)], 8)

    # Four hem joints swing the skirt; cloth between them bends.
    for name, x, z in (("hemFL", 14, 10), ("hemFR", -14, 10), ("hemBL", 14, -10), ("hemBR", -14, -10)):
        fig.joint(name, "skirt", (x, 2, z))

    def cloth(p):
        down = max(0, min(1, (96 - p.y) / 26))
        a = max(0.0, min(1.0, 0.5 + p.x / 26))
        b = max(0.0, min(1.0, 0.5 + p.z / 22))
        return [("skirt", 1 - down), ("hemFL", down * a * b), ("hemFR", down * (1 - a) * b), ("hemBL", down * a * (1 - b)), ("hemBR", down * (1 - a) * (1 - b))]

    def folds(k):
        def warp(p, i, t):
            q = k[i] if i < len(k) else k[-1]
            return (p.x * (1 + q * cos(t * 8)), p.y + 2.5 * q * 10 * cos(t * 8), p.z * (1 + q * cos(t * 8)))

        return warp

    torso = fig.part("torso", sharp=34)
    torso.loft(
        "coat",
        [(45, 10, 10, 0, 4, 0.8), (38, 22, 14, 0, 1, 1.02), (28, 26, 16, 0, 0, 1.04), (8, 22, 15.5, 0, 0, 1), (-10, 18, 14, 0, 1, 0.95)],
        16,
        vs=[0, 0.08, 0.2, 0.4, 0.55],
        repeat=2,
        flat=0.86,
        caps=("dark", None),
    )
    skirt = fig.part("skirt", sharp=34, soft=cloth)
    # Left open a hand's width up the front.
    skirt.loft(
        "coat",
        [(6, 18.4, 14.2, 0, 0, 0.92), (-6, 21, 16.5), (-26, 25, 21, 0, -1), (-48, 29, 26, 0, -3, 1.02), (-69, 33, 31, 0, -5, 1.06)],
        20,
        vs=[0, 0.12, 0.4, 0.72, 1],
        repeat=2,
        start=0.53,
        arc=0.94,
        warp=folds([0, 0.01, 0.03, 0.045, 0.06]),
    )
    under = fig.part("skirt", soft=cloth)
    under.loft("dark", [(4, 16.5, 12.4), (-26, 23, 19, 0, -1), (-67, 30.5, 28.5, 0, -5)], 10, start=1, arc=-1)
    belt = fig.part("skirt")
    belt.loft("sleeve", [(9, 19.6, 15.8, 0, 0, 1.1), (3, 20, 16, 0, 0, 0.9)], 16, vs=[0.78, 1], repeat=4, flat=0.86)
    for s in (-1, 1):
        belt.disc("button", (s * 8, -2, -17.4), 2.8, ry(180), thick=1.4, edge="brass")

    def shoulders(p):
        a = max(0, min(1, (abs(p.x) - 17) / 16)) * max(0, min(1, (146 - p.y) / 16)) * 0.55
        return [("torso", 1 - a), ("armL" if p.x > 0 else "armR", a)]

    cape = fig.part("torso", sharp=34, soft=shoulders)
    if not retired:
        for y, w, d in ((0, 38, 25), (11, 33, 22)):
            cape.loft(
                "cape",
                [(47, 12, 12, 0, 3, 0.9), (36, w * 0.72, d * 0.78, 0, 1, 1.05), (22 + y * 0.6, w * 0.97, d * 0.95, 0, 0, 1), (4 + y, w, d, 0, 0, 1.05)],
                16,
                vs=[0, 0.3, 0.65, 1],
                repeat=4,
                mirror=True,
                warp=folds([0, 0.01, 0.03, 0.05]),
            )

        # Lapped tin down the front, bolted on in the order it was needed.
        armour = fig.part("torso", sharp=20)
        for i, (y, w, d, half) in enumerate(((26, 26, 24.5, 0.13), (12, 25, 22.6, 0.125), (-1, 23, 20.4, 0.12))):
            armour.loft("tin", [(y, w - 1.5, d - 1.5, 0, 0, 0.95), (y - 3, w, d, 0, 0, 1.08), (y - 17, w + 0.5, d + 1.4 - 0.5 * i, 0, 0, 1)], 6, vs=[0, 0.12, 1], start=0.5 - half, arc=2 * half)
        apron = fig.part("skirt", sharp=20, soft=cloth)
        for y, w, d, half in ((1, 23, 21, 0.105), (-15, 26, 24.5, 0.09)):
            apron.loft("tin", [(y, w - 1, d - 1.5, 0, 0, 0.95), (y - 3, w, d, 0, 0, 1.08), (y - 20, w + 2.5, d + 3.4, 0, 0, 1)], 4, vs=[0, 0.12, 1], start=0.5 - half, arc=2 * half)

    for side in "LR":
        limb(fig, side, retired)


def snuffer(fig, vase=False):
    """The pole. Its joint is where the hand holds it; the hood faces forward so a slam comes down like a lid.

    Turned up instead, it will do for flowers.
    """
    # Undo the arm's own tilt so the pole stands straight in the stance on file.
    hand = fig.joints["handR"]
    fig.joint("pole", "handR", (6.5, -24, 0), hand.turn.transposed())
    pole = fig.part("pole")
    pole.tube("wood", [(0, -16, 0, 2.9), (0, 60, 0, 3), (0, 130, 0, 2.8), (0, 196, 0, 2.5)], 6, ("iron", None), turns=3)
    pole.tube("iron", [(0, -20, 0, 2.4), (0, -16, 0, 4), (0, -7, 0, 3.7)], 6, ("iron", None))
    pole.tube("iron", [(0, 148, 0, 3.8), (0, 156, 0, 3.8)], 6, ("iron", "iron"))
    pole.tube("iron", [(0, 186, 0, 3.6), (0, 200, 0, 3.3)], 6, (None, "iron"))
    # Goose-neck, hood, and the hook for lighting what it has put out.
    pole.tube("iron", [(0, 197, 0, 2.4), (0, 205, 3, 2.3), (0, 207, 10, 2.1), (0, 205, 15, 2)], 5)
    hood = pole.sub((0, 203, 14), rx(164 if vase else -82))
    hood.loft("brass", [(2, 2.4, 2.4, 0, 0, 1.1), (-3, 6.5, 6.5, 0, 0, 1), (-18, 12, 12, 0, 0, 1), (-27, 16.5, 16.5, 0, 0, 1.1)], 10, repeat=2, vs=[0, 0.1, 0.6, 1], caps=("brass", None))
    hood.loft("soot", [(-2, 5, 5), (-27, 15.4, 15.4, 0, 0, 1)], 10, start=1, arc=-1, caps=("soot", None))
    pole.tube("iron", [(0, 192, -1, 2), (0, 196, -10, 1.8), (0, 204, -15, 1.6), (0, 212, -11, 1)], 4, (None, "iron"))
    fig.joint("tip", "pole", (0, 199, 40))


if __name__ == "__main__":
    fig = Figure(__file__)
    body(fig)
    snuffer(fig)
    fig.joint("slit", "bell", V((0, -42, 33)) + rx(-14) @ V((0, -0.6, 2.5)), rx(-14))
    fig.part("slit").grid([[(x, y, 0) for x in (-18, 0, 18)] for y in (3, -3)], "glow_threat")
    fig.joint("mouth", "handL", (-6, -22, 3))
    fig.finish()
