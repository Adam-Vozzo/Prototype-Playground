import * as T from 'three';
import { createSigns } from './signs.ts';
import { MeshWriter } from './roadworks.ts';
import { tubeGL, tunnelSection, tubePower } from './tubes.ts';
import { lanternBridge, overpass } from './structures.ts';
import { route, span, HALF, mod } from './route.ts';
import { headLight, type createRoad } from './road.ts';

const vs=/* glsl */`
attribute vec3 street;
attribute vec4 coat;
varying vec3 data;
varying vec3 point;
varying vec3 pigment;
varying float type;
void main(){
 data=street;point=position;pigment=coat.rgb;type=coat.a;
 gl_Position=projectionMatrix*(modelViewMatrix*vec4(position,1.));
}`;
const fs=/* glsl */`
varying vec3 data;
varying vec3 point;
varying vec3 pigment;
varying float type;
uniform sampler2D grain;
uniform float fogDensity;
uniform vec3 fogColor;
${headLight}
${tubeGL}
float stripe(float q,float w,float f){
 return 1.-smoothstep(w,w+max(.001,f),abs(fract(q+.5)-.5));
}
void main(){
 float dist=length(point-cameraPosition);
 float x=data.x,y=data.y,s=data.z;
 float b=floor(s/144.);
 float tunnel=step(20.,b)*(1.-step(25.,b))+step(34.,b)*(1.-step(36.,b));
 float cool=clamp(tunnel+step(10.,b)*(1.-step(15.,b))+.22,0.,1.);
 vec3 key=mix(vec3(1.,.395,.108),vec3(.65,.87,1.),cool);
 float phase=mod(s-8.+mix(18.,6.,tunnel),mix(36.,12.,tunnel))-mix(18.,6.,tunnel);
 float power=1.;
 if(tunnel>.5){key=circuitColour(s);power=circuitPower(s,x);}
 float dy=y-mix(8.3,5.91,tunnel);
 float dx=abs(x)-4.85;
 float a=max(1.,dy*dy+dx*dx+phase*phase);
 float akey=(27.-tunnel*14.)/(13.+a);
 float fog=1.-exp(-fogDensity*fogDensity*dist*dist);
 if(type<-.5){
  vec3 emit=type<-1.5?pigment:key*pigment;
  gl_FragColor=vec4(mix(emit,fogColor,fog),1.);
  return;
 }
 vec3 N=normalize(cross(dFdx(point),dFdy(point)));
 vec2 uv=vec2(s,y+x*.25);
 vec3 g=texture2D(grain,uv*.086).rgb;
 vec3 w=texture2D(grain,uv*vec2(.51,.051)).rgb;
 float seams=stripe(s*.278,.005,fwidth(s)*.19);
 float spot=smoothstep(.53,.84,w.g);
 float dirt=.72+g.r*.21+.27*g.g+.13*w.b-.23*spot;
 float tint=1.;
 float ao=1.;
 float spec=.048;
 float patina=0.;
 float mortar=0.;
 float facet=0.;
 vec3 reflColor=vec3(0.);
 if(type<.5){
   float bolt=length(vec2(fract(s*.56+.5)-.5,fract(y*1.62+.7)-.5));
   ao*=.55+.45*smoothstep(0.,.45,y);
   dirt*=1.-.2*seams-.24*(1.-smoothstep(.012,.032,bolt));
   dirt*=1.-.34*pow(max(0.,1.-abs(y-.89)),8.)*w.g;
 }else if(type<1.5){
   float ribs=sin(y*86.);
   float panels=stripe(y*1.45,.035,fwidth(y)*.7);
   dirt*=.85+.17*ribs*(1.-smoothstep(15.,52.,dist))-.21*panels;
   dirt*=1.-.24*seams;
   ao*=.78+.22*smoothstep(1.,2.3,y);
   spec=.27;
 }else if(type<2.5){
   vec2 cell=vec2(s*1.83,y*3.12);
   vec2 joint=abs(fract(cell+.5)-.5);
   vec2 fw=max(fwidth(cell),vec2(.0003));
   vec2 grid=(1.-smoothstep(vec2(.004),fw+.009,joint))*(1.-smoothstep(vec2(.13),vec2(.67),fw));
   mortar=max(grid.x,grid.y);
   vec2 row=floor(cell);
   facet=fract(23.197*fract(dot(row,vec2(.11257,.451246))));
   float drops=smoothstep(.39,.94,texture2D(grain,vec2(s*.2,y*.009)).b*.53+w.g*.72);
   patina=clamp((2.41-y)*.55+g.r*.36-.15,0.,1.);
   tint=.95+.093*facet;
   dirt*=1.-.46*mortar-.26*patina-.28*drops-.13*seams;
   ao*=.53+.47*smoothstep(1.,1.42,y);
   spec=.48;
 }else if(type<3.5){spec=.42; dirt=.84+.12*spot+.13*g.r;}
 else if(type<4.5){spec=.16;dirt*=.6+.45*w.r;}
 else if(type<5.5){reflColor=beam(point)*1.1;spec=.31;}
 else {
   // Architectural light is evaluated in station space. The tower wash
   // starts above the deck and dies off below the fixtures on the crosshead.
   float tower=min(abs(s-1656.),abs(s-2016.));
   float l=abs(x);
   float high=smoothstep(35.,74.,y);
   vec3 lit=vec3(.053,.087,.145)*(.78+max(0.,N.y)*.5);
   if(type<8.5){
     float reach=1./(1.+tower*tower*.0016);
     float side=abs(N.y)*.22+abs(dot(N,vec3(1.,0.,0.)))*.27;
     float wash=.21+.39*reach+.51*exp(-abs(y-18.)*.12)+.32*high;
     vec3 spot=mix(vec3(.56,.70,.85),vec3(.095,.54,1.24),high);
     if(type<6.5)lit+=spot*wash*(.47+side);
     else if(type<7.5)lit+=spot*(.36+.22*reach)+vec3(.33,.23,.18)*exp(-abs(y-6.)*.4);
     else lit+=spot*(.097+.28*reach);
     lit+=key*akey*.65+beam(point)*.34;
   }else{
     // The deep girders shade the road-facing flange of the flyover.
     float nearLamp=1./(1.+pow(max(0.,l-6.)*.24,2.));
     lit+=key*(.035+.52*nearLamp/(1.+.42*abs(y-8.)));
     lit+=vec3(.44,.29,.14)*smoothstep(11.5,14.,y);
   }
   gl_FragColor=vec4(mix(lit*pigment*dirt,fogColor,fog),1.);
   return;
 }
 vec3 base=mix(vec3(.063,.088,.127),vec3(.067,.089,.081),tunnel);
 vec3 head=beam(point);
 float up=clamp(.65+N.y*.31,.18,1.);
 vec3 lit=base*up+key*(.012+akey*.69)+head*1.39;
 vec3 eye=normalize(cameraPosition-point);
 vec3 refl=reflect(-eye,N);
 if(tunnel>.5){
   // These fixtures throw a wide beam down and a much tighter rim up the
   // wall. A tray and the concrete uprights occlude different parts of it.
   float wall=smoothstep(3.44,6.82,abs(x));
   float cone=lampBand(phase);
   float cycle=power*cone;
   float post=abs(mod(s+6.,12.)-6.);
   float contact=1.-smoothstep(.08,.38+.116*(5.4-min(5.4,y)),post);
   float tray=mix(4.91,4.08,step(4000.,s));
   float ledge=1.-smoothstep(.06,.29,abs(y-tray+.29));
   float nearCeil=smoothstep(4.3,6.35,y);
   float upper=1./(1.+.27*(dy*dy+dx*dx));
   float under=1.-.89*smoothstep(5.86,6.48,y);
   float strength=.07+.17*upper;
   strength+=.82*upper*under;
   akey=strength*cycle;
   ao*=1.-wall*(contact*.59+ledge*.31)*step(1.5,type)*step(type,2.5);
   ao*=1.-.41*smoothstep(5.93,6.42,y)*wall;
   base=mix(vec3(.017,.026,.033),vec3(.035,.018,.01),step(4000.,s));
   float tunnelFill=.54+.46*wall;
   base+=key*power*(.008+.026*cone)*tunnelFill;
   // The coloured safety stripe bounces onto the tile edges and the rail.
   vec3 splash=mix(vec3(1.,.41,.065),vec3(.024,.51,.49),step(4000.,s));
   base+=splash*(.009+.094*cycle)*exp(-abs(1.69-y)*1.61)*wall;
   lit=base*up+key*akey+head*(.93+.19*wall);
   // A little local light reaches beyond the red and green escape cabinets.
   float door=s-(floor(s/144.)*144.+(x<0.?41.:113.));
   float q=abs(x)-6.46;
   float reach=door*door+q*q+(y-3.16)*(y-3.16);
   vec3 emergency=x<0.?vec3(.055,.75,.46):vec3(1.,.062,.013);
   lit+=emergency*.28/(1.+reach*1.28);
   // A moving, much narrower return on glazed tile. Intersect the reflected
   // view ray with the plane of the light strip in local wall coordinates.
   if(type>1.5 && type<2.5 && dist<97.){
     float cosine=clamp(dot(N,eye),.088,1.);
     float t=2.28/cosine;
     float along=s+sqrt(max(0.,t*t-2.28*2.28-t*t*refl.y*refl.y));
     float variance=.095+.46*patina+.174*facet;
     float virtualY=y+refl.y*t+(g.g-.5)*.21;
     float top=1.-smoothstep(.025,.52+variance*1.88,abs(virtualY-5.91));
     float stripBand=lampBand(mod(along-2.,12.)-6.);
     float coat=(1.-patina*.77)*(1.-.88*mortar)*(1.-smoothstep(61.,97.,dist));
     vec3 lamp=circuitColour(along)*circuitPower(along,x);
     reflColor+=lamp*pow(stripBand,1.6)*top*coat*(.095+.67*pow(1.-cosine,2.5));
     reflColor+=emergency*.18*coat/(.71+abs(y-3.)*8.+door*door*.25);
   }
   spec*=1.43-.82*nearCeil;
 }
 vec3 rgb=lit*pigment*dirt*tint*ao;
 float gloss=pow(1.-max(dot(N,normalize(cameraPosition-point)),.0),4.);
 rgb+=key*akey*spec*(.015+.32*gloss)*w.g;
 rgb+=spec*max(0.,refl.y)*base*.22+reflColor*pigment;
 gl_FragColor=vec4(mix(rgb,fogColor,fog),1.);
}`;

const concrete=0x9c998d, dark=0x3a4044, zinc=0x90999e;

function guardrail(g:MeshWriter,start:number,end:number,k:number){
 const f=HALF*k;
 g.sheet(f,-.14,f,.26,start,end,concrete);
 g.sheet(f,.26,f+.17*k,.6,start,end,0xb8b5a9);
 g.sheet(f+.17*k,.6,f+.2*k,1.02,start,end,concrete);
 g.sheet(f+.2*k,1.02,f+.72*k,1.02,start,end,0xbbb8b0);
 g.sheet(f+.72*k,1.02,f+.72*k,-1.1,start,end,0x6b7073);
 g.sheet(f+.008*k,.04,f-.35*k,.032,start,end,0x686e73,4);
 g.sheet(f-.35*k,.032,f-.35*k,-.02,start,end,0x454442,3);
 const block=route.block(start);
 const tunnel=route.tunnel(start);
 const screen=[0,2,4,5,7,8,16,19,25,26,28,30,33,37,42,45,46].includes(block);
 if(tunnel){
   tunnelSection(g,start,end,k);
 }else{
   if(screen){
     const tall=block===0&&k===1?2.53:4.62;
     g.sheet(k*7,1.02,k*7,tall,start,end,0x8d8b81,1);
     g.sheet(k*7,tall,k*7.47,tall+.22,start,end,0x585a59,3);
     g.sheet(k*6.94,tall-.13,k*6.94,tall+.026,start,end,0x434a50,3);
     for(let s=start;s<end;s+=6) g.box(k*6.95,(tall+1.02)*.5,s,.22,tall-1.02,.14,0x65696b);
   }else{
     for(let j=0;j<2;j++){
       const y=1.07+j*.24;
       g.sheet(k*6.94,y,k*6.94,y+.095,start,end,zinc,3);
       g.sheet(k*6.94,y+.095,k*7.04,y+.095,start,end,0xb1b6b9,3);
     }
     for(let s=start;s<end;s+=6)g.box(k*6.98,1.21,s,.12,.4,.125,dark);
   }
   for(let s=start+8;s<end;s+=36){
     const x=k*7.18;
     g.box(x,4.15,s,.165,7.39,.165,0x96999c);
     g.box(x,1.42,s,.286,.85,.28,0x5d6267);
     g.box(x,1.041,s,.45,.052,.45,0x5f625d);
     g.beam([x,7.6,s],[k*6.46,8.29,s],.125,zinc);
     g.beam([k*6.46,8.29,s],[k*4.93,8.44,s],.125,zinc);
     g.beam([x,7.15,s],[k*5.66,8.36,s],.055,dark);
     g.box(k*4.76,8.42,s,1.31,.19,.53,0x8b8b86);
     g.box(k*4.76,8.29,s,1.09,.091,.409,0xffedce,-1,12);
   }
 }
 for(let s=start+3;s<end;s+=9){
   g.box(f+.136*k,.774,s,.106,.242,.104,0x363839);
   g.box(f+.127*k,.8,s-.063,.135,.11,.04,k>0?0xff5a24:0xffc873,-2,1.2);
 }
}
export function createViaduct(scene:T.Scene,grain:T.Texture,road:ReturnType<typeof createRoad>){
 const fog=scene.fog as T.FogExp2;
 const mat=new T.ShaderMaterial({vertexShader:vs,fragmentShader:fs,side:T.DoubleSide,uniforms:{
  ...road.lamps,grain:{value:grain},fogColor:{value:fog.color},fogDensity:{value:fog.density}
 }});
 const chunks:T.Mesh[]=[];
 const signs=createSigns(scene,road,grain);
 for(let i=0;i<route.blocks;i++){
   const a=i*span,z=a+span,g=new MeshWriter();
   guardrail(g,a,z,-1);guardrail(g,a,z,1);
   if([0,2,6,9,17,25,26,30,33,36,38,41,46].includes(i))overpass(g,a+(i===0?93:61));
   if(i===26)overpass(g,a+116);
   if(i>=10&&i<=14)lanternBridge(g,a,z);
   signs.draw(g,a,z);
   const m=g.mesh(mat);m.name='Viaduct '+i;scene.add(m);chunks.push(m);
 }
 signs.finish();
 function update(s:number) {
  mat.uniforms.fogDensity.value=fog.density;
  for(let i=0;i<chunks.length;i++)chunks[i].visible=Math.abs(route.distance(s,(i+.5)*span))<1152;
 }
 return {update,dispose:()=>{
   signs.dispose();
   for(const mesh of chunks){mesh.geometry.dispose();mesh.removeFromParent();}mat.dispose();
 }};
}

export function lampLevel(s:number){
 const gap=route.tunnel(s)?12:36;
 const ds=mod(s-8+gap/2,gap)-gap/2;
 if(gap===12){
   const midpoint=s-ds;
   const power=(tubePower(midpoint,1)+tubePower(midpoint,-1))*.5;
   return .115+.885*power/(1+Math.max(0,Math.abs(ds)-1.2)**2*.197);
 }
 return 1/(1+ds*ds*.024);
}
