"""Shared proportions and signed-distance helpers for the Carve rider.

Axes: +X is where the chest faces, +Y is the rider's left (the board's long axis), +Z is up.
Units are metres and the board's deck is z = 0. The rest pose is a relaxed riding stance, so
the simulated folds are already right for the pose the game shows most.
"""
import numpy as np

V = lambda *a: np.array(a, float)
THIGH, SHIN, UPPER, FORE = 0.43, 0.42, 0.285, 0.255


def unit(v):
    return v / np.linalg.norm(v)


def ik(a, c, la, lb, pole):
    """Middle joint of a two-bone chain from a to c."""
    d = c - a
    n = min(np.linalg.norm(d), (la + lb) * 0.999)
    u = unit(d)
    x = (la * la - lb * lb + n * n) / (2 * n)
    p = pole - u * pole.dot(u)
    return a + u * x + unit(p) * np.sqrt(max(la * la - x * x, 0))


def joints():
    J = dict(pelvis=V(-0.06, 0, 0.83), spine=V(-0.055, 0, 0.97), chest=V(-0.02, 0, 1.15),
             neck=V(0.02, 0, 1.415), head=V(0.045, 0, 1.50), crown=V(0.055, 0, 1.75))
    for s, k in ((1, 'L'), (-1, 'R')):
        J['hip' + k] = V(-0.06, 0.095 * s, 0.80)
        J['ankle' + k] = V(-0.03, 0.27 * s, 0.115)
        J['toe' + k] = V(0.13, 0.285 * s, 0.045)
        J['knee' + k] = ik(J['hip' + k], J['ankle' + k], THIGH, SHIN, V(1, 0.35 * s, 0))
        J['clav' + k] = V(-0.01, 0.05 * s, 1.385)
        J['shoulder' + k] = V(-0.02, 0.19 * s, 1.365)
        J['elbow' + k] = J['shoulder' + k] + unit(V(0.02, 0.60 * s, -0.80)) * UPPER
        J['wrist' + k] = J['elbow' + k] + unit(V(0.42, 0.36 * s, -0.83)) * FORE
        J['fingers' + k] = J['wrist' + k] + unit(V(0.45, 0.22 * s, -0.86)) * 0.17
    return J


def capsule(P, a, b, ra, rb):
    ab = b - a
    t = np.clip(((P - a) @ ab) / ab.dot(ab), 0, 1)
    return np.linalg.norm(P - a - t[..., None] * ab, axis=-1) - (ra + (rb - ra) * t)


def ellipsoid(P, c, r, R=None):
    q = P - c
    if R is not None:
        q = q @ R
    k0 = np.linalg.norm(q / r, axis=-1)
    k1 = np.linalg.norm(q / (r * r), axis=-1)
    return np.where(k1 > 1e-9, k0 * (k0 - 1) / np.maximum(k1, 1e-9), -np.min(r))


def box(P, c, h, r=0.0, R=None):
    q = P - c
    if R is not None:
        q = q @ R
    q = np.abs(q) - (h - r)
    return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r


def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)


def smax(a, b, k):
    return -smin(-a, -b, k)


def frame(x, up):
    """Column basis with local X along x and Z near up."""
    x = unit(x)
    y = unit(np.cross(up, x))
    return np.stack([x, y, np.cross(x, y)], 1)


def mesh_sdf(f, lo, hi, h):
    """Marching cubes over f, returning verts and triangles."""
    from skimage.measure import marching_cubes
    lo, hi = np.array(lo, float), np.array(hi, float)
    n = np.ceil((hi - lo) / h).astype(int) + 1
    g = [lo[i] + np.arange(n[i]) * h for i in range(3)]
    D = np.empty(n, np.float32)
    Y, Z = np.meshgrid(g[1], g[2], indexing='ij')
    for i, x in enumerate(g[0]):
        D[i] = f(np.stack([np.full_like(Y, x), Y, Z], -1))
    v, t, _, _ = marching_cubes(D, 0, spacing=(h, h, h))
    return v + lo, t


def body_sdf(P, J, grow=0.0):
    """The body under the clothes. Only the cloth simulation sees it."""
    d = capsule(P, J['pelvis'] + V(0, .05, 0), J['pelvis'] - V(0, .05, 0), .115, .115)
    d = smin(d, ellipsoid(P, J['spine'], V(.105, .15, .16)), .08)
    d = smin(d, ellipsoid(P, J['chest'] + V(.005, 0, .06), V(.125, .175, .19)), .07)
    d = smin(d, capsule(P, J['neck'] - V(0, 0, .05), J['head'], .06, .058), .05)
    for k in 'LR':
        d = smin(d, capsule(P, J['clav' + k], J['shoulder' + k], .062, .07), .05)
        d = smin(d, capsule(P, J['shoulder' + k], J['elbow' + k], .062, .048), .03)
        d = smin(d, capsule(P, J['elbow' + k], J['wrist' + k], .048, .036), .02)
        d = smin(d, capsule(P, J['hip' + k], J['knee' + k], .098, .068), .05)
        d = smin(d, capsule(P, J['knee' + k], J['ankle' + k], .066, .062), .03)
    return d - grow
