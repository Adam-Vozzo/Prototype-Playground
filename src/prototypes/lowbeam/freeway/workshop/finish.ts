import { headLight } from '../../road.ts';
import { nightGLSL } from '../view.ts';
import { roofLights } from '../surface/plan.ts';
import { workshop } from '../visit.ts';
import { middle } from './shutter.ts';
import { clearLamp, waitLamp } from './hall.ts';
import { shadow } from './print.ts';
import { corner } from './services.ts';

const vary=/* glsl */`
varying vec3 P,p,eye;
varying vec4 coat;
varying vec2 st;
`;

export const vertexShader=vary+/* glsl */`
uniform vec2 texel;
attribute vec4 ink;
void main(){
  p=position;
  P=(modelMatrix*vec4(p,1.)).xyz;
  eye=(vec4(cameraPosition-P,0.)*modelMatrix).xyz;
  st=vec2(0.,1.)+texel*uv;
  coat=ink;
  gl_Position=projectionMatrix*(modelViewMatrix*vec4(p,1.));
}
`;

export const fragmentShader=vary+headLight+nightGLSL+/* glsl */`
uniform sampler2D sheet,grain;
uniform mat4 modelMatrix;
uniform float wet,reach,quality,raised;
uniform vec2 texel;
const float spacing=${roofLights.pitch.toFixed(2)};
const float extent=${roofLights.reach.toFixed(2)};

// Resolve a pair of luminous tubes as one area on the reflector. Find
// the closest part of that strip, including the two short end regions.
vec2 lamp(float x,float z,vec3 n,vec3 reflected,float power){
  vec3 l=vec3(x,${roofLights.height.toFixed(3)},z)-p;
  float fade=1.-smoothstep(spacing*.71,spacing,abs(l.x));
  l.x-=clamp(l.x,-1.09,1.09);
  float d=dot(l,l);
  l*=inversesqrt(d+.015);
  float dotR=max(0.,dot(reflected,l));
  float spec=quality>.5?pow(dotR,power):dotR*dotR*dotR*dotR*.19;
  float spread=(.044+max(0.,l.y))/(d+1.61);
  return fade*spread*vec2(.21+.79*max(0.,dot(n,l)),spec);
}
vec2 row(float x,float z,vec3 n,vec3 r,float power){
  return lamp(x,z,n,r,power)+lamp(x+spacing,z,n,r,power);
}

// Short work lights under the tool cupboards. The lamp shades stop
// direct light above the glass and at the back of the wall.
float task(vec3 fixture,float halfWidth){
  vec3 offset=fixture-p;
  offset.x-=clamp(offset.x,-halfWidth,halfWidth);
  return smoothstep(-.042,.165,offset.y)/(.181+dot(offset,offset));
}

void main(){
  float type=coat.w,d=max(.001,length(eye));
  vec3 v=eye/d;
  vec3 n=cross(dFdx(p),dFdy(p));
  n*=inversesqrt(max(1.e-21,dot(n,n)));
  vec3 r=reflect(-v,n);
  float edge=1.-clamp(dot(v,n),0.,1.);
  float end=${workshop.end.toFixed(2)}-abs(p.x);
  vec2 uvw=vec2(p.x+p.z*.724,p.y+p.z*.39);
  vec3 fleck=texture2D(grain,uvw*vec2(.791,.97)).rgb;
  float rib=p.x*3.42+p.z*.18,px=fwidth(rib);
  vec2 holes=p.xy*21.;
  float shrink=fwidth(holes.x)+fwidth(holes.y);
  vec3 rgb;
  if(type>${(waitLamp-.5).toFixed(2)}){
    float safe=step(1.96,raised);
    float lit=type>${(clearLamp-.5).toFixed(2)}?safe:1.-safe;
    rgb=vec3(.009,.013,.017)+coat.rgb*(.042+2.05*lit)+.062*edge*edge;
  }else if(type>7.5){
    rgb=coat.rgb*(type-7.);
  }else if(type< -1.5){
    rgb=texture2D(sheet,st).rgb*coat.rgb*(.962+.069*fleck.r);
    rgb+=vec3(.025,.041,.062)*(.34+.6*wet)*edge;
  }else{
    float wall=abs(p.z);
    float inBay=(1.-smoothstep(5.47,5.67,p.y))*(1.-smoothstep(4.38,4.47,wall));
    inBay*=smoothstep(.0,.36,end)+.84*(1.-smoothstep(.0,.36,end))*max(0.,-sign(p.x)*n.x);
    // Reduce the width of the line of reflected sky on rolled edges.
    // Once the fold is smaller than a pixel it reads as enamel.
    if(type<0.&&end<1.03&&wall<4.073&&n.x*p.x>0.){
      float flatten=.842*smoothstep(3.5,14.,d);
      n=normalize(mix(n,vec3(sign(p.x),0.,0.),flatten));
      r=reflect(-v,n);edge=1.-clamp(dot(v,n),0.,1.);
    }
    float hard=type<2.5||type>6.5?1.:0.;
    float spec=type<.5?.09:type<1.5?.144:type<2.5?.374:type>6.5?.62:.039;
    float gloss=mix(14.,48.+21.*wet,hard);
    vec3 sky=mix(vec3(.061,.065,.076),vec3(.168,.212,.277),.5+n.y*.5);
    vec3 lux=mix(sky,vec3(.038,.053,.073),inBay);
    vec3 shine=vec3(0.);
    if(inBay>.001){
      float x=clamp(floor((p.x+extent)/spacing)*spacing-extent,-extent,extent-spacing);
      vec2 a=row(x,${(roofLights.inner-middle).toFixed(3)},n,r,gloss);
      vec2 b=row(x,${(roofLights.outer-middle).toFixed(3)},n,r,gloss);
      vec3 warm=vec3(1.,.876,.671),cool=vec3(.652,.936,1.);
      lux+=(warm*a.x*3.67+cool*b.x*3.23)*inBay;
      shine+=(warm*a.y+cool*b.y)*inBay*4.5;
      if(wall>3.86&&p.y<3.1){
        vec3 work=vec3(1.,.647,.319);
        if(p.z<0.){
          lux+=work*.32*(task(vec3(7.5,2.102,-4.161),1.775)+task(vec3(-7.5,2.49,-4.165),1.395));
          lux+=cool*.26*(task(vec3(12.5,2.636,-4.165),1.357)+task(vec3(-12.5,2.327,-4.184),1.45));
        }else{
          lux+=work*.23*task(vec3(-2.5,2.402,4.192),1.64);
        }
      }
      if(wall>4.15&&p.y<4.3&&n.z*p.z<0.&&d<95.){
        vec2 q=vec2(${shadow.left.toFixed(1)}+(p.x+${workshop.end.toFixed(2)})*${(shadow.width/(workshop.end*2)).toFixed(5)},
          ${shadow.top.toFixed(1)}+step(0.,p.z)*${shadow.stride.toFixed(1)}+(${shadow.rise.toFixed(1)}-p.y)*${(shadow.height/shadow.rise).toFixed(5)});
        vec3 shelter=texture2D(sheet,vec2(0.,1.)+q*texel).rgb;
        float received=smoothstep(4.15,4.351,wall)*(1.-smoothstep(55.,95.,d));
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
    float dirt=.784+.259*fleck.g+.162*fleck.r;
    if(type>3.5&&type<4.5){
      vec3 dust=texture2D(grain,vec2(uvw.x*.178,uvw.y*.047)).rgb;
      float salt=1.-smoothstep(.01,.97,p.y-.47*dust.b);
      dirt*=(.556+.435*dust.r+.281*fleck.b)*(1.-.36*salt);
      dirt*=.73+.27*smoothstep(0.,.28,abs(3.535-p.y));
      dirt*=.72+.28*smoothstep(0.,.19,abs(1.207-p.y));
    }else if(type>4.5&&type<5.5){
      float punch=smoothstep(.11,.168,length(fract(holes)-.5));
      dirt*=mix(.24+.76*punch,.94,smoothstep(.23,.89,shrink));
    }else if(type>5.5&&type<6.5){
      float seam=abs(fract(rib)-.5);
      dirt*=mix(.641+.38*smoothstep(.014,.074,seam),.974,smoothstep(.14,.66,px));
    }else if(type>6.5){
      float oil=smoothstep(.34,.73,fleck.b+.22*fleck.g);
      dirt*=.97-.47*oil;spec*=.52+.65*oil;
    }
    vec3 base=coat.rgb;
    if(type<0.)base*=texture2D(sheet,st).rgb;
    lux/=(1.+1.04*max(max(lux.r,lux.g),lux.b));
    vec3 reflected=mix(vec3(.022,.029,.034),vec3(.135,.201,.272),.5+r.y*.5);
    float fresnel=.14+edge*edge*(.62+.38*wet);
    rgb=base*lux*sockets*dirt;
    rgb+=(shine*spec+reflected*fresnel*(.142+spec))*(.769+.412*fleck.r);
  }
  float far=smoothstep(reach-144.,reach-24.,d);
  gl_FragColor=vec4(mix(freewayFog(rgb,P),vec3(.008568,.014444,.024158),far),1.);
}
`;
