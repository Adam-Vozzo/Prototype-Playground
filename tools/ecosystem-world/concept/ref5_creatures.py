"""ref-5-creatures: the model sheet. Every species and the player, to scale, two poses each,
on a K0 ground, by the same rules and the same eblib calls as the room frames.

Four panels, each a small lit scene, because a K1 animal is only seen against light (dry rule)
or against lit water (wet rule); a sheet of black animals on black would show nothing:

  P1  gallery at low tide (x 2-106): a grate shaft and a pale far arch behind two Lintels,
      one standing furled, one an instant before the leaf lands; two Floats on the line,
      one riding with its gut open, one sunk and shut under the falling leaf
  P2  plate wall (x 108-212, y 2-90): an iron plate with rivet-buttons; two Studs (open in
      the disc it grazed, shut), one Stud walking in side view on the ledge; a Turnkey
      clamped beside a real four-spoke hand-wheel (it has five), and a Turnkey rolling
      along the ledge, pits lit; the player standing at full glow, amber on true brick
  P3  dry cistern at low tide (x 214-318, y 2-90): the Caisson settled on a bared bed in a
      thin sheet, black against far halls lit by a roof well, rivet-buttons and a Stud on
      its crown, the bed grazed bare behind it
  P4  flooded cistern at high tide (x 108-318, y 92-178): a lit tank under a dark lid; the
      Caisson walking the drowned floor, a Shutter straight and still under the line (dark),
      a Shutter squeezing (slits lit), and the player under water twice: at an ember over the
      Caisson and at full glow by the bead-strings, a flat K1 body with its sac lit lying on its
      halo of lit water (radius 6 + 10 x glow, never under 12 px: R16)

Round 3 (RULINGS R15, R16 "After the references were repainted"): the flood strip P4 is painted
again under R15. No light lands under the line: the bead-strings' pool (a wash of V1 and V2 round
them) and the Caisson's gut lamps in the tank are gone; an emitter under water is its own pixels
plus its halo (eblib.wet_food_r16: a drawn bead gives V2, two steps under its beads; a colony's
own solid V2 within 3 px, never V3), no bloom lands on a wet pixel, and the submerged organ lights
only its halo of lit water (eblib.organ_halo_wet, the engine's u_halo). P1, P2 and P3 are
unchanged to the pixel.

The two new silhouettes (turnkey, caisson) are defined here; the rest come from eblib.

Run: python3 ref5_creatures.py [--crops DIR]
"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from eblib import *          # noqa: E402,F401,F403

NAME = 'ref-5-creatures'

# =========================================================================
# 0. NEW SILHOUETTES
# =========================================================================


def turnkey(cx, cy, rot=0.0, mode='roll', seed=3):
    """Turnkey: mid-size hunter, rhymes with a hand-wheel, 17 x 17 px. A 5 x 5 hub with an
    axle hole, five spokes (2 px to r 5, 1 px threads to r 8), a translucent rim web between
    the tips with a scalloped 1 px edge, one carmine pit per spoke tip. `mode` 'roll' (rigid,
    pits lit) or 'clamp' (gripping a wall: tips splayed and a little uneven, pits dark: one
    more hand-wheel, except that it has five spokes).
    Keys: body, mass, thin, pits, pits_dim, hole, tips."""
    clamp = mode == 'clamp'
    hub = disc(cx, cy, 2.75)
    thick, thin_sp = empty(), empty()
    tips, angs = [], []
    sweep = 0.62                                         # spokes sweep like an impeller's vanes:
    for k in range(5):                                   # straight spokes in a ring read as a star
        jit = (float(hash01(k, seed, 9)) - 0.5) * 0.30 if clamp else 0.0
        a = rot + 2 * np.pi * k / 5 + jit
        rt = 8.5 if clamp else 8.1

        def at(r, a=a, rt=rt):
            aa = a + sweep * (r / rt) ** 1.3
            return cx + np.cos(aa) * r, cy + np.sin(aa) * r
        thick |= polyline([at(1.5), at(3.2), at(5.0)], 1.3, 0.85)
        thin_sp |= path1([at(5.0), at(6.6), at(rt)])
        tx, ty = at(rt)
        tips.append((tx, ty))
        angs.append(a + sweep)
    pts = []
    for k in range(5):
        a0, a1 = angs[k], angs[(k + 1) % 5]
        if a1 < a0:
            a1 += 2 * np.pi
        for f_ in (0.0, 0.33, 0.66):                     # a near-round rim, sagging 1 px between tips
            am = a0 + (a1 - a0) * f_
            rm = (8.5 if clamp else 8.1) - (0.0 if f_ == 0 else 0.7)
            pts.append((cx + np.cos(am) * rm, cy + np.sin(am) * rm))
    edge = path1(pts + [pts[0]])
    web = poly(pts)
    mass = hub | thick
    body = mass | thin_sp | edge
    hole = rect(int(np.floor(cx)), int(np.floor(cy)), int(np.floor(cx)) + 1, int(np.floor(cy)) + 1)
    pm, pd = empty(), empty()
    if not clamp:
        for (tx, ty), a in zip(tips, angs):
            px, py = int(np.floor(tx)), int(np.floor(ty))
            if 0 <= px < W and 0 <= py < H:
                pm[py, px] = True
            aa = a - sweep * (1 - (6.6 / 8.1) ** 1.3)
            qx, qy = int(np.floor(cx + np.cos(aa) * 6.6)), int(np.floor(cy + np.sin(aa) * 6.6))
            if 0 <= qx < W and 0 <= qy < H:
                pd[qy, qx] = True
    return {'body': body, 'mass': mass, 'thin': web & ~body, 'pits': pm & body, 'pits_dim': pd & body & ~pm,
            'hole': hole, 'tips': tips}


def caisson(cx, ybed, mode='walk', phase=0.0, lift=3):
    """Caisson: the slow neutral giant, rhymes with a diving bell. A dome 64 px wide and
    24 tall with a flat crown, notched by its plate seams, a waist lip, a 6 px translucent
    skirt with a wavy hem thread, 10 pillar legs. Four portholes on the waist: ink rings
    round E3 windows, one with an E4 core. 'walk' stands it 15 px off the bed on its legs
    (leg `lift` raised a step); 'settle' lowers the rim to 4 px over the bed with the skirt
    splayed. Keys: body, mass, thin, organ, core, ring, crown (x, y), rim_y."""
    walk = mode == 'walk'
    rim = ybed - (15 if walk else 8)
    rx, ry = 32.0, 24.0
    # a bell, not a hill: near-vertical flanks that flare to the lip, rounded shoulders, a
    # flat crown with a lifting lug
    t = np.clip((Y - (rim - ry)) / ry, 0, 1)                 # 0 at the crown, 1 at the lip
    half = rx * (0.80 + 0.20 * t ** 2.2)
    shoulder = 7.0
    dy = np.clip(shoulder - (Y - (rim - ry)), 0, None)
    half = half - (shoulder - np.sqrt(np.clip(shoulder ** 2 - dy ** 2, 0, None)))
    dome = (np.abs(X - cx + 0.5) < half) & (Y >= rim - ry) & (Y < rim)
    lug = rect(cx - 2, rim - ry - 3, cx + 3, rim - ry) & ~rect(cx - 1, rim - ry - 2, cx + 2, rim - ry - 1)
    dome |= lug
    notch = empty()
    for k in range(1, 7):
        x = cx - rx * 0.80 + 2 * rx * 0.80 * k / 7.0
        notch |= disc(x, rim - ry - 0.6, 1.4)                # plate seams notch the crown
    for side in (-1, 1):
        for yy in (rim - 15, rim - 8):
            hx = rx * (0.80 + 0.20 * ((yy - (rim - ry)) / ry) ** 2.2)
            notch |= disc(cx + side * (hx + 0.1), yy, 1.3)    # and the flanks
    dome &= ~notch
    lip = rect(cx - rx - 1, rim - 2, cx + rx + 1, rim + 1)
    hem_wave = np.round(1.2 * np.sin(X / 4.5 + phase)).astype(int)
    if walk:
        hem = rim + 6 + hem_wave
        skirt = rect(cx - rx + 1, rim + 1, cx + rx - 1, H) & (Y <= hem)
        hem_t = (YI == hem) & rect(cx - rx + 1, 0, cx + rx - 1, H)
        legs = empty()
        for i in range(10):
            lx = cx - 28 + 6.2 * i
            up = lift if i == int(phase * 10) % 10 or i == (int(phase * 10) + 5) % 10 else 0
            lean = -1.5 if i < 5 else 1.5
            kx, ky = lx + lean, rim + 8
            legs |= capsule(lx, rim + 1, kx, ky, 1.15, 1.0) | capsule(kx, ky, lx + lean * 0.4, ybed - 1 - up, 1.0, 0.9)
            legs |= rect(int(lx + lean * 0.4) - 1, ybed - 1 - up, int(lx + lean * 0.4) + 2, ybed - up)
    else:
        # settled: the legs fold out under the lip like knuckles, the skirt drapes between them
        skirt = poly([(cx - rx + 1, rim + 1), (cx + rx - 1, rim + 1), (cx + rx + 5, ybed), (cx - rx - 5, ybed)])
        hem_t = (YI == ybed - 1) & skirt & ((XI % 3) != 0)
        legs = empty()
        for i in range(10):
            lx = cx - 28 + 6.2 * i
            out_ = -1 if i < 5 else 1
            kx, ky = lx + out_ * 2.5, rim + 3
            legs |= capsule(lx, rim, kx, ky, 1.1, 1.1) | capsule(kx, ky, kx + out_ * 1.5, ybed - 1, 1.0, 0.9)
    mass = dome | lip | legs
    organ, core, ring_m = empty(), empty(), empty()
    dim = empty()
    for i, (dx, dy, w_, h_) in enumerate(((-19, -2, 2, 2), (-4, -7, 3, 2), (13, -1, 2, 2), (24, 1, 1, 1))):
        px, py = int(cx + dx), rim - 8 + dy
        r_ = rect(px - 1, py - 1, px + w_ + 1, py + h_ + 1)
        win = rect(px, py, px + w_, py + h_)
        ring_m |= r_ & ~win
        if i in (0, 3):
            dim |= win                                   # breathing: two windows a step down
        else:
            organ |= win
        if i == 1:
            core |= rect(px + 1, py, px + 2, py + 1)
    organ &= ~core
    body = mass | hem_t
    return {'body': body, 'mass': mass, 'thin': skirt & ~body, 'organ': organ, 'core': core, 'ring': ring_m, 'dim': dim,
            'crown': (cx, rim - ry), 'rim_y': rim}


def float_sunk(x, ys):
    """A startled Float: hull flooded 2 px low, gut window shut, outriggers folded."""
    f = floater(x, ys + 2)
    legs = line1(x - 3, ys - 1, x - 5, ys) | line1(x + 3, ys - 1, x + 5, ys)
    body = f['hull'] | f['keel'] | legs
    return {'body': body, 'hull': f['hull'], 'keel': f['keel'], 'legs': legs, 'organ': empty(), 'core': empty(),
            'rim': f['rim'] & ~shift(f['rim'], 0, 1), 'pads': empty()}


# =========================================================================
# 1. GEOMETRY: four panels on a K0 ground
# =========================================================================
P1 = rect(2, 2, 106, 178)
P2 = rect(108, 2, 212, 90)
P3 = rect(214, 2, 318, 90)
P4 = rect(108, 92, 318, 178)
panel = P1 | P2 | P3 | P4
gutter = ~panel

YS1, YS3, YS4 = 146, 81, 100            # tide lines: gallery sheet, cistern sheet, flood
EMBER_X, EMBER_Y = 176, 115              # the swimmers' ground points (P4)
FULL_X, FULL_Y = 204, 124
BED1, BED3, BED4 = 170, 84, 170

solid = empty()
# P1: ceiling with a grate slot, bed under a 24 px sheet
SL0, SL1 = 12, 96
solid |= rect(2, 2, 106, 12) & ~rect(SL0, 2, SL1, 12)
solid |= rect(2, BED1, 106, 178)
# P2: ceiling course and the walkway ledge
solid |= rect(108, 2, 212, 8)
solid |= rect(108, 80, 212, 90)
# P3: ceiling with a roof well, bed under a 2 px sheet
WL0, WL1 = 252, 282
solid |= rect(214, 2, 318, 8) & ~rect(WL0, 2, WL1, 8)
solid |= rect(214, BED3, 318, 90)
# P4: the dark lid and the drowned floor
solid |= rect(108, BED4, 318, 178)
occ = (solid | gutter).astype(np.float64)

# back-wall openings onto far halls
ARCH1 = (54, 34, 64, BED1 + 1)
recess1 = arch(*ARCH1) & P1 & ~solid        # a blind arch: a shallow recess, lit by the shaft
open1 = empty()
ARCH3 = (267, 36, 46, BED3 + 1)
open3 = arch(*ARCH3) & P3 & ~solid
NEAR_PIERS = rect(126, 96, 138, BED4) | rect(232, 96, 244, BED4)
open4 = P4 & ~solid & ~NEAR_PIERS & (Y > 98)
is_far = open1 | open3 | open4


def arcade1(u, v):
    k = np.round((u - ARCH1[0]) / 74.0)
    return ~arch(ARCH1[0] + 74 * k, 30, ARCH1[2], ARCH1[3], x=u, y=v)


def arcade3(u, v):
    k = np.round((u - ARCH3[0]) / 78.0)
    return ~arch(ARCH3[0] + 78 * k, 32, ARCH3[2], ARCH3[3], x=u, y=v)


def arcade4(u, v):
    k = np.round((u - 185) / 106.0)
    return (np.abs(u - (185 + 106 * k)) > 41) & (v > 60)


# P2 machine: a ribbed iron plate with a real four-spoke hand-wheel
PL = rect(114, 14, 206, 60) & P2
ribs = (rect(136, 14, 138, 60) | rect(160, 14, 162, 60) | rect(184, 14, 186, 60)) & PL
wheel = handwheel(193, 29, 8.0, spokes=4, rot=0.35, rim=1.8, hub=2.0, spoke=0.9)
machine = PL | wheel

# =========================================================================
# 2. G-BUFFER
# =========================================================================
alb, hmap, J = brick_wall(seed=11)
st_alb, st_h, JS = ashlar(bw=20, bh=10, seed=12)
# the gallery is dressed stone; the plate wall, the cisterns brick
alb = np.where(P1[..., None], st_alb, alb)
hmap = np.where(P1, st_h, hmap)
ring1 = arch(ARCH1[0], ARCH1[1] + 5, ARCH1[2], ARCH1[3]) & ~recess1 & P1 & ~solid
alb = np.where(recess1[..., None], alb * 0.82, alb)
hmap = np.where(ring1, hmap + 0.8, hmap)
joints = {k: np.where(P1, JS[k], J[k]) for k in ('mortar', 'bed', 'perp')}

# tide chart on the gallery stone: crust at high water, stain below
alb = tide_stain(alb, P1 & ~open1, 40, YS1 + 10)
crust1 = crust_line(40) & P1 & ~open1
alb = np.where(crust1[..., None], lin('#d6d8c0'), alb)
hmap = np.where(crust1, 2.5, hmap)
alb = tide_stain(alb, P3 & ~open3, 20, YS3)
alb = tide_stain(alb, P4 & ~open4, 92, BED4)

# the plate
ialb = iron(seed=44, runs=0.0)
alb = np.where(PL[..., None], ialb, alb)
hmap = np.where(PL, 2.0, hmap)
alb = np.where(ribs[..., None], ialb * 1.35, alb)
hmap = np.where(ribs, 2.8, hmap)
rivet = empty()
for yy in (16, 56):
    rivet |= rivets_along(116, yy, 205, yy)
for xx in (130, 154, 178):
    rivet |= rivets_along(xx, 22, xx, 52)
rivet &= PL & ~ribs
alb = np.where(rivet[..., None], ialb * 1.5, alb)
hmap = np.where(rivet, 3.2, hmap)
IRON = lin('#3b4143')
alb = np.where(wheel[..., None], IRON * 3.4, alb)
hmap = np.where(wheel, 3.4, hmap)

# =========================================================================
# 3. FLORA
# =========================================================================
# P2: rivet-buttons climb the rib uprights from the plate's lip; a seam colony on the brick under it
def climb_on(xc, top, half):
    return np.exp(-((X - xc) / half) ** 2) * np.clip((Y - top) / 9.0, 0, 1)


dens = np.maximum.reduce([climb_on(124, 30, 10.0), climb_on(154, 40, 8.0), climb_on(180, 16, 9.0),
                          climb_on(204, 14, 7.0)]) * PL
bites2 = disc(122, 49, 6) | disc(147, 43, 6)
rb = rivet_buttons(rivet, np.clip(dens * 1.2, 0, 1), 58, bites2)
zone2 = blob(190, 70, 17, 8, 63) & P2 & ~PL & ~solid & (Y > 61)
seam2 = seam_glow(joints, zone2, np.clip(1.25 - ((X - 190) / 17.0) ** 2, 0.3, 1.0), 64, bites=disc(188, 71, 6))
lip2 = PL & (YI == 59) & ((XI % 2) == 0) & (hash01(XI // 3, 5, 66) > 0.4) & ~bites2

# P1: a thin seam colony climbing the left jamb from the sheet; bead-strings from the soffit lip
zone1 = blob(10, 132, 7, 16, 71) & P1 & ~solid & ~open1 & (Y < YS1) & (Y > 108)
seam1 = seam_glow(joints, zone1, 0.8, 72)
zone1b = blob(100, 128, 6, 18, 73) & P1 & ~solid & ~open1 & (Y < YS1) & (Y > 104)
seam1b = seam_glow(joints, zone1b, 0.75, 74)

# P3: the feeding bed. Seam-glow on the low courses either side; bare where the Caisson has
# grazed (it came from the right: the right side is eaten down, the left still thick)
zone3 = ((blob(224, 74, 14, 9, 81) | blob(310, 75, 10, 7, 82)) & P3 & ~solid & ~open3 & (Y < YS3) & (Y > 60))
seam3 = seam_glow(joints, zone3, np.clip(1.3 - ((X - 224) / 14.0) ** 2 * 0.5, 0.35, 1.0), 83)
seam3['seam'] &= ~(rect(300, 0, 318, H) & (hash01(XI, YI, 84) < 0.55))

# P4: bead-strings float up off the drowned floor; seam-glow at the foot of the near pier
bs4 = bead_strings([(206, BED4 - 1, 26, 2, 1.0), (211, BED4 - 1, 17, 5, 0.8), (300, BED4 - 1, 22, 7, 1.0),
                    (124, BED4 - 1, 12, 3, 0.6)], solid, up=True)
zone4 = blob(214, 162, 12, 8, 91) & P4 & ~solid & ~open4 & (Y > YS4)
seam4 = seam_glow(joints, zone4, 0.8, 92)

# =========================================================================
# 4. ACTORS
# =========================================================================
# P1: two Lintels (furled; an instant before the leaf lands), two Floats
ltA = lintel(hip_l=(11, 84), hip_r=(46, 80), foot_l=(11, BED1), foot_r=(48, BED1), knee_l=(7, 127), knee_r=(51, 125),
             drop=0.12, sway=0.0, tines=6, pits=5)
ltB = lintel(hip_l=(62, 98), hip_r=(98, 94), foot_l=(62, BED1), foot_r=(100, BED1), knee_l=(57, 136), knee_r=(104, 133),
             drop=0.80, sway=-3.0, tines=6, pits=5)
# awareness shows on the pits: the furled one is idle (C1 only), the striking one is lit
ltA['pits_dim'] = ltA['pits_dim'] | ltA['pits']
ltA['pits'] = empty()
flA = floater(29, YS1)
flB = float_sunk(80, YS1)
floats1 = [flA]

# P2: studs, two Turnkeys, the player at full glow
stOpen = stud(122, 49, 'open')
stShut = stud(147, 43, 'shut')
stSide = stud(192, 79, 'side')
studs = [stOpen, stShut, stSide]
tkClamp = turnkey(170, 29, rot=0.25, mode='clamp')
tkRoll = turnkey(156, 70.5, rot=1.05, mode='roll')
pl = player(124, 79)
PLX, PLY = pl['lamp']
GLOW = 0.72

# P3: the Caisson settled, a Stud riding its crown
csS = caisson(266, BED3, 'settle', phase=0.6)
cx_, cy_ = csS['crown']
stRide = stud(int(cx_) + 7, int(cy_) + 1, 'side')
studs.append(stRide)
crownb = empty()
for dx in (-9, -3, 14):
    xx = int(cx_) + dx
    yy = int(np.argmax(csS['mass'][:, xx])) + 1
    crownb[yy, xx] = True

# P4: the Caisson walking, the player swimming dim, two Shutters
csW = caisson(152, BED4, 'walk', phase=0.25)
# R16: the player under water at an ember (glow 0: the halo's floor, 12 px) and at full glow
# (16 px). player()'s ground point is under the middle of the body; 'lamp' is the sac's centre
SWIM_EMBER, SWIM_FULL = (EMBER_X, EMBER_Y, 0.0), (FULL_X, FULL_Y, 1.0)
plS = player(EMBER_X, EMBER_Y, pose='dim')
plF = player(FULL_X, FULL_Y, pose='stand')
swimmers = ((plS, 0.0), (plF, 1.0))
shA = shutter([(236, 113), (256, 113), (276, 113), (296, 113), (316, 113), (340, 113)], slit_gain=1.0)
shB = shutter([(214, 150), (226, 141), (242, 143), (256, 154), (270, 160), (288, 154), (302, 143), (316, 140),
               (336, 146)], slit_gain=0.85)
for s_ in (shA, shB):
    for k in ('body', 'mass', 'slits', 'slits_dim', 'slot', 'threads'):
        s_[k] = s_[k] & P4
# straight and still: dark. No slit opens on a straight ribbon
shA['slits'] = empty()
shA['slits_dim'] = empty()
has = shA['mass'].any(0)
top_of = np.where(has, np.argmax(shA['mass'], axis=0), H)
lift4 = np.clip(np.round(3.6 - (top_of - YS4) / 3.0), 0, 3).astype(int) * P4.any(0)

# =========================================================================
# 5. LIGHT
# =========================================================================
amb_map = np.where(P1 | P3, 0.60, 0.50)

# P1: grate shaft, three flat steps dimming down the wall; it lights the far arch
sh1 = shaft(SL0, SL1, 12, 0.03, occ, soft=2.5) * P1
sh1_b = bands(sh1 * np.clip(0.98 - (Y - 12) / 200.0, 0, 1), (0.12, 0.46, 0.74), (0.45, 0.66, 0.86), edge=0.05)
sh1_on = bands(sh1, (0.5,), (1.0,), edge=0.0)
shadowA = shift((ltA['body'] | ltB['body']).astype(float), -2, 3)
sh1_wall = sh1_b * (1 - 0.55 * shadowA)

# P3: roof well shaft straight down into the far arch behind the Caisson
sh3 = shaft(WL0, WL1, 8, -0.04, occ, soft=2.5) * P3
sh3_b = bands(sh3 * np.clip(1.0 - (Y - 8) / 200.0, 0, 1), (0.12, 0.46, 0.74), (0.45, 0.72, 1.0), edge=0.05)
sh3_on = bands(sh3, (0.5,), (1.0,), edge=0.0)

# food light: one pool per colony; grazer guts are small lamps of the same family
f2 = pool(rb['button'] | rb['bloom'] | lip2 | seam2['seam'] | seam2['bud'], 40, occ, n=40, seed=2, gain=0.85, wob=0.01,
          soften=5.0) * P2
f1 = np.maximum(pool(seam1['seam'] | seam1['bud'], 18, occ, n=16, seed=3, gain=1.0, wob=0.01),
                pool(seam1b['seam'] | seam1b['bud'], 18, occ, n=16, seed=4, gain=1.0, wob=0.01)) * P1
f3 = pool(seam3['seam'] | seam3['bud'], 24, occ, n=24, seed=5, gain=1.0, wob=0.01) * P3
# R15: P4's colonies are all under the line, so dry_pool gives them no pool (it was a wash of
# V1 and V2 round the bead-strings), and the Caisson's gut lamps light nothing in the tank
uw4 = P4 & (Y > YS4)
f4 = dry_pool(bs4['bead'] | bs4['hot'] | seam4['seam'] | seam4['bud'], 14, occ, uw4, n=18, seed=6, gain=0.9,
              wob=0.01, soften=1.5) * P4
guts = gut_lamps(floats1 + [stOpen], r=8.0, gain=0.5)
guts = np.maximum(guts, gut_lamps([{'core': csS['core'], 'organ': csS['organ']}], r=10.0, gain=0.45))
guts = np.maximum(guts, dry_light(gut_lamps([{'core': csW['core'], 'organ': csW['organ']}], r=10.0, gain=0.45), uw4) * P4)
food_I = np.maximum.reduce([f1, f2, f3, f4, guts]) * panel

# the player's organ: the hero lamp of P2, marched against the ledge and ceiling
amber_I = organ_lamp(PLX, PLY, GLOW, occ) * P2

# light reaching each line
S1 = surface_row(YS1, [(sh1_on, 2, 0.95), (f1, 4, 0.9)], floor=0.15) * P1.any(0)
S3 = surface_row(YS3, [(sh3_on, 2, 0.95), (f3, 3, 0.9), (guts * P3, 2, 0.8)], floor=0.15) * P3.any(0)
tank = (0.62 + 0.30 * np.exp(-((X - 290) / 40.0) ** 2) + 0.30 * np.exp(-((X - 160) / 34.0) ** 2)) * \
    np.exp(-np.clip(Y - YS4, 0, None) / np.where(X < 230, 85.0, 62.0)) * P4
S4 = surface_row(YS4, [(tank, -3, 0.95)], floor=0.12)
S4 = S4 * (1 - 0.75 * column_shadow(shA['mass'], YS4)) * P4.any(0)
caus1 = caustics(S1, YS1, reach=16, seed=9) * P1

k_layer = (~is_far).astype(np.float64) * np.where(machine, 1.4, 1.0)
rel_amber = relief(hmap, PLX, PLY, 0.8)
rel_food = relief(hmap, 140, 50, 1.1, lo=0.3, hi=2.3)
rel_sh = relief(hmap, X - 0.10 * 200, Y - 200, 0.7)
scene, owner = light_families(alb, [
    ((sh1_wall + sh3_b * 0.9) * 1.15 * k_layer * rel_sh, STONE, SAT['grate'], FAMILY_CAP['grate']),
    (food_I * k_layer * rel_food, FOOD, SAT['food'], FAMILY_CAP['food']),
    (amber_I * 3.0 * k_layer * rel_amber, AMBER, SAT['amber'], FAMILY_CAP['amber']),
], ambient=amb_map * k_layer)
scene = scene * (1 + 1.3 * caus1)[..., None]
air_light = air_field([((sh1_b + sh3_b) * 1.15, STONE), (food_I, FOOD), (amber_I * 3.0, AMBER)])

# =========================================================================
# 6. FAR HALLS
# =========================================================================
fc1, fs1 = far_halls(open1, arcade1, ARCH1[0], YS1, lit=open1 & (sh1_on > 0) | (open1 & (Y < YS1)), crust_y=40)
fc3, fs3 = far_halls(open3, arcade3, ARCH3[0], YS3, lit=open3, crust_y=20)
fc4, fs4 = far_halls(open4, arcade4, 262, YS4, lit=None)
scene = np.where(open1[..., None], fc1, scene)
scene = np.where(open3[..., None], fc3, scene)
scene = np.where(open4[..., None], fc4, scene)
far_step = np.where(open1, fs1, np.where(open3, fs3, np.where(open4, fs4, -1)))

# =========================================================================
# 7. SOLIDS AND DRY-RULE ACTORS
# =========================================================================
hidden = dashes(2, 175, 104, 175) | dashes(110, 85, 210, 85) | dashes(216, 87, 316, 87) | dashes(110, 175, 316, 175)
hidden |= dashes(20, 3, 20, 10) | dashes(90, 3, 90, 10)
solid_col, sdepth = section_cut(solid | gutter, air_light, hidden=hidden)
img = np.where(solid[..., None], solid_col, scene)
bars = grate(SL0, SL1, 2, 12, pitch=7, bar=2, cross=(0.5,)) | grate(WL0, WL1, 2, 8, pitch=7, bar=2, cross=())
img = np.where(bars[..., None], lin('K0'), img)

img = ink_actor(img, ltA, sh1_on, ldir=(0.3, -1.0), rim='S4')
img = ink_actor(img, ltB, sh1_on, ldir=(0.3, -1.0), rim='S4')
img = ink_actor(img, tkClamp, None)
img = ink_actor(img, tkRoll, None)
img = ink_actor(img, csS, sh3_on, ldir=(0.0, -1.0), rim='S3')
for s in studs:
    img = paint_stud(img, s, scene)

# =========================================================================
# 8. WATER
# =========================================================================
under1 = P1 & (Y > YS1)
under3 = P3 & (Y > YS3)
under4 = P4 & (Y > YS4 - 0)
lid4 = P4 & (Y <= YS4)

# every water here is eblib.wet_water: two sheets (tau 0) and a flood (tau 1)
# P1: the gallery sheet, a 24 px column
act1 = ltA['body'] | ltB['body'] | flA['body'] | flB['body']
steps1, murk_s, murk_t = wet_layers(is_far, machine, far_step)    # the bible's layer data, for the two sheets
img, wi1 = wet_water(img, under1, YS1, BED1 - YS1, S1, solid, sdepth, murk=(murk_s, murk_t), shaft01=sh1_on, food01=f1,
                     actors=act1, mirror_depth=14)
wb1 = wi1['band']
# P3: a 2 px sheet over the bared bed
img, wi3 = wet_water(img, under3, YS3, BED3 - YS3, S3, solid, sdepth, murk=(murk_s, murk_t), shaft01=sh3_on, food01=f3,
                     actors=csS['body'] | csS['thin'], mirror_depth=2)
wb3 = wi3['band']
# P4: a lit tank under a dark lid (ref-2), a 70 px column: the far halls' baked light, here
# this panel's own (brighter behind the two far bays), dies with depth; everything behind
# the water a flat step of its band. The sheet keeps its own layer data, painted before the
# rule was one function: the back wall unstepped at murk 0.72, the near piers 2 steps, the
# two nearest far halls 2 (the bible's tank: wall 3 at murk 0.42, nearest hall 2, then 1)
fw = np.where(open4 & (far_step >= 0) & (far_step < 4), np.where(far_step <= 1, 2, 1), 0)
fw = np.where(NEAR_PIERS & P4, 2, fw)                        # the near piers: ink with faint courses
act4 = shA['body'] | shB['body'] | csW['body'] | plS['body'] | plF['body']
under4 = under4 & (Y > (YS4 - lift4)[None, :])
# R15, R16: food under the line is the emitters themselves: a drawn bead (a string's beads, a
# Caisson window) gives V2 round it, a colony's own solid V2 within 3 px, other layers the V3 halo
fl4 = (seam4['seam'] | seam4['bud']) & under4
beads4 = (bs4['bead'] | bs4['hot'] | csW['organ'] | csW['core'] | csW['dim']) & under4
f_lev4 = wet_food_r16(fl4, under4, layer_map(solid, is_far, machine), beads=beads4)
img, wi4 = wet_water(img, under4, YS4, BED4 - YS4, S4, solid, sdepth, steps=fw, murk=np.where(is_far, 1.0, 0.72),
                     food_lev=f_lev4, hold=tank * (Y > YS4), actors=act4, mirror_depth=0)
wb4, lev = wi4['band'], wi4['lev']
img = np.where((solid & (under1 | under3 | under4) & (sdepth >= 2))[..., None], solid_col, img)
# translucent parts under the line: 0.35 of the water behind
for th in (csW['thin'] & under4,):
    img = np.where(th[..., None], img * 0.35 + lin('K1') * 0.65, img)

rings1 = ripple_rings([x for x, _ in []], YS1, 3)
rings1 |= ripple_rings([flA_x for flA_x in (20, 38)], YS1, 2)
rings1 |= ripple_rings([69, 88], YS1, 2)
rings3 = ripple_rings([234, 298], YS3, 2)
specks = (hash01(XI, YI, 302) > 0.994) & (under1 | under4) & ~(solid | act1 | act4) & (Y > np.where(P1, YS1, YS4) + 3)
specks &= np.where(P4, lev >= 2, wb1 >= 2)
specks &= ~(P4 & ((wi4['exact'] != '') | dilate(beads4)))      # a speck never puts out a bead or its halo
motes = (hash01(XI, YI, 301) > 0.9972) & (((sh1_on > 0) & P1 & (Y < YS1 - 12)) | ((sh3_on > 0) & P3 & (Y < YS3 - 8))) \
    & ~(act1 | csS['body'] | dilate(ltA['thin'] | ltB['thin']))

# =========================================================================
# 9. EMITTERS, HALO, GRADE
# =========================================================================
f_dim = seam1['seam'] | seam1b['seam'] | seam2['seam'] | rb['bloom'] | lip2 | seam3['seam'] | seam4['seam']
f_mid = rb['button'] | seam2['bright'] | seam1['bright'] | seam3['bright'] | bs4['bead'] | crownb
f_hot = rb['hot'] | seam1['bud'] | seam1b['bud'] | seam2['bud'] | seam3['bud'] | bs4['hot'] | seam4['bud']
vis4 = ~(shA['body'] | shB['body'] | csW['body'])
emis = flora_emission(np.zeros((H, W, 3)), dim=f_dim & vis4, mid=f_mid & vis4, hot=f_hot & vis4)
emis = actor_emission(emis, floats1 + [stOpen], pl)
for cs in (csS, csW):
    emis = np.where((cs['organ'] | cs['core'])[..., None], lin('E3') * 0.7, emis)
emis = np.where((plS['organ'] | plS['core'] | plF['organ'] | plF['core'])[..., None], lin('O1') * 1.2, emis)
blockers = (solid & (sdepth >= 1)) | gutter | ltA['body'] | ltB['body'] | pl['body'] | act4 | csS['body'] | is_far
img = img + halo(emis, blockers, under=under4)      # R15: no bloom lands on a wet pixel of the flood

img = tonemap(img, 1.0)
under = under1 | under3 | under4
lut_id = under.astype(int)
flat_m = is_far | machine | under
out, names = grade(img, lut_id, [LUT_DRY, LUT_WET], under=under, flat=flat_m)

put_flora(out, names, dim=f_dim & vis4, mid=f_mid & vis4, hot=f_hot & vis4,
          thread=bs4['thread'] & vis4)
tide_line(out, names, YS1, P1.any(0), S1, bodies=act1 | solid, rings=rings1)
tide_line(out, names, YS3, P3.any(0), S3, bodies=csS['body'] | csS['thin'] | solid, rings=rings3)
# R15: the halo, the colony tint and the beads' V2 as exact steps; then the submerged organ's halo
keep4 = ~(act4 | bs4['thread'] | bs4['bead'] | bs4['hot'] | f_dim | f_mid | f_hot)
put_wet(out, names, wi4, keep=keep4)
for p_, g_ in swimmers:
    oh = organ_halo_wet(p_['lamp'][0], p_['lamp'][1], g_, under4, wi4['lev'], solid)
    for nm in ('W4', 'W5'):
        put(out, names, (oh == nm) & keep4, nm)
tide_line(out, names, YS4, P4.any(0), S4, bodies=solid, lift=lift4)
put(out, names, motes, 'S3')
put(out, names, specks, 'W5')
# Floats: one open, one sunk (shut, no window)
put_grazers(out, names, floats=floats1, studs=[s for s in studs])
put(out, names, flB['body'], 'K1')
# hunters
put_hunter(out, names, ltA)
put_hunter(out, names, ltB)
put(out, names, tkClamp['hole'] | tkRoll['hole'], 'K0')
put_hunter(out, names, tkRoll)
for s_ in (shA, shB):
    put(out, names, s_['body'], 'K1')
    put(out, names, s_['slot'], 'C1')
    put_hunter(out, names, s_)
# the Caissons: K1 bodies, ink rings, E3 windows with one E4 core
put(out, names, csW['body'] & under4, 'K1')
for cs in (csS, csW):
    put(out, names, cs['ring'], 'K0')
    put(out, names, cs['organ'], 'E3')
    put(out, names, cs['core'], 'E4')
    put(out, names, cs['dim'], 'E2')
put(out, names, crownb, 'E2')
# the player: standing, full glow on amber brick; swimming dim, flat K1 under the line
put_player(out, names, pl, dark=blur(lstar(out), 1.0) < 24)
put_player(out, names, plS, dark=None)
put_player(out, names, plF, dark=None)
# the ground
put(out, names, gutter, 'K0')

def save_palette(base):
    """R16: reference PNGs are palette images. eblib.save() writes RGB; turn both files into
    exact palette PNGs (every colour of the frame is a palette entry, so nothing moves)."""
    from PIL import Image
    for path in (base + '.png', base + '@4x.png'):
        im = Image.open(path).convert('RGB')
        a = np.asarray(im)
        cols, inv = np.unique(a.reshape(-1, 3), axis=0, return_inverse=True)
        assert len(cols) <= 256, len(cols)
        p = Image.fromarray(inv.reshape(a.shape[:2]).astype(np.uint8), 'P')
        p.putpalette(cols.astype(np.uint8).reshape(-1).tolist())
        p.save(path, optimize=True)


if __name__ == '__main__':
    save_palette(save(out, NAME))
    report(out, names, NAME)
    print('   shutter A %.0f px, B %.0f px' % (shA['length'], shB['length']))
    for nm, a in (('player', pl['body']), ('stud', stOpen['body']), ('float', flA['body']), ('turnkey', tkRoll['body']),
                  ('lintel', ltA['body']), ('caisson walk', csW['body'] | csW['thin']), ('caisson settle', csS['body'] | csS['thin'])):
        ys_, xs_ = np.nonzero(a)
        print('   %-15s %3d x %3d px' % (nm, xs_.max() - xs_.min() + 1, ys_.max() - ys_.min() + 1))
    if '--crops' in sys.argv:
        d = sys.argv[sys.argv.index('--crops') + 1]
        os.makedirs(d, exist_ok=True)
        crop(out, os.path.join(d, 'r5-p1.png'), 0, 0, 108, 180, 6)
        crop(out, os.path.join(d, 'r5-p2.png'), 106, 0, 214, 92, 8)
        crop(out, os.path.join(d, 'r5-p3.png'), 212, 0, 320, 92, 8)
        crop(out, os.path.join(d, 'r5-p4.png'), 106, 90, 320, 180, 5)
        grey(out, os.path.join(d, 'r5-grey.png'), 4)
