"""Madder's atlas. Not white: undyed. Every grey here is a true grey, and everything with a colour in it is somebody else's."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "folk"))
from atlas import Atlas, cos, exp, mix, pi, sin

a = Atlas(__file__, 77)
r = a.r


def nap(t, n, light="#d6d6d6", dark="#979797", long=(2, 4)):
    """Fur, laid down with the grain and no colour at all."""
    for _ in range(n):
        x, y = r.randrange(t.w), r.randrange(t.h)
        t.line([(x, y), (x + r.choice((-1, 0, 0, 1)), y + r.randint(*long))], r.choice([light, dark, "#b9b9b9", "#c9c9c9"]))
    return t


fur = nap(a.tile("fur", 40, 40).fill("#c4c4c4 #b6b6b6 #a6a6a6", lambda x, y: 1 + 0.10 * cos((x - 10) * pi / 20), 0.04), 170)
paw = nap(a.tile("paw", 28, 40).fill("#bdbdbd #c4c4c4 #cccccc", lambda x, y: 1 + 0.10 * cos((x - 7) * pi / 14), 0.04), 90)
head = nap(a.tile("head", 112, 48).fill("#bcbcbc #c4c4c4 #cacaca #d2d2d2", noise=0.03), 330, "#dedede", "#a2a2a2")
for x in range(112):
    for y in range(48):
        # The face is in the middle. Paler round the eye and down the cheek, a darker line over the crown.
        d = abs(x - 55.5)
        k = 0.24 * exp(-(((d - 21) / 9) ** 2) - ((y - 20) / 7) ** 2) + 0.14 * exp(-((d / 13) ** 2) - ((y - 36) / 10) ** 2) - 0.20 * exp(-((d / 5) ** 2)) * (y < 24)
        p = head.im.getpixel((x, y))[:3]
        head.dot(x, y, mix(p, "#e9e9e9" if k > 0 else "#6f6f6f", min(0.9, abs(k) * 2.6)))
muzzle = nap(a.tile("muzzle", 48, 28).fill("#cfcfcf #dadada #d2d2d2", noise=0.03), 60, "#e6e6e6", "#b2b2b2", (1, 2))
for x in range(14, 34, 4):
    for y in (12, 16):
        muzzle.dot(x + (y == 16) * 2, y, "#8a8a8a")
nose = a.tile("nose", 14, 12).fill("#8d8d8d #777777 #6a6a6a", noise=0.05)
nose.line([(2, 8), (5, 10)], "#474747")
nose.line([(11, 8), (8, 10)], "#474747")
nose.line([(4, 2), (8, 2)], "#b5b5b5")
# A shocking healthy pink. They keep it shut when they remember.
a.flat("mouth", "#c96f78 #b1505c #8f3b48", 0.05, 16)
teeth = a.tile("teeth", 8, 8).fill("#e2e2e2 #cfcfcf", noise=0.03)
teeth.line([(4, 0), (4, 7)], "#9a9a9a")
eye = a.tile("eye", 24, 24).fill("#5a5a5a", noise=0.04)
eye.oval(11.5, 11.5, 11.5, 11.5, "#6b6b6b", "#3a3a3a")
eye.oval(11.5, 12, 8, 9, "#3c3c3c", "#4a4a4a")
eye.oval(11.5, 12, 5, 6, "#1d1d1d")
eye.rect(6, 6, 9, 8, "#f1f1f1")
eye.rect(14, 15, 15, 16, "#8b8b8b")
lid = a.tile("lid", 16, 10).fill("#b3b3b3 #bebebe #a9a9a9 #7f7f7f", noise=0.04)
for side in "LR":
    # Square at the ends like cloth samples, one edge pinked.
    ear = nap(a.tile("card_ear" + side, 20, 88, clear=False).fill("#bdbdbd #c6c6c6 #cecece", lambda x, y: 1 - 0.16 * exp(-(((x - 9.5) / 5) ** 2)), 0.03), 150)
    ear.cols(0, "#8f8f8f")
    ear.cols(19, "#dcdcdc")
    for x in range(20):
        for y in range(84 + abs((x + 2) % 4 - 2), 88):
            ear.im.putpixel((x, y), (0, 0, 0, 0))
    ear.stitch(80, "#8a8a8a", 3, 2)
shirt = a.tile("shirt", 40, 32).fill("#aeaeae #a2a2a2 #959595", lambda x, y: 1 + 0.08 * cos(x * pi / 5), 0.04)
for x in range(0, 40, 2):
    for y in range(0, 32, 2):
        shirt.dot(x + (y // 2 % 2), y, "#bcbcbc")
shirt.rows(28, "#858585 #c2c2c2 #a2a2a2 #7d7d7d")

# The apron: stiff with everybody else's colours. This is where the red, the blue and the yellow of the place live.
apron = a.tile("apron", 128, 80).fill("#54423a #4b3a33 #44352e", lambda x, y: 1 + 0.05 * cos(x * pi / 11), 0.05)
for y in range(80):
    for x in range(128):
        if (x + 2 * y) % 5 == 0:
            apron.dot(x, y, mix(apron.im.getpixel((x, y))[:3], "#6a564b", 0.5))
apron.grime(0.25, (6, 5), streak=True, tint="#2c211c")
for colour, pale, seed, spots in (("#8a3b33", "#a4574c", 3, ((40, 30, 11), (52, 52, 15), (90, 64, 10), (12, 60, 9))), ("#3d5673", "#58728c", 13, ((78, 28, 10), (70, 58, 12), (108, 46, 12), (28, 70, 9))), ("#a48f45", "#bda95f", 23, ((62, 40, 8), (36, 62, 9), (96, 34, 7), (118, 70, 9)))):
    apron.creep(colour, 0.02, (9, 6), seed=seed, where=lambda x, y, spots=spots: max(0.42 * exp(-(((x - sx) / sr) ** 2) - ((y - sy) / (sr * 0.8)) ** 2) for sx, sy, sr in spots))
    for sx, sy, sr in spots:
        # Runs.
        for _ in range(4):
            x = round(sx + r.uniform(-0.7, 0.7) * sr)
            apron.line([(x, sy), (x, min(79, sy + round(sr * r.uniform(0.7, 1.7))))], r.choice([colour, pale]))
        apron.speck(5, pale, (max(0, sx - sr), max(0, sy - sr), min(128, sx + sr), min(80, sy + sr)))
apron.rows(76, "#2f241f #6a564b #54423a #2f241f")
for x in (0, 126):
    apron.cols(x, "#2f241f #6a564b")
tie = a.tile("tie", 32, 10).fill("#6a564b #54423a", noise=0.06)
tie.rows(0, "#7d685c")
tie.rows(9, "#342822")
tie.speck(14, "#8a3b33 #3d5673 #a48f45")
lining = a.tile("lining", 16, 16).fill("#352a25 #271e1a", noise=0.08)
clog = a.tile("clog", 40, 24).fill("#9b8260 #856d4d #6c563b", lambda x, y: 1 + 0.10 * cos(x * 0.4), 0.05)
for _ in range(16):
    x, y = r.randrange(40), r.randrange(20)
    clog.line([(x, y), (x + r.randint(4, 12), y)], r.choice(["#b0966f", "#5e4a33"]))
clog.rows(20, "#54422e #41321f #5f4c36 #33271a")
clog.creep("#3f4c58", 0.04, (5, 4), seed=9, where=lambda x, y: 0.2 * (y > 13))
peg = a.tile("peg", 12, 28).fill("#b69a70 #a88a60 #8f7450", lambda x, y: 1 + 0.10 * cos(x * 0.6), 0.05)
peg.rows(10, "#6e7777 #b5bcbc #6e7777")
wood = a.tile("wood", 12, 48).fill("#a58a66 #937953 #7d6646", lambda x, y: 1 + 0.12 * cos((x - 3) * pi / 6), 0.05)
for _ in range(14):
    x, y = r.randrange(12), r.randrange(44)
    wood.line([(x, y), (x, y + r.randint(3, 9))], r.choice(["#b99e78", "#6d5839"]))
mop = a.tile("card_mop", 48, 44, clear=True)
for _ in range(64):
    x = r.uniform(3, 45)
    dx = (x - 24) * 0.16
    end = r.randint(30, 43)
    c = r.choice(["#cfcfcf", "#bdbdbd", "#a9a9a9", "#dadada", "#949494"])
    mop.line([(x, 0), (x + dx * 0.4 + r.uniform(-1, 1), end * 0.5), (x + dx + r.uniform(-1, 1), end)], c)
whisk = a.tile("card_whisk", 24, 14, clear=True)
for k in range(4):
    whisk.line([(0, 6 + k), (12, 3 + k * 2.4), (23, k * 4)], r.choice(["#dedede", "#a8a8a8"]))
a.save()
