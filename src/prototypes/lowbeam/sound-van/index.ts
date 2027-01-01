import { Group } from 'three'
import { releaseGeometry } from '../cars/loft'
import { cab } from './cab'
import { coachwork } from './coachwork'
import { finishVan } from './finishes'
import { contact } from './ground'
import { hatch } from './hatch'
import { optics } from './optics'
import { runningGear } from './rolling'
import { rack } from './rack'
import { drivers } from './drivers'

// All geometry and artwork are generated locally. No network or audio context.
export function prepareVan():Promise<void> {
  return Promise.resolve()
}

export function createVan() {
  const root=new Group()
  root.name='Nao · High Water 88.7'
  const finish=finishVan()
  const {parts,radio,levels}=finish
  coachwork(parts)
  cab(parts)
  hatch(parts)
  optics(parts)
  runningGear(parts)
  rack(parts)
  const sound=drivers(parts,finish.paper)
  root.add(sound.mesh)
  for(const batch of Object.values(parts))batch.flush(root)
  const patch=contact(radio)
  root.add(patch)

  function update(dt:number,clock:number,bass:number,mid:number,air:number,power:number) {
    sound.pump(clock,bass*power)
    radio.set(bass,mid,air,power)
    const l=Math.min(1,.77*bass+.42*mid+.09*air)
    const r=Math.min(1,.37*bass+.57*mid+.32*air)
    const fall=Math.max(0,dt)*.68
    levels.set(l,r,Math.max(l,levels.z-fall),Math.max(r,levels.w-fall))
  }
  function dispose() {
    releaseGeometry(root)
    patch.material.dispose()
    finish.dispose()
    root.removeFromParent()
    root.clear()
  }
  return {root,update,dispose}
}
