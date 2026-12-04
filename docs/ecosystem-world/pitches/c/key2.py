"""key2: flooded cistern at high tide. Pitch C, "Wet light".

Same pipeline as key1, lit the other way round: the light is inside the water. Above the
line you see things because light lands on them; below it you see them because they stand
in front of lit water. Run: python3 key2.py
"""
import os
import numpy as np
from wetlib import *

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'key2')

YHW = 44                 # high-water mark: at high tide the surface sits exactly on it
FLOOR = 164

AMBER = np.array([1.0, 0.34, 0.05])
MINT = np.array([0.13, 1.0, 0.70])
K0, K1, K2 = lin(PAL['K0']), lin(PAL['K1']), lin(PAL['K2'])
E1, E2, E3 = lin(PAL['E1']), lin(PAL['E2']), lin(PAL['E3'])
W1, W2 = lin(PAL['W1']), lin(PAL['W2'])

# =====================================================================
# 1. THE ANIMAL FIRST: everything else reacts to it
# =====================================================================
# The Bellows: a ribbed, legless tube that swims by squeezing itself. Mouth is an iris of
# petals; a row of carmine pits runs down the flank; hair-thin threads stream from the tail.
def axis(t):
    return 104 + 132 * t, 97 - 17 * np.sin(3.14159 * np.power(t, 0.8)) + 5 * t


def radius(t):
    return np.interp(t, [0, 0.05, 0.14, 0.40, 0.70, 0.90, 1.0], [9.5, 9.0, 12.0, 16.5, 12.0, 6.5, 3.2])


bel = np.zeros((H, W), bool)
ts = np.linspace(0, 1, 60)
for a, b in zip(ts[:-1], ts[1:]):
    (ax_, ay_), (bx_, by_) = axis(a), axis(b)
    bel |= capsule(ax_, ay_, bx_, by_, radius(a) - 2.4, radius(b) - 2.4)
PLEATS = np.linspace(0.06, 0.97, 10)
for t in PLEATS:
    cx_, cy_ = axis(t)
    bel |= ellipse(cx_, cy_, 7.0, radius(t) + 1.7)
# the mouth: the tube flares into a bell with a toothed rim, like a socket made of gristle
hx, hy = axis(0.0)
tx, ty = axis(0.04)
fl = np.hypot(hx - tx, hy - ty)
fx_, fy_ = (hx - tx) / fl, (hy - ty) / fl                 # forward
nx_, ny_ = -fy_, fx_
bel |= capsule(hx - fx_ * 3, hy - fy_ * 3, hx + fx_ * 9, hy + fy_ * 9, 9.0, 15.5)
front = (X - (hx + fx_ * 9)) * fx_ + (Y - (hy + fy_ * 9)) * fy_
bel &= ~((front > 0) & (np.hypot(X - hx, Y - hy) < 40))   # cut the bell off square
for o in (-13.5, -8.1, -2.7, 2.7, 8.1, 13.5):             # rim teeth
    bx_, by_ = hx + fx_ * 8 + nx_ * o, hy + fy_ * 8 + ny_ * o
    bel |= capsule(bx_, by_, bx_ + fx_ * 6.5 + nx_ * o * 0.1, by_ + fy_ * 6.5 + ny_ * o * 0.1, 2.3, 0.5)
# tail threads
ex, ey = axis(1.0)
threads = np.zeros((H, W), bool)
for i in range(5):
    px_, py_ = ex, ey + (i - 2) * 1.0
    ln_ = 34 + 16 * hash01(i, 0, 401)
    pts = []
    for k in range(int(ln_)):
        pts.append((px_ + k, py_ + (i - 2) * k * 0.09 + 2.2 * np.sin(k / 6.0 + i * 1.7) * (k / ln_)))
    for (x0_, y0_), (x1_, y1_) in zip(pts[:-1], pts[1:]):
        threads |= line1(x0_, y0_, x1_, y1_)
bel_all = bel | threads
PITS = []
for t in PLEATS[1:9]:
    cx_, cy_ = axis(t)
    PITS.append((int(round(cy_ + radius(t) * 0.28)), int(round(cx_))))

# the water heaps up over its back: the horizon bends
ysurf = np.round(YHW - 3.0 * np.exp(-((np.arange(W) - 172) / 40.0) ** 2) + 0.35 * np.sin(np.arange(W) / 5.0)).astype(int)
YSX = ysurf[None, :].repeat(H, 0)

# =====================================================================
# 2. GEOMETRY
# =====================================================================
silt = np.round(1.8 * np.sin(X / 27.0 + 0.6) + 1.2 * np.sin(X / 8.1) + 2.5 * vnoise(X / 37.0, Y * 0, 3))
solid = np.zeros((H, W), bool)
mid = np.round(X / 64.0) * 64                       # column axes at 0, 64, 128 ...
span_mid = (np.floor(X / 64.0) + 0.5) * 64
u = np.clip((X - span_mid) / 31.0, -1, 1)
soffit = 11 + 21 * (1 - np.sqrt(1 - u * u))
solid |= Y < np.minimum(soffit, 31)                 # vaulted crown: arches spring from the column axes
solid |= rect(0, 0, 8, 180) | rect(313, 0, 320, 180)
# what is left of the columns that stood in this plane
solid |= rect(57, 28, 71, 33) | rect(59, 33, 69, 61) | rect(60, 61, 67, 64) | rect(61, 64, 64, 67)       # hanging stub
solid |= rect(249, 28, 263, 33) | rect(251, 33, 261, 74) | rect(252, 74, 258, 78)
solid |= rect(121, 28, 135, 34) | rect(185, 28, 199, 35)                                                 # bare capitals
solid |= Y >= FLOOR + silt
solid |= (ellipse(118, 160, 11, 6) | rect(108, 156, 128, 166)) | (ellipse(201, 161, 9, 5)) | rect(250, 150, 262, 170)   # fallen drums, a stump
solid |= rect(8, 37, 37, 40) | ((X >= 8) & (Y >= 40) & ((X - 8) + (Y - 40) * 1.3 < 16))                   # catwalk fragment, left
occ_static = solid.astype(np.float64)

# background columns: not in the play plane. Farther = thinner and closer to the water colour.
def colmask(xc, w, top):
    cap = (np.abs(X - xc) < w / 2 + 3) & (Y >= top) & (Y < top + 4)
    base = (np.abs(X - xc) < w / 2 + 2) & (Y >= FLOOR - 5)
    return ((np.abs(X - xc) < w / 2) & (Y >= top)) | cap | base


midcols = np.zeros((H, W), bool)
for xc in (22, 196, 284):
    midcols |= colmask(xc, 10, 13)
farcols = np.zeros((H, W), bool)
for xc in (44, 166, 232):
    farcols |= colmask(xc, 5, 16)
farcols &= ~midcols

# foreground: nearer than the section plane. Flat black. One column the Bellows passes behind.
fg = np.zeros((H, W), bool)
FGX = 137
fg |= (np.abs(X - FGX) < 6) | ((np.abs(X - FGX) < 9) & (Y < 31)) | ((np.abs(X - FGX) < 12) & (Y < 25)) | ((np.abs(X - FGX) < 8) & (Y > 166))
fg |= rect(306, 0, 320, 180) | rect(302, 0, 320, 25)
fg |= (Y >= 171 + np.round(2.5 * np.sin(X / 13.0) + 2 * np.sin(X / 5.0))) & (X < 126)

# =====================================================================
# 3. ALBEDO + RELIEF
# =====================================================================
row = YI // 5
off = (row % 2) * 5
bxi = (XI + off) // 10
mortar = (((XI + off) % 10) == 0) | ((YI % 5) == 0)
bh = (hash01(bxi, row, 11) > 0.6) * 1.0
hmap = blur(np.where(mortar, 0.0, 0.9 + 0.2 * bh), 0.5)
dry_brick = lin('#9a917a')
slime_brick = lin('#2f5a48')
alb = np.where((Y < YHW)[..., None], dry_brick, slime_brick) * (0.94 + 0.12 * bh)[..., None]
alb = np.where(mortar[..., None], alb * 0.5, alb)
rag = np.round(1.2 * vnoise(X / 6.0, Y * 0, 21))
scale_line = (Y >= YHW - 2 + rag) & (Y < YHW + rag)
alb = np.where(scale_line[..., None], lin('#d4d8ba'), alb)
solid_alb = np.where((Y < YHW)[..., None], dry_brick, slime_brick * 1.3)
hatch = solid & (((XI + YI) % 5) == 0)
nxr, nyr, nzr = relief_normal(hmap, 1.1)

# =====================================================================
# 4. EMISSION: weir-combs on the bed, the newest tide ring at the line, bead-lines kissing it
# =====================================================================
emis = np.zeros((H, W, 3))
comb = np.zeros((H, W))
CLUMPS = [(146, 11, 38), (180, 6, 24), (82, 5, 22), (240, 6, 26), (286, 3, 16), (36, 3, 15)]
for ci, (cxc, n, hmax) in enumerate(CLUMPS):
    for j in range(n):
        x0_ = cxc + j * 3
        arch = np.sin(np.pi * (j + 0.6) / (n + 0.2))
        hh = hmax * (0.5 + 0.5 * arch) * (0.9 + 0.2 * hash01(ci, j, 502))
        y0_ = FLOOR + silt[0, int(np.clip(x0_, 0, W - 1))]
        for k in range(int(hh)):
            tt = k / hh
            xx = int(round(x0_ - 0.16 * k - 5.0 * tt * tt * tt))      # leaning left: the Bellows drags the water with it
            yy = int(y0_ - 1 - k)
            if 0 <= xx < W and 0 <= yy < H and not solid[yy, xx]:
                comb[yy, xx] = 0.45 + 0.55 * tt
        if 0 <= xx < W:
            comb[yy, xx] = 1.6
emis += np.minimum(comb, 1.0)[..., None] * E2 * 1.0 + (comb > 1.2)[..., None] * E3 * 0.6

ring_m = ((YI == YSX - 1) | ((YI == YSX - 2) & (hash01(XI // 2, 7, 61) > 0.7))) & (vnoise(X / 5.0, Y * 0 + 3.0, 62) < 0.62) & ~solid
emis += ring_m[..., None] * E2 * 0.7

beads = np.zeros((H, W))
thread_m = np.zeros((H, W), bool)
for i, bxp in enumerate([20, 27, 41, 84, 93, 103, 147, 156, 171, 236, 277, 291]):
    top = int(np.minimum(soffit, 31)[0, bxp])
    yb = ysurf[bxp] - (0 if hash01(i, 0, 71) > 0.25 else int(4 + 8 * hash01(i, 1, 72)))
    thread_m |= rect(bxp, top, bxp + 1, yb)
    for yy in range(top + 3 + int(3 * hash01(i, 5, 75)), yb - 2, 4 + int(3 * hash01(i, 2, 73))):
        beads[yy, bxp] = 0.3
    beads[yb - 1, bxp] = 1.0
bead_emis = beads[..., None] * E1

# =====================================================================
# 5. LIGHT IN THE WATER
# =====================================================================
dyn = bel_all
occ = occ_static
ABS = np.array([0.030, 0.0065, 0.0045])            # per pixel of water travelled: red dies first


def water_lamp(lx, ly, r, power):
    dist = np.hypot(X - lx, Y - ly)
    f = falloff(lx, ly, r) * visibility(occ, lx, ly, steps=64)
    col = MINT[None, None, :] * np.exp(-dist[..., None] * ABS[None, None, :])
    return f[..., None] * col * power


def water_lamp2(lx, ly, r, power, o, core=1.0):
    dist = np.hypot(X - lx, Y - ly)
    f = (falloff(lx, ly, r) * 0.55 + falloff(lx, ly, r * 0.42) * core) * visibility(o, lx, ly, steps=64)
    col = MINT[None, None, :] * np.exp(-dist[..., None] * ABS[None, None, :])
    return f[..., None] * col * power


occ_b = np.clip(occ_static + bel.astype(np.float64), 0, 1)
G = np.zeros((H, W, 3))
G += water_lamp2(160, 148, 132, 0.58, occ_static)          # baked group map: animals do not shadow it
G += water_lamp2(160, 148, 132, 0.24, occ_b)               # hero lamp on the same clump: animals do
G += water_lamp2(84, 146, 84, 0.6, occ_static)
G += water_lamp2(248, 151, 64, 0.46, occ_static)
G += water_lamp2(289, 157, 34, 0.3, occ_static)
G += water_lamp2(40, 157, 32, 0.28, occ_static)
# downwelling: the tide ring and the mirror of the surface send a soft, rippled light down
dtop = np.clip(Y - YSX, 0, None)
rays = 0.55 + 0.45 * vnoise((X + dtop * 0.3) / 4.5, Y * 0 + 1.0, 77)
vtop = np.ones((H, W))
for k in range(1, 40):
    yy = Y - k * 2.0
    vtop *= 1.0 - sample(occ, X - k * 0.6, np.maximum(yy, YHW)) * (yy >= YHW)
Gtop = (np.exp(-dtop / 13.0) * rays)[..., None] * MINT * np.exp(-dtop[..., None] * ABS * 3) * 0.22
G += Gtop

# band the glow, and wobble it by row so every edge in the water wavers
wob = np.round(1.6 * np.sin(Y / 3.3 + 0.7 * np.sin(Y / 8.0)) + (hash01(Y * 0, YI, 78) - 0.5) * 1.2).astype(int)
Gw = np.zeros_like(G)
for y in range(H):
    Gw[y] = np.roll(G[y], wob[y, 0], axis=0)
gl = Gw @ np.array([0.25, 0.5, 0.25])
glb = band(np.clip(gl * 1.7, 0, 1) ** 0.55, 8, 0.3) ** (1 / 0.55) / 1.7
Gb = Gw * (glb / (gl + 1e-6))[..., None]

# =====================================================================
# 6. COMPOSE UNDER WATER: lit water behind, silhouettes in front
# =====================================================================
img = np.zeros((H, W, 3))
img[:] = K0
under = (Y >= YSX)
wtint = np.array([0.05, 0.42, 0.50])
backdrop = Gb * wtint * 1.25 + np.array([0.0015, 0.006, 0.010])
# the drowned back wall shows its courses only close to a light
backdrop += alb * G * (0.25 + 0.9 * lambert(nxr, nyr, nzr, 164, 142, 14))[..., None] * 0.55
cap = (lin(PAL['W5']) @ np.array([0.2126, 0.7152, 0.0722])) * 0.8
bl = backdrop @ np.array([0.2126, 0.7152, 0.0722])
backdrop *= np.minimum(1.0, cap / (bl + 1e-6))[..., None]
backdrop *= (1 - 0.2 * mortar * np.clip((bl - cap * 0.5) / (cap * 0.3), 0, 1))[..., None]
backdrop = np.where(farcols[..., None], backdrop * 0.66, backdrop)
backdrop = np.where(midcols[..., None], backdrop * 0.3, backdrop)
img = np.where(under[..., None], backdrop, img)

# =====================================================================
# 7. ABOVE THE LINE: the vault, lit only by what the water throws up at it
# =====================================================================
surf = np.stack([G[np.clip(ysurf + 2, 0, H - 1), np.arange(W)][:, i] for i in range(3)], -1)   # W,3
cover = blur(bel.any(0).astype(np.float64)[None, :, None].repeat(3, 0), 5.0)[1][:, 0]
surf = blur(surf[None].repeat(3, 0), 3.0)[1] * (1 - 0.6 * cover)[:, None] + np.array([0.008, 0.035, 0.03])
net = wave_caustic(seed=9, pitch=5.6)
net_b = (net > 0.72) * 1.0 + ((net > 0.45) & (net <= 0.72)) * 0.35
above = ~under
h_up = np.clip((YSX - Y) / 36.0, 0, 1)
wallL = (net_b * (1 - 0.4 * h_up))[..., None] * surf[None] * 6.5
wallL += surf[None] * (0.30 * (1 - h_up) ** 3)[..., None]                    # soft underlight near the line
wallL += blur(emis + bead_emis, 2.5) * 2.0
wallL += np.array([0.006, 0.010, 0.010])
dry = alb * wallL * (0.8 + 0.5 * np.clip(nyr * 2.0 + 0.2, 0, 1.4))[..., None]
dry = np.where(farcols[..., None], dry * 0.55, dry)
dry = np.where(midcols[..., None], dry * 0.5, dry)
img = np.where(above[..., None], dry, img)

# the player's ember: organ dimmed right down, one warm pixel and a hand's width of light
PX, PY = 25, 37
SPR = [
    "..........DDD....",
    ".........DDDDD...",
    "........DDDDDD...",
    ".......DDDDDDl...",
    "t.....DDDDDDlo...",
    "t....DDDDDDDD....",
    "tt.DDDDD..DD.....",
    ".tttDD....DDD....",
]
ptone = {}
for r, ln_ in enumerate(SPR):
    for c, ch in enumerate(ln_):
        if ch != '.':
            ptone[(PY - len(SPR) + r, PX - 8 + c)] = ch
ORGX, ORGY = PX + 5, PY - 4
f_p = band(falloff(ORGX, ORGY + 2, 5), 1, 0.0)
amb_air = f_p[..., None] * AMBER * 0.22
img += np.where(above[..., None], alb * amb_air * 1.2, 0)

# solids: section black + hatch, rim lit by the neighbouring air or water
field = np.where(under[..., None], Gb * 0.9, surf[None] * ((0.35 + 1.3 * net_b) * (1 - 0.6 * h_up))[..., None] + amb_air)
rimL, sd, snx, sny = rim_gather(field + np.array([0.008, 0.014, 0.016]), solid, 2.0)
rimw = np.where(sd == 0, 1.0, np.where(sd == 1, 0.34, 0.0))
sol = solid_alb * rimL * rimw[..., None] * 1.6
sol += np.where(hatch[..., None] & (sd[..., None] > 2), K1, K0)
img[solid] = sol[solid]

img += emis + bead_emis
img[thread_m & (beads == 0) & ~solid & above] += K2 * 0.5

# =====================================================================
# 8. ANIMALS
# =====================================================================
# the Bellows: one step off black so it sits behind the foreground; belly and back catch the glow
belL, bd, bnx, bny = rim_gather(Gb, bel, 2.2)
bw = np.where(bd == 0, 1.0, np.where(bd == 1, 0.35, 0.0))
glint = 0.4 + 0.6 * (vnoise(X / 2.5, Y / 2.5, 88) > 0.42)
# pleat grooves: darker seams between the ribs
skin = belL * (bw * glint)[..., None] * wtint * 1.1 + lin(PAL['K1']) * 0.8
img[bel] = skin[bel]
img[threads & ~bel] = lin(PAL['K1']) * 0.8
tsamp = np.linspace(0, 1, 160)
axx, axy = axis(tsamp)
d2 = (X[..., None] - axx) ** 2 + (Y[..., None] - axy) ** 2
ti = d2.argmin(-1)
tstar = tsamp[ti]
ddx, ddy = np.gradient(axx)[ti], np.gradient(axy)[ti]
dl = np.hypot(ddx, ddy)
vn = ((X - axx[ti]) * (-ddy / dl) + (Y - axy[ti]) * (ddx / dl)) / radius(tstar)     # +1 at the belly edge
pitch_t = PLEATS[1] - PLEATS[0]
rib = np.cos(6.2832 * (tstar - PLEATS[0]) / pitch_t)                                # +1 on a rib, -1 in a groove
under_lit = np.clip((vn - 0.18) / 0.8, 0, 1) ** 1.3
glow_below = sample(Gb @ np.array([0.25, 0.5, 0.25]), X, Y + (1.05 - vn) * radius(tstar) + 3)
shade = under_lit * (rib > -0.86) * np.clip(glow_below * 2.2, 0, 1)
shade_b = band(shade, 2, 0.25)
bodycol = lin(PAL['K1']) * 0.8 + lin(PAL['W2'])[None, None, :] * shade_b[..., None] * 1.5
img[bel] = bodycol[bel]
skin = bodycol
for py, px in PITS:
    img[py, px] = lin(PAL['C2']) * 1.6
    img[py, px + 1] = lin(PAL['C1'])

# skimmers on the line, scattering away from the swell
skim_gut = np.zeros((H, W), bool)
SKIM = [(112, -1), (243, 1), (272, 1), (287, 1)]
for sx, face in SKIM:
    ys_ = ysurf[sx]
    skim_gut[ys_ - 4:ys_ - 2, sx:sx + 2] = True
    img[ys_ - 4:ys_ - 2, sx:sx + 2] = E3 * 1.2
    img[ys_ - 2, sx - 1:sx + 3] = K0
    img[ys_ - 1, sx + (0 if face > 0 else 1)] = K0
    for sgn in (-1, 1):
        img[ys_ - 2, sx + (3 if sgn > 0 else -2)] = E1
        img[ys_ - 1, sx + (4 if sgn > 0 else -3)] = E1

# player
tone_col = {'o': lin(PAL['T1']) * 1.1, 'l': lin(PAL['R4']), 'D': lin(PAL['R2']), 't': lin(PAL['R2']) * 0.8}
pemis = np.zeros((H, W, 3))
for (yy, xx), ch in ptone.items():
    img[yy, xx] = tone_col[ch]
    if ch == 'o':
        pemis[yy, xx] = AMBER * 0.5

# =====================================================================
# 9. THE LINE, ITS MIRROR, PARTICLES, FOREGROUND
# =====================================================================
pre = img.copy()
# from below the surface is a mirror: a compressed, broken copy of the lit water hangs under the line
rowh = hash01(np.zeros(H), np.arange(H), 91)
for x in range(W):
    pass
mir = np.zeros((H, W, 3))
for dy in range(1, 13):
    src_y = np.clip(ysurf + 2 + dy * 4, 0, H - 1)
    yrow = ysurf + dy
    keep = 1.0 if rowh[(dy * 7 + 3) % H] > 0.25 else 0.2
    dx = int(round((rowh[dy + 50] - 0.5) * (2 + dy * 0.6)))
    vals = np.roll(pre[src_y, np.arange(W)], dx, axis=0) * (1 - dy / 13.0) ** 1.2 * 0.55 * keep
    mir[yrow, np.arange(W)] = vals
free = under & ~solid & ~bel
img += mir * free[..., None]

line = (YI == YSX) & ~solid
img[line] = (lin(PAL['W4']) * 0.55 + surf[None].repeat(H, 0) * 1.3)[line]
img[(YI == YSX + 1) & ~solid] *= 0.55
for sx, face in SKIM:
    for sgn in (-1, 1):
        for k in (5, 6, 7):
            img[ysurf[sx], sx + (k if sgn > 0 else -k + 1)] = E2
    img[ysurf[sx] + 2, sx:sx + 2] = E1 * 0.8

# motes hang in the water; a trail of them boils off the tail
mote = under & ~solid & ~bel_all & (hash01(XI, YI, 95) > 0.992)
img[mote] += wtint * (Gb[mote] * 2.2 + 0.02)
wake = under & ~solid & ~bel_all & (X > 238) & (X < 302) & (np.abs(Y - (101 + (X - 238) * 0.05)) < 4 + (X - 238) * 0.16) \
    & (hash01(XI, YI, 96) > 0.955)
img[wake] = lin(PAL['W5']) * 0.9

img[fg] = K0

# =====================================================================
# 10. BLOOM, GRADE, SNAP
# =====================================================================
em_all = emis + bead_emis * 0.5 + pemis * 1.2
em_all[skim_gut] = E3
bloom = blur(em_all, 1.0) * 0.5 + blur(em_all, 3.0) * 0.4
bloom[fg] = 0
img += bloom
img[bel] = np.minimum(img[bel], skin[bel] + bloom[bel] * 0.15)
for py, px in PITS:
    img[py, px] = lin(PAL['C2']) * 1.6
    img[py, px + 1] = lin(PAL['C1'])
for (yy, xx), ch in ptone.items():
    if ch in 'Dtl':
        img[yy, xx] = tone_col[ch]

out = l2s(tonemap(img, 1.15))
wetmask = (Y > YSX) & ~solid
q_dry, _nd = quantise(out, DRY)
q_wet, _nw = quantise(out, WET, dz=0.33, strength=0.7)
final = np.where(wetmask[..., None], q_wet, q_dry)
names = np.where(wetmask, _nw, _nd)
save(final, OUT)

darkset = ['K0', 'K1', 'K2', 'M1', 'V1', 'W1', 'R1']
brightset = ['E2', 'E3', 'T1', 'T2', 'M6', 'V5', 'C2']
print('dark steps %.1f%%  brightest steps %.2f%%  carmine px %d' % (
    100 * np.isin(names, darkset).mean(), 100 * np.isin(names, brightset).mean(), int(np.isin(names, ['C1', 'C2']).sum())))
print('colours used:', len(np.unique(names)), sorted(str(n) for n in np.unique(names)))
