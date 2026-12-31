"""
Pack cars into one gzipped file: u32 header length, JSON header, then blocks.
A group is one indexed mesh: positions int16 (1/4 mm), normals int8, slot u8, seed u8, indices u16. `sym` groups hold the right half only.
"""
import gzip, json, struct
import numpy as np
from slots import SLOTS, NAMES

UNIT = 4000.0

def group(soup, sym=True, check=None):
    P = soup.P; G = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); area = np.linalg.norm(G, axis=1); ok = area > 2e-7
    P, N, G = P[ok], soup.N[ok].copy(), G[ok]; tags = [t for t, k in zip(soup.tag, ok) if k]
    wrong = np.einsum('ij,ij->i', G, N.sum(1)) < 0
    P = P.copy(); P[wrong] = P[wrong][:, ::-1]; N[wrong] = N[wrong][:, ::-1]
    q = np.round(P * UNIT).astype(int); n = np.clip(np.round(N * 127), -127, 127).astype(int); index, verts, tri = {}, [], []
    assert np.abs(q).max(initial=0) < 32767, 'too big for int16'
    for k in range(len(q)):
        name, _, seed = tags[k].partition('@'); s = NAMES.index(name); sd = int(seed or 0); t = []
        for c in range(3):
            v = (*q[k, c], *n[k, c], s, sd)
            if v not in index: index[v] = len(verts); verts.append(v)
            t.append(index[v])
        if len(set(t)) == 3: tri.append(t)
    # group triangles by nearness of index for the vertex cache: they already come out in surface order
    assert len(verts) < 65536
    return {'sym': sym, 'v': np.array(verts, int).reshape(-1, 8), 'i': np.array(tri, int).reshape(-1, 3)}

def pack(cars, path):
    """cars = {id: {'info': {...}, 'groups': {name: group}}}"""
    head, blob = {'slots': [[n, SLOTS[n][0], *[round(c, 4) for c in SLOTS[n][1]], SLOTS[n][2]] for n in NAMES], 'cars': {}}, b''
    for cid, c in cars.items():
        gs = {}
        for name, g in c['groups'].items():
            if not len(g['i']): continue
            v = g['v']; nv, ni = len(v), g['i'].size; at = len(blob)
            blob += v[:, :3].astype('<i2').tobytes() + g['i'].astype('<u2').tobytes() + v[:, 3:6].astype('i1').tobytes() + v[:, 6:8].astype('u1').tobytes()
            blob += b'\0' * (-len(blob) % 4); gs[name] = [at, nv, ni, 1 if g['sym'] else 0]
        head['cars'][cid] = {**c['info'], 'groups': gs}
    h = json.dumps(head, separators=(',', ':'), ensure_ascii=False).encode(); h += b' ' * (-(len(h) + 4) % 4)
    z = gzip.compress(struct.pack('<I', len(h)) + h + blob, 9, mtime=0); open(path, 'wb').write(z); return len(z)

def report(cid, c):
    n = {k: len(g['i']) * (2 if g['sym'] else 1) for k, g in c['groups'].items()}; print(f'{cid:10} {sum(n.values()):6} tris  ', n, flush=True)
