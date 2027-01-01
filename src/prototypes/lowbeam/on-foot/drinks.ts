import * as T from 'three';
import type { Profile } from '../drive.ts';
import { clamp,smooth } from '../route.ts';
import type { Walker } from './path.ts';
import { calls } from './calls.ts';
import { packaging } from './labels.ts';
import { display,glove,shelf,tin } from './tin.ts';
import { dispenser } from '../workshop/locations.ts';
import { cutaway } from '../workshop/cutaway.ts';

// Rounded highlights from strip lights, a tungsten rim on the warm side of
// the room and a cool berth. Use an emissive rack in the vending display.
const vertexShader=/* glsl */`
attribute vec3 dye;
attribute vec2 finish;
varying vec3 ink,p,n,local;
varying vec2 st,part;
void main(){
  vec4 world=modelMatrix*vec4(position,1.);
  p=world.xyz;
  n=normalize(mat3(modelMatrix)*normal);
  local=position;
  ink=dye;
  part=finish; st=uv;
  gl_Position=projectionMatrix*viewMatrix*world;
}`;
const fragmentShader=cutaway+/* glsl */`
varying vec3 ink,p,n,local;
varying vec2 st,part;
uniform sampler2D art;
uniform float inspection;
float shaft(float x,float k){return exp2(-k*x*x);}
void main(){
  if(inspection>.5&&behindEye(p))discard;
  vec3 normal=normalize(n),eye=normalize(cameraPosition-p);
  vec3 ray=reflect(-eye,normal);
  float v=clamp(dot(eye,normal),0.,1.);
  float fresnel=pow(1.-v,4.);
  float berth=smoothstep(9.,12.,p.z);
  vec3 key=mix(vec3(1.,.86,.72),vec3(.61,.77,1.),berth);
  float top=normal.y*.5+.5;
  float wall=dot(normal,vec3(.37,.84,-.39))*.5+.5;
  vec3 rgb=ink;
  float spec=.14,power=14.;
  float illumination=.26+.48*top+.24*wall;
  float glow=max(part.y,1.-smoothstep(.57,3.7,length(cameraPosition-p)));
  if(part.x<1.5){
    rgb=texture2D(art,st).rgb;
    power=52.;
    spec=.267;
    illumination*=.68+.17*glow;
    illumination+=.24*part.y;
    // A soft contact where the near thumb curls around the can.
    float nearThumb=shaft(st.x-.572,82.)*shaft(fract(st.y*3.)-.238,47.);
    illumination*=1.-.49*glow*(1.-part.y)*nearThumb;
    key=mix(key,vec3(1.),glow*.87);
    float w=fract(st.y*3.);
    rgb*=.801+.21*smoothstep(.0,.06,min(w,1.-w));
  }else if(part.x<2.5){
    spec=.76;power=90.;illumination*=.59;
  }else if(part.x<4.5){
    vec3 t=local*2200.;
    float aa=max(length(fwidth(t.x)),length(fwidth(t.y)));
    float strand=sin(t.x*.72+t.z)+sin(t.y+t.x*.17);
    rgb*=1.+strand*.079*(1.-smoothstep(.15,4.,aa));
    spec=part.x<3.5?.026:.047;power=12.;
    illumination+=.15;
  }else{spec=.072;illumination*=.58;}
  float lights=shaft(ray.x+.29*ray.y,power*2.)*.73+shaft(ray.x-.82*ray.y,power)*.53;
  vec3 env=lights*vec3(.81,.95,1.)*smoothstep(-.28,.38,ray.y);
  env+=vec3(.92,.64,.34)*shaft(ray.x+.8,power*3.)*smoothstep(-.1,.25,ray.y);
  env+=vec3(.069,.09,.12)*(.26+top);
  env+=vec3(.12,.24,.27)*shaft(ray.y-.18,108.);
  vec3 shaded=rgb*key*illumination + spec*(.36+1.64*fresnel)*env;
  gl_FragColor=vec4(shaded,1.);
}`;
const shadowVS=/* glsl */`
varying vec2 coord;
void main(){coord=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
`;
const shadowFS=/* glsl */`
varying vec2 coord;
void main(){
 float core=1.-smoothstep(.31,.62,length(coord));
 float falloff=1.-smoothstep(0.,1.,length(coord-vec2(-.09,.11)));
 gl_FragColor=vec4(.001,.001,.001,.53*core+.39*falloff);
}`;
export function createDrinks(scene:T.Scene){
 const labels=packaging();
 const inspection={value:0};
 const surface=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:{art:{value:labels},inspection}});
 const dark=new T.ShaderMaterial({vertexShader:shadowVS,fragmentShader:shadowFS,transparent:true,depthWrite:false});
 const assembly=new T.Group();assembly.name='North Quay · Night orders';scene.add(assembly);
 const make=(g:T.BufferGeometry)=>{const m=new T.Mesh(g,surface);assembly.add(m);return m;};
 // The machine is permanent scenery. Hide only the delivery props on
 // entering orbit mode so a single printed display serves both cameras.
 const register=new T.Mesh(display(),surface);
 register.name='Bay 06 · Drinks display';
 register.position.set(dispenser.x,0,dispenser.z);register.rotation.y=dispenser.yaw;
 scene.add(register);
 const rest=make(shelf());
 const end=calls[2];
 rest.position.set(end.x+.08,end.y,end.z);
 const base=new T.PlaneGeometry(.148,.115).rotateX(-Math.PI/2);
 const supports=calls.map(({x,y,z})=>{
   const m=new T.Mesh(base,dark);assembly.add(m);m.position.set(x,y+.001,z);return m;
 });
 const containers=calls.map(({x,y,z,yaw,name},i)=>{
   const m=make(tin(i));m.position.set(x,y,z);m.rotation.y=yaw;m.name=name+' · '+calls[i].drink;return m;
 });
 const hand=new T.Group();
 const fingers=new T.Mesh(glove(),surface);fingers.layers.set(4);hand.add(fingers);
 const taking=new T.Mesh(containers[0].geometry,surface);taking.layers.set(4);hand.add(taking);
 assembly.add(hand);
 const start=new T.Vector3(),turn=new T.Quaternion(),closed=new T.Quaternion(),tilt=new T.Euler();
 const placement=new T.Vector3(),tip=new T.Quaternion(),local=new T.Vector3();
 let pending=-1,passed=0,initial=true,held=-1,progress=1;
 function update(dt:number,camera:T.PerspectiveCamera,p:Profile,walk?:Walker,motion=1){
   assembly.visible=true;
   inspection.value=0;
   const delay=motion>0;
   if(initial||!walk||!delay){progress=1;held=p.carry;passed=p.rounds;pending=-1;initial=false;}
   if(held!==p.carry){
     if(held>=0&&(p.rounds&1<<held)){
       pending=held;
       start.copy(hand.position);
       turn.copy(hand.quaternion);
     }
     progress=0;held=p.carry;
   }
   progress=Math.min(1,progress+dt*2.68);
   const ease=smooth(progress);
   if(progress>=1){pending=-1;passed=p.rounds;}
   for(let i=0;i<calls.length;i++){
     const m=containers[i];
     m.visible=!!(p.rounds&1<<i);
     supports[i].visible=!!(passed&1<<i);
     if(!m.visible)continue;
     const c=calls[i];
     m.position.set(c.x,c.y,c.z);m.rotation.set(0,c.yaw,0);m.scale.setScalar(1);
     if(pending===i){
       m.position.lerpVectors(start,placement.copy(m.position),ease);
       m.position.y+=.126*Math.sin(progress*Math.PI);
       m.quaternion.slerpQuaternions(turn,tip.copy(m.quaternion),ease);
       m.scale.setScalar(.48+.52*ease);
     }
   }
   hand.visible=!!walk&&held>=0;
   if(!hand.visible||!walk)return;
   camera.layers.enable(4);
   taking.geometry=containers[held].geometry;
   const d=.409,tan=Math.tan(T.MathUtils.degToRad(camera.fov)*.5);
   const edge=tan*d,width=edge*camera.aspect;
   const small=clamp((1.07-camera.aspect)*2.2);
   const energy=clamp(walk.speed/3)*motion;
   const step=walk.stride*Math.PI;
   const x=Math.min(.266,width*(.626-.186*small))+.01*energy*Math.sin(step);
   const y=-edge*(.891-.206*small)-.213*(1-ease)+.008*energy*Math.cos(step*2);
   // Optical scale keeps the near arm in front of a close workbench.
   local.set(x,y,-d).multiplyScalar(.48);
   hand.position.copy(local).applyQuaternion(camera.quaternion).add(camera.position);
   tilt.set(.079-.05*small,-Math.atan2(x,d)-.021+.037*energy*Math.sin(step),.112+.029*energy*Math.sin(step+.8)-.18*(1-ease),'YXZ');
   hand.quaternion.copy(camera.quaternion).multiply(closed.setFromEuler(tilt));
   hand.scale.setScalar(.48);
 }
 function hide(){assembly.visible=false;inspection.value=1;}
 function dispose(){
   assembly.removeFromParent();
   register.removeFromParent();
   for(const m of [register,rest,fingers,...containers])m.geometry.dispose();
   surface.dispose();dark.dispose();labels.dispose();base.dispose();
 }
 return {update,hide,dispose};
}
