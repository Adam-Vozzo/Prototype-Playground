import { Group, Mesh } from 'three'
import { CabinPrint } from './cabin-print'
import type { BufferGeometry, Texture } from 'three'
import type { Car } from '../chassis'
import { releaseGeometry } from './loft'
import type { Batch } from './loft'
import type { Finishes, Parts } from './finishes'
import type { DoorCuts } from './door-cut'
import { driverDoors } from './door-spec'

// Jamb paint shares the lacquer shader with the outside of the car. Whole
// UV tiles leave its repeating normal map intact and keep the vinyl on the
// outside sheet, clear of the rebate, latch and hinge returns.
function rebate(geometry?:BufferGeometry) {
  if(!geometry)return
  const uv=geometry.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)+16)
}

// A fixed car in the bay has little direct light below the belt line.
// Darken the heel wells and the carpet beneath both reclining seat rails.
function footwell(geometry:BufferGeometry,kit:Entry) {
  const {position:p,color:c}=geometry.attributes
  const centre=driverDoors[kit.car].eye
  const base=centre.y-.817
  for(let i=0;i<p.count;i++) {
    const x=Math.abs(p.getX(i)),y=p.getY(i),z=p.getZ(i)
    if(y>base+.461||x>.72)continue
    const fall=Math.max(0,Math.min(1,(y-base)/.461))
    const under=Math.max(0,1-Math.abs(x-centre.x)*3.19)
      *Math.max(0,1-Math.abs(z-centre.z)*2.41)
    const light=1-(.45+.46*under)*(1-fall)*(1-fall)
    c.setXYZ(i,c.getX(i)*light,c.getY(i)*light,c.getZ(i)*light)
  }
}

export type Entry={
  car:Car
  atlas:(extraHeight:number)=>Texture
  mirror?:string
  build(frame:Parts,leaf:Parts,print:CabinPrint):Generator<void,void>
}

type Swap={mesh:Mesh,closed:BufferGeometry,open:BufferGeometry}

// Parked and racing cars use their original batches. Only a boarding view
// constructs the full cabin. The swinging shells retain body-space vertices
// so their vinyl, wet coat and hardware move together as a rigid assembly.
export function driverDoor(root:Group,finishes:Finishes,stock:Parts,cuts:DoorCuts,entry?:Entry) {
  const meshes=new Map<Batch,{mesh:Mesh,closed:BufferGeometry}>()
  const swap:Swap[]=[]
  let hinge:Group|undefined,cabin:Group|undefined
  let active=false,ready=false,disposed=false
  let print:CabinPrint|undefined
  let work:Generator<void,void>|undefined
  function bind(batch:Batch,mesh:Mesh){meshes.set(batch,{mesh,closed:mesh.geometry})}

  // Stage off the scene graph. Switching cars can discard a partial build
  // and an immediate entrance can finish the very same iterator in place.
  function* prepare(kit:Entry) {
    const frame=finishes.batch(),leaf=finishes.batch()
    cabin=new Group()
    cabin.name='Workshop cabin'
    cabin.visible=false
    print=new CabinPrint(kit.mirror)
    yield* kit.build(frame,leaf,print)
    if(print.indexCount) {
      yield
      print.allocate(kit.atlas)
      yield
      print.install(cabin)
    }
    const p=driverDoors[kit.car].hinge
    hinge=new Group()
    hinge.name='Driver door hinge'
    hinge.position.set(p.x,p.y,p.z)
    const swinging=new Group()
    swinging.name='Driver door'
    swinging.position.copy(hinge.position).multiplyScalar(-1)
    hinge.add(swinging)
    cabin.add(hinge)
    for(const key of Object.keys(stock) as (keyof Parts)[]){
      const batch=stock[key],saved=meshes.get(batch)
      if(!cuts.has(batch)&&!frame[key].indexCount&&!leaf[key].indexCount)continue
      if(!saved)throw Error('No body surface for '+batch.name)
      const {mesh,closed}=saved
      yield
      const bodyInsert=frame[key].indexCount?frame[key].geometry(false):undefined
      yield
      const doorInsert=leaf[key].indexCount?leaf[key].geometry(false):undefined
      if(key==='paint'){rebate(bodyInsert);rebate(doorInsert)}
      if(key==='black'&&bodyInsert)footwell(bodyInsert,kit)
      const pose=yield* cuts.split(closed,batch,bodyInsert,doorInsert)
      swap.push({mesh,closed,open:pose.frame})
      if(!pose.leaf)continue
      const panel=new Mesh(pose.leaf,batch.finish)
      panel.name='Door / '+batch.name
      swinging.add(panel)
    }
    root.add(cabin)
    ready=true
  }
  function advance() {
    work??=prepare(entry!)
    if(work.next().done)work=undefined
  }
  function primeDoor() {
    if(!entry||ready||disposed)return
    const until=performance.now()+1.25
    do advance()
    while(!ready&&performance.now()<until)
  }
  function setDoor(open01:number,boarded=open01>0,preset=0){
    if(!entry||disposed||!boarded&&!active)return
    while(!ready)advance()
    if(active!==boarded){
      for(const v of swap)v.mesh.geometry=boarded?v.open:v.closed
      cabin!.visible=active=boarded
    }
    if(boarded)print?.preset(preset)
    const t=Math.min(1,Math.max(0,open01))
    hinge!.rotation.y=t*driverDoors[entry.car].angle
  }
  function dispose(){
    if(disposed)return
    setDoor(0)
    disposed=true
    work?.return()
    work=undefined
    if(cabin&&!ready)releaseGeometry(cabin)
    print?.dispose()
    for(const v of swap)v.open.dispose()
    swap.length=0
    meshes.clear()
    cabin=hinge=print=undefined
  }
  return {bind,primeDoor,setDoor,dispose,get priming(){return !!work&&!ready}}
}
