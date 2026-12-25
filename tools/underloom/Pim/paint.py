"""Pim Latchet's atlas: a green frog under a good deal of dust, an oxblood waistcoat that is all pockets, and one clean plank."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "folk"))
from atlas import Atlas, cos, exp, mix, pi, ramp, sin

a = Atlas(__file__, 211)
r = a.r


def dusty(t, warts, seed):
    """Dust settles on the tops of things and has never been washed off."""
    for _ in range(warts):
        x, y = r.randrange(t.w), r.randrange(t.h)
        t.oval(x, y, 1, 1, r.choice(["#8d9a82", "#6d7b66", "#97a28b"]), "#5e6b58")
        t.dot(x, y - 1, "#a9b19a")
    t.grime(0.16, (6, 6), tint="#55604f", seed=seed)
    t.creep("#a8a592", 0.1, (6, 5), seed=seed + 3)
    return t


skin = dusty(a.tile("skin", 48, 80).fill("#86947c #7c8a74 #738069 #7a886f", lambda x, y: 1 + 0.10 * cos((x - 12) * pi / 24), 0.05), 46, 11)
for y in (13, 14, 39, 40, 41, 66, 67):
    # Bands on the limbs, as they come.
    skin.line([(x, y + 1.4 * sin(x * 0.5 + y)) for x in range(0, 49, 3)], "#5f6d5a")
pale = a.tile("pale", 24, 40).fill("#b7bba4 #c4c6b2 #d0d0be", lambda x, y: 1 + 0.08 * cos((x - 6) * pi / 12), 0.05).grime(0.1, tint="#8a917c")
belly = a.tile("belly", 32, 40).fill("#d2cfb4 #c9c6a8 #b7b496", lambda x, y: 1 + 0.08 * cos((x - 16) * pi / 32), 0.04).grime(0.14, (5, 5), tint="#94937a")
belly.speck(50, "#dedbc3 #a9a78c")
head = dusty(a.tile("head", 128, 40).fill("#8d9b83 #84927b #7c8a74 #85937b", noise=0.05), 34, 23)
for x in range(128):
    # Front is the middle. A pale lip all the way round, and a dark stripe from the nose, through the eye, to the ear.
    d = abs(x - 63.5)
    lip = 33 - 1.5 * cos(d * pi / 40)
    for y in range(int(lip), 40):
        head.dot(x, y, mix("#c9c6a8", "#a9a98d", (y - lip) / 7 + 0.1 * r.random()), r.uniform(0.94, 1.04))
    if 9 < d < 52:
        mid = 22 - 6 * exp(-(((d - 27) / 11) ** 2)) + 4 * max(0, d - 30) / 22
        for y in range(int(mid), int(mid + 3 + 5 * min(1, d / 40))):
            head.dot(x, y, mix("#4f5b4b", "#64715e", r.random() * 0.6))
        if d < 48:
            head.dot(x, int(mid) - 1, "#b3baa2")
    head.dot(x, 39, "#5d5946")
for s in (-1, 1):
    head.oval(63.5 + s * 5, 18, 1.4, 1, "#333b30", "#6a7763")
    head.oval(63.5 + s * 43, 24, 4, 4, "#94a088", "#4f5b4b")
    head.oval(63.5 + s * 43, 24, 2, 2, None, "#6d7b66")
chin = a.tile("chin", 64, 20).fill("#c9c6a8 #c1be9f #b1ae90", lambda x, y: 1 + 0.06 * cos((x - 32) * pi / 32), 0.04)
chin.rows(0, "#7c7a62 #dad7bd")
chin.grime(0.12, tint="#94937a")
eye = a.tile("eye", 24, 24).fill("#8d9b83 #7c8a74", noise=0.05)
eye.oval(11.5, 11.5, 11, 11, "#5b4f33")
eye.oval(11.5, 11.5, 10, 10, "#b9a26b", "#6d5c36")
for k in range(26):
    t = k * pi / 13
    eye.line([(11.5 + 5 * cos(t), 11.5 + 5 * sin(t)), (11.5 + 9 * cos(t), 11.5 + 9 * sin(t))], r.choice(["#c9b680", "#9b8550", "#8a7445"]))
eye.oval(11.5, 11.5, 7, 3.6, "#17130f", "#5b4a2a")
eye.rect(7, 6, 9, 7, "#f6efd9")
a.flat("mouth", "#8a5a54 #6d413e #4c2b2a", 0.07, 16)
pad = a.tile("pad", 12, 12).fill("#a9b096 #98a088", noise=0.04)
pad.oval(5.5, 5.5, 5, 5, "#b6bca3", "#7b866f")

# Eleven pockets. He has asked for more.
coat = a.tile("coat", 128, 64).fill("#784840 #6d4038 #613831 #54302b", lambda x, y: 1 + 0.06 * cos(x * pi / 8), 0.05)
for y in range(64):
    for x in range(128):
        if (x + y) % 4 == 0:
            coat.dot(x, y, mix(coat.im.getpixel((x, y))[:3], "#8a5a50", 0.4))
coat.grime(0.24, (7, 5), streak=True, tint="#38201d")
coat.creep("#94877a", 0.1, (8, 5), seed=6, where=lambda x, y: 0.14 * (y > 50))
for x in (0, 124):
    coat.cols(x, "#38201d #94665a #7e4d44 #4a2925")
coat.stitch_v(5, "#b39a72", 4, 2)
coat.stitch_v(122, "#b39a72", 4, 2)
coat.rows(60, "#4a2925 #94665a #6d4038 #38201d")
pocket = a.tile("pocket", 24, 20).fill("#7f4e45 #6d4038 #5a342e", noise=0.06)
pocket.rect(0, 0, 23, 5, "#855449")
pocket.rows(6, "#3f2521")
for q in (0, 23):
    pocket.cols(q, "#4a2925")
pocket.stitch(18, "#b39a72", 3, 2)
pocket.rect(11, 3, 13, 5, "#a8854a")
cord = a.tile("cord", 64, 56).fill("#6b6456 #60594c #534d42 #4a453b", lambda x, y: 0.92 + 0.16 * (x % 3 == 0), 0.06)
cord.grime(0.25, (5, 5), streak=True, tint="#322e27")
cord.creep("#8f8a7c", 0.16, (5, 5), seed=14, where=lambda x, y: 0.2 * exp(-(((y - 46) / 8) ** 2)))
cord.rect(20, 30, 33, 44, "#7d6a4c")
cord.speck(30, "#8f7b5a #6a5940", (20, 30, 33, 44))
for y in (30, 44):
    cord.stitch(y, "#c9b68c", 3, 2, 20, 34)
for x in (20, 33):
    cord.stitch_v(x, "#c9b68c", 3, 2, 30, 45)
tweed = a.tile("tweed", 48, 32)
for y in range(32):
    for x in range(48):
        c = "#5c5a4e" if ((x // 2 + y // 2) % 2) else "#6b6859"
        if x % 12 == 5 or y % 12 == 5:
            c = "#7d5a4a"
        tweed.dot(x, y, c, r.uniform(0.9, 1.06) * (1.06 - 0.2 * y / 32))
tweed.grime(0.2, tint="#38362e")
lining = a.tile("lining", 16, 16).fill("#3b2d27 #2a201c", noise=0.1)
strap = a.tile("strap", 32, 8).fill("#5c4636 #4a382b", noise=0.07)
strap.stitch(1, "#a08a62", 3, 2)
strap.stitch(6, "#a08a62", 3, 2)
brass = a.tile("brass", 20, 16).fill("#b8955a #a8854a #7d6136", lambda x, y: 1 + 0.12 * cos((x - 7) * pi / 10), 0.05)
brass.grime(0.2, tint="#54422a")
brass.scratch(6, "#d3b57e", (1, 3), 1)
glass = a.tile("glass", 16, 16).fill("#8fa39b #7a8f88 #667b75", noise=0.03)
glass.line([(3, 9), (9, 3)], "#cfdcd2")
glass.line([(4, 11), (12, 3)], "#aebfb6")

# The lightest thing on him. He sands it.
plank = a.tile("plank", 128, 20).fill("#c9b28a #bfa67d #b39a72", lambda x, y: 1 + 0.05 * sin(y * 1.1), 0.04)
for _ in range(80):
    x, y = r.randrange(128), r.randrange(20)
    plank.line([(x, y), (x + r.randint(8, 30), y + r.choice((0, 0, 1)))], r.choice(["#d6c19a", "#a58c64", "#cbb48c"]))
for x in (24, 86):
    plank.oval(x, 9 + (x > 50) * 3, 4, 2, "#96794f", "#83683f")
    plank.oval(x, 9 + (x > 50) * 3, 1, 1, "#6d5433")
for k in range(9):
    # One notch for every job he says he has done, and a crossed-out one.
    x = 104 + k * 2
    plank.line([(x, 5), (x, 12)], "#6d5433")
plank.line([(108, 13), (118, 4)], "#6d5433")
plank.rows(0, "#dcc9a3")
plank.rows(19, "#83683f")
rope = a.tile("rope", 16, 64)
for y in range(64):
    for x in range(16):
        k = 0.5 + 0.5 * sin((x + y) * pi / 4)
        rope.dot(x, y, mix("#bfa67d", "#826c49", k**1.4), r.uniform(0.88, 1.08))
wrap = a.tile("wrap", 32, 20).fill("#d8d2c0 #c8c1ad", noise=0.04)
for y in (3, 7, 11, 15):
    wrap.line([(0, y + 2), (16, y), (31, y + 2)], "#a39c88")
    wrap.line([(0, y + 3), (16, y + 1), (31, y + 3)], "#e6e1d1")
wrap.creep("#b9a184", 0.1, (4, 4), seed=9)
a.flat("paper", "#d9cfb4 #c3b795", 0.05).line([(1, 3), (6, 3)], "#6b5a48")
a.flat("steel", "#9aa3a3 #6e7777", 0.08)
a.flat("wax", "#d6ccb0 #b8ad90", 0.05)
a.save()
