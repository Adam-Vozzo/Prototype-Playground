import * as T from 'three';
import {features,hosts,lamps,halfX,halfZ,site} from './layout.ts';
import {randomStream} from '../route.ts';

// This texture contains linework and contact occlusion in different channels.
// A crack in the road surface can cut through either coat of paint in the
// material. It never cuts through the shadow from a parked vehicle.
function markings(){
 const canvas=document.createElement('canvas');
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
 c.strokeStyle='#000';c.lineWidth=.06;
 // Slab joints and a few tyre arcs through the painted chevrons.
 for(let i=0;i<61;i++){
   const x=rnd()*60-30,z=rnd()*30-15;
   c.strokeStyle='rgba(0,0,0,'+(.08+rnd()*.4)+')';
   c.lineWidth=.1+rnd()*.18;c.beginPath();c.arc(x,z,2+rnd()*4,1.7,2.02+rnd()*2.3);c.stroke();
 }
 c.globalCompositeOperation='lighter';
 for(const [i,p] of features.entries())work(p.x,p.z,p.yaw,()=>{
   const w=p.width,d=p.depth;
   for(let j=0;j<14;j++){
     const k=j/13,expand=(1-k)**2;
     c.fillStyle='rgb(0,0,'+(i===0?17:16)+')';
     c.beginPath();
     c.roundRect(-w*.49-.91*expand,-d*.48-.74*expand,w*.98+1.82*expand,d*.96+1.48*expand,.35+.61*expand);c.fill();
   }
   if(i===0||i===2)return;
   for(const x of [-1,1])for(const z of [-1,1]){
     c.fillStyle='#000066';
     c.beginPath();c.ellipse(x*w*.437,z*d*.29,.175,.294,0,0,Math.PI*2);c.fill();
   }
 });
 for(const {person:p} of hosts)work(p.x,p.z,p.yaw,()=>{
   for(const a of [-1,1]){
     const g=c.createRadialGradient(a*.116,0,.02,a*.116,-.09,.36);
     g.addColorStop(0,'#0000de');g.addColorStop(1,'#000000');
     c.fillStyle=g;c.fillRect(-.71,-.84,1.42,1.42);
   }
 });
 const map=new T.CanvasTexture(canvas);
 map.flipY=false;map.anisotropy=8;
 return map;
}
// Stationary lamps contribute to the whole apron. Their diffuse field is
// laid out once at 8 cm resolution. The moving specular and streak images
// still come from the live reflection. This avoids 40 lamps per fragment.
function spill(){
 const surface=document.createElement('canvas');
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
   for(const v of [-1,1]){
     const x=v*.626,d=f.depth/2;
     const warm=i===4||i===6||i===12;
     patch(x,d+.31,.934,1.53,'#931509',.24);
     patch(x,d+.08,.38,.56,'#b3250c',.21);
     patch(x,-d-1.26,1.46,2.83,warm?'#74542a':'#555f74',.37);
     patch(x,-d-3.7,1.82,3.92,warm?'#251b0d':'#141d2b',.19);
   }
   c.restore();
 }
 patch(-21.55,-8.31,5.21,4.57,'#bf7538',.35);
 patch(-20.34,-8.7,1.98,3.16,'#3a7d8a',.44);
 patch(9.44,12.6,2.33,2.09,'#36766b',.33);
 const image=new T.CanvasTexture(surface);image.flipY=false;image.anisotropy=4;return image;
}
const vertex=/* glsl */`
varying vec3 pos;
varying vec3 eye;
void main(){
 pos=position;
 vec4 p=modelMatrix*vec4(position,1.);
 eye=cameraPosition-p.xyz;
 gl_Position=projectionMatrix*(viewMatrix*p);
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
 float dist=length(eye);
 vec3 grit=texture2D(grain,xy*.178).rgb;
 vec3 noise=texture2D(grain,xy*.046).rgb;
 vec3 tarnish=texture2D(grain,xy*.014).rgb;
 float humidity=(noise.g*.26+tarnish.g*.55+grit.g*.19);
 float puddle=smoothstep(.475,.64,humidity)*smoothstep(.16,.93,wet);
 vec3 road=texture2D(paint,xy/vec2(64.,32.)+.5).rgb;
 float occlusion=road.b;
 vec2 wear=road.rg*(1.-smoothstep(.56,.93,noise.r*.57+grit.b*.43));
 vec2 cell=abs(fract((xy+vec2(4.25,3.9))/vec2(8.,8.))-.5);
 float joint=1.-smoothstep(.002,.004+fwidth(cell.x)*.55,min(cell.x,cell.y));
 float mottled=.45+.42*grit.r+.36*grit.b+.47*(noise.g-.34)+.44*(tarnish.b-.5);
 float stones=mix(mottled,.74+.28*mottled,puddle);
 vec3 reflectance=vec3(.031,.035,.039)*stones+
  vec3(.38,.394,.4)*wear.r+vec3(.48,.23,.021)*wear.g;
 vec3 beam=texture2D(headlights,xy/vec2(64.,32.)+.5).rgb;
 vec3 light=lighting(pos)*1.36+vec3(.065,.106,.135);
 vec2 cart=vec2(-22.9,-8.64)-xy;
 light+=vec3(1.03,.61,.24)*8./(3.+dot(cart,cart));
 vec3 c=reflectance*(light*(.72-.15*wet)+beam*3.4)*(1.-occlusion*.976);
 c+=beam*(.034+.113*wet)*grit.r*(1.-occlusion*.96);
 vec2 uv=gl_FragCoord.xy*inverseScreen;
 uv.x=1.-uv.x;
 float grazing=pow(1.-max(0.,dx.y),4.);
 vec2 big=texture2D(grain,xy*.033).gb-.5;
 vec2 small=texture2D(grain,xy*vec2(.17,.295)).br-.5;
 vec2 bend=(big*.013+small*.021+(grit.rb-.5)*.026)*(1.-puddle*.81);
 vec2 st=clamp(uv+bend*vec2(.36,1.3),.002,.998);
 float blur=clamp(.58+humidity*.52+noise.b*.89-puddle*1.55,.13,2.7);
 vec3 image=texture2D(reflection,st,blur).rgb;
 float coat=wet*(.031+.28*grazing+.115*puddle);
 coat*=1.-occlusion*.974;
 coat*=clamp(.53+.76*grit.g+.31*noise.r,.53,1.25);
 c+=image*coat;
 c+=(grit.g*.5+grit.r*.5)*light*.005*wet;
 c*=1.-.41*joint;
 c*=1.-.34*smoothstep(15.,16.,abs(pos.z))-.23*smoothstep(31.,32.,abs(pos.x));
 gl_FragColor=vec4(c,1.);
}`;
export function apron(renderer:T.WebGLRenderer,grain:T.Texture,hdr:boolean){
 const paint=markings(),headlights=spill();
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
 return {mesh,reflect,dispose(){
   mesh.removeFromParent();paint.dispose();headlights.dispose();plane.dispose();material.dispose();rt.dispose();
 }};
}
