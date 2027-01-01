import { Matrix4, Quaternion, Sphere, Vector3 } from 'three'
import { Batch, sides } from './loft'
import { sockets } from './hood-return'
import { hoodSpecs } from './hood-spec'
import { cast, chrome, hose, rubber, steel, turn } from './motor-tools'
import type { Group } from 'three'
import type { P } from './loft'
import type { Car } from '../chassis'
import type { Lid } from './hood-cut'
import type { Finishes } from './finishes'

// Four-bar motion gives the back of the lid a little clearance from the
// scuttle. On the Ibis the louvres move aft before clearing the buttresses.
export function mechanism(root:Group,pivot:Group,lid:Lid,id:Car,finishes:Finishes){
  const spec=hoodSpecs[id],rear=id===1
  const p=spec.hinge
  const v=(a:P)=>new Vector3(...a)
  const mounts=sides.map(s=>{
    const {foot,tip,base,pin}=sockets(lid,s)
    const length=v(foot).distanceTo(v(tip))
    const origin=new Vector3(p.x,p.y,p.z)
    return {foot:v(foot),tip:v(tip).sub(origin),length,base:v(base),pin:v(pin).sub(origin)}
  })
  const cover=new Batch(finishes.materials.black,'Gas struts')
  const chromeRod=new Batch(finishes.materials.metal,'Gas springs')
  const arms=new Batch(finishes.materials.trim,'Lifting links')
  // Local Z is unit travel. The two halves overlap inside the body of the
  // cylinder. Only the piston extends, while the outer length stays fixed.
  turn(cover,[0,0,0],2,[[.014,.006],[.083,.011],[.768,.011],[.781,.013],[.838,.013],[.854,.007]],hose,12)
  turn(cover,[0,0,0],2,[[.287,.0113],[.482,.0113]],0xb5a46e,10)
  turn(cover,[0,0,0],2,[[.803,.0134],[.832,.0134]],rubber,12)
  turn(chromeRod,[0,0,0],2,[[.014,.008],[.061,.008],[.081,.0058],[.891,.0058]],chrome,10)
  arms.box([0,0,.5],[.027,.014,.978],cast)
  for(const z of [0,1]){
    arms.rod([-.022,0,z],[.022,0,z],.013,steel,7)
  }
  const m=new Matrix4(),q=new Quaternion(),dir=new Vector3(),scale=new Vector3(1,1,1)
  const axis=new Vector3(0,0,1),target=new Vector3()
  const build=(part:Batch)=>{
    const mesh=part.instances(root,2)
    mesh.boundingSphere=new Sphere(new Vector3(0,.845,spec.aim.z),1.62)
    return (i:number,from:Vector3,to:Vector3,length?:number)=>{
      dir.subVectors(to,from)
      scale.z=length??dir.length()
      q.setFromUnitVectors(axis,dir.normalize())
      mesh.setMatrixAt(i,m.compose(from,q,scale))
      mesh.instanceMatrix.needsUpdate=true
    }
  }
  const sleeve=build(cover),shaft=build(chromeRod),link=build(arms)
  let last=-1
  return (t:number)=>{
    if(t===last)return
    last=t
    const theta=spec.angle*t,lift=Math.sin(Math.abs(theta))
    pivot.rotation.x=theta
    pivot.position.set(p.x,p.y+(rear?.062:.021)*lift,p.z+(rear?.151:-.029)*lift)
    pivot.updateMatrix()
    for(let i=0;i<2;i++){
      const {foot,tip,base,pin,length}=mounts[i]
      target.copy(tip).applyMatrix4(pivot.matrix)
      sleeve(i,foot,target,length)
      shaft(i,target,foot,length)
      link(i,base,target.copy(pin).applyMatrix4(pivot.matrix))
    }
  }
}
