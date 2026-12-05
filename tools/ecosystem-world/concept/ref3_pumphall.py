"""ref-3-pumphall: a pump hall in the dry upper works (top row, never floods).

One colossal flywheel stands in a wheel pit in front of an arcade. No tide reaches this room,
so the frame has to show how a dry room still belongs to the look: the only water is what
stands in the pit (a short line that never moves), the grate light is warm ash instead of
cold stone, and the glow lives where a pipe leaks (mortar joints, rivet heads, threads).

Painted the way the engine has to, in the same stages and with the same eblib calls as
ref1_gallery.py:

  1  geometry      play-plane solids, the two bays of the arcade, the machine, foreground
  2  G-buffer      albedo and height for brick, ashlar, iron, copper; rust runs (no tide chart)
  3  flora         seam-glow down the wall from one leak, rivet-buttons on the wheel rim under
                   the other, threads
  4  actors        player, studs, one float on the pit line
  5  light         baked ambient, baked ash shaft, two baked food pools, gut lamps, one
                   marched organ lamp, water light off the pit line, hue ownership
  6  far halls     flat ash steps through both bays; mist where the shaft crosses one
  7  solids        section cut with an A2 cut line and hidden lines
  8  water         the wet rule, in the wheel pit only
  9  grade         emitter halo, tonemap, LUT_ASH and LUT_WET split by light owner, exact-colour
                   writes, the line

Run: python3 ref3_pumphall.py [--crops DIR] [--lights-off]
"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from eblib import *          # noqa: E402,F401,F403

NAME = 'ref-3-pumphall'
LIGHTS_OFF = '--lights-off' in sys.argv      # rubric check 6: food and lamps zeroed

CEIL = 15
FLOOR = 130     # the engine-house floor
YS = 153        # standing water in the wheel pit: this room's only line, and it never moves
BED = 170
PIT0, PIT1 = 130, 290
LEDGE0, LEDGE_Y = 260, 145                   # a step inside the pit: where the player stands
WCX, WCY, WR = 208.0, 93.0, 65.0             # the flywheel: 130 px across
RIM = 9.0                                    # a heavy rim, two staggered rivet rows
GLOW = 1.0      # the player's organ, full


# =========================================================================
# helpers this frame needs and eblib does not have
# =========================================================================
def arc_heads(cx, cy, r, pitch=6.0, n=None, phase=0.0):
    """Rivet heads round a circle, `pitch` px apart along the arc (or `n` of them), snapped
    to the even 2 px lattice so every head is a whole 2 x 2. `phase` shifts the row by a
    fraction of the pitch. Returns [(index, angle, x, y)]."""
    n = int(round(2 * np.pi * r / pitch)) if n is None else n
    out = []
    for k in range(n):
        a = 2 * np.pi * (k + phase) / n
        out.append((k, a, int(np.floor((cx + r * np.cos(a)) / 2) * 2), int(np.floor((cy + r * np.sin(a)) / 2) * 2)))
    return out


def zigzag(row_a, row_b):
    """Two staggered rivet rows as one sequence in angle order, so neighbours alternate rows."""
    both = sorted(row_a + row_b, key=lambda h: h[1])
    return [(k, a, x, y) for k, (_, a, x, y) in enumerate(both)]


def heads_mask(heads):
    m = empty()
    for _, _, x, y in heads:
        m |= rect(x, y, x + 2, y + 2)
    return m


def arc_buttons(heads, dens_fn, seed=0, bites=None):
    """Rivet-buttons on a ring of heads, by the spreading rule of the art bible: of any
    three heads one stays bare, a third of the threes stay bare altogether, two neighbours
    never both bloom, grazed discs are dark. `dens_fn(angle)` is the chance a head is
    colonised. Returns {'button', 'bloom', 'hot', 'spent', 'beads'}: beads are the dim
    pixels that fill the seam between heads in the heart of a colony."""
    button, bloom, hot, spent, beads = empty(), empty(), empty(), empty(), empty()
    lit = {}
    n = len(heads)
    for k, a, x, y in heads:
        p = dens_fn(a)
        g = k // 3
        bare = (k % 3) == int(float(hash01(g, 1, seed)) * 3) or float(hash01(g, 2, seed)) < 0.16
        on = (float(hash01(k, 3, seed)) < p) and not bare
        if on and bites is not None and bites[y, x]:
            on = False
        lit[k] = on
    for k in range(n):                                        # of any 8 heads in a row, 5 at most are lit
        win = [(k + j) % n for j in range(8)]
        if sum(lit[j] for j in win) > 5:
            lit[max((j for j in win if lit[j]), key=lambda j: float(hash01(j, 6, seed)))] = False
    last_bloom = -9
    for k, a, x, y in heads:
        if not lit[k]:
            continue
        h = rect(x, y, x + 2, y + 2)
        button |= h
        big = (k - last_bloom > 2) and float(hash01(k, 4, seed)) < 0.55 and dens_fn(a) > 0.45
        if big:
            last_bloom = k
            bloom |= dilate(h) & ~h
            hot |= rect(x, y, x + 1, y + 1)
        elif float(hash01(k, 5, seed)) < 0.38:
            spent |= h
        k2 = (k + 1) % n
        if lit.get(k2) and dens_fn(a) > 0.6:                  # heart of the colony: the seam between two lit heads
            _, _, x2, y2 = heads[k2]
            beads |= rect((x + x2) // 2 + 1, (y + y2) // 2 + 1, (x + x2) // 2 + 2, (y + y2) // 2 + 2)
    if bites is not None:
        bloom &= ~bites
        beads &= ~bites
    beads &= ~dilate(button | bloom)
    return {'button': button, 'bloom': bloom & ~button, 'hot': hot, 'spent': spent & ~hot, 'beads': beads}


def joint_paths(starts, seed=0, bw=10, bh=5):
    """Where water from a leak runs down a dry brick wall: along a bed joint to the next
    perpend, down one course, and so on, each run for its own number of courses. Returns the
    mask of joint pixels the water follows; seam_colony() grows the glow round it.
    `starts` is [(x, y, courses)]."""
    path = empty()
    for i, (x, y, courses) in enumerate(starts):
        x, y = int(x), int(y) - int(y) % bh
        for c in range(int(courses)):
            if y + bh >= H:
                break
            xo = ((y // bh) % 2) * (bw // 2)
            step = 1 if float(hash01(i, c, seed)) < 0.5 else -1
            xn = x + step
            while (xn + xo) % bw != 0:
                xn += step
            xn = int(np.clip(xn, 1, W - 2))
            path[y, min(x, xn):max(x, xn) + 1] = True
            path[y:y + bh, xn] = True
            x, y = xn, y + bh
    return path


def seam_colony(joints, path, allow, seed, bites=None, reach=2.2, bud_rate=0.22):
    """Seam-glow (eblib.seam_glow: beads on every second joint pixel, buds at crossings) in a
    ragged band round a water path: dense on the path, thinning to nothing `reach` px to
    either side. So a colony in a dry room is a run down the wall, never a round patch."""
    soft = blur(path.astype(np.float64), reach)
    peak = 1.0 / (np.sqrt(2 * np.pi) * reach)
    zone = (soft > 0.22 * peak) & allow
    keep = np.clip(soft / (1.1 * peak), 0.12, 0.85) * np.clip(0.2 + 1.3 * fbm(X / 8.0, Y / 6.0, seed + 9), 0.25, 1.0)
    return seam_glow(joints, zone, keep, seed, bites, bud_rate=bud_rate)      # gaps: no joint is beaded end to end


def chain(pts, n=400):
    """A hanging chain through the control points `pts` (smoothed), drawn link by link: a
    4 px face-on link 2 px wide, then a 2 px edge-on link 1 px wide with a notch either end.
    Foreground hardware."""
    p = np.array(pts, dtype=np.float64)
    for _ in range(4):                                    # corner cutting: a smooth sag
        q = [p[0]]
        for a, b in zip(p[:-1], p[1:]):
            q += [a * 0.75 + b * 0.25, a * 0.25 + b * 0.75]
        q.append(p[-1])
        p = np.array(q)
    seg = np.hypot(*(p[1:] - p[:-1]).T)
    s = np.concatenate([[0], np.cumsum(seg)])
    t = np.linspace(0, s[-1], n)
    xs, ys = np.interp(t, s, p[:, 0]), np.interp(t, s, p[:, 1])
    m = empty()
    for x, y, d in zip(xs, ys, t):
        xi, yi = int(round(x)), int(round(y))
        if not (0 <= xi < W - 1 and 0 <= yi < H - 1):
            continue
        ph = d % 7.0
        if ph < 4.0:
            m[yi:yi + 2, xi:xi + 2] = True
        elif 4.8 <= ph < 6.2:
            m[yi, xi] = True
    return m


def rust_runs(seed, top, length, x0, x1, keep=0.66):
    """Vertical rust runs hanging below row `top` between x0 and x1: each 1 px column has its
    own length. Dry rooms have these instead of the tide stain."""
    ln = length * (0.35 + 0.65 * hash01(XI, 0, seed))
    on = hash01(XI // 1, 1, seed) > keep
    return on & (X >= x0) & (X < x1) & (Y >= top) & (Y < top + ln)


# =========================================================================
# 1. GEOMETRY (play-plane solids sit on the 5 px tile grid, 2 tiles thick or more)
# =========================================================================
solid = Y < CEIL
SLOT0, SLOT1, SLOPE = 160, 200, -0.28                  # roof grate; the shaft leans left as it falls
solid &= ~rect(SLOT0, 0, SLOT1, CEIL)
solid |= (X < 15) & ~rect(0, 100, 15, FLOOR)           # left wall, exit at floor level
solid |= (X >= 305) & ~rect(305, 70, 320, 95)          # right wall, exit above the gallery
solid |= rect(250, 95, 320, 105)                       # gallery slab: it passes in front of the wheel
solid |= (Y >= FLOOR) & ~rect(PIT0, FLOOR, PIT1, BED)  # floor, with the wheel pit cut into it
solid |= rect(LEDGE0, LEDGE_Y, PIT1, BED)              # the step in the pit
occ = solid.astype(np.float64)

# back wall: an arcade of round arches onto the long hall, 110 px apart. The wheel stands in
# front of the second arch; the bay to the right of it is the hall's end wall
PITCH = 110
ARCH = (172, 40, 86, FLOOR)                            # cx, half, spring, base
arch_w = arch(*ARCH)                                   # behind the wheel
arch_l = arch(ARCH[0] - PITCH, *ARCH[1:])              # the left bay
opening = arch_w | arch_l
ring_st = (arch(ARCH[0], ARCH[1] + 5, ARCH[2], ARCH[3]) | arch(ARCH[0] - PITCH, ARCH[1] + 5, ARCH[2], ARCH[3])) & ~opening
pier_st = rect(ARCH[0] - PITCH + ARCH[1], ARCH[2], ARCH[0] - ARCH[1], FLOOR)      # ashlar pier between the bays
stonework = (ring_st | pier_st) & ~opening

# the machine (L2): one colossal flywheel in its pit, crank at top dead centre, the
# connecting rod running on up through the crown to the beam on the floor above
d_w = np.hypot(X - WCX, Y - WCY)
a_w = np.arctan2(Y - WCY, X - WCX)
wheel = handwheel(WCX, WCY, WR, spokes=6, rot=0.0, rim=RIM, hub=11.0, spoke=2.4)
rim_m = (d_w >= WR - RIM) & (d_w < WR)
hub_m = d_w < 11.0
spoke_m = wheel & ~rim_m & ~hub_m
crank = rect(205, 66, 212, 93)
bigend = rect(204, 62, 213, 67)
rod = rect(206, CEIL, 211, 64)
engine = wheel | crank | bigend | rod

machine = engine

# far halls: the long hall's arches redrawn smaller toward a vanishing point at floor level
VPX, VPY = 172, FLOOR


def arcade(u, v):
    """Wall mask of the long hall: the same arcade."""
    k = np.round((u - ARCH[0]) / float(PITCH))
    return ~arch(ARCH[0] + PITCH * k, ARCH[1], ARCH[2], ARCH[3], x=u, y=v)


is_far = opening & ~machine
wallish = ~opening                                      # L1: brick and stonework

# foreground (L5): a loop of hoist chain hanging from above the frame, flat ink, in the left
# quarter only; its sag answers the arch behind it
fg = chain([(24, -2), (27, 40), (34, 78), (46, 93), (58, 80), (66, 44), (70, -2)])

# =========================================================================
# 2. G-BUFFER: ALBEDO AND HEIGHT. A dry room: rust runs and dust, no crust, no stain
# =========================================================================
alb, hmap, J = brick_wall()
st_alb, st_h, JS = ashlar(bw=15, bh=10)
alb = np.where(stonework[..., None], st_alb, alb)
hmap = np.where(stonework, st_h, hmap)
joints = {k: np.where(stonework, JS[k], J[k]) for k in ('mortar', 'bed', 'perp')}

# copper pipe (verdigris): one run under the crown from wall to wall, leaking at two joints
crown = rect(15, 20, 305, 25)
LEAK_L, LEAK_R = 106, 262
flange = empty()
for xb in (38, 76, 150, 232, 290):                      # wall brackets
    flange |= rect(xb, 18, xb + 3, 27)
flange |= rect(LEAK_L - 2, 18, LEAK_L + 3, 27) | rect(LEAK_R - 2, 18, LEAK_R + 3, 27)     # the two leaking joints
alb, hmap = verdigris_pipe(alb, hmap, crown & ~machine, 'h')
alb = np.where((flange & ~machine)[..., None], lin('#4fae8c'), alb)
hmap = np.where(flange & ~machine, 2.6, hmap)
pipe = (crown | flange) & ~machine

# rust runs on the brick: below the grate, below the brackets
rust = rust_runs(11, 25, 30, SLOT0 - 22, SLOT1)
for i, xb in enumerate((38, 76, 232)):
    rust |= rust_runs(20 + i, 27, 16, xb - 1, xb + 4, keep=0.4)
rust &= wallish & ~pipe & ~stonework
alb = np.where(rust[..., None], alb * 0.62, alb)

# the flywheel: rusted cast iron. Everything on it is stepped (the machine is graded flat)
IRON = lin('#66503f')
lip = rim_m & ((d_w >= WR - 1.6) | (d_w < WR - RIM + 1.4))
seam_w = rim_m & ~lip & (np.abs(((a_w + np.pi / 6) % (np.pi / 3)) - np.pi / 6) * d_w < 0.6)    # rim cast in six segments
hub_ring = (d_w >= 9.0) & (d_w < 11.0)
boss = d_w < 2.6
w_alb = np.zeros((H, W, 3)) + IRON * 0.85
w_alb = np.where((fbm(X / 2.2, Y / 46.0, 44) > 0.66)[..., None] & (fbm(X / 30.0, Y / 30.0, 46) > 0.45)[..., None],
                 lin('#7a3f24') * 0.75, w_alb)                                               # rust runs
spoke_edge = spoke_m & ~erode(spoke_m | hub_m | rim_m)       # each spoke is a flanged beam: two raised edges
w_alb = np.where((lip | hub_ring | boss | bigend | spoke_edge)[..., None], IRON * 1.9, w_alb)
w_alb = np.where(seam_w[..., None], IRON * 0.35, w_alb)
w_alb = np.where((rod | crank)[..., None], IRON * 1.25, w_alb)
w_h = np.where(lip | hub_ring | boss | bigend | spoke_edge, 2.6, 1.2) + np.where(seam_w, -0.9, 0) + np.where(rod | crank, 0.8, 0)
alb = np.where(engine[..., None], w_alb, alb)
hmap = np.where(engine, w_h, hmap)

RIVR = WR - 4.5                                          # the middle of the rim: where a stud sits
N_RIV = 56
heads = zigzag(arc_heads(WCX, WCY, WR - 2.9, n=N_RIV), arc_heads(WCX, WCY, WR - 6.3, n=N_RIV, phase=0.5))
rivet_w = heads_mask(heads) & rim_m
hub_rivets = heads_mask(arc_heads(WCX, WCY, 6.5, 6.8))
alb = np.where((rivet_w | hub_rivets)[..., None], IRON * 1.5, alb)
hmap = np.where(rivet_w | hub_rivets, 3.2, hmap)

# =========================================================================
# 3. FLORA: light is food. In a dry room it grows where a pipe leaks
# =========================================================================
# 3a. the left joint leaks over the spandrel between the two bays. Seam-glow follows the water
# down the mortar, past the springing and onto the ashlar pier; where it seeps through the
# arch a fringe of threads hangs from the soffit into the bay
grow_on = wallish & ~pipe & ~machine & ~solid
ARCH_LX = ARCH[0] - PITCH
STUD_L = (112, 62)
bite_l = disc(STUD_L[0], STUD_L[1], 6)
starts_l = [(103, 25, 6), (109, 25, 15), (117, 25, 10)]
path_l = joint_paths(starts_l, 51) & ~rect(0, 108, W, H)
seam_l = seam_colony(joints, path_l, grow_on, 51, bite_l)
specs = []
for i, (x, n) in enumerate(((75, 7), (80, 13), (84, 24), (88, 17), (91, 33), (95, 21), (98, 11))):
    y0 = int(np.ceil(ARCH[2] - np.sqrt(ARCH[1] ** 2 - (x - ARCH_LX) ** 2)))        # the soffit of the left arch
    specs.append((x, y0, n, i, 0.5))

# 3b. the right joint drips on the wheel: rivet-buttons along its upper right rim, a short run
# of seam-glow on the end wall behind it, a few threads from the pipe's belly
A_DRIP = np.radians(-44.0)                               # where the drip lands on the rim


def dens_rim(a):
    """Chance that a rim head is colonised: full from the drip down the rim to the gallery
    slab (the water runs that way), thinning uphill toward the top of the wheel."""
    d = (a - A_DRIP + np.pi) % (2 * np.pi) - np.pi
    if d > 0.72:                                           # the gallery slab: nothing grows on the rim below it
        return 0.0
    return float(np.clip(1.5 * np.exp(-(min(d, 0.0) / 0.62) ** 2), 0, 1))


STUD_A = (np.radians(-71.0), np.radians(-24.0))
stud_pts = [(int(round(WCX + RIVR * np.cos(a))), int(round(WCY + RIVR * np.sin(a)))) for a in STUD_A]
bite_w = disc(stud_pts[0][0], stud_pts[0][1], 6) | disc(stud_pts[1][0], stud_pts[1][1], 6)
rb_w = arc_buttons(heads, dens_rim, 7, bite_w)
# in the heart of the colony the growth leaves the heads and beads the seam under the rim's outer lip
d_a = (a_w - A_DRIP + np.pi) % (2 * np.pi) - np.pi
dens_map = np.where(d_a > 0.72, 0.0, np.clip(1.5 * np.exp(-(np.minimum(d_a, 0.0) / 0.62) ** 2), 0, 1))
arc_i = np.floor((a_w + np.pi) * (WR - 2.0)).astype(np.int64)
lip_beads = ((d_w >= WR - 2.6) & (d_w < WR - 1.6) & ((arc_i % 2) == 0) & (hash01(arc_i // 5, 3, 77) < 0.8 * dens_map)
             & (dens_map > 0.45) & ~bite_w & ~dilate(rb_w['button'] | rb_w['bloom']))
starts_t = [(258, 25, 2), (264, 25, 4)]
path_t = joint_paths(starts_t, 53)
seam_t = seam_colony(joints, path_t, grow_on, 53)
specs += [(283, 25, 9, 3, 0.4), (288, 25, 16, 6, 0.5), (293, 25, 6, 1, 0.4)]
bs = bead_strings(specs, solid)
thread, bead, bead_hot = bs['thread'], bs['bead'], bs['hot']

f_dim = seam_l['seam'] | seam_t['seam'] | rb_w['bloom'] | rb_w['beads'] | rb_w['spent'] | lip_beads
f_mid = seam_l['bright'] | seam_t['bright'] | (rb_w['button'] & ~rb_w['spent']) | bead
f_hot = seam_l['bud'] | seam_t['bud'] | rb_w['hot'] | bead_hot
f_mid &= ~f_hot
f_dim &= ~(f_mid | f_hot)
# each leak is one emitter group
group_l = seam_l['seam'] | seam_l['bud'] | (bead & (X < 130))
group_t = seam_t['seam'] | seam_t['bud'] | rb_w['button'] | rb_w['bloom'] | rb_w['beads'] | lip_beads | (bead & (X > 200))

# =========================================================================
# 4. ACTORS
# =========================================================================
pl = player(268, LEDGE_Y - 1, flip=True)                 # at the lip of the step, head out over the water
PLX, PLY = pl['lamp']

FLOAT_X = 151
floats = [floater(FLOAT_X, YS, -1)]
studs = [stud(stud_pts[0][0], stud_pts[0][1], 'open'), stud(stud_pts[1][0], stud_pts[1][1], 'open'),
         stud(STUD_L[0], STUD_L[1], 'open'),
         stud(60, FLOOR - 1, 'side')]
grazers = floats + studs
actor = empty()
for f in floats:
    actor |= f['body']

# =========================================================================
# 5. LIGHT
# =========================================================================
k_layer = np.where(machine, 1.5, 1.0) * ~is_far

# 5a. baked ambient: a cool scalar map. Higher than in the tidal rows (a dry hall under open
# grates), lower in front of the lit bays so the wheel stands against them as a silhouette,
# and occluded on the wall right behind the machine
amb_map = 0.92 + 0.30 * np.exp(-((Y - YS) / 30.0) ** 2) + 0.22 * np.exp(-(((X - 150) / 70.0) ** 2))
amb_map = np.clip(amb_map, 0, 1.3)
amb_map = np.where(dilate(machine, 2) & ~machine, amb_map * 0.42, amb_map)
amb_map = np.where(machine & opening, amb_map * 0.30, amb_map)
amb_eff = amb_map * k_layer
amb_eff = np.minimum(amb_eff, 0.0215 / (lum(desat(alb, SAT['ambient']) * AMBIENT) + 1e-9))     # ambient stops at K3

# 5b. baked grate shaft: warm ash, three flat steps, dimming down the wall. The machine and
# the pipe throw their shadow on the wall behind them (one offset read)
sh = shaft(SLOT0, SLOT1, 0, SLOPE, occ, soft=2.5)
sh_fall = sh * np.clip(0.95 - Y / 260.0, 0, 1)
sh_b = bands(sh_fall, (0.12, 0.46, 0.74), (0.45, 0.72, 1.0), edge=0.05)
sh_on = bands(sh, (0.5,), (1.0,), edge=0.0)
m_shadow = shift((machine | pipe).astype(float), -3, 5) * ~(machine | pipe)
sh_wall = sh_b * (1 - 0.55 * m_shadow)

# 5c. baked food light, one pool per leak; grazer guts are small lamps of the same family
g_left = pool(group_l, 22, occ, n=56, seed=3, gain=1.9, wob=0.012, soften=2.5)
g_top = pool(group_t, 20, occ, n=64, seed=1, gain=2.3, wob=0.010, soften=2.5)
food_I = np.maximum(np.maximum(g_left, g_top), gut_lamps(floats))

# 5d. the player's lamp: analytic, marched; the step cuts it underneath, the pit wall and the
# gallery slab on the right
amber_I = organ_lamp(PLX, PLY, GLOW, occ)

if LIGHTS_OFF:
    food_I, amber_I = food_I * 0, amber_I * 0

# 5e. light off the water: S(x) is the light arriving at the pit line per column
S = surface_row(YS, [(sh_on, 2, 0.95), (food_I, 4, 0.9), (amber_I, 3, 0.7)])
caus_I = caustics(S, YS, reach=20, seed=9)

rel_amber = relief(hmap, PLX, PLY, 0.8)
rel_food = np.where(X < 150, relief(hmap, 112, 60, 1.1, lo=0.3, hi=2.3), relief(hmap, LEAK_R + 6, 40, 1.1, lo=0.3, hi=2.3))
rel_sh = relief(hmap, X - SLOPE * 200, Y - 200, 0.7)

k_amber = np.where(machine, 0.8, 1.0) * ~is_far          # rusted iron stays darker than brick in the player's light
scene, owner = light_families(alb, [
    (sh_wall * 1.2 * k_layer * rel_sh, ASH, SAT['grate'], FAMILY_CAP['grate']),
    (food_I * k_layer * rel_food, FOOD, SAT['food'], FAMILY_CAP['food']),
    (amber_I * 3.0 * k_amber * rel_amber, AMBER, SAT['amber'], FAMILY_CAP['amber']),
], ambient=amb_eff)
scene = scene * (1 + 1.3 * caus_I)[..., None]            # water light: a gain on the light that is already there
air_light, air_owner = own([np.ones((H, W, 3)) * c * I[..., None] for I, c in
                            ((sh_b * 1.2, ASH), (food_I, FOOD), (np.where(amber_I >= 0.2, amber_I, 0) * 5.0, AMBER))])
# (eblib.air_field, keeping the owner. A cut line is only lit where the wall beside it visibly is.)
air_owner = np.where(lum(air_light) > 0.004, air_owner, -1)

# =========================================================================
# 6. FAR HALLS: flat ash steps to a pale haze where the long hall has its own grates
# =========================================================================
FAR_RAMP = ('A1', 'A2', 'A3', 'A4')
far_lit, far_step = far_halls(opening, arcade, VPX, VPY, lit=opening, ramp_lit=FAR_RAMP, haze='A5')
far_dark, _ = far_halls(opening, arcade, VPX, VPY, lit=None)
# one far bay has no grate: through it the hall steps away in ink
dark_lane = arch_l & (X >= VPX + (ARCH[0] - PITCH - ARCH[1] - VPX) * 0.62) & (far_step >= 1)
far_dim, _ = far_halls(opening, arcade, VPX, VPY, lit=opening, ramp_lit=('A1', 'A2', 'A3', 'A3'), haze='A3')
far_col = np.where(arch_l[..., None], far_dim, far_lit)                           # the left bay looks into the dimmer side of the hall
far_col = np.where(dark_lane[..., None], far_dark, far_col)
# mist: where the near shaft crosses a bay it lifts the two nearest far steps by one
mist = opening & (sh_on > 0) & (far_step <= 1)
for i in (1, 0):
    far_col = np.where((mist & (far_step == i))[..., None], lin(FAR_RAMP[i + 1]), far_col)
scene = np.where(is_far[..., None], far_col, scene)

# =========================================================================
# 7. PLAY-PLANE SOLIDS: section cut, ash cut line, hidden lines
# =========================================================================
hidden = dashes(206, 0, 206, CEIL) | dashes(210, 0, 210, CEIL)                    # the rod runs on up to the beam
hidden |= dashes(0, 150, PIT0, 150) | dashes(0, 158, PIT0, 158)                   # the main that keeps the pit full
hidden |= dashes(305, 20, W, 20) | dashes(305, 24, W, 24) | dashes(0, 20, 15, 20) | dashes(0, 24, 15, 24)   # the crown run goes on through both walls
hidden |= dashes(LEDGE0, 148, W, 148) | dashes(LEDGE0, 153, W, 153)               # and the overflow that keeps it level: invert on the line
rim_cap = np.where(np.abs(Y - YS) <= 20, 0.085, 0.30)[..., None]                  # near the line a lit edge stays under it
solid_col, sdepth = section_cut(solid, air_light, floor='A2', hidden=hidden, rim_cap=rim_cap)
img = np.where(solid[..., None], solid_col, scene)

bars = grate(SLOT0, SLOT1, 0, CEIL, pitch=7, bar=2, cross=(0.45,))
img = np.where(bars[..., None], lin('K0'), img)

for s in studs:
    img = paint_stud(img, s, scene)

# =========================================================================
# 8. WATER: the wet rule, in the wheel pit only
# =========================================================================
under = (Y > YS) & (X >= PIT0) & (X < LEDGE0)
img = np.where((machine & under)[..., None], lin('K1'), img)       # under the line the wheel is a thing that blocks lit water
steps, murk_s, murk_t = wet_layers(is_far, machine)
murk_s = np.where(machine, 0.45, murk_s)            # the wheel stands in the pit, in front of the water's back: less murk
dry = img
img, wi = wet_water(dry, under, YS, BED - YS, S, solid, sdepth, steps=steps, murk=(murk_s, murk_t), shaft01=sh_on,
                    food01=food_I, actors=actor, mirror_depth=0)        # a 17 px pit: the sheet (tau 0)
wband = wi['band']
mir, mw = mirror_rows(np.where(is_far[..., None], 0, dry), YS, depth=16, squash=2.0)     # a shallow pit: 16 rows; only bright near things streak
mw = mw * ~(solid | actor) * (lum(mir) > 0.11)
img = np.where(((mw > 0.25) & under)[..., None], mir * 0.62, img)

hulls = np.any([f['hull'] for f in floats], axis=0)
rings_w = ripple_rings([FLOAT_X - 8, FLOAT_X + 8], YS, 2)

# dust in the shaft, specks in the lit water
motes = (hash01(XI, YI, 301) > 0.9955) & (sh_on > 0) & (Y > CEIL + 3) & (Y < YS - 6) & ~solid & ~actor & ~machine
specks = (hash01(XI, YI, 302) > 0.992) & under & (wband >= 2) & ~(solid | actor) & (Y > YS + 3)

img = np.where(fg[..., None], lin('K0'), img)            # foreground last

# =========================================================================
# 9. EMITTERS, HALO, GRADE
# =========================================================================
emis = flora_emission(np.zeros((H, W, 3)), dim=f_dim, mid=f_mid, hot=f_hot)
emis = actor_emission(emis, grazers, pl)
emis = np.where(fg[..., None], 0, emis)
img = img + halo(emis, (solid & (sdepth >= 1)) | pl['body'] | is_far | fg)  # far halls are flat steps: nothing blooms on them

img = tonemap(img, 1.0)
# LUT_ASH is split by light owner, so a hue can never leave its light: ash-lit pixels and
# far halls snap to K + A, food-lit and unlit ones to K + V, amber-lit ones to K + B + V
# (true materials). Solids take the owner of the air beside them; no light, the ash cut line.
LUT_ASH_A = RAMPS['K'] + RAMPS['A']
LUT_ASH_V = RAMPS['K'] + RAMPS['V']
LUT_ASH_B = RAMPS['K'] + RAMPS['B'] + RAMPS['V']
assert set(LUT_ASH_A + LUT_ASH_V + LUT_ASH_B) == set(LUT_ASH)
own_px = owner.copy()
for oid in (0, 1, 2):                                   # amber last: it wins the rims it reaches
    own_px = np.where(solid & dilate(air_owner == oid, 3), oid, own_px)
own_px = np.where(solid & (own_px < 0), 0, own_px)
own_px = np.where(is_far, 0, own_px)
# Under the line the same split: LUT_WET without S (the lower rows' stone is not in this room),
# and with B only in the columns the player's light reaches.
LUT_WET_B = [n for n in LUT_WET if n[0] != 'S']
LUT_WET_V = [n for n in LUT_WET_B if n[0] != 'B']
amber_cols = np.tile((amber_I[YS - 20:YS].max(0) > 0)[None, :], (H, 1))
lut_id = np.select([under & amber_cols, under, own_px == 0, own_px == 2], [4, 1, 0, 3], 2)
flat_m = is_far | machine | under                       # far halls, the machine and the water are flat steps
out, names = grade(img, lut_id, [LUT_ASH_A, LUT_WET_V, LUT_ASH_V, LUT_ASH_B, LUT_WET_B], under=under, flat=flat_m)

# exact-colour pixels, written after the grade
nf = ~fg
put_flora(out, names, thread=thread, dim=f_dim, mid=f_mid, hot=f_hot, keep=nf)
line_cols = (X[0] >= PIT0) & (X[0] < LEDGE0)
tide_line(out, names, YS, line_cols, S, bodies=hulls | solid, rings=rings_w)
put(out, names, motes & nf, 'A4')
put(out, names, specks, 'W5')
put_grazers(out, names, floats, studs, keep=nf)
put_player(out, names, pl, dark=blur(lstar(out), 1.0) < 24)

if __name__ == '__main__':
    name = NAME + ('-lightsoff' if LIGHTS_OFF else '')
    d = sys.argv[sys.argv.index('--crops') + 1] if '--crops' in sys.argv else None
    if d:
        os.makedirs(d, exist_ok=True)
    if LIGHTS_OFF:
        d = d or '.'
        crop(out, os.path.join(d, name + '.png'), 0, 0, W, H, 4)
        grey(out, os.path.join(d, name + '-grey.png'), 4)
        sys.exit(0)
    save(out, name)
    report(out, names, name)
    rubric(out, names, 'upper', ys=YS, water=under, bodies=hulls | solid, title=name)
    # rubric check 10, measured: every surface pixel sits on its owner's ramp (emitters aside)
    fam = np.vectorize(lambda n: n[:1])(names)
    surf = ~solid & ~is_far & ~under & (YI != YS) & ~np.isin(fam, ('E', 'O', 'T'))
    for oid, nm, allowed in ((-1, 'unlit', 'KV'), (0, 'ash', 'KAV'), (1, 'food', 'KV'), (2, 'amber', 'KBV')):
        m = surf & (owner == oid)
        stray = int((m & ~np.isin(fam, list(allowed))).sum())
        print('   %-4s owner %-6s %5d px on %s  (%s)' % ('PASS' if stray == 0 else 'FAIL', nm, m.sum(), '+'.join(allowed),
                                                    '  '.join('%s %d' % (k, (fam[m] == k).sum()) for k in 'KASBVW' if (fam[m] == k).any())))
    print('   foreground %.2f%%   caustic px %d   mist px %d' % (fg.mean() * 100, (caus_I > 0).sum(), (mist & is_far).sum()))
    if d:
        crop(out, os.path.join(d, 'r3-left.png'), 0, 10, 140, 140, 8)
        crop(out, os.path.join(d, 'r3-wheel.png'), 130, 10, 290, 180, 6)
        crop(out, os.path.join(d, 'r3-pit.png'), 120, 100, 320, 180, 8)
        crop(out, os.path.join(d, 'r3-top.png'), 200, 10, 320, 110, 8)
        grey(out, os.path.join(d, 'r3-grey.png'), 3)
