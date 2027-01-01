import * as T from 'three'
import { Block } from '../../harbour/geometry.ts'
import { output, SHED, type RGB, type V } from '../../harbour/surfaces.ts'
import { arc, sodium } from '../../harbour/water.ts'
import { MILL, SHIOJI, sign } from '../../harbour/signs.ts'
import { yard } from './shore.ts'
import type { Blocks } from './blocks.ts'

const coal: RGB=[.011,.016,.021]
const iron: RGB=[.059,.066,.069]
const cream: RGB=[.159,.139,.105]
const oxide: RGB=[.139,.042,.015]

// Grain elevator with a projecting transfer gallery. Each bay is tied to a
// pair of silos with a hopper, two belt rollers and an outboard catwalk.
export function elevator(b: Block,city: Blocks,x: number,z: number) {
  const heat=x<0
  const shell:RGB=heat?cream:[.121,.148,.162]
  const tint=heat?sodium:arc
  for (let i=0;i<5;i++) {
    const m=x+14-i*20
    for (const dir of [-1,1]) {
      const n=z+dir*10
      b.cylinder(m,yard,n,8.3,7,iron,12,9.61)
      b.cylinder(m,yard+7,n,9.61,36,shell,12)
      b.cylinder(m,yard+43,n,9.61,3.4,iron,12,2.6)
      b.cylinder(m,yard+35,n,9.81,1.52,heat?oxide:coal,12)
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
  sign(b,end+12.63,33,z,0,-17,8.5,heat?MILL:SHIOJI,1.37)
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
