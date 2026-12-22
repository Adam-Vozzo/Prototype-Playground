"""The living room: geometry, light and ground textures.

  python room.py mesh  <work dir>          model it and unwrap it               (needs xatlas)
  python room.py light <work dir> [spp]    bake its light with Cycles            (needs bpy)
  python room.py pack  <work dir> <dest>   write room.bin + the .webp textures   (needs Pillow)

Same space as the cat: centimetres, Y up, the cat sits at the origin looking down +Z. The window
and sun must match WINDOW and SUN in src/prototypes/pet-the-cat/glsl.ts.
"""
import sys, json, gzip, time
import numpy as np

A = np.array
X0, X1, Z0, Z1, TOP = -230, 230, -210, 210, 245
FLOOR = -1.0                                    # the rug's pile tops out at y = 0
WIN = dict(z0=-125, z1=45, y0=78, y1=214, cols=3, rows=2, bar=4.5)
SUN = A([-1, .66, -.34]); SUN = SUN / np.linalg.norm(SUN)
DOOR = (25, 110, 205)                           # x from, x to, height
rng = np.random.default_rng(5)


def hexc(h):
    c = A([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)


WALL, TRIM, OAK, OAK2, WALNUT = map(hexc, ('#efe2cd', '#faf6ee', '#c99b63', '#b98850', '#7d5637'))
SAGE, MINT, MINT2, CORAL, MUSTARD, CREAM, SKY, INK, LEAF, TERRA, SISAL, PINK = map(hexc, (
    '#b9cbb2', '#86b7ab', '#79aa9f', '#e58c76', '#e3b252', '#f3ead9', '#a9cbe0', '#3c3a44', '#5b8f4e', '#c8774f', '#d2b083', '#efb9b4'))


# ------------------------------------------------------------------ modelling

class Room:
    def __init__(s): s.V, s.N, s.C, s.E, s.F, s.D, s.n = [], [], [], [], [], [], 0

    def add(s, V, F, color, N=None, density=1.0, emit=0.0):
        V = np.asarray(V, float); F = np.asarray(F, int)
        if N is None:
            fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); N = np.zeros_like(V)
            for k in range(3): np.add.at(N, F[:, k], fn)
        N = N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
        C = np.broadcast_to(np.asarray(color, float), V.shape)
        s.V.append(V); s.N.append(N); s.C.append(C); s.E.append(np.full(len(V), emit)); s.F.append(F + s.n); s.D.append(np.full(len(F), density)); s.n += len(V)

    # -- shapes. `rot` turns about Y (degrees), `at` moves
    @staticmethod
    def turn(V, N, rot, at, tilt=0, roll=0):
        def R(ax, d):
            c, k = np.cos(np.radians(d)), np.sin(np.radians(d))
            return {'x': A([[1, 0, 0], [0, c, -k], [0, k, c]]), 'y': A([[c, 0, k], [0, 1, 0], [-k, 0, c]]), 'z': A([[c, -k, 0], [k, c, 0], [0, 0, 1]])}[ax]
        M = R('y', rot) @ R('x', tilt) @ R('z', roll)
        return V @ M.T + A(at), N @ M.T

    def box(s, c, size, color, r=.6, k=1, puff=0, rot=0, tilt=0, roll=0, density=1.0, emit=0, inner=0, skip=''):
        """Rounded box centred on c. skip: faces nobody can see, e.g. '-y'."""
        h = A(size, float) / 2; r = min(r, h.min() * .98); core = h - r
        t = np.tan(np.linspace(0, np.pi / 4, k + 1))
        def axis(i):
            mid = np.linspace(-core[i], core[i], inner + 2)
            return np.concatenate([-(core[i] + r * t[:0:-1]), mid, core[i] + r * t[1:]]) if k else A([-h[i], h[i]])
        V, N, F, n = [], [], [], 0
        for ax in range(3):
            for sg in (1, -1):
                if ('+' if sg > 0 else '-') + 'xyz'[ax] in skip.split(','): continue
                b, c_ = (ax + 1) % 3, (ax + 2) % 3
                U, W = np.meshgrid(axis(b), axis(c_), indexing='ij')
                P = np.zeros(U.shape + (3,)); P[..., ax] = sg * h[ax]; P[..., b] = U; P[..., c_] = W
                Q = np.clip(P, -core, core); d = P - Q; d /= np.linalg.norm(d, axis=-1, keepdims=True)
                if k: P = Q + d * r
                else: d = np.zeros_like(P); d[..., ax] = sg
                if puff: P[..., ax] += sg * puff * (1 - (U / h[b]) ** 2).clip(0) * (1 - (W / h[c_]) ** 2).clip(0)
                a, bb = U.shape; i = np.arange(a * bb).reshape(a, bb)
                q = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4)
                f = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])
                if sg < 0: f = f[:, ::-1]
                V.append(P.reshape(-1, 3)); N.append(d.reshape(-1, 3)); F.append(f + n); n += a * bb
        V, N = s.turn(np.concatenate(V), np.concatenate(N), rot, c, tilt, roll)
        s.add(V, np.concatenate(F), color, None if puff else N, density, emit)

    def span(s, x, y, z, color, **k):
        """Box from ranges."""
        s.box([(a[0] + a[1]) / 2 for a in (x, y, z)], [a[1] - a[0] for a in (x, y, z)], color, **k)

    def surf(s, fn, nu, nv, color, wrap=False, density=1.0, emit=0, flip=False, u=(0, 1), v=(0, 1)):
        U, W = np.meshgrid(np.linspace(*u, nu), np.linspace(*v, nv), indexing='ij')
        P = np.stack(np.broadcast_arrays(*fn(U, W)), -1).astype(float).reshape(-1, 3)
        i = np.arange(nu * nv).reshape(nu, nv)
        q = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4)
        F = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])
        if flip: F = F[:, ::-1]
        N = None
        if wrap:                                        # share normals across the seam
            fn_ = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); N = np.zeros_like(P)
            for k in range(3): np.add.at(N, F[:, k], fn_)
            N = N.reshape(nu, nv, 3); e = N[0] + N[-1]; N[0] = N[-1] = e; N = N.reshape(-1, 3)
        c = color(U.ravel(), W.ravel()) if callable(color) else color
        s.add(P, F, c, N, density, emit)

    def lathe(s, profile, at, color, n=28, rot=0, tilt=0, roll=0, sub=0, **k):
        """profile: (radius, height) points, bottom to top on the outside."""
        p = A(profile, float)
        if sub: 
            t = np.linspace(0, len(p) - 1, (len(p) - 1) * sub + 1); i = np.minimum(t.astype(int), len(p) - 2); f = (t - i)[:, None]
            m = np.gradient(p, axis=0); f2, f3 = f * f, f ** 3
            p = (2 * f3 - 3 * f2 + 1) * p[i] + (f3 - 2 * f2 + f) * m[i] + (-2 * f3 + 3 * f2) * p[i + 1] + (f3 - f2) * m[i + 1]
            p[:, 0] = p[:, 0].clip(0)
        a = np.linspace(0, 2 * np.pi, n + 1)
        P = np.stack([np.outer(np.cos(a), p[:, 0]), np.tile(p[:, 1], (n + 1, 1)), np.outer(np.sin(a), p[:, 0])], -1)
        P, _ = s.turn(P.reshape(-1, 3), np.zeros((P.shape[0] * P.shape[1], 3)), rot, at, tilt, roll); P = P.reshape(n + 1, len(p), 3)
        s.surf(lambda U, W: P.transpose(2, 0, 1), n + 1, len(p), color, wrap=True, flip=True, **k)

    def tube(s, pts, r, color, n=8, **k):
        pts = A(pts, float); T = np.gradient(pts, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True)
        up = np.cross(T, [0.13, .2, .97]); up /= np.linalg.norm(up, axis=1, keepdims=True); sd = np.cross(T, up)
        r = np.broadcast_to(r, len(pts)); a = np.linspace(0, 2 * np.pi, n + 1)
        P = pts[None] + (np.cos(a)[:, None, None] * up[None] + np.sin(a)[:, None, None] * sd[None]) * r[None, :, None]
        s.surf(lambda U, W: P.transpose(2, 0, 1), n + 1, len(pts), color, wrap=True, **k)

    def ball(s, at, r, color, n=20, squash=1, **k):
        t = np.linspace(-np.pi / 2, np.pi / 2, n // 2 + 1)
        s.lathe(np.stack([np.cos(t) * r, np.sin(t) * r * squash], 1), at, color, n=n, **k)

    def pillow(s, at, w, color, rot, tilt, t=7, **k):
        for sg in (1, -1):
            def fn(U, W):
                u, v = U * 2 - 1, W * 2 - 1
                pinch = 1 - .07 * (1 - (u * v) ** 2) * (u ** 2 + v ** 2) / 1
                x, y = u * w / 2 * pinch, v * w / 2 * pinch; z = sg * t * ((1 - u ** 4) * (1 - v ** 4)).clip(0) ** .5
                P, _ = s.turn(np.stack([x, y, z], -1).reshape(-1, 3), np.zeros((x.size, 3)), rot, at, tilt)
                return P.reshape(x.shape + (3,)).transpose(2, 0, 1)
            s.surf(fn, 13, 13, color, flip=sg < 0, **k)


def build():
    r = Room()
    # ---- the shell. Openings are cut by building the walls out of panels.
    def panel(o, u, v, color, d=1.0):                  # one flat quad grid
        r.surf(lambda U, W: [A(o)[i] + A(u)[i] * U + A(v)[i] * W for i in range(3)], 2, 2, color, density=d)
    wall_split = [(0, 88, SAGE), (88, TOP, WALL)]
    T = 14                                              # wall thickness, seen in the reveals
    # back wall (faces +z), with the doorway
    for a, b in ((X0, DOOR[0]), (DOOR[1], X1)):
        for y0, y1, c in wall_split: panel((a, y0, Z0), (b - a, 0, 0), (0, y1 - y0, 0), c)
    panel((DOOR[0], DOOR[2], Z0), (DOOR[1] - DOOR[0], 0, 0), (0, TOP - DOOR[2], 0), WALL)
    # right, front
    for y0, y1, c in wall_split:
        panel((X1, y0, Z0), (0, 0, Z1 - Z0), (0, y1 - y0, 0), c)
        panel((X1, y0, Z1), (X0 - X1, 0, 0), (0, y1 - y0, 0), c)
    # left wall (faces +x), with the window
    w = WIN
    panel((X0, 0, Z1), (0, 0, Z0 - Z1), (0, w['y0'], 0), SAGE)
    panel((X0, w['y1'], Z1), (0, 0, Z0 - Z1), (0, TOP - w['y1'], 0), WALL)
    for a, b in ((Z1, w['z1']), (w['z0'], Z0)):
        panel((X0, w['y0'], a), (0, 0, b - a), (0, 88 - w['y0'], 0), SAGE); panel((X0, 88, a), (0, 0, b - a), (0, w['y1'] - 88, 0), WALL)
    panel((X0, TOP, Z0), (X1 - X0, 0, 0), (0, 0, Z1 - Z0), hexc('#fbf8f2'), .45)          # ceiling
    # wainscot boards, rail and skirting
    def run(a, b, fixed, axis, sg):
        """Trim along a wall: fixed coordinate, sg = which way the wall faces."""
        def seg(y0, y1, t, c, **k):
            f = sorted((fixed, fixed + sg * t))
            r.span(*( [(a, b), (y0, y1), f] if axis == 'x' else [f, (y0, y1), (a, b)] ), c, skip=('-y,' if y0 < 0 else '') + ('-' if sg > 0 else '+') + ('z' if axis == 'x' else 'x'), **k)
        seg(FLOOR, 11, 1.8, TRIM, r=.7); seg(86, 90.5, 2.6, TRIM, r=.9); seg(TOP - 6, TOP, 5, TRIM, r=2)
        for q in np.arange(a + 12, b - 4, 24.0):
            f = sorted((fixed, fixed + sg * .9)); z = (q - 1.6, q + 1.6)
            r.span(*([z, (11, 86), f] if axis == 'x' else [f, (11, 86), z]), SAGE * 1.06, k=0, skip='-y,+y,' + ('-' if sg > 0 else '+') + ('z' if axis == 'x' else 'x'), density=.6)
    run(X0, DOOR[0] - 8, Z0, 'x', 1); run(DOOR[1] + 8, X1, Z0, 'x', 1); run(Z0, Z1, X1, 'z', -1); run(X0, X1, Z1, 'x', -1)
    r.span((X0, X0 + 1.8), (FLOOR, 11), (Z0, Z1), TRIM, r=.7, skip='-x,-y'); r.span((X0, X0 + 5), (TOP - 6, TOP), (Z0, Z1), TRIM, r=2, skip='-x,+y')
    for a, b in ((Z0, w['z0'] - 9), (w['z1'] + 9, Z1)): r.span((X0, X0 + 2.6), (86, 90.5), (a, b), TRIM, r=.9, skip='-x')
    # door frame and the hall beyond
    for x in (DOOR[0] - 4, DOOR[1] + 4): r.span((x - 5, x + 5), (FLOOR, DOOR[2] + 9), (Z0 - T - 1.5, Z0 + 2.2), TRIM, r=1)
    r.span((DOOR[0] - 9, DOOR[1] + 9), (DOOR[2] - 1, DOOR[2] + 9), (Z0 - T - 1.5, Z0 + 2.4), TRIM, r=1)
    HZ = -345
    hall = hexc('#f1dcc3')
    panel((-120, 0, HZ), (400, 0, 0), (0, TOP, 0), hall, .6); panel((-120, 0, Z0 - T), (0, 0, HZ - Z0 + T), (0, TOP, 0), hall, .4); panel((280, 0, HZ), (0, 0, Z0 - T - HZ), (0, TOP, 0), hall, .4)
    panel((-120, TOP, HZ), (400, 0, 0), (0, 0, Z0 - T - HZ), hall, .3)
    r.span((-120, 280), (FLOOR, 11), (HZ, HZ + 1.8), TRIM, r=.7, skip='-y,-z', density=.6)
    for a, b in ((-120, DOOR[0]), (DOOR[1], 280)): panel((b, 0, Z0 - T), (a - b, 0, 0), (0, TOP, 0), hall, .3)
    r.span((38, 98), (92, 172), (HZ, HZ + 2.5), WALNUT, r=.8, skip='-z'); r.span((43, 93), (97, 167), (HZ + 2.4, HZ + 2.9), CREAM, k=0, skip='-z')
    r.lathe([(0, 0), (19, 0), (19, .1), (0, .1)], (68, 126, HZ + 3.1), CORAL, tilt=90, density=.7)
    r.span((-10, 24), (FLOOR, 74), (HZ + 2, HZ + 34), OAK, r=1.2, density=.6)

    # ---- window: frame, bars, sill, sky outside, curtains
    zc = (w['z0'] + w['z1']) / 2; W_, H_ = w['z1'] - w['z0'], w['y1'] - w['y0']
    for k in range(w['cols'] + 1):
        z = w['z0'] + W_ * k / w['cols']; e = k in (0, w['cols']); r.span((X0 - 6, X0 - 1), (w['y0'], w['y1']), (z - w['bar'] / 2, z + w['bar'] / 2), TRIM, r=.7, density=.8)
    for k in range(w['rows'] + 1):
        y = w['y0'] + H_ * k / w['rows']; r.span((X0 - 6, X0 - 1), (y - w['bar'] / 2, y + w['bar'] / 2), (w['z0'], w['z1']), TRIM, r=.7, density=.8)
    for a, b in ((w['z0'] - 9, w['z0']), (w['z1'], w['z1'] + 9)): r.span((X0 - 12, X0 + 2.4), (w['y0'], w['y1'] + 9), (a, b), TRIM, r=1)
    r.span((X0 - 12, X0 + 2.6), (w['y1'], w['y1'] + 10), (w['z0'] - 9, w['z1'] + 9), TRIM, r=1)
    r.span((X0 - 12, X0 + 14), (w['y0'] - 5, w['y0']), (w['z0'] - 12, w['z1'] + 12), TRIM, r=1.6)
    def sky(U, Wv):
        t = Wv[:, None]; hz = np.exp(-((t - .30) / .14) ** 2)
        c = np.where(t > .30, hexc('#cfe6f5') * (1 - t) + hexc('#7fb6e6') * t, hexc('#9fbf7d'))
        blob = (.5 + .5 * np.sin(U * 31) * np.sin(U * 13 + 1))[:, None] * .10
        return np.where(t < .24 + blob, hexc('#7ea65f') * (.8 + .6 * t), c) + hz * .22
    r.surf(lambda U, Wv: (X0 - 190 + 0 * U, -160 + 620 * Wv, 620 - 1300 * U), 70, 40, sky, density=.10, emit=1.0)
    def curtain(za, zb, ph):
        def fn(U, Wv):
            z = za + (zb - za) * U; y = 11 + 215 * Wv
            g = 1 - .35 * np.exp(-((y - 100) / 20) ** 2)                                  # gathered by a tie
            zz = (za if ph else zb) if False else za
            z = (zb if ph else za) + (z - (zb if ph else za)) * g
            x = X0 + 11 + 3.6 * np.sin(U * 36 + ph) * (.6 + .4 * (1 - Wv)) + 1.0 * np.sin(U * 15 + Wv * 5)
            return x, y, z
        r.surf(fn, 64, 14, CORAL * .55 + CREAM * .45, flip=zb > za, density=.8)
        r.surf(lambda U, Wv: A(fn(U, Wv)) - A([.3, 0, 0])[:, None, None], 64, 14, CORAL * .55 + CREAM * .45, flip=zb < za, density=.3)
        z = sorted(((zb if ph else za), (zb if ph else za) + ((za - zb) if ph else (zb - za)) * .66))
        r.span((X0 + 5, X0 + 17), (96, 101), z, MUSTARD, r=2.2)
    curtain(-186, -122, 0); curtain(54, 118, 1.4)
    r.tube([(X0 + 11, 229, -200), (X0 + 11, 229, -40), (X0 + 11, 229, 130)], 1.5, WALNUT, n=10)
    for z in (-203, 133): r.ball((X0 + 11, 229, z), 3.4, WALNUT)

    # ---- sofa along the back wall
    cx, w2 = -112, 96
    r.span((cx - w2 + 6, cx + w2 - 6), (12, 30), (-203, -124), MINT2, r=4, k=2, skip='-y')
    for x in (-1, 0, 1):
        c = cx + x * 55
        r.box((c, 38, -157), (54.4, 17, 70), MINT, r=6, k=3, puff=2.6, inner=5)
        r.box((c, 66, -186), (54.4, 46, 20), MINT, r=7, k=3, puff=4, inner=5, tilt=-9)
    r.span((cx - w2 + 2, cx + w2 - 2), (14, 82), (-206, -192), MINT2, r=6, k=2)
    for s_ in (-1, 1): r.box((cx + s_ * (w2 - 9), 36, -164), (21, 50, 82), MINT, r=9, k=3, inner=2, puff=1)
    for x in (cx - w2 + 12, cx + w2 - 12):
        for z in (-194, -132): r.lathe([(1.7, FLOOR), (2.8, 13)], (x, 0, z), OAK2, n=12, density=.5)
    r.pillow((cx - 66, 66, -165), 42, MUSTARD, 24, -16); r.pillow((cx + 62, 65, -163), 40, CORAL, -20, -18); r.pillow((cx + 34, 63, -160), 33, CREAM, -8, -20)
    # a knitted throw over one arm
    def throw(U, Wv):
        t = (U - .5) * 78; x = np.clip(t, -13, 13) * 1.0; over = np.abs(t) - 13
        y = 62.5 - np.maximum(over, 0) * .97 - .03 * x * x; xx = np.sign(t) * np.minimum(np.abs(t), 12.4 + .06 * np.maximum(over, 0))
        return cx + w2 - 9 + xx + .5 * np.sin(Wv * 24) * (over > 0), y, -192 + 44 * Wv + 1.4 * np.sin(U * 9)
    r.surf(throw, 40, 24, lambda U, Wv: np.where((np.floor(U * 18).astype(int) % 3 == 0)[:, None], CORAL, CREAM), flip=True)
    # pictures above it
    def picture(x, y, w_, h_, frame, bg):
        r.span((x - w_ / 2, x + w_ / 2), (y - h_ / 2, y + h_ / 2), (Z0, Z0 + 2.6), frame, r=.6, skip='-z'); r.span((x - w_ / 2 + 2.6, x + w_ / 2 - 2.6), (y - h_ / 2 + 2.6, y + h_ / 2 - 2.6), (Z0 + 2.4, Z0 + 2.9), bg, k=0, skip='-z', density=1.4)
    def flat(pts, z, c): 
        pts = A(pts, float); V = np.column_stack([pts, np.full(len(pts), z)]); V = np.vstack([V.mean(0), V]); n = len(pts)
        f = A([[0, i + 1, (i + 1) % n + 1] for i in range(n)]); 
        p, q = V[2] - V[1], V[0] - V[1]
        if p[0] * q[1] - p[1] * q[0] < 0: f = f[:, ::-1]
        r.add(V, f, c, density=1.4)
    def oval(x, y, a, b, n=22): t = np.linspace(0, 2 * np.pi, n, endpoint=False); return np.stack([x + a * np.cos(t), y + b * np.sin(t)], 1)
    def moggy(x, y, k, c, e):                         # a cat's portrait, naturally
        flat(oval(x, y - 13 * k, 10 * k, 12 * k), Z0 + 3.1, c); flat(oval(x, y + 3 * k, 8.4 * k, 7.2 * k), Z0 + 3.3, c)
        for q in (-1, 1): flat([(x + q * 7.9 * k, y + 5 * k), (x + q * 7.0 * k, y + 15 * k), (x + q * 1.6 * k, y + 9 * k)], Z0 + 3.2, c); flat(oval(x + q * 3.2 * k, y + 3.6 * k, 1.5 * k, 1.9 * k, 12), Z0 + 3.5, e)
        flat([(x - 1.0 * k, y + .9 * k), (x + 1.0 * k, y + .9 * k), (x, y - .3 * k)], Z0 + 3.5, CORAL)
    picture(-168, 152, 44, 56, OAK2, SKY); moggy(-168, 152, 1.25, INK, MUSTARD)
    picture(-112, 158, 52, 40, TRIM * .95, hexc('#f5d9b8')); flat(oval(-124, 153, 9, 9), Z0 + 3.1, CORAL); flat([(-136, 141), (-112, 141), (-124, 160)], Z0 + 3.3, SAGE * .8); flat([(-122, 141), (-90, 141), (-106, 167)], Z0 + 3.4, MINT * .8)
    picture(-56, 152, 44, 56, OAK2, hexc('#f0c9b8')); moggy(-56, 152, 1.25, hexc('#e8a35c'), INK)

    # ---- right wall: low cabinet, things on it, pictures
    cz0, cz1 = -120, 60
    r.span((190, 229), (9, 13), (cz0, cz1), OAK, r=.8); r.span((188, 229), (66, 70), (cz0 - 2, cz1 + 2), OAK, r=1.2); r.span((225, 229), (12, 67), (cz0, cz1), OAK2, r=.4, skip='+x')
    for z in np.linspace(cz0 + 1.5, cz1 - 1.5, 5): r.span((190, 228), (10, 67), (z - 1.5, z + 1.5), OAK, r=.5)
    for z in np.linspace(cz0 + 8, cz1 - 8, 4): r.lathe([(1.6, FLOOR), (2.4, 10)], (196, 0, z), WALNUT, n=10, density=.4); 
    bays = np.linspace(cz0 + 1.5, cz1 - 1.5, 5)
    book_colors = [CORAL, MUSTARD, SKY, MINT2, CREAM, hexc('#6c7fa8'), hexc('#b8605a'), hexc('#8a9c6a'), hexc('#d9c7a8'), hexc('#54606e')]
    def books(x0, x1, y, z0, z1, hmax, along='z', face=-1):
        q = z0
        while q < z1 - 3:
            t = rng.uniform(2.0, 5.2); h = hmax * rng.uniform(.68, .97); d = (x1 - x0) * rng.uniform(.72, .95); c = book_colors[rng.integers(len(book_colors))] * rng.uniform(.8, 1.05)
            if q + t > z1: break
            f = (x1 - d, x1) if face < 0 else (x0, x0 + d)
            a = [f, (y, y + h), (q, q + t - .25)] if along == 'z' else [(q, q + t - .25), (y, y + h), f]
            r.span(*a, c.clip(0, .95), k=0, density=.8, skip='-y'); q += t
    books(192, 224, 13, bays[0] + 3, bays[0] + 36, 44)
    r.span((194, 224), (13, 45), (bays[1] + 6, bays[2] - 6), SISAL, r=4, k=2); r.span((194.5, 223.5), (43, 46.5), (bays[1] + 5, bays[2] - 5), SISAL * 1.12, r=1.4)
    books(192, 224, 13, bays[2] + 3, bays[2] + 24, 40); r.box((206, 21, bays[2] + 34), (22, 16, 12), CORAL, r=1)
    r.span((194, 224), (13, 45), (bays[3] + 6, bays[4] - 6), SISAL, r=4, k=2); r.span((194.5, 223.5), (43, 46.5), (bays[3] + 5, bays[4] - 5), SISAL * 1.12, r=1.4)
    # on top: a record player, a goldfish bowl (cat television), a succulent
    r.span((194, 224), (71, 79), (-108, -70), WALNUT, r=1.4); r.lathe([(0, 0), (14, 0), (14, .5), (0, .5)], (208, 79.6, -91), INK * .8); r.lathe([(0, 0), (4.4, 0), (4.4, .1), (0, .1)], (208, 80.4, -91), CORAL, n=18); r.tube([(218, 81, -75), (216, 82.5, -78), (212, 81, -84)], .6, TRIM)
    r.lathe([(0, 0), (9, .3), (14.5, 6), (16, 13), (14, 20), (10.5, 24.5), (11.4, 25.6), (10, 25), (13.2, 20), (14.6, 13), (0, 12.6)], (208, 70, -28), hexc('#bfe3ea'), sub=2); r.ball((205, 80, -26), 2.6, hexc('#ff8a3a'), squash=.8, density=2)
    r.lathe([(0, 0), (6, 0), (8, 9), (7, 9), (6.6, 7.6), (0, 7.6)], (209, 70, 24), TERRA, n=20)
    for k in range(16):
        a = k * 2.4; q = .35 + .04 * k; r.ball((209 + np.cos(a) * 5.5 * (1.1 - k / 18), 79 + k * .28, 24 + np.sin(a) * 5.5 * (1.1 - k / 18)), 2.4, LEAF * 1.15, n=10, squash=.7)
    for (z, y, a, b, c) in ((-86, 140, 40, 52, SKY), (-30, 146, 52, 40, hexc('#f3d2a2')), (28, 140, 40, 52, hexc('#d9c3dc'))):
        r.span((X1 - 2.6, X1), (y - b / 2, y + b / 2), (z - a / 2, z + a / 2), OAK2, r=.6, skip='+x'); r.span((X1 - 2.9, X1 - 2.4), (y - b / 2 + 2.6, y + b / 2 - 2.6), (z - a / 2 + 2.6, z + a / 2 - 2.6), c, k=0, skip='+x')
        for k in range(3): r.ball((X1 - 2.2, y - 8 + 9 * k, z + (-1) ** k * 6), 6 + 2 * k, book_colors[(k * 3 + int(z)) % 10], n=18, squash=1, density=.8) if False else r.span((X1 - 3.2, X1 - 2.8), (y - 14 + 9 * k, y - 8 + 9 * k), (z - 11 + 3 * k, z + 11 - 5 * k), book_colors[(k * 3 + int(z)) % 10], k=0, skip='+x')

    # ---- front wall (behind the default camera): bookcase, armchair, lamp
    bx0, bx1 = 46, 160
    r.span((bx0, bx1), (FLOOR, 8), (180, 209), OAK2, r=.6); r.span((bx0 - 1.5, bx1 + 1.5), (196, 200), (178, 209), OAK, r=1); r.span((bx0, bx1), (6, 197), (205, 209), OAK2 * .85, k=0, skip='+z')
    for x in (bx0 + 1.5, (bx0 + bx1) / 2, bx1 - 1.5): r.span((x - 1.5, x + 1.5), (6, 197), (180, 208), OAK, r=.5)
    for y in (8, 46, 84, 122, 159): r.span((bx0, bx1), (y - 1.5, y + 1.5), (180, 208), OAK, r=.5)
    mid = (bx0 + bx1) / 2
    for i, y in enumerate((9.5, 47.5, 85.5, 123.5, 160.5)):
        for j, (a, b) in enumerate(((bx0 + 4, mid - 3), (mid + 3, bx1 - 4))):
            m = (i * 2 + j * 3) % 5
            if m in (0, 2, 3): books(182, 204, y, a, b - (18 if m == 2 else 0), 32, 'x', 1)
            if m == 2: r.lathe([(0, 0), (5, 0), (6.5, 6), (4, 13), (3, 17), (3.6, 18)], (b - 9, y, 192), [MUSTARD, SKY, CORAL][i % 3], n=18, sub=2)
            if m == 1: r.span((a + 2, b - 2), (y, y + 22), (184, 203), SISAL, r=3)
            if m == 4: r.lathe([(0, 0), (6, 0), (7.5, 8), (0, 8)], (a + 12, y, 192), TRIM, n=18); r.ball((a + 12, y + 15, 192), 9, LEAF, n=14); books(182, 204, y, a + 26, b, 30, 'x', 1)
    # armchair, turned towards the rug
    def chair(p, size, c, **k):
        q, _ = Room.turn(A([p], float), A([[0, 0, 0.]]), 205, (-78, 0, 158)); r.box(q[0], size, c, rot=205, **k)
    chair((0, 21, 0), (70, 22, 66), MUSTARD * .92, r=6, k=2); chair((0, 37, 5), (50, 15, 58), MUSTARD, r=6, k=3, puff=3, inner=4); chair((0, 62, -27), (62, 62, 20), MUSTARD, r=9, k=3, puff=4, inner=4, tilt=-8)
    for q in (-1, 1): chair((q * 32, 40, 2), (15, 36, 62), MUSTARD, r=7, k=3, puff=1, inner=2)
    for a in (-1, 1):
        for b in (-1, 1):
            q, _ = Room.turn(A([[a * 28, 0, b * 26]], float), A([[0, 0, 0.]]), 205, (-78, 0, 158)); r.lathe([(1.5, FLOOR), (2.6, 12)], (q[0][0], 0, q[0][2]), WALNUT, n=10, density=.4)
    r.lathe([(0, FLOOR), (15, FLOOR), (15, 1), (2, 2.5), (1.2, 4), (1.2, 150), (0, 150)], (-8, 0, 186), INK * .9, n=20, density=.5); r.lathe([(24, 138), (16, 170)], (-8, 0, 186), CREAM, n=32); r.lathe([(15.8, 170), (23.8, 138)], (-8, 0, 186), CREAM * 1.0, n=32, density=.4)

    # ---- cat tree by the window
    tx, tz = -178, 150
    r.span((tx - 38, tx + 38), (FLOOR, 5), (tz - 34, tz + 34), CREAM, r=2, k=2, skip='-y')
    def post(x, z, y0, y1): 
        n = int((y1 - y0) / 2.4); ys = np.linspace(y0, y1, n * 2 + 1)      # wound with sisal rope
        r.lathe(np.stack([5.0 + .7 * (np.arange(n * 2 + 1) % 2), ys], 1), (x, 0, z), lambda U, Wv: SISAL * (.86 + .24 * (np.round(Wv * n * 2) % 2))[:, None], n=14, density=.6)
    post(tx - 24, tz - 20, 5, 62); post(tx + 26, tz + 18, 5, 98); post(tx - 22, tz + 20, 5, 146)
    r.span((tx - 36, tx + 12), (62, 66), (tz - 33, tz + 6), CREAM, r=2, k=2); r.span((tx + 2, tx + 37), (98, 102), (tz - 6, tz + 33), CREAM, r=2, k=2)
    r.lathe([(0, 146), (22, 146), (25, 149), (25, 155), (22, 156.5), (19.5, 154), (17, 151), (0, 150)], (tx - 18, 0, tz + 16), CREAM, n=28)
    r.span((tx - 12, tx + 26), (5, 36), (tz - 30, tz + 6), MINT, r=5, k=2); r.lathe([(0, 0), (11.5, 0), (11.5, .4), (0, .4)], (tx + 7, 20, tz - 30.4), INK * .35, tilt=-90, n=28); r.lathe([(11.2, -.4), (12.8, 0), (12.8, .8), (11.2, 1.0)], (tx + 7, 20, tz - 30.2), CREAM, tilt=-90, n=28)
    r.tube([(tx + 30, 98, tz - 2), (tx + 30, 88, tz - 2), (tx + 30.5, 78, tz - 2.5)], .22, INK, n=5); r.ball((tx + 30.5, 75, tz - 2.5), 3.2, CORAL, n=14, density=2)

    # ---- plant by the door
    px, pz = 190, -168
    r.lathe([(0, FLOOR), (15, FLOOR), (19, 30), (20, 33), (17.6, 33), (17, 30), (0, 30)], (px, 0, pz), TRIM * .94, n=28); 
    for k in range(17):
        a = k * 2.39996 + .3; L = 26 + 12 * rng.random(); up = 62 + 58 * rng.random() * (1 - .3 * (k % 3)); reach = 20 + 24 * rng.random()
        o = A([px, 30, pz]); d = A([np.cos(a), 0, np.sin(a)]); tip = o + d * reach + [0, up, 0]
        tip[0] = min(tip[0], 214); tip[2] = max(tip[2], -196)
        t = np.linspace(0, 1, 7)[:, None]; stem = o + (tip - o) * t + A([0, 1, 0]) * 14 * (t * (1 - t)); r.tube(stem, .55, LEAF * .9, n=5, density=.4)
        sd = np.cross(d, [0, 1, 0])
        def leaf(U, Wv):
            wdt = L * .46 * np.sin(np.pi * U ** .62) ** .8 * (Wv * 2 - 1); ax_ = L * U
            P = tip + d * (ax_ * .82)[..., None] + sd * wdt[..., None]; P = P + A([0, 1, 0]) * (-(ax_ ** 2) / L * .62 + np.abs(wdt) * .22 + 2 * np.sin(U * 24) * np.abs(Wv * 2 - 1) * .3)[..., None]
            return P.transpose(2, 0, 1)
        g = LEAF * (.8 + .5 * rng.random()); r.surf(leaf, 11, 7, lambda U, Wv: g * (1 + .35 * (np.abs(Wv - .5) < .09))[:, None], density=.8, flip=True)

    # ---- a cat's belongings
    def donut(x, z, R, t, c, inside):
        a = np.linspace(-np.pi * .5, np.pi * .95, 13); r.lathe(np.stack([R + np.cos(a) * t, t * .85 + np.sin(a) * t * .85 + FLOOR], 1), (x, 0, z), c, n=40, density=1.3)
        r.lathe([(0, 4.5 + FLOOR), (R * .5, 4.8 + FLOOR), (R - t * .7, 6 + FLOOR)][::-1], (x, 0, z), inside, n=36, density=1.2)
    donut(138, 92, 25, 9, PINK, CREAM)
    r.span((112, 168), (FLOOR, -.4), (-203, -176), CORAL * .8 + .1, r=.25, skip='-y', density=1.5)                         # feeding mat
    for x, c, fill, h in ((127, SKY, hexc('#8a5a38'), 3.4), (153, MUSTARD, hexc('#cfe6ec'), 3.0)):
        r.lathe([(0, 0), (8.5, 0), (7.6, 5), (7, 5.4), (6.3, 5), (5.6, h)], (x, -.4, -189), c, n=28, density=1.5); r.lathe([(5.8, 0), (3, .5 if h > 3.2 else 0), (0, .8 if h > 3.2 else 0)], (x, h - .5, -189), fill, n=24, density=1.5)
    # ball with a stripe
    def stripes(U, Wv): return np.where((np.abs(Wv - .5) < .10)[:, None], CREAM, np.where((Wv > .5)[:, None], CORAL, SKY))
    a = np.linspace(-np.pi / 2, np.pi / 2, 21); P = np.stack([np.cos(a) * 4.2, np.sin(a) * 4.2], 1)
    r.lathe(P, (64, 3.6, 34), stripes, n=30, rot=30, roll=58, density=3)
    # yarn, with a loose end wandering across the rug
    r.ball((-66, 4.6, -38), 5.4, hexc('#d9708a'), n=28, density=3)
    for k in range(26):
        ax_ = rng.normal(size=3); ax_ /= np.linalg.norm(ax_); u = np.cross(ax_, [.3, .5, .8]); u /= np.linalg.norm(u); v = np.cross(ax_, u); t = np.linspace(0, 2 * np.pi, 25)[:, None]; off = rng.uniform(-.55, .55)
        r.tube(A([-66, 4.6, -38]) + (np.cos(t) * u + np.sin(t) * v) * 5.45 * np.sqrt(1 - off ** 2) + ax_ * off * 5.45, .34, hexc('#d9708a') * rng.uniform(.85, 1.2), n=5, density=2)
    t = np.linspace(0, 1, 34); r.tube(np.stack([-61 + 34 * t + 5 * np.sin(t * 9), np.full(34, .15), -36 + 16 * np.sin(t * 5.3) - 6 * t], 1), .32, hexc('#d9708a'), n=5, density=2)
    # felt mouse
    r.lathe([(0, -5), (1.4, -4.6), (2.7, -2.5), (3, 0), (2.5, 2.6), (1.3, 4.6), (.3, 5.6), (0, 5.7)], (52, 2.2, -58), hexc('#a9adb6'), n=20, tilt=90, rot=200, sub=2, density=3)
    for q in (-1, 1):
        c, _ = Room.turn(A([[q * 2.0, 2.2, 2.0]]), A([[0, 0, 0.]]), 200, (52, 2.2, -58)); r.ball(c[0], 1.5, PINK, n=12, density=3)
    t = np.linspace(0, 1, 14); q, _ = Room.turn(np.stack([2.4 * np.sin(t * 5), -1.6 + 0 * t, -4.6 - 11 * t], 1), np.zeros((14, 3)), 200, (52, 2.2, -58)); r.tube(q, .3 - .15 * t, PINK, n=6, density=2)
    # a cardboard box: the best toy of all
    CARD = hexc('#c69a6a')
    def side(p, size, **k):
        q, _ = Room.turn(A([p], float), A([[0, 0, 0.]]), 28, (-128, FLOOR, 62)); r.box(q[0], size, CARD, rot=28, r=.25, **k)
    side((0, .3, 0), (40, .6, 30)); side((0, 11, 15), (40, 22, .6)); side((0, 11, -15), (40, 22, .6)); side((20, 11, 0), (.6, 22, 30)); side((-20, 11, 0), (.6, 22, 30))
    side((0, 21, 21), (39, .6, 13), tilt=22); side((0, 21, -21), (39, .6, 13), tilt=-22); side((26, 21, 0), (13, .6, 29), roll=-24); side((-26, 20, 0), (13, .6, 29), roll=30)
    return r


def mesh(out):
    import xatlas
    r = build()
    V, N, C, E, F, D = (np.concatenate(a) for a in (r.V, r.N, r.C, r.E, r.F, r.D))
    ar = np.linalg.norm(np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]), axis=1); F, D = F[ar > 1e-6], D[ar > 1e-6]
    print('verts', len(V), 'tris', len(F), 'area m2', round(ar.sum() / 2e4, 1))
    # texture density: things near the rug get more texels
    at = xatlas.Atlas()
    co = xatlas.ChartOptions(); co.max_cost = 4.0; co.max_iterations = 2
    # charts are made per part, scaled by its density, so parts never share a chart
    parts = [(f, d[0]) for f, d in zip(r.F, r.D)]
    vm, uv, ix = [], [], []
    for f, d in parts:
        a = np.linalg.norm(np.cross(V[f[:, 1]] - V[f[:, 0]], V[f[:, 2]] - V[f[:, 0]]), axis=1); f = f[a > 1e-6]
        lo, hi = f.min(), f.max() + 1
        at.add_mesh((V[lo:hi] * d).astype(np.float32), (f - lo).astype(np.uint32), N[lo:hi].astype(np.float32)); vm.append(lo)
    po = xatlas.PackOptions(); po.resolution = SIZE; po.padding = 2; po.bilinear = True; po.bruteForce = False
    lo_, hi_ = .5, 40.
    for _ in range(9):                                  # the largest scale that still fits one square page
        po.texels_per_unit = (lo_ + hi_) / 2 / 10
        at.generate(co, po)
        if at.atlas_count == 1 and at.height <= SIZE: lo_ = (lo_ + hi_) / 2
        else: hi_ = (lo_ + hi_) / 2
    po.texels_per_unit = lo_ / 10; at.generate(co, po)
    print('atlas', at.width, at.height, at.atlas_count, 'texels/cm', round(lo_ / 10, 3), 'charts', at.chart_count, 'fill', at.utilization)
    n = 0; W = []
    for i, lo in enumerate(vm):
        m, ind, u = at[i]; W.append(m + lo); uv.append(u * [at.width, at.height] / SIZE if u.max() <= 1 else u / SIZE); ix.append(ind + n); n += len(m)
    W, uv, ix = map(np.concatenate, (W, uv, ix))
    print('unwrapped verts', len(W))
    np.savez(out + '/room.npz', V=V[W], N=N[W], C=C[W], E=E[W], F=ix, uv=uv)


# ------------------------------------------------------------------ light

def light(out, spp=128):
    import bpy
    T0 = time.time()
    d = np.load(out + '/room.npz'); V, N, C, E, F, uv = (d[k] for k in ('V', 'N', 'C', 'E', 'F', 'uv'))
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'
    cy = sc.cycles; cy.max_bounces = 5; cy.diffuse_bounces = 5; cy.caustics_reflective = cy.caustics_refractive = False; cy.sample_clamp_indirect = 6
    sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs[1].default_value = 0
    B = lambda p: np.stack([p[:, 0], -p[:, 2], p[:, 1]], 1)
    def make(name, V, N, C, E, F, uv):
        me = bpy.data.meshes.new(name); me.from_pydata((B(V) / 100).tolist(), [], F.tolist()); me.update()
        me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.normals_split_custom_set_from_vertices(B(N).tolist())
        me.uv_layers.new(name='b').data.foreach_set('uv', (uv[F.ravel()] * [1, -1] + [0, 1]).ravel().astype(np.float32))
        for k, c in (('Col', np.column_stack([C, E])),):
            me.color_attributes.new(k, 'FLOAT_COLOR', 'POINT').data.foreach_set('color', c.astype(np.float32).ravel())
        o = bpy.data.objects.new(name, me); sc.collection.objects.link(o)
        m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
        at, df, em, mx, ot = (nt.nodes.new(t) for t in ('ShaderNodeVertexColor', 'ShaderNodeBsdfDiffuse', 'ShaderNodeEmission', 'ShaderNodeMixShader', 'ShaderNodeOutputMaterial'))
        at.layer_name = 'Col'; nt.links.new(at.outputs[0], df.inputs[0]); nt.links.new(at.outputs[0], em.inputs[0]); nt.links.new(at.outputs[1], mx.inputs[0])
        nt.links.new(df.outputs[0], mx.inputs[1]); nt.links.new(em.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], ot.inputs[0]); me.materials.append(m)
        return o, m
    sky = E[F[:, 0]] > .5
    room, mroom = make('room', V, N, C, E * 0, F[~sky], uv)
    # ground: one flat sheet for light, seen from above
    g = A([[X0, 0, HZ], [280, 0, HZ], [280, 0, Z1], [X0, 0, Z1]], float); g[:, 1] = FLOOR
    gu = (g[:, [0, 2]] - [X0, HZ]) / GSPAN
    ground, mground = make('ground', g, np.tile([0, 1., 0], (4, 1)), np.tile(hexc('#c49a6b') * .9, (4, 1)), np.zeros(4), A([[0, 2, 1], [0, 3, 2]]), gu)
    a = np.linspace(0, 2 * np.pi, 65)[:-1]; rv = np.vstack([[0, 0, 0], np.stack([np.cos(a) * 100, 0 * a, np.sin(a) * 100], 1)]); ru = (rv[:, [0, 2]] - [X0, HZ]) / GSPAN
    rug, mrug = make('rug', rv, np.tile([0, 1., 0], (65, 1)), np.tile(hexc('#e6dac6'), (65, 1)), np.zeros(65), A([[0, (i + 1) % 64 + 1, i + 1] for i in range(64)]), ru)
    lamps = {}
    def lamp(kind, name, loc, target, power, color, size=None):
        L = bpy.data.lights.new(name, kind); L.energy = power; L.color = color
        o = bpy.data.objects.new(name, L); sc.collection.objects.link(o)
        import mathutils
        p, t = mathutils.Vector(B(A([loc], float))[0] / 100), mathutils.Vector(B(A([target], float))[0] / 100)
        o.location = p; o.rotation_euler = (t - p).to_track_quat('-Z', 'Y').to_euler()
        if size: L.shape = 'RECTANGLE'; L.size, L.size_y = size[0] / 100, size[1] / 100
        lamps[name] = o; return L
    s = SUN * 500
    lamp('SUN', 'sun', s, (0, 0, 0), np.pi * .62, (2.45, 2.12, 1.70)).angle = .0136
    zc, yc = (WIN['z0'] + WIN['z1']) / 2, (WIN['y0'] + WIN['y1']) / 2
    lamp('AREA', 'sky', (X0 - 14, yc, zc), (0, yc - 40, zc), 60, (.88, .97, 1.10), (WIN['z1'] - WIN['z0'], WIN['y1'] - WIN['y0']))
    lamp('AREA', 'fill', (0, TOP - 3, 10), (0, 0, 10), 14, (1.0, .95, .88), (320, 300))
    lamp('AREA', 'hall', (90, TOP - 3, -280), (90, 0, -280), 22, (1.0, .93, .82), (300, 90))
    def bake(objs, size, on, bounce=True, samples=spp):
        img = bpy.data.images.new('b', size, size, float_buffer=True, alpha=True); img.colorspace_settings.name = 'Non-Color'
        for o in (room, ground, rug):
            nt = o.data.materials[0].node_tree; n = nt.nodes.get('target') or nt.nodes.new('ShaderNodeTexImage'); n.name = 'target'; n.image = img; nt.nodes.active = n
            o.select_set(o in objs)
        bpy.context.view_layer.objects.active = objs[0]
        for k, o in lamps.items(): o.hide_render = k not in on
        cy.samples = samples; cy.use_denoising = False
        out_ = None
        for i, o in enumerate(objs):
            for q in (room, ground, rug): q.select_set(q is o)
            bpy.context.view_layer.objects.active = o
            bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'} if bounce else {'DIRECT'}, margin=0, use_clear=i == 0)
        px = np.empty(size * size * 4, np.float32); img.pixels.foreach_get(px); print(f'{time.time()-T0:6.1f}s bake', on, size, flush=True)
        return px.reshape(size, size, 4)[::-1]
    if spp < 0:                                      # look: a few quick views, backfaces in magenta
        for m in (mroom,):
            nt = m.node_tree; ge, e2, m2 = (nt.nodes.new(t) for t in ('ShaderNodeNewGeometry', 'ShaderNodeEmission', 'ShaderNodeMixShader')); e2.inputs[0].default_value = (1, 0, 1, 1)
            o_ = nt.nodes['Material Output']; prev = o_.inputs[0].links[0].from_socket; nt.links.new(ge.outputs['Backfacing'], m2.inputs[0]); nt.links.new(prev, m2.inputs[1]); nt.links.new(e2.outputs[0], m2.inputs[2]); nt.links.new(m2.outputs[0], o_.inputs[0])
        cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co; cam.lens_unit = 'FOV'; cam.angle = 1.35
        import mathutils
        sc.render.resolution_x, sc.render.resolution_y = 560, 380; cy.samples = 24; cy.use_denoising = True; sc.view_settings.view_transform = 'Standard'; sc.view_settings.exposure = -.3
        for i, (p, t) in enumerate([((60, 95, 190), (-60, 60, -200)), ((-150, 110, 120), (120, 50, -120)), ((120, 110, -150), (-60, 60, 160)), ((60, 90, -60), (-230, 90, 40)), ((-60, 60, 60), (75, 60, -200)), ((60, 45, 90), (-30, 0, -20))]):
            p, t = (mathutils.Vector(B(A([q], float))[0] / 100) for q in (p, t)); co.location = p; co.rotation_euler = (t - p).to_track_quat('-Z', 'Y').to_euler()
            sc.render.filepath = f'{out}/look{i}.png'; bpy.ops.render.render(write_still=True)
        print('look', time.time() - T0); return
    R = {}
    # the ground first (what the cat sits on), then everything else
    sheet = [ground, rug]
    R['g_sun'] = bake(sheet, 1024, ['sun'], False, 48)
    R['g_sun_all'] = bake(sheet, 512, ['sun'], True, spp * 2)
    R['g_sky'] = bake(sheet, 512, ['sky', 'fill', 'hall'], True, spp * 2)
    np.savez(out + '/ground.npz', **R)
    R = dict(sun=bake([room], SIZE, ['sun']), sky=bake([room], SIZE, ['sky', 'fill', 'hall']))
    np.savez(out + '/light.npz', **R)


HZ = -345
SIZE = 1536                                     # the room's light map
GSPAN = 560.0                                   # the ground textures cover 5.6 m square from (X0, HZ)

if __name__ == '__main__':
    cmd, out = sys.argv[1:3]
    if cmd == 'mesh': mesh(out)
    elif cmd == 'light': light(out, int(sys.argv[3]) if len(sys.argv) > 3 else 128)
    elif cmd == 'pack':
        from roompack import pack
        pack(out, sys.argv[3])
