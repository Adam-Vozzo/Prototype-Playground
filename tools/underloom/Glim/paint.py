"""Paint the Glim: a glass bead with a filament in it, a dark cap and a scrap of lace to steer by."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fauna_kit import Sheet, sin, tau

here = Path(__file__).resolve().parent
sheet = Sheet(83, 256)
t = sheet.tile("glass", 64, 48)  # u round, v from the nose back
t.fill("8f7648", "e3bf7c", "fff0c4", lambda u, v: 1.05 - 0.75 * v + 0.12 * sin(u * tau * 2), blotch=0.12, grain=0.04)
for x in range(64):  # the wire in it, coiled
    y = int(17 + 5 * sin(x / 64 * tau * 4))
    t.put(x, y, "fffbe6", 0.95)
    t.put(x, y + 1, "fff3c8", 0.7)
for k in range(4):
    t.rect(k * 16 + 7, 6, 1, 38, "b08b50", 0.35)
t = sheet.tile("cap", 32, 12)
t.fill("1c1a1c", "3a3432", "7a6a50", lambda u, v: 0.4 + 0.3 * sin(u * tau * 8), grain=0.08)
t = sheet.tile("eye", 8, 8)
t.fill("0a0a0c", "121014", "1c181c", None)
t.rect(2, 2, 2, 2, "fff4d6")
for x in range(8):
    for y in range(8):
        if (x - 3.5) ** 2 + (y - 3.5) ** 2 > 14:
            t.cut(x, y)
t = sheet.tile("lace", 40, 48)  # v from the root to the tips
t.fill("5a4a34", "a08a62", "d8c8a0", lambda u, v: 0.95 - 0.8 * v, blotch=0.15, grain=0.08)
for y in range(6, 48, 7):
    for x in range(3 + (y // 7 % 2) * 4, 40, 8):
        for dx in range(3):
            for dy in range(3):
                if (dx, dy) != (0, 0):
                    t.cut(x + dx, y + dy)
for x in range(40):
    for y in range(int(44 + 3 * abs(sin(x * 0.8))), 48):
        t.cut(x, y)
sheet.save(here, "Glim")
