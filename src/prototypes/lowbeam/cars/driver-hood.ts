import { Group, Mesh } from 'three'
import type { BufferGeometry } from 'three'
import type { Car } from '../chassis'
import { hoodSpecs } from './hood-spec'
import { hoodReturn } from './hood-return'
import { mechanism } from './hood-motion'
import { motorDecals } from './motor-print'
import { skylight } from './motor-shade'
import { releaseGeometry } from './loft'
import type { MotorDecals, MotorInk } from './motor-print'
import type { Batch } from './loft'
import type { HoodCuts } from './hood-cut'
import type { Finishes, Parts } from './finishes'

export type Powerplant={
  build(parts:Parts,ink:MotorInk):Generator<void,void>
  tune(parts:Parts,turbo:number,cooler:number):void
}
type Mount={mesh:Mesh,closed:BufferGeometry}

export function engineBay(root:Group,finishes:Finishes,stock:Parts,cuts:HoodCuts,id:Car,plant:Powerplant){
  const original=new Map<Batch,Mount>()
  const swap:(Mount&{open:BufferGeometry})[]=[]
  let ready=false,visible=false,disposed=false
  let turbo=0,cooler=0,fit=-1
  let well:Group|undefined,hardware:Group|undefined
  let move:ReturnType<typeof mechanism>|undefined
  let plates:MotorDecals|undefined
  let light:ReturnType<typeof skylight>|undefined
  let work:Generator<void,void>|undefined

  function bind(batch:Batch,mesh:Mesh) {
    if(cuts.has(batch))original.set(batch,{mesh,closed:mesh.geometry})
  }
  function* plumbing(){
    if(!hardware)return
    fit=turbo*4+cooler
    const parts=finishes.batch()
    plant.tune(parts,turbo,cooler)
    releaseGeometry(hardware)
    hardware.clear()
    yield
    for(const batch of Object.values(parts)){
      const mesh=batch.flush(hardware)
      if(mesh)yield* light!.shade(mesh.geometry)
    }
  }
  function equip(){
    if(fit===turbo*4+cooler)return
    const job=plumbing()
    while(!job.next().done){ /* Keep a visible kit change atomic. */ }
  }
  function setBuild(upgrades:readonly number[]){
    turbo=Math.max(0,Math.min(3,upgrades[0]|0))
    cooler=Math.max(0,Math.min(3,upgrades[2]|0))
    if(ready&&visible)equip()
  }

  function* prepare(){
    const frame=finishes.batch(),leaf=finishes.batch()
    const pivot=new Group(),panel=new Group()
    const hinge=hoodSpecs[id].hinge
    panel.position.set(-hinge.x,-hinge.y,-hinge.z)
    panel.name='Engine cover'
    pivot.name='Engine cover hinge'
    pivot.add(panel)
    well=new Group()
    well.name='Engine compartment'
    well.visible=false
    well.add(pivot)
    hardware=new Group()
    hardware.name='Turbo and charge cooling'
    well.add(hardware)
    yield
    plates=yield* motorDecals(id)
    yield
    yield* hoodReturn(frame,leaf,plates.leaf,id,cuts.lid)
    yield* plant.build(frame,plates.frame)
    plates.frame.flush(well)
    plates.leaf.flush(panel)
    yield
    move=mechanism(well,pivot,cuts.lid,id,finishes)
    move(0)
    yield
    light=skylight(id)
    const keys=Object.keys(stock) as (keyof Parts)[]
    const inserts=new Map<keyof Parts,BufferGeometry>()
    for(const key of keys){
      if(frame[key].indexCount){
        const geo=frame[key].geometry(false)
        light.record(geo)
        inserts.set(key,geo)
        yield
      }
    }
    for(const key of keys){
      const batch=stock[key],saved=original.get(batch)
      const fixed=inserts.get(key)
      if(!saved&&!fixed&&!leaf[key].indexCount)continue
      if(fixed)yield* light.shade(fixed)
      yield
      const moving=leaf[key].indexCount?leaf[key].geometry(false):undefined
      if(key==='paint'){
        // Whole tiles preserve the wet coat while keeping exterior graphics
        // off the return flanges and the back of the pressed panel.
        for(const g of [fixed,moving]){
          if(!g)continue
          const uv=g.attributes.uv
          for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)+16)
        }
      }
      if(saved){
        const pose=yield* cuts.split(saved.closed,batch,fixed,moving)
        swap.push({...saved,open:pose.frame})
        if(pose.leaf)panel.add(new Mesh(pose.leaf,batch.finish))
      }else{
        if(fixed)well.add(new Mesh(fixed,batch.finish))
        if(moving)panel.add(new Mesh(moving,batch.finish))
      }
    }
    yield
    yield* plumbing()
    root.add(well)
    ready=true
  }
  function advance(){
    work??=prepare()
    if(work.next().done)work=undefined
  }
  function primeHood(){
    if(ready||disposed)return
    const until=performance.now()+1.18
    do advance()
    while(!ready&&performance.now()<until)
  }
  function setHood(travel01:number){
    if(disposed)return
    const open=travel01>0
    if(!open&&!visible)return
    while(!ready)advance()
    if(open!==visible){
      if(open)equip()
      for(const part of swap)part.mesh.geometry=open?part.open:part.closed
      well!.visible=visible=open
    }
    if(open)move!(Math.min(1,travel01))
  }
  function dispose(){
    if(disposed)return
    setHood(0)
    disposed=true
    work?.return()
    if(well&&!ready)releaseGeometry(well)
    plates?.dispose()
    for(const part of swap)part.open.dispose()
    swap.length=0
    original.clear()
    light=plates=hardware=well=move=work=undefined
  }
  return {primeHood,setHood,setBuild,bind,dispose}
}
