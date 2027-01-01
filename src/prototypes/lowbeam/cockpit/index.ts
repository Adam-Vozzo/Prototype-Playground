import { Group, Mesh, type PerspectiveCamera, type Scene, type WebGLRenderer } from 'three'
import { models } from '../chassis'
import { handwheel } from '../cars/wheel-input'
import type { Drive } from '../drive'
import { IBIS_BODY } from '../cars/ibis-spec'
import { TOBI_BODY } from '../cars/tobi-spec'
import { cabin } from './cabin'
import { createFinishes } from './finishes'
import { Parts } from './geometry'
import { ibisControls } from './ibis-controls'
import { ibisInstruments } from './ibis-instruments'
import { ibisShell } from './ibis-shell'
import { instruments } from './instruments'
import { rearView } from './rearview'
import { asterGate, asterSelector, shiftGate } from './selector'
import { tobiControls } from './tobi-controls'
import { tobiInstruments } from './tobi-instruments'
import { tobiEye, tobiShell } from './tobi-shell'
import { steeringWheel } from './wheel'

export interface CockpitState {
  rpm: number
  speed: number
  throttle: number
  brake: number
  /** Zero is reverse. Speed remains a magnitude in either direction. */
  gear: number
  steer: number
  boost: number
  light: number
  tunnel: number
  shake: number
  aspect: number
  paint?: number
  units?: number
  hot?: boolean
  station?: number
  music?: number
  /** The Nami Pass broadcast is overriding the selected preset. */
  pass?: boolean
  /** Hide the parked arms and blades while the animated rig is in use. */
  movingWipers?: boolean
}

const cabins = {
  aster: { name: 'Aster', label: models[0].name, eye: undefined, offset: .28 },
  ibis: {
    name: 'Ibis', label: models[1].name, eye: IBIS_BODY.eye, offset: IBIS_BODY.cockpit.x,
    shell: ibisShell, instruments: ibisInstruments, controls: ibisControls,
  },
  tobi: {
    name: 'Tobi', label: models[2].name, eye: tobiEye, offset: TOBI_BODY.cockpit.x,
    shell: tobiShell, instruments: tobiInstruments, controls: tobiControls,
  },
} as const
type Model = keyof typeof cabins

function fitCabin(model: Model, frame: Group, finishes: ReturnType<typeof createFinishes>) {
  const body = new Parts(), lenses = new Parts()
  const { interior, mirrors, glass } = finishes
  if (model !== 'aster') {
    const kit = cabins[model], name = kit.name
    const mount = kit.shell(body, lenses)
    const dials = kit.instruments(frame, body, glass)
    const controls = kit.controls(frame, body, interior)
    const trim = body.mesh(frame, interior, name + ' / canopy, bridge and dash')
    const pane = lenses.mesh(frame, mirrors, name + ' / rear-view and door glass', 'glass')
    const fit = mount(trim, pane)
    let paint: number | undefined
    return {
      trim, fixedCount: body.fixedCount,
      update(dt: number, state: CockpitState) {
        if (state.paint !== undefined && state.paint !== paint) {
          paint = state.paint
          finishes.paint.setHex(paint)
        }
        fit(state.aspect)
        controls(dt, state)
        dials.update(dt, state)
      },
      dispose: dials.dispose,
    }
  }
  const mount = cabin(body, lenses)
  const dials = instruments(frame, body, glass)
  const lever = asterSelector(body).mesh(frame, interior, 'Aster / six-speed selector')
  lever.position.set(...asterGate).multiplyScalar(.001)
  const shift = shiftGate(lever,6,.144,.144)
  const trim = body.mesh(frame, interior, 'Dash, trim and roof')
  const pane = lenses.mesh(frame, mirrors, 'Rear-view and door glass', 'glass')
  const fit = mount(trim, pane)
  const wheel = steeringWheel().mesh(frame, interior, 'Aster / 356 mm wheel')
  wheel.position.set(0, -.284, -.495)
  wheel.rotation.x = -.36
  return {
    trim, fixedCount: body.fixedCount,
    update(dt: number, state: CockpitState) {
      const { rpm, speed, throttle, gear, steer, boost, aspect } = state
      fit(aspect)
      wheel.rotation.z = -handwheel(0, steer, speed)
      shift(dt,gear)
      const pressure = 1.45 * boost - .5 * (1 - boost) * (1 - throttle)
      dials.update(rpm,speed * 3.6,pressure,gear,dt * speed,state)
    },
    dispose: dials.dispose,
  }
}

/** Driver's eye, looking down -Z. Attach root directly to the driving camera. */
export function createCockpit(model: Model = 'aster') {
  const { name, label, eye, offset } = cabins[model]
  const root = new Group()
  root.name = 'Kogane ' + label + ' / driver'
  const frame = new Group()
  root.add(frame)
  const finishes = createFinishes(name)
  const mirrors = rearView(root, finishes.mirrors, offset)
  const controls = fitCabin(model, frame, finishes)
  let movingWipers = false

  let road = 0, lamp = 0, lean = 0, heave = 0
  let lastLight: number | undefined
  function update(dt: number, state: CockpitState) {
    const { speed, throttle, brake, steer, light, tunnel, gear, aspect } = state
    const step = Math.min(.1, Math.max(0, dt))
    const travel = gear === 0 ? -speed : speed
    road = (road + step * travel / (216 - 144 * tunnel)) % 1
    const ease = 1 - Math.exp(-step * 10)
    lean += (steer * Math.min(1, speed / 29) - lean) * ease
    const load = brake - .33 * throttle
    heave += ((gear === 0 ? -load : load) - heave) * ease
    const slope = step && lastLight !== undefined ? (lastLight - light) / step : 0
    lastLight = light
    lamp += (Math.tanh(slope * .26) - lamp) * (1 - Math.exp(-step * 20))
    finishes.road.set(light,tunnel,lamp,road)
    finishes.bend.value = lean
    // Move the driver's eye forward a little as the game opens the vertical FOV on phones.
    const narrow = Math.max(0, Math.min(1, (1.53 - aspect) / .96))
    // The chassis already carries impacts. Keep the instruments and glass
    // rigid to each other without adding another source of vibration.
    frame.position.set(.006 * lean, .0025 * heave, .007 * heave + .098 * narrow)
    frame.rotation.z = -.006 * lean
    if (!!state.movingWipers !== movingWipers) {
      movingWipers = !!state.movingWipers
      controls.trim.geometry.setDrawRange(0, movingWipers ? controls.fixedCount : Infinity)
    }
    controls.update(step, state)
  }

  function reflect(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera,
    d: Drive, dt: number, quality: number) {
    if (eye) finishes.track.set(d.x + eye.x, d.s - eye.z)
    mirrors.reflect(renderer, scene, camera, d, dt, quality)
  }

  function dispose() {
    root.removeFromParent()
    frame.traverse(o => { if (o instanceof Mesh) o.geometry.dispose() })
    frame.clear()
    root.clear()
    mirrors.dispose()
    controls.dispose()
    finishes.dispose()
  }

  return { root, update, reflect, dispose }
}
