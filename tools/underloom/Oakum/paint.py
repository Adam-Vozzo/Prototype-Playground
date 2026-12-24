"""Mother Oakum's atlas: cast iron, old linen, picked rope and a face like a kind walnut."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "folk"))
from atlas import Atlas, cos, exp, mix, pi, sin

a = Atlas(__file__, 41)
r = a.r

# One cast scute of the shell. A tortoise's plate and a stove's plate turn out to want the same pattern.
scute = a.tile("scute", 56, 60).fill("#5c564c #4b463f #413c37 #37332f", lambda x, y: 1 + 0.10 * cos((x - 20) * pi / 56), 0.06)
scute.grime(0.3, (4, 4), streak=True, tint="#1f1c1a")
for k, c in ((0, "#22201d"), (1, "#8d8473"), (6, "#2b2825"), (7, "#7a7263"), (13, "#2b2825"), (14, "#6c6557")):
    x0, y0, x1, y1 = k, k, 55 - k, 59 - k
    cut = max(3, 12 - k // 2)
    ring = [(x0 + cut, y0), (x1 - cut, y0), (x1, y0 + cut), (x1, y1 - cut), (x1 - cut, y1), (x0 + cut, y1), (x0, y1 - cut), (x0, y0 + cut), (x0 + cut, y0)]
    scute.line(ring, c)
# A sprig in low relief: a stem, six leaves, and the founder's bobbin.
for dy, c in ((1, "#26231f"), (0, "#958b78")):
    scute.line([(28, 18 + dy), (27, 42 + dy)], c)
    for i, y in enumerate((23, 30, 37)):
        for s in (-1, 1):
            scute.line([(28, y + 3 + dy), (28 + s * 5, y - 1 + dy), (28 + s * 9, y - 2 + dy), (28 + s * 6, y + 2 + dy)], c)
    scute.oval(28, 15 + dy, 3, 2, c)
for x, y in ((5, 14), (50, 14), (5, 45), (50, 45)):
    scute.rect(x - 1, y - 1, x + 1, y + 1, "#24211e")
    scute.rect(x - 1, y - 1, x, y, "#a39a86")
scute.creep("#7c5038", 0.16, (5, 6), seed=9, where=lambda x, y: 0.25 * y / 60)
scute.scratch(20, "#81796a #24211e", (1, 4), 1)

iron = a.tile("iron", 32, 24).fill("#6f685b #554f46 #413c36 #2f2b28", noise=0.07)
iron.grime(0.3, tint="#5b3c2c")
iron.speck(26, "#928a77 #221f1c")
iron.rows(0, "#968d79")
plate = a.tile("plate", 48, 48).fill("#3d3935 #34302d", noise=0.07)
for k, c in ((22, "#5d564b"), (21, "#211f1c"), (14, "#4f493f"), (13, "#1c1a18"), (7, "#5d564b")):
    plate.oval(23.5, 23.5, k, k, None, c)
plate.creep("#6a4532", 0.2, (5, 5), seed=3)
soot = a.flat("soot", "#1d1a18 #110f0e", 0.2)
a.flat("dark", "#2a211b #15110f", 0.12)

# Skin of a very old tortoise: olive, creased, each crease with a light side.
hide = a.tile("hide", 64, 64).fill("#8f8f6b #868663 #7b7a59 #706e50", noise=0.05)
hide.grime(0.2, (5, 5), tint="#5f573f")
for i in range(15):
    y = 2 + i * 4.2
    for dx, c in ((0, "#55543c"), (1, "#a9a883")):
        hide.line([(x, y + dx + 1.7 * sin(x * 0.21 + i * 1.9) + 0.8 * sin(x * 0.53 + i)) for x in range(0, 65, 4)], c)
for _ in range(70):
    x, y = r.randrange(64), r.randrange(64)
    hide.oval(x, y, 1, 1, r.choice(["#777654", "#9d9c76", "#676648"]), "#5c5a40")
face = a.tile("face", 48, 48).fill("#a8a47c #a3a07a #98956f #898662", noise=0.04)
face.grime(0.14, (5, 5), tint="#6b6248")
# Laughter, mostly. Lines fan from where the eyes sit and run back along the cheek.
for s in (-1, 1):
    for i, (dx, dy) in enumerate(((11, -6), (13, -2), (13, 3), (11, 7), (7, 10))):
        x, y = 24 + s * 12, 24
        face.line([(x + s * 2, y + dy * 0.35), (x + s * dx * 0.6, y + dy * 0.8), (x + s * dx, y + dy * 1.5)], "#746a4d")
        face.line([(x + s * 2, y + dy * 0.35 + 1), (x + s * dx * 0.6, y + dy * 0.8 + 1)], "#c2b992")
for s in (-1, 1):
    for y in range(24, 40):
        for x in range(48):
            d = ((x - 24 - s * 15) / 7) ** 2 + ((y - 32) / 5) ** 2
            if d < 1 and r.random() > d * 0.6:
                face.dot(x, y, mix(face.im.getpixel((x, y))[:3], "#b0654a", 0.6 * (1 - d)))
for y in (6, 10, 14):
    face.line([(x, y + 1.6 * sin((x - 24) * 0.16) ** 2) for x in range(10, 39, 3)], "#7b7153")
    face.line([(x, y + 1 + 1.6 * sin((x - 24) * 0.16) ** 2) for x in range(12, 37, 3)], "#beb58e")
horn = a.tile("horn", 24, 24).fill("#8b7b57 #a5956c #b8a97e #9a8a62", lambda x, y: 1 + 0.06 * cos(x * 0.9), 0.05)
horn.scratch(14, "#cfc198 #75674a", (2, 8), 0.2)
horn.rows(22, "#5d4f38 #453a2b")
eye = a.tile("eye", 16, 16).fill("#2a2019 #17110e", noise=0.1)
eye.oval(7.5, 7.5, 6, 6, "#3a2a1c")
eye.oval(7.5, 8, 4, 4, "#120d0b")
eye.rect(5, 4, 6, 5, "#fff6df")
eye.dot(10, 10, "#a98c62")
a.flat("lip", "#5e4d39 #46382b", 0.05)
a.flat("claw", "#cdbf98 #a5946d #7f704f", 0.06)

dress = a.tile("dress", 64, 64).fill("#6a4c43 #5d423b #523a35 #46322f", lambda x, y: 1 + 0.12 * cos(x * pi / 8) + 0.05 * cos(x * 1.6), 0.06)
dress.grime(0.2, streak=True, tint="#2f2220")
for j in range(6):
    for i in range(5):
        x, y = i * 13 + (j % 2) * 6 + 4, j * 11 + 5
        dress.dot(x, y, "#b79f76")
        dress.dot(x - 1, y + 1, "#8f9276")
        dress.dot(x + 1, y + 1, "#8f9276")
dress.rows(58, "#3a2a27 #a48a5e #856c48 #3a2a27")
apron = a.tile("apron", 64, 72).fill("#ddd1b0 #d5c7a4 #cabb97 #b8a783", lambda x, y: 1 + 0.06 * cos(x * pi / 9), 0.04)
apron.grime(0.16, (4, 5), tint="#8d7a58")
apron.creep("#a17f52", 0.12, (6, 6), seed=17, where=lambda x, y: 0.3 * exp(-(((x - 34) / 17) ** 2) - ((y - 22) / 11) ** 2))
apron.creep("#7a5a44", 0.02, (9, 9), seed=23, where=lambda x, y: 0.25 * y / 72)
apron.rect(19, 34, 46, 54, "#c9b88f")
apron.speck(60, "#b9a67c #d8c9a2", (19, 34, 46, 54))
apron.line([(19, 34), (19, 54), (46, 54), (46, 34)], "#8b7550")
apron.stitch(35, "#9f5b41", 3, 2, 19, 47)
apron.rect(6, 12, 16, 22, "#8f9a86")
apron.speck(24, "#a9b29d #77826f", (6, 12, 16, 22))
for q in (12, 22):
    apron.stitch(q, "#4f4032", 3, 2, 6, 17)
for q in (6, 16):
    apron.stitch_v(q, "#4f4032", 3, 2, 12, 23)
for y, c in ((61, "#9f5b41"), (64, "#5f7a6c"), (67, "#9f5b41")):
    apron.line([(x, y + (x // 3) % 2) for x in range(0, 64, 1)], c)
apron.cols(0, "#94805a #e9dfc2")
apron.cols(62, "#e9dfc2 #94805a")

sleeve = a.tile("sleeve", 32, 32).fill("#6a4c43 #5a403a #4a3531", lambda x, y: 1 + 0.12 * cos(x * pi / 8 + 0.6 * sin(y * 0.4)), 0.06)
sleeve.grime(0.2)
for j in range(3):
    for i in range(3):
        sleeve.dot(i * 11 + (j % 2) * 5 + 3, j * 10 + 4, "#b79f76")
cuff = a.tile("cuff", 32, 12).fill("#c9bc9a #b3a480 #8f8062", noise=0.05)
cuff.rows(0, "#e4d9ba")
cuff.stitch(9, "#6b5a42", 4, 2)
knit = a.tile("knit", 48, 32)
for y in range(32):
    for x in range(48):
        c = ("#7d8a78", "#7d8a78", "#c7b893", "#94573f", "#c7b893")[y // 5 % 5]
        knit.dot(x, y, c, (0.86 + 0.18 * ((x + (y // 2 % 2) * 2) % 4 < 2) - 0.12 * (y % 2)) * r.uniform(0.93, 1.06))
knit.grime(0.2, tint="#4d4234")

rope = a.tile("rope", 16, 64)
for y in range(64):
    for x in range(16):
        k = 0.5 + 0.5 * sin((x * 1.0 + y) * pi / 5)
        rope.dot(x, y, mix("#c9bd9c", "#8b7b5f", k**1.4), r.uniform(0.88, 1.08))
rope.scratch(24, "#dccfa9 #8c7a59", (1, 4), 1.4)
tassel = a.tile("tassel", 24, 28, clear=True)
for _ in range(46):
    x = r.uniform(4, 19)
    tassel.line([(x, 0), (x + (x - 12) * r.uniform(0.1, 0.55), r.randint(14, 27))], r.choice(["#c8b88f", "#a5946d", "#8a7857", "#dccfa9", "#6d5c43"]))
copper = a.tile("copper", 48, 32).fill("#9c7a63 #876752 #725645 #5b453a", lambda x, y: 1 + 0.18 * cos((x - 16) * pi / 24), 0.05)
copper.grime(0.26, (4, 4), tint="#3d2c26")
copper.creep("#6f8a7c", 0.22, (6, 5), seed=71, where=lambda x, y: 0.2 * (y < 5) + 0.12 * (y > 26))
copper.rows(0, "#c4a48c #a98a74")
copper.rows(29, "#54392d #37261f")
copper.scratch(14, "#b99a82 #54403a", (1, 4), 1.5)
wood = a.tile("wood", 16, 40).fill("#9a7d59 #846845 #6d5539", lambda x, y: 1 + 0.1 * cos(x * 1.4), 0.07)
wood.scratch(28, "#b69a72 #57422d", (4, 14), 0.05)
soup = a.tile("soup", 32, 32).fill("#a9874d #987640", noise=0.08)
soup.grime(0.25, (4, 4))
for _ in range(16):
    x, y = r.randint(4, 27), r.randint(4, 27)
    soup.oval(x, y, r.choice((1, 2)), 1, r.choice(["#c86f3b", "#d8c58e", "#6f7a45", "#7f4a31"]), "#7a5b31")
towel = a.tile("towel", 24, 40).fill("#d3c8ab #c3b592 #ab9b78", lambda x, y: 1 + 0.08 * cos(x * pi / 6), 0.05)
for y in (27, 30, 33):
    towel.rows(y, "#6d8379")
towel.rag(4)
ember = a.tile("glow_ember", 32, 24).fill("#5a2210 #a8431a #e8893a #ffce7d", noise=0.08)
for _ in range(26):
    x, y = r.randrange(32), r.randrange(6, 24)
    ember.oval(x, y, r.choice((1, 2)), 1, r.choice(["#ffe3a0", "#f2a04a", "#b9501f", "#6b2810"]))
grille = a.tile("grille", 32, 24, clear=True)
for x in range(0, 32, 5):
    grille.rect(x, 0, x + 1, 23, "#3b3631")
    grille.line([(x, 0), (x, 23)], "#6f685b")
grille.rows(0, "#7b7365 #57504a #2b2825")
grille.rows(11, "#7b7365 #2b2825")
grille.rows(21, "#7b7365 #57504a #2b2825")
a.save()
