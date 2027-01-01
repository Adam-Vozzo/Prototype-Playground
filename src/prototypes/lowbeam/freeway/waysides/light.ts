import { headLight } from '../../road.ts';
import { nightGLSL } from '../view.ts';

const common=/* glsl */`
varying vec3 p,world,sight;
varying vec2 label,compass;
varying vec4 coat;
`;
export const vertexShader=common+/* glsl */`
attribute vec4 ink;
uniform vec2 texel;
void main(){
  p=position;
  world=(modelMatrix*vec4(p,1.)).xyz;
  sight=(vec4(cameraPosition-world,0.)*modelMatrix).xyz;
  coat=ink;
  compass=(mat3(modelMatrix)*vec3(p.x-2.56,0.,p.z-.37)).xz;
  label=vec2(0.,1.)+uv*texel;
  gl_Position=projectionMatrix*(modelViewMatrix*vec4(p,1.));
}`;

export const fragmentShader=common+headLight+nightGLSL+/* glsl */`
uniform sampler2D grain,sheet;
uniform float wet,reach,lookout;
uniform vec2 ground,texel;
uniform vec3 accent;
vec3 unit(vec3 a){return a*inversesqrt(max(1.e-20,dot(a,a)));}
void main(){
  vec3 n=unit(cross(dFdx(p),dFdy(p)));
  float d=length(sight),type=floor(coat.w+.5);
  vec3 v=sight/max(.001,d),r=reflect(-v,n);
  float edge=pow(1.-clamp(dot(v,n),0.,1.),3.);
  vec3 rgb;
  if(type<0.){
    rgb=texture2D(sheet,label).rgb*(coat.rgb+beam(world)*.31);
  }else if(type>11.5){
    // Register north in world space on both carriageways. A tapered
    // brass point, intercardinal rays and a red tip sit in the milled rim.
    vec2 q=compass*3.;
    float t=atan(q.x+.000001,-q.y),radius=length(q);
    vec2 a=abs(q);
    float line=min(a.x,a.y)*4.6+max(a.x,a.y);
    float secondary=abs(a.x-a.y)*4.+radius;
    float tick=smoothstep(.19,.48,abs(fract(t*11.459)-.5));
    vec3 brass=vec3(.68,.396,.105);
    rgb=coat.rgb*.67;
    if(secondary<.56)rgb=brass*.64;
    if(line<.83)rgb=q.y< -abs(q.x)?vec3(.97,.102,.02):brass;
    if(radius>.842&&radius<.873)rgb=brass;
    if(radius>.88&&radius<.97)rgb+=brass*tick;
    rgb+=beam(world)*.16;
  }else if(type>10.5){
    float rib=abs(fract(p.y*41.)-.5);
    float shade=mix(.72+.28*smoothstep(.0,.14,rib),.94,smoothstep(.06,.57,fwidth(p.y*41.)));
    rgb=coat.rgb*shade*(.71+.74*abs(dot(n,v)));
  }else if(type>7.5){
    rgb=coat.rgb*(type-6.9);
  }else{
    vec2 plane=vec2(p.x+p.z*.37,p.y+.97*p.z);
    vec3 fleck=texture2D(grain,plane*vec2(.69,.86)).rgb;
    float wood=type<1.5?1.:0.;
    float hard=type==2.||type==6.||type==7.?1.:0.;
    float metal=type==2.?1.:0.;
    float gloss=mix(.022,.173+.21*metal,hard)+.12*wet*wood;
    if(type==7.)gloss=.78;
    vec3 surface=coat.rgb;
    if(wood>.5){
      float ring=texture2D(grain,vec2(p.x*.061+p.z*.141,p.y*1.84+p.z*.89)).r;
      surface*=.7+.46*ring+.18*fleck.g;
    }else if(type==4.)surface*=.73+.31*fleck.g+.19*fleck.b;
    else if(type==5.)surface*=.78+.28*fleck.r;
    else surface*=.92+.135*fleck.r;

    // Warm task lighting under the canopy. A second, cooler pool follows
    // the overhead lamp at each end of the platform.
    vec3 local=vec3(clamp(p.x,-2.18,2.18),mix(2.37,3.2,lookout),.63)-p;
    vec3 lamp=vec3(sign(p.x)*7.1,3.32,.07)-p;
    float power=(1.-smoothstep(2.38,2.82,p.y))/(1.19+dot(local,local));
    vec3 taskDir=unit(local),lampDirLocal=unit(lamp);
    float task=power*(.25+.75*max(0.,dot(n,taskDir)));
    float glint=pow(max(0.,dot(r,taskDir)),mix(14.,42.,hard));
    float pool=(.37+.63*max(0.,dot(n,lampDirLocal)))/(.98+dot(lamp,lamp));
    vec3 warmth=mix(vec3(1.,.636,.367),vec3(.84,.926,1.),lookout);
    vec3 sky=mix(vec3(.082,.093,.129),vec3(.24,.3,.38),.5+.5*n.y);
    vec3 lux=sky+warmth*(2.48*task+.062)+vec3(.71,.79,1.)*pool*2.04;
    lux+=accent*.19/(.49+abs(p.z-.9)+abs(p.y-1.78));
    lux+=beam(world)*(.56+.22*hard);
    vec3 sheen=mix(vec3(.048,.065,.096),vec3(.32,.375,.42),.5+.5*r.y);
    sheen*=.19+.82*edge;
    sheen+=warmth*glint*power*2.96;
    sheen+=vec3(.7,.91,1.)*pool*pow(max(0.,dot(r,lampDirLocal)),27.)*3.4;
    float seat=.68+.32*smoothstep(.015,.36,p.y);
    float contacts=1.;
    if(abs(p.y)<.01&&n.y>.45&&d<90.){
      vec2 uv=vec2(0.,1.)+(ground+19.*p.xz)*texel;
      contacts=mix(texture2D(sheet,uv).r,1.,smoothstep(56.,90.,d));
    }
    rgb=(surface*lux/(1.+.55*max(lux.r,max(lux.g,lux.b)))+sheen*gloss)*seat*contacts;
  }
  float fade=smoothstep(reach-122.,reach-18.,d);
  gl_FragColor=vec4(mix(freewayFog(rgb,world),vec3(.008568,.014444,.024158),fade),1.);
}`;
