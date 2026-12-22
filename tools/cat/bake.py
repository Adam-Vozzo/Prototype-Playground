"""Bake the cat for the browser.   python bake.py <out dir> [sheet.png]

Writes cat.bin (gzip): a JSON header followed by typed arrays. See mesh.ts for the reader.
"""
import sys, json, gzip, time
import numpy as np
from numba import njit, prange
import xatlas
import anatomy as an
from anatomy import IDX, J, NAMES, PARENT, HEAD, Flesh, BREED_SHAPES
from field import sdf, prim, cut_id
from rig import POSES, solve, blend
from mesh import body, ear, normals, neighbours, average, project, shot

A = np.array
T0 = time.time()
def log(*a): print(f'{time.time()-T0:5.1f}s', *a, flush=True)


@njit(parallel=True, cache=True, fastmath=True)
def prim_table(P, V):
    out = np.empty((len(V), len(P)), np.float32)
    for i in prange(len(V)):
        for j in range(len(P)):
            out[i, j] = prim(P[j], V[i, 0], V[i, 1], V[i, 2])
    return out


@njit(parallel=True, cache=True, fastmath=True)
def field_ao(P, G, V, N, dirs, floor):
    """Occlusion from the field itself: how far each cone gets before the surface closes in."""
    out = np.empty(len(V), np.float32)
    for i in prange(len(V)):
        s = 0.0; w = 0.0
        for q in range(len(dirs)):
            dx, dy, dz = dirs[q]
            c = dx * N[i, 0] + dy * N[i, 1] + dz * N[i, 2]
            if c < 0.1: continue
            t = 0.7; vis = 1.0
            for _ in range(6):
                x, y, z = V[i, 0] + N[i, 0] * .5 + dx * t, V[i, 1] + N[i, 1] * .5 + dy * t, V[i, 2] + N[i, 2] * .5 + dz * t
                d = min(sdf(P, G, x, y, z), y - floor)
                vis = min(vis, max(0.0, d / (t * 0.55)))
                if vis < 0.02: break
                t *= 1.75
            s += vis * c; w += c
        out[i] = s / max(w, 1e-6)
    return out


def smooth(ptr, idx, X, it, lam=0.5, keep=None):
    for _ in range(it):
        Y = X + lam * (average(ptr, idx, X) - X)
        X = np.where(keep[:, None], X, Y) if keep is not None else Y
    return X


def unit(v): return v / np.maximum(np.linalg.norm(v, axis=1, keepdims=True), 1e-9)
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def weights(fl, V, F, isear, eart, inner):
    d = prim_table(fl.P, V)
    skin = fl.P[:, 3] == 0
    d = d[:, skin]; bone = fl.bone[skin]; bone_b = fl.bone_b[skin]; P = fl.P[skin]
    W = np.zeros((len(V), len(NAMES)))
    dm = d.min(1, keepdims=True)
    e = np.exp(-np.clip((d - dm) / 0.35, 0, 40))
    for i in range(len(P)):
        if bone[i] != bone_b[i] and P[i, 0] == 1:
            a, b = P[i, 4:7], P[i, 7:10]; t = np.clip((V - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1)
            chain = NAMES[bone[i]].startswith(('tail', 'neck'))
            t = ss(.9, 1.1, t) if chain else ss(.25, .95, t)
            W[:, bone[i]] += e[:, i] * (1 - t); W[:, bone_b[i]] += e[:, i] * t
        else: W[:, bone[i]] += e[:, i]
    W /= W.sum(1, keepdims=True)
    h = IDX['head']; jaw = IDX['jaw']
    # the head is rigid apart from the jaw; stop neck weights leaking into the face
    f = ss(HEAD[2] - 6.0, HEAD[2] - 3.4, V[:, 2]) * ss(HEAD[1] - 5.5, HEAD[1] - 3.5, V[:, 1] + (V[:, 2] - HEAD[2]) * .25)
    f = np.where(isear > 0, 0, f)
    jw = W[:, jaw].copy(); tot = 1 - jw
    for b in range(len(NAMES)):
        if b not in (h, jaw): W[:, b] *= 1 - f
    W[:, h] = 1 - W.sum(1) + W[:, h]
    for s, n in ((1, 'L'), (-1, 'R')):
        m = isear == s
        W[m] = 0; k = ss(-0.02, 0.22, eart[m]); W[m, IDX['ear' + n]] = k; W[m, h] = 1 - k
    ptr, idx = neighbours(F, len(V))
    W = smooth(ptr, idx, W, 7)
    # keep left and right legs from sharing skin
    for a in range(len(NAMES)):
        n = NAMES[a]
        if n[-1] in 'LR' and n[:4] in ('scap', 'hume', 'fore', 'hand', 'toeF', 'femu', 'tibi', 'meta', 'toeH'):
            W[:, a] *= ss(-0.4, 0.4, V[:, 0] * (1 if n[-1] == 'L' else -1))
    o = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, o, 1)
    w /= w.sum(1, keepdims=True)
    q = np.round(w * 255).astype(int); q[:, 0] += 255 - q.sum(1)
    return o.astype(np.uint8), q.astype(np.uint8)


def skin(V, bi, bw, R, X):
    w = bw / 255.0
    M = np.einsum('vk,vkij->vij', w, R[bi])
    t = np.einsum('vk,vkj->vj', w, X[bi] - np.einsum('vkij,vkj->vki', R[bi], J[bi]))
    return np.einsum('vij,vj->vi', M, V) + t, M


def warp(base, to, V, isear):
    """Carry vertices along with the primitives nearest to them, then settle onto the new surface."""
    d = prim_table(base.P, V); sk = base.P[:, 3] == 0; d = d[:, sk]
    e = np.exp(-np.clip((d - d.min(1, keepdims=True)) / 0.22, 0, 40)); e /= e.sum(1, keepdims=True)
    out = np.zeros_like(V)
    for i, (p, q) in enumerate(zip(base.P[sk], to.P[sk])):
        if p[0] == 0:
            Rm = p[7:16].reshape(3, 3); x = (((V - p[4:7]) @ Rm.T) * (q[16:19] / p[16:19])) @ q[7:16].reshape(3, 3) + q[4:7]
        else:
            a, b = p[4:7], p[7:10]; t = np.clip((V - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1)[:, None]
            c0 = a + (b - a) * t; c1 = q[4:7] + (q[7:10] - q[4:7]) * t
            r0 = p[16] + (p[17] - p[16]) * t; r1 = q[16] + (q[17] - q[16]) * t
            x = c1 + (V - c0) * r1 / r0
        out += e[:, i:i + 1] * x
    return out


def fold(fl, V, F, bi, bw, fixw, nb, name, watch=None):
    """Fold the cat into a pose a little at a time, letting the skin settle at every step."""
    path = [POSES['bind']] + [POSES[v] for v in VIA.get(name, ())] + [POSES[name]]
    steps = 5 if name == 'stand' else 14
    R0, X0 = solve(path[0]); Y, _ = skin(V, bi, bw, R0, X0)
    for a, b in zip(path, path[1:]):
        for k in range(1, steps + 1):
            last = b is path[-1] and k == steps
            R, X = solve(blend(a, b, k / steps))
            dR = np.einsum('bij,bkj->bik', R, R0)
            Y = np.einsum('vk,vki->vi', bw / 255.0, np.einsum('vkij,vkj->vki', dR[bi], Y[:, None] - X0[bi]) + X[bi])
            P = fl.posed(R, X)
            for it in range(10 if last else 2):
                d = average(*nb, Y) - Y; nn = normals(Y, F); d -= nn * (d * nn).sum(1, keepdims=True)
                Y += (.35 * d) * fixw[:, None]
                Y = Y + (project(P, fl.G, Y, 1, .35) - Y) * fixw[:, None]
                if last: Y[:, 1] = np.maximum(Y[:, 1], .12)
            R0, X0 = R, X
            if watch: watch(name, k, Y, R, X)
    return Y, R, X, P


VIA = {}


def main(out, sheet_png=None):
    fl = Flesh()
    V, F, lidin = body(fl); log('body', len(V), len(F))
    nb = len(V)
    isear = np.zeros(nb); eart = np.zeros(nb); earin = np.zeros(nb); eara = np.zeros(nb)
    folded = V.copy()
    for s in (1, -1):
        v, f, t, a, inn = ear(s); vf, *_ = ear(s, folded=1.0)
        F = np.concatenate([F, f + len(V)]); V = np.concatenate([V, v]); folded = np.concatenate([folded, vf])
        isear = np.concatenate([isear, np.full(len(v), s)]); eart = np.concatenate([eart, t]); earin = np.concatenate([earin, inn]); eara = np.concatenate([eara, a])
    n = len(V); N = normals(V, F)
    ptr, idx = neighbours(F, n)
    cid = A([cut_id(fl.P, *p) for p in V]); cid[isear != 0] = -1
    lid = np.zeros(n, bool); lid[lidin] = True
    mouth = (cid == an.CUT_MOUTH)
    bi, bw = weights(fl, V, F, isear, eart, lidin); log('weights')

    # ---- fur: which way it lies and how long it grows
    x, y, z = V.T; ax = np.abs(x)
    H = V - HEAD
    flow = np.tile(A([0, -.22, -1.0]), (n, 1))
    chestf = ss(6, 11, z) * ss(.1, .7, N[:, 2]) * (y < 27)
    flow = flow * (1 - chestf[:, None]) + chestf[:, None] * A([0, -1, -.15])
    under = ss(.2, .8, -N[:, 1]) * (y > 12)
    flow += under[:, None] * A([0, 0, -.6])
    leg = (1 - ss(13.0, 17.5, y))
    flow = flow * (1 - leg[:, None]) + leg[:, None] * A([0, -1, -.12])
    paw = (1 - ss(1.6, 3.4, y))
    flow = flow * (1 - paw[:, None]) + paw[:, None] * A([0, -.35, 1])
    tl = ss(-14.5, -16.5, z)
    flow = flow * (1 - tl[:, None]) + tl[:, None] * A([0, -.34, -.94])
    hd = ss(HEAD[2] - 7.0, HEAD[2] - 2.5, z) * ss(HEAD[1] - 6.5, HEAD[1] - 3.6, y)
    away = unit(H - A([0, -1.0, 2.6])) + A([0, 0, -.35])
    away[:, 1] -= .75 * ss(-0.8, -2.6, H[:, 1])
    away[:, 0] += np.sign(x) * .5 * ss(-1.0, -2.0, H[:, 1]) * ss(0.2, 1.2, ax)
    flow = flow * (1 - hd[:, None]) + hd[:, None] * away
    m = isear != 0
    up = A([[s * .37, 1, -.1] for s in isear[m]]); inside = earin[m] > .75
    flow[m] = up + np.stack([eara[m] * .5, 0 * eara[m], 0 * eara[m]], 1)
    flow[np.where(m)[0][inside]] = A([[-s * 0.9, .55, .6] for s in isear[m][inside]])
    tang = lambda f: unit(f - N * (f * N).sum(1, keepdims=True))
    flow = tang(flow)
    for _ in range(10): flow = tang(flow + .8 * average(ptr, idx, flow))

    r = np.linalg.norm((V - an.eye_centre(1)) * [1, 1, .8], axis=1); r = np.minimum(r, np.linalg.norm((V - an.eye_centre(-1)) * [1, 1, .8], axis=1))
    nose = np.maximum(np.abs(H[:, 0]) / .60, 0) ** 2 + ((H[:, 1] + 1.10) / .40) ** 2
    nose = (1 - ss(.75, 1.25, nose)) * ss(2.05, 2.25, H[:, 2])
    face = hd * ss(-2.8, -.6, H[:, 2])
    def lens(bodyl, belly, neck, cheek, legu, legl, pw, tail, brow, muz, ear_, ruff):
        l = np.full(n, bodyl, float)
        l += (belly - bodyl) * under
        l += (neck - l) * ss(9.5, 12, z) * (z < 20)
        l += (ruff - l) * chestf
        l += ((legu + (legl - legu) * (1 - ss(4, 11, y))) - l) * leg
        britch = ss(-11, -15, z) * ss(9, 14, y) * (1 - tl); l += (belly - l) * britch
        l += (pw - l) * paw
        l += (tail * (0.75 + .5 * ss(-17, -30, z) * (1 - ss(-38, -43, z))) - l) * tl
        hl = cheek + (brow - cheek) * ss(-2.6, -.2, H[:, 1] + .35 * H[:, 2]) * ss(-5.5, -3.0, H[:, 2])
        hl += (brow - hl) * ss(-2.2, .4, H[:, 2])
        hl += (muz - hl) * ss(.2, 1.2, H[:, 2])
        hl += (.10 - hl) * (1 - ss(1.4, 2.1, r)) * .85
        l += (hl - l) * hd
        l[m] = np.where(earin[m] > .75, 0, ear_) * (1 - .4 * eart[m])
        return l
    S = lens(1.25, 1.5, 1.45, .95, 1.0, .62, .42, 1.25, .48, .27, .30, 1.6)
    L = lens(4.0, 5.2, 5.0, 2.6, 3.0, 1.3, .60, 5.8, .75, .32, .38, 6.0)
    bare = np.maximum(nose, np.where(mouth | lid | (cid == an.CUT_NOSE), 1, 0).astype(float))
    pad = np.zeros(n)
    for b in ('toeFL', 'toeFR', 'toeHL', 'toeHR'):
        tw = (np.where(bi == IDX[b], bw, 0).sum(1) / 255)
        pad = np.maximum(pad, ss(.35, .75, tw) * ss(-.55, -.85, N[:, 1]) * ss(.75, .45, y))
    bare = np.maximum(bare, pad)
    S = smooth(ptr, idx, S[:, None], 3)[:, 0] * (1 - bare); L = smooth(ptr, idx, L[:, None], 3)[:, 0] * (1 - bare)
    log('fur')

    # ---- morphs
    morphs = {}
    freeze = mouth | lid
    for name in ('cobby', 'slim'):
        to = Flesh(BREED_SHAPES[name])
        W = warp(fl, to, V, isear)
        near = r < 1.85                                   # eyes stay put: they're shared by every breed
        k = ss(1.45, 2.2, r)[:, None]
        W = V + (W - V) * k
        free = ~(freeze | near) & (isear == 0)
        W[free] = project(to.P, to.G, W[free], 5)
        e = isear != 0; root = HEAD + [0, 1.8, -3]
        q = BREED_SHAPES[name]
        W[e] = V[e] + np.stack([(V[e, 0]) * (q['face'] - 1) * .8, 0 * V[e, 0], 0 * V[e, 0]], 1)
        D = W - V; D = smooth(ptr, idx, D, 3); morphs[name] = D
    morphs['fold'] = folded - V
    # blink: each lid turns about the line between the eye's corners
    D = np.zeros_like(V)
    for s in (1, -1):
        E, Fm = an.eye_centre(s), an.eye_frame(s)
        p = (V - E) @ Fm.T; u, v, w = p.T
        near = (np.linalg.norm(p, axis=1) < 2.6) & (w > -.2) & (isear == 0) & (x * s > 0)
        uc = np.clip(u, -an.EYE_L * .995, an.EYE_L * .995); top, bot = an.lid_curves(uc)
        close = bot + (top - bot) * .30
        rad = np.sqrt(np.maximum(an.LID_R ** 2 - uc ** 2, .05))
        ang = lambda h: np.arcsin(np.clip(h / rad, -.98, .98))
        th = np.arctan2(v, w); tt, tb, tc = ang(top), ang(bot), ang(close)
        up_ = th > tc
        fall = np.where(up_, 1 - ss(0, .95, th - tt), 1 - ss(0, .75, tb - th))
        edge = 1 - ss(an.EYE_L * .98, an.EYE_L * 1.5, np.abs(u))
        dth = np.where(up_, tc - tt - .02, tc - tb + .02) * fall * edge * (1 - ss(1.6, 2.5, np.linalg.norm(p, axis=1)))
        rr = np.hypot(v, w)
        q = np.stack([u, rr * np.sin(th + dth), rr * np.cos(th + dth)], 1) @ Fm + E
        D[near] = (q - V)[near]
    morphs['blink'] = D
    log('shapes')

    # ---- pose correctives: skin, then settle on the posed field
    dirs = []
    for i in range(40):
        yy = 1 - 2 * (i + .5) / 40; a = i * 2.39996; rr = np.sqrt(1 - yy * yy); dirs.append((rr * np.cos(a), yy, rr * np.sin(a)))
    dirs = A(dirs)
    aos, posed, mats = {}, {}, {}
    hold = freeze | (isear != 0) | (r < 2.0)
    fixw = 1 - np.clip(smooth(ptr, idx, hold.astype(float)[:, None], 3)[:, 0] * 1.0, 0, 1); fixw[hold] = 0
    np.savez(out + '/fold.npz', V=V, F=F, bi=bi, bw=bw, fixw=fixw)
    for name, pose in POSES.items():
        if name == 'bind': continue
        Y, R, X, P = fold(fl, V, F, bi, bw, fixw, (ptr, idx), name)
        mats[name] = (R, X)
        U, M = skin(V, bi, bw, R, X)
        # stored in the frame of the bone that owns the vertex, which never degenerates
        own = R[bi[:, 0]]
        rest = np.einsum('vji,vj->vi', own, Y - U)
        lim = np.linalg.norm(rest, axis=1)
        morphs['pose_' + name] = rest
        posed[name] = Y
        aos[name] = field_ao(P, fl.G, posed[name], normals(posed[name], F), dirs, 0.0)
        aos[name][lid] = .8
        aos[name][isear != 0] *= (1 - .42 * np.clip(earin * 2 - 1, 0, 1) * (1 - ss(.05, .75, eart)))[isear != 0]
        log('pose', name, f'max corrective {lim.max():.2f}cm')

    # ---- uv: the head gets finer hair, so it gets more texture
    atlas = xatlas.Atlas()
    c = xatlas.ChartOptions(); c.max_cost = 6.0; c.normal_deviation_weight = 1.0; c.max_iterations = 3; c.roundness_weight = .02; c.straightness_weight = 4.0
    pk = xatlas.PackOptions(); pk.resolution = 1024; pk.padding = 4; pk.bilinear = True
    Vk = HEAD + (V - HEAD) * (1 + .7 * np.maximum(hd, isear != 0))[:, None]
    atlas.add_mesh(Vk.astype(np.float32), F.astype(np.uint32), normals(Vk, F).astype(np.float32))
    atlas.generate(c, pk)
    vm, ind, uv = atlas[0]
    log('uv', 'charts', atlas.chart_count, 'verts', len(vm), 'fill', round(float(atlas.utilization), 2), atlas.width, atlas.height)

    # ---- write
    arrays, blob = {}, bytearray()
    def put(name, a, q=None):
        nonlocal blob
        a = np.ascontiguousarray(a); 
        while len(blob) % 4: blob += b'\0'
        arrays[name] = dict(type=str(a.dtype), offset=len(blob), length=int(a.size), **({'scale': q} if q else {}))
        blob += a.tobytes()
    def quant(a, name):
        s = float(np.abs(a).max()) / 32767 or 1e-9
        put(name, np.round(a / s).astype(np.int16), s)
    quant(V, 'position'); put('bones', bi); put('weights', bw)
    put('flow', np.round(flow * 127).astype(np.int8))
    put('lenShort', np.round(np.clip(S / 2.5, 0, 1) * 255).astype(np.uint8)); put('lenLong', np.round(np.clip(L / 10, 0, 1) * 255).astype(np.uint8))
    lip = np.maximum(smooth(ptr, idx, mouth.astype(float)[:, None], 2)[:, 0] * 1.4, mouth).clip(0, 1)      # a dark lip line that shows through the fur
    kind = np.stack([bare, lip, np.where(lid, 1, 0), np.where(isear != 0, np.maximum(earin, .25), 0)], 1)
    put('kind', np.round(kind * 255).astype(np.uint8))
    for k_, D in morphs.items(): quant(D, 'morph_' + k_)
    for k_, a in aos.items(): put('ao_' + k_, np.round(np.clip(a, 0, 1) * 255).astype(np.uint8))
    put('uv', np.round(uv * 65535).astype(np.uint16)); put('weld', vm.astype(np.uint16)); put('index', ind.astype(np.uint16))
    clean = lambda o: {k: clean(v) for k, v in o.items()} if isinstance(o, dict) else [clean(v) for v in o] if isinstance(o, (list, tuple)) else (round(float(o), 5) if isinstance(o, (float, np.floating)) else o)
    head = dict(count=n, bones=[dict(name=b, parent=PARENT[i], at=[round(float(q), 4) for q in J[i]]) for i, b in enumerate(NAMES)], ajar=an.AJAR,
                eye=dict(r=an.EYE_R, frames=[an.eye_frame(1).round(5).tolist(), an.eye_frame(-1).round(5).tolist()]), head=HEAD.tolist(),
                uvAspect=atlas.width / atlas.height, morphs=list(morphs), poses=clean(POSES), arrays=arrays)
    hj = json.dumps(head, separators=(',', ':')).encode(); hj += b' ' * (-len(hj) % 4)
    raw = np.uint32([len(hj)]).tobytes() + hj + bytes(blob)
    open(out + '/cat.bin', 'wb').write(gzip.compress(raw, 9))
    json.dump({k: dict(R=np.round(R, 4).ravel().tolist(), X=np.round(X, 3).ravel().tolist()) for k, (R, X) in mats.items()}, open(out + '/poses.check.json', 'w'), separators=(',', ':'))   # copy next to this file for scripts/test-pet-the-cat.mjs
    log('wrote', len(raw), 'raw', len(gzip.compress(raw, 9)), 'gz')

    if sheet_png:
        from preview import sheet
        T = []
        for name in posed:
            Y = posed[name]; X = mats[name][1]; ao = aos[name]
            c = (X[IDX['pelvis']] + X[IDX['head']]) / 2; c[1] = max(c[1] * .85, 9)
            for a, b in ((38, 14), (90, 3), (-60, 30), (200, 35)): T.append(shot(Y, F, c, a, b, 125, w=330, h=330, ao=ao))
        Yb = V + morphs['blink']; Yf = V + morphs['fold'] + morphs['cobby'] + morphs['blink'] * .4
        fc = (flow * .5 + .5); 
        T += [shot(Yb, F, HEAD, 15, 0, 30, w=330, h=330), shot(Yf, F, HEAD + [0, 1, 0], 25, 5, 44, w=330, h=330), shot(V, F, (0, 17, 0), 60, 15, 135, w=330, h=330, color=fc, lit=False), shot(V, F, (0, 17, 0), 60, 15, 135, w=330, h=330, color=np.stack([S / 2, L / 7, bare], 1), lit=False)]
        sheet(T, 4, sheet_png)


if __name__ == '__main__': main(*sys.argv[1:])
