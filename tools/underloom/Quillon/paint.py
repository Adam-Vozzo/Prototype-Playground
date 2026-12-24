"""Quillon Tace's atlas: bark, brass, glass, and a coat made of everything ever filed."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "folk"))
from atlas import Atlas, cos, mix, pi, sin

a = Atlas(__file__, 67)
r = a.r
INK = "#4a4038 #5b4f43 #3a322d"


def script(t, x0, y0, x1, y1, gap=3, ink=INK, blots=0.12):
    """Handwriting too small to read, with a crossed-out bit now and then."""
    for y in range(y0, y1, gap):
        x = x0 + r.randint(0, 2)
        stop = x1 - r.choice((0, 0, 1, 4, 9))
        while x < stop:
            k = r.randint(1, 5)
            for i in range(k):
                if x + i < stop:
                    t.dot(x + i, y - (r.random() < 0.3), r.choice(ink.split()))
            x += k + 1
        if r.random() < blots:
            t.line([(x0, y), (stop, y - 1)], "#8a4637")


def slips(name, w, h, lengths, seed_tone):
    """A course of pinned paper slips, each cut and aged on its own, with ragged lower ends."""
    t = a.tile(name, w, h, clear=True)
    x = 0
    k = 0
    while x < w:
        wide = min(r.randint(7, 11), w - x)
        if w - x - wide < 5:
            wide = w - x
        long = lengths[k % len(lengths)] + r.randint(-2, 2)
        c = r.choice(seed_tone.split())
        for j in range(min(h, long)):
            for i in range(wide):
                v = 1.02 - 0.16 * (i == wide - 1) - 0.08 * (i == 0) - 0.12 * max(0, 1 - j / 7) + 0.05 * (j > long - 3)
                t.dot(x + i, j, c, v * r.uniform(0.96, 1.03))
        # Some are full, some have a heading and a sum, some only ever said "see other".
        kind = r.random()
        if kind < 0.45:
            script(t, x + 1, 9 + k % 3, x + wide - 1, long - 4, 3, "#7d6f5a #6a5d4c", 0.03)
        elif kind < 0.8:
            script(t, x + 1, long - 11, x + wide - 1, long - 7, 3, "#5b4f43 #6a5d4c", 0)
            t.line([(x + 1, long - 5), (x + wide - 3, long - 5)], "#8a4637")
        t.dot(x + wide // 2, 3, "#2f2823")
        t.dot(x + wide // 2, 2, "#c9a961")
        if r.random() < 0.2:
            for dx, dy in ((0, 0), (1, 0), (0, 1), (1, 1), (-1, 0), (0, -1)):
                t.dot(x + wide // 2 + dx, long - 5 + dy, "#8c3f33")
        # A torn or clipped corner.
        for i in range(r.randint(0, 3)):
            for j in range(3 - i):
                yy, xx = long - 1 - j, (x + i if k % 2 else x + wide - 1 - i)
                if 0 <= yy < h:
                    t.im.putpixel((min(w - 1, xx), yy), (0, 0, 0, 0))
        x += wide
        k += 1
    t.grime(0.1, (5, 4), tint="#9a8560")
    return t


PAPER = "#e2d8bd #d6caa9 #c9ba96 #dbd1b8 #beab86 #d2c6ac #b9bba4 #c9b6a4"
slips("card_slips", 128, 34, (30, 24, 33, 27, 21, 31), PAPER)
slips("card_slips2", 96, 40, (38, 30, 35, 26, 39), PAPER + " #a9ab97 #ab9a7c")

bark = a.tile("bark", 24, 64).fill("#8b7a55 #7a6a4a #6d5d42", lambda x, y: 1 + 0.10 * cos(x * pi / 12) + 0.05 * cos(x * 2.1), 0.06)
bark.grime(0.24, (3, 5), streak=True, tint="#463d2c")
bark.scratch(40, "#a3916a #564a34 #98875f", (3, 9), 0.08)
bark.creep("#7f8c66", 0.12, (5, 8), seed=8)
for y in (0, 31, 62):
    bark.rows(y, "#4b402e #a8966e")
joint = a.flat("joint", "#3b3226 #2a241c", 0.12)
face = a.tile("face", 32, 40).fill("#a09066 #96865f #877753 #7a6b4a", lambda x, y: 1 + 0.12 * cos((x - 16) * pi / 32), 0.045)
face.grime(0.16, (4, 5), tint="#5b4d36")
for s in (-1, 1):
    face.line([(16 + s * 2, 12), (16 + s * 3, 26), (16 + s * 6, 34)], "#6b5c40")
    face.line([(16 + s * 13, 6), (16 + s * 10, 16), (16 + s * 11, 30)], "#b8a77c")
    for y in (29, 32, 35):
        face.line([(16 + s * 5, y), (16 + s * 11, y - 3)], "#6b5c40")
for y in (3, 6, 9):
    face.line([(8, y + 1), (16, y), (24, y + 1)], "#6b5c40")
eye = a.tile("eye", 16, 16).fill("#ddd2ac #c9bb8e", noise=0.04)
eye.oval(7.5, 7.5, 7, 7, "#e9e0bf", "#3a3024")
eye.oval(7.5, 7.5, 3.4, 3.4, "#7d6a3e")
eye.oval(7.5, 7.5, 2.4, 2.4, "#1c1712")
eye.rect(6, 5, 7, 6, "#fff8e2")
glass = a.tile("glass", 16, 16).fill("#a9bdb4 #8fa79f #7c948e", noise=0.03)
glass.line([(3, 9), (9, 3)], "#dfeae0")
glass.line([(4, 11), (12, 3)], "#c7d8cd")
glass.oval(7.5, 7.5, 7.4, 7.4, None, "#5d5138")
amber = a.tile("amber", 16, 16).fill("#c29a55 #a47e41 #8a6732", noise=0.03)
amber.line([(3, 9), (9, 3)], "#ecd39a")
amber.oval(7.5, 7.5, 7.4, 7.4, None, "#4b3c25")
brass = a.tile("brass", 16, 16).fill("#b5a067 #97834f #75643c", noise=0.06)
brass.grime(0.2)
brass.scratch(8, "#d9c68d", (1, 4), 1)

ledger = a.tile("ledger", 48, 32).fill("#e2d8bb #d6caa8", noise=0.03)
ledger.cols(23, "#a89772 #8d7c59 #bfb08a")
script(ledger, 3, 5, 21, 29)
script(ledger, 27, 5, 45, 19)
for x in (26, 31, 36, 41):
    ledger.line([(x, 21), (x, 29)], "#a14f3e")
ledger.line([(26, 21), (45, 21)], "#a14f3e")
cover = a.tile("cover", 32, 32).fill("#4d5f58 #42524c #37443f", noise=0.07)
cover.grime(0.22, tint="#262e2a")
cover.line([(2, 2), (29, 2), (29, 29), (2, 29), (2, 2)], "#a7935a")
cover.oval(15.5, 15.5, 6, 6, None, "#a7935a")
cover.oval(15.5, 15.5, 2, 2, "#a7935a")
scroll = a.tile("scroll", 24, 96).fill("#d9cdab #e2d8bb #d5c8a5 #c9ba93", lambda x, y: 1 - 0.1 * (x in (0, 23)), 0.03)
script(scroll, 3, 4, 21, 94)
for y in (22, 51, 77):
    scroll.oval(18, y, 2.4, 2.4, "#8c3f33", "#6b2f27")
quill = a.tile("card_quill", 12, 40, clear=True)
for y in range(40):
    half = 5.4 * sin(min(1, (y + 1) / 30) * pi * 0.62) if y < 30 else 0
    for x in range(12):
        d = x - 5.5
        if abs(d) <= half and not (y % 9 == 7 and d > 1.5):
            quill.dot(x, y, mix("#cfc7ae", "#6e6a5d", 0.5 + 0.5 * sin((y - abs(d)) * 0.9)), r.uniform(0.9, 1.06))
    quill.dot(5, y, "#efe8cf")
    quill.dot(6, y, "#7b7462")
quill.dot(5, 39, "#1a1614")
quill.dot(5, 38, "#1a1614")
cloth = a.tile("cloth", 16, 16).fill("#a7b3a2 #8f9c8d", noise=0.06)
cloth.stitch(13, "#5f6b60", 3, 2)
lining = a.tile("lining", 16, 32).fill("#3e3229 #2f2620 #221c18", noise=0.1)
satchel = a.tile("satchel", 32, 24).fill("#6f523a #5c4330 #4a3627", noise=0.07)
satchel.grime(0.22, tint="#33261c")
satchel.rows(10, "#33261c #8f6d4c")
satchel.stitch(13, "#b89a6d", 3, 2)
satchel.rect(14, 8, 17, 14, "#a7935a")
ink = a.tile("ink", 12, 16).fill("#32403f #1d2626 #141a1a", noise=0.06)
ink.cols(2, "#61777a")
wool = a.tile("wool", 24, 12).fill("#7d4438 #6b382f", lambda x, y: 0.9 + 0.2 * ((x + y) % 3 == 0), 0.05)
a.save()
