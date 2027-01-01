import * as T from 'three'
import { Block } from '../../harbour/geometry.ts'
import { dye, output, SHED, type RGB, type V } from '../../harbour/surfaces.ts'
import { arc, sodium } from '../../harbour/water.ts'
import { MILL, SHIOJI, sign } from '../../harbour/signs.ts'
import { yard } from './shore.ts'
import type { Blocks } from './blocks.ts'
import { bayFloor, loadingBay } from './loading.ts'

const coal: RGB=[.011,.016,.021]
const iron: RGB=[.059,.066,.069]
const cream: RGB=[.159,.139,.105]
const oxide: RGB=[.139,.042,.015]

const mineral: RGB=[.105,.114,.128]
const hopper: RGB=[.18,.136,.074]
const windows=(cols:number,rows:number)=>({style:SHED,u:2,v:1,cols,rows,gain:.92})

// Broad cement silos receive material through distribution pipes from
// the upper gallery. The dust collectors and the stair stand clear of it.
export function cement(b:Block,city:Blocks,x:number,z:number) {
  const head=x+53
  for (let i=0;i<3;i++) {
    const u=x-57+i*35,h=yard+41+i*8
    b.cylinder(u,yard,z,14.7,h-yard,mineral,20)
    b.cylinder(u,h-.78,z,14.94,.88,coal,20)
    b.cylinder(u,h-4,z,14.79,1.4,oxide,20)
    b.cylinder(u,h,z,3.38,5.63,iron,12)
    for(const k of [-1,1]){
      const v=z+k*6.7
      b.cylinder(u,h,v,2.36,3.3,cream,10)
      b.cylinder(u,h+3.3,v,2.49,.37,iron,10)
      b.beam([u,h+5.21,z+1.3*k],[head,yard+74,z+k*3],1.24,k>0?oxide:iron,1.11,1,true)
      b.box(u+6,yard,z+k*13.61,.91,h-yard,.66,iron)
      city.lamp([u,h-.7,z+k*15],sodium,3.13,6.3)
    }
  }
  b.box(head,yard,z,24,18,32,iron,windows(4,3))
  for(let i=0;i<6;i++){
    const y=yard+18+i*9
    b.box(head,y,z,25,.83,31,iron,undefined,true)
    for (const k of [-1,1]) {
      const v=z+k*14
      b.cylinder(head+5,y+.75,z+6*k,4.2,8.25,oxide,10)
      b.beam([head+(i%2?11:-11),y,v],[head+(i%2?-11:11),y+9,v],.88,cream)
      b.box(head-11,y,v,1.26,9,1.31,iron)
      b.box(head+11,y,v,1.26,9,1.31,iron)
    }
  }
  b.box(head,yard+72,z,27,11,32,cream,windows(5,2),true)
  b.box(head,yard+83,z,28,.87,33,iron)
  sign(b,head+13.66,yard+73,z,0,-14,7.31,MILL,1.34)
  for(const k of [-1,1]){
    const v=z+8*k,top=yard+98+3*k
    b.cylinder(head, yard+83.87,v,3.21,top-yard-83.87,iron,12,1.96)
    b.cylinder(head,top-1.5,v,2.16,1.51,oxide,12)
    city.beacon(head,top+.39,v,3.46)
  }
}

// One continuous lorry lane between the pairs of stanchions. The far side
// of the cone screens the back of the lane from the lamp on its front lip.
function hopperLane(b:Block,x:number,z:number,lamp:V,end:number) {
  const deck=yard+.13, height=lamp[1]-deck,offset=lamp[2]-z
  const p=(u:number,v:number,y=deck):V=>[x+u,y,z+v]
  const concrete={style:-2,u:0,v:0,cols:0,rows:0,gain:0}
  const across=[-9,-7.4,-6.6,-5.4,-4.5,0,4.5,5.4,6.6,7.4,9]
  const along=[-9,-6.5,-5.5,-3.7,1,4,5.5,6.5,8,11]
  for(let i=1;i<across.length;i++){
    const l=across[i-1],r=across[i],u=Math.abs(l+r)*.5
    function intensity(v:number) {
      const d2=height*height+u*u+(v-offset)**2
      const contact=Math.max(0,1-Math.abs(6-u)*.78)*Math.max(0,1.53-Math.abs(6-Math.abs(v)))
      const open=Math.max(.16,Math.min(1,(v+6.5+u*.38)*.25))
      return (.014+.062*open*(height*height/d2)**2)*(1-.77*contact)
    }
    for(let j=1;j<along.length;j++){
      const a=along[j-1],c=along[j],light=intensity(c)
      b.face(p(r,a),p(l,a),p(l,c),p(r,c),dye(arc,light),concrete,intensity(a)/light)
    }
  }
  for(const k of [-1,1]) {
    const v=k>0?11:-9
    b.face(p(-9*k,v,yard),p(9*k,v,yard),p(9*k,v),p(-9*k,v),coal)
  }
  if(end) {
    const l=9*end,a=end>0?11:-9,c=2-a
    b.face(p(l,a,yard),p(l,c,yard),p(l,c),p(l,a),coal)
  }
}

// A roof conveyor feeds the covered store. The open end of each hopper
// is above the loading lane, with four legs carrying the weight past it.
export function basin(b:Block,city:Blocks,x:number,z:number) {
  const u=x-27,y=yard+21
  b.box(u,yard,z,94,21,42,mineral,windows(16,4))
  for(const k of [-1,1]){
    const a=u-47*k,c=u+47*k,v=z+21*k
    b.face([a,y,v],[c,y,v],[c,y+11,z],[a,y+11,z],iron)
    b.face([c,y,v],[c,y,z-k*21],[c,y+11,z],[c,y+11,z],mineral)
    b.box(u,y-.71,v,94,.78,1.23,coal)
    // The two outer guides overhang the 94 m wall by 44 cm.
    for(const end of [-1,1])b.box(u+end*47.18,yard,v-k*.17,.54,6.16,.5,iron)
    for(let i=0;i<7;i++){
      const r=u-42+i*14,power=i%2===0?2.81:0
      const lamp:V=[r,yard+5.86,v+k*2.79]
      loadingBay(b,yard,v,k,10.9,6.16,lamp,sodium,power)
      bayFloor(b,yard,v,k,lamp,sodium,power)
      b.box(r,yard+6.16,v+k*1.37,13.5,.63,3.36,iron,undefined,true)
      b.beam([r,y,v],[r,y+11,z],.43,cream)
      if (power)city.lamp(lamp,sodium,power,5.71)
    }
  }
  b.box(u,y+8,z,94,6.41,11,iron,windows(16,1))
  b.box(u,y+14.4,z,95,.66,12,cream)
  for(const i of [0,1,2]) {
    const m=x+32+i*18
    const lamp:V=[m,yard+14,z+7.13]
    hopperLane(b,m,z,lamp,i-1)
    for (const k of [-6,6]) for(const s of [-6,6]) {
      b.box(m+k,yard+.13,z+s,1.24,.24,1.31,coal)
      const paint=s>0?iron:dye(iron,.59)
      b.beam([m+k,yard+.37,z+s],[m+k,yard+17,z+s],.78,paint,.81,.32,true)
      b.beam([m+k,yard+6,z+s],[m,yard+16,z+s],.58,paint,.58,.45)
    }
    b.cylinder(m,yard+7,z,1.42,9,hopper,14,8.31)
    b.cylinder(m,yard+16,z,8.31,26,hopper,14)
    for(const r of [16,29,41])b.cylinder(m,yard+r,z,8.57,.66,iron,14)
    b.cylinder(m,yard+42,z,8.31,4,iron,14,1.59)
    b.box(m,yard+46,z,3,.98,3,coal)
    // A short hood sits against the sloping bin below the stiffening ring.
    b.box(m,lamp[1]+.09,lamp[2]-.14,1.31,.32,.82,iron,undefined,true)
    b.box(m,lamp[1]+.01,lamp[2],1.03,.08,.41,dye(arc,.72),undefined,true)
    city.lamp(lamp,arc,3.01,5.12)
  }
  b.box(x+50,yard+46.94,z,51,2.04,6,oxide,undefined,true)
  b.box(x+75,yard,z,7.84,51,9,iron)
  b.beam([x+8,y+15,z],[x+25,yard+47.91,z],2.6,iron,4.83,1,true)
  city.beacon(x+75,yard+51.4,z,2.71)
}

// Grain elevator with a projecting transfer gallery. Each bay is tied to a
// pair of silos with a hopper, two belt rollers and an outboard catwalk.
export function elevator(b: Block,city: Blocks,x: number,z: number) {
  const heat=x<0
  if (heat) {
    // The western mill has a lean concrete bin bank under a closed
    // gallery. The service tower receives the elevated belt.
    const u=x-16
    for(let i=0;i<8;i++){
      const m=u+(i-3.5)*14
      for (const s of [-1,1]){
        const v=z+s*7.1
        b.cylinder(m,yard,v,6.97,51,cream,14)
        b.cylinder(m,yard+50.42,v,7.08,.73,iron,14)
        b.box(m,yard+51.14,v,2.3,2.17,2.31,iron)
        b.beam([m,yard+53.01,v],[m,yard+54.72,z],.96,iron)
        b.box(m,yard,z+s*14.04,.34,51,.32,iron)
        city.lamp([m,yard+49,z+s*14.47],sodium,2.41,4.68)
      }
    }
    b.box(u,yard+51,z,113,6.54,11,mineral,windows(21,1),true)
    b.box(u,yard+57.53,z,114,.7,12,iron)
    const end=x+54
    b.box(end,yard,z,29,76,41,mineral,windows(6,12))
    b.box(end,yard+76,z,30,.66,42,iron)
    b.box(end,yard+76.66,z,21,6.14,18,cream,windows(3,1))
    for (const k of [-1,1]){
      const v=z+k*21
      b.box(end-8,yard,v,3.65,77,2.11,iron)
      b.box(end+6,yard,v,1.11,77,2.11,iron)
      b.box(u,yard+14,z+k*15,118,2.81,2.56,iron,undefined,true)
      for(let j=-3;j<=3;j++)b.box(u+j*15,yard,z+k*15,1.1,14,1.43,iron)
    }
    sign(b,end+14.69,yard+54,z,0,-18,9,MILL,1.26)
    city.beacon(end,yard+83.2,z,1.91)
    return
  }
  const shell:RGB=[.121,.148,.162]
  const tint=arc
  for (let i=0;i<5;i++) {
    const m=x+14-i*20
    for (const dir of [-1,1]) {
      const n=z+dir*10
      b.cylinder(m,yard,n,8.3,7,iron,12,9.61)
      b.cylinder(m,yard+7,n,9.61,36,shell,12)
      b.cylinder(m,yard+43,n,9.61,3.4,iron,12,2.6)
      for(const j of [13,21,29,36])b.cylinder(m,yard+j,n,9.7,.34,iron,12)
      b.cylinder(m,yard+42.62,n,9.94,.58,coal,12)
      b.beam([m,42,n],[m,49,z],1.12,coal)
      b.box(m,yard+8,n+dir*9.61,.83,35,.82,iron)
      city.lamp([m,39.31,n+dir*9.76],tint,2.63,5.91)
    }
  }
  const end=x+49
  b.box(end,yard,z,25,61,40,iron,{style:SHED,u:5,v:2,cols:4,rows:10,gain:1.12})
  b.box(end,yard+61,z,27,.78,41,coal,undefined,true)
  b.box(end,yard+61.8,z,12,9,17,iron)
  b.box(end,yard+70.8,z,13,.51,18,cream)
  b.box(end+3,yard+71.3,z,.67,16,.69,iron)
  city.beacon(end+3,yard+87.61,z,1.6)
  sign(b,end+12.63,33,z,0,-17,8.5,SHIOJI,1.37)
  const y=46.5
  for(const s of [-1,1]) {
    b.box(x-16,y,z+s*4,122,1.57,.79,oxide,undefined,true)
    b.box(x-16,y+6,z+s*4,122,1.57,.79,iron,undefined,true)
    b.box(x-16,y+4.78,z+s*2.71,122,.67,.69,cream,undefined,true)
    for (let i=0;i<13;i++) {
      const p=(u:number,h:number):V=>[x-77+i*9+u,y+h,z+s*4]
      b.beam(p(0,1.44),p(0,6.1),.56,iron)
      b.beam(p(0,i%2?6:1.51),p(9,i%2?1.51:6),.53,oxide)
      if(i%3===0) city.lamp(p(0,5.72),tint,2.23,4.3)
    }
  }
  b.box(x-16,y,z,122,.64,10.2,coal,undefined,true)
  b.box(x-16,y+7.49,z,122,.73,9.41,cream,undefined,true)
  b.box(x-71,yard,z,6.5,48,7.1,iron)
}

// A soft ribbon rises from each mouth of the original furnace stacks.
// Flow is measured from the rim, so freezing the simulation also freezes
// every eddy. Both eyes see the same wind direction and world-space drift.
export function vapour(grain: T.Texture) {
  const data:number[]=[],indices:number[]=[]
  for (const [x,z,h] of [[-1048,-1257,120],[-1019,-1257,95]]) {
    for (let i=0;i<=16;i++) {
      const start=data.length/3,t=i/16
      data.push(x,yard+h+1.18+t*76,z,x,yard+h+1.18+t*76,z)
      if (i) indices.push(start-2,start-1,start,start,start-1,start+1)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(data,3))
  g.setIndex(indices)
  g.boundingSphere=new T.Sphere(new T.Vector3(-1060,140,-1257),144)
  const material=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    uniforms:{clock:{value:0},grain:{value:grain}},
    vertexShader:/* glsl */`
      uniform float clock;
      varying vec2 st;
      varying float mist,phase;
      void main(){
        float u=float(gl_VertexID%2)*2.-1.;
        float t=float((gl_VertexID/2)%17)/16.;
        vec3 p=position;
        phase=position.x*.069;
        vec2 delta=cameraPosition.xz-p.xz;
        vec2 side=vec2(delta.y,-delta.x)/max(.001,length(delta));
        p.xz+=vec2(-57.,17.)*t*t+side*u*(4.5+t*38.);
        p.xz+=t*vec2(5.3,2.3)*sin(phase+clock*.48-t*7.);
        vec3 eye=cameraPosition-p;
        mist=exp(-.000003*dot(eye,eye));
        st=vec2(u,t);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:/* glsl */`
      uniform sampler2D grain;
      uniform float clock;
      varying vec2 st;
      varying float mist,phase;
      void main(){
        vec2 p=vec2(st.x*.21+phase,st.y*.62-clock*.045);
        float drift=texture2D(grain,p).g-.48;
        float fine=texture2D(grain,p*2.8+clock*.009).g;
        float a=st.x+drift*.43;
        float opacity=(.48+drift+fine*.54)*(1.-smoothstep(.09,.97,st.y))*exp(-5.*a*a);
        vec3 light=mix(vec3(.071,.042,.023),vec3(.028,.038,.054),smoothstep(.0,.29,st.y));
        gl_FragColor=vec4(light*opacity*mist,1.);
        ${output}
      }`,
  })
  const mesh=new T.Mesh(g,material)
  mesh.name='Furnace steam'
  return mesh
}
