"""Ebblight concept painter: shared helpers for the four locked reference frames.

Every function here stands for something the WebGL2 engine does per pixel at 320x180:
G-buffer layers (albedo, emission, relief, layer id, play-plane solid mask), baked ambient
and grate shafts, baked per-group food light, analytic banded lamps with marched shadows,
hue ownership between light families, the water pass (in-scatter by layer, tide line,
mirror, caustics, wet band), an emitter-only halo, and a palette snap with ramp-restricted
dither. numpy + PIL only. No image files are read. See docs/ecosystem-world/ART_BIBLE.md.
"""
import numpy as np
from PIL import Image

W, H = 320, 180
Y, X = np.mgrid[0:H, 0:W].astype(np.float64)
XI = X.astype(np.int64)
YI = Y.astype(np.int64)

# ------------------------------------------------------------------ palette --
# 39 colours in 10 ramps, dark to light. The art bible holds the usage rules.
PAL = {
    # K ink: section-cut solids, foreground, bodies, unlit wall
    'K0': '#04060a', 'K1': '#0a1015', 'K2': '#111b22', 'K3': '#1a2830',
    # S stone: cold grate light, limescale (tidal and drowned rows)
    'S1': '#273840', 'S2': '#3c5052', 'S3': '#5d726b', 'S4': '#8e9f8d', 'S5': '#cad1b5',
    # A ash: warm grate light of the dry upper works
    'A1': '#2c2229', 'A2': '#47353b', 'A3': '#6d5257', 'A4': '#9d7d7a', 'A5': '#d3b9a7',
    # B brick: true masonry, only under the player's light
    'B1': '#2b1412', 'B2': '#51201a', 'B3': '#833624', 'B4': '#b5562d', 'B5': '#df8d46',
    # O organ: the player's light itself
    'O1': '#ffb44a', 'O2': '#ffecb0',
    # V patina: verdigris fittings, and any surface under food light
    'V1': '#0b1f1a', 'V2': '#11352b', 'V3': '#1b5440', 'V4': '#2e815c', 'V5': '#62bf85',
    # E ebblight: living light. E1-E3 growing, E4 stored (grazer guts)
    'E1': '#2c9a4c', 'E2': '#62dc6c', 'E3': '#b6f78e', 'E4': '#f1ffd4',
    # W water body
    'W1': '#06111a', 'W2': '#0a2031', 'W3': '#0f3549', 'W4': '#185669', 'W5': '#2c8291',
    # T tide: the line, glints, caustic cores
    'T1': '#86dcea', 'T2': '#dcfaff',
    # C carmine: sense organs of things that eat the player
    'C1': '#6e1230', 'C2': '#ff3f6c',
}
RAMPS = {
    'K': ['K0', 'K1', 'K2', 'K3'], 'S': ['S1', 'S2', 'S3', 'S4', 'S5'], 'A': ['A1', 'A2', 'A3', 'A4', 'A5'],
    'B': ['B1', 'B2', 'B3', 'B4', 'B5'], 'O': ['O1', 'O2'], 'V': ['V1', 'V2', 'V3', 'V4', 'V5'],
    'E': ['E1', 'E2', 'E3', 'E4'], 'W': ['W1', 'W2', 'W3', 'W4', 'W5'], 'T': ['T1', 'T2'], 'C': ['C1', 'C2'],
}


def hexc(s):
    s = s.lstrip('#')
    return np.array([int(s[i:i + 2], 16) for i in (0, 2, 4)], dtype=np.float64) / 255.0


def s2l(c):
    c = np.asarray(c, dtype=np.float64)
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def l2s(c):
    c = np.clip(c, 0, 1)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)


def lin(name_or_hex):
    return s2l(hexc(PAL.get(name_or_hex, name_or_hex)))


def lum(c):
    return c[..., 0] * 0.2126 + c[..., 1] * 0.7152 + c[..., 2] * 0.0722


def lstar(srgb):
    y = lum(s2l(srgb))
    return np.where(y > 0.008856, 116 * np.cbrt(y) - 16, 903.3 * y)


def oklab(l):
    r, g, b = l[..., 0], l[..., 1], l[..., 2]
    a = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b
    m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b
    s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b
    a, m, s = np.cbrt(a), np.cbrt(m), np.cbrt(s)
    return np.stack([0.2104542553 * a + 0.7936177850 * m - 0.0040720468 * s,
                     1.9779984951 * a - 2.4285922050 * m + 0.4505937099 * s,
                     0.0259040371 * a + 0.7827717662 * m - 0.8086757660 * s], -1)


# ------------------------------------------------------------------- dither --
_B4 = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]], dtype=np.float64)
BAYER = (_B4[YI % 4, XI % 4] + 0.5) / 16.0            # air: crisp 1 px checker edges
# water: cells 2 px wide, alternate row pairs shifted, so edges break into horizontal dashes
RIPPLE = (_B4[YI % 4, ((XI + (YI // 2 % 2)) // 2) % 4] + 0.5) / 16.0


def bands(f, cuts, vals, thr=None, edge=0.03):
    """Cut a 0..1 light term into flat levels. `cuts` ascending thresholds, `vals` the level
    above each cut. Edges get a narrow ordered dither (about 1.5 px on a lamp)."""
    thr = BAYER if thr is None else thr
    fq = f + (thr - 0.5) * edge * 2
    out = np.zeros_like(f)
    for c, v in zip(cuts, vals):
        out = np.where(fq >= c, v, out)
    return out


# -------------------------------------------------------------------- noise --
def _hash_u32(ix, iy, seed):
    with np.errstate(over='ignore'):
        h = (ix.astype(np.uint32) * np.uint32(374761393) + iy.astype(np.uint32) * np.uint32(668265263)
             + np.uint32(seed) * np.uint32(2246822519))
        h = (h ^ (h >> np.uint32(13))) * np.uint32(1274126177)
        h = h ^ (h >> np.uint32(16))
    return h


def hash01(ix, iy, seed=0):
    ix = np.asarray(ix).astype(np.int64) & 0xffffffff
    iy = np.asarray(iy).astype(np.int64) & 0xffffffff
    ix, iy = np.broadcast_arrays(ix, iy)
    return _hash_u32(ix, iy, seed).astype(np.float64) / 4294967295.0


def vnoise(x, y, seed=0):
    x, y = np.broadcast_arrays(np.asarray(x, dtype=np.float64), np.asarray(y, dtype=np.float64))
    x0, y0 = np.floor(x), np.floor(y)
    fx, fy = x - x0, y - y0
    fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
    a = hash01(x0, y0, seed)
    b = hash01(x0 + 1, y0, seed)
    c = hash01(x0, y0 + 1, seed)
    d = hash01(x0 + 1, y0 + 1, seed)
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy


def fbm(x, y, seed=0, octaves=4):
    v, amp, tot = 0.0, 0.5, 0.0
    for o in range(octaves):
        v = v + amp * vnoise(x * 2 ** o, y * 2 ** o, seed + o * 17)
        tot += amp
        amp *= 0.5
    return v / tot


# ----------------------------------------------------------------- geometry --
def rect(x0, y0, x1, y1):
    return (X >= x0) & (X < x1) & (Y >= y0) & (Y < y1)


def disc(cx, cy, r):
    return np.hypot(X - cx, Y - cy) < r


def ring(cx, cy, r0, r1):
    d = np.hypot(X - cx, Y - cy)
    return (d >= r0) & (d < r1)


def ellipse(cx, cy, rx, ry):
    return ((X - cx) / rx) ** 2 + ((Y - cy) / ry) ** 2 < 1


def arch(cx, half, spring, base):
    """Round-headed opening: a rectangle from `base` up to `spring`, then a semicircle."""
    return ((np.abs(X - cx) < half) & (Y >= spring) & (Y < base)) | ((np.hypot(X - cx, Y - spring) < half) & (Y < spring + 1))


def capsule(ax, ay, bx, by, ra, rb=None):
    rb = ra if rb is None else rb
    dx, dy = bx - ax, by - ay
    l2 = dx * dx + dy * dy + 1e-9
    h = np.clip(((X - ax) * dx + (Y - ay) * dy) / l2, 0, 1)
    r = ra + (rb - ra) * h
    return np.hypot(X - ax - dx * h, Y - ay - dy * h) < r


def polyline(pts, ra, rb=None):
    rb = ra if rb is None else rb
    m = np.zeros((H, W), bool)
    n = len(pts) - 1
    for i in range(n):
        r0 = ra + (rb - ra) * i / n
        r1 = ra + (rb - ra) * (i + 1) / n
        m |= capsule(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], r0, r1)
    return m


def line1(ax, ay, bx, by):
    """One-pixel line (DDA)."""
    m = np.zeros((H, W), bool)
    n = int(max(abs(bx - ax), abs(by - ay))) + 1
    xs = np.round(np.linspace(ax, bx, n)).astype(int)
    ys = np.round(np.linspace(ay, by, n)).astype(int)
    ok = (xs >= 0) & (xs < W) & (ys >= 0) & (ys < H)
    m[ys[ok], xs[ok]] = True
    return m


def path1(pts):
    m = np.zeros((H, W), bool)
    for a, b in zip(pts[:-1], pts[1:]):
        m |= line1(a[0], a[1], b[0], b[1])
    return m


def poly(pts):
    """Filled convex or concave polygon (even-odd rule)."""
    m = np.zeros((H, W), bool)
    n = len(pts)
    for i in range(n):
        x0, y0 = pts[i]
        x1, y1 = pts[(i + 1) % n]
        if y0 == y1:
            continue
        cond = ((Y >= min(y0, y1)) & (Y < max(y0, y1)))
        xint = x0 + (Y - y0) * (x1 - x0) / (y1 - y0)
        m ^= cond & (X < xint)
    return m


def shift(a, dx, dy, fill=0):
    out = np.full_like(a, fill)
    ys0, ys1 = max(0, dy), min(H, H + dy)
    xs0, xs1 = max(0, dx), min(W, W + dx)
    out[ys0:ys1, xs0:xs1] = a[ys0 - dy:ys1 - dy, xs0 - dx:xs1 - dx]
    return out


def erode(m):
    p = np.pad(m, 1, mode='edge')
    return p[1:-1, 1:-1] & p[:-2, 1:-1] & p[2:, 1:-1] & p[1:-1, :-2] & p[1:-1, 2:]


def dilate(m, n=1):
    for _ in range(n):
        p = np.pad(m, 1, mode='constant')
        m = p[1:-1, 1:-1] | p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]
    return m


def depth_in(mask, n=6):
    """0 on the outermost pixel ring of a mask, counting inward up to n."""
    d = np.zeros(mask.shape)
    cur = mask.copy()
    for _ in range(n):
        cur = erode(cur)
        d += cur
    return d


def blur(a, r):
    if r <= 0:
        return a
    k = np.exp(-0.5 * (np.arange(-int(3 * r) - 1, int(3 * r) + 2) / r) ** 2)
    k /= k.sum()
    pad = len(k) // 2

    def conv(a, axis):
        padw = [(0, 0)] * a.ndim
        padw[axis] = (pad, pad)
        ap = np.pad(a, padw, mode='edge')
        out = np.zeros_like(a, dtype=np.float64)
        for i, kv in enumerate(k):
            sl = [slice(None)] * a.ndim
            sl[axis] = slice(i, i + a.shape[axis])
            out += kv * ap[tuple(sl)]
        return out
    return conv(conv(a.astype(np.float64), 0), 1)


def normals(mask, r=1.6):
    """Unit vector pointing from inside a mask toward open air."""
    b = blur(mask.astype(np.float64), r)
    gy, gx = np.gradient(b)
    n = np.hypot(gx, gy) + 1e-6
    return -gx / n, -gy / n


def sample(a, x, y):
    xi = np.clip(np.round(x).astype(int), 0, W - 1)
    yi = np.clip(np.round(y).astype(int), 0, H - 1)
    return a[yi, xi]


def sprite(rows, x, y, flip=False):
    """Place an ASCII sprite with its top-left at (x, y). Returns {char: mask}."""
    out = {}
    for j, r in enumerate(rows):
        r = r[::-1] if flip else r
        for i, ch in enumerate(r):
            if ch in ' .':
                continue
            px, py = int(x + i), int(y + j)
            if 0 <= px < W and 0 <= py < H:
                out.setdefault(ch, np.zeros((H, W), bool))[py, px] = True
    return out


# ------------------------------------------------------------------ masonry --
def bricks(ox=0, oy=0, bw=10, bh=5, seed=1):
    """Running bond on the tile grid: one brick is 10x5 px. Returns per-pixel mortar mask,
    a per-brick 0..1 hash and brick ids. Joints are the pixels where growth lives."""
    row = np.floor((Y - oy) / bh).astype(np.int64)
    xo = (row % 2) * (bw // 2)
    col = np.floor((X - ox + xo) / bw).astype(np.int64)
    lx = (XI - ox + xo) - col * bw
    ly = (YI - oy) - row * bh
    bed = ly == 0
    perp = lx == 0
    return bed | perp, hash01(col, row, seed), bed, perp, col, row


# ----------------------------------------------------------------- lighting --
def visibility(occ, lx, ly, steps=56, start=0.03):
    """1 where the straight path from the pixel to (lx, ly) crosses no occluder. The engine
    marches the baked distance field instead (at most 14 fetches)."""
    vis = np.ones((H, W))
    for k in range(steps):
        t = start + (0.985 - start) * k / (steps - 1)
        vis *= 1.0 - sample(occ, X + (lx - X) * t, Y + (ly - Y) * t)
    return vis


def falloff(lx, ly, r):
    d = np.hypot(X - lx, Y - ly) / r
    return np.clip(1 - d * d, 0, 1) ** 2


def wobble(seed=0, amp=0.05, scale=9.0):
    """Band-radius noise so pools are not circles."""
    return (vnoise(X / scale, Y / scale, seed) - 0.5) * 2 * amp


LAMP_CUTS = (0.035, 0.16, 0.40, 0.72)
LAMP_VALS = (0.07, 0.20, 0.48, 1.0)
POOL_CUTS = (0.03, 0.10, 0.24, 0.46, 0.74)
POOL_VALS = (0.05, 0.13, 0.30, 0.58, 1.0)


def lamp(lx, ly, r, occ, seed=0, steps=56, wob=0.05, thr=None, cuts=LAMP_CUTS, vals=LAMP_VALS):
    """Analytic lamp: smooth quadratic falloff, marched shadow, cut to four flat bands."""
    f = falloff(lx, ly, r) * visibility(occ, lx, ly, steps)
    f = np.where(f > 0, np.clip(f + wobble(seed, wob) * (f > 0.02), 0, 1), 0)
    return bands(f, cuts, vals, thr)


def pool(emit_mask, r, occ, n=12, seed=0, gain=1.0, wob=0.04, thr=None, steps=40, raw=False):
    """Baked food light for one emitter group: the area light of its emitting pixels, blocked
    by play-plane solids, in five flat bands. Stands for a per-group irradiance map that the
    engine solves once per room."""
    ys, xs = np.nonzero(emit_mask)
    if len(xs) == 0:
        return np.zeros((H, W))
    order = np.argsort(hash01(xs, ys, seed + 77))
    pick = order[:: max(1, len(order) // n)][:n]
    f = np.zeros((H, W))
    for i in pick:
        f += falloff(xs[i] + 0.5, ys[i] + 0.5, r) * visibility(occ, xs[i] + 0.5, ys[i] + 0.5, steps)
    f = np.clip(f / len(pick) * gain, 0, 1)
    if raw:
        return f
    f = np.where(f > 0, np.clip(f + wobble(seed, wob) * (f > 0.02), 0, 1), 0)
    return bands(f, POOL_CUTS, POOL_VALS, thr)


def shaft(x0, x1, ytop, slope, occ, steps=90, soft=3.0):
    """Baked grate light: parallel rays from a roof slot [x0, x1] at row ytop, leaning `slope`
    px sideways per px down. Returns 0..1 before banding; 1 in the core."""
    xs = X - (Y - ytop) * slope
    edge = np.minimum(xs - x0, x1 - xs)
    core = np.clip(edge / soft, 0, 1) * (Y >= ytop)
    vis = np.ones((H, W))
    for k in range(1, steps):
        t = (Y - ytop) * k / steps
        vis *= 1.0 - sample(occ, X - t * slope, Y - t)
    return core * vis


def relief(hmap, lx, ly, k=0.9):
    """Cheap lamp relief: brighter where the height map rises toward the lamp."""
    gy, gx = np.gradient(hmap)
    dx, dy = lx - X, ly - Y
    d = np.hypot(dx, dy) + 1e-6
    return np.clip(1.0 - k * (gx * dx + gy * dy) / d, 0.35, 1.9)


def own(contribs, thr=None, close=0.8):
    """Hue ownership: the brightest light family owns the pixel. Where the two brightest are
    level (ratio above `close`) a one-step ordered dither decides. No blends."""
    thr = BAYER if thr is None else thr
    L = np.stack([lum(c) for c in contribs], 0)
    order = np.argsort(-L, 0)
    a, b = order[0], order[1] if len(contribs) > 1 else order[0]
    la = np.take_along_axis(L, a[None], 0)[0]
    lb = np.take_along_axis(L, b[None], 0)[0]
    t = np.clip((lb / (la + 1e-9) - close) / (1 - close), 0, 1) * 0.5
    idx = np.where(t > thr, b, a)
    stack = np.stack(contribs, 0)
    return np.take_along_axis(stack, idx[None, ..., None], 0)[0], idx


def rim_gather(field, mask, reach=2.0, levels=(1.0, 0.35)):
    """Light a solid's outer pixel rings from the air next to them: sample `field` (H,W,3)
    `reach` px out along the open-air normal. Ring 0 takes levels[0], ring 1 levels[1]."""
    nx, ny = normals(mask)
    d = depth_in(mask, len(levels) + 1)
    out = np.zeros((H, W, 3))
    for i in range(3):
        out[..., i] = sample(field[..., i], X + nx * (d + reach), Y + ny * (d + reach))
    k = np.zeros((H, W))
    for i, lv in enumerate(levels):
        k = np.where(d == i, lv, k)
    return out * k[..., None], d


def mono(alb):
    """Albedo as seen by a monochrome light: luminance only."""
    return lum(alb)[..., None]


def desat(alb, s):
    """Albedo with saturation s (0 grey, 1 true colour)."""
    g = lum(alb)[..., None]
    return g + (alb - g) * s


# ---------------------------------------------------------------------- water --
def filaments(seed=0, phase=0.0, pitch=4.0, gate=0.42):
    """Water light thrown on a wall: short wavering horizontal filaments. 0..1. Engine: a
    64x64 tile read twice (min) times a 160 px gate so the repeat never shows."""
    warp = 4.0 * fbm(X / 21.0, Y / 9.0, seed) + 1.5 * np.sin(X / 9.0 + phase + Y / 13.0)
    fil = np.abs(np.sin((Y + warp) * (np.pi / pitch))) ** 6
    g = fbm(X / 7.0 + phase, Y / 4.0, seed + 7)
    return np.clip(fil * np.clip((g - gate) * 6.0, 0, 1), 0, 1)


def mirror_rows(img, ys, depth=22, squash=1.8, slip_seed=3):
    """The lit scene above the line, flipped and compressed into the rows under it, with a
    stepped 1 px row slip. Returns (H,W,3) and a 0..1 weight that fades with depth."""
    out = np.zeros_like(img)
    wgt = np.zeros((H, W))
    for dy in range(1, depth + 1):
        y = ys + dy
        src = int(round(ys - 1 - dy * squash))
        if y >= H or src < 0:
            break
        slip = int(round(1.4 * np.sin(dy * 1.3 + slip_seed)))
        out[y] = np.roll(img[src], slip, axis=0)
        wgt[y] = (1 - dy / (depth + 1)) * (0.0 if dy % 4 == 3 else 1.0)
    return out, wgt


# -------------------------------------------------------------------- output --
def tonemap(c, exposure=1.0):
    c = np.maximum(c, 0) * exposure
    l = lum(c)
    k = (1 - np.exp(-l)) / (l + 1e-9)
    return np.clip(c * k[..., None], 0, 1)


def _ramp_of(n):
    return n[0]


def quantise(img_lin, names, thr, dz=0.30, dark_joins=('V1', 'B1', 'W1', 'W2', 'S1', 'A1')):
    """Snap linear RGB to a sub-palette, nearest in OKLab. The dither partner must be the
    neighbour on the same ramp, or the dark end of a ramp meeting the inks. In the engine this
    is one 3D LUT per sub-palette, built at boot."""
    pal = np.array([hexc(PAL[n]) for n in names])
    plab = oklab(s2l(pal))
    n = len(names)
    allow = np.zeros((n, n), bool)
    for i, a in enumerate(names):
        for j, b in enumerate(names):
            if i == j:
                continue
            same = _ramp_of(a) == _ramp_of(b) and abs(int(a[1]) - int(b[1])) == 1
            dj = (a[0] == 'K' and b in dark_joins) or (b[0] == 'K' and a in dark_joins)
            allow[i, j] = same or dj
    lab = oklab(np.clip(img_lin, 0, 1)).reshape(-1, 3)
    d = ((lab[:, None, :] - plab[None, :, :]) ** 2).sum(-1)
    i1 = d.argmin(1)
    d2 = np.where(allow[i1], d, 1e9)
    i2 = d2.argmin(1)
    c1, c2 = plab[i1], plab[i2]
    seg = c2 - c1
    l2 = (seg ** 2).sum(-1) + 1e-12
    t = np.clip(((lab - c1) * seg).sum(-1) / l2, 0, 0.5)
    t = np.clip((t - dz) / (0.5 - dz), 0, 1) * 0.5
    pick2 = (t > thr.reshape(-1)) & (d2.min(1) < 1e8)
    idx = np.where(pick2, i2, i1)
    return pal[idx].reshape(H, W, 3), np.array(names)[idx].reshape(H, W)


def grade(img_lin, lut_id, luts, thr_air=BAYER, thr_water=RIPPLE, under=None, dz=0.30):
    """Palette snap with one sub-palette per region. `lut_id` (H,W) indexes `luts`."""
    out = np.zeros((H, W, 3))
    names = np.empty((H, W), dtype='<U2')
    thr = thr_air if under is None else np.where(under, thr_water, thr_air)
    for i, lut in enumerate(luts):
        m = lut_id == i
        if not m.any():
            continue
        o, nm = quantise(img_lin, lut, thr, dz)
        out[m] = o[m]
        names[m] = nm[m]
    return out, names


def put(img, names, mask, name):
    """Write emitter or ink pixels after the grade at their exact ramp colour."""
    img[mask] = hexc(PAL[name])
    names[mask] = name


def save(img_srgb, path_base):
    a = (np.clip(img_srgb, 0, 1) * 255 + 0.5).astype(np.uint8)
    im = Image.fromarray(a, 'RGB')
    assert im.size == (W, H)
    im.save(path_base + '.png')
    im.resize((W * 4, H * 4), Image.NEAREST).save(path_base + '@4x.png')


def crop4(img_srgb, path, x0, y0, x1, y1, scale=8):
    a = (np.clip(img_srgb, 0, 1) * 255 + 0.5).astype(np.uint8)[y0:y1, x0:x1]
    Image.fromarray(a, 'RGB').resize(((x1 - x0) * scale, (y1 - y0) * scale), Image.NEAREST).save(path)


def report(img_srgb, names, title=''):
    """Numbers the art bible's value rules are checked against."""
    L = lstar(img_srgb)
    n = L.size
    cols = len(set(map(tuple, (img_srgb.reshape(-1, 3) * 255 + 0.5).astype(int))))
    fam = {}
    for k in RAMPS:
        fam[k] = float((np.char.find(names, k) == 0).mean() * 100)
    print('%s  colours %d | L*<5 %.1f%%  <12 %.1f%%  <20 %.1f%%  20-50 %.1f%%  >50 %.1f%%  >70 %.2f%%' % (
        title, cols, (L < 5).mean() * 100, (L < 12).mean() * 100, (L < 20).mean() * 100,
        ((L >= 20) & (L < 50)).mean() * 100, (L > 50).mean() * 100, (L > 70).mean() * 100))
    print('   families %: ' + '  '.join('%s %.2f' % (k, v) for k, v in fam.items()))
    return L


def print_palette():
    for k, r in RAMPS.items():
        print(k, '  '.join('%s %s L*%.0f' % (n, PAL[n], float(lstar(hexc(PAL[n])))) for n in r))


if __name__ == '__main__':
    print_palette()
