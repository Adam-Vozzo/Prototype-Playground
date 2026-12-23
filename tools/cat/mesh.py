"""Field -> adaptive triangle mesh, the separately built ears, and a tiny rasteriser for checking results."""
import numpy as np
from numba import njit, prange
from skimage.measure import marching_cubes
import pymeshlab as ml
import anatomy as an
from field import sdf, eval_points

A = np.array
HEAD = an.HEAD


@njit(parallel=True, cache=True, fastmath=True)
def eval_blocks(P, G, o, h, nx, ny, nz, B=8):
    """Grid of distances; blocks that can't contain the surface get one coarse value."""
    out = np.empty((nx, ny, nz), np.float32)
    half = h * B * 0.5
    reach = half * 1.75 * 1.35
    for bi in prange((nx + B - 1) // B):
        for bj in range((ny + B - 1) // B):
            for bk in range((nz + B - 1) // B):
                i0, j0, k0 = bi * B, bj * B, bk * B
                d = sdf(P, G, o[0] + i0 * h + half, o[1] + j0 * h + half, o[2] + k0 * h + half)
                near = abs(d) < reach
                for i in range(i0, min(i0 + B, nx)):
                    for j in range(j0, min(j0 + B, ny)):
                        for k in range(k0, min(k0 + B, nz)):
                            out[i, j, k] = sdf(P, G, o[0] + i * h, o[1] + j * h, o[2] + k * h) if near else d
    return out


def neighbours(F, n):
    """CSR vertex adjacency."""
    e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]])
    e = np.unique(e, axis=0)
    ptr = np.zeros(n + 1, np.int64); np.add.at(ptr, e[:, 0] + 1, 1)
    return np.cumsum(ptr), e[:, 1]


@njit(cache=True)
def average(ptr, idx, V):
    out = V.copy()
    for i in range(len(ptr) - 1):
        n = ptr[i + 1] - ptr[i]
        if n:
            for c in range(V.shape[1]):
                s = 0.0
                for q in range(ptr[i], ptr[i + 1]): s += V[idx[q], c]
                out[i, c] = s / n
    return out


def normals(V, F):
    fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    N = np.zeros_like(V)
    for c in range(3): np.add.at(N, F[:, c], fn)
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)


def project(P, G, V, steps=3, limit=0.5):
    for _ in range(steps):
        d, g, _c = eval_points(P, G, V)
        l = np.linalg.norm(g, axis=1, keepdims=True)
        V = V - np.clip(d, -limit, limit)[:, None] * g / np.maximum(l, 0.35) / np.maximum(l, 0.35).clip(None, 1.0)
    return V


def relax(P, G, V, F, it=6, lam=0.45, fixed=None):
    """Even out the triangles along the surface without leaving it."""
    ptr, idx = neighbours(F, len(V))
    for _ in range(it):
        D = average(ptr, idx, V) - V
        N = normals(V, F)
        D -= N * (D * N).sum(1, keepdims=True)
        if fixed is not None: D[fixed] = 0
        V = project(P, G, V + lam * D, 1)
    return V


def body(fl):
    h = 0.13
    lo, hi = A([-7.6, -0.3, -43.5]), A([7.6, 35.6, 27.0])
    n = np.ceil((hi - lo) / h).astype(int)
    g = eval_blocks(fl.P, fl.G, lo, h, *n)
    V, F, _, _ = marching_cubes(g, 0.0)
    V = V * h + lo
    F = F[:, ::-1] if np.sum(np.cross(V[F[:, 0]], V[F[:, 1]]) * V[F[:, 2]]) < 0 else F
    ms = ml.MeshSet(verbose=False)
    ms.add_mesh(ml.Mesh(V, F))
    ms.meshing_remove_connected_component_by_face_number(mincomponentsize=2000)
    L = ml.PureValue
    H = an.HEAD
    head = f'((z0>{H[2]-7.5}) && (y0>{H[1]-5.2}))'
    face = f'((z0>{H[2]-1.6}) && (y0>{H[1]-4.4}) && (y0<{H[1]+2.2}))'
    paws = '(y0<2.9)'
    legs = '((y0<14) && (y0>=2.9))'
    tail = '(z0<-17)'
    e = an.eye_centre(1)
    eyes = f'(((abs(x0)-{e[0]})^2+(y0-{e[1]})^2+(z0-{e[2]+.4})^2)<1.95)'
    nose = f'((abs(x0)<1.0) && (z0>{H[2]+1.75}) && (y0<{H[1]-.75}))'
    lips = f'((abs(x0)<1.9) && (z0>{H[2]+.2}) && (y0<{H[1]-1.9}))'
    fine = f'({eyes}||{nose}||{lips})'
    b = an.ear_frame(1)[0] - an.ear_frame(1)[2] * .6
    ears = f'(((abs(x0)-{b[0]})^2+(y0-{b[1]})^2+(z0-{b[2]})^2)<4.4)'
    def go(cond, t, it):
        ms.compute_selection_by_condition_per_face(condselect=cond)
        ms.meshing_isotropic_explicit_remeshing(iterations=it, targetlen=L(t), selectedonly=True, checksurfdist=False, featuredeg=180)
    # coarse first, everywhere; then refine what matters
    go('(y0>-99)', 0.30, 3)
    go(f'(({head}||{paws}||{legs}||{tail})==0)', 0.56, 5)
    go(f'({legs}) && (({head})==0)', 0.52, 5)
    go(f'({tail})', 0.52, 5)
    go(f'({head}) && (({face})==0)', 0.42, 5)
    go(f'({paws})', 0.27, 4)
    go(f'({face}) && (({fine})==0)', 0.21, 4)
    go(ears, 0.17, 4)
    go(fine, 0.12, 5)
    m = ms.current_mesh()
    V, F = m.vertex_matrix(), m.face_matrix()
    V = project(fl.P, fl.G, V, 4)
    V = relax(fl.P, fl.G, V, F, 6)
    return open_eyes(fl, V, F)


def open_eyes(fl, V, F):
    """Cut each eye along its exact lid line and turn the rim inwards so the lid has thickness."""
    inner = []
    for s in (1, -1):
        def onto(ids, it):
            for _ in range(it):
                p = V[ids]; e = 1e-3
                g = np.stack([(an.almond(p + e * d, s) - an.almond(p - e * d, s)) / (2 * e) for d in np.eye(3)], 1)
                V[ids] = p - (an.almond(p, s) / np.maximum((g * g).sum(1), .2))[:, None] * g * .9
                d = V[ids] - an.eye_centre(s); V[ids] = an.eye_centre(s) + d * (an.LID_R + .02) / np.linalg.norm(d, axis=1, keepdims=True)
        # the skin settles onto the eyeball instead of standing off it like a ledge
        a = np.maximum(an.almond(V, s, 4.0), 0); d = V - an.eye_centre(s); r = np.linalg.norm(d, axis=1)
        cap = np.where(a < 8, an.LID_R + .03 + .8 * a + 1.1 * a * a, 99)
        V = an.eye_centre(s) + d * np.minimum(1, cap / r)[:, None]
        a = an.almond(V, s)
        el = np.linalg.norm(V[F] - V[np.roll(F, -1, 1)], axis=2).min(1)
        near = np.full(len(V), 9.0); np.minimum.at(near, F.ravel(), np.repeat(el, 3))
        pick = np.where(np.abs(a) < near * 0.42)[0]; onto(pick, 8)
        a = an.almond(V, s); a[pick] = 0; a[np.abs(a) < 0.004] = 0
        # split every edge that still crosses the lid line
        add, mid = [], {}
        def cut(i, j):
            k = (min(i, j), max(i, j))
            if k not in mid:
                lo, hi = V[i], V[j]
                sa = np.sign(a[i])
                for _ in range(14):
                    c = (lo + hi) / 2
                    if np.sign(an.almond(c[None], s)[0]) == sa: lo = c
                    else: hi = c
                mid[k] = len(V) + len(add); add.append((lo + hi) / 2)
            return mid[k]
        out = []
        for t in F:
            q = np.sign(a[t])
            if (q > 0).all() or (abs(a[t]) > 3).any(): out.append(tuple(t)); continue
            if q.max() <= 0: continue
            if q.min() >= 0: out.append(tuple(t)); continue
            poly = []
            for x in range(3):
                i0, i1 = t[x], t[(x + 1) % 3]
                if a[i0] >= 0: poly.append(i0)
                if a[i0] * a[i1] < 0: poly.append(cut(i0, i1))
            out += [(poly[0], poly[x], poly[x + 1]) for x in range(1, len(poly) - 1)]
        if add: V = np.concatenate([V, add])
        V, F, used = compact(V, A(out), np.ones(len(out), bool))
        inner = list(np.searchsorted(used, inner)) if inner else []      # the first eye's rim, renumbered
        # rim loop
        e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]])
        have = set(map(tuple, e)); rim = [(x, y) for x, y in have if (y, x) not in have]
        E = an.eye_centre(s)
        rim = [(x, y) for x, y in rim if np.linalg.norm(V[x] - E) < 2.6]
        for _ in range(4):                             # even spacing along the rim
            nb = {}
            for x, y in rim: nb.setdefault(x, []).append(y); nb.setdefault(y, []).append(x)
            k = A(list(nb)); V[k] = V[k] * .5 + .5 * A([V[nb[x]].mean(0) for x in nb]); onto(k, 3)
        ids = sorted({x for x, _ in rim}); new = {x: len(V) + k for k, x in enumerate(ids)}
        P = V[ids]; d = P - E; l = np.linalg.norm(d, axis=1, keepdims=True)
        V = np.concatenate([V, E + d / l * (an.EYE_R - 0.03)])
        F = np.concatenate([F, [(y, x, new[x]) for x, y in rim], [(y, new[x], new[y]) for x, y in rim]])
        inner += list(new.values())
    return V, F, np.array(inner)


def compact(V, F, keep):
    F = F[keep]
    used = np.unique(F); m = np.full(len(V), -1); m[used] = np.arange(len(used))
    return V[used], m[F], used


def ear(s, fl, folded=0.0, face=1.0, na=17, nt=18):
    """A cupped triangle: front (inner) and back sheets sharing their rim, rooted on the skull.
    Its foot follows the head it stands on: the back flares out to lie flush with it, and the lining
    runs down into the hollow. The same call for another breed's head gives matching vertices.
    Returns V, F, height up the ear 0..1, across -1..1, inner 0..1."""
    base, up, fw, rt = an.ear_frame(s, face)
    H, W, th = 4.55, 2.35, 0.11
    skull = fl.P[fl.P[:, 3] == 0]                  # the head before anything is carved out of it
    crease = None                                  # height of the fold across the ear, once it's known where the foot is
    def surf(a, t, side):
        tip = np.clip(t, 0, 1)
        w = W * (1 - tip ** 1.55) ** 0.74 * (1 + 0.10 * np.sin(np.pi * tip))
        phi = np.radians(82 - 52 * tip); rho = w / np.sin(phi)
        x = rho * np.sin(a * phi)
        f = -rho * (np.cos(a * phi) - np.cos(phi)) * 0.92
        edge = np.maximum(1 - a * a, 0) ** 0.5 * (1 - tip ** 6)
        f = f + (1 if side else -1) * th * edge * (1 - .45 * tip) - 0.55 * tip ** 2 + 0.25 * a * s * (1 - tip)
        y = H * t - 0.55 * a ** 2 * (1 - tip) * 0.9
        if crease is not None:                     # the flap lies forwards like a cap
            c, rb, th_ = np.interp(a, As, crease), 0.34, np.radians(112); k = np.maximum(0.0, y - c)
            g = np.minimum(k / (rb * th_), 1.0) * th_; q = np.maximum(0.0, k - rb * th_) * .92
            f = f * (1 - .35 * np.minimum(k, 1))
            y, f = np.minimum(y, c) + rb * np.sin(g) + q * np.cos(g) - f * np.sin(g), rb * (1 - np.cos(g)) + q * np.sin(g) + f * np.cos(g)
        return base + rt * x[..., None] + up * (y - 0.5)[..., None] + fw * f[..., None]
    u = np.linspace(0, 1, nt - 1); ts = .5 * u ** 1.25 + .5 * (1 - (1 - u) ** 1.4); As = np.sin(np.linspace(-1, 1, na) * np.pi / 2)
    dist = lambda P, V: eval_points(P, fl.G, V)[:2]
    def feet(side):
        """Each column starts where it leaves the head, or is drawn in to meet it if it never touched."""
        P = fl.P if side else skull
        tt = np.linspace(-.12, .45, 115); foot = np.zeros(na); pull = np.zeros((na, 3))
        for i, a in enumerate(As):
            d, _ = dist(P if 0 < i < na - 1 else skull, surf(np.full(len(tt), a), tt, side))
            under = np.where(d < 0)[0]
            if len(under): foot[i] = tt[under[-1]]
            else: p = surf(A([a]), A([0.]), side); pull[i] = (project(skull, fl.G, p, 8) - p)[0]
        return foot, pull
    def sheet(side, foot, pull):
        t = foot + (1 - foot) * ts[:, None]
        w = np.clip(1 - ts / .62, 0, 1) ** 2 * (1 + 2 * ts / .62)
        return surf(np.broadcast_to(As, t.shape), t, side) + pull * w[:, None, None]
    fb, ff = feet(0), feet(1)
    if folded:                                     # it folds a little way above wherever it leaves the head
        c = np.maximum(.27 * H, H * fb[0] - .5 * As ** 2 * (1 - fb[0]) + .45); c = np.convolve(np.pad(c, 2, 'edge'), [.1, .2, .4, .2, .1], 'valid')
        crease = c
    back, front = sheet(0, *fb), sheet(1, *ff)
    front[:, [0, -1]] = back[:, [0, -1]]; front[-1] = back[-1] = back[-1].mean(0)
    # flare the foot of the back sheet into a fillet, tangent to the head where it ends
    away = back[:, :] - (back[:, :1] + back[:, -1:]) / 2; away -= up * (away @ up)[..., None]
    away[:, 0] = -rt; away[:, -1] = rt
    _, g = dist(skull, back[0]); g /= np.linalg.norm(g, axis=1, keepdims=True)
    o = away[1]; o = o - g * (o * g).sum(1, keepdims=True); o /= np.linalg.norm(o, axis=1, keepdims=True)
    up_ = np.concatenate([[np.zeros(na)], np.cumsum(np.linalg.norm(np.diff(back, axis=0), axis=2), 0)])
    rf = .62 * (.55 + .45 * np.sqrt(np.maximum(1 - As ** 2, 0)))
    q = np.clip(rf - up_, 0, None); back = back + o[None] * (rf - np.sqrt(np.maximum(rf ** 2 - q ** 2, 0)))[..., None]
    back[0] = project(skull, fl.G, back[0], 8) + g * .015
    front[1:, [0, -1]] = back[1:, [0, -1]]; front[0, [0, -1]] = back[0, [0, -1]]
    front[0, 1:-1] = project(fl.P, fl.G, front[0, 1:-1], 6)
    # one more ring runs on just under the skin, so that where the ear ends it already lies like the head
    hem = project(skull, fl.G, back[0] + o * .40, 8); _, h = dist(skull, hem); hem -= h / np.linalg.norm(h, axis=1, keepdims=True) * .16
    back = np.concatenate([hem[None], back]); sunk = front[0] - up * .25 - fw * .1; sunk[[0, -1]] = hem[[0, -1]]
    front = np.concatenate([sunk[None], front]); ts = np.concatenate([[0], ts])
    V, tt, aa, inn, key = [], [], [], [], {}
    def at(side, i, j):
        k = 'tip' if j == nt - 1 else ('rim', i, j) if i in (0, na - 1) else (side, i, j)
        if k not in key:
            key[k] = len(V); V.append((front if side else back)[j, i]); tt.append(ts[j]); aa.append(As[i]); inn.append(float(side) if k[0] in (0, 1) else 0.5)
        return key[k]
    F = []
    for side in (0, 1):
        for j in range(nt - 1):
            for i in range(na - 1):
                a, b, c, d = at(side, i, j), at(side, i + 1, j), at(side, i + 1, j + 1), at(side, i, j + 1)
                for tri in ((a, b, c), (a, c, d)):
                    if len(set(tri)) == 3: F.append(tri if side else tri[::-1])
    V, F, inn = A(V), A(F), A(inn)
    if (normals(V, F)[inn == 1] @ fw).mean() < 0: F = F[:, ::-1]
    return V, F, A(tt), A(aa), inn


@njit(parallel=False, cache=True, fastmath=True)
def raster(S, F, C, w, h):
    """S: screen xy + depth; C: per-vertex colour. Plain z-buffer."""
    img = np.full((h, w, 3), 0.23, np.float32); z = np.full((h, w), 1e9)
    for f in range(len(F)):
        a, b, c = S[F[f, 0]], S[F[f, 1]], S[F[f, 2]]
        ar = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
        if ar >= 0: continue
        x0, x1 = int(max(0, min(a[0], b[0], c[0]))), int(min(w - 1, max(a[0], b[0], c[0])) + 1)
        y0, y1 = int(max(0, min(a[1], b[1], c[1]))), int(min(h - 1, max(a[1], b[1], c[1])) + 1)
        for y in range(y0, min(y1 + 1, h)):
            for x in range(x0, min(x1 + 1, w)):
                u = ((b[0] - x) * (c[1] - y) - (b[1] - y) * (c[0] - x)) / ar
                v = ((c[0] - x) * (a[1] - y) - (c[1] - y) * (a[0] - x)) / ar
                t = 1 - u - v
                if u < 0 or v < 0 or t < 0: continue
                d = u * a[2] + v * b[2] + t * c[2]
                if d < z[y, x]:
                    z[y, x] = d
                    for k in range(3): img[y, x, k] = u * C[F[f, 0], k] + v * C[F[f, 1], k] + t * C[F[f, 2], k]
    return img


def shot(V, F, target, yaw, pitch, dist, fov=22, w=420, h=420, color=None, ao=None, lit=True):
    y, p = np.radians(yaw), np.radians(pitch)
    fwd = -A([np.sin(y) * np.cos(p), np.sin(p), np.cos(y) * np.cos(p)])
    right = np.cross(fwd, [0, 1, 0]); right /= np.linalg.norm(right); up = np.cross(right, fwd)
    D = V - (A(target, float) - fwd * dist); z = D @ fwd; f = 1 / np.tan(np.radians(fov) / 2)
    S = np.stack([w / 2 + (D @ right) / z * f * h / 2, h / 2 - (D @ up) / z * f * h / 2, z], 1)
    N = normals(V, F)
    C = np.full((len(V), 3), 0.62) if color is None else color
    if lit:
        l = 0.95 * np.clip(N @ A([.45, .75, .48]), 0, None) + 0.35 + 0.25 * N[:, 1]
        if ao is not None: l = l * ao
        C = C * l[:, None]
    img = raster(S, F.astype(np.int64), C.astype(np.float32), w, h)
    return (np.clip(img, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)
