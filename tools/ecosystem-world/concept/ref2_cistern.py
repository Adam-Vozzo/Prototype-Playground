"""ref-2-cistern-hightide: a drowned lower cistern as the flood nears its top (the wet rule).

Same nine stages and the same eblib calls as ref1_gallery.py. What differs is below the
line, where four fifths of this frame are:

  - the tank light, eblib.wet_water at full strength (a 127 px column, tau 1): the far
    halls' own light as a baked scalar dying over 40 px of depth and held under the W5 cut,
    plus the skin S(x) leaves under the line, cut to the W ramp. Its two band edges fall
    on the feet of the two far colonnades.
  - the roof well's beam: one flat step on the band behind it, a wedge that narrows as it
    dies over the same 40 px; a big body shadows it per column
  - layers under water are flat steps of the water band in front of them (wet_water's
    steps): far colonnades two and one step down, the near piers ink with faint courses;
    solids, animals and the mirror as in every frame
  - every light stops at the line (RULINGS R15): the submerged colonies make no pool; each
    emitter is its own pixels plus a 1 px halo of lit water, a colony tints its own solid
    within 3 px (wet_food), and the volute keeps its drawing in K1 V1 V2 (wet_draw)
  - the line lifts over the Shutter and S(x) dims above it; rows behind the water slip

Run: python3 ref2_cistern.py [--crops DIR] [--lights-off]
"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from eblib import *          # noqa: E402,F401,F403

NAME = 'ref-2-cistern-hightide'
LIGHTS_OFF = '--lights-off' in sys.argv      # rubric check 6: food and lamps zeroed

YS = 38         # the tide line: the flood is 38 px from leaving the frame
CEIL = 15
BED = 165
LID = 40        # soffit of the near colonnade's lintel: the lid closes 2 px under the line
GLOW = 0.55     # the player's organ: on, not full
VX, VY = 236, YS            # vanishing point of the far colonnades, on the line: where the head rises

# =========================================================================
# 1. GEOMETRY (play-plane solids sit on the 5 px tile grid, 2 tiles thick or more)
# =========================================================================
WELL0, WELL1, SLOPE = 165, 205, 0.12                   # roof well: the way up to the gallery above
solid = Y < CEIL
solid &= ~rect(WELL0, 0, WELL1, CEIL)
solid |= X < 15
SLAB = (250, 35, 320, 45)                              # the walkway: the one dry route at flood
solid |= rect(*SLAB)
solid |= rect(305, 35, 320, 180)                       # right wall under the walkway
culvert = rect(305, 115, 320, 135)                     # drowned way out, right
solid &= ~culvert
solid |= Y >= BED
solid |= rect(185, 150, 215, 165)                      # stump of a pier that stood in this plane
solid |= rect(290, 135, 305, 165)                      # sill and footing under the culvert
occ = solid.astype(np.float64)
WATER_COLS = (X[0] >= 15) & (X[0] < 305)

# L1: the near colonnade. Square piers under a flat lintel; the lid wall above it.
PITCH, PIER_W = 160, 25
PIERS = [(105, 130), (265, 290)]
lid_wall = Y < LID
piers = empty()
for x0, x1 in PIERS:
    piers |= rect(x0, LID, x1, BED)
wallish = lid_wall | piers
lintel_st = rect(0, 30, W, LID)                        # dressed lintel course over the piers
stonework = piers | lintel_st

# L2: the machine. A volute pump casing on the bed with its rising main through the lid.
MCX, MCY, R0, R1 = 66, 120, 34.0, 51.0              # 91 px across: it fills its bay
A0 = np.arccos(R0 / R1)                                # the tongue of the volute
ang = np.arctan2(-(Y - MCY), MCX - X)                  # the scroll opens to the left: the main rises by the wall
turn = ((ang - A0) % (2 * np.pi)) / (2 * np.pi)
rvol = R0 + (R1 - R0) * turn
dm = np.hypot(X - MCX, Y - MCY)
casing = dm < rvol
NOZ0, NOZ1 = int(MCX - R1), int(MCX - R0)              # 15..32
nozzle = rect(NOZ0, MCY - 40, NOZ1, MCY)
riser = rect(NOZ0 + 1, CEIL, NOZ1 - 1, MCY - 40)
fl_noz = rect(NOZ0 - 3, MCY - 42, NOZ1 + 3, MCY - 38)
fl_mid = rect(NOZ0 - 2, 58, NOZ1 + 2, 61)
fl_top = rect(NOZ0 - 2, 23, NOZ1 + 2, 26)
saddles = rect(MCX - 28, 159, MCX + 30, BED)           # bed-plate
MAIN0, MAIN1 = 149, 163                                # the suction main along the bed, in from the culvert
main = rect(MCX + 20, MAIN0, 290, MAIN1)
MAIN_FL = (136, 176, 228, 262)
fl_main = empty()
for xf in MAIN_FL:
    fl_main |= rect(xf, MAIN0 - 3, xf + 4, BED)
machine = casing | nozzle | riser | fl_noz | fl_mid | fl_top | saddles | main | fl_main
mach_body = casing | nozzle

bay_a = rect(15, LID, 105, BED)
is_far = ~wallish & ~machine & (Y >= LID)


def colonnade(u, v, arched):
    """Wall mask of a row of the cistern behind ours: piers 25 px wide every 160 under a flat
    lintel (`arched`: under round arches instead, the end wall). Open under the foot of
    each pier: the floor there is water."""
    k = np.round((u - 197.5) / PITCH)
    cx = 197.5 + PITCH * k
    if arched:
        return ~arch(cx, (PITCH - PIER_W) / 2.0, 118, BED + 1, x=u, y=v) & (v < BED + 1)
    return (np.abs(u - cx) > (PITCH - PIER_W) / 2.0) & (v < BED + 1)


FAR = ((0.62, 2, False), (0.38, 1, False), (0.23, 1, True))      # scale, steps below the water band, arched
far_k = np.zeros((H, W), int)
for s, k, arched in reversed(FAR):
    u, v = far_coords(VX, VY, s)
    wall = colonnade(u, v, arched)
    if arched:
        wall |= (v >= BED + 1 - 2.0 / s) & (v < BED + 1)   # the end wall stands on its floor line
    far_k = np.where(wall, k, far_k)

# =========================================================================
# 2. G-BUFFER: ALBEDO, HEIGHT, THE TIDE CHART
# =========================================================================
alb, hmap, J = brick_wall()
st_alb, st_h, JS = ashlar(bw=15, bh=10)
alb = np.where(stonework[..., None], st_alb, alb)
hmap = np.where(stonework, st_h, hmap)
joints = {k: np.where(stonework, JS[k], J[k]) for k in ('mortar', 'bed', 'perp')}

# a 5 px copper pipe drops out of the lid and runs along the wall over the walkway
pipe_v = rect(226, CEIL, 231, 24)
pipe_h = rect(226, 19, W, 24)
flange = rect(240, 17, 243, 26) | rect(292, 17, 295, 26)
alb, hmap = verdigris_pipe(alb, hmap, pipe_h, 'h', colour='#2f7862')
alb, hmap = verdigris_pipe(alb, hmap, pipe_v & ~pipe_h, 'v', colour='#2f7862')
alb = np.where(flange[..., None], lin('#3d9478'), alb)
hmap = np.where(flange, 2.6, hmap)
pipe = pipe_h | pipe_v | flange

# the whole room is below high water: stained throughout, no crust, no wet band (rising line)
alb = tide_stain(alb, wallish & ~pipe, -40, 150)
rings = mineral_rings((20, 28)) & lid_wall & ~pipe & (Y >= CEIL)
alb = np.where(rings[..., None], alb * 1.45 + 0.012, alb)

# the machine: plate iron in flat steps
IRON = lin('#59656b')
edge_ring = casing & (dm >= rvol - 3)
cover = dm < 22
cover_ring = (dm >= 19.5) & (dm < 22)
hub = dm < 2.6
shaft_end = dm < 1.2
ribs = empty()
for kk in range(6):
    a = np.pi / 6 + kk * np.pi / 3
    along = (MCX - X) * np.cos(a) - (Y - MCY) * np.sin(a)
    across = (MCX - X) * np.sin(a) + (Y - MCY) * np.cos(a)
    ribs |= (np.abs(across) < 1.0) & (along > 22) & casing
split = casing & ~cover & (YI == MCY)
raised = edge_ring | cover_ring | hub | ribs | fl_noz | fl_mid | fl_top | fl_main | (nozzle & ((XI == NOZ0) | (XI == NOZ1 - 1)))
raised |= main & ~casing & (YI < MAIN0 + 3)                                     # the lit crown of the main
malb = np.zeros((H, W, 3)) + IRON * 0.85
malb = np.where(cover[..., None], IRON * 1.15, malb)
malb = np.where(raised[..., None], IRON * 2.2, malb)
malb = np.where((split | shaft_end)[..., None], IRON * 0.4, malb)
malb = np.where(riser[..., None], IRON * np.where((XI >= NOZ1 - 5), 1.5, np.where(XI < NOZ0 + 4, 0.6, 1.0))[..., None], malb)
malb = np.where(saddles[..., None], IRON * 1.0, malb)
malb = np.where((main & ~casing & (YI >= MAIN1 - 4))[..., None], IRON * 0.5, malb)   # its belly
mhm = np.where(raised, 2.4, 1.0) + np.where(split, -0.8, 0) + np.where(cover & ~cover_ring, 0.5, 0)
alb = np.where(machine[..., None], malb, alb)
hmap = np.where(machine, mhm, hmap)


def heads(pts):
    """2 x 2 rivet heads on even pixels (the cell rivet_buttons hashes)."""
    m = empty()
    for px, py in pts:
        px, py = int(round(px)) // 2 * 2, int(round(py)) // 2 * 2
        m |= rect(px, py, px + 2, py + 2)
    return m


riv_pts = []
a = 0.0
while a < 2 * np.pi:                                     # along the casing's edge flange
    tt = ((a - A0) % (2 * np.pi)) / (2 * np.pi)
    r = R0 + (R1 - R0) * tt - 2.0
    riv_pts.append((MCX - r * np.cos(a) - 1, MCY - r * np.sin(a) - 1))
    a += 6.0 / r
for kk in range(12):                                     # the cover's bolt circle
    a = np.pi / 12 + kk * np.pi / 6
    riv_pts.append((MCX + 15.5 * np.cos(a) - 1, MCY - 15.5 * np.sin(a) - 1))
for xv in range(MCX - 48, MCX + 44, 6):                  # both sides of the split line
    riv_pts += [(xv, MCY - 4), (xv, MCY + 2)]
for yv in range(MCY - 36, MCY - 2, 6):                   # up the nozzle
    riv_pts.append((NOZ1 - 4, yv))
for xv in range(NOZ0 - 2, NOZ1 + 2, 6):                  # the nozzle flange
    riv_pts.append((xv, MCY - 42))
for xv in range(MCX + 48, 288, 6):                       # the seam along the suction main
    riv_pts.append((xv, MAIN0 + 6))
rivet = heads(riv_pts) & (mach_body | fl_noz | (main & ~dilate(fl_main, 2))) & ~cover_ring & ~hub
alb = np.where(rivet[..., None], IRON * 2.0, alb)
hmap = np.where(rivet, 3.2, hmap)

# enamel staff gauge on the middle pier, through the line: ticks only
gauge, gtick = gauge_board(113, 19, 119, 112)
alb = np.where(gauge[..., None], lin('#d9dccb') * 0.45, alb)
alb = np.where(gtick[..., None], lin('#20262a'), alb)
hmap = np.where(gauge, 2.4, hmap)

# =========================================================================
# 3. FLORA: light is food, and down here it never dries
# =========================================================================
# rivet-buttons on the casing: thick near the bed, climbing the right flank and the nozzle;
# the crown and the upper left stay bare
dens = np.maximum.reduce([
    np.clip((Y - 114) / 22.0, 0, 1) * 0.95,
    np.exp(-((X - 103) / 9.0) ** 2) * np.clip((Y - 98) / 8.0, 0, 1),
    np.exp(-((X - 23) / 8.0) ** 2) * np.clip((Y - 76) / 10.0, 0, 1) * 0.85,
])
# along the main it comes and goes: thick by the piers' feet, a long bare run between
dens_main = np.maximum(np.clip(1.2 - np.abs(X - 128) / 22.0, 0, 1), np.clip(1.2 - np.abs(X - 262) / 26.0, 0, 1))
dens = np.where(main & ~casing & (X > MCX + 46), dens_main, dens)
dens = np.where(cover, dens * 0.55, dens)                # the cover's bolt circle is mostly bare
BITES = ((86, 138, 7), (46, 148, 8), (102, 110, 6), (250, 155, 6), (72, 163, 8), (27, 131, 7))
bite_m = np.any([disc(*b) for b in BITES], axis=0)
rb = rivet_buttons(rivet, dens, 55, bite_m)
button, bloom, hot = rb['button'], rb['bloom'] & machine, rb['hot']
old_btn = button & (hash01(XI // 2 * 2 + 1, YI // 2 * 2 + 1, 59) < 0.36) & ~dilate(bloom)
rib_seam = split & ((XI % 2) == 0) & (hash01(XI // 5, YI, 61) < 0.7) & ~dilate(button | bloom, 1) & ~bite_m & (X > MCX)
# in the heart of a colony dim beads fill the seam between the heads
ring_seam = casing & (np.round(rvol - dm) == 2) & (((XI + YI) % 2) == 0) & (dens > 0.6) & (hash01(XI // 3, YI // 3, 64) < 0.45)
rib_seam |= ring_seam & ~dilate(button | bloom, 1) & ~bite_m
rib_seam |= main & ~casing & (YI == MAIN0 + 6) & ((XI % 2) == 0) & (dens_main > 0.45) & (hash01(XI // 4, 7, 62) < 0.75) & ~dilate(
    button | bloom, 1) & ~bite_m & ~fl_main


# seam-glow in the ashlar joints at the foot of a pier: ragged, bitten, never a full grid
def pier_colony(xc, top, seed, bites=None, half=9.0, rise=22.0):
    d = np.clip((Y - top) / rise, 0, 1) * np.exp(-((X - xc) / half) ** 2)
    zone = (fbm(X / 6.0, Y / 7.0, seed) * 0.7 + d) > 0.74
    return seam_glow(joints, zone & piers & ~machine & (Y < BED - 1), np.clip(d * 1.4, 0.2, 1.0), seed, bites, bud_rate=0.5)


sg_mid = pier_colony(127, 70, 51, disc(124, 131, 5) | disc(126, 96, 4), half=4.5, rise=40.0)
sg_right = pier_colony(267, 122, 53, half=3.5, rise=16.0)
seam = (sg_mid['seam'] | sg_right['seam']) & ~gauge
seam_hi = (sg_mid['bright'] | sg_right['bright']) & ~gauge
bud = (sg_mid['bud'] | sg_right['bud']) & ~gauge

# a few beads in the lintel's joints over the pump bay, and on the riser's top flange
lid_zone = (rect(36, 30, 60, 38) | rect(76, 30, 94, 38)) & (fbm(X / 6.0, Y / 5.0, 63) > 0.40) & ~machine
sg_lid = seam_glow(joints, lid_zone, np.full((H, W), 0.55), 65, bud_rate=0.25)
fl_seam = rect(NOZ0 - 2, 26, NOZ1 + 2, 27) & ((XI % 2) == 0) & (hash01(XI // 3, 5, 67) > 0.35)

# bead-strings float upward under water, from the casing's crown; floats graze the two that reach the line
FLOAT_X = (47, 83, 171)
specs = []
for i, x in enumerate((41, 47, 58, 72, 83, 93)):
    top = int(np.argmax(casing[:, x]))
    n = int(14 + 30 * hash01(x, 8, 72))
    if min(abs(x - fx) for fx in FLOAT_X) < 3:
        n = top - (YS + 5)                               # reached the line: grazed to 4 px under it
    specs.append((x, top - 1, min(n, top - (YS + 3)), i + 1, 0.5))
bs = bead_strings(specs, solid, up=True)
thread, bead, bead_hot = bs['thread'], bs['bead'], bs['hot']

# =========================================================================
# 4. ACTORS
# =========================================================================
pl = player(262, SLAB[1] - 1, flip=True)
PLX, PLY = pl['lamp']

# the Shutter: head levelled under the line at the end of the walkway, belly through the beam,
# tail over the pump
sh = shutter([(233, 50), (222, 50), (213, 58), (210, 76), (204, 95), (189, 109), (167, 113), (147, 101), (131, 81),
              (115, 68), (99, 70), (90, 79)], slit_gain=0.6)
sbody = sh['body']
floats = [floater(FLOAT_X[0], YS), floater(FLOAT_X[1], YS, -1), floater(FLOAT_X[2], YS)]
studs = [stud(b[0], b[1], 'open') for b in BITES[:4]] + [stud(75, 160, 'open'), stud(63, 97, 'shut')]
grazers = floats + studs
hulls = np.any([f['hull'] for f in floats], axis=0)
keels = np.any([f['body'] for f in floats], axis=0)
stud_m = np.any([s['body'] for s in studs], axis=0)

# the line lifts over the big body and breaks; S(x) dims above it
has = sh['mass'].any(0)
top_of = np.where(has, np.argmax(sh['mass'], axis=0), H)
lift = np.clip(np.round(3.9 - (top_of - YS) / 8.0), 0, 3).astype(int) * WATER_COLS * (X[0] < SLAB[0])
ys_col = YS - lift
under = ((Y > ys_col[None, :]) & WATER_COLS[None, :]) | culvert
depth = np.clip(Y - ys_col[None, :], 0, None)
open_line = WATER_COLS & (X[0] < SLAB[0])               # columns where the surface is free

# rows behind the water slip 1 px (stepped at 10 Hz in the engine); solids and animals do not
slip = np.zeros(H, int)
for y in range(YS + 4, H):
    h = float(hash01(y // 2, 3, 401))
    slip[y] = 1 if h > 0.86 else (-1 if h < 0.14 else 0)


def slip_rows(a):
    out = a.copy()
    for y in np.nonzero(slip)[0]:
        out[y] = np.roll(a[y], slip[y], axis=0)
    return out


# flora on the wall and the machine slips with them
button, bloom, hot, old_btn, rib_seam, seam, seam_hi, bud, thread, bead, bead_hot = [
    slip_rows(m) for m in (button, bloom, hot, old_btn, rib_seam, seam, seam_hi, bud, thread, bead, bead_hot)]
lid_seam, lid_hi, lid_bud = sg_lid['seam'], sg_lid['bright'], sg_lid['bud']

# =========================================================================
# 5. LIGHT
# =========================================================================
# 5a. baked ambient: a little more near the line
amb_map = np.clip(0.50 + 0.55 * np.exp(-((Y - YS) / 26.0) ** 2), 0, 1.3) * np.where(under, 0.35, 1.0)

# 5b. the well: light from the gallery above, three flat steps down the lid wall
shf = shaft(WELL0, WELL1, 0, SLOPE, occ, soft=2.5)
sh_fall = shf * np.clip(1.0 - Y / 52.0, 0, 1)
sh_b = bands(sh_fall, (0.10, 0.45, 0.70), (0.22, 0.42, 0.80), edge=0.05) * (Y <= YS)
sh_on = bands(shf, (0.5,), (1.0,), edge=0.0)
beam = shaft(WELL0 - 6, WELL1 + 6, 0, SLOPE, occ, soft=28.5)       # the same shaft in the water: peaked, so it tapers

# 5c. baked food light, one pool per emitter group; guts are small lamps of the same family
em_mach = (button | bloom | rib_seam) & (X < 108)
em_main = (button | bloom | rib_seam) & (X >= 108)
# R15: every light stops at the line. A colony the flood has covered has lost its pool (its pixels
# under the line light nothing), and a pool is cut at the line: the machine's, the main's and the
# piers' colonies are all under water, so only the lintel's lights anything
g_mach = dry_pool(em_mach, 46, occ, under, n=56, seed=1, gain=0.90, wob=0.006, soften=6.0) * dilate(bay_a | casing | nozzle, 3)
g_main = dry_pool(em_main, 15, occ, under, n=40, seed=13, gain=1.5, wob=0.012)
g_mid = dry_pool(sg_mid['seam'] | sg_mid['bud'], 13, occ, under, n=28, seed=3, gain=1.0, wob=0.012)
g_right = dry_pool(sg_right['seam'] | sg_right['bud'], 12, occ, under, n=24, seed=5, gain=0.7, wob=0.012)
g_lid = pool(lid_seam | lid_bud | fl_seam, 14, occ, n=16, seed=11, gain=1.1, wob=0.012) * (Y <= YS)
food_I = np.maximum.reduce([g_mach, g_main, g_mid, g_right, g_lid, gut_lamps(floats) * (Y <= YS)])

# 5d. the player's lamp: the lid cuts it above, the walkway underneath
amber_I = organ_lamp(PLX, PLY, GLOW, occ) * (Y <= YS)

if LIGHTS_OFF:
    food_I, amber_I = food_I * 0, amber_I * 0

# 5e. the tank. Far halls have wells of their own: a baked scalar. Both it and our beam
#     die over 40 px of depth. S(x) adds a skin.
shadow = np.clip(np.cumsum(sbody, axis=0), 0, 1) * ~sbody       # water under the big body, per column
S = surface_row(YS, [(sh_on, 2, 0.95), (food_I, 4, 0.9), (amber_I, 3, 0.7)], floor=0.2)
S = tank_surface(S, BED - YS)                                     # the lit tank lights its own line (+0.30 at tau 1)
S = np.clip(S * (1 - 0.7 * column_shadow(sbody, YS)), 0, 1.4)
K_BEAM = 1.3
# the tank itself is eblib.wet_water at full strength (a 127 px column: tau 1): the far halls'
# baked light dying over 40 px, held under the W5 cut, plus the skin S(x) leaves under the
# line. Our own well adds one flat step on the band behind it, a wedge that narrows as it
# dies; the big body shadows it
beam_t = K_BEAM * beam * (1 - 0.6 * shadow) * np.exp(-depth / 40.0) * under
caus_I = caustics(S, YS, reach=20, seed=9)

k_layer = np.where(machine, 1.5, 1.0)
rel_amber = relief(hmap, PLX, PLY, 0.8)
rel_food = relief(hmap, MCX, MCY + 30, 1.1, lo=0.3, hi=2.3)
rel_sh = relief(hmap, X - SLOPE * 200, Y - 200, 0.7)

scene, owner = light_families(alb, [
    (sh_b * 1.1 * k_layer * rel_sh, STONE, SAT['grate'], FAMILY_CAP['grate']),
    (food_I * k_layer * rel_food, FOOD, SAT['food'], FAMILY_CAP['food']),
    (amber_I * 3.0 * k_layer * rel_amber, AMBER, SAT['amber'], FAMILY_CAP['amber']),
], ambient=amb_map * k_layer)
scene = scene * (1 + 1.3 * caus_I)[..., None]            # water light: a gain on the light that is already there
air_light = air_field([(sh_b * 1.1, STONE), (food_I * (Y <= YS), FOOD), (amber_I * 3.0, AMBER)])
air_light = air_light * ~under[..., None]                 # R15: where the air point is water nothing lands

# =========================================================================
# 6. FAR HALLS and 7. SOLIDS
# =========================================================================
hidden = dashes(NOZ0 + 1, 0, NOZ0 + 1, CEIL) | dashes(NOZ1 - 2, 0, NOZ1 - 2, CEIL)       # the rising main runs on up
hidden |= dashes(226, 0, 226, CEIL) | dashes(230, 0, 230, CEIL)                           # so does the copper pipe
hidden |= dashes(310, 45, 310, 112) | dashes(315, 45, 315, 112)                            # a drain down the right wall
hidden |= dashes(30, 172, 310, 172) | dashes(15, 177, 315, 177)                            # the scour main under the bed
hidden |= dashes(310, 138, 310, 172) | dashes(315, 138, 315, 177)
solid_col, sdepth = section_cut(solid, air_light, hidden=hidden)
img = np.where(solid[..., None], solid_col, scene)

# =========================================================================
# 8. WATER: the wet rule at full strength
# =========================================================================
# layers under water are flat steps of the band in front of them: far colonnades two and one
# step down, the near piers three, the machine four (wet_layers); the skin over the lid is opaque.
# Food light turns the water V1-V3 wherever it is at least as bright, with no depth term
steps, murk_s, murk_t = wet_layers(is_far, machine)
steps = np.where(is_far, far_k, steps)
actor_uw = sbody | (keels & under)
swell = np.convolve((lift > 0).astype(float), np.ones(25), 'same') > 0
free = np.tile((open_line & ~swell)[None, :], (H, 1))      # the mirror breaks over the swell; none under the walkway
# R15: under the line food is the emitters themselves (a 1 px halo of lit water; a colony's tint
# on its own solid within 3 px), and the flooded volute keeps its drawing in K1 V1 V2: a drawn
# snail with crisp rivet lights, never a pool. The drawing slips with the rows behind the water
fl_uw = (button | bloom | rib_seam | seam | seam_hi | bud) & under & ~sbody
f_lev = wet_food(fl_uw, under, layer_map(solid, slip_rows(is_far), slip_rows(machine)),
                 beads=(bead | bead_hot | np.any([s['organ'] | s['core'] for s in studs], axis=0)) & under & ~sbody)
m_draw = slip_rows(wet_draw(alb, hmap, machine))
img, wi = wet_water(img, under, YS, BED - YS, S, solid, sdepth, lift=lift, steps=steps, murk=(murk_s, murk_t),
                    food_lev=f_lev, draw=m_draw, step01=beam_t, extent=under, opaque=Y < LID, actors=actor_uw,
                    mirror_mask=free, hatch=solid_col)
wlev = wi['lev']
keep = solid | actor_uw
moved = slip_rows(img)
# R15: the halo, the tint and the drawing were made from masks that have slipped already; they are
# written as exact steps after the grade and must not slip a second time here (a halo two wide)
exact_px = wi['exact'] != ''
keep_px = keep | shift(keep, 1, 0) | shift(keep, -1, 0) | ~under | exact_px | slip_rows(exact_px)
img = np.where(keep_px[..., None], img, moved)

tips_at_line = [t[0] for t in bs['tips'] if t[1] <= YS + 3]
pads = [f_x + dx for f_x in FLOAT_X for dx in (-8, 8)]
rings_w = ripple_rings(tips_at_line, YS, 3) | ripple_rings(pads, YS, 2)
drips = rect(WELL0 + 3, 24, WELL0 + 4, 26) | rect(WELL1 - 9, 30, WELL1 - 8, 32)
rings_w |= ripple_rings([WELL0 + 3, WELL1 - 9], YS, 2)

motes = (hash01(XI, YI, 301) > 0.9965) & (sh_on > 0) & lid_wall & (Y < YS - 3) & (Y > 2) & ~machine
specks = (hash01(XI, YI, 302) > 0.992) & under & (wlev >= 2) & is_far & ~(solid | actor_uw) & (Y > YS + 4)

# =========================================================================
# 9. EMITTERS, HALO, GRADE
# =========================================================================
dim_m = seam | bloom | rib_seam | lid_seam | fl_seam
mid_m = button | bead | seam_hi | lid_hi
hot_m = bud | hot | bead_hot | lid_bud
front = solid | sbody
emis = flora_emission(np.zeros((H, W, 3)), dim=dim_m & ~front, mid=mid_m & ~front, hot=hot_m & ~front)
emis = actor_emission(emis, grazers, pl)
emis = np.where(sbody[..., None], 0, emis)
img = img + halo(emis, (solid & (sdepth >= 1)) | sbody | pl['body'], under=under)

img = tonemap(img, 1.0)
# LUT_DRY split by light owner, as in ref-3 and ref-4: only pixels the player's light owns (and
# the solids' rims beside them) may snap to brick; a dim warm brick under the well's light or
# the ambient stays on K + S + V
amber_px = (owner == 2) & ~solid & ~under
own_b = amber_px | (solid & dilate(amber_px, 3))
LUT_DRY_N = [n for n in LUT_DRY if n[0] != 'B']
lut_id = np.select([under, own_b], [1, 0], 2)
flat_m = machine | under
out, names = grade(img, lut_id, [LUT_DRY, LUT_WET, LUT_DRY_N], under=under, flat=flat_m)

# the snap must not hand a food halo to stone, or ink to an opening: under water only the
# mirror of the well's patch may be S, and open water is never K
stone_mirror = under & (Y <= YS + 19) & (X >= WELL0 - 8) & (X <= WELL1 + 14)
for a, b in (('S1', 'V2'), ('S2', 'V3'), ('S3', 'V3')):
    put(out, names, (names == a) & under & ~stone_mirror, b)
for a, b in (('K0', 'W1'), ('K1', 'W1'), ('K2', 'W1'), ('K3', 'W2')):
    put(out, names, (names == a) & under & is_far & ~solid & (Y >= LID), b)

# exact-colour pixels, written after the grade
put_wet(out, names, wi, keep=~front)
vis = ~front
put_flora(out, names, thread=thread & under, dim=dim_m | (button & old_btn), keep=vis,
          mid=(mid_m & ~old_btn), hot=hot_m & ~old_btn)
line = tide_line(out, names, YS, WATER_COLS, S, bodies=solid | hulls, rings=rings_w, lift=lift)
put(out, names, motes, 'S3')
put(out, names, drips, 'S5')
put(out, names, specks & ~np.char.startswith(names, 'E'), 'W5')    # a speck never puts out a bead (its halo would ring nothing)
put(out, names, sbody, 'K1')                                                    # below the line an animal is flat K1
put(out, names, stud_m, 'K1')
put_grazers(out, names, floats)
for s in studs:
    put(out, names, s['organ'], 'E3')
    put(out, names, s['core'], 'E4')
put(out, names, sh['slot'], 'C1')
put(out, names, erode(dilate(sh['slot'], 1) & sbody, 1) & sh['slot'], 'C2')
put_hunter(out, names, sh)
put_player(out, names, pl, dark=blur(lstar(out), 1.0) < 24)

if __name__ == '__main__':
    name = NAME + ('-lightsoff' if LIGHTS_OFF else '')
    d = sys.argv[sys.argv.index('--crops') + 1] if '--crops' in sys.argv else None
    if d:
        os.makedirs(d, exist_ok=True)
    if LIGHTS_OFF:
        crop(out, os.path.join(d or '.', name + '.png'), 0, 0, W, H, 4)
        grey(out, os.path.join(d or '.', name + '-grey.png'), 4)
        sys.exit(0)
    save(out, name)
    report(out, names, name)
    print('   shutter length %.0f px, C2 %d' % (sh['length'], int((names == 'C2').sum())))
    rubric(out, names, 'flood', ys=YS, water=under, bodies=solid | hulls, title=name, c2_max=48, lift=lift)
    if d:
        crop(out, os.path.join(d, 'r2-head.png'), 150, 0, 320, 110, 8)
        crop(out, os.path.join(d, 'r2-pump.png'), 0, 20, 170, 180, 8)
        crop(out, os.path.join(d, 'r2-mid.png'), 100, 30, 260, 180, 8)
        grey(out, os.path.join(d, 'r2-grey.png'), 3)
