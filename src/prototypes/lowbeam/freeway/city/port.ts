import * as T from 'three'
import { Block, blocks } from '../../harbour/geometry.ts'
import { SEA, type V } from '../../harbour/surfaces.ts'
import { lamps, sodium, type Lamps } from '../../harbour/water.ts'
import { works } from '../../harbour/works.ts'
import { depot } from './depot.ts'
import { wheel } from '../../harbour/wheel.ts'
import { seaLevel } from '../view.ts'
import { broadcast } from './broadcast.ts'
import { carrier } from './carrier.ts'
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

export type Structure={name:string; geometry:T.BufferGeometry; frame:T.Matrix4}
function fit(pieces: Structure[],sites: Parcels,part: Block,location: Placement,name: string) {
  const geometry=part.finish()
  const box=geometry.boundingBox!.clone().applyMatrix4(location.matrix)
  const size=box.getSize(new T.Vector3()),c=box.getCenter(new T.Vector3())
  sites.reserve(c.x,c.z,size.x+9,size.z+9)
  pieces.push({name,geometry,frame:location.matrix})
}

const wheelX=1856, wheelZ=2178, axis=-1.83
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
    depot(dock,sources(city,pose.at),width,kind)
    fit(pieces,sites,dock.at(0,0),pose,name)
    yield
  }
  const anchorage=berth(7074,-2469,.16)
  const ship=new Block()
  carrier(ship,sources(city,anchorage.at))
  fit(pieces,sites,ship,anchorage,'Lantern anchorage')
  yield
  return pieces
}

export function industry(root: T.Group,material: T.ShaderMaterial,kit: Structure[]) {
  const fixed=kit.map(({name,geometry,frame})=>{
    const mesh=new T.Mesh(geometry,material)
    mesh.matrixAutoUpdate=false
    mesh.matrix.copy(frame)
    mesh.name=name
    root.add(mesh)
    const bounds=geometry.boundingBox!.clone().applyMatrix4(frame)
    return {mesh,bounds}
  })
  const funfair=wheel(material,lamps())
  funfair.base.position.set(wheelX,yard+64,wheelZ)
  funfair.base.rotation.y=axis
  root.add(funfair.base)
  const eye=new T.Vector3()
  return {
    update(seconds: number,camera: T.Camera) {
      camera.getWorldPosition(eye)
      for (const {mesh,bounds} of fixed) mesh.visible=bounds.distanceToPoint(eye)<1154
      funfair.base.visible=funfair.base.position.distanceToSquared(eye)<1220*1220
      if (funfair.base.visible) funfair.update(seconds)
    },
    dispose() {
      for (const {mesh} of fixed) mesh.geometry.dispose()
      funfair.base.traverse(o=>{if(o instanceof T.Mesh) o.geometry.dispose()})
      funfair.dispose()
    },
  }
}
