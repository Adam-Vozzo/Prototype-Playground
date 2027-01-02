import { moistureGLSL } from './moisture.ts';
import { parkingPaint } from './parking.ts';
import { servicePaint } from './forecourt.ts';
import { lowBeamShader } from './low-beams.ts';
import { tailShader } from './tail.ts';
import { TAIL } from '../../cars/fascia.ts';
import { IBIS_TAIL } from '../../cars/ibis-spec.ts';
import { TOBI_TAIL } from '../../cars/tobi-spec.ts';
import { models } from '../../chassis.ts';
import { tyreFootGLSL } from '../../cars/tyre-foot.ts';
import { headLight } from '../../road.ts';
import { nightGLSL } from '../view.ts';

// As in tyreFoot, the vehicle half-width identifies the three bodies.
const compact=((models[2].half+models[0].half)*.5).toFixed(4);
const wide=((models[1].half+models[0].half)*.5).toFixed(4);
const lenses=[TAIL,IBIS_TAIL,TOBI_TAIL].map(({x,y,z})=>`vec3(${x},${y},${z})`);

const varying=/* glsl */`
varying vec3 P,N;
varying vec2 road;
varying vec4 lane,irradiance;
`;
export const roadVertex=varying+/* glsl */`
attribute vec4 mark,pool;
void main(){
  P=position; N=normal; road=uv; lane=mark; irradiance=pool;
  gl_Position=projectionMatrix*(modelViewMatrix*vec4(position,1.));
}
`;
export const filtering=/* glsl */`
float U(float x){return clamp(x,0.,1.);}
float cell(float x,float period){return mod(x+.5*period,period)-.5*period;}
float strip(float d,float w,float px){
  return (1.-smoothstep(max(0.,w-px),w+px,abs(d)))*min(1.,w/max(.0001,px));
}
`;

// The shared beam describes the optics. Mask the half-space below the
// car's road so headlights cannot illuminate a second road under a bridge.
export const roadBeam=headLight+/* glsl */`
vec3 deckBeam(vec3 p){
  vec3 delta=p-lampPos;
  float fall=dot(delta,cross(lampSide,lampDir))+.029*max(0.,dot(delta,lampDir));
  return beam(p)*smoothstep(-2.4,-.84,fall);
}
`;

export const slabShader=/* glsl */`
vec3 slabFinish(vec2 q,vec2 px,float aggregate){
  float pour=strip(cell(q.y,5.98),.033,px.y);
  float rib=strip(cell(q.x,1.195),.024,px.x);
  float holes=strip(cell(q.y-.19,2.99),.06,px.y)*strip(cell(q.x-.149,1.195),.05,px.x);
  return vec3(.0045,.0063,.0091)*(.85+.26*aggregate-.36*pour-.18*rib-.41*holes);
}
`;

const paint=/* glsl */`
// All distances below are in metres, including the diagonal stroke widths.
// Integrate very narrow strokes over the pixel footprint at a grazing view.
float arrow(float x,float y,vec2 px){
  float u=x-.38*clamp(y,0.,2.8);
  float stem=strip(u,.102,px.x+.25*px.y)*strip(y+.71,2.45,px.y);
  float tip=strip(u+.139,.664*U((3.-y)*.59),px.x+.44*px.y)
            *strip(y-2.05,.98,px.y);
  return max(stem,tip);
}
float markings(float x,float s,float width,float d,float code,vec2 px,float chip){
  float ax=abs(x), edge=width-ax;
  float role=abs(code);
  float full=smoothstep(3.57,4.12,width);
  float dash=strip(cell(s,12.),2.64,px.y);
  float rim=strip(edge-.433,.083+chip,px.x);
  float mainLine=strip(x,.076+chip,px.x)*dash*full;
  if(role<.5 || d>178.) return max(mainLine,rim);
  float hatching=0.,glyph=0.;
  if(role<1.5){
    // The two parallel lines on the main deck open into a V long before
    // the junction. Each side arrives at the edge line of one slip road.
    float w=.433*(1.-smoothstep(0.,42.,d));
    mainLine=strip(ax-w,.09+chip,px.x)*mix(1.,dash,smoothstep(49.,52.,d));
    float stripe=cell(d-ax*1.62,3.3);
    hatching=strip(stripe,.356+chip,px.y+px.x)*(1.-smoothstep(w-.054,w+.02,ax));
    hatching*=1.-smoothstep(26.,35.,d);
    if(code>0.){
      float y=abs(d-58.)<abs(d-109.)?58.-d:109.-d;
      glyph=arrow(ax-2.34,y,px);
    }
  }else if(role<3.5){
    float inside=width-sign(code)*x;
    hatching=strip(cell(d+(lane.x+inside)*1.62,3.3),.356+chip,px.y+px.x);
    hatching*=(1.-smoothstep(.345,.426,inside))*(1.-smoothstep(54.,60.,d));
    // A single through lane has no dashed line through the driver's seat.
    // Introduce the second lane only as the new pavement becomes useful.
    float taper=1.-smoothstep(120.,176.,d);
    float shift=taper*max(0.,width-.53);
    mainLine=strip(x+sign(code)*shift,.079+chip,px.x+.11*px.y)*dash*smoothstep(118.,132.,d);
    if(role>2.5) glyph=arrow(sign(code)*x+1.69,143.-d,px);
  }else{
    return strip(cell(d+ax*1.62,3.3),.356+chip,px.y+px.x);
  }
  return U(max(max(mainLine,rim),max(hatching,glyph)));
}
`;

export const roadFragment=varying+nightGLSL+roadBeam+filtering+slabShader+paint+servicePaint+parkingPaint+moistureGLSL+lowBeamShader+tailShader+tyreFootGLSL+/* glsl */`
uniform sampler2D grain;
uniform vec3 origin;
uniform vec4 body,stored[2];
uniform vec3 storedDir[2];
uniform float wet;
uniform vec4 sources[8];
uniform vec3 tints[8];
uniform int count;

float contact(vec2 v,vec2 dims,float softness){
  vec2 d=abs(v)-dims+.17;
  float gap=length(max(d,0.))+min(0.,max(d.x,d.y))-.17;
  return 1.-smoothstep(-softness*.28,softness,gap);
}

// An extended wet highlight can be on the road while its pole is outside
// the frame. A small distribution of slopes spreads the image along the
// sightline. The screen-space pass adds the scene reflected in the pools.
vec3 streaks(vec3 ray, vec3 up, vec2 slope,float water,float breakup){
  vec3 light=vec3(0.);
  float width=.028-.016*water;
  for(int i=0;i<count;i++){
    vec3 incident=sources[i].xyz-P;
    float d2=dot(incident,incident);
    float inv=inversesqrt(max(.01,d2));
    vec3 L=incident*inv;
    float heading=dot(L,ray);
    float az=dot(cross(L,ray),up)+slope.x;
    float el=dot(L-ray,up)+slope.y;
    vec2 miss=vec2(az/(width+.246*inv),el/(.241-.112*water));
    // A narrow image floats on the film. The exposed stone scatters a
    // softer reflection across the edges of the tyre tracks.
    float brdf=1./(1.+dot(miss,miss));
    vec2 grainLobe=miss*vec2(.31,.69);
    float spread=1./(1.+dot(grainLobe,grainLobe));
    float lobe=.948*brdf*brdf+.108*spread*spread;
    // A camera on a flyover can also see the road below. Reject an
    // emitter outside the height envelope of the receiving pavement.
    float h=dot(incident,up);
    float sameLevel=smoothstep(1.4,3.8,h)*(1.-smoothstep(10.5,14.,h));
    light+=sameLevel*tints[i]*sources[i].w*lobe*smoothstep(.35,.84,heading)
           *smoothstep(.04,.16,dot(L,up))/(1.+.00073*d2);
  }
  return light*breakup;
}

void main(){
  float width=lane.y,d=lane.z,code=lane.w;
  bool layby=code>7.5;
  bool apron=additionalSeal(code), through=code>5.5 && !apron;
  vec2 metre=sealMetres(road,lane);
  float x=metre.x;
  float s=road.y,ax=abs(x),edge=width-ax,cover=irradiance.w;
  vec2 px=clamp(fwidth(metre)*.64,.001,1.9);
  vec4 fine=texture2D(grain,metre*vec2(.42,.31));
  vec4 stone=texture2D(grain,metre*vec2(.114,.081)+.168);
  vec4 polish=texture2D(grain,metre*vec2(.63,.009));
  vec4 shift=texture2D(grain,metre*vec2(.024,.013)-.127);
  if(code>4.5 && code<5.5){
    gl_FragColor=vec4(freewayFog(slabFinish(road,px,stone.r),P),1.);
    return;
  }
  vec3 up=normalize(N);
  vec3 eye=cameraPosition-P;
  float dist=length(eye);
  vec3 view=eye/max(.001,dist);
  float grazing=1.-U(dot(view,up));
  vec4 moisture=sealMoisture(wet,lane,x,fine,stone,polish,shift);
  float track=wheelPath(lane),wheel=moisture.x,rut=moisture.y;
  float water=moisture.z,damp=moisture.w;
  float puddle=smoothstep(.64,.89,water);
  float chip=(fine.b-.5)*.049+(stone.r-.5)*.024;
  float yellow=0.,slab=0.,line=0.;
  float roles=through?0.:abs(code);
  float inside=step(1.5,roles)*step(0.,x*code)*(1.-smoothstep(57.,61.,d));
  if(apron && layby){
    vec2 marks=parkingMarks(x,d,width,code,px,chip);
    slab=smoothstep(5.6,6.4,ax)*(1.-smoothstep(47.,51.,abs(d)));
    yellow=marks.y;
    line=max(marks.x,yellow);
    inside=0.;
  }else if(apron){
    vec3 marks=apronPaint(x,d,width,px,chip);
    yellow=marks.y;slab=marks.z;
    line=max(marks.x,yellow);
    inside=0.;
  }else{
    line=markings(x,s,width,d,through?0.:code,px,chip);
    if(through && x<0.){
      if(x<-2.8) line=layby?
        strip(x+4.367,.083+chip,px.x)*mix(1.,strip(cell(d,6.),1.24,px.y),smoothstep(.02,1.2,lane.x)):
        serviceEdge(x,d,px,chip);
      inside=smoothstep(0.,.64,lane.x);
    }
  }
  // An ochre broken line instead of the concrete gutter. The first
  // stripe and studs lead past the impact shoe on both carriageways.
  bool sharedLane=lane.x>200. && x>3.8 && !apron;
  if(sharedLane){
    inside=1.;
    float run=lane.x-256.;
    yellow=strip(x-5.48,.072+chip,px.x)*strip(cell(run-1.4,6.),1.58,px.y);
    line=max(yellow,strip(x-4.367,.068+chip,px.x)*strip(cell(run-1.3,4.),.78,px.y));
    line=max(line,strip(cell(run+x,2.25),.35,px.y+px.x)*smoothstep(4.36,4.54,x)*(1.-smoothstep(6.,10.,run)));
  }
  float bank=(1.-inside)*(1.-smoothstep(.16,.73,edge))*(apron?1.:step(roles,3.5));
  // Dark sawn outlines around occasional repairs. Keep them in the
  // rolling strip and clear of the hatch, joints and concrete aprons.
  float lengthwise=cell(s-13.5,27.);
  float section=floor(s/27.)+step(0.,x)*17.;
  float repair=fract(section*.75487767);
  float lip=lengthwise+1.86*(shift.g-.5)+.064*(stone.g-.5);
  float band=ax-track+(repair-.68)*1.9+.021*(stone.b-.5);
  float patchWidth=.55+1.22*repair;
  float patchLength=2.24+4.61*fract(section*.4382);
  float patched=step(.72,repair)*smoothstep(4.1,4.72,width)*(apron?0.:1.);
  patched*=1.-smoothstep(2.65,3.52,abs(ax-track));
  float infill=strip(band,patchWidth,px.x)*strip(lip,patchLength,px.y)*patched;
  float bond=strip(band,patchWidth+.028,px.x)*strip(lip,patchLength+.031,px.y)*patched-infill;
  // Alternating fingers slide past one another. The backing angle,
  // rubber throat and two countersunk rows interrupt the thermoplastic.
  float cut=cell(s,54.);
  float tooth=strip(cell(x,.162),.041,px.x);
  float slot=strip(cut+.092*(tooth-.5),.015,px.y);
  float web=strip(abs(cell(x,.162))-.041,.009,px.x)*strip(cut,.049,px.y);
  float joint=max(slot,web);
  float steel=strip(cut,.116,px.y);
  float fastener=strip(abs(cut)-.086,.014,px.y)*strip(cell(x-.042,.162),.016,px.x);
  float resin=max(0.,strip(cut,.167,px.y)-steel);
  water*=1.-.29*infill;
  float seam=strip(edge-.283,.014,px.x)*bank;
  float mineral=.84+.58*(fine.r-.5)+.36*(stone.r-.5)+.35*(fine.g-.5)+.25*(shift.g-.5);
  float rolling=strip(wheel+.075*(polish.g-.5),.126,.096+px.x);
  float roll=1.02-.18*rut-.115*rolling+.27*(polish.g-.5)+.139*(polish.b-.5);
  float wear=U(.88+(fine.g-.5)*.43+(fine.r-.5)*.31);
  float scuff=smoothstep(.59,.79,stone.g+.29*(fine.b-.5)+.41*(polish.g-.5));
  line*=1.-(.47*scuff+.23*smoothstep(.68,.89,fine.r))*(.71+.29*rut)*(1.-smoothstep(.034,.19,px.x));
  vec3 tar=vec3(.104,.109,.116)*mineral*roll*(1.-.49*water);
  tar*=1.-.27*infill-.67*bond;
  if(apron){
    float planks=max(strip(cell(x+9.2,3.92),.014,px.x),strip(cell(d+2.26,4.52),.016,px.y));
    vec3 forecourt=vec3(.196,.199,.193)*mineral*roll*(1.-.34*water-.47*planks);
    tar=mix(tar,forecourt,slab);
    joint*=1.-slab;steel*=1.-slab;
  }
  vec3 pigment=mix(vec3(.76,.768,.703),vec3(.85,.366,.032),yellow)*wear*(1.-.15*water);
  vec3 albedo=mix(tar,pigment,line)*(1.-.65*resin*(1.-slab)-.42*seam);
  albedo=mix(albedo,vec3(.177,.193,.198)*mineral,steel);
  albedo*=max(.07,1.-.91*joint-.62*fastener*steel);
  line*=1.-steel;

  vec3 sky=mix(vec3(.033,.055,.099),vec3(.015,.019,.032),cover);
  vec3 head=deckBeam(P);
  vec3 glint=vec3(0.);
  // Exclude the enclosed workshops from direct spill through their walls.
  float hall=code>9.5?smoothstep(6.2,6.9,ax)*(1.-smoothstep(19.,20.8,abs(d))):0.;
  if(litCars>0 && dist<127. && hall<1.){
    vec3 returned;
    float scatter=max(.038,1.+2.4*(fine.g+stone.b-1.));
    vec3 low=passingLight(P,water*damp,scatter,(fine.g+stone.b-1.)*.173,returned);
    float strength=(1.-hall)*(1.-smoothstep(92.,127.,dist));
    head+=low*strength;
    glint=returned*strength;
  }
  vec3 rgb=albedo*(sky+irradiance.rgb+head*.91)+glint*(1.-.34*line-.57*joint);
  rgb+=line*head*(.115+.077*fine.g)*mix(vec3(1.),vec3(.97,.58,.13),yellow);
  float gloss=.015+water*damp*(.061+.32*pow(grazing,4.));
  gloss+=damp*(.048*steel+.079*puddle*(1.-.52*rut));
  rgb+=sky*gloss*(1.-.54*line);
  if (dist<94. && damp>.033){
    vec2 slope=(fine.rb-.5)*vec2(.088,.32)+(stone.bg-.5)*vec2(.096,.272)
              +(polish.gb-.5)*vec2(.061,.23);
    slope*=1.-.67*puddle;
    float glint=clamp(.32+2.57*(fine.g-.43)+1.51*(stone.g-.47),.045,1.43);
    float breakup=mix(glint,.83,puddle*.68)*(.62+.65*fine.b+.23*polish.r);
    vec3 spec=streaks(reflect(-view,up),up,slope,water,breakup);
    rgb+=spec*(.045+.828*water)*damp*(1.-.66*line-.69*joint-.38*infill)*(1.-smoothstep(52.,93.,dist));
  }
  float pin=strip(edge-(sharedLane?-.52:.557),.047,px.x)*strip(cell(s-2.,9.),.084,px.y);
  float twin=step(1.5,roles)*step(roles,3.5);
  float centreShift=sign(code)*twin*(1.-smoothstep(120.,176.,d))*max(0.,width-.53);
  float pins=through?1.:mix(smoothstep(48.,52.,d),smoothstep(118.,132.,d),twin);
  if(through && x<0.) pin*=1.-(layby?inside:serviceOpening(d));
  pin+=strip(x+centreShift,.056,px.x)*strip(cell(s-3.,12.),.073,px.y)*pins;
  rgb+=vec3(.87,.824,.637)*(apron?1.:step(roles,3.5))*pin*(.14+head.r*1.7);
  if(tailCount>0 && dist<100.){
    float glow=spill(P,water*damp,.38+fine.g+.6*stone.r,(fine.g+stone.b-1.)*.177);
    rgb+=vec3(1.,.023,.006)*glow*(.38+.67*damp)*(1.-.34*line);
  }
  rgb*=1.-.47*bank;
  if(code>9.125&&code<9.5&&x< -12.){
    float stepLine=abs(x+30.45);
    float rim=1.-smoothstep(.02,.38,stepLine);
    vec2 lightDist=vec2(x+32.,abs(d)-5.);
    float warm=exp(-dot(lightDist,lightDist)*.046);
    rgb*=(1.-rim*.69)*(1.-.41*step(30.45,-x));
    rgb+=vec3(.097,.05,.013)*warm*(.7+.36*fine.r);
  }
  if(hall>.001){
    // Pools under the two fluorescent strips break up towards the tool
    // cabinets and skirting. The narrow warm splash is the workbench.
    float bankY=abs(abs(x+10.55)-2.);
    float pool=1.-smoothstep(.48,2.39,bankY);
    float ceiling=.75+.25*cos(1.256637*(d-2.5));
    float scuff=.35+.65*abs(shift.g-.13);
    float slick=strip(abs(x+10.55)-.77,.14,.28);
    float skirt=smoothstep(0.,1.12,3.89-abs(x+10.55));
    float pools=(.53+.27*pool*ceiling+.12*scuff)*(.64+.36*skirt)*(1.-.22*slick);
    rgb*=mix(1.,pools,hall);
    rgb+=hall*vec3(.069,.033,.009)*exp(-.43*(x+14.35)*(x+14.35)-.42*(abs(d)-14.1)*(abs(d)-14.1))*scuff;
  }
  if(roles>1.5 && roles<4.5 && d>55.9 && d<=60.){
    float nose=roles>3.5?ax:lane.x+width-sign(code)*x;
    rgb*=1.-.92*strip(nose,.422,.193)*strip(d-58.65,1.616,.29);
  }
  if(apron && !layby && dist<135.) rgb=mix(forecourtLight(rgb,x,d,water),rgb,smoothstep(95.,135.,dist));
  if(stored[0].w>0. && dist<90.){
    for(int i=0;i<2;i++){
      vec3 offset=P-stored[i].xyz;
      if(dot(offset,offset)>15.)continue;
      vec2 side=vec2(-storedDir[i].z,storedDir[i].x);
      vec2 q=vec2(dot(offset.xz,side),dot(offset.xz,storedDir[i].xz));
      vec2 size=vec2(stored[i].w,storedDir[i].y);
      rgb*=(1.-.92*contact(q,size-vec2(.04,.1),.28))*(1.-.60*contact(q,size,.74));
      rgb*=tyreFoot(q,size.x);
    }
  }
  vec3 rel=P-origin;
  if(dot(rel,rel)<144.){
    vec2 v=vec2(dot(rel,lampSide),dot(rel,lampDir));
    vec2 dims=body.xy;
    // Rear lenses and the collision nose do not sit the same distance
    // from the axles. Extend the shadow to the bumper under the lamps.
    vec3 optic=dims.x<${compact}?${lenses[2]}:dims.x>${wide}?${lenses[1]}:${lenses[0]};
    float rear=max(optic.z,dims.y+.046);
    float extent=v.y<0.?rear-.055:dims.y-.103;
    float block=contact(v,vec2(dims.x-.065,extent),.26);
    float ambient=contact(v,vec2(dims.x+.028,extent+.161),.75);
    rgb*=(1.-.948*block)*(1.-.56*ambient);
    float behind=-v.y-rear;
    if(behind>0. && behind<4.6){
      // A pair of shallow cones only reaches the road beyond the lip.
      // Keep the two pools distinct even with the stop lamps at full power.
      float across=abs(v.x);
      float gap=(across-optic.x-.051*behind)/(.269+.046*behind);
      float along=behind/optic.y-.76;
      float pool=1./(1.+gap*gap+.47*along*along);
      float wash=pool*pool*smoothstep(.06,.37,across);
      // Project each wet streak towards the eye. The mirror pass handles
      // the lens image, so only scatter a broken band over the aggregate.
      vec3 toEye=cameraPosition-origin;
      float backView=-dot(toEye,lampDir)-optic.z;
      float t=clamp((-v.y-optic.z)/max(.1,backView),0.,.55);
      float u=abs(v.x-t*dot(toEye,lampSide))-optic.x*(1.-t);
      float broken=u+.132*(fine.g+stone.b-1.);
      float smear=(1.-smoothstep(.026,.235,abs(broken)))*smoothstep(.3,2.1,backView);
      smear*=water*(.37+.76*fine.g+.44*stone.r)*(1.-smoothstep(.66,4.6,behind));
      float clear=smoothstep(.012,.35,behind)*(1.-smoothstep(3.,4.6,behind));
      rgb+=vec3(1.,.028,.009)*(.042+.235*body.z)*(.35+.65*damp)*clear*(.68*wash+.49*smear);
      if(body.w>.5){
        // Separate white reflectors on the Tobi stacks, Ibis badge and
        // Aster lower lenses. The bumper cuts off the beam near the car.
        vec3 lamp=dims.x<${compact}?vec3(.657,.553,1.738):dims.x>${wide}?vec3(.249,.695,2.05):vec3(.378,.628,2.194);
        float r=-v.y-lamp.z;
        float q=(across-lamp.x-.093*r)/(.31+.31*r);
        float l=r/lamp.y-1.65;
        float poolR=1./(1.+q*q+.16*l*l);
        float lineR=abs(v.x-t*dot(toEye,lampSide))-lamp.x*(1.-t)+.14*(fine.g+stone.r-1.);
        float scatter=(1.-smoothstep(.02,.26,abs(lineR)))*water*smoothstep(.3,1.9,backView);
        rgb+=vec3(.154,.17,.173)*clear*(poolR*poolR+.47*scatter*(.33+fine.g));
      }
    }
    rgb*=tyreFoot(v,dims.x);
  }
  gl_FragColor=vec4(freewayFog(max(vec3(.0007),rgb),P),1.);
}
`;
