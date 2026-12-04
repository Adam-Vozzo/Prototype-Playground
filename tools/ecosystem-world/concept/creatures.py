"""Ebblight concept painter: the locked creature silhouettes.

Design rule: every animal rhymes with a piece of waterworks hardware, is one closed dark
mass plus threads, carries one organ row and one translucent part, and reads as a flat
silhouette at 1x. The engine draws the same shapes from chunk chains every frame; these
functions only fix the proportions the critics compare against.

Each function returns a dict of boolean masks. Common keys:
  body  flat ink mass          thin  translucent membrane
  rim   always-on lighter edge organ / core  emitter pixels (written after the grade)
"""
import numpy as np
from eblib import *


def _empty():
    return np.zeros((H, W), bool)


# ------------------------------------------------------------------ player --
# A low, soft, long-tailed amphibian, 15 x 8 px. Blunt head, two gill plumes swept back,
# paddle tail carried low, a throat sac that is the luminous organ. Facing right.
PLAYER_STAND = [
    "........g.g....",
    ".........gg....",
    "....rrrrrr#rrr.",
    ".rrr##########r",
    "t#########ooo#.",
    "tt..##...#oOo..",
    ".t..#....#.o...",
]
PLAYER_DIM = [
    "........g.g....",
    ".........gg....",
    "....rrrrrr#rrr.",
    ".rrr##########r",
    "t###########o#.",
    "tt..##...##....",
    ".t..#....#.....",
]
PLAYER_CURL = [            # asleep: tail wrapped round the body, sac a slow ember
    "....rrrrr....",
    "..rr#####rr..",
    ".r#########r.",
    "t####oo#####g",
    "tt###oo###tgg",
    ".tttttttttt..",
]


def player(x, y, flip=False, pose='stand'):
    """(x, y) is the ground point under the middle of the body."""
    rows = {'stand': PLAYER_STAND, 'dim': PLAYER_DIM, 'curl': PLAYER_CURL}[pose]
    w = len(rows[0])
    m = sprite(rows, x - w // 2, y - len(rows) + 1, flip)
    out = {k: m.get(c, _empty()) for k, c in (('flesh', '#'), ('rim', 'r'), ('tail', 't'), ('gill', 'g'),
                                             ('organ', 'o'), ('core', 'O'))}
    out['body'] = out['flesh'] | out['rim'] | out['tail'] | out['gill']
    ys, xs = np.nonzero(out['organ'] | out['core'])
    out['lamp'] = (xs.mean() + 0.5, ys.mean() + 0.5) if len(xs) else (x, y - 3)
    return out


# -------------------------------------------------------------------- stud --
# Grazer of walls and plates. Rhymes with a bolt head. Seen from above on the back wall:
# a 7 x 5 boss with a lit gut slot. Clamped, the slot shuts and it is one more bolt.
STUD_OPEN = [
    ".rrrrr.",
    "l#####l",
    "##eEe##",
    "l#####l",
    ".#####.",
]
STUD_SHUT = [
    ".rrrrr.",
    "#######",
    "#######",
    "#######",
    ".#####.",
]
STUD_SIDE = [            # walking on a floor: dome, flank window, two feet
    "..rrr..",
    ".r####.",
    "#eE####",
    "l.....l",
]


def stud(x, y, pose='open', flip=False):
    rows = {'open': STUD_OPEN, 'shut': STUD_SHUT, 'side': STUD_SIDE}[pose]
    m = sprite(rows, x - 3, y - len(rows) // 2 if pose != 'side' else y - 3, flip)
    out = {k: m.get(c, _empty()) for k, c in (('flesh', '#'), ('rim', 'r'), ('leg', 'l'), ('organ', 'e'), ('core', 'E'))}
    out['body'] = out['flesh'] | out['rim'] | out['leg']
    return out


# ------------------------------------------------------------------- float --
# Grazer of the tide line. Rhymes with a cistern float. A dark lens hull straddling the
# line, a lit gut window above it, a keel below, two outriggers resting on the surface.
def floater(x, ys, lean=0):
    """x centre, ys the tide-line row under it."""
    x = int(x)
    hull = rect(x - 3, ys - 1, x + 4, ys + 1) | rect(x - 2, ys - 3, x + 3, ys - 1) | rect(x - 1, ys - 4, x + 2, ys - 3)
    keel = rect(x - 2, ys + 1, x + 3, ys + 2) | rect(x - 1, ys + 2, x + 2, ys + 3) | rect(x, ys + 3, x + 1, ys + 5)
    legs = line1(x - 3, ys - 2, x - 7, ys - 1) | line1(x + 3, ys - 2, x + 7, ys - 1)
    legs |= rect(x - 8, ys - 1, x - 6, ys) | rect(x + 7, ys - 1, x + 9, ys)
    organ = rect(x - 1, ys - 3, x + 2, ys - 1)
    core = rect(x + lean, ys - 3, x + 1 + lean, ys - 2)
    rim = rect(x - 1, ys - 4, x + 2, ys - 3)
    return {'body': hull | keel | legs, 'hull': hull, 'keel': keel, 'legs': legs, 'organ': organ & ~core,
            'core': core, 'rim': rim}


# ------------------------------------------------------------------- davit --
# Wading hunter. Rhymes with a dockside davit crane: two stilt legs, a small slewing hub,
# a king post, a jointed boom that ends in a hanging hook-head, a counterweight tail.
# Organ row: five carmine pits under the outer boom, like jib lights. Translucent part:
# the web strung between king post, hub and elbow.
def davit(hub, elbow, head, tip, feet, knees, tail, post):
    hx, hy = hub
    body = ellipse(hx, hy, 9.5, 5.5) | ellipse(hx + 5, hy + 1.5, 7, 4.5)
    # legs: thick at the hip, 2 px below the knee, a pad at the foot
    legs = _empty()
    for (fx, fy), (kx, ky), hipx in zip(feet, knees, (hx - 4, hx + 5)):
        legs |= polyline([(hipx, hy + 3), (kx, ky)], 2.2, 1.5)
        legs |= polyline([(kx, ky), (fx, fy - 1)], 1.5, 1.05)
        legs |= disc(kx, ky, 2.3)
        legs |= rect(fx - 3, fy - 1, fx + 3, fy + 1)
    # counterweight
    tailm = polyline([(hx + 8, hy + 1), tail], 3.0, 4.2) | disc(tail[0], tail[1], 4.6)
    # king post and boom
    postm = polyline([(hx - 2, hy - 3), post], 1.9, 1.0)
    boom = polyline([(hx - 6, hy - 2), elbow], 2.6, 1.7) | disc(elbow[0], elbow[1], 2.4)
    boom |= polyline([elbow, head], 1.7, 1.3)
    # head: a hook block. Narrow wedge that ends in a down-curved beak.
    ex, ey = head
    tx, ty = tip
    headm = polyline([(ex, ey), ((ex + tx) / 2 - 1.5, (ey + ty) / 2)], 2.6, 2.0) | polyline(
        [((ex + tx) / 2 - 1.5, (ey + ty) / 2), (tx, ty)], 1.9, 0.6)
    headm |= line1(tx, ty, tx + 2, ty + 2)
    stays = line1(post[0], post[1], elbow[0], elbow[1]) | line1(post[0], post[1], tail[0], tail[1] - 4)
    web = poly([post, elbow, (hx - 6, hy - 2), (hx - 2, hy - 3)])
    body_all = body | legs | tailm | postm | boom | headm | stays
    # pits: under the outer boom, evenly spaced, one pixel each with a dim neighbour
    pits = _empty()
    pdim = _empty()
    ax, ay = elbow
    L = np.hypot(ex - ax, ey - ay)
    nx, ny = -(ey - ay) / L, (ex - ax) / L         # normal on the underside
    if ny < 0:
        nx, ny = -nx, -ny
    for t in (0.22, 0.38, 0.54, 0.70, 0.86):
        px, py = ax + (ex - ax) * t, ay + (ey - ay) * t
        pits[int(round(py)), int(round(px))] = True
        pdim[int(round(py + ny * 1.2)), int(round(px + nx * 1.2))] = True
    return {'body': body_all, 'thin': web & ~body_all, 'pits': pits, 'pits_dim': pdim & ~pits, 'legs': legs,
            'head': headm}


def davit_roost(x, y):
    """Folded on a beam at high tide: legs tucked, boom laid back along the body, pits shut
    to their dim step. (x, y) is the perch point under the hub."""
    body = ellipse(x, y - 7, 9.5, 5.5) | ellipse(x + 5, y - 5.5, 7, 4.5)
    legs = polyline([(x - 4, y - 4), (x - 9, y - 9), (x - 5, y - 1)], 1.6, 1.2) | rect(x - 8, y - 1, x - 2, y)
    legs |= polyline([(x + 5, y - 4), (x + 11, y - 10), (x + 8, y - 1)], 1.6, 1.2) | rect(x + 5, y - 1, x + 11, y)
    tail = polyline([(x + 8, y - 6), (x + 18, y - 2)], 3.0, 4.0) | disc(x + 18, y - 2, 4.4)
    post = polyline([(x - 2, y - 10), (x - 1, y - 24)], 1.8, 1.0)
    boom = polyline([(x - 6, y - 9), (x - 20, y - 20)], 2.4, 1.7) | disc(x - 20, y - 20, 2.3)
    boom |= polyline([(x - 20, y - 20), (x - 12, y - 3)], 1.6, 1.3)
    head = polyline([(x - 12, y - 3), (x - 13, y + 4)], 2.3, 1.6) | polyline([(x - 13, y + 4), (x - 15, y + 12)], 1.6, 0.6)
    stays = line1(x - 1, y - 24, x - 20, y - 20) | line1(x - 1, y - 24, x + 18, y - 6)
    web = poly([(x - 1, y - 24), (x - 20, y - 20), (x - 6, y - 9), (x - 2, y - 10)])
    b = body | legs | tail | post | boom | head | stays
    pdim = _empty()
    for t in (0.25, 0.45, 0.65, 0.85):
        px, py = x - 20 + 8 * t, y - 20 + 17 * t
        pdim[int(round(py)), int(round(px + 1.6))] = True
    return {'body': b, 'thin': web & ~b, 'pits': _empty(), 'pits_dim': pdim, 'legs': legs, 'head': head}


# ----------------------------------------------------------------- shutter --
# Apex of the flood. Rhymes with a roller shutter: a ribbon of overlapping plates. Light
# leaks from the gaps on the outside of every bend, so it is dark only when straight and
# still. Blunt head with one vertical slot, three barbels, thread tail.
def _resample(pts, n):
    pts = np.array(pts, dtype=np.float64)
    seg = np.hypot(*(pts[1:] - pts[:-1]).T)
    s = np.concatenate([[0], np.cumsum(seg)])
    t = np.linspace(0, s[-1], n)
    return np.stack([np.interp(t, s, pts[:, 0]), np.interp(t, s, pts[:, 1])], 1), s[-1]


def _smooth(pts, it=4):
    p = np.array(pts, dtype=np.float64)
    for _ in range(it):
        q = [p[0]]
        for a, b in zip(p[:-1], p[1:]):
            q += [a * 0.75 + b * 0.25, a * 0.25 + b * 0.75]
        q.append(p[-1])
        p = np.array(q)
    return p


def shutter(ctrl, thick=7.5, plate=7.0, slit_gain=1.0):
    """ctrl: spine control points, head first. Returns body, slits (C2), slit glow (C1)."""
    sp = _smooth(ctrl)
    n_pl = int(_resample(sp, 2)[1] / plate)
    P, length = _resample(sp, n_pl * 4 + 1)
    n = len(P)
    tang = np.gradient(P, axis=0)
    tang /= np.hypot(tang[:, 0], tang[:, 1])[:, None] + 1e-9
    nor = np.stack([-tang[:, 1], tang[:, 0]], 1)
    ang = np.unwrap(np.arctan2(tang[:, 1], tang[:, 0]))
    curv = np.gradient(ang) / (length / (n - 1))            # signed, rad per px
    body = _empty()
    slits = _empty()
    sdim = _empty()
    notch = _empty()

    def rad(u):                                           # u = 0 head .. 1 tail
        head = np.clip(u / 0.05, 0.55, 1.0) if u < 0.05 else 1.0
        return thick * head * (1.0 - 0.72 * np.clip((u - 0.45) / 0.55, 0, 1) ** 1.4)

    for i in range(n - 1):
        u = i / (n - 1)
        body |= capsule(P[i, 0], P[i, 1], P[i + 1, 0], P[i + 1, 1], rad(u), rad((i + 1) / (n - 1)))
    for k in range(1, n_pl):
        i = k * 4
        u = i / (n - 1)
        r = rad(u)
        if r < 2.6:
            continue
        c = curv[i]
        side = 1.0 if c < 0 else -1.0                      # outside of the bend
        open_ = np.clip((abs(c) - 0.006) / 0.03, 0, 1) * slit_gain
        ox, oy = P[i] + nor[i] * side * r
        # every plate edge shows as a notch on the outside: the body steps like a shutter
        notch |= disc(ox + tang[i, 0] * 1.2, oy + tang[i, 1] * 1.2, 1.3)
        if open_ > 0.2:
            ln = 1.5 + 3.0 * open_
            a = P[i] + nor[i] * side * (r - 0.3)
            b = P[i] + nor[i] * side * (r - 0.3 - ln)
            slits |= line1(a[0], a[1], b[0], b[1])
            if open_ > 0.55:
                sdim |= line1(a[0] + tang[i, 0], a[1] + tang[i, 1], b[0] + tang[i, 0] * 1.4, b[1] + tang[i, 1] * 1.4)
    body &= ~notch
    # head: blunt, with one vertical slot
    hx, hy = P[0]
    tx, ty = tang[0]
    slot = line1(hx + tx * 1.0 - nor[0, 0] * 2.5, hy + ty * 1.0 - nor[0, 1] * 2.5,
                 hx + tx * 1.0 + nor[0, 0] * 2.5, hy + ty * 1.0 + nor[0, 1] * 2.5)
    barb = _empty()
    for s_, l_ in ((-1, 13), (0, 9), (1, 12)):
        bx0, by0 = hx - tx * 3 + nor[0, 0] * s_ * 3.5, hy - ty * 3 + nor[0, 1] * s_ * 3.5
        barb |= path1([(bx0, by0), (bx0 - tx * l_ * 0.5 + nor[0, 0] * s_ * 3, by0 - ty * l_ * 0.5 + nor[0, 1] * s_ * 3 + 1),
                       (bx0 - tx * l_ + nor[0, 0] * s_ * 4, by0 - ty * l_ + nor[0, 1] * s_ * 4 + 4)])
    # tail threads
    ex, ey = P[-1]
    etx, ety = tang[-1]
    thr_ = _empty()
    for s_, l_ in ((-1, 16), (1, 22)):
        thr_ |= path1([(ex, ey), (ex + etx * l_ * 0.5 + nor[-1, 0] * s_ * 2, ey + ety * l_ * 0.5 + nor[-1, 1] * s_ * 2),
                       (ex + etx * l_ + nor[-1, 0] * s_ * 5, ey + ety * l_ + nor[-1, 1] * s_ * 5 + 3)])
    return {'body': body | barb | thr_, 'mass': body, 'slits': slits & body, 'slits_dim': sdim & body & ~slits,
            'slot': slot & body, 'threads': barb | thr_, 'spine': P, 'length': length}
