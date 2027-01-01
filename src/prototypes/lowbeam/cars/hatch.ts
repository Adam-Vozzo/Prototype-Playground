import { Matrix3, Matrix4, Vector3 } from 'three'
import type { BufferAttribute, BufferGeometry, MeshPhysicalMaterial } from 'three'
import { hatchY } from './cabin'
import { lerp, step } from './loft'
import type { Batch, P } from './loft'

// Coordinates on the tangent plane of the hatch. The motor sits below the
// blade, so the centre of the swept sector is offset from its leading edge.
export type RearPane={
  x:number,origin:number,slope:number,size:number,steep:boolean
  surface:(x:number,along:number)=>number
}
const aster:RearPane={x:.061,origin:1.644,slope:.947,size:1,steep:false,surface:hatchY}
const inner=.197,outer=.678,offset=.132
const travel=1.914,period=4.87,stroke=1.49
const keyframes=14

// Measure along the shallower coordinate so the arm stays in contact on
// both a shallow fastback and a nearly vertical hatch.
function mechanism(pane:RearPane) {
  const {x:x0,origin,slope,steep,surface,size}=pane
  const dy=Math.sqrt(1-slope*slope)
  const locate=(x:number,v:number,h:number):P=>{
    const t=steep?origin+dy*v:origin-slope*v
    return steep?[x,t,surface(x,t)+h]:[x,surface(x,t)+h,t]
  }
  const point=(u:number,v:number,h:number)=>locate(x0-u*size,v*size,h)
  const height=(x:number,y:number,z:number)=>steep?z-surface(x,y):y-surface(x,z)
  const distance=(y:number,z:number)=>steep?(y-origin)/dy:(origin-z)/slope
  const shader=steep?`(hatchPanel.y-${origin})/${dy}`:`(${origin}-hatchPanel.z)/${slope}`
  return {x0,size,point,locate,height,distance,shader,axis:new Vector3(0,slope,dy)}
}

type Motor=ReturnType<typeof mechanism>

function arm(black:Batch,{point}:Motor) {
  const alloy=0x464d54,rubber=0x101721
  black.pod(point(0,0,.015),[.027,.018,.027],0x1b2128,.63,10)
  const first=black.vertexCount
  // A hinged steel arm, flexible rubber strip and the sprung upper leaves.
  black.rail(8,t=>point(.421*t,.004+.128*t+.013*Math.sin(Math.PI*t),.026),.0097,rubber)
  black.rail(16,t=>point(lerp(inner,outer,t),offset,.009),.0084,rubber)
  black.rail(15,t=>point(lerp(inner+.018,outer-.018,t),offset,
    .016+.01*Math.sin(Math.PI*t)),.0045,alloy)
  black.pod(point(.418,offset,.024),[.037,.009,.012],0x232932,.53,8)
  return {first,count:black.vertexCount-first}
}

// Bake positions and normals for the small moving patch of the existing
// trim mesh. The blade follows the crown of the glass across its whole travel.
function motion(geometry:BufferGeometry,first:number,count:number,motor:Motor) {
  const {height,distance,x0,locate,axis}=motor
  const position=geometry.getAttribute('position') as BufferAttribute
  const normal=geometry.getAttribute('normal') as BufferAttribute
  const start=first*3,n=count*3
  // Dry runs only need the rest pose. Cache additional keys on the first
  // wet cycle and interpolate from then on.
  const poses=[new Float32Array(n*2)]
  const basis=new Matrix3(),m=new Matrix4(),dir=new Vector3()
  const rest=poses[0]
  for(let i=0;i<n;i++) {
    rest[i]=position.array[start+i]
    rest[n+i]=normal.array[start+i]
  }
  const lifts=new Float32Array(count)
  for(let i=0;i<n;i+=3)lifts[i/3]=height(rest[i],rest[i+1],rest[i+2])
  function key(k:number) {
    if(poses[k])return poses[k]
    const angle=k/keyframes*travel
    const c=Math.cos(angle),s=Math.sin(angle)
    basis.setFromMatrix4(m.makeRotationAxis(axis,-angle))
    const pose=new Float32Array(n*2)
    for(let i=0;i<n;i+=3){
      const u=x0-rest[i],v=distance(rest[i+1],rest[i+2])
      const p=locate(x0-c*u+s*v,s*u+c*v,lifts[i/3])
      pose[i]=p[0]
      pose[i+1]=p[1]
      pose[i+2]=p[2]
      dir.fromArray(rest,n+i).applyMatrix3(basis).toArray(pose,n+i)
    }
    poses[k]=pose
    return pose
  }
  let previous=0,warm=0
  function upload(attr:BufferAttribute){
    attr.clearUpdateRanges()
    attr.addUpdateRange(start,n)
    attr.needsUpdate=true
  }
  return (phase:number,preheat:boolean)=>{
    if(preheat&&warm<keyframes)key(++warm)
    if(previous===phase)return
    previous=phase
    const f=phase*keyframes,i=Math.min(keyframes-1,Math.floor(f)),t=f-i
    const a=key(i),b=key(i+1)
    for(let j=0;j<n;j++) {
      position.array[start+j]=lerp(a[j],b[j],t)
      normal.array[start+j]=lerp(a[n+j],b[n+j],t)
    }
    upload(position)
    upload(normal)
  }
}

function clearPath(glass:MeshPhysicalMaterial,{x0,shader:coordinate,size}:Motor) {
  const state=new Vector3(1,0,0)
  glass.customProgramCacheKey=()=>`Rear glass ${coordinate} ${size}`
  glass.onBeforeCompile=shader=>{
    shader.uniforms.hatchSector={value:state}
    shader.vertexShader='varying vec3 hatchPanel;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n hatchPanel=position;')
    shader.fragmentShader='varying vec3 hatchPanel;\nuniform vec3 hatchSector;\n'+shader.fragmentShader.replace(
      '#include <clearcoat_normal_fragment_maps>',`
      #include <clearcoat_normal_fragment_maps>
      if(hatchSector.z>.001&&hatchPanel.z>.83){
        vec2 p=vec2(${x0}-hatchPanel.x,${coordinate})/float(${size});
        float r=length(p);
        float d=p.y*hatchSector.x-p.x*hatchSector.y;
        float path=smoothstep(.232,.244,r)*(1.-smoothstep(.684,.698,r));
        path*=smoothstep(.126,.136,p.y)*(1.-smoothstep(.127,.137,d));
        clearcoatNormal=normalize(mix(clearcoatNormal,normal,.972*path*hatchSector.z));
      }
    `)
  }
  return state
}

export function hatchWiper(black:Batch,glass:MeshPhysicalMaterial,pane=aster) {
  const motor=mechanism(pane)
  const {first,count}=arm(black,motor)
  const state=clearPath(glass,motor)
  let blade:ReturnType<typeof motion>|undefined
  let previous=-1,cycle=-1,wiping=false
  return {
    bind(geometry:BufferGeometry) {
      blade=motion(geometry,first,count,motor)
    },
    set(wet:number,clock:number,covered:boolean) {
      const elapsed=clock-.84
      const number=Math.floor(elapsed/period),age=elapsed-number*period
      // Only begin out in the rain. A cycle already in progress finishes
      // across the tunnel threshold. Zero time parks the blade for the bay.
      if(number!==cycle||clock<previous||clock===0) {
        wiping=elapsed>=0&&wet>.85&&!covered
        cycle=number
      }
      previous=clock
      const t=wiping?age/stroke:0
      const forward=step(0,.493,t)
      const phase=forward*(1-step(.493,1,t))
      blade?.(phase,wet>.85&&clock>0&&!covered)
      const angle=travel*forward
      state.set(Math.cos(angle),Math.sin(angle),wiping?1-step(1.13,3.11,t):0)
    },
  }
}
