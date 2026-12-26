"""Mr Snell's atlas: dove grey, very well kept, and gilt worn to steel where the work is done."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "folk"))
from atlas import Atlas, cos, exp, mix, pi, ramp, sin

a = Atlas(__file__, 509)
r = a.r


def twill(t, dark, light, k=0.35):
    """The slant of good cloth, drawn a thread at a time."""
    for y in range(t.h):
        for x in range(t.w):
            q = (x + y) % 4
            if q < 2:
                p = t.im.getpixel((x, y))[:3]
                t.dot(x, y, mix(p, light if q else dark, k), r.uniform(0.97, 1.03))
    return t


# The coat. Front is the middle of the tile. Black would be presuming.
coat = a.tile("coat", 128, 60).fill("#a3a6ae #999ca6 #90949e", lambda x, y: 1 + 0.05 * cos((x - 64) * pi / 64), 0.03)
twill(coat, "#888b96", "#aaadb5")
coat.grime(0.1, (6, 4), tint="#747783")
for x in (26, 101):
    coat.line([(x, 0), (x + (2 if x < 64 else -2), 59)], "#6c6d74")
    coat.line([(x + 1, 0), (x + (3 if x < 64 else -1), 59)], "#a3a4a8")
for x in (47, 80):
    # Darts, to the waist and no further.
    coat.line([(x, 26), (x + (1 if x < 64 else -1), 59)], "#74757b")
coat.cols(66, "#6f7077 #a6a7aa")
coat.stitch_v(69, "#b4b4b6", 3, 1)
for x in (0, 127):
    coat.cols(x, "#6c6d74")
skirt = a.tile("skirt", 64, 80).fill("#959aa4 #999ca6 #90949e #868a95", lambda x, y: 1 + 0.045 * cos(x * pi / 9), 0.03)
twill(skirt, "#888b96", "#aaadb5")
skirt.grime(0.12, (4, 5), streak=True, tint="#71747f")
skirt.creep("#a5a097", 0.03, (6, 5), seed=4, where=lambda x, y: 0.16 * (y > 68))
skirt.cols(0, "#6c6d74 #a6a7aa")
skirt.stitch_v(3, "#b4b4b6", 3, 1)
skirt.cols(62, "#a0a1a5 #6c6d74")
skirt.line([(33, 0), (35, 79)], "#6f7077")
# A very good hem.
skirt.rows(74, "#6f7077 #a9aaad #93949a")
skirt.stitch(72, "#c3c3c3", 3, 1)
skirt.rows(78, "#9fa0a5 #63646b")
skirt.poly([(14, 8), (30, 6), (30, 10), (14, 12)], "#93949a", "#65666d")
sleeve = a.tile("sleeve", 36, 56).fill("#a0a3ac #999ca6 #90949e", lambda x, y: 1 + 0.10 * cos((x - 9) * pi / 18), 0.03)
twill(sleeve, "#888b96", "#aaadb5")
sleeve.grime(0.1, tint="#747783")
sleeve.creep("#a3a29f", 0.02, (4, 4), seed=8, where=lambda x, y: 0.3 * exp(-(((y - 28) / 5) ** 2) - ((x - 27) / 6) ** 2))
sleeve.rows(47, "#5c5867 #686473 #74707f #686473 #74707f #6c6877 #686473 #8f8b99 #48444f")
sleeve.cols(0, "#74757b")
collar = a.tile("collar", 48, 12).fill("#74707f #686473 #5c5867", noise=0.05)
collar.rows(0, "#8f8b99 #5c5867")
collar.cols(24, "#48444f #8f8b99")
button = a.tile("button", 10, 10).fill("#a98d52", noise=0.04)
button.oval(4.5, 4.5, 4.5, 4.5, "#b89c62", "#5c4a28")
for x in (3, 6):
    button.dot(x, 4, "#4d3e22")
button.dot(3, 2, "#dcc48e")
lining = a.tile("lining", 32, 32).fill("#7a6c74 #6e6169 #5c5058", lambda x, y: 1 + 0.12 * cos(x * pi / 8 + sin(y * 0.3)), 0.04)
for x in (5, 9, 13, 21, 25):
    # Needles, threaded, in case.
    lining.line([(x, 5), (x, 11)], "#b9bec0")
    lining.dot(x, 5, "#4a4047")
    lining.line([(x, 6), (x + 1, 9)], r.choice(["#9c6f66", "#8a8f7c", "#d8d4c8", "#6f7f8a"]))

# Under it, for people he knows well, and once for you: a waistcoat the colour of old gilt.
vest = a.tile("vest", 96, 52).fill("#a78f5e #9b8250 #8d7546", lambda x, y: 1 + 0.07 * cos((x - 48) * pi / 48), 0.04)
for y in range(3, 52, 6):
    for x in range(2 + (y // 6 % 2) * 3, 96, 6):
        # A small bird, over and over, until it is only a pattern.
        vest.dot(x, y, "#c2ab78")
        vest.dot(x + 1, y, "#c2ab78")
        vest.dot(x - 1, y + 1, "#77613a")
        vest.dot(x + 2, y - 1, "#77613a")
for y in range(52):
    for x in range(96):
        if x < 21 or x > 74:
            vest.dot(x, y, mix("#75706c", "#5f5a58", y / 52), r.uniform(0.95, 1.05) * (1 + 0.06 * cos(x * 0.8)))
vest.grime(0.16, (5, 4), tint="#5d4c2f")
for x in (21, 74):
    vest.cols(x, "#5d4c2f")
vest.poly([(36, 0), (59, 0), (48, 22)], "#dcd8cc", "#6a5636")
vest.line([(47, 0), (47, 20)], "#b9b4a6")
vest.poly([(43, 2), (52, 2), (48, 12)], "#77706f", "#544e4e")
vest.line([(48, 22), (48, 51)], "#6a5636")
vest.line([(49, 22), (49, 51)], "#bda56f")
for y in (26, 32, 38, 44):
    vest.oval(51, y, 1, 1, "#9aa3a6", "#5a5140")
for s in (-1, 1):
    vest.line([(48 + s * 8, 40), (48 + s * 17, 38)], "#5d4c2f")
    vest.line([(48 + s * 8, 41), (48 + s * 17, 39)], "#c2ab78")
shirt = a.tile("shirt", 32, 40).fill("#dedacd #d3cec0 #c6c0b1", lambda x, y: 1 + 0.10 * cos((x - 8) * pi / 16), 0.03)
for x in range(2, 32, 5):
    shirt.line([(x, 0), (x + r.choice((-1, 0, 1)), 39)], "#bcb6a6")
shirt.grime(0.08, tint="#a39d8d")
shirt.rows(35, "#a8a293 #e8e4d8")
garter = a.tile("garter", 24, 6).fill("#a98d52 #937942", noise=0.05)
garter.rows(0, "#c6ad74")
garter.rows(5, "#6b572f")
breech = a.tile("breech", 28, 32).fill("#6a666b #615d62 #575358", lambda x, y: 1 + 0.10 * cos((x - 7) * pi / 14), 0.04)
twill(breech, "#524e53", "#78747a", 0.3)
breech.rows(28, "#4a464b #8b868c #615d62 #454146")
# The one vanity: dusty rose, with a steel clock up the inside, where an edge would be.
sock = a.tile("sock", 28, 56).fill("#a87b71 #9c6f66 #8f645c #85605a", lambda x, y: 1 + 0.12 * cos((x - 7) * pi / 14), 0.03)
for y in range(56):
    for x in range(0, 28, 2):
        if (y + x // 2) % 3 == 0:
            sock.dot(x, y, "#b88c82")
sock.cols(20, "#c9cdcd #9aa3a6 #6b5450")
for y in range(4, 26, 4):
    sock.line([(18, y + 2), (20, y)], "#b4babb")
    sock.line([(24, y + 2), (22, y)], "#7e5a53")
shoe = a.tile("shoe", 36, 24).fill("#5e595d #524d52 #454146", lambda x, y: 1 + 0.10 * cos(x * 0.35), 0.04)
shoe.rect(0, 20, 35, 23, "#38343a")
shoe.rows(19, "#8a858a")
shoe.scratch(8, "#7a757b", (1, 3), 2)
for y in range(18):
    # Steel at the toe. People who are always sent for wear out their shoes.
    for x in range(27, 36):
        if x > 27 + 0.4 * abs(y - 9):
            shoe.dot(x, y, mix("#aab1b3", "#7d8689", y / 18), r.uniform(0.93, 1.07))
steel = a.tile("steel", 12, 12).fill("#aeb5b7 #9aa3a6 #7e888b", noise=0.05)

# Feather. Storks go grey as well.
feather = a.tile("feather", 80, 40).fill("#dedbd0 #d8d4c8 #cdc8bb", lambda x, y: 1 + 0.05 * cos((x - 40) * pi / 40), 0.02)
for row, y in enumerate(range(3, 42, 5)):
    for x in range(-4 + (row % 2) * 4, 84, 8):
        for k in range(-3, 4):
            feather.dot(x + k, y + round(2.4 * cos(k * 0.5)), "#b9b3a6" if abs(k) < 3 else "#c6c1b4")
        feather.line([(x, y - 2), (x, y + 1)], "#eae7de")
feather.grime(0.08, (5, 4), tint="#a8a295")
for s in (-1, 1):
    # Bare lid and temple, the colour of a hand that has been in water.
    x = 40 + s * 15
    feather.oval(x, 16, 5, 4, "#b8a9a1", "#c9bdb3")
    feather.oval(x, 17, 3, 2, "#8f7d78")
    feather.line([(x + s * 5, 18), (x + s * 9, 20)], "#a99f95")
    feather.line([(x + s * 5, 16), (x + s * 9, 16)], "#b4aa9f")
neck = a.tile("neck", 40, 40).fill("#cfcabd #d8d4c8 #dedbd0", lambda x, y: 1 + 0.07 * cos((x - 20) * pi / 20), 0.02)
for _ in range(120):
    x, y = r.randrange(40), r.randrange(36)
    neck.line([(x, y), (x, y + r.randint(2, 4))], r.choice(["#bcb6a9", "#e9e6dd", "#c7c2b5"]))
neck.grime(0.08, tint="#a8a295")
hackle = a.tile("card_hackle", 64, 14, clear=True)
for x in range(0, 64, 4):
    k = 13 - r.choice((0, 1, 2, 4))
    hackle.poly([(x, 0), (x + 4, 0), (x + 2, k)], r.choice(["#dedbd0", "#d3cec2", "#e6e3d9"]))
    hackle.line([(x + 2, 1), (x + 2, k)], "#b9b3a6")
eye = a.tile("eye", 12, 12).fill("#2a2422 #1b1716", noise=0.04)
eye.oval(5.5, 5.5, 5, 5, "#231d1c", "#4d423c")
eye.rect(3, 3, 4, 4, "#e9e3d6")
eye.dot(7, 7, "#6b5c52")
lid = a.tile("lid", 16, 10).fill("#a8978f #b4a49b #9c8b84 #7d6d68", noise=0.04)
lid.line([(0, 3), (15, 3)], "#8d7c75")
lid.line([(1, 6), (14, 6)], "#c4b6ac")

# Gilt, matte, worn to steel along the edge that has done eleven generations of work.
def blade(name, h, seed):
    t = a.tile(name, 96, h)
    n = a.noise
    for x in range(96):
        for y in range(h):
            edge = (y + 0.5) / h
            worn = edge * 1.5 - 0.82 + 0.34 * (n(x / 96, y / h, 9, 2, seed) - 0.5) + 0.30 * max(0, x / 96 - 0.55)
            c = ramp("#b89c62 #a98d52 #94793f #87703e", edge)
            if worn > 0.12:
                c = ramp("#8a9396 #9aa3a6 #b7bec0", min(1, (worn - 0.12) * 2.2))
            elif worn > 0.02:
                c = "#7a6c4c"
            t.dot(x, y, c, r.uniform(0.95, 1.05))
    # Engraving, mostly rubbed out: feathers near the hinge, then nothing.
    for x in range(4, 44, 5):
        for k in range(4):
            t.dot(x + k, round(h * 0.18 + 1.5 * k * h / 16), "#7a6334" if r.random() < 1.1 - x / 60 else "#a98d52")
            t.dot(x + k, round(h * 0.18 + 1.5 * k * h / 16) - 1, "#c9b078" if r.random() < 1 - x / 60 else "#b0955a")
    t.rows(0, "#c4a970")
    t.rows(h - 1, "#d3d8d9")
    for _ in range(5):
        x = r.randrange(40, 94)
        t.dot(x, h - 1, "#7e888b")
    return t


blade("billT", 18, 31)
blade("billB", 14, 77)
screw = a.tile("screw", 16, 16).fill("#a98d52", noise=0.04)
screw.oval(7.5, 7.5, 7.4, 7.4, "#a88b55", "#5e4d2c")
screw.oval(7.5, 7.5, 5.4, 5.4, "#bfa066", "#77613a")
screw.line([(4, 11), (11, 4)], "#3f3420", 2)
screw.line([(5, 12), (12, 5)], "#d8bd86")
gilt = a.tile("gilt", 12, 12).fill("#b89c62 #a98d52 #8a7040", noise=0.05)

# A tall soft hat that has met every lintel in the building.
hat = a.tile("hat", 96, 40).fill("#918a88 #878080 #7d7677 #716a6c", lambda x, y: 1 + 0.06 * cos((x - 48) * pi / 48), 0.05)
hat.grime(0.18, (6, 4), tint="#585254")
hat.creep("#a39c99", 0.06, (8, 5), seed=12, where=lambda x, y: 0.22 * (y < 5) + 0.25 * exp(-(((x - 40) / 9) ** 2) - ((y - 9) / 5) ** 2))
hat.rows(31, "#4b464b #59545a #5e585e #554f55 #4b464b #807a7e")
hat.line([(58, 35), (68, 32)], "#c6cbcc")
hat.line([(57, 36), (54, 39)], "#9c6f66")
brim = a.tile("brim", 48, 10).fill("#7d7677 #878080 #8d8686", noise=0.05)
brim.rows(8, "#a39c99 #625c5e")

# White cotton. One thumb is darned in somebody else's colours.
glove = a.tile("glove", 28, 28).fill("#e4e1d6 #dad6c9 #cdc8ba", lambda x, y: 1 + 0.06 * cos(x * pi / 14), 0.02)
for x in (6, 10, 14):
    glove.line([(x, 8), (x, 18)], "#b5af9f")
    glove.line([(x + 1, 8), (x + 1, 18)], "#efece3")
glove.rows(0, "#b5af9f #efece3 #d3cec0")
glove.grime(0.06, tint="#b3ab99")
gfin = a.tile("gfinger", 16, 28).fill("#dad6c9 #e0ddd2 #d3cec0", lambda x, y: 1 + 0.08 * cos((x - 4) * pi / 8), 0.02)
gfin.line([(8, 0), (8, 27)], "#bdb7a8")
gfin.rows(12, "#c6c0b1 #e9e6dc")
darn = a.tile("darn", 16, 28).fill("#dad6c9 #e0ddd2 #d3cec0", noise=0.02)
for y in range(12, 25):
    for x in range(1, 12):
        if (x + y) % 2:
            darn.dot(x, y, "#c08a3a" if y % 4 < 2 else "#4f3a48", r.uniform(0.9, 1.05))
hand = a.tile("hand", 24, 20).fill("#a98d52 #9d8248 #8f7540", lambda x, y: 1 + 0.10 * cos(x * pi / 12), 0.04)
hand.grime(0.18, tint="#6d582f")
hand.scratch(14, "#c9b078 #9aa3a6", (1, 4), 1)
finger = a.tile("finger", 12, 32).fill("#a98d52 #9d8248 #8a7f62 #9aa3a6 #b0b7b9 #c3c9ca", lambda x, y: 1 + 0.10 * cos((x - 3) * pi / 6), 0.04)
finger.rows(13, "#77613a #c9b078")

# The first ten inches have been worn blank by the people who only needed that much.
tape = a.tile("tape", 10, 96).fill("#d2c8ab #cbc0a2", noise=0.03)
tape.cols(0, "#a99e80")
tape.cols(9, "#a99e80")
for y in range(0, 74):
    k = 1 if y < 58 else 0.4
    if y % 2 == 0:
        c = mix("#cbc0a2", "#4f463c", k)
        tape.line([(1, y), (2 if y % 8 else 4, y)], c)
    if y % 8 == 3 and k == 1:
        for q in range(3):
            tape.dot(6 + q % 2, y + q, r.choice(["#5b4e42", "#8a4a40"]))
            tape.dot(7, y + 1, "#5b4e42")
tape.rect(0, 92, 9, 95, "#a98d52")
tape.rows(92, "#6b572f")
brolly = a.tile("brolly", 40, 40).fill("#45424a #3b3840 #322f37 #2b2830", lambda x, y: 1 + 0.10 * cos((x - 20) * pi / 20), 0.05)
brolly.grime(0.2, tint="#1f1d24")
brolly.poly([(8, 20), (18, 17), (20, 28), (10, 30)], "#565059", "#77727a")
brolly.stitch(32, "#8f8a8c", 3, 2, 22, 34)
brolly.stitch(24, "#8f8a8c", 3, 2, 26, 34)
for x in (0, 39):
    brolly.cols(x, "#1f1d24")
brolly.rows(38, "#5a5660 #211f26")
wood = a.tile("wood", 16, 24).fill("#7d6449 #6e573f #5e4a36", lambda x, y: 1 + 0.12 * cos((x - 4) * pi / 8), 0.06)
china = a.tile("china", 48, 24).fill("#e6e2d6 #dedacd #cfcaba", lambda x, y: 1 + 0.05 * cos((x - 12) * pi / 24), 0.02)
china.rows(1, "#a98d52")
china.rows(22, "#a98d52")
for x in range(3, 48, 9):
    y = 11 + x % 3
    china.line([(x, y + 3), (x + 2, y)], "#7f8b74")
    china.oval(x + 3, y - 1, 1, 1, "#9c6f66", "#b98a80")
china.line([(29, 2), (33, 9), (31, 15)], "#a79f8f")
china.stitch_v(33, "#a98d52", 3, 1, 4, 12)
tea = a.tile("tea", 12, 12).fill("#7a4c2c #6b4023", noise=0.04)
tea.oval(5.5, 5.5, 5.5, 5.5, "#70442a", "#9b6a42")
linen = a.tile("linen", 28, 28).fill("#e0dccf #d6d1c2 #cbc5b4", lambda x, y: 1 + 0.06 * cos(x * pi / 7), 0.02)
linen.rows(24, "#b9b2a0 #ece9df #d6d1c2 #aba390")
linen.line([(0, 13), (27, 13)], "#c4bdac")
linen.poly([(20, 17), (22, 15), (24, 17), (22, 20)], "#9c6f66")
fold = a.tile("fold", 32, 20).fill("#94959b #8b8c92 #7b7c83", noise=0.03)
twill(fold, "#888b96", "#aaadb5")
fold.rows(6, "#5f6067 #6e6169 #a3a4a8")
fold.rows(13, "#5f6067 #6e6169 #a3a4a8")
for x in (6, 14, 22):
    fold.oval(x, 3, 1, 1, "#a2a3a7", "#54555b")
limp = a.tile("card_limp", 20, 28, clear=True)
limp.rect(4, 0, 15, 14, "#dad6c9")
for i, x in enumerate((4, 8, 12)):
    limp.rect(x, 14, x + 2, 25 + (i == 1), "#d3cec0")
    limp.line([(x + 1, 14), (x + 1, 25)], "#e6e3d9")
limp.poly([(15, 8), (19, 15), (17, 17), (14, 13)], "#d3cec0")
limp.line([(7, 4), (7, 11)], "#b5af9f")
limp.line([(11, 4), (11, 11)], "#b5af9f")
limp.rect(4, 0, 15, 1, "#efece3")
canvas = a.tile("canvas", 20, 20).fill("#8c8171 #7f7565", noise=0.05)
for x in range(0, 20, 5):
    canvas.cols(x, "#9c6f66")
a.flat("throat", "#7d5650 #5d3c39", 0.06)
a.save()
