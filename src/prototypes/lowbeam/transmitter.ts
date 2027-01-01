import * as T from 'three';
import {MeshWriter} from './roadworks.ts';
import {LANE,route} from './route.ts';
import type {Drive} from './drive.ts';
import type {Broadcast} from './relay.ts';

// A removable bank of induction loops and arrow boards. One static mesh
// per stop, including supports, housings and the individual LED displays.
// Only build these when there is a broadcast on this stretch of road.
const vs=/* glsl */`
attribute vec3 street;
attribute vec4 coat;
varying vec3 loc;
varying vec4 color;
varying float distanceToEye;
void main(){
 loc=street;
 color=coat;
 distanceToEye=distance(position,cameraPosition);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}
`;
const fs=/* glsl */`
varying vec3 loc;
varying vec4 color;
varying float distanceToEye;
uniform float clock;
uniform float motion;
uniform float fast;
uniform float lane;
uniform vec3 fog;
float band(float size,float x,float w){
 return 1.-smoothstep(size-w,size+w,abs(x));
}
void main(){
 float where=loc.x;
 float t=color.w;
 float d=distanceToEye;
 float tick=.5+.5*sin(clock*6.28)*motion;
 vec3 hue=mix(vec3(.075,1.,.64),vec3(1.,.38,.04),fast);
 vec3 c=color.rgb;
 if(t<.5){
   float rim=abs(fract((loc.x+.014)*4.)-.5);
   c*=.085+.102*band(.1,rim,.025)+.32*exp(-abs(loc.x-lane));
 }else if(t<1.5){
   c*=hue*(.61+tick*.42);
 }else{
   // Direction arrows are arrays of lensed LEDs. Integrate the pattern to
   // a solid shape where a single light is smaller than a screen pixel.
   vec2 point=vec2(where-3.65*floor(where/3.65+.5),loc.y-5.464);
   vec2 grid=point*vec2(36.,33.);
   vec2 pos=mix((floor(grid)+.5)/vec2(36.,33.),point,smoothstep(16.,49.,d));
   vec2 p=vec2(abs(pos.x),pos.y);
   float lens=length(fract(grid)-.5);
   float fill=mix(1.-smoothstep(.30,.5,lens),.66,smoothstep(12.,32.,d));
   float width=.014+min(.042,d*.00075);
   float activeLane=1.-step(1.69,abs(where-lane));
   float vee=band(.104,p.y+.31-p.x*.69,width)*band(.71,p.x,width);
   float stem=band(.139,p.x,width)*band(.232,p.y-.094,width);
   float wing=band(.055,p.y+.225-(p.x-.61)*.645,width)*band(.254,p.x-.997,width);
   float arrow=max(max(vee,stem),wing*(.65+.35*tick));
   float bar=band(.036,p.y,width)*band(.415,p.x,width);
   float end=band(.02,p.y+.41,width)*band(1.26,p.x,width);
   vec3 target=hue*(arrow*(3.59+tick*.74)+.68*end);
   vec3 closed=vec3(.39,.26,.12)*bar+vec3(.04,.073,.06)*end;
   c=vec3(.006,.010,.013)*(.51+fill)+mix(closed,target,activeLane)*fill;
 }
 float a=smoothstep(128.,408.,d);
 gl_FragColor=vec4(mix(c,fog,a),1.);
}
`;

export function createTransmitters(scene:T.Scene){
 const fog=(scene.fog as T.FogExp2).color;
 let show:Broadcast|undefined;
 const units:T.Mesh<T.BufferGeometry,T.ShaderMaterial>[]=[];
 const group=new T.Group();
 group.name='Q6 radio · mobile aerials';scene.add(group);
 const clear=()=>{
    for(const u of units){u.geometry.dispose();u.material.dispose();}
    units.length=0;group.clear();show=undefined;
 };
 function build(program:Broadcast){
   clear();show=program;
   for(const [i,gate] of program.gates.entries()){
     const g=new MeshWriter(),s=show.start+gate.at;
     const sealed=route.tunnel(s);
     const graphite=0x455157,alloy=0x9da8a9,steel=0x65757e;
     for(const k of [-1,1]){
       const x=k*6.49;
       // Clamp supports bolt into the concrete barrier. Use hangers where
       // the signal is buried in a tunnel.
       if(!sealed){
         g.box(x,3.229,s,.21,4.738,.26,steel,0);
         g.box(x,1.15,s,.29,.45,.38,alloy,0);
         g.box(x,1.58,s,.235,.4,.296,graphite,0);
         g.box(x,1.59,s-.151,.19,.26,.016,0xffffff,1,1.42);
         g.tube([x,4.272,s],[x*.837,5.39,s],.114,alloy,0);
         for(const y of [1.878,2.309,3.174,4.07,5.112])g.box(x,y,s,.26,.084,.352,alloy,0);
       }else g.box(5.38*k,6.012,s,.21,1.15,.2,alloy,0);
       g.box(x*.942,5.456,s,.71,.703,.307,steel,0);
       for(let j=0;j<3;j++)g.box(x*.942+(j-1)*.15,5.458,s-.171,.052,.31-.068*j,.024,0xffdda2,1,.9);
       for(const x of [-4.65,-2.75,-.68,.68,2.75,4.65]){
         g.box(x,5.464,s+k*.097,.113,1.098,.113,graphite,0);
       }
     }
     g.box(0,5.513,s,13.19,.23,.252,graphite,0);
     g.box(0,5.992,s,11.5,.08,.268,steel,0);
     g.box(0,4.964,s,11.46,.078,.259,steel,0);
     for(let l=-1;l<=1;l++){
       const x=l*LANE,w=1.39,z=s-.261;
       g.box(x,5.464,s-.105,2.946,1.014,.245,graphite,0);
       g.box(x,5.958,s-.255,2.95,.045,.26,steel,0);
       g.box(x,4.976,s-.25,2.95,.057,.16,alloy,0);
       g.quad([x-w,5,z],[x+w,5,z],[x+w,5.928,z],[x-w,5.928,z],0xffffff,2);
       if(l===gate.lane){
         g.box(x,4.915,s-.144,2.425,.064,.148,0xffffff,1,1.764);
         for(const a of [-1,1])g.box(x+1.419*a,5.464,s-.268,.052,.887,.04,0xffffff,1,1.1);
       }
     }
     const mat=new T.ShaderMaterial({
       vertexShader:vs,fragmentShader:fs,side:T.DoubleSide,
       uniforms:{clock:{value:0},motion:{value:1},lane:{value:gate.lane*LANE},fast:{value:0},fog:{value:fog}}
     });
     const mesh=g.mesh(mat) as T.Mesh<T.BufferGeometry,T.ShaderMaterial>;
     mesh.name='Receiver '+(i+1);
     units.push(mesh);group.add(mesh);
   }
 }
 function update(d:Drive,park:boolean,motion:number){
   if(!d.relay||park){
     if(show)clear();
     return;
   }
   if(show!==d.relay.show)build(d.relay.show);
   const r=d.relay;
   for(let i=0;i<units.length;i++){
     const unit=units[i];
     const dz=r.show.gates[i].at-d.distance;
     unit.visible=dz>=-166&&dz<=395;
     if(!unit.visible)continue;
     const u=unit.material.uniforms;
     u.clock.value=d.clock;u.motion.value=motion;
     u.fast.value=d.speed<r.show.floor?1:0;
   }
 }
 return {update,dispose(){clear();group.removeFromParent();}};
}
