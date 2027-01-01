import {
  HalfFloatType, PerspectiveCamera, UnsignedByteType, Vector3, WebGLRenderTarget,
  type Group, type Scene, type ShaderMaterial, type Texture, type WebGLRenderer,
} from 'three'
import type { Drive } from '../drive'
import { route } from '../route'

// Both pieces of glass see a different part of this one frustum. In tangent
// space its limits are ±.9 horizontally and ±.3 vertically (see finishes.ts).
export function rearView(root: Group, material: ShaderMaterial, eyeX: number) {
  const view = new PerspectiveCamera(Math.atan(.3) * 360 / Math.PI, 3, .24, 244)
  const back = new Vector3()
  const feed = { value: null as Texture | null }
  const live = { value: false }
  material.uniforms.rearImage = feed
  material.uniforms.live = live
  let buffer: WebGLRenderTarget | undefined
  let elapsed = 0, lastTime = -1

  function dispose() {
    live.value = false
    feed.value = null
    buffer?.dispose()
    buffer = undefined
  }

  function reflect(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera,
    d: Drive, dt: number, quality: number) {
    if (quality <= 0) {
      if (buffer) dispose()
      return
    }
    if (!root.visible) return
    const high = quality > 1
    const height = high ? 168 : 112
    const interval = high ? 1 / 30 : 1 / 15
    // A pause freezes the image. A seek while paused still needs a frame
    // from the new point in the replay, even for a tiny step forward.
    const jump = d.clock - lastTime
    const reset = height !== buffer?.height || jump < 0 || jump > .15 || (dt === 0 && jump !== 0)
    lastTime = d.clock
    elapsed += Math.max(0, dt)
    if (!reset && elapsed + 1e-7 < interval) return
    elapsed = reset ? 0 : Math.max(0, elapsed - Math.floor((elapsed + 1e-7) / interval) * interval)

    if (!buffer) {
      const hdr = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float')
      buffer = new WebGLRenderTarget(height * 3, height, { type: hdr ? HalfFloatType : UnsignedByteType })
      buffer.texture.name = 'Kogane / rear glass'
      feed.value = buffer.texture
    } else if (buffer.height !== height) buffer.setSize(height * 3, height)

    // The driving camera looks ahead around curves. Align the glass to the
    // body instead, keeping the road grade and the driver's actual eye height.
    const course = d.road ?? route
    const section = course.frame(d.s)
    course.tangent(d.s, back).negate().applyAxisAngle(section.u, d.yaw)
    view.position.setFromMatrixPosition(camera.matrixWorld)
      .addScaledVector(section.r, -eyeX).addScaledVector(section.u, .044)
    view.up.setFromMatrixColumn(camera.matrixWorld, 1)
    view.lookAt(back.add(view.position))
    view.rotateX(-.025)

    const target = renderer.getRenderTarget()
    const face = renderer.getActiveCubeFace(), level = renderer.getActiveMipmapLevel()
    const visible = root.visible
    try {
      root.visible = false
      renderer.setRenderTarget(buffer)
      renderer.render(scene, view)
      live.value = true
    } finally {
      root.visible = visible
      renderer.setRenderTarget(target, face, level)
    }
  }
  return { reflect, dispose }
}
