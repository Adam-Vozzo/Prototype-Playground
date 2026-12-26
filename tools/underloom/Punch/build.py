"""Build the Punch: a japanned drum on four cranked legs, a lid to stand on held up by lazy tongs, a punch underneath and a tail of card.
1.0 m at rest, 1.0 m square on top. No face: it doesn't know you're there. Run with Blender's Python after paint.py.
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fauna_kit import Model, Pin, aim, cos, pi, rx, ry, rz, sin, tau, vec

m = Model(__file__)
MID = 52
root = m.joint("Swift")
body = m.joint("Body", root, (0, MID, 0))

# ---- the drum
m.lathe(body, "drum", [(15, 17, 17), (13, 22, 22), (-9, 23, 23), (-13, 18, 18)], n=12, smooth=False, vs=[0, 0.08, 0.9, 1])
m.lathe(body, "under", [(15, 0.5, 0.5), (15.4, 17, 17)], n=12, inside=False)
m.lathe(body, "under", [(-13, 18, 18), (-14, 0.5, 0.5)], n=12)
for y in (13, -9):
    m.lathe(body, "brass", [(y + 1.6, 23.2, 23.2), (y, 24.4, 24.4), (y - 1.6, 23.4, 23.4)], n=12, smooth=True)
# A winding wheel on each side, which turns as it goes.
for side, s in (("L", 1), ("R", -1)):
    w = m.joint("Spool" + side, body, (s * 25, 0, 0))
    ring = [(0, 11 * cos(tau * k / 10), 11 * sin(tau * k / 10)) for k in range(11)]
    m.tube(w, "brass", ring, 1.7, 5, up=(1, 0, 0), smooth=True)
    for a in (0, 60, 120):
        m.box(w, "bar", (0, 0, 0), (2.4, 21, 2.2), turn=rx(a))
    m.lathe(w, "brass", [(3, 3.2, 3.2), (-3, 3.2, 3.2)], n=8, turn=rz(90), caps=("brass", "brass"))

# ---- the lid
lid = m.joint("Plate", body, (0, 41, 0))
H, W = 3.5, 48
m.box(lid, "brass", (0, 0, 0), (W * 2 + 4, H * 2, W * 2 + 4), sides="brass")
top = [(-W, H + 0.5, -W), (-W, H + 0.5, W), (W, H + 0.5, W), (W, H + 0.5, -W)]
m.f(lid, top, "lid", [(0, 0), (0, 1), (1, 1), (1, 0)])
m.f(lid, [(x, -H - 0.4, z) for x, _, z in top], "under", flip=True)
for x in (-W, W):
    for z in (-W, W):
        m.lathe(lid, "brass", [(H + 3, 1.6, 1.6), (H + 1.5, 4, 4), (-H - 1, 4, 4)], n=6, at=(x, 0, z), smooth=True, caps=("brass", "brass"))

# ---- lazy tongs: three crosses, front and back. The rig stacks them to whatever height the lid is at.
L = 78
for i in range(3):
    for face, z in (("F", 15), ("B", -15)):
        for leg, dz in (("A", 1.1), ("C", -1.1)):
            j = m.joint(f"Tong{i}{face}{leg}", body, (0, 17 + i * 7, z + dz))
            m.box(j, "bar", (0, 0, 0), (L, 4.6, 2.0))
    c = m.joint(f"Pivot{i}", body, (0, 17 + i * 7, 0))
    m.tube(c, "brass", [(0, 0, -17), (0, 0, 17)], 1.5, 5, up=(0, 1, 0), caps=("brass", "brass"))

# ---- the punch underneath
die = m.joint("Die", body, (0, -14, 0))
m.tube(die, "bar", [(0, 12, 0), (0, -5, 0)], 6.5, 8, smooth=True)
m.lathe(die, "die", [(-4, 7, 7), (-6, 17, 17), (-11, 18, 18)], n=10, smooth=False)
m.lathe(die, "face", [(-11, 18, 18), (-11.4, 0.5, 0.5)], n=10)
m.lathe(die, "glow", [(-7.6, 18.6, 18.6), (-9.6, 18.9, 18.9)], n=10, mat="glow")

# ---- the card it runs on, out at the back and trailing
tail = m.joint("Tail1", body, (0, 1, -23), aim((0, -0.55, -0.85)))
joints = [tail]
for i in (2, 3):
    joints.append(m.joint(f"Tail{i}", joints[-1], (0, -17, 0), rx(12)))
for j in joints:
    m.box(j, "card", (0, -8.5, 0), (20, 17.4, 1.0))
m.box(body, "brass", (0, 1, -23.5), (25, 5, 3))
# and in at the front.
m.box(body, "brass", (0, 1, 23), (25, 5, 3))
m.box(body, "card", (0, -6.5, 24.6), (19, 12, 0.8), turn=rx(10))

# ---- legs
for k, x, z in (("FL", 1, 1), ("FR", -1, 1), ("HL", 1, -1), ("HR", -1, -1)):
    hip, ankle, pole = vec((x * 17, MID - 7, z * 17)), vec((x * 41, 4, z * 36)), vec((x, 0.6, z))
    d = ankle - hip
    A = B = d.length * 0.57
    half = d.length / 2
    d.normalize()
    bend = (pole - d * pole.dot(d)).normalized()
    knee = hip + d * half + bend * (A * A - half * half) ** 0.5
    thigh = m.joint(f"Thigh{k}", body, hip - vec((0, MID, 0)), aim(knee - hip, bend))
    shin = m.joint(f"Shin{k}", thigh, (0, -A, 0), thigh.world.to_3x3().to_4x4().inverted() @ aim(ankle - knee, bend))
    foot = m.joint(f"Foot{k}", shin, (0, -B, 0), shin.world.to_3x3().to_4x4().inverted())
    m.tube(thigh, "leg", [(0, 2, 0), (0, -A, 0)], [4.6, 3.4], 6, smooth=True)
    m.dome(thigh, "brass", 5, at=(0, -A, 0), n=6)
    m.tube(shin, "leg", [(0, 0, 0), (0, -B, 0)], [3.6, 2.6], 6, smooth=True)
    m.lathe(foot, "brass", [(2, 3, 3), (-1.5, 7, 7), (-4, 7.4, 7.4)], n=8, caps=(None, "under"))

m.bake(reach=22, strength=0.62, skip=[j.name for j in m.joints if j.name.startswith(("Tong", "Pivot", "Die", "Plate", "Tail", "Thigh", "Shin", "Foot"))])
m.save()
