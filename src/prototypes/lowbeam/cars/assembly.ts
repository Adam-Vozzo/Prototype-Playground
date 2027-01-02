import { crush } from './crush'
import { Group } from 'three'
import { DoorCuts } from './door-cut'
import { HoodCuts } from './hood-cut'
import type { Lid } from './hood-cut'
import { engineBay } from './driver-hood'
import type { Powerplant } from './driver-hood'
import { driverDoor } from './driver-door'
import type { Entry } from './driver-door'
import { releaseGeometry } from './loft'
import { createFinishes } from './finishes'
import { laminated } from './lacquer'
import { localReflections } from './local-reflections'
import type { Decoration, Finishes, Parts, Wing } from './finishes'
import { wheels } from './wheels'
import type { WheelAngles } from './wheel-angles'
import { wheelShutter } from './shutter'
import { afterfire } from './afterfire'
import type { Outlet } from './afterfire'
import { pilot } from './pilot'
import { steering } from './steering'
import { handwheel } from './wheel-input'
import { chaseRanges } from './chase'
import { equipment } from './equipment'
import { touring } from './touring'
import { hatchWiper } from './hatch'
import type { RearPane } from './hatch'
import type { Hardware } from './equipment'

type BodyKit = {
  name:string
  layout:'front'|'mid'
  lid:Lid
  motor:Powerplant
  body(parts:Parts,cuts:DoorCuts,hood:HoodCuts):void
  entry:Entry
  spoiler(kind:Wing,finishes:Finishes):Group
  decoration?:Decoration
  sportAxles?:readonly [number,number]
  driver?:{x:number,y:number,z:number,scale:number}
  outlets?:Outlet[]
  wheels?(root:Group,finishes:Finishes):ReturnType<typeof wheels>
  hardware?:Hardware
  hatch?:RearPane
  touring?(finishes:Finishes):Group
}

// The road can swap bodies without knowing the number of lamps, outlets or
// aero parts. Each car owns and releases its complete resource set.
export function assemble(color:number,kit:BodyKit) {
  const root=new Group()
  root.name=kit.name
  const finishes=createFinishes(color,kit.decoration)
  const { materials, setPlate, setRims, setLivery, setHeat, reverseLamps }=finishes
  const midship=kit.layout==='mid'
  const parts=finishes.batch()
  const cuts=new DoorCuts(parts)
  const hood=new HoodCuts(parts,kit.lid)
  kit.body(parts,cuts,hood)
  const column=steering(parts,cuts,kit.entry.car)
  const access=driverDoor(root,finishes,parts,cuts,kit.entry)
  const bay=engineBay(root,finishes,parts,hood,kit.entry.car,kit.motor)
  const wiper=midship?undefined:hatchWiper(parts.black,materials.glass,kit.hatch)
  laminated(materials.glass)
  const setCanopy=localReflections(materials.paint,materials.glass)
  for(const batch of Object.values(parts)) {
    const mesh=batch.flush(root)
    if(mesh){
      if(batch===parts.trim)column.bind(mesh.geometry)
      access.bind(batch,mesh)
      bay.bind(batch,mesh)
    }
    if(wiper&&mesh&&batch===parts.black)wiper.bind(mesh.geometry)
  }
  function setWet(amount:number,clock=0,covered=false) {
    finishes.setWet(amount)
    wiper?.set(amount,clock,covered)
  }
  const mount=kit.driver?new Group():root
  if(kit.driver) {
    const {x,y,z,scale}=kit.driver
    mount.position.set(x,y,z)
    mount.scale.setScalar(scale)
    root.add(mount)
  }
  const driver=pilot(mount,finishes,handwheel(kit.entry.car,1,0),column.centre,column.radius)
  const spin=kit.wheels?.(root,finishes)??wheels(root,finishes,kit.sportAxles)
  const sweep=wheelShutter(root,materials.rim,materials.tyre,kit.decoration?.compact?14:midship?6:5)
  const chase=chaseRanges(root,materials.tyre,materials.black,driver.group,kit.decoration?.compact)
  const exhaust=afterfire(root,materials.ember,kit.outlets)
  const fit=equipment(root,finishes,midship,chase.panels,kit.hardware)
  let driving=false
  function setBuild(upgrades:readonly number[]){
    fit(upgrades)
    bay.setBuild(upgrades)
  }
  function setDoor(open01:number,boarded=open01>0,preset=0){
    if(boarded)bay.setHood(0)
    access.setDoor(open01,boarded,preset)
  }
  // Share the walking frame with door preparation. If a caller changes
  // priorities mid-build, repeated hood-only requests still make progress.
  let doorStep=false
  function primeDoor(){
    access.primeDoor()
    doorStep=access.priming
  }
  function primeHood(){
    if(!driving&&!doorStep)bay.primeHood()
    doorStep=false
  }
  function setHood(travel01:number){
    if(travel01>0){
      if(driving)return
      access.setDoor(0)
    }
    bay.setHood(travel01)
  }
  function setDriver(visible:boolean) {
    if(visible&&!driving){
      access.setDoor(0)
      bay.setHood(0)
    }
    driving=visible
    driver.setDriver(visible)
    chase.enable(visible)
  }
  // Keep each aero option for quick comparisons once fitted. Most drivers
  // start a session with only the street spoiler installed.
  const wings=new Map<Wing,Group>()
  let installed:Group|undefined
  function setSpoiler(kind:Wing) {
    let next=wings.get(kind)
    if(!next) {
      next=kind==='touring'?(kit.touring?.(finishes)??touring(finishes,midship)):kit.spoiler(kind,finishes)
      if(kind==='touring')chase.panels(next)
      root.add(next)
      wings.set(kind,next)
    }
    if(next===installed)return
    finishes.wingShade(kind)
    if(installed)installed.visible=false
    next.visible=true
    installed=next
  }
  setSpoiler('street')
  function setPaint(value:number) {
    materials.paint.color.set(value)
  }
  function update(dt:number,speedMps:number,steerRad:number,brake:number,throttle:number,pitch=0,shutter=1,angles?:WheelAngles,lookRad?:number) {
    // A parked menu can retain the finish speed from the last race.
    const exposure=driving?Math.abs(speedMps)*Math.max(0,shutter):0
    sweep.set(exposure,angles?.rearRolling,pitch,root.rotation.z)
    chase.speed(speedMps)
    spin(dt,speedMps,steerRad,pitch,root.rotation.z,exposure,angles)
    const turn=Math.min(1,Math.max(-1,steerRad/.33))
    const wheel=handwheel(kit.entry.car,turn,speedMps)
    column.set(wheel)
    driver.update(turn,wheel,pitch,lookRad)
    const braking = Math.min(1,Math.max(0,brake))
    materials.stop.emissiveIntensity=.055+4.9*braking
    materials.tail.emissiveIntensity=1.75+4.6*braking
    exhaust.update(dt,speedMps,throttle)
  }
  function dispose() {
    driver.dispose()
    access.dispose()
    bay.dispose()
    releaseGeometry(root)
    exhaust.dispose()
    sweep.dispose()
    finishes.dispose()
    root.removeFromParent()
    root.clear()
  }
  return { root, update, reverseLamps, primeDoor, setDoor, primeHood, setHood, pop:exhaust.pop, setDriver, setBuild, setHeat, setWear:crush(finishes,kit.entry.car), setPaint, setPlate, setRims, setSpoiler, setWet, setCanopy, setLivery, dispose }
}
