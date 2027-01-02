import * as T from 'three';
import {clamp,smooth} from '../route.ts';
import {headLight} from '../road.ts';
import {airGLSL, type RidgeAir} from './air.ts';
import {ridge,spanIn,spanOut,summit,apron} from './route.ts';
import {edgeAt} from './edge.ts';
import {models} from '../chassis.ts';
import {tyreFootGLSL} from '../cars/tyre-foot.ts';
import type {Drive} from '../drive.ts';

// Warm practicals authored in the village, in the ascending road frame.
export const frontage=[
 [28,-6.68,1.43,0xb8eeff],[654,-6.62,4.72,0xffbd72],[748,-6.62,4.72,0xffcc84],
 [873,-6.68,2.42,0xff8e40],[952,-6.68,1.43,0xb8eeff],[1112,-6.62,4.72,0xffd390],
 [2893,0,8.45,0xe19454],[2932,0,13.2,0xe19454],[2971,0,8.45,0xe19454],
 [3101,0,8.45,0xe19454],[3140,0,13.2,0xe19454],[3179,0,8.45,0xe19454],
 [5030,-6.68,1.59,0xffab54],[5932,-6.68,1.43,0xb8eeff]
] as const;

const surface=/* glsl */`
varying vec3 vP,vN;
varying vec2 vRoad;
varying vec4 vTurn,vEdge;
varying vec3 vLight;
varying vec2 vShade;
`;
const vertex=surface+/* glsl */`
attribute vec4 turn,guard;
attribute vec3 lightPool;
attribute vec2 shade;
void main(){
 vP=position;vN=normal;vRoad=uv;vTurn=turn;vEdge=guard;vLight=lightPool;vShade=shade;
 gl_Position=projectionMatrix*(modelViewMatrix*vec4(position,1.));
}`;
const markings=/* glsl */`
uniform sampler2D gravel;
float stripe(float d,float w,float px){
 return (1.-smoothstep(max(0.,w-px),w+px,abs(d)))*min(1.,w/max(px,.001));
}
float cell(float x,float period){return mod(x+.5*period,period)-.5*period;}
struct Road {
 vec3 albedo;
 float film,polish,paint;
 vec2 ripple;
};
Road pavement(){
 float x=vRoad.x,y=vRoad.y;
 vec2 px=clamp(fwidth(vRoad)*.63,.001,1.);
 vec4 fine=texture2D(gravel,vRoad*vec2(.42,.31));
 vec4 stone=texture2D(gravel,vRoad*vec2(.114,.081)+.168);
 vec4 lengthwise=texture2D(gravel,vRoad*vec2(.63,.009));
 vec4 shift=texture2D(gravel,vRoad*vec2(.024,.013)-.127);
 float ax=abs(x);
 float wheel=abs(abs(ax-2.07)-.77);
 float trail=1.-smoothstep(.06,.59,wheel+(lengthwise.g-.5)*.32);
 float bank=smoothstep(4.13,4.75,ax);
 float apron=smoothstep(4.79-px.x,4.79+px.x,ax);
 float flow=mix(1.,.52,trail)*(.67+.42*shift.g+.27*lengthwise.g);
 float damp=clamp(rWet*(.45+flow*.87)+.63*(stone.g-.5)+.46*(fine.g-.5)-.26,0.,1.);
 float channel=smoothstep(4.44,4.81,ax)*smoothstep(.51,.71,shift.g);
 float film=clamp(damp+channel*rWet*.34,0.,1.);
 float split=stripe(ax-4.81,.017,px.x)+stripe(ax-5.17,.012,px.x);
 split+=stripe(cell(y,2.),.009,px.y)*apron;
 float orange=stripe(x+(fine.r-.5)*.033,.074,px.x);
 float white=stripe(ax-4.24+(fine.b-.5)*.044,.069,px.x);
 float shoulder=stripe(ax-4.48,.256,px.x);
 // Hairpin cues are confined to the approach lane. Grooves get integrated
 // over the footprint of a pixel so they never reverse direction at speed.
 float outside=step(0.,x*vTurn.z);
 float arrow=abs(cell(y-vTurn.z*abs(ax-2.10)*.45,9.));
 float chevron=stripe(arrow,.18,px.y+px.x*.53)*stripe(ax-2.10,1.44,px.x);
 white+=chevron*abs(vTurn.z)*outside;
 float arc=abs(vTurn.x),tip=1.-smoothstep(12.,26.,abs(vTurn.y));
 float inside=step(0.,x*vTurn.x);
 float crown=shoulder*inside*tip*arc;
 float block=smoothstep(-px.y,px.y,cell(y,3.))*crown;
 white=max(white,block);
 float hatch=cell(y,5.3);
 float dash=stripe(ax-3.75,.105,px.x)*stripe(hatch,1.21,px.y)*arc*inside;
 white=max(white,dash*.9);
 float grooves=stripe(cell(x,.038),.004,px.x)*arc*vTurn.w;
 float cross=mix(min(abs(y),abs(y-6000.)),1000.,rEstuary);
 if(rEstuary>.5 && y>=5979.){
   if(x<0.)white*=step(4.,mod(y,6.));
   // Foot crossing to the sea rail, aligned to the gap at 6016..6020.
   float walk=stripe(y-6018.,1.42,px.y);
   white=max(white,walk*stripe(cell(x,.9),.221,px.x));
   orange*=1.-walk;
 }
 white=max(white,stripe(cross,.17,px.y)*(1.-bank));
 float variation=.83+.71*(fine.r-.5)+.49*(stone.r-.5)+.22*(shift.g-.5)+.37*(fine.g-.5);
 float seam=stripe(cell(y-3.,107.),.029,px.y);
 float slab=step(2880.,y)*step(y,3192.);
 float joint=stripe(cell(y-2880.,104.),.118,px.y)*slab;
 float stud=stripe(ax-4.10,.057,px.x)*stripe(cell(y,12.),.095,px.y);
 float drive=.83-.13*trail+.2*lengthwise.g-.36*bank-.31*grooves;
 vec3 mat=mix(vec3(.097,.102,.113)*drive,vec3(.18,.179,.162)*(.86+.24*stone.g),apron);
 mat=mix(mat,vec3(.15,.064,.04)*(.61+.3*lengthwise.g),arc*clamp(vTurn.w,.0,1.)*.6*(1.-bank));
 mat=mix(mat,vec3(.92,.399,.064),orange);
 mat=mix(mat,vec3(.88,.276,.054),max(0.,crown-block));
 mat=mix(mat,vec3(.78,.824,.809),clamp(white,0.,1.)*(.68+.29*fine.g));
 mat*=clamp(1.-seam*.43-split*.82-joint*.76,.13,1.)*max(.16,variation);
 mat=mix(mat,vec3(.98,.7,.31),stud);
 mat*=1.-.52*film;
 float polish=clamp(.31+.55*film+.22*trail+.15*joint-.35*apron,0.,1.);
 vec2 ripple=(fine.rb-.5)*vec2(.041,.078)+(stone.bg-.5)*vec2(.041,.108)+(lengthwise.gb-.5)*vec2(.021,.079);
 return Road(mat,film,polish,clamp(.69*orange+white+.61*crown+stud,0.,1.),ripple);
}
`;

const fragment=surface+airGLSL+headLight+markings+tyreFootGLSL+/* glsl */`
uniform vec4 player;
uniform vec2 facing;
uniform vec4 car;
uniform vec3 sunLocal;
float post(float y,float width,float softness){
  return 1.-smoothstep(max(.0,width-softness),width+softness,abs(y));
}
// Intersect each sun ray with the folded rail profile in the road's
// ascending frame. A widening penumbra keeps distant cables from crawling.
float shadowRail(vec3 n,vec2 slopePx){
  vec3 side=normalize(vec3(vEdge.x,0.,vEdge.y));
  float dx=dot(side,rSun),dy=dot(n,rSun),dz=dot(cross(n,side),rSun);
  float dist=5.07-sign(dx)*vRoad.x,t=dist/max(abs(dx),.04);
  float edge=dx<0.?vEdge.z:vEdge.w;
  if(t<0.||t>44.||edge<.45||dy<-.01)return 0.;
  float h=dy*t;
  float s=vRoad.y+dz*t;
  float sigma=.019+.007*t+slopePx.x*.09;
  float filterW=.032+.005*t+min(.68,slopePx.y)*.53;
  float posts=post(cell(s-.08,4.),.083,filterW)*(.15/(.15+filterW));
  float shade=0.;
  if(edge<1.5){
    shade=max(post(h-.557,.183,sigma),posts);
  }else if(edge<2.5){
    shade=max(post(h-.677,.139,sigma),max(1.-smoothstep(.24-sigma,.25+sigma,h),
            post(cell(s-.192,2.),.204,filterW)));
  }else if(edge<3.5){
    shade=max(posts,max(1.-smoothstep(.16-sigma,.17+sigma,h),
      post(cell(h-.299,.157),.026,sigma)*(.039/(.039+sigma))*smoothstep(.199,.287,h)));
  }else{
    float q=s-2880.;
    posts=post(cell(q,3.25),.097,filterW);
    float rails=max(post(h-.8,.075,sigma),max(post(h-.31,.049,sigma),post(h-.527,.04,sigma)));
    shade=max(posts,max(rails,1.-smoothstep(.164-sigma,.197+sigma,h)));
    float girder=s+.55*dz/max(.04,abs(dx));
    float z=mod(girder-2880.,208.);
    if(z<104.&&girder<3192.&&girder>=2880.){
      float y=h+.55*dy/max(.04,abs(dx));
      float a=min(z,104.-z),b=clamp((a+13.)/13.,1.,4.);
      float crown=13.86-.493*(4.-b)*(4.-b);
      float support=post(cell(z,13.),.206,filterW)*smoothstep(10.,12.9,a);
      float brace=post(a<13.?a-y*1.38:cell(a+y*13./crown,13.),.31,filterW);
      shade=max(shade,max(support,brace));
    }
  }
  return clamp(shade*(1.-smoothstep(.77,.94,h))*(1.-smoothstep(24.,44.,t)),0.,1.);
}
float underbody(vec2 v,vec2 dims,float r,float feather){
 vec2 delta=abs(v)-dims+r;
 float d=length(max(delta,vec2(0.)))+min(0.,max(delta.x,delta.y))-r;
 return 1.-smoothstep(-feather*.27,feather,d);
}
float castBody(vec2 p,vec2 dims,float bottom,float top){
 vec2 direction=sunLocal.xy/dims;
 float h=1./max(.035,sunLocal.z);
 float t=clamp(-dot(p/dims,direction)/max(.00001,dot(direction,direction)),bottom*h,top*h);
 return underbody(p+t*sunLocal.xy,dims,.21,.09+t*.036);
}
void main(){
 Road mat=pavement();
 vec3 n=normalize(vN);
 vec3 V=normalize(ridgeEye()-vP);
 float grazing=1.-clamp(dot(n,V),0.,1.);
 vec3 ray=reflect(-V,n);
 float rough=clamp(1.13-mat.polish,.09,.94);
 float wet=mat.film*rWet;
 vec3 beams=beam(vP)*mix(.73,.31,rDawn);
 float daylight=smoothstep(-.011,.044,rSun.y);
 float sun=smoothstep(-.049,.064,rSun.y-vShade.y+(mat.ripple.y+.18*mat.ripple.x)*.93)*daylight;
 vec2 rear=(vRoad-player.xy)*facing;
 vec2 body=mat2(car.z,-car.w,car.w,car.z)*rear;
 float foot=0.,shadow=0.;
 if(abs(body.y)<44.){
   vec2 dims=car.xy;
   float small=underbody(body,dims-vec2(.05,.11),.22,.25);
   float broad=underbody(body,dims+vec2(.04,.04),.51,.75);
   foot=1.-(1.-.948*small)*(1.-.56*broad);

   vec2 roof=body+vec2(0.,.2);
   shadow=max(castBody(body,dims,.094,.89),castBody(roof,dims*vec2(.86,.58),.78,1.33));
   shadow*=smoothstep(-.01,.054,sunLocal.z);
 }
 float rail=shadowRail(n,fwidth(vRoad));
 float rim=smoothstep(4.22,5.21,abs(vRoad.x));
 sun*=(1.-shadow)*(1.-rail*.95);
 vec3 sky=rSky*(.72+.21*n.y)*vShade.x;
 float cosine=max(0.,dot(n,rSun));
 vec3 key=rKey*sun*(.063+cosine*1.36);
 float bright=dot(vLight,vec3(.3,.57,.13));
 vec3 rgb=mat.albedo*(sky+key+beams+vLight);
 rgb+=mat.paint*beams*.094;
 vec3 haze=mix(ridgeMist(ray),rSky,smoothstep(0.,.65,ray.y));
 float glaze=wet*wet*(.12+.53*pow(grazing,5.))+.026*pow(grazing,6.);
 rgb+=haze*glaze*vShade.x;
 vec2 delta=mat.ripple*(.22+.81*rough);
 vec3 normaliseRay=normalize(ray+vec3(delta.x,delta.y,-delta.x*.51));
 float slit=length(normaliseRay.xz-rSun.xz);
 float path=1./(1.+pow(slit/(.022+.139*rough),2.)+pow(abs(normaliseRay.y-rSun.y)/(.044+.136*rough),2.));
 rgb+=rKey*sun*path*path*(.095+1.81*wet)*grazing;
 rgb+=vLight*bright*(.5*wet+.018);
 rgb*=(1.-foot)*(1.-.185*shadow)*(1.-.36*rim)*(1.-.13*rail);
 float y=body.y+2.17;
 float halo=max(0.,1.-abs(y+.93)/3.);
 float x=abs(body.x)-.68;
 rgb+=vec3(1.,.018,.005)*player.w*(.051+.43*player.z)*(.27+.91*wet)*halo*halo/(1.+x*x*6.);
 rgb*=tyreFoot(body,car.x);
 gl_FragColor=vec4(ridgeFog(rgb,vP),1.);
}
`;

export type RoadShade=(s:number,x:number,p:T.Vector3)=>[number,number];
function course(shade:RoadShade){
 const pos:number[]=[],norm:number[]=[],uv:number[]=[],turn:number[]=[],pool:number[]=[],shadeValues:number[]=[],guards:number[]=[],index:number[]=[];
 const edge=[-5.45,-5.45,-4.8,-3,-1.6,0,1.6,3,4.8,5.45,5.45];
 const width=edge.length;
 const tint=new T.Color(),source=new T.Color(),p=new T.Vector3();
 let k=0;
 for(let s=-apron;s<=summit+apron;s+=2){
   const f=ridge.frame(s);
   let arc=0,apex=80,groove=0,arrows=0;
   for(const c of ridge.turns){
     if(s>=c.start&&s<=c.end){
       arc=Math.sign(c.arc)*smooth(Math.min(s-c.start,c.end-s)/11);
       apex=s-(c.end+c.start)*.5;groove=clamp((115-c.radius)*.04);
     }
     if(c.radius<102){
       if(s>c.start-81&&s<c.start-4)arrows=-smooth(Math.min(s-c.start+81,c.start-s-4)/5);
       if(s<c.end+81&&s>c.end+4)arrows=smooth(Math.min(c.end+81-s,s-c.end-4)/5);
     }
   }
   for(let i=0;i<width;i++){
     const x=edge[i],side=i===0||i===width-1;
     ridge.at(s,x,side?(s>=spanIn&&s<=spanOut?-.6:-1.48):0,p);
     pos.push(p.x,p.y,p.z);uv.push(x,s);
     norm.push(f.u.x,f.u.y,f.u.z);
     tint.setRGB(0,0,0);
     for(const [at,a,h,c] of frontage){
       if(Math.abs(at-s)>30)continue;
       const d=(x-a)**2+(s-at)**2+h*h;
       tint.add(source.set(c).multiplyScalar((.8+1.18*h)*h/(d+1)*smooth((30-Math.abs(at-s))/8)));
     }
     pool.push(tint.r,tint.g,tint.b);
     turn.push(arc,apex,arrows,groove);
     guards.push(f.r.x,f.r.z,edgeAt(s,-1),edgeAt(s,1));
     shadeValues.push(...shade(s,x,p));
     if(s<summit+apron&&i<width-1)index.push(k,k+1,k+width,k+width,k+1,k+width+1);
     k++;
   }
 }
 const g=new T.BufferGeometry();
 for(const [name,data,size] of [['position',pos,3],['normal',norm,3],['uv',uv,2],['turn',turn,4],['guard',guards,4],['lightPool',pool,3],['shade',shadeValues,2]] as const)g.setAttribute(name,new T.Float32BufferAttribute(data,size));
 g.setIndex(index);
 return g;
}
export function createPavement(scene:T.Scene,air:RidgeAir,grain:T.Texture,shade:RoadShade){
 const u={...air.u,car:{value:new T.Vector4()},sunLocal:{value:new T.Vector3()},gravel:{value:grain},player:{value:new T.Vector4()},facing:{value:new T.Vector2(1,1)},
   lampPos:{value:new T.Vector3()},lampDir:{value:new T.Vector3()},lampSide:{value:new T.Vector3()},high:{value:0}};
 const geometry=course(shade);
 const material=new T.ShaderMaterial({uniforms:u,vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide,toneMapped:false});
 const mesh=new T.Mesh(geometry,material);mesh.name='Nami Pass / road cut and wet seal';scene.add(mesh);
 function update(d:Drive,road=d.rally!.road,at=d.s,visible=true){
   const s=road.world(at),sign=road.descending?-1:1;
   const from=Math.max(-apron,Math.floor((s-1360)/2)*2),to=Math.min(d.freeway?6030:summit+apron,Math.ceil((s+1360)/2)*2);
   geometry.setDrawRange((from+apron)*30,(to-from)*30);
   u.facing.value.set(sign,sign);
   u.player.value.set(sign*d.x,visible?s:-10000,d.brake,+visible);
   const frame=road.frame(at);
   const cos=Math.cos(d.yaw),sin=Math.sin(d.yaw);
   const light=air.u.rSun.value,dx=light.dot(frame.r),dz=light.dot(frame.f);
   u.sunLocal.value.set(dx*cos+dz*sin,dz*cos-dx*sin,light.dot(frame.u));
   u.car.value.set(models[d.car].half,models[d.car].nose,cos,sin);
   const f=road.tangent(at,u.lampDir.value).applyAxisAngle(frame.u,d.yaw*(d.freeway?1:.76));
   u.lampSide.value.crossVectors(f,frame.u).normalize();
   road.at(at,d.x,.675,u.lampPos.value).addScaledVector(f,d.car===2?1.44:1.81);
   if(!visible)u.lampPos.value.y=-10000;
   u.high.value=smooth((d.speed-21)/27);
 }
 return {update,mesh,lights:u,dispose(){
   mesh.removeFromParent();material.dispose();geometry.dispose();
 }};
}
