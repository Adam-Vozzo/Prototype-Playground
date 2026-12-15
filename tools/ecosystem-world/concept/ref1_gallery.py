"""ref-1-gallery-lowtide: a tidal sluice gallery at low tide (middle row, the dry rule).

Painted the way the engine has to. The stages below are the engine's stages, and every
other reference frame follows the same order with the same eblib calls:

  1  geometry      play-plane solids, back-wall openings, the machine, foreground
  2  G-buffer      albedo and height for brick, ashlar, iron, pipe; the tide chart
  3  flora         seam-glow, rivet-buttons, bead-strings (emitter groups)
  4  actors        player, studs, floats, one lintel
  5  light         baked ambient, baked grate shaft, baked food pools, gut lamps, one
                   marched organ lamp, water light off the line, hue ownership
  6  far halls     flat value steps
  7  solids        section cut with cut line and rim; actors by the dry rule
  8  water         in-scatter, mirror, the wet rule
  9  grade         emitter halo, tonemap, palette snap, exact-colour writes, the tide line

Run: python3 ref1_gallery.py [--crops DIR] [--lights-off]
"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from eblib import *          # noqa: E402,F401,F403

NAME = 'ref-1-gallery-lowtide'
LIGHTS_OFF = '--lights-off' in sys.argv      # rubric check 6: food and lamps zeroed

YS = 140        # sill pool surface at low tide: the tide line
YHW = 50        # high-water row of this room: the crust
BED = 165
CEIL = 15
PIER = 50       # face of the left pier
LIP = 120       # lower edge of the raised gate leaf
GLOW = 1.0      # the player's organ, full

# =========================================================================
# 1. GEOMETRY (play-plane solids sit on the 5 px tile grid, 2 tiles thick or more)
# =========================================================================
solid = Y < CEIL
SLOT0, SLOT1, SLOPE = 230, 300, -0.04
solid &= ~rect(SLOT0, 0, SLOT1, CEIL)                  # grate slot: the shaft
solid |= X < PIER
tunnel = rect(0, 80, PIER, 100)                        # the culvert, seen in section
solid &= ~tunnel
solid |= rect(PIER, 100, 70, 110)                      # sill at the culvert mouth
solid |= rect(305, 0, 320, 105)                        # right wall above the exit
solid |= (Y >= BED) & (X >= PIER)
solid |= rect(PIER, 135, 90, 180)                      # quay: dry at low tide
solid |= rect(90, 150, 105, 180)                       # its drowned step
solid |= rect(225, 160, 240, 180)                      # pier footing
occ = solid.astype(np.float64)
WATER_X0 = 90                                          # the pool starts at the quay face

# back wall openings
bay = rect(125, 30, 225, BED)                          # the gate bay
ARCH = (271, 31, 62, BED + 1)                          # cx, half, spring, base
arch_r = arch(*ARCH)                                   # open arch onto the long hall
opening = bay | arch_r
pier_l = rect(110, 15, 125, BED)
pier_r = rect(225, 15, 240, BED)
lintel_st = rect(110, 15, 240, 30)
ring_st = arch(ARCH[0], ARCH[1] + 5, ARCH[2], ARCH[3]) & ~arch_r
stonework = (pier_l | pier_r | lintel_st | ring_st) & ~opening

# the machine (L2): one colossal sluice gate, raised. Guides down both jambs, a ribbed leaf
# hung in them, a rack up its middle to the lifting gear on the lintel.
guides = rect(125, 30, 130, BED) | rect(220, 30, 225, BED)
plate = rect(130, 30, 220, LIP)
rack = rect(172, 30, 178, LIP - 5)
teeth = rect(178, 30, 180, LIP - 5) & ((YI % 4) < 2)
gearbox = rect(155, 18, 197, 30)
wheel_m = handwheel(176, 27, 11.5, spokes=4, rot=0.4, rim=2.5, hub=2.5, spoke=0.9)
machine = plate | guides | gearbox | wheel_m

# far halls: the long hall's arcade redrawn smaller toward a vanishing point on the tide line
VX, VY = 252, YS


def arcade(u, v):
    """Wall mask of the long hall: round arches wider than ours, 124 px apart."""
    k = np.round((u - ARCH[0]) / 124.0)
    return ~arch(ARCH[0] + 124 * k, 40, ARCH[2], ARCH[3], x=u, y=v)


is_far = opening & ~machine
wallish = ~opening                                      # L1: brick and stonework

# foreground (L5): a hand-wheel in flat ink, touching the frame edge, clear of every animal
fg = handwheel(320, 174, 28, spokes=4, rot=-0.5, rim=4, hub=6, spoke=1.6)

# =========================================================================
# 2. G-BUFFER: ALBEDO, HEIGHT, THE TIDE CHART
# =========================================================================
alb, hmap, J = brick_wall()
st_alb, st_h, JS = ashlar(bw=15, bh=10)
alb = np.where(stonework[..., None], st_alb, alb)
hmap = np.where(stonework, st_h, hmap)
joints = {k: np.where(stonework, JS[k], J[k]) for k in ('mortar', 'bed', 'perp')}

# verdigris pipe: out of the pier, along the wall, down to an outfall over the quay
pipe_h = rect(PIER, 65, 105, 70)
pipe_v = rect(100, 65, 105, 118)
flange = rect(76, 63, 79, 72) | rect(98, 115, 107, 118)
alb, hmap = verdigris_pipe(alb, hmap, pipe_h, 'h')
alb, hmap = verdigris_pipe(alb, hmap, pipe_v & ~pipe_h, 'v')
alb = np.where(flange[..., None], lin('#4fae8c'), alb)
hmap = np.where(flange, 2.6, hmap)
pipe = pipe_h | pipe_v | flange

alb = tide_stain(alb, wallish & ~pipe, YHW, YS)
rings = mineral_rings((74, 97, 118)) & wallish & ~pipe
alb = np.where(rings[..., None], alb * 1.45 + 0.012, alb)
wet = wet_band(YS) & (wallish | guides)
alb = np.where(wet[..., None], alb * 0.68, alb)

# the gate: frame, two stiffeners, the rack, plate seams, rivet rows
IRON = lin('#59656b')
frame = plate & ~rect(134, 0, 216, LIP - 5)
stiff = plate & (rect(134, 58, 216, 62) | rect(134, 88, 216, 92))
seams = plate & ((XI == 152) | (XI == 198)) & ~stiff & ~frame
raised = frame | stiff | rack | teeth
galb = np.zeros((H, W, 3)) + IRON * 0.85
galb = np.where(raised[..., None], IRON * 2.2, galb)
galb = np.where(seams[..., None], IRON * 0.4, galb)
ghm = np.where(raised, 2.4, 1.0) + np.where(seams, -0.8, 0)
galb = np.where((plate & (Y > YHW))[..., None], galb * np.array([0.72, 0.9, 0.8]), galb)    # the stain on flat-graded iron is one step, not a ramp
alb = np.where(plate[..., None], galb, alb)
hmap = np.where(plate, ghm, hmap)
alb = np.where(guides[..., None], IRON * 1.5, alb)
hmap = np.where(guides, 2.2, hmap)
alb = np.where(gearbox[..., None], IRON * 1.3, alb)
hmap = np.where(gearbox, 2.0, hmap)
alb = np.where(wheel_m[..., None], IRON * 2.6, alb)
hmap = np.where(wheel_m, 3.0, hmap)

rivet_v = empty()                                        # down both frames and the rack's flank
for xv in (131, 217, 169):
    rivet_v |= rivets_along(xv, 34, xv, LIP - 8)
rivet_h = empty()                                        # along both edges of each stiffener
for yv in (55, 64, 85, 94):
    rivet_h |= rivets_along(137, yv, 214, yv)
rivet_b = rivets_along(137, LIP - 4, 214, LIP - 4)       # along the bottom frame
rivet_h &= ~rect(165, 0, 184, H) & ~dilate(rivet_v, 2)
rivet_b &= ~rect(171, 0, 181, H)
rivet = (rivet_v | rivet_h | rivet_b) & plate
alb = np.where(rivet[..., None], IRON * 2.0, alb)
hmap = np.where(rivet, 3.2, hmap)

# limescale crust at the high-water row, across wall and machine
crust = crust_line(YHW) & (wallish | plate | guides) & ~pipe
alb = np.where(crust[..., None], lin('#d6d8c0'), alb)
hmap = np.where(crust, 2.5, hmap)

# enamel staff gauge on the left gate pier: ticks only
gauge, gtick = gauge_board(114, 52, 120, 160)
alb = np.where(gauge[..., None], lin('#d9dccb') * 0.45, alb)      # enamel, stained
alb = np.where(gtick[..., None], lin('#20262a'), alb)
hmap = np.where(gauge, 2.4, hmap)

# =========================================================================
# 3. FLORA: light is food
# =========================================================================
below_hw = Y > YHW + 4

# seam-glow: beads in the brick joints under the pipe outfall, where the wall is always wet
d_l = ((X - 86) / 22.0) ** 2 + ((Y - 124) / 13.0) ** 2
zone_l = blob(86, 124, 22, 13, 62) & rect(PIER, 111, 110, 135)
bite_l = disc(70, 128, 6)
seam_l = seam_glow(joints, zone_l & below_hw & wallish & ~pipe & ~solid, np.clip(1.3 - d_l, 0.25, 1.0), 51, bite_l)
seam, seam_hi, bud = seam_l['seam'], seam_l['bright'], seam_l['bud']

# rivet-buttons on the gate. The growth climbs each upright from the lip, a different height
# on each, spreads along a ledge only next to an upright, and stops well short of the crust.
# Whole panels stay bare; grazed discs are dark.
def climb_on(xc, top, half):
    """Chance that a rivet head near the upright at xc is colonised, below row `top`."""
    return np.exp(-((X - xc) / half) ** 2) * np.clip((Y - top) / 10.0, 0, 1)


lipn = fbm(X / 9.0, Y * 0, 66)                            # 1D: where the lip is colonised
dens = np.maximum.reduce([climb_on(132, 82, 11.0), climb_on(170, 60, 10.0), climb_on(218, 74, 10.0)])
dens = np.where(rivet_b, np.clip((lipn - 0.34) * 6.0, 0, 1), dens)
dens = np.clip(1.15 * dens, 0, 1) * below_hw
bite_g = disc(133, 97, 7) | disc(170, 76, 7) | disc(197, 116, 8)
rb = rivet_buttons(rivet, dens, 55, bite_g)
button, bloom, hot = rb['button'], rb['bloom'] & plate, rb['hot']
old_btn = button & (hash01(XI // 2 * 2 + 1, YI // 2 * 2 + 1, 59) < 0.36) & ~dilate(bloom)    # spent heads: one step dimmer
# in the heart of a colony the growth leaves the heads and beads the seam beside them
rowmask = empty()
for yv in (56, 65, 86, 95):
    rowmask |= (YI == yv)
colmask = (XI == 132) | (XI == 218) | (XI == 170)
rib_seam = plate & ~dilate(button | bloom, 1) & ~bite_g & (dens > 0.5) & ~rect(171, 0, 181, H) & (
    (rowmask & ((XI % 2) == 0) & (hash01(XI // 5, YI, 61) < 0.7))
    | (colmask & ((YI % 2) == 1) & (hash01(XI, YI // 5, 62) < 0.7)))
lip = plate & (YI == LIP - 1) & ((XI % 2) == 0) & (lipn > 0.45) & (hash01(XI // 3, 9, 57) > 0.3) & ~bite_g

# bead-strings: a curtain from the gate lip, eaten short over each float; two from the outfall
FLOAT_X = (147, 196, 266)
specs = []
for i, x in enumerate(range(134, 218, 3)):
    r = hash01(x, 7, 71)
    if r < 0.30 or lipn[0, x] < 0.36:
        continue
    n = int(6 + 13 * hash01(x, 8, 72) ** 0.8)
    near = min(abs(x - fx) for fx in FLOAT_X)
    if near < 9:
        n = min(n, 4 + near // 2)
    specs.append((x, LIP, n, i, 0.7))
specs += [(101, 118, 9, 2, 0.5), (104, 118, 14, 5, 0.6)]
bs = bead_strings(specs, solid)
thread, bead, bead_hot = bs['thread'] & (Y < YS), bs['bead'] & (Y < YS), bs['hot'] & (Y < YS)

# =========================================================================
# 4. ACTORS
# =========================================================================
pl = player(58, 99)
PLX, PLY = pl['lamp']

lt = lintel(hip_l=(246, 77), hip_r=(288, 71), foot_l=(247, BED), foot_r=(291, BED),
            knee_l=(242, 118), knee_r=(294, 113), drop=0.6, sway=-3.0)
floats = [floater(FLOAT_X[2], YS), floater(FLOAT_X[1], YS, -1), floater(FLOAT_X[0], YS)]
studs = [stud(133, 97, 'open'), stud(169, 76, 'open'), stud(198, 115, 'open'), stud(160, 44, 'shut'),
         stud(209, 38, 'shut'), stud(81, 134, 'side')]
grazers = floats + studs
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

# 5c. baked food light, one pool per emitter group; grazer guts are small lamps of the same family
g_gate = pool(button | bloom | lip | rib_seam | (bead & rect(126, LIP - 2, 226, YS)), 72, occ, n=56, seed=1, gain=0.74, wob=0.006, soften=7.0)
g_gate = g_gate * dilate(bay, 2)                          # the leaf is recessed: its light stays inside the bay
g_left = pool(seam | bud | (bead & (X < 126)), 20, occ, n=24, seed=3, gain=1.15, wob=0.012)
food_I = np.maximum(np.maximum(g_gate, g_left), gut_lamps(floats))

# 5d. the player's lamp: analytic, marched; the pier cuts it on the left, the sill underneath
amber_I = organ_lamp(PLX, PLY, GLOW, occ)

if LIGHTS_OFF:
    food_I, amber_I = food_I * 0, amber_I * 0

# 5e. light off the water: S(x) is the light arriving at the line per column
S = surface_row(YS, [(sh_on, 2, 0.95), (food_I, 4, 0.9), (amber_I, 3, 0.7)])
caus_I = caustics(S, YS, reach=20, seed=9)

k_layer = np.where(machine, 1.5, 1.0) * ~is_far
jamb = dilate(pier_l | pier_r | lintel_st, 3) & plate     # contact shadow where the leaf sits behind the piers
k_layer = np.where(jamb, k_layer * 0.45, k_layer)

rel_amber = relief(hmap, PLX, PLY, 0.8)
rel_food = relief(hmap, 176, 150, 1.1, lo=0.3, hi=2.3)
rel_sh = relief(hmap, X - SLOPE * 200, Y - 200, 0.7)

# R15: every light stops at the line. Nothing lands on the wall behind the sheet: what shows
# through the water is the ambient floor (the water's own light, the shaft's included, is the wet rule's)
under = (Y > YS) & (X >= WATER_X0)
scene, owner = light_families(alb, [
    (dry_light(sh_wall * 1.2 * k_layer * rel_sh, under), STONE, SAT['grate'], FAMILY_CAP['grate']),
    (dry_light(food_I * k_layer * rel_food, under), FOOD, SAT['food'], FAMILY_CAP['food']),
    (dry_light(amber_I * 3.0 * k_layer * rel_amber, under), AMBER, SAT['amber'], FAMILY_CAP['amber']),
], ambient=amb_map * k_layer)
scene = scene * (1 + 1.3 * caus_I)[..., None]            # water light: a gain on the light that is already there
air_light = air_field([(sh_b * 1.2, STONE), (food_I, FOOD), (amber_I * 3.0, AMBER)]) * ~under[..., None]

# =========================================================================
# 6. FAR HALLS: flat steps. Pale where the long hall has its own grates, ink behind the gate
# =========================================================================
far_col, far_step = far_halls(opening, arcade, VX, VY, lit=arch_r, crust_y=YHW)
scene = np.where(is_far[..., None], far_col, scene)

# =========================================================================
# 7. PLAY-PLANE SOLIDS: section cut; actors by the dry rule
# =========================================================================
# pipes run on inside the masonry: drawn as an engineer's hidden lines, dashed
hidden = dashes(0, 64, PIER - 2, 64) | dashes(0, 70, PIER - 2, 70) | dashes(20, 0, 20, 64) | dashes(26, 0, 26, 64)
hidden |= dashes(172, 0, 172, CEIL) | dashes(179, 0, 179, CEIL)          # the rack runs on up through the crown
hidden |= dashes(20, 100, 20, 160) | dashes(26, 100, 26, 154)            # a drain falls from the culvert floor...
hidden |= dashes(26, 154, 90, 154) | dashes(20, 160, 90, 160)            # ...and out through the quay, under the line
solid_col, sdepth = section_cut(solid, air_light, hidden=hidden)
img = np.where(solid[..., None], solid_col, scene)

bars = grate(SLOT0, SLOT1, 0, CEIL, pitch=7, bar=2, cross=(0.45,))
img = np.where(bars[..., None], lin('K0'), img)

img = ink_actor(img, lt, sh_on, ldir=(0.6, -0.8), rim='S4')
for s in studs:
    img = paint_stud(img, s, scene)

# =========================================================================
# 8. WATER: the wet rule, in the sill pool
# =========================================================================
steps, murk_s, murk_t = wet_layers(is_far, machine, far_step)    # the layers behind the water
img, wi = wet_water(img, under, YS, BED - YS, S, solid, sdepth, steps=steps, murk=(murk_s, murk_t), shaft01=sh_on,
                    food_lev=np.zeros((H, W), int), actors=actor)    # a 25 px column: the sheet (tau 0). R15: no
                                                                     # emitter stands in this water, so no food shows in it
wband = wi['band']

hulls = np.any([f['hull'] for f in floats], axis=0)
drip_tips = [lt['tips'][1], lt['tips'][4]]
drips = empty()
for (tx, ty), gap in zip(drip_tips, (4, 9)):
    drips |= rect(tx, ty + gap, tx + 1, ty + gap + 2)
rings_w = ripple_rings([x for x, _ in lt['feet']] + [t[0] for t in bs['tips'] if t[1] >= YS - 1], YS, 4)
rings_w |= ripple_rings([t[0] for t in drip_tips], YS, 2)
drips |= rect(160, 130, 161, 132) | rect(209, 125, 210, 127)        # the lip still drips
rings_w |= ripple_rings([160], YS, 2)

# dust in the shaft, specks in the lit water: a dark volume only reads if something hangs in it
motes = (hash01(XI, YI, 301) > 0.9975) & (sh_on > 0) & arch_r & (Y < YS - 14) & ~actor & ~dilate(lt['thin'])
specks = (hash01(XI, YI, 302) > 0.992) & under & (wband >= 2) & ~(solid | actor) & (Y > YS + 3)

img = np.where(fg[..., None], lin('K0'), img)            # foreground last

# =========================================================================
# 9. EMITTERS, HALO, GRADE
# =========================================================================
emis = flora_emission(np.zeros((H, W, 3)), dim=seam | bloom | lip | rib_seam, mid=button | bead, hot=bud | hot | bead_hot)
emis = actor_emission(emis, grazers, pl)
emis = np.where(fg[..., None], 0, emis)
img = img + halo(emis, (solid & (sdepth >= 1)) | fg | lt['body'] | pl['body'], under=under)

img = tonemap(img, 1.0)
lut_id = under.astype(int)
flat_m = is_far | machine | under                       # far halls, the machine and the water are flat steps
out, names = grade(img, lut_id, [LUT_DRY, LUT_WET], under=under, flat=flat_m)

# exact-colour pixels, written after the grade
nf = ~fg
put_flora(out, names, thread=thread, dim=seam | bloom | lip | rib_seam | (button & old_btn), keep=nf,
          mid=(seam_hi | (button & ~old_btn) | bead), hot=bud | (hot & ~old_btn) | bead_hot)
tide_line(out, names, YS, X[0] >= WATER_X0, S, bodies=lt['body'] | hulls | fg, rings=rings_w)
put(out, names, motes & nf, 'S3')
put(out, names, drips & nf, 'S5')
put(out, names, specks & nf, 'W5')
put_grazers(out, names, floats, studs, keep=nf)
put_hunter(out, names, lt, keep=nf)
put_player(out, names, pl, dark=blur(lstar(out), 1.0) < 24)

if __name__ == '__main__':
    name = NAME + ('-lightsoff' if LIGHTS_OFF else '')
    if LIGHTS_OFF:
        d = sys.argv[sys.argv.index('--crops') + 1] if '--crops' in sys.argv else '.'
        os.makedirs(d, exist_ok=True)
        crop(out, os.path.join(d, name + '.png'), 0, 0, W, H, 4)
        grey(out, os.path.join(d, name + '-grey.png'), 4)
        sys.exit(0)
    save(out, name)
    report(out, names, name)
    rubric(out, names, 'low', ys=YS, water=under, bodies=lt['body'] | hulls | fg | solid, title=name)
    if '--crops' in sys.argv:
        d = sys.argv[sys.argv.index('--crops') + 1]
        os.makedirs(d, exist_ok=True)
        crop(out, os.path.join(d, 'r1-left.png'), 0, 40, 130, 150, 8)
        crop(out, os.path.join(d, 'r1-right.png'), 200, 20, 320, 180, 8)
        crop(out, os.path.join(d, 'r1-mid.png'), 110, 10, 240, 180, 8)
        grey(out, os.path.join(d, 'r1-grey.png'), 3)
