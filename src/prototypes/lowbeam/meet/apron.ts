import * as T from 'three';
import {features,hosts,onDeck,lamps,halfX,halfZ,site,friendKinds,wheelStops,kiosk,callbox,inlets} from './layout.ts';
import {randomStream} from '../route.ts';
import {axle,rivalGear} from '../cars/rival-gear.ts';
import {liveries,rivalHead,RIVAL_TAIL} from '../cars/rival.ts';
import {runningGear} from '../cars/wheel-angles.ts';
import {HEAD,TAIL} from '../cars/fascia.ts';
import {IBIS_HEAD,IBIS_TAIL} from '../cars/ibis-spec.ts';
import {TOBI_HEAD,TOBI_TAIL} from '../cars/tobi-spec.ts';
import {models} from '../chassis.ts';
import {shapes} from '../fleet/dimensions.ts';

// Collision boxes include elbow room, and stay the same when the player
// changes cars. These dimensions describe the metal and rubber inside them.
function vehicle(i:number,model:number){
 if(i===3){
   const {body,halfTrack}=runningGear[model],{half,nose}=models[model];
   return {half,nose,tail:nose,halfTrack,axles:[body.frontZ,body.rearZ],
     front:[HEAD,IBIS_HEAD,TOBI_HEAD][model],rear:[TAIL,IBIS_TAIL,TOBI_TAIL][model]};
 }
 const id=i-4;
 if(id<hosts.length){
   const wide=liveries[id].body==='gt';
   return {half:wide?.94:.89,nose:2.2,tail:2.2,front:rivalHead(id),rear:RIVAL_TAIL,
     halfTrack:rivalGear(id).halfTrack,axles:axle};
 }
 const f=shapes[friendKinds[id-hosts.length]],track=f.w-.018-(f.kind===4?.215:.195)*.5;
 return {half:f.w,nose:-f.front,tail:f.rear,halfTrack:[track,track],axles:f.axles,
   front:{x:f.w*.61,z:f.front},rear:{x:f.w*(f.kind>=3?.82:.68),z:f.rear}};
}

// This texture contains linework and contact occlusion in different channels.
// A crack in the road surface can cut through either coat of paint in the
// material. It never cuts through the shadow from a parked vehicle.
function markings(canvas:HTMLCanvasElement,soles:T.Matrix4[],model:number){
 canvas.width=2048;canvas.height=1024;
 const c=canvas.getContext('2d',{alpha:false})!;
 const rnd=randomStream(6728);
 c.fillStyle='#000';c.fillRect(0,0,2048,1024);
 c.translate(1024,512);c.scale(32,32);
 const yellow='#00eb00',white='#f40000';
 c.lineJoin='round';c.lineWidth=.106;
 const work=(x:number,z:number,turn:number,f:()=>void)=>{
   c.save();c.translate(x,z);c.rotate(-turn);f();c.restore();
 };
 function line(x:number,y:number,X:number,Y:number){
   c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();
 }
 for(const [i,p] of features.entries()){
   work(p.x,p.z,p.yaw,()=>{
     if(i>2||i===1){
       const side=i===1?1.77:1.56;
       c.strokeStyle=i===1?yellow:white;
       for(const a of [-1,1]){
         c.beginPath();c.moveTo(a*side,-2.61);c.lineTo(a*side,2.74);c.lineTo(a*(side-.41),2.74);c.stroke();
         if(i<9)line(a*(side-.18),2.74,a*(side-.18),2.25);
       }
       c.lineWidth=.079;
       line(-side,-2.61,side,-2.61);
       c.fillStyle=i===1?yellow:white;c.textAlign='center';
       c.font='bold .57px Arial';c.fillText(('0'+(i+4)).slice(-2),0,2.842);
     }
   });
 }
 c.lineWidth=.12;c.strokeStyle=yellow;
 c.strokeRect(-31.11,-15.18,62.22,30.36);
 c.lineWidth=.053;c.strokeStyle='#009c00';c.strokeRect(-30.9,-14.95,61.8,29.9);
 work(-23.44,-9.68,.483,()=>{
   c.strokeStyle=white;c.lineWidth=.091;
   for(let j=0;j<10;j++)line(j*.437-3.56,3.28,j*.437-2.07,1.63);
   line(-4,3.31,2.1,3.31);
   for(let j=0;j<5;j++){c.fillStyle='#a20000';c.fillRect(-1.55,3.7+j*.69,2.48,.36);}
 });
 function arrow(x:number,z:number,a:number){
   work(x,z,a,()=>{
     c.fillStyle='#00b800';
     c.beginPath();c.moveTo(0,-1.81);c.lineTo(.68,-.44);c.lineTo(.136,-.795);
     c.lineTo(.136,1.65);c.lineTo(-.136,1.65);c.lineTo(-.136,-.795);c.lineTo(-.68,-.44);c.fill();
   });
 }
 arrow(-.74,6.36,-.14);arrow(10.72,1.67,-1.41);arrow(-17.3,-2.26,1.67);arrow(2.58,-10.5,-1.51);
 // Worn paint and twin rubber traces follow the turning wheels into the
 // bays. A second pass in blue can darken bare stone as well as the lines.
 for(let i=3;i<features.length;i++){
   const p=features[i],side=i<7?-1:1;
   work(p.x,p.z,p.yaw,()=>{
     const bend=(rnd()-.5)*3.7,run=4.3+rnd()*2.8;
     for(const x of [-.78,.78]){
       c.beginPath();c.moveTo(x,side*1.23);c.quadraticCurveTo(x,side*3.9,x+bend,side*run);
       c.strokeStyle='rgba(0,0,0,.36)';c.lineWidth=.16;c.stroke();
       c.globalCompositeOperation='lighter';
       c.strokeStyle='#00000c';c.stroke();
       c.strokeStyle='#00000a';c.lineWidth=.069;c.stroke();
       c.globalCompositeOperation='source-over';
     }
   });
 }
 // Short sealed cracks start at a saw cut. The two sides of a repair
 // pick up traffic at different rates, especially through old striping.
 for(let i=0;i<36;i++){
   let x=Math.floor(rnd()*7-3)*8-.25,z=rnd()*29-14.5;
   const dir=rnd()>.5?1:-1,slope=rnd()-.5;
   c.beginPath();c.moveTo(x,z);
   for(let j=0,n=6+13*rnd();j<n;j++){
     x+=dir*(.046+rnd()*.23);z+=slope*.24+(rnd()-.5)*.21;c.lineTo(x,z);
   }
   c.lineWidth=.023+rnd()*.032;c.strokeStyle='rgba(0,0,0,.82)';c.stroke();
   c.globalCompositeOperation='lighter';c.strokeStyle='#00004b';c.stroke();
   c.lineWidth+=.054;c.strokeStyle='#000016';c.stroke();c.globalCompositeOperation='source-over';
 }
 c.globalCompositeOperation='lighter';
 function contact(x:number,z:number,w:number,d:number,soft:number,power:number){
   for(let j=0;j<8;j++){
     const r=soft*(j/7)**2;
     c.fillStyle='rgb(0,0,'+Math.round(power/8)+')';
     c.beginPath();c.roundRect(x-w/2-r,z-d/2-r,w+2*r,d+2*r,Math.min(w,d)*.21+r);c.fill();
   }
 }
 // A soft penumbra down-light from the nearest overhead source. Contact
 // under the shoes and tyres stays sharp even where two pools overlap.
 function shade(x:number,z:number,w:number,d:number,h:number,yaw=0){
   let best=Infinity,dx=0,dz=0;
   for(const light of bulbs){
     const dist=(x-light.x)**2+(z-light.z)**2+light.y**2;
     if(dist>=best)continue;
     best=dist;dx=(x-light.x)*h/(light.y-h);dz=(z-light.z)*h/(light.y-h);
   }
   work(x,z,yaw,()=>{
     const u=dx*Math.cos(yaw)-dz*Math.sin(yaw),v=dx*Math.sin(yaw)+dz*Math.cos(yaw);
     for(const f of [.32,.68,1])contact(u*f,v*f,w,d,.29+f*.23,16);
   });
 }
 for(const {x,z} of inlets)work(x,z,z>0?Math.PI:0,()=>{
   contact(0,0,.55,.22,.24,158);
   for(let i=0;i<9;i++){
     const a=rnd()*.47-.235;
     c.beginPath();c.moveTo(a,0);c.lineTo(a+(rnd()-.5)*.32,.21+.61*rnd());
     c.strokeStyle='#000011';c.lineWidth=.033+.08*rnd();c.stroke();
   }
 });
 for(const [i,p] of features.entries()){
   // The van has a contact pass of its own with the live rack lights.
   if(i===1)continue;
   if(i<3){
     work(p.x,p.z,p.yaw,()=>contact(0,0,p.width*.96,p.depth*.96,i===2?.29:.59,225));
     continue;
   }
   const {half,nose,tail,halfTrack,axles}=vehicle(i,model);
   shade(p.x,p.z,half*1.68,nose+tail-.61,.91,p.yaw);
   work(p.x,p.z,p.yaw,()=>{
     // The fleet batch already draws its own contact layer.
     contact(0,(tail-nose)*.5,half*1.84,nose+tail-.24,.68,i>3+hosts.length?63:178);
     for(const side of [-1,1])for(const [j,z] of axles.entries()){
       contact(side*halfTrack[j],z,.192,.18,.135,180);
     }
   });
 }
 for(const {x,z,yaw} of wheelStops)work(x,z,yaw,()=>contact(0,0,.59,.184,.116,230));
 for(const [x,,z] of lamps)contact(x,z,.526,.526,.32,223);
 for(const {person:p} of onDeck){
   contact(p.x,p.z,.31,.26,.52,62);shade(p.x,p.z,.39,.34,1.54);
 }
 for(const {elements:m} of soles){
   // Trainer lasts use millimetres, with the ball ahead of the ankle.
   c.save();c.transform(m[0],m[2],m[8],m[10],m[12],m[14]);
   contact(0,-26,95,89,61,224);contact(0,99,105,129,74,224);
   c.restore();
 }
}
// The 6.25 cm field is shared by the pavement and the objects standing
// in the light. Gloss and reflections still follow the moving eye.
function spill(surface:HTMLCanvasElement,model:number){
 surface.width=1024;surface.height=512;
 const c=surface.getContext('2d',{alpha:false})!;
 c.setTransform(16,0,0,16,512,256);c.globalCompositeOperation='lighter';
 function patch(x:number,z:number,w:number,d:number,color:string,fall:number){
   c.save();c.translate(x,z);c.scale(w,d);
   const shade=c.createRadialGradient(0,0,0,0,0,1);
   shade.addColorStop(0,color);shade.addColorStop(fall,color+'92');
   shade.addColorStop(1,color+'00');c.fillStyle=shade;c.fillRect(-1,-1,2,2);
   c.restore();
 }
 for(let i=3;i<features.length;i++){
   const f=features[i];c.save();c.translate(f.x,f.z);c.rotate(-f.yaw);
   const {front,rear}=vehicle(i,model);
   for(const v of [-1,1]){
     const x=v*front.x;
     const warm=i===4||i===6||i===12;
     patch(v*rear.x,rear.z+.39,.944,1.65,'#821309',.24);
     patch(v*rear.x,rear.z+.17,.39,.64,'#bc230c',.19);
     patch(x,front.z-.48,.56,.93,warm?'#7d4a17':'#49576b',.21);
     patch(x,front.z-1.64,1.21,2.29,warm?'#604424':'#475266',.36);
     patch(x*1.38,front.z-3.52,1.85,4.25,warm?'#322511':'#202834',.19);
   }
   c.restore();
 }
 c.save();c.translate(kiosk.x,kiosk.z);c.rotate(-kiosk.yaw);
 for(const x of [-2.716,-.26,2.24])patch(x,2.43,2.72,3.51,x>0?'#517c88':'#a86634',.32);
 c.restore();
 patch(callbox.x,callbox.z-.88,1.63,1.51,'#347267',.29);
}
const vertex=/* glsl */`
varying vec3 pos;
varying vec3 eye;
void main(){
 pos=position;
 vec4 p=modelMatrix*vec4(position,1.);
 eye=cameraPosition-p.xyz;
 gl_Position=projectionMatrix*(modelViewMatrix*vec4(position,1.));
}`;
export const bulbs=lamps.map(([x,y,z,kind],i)=>new T.Vector4(x+(i%2===0?.51:-.51),y,z+(z<0?.51:-.51),kind));
export const poolLight=/* glsl */`
uniform vec4 post[${lamps.length}];
vec3 lighting(vec3 p){
 vec3 base=vec3(.092,.115,.166);
 for(int i=0;i<${lamps.length};i++){
   vec4 light=post[i];
   vec3 to=light.xyz-p;
   float r=dot(to,to)/44.;
   float fade=1./(r*r+.34);
   base+=mix(vec3(.96,.52,.222),vec3(.43,.685,.92),light.w)*fade;
 }
 return base;
}
`;
const fragment=/* glsl */`
varying vec3 pos;
varying vec3 eye;
uniform sampler2D grain;
uniform sampler2D paint;
uniform sampler2D headlights;
uniform sampler2D reflection;
uniform float wet;
uniform vec2 inverseScreen;
`+poolLight+/* glsl */`
void main(){
 vec2 xy=pos.xz;
 vec3 dx=normalize(eye);
 vec3 grit=texture2D(grain,xy*.178).rgb;
 vec3 noise=texture2D(grain,xy*.046).rgb;
 vec3 tarnish=texture2D(grain,xy*.014).rgb;
 vec3 road=texture2D(paint,xy/vec2(64.,32.)+.5).rgb;
 float occlusion=road.b;
 vec2 cell=abs(mod(xy+vec2(4.25,3.9),8.)-4.);
 float seam=min(cell.x,cell.y);
 float joint=1.-smoothstep(.009,.022+.64*fwidth(seam),seam);
 float shoulder=1.-smoothstep(.02,.19+.13*noise.b,seam);
 float fleck=grit.b*.42+noise.r*.4+noise.g*.18;
 float flake=smoothstep(.55,.79,fleck+.078*shoulder);
 vec2 wear=road.rg*(1.-flake)*(.81+.19*grit.r);
 float paintMask=max(wear.r,wear.g);
 float humidity=noise.g*.26+tarnish.g*.55+grit.g*.19+.064*shoulder-.055*paintMask;
 float puddle=smoothstep(.475,.64,humidity)*smoothstep(.16,.93,wet);
 float mottled=.45+.42*grit.r+.36*grit.b+.47*(noise.g-.34)+.44*(tarnish.b-.5);
 float stones=mix(mottled,.74+.28*mottled,puddle);
 vec3 reflectance=vec3(.031,.035,.039)*stones+
  vec3(.38,.394,.4)*wear.r+vec3(.48,.23,.021)*wear.g;
 vec3 beam=texture2D(headlights,xy/vec2(64.,32.)+.5).rgb;
 vec3 light=lighting(pos)*1.36+vec3(.065,.106,.135);
 vec2 cart=vec2(-22.9,-8.64)-xy;
 light+=vec3(1.03,.61,.24)*8./(3.+dot(cart,cart));
 vec3 c=reflectance*(light*(.72-.15*wet)+beam*3.4);
 c+=beam*(.034+.113*wet)*grit.r;
 vec2 uv=gl_FragCoord.xy*inverseScreen;
 uv.x=1.-uv.x;
 float grazing=pow(1.-max(0.,dx.y),4.);
 vec2 big=texture2D(grain,xy*.033).gb-.5;
 vec2 small=texture2D(grain,xy*vec2(.17,.295)).br-.5;
 vec2 bend=(big*.013+small*.021+(grit.rb-.5)*.026)*(1.-puddle*.81);
 vec2 st=clamp(uv+bend*vec2(.36,1.3),.002,.998);
 float blur=clamp(.59+humidity*.52+noise.b*.89-puddle*1.55+.39*paintMask+.7*joint,.13,2.7);
 vec3 image=texture2D(reflection,st,blur).rgb;
 float coat=wet*(.031+.28*grazing+.115*puddle);
 coat*=1.-.46*paintMask-.45*joint;
 coat*=clamp(.53+.76*grit.g+.31*noise.r,.53,1.25);
 c+=image*coat;
 c+=(grit.g*.5+grit.r*.5)*light*.005*wet;
 c*=1.-.52*joint-.13*shoulder;
 c*=1.-occlusion*.974;
 c*=1.-.34*smoothstep(15.,16.,abs(pos.z))-.23*smoothstep(31.,32.,abs(pos.x));
 gl_FragColor=vec4(c,1.);
}`;
export function apron(renderer:T.WebGLRenderer,grain:T.Texture,hdr:boolean,soles:T.Matrix4[]=[]){
 const paint=new T.CanvasTexture(document.createElement('canvas'));
 const headlights=new T.CanvasTexture(document.createElement('canvas'));
 paint.flipY=headlights.flipY=false;paint.anisotropy=8;headlights.anisotropy=4;
 let selected=-1;
 function fit(model:number){
   if(model===selected)return;
   selected=model;markings(paint.image,soles,model);spill(headlights.image,model);
   paint.needsUpdate=headlights.needsUpdate=true;
 }
 fit(0);
 const plane=new T.PlaneGeometry(halfX*2,halfZ*2);plane.rotateX(-Math.PI*.5);
 const rt=new T.WebGLRenderTarget(8,8,{type:hdr?T.HalfFloatType:T.UnsignedByteType,
    generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
 const uniforms={
   grain:{value:grain},headlights:{value:headlights},paint:{value:paint},reflection:{value:rt.texture},
   inverseScreen:{value:new T.Vector2()},post:{value:bulbs},wet:{value:.8},
 };
 const material=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment});
 const mesh=new T.Mesh(plane,material);mesh.name='Pitch and aggregate';
 const flipY=new T.Matrix4().makeScale(1,-1,1).setPosition(0,site.y*2,0);
 const flipX=new T.Matrix4().makeScale(-1,1,1);
 const mirror=new T.PerspectiveCamera();mirror.matrixAutoUpdate=false;
 const size=new T.Vector2();
 function reflect(scene:T.Scene,cam:T.PerspectiveCamera,wet:number,quality:number){
   uniforms.wet.value=wet;
   renderer.getDrawingBufferSize(size);
   uniforms.inverseScreen.value.set(1/size.x,1/size.y);
   if(wet<.008)return;
   const scale=Math.min([.35,.51,.67][quality],1190/Math.max(size.x,size.y));
   rt.setSize(Math.ceil(size.x*scale),Math.ceil(size.y*scale));
   mirror.matrix.copy(flipY).multiply(cam.matrixWorld).multiply(flipX);
   mirror.projectionMatrix.copy(cam.projectionMatrix);
   mirror.projectionMatrix.elements[8]*=-1;mirror.projectionMatrix.elements[12]*=-1;
   mirror.near=cam.near;mirror.far=cam.far;
   mirror.updateMatrixWorld(true);
   mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
   const old=renderer.getRenderTarget();
   mesh.visible=false;
   try{renderer.setRenderTarget(rt);renderer.render(scene,mirror);}
   finally{mesh.visible=true;renderer.setRenderTarget(old);}
 }
 const field={headlights:uniforms.headlights,wet:uniforms.wet};
 return {mesh,reflect,field,fit,dispose(){
   mesh.removeFromParent();paint.dispose();headlights.dispose();plane.dispose();material.dispose();rt.dispose();
 }};
}
