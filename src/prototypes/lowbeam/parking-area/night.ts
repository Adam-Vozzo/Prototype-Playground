import { headLight } from '../road.ts';
import { nightGLSL } from '../freeway/view.ts';

// p is the position in the shop plan, before the slab was bent onto the
// expressway. Local pools stay nailed to their fittings on both banks.
const common=/* glsl */`
varying vec3 sight,p;
varying vec2 label;
varying vec4 colour;
`;
export const vertexShader=common+/* glsl */`
attribute vec4 ink;
attribute vec3 plan;
void main(){
  p=plan;
  sight=position+(modelMatrix[3].xyz-cameraPosition);
  colour=ink;
  label=vec2(0.,1.)+uv*vec2(1./2048.,-1./1024.);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;

export const fragmentShader=common+headLight+nightGLSL+/* glsl */`
uniform sampler2D grain,sheet;
uniform float wet,loft,reach;
vec3 unit(vec3 a){return a*inversesqrt(max(1.e-21,dot(a,a)));}
float lineGap(float x,float pitch){return abs(fract(x/pitch-.5)-.5)*pitch;}
vec3 spot(vec3 q,vec3 n,vec3 r,vec3 light,float shine){
  vec3 u=unit(q);
  return light*(.17+.83*max(0.,dot(n,u))+shine*pow(max(dot(r,u),0.),36.))/(.89+dot(q,q));
}
void main(){
  float kind=floor(colour.w+.5),dist=length(sight);
  vec3 rgb;
  if(kind<0.)rgb=texture2D(sheet,label).rgb*colour.rgb;
  else if(kind>=7.5)rgb=colour.rgb*(kind-6.81);
  else{
    vec3 n=unit(cross(dFdx(sight),dFdy(sight))),eye=-unit(sight),r=reflect(-eye,n);
    vec2 uvPlan=vec2(p.x+p.z*.288,p.z+.779*p.y);
    vec3 speck=texture2D(grain,uvPlan*vec2(.84,.58)).rgb;
    vec3 base=colour.rgb*(.841+.298*speck.g);
    float gloss=kind==2.?.82:kind==6.?.57:kind==7.?1.:.121;
    if(kind==1.)base*=.665+.646*texture2D(grain,vec2(p.x*.061,p.z*1.72+p.y*1.25)).g;
    if(kind==4.)base*=.711+.47*speck.b+.131*speck.r;
    float edge=pow(1.-clamp(dot(eye,n),0.,1.),3.);
    vec3 sky=mix(vec3(.033,.05,.082),vec3(.183,.237,.353),.5+.5*n.y);
    vec3 ambient=sky;
    float h=abs(p.x);
    vec3 lamp=vec3(0.);
    if(loft>.5){
      vec3 task=vec3(clamp(p.x,-1.12,1.12),10.42,5.7+5.12*clamp(floor(.5+(p.z-5.7)/5.12),-7.,7.))-p;
      lamp=spot(task,n,r,vec3(5.34,3.415,1.81),gloss)*smoothstep(6.86,7.53,p.y);
      ambient+=vec3(.022,.11,.109)/(1.+abs(p.y-7.113)*2.);
      ambient+=vec3(.14,.077,.021)*(1.-smoothstep(5.6,7.24,p.y));
      if(p.y>7.533&&p.y<7.569)base*=.751+.249*smoothstep(.0,.016,lineGap(p.z,.58));
    }else{
      vec3 key=vec3(sign(p.x)*clamp(18.+6.*floor((h-15.)/6.),18.,30.),3.35,-35.24)-p;
      float heated=1.-smoothstep(3.37,3.9,p.y);
      lamp=spot(key,n,r,vec3(7.3,4.23,1.93),gloss)*heated*smoothstep(11.1,15.1,h);
      lamp+=spot(vec3(clamp(p.x,-4.,4.),2.74,-36.2)-p,n,r,vec3(5.84,3.56,1.8),gloss)*heated;
      float outer=step(22.,h);
      vec3 street=vec3(sign(p.x)*mix(14.4,29.7,outer),6.55,-28.82)-p;
      lamp+=spot(street,n,r,mix(vec3(13.2,8.9,4.6),vec3(7.21,10.21,14.32),outer),gloss);
      vec3 inner=vec3(sign(p.x)*mix(7.1,33.61,step(19.,h)),7.26,-12.65)-p;
      lamp+=spot(inner,n,r,vec3(11.,12.15,14.),gloss);
      if(p.y<.2&&p.z< -30.344&&n.y>.55){
        float grout=min(lineGap(p.x,.5),lineGap(p.z,.5));
        float coverage=1.-smoothstep(.044,.26,fwidth(p.z)+fwidth(p.x));
        base*=1.-coverage*.56*(1.-smoothstep(0.,.012,grout));
        vec2 table=vec2(h-clamp(18.2+5.6*floor((h-15.4)/5.6),18.2,29.4),p.z+35.25);
        float t=length(max(vec2(0.),abs(table)-vec2(.707,.733)));
        float stall=length(max(vec2(0.),vec2(h-9.74,abs(p.z+38.04)-1.51)));
        base*=mix(.41,1.,smoothstep(.0,1.29,min(t,stall)));
        base*=.5+.5*smoothstep(.0,.53,abs(p.z+38.618));
        gloss+=.32*wet;
      }
      if(kind==7.)ambient+=vec3(.034,.19,.185);
    }
    vec3 bounce=mix(vec3(.032,.048,.065),vec3(.17,.212,.28),.5+.5*r.y);
    rgb=base*(ambient+lamp+beam(sight+cameraPosition)*.594)/(1.+.33*max(lamp.r,lamp.g));
    rgb+=gloss*(bounce*(.048+.749*edge)+.12*lamp);
  }
  float fade=smoothstep(reach-137.,reach-25.,dist);
  gl_FragColor=vec4(mix(freewayFog(rgb,cameraPosition+sight),vec3(.008568,.014444,.024158),fade),1.);
}
`;
