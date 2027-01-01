import { abs, chrome, gloss, hide, rubber, satin, shadow, thread } from './finishes'
import { lerp, Parts, signedPow, tau, type Finish, type Point } from './geometry'

const metal: Finish = [0x606269, .37, 1.28, .19]
const gold: Finish = [0xd6aa73, .26, 1.08, .08]
const marker: Finish = [0xc98542, .55, .54, .64]
const wrap: Finish = [0x3a393c, .48, .49, .93]
const grip: Finish = [0x323135, .36, .67, .71]

// The rim gets heavier behind the thumbs. Its section is deeper than it is wide.
function rim(wheel: Parts) {
  function point(t: number, a: number, inset = 0): Point {
    const x = Math.sin(t), y = Math.cos(t)
    const swell = Math.exp(-(((y - .295) * 5.8) ** 2))
    const c = signedPow(Math.cos(a), .91)
    const r = 162 - 4.8 * swell + (15.8 + 5 * swell + inset) * c
    return [x * r, y * r, (18.1 + 1.8 * swell + inset) * signedPow(Math.sin(a), .91) - .9 * y]
  }
  // The two palm panels have worn smoother than the top and lower wrap.
  // End each piece under an actual binding instead of running over it.
  for (const [a,b,material] of [
    [-1.02,1.02,wrap],[1.02,2.14,grip],[2.14,tau-2.14,wrap],[tau-2.14,tau-1.02,grip],
  ] as const) {
    wheel.skin(Math.round((b-a)*20),20,material,(u,v)=>point(lerp(a,b,u),v*tau),undefined,
      (_, v) => .96 - .35 * Math.exp(-(((v - .432) * 18) ** 2)))
  }
  for (const t of [-2.14, -1.02, -.043, .043, 1.02, 2.14]) {
    wheel.rail(rubber, u => point(t, u * tau, .02), 1.22, 20, 4)
    wheel.rail(hide, u => point(t - .011, u * tau, .01), .62, 20, 4)
  }
  wheel.skin(4, 20, marker, (u, v) => point((u - .5) * .083, v * tau, .52))
  // Rolled lip and two crossing threads follow the inside radius.
  for (const edge of [2.51,2.81]) wheel.rail(rubber, t => point(t * tau, edge, .025), .83, 128, 4)
  for (let i = 0; i < 144; ++i) {
    const a = tau * i / 144
    if (Math.abs(Math.cos(a) + .07) < .128 || Math.cos(a) < -.978) continue
    wheel.rod(thread, point(a, 2.52, .47), point(a + .029, 2.79, .55), .52, .52, 4)
    wheel.rod(thread, point(a + .013, 2.81, .58), point(a + .042, 2.55, .48), .45, .45, 4)
  }
}

// A stamped, slotted spoke. The open centre, folded edges and mounting pad are different depths.
function spoke(wheel: Parts) {
  const outline = (t: number, s: number, k: number, z: number): Point => {
    const x = 27 + t * 126
    const width = 14 + 12 * (1 - t) ** 4 + 5 * t ** 6
    const slot = 4 * Math.sqrt(Math.max(0, 1 - ((t - .515) * 2.95) ** 8))
    return [x, s * lerp(slot, width, k), z + 21 - 16 * t - 4.5 * Math.sin(Math.PI * t)]
  }
  for (const s of [-1, 1]) {
    wheel.skin(20, 1, metal, (u, v) => outline(u, s, v, 0))
    wheel.skin(20, 1, satin, (u, v) => outline(u, s, 1 + .046 * v, -1.3 * v))
    wheel.skin(20, 1, abs, (u, v) => outline(u, s, 1.046, -1.3 - v * 3.8))
    wheel.skin(20, 1, gloss, (u, v) => outline(u, s, 0, -v * 6))
  }
  wheel.block(rubber, [143, 0, -1], [23, 41, 16], 7, 4)
  wheel.block(hide, [150, 0, -.5], [22, 47, 26], 9, 6)
}

function boss(wheel: Parts) {
  const origin: Point = [0,0,0]
  wheel.turn(rubber, origin, [[42,-51],[45,6],[50,9],[51,16],[46,18],[0,18]], 48)
  wheel.turn(metal, origin, [[49,16],[48,21],[46,22],[30,22],[28,19]], 56)
  wheel.turn(satin, origin, [[44,22],[43,22.7],[42,22]], 48)
  wheel.turn(gloss, origin, [[33,21],[32,27],[30,29],[0,29]], 48)
  wheel.turn(chrome, origin, [[29,28],[28,29.5],[27,29.8],[26,29]], 52)
  wheel.turn(abs, origin, [[26,28],[25,31],[23,32],[0,33.4]], 48)
  for (let i = 0; i < 6; i++) {
    const a = (i + .5) * tau / 6
    const p: Point = [38 * Math.cos(a), 38 * Math.sin(a), 22]
    wheel.turn(shadow, p, [[4.3,0],[4.2,.7],[0,.7]], 12)
    wheel.turn(chrome, p, [[3.8,.65],[3.6,2.4],[3,2.85],[1.9,2.85]], 12)
    wheel.turn(shadow, p, [[1.9,2.86],[1.8,1.3],[0,1.3]], 6)
  }
  // The little enamel wing is shared with the Aster's tail panel.
  for (const s of [-1, 1]) {
    wheel.quad(gold, [0,-6,33.9],[s*15,4.5,33.6],[0,1.5,35],[0,1.5,35])
    wheel.rod(chrome, [0,1.5,35],[s*15,4.5,33.6], .54, .29, 4)
  }
}

export function steeringWheel() {
  const wheel = new Parts()
  rim(wheel)
  for (const a of [-.109, Math.PI + .109, -Math.PI / 2]) {
    wheel.at([0,0,0], [0,0,a], () => spoke(wheel))
  }
  boss(wheel)
  return wheel
}

