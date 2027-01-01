import * as T from 'three'
import { blocks } from './geometry'
import { cityMaterial, environment } from './surfaces'
import { districts, type Course } from './districts'
import { terminal } from './terminal'
import { glows, lamps, waterline } from './water'
import { wheel } from './wheel'
import { works } from './works'
import { skyline } from './skyline'
import { quays } from './quays'
import { createQuays } from './quays/index'

// A diagonal view across a basin can just clip an empty corner of a large
// block. Test smaller occupied boxes without splitting the actual GPU draw.
function occupiedAreas(geometry: T.BufferGeometry, pad: T.Vector3) {
  const cells = new Map<number, T.Box3>()
  const position = geometry.getAttribute('position')
  const vertex = new T.Vector3()
  for (let i=0; i<position.count; i+=4) {
    const key = Math.floor(position.getX(i)/92)*100 + Math.floor(position.getZ(i)/92)
    let box = cells.get(key)
    if (!box) { box = new T.Box3(); cells.set(key,box) }
    // Keep each whole face in one box, even when a girder spans two cells.
    for (let j=0; j<4; j++) box.expandByPoint(vertex.fromBufferAttribute(position,i+j))
  }
  return Array.from(cells.values(),bounds => ({bounds, padded: bounds.clone().expandByVector(pad)}))
}

export function createHarbour(scene: T.Scene, route: Course) {
  const group = new T.Group()
  group.name = 'Harbour'
  const lots = blocks()
  const lights = lamps()
  const env = environment(scene)
  const { material, map } = cityMaterial(env)
  const city = districts(lots,lights,route)
  skyline(lots,lights)
  works(lots,lights)
  quays(lots,lights)
  terminal(lots,lights,790,-1280,430)
  terminal(lots,lights,1420,103,394)
  const observation = wheel(material,lights)
  const shift = createQuays(route,env,lights)
  const sea = waterline(env,lights)
  const bulbs = glows(env,lights)
  const land = new T.Mesh(city.finish(),material)
  land.name = 'Reclaimed land'
  group.add(land,sea.surface,sea.reflections,bulbs,observation.base)
  const batches: {mesh: T.Mesh; bounds: T.Box3; areas: ReturnType<typeof occupiedAreas>; rear: boolean}[] = []
  // The second eye (the wet road) looks further up. Pad the vertical range
  // instead of culling that eye's reflections against a shallow chase view.
  const pad = new T.Vector3(9,92,9)
  function batch(mesh: T.Mesh, rear=false) {
    group.add(mesh)
    const bounds = mesh.geometry.boundingBox!
    batches.push({ mesh, bounds, areas: occupiedAreas(mesh.geometry,pad), rear })
  }
  for (const [id, lot] of lots.lots) {
    const mesh = new T.Mesh(lot.finish(),material)
    mesh.name = 'Harbour block '+id
    batch(mesh)
  }
  for (const mesh of shift.cells) batch(mesh,true)
  group.add(...shift.trains)
  scene.add(group)
  const range = new T.Sphere(new T.Vector3(),856)
  // The dashboard camera also renders rear glass. Its 244 m far plane
  // reaches 337 m at a corner (horizontal and vertical tangents .9, .3).
  // Keep nearby quay cells eligible for Three's per-eye frustum test.
  const rearRange = new T.Sphere(range.center,344)
  const projection = new T.Matrix4()
  const view = new T.Frustum()
  const inView = (area: {bounds: T.Box3; padded: T.Box3}) =>
    area.bounds.intersectsSphere(range) && view.intersectsBox(area.padded)
  function update(_s: number, seconds: number, camera: T.Camera) {
    env.clock.value = seconds
    if (scene.fog && 'density' in scene.fog) env.density.value = scene.fog.density
    camera.getWorldPosition(range.center)
    const cockpit = camera instanceof T.PerspectiveCamera && camera.near < .1
    view.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    for (const batch of batches) {
      batch.mesh.visible = (cockpit && batch.rear && batch.bounds.intersectsSphere(rearRange))
        || (batch.bounds.intersectsSphere(range) && batch.areas.some(inView))
    }
    shift.update(seconds,range)
    observation.base.visible = range.center.distanceToSquared(observation.base.position) < 930*930
    if (observation.base.visible) observation.update(seconds)
  }
  function dispose() {
    group.removeFromParent()
    const buffers = new Set<T.BufferGeometry>()
    group.traverse(obj => {
      if (obj instanceof T.Mesh || obj instanceof T.Points) buffers.add(obj.geometry)
    })
    for (const geometry of buffers) geometry.dispose()
    observation.dispose()
    shift.dispose()
    map.dispose()
    material.dispose()
    sea.surface.material.dispose()
    sea.reflections.material.dispose()
    sea.texture.dispose()
    bulbs.material.dispose()
  }
  return { update, dispose }
}
