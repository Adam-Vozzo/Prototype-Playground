# Pitch B "Jewel dark": shared painter. numpy + PIL only.
# It paints the way the engine will: a static G-buffer (albedo, height, emission, solid mask,
# depth into wall), a dynamic layer for creatures, grouped lights with stepped falloff and
# marched occlusion, water, mist, emitter-only bloom, then an OKLab palette snap with Bayer dither.
import numpy as np
from PIL import Image

W, H, T = 320, 180, 5
COLS, ROWS = 64, 36
YY, XX = np.mgrid[0:H, 0:W].astype(np.float32)
IY, IX = np.mgrid[0:H, 0:W]

# ---------------------------------------------------------------- colour
def hx(h):
    h = h.lstrip('#')
    return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], np.float32) / 255.0

def s2l(c):
    c = np.asarray(c, np.float32)
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4).astype(np.float32)

def l2s(c):
    c = np.clip(np.asarray(c, np.float32), 0, None)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * np.power(c, 1 / 2.4) - 0.055).astype(np.float32)

def L(h):
    """hex -> linear rgb"""
    return s2l(hx(h))

def oklab(lin):
    lin = np.asarray(lin, np.float32)
    r, g, b = lin[..., 0], lin[..., 1], lin[..., 2]
    l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b
    m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b
    s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b
    l_, m_, s_ = np.cbrt(l), np.cbrt(m), np.cbrt(s)
    return np.stack([
        0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_,
        1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_,
        0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_], -1)

# The locked palette. Ramps run dark -> light.
RAMP = {
    'void':    ['#040509'],
    # neutrals: the only colours unlit matter may use
    'brick':   ['#0d0a0e', '#171014', '#24161a', '#351f20', '#4a2b27'],
    'iron':    ['#0a0d13', '#121821', '#1c2531', '#2b3745', '#42505e'],
    'patina':  ['#0b1513', '#13251f', '#1f3d33', '#33604e'],
    'water':   ['#050c11', '#08171f', '#0c2832', '#124049', '#1c6166'],
    # jewels: light and what light touches
    'jade':    ['#06180f', '#0a2e20', '#0f4f38', '#167a55', '#22b57e', '#62eab0', '#cdffe6'],
    'cyan':    ['#071d2a', '#0c3d55', '#177a9c', '#38c4ea', '#a4eeff'],
    'gold':    ['#1c1006', '#3a200a', '#693b11', '#a8651a', '#e59d30', '#ffd272', '#fff2cc'],
    'magenta': ['#1f0919', '#430f2e', '#7c164e', '#c62378', '#ff4ea2', '#ffb2d8'],
    'crimson': ['#1c0606', '#400a0a', '#7a0f0f', '#c21a13', '#ff472c', '#ffa98a'],
    'white':   ['#eaf7ff'],
}
PALETTE = [c for r in RAMP.values() for c in r]

BAYER4 = (np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]], np.float32) + 0.5) / 16.0
BAY = BAYER4[IY % 4, IX % 4]

def snap(lin_img, palette=PALETTE, maxd=0.0, dead=0.34, dark_l=0.22):
    """Nearest palette colour in OKLab, with a 4x4 Bayer mix toward the second nearest."""
    P = np.array([L(h) for h in palette], np.float32)
    PL = oklab(P)
    X = oklab(np.clip(lin_img, 0, 1)).reshape(-1, 3)
    wgt = np.array([0.45, 1.0, 1.0], np.float32)       # hue is information: keep it before value
    D = (((X[:, None, :] - PL[None]) ** 2) * wgt).sum(-1)
    n = np.arange(X.shape[0])
    i1 = D.argmin(1)
    D2 = D.copy(); D2[n, i1] = 1e9
    i2 = D2.argmin(1)
    c1, c2 = PL[i1], PL[i2]
    seg = c2 - c1
    sl = (seg ** 2).sum(1) + 1e-9
    t = np.clip(((X - c1) * seg).sum(1) / sl, 0, 1)
    ok = np.sqrt(sl) < maxd
    t = np.clip((t - dead) / (0.5 - dead), 0, 1) * 0.5
    ok &= (X[:, 0] > dark_l)          # flat darkness stays flat
    use2 = ok & (t > BAY.reshape(-1))
    idx = np.where(use2, i2, i1)
    out = (np.array([hx(h) for h in palette])[idx] * 255 + 0.5).astype(np.uint8)
    return out.reshape(H, W, 3), idx.reshape(H, W)

# ---------------------------------------------------------------- noise
def hash2(ix, iy, seed=0):
    ix = np.asarray(ix).astype(np.int64); iy = np.asarray(iy).astype(np.int64)
    n = (ix * 374761393 + iy * 668265263 + seed * 1442695041) & 0xffffffff
    n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff
    n = n ^ (n >> 16)
    return ((n & 0xffffff) / float(0x1000000)).astype(np.float32)

def vnoise(x, y, scale, seed=0):
    x = np.asarray(x, np.float32) / scale; y = np.asarray(y, np.float32) / scale
    x0 = np.floor(x); y0 = np.floor(y)
    fx = x - x0; fy = y - y0
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy)
    a = hash2(x0, y0, seed); b = hash2(x0 + 1, y0, seed)
    c = hash2(x0, y0 + 1, seed); d = hash2(x0 + 1, y0 + 1, seed)
    return (a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy).astype(np.float32)

def fbm(x, y, scale, seed=0, octaves=4):
    v = 0; amp = 0.5; tot = 0
    for o in range(octaves):
        v = v + amp * vnoise(x, y, scale / (2 ** o), seed + o * 17)
        tot += amp; amp *= 0.5
    return v / tot

# ---------------------------------------------------------------- geometry helpers
def tiles_to_px(grid):
    """grid: ROWSxCOLS bool -> HxW bool"""
    return np.kron(grid.astype(np.uint8), np.ones((T, T), np.uint8)).astype(bool)

def shift(a, dx, dy, fill=0):
    out = np.full_like(a, fill)
    h, w = a.shape[:2]
    xs0, xs1 = max(0, -dx), min(w, w - dx)
    ys0, ys1 = max(0, -dy), min(h, h - dy)
    out[ys0 + dy:ys1 + dy, xs0 + dx:xs1 + dx] = a[ys0:ys1, xs0:xs1]
    return out

def depth_and_nearest(solid, maxd=6):
    """For solid pixels: depth into the wall (0 at the exposed edge) and the nearest air pixel."""
    depth = np.full(solid.shape, 99, np.int32)
    ny = IY.copy(); nx = IX.copy()
    known = ~solid
    depth[known] = -1
    for d in range(maxd):
        new = np.zeros_like(known)
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (-1, 1), (1, -1), (-1, -1)):
            k2 = shift(known, dx, dy, False)
            cand = k2 & ~known & ~new
            if cand.any():
                sy = shift(ny, dx, dy); sx = shift(nx, dx, dy)
                ny[cand] = sy[cand]; nx[cand] = sx[cand]
                new |= cand
        depth[new] = d
        known = known | new
    return depth, ny, nx

def capsule(ax, ay, bx, by, ra, rb=None):
    """bool mask of a tapered capsule"""
    rb = ra if rb is None else rb
    dx, dy = bx - ax, by - ay
    l2 = dx * dx + dy * dy + 1e-6
    h = np.clip(((XX - ax) * dx + (YY - ay) * dy) / l2, 0, 1)
    r = ra + (rb - ra) * h
    d = np.hypot(XX - ax - dx * h, YY - ay - dy * h)
    return d < r

def disc(cx, cy, r):
    return np.hypot(XX - cx, YY - cy) < r

def poly_chain(pts, radii):
    m = np.zeros((H, W), bool)
    for i in range(len(pts) - 1):
        m |= capsule(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], radii[i], radii[i + 1])
    return m

def outline_of(mask):
    """empty pixels with a filled 4-neighbour"""
    n = shift(mask, 1, 0, False) | shift(mask, -1, 0, False) | shift(mask, 0, 1, False) | shift(mask, 0, -1, False)
    return n & ~mask

def edge_of(mask):
    """filled pixels with an empty 4-neighbour"""
    n = shift(mask, 1, 0, True) & shift(mask, -1, 0, True) & shift(mask, 0, 1, True) & shift(mask, 0, -1, True)
    return mask & ~n

# ---------------------------------------------------------------- lighting
LEVELS = np.array([0.0, 0.055, 0.17, 0.42, 1.0], np.float32)

def band(f, n=4, edge_px=1.5, wobble=0.05, seed=3):
    """Stepped falloff: n light levels plus black. The band edge is a Bayer dither about
    edge_px wide whatever the slope, and a slow noise wobble keeps the bands from being
    vector circles."""
    f = np.clip(f + (vnoise(XX, YY, 9.0, seed) - 0.5) * wobble * (f > 0), 0, 1)
    v = f * n + 0.5
    gy, gx = np.gradient(v)
    w = np.clip(np.hypot(gx, gy) * edge_px, 0.015, 0.6)
    idx = np.clip(np.floor(v + (BAY - 0.5) * w), 0, n).astype(np.int32)
    return LEVELS[idx]

def visibility(occ, lx, ly, R, step=1.3):
    """Marched occlusion from every pixel toward (lx, ly). Returns distance and 0/1 visibility."""
    dx = lx - XX; dy = ly - YY
    d = np.hypot(dx, dy) + 1e-4
    ux, uy = dx / d, dy / d
    vis = (d < R).astype(np.float32)
    ys, xs = np.nonzero(vis > 0)
    if len(ys) == 0:
        return d, ux, uy, vis
    px = XX[ys, xs]; py = YY[ys, xs]; dd = d[ys, xs]
    vx = ux[ys, xs]; vy = uy[ys, xs]
    alive = np.ones(len(ys), bool)
    n = int(R / step) + 2
    for i in range(1, n):
        s = i * step
        m = alive & (s < dd - 0.6)
        if not m.any():
            break
        sx = np.clip(np.rint(px + vx * s), 0, W - 1).astype(np.int32)
        sy = np.clip(np.rint(py + vy * s), 0, H - 1).astype(np.int32)
        hit = m & occ[sy, sx]
        alive &= ~hit
    vis[ys, xs] = alive.astype(np.float32)
    return d, ux, uy, vis

class Group:
    """A light group: one colour, several points. Static glow uses many points (an area light,
    the cascades' job in the engine); a lamp is one point."""
    def __init__(self, col, pts, power=1.0, falloff=1.5, shadows=True, water_k=None, name=''):
        self.col = np.asarray(col, np.float32); self.pts = pts; self.power = power
        self.falloff = falloff; self.shadows = shadows; self.water_k = water_k; self.name = name

def light_groups(groups, occ, underwater=None, k_water=(0.030, 0.008, 0.011)):
    """Returns per group: banded scalar field F, mean direction to light (ux, uy), and the
    chromatic transmittance through water (if the pixel is under water)."""
    out = []
    kw = np.asarray(k_water, np.float32)
    for gi, g in enumerate(groups):
        F = np.zeros((H, W), np.float32)
        UX = np.zeros((H, W), np.float32); UY = np.zeros((H, W), np.float32)
        DW = np.zeros((H, W), np.float32)
        for (lx, ly, R, I) in g.pts:
            if g.shadows:
                d, ux, uy, vis = visibility(occ, lx, ly, R)
            else:
                dx = lx - XX; dy = ly - YY
                d = np.hypot(dx, dy) + 1e-4; ux, uy = dx / d, dy / d
                vis = (d < R).astype(np.float32)
            f = np.clip(1 - d / R, 0, 1) ** g.falloff * vis * I
            F += f; UX += ux * f; UY += uy * f; DW += d * f
        n = np.hypot(UX, UY) + 1e-6
        dist = DW / (F + 1e-6)
        Fb = band(F * g.power, seed=11 + gi)
        if underwater is not None:
            kg = kw if g.water_k is None else np.asarray(g.water_k, np.float32)
            trans = np.exp(-dist[..., None] * kg[None, None, :] * underwater[..., None])
        else:
            trans = np.ones((H, W, 3), np.float32)
        out.append((Fb, UX / n, UY / n, trans, F * g.power))
    return out

def relief(hgt, ux, uy, k=1.3, shadow_k=0.55):
    """Normal-map-like shading from a height map, plus a short contact shadow cast by anything
    higher that sits toward the light (depth compare, no march)."""
    gy, gx = np.gradient(hgt)
    r = 1.0 - k * (gx * ux + gy * uy)
    sh = np.ones_like(hgt)
    for s in (1.5, 3.0, 4.5):
        sx = np.clip(np.rint(XX + ux * s), 0, W - 1).astype(np.int32)
        sy = np.clip(np.rint(YY + uy * s), 0, H - 1).astype(np.int32)
        dh = hgt[sy, sx] - hgt
        sh = np.minimum(sh, np.where(dh > 0.9 + 0.25 * s, 1 - shadow_k, 1.0))
    return np.clip(r, 0.2, 2.2) * sh

def blur(a, r):
    """separable box blur repeated twice (approximately gaussian)"""
    if r <= 0:
        return a
    k = 2 * r + 1
    out = a.astype(np.float32)
    for _ in range(2):
        for axis in (0, 1):
            pad = [(0, 0)] * out.ndim; pad[axis] = (r, r)
            p = np.pad(out, pad, mode='edge')
            c = np.cumsum(p, axis=axis)
            z = np.zeros_like(np.take(c, [0], axis=axis))
            c = np.concatenate([z, c], axis=axis)
            hi = np.take(c, np.arange(k, k + out.shape[axis]), axis=axis)
            lo = np.take(c, np.arange(0, out.shape[axis]), axis=axis)
            out = (hi - lo) / k
    return out

def dilate_max(a, n=1):
    out = a
    for _ in range(n):
        m = out
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            m = np.maximum(m, shift(out, dx, dy, 0))
        out = m
    return out

def bloom(emis, strength=0.5, r=3, hbias=2):
    """Bloom from emitting pixels only: a max-filter spread, then a small blur that is wider
    sideways (phosphor bleed)."""
    e = emis
    b = blur(e, r)
    bh = (e + shift(e, 1, 0, 0) + shift(e, -1, 0, 0) + 0.5 * (shift(e, 0, 1, 0) + shift(e, 0, -1, 0))) / 4.0
    for _ in range(hbias):
        bh = (bh * 2 + shift(bh, 1, 0, 0) + shift(bh, -1, 0, 0)) / 4.0
    return (b * 0.35 + bh * 0.65) * strength

def tonemap(c, exposure=1.0, knee=0.55):
    """Linear up to the knee, then a soft shoulder on the brightest channel, so mid-tones keep
    their saturation and only emitters roll off toward white."""
    c = c * exposure
    m = c.max(-1, keepdims=True)
    m2 = np.where(m < knee, m, knee + (1 - knee) * (1 - np.exp(-(m - knee) / (1 - knee))))
    out = c * (m2 / (m + 1e-6))
    over = np.clip((m - 1.0) / 2.0, 0, 1)
    return np.clip(out + over * (1 - out) * 0.6, 0, 1)

def save(name, rgb8, outdir):
    im = Image.fromarray(rgb8, 'RGB')
    im.save(f'{outdir}/{name}.png')
    im.resize((W * 4, H * 4), Image.NEAREST).save(f'{outdir}/{name}@4x.png')

def save_crt(name, rgb8, outdir):
    """Display finish, as the CSS overlay would do it at 4x: scanlines, a faint aperture mask,
    a soft glow from bright pixels and a vignette. Not part of the 320x180 frame."""
    big = np.asarray(Image.fromarray(rgb8, 'RGB').resize((W * 4, H * 4), Image.NEAREST)).astype(np.float32) / 255
    lin = s2l(big)
    hh, ww = lin.shape[:2]
    yy, xx = np.mgrid[0:hh, 0:ww]
    glow = np.clip(lin - 0.12, 0, None)
    g = glow
    for axis, r in ((1, 7), (0, 3)):
        pad = [(0, 0)] * 3; pad[axis] = (r, r)
        p = np.pad(g, pad, mode='edge'); c = np.cumsum(p, axis=axis)
        z = np.zeros_like(np.take(c, [0], axis=axis)); c = np.concatenate([z, c], axis=axis)
        k = 2 * r + 1
        g = (np.take(c, np.arange(k, k + g.shape[axis]), axis=axis) - np.take(c, np.arange(0, g.shape[axis]), axis=axis)) / k
    lin = lin + g * 0.35
    scan = np.where(yy % 4 == 3, 0.62, np.where(yy % 4 == 0, 0.9, 1.0))[..., None]
    mask = np.ones((hh, ww, 3), np.float32)
    mask[xx % 4 == 3] *= 0.88
    v = 1 - 0.22 * (((xx / ww - 0.5) * 2) ** 2 * 0.6 + ((yy / hh - 0.5) * 2) ** 2 * 0.8)[..., None] ** 1.5
    out = l2s(np.clip(lin * scan * mask * v * 1.08, 0, 1))
    Image.fromarray((out * 255 + 0.5).astype(np.uint8), 'RGB').save(f'{outdir}/{name}@4x-crt.png')

def stats(idx):
    """Share of the frame at void or the first step of a neutral ramp, and share at the top jewel steps."""
    names = []
    for k, r in RAMP.items():
        for i, c in enumerate(r):
            names.append((k, i, len(r)))
    dark = sum((idx == i).sum() for i, (k, j, n) in enumerate(names)
               if k == 'void' or (j == 0 and k in ('brick', 'iron', 'patina', 'water', 'jade', 'cyan', 'gold', 'magenta', 'crimson')))
    bright = sum((idx == i).sum() for i, (k, j, n) in enumerate(names)
                 if k == 'white' or (k in ('jade', 'cyan', 'gold', 'magenta', 'crimson') and j >= n - 2))
    used = len(np.unique(idx))
    return dark / idx.size, bright / idx.size, used


def rim_mask(mask, ux, uy, thr=0.15):
    """edge pixels of a creature whose outward normal faces the light; one-pixel-thin parts always count"""
    gm = blur(mask.astype(np.float32), 1)
    gy, gx = np.gradient(gm)
    n = np.hypot(gx, gy) + 1e-6
    facing = (-(gx / n) * ux - (gy / n) * uy) > thr
    thin = mask & ((~shift(mask, 1, 0, False) & ~shift(mask, -1, 0, False)) | (~shift(mask, 0, 1, False) & ~shift(mask, 0, -1, False)))
    return (edge_of(mask) & facing) | thin


def cell_net(cell=9.0, seed=5, width=1.05):
    """Voronoi cell edges, slightly warped: the caustic net. In the engine this is a 64x64 tiling
    texture made at boot, sampled with nearest filtering and stepped time."""
    wx = XX + (vnoise(XX, YY, 14.0, seed + 3) - 0.5) * 6
    wy = YY * 1.25 + (vnoise(XX, YY, 14.0, seed + 4) - 0.5) * 6
    gx = np.floor(wx / cell); gy = np.floor(wy / cell)
    d1 = np.full((H, W), 1e9, np.float32); d2 = np.full((H, W), 1e9, np.float32)
    for oy in (-1, 0, 1):
        for ox in (-1, 0, 1):
            cx = (gx + ox + hash2(gx + ox, gy + oy, seed)) * cell
            cy = (gy + oy + hash2(gx + ox, gy + oy, seed + 1)) * cell
            d = np.hypot(wx - cx, wy - cy)
            d2 = np.where(d < d1, d1, np.minimum(d2, d)); d1 = np.minimum(d1, d)
    return (d2 - d1) < width


LUMA = np.array([0.2126, 0.7152, 0.0722], np.float32)

def owner_mix(fams):
    """Light pools do not blend hues: per pixel, the brightest hue family owns the pixel.
    Each family gets its own Bayer phase, so where two are level the border is a one-step dither."""
    keys = list(fams)
    stack = np.stack([fams[k] for k in keys], 0)
    lum = (stack * LUMA).sum(-1)
    for i in range(len(keys)):
        ph = BAYER4[(IY + i) % 4, (IX + 2 * i) % 4]
        lum[i] *= 1 + (ph - 0.5) * 0.30
    own = lum.argmax(0)
    return np.take_along_axis(stack, own[None, ..., None], 0)[0]

def write_emitters(final, E):
    """Organs and growths are written after the grade at their own hue, never tinted by other light."""
    em = E.sum(-1) > 0.02
    final[em] = (E / np.maximum(1.0, E.max(-1, keepdims=True)))[em]
    return final
