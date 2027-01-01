import * as T from 'three'
import { Block, blocks } from '../../harbour/geometry.ts'
import { SEA, YARD, type V } from '../../harbour/surfaces.ts'
import { lamps, sodium, type Lamps } from '../../harbour/water.ts'
import { works } from '../../harbour/works.ts'
import { depot } from './depot.ts'
import { wheel } from '../../harbour/wheel.ts'
import { seaLevel } from '../view.ts'
import { broadcast } from './broadcast.ts'
import { anchorage } from './anchorage.ts'
import { carrier } from './carrier.ts'
import { carrierPaint } from './carrier-paint.ts'
import type { Blocks } from './blocks.ts'
import type { Parcels } from './parcels.ts'
import { yard } from './shore.ts'

// A placement rotates both the old harbour steelwork and its practical
// lights about the same hinge. The two sea levels differ by exactly 6 m.
export function berth(x: number,z: number,yaw=0,lift=seaLevel-SEA) {
  const matrix=new T.Matrix4().makeRotationY(-yaw).setPosition(x,lift,z)
  const v=new T.Vector3()
  return {matrix,at(p: V): V{
    v.fromArray(p).applyMatrix4(matrix)
    return [v.x,v.y,v.z]
  }}
}
type Placement=ReturnType<typeof berth>
export function sources(city: Blocks,place: (p: V)=>V): Lamps {
  return {
    ...lamps(),
    lamp(p,colour,power,size,reflected,phase) { city.lamp(place(p),colour,power,size,reflected,phase) },
    beacon(x,y,z,phase=1) { city.beacon(...place([x,y,z]),phase) },
    flare(p) { city.lamp(place(p),sodium,8.2,-19,true) },
  }
}

export type Structure={name:string; geometry:T.BufferGeometry; frame:T.Matrix4; kind?:'carrier'|'hoists'}
function fit(pieces: Structure[],sites: Parcels,part: Block,location: Placement,name: string,kind?:Structure['kind']) {
  const geometry=part.finish()
  const box=geometry.boundingBox!.clone().applyMatrix4(location.matrix)
  const size=box.getSize(new T.Vector3()),c=box.getCenter(new T.Vector3())
  sites.reserve(c.x,c.z,size.x+9,size.z+9)
  pieces.push({name,geometry,frame:location.matrix,kind})
}

const wheelX=1856, wheelZ=2178, axis=-1.83
// The suspended load built by yardCrane starts 16.73 m off the yard,
// centred at z = -79 m. The same stops set the travel and the pad sites.
const cradle=.32, setDown=16.73-cradle, home=-79, stops=[-63,-105] as const
export function* port(city: Blocks,sites: Parcels) {
  const pieces: Structure[]=[]
  fit(pieces,sites,broadcast(city,-132,-492),berth(0,0,0,0),'Quay radio tower')
  sites.reserve(wheelX,wheelZ,116,164)
  city.lamp([wheelX-7,yard+64,wheelZ-9],[1,.46,.21],3.6,13,true)
  yield
  const mill=berth(-1103,-343), refinery=berth(-2772,-212)
  const plants=blocks()
  works(plants,sources(city,p=>(p[0]>500?refinery:mill).at(p)))
  fit(pieces,sites,plants.at(62,-917),mill,'Furnace Works')
  fit(pieces,sites,plants.at(1024,-853),refinery,'Distillation and tank farm')
  yield

  // Add piers against real bank edges. In the kit the quay face is z=0,
  // the pile of containers extends 136 m behind it, the ship is 24 m out.
  for (const [x,z,angle,width,kind,name] of [
    [-5010,-1196,Math.PI,394,'ridge','Signal Ridge terminal'],
    [4254,-1436,0,430,'repair','Dry Docks terminal'],
    [6993,-1756,Math.PI,394,'lantern','Lantern container port'],
  ] as const) {
    const dock=blocks(), pose=berth(x,z,angle)
    const hoists=kind==='lantern'?new Block():undefined
    depot(dock,sources(city,pose.at),width,kind,hoists)
    const pier=dock.at(0,0)
    if(hoists){
      // The stack plan leaves the middle bay clear. Two low transfer
      // stools at each end take the container's corner castings.
      for(const z of stops)for(const s of [-1,1]){
        pier.box(204+5.7*s,YARD,z,.98,cradle,3.25,[.057,.069,.076])
        pier.box(204+6.39*s,YARD,z,.36,.52,3.25,[.37,.16,.027])
      }
    }
    fit(pieces,sites,pier,pose,name)
    if(hoists){
      // The full sweep between the outer rows stays inside the reserved
      // terminal. Include both end positions in frustum and distance tests.
      const geometry=hoists.finish(),bounds=geometry.boundingBox!
      bounds.min.y-=setDown
      bounds.min.z+=stops[1]-home
      bounds.max.z+=stops[0]-home
      bounds.getBoundingSphere(geometry.boundingSphere!)
      pieces.push({name:'Lantern travelling hoists',geometry,frame:pose.matrix,kind:'hoists'})
    }
    yield
  }
  const pose=berth(anchorage.x,anchorage.z,anchorage.yaw)
  const ship=new Block()
  carrier(ship,sources(city,pose.at))
  fit(pieces,sites,ship,pose,'Lantern anchorage','carrier')
  yield
  return pieces
}

// The three yard cranes share a draw. Only this small batch is mutable,
// so separate visits can play different times against the same survey.
function travellingHoists(source:T.BufferGeometry) {
  const geometry=source.clone()
  const rest=source.getAttribute('position')
  const point=geometry.getAttribute('position') as T.InterleavedBufferAttribute
  point.data.setUsage(T.DynamicDrawUsage)
  const ease=T.MathUtils.smoothstep, count=rest.count/3
  let previous=NaN
  function update(t:number) {
    if(t===previous)return
    previous=t
    // Three equal batches. Finish lifting before starting across and
    // bring the trolley to a stop before lowering at the other end.
    for(let i=0;i<3;i++){
      const centre=i===1,drop=centre?setDown:0,raise=centre ? .34 : .19
      const leg=t/(centre?84:33+i*3)+i*.71
      const trip=Math.floor(leg),phase=leg-trip
      const across=ease(phase,raise+.02,.98-raise)
      const dz=T.MathUtils.lerp(stops[0],stops[1],trip%2?1-across:across)-home
      const lift=(drop+5.8)*ease(phase,.02,raise)*(1-ease(phase,1-raise,.98))-drop
      for(let j=i*count;j<(i+1)*count;j++){
        const h=rest.getY(j)
        // At rest the sockets end at 20.27 m and the trolley starts
        // at 28.35 m. The 24 m cut splits the two ends of each rope.
        point.setY(j,h<YARD+24?h+lift:h)
        point.setZ(j,rest.getZ(j)+dz)
      }
    }
    point.data.needsUpdate=true
  }
  return {geometry,update}
}

export function industry(root: T.Group,material: T.ShaderMaterial,kit: Structure[]) {
  const paint=carrierPaint(material)
  const fixed=kit.map(({name,geometry,frame,kind})=>{
    const rig=kind==='hoists'?travellingHoists(geometry):undefined
    const mesh=new T.Mesh(rig?.geometry??geometry,kind==='carrier'?paint:material)
    mesh.matrixAutoUpdate=false
    mesh.matrix.copy(frame)
    mesh.name=name
    root.add(mesh)
    const bounds=geometry.boundingBox!.clone().applyMatrix4(frame)
    return {mesh,bounds,rig}
  })
  const funfair=wheel(material,lamps())
  funfair.base.position.set(wheelX,yard+64,wheelZ)
  funfair.base.rotation.y=axis
  root.add(funfair.base)
  const eye=new T.Vector3()
  return {
    update(seconds: number,camera: T.Camera) {
      camera.getWorldPosition(eye)
      for (const {mesh,bounds,rig} of fixed) {
        mesh.visible=bounds.distanceToPoint(eye)<1154
        if(mesh.visible)rig?.update(seconds)
      }
      funfair.base.visible=funfair.base.position.distanceToSquared(eye)<1220*1220
      if (funfair.base.visible) funfair.update(seconds)
    },
    dispose() {
      for (const {mesh} of fixed) mesh.geometry.dispose()
      funfair.base.traverse(o=>{if(o instanceof T.Mesh) o.geometry.dispose()})
      paint.dispose()
      funfair.dispose()
    },
  }
}
