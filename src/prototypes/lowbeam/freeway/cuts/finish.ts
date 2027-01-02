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
  if(cover.x<0.){
    // A surveyed caisson instead of the natural banks. Use the same
    // station and offset as the rail, even round the outside of a bend.
    float s=cover.z,side=abs(cover.y),wall=step(-1.5,cover.x);
    vec2 q=mix(cover.yz,vec2(s+side,P.y),wall);
    vec3 pore=texture2D(grain,q*vec2(.33,.19)).rgb-.5;
    vec3 cement=texture2D(grain,q*vec2(.19,.032)).rgb-.5;
    vec2 slab=fract(q*mix(vec2(.143,.127),vec2(.194,.49),wall))-.5;
    vec2 fw=max(fwidth(q)*.135,vec2(.001));
    vec2 joint=1.-smoothstep(.008-fw,.008+fw,abs(slab));
    float seam=max(joint.x,joint.y)*(1.-smoothstep(.19,.84,max(fw.x,fw.y)));
    float tide=1.-smoothstep(-7.61,-5.76,P.y+cement.x*.44);
    float salt=1.-smoothstep(.07,.41,abs(P.y+7.76+cement.g*.33));
    vec3 alb=mix(vec3(.183,.196,.207),vec3(.344,.387,.391),wall);
    if(cover.x< -2.5)alb*=.72;
    alb*=.83+.29*pore.x+.41*cement.z-.29*seam-.38*tide-.156*wet;
    float rack=abs(side-18.74);
    float pit=length(vec2(s-112.,side-28.));
    float pool=0.;
    for(int i=0;i<3;i++){
      float v=s-(i==0?84.:i==1?113.:145.);
      pool+=.99/(1.+.034*rack*rack+.051*v*v);
    }
    vec3 warm=vec3(.77,.431,.163);
    vec3 l=vec3(.061,.084,.119)*(.68+.42*max(n.y,0.))+.4*beam(P);
    l+=warm*pool*.44;
    l+=warm*(.37/(1.+.035*pit*pit));
    float delta=max(0.,abs(s-48.)-30.);
    float wash=1./(1.+.031*delta*delta+.016*(side-25.)*(side-25.));
    l+=vec3(.065,.171,.218)*wash;
    float conduit=1.-smoothstep(.43,1.23,abs(side-13.82));
    float road=mix(.76,1.,smoothstep(12.46,14.,side))-.33*conduit;
    if(cover.x< -2.5){
      bool second=cover.x< -3.5;
      float flank=cover.y*(second?-1.:1.);
      if(s>=39.&&s<=148.)l*=road;
      float bay=s+9.19;
      float dx=abs(side-19.04)-1.8;
      float lamp=1./(1.+.18*bay*bay+.25*dx*dx);
      l+=warm*lamp*(.98+.64*smoothstep(-1.,1.,bay));
      float pad=length(max(vec2(abs(side-19.04)-3.5,abs(s+7.14)-2.05),0.));
      l*=.33+.67*smoothstep(.16,1.33,pad);
      float wheel=length(vec2((side-17.34)*1.47,s+18.43));
      l*=.29+.71*smoothstep(1.29,2.64,wheel);
      float axial=flank-27.;
      float entry=s-(second?28.:25.);
      vec2 plan=mat2(.978,.208,-.208,.978)*vec2(axial,entry);
      float shelter=length(max(abs(plan)-vec2(10.47,15.38),0.));
      vec2 opening=vec2(plan.x,plan.y+16.4);
      l+=vec3(1.,.5,.22)*1.61/(1.+.11*dot(opening,opening));
      float well=second?min(length(vec2(cover.y-28.,s-34.))-10.6,length(vec2(cover.y-28.,s-60.))-10.2):
        min(length(vec2(cover.y+28.,s-39.))-12.,length(vec2(cover.y-28.,s-68.))-12.5);
      l+=vec3(.077,.26,.421)/(1.+.043*well*well);
      l*=.24+.76*smoothstep(.14,2.83,min(shelter,well));
    }
    // The recessed LEDs above the two wet faces pick out the descent.
    float bar=abs(mod(s+13.,12.)-6.);
    float led=(1.-smoothstep(1.47,4.,bar))*(1.-smoothstep(1.8,5.,abs(s+25.)-18.));
    float inlay=1.-smoothstep(.32,1.41,abs(side-12.47));
    l+=vec3(.23,.73,.95)*led*inlay*exp(-1.25*abs(P.y+1.68));
    vec3 sky=vec3(.015,.031,.047)*(1.-wall*.5)*wet;
    vec3 v=normalize(cameraPosition-P);
    float rim=pow(clamp(1.-dot(n,v),0.,1.),4.);
    vec3 c=alb*l+sky*rim+vec3(.034,.061,.078)*salt;
    gl_FragColor=vec4(freewayFog(c,P),1.);
    return;
  }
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
  if(k>=19.){
    float h=P.y+1.65;
    float casing=float(k==20.||k==22.);
    float panel=float(k==21.);
    float enamel=float(k==22.);
    float join=stripe(fract((local.x*.76+local.z)*.223)-.5,.009);
    float band=stripe(fract(h*.271)-.5,.012);
    float fin=stripe(fract(h*2.49)-.5,.17);
    float salt=1.-smoothstep(-7.74,-5.13,P.y+patina.b*.47);
    float drips=leak*clamp(.94+.25*patina.x-.74*max(0.,n.y),.11,1.);
    ink*=clamp(.975-.21*drips+.26*fine.r+.22*patina.z-.25*max(join,band)*casing-.32*salt,.4,1.3);
    ink*=1.-.72*fin*panel;
    metal=panel*.67+casing*.29;
    rough=clamp(.69-.3*casing-.09*wet+.14*fine.r,.17,.82);
    if(k==23.){
      float pane=clamp(abs(h-11.43),0.,1.);
      outputLight=ink*(.28+.52*smoothstep(10.61,11.73,h)+.22*stained.r)*(1.-.38*pane);
    }
    if(k==24.)outputLight=ink*1.07;
    // Cold uplights grazing the windward faces, isolated from the
    // sodium maintenance strip at the base of the machinery gallery.
    float wind=max(0.,dot(n,vec3(-.39,.42,.813)));
    float flank=.52+.48*dot(n,vec3(.56,.04,-.82));
    float focus=.14+.86*smoothstep(.28,.91,abs(sin(local.z*.218+local.x*.136)));
    float elev=max(0.,h-6.8);
    vec3 wash=mix(vec3(.047,.145,.244),vec3(.324,.486,.548),wind);
    outputLight+=ink*wash*(.23+focus*.92)*casing*exp(-.047*elev);
    outputLight+=vec3(.016,.046,.073)*(1.-.81*fin)*panel*flank;
    outputLight+=vec3(.025,.076,.119)*enamel*flank;
  }else if(k<0.){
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
  if(k>=19.&&s>12.&&local.z>3.&&local.z<26.){
    vec3 offset=vec3(abs(s-19.04)-1.8,P.y-1.531,local.z-9.19);
    float slit=1.-smoothstep(1.14,2.99,abs(offset.x));
    float distance2=.35+dot(offset,offset);
    incident+=vec3(1.,.57,.224)*slit*clamp(-offset.y*12.,0.,1.)*1.54/distance2;
    incident+=vec3(.26,.16,.085)/(1.+.21*distance2);
  }
  if(k>=19.){
    // Narrow aquamarine edge at grazing angles on curved cladding.
    float rim=1.-clamp(dot(n,v),0.,1.);
    incident+=vec3(.082,.115,.158)*rim*rim;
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
