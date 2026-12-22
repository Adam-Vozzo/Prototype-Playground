"""Signed distance field evaluator for the cat: ellipsoids and round cones, blended in groups,
then carved by cuts (mouth, nostrils). Everything is centimetres, Y up, +Z = nose.

A posed cat is the same list of primitives with each one carried by its bone, so any pose has an
exact, smoothly blended surface to project the skinned mesh onto (see bake.py).
"""
import numpy as np
from numba import njit, prange

ELL, CONE = 0, 1
# Row layout: 0 type, 1 group, 2 k, 3 cut?, 4..6 centre/a, 7..15 rotation rows / (7..9 b), 16..18 radii / (16 ra, 17 rb), 19 id
ROW = 20


@njit(cache=True, fastmath=True, inline='always')
def smin(a, b, k):
    h = max(k - abs(a - b), 0.0)
    return min(a, b) - h * h * 0.25 / k


@njit(cache=True, fastmath=True, inline='always')
def prim(r, x, y, z):
    px, py, pz = x - r[4], y - r[5], z - r[6]
    if r[0] == 1:
        bx, by, bz = r[7] - r[4], r[8] - r[5], r[9] - r[6]
        ra, rb = r[16], r[17]
        l2 = bx * bx + by * by + bz * bz
        rr = ra - rb
        a2 = l2 - rr * rr
        il2 = 1.0 / l2
        yy = px * bx + py * by + pz * bz
        zz = yy - l2
        qx, qy, qz = px * l2 - bx * yy, py * l2 - by * yy, pz * l2 - bz * yy
        x2 = qx * qx + qy * qy + qz * qz
        y2 = yy * yy * l2
        z2 = zz * zz * l2
        k = np.sign(rr) * rr * rr * x2
        if np.sign(zz) * a2 * z2 > k:
            return np.sqrt(x2 + z2) * il2 - rb
        if np.sign(yy) * a2 * y2 < k:
            return np.sqrt(x2 + y2) * il2 - ra
        return (np.sqrt(x2 * a2 * il2) + yy * rr) * il2 - ra
    u = px * r[7] + py * r[8] + pz * r[9]
    v = px * r[10] + py * r[11] + pz * r[12]
    w = px * r[13] + py * r[14] + pz * r[15]
    if r[0] == 0:
        a, b, c = u / r[16], v / r[17], w / r[18]
        k0 = np.sqrt(a * a + b * b + c * c)
        a, b, c = a / r[16], b / r[17], c / r[18]
        k1 = np.sqrt(a * a + b * b + c * c)
        if k1 < 1e-9:
            return -min(r[16], min(r[17], r[18]))
        return k0 * (k0 - 1.0) / k1
    return 1e3


@njit(cache=True, fastmath=True)
def sdf(P, G, x, y, z):
    """P rows sorted by group; G[g] = blend radius of group g into the body."""
    d = 1e3
    g = -1.0
    acc = 1e3
    n = P.shape[0]
    for i in range(n):
        if P[i, 3] != 0:
            continue
        if P[i, 1] != g:
            if g >= 0:
                d = smin(d, acc, G[int(g)])
            g = P[i, 1]
            acc = 1e3
        acc = smin(acc, prim(P[i], x, y, z), P[i, 2])
    d = smin(d, acc, G[int(g)])
    for i in range(n):
        if P[i, 3] != 0:
            c = -prim(P[i], x, y, z)
            d = -smin(-d, -c, P[i, 2])
    return d


@njit(cache=True, fastmath=True)
def cut_id(P, x, y, z):
    """Which cut (its id) this surface point belongs to, or -1 for outer skin."""
    best, bid = 0.035, -1
    for i in range(P.shape[0]):
        if P[i, 3] != 0:
            d = abs(prim(P[i], x, y, z))
            if d < best:
                best, bid = d, int(P[i, 19])
    return bid


@njit(cache=True, fastmath=True)
def grad(P, G, x, y, z, e=0.012):
    a = sdf(P, G, x + e, y - e, z - e)
    b = sdf(P, G, x - e, y - e, z + e)
    c = sdf(P, G, x - e, y + e, z - e)
    d = sdf(P, G, x + e, y + e, z + e)
    s = 1.0 / (4 * e)
    return (a - b - c + d) * s, (-a - b + c + d) * s, (-a + b - c + d) * s


@njit(parallel=True, cache=True, fastmath=True)
def eval_grid(P, G, ox, oy, oz, h, nx, ny, nz):
    out = np.empty((nx, ny, nz), np.float32)
    for i in prange(nx):
        for j in range(ny):
            for k in range(nz):
                out[i, j, k] = sdf(P, G, ox + i * h, oy + j * h, oz + k * h)
    return out


@njit(parallel=True, cache=True, fastmath=True)
def eval_points(P, G, V):
    n = V.shape[0]
    d = np.empty(n)
    g = np.empty((n, 3))
    c = np.empty(n, np.int64)
    for i in prange(n):
        x, y, z = V[i]
        d[i] = sdf(P, G, x, y, z)
        g[i, 0], g[i, 1], g[i, 2] = grad(P, G, x, y, z)
        c[i] = cut_id(P, x, y, z)
    return d, g, c


@njit(parallel=True, cache=True, fastmath=True)
def march(P, G, eyes, cam, right, up, fwd, fov, w, h, tmax):
    """Clay render of the field: rgb plus a quick AO, for looking at the sculpt without meshing it."""
    img = np.zeros((h, w, 3), np.float32)
    f = 1.0 / np.tan(fov * 0.5)
    lx, ly, lz = 0.45, 0.75, 0.48
    for j in prange(h):
        for i in range(w):
            sx = (2 * (i + 0.5) / w - 1) * w / h
            sy = 1 - 2 * (j + 0.5) / h
            dx = right[0] * sx + up[0] * sy + fwd[0] * f
            dy = right[1] * sx + up[1] * sy + fwd[1] * f
            dz = right[2] * sx + up[2] * sy + fwd[2] * f
            n = 1 / np.sqrt(dx * dx + dy * dy + dz * dz)
            dx *= n; dy *= n; dz *= n
            t = 0.0
            hit = 0
            for s in range(110):
                x, y, z = cam[0] + dx * t, cam[1] + dy * t, cam[2] + dz * t
                d = sdf(P, G, x, y, z)
                e = 1e3
                for q in range(eyes.shape[0]):
                    e = min(e, np.sqrt((x - eyes[q, 0]) ** 2 + (y - eyes[q, 1]) ** 2 + (z - eyes[q, 2]) ** 2) - eyes[q, 3])
                m = min(d, e)
                if m < 0.004:
                    hit = 2 if e < d else 1
                    break
                t += m * 0.85
                if t > tmax:
                    break
            if hit == 0:
                img[j, i] = 0.23
                continue
            if hit == 2:
                bq = 0
                for q in range(eyes.shape[0]):
                    if abs(np.sqrt((x - eyes[q, 0]) ** 2 + (y - eyes[q, 1]) ** 2 + (z - eyes[q, 2]) ** 2) - eyes[q, 3]) < 0.02:
                        bq = q
                nx, ny, nz = x - eyes[bq, 0], y - eyes[bq, 1], z - eyes[bq, 2]
                nl = 1 / np.sqrt(nx * nx + ny * ny + nz * nz)
                nx *= nl; ny *= nl; nz *= nl
                a = nx * eyes[bq, 4] + ny * eyes[bq, 5] + nz * eyes[bq, 6]
                cr, cg, cb = (0.02, 0.02, 0.02) if a > 0.93 else (0.45, 0.55, 0.16)
            else:
                nx, ny, nz = grad(P, G, x, y, z)
                nl = 1 / np.sqrt(nx * nx + ny * ny + nz * nz)
                nx *= nl; ny *= nl; nz *= nl
                c = cut_id(P, x, y, z)
                cr, cg, cb = (0.62, 0.58, 0.54) if c < 0 else (0.5, 0.2, 0.2)
            occ = 0.0
            sc = 1.0
            for s in range(5):
                hh = 0.1 + 0.45 * s
                occ += (hh - sdf(P, G, x + nx * hh, y + ny * hh, z + nz * hh)) * sc
                sc *= 0.6
            ao = min(1.0, max(0.15, 1 - 0.5 * occ))
            dif = max(0.0, nx * lx + ny * ly + nz * lz)
            amb = 0.35 + 0.25 * ny
            rim = max(0.0, -nx * 0.7 + nz * -0.5) * 0.25
            l = (dif * 0.95 + amb + rim) * ao
            img[j, i, 0] = cr * l; img[j, i, 1] = cg * l; img[j, i, 2] = cb * l
    return img
