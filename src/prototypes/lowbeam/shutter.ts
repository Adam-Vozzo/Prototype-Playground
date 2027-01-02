import * as T from 'three';
import {route,smooth} from './route.ts';
import type {FleetCar} from './fleet/index.ts';
import {shapes} from './fleet/dimensions.ts';
import type {Drive} from './drive.ts';
import {models} from './chassis.ts';

export interface Exposure {
 drive:Drive;
 pose:number;
 motion:number;
 fleet?:readonly FleetCar[];
}
// Instantaneous motion in a local moving coordinate system. The shutter is
// measured in seconds, independent of refresh rate. Sampling the road both
// ends of the exposure also makes an arbitrary replay seek deterministic.
const positions=8;
const vertexShader=`
 varying vec2 uv0;
 void main(){uv0=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}
`;
const fragmentShader=/* glsl */`
 varying vec2 uv0;
 uniform sampler2D colorImage,depthImage;
 uniform mat4 bodyFromClip,clipFromLastBody;
 uniform vec4 bodies[8],extents[8],steps[8];
 uniform int number;
 uniform vec2 resolution;
 uniform float fastMode,inCab,hero,reverseNear,farDelta,tick,travelLimit;
 uniform vec3 shell;
 float dither(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))+tick*.000727));}
 vec2 exposure(vec2 at,float z){
   // The reconstruction is in the current car frame. High precision
   // here matters more than it does for any of the colour operations.
   float forward=1./max(.00001,reverseNear-z*farDelta);
   if(z>=.999999||forward<1.5&&inCab>.5)return vec2(0.);
   vec4 point=bodyFromClip*vec4(at*2.-1.,z*2.-1.,1.);
   vec3 p=point.xyz/max(.0000001,point.w);
   if(hero>.5&&abs(p.x)<shell.x&&p.y>-.005&&p.y<shell.y&&abs(p.z)<shell.z)return vec2(0.);
   if(abs(p.z)<57.&&p.y>-.45&&p.y<4.9){
     for(int i=0;i<8;i++){
       if(i>=number)break;
       vec3 loc=p-bodies[i].xyz;
       float c=extents[i].w,s=bodies[i].w;
       vec2 off=vec2(c*loc.x-s*loc.z,s*loc.x+c*loc.z);
       vec3 dif=abs(vec3(off.x,loc.y,off.y))-extents[i].xyz;
       float outside=max(max(dif.x,dif.y),dif.z);
       if(outside<.12){
         // Undo this vehicle's translation and turn before applying
         // camera motion. An abreast car can still slide across the lens.
         float f=1.-smoothstep(-.02,.12,outside);
         p+=(steps[i].xyz+steps[i].w*vec3(loc.z,0.,-loc.x))*f;
         break;
       }
     }
   }
   vec4 last=clipFromLastBody*vec4(p,1.);
   return last.xy/max(.05,last.w)*.5+.5-at;
 }
 void main(){
   float z=texture2D(depthImage,uv0).r;
   vec3 centre=texture2D(colorImage,uv0).rgb;
   gl_FragColor=vec4(centre,1.);
   vec2 ray=exposure(uv0,z);
   float forward=1./max(.00001,reverseNear-z*farDelta);
   float stretch=length(ray*resolution);
   if(stretch<.65)return;
   // Symmetric exposure keeps road studs and lane dividers centred. A
   // shallow tap cannot leak a foreground car over a gap in the barrier.
   float bound=min(resolution.x,resolution.y)*travelLimit;
   ray*=min(1.,bound/stretch);
   float weight=2.;
   vec3 sum=2.*centre;
   float jitter=(dither(gl_FragCoord.xy)-.5)*.75;
   int count=fastMode>.5?8:14;
   for(int i=0;i<14;i++){
     if(i>=count)break;
     float u=(float(i)+.5+jitter)/float(count)-.5;
     vec2 at=uv0+ray*u;
     float q=texture2D(depthImage,at).r;
     // The reciprocal depth ratio behaves consistently from the near
     // mirror surround to the far kerb, without reconstructing a second ray.
     float depthRatio=forward*(reverseNear-q*farDelta);
     float nearer=smoothstep(1.035,1.235,depthRatio);
     float w=1.-nearer;
     if(nearer>.001){
       // Allow a closer surface to paint over this pixel only if its
       // own velocity tube crosses the pixel during the exposure. A
       // stationary car blocks the background without a dark cut-out.
       vec2 ahead=exposure(at,q)*resolution;
       vec2 delta=(uv0-at)*resolution;
       float t=dot(ahead,delta)/max(.1,dot(ahead,ahead));
       vec2 miss=delta-t*ahead;
       float coverage=(1.-smoothstep(.405,.54,abs(t)))*(1.-smoothstep(.65,5.,dot(miss,miss)));
       w+=coverage*nearer*smoothstep(.3,3.,dot(ahead,ahead));
     }
     w*=1.-u*u*1.48;
     vec3 sampleColour=texture2D(colorImage,at).rgb;
     sum+=w*sampleColour;weight+=w;
   }
   gl_FragColor=vec4(mix(centre,sum/weight,smoothstep(.65,2.4,stretch)),1.);
 }`;

const up=new T.Vector3(0,1,0);
export function createShutter(renderer:T.WebGLRenderer,geometry:T.BufferGeometry,hdr:boolean){
 const vectors=()=>Array.from({length:positions},()=>new T.Vector4());
 const u={
   colorImage:{value:null as T.Texture|null},depthImage:{value:null as T.Texture|null},
   bodyFromClip:{value:new T.Matrix4()},clipFromLastBody:{value:new T.Matrix4()},
   bodies:{value:vectors()},extents:{value:vectors()},steps:{value:vectors()},number:{value:0},
   resolution:{value:new T.Vector2()},fastMode:{value:1},inCab:{value:0},hero:{value:0},
   shell:{value:new T.Vector3()},tick:{value:0},travelLimit:{value:.104},reverseNear:{value:0},farDelta:{value:0},
 };
 const pass=new T.Mesh(geometry,new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:u,
   depthTest:false,depthWrite:false,toneMapped:false}));
 pass.frustumCulled=false;pass.name='Lowbeam shutter';
 const screen=new T.Camera();
 const output=new T.WebGLRenderTarget(4,4,{type:hdr?T.HalfFloatType:T.UnsignedByteType,depthBuffer:false});
 output.texture.name='Lowbeam / exposed film';
 const now=new T.Matrix4(),before=new T.Matrix4(),toBody=new T.Matrix4(),turn=new T.Matrix4();
 let road:Exposure['drive']['road']=route;
 const position=new T.Vector3(),aim=new T.Vector3();
 function frame(matrix:T.Matrix4,s:number,x:number){
   road.at(s,x,0,position);road.tangent(s,aim).add(position);
   return matrix.lookAt(position,aim,up).setPosition(position);
 }
 let shutter=0;
 const tangent=new T.Vector3();
 function body(s:number,x:number,height:number,w:number,depth:number,speed:number,side:number){
   const i=u.number.value;
   if(i===positions)return;
   road.at(s,x,height*.5,position).applyMatrix4(toBody);
   road.tangent(s,tangent).transformDirection(toBody);
   const sin=-tangent.x,cos=-tangent.z;
   u.bodies.value[i].set(position.x,position.y,position.z,sin);
   u.extents.value[i].set(w+.085,height*.5+.02,depth+.087,cos);
   const back=s-speed*shutter;
   road.at(back,x-side*shutter,height*.5,aim).applyMatrix4(toBody).sub(position);
   road.tangent(back,tangent).transformDirection(toBody);
   u.steps.value[i].set(aim.x,aim.y,aim.z,sin*tangent.z-cos*tangent.x);
   u.number.value=i+1;
 }
 // Collision proxies deliberately omit the traffic on the other side of
 // the median. Use its actual rendered transform to expose moving lamps
 // in the right direction. Local +Z is back along each vehicle's path.
 const closest:FleetCar[]=[];
 const distance=new Float64Array(positions);
 function fleetMotion(fleet:readonly FleetCar[]){
   closest.length=0;
   for(const car of fleet){
     position.setFromMatrixPosition(car.matrix).applyMatrix4(toBody);
     if(Math.abs(position.z)>61||Math.abs(position.y)>4)continue;
     const range=position.lengthSq();
     let i=0;
     while(i<closest.length&&distance[i]<=range)i++;
     if(i===positions)continue;
     for(let j=Math.min(positions-1,closest.length);j>i;j--){
       closest[j]=closest[j-1];distance[j]=distance[j-1];
     }
     closest[i]=car;distance[i]=range;
   }
   for(const car of closest){
     const i=u.number.value++;
     const shape=shapes[car.kind];
     position.setFromMatrixPosition(car.matrix).applyMatrix4(toBody);
     tangent.setFromMatrixColumn(car.matrix,2).transformDirection(toBody);
     const h=shape.height*.5;
     u.bodies.value[i].set(position.x,position.y+h,position.z,tangent.x);
     u.extents.value[i].set(shape.w+.085,h+.05,Math.max(-shape.front,shape.rear)+.087,tangent.z);
     tangent.multiplyScalar(car.speed*shutter);
     u.steps.value[i].set(tangent.x,tangent.y,tangent.z,0);
   }
 }
 function expose(input:T.WebGLRenderTarget,view:T.PerspectiveCamera,e:Exposure,quality:number,source:T.Texture=input.texture){
   const d=e.drive;
   if(!input.depthTexture||d.speed<3||!e.motion||!quality)return source;
   road=d.road??route;
   // A short exposure keeps low-speed lines precise. Near the top end we
   // trade edge detail for long, depth-correct trails on passing lamps.
   const fast=smooth((d.speed-38)/42);
   const pressure=d.boostEnvelope;
   shutter=(.0116+.0105*fast+pressure*(.008+.006*d.boostKick))*e.motion;
   u.travelLimit.value=.104+.046*fast+.028*pressure;
   frame(now,d.s,d.x);
   if(d.freeway){
     // Extrapolate the previous pose in the current tangent plane. A turn
     // across the median reverses both survey axes during a single exposure.
     aim.set(-d.lateral*shutter,0,d.roadSpeed*shutter).applyMatrix4(now);
     now.multiply(turn.makeRotationY(d.yaw));
     before.copy(now).multiply(turn.makeRotationY(d.yawRate*shutter)).setPosition(aim);
   }else frame(before,d.s-d.signedSpeed*shutter,d.x-d.lateral*shutter);
   toBody.copy(now).invert();
   u.bodyFromClip.value.multiplyMatrices(toBody,view.matrixWorld).multiply(view.projectionMatrixInverse);
   u.clipFromLastBody.value.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse)
     .multiply(now).multiply(before.invert()).multiply(now);
   u.inCab.value=+(e.pose===2);u.hero.value=+(e.pose<2);
   const model=models[d.car];
   u.shell.value.set(model.half+.31,1.85,model.nose+.21);
   u.number.value=0;
   if(d.mode==='duel'&&Math.abs(d.rivalS-d.s)<57)body(d.rivalS,d.rivalX,1.63,.935,2.27,d.rivalSpeed,d.rivalSteer*7.8);
   if(e.fleet)fleetMotion(e.fleet);
   else for(const v of d.vehicles){
     const ds=road.distance(v.s,d.s);
     if(Math.abs(ds)>58)continue;
     body(v.s,v.x,v.kind===5?3.6:v.kind===4?2.15:1.59,v.wide,v.long,v.speed,v.indicator*1.48);
   }
   u.tick.value=Math.floor(d.clock*45);
   u.fastMode.value=+(quality===1);
   u.reverseNear.value=1/view.near;
   u.farDelta.value=1/view.near-1/view.far;
   u.resolution.value.set(input.width,input.height);
   u.colorImage.value=source;u.depthImage.value=input.depthTexture;
   output.setSize(input.width,input.height);
   renderer.setRenderTarget(output);renderer.render(pass,screen);
   return output.texture;
 }
 return {pass,expose,dispose(){output.dispose();pass.material.dispose();}};
}
