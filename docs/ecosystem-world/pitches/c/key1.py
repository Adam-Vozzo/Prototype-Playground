"""key1: sluice gallery at low tide. Pitch C, "Wet light".

Painted the way the engine has to: procedural G-buffer layers -> numeric lighting ->
water pass -> grade -> dry/wet palette snap. Run: python3 key1.py
"""
import os
import numpy as np
from wetlib import *

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'key1')

YS = 138      # water surface row (low tide)
YHW = 44      # high-water mark, the same world height in every room
FLOOR = 166

AMBER = np.array([1.0, 0.34, 0.05])
MINT = np.array([0.13, 1.0, 0.70])
PALE = np.array([0.72, 1.0, 0.88])     # shaft: ebblight that has fallen a long way and gone pale

K0, K1, K2 = lin(PAL['K0']), lin(PAL['K1']), lin(PAL['K2'])
E1, E2, E3 = lin(PAL['E1']), lin(PAL['E2']), lin(PAL['E3'])

# =====================================================================
# 1. GEOMETRY  (play-plane solids, back wall, bays, fixtures, foreground)
# =====================================================================
silt = np.round(1.6 * np.sin(X / 23.0) + 1.2 * np.sin(X / 7.3 + 1.0) + 2.0 * vnoise(X / 31.0, Y * 0, 3))
solid = np.zeros((H, W), bool)
solid |= Y < 14                                        # gallery crown
GX0, GX1 = 216, 260                                    # grate opening in the crown
grate_open = rect(GX0, 0, GX1, 14)
solid &= ~grate_open
solid |= rect(98, 14, 108, 21) | rect(100, 21, 106, 23)      # transverse rib
solid |= rect(300, 14, 320, 52) | rect(304, 52, 320, 58)     # corbel, right
solid |= (X < 30) & (Y >= 14) & (Y < 76)               # left mass above the culvert mouth
solid |= rect(30, 14, 36, 20) | rect(30, 71, 34, 76)   # corbels
ledge = rect(0, 96, 92, 100) | rect(0, 100, 88, 102) | rect(0, 102, 83, 103)
solid |= ledge
solid |= (Y >= 103) & (X < 34 + (Y - 103) * 0.11)      # battered buttress under the ledge
solid |= Y >= FLOOR + silt                             # channel bed
grate_bars = grate_open & (Y >= 10) & (Y < 13) & (((XI - GX0) % 6) < 2)
occ_static = (solid | grate_bars).astype(np.float64)


def bay(cx, hw=22, spring=80):
    return ((np.abs(X - cx) < hw) & (Y >= spring)) | (np.hypot(X - cx, Y - spring) < hw)


BAYS = [128, 190]
bays = np.zeros((H, W), bool)
ring = np.zeros((H, W), bool)
for cx in BAYS:
    bays |= bay(cx)
    ring |= ((np.abs(X - cx) < 26) & (Y >= 80)) | (np.hypot(X - cx, Y - 80) < 26)
ring &= ~bays

# gate plates hanging in the bays (fixtures: behind the animals, in front of the far void)
gate1 = rect(100, 54, 156, 70) & bays                    # raised: only its lip shows
ga = np.deg2rad(6.0)
gx, gy = X - 190, Y - 126
gu, gv = gx * np.cos(ga) + gy * np.sin(ga), -gx * np.sin(ga) + gy * np.cos(ga)
gate2 = (np.abs(gu) < 23) & (np.abs(gv) < 22) & bays      # dropped and jammed askew, foot in the water
gates = gate1 | gate2
far = bays & ~gates

stems = rect(127, 14, 129, 56) | rect(189, 14, 191, 56)
boxes = rect(123, 16, 133, 26) | rect(185, 16, 195, 26)
bracket = (X >= 34) & (Y >= 103) & ((X - 36) + (Y - 103) * 1.2 < 24) & ~((X - 39) + (Y - 106) * 1.2 < 13)
gauge = rect(157, 40, 162, 152)
iron = (stems | boxes | bracket) & ~solid

layer = np.ones((H, W), int)          # 1 back wall
layer[far] = 0                        # 0 far void
layer[gates] = 2                      # 2 fixtures
layer[iron] = 2
layer[solid] = 3                      # 3 play-plane solid (cut section)

# foreground silhouettes: nearer than the section plane, flat black, always touch a frame edge
fg = np.zeros((H, W), bool)
fg |= rect(0, 172, 104, 180) | rect(40, 122, 51, 180) | rect(37, 120, 54, 124) | rect(37, 148, 54, 151)   # pipe run + riser
wheel_r = np.hypot(X - 314, Y - 152)
spoke = (np.abs((X - 314) - (Y - 152)) < 1.5) | (np.abs((X - 314) + (Y - 152)) < 1.5)
fg |= ((wheel_r < 21) & (wheel_r > 17.5)) | ((wheel_r < 18) & spoke) | (wheel_r < 4.5)                   # hand-wheel
fg |= rect(312, 152, 320, 180)
for yy in range(0, 60, 4):                                                                               # chain
    fg |= rect(40 + (yy // 4 % 2), yy, 42 + (yy // 4 % 2), yy + 3)
fg |= (rect(39, 60, 44, 65) & ~rect(40, 61, 43, 64))

# =====================================================================
# 2. ALBEDO + RELIEF  (brick courses, strata that record the tide, iron, rust)
# =====================================================================
row = YI // 5
off = (row % 2) * 5
bxi = (XI + off) // 10
mortar = (((XI + off) % 10) == 0) | ((YI % 5) == 0)
bh = (hash01(bxi, row, 11) > 0.6) * 1.0                        # two brick tones
hmap = np.where(mortar, 0.0, 0.9 + 0.2 * bh)
missing = (hash01(bxi, row, 12) > 0.965) & ~mortar
hmap = np.where(missing, -0.6, hmap)

for cx in BAYS:
    ang = np.arctan2(Y - 80, X - cx)
    rr = np.hypot(X - cx, Y - 80)
    arc = ring & (Y < 80)
    vmort = np.abs(np.sin(ang * 13.0)) < 0.28
    hmap = np.where(arc, np.where(vmort, 0.5, 1.9), hmap)
    jamb = ring & (Y >= 80)
    hmap = np.where(jamb, np.where(YI % 5 == 0, 0.5, 1.9), hmap)
    mortar = np.where(arc, vmort, np.where(jamb, YI % 5 == 0, mortar))

dry_brick = lin('#9a917a')
tide_brick = lin('#7d7b66')
slime_brick = lin('#2f5040')
tz = np.clip((Y - (YS - 46)) / 46.0, 0, 1) ** 1.3          # greening starts 46 px above low water
base_alb = np.where((Y < YHW)[..., None], dry_brick,
                    tide_brick * (1 - tz[..., None]) + slime_brick * tz[..., None])
alb = base_alb * (0.94 + 0.12 * bh)[..., None]
alb = np.where(ring[..., None], alb * 1.9, alb)
alb = np.where(mortar[..., None], alb * 0.5, alb)
alb = np.where(missing[..., None], alb * 0.2, alb)

# limescale: one pale crust at the high-water mark, with runs
rag = np.round(1.2 * vnoise(X / 6.0, Y * 0, 21))
scale_line = (Y >= YHW + rag) & (Y < YHW + rag + 2)
runs = (hash01(XI, 0, 22) > 0.86) & (Y >= YHW) & (Y < YHW + 3 + 9 * hash01(XI, 1, 23))
alb = np.where((scale_line | runs)[..., None], lin('#d4d8ba'), alb)
# older, fainter mineral rings lower down: the wall is a tide chart
for yr, sd in ((63, 31), (82, 32), (100, 33)):
    sag = np.round(1.0 * np.sin(X / 17.0 + sd))
    old = (YI == yr + sag) & (hash01(XI // 3, sd, 34) > 0.35)
    alb = np.where(old[..., None], alb * 1.6 + 0.02, alb)

# wet band: the wall is still wet for 16 px above the falling surface
wet = (Y > YS - 16) & (Y < YS)
alb = np.where(wet[..., None], alb * 0.7, alb)

# iron: gates, stems, bracket. Near-black with verdigris bloom and rust.
iron_alb = lin('#3b494c')
gate_any = gates | iron
gnoise = fbm(X / 14.0, Y / 9.0, 41)
alb = np.where(gate_any[..., None], iron_alb * 0.55, alb)
verd = iron & (fbm(X / 9.0, Y / 16.0, 42) > 0.56)
alb = np.where(verd[..., None], lin('#3c9c7c') * 0.9, alb)
g2v = np.floor(gv + 22).astype(int)
g2u = np.floor(gu + 23).astype(int)
rib = (gate2 & ((g2v % 11) < 2)) | (gate1 & (YI >= 67))
rivet = gate2 & ((g2v % 11) == 6) & ((g2u % 6) == 3)
hmap = np.where(gates, 1.0, hmap)
hmap = np.where(rib, 1.7, hmap)
hmap = np.where(rivet, 1.9, hmap)
hmap = np.where(iron, 2.4, hmap)
hmap = blur(hmap, 0.5)

# rust weeps: under every iron fixture the wall bleeds downward
src = (boxes | bracket | rect(34, 94, 94, 96)).astype(np.float64)
weep = np.zeros((H, W))
acc = np.zeros(W)
colw = hash01(np.arange(W), 3, 51)
for y in range(H):
    acc = np.maximum(acc * 0.955, src[y] * (colw > 0.62) * (0.4 + 0.5 * colw))
    weep[y] = acc
weep *= (layer == 1)
rust = lin('#a2491f')
alb = alb * (1 - 0.8 * weep[..., None]) + rust * (0.8 * weep[..., None])
rustspot = iron & (fbm(X / 6.0, Y / 6.0, 43) > 0.7) & ~verd      # never on the gates: red specks near the line would read as carmine
alb = np.where(rustspot[..., None], rust * 0.9, alb)

# the staff gauge: a cast-iron tide ruler bolted to the pier. Ticks only, no numerals.
gt = gauge & (layer == 1)
alb = np.where(gt[..., None], lin('#26312f'), alb)
tick = gt & (((YI - 40) % 5) == 1) & (XI >= 158) & (XI < np.where(((YI - 40) // 5) % 5 == 0, 162, 160))
alb = np.where(tick[..., None], lin('#c9cdab'), alb)
hmap = np.where(gt, 1.0, hmap)
layer[gt] = 2

solid_alb = base_alb * 0.95
hatch = solid & (((XI + YI) % 5) == 0)

# =====================================================================
# 3. EMISSION  (tide rings, bead-lines)  +  ANIMALS
# =====================================================================
emis = np.zeros((H, W, 3))
wallish = (layer == 1) | (layer == 2)


def tide_ring(y0, density, seed, thick):
    sag = np.round(1.3 * np.sin(X / 29.0 + seed) + 0.8 * vnoise(X / 9.0, Y * 0, seed))
    dash = vnoise(X / 5.0, Y * 0 + seed, seed + 1) < density
    m = (YI == y0 + sag) & dash
    if thick:
        m |= (YI == y0 + sag - 1) & dash & (hash01(XI // 2, seed, seed + 2) > 0.74)
        m |= (YI == y0 + sag + 1) & dash & (hash01(XI, seed, seed + 3) > 0.9)
    return m & wallish


ring_emis = np.zeros((H, W))
for y0, dens_, sd, th, p in ((YS - 7, 0.66, 61, True, 1.0), (YS - 15, 0.36, 62, False, 0.5),
                             (YS - 26, 0.2, 63, False, 0.3)):
    ring_emis = np.maximum(ring_emis, tide_ring(y0, dens_, sd, th) * p)
for gx0, gx1 in ((158, 172), (262, 270)):                  # grazed bare by skimmers
    ring_emis[(X >= gx0) & (X < gx1) & (Y > YS - 12)] = 0
for sx_ in (104, 134, 172, 183, 247):
    ring_emis[(np.abs(X - sx_) < 9) & (Y > YS - 9)] = 0
emis += ring_emis[..., None] * (E2 * 0.75)

# bead-lines: glow threads that hang from the dry crown and stop dead at the high-water mark
beads = np.zeros((H, W))
thread = np.zeros((H, W), bool)
bx_list = [67, 86, 113, 142, 149, 170, 176, 207, 274, 282, 293]
for i, bxp in enumerate(bx_list):
    top = 23 if 98 <= bxp < 108 else 14
    ln = YHW - top if hash01(i, 0, 71) > 0.3 else int(10 + 14 * hash01(i, 1, 72))
    yb = top + ln
    thread |= rect(bxp, top, bxp + 1, yb)
    step = 4 + int(3 * hash01(i, 2, 73))
    for yy in range(top + 3 + int(3 * hash01(i, 5, 75)), yb - 2, step):
        beads[yy, bxp] = 0.3
    beads[yb - 1, bxp] = 1.0
bead_emis = beads[..., None] * (E1 * 1.0)

# ---- animals -------------------------------------------------------
dyn = np.zeros((H, W), bool)
# The Trestle: a three-legged wader. Hull slung between stilts; head hangs under it like a plumb bob.
HUBX, HUBY = 236, 51
hub = ellipse(HUBX, HUBY, 5.2, 4.0) | line1(HUBX - 2, HUBY - 4, HUBX - 3, HUBY - 7) | line1(HUBX + 1, HUBY - 4, HUBX + 1, HUBY - 8) | line1(HUBX + 3, HUBY - 3, HUBX + 5, HUBY - 6)
leg_a = polyline([(HUBX - 4, HUBY + 1), (215, 80), (211, 124), (210, 168)], 2.0, 0.9) | disc(215, 80, 2.8)
leg_c = polyline([(HUBX + 4, HUBY + 1), (259, 72), (265, 120), (271, 168)], 2.0, 0.9) | disc(259, 72, 2.8)
leg_far = polyline([(HUBX + 2, HUBY + 1), (248, 80), (251, 126), (253, 168)], 1.2, 0.8) | disc(248, 80, 1.9)
# the body hangs from the hub and swings: a ribbed plumb bob caught a few degrees off vertical
BX0, BY0, BX1, BY1, BX2, BY2 = 236, 62, 233, 99, 231.5, 121
neck = line1(HUBX, HUBY + 3, BX0, BY0)
bob = capsule(BX0, BY0, BX1, BY1, 2.2, 7.6) | capsule(BX1, BY1, BX2, BY2, 7.6, 0.5)
for k in range(6):                                              # ribs: a scalloped outline
    t = k / 5.0
    bob |= disc(BX0 + (BX1 - BX0) * t, BY0 + 3 + (BY1 - BY0 - 3) * t, 3.0 + 5.6 * t)
feel = line1(231, 121, 228, 137) | line1(232, 121, 235, 137)
trestle = hub | leg_a | leg_c | neck | bob | feel
dyn |= trestle
far_legs = leg_far & ~trestle
PITS = [(100, 229), (101, 233), (100, 237)]

# Skimmers: surface-walking grazers. Dark dash, lit gut, four glass legs dimpling the surface.
skim_body = np.zeros((H, W), bool)
skim_gut = np.zeros((H, W), bool)
skim_leg = np.zeros((H, W), bool)
dimple = np.zeros((H, W), bool)
SKIM = [(104, 1), (134, 1), (172, -1), (183, 1), (247, -1)]
for sx, face in SKIM:
    skim_gut[YS - 4:YS - 2, sx:sx + 2] = True
    skim_body[YS - 2, sx - 1:sx + 3] = True
    skim_body[YS - 1, sx + (0 if face > 0 else 1)] = True
    for sgn in (-1, 1):
        skim_leg[YS - 2, sx + (3 if sgn > 0 else -2)] = True
        skim_leg[YS - 1, sx + (4 if sgn > 0 else -3)] = True
        for k in (5, 6, 7):
            dimple[YS, sx + (k if sgn > 0 else -k + 1)] = True
WALLSKIM = [(160, YS - 15), (270, YS - 14)]
for sx, sy in WALLSKIM:
    skim_body[sy - 1, sx:sx + 3] = True
    skim_gut[sy - 1, sx + 1:sx + 3] = True
    for lx_ in (sx - 1, sx + 3):
        skim_leg[sy, lx_] = True
        skim_leg[sy - 2, lx_] = True

# The player: a small soft amphibian lit from inside by its throat sac. Feet on the ledge at y=96.
PX, PY = 72, 96
SPR = [
    "..........DDD....",
    ".........DDDDD...",
    "........DDDDeD...",
    ".......DDDDDLoo..",
    "......DDDDDLoOOo.",
    "t....DDDDDDLoOOo.",
    "t...DDDDDDDD.oo..",
    "tt.DDDD..DD......",
    ".tttDD...DDD.....",
]
ptone = {}
for r, ln_ in enumerate(SPR):
    for c, ch in enumerate(ln_):
        if ch != '.':
            ptone[(PY - len(SPR) + r, PX - 8 + c)] = ch
ORGX, ORGY = PX + 6, PY - 5

# =====================================================================
# 4. LIGHT
# =====================================================================
occ = np.clip(occ_static + dyn, 0, 1)
nxr, nyr, nzr = relief_normal(hmap, 1.1)

air = np.zeros((H, W, 3))       # light arriving in the air at each pixel (rim source, mist source)
wall = np.zeros((H, W, 3))      # light on the back wall and fixtures, with relief

# (a) the player's lamp: amber, shadowed, banded
vis_p = visibility(occ, ORGX, ORGY)
f_p = band(falloff(ORGX, ORGY, 44), 4, 0.35) * vis_p
air += f_p[..., None] * AMBER * 2.2
wall += (f_p * (0.3 + 0.9 * lambert(nxr, nyr, nzr, ORGX, ORGY, 10)))[..., None] * AMBER * 2.2

# (b) the shaft: pale light falling through the crown grate. Slanted, split by the bars.
SL = -0.085
xs_top = X - (Y - 12) * SL
inside = (xs_top >= GX0) & (xs_top < GX1) & (Y >= 10)
bars = ((np.floor(xs_top) - GX0) % 6) < 2
sub = np.where(bars, np.clip((Y - 12) / 70.0, 0, 1) * 0.8, 1.0)
shaft0 = inside * sub * (1.0 - 0.55 * np.clip((Y - 14) / 130.0, 0, 1))


def shaft_vis(o):
    v = np.ones((H, W))
    for k in range(1, 72):
        yy = Y - k * 2.0
        xx = X - k * 2.0 * SL
        v *= 1.0 - sample(o, xx, np.maximum(yy, 13)) * (yy >= 13)
    return v


shaft_air = shaft0 * shaft_vis(occ)                       # in the play plane: bodies cut it
shaft_air = np.clip(blur(shaft_air, 0.7), 0, 1)
# on the back wall the beam is only cut by masonry; animals throw a displaced shadow (one offset read)
shaft_wall = np.clip(blur(shaft0 * shaft_vis(occ_static), 1.1), 0, 1)
shadow_on_wall = shift(dyn.astype(np.float64), 5, 3)
shaft_wall *= 1 - 0.3 * shadow_on_wall
air += shaft_air[..., None] * PALE * 1.2
wall += (shaft_wall * (0.7 + 0.5 * np.clip(-nyr * 2.0 + 0.2, 0, 1.4)))[..., None] * PALE * 0.42

# (c) food light: the tide rings spill a short way (the engine's static GI / baked group maps)
def ablur(a, rx, ry):
    k = lambda r: np.exp(-0.5 * (np.arange(-int(3 * r) - 1, int(3 * r) + 2) / r) ** 2)
    kx, ky = k(rx), k(ry)
    kx, ky = kx / kx.sum(), ky / ky.sum()
    out = np.zeros_like(a)
    ap = np.pad(a, ((0, 0), (len(kx) // 2,) * 2, (0, 0)), mode='edge')
    for i, kv in enumerate(kx):
        out += kv * ap[:, i:i + W]
    a2 = np.zeros_like(a)
    ap = np.pad(out, ((len(ky) // 2,) * 2, (0, 0), (0, 0)), mode='edge')
    for i, kv in enumerate(ky):
        a2 += kv * ap[i:i + H]
    return a2


spill = ablur(emis, 9.0, 2.5) * 5.0 + ablur(emis, 14.0, 9.0) * 9.0
spill *= np.clip((YS + 1 - Y) / 3.0, 0, 1)[..., None]
sl = spill @ np.array([0.3, 0.5, 0.2])
slb = band(np.clip(sl * 2.2, 0, 1), 5, 0.3) / 2.2
spill_b = spill * (slb / (sl + 1e-6))[..., None]
air += spill_b
wall += spill_b * (0.6 + 0.8 * np.clip(nyr * 2.0 + 0.3, 0, 1.5))[..., None]   # lit from below

# (d) skimmers: small unshadowed lamps
for sx, face in SKIM:
    f = band(falloff(sx, YS - 3, 7), 2, 0.2)
    air += f[..., None] * MINT * 0.3
for sx, sy in WALLSKIM:
    f = band(falloff(sx + 1, sy - 1, 7), 2, 0.2)
    air += f[..., None] * MINT * 0.3

# (e) light arriving on the water surface, per column -> caustics and reflections ride on it
surf = air[YS - 1].copy()
surf_l = blur(surf[None, :, :].repeat(3, 0), 4.0)[1]
pool = np.clip(surf_l - 0.22, 0, None)                    # only strong light throws caustics
net = wave_caustic(seed=5)
net_b = (net > 0.55) * 1.0 + ((net > 0.25) & (net <= 0.55)) * 0.4
rise = np.clip(1 - (YS - Y) / 46.0, 0, 1) ** 1.2 * (Y < YS)
wall += (net_b * rise)[..., None] * pool[None, :, :] * 2.1

wall += np.array([0.010, 0.016, 0.016]) * np.where(Y < YHW, 0.45, 1.0)[..., None]   # ambient: almost nothing

# =====================================================================
# 5. COMPOSE (dry)
# =====================================================================
img = np.zeros((H, W, 3))
img[:] = K0

# far void through the bays: the next gallery one value step above black, with its own horizon
img[far & (YI >= YS - 1) & (YI < YS) & (hash01(XI // 2, 5, 97) > 0.4)] = lin(PAL['V2'])

lit = (layer == 1) | (layer == 2)
img[lit] = (alb * wall)[lit]

# contact shadow: fixtures and solids darken the wall just behind them
cs = blur((solid | iron | gates).astype(np.float64), 1.3)
m1 = layer == 1
img[m1] *= (1 - 0.5 * np.clip(cs, 0, 1))[m1][..., None]

# solids: section black + hatch, rim lit from the neighbouring air
rimL, sd, snx, sny = rim_gather(air + np.array([0.010, 0.016, 0.016]), solid, 2.0)
rimw = np.where(sd == 0, 1.0, np.where(sd == 1, 0.36, 0.0))
sol = solid_alb * rimL * rimw[..., None] * 1.5
sol += np.where(hatch[..., None] & (sd[..., None] > 2), K1, K0)
img[solid] = sol[solid]
img[grate_bars] = K0

img += emis
img += bead_emis
img[thread & (beads == 0) & (layer != 3)] += K2 * 0.5

# animals
dynL, dd, dnx, dny = rim_gather(air, dyn, 1.8)
dw = np.where(dd == 0, 1.0, np.where(dd == 1, 0.22, 0.0))
glint = 0.35 + 0.65 * (vnoise(X / 2.5, Y / 2.5, 88) > 0.45)
skin = dynL * (dw * glint)[..., None] * 0.34 + K0
img[far_legs] = K0
img[dyn] = skin[dyn]
for py, px in PITS:
    img[py, px] = lin(PAL['C2']) * 1.6
    img[py + 1, px] = lin(PAL['C1'])

img[skim_leg] = E1
img[skim_body] = K0
img[skim_gut] = E3 * 1.2

tone_col = {'O': lin(PAL['T2']) * 1.6, 'o': lin(PAL['T1']) * 1.25, 'L': lin(PAL['R5']) * 1.2, 'l': lin(PAL['R4']),
            'D': lin(PAL['R1']), 'e': lin(PAL['T1']), 't': lin(PAL['R1'])}
pemis = np.zeros((H, W, 3))
for (yy, xx), ch in ptone.items():
    img[yy, xx] = tone_col[ch]
    if ch in 'Oo':
        pemis[yy, xx] = tone_col[ch]

# =====================================================================
# 6. MIST (air only, above the water): visible only where light crosses it
# =====================================================================
mist = fbm(X / 46.0, Y / 13.0, 81) * 0.6 + 0.4 * fbm(X / 19.0, Y / 7.0, 82)
low = np.clip(1 - (YS - Y) / 30.0, 0, 1)
dens = np.clip(mist * 1.5 - 0.45, 0, 1) * (0.2 + 0.8 * low)
airmask = (~solid) & (Y < YS) & ~dyn
m_add = (shaft_air * (0.10 + 0.3 * dens))[..., None] * PALE * 0.2
img += m_add * airmask[..., None]

drip = np.zeros((H, W), bool)
for i in range(9):
    dxp = int(GX0 + 3 + (GX1 - GX0 - 8) * hash01(i, 0, 301))
    dyp = int(22 + 104 * hash01(i, 1, 302))
    xx = int(dxp + (dyp - 12) * SL)
    drip[dyp:dyp + 2 + int(2 * hash01(i, 2, 303)), xx] = True
drip &= ~dyn & ~solid
img[drip] += PALE * 0.55
dry_img = img.copy()

# =====================================================================
# 7. WATER
# =====================================================================
water = (Y >= YS) & ~solid
d = np.clip(Y - YS, 0, None)
absorb = np.exp(-d[..., None] * np.array([0.13, 0.055, 0.045]))
wtint = np.array([0.03, 0.36, 0.44])
down = np.exp(-d / 16.0)[..., None] * surf_l[None, :, :]
Iw = down + np.array([0.003, 0.010, 0.014])
scatter = wtint * Iw * (1 - np.exp(-d * 0.3))[..., None] * 0.34
scatter += wtint * (np.exp(-d / 30.0)[..., None] * pool[None, :, :]) * 0.9
under = img * absorb + scatter
under += (net_b * np.exp(-d / 20.0))[..., None] * pool[None, :, :] * wtint * 1.1 * (layer != 0)[..., None]

# mirrored reflection hanging under the surface line, broken into dashes
refl = np.zeros((H, W, 3))
rowh = hash01(np.zeros(H), np.arange(H), 91)
bright = np.clip(dry_img - 0.05, 0, None)
for y in range(YS + 1, min(H, YS + 26)):
    dy = y - YS
    sy = YS - 1 - int(dy * 1.3)
    if sy < 0:
        continue
    dx = int(round((rowh[y] - 0.5) * (1.5 + dy * 0.5)))
    keep = 1.0 if rowh[(y * 7) % H] > 0.3 else 0.15
    refl[y] = np.roll(bright[sy], dx, axis=0) * (1 - dy / 26.0) ** 1.3 * 0.7 * keep
under += refl * np.array([0.7, 1.0, 1.0])

img = np.where(water[..., None], under, img)

line = (YI == YS) & ~solid
surf_row = lin(PAL['W3']) * 0.8 + surf_l * 1.1 + bright[YS - 2] * 0.5
img[line] = surf_row[None, :, :].repeat(H, 0)[line]
img[dimple & ~solid] = E2
for sx, face in SKIM:
    img[YS + 2, sx:sx + 2] = E1 * 0.8
img[(YI == YS + 1) & ~solid] *= 0.4

speck = water & (hash01(XI, YI, 95) > 0.995) & (d > 3)
img[speck] += wtint * (Iw[speck] * 2.0 + 0.02)

legs_w = (dyn | far_legs) & (Y > YS)
img[legs_w] = K0
img[fg] = K0

# =====================================================================
# 8. BLOOM (emitters only), GRADE, SNAP
# =====================================================================
em_all = emis + bead_emis * 0.5 + (pemis.sum(-1, keepdims=True) > 0) * AMBER * 1.3
em_all[skim_gut] = E3
for py, px in PITS:
    em_all[py, px] = lin(PAL['C2']) * 0.6
bloom = blur(em_all, 1.0) * 0.45 + blur(em_all, 2.8) * 0.35
bloom[fg] = 0
img += bloom
for (yy, xx), ch in ptone.items():
    if ch in 'Dt':
        img[yy, xx] = tone_col[ch]

out = l2s(tonemap(img, 1.15))
wetmask = (Y > YS) & ~solid
q_dry, _nd = quantise(out, DRY)
q_wet, _nw = quantise(out, WET)
final = np.where(wetmask[..., None], q_wet, q_dry)
names = np.where(wetmask, _nw, _nd)
save(final, OUT)

darkset = ['K0', 'K1', 'K2', 'M1', 'V1', 'W1', 'R1']
brightset = ['E2', 'E3', 'T1', 'T2', 'M6', 'V5', 'C2']
print('dark steps %.1f%%  brightest steps %.2f%%  carmine px %d' % (
    100 * np.isin(names, darkset).mean(), 100 * np.isin(names, brightset).mean(), int(np.isin(names, ['C1', 'C2']).sum())))
print('colours used:', len(np.unique(names)), sorted(np.unique(names)))
