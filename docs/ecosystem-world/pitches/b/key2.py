# key2: a cistern at high tide. Light is volumetric here: halos in the murk, cut-out piers, caustics
# on the vaults. The Shutter (deep-water apex) passes; the Wick holds still in a wall niche.
import sys, os
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ebb import *

OUT = os.path.dirname(os.path.abspath(__file__))
rng = np.random.RandomState(11)
VOID = L('#040509')

# ------------------------------------------------------------ 1. tile grid (64 x 36, 5 px)
g = np.zeros((ROWS, COLS), bool)
PIERS = [40, 122, 207, 285, 372]                 # pier centrelines (px); vaults spring between them
for c in range(COLS):
    x = c * T + 2.5
    cy = 0.0
    for a, b in zip(PIERS[:-1], PIERS[1:]):
        if a <= x < b:
            u = (x - (a + b) / 2) / ((b - a) / 2)
            cy = 41 - 29 * np.sqrt(max(0.0, 1 - u * u))
    if x < 40:
        cy = 41
    g[0:int(round(cy / T)), c] = 1               # stepped (corbelled) vault: the arch is made of tiles
g[33:36, :] = 1                                   # floor
g[32, 13:23] = 1; g[31, 15:20] = 1                # rubble mounds
g[32, 43:53] = 1; g[31, 46:51] = 1
g[:, 0:8] = 1                                     # left wall (x < 40)
g[19:21, 4:8] = 0                                 # the niche (x 20..40, y 95..105)
g[:, 61:64] = 1                                   # right wall
g[15:27, 61:64] = 0                               # the big culvert the Shutter came through
solid = tiles_to_px(g)
for (cx, cy, w, h) in ((38, 95, 2, 1), (40, 105, 2, 2), (303, 75, 2, 2), (110, 160, 3, 2), (228, 160, 2, 2)):
    solid[cy:cy + h, cx:cx + w] = False
depth, ny, nx = depth_and_nearest(solid)
WATER_Y = 31

# ------------------------------------------------------------ 2. static G-buffer bake: far wall, far piers, mid piers
BW, BH = 10, 5
course = (IY // BH); off = (course % 2) * (BW // 2)
bx = (IX + off) // BW
hm = (IY % BH) == BH - 1
vm = ((IX + off) % BW) == BW - 1
mortar = hm | vm
bh = hash2(bx, course, 5)
brick_c = np.array([0.36, 0.27, 0.25], np.float32)

alb = np.zeros((H, W, 3), np.float32) + brick_c * (0.70 + 0.55 * bh[..., None])
alb[mortar] = np.array([0.11, 0.10, 0.10])
hgt = np.where(mortar, 0.35, 1.0 + (bh - 0.5) * 0.3).astype(np.float32)
layer = np.zeros((H, W), np.int32)               # 0 far wall, 1 far piers, 2 mid piers and niche
emis = np.zeros((H, W, 3), np.float32)

# far wall: a blind arcade, slimed
slime = fbm(XX, YY * 0.6, 22, 9)
alb = alb * 0.7 + np.array([0.10, 0.20, 0.17], np.float32) * 0.3 * (0.6 + slime[..., None])
for acx in (81, 164, 246):
    arc = ((np.abs(XX - acx) < 26) & (YY >= 86)) | (np.hypot(XX - acx, YY - 86) < 26)
    hgt[arc] = -1.5; alb[arc] *= 0.45
    edge = ((np.abs(np.abs(XX - acx) - 27.5) < 1.6) & (YY >= 86)) | ((np.abs(np.hypot(XX - acx, YY - 86) - 27.5) < 1.6) & (YY < 86))
    alb[edge] = np.array([0.46, 0.44, 0.40]); hgt[edge] = 1.8

# far piers: thin, further back in the hall
far_pier = np.zeros((H, W), bool)
for fx in (62, 164, 247):
    far_pier |= (np.abs(XX - fx) < 5) & (YY > 44)
    far_pier |= (np.abs(XX - fx) < 8) & (YY > 44) & (YY < 50)
alb[far_pier] = np.array([0.20, 0.21, 0.22]); hgt[far_pier] = 3.0 + 1.5 * np.sin(np.clip((XX % 1000), 0, 1))[far_pier]
alb[far_pier & hm] *= 0.6
layer[far_pier] = 1

# mid piers: brick, in the wall plane; the colony climbs them
mid_pier = np.zeros((H, W), bool)
for mx in (122, 285):
    mid_pier |= (np.abs(XX - mx) < 10) & (YY > 38)
    mid_pier |= (np.abs(XX - mx) < 14) & (YY > 38) & (YY < 47)       # capital
    mid_pier |= (np.abs(XX - mx) < 13) & (YY > 157)                  # base
alb[mid_pier] = (brick_c * (0.75 + 0.5 * bh[..., None]))[mid_pier]
alb[mid_pier & mortar] = np.array([0.11, 0.10, 0.10])
hgt[mid_pier] = np.where(mortar, 4.35, 5.0 + (bh - 0.5) * 0.3)[mid_pier]
layer[mid_pier] = 2
niche = (XX >= 20) & (XX < 40) & (YY >= 95) & (YY < 105)
layer[niche] = 2
alb[niche] = (brick_c * (0.9 + 0.3 * bh[..., None]))[niche]; alb[niche & mortar] = np.array([0.12, 0.11, 0.11])

# seam-glow: a ladder of lit joints up the right pier, a smaller one low on the left pier
JADE = L('#62eab0'); JADE_HOT = L('#cdffe6')
def colony(blobs, region, seed, thr=0.14):
    cov = np.zeros((H, W), np.float32) - 1
    for (cx, cy, rx, ry) in blobs:
        cov = np.maximum(cov, 1 - np.hypot((XX - cx) / rx, (YY - cy) / ry))
    base = cov.copy()
    cov = cov + (fbm(XX, YY * 1.4, 14, seed) - 0.5) * 0.9
    cov[base < -0.3] = -1
    seam = mortar & (cov > thr) & region & ~solid & (vnoise(XX, YY, 4.0, seed + 1) > 0.2)
    si = np.clip(cov * 1.7, 0.2, 1.0) * (0.45 + 0.55 * vnoise(XX, YY, 5.0, seed + 2))
    emis[seam] = JADE * (si[seam][:, None] * 1.6)
    buds = mortar & hm & (hash2(bx, course, seed + 3) > 0.6) & ((IX + off) % BW == 4) & (cov > 0.4) & region & ~solid
    buds = buds | shift(buds, 1, 0, False) | shift(buds, 0, -1, False)
    emis[buds] = JADE_HOT * 1.6
    alb[seam | buds] = np.array([0.2, 0.5, 0.35])
    return seam | buds
c1 = colony([(285, 106, 13, 48), (285, 150, 16, 12)], mid_pier, 61)
c1b = colony([(262, 140, 16, 14)], (layer == 0), 67, thr=0.34)
c2 = colony([(122, 136, 12, 22)], mid_pier, 71)

beadpts = []
for (sx, y0, ln, ph) in ((152, 164, 38, 0.3), (163, 164, 26, 1.7), (174, 164, 49, 2.9), (240, 154, 31, 0.9), (95, 154, 22, 4.0), (62, 164, 35, 5.1)):
    nextb = 4 + int(hash2(sx, 1, 7) * 5)
    for k in range(ln):
        yy_ = y0 - k
        xx_ = sx + int(round(2.6 * np.sin(k * 0.12 + ph) * (k / ln)))
        if solid[yy_, xx_]:
            continue
        alb[yy_, xx_] = np.array([0.10, 0.22, 0.18]); hgt[yy_, xx_] = 6.5; layer[yy_, xx_] = 2
        emis[yy_, xx_] = JADE * 0.035                                  # the thread itself is barely lit
        if k == nextb or k == ln - 1:
            emis[yy_, xx_] = JADE * (0.8 if k < ln - 1 else 1.5)
            beadpts.append((xx_, yy_))
            nextb = k + 5 + int(hash2(sx, k, 8) * 6)

# clamped Rasps on the piers: lights out, they read as rivets
for (rx, ry) in ((118, 92), (127, 74), (279, 60), (290, 52)):
    m = (np.abs(XX - rx) < 2) & (np.abs(YY - ry) < 1.5)
    alb[m] = np.array([0.03, 0.035, 0.05]); hgt[m] = 6.2

# ------------------------------------------------------------ 3. solids
salb = np.zeros((H, W, 3), np.float32) + np.array([0.46, 0.37, 0.35]) * (0.8 + 0.4 * bh[..., None])
salb[mortar] *= 0.45

# ------------------------------------------------------------ 4. dynamic layer
dyn_m = np.zeros((H, W), bool)
dyn_a = np.zeros((H, W, 3), np.float32)
dyn_e = np.zeros((H, W, 3), np.float32)
CREAT = np.array([0.05, 0.055, 0.07], np.float32)
def put(mask, a=CREAT):
    dyn_m[mask] = True; dyn_a[mask] = a; dyn_e[mask] = 0

def catmull(P, n=24):
    P = np.array(P, np.float32); out = []
    Q = np.vstack([P[0] * 2 - P[1], P, P[-1] * 2 - P[-2]])
    for i in range(1, len(Q) - 2):
        p0, p1, p2, p3 = Q[i - 1], Q[i], Q[i + 1], Q[i + 2]
        for t in np.linspace(0, 1, n, endpoint=False):
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    out.append(P[-1])
    return np.array(out)

# --- the Shutter: a long ribbon of overlapping plates. Light leaks from the gaps on the outside of
# every bend, so its glow is its motion. No eyes; a fan of barbels feels for moving water.
CR = L('#ff472c'); CR_HOT = L('#ffa98a')
ctrl = [(356, 80), (324, 97), (294, 109), (266, 111), (242, 98), (222, 78), (198, 63), (170, 59), (146, 68), (126, 84), (104, 97), (80, 102)]
curve = catmull(ctrl)
seglen = np.hypot(*np.diff(curve, axis=0).T)
arc = np.concatenate([[0], np.cumsum(seglen)])
total = arc[-1]
PL_LEN = 9.0
nplates = int(total // PL_LEN)
sp = np.array([[np.interp(total - i * PL_LEN, arc, curve[:, 0]), np.interp(total - i * PL_LEN, arc, curve[:, 1])] for i in range(nplates + 1)])  # head first
def radius(i):
    t = i / nplates
    return 4.0 + 5.2 * np.clip(t / 0.10, 0, 1) ** 0.6 * (1 - np.clip((t - 0.30) / 0.85, 0, 1) ** 1.3) if t > 0.03 else 7.5
shutter = np.zeros((H, W), bool)
for i in range(nplates):
    a, b = sp[i], sp[i + 1]
    r = radius(i)
    shutter |= capsule(a[0], a[1], b[0], b[1], r, max(1.0, r - 1.5))     # each plate is wider at its front: a louvred outline
# head: a blunt bulkhead plate
hd = sp[0]; hv = (sp[0] - sp[1]) / np.hypot(*(sp[0] - sp[1]))
head = capsule(hd[0] - hv[0] * 2, hd[1] - hv[1] * 2, hd[0] + hv[0] * 9, hd[1] + hv[1] * 9, 9.6, 8.6)
front_pl = ((XX - (hd[0] + hv[0] * 12)) * hv[0] + (YY - (hd[1] + hv[1] * 12)) * hv[1]) < 0      # flat front
shutter |= head & front_pl
put(shutter)
# plate joints: a faint line across the body at every overlap, so the armour reads even unlit
joint = np.zeros((H, W), bool)
for j in range(1, nplates):
    v0 = sp[j] - sp[j - 1]
    nrm = np.array([-v0[1], v0[0]]) / (np.hypot(*v0) + 1e-6)
    r = radius(j)
    joint |= capsule(sp[j][0] - nrm[0] * (r - 1), sp[j][1] - nrm[1] * (r - 1), sp[j][0] + nrm[0] * (r - 1), sp[j][1] + nrm[1] * (r - 1), 0.6) & shutter
# barbels
nose = hd + hv * 13
barb = np.zeros((H, W), bool)
for k, (ang, ln, curl) in enumerate(((-1.0, 14, 0.6), (-0.5, 20, 0.3), (0.0, 24, -0.05), (0.5, 20, -0.4), (1.0, 13, -0.7))):
    base_ang = np.arctan2(hv[1], hv[0])
    px_, py_ = nose[0] - hv[0] * 2, nose[1] - hv[1] * 2 + (k - 2) * 3.2
    for s_ in range(ln):
        a_ = base_ang + ang + curl * (s_ / ln) ** 1.5
        px_ += np.cos(a_); py_ += np.sin(a_)
        xi, yi = int(round(px_)), int(round(py_))
        if 0 <= xi < W and 0 <= yi < H:
            barb[yi, xi] = True
put(barb)
# the slot: the closed mouth leaks a line of light
hn = np.array([-hv[1], hv[0]])
slot_c = hd + hv * 8
for s_ in range(-5, 6):
    xi = int(round(slot_c[0] + hn[0] * s_)); yi = int(round(slot_c[1] + hn[1] * s_))
    dyn_e[yi, xi] = (CR_HOT * 1.5) if abs(s_) <= 1 else CR * (1.3 - 0.12 * abs(s_))
# slits
slit_lamps = []
for j in range(1, nplates):
    v0 = sp[j] - sp[j - 1]; v1 = sp[j + 1] - sp[j]
    turn = np.arctan2(v0[0] * v1[1] - v0[1] * v1[0], v0[0] * v1[0] + v0[1] * v1[1])
    open_ = np.clip((abs(turn) - 0.035) / 0.16, 0, 1)
    if open_ <= 0.02:
        continue
    nrm = np.array([-v0[1], v0[0]]) / (np.hypot(*v0) + 1e-6)
    side = -np.sign(turn)                         # the outside of the bend
    r = radius(j)
    n_px = int(round(1 + open_ * (r - 1)))
    for s_ in range(n_px):
        d_ = r - 1.0 - s_
        xi = int(round(sp[j][0] + nrm[0] * side * d_)); yi = int(round(sp[j][1] + nrm[1] * side * d_))
        if 0 <= xi < W and 0 <= yi < H and dyn_m[yi, xi]:
            dyn_e[yi, xi] = (CR_HOT if (s_ == 0 and open_ > 0.6) else CR) * (0.7 + 0.9 * open_)
    if open_ > 0.45:
        slit_lamps.append((float(sp[j][0] + nrm[0] * side * r), float(sp[j][1] + nrm[1] * side * r), 9.0, 0.5 + 0.6 * open_))
# tail filaments are off-screen to the right; the body simply leaves the frame

# --- the Wick, holding still in the niche, sac drawn down to an ember
WX, WY = 22, 97
GOLD = L('#ffd272'); GOLD_HOT = L('#fff2cc')
WICK = [
    ".........f.f...",
    "t........fhhh..",
    "tt......hhhhhh.",
    ".tt.bbbbhhhheh.",
    "..tbbbbbbbbhhs.",
    "...bbbbbbbbbSs.",
    "...ll...ll.....",
    "...l....l......",
]
wick = np.zeros((H, W), bool); sac = np.zeros((H, W), bool); hot = np.zeros((H, W), bool)
for j, row in enumerate(WICK):
    for i, chx in enumerate(row):
        if chx in 'fhtbel':
            wick[WY + j, WX + i] = True
        elif chx in 'sS':
            sac[WY + j, WX + i] = True
            hot[WY + j, WX + i] = chx == 'S'
put(wick)
dyn_m[sac] = True; dyn_a[sac] = CREAT; dyn_e[sac] = GOLD * 0.9
dyn_e[hot] = GOLD_HOT * 1.8
SAC = (WX + 12.5, WY + 4.5)
wick_all = wick | sac

# --- Rasps that rode the tide up into the air pocket: still lit
CY = L('#38c4ea'); CY_HOT = L('#a4eeff')
AIR_RASPS = [(62, 24, 0), (71, 19, 1), (84, 22, 0), (93, 26, 1)]
for (x, y, d) in AIR_RASPS:
    s_ = 1 if d else -1
    for (ox, oy) in ((0, -2), (1, -2), (-1, -1), (0, -1), (1, -1), (2, -1), (-1, 0), (0, 0), (1, 0), (2, 0)):
        dyn_m[y + oy, x + ox * s_] = True; dyn_a[y + oy, x + ox * s_] = CREAT; dyn_e[y + oy, x + ox * s_] = 0
    dyn_e[y, x] = CY_HOT * 1.8; dyn_e[y, x + s_] = CY_HOT * 1.4; dyn_e[y - 1, x] = CY * 1.2

# ------------------------------------------------------------ 5. lights
occ = solid.copy()
under = ((YY >= WATER_Y) & ~solid).astype(np.float32)
K_COOL = (0.040, 0.012, 0.006)     # jade and cyan drift toward blue with distance
K_WARM = (0.020, 0.020, 0.020)     # warm light keeps its hue and simply dies sooner
groups = [
    Group(L('#3fe6a4'), [(285.0, 108.0, 118.0, 1.45), (268.0, 136.0, 50.0, 0.35), (285.0, 66.0, 50.0, 0.42)], falloff=1.5, water_k=K_COOL, name='colony'),
    Group(L('#3fe6a4'), [(122.0, 138.0, 60.0, 1.15)], falloff=1.4, water_k=K_COOL, name='colony2'),
    Group(L('#ffb84a'), [(SAC[0] + 0.5, SAC[1], 50.0, 1.4)], falloff=1.3, water_k=K_WARM, name='wick'),
    Group(L('#ff472c'), slit_lamps, falloff=1.2, shadows=False, water_k=K_WARM, name='slits'),
    Group(L('#48cdf0'), [(x + 0.0, y - 0.5, 9.0, 0.9) for (x, y, d) in AIR_RASPS], falloff=1.2, shadows=False, water_k=K_COOL, name='rasps'),
]
POWER = {'colony': 0.62, 'colony2': 0.62, 'wick': 1.3, 'slits': 0.8, 'rasps': 0.8}
RIMK = {'colony': 0.9, 'colony2': 0.9, 'wick': 1.3, 'slits': 0.0, 'rasps': 0.3}
WALLK = {'colony': 1.0, 'colony2': 1.0, 'wick': 1.0, 'slits': 0.0, 'rasps': 1.0}       # slits do not light walls: emission and murk only
# what each hue looks like scattered in the murk
SCATC = {'colony': np.array([0.03, 0.42, 0.50]), 'colony2': np.array([0.03, 0.42, 0.50]), 'wick': np.array([0.80, 0.36, 0.05]),
         'slits': np.array([0.45, 0.04, 0.02]), 'rasps': np.array([0.1, 0.5, 0.8])}
lit = light_groups(groups, occ, underwater=under)

AMB = np.array([0.010, 0.014, 0.020], np.float32)
LAYER_LIGHT = np.array([0.42, 0.6, 1.0], np.float32)[layer]      # the far wall takes less light
FAMILY = {'colony': 'jade', 'colony2': 'jade', 'wick': 'gold', 'slits': 'crimson', 'rasps': 'cyan'}
fam_wall = {f: np.zeros((H, W, 3), np.float32) for f in sorted(set(FAMILY.values()))}
fam_air = {f: np.zeros((H, W, 3), np.float32) for f in sorted(set(FAMILY.values()))}
fam_scat = {f: np.zeros((H, W, 3), np.float32) for f in sorted(set(FAMILY.values()))}
for gdef, (Fb, ux, uy, trans, Fraw) in zip(groups, lit):
    c = gdef.col * POWER[gdef.name]
    fam_air[FAMILY[gdef.name]] += Fb[..., None] * c * trans * WALLK[gdef.name]
    fam_wall[FAMILY[gdef.name]] += (Fb * relief(hgt, ux, uy))[..., None] * c * trans * WALLK[gdef.name]
    Fs = band(Fraw, edge_px=11.0, wobble=0.10, seed=40 + len(gdef.name))       # in water the bands dissolve into dither
    fam_scat[FAMILY[gdef.name]] += Fs[..., None] * SCATC[gdef.name].astype(np.float32) * POWER[gdef.name] * trans.mean(-1, keepdims=True)
Lwall = owner_mix(fam_wall); Lair = owner_mix(fam_air); Lscat = owner_mix(fam_scat)     # hues do not blend

alb_flat = np.zeros((H, W, 3), np.float32) + np.array([0.24, 0.26, 0.30], np.float32)
alb_flat[layer == 1] *= 1.9
alb_flat[layer == 2] *= 1.5
img = alb_flat * AMB + alb * Lwall * LAYER_LIGHT[..., None]

# caustics: two noise fields, their difference thresholded to a web of thin lines
web = cell_net()
surf_light = blur(Lair[WATER_Y + 3:WATER_Y + 20].mean(0)[None, :, :].repeat(3, 0), 3)[0][None, :, :].repeat(H, 0)       # what reaches the surface above each column
caus_zone = np.clip(1 - np.abs(YY - WATER_Y) / np.where(YY < WATER_Y, 30.0, 16.0), 0, 1)
img += (web * (caus_zone > 0.15))[..., None] * surf_light * 0.9 * np.where(YY < WATER_Y, 1.0, 0.45)[..., None] * (~solid)[..., None]
# air pocket: the wall above the water is lit from below by the surface
airp = (YY < WATER_Y) & ~solid
img[airp] += (alb * surf_light * 0.22)[airp]

# solids
sl = Lair[ny, nx] + (web * (caus_zone > 0.15))[ny, nx][..., None] * surf_light[ny, nx] * 1.4 + (YY < WATER_Y)[..., None] * surf_light[ny, nx] * 0.2
fade = np.where(depth >= 0, np.exp(-np.clip(depth, 0, 9) * 0.9), 0)[..., None]
scol = salb * sl * fade * 1.5
top = solid & ~shift(solid, 0, 1, True)
side = (depth == 0) & ~top
scol[top] = np.maximum(scol[top], L('#1c2531'))
scol[side] = np.maximum(scol[side], L('#121821') * 0.6)
img[solid] = (VOID + scol)[solid]

# ------------------------------------------------------------ 6. creatures
LUM = np.array([0.2126, 0.7152, 0.0722], np.float32)
score = np.stack([Fb * POWER[gd.name] * RIMK[gd.name] * float((gd.col * LUM).sum()) for gd, (Fb, ux, uy, trans, Fraw) in zip(groups, lit)], 0)
dom = score.argmax(0)
rim = np.zeros((H, W, 3), np.float32)
for gi, (gdef, (Fb, ux, uy, trans, Fraw)) in enumerate(zip(groups, lit)):
    rm = rim_mask(dyn_m, ux, uy) & (dom == gi)
    lvl = np.maximum(Fb, LEVELS[2] * (Fb > 0))
    rim += (rm * lvl)[..., None] * gdef.col * POWER[gdef.name] * RIMK[gdef.name] * trans
amb_rim = rim_mask(dyn_m, lit[0][1], lit[0][2])
rim = np.maximum(rim, amb_rim[..., None] * L('#0c2832') * 0.8)
cre = VOID + dyn_a * Lair * 0.25 + rim
cre[joint & (rim.sum(-1) < 1e-4)] = L('#08171f') * 1.0
actor_layer = dyn_m.copy()
img[dyn_m] = cre[dyn_m]
wo = outline_of(wick_all) & ~solid
img[wo & (img.sum(-1) < 0.02)] = L('#3a200a') * 0.9

# ------------------------------------------------------------ 7. water: in-scatter by depth layer, silt, surface
uw = (YY >= WATER_Y) & ~solid
SCAT = np.where(dyn_m, 0.10, np.array([1.0, 0.72, 0.40], np.float32)[layer])     # more water in front of far things
scatter = Lscat * SCAT[..., None] * 0.20
img[uw] = (img * np.exp(-(1.2 * SCAT[..., None]) * np.array([0.9, 0.25, 0.18], np.float32)) + scatter + L('#050c11') * 0.5 * SCAT[..., None])[uw]
# silt: single pixels hanging in the water, lit by whatever halo they are in
specks = uw & ~dyn_m & (hash2(IX, IY, 900) > 0.9925)
img[specks] += (Lscat * 0.30 + L('#0c2832') * 0.6)[specks]

E = emis.copy()
E[dyn_m] = dyn_e[dyn_m]
E[solid & ~dyn_m] = 0
scene = img + E

# front layer: the near pier. Pure black: nothing in front of it scatters light.
front = (np.abs(XX - 207) < 11) & (YY > 38) & ~solid
front |= (np.abs(XX - 207) < 15) & (YY > 38) & (YY < 46)
front |= (np.abs(XX - 207) < 14) & (YY > 157) & ~solid
scene[front] = VOID
E[front] = 0
fe = front & ~shift(front, 1, 0, True)            # a one-pixel rim on its lit side
scene[fe] = (Lscat * 0.25 + L('#0a0d13'))[fe]

# surface: one bright line, a dark line under it, a short mirror band below
surf = (IY == WATER_Y) & ~solid & ~front
scene[surf] = (surf_light * 0.9 + L('#124049') * 0.9)[surf]
under1 = (IY == WATER_Y + 1) & ~solid & ~front
scene[under1] *= 0.45
dpt = np.clip(YY - WATER_Y, 0, None)
mir = (dpt > 1) & (dpt < 12) & uw & ~front
mir_y = np.clip(WATER_Y + 2 + ((dpt - 1) * 3.0).astype(int) + 6, 0, H - 1)
wob2 = np.rint(np.sin(YY * 2.6 + 1.0) * 1.5 + np.sin(XX * 0.45 + YY) * 0.8).astype(int)
refl = scene[mir_y, np.clip(IX + wob2, 0, W - 1)] * (0.30 * np.exp(-dpt * 0.22))[..., None]
scene[mir] += refl[mir]
# the air-side reflection of the Rasps' lights
for (x, y, d) in AIR_RASPS:
    for k in (1, 2, 4):
        if not solid[WATER_Y + k, x]:
            scene[WATER_Y + k, x] += CY * 0.55 / k
# bubbles from the niche
for (bx_, by_) in ((41, 92), (43, 80), (40, 66), (44, 52)):
    scene[by_, bx_] = L('#1c6166') * 1.4

# ------------------------------------------------------------ 8. bloom, grade, palette
scene += bloom(E, strength=0.5, r=2, hbias=1)
final = tonemap(scene, exposure=1.0)
final = write_emitters(final, E)
glint = surf & (hash2(IX // 2, 3, 808) > 0.66) & (surf_light.sum(-1) > 0.085)
final[glint] = L('#eaf7ff')
rgb8, idx = snap(final)
save('key2', rgb8, OUT)
save_crt('key2', rgb8, OUT)
d, b, u = stats(idx)
print(f'dark {d:.2%}  bright {b:.2%}  colours used {u}/{len(PALETTE)}')
