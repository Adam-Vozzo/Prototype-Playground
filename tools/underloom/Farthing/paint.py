"""Farthing's atlas: Nib skin (run Nib/paint.py first), two shades darker, with a bit of blue lint they will not discuss."""

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "folk"))
from atlas import Atlas, rgb
from PIL import Image

a = Atlas(__file__, 41)
r = a.r
nib = Path(__file__).resolve().parent.parent / "Nib"
where = json.loads((nib / "tiles.json").read_text())
sheet = Image.open(nib / "Nib.png").convert("RGBA")


def take(name, crop=None, mean=None, k=1.0):
    """A Nib's own tile, brought to a colour of ours without losing what is drawn on it."""
    x, y, w, h = where[name]
    w, h = crop or (w, h)
    t = a.tile(name, w, h, clear=True)
    t.im.paste(sheet.crop((x, y, x + w, y + h)))
    if mean:
        px = [p for p in t.im.getdata() if p[3]]
        now = [sum(p[i] for p in px) / len(px) for i in range(3)]
        q = [m / max(1, n) for m, n in zip(rgb(mean), now)]
        t.im.putdata([(*(min(255, round(c * s)) for c, s in zip(p[:3], q)), p[3]) for p in t.im.getdata()])
    elif k != 1:
        t.shade(lambda x, y: k)
    return t


hat = take("thimble", mean="#6f6a62")
hat.grime(0.18, (6, 4), tint="#3f3b36")
hat.scratch(16, "#97918a #57524c", (2, 5), 0.6)
take("face", k=0.86)
take("hide", (32, 32), k=0.84)
for n in ("ear", "earin"):
    take(n, k=0.82)
take("foot", mean="#8a7664")
take("sole", (32, 32), k=0.8)
for n in ("limb", "joint"):
    take(n, k=0.84)
take("eye")
take("lid", k=0.7)
take("claw")
take("inside", (16, 16), k=0.7)
take("thread", (32, 16), k=0.85)
take("tassel", k=0.85)
lint = a.tile("card_lint", 16, 12, clear=True)
for _ in range(30):
    x, y = r.gauss(8, 3), r.gauss(7, 2.4)
    lint.line([(x, y), (x + r.randint(-4, 4), y + r.randint(-3, 2))], r.choice(["#5f7486", "#74899a", "#4c5f70"]))
a.save()
