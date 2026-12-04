"""Shared painter for the "Silhouette and fog" key frames.

Paints the way the game engine has to: procedural layers (layer id, albedo, relief,
emission), numeric lighting (fog air-light with baked shafts, banded lamps with marched
occlusion, emitter-only bloom, water), then an OKLab palette snap with Bayer dither.
numpy + PIL only. No external images, no fonts.
"""
import numpy as np
from PIL import Image, ImageDraw

W, H = 320, 180
TILE = 5
COLS, ROWS = 64, 36
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)

# ---------------------------------------------------------------- colour
def hex3(h):
    h = h.lstrip('#')
    return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], np.float32) / 255.0

def s2l(c):
    c = np.asarray(c, np.float32)
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4).astype(np.float32)

def l2s(c):
    c = np.clip(c, 0, 1)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055).astype(np.float32)

def lin(h):
    return s2l(hex3(h))

def lum(c):
    return c[..., 0] * 0.2126 + c[..., 1] * 0.7152 + c[..., 2] * 0.0722

def oklab(c):
    c = np.maximum(c, 0)
    l = 0.4122214708 * c[..., 0] + 0.5363325363 * c[..., 1] + 0.0514459929 * c[..., 2]
    m = 0.2119034982 * c[..., 0] + 0.6806995451 * c[..., 1] + 0.1073969566 * c[..., 2]
    s = 0.0883024619 * c[..., 0] + 0.2817188376 * c[..., 1] + 0.6299787005 * c[..., 2]
    l_, m_, s_ = np.cbrt(l), np.cbrt(m), np.cbrt(s)
    return np.stack([0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_,
                     1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_,
                     0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_], -1).astype(np.float32)

class Ramp:
    """A list of palette colours, dark to light. sample(f) with f in 0..1 walks it with knots
    spaced by OKLab lightness, so f is a perceptual value."""
    def __init__(self, hexes):
        self.hex = list(hexes)
        self.lin = np.stack([lin(h) for h in hexes])
        L = oklab(self.lin)[:, 0]
        self.t = (L - L[0]) / (L[-1] - L[0])

    def band(self, f, gain=2.2):
        """Pull a value toward the nearest ramp step so bands are flat and only their edges dither."""
        f = np.clip(f, 0, 1)
        i = np.clip(np.searchsorted(self.t, f, side='right') - 1, 0, len(self.t) - 2)
        t0 = self.t[i]; t1 = self.t[i + 1]
        u = (f - t0) / (t1 - t0)
        u = np.clip((u - 0.5) * gain + 0.5, 0, 1)
        return (t0 + (t1 - t0) * u).astype(np.float32)

    def sample(self, f):
        f = np.clip(f, 0, 1)
        out = np.zeros(f.shape + (3,), np.float32)
        for k in range(3):
            out[..., k] = np.interp(f, self.t, self.lin[:, k])
        return out

# ---------------------------------------------------------------- noise
def hash2(ix, iy, seed=0):
    ix = np.asarray(ix).astype(np.int64)
    iy = np.asarray(iy).astype(np.int64)
    n = (ix * 374761393 + iy * 668265263 + seed * 1442695041) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    n = n ^ (n >> 16)
    return ((n & 0xFFFFFF).astype(np.float32)) / float(0x1000000)

def vnoise(x, y, seed=0):
    x0 = np.floor(x); y0 = np.floor(y)
    fx = x - x0; fy = y - y0
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy)
    a = hash2(x0, y0, seed); b = hash2(x0 + 1, y0, seed)
    c = hash2(x0, y0 + 1, seed); d = hash2(x0 + 1, y0 + 1, seed)
    return ((a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy).astype(np.float32)

def fbm(x, y, octaves=4, seed=0, lac=2.0, gain=0.5):
    amp = 0.5; tot = 0.0; out = np.zeros(np.broadcast(x, y).shape, np.float32)
    for o in range(octaves):
        out += amp * vnoise(x, y, seed + o * 17)
        tot += amp; amp *= gain; x = x * lac; y = y * lac
    return out / tot

BAYER4 = (np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]], np.float32) + 0.5) / 16.0
bayer = BAYER4[(yy.astype(int)) % 4, (xx.astype(int)) % 4]

# ---------------------------------------------------------------- shapes (bool masks)
def rect(x0, y0, x1, y1):
    return (xx >= x0) & (xx < x1) & (yy >= y0) & (yy < y1)

def circle(cx, cy, r):
    return (xx + 0.5 - cx) ** 2 + (yy + 0.5 - cy) ** 2 < r * r

def ring(cx, cy, r, t):
    d2 = (xx + 0.5 - cx) ** 2 + (yy + 0.5 - cy) ** 2
    return (d2 < r * r) & (d2 >= (r - t) ** 2)

def capsule(ax, ay, bx, by, ra, rb=None):
    rb = ra if rb is None else rb
    px = xx + 0.5 - ax; py = yy + 0.5 - ay
    dx = bx - ax; dy = by - ay
    h = np.clip((px * dx + py * dy) / (dx * dx + dy * dy + 1e-9), 0, 1)
    r = ra + (rb - ra) * h
    return (px - dx * h) ** 2 + (py - dy * h) ** 2 < r * r

def chain(pts, radii):
    """Union of tapered capsules along a polyline: the engine's body primitive."""
    m = np.zeros((H, W), bool)
    for i in range(len(pts) - 1):
        m |= capsule(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], radii[i], radii[i + 1])
    return m

def poly(pts):
    img = Image.new('1', (W, H), 0)
    ImageDraw.Draw(img).polygon([(float(a), float(b)) for a, b in pts], fill=1)
    return np.array(img, bool)

def line(ax, ay, bx, by):
    """1 px line."""
    img = Image.new('1', (W, H), 0)
    ImageDraw.Draw(img).line([(ax, ay), (bx, by)], fill=1, width=1)
    return np.array(img, bool)

def arch(cx, top, half, bottom):
    """Round-headed opening: semicircle of radius `half` whose apex is at `top`, then straight
    sides down to `bottom`."""
    return circle(cx, top + half, half) | rect(cx - half, top + half, cx + half, bottom)

def shift(m, dx, dy, fill=False):
    out = np.full(m.shape, fill, m.dtype)
    h, w = m.shape[:2]
    xs0, xs1 = max(0, -dx), min(w, w - dx)
    ys0, ys1 = max(0, -dy), min(h, h - dy)
    out[ys0 + dy:ys1 + dy, xs0 + dx:xs1 + dx] = m[ys0:ys1, xs0:xs1]
    return out

def erode(m):
    return m & shift(m, 1, 0, True) & shift(m, -1, 0, True) & shift(m, 0, 1, True) & shift(m, 0, -1, True)

def dilate(m):
    return m | shift(m, 1, 0) | shift(m, -1, 0) | shift(m, 0, 1) | shift(m, 0, -1)

def depth_in(mask, maxd=8):
    """Depth into a mask in px: 0 outside, 1 on the edge pixel."""
    d = np.zeros(mask.shape, np.float32)
    cur = mask.copy()
    for _ in range(maxd):
        d += cur
        cur = erode(cur)
    return d

def blur(a, sigma):
    r = max(1, int(sigma * 2.5 + 0.5))
    k = np.exp(-0.5 * (np.arange(-r, r + 1) / sigma) ** 2).astype(np.float32)
    k /= k.sum()
    squeeze = a.ndim == 2
    if squeeze:
        a = a[..., None]
    p = np.pad(a, ((r, r), (0, 0), (0, 0)), mode='edge')
    out = np.zeros_like(a, np.float32)
    for i, kv in enumerate(k):
        out += kv * p[i:i + a.shape[0]]
    p = np.pad(out, ((0, 0), (r, r), (0, 0)), mode='edge')
    out2 = np.zeros_like(a, np.float32)
    for i, kv in enumerate(k):
        out2 += kv * p[:, i:i + a.shape[1]]
    return out2[..., 0] if squeeze else out2

def normals(mask, sigma=1.6):
    """Unit direction to open air for a solid mask (the engine's aux.rg)."""
    b = blur(mask.astype(np.float32), sigma)
    gy, gx = np.gradient(b)
    n = np.sqrt(gx * gx + gy * gy) + 1e-6
    return -gx / n, -gy / n

def sample(a, x, y):
    xi = np.clip(np.rint(x).astype(int), 0, W - 1)
    yi = np.clip(np.rint(y).astype(int), 0, H - 1)
    return a[yi, xi]

# ---------------------------------------------------------------- tiles
def tiles_mask(rows, solid_chars='#', jx=1.1, jy=0.35, seed=3):
    """ASCII 64x36 tile grid -> pixel mask with slightly broken vertical faces."""
    g = np.array([[c in solid_chars for c in r.ljust(COLS, '.')[:COLS]] for r in rows], bool)
    assert g.shape == (ROWS, COLS), g.shape
    nx = (fbm(xx / 7.0, yy / 7.0, 3, seed) - 0.5) * 2 * jx
    ny = (fbm(xx / 11.0 + 31, yy / 11.0 + 17, 2, seed + 5) - 0.5) * 2 * jy
    tx = np.clip(((xx + 0.5 + nx) / TILE).astype(int), 0, COLS - 1)
    ty = np.clip(((yy + 0.5 + ny) / TILE).astype(int), 0, ROWS - 1)
    return g[ty, tx], g

# ---------------------------------------------------------------- light
def step_bands(f, n, soft=0.85):
    """Quantise 0..1 to n bands with a one-pixel Bayer edge."""
    return np.floor(np.clip(f, 0, 1) * n + (bayer - 0.5) * soft + 0.5) / n

def shafts(open_mask, lx, ly, reach=150.0, steps=60, k=0.16):
    """Baked fog shafts: how much of the path toward the light well is unblocked."""
    dx = lx - (xx + 0.5); dy = ly - (yy + 0.5)
    d = np.sqrt(dx * dx + dy * dy) + 1e-6
    ux = dx / d; uy = dy / d
    blocked = np.zeros((H, W), np.float32)
    om = open_mask.astype(np.float32)
    for i in range(1, steps + 1):
        t = reach * i / steps
        sx = xx + 0.5 + ux * t; sy = yy + 0.5 + uy * t
        inside = (sx >= 0) & (sx < W) & (sy >= 0) & (sy < H)
        s = sample(om, sx - 0.5, sy - 0.5)
        blocked += np.where(inside, 1.0 - s, 0.0)
    return np.exp(-k * blocked)

def lamp_vis(lx, ly, radius, occ, steps=44, skip=2.2):
    """Marched visibility of a lamp against an occluder mask."""
    dx = lx - (xx + 0.5); dy = ly - (yy + 0.5)
    d = np.sqrt(dx * dx + dy * dy) + 1e-6
    vis = np.ones((H, W), np.float32)
    near = d < radius * 1.05
    for i in range(1, steps + 1):
        t = i / (steps + 1.0)
        sx = xx + 0.5 + dx * t; sy = yy + 0.5 + dy * t
        s = sample(occ, sx - 0.5, sy - 0.5)
        vis = np.where(s & (t * d > skip) & near, 0.0, vis)
    return vis * near, d, dx / d, dy / d

# ---------------------------------------------------------------- output
def quantise(img_lin, palette_hex, dead=0.10, maxd=0.20, strength=1.0):
    """Snap to the palette in OKLab; dither between the nearest colour and one neighbour."""
    pal = np.stack([lin(h) for h in palette_hex])
    plab = oklab(pal)
    lab = oklab(img_lin)
    d = ((lab[:, :, None, :] - plab[None, None, :, :]) ** 2).sum(-1)
    i1 = d.argmin(-1)
    d2 = d.copy()
    np.put_along_axis(d2, i1[..., None], 1e9, -1)
    i2 = d2.argmin(-1)
    c1 = plab[i1]; c2 = plab[i2]
    v = c2 - c1
    vv = (v * v).sum(-1) + 1e-9
    t = np.clip(((lab - c1) * v).sum(-1) / vv, 0, 1)
    t = np.clip((t - dead) / (0.5 - dead), 0, 1) * 0.5 * strength
    use2 = (t > bayer) & (np.sqrt(vv) < maxd)
    idx = np.where(use2, i2, i1)
    out = (l2s(pal)[idx] * 255.0 + 0.5).astype(np.uint8)
    return out, idx

def quantise_classes(img_lin, palette_hex, cls, subsets, **kw):
    """Palette snap with a sub-palette per pixel class (the composite writes the class: fog-lit,
    lamp-lit, accent-lit, emitter). Returns rgb8 and indices into the full palette."""
    out = np.zeros((H, W, 3), np.uint8)
    idx = np.zeros((H, W), np.int64)
    for c, sub in subsets.items():
        m = cls == c
        if not m.any():
            continue
        o, i = quantise(img_lin, sub, **kw)
        full = np.array([palette_hex.index(h) for h in sub])
        out[m] = o[m]
        idx[m] = full[i][m]
    return out, idx

def save(rgb8, name, outdir):
    im = Image.fromarray(rgb8, 'RGB')
    im.save(f'{outdir}/{name}.png')
    im.resize((W * 4, H * 4), Image.NEAREST).save(f'{outdir}/{name}@4x.png')

def stats(idx, palette_hex, groups):
    """Print share of frame per palette group, for the value-structure check."""
    n = idx.size
    for gname, members in groups.items():
        cnt = sum(int((idx == palette_hex.index(m)).sum()) for m in members)
        print(f'  {gname:10s} {100.0 * cnt / n:5.1f}%')
