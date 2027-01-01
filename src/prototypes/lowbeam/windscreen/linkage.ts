import type { Matrix4 } from 'three'

/** Linear HDR input. Lengths are metres, speed is m/s and clock is simulated seconds. */
export interface ScreenState {
  rain: number
  wet: number
  speed: number
  clock: number
  car: number
  motion: number
  quality: number
  near: number
  far: number
  frame?: Matrix4
}

type Four = [number, number, number, number]

interface Arm {
  pivot: number
  /** Near and far ends of the rubber, measured along X at rest. */
  inner: number
  tip: number
  lift: number
  angle: number
  slide?: number
}

export interface Pane {
  /** Scuttle centre X, half-width, height and Z in cabin space. */
  sill: Four
  /** Transverse curvature in YZ, then the uphill tangent in YZ. */
  section: Four
  /** Half span and YZ of the pillars at belt and header. */
  posts: [number, number, number, number, number, number]
  /** Keep the cockpit's depth, including the inside of the demister vents. */
  clearance: number
  length: number
  arms: Arm[]
}

// The car's X axis points towards the driver. Water, swept patches and moving
// parts all use the same two coordinates, X and uphill distance from the sill.
export const panes: Pane[] = [
  {
    sill: [-.337, .828, -.287, -1.050], section: [-.018, .112, .518, .855],
    posts: [.793, -.345, -1.088, .565, .181, -.235], clearance: 1.086, length: .868,
    arms: [
      { pivot: -.956, inner: -1.014, tip: -.364, lift: .052, angle: 1.46, slide: .065 },
      { pivot: -.362, inner: -.420, tip: .301, lift: .028, angle: 1.61, slide: .157 },
    ],
  },
  {
    sill: [-.335, .814, -.267, -.989], section: [.006, .108, .522, .853],
    posts: [.811, -.303, -1.022, .595, .158, -.276], clearance: 1.012, length: .805,
    arms: [{ pivot: .308, inner: .179, tip: -.788, lift: .034, angle: 0 }],
  },
  {
    sill: [-.310, .751, -.330, -.917], section: [.010, .089, .697, .717],
    posts: [.742, -.337, -.850, .581, .179, -.296], clearance: .945, length: .776,
    arms: [
      { pivot: -.31901, inner: -.3791, tip: -.9934, lift: .026, angle: 1.705 },
      { pivot: .35464, inner: .2946, tip: -.3979, lift: .053, angle: 1.277 },
    ],
  },
]

export const travel = (phase: number) => .5 - .5 * Math.cos(phase * Math.PI * 2)

export class Blade {
  x = 0
  y = 0
  dx = 1
  dy = 0
  length = 0

  // Solve once per blade, shared by the deposition test, the wake mesh and
  // the hardware. The long Ibis pantograph keeps the strip under the header
  // by lifting it on two links and counter-rotating the carrier.
  at(arm: Arm, t: number) {
    const span = arm.tip - arm.inner
    this.length = Math.abs(span)
    if (!arm.angle) {
      const bow = Math.sin(Math.PI * t)
      const tilt = .295 * bow - .067 * t
      this.dx = -Math.cos(tilt)
      this.dy = Math.sin(tilt)
      this.x = (arm.inner + arm.tip) * .5 + .048 * t + .022 * bow - this.dx * this.length * .5
      this.y = arm.lift + .649 * t - this.dy * this.length * .5
    } else {
      const sign = Math.sign(span)
      const angle = arm.angle * t
      const r = (arm.inner - arm.pivot) * sign + (arm.slide ?? 0) * Math.sin(1.96 * t)
      this.dx = sign * Math.cos(angle)
      this.dy = Math.sin(angle)
      this.x = arm.pivot + r * this.dx - sign * arm.lift * this.dy
      this.y = r * this.dy + arm.lift * Math.cos(angle)
    }
    return this
  }
}

// Test both ends of a time interval. Even with a quick motor a very small
// drop cannot slip between two frames. The rubber stops at the physical tip.
export function wiped(a: Blade, b: Blade, x: number, y: number, oldX: number, oldY: number, r: number) {
  const ax = oldX - a.x, ay = oldY - a.y, bx = x - b.x, by = y - b.y
  const da = ax * a.dy - ay * a.dx, db = bx * b.dy - by * b.dx
  if ((da > r && db > r) || (da < -r && db < -r)) return false
  const pa = ax * a.dx + ay * a.dy, pb = bx * b.dx + by * b.dy
  return (pa >= -r || pb >= -r) && (pa <= a.length + r || pb <= a.length + r)
}
