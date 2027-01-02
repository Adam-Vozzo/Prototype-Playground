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
uniform sampler2D grain,sheet,contact;
uniform float visit;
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

// Integrated return from the lamp above each landing. At the low
// tread markers the lens faces into the stair, rather than down.
vec2 landingLamp(vec3 n,vec3 ray,float gloss,float x,float y){
  vec3 v=vec3(x,y,-16.762)-p;
  v.x-=clamp(v.x,-.28,.28);
  float d=dot(v,v);
  vec3 l=v*inversesqrt(.014+d);
  float fall=(.11+.89*max(l.y,0.))*9./(.99+d);
  return fall*vec2(.12+.88*max(0.,dot(n,l)),pow(max(0.,dot(ray,l)),gloss));
}
vec2 marker(vec3 n,vec3 ray,float gloss,float h,float a){
  float i=clamp(floor((p.x-a)/1.572+.5),0.,2.);
  vec3 v=vec3(a+i*1.572,h+.476+i*1.036,p.z< -16.4?-17.406:-15.394)-p;
  float d=dot(v,v);
  vec3 l=v*inversesqrt(.003+d);
  float fall=(.21+.79*abs(l.z))*.41/(.123+d);
  return fall*vec2(.08+.92*max(0.,dot(n,l)),pow(max(0.,dot(ray,l)),gloss));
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
    if(kind==11.)shine=.21+.15*wet;
    float gloss=13.+72.*shine+17.*wet;
    float cap=.5+.5*n.y;
    vec3 sky=mix(vec3(.057,.064,.081),vec3(.225,.249,.313),cap);
    vec3 light=sky*(1.-.61*shelter)+heads*(.41+.28*shine)*road;
    vec3 spec=vec3(0.);
    float occlusion=1.;
    // Separate the two light fields *inside* the slab. A branch at its
    // exact top lets interpolation error speckle the roof with aisle light.
    if(p.z< -15.17&&p.x>5.12){
      vec2 low=landingLamp(n,ray,gloss,6.455,3.008)+marker(n,ray,gloss,0.,7.63);
      vec2 high=landingLamp(n,ray,gloss,12.164,5.598)+landingLamp(n,ray,gloss,17.83,8.188)+marker(n,ray,gloss,2.59,12.82);
      light=sky+low.x*cold+high.x*warm;
      spec+=low.y*cold+high.y*warm;
      float border=1.-smoothstep(1.,1.29,abs(p.z+16.4));
      if(kind==11.||kind==12.){
        occlusion*=.46+.54*border;
        float band=1.-smoothstep(.015,.074,fwidth(p.x));
        float tooth=.5+.5*sin(p.x*291.+p.z*217.)*sin(p.z*275.-p.x*203.);
        shine*=mix(.95,.53+.71*tooth,band);
        occlusion*=mix(.98,.67+.31*tooth,band);
      }
    }else if(road>.5){
      vec2 a=row(n,ray,gloss,${outer}),b=row(n,ray,gloss,${inner});
      light+=(warm*a.x+cold*b.x)*4.67+vec3(.084,.105,.127)*shelter;
      spec+=(warm*a.y+cold*b.y)*6.24;
      float portal=max(0.,19.97-abs(p.x));
      float spill=1./(.54+portal*portal+pow(abs(4.69-p.y),2.));
      light+=vec3(.033,.207,.223)*spill;
      vec3 doorLight=vec3(max(0.,abs(p.x-6.5275)-.83),2.401-p.y,-14.947-p.z);
      light+=cold*(.431*max(.0,doorLight.y)/(.14+dot(doorLight,doorLight)));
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
      if(visit>.5&&kind==${asphalt.toFixed(1)}){
        vec3 mask=texture2D(contact,vec2(.5)+vec2(p.x,p.z-(${mid}))*vec2(48./2048.,-48./512.)).rgb;
        a*=mask.r;b*=mask.g;c*=mask.b;
        occlusion*=.18+.82*max(mask.r,max(mask.g,mask.b));
      }
      light+=warm*(a.x+c.x)+cold*b.x;
      spec+=warm*(a.y+c.y)+cold*b.y;
      vec3 window=vec3(max(0.,abs(p.x)-2.12),p.y-6.86,p.z+11.98);
      light+=vec3(1.,.49,.19)*.71/(.91+dot(window,window));
      vec3 local=p-vec3(-.17,5.18,-12.989);
      if(local.y>.17&&local.y<2.56&&abs(local.x)<2.16&&abs(local.z)<1.446){
        // Frosted ceiling tube with a softer, floor-coloured return.
        vec3 v=vec3(clamp(local.x,-1.35,1.35),2.282,-.181)-local;
        float h=dot(v,v);
        vec3 dir=v*inversesqrt(.024+h);
        float k=max(0.,dir.y)*(.09+.91*max(0.,dot(dir,n)));
        light*=.42;
        spec*=.19;
        light+=vec3(1.,.72,.47)*(3.1*k/(.26+h)+.094+.15*max(0.,-n.y));
        spec+=vec3(1.,.768,.56)*(1.8*pow(max(0.,dot(ray,dir)),gloss)/(.361+h));
        // A hood shades the paint. The bar below it gently lights the
        // seams in the pressed panels and is cut by the sill above it.
        if(local.z>1.266&&local.y<.967&&local.x<1.){
          float drop=.96-local.y;
          light+=vec3(1.,.62,.37)*.098/(.069+drop*drop);
          occlusion*=smoothstep(.05,.335,local.y);
        }
        if(local.z<1.162&&local.z>.407){
          float below=abs(local.y-.91);
          float lip=smoothstep(0.,.098,below);
          occlusion*=.53+.47*lip;
          if(local.y<.89)occlusion*=.62;
          vec3 meterRange=vec3(max(0.,abs(local.x+1.42)-.31),local.y-1.356,local.z-.886);
          light+=vec3(.012,.061,.048)/(.102+dot(meterRange,meterRange));
        }
        if(local.y>1.01&&local.z<-.62){
          float inset=max(abs(local.x+.316)-.55,abs(local.y-1.38)-.72);
          occlusion*=.42+.58*smoothstep(-.07,.04,inset);
        }
      }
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
        // Rain breaks up around the high points of the aggregate. The
        // masts and lower strip under the studio hood have finite area.
        float water=smoothstep(.28,.85,grainA.r*.53+grainB.r*.13+wet*.59);
        shine=.061+wet*water*(.16+.45*edge);
        vec3 led=vec3(0.);
        if(ray.y>.001){
          vec2 hit=p.xz+ray.xz*((7.59-p.y)/max(.045,ray.y));
          vec2 v=max(abs(hit-vec2(-.17,-11.51))-vec2(1.94,.12),0.);
          led=vec3(.83,.48,.24)*exp(-dot(v,v)*1.77);
        }
        spec+=led;
        occlusion*=.72+.28*smoothstep(.26,.65,abs(p.x-3.72)+abs(p.z+12.21)*.96);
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
