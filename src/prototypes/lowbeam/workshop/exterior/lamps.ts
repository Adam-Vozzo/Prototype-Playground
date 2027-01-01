import * as T from 'three'
import {cards} from './fabric.ts'
import {motionShader,type Lamp} from './layout.ts'
import {output,waves,type Weather} from './weather.ts'

// The quads for the cores and the smaller selection of water streaks refer
// to the actual light positions. No render target or screen-space tracking.
function quads(lamps:Lamp[]){
  const data=new Float32Array(lamps.length*11)
  const rgb=new T.Color()
  let i=0
  for(const {point,colour,energy,radius,trail,phase,motion} of lamps){
    data.set(point,i)
    rgb.setHex(colour).multiplyScalar(energy).toArray(data,i+3)
    data.set([radius,trail,phase,...motion],i+6)
    i+=11
  }
  const {g,buffer}=cards(data,11)
  g.setAttribute('source',new T.InterleavedBufferAttribute(buffer,3,0))
  g.setAttribute('tint',new T.InterleavedBufferAttribute(buffer,3,3))
  g.setAttribute('optics',new T.InterleavedBufferAttribute(buffer,3,6))
  g.setAttribute('motion',new T.InterleavedBufferAttribute(buffer,2,9))
  return g
}

const additive={
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
}
const lights=motionShader+/* glsl */`
  attribute vec3 source,tint,optics;
  varying vec3 flux;
  vec3 colour(vec3 p){
    float d=length(p-cameraPosition);
    float intensity=1.-smoothstep(122.,174.,d);
    if(optics.z>0.)intensity*=.11+.89*smoothstep(.31,.86,sin(3.29*seconds+optics.z));
    return tint*intensity;
  }
`

export function glows(lamps:Lamp[],weather:Weather){
  const height={value:640}
  const viewport=new T.Vector4()
  const material=new T.ShaderMaterial({
    ...additive,uniforms:{...weather,height},
    vertexShader:lights+/* glsl */`
      uniform float height;
      varying vec2 uvLamp;
      varying vec3 ray;
      varying float motionBlur;
      void main(){
        vec3 p=place(source);
        vec4 eye=viewMatrix*vec4(p,1.);
        flux=colour(p);
        uvLamp=position.xy;
        float pixel=max(.0,-eye.z)/(height*projectionMatrix[1][1]);
        float r=max(optics.x,pixel*16.);
        flux*=min(1.,.4+.6*optics.x/r);
        motionBlur=0.;
        if(motion.y!=0.){
          // Project the road tangent into this view. Trails shorten as
          // traffic turns toward the lens and follow a rolled photo camera.
          vec3 axis=vec3(1.,-.028*sin((p.x-5.)*.02)-.00082*p.x,.45-.006*p.x);
          vec3 dir=mat3(viewMatrix)*axis*sign(motion.y);
          vec2 path=dir.xy+eye.xy*(dir.z/max(.01,-eye.z));
          float span=length(path);
          vec2 along=span>.0001?path/span:vec2(1.,0.);
          motionBlur=min(1.,span);
          vec2 spread=uvLamp*vec2(1.+1.94*motionBlur,1.)*1.11;
          eye.xy+=mat2(along,vec2(-along.y,along.x))*spread*r;
        }else eye.xy+=uvLamp*r;
        eye.z+=min(.22,optics.x*.12);
        ray=eye.xyz*mat3(viewMatrix);
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:/* glsl */`
      varying vec3 flux,ray;
      varying vec2 uvLamp;
      varying float motionBlur;
      void main(){
        float r=dot(uvLamp,uvLamp);
        float shape=exp(-r*277.)+.109*exp(-r*49.)+.021*exp(-r*6.);
        shape+=.02*exp(-r*4.-uvLamp.y*uvLamp.y*310.);
        vec2 tail=uvLamp+vec2(.106,0.);
        shape+=motionBlur*.128*exp(-tail.x*tail.x*29.-tail.y*tail.y*251.);
        gl_FragColor=vec4(flux*shape,1.);
    `+output('ray'),
  })
  const mesh=new T.Mesh(quads(lamps),material)
  mesh.name='Road and harbour lamps'
  mesh.frustumCulled=false
  mesh.onBeforeRender=renderer=>{height.value=renderer.getCurrentViewport(viewport).w}
  mesh.renderOrder=-3
  return mesh
}

export function glints(lamps:Lamp[],uniforms:Weather){
  const material=new T.ShaderMaterial({
    ...additive,uniforms,
    vertexShader:lights+/* glsl */`
      varying vec3 point;
      varying vec2 along;
      void main(){
        vec3 p=place(source);
        vec2 ray=p.xz-cameraPosition.xz;
        float d=max(.1,length(ray));
        float eye=max(.01,cameraPosition.y+1.17);
        float hit=eye/(eye+max(.05,p.y+1.17));
        along=position.xy;
        float t=hit+along.y*(along.y<0.?.73*hit:min(.92*(1.-hit),.19+hit*.42));
        float width=clamp(.021*d+.26*optics.x,.39,2.78);
        vec2 q=cameraPosition.xz+ray*t+vec2(-ray.y,ray.x)/d*(along.x*width);
        point=vec3(q.x,-1.154,q.y);
        flux=colour(p)*optics.y*(motion.y==0.?.57:.13);
        gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
        if(cameraPosition.y<0.)gl_Position=vec4(2.,2.,2.,1.);
      }`,
    fragmentShader:waves+/* glsl */`
      varying vec3 flux;
      varying vec2 along;
      void main(){
        vec2 w=chop(point.xz);
        float far=min(1.,length(fwidth(point.xz))*.9);
        if(point.z<20.)discard;
        float x=along.x+1.14*w.x+.48*w.y;
        float strength=exp(-x*x*16.-along.y*along.y*3.57);
        float mask=smoothstep(-.064,.288-far*.143,w.y+.39*w.x);
        float edge=max(abs(along.x),abs(along.y));
        gl_FragColor=vec4(flux*strength*(.026+mask*mask+far*.167)*(1.-smoothstep(.71,1.,edge)),1.);
    `+output('point-cameraPosition'),
  })
  const mesh=new T.Mesh(quads(lamps.filter(l=>l.trail>0)),material)
  mesh.name='Tide streaks'
  mesh.frustumCulled=false
  mesh.renderOrder=-4
  return mesh
}
