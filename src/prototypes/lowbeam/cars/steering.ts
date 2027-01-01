import { Matrix3, Matrix4, Vector3 } from 'three'
import type { BufferAttribute, BufferGeometry } from 'three'
import type { Car } from '../chassis'
import { lerp, sides, tau } from './loft'
import type { Batch, P } from './loft'
import type { Parts } from './finishes'
import type { DoorCuts } from './door-cut'

// The steering columns share a rake. The driver mount converts each
// grip radius and wheel centre from body space to the suit skeleton.
export const hub=new Vector3(.337,.836,-.325)
export const column=new Vector3(0,.451,.89).normalize()
export const tobiHub:P=[.31,.861,-.427]
export const steeringCentres=[hub,new Vector3(.335,.757,-.665),new Vector3(...tobiHub)] as const
// Grip radius, radial thickness and axial depth come from the three
// cockpit wheels. The outside diameter includes leather on both sides.
const wheels=[
  {radius:.162,thick:.0158,depth:.0181,length:.344,post:.04,accent:0xd6aa73},
  {radius:.155,thick:.0155,depth:.0176,length:.284,post:.037,accent:0xce723e},
  {radius:.148,thick:.014,depth:.0168,length:.217,post:.035,accent:0xe9472c},
] as const
type Place=(x:number,y:number,z:number)=>P
const hide=0x212731,inner=0x11161e

// The folded metal arms on the hatch and the fastback have different
// rake and cutout length. Leave real space between the two folded edges.
function slotted(trim:Batch,at:Place,hatch:boolean) {
  const rim=hatch?1.93:1.68
  const shape=hatch
    ?[[.03,.019,0],[.062,.015,0],[.069,.014,.005],[.107,.013,.005],[.114,.014,0],[.142,.022,0]]
    :[[.027,.025,0],[.051,.017,0],[.058,.015,.004],[.129,.015,.004],[.136,.016,0],[.154,.021,0]]
  const edge=shape.length-1
  for(const a of [rim,-rim,Math.PI])for(const s of sides){
    const inset=(u:number,v:number,d:number)=>{
      const [r,w,gap]=shape[Math.round(u*edge)]
      const x=s*lerp(gap,w,v)
      const height=hatch?.012-.088*r:.024-.132*r
      return at(r*Math.sin(a)+x*Math.cos(a),r*Math.cos(a)-x*Math.sin(a),height+d)
    }
    trim.skin(edge,1,(u,v)=>inset(u,v,0),hatch?0x65696c:0x61646a)
    for(const k of [0,1])trim.skin(edge,1,(u,v)=>inset(u,k,-.006*v),k?hide:inner)
  }
}

function split(trim:Batch,at:Place) {
  // The Ibis carries an inset thumb pad on each horizontal spoke and
  // a pair of narrow posts beneath a rounded rectangular horn button.
  for(const s of sides){
    const arm=(u:number,v:number,z:number)=>at(s*(.032+.118*u),
      -.016-.022*u+(2*v-1)*(.013+.014*(1-u)**3+.012*u**5),z+.015-.013*u)
    trim.skin(6,2,(u,v)=>arm(u,v,.004*Math.sin(v*Math.PI)),hide)
    for(const k of [0,1])trim.skin(6,1,(u,v)=>arm(u,k,-.018*v),inner)
    trim.skin(5,1,(u,v)=>arm(.1+.8*u,.23+(.31+.16*u)*v,.005),0x8a8c90)
    trim.skin(1,1,(u,v)=>arm(.36+.34*u,.29+.28*v,.006),inner)
    const spine=(t:number,d:number,z:number)=>at(s*(.024+.012*t)+d,-.04-.109*t,z-.006*t)
    trim.skin(2,6,(u,v)=>spine(u,.014*Math.cos(v*tau),.012*Math.sin(v*tau)),hide)
    trim.skin(1,1,(u,v)=>spine(u,.015*(v-.5),.0128),0x8a8c90)
  }
  const f=(v:number)=>Math.sign(v)*Math.sqrt(Math.abs(v))
  const bevel=[[.056,.047,-.018],[.058,.047,.019],[.052,.041,.029],[0,0,.029]]
  trim.skin(16,3,(u,v)=>{
    const [w,h,z]=bevel[Math.round(v*3)]
    return at(w*f(Math.sin(tau*u)),h*f(Math.cos(tau*u))-.01,z)
  },hide)
}

// Only the tape, spokes and button move. They share one small dynamic
// range of the existing trim mesh. The circular rim stays in the rubber.
export function steering({black,trim}:Parts,cuts:DoorCuts,car:Car) {
  const centre=steeringCentres[car]
  const {radius,thick,depth,length:stem,post,accent}=wheels[car]
  const at:Place=(x,y,z)=>[centre.x+x,centre.y+column.z*y+column.y*z,centre.z+column.z*z-column.y*y]
  const radial=(a:number,r:number,h:number)=>at(Math.sin(a)*r,Math.cos(a)*r,h)
  const ring=(a:number,b:number,out:number)=>radial(a,radius+(thick+out)*Math.cos(b),(depth+out)*Math.sin(b))
  const start=trim.vertexCount*3
  cuts.mark('omit',()=>{
    black.rod(at(0,0,-stem),centre.toArray(),post,hide,8)
    black.skin(32,8,(u,v)=>ring(u*tau,v*tau,0),hide)
    const width=car===0?.086:car===1?.14:.162
    trim.skin(3,8,(u,v)=>ring((u-.5)*width,v*tau,.0011),accent)
    if(car===1)split(trim,at)
    else slotted(trim,at,car===2)
    const profile=car===0?[[.041,-.019],[.05,.012],[.046,.022],[.032,.022],[.027,.033],[0,.033]]:
      car===1?[[.023,.028],[.022,.033],[.018,.034],[0,.034]]:
        [[.037,-.018],[.044,.011],[.041,.018],[.03,.021],[.026,.027],[0,.027]]
    const n=profile.length-1
    trim.skin(16,n,(u,v)=>{
      const [r,z]=profile[Math.round(n*v)]
      return radial(u*tau,r,z)
    },(_,v)=>v>0&&v<=.41?0x797b7e:inner)
    const top=profile[n][1]+.0008
    for(const s of sides)trim.quad(at(0,-.006,top),at(.015*s,.005,top),at(0,.002,top),at(0,.002,top),accent)
  })
  const length=trim.vertexCount*3-start
  const rotation=new Matrix4(),m=new Matrix3(),p=new Vector3()
  let position:BufferAttribute,normal:BufferAttribute,rest:Float32Array,axis:Float32Array
  let previous=0
  function upload(a:BufferAttribute) {
    a.clearUpdateRanges()
    a.addUpdateRange(start,length)
    a.needsUpdate=true
  }
  return {
    centre,radius,
    bind(g:BufferGeometry) {
      position=g.attributes.position as BufferAttribute
      normal=g.attributes.normal as BufferAttribute
      rest=new Float32Array(position.array.subarray(start,start+length))
      axis=new Float32Array(normal.array.subarray(start,start+length))
    },
    set(angle:number) {
      if(angle===previous)return
      previous=angle
      m.setFromMatrix4(rotation.makeRotationAxis(column,-angle))
      for(let i=0;i<length;i+=3) {
        p.fromArray(rest,i).sub(centre).applyMatrix3(m).add(centre).toArray(position.array,start+i)
        p.fromArray(axis,i).applyMatrix3(m).toArray(normal.array,start+i)
      }
      upload(position)
      upload(normal)
    },
  }
}
