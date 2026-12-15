"""ref-6-beds-lowtide: r02 Low Beds at low tide (the drowned row bared; RULINGS R3).

Bare feeding beds under dark air, a 15 px sheet of water, lit by food alone: there is no
grate in the drowned row. This is the room most likely to read as a dark cave with glowing
growths, so everything that says "waterworks, drawn in section" is pushed to the front:

  - play-plane solids are an engineer's section: the soffit, the west wall and its ledge,
    four beds on the 5 px grid and the floor are K0 with the K2 hatch and an S1 cut line;
    bed B is fallen iron, so its section is cross-hatched; pipes that run on inside the
    masonry are dashed hidden lines (the rising main in the soffit, a drain in the west
    wall, the suction main under the floor)
  - the back plane is built: brick courses that keep their K2/K3 faces in the dark, two
    ashlar colonnade piers under a dressed lintel course, a tick-only gauge board on the
    east pier, the vault crown of the air pocket in the soffit. Between the piers and in the
    east bay the wall is open on a two-tier arcade running on to r12 in three flat dark
    steps (K1, K2, K3): far bays across 203 of the 320 px, one of them behind the disc
    (RULINGS R12), over a brick sill 35 px high that the beds' colonies grow on. They take no
    light above the line (a drowned room with no opening keeps its far halls in K) and hold
    the tank's light below it: they are what a flood of this room is made of (R15)
  - the whole room lies below high water: stained throughout, mineral rings at old
    stillstands, no crust, and a wet band above the line that is still drying (the ebb has
    just stopped)
  - one colossal machine: a sluice-valve disc 115 px across, fallen and lying half-buried
    behind beds B and C, its cast rim, bronze seat ring, stiffening ring, boss and sheared stem
    nut all stepped flat iron, lit only by the rivet-buttons that grow on its lower half
  - food is the only light: three pools (the disc's rivet field; seam-glow climbing the
    piers' arrises from the beds and the wall over the channels; bead-strings lying along
    the beds and draping into the channels), the floats' guts; the player's amber on true
    brick and ashlar is the one warm thing
  - the water is eblib.wet_water at tau 0 (a 15 px column): the same function that paints
    ref-1's sheet and ref-2's tank, and ref-7's strip of this room at five heights
  - every light stops at the line (RULINGS R15): a pool is cut at it and each colony's pool
    takes the share of its emitters still in air as a gain, so the pools dim and go out as
    the water climbs (dry_pool); under it emitters are their pixels plus a 1 px halo
    (wet_food) and the drowned disc keeps its drawing (wet_draw); the mirror keeps the hue of
    what it mirrors (the amber's dashes are brick, never verdigris)
  - flooded past the soffit, the tank's own light counts its depth from the lid
    (wet_water(lid=)), so the far bays keep their bands under a dark lid at full flood
  - the player stands where its light has a wall to land on: on bed A west of the pier, so
    the pier's east arris cuts the pool and the sill carries it on under the open bay

The room painter is render(); ref7_tidestrip.py imports it.

Run: python3 ref6_beds.py [--crops DIR] [--lights-off]
"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from eblib import *          # noqa: E402,F401,F403

NAME = 'ref-6-beds-lowtide'
LIGHTS_OFF = '--lights-off' in sys.argv

YS_LOW = 155    # low tide: line y 31 (WORLD.md 2.2), 15 px over the bed
YS_FLOOD = 35   # full flood: only the crown pocket keeps air; its line sits on the soffit line
YS_WORLD = -130 # ...and everywhere else the line is r01's, at high water (middle row y 10)
BED = 170       # floor, row 34
CEIL = 35       # soffit, rows 0-6
GLOW = 1.0
MIRROR_DEPTH = 14

# =========================================================================
# 1. GEOMETRY (fixed; the water is the only thing that moves)
# =========================================================================
SHAFT0, SHAFT1 = 20, 35                                # the penstock shaft up to r01, rungs on x 20
POCKET = (150, 10, 230, CEIL)                          # the crown pocket: air at full flood
solid = Y < CEIL
solid &= ~rect(SHAFT0, 0, SHAFT1, CEIL)
solid &= ~rect(*POCKET)
solid |= X < 10                                        # west wall
LEDGE = (0, 80, 60, 90)                                # the ledge under the shaft
solid |= rect(*LEDGE)
BEDS = {'A': (40, 145, 100), 'B': (120, 140, 180), 'C': (200, 145, 265), 'D': (285, 150, 310)}
for x0, top, x1 in BEDS.values():
    solid |= rect(x0, top, x1, BED)
solid |= Y >= BED
iron_bed = rect(120, 140, 180, BED)                    # bed B: fallen penstock plate
occ = solid.astype(np.float64)
pocket_cols = (X[0] >= POCKET[0]) & (X[0] < POCKET[2])

# L1 / L2: the back plane
PIER1, PIER2 = (60, 85), (230, 255)
pier1 = rect(PIER1[0], CEIL, PIER1[1], BED)
pier2 = rect(PIER2[0], CEIL, PIER2[1], BED)
piers = pier1 | pier2
lintel_st = rect(0, CEIL, W, 42)                       # the dressed course under the soffit
OPEN0 = 262
bay = rect(OPEN0, 42, W, BED)                          # east bay: the colonnade runs on into r12
SILL = 135                                             # the sill wall under the middle bays: brick for the beds' colonies
back = rect(PIER1[1], 42, PIER2[0], SILL)              # the bays between the piers, open on the same arcade (R12, R15)
opening = bay | back
crown_ring = ring(190, CEIL, 21, 26) & rect(*POCKET)   # the vault crown's ring, springing from the soffit line
pocket_back = rect(*POCKET)

# L2: the machine. A sluice-valve disc, fallen, leaning on the back wall, half-buried behind
# beds B and C. Stepped flat iron: cast rim, bronze seat ring, stiffening ring, boss, the stem nut
# with the stem sheared off, a guide lug on each side.
DCX, DCY, DRX, DRY, DROT = 170.0, 130.0, 57.5, 53.0, -0.17
_c, _s = np.cos(DROT), np.sin(DROT)
du = ((X - DCX) * _c + (Y - DCY) * _s) / DRX
dv = (-(X - DCX) * _s + (Y - DCY) * _c) / DRY
dn = np.hypot(du, dv)
dang = np.arctan2(dv, du)
disc_m = dn < 1.0
rim = disc_m & (dn >= 0.885)
seat = (dn >= 0.80) & (dn < 0.845)
boss = dn < 0.21
hub = dn < 0.075
inner = (dn >= 0.53) & (dn < 0.60)                    # the stiffening ring of the face
nut = (np.abs(du) < 0.15) & (dv > -1.16) & (dv <= -0.93)
stem = (np.abs(du + (dv + 1.16) * 0.25) < 0.045) & (dv > -1.36) & (dv <= -1.16)    # sheared, bent over as it fell
ears = (np.abs(du) > 0.96) & (np.abs(du) < 1.10) & (np.abs(dv) < 0.30)
machine = (disc_m | nut | stem | ears) & ~solid
mach_all = disc_m | nut | stem | ears

is_far = opening & ~machine
wallish = ~opening & ~solid                            # L1 brick and the L2 piers
VX, VY = 288, YS_LOW                                   # far halls baked for the low line


def colonnade(u, v):
    """The arcade beyond the east bay, in two tiers: round arches 56 px wide on piers 14 px
    wide, open under each pier's foot (the floor there is water), and over them a row of
    tall round-headed lights, two to a bay (18 px wide, 34 tall). The upper tier is what
    shows above the far halls' arches now that the vanishing point sits on the low line:
    without it the nearest hall is a blank wall 57 px square."""
    cx = 296.0 + 70.0 * np.round((u - 296.0) / 70.0)
    cu = 296.0 + 35.0 * np.round((u - 296.0) / 35.0)
    lower = arch(cx, 28.0, 92.0, BED + 1, x=u, y=v)
    upper = arch(cu, 9.0, 15.0, 40.0, x=u, y=v)
    return ~(lower | upper) & (v < BED + 1)


# =========================================================================
# 2. G-BUFFER (fixed)
# =========================================================================
alb, hmap, J = brick_wall()
st_alb, st_h, JS = ashlar(bw=15, bh=10)
stonework = piers | lintel_st | crown_ring
alb = np.where(stonework[..., None], st_alb, alb)
hmap = np.where(stonework, st_h, hmap)
joints = {k: np.where(stonework, JS[k], J[k]) for k in ('mortar', 'bed', 'perp')}
alb = tide_stain(alb, wallish, -40, 150)               # the whole room is below high water: no crust
rings_m = mineral_rings((62, 98, 121)) & wallish & ~mach_all
alb = np.where(rings_m[..., None], alb * 1.45 + 0.012, alb)
gauge, gtick = gauge_board(238, 46, 244, 168)
alb = np.where(gauge[..., None], lin('#d9dccb') * 0.30, alb)
alb = np.where(gtick[..., None], lin('#20262a'), alb)
hmap = np.where(gauge, 2.4, hmap)

IRON = lin('#59656b')
malb = np.zeros((H, W, 3)) + IRON * 0.85
malb = np.where(inner[..., None], IRON * 1.9, malb)     # a plain face with a stiffening ring: a plate, never a wheel
malb = np.where(rim[..., None], IRON * 2.0, malb)
malb = np.where(seat[..., None], lin('#3f9a7c') * 0.75, malb)       # bronze seat ring: verdigris where food lights it
malb = np.where(boss[..., None], IRON * 1.5, malb)
malb = np.where(hub[..., None], IRON * 0.35, malb)
malb = np.where(nut[..., None], IRON * 1.5, malb)
malb = np.where(ears[..., None], IRON * 1.15, malb)
malb = np.where(stem[..., None], IRON * 1.2, malb)
malb = malb * np.array([0.72, 0.9, 0.8])                            # stained throughout: one flat step
mhm = np.where(rim | inner | nut | ears, 2.4, 1.0) + np.where(boss, 1.2, 0) - np.where(hub, 1.0, 0)
alb = np.where(mach_all[..., None], malb, alb)
hmap = np.where(mach_all, mhm, hmap)


def heads(pts):
    """2 x 2 rivet heads on even pixels (the cell rivet_buttons hashes)."""
    m = empty()
    for px, py in pts:
        px, py = int(round(px)) // 2 * 2, int(round(py)) // 2 * 2
        m |= rect(px, py, px + 2, py + 2)
    return m


def disc_pt(uu, vv):
    """Disc-face coordinates (unit circle) -> frame pixel."""
    return DCX + uu * DRX * _c - vv * DRY * _s, DCY + uu * DRX * _s + vv * DRY * _c


riv_pts = []
for i in range(56):                                     # the rim's bolt circle
    a = 2 * np.pi * i / 56
    riv_pts.append(disc_pt(0.94 * np.cos(a), 0.94 * np.sin(a)))
for i in range(30):                                      # round the stiffening ring
    a = 2 * np.pi * i / 30 + 0.1
    riv_pts.append(disc_pt(0.565 * np.cos(a), 0.565 * np.sin(a)))
for i in range(10):                                     # round the boss
    a = 2 * np.pi * i / 10 + 0.2
    riv_pts.append(disc_pt(0.15 * np.cos(a), 0.15 * np.sin(a)))
rivet = heads(riv_pts) & disc_m & ~hub & ~solid
alb = np.where(rivet[..., None], IRON * 1.4 * np.array([0.72, 0.9, 0.8]), alb)
hmap = np.where(rivet, 3.2, hmap)

# =========================================================================
# 3. FLORA (fixed growth; only the bead-strings move with the water)
# =========================================================================
# rivet-buttons on the disc: thick along its buried lower edge, climbing the face in two tongues to
# different heights; the crown of the disc and the upper face stay bare
low_edge = np.clip((Y - 104) / 22.0, 0, 1)
climb = np.maximum(np.exp(-((X - 132) / 10.0) ** 2) * np.clip((Y - 86) / 12.0, 0, 1),
                   np.exp(-((X - 207) / 9.0) ** 2) * np.clip((Y - 96) / 10.0, 0, 1) * 0.9)
dens = np.clip(np.maximum(low_edge * 0.95, climb), 0, 1)
BITES = ((150, 124, 7), (196, 133, 7), (124, 132, 6))
bite_m = np.any([disc(*b) for b in BITES], axis=0)
rb = rivet_buttons(rivet, dens, 55, bite_m)
button, bloom, hot = rb['button'], rb['bloom'] & machine, rb['hot']
old_btn = button & (hash01(XI // 2 * 2 + 1, YI // 2 * 2 + 1, 59) < 0.36) & ~dilate(bloom)
# the disc's field is three colonies, as it grew: the buried lower edge and the two tongues that
# climb from it (each takes its own share of the tide: eblib.air_share)
DISC_GROUPS = [(X < 150) & (Y < 126), (X > 190) & (Y < 126)]
seat_seam = seat & ((XI + YI) % 2 == 0) & (dens > 0.55) & (hash01(XI // 3, YI // 3, 64) < 0.5) & ~dilate(
    button | bloom, 1) & ~bite_m & ~solid


def arris_colony(xc, top, seed, half=3.5, rise=26.0, bites=None, region=None):
    """Seam-glow climbing a pier's arris (or the wall) from the bed: ragged, bitten."""
    d = np.clip((Y - top) / rise, 0, 1) * np.exp(-((X - xc) / half) ** 2)
    zone = (fbm(X / 6.0, Y / 7.0, seed) * 0.7 + d) > 0.74
    reg = wallish & ~machine & ~gauge if region is None else region
    return seam_glow(joints, zone & reg, np.clip(d * 1.4, 0.2, 1.0), seed, bites, bud_rate=0.45)


sg = [arris_colony(83, 108, 51, half=3.5, rise=34.0, bites=disc(83, 124, 4)),       # pier 1, east arris, from bed A
      arris_colony(110, 124, 53, half=6.0, rise=26.0),                              # the wall over channel A-B
      arris_colony(36, 136, 57, half=3.0, rise=16.0),                               # under the ledge: a few beads only
      arris_colony(232, 116, 55, half=3.0, rise=30.0),                              # pier 2, west arris, from bed C
      arris_colony(253, 122, 58, half=3.5, rise=26.0, bites=disc(254, 140, 4))]     # pier 2, east arris
seam = np.any([g['seam'] for g in sg], axis=0)
seam_hi = np.any([g['bright'] for g in sg], axis=0)
bud = np.any([g['bud'] for g in sg], axis=0)
west_food = (sg[0]['seam'] | sg[0]['bud'] | sg[1]['seam'] | sg[1]['bud'] | sg[2]['seam'])
east_food = (sg[3]['seam'] | sg[3]['bud'] | sg[4]['seam'] | sg[4]['bud'])

# bead-strings: anchored to the beds (R2: in the drowned row an anchor may sit on the bed
# below it). At low tide they lie along the bed and drape over its edge to the water; under
# water they float up, and where the water is too shallow they trail under the surface.
STRINGS = [(52, 145, 34, -1, 3), (222, 145, 38, -1, 5), (243, 145, 29, 1, 7)]    # x, bed top, length, lie toward, seed


def strings_at(ys):
    """Bead-string masks for a line at row ys: {'thread', 'bead', 'hot', 'tips'}."""
    thread, bead, hot, tips = empty(), empty(), empty(), []
    for ax, top, n, side, seed in STRINGS:
        pts = []
        if top <= ys:                                      # dry: lie along the bed, drape to the water
            bx0, bx1 = [b for b in BEDS.values() if b[0] <= ax < b[2]][0][::2]
            edge = bx0 - 1 if side < 0 else bx1
            x, y = ax, top - 1
            while len(pts) < n:
                if (side < 0 and x <= edge) or (side > 0 and x >= edge):
                    if y >= ys - 1:
                        break
                    y += 1                                 # over the edge and down the face
                else:
                    x += side
                    lift = 1 if hash01(x // 3, seed, 81) > 0.62 else 0
                    y = top - 1 - lift
                pts.append((x, y))
        else:                                              # under water: float up, trail under the surface
            x, y = ax, top - 1
            lim = ys + 3
            for i in range(n):
                if y > lim:
                    y -= 1
                    x = ax + int(round(0.8 * np.sin(i / 4.0 + seed)))
                else:
                    x += side
                    y = lim + (1 if hash01(x // 4, seed, 82) > 0.7 else 0)
                pts.append((x, y))
        k = 0
        nxt = 2 + int(hash01(seed, 1, 83) * 3)
        for i, (x, y) in enumerate(pts):
            if not (0 <= x < W and 0 <= y < H) or solid[y, x]:
                continue
            thread[y, x] = True
            if i == nxt:
                bead[y, x] = True
                nxt = i + 3 + int(hash01(i, seed, 84) * 3)          # 3 to 5 px apart: never a row of equal dots
            k += 1
        if pts:
            ex, ey = pts[-1]
            if 0 <= ex < W and 0 <= ey < H and not solid[ey, ex]:
                bead[ey, ex] = True
                hot[ey, ex] = True
                tips.append((ex, ey))
    return {'thread': thread, 'bead': bead & ~hot, 'hot': hot, 'tips': tips}


# =========================================================================
# 4.-9. THE ROOM AT A GIVEN TIDE
# =========================================================================
def water_cols(ys):
    """Columns with a free surface on row ys."""
    if ys <= YS_FLOOD:
        return pocket_cols
    return ~solid[ys] & ~solid[min(ys + 1, H - 1)]


def render(ys, falling=True, band_h=10, glow=GLOW, player_at=None, floats_x=(110, 190, 275), lights_off=False):
    """Paint r02 with the line on row `ys` (YS_FLOOD: full flood, the crown pocket only).
    `falling`: the ebb, with a wet band `band_h` px tall above the line (a rising line has
    none). `player_at`: (x, ground y, pose) with pose 'stand' or 'swim'. Returns a dict."""
    flood = ys <= YS_FLOOD
    cols = water_cols(ys)
    under = (Y > ys) & ~(Y < CEIL)
    lift = None
    column = BED - ys
    if flood:                                          # the room is water to the soffit, the shaft to the brim;
        under = (Y > ys) | (~pocket_cols[None, :] & (Y >= ys)) | rect(SHAFT0, 0, SHAFT1, CEIL)
        lift = np.where(pocket_cols, 0, ys - YS_WORLD)  # outside the pocket the line is r01's, far overhead
        column = BED - YS_WORLD
    under &= ~solid | (Y >= CEIL)                      # the soffit is not water (solids below it are, as everywhere)

    # wet band: albedo x 0.68 above a falling line
    a = alb
    if falling and band_h > 0 and not flood:
        wb = wet_band(ys, band_h) & (wallish | mach_all) & ~solid
        a = np.where(wb[..., None], alb * 0.68, alb)

    # actors
    px, py, pose = player_at if player_at is not None else (56, BED_TOP('A') - 1, 'stand')
    pl = player(px, py, flip=False, pose='stand' if glow > 0.2 else 'dim')
    PLX, PLY = pl['lamp']
    fl = [floater(x, ys) for x in floats_x]
    if flood:
        fl = [floater(176, ys)]
    else:
        fl = [f for f, x in zip(fl, floats_x) if not solid[ys, x - 9:x + 10].any()]
    studs, stud_under = [], []
    for sx, sy, pose in STUDS:                         # under water a stud clamps shut where it is
        u = sy - 2 > ys
        studs.append(stud(sx, sy, 'shut' if u else pose))
        stud_under.append(u)
    bs = strings_at(ys)

    # light
    amb_map = np.clip(1.5 + 0.95 * np.exp(-((Y - ys) / 34.0) ** 2), 0, 1.75) * np.where(under, 0.35, 1.0)
    em_disc = button | bloom | seat_seam
    # R15: every light stops at the line. A pool lights what is above the line and the line itself,
    # and a colony the tide has covered has lost its pool: each colony's map keeps its baked shape
    # and takes the share of its emitters still in air as its gain (eblib.air_share), so the pools
    # dim and go out as the water climbs (ref-7 is the tide made visible)
    cols_g = [g['seam'] | g['bud'] for g in sg]
    g_disc = dry_pool(em_disc, 62, occ, under, groups=DISC_GROUPS, n=64, seed=1, gain=2.3, wob=0.006, soften=7.0)
    g_west = dry_pool(west_food | (bs['bead'] & (X < 120)), 40, occ, under, groups=cols_g, n=32, seed=3, gain=1.6, wob=0.012, soften=4.0)
    g_east = dry_pool(east_food | (bs['bead'] & (X > 200)), 42, occ, under, groups=cols_g, n=32, seed=5, gain=1.6, wob=0.012, soften=4.0)
    food_I = np.maximum.reduce([g_disc, g_west, g_east, dry_light(gut_lamps(fl), under)])
    amber_I = organ_lamp(PLX, PLY, glow, occ) * ~under          # the line cuts the lamp, as in ref-2: a lit room over dark water
    if lights_off:
        food_I, amber_I = food_I * 0, amber_I * 0
    S = surface_row(ys, [(food_I, 4, 0.9), (amber_I, 3, 0.7)], floor=0.2)
    S = tank_surface(S, column) * cols
    caus_I = caustics(S, ys, reach=20, seed=9) * ~is_far

    k_layer = np.where(machine, 1.5, 1.0) * ~is_far
    k_food = np.where(machine, 1.1, 1.0) * ~is_far                  # stained iron takes less food light, so the disc steps down toward its crown
    rel_amber = relief(hmap, PLX, PLY, 0.8)
    rel_food = relief(hmap, DCX, BED, 1.1, lo=0.3, hi=2.3)
    k_amber = np.where(machine, 0.8, 1.0)
    scene, owner = light_families(a, [
        (food_I * k_food * rel_food, FOOD, SAT['food'], FAMILY_CAP['food']),
        (amber_I * 3.0 * k_layer * k_amber * rel_amber, AMBER, SAT['amber'], FAMILY_CAP['amber']),
    ], ambient=amb_map * k_layer)
    scene = scene * (1 + 1.3 * caus_I)[..., None]
    air_light = air_field([(food_I, FOOD), (amber_I * 3.0, AMBER)]) * ~under[..., None]    # R15: water takes none

    # three dark steps, nearest darkest: the bay is an opening, never a wall, and the arcade is seen twice
    far_col, far_step = far_halls(opening, colonnade, VX, VY, ramp_dark=('K1', 'K2', 'K3', 'K3'), void='K3')
    scene = np.where(is_far[..., None], far_col, scene)

    # solids: the section
    hidden = dashes(SHAFT1 + 3, 18, 148, 18) | dashes(SHAFT1 + 3, 24, 148, 24)        # a culvert from the shaft to the crown
    hidden |= dashes(232, 18, W, 18) | dashes(232, 24, W, 24)                          # the rising main, on into r12
    hidden |= dashes(3, 92, 3, 176) | dashes(6, 92, 6, 172)                            # a drain down the west wall...
    hidden |= dashes(6, 172, W, 172) | dashes(3, 176, W, 176)                          # ...into the suction main under the floor
    solid_col, sdepth = section_cut(solid, air_light, hidden=hidden)
    cross = iron_bed & (sdepth >= 3) & (((XI - YI) % 8) == 0)                          # iron in section: cross-hatched
    solid_col = np.where(cross[..., None], lin('K2'), solid_col)
    img = np.where(solid[..., None], solid_col, scene)
    rungs = (rect(SHAFT0, 0, SHAFT0 + 1, 80) | rect(SHAFT0 + 5, 0, SHAFT0 + 6, 80) |
             (rect(SHAFT0, 0, SHAFT0 + 6, 80) & ((YI % 5) == 2)))
    ladder = (rect(61, 76, 62, 145) | rect(65, 76, 66, 145) | (rect(61, 76, 66, 145) & ((YI % 5) == 1)))
    irons = (rungs | ladder) & ~solid
    img = np.where(irons[..., None], np.maximum(scene * 0.25, lin('K0')), img)
    for s in studs:
        img = paint_stud(img, s, scene)

    # water: the one wet rule
    steps, murk_s, murk_t = wet_layers(is_far, machine, far_step)
    hulls = np.any([f['hull'] for f in fl], axis=0) if fl else empty()
    keels = np.any([f['body'] for f in fl], axis=0) if fl else empty()
    pl_under = pl['body'] & under
    actors = (keels & under) | pl_under
    for s, u in zip(studs, stud_under):
        if u:
            actors |= s['body']
    free = np.tile(cols[None, :], (H, 1))
    # R15: under the line food is the emitters themselves (a 1 px halo of lit water, a colony's tint
    # on its own solid within 3 px), and the drowned disc keeps its drawing in K1 V1 V2 wherever the
    # water has taken its last step: rim, seat ring, stiffening ring, boss and bolt circles
    fl_uw = (button | bloom | seat_seam | seam | seam_hi | bud) & under
    f_lev = wet_food(fl_uw, under, layer_map(solid, is_far, machine), beads=(bs['bead'] | bs['hot']) & under)
    m_draw = np.where(seat & machine, 2, wet_draw(alb, hmap, machine))       # the bronze seat ring stands as a rim
    img, wi = wet_water(img, under, ys, column, S, solid, sdepth, steps=steps, murk=(murk_s, murk_t),
                        food_lev=f_lev, draw=m_draw, actors=actors, mirror_depth=0 if flood else MIRROR_DEPTH, mirror_mask=free,
                        hatch=solid_col, lift=lift, lid=CEIL)
    tips_line = [t[0] for t in bs['tips'] if abs(t[1] - ys) <= 2]
    rings_w = ripple_rings(tips_line, ys, 2)
    for f in fl:
        xs_ = np.nonzero(f['pads'].any(0))[0]
        rings_w |= ripple_rings([xs_.min() - 1, xs_.max() + 1], ys, 1)
    specks = (hash01(XI, YI, 302) > 0.992) & under & (wi['lev'] >= 2) & ~(solid | actors) & (Y > ys + 3)

    # emitters, halo, grade
    dim_m = seam | bloom | seat_seam
    mid_m = button | seam_hi | bs['bead']
    hot_m = bud | hot | bs['hot']
    emis = flora_emission(np.zeros((H, W, 3)), dim=dim_m, mid=mid_m, hot=hot_m)
    emis = actor_emission(emis, fl + [s for s, u in zip(studs, stud_under) if not u], pl)
    img = img + halo(emis, (solid & (sdepth >= 1)) | pl['body'], under=under)
    img = tonemap(img, 1.0)
    amber_px = (owner == 1) & ~solid & ~under
    own_b = amber_px | (solid & dilate(amber_px, 3))
    lut_dry_n = [n for n in LUT_DRY if n[0] != 'B']
    lut_amber = ['K0', 'K1'] + RAMPS['B']                        # inside the pool: true brick and stone, no cool darks
    lut_id = np.select([under, amber_px, own_b], [1, 3, 0], 2)
    flat_m = machine | under | is_far
    out, names = grade(img, lut_id, [LUT_DRY, LUT_WET, lut_dry_n, lut_amber], under=under, flat=flat_m)
    # the mirror keeps the hue of the light it mirrors (a hue never leaves its light): the snap hands
    # pale dashes to S, and this room has no grate. The amber's go back to brick (art bible 2: B below
    # the line only where the player's light reaches), food's to verdigris, and the dashes of unlit
    # masonry to the water's own ramp. Before R15 the wash hid that all three were turned green
    wet_s = under & ~solid
    if MIRROR_DEPTH and not flood:
        of_amber = mirror_rows(((owner == 1) & ~under).astype(np.float64), ys, depth=MIRROR_DEPTH, squash=2.0)[0] > 0.5
        of_food = mirror_rows(((owner == 0) & ~under).astype(np.float64), ys, depth=MIRROR_DEPTH, squash=2.0)[0] > 0.5
        for a_, b_ in (('S1', 'B2'), ('S2', 'B3'), ('S3', 'B3')):
            put(out, names, (names == a_) & wet_s & of_amber, b_)
        for a_, b_ in (('S1', 'W3'), ('S2', 'W4'), ('S3', 'W4')):
            put(out, names, (names == a_) & wet_s & ~of_food, b_)
    for a_, b_ in (('S1', 'V2'), ('S2', 'V3'), ('S3', 'V3')):
        put(out, names, (names == a_) & wet_s, b_)                   # under water food is never stone
    for a_, b_ in (('S3', 'V4'), ('S4', 'V5'), ('S5', 'V5')):
        put(out, names, (names == a_) & (owner == 0) & ~under & ~solid, b_)    # a food-lit highlight stops at V5 (bloom
                                                                                # and caustics had pushed 30 px to S4)
    for a_, b_ in (('K0', 'W1'), ('K1', 'W1'), ('K2', 'W1'), ('K3', 'W2')):
        put(out, names, (names == a_) & under & is_far & ~solid & ~actors, b_)     # open water is never ink

    # exact-colour pixels
    put_wet(out, names, wi, keep=~(pl['body'] | keels))
    put_flora(out, names, thread=bs['thread'], dim=dim_m | (button & old_btn), mid=mid_m & ~old_btn,
              hot=hot_m & ~old_btn, keep=~(pl['body'] | keels))
    pl_all = pl['body'] | pl['organ'] | pl['core']
    line = tide_line(out, names, ys, cols, S, bodies=solid | hulls | pl_all,
                     rings=rings_w)
    put(out, names, specks & ~np.char.startswith(names, 'E'), 'W5')    # a speck never puts out a bead
    for s, u in zip(studs, stud_under):
        if u:
            put(out, names, s['body'], 'K1')
    put_grazers(out, names, fl, [s for s, u in zip(studs, stud_under) if not u])
    dry_pl = {k: (v & ~under if isinstance(v, np.ndarray) else v) for k, v in pl.items()}
    put_player(out, names, dry_pl, dark=blur(lstar(out), 1.0) < 24)
    put(out, names, pl['body'] & under, 'K1')
    put(out, names, (pl['organ']) & under, 'O1')
    put(out, names, (pl['core']) & under, 'O2')
    bodies = solid | hulls | pl_all
    return {'out': out, 'names': names, 'under': under, 'ys': ys, 'bodies': bodies, 'cols': cols,
            'tau': wi['tau'], 'S': S, 'line': line}


def BED_TOP(k):
    return BEDS[k][1]


STUDS = [(150, 124, 'open'), (196, 133, 'open'), (124, 132, 'open'), (178, 95, 'shut'),
         (250, 104, 'shut')]         # the last one on the pier's ashlar, clear of the gauge board (R2: brick and iron only)

if __name__ == '__main__':
    r = render(YS_LOW, falling=True, band_h=10, lights_off=LIGHTS_OFF)
    out, names = r['out'], r['names']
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
    rubric(out, names, 'low', ys=YS_LOW, water=r['under'], bodies=r['bodies'], title=name)
    if d:
        crop(out, os.path.join(d, 'r6-west.png'), 0, 60, 130, 180, 8)
        crop(out, os.path.join(d, 'r6-disc.png'), 100, 50, 270, 180, 6)
        crop(out, os.path.join(d, 'r6-east.png'), 220, 30, 320, 180, 8)
        grey(out, os.path.join(d, 'r6-grey.png'), 3)
