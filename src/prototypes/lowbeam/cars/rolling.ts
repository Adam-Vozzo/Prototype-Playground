import { DynamicDrawUsage, Euler, Matrix4, Sphere, Vector3 } from 'three'
import type { Group } from 'three'
import { sides } from './loft'
import { detailLimit } from './shutter'
import { rackLock, WheelAngles } from './wheel-angles'
import type { Batch } from './loft'

// A progressive bump stop prevents the splitter grounding at full combined
// dive and roll. Multiply both visual angles by this value before posing.
export function travelScale(roll:number,pitch:number) {
  const drop=.954*Math.abs(roll)+2.327*Math.abs(pitch)
  if(drop<=.049)return 1
  const extra=drop-.049
  return (.049+.023*extra/(.023+extra))/drop
}

export const caliperAngle=1.235

// All four corners sample one copy of each finish. The carrier follows the
// steering rack. The rotor, tyre and forged face also turn about the spindle.
export function wheelset(root:Group, axles:readonly number[], radius:number,
  track:readonly [number,number], frontWidth:number, stock:(Batch|[Batch,number])[], caliper?:Batch, rearWidth=1, treadHalf=.083) {
  // Put the rear pair first so a centred chase view can omit the front pair.
  const hubs=axles.map((z,i)=>sides.map(s=>({z,s,x:s*track[i],front:i===0}))).reverse().flat()
  function install(batch:Batch) {
    const mesh=batch.instances(root,hubs.length)
    mesh.instanceMatrix.setUsage(DynamicDrawUsage)
    mesh.boundingSphere=new Sphere(new Vector3(0,radius,0),2.2)
    return mesh
  }
  // Small polished fasteners and drill holes resolve to narrow concentric
  // bands under a long exposure. Their triangles sit last in the index run.
  const detail:{mesh:ReturnType<typeof install>,count:number,first:number,limit:{value:number}}[]=[]
  const rotating=stock.map(entry=>{
    if(!Array.isArray(entry))return install(entry)
    const mesh=install(entry[0])
    const count=entry[1],first=mesh.geometry.index!.getX(count)
    const limit=detailLimit(entry[0].finish)
    detail.push({mesh,count,first,limit})
    return mesh
  })
  let blurred=-1
  const fixed=caliper&&install(caliper)
  const angles=new Euler()
  const upright=new Matrix4(),rack=new Matrix4()
  const otherSide=new Matrix4().makeRotationX(-2*caliperAngle)
  const wheelbase=axles[1]-axles[0],local=new WheelAngles()
  const pivot=new Matrix4(), disc=new Matrix4(), spin=new Matrix4()
  const narrow=new Vector3(frontWidth,1,1),wide=new Vector3(rearWidth,1,1)
  function update(dt:number,speed:number,steer:number,pitch=0,roll=root.rotation.z,exposure=0,snapshot?:WheelAngles) {
    const moving=exposure<=8?0:exposure*(snapshot?.rearRolling??1)<=8?1:2
    if(moving!==blurred){
      blurred=moving
      for(const {mesh,count,first,limit} of detail){
        limit.value=blurred===1?first:mesh.geometry.attributes.position.count
        mesh.geometry.setDrawRange(0,blurred===2?count:Infinity)
      }
    }
    const cr=Math.cos(roll),sr=Math.sin(roll),cp=Math.cos(pitch),sp=Math.sin(pitch)
    upright.makeRotationFromEuler(angles.set(-pitch,0,-roll,'ZXY'))
    const lock=rackLock(steer,speed)
    // Replays supply absolute poses. Rivals and the standalone studio use
    // local integration with identical steering and differential geometry.
    if(!snapshot)local.advance(speed*dt/radius,lock,wheelbase,track)
    for(let i=0;i<hubs.length;i++){
      const {x,z,s,front}=hubs[i]
      if(snapshot)local.radians[i]=snapshot.radians[i]
      const path=1-x*lock/wheelbase
      const yaw=front?Math.atan(lock/path):0
      const travel=Math.max(0,sp*z-cp*sr*x)
      const camber=.008+.78*travel
      const cx=x-s*.32*Math.max(0,travel-.017)
      const width=front?frontWidth:rearWidth
      // Positive camber here lowers the inner edge. The tread is not
      // exactly symmetric, so use that shoulder's measured half-width.
      const foot=radius*Math.cos(camber)+treadHalf*width*Math.sin(camber)
      const cy=(foot+sp*z-cp*sr*cx)/(cp*cr)
      rack.makeRotationFromEuler(angles.set(0,(s<0?Math.PI:0)-yaw,camber,'YXZ'))
      pivot.multiplyMatrices(upright,rack).setPosition(cx,cy,z)
      pivot.scale(front?narrow:wide)
      if(fixed)fixed.setMatrixAt(i,s<0?disc.multiplyMatrices(pivot,otherSide):pivot)
      disc.multiplyMatrices(pivot,spin.makeRotationX(-local.radians[i]*s))
      for(const mesh of rotating) mesh.setMatrixAt(i,disc)
    }
    if(fixed) fixed.instanceMatrix.needsUpdate=true
    for(const mesh of rotating) mesh.instanceMatrix.needsUpdate=true
  }
  update(0,0,0)
  return update
}
