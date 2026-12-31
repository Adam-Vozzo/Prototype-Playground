"""
Take out triangles that don't show. Slicing panels along windows and lamps leaves many needless points: remove each one whose
going moves neither the surface, nor an edge between colours, nor the shading by more than a little.
"""
import math
import numpy as np
from kit import Soup, _weld

def slim(soup, dist=.0010, bend=2.5, edge=.0007, passes=6):
    if len(soup) < 20: return soup
    cosb = math.cos(math.radians(bend)); ids = _weld(soup.P, 1e-4); pos = {}
    for k in range(len(ids)):
        for c in range(3): pos.setdefault(int(ids[k, c]), tuple(map(float, soup.P[k, c])))
    faces = {}; around = {}
    for k in range(len(ids)):
        t = [int(i) for i in ids[k]]
        if len(set(t)) < 3: continue
        faces[k] = [t, [tuple(map(float, n)) for n in soup.N[k]], soup.tag[k]]
        for i in t: around.setdefault(i, set()).add(k)
    sub = lambda a, b: (a[0] - b[0], a[1] - b[1], a[2] - b[2]); dot = lambda a, b: a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
    cross = lambda a, b: (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])
    def corner(k, v): return faces[k][1][faces[k][0].index(v)]
    def hard(u, v):
        """Is the edge u–v a border: of colour, of the sheet, or a crease?"""
        f = [k for k in around[u] if k in around[v]]
        if len(f) != 2: return True
        a, b = f
        if faces[a][2] != faces[b][2]: return True
        return dot(corner(a, u), corner(b, u)) < .995 or dot(corner(a, v), corner(b, v)) < .995
    def segd(p, a, b):
        ab = sub(b, a); t = max(0, min(1, dot(sub(p, a), ab) / max(1e-12, dot(ab, ab)))); q = (a[0] + ab[0] * t - p[0], a[1] + ab[1] * t - p[1], a[2] + ab[2] * t - p[2]); return math.sqrt(dot(q, q)), t
    def attempt(u):
        fs = around[u]
        if not fs: return False
        nb = set(); [nb.update(faces[k][0]) for k in fs]; nb.discard(u); H = [v for v in nb if hard(u, v)]
        if H:
            if len(H) != 2: return False
            d, t = segd(pos[u], pos[H[0]], pos[H[1]])
            if d > edge or t in (0, 1): return False
            cand = H
        else: cand = nb
        best = None; pu = pos[u]
        for v in cand:
            stay = [k for k in fs if v not in faces[k][0]]; gone = [k for k in fs if v in faces[k][0]]
            if not stay or len(gone) > 2: continue
            # no pinching: the only shared neighbours are the ones across the vanishing faces
            nv = set(); [nv.update(faces[k][0]) for k in around[v]]
            if len((nb & nv) - {v}) != len(gone): continue
            cost, new, ok, close = 0, [], True, 9
            for k in stay:
                t, n, tag = faces[k]; i = t.index(u); c = None
                for g in around[v]:
                    if faces[g][2] == tag:
                        m = corner(g, v); q = dot(m, n[i])
                        if c is None or q > c[0]: c = (q, m)
                if c is None or (c[0] < cosb and not H) or (H and c[0] < .97): ok = False; break
                q = list(t); q[i] = v; a, b, d_ = pos[q[0]], pos[q[1]], pos[q[2]]; o = cross(sub(pos[t[1]], pos[t[0]]), sub(pos[t[2]], pos[t[0]])); w = cross(sub(b, a), sub(d_, a)); lo, lw = math.sqrt(dot(o, o)), math.sqrt(dot(w, w))
                e = max(dot(sub(b, a), sub(b, a)), dot(sub(d_, a), sub(d_, a)), dot(sub(d_, b), sub(d_, b)))
                if lw < 1e-9 or lw / e < .012 or dot(o, w) < (.94 if not H else .90) * lo * lw: ok = False; break
                h = abs(dot(w, sub(pu, a))) / lw; m = list(n); m[i] = c[1]
                # is u over this new face? then compare height and shading there
                e0, e1, e2 = sub(b, a), sub(d_, a), sub(pu, a); d00, d01, d11, d20, d21 = dot(e0, e0), dot(e0, e1), dot(e1, e1), dot(e2, e0), dot(e2, e1); D = d00 * d11 - d01 * d01
                y, z = (d11 * d20 - d01 * d21) / D, (d00 * d21 - d01 * d20) / D; x = 1 - y - z
                if min(x, y, z) > -.02:
                    nn = tuple(m[0][j] * x + m[1][j] * y + m[2][j] * z for j in range(3)); l = math.sqrt(dot(nn, nn)) or 1; s = dot(nn, n[i]) / l; close = min(close, h)
                    if s < cosb: ok = False; break
                    cost = max(cost, (1 - s) / (1 - cosb))
                elif h > dist * 4: ok = False; break
                new.append((k, q, m))
            if not ok or (close > dist and not H) or (close < 9 and close > dist): continue
            cost += (0 if close == 9 else close / dist) + .02 * math.sqrt(dot(sub(pos[v], pu), sub(pos[v], pu)))
            if best is None or cost < best[0]: best = (cost, v, new, gone)
        if best is None: return False
        _, v, new, gone = best
        for k in gone:
            for i in faces[k][0]: around[i].discard(k)
            del faces[k]
        for k, q, m in new: faces[k][0], faces[k][1] = q, m; around[v].add(k)
        around[u] = set(); return True
    for _ in range(passes):
        n = sum(attempt(u) for u in sorted(around, key=lambda i: len(around[i])))
        if n < len(around) * .004: break
    ks = sorted(faces); return Soup([[pos[i] for i in faces[k][0]] for k in ks], [faces[k][1] for k in ks], [faces[k][2] for k in ks])
