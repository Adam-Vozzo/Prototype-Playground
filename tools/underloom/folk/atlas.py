"""A small paint box: draw named tiles texel by texel, then pack them into one 256 px atlas.

Everything is drawn at native resolution with hard edges. No resizing, no blur. `save()` writes <Name>.png
and palette.json (tile name -> x, y, w, h) next to the character's paint.py.
"""

import json
from math import cos, exp, pi, sin
from pathlib import Path
from random import Random

from PIL import Image, ImageDraw

SIZE = 256


def rgb(c):
    if isinstance(c, str):
        c = c.strip("#")
        return tuple(int(c[i : i + 2], 16) for i in (0, 2, 4))
    return tuple(c[:3])


def mix(a, b, t):
    a, b = rgb(a), rgb(b)
    return tuple(a[i] * (1 - t) + b[i] * t for i in range(3))


def ramp(colors, t):
    """Colour at t (0..1) along a space-separated list."""
    c = colors.split()
    if len(c) == 1:
        return rgb(c[0])
    t = max(0, min(0.9999, t)) * (len(c) - 1)
    return mix(c[int(t)], c[int(t) + 1], t % 1)


class Noise:
    """Tileable value noise."""

    def __init__(self, seed):
        self.seed = seed
        self.known = {}

    def cell(self, x, y, sx, sy, k):
        key = (x % sx, y % sy, k)
        if key not in self.known:
            self.known[key] = Random(key[0] * 7919 + key[1] * 104729 + k * 31 + self.seed * 1009).random()
        return self.known[key]

    def __call__(self, u, v, sx, sy, k=0):
        x, y = u * sx, v * sy
        i, j = int(x // 1), int(y // 1)
        f, g = x - i, y - j
        f, g = f * f * (3 - 2 * f), g * g * (3 - 2 * g)

        def at(a, b):
            return self.cell(a, b, sx, sy, k)

        return (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - g) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * g


class Tile:
    def __init__(self, atlas, name, w, h, clear=False):
        self.atlas, self.name, self.w, self.h = atlas, name, w, h
        self.r = atlas.r
        self.im = Image.new("RGBA", (w, h), (0, 0, 0, 0) if clear else (30, 26, 24, 255))
        self.d = ImageDraw.Draw(self.im)

    # ---- ground

    def fill(self, colors, light=None, noise=0.05, steps=20):
        """Vertical colour ramp, shaped by light(x, y), with stepped brightness so it looks brushed, not computed."""
        for y in range(self.h):
            base = ramp(colors, y / max(1, self.h - 1))
            for x in range(self.w):
                k = (light(x, y) if light else 1) * self.r.uniform(1 - noise, 1 + noise)
                self.dot(x, y, base, round(k * steps) / steps)
        return self

    def grime(self, amount=0.3, scale=(4, 4), streak=False, tint=None, seed=0):
        """Stains: broad blotches plus fine ones. streak = pulled downwards, as rain does it."""
        n = self.atlas.noise
        sx, sy = scale
        for y in range(self.h):
            for x in range(self.w):
                p = self.im.getpixel((x, y))
                if not p[3]:
                    continue
                u, v = x / self.w, y / self.h
                k = 0.55 * n(u, v, sx, max(1, sy // (3 if streak else 1)), seed)
                k += 0.45 * n(u, v, sx * 4, sy * (1 if streak else 4), seed + 1)
                k = (k - 0.5) * 2 * amount
                c = tuple(max(0, min(255, q * (1 + k))) for q in p[:3])
                if tint and k < 0:
                    c = mix(c, tint, min(0.6, -k * 1.4))
                self.im.putpixel((x, y), (*(round(q) for q in c), p[3]))
        return self

    def creep(self, color, amount=0.5, scale=(7, 7), seed=5, where=None):
        """Patches of another colour with ragged edges: verdigris, moss, rust, damp."""
        n = self.atlas.noise
        for y in range(self.h):
            for x in range(self.w):
                p = self.im.getpixel((x, y))
                if not p[3]:
                    continue
                u, v = x / self.w, y / self.h
                k = 0.6 * n(u, v, *scale, seed) + 0.3 * n(u, v, scale[0] * 3, scale[1] * 3, seed + 1)
                k += 0.1 * self.r.random() + (where(x, y) if where else 0) + amount - 0.5
                if k > 0.52:
                    c = mix(p[:3], color, min(0.85, (k - 0.52) * 5 + 0.25))
                    self.dot(x, y, c, self.r.uniform(0.92, 1.08), p[3])
        return self

    def scratch(self, n, colors, length=(1, 5), slant=0.3, area=None):
        x0, y0, x1, y1 = area or (0, 0, self.w, self.h)
        for _ in range(n):
            x, y = self.r.randrange(x0, x1), self.r.randrange(y0, y1)
            k = self.r.randint(*length)
            self.line([(x, y), (x + round(k * slant * self.r.uniform(-1, 1)), y + k)], self.r.choice(colors.split()))
        return self

    def speck(self, n, colors, area=None):
        x0, y0, x1, y1 = area or (0, 0, self.w, self.h)
        for _ in range(n):
            x, y = self.r.randrange(x0, x1), self.r.randrange(y0, y1)
            if self.im.getpixel((x, y))[3]:
                self.d.point((x, y), rgb(self.r.choice(colors.split())))
        return self

    # ---- marks

    def dot(self, x, y, c, k=1.0, a=255):
        if 0 <= x < self.w and 0 <= y < self.h:
            self.im.putpixel((int(x), int(y)), (*(max(0, min(255, round(q * k))) for q in rgb(c)), a))

    def ink(self, c):
        return (*(round(q) for q in rgb(c)), 255)

    def line(self, pts, c, w=1):
        self.d.line([tuple(p) for p in pts], fill=self.ink(c), width=w)
        return self

    def poly(self, pts, c, edge=None):
        self.d.polygon([tuple(p) for p in pts], fill=self.ink(c), outline=self.ink(edge) if edge else None)
        return self

    def rect(self, x0, y0, x1, y1, c):
        self.d.rectangle((x0, y0, x1, y1), fill=self.ink(c))
        return self

    def oval(self, x, y, rx, ry, c, edge=None):
        self.d.ellipse((x - rx, y - ry, x + rx, y + ry), fill=self.ink(c) if c else None, outline=self.ink(edge) if edge else None)
        return self

    def rows(self, y, colors):
        """One full-width line per colour, downwards from y: piping, hems, rims."""
        for i, c in enumerate(colors.split()):
            self.line([(0, y + i), (self.w - 1, y + i)], c)
        return self

    def cols(self, x, colors):
        for i, c in enumerate(colors.split()):
            self.line([(x + i, 0), (x + i, self.h - 1)], c)
        return self

    def stitch(self, y, c, step=5, on=3, x0=0, x1=None):
        x1 = x1 or self.w
        for x in range(x0, x1, step):
            self.line([(x, y), (min(x + on - 1, x1 - 1), y)], c)
        return self

    def stitch_v(self, x, c, step=5, on=3, y0=0, y1=None):
        y1 = y1 or self.h
        for y in range(y0, y1, step):
            self.line([(x, y), (x, min(y + on - 1, y1 - 1))], c)
        return self

    def rag(self, depth, bottom=True, tooth=3):
        """Fray an edge: cut the last few rows into uneven threads."""
        cut = 0
        for x in range(self.w):
            if x % self.r.randint(1, tooth) == 0:
                cut = self.r.randint(0, depth)
            for i in range(cut):
                self.im.putpixel((x, self.h - 1 - i if bottom else i), (0, 0, 0, 0))
        return self

    def shade(self, fn):
        """Multiply by fn(x, y)."""
        for y in range(self.h):
            for x in range(self.w):
                p = self.im.getpixel((x, y))
                if p[3]:
                    k = fn(x, y)
                    self.im.putpixel((x, y), (*(max(0, min(255, round(q * k))) for q in p[:3]), p[3]))
        return self

    def paste(self, other, x, y):
        self.im.alpha_composite(other.im, (x, y))
        return self


class Atlas:
    def __init__(self, filename, seed):
        self.folder = Path(filename).resolve().parent
        self.name = self.folder.name
        self.r = Random(seed)
        self.noise = Noise(seed)
        self.tiles = []

    def tile(self, name, w, h, clear=False):
        t = Tile(self, name, w, h, clear)
        self.tiles.append(t)
        return t

    def flat(self, name, colors, noise=0.05, size=8):
        return self.tile(name, size, size).fill(colors, noise=noise)

    def save(self):
        """Shelf packing, tallest first. Fails loudly when the sheet is full."""
        sheet = Image.new("RGBA", (SIZE, SIZE), (30, 26, 24, 255))
        shelves, where = [], {}
        bottom = 0
        for t in sorted(self.tiles, key=lambda t: (-t.h, -t.w)):
            for s in shelves:
                if s[1] >= t.h and s[2] + t.w <= SIZE:
                    break
            else:
                s = [bottom, t.h, 0]
                shelves.append(s)
                bottom += t.h
                if bottom > SIZE:
                    raise SystemExit(f"{self.name}: atlas full at {t.name} ({t.w}x{t.h}), {bottom} rows")
            sheet.paste(t.im, (s[2], s[0]))
            where[t.name] = (s[2], s[0], t.w, t.h)
            s[2] += t.w
        used = sum(t.w * t.h for t in self.tiles) / SIZE**2
        # Fewer colours keep the file near 40 kB with no visible change at this grain.
        solid = sheet.convert("RGB").quantize(200, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
        out = solid.convert("RGBA")
        out.putalpha(sheet.getchannel("A"))
        out.save(self.folder / f"{self.name}.png", optimize=True)
        (self.folder / "palette.json").write_text(json.dumps(where, indent=1) + "\n")
        print(f"{self.name}: {len(self.tiles)} tiles, {used:.0%} of the sheet, {bottom} rows")


__all__ = ["Atlas", "Tile", "cos", "exp", "mix", "pi", "ramp", "rgb", "sin"]
