import * as T from 'three'
import {Frame,random,type V} from '../model.ts'
import {cards} from './fabric.ts'
import {berth} from './layout.ts'
import {output,type Weather} from './weather.ts'

// Continue the room's rain beyond the last few metres of the slab. The same
// soft cards carry a little steam away from the freighter and the tall stacks.
export function air(uniforms:Weather){
  const rng=random(4814)
  const data:number[]=[]
  function card(p:V,phase:number,radius:number,rate:number,rise:number){
    data.push(...p,phase,radius,rate,rise)
  }
  for(let i=0;i<436;i++){
    card([-3.21+rng()*18,6.01,18.218+9.8*rng()],rng(),.0051+.0056*rng(),.077+.073*rng(),0)
  }
  const funnel=new Frame().at(...berth).point(-9.502,4.944,-.948)
  for(let i=0;i<12;i++){
    card(funnel,i/12,.67,.217,2.38)
    card([-76,33.99,42.33],i/12,3.74,.101,13.78)
    card([-76,27.36,31.67],i/12,2.97,.119,10.21)
  }
  const {g,buffer}=cards(new Float32Array(data),7)
  g.setAttribute('origin',new T.InterleavedBufferAttribute(buffer,3,0))
  g.setAttribute('plume',new T.InterleavedBufferAttribute(buffer,4,3))
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,forceSinglePass:true,side:T.DoubleSide,uniforms,
    vertexShader:/* glsl */`
      uniform float seconds;
      attribute vec3 origin;
      attribute vec4 plume;
      varying vec2 local;
      varying vec3 ray;
      varying float density,seed,rise;
      void main(){
        vec3 p=origin;
        local=position.xy;
        seed=plume.x;
        rise=plume.w;
        vec4 view;
        if(rise>0.){
          float age=fract(seed+seconds*plume.z);
          float size=plume.y*(.26+age*1.49);
          vec3 wind=vec3(.33+age,.87,.18+age*.42);
          p+=wind*rise*age;
          p.z+=size*.27*sin(age*4.71+seed*68.12);
          view=viewMatrix*vec4(p,1.);
          view.xy+=local*size;
          density=smoothstep(.0,.14,age)*(1.-smoothstep(.28,1.,age));
        }else{
          float age=fract(seed+seconds*(.72+plume.z*2.41));
          p.x+=age*1.13-local.y*plume.z*.16;
          p.y+=local.y*plume.z-age*7.13;
          view=viewMatrix*vec4(p,1.);
          view.x+=local.x*plume.y;
          density=smoothstep(.41,2.27,length(view.xyz))*smoothstep(.0,.11,age)*(1.-smoothstep(.91,1.,age));
        }
        ray=view.xyz*mat3(viewMatrix);
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader:/* glsl */`
      varying vec2 local;
      varying vec3 ray;
      varying float density,seed,rise;
      uniform sampler2D field;
      void main(){
        float radius=dot(local,local);
        if(rise>0.){
          vec2 haze=texture2D(field,local*.026+seed).rg;
          float shape=1.-smoothstep(.04,.81,radius+.36*(haze.r-.5));
          gl_FragColor=vec4(vec3(.107,.127,.157),density*shape*(.018+.072*haze.g));
        }else{
          float shape=1.-smoothstep(.04,1.,radius);
          gl_FragColor=vec4(vec3(.19,.24,.31),density*shape*(.074+.069*seed));
        }
    `+output('ray'),
  })
  const mesh=new T.Mesh(g,material)
  mesh.name='Wind over water'
  mesh.frustumCulled=false
  mesh.renderOrder=-2
  return mesh
}
