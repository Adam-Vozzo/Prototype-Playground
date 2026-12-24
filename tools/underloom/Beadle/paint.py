"""The Beadle's atlas. Hob is the same model, older: his paint.py calls `beadle()` with other colours."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "folk"))
from atlas import Atlas, cos, mix, pi, sin

DUTY = {
    "bronze": "#8d8560 #736d4f #5e5a43 #504d3b #46453a",
    "shine": "#aaa27d #979072 #c2ba97",
    "green": "#5d7568",
    "scale": "#33352b",
    "coat": "#453b39 #3c3332 #373030 #312a2b #2a2425",
    "nap": "#574945 #4a3f3d #2b2526",
    "braid": "#51442f #978661 #b3a37a #766746 #3b3024",
    "cape": "#574040 #4d3739 #433034 #3a2a2f",
    "plate": "#8b897a #757364 #636154 #55534a",
    "rust": "#7a4a33",
    "glove": "#ded3b7 #d3c6a8 #c2b493 #a49676",
    "wrap": "#b3a482 #9c8c6c #7f7056",
    "wood": "#8a7053 #7a6148 #66503c",
    "mud": "#6d604b",
}


def bell_back(a, c, tile):
    """The cracked quarter: one picture cut in two, so the loose shard fits its own hole."""
    whole = tile
    w, h = whole.w, whole.h
    edge_l = [(29, h), (26, 74), (31, 64), (27, 52), (33, 43), (30, 32), (36, 21)]
    edge_r = [(36, 21), (41, 30), (38, 38), (46, 46), (43, 57), (51, 65), (48, 76), (53, h)]
    mask = a.tile("tmp", w, h, clear=True)
    a.tiles.remove(mask)
    mask.poly(edge_l + edge_r, "#ffffff")
    hole = a.tile("back", w, h)
    shard = a.tile("shard", 28, 67, clear=True)
    hole.im.paste(whole.im, (0, 0))
    for y in range(h):
        for x in range(w):
            if mask.im.getpixel((x, y))[3]:
                hole.im.putpixel((x, y), (0, 0, 0, 0))
                left = x == 0 or not mask.im.getpixel((x - 1, y))[3]
                if x - 25 in range(28) and y >= 21 and not left:
                    shard.im.putpixel((x - 25, y - 21), whole.im.getpixel((x, y)))
    # Broken metal is brighter than old metal. It frames the weak spot from across a yard.
    for t, dx, dy in ((hole, 0, 0), (shard, 25, 21)):
        for y in range(t.h):
            for x in range(t.w):
                if not t.im.getpixel((x, y))[3]:
                    continue
                near = [(x + i, y + j) for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1)) if 0 <= x + i < t.w and 0 <= y + j < t.h]
                if any(not t.im.getpixel(q)[3] for q in near):
                    t.dot(x, y, a.r.choice(["#d6cba6", "#c0b48e", "#a59a78"]))
    # Hairlines run on past the hole.
    for pts in ([(36, 21), (38, 13), (35, 8), (37, 2)], [(27, 52), (19, 47), (15, 38)], [(51, 65), (58, 60), (61, 51), (68, 48)]):
        hole.line(pts, "#23221d")
        hole.line([(x + 1, y) for x, y in pts], "#a3966a")


def beadle(a, c, retired=False):
    r = a.r

    def bell(t, seed, slots=True):
        t.fill(c["bronze"], lambda x, y: 1 + 0.05 * cos(x * 0.7) + 0.05 * sin(x * 0.19 + y * 0.05), 0.045)
        t.grime(0.34, (5, 5), streak=True, tint=c["scale"], seed=seed)
        t.creep(c["green"], 0.36, (8, 4), seed=seed + 9, where=lambda x, y: 0.14 * (y / t.h) - 0.1 * (22 < y < 38) + 0.1 * (y < 11))
        t.scratch(64, c["shine"], (1, 4), 0.4)
        t.scratch(34, c["scale"], (3, 13), 0.1)
        # Cast mouldings, then a line of founder's letters nobody can read.
        for y in (15, 41, 45, 72):
            t.rows(y, c["scale"] + " " + c["shine"].split()[1])
        x = 2
        while x < t.w - 5:
            for _ in range(3):
                p, q = r.randint(0, 3), r.randint(23, 36)
                t.line([(x + p, q), (x + r.randint(0, 3), min(37, q + r.randint(3, 9)))], c["scale"])
                t.dot(x + p + 1, q, c["shine"].split()[0])
            x += r.choice((6, 7, 7, 10))
        t.rows(t.h - 4, " ".join(c["shine"].split()[i] for i in (1, 0, 2)) + " " + c["scale"])
        for x in range(t.w):
            if r.random() < 0.22:
                t.dot(x, t.h - 4 + r.randint(0, 2), c["scale"])
        return t

    bell(a.tile("bell", 96, 88), 1)
    whole = bell(a.tile("whole", 72, 88), 3)
    if retired:
        whole.name = "back"
        # A long zigzag of darning wool, holding the split shut.
        path = [(34, 87), (38, 76), (33, 66), (37, 54), (34, 43), (38, 33), (35, 24), (37, 11), (35, 4)]
        whole.line(path, "#1d1a17", 3)
        whole.line([(x - 2, y) for x, y in path], "#cbbd8f")
        for i, y in enumerate(range(6, 86, 6)):
            x = 36 + (2 if i % 2 else -2)
            whole.line([(x - 7, y + 2), (x + 6, y - 2)], "#3a2620", 2)
            whole.line([(x - 7, y + 1), (x + 6, y - 3)], "#a87652")
            whole.dot(x - 7, y + 1, "#d9b18a")
            whole.rect(x - 9, y + 1, x - 8, y + 2, "#1d1a17")
            whole.rect(x + 7, y - 4, x + 8, y - 3, "#1d1a17")
    else:
        a.tiles.remove(whole)
        bell_back(a, c, whole)

    lining = a.tile("lining", 32, 40).fill("#4a463a #2b2925 #1c1b19", noise=0.1)
    lining.grime(0.4, (4, 3), streak=True)
    # A felt-wrapped clapper. A Beadle is a muffled bell that goes about muffling others.
    felt = a.tile("felt", 32, 40).fill("#b7a786 #d5c7a4 #e2d6b6 #c9b995 #9d8c6b", lambda x, y: 1 + 0.06 * cos(x * 1.6), 0.07)
    felt.grime(0.2)
    for y in (9, 20, 31):
        felt.rows(y, "#6e5a43 #a08a64")
    felt.stitch_v(15, "#6b4a3b", 4, 2)

    plate = a.tile("alms", 48, 24).fill("#55534a #6d6b5e #5a584d #45443c", noise=0.06)
    plate.grime(0.3, tint=c["rust"])
    plate.rows(0, "#a29f8b #7d7b6c")
    plate.rows(22, "#393832 #2a2925")
    plate.cols(0, "#8f8c7a")
    plate.cols(47, "#2f2e29")
    for x in (4, 23, 43):
        for y in (4, 19):
            plate.rect(x - 1, y - 1, x + 1, y + 1, "#2d2c27")
            plate.rect(x - 1, y - 1, x, y, "#aaa690")
            plate.line([(x, y + 2), (x, min(23, y + 4 + r.randint(0, 5)))], c["rust"])
    plate.rect(6, 9, 41, 15, "#090808")
    plate.line([(6, 16), (41, 16)], "#96927c")

    coat = a.tile("coat", 64, 80).fill(c["coat"], lambda x, y: 1 + 0.10 * cos(x * pi / 8) + 0.05 * cos(x * 1.7), 0.07)
    coat.grime(0.26, (4, 4), streak=True, tint="#211d1e")
    coat.speck(260, "#554845 #61524c #2b2425")
    for x in (0, 31):
        coat.cols(x, "#211c1d")
        coat.stitch_v(x + 2, "#6d5d50", 4, 2)
    # The hem has been through a great many puddles.
    coat.creep(c["mud"], 0.18, (9, 9), seed=31, where=lambda x, y: 0.75 * max(0, (y - 54) / 26))
    coat.rows(74, c["braid"])
    if retired:
        for x, y, w, h, q in ((8, 14, 11, 10, "#6b5a4c"), (42, 34, 13, 12, "#4f5a52"), (20, 48, 9, 9, "#75604a")):
            coat.rect(x, y, x + w, y + h, q)
            coat.speck(30, "#8b7a62 #51463c", (x, y, x + w, y + h))
            coat.stitch(y, "#c7b68c", 3, 2, x, x + w)
            coat.stitch(y + h, "#c7b68c", 3, 2, x, x + w)
            coat.stitch_v(x, "#c7b68c", 3, 2, y, y + h)
            coat.stitch_v(x + w, "#c7b68c", 3, 2, y, y + h)

    cape = a.tile("cape", 48, 32).fill(c["cape"], lambda x, y: 1 + 0.12 * cos(x * pi / 6) + 0.05 * cos(x * 1.9), 0.07)
    cape.grime(0.25, streak=True, tint="#231a1e")
    cape.speck(110, "#6d5150 #2f2328")
    cape.rows(23, c["braid"])
    cape.rag(5, tooth=4)

    tin = a.tile("tin", 48, 32).fill(c["plate"], lambda x, y: 1 + 0.16 * cos((x - 18) * pi / 48), 0.05)
    tin.grime(0.32, (5, 4), streak=True, tint=c["rust"])
    tin.scratch(24, "#b1ae9c #45443c", (2, 8), 1.2)
    # Old notices, painted over but still there.
    for y in range(9, 24, 3):
        x = 8
        while x < 40:
            k = r.randint(2, 7)
            tin.line([(x, y), (min(40, x + k), y)], "#4a483e" if r.random() < 0.8 else "#6b3a2e")
            x += k + 2
    tin.rows(0, "#c0bca6 #97947f")
    tin.rows(29, "#3f3e36 #2a2925 #201f1c")
    for x in (3, 44):
        for y in (4, 26):
            tin.rect(x - 1, y - 1, x, y, "#c3bfa8")
            tin.dot(x + 1, y + 1, "#25241f")

    sleeve = a.tile("sleeve", 32, 40).fill(c["coat"], lambda x, y: 1 + 0.14 * cos(x * pi / 16) + 0.09 * cos(y * 0.9 + x * 0.3), 0.07)
    sleeve.grime(0.24, tint="#211d1e")
    sleeve.rows(33, c["braid"])
    wrap = a.tile("wrap", 24, 40).fill(c["wrap"], noise=0.05)
    for y in range(-8, 44, 5):
        wrap.line([(0, y + 6), (23, y)], "#6a5a43")
        wrap.line([(0, y + 7), (23, y + 1)], "#cbbd98")
    wrap.grime(0.3, (3, 4), tint="#5a4a38")

    glove = a.tile("glove", 32, 32).fill(c["glove"], lambda x, y: 1 + 0.07 * cos(x * pi / 8), 0.035)
    for x in (8, 16, 24):
        glove.line([(x, 0), (x, 15)], "#8b7c60")
        glove.line([(x + 1, 0), (x + 1, 14)], "#ece3c9")
    glove.creep("#7d6f58", 0.14, (6, 6), seed=44, where=lambda x, y: 0.5 * max(0, (y - 18) / 14))
    glove.grime(0.14, (4, 4))

    trouser = a.tile("trouser", 16, 32).fill("#38312f #2d2726 #252021", lambda x, y: 1 + 0.12 * cos(x * pi / 8), 0.08)
    trouser.creep(c["mud"], 0.2, (5, 7), seed=12, where=lambda x, y: 0.3 * y / 32)
    clog = a.tile("clog", 32, 24).fill("#5a4636 #493829 #392b21 #2a211b", lambda x, y: 1 + 0.1 * cos(x * 0.8 + y * 0.2), 0.07)
    clog.scratch(26, "#75593f #2b2018", (1, 4), 2)
    clog.rows(17, "#8d8872 #6a675a #45443c #2c2b27 #211f1c #1b1917 #151413")
    for x in range(2, 32, 5):
        clog.dot(x, 18, "#2a2925")
    sole = a.tile("sole", 24, 24).fill("#8a7053 #765d45 #8a7053", noise=0.08)
    sole.scratch(30, "#5a4634 #a0835f", (3, 9), 0.2)
    sole.oval(11.5, 11.5, 10.5, 11, None, "#4a4942")
    for x, y in ((8, 5), (15, 5), (6, 10), (17, 10), (8, 19), (15, 19)):
        sole.rect(x, y, x + 1, y + 1, "#c4c0aa")
    wood = a.tile("wood", 32, 48).fill(c["wood"], lambda x, y: 1 + 0.1 * cos(x * 1.7 + 0.8 * sin(y * 0.13)), 0.07)
    wood.scratch(60, "#8b6c4e #3b2b20 #402f23", (4, 16), 0.05)
    wood.grime(0.25, (4, 3), streak=True)
    end = a.tile("splint", 32, 16, clear=True).fill("#b08a62 #8d6a49 #6a4f38", noise=0.1)
    end.scratch(40, "#d0aa7c #5a422f", (3, 12), 0.1)
    end.rag(11, tooth=3)
    iron = a.tile("iron", 32, 16).fill("#66645a #504e46 #3b3a34 #2c2b27", noise=0.07)
    iron.grime(0.3, tint=c["rust"])
    iron.speck(20, "#8f8c7c #6b4433")
    brass = a.tile("brass", 32, 32).fill("#a99762 #8d7b4c #75653f #5a4e33", lambda x, y: 1 + 0.12 * cos(x * pi / 16), 0.06)
    brass.grime(0.3, tint="#41412f")
    brass.creep(c["green"], 0.2, (5, 5), seed=61)
    brass.scratch(16, "#d3c085", (1, 6), 1)
    brass.rows(0, "#cbb97f")
    brass.rows(28, "#d6c58c #8b7a4c #4b4230 #2f2a20")
    a.flat("soot", "#1b1918 #100f0f", 0.2)
    a.flat("dark", "#161314 #0d0b0c", 0.15)

    sally = a.tile("sally", 16, 48)
    for y in range(48):
        k = "#8b4337" if (y + 3) // 8 % 3 == 0 else "#cfc19f" if (y + 3) // 8 % 3 == 1 else "#5a6660"
        for x in range(16):
            sally.dot(x, y, mix(k, "#2c2620", 0.14 * (x + 2 * y) % 3 * 0.35), r.uniform(0.8, 1.12))
    sally.grime(0.25)
    rope = a.tile("rope", 8, 32)
    for y in range(32):
        for x in range(8):
            rope.dot(x, y, mix("#b39d74", "#5c4a35", 0.5 + 0.5 * sin((x + y) * pi / 2.5)), r.uniform(0.9, 1.05))
    button = a.tile("button", 12, 12).fill("#8f7f55 #6d5f3e", noise=0.06)
    button.oval(5.5, 5.5, 5, 5, "#a08e5c", "#3d3524")
    button.oval(5.5, 5.5, 2.6, 2.6, "#7b6b45")
    button.line([(3, 3), (5, 2)], "#e0d19b")
    neck = a.tile("neck", 24, 24).fill("#3a3130 #241f20", noise=0.1)
    neck.scratch(26, "#57483f #1a1617", (3, 9), 0.1)
    if not retired:
        threat = a.tile("glow_threat", 32, 8).fill("#7e1d12 #e4532d #ffb46a #e4532d #7e1d12", noise=0.05)
        threat.shade(lambda x, y: 0.75 + 0.25 * sin(x * pi / 31))
    return a


if __name__ == "__main__":
    beadle(Atlas(__file__, 11), DUTY).save()
