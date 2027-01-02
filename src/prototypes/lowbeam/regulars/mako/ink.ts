import * as T from 'three';
import {transfers} from './drawing.ts';
import {eyes} from './eyeliner.ts';
import {makoBlock} from '../cut.ts';
import {lidTravel,type Rig} from '../rig.ts';

// Pattern's eight standard cloth / skin finishes plus four inks. All share
// a vertex stream and skeleton. The second pass only inks reverse faces.
export const faceInk=8,trim=9,transfer=10,streak=11;
const vertexShader=/* glsl */`
#include <common>
#include <skinning_pars_vertex>
attribute vec2 uv1;
attribute vec3 color;
varying vec3 pigment,localPoint,V,N;
varying vec2 st;
varying float finish;
void main(){
 vec3 transformed=position;
 vec3 objectNormal=normal;
 #include <skinbase_vertex>
 #include <skinnormal_vertex>
 #include <skinning_vertex>
 pigment=color;finish=uv1.x*8.-.5;st=uv;localPoint=position;
 vec4 p=modelViewMatrix*vec4(transformed,1.);
 V=-p.xyz;N=normalMatrix*objectNormal*.001;
 #ifdef OUTLINE
  float dim=finish==8.||finish==2.?.83:finish==3.?.14+uv.x:1.52;
  if(finish>=9.&&finish<12.)dim=.1;
  p.xyz+=N*(.001*dim);
  p.z-=.0024;
 #endif
 gl_Position=projectionMatrix*p;
}
`;

const fragmentShader=/* glsl */`
#include <common>
uniform sampler2D sheet;
uniform float smile;
varying vec3 pigment,localPoint,V,N;
varying vec2 st;
varying float finish;
#if NUM_POINT_LIGHTS>0
 struct PointLight{vec3 position;vec3 color;float distance;float decay;};
 uniform PointLight pointLights[NUM_POINT_LIGHTS];
#endif
${eyes}
vec3 printColour(){
 vec3 n=normalize(N),view=normalize(V);
 float f=floor(finish+.5);
 vec3 tint=pigment;
 bool portrait=f==8.,warm=portrait||f==2.,locks=f==3.;
 if(f==12.||f==13.){
   float w=abs(localPoint.x);
   float panel=f==13.?smoothstep(-.68,.68,sin(st.x)):st.x;
   const float cap=${makoBlock.shoulder.toFixed(1)};
   float home=mix(1248.,1273.,panel)+min(w,cap)*mix(.669,.576,panel);
   float sleeve=max(0.,w-cap);
   float stripe=localPoint.y-home-sleeve*(.51+.0054*sleeve);
   float tape=abs(stripe)-(22.3+.03*sleeve);
   float aa=max(.5,fwidth(stripe)*.66);
   tint=mix(tint,vec3(.94,.744,.477),1.-smoothstep(-aa,aa,tape));
   tint*=1.-.19*(1.-smoothstep(0.,aa+1.14,abs(tape-1.)));
   if(f==13.&&localPoint.x>0.){
    // Use the actual sleeve weave as the backing for the badge.
    vec2 p=(st-vec2(2.18,132.))/vec2(.99,57.);
    float mask=max(abs(p.x),abs(p.y));
    float line=1.-smoothstep(.491,.508,mask);
    vec2 address=vec2(875.,901.)+clamp(p,-.5,.5)*vec2(278.,-222.);
    vec3 badge=texture2D(sheet,address/1024.).rgb;
    tint=mix(tint*.48,tint,smoothstep(.51,.564,mask));
    tint=mix(tint,badge,line);
   }
 }
 if(f==14.){
   // The two independently stitched lines bow in towards the knees.
   float seam=.675-.202*cos((st.y-517.)*.01082);
   float x=(st.x-seam)*264.;
   float k=smoothstep(193.,244.,st.y)*(1.-smoothstep(862.,940.,st.y));
   float e=max(.42,.56*fwidth(x));
   float thread=1.-smoothstep(1.13-e,1.13+e,abs(abs(x)-3.35));
   float stitch=.73+.27*smoothstep(.12,.39,fract(st.y*.208));
   tint=mix(tint,vec3(.636,.47,.338),thread*k*stitch);
   tint*=1.-.39*(1.-smoothstep(.3,1.77,abs(x)))*k;
   tint*=.88+.12*smoothstep(0.,.3,st.x);
   tint*=1.-.29*(1.-smoothstep(.7,1.65,abs(st.y-60.)));
 }
 if(f==15.){
   float gap=abs(fract((st.x+4.)/19.)-.5);
   tint*=1.-.62*step(gap,.07)*(1.-smoothstep(14.,19.,st.y));
 }
 if(portrait){
   vec2 p=localPoint.xy-vec2(0.,1572.);
   float lift=smoothstep(0.,19.,abs(p.x))*smoothstep(-68.,-52.,p.y)*(1.-smoothstep(-50.,-32.,p.y));
   vec2 uv=st+vec2(0.,-smile*lift/256.);
   tint*=eyeInk(texture2D(sheet,uv).rgb,p,view);
 }else if(f==10.)tint*=texture2D(sheet,st).rgb;
 vec3 L=mat3(viewMatrix)*normalize(vec3(-.46,.81,.32));
 vec3 spill=vec3(0.);
 #if NUM_POINT_LIGHTS>0
   for(int k=0;k<NUM_POINT_LIGHTS;k++){
    vec3 ray=pointLights[k].position+V;
    float d2=max(.5,dot(ray,ray));
    float reach=pointLights[k].distance;
    float mask=1.-smoothstep(.45,1.,sqrt(d2)/max(.01,reach));
    vec3 lamp=pointLights[k].color*mask/d2;
    spill+=lamp*(.08+.19*max(0.,dot(n,normalize(ray))));
    L+=normalize(ray)*min(1.2,lamp.g*.22);
   }
 #endif
 float facing=clamp(dot(n,view),0.,1.);
 float key=dot(n,normalize(L));
 float edgeLight=dot(n,normalize(vec3(.52,.81,-.4)));
 float t=.34*smoothstep(-.8,.91,key)+.66*smoothstep(-.04,.045,key);
 vec3 shade=mix(vec3(.43,.34,.44),vec3(1.01,.99,.96),t);
  if(f==12.||f==13.||f==14.){
    // Separate lit folds from the deep presses like a second printed tone.
    float crease=smoothstep(.21,.25,key);
    float ridge=smoothstep(.79,.84,key);
    shade*=.79+.17*crease+.13*ridge;
  }
 if(warm){
   float wrap=portrait?.34:.04;
   float light=smoothstep(-.24-wrap,-.05-wrap,key);
   if(portrait){
    // Simplify the modelling light over the malar plane. Small changes in
    // the diameter of the jaw should not draw a second nose on the cheek.
    float jaw=smoothstep(1492.,1544.,localPoint.y);
    float turn=abs(localPoint.x)+mix(42.,0.,jaw);
    float dark=smoothstep(50.,63.,turn)*(1.-smoothstep(-.52,.28,key));
    light=1.-dark;
   }
   shade=mix(vec3(.68,.48,.47),vec3(1.01,.99,.96),(portrait?.89:.73)*light+(portrait?.11:.27)*smoothstep(-.76,.65,key));
 }else if(locks){
   shade=mix(vec3(.51,.36,.49),vec3(1.07,.96,.92),t);
 }
 float ray=pow(1.-facing,3.7);
 vec3 rgb=tint*(shade+min(spill,vec3(.94))*(warm?.43:.69));
 float rim=smoothstep(.42,.74,edgeLight)*(1.-smoothstep(.075,.5,facing));
 rgb+=rim*(warm?vec3(.22,.126,.074):vec3(.12,.112,.147))*(.35+.65*t);
 rgb+=vec3(.034,.049,.076)*ray;
 float glint=dot(n,normalize(view+normalize(L)));
 if(f==4.||f==5.)rgb+=vec3(.99,.77,.42)*smoothstep(.865,1.,glint)*(f==4.?1.2:.28);
 if(f==9.)rgb=tint*(.9+.13*t);
 if(f==11.)rgb=tint*(.74+.38*t);
 #if NUM_POINT_LIGHTS>0
  // The night film blooms at 0.083 linear. Keep pigment in the range
  // of lit canvas and skin; reserve the hot values for steel, eye and zip.
  vec3 stock=mix(vec3(.25,.27,.33),vec3(.34,.295,.285),t);
  vec3 energy=stock+min(spill,vec3(.17))*.21;
  rgb*=energy*(warm?.86:locks?1.13:1.);
  if(locks)rgb+=vec3(.082,.028,.017)*edge(dot(n,normalize(vec3(-.5,.77,.06)))-.89,.13)*(.25+.75*t);
  if(f==14.)rgb+=tint*.119;
  rgb+=vec3(.016,.026,.041)*ray*(.25+.75*t);
  if(f==4.)rgb+=vec3(.35,.31,.24)*smoothstep(.944,1.,glint);
 #endif
 return rgb;
}
void main(){
 #ifdef OUTLINE
  gl_FragColor=vec4(vec3(.011,.004,.009),1.);
 #else
  gl_FragColor=vec4(printColour(),1.);
 #endif
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}
`;

export function inks(rig:Rig){
 const plate=transfers(),gaze=new T.Vector3();
 const uniforms={...T.UniformsUtils.clone(T.UniformsLib.lights),
  sheet:{value:plate},gaze:{value:gaze},smile:{value:0}};
 const material=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,lights:true});
 const outline=new T.ShaderMaterial({vertexShader,fragmentShader,defines:{OUTLINE:1},side:T.BackSide});
 const open=rig.bones[rig.blink].position.y;
 function update(){
  gaze.set(rig.gaze.x,rig.gaze.y,(open-rig.bones[rig.blink].position.y)/lidTravel);
  uniforms.smile.value=rig.bones[rig.smile].position.y+3;
 }
 return {material,outline,update,dispose(){
  plate.dispose();material.dispose();outline.dispose();
  plate.image.width=plate.image.height=1;
 }};
}
