import * as T from 'three'
import { random, type Source, type V } from './model.ts'
import { cutaway } from './cutaway.ts'

// Suspend a faint, tapering sheet of light below each overhead fixture.
// Its apparent width follows the projected tube, including the end-on view.
// Dust and rain use the same batch, with phase and drift evaluated on the GPU.
const vertexShader=cutaway+/* glsl */`
attribute vec3 tint;
attribute vec4 detail;
uniform float seconds,capture;
varying vec3 light;
varying vec2 local;
varying float kind;
void main(){
  vec3 p=position;
  vec3 right=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
  if(position.y>3.09&&abs(position.x)<9.9&&abs(position.z)<9.9)p.y+=headroom();
  float distanceToEye=length(cameraPosition-p);
  float phase=detail.w;
  kind=detail.x;
  local=uv;
  light=tint;
  if(kind<.5){
    float t=uv.y;
    float width=.23+abs(dot(right.xz,detail.yz))*.89;
    p.xz+=right.xz*uv.x*(width+t*phase*.38);
    p.y-=phase*t;
    light*=smoothstep(2.,5.6,distanceToEye);
    light*=1.-.62*smoothstep(.18,.72,abs(cameraPosition.y-position.y)/max(.1,distanceToEye));
  }else if(kind<1.5){
    float age=fract(phase+seconds*(.018+.011*detail.z));
    p.x+=.14*sin(phase*67.+.39*seconds)+.21*age;
    p.z+=.16*cos(phase*31.+.49*seconds);
    p.y-=age*detail.y;
    p+=right*uv.x*detail.z;
    p.y+=uv.y*detail.z;
    light*=smoothstep(0.,.19,age)*(1.-smoothstep(.36,.98,age));
    light*=.6+.4*cos(seconds*.71+phase*79.);
    light*=smoothstep(1.4,3.8,distanceToEye);
  }else {
    float age=fract(phase+seconds*(1.14+detail.z*4.5));
    p.x+=age*.734;
    p.y+=uv.y*detail.z-age*4.52;
    p+=right*uv.x*detail.y;
    p.x-=uv.y*detail.z*.162;
    light*=smoothstep(0.,.1,age)*(1.-smoothstep(.894,1.,age));
  }
  if(capture>.5 || behindEye(position))light=vec3(0.);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`

const fragmentShader=/* glsl */`
varying vec3 light;
varying vec2 local;
varying float kind;
void main(){
  float shape;
  if(kind<.5){
    float x=abs(local.x),t=local.y;
    shape=(1.-smoothstep(.06,1.,x))*smoothstep(0.,.106,t);
    shape*=(1.-smoothstep(.136,1.,t))/(1.+2.9*t);
  }else {
    float r2=dot(local,local);
    shape=1.-smoothstep(.04,1.,r2);
  }
  gl_FragColor=vec4(light*shape,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

export function scatter(lights:Source[],seconds:T.IUniform<number>,capture:T.IUniform<number>) {
  const data:number[]=[],indices:number[]=[]
  const rng=random(3196)
  const colour=new T.Color()
  const quad=(point:V,tint:number,power:number,kind:number,u:number,v:number,phase:number)=>{
    const n=data.length/12
    colour.setHex(tint).multiplyScalar(power)
    const edge=kind? -1:0
    for(const x of [-1,1])for(const y of [edge,1])
      data.push(...point,x,y,colour.r,colour.g,colour.b,kind,u,v,phase)
    indices.push(n,n+1,n+2,n+1,n+3,n+2)
  }
  for(const lamp of lights){
    const {pos:[x,y,z],u,direction,tint,intensity}=lamp
    if(direction[1]>-.75||y<1.91||intensity<4)continue
    const depth=Math.min(y-.24,3.3)
    const power=Math.min(.033,.00107*intensity)
    quad([x,y+.035,z],tint,power,0,u[0],u[2],depth)
    if(Math.abs(x)>9.6||Math.abs(z)>10)continue
    for(let i=0;i<14;i++) {
      const t=rng()*2-1
      quad([x+u[0]*t+rng()-.5,y-.059,z+u[2]*t+rng()-.5],tint,.061+rng()*.129,
        1,depth*.84,.005+rng()*.008,rng())
    }
  }
  // Wind off the basin, confined to the far side of the open roller door.
  for(let i=0;i<413;i++) {
    const x=1.62+rng()*8.71,z=10.42+rng()*7.8
    const tungsten=Math.hypot(x-6.91,z-12.84)
    const power=(.021+rng()*.041)*(1+.57*Math.max(0,2.99-tungsten))
    quad([x,4.526,z],tungsten<2.9?0xffc086:0xcce3ff,power,2,.005+rng()*.006,.064+rng()*.074,rng())
  }
  const g=new T.BufferGeometry()
  const array=new T.InterleavedBuffer(new Float32Array(data),12)
  g.setAttribute('position',new T.InterleavedBufferAttribute(array,3,0))
  g.setAttribute('uv',new T.InterleavedBufferAttribute(array,2,3))
  g.setAttribute('tint',new T.InterleavedBufferAttribute(array,3,5))
  g.setAttribute('detail',new T.InterleavedBufferAttribute(array,4,8))
  g.setIndex(indices)
  const mat=new T.ShaderMaterial({
    vertexShader,fragmentShader,uniforms:{seconds,capture},
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  })
  const mesh=new T.Mesh(g,mat)
  mesh.name='Workshop air'
  mesh.frustumCulled=false
  mesh.matrixAutoUpdate=false
  mesh.renderOrder=-2
  return mesh
}
