"""ref-4-den: a den. A dry valve chamber deep in the masonry, reached by a 10 px copper bore
that opens onto a drowned cistern at high tide (the LUT_DEN exception to pillar 1).

Same nine stages and the same eblib calls as ref1_gallery.py. What differs:

  - most of the frame is section: the den is a pocket cut into a mass of masonry; the main
    under it, the spindle extension, the sealed twin of the bore and a drain are hidden lines
  - inside the den there is no food, no line and no grate: the player's organ on true brick
    is the whole picture. The player lies just past the end of the soffit's lip, so the pool
    is cut flat under the lip and opens past its end as a fan up the back wall and the valve.
    A stud sleeps on the floor beside it, its gut a slit that lights nothing
  - the bore frames the view out: the cistern beyond is cold and wet (LUT_DRY above the line,
    LUT_WET below), the tide 13 px under the bore's sill, and the Shutter's head levelled
    under the line in front of the mouth, black against the tank light of the far arch,
    lifting and breaking the line over it
  - one LUT per region: LUT_DEN for the den and every solid, LUT_DRY for the cistern air,
    LUT_WET under the line

Run: python3 ref4_den.py [--crops DIR] [--lights-off]
"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from eblib import *          # noqa: E402,F401,F403

NAME = 'ref-4-den'
LIGHTS_OFF = '--lights-off' in sys.argv

GLOW = 0.80      # resting: the sac slack, but awake enough to light the nook
FLOOR = 125      # den floor
YS = 128         # tide line in the cistern: high tide, 13 px under the bore's sill
YHW = 124        # high-water crust: the tide has never reached the bore
CX0 = 225        # face of the cistern wall
CTOP = 50        # cistern soffit
BED = 170

# the player at rest: lying flat, belly on the floor, gills laid back, sac slack under the chin,
# tail low along the floor with the tip turned up. 20 x 5, facing right (toward the mouth).
PLAYER_REST = [
    ".........gg.........",
    "..........gggrrrr...",
    "......rrrrrr######e#",
    "t.rrrr#############.",
    "tt###########oO###..",
]

# =========================================================================
# 1. GEOMETRY
# =========================================================================
solid = np.ones((H, W), bool)
nook = rect(40, 105, 95, FLOOR)                         # low sleeping nook under a soffit
hall = rect(95, 50, 195, FLOOR)                         # the valve chamber
lip = rect(95, 95, 110, 105)                            # the soffit runs on into the chamber: the bunk
step = rect(180, 115, 195, FLOOR)                       # the step up to the bore
bore = rect(195, 105, CX0, 115)                         # 10 px copper bore through the wall
cistern = rect(CX0, CTOP, W, BED)
den_air = (nook | hall) & ~step & ~lip
solid &= ~(den_air | bore | cistern)
occ = solid.astype(np.float64)
WATER_COLS = X[0] >= CX0

# back wall in the den: a relieving arch over the valve (L1, curves allowed)
VCX = 157
arch_out = arch(VCX, 28, 83, FLOOR)
arch_in = arch(VCX, 22, 83, FLOOR)
ring = arch_out & ~arch_in & den_air
recess = arch_in & den_air

# the machine of the den (L2): a gate valve standing on a riser from the main under the floor.
# Read from the floor up, the way every gate valve stacks: riser flange, body, bonnet flange,
# bonnet, gland, two yoke arms and their bridge, the spindle, the hand-wheel. Wide, narrow,
# wide, narrow: the silhouette is the valve.
v_fl = rect(VCX - 13, 120, VCX + 14, FLOOR) | rect(VCX - 14, 101, VCX + 15, 105)       # riser flange, bonnet flange
v_body = rect(VCX - 9, 105, VCX + 10, 120)
v_bon = (ellipse(VCX + 0.5, 101, 10, 9) & (Y < 101)) | rect(VCX - 3, 88, VCX + 4, 93)   # bonnet dome and gland
v_yoke = rect(VCX - 8, 72, VCX - 5, 96) | rect(VCX + 6, 72, VCX + 9, 96) | rect(VCX - 10, 70, VCX + 11, 74)
v_spin = rect(VCX, 50, VCX + 2, 93)
v_wheel = handwheel(VCX + 1, 61, 9.5, spokes=4, rot=0.3, rim=2.0, hub=2.0, spoke=0.8)
machine = (v_body | v_fl | v_bon | v_yoke | v_spin | v_wheel) & den_air

# the bore's copper: lining 2 px into the masonry above and below, a flange at each mouth
lining = (rect(195, 103, CX0, 105) | rect(195, 115, CX0, 117))
fl_in = rect(191, 98, 197, 122) & ~bore
fl_out = rect(CX0 - 2, 98, CX0 + 4, 122) & ~bore
flange = fl_in | fl_out
copper = lining | flange

# cistern back wall: an arch onto far halls
ARCH = (263, 30, 88, BED + 1)                            # wide, and behind the Shutter's head
c_arch = arch(*ARCH) & cistern
c_ring = arch(ARCH[0], ARCH[1] + 5, ARCH[2], ARCH[3]) & ~arch(*ARCH) & cistern
VX, VY = ARCH[0], YS


def arcade(u, v):
    k = np.round((u - ARCH[0]) / 84.0)
    return ~arch(ARCH[0] + 84 * k, 32, ARCH[2], ARCH[3], x=u, y=v)


is_far = c_arch

# =========================================================================
# 2. G-BUFFER
# =========================================================================
alb, hmap, J = brick_wall(seed=4)
st_alb, st_h, JS = ashlar(bw=10, bh=10, seed=8)
alb = np.where(ring[..., None], st_alb, alb)
hmap = np.where(ring, st_h, hmap)
alb = np.where((recess & ~machine)[..., None], alb * 0.85, alb)          # the recess sits a little deeper
alb = np.where(c_ring[..., None], st_alb * 0.9, alb)

IRON = lin('#3b4143')                                    # rusted iron: a step darker than brick
alb = np.where(v_body[..., None], IRON * 1.0, alb)
hmap = np.where(v_body, 2.0, hmap)
alb = np.where(v_bon[..., None], IRON * 1.15, alb)
hmap = np.where(v_bon, 2.2, hmap)
alb = np.where(v_fl[..., None], IRON * 1.7, alb)
hmap = np.where(v_fl, 2.8, hmap)
alb = np.where((v_yoke | v_spin)[..., None], IRON * 2.8, alb)
hmap = np.where(v_yoke | v_spin, 2.8, hmap)
alb = np.where(v_wheel[..., None], IRON * 3.4, alb)
hmap = np.where(v_wheel, 3.0, hmap)
bolts = (rivets_along(VCX - 11, 102, VCX + 13, 102) | rivets_along(VCX - 10, 121, VCX + 12, 121)) & machine
alb = np.where(bolts[..., None], IRON * 1.3, alb)                     # bolts read by relief, not as a row of lamps
hmap = np.where(bolts, 3.4, hmap)

COPPER = lin('#3f9a7c')
alb = np.where(copper[..., None], COPPER, alb)
hmap = np.where(copper, 2.5, hmap)

# the bore's inside back: a cylinder, darker toward its top and bottom (stepped, not a ramp)
cyl = np.clip(1 - np.abs(Y - 109.5) / 5.0, 0, 1)
alb = np.where(bore[..., None], COPPER * (0.35 + 0.65 * np.round(cyl * 2) / 2)[..., None], alb)

# cistern tide chart
c_wall = cistern & ~c_arch
alb = tide_stain(alb, c_wall, YHW, YS + 30)
crust = crust_line(YHW) & c_wall
alb = np.where(crust[..., None], lin('#d6d8c0'), alb)
hmap = np.where(crust, 2.5, hmap)
rings_m = mineral_rings((140, 152, 161)) & c_wall
alb = np.where(rings_m[..., None], alb * 1.45 + 0.012, alb)
gauge, gtick = gauge_board(300, 70, 306, 168)
alb = np.where(gauge[..., None], lin('#d9dccb') * 0.45, alb)
alb = np.where(gtick[..., None], lin('#20262a'), alb)

# =========================================================================
# 3. FLORA: none in the den. In the cistern, a few bead-strings float up off the drowned bed
# =========================================================================
specs = [(312, BED - 1, 30, 1, 1.2), (316, BED - 1, 19, 6, 1.0)]
bs = bead_strings(specs, solid, up=True)

# =========================================================================
# 4. ACTORS
# =========================================================================
_m = sprite(PLAYER_REST, 112, FLOOR - len(PLAYER_REST))
pl = {k: _m.get(c, empty()) for k, c in (('flesh', '#'), ('rim', 'r'), ('tail', 't'), ('gill', 'g'),
                                          ('eye', 'e'), ('organ', 'o'), ('core', 'O'))}
pl['body'] = pl['flesh'] | pl['rim'] | pl['tail'] | pl['gill'] | pl['eye']
_ys, _xs = np.nonzero(pl['organ'] | pl['core'])
PLX, PLY = _xs.mean() + 0.5, _ys.mean() + 0.3           # the sac lies on the floor: the core hugs it

st_valve = stud(101, FLOOR - 1, 'side')                # a stud asleep under the lip, behind the player's tail
st_shut = stud(VCX + 11, 103, 'shut')                  # one more bolt on the bonnet flange
studs = [st_valve, st_shut]
FLOAT_X = 287
fl = floater(FLOAT_X, YS)                              # prey on the line, over the Shutter's back

sh = shutter([(231, 136), (242, 133), (254, 137), (263, 149), (276, 158), (292, 156), (303, 146), (316, 139),
              (334, 141)], slit_gain=0.8)
# the two plate gaps behind the head open side by side at the same height: two carmine marks
# over a dark head read as a pair of eyes (never). The second gap stays shut.
for k in ('slits', 'slits_dim'):
    sh[k] = sh[k] & ~rect(244, 126, 249, 136)
sbody = sh['body'] & cistern
has = sh['mass'].any(0)
top_of = np.where(has, np.argmax(sh['mass'], axis=0), H)
lift = (np.clip(np.round(3.6 - (top_of - YS) / 3.0), 0, 3).astype(int) * WATER_COLS)
under = cistern & (Y > (YS - lift)[None, :])

# =========================================================================
# 5. LIGHT
# =========================================================================
amb_map = np.where(den_air | bore, 0.55, 0.70)
# the same organ lamp as every other room (eblib.organ_lamp): four bands and the hot core
amber_I = organ_lamp(PLX, PLY, GLOW, occ)
gut_I = np.zeros((H, W))                               # a sleeping stud's gut is a slit: it lights nothing
food_c = np.maximum(pool(bs['bead'] | bs['hot'], 9, occ, n=12, seed=4, gain=0.8, wob=0.01, soften=1.0) * (Y > YS),
                     gut_lamps([fl], r=8.0, gain=0.5)) * cistern
if LIGHTS_OFF:
    amber_I, gut_I, food_c = amber_I * 0, gut_I * 0, food_c * 0
food_I = np.maximum(gut_I, food_c)

k_layer = (~is_far).astype(np.float64)
k_amber = np.where(machine, 0.8, 1.0)                    # rusted iron stays darker than brick in the player's light (ref-3)
rel_amber = relief(hmap, PLX, PLY, 0.8)
rel_food = relief(hmap, 313, 155, 1.0)
scene, owner = light_families(alb, [
    (food_I * k_layer * rel_food, FOOD, SAT['food'], FAMILY_CAP['food']),
    (amber_I * 3.0 * k_layer * k_amber * rel_amber, AMBER, SAT['amber'], FAMILY_CAP['amber']),
], ambient=amb_map * k_layer)
air_light = air_field([(food_I, FOOD), (amber_I * 3.0, AMBER)])

# tank light: the far halls beyond the arch hold their own light under the line (ref-2),
# strongest behind the arch, dying with depth and toward the wall
tank = (0.30 + 0.34 * np.exp(-((X - ARCH[0]) / 46.0) ** 2)) * np.exp(-np.clip(Y - YS, 0, None) / 40.0)
S = surface_row(YS, [(tank, -3, 0.9), (food_c, -4, 0.5)], floor=0.12)
S = S * (1 - 0.75 * column_shadow(sh['mass'], YS))

# =========================================================================
# 6. FAR HALLS
# =========================================================================
far_col, far_step = far_halls(c_arch, arcade, VX, VY, crust_y=YHW)
scene = np.where(is_far[..., None], far_col, scene)

# =========================================================================
# 7. SOLIDS
# =========================================================================
hidden = dashes(0, 140, CX0 - 3, 140) | dashes(0, 158, CX0 - 3, 158)                 # the main under the den
hidden |= dashes(VCX - 12, FLOOR + 3, VCX - 12, 140) | dashes(VCX + 12, FLOOR + 3, VCX + 12, 140)
hidden |= dashes(VCX, 0, VCX, 47) | dashes(VCX + 3, 0, VCX + 3, 47)                   # spindle extension
hidden |= dashes(0, 104, 42, 104) | dashes(0, 115, 42, 115)                          # the bore's sealed twin
hidden |= dashes(CX0 + 10, 0, CX0 + 10, CTOP - 3) | dashes(CX0 + 16, 0, CX0 + 16, CTOP - 3)   # a drain
solid_col, sdepth = section_cut(solid, air_light, hidden=hidden)
img = np.where(solid[..., None], solid_col, scene)
img = np.where(copper[..., None], np.maximum(scene, lin('V1')), img)       # copper in section: never ink
for s in studs:
    img = paint_stud(img, s, scene)

# =========================================================================
# 8. WATER
# =========================================================================
depth = np.clip(Y - YS, 0, None)
wl = water_light(S, YS) + tank * (Y > YS)
wcol, wband = water_ramp(wl)
# far halls under the line: flat steps of the band behind them (silhouettes against lit water)
fw = np.where(is_far & under & (far_step < 4), np.where(far_step <= 1, 2, 1), 0)
lev = np.clip(wband - fw, 0, 4).astype(int)
W_LIN = np.array([lin(c) for c in ('W1', 'W2', 'W3', 'W4', 'W5')])
wcol = W_LIN[lev]
f_b = bands(food_c, (0.10, 0.28, 0.55), (1, 2, 3), thr=RIPPLE, edge=0.05, px=3.0).astype(int)
V_LIN = np.array([lin(c) for c in ('V1', 'V2', 'V3')])
for lv in (1, 2, 3):
    wcol = np.where(((f_b >= lv) & (lev < lv + 1))[..., None], V_LIN[lv - 1], wcol)
murk = np.where(is_far, 1.0, 0.72)
img = wet_rule(img, under, wcol, YS, solid, sdepth, actors=sbody | (fl['body'] & under), murk=murk, mirror_depth=12)
img = np.where((solid & under & (sdepth >= 2))[..., None], solid_col, img)

rings_w = ripple_rings([t[0] for t in bs['tips'] if t[1] <= YS + 2], YS, 3) | ripple_rings([FLOAT_X - 8, FLOAT_X + 8], YS, 2)
specks = (hash01(XI, YI, 302) > 0.992) & under & (lev >= 2) & ~(solid | sbody) & (Y > YS + 3)

# =========================================================================
# 9. EMITTERS, HALO, GRADE
# =========================================================================
emis = flora_emission(np.zeros((H, W, 3)), mid=bs['bead'] & ~sbody, hot=bs['hot'] & ~sbody)
emis = np.where((st_valve['organ'] | st_valve['core'])[..., None], lin('E3') * 0.6, emis)
emis = actor_emission(emis, [fl])
emis = np.where((pl['organ'] | pl['core'])[..., None], lin('O1') * 1.5, emis)
img = img + halo(emis, (solid & (sdepth >= 1)) | pl['body'] | sbody | is_far)

img = tonemap(img, 1.0)
# LUT_DEN split by light owner, so a hue never leaves its light: amber-lit pixels (and the
# solids' rims beside them) snap to K + B, true materials; unlit ones to K + S1/S2 + V1-V3
LUT_DEN_B = RAMPS['K'] + RAMPS['B']
LUT_DEN_N = RAMPS['K'] + ['S1', 'S2', 'V1', 'V2', 'V3']
assert set(LUT_DEN_B + LUT_DEN_N) == set(LUT_DEN)
amber_px = (owner == 1) & ~solid & ~cistern
own_b = amber_px | (solid & dilate(amber_px, 3))
# copper is verdigris in any light (art bible section 2): the bore and its flanges snap to K + V
LUT_DEN_CU = ['K1', 'K2', 'V1', 'V2', 'V3']
cu = (copper | bore) & ~own_b
img = np.where((cu & copper)[..., None], img * 2.2 + lin('V1') * 0.6, img)          # patina is paler than ink in the ambient
img = np.where((cu & bore)[..., None], np.where((cyl > 0.15)[..., None], lin('V1'), lin('K2')), img)   # the bore's far side: one flat step, darker at its crown and invert
lut_id = np.select([under, cu, cistern, own_b], [1, 4, 2, 3], 0)
flat_m = is_far | machine | under
out, names = grade(img, lut_id, [LUT_DEN_N, LUT_WET, LUT_DRY, LUT_DEN_B, LUT_DEN_CU], under=under, flat=flat_m)

vis = under & ~sbody
put_flora(out, names, thread=bs['thread'] & vis, mid=bs['bead'] & vis, hot=bs['hot'] & vis)
line = tide_line(out, names, YS, WATER_COLS, S, bodies=solid | fl['hull'], rings=rings_w, lift=lift)
put(out, names, specks, 'W5')
put(out, names, sbody, 'K1')
put(out, names, sh['slot'], 'C1')
put_hunter(out, names, sh)
put_grazers(out, names, floats=[fl], studs=studs)
put_player(out, names, pl, dark=blur(lstar(out), 1.0) < 24)

if __name__ == '__main__':
    name = NAME + ('-lightsoff' if LIGHTS_OFF else '')
    d = sys.argv[sys.argv.index('--crops') + 1] if '--crops' in sys.argv else None
    if LIGHTS_OFF:
        d = d or '.'
        os.makedirs(d, exist_ok=True)
        crop(out, os.path.join(d, name + '.png'), 0, 0, W, H, 4)
        grey(out, os.path.join(d, name + '-grey.png'), 4)
        sys.exit(0)
    save(out, name)
    report(out, names, name)
    print('   shutter length %.0f px' % sh['length'])
    rubric(out, names, 'den', ys=YS, water=under, bodies=solid | sbody | fl['hull'], title=name, c2_max=48, lift=lift)
    if d:
        os.makedirs(d, exist_ok=True)
        crop(out, os.path.join(d, 'r4-den.png'), 40, 40, 200, 130, 6)
        crop(out, os.path.join(d, 'r4-mouth.png'), 170, 80, 320, 180, 6)
        grey(out, os.path.join(d, 'r4-grey.png'), 3)
