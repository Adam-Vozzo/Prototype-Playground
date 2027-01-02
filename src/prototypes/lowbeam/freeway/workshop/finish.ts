import { headLight } from '../../road.ts';
import { nightGLSL } from '../view.ts';
import { roofLights } from '../surface/plan.ts';
import { workshop } from '../visit.ts';
import { middle } from './shutter.ts';
import { clearLamp, waitLamp } from './hall.ts';
import { shadow } from './print.ts';
import { corner } from './services.ts';
import { sconce } from './structure.ts';
import { chartLight } from './supplies.ts';
import { localLight } from './light.ts';
import { brdf } from './brdf.ts';
import { keyLight, pilot } from './personal.ts';
import { surface } from './surface.ts';

const vary=/* glsl */`
varying vec3 P,p,eye,stock;
varying vec4 profile;
varying vec4 coat;
varying vec2 st;
`;

export const vertexShader=vary+/* glsl */`
uniform vec2 texel;
attribute vec4 ink,section;
attribute vec3 survey;
void main(){
  stock=survey;profile=section;
  p=abs(survey.x)>19.42&&abs(survey.z)<4.09?position:survey;
  P=(modelMatrix*vec4(position,1.)).xyz;
  eye=(vec4(cameraPosition-P,0.)*modelMatrix).xyz;
  st=vec2(0.,1.)+texel*uv;
  coat=ink;
  gl_Position=projectionMatrix*(modelViewMatrix*vec4(position,1.));
}
`;

export const fragmentShader=vary+headLight+nightGLSL+localLight+brdf+surface+/* glsl */`
uniform mat4 modelMatrix;
uniform float wet,reach,quality,raised,selected;
uniform vec2 texel;
const float spacing=${roofLights.pitch.toFixed(2)};
const float extent=${roofLights.reach.toFixed(2)};

const float inner=${(roofLights.inner-middle).toFixed(3)};
const float outer=${(roofLights.outer-middle).toFixed(3)};
const vec3 cool=vec3(.645,.861,1.);
const vec3 warm=vec3(1.,.834,.614);
const vec3 taskTint=vec3(1.,.592,.304);
void overhead(float x,float z,vec3 tint,vec3 v,vec3 n,vec3 r,Finish coat,inout vec3 lux,inout vec3 shine){
  vec3 at=vec3(x,height,z);
  float fade=(1.-smoothstep(.57*spacing,spacing,abs(x-p.x)))*smoothstep(-.053,.645,height-p.y);
  float shade=.26+.74*clamp((height-p.y)*inversesqrt(.01+sq(height-p.y)+sq(z-p.z)),0.,1.);
  stripLight(at,1.089,.084,tint*fade*shade*1.94,v,n,r,coat,lux,shine);
}

void main(){
  float type=coat.w,d=max(.001,length(eye));
  vec3 v=eye/d;
  vec3 dx=dFdx(p),dy=dFdy(p);
  vec3 face=unit(cross(dx,dy)),n=face;
  if(profile.w<0.&&dot(profile.xyz,profile.xyz)>.1){
    n=unit(profile.xyz)*sign(dot(profile.xyz,face));
  }
  float edge=1.-clamp(dot(v,n),0.,1.);
  float end=${workshop.end.toFixed(2)}-abs(p.x);
  vec3 rgb;
  if(type>${(pilot-.5).toFixed(2)}&&type<${(pilot+2.5).toFixed(2)}){
    float activeKey=1.-step(.5,abs(type-${pilot.toFixed(1)}-selected));
    rgb=coat.rgb*(.014+activeKey*1.08)+.032*edge;
  }else if(type>${(waitLamp-.5).toFixed(2)}&&type<12.5){
    float safe=step(1.96,raised);
    float lit=type>${(clearLamp-.5).toFixed(2)}?safe:1.-safe;
    rgb=vec3(.009,.013,.017)+coat.rgb*(.042+2.05*lit)+.062*edge*edge;
  }else if(type>7.5&&type<10.5){
    rgb=coat.rgb*(type-7.);
  }else if(type< -1.5&&type> -2.5){
    rgb=texture2D(sheet,st).rgb*coat.rgb*(.962+.069*texture2D(grain,p.xy).r);
    rgb+=vec3(.025,.041,.062)*(.34+.6*wet)*edge;
  }else{
    float wall=abs(p.z);
    float inBay=(1.-smoothstep(5.47,5.67,p.y))*(1.-smoothstep(4.38,4.47,wall));
    inBay*=mix(.84*max(0.,-sign(p.x)*n.x),1.,smoothstep(0.,.36,end));
    Finish layer;
    if(d<68.){
      layer=finishAt(floor(type+.5),d,dx,dy,face,n);
    }else{
      vec3 ink=type< -3.5&&type> -4.5?vec3(1.):coat.rgb;
      vec3 paint=type<0.?ink*texture2D(sheet,st).rgb:coat.rgb;
      layer=Finish(paint,vec3(.04),.48);
    }
    if(end<.16&&wall<4.073&&p.y>raised+.159){
      layer.rough=max(layer.rough,.49);
      n=unit(mix(n,vec3(sign(n.x),0.,0.),.97*smoothstep(2.5,12.,d)));
    }
    vec3 r=reflect(-v,n);
    vec3 sky=mix(vec3(.055,.068,.083),vec3(.144,.187,.238),.5+n.y*.5);
    vec3 lux=mix(sky,vec3(.014,.021,.035),inBay);
    vec3 shine=vec3(0.);
    float contact=1.;
    if(inBay>.001){
      float x=clamp(floor((p.x+extent)/spacing)*spacing-extent,-extent,extent-spacing);
      float cover=1.;
      vec3 direct=vec3(0.),glint=vec3(0.);
      // Indirect light from the deck reaches the undersides of the
      // hangers and girts. Direct light stops at their reflector.
      vec3 bounce=vec3(.055,.052,.046)*(.75-.49*n.y);
      if(p.z< -3.94&&p.x<0.&&p.x> -5.&&p.y<3.34){
        vec3 lamp=vec3(${sconce.x},${sconce.y-.014},${sconce.z});
        vec3 q=lamp-p;
        float gate=smoothstep(-.026,.214,q.y)*(1.-smoothstep(.57,2.14,abs(q.x)));
        gate*=smoothstep(.89,1.94,p.y);
        stripLight(lamp,${sconce.span/2},.027,warm*gate*.8,v,n,r,layer,direct,glint);
        bounce+=taskTint*.078*gate/(.32+dot(q,q));
      }
      // The open key cubby has a short lamp under the label shelf. Its
      // two returns and threshold screen it from the next locker.
      float cubby=(1.-smoothstep(.267,.302,abs(p.x+2.5)))*smoothstep(4.066,4.11,p.z);
      cubby*=smoothstep(1.22,1.25,p.y)*(1.-smoothstep(1.67,1.7,p.y));
      if(cubby>0.){
        vec3 lamp=vec3(-2.5,${keyLight.y},datum-${keyLight.depth});
        float gate=smoothstep(0.,.038,lamp.y-p.y)*cubby;
        vec2 shadow=keyShadow(lamp);
        contact=shadow.x;
        stripLight(lamp,${keyLight.span/2},.014,warm*gate*shadow.y*.179,v,n,r,layer,direct,glint);
        bounce+=taskTint*.081*gate;
      }
      if(wall>3.91&&p.y<3.13&&p.y>.01&&d<63.){
        int slot=p.z>0.?(p.x<0.?6:7):int(floor((p.x+20.)/5.))-(p.x>0.?2:0);
        vec4 bulb=fittings[clamp(slot,0,7)];
        float local=p.x-bulb.x;
        if(abs(local)<2.02){
          vec2 origin=vec2(float(slot%4),float(slot/4))*size;
          float u=local/width+.5;
          float roof=datum-abs(p.z>0.?inner:outer);
          vec3 baked=shade(origin,u,datum-wall,p.y,bulb,roof);
          contact=mix(baked.x,contact,cubby);
          cover=mix(.081,1.,baked.y);
          float w=abs(bulb.w);
          if(w>0.){
            vec3 lamp=vec3(bulb.x,bulb.y,sign(p.z)*(datum-bulb.z));
            vec3 q=lamp-p;q.x-=clamp(q.x,-w,w);
            float d2=dot(q,q);
            vec3 tint=bulb.w>0.?taskTint:cool;
            float cone=smoothstep(-.035,.193,q.y)*(1.-smoothstep(2.1,5.95,d2));
            float strength=bulb.w>0.?.795:.646;
            strength*=1.-.905*cubby;
            stripLight(lamp,w,.033,tint*cone*baked.z*strength,v,n,r,layer,direct,glint);
            // A finite patch returning the strip's colour from the bench
            // and backboard. Shelf and tool contacts still lose energy.
            float deck=1.-smoothstep(.06,.88,abs(p.y-1.));
            float returnLight=.38+.42*max(0.,-n.y)+.2*max(0.,n.z*sign(p.z));
            bounce+=tint*(.145+.284*deck)*returnLight*cone/(.52+d2);
          }
        }
      }
      if(p.z< -3.92&&p.y<2.7&&p.y>2.08&&abs(p.x-12.5)<2.){
        stripLight(vec3(12.5,2.636,-4.165),1.357,.022,cool*.162,v,n,r,layer,direct,glint);
      }
      if(p.z< -4.&&p.y>.88&&p.y<1.5&&abs(p.x-12.5)<1.61){
        vec3 lamp=vec3(12.5,${chartLight.height},${chartLight.depth}-datum);
        float gate=smoothstep(.009,.064,lamp.y-p.y)*smoothstep(.88,.928,p.y);
        gate*=1.-smoothstep(1.13,1.6,abs(p.x-12.5));
        stripLight(lamp,${chartLight.span/2},.025,cool*gate*.186,v,n,r,layer,direct,glint);
        bounce+=cool*.059*gate;
      }
      vec3 overheadLux=vec3(0.),overheadShine=vec3(0.);
      overhead(x,inner,warm,v,n,r,layer,overheadLux,overheadShine);
      overhead(x+spacing,inner,warm,v,n,r,layer,overheadLux,overheadShine);
      overhead(x,outer,cool,v,n,r,layer,overheadLux,overheadShine);
      overhead(x+spacing,outer,cool,v,n,r,layer,overheadLux,overheadShine);
      lux+=bounce*inBay;
      lux+=(direct+overheadLux*cover)*inBay;
      shine+=(glint+overheadShine*cover)*inBay;
      if(wall>4.15&&p.y<4.3&&n.z*p.z<0.&&d<95.){
        vec2 q=vec2(${shadow.left.toFixed(1)}+(p.x+${workshop.end.toFixed(2)})*${(shadow.width/(workshop.end*2)).toFixed(5)},
          ${shadow.top.toFixed(1)}+step(0.,p.z)*${shadow.stride.toFixed(1)}+(${shadow.rise.toFixed(1)}-p.y)*${(shadow.height/shadow.rise).toFixed(5)});
        vec3 shelter=texture2D(sheet,vec2(0.,1.)+q*texel).rgb;
        float received=smoothstep(4.235,4.365,wall)*(1.-smoothstep(55.,95.,d));
        lux*=mix(vec3(1.),shelter,received);
        shine*=1.-received*.64;
      }
    }
    vec3 light=beam(P);
    lux+=light*(.19+.34*max(0.,dot(n,(vec4(-lampDir,0.)*modelMatrix).xyz)));
    // The last window in each run catches the underside of a work strip.
    // Graze the jamb and the back of the moving steel, cutting off the
    // outside face of the door behind the stop. The other bays stay dark.
    if(end<5.25&&p.y<2.96&&p.z>1.16){
      vec3 q=vec3(sign(p.x)*${corner.along},${corner.height},${corner.depth})-p;
      q.x-=clamp(q.x,-${corner.width/2},${corner.width/2});
      float radius=dot(q,q);
      float cone=smoothstep(-.142,.241,q.y)*(1.-smoothstep(5.2,10.45,radius));
      float back=step(.0,n.x*p.x)*(1.-smoothstep(.073,.316,end));
      float facing=.24+.76*max(0.,dot(n,q)*inversesqrt(.012+radius));
      float slot=mix(1.,.36*smoothstep(3.31,4.045,p.z),back);
      lux+=vec3(1.,.516,.195)*cone*slot*facing*2.09/(.297+radius);
    }
    // Wash below the lit end panels, blocked by the roller on the dry side.
    float header=(1.-smoothstep(.025,.61,end))/(1.07+abs(4.92-p.y));
    lux+=vec3(.26,.222,.158)*header;
    float post=abs(mod(p.x+2.5,5.)-2.5);
    float sockets=1.-.61*(1.-smoothstep(.115,.51,post))*smoothstep(4.215,4.37,wall);
    sockets*=.53+.47*smoothstep(-.026,.52,p.y);
    vec3 reflection=room(r,layer.rough,inBay);
    vec3 fresnel=schlick(layer.f0,dot(v,n));
    reflection*=fresnel*(1.-.82*layer.rough);
    float shelter=sockets*contact;
    lux/=1.+.58*max(max(lux.r,lux.g),lux.b);
    rgb=layer.albedo*lux*shelter+(shine+reflection)*sqrt(shelter);
  }
  float far=smoothstep(reach-144.,reach-24.,d);
  gl_FragColor=vec4(mix(freewayFog(rgb,P),vec3(.008568,.014444,.024158),far),1.);
}
`;
