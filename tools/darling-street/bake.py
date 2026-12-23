#!/usr/bin/env python3
"""Bake the survey.json of each part of src/prototypes/darling-street from open data.

  node tools/darling-street/dump.mjs > town.json                          # the traced survey
  python3 tools/darling-street/bake.py town.json buildings.json           # needs numpy, pillow, shapely
  python3 tools/darling-street/bake.py west buildings.json                # the stretch to Gladstone Park, after the first
  python3 tools/darling-street/bake.py rest town.json buildings.json water.json [id …]   # the later stretches, after those two

Fetches the 2025 LiDAR ground model (Geoscience Australia) and the property cadastre
(NSW Spatial Services). The backdrop beyond the detailed circle comes from an Overture Maps
extract (GeoJSON-style rows with `geometry`, `height`), and the harbour's edge from its water theme.
"""
import io, json, math, os, sys, urllib.parse, urllib.request
import numpy as np
from PIL import Image
from shapely import STRtree
from shapely.geometry import LineString, Point, Polygon, box as rect, shape
from shapely.ops import linemerge, unary_union

LAT0, LON0 = -33.85845, 151.18596  # 200 Darling Street, from the national address file
MX, MZ = 111320 * math.cos(math.radians(LAT0)), 110922.0
OUT = 'src/prototypes/darling-street/survey.json'
WEST = 'src/prototypes/darling-street/west/survey.json'
local = lambda lon, lat: ((lon - LON0) * MX, -(lat - LAT0) * MZ)


def get(url, **q):
    req = urllib.request.Request(url + '?' + urllib.parse.urlencode(q), headers={'User-Agent': 'darling-street-bake/1.0'})
    return urllib.request.urlopen(req, timeout=50).read()


def grid(x0, z0, nx, nz, pad, step=4):
    """Ground height in metres on a lattice whose first corner is x0, z0."""
    box = (LON0 + (x0 - pad) / MX, LAT0 - (z0 + (nz - 1) * step + pad) / MZ, LON0 + (x0 + (nx - 1) * step + pad) / MX, LAT0 - (z0 - pad) / MZ)
    raw = get('https://services.ga.gov.au/gis/services/DEM_LiDAR_5m_2025/MapServer/WCSServer', service='WCS', request='GetCoverage',
              version='1.0.0', coverage='1', crs='EPSG:4283', bbox=','.join(map(str, box)), resx=5e-5, resy=5e-5, format='GeoTIFF')
    raw = raw[raw.find(b'II*\0'):]
    im = Image.open(io.BytesIO(raw))
    sx, sy, _ = im.tag_v2[33550]
    _, _, _, lon, lat, _ = im.tag_v2[33922]
    a = np.array(im, float)
    # A light blur: 5 m ground models step where walls and kerbs were filtered out.
    pad = np.pad(a, 1, mode='edge')
    a = (a * 4 + pad[:-2, 1:-1] + pad[2:, 1:-1] + pad[1:-1, :-2] + pad[1:-1, 2:]) / 8
    out = np.zeros((nz, nx))
    for j in range(nz):
        for i in range(nx):
            x, z = x0 + i * step, z0 + j * step
            c, r_ = (LON0 + x / MX - lon) / sx - 0.5, (lat - (LAT0 - z / MZ)) / sy - 0.5
            c, r_ = min(max(c, 0), a.shape[1] - 1.001), min(max(r_, 0), a.shape[0] - 1.001)
            i0, j0, u, v = int(c), int(r_), c % 1, r_ % 1
            out[j, i] = (a[j0, i0] * (1 - u) + a[j0, i0 + 1] * u) * (1 - v) + (a[j0 + 1, i0] * (1 - u) + a[j0 + 1, i0 + 1] * u) * v
    return out


def heights(half=156, step=4):
    n = half * 2 // step + 1
    return {'half': half, 'step': step, 'n': n, 'cm': [round(h * 100) for h in grid(-half, -half, n, n, 44).flatten()]}


def footprint(h):
    ax, az, bx, bz = h['f']
    l = math.hypot(bx - ax, bz - az)
    vx, vz = (bz - az) / l * h['d'], -(bx - ax) / l * h['d']
    return Polygon([(ax, az), (bx, bz), (bx + vx, bz + vz), (ax + vx, az + vz)])


def lots(x0=-170, z0=-170, x1=170, z1=170):
    box = (LON0 + x0 / MX, LAT0 - z1 / MZ, LON0 + x1 / MX, LAT0 - z0 / MZ)
    d = json.loads(get('https://portal.spatial.nsw.gov.au/server/rest/services/NSW_Land_Parcel_Property_Theme/MapServer/12/query',
                       geometry=','.join(map(str, box)), geometryType='esriGeometryEnvelope', inSR=4326, outSR=4326, outFields='propid',
                       returnGeometry='true', f='json'))
    seen, out = set(), []
    for f in d['features']:
        ring = max(f['geometry']['rings'], key=len)
        p = Polygon([local(*c[:2]) for c in ring]).buffer(0).simplify(0.12)
        key = (round(p.centroid.x), round(p.centroid.y), round(p.area))
        if key in seen or p.is_empty or p.geom_type != 'Polygon' or p.area < 20:
            continue
        seen.add(key)
        out.append(p)
    return out


def fences(props, town):
    """Lot lines become fences: palings between yards, low pickets on the street."""
    built = unary_union([footprint(h) for h in town['HOUSES']] + [Polygon(b['p']) for b in town['BLOCKS']]).buffer(0.55)
    roads = unary_union([Polygon(r['p']).buffer(0) for r in town['ROADS']]).buffer(0.5)
    # Shop fronts, car parks, driveways and the Watch House garden stay open.
    opened = unary_union([Polygon(q) for q in [
        [(-31, -90), (-12, -90), (2, -72), (-8, -56), (-30, -58)], [(24, -24), (43, -24), (43, 24), (24, 24)],
        [(-92, 31), (-83, 31), (-83, 49), (-92, 49)], [(-130, -26), (-20.5, -26), (-20.5, -36), (-130, -36)],
        [(-20.5, -26), (-20.5, -50), (21, -50), (21, -26)], [(-130, -18), (-27.5, -18), (-27.5, -10), (-130, -10)],
        [(6.5, -22), (17, -22), (17, -1), (6.5, -1)], [(76, -24), (91, -24), (91, 18), (76, 18)],
        [(-94, -70), (-76, -54), (-60, -40), (-76, -28), (-108, -46)], [(12, -57), (24, -42), (27, -46), (18, -60)],
        [(29, -65), (40, -55), (44, -62), (36, -70)]]])
    tree, inner, outer, done = STRtree(props), [], [], set()
    for i, p in enumerate(props):
        c = list(p.exterior.coords)
        for a, b in zip(c, c[1:]):
            n = max(1, round(math.dist(a, b) / 1.0))
            for k in range(n):
                s = [(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) for t in (k / n, (k + 1) / n)]
                m = Point((s[0][0] + s[1][0]) / 2, (s[0][1] + s[1][1]) / 2)
                if math.hypot(m.x, m.y) > 112 or built.contains(m) or opened.contains(m) or roads.contains(m):
                    continue
                shared = any(j != i and props[j].distance(m) < 0.35 for j in tree.query(m.buffer(0.5)))
                key = (round(m.x / 0.7), round(m.y / 0.7))
                if shared and any((key[0] + dx, key[1] + dy) in done for dx in (-1, 0, 1) for dy in (-1, 0, 1) if dx or dy) and key in done:
                    continue
                if shared:
                    if key in done:
                        continue
                    done.add(key)
                (inner if shared else outer).append(LineString(s))
    return joined(inner, outer)


def joined(inner, outer):
    """Metre-long pieces of fence, put back together into runs: 0 between yards, 1 on the street."""
    out = []
    for kind, segs in ((0, inner), (1, outer)):
        merged = linemerge(unary_union(segs).simplify(0)) if segs else None
        for g in getattr(merged, 'geoms', [merged]):
            g = g.simplify(0.15)
            if g.length < 1.6:
                continue
            out.append([kind] + [round(v, 1) for c in g.coords for v in c])
    return out


def backdrop(path, town):
    mine = unary_union([footprint(h) for h in town['HOUSES']] + [Polygon(b['p']) for b in town['BLOCKS']])
    out = []
    for b in json.load(open(path)):
        g = b['geometry']
        for ring in ([g['coordinates'][0]] if g['type'] == 'Polygon' else [q[0] for q in g['coordinates']]):
            p = Polygon([local(*c[:2]) for c in ring]).buffer(0)
            d = math.hypot(p.centroid.x, p.centroid.y)
            if p.area < 25 or not 60 < d < 150 or p.intersection(mine).area > p.area * 0.12 or (d < 104 and p.intersects(mine)):
                continue
            q = list(p.minimum_rotated_rectangle.exterior.coords)[:4]
            out.append([round(v, 1) for c in q for v in c] + [round(min(max(b.get('height') or 5.5, 3.5), 9), 1)])
    return out


def west(path=None):
    """The section that loads as you walk west. Houses, blocks and roads are left to the page, which knows what's been traced."""
    band = LineString([(-100, -24), (-178, -22), (-290, -62)])
    first = json.load(open(OUT))['ground']
    half, n = first['half'], first['n']
    had = np.array(first['cm']).reshape(n, n) / 100
    x0, z0, nx, nz = -392, -160, 64, 68
    g = grid(x0, z0, nx, nz, 24)
    # Two bakes differ by up to a metre, so this one starts from the first survey's edge and eases into its own over 24 m.
    for j in range(nz):
        was = had[min(max((z0 + 4 * j + half) // 4, 0), n - 1)]
        off = was[0] - g[j, (-half - x0) // 4]
        for i in range(nx):
            x = x0 + 4 * i
            if x >= -half:
                g[j, i] = was[(x + half) // 4]
            elif x > -half - 24:
                t = (x + half + 24) / 24
                g[j, i] += off * t * t * (3 - 2 * t)
    seen, props = set(), []
    for a, b in ((-350, -220), (-220, -90)):
        for c, d in ((-160, -5), (-5, 150)):
            for p in lots(a, c, b, d):
                key = (round(p.centroid.x), round(p.centroid.y), round(p.area))
                if key not in seen and p.distance(band) < 92:
                    seen.add(key)
                    props.append(p)
    tree, inner, outer, done = STRtree(props), [], [], set()
    for i, p in enumerate(props):
        c = list(p.exterior.coords)
        for a, b in zip(c, c[1:]):
            n = max(1, round(math.dist(a, b)))
            for k in range(n):
                s = [(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) for t in (k / n, (k + 1) / n)]
                m = Point((s[0][0] + s[1][0]) / 2, (s[0][1] + s[1][1]) / 2)
                if m.x > -108 or m.distance(band) > 70:
                    continue
                key = (round(m.x / 0.7), round(m.y / 0.7))
                if any(j != i and props[j].distance(m) < 0.35 for j in tree.query(m.buffer(0.5))):
                    if key not in done:
                        done.add(key)
                        inner.append(LineString(s))
                else:
                    outer.append(LineString(s))
    far = []
    for b in json.load(open(path)) if path else []:
        q = b['geometry']
        for ring in ([q['coordinates'][0]] if q['type'] == 'Polygon' else [r[0] for r in q['coordinates']]):
            p = Polygon([local(*c[:2]) for c in ring]).buffer(0)
            if p.area < 25 or p.centroid.x > -94 or p.distance(band) > 76:
                continue
            far.append([round(v, 1) for c in list(p.minimum_rotated_rectangle.exterior.coords)[:4] for v in c] + [round(min(max(b.get('height') or 5.5, 3.5), 9), 1)])
    return {'ground': {'x': x0, 'z': z0, 'step': 4, 'nx': nx, 'nz': nz, 'cm': [round(h * 100) for h in g.flatten()]},
            'lots': [[round(v, 1) for c in list(p.exterior.coords)[:-1] for v in c] for p in props], 'fences': joined(inner, outer), 'far': far}


def hill(harbour):
    """One lattice of heights for the whole route, so that neighbouring stretches agree wherever they overlap."""
    x0, z0, nx, nz = -1040, -372, 501, 124
    raw = np.concatenate([grid(x0 + i * 4, z0, min(126, nx - i), nz, 24) for i in range(0, nx, 126)], 1)
    known = np.full((nz, nx), np.nan)
    for g in (json.load(open(WEST))['ground'], json.load(open(OUT))['ground']):
        gx, gz, w, h = (g['x'], g['z'], g['nx'], g['nz']) if 'nx' in g else (-g['half'], -g['half'], g['n'], g['n'])
        a = np.array(g['cm']).reshape(h, w) / 100
        for j in range(h):
            for i in range(w):
                p, q = (gz + 4 * j - z0) // 4, (gx + 4 * i - x0) // 4
                if 0 <= p < nz and 0 <= q < nx:
                    known[p, q] = a[j, i]
    # Ease from what's already built on into this survey over 28 metres.
    rim = [(j, i) for j in range(nz) for i in range(nx) if not np.isnan(known[j, i])
           and any(0 <= j + b < nz and 0 <= i + a < nx and np.isnan(known[j + b, i + a]) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
    rj, ri = np.array(rim).T
    off = known[rj, ri] - raw[rj, ri]
    out = raw.copy()
    for j in range(nz):
        for i in range(nx):
            if not np.isnan(known[j, i]):
                out[j, i] = known[j, i]
                continue
            d = np.hypot(rj - j, ri - i) * 4
            k = int(d.argmin())
            if d[k] < 28:
                t = 1 - d[k] / 28
                out[j, i] += off[k] * t * t * (3 - 2 * t)
            elif harbour.contains(Point(x0 + 4 * i, z0 + 4 * j)):
                out[j, i] = -2.5
    return x0, z0, out


def rest(town, path, water, only):
    """Every stretch after the west, or `only` some, and the harbour's outline. Only the ground, the lot lines and the plain masses: what stands there is drawn by hand."""
    sea = max((shape(w['geometry']) for w in json.load(open(water)) if w['geometry']['type'].endswith('Polygon') and w.get('class') == 'water'), key=lambda g: g.area)
    whole = unary_union([Polygon([local(*c[:2]) for c in g.exterior.coords]).buffer(0) for g in getattr(sea, 'geoms', [sea])])
    harbour = whole.intersection(rect(60, -900, 1700, 700)).simplify(0.4)
    hx, hz, high = hill(harbour)
    builds = []
    for b in json.load(open(path)):
        q = b['geometry']
        for ring in ([q['coordinates'][0]] if q['type'] == 'Polygon' else [r[0] for r in q['coordinates']]):
            builds.append((Polygon([local(*c[:2]) for c in ring]).buffer(0), b.get('height') or 5.5))
    for r in town['REACHES'][1:]:
        if only and r['id'] not in only:
            continue
        band, claim, reach = LineString(r['path']), Polygon(r['claim']), r['paint'] + 34
        x0, z0, x1, z1 = band.bounds
        i0, j0 = int((x0 - reach - hx) // 4), int((z0 - reach - hz) // 4)
        i1, j1 = int((x1 + reach - hx) // 4) + 1, int((z1 + reach - hz) // 4) + 1
        i0, j0, i1, j1 = max(i0, 0), max(j0, 0), min(i1, high.shape[1] - 1), min(j1, high.shape[0] - 1)
        cut = high[j0:j1 + 1, i0:i1 + 1]
        seen, props = set(), []
        xs, zs = np.linspace(x0 - 90, x1 + 90, 4), np.linspace(z0 - 90, z1 + 90, 3)
        for a, b in zip(xs, xs[1:]):
            for c, d in zip(zs, zs[1:]):
                for p in lots(a, c, b, d):
                    key = (round(p.centroid.x), round(p.centroid.y), round(p.area))
                    if key not in seen and p.distance(band) < 92:
                        seen.add(key)
                        props.append(p)
        tree, inner, outer, done = STRtree(props), [], [], set()
        for i, p in enumerate(props):
            c = list(p.exterior.coords)
            for a, b in zip(c, c[1:]):
                n = max(1, round(math.dist(a, b)))
                for k in range(n):
                    s = [(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) for t in (k / n, (k + 1) / n)]
                    m = Point((s[0][0] + s[1][0]) / 2, (s[0][1] + s[1][1]) / 2)
                    if m.distance(band) > r['paint'] + 10 or not claim.contains(m) or harbour.contains(m):
                        continue
                    key = (round(m.x / 0.7), round(m.y / 0.7))
                    if any(j != i and props[j].distance(m) < 0.35 for j in tree.query(m.buffer(0.5))):
                        if key not in done:
                            done.add(key)
                            inner.append(LineString(s))
                    else:
                        outer.append(LineString(s))
        far = [[round(v, 1) for c in list(p.minimum_rotated_rectangle.exterior.coords)[:4] for v in c] + [round(min(max(h, 3.5), 9), 1)]
               for p, h in builds if p.area >= 25 and p.distance(band) < r['paint'] + 16]
        yield f"src/prototypes/darling-street/{r['id']}/survey.json", {
            'ground': {'x': hx + 4 * i0, 'z': hz + 4 * j0, 'step': 4, 'nx': cut.shape[1], 'nz': cut.shape[0], 'cm': [round(h * 100) for h in cut.flatten()]},
            'lots': [[round(v, 1) for c in list(p.exterior.coords)[:-1] for v in c] for p in props], 'fences': joined(inner, outer), 'far': far}
    yield 'src/prototypes/darling-street/harbour.json', [[round(v, 1) for c in list(g.exterior.coords)[:-1] for v in c] for g in getattr(harbour, 'geoms', [harbour]) if g.area > 50]


def save(out, data):
    s = json.dumps(data, separators=(',', ':'))
    os.makedirs(os.path.dirname(out), exist_ok=True)
    open(out, 'w').write(s)
    print(out, f"{len(data['lots'])} lots, {len(data['fences'])} fences, {len(data['far'])} far buildings," if isinstance(data, dict) else '', f'{len(s) // 1024} KB', flush=True)


if sys.argv[1] == 'rest':
    for out, data in rest(json.load(open(sys.argv[2])), sys.argv[3], sys.argv[4], sys.argv[5:]):
        save(out, data)
    sys.exit()
extract = sys.argv[2] if len(sys.argv) > 2 else None
if sys.argv[1] == 'west':
    data, out = west(extract), WEST
else:
    town = json.load(open(sys.argv[1]))
    props = lots()
    data, out = {
        'ground': heights(),
        'lots': [[round(v, 1) for c in list(p.exterior.coords)[:-1] for v in c] for p in props if p.distance(Point(0, 0)) < 150],
        'fences': fences(props, town),
        'far': backdrop(extract, town) if extract else [],
    }, OUT
save(out, data)
