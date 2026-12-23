"""python preview.py out.png [view ...]  – clay views of the sculpt, straight from the field."""
import sys
import numpy as np
from PIL import Image
from field import march
import anatomy as an


def render(P, G, target, yaw, pitch, dist, fov=22, w=420, h=420, eyes=None):
    y, p = np.radians(yaw), np.radians(pitch)
    fwd = -np.array([np.sin(y) * np.cos(p), np.sin(p), np.cos(y) * np.cos(p)])
    cam = np.array(target, float) - fwd * dist
    right = np.cross(fwd, [0, 1, 0]); right /= np.linalg.norm(right)
    up = np.cross(right, fwd)
    img = march(P, G, eyes, cam, right, up, fwd, np.radians(fov), w, h, dist + 60)
    return (np.clip(img, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)


def eyes_at(R=None, X=None):
    out = []
    for s, n in ((1, 'eyeL'), (-1, 'eyeR')):
        c, f = an.eye_centre(s), an.eye_frame(s)[2]
        if R is not None:
            b = an.IDX['head']; c = R[b] @ (c - an.J[b]) + X[b]; f = R[b] @ f
        out.append([*c, an.EYE_R, *f])
    return np.array(out)


VIEWS = {
    'face': (an.HEAD + [0, .8, -1], 0, 0, 40), 'face34': (an.HEAD + [0, .8, -1.5], 40, 6, 42), 'faceside': (an.HEAD + [0, .5, -2], 90, 0, 42),
    'side': ((0, 18, 1), 90, 0, 150), 'front': ((0, 18, 5), 0, 5, 120), 'q': ((0, 17, 3), 40, 15, 140), 'back': ((0, 18, -5), 180, 10, 120), 'top': ((0, 18, 1), 90, 80, 150),
    'paw': ((3.6, 2, 12), 25, 20, 32),
}


def sheet(tiles, cols, path):
    h, w = tiles[0].shape[:2]
    rows = -(-len(tiles) // cols)
    S = np.zeros((rows * h, cols * w, 3), np.uint8)
    for i, t in enumerate(tiles):
        S[i // cols * h:i // cols * h + h, i % cols * w:i % cols * w + w] = t
    Image.fromarray(S).save(path)


if __name__ == '__main__':
    shape = 'base'
    views = [v for v in sys.argv[2:] if v in VIEWS] or list(VIEWS)[:8]
    for v in sys.argv[2:]:
        if v in an.BREED_SHAPES: shape = v
    F = an.Flesh(an.BREED_SHAPES[shape])
    sheet([render(F.P, F.G, *VIEWS[v], eyes=eyes_at()) for v in views], min(4, len(views)), sys.argv[1])
