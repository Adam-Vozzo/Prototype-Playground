import * as T from 'three';
import { tubeGL } from './tubes.ts';
import { route, span, HALF, randomStream, damp, LANE } from './route.ts';
import type { Drive } from './drive.ts';

const vertex=/* glsl */`
varying vec3 vPos;
varying vec2 vUV;
varying vec4 projection;
varying vec3 sr;
uniform mat4 mirrorVP;
void main(){
  vPos=position;
  vUV=uv;
  sr=normal;
  projection=mirrorVP*vec4(position,1.);
  gl_Position=projectionMatrix*(modelViewMatrix*vec4(position,1.));
}`;

export const headLight=/* glsl */`
uniform vec3 lampPos;
uniform vec3 lampDir;
uniform vec3 lampSide;
uniform float high;
vec3 beam(vec3 p) {
 vec3 rel=p-lampPos;
 float f=dot(rel,lampDir);
 float a=dot(rel,lampSide);
 float h=dot(rel,cross(lampSide,lampDir));
 float y=h+.011*f;
 float edge=.18+.008*max(f,0.);
 float close=smoothstep(.25,3.,f);
 float cutoff=1.-smoothstep(.09-edge,.09+edge,y+.08*step(0.,a));
 float drop=1.-smoothstep(8.,high*28.+47.,f);
 float width=1.14+.245*max(0.,f);
 float cone=1.-smoothstep(.15,1.05,abs(abs(a)-.61)/width);
 float core=clamp((1.-smoothstep(.25,3.55,abs(a-.35)))*.58,0.,1.);
 float upper=(1.-smoothstep(.16,1.3,abs(y)/(.65+max(0.,f)*.15)))*(.085+.18*high);
 return vec3(1.,.921,.755)*(cone+core)*close*drop*(cutoff+upper)/(1.+max(0.,f)*.037);
}
`;

const fragment=/* glsl */`
varying vec3 vPos;
varying vec2 vUV;
varying vec4 projection;
varying vec3 sr;
uniform sampler2D grain;
uniform sampler2D mirror;
uniform float wet;
uniform float mirrored;
uniform float clock;
uniform vec4 player;
uniform vec4 cars[10];
uniform vec4 bulbs[4];
uniform vec3 fogColor;
uniform float fogDensity;
uniform float roadLength;
uniform float finish;
uniform vec4 aerial;
${headLight}
${tubeGL}
float sq(float v){return v*v;}
float ss(float x, float a, float b){return 1.-smoothstep(a,b,abs(x));}
float rep(float n,float d){return mod(n+d*.5,d)-d*.5;}
float hash(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
// A finite bright source can leave a streak on the stone outside the
// reflected image. Compare azimuth and elevation separately. Even slight
// changes of slope spread a low headlamp along the road toward the eye.
float streak(vec4 light,vec3 n,vec3 reflected,vec2 slope,float width){
 vec3 incident=light.xyz-vPos;
 float d2=dot(incident,incident);
 vec3 l=incident*inversesqrt(max(.02,d2));
 float h=dot(l,n);
 float side=dot(cross(l,reflected),n)+slope.x;
 float top=h-dot(reflected,n)+slope.y;
 float broad=width+.048*inversesqrt(max(.15,d2));
 vec2 uv=vec2(side/broad,top/(.166+width*.54));
 float u=1./(1.+dot(uv,uv));
 return light.w*u*u*smoothstep(.18,.76,dot(l,reflected))*smoothstep(.012,.08,h)/(1.+.0019*d2);
}
vec3 stopGlow(vec2 uv, vec4 car,float w){
 vec2 d=uv-car.xy;
 d.y=rep(d.y,roadLength);
 float y=d.y+2.14;
 float x=abs(d.x)-.635;
 float rear=ss(x,0.,.52+max(0.,-y)*.075)*ss(y,0.,6.8)*step(y,.38);
 float spot=1./(1.+3.2*x*x+2.5*y*y);
 return vec3(1.,.025,.009)*(.07+.25*car.z)*w*(rear+spot*.75)*car.w;
}
void main(){
 float x=vUV.x, s=vUV.y;
 float dist=length(cameraPosition-vPos);
 vec3 V=normalize(cameraPosition-vPos);
 vec3 N=normalize(sr);
 float facing=clamp(dot(V,N),0.,1.);
 vec2 uv=vec2(x,s);
 vec4 micro=texture2D(grain,uv*.35);
 vec4 grit=texture2D(grain,uv*vec2(.092,.064)+.217);
 vec4 broad=texture2D(grain,uv*vec2(.041,.023)+.115);
 vec4 worn=texture2D(grain,uv*vec2(.86,.015)+.897);
 float tw=abs(rep(x,3.65));
 float rut=ss(tw-.75,.05,.53);
 float stone=clamp(.38+.85*micro.r+.43*(grit.g-.5)+.16*broad.b,.26,1.5);
 float film=clamp(.55*wet+.7*broad.g+.31*grit.g-.38-.19*rut+.1*(micro.g-.5),0.,1.);
 float puddle=smoothstep(.60,.78,film);
 float bump=1.-puddle*.87;
 float shadow=ss(abs(x)-6.4,0.,1.45);
 float groove=(worn.r-.5)*.23;
 // Paint is a different material. Scuffs cut through the edge of a stripe.
 float wx=clamp(fwidth(x)*.65,.001,.2);
 float wy=clamp(fwidth(s)*.65,.001,1.8);
 float chip=(micro.b-.5)*.042+(grit.r-.5)*.026;
 float middle=ss(abs(x)-1.825,.072-wx+chip,.072+wx+chip)*ss(rep(s-1.,12.),2.7-wy,2.7+wy);
 float edge=ss(abs(x)-5.53,.087-wx+chip,.087+wx+chip);
 float shoulder=step(5.62,abs(x));
 float strip=shoulder*ss(rep(s+abs(x)*1.2,2.),.19-wy,.19+wy)*step(5.91,abs(x))*.56;
 float checker=step(.5,fract((floor((x+6.5)*2.)+floor(s*2.))*.5))*ss(rep(s-finish,roadLength),.76,.93)*step(0.,finish);
 float line=clamp(max(max(middle,edge),checker)+strip,0.,1.);
 line*=.56+.55*micro.r;
 float stud=ss(rep(s-4.,12.),.045,.09+wy)*ss(abs(x)-1.825,.054,.085+wx);
 float joint=ss(rep(s,36.),.033,.057+wy*.3);
 float seam=ss(abs(x)-5.95,.004,.023+wx)*.62;
 vec3 asphalt=mix(vec3(.065,.065,.069),vec3(.115,.12,.13),broad.g);
 asphalt*=stone*(1.+groove-.21*rut)*(1.-film*.47);
 vec3 mat=mix(asphalt,vec3(.64,.64,.56),line);
 mat=mix(mat,vec3(.11,.105,.094),joint*.84);
 float b=floor(s/144.);
 float indoor=step(20.,b)*(1.-step(25.,b))+step(34.,b)*(1.-step(36.,b));
 float white=clamp(indoor+step(10.,b)*(1.-step(15.,b))+.22,0.,1.);
 vec3 key=mix(vec3(1.,.395,.108),vec3(.65,.87,1.),white);
 float spacing=mix(36.,12.,indoor);
 float phase=rep(s-8.,spacing);
 float offset=mix(4.85,4.6,indoor);
 float dist2=sq(abs(x)-offset)+phase*phase;
 float pool=1./(1.+dist2*(.014+.036*indoor));
 float keyPow=mix(.46,.59,indoor);
 vec3 bounce=mix(vec3(.065,.085,.124),vec3(.073,.076,.073),indoor);
 if(indoor>.5){
   float balance=smoothstep(-3.35,3.35,x);
   float power=mix(circuitPower(s,-1.),circuitPower(s,1.),balance);
   key=circuitColour(s)*(.16+.84*power);
   float footprint=1./(1.+.071*sq(abs(x)-offset));
   pool=(.06+.94*lampBand(phase*.87))*footprint;
   keyPow=.594;
   bounce=mix(vec3(.019,.025,.034),vec3(.04,.024,.015),step(4000.,s));
   // Bounce from the near sideboard, blocked immediately under the kerb.
   bounce+=mix(vec3(.128,.065,.008),vec3(.007,.071,.078),step(4000.,s))
      *smoothstep(2.9,6.,abs(x))*(pool+.06);
   bounce*=1.-smoothstep(5.42,6.54,abs(x))*.76;
 }
 vec3 head=beam(vPos);
 vec3 rgb=mat*(bounce+key*(.029+keyPow*pool)+head*.86);
 rgb+=head*line*.19;
 // A moving reflected image in wet depressions, broken up by aggregate.
 vec2 refUV=projection.xy/max(.001,projection.w)*.5+.5;
 vec2 delta=(micro.rg-.5)*.039+(grit.gr-.5)*.058+(worn.bg-.5)*vec2(.022,.1);
 delta*=vec2(.39,.95)*bump*(.28+.72*smoothstep(0.,42.,dist));
 float fresnel=.045+.955*pow(1.-facing,5.);
 float ok=mirrored*smoothstep(.0,.065,min(min(refUV.x,1.-refUV.x),min(refUV.y,1.-refUV.y)));
 vec3 refl=vec3(.0);
 if(ok>.001){
   vec2 foot=refUV+delta;
   float spread=(.001+bump*.008);
   refl=texture2D(mirror,foot).rgb*.43;
   refl+=texture2D(mirror,foot+vec2(0.,spread)).rgb*.23;
   refl+=texture2D(mirror,foot-vec2(0.,spread)).rgb*.23;
   refl+=texture2D(mirror,foot+vec2(spread*.69,spread*.29)).rgb*.11;
 }
 float amount=clamp(fresnel*(.13+.58*film)+puddle*.09,0.,.71)*ok*(1.-line*.49);
 rgb=mix(rgb,min(refl,vec3(4.5)),amount);
 // Evaluate the long specular lobe from the next two lights, including
 // the rough component between standing water where a mirror isn't enough.
 float forward=rep(s-player.y,roadLength);
 float eyeX=player.x;
 float glint=0.;
 for(int i=0;i<2;i++){
   float z=phase-float(i)*spacing;
   float dir=sign(x-eyeX);
   float rayX=mix(eyeX,dir*offset,clamp((forward+6.)/max(1.,forward+6.-z),0.,1.));
   float l=abs(x-rayX)+(grit.b-.5)*.07;
   glint+=exp(-l*(2.6+film))*ss(z,-.5,24.)*step(z,3.);
 }
 rgb+=key*glint*(1.-indoor*.56)*(.012+wet*.07)*(.32+micro.g+grit.r)*(.54+fresnel);
 rgb+=key*stud*max(.23,.85*head.r);
 // A lane of flush light studs guides the car down to the induction loops.
 // Place them in station space, so even a shallow view follows the bend.
 if(aerial.z>0.){
   float z=rep(aerial.y-s,roadLength);
   float u=abs(x-aerial.x);
   float gate=smoothstep(-1.8,-.6,z)*(1.-smoothstep(49.,62.,z));
   if(gate>0.&&u<3.){
     float side=abs(u-1.57);
     float lens=ss(side,.035,.086+wx)*ss(rep(z-.25,3.6),.28,.48+wy);
     float ribbon=ss(side,.03,.12+wx)*.18;
     float stripe=ss(rep(z-1.2-u*2.14,9.),.39,.64+wy)*ss(u,.86,1.13+wx)*smoothstep(2.,4.,z);
     float coil=ss(abs(z)-.43,.078,.141+wy)*ss(u,1.59,1.65+wx);
     float aura=exp(-side*5.3)*.14+exp(-u*.55)*ss(z,.8,6.)*.22;
     vec3 dye=mix(vec3(.08,1.,.632),vec3(1.,.39,.043),aerial.w);
     float shine=(.5+.63*micro.r)*(.43+wet*.7);
     rgb+=gate*dye*(aura*shine+1.95*lens+coil*.91+ribbon+stripe*(.21+.08*aerial.z));
   }
 }
 if(bulbs[0].w+bulbs[2].w>0.){
   vec3 ray=reflect(-V,N);
   vec2 slope=(micro.rb-.5)*vec2(.052,.188)+(grit.bg-.5)*vec2(.115,.235);
   // The shoulders of the tyre ruts break up a lamp at metre scale,
   // even at the grazing angles where the fine grain mip is uniform.
   slope+=(grit.gg-.5)*vec2(.066,.24)+(worn.gb-.5)*vec2(.137,.075);
   slope*=1.-.73*puddle;
   float width=.013+.029*bump;
   float drops=clamp((micro.g-.37)*3.6+(grit.g-.45)*2.3+.34,.23,1.45);
   float water=wet*wet*(.072+1.19*film)*mix(drops,1.,puddle*.74)*(.54+grit.r*.91+micro.r*.48);
   vec2 glow=vec2(0.);
   if(bulbs[0].w>0.)glow.x=streak(bulbs[0],N,ray,slope,width)+streak(bulbs[1],N,ray,slope,width);
   if(bulbs[2].w>0.)glow.y=streak(bulbs[2],N,ray,slope,width)+streak(bulbs[3],N,ray,slope,width);
   rgb+=(vec3(.93,.955,1.)*glow.x+vec3(1.,.83,.575)*glow.y)*water;
 }
 rgb+=stopGlow(vUV,player,.25+wet*.85);
 for(int i=0;i<10;i++) {
   vec4 car=cars[i];
   if(car.w<.1)break;
   float dc=rep(s-car.y,roadLength);
   if(abs(dc)<27.){
     rgb+=stopGlow(vUV,car,.26+wet*.75);
     float light=ss(x-car.x,.06,1.2+dc*.2)*step(2.,dc)*ss(dc-6.,.5,17.);
     rgb+=mat*vec3(.41,.39,.31)*light;
     rgb*=1.-ss(x-car.x,.52,1.5)*ss(dc,1.65,3.2)*.79;
   }
 }
 float ax=uv.x-player.x;
 float ay=rep(s-player.y,roadLength);
 float body=ss(ax,.65,1.59)*ss(ay,1.92,3.);
 rgb*=(1.-body*.87)*(1.-shadow*.45)*(1.-joint*.34)*(1.-seam);
 float fog=1.-exp(-fogDensity*fogDensity*dist*dist);
 gl_FragColor=vec4(mix(rgb,fogColor,fog),1.);
}`;

// Deterministic four-channel microstructure. Mipmaps are important at a
// grazing angle; white-noise hash functions shimmer terribly at speed.
export function pavementTexture(){
 const size=512, rnd=randomStream(6645);
 const pixels=new Uint8Array(size*size*4);
 const noise=new Float32Array(size*size);
 for(let i=0;i<noise.length;i++)noise[i]=rnd();
 function fr(x:number,y:number,n:number){
   const a=x/n,b=y/n,u=Math.floor(a),v=Math.floor(b),f=a-u,g=b-v;
   const edge=size/n-1;
   const at=(i:number,j:number)=>noise[(i&edge)+((j&edge)<<9)];
   const tx=f*f*(3-2*f),ty=g*g*(3-2*g);
   return (at(u,v)*(1-tx)+at(u+1,v)*tx)*(1-ty)+(at(u,v+1)*(1-tx)+at(u+1,v+1)*tx)*ty;
 }
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const i=(y*size+x)*4;
   pixels[i]=Math.floor(255*(rnd()*.64+fr(x,y,2)*.36));
   pixels[i+1]=Math.floor(255*(fr(x,y,64)*.54+fr(x,y,16)*.27+fr(x,y,8)*.12+rnd()*.07));
   pixels[i+2]=Math.floor(255*(rnd()*.4+fr(x,y,4)*.6));pixels[i+3]=255;
 }
 const tex=new T.DataTexture(pixels,size,size);
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=true;
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.anisotropy=4;tex.needsUpdate=true;
 return tex;
}
export function createRoad(scene:T.Scene,grain:T.Texture){
 const group=new T.Group();scene.add(group);
 const fog=scene.fog as T.FogExp2;
 const carUniforms=Array.from({length:10},()=>new T.Vector4(0,0,0,0));
 const bulbs=Array.from({length:4},()=>new T.Vector4());
 const lamps={lampPos:{value:new T.Vector3()},lampDir:{value:new T.Vector3()},lampSide:{value:new T.Vector3()},high:{value:0}};
 const uniforms={...lamps, bulbs:{value:bulbs}, grain:{value:grain}, mirror:{value:grain}, mirrored:{value:0}, mirrorVP:{value:new T.Matrix4()},
  fogColor:{value:fog.color},fogDensity:{value:fog.density}, wet:{value:.82}, clock:{value:0},
  roadLength:{value:route.length}, finish:{value:-1}, aerial:{value:new T.Vector4()}, player:{value:new T.Vector4()},cars:{value:carUniforms}};
 const mat=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms});
 const meshes:T.Mesh[]=[];
 for (let start=0;start<route.length;start+=span*2){
   const pos:number[]=[],uv:number[]=[],normal:number[]=[],index:number[]=[];
   for(let s=start;s<=start+span*2;s+=2){
     const a=pos.length/3;
     for(const side of [-1,1]){
       route.at(s,side*(HALF+.14),0).toArray(pos,pos.length);
       route.frame(s).u.toArray(normal,normal.length);
       uv.push(side*(HALF+.14),s);
     }
     if(s!==start)index.push(a-2,a-1,a,a,a-1,a+1);
   }
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
   geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
   geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   geo.setIndex(index);
   const mesh=new T.Mesh(geo,mat);mesh.name='Asphalt '+start;group.add(mesh);meshes.push(mesh);
 }
 const reflection = new T.WebGLRenderTarget(640,360,{type:T.HalfFloatType,depthBuffer:true});
 const reflectedCamera=new T.PerspectiveCamera();
 const normal=new T.Vector3(), temp=new T.Vector3(),point=new T.Vector3(),look=new T.Vector3(),up=new T.Vector3();
 function reflect(renderer:T.WebGLRenderer,cam:T.PerspectiveCamera,level:number) {
   uniforms.mirrored.value=level;
   if(level===0)return;
   // Reflect position and directions around the local tangent plane. Mirroring
   // the camera's up vector keeps the projected UV mapping consistent at a bend.
   const mirror=reflectedCamera;
   mirror.userData.fullCar=cam.userData.fullCar;
   mirror.position.copy(cam.position).addScaledVector(normal,-2*temp.subVectors(cam.position,point).dot(normal));
   cam.getWorldDirection(look).reflect(normal);
   up.set(0,1,0).applyQuaternion(cam.quaternion).reflect(normal);
   mirror.up.copy(up);mirror.lookAt(look.add(mirror.position));
   mirror.projectionMatrix.copy(cam.projectionMatrix);
   mirror.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
   mirror.updateMatrixWorld(true);
   uniforms.mirrorVP.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
   group.visible=false;
   const old=renderer.getRenderTarget();
   try{
     renderer.setRenderTarget(reflection);
     renderer.render(scene,mirror);
   }finally{
     renderer.setRenderTarget(old);
     group.visible=true;
   }
   uniforms.mirror.value=reflection.texture;
 }
 type Source={x:number;y:number;z:number};
 const lens=new T.Vector3(),forward=new T.Vector3();
 function pair(i:number,eye:T.Camera,car:T.Group,cell:Source,power:number){
   if(!car.visible)return;
   forward.set(0,0,-1).applyQuaternion(car.quaternion);
   const distance=temp.subVectors(eye.position,car.position).dot(forward)+cell.z;
   if(distance<=0||distance>95)return;
   const strength=power*Math.min(1,distance*.85,(95-distance)/26);
   for(let k=i;k<=i+1;k++){
     lens.set(k===i?cell.x:-cell.x,cell.y,cell.z).applyQuaternion(car.quaternion).add(car.position);
     bulbs[k].set(lens.x,lens.y,lens.z,strength);
   }
 }
 function heads(eye:T.Camera,car:T.Group,main:Source,other:T.Group,opponent:Source,flash:number){
   pair(0,eye,car,main,2.36);
   pair(2,eye,other,opponent,2.07+3.04*flash);
 }
 let high=0;
 function update(d:Drive,dt:number,wet:number,park=false){
   const s=d.s;
   bulbs[0].w=bulbs[2].w=0;
   uniforms.fogDensity.value=fog.density;
   uniforms.player.value.set(d.x,s,d.brake,1);uniforms.clock.value=d.clock;uniforms.wet.value=wet;
   uniforms.finish.value=!park&&isFinite(d.goal)?d.start+d.goal:-1;
   const relay=park?undefined:d.relay;
   if(relay){
     const previous=relay.show.gates[relay.last];
     const gate=previous&&d.distance-previous.at<14?previous:relay.next;
     if(gate)uniforms.aerial.value.set(gate.lane*LANE,d.start+gate.at,1,d.speed<relay.show.floor?1:0);
     else uniforms.aerial.value.z=0;
   }else uniforms.aerial.value.z=0;
   route.at(s,d.x,d.car===2?.566:.64,lamps.lampPos.value);
   const dir=route.tangent(s,lamps.lampDir.value);
   dir.applyAxisAngle(route.frame(s).u,d.yaw*.68);
   lamps.lampPos.value.addScaledVector(dir,d.car===2?1.548:1.68);
   lamps.lampSide.value.crossVectors(dir,route.frame(s).u).normalize();
   high=damp(high,d.speed>41?1:0,3,dt);lamps.high.value=high;
   let j=0;
   if(!park&&d.mode==='duel'&&Math.abs(d.rivalS-s)<175)carUniforms[j++].set(d.rivalX,d.rivalS,d.rivalBrake,1);
   for(const v of d.vehicles){
    const dz=route.distance(v.s,s);
    if(j<carUniforms.length && dz>(park?42:-20)&&dz<172)carUniforms[j++].set(v.x,v.s,v.brake,1);
   }
   for(;j<carUniforms.length;j++)carUniforms[j].w=0;
   route.at(s,d.x,0,point);
   normal.crossVectors(route.frame(s).r,route.tangent(s+4,temp)).normalize();
 }
 return {group,reflect,update,heads,lamps,uniforms,resize:(w:number,h:number)=>reflection.setSize(w,h),dispose:()=>{
  for(const m of meshes)m.geometry.dispose();group.removeFromParent();mat.dispose();reflection.dispose();
 }};
}
