"""Paint the Nib: a bone thimble gone green in the dents, sickly pink hide, felt ears. Run with CPython and Pillow."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fauna_kit import Sheet, clamp, sin, tau

here = Path(__file__).resolve().parent
sheet = Sheet(11)
ink = "2a2228"

# The thimble, once round: rows of dents staggered like bricks, a turned bead, an engraved running stitch and a rolled lip.
t = sheet.tile("thimble", 128, 64)
t.fill("6d6557", "b3a88d", "e0d6b8", lambda u, v: 0.62 + 0.12 * sin(u * tau * 2 + 0.7) - 0.18 * max(0, v - 0.7), blotch=0.26, streak=0.14)
for r in range(5):
    for i in range(16):
        x, y = i * 8 + (r % 2) * 4 + 1, 3 + r * 8
        if (r, i) in ((1, 5), (3, 11)):
            continue
        # A round dent: shade under its upper edge, light caught on the lower one.
        t.rect(x + 1, y, 3, 1, "5f554c")
        t.rect(x, y + 1, 5, 2, "857a66")
        t.rect(x, y + 1, 1, 2, "655b50")
        t.rect(x + 1, y + 3, 3, 1, "ada186")
        t.rect(x + 1, y + 4, 3, 1, "f4ecd0")
        t.put(x + 4, y + 3, "efe6ca")
        if t.rand.random() < 0.35:
            t.put(x + 1 + t.rand.randrange(3), y + 2, "6a8a78")
for y, c in ((46, "6b5f50"), (47, "e9dfc2"), (48, "cbbd9d"), (49, "5b5047"), (58, "7a6d5a"), (59, "f0e6c8"), (60, "d9cdaa"), (61, "b3a585"), (62, "7d705d"), (63, "4c4240")):
    t.rect(0, y, 128, 1, c, 0.85)
for i in range(16):
    t.line([(i * 8 + 1, 55), (i * 8 + 5, 52)], "5d5147")
    t.line([(i * 8 + 1, 56), (i * 8 + 5, 53)], "ebe1c4")
for x, y, a, b in ((30, 47, 9, 10), (92, 58, 12, 6), (70, 20, 5, 12), (118, 44, 7, 7)):
    t.smudge(x, y, a, b, "5f8573", 0.42)
t.flecks(30, ["8a7d68", "f3ebd2", "6d8d79"], 5, 0.5)
# A crack someone has mended with four stitches.
t.line([(46, 0), (48, 9), (45, 16), (49, 25), (47, 34)], "3f3638")
for k in range(4):
    t.line([(43, 7 + k * 7), (51, 5 + k * 7)], "7a3b36")

# Front of the body. The eyes are modelled; this is the worry around them.
t = sheet.tile("face", 64, 64)
t.fill("7d6469", "c9b3a8", "ecdccb", lambda u, v: 0.74 - 0.5 * abs(u - 0.5) ** 1.4 - 0.34 * clamp((v - 0.62) / 0.38), blotch=0.12, grain=0.035)
for s in (-1, 1):
    x = 32 + s * 13
    t.smudge(x, 26, 12, 11, "8b6a77", 0.6)
    t.smudge(x + s * 2, 36, 8, 5, "9c6d74", 0.55)
    t.line([(x - s * 7, 14), (x - s * 1, 12), (x + s * 7, 15)], "6d5058")
    for k in range(3):
        t.put(32 + s * (6 + k * 3), 42 + (k % 2) * 2, "7c5c60")
t.poly([(29, 34), (34, 34), (32, 37), (31, 37)], "6b3f47")
t.rect(30, 34, 2, 1, "b47c7c")
t.line([(31, 38), (31, 40)], "7a5558")
t.line([(26, 43), (28, 41), (30, 42), (31, 41), (33, 42), (35, 41), (37, 43)], "4b3037")
t.line([(28, 44), (35, 44)], "f0dfcc")
t.smudge(32, 56, 16, 6, "f0e2cf", 0.45)
t.flecks(26, ["9d8383", "ead9c8"], 2, 0.6)

t = sheet.tile("hide", 64, 64)
t.fill("6f585f", "b9a29a", "dfcdbd", lambda u, v: 0.62 - 0.3 * v, blotch=0.24)
for k in range(26):
    x, y = t.rand.randrange(62), t.rand.randrange(4, 60)
    t.line([(x, y), (x + 1, y + 2)], "8d767a")
t.smudge(40, 20, 9, 6, "9b7f88", 0.4)

# Felt. Outside grey-mauve with a stitched hem; inside the pink that says it is alive.
t = sheet.tile("ear", 32, 64)
t.fill("4d434f", "80727c", "a99b9d", lambda u, v: 0.66 - 0.4 * v, blotch=0.22, grain=0.12)
t.edges("3b323c", 0.6, 2)
for k in range(11):
    t.rect(3, 3 + k * 6, 1, 3, "c9bba9")
    t.rect(28, 5 + k * 6, 1, 3, "c9bba9")
t.flecks(40, ["b7aaa9", "5b4f5b"], 3, 0.5)
t.fray(5, "bottom")
t = sheet.tile("earin", 32, 64)
t.fill("62474f", "a5868a", "cdb3aa", lambda u, v: 0.7 - 0.55 * v - 0.5 * abs(u - 0.5), blotch=0.16)
t.edges("4d434f", 0.8, 3)
for x in (11, 16, 21):
    t.line([(16, 2), (x, 30), (x + (x - 16) // 2, 54)], "866068")
t.fray(5, "bottom")

# Foot from above: heel at the top of the tile, toes at the bottom.
t = sheet.tile("foot", 32, 64)
t.fill("7a5f64", "cbb5a6", "f0e2cf", lambda u, v: 0.42 + 0.4 * v - 0.35 * abs(u - 0.5), blotch=0.16)
for y in (14, 20):
    t.line([(3, y), (15, y + 3), (28, y)], "8a6e70")
for x in (11, 20):
    t.line([(x, 42), (x, 63)], "5d464e", 1)
    t.line([(x + 1, 44), (x + 1, 63)], "a58b84", 1)
t.smudge(16, 34, 9, 6, "b58a86", 0.5)
t.flecks(20, ["9d8383", "e9d9c6"], 2, 0.6)
t = sheet.tile("sole", 32, 64)
t.fill("5a444c", "95797b", "b89b95", lambda u, v: 0.5, blotch=0.25)
t.smudge(16, 48, 11, 9, "b0777a", 0.6)
t.smudge(16, 10, 9, 7, "b0777a", 0.5)

t = sheet.tile("limb", 32, 32)
t.fill("6d555b", "bfa79c", "e3d2c1", lambda u, v: 0.62 - 0.35 * v + 0.12 * sin(u * tau), blotch=0.2)
t.flecks(14, ["8d767a", "ecdcca"], 3, 0.6)
# Joints: tarred leather with a turn of thread.
t = sheet.tile("joint", 32, 32)
t.fill("191519", "33292f", "4f424a", lambda u, v: 0.45 + 0.2 * sin(u * tau), blotch=0.3)
for y in (6, 9, 22, 25):
    t.line([(0, y), (31, y - 1)], "a5967c")
    t.line([(0, y + 1), (31, y)], "191519")

t = sheet.tile("eye", 32, 32)
t.fill("120d12", "1e161d", "35262f", lambda u, v: 0.3 + 0.8 * max(0, v - 0.55), blotch=0.08, grain=0.03)
t.line([(8, 27), (13, 29), (19, 29), (24, 27)], "6b4d56")
t.rect(9, 7, 6, 5, "f4ecd8")
t.rect(10, 6, 4, 7, "f4ecd8")
t.rect(20, 19, 3, 2, "a08d8c")
t = sheet.tile("lid", 32, 32)
t.fill("7a5c64", "b0918e", "d4b9ad", lambda u, v: 0.6 - 0.45 * v, blotch=0.14)
t.line([(0, 30), (31, 30)], "3d2a33", 2)
t.line([(3, 20), (15, 17), (28, 20)], "8b6a72")

# A knotted warp end for a tail.
t = sheet.tile("thread", 32, 32)
t.fill("8a7a5f", "c7b792", "ebdfbd", lambda u, v: 0.5 + 0.35 * sin(u * tau * 5 + v * 9), blotch=0.1)
t = sheet.tile("tassel", 32, 32)
t.fill("7c6c55", "bdac88", "e6d9b5", lambda u, v: 0.62 + 0.4 * sin(u * tau * 8), blotch=0.1)
t.rect(0, 2, 32, 2, "7a3b36")
t.fray(16, "bottom", 1)
t = sheet.tile("inside", 32, 32)
t.fill("1c171a", "3b3230", "6b5e4d", lambda u, v: 0.55 * v, blotch=0.2)
t = sheet.tile("claw", 16, 32)
t.fill("2c2126", "57474a", "9c8a7c", lambda u, v: 0.7 - 0.6 * v, blotch=0.1)
sheet.save(here, "Nib")
