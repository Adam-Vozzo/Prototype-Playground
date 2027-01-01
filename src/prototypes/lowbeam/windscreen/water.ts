import { Blade, panes, travel, wiped, type ScreenState } from './linkage.ts'

class Drop {
  x = 0
  y = 0
  vx = 0
  vy = 0
  age = 0
  life = 0
  radius = 0
  pin = 0
  seed = 0
  carried = 0
  along = 0
}

const capacity = 6144
const clamp = (x: number) => Math.min(1, Math.max(0, x))

/** A bounded set of contact patches. Only the live prefix is visited or uploaded. */
export class Water {
  readonly stream = new Float32Array(capacity * 8)
  readonly blades = [new Blade(), new Blade()]
  private readonly old = [new Blade(), new Blade()]
  private drops = Array.from({ length: capacity }, () => new Drop())
  private last = NaN
  private model = -1
  private reduced = false
  private seed = 0
  private fill = 0
  private idle = 0
  count = 0
  phase = 0
  period = 0
  coating = 0
  runoff = 0

  private random() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0
    return this.seed / 4294967296
  }

  private deposit(warm: boolean) {
    const pane = panes[this.model], [centre, width] = pane.sill
    const d = this.drops[this.count++]
    d.y = .012 + this.random() * (pane.length - .012)
    d.x = centre + (this.random() * 2 - 1) * (width - .19 * d.y)
    const size = this.random()
    d.seed = this.random()
    d.radius = .00088 + .00364 * size * size * size + .00042 * d.seed
    d.life = 1.1 + this.random() * 2.1
    d.age = warm ? this.random() * d.life * .69 : 0
    d.pin = this.random() * .36 + .042
    d.vx = d.vy = d.carried = d.along = 0
  }

  private crank(dt: number, { rain, speed, motion }: ScreenState) {
    // Finish a stroke under a roof. A run of short bridge beams only delays
    // the next stroke, it never reverses an arm halfway across the glass.
    this.coating += (rain - this.coating) * (1 - Math.exp(-dt * (rain > this.coating ? 5 : 2.6)))
    if (this.period > 0) {
      this.phase += dt / this.period
      if (this.phase >= 1) {
        this.idle = (this.phase - 1) * this.period
        this.phase = this.period = 0
      }
    } else if (!rain) {
      // A long roof drains the sensor too. A short gap between bridge
      // beams must not restart the motor as the glass dries out.
      this.idle *= Math.exp(-dt * 3.5)
    } else if (!this.reduced) {
      this.idle += dt * clamp(rain * 12)
      const delay = .14 + .23 * (1 - clamp(speed / 45)) + 3.9 * (1 - rain) ** 2 + .67 * (1 - motion)
      if (this.idle >= delay) {
        this.runoff = this.seed / 4294967296
        this.period = 1.28 + .43 * (1 - rain) - .13 * clamp(speed / 65) + .4 * (1 - motion)
        this.phase = Math.min(dt, this.idle - delay) / this.period
        this.idle = 0
      }
    }

    const arms = panes[this.model].arms
    const prev = this.old
    // Swap the actual scratch objects, keeping the exposed array stable.
    for (let i = 0; i < arms.length; i++) {
      const before = this.blades[i]
      this.blades[i] = prev[i].at(arms[i], travel(this.phase))
      prev[i] = before
    }
  }

  // A fraction of the displaced water rides the leading lip. It travels
  // outwards along the rubber and breaks free at the tip or on reversal.
  // Carry real hits, so a sweep under a roof can run out of water.
  private carry(d: Drop, dt: number) {
    const i = Math.abs(d.carried) - 1, b = this.blades[i]
    const arm = panes[this.model].arms[i]
    const sign = Math.sign(d.carried)
    const side = sign * Math.sign(arm.tip - arm.inner)
    const offset = side * (.005 + .009 * ((7 * d.seed) % 1))
    d.along += dt * (.083 + .27 * d.seed)
    if (sign !== (this.phase < .5 ? 1 : -1) || d.along >= b.length || !this.period) {
      d.carried = 0
      d.vx = .072 * b.dx - .106 * b.dy * side
      d.vy = .072 * b.dy + .106 * b.dx * side
      d.life = d.age + .21 + .29 * d.seed
      return
    }
    d.x = b.x + d.along * b.dx - offset * b.dy
    d.y = b.y + d.along * b.dy + offset * b.dx
    d.vx = .081 * b.dx
    d.vy = .081 * b.dy
  }

  private step(dt: number, state: ScreenState, rate: number) {
    this.crank(dt, state)
    const { rain, speed, motion } = state, pane = panes[this.model]
    const wind = clamp(speed * speed / 4000)
    const dry = rain > 0 ? dt : dt * (1.55 + .72 * wind)
    const response = 1 - Math.exp(-dt * 17)
    const pair = pane.arms.length === 2
    for (let i = this.count - 1; i >= 0; i--) {
      const d = this.drops[i], x = d.x, y = d.y
      d.age += dry
      if (d.carried && d.age < d.life) {
        this.carry(d, dt)
        continue
      }
      // Contact-line pinning holds small beads still. Larger drops sag,
      // then reverse as the flow up and around the screen overcomes gravity.
      if (d.radius > .00245 && d.age > d.pin && !this.reduced) {
        const mass = (d.radius - .00245) * 386
        const slip = motion * mass * (.42 + .71 * d.seed)
        // A bead follows drainage on this part of the pane. It does not
        // swing from side to side at a common frequency with its neighbours.
        const bias = ((d.seed * 37.19) % 1 - .5) * .046
        const drag = wind * (.188 + .215 * d.seed)
        const up = drag - .106 * mass
        const side = drag * (x - pane.sill[0]) * .68 + bias * (.45 + .55 * wind)
        d.vy += (up * slip - d.vy) * response
        d.vx += (side * slip - d.vx) * response
        d.x += d.vx * dt
        d.y += d.vy * dt
      }
      const r = d.radius + .0024
      if (d.age < d.life && d.y > .005 && d.y < pane.length && Math.abs(d.x - pane.sill[0]) < pane.sill[1]) {
        const hit = wiped(this.old[0], this.blades[0], d.x, d.y, x, y, r) ? 0
          : pair && wiped(this.old[1], this.blades[1], d.x, d.y, x, y, r) ? 1 : -1
        if (hit < 0) continue
        if (this.period && d.seed > .69 && !d.along && d.radius > .0017) {
          const blade = this.blades[hit]
          d.along = Math.max(.001, (x - blade.x) * blade.dx + (y - blade.y) * blade.dy)
          d.carried = (hit + 1) * (this.phase < .5 ? 1 : -1)
          d.life = d.age + .145 + .14 * d.seed
          d.radius = Math.min(.0056, d.radius + .00115)
          this.carry(d, 0)
          continue
        }
      }
      this.drops[i] = this.drops[--this.count]
      this.drops[this.count] = d
    }
    this.fill += dt * rate
    const n = Math.floor(this.fill)
    this.fill -= n
    for (let i = 0; i < n && this.count < capacity; i++) this.deposit(false)
  }

  reset() { this.last = NaN }

  update(state: ScreenState) {
    const dt = state.clock - this.last
    const reduced = state.motion <= .001
    const fast = state.quality === 0
    const rate = state.rain * (.54 + .46 * clamp(state.speed / 60)) *
      (fast ? 2240 : 4350) * (reduced ? .22 : .56 + .44 * state.motion)
    if (!(dt >= 0 && dt < .45) || this.model !== state.car || reduced !== this.reduced) {
      this.model = state.car
      this.reduced = reduced
      this.seed = (0x65a4b9 + state.car * 8297 + Math.floor(state.clock * 120)) >>> 0
      this.count = this.phase = this.period = this.fill = this.idle = this.runoff = 0
      this.coating = state.rain
      const arms = panes[this.model].arms
      for (let i = 0; i < arms.length; i++) this.blades[i].at(arms[i], 0)
      for (let i = 0; i < Math.floor(rate * .82); i++) this.deposit(true)
    } else if (dt === 0) {
      return false
    } else {
      const steps = Math.ceil(dt * 60 - 1e-7)
      for (let i = 0; i < steps; i++) this.step(dt / steps, state, rate)
    }
    this.last = state.clock
    for (let i = 0; i < this.count; i++) {
      const d = this.drops[i], n = i * 8, a = this.stream
      const impact = clamp(d.age * 18)
      a[n] = d.x
      a[n + 1] = d.y
      a[n + 2] = d.radius * (.62 + .38 * impact)
      a[n + 3] = d.seed
      a[n + 4] = d.vx
      a[n + 5] = d.vy
      a[n + 6] = impact * clamp((d.life - d.age) * (d.carried ? 9 : 3.1))
      a[n + 7] = clamp(d.age * 6)
    }
    return true
  }
}
