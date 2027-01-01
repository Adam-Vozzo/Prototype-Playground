import * as T from 'three'
import { Block } from './geometry'
import { dye, YARD, type RGB, type V } from './surfaces'
import type { Lamps } from './water'

const tau = Math.PI * 2
const cabins = 40
const radius = 54
const hub = YARD+64
const blue: RGB = [.046,.57,.68]
const gold: RGB = [1,.46,.21]
const iron: RGB = [.035,.051,.064]

function rim(angle: number, r: number, z: number): V {
  return [Math.cos(angle)*r,Math.sin(angle)*r,z]
}

// The two frames sit beyond the plane swept by the cars. The signed angle
// matters on the approach. From the tunnel it is broadside, then it narrows.
export function wheel(material: T.ShaderMaterial, lights: Lamps) {
  const base = new T.Group()
  base.name = 'Breakwater observation wheel'
  base.position.set(2134,hub,194)
  base.rotation.y = -2.19
  const stand = new Block(), circle = new Block(), car = new Block()
  for (const side of [-1,1]) {
    const z = side*8.1, depth = side*2.25
    for (const end of [-1,1]) {
      const foot: V = [end*29,-62,side*16]
      stand.box(foot[0],-64,foot[2],9,3.4,7,iron)
      stand.beam(foot,[end*1.5,0,z],2.4,[.066,.14,.155],2.75,.34,true)
      stand.beam([end*30,-62,side*17],[end*2.5,0,z+side],.41,dye(blue,.6),.38,.49)
      stand.beam(foot,[end*22,-49,side*15],3.7,iron,3.8,.8,true)
    }
    stand.beam([-30,-57,side*15],[30,-57,side*15],1.56,iron,1.56)
    stand.beam([0,0,z],[0,0,z+side*1.64],5.4,dye(gold,.44),5.4,1,true)
    for (let i=0; i<cabins*2; i++) {
      const t = i*tau/(cabins*2), t2 = (i+1)*tau/(cabins*2)
      const a = rim(t,radius,depth), b = rim(t2,radius,depth)
      const inside = rim(t,radius-4,depth), next = rim(t2,radius-4,depth)
      circle.beam(a,b,.74,dye(blue,i%10>6 ? 1.48 : .81),.78)
      circle.beam(inside,next,.4,dye(blue,.58))
      circle.beam(i%2 ? inside : a,i%2 ? b : next,.19,dye(blue,.38))
      if (i%2 === 0) {
        circle.beam(a,rim(t,radius,0),.46,iron)
        circle.beam(inside,rim(t+side*.49,6.7,side*4),.32,dye(blue,.38),.35,.24)
      }
      if (i%5 === 0) {
        circle.beam(inside,rim(t-side*.49,6.7,side*4),.39,dye(blue,.45),.38,.88)
        circle.beam(rim(t,23,depth),rim(t+tau/16,23,depth),.46,dye(gold,.49))
      }
    }
    for (let i=0; i<32; i++) {
      const a = tau*i/32, b = tau*(i+1)/32
      circle.beam(rim(a,7,side*4),rim(b,7,side*4),.86,dye(gold,1.6))
      circle.beam(rim(a,6.3,side*4),rim(a,2.4,side*4),.49,dye(blue,1.1))
    }
  }
  stand.beam([0,0,-8.2],[0,0,8.2],4.6,iron,4.6,1,true)
  stand.box(0,-64,0,42,3.2,24,iron)
  stand.box(0,-60.8,-8,34,3.2,6.5,dye(gold,.13))
  stand.box(0,-57.6,-8,38,.68,9.6,dye(gold,.61))
  car.box(0,-.96,0,.36,.96,.68,iron)
  car.box(0,-3.6,0,2.8,2.7,3.42,dye(gold,.25),undefined,true)
  car.box(0,-2.75,0,2.86,1.28,3.48,dye(gold,1.39))
  car.box(0,-1.45,0,2.96,.48,3.62,iron)
  car.box(0,-3.95,0,2.45,.42,3.28,iron,undefined,true)

  const frame = new T.Mesh(stand.finish(),material)
  const ring = new T.Mesh(circle.finish(),material)
  const baskets = new T.InstancedMesh(car.finish(),material,cabins)
  const matrix = new T.Matrix4()
  baskets.instanceMatrix.setUsage(T.DynamicDrawUsage)
  baskets.boundingSphere = new T.Sphere(new T.Vector3(),radius+5)
  base.add(frame,ring,baskets)
  lights.lamp([2124,hub,187],gold,3.6,13,true)
  function update(seconds: number) {
    ring.rotation.z = seconds*tau/810
    for (let i=0; i<cabins; i++) {
      const angle = ring.rotation.z + i*tau/cabins
      baskets.setMatrixAt(i, matrix.makeTranslation(radius*Math.cos(angle),radius*Math.sin(angle),0))
    }
    baskets.instanceMatrix.needsUpdate = true
  }
  return { base, update, dispose: () => baskets.dispose() }
}
