"""Turns the baked room into files the browser loads: room.bin, light.webp, ground.webp, sunmask.webp, wood.webp, pile.webp."""
import json, gzip, os
import numpy as np
from PIL import Image

LMAX, GMAX = 4.0, 2.0                           # brightest light the maps can hold; room.ts undoes this
SKY = 1.0                                       # how much window glow to mix with the sun


def soften(a, s):
    """Gaussian blur, edges held."""
    k = int(np.ceil(s * 3)); w = np.exp(-.5 * (np.arange(-k, k + 1) / s) ** 2); w /= w.sum()
    for ax in (0, 1):
        p = np.pad(a, [(k, k) if i == ax else (0, 0) for i in range(a.ndim)], mode='edge'); n = a.shape[ax]
        a = sum(v * np.take(p, np.arange(i, i + n), ax) for i, v in enumerate(w))
    return a


def clean(L, mask, it=2):
    """Denoise inside each chart, then grow the charts outwards so filtering never picks up black."""
    m = mask.astype(np.float32); X = np.log(np.maximum(L, 1e-3)) * m[..., None]
    for _ in range(it):
        w = np.zeros_like(m); Y = np.zeros_like(X); k = 2
        for dy in range(-k, k + 1):
            for dx in range(-k, k + 1):
                Z = np.roll(X, (dy, dx), (0, 1)); q = np.roll(m, (dy, dx), (0, 1))
                e = np.exp(-(dx * dx + dy * dy) / 4.0) * q * np.exp(-((Z - X).mean(-1) / .28) ** 2)
                w += e; Y += Z * e[..., None]
        X = Y / np.maximum(w, 1e-6)[..., None] * m[..., None]
    L = np.exp(X); known = mask.copy()
    for _ in range(8):
        grow = known.copy()
        for o in ((0, 1), (1, 0), (0, -1), (-1, 0), (1, 1), (-1, -1), (1, -1), (-1, 1)): grow |= np.roll(known, o, (0, 1))
        new = grow & ~known
        s = sum(np.roll(L * known[..., None], o, (0, 1)) for o in ((0, 1), (1, 0), (0, -1), (-1, 0), (1, 1), (-1, -1), (1, -1), (-1, 1))); c = sum(np.roll(known.astype(float), o, (0, 1)) for o in ((0, 1), (1, 0), (0, -1), (-1, 0), (1, 1), (-1, -1), (1, -1), (-1, 1)))
        L[new] = (s / np.maximum(c, 1)[..., None])[new]; known = grow
    if (~known).any(): L[~known] = L[mask].mean(0)
    return L


def noise(n, sx, sy, seed):
    """Tileable smooth noise with a given grain size in pixels."""
    f = np.fft.fft2(np.random.default_rng(seed).normal(size=(n, n))); k = np.fft.fftfreq(n)
    x = np.real(np.fft.ifft2(f * np.exp(-2 * np.pi ** 2 * ((k[None] * sx) ** 2 + (k[:, None] * sy) ** 2)))); return (x - x.mean()) / x.std()


def wood(n=1024, rows=12):
    """Oak planks running along x; the tile is 144 cm square."""
    rng = np.random.default_rng(3); H = n // rows
    out = np.zeros((n, n, 3)); base = np.array([.60, .385, .205])
    fine, mid, warp = noise(n, 60, .8, 1), noise(n, 150, 3, 2), noise(n, 90, 14, 4)
    pores = np.clip(noise(n, 14, .55, 6) - 1.3, 0, 1)
    y, x = np.mgrid[0:n, 0:n]
    for r in range(rows):
        a, b = round(r * n / rows), round((r + 1) * n / rows); cut = sorted(rng.uniform(0, n, 2)); 
        if cut[1] - cut[0] < n * .3: cut[1] = (cut[0] + n * .5) % n; cut.sort()
        Y, X = y[a:b], x[a:b]; plank = (X > cut[0]) & (X < cut[1])
        for q in (0, 1):
            m = plank == bool(q); off = rng.integers(0, n); sh = rng.normal(0, .09); hue = rng.normal(0, .03)
            ring = np.sin((Y - a) * .16 + np.roll(warp, off, 1)[a:b] * 1.5 + rng.uniform(0, 6)) * .5
            v = 1 + sh + .055 * np.roll(fine, off, 1)[a:b] + .05 * np.roll(mid, off, 0)[a:b] + .05 * ring - .28 * np.roll(pores, off, 1)[a:b]
            c = base * np.array([1 + hue, 1, 1 - hue * 1.5]); out[a:b][m] = (v[..., None] * c)[m]
        gap = np.minimum(Y - a, b - 1 - Y) / 1.6; ends = np.minimum(np.abs(X - cut[0]), np.abs(X - cut[1])) / 1.4
        out[a:b] *= (.42 + .58 * np.clip(np.minimum(gap, ends), 0, 1))[..., None]
    return np.clip(out, 0, 1)


def pile(n=768, cells=38):
    """A looped wool rug, 19 cm square: normal in rg, height and shade in b."""
    rng = np.random.default_rng(8); h = np.zeros((n, n)); s = n / cells
    Y, X = np.mgrid[-14:15, -14:15].astype(float); tone = np.zeros((n, n))
    for j in range(cells):
        for i in rng.permutation(cells):
            cx, cy = (i + .5 * (j % 2) + rng.uniform(.2, .8)) * s, (j + rng.uniform(.25, .75)) * s; a = rng.normal(.5, .7)
            ix, iy = int(cx), int(cy); dx, dy = X - (cx - ix), Y - (cy - iy); u, v = dx * np.cos(a) + dy * np.sin(a), -dx * np.sin(a) + dy * np.cos(a)
            L, W = s * .74, s * .46; q = (u / L) ** 2 + (v / W) ** 2
            z = (rng.uniform(.62, 1) * np.sqrt(np.clip(1 - q, 0, 1)) + .075 * np.sin(u * 1.35 + v * 1.9) * (q < 1)) * (1 - .25 * (np.abs(v) < W * .16))
            yy, xx = np.ix_((np.arange(iy - 14, iy + 15)) % n, (np.arange(ix - 14, ix + 15)) % n); o = h[yy, xx]; m = z > o; h[yy, xx] = np.where(m, z, o); t = tone[yy, xx]; tone[yy, xx] = np.where(m, rng.normal(0, .06), t)
    h += .035 * noise(n, 1.2, 1.2, 9); g = 3.6
    dx, dy = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * g, (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * g; l = np.sqrt(dx * dx + dy * dy + 1)
    f = np.fft.fft2(h); k = np.fft.fftfreq(n); blur = np.real(np.fft.ifft2(f * np.exp(-2 * np.pi ** 2 * 49 * (k[None] ** 2 + k[:, None] ** 2))))
    shade = np.clip(.62 + .75 * (h - blur) + .25 * (h - .5) + tone, .08, 1)
    return np.stack([-dx / l * .5 + .5, -dy / l * .5 + .5, shade], -1)


def save(a, path, q): Image.fromarray(np.round(np.clip(a, 0, 1) * 255).astype(np.uint8)).save(path, quality=q, method=6); print(os.path.basename(path), os.path.getsize(path) // 1024, 'KB')


def pack(out, dest):
    d = np.load(out + '/room.npz'); g = np.load(out + '/ground.npz')
    down = lambda a, n: a.reshape(n, a.shape[0] // n, n, a.shape[1] // n, -1).mean((1, 3))
    full = .62 * np.array([2.45, 2.12, 1.70]) * (.66 / np.sqrt(1 + .66 ** 2 + .34 ** 2))
    mask = (g['g_sun'][..., :3] / full).mean(-1).clip(0, 1)
    I = np.maximum(g['g_sun_all'][..., :3] - down(g['g_sun'][..., :3], 512), 0) + SKY * g['g_sky'][..., :3]
    I = soften(clean(I, np.ones(I.shape[:2], bool), 3), 1.2)
    c = I[int((0 + 345) / 560 * 512), int(230 / 560 * 512)]; print('light where the cat sits', c.round(3))
    save(np.sqrt(I / GMAX), dest + '/ground.webp', 88); save(soften(mask, .8), dest + '/sunmask.webp', 82)
    save(np.sqrt(wood() ** 1.0), dest + '/wood.webp', 80); save(pile(), dest + '/pile.webp', 50)
    if not os.path.exists(out + '/light.npz'): return
    b = np.load(out + '/light.npz'); m = b['sun'][..., 3] > .5; L = b['sun'][..., :3] + SKY * b['sky'][..., :3]
    save(np.sqrt(clean(L, m) / LMAX), dest + '/light.webp', 88)
    arrays, blob = {}, bytearray()
    def put(name, a):
        nonlocal blob
        while len(blob) % 4: blob += b'\0'
        arrays[name] = dict(type=str(a.dtype), offset=len(blob), length=int(a.size)); blob += np.ascontiguousarray(a).tobytes()
    put('position', np.round(np.clip(d['V'], -800, 800) * 40).astype(np.int16)); put('uv', np.round(d['uv'].clip(0, 1) * 65535).astype(np.uint16))
    put('color', np.round(np.column_stack([np.sqrt(d['C'].clip(0, 1)), d['E']]) * 255).astype(np.uint8)); put('index', d['F'].astype(np.uint16))
    hj = json.dumps(dict(scale=1 / 40, arrays=arrays), separators=(',', ':')).encode(); hj += b' ' * (-len(hj) % 4)
    raw = gzip.compress(np.uint32([len(hj)]).tobytes() + hj + bytes(blob), 9); open(dest + '/room.bin', 'wb').write(raw); print('room.bin', len(raw) // 1024, 'KB')
