"""key1: sluice gallery at low tide. Run: python3 key1.py"""
import os
import numpy as np
from ebb import *

OUT = os.path.dirname(os.path.abspath(__file__))

# ------------------------------------------------------------------ palette (room profile "verdigris")
FOG = ['#050708', '#0a1011', '#111a1a', '#1a2726', '#263835', '#365048', '#4c6a5e', '#6a8774', '#93a98c', '#bcc8a4']
ACC = ['#27381a', '#4d7322', '#8fc034', '#d3f56a', '#f6ffc4']          # room accent: acid lime
LAMP = ['#e0853a', '#ffc86e', '#fff4d6']                                # the player's warm white
BRICK = ['#3a1c17', '#6a2f23', '#a04e37']
VERD = ['#245c50', '#4f9e86']
STONE = ['#5c5444', '#a89a78']
RUST = ['#9a5826']
PALETTE = FOG + ACC + LAMP + BRICK + VERD + STONE + RUST
fog = Ramp(FOG)
BAND = 2.2
def fogc(v):
    return fog.sample(np.full((H, W), v, np.float32))

# ------------------------------------------------------------------ tiles (the play plane, layer 4)
g = [['.'] * COLS for _ in range(ROWS)]
def fill(c0, r0, c1, r1, ch='#'):
    for r in range(r0, r1 + 1):
        for c in range(c0, c1 + 1):
            g[r][c] = ch
fill(0, 19, 17, 22)          # bridge deck: the player's ledge is its top (y = 95)
fill(0, 19, 3, 35)           # left pier of the bridge
fill(14, 19, 17, 35)         # right abutment
fill(0, 15, 6, 18)           # higher step at the far left
fill(0, 32, 25, 35)          # exposed bed, left (runs under the bridge to the left exit)
fill(26, 35, 39, 35)         # sump floor
fill(40, 32, 51, 35)         # exposed bed, right
fill(52, 12, 63, 35)         # right mass
fill(52, 20, 63, 25, '.')    # culvert through it (exit to the next room)
fill(48, 0, 63, 2)           # ceiling slab, right
fill(0, 0, 7, 3)             # ceiling slab, left
solid, tiles = tiles_mask([''.join(r) for r in g])
under = (((xx - 45) / 30.0) ** 2 + ((yy - 160) / 40.0) ** 2 < 1) & (yy < 160)   # a low segmental arch under the deck
solid = (solid | rect(20, 110, 70, 160)) & ~under
solid |= rect(84, 88, 89, 95) | rect(83, 87, 90, 89)             # bollard on the quay edge
sdepth = depth_in(solid, 8)
snx, sny = normals(solid)

WATER_Y = 166                # low tide: water only in the sump
HW_Y = 84                    # this room's high-water line, drawn across every layer
sump = rect(130, WATER_Y, 200, 180) & ~solid

# ------------------------------------------------------------------ layer 3: back wall of the play space
course = np.floor(yy / 4.0)
tooth_l = 98 + np.floor(hash2(course, 0, 11) * 4) * 4
tooth_r = 264 - np.floor(hash2(course, 1, 12) * 3) * 4
L3 = ((xx < tooth_l) & (yy < 112)) | (xx > tooth_r)
off = (course % 2) * 4.5 + np.floor(hash2(course, 5, 2) * 3)
bxi = np.floor((xx + off) / 9.0)
mortar = ((yy % 4) < 1) | (((xx + off) % 9) < 1)
btone = hash2(bxi, course, 7)
hole = btone < 0.04
height = np.where(mortar, 0.0, 0.9 + 0.2 * btone)
height = np.where(hole, -0.6, height)
strc = rect(0, 52, 320, 56)                                     # string course
height = height + 0.9 * strc
pipe_h = rect(0, 70, 112, 76)
pipe_v = rect(20, 4, 26, 72)
pipe_r = rect(250, 27, 320, 39)
collar = rect(88, 68, 92, 78) | rect(18, 40, 28, 44) | rect(276, 25, 280, 41) | rect(302, 25, 306, 41)
pipes = (pipe_h | pipe_v | pipe_r | collar) & L3
height = np.where(pipes, 2.2, height)
hb = blur(height, 0.8)
gy3, gx3 = np.gradient(hb)

# albedo ("true colours": only ever seen under the warm lamp)
patch = hash2(np.floor(bxi / 2), np.floor(course / 2), 3)
alb3 = np.where((patch > 0.45)[..., None], lin(BRICK[2]), lin(BRICK[1]) * 1.3)
alb3 = np.where((btone < 0.10)[..., None], lin(BRICK[0]) * 1.6, alb3)
alb3 = np.where(mortar[..., None], lin(BRICK[1]) * 0.75, alb3)
alb3 = np.where(strc[..., None], lin(STONE[1]) * 0.8, alb3)
alb3 = np.where(pipes[..., None], lin(VERD[1]), alb3)
alb3 = np.where((pipe_h & (yy >= 74))[..., None], lin(VERD[0]), alb3)
alb3 = np.where((collar & L3)[..., None], lin(RUST[0]), alb3)
hw_a = 84 + np.floor(hash2(np.floor(xx / 3), 0, 31) * 3) - 1
alb3 = np.where((yy > hw_a)[..., None] & ~pipes[..., None], alb3 * np.array([0.72, 0.86, 0.74], np.float32), alb3)
alb3 = np.where((np.abs(yy - hw_a) < 1)[..., None] & ~pipes[..., None], lin(STONE[1]) * 0.9, alb3)
alb4 = np.where((((yy - 95) % 6) < 1)[..., None] | (((xx + np.floor((yy - 95) / 6) * 7) % 14) < 1)[..., None],
                lin(STONE[0]), lin(STONE[1]) * 0.9)

# ------------------------------------------------------------------ layer 2: the raised sluice gate (mid-far)
pier_a = rect(128, 0, 143, 162)
pier_b = rect(256, 0, 272, 162)
slab = rect(143, 0, 256, 33)
slab |= rect(141, 31, 258, 37)                                   # heavy lower lip
seam = (slab & ((yy == 10) | (yy == 21))) | (slab & (xx % 28 == 3) & (yy < 31))
wheel = ring(113, 46, 15, 3) | circle(113, 46, 3.2)
for a in range(3):
    an = a * np.pi / 3 + 0.3
    wheel |= capsule(113 - 13 * np.cos(an), 46 - 13 * np.sin(an), 113 + 13 * np.cos(an), 46 + 13 * np.sin(an), 1.0)
axle = rect(113, 44, 130, 48)
brace = capsule(143, 104, 156, 162, 2.2)
weight = rect(160, 37, 161, 66) | rect(157, 66, 164, 77)        # counterweight on its chain
L2 = pier_a | pier_b | slab | wheel | axle | brace | weight

# ------------------------------------------------------------------ layers 1 and 0.5: far arcades
def arcade(x0, pitch, pier_w, y_top, y_spring, y_bot):
    m = rect(0, y_top, 320, y_bot)
    k = np.floor((xx - x0) / pitch)
    cx = x0 + (k + 0.5) * pitch
    half = (pitch - pier_w) / 2.0
    opening = (np.abs(xx + 0.5 - cx) < half) & (yy >= y_spring)
    opening |= ((xx + 0.5 - cx) ** 2 + (yy + 0.5 - y_spring) ** 2 < half * half)
    return m & ~opening
L1 = arcade(-10, 46, 11, 30, 72, 165) & ~(under & (xx < 80))
L0 = arcade(8, 23, 5, 60, 90, 165) & (xx > 128)

# ------------------------------------------------------------------ layer 5: foreground, in front of creatures
L5 = np.zeros((H, W), bool)
for cx, y1 in ((221, 22), (229, 58)):
    L5 |= rect(cx, 0, cx + 1, y1) | (rect(cx - 1, 0, cx + 2, y1) & ((yy % 4) < 2))
L5 |= ring(229.5, 62, 4.2, 1.6) & (yy > 60)                      # hook
L5 |= rect(229, 56, 230, 61)
L5 |= capsule(108, 180, 113, 168, 0.8) | capsule(113, 168, 120, 165, 0.8) | capsule(126, 180, 124, 171, 0.8)

layer = np.zeros((H, W), np.int32)
layer[L0] = 9          # far-far arcade
layer[L1] = 1
layer[L2] = 2
layer[L3] = 3
layer[solid] = 4

# ------------------------------------------------------------------ fog air-light
LX, LY = 192.0, 26.0                                             # far light well, hidden behind the gate slab
dwell = np.sqrt((xx - LX) ** 2 + ((yy - LY) * 0.80) ** 2)
well = np.exp(-(dwell / 100.0) ** 2)
f_sky = 0.27 + 0.74 * well
f_sky = np.where(xx < 128, f_sky * 0.80, f_sky)
f_sky = np.where(under & (xx < 80), 0.17 + 0.10 * np.clip((yy - 120) / 40.0, 0, 1), f_sky)
S1 = shafts(~L1, LX, LY, reach=150, steps=70, k=0.09)
A = f_sky * (0.72 + 0.34 * S1)
mist = np.clip(fbm(xx / 52.0, yy / 7.0, 4, 44) * 2.1 - 0.62, 0, 1) * np.exp(-((yy - 149) / 12.0) ** 2) * (xx > 88)
M = mist * 0.26

# a near shaft from a roof slot, falling down-right in front of the back wall
BX, BY = 0.40, 0.917
x_top = xx - (BX / BY) * yy
slot = np.zeros((H, W), np.float32)
for (a0, a1, amp) in ((50, 61, 0.55), (66, 86, 1.0), (91, 99, 0.6)):
    slot = np.maximum(slot, amp * np.clip(np.minimum(x_top - a0, a1 - x_top) / 2.0, 0, 1))
bvis = np.ones((H, W), np.float32)
for i in range(1, 200):
    sx = xx - BX * i; sy = yy - BY * i
    bvis = np.where((sy >= 0) & sample(solid, sx, sy), 0.0, bvis)
dust = 0.75 + 0.5 * fbm(x_top / 3.0, yy / 30.0, 3, 91)
beam = slot * bvis * dust * (1.0 - 0.35 * yy / H)
BEAM = 0.19 * beam

f = A + M + BEAM * 0.6                                           # layer 0: open fog
f = np.where(layer == 9, 0.90 * A + M + BEAM * 0.7 - 0.015, f)
f = np.where(layer == 1, 0.74 * A + M + BEAM * 0.8 - 0.02, f)
f2 = 0.40 * A + 0.6 * M + BEAM - 0.01
f2 = np.where(seam, f2 - 0.03, f2)
f = np.where(layer == 2, f2, f)
relief = 0.006 * (btone - 0.5) - 0.006 * mortar + 0.03 * strc - 0.02 * hole
shade3 = np.clip((-gx3 * 0.3 - gy3 * 0.9) * 0.05, -0.03, 0.04)
f3 = 0.16 * A + 0.10 + relief + shade3 + BEAM * 1.15
f3 = np.where(pipes, f3 + 0.035, f3)
f = np.where(layer == 3, f3, f)

# the high-water line: everything below it is tide-stained, on every layer
hw = HW_Y + np.floor(hash2(np.floor(xx / 3), 0, 31) * 3) - 1
below = yy > hw
band = (np.abs(yy - hw) < 1)
band2 = (np.abs(yy - 122 - np.floor(hash2(np.floor(xx / 5), 3, 5) * 2)) < 1) & (hash2(np.floor(xx / 4), 9, 5) > 0.3)
surf_l = (layer >= 1) & (layer <= 3)
f = np.where(surf_l, f * np.where(below, 0.76, 1.0) + (0.12 * band + 0.04 * band2) * below, f)
f = np.where((yy < 3) & (slot > 0.4) & ~solid, 0.85, f)          # the roof slot the shaft comes through

# play plane: black, with a wet rim where an edge faces lit fog
f4 = np.full((H, W), 0.012, np.float32)
bx_ = xx + snx * 2.4; by_ = yy + sny * 2.4
behind = sample(np.where(layer == 4, 0.0, f), bx_, by_)
tdx = LX - xx; tdy = LY - yy; tdn = np.sqrt(tdx * tdx + tdy * tdy) + 1e-6
tl = np.clip(snx * tdx / tdn + sny * tdy / tdn, 0, 1)            # faces the well
rim = (sdepth == 1) & solid
f4 = np.where(rim, np.maximum(f4, behind * (0.22 + 0.5 * tl)), f4)
beam_on = sample(beam, bx_, by_)
f4 = np.where(rim, np.maximum(f4, beam_on * 0.55 * np.clip(-sny, 0, 1)), f4)   # the shaft lands on tops
f = np.where(layer == 4, f4, f)

col = fog.sample(fog.band(f, BAND))
cls = np.zeros((H, W), np.int32)                                 # palette class: 0 fog-lit

# ------------------------------------------------------------------ static emitters: growth crust
emis = np.zeros((H, W, 3), np.float32)
acc_core, acc_mid, acc_dim = lin(ACC[4]), lin(ACC[3]), lin(ACC[2])
crust = np.zeros((H, W), bool)
# clumps where the bed meets a wall, and a dotted line along the wet bed
for (cx, cy, r, sd) in ((92, 157, 3.2, 1), (257, 157, 3.0, 2), (128, 159, 2.2, 3), (90, 141, 2.0, 4)):
    crust |= circle(cx, cy, r) & (hash2(xx, yy, 40 + sd) > 0.42)
bedline = (yy == 159) & ((rect(95, 0, 128, 180) & (hash2(np.floor(xx / 3), 1, 77) > 0.70)) |
                         (rect(226, 0, 256, 180) & (hash2(np.floor(xx / 3), 1, 78) > 0.72)))
crust = (crust & (solid | L3) & (sdepth <= 3)) | bedline
emis[crust] = acc_mid
emis[crust & (hash2(xx, yy, 5) > 0.6)] = acc_core
thread = np.zeros((H, W), bool)
for (tx, ty0, ln) in ((263, 130, 7), (268, 130, 4), (274, 130, 9)):
    thread |= rect(tx, ty0, tx + 1, ty0 + ln) & ((yy % 2) < 1)
thread &= ~solid
emis[thread] = acc_dim

# ------------------------------------------------------------------ dynamic layer: creatures
body = np.zeros((H, W), bool)       # flat near-black
thin = np.zeros((H, W), bool)       # membrane: lets fog through
pale = np.zeros((H, W), np.float32) # self-lit value (fog ramp)
skin = np.zeros((H, W), bool)       # the player's wet back, a stone tone
dyn_e = np.zeros((H, W, 3), np.float32)
lamps = []                          # (x, y, radius, rgb, strength, kind)

# --- the hunter: a ribbon-bodied pipe ambusher, forebody out of its culvert
sp = [(326, 114), (296, 114), (274, 115), (258, 110), (244, 101), (229, 96), (215, 99), (206, 108), (202, 120)]
rr = [7.6, 7.6, 7.4, 7.0, 6.5, 6.0, 5.5, 5.0, 4.6]
hunter = chain(sp, rr)
hunter |= capsule(202, 120, 199, 132, 6.0, 4.4)                 # wedge skull
hunter |= capsule(196, 133, 190, 142, 2.6, 1.3) | capsule(190, 142, 191, 150, 1.3, 0.6)   # caliper jaw, outer
hunter |= capsule(203, 134, 206, 143, 2.4, 1.3) | capsule(206, 143, 203, 150, 1.3, 0.6)   # caliper jaw, inner
hunter |= capsule(251, 110, 246, 122, 3.2, 2.5) | capsule(246, 122, 256, 128, 2.5, 2.0)   # forelimb
hunter |= rect(255, 127, 261, 130) | rect(259, 130, 261, 134) | rect(256, 130, 257, 132)
tips = []
for i in range(3, 9):
    x0, y0 = sp[i]
    dxs = sp[i][0] - sp[i - 1][0]; dys = sp[i][1] - sp[i - 1][1]
    n = np.hypot(dxs, dys)
    nx, ny = -dys / n, dxs / n                                  # dorsal side
    ln = [7, 11, 14, 13, 10, 6][i - 3]
    tx, ty = x0 + nx * (rr[i] + ln) - dxs / n * 5, y0 + ny * (rr[i] + ln) - dys / n * 5
    tips.append(((x0 + nx * rr[i] * 0.6, y0 + ny * rr[i] * 0.6), (tx, ty)))
for (b0, t0), (b1, t1) in zip(tips[:-1], tips[1:]):
    thin |= poly([b0, t0, t1, b1])
spines = np.zeros((H, W), bool)
for b0, t0 in tips:
    spines |= line(b0[0], b0[1], t0[0], t0[1])
thin &= ~hunter
hunter_all = hunter | spines
body |= hunter_all
for (ex, ey, c) in ((207, 114, acc_mid), (216, 105, acc_dim), (229, 101, lin(ACC[1])), (243, 106, lin(ACC[1]))):
    dyn_e[int(ey), int(ex)] = c
pale[126, 198] = 0.78; pale[126, 199] = 0.78; pale[127, 198] = 0.78   # the eye catches fog light

# --- grazers ("hoods"): a dark cap above a glowing belly on three stilts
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
                dyn_e[py, px] = lin(LAMP[1])
            if ch == 'O':
                dyn_e[py, px] = lin(LAMP[2]) * 1.2
            if ch == 'e':
                body[py, px] = True; pale[py, px] = 0.9
for (gx_, flip) in ((100, False), (117, True), (205, False), (222, True), (244, False)):
    stamp(HOOD, gx_, 154, flip)
    lamps.append((gx_ + 3.5, 157.0, 11.0, lin(ACC[3]), 1.0, 'down'))

# --- the player: a small soft amphibian with a paddle tail and a throat lantern
PL = ["........sss..",
      ".......sKKKs.",
      "ss....sKKKeK.",
      "KKssssKKKKKK.",
      "sKKKKKKKKKoo.",
      "..KKKKKKKoOOo",
      "..KK..KK.oOOo",
      ".KK..KK...oo."]
PX, PY = 58, 87
stamp(PL, PX, PY)
SAC = (PX + 11.0, PY + 6.0)
lamps.append((SAC[0], SAC[1], 54.0, np.array([1.0, 0.86, 0.64], np.float32), 1.9, 'hero'))

# ------------------------------------------------------------------ lamps
lit_h = np.zeros((H, W, 3), np.float32)       # hero lamp: shows true colour
lit_a = np.zeros((H, W, 3), np.float32)       # accent light: monochrome
halo = np.zeros((H, W, 3), np.float32)
g3 = lum(alb3)[..., None]; g4 = lum(alb4)[..., None]
for (lx, ly, rad, rgb, strength, kind) in lamps:
    vis, d, ux, uy = lamp_vis(lx, ly, rad, solid, steps=48)
    fall = np.clip(1 - d / rad, 0, 1) ** 2
    fall = step_bands(fall, 7)
    if kind == 'down':
        fall = fall * np.clip((yy + 0.5 - ly) / 3.0 + 0.6, 0, 1)   # the cap shades everything above
    nz = 1.0 / np.sqrt(gx3 * gx3 * 4 + gy3 * gy3 * 4 + 1)
    lam3 = np.clip((-gx3 * 2 * ux - gy3 * 2 * uy) * nz * 0.8 + nz * 0.8, 0.25, 1.25)
    on3 = (layer == 3)
    ax_ = xx + snx * (sdepth + 1.2); ay_ = yy + sny * (sdepth + 1.2)
    v4 = sample(vis * fall, ax_, ay_) * np.exp(-(sdepth - 1) * 0.9) * (sdepth > 0) * (sdepth <= 3)
    lam4 = np.clip(snx * sample(ux, ax_, ay_) + sny * sample(uy, ax_, ay_), 0.0, 1) * 0.8 + 0.2
    if kind == 'hero':
        lit_h += (on3 * vis * fall * lam3 * strength)[..., None] * alb3 * rgb
        lit_h += (solid * v4 * lam4 * strength)[..., None] * alb4 * rgb
        hf = step_bands(np.clip(1 - d / (rad * 0.5), 0, 1) ** 2, 5)
        halo += (hf * 0.05 * vis)[..., None] * rgb
    else:
        lit_a += (on3 * vis * fall * lam3 * strength)[..., None] * g3 * 2.6 * rgb
        lit_a += (solid * v4 * lam4 * strength)[..., None] * g4 * 1.6 * rgb
# emitter spill (stand-in for the engine's baked cascade GI of static glow): accent only, no albedo hue
e_blur = blur(emis, 2.0) * 4.0
surf = ((layer == 3) | (solid & (sdepth <= 2)))[..., None]
lit_a += e_blur * surf * np.where((layer == 3)[..., None], g3 * 2.2, g4 * 1.4)
col = col + lit_h + lit_a + halo + emis
cls = np.where(lum(lit_h) > 0.004, 1, cls)
cls = np.where(lum(lit_a) > np.maximum(0.004, lum(lit_h)), 2, cls)

# ------------------------------------------------------------------ composite creatures
col = np.where(thin[..., None], col * 0.30, col)
bcol = fog.sample(np.where(pale > 0, pale, 0.0))
cb = body & ~erode(body)
bnx, bny = normals(body, 1.2)
facing = np.clip(bnx * (LX - xx) / tdn + bny * (LY - yy) / tdn, 0, 1)
behind_c = sample(lum(col), xx + bnx * 2.0, yy + bny * 2.0)
crim = cb & (facing > 0.6) & (pale == 0) & (xx > 180) & (xx < 262) & (behind_c < 0.02)
bcol = np.where(crim[..., None], fogc(0.26), bcol)
dsac = np.sqrt((xx + 0.5 - SAC[0]) ** 2 + (yy + 0.5 - SAC[1]) ** 2)
bcol = np.where(skin[..., None], lin(STONE[0]) * np.where(dsac < 7, 1.6, 0.9)[..., None], bcol)
col = np.where(body[..., None], bcol, col)
cls = np.where(body, 0, cls)
cls = np.where(skin, 1, cls)
col = col + dyn_e
all_e = emis + dyn_e

col = np.where(L5[..., None], fogc(0.0), col)
cls = np.where(L5, 0, cls)

# ------------------------------------------------------------------ water (low tide: the sump only)
wd = np.clip(yy - WATER_Y, 0, 30)
wob = np.rint(np.sin(yy * 2.3 + 0.7) * 2.2).astype(int)
mir_y = np.clip(2 * WATER_Y - 1 - yy - (yy - WATER_Y) * 3.0, 0, H - 1).astype(int)   # squashed mirror
mir_x = np.clip(xx.astype(int) + wob, 0, W - 1)
refl = col[mir_y, mir_x]
wcol = col * np.array([0.22, 0.36, 0.36], np.float32) + refl * 0.34 * np.exp(-wd / 5.0)[..., None]
# a stretched, rippled mirror of the bright fog standing above the sump
far_ref = sample(f, xx + wob + 12, 136 - (yy - WATER_Y) * 6.0)
glints = (hash2(np.floor((xx + wob * 2) / 4), yy, 17) > 0.45) & (wd >= 2) & (wd <= 5)
wcol = wcol * 0.55 + fog.sample(np.clip(far_ref - 0.15, 0, 1)) * (0.9 * glints * np.exp(-(wd - 2) / 2.5))[..., None]
surf_line = sump & (yy == WATER_Y)
sky_ref = fog.sample(sample(f, xx, np.full((H, W), 118.0)) * 0.95 + sample(beam, xx, np.full((H, W), 164.0)) * 0.25)
wcol = np.where(surf_line[..., None], sky_ref, wcol)
wcol = np.where((sump & (yy == WATER_Y + 1))[..., None], col * 0.16, wcol)
col = np.where(sump[..., None], wcol, col)

# drips and the gate leak: weather
drip = np.zeros((H, W), bool)
for (dx0, y0, y1, sd, th) in ((170, 37, 166, 1, 0.30), (171, 37, 166, 2, 0.60), (204, 37, 84, 3, 0.78), (238, 37, 70, 4, 0.78), (148, 37, 110, 5, 0.82)):
    drip |= rect(dx0, y0, dx0 + 1, y1) & (hash2(xx, np.floor(yy / 2), sd) > th)
drip &= ~solid & ~body & ~L5
col = np.where(drip[..., None], col * 0.6 + fogc(0.80) * 0.6, col)
splash = (ring(170.5, 166.5, 4.0, 1.2) & (yy < 166) & (hash2(xx, yy, 9) > 0.35)) & ~solid
col = np.where(splash[..., None], fogc(0.72), col)
# motes in the shaft
mote = (hash2(xx, yy, 123) > 0.9965) & (beam > 0.5) & ~solid & ~body & (layer != 4)
col = np.where(mote[..., None], fogc(0.85), col)

# ------------------------------------------------------------------ bloom (emitters only) and grade
bloom = blur(all_e, 1.0) * 0.34 + blur(all_e, 3.2) * 0.20
bloom = np.where(L5[..., None], 0, bloom)
bloom = np.where(body[..., None], bloom * 0.12, bloom)
col = col + bloom
cls = np.where((lum(all_e) > 0) | ((lum(bloom) > 0.012) & ~body), 3, cls)
col = col / (1.0 + 0.12 * lum(col)[..., None])

MAT = BRICK + VERD + STONE + RUST
rgb8, idx = quantise_classes(col, PALETTE, cls, {
    0: FOG,
    1: FOG[:6] + MAT + LAMP[:1],
    2: FOG + ACC[:3],
    3: FOG + ACC + LAMP + BRICK,
}, dead=0.36)
save(rgb8, 'key1', OUT)
print('key1 saved')
stats(idx, PALETTE, {'black': FOG[:3], 'fog dark': FOG[3:6], 'fog light': FOG[6:], 'accent': ACC, 'lamp': LAMP,
                     'material': MAT})
print('  static emissive px', int((lum(emis) > 0).sum()), ' dynamic emissive px', int((lum(dyn_e) > 0).sum()), ' foreground %.1f%%' % (100.0 * L5.mean()))
print('  fog steps 8-9: %.1f%%' % (100.0 * np.isin(idx, [8, 9]).mean()))
