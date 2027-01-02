import {headLight} from '../../road.ts';
import {nightGLSL} from '../view.ts';

const soil=/* glsl */`
varying vec3 P,N,cover;
`;
export const bankVertex=soil+/* glsl */`
attribute vec3 soil;
void main(){
  P=position;N=normal;cover=soil;
  // Project the eye-space result. A combined projection and view matrix
  // loses the gap between the cartridge and its ink 7 km from the origin.
  vec4 eye=viewMatrix*vec4(P,1.);
  gl_Position=projectionMatrix*eye;
}`;

export const bankFragment=soil+nightGLSL+headLight+/* glsl */`
uniform sampler2D grain;
uniform float wet;
void main(){
  vec3 n=normalize(gl_FrontFacing?N:-N);
  // Strata are measured in world height, giving the same bed a continuous
  // course across a shoulder and the stepped cut outside the approach.
  vec2 u=vec2(P.x+P.z*.82,P.z-P.x*.86);
  vec3 m=texture2D(grain,u*.012).rgb;
  vec3 strata=texture2D(grain,u*.0036+P.y*.0042).rgb;
  vec2 rock=vec2(u.x+P.y*.151,P.y+.026*u.y+(m.g-.5)*4.2+(strata.g-.5)*8.7);
  vec3 cracks=texture2D(grain,rock*vec2(.024,.19)).rgb;
  vec3 small=texture2D(grain,vec2(u.y*.17,P.y*.78)).rgb;
  vec3 fine=texture2D(grain,P.xz*.247).rgb;
  float band=rock.y*.48+cracks.y*.57+small.r*.3;
  float pore=mix(smoothstep(.033,.293,abs(fract(band)-.5)),.74,smoothstep(.12,.56,fwidth(band)));
  float slope=smoothstep(.57,.96,n.y+.37*(m.b-.5)-.17*cover.b);
  float green=clamp(cover.x*slope*(.49+m.g),0.,1.);
  vec3 basalt=mix(vec3(.048,.049,.049),vec3(.236,.199,.165),cracks.x*.79);
  basalt*=.65+.399*pore+.41*(small.b-.5)+.48*(strata.g-.5);
  vec3 grass=mix(vec3(.052,.088,.048),vec3(.107,.135,.065),m.b);
  vec3 alb=mix(basalt,grass*(.64+.71*fine.g),green);
  vec3 v=normalize(cameraPosition-P);
  float shore=1.-smoothstep(-7.96,-6.43,P.y+m.x*.68);
  n=normalize(n+.32*(mix(small,fine,green)-.5));
  float grazing=pow(clamp(1.-dot(n,v),0.,1.),4.);
  float l=.23+.41*max(n.y,0.)+.36*max(0.,dot(n,vec3(-.58,.6,-.55)));
  vec3 ambient=vec3(.092,.116,.165)*l;
  vec3 back=vec3(.021,.03,.045)*grazing*(.21+.51*shore+.38*wet);
  vec3 c=alb*cover.y*(1.-.47*shore-.26*wet)*(ambient+.46*beam(P))+back;
  // A salt rim at the waterline and darker basalt below the spray limit.
  c+=vec3(.016,.023,.034)*(1.-smoothstep(.04,.59,abs(P.y+7.88+.57*(m.g-.5))));
  gl_FragColor=vec4(freewayFog(c,P),1.);
}`;

const shell=/* glsl */`
varying vec3 P,N,local;
varying vec4 coat;
varying vec2 label;
`;
export const portalVertex=shell+/* glsl */`
attribute vec3 origin;
attribute vec4 ink;
void main(){
  P=position;N=normal;local=origin;coat=ink;
  label=vec2(uv.x,2048.-uv.y)/2048.;
  // Project the eye-space result. A combined projection and view matrix
  // loses the gap between the cartridge and its ink 7 km from the origin.
  vec4 eye=viewMatrix*vec4(P,1.);
  gl_Position=projectionMatrix*eye;
}`;
export const portalFragment=shell+nightGLSL+headLight+/* glsl */`
uniform sampler2D grain,printSheet;
uniform vec3 colour;
uniform float wet;
float stripe(float p,float radius){
  float a=max(.001,.56*fwidth(p));
  return 1.-smoothstep(radius-a,radius+a,abs(p));
}
void main(){
  vec3 n=normalize(gl_FrontFacing?N:-N);
  vec3 v=normalize(cameraPosition-P);
  vec3 ink=coat.rgb;
  float k=floor(coat.a+.5);
  vec2 uv=vec2(local.x+local.z,local.y+local.z*.16);
  vec3 fine=texture2D(grain,uv*.73).rgb-.5;
  vec3 stained=texture2D(grain,uv*vec2(.38,.028)).rgb-.5;
  vec3 patina=texture2D(grain,uv*.048).rgb-.5;
  float leak=clamp(.23+.98*stained.g+.48*patina.x,0.,1.);
  float opaque=1.,rough=.67;
  float metal=0.;
  vec3 outputLight=vec3(0.);
  float s=abs(local.x);
  float signX=abs(s-5.7);
  float above=local.y-8.87;
  vec3 beamLight=beam(P);
  if(k<0.){
    vec3 retro=texture2D(printSheet,label).rgb;
    outputLight=retro*ink*(.8+.25*clamp(1.-abs(above),0.,1.)+.18*beamLight.r);
    ink=.58*retro;
    rough=.31;
  }else if(k==8.||k==17.){
    outputLight=ink*(k==17.?3.1:3.6);
  }else if(k==16.){
    outputLight=ink*(.11+1.4*beamLight.r);
  }else if(k==2.||k==15.){
    metal=k==15.?.46:.79;
    rough=clamp(.389+fine.g*.18+leak*.12-.14*wet,.18,.64);
    ink*=.83+fine.x*.21+stained.y*.24;
    if(k==15.)ink*=1.-.46*stripe(fract(uv.y*6.)-.5,.097);
  }else{
    vec2 slab=fract(uv*vec2(.442,.955))-.5;
    float cut=max(stripe(slab.x,.005),stripe(slab.y,.008));
    float tap=length(abs(slab)-vec2(.33,.321));
    float dip=1.-smoothstep(.009,.018+fwidth(tap),tap);
    float stain=leak*(.45+.44*wet)+.18*abs(patina.g);
    ink*=max(.21,.94+.64*fine.r+.31*patina.y-.25*cut-.37*dip-.48*stain);
    if(k==14.||k==18.){
      float row=floor(uv.y*3.7);
      float seam=max(stripe(fract(uv.x*1.036+.5*mod(row,2.))-.5,.018),
                       stripe(fract(uv.y*3.7)-.5,.043));
      ink*=.84-.28*seam+patina.x*.23;
    }
    rough=.79-.37*stain;
    n=normalize(n+fine.yzx*.125);
  }
  // Lens, spill and concrete return are independent. Occlude upward
  // direct light above the sign lip and break the jamb wash at the rib.
  float front=1.-smoothstep(.82,3.4,abs(local.z));
  float lintel=exp(-2.4*abs(above-.59))*(1.-smoothstep(3.3,4.59,signX))*front;
  float post=abs(s-11.874);
  float tube=exp(-2.*abs(abs(local.y-3.096)-1.17)-post*2.21)*front;
  float mouth=exp(-.97*abs(local.y-6.65)-.37*max(0.,signX-3.81))*front;
  vec3 incident=vec3(.042,.062,.098)*(.8+.3*n.y)+beamLight*.77;
  incident+=vec3(1.,.85,.68)*(.16*lintel+.59*lintel*step(above,.64));
  incident+=colour*(tube*.82+mouth*.42);
  if(local.y>10.3&&local.z< -1.){
    // Under the exhaust lanterns. The grating cuts the hard pool at
    // ankle height and the doors reflect a little warmth into the yard.
    vec3 delta=vec3(s-3.15,local.y-14.53,local.z+11.88);
    float r2=delta.x*delta.x+delta.z*delta.z;
    incident+=vec3(.98,.48,.17)*smoothstep(-.12,1.02,-delta.y)
      *(1.79+.99*max(n.y,0.))/(2.+.44*delta.y*delta.y+r2*1.32);
    vec3 roof=vec3(s-8.98,local.y-17.31,local.z+7.59);
    incident+=vec3(.42,.66,.87)*1.55/(1.+.52*dot(roof,roof));
  }
  incident+=vec3(.078,.086,.084)*exp(-.156*max(0.,local.z))*(.53+.42*max(0.,-n.y));
  float key=clamp(dot(n,v),0.,1.);
  float back=pow(1.-key,5.);
  vec3 f0=mix(vec3(.04),ink,metal);
  vec3 F=f0+(1.-f0)*back;
  float a=max(.012,pow(rough,4.));
  vec3 r=reflect(-v,n);
  float nd=max(0.,dot(n,normalize(v+vec3(-.245,.863,.44))));
  float denom=nd*nd*(a-1.)+1.;
  vec3 spec=F*(vec3(.02,.065,.093)*(.68+.46*r.y)+incident*min(1.19,.095*a/(denom*denom)));
  opaque=.55+.45*smoothstep(.15,1.26,local.y);
  vec3 c=(incident*ink*(1.-.76*metal)+spec)*opaque+outputLight;
  gl_FragColor=vec4(freewayFog(c,P),1.);
}`;
