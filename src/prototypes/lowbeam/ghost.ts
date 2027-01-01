import * as T from 'three';
import { clamp } from './route.ts';
import type { Lap } from './tape.ts';
import type { Drive } from './drive.ts';

type Place=(root:T.Group,s:number,x:number,yaw:number,roll:number,pitch:number)=>void;
export function createGhost(scene:T.Scene,place:Place){
  const pose={s:0,x:0,yaw:0,roll:0,pitch:0};
  const alpha={value:0};
  // Dither the depth-writing silhouette instead of blending all the interior
  // surfaces through one another. A close ghost dissolves around the player.
  const material=new T.ShaderMaterial({
    uniforms:{alpha},side:T.DoubleSide,
    vertexShader:/* glsl */`
      varying vec3 sight;
      varying vec3 facing;
      void main(){
        vec4 local=vec4(position,1.);
        vec3 n=normal;
        #ifdef USE_INSTANCING
          local=instanceMatrix*local;
          mat3 m=mat3(instanceMatrix);
          n=m*(n/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2])));
        #endif
        vec4 eye=modelViewMatrix*local;
        sight=-eye.xyz;facing=normalMatrix*n;
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:/* glsl */`
      uniform float alpha;
      varying vec3 sight;
      varying vec3 facing;
      void main(){
        float rim=1.-abs(dot(normalize(sight),normalize(facing)));
        float p=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
        if(p>alpha*(.48+.42*rim))discard;
        float band=.83+.17*step(.45,fract(gl_FragCoord.y*.25));
        gl_FragColor=vec4(vec3(.14,.94,1.1)*(.36+1.65*pow(rim,2.))*band,1.);
      }`
  });
  let car:T.Group|undefined;
  function hide(){if(car)car.visible=false;}
  function refresh(){
    // Cloning an InstancedMesh copies its instance buffers. The underlying
    // geometry and textures still belong to the active car.
    car?.traverse(o=>{if(o instanceof T.InstancedMesh)o.dispose();});
    car?.removeFromParent();car=undefined;
  }
  function update(d:Drive,best:Lap|undefined,body:T.Group){
    hide();
    if(!best||(d.mode!=='time'&&!d.rally)||!best.at(d.time,pose))return;
    const gap=pose.s-d.s;
    if(gap< -3.25||gap>240)return;
    const clear=clamp((Math.hypot(gap,(d.x-pose.x)*2)-2.4)*.29);
    alpha.value=clear*clamp((gap+3.25)*.56)*clamp((240-gap)*.011);
    if(alpha.value<.01)return;
    if(!car){
      car=body.clone(true);car.name='Time trial • best lap';
      car.traverse(o=>{
        if(o instanceof T.Mesh){
          if((o.material.transparent&&!o.userData.ghostSolid)||!o.geometry.attributes.normal)o.visible=false;
          else o.material=material;
        } else if(o instanceof T.Sprite || o instanceof T.Points)o.visible=false;
      });
    }
    const host=body.parent??scene;
    if(car.parent!==host){
      host.add(car);
    }
    car.visible=true;place(car,pose.s,pose.x,pose.yaw,pose.roll,pose.pitch);
  }
  return {update,refresh,hide,dispose(){refresh();material.dispose();}};
}
