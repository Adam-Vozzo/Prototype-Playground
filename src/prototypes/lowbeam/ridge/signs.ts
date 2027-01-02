import * as T from 'three';
import {ridge,spanIn,spanOut,sectors} from './route.ts';
import {enamel} from './enamel.ts';
import {Stock,up,type BeamUniforms,type Point} from './steel.ts';
import {airGLSL,type RidgeAir} from './air.ts';
import {headLight} from '../road.ts';

const paintMark=0x7e8381,frame=0x5a666a,aluminium=0xf1e7ce;
const signVary=/* glsl */`
varying vec3 p;
varying vec2 st;
varying vec3 face;
varying float retro;
`;
function enamelMaterial(air:RidgeAir,lights:BeamUniforms,plate:T.Texture){
 return new T.ShaderMaterial({
   side:T.DoubleSide,toneMapped:false,
   uniforms:{...air.u,plate:{value:plate},lampPos:lights.lampPos,lampSide:lights.lampSide,lampDir:lights.lampDir,high:lights.high},
   vertexShader:signVary+/* glsl */`
    attribute vec3 local;
    attribute float gain;
    void main(){
      p=position;st=uv;face=local;retro=gain;
      gl_Position=projectionMatrix*(modelViewMatrix*vec4(position,1.));
    }
   `,
   fragmentShader:signVary+headLight+airGLSL+/* glsl */`
   uniform sampler2D plate;
   void main(){
      vec4 signInk=texture2D(plate,st);
      if(signInk.a<.42) discard;
      vec3 n=normalize(cross(dFdx(p),dFdy(p)));
      vec3 v=normalize(ridgeEye()-p);
      float room=.31+.34*abs(n.x)+.27*max(0.,n.y);
      vec3 light=rKey*max(0.,dot(n,rSun))*smoothstep(-.012,.044,rSun.y);
      vec3 head=beam(p);
      float sheen=pow(max(0.,dot(v,n)),4.);
      float power=retro*(1.+.13*sin(p.x*.95-p.y*.94+p.z*.26));
      vec3 c;
      if(!gl_FrontFacing){
         c=vec3(.17,.186,.199)*(rSky*room+.61*light+head);
      }else{
         c=signInk.rgb*(light+room*rSky+head*.74+power*(.56+.61*sheen+head*1.62));
         if(face.z>.5&&dot(face.xy,face.xy)<.747){
           // A convex safety mirror. Bend the treeline and the lane toward
           // the rim. Reflections are a fitted sky and road, no live camera.
           vec2 lens=face.xy;
           vec3 r=reflect(-v,n);
           float y=1.68*lens.y+.59*dot(lens,lens)-.41*r.y;
           float hill=.17+.14*sin(lens.x*4.5+r.x*1.05)+.024*sin(lens.x*38.);
           vec3 forest=rSky*(.036+.066*step(.25,lens.x));
           vec3 sky=mix(ridgeMist(r),rSky*1.75,clamp(y+.16,0.,1.));
           vec3 env=mix(forest,sky,smoothstep(hill-.05,hill+.05,y));
           float road=abs(lens.x-.22*r.x-.21*cos(y*2.25));
           env=mix(env,rSky*.4,1.-smoothstep(-.15-y*.72,-.12-y*.72,road));
           env+=.35*vec3(1.,.52,.15)*max(0.,1.-abs(road)*34.)*smoothstep(.05,.33,-y);
           env+=rKey*pow(clamp(1.-distance(lens,vec2(.35,.42)),0.,1.),6.)*.86;
           c=env+.018+vec3(.12,.139,.155)*pow(max(0.,lens.y),2.);
         }
      }
      gl_FragColor=vec4(ridgeFog(c,p),1.);
   }
  `
 });
}

// One index range for the printed enamel, a separate batch for supports.
// A warning sign faces traffic upstream. Positive dir is the uphill lane.
export function createSigns(scene:T.Scene,air:RidgeAir,lights:BeamUniforms,steel:T.ShaderMaterial,night=false){
 const metal=new Stock(),sheet=enamel();
 const pos:number[]=[],uv:number[]=[],gain:number[]=[],index:number[]=[],local:number[]=[];
 const at=(s:number,x:number,y:number)=>ridge.at(s,x,y);
 function sign(name:string,centre:Point,r:Point,width:number,height:number,k=.25){
   const [x,y,w,h]=sheet.get(name);
   const n=pos.length/3;
   for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
     const p=centre.clone().addScaledVector(r,a*width*.5).addScaledVector(up,b*height*.5);
     pos.push(p.x,p.y,p.z);
     local.push(a,b,name==='mirror'?1:0);
     uv.push(x+(a+1)*.5*w,y+(1-b)*.5*h);gain.push(k);
   }
   index.push(n,n+1,n+2,n,n+2,n+3);
 }
 function bearing(s:number,dir:number,tilt=0){
   const f=ridge.frame(s);
   return f.r.clone().multiplyScalar(dir*Math.cos(tilt)).addScaledVector(f.f,Math.sin(tilt)*dir).setY(0).normalize();
 }
 function post(s:number,x:number,h:number,w=.114,color=paintMark){
   const a=at(s,x,-.22),b=a.clone().addScaledVector(up,h+.22);
   metal.beam(a,b,w,w,color,ridge.frame(s).f,1,0,true);
   metal.beam(a,at(s,x,.25),w*2.35,w*2.35,frame,ridge.frame(s).f,1,0,true);
 }
 function plaque(name:string,s:number,x:number,h:number,w:number,ht:number,dir:number,k=.35,tilt=0){
   const r=bearing(s,dir,tilt);
   const n=new T.Vector3().crossVectors(r,up);
   const base=at(s,x,0).addScaledVector(up,h);
   sign(name,base.clone().addScaledVector(n,.134),r,w,ht,k);
   return {base,n,r};
 }
 function board(name:string,s:number,x:number,h:number,w:number,ht:number,dir:number,k:number){
   const {base,r}=plaque(name,s,x,h,w,ht,dir,k);
   post(s,x,h+ht*.32);
   for(const side of [-1,1]){
     const axis=base.clone().addScaledVector(up,side*ht*.29);
     metal.beam(axis.clone().addScaledVector(r,-w*.443),axis.clone().addScaledVector(r,w*.443),.16,.066,frame);
   }
 }
 ridge.turns.forEach((turn,i)=>{
   const {radius,start,end,arc}=turn,signum=Math.sign(arc);
   const tight=radius<96,hairpin=Math.abs(arc)>=130;
   for(const dir of [1,-1]){
      const s=(dir>0?start:end)-dir*(hairpin?104:tight?88:61);
      if(s>=spanIn&&s<spanOut)continue;
      const x=-dir*5.353;
      const type=Number(hairpin)*2+Number(dir*signum>0);
      const w=hairpin?1.34:1.13;
      const h=2.38;
      post(s,x,2.72,.104);
      plaque('turn'+type,s,x,h,w,w,dir,.46);
      plaque('id'+(dir>0?i:19-i),s,x,h-w*.5-.191,.716,.296,dir,.34);
      if(tight&&(s+dir*32>spanOut||s+dir*32<spanIn)){
        const q=s+dir*(hairpin?54:38);
        board('km1',q,x,1.676,.887,.361,dir,.25);
      }
   }
   if(radius>135) return;
   const x=-5.352*signum,mid=(start+end)*.5;
   const num=hairpin?4:tight?3:2;
   for(let j=0;j<num;j++){
      const r=(j+.5)/num;
      for(const dir of [1,-1]){
        // A fan of two one-sided arrows. The tilt lets the far arrows
        // describe the whole path as the driver comes over the crest.
        const s=mid-dir*(r*.39+.015)*(end-start);
        const tilt=-signum*dir*(.28+.47*(1-r));
        post(s,x,1.767,.118);
        plaque('arrow'+Number(signum*dir>0),s,x,1.57,.737,.697,dir,.415,tilt);
      }
   }
   if(hairpin||tight){
     post(mid,x,2.93,.133,0xe36623);
     const side=-signum;
     for(const dir of [1,-1]){
       const p=at(mid,x,2.825).addScaledVector(ridge.frame(mid).f,dir*.578);
       metal.beam(at(mid,x,2.775),p,.078,.081,0xe56928);
       const r=bearing(mid,-dir,-side*dir*.52);
       sign('mirror',p.clone().addScaledVector(new T.Vector3().crossVectors(r,up),.083),r,.938,.938,.325);
     }
   }
 });
 for(const [s,i] of [[152,0],[627,1],[1196,2],[2098,3],[3251,5],[3889,6],[4786,7],[5439,8]]){
   const width=Math.min(2.86,1.03+sectors[i][1].length*.151);
   // Avoid doorways on the shop side and keep the sea open on the crest.
   const side=i===1||i===7?1:-1;
   const x=side*(5.22+width*.256);
   board('area'+i,s,x,2.19,width,width*.375,1,.272);
   plaque('area'+i,s,x,2.19,width,width*.375,-1,.272);
 }
 for(const [s,dir] of [[2856,1],[3214,-1]]){
   board('kite',s,-dir*5.84,2.22,2.93,1.395,dir,.23);
 }
 for(const s of [468,1378,2376,3602,4668,5301]){
   const dir=(s%4===0)?-1:1;
   const x=-5.292*dir;
   post(s,x,2.51);plaque('shield',s,x,2.19,.797,.797,dir,.3);
 }
 if(!night)for(let i=1;i<4;i++)for(const side of [-1,1]){
   const s=i*1500,dir=-side,x=side*(i===2?5.248:5.4);
   board('split'+(dir>0?i:4-i),s,x,2.096,2.073,.773,dir,.43);
   const k=at(s,x,2.626);
   metal.beam(k.clone().addScaledVector(up,-.15),k,.22,.2,0xa3fcdc,ridge.frame(s).f,1,2.4,true);
 }
 if(!night)for(const z of [0,6000]){
   const f=ridge.frame(z);
   const advance=z>0?1:-1;
   for(const s of [-1,1]){
     const x=s*5.261;
     for(const dz of [-.246,.246]){
        post(z+dz,x,6.895,.168,frame);
        metal.beam(at(z+dz,-5.53,5.389),at(z+dz,5.53,5.389),.137,.147,paintMark);
        metal.beam(at(z+dz,-5.53,6.804),at(z+dz,5.53,6.804),.138,.147,paintMark);
     }
     for(let k=0;k<10;k++){
       metal.beam(at(z+.234,x,.43+k*.627),at(z-.234,x,1.058+k*.627),.087,.089,frame);
     }
     metal.beam(at(z,x,4.338),at(z,x*.76,5.391),.214,.154,aluminium);
     metal.beam(at(z-.282,x,4.086),at(z+.282,x,4.086),.134,.115,0xc4ffc8,f.f,1,1.135,true);
   }
   for(const dir of [1,-1]){
     const win=dir===advance;
     const p=at(z-dir*.365,0,6.094);
     sign('line'+Number(win),p,bearing(z,dir),10.752,1.32,.44);
     for(const side of [-1,1]){
       sign('flag',at(z-dir*.41,side*5.286,2.588),bearing(z,dir),.903,1.556,.409);
       const x=side*3.75;
       metal.beam(at(z-dir*.336,x,5.263),at(z-dir*.336,x*.67,5.263),.253,.067,0xffe2bc,up,1,2.68,true);
     }
   }
 }
 const g=new T.BufferGeometry();
 for(const [name,vertices,n] of [['position',pos,3],['uv',uv,2],['gain',gain,1],['local',local,3]] as const){
   g.setAttribute(name,new T.Float32BufferAttribute(vertices,n));
 }
 g.setIndex(index);g.computeBoundingSphere();
 const m=enamelMaterial(air,lights,sheet.texture);
 const faces=new T.Mesh(g,m);
 faces.name='Nami Pass / enamel and curve markers';
 const supports=new T.Mesh(metal.geometry(),steel);
 supports.name='Nami Pass / race control and sign posts';
 scene.add(supports,faces);
 return {dispose(){
   faces.removeFromParent();supports.removeFromParent();
   m.dispose();g.dispose();supports.geometry.dispose();sheet.texture.dispose();
 }};
}
