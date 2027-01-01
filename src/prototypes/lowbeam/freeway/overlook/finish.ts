import { headLight } from '../../road.ts';
import { nightGLSL } from '../view.ts';
import { roofLights } from '../surface/plan.ts';
import { asphalt, back, floods, mid, signal, top } from './layout.ts';

const vary=/* glsl */`
varying vec3 p,P,toEye;
varying vec4 coat;
varying vec2 st;
`;
export const vertexShader=vary+/* glsl */`
attribute vec3 station;
attribute vec4 ink;
uniform vec2 texel;
void main(){
  p=station;
  P=(modelMatrix*vec4(position,1.)).xyz;
  toEye=(vec4(cameraPosition-P,0.)*modelMatrix).xyz;
  st=vec2(0.,1.)+texel*uv;
  coat=ink;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}
`;

const {pitch,reach,height,inner,outer}=roofLights;
export const fragmentShader=vary+nightGLSL+headLight+/* glsl */`
uniform sampler2D grain,sheet;
uniform vec4 cars[3];
uniform float wet,limit,seconds,motion,quality;
const vec3 cold=vec3(.54,.802,1.);
const vec3 warm=vec3(1.,.467,.205);

// Overlapping finite strips. A fluorescent lens is recessed in its shoe.
// Very little direct light escapes above the long edges of the housing.
vec2 strip(vec3 n,vec3 ray,float gloss,float x,float z){
  vec3 v=vec3(x,${height},z)-p;
  v.x-=clamp(v.x,-.804,.804);
  float d=dot(v,v);
  vec3 l=v*inversesqrt(.012+d);
  float power=(.035+.965*max(0.,l.y))/(1.62+d);
  float weight=1.-smoothstep(3.3,4.15,abs(v.x));
  float s=max(0.,dot(ray,l));
  float glint=quality>.5?pow(s,gloss):.1*s*s*s*s;
  return vec2(.21+.79*max(0.,dot(n,l)),glint)*power*weight;
}
vec2 row(vec3 n,vec3 ray,float gloss,float z){
  float x=${pitch.toFixed(1)}*floor((p.x+${reach})/${pitch.toFixed(1)})-${reach};
  x=clamp(x,-${reach},${reach-pitch});
  return strip(n,ray,gloss,x,z)+strip(n,ray,gloss,x+${pitch.toFixed(1)},z);
}
vec2 flood(vec3 n,vec3 ray,float gloss,vec3 at){
  vec3 v=at-p;
  float d=dot(v,v);
  vec3 l=v*inversesqrt(.01+d);
  float k=(.09+.91*max(0.,l.y))*22./(5.+d);
  return k*vec2(.16+.84*max(0.,dot(n,l)),pow(max(0.,dot(ray,l)),gloss));
}

// Project the real shelves onto the three glazed openings. The phone
// and its ticket slot are in the gap between the clock and the notices.
vec3 noticeGlass(vec3 color,vec3 eye){
  const float pane=${back+.312};
  vec2 slope=eye.xy/eye.z;
  vec2 hit=p.xy+slope*(pane-p.z);
  float dx=1.92-abs(hit.x-2.244);
  dx=max(dx,max(.603-abs(hit.x+3.622),.724-abs(hit.x+1.068)));
  float rim=min(dx,.601-abs(hit.y-1.725));
  if(rim<=0.)return color;
  vec2 lens=hit-slope*(${outer}-pane);
  float ax=abs(mod(lens.x,${pitch.toFixed(1)})-${(pitch/2).toFixed(1)});
  float strip=(1.-smoothstep(.64,.93,ax))*(1.-smoothstep(.078,.29,abs(lens.y-${height})));
  float sky=smoothstep(2.49,5.4,lens.y);
  vec3 reflected=mix(vec3(.077,.104,.136),vec3(.018,.025,.044),sky)+strip*warm;
  float lip=1.-smoothstep(.0,.034,rim),angle=1.-eye.z;
  return mix(color*(.974-.236*lip),reflected,.054+.363*angle*angle)+.034*lip;
}

void main(){
  float d=length(toEye),kind=floor(coat.a+.5);
  vec3 eye=toEye/max(.001,d);
  vec3 n=normalize(cross(dFdx(p),dFdy(p)));
  vec3 ray=reflect(-eye,n);
  float edge=1.-clamp(dot(n,eye),0.,1.);
  vec2 uv=abs(n.y)>.66?p.xz:abs(n.x)>.66?p.zy:p.xy;
  vec3 grainA=texture2D(grain,uv*.071).rgb;
  vec3 grainB=texture2D(grain,uv*.383).rgb;
  vec3 heads=beam(P);
  vec3 rgb;
  if(kind<0.){
    vec3 ink=texture2D(sheet,st).rgb;
    vec3 light=kind< -1.5?coat.rgb:vec3(.37,.32,.268);
    rgb=ink*(light+.38*heads)*(.941+.118*grainB.r);
    rgb+=edge*edge*vec3(.024,.049,.073)*(.36+.64*wet);
  }else if(kind==8.){
    rgb=coat.rgb*2.46;
  }else if(kind==${signal.toFixed(1)}){
    // Separate LED segments respond to one simulation clock in both mirrors.
    float channel=floor(p.x*21.);
    float meter=.53+.25*sin(channel*2.14+seconds*motion*3.3)+.17*sin(channel*5.8-seconds*motion*5.);
    rgb=coat.rgb*mix(.024,1.24,step(fract(p.y*3.),meter));
  }else{
    float road=1.-smoothstep(4.86,${top},p.y);
    float shelter=(1.-smoothstep(19.35,20.53,abs(p.x)))*road;
    float shine=kind==7.?.88:kind==2.?.36:kind==1.?.18:.036;
    float gloss=13.+72.*shine+17.*wet;
    float cap=.5+.5*n.y;
    vec3 sky=mix(vec3(.057,.064,.081),vec3(.225,.249,.313),cap);
    vec3 light=sky*(1.-.61*shelter)+heads*(.41+.28*shine)*road;
    vec3 spec=vec3(0.);
    float occlusion=1.;
    // Separate the two light fields *inside* the slab. A branch at its
    // exact top lets interpolation error speckle the roof with aisle light.
    if(road>.5){
      vec2 a=row(n,ray,gloss,${outer}),b=row(n,ray,gloss,${inner});
      light+=(warm*a.x+cold*b.x)*4.67+vec3(.084,.105,.127)*shelter;
      spec+=(warm*a.y+cold*b.y)*6.24;
      float portal=max(0.,19.97-abs(p.x));
      float spill=1./(.54+portal*portal+pow(abs(4.69-p.y),2.));
      light+=vec3(.033,.207,.223)*spill;
      float booth=abs(p.x+2.19);
      vec3 v=vec3(max(0.,booth-2.24),p.y-2.48,p.z+14.82);
      light+=vec3(.67,.29,.081)/(.52+dot(v,v));
      float pier=min(abs(abs(p.x)-5.),min(abs(abs(p.x)-10.),abs(abs(p.x)-20.)));
      occlusion=(.51+.49*smoothstep(.03,.59,p.y))*(.74+.26*smoothstep(.3,.68,pier));
      // Local grime on the guards, with a rain lip below each girder.
      float body=smoothstep(3.9,4.12,abs(p.z-(${mid})));
      float splash=1.-smoothstep(.11,.49+.62*grainA.g,p.y);
      float collar=1.-smoothstep(.0,.164,abs(p.y-4.036));
      occlusion*=1.-body*(.31*splash*(.32+grainB.g)+.37*collar);
    }else{
      vec2 a=flood(n,ray,gloss,vec3(${floods[0].slice(0,3)}));
      vec2 b=flood(n,ray,gloss,vec3(${floods[1].slice(0,3)}));
      vec2 c=flood(n,ray,gloss,vec3(${floods[2].slice(0,3)}));
      light+=warm*(a.x+c.x)+cold*b.x;
      spec+=warm*(a.y+c.y)+cold*b.y;
      vec3 window=vec3(max(0.,abs(p.x)-2.12),p.y-6.86,p.z+11.98);
      light+=vec3(1.,.5,.172)*.74/(.87+dot(window,window));
      if(kind==${asphalt.toFixed(1)}){
        // Ground the tyres and tint the apron under each pair of lights.
        for(int i=0;i<3;i++){
          vec4 car=cars[i];
          vec2 v=p.xz-car.xy;
          vec2 q=vec2(dot(v,vec2(car.z,-car.w)),dot(v,car.wz));
          vec2 pad=max(abs(q)-vec2(.78,1.88),0.);
          float shade=1.-smoothstep(.0,.49,length(pad));
          occlusion*=1.-.94*shade;
          vec2 pair=vec2(abs(q.x)-.61,q.y);
          vec2 nose=pair+vec2(0.,2.79),tail=pair-vec2(0.,2.42);
          light+=vec3(1.3,1.23,1.14)/(.51+dot(nose,nose));
          light+=vec3(.76,.047,.012)/(.21+dot(tail,tail));
        }
        shine=.06+wet*.23;
        occlusion*=.53+.47*smoothstep(.0,.74,max(abs(p.x)-2.11,abs(p.z+12.95)-1.43));
        float edgeDist=min(19.968-abs(p.x),4.17-abs(p.z-(${mid})));
        occlusion*=.51+.49*smoothstep(.0,.417,edgeDist);
      }
    }
    float dust=.865+.17*grainA.g+.106*grainB.r;
    if(kind==4.||kind==${asphalt.toFixed(1)})dust*=.51+.66*grainA.g+.28*grainB.b;
    if(kind==5.)dust*=.88+.12*cos(p.y*101.)*(1.-smoothstep(.014,.057,fwidth(p.y)));
    vec3 reflected=mix(vec3(.018,.024,.032),vec3(.092,.149,.218),.5+.5*ray.y);
    light/=1.+.94*max(max(light.x,light.y),light.z);
    rgb=coat.rgb*light*dust;
    rgb+=(spec+reflected*(.24+edge*edge*1.56))*shine*(.73+.51*grainA.r)*(.63+.37*wet);
    rgb*=occlusion;
  }
  if(quality>.5&&p.z<${back+.312}&&p.z>${back+.082}&&abs(p.x)<4.4&&abs(p.y-1.725)<.78&&eye.z>.028)
    rgb=noticeGlass(rgb,eye);
  float fade=smoothstep(limit-148.,limit-22.,d);
  gl_FragColor=vec4(mix(freewayFog(rgb,P),vec3(.008568,.014444,.024158),fade),1.);
}
`;
