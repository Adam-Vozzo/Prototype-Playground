"""Build the Quill: the front half of a crab. The back half is a bobbin, which is somebody else's department: here there is
only a joint called House for it to sit on, and the soft tail nobody is meant to see. Run with Blender's Python after paint.py."""

import sys
from pathlib import Path
from random import Random

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fauna_kit import Model, Pin, aim, cos, mix, pi, rx, ry, rz, sin, tau, vec

m = Model(__file__)
rand = Random(3)
MID = 31
body = m.joint("Body", None, (0, MID, 0))
# Up and back, the way everybody wears one.
house = m.joint("House", body, (0, 6, -8), rx(-62))

# The shield: a wedge, high behind, with a lip over the face.
line = [(-17, 5, 19, 15, 13), (-9, 6, 22.5, 16.5, 13), (2, 5, 23, 15, 12), (12, 2.5, 20, 11.5, 10), (20, 0, 15, 7.5, 8), (24.5, -1.5, 9, 4.5, 5)]
N = 14
rings = []
for z, y, w, up, low in line:
    ring = []
    for q in range(N):
        a = tau * q / N
        s, k = sin(a), cos(a)
        p = vec((w * (abs(s) ** 0.8) * (1 if s >= 0 else -1), y + (up if k > 0 else low) * k, z))
        # Three points along the front edge.
        if z > 10 and k > 0.2:
            p.z += 2.6 * abs(cos(a * 3)) * k
        ring.append(p)
    rings.append(ring)
g = m.group()
for i in range(len(line) - 1):
    for q in range(N):
        o = (q + 1) % N
        top = cos(tau * (q + 0.5) / N) > -0.15
        if top:
            f = lambda k: 0.5 + ((k + N / 2) % N - N / 2) / (N / 2) * 0.86
            uv = [(f(q), i / 5), (f(q), (i + 1) / 5), (f(q) + 0.86 / (N / 2), (i + 1) / 5), (f(q) + 0.86 / (N / 2), i / 5)]
            uv = [(u, 1 - v) for u, v in uv]
        else:
            uv = [(q / N, 0), (q / N, 1), (o / N, 1), (o / N, 0)]
        m.f(body, [rings[i][q], rings[i + 1][q], rings[i + 1][o], rings[i][o]], "shell" if top else "dark", uv, smooth=g)
m.f(body, rings[-1], "shell", [(0.5, 0.1)] * N, smooth=g, flip=True)
m.f(body, rings[0], "dark", [(0.5, 0.5)] * N)
# Mouthparts, going all the time.
jaw = m.joint("Mouth", body, (0, -5, 19))
m.grid(jaw, [[vec((x * w, y, z)) for x in (-1, -0.33, 0.33, 1)] for y, z, w in ((4, 2, 9), (-2, 4.5, 8), (-8, 1, 5))], "mouth", smooth=True)

for side, s in (("L", 1), ("R", -1)):
    # Eyes on stalks twice as long as is dignified.
    e1 = m.joint(f"Stalk{side}", body, (s * 7, 11, 17), aim((s * 0.26, 1, 0.16), (0, 0, 1)))
    e2 = m.joint(f"Eye{side}", e1, (0, -25, 0))
    m.tube(e1, "stalk", [Pin((e1, (0, 2, 0), 1)), Pin((e1, (0, -9, 0), 1)), Pin((e1, (0, -18, 0), 0.6), (e2, (0, 7, 0), 0.4)), Pin((e2, (0, -1, 0), 1))], [3.4, 2.4, 2.1, 3.0], 6, smooth=True, up=(0, 0, 1))
    m.lathe(e2, "eye", [(3, 2.6, 2.6), (0.5, 5.2, 5.2), (-4, 6.4, 6.4), (-8.6, 5.0, 5.0), (-11, 2, 2)], n=8, smooth=True, vs=[1, 0.82, 0.55, 0.2, 0], caps=(None, "eye"))
    lid = m.joint(f"Lid{side}", e2, (0, -4, 0))
    m.grid(lid, [[vec((7 * sin(tau * a / 360) * cos(tau * e / 360), -7.4 * sin(tau * e / 360), 7 * cos(tau * a / 360) * cos(tau * e / 360))) for a in range(-120, 121, 40)] for e in (12, 40, 66, 88)], "stalk", smooth=True, flip=True)
    # Feelers.
    f1 = m.joint(f"Feel{side}1", body, (s * 4, 6, 22), aim((s * 0.5, 0.35, 1), (0, 1, 0)))
    f2 = m.joint(f"Feel{side}2", f1, (0, -17, 0))
    f3 = m.joint(f"Feel{side}3", f2, (0, -17, 0))
    m.tube(f1, "feeler", [Pin((f1, (0, 0, 0), 1)), Pin((f1, (0, -17, 0), 1), (f2, (0, 0, 0), 1)), Pin((f2, (0, -17, 0), 1), (f3, (0, 0, 0), 1)), Pin((f3, (0, -18, 0), 1))], [1.3, 1.0, 0.75, 0.2], 3, smooth=True)

# Claws. The right one is a door.
def claw(side, s, k, wide):
    a = m.joint(f"Arm{side}A", body, (s * 17, -3, 13), aim((s * 0.85, -0.45, 0.6), (0, 1, 0)))
    b = m.joint(f"Arm{side}B", a, (0, -15 * k, 0), a.world.to_3x3().to_4x4().inverted() @ aim((-s * 0.1, -0.12, 1), (0, 1, 0)))
    hand = m.joint(f"Hand{side}", b, (0, -11 * k, 0))
    thumb = m.joint(f"Thumb{side}", hand, (-s * 5.5 * wide, -15 * k * wide**0.4, 0))
    m.tube(a, "leg", [Pin((a, (0, 4, 0), 1)), Pin((a, (0, -7 * k, 0), 1)), Pin((a, (0, -15 * k, 0), 1), (b, (0, 0, 0), 1)), Pin((b, (0, -11 * k, 0), 1))], [4 * k, 4.8 * k, 4 * k, 4.6 * k], 6, smooth=True, lengthwise=True)
    # A fat palm, one finger built on and one that moves. Across is X, thick is Z.
    L = 15 * k * wide**0.4
    palm = [(2, 4.5, 4), (-4, 9.5, 6.6), (-L * 0.62, 12, 7.6), (-L, 10.5, 6.6)]
    m.lathe(hand, "claw", [(y * 1, w * wide * k * 0.72, d * wide**0.6 * k * 0.8, s * 1.2 * wide, 0) for y, w, d in palm], n=9, smooth=True, vs=[0, 0.2, 0.45, 0.6], lengthwise=False, caps=("dark", "dark"))
    F = 21 * k * wide**0.35
    m.tube(hand, "claw", [(s * 4.5 * wide * k, -L + 2, 0), (s * 7.5 * wide * k, -L - F * 0.42, 0.5), (s * 5.2 * wide * k, -L - F * 0.8, 0.8), (s * 1.2 * wide * k, -L - F, 0.6)], [(5.6 * wide * k * 0.72, 5.4 * k), (4.6 * wide * k * 0.72, 4.6 * k), (3 * wide * k * 0.72, 3.2 * k), (0.3, 0.3)], 6, smooth=True, lengthwise=True, up=(0, 0, 1))
    m.tube(thumb, "claw", [(0, 3, 0), (-s * 2.6 * wide * k, -F * 0.42, 0.4), (-s * 1.2 * wide * k, -F * 0.8, 0.6), (s * 3.2 * wide * k, -F * 0.98, 0.5)], [(4 * wide * k * 0.72, 4.6 * k), (3.6 * wide * k * 0.72, 4 * k), (2.4 * wide * k * 0.72, 2.8 * k), (0.3, 0.3)], 6, smooth=True, lengthwise=True, up=(0, 0, 1))
    # Teeth along the inside.
    for i in range(3):
        y = -L - F * (0.12 + 0.22 * i)
        for flip in (False, True):
            m.f(hand, [(s * 4 * wide * k, y + 2.4, 0.4), (s * 4 * wide * k, y - 2.4, 0.4), (s * 0.4 * wide * k, y, 0.4)], "dark", flip=flip)


claw("R", -1, 1.0, 1.9)
claw("L", 1, 0.8, 0.8)

# Walking legs: two pairs, wide, on points.
A, B = 25, 32
for fore, z, spread in ((1, 6, 0.34), (0, -7, -0.36)):
    for side, s in (("L", 1), ("R", -1)):
        k = f"{'F' if fore else 'H'}{side}"
        hip, tip = vec((s * 17, MID - 6, z)), vec((s * 47, 0, z + spread * 52))
        d = tip - hip
        far = d.length
        d.normalize()
        up = vec((s * 0.2, 1, 0)).normalized()
        out = (up - d * up.dot(d)).normalized()
        cosa = (A * A + far * far - B * B) / (2 * A * far)
        knee = hip + d * (A * cosa) + out * (A * (1 - cosa * cosa) ** 0.5)
        thigh = m.joint(f"Thigh{k}", body, hip - vec((0, MID, 0)), aim(knee - hip, out))
        shin = m.joint(f"Shin{k}", thigh, (0, -A, 0), thigh.world.to_3x3().to_4x4().inverted() @ aim(tip - knee, out))
        foot = m.joint(f"Foot{k}", shin, (0, -B, 0))
        m.tube(thigh, "leg", [Pin((thigh, (0, 3, 0), 1)), Pin((thigh, (0, -12, 0), 1)), Pin((thigh, (0, -A, 0), 1), (shin, (0, 0, 0), 1))], [3.8, 4.6, 3.6], 6, smooth=True, lengthwise=True)
        m.tube(shin, "leg", [Pin((thigh, (0, -A, 0), 1), (shin, (0, 0, 0), 1)), Pin((shin, (0, -10, 0), 1)), Pin((shin, (0, -22, 0), 1)), Pin((shin, (0, -B, 0), 1))], [3.6, 3.2, 2.2, 0.4], 5, smooth=True, lengthwise=True)

# The rest of it.
t1 = m.joint("Tail1", body, (0, 2, -16), aim((0, 0.2, -1), (0, 1, 0)))
t2 = m.joint("Tail2", t1, (0, -17, 0))
t3 = m.joint("Tail3", t2, (0, -14, 0))
m.tube(t1, "soft", [Pin((t1, (0, 3, 0), 1)), Pin((t1, (0, -8, 0), 1)), Pin((t1, (0, -17, 0), 1), (t2, (0, 0, 0), 1)), Pin((t2, (0, -14, 0), 1), (t3, (0, 0, 0), 1)), Pin((t3, (0, -9, 0), 1)), Pin((t3, (0, -14, 0), 1))], [13, 13.5, 11, 8, 5, 1], 8, smooth=True, up=(0, 1, 0))
loose = [j.name for j in m.joints if j.name[:3] in ("Thi", "Shi", "Foo", "Arm", "Han", "Thu", "Fee", "Tai", "Sta", "Eye", "Lid")]
m.bake(reach=24, strength=0.62, floor=False, skip=loose)
m.save()
