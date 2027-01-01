import * as T from 'three'
import { armFragment, armVertex, hardware, trackFragment, trackVertex, tracks } from './blades.ts'
import { Blade, panes, travel, type ScreenState } from './linkage.ts'
import { copy, diffuse, dropFragment, dropVertex, triangle } from './optics.ts'
import { Water } from './water.ts'
import { glassRain } from '../weather/cover.ts'

export type { ScreenState } from './linkage.ts'

function createPass(renderer: T.WebGLRenderer, hdr: boolean, car: number) {
  const water = new Water()
  const camera = new T.PerspectiveCamera()
  const type = hdr ? T.HalfFloatType : T.UnsignedByteType
  const image = new T.WebGLRenderTarget(2, 2, { type, depthBuffer: false })
  const light = new T.WebGLRenderTarget(2, 2, {
    type, depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter,
  })
  image.texture.name = 'Lowbeam / windscreen'
  light.texture.name = 'Lowbeam / glass radiance'

  const seat = new T.Matrix4(), clip = new T.Matrix4()
  const posts = new T.Vector4(), bottom = new T.Vector3(), top = new T.Vector3()
  const line = [new T.Vector4(), new T.Vector4()]
  const shutter = [new T.Vector4(), new T.Vector4()]
  const spindle = [new T.Vector2(), new T.Vector2()]
  const sample = new Blade()
  const u = {
    paneToClip: { value: clip }, seat: { value: seat },
    spindle: { value: spindle }, line: { value: line }, shutter: { value: shutter },
    posts: { value: posts }, motor: { value: new T.Vector4() },
    pixel: { value: new T.Vector2() }, focal: { value: new T.Vector2() },
    source: { value: null as T.Texture | null }, depth: { value: null as T.DepthTexture | null },
    pool: { value: light.texture },
    filtered: { value: true }, motion: { value: 1 }, scale: { value: 0 }, cut: { value: 0 },
    sill: { value: new T.Vector4() }, section: { value: new T.Vector4() },
  }

  const plate = new T.BufferGeometry()
  plate.setAttribute('position', new T.Float32BufferAttribute([-1,-1,0, 3,-1,0, -1,3,0], 3))
  const spray = new T.InstancedBufferGeometry()
  spray.setAttribute('position', new T.Float32BufferAttribute([-1,-1,0, 1,-1,0, 1,1,0, -1,1,0], 3))
  spray.setIndex([0,1,2,0,2,3])
  const particles = new T.InstancedInterleavedBuffer(water.stream, 8, 1).setUsage(T.DynamicDrawUsage)
  spray.setAttribute('contact', new T.InterleavedBufferAttribute(particles, 4, 0))
  spray.setAttribute('flow', new T.InterleavedBufferAttribute(particles, 4, 4))

  const layers = new T.Group()
  function layer(geometry: T.BufferGeometry, name: string, vertexShader: string, fragmentShader: string, order: number) {
    const material = new T.ShaderMaterial({
      name, uniforms: u, vertexShader, fragmentShader, depthWrite: false, depthTest: false,
      toneMapped: false, transparent: order > 0, side: T.DoubleSide, forceSinglePass: true,
    })
    const mesh = new T.Mesh(geometry, material)
    mesh.name = name
    mesh.renderOrder = order
    mesh.frustumCulled = false
    if (order >= 0) layers.add(mesh)
    return mesh
  }
  const gather = layer(plate, 'Glass / lamp field', triangle, diffuse, -1)
  const background = layer(plate, 'Glass / transmission', triangle, copy, 0)
  const trail = layer(tracks(panes[car]), 'Glass / wiped film', trackVertex, trackFragment, 1)
  const drops = layer(spray, 'Glass / beads', dropVertex, dropFragment, 2)
  const arms = layer(hardware(panes[car]), 'Glass / wipers', armVertex, armFragment, 3)

  function fit(w: number, h: number, state: ScreenState) {
    const pane = panes[state.car]
    if (car !== state.car) {
      car = state.car
      trail.geometry.dispose()
      arms.geometry.dispose()
      trail.geometry = tracks(pane)
      arms.geometry = hardware(pane)
    }
    const narrow = Math.min(1, Math.max(0, (1.53 - w / h) / .96))
    camera.aspect = w / h
    camera.fov = 65 + 22 * narrow
    camera.near = state.near
    camera.far = state.far
    camera.updateProjectionMatrix()
    if (state.frame) seat.copy(state.frame)
    else seat.makeTranslation(0, 0, .098 * narrow)
    clip.multiplyMatrices(camera.projectionMatrix, seat)
    const proj = camera.projectionMatrix.elements
    u.focal.value.set(.5 * proj[0], .5 * proj[5])
    u.scale.value = .5 * proj[5] * h
    u.pixel.value.set(1 / w, 1 / h)
    u.sill.value.fromArray(pane.sill)
    u.section.value.fromArray(pane.section)
    u.cut.value = (1 - state.near / pane.clearance) / (1 - state.near / state.far)

    // A ray can reach the road through the door glass as well. Clip it at
    // the centre lines of the A-pillars, then let source depth cut out the
    // real trim, driver instruments, mirrors and roof at pixel precision.
    const [lo, y0, z0, hi, y1, z1] = pane.posts
    for (let i = 0; i < 2; i++) {
      const side = 2 * i - 1
      bottom.set(pane.sill[0] + side * lo, y0, z0).applyMatrix4(clip)
      top.set(pane.sill[0] + side * hi, y1, z1).applyMatrix4(clip)
      const slope = (top.x - bottom.x) / (top.y - bottom.y)
      posts.setComponent(i, .5 * (1 + bottom.x - slope * (1 + bottom.y)))
      posts.setComponent(i + 2, slope)
    }
    for (let i = 0; i < pane.arms.length; i++) {
      const arm = pane.arms[i], blade = water.blades[i]
      spindle[i].set(arm.pivot, Math.sign(arm.tip - arm.inner))
      line[i].set(blade.x, blade.y, blade.length * blade.dx, blade.length * blade.dy)
      const time = water.period ? water.phase + .0022 * state.motion / water.period : 0
      sample.at(arm, travel(time))
      shutter[i].set(sample.x, sample.y, sample.length * sample.dx, sample.length * sample.dy)
    }
  }

  function draw(source: T.WebGLRenderTarget, state: ScreenState, exposed: T.Texture) {
    const w = source.width, h = source.height
    const rain = glassRain(state.wet, state.rain)
    if (water.update(rain === state.rain ? state : {...state, rain}) && water.count > 0) {
      particles.clearUpdateRanges()
      particles.addUpdateRange(0, 8 * water.count)
      particles.needsUpdate = true
    }
    fit(w, h, state)
    spray.instanceCount = water.count
    drops.visible = water.count > 0
    trail.visible = water.period > 0 && state.quality > 0
    u.source.value = exposed
    u.depth.value = source.depthTexture
    u.filtered.value = state.quality > 0 && (drops.visible || trail.visible)
    u.motion.value = state.motion
    u.motor.value.set(water.phase, water.period, water.coating, water.runoff)
    image.setSize(w, h)
    const previous = renderer.getRenderTarget()
    const face = renderer.getActiveCubeFace(), mip = renderer.getActiveMipmapLevel()
    try {
      if (u.filtered.value) {
        light.setSize(Math.max(1, Math.ceil(w / 4)), Math.max(1, Math.ceil(h / 4)))
        renderer.setRenderTarget(light)
        renderer.render(gather, camera)
        u.pool.value = light.texture
      } else {
        // Shed the old mip chain on a graphics downgrade. Keep it through a
        // tunnel at High so emerging into rain needs no texture allocation.
        if (state.quality === 0 && (light.width > 2 || light.height > 2)) light.setSize(2, 2)
        u.pool.value = exposed
      }
      renderer.setRenderTarget(image)
      renderer.render(layers, camera)
      return image.texture
    } finally {
      renderer.setRenderTarget(previous, face, mip)
    }
  }

  function dispose() {
    for (const mesh of [gather, background, trail, drops, arms]) mesh.material.dispose()
    for (const geo of [plate, trail.geometry, spray, arms.geometry]) geo.dispose()
    light.dispose()
    image.dispose()
  }
  return { draw, dispose, water }
}

/** Apply between scene rendering and bloom. Source colour/depth are borrowed. */
export function createScreen(renderer: T.WebGLRenderer, hdr: boolean) {
  let pass: ReturnType<typeof createPass> | undefined
  return {
    draw(source: T.WebGLRenderTarget, state: ScreenState, exposed: T.Texture = source.texture): T.Texture {
      if (state.wet <= .85 || !source.depthTexture) {
        pass?.water.reset()
        return exposed
      }
      pass ??= createPass(renderer, hdr, state.car)
      return pass.draw(source, state, exposed)
    },
    dispose() {
      pass?.dispose()
      pass = undefined
    },
  }
}
