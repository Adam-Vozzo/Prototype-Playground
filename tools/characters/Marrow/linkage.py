"""Marrow's design pivots in cm. Shared by the geometry and the kinematic solver."""

from packet import V, ry


def arm(s):
    shoulder = V((s * 143, 342, 67))
    elbow = V((-209, 286, 140) if s < 0 else (267, 308, 73))
    wrist = V((-260, 363, 154) if s < 0 else (270, 276, 211))
    return shoulder, elbow - shoulder, wrist - elbow


def leg(s, pair):
    side = ["Fore", "Aft", "Beam"][pair] + (" right" if s < 0 else " left")
    origin = V([(s * 141, 190, 59), (s * 141, 190, -59), (s * 163, 210, 0)][pair])
    yaw = [-12 + 4 * s, 165 + 7 * s, 88 + 7 * s][pair]
    flip = [s, -s, 1][pair]
    knee = V(([33, 26, 0][pair] * flip, [3, 23, 4][pair], [72, 72, 79][pair]))
    ankle = V(([8, 5, 0][pair] * flip, 83 - origin.y, [123, 115, 117][pair]))
    toe = V((0, -origin.y, [162, 157, 151][pair]))
    return side, origin, ry(s * yaw), knee, ankle, toe, flip
