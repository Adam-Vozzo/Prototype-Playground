"""
How a car stands, seen from the chase camera: a tail short and high enough that the back tyres show under it.
`tuck` shortens the overhang behind the rear arch, then cuts the lower corners away behind each tyre, leaving a dark valance between them.
"""
import numpy as np
from kit import Soup, border, total, walls

#          overhang kept, height of the corner at the tail
STANCE = {'hachi': (.64, .495), 'kitsune': (.64, .49), 'suisei': (.70, .485), 'raijin': (.56, .52), 'hako': (.86, .435), 'shiro': (.66, .495), 'oukan': (.54, .54), 'kaku': (.64, .50)}
STANCE.update(tsubame=(.64, .485), tatsu=(.62, .50))
STANCE.update(arashi=(.62, .50), oni=(.72, .48), tento=(.84, .435), mame=(.72, .44))
GROW = 1.07     # the back tyres are drawn a little bigger and wider than the front

def split(soup, n, d):
    """The triangles on either side of the plane n·p = d: (n·p > d, the rest)."""
    out = ([], [], []), ([], [], [])
    S = soup.P @ np.asarray(n, float) - d
    for P, N, t, s in zip(soup.P, soup.N, soup.tag, S):
        if (s >= -1e-6).all(): a = out[0]; a[0].append(P); a[1].append(N); a[2].append(t); continue
        if (s <= 1e-6).all(): a = out[1]; a[0].append(P); a[1].append(N); a[2].append(t); continue
        for sign, a in ((1, out[0]), (-1, out[1])):
            pts = []
            for i in range(3):
                j = (i + 1) % 3; p, q = s[i] * sign, s[j] * sign
                if p >= 0: pts.append((P[i], N[i]))
                if p * q < 0: k = p / (p - q); m = N[i] + (N[j] - N[i]) * k; pts.append((P[i] + (P[j] - P[i]) * k, m / max(1e-9, np.linalg.norm(m))))
            for i in range(1, len(pts) - 1): a[0].append([pts[0][0], pts[i][0], pts[i + 1][0]]); a[1].append([pts[0][1], pts[i][1], pts[i + 1][1]]); a[2].append(t)
    return tuple(Soup(*a) for a in out)

def tuck(cid, c):
    keep, yb = STANCE[cid]; info = c['info']; AR, R = info['axles'][1], info['tyre']; info['grow'] = GROW; info['wide'] = [info['wide'][0], round(info['wide'][1] * 1.13, 3)]; z0 = AR + R + .075
    def warp(s):
        P, N = s.P.copy(), s.N.copy(); m = P[..., 2] > z0; P[..., 2] = np.where(m, z0 + (P[..., 2] - z0) * keep, P[..., 2]); N[..., 2] = np.where(m, N[..., 2] / keep, N[..., 2]); N /= np.maximum(1e-9, np.linalg.norm(N, axis=2, keepdims=True)); return Soup(P, N, s.tag)
    wz = lambda z: z0 + (z - z0) * keep if z > z0 else z
    g = {k: ((warp(s), sym) if k not in ('wheel', 'fast') else (s, sym)) for k, (s, sym) in c['groups'].items()}
    old = info['tail'][2]; info['tail'] = [*info['tail'][:2], wz(old)]; info['exhaust'] = [[x, y, wz(z) + .02] for x, y, z in info['exhaust']]
    if 'lantern' in info: info['lantern'][2] = wz(info['lantern'][2])
    info['size'] = [*info['size'][:2], info['size'][2] - (old - wz(old))]
    # tail pipes come out from under the higher tail, not from thin air below it
    o, sym = g['one']; m = o.P.mean(1); up = np.zeros(len(o))
    for x, y, z in info['exhaust']: near_ = (np.hypot(np.abs(m[:, 0]) - abs(x), m[:, 1] - y) < .13) & (m[:, 2] > z0 - .3); up = np.maximum(up, np.where(near_ & np.isin([t.split('@')[0] for t in o.tag], ('pipe', 'soot', 'chrome')), max(0, .315 - y), 0))
    P = o.P.copy(); P[..., 1] += up[:, None]; P[..., 2] -= (up > 0)[:, None] * .05; g['one'] = (Soup(P, o.N, o.tag), sym); info['exhaust'] = [[x, max(y, .315), z - .05] for x, y, z in info['exhaust']]
    # planes: behind the tyre; under a line rising to the tail; outside a slanting edge
    z1 = AR + R + .015; zb = info['tail'][2]; y1 = .30; k = (yb - y1) / (zb - z1); xin = info['track'][1] - .185; sl = .9
    planes = [((0, 0, 1), z1), ((0, -1, k), k * z1 - y1), ((1, -sl, 0), xin + .02 - sl * yb)]
    s = g['body'][0]; far, near = split(s, *planes[0]); low, high = split(far, *planes[1]); gone, mid = split(low, *planes[2])
    mid.tag = ['under' if t.split('@')[0] in ('paint', 'paint2', 'trim', 'soft') else t for t in mid.tag]     # what's left hanging between the tyres is black, not body colour: all that's under the rising line, so its edge is as straight as the cut
    # the middle hangs lower than the corners, but never lower than you'd want over a speed bump
    lowest = .355; tail_, rest = split(total(high, mid), (0, 0, 1), z1 - .002); hang, _ = split(tail_, (0, 1, 0), lowest); lid = [k_ for k_ in border(hang) if abs(k_[0][1] - lowest) < 2e-4 and abs(k_[1][1] - lowest) < 2e-4]
    s = total(near, rest, hang, walls(lid, lambda p, n: np.array([-p[0], 0, 0]), 'under')); on = lambda p, q: abs(p @ np.array(q[0], float) - q[1]) < 2e-4; e = border(s)
    under = [k_ for k_ in e if on(k_[0], planes[1]) and on(k_[1], planes[1])]; side = [k_ for k_ in e if on(k_[0], planes[2]) and on(k_[1], planes[2])]
    s = total(s, walls(under, lambda p, n: np.array([min(0, xin - .02 - p[0]), 0, 0]), 'under'), walls(side, lambda p, n: np.array([0, 0, min(0, z1 - p[2])]), 'under'))
    g['body'] = (s, True); c['groups'] = g; return c
