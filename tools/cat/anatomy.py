"""Skeleton and flesh of the cat, in centimetres. Rest pose: standing square, mouth ajar (so the
mouth has an inside), looking down +Z. X is the cat's left."""
import numpy as np
from field import ROW, ELL, CONE

A = np.array


def rx(a): c, s = np.cos(a), np.sin(a); return A([[1, 0, 0], [0, c, -s], [0, s, c]])
def ry(a): c, s = np.cos(a), np.sin(a); return A([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def rz(a): c, s = np.cos(a), np.sin(a); return A([[c, -s, 0], [s, c, 0], [0, 0, 1]])
def euler(p, y=0, r=0): return ry(np.radians(y)) @ rx(np.radians(p)) @ rz(np.radians(r))


D = np.pi / 180
HEAD = A([0, 29.2, 21.4])          # point between the eyes
JAW = HEAD + A([0, -1.3, -2.6])    # jaw hinge
AJAR = 15 * D                      # how far the mouth is open in the rest sculpt

# name: (parent, joint position)
BONES = {
    'pelvis': (None, (0, 22.6, -10.4)),
    'lumbar': ('pelvis', (0, 23.4, -5.0)),
    'thorax': ('lumbar', (0, 23.3, 0.5)),
    'chest': ('thorax', (0, 22.8, 5.8)),
    'neck1': ('chest', (0, 24.0, 11.4)),
    'neck2': ('neck1', (0, 25.6, 14.0)),
    'head': ('neck2', (0, 27.5, 16.4)),
    'jaw': ('head', tuple(JAW)),
}
for s, n in ((1, 'L'), (-1, 'R')):
    BONES.update({
        'ear' + n: ('head', (s * 2.45, 31.1, 18.4)),
        'eye' + n: ('head', tuple(HEAD + A([s * 1.86, -0.05, -0.42]))),
        'scap' + n: ('chest', (s * 2.4, 25.8, 6.9)),
        'hume' + n: ('scap' + n, (s * 3.2, 19.4, 10.9)),
        'fore' + n: ('hume' + n, (s * 3.6, 13.0, 7.6)),
        'hand' + n: ('fore' + n, (s * 3.5, 4.0, 8.9)),
        'toeF' + n: ('hand' + n, (s * 3.5, 1.3, 10.0)),
        'femu' + n: ('pelvis', (s * 3.0, 20.4, -11.7)),
        'tibi' + n: ('femu' + n, (s * 4.3, 13.4, -6.3)),
        'meta' + n: ('tibi' + n, (s * 3.8, 7.0, -14.3)),
        'toeH' + n: ('meta' + n, (s * 3.8, 1.3, -12.3)),
    })
TAIL_N = 9
_d = A([0, -0.34, -0.94]); _p = A([0, 23.0, -15.0])
for i in range(TAIL_N):
    BONES[f'tail{i}'] = ('pelvis' if i == 0 else f'tail{i-1}', tuple(_p + _d * 3.05 * i))
TAIL_END = _p + _d * 3.05 * TAIL_N
NAMES = list(BONES)
IDX = {n: i for i, n in enumerate(NAMES)}
PARENT = [(-1 if BONES[n][0] is None else IDX[BONES[n][0]]) for n in NAMES]
J = A([BONES[n][1] for n in NAMES], float)

# Eyes: ball centre, radius and gaze axis (cats' eyes face forwards, a few degrees outwards).
EYE_R = 1.24
LID_R = 1.35
EYE_L, EYE_H = 1.15, 0.98     # half width and height of the opening
EYE_SLANT = 12 * D


def eye_frame(s):
    """Rows u (towards the outer corner), v (up), w (gaze)."""
    f = A([s * np.sin(5 * D), np.sin(2 * D), 1.0]); f /= np.linalg.norm(f)
    out = A([s, 0, 0]) - f * (f @ A([s, 0, 0])); out /= np.linalg.norm(out)
    up = np.cross(f, out) * s
    c, sn = np.cos(EYE_SLANT), np.sin(EYE_SLANT)
    return A([out * c + up * sn, up * c - out * sn, f])


def eye_centre(s): return A(BONES['eyeL' if s > 0 else 'eyeR'][1], float)


def lid_curves(u):
    """Upper and lower lid heights at u (inner corner negative), in the eye frame."""
    t = np.clip(np.abs(u) / EYE_L, 0, 1)
    droop = 0.17 * np.maximum(0, -u / EYE_L) ** 3
    return EYE_H * 0.78 * (1 - t ** 2.1) ** 0.86 - droop, -EYE_H * 0.86 * (1 - t ** 2) ** 0.95 - droop


def almond(V, s, reach=2.5):
    """Signed in-plane distance to the eye opening (negative inside), for points in front of the eye."""
    p = (V - eye_centre(s)) @ eye_frame(s).T
    top, bot = lid_curves(p[:, 0])
    d = np.maximum(p[:, 1] - top, bot - p[:, 1])
    out = np.abs(p[:, 0]) - EYE_L
    d = np.where(out > 0, np.hypot(np.maximum(out, 0), p[:, 1] + 0.17 * (p[:, 0] < 0)), np.maximum(d, out))
    return np.where((p[:, 2] > 0.1) & (np.linalg.norm(p, axis=1) < reach), d, 9.0)


# Ids of the carved surfaces, read back as masks.
CUT_MOUTH, CUT_NOSE, CUT_LIP, CUT_EAR = 3, 4, 5, 6

BREED_SHAPES = {
    # width of face / muzzle length / cheek fullness / body girth / leg girth / ear
    'base': {},
    'cobby': dict(face=1.10, muzzle=0.62, cheek=1.32, girth=1.16, leg=1.20, neck=1.16, chin=1.05, brow=1.12, nose_y=0.22, tail=1.15),
    'slim': dict(face=0.88, muzzle=1.28, cheek=0.70, girth=0.86, leg=0.84, neck=0.84, chin=0.95, brow=0.93, nose_y=0.0, tail=0.8),
}


def ear_frame(s, face=1.0):
    """Where an ear stands on the skull, and its axes: up its length, out of its opening, across it."""
    base = HEAD + A([s * 2.45 * (1 + (face - 1) * .8), 1.40, -3.0])
    up = A([s * 0.44, 1.0, -0.06]); up /= np.linalg.norm(up)
    fw = A([s * 0.42, 0.06, 1.0]); fw -= up * (fw @ up); fw /= np.linalg.norm(fw)
    return base, up, fw, np.cross(up, fw)


class Flesh:
    """Collects primitives, remembers their bones, and can re-pose them all."""

    def __init__(self, shape=None):
        self.rows, self.bone, self.bone_b, self.kg = [], [], [], []
        self.g = -1
        self.build({**dict(face=1, muzzle=1, cheek=1, girth=1, leg=1, neck=1, chin=1, brow=1, nose_y=0, tail=1), **(shape or {})})
        self.P = A(self.rows, float)
        self.G = A(self.kg, float)
        self.bone = A(self.bone); self.bone_b = A(self.bone_b)

    def group(self, k): self.g += 1; self.kg.append(k)

    def ell(self, bone, c, r, k=1.0, rot=None, cut=0):
        row = np.zeros(ROW); row[0] = ELL; row[1] = self.g; row[2] = k; row[3] = 1 if cut else 0
        row[4:7] = c; row[7:16] = (np.eye(3) if rot is None else rot.T).ravel(); row[16:19] = r; row[19] = cut
        self.rows.append(row); self.bone.append(IDX[bone]); self.bone_b.append(IDX[bone])

    def cone(self, bone, a, b, ra, rb, k=1.0, bone_b=None, cut=0):
        row = np.zeros(ROW); row[0] = CONE; row[1] = self.g; row[2] = k; row[3] = 1 if cut else 0
        row[4:7] = a; row[7:10] = b; row[16] = ra; row[17] = rb; row[19] = cut
        self.rows.append(row); self.bone.append(IDX[bone]); self.bone_b.append(IDX[bone_b or bone])

    def posed(self, R, X):
        """R[b], X[b]: bone rotation and joint position. Returns the primitive table in that pose."""
        P = self.P.copy()
        for i, r in enumerate(P):
            b = self.bone[i]
            P[i, 4:7] = R[b] @ (r[4:7] - J[b]) + X[b]
            if r[0] == CONE:
                b2 = self.bone_b[i]
                P[i, 7:10] = R[b2] @ (r[7:10] - J[b2]) + X[b2]
            else:
                P[i, 7:16] = (r[7:16].reshape(3, 3) @ R[b].T).ravel()
        return P

    def build(s, q):
        gi, lg = q['girth'], q['leg']
        # ---- trunk: a chain of ribs and belly, deeper than it is wide
        s.group(1.0)
        for bone, z, y, w, hh, l in (
            ('chest', 13.4, 22.2, 3.7, 4.0, 3.2), ('chest', 10.6, 21.3, 4.4, 5.0, 3.6),
            ('chest', 7.0, 20.6, 4.7, 5.5, 3.8), ('thorax', 3.4, 20.5, 4.8, 5.3, 4.0),
            ('thorax', -0.4, 20.6, 4.8, 5.1, 4.0), ('lumbar', -4.2, 20.9, 4.6, 4.8, 4.0),
            ('lumbar', -7.6, 21.2, 4.4, 4.5, 3.8), ('pelvis', -11.0, 21.2, 4.3, 4.3, 3.8),
            ('pelvis', -14.2, 21.0, 3.5, 3.8, 3.3)):
            s.ell(bone, (0, y - (gi - 1) * 2.4, z * .9), (w * gi, hh * (1 + (gi - 1) * .75), l * .92), 2.2)
        # ---- neck
        s.group(2.4)
        nk = q['neck']
        s.cone('neck1', (0, 21.8, 10.0), (0, 24.7, 13.4), 4.7 * nk, 4.0 * nk, 0.5, 'neck2')
        s.cone('neck2', (0, 24.7, 13.4), (0, 27.6, 16.8), 4.0 * nk, 3.3 * nk, 0.5, 'head')
        # ---- head
        s.group(1.7)
        f, mz, ck, br = q['face'], q['muzzle'], q['cheek'], q['brow']
        H = lambda x, y, z: HEAD + A([x, y, z])
        ny = q['nose_y']; mzz = lambda z: 0.55 + (z - 0.55) * mz
        s.ell('head', H(0, 0.60, -3.6), (3.05 * f, 2.62 * br, 3.5), 1.0)               # cranium
        s.ell('head', H(0, 0.80, -1.75), (2.25 * f, 1.95 * br, 2.0), 1.2)             # forehead
        s.cone('head', H(0, 0.62, -0.40), H(0, -0.80 + ny, mzz(1.62)), 0.98, 0.70, 1.0)  # bridge of the nose
        for e in (1, -1):
            s.ell('head', H(e * 1.55 * f, 0.90, -0.95), (1.2, 0.58 * br, 0.95), 0.9)          # brow
            s.ell('head', H(e * 2.75 * f, -0.15, -2.1), (1.35, 1.35 * br, 1.75), 1.3)         # temple and cheekbone
            s.ell('head', H(e * 2.50 * f, -1.30, -1.45), (1.50 * ck, 1.45 * ck, 1.8), 1.4)   # cheek
            s.ell('head', H(e * 1.35, -1.15, 0.45), (1.05, 0.85, 0.95), 0.9)                    # under the eye
            s.ell('head', eye_centre(e), (LID_R, LID_R, LID_R), 0.55)                            # lids
            s.ell('head', H(e * 0.80, -1.72 + ny * .6, mzz(1.36)), (1.02, 0.72, 0.94), 0.45)  # whisker pads
            s.ell('head', H(e * 0.36, -1.17 + ny, mzz(2.16)), (0.24, 0.22, 0.32), 0.28)       # nostril wings
            s.ell('head', H(e * 2.05 * f, 1.45, -3.1), (0.95, 0.95, 1.2), 1.7)                # ear footing
        s.ell('head', H(0, -1.06 + ny, mzz(2.18)), (0.50, 0.33, 0.40), 0.35)                  # nose tip
        # ---- jaw, swung open about its hinge
        s.group(0.42)
        O = rx(AJAR)
        Q = lambda x, y, z: JAW + O @ (H(x, y, z) - JAW)
        cn = q['chin']
        s.ell('jaw', Q(0, -2.55, mzz(1.34)), (0.68 * cn, 0.50, 0.80), 0.7, rot=O)
        s.cone('jaw', Q(0, -2.75, 0.6), Q(0, -2.5, -1.4), 0.82 * cn, 1.35, 0.9)
        for e in (1, -1):
            s.cone('jaw', Q(e * 0.48, -2.52, 0.9), Q(e * 1.7, -1.9, -1.6), 0.54, 0.95, 0.8)
        # ---- legs
        for e, n in ((1, 'L'), (-1, 'R')):
            B = lambda name: A(BONES[name + n][1], float)
            X = lambda x, y, z: A([e * x, y, z - 1.0])      # forelegs
            s.group(1.7)
            s.cone('scap' + n, X(1.9, 23.6, 7.6), X(2.7, 20.2, 10.8), 1.75 * lg, 2.2 * lg, 1.6)
            s.cone('hume' + n, X(2.8, 19.6, 10.8), X(3.6, 13.6, 9.0), 2.2 * lg, 1.55 * lg, 1.5)
            s.cone('fore' + n, X(3.7, 12.9, 8.7), X(3.62, 8.0, 9.4), 1.5 * lg, 1.12 * lg, 0.6)
            s.cone('fore' + n, X(3.62, 8.0, 9.4), X(3.6, 4.0, 9.9), 1.12 * lg, 0.95 * lg, 0.2)
            s.cone('hand' + n, X(3.6, 4.0, 9.9), X(3.6, 1.9, 10.7), 0.95 * lg, 1.05 * lg, 0.2)
            s.paw('hand' + n, 'toeF' + n, X, 3.6, 10.7, lg, 1.0)
            s.group(1.9)
            X = lambda x, y, z: A([e * x, y, z + 1.3])      # hind legs
            s.ell('femu' + n, X(2.95, 19.0, -12.4), (2.5 * lg, 4.3 * lg, 3.8 * lg), 1.5, rot=rx(-32 * D))
            s.cone('lumbar', X(2.6, 19.4, -5.2), X(3.9, 14.6, -8.6), 1.7, 1.5 * lg, 2.0, 'femu' + n)      # flank fold
            s.cone('femu' + n, X(3.1, 18.6, -11.4), X(4.05, 13.9, -8.2), 2.8 * lg, 1.75 * lg, 1.8)
            s.cone('femu' + n, X(3.0, 18.0, -14.3), X(3.8, 12.4, -11.6), 2.2 * lg, 1.2 * lg, 1.4, 'tibi' + n)
            s.cone('tibi' + n, X(4.2, 13.4, -8.3), X(3.95, 9.8, -12.1), 1.6 * lg, 1.05 * lg, 0.8)
            s.cone('tibi' + n, X(3.95, 9.8, -12.1), X(3.8, 6.9, -15.4), 1.05 * lg, 0.82 * lg, 0.2)
            s.cone('meta' + n, X(3.8, 6.9, -15.4), X(3.8, 1.8, -13.9), 0.82 * lg, 0.98 * lg, 0.2)
            s.paw('meta' + n, 'toeH' + n, X, 3.8, -13.9, lg, 0.94)
        # ---- tail
        s.group(1.4)
        r = lambda i: (1.20 - 0.052 * i) * q['tail']
        for i in range(TAIL_N):
            a = J[IDX[f'tail{i}']]; b = J[IDX[f'tail{i+1}']] if i + 1 < TAIL_N else TAIL_END
            s.cone(f'tail{i}', a, b, r(i), r(i + 1), 0.15, f'tail{min(i+1, TAIL_N-1)}')
        # ---- cuts
        s.group(1.0)
        for e in (1, -1):
            s.ell('head', H(e * 0.32, -1.26 + ny, mzz(2.52)), (0.085, 0.12, 0.34), 0.14, rot=ry(e * 24 * D) @ rz(e * 30 * D), cut=CUT_NOSE)
            s.ell('head', H(e * 0.45, -1.22 + ny, mzz(2.39)), (0.15, 0.045, 0.22), 0.14, rot=ry(e * 50 * D), cut=CUT_NOSE)
        s.cone('head', H(0, -1.42 + ny, mzz(2.58)), H(0, -2.12 + ny * .6, mzz(2.28)), 0.05, 0.07, 0.20, cut=CUT_LIP)
        # the hollow at the bottom of each ear, running down and inwards into the skull
        for e in (1, -1):
            b, up, fw, rt = ear_frame(e, f)
            s.ell('head', b - up * .10 - fw * .98 - rt * e * .25, (1.25, 1.05, .68), 0.50, rot=np.stack([rt, up, fw], 1), cut=CUT_EAR)
        # mouth: palate above, tongue bed below
        s.ell('head', H(0, -2.52, mzz(0.45)), (1.00, 0.44, 1.42), 0.27, cut=CUT_MOUTH)
        s.ell('jaw', Q(0, -2.28, mzz(0.50)), (0.80, 0.32, 1.12), 0.25, rot=O, cut=CUT_MOUTH)

    def paw(s, bone, toe, X, x, z, lg, k):
        s.ell(bone, X(x, 1.45, z + 0.9), (1.32 * lg * k, 1.05 * k, 1.45 * k), 0.7)
        for dx, dz, dy in ((-0.92, 1.75, 0), (-0.33, 2.25, 0.08), (0.33, 2.25, 0.08), (0.92, 1.75, 0)):
            s.ell(toe, X(x + dx * lg * k, 1.0 + dy, z + dz * k), (0.45 * lg * k, 0.66 * k, 0.88 * k), 0.26)
            s.ell(toe, X(x + dx * lg * k * .95, 0.42, z + (dz + 0.12) * k), (0.27, 0.22, 0.38), 0.14)    # toe beans
        s.ell(toe, X(x, 0.48, z + 0.95 * k), (0.72 * k, 0.28, 0.55 * k), 0.16)                       # palm pad
