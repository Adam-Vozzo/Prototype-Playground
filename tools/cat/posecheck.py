"""python posecheck.py out.png pose [pose ...]  – each pose from the front quarter, side and front."""
import sys
import numpy as np
from anatomy import Flesh, IDX
from rig import POSES, solve
from preview import render, eyes_at, sheet
F = Flesh(); tiles = []
names = sys.argv[2:]
for p in names:
    R, X = solve(POSES[p]); P = F.posed(R, X); e = eyes_at(R, X)
    c = (X[IDX['pelvis']] + X[IDX['head']]) / 2; c[1] = max(c[1] * .85, 9)
    for yaw, pit in ((38, 14), (90, 3), (0, 8), (200, 35)):
        tiles.append(render(P, F.G, c, yaw, pit, 125, w=340, h=340, eyes=e))
    h = X[IDX['head']] + R[IDX['head']] @ np.array([0, 1.6, 3.5])
    tiles.append(render(P, F.G, h, 25, 8, 42, w=340, h=340, eyes=e))
sheet(tiles, 5, sys.argv[1])
