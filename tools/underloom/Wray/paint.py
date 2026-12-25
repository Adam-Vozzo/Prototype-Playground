"""Teasel Wray's atlas: felt in the colours sheep come in, mole velvet, bent wire, and one good leather strap."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "folk"))
from atlas import Atlas, cos, mix, pi, ramp, sin

a = Atlas(__file__, 131)
r = a.r

# The coat: thick felt, darker and matted at the bottom, where the weather has been standing on it.
coat = a.tile("coat", 192, 104).fill("#8f7a5e #836f56 #75624c #625240 #51443a", lambda x, y: 1 + 0.07 * cos(x * pi / 24) + 0.04 * cos(x * 1.1 + y * 0.2), 0.06)
coat.grime(0.3, (6, 6), streak=True, tint="#4b3f35")
for _ in range(620):
    # Loose fibres, lying every way but mostly down.
    x, y = r.randrange(192), r.randrange(94)
    coat.line([(x, y), (x + r.randint(-2, 2), y + r.randint(1, 4))], r.choice(["#a5937a", "#a39078", "#6b5c4b", "#5c4f41", "#b3a189"]))
for x, y, w, h, c, d, q in (
    (12, 40, 27, 20, "#cdc3ae", "#b1a68f", "#4c3e31"),
    (50, 66, 23, 18, "#5f544a", "#4d443c", "#c7b48f"),
    (122, 58, 28, 20, "#b19c7b", "#97835f", "#4c3e31"),
    (160, 26, 20, 22, "#6f6a66", "#5b5653", "#c7b48f"),
    (66, 18, 18, 16, "#bfb29a", "#a4967d", "#5a4334"),
):
    # A square off each animal she has buried, in its own colour.
    for j in range(h):
        for i in range(w):
            k = 0.5 + 0.5 * sin(i * 1.3 + 2 * sin(j * 0.8 + x))
            coat.dot(x + i, y + j, mix(c, d, k), r.uniform(0.9, 1.06) * (0.86 if j == h - 1 or i == w - 1 else 1))
    for i in range(0, w + 1, 3):
        coat.line([(x + i, y - 1), (x + i, y + 1)], q)
        coat.line([(x + i, y + h - 1), (x + i, y + h + 1)], q)
    for i in range(0, h + 1, 3):
        coat.line([(x - 1, y + i), (x + 1, y + i)], q)
        coat.line([(x + w - 1, y + i), (x + w + 1, y + i)], q)
for x in range(192):
    # The hem froze in a wind and has kept the shape.
    n = 7 + 3.4 * sin(x * 0.23) + 2.2 * sin(x * 0.72 + 1) + r.random() * 2.4
    for y in range(int(103 - n), 104):
        coat.dot(x, y, mix("#8f8a83", "#d9dcd8", min(1, (y - 103 + n) / 7 + r.random() * 0.25)), r.uniform(0.94, 1.05))
coat.scratch(70, "#c9cbc5 #aeb0aa", (2, 6), 0.1, (0, 86, 192, 100))

# Combed roving: long pale fibres, all agreed.
wool = a.tile("wool", 64, 64)
for y in range(64):
    for x in range(64):
        k = 0.5 + 0.5 * sin(x * pi / 4 + 1.2 * sin(y * pi / 32 + x * 0.1))
        wool.dot(x, y, mix("#b5ac9a", "#ddd6c7", k), r.uniform(0.95, 1.03))
for _ in range(260):
    x, y = r.randrange(64), r.randrange(64)
    k = r.randint(8, 26)
    wool.line([(x, y), (x + r.randint(-1, 1), y + k)], r.choice(["#e6dfd1", "#ebe5d8", "#c9c0ae", "#a69c89", "#bfb6a4", "#d9d2c2"]))
tuft = a.tile("card_tuft", 28, 28, clear=True)
for _ in range(80):
    x = r.uniform(5, 22)
    tuft.line([(x, 0), (x + (x - 14) * r.uniform(0.1, 0.5), r.randint(10, 18)), (x + (x - 14) * r.uniform(0.2, 0.9), r.randint(18, 27))], r.choice(["#e2dccd", "#d1c8b6", "#b8ae9b", "#988e7c", "#efe9dc"]))
puff = a.tile("card_puff", 32, 24, clear=True)
for _ in range(130):
    x, y = r.gauss(16, 5), r.gauss(12, 3.4)
    puff.line([(x, y), (x + r.randint(-6, 6), y + r.randint(-3, 3))], r.choice(["#e2dccd", "#d1c8b6", "#b8ae9b", "#f3eee2"]))

# Mole: short, and lies whichever way you stroke it.
fur = a.tile("fur", 96, 64).fill("#5b4f47 #63564d #6e6056 #7c6c61", lambda x, y: 1 + 0.08 * cos((x - 48) * pi / 48), 0.05)
for _ in range(900):
    # Strokes run back from the nose and part over the crown.
    x, y = r.randrange(96), r.randrange(64)
    k, v = r.randint(2, 5), r.uniform(-0.25, 0.25)
    fur.line([(x, y), (x + round(k * v), y + k)], mix(ramp("#675a50 #6f6157 #7a6b60 #8c7a6e", y / 64), r.choice(["#3f3630", "#4a4039", "#9a877a"]), r.uniform(0.1, 0.5)))
for x in range(96):
    n = 11 + 4 * sin(x * 0.45) + r.random() * 5
    for y in range(int(64 - n), 64):
        fur.dot(x, y, mix("#7c6c61", "#a98f86", min(1, (y - 64 + n) / 10 + 0.1)), r.uniform(0.94, 1.05))
skin = a.tile("skin", 24, 32).fill("#a58b82 #b0958b #b99d93 #c0a298", lambda x, y: 1 + 0.08 * cos((x - 12) * pi / 12), 0.04)
skin.grime(0.14, (3, 4), tint="#7d625b")
for y in (4, 9, 13, 18, 22, 27):
    skin.line([(x, y + 0.8 * sin(x * 0.6 + y)) for x in range(0, 25, 3)], "#8a7069")
    skin.line([(x, y + 1 + 0.8 * sin(x * 0.6 + y)) for x in range(0, 25, 3)], "#ccb0a5")
tip = a.tile("tip", 16, 16).fill("#c79f97 #b98b84", noise=0.04)
for s in (-1, 1):
    tip.oval(7.5 + s * 3.4, 8.6, 1.7, 1.3, "#4b302d", "#7d5751")
tip.line([(7, 2), (7, 13)], "#9b716b")
tip.line([(4, 3), (6, 2)], "#e3c4bb")
# An eye is a place on the face where the fur stops, sewn up in black. She can undo it.
eye = a.tile("eye", 16, 12).fill("#a98f86 #9c8279", noise=0.05)
for x in range(16):
    for y in range(12):
        if ((x - 7.5) / 7.6) ** 2 + ((y - 5.5) / 5.6) ** 2 > 1 + r.uniform(-0.15, 0.1):
            eye.dot(x, y, r.choice(["#63564d", "#5b4f47", "#74655a"]))
eye.line([(2, 6), (4, 7), (7, 8), (10, 7), (13, 6)], "#16110f")
eye.line([(2, 7), (7, 9), (12, 7)], "#5f4843")
for x, y in ((3, 5), (6, 6), (9, 6), (12, 5)):
    eye.line([(x, y), (x, y + 3)], "#16110f")
bead = a.flat("bead", "#191210 #0b0807", 0.1)
bead.rect(2, 2, 3, 3, "#f4ead6")
a.flat("mouth", "#6d3f3b #4d2b29", 0.08)
a.flat("claw", "#d9ccb2 #b7a68a #8f7d64", 0.06)
whisk = a.tile("card_whisk", 20, 16, clear=True)
for k in range(5):
    whisk.line([(0, 6 + k), (9, 2 + k * 2.6), (19, -1 + k * 4)], r.choice(["#d9ccb2", "#b7a68a"]))

# The cards: old beech, and a leather face with eleven hundred bent wires.
wire = a.tile("wire", 56, 34).fill("#66503f #5a4334 #4c382c", noise=0.08)
wire.grime(0.2, tint="#2e211a")
for y in range(2, 33, 3):
    for x in range(1 + (y // 3 % 2), 55, 2):
        wire.dot(x, y, "#c2c0b8" if r.random() < 0.8 else "#7c7a74", r.uniform(0.8, 1.05))
        wire.dot(x, y + 1, "#2b201a")
for _ in range(16):
    # What the last one left behind.
    x, y = r.randrange(4, 48), r.randrange(3, 30)
    wire.line([(x, y), (x + r.randint(3, 8), y + r.randint(-1, 1))], r.choice(["#d9d2c2", "#c4baa6", "#efe9dc"]))
wire.line([(0, 0), (55, 0), (55, 33), (0, 33), (0, 0)], "#8a6a4f")
for x in range(2, 55, 5):
    for y in (0, 33):
        wire.dot(x, y, "#c9a164")
for y in range(3, 33, 5):
    for x in (0, 55):
        wire.dot(x, y, "#c9a164")
teeth = a.tile("card_teeth", 56, 6, clear=True)
for x in range(0, 56, 2):
    for y in range(6):
        teeth.dot(x + (y < 2), y, "#d5d3ca" if y < 3 else "#8c8a83")
wood = a.tile("wood", 32, 24).fill("#a2835d #8f7250 #7a603f", lambda x, y: 1 + 0.10 * cos(y * 1.3), 0.06)
for _ in range(26):
    x, y = r.randrange(32), r.randrange(24)
    wood.line([(x, y), (x + r.randint(4, 14), y)], r.choice(["#bb9c74", "#66503a", "#b18f66"]))
leather = a.tile("leather", 32, 12).fill("#6d5341 #5a4334 #483529", noise=0.07)
leather.grime(0.2, tint="#2e211a")
leather.stitch(1, "#b9a27a", 3, 2)
leather.stitch(10, "#b9a27a", 3, 2)
hoop = a.tile("hoop", 64, 8).fill("#c39a66 #b98d5c #916b43", noise=0.05)
hoop.scratch(20, "#d8b37e #7f5d3a", (1, 2), 3)
hoop.rows(4, "#6b4f33")
web = a.tile("card_web", 40, 40, clear=True)
for k in range(-6, 7):
    for d in (0, 1):
        for y in range(40):
            x = 20 + k * 6 + (y - 20) * (0.5 if d else -0.5)
            if (x - 19.5) ** 2 + (y - 19.5) ** 2 < 400:
                web.dot(round(x), y, r.choice(["#b9ab8c", "#9f9173", "#cabd9e"]))
for y in (8, 14, 20, 26, 32):
    web.line([(1, y), (38, y)], "#8f8166")
web.oval(20, 20, 7, 11, None, "#8f8166")
sock = a.tile("sock", 24, 24)
for y in range(24):
    for x in range(24):
        c = ("#6f6a66", "#6f6a66", "#cdc3ae")[y // 4 % 3]
        sock.dot(x, y, c, (0.84 + 0.2 * ((x + (y // 2 % 2) * 2) % 4 < 2)) * r.uniform(0.93, 1.05))
lining = a.tile("lining", 16, 16).fill("#40342b #2d241e", noise=0.1)
brass = a.tile("brass", 20, 16).fill("#c79c68 #b98d5c #8a673f", lambda x, y: 1 + 0.14 * cos((x - 7) * pi / 10), 0.05)
brass.grime(0.2, tint="#5e4a32")
brass.rows(13, "#6d5030 #dcb684")
a.save()
