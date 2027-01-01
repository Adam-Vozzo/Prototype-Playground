import { Matrix4, Vector3 } from 'three'
import type { BufferAttribute, BufferGeometry } from 'three'
import type { Car } from '../chassis'
import { sides, tau } from './loft'
import type { Batch, P } from './loft'
import type { DoorCuts } from './door-cut'

// The three steering columns use the same inclination. The driver mount
// translates and scales this reference wheel to the other two cockpits.
export const hub=new Vector3(.337,.836,-.325)
export const column=new Vector3(0,.451,.89).normalize()

// Use the cockpit steering ratios. Positive road input turns the top of
// the wheel clockwise from the driver's viewpoint.
export function handwheel(car:Car,turn:number){
  return turn*(car===0?1.92:car===1?1.81:1.73-.44*turn*turn)
}

// The leather ring can stay fixed. The index tape, spokes, horn button
// and hardware rotate together within the existing smoked-trim draw.
export function steering(trim:Batch,cuts:DoorCuts,car:Car) {
  const centre=car===1?new Vector3(.335,.757,-.665):car===2?new Vector3(.31,.871,-.523):hub
  const scale=car===1?.921:car===2?.99:1
  const accent=car===0?0xe5c081:car===1?0xce723e:0xe9472c
  const alloy=car===1?0x8d9091:car===0?0x484f58:0x68696c
  const point=(a:number,r:number,h=0):P=>{
    const y=r*Math.sin(a)
    return [centre.x+scale*r*Math.cos(a),centre.y+scale*(column.z*y+column.y*h),
      centre.z+scale*(column.z*h-column.y*y)]
  }
  const start=trim.vertexCount*3
  cuts.mark('omit',()=>{
    const tape=car===2?.0159:.0189
    trim.rail(3,t=>point(1.5+.1416*t,.164),tape,accent,8)
    for(const a of [0,Math.PI,Math.PI*1.5]){
      const c=a===Math.PI*1.5?0:car===0?.083:car===1?-.138:0
      const k=a===Math.PI?-1:1
      const blade=(angle:number,r:number,h:number)=>point(a+c*k+angle,r,h)
      trim.section([blade(-.57,.038,.019),blade(-.118,.16,0),blade(.118,.16,0),blade(.57,.038,.019)],
        [blade(-.57,.038,.012),blade(-.118,.16,-.007),blade(.118,.16,-.007),blade(.57,.038,.012)],alloy)
      if(car===2)trim.rod(blade(0,.063,.016),blade(0,.142,.004),.004,0xb5b7b7,6)
      else for(const r of [.074,.102,.128]){
        const h=.0203-(r-.038)*.155
        trim.skin(7,1,(u,v)=>blade(Math.sin(u*tau)*.007*v/r,r+.007*Math.cos(u*tau)*v,h-.0011*Math.cos(u*tau)*v),0x191d23)
      }
    }
    const radii=[.036,.057,.057,.045,.042,.039,0]
    const heights=[-.019,-.009,.018,.026,.027,.033,.037]
    trim.skin(14,6,(u,v)=>{
      const i=Math.round(6*v)
      return point(u*tau,radii[i],heights[i])
    },(_,v)=>v===.5?alloy:0x1a2028)
    for(const s of sides)trim.quad(point(Math.PI*1.5,.014,.0375),point(1.57-1.16*s,.024,.0375),
      point(1.57-.47*s,.011,.0375),point(1.57,.001,.0375),accent)
  })
  const length=trim.vertexCount*3-start
  const m=new Matrix4(),p=new Vector3()
  let position:BufferAttribute,normal:BufferAttribute,rest:Float32Array,axis:Float32Array
  let previous=0
  function upload(a:BufferAttribute) {
    a.clearUpdateRanges()
    a.addUpdateRange(start,length)
    a.needsUpdate=true
  }
  return {
    bind(g:BufferGeometry) {
      position=g.attributes.position as BufferAttribute
      normal=g.attributes.normal as BufferAttribute
      rest=new Float32Array(position.array.subarray(start,start+length))
      axis=new Float32Array(normal.array.subarray(start,start+length))
    },
    set(angle:number) {
      if(angle===previous)return
      previous=angle
      m.makeRotationAxis(column,-angle)
      for(let i=0;i<length;i+=3) {
        p.fromArray(rest,i).sub(centre).applyMatrix4(m).add(centre).toArray(position.array,start+i)
        p.fromArray(axis,i).applyMatrix4(m).toArray(normal.array,start+i)
      }
      upload(position)
      upload(normal)
    },
  }
}
