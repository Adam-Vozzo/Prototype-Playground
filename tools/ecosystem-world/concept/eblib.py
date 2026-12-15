"""Ebblight concept painter: the shared paint library for the locked reference frames.

Every reference frame in docs/ecosystem-world/refs/ is painted by a script that imports
this module (`from eblib import *`). Nothing here reads an image or a font: numpy + PIL
only. Each function stands for something the WebGL2 engine does per pixel at 320x180, so a
frame painted with it is a frame the engine can reach. The rules these helpers serve are in
docs/ecosystem-world/ART_BIBLE.md; the worked example is ref1_gallery.py.

Sections
   1  frame        W, H, TILE, X, Y, XI, YI, REFS
   2  palette      PAL, RAMPS, LUT_DRY / LUT_ASH / LUT_WET / LUT_DEN, lin, lum, lstar, oklab
   3  dither       BAYER (air), RIPPLE (water), bands
   4  noise        hash01, vnoise, fbm
   5  geometry     rect, disc, ring, ellipse, arch, handwheel, capsule, polyline, line1, path1,
                   poly, shift, erode, dilate, outline, depth_in, blur, normals, sample, sprite
   6  G-buffer     brick_wall, ashlar, iron, rivets_along, verdigris_pipe  (albedo + height)
   7  tide chart   tide_stain, crust_line, mineral_rings, wet_band, gauge_board
   8  layers       far_coords, far_halls, grate, section_cut, dashes
   9  lighting     AMBIENT / STONE / ASH / FOOD / AMBER, visibility, falloff, lamp, organ_radius,
                   organ_lamp, small_lamp, gut_lamps, pool, shaft, relief, desat, own,
                   light_families, air_field, rim_gather, top_rim
  10  water        surface_row, column_shadow, filaments, caustics, water_light, water_ramp,
                   water_body, wet_rule, the wet rule (tank_weight, tank_hold, tank_surface,
                   tank_steps, wet_layers, wet_water), every light stops at the line (R15:
                   dry_light, air_share, dry_pool, layer_map, wet_food, wet_draw, put_wet),
                   mirror_rows, row_wobble, ripple_rings, tide_line
  11  flora        blob, seam_glow, rivet_buttons, bead_strings, flora_emission, put_flora
  12  creatures    player, stud, floater, lintel, shutter, ink_actor, paint_stud,
                   actor_emission, put_player, put_grazers, put_hunter
  13  grade        halo, tonemap, quantise, grade, put
  14  output       save, crop, grey, report, rubric, palette_sheet

The recipe (every frame follows it in this order; see ref1_gallery.py)
   1  geometry     play-plane solids as one bool mask on the 5 px grid; back-wall openings;
                   the machine; foreground
   2  G-buffer     albedo and height: brick_wall, ashlar over stonework, iron and pipes on
                   top; then the tide chart (tide_stain, mineral_rings, wet_band, crust_line,
                   gauge_board)
   3  flora        emitter masks per group: seam_glow, rivet_buttons, bead_strings
   4  actors       player, stud, floater, lintel, shutter: dicts of masks
   5  light        ambient map; shaft (grate light, 3 bands); pool per emitter group and
                   gut_lamps (food light); organ_lamp (amber); S = surface_row; caustics;
                   light_families composes them (hue ownership); air_field for the solids
   6  far halls    far_halls into every opening that the machine does not cover
   7  solids       section_cut; grate bars; ink_actor for hunters; paint_stud
   8  water        wet_water (the one wet rule, sheet to tank; the mirror is inside it), with
                   R15: light terms and pools cut at the line (dry_light, dry_pool), food_lev
                   from wet_food, draw from wet_draw, lid where the room floods past its soffit;
                   motes and specks
   9  grade        flora_emission + actor_emission -> halo; tonemap; grade with one LUT per
                   region and `flat` for far halls, machine and water; then the exact-colour
                   writes: put_flora, tide_line, put_grazers, put_hunter, put_player
  10  output       save(out, NAME) writes NAME.png and NAME@4x.png into the refs folder;
                   report and rubric print the numbers; crop and grey are for looking

Conventions: images are float arrays (H, W, 3). "lin" means linear light, "srgb" means
display values 0..1. Masks are boolean (H, W). Coordinates are frame pixels, y down.
Emitters (E, O, T, C) are never produced by the grade: they are written after it with the
put_* helpers, so they are always the exact palette colour.
"""
import os

import numpy as np
from PIL import Image

# ============================================================================
# 1. FRAME
# ============================================================================
W, H = 320, 180                  # internal resolution: one room is one screen
TILE = 5                         # 64 x 36 tiles
Y, X = np.mgrid[0:H, 0:W].astype(np.float64)
XI = X.astype(np.int64)
YI = Y.astype(np.int64)
REFS = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'docs',
                                     'ecosystem-world', 'refs'))

# ============================================================================
# 2. PALETTE
# ============================================================================
# 39 colours in 10 ramps, dark to light. ART_BIBLE.md holds the usage rules.
PAL = {
    # K ink: section-cut solids, foreground, bodies, unlit wall
    'K0': '#04060a', 'K1': '#0a1016', 'K2': '#121c24', 'K3': '#1b2a33',
    # S stone: cold grate light on any surface, limescale, the cut line
    'S1': '#283a42', 'S2': '#3d5254', 'S3': '#5e736c', 'S4': '#8fa08f', 'S5': '#ccd3b8',
    # A ash: warm grate light of the dry upper works
    'A1': '#2c2229', 'A2': '#47353b', 'A3': '#6d5257', 'A4': '#9d7d7a', 'A5': '#d3b9a7',
    # B brick: true masonry colour, only under the player's light
    'B1': '#2a1311', 'B2': '#4f1f19', 'B3': '#7f3323', 'B4': '#b0532c', 'B5': '#dc8a45',
    # O organ: the player's light itself
    'O1': '#ffb44a', 'O2': '#ffecb0',
    # V patina: verdigris fittings, and any surface under food light
    'V1': '#0b1f1b', 'V2': '#11352c', 'V3': '#1a5442', 'V4': '#2c8160', 'V5': '#5fbf8a',
    # E ebblight: living light. E1-E3 growing, E4 stored (grazer guts)
    'E1': '#2f9c56', 'E2': '#66dc78', 'E3': '#b9f79a', 'E4': '#f3ffd8',
    # W water body
    'W1': '#06111a', 'W2': '#0a2030', 'W3': '#103547', 'W4': '#1a5566', 'W5': '#30808c',
    # T tide: the lit tide line, glints on it, ripple rings. Never caustics, flora or animals
    'T1': '#8cdbe4', 'T2': '#e0fbff',
    # C carmine: sense organs of things that eat the player
    'C1': '#6e1230', 'C2': '#ff3f6c',
}
RAMPS = {
    'K': ['K0', 'K1', 'K2', 'K3'], 'S': ['S1', 'S2', 'S3', 'S4', 'S5'], 'A': ['A1', 'A2', 'A3', 'A4', 'A5'],
    'B': ['B1', 'B2', 'B3', 'B4', 'B5'], 'O': ['O1', 'O2'], 'V': ['V1', 'V2', 'V3', 'V4', 'V5'],
    'E': ['E1', 'E2', 'E3', 'E4'], 'W': ['W1', 'W2', 'W3', 'W4', 'W5'], 'T': ['T1', 'T2'], 'C': ['C1', 'C2'],
}
# Sub-palettes the grade snaps to (the engine builds one 3D LUT for each at boot).
# Emitters (E, O, T, C) are never in a LUT: they are written after the grade with put().
LUT_DRY = RAMPS['K'] + RAMPS['S'] + RAMPS['B'] + RAMPS['V']                # tidal and drowned rows, above the line
LUT_ASH = RAMPS['K'] + RAMPS['A'] + RAMPS['B'] + RAMPS['V']                # dry upper works
LUT_WET = RAMPS['K'] + RAMPS['W'] + RAMPS['V'][:4] + ['S1', 'S2', 'S3'] + RAMPS['B'][:3]   # below the line
LUT_DEN = RAMPS['K'] + RAMPS['B'] + ['S1', 'S2', 'V1', 'V2', 'V3']         # dens: brick and ink only


def hexc(s):
    """'#rrggbb' -> sRGB float triple 0..1."""
    s = s.lstrip('#')
    return np.array([int(s[i:i + 2], 16) for i in (0, 2, 4)], dtype=np.float64) / 255.0


def s2l(c):
    """sRGB 0..1 -> linear."""
    c = np.asarray(c, dtype=np.float64)
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def l2s(c):
    """linear -> sRGB 0..1."""
    c = np.clip(c, 0, 1)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)


def lin(name_or_hex):
    """Linear RGB of a palette name ('S3') or a hex string."""
    return s2l(hexc(PAL.get(name_or_hex, name_or_hex)))


def lum(c):
    """Relative luminance of linear RGB."""
    return c[..., 0] * 0.2126 + c[..., 1] * 0.7152 + c[..., 2] * 0.0722


def lstar(srgb):
    """CIE L* of sRGB 0..1."""
    y = lum(s2l(srgb))
    return np.where(y > 0.008856, 116 * np.cbrt(y) - 16, 903.3 * y)


def oklab(l):
    """Linear RGB -> OKLab."""
    r, g, b = l[..., 0], l[..., 1], l[..., 2]
    a = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b
    m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b
    s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b
    a, m, s = np.cbrt(a), np.cbrt(m), np.cbrt(s)
    return np.stack([0.2104542553 * a + 0.7936177850 * m - 0.0040720468 * s,
                     1.9779984951 * a - 2.4285922050 * m + 0.4505937099 * s,
                     0.0259040371 * a + 0.7827717662 * m - 0.8086757660 * s], -1)


# ============================================================================
# 3. DITHER AND BANDS
# ============================================================================
_B4 = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]], dtype=np.float64)
# Air: crisp 1 px ordered dither.
BAYER = (_B4[YI % 4, XI % 4] + 0.5) / 16.0
# Water: cells 2 px wide with alternate row pairs shifted, so edges break into short
# horizontal dashes. This is the only difference between a dry edge and a wet edge.
RIPPLE = (_B4[YI % 4, ((XI + (YI // 2 % 2)) // 2) % 4] + 0.5) / 16.0


def bands(f, cuts, vals, thr=None, edge=0.03, px=2.0):
    """Cut a 0..1 light term into flat levels. `cuts` are ascending thresholds, `vals` the
    level at or above each cut. Each edge gets an ordered dither at most `px` pixels wide
    (the dither amplitude is limited by the local gradient, as fwidth() would in a shader),
    so a shallow field still ends in a crisp edge and never in a field of checker. Pass
    px=None for water, where wide dashed edges are wanted. No smooth gradient ever leaves
    this function."""
    thr = BAYER if thr is None else thr
    e = edge
    if px is not None:
        gy, gx = np.gradient(f)
        e = np.minimum(edge, np.hypot(gx, gy) * px * 0.5)
    fq = f + (thr - 0.5) * e * 2
    out = np.zeros_like(f, dtype=np.float64)
    for c, v in zip(cuts, vals):
        out = np.where(fq >= c, v, out)
    return out


# ============================================================================
# 4. NOISE
# ============================================================================
def _hash_u32(ix, iy, seed):
    with np.errstate(over='ignore'):
        h = (ix.astype(np.uint32) * np.uint32(374761393) + iy.astype(np.uint32) * np.uint32(668265263)
             + np.uint32(seed) * np.uint32(2246822519))
        h = (h ^ (h >> np.uint32(13))) * np.uint32(1274126177)
        h = h ^ (h >> np.uint32(16))
    return h


def hash01(ix, iy, seed=0):
    """Integer lattice hash -> 0..1. The same hash the engine's bake uses."""
    ix = np.asarray(ix).astype(np.int64) & 0xffffffff
    iy = np.asarray(iy).astype(np.int64) & 0xffffffff
    ix, iy = np.broadcast_arrays(ix, iy)
    return _hash_u32(ix, iy, seed).astype(np.float64) / 4294967295.0


def vnoise(x, y, seed=0):
    """Value noise, smoothstep interpolated, period 1."""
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
    """Fractal value noise, 0..1."""
    v, amp, tot = 0.0, 0.5, 0.0
    for o in range(octaves):
        v = v + amp * vnoise(x * 2 ** o, y * 2 ** o, seed + o * 17)
        tot += amp
        amp *= 0.5
    return v / tot


# ============================================================================
# 5. GEOMETRY
# ============================================================================
# Every mask takes optional x, y coordinate arrays. Pass warped coordinates (see
# far_coords) to redraw the same architecture smaller for a far layer.
def _xy(x, y):
    return (X if x is None else x), (Y if y is None else y)


def empty():
    """An all-False mask."""
    return np.zeros((H, W), bool)


def rect(x0, y0, x1, y1, x=None, y=None):
    """Axis-aligned box, x0 <= x < x1 and y0 <= y < y1."""
    x, y = _xy(x, y)
    return (x >= x0) & (x < x1) & (y >= y0) & (y < y1)


def disc(cx, cy, r, x=None, y=None):
    """Filled circle."""
    x, y = _xy(x, y)
    return np.hypot(x - cx, y - cy) < r


def ring(cx, cy, r0, r1, x=None, y=None):
    """Annulus, r0 <= d < r1."""
    x, y = _xy(x, y)
    d = np.hypot(x - cx, y - cy)
    return (d >= r0) & (d < r1)


def ellipse(cx, cy, rx, ry, x=None, y=None):
    """Filled ellipse."""
    x, y = _xy(x, y)
    return ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1


def arch(cx, half, spring, base, x=None, y=None):
    """Round-headed opening: a rectangle from `base` up to `spring`, then a semicircle.
    The signature opening of the works; segmental and pointed arches are not used."""
    x, y = _xy(x, y)
    return ((np.abs(x - cx) < half) & (y >= spring) & (y < base)) | ((np.hypot(x - cx, y - spring) < half) & (y < spring + 1))


def handwheel(cx, cy, r, spokes=4, rot=0.35, rim=2.5, hub=2.5, spoke=1.0, x=None, y=None):
    """A spoked hand-wheel seen face on: rim `rim` px thick, `spokes` straight spokes
    `spoke` px half-wide, a hub. Curves belong to the machine, far and foreground layers
    only (never to play-plane solids)."""
    x, y = _xy(x, y)
    d = np.hypot(x - cx, y - cy)
    m = ((d >= r - rim) & (d < r)) | (d < hub)
    odd = spokes % 2 == 1
    for k in range(spokes if odd else spokes // 2):
        a = rot + 2 * np.pi * k / spokes
        along = (x - cx) * np.cos(a) + (y - cy) * np.sin(a)
        across = -(x - cx) * np.sin(a) + (y - cy) * np.cos(a)
        m |= (np.abs(across) < spoke) & (d < r - rim / 2) & ((along > 0) | (not odd))
    return m


def capsule(ax, ay, bx, by, ra, rb=None):
    """Tapered capsule from a to b: the engine's chunk-and-bond body primitive."""
    rb = ra if rb is None else rb
    dx, dy = bx - ax, by - ay
    l2 = dx * dx + dy * dy + 1e-9
    h = np.clip(((X - ax) * dx + (Y - ay) * dy) / l2, 0, 1)
    r = ra + (rb - ra) * h
    return np.hypot(X - ax - dx * h, Y - ay - dy * h) < r


def polyline(pts, ra, rb=None):
    """Chain of capsules with radius tapering from ra to rb."""
    rb = ra if rb is None else rb
    m = empty()
    n = len(pts) - 1
    for i in range(n):
        r0 = ra + (rb - ra) * i / n
        r1 = ra + (rb - ra) * (i + 1) / n
        m |= capsule(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], r0, r1)
    return m


def line1(ax, ay, bx, by):
    """One-pixel line (DDA): threads, stays, tines."""
    m = empty()
    n = int(max(abs(bx - ax), abs(by - ay))) + 1
    xs = np.round(np.linspace(ax, bx, n)).astype(int)
    ys = np.round(np.linspace(ay, by, n)).astype(int)
    ok = (xs >= 0) & (xs < W) & (ys >= 0) & (ys < H)
    m[ys[ok], xs[ok]] = True
    return m


def path1(pts):
    """One-pixel polyline through a list of (x, y)."""
    m = empty()
    for a, b in zip(pts[:-1], pts[1:]):
        m |= line1(a[0], a[1], b[0], b[1])
    return m


def poly(pts):
    """Filled polygon (even-odd rule)."""
    m = empty()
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
    """Move an array by whole pixels, filling the uncovered edge."""
    out = np.full_like(a, fill)
    ys0, ys1 = max(0, dy), min(H, H + dy)
    xs0, xs1 = max(0, dx), min(W, W + dx)
    out[ys0:ys1, xs0:xs1] = a[ys0 - dy:ys1 - dy, xs0 - dx:xs1 - dx]
    return out


def erode(m, n=1):
    """Shrink a mask by n pixels (4-neighbour)."""
    for _ in range(n):
        p = np.pad(m, 1, mode='edge')
        m = p[1:-1, 1:-1] & p[:-2, 1:-1] & p[2:, 1:-1] & p[1:-1, :-2] & p[1:-1, 2:]
    return m


def dilate(m, n=1):
    """Grow a mask by n pixels (4-neighbour)."""
    for _ in range(n):
        p = np.pad(m, 1, mode='constant')
        m = p[1:-1, 1:-1] | p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]
    return m


def outline(m):
    """The outermost pixel ring of a mask."""
    return m & ~erode(m)


def depth_in(mask, n=6):
    """0 on the outermost pixel ring of a mask, counting inward up to n. The engine keeps
    this as 'depth into wall' in the G-buffer."""
    d = np.zeros(mask.shape)
    cur = mask.copy()
    for _ in range(n):
        cur = erode(cur)
        d += cur
    return d


def blur(a, r):
    """Separable Gaussian, edge-clamped."""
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
    """Unit vector pointing from inside a mask toward open air (the G-buffer normal)."""
    b = blur(mask.astype(np.float64), r)
    gy, gx = np.gradient(b)
    n = np.hypot(gx, gy) + 1e-6
    return -gx / n, -gy / n


def sample(a, x, y):
    """Nearest-neighbour read with edge clamp."""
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
                out.setdefault(ch, empty())[py, px] = True
    return out


# ============================================================================
# 6. MASONRY AND IRON (albedo + height: the baked G-buffer)
# ============================================================================
# Height convention: 0 = joint, 1 = face, 2 and up = raised fittings (pipes, ribs, rivets,
# crust). relief() turns height into edge light for a lamp.
def brick_wall(bw=10, bh=5, ox=0, oy=0, seed=1, faces=('#874032', '#a05538'), odd=0.72, joint=0.5, x=None, y=None):
    """Running bond on the tile grid: one brick is 10 x 5 px, so the bond is the tile grid.
    Returns (albedo, height, J). J holds the joint masks growth lives in:
    mortar, bed (horizontal joints), perp (vertical joints), hash (per brick 0..1), col, row."""
    x, y = _xy(x, y)
    xi, yi = np.floor(x).astype(np.int64), np.floor(y).astype(np.int64)
    row = np.floor((y - oy) / bh).astype(np.int64)
    xo = (row % 2) * (bw // 2)
    col = np.floor((x - ox + xo) / bw).astype(np.int64)
    lx = (xi - ox + xo) - col * bw
    ly = (yi - oy) - row * bh
    bed = ly == 0
    perp = lx == 0
    mortar = bed | perp
    h = hash01(col, row, seed)
    alb = np.where((h > odd)[..., None], lin(faces[1]), lin(faces[0])) * (0.80 + 0.40 * h)[..., None]
    alb = np.where(mortar[..., None], alb * joint, alb)
    hmap = np.where(mortar, 0.0, 1.0)
    return alb, hmap, {'mortar': mortar, 'bed': bed, 'perp': perp, 'hash': h, 'col': col, 'row': row}


def ashlar(bw=20, bh=10, ox=0, oy=0, seed=5, face='#8f8f80', joint=0.45, x=None, y=None):
    """Dressed stone blocks for piers, lintels and arch rings. Paler and larger than brick.
    Returns (albedo, height, J) like brick_wall."""
    x, y = _xy(x, y)
    xi, yi = np.floor(x).astype(np.int64), np.floor(y).astype(np.int64)
    row = np.floor((y - oy) / bh).astype(np.int64)
    xo = (row % 2) * (bw // 2)
    col = np.floor((x - ox + xo) / bw).astype(np.int64)
    bed = ((yi - oy) - row * bh) == 0
    perp = ((xi - ox + xo) - col * bw) == 0
    mortar = bed | perp
    h = hash01(col, row, seed)
    alb = lin(face) * (0.85 + 0.3 * h)[..., None]
    alb = np.where(mortar[..., None], alb * joint, alb)
    hmap = np.where(mortar, 0.3, 1.5)
    return alb, hmap, {'mortar': mortar, 'bed': bed, 'perp': perp, 'hash': h, 'col': col, 'row': row}


def iron(seed=41, base='#59656b', runs=0.5):
    """Plate iron: near-neutral grey with vertical rust runs (never blotches). Returns albedo."""
    alb = lin(base) * (0.94 + 0.12 * (fbm(X / 17.0, Y / 40.0, seed) > 0.5))[..., None]
    streak = (fbm(X / 2.2, Y / 46.0, seed + 3) > 0.70) & (fbm(X / 30.0, Y / 30.0, seed + 5) > 1 - runs)
    return np.where(streak[..., None], lin('#6b4a36') * 0.8, alb)


def rivets_along(x0, y0, x1, y1, pitch=6, size=2):
    """Rivet heads (size x size) along a horizontal or vertical run, `pitch` px apart."""
    m = empty()
    if y0 == y1:
        for x in range(int(x0), int(x1), pitch):
            m |= rect(x, y0, x + size, y0 + size)
    else:
        for y in range(int(y0), int(y1), pitch):
            m |= rect(x0, y, x0 + size, y + size)
    return m


def verdigris_pipe(alb, hmap, mask, axis='h', colour='#3f9a7c'):
    """Paint a copper pipe run into albedo and height: lit top edge, shaded belly.
    `axis` 'h' for a horizontal run, 'v' for a riser."""
    ys, xs = np.nonzero(mask)
    if len(xs) == 0:
        return alb, hmap
    c = Y if axis == 'h' else X
    lo = np.where(mask, c, 1e9).min(0 if axis == 'h' else 1, keepdims=True)
    hi = np.where(mask, c, -1e9).max(0 if axis == 'h' else 1, keepdims=True)
    t = np.clip((c - lo) / np.maximum(hi - lo, 1), 0, 1)
    shade = np.where(t < 0.2, 1.5, np.where(t > 0.7, 0.5, 1.0))
    alb = np.where(mask[..., None], lin(colour) * shade[..., None], alb)
    hmap = np.where(mask, 2.0, hmap)
    return alb, hmap


# ============================================================================
# 7. THE WALL AS A TIDE CHART
# ============================================================================
def tide_stain(alb, mask, y_high, y_low, tint=(0.62, 0.95, 0.78), dark=0.34, green=0.5):
    """Below the high-water row the wall is stained: darker and greener toward low water."""
    tz = np.clip((Y - y_high) / max(1.0, (y_low - y_high)), 0, 1)
    k = (1.0 - dark * tz)[..., None] * (np.ones(3) * (1 - tz[..., None] * green) + np.array(tint) * tz[..., None] * green)
    return np.where((mask & (Y > y_high))[..., None], alb * k, alb)


def crust_line(y_high, seed=20, x=None, y=None):
    """Limescale crust at the high-water row: one broken 1 px line with a ragged second row.
    The same world height in every room, on every layer, far ones included."""
    x, y = _xy(x, y)
    xi, yi = np.floor(x).astype(np.int64), np.floor(y).astype(np.int64)
    rag = np.round(0.9 * vnoise(x / 9.0, x * 0, seed + 1)).astype(np.int64)
    c = (yi == y_high + rag) & (hash01(xi // 3, 3, seed) > 0.16)
    c |= (yi == y_high + rag + 1) & (hash01(xi // 4, 4, seed) > 0.62)
    return c


def mineral_rings(rows, seed=31, keep=0.5):
    """Older, fainter stillstand lines below the crust: broken 5 px dashes that sag 1 px."""
    m = empty()
    for i, yr in enumerate(rows):
        sag = np.round(1.0 * np.sin(X / 19.0 + seed + i)).astype(np.int64)
        m |= (YI == yr + sag) & (hash01(XI // 5, seed + i, 34) > 1 - keep)
    return m


def wet_band(ys, height=16, seed=7):
    """The band above a falling line that has not dried yet. Ragged top edge. Albedo x 0.7
    and sharper lamp response in the engine."""
    top = ys - height + np.round(2.0 * hash01(XI // 2, 0, seed))
    return (Y >= top) & (Y < ys)


def gauge_board(x0, y0, x1, y1, pitch=5):
    """Enamel staff gauge: a pale board with ruler ticks down one edge, a longer tick every
    second mark. A tick never spans the board (it must not read as a ladder). Ticks only:
    numerals, letters and glyphs are never drawn in the world.
    Returns (board mask, tick mask)."""
    board = rect(x0, y0, x1, y1)
    k = (YI - int(y0)) % (pitch * 2)
    w = x1 - x0
    t = board & (((k == 2) & (XI >= x0 + w // 3)) | ((k == 2 + pitch) & (XI >= x0 + (2 * w) // 3)))
    return board, t


# ============================================================================
# 8. LAYERS AND DEPTH
# ============================================================================
# Far to near: L0 far halls (2 to 3 flat value steps), L1 back wall, L2 machine and
# fixtures, L3 play plane (section-cut solids and animals), L4 water, L5 foreground.
def far_coords(vx, vy, s):
    """Room coordinates seen at scale `s` through the vanishing point (vx, vy). Redraw the
    room's own architecture with the returned (u, v) to get a far hall. The vanishing point
    sits on the tide line, so every far waterline lands on the near one."""
    return vx + (X - vx) / s, vy + (Y - vy) / s


def far_halls(opening, wall_fn, vx, vy, scales=(0.62, 0.38, 0.23, 0.14), lit=None, ramp_lit=('S1', 'S2', 'S3', 'S4'),
              haze='S5', ramp_dark=('K1', 'K2', 'K2', 'K3'), void='K3', crust_y=None, crust_gain=1.45):
    """L0: the room's own arcade redrawn smaller toward the vanishing point (vx, vy), which
    sits on the tide line. `opening` is where the back wall is open; `wall_fn(u, v)` returns
    the wall mask of the arcade for room coordinates (use the geometry masks with x=u, y=v).
    Flat steps only, nearest step darkest: `ramp_lit` (then `haze` beyond the last hall)
    where `lit` is True (grate light reaches the far halls), `ramp_dark` (then `void`)
    elsewhere. Use A1..A5 for the upper works. `crust_y`: the high-water row, drawn across
    every step. No detail, no emitters.
    Returns (colour (H,W,3) linear, step (H,W): 0 nearest .. n = beyond the last hall, -1
    outside `opening`). Write the colour only where the opening is not covered by the
    machine: scene = np.where((opening & ~machine)[..., None], colour, scene)."""
    lit = np.zeros((H, W), bool) if lit is None else lit
    n = len(scales)
    step = np.full((H, W), n)
    col = np.where(lit[..., None], lin(haze), lin(void))
    for i in range(n - 1, -1, -1):                         # far to near: nearer walls cover farther ones
        u, v = far_coords(vx, vy, scales[i])
        wall = wall_fn(u, v)
        c = np.where(lit[..., None], lin(ramp_lit[i]), lin(ramp_dark[i]))
        if crust_y is not None:
            c = np.where(crust_line(crust_y, x=u, y=v)[..., None], c * crust_gain + 0.003, c)
        col = np.where(wall[..., None], c, col)
        step = np.where(wall, i, step)
    return col, np.where(opening, step, -1)


def grate(x0, x1, y0, y1, pitch=7, bar=2, cross=(0.5,)):
    """Roof grate filling a slot in the ceiling: vertical bars `bar` px wide every `pitch`
    px, with cross bars at the given fractions of the height. Draw it in K0 over the lit
    wall behind: the one place a room shows where its grate light comes from."""
    m = rect(x0, y0, x1, y1) & (((XI - int(x0)) % pitch) < bar)
    for f in cross:
        yc = int(round(y0 + (y1 - y0) * f))
        m |= rect(x0, yc, x1, yc + 1)
    return m


def section_cut(solid, air_light, floor='S1', side='K3', under='K2', hatch_pitch=8, rim_colour=(0.36, 0.36, 0.33),
                reach=2.0, hatch='K2', rim_cap=0.30, hidden=None):
    """Play-plane solids drawn as an engineer's section: flat K0 ink with a 45 degree
    hatch (`hatch`, K2 so it survives a phone in daylight), bounded by a cut line. The outer
    ring takes the light of the air beside it (rim_gather), capped at `rim_cap` luminance
    so a lit edge stays on its light's own ramp (amber gives B4/B5, never a pale S step).
    Where there is no light the top edge still shows `floor` (S1; A2 in the upper works),
    side faces `side`, soffits `under`. A room is readable with every light off.
    `air_light` is (H, W, 3) linear: what a neutral surface in the air would receive.
    `hidden`: a mask of engineer's hidden lines (pipes and voids running on inside the
    masonry, see dashes()): drawn K3 with the hatch cleared around them.
    Returns (colour (H,W,3) linear, depth-in-wall)."""
    rim, d = rim_gather(air_light, solid, reach=reach, levels=(1.0, 0.3))
    col = rim * np.array(rim_colour)
    air_up = solid & ~shift(solid, 0, 1, True) & (Y > 0)
    air_dn = solid & ~shift(solid, 0, -1, True) & (Y < H - 1)
    air_lr = solid & (~shift(solid, 1, 0, True) | ~shift(solid, -1, 0, True)) & (X > 0) & (X < W - 1)
    col = np.where(air_up[..., None], col * 1.5, col)
    l = lum(col)[..., None]
    col = col * np.minimum(1.0, rim_cap / (l + 1e-9))
    col = np.where((air_lr & ~air_up)[..., None], np.maximum(col, lin(side)), col)
    col = np.where((air_dn & ~air_lr & ~air_up)[..., None], np.maximum(col, lin(under)), col)
    col = np.where(air_up[..., None], np.maximum(col, lin(floor)), col)
    inside = solid & (d >= 2)
    hatch_m = inside & (d >= 3) & (((XI + YI) % hatch_pitch) == 0)
    col = np.where(inside[..., None], lin('K0'), col)
    if hidden is not None:
        hidden = hidden & inside & (d >= 3)
        hatch_m &= ~dilate(hidden, 1)
        col = np.where(hidden[..., None], lin('K3'), col)
    col = np.where(hatch_m[..., None], lin(hatch), col)
    return col, d


def dashes(x0, y0, x1, y1, on=4, off=3):
    """A dashed 1 px horizontal or vertical line: the engineer's hidden line."""
    if y0 == y1:
        return rect(min(x0, x1), y0, max(x0, x1), y0 + 1) & (((XI - int(min(x0, x1))) % (on + off)) < on)
    return rect(x0, min(y0, y1), x0 + 1, max(y0, y1)) & (((YI - int(min(y0, y1))) % (on + off)) < on)


# ============================================================================
# 9. LIGHTING
# ============================================================================
def visibility(occ, lx, ly, steps=56, start=0.03):
    """1 where the straight path from the pixel to (lx, ly) crosses no occluder. `occ` is a
    float mask of play-plane solids. The engine marches the baked distance field instead
    (at most 14 fetches) and gets the same answer."""
    vis = np.ones((H, W))
    for k in range(steps):
        t = start + (0.985 - start) * k / (steps - 1)
        vis *= 1.0 - sample(occ, X + (lx - X) * t, Y + (ly - Y) * t)
    return vis


def falloff(lx, ly, r):
    """Smooth lamp falloff (1 - (d/r)^2)^2, zero at radius r."""
    d = np.hypot(X - lx, Y - ly) / r
    return np.clip(1 - d * d, 0, 1) ** 2


def wobble(seed=0, amp=0.05, scale=9.0):
    """Band-radius noise so pools are never circles."""
    return (vnoise(X / scale, Y / scale, seed) - 0.5) * 2 * amp


# Light colours (linear RGB). Each family has one material answer (see `light_families`):
# ambient keeps 0.25 of a surface's saturation, grate light 0.2, food light 0, amber 1.
AMBIENT = np.array([0.55, 0.78, 0.95]) * 0.13     # baked cool scalar: unlit wall keeps its courses
STONE = np.array([0.80, 0.93, 0.86])              # cold grate light of the tidal and drowned rows
ASH = np.array([1.00, 0.80, 0.74])                # warm grate light of the dry upper works
FOOD = np.array([0.22, 1.00, 0.50]) * 1.25        # ebblight landing on a surface: turns it verdigris
AMBER = np.array([1.00, 0.56, 0.22])              # the player's organ: shows true materials
SAT = {'ambient': 0.25, 'grate': 0.20, 'food': 0.0, 'amber': 1.0}

LAMP_CUTS = (0.035, 0.16, 0.40, 0.72)       # four bands for analytic lamps
LAMP_VALS = (0.07, 0.20, 0.48, 1.0)
HERO_CUTS = LAMP_CUTS + (0.90,)             # the player's lamp adds a hot core about 12 px across
HERO_VALS = LAMP_VALS + (1.7,)
POOL_CUTS = (0.05, 0.12, 0.26, 0.48, 0.76)  # five bands for baked food light
POOL_VALS = (0.05, 0.13, 0.30, 0.58, 1.0)


def lamp(lx, ly, r, occ, seed=0, steps=56, wob=0.05, thr=None, cuts=LAMP_CUTS, vals=LAMP_VALS):
    """Analytic lamp: smooth falloff, marched shadow against play-plane solids, cut to four
    flat bands with a 9 px noise wobble on the band radii. Because the shadow is marched,
    the pool takes the shape of the architecture around it (a culvert throws a wedge, a
    sill cuts it flat): never place a lamp where the result is a free circle."""
    f = falloff(lx, ly, r) * visibility(occ, lx, ly, steps)
    f = np.where(f > 0, np.clip(f + wobble(seed, wob) * (f > 0.02), 0, 1), 0)
    return bands(f, cuts, vals, thr)


def organ_radius(glow):
    """Reach of the player's organ in px for glow 0..1: 16 + 40 * glow (never fully out)."""
    return 16.0 + 40.0 * float(np.clip(glow, 0, 1))


def organ_lamp(lx, ly, glow, occ, seed=5):
    """The player's lamp: the one hero lamp in a room. Four bands plus a hot core. Multiply
    by about 3 and by AMBER, and give it saturation 1 (true materials)."""
    return lamp(lx, ly, organ_radius(glow), occ, seed=seed, wob=0.04, cuts=HERO_CUTS, vals=HERO_VALS)


def small_lamp(lx, ly, r=7.0, cuts=(0.10, 0.45), vals=(0.4, 1.0)):
    """Unshadowed lamp for stored light (grazer guts): two bands, radius 7 to 10 px. At most
    12 on screen. Belongs to the food family (np.maximum it into the food intensity)."""
    return bands(falloff(lx, ly, r), cuts, vals)


def gut_lamps(actors, r=8.0, gain=0.5):
    """Sum (max) of the small lamps of a list of grazers (dicts with a 'core' mask)."""
    f = np.zeros((H, W))
    for a in actors[:12]:
        ys_, xs_ = np.nonzero(a['core'] | a.get('organ', a['core']))
        if len(xs_):
            f = np.maximum(f, small_lamp(xs_.mean() + 0.5, ys_.mean() + 0.5, r) * gain)
    return f


def pool(emit_mask, r, occ, n=12, seed=0, gain=1.0, wob=0.04, thr=None, steps=40, raw=False, soften=2.5, weight=None):
    """Baked food light for one emitter group: the area light of its emitting pixels,
    blocked by play-plane solids, in five flat bands. Stands for the per-group irradiance
    map the engine solves once per room (cascades at load, never per frame). `r` is the
    reach of one emitting pixel; `gain` scales with how much of the patch is still uneaten;
    `soften` blurs the sampled field before banding so the few samples leave no cusps.
    `weight`: a map giving each emitting pixel its colony's gain (R15: the share of that colony
    still in air). The samples are picked from the whole patch as before and each adds its
    weight, so the field is the engine's sum of gain x map over the patch's colonies: the maps
    are the ones baked at load and only the gains move with the tide. Use dry_pool(), which
    works the weights out and cuts the pool at the line."""
    ys, xs = np.nonzero(emit_mask)
    if len(xs) == 0:
        return np.zeros((H, W))
    order = np.argsort(hash01(xs, ys, seed + 77))
    pick = order[:: max(1, len(order) // n)][:n]
    f = np.zeros((H, W))
    for i in pick:
        k = 1.0 if weight is None else float(weight[ys[i], xs[i]])
        if k <= 0:
            continue
        f += k * falloff(xs[i] + 0.5, ys[i] + 0.5, r) * visibility(occ, xs[i] + 0.5, ys[i] + 0.5, steps)
    f = f / len(pick) * gain
    if soften:
        f = blur(f, soften) * (1 - blur(occ, 0.8) > 0.5)      # an area light has no hard cusps
    f = np.clip(f, 0, 1)
    if raw:
        return f
    f = np.where(f > 0, np.clip(f + wobble(seed, wob) * (f > 0.02), 0, 1), 0)
    return bands(f, POOL_CUTS, POOL_VALS, thr)


def shaft(x0, x1, ytop, slope, occ, steps=90, soft=3.0, x=None, y=None):
    """Baked grate light: parallel rays from a roof slot [x0, x1] at row ytop, leaning
    `slope` px sideways per px down, blocked by play-plane solids. Returns 0..1 before
    banding, 1 in the core. Pass far_coords to get the same shaft in a far hall (then
    `occ` is ignored)."""
    far = x is not None
    x, y = _xy(x, y)
    xs = x - (y - ytop) * slope
    edge = np.minimum(xs - x0, x1 - xs)
    core = np.clip(edge / soft, 0, 1) * (y >= ytop)
    if far or occ is None:
        return core
    vis = np.ones((H, W))
    for k in range(1, steps):
        t = (Y - ytop) * k / steps
        vis *= 1.0 - sample(occ, X - t * slope, Y - t)
    return core * vis


def relief(hmap, lx, ly, k=0.9, lo=0.35, hi=1.9):
    """Lamp relief from the height map: brighter where the surface rises toward the light
    at (lx, ly) (arrays allowed, for parallel light). The engine does this with two reads
    of the depth channel, one or two pixels toward the lamp."""
    gy, gx = np.gradient(hmap)
    dx, dy = lx - X, ly - Y
    d = np.hypot(dx, dy) + 1e-6
    return np.clip(1.0 - k * (gx * dx + gy * dy) / d, lo, hi)


def desat(alb, s):
    """Albedo with saturation s (0 grey, 1 true colour). The material answer to a light:
    the player's lamp uses 1 (true materials), grate light about 0.2, food light 0."""
    g = lum(alb)[..., None]
    return g + (alb - g) * s


def own(contribs, thr=None, close=0.8, floor=None):
    """Hue ownership: the brightest light family owns the pixel. Where the two brightest
    are level (ratio above `close`) a one-step ordered dither decides. Light families never
    blend. `contribs` is a list of (H, W, 3) linear images, one per family. `floor` is the
    ambient image: it shows wherever no family beats it, with a hard edge (ambient never
    dithers against a light, or flat regions fill with checker).
    Returns (image, owner index; -1 where the floor shows)."""
    if floor is not None:
        img, idx = own(contribs, thr, close)
        amb = lum(floor) >= lum(img)
        return np.where(amb[..., None], floor, img), np.where(amb, -1, idx)
    thr = BAYER if thr is None else thr
    L = np.stack([lum(c) for c in contribs], 0)
    order = np.argsort(-L, 0)
    a = order[0]
    b = order[1] if len(contribs) > 1 else order[0]
    la = np.take_along_axis(L, a[None], 0)[0]
    lb = np.take_along_axis(L, b[None], 0)[0]
    t = np.clip((lb / (la + 1e-9) - close) / (1 - close), 0, 1) * 0.5
    idx = np.where(t > thr, b, a)
    stack = np.stack(contribs, 0)
    return np.take_along_axis(stack, idx[None, ..., None], 0)[0], idx


FAMILY_CAP = {'food': 0.36, 'amber': 0.62, 'grate': 0.80}     # luminance caps that keep a family on its ramp


def light_families(alb, fams, ambient=None, thr=None):
    """The composite the engine's lighting pass does. `fams` is a list of
    (intensity (H,W), light colour (3,), saturation kept by the material[, luminance cap]);
    `ambient` an (H, W) scalar map for the baked ambient (or None). Surfaces answer each
    family with their own saturation, then the brightest family owns the pixel (`own`).
    The optional cap (see FAMILY_CAP) limits a family's lit luminance so that a bright
    highlight stays on that family's ramp: food light must stop at V5 and never snap to a
    pale S step.
    Returns (scene (H,W,3) linear, owner index (-1 = ambient))."""
    floor = None if ambient is None else desat(alb, SAT['ambient']) * AMBIENT * ambient[..., None]
    contribs = []
    for f in fams:
        I, col, sat = f[0], f[1], f[2]
        c = desat(alb, sat) * col * I[..., None]
        if len(f) > 3 and f[3] is not None:
            c = c * np.minimum(1.0, f[3] / (lum(c) + 1e-9))[..., None]
        contribs.append(c)
    return own(contribs, thr, floor=floor)


def air_field(lights, thr=None):
    """What a neutral surface standing in the air would receive, ambient excluded: the
    brightest of `lights`, a list of (intensity (H,W), light colour (3,)). Pass the plain
    banded intensities (no wall relief, no layer factors). Feed the result to section_cut
    (the lit outer rings of solids) and to anything else that takes the air's light."""
    return own([np.ones((H, W, 3)) * col * I[..., None] for I, col in lights], thr)[0]


def rim_gather(field, mask, reach=2.0, levels=(1.0, 0.35)):
    """Light a solid's outer pixel rings from the air next to them: read `field` (H, W, 3)
    `reach` px out along the open-air normal. Ring 0 takes levels[0], ring 1 levels[1].
    Returns (light, depth-in-mask)."""
    nx, ny = normals(mask)
    d = depth_in(mask, len(levels) + 2)
    out = np.zeros((H, W, 3))
    for i in range(3):
        out[..., i] = sample(field[..., i], X + nx * (d + reach), Y + ny * (d + reach))
    k = np.zeros((H, W))
    for i, lv in enumerate(levels):
        k = np.where(d == i, lv, k)
    return out * k[..., None], d


def top_rim(body, light01, ldir=(0.0, -1.0), seed=91, gap=0.25, facing=0.55):
    """The single rim an animal gets in the dry rule: outline pixels that face the light
    (`ldir`, a unit-ish vector pointing from the animal toward the light; up is (0, -1)),
    where `light01` (a 0..1 map, usually the banded shaft) reaches them. Broken by a hash so
    it reads as wet highlights, not an outline. Never rim both sides of a limb."""
    nx, ny = normals(body, 1.2)
    ln = float(np.hypot(*ldir)) + 1e-9
    dot = (nx * ldir[0] + ny * ldir[1]) / ln
    return outline(body) & (dot > facing) & (sample(light01, X + nx * 2, Y + ny * 2) > 0.3) & (
        hash01(XI, YI, seed) > gap)


# ============================================================================
# 10. WATER
# ============================================================================
def row_of(a, y, r=2.0):
    """One row of a 2D map, blurred along x: how much of that light reaches the line."""
    y = int(np.clip(y, 0, H - 1))
    return blur(np.tile(a[y][None, :], (H, 1)), r)[0]


def surface_row(ys, parts, floor=0.2, cap=1.4):
    """S(x): the light arriving at the tide line per column. `parts` is a list of
    (map, rows_above_line, gain). In the engine this is a 160 x 1 CPU row uploaded each
    frame; it drives the line, the caustics, the water light and the AI."""
    S = np.full(W, floor)
    for a, up, g in parts:
        S = S + g * row_of(a, ys - up)
    return np.clip(S, 0, cap)


def column_shadow(body, ys):
    """How much of each column a body blocks below the line, 0..1. Multiply S(x) by
    (1 - k * this): a big animal dims the line and the vault before it arrives. The same
    row darkens the water under it, so no lamp ever has to march against an animal."""
    under = body & (Y > ys)
    return np.clip(under.sum(0) / 12.0, 0, 1)


def filaments(seed=0, phase=0.0, pitch=4.0, gate=0.42):
    """Water light thrown on a wall: short wavering horizontal filaments, 0..1. The engine
    reads a 64 x 64 tile twice (min) and gates it with a 160 px noise so the repeat never
    shows; time steps at 10 Hz."""
    warp = 4.0 * fbm(X / 21.0, Y / 9.0, seed) + 1.5 * np.sin(X / 9.0 + phase + Y / 13.0)
    fil = np.abs(np.sin((Y + warp) * (np.pi / pitch))) ** 6
    g = fbm(X / 7.0 + phase, Y / 4.0, seed + 7)
    return np.clip(fil * np.clip((g - gate) * 6.0, 0, 1), 0, 1)


def caustics(S, ys, reach=20, seed=9, phase=0.0, pitch=4.0, gate=0.45, below=False, floor=0.2):
    """Caustic filaments scaled by S(x), in two bands (0.5, 1.0). Above the line they climb
    `reach` px up the wall; with below=True they fall `reach` px down through the water.
    Use the result as a gain on whatever light already owns the pixel
    (lit *= 1 + k * caustics): water light has no hue of its own, it is the light that
    reached the line, thrown back. Columns where only the floor light reaches the line get
    none. Caustics are short horizontal dashes only: that is how they differ from food,
    which has joints and verticals."""
    S2 = np.tile(S[None, :], (H, 1))
    if below:
        rise = np.clip(1 - (Y - ys) / float(reach), 0, 1) * (Y > ys)
    else:
        rise = np.clip(1 - (ys - Y) / float(reach), 0, 1) * (Y < ys)
    c = filaments(seed=seed, phase=phase, pitch=pitch, gate=gate) * rise ** 0.6 * np.clip((S2 - floor) * 1.3, 0, 1)
    return bands(c, (0.25, 0.6), (0.5, 1.0), edge=0.02, px=None)


def water_ramp(light01, thr=None, cuts=(0.07, 0.22, 0.45, 0.75), edge=0.05, px=3.0):
    """In-scatter: a 0..1 water light term cut onto the W ramp. Water is flat bands; the
    ripple dither only breaks each band edge into dashes, at most `px` rows deep (px=None
    lets the dither fill shallow gradients, which reads as a screen-door: avoid).
    Returns (colour (H,W,3) linear, band 0..4)."""
    thr = RIPPLE if thr is None else thr
    b = bands(np.clip(light01, 0, 1), cuts, (1, 2, 3, 4), thr=thr, edge=edge, px=px)
    col = np.zeros((H, W, 3)) + lin('W1')
    for lv, c in zip((1, 2, 3, 4), ('W2', 'W3', 'W4', 'W5')):
        col = np.where((b >= lv)[..., None], lin(c), col)
    return col, b


def water_light(S, ys, shaft01=None, base=0.10, k_line=0.42, k_shaft=0.25):
    """The 0..1 light term of the water body for water_ramp: a thin skin under the line
    everywhere, the surface row S(x) dying over about 10 px, and grate light reaching
    deeper. Gives W5 for a pixel or two under a lit line, then W4, W3, W2 in level bands."""
    depth = np.clip(Y - ys, 0, None)
    S2 = np.tile(S[None, :], (H, 1))
    wl = base * np.exp(-depth / 6.0) + S2 * k_line * np.exp(-depth / 10.0)
    if shaft01 is not None:
        wl = wl + shaft01 * k_shaft * np.exp(-depth / 40.0)
    return wl * (Y > ys)


def water_body(S, ys, shaft01=None, food01=None, food_depth=16.0, food_cuts=(0.10, 0.28, 0.55), **kw):
    """The water body of a sheet (wet_water at tau 0 builds the same thing; kept for
    direct use): water_light cut to the W ramp, turned V1-V3 where
    food light (`food01`, the banded food intensity map) enters it. Extra keywords go to
    water_light. Returns (colour (H,W,3) linear, band 0..4)."""
    wcol, wband = water_ramp(water_light(S, ys, shaft01, **kw))
    if food01 is not None:
        depth = np.clip(Y - ys, 0, None)
        fw = bands(food01 * np.exp(-depth / food_depth), food_cuts, (1, 2, 3), thr=RIPPLE, edge=0.05, px=3.0)
        for lv, c in zip((1, 2, 3), ('V1', 'V2', 'V3')):
            wcol = np.where(((fw >= lv) & (wband < lv + 1))[..., None], lin(c), wcol)
    return wcol, wband


def tide_line(out, names, ys, cols, S, bodies=None, lit=0.40, glint=0.95, rings=None, lift=None):
    """Write the tide line after the grade: one row across every water column (`cols`, a
    bool row of length W or an (H, W) mask), broken only where a body stands in it. W5
    where unlit, T1 where S(x) > `lit`, T2 where S(x) > `glint` or a ripple ring sits
    (`rings`, from ripple_rings); W1 on the row beneath. `lift` (int row of length W, 0..3)
    raises the line over a large body under it and breaks it into T2 dashes.
    Returns the mask of line pixels written."""
    cols = np.asarray(cols)
    cols = cols if cols.ndim == 1 else cols.any(0)
    bodies = empty() if bodies is None else bodies
    lift = np.zeros(W, int) if lift is None else np.asarray(lift).astype(int)
    row = ys - lift
    line = (YI == row[None, :]) & cols[None, :] & ~bodies
    S2 = np.tile(np.asarray(S)[None, :], (H, 1))
    put(out, names, line, 'W5')
    put(out, names, line & (S2 > lit), 'T1')
    hot = line & (S2 > glint)
    if rings is not None:
        hot |= line & rings
    hot |= line & (lift[None, :] > 0) & ((XI // 2) % 2 == 0)
    put(out, names, line & (lift[None, :] > 0) & ~hot, 'W5')
    put(out, names, hot, 'T2')
    put(out, names, (YI == row[None, :] + 1) & cols[None, :] & ~bodies, 'W1')
    return line


def wet_rule(img, under, wcol, ys, solid, sdepth, actors=None, murk=0.72, mirror_depth=18, tint=(0.5, 0.85, 0.9),
             mirror_mask=None):
    """The compositor of the wet rule (call wet_water(), which feeds it; use this directly only
    with a water colour you built yourself). `img` is the lit scene (linear) before
    water; `under` the mask of water pixels; `wcol` the water colour per pixel.
    Surfaces behind the water show through at (1 - murk), tinted (`murk` is a scalar or an
    (H, W) map). Solids are ink with an edge that takes the water's light; their top edge
    (the bed) a little more. `actors` (a mask) are flat K1 silhouettes: under the line a
    thing is seen because it blocks lit water. Bright things above the line leave mirror
    dashes, only inside `mirror_mask` when one is given (no mirror where there is no free
    surface, e.g. under a slab).
    Returns the image with the `under` pixels replaced."""
    murk = np.zeros((H, W)) + murk
    actors = empty() if actors is None else actors
    wet = img * (1 - murk[..., None]) * np.array(tint) + wcol * murk[..., None]
    bed_top = solid & ~shift(solid, 0, 1, True) & under
    wet = np.where(solid[..., None], lin('K0'), wet)
    wet = np.where((solid & (sdepth == 0))[..., None], np.maximum(wcol * 0.45, lin('K1')), wet)
    wet = np.where(bed_top[..., None], np.maximum(wcol * 0.85, lin('W2')), wet)
    wet = np.where(actors[..., None], lin('K1'), wet)
    if mirror_depth:
        mir, mw = mirror_rows(img + 0.0, ys, depth=mirror_depth, squash=2.0)
        mw = mw * ~(solid | actors) * (lum(mir) > 0.05)
        if mirror_mask is not None:
            mw = mw * mirror_mask
        wet = np.where((mw > 0.25)[..., None], mir * 0.62, wet)
    return np.where(under[..., None], wet, img)


# -- THE WET RULE (R3). One function, wet_water(), paints everything below a line in every room.
#    ref-1's sheet (murk over a lit wall) and ref-2's tank (everything behind the water a
#    flat step of the tank band) are the same rule at two water-column heights. Two
#    continuous variables drive it:
#      d    depth below the line, per pixel: absorbs the line's light over 10 px, grate light
#           over 40, the far halls' tank light over 40 (water_light and the tank term)
#      h    height of the water column in px (`column`): from the line to the floor of the
#           pool the pixel belongs to. One value for the whole pool (or a row per column,
#           smoothed along x), so a bed standing in the water draws no seam. Through
#           tau = tank_weight(h) it fades the tank in. tau = 0 up to
#           SHEET_H (ref-1's 25 px sheet, ref-3's pit, ref-5's two sheets, ref-6's 15 px),
#           1 from TANK_H (one e-fold of the tank light: ref-4's 42 px gallery, ref-5's 70 px
#           flood, ref-2's 127 px cistern). A 30 px sump at the lowest ebb sits at tau 0.26.
#    What tau does. Every term moves band edges, never a whole layer at once, and never
#    fills an area with dither: at any tau the water is flat bands with ripple-dashed edges.
#      light   water_light(d) + tau * hold(d), floored at TANK_FLOOR * tau; hold is the far
#              halls' baked scalar min(1.5 exp(-d/40), 0.70) (a room may bake its own)
#      steps   at full tank a layer behind the water sits `steps` bands below the band in
#              front of it (TANK_STEPS: nearest far hall 2, farther ones 1, back wall and
#              near piers 3, machine 4). In between, the steps come up from the bed:
#              floor(steps * clamp(2 tau - 1 + d/h, 0, 1)) (tank_steps), so each step is a
#              level edge that starts at the bed and climbs to the line as the column grows
#      murk    lerp(murk_sheet, murk_tank, tau) (MURK_SHEET, MURK_TANK by layer)
#      food    (before R15) the food light entering the water died over 16 px in a sheet and
#              not at all in a tank: food * lerp(exp(-d/16), 1, tau). R15 removed it: no light
#              lands under the line, and food there is wet_food's halo and tint (block below)
#      line    S(x) + 0.30 tau (tank_surface): the lit tank lights its own line
#    Solids in the water take the band where they stand (no step), keep their section hatch
#    (`hatch`) and take the water's light on their edges; animals are flat K1; mirror dashes
#    where the surface is free.
SHEET_H, TANK_H = 25.0, 40.0
TANK_FLOOR = 0.09                     # a tank's deepest water never falls below W2
TANK_STEPS = {'far0': 2, 'far': 1, 'wall': 3, 'machine': 4}
MURK_SHEET = {'far': 1.0, 'wall': 0.72, 'machine': 0.80}
MURK_TANK = {'far': 1.0, 'wall': 0.42, 'machine': 0.30}
W_RAMP = np.stack([lin(n) for n in RAMPS['W']])
V_RAMP = np.stack([lin(n) for n in ('V1', 'V2', 'V3')])


def tank_weight(column):
    """tau, 0..1: how much of the tank the water holds, from the height of its column (px,
    line to bed; a scalar, or one value per column, smoothed along x so that a bed face
    never draws a seam in the water). Smoothstep from SHEET_H to TANK_H."""
    t = np.clip((np.asarray(column, dtype=np.float64) - SHEET_H) / (TANK_H - SHEET_H), 0, 1)
    return t * t * (3 - 2 * t)


def tank_hold(depth):
    """The far halls' own light in a tank: a baked scalar dying over 40 px of depth, held at
    0.70 so it never passes the W5 cut (W4 for 48 px under the line, then W3, then W2)."""
    return np.minimum(1.5 * np.exp(-depth / 40.0), 0.70)


def tank_surface(S, column):
    """S(x) of a tank: the lit tank lights its own line, S + 0.30 tau (ref-2 and ref-4 at
    tau 1). Use it wherever S feeds the line and the water, so the line brightens with the
    column instead of jumping."""
    tau = tank_weight(column)
    return S + 0.30 * tau if np.ndim(tau) else (S + 0.30 * float(tau) if tau > 0 else S)


def tank_steps(tau, steps, depth, column):
    """How many bands each pixel's layer has dropped behind the water: 0 in a sheet, `steps`
    in a tank. In between the steps come up from the bed: floor(steps * t) with
    t = clamp(2 tau - 1 + d / h, 0, 1), so at tau 0.5 the bed has every step and the line
    none, and each step is a level edge climbing through the column. The edge is broken by
    the ripple matrix over 3 rows at most. Never floor(tau * steps + RIPPLE): that stipples
    a whole layer for as long as tau stays between 0 and 1 (a sump holds 0.26 all through
    low slack), and far halls, machine and water are flat."""
    h = np.maximum(np.asarray(column, dtype=np.float64), 1.0)
    h = h if h.ndim == 0 else h[None, :]
    k = np.zeros((H, W)) + steps
    t = np.clip(2.0 * tau - 1.0 + np.clip(depth / h, 0, 1), 0, 1)
    return np.floor(k * t + RIPPLE * np.minimum(1.0, 3.0 * k / h))


def wet_layers(far=None, machine=None, far_step=None, wall_steps=None):
    """Per-pixel layer data for wet_water(): (steps, murk_sheet, murk_tank) from the masks of far
    halls and machine. `far_step` (from far_halls) puts the nearest far hall 2 bands
    under the band in front of it and the rest 1; `wall_steps` overrides the back wall's 3."""
    far = empty() if far is None else far
    machine = empty() if machine is None else machine
    ws = TANK_STEPS['wall'] if wall_steps is None else wall_steps
    if far_step is None:
        fk = TANK_STEPS['far0']
    else:                                 # the 4th hall and the haze beyond the last are the tank itself
        fk = np.select([far_step == 0, far_step <= 2], [TANK_STEPS['far0'], TANK_STEPS['far']], 0)
    steps = np.where(far, fk, np.where(machine, TANK_STEPS['machine'], ws))
    ms = np.where(far, MURK_SHEET['far'], np.where(machine, MURK_SHEET['machine'], MURK_SHEET['wall']))
    mt = np.where(far, MURK_TANK['far'], np.where(machine, MURK_TANK['machine'], MURK_TANK['wall']))
    return steps, ms, mt


# -- EVERY LIGHT STOPS AT THE LINE (RULINGS R15 and its three follow-ups). The engine's
#    composite (gfx/shaders/composite.ts floraNear, common.ts wetDraw) does exactly this; these
#    helpers are its painter side, and every frame with a line uses them.
#      dry      above the line light lands on things (pools on brick, iron, copper). Below it
#               no light lands on anything, for any owner (food, organ, carmine, ash): no pool
#               and no wash under water. dry_light() zeros a light term under the line, and the
#               lit scene handed to wet_water() carries the ambient floor only there.
#      pools    a pool is cut at the line exactly as the organ's is (R12): dry_pool() lights
#               what is above the line, and a colony the tide has covered has lost its pool.
#               A colony's map is baked once and keeps its shape; the tide only moves its
#               gain, the share of its emitters still in air (air_share), so a pool dims and
#               goes out as the water climbs. The line itself takes the light of the air just
#               above it through S(x), as before.
#      emitters under the line a light is seen as itself: the emitter's own pixels in its
#               owner's ramp, plus a halo of lit water 1 px wide (wet_food level 3, V3), and
#               no bloom on wet pixels (halo(under=...)).
#      colony   a colony tints only the solid it grows on, within 3 px of its emitters: levels
#               2 (V2, 2 px out) and 1 (V1, 3 px out) on the emitter's own layer, wall or
#               machine; never a far layer, never a play-plane solid. Each level shows only
#               where it is at least as bright as the water's band there.
#      machine  a machine (or a copper pipe) under the line keeps its drawing: where the tank
#               has taken its last step it is drawn flat in the darkest steps of its wet ramp,
#               K1 V1 V2: cut lines, grooves and a shaded belly K1, plate V1, ribs, rims,
#               flanges and bolt heads V2 (wet_draw, from the albedo and height the bake
#               holds; no light is read). Flat ink is for bodies. Piers and masonry keep the
#               wall's rule: ink with faint courses through the murk (three steps down).
#      far      far is far for every light: no far hall takes any owner's light, above or
#               below the line (wet_food gives a far layer level 3 only where an emitter
#               touches it, the lit water round the emitter, never a tint).
#      flood    lit water is what a flood is made of: its middle values are the water's own
#               bands between dark piers and the far bays behind them, never a wash. A room
#               flooded past its soffit keeps those bands: the tank's own light counts its
#               depth from the lid once the line stands above it (wet_water(lid=)), while the
#               line's skin and S(x) die with the real depth.
#      mirror   the mirror is not light landing: it stays, in the hue of what it mirrors
#               (amber's dashes B1-B3, food's V, a grate's S; unlit masonry on the water's
#               own ramp). A painter that turns S to V under the line does it for food only.
R15_RING1 = [(-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (1, -1), (-1, 1), (1, 1)]
R15_RING2 = [(-2, 0), (2, 0), (0, -2), (0, 2), (-2, -1), (2, -1), (-2, 1), (2, 1), (-1, -2), (1, -2), (-1, 2), (1, 2)]
R15_RING3 = [(-2, -2), (2, -2), (-2, 2), (2, 2), (-3, 0), (3, 0), (0, -3), (0, 3)]
LAY_WALL, LAY_MACHINE, LAY_FAR, LAY_SOLID = 0, 1, 2, 3
WET_DRAW_IRON_CUT = 0.058             # albedo luminance under this: a groove, a split line, a belly edge (K1)
WET_DRAW_IRON_UP, WET_DRAW_UP_H = 0.14, 1.9    # this bright and this proud: rib, rim, flange, bolt (V2)
WET_DRAW_COPPER_CUT, WET_DRAW_COPPER_UP, WET_DRAW_FLANGE_H = 0.75, 1.25, 2.4


def dry_light(I, under):
    """R15: a light term (any owner) with nothing landing under the line."""
    return I * ~under


def air_share(emit_mask, under, groups=None):
    """R15: the gain the tide leaves each colony of a pool, as a map over its emitting pixels:
    the share of the colony's pixels still in air (1 dry, 0 covered). `groups` lists the
    colonies' masks (a growth point's seam, a machine's rivet field, a string); emitters in none
    of them make one more colony together. The engine holds one gain per emitter group and
    multiplies it by the same share (the group's dry pixel count over its count, off the CPU
    copy of the line): nothing is baked again."""
    k = np.zeros((H, W))
    rest = emit_mask.copy()
    for g in ([] if groups is None else groups):
        g = g & emit_mask
        if g.any():
            k = np.where(g, float((g & ~under).sum()) / float(g.sum()), k)
        rest &= ~g
    if rest.any():
        k = np.where(rest, float((rest & ~under).sum()) / float(rest.sum()), k)
    return k


def dry_pool(emit_mask, r, occ, under, groups=None, **kw):
    """R15: pool() for colonies the tide may cover. A pool is cut at the line as the organ's is,
    and "a colony the tide has covered has lost its pool": each colony's map keeps its baked
    shape and takes the share of its emitters still in air as a gain (air_share), so the pools
    dim and go out as the water climbs and never change shape. Same keywords as pool()."""
    return pool(emit_mask, r, occ, weight=air_share(emit_mask, under, groups), **kw) * ~under


def _nb(m, offs):
    out = empty()
    for dx, dy in offs:
        out |= shift(m, dx, dy, False)
    return out


def layer_map(solid, far=None, machine=None):
    """The layer of every pixel for wet_food: LAY_SOLID, LAY_FAR, LAY_MACHINE, else LAY_WALL."""
    far = empty() if far is None else far
    machine = empty() if machine is None else machine
    return np.select([solid, far, machine], [LAY_SOLID, LAY_FAR, LAY_MACHINE], LAY_WALL)


def wet_food(flora, under, layer, beads=None):
    """R15: the food level 0..3 of every wet pixel, from the emitters themselves (the engine's
    floraNear). `flora`: the emitting pixels of colonies (seam beads and buds, buttons and their
    blooms: E pixels on the back plane); `beads`: drawn emitters that are not a colony (beads on
    a thread, a gut window): they give the halo only. `layer`: layer_map().
      3  an emitter touches the pixel (Chebyshev 1), whatever it stands on: the halo of lit water
      2  a colony pixel on the same layer 2 px away (wall or machine only)
      1  ... 3 px away
    Pass the result to wet_water(food_lev=...)."""
    beads = empty() if beads is None else beads
    near = flora | beads
    lev = np.where(_nb(near, R15_RING1), 3, 0)
    for lay in (LAY_WALL, LAY_MACHINE):
        own_l = layer == lay
        em = flora & own_l
        lev = np.where((lev == 0) & own_l & _nb(em, R15_RING2), 2, lev)
        lev = np.where((lev == 0) & own_l & _nb(em, R15_RING3), 1, lev)
    return np.where(under, lev, 0).astype(int)


def wet_draw(alb, hmap, iron, copper=None, copper_base=None):
    """R15, "a machine under water keeps its drawing": the step of the machine's wet ramp each
    pixel of iron (or copper) is drawn in once the tank has made it ink: 0 K1 (a groove, a cut
    line, a pipe's belly), 1 V1 (plate), 2 V2 (rib, rim, flange, bolt head); -1 elsewhere. Read
    from the albedo's luminance and the height map, never from light (the engine's wetDraw).
    `copper_base`: the luminance of the pipe's base colour (its belly is under 0.75 of it, its
    lit top over 1.25). Pass the result to wet_water(draw=...)."""
    la = lum(alb)
    d = np.full((H, W), -1, int)
    d = np.where(iron, np.where(la < WET_DRAW_IRON_CUT, 0, np.where((la >= WET_DRAW_IRON_UP) & (hmap >= WET_DRAW_UP_H), 2, 1)), d)
    if copper is not None:
        rel = la / float(copper_base)
        d = np.where(copper, np.where((hmap >= WET_DRAW_FLANGE_H) | (rel >= WET_DRAW_COPPER_UP), 2,
                                      np.where(rel < WET_DRAW_COPPER_CUT, 0, 1)), d)
    return d


def wet_water(img, under, ys, column, S, solid, sdepth, lift=None, steps=None, murk=None, shaft01=None, food01=None,
        step01=None, hold=None, extent=None, opaque=None, actors=None, mirror_depth=18, mirror_mask=None,
        hatch=None, tint=(0.5, 0.85, 0.9), food_lev=None, draw=None, lid=None):
    """THE WET RULE: everything below the line, from a sheet over a lit floor to a lit tank
    under a dark lid (see the block above for the rule; R3, art bible section 6).
    img       the lit scene before water (linear); under: the water pixels
    ys        the line row (int); `lift` (int per column, 0..3) raises it over a big body
    column    height of the water column in px (scalar or per column): sets tau
    S         S(x), the light reaching the line (surface_row)
    steps     per-pixel bands a layer drops at full tank (wet_layers; tank_steps brings them in); default the wall's 3
    murk      (murk_sheet, murk_tank) maps or scalars, or one map for every tau
    shaft01   grate light reaching into the water (dies over 40 px)
    food01    before R15 only (ref-3's pit and ref-5's sheet, locked before the ruling): the banded
              food intensity, turning the water V1-V3 where it is brighter. A wash: never with a
              frame painted under R15, which passes food_lev instead
    food_lev  R15: wet_food()'s level 0..3 per pixel (the 1 px halo of lit water, a colony's
              tint on its own solid within 3 px); V1-V3 wherever it is at least as bright as the
              band the pixel shows. The scene `img` must carry the ambient only under the line
    draw      R15: wet_draw()'s machine drawing; where a machine's layer has fallen to band 0
              (ink) it is drawn K1 / V1 / V2 instead, and a food level over it wins
    lid       R15, "lit water is what a flood is made of": the row of the pool's lid (its soffit;
              a scalar or one row per column). Where the line stands above it the tank's own
              light (`hold`) and the shaft count their depth from the lid, so a room flooded past
              its soffit keeps ref-2's bands under the lid instead of sinking to W2. What the
              line itself gives (the skin, S(x)) and the layers' steps still count from the line
    step01    one extra flat band where it passes 0.20 (a roof well's wedge in a tank)
    hold      the room's own baked tank light (default tank_hold(depth)), times tau
    extent    where the water's light field exists (default: everything below the line)
    opaque    water that hides what is behind it (a skin over a lid): murk 1, no step
    mirror_*  depth of the mirror dashes (0: none) and where the surface is free
    hatch     the section_cut colour: restores the hatch inside solids under the water. This is
              the rule (ref-2, 4, 6, 7 and the engine); ref-1 and ref-3 were locked without it,
              so their thin bed strips stay plain K0
    Returns (image, info) with info = {'tau', 'light', 'band', 'lev', 'col', 'depth'}:
    `band` is the band in front, `lev` the band each pixel shows after its layer's step."""
    tau = float(np.max(tank_weight(column))) if np.ndim(column) == 0 else tank_weight(column)[None, :]
    lift = np.zeros(W, int) if lift is None else np.asarray(lift).astype(int)
    ysc = ys - lift
    depth = np.clip(Y - ysc[None, :], 0, None)
    if lid is None:
        depth_t = depth
        wl = water_light(S, ysc[None, :], shaft01)
    else:                                  # the tank's light and the shaft count from the lid where the line is above it
        lid_row = np.zeros(W) + np.asarray(lid, dtype=np.float64)
        depth_t = np.clip(Y - np.maximum(ysc, lid_row)[None, :], 0, None)
        wl = water_light(S, ysc[None, :], None)
        if shaft01 is not None:
            wl = wl + shaft01 * 0.25 * np.exp(-depth_t / 40.0) * (Y > ysc[None, :])
    if np.any(tau > 0):
        wl = wl + tau * (tank_hold(depth_t) if hold is None else hold)
        wl = np.maximum(wl, TANK_FLOOR * tau)
    if extent is not None:
        wl = wl * extent
    wcol, band = water_ramp(wl)
    if step01 is not None:
        band = np.clip(band + bands(step01, (0.20,), (1,), thr=RIPPLE, edge=0.04, px=3.0), 0, 4)
    band = band.astype(int)
    k = tank_steps(tau, TANK_STEPS['wall'] if steps is None else steps, depth, column)
    if opaque is not None:
        k = np.where(opaque, 0, k)
    lev = np.clip(band - k, 0, 4).astype(int)
    col = W_RAMP[lev]
    if food_lev is not None:
        fb = np.asarray(food_lev).astype(int)
        fed = np.where((fb > 0) & (lev < fb + 1), fb, 0)
        fed_s = np.where((fb > 0) & (band < fb + 1), fb, 0)          # solids stand in the band in front
        if draw is not None:                                            # the flooded machine keeps its drawing
            dz = np.where((draw >= 0) & (lev == 0) & ~solid, draw, -1)
            fed = np.where(dz >= 0, np.maximum(dz, fed), fed)
            col = np.where((dz == 0)[..., None] & (fed == 0)[..., None], lin('K1'), col)
        col = np.where((fed > 0)[..., None], V_RAMP[np.maximum(fed - 1, 0)], col)
        scol = np.where((fed_s > 0)[..., None], V_RAMP[np.maximum(fed_s - 1, 0)], W_RAMP[band])
    elif food01 is not None:
        fd = np.exp(-depth / 16.0)
        if np.any(tau > 0):
            fd = (1 - tau) * fd + tau * 1.0
        fw = bands(food01 * fd, (0.10, 0.28, 0.55), (1, 2, 3), thr=RIPPLE, edge=0.05, px=3.0)
        fed, fed_s = np.zeros((H, W), int), np.zeros((H, W), int)
        for lv in (1, 2, 3):
            fed = np.where((fw >= lv) & (lev < lv + 1), lv, fed)
            fed_s = np.where((fw >= lv) & (band < lv + 1), lv, fed_s)        # solids stand in the band in front
        col = np.where((fed > 0)[..., None], V_RAMP[np.maximum(fed - 1, 0)], col)
        scol = np.where((fed_s > 0)[..., None], V_RAMP[np.maximum(fed_s - 1, 0)], W_RAMP[band])
    else:
        scol = W_RAMP[band]
    if murk is None:
        murk = (MURK_SHEET['wall'], MURK_TANK['wall'])
    if isinstance(murk, tuple):
        m_s, m_t = murk
        m = m_s if not np.any(tau > 0) else (1 - tau) * m_s + tau * m_t
    else:
        m = murk
    m = np.zeros((H, W)) + m
    if opaque is not None:
        m = np.where(opaque, 1.0, m)
    out = wet_rule(img, under, np.where(solid[..., None], scol, col), ys, solid, sdepth, actors=actors, murk=m,
                   mirror_depth=mirror_depth, tint=tint, mirror_mask=mirror_mask)
    if hatch is not None:
        out = np.where((solid & under & (sdepth >= 2))[..., None], hatch, out)
    exact = np.full((H, W), '', dtype='<U2')
    if food_lev is not None:
        # R15: the halo, the colony tint and the machine's drawing are flat exact steps (the engine
        # writes them as exact colours: no murk, no mirror, no tonemap). put_wet() writes them
        # after the grade
        act = empty() if actors is None else actors
        ring = solid & (sdepth == 0)
        for lv, nm in ((1, 'V1'), (2, 'V2'), (3, 'V3')):
            exact = np.where(~solid & (fed == lv), nm, exact)
            exact = np.where(ring & (fed_s == lv), nm, exact)
        if draw is not None:
            exact = np.where(~solid & (dz == 0) & (fed == 0), 'K1', exact)
        exact = np.where(under & ~act, exact, '')
    return out, {'tau': tau, 'light': wl, 'band': band, 'lev': lev, 'col': col, 'depth': depth, 'exact': exact}


def put_wet(out, names, info, keep=None):
    """R15: write wet_water's exact steps after the grade (the 1 px halo of lit water, a colony's
    tint on its own solid, a flooded machine's drawing). `keep` masks out what stands in front."""
    keep = np.ones((H, W), bool) if keep is None else keep
    for nm in ('K1', 'V1', 'V2', 'V3'):
        put(out, names, (info['exact'] == nm) & keep, nm)


# -- Round 3 (R16, "After the references were repainted"). Two helpers the round-3 repaint of
#    ref-5's flood strip needed and eblib lacked. wet_food() above is left as it is: ref-2, ref-6
#    and ref-7 were accepted painted with it (bringing them to wet_food_r16 is the reference owner's
#    repaint, not a helper's change).
def wet_food_r16(flora, under, layer, beads=None):
    """R16, "a halo is drawn on open water only": wet_food() as the engine's floraNear() now
    has it (gfx/shaders/composite.ts). Levels 0..3 per wet pixel, for wet_water(food_lev=...):
      3  the halo (V3): an emitter of ANOTHER layer touches the pixel (Chebyshev 1): lit water
         beside a colony, never the solid it grows on
      2  the colony's own layer (wall or machine) within 3 px of its emitter: the dark tint, beads
         on a dark joint and never a bright tablet; and any pixel touching a drawn bead (`beads`:
         a string's beads, a gut window), whose halo is two steps under its beads, so a string
         reads as beads on a thread and not as a tube. A play-plane solid's rim takes 2 at most,
         and only beside an emitter
    V1 is what the wet rule's own bands leave of the tint in deep water."""
    beads = empty() if beads is None else beads
    lay = np.asarray(layer)
    best = np.zeros((H, W), int)
    for dx, dy in R15_RING1:
        fl_q = shift(flora, dx, dy, False)
        lay_q = shift(lay, dx, dy, -1)
        other = fl_q & (lay_q != lay) & (lay != LAY_SOLID)
        best = np.where(other, 3, np.where(fl_q & (best < 3), np.maximum(best, 2), best))
        best = np.where(shift(beads, dx, dy, False) & (best < 2), 2, best)
    for lv in (LAY_WALL, LAY_MACHINE):
        own_l = lay == lv
        em = flora & own_l
        best = np.where((best == 0) & own_l & _nb(em, R15_RING2 + R15_RING3), 2, best)
    return np.where(under, best, 0).astype(int)


def organ_halo_wet(lx, ly, glow, under, lev, solid=None):
    """R12, R16 ("the player is always findable"): the submerged organ lights no surface, only a
    halo of lit water round the animal, radius 6 + 10 x glow and never under 12 px (the engine's
    pipeline.ts HALO_R0, HALO_RG, HALO_MIN; composite.ts u_halo): the wet rule's top two bands, W5
    inside 0.45 of the reach and W4 out to it, edge dithered on the ripple threshold, shown only
    where brighter than the band the water already shows (`lev`, wet_water's info['lev']).
    Returns a map of 'W4' / 'W5' / '' to write after the grade; the body is drawn over it."""
    R = max(12.0, 6.0 + 10.0 * float(glow))
    hq = 1.0 - np.hypot(X + 0.5 - lx, Y + 0.5 - ly) / R
    hd = hq + (RIPPLE - 0.5) * 0.16
    hb = np.where(hq > 0, np.where(hd >= 0.45, 4, np.where(hd >= 0.0, 3, 0)), 0)
    ok = under & (hb > lev)
    if solid is not None:
        ok &= ~solid
    return np.where(ok & (hb == 4), 'W5', np.where(ok & (hb == 3), 'W4', ''))


def mirror_rows(img, ys, depth=22, squash=1.8, slip_seed=3):
    """The lit scene above the line, flipped and compressed into the rows under it, with a
    stepped 1 px row slip, every fourth row dropped and 3 px gaps that widen with depth, so
    a reflection is dashes and never a second line. Returns (H, W, 3) and a 0..1 weight
    that fades with depth. One extra fetch in the engine's grade pass."""
    out = np.zeros_like(img)
    wgt = np.zeros((H, W))
    for dy in range(1, depth + 1):
        y = ys + dy
        src = int(round(ys - 1 - dy * squash))
        if y >= H or src < 0:
            break
        slip = int(round(1.4 * np.sin(dy * 1.3 + slip_seed)))
        out[y] = np.roll(img[src], slip, axis=0)
        gaps = hash01((np.arange(W) + slip * 2) // 3, y, slip_seed) > 0.18 + 0.5 * dy / depth
        wgt[y] = (1 - dy / (depth + 1)) * (0.0 if dy % 4 == 3 else 1.0) * gaps
    return out, wgt


def row_wobble(img, ys, amp=1.0, period=7.0, phase=0.0, keep=None):
    """Stepped refraction: rows under the line slip sideways by -1, 0 or +1 px. `keep` is
    a mask of pixels that must not move (play-plane solids, animals): only the back wall and
    far halls seen through the water slip."""
    out = img.copy()
    for y in range(int(ys) + 2, H):
        s = int(round(amp * np.sin((y - ys) / period * 2 * np.pi + phase)))
        if s:
            out[y] = np.roll(img[y], s, axis=0)
    if keep is not None:
        out = np.where((keep | shift(keep, 1, 0) | shift(keep, -1, 0))[..., None], img, out)
    return out


def ripple_rings(xs, ys, half=4):
    """Rings where something breaks the line (a leg, a drip, a thread): two short dashes
    either side of each x, on the line row."""
    m = empty()
    for x in xs:
        m |= rect(x - half - 2, ys, x - half + 1, ys + 1) | rect(x + half, ys, x + half + 3, ys + 1)
    return m


# ============================================================================
# 11. FLORA (light is food)
# ============================================================================
# Three forms only. All of them follow the building: seam-glow lives in mortar joints,
# rivet-buttons on rivet heads, bead-strings hang from lips and drips.
def blob(cx, cy, rx, ry, seed, thr=0.5):
    """Soft-edged colony zone: an ellipse broken by fbm."""
    d = ((X - cx) / rx) ** 2 + ((Y - cy) / ry) ** 2
    return (fbm(X / 11.0, Y / 9.0, seed) + 0.55 * (1 - d)) > thr + 0.42


def seam_glow(J, zone, keep, seed=51, bites=None, bud_rate=0.3):
    """Growth in the joints: beads of light sitting in the mortar, every second pixel, so a
    colony reads as dew strung along the bond and never as wiring. `J` is the joint dict
    from brick_wall/ashlar, `zone` the colony mask, `keep` a 0..1 map: the chance a 4 px
    run of joint carries beads (1 in the heart of a colony, falling toward its edge),
    `bites` grazed discs that have gone dark.
    Returns {'seam': dim beads, 'bright': the brighter third of them, 'bud': 2 x 2 buds at
    joint crossings}."""
    run_h = hash01(XI // 4, YI, seed)
    run_v = hash01(XI, YI // 3, seed + 1)
    seam = J['mortar'] & zone
    seam &= np.where(J['bed'], run_h < keep, run_v < keep * 0.9)
    seam &= np.where(J['bed'], (XI % 2) == 0, (YI % 2) == 1)
    cross = J['bed'] & J['perp']
    budseed = cross & zone & (hash01(XI, YI, seed + 2) < bud_rate * keep)
    bud = (budseed | shift(budseed, 0, -1) | shift(budseed, 1, 0) | shift(budseed, 1, -1)) & zone
    if bites is not None:
        seam &= ~bites
        bud &= ~bites
    seam &= ~bud
    return {'seam': seam, 'bright': seam & (hash01(XI, YI, seed + 3) < 0.34), 'bud': bud}


def rivet_buttons(rivet, density, seed=55, bites=None, bloom_rate=0.5, pitch=6, gaps=True):
    """Growth on rivet heads. `density` is a 0..1 map: the chance a head is colonised.
    Colonised heads are beads on the rivet row; some swell into 4 x 4 blooms with a hot
    centre. No lines are drawn between them.
    With `gaps` (default) the rows can never read as indicator lights: heads are taken in
    threes (`pitch` px apart) and one of every three stays bare, a third of the threes stay
    bare altogether, and two neighbouring heads never both bloom. That keeps any run of
    eight heads to five lit at most.
    Returns {'button', 'bloom', 'hot'}: `bloom` is the swollen skirt around a button, `hot`
    the bright pixel of each head."""
    cx, cy = XI // 2 * 2 + 1, YI // 2 * 2 + 1
    button = rivet & (hash01(cx, cy, seed) < density)
    ix, iy = cx // pitch, cy // pitch
    if gaps:
        gx, gy = ix // 3, iy // 3
        bare = ((ix % 3) == np.floor(hash01(gx, gy, seed + 11) * 3)) | ((iy % 3) == np.floor(hash01(gx, gy, seed + 12) * 3))
        button &= ~bare
    if bites is not None:
        button &= ~bites
    big = button & (hash01(cx, cy, seed + 4) < bloom_rate)
    if gaps:
        big &= ((ix + iy) % 2) == 0
    bloom = dilate(big) & ~button
    if bites is not None:
        bloom &= ~bites
    hot = button & ~shift(button, 1, 0) & ~shift(button, 0, 1) & ((hash01(cx, cy, seed + 6) < 0.5) | big)
    return {'button': button, 'bloom': bloom, 'hot': hot}


def bead_strings(specs, solid=None, up=False):
    """Bead-strings: 1 px threads with a bead every 4 px and a hot bead at the free end.
    They hang in air and float upward under water (`up=True`): a moving tide read inside
    every room. `specs` is a list of (x, y_anchor, length, seed, sway).
    Returns {'thread', 'bead', 'hot', 'tips': [(x, y)]}."""
    thread, bead, hot, tips = empty(), empty(), empty(), []
    for x, y0, n, seed, sway in specs:
        last = None
        for i in range(int(n)):
            xx = int(round(x + sway * np.sin(i / 4.0 + seed)))
            yy = int(y0 - i if up else y0 + i)
            if not (0 <= yy < H and 0 <= xx < W):
                continue
            if solid is not None and solid[yy, xx]:
                break
            thread[yy, xx] = True
            if i > 1 and (i + seed) % 4 == 0:
                bead[yy, xx] = True
            last = (xx, yy)
        if last:
            bead[last[1], last[0]] = True
            hot[last[1], last[0]] = True
            tips.append(last)
    return {'thread': thread, 'bead': bead, 'hot': hot, 'tips': tips}


# ============================================================================
# 12. CREATURES
# ============================================================================
# Design rule: every animal rhymes with a piece of waterworks hardware, is one closed ink
# mass plus threads, carries one organ row and one translucent part, and reads as a flat
# silhouette at 1x. The engine draws the same shapes from chunk chains every frame; these
# functions fix the proportions the critics compare against.
#
# Each function returns a dict of masks. Common keys:
#   body  flat ink mass            thin  translucent membrane (0.35 of what is behind it)
#   rim   always-on lighter edge   organ / core  emitter pixels, written after the grade

# -- the player: a low, soft, long-tailed amphibian, 20 x 6 px, facing right. Belly near the
#    ground, short legs, blunt head as deep as the body, gill plumes swept back from it, a
#    tail that lifts at the tip, and a throat sac under the chin that is the luminous organ
#    (4 x 3 inflated, one ember when dim). It must never read as a cat, a dog or a rat:
#    no ears, legs are 1 px stubs (never daylight taller than 1 px under the belly), and the
#    tail tapers from the body's depth and lies low (never a thin raised tail).
PLAYER_STAND = [
    ".........gg.........",
    "..........gggrrrrr..",
    "......rrrrrr######e#",
    "..rrrr########oOOo#.",
    "tttt##########oOOo..",
    ".....##....##..oo...",
]
PLAYER_DIM = [              # organ shut down to an ember: the sac is slack
    ".........gg.........",
    "..........gggrrrrr..",
    "......rrrrrr######e#",
    "..rrrr#############.",
    "tttt###########o....",
    ".....##....##.......",
]
PLAYER_CURL = [            # asleep in a den: tail wrapped round the body, sac a slow ember
    "....rrrrr.....",
    "..rr#####rr...",
    ".r#########rg.",
    "t####oo#####gg",
    "tt###oo###ttg.",
    ".tttttttttt...",
]
PLAYER_REST = [            # at rest in a den, awake (ref-4): lying flat, belly on the floor, gills laid
    ".........gg.........",  # back, tail low with the tip turned up, the sac pressed between chin and
    "..........gggrrrr...",  # floor (3 x 2). 20 x 5, no daylight under the body
    "......rrrrrr######e#",
    "t.rrrr#######ooo###.",
    "tt###########oOo##..",
]


def player(x, y, flip=False, pose='stand'):
    """(x, y) is the ground point under the middle of the body. Keys: body, flesh, rim, tail,
    gill, eye, organ, core, lamp (centre of the organ: put the hero lamp here)."""
    rows = {'stand': PLAYER_STAND, 'dim': PLAYER_DIM, 'curl': PLAYER_CURL, 'rest': PLAYER_REST}[pose]
    w = len(rows[0])
    m = sprite(rows, x - w // 2, y - len(rows) + 1, flip)
    out = {k: m.get(c, empty()) for k, c in (('flesh', '#'), ('rim', 'r'), ('tail', 't'), ('gill', 'g'),
                                             ('eye', 'e'), ('organ', 'o'), ('core', 'O'))}
    out['body'] = out['flesh'] | out['rim'] | out['tail'] | out['gill'] | out['eye']
    ys, xs = np.nonzero(out['organ'] | out['core'])
    out['lamp'] = (xs.mean() + 0.5, ys.mean() + 0.5) if len(xs) else (x, y - 3)
    return out


# -- stud: grazer of walls and plates. Rhymes with a bolt head. Seen from above on the back
#    wall: a 5 x 5 boss with a lit gut slot, like a slotted screw. Clamped, the slot shuts
#    and it is one more bolt.
STUD_OPEN = [
    ".rrr.",
    "r###l",
    "#eEe#",
    "l###l",
    ".lll.",
]
STUD_SHUT = [
    ".rrr.",
    "r###l",
    "#####",
    "l###l",
    ".lll.",
]
STUD_SIDE = [            # walking on a floor: dome, flank window, two feet
    ".rrr..",
    "r####.",
    "#eE###",
    "l....l",
]


def stud(x, y, pose='open', flip=False):
    """Centre (x, y), or the ground point for pose 'side'. Keys: body, rim (lit side), leg
    (shaded side), organ, core."""
    rows = {'open': STUD_OPEN, 'shut': STUD_SHUT, 'side': STUD_SIDE}[pose]
    m = sprite(rows, x - 2, y - len(rows) // 2 if pose != 'side' else y - 3, flip)
    out = {k: m.get(c, empty()) for k, c in (('flesh', '#'), ('rim', 'r'), ('leg', 'l'), ('organ', 'e'), ('core', 'E'))}
    out['body'] = out['flesh'] | out['rim'] | out['leg']
    return out


# -- float: grazer of the tide line. Rhymes with a cistern ball float. A dark dome riding
#    the line, a lit gut window above it, a keel below, two outriggers resting on the surface.
def floater(x, ys, lean=0):
    """x centre, ys the tide-line row under it. Keys: body, hull, keel, legs, organ, core,
    rim, pads (the outrigger feet: draw ripple glints beside them)."""
    x = int(x)
    hull = rect(x - 3, ys - 2, x + 4, ys + 1) | rect(x - 2, ys - 4, x + 3, ys - 2) | rect(x - 1, ys - 5, x + 2, ys - 4)
    keel = rect(x - 2, ys + 1, x + 3, ys + 2) | rect(x - 1, ys + 2, x + 2, ys + 3) | rect(x, ys + 3, x + 1, ys + 5)
    legs = line1(x - 3, ys - 3, x - 7, ys - 1) | line1(x + 3, ys - 3, x + 7, ys - 1)
    pads = rect(x - 9, ys - 1, x - 6, ys) | rect(x + 7, ys - 1, x + 10, ys)
    organ = rect(x - 1, ys - 4, x + 2, ys - 2)
    core = rect(x + lean, ys - 4, x + 1 + lean, ys - 3)
    rim = rect(x - 1, ys - 5, x + 2, ys - 4) | rect(x - 2, ys - 4, x - 1, ys - 3) | rect(x + 2, ys - 4, x + 3, ys - 3)
    return {'body': hull | keel | legs | pads, 'hull': hull, 'keel': keel, 'legs': legs | pads, 'organ': organ & ~core,
            'core': core, 'rim': rim, 'pads': pads}


# -- lintel: wading hunter of the tidal galleries. Rhymes with a sluice gate in its frame:
#    a humped beam carried on two stilts, with a toothed leaf hanging under it. It stands in
#    a pool as one more doorway and drops the leaf on what passes beneath.
#    Organ row: carmine pits along the soffit. Translucent part: the web between the tines.
def lintel(hip_l, hip_r, foot_l, foot_r, knee_l=None, knee_r=None, drop=0.5, sway=0.0, tines=6, pits=5, rise=4.0,
           thick=5.0, leg=1.0):
    """hip_*/foot_*/knee_* are (x, y). `drop` 0..1 lowers the leaf (0 furled, 1 struck),
    `sway` leans it like a pendulum (px at the hem). The beam is `thick` px deep at the
    hips and cambers `rise` px more at mid-span; `leg` scales the stilts' thickness.
    Keys: body, mass (beam and legs, the part that takes a rim), thin, pits, pits_dim, legs,
    beam, tines, feet and tips (lists of (x, y))."""
    (lx, ly), (rx, ry) = hip_l, hip_r
    span = np.hypot(rx - lx, ry - ly)
    ux, uy = (rx - lx) / span, (ry - ly) / span          # along the beam
    nx, ny = uy, -ux                                     # up, out of the hump
    # beam: straight soffit, humped back, a boss at each hip
    t = ((X - lx) * ux + (Y - ly) * uy) / span
    off = (X - lx) * nx + (Y - ly) * ny                  # height above the soffit
    hump = rise * np.sin(np.clip(t, 0, 1) * np.pi) ** 0.7 + thick
    beam = (t > -0.08) & (t < 1.08) & (off > -1.0) & (off < hump)
    beam |= disc(lx, ly, 4.2) | disc(rx, ry, 4.2)
    # plate edges notch the back: it is ribbed, like a roller shutter laid flat
    notch = empty()
    for k in range(1, 7):
        tt = k / 7.0
        cx, cy = lx + (rx - lx) * tt, ly + (ry - ly) * tt
        h = rise * np.sin(tt * np.pi) ** 0.7 + thick
        notch |= disc(cx + nx * (h + 0.4), cy + ny * (h + 0.4), 1.25)
    beam &= ~notch
    # legs: thick at the hip, a knee boss, thin below, a pad at the foot
    legs = empty()
    feet = []
    for (hx, hy), foot, knee, side in ((hip_l, foot_l, knee_l, -1), (hip_r, foot_r, knee_r, 1)):
        fx, fy = foot
        if knee is None:
            knee = ((hx + fx) / 2 + side * 4.0, (hy + fy) / 2 - 4.0)
        kx, ky = knee
        legs |= polyline([(hx, hy), (kx, ky)], 2.8 * leg, 2.0 * leg) | disc(kx, ky, 2.7 * leg)
        legs |= polyline([(kx, ky), (fx, fy - 1)], 1.8 * leg, 1.3 * leg)
        legs |= rect(fx - 3, fy - 1, fx + 4, fy + 1)
        feet.append((fx, fy))
    # the leaf: tines hang from the soffit; the web between them is translucent and its hem
    # is scalloped; each tine ends in a point below the hem
    length = 12.0 + 34.0 * drop
    tine_m = empty()
    web = empty()
    ends = []
    for i in range(tines):
        tt = 0.14 + 0.72 * i / (tines - 1)
        ax, ay = lx + (rx - lx) * tt, ly + (ry - ly) * tt
        ln = length * (0.82 + 0.18 * np.sin(tt * np.pi)) * (0.86 + 0.28 * float(hash01(i, 7, 5)))
        bx, by = ax + sway * (ln / length), ay + ln
        tine_m |= line1(ax, ay, bx, by) | line1(ax + 1, ay, ax + 1 + sway * 0.4, ay + ln * 0.45)
        ends.append((ax, ay, bx, by))
    for (ax, ay, bx, by), (cx, cy, dx, dy) in zip(ends[:-1], ends[1:]):
        hem_l, hem_r = by - 5.0, dy - 5.0
        mid = ((bx + dx) / 2, (hem_l + hem_r) / 2 - 2.5)
        web |= poly([(ax, ay), (cx, cy), (dx, hem_r), mid, (bx, hem_l)])
        tine_m |= path1([(bx, hem_l), mid, (dx, hem_r)])          # the hem is a thread: it draws the web's edge
    body = beam | legs | tine_m
    # sense pits along the soffit, one bright pixel each with a dim one under it
    pm, pd = empty(), empty()
    for i in range(pits):
        tt = 0.2 + 0.6 * i / max(1, pits - 1)
        px, py = int(round(lx + (rx - lx) * tt)), int(round(ly + (ry - ly) * tt))
        if 0 <= px < W and 0 <= py + 1 < H:
            pm[py, px] = True
            pd[py + 1, px] = True
    return {'body': body, 'mass': beam | legs, 'thin': web & ~body, 'pits': pm, 'pits_dim': pd & ~pm, 'legs': legs,
            'beam': beam, 'tines': tine_m, 'feet': feet, 'tips': [(int(round(e[2])), int(round(e[3]))) for e in ends]}


# -- shutter: apex of the flood. Rhymes with a roller shutter: a ribbon of overlapping
#    plates. Light leaks from the gaps on the outside of every bend, so it is dark only when
#    straight and still. Blunt head with one vertical slot, three barbels, thread tail.
def _resample(pts, n):
    pts = np.array(pts, dtype=np.float64)
    seg = np.hypot(*(pts[1:] - pts[:-1]).T)
    s = np.concatenate([[0], np.cumsum(seg)])
    t = np.linspace(0, s[-1], n)
    return np.stack([np.interp(t, s, pts[:, 0]), np.interp(t, s, pts[:, 1])], 1), s[-1]


def _smooth(pts, it=4):
    p = np.array(pts, dtype=np.float64)
    for _ in range(it):
        q = [p[0]]
        for a, b in zip(p[:-1], p[1:]):
            q += [a * 0.75 + b * 0.25, a * 0.25 + b * 0.75]
        q.append(p[-1])
        p = np.array(q)
    return p


def shutter(ctrl, thick=7.5, plate=7.0, slit_gain=1.0):
    """ctrl: spine control points, head first. Keys: body, mass, slits (C2), slits_dim (C1),
    slot, threads, spine (resampled points), length. The slits are emission only: they
    bloom, they never cast light, and they are the one exception to the 16-pixel carmine
    budget (up to 48 bright pixels)."""
    sp = _smooth(ctrl)
    n_pl = int(_resample(sp, 2)[1] / plate)
    P, length = _resample(sp, n_pl * 4 + 1)
    n = len(P)
    tang = np.gradient(P, axis=0)
    tang /= np.hypot(tang[:, 0], tang[:, 1])[:, None] + 1e-9
    nor = np.stack([-tang[:, 1], tang[:, 0]], 1)
    ang = np.unwrap(np.arctan2(tang[:, 1], tang[:, 0]))
    curv = np.gradient(ang) / (length / (n - 1))            # signed, rad per px
    body, slits, sdim, notch = empty(), empty(), empty(), empty()

    def rad(u):                                           # u = 0 head .. 1 tail
        head = np.clip(u / 0.05, 0.55, 1.0) if u < 0.05 else 1.0
        return thick * head * (1.0 - 0.72 * np.clip((u - 0.45) / 0.55, 0, 1) ** 1.4)

    for i in range(n - 1):
        u = i / (n - 1)
        body |= capsule(P[i, 0], P[i, 1], P[i + 1, 0], P[i + 1, 1], rad(u), rad((i + 1) / (n - 1)))
    for k in range(1, n_pl):
        i = k * 4
        u = i / (n - 1)
        r = rad(u)
        if r < 2.6:
            continue
        c = curv[i]
        side = 1.0 if c < 0 else -1.0                      # outside of the bend
        open_ = np.clip((abs(c) - 0.006) / 0.03, 0, 1) * slit_gain
        ox, oy = P[i] + nor[i] * side * r
        # every plate edge shows as a notch on the outside, wider where the bend opens the gap:
        # the body steps like a shutter going round its roller, so the silhouette is slats
        notch |= disc(ox + tang[i, 0] * (1.2 + 0.8 * open_), oy + tang[i, 1] * (1.2 + 0.8 * open_), 1.3 + 1.3 * open_)
        if open_ > 0.2:
            ln = 1.5 + 3.0 * open_
            a = P[i] + nor[i] * side * (r - 0.3)
            b = P[i] + nor[i] * side * (r - 0.3 - ln)
            slits |= line1(a[0], a[1], b[0], b[1])
            if open_ > 0.55:
                sdim |= line1(a[0] + tang[i, 0], a[1] + tang[i, 1], b[0] + tang[i, 0] * 1.4, b[1] + tang[i, 1] * 1.4)
    body &= ~notch
    hx, hy = P[0]
    tx, ty = tang[0]
    slot = line1(hx + tx * 1.0 - nor[0, 0] * 2.5, hy + ty * 1.0 - nor[0, 1] * 2.5,
                 hx + tx * 1.0 + nor[0, 0] * 2.5, hy + ty * 1.0 + nor[0, 1] * 2.5)
    barb = empty()
    for s_, l_ in ((-1, 13), (0, 9), (1, 12)):
        bx0, by0 = hx - tx * 3 + nor[0, 0] * s_ * 3.5, hy - ty * 3 + nor[0, 1] * s_ * 3.5
        barb |= path1([(bx0, by0), (bx0 - tx * l_ * 0.5 + nor[0, 0] * s_ * 3, by0 - ty * l_ * 0.5 + nor[0, 1] * s_ * 3 + 1),
                       (bx0 - tx * l_ + nor[0, 0] * s_ * 4, by0 - ty * l_ + nor[0, 1] * s_ * 4 + 4)])
    ex, ey = P[-1]
    etx, ety = tang[-1]
    thr_ = empty()
    for s_, l_ in ((-1, 16), (1, 22)):
        thr_ |= path1([(ex, ey), (ex + etx * l_ * 0.5 + nor[-1, 0] * s_ * 2, ey + ety * l_ * 0.5 + nor[-1, 1] * s_ * 2),
                       (ex + etx * l_ + nor[-1, 0] * s_ * 5, ey + ety * l_ + nor[-1, 1] * s_ * 5 + 3)])
    return {'body': body | barb | thr_, 'mass': body, 'slits': slits & body, 'slits_dim': sdim & body & ~slits,
            'slot': slot & body, 'threads': barb | thr_, 'spine': P, 'length': length}


def ink_actor(img, a, light01=None, ldir=(0.0, -1.0), ink='K1', rim='S2', thin_k=0.35, unlit_rim='K3'):
    """Draw an animal above the line by the dry rule: a flat ink body (K1, one step lighter
    than foreground ink), its translucent part at `thin_k` of what is behind it, a broken
    `unlit_rim` (K3) along its top so it still shows with every light off, and one broken
    `rim` on the side `ldir` where `light01` (a 0..1 map, usually the banded shaft) reaches
    it. Threads and tines never take a rim. Use rim S2..S4 in grate light (A2..A4 in the
    upper works); a rim is the only place a stone or ash step may sit on an animal.
    Below the line do not use this: pass the body mask to wet_rule(actors=...), which
    draws it as a flat K1 silhouette. Returns the new image."""
    thin = a.get('thin')
    if thin is not None:
        img = np.where(thin[..., None], img * thin_k + lin(ink) * (1 - thin_k), img)
    img = np.where(a['body'][..., None], lin(ink), img)
    mass = a.get('mass', a['body'])
    if unlit_rim:
        img = np.where(top_rim(mass, np.ones((H, W)), (0.0, -1.0), seed=93, gap=0.45, facing=0.7)[..., None],
                       lin(unlit_rim), img)
    if light01 is not None:
        img = np.where(top_rim(mass, light01, ldir)[..., None], lin(rim), img)
    return img


def paint_stud(img, s, scene):
    """A stud on a plate or wall, before the grade: a boss that darkens the surface it sits
    on, with a lit edge and a shaded edge taken from the light already there (`scene`)."""
    img = np.where(s['body'][..., None], np.maximum(scene * 0.5, lin('K1')), img)
    img = np.where(s['rim'][..., None], np.maximum(scene * 2.4, lin('K3')), img)
    return np.where(s['leg'][..., None], np.maximum(scene * 0.2, lin('K0')), img)


def actor_emission(emis, grazers=(), pl=None, hunters=()):
    """Add animals to the emission buffer the halo reads: grazer guts at E4, the player's sac
    at O1 x 1.5. Hunters' carmine is deliberately absent: pits and slits never bloom far
    and never cast light."""
    for a in grazers:
        emis = np.where((a['organ'] | a['core'])[..., None], lin('E4'), emis)
    if pl is not None:
        emis = np.where((pl['organ'] | pl['core'])[..., None], lin('O1') * 1.5, emis)
    return emis


def put_player(out, names, pl, dark=None):
    """Exact-colour writes for the player after the grade. Body B1 (warm ink, never black),
    eye B4, sac O1 with an O2 core. `dark` is a mask of pixels whose backdrop is dark
    (L* under about 30): there the back, gills and tail tip show a B3 rim, so the animal is
    found at any glow against any wall. Under the line pass dark=None and the body is K1:
    the wet rule draws every animal as a flat silhouette."""
    if dark is None:
        put(out, names, pl['body'], 'K1')
    else:
        put(out, names, pl['body'], 'B1')
        put(out, names, (pl['rim'] | pl['gill'] | pl['tail']) & dark, 'B3')
        put(out, names, pl['eye'], 'B4')
    put(out, names, pl['organ'], 'O1')
    put(out, names, pl['core'], 'O2')


def put_grazers(out, names, floats=(), studs=(), keep=None):
    """Exact-colour writes for grazers after the grade. Floats: K1 body, V3 dome rim, E3 gut
    window with an E4 core (E4 always sits inside an ink ring). Studs: K1 boss, K3 lit
    edge, K0 shaded edge, E3 slot with an E4 core (paint_stud before the grade only keeps
    the halo and the mirror honest). `keep` masks out foreground."""
    keep = np.ones((H, W), bool) if keep is None else keep
    for f in floats:
        put(out, names, f['body'] & keep, 'K1')
        put(out, names, f['rim'] & keep, 'V3')
        put(out, names, f['organ'] & keep, 'E3')
        put(out, names, f['core'] & keep, 'E4')
    for s in studs:
        put(out, names, s['flesh'] & keep, 'K1')
        put(out, names, s['rim'] & keep, 'K3')
        put(out, names, s['leg'] & keep, 'K0')
        put(out, names, s['organ'] & keep, 'E3')
        put(out, names, s['core'] & keep, 'E4')


def put_hunter(out, names, a, keep=None):
    """Carmine after the grade: C2 pits or slits, C1 beside them. 16 C2 pixels per hunter at
    most, 48 on the Shutter. Works for lintel() and shutter() dicts."""
    keep = np.ones((H, W), bool) if keep is None else keep
    for dim, hot in (('pits_dim', 'pits'), ('slits_dim', 'slits')):
        if dim in a:
            put(out, names, a[dim] & keep, 'C1')
            put(out, names, a[hot] & keep, 'C2')


def flora_emission(emis, dim=None, mid=None, hot=None, k_dim=0.6, k_mid=0.55, k_hot=1.0):
    """Add flora to the emission buffer the halo reads. `dim`: E1 pixels (seam beads, bloom
    skirts), `mid`: E2 (buttons, beads), `hot`: E3 (buds, bloom centres, string tips). Dim
    and mid are kept low so that a field of beads does not turn into a field of haloed
    lamps: the baked pool is their glow, the halo belongs to the hot pixels."""
    if dim is not None:
        emis = np.where(dim[..., None], lin('E1') * k_dim, emis)
    if mid is not None:
        emis = np.where(mid[..., None], lin('E2') * k_mid, emis)
    if hot is not None:
        emis = np.where(hot[..., None], lin('E3') * k_hot, emis)
    return emis


def put_flora(out, names, thread=None, dim=None, mid=None, hot=None, keep=None):
    """Exact-colour writes for flora after the grade: threads V3, then E1, E2, E3."""
    keep = np.ones((H, W), bool) if keep is None else keep
    for m, c in ((thread, 'V3'), (dim, 'E1'), (mid, 'E2'), (hot, 'E3')):
        if m is not None:
            put(out, names, m & keep, c)


# ============================================================================
# 13. GRADE
# ============================================================================
def tonemap(c, exposure=1.0):
    """Luminance tonemap, hue preserved."""
    c = np.maximum(c, 0) * exposure
    l = lum(c)
    k = (1 - np.exp(-l)) / (l + 1e-9)
    return np.clip(c * k[..., None], 0, 1)


def halo(emis, blockers=None, near=(1.0, 0.30), far=(3.0, 0.16), under=None):
    """Bloom from emitters only: a tight 1 px glow plus a faint 3 px one, both at full
    resolution, cut by anything in front (`blockers`). Add the result before the tonemap.
    `under`: the water (R15): no bloom lands on a wet pixel; an emitter's glow there is the
    1 px halo of lit water wet_food() gives it."""
    h = blur(emis, near[0]) * near[1] + blur(emis, far[0]) * far[1]
    if blockers is not None:
        h = np.where(blockers[..., None], 0, h)
    if under is not None:
        h = np.where(under[..., None], 0, h)
    return h


def quantise(img_lin, names, thr, dz=0.30, dark_joins=('V1', 'B1', 'W1', 'W2', 'S1', 'A1')):
    """Snap linear RGB to a sub-palette, nearest in OKLab. The dither partner must be the
    neighbour on the same ramp, or the dark end of a ramp meeting the inks, so hues never
    speckle into each other. `dz` is the dead zone: 0.5 means no dither at all. In the
    engine this is one 3D LUT per sub-palette, built at boot.
    Returns (srgb image, palette-name array)."""
    pal = np.array([hexc(PAL[n]) for n in names])
    plab = oklab(s2l(pal))
    n = len(names)
    allow = np.zeros((n, n), bool)
    for i, a in enumerate(names):
        for j, b in enumerate(names):
            if i == j:
                continue
            same = a[0] == b[0] and abs(int(a[1]) - int(b[1])) == 1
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
    t = np.clip((t - dz) / max(0.5 - dz, 1e-6), 0, 1) * 0.5 if dz < 0.5 else t * 0
    pick2 = (t > thr.reshape(-1)) & (d2.min(1) < 1e8)
    idx = np.where(pick2, i2, i1)
    return pal[idx].reshape(H, W, 3), np.array(names)[idx].reshape(H, W)


def grade(img_lin, lut_id, luts, under=None, dz=0.44, thr_air=None, thr_water=None, flat=None):
    """Palette snap with one sub-palette per region. `lut_id` (H, W) indexes `luts`.
    `under` marks pixels below the tide line: they dither with RIPPLE instead of BAYER.
    `flat` marks pixels that take no dither at all: far halls, the machine and the water
    are flat steps (their only edges are band edges). Everything on a flat-graded surface
    must itself be stepped: a smooth albedo ramp there turns into stray contour lines.
    Returns (srgb image, palette-name array)."""
    thr_air = BAYER if thr_air is None else thr_air
    thr_water = RIPPLE if thr_water is None else thr_water
    out = np.zeros((H, W, 3))
    names = np.empty((H, W), dtype='<U2')
    thr = thr_air if under is None else np.where(under, thr_water, thr_air)
    passes = [(dz, np.ones((H, W), bool) if flat is None else ~flat)]
    if flat is not None:
        passes.append((0.5, flat))
    for dzi, region in passes:
        for i, lut in enumerate(luts):
            m = (lut_id == i) & region
            if not m.any():
                continue
            o, nm = quantise(img_lin, lut, thr, dzi)
            out[m] = o[m]
            names[m] = nm[m]
    return out, names


def put(img, names, mask, name):
    """Write emitter, line or ink pixels after the grade at their exact ramp colour."""
    img[mask] = hexc(PAL[name])
    names[mask] = name


# ============================================================================
# 14. OUTPUT
# ============================================================================
def save(img_srgb, name):
    """Write NAME.png (320 x 180) and NAME@4x.png (nearest-neighbour x4) into
    docs/ecosystem-world/refs/. `name` is a bare frame name such as 'ref-1-gallery-lowtide'."""
    a = (np.clip(img_srgb, 0, 1) * 255 + 0.5).astype(np.uint8)
    im = Image.fromarray(a, 'RGB')
    assert im.size == (W, H), im.size
    os.makedirs(REFS, exist_ok=True)
    base = os.path.join(REFS, name)
    im.save(base + '.png')
    im.resize((W * 4, H * 4), Image.NEAREST).save(base + '@4x.png')
    return base


def crop(img_srgb, path, x0, y0, x1, y1, scale=8):
    """Save an enlarged crop anywhere (for look-and-revise passes; not a reference)."""
    a = (np.clip(img_srgb, 0, 1) * 255 + 0.5).astype(np.uint8)[y0:y1, x0:x1]
    Image.fromarray(a, 'RGB').resize(((x1 - x0) * scale, (y1 - y0) * scale), Image.NEAREST).save(path)


def grey(img_srgb, path, scale=4):
    """Save the frame as L* greyscale: the silhouette and value test."""
    g = np.clip(lstar(img_srgb) / 100.0, 0, 1)
    a = (np.repeat(g[..., None], 3, -1) * 255 + 0.5).astype(np.uint8)
    Image.fromarray(a, 'RGB').resize((W * scale, H * scale), Image.NEAREST).save(path)


def report(img_srgb, names, title=''):
    """Print the numbers the art bible's value rules and critic rubric are checked against."""
    L = lstar(img_srgb)
    cols = len(set(map(tuple, (img_srgb.reshape(-1, 3) * 255 + 0.5).astype(int))))
    fam = {k: float((np.char.find(names, k) == 0).mean() * 100) for k in RAMPS}
    print('%s  colours %d | L*<5 %.1f%%  <12 %.1f%%  <20 %.1f%%  20-50 %.1f%%  >50 %.1f%%  >70 %.2f%%' % (
        title, cols, (L < 5).mean() * 100, (L < 12).mean() * 100, (L < 20).mean() * 100,
        ((L >= 20) & (L < 50)).mean() * 100, (L > 50).mean() * 100, (L > 70).mean() * 100))
    print('   families %: ' + '  '.join('%s %.2f' % (k, v) for k, v in fam.items()))
    print('   carmine C2 px: %d   emitter px (E,O,T): %d' % (int((names == 'C2').sum()), int(
        sum((np.char.find(names, k) == 0).sum() for k in 'EOT'))))
    return L


VALUE_TABLE = {            # art bible section 3: (% below L* 12, % in L* 18-50, max % above L* 50)
    # Round 3 (R15, R16 "Look"): derived again from the frames repainted under R15 (no pool and no
    # wash under the line; the flood's middle values are far water). Frames, as dark / mid / above 50:
    #   low     ref-1 60.3 / 32.6 / 2.77, ref-6 (= ref-7 panel 1) 66.6 / 24.0 / 1.35, panel 2 65.9 / 25.2 / 1.06
    #   flood   ref-2 66.0 / 29.1 / 1.36
    #   flood6  ref-7 panel 3 70.4 / 20.6 / 1.59, panel 4 75.2 / 20.5 / 1.33
    #   deep    ref-7 panel 5 83.4 / 14.2 / 1.16
    # 'low', 'upper' and 'den' are the rows they were. 'flood' is ref-2's alone and keeps its
    # middle band; its dark floor follows the frame (15.8 under it, as before). 'flood6' is new:
    # a drowned room whose far halls stand in K (`light ref-6`: r02, r22, r32), flooded, with its
    # line in the frame. It has dark air over its line and no stone light, so it cannot reach
    # ref-2's middle band without a wash; its row takes the old flood row's margins round panels 3
    # and 4 (15.8 under the darkest, 3.8 under and 9.2 over the middle band). 'deep' follows panel
    # 5: 12.3 under its dark share, the old row's ratio under its middle band (0.59) and the old
    # row's 9.8 over it
    'low': ((55, 70), (22, 35), 4.0),
    'flood': ((50, 100), (25, 40), 3.0),    # the lit tank in stone light, the line in the frame (ref-2; tidal rooms at high tide)
    'flood6': ((55, 100), (17, 30), 3.0),   # a drowned room with far halls in K, flooded, the line in the frame (ref-7 panels 3, 4)
    'deep': ((71, 100), (8, 24), 3.0),      # the bottom row with the line overhead: the tank lit from its lid, no wash (ref-7 panel 5)
    'upper': ((50, 65), (22, 35), 5.0),
    'den': ((75, 100), (0, 15), 1.0),
}


def _max_run(m, axis):
    """Longest run of True along an axis of a 2D mask."""
    best = 0
    run = np.zeros(m.shape[1 - axis], int)
    for i in range(m.shape[axis]):
        line = m[i] if axis == 0 else m[:, i]
        run = np.where(line, run + 1, 0)
        best = max(best, int(run.max()))
    return best


def rubric(img_srgb, names, kind='low', ys=None, water=None, bodies=None, title='', c2_max=16, lift=None):
    """Print PASS/FAIL for every rule of the art bible that can be measured on a still, and
    return True if all pass. `kind`: 'low', 'flood', 'flood6', 'deep', 'upper' or 'den' (the
    value table row; 'flood6' is a flooded drowned room whose far halls are in K, with its line
    in the frame; 'deep' is a bottom-row room at full flood, its line in the room above).
    `ys`: the tide-line row (None for a room without one); `water`: mask of pixels below the
    line; `bodies`: animals and solids standing in the line (they may break it); `lift`: the
    same int row given to tide_line where the line rises over a large body; `c2_max`: 16,
    or 48 with the Shutter on screen.
    Checks: palette only and 36 colours at most; the value table; above L* 70 under 1.2%;
    emitter share 0.5-1.5%; carmine budget; E runs of 6 px at most; no W above the line;
    no S4, S5, A, B4, B5, V5 below it; T only on the line row; the line unbroken and 30 L*
    over the pixel beneath; no thin bright run over 12 px within 20 px of the line.
    The checks that need eyes (player found in a second, silhouettes, originality) are not
    here: look at the frame."""
    ok = True

    def check(name, good, detail=''):
        nonlocal ok
        ok &= bool(good)
        print('   %-4s %-28s %s' % ('PASS' if good else 'FAIL', name, detail))

    print('rubric: %s (%s)' % (title, kind))
    L = lstar(img_srgb)
    pal_hex = {tuple((hexc(v) * 255 + 0.5).astype(int)) for v in PAL.values()}
    used = set(map(tuple, (np.clip(img_srgb, 0, 1).reshape(-1, 3) * 255 + 0.5).astype(int)))
    check('palette only', used <= pal_hex, '%d stray colours' % len(used - pal_hex))
    check('36 colours at most', len(used) <= 36, '%d on screen' % len(used))
    (d0, d1), (m0, m1), hi = VALUE_TABLE[kind]
    dark, mid, high = (L < 12).mean() * 100, ((L >= 18) & (L <= 50)).mean() * 100, (L > 50).mean() * 100
    check('value: below L*12', d0 <= dark <= d1, '%.1f%% (want %d-%d)' % (dark, d0, d1))
    check('value: L*18-50', m0 <= mid <= m1, '%.1f%% (want %d-%d)' % (mid, m0, m1))
    check('value: above L*50', high <= hi, '%.2f%% (max %.0f)' % (high, hi))
    v70 = (L > 70).mean() * 100
    check('value: above L*70', v70 < 1.2, '%.2f%% (under 1.2)' % v70)
    fam = np.vectorize(lambda n: n[:1])(names)
    emit = np.isin(fam, ('E', 'O', 'T')).mean() * 100
    if kind == 'den':
        check('emitters', emit <= 1.5, '%.2f%% (max 1.5)' % emit)
    else:
        check('emitters 0.5-1.5%', 0.5 <= emit <= 1.5, '%.2f%%' % emit)
    check('organ 16 px at most', (fam == 'O').sum() <= 16, '%d px' % (fam == 'O').sum())
    c2 = int((names == 'C2').sum())
    check('carmine budget', c2 <= c2_max, '%d C2 px (max %d)' % (c2, c2_max))
    e = fam == 'E'
    er = max(_max_run(e, 0), _max_run(e, 1))
    check('E runs 6 px at most', er <= 6, 'longest %d' % er)
    if ys is not None:
        water = (Y > ys) if water is None else water
        bodies = empty() if bodies is None else bodies
        row = ys - (np.zeros(W, int) if lift is None else np.asarray(lift).astype(int))     # line row per column
        on_row = YI == row[None, :]
        cols = water.any(0)
        xs = np.arange(W)
        above = (Y < row[None, :]) | ~cols[None, :]
        w_above = (fam == 'W') & above
        check('no W above the line', not w_above.any(), '%d px' % w_above.sum())
        bad = np.isin(names, ('S4', 'S5', 'B4', 'B5', 'V5')) | (fam == 'A')
        check('no pale ramps below', not (bad & water & ~on_row).any(), '%d px' % (bad & water & ~on_row).sum())
        t_off = (fam == 'T') & ~on_row
        check('T only on the line', not t_off.any(), '%d px elsewhere' % t_off.sum())
        on_line = np.isin(names[row, xs], ('W5', 'T1', 'T2')) | bodies[row, xs]
        gap = int((cols & ~on_line).sum())
        check('line unbroken', gap == 0, '%d columns missing' % gap)
        below = np.minimum(row + 1, H - 1)
        free = cols & ~bodies[row, xs] & ~bodies[below, xs]
        dl = (L[row, xs] - L[below, xs])[free]
        check('line 30 L* over beneath', len(dl) == 0 or dl.min() >= 30, 'min %.0f' % (dl.min() if len(dl) else 0))
        thin = (L >= 45) & (shift(L, 0, 1, 0) < 45) & (shift(L, 0, -1, 0) < 45) & (np.abs(Y - ys) <= 20) & ~on_row
        tr = _max_run(thin, 0)
        check('thin bright runs near line', tr <= 12, 'longest %d px (max 12)' % tr)
    print('   %s' % ('ALL MEASURED CHECKS PASS' if ok else 'SOME CHECKS FAIL'))
    return ok


def palette_sheet(name='palette', cell=14):
    """Write the palette as a swatch sheet (one ramp per row) into the refs folder."""
    rows = list(RAMPS.items())
    sheet = np.zeros((H, W, 3)) + hexc(PAL['K0'])
    for j, (k, r) in enumerate(rows):
        for i, n in enumerate(r):
            sheet[6 + j * (cell + 3):6 + j * (cell + 3) + cell, 8 + i * (cell + 3):8 + i * (cell + 3) + cell] = hexc(PAL[n])
    return save(sheet, name)


def print_palette():
    for k, r in RAMPS.items():
        print(k, '  '.join('%s %s L*%.0f' % (n, PAL[n], float(lstar(hexc(PAL[n])))) for n in r))


if __name__ == '__main__':
    print_palette()
    palette_sheet()
