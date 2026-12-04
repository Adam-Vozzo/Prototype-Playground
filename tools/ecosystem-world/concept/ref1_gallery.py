"""ref-1-gallery-lowtide: a tidal sluice gallery at low tide (middle row, dry rule).

Painted the way the engine has to: G-buffer layers from geometry and noise, baked ambient,
baked grate shaft, baked food-light pools, one marched lamp, hue ownership, water pass,
emitter halo, palette snap. Run: python3 ref1_gallery.py
"""
import os
import sys
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from eblib import *          # noqa: E402
import creatures as cr       # noqa: E402

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'docs', 'ecosystem-world', 'refs',
                   'ref-1-gallery-lowtide')

YS = 140        # sill pool surface at low tide
YHW = 50        # high-water row of this room: the crust
BED = 165
CEIL = 15

AMBIENT = np.array([0.55, 0.78, 0.95]) * 0.125
STONE = np.array([0.78, 0.92, 0.86])       # cold grate light
FOOD = np.array([0.22, 1.00, 0.45])        # ebblight on surfaces
AMBER = np.array([1.00, 0.50, 0.17])       # the player's organ
AQUA = np.array([0.30, 0.85, 1.00])        # light off the water

# =========================================================================
# 1. GEOMETRY
# =========================================================================
solid = np.zeros((H, W), bool)
solid |= Y < CEIL
SLOT0, SLOT1 = 238, 284
slot = rect(SLOT0, 0, SLOT1, CEIL)
solid &= ~slot
solid |= X < 70
# the culvert: a drift through the pier, seen in section
tunnel = rect(0, 77, 70, 100)
solid &= ~tunnel
solid |= rect(70, 100, 77, 103)                        # sill lip at the mouth
solid |= rect(306, 0, 320, 108)
solid |= (Y >= BED) & (X >= 70)
solid |= rect(70, 152, 98, 180)                        # block under the culvert
solid |= rect(240, 161, 246, 180) | rect(300, 161, 320, 180)   # arch footings
occ = solid.astype(np.float64)

# back wall openings
bay = rect(126, 30, 226, BED)                          # the gate bay
arch_r = arch(273, 31, 60, BED + 1)                    # open arch onto the cross-gallery
opening = bay | arch_r
pier_l = rect(112, 15, 126, BED)
pier_r = rect(226, 15, 242, BED)
lintel = rect(112, 15, 242, 30)
stonework = (pier_l | pier_r | lintel) & ~opening

# the machine: one colossal sluice gate, half raised
plate = rect(126, 38, 226, 128)
stem = rect(174, 30, 178, 38)
gearbox = rect(160, 17, 192, 30)
gate = plate | stem
under_gate = bay & (Y >= 128)

# far halls: this room's own arch, redrawn smaller toward a vanishing point on the line
VX, VY = 273, YS


def far_arch(s, half=31, spring=60, base=BED + 1):
    u = VX + (X - VX) / s
    v = VY + (Y - VY) / s
    op = ((np.abs(u - VX) < half) & (v >= spring) & (v < base)) | ((np.hypot(u - VX, v - spring) < half) & (v < spring))
    return ~op, v


far_a, va = far_arch(0.56)
far_b, vb = far_arch(0.31)
far_c, vc = far_arch(0.16)
LAYER_VOID, LAYER_FC, LAYER_FB, LAYER_FA, LAYER_MACH, LAYER_WALL = 0, 1, 2, 3, 4, 5
layer = np.full((H, W), LAYER_WALL)
layer[arch_r] = LAYER_VOID
layer[arch_r & far_c] = LAYER_FC
layer[arch_r & far_b] = LAYER_FB
layer[arch_r & far_a] = LAYER_FA
is_far = arch_r.copy()
layer[bay] = LAYER_VOID
layer[bay & gate] = LAYER_MACH
layer[gearbox] = LAYER_MACH

# foreground: flat ink, touches a frame edge, hides animals
fg = np.zeros((H, W), bool)
wheel_c = (319, 174)
wr = np.hypot(X - wheel_c[0], Y - wheel_c[1])
spoke = (np.abs((X - wheel_c[0]) - (Y - wheel_c[1])) < 1.5) | (np.abs((X - wheel_c[0]) + (Y - wheel_c[1])) < 1.5)
fg |= ((wr < 23) & (wr > 19)) | ((wr < 20) & spoke) | (wr < 5)
fg |= rect(0, 174, 40, 180) | rect(16, 167, 27, 180) | rect(13, 165, 30, 168)

# =========================================================================
# 2. ALBEDO, RELIEF, STRATA
# =========================================================================
mortar, bh, bed_j, perp_j, bcol, brow = bricks()
brick_c = lin('#8a4a36')
brick_c2 = lin('#a8623f')
alb = np.where((bh > 0.72)[..., None], brick_c2, brick_c) * (0.80 + 0.40 * bh)[..., None]
alb = np.where(mortar[..., None], alb * 0.5, alb)
hmap = np.where(mortar, 0.0, 1.0)

# ashlar stonework: piers and lintel. Blocks 14 x 10, paler than brick
blk_row = YI // 10
blk_j = ((YI % 10) == 0) | (((XI + (blk_row % 2) * 7) % 14) == 0)
stone_c = lin('#8f8f80')
st = stone_c * (0.85 + 0.3 * hash01((XI + (blk_row % 2) * 7) // 14, blk_row, 5))[..., None]
st = np.where(blk_j[..., None], st * 0.45, st)
alb = np.where(stonework[..., None], st, alb)
hmap = np.where(stonework, np.where(blk_j, 0.3, 1.5), hmap)

# verdigris pipe band on the left strip, with one flange
pipe = (rect(70, 86, 112, 91) | rect(92, 84, 96, 93)) & ~solid
alb = np.where(pipe[..., None], lin('#3f9a7c') * np.where(YI == 86, 1.5, np.where(YI >= 89, 0.5, 1.0))[..., None], alb)
hmap = np.where(pipe, 2.0, hmap)

# the tide chart: below the crust the wall is stained, greener and darker toward low water
wallish = (layer == LAYER_WALL)
tz = np.clip((Y - YHW) / (YS - YHW), 0, 1)
stain = (1.0 - 0.34 * tz)[..., None] * (np.ones(3) * (1 - tz[..., None] * 0.5) + np.array([0.6, 0.95, 0.78]) * tz[..., None] * 0.5)
alb = np.where((wallish & (Y > YHW))[..., None], alb * stain, alb)
ring_px = np.zeros((H, W), bool)
for yr, sd in ((74, 31), (97, 32), (118, 33)):          # older, fainter mineral rings
    sag = np.round(1.0 * np.sin(X / 19.0 + sd))
    ring_px |= (YI == yr + sag) & (hash01(XI // 5, sd, 34) > 0.5)
alb = np.where((ring_px & wallish)[..., None], alb * 1.45 + 0.012, alb)
wet = (Y >= YS - 16) & (Y < YS) & wallish                 # wet band above a falling line
alb = np.where(wet[..., None], alb * 0.66, alb)

# iron gate: a framed plate with three ribs, a hub and its screw stem
iron_c = lin('#5a666c')
gn = fbm(X / 13.0, Y / 8.0, 41)
galb = iron_c * (0.92 + 0.16 * (gn > 0.5))[..., None]
rust = (fbm(X / 9.0, Y / 16.0, 43) > 0.64)
galb = np.where(rust[..., None], lin('#7c4c32') * 0.9, galb)
frame = plate & ~rect(131, 43, 221, 123)
ribs = plate & ((np.abs(X - 151) < 2) | (np.abs(X - 176) < 2.5) | (np.abs(X - 201) < 2))
hub_ring = ring(176, 72, 8, 11) & plate
hub = disc(176, 72, 8)
seams = plate & ((YI == 98) | (YI == 60)) & ~ribs & ~frame
galb = np.where((ribs | frame | hub_ring)[..., None], galb * 1.9, galb)
galb = np.where(hub[..., None], galb * 0.7, galb)
galb = np.where(seams[..., None], galb * 0.4, galb)
ghm = np.where(ribs | frame | hub_ring, 2.4, 1.0) + np.where(seams, -0.8, 0) + np.where(hub, 0.6, 0)
gate_tz = np.clip((Y - YHW) / (128 - YHW), 0, 1)
galb = np.where((Y > YHW)[..., None], galb * (1 - 0.28 * gate_tz)[..., None] * np.array([0.8, 1.0, 0.9]), galb)
box_alb = iron_c * 1.5 * np.ones((H, W, 1))
alb = np.where(gate[..., None], galb, alb)
alb = np.where(gearbox[..., None], box_alb, alb)
hmap = np.where(gate, ghm, hmap)
hmap = np.where(gearbox, 2.0, hmap)

# rivets: 2 x 2 heads at 6 px pitch along the frame and both sides of each rib
rivet = np.zeros((H, W), bool)
for x in range(129, 224, 6):
    rivet |= rect(x, 40, x + 2, 42) | rect(x, 124, x + 2, 126)
for y in range(46, 122, 6):
    for xv in (128, 222, 148, 153, 173, 178, 198, 203):
        rivet |= rect(xv, y, xv + 2, y + 2)
rivet &= plate & ~hub & ~hub_ring
alb = np.where(rivet[..., None], iron_c * 1.9, alb)
hmap = np.where(rivet, 3.2, hmap)

# limescale crust at the high-water row, on every layer: one clean broken line, no runs
rag = np.round(0.9 * vnoise(X / 9.0, Y * 0, 21))
crust = (YI == YHW + rag) & (hash01(XI // 3, 3, 20) > 0.16)
crust |= (YI == YHW + rag + 1) & (hash01(XI // 4, 4, 20) > 0.62)
crust_all = crust & ((layer == LAYER_WALL) | (layer == LAYER_MACH))
alb = np.where(crust_all[..., None], lin('#d6d8c0'), alb)
hmap = np.where(crust_all, 2.5, hmap)

# enamel staff gauge on the left guide pier: ticks only, no numerals
gauge = rect(117, 52, 122, 160)
gt = gauge & ((YI % 5) == 2) & ((XI >= 119) | ((YI % 10) == 2))
alb = np.where(gauge[..., None], lin('#d9dccb'), alb)
alb = np.where(gt[..., None], lin('#20262a'), alb)
hmap = np.where(gauge, 2.4, hmap)

# =========================================================================
# 3. FOOD: seam-glow in the joints, rivet-buttons, bead-strings
# =========================================================================
below = (Y > YHW + 4)


def patch(cx, cy, rx, ry, seed, thr=0.5):
    d = ((X - cx) / rx) ** 2 + ((Y - cy) / ry) ** 2
    return (fbm(X / 11.0, Y / 9.0, seed) + 0.55 * (1 - d)) > thr + 0.42


# seam-glow follows the bond: lit runs of joint, broken by a hash, thickened into buds.
# Density rises toward the water: growth is thickest where the wall was last wet.
joint = np.where(stonework, blk_j, mortar)
horiz = np.where(stonework, (YI % 10) == 0, bed_j)
run_h = hash01(XI // 4, YI, 51)
run_v = hash01(XI, YI // 3, 52)
wetness = np.clip((Y - 84) / 50.0, 0, 1)
seam_zone = (patch(234, 112, 13, 30, 61) & pier_r) | (patch(96, 126, 22, 18, 62) & rect(70, 100, 112, BED)) | (
    patch(119, 140, 9, 20, 67) & pier_l)
seam = joint & (wallish | stonework) & seam_zone & below & ~pipe & ~gauge & ~solid
seam &= np.where(horiz, run_h < 0.25 + 0.6 * wetness, run_v < 0.2 + 0.55 * wetness)
budseed = seam & horiz & (hash01(XI // 2, YI, 53) > 0.80)
bud = (budseed | shift(budseed, 0, -1)) & ~solid & ~pipe & ~gauge
bite = disc(232, 96, 6) | disc(90, 122, 7)                 # grazed: the joints are dark again
seam &= ~bite
bud &= ~bite

# rivet-buttons: lit rivet heads on the gate, thick at the lip, thinning upward
climb = np.clip(1 - (126 - Y) / 62.0, 0, 1) ** 1.3
gz = (hash01(XI // 2 * 2 + 1, YI // 2 * 2 + 1, 55) < climb * (0.55 + 0.8 * fbm(X / 26.0, Y / 30.0, 64)))
bite_g = disc(205, 104, 12) | disc(150, 86, 8)
button = rivet & gz & ~bite_g
big = button & (hash01(XI // 6, YI // 6, 56) > 0.8) & (Y > 96)
button_big = dilate(big) & plate & ~hub
gate_seam = seams & (YI == 98) & (hash01(XI // 5, 9, 57) > 0.45) & ~bite_g

# bead-strings: threads with beads. They hang at ebb and float up at flood.
thread = np.zeros((H, W), bool)
bead = np.zeros((H, W), bool)
bead_hot = np.zeros((H, W), bool)


def string(x, y0, n, seed, sway=0.0):
    for i in range(n):
        xx = int(round(x + sway * np.sin(i / 4.0 + seed)))
        yy = y0 + i
        if not (0 <= yy < H):
            continue
        thread[yy, xx] = True
        if i > 1 and (i + seed) % 4 == 0:
            bead[yy, xx] = True
        if i == n - 1:
            bead[yy, xx] = True
            bead_hot[yy, xx] = True


for i, x in enumerate(range(131, 224, 5)):
    r = hash01(x, 7, 71)
    if r < 0.16:
        continue
    string(x + int(r * 3) - 1, 128, int(5 + 7 * hash01(x, 8, 72)), i, 0.6)
for i, (x, n) in enumerate(((80, 10), (86, 15), (101, 12), (107, 17))):
    string(x, 91, n, i + 3, 0.7)
thread &= ~solid
bead &= ~solid

# =========================================================================
# 4. ACTORS
# =========================================================================
pl = cr.player(55, 99)
PLX, PLY = pl['lamp']

dv = cr.davit(hub=(274, 86), elbow=(252, 60), head=(249, 92), tip=(247, 112),
              feet=((259, BED), (287, BED)), knees=((254, 124), (291, 121)), tail=(293, 96), post=(270, 58))
floats = [cr.floater(246, YS), cr.floater(207, YS, -1), cr.floater(191, YS), cr.floater(148, YS)]
studs = [cr.stud(176, 111, 'open'), cr.stud(201, 119, 'open'), cr.stud(151, 104, 'open'), cr.stud(234, 122, 'open'),
         cr.stud(214, 88, 'shut'), cr.stud(140, 64, 'shut')]

actor = np.zeros((H, W), bool)
for a in [dv] + floats:
    actor |= a['body']

# =========================================================================
# 5. LIGHT
# =========================================================================
# 5a. baked ambient map: brighter near the water and the cross-gallery, dimmer in the crown
amb_map = 0.50 + 0.55 * np.exp(-((Y - YS) / 30.0) ** 2) + 0.30 * np.exp(-(((X - 273) / 46.0) ** 2))
amb_map = np.clip(amb_map, 0, 1.3)

# 5b. baked grate shaft
SLOPE = 0.08
sh = shaft(SLOT0, SLOT1, 2, SLOPE, occ, soft=2.5)
sh *= np.clip(1.12 - (Y - CEIL) / 260.0, 0, 1)
sh_b = bands(sh, (0.25, 0.7), (0.5, 1.0), edge=0.08)
dv_shadow = shift(dv['body'].astype(float), 4, 3)        # one offset read: the animal's shadow on the wall
sh_wall = sh_b * (1 - 0.45 * dv_shadow)

# 5c. baked food light, one pool per emitter group
g_gate = pool(button | button_big | (bead & rect(126, 120, 226, 142)), 40, occ, n=14, seed=1, gain=2.0)
g_pier = pool((seam | bud) & (X > 200), 26, occ, n=10, seed=2, gain=1.5)
g_left = pool(((seam | bud) & (X < 130)) | (bead & (X < 126)), 27, occ, n=12, seed=3, gain=1.4)
food_I = np.maximum.reduce([g_gate, g_pier, g_left])

# 5d. the player's lamp: analytic, marched
amber_I = lamp(PLX, PLY, 60, occ, seed=5, wob=0.04)

# 5e. light off the water: S(x) is the light arriving at the line per column
def row(a, y, r):
    return blur(np.tile(a[y][None, :], (H, 1)), r)[0]


S = 0.20 + 0.95 * row(sh_b, YS - 2, 2.0) + 0.6 * row(food_I, YS - 4, 3.0) + 0.7 * row(amber_I, YS - 3, 2.0)
S = np.clip(S, 0, 1.4)
S2d = np.tile(S[None, :], (H, 1))
rise = np.clip(1 - (YS - Y) / 20.0, 0, 1) * (Y < YS)
caus = filaments(seed=9, pitch=4.0, gate=0.52) * rise * np.clip(S2d * 1.4, 0, 1)
caus_I = bands(caus, (0.3, 0.65), (0.5, 1.0), edge=0.02)

k_layer = np.select([layer == LAYER_WALL, layer == LAYER_MACH], [1.0, 0.75], 0.0)
jamb = (dilate(pier_l | pier_r | lintel, 3) & gate)       # contact shadow where the gate sits behind the piers
k_layer = np.where(jamb, k_layer * 0.45, k_layer)

rel_amber = relief(hmap, PLX, PLY, 0.8)
rel_food = relief(hmap, 176, 150, 0.6)
rel_sh = relief(hmap, X - SLOPE * 200, Y - 200, 0.7)

fams = [
    (amb_map * k_layer, AMBIENT, 0.25),
    (sh_wall * 2.3 * k_layer * rel_sh, STONE, 0.22),
    (food_I * k_layer * rel_food, FOOD * 1.25, 0.0),
    (amber_I * 3.0 * k_layer * rel_amber, AMBER, 1.0),
    (caus_I * 0.5 * k_layer, AQUA, 0.0),
]
contribs = [desat(alb, sat) * col * I[..., None] for I, col, sat in fams]
scene, owner = own(contribs)

# what a neutral surface in the air would receive, ambient excluded: used for rims
air = [np.ones((H, W, 3)) * col * I[..., None] for I, col in (
    (sh_b * 2.3, STONE), (food_I, FOOD * 1.25), (amber_I * 3.0, AMBER))]
air_light, air_owner = own(air)

# 5f. far halls: flat steps, paler with distance. Dark outside the shaft; the shaft is the
# window that shows how far the works go on.
lyr = [layer == LAYER_FA, layer == LAYER_FB, layer == LAYER_FC, (layer == LAYER_VOID) & is_far]
far_base = np.select(lyr, [0.0085, 0.013, 0.019, 0.026], 0.0)
far_gain = np.select(lyr, [0.070, 0.16, 0.33, 0.60], 0.0)
far_lum = far_base * (0.75 + 0.4 * amb_map) + far_gain * sh_b
far_col = far_lum[..., None] * STONE
# the crust crosses the far layers too, converging on the vanishing point
for fm, vv, k in ((layer == LAYER_FA, va, 1.6), (layer == LAYER_FB, vb, 1.45), (layer == LAYER_FC, vc, 1.3)):
    cl = fm & is_far & (np.abs(vv - YHW) < 1.0)
    far_col = np.where(cl[..., None], far_col * k + 0.004, far_col)
scene = np.where(is_far[..., None], far_col, scene)
# under the gate and above it: the far side of the bay. Only bead light reaches it.
scene = np.where(under_gate[..., None], np.ones(3) * 0.0035 + FOOD * (food_I * 0.010)[..., None], scene)
upper_bay = bay & ~gate & (Y < 38)
scene = np.where(upper_bay[..., None], np.ones(3) * 0.0035, scene)

# 5g. play-plane solids: ink inside, a lit rim from the air beside them, a floor line on top
stone_rim = np.array([0.36, 0.36, 0.33])
rim, sdepth = rim_gather(air_light, solid, reach=2.0, levels=(1.0, 0.3))
top_edge = solid & ~shift(solid, 0, 1, True) & (Y > 0)
floor_min = lin('S1') * 0.9
solid_col = rim * stone_rim
solid_col = np.where(top_edge[..., None], np.maximum(solid_col * 1.5, floor_min), solid_col)
hatch = solid & (sdepth >= 2) & (((XI + YI) % 7) == 0)
solid_col = np.where((solid & (sdepth >= 2))[..., None], lin('K0'), solid_col)
solid_col = np.where(hatch[..., None], lin('K1'), solid_col)
img = np.where(solid[..., None], solid_col, scene)


# 5h. actors in the dry rule: ink bodies, back-lit, one rim on the side the light comes from
def draw_actor(img, a, top=lin('S2')):
    body = a['body']
    thin = a.get('thin')
    if thin is not None:
        img = np.where(thin[..., None], img * 0.45 + lin('K1') * 0.55, img)
    img = np.where(body[..., None], lin('K1'), img)
    nx, ny = normals(body, 1.2)
    edge = body & ~erode(body)
    lit = edge & (ny < -0.55) & (sample(sh_b, X + nx * 2, Y + ny * 2 - 1) > 0.3) & (hash01(XI, YI, 91) > 0.25)
    return np.where(lit[..., None], top, img)


img = draw_actor(img, dv)
for s in studs:
    img = np.where(s['body'][..., None], lin('K1'), img)
    img = np.where(s['rim'][..., None], np.maximum(scene * 1.7, lin('K3')), img)

# the player: warm ink that never goes fully black, lit by its own sac
img = np.where(pl['body'][..., None], lin('B1') * 0.8, img)
img = np.where((pl['rim'] | pl['gill'])[..., None], lin('B3'), img)
near_sac = pl['flesh'] & (np.hypot(X - PLX, Y - PLY) < 3.0)
img = np.where(near_sac[..., None], lin('B4'), img)

# =========================================================================
# 6. WATER (the wet rule, in the sill pool)
# =========================================================================
under = (Y > YS) & ~((X < 70) & solid)
depth = np.clip(Y - YS, 0, None)
# light in the water: what comes down through the line, plus food light near it
wl = S2d * np.exp(-depth / 15.0) * 0.5 + food_I * 0.9 + sh * (Y > YS) * np.exp(-depth / 34.0) * 0.8
wl_b = bands(np.clip(wl, 0, 1), (0.07, 0.22, 0.45, 0.75), (0.25, 0.5, 0.75, 1.0), thr=RIPPLE, edge=0.05)
wcol = np.zeros((H, W, 3)) + lin('W1')
for lv, c in zip((0.25, 0.5, 0.75, 1.0), ('W2', 'W3', 'W4', 'W5')):
    wcol = np.where((wl_b >= lv - 1e-6)[..., None], lin(c), wcol)
murk = np.select([layer == LAYER_WALL, layer == LAYER_MACH, layer == LAYER_FA, layer == LAYER_FB, layer == LAYER_FC],
                 [0.60, 0.7, 0.8, 0.9, 0.95], 1.0)
wet_scene = img * (1 - murk[..., None]) * np.array([0.5, 0.85, 0.9]) + wcol * murk[..., None]
sil = solid | actor
bed_top = solid & ~shift(solid, 0, 1, True) & under
wet_scene = np.where(solid[..., None], lin('K0'), wet_scene)
wet_scene = np.where((solid & (sdepth == 0))[..., None], np.maximum(wcol * 0.45, lin('K1')), wet_scene)
wet_scene = np.where(bed_top[..., None], np.maximum(wcol * 0.85, lin('W2')), wet_scene)
wet_scene = np.where(actor[..., None], lin('K1'), wet_scene)
# mirror of the lit scene above the line: only bright things leave a streak
mir, mw = mirror_rows(img, YS, depth=20, squash=2.0)
mw = mw * (~sil) * 0.55 * (lum(mir) > 0.03)
wet_scene = wet_scene + mir * mw[..., None]
img = np.where(under[..., None], wet_scene, img)

# the tide line: one row of light. A floor everywhere, brighter where light reaches it.
line = (YI == YS) & (X >= 70)
line_cut = line & (dv['body'] | np.any([f['hull'] for f in floats], axis=0))
linepx = line & ~line_cut
underline = (YI == YS + 1) & (X >= 70) & ~sil

# foreground last
img = np.where(fg[..., None], lin('K0'), img)

# =========================================================================
# 7. EMITTERS, HALO, GRADE
# =========================================================================
E1, E2, E3, E4 = lin('E1'), lin('E2'), lin('E3'), lin('E4')
emis = np.zeros((H, W, 3))
emis = np.where((seam | gate_seam)[..., None], E1 * 0.6, emis)
emis = np.where(bud[..., None], E2 * 0.8, emis)
emis = np.where((button | button_big)[..., None], E2, emis)
emis = np.where(bead[..., None], E2, emis)
emis = np.where(bead_hot[..., None], E3, emis)
for s in studs:
    emis = np.where((s['organ'] | s['core'])[..., None], E4, emis)
for f in floats:
    emis = np.where((f['organ'] | f['core'])[..., None], E4, emis)
emis = np.where((pl['organ'] | pl['core'])[..., None], lin('O1') * 1.5, emis)
emis = np.where(fg[..., None], 0, emis)
halo = blur(emis, 1.0) * 0.30 + blur(emis, 3.0) * 0.16
halo = np.where((solid & (sdepth >= 1))[..., None], 0, halo)
halo = np.where((fg | dv['body'])[..., None], 0, halo)
img = img + halo

img = tonemap(img, 1.0)
DRY = RAMPS['K'] + RAMPS['S'] + RAMPS['B'] + RAMPS['V'] + ['W4', 'W5']
WET = RAMPS['K'] + RAMPS['W'] + RAMPS['V'][:4] + ['S1', 'S2', 'S3', 'B1', 'B2', 'B3']
out, names = grade(img, under.astype(int), [DRY, WET], under=under, dz=0.44)
flat, fnames = grade(img, under.astype(int), [DRY, WET], under=under, dz=0.5)
flat_m = (is_far | bay) & ~under
out[flat_m] = flat[flat_m]
names[flat_m] = fnames[flat_m]

# exact-colour pixels, written after the grade
put(out, names, thread & ~fg & ~under, 'V3')
put(out, names, (seam | gate_seam) & ~fg, 'E1')
put(out, names, seam & (hash01(XI // 3, YI // 2, 58) > 0.6) & ~fg, 'E2')
put(out, names, bud & ~fg, 'E3')
put(out, names, (button | button_big) & ~fg, 'E2')
put(out, names, button & shift(~button, 1, 1, True) & ~fg, 'E3')
put(out, names, bead & ~fg, 'E2')
put(out, names, bead_hot & ~fg, 'E3')
Sx = np.tile(S[None, :], (H, 1))
put(out, names, linepx & ~fg, 'W5')
put(out, names, linepx & (Sx > 0.40) & ~fg, 'T1')
put(out, names, linepx & (Sx > 0.95) & ~fg, 'T2')
put(out, names, underline & ~fg, 'W1')
for f in floats:
    put(out, names, f['body'] & ~fg, 'K1')
    put(out, names, f['rim'] & ~fg, 'V3')
    put(out, names, f['organ'] & ~fg, 'E3')
    put(out, names, f['core'] & ~fg, 'E4')
for s in studs:
    put(out, names, s['organ'], 'E3')
    put(out, names, s['core'], 'E4')
put(out, names, dv['pits_dim'] & ~fg, 'C1')
put(out, names, dv['pits'] & ~fg, 'C2')
put(out, names, pl['organ'], 'O1')
put(out, names, pl['core'], 'O2')

if __name__ == '__main__':
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    save(out, OUT)
    report(out, names, 'ref-1')
    if '--crops' in sys.argv:
        sp = os.environ.get('EB_SCRATCH', '/tmp')
        crop4(out, os.path.join(sp, 'r1-a.png'), 0, 60, 130, 150, 8)
        crop4(out, os.path.join(sp, 'r1-b.png'), 190, 40, 320, 180, 8)
