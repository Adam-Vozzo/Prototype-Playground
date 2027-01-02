import * as T from 'three'
import { environment, SEA, YARD } from '../../harbour/surfaces.ts'
import { marketLine, workLights } from '../../harbour/quays/line.ts'
import { commuter } from '../../harbour/quays/train.ts'
import { finish, office } from '../../harbour/quays/paint.ts'
import { sodium } from '../../harbour/water.ts'
import { landing } from '../../harbour/quays/landing.ts'
import { links } from '../layout/index.ts'
import { carriagewaySpacing } from '../layout/paired.ts'
import { seaLevel } from '../view.ts'
import type { Blocks } from './blocks.ts'
import type { Parcels } from './parcels.ts'
import { berth, sources } from './port.ts'

// The elevated local meets traffic on the last bend back to
// North Quay. Retain the existing track gauge, bogies and working timetable.
// Set the train beyond the return deck, retaining its independent 6.6 m climb.
// Allow a 19 m scenic pull-off between the train and the return deck.
const railShift=carriagewaySpacing+5.5
const lift=22
const approach=1165
const entry=5340
const lineLength=828
// Extend the line four pier bays beyond the stair. The end shed
// still conceals both ends of every car as it leaves the simulation.
const extension=96
export function railway(city: Blocks,sites: Parcels) {
  const highway=links[29]
  const track={
    length:highway.length,
    at(s: number,x=0,h=0) { return highway.at(approach-(s-entry),railShift-x,h) },
  }
  for (let i=-extension;i<=lineLength;i+=12) {
    const p=track.at(entry+i,-20)
    sites.reserve(p.x,p.z,23,23)
  }
  // The approach spans the cut between Quay Line and Hotel Row. Carry
  // the maintenance road over the water on its own concrete causeway.
  city.box(784,seaLevel-.26,1828,130,3.7,54,[.022,.029,.033])
  const enter=sources(city,([x,y,z])=>[x,y+lift,z])
  const poles=workLights(track)
  // Paint the coach windows and passenger silhouettes once. The
  // per-visit clone shares these pixels and owns its own clock and map.
  const paint=finish(environment(new T.Scene()),poles).material
  const {cells,sample:at,length,lead}=marketLine(track,enter,paint,poles,extension)
  const spans=cells.map(m=>{
    // Extend the piers down to the reclaimed ground and leave room for
    // the maintenance lane. Only the rail, trains and fittings rise.
    const geometry=m.geometry, p=geometry.getAttribute('position')
    for (let i=0;i<p.count;i++) {
      const y=p.getY(i)
      p.setY(i,y+(y<YARD+.2 ? seaLevel-SEA : lift))
    }
    geometry.computeBoundingSphere()
    geometry.computeBoundingBox()
    return geometry
  })
  const pose=berth(3653,2375)
  const lamps=sources(city,pose.at)
  const quay=landing(lamps)
  // Ferry Road sees the landward side of the ticket office. The older
  // promenade looked back across the water at its opposite frontage.
  const front=-168.15
  quay.face([-112,YARD+.83,front],[-144,YARD+.83,front],[-144,YARD+4.37,front],
    [-112,YARD+4.37,front],[.145,.182,.197],office)
  quay.box(-128,YARD+4.39,front,35,.36,1.54,[.063,.083,.093],undefined,true)
  for (const u of [-141,-136,-121]) {
    quay.box(u,YARD+5.39,-164,4.21,1.63,3.42,[.037,.048,.057])
    quay.box(u,YARD+5.76,-165.72,3.61,.94,.12,[.008,.009,.011])
  }
  for (let u=-154;u<-84;u+=9) {
    quay.box(u,SEA-.29,-168.54,1.25,3.67,.81,[.007,.008,.009])
    quay.box(u,YARD-.26,-168.6,1.36,.28,.7,[.21,.092,.021])
  }
  for(const u of [-141,-127,-114]) lamps.lamp([u,YARD+4.23,front-.74],sodium,1.57,2.49,true)
  const ferry=quay.finish()
  ferry.applyMatrix4(pose.matrix)
  sites.reserve(3538,2231,94,81)
  sites.reserve(3574,2452,25,527)
  function sample(s: number,out: T.Vector3) {
    at(s,out)
    out.y+=lift
    return out
  }
  return {spans,paint,ferry,sample,length,lead}
}

export function transit(scene: T.Scene,root: T.Group,prepared: ReturnType<typeof railway>) {
  const env=environment(scene),skin=prepared.paint.clone()
  Object.assign(skin.uniforms,env)
  const cells=prepared.spans.map((g,i)=>{
    const mesh=new T.Mesh(g,skin)
    mesh.name='Quay commuter · track '+(i+1)
    return mesh
  })
  const station=new T.Mesh(prepared.ferry,skin)
  station.name='Ferry Landing'
  const service=commuter({cells,sample:prepared.sample,length:prepared.length,lead:prepared.lead},skin)
  root.add(...cells,station,...service.trains)
  const range=new T.Sphere(new T.Vector3(),855)
  return {
    update(seconds: number,camera: T.Camera) {
      env.clock.value=seconds
      camera.getWorldPosition(range.center)
      for (const mesh of cells) mesh.visible=range.intersectsBox(mesh.geometry.boundingBox!)
      station.visible=range.intersectsBox(station.geometry.boundingBox!)
      service.update(seconds,range)
    },
    dispose() {
      for (const mesh of cells) mesh.geometry.dispose()
      station.geometry.dispose()
      service.trains[0].geometry.dispose()
      service.dispose()
      skin.uniforms.yard.value.dispose()
      skin.dispose()
    },
  }
}
