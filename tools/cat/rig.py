"""Pose solver. rig.ts is a line-for-line port; bake.py exports matrices so a test can compare them.

A pose is a small set of numbers: where the pelvis is, how the spine bends, where each paw rests.
Legs are solved from the paws up, so blending two poses never lets planted feet slide.
"""
import numpy as np
from anatomy import NAMES, IDX, PARENT, J, TAIL_N, euler, AJAR, rx

A = np.array
SPINE = ['pelvis', 'lumbar', 'thorax', 'chest', 'neck1', 'neck2', 'head']
LEGS = {'FL': ('scapL', 'humeL', 'foreL', 'handL', 'toeFL'), 'FR': ('scapR', 'humeR', 'foreR', 'handR', 'toeFR'),
        'HL': (None, 'femuL', 'tibiL', 'metaL', 'toeHL'), 'HR': (None, 'femuR', 'tibiR', 'metaR', 'toeHR')}


def frame(d, hinge):
    """Orthonormal frame with x along the bone and z along the joint's hinge (always perpendicular to it)."""
    x = d / np.linalg.norm(d)
    return np.stack([x, np.cross(hinge, x), hinge], 1)


def solve(pose):
    n = len(NAMES)
    R = np.zeros((n, 3, 3)); X = np.zeros((n, 3))
    root = euler(*pose['rot'])
    for b in range(n):                                # forward kinematics for everything but the legs
        name = NAMES[b]
        L = euler(*pose['spine'][name]) if name in pose['spine'] else np.eye(3)
        if name.startswith('tail'): L = euler(*pose['tail'][int(name[4:])])
        if name == 'jaw': L = rx(-AJAR * (1 - pose.get('jaw', 0)))
        if name.startswith('scap'): L = euler(*pose['legs']['F' + name[-1]].get('scap', (0, 0, 0)))
        p = PARENT[b]
        if p < 0:
            R[b] = root @ L; X[b] = pose['pos']
        else:
            R[b] = R[p] @ L; X[b] = X[p] + R[p] @ (J[b] - J[p])
    for key, (sc, up, lo, ft, toe) in LEGS.items():
        q = pose['legs'][key]
        u, l, f, t = IDX[up], IDX[lo], IDX[ft], IDX[toe]
        foot = euler(*q['foot'])                      # orientation of the paw (metacarpus / metatarsus)
        ball = A(q['ball'], float)                    # where the toes meet the ground
        ankle = ball - foot @ (J[t] - J[f])
        hip = X[PARENT[u]] + R[PARENT[u]] @ (J[u] - J[PARENT[u]])
        a, b = np.linalg.norm(J[l] - J[u]), np.linalg.norm(J[f] - J[l])
        d = ankle - hip; D = np.linalg.norm(d)
        Dm = min(max(D, abs(a - b) + 0.6), (a + b) * 0.995)
        dn = d / D
        pole = A(q['pole'], float); pole = root @ pole if q.get('local') else pole
        pole = pole - dn * (pole @ dn); pole /= np.linalg.norm(pole)
        ca = (a * a + Dm * Dm - b * b) / (2 * a * Dm)
        knee = hip + dn * (a * ca) + pole * (a * np.sqrt(max(0, 1 - ca * ca)))
        ankle = hip + dn * Dm
        h0 = np.cross(J[f] - J[u], J[l] - J[u]); h0 /= np.linalg.norm(h0)
        h1 = np.cross(dn, pole)
        R[u] = frame(knee - hip, h1) @ frame(J[l] - J[u], h0).T
        R[l] = frame(ankle - knee, h1) @ frame(J[f] - J[l], h0).T
        R[f] = foot
        R[t] = euler(*q['toe']) if 'toe' in q else foot
        X[u], X[l], X[f] = hip, knee, ankle
        X[t] = ankle + foot @ (J[t] - J[f])
    return R, X


def leg(ball, foot=(0, 0, 0), pole=(0, 0, -1), **k): return dict(ball=ball, foot=foot, pole=pole, **k)


def mirror(q):
    m = dict(q); b = q['ball']; m['ball'] = (-b[0], b[1], b[2])
    m['foot'] = (q['foot'][0], -q['foot'][1], -q['foot'][2]); p = q['pole']; m['pole'] = (-p[0], p[1], p[2])
    for k in ('toe', 'scap'):
        if k in q: m[k] = (q[k][0], -q[k][1], -q[k][2])
    return m


def both(front, hind): return {'FL': front, 'FR': mirror(front), 'HL': hind, 'HR': mirror(hind)}


def tail(p0, p, y0=0, y=0):
    """First joint angles then a list or constant for the rest."""
    ps = [p0] + (list(p) if hasattr(p, '__len__') else [p] * (TAIL_N - 1))
    ys = [y0] + (list(y) if hasattr(y, '__len__') else [y] * (TAIL_N - 1))
    return [(ps[i], ys[i], 0) for i in range(TAIL_N)]


Z = (0, 0, 0)
F0, H0 = J[IDX['toeFL']], J[IDX['toeHL']]
POSES = {
    'bind': dict(pos=tuple(J[0]), rot=Z, spine={}, tail=tail(0, 0), jaw=1,
                 legs=both(leg(tuple(F0), pole=(.1, 0, -1)), leg(tuple(H0), pole=(.15, 0, 1)))),
    'stand': dict(pos=(0, 22.0, -10.4), rot=Z, jaw=0,
                  spine=dict(lumbar=(-3, 0, 0), thorax=(3, 0, 0), chest=(2, 0, 0), neck1=(-4, 0, 0), neck2=(2, 0, 0), head=(6, 0, 0)),
                  tail=tail(-28, [10, 14, 16, 12, 2, -10, -16, -18]),
                  legs=both(leg((3.1, 1.3, 9.8), pole=(.1, 0, -1)), leg((3.4, 1.3, -12.6), pole=(.2, 0, 1)))),
    'sit': dict(pos=(0, 7.7, -8.6), rot=(-60, 0, 0), jaw=0,
                spine=dict(lumbar=(5, 0, 0), thorax=(9, 0, 0), chest=(11, 0, 0), neck1=(9, 0, 0), neck2=(10, 0, 0), head=(16, 0, 0)),
                tail=tail(46, [14, 4, 0, 0, 0, 0, 0, 0], 26, [34, 34, 32, 28, 24, 20, 18, 16]),
                legs=both(leg((2.6, 1.3, 8.2), pole=(.12, 0, -1), scap=(18, 0, 0)),
                          leg((5.6, 1.2, -1.2), foot=(-68, 14, 0), toe=(0, 14, 0), pole=(.34, .65, .75)))),
    'loaf': dict(pos=(0, 6.5, -9.0), rot=(-22, 0, 0), jaw=0,
                 spine=dict(lumbar=(15, 0, 0), thorax=(13, 0, 0), chest=(2, 0, 0), neck1=(-20.5, 0, 0), neck2=(4, 0, 0), head=(7, 0, 0)),
                 tail=tail(40, [6, 0, 0, 0, 0, 0, 0, 0], 30, [34, 32, 28, 24, 20, 16, 14, 12]),
                 legs=both(leg((2.4, 1.6, 10.4), foot=(78, -24, 0), toe=(104, -28, 0), pole=(.28, -.05, -1), scap=(12, 0, 0)),
                           leg((4.7, 1.2, -3.6), foot=(-76, 6, 0), toe=(0, 6, 0), pole=(.34, .26, 1)))),
    'sphinx': dict(pos=(0, 6.5, -11.0), rot=(-18, 0, 0), jaw=0,
                   spine=dict(lumbar=(13, 0, 0), thorax=(8, 0, 0), chest=(-8, 0, 0), neck1=(-16, 0, 0), neck2=(5, 0, 0), head=(16, 0, 0)),
                   tail=tail(36, [6, 2, 0, 0, 0, 0, 0, 0], -20, [-14, -14, -16, -18, -18, -16, -10, -6]),
                   legs=both(leg((3.0, 1.3, 18.5), foot=(-64, 0, 0), toe=(0, 0, 0), pole=(.45, -.25, -1), scap=(-6, 0, 0)),
                             leg((5.3, 1.2, -5.2), foot=(-76, 12, 0), toe=(0, 12, 0), pole=(.42, .26, 1)))),
    'side': dict(pos=(0.5, 5.0, -10.0), rot=(0, 0, -82), jaw=0,
                 spine=dict(lumbar=(8, 0, 0), thorax=(8, 0, 0), chest=(6, 0, 10), neck1=(6, 0, 16), neck2=(6, 0, 18), head=(4, 0, 18)),
                 tail=tail(24, [6, 4, 0, -4, -6, -8, -10, -10], -4, [4, 6, 8, 8, 8, 8, 8, 8]),
                 legs={'FL': leg((-16.0, 6.0, 11.0), foot=(-14, 0, -88), pole=(0, .25, -1)),
                       'FR': leg((-17.0, 2.0, 5.4), foot=(-4, 0, -88), pole=(0, -.1, -1)),
                       'HL': leg((-16.4, 5.0, -8.0), foot=(-14, 0, -86), pole=(-.2, .35, 1)),
                       'HR': leg((-17.2, 1.8, -14.0), foot=(-10, 0, -88), pole=(-.2, -.05, 1))}),
}


def blend(a, b, t):
    """Pose parameters are plain numbers, so poses mix component by component."""
    if a is None: a = 0 if not hasattr(b, '__len__') else type(b)() if isinstance(b, dict) else [0] * len(b)
    if b is None: b = {} if isinstance(a, dict) else 0 if not hasattr(a, '__len__') else [0] * len(a)
    if isinstance(a, dict): return {k: blend(a.get(k), b.get(k), t) for k in {**a, **b}}
    if hasattr(a, '__len__'): return tuple(blend(x, y, t) for x, y in zip(a, b))
    return a + (b - a) * t


def full(pose):
    """Spell out the optional parts so any two poses can be blended."""
    q = dict(pose); q['spine'] = {n: q['spine'].get(n, Z) for n in SPINE}; q['jaw'] = q.get('jaw', 0)
    q['legs'] = {k: {**v, 'toe': v.get('toe', v['foot']), 'scap': v.get('scap', Z)} for k, v in q['legs'].items()}
    return q


POSES = {k: full(v) for k, v in POSES.items()}
