# key1: sluice gallery at low tide. The Wick (player) on its ledge, Rasps grazing a seam-glow colony,
# a Trivet standing over them with its plumb-line down.
import sys, os
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ebb import *

OUT = os.path.dirname(os.path.abspath(__file__))
rng = np.random.RandomState(7)

# ------------------------------------------------------------ 1. tile grid (64 x 36, 5 px)
g = np.zeros((ROWS, COLS), bool)
g[0:3, 0:28] = 1          # ceiling left
g[0:3, 38:64] = 1         # ceiling right; open shaft cols 28..37 (x 140..190)
g[3:13, 0:2] = 1          # left wall above the doorway
g[21:36, 0:21] = 1        # the ledge mass (top at y=105)
g[25:36, 21:27] = 1       # step (top at y=125)
g[35, :] = 1              # channel floor
g[28:36, 54:64] = 1       # weir (top at y=140)
g[22:36, 60:64] = 1       # weir upper step (top at y=110)
g[3:14, 62:64] = 1        # right wall above the doorway
g[10:12, 0:23] = 1        # the outfall pipe: a solid you can stand on (y 50..60, x < 115)
solid = tiles_to_px(g)
for fxp in (22, 66, 111):  # pipe flanges
    solid[48:62, fxp:fxp + 3] = True
solid[50:52, 113:115] = False; solid[58:60, 113:115] = False     # rounded pipe mouth
# masonry is built, so edges stay straight; only single bricks are missing
for (cx, cy, w, h) in ((103, 105, 2, 2), (133, 125, 2, 1), (270, 140, 3, 2), (138, 13, 2, 2), (190, 13, 3, 1), (300, 110, 2, 2)):
    solid[cy:cy + h, cx:cx + w] = False
depth, ny, nx = depth_and_nearest(solid)

WATER_Y = 156            # low tide
HW_Y = 74                # high-water mark on the walls
CH_X0, CH_X1 = 135, 270  # the channel

# ------------------------------------------------------------ 2. static G-buffer bake
BW, BH = 10, 5           # one brick = two tiles by one tile: the bond is the tile grid
course = (IY // BH)
off = (course % 2) * (BW // 2)
bx = (IX + off) // BW
hm = (IY % BH) == BH - 1
vm = ((IX + off) % BW) == BW - 1
mortar = hm | vm
bh = hash2(bx, course, 5)

alb = np.zeros((H, W, 3), np.float32)
brick_c = np.array([0.36, 0.27, 0.25], np.float32)   # near-neutral: saturation lives in the light
alb[:] = brick_c * (0.70 + 0.55 * bh[..., None])
alb[mortar] = np.array([0.11, 0.10, 0.10])
hgt = np.where(mortar, 0.35, 1.0 + (bh - 0.5) * 0.3).astype(np.float32)
missing = (bh < 0.05) & ~mortar
hgt[missing] = 0.5; alb[missing] *= 0.55

# tide strata: dry above the high-water mark, stained below it, slimed near low water
wet = np.clip((YY - HW_Y) / 4.0, 0, 1)
streak = (fbm(XX * 2.5, YY * 0.2, 9, seed=21) > 0.55)
patina_c = np.array([0.17, 0.27, 0.22], np.float32)
mixw = (wet * (0.12 + 0.4 * streak))[..., None]
alb = alb * (1 - mixw) + (alb.mean(-1, keepdims=True) * 2.4 * patina_c) * mixw
alb *= (1 - 0.10 * wet)[..., None]
slime = np.clip((YY - 144) / 8.0, 0, 1)[..., None]
alb = alb * (1 - slime * 0.6) + np.array([0.07, 0.16, 0.11], np.float32) * slime * 0.6
crust = (IY == HW_Y) & (hash2(IX // 5, 1, 8) > 0.12)
crust |= (IY == HW_Y + 1) & (hash2(IX // 3, 2, 9) > 0.7)
alb[(IY > HW_Y) & (IY <= HW_Y + 2)] *= 0.55
alb[crust] = np.array([0.95, 0.88, 0.74]); hgt[crust] = 1.5
run = (hash2(IX, 0, 31) > 0.94) & (YY > HW_Y + 1) & (YY < HW_Y + 8 + 26 * hash2(IX, 0, 32))
alb[run] = alb[run] * 0.45 + np.array([0.34, 0.14, 0.06]) * 0.55

emis = np.zeros((H, W, 3), np.float32)
far = np.zeros((H, W), bool)
iron_c = np.array([0.16, 0.19, 0.24], np.float32)

# --- sluice bay: an arched recess with a raised iron gate
BX, BR, BTOP = 233, 36, 76
in_bay = ((np.abs(XX - BX) < BR) & (YY >= BTOP)) | (np.hypot(XX - BX, YY - BTOP) < BR)
ring = (((np.abs(XX - BX) < BR + 5) & (YY >= BTOP)) | (np.hypot(XX - BX, YY - BTOP) < BR + 5)) & ~in_bay
ang = np.arctan2(YY - BTOP, XX - BX)
vj = np.where(YY < BTOP, (np.floor(ang * 8.0) % 2) == 0, (IY % 10) < 5)
vjl = np.where(YY < BTOP, np.abs((ang * 8.0) % 1.0 - 0.5) > 0.42, (IY % 5) == 4)
alb[ring] = (np.array([0.62, 0.55, 0.47]) * np.where(vj, 1.0, 0.82)[..., None])[ring]
hgt[ring] = 1.9
alb[ring & vjl] = np.array([0.13, 0.10, 0.10]); hgt[ring & vjl] = 1.2
hgt[in_bay] = -1.0
alb[in_bay] *= 0.5
GX0, GX1, GY0, GY1 = BX - 32, BX + 32, 44, 112
gate = (XX >= GX0) & (XX < GX1) & (YY >= GY0) & (YY < GY1) & in_bay
alb[gate] = iron_c * 1.7 * (0.75 + 0.4 * fbm(XX, YY * 3, 12, 40)[gate][:, None])
hgt[gate] = 0.4
ribs = gate & (((IY - GY0) % 17 >= 15) | (IY >= GY1 - 3))
hgt[ribs] = 2.2; alb[ribs] = iron_c * 2.6
vribs = gate & ((np.abs(XX - BX - 0.5) < 1.6))
hgt[vribs] = 2.2; alb[vribs] = iron_c * 2.6
rivet = gate & (((IY - GY0) % 17 == 12) | (IY == GY1 - 6)) & ((IX - GX0) % 7 == 3)
hgt[rivet] = 2.6; alb[rivet] = iron_c * 2.6
grust = gate & (YY > HW_Y) & (fbm(XX, YY, 14, 77) > 0.57)
alb[grust] = alb[grust] * 0.4 + np.array([0.34, 0.14, 0.07]) * 0.6
rails = in_bay & ((np.abs(XX - (BX - BR + 1.5)) < 1.6) | (np.abs(XX - (BX + BR - 2.5)) < 1.6))
alb[rails] = iron_c * 1.15; hgt[rails] = 1.4
stem = (np.abs(XX - BX - 0.5) < 1.6) & (YY >= 15) & (YY < GY0)
alb[stem] = iron_c * 1.2; hgt[stem] = 2.2
rack = (IX == BX + 2) & (YY >= 15) & (YY < GY0) & (IY % 3 == 0)
alb[rack] = iron_c * 1.4; hgt[rack] = 2.6
opening = in_bay & (YY >= GY1) & ~rails
far |= opening

# --- verdigris weep under the pipe mouth
PY1 = 60
weep = (np.abs(XX - 113 + 1.5 * np.sin(YY * 0.3)) < 2.0 + 1.5 * hash2(0, IY // 2, 3)) & (YY >= PY1 + 1) & (YY < 104) & ~solid
alb[weep] = alb[weep] * 0.4 + np.array([0.12, 0.32, 0.25]) * 0.6

# --- staff gauge: an enamel tick board standing in the channel (the tide readout, in the world)
SG = 85
gauge = (XX >= SG) & (XX < SG + 4) & (YY >= 63) & (YY < 105)
alb[gauge] = np.array([0.56, 0.53, 0.44]); hgt[gauge] = 1.9
tick = gauge & (((IY % 5 == 0) & (IX >= SG + 2)) | ((IY % 25 == 0)))
alb[tick] = np.array([0.04, 0.04, 0.05])
gdirt = gauge & ((hash2(IX, IY // 2, 55) > 0.82) | ((YY > 150) & (hash2(IX, IY, 56) > 0.4)))
alb[gdirt] *= 0.45

# --- chains and a counterweight on the right
for cxp, y1 in ((284, 92), (291, 80)):
    ch = (IX == cxp) & (YY >= 15) & (YY < y1) & (IY % 3 != 2)
    ch |= ((IX == cxp + 1) | (IX == cxp - 1)) & (YY >= 15) & (YY < y1) & (IY % 6 == 4)
    alb[ch] = iron_c * 1.3; hgt[ch] = 3.0
cw = (XX >= 280) & (XX < 289) & (YY >= 92) & (YY < 106)
alb[cw] = iron_c * 0.95; hgt[cw] = 3.5

# --- seam-glow: the growth lives in the mortar joints, so the light takes the shape of the bond
cov = np.zeros((H, W), np.float32)
for (cx, cy, r) in ((161, 112, 25), (177, 88, 21), (188, 62, 13), (149, 134, 13), (170, 142, 8)):
    cov = np.maximum(cov, 1 - np.hypot(XX - cx, (YY - cy) * 1.1) / r)
cov_base = cov.copy()
cov += (fbm(XX, YY * 1.6, 16, 61) - 0.5) * 1.0
cov[cov_base < -0.35] = -1
RASPS = [(167, 94, 0), (180, 105, 1), (158, 113, 0), (186, 79, 1), (150, 128, 1), (172, 127, 0)]
eaten = np.zeros((H, W), bool)
for (rx, ry, d) in RASPS:
    eaten |= np.hypot(XX - rx - 0.5, YY - ry + 0.5) < 6.5
for (x0, y0, x1, y1) in ((167, 94, 160, 86), (180, 105, 192, 110), (158, 113, 149, 108), (186, 79, 193, 68), (150, 128, 145, 119), (172, 127, 181, 133)):
    eaten |= capsule(x0, y0, x1, y1, 3.0)
SEAM_OK = ~solid & ~gauge & ~in_bay & (XX > 143) & (XX < 199)
seam = mortar & (cov > 0.16) & ~eaten & SEAM_OK
seam |= ring & vjl & (cov > 0.05) & (XX < 205)                      # it creeps into the arch joints
seam_i = np.clip(cov * 1.7, 0.16, 1.0) * (0.45 + 0.55 * vnoise(XX, YY, 5.0, 71))
seam &= (vnoise(XX, YY, 4.0, 72) > 0.22)
JADE = L('#62eab0'); JADE_HOT = L('#cdffe6')
emis[seam] = JADE * (seam_i[seam][:, None] * 1.6)
buds = mortar & hm & (hash2(bx, course, 99) > 0.66) & ((IX + off) % BW == 4) & (cov > 0.40) & ~eaten & SEAM_OK
buds = buds | shift(buds, 1, 0, False) | shift(buds, 0, -1, False)
emis[buds] = JADE_HOT * 1.6
alb[seam | buds] = np.array([0.2, 0.5, 0.35])
# rivet-buttons: the same growth sits on rivet heads on the iron
rb = rivet & (np.hypot(XX - (GX0 + 12), YY - 94) < 30) & (vnoise(XX, YY, 9.0, 13) > 0.42)
emis[rb] = JADE * 1.1
# bead-strings: threads that follow the drip lines, hanging from flanges
beads = []
for (sx, y0, ln) in ((23, 62, 13), (40, 60, 8), (97, 60, 19), (112, 62, 27)):
    for yy_ in range(y0, y0 + ln):
        sway = int(round(1.1 * np.sin((yy_ - y0) * 0.2 + sx)))
        alb[yy_, sx + sway] = np.array([0.12, 0.24, 0.19]); hgt[yy_, sx + sway] = 2.5
        if (yy_ - y0) % 7 == 6 or yy_ == y0 + ln - 1:
            emis[yy_, sx + sway] = JADE * (0.7 if yy_ < y0 + ln - 1 else 1.25)
            beads.append((sx + sway, yy_))

# ------------------------------------------------------------ 3. solids: void black, lit only on the rim
salb = np.zeros((H, W, 3), np.float32)
salb[:] = np.array([0.46, 0.37, 0.35]) * (0.8 + 0.4 * bh[..., None])
salb[mortar] *= 0.45

# ------------------------------------------------------------ 4. dynamic layer: the animals
dyn_m = np.zeros((H, W), bool)
dyn_a = np.zeros((H, W, 3), np.float32)
dyn_e = np.zeros((H, W, 3), np.float32)
dyn_back = np.zeros((H, W), bool)   # far-side parts: darker, no rim

def put(mask, a, back=False):
    dyn_m[mask] = True; dyn_a[mask] = a; dyn_e[mask] = 0
    dyn_back[mask] = back

def stamp(rows, x0, y0, key):
    """hand-written bit pattern -> dict of masks by letter"""
    out = {}
    for j, row in enumerate(rows):
        for i, chx in enumerate(row):
            if chx == '.':
                continue
            m = out.setdefault(chx, np.zeros((H, W), bool))
            m[y0 + j, x0 + i] = True
    return out

CREAT = np.array([0.05, 0.055, 0.07], np.float32)   # creature bodies: palette black, a trace of light

# --- the Trivet: three long legs, a lens body with a dorsal comb, a plumb-line.
TB = (165, 33)
MAG = L('#ff4ea2'); MAG_HOT = L('#ffb2d8')
put(poly_chain([(TB[0] + 1, TB[1] - 3), (170, 12), (167, -4)], [1.7, 1.4, 1.2]), CREAT, back=True)   # third leg, far side
legL = [(TB[0] - 11, TB[1] - 2), (147, 6), (126, 46), (109, 88), (101, 103.4)]
legR = [(TB[0] + 11, TB[1] - 2), (185, 6), (215.5, 75), (241, 146), (247, 173)]
put(poly_chain(legL, [2.2, 1.9, 1.5, 1.15, 0.9]), CREAT)
put(poly_chain(legR, [2.2, 1.9, 1.5, 1.15, 0.9]), CREAT)
for (kx, ky, r) in ((147, 6, 2.9), (185, 6, 2.9), (126, 46, 1.9), (215.5, 75, 1.9), (109, 88, 2.0), (241, 146, 2.0)):
    put(disc(kx, ky, r), CREAT)
for (fx, fy) in ((101, 104), (247, 174)):
    put(capsule(fx, fy, fx - 4, fy + 0.4, 0.9, 0.6) | capsule(fx, fy, fx + 3.5, fy + 0.4, 0.9, 0.6), CREAT)
body = (((XX - TB[0]) / 16.0) ** 2 + ((YY - TB[1]) / 4.6) ** 2 < 1)
keel = (np.abs(XX - TB[0]) < (TB[1] + 10.5 - YY) * 1.05) & (YY >= TB[1]) & (YY < TB[1] + 10)
put(body | keel, CREAT)
# pit organs: a row of seven along the lower rim. Their pulse is its awareness.
PITS = [(TB[0] + dx_, TB[1] + 2 + dy_) for dx_, dy_ in zip((-12, -8, -4, 0, 4, 8, 12), (0, 1, 1, 2, 1, 1, 0))]
for (px_, py_) in PITS:
    dyn_e[py_, px_] = MAG * 1.5
    dyn_e[py_ - 1, px_] = MAG * 0.35
dyn_e[PITS[3][1], PITS[3][0]] = MAG_HOT * 1.6
PL0 = (TB[0], TB[1] + 10); PL1 = (166, 85)
line = np.zeros((H, W), bool)
for i in range(0, 80):
    tt = i / 79.0
    lx = PL0[0] + (PL1[0] - PL0[0]) * tt - np.sin(tt * np.pi) * 1.0
    ly = PL0[1] + (PL1[1] - PL0[1]) * tt
    line[int(round(ly)), int(round(lx))] = True
put(line, CREAT)
put(capsule(PL1[0], PL1[1], PL1[0], PL1[1] + 3.5, 1.4, 0.7), CREAT)
dyn_e[PL1[1] + 1, PL1[0]] = MAG_HOT * 1.5
dyn_e[PL1[1] + 2, PL1[0]] = MAG * 1.3

# --- Rasps: rivet-sized domes with gut-windows of stored light
CY = L('#38c4ea'); CY_HOT = L('#a4eeff')
def rasp(x, y, d, lit=True):
    s = 1 if d else -1
    for (ox, oy) in ((0, -2), (1, -2), (-1, -1), (0, -1), (1, -1), (2, -1), (-1, 0), (0, 0), (1, 0), (2, 0)):
        dyn_m[y + oy, x + ox * s] = True; dyn_a[y + oy, x + ox * s] = CREAT; dyn_e[y + oy, x + ox * s] = 0
    if lit:
        dyn_e[y, x] = CY_HOT * 1.8
        dyn_e[y, x + s] = CY_HOT * 1.4
        dyn_e[y - 1, x] = CY * 1.2
WALKERS = [(118, 124, 0), (127, 124, 0), (95, 104, 0)]
for (rx, ry, d) in RASPS + WALKERS:
    rasp(rx, ry, d)
rasp(GX0 + 17, GY0 + 46, 1, lit=False)   # one clamped dark on the gate: it reads as a rivet

# --- the Wick (player): low newt body, tail carried up, gill fronds, a throat sac that holds its light
WX, WY = 58, 97      # top-left of the stamp; feet land on y=104
GOLD = L('#ffd272'); GOLD_HOT = L('#fff2cc')
WICK = [
    ".........f.f...",
    "t........fhhh..",
    "tt......hhhhhh.",
    ".tt.bbbbhhhheh.",
    "..tbbbbbbbbhhss",
    "...bbbbbbbbbsSs",
    "...ll...ll..sss",
    "...l....l......",
]
wm = stamp(WICK, WX, WY, None)
wick = np.zeros((H, W), bool)
for k in 'fhtbel':
    wick |= wm[k]
put(wick, CREAT)
sac = wm['s'] | wm['S']
dyn_m[sac] = True; dyn_a[sac] = CREAT; dyn_e[sac] = GOLD * 0.95
dyn_e[wm['S']] = GOLD_HOT * 2.0
SAC = (WX + 13, WY + 5)
wick_all = wick | sac

# ------------------------------------------------------------ 5. lights
occ = solid.copy()
ys_, xs_ = np.nonzero(seam & SEAM_OK)
pick = rng.choice(len(ys_), 8, replace=False)
colony_pts = [(167.0, 104.0, 90.0, 1.25), (184.0, 72.0, 44.0, 0.35), (152.0, 132.0, 38.0, 0.3)]
DUST = np.array([0.80, 0.58, 0.56], np.float32)   # daylight from the dry works, filtered through rust
groups = [
    Group(L('#3fe6a4'), colony_pts, falloff=1.6, name='colony'),
    Group(L('#3fe6a4'), [(GX0 + 16.0, 90.0, 50.0, 0.95)],
          falloff=1.3, shadows=False, name='beads'),
    Group(L('#ffb84a'), [(SAC[0] + 0.5, SAC[1] - 0.5, 54.0, 1.5)], falloff=1.35, name='wick'),
    Group(L('#48cdf0'), [(x + 0.0, y - 0.5, 8.0, 0.8) for (x, y, d) in RASPS + WALKERS], falloff=1.2, shadows=False, name='rasps'),
    Group(np.array([1.0, 0.09, 0.50], np.float32), [(TB[0] + 0.0, TB[1] + 6.0, 25.0, 1.3), (PL1[0] + 0.0, PL1[1] + 2.0, 7.0, 0.6)], falloff=1.2, shadows=False, name='trivet'),
    Group(DUST, [(165.0, -46.0, 112.0, 1.6)], falloff=1.2, name='shaft'),
    Group(DUST, [(420.0, 84.0, 250.0, 1.0)], falloff=1.2, name='next'),      # daylight spill from the next room
]
POWER = {'colony': 0.70, 'beads': 0.62, 'wick': 1.45, 'rasps': 0.8, 'trivet': 0.6, 'shaft': 0.26, 'next': 0.24}
RIMK = {'colony': 0.75, 'beads': 0.3, 'wick': 0.6, 'rasps': 0.3, 'trivet': 0.6, 'shaft': 1.6, 'next': 0.8}
lit = light_groups(groups, occ)

AMB = np.array([0.016, 0.013, 0.020], np.float32)
FAMILY = {'colony': 'jade', 'beads': 'jade', 'wick': 'gold', 'rasps': 'cyan', 'trivet': 'magenta', 'shaft': 'dust', 'next': 'dust'}
fam_wall = {f: np.zeros((H, W, 3), np.float32) for f in set(FAMILY.values())}   # light on the back wall and props, with relief
fam_air = {f: np.zeros((H, W, 3), np.float32) for f in set(FAMILY.values())}    # light in the air (solids' rims, mist, creatures)
for gdef, (Fb, ux, uy, trans, Fraw) in zip(groups, lit):
    c = gdef.col * POWER[gdef.name]
    fam_air[FAMILY[gdef.name]] += Fb[..., None] * c
    fam_wall[FAMILY[gdef.name]] += (Fb * relief(hgt, ux, uy))[..., None] * c
fam_wall = dict(sorted(fam_wall.items())); fam_air = dict(sorted(fam_air.items()))
Lwall = owner_mix(fam_wall)    # hues do not blend: the brightest family owns the pixel
Lair = owner_mix(fam_air)

# unlit wall is one flat value; only big forms (the arch) and a few worn bricks sit a step above it
alb_flat = np.zeros((H, W, 3), np.float32) + np.array([0.30, 0.22, 0.24], np.float32)
alb_flat[(bh > 0.94) & ~mortar] *= 1.9
alb_flat[ring] *= 2.3
alb_flat[in_bay] *= 0.45
img = alb_flat * AMB + alb * Lwall
# far layer through the opening under the gate: void, and one far colony two rooms away
img[far] = L('#040509')
fm = ((IY % 3) == 2) | (((IX + (IY // 3 % 2) * 3) % 6) == 5)          # the far wall's bond at half scale
farglow = far & fm & (np.hypot(XX - 250, (YY - 138) * 1.3) < 6 + 3 * hash2(IX // 4, IY // 3, 404)) & (hash2(IX // 2, IY, 405) > 0.25)
emis[farglow] = JADE * 0.045

# caustics: light off the lit water dapples the wall and the channel sides just above the surface
web = cell_net(cell=8.0, seed=5)
surf_light = blur(Lair[WATER_Y - 6:WATER_Y - 1].mean(0)[None, :, :].repeat(3, 0), 2)[0][None, :, :].repeat(H, 0)
caus = web & (YY < WATER_Y) & (YY > WATER_Y - 15 + 5 * vnoise(XX, YY, 11.0, 77)) & (XX >= CH_X0) & (XX < CH_X1)
img += (caus & ~far)[..., None] * surf_light * 0.34

# solids: light is copied from the air next to the surface and dies within three pixels
sl = Lair[ny, nx] + caus[ny, nx][..., None] * surf_light[ny, nx] * 0.5
fade = np.where(depth >= 0, np.exp(-np.clip(depth, 0, 9) * 0.9), 0)[..., None]
scol = salb * sl * fade * 1.5
top = solid & ~shift(solid, 0, 1, True)           # air directly above: a walkable top edge
side = (depth == 0) & ~top
scol[top] = np.maximum(scol[top], L('#1c2531'))   # the floor line: always there
scol[side] = np.maximum(scol[side], L('#121821') * 0.6)
img[solid] = (L('#040509') + scol)[solid]

# ------------------------------------------------------------ 6. creatures into the frame
# Bodies are palette black. They read as cut-outs against lit wall, by a one-pixel rim on the lit
# side, and by their organs.
LUM = np.array([0.2126, 0.7152, 0.0722], np.float32)
score = np.stack([Fb * POWER[gd.name] * RIMK[gd.name] * float((gd.col * LUM).sum()) for gd, (Fb, ux, uy, trans, Fraw) in zip(groups, lit)], 0)
dom = score.argmax(0)
rim = np.zeros((H, W, 3), np.float32)
for gi, (gdef, (Fb, ux, uy, trans, Fraw)) in enumerate(zip(groups, lit)):
    rm = rim_mask(dyn_m, ux, uy) & (dom == gi) & ~dyn_back       # one rim per edge: the dominant light's
    lvl = np.maximum(Fb, LEVELS[2] * (Fb > 0))
    rim += (rm * lvl)[..., None] * gdef.col * POWER[gdef.name] * RIMK[gdef.name]
ux0, uy0 = lit[0][1], lit[0][2]
amb_rim = rim_mask(dyn_m, ux0, uy0) & ~dyn_back
rim = np.maximum(rim, amb_rim[..., None] * L('#121821') * 0.9)
cre = L('#040509') + dyn_a * Lair * 0.3 + rim
img[dyn_m] = cre[dyn_m]
# the player's outline is always visible: a faint seen-only line, only where the frame is dark
wo = outline_of(wick_all) & ~solid
dark_bg = img.sum(-1) < 0.02
img[wo & dark_bg] = L('#3a200a') * 0.9

front = np.zeros((H, W), bool)
for yy_ in range(60, 92):
    k = (yy_ - 60) % 6
    for xo in ((0,) if k in (0, 1, 2) else (-1, 1)):
        front[yy_, 44 + xo] = True
front |= capsule(44, 92, 46, 96, 0.9, 0.9) | capsule(46, 96, 43, 97, 0.8, 0.6)
img[front] = L('#040509')

# ------------------------------------------------------------ 7. mist over the channel, lit by whatever crosses it
md = fbm(XX * 0.22, YY * 2.4, 12, 300) * np.clip(1 - np.abs(YY - 150) / 7.0, 0, 1) ** 0.5 * ((XX > CH_X0) & (XX < CH_X1))
mq = ((md > 0.36) & (BAY < 0.5)) | (md > 0.43)
img += mq[..., None] * (Lair * 0.12 + L('#0c2832') * 0.10) * (~solid)[..., None]

E = emis.copy()
E[dyn_m] = dyn_e[dyn_m]
E[solid & ~dyn_m] = 0
scene = img + E

# ------------------------------------------------------------ 8. water (low tide: a shallow run in the channel)
water = (YY >= WATER_Y) & ~solid & (XX >= CH_X0) & (XX < CH_X1)
dpt = np.clip(YY - WATER_Y, 0, None)
K_ABS = np.array([0.105, 0.030, 0.040], np.float32)
wob = np.rint(np.sin(YY * 1.9 + XX * 0.21) * 1.3).astype(int)
below = scene[IY, np.clip(IX + wob, 0, W - 1)] * np.exp(-dpt[..., None] * K_ABS) * 0.8
mir_y = np.clip(WATER_Y - 1 - (dpt * 2.6).astype(int), 0, H - 1)
wob2 = np.rint(np.sin(YY * 2.6 + 1.0) * 1.7 + np.sin(XX * 0.5 + YY) * 0.7).astype(int)
refl = scene[mir_y, np.clip(IX + wob2, 0, W - 1)] * np.exp(-dpt[..., None] * 0.06) * 0.8
rowgap = ((IY - WATER_Y) % 3 == 2) & (dpt > 3)
refl[rowgap] *= 0.3
wcol = below + refl + L('#050c11') * 0.8
scene[water] = wcol[water]
surf = water & (IY == WATER_Y)
sline = Lair * 0.5 + scene[np.clip(IY - 2, 0, H - 1), IX] * 0.6 + L('#124049') * 0.55
scene[surf] = sline[surf]
glint = surf & (hash2(IX // 2, 3, 808) > 0.70) & (Lair.sum(-1) > 0.3)
for r_, a_ in ((4, 0.6), (9, 0.3)):               # ripple rings round the Trivet's wading foot
    ringm = surf & (np.abs(np.abs(XX - 247) - r_) < 1.0)
    scene[ringm] += Lair[ringm] * a_ + L('#124049') * a_

# ------------------------------------------------------------ 9. bloom, grade, palette
E2 = E.copy(); E2[water] = 0
scene += bloom(E2, strength=0.5, r=2, hbias=1)
final = tonemap(scene, exposure=1.0)
final = write_emitters(final, E2)
final[glint] = L('#eaf7ff')
rgb8, idx = snap(final)
save('key1', rgb8, OUT)
save_crt('key1', rgb8, OUT)
d, b, u = stats(idx)
print(f'dark {d:.2%}  bright {b:.2%}  colours used {u}/{len(PALETTE)}')

