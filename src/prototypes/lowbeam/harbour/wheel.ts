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

// An octagonal well and a pressed roof return around the end panes.
// The yoke rides on the cross pin. Only the pin moves with the rim.
function gondola(b:Block) {
  const paint:RGB=[.19,.054,.019], trim:RGB=[.106,.119,.127]
  const plan=[[-1,.68],[-.69,1],[.69,1],[1,.68],[1,-.68],[.69,-1],[-.69,-1],[-1,-.68]]
  function point(i:number,y:number,r=1):V {
    const [x,z]=plan[i%8]
    return [x*r*1.43,y,z*r*1.69]
  }
  for (let i=0;i<8;i++) {
    function panel(y:number,t:number,a:number,c:number,colour:RGB,ao=.7) {
      b.face(point(i,y,a),point(i+1,y,a),point(i+1,t,c),point(i,t,c),colour,undefined,ao)
    }
    panel(-3.85,-3.61,.76,.94,iron)
    panel(-3.61,-2.84,.94,1,paint,.38)
    panel(-2.84,-2.72,1,1,trim)
    panel(-2.72,-1.44,1,.94,i%2?dye(gold,.33):[.056,.083,.103],.22)
    panel(-1.44,-1.31,.94,.965,dye(gold,1.54))
    panel(-1.31,-.89,.965,.66,iron)
    b.beam(point(i,-2.81),point(i,-1.31,.96),.095,iron)
    if(i%2) {
      const a=point(i,-2.79),c=point(i+1,-2.79)
      const u=(a[0]+c[0])*.5,v=(a[2]+c[2])*.5
      b.beam([u,-2.79,v],[u*.94,-1.39,v*.94],.098,trim)
    }
    const bottom:V=[0,-3.85,0],top:V=[0,-.89,0]
    b.face(point(i+1,-3.85,.76),point(i,-3.85,.76),bottom,bottom,iron)
    b.face(point(i,-.89,.66),point(i+1,-.89,.66),top,top,trim)
  }
  b.box(0,-.99,0,1.86,.16,1.81,trim)
  for (const k of [-1,1]) for (const s of [-1,1]) {
    b.beam([k*.73,-.9,s*.71],[0,0,s*.71],.17,trim,.21)
  }
  b.box(0,-.21,0,.47,.42,1.89,iron,undefined,true)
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
  stand.box(0,-57.6,-8,38,.68,9.6,iron)
  stand.box(0,-57.49,-3.21,37.83,.25,.24,dye(gold,.61))
  // The low car passes just over an island aligned with both doors.
  stand.box(0,-60.8,0,21,2.61,9.71,iron)
  stand.box(0,-58.2,0,21.23,.18,10.17,[.086,.091,.106])
  for(const s of [-1,1]){
    stand.box(0,-58.02,s*1.91,21.13,.028,.28,dye(gold,.43))
    stand.box(0,-58.02,s*4.86,21.13,1.03,.14,iron)
    stand.box(0,-57.01,s*4.86,21.13,.11,.17,dye(blue,.42))
  }
  gondola(car)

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
