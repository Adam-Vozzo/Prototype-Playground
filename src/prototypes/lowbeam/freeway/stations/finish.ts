import { headLight } from '../../road.ts';
import { nightGLSL } from '../view.ts';
import { pitch } from './cooler.ts';
import { flashing, metal, trim } from './stock.ts';

const vary=/* glsl */`
varying vec3 p,P,toEye;
varying vec4 coat;
varying vec2 st;
`;

export const vertexShader=vary+/* glsl */`
uniform vec2 texel,nameShift;
uniform float depot;
attribute vec4 ink;
void main(){
  p=position;
  coat=ink;
  if(ink.w>16.){
    // One of eight complete samples, including the selector below it.
    float slot=floor((ink.w+8.)/32.);
    coat.w-=slot*32.;
    p.x+=(mod(slot-1.+depot*2.,8.)-slot+1.)*${pitch};
  }
  vec2 plate=uv;
  if(coat.w==-3.)plate+=nameShift;
  if(coat.w==-5.)plate.x+=168.*depot;
  if(coat.w==${flashing}.){
    p.xz+=vec2((21.*depot-23.)/2.75,1.23*(depot-1.));
    coat.w=${metal}.;
  }
  if(coat.w==${trim}.){
    coat=vec4(depot<.5?vec3(.998,.451,.031):
      depot<1.5?vec3(.243,.803,.633):vec3(.916,.19,.057),1.);
  }
  P=(modelMatrix*vec4(p,1.)).xyz;
  toEye=(vec4(cameraPosition-P,0.)*modelMatrix).xyz;
  st=vec2(0.,1.)+texel*plate;
  gl_Position=projectionMatrix*(modelViewMatrix*vec4(p,1.));
}
`;

export const fragmentShader=vary+headLight+nightGLSL+/* glsl */`
uniform sampler2D grain,sheet;
uniform float wet,reach,quality;
uniform vec2 indicators;

// A strip softens at grazing angles. Its highlight tracks the camera in
// local space and stays on the housing as the player moves around it.
vec2 tubeLight(vec3 n, vec3 r, float alpha, vec3 pos) {
  vec3 v=pos-p;
  v.x-=clamp(v.x,-.664,.664);
  float inv=inversesqrt(.016+dot(v,v));
  vec3 l=v*inv;
  float shine=max(0.,dot(l,r));
  // Recessed opal diffusers throw down. Above the lens only bounced
  // light should reach the soffit and the folded steel at the knees.
  float power=(.024+.976*max(0.,l.y))/(1.97+dot(v,v));
  float highlight=quality>.5?pow(shine,alpha):shine*shine*shine*shine*.21;
  float weight=1.-smoothstep(3.25,4.,abs(pos.x-p.x));
  return vec2(.12+.88*max(0.,dot(l,n)),highlight)*power*weight;
}
vec2 row(vec3 n,vec3 r,float alpha,float z) {
  float x=clamp(4.*floor(p.x*.25),-12.,8.);
  vec2 a=tubeLight(n,r,alpha,vec3(x,4.48,z));
  vec2 b=tubeLight(n,r,alpha,vec3(x+4.,4.48,z));
  return (a+b)*vec2(2.96,6.37);
}

// Trace the eye ray back through a recessed window. The frame and sill
// are solid geometry. Only fragments seen through the opening are tinted.
// This keeps the view of real stock behind the pane in the one opaque draw.
vec3 glazing(vec3 rgb,vec3 eye,vec2 hit,float z,float paneEdge){
  vec2 slope=eye.xy/eye.z;
  vec2 light=hit-slope*(2.9-z);
  float tube=abs(mod(light.x+2.,4.)-2.);
  float bar=(1.-smoothstep(.62,.86,tube))*(1.-smoothstep(.07,.18,abs(light.y-4.48)));
  float rim=1.-smoothstep(.0,.06,paneEdge);
  float angle=1.-eye.z;
  float film=.044+.35*angle*angle+.085*rim;
  vec3 reflected=vec3(.064,.122,.152)+vec3(.75,.85,.72)*bar;
  float skyline=hit.x-5.*slope.x;
  float streak=1.-smoothstep(.0,.25,abs(mod(skyline,3.1)-.71));
  reflected+=vec3(.21,.25,.24)*streak;
  return mix(rgb*vec3(.928,.977,.965),reflected,film)+.047*bar;
}

void main(){
  float d=length(toEye),type=coat.a;
  vec3 eye=toEye/max(.001,d);
  vec3 n=normalize(cross(dFdx(p),dFdy(p)));
  bool wrapped=type< -3.5&&type> -4.5;
  if(wrapped)n=normalize(coat.rgb);
  vec3 r=reflect(-eye,n);
  float edge=1.-clamp(dot(eye,n),0.,1.);
  vec2 plane=vec2(p.x+p.z*.66,p.y+p.z*.39);
  vec3 fine=texture2D(grain,plane*vec2(.69,.94)).rgb;
  vec3 head=beam(P);
  float across=fwidth(p.x*2.75),along=fwidth(p.y*9.4);
  vec3 rgb;
  bool display=abs(p.x-5.74)<.653&&p.z< -1.032&&p.z> -1.253&&p.y>.63&&p.y<2.016;
  vec3 diffuser=p.y<1.05?vec3(1.,.71,.43):vec3(.66,.91,1.);
  if(type>10.5){
    // Only dispenser 02 has two live lenses. The outlying machines
    // retain their dark glass even when the bay is occupied.
    float on=type>12.5?0.:type>11.5?indicators.y:indicators.x;
    rgb=vec3(.012,.019,.021)+coat.rgb*(.023+on*3.48)+.041*edge*edge;
  }else if(type>7.5){
    rgb=coat.rgb*(type-7.);
  }else if(wrapped){
    // Long reflected edges on the rolled foil, separate from the ink.
    vec3 key=display?diffuser:vec3(1.,.802,.53);
    float side=max(0.,dot(n,vec3(-.35,.19,.91)));
    float strip=1.-smoothstep(.04,.24,abs(abs(r.x-.08)-.71));
    rgb=texture2D(sheet,st).rgb*key*(.34+.57*side);
    rgb+=key*(.077*strip+.09*edge*edge);
  }else if(type<0.){
    vec3 ink=texture2D(sheet,st).rgb;
    vec3 light=type< -1.5?coat.rgb:vec3(.47,.46,.384);
    rgb=ink*(light+head*.31)*(.968+fine.r*.068);
    rgb+=vec3(.021,.038,.054)*(.41+.59*wet)*edge;
  }else{
    float base=smoothstep(.0,.64,p.y);
    float inside=(1.-smoothstep(13.25,14.7,abs(p.x)))*(1.-smoothstep(4.63,5.05,p.y));
    float front=smoothstep(-3.45,-2.88,p.z);
    float service=inside*front*smoothstep(1.26,2.56,-p.z)*(1.-smoothstep(2.33,2.91,abs(p.x)));
    float polished=type<2.5?1.:0.;
    float alpha=type>6.5?68.:mix(17.,45.,polished*wet);
    vec3 sky=mix(vec3(.064,.077,.09),vec3(.19,.249,.321),.5+.5*n.y);
    vec3 lux=sky*(1.-.69*inside)+head*(.39+.22*polished);
    vec3 shine=vec3(0.);
    if(inside>.001){
      vec2 a=row(n,r,alpha,2.9),b=row(n,r,alpha,.25);
      vec3 warm=vec3(1.,.868,.647),cool=vec3(.448,1.,.809);
      vec3 bounce=vec3(.068,.089,.079)*(1.-smoothstep(3.78,4.8,p.y)*.29);
      lux+=inside*front*(warm*a.x+cool*b.x+bounce);
      shine+=inside*front*(warm*a.y+cool*b.y);
      vec3 window=vec3(clamp(p.x,-2.54,2.54),2.34,-1.55)-p;
      lux+=front*vec3(1.,.528,.183)*.241/(.651+dot(window,window));
      lux+=service*vec3(.173,.118,.052);
    }
    float island=abs(p.x-7.34*clamp(floor(p.x/7.34+.5),-1.,1.));
    vec3 warmEdge=vec3(1.,.455,.068);
    if(abs(p.x)>27.){
      lux+=vec3(.17,.336,.233)*(.33+.67*smoothstep(1.2,4.5,p.y));
      lux+=warmEdge*.12/(.26+abs(p.y-2.13));
    }else{
      // The small lamp under a pump hood warms the trigger grips and
      // the upper shoulder, with quick falloff behind the dispenser.
      vec3 gap=vec3(max(0.,island-.59),p.y-2.451,p.z+.119);
      float lamp=(1.-smoothstep(2.438,2.53,p.y))/(.226+dot(gap,gap));
      lux+=vec3(.145,.105,.057)*lamp;
      lux+=warmEdge*.034/(.177+abs(p.y-4.87));
      lux+=vec3(.01,.397,.246)*.086/(.14+abs(p.y-5.74));
    }
    if(display){
      float height=mod(p.y-.6415,.483);
      float facing=.58+.42*max(0.,n.z);
      lux+=diffuser*facing*(.74+1.8*height);
      shine+=diffuser*(.1+.13*edge)*(1.-smoothstep(.08,.34,abs(r.x-.53)));
    }
    float socket=1.-.46*(1.-smoothstep(.08,.46,p.y))*(1.-smoothstep(.83,1.29,island));
    // Soft contact at each wall joint behind the columns and pump cases.
    float post=min(abs(abs(p.x)-3.),abs(abs(p.x)-10.));
    float wall=smoothstep(-2.2,-1.53,p.z)*(1.-smoothstep(-1.33,-1.08,p.z));
    socket*=1.-wall*(.41*(1.-smoothstep(.26,.91,post))+.25*(1.-smoothstep(.87,1.64,island)));
    float tint=.885+.125*fine.r+.113*fine.b;
    if(type>3.5&&type<4.5) tint*=.68+.41*fine.g;
    if(type>4.5&&type<5.5){
      float groove=fract(p.y*9.4);
      float ridge=.57+.43*smoothstep(.018,.166,groove)+.23*(1.-smoothstep(.012,.062,abs(groove-.81)));
      tint*=mix(ridge,.98,smoothstep(.27,.82,along));
    }
    if(type>5.5&&type<6.5){
      float seam=.72+.246*smoothstep(.007,.032,abs(fract(p.x*2.75)-.5));
      tint*=mix(seam,.954,smoothstep(.14,.61,across));
    }
    float spec=type>6.5?.66:type<1.5?.17:type<2.5?.41:.042;
    vec3 film=mix(vec3(.024,.037,.055),vec3(.132,.194,.287),.5+.5*r.y);
    film*=.15+1.34*edge*edge;
    // Keep broad enamel below the film's lamp haze, preserving real
    // contrast between the backlit marks and the painted sheet around them.
    lux/=(1.+1.38*max(max(lux.r,lux.g),lux.b));
    vec3 surface=coat.rgb;
    if(type<.5)surface*=texture2D(sheet,st).rgb;
    rgb=surface*lux*tint*(.573+.427*base)*socket;
    rgb+=(shine*spec+film*(.177+.98*spec))*(.753+.471*fine.g)*(.65+.35*wet);
  }
  if(eye.z>.035&&p.z< -1.03&&p.y>.60&&p.y<2.65){
    if(display){
      vec2 hit=p.xy+eye.xy*(-1.032-p.z)/eye.z;
      float edgeX=.64-abs(hit.x-5.74),edgeY=.19-abs(mod(hit.y-.6415,.483)-.19);
      if(min(edgeX,edgeY)>0.)rgb=glazing(rgb,eye,hit,-1.032,min(edgeX,edgeY));
    }else if(p.z< -1.382&&p.x> -2.83&&p.x<4.94){
      vec2 hit=p.xy+eye.xy*(-1.382-p.z)/eye.z;
      float counter=min(2.64-abs(hit.x),.58-abs(hit.y-1.742));
      float door=min(.508-abs(hit.x-4.133),.778-abs(hit.y-1.78));
      if(hit.x< -1.72&&hit.y<1.49)counter=-1.;
      float pane=max(counter,door);
      if(pane>0.)rgb=glazing(rgb,eye,hit,-1.382,pane);
    }
  }
  float far=smoothstep(reach-128.,reach-20.,d);
  gl_FragColor=vec4(mix(freewayFog(rgb,P),vec3(.008568,.014444,.024158),far),1.);
}
`;
