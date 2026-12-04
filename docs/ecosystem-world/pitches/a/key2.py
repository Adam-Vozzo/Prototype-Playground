"""key2: flooded cistern at high tide. Run: python3 key2.py"""
import os
import numpy as np
from ebb import *

OUT = os.path.dirname(os.path.abspath(__file__))

# ------------------------------------------------------------------ palette (room profile "rose ash", accent cyan)
FOG = ['#070507', '#100a0f', '#1b1219', '#291b25', '#3b2834', '#513846', '#6c4d5b', '#8c6a74', '#b08f92', '#d4bab0']
WAT = ['#04080a', '#06121a', '#092029', '#0c303a', '#11464f', '#196066', '#278482']      # the same fog, under water
ACC = ['#3fb9ad', '#7dece0', '#d6fff6']                                                  # room accent: cold cyan
LAMP = ['#e0853a', '#ffc86e', '#fff4d6']
STONE = ['#5c5444', '#a89a78']
BRICK = ['#6a2f23', '#a04e37']
PALETTE = FOG + WAT + ACC + LAMP + STONE + BRICK
fog = Ramp(FOG)
BAND = 2.2
wat = Ramp(WAT + ACC[:1])
def fogc(v):
    return fog.sample(np.full((H, W), v, np.float32))

WATER_Y = 82
VPX = 196.0                                                      # vanishing point sits on the waterline

# ------------------------------------------------------------------ tiles (the play plane, layer 4)
g = [['.'] * COLS for _ in range(ROWS)]
def fill(c0, r0, c1, r1, ch='#'):
    for r in range(r0, r1 + 1):
        for c in range(c0, c1 + 1):
            g[r][c] = ch
fill(0, 0, 63, 1)            # vault crown
fill(37, 0, 41, 1, '.')      # the oculus
fill(11, 2, 14, 35)          # near column
fill(15, 14, 21, 14)         # broken walkway: the player's ledge (top y = 70)
fill(46, 14, 63, 14)         # walkway remnant on the right
fill(0, 34, 63, 35)          # silt floor
fill(0, 0, 1, 9); fill(0, 17, 1, 35)
fill(62, 0, 63, 9); fill(62, 17, 63, 35)
solid, tiles = tiles_mask([''.join(r) for r in g], jx=0.8, jy=0.3, seed=9)
# flared capital and plinth on the near column; vault haunches
solid |= poly([(55, 10), (75, 10), (86, 10), (75, 26), (55, 26), (44, 10)])
solid |= poly([(50, 170), (80, 170), (76, 160), (54, 160)])
solid |= poly([(176, 10), (185, 10), (185, 14)]) | poly([(209, 10), (218, 10), (209, 14)])
floor_hump = (yy > 170 - 5 * np.exp(-((xx - 150) / 40.0) ** 2) - 3 * np.exp(-((xx - 262) / 22.0) ** 2)) & (yy >= 160)
solid |= floor_hump
sdepth = depth_in(solid, 8)
snx, sny = normals(solid)
under = yy >= WATER_Y

# ------------------------------------------------------------------ far layers: the same hall, scaled toward the horizon
def hall(scale, pitch, col_w, x_off, spring, apex, floor_y):
    """One receding slice of the cistern: crown above the arches, columns, floor."""
    k = np.floor((xx - x_off) / pitch + 0.5)
    cx = x_off + k * pitch
    col = np.abs(xx + 0.5 - cx) < col_w / 2.0
    mid = cx + pitch / 2.0 * np.where(xx + 0.5 >= cx, 1, -1)
    half = pitch / 2.0 - col_w / 2.0
    rise = spring - apex
    arch_open = ((xx + 0.5 - mid) / half) ** 2 + ((yy + 0.5 - spring) / rise) ** 2 < 1
    crown = (yy < spring) & ~arch_open
    cap = (np.abs(xx + 0.5 - cx) < col_w / 2.0 + np.clip(3 * scale - (yy - spring) * 0.5, 0, 9)) & (yy >= spring - 1) & (yy < spring + 6 * scale)
    plinth = (np.abs(xx + 0.5 - cx) < col_w / 2.0 + 2 * scale) & (yy > floor_y - 5 * scale)
    return col | crown | cap | plinth | (yy >= floor_y)
L3 = hall(0.72, 101, 14, 145, 40, 16, 145)
L2 = hall(0.50, 70, 10, 161, 53, 36, 126)
L1 = hall(0.34, 48, 7, 172, 62, 51, 112)
L0 = hall(0.22, 31, 4, 180.5, 69, 62, 101)

# ------------------------------------------------------------------ layer 5: a foreground column, in front of everything
L5 = rect(273, 0, 296, 180) | poly([(262, 0), (307, 0), (296, 22), (273, 22)])
L5 |= poly([(268, 180), (301, 180), (297, 164), (272, 164)])
for cx, y1 in ((112, 44), (120, 27)):
    L5 |= rect(cx, 0, cx + 1, y1) | (rect(cx - 1, 0, cx + 2, y1) & ((yy % 4) < 2))

layer = np.zeros((H, W), np.int32)
layer[L0] = 9
layer[L1] = 1
layer[L2] = 2
layer[L3] = 3
layer[solid] = 4

# brick relief for layer 3 and the near column face (only the lamp shows it)
course = np.floor(yy / 4.0)
off = (course % 2) * 4.5
mortar = ((yy % 4) < 1) | (((xx + off) % 9) < 1)
alb4 = np.where(mortar[..., None], lin(STONE[0]), lin(STONE[1]) * 0.9)
alb4 = np.where((hash2(np.floor((xx + off) / 9), course, 3) > 0.7)[..., None] & ~mortar[..., None], lin(BRICK[1]), alb4)

# ------------------------------------------------------------------ air: fog light
far = np.exp(-((xx - VPX) / 115.0) ** 2)
A = 0.33 + 0.36 * far + 0.11 * np.clip(yy / WATER_Y, 0, 1)
# the shaft from the oculus, in the play plane
half_w = 12.0 + 0.05 * yy
sh = np.clip((half_w - np.abs(xx + 0.5 - 197)) / 4.0, 0, 1)
dust = 0.8 + 0.4 * fbm(xx / 3.0, yy / 40.0, 3, 13)
bvis = np.ones((H, W), np.float32)
for i in range(1, 80):
    bvis = np.where((yy - i >= 0) & sample(solid, xx, yy - i) & (yy < WATER_Y), 0.0, bvis)
shaft_air = sh * dust * bvis * (yy < WATER_Y)
mist = np.clip(fbm(xx / 60.0, yy / 6.0, 4, 71) * 2.2 - 0.7, 0, 1) * np.exp(-((yy - 78) / 8.0) ** 2) * (yy < WATER_Y)
M = mist * 0.22 * (0.5 + 0.9 * far)
SH = 0.22 * shaft_air

f = A + M + SH * 0.7
f = np.where(layer == 9, 0.90 * A + M + SH * 0.8, f)
f = np.where(layer == 1, 0.74 * A + M + SH * 0.9, f)
f = np.where(layer == 2, 0.58 * A + 0.8 * M + SH, f)
f = np.where(layer == 3, 0.38 * A + 0.4 * M + SH * 1.1, f)

# ------------------------------------------------------------------ water: the same recipe with a second ramp
depth = np.clip(yy - WATER_Y, 0, 200)
gfar = (0.26 + 0.36 * np.exp(-((xx - VPX) / 120.0) ** 2)) * np.exp(-depth / 120.0)
cone_half = 13.0 + 0.20 * depth
ray = 0.50 + 0.85 * fbm((xx - 197) / (1.0 + depth * 0.012) / 2.6, depth / 60.0, 3, 5)
cone = np.clip((cone_half - np.abs(xx + 0.5 - 197)) / 4.0, 0, 1) * np.exp(-depth / 62.0) * ray
gw = gfar + 0.20 * cone
G0 = gw + 0.52 * cone
G = G0.copy()
G = np.where(layer == 9, 0.88 * gw + 0.40 * cone, G)
G = np.where(layer == 1, 0.72 * gw + 0.36 * cone, G)
G = np.where(layer == 2, 0.54 * gw + 0.30 * cone, G)
G = np.where(layer == 3, 0.34 * gw + 0.18 * cone + 0.012, G)
# low-water line: below it the far masonry is slimed darker
lw = 156 + np.floor(hash2(np.floor(xx / 3), 0, 31) * 3)
G = np.where((layer >= 1) & (layer <= 3) & (yy > lw), G * 0.78, G)

# play plane: black with a wet rim where an edge faces light
val = np.where(under, G, f)
f4 = np.full((H, W), 0.010, np.float32)
bx_ = xx + snx * 2.4; by_ = yy + sny * 2.4
behind = sample(np.where(layer == 4, 0.0, val), bx_, by_)
tdx = VPX - xx; tdy = 40 - yy; tdn = np.sqrt(tdx * tdx + tdy * tdy) + 1e-6
tl = np.clip(snx * tdx / tdn + sny * tdy / tdn, 0, 1)
rim = (sdepth == 1) & solid
f4 = np.where(rim, np.maximum(f4, behind * (0.20 + 0.5 * tl)), f4)
val = np.where(layer == 4, f4, val)

col = np.where(under[..., None], wat.sample(wat.band(val, BAND)), fog.sample(fog.band(val, BAND)))
cls = np.where(under, 4, 0).astype(np.int32)                     # palette class: 0 air fog, 4 water fog

# ------------------------------------------------------------------ static emitters: crust rings on the old tide strata
emis = np.zeros((H, W, 3), np.float32)
acc_core, acc_mid, acc_dim = lin(ACC[2]), lin(ACC[1]), lin(ACC[0])
crust = np.zeros((H, W), bool)
for (y0, sd, th) in ((106, 1, 0.45), (134, 3, 0.6)):
    crust |= rect(52, y0, 78, y0 + 1) & (hash2(np.floor(xx / 2), y0, 60 + sd) > th)
crust &= solid
emis[crust] = acc_dim
emis[crust & (sdepth <= 2)] = acc_mid

# ------------------------------------------------------------------ dynamic layer: creatures
body = np.zeros((H, W), bool)
thin = np.zeros((H, W), bool)
pale = np.zeros((H, W), np.float32)
skin = np.zeros((H, W), bool)
dyn_e = np.zeros((H, W, 3), np.float32)
lamps = []

# --- the ribbon hunter, free in the flood: the same animal that waits in culverts at low tide
sp = [(150, 125), (165, 118), (182, 109), (200, 104), (218, 105), (236, 113), (254, 122), (272, 128), (290, 127), (306, 120), (326, 110)]
rr = [6.8, 7.8, 8.8, 9.4, 9.4, 9.0, 8.2, 7.2, 6.2, 5.2, 4.2]
hunter = chain(sp, rr)
hunter |= capsule(150, 124, 137, 128, 6.8, 4.8)                 # wedge skull
hunter |= capsule(135, 125, 123, 122, 2.7, 1.4) | capsule(123, 122, 114, 125, 1.4, 0.6)   # caliper jaw, upper
hunter |= capsule(136, 131, 125, 135, 2.5, 1.4) | capsule(125, 135, 115, 131, 1.4, 0.6)   # caliper jaw, lower
# dorsal sail: one smooth membrane with a spine at every body point
base_pts, tip_pts = [], []
lens = [3, 9, 17, 21, 20, 16, 12, 9, 6, 3]
for i in range(0, 10):
    x0, y0 = sp[i]
    j0, j1 = max(i - 1, 0), min(i + 1, len(sp) - 1)
    dxs = sp[j1][0] - sp[j0][0]; dys = sp[j1][1] - sp[j0][1]
    n = np.hypot(dxs, dys)
    nx, ny = dys / n, -dxs / n                                  # dorsal side (up) for a body lying head-left
    ln = lens[i]
    base_pts.append((x0 + nx * rr[i] * 0.5, y0 + ny * rr[i] * 0.5))
    tip_pts.append((x0 + nx * (rr[i] + ln) + dxs / n * 7, y0 + ny * (rr[i] + ln) + dys / n * 7))
# scalloped edge: the membrane sags between the spine tips
edge = []
for i in range(0, 10):
    edge.append(tip_pts[i])
    if i < 9:
        mx = (tip_pts[i][0] + tip_pts[i + 1][0]) / 2; my = (tip_pts[i][1] + tip_pts[i + 1][1]) / 2
        bx = (base_pts[i][0] + base_pts[i + 1][0]) / 2; by = (base_pts[i][1] + base_pts[i + 1][1]) / 2
        edge.append((mx + (bx - mx) * 0.50, my + (by - my) * 0.50))
thin |= poly(base_pts + edge[::-1])
spines = np.zeros((H, W), bool)
for i in range(1, 10):
    spines |= line(base_pts[i][0], base_pts[i][1], tip_pts[i][0], tip_pts[i][1])
# pectoral and pelvic fins: membrane with a dark leading ray
arm = capsule(170, 124, 181, 133, 3.0, 2.2) | capsule(181, 133, 193, 134, 2.2, 1.4)    # forelimb swept back
arm |= line(193, 134, 198, 133) | line(193, 135, 198, 136)
streamer = line(141, 131, 150, 138) | line(150, 138, 164, 141) | line(164, 141, 176, 146)   # chin barbel trailing
thin &= ~hunter
# where the sail cuts the surface: swept needles joined by a sagging web
thin &= ~(yy < WATER_Y)
spines &= ~(yy < WATER_Y)
crest = [(191, 2), (204, 8), (217, 7), (230, 4), (241, 1)]
fin_out = np.zeros((H, W), bool)
for (cx, ch) in crest:
    fin_out |= line(cx - ch * 0.45, WATER_Y - 1, cx, WATER_Y - ch)
for (x0, h0), (x1, h1) in zip(crest[:-1], crest[1:]):
    u = np.clip((xx - x0) / float(x1 - x0), 0, 1)
    web = (h0 + (h1 - h0) * u) * (0.18 + 0.62 * (2 * u - 1) ** 2)
    fin_out |= (xx >= x0) & (xx <= x1) & (yy < WATER_Y) & (yy >= WATER_Y - np.maximum(web, 1.0))
body |= hunter | spines | arm | streamer | fin_out
thin &= ~fin_out
for i in range(1, 10):
    ex, ey = sp[i][0], sp[i][1] + rr[i] * 0.35
    dyn_e[int(ey), int(ex)] = acc_core if i % 2 == 1 else acc_mid
pale[123, 141] = 0.9; pale[123, 142] = 0.9; pale[124, 141] = 0.9

HOOD = ["..KKK..",
        ".KKKKK.",
        "KKaAaKK",
        "..aAa..",
        ".K.K.K.",
        "K..K..K"]
def stamp(rows, x, y, flip=False):
    for j, r in enumerate(rows):
        r = r[::-1] if flip else r
        for i, ch in enumerate(r):
            px = x + i; py = y + j
            if not (0 <= px < W and 0 <= py < H) or ch == '.':
                continue
            if ch in 'Kks':
                body[py, px] = True
            if ch == 's':
                skin[py, px] = True
            if ch == 'a':
                dyn_e[py, px] = acc_mid
            if ch == 'A':
                dyn_e[py, px] = acc_core
            if ch == 'o':
                dyn_e[py, px] = lin(LAMP[0])
            if ch == 'O':
                dyn_e[py, px] = lin(LAMP[1])
            if ch == 'e':
                body[py, px] = True; pale[py, px] = 0.9
# grazers stranded by the flood on the walkway remnant
for (gx_, flip) in ((238, False), (251, True)):
    stamp(HOOD, gx_, 64, flip)
    lamps.append((gx_ + 3.5, 67.0, 10.0, lin(ACC[1]), 0.9, 'down'))

# --- the player, lantern dimmed, pressed to the column
PL = ["........sss..",
      ".......sKKKs.",
      "ss....sKKKeK.",
      "KKssssKKKKKK.",
      "sKKKKKKKKKK..",
      "..KKKKKKKKOo.",
      "..KK..KK.oo..",
      ".KK..KK......"]
PX, PY = 84, 62
stamp(PL, PX, PY)
SAC = (PX + 10.5, PY + 6.0)
lamps.append((SAC[0], SAC[1], 17.0, np.array([1.0, 0.80, 0.56], np.float32), 1.3, 'hero'))

# ------------------------------------------------------------------ lamps
lit_h = np.zeros((H, W, 3), np.float32)
lit_a = np.zeros((H, W, 3), np.float32)
g4 = lum(alb4)[..., None]
for (lx, ly, rad, rgb, strength, kind) in lamps:
    vis, d, ux, uy = lamp_vis(lx, ly, rad, solid, steps=40)
    fall = step_bands(np.clip(1 - d / rad, 0, 1) ** 2, 6)
    if kind == 'down':
        fall = fall * np.clip((yy + 0.5 - ly) / 3.0 + 0.6, 0, 1)
    ax_ = xx + snx * (sdepth + 1.2); ay_ = yy + sny * (sdepth + 1.2)
    v4 = sample(vis * fall, ax_, ay_) * np.exp(-(sdepth - 1) * 0.8) * (sdepth > 0) * (sdepth <= 4)
    lam4 = np.clip(snx * sample(ux, ax_, ay_) + sny * sample(uy, ax_, ay_), 0.0, 1) * 0.8 + 0.2
    if kind == 'hero':
        lit_h += (solid * v4 * lam4 * strength)[..., None] * alb4 * rgb
    else:
        lit_a += (solid * v4 * lam4 * strength)[..., None] * g4 * 1.8 * rgb
e_blur = blur(emis, 2.0) * 4.0
lit_a += e_blur * (solid & (sdepth <= 3))[..., None] * g4 * 1.4
col = col + lit_h + lit_a + emis
cls = np.where(lum(lit_h) > 0.004, 1, cls)
cls = np.where(lum(lit_a) > np.maximum(0.004, lum(lit_h)), 2, cls)

# ------------------------------------------------------------------ composite creatures
col = np.where(thin[..., None], col * 0.46, col)
bcol = np.where(under[..., None], wat.sample(np.where(pale > 0, pale, 0.0)), fog.sample(np.where(pale > 0, pale, 0.0)))
dsac = np.sqrt((xx + 0.5 - SAC[0]) ** 2 + (yy + 0.5 - SAC[1]) ** 2)
bcol = np.where(skin[..., None], lin(STONE[0]) * np.where(dsac < 6, 1.3, 0.75)[..., None], bcol)
col = np.where(body[..., None], bcol, col)
cls = np.where(body, np.where(under, 4, 0), cls)
cls = np.where(skin, 1, cls)
col = col + dyn_e
all_e = emis + dyn_e

col = np.where(L5[..., None], fogc(0.0), col)
cls = np.where(L5, 0, cls)

# ------------------------------------------------------------------ the surface
# refraction: under water the picture slips sideways by a pixel in stepped rows
wob = np.rint(np.sin(yy * 0.42 + 1.3) * 0.9).astype(int)
src_x = np.clip(xx.astype(int) + np.where(under, wob, 0), 0, W - 1)
col = col[yy.astype(int), src_x]
cls = cls[yy.astype(int), src_x]
all_e = all_e[yy.astype(int), src_x]
# mirror of the air scene in the first rows under the surface
rd = np.clip(yy - WATER_Y, 0, 40)
mir_y = np.clip(WATER_Y - 1 - rd * 1.3, 0, H - 1).astype(int)
mwob = np.rint(np.sin(yy * 1.7) * 1.6).astype(int)
refl = col[mir_y, np.clip(xx.astype(int) + mwob, 0, W - 1)]
k_ref = 0.42 * np.exp(-rd / 5.5) * under * ~L5 * (layer != 4)
col = col + refl * k_ref[..., None] * np.array([0.55, 0.9, 0.95], np.float32)
refl_e = all_e[mir_y, np.clip(xx.astype(int) + mwob, 0, W - 1)] * (0.9 * np.exp(-rd / 7.0) * under * ~L5 * (layer != 4))[..., None]
col = col + refl_e
all_e = all_e + refl_e * 0.5
surf = (yy == WATER_Y) & ~solid & ~L5
air_above = sample(f, xx, np.full((H, W), WATER_Y - 3.0))
glint = fog.sample(np.clip(air_above * 0.95 + 0.10 + 0.5 * sh * (hash2(np.floor(xx / 2), 0, 3) > 0.4), 0, 1))
col = np.where(surf[..., None], glint, col)
cls = np.where(surf, 0, cls)
col = np.where(((yy == WATER_Y + 1) & ~solid & ~L5)[..., None], col * 0.35, col)
fx = np.where(fin_out.any(0))[0]
wake = np.zeros((H, W), bool)
if len(fx):
    wake |= rect(fx.min() - 7, WATER_Y - 1, fx.min() - 1, WATER_Y) & (xx % 3 != 0)
    wake |= rect(fx.max() + 2, WATER_Y - 1, fx.max() + 9, WATER_Y) & (xx % 3 != 1)
for rx in (36, 128, 150, 232, 262, 306):
    wake |= rect(rx - 2, WATER_Y, rx + 3, WATER_Y + 1) | rect(rx, WATER_Y - 1, rx + 1, WATER_Y)
wake &= ~solid & ~L5 & ~body
col = np.where(wake[..., None], fogc(0.95), col)
cls = np.where(wake, 0, cls)

# weather: drips from the oculus rim, motes in the shaft, specks hanging in the water
drip = np.zeros((H, W), bool)
for (dx0, y0, y1, sd, th) in ((186, 12, 74, 1, 0.72), (208, 12, 74, 2, 0.78), (199, 12, 74, 3, 0.9)):
    drip |= rect(dx0, y0, dx0 + 1, y1) & (hash2(xx, np.floor(yy / 2), sd) > th)
col = np.where(drip[..., None], col * 0.6 + fogc(0.9) * 0.6, col)
mote = (hash2(xx, yy, 123) > 0.994) & (shaft_air > 0.5) & ~solid
col = np.where(mote[..., None], fogc(0.95), col)
speck = (hash2(xx, yy, 321) > 0.9975) & under & ~solid & ~body & ~L5 & (yy > WATER_Y + 3)
speck_b = speck & (cone > 0.12)
col = np.where(speck[..., None], col + wat.sample(np.full((H, W), 0.55, np.float32)) * 0.5, col)
col = np.where(speck_b[..., None], lin(ACC[1]), col)
all_e = np.where(speck_b[..., None], lin(ACC[1]) * 0.6, all_e)

# ------------------------------------------------------------------ bloom (emitters only) and grade
bloom = blur(all_e, 1.0) * 0.34 + blur(all_e, 3.2) * 0.20
bloom = np.where(L5[..., None], 0, bloom)
bloom = np.where(body[..., None], bloom * 0.12, bloom)
col = col + bloom
cls = np.where((lum(all_e) > 0) | ((lum(bloom) > 0.012) & ~body), 3, cls)
col = col / (1.0 + 0.12 * lum(col)[..., None])

rgb8, idx = quantise_classes(col, PALETTE, cls, {
    0: FOG,
    4: WAT + ACC[:1],
    1: FOG + STONE + BRICK + LAMP[:1],
    2: FOG + WAT + ACC[:2],
    3: FOG + WAT + ACC + LAMP,
}, dead=0.36)
save(rgb8, 'key2', OUT)
print('key2 saved')
stats(idx, PALETTE, {'black': FOG[:3] + WAT[:2], 'fog dark': FOG[3:6], 'fog light': FOG[6:], 'water': WAT[2:], 'accent': ACC,
                     'lamp': LAMP, 'material': STONE + BRICK})
print('  static emissive px', int((lum(emis) > 0).sum()), ' dynamic emissive px', int((lum(dyn_e) > 0).sum()), ' foreground %.1f%%' % (100.0 * L5.mean()))
print('  fog steps 8-9: %.1f%%' % (100.0 * np.isin(idx, [8, 9]).mean()))
