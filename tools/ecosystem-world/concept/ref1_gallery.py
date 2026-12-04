"""ref-1-gallery-lowtide: a tidal sluice gallery at low tide (middle row, the dry rule).

Painted the way the engine has to. The stages below are the engine's stages:

  1  geometry      play-plane solids, back-wall openings, the machine, far halls, foreground
  2  G-buffer      albedo and height for brick, ashlar, iron, pipe; the tide chart
  3  flora         seam-glow, rivet-buttons, bead-strings (emitter groups)
  4  actors        player, studs, floats, one lintel
  5  light         baked ambient, baked grate shaft, baked food pools, one marched lamp,
                   water light off the line, hue ownership
  6  far halls     flat value steps
  7  solids        section cut with cut line and rim
  8  water         in-scatter, mirror, the tide line
  9  grade         emitter halo, tonemap, palette snap, exact-colour writes

Run: python3 ref1_gallery.py [--crops DIR]
"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from eblib import *          # noqa: E402,F401,F403

NAME = 'ref-1-gallery-lowtide'

YS = 140        # sill pool surface at low tide: the tide line
YHW = 50        # high-water row of this room: the crust
BED = 165
CEIL = 15
PIER = 50       # face of the left pier
LIP = 118       # lower edge of the raised gate leaf

# light colours (linear). Each has one material answer: see the families list in stage 5.
AMBIENT = np.array([0.55, 0.78, 0.95]) * 0.13
STONE = np.array([0.80, 0.93, 0.86])       # cold grate light
FOOD = np.array([0.22, 1.00, 0.50])        # ebblight on surfaces
AMBER = np.array([1.00, 0.56, 0.22])       # the player's organ

# =========================================================================
# 1. GEOMETRY
# =========================================================================
solid = Y < CEIL
SLOT0, SLOT1, SLOPE = 228, 300, -0.04
solid &= ~rect(SLOT0, 0, SLOT1, CEIL)                  # grate slot: the shaft
solid |= X < PIER
tunnel = rect(0, 80, PIER, 100)                        # the culvert, seen in section
solid &= ~tunnel
solid |= rect(PIER, 100, 67, 105)                      # sill at the culvert mouth
solid |= rect(305, 0, 320, 105)                        # right wall above the exit
solid |= (Y >= BED) & (X >= PIER)
solid |= rect(PIER, 135, 92, 180)                      # quay: dry at low tide
solid |= rect(92, 152, 104, 180)                       # its drowned step
solid |= rect(226, 160, 242, 180)                      # pier footing
occ = solid.astype(np.float64)

# back wall openings
bay = rect(126, 28, 226, BED)                          # the gate bay
ARCH = (271, 31, 62, BED + 1)                          # cx, half, spring, base
arch_r = arch(*ARCH)                                   # open arch onto the long hall
opening = bay | arch_r
pier_l = rect(112, 15, 126, BED)
pier_r = rect(226, 15, 240, BED)
lintel_st = rect(112, 15, 240, 28)
ring_st = arch(ARCH[0], ARCH[1] + 5, ARCH[2], ARCH[3]) & ~arch_r
stonework = (pier_l | pier_r | lintel_st | ring_st) & ~opening

# the machine: one colossal sluice gate, raised
plate = rect(126, 28, 226, LIP)
gearbox = rect(158, 17, 194, 28)
gate = plate
under_gate = bay & (Y >= LIP)

# far halls: the arcade redrawn smaller toward a vanishing point on the tide line
VX, VY = 252, YS
FAR_S = (0.62, 0.38, 0.23, 0.14)
LAYER_VOID, LAYER_FD, LAYER_FC, LAYER_FB, LAYER_FA, LAYER_MACH, LAYER_WALL = range(7)


FAR_HALF = 40      # the long hall's own arches are wider than the one we look through


def far_hall(s):
    """Wall mask and room coordinates of the far hall at scale s."""
    u, v = far_coords(VX, VY, s)
    k = np.round((u - ARCH[0]) / 124.0)
    op = arch(ARCH[0] + 124 * k, FAR_HALF, ARCH[2], ARCH[3], x=u, y=v)
    return ~op, u, v


far = [far_hall(s) for s in FAR_S]
layer = np.full((H, W), LAYER_WALL)
layer[opening] = LAYER_VOID
for (wall_f, _, _), lid in zip(reversed(far), (LAYER_FD, LAYER_FC, LAYER_FB, LAYER_FA)):
    layer[opening & wall_f] = lid
layer[gate | gearbox] = LAYER_MACH
is_far = opening & (layer <= LAYER_FA)

# foreground: flat ink, touches a frame edge, hides animals
wheel_c = (319, 176)
wr = np.hypot(X - wheel_c[0], Y - wheel_c[1])
spoke = (np.abs((X - wheel_c[0]) - (Y - wheel_c[1])) < 1.5) | (np.abs((X - wheel_c[0]) + (Y - wheel_c[1])) < 1.5)
fg = ((wr < 24) & (wr > 20)) | ((wr < 21) & spoke) | (wr < 5)

# =========================================================================
# 2. G-BUFFER: ALBEDO, HEIGHT, THE TIDE CHART
# =========================================================================
alb, hmap, J = brick_wall()
st_alb, st_h, JS = ashlar(bw=14, bh=10)
alb = np.where(stonework[..., None], st_alb, alb)
hmap = np.where(stonework, st_h, hmap)
joints = {k: np.where(stonework, JS[k], J[k]) for k in ('mortar', 'bed', 'perp')}

# verdigris pipe: out of the pier, along the wall, down to an outfall over the quay
pipe_h = rect(PIER, 66, 104, 71)
pipe_v = rect(99, 66, 104, 120)
flange = rect(76, 64, 79, 73) | rect(97, 116, 106, 119)
alb, hmap = verdigris_pipe(alb, hmap, pipe_h, 'h')
alb, hmap = verdigris_pipe(alb, hmap, pipe_v & ~pipe_h, 'v')
alb = np.where(flange[..., None], lin('#4fae8c'), alb)
hmap = np.where(flange, 2.6, hmap)
pipe = pipe_h | pipe_v | flange

wallish = layer == LAYER_WALL
alb = tide_stain(alb, wallish & ~pipe, YHW, YS)
rings = mineral_rings((74, 97, 118)) & wallish & ~pipe
alb = np.where(rings[..., None], alb * 1.45 + 0.012, alb)
wet = wet_band(YS) & wallish
alb = np.where(wet[..., None], alb * 0.68, alb)

# the gate leaf: side and bottom frame, three ribs, two plate seams, rivet rows
IRON = lin('#59656b')
frame = plate & ~rect(131, 0, 221, LIP - 5)
ribs = plate & ((np.abs(X - 151) < 2) | (np.abs(X - 176) < 2.5) | (np.abs(X - 201) < 2))
seams = plate & ((YI == 58) | (YI == 88)) & ~ribs & ~frame
galb = np.zeros((H, W, 3)) + IRON
galb = np.where((ribs | frame)[..., None], IRON * 1.9, galb)
galb = np.where(seams[..., None], IRON * 0.4, galb)
ghm = np.where(ribs | frame, 2.4, 1.0) + np.where(seams, -0.8, 0)
galb = tide_stain(galb, plate, YHW, LIP, tint=(0.8, 1.0, 0.9), dark=0.25, green=1.0)
alb = np.where(gate[..., None], galb, alb)
alb = np.where(gearbox[..., None], IRON * 1.5, alb)
hmap = np.where(gate, ghm, hmap)
hmap = np.where(gearbox, 2.0, hmap)

rivet_b = rivets_along(133, LIP - 3, 220, LIP - 3)        # along the bottom frame
rivet_v = empty()                                        # up both flanks of every rib and the side frames
for xv in (128, 222, 147, 154, 172, 179, 197, 204):
    rivet_v |= rivets_along(xv, 34, xv, LIP - 6)
rivet_h = empty()                                        # along both sides of the plate seams
for yv in (55, 60, 85, 90):
    rivet_h |= rivets_along(135, yv, 220, yv)
rivet_h &= ~ribs & ~dilate(rivet_v, 2)
rivet = (rivet_b | rivet_v | rivet_h) & plate
alb = np.where(rivet[..., None], IRON * 2.0, alb)
hmap = np.where(rivet, 3.2, hmap)

# limescale crust at the high-water row, across wall and machine
crust = crust_line(YHW) & (wallish | (layer == LAYER_MACH)) & ~pipe
alb = np.where(crust[..., None], lin('#d6d8c0'), alb)
hmap = np.where(crust, 2.5, hmap)

# enamel staff gauge on the left gate pier: ticks only
gauge, gtick = gauge_board(116, 52, 122, 160)
alb = np.where(gauge[..., None], lin('#d9dccb') * 0.45, alb)      # enamel, stained
alb = np.where(gtick[..., None], lin('#20262a'), alb)
hmap = np.where(gauge, 2.4, hmap)

# =========================================================================
# 3. FLORA: light is food
# =========================================================================
below_hw = Y > YHW + 4

# seam-glow: beads in the brick joints over the quay
d_l = ((X - 84) / 24.0) ** 2 + ((Y - 124) / 15.0) ** 2
zone_l = blob(84, 124, 24, 15, 62) & rect(PIER, 106, 112, 135)
bite = disc(69, 127, 6)
seam_l = seam_glow(joints, zone_l & below_hw & wallish & ~pipe & ~solid, np.clip(1.3 - d_l, 0.25, 1.0), 51, bite)
seam, seam_hi, bud = seam_l['seam'], seam_l['bright'], seam_l['bud']

# rivet-buttons on the gate: beads climb each rivet row from the lip, a different height on
# every row, and run along the lower seam. Nothing grows above the crust.
h_row = 12 + 58 * hash01(XI // 6, 0, 77) ** 1.3
dens_v = np.where(LIP - Y < h_row, 0.88, np.where(LIP - Y < h_row + 12, 0.25, 0.0))
dens_h = np.where(fbm(X / 12.0, Y * 0, 64) > 0.47, 0.85, 0.08) * np.where(Y > 80, 1.0, 0.25)
dens = np.where(rivet_v, dens_v, np.where(rivet_h, dens_h, 0.7)) * below_hw
bite_g = disc(207, 100, 9) | disc(149, 80, 7)
rb = rivet_buttons(rivet, dens, 55, bite_g)
button, bloom, hot = rb['button'], rb['bloom'] & plate, rb['hot']
old_btn = button & (hash01(XI // 2 * 2 + 1, YI // 2 * 2 + 1, 59) < 0.3) & ~dilate(bloom)    # spent heads: one step dimmer
lip = plate & (YI == LIP - 1) & ((XI % 2) == 0) & (hash01(XI // 6, 9, 57) > 0.45)

# bead-strings: a curtain from the gate lip, two from the pipe outfall
specs = []
for i, x in enumerate(range(130, 225, 4)):
    r = hash01(x, 7, 71)
    if r < 0.22:
        continue
    specs.append((x + int(r * 3) - 1, LIP, int(5 + 17 * hash01(x, 8, 72) ** 0.8), i, 0.7))
specs += [(100, 119, 9, 2, 0.5), (103, 119, 14, 5, 0.6)]
bs = bead_strings(specs, solid)
thread, bead, bead_hot = bs['thread'], bs['bead'], bs['hot']
thread &= Y < YS
bead &= Y < YS
bead_hot &= Y < YS

# =========================================================================
# 4. ACTORS
# =========================================================================
pl = player(58, 99)
PLX, PLY = pl['lamp']

lt = lintel(hip_l=(238, 75), hip_r=(281, 69), foot_l=(241, 160), foot_r=(289, BED),
            knee_l=(233, 116), knee_r=(290, 114), drop=0.6, sway=-3.0)
floats = [floater(263, YS), floater(214, YS, -1), floater(187, YS), floater(142, YS)]
studs = [stud(176, 103, 'open'), stud(200, 111, 'open'), stud(154, 97, 'open'), stud(213, 74, 'shut'),
         stud(141, 66, 'shut'), stud(81, 134, 'side')]
actor = lt['body'].copy()
for f in floats:
    actor |= f['body']

# =========================================================================
# 5. LIGHT
# =========================================================================
# 5a. baked ambient: a little more near the water and the long hall, less in the crown
amb_map = 0.50 + 0.55 * np.exp(-((Y - YS) / 30.0) ** 2) + 0.30 * np.exp(-(((X - 271) / 46.0) ** 2))
amb_map = np.clip(amb_map, 0, 1.3)

# 5b. baked grate shaft: three flat steps, dimming down the wall
sh = shaft(SLOT0, SLOT1, 0, SLOPE, occ, soft=2.5)
sh_fall = sh * np.clip(0.92 - Y / 230.0, 0, 1)
sh_b = bands(sh_fall, (0.12, 0.46, 0.74), (0.45, 0.72, 1.0), edge=0.05)
sh_on = bands(sh, (0.5,), (1.0,), edge=0.0)              # is the shaft here at all
lt_shadow = shift(lt['body'].astype(float), -3, 3)     # one offset read: the animal's shadow on the wall
sh_wall = sh_b * (1 - 0.5 * lt_shadow)

# 5c. baked food light, one pool per emitter group
g_gate = pool(button | bloom | lip | (bead & rect(126, LIP - 2, 226, YS)), 34, occ, n=44, seed=1, gain=1.6, wob=0.012, soften=3.5)
g_left = pool(seam | bud | (bead & (X < 126)), 20, occ, n=24, seed=3, gain=1.15, wob=0.012)
food_I = np.maximum(g_gate, g_left)

# 5d. the player's lamp: analytic, marched
amber_I = lamp(PLX, PLY, 56, occ, seed=5, wob=0.04, cuts=HERO_CUTS, vals=HERO_VALS)

# 5e. light off the water: S(x) is the light arriving at the line per column
S = surface_row(YS, [(sh_on, 2, 0.95), (food_I, 4, 0.6), (amber_I, 3, 0.7)])
S2d = np.tile(S[None, :], (H, 1))
caus_I = caustics(S, YS, reach=20, seed=9)

k_layer = np.select([layer == LAYER_WALL, layer == LAYER_MACH], [1.0, 1.1], 0.0)
jamb = dilate(pier_l | pier_r | lintel_st, 3) & gate      # contact shadow where the leaf sits behind the piers
k_layer = np.where(jamb, k_layer * 0.45, k_layer)

rel_amber = relief(hmap, PLX, PLY, 0.8)
rel_food = relief(hmap, 176, 150, 0.6)
rel_sh = relief(hmap, X - SLOPE * 200, Y - 200, 0.7)

# family: (intensity map, light colour, saturation kept by the material)
ambient = desat(alb, 0.25) * AMBIENT * (amb_map * k_layer)[..., None]
fams = [
    (sh_wall * 1.2 * k_layer * rel_sh, STONE, 0.20),
    (food_I * k_layer * rel_food, FOOD * 1.25, 0.0),
    (amber_I * 3.0 * k_layer * rel_amber, AMBER, 1.0),
]
scene, owner = own([desat(alb, sat) * col * I[..., None] for I, col, sat in fams], floor=ambient)
scene = scene * (1 + 1.3 * caus_I)[..., None]            # water light: a gain on the light that is already there

# what a neutral surface in the air would receive (ambient excluded): used for rims
air_light, _ = own([np.ones((H, W, 3)) * col * I[..., None] for I, col in (
    (sh_b * 1.2, STONE), (food_I, FOOD * 1.25), (amber_I * 3.0, AMBER))])

# =========================================================================
# 6. FAR HALLS: flat steps. Pale where the long hall has its own grates, ink behind the gate
# =========================================================================
FAR_IDS = (LAYER_FA, LAYER_FB, LAYER_FC, LAYER_FD)
FAR_LIT = ('S1', 'S2', 'S3', 'S4')
FAR_DARK = ('K1', 'K2', 'K2', 'K3')
far_col = np.where(arch_r[..., None], lin('S5'), lin('K3'))        # beyond the last hall: haze
for (wall_f, u, v), lid, lit_, dk in zip(far, FAR_IDS, FAR_LIT, FAR_DARK):
    m = layer == lid
    c = np.where(arch_r[..., None], lin(lit_), lin(dk))
    cr = crust_line(YHW, x=u, y=v)                         # the crust crosses the far layers too
    c = np.where(cr[..., None], c * 1.45 + 0.003, c)
    far_col = np.where(m[..., None], c, far_col)
scene = np.where(is_far[..., None], far_col, scene)

# =========================================================================
# 7. PLAY-PLANE SOLIDS: section cut
# =========================================================================
solid_col, sdepth = section_cut(solid, air_light)
# the pipe runs on inside the pier: drawn as an engineer's hidden line, dashed
hidden = solid & (X < PIER - 1) & ((YI == 65) | (YI == 71)) & ((XI % 7) < 4)
solid_col = np.where(hidden[..., None], lin('K2'), solid_col)
img = np.where(solid[..., None], solid_col, scene)

# grate bars across the slot
bars = (rect(SLOT0, 10, SLOT1, CEIL) & (((XI - SLOT0) % 6) < 2)) | rect(SLOT0, 9, SLOT1, 11)
img = np.where(bars[..., None], lin('K0'), img)

# actors in the dry rule: ink bodies, one rim from the light's side
img = ink_actor(img, lt, sh_on, ldir=(0.6, -0.8), rim='S4')
for s in studs:                                         # a boss on the plate: lit edge, shaded edge
    img = np.where(s['body'][..., None], np.maximum(scene * 0.5, lin('K1')), img)
    img = np.where(s['rim'][..., None], np.maximum(scene * 2.4, lin('K3')), img)
    img = np.where(s['leg'][..., None], np.maximum(scene * 0.2, lin('K0')), img)

# the player: warm ink that never goes fully black. Its outline shows wherever the backdrop is dark.
backdrop = blur(lum(img), 1.5)
img = np.where(pl['body'][..., None], lin('B1') * 0.6, img)
img = np.where(((pl['rim'] | pl['gill']) & (backdrop < 0.03))[..., None], lin('B3'), img)
img = np.where(pl['eye'][..., None], lin('B5'), img)

# =========================================================================
# 8. WATER: the wet rule, in the sill pool
# =========================================================================
under = (Y > YS) & (X >= 92)
depth = np.clip(Y - YS, 0, None)
wcol, wband = water_ramp(water_light(S, YS, sh_on))
# food light entering the water turns it verdigris instead of blue
fw = bands(food_I * np.exp(-depth / 16.0), (0.10, 0.28, 0.55), (1, 2, 3), thr=RIPPLE, edge=0.05)
for lv, c in zip((1, 2, 3), ('V1', 'V2', 'V3')):
    wcol = np.where(((fw >= lv) & (wband < lv + 1))[..., None], lin(c), wcol)
murk = np.select([layer == LAYER_WALL, layer == LAYER_MACH], [0.72, 0.8], 1.0)
wet_scene = img * (1 - murk[..., None]) * np.array([0.5, 0.85, 0.9]) + wcol * murk[..., None]
sil = solid | actor
bed_top = solid & ~shift(solid, 0, 1, True) & under
wet_scene = np.where(solid[..., None], lin('K0'), wet_scene)
wet_scene = np.where((solid & (sdepth == 0))[..., None], np.maximum(wcol * 0.45, lin('K1')), wet_scene)
wet_scene = np.where(bed_top[..., None], np.maximum(wcol * 0.85, lin('W2')), wet_scene)
wet_scene = np.where(actor[..., None], lin('K1'), wet_scene)
# the mirror: only bright things leave a streak, and the streak keeps their colour
mir, mw = mirror_rows(img_emit := img + 0.0, YS, depth=18, squash=2.0)
mw = mw * (~sil) * (lum(mir) > 0.05)
wet_scene = np.where((mw > 0.25)[..., None], mir * 0.62, wet_scene)
img = np.where(under[..., None], wet_scene, img)

# the tide line: one row of light, broken only where a body stands in it
line = (YI == YS) & (X >= 92)
hulls = np.any([f['hull'] for f in floats], axis=0)
linepx = line & ~(lt['body'] | hulls)
underline = (YI == YS + 1) & (X >= 92) & ~sil
drip_tips = [lt['tips'][1], lt['tips'][4]]
drips = empty()
for (tx, ty), gap in zip(drip_tips, (4, 9)):
    drips |= rect(tx, ty + gap, tx + 1, ty + gap + 2)
rings_w = ripple_rings([x for x, _ in lt['feet']] + [t[0] for t in bs['tips'] if t[1] >= YS - 1], YS, 4) & line
rings_w |= ripple_rings([t[0] for t in drip_tips], YS, 2) & line

# dust in the shaft, specks in the lit water: a dark volume only reads if something hangs in it
motes = (hash01(XI, YI, 301) > 0.9975) & (sh_on > 0) & arch_r & (Y < YS - 14) & ~actor & ~dilate(lt['thin'])
specks = (hash01(XI, YI, 302) > 0.992) & under & (wband >= 2) & ~sil

# foreground last
img = np.where(fg[..., None], lin('K0'), img)

# =========================================================================
# 9. EMITTERS, HALO, GRADE
# =========================================================================
E1, E2, E3, E4 = lin('E1'), lin('E2'), lin('E3'), lin('E4')
emis = np.zeros((H, W, 3))
emis = np.where((seam | bloom | lip)[..., None], E1 * 0.6, emis)
emis = np.where(bud[..., None], E2 * 0.8, emis)
emis = np.where(button[..., None], E2, emis)
emis = np.where(bead[..., None], E2, emis)
emis = np.where(bead_hot[..., None], E3, emis)
for a in studs + floats:
    emis = np.where((a['organ'] | a['core'])[..., None], E4, emis)
emis = np.where((pl['organ'] | pl['core'])[..., None], lin('O1') * 1.5, emis)
emis = np.where(fg[..., None], 0, emis)
img = img + halo(emis, (solid & (sdepth >= 1)) | fg | lt['body'] | pl['body'])

img = tonemap(img, 1.0)
lut_id = under.astype(int)
out, names = grade(img, lut_id, [LUT_DRY, LUT_WET], under=under, dz=0.44)
flat, fnames = grade(img, lut_id, [LUT_DRY, LUT_WET], under=under, dz=0.5)
flat_m = ((is_far | gate) & ~under) | under             # far halls, the leaf and the water are flat steps
out[flat_m] = flat[flat_m]
names[flat_m] = fnames[flat_m]

# exact-colour pixels, written after the grade
nf = ~fg
put(out, names, thread & nf, 'V3')
put(out, names, (seam | bloom | lip) & nf, 'E1')
put(out, names, seam_hi & nf, 'E2')
put(out, names, bud & nf, 'E3')
put(out, names, button & nf, 'E2')
put(out, names, button & old_btn & nf, 'E1')
put(out, names, hot & ~old_btn & nf, 'E3')
put(out, names, bead & nf, 'E2')
put(out, names, bead_hot & nf, 'E3')
put(out, names, linepx & nf, 'W5')
put(out, names, linepx & (S2d > 0.40) & nf, 'T1')
put(out, names, (linepx & (S2d > 0.95) | rings_w & linepx) & nf, 'T2')
put(out, names, underline & nf, 'W1')
put(out, names, motes & nf, 'S3')
put(out, names, drips & nf, 'S5')
put(out, names, specks & nf, 'W5')
for f in floats:
    put(out, names, f['body'] & nf, 'K1')
    put(out, names, f['rim'] & nf, 'V3')
    put(out, names, f['organ'] & nf, 'E3')
    put(out, names, f['core'] & nf, 'E4')
for s in studs:
    put(out, names, s['organ'], 'E3')
    put(out, names, s['core'], 'E4')
put(out, names, lt['pits_dim'] & nf, 'C1')
put(out, names, lt['pits'] & nf, 'C2')
put(out, names, pl['organ'], 'O1')
put(out, names, pl['core'], 'O2')

if __name__ == '__main__':
    save(out, NAME)
    report(out, names, NAME)
    if '--crops' in sys.argv:
        d = sys.argv[sys.argv.index('--crops') + 1]
        os.makedirs(d, exist_ok=True)
        crop(out, os.path.join(d, 'r1-left.png'), 0, 40, 130, 150, 8)
        crop(out, os.path.join(d, 'r1-right.png'), 200, 20, 320, 180, 8)
        crop(out, os.path.join(d, 'r1-mid.png'), 110, 30, 240, 180, 8)
        grey(out, os.path.join(d, 'r1-grey.png'), 3)
