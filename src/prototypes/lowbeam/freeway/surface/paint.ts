import { moistureGLSL } from './moisture.ts';
import { parkingPaint } from './parking.ts';
import { servicePaint } from './forecourt.ts';
import { surfaceWear } from './asphalt-wear.ts';
import { roadShadow } from './occlusion.ts';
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
varying vec3 relative,N;
varying vec2 road;
varying vec4 lane,irradiance;
`;
export const roadVertex=varying+/* glsl */`
attribute vec4 mark,pool;
void main(){
  relative=position-cameraPosition; N=normal; road=uv; lane=mark; irradiance=pool;
  gl_Position=projectionMatrix*(modelViewMatrix*vec4(position,1.));
}
`;
export const filtering=/* glsl */`
float U(float x){return clamp(x,0.,1.);}
float cell(float x,float period){return mod(x+.5*period,period)-.5*period;}
float strip(float d,float w,float px){
  // Length of intersection between the stroke and the projected pixel.
  // A subpixel stripe keeps its area instead of turning into a dash.
  return U(min(w,.5*(w+px-abs(d)))/max(.0001,px));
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

export const roadFragment=varying+nightGLSL+roadBeam+filtering+slabShader+paint+servicePaint+surfaceWear+
  parkingPaint+moistureGLSL+lowBeamShader+tailShader+tyreFootGLSL+roadShadow+/* glsl */`
vec3 P;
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
vec3 highlights(vec3 view,vec3 n,vec3 up,vec2 slope,float water,float rough,float f0,
                float scatter,float nearField){
  vec3 light=vec3(0.);
  vec3 ray=reflect(-view,n);
  float width=.009+.045*rough*rough;
  float alpha2=max(.017,rough*rough*rough*rough);
  float k=.125*(rough+1.)*(rough+1.);
  float gv=mix(k,1.,U(dot(n,view)));
  for(int i=0;i<count;i++){
    vec3 incident=sources[i].xyz-P;
    float h=dot(incident,up);
    if(h<=1.4||h>=14.)continue;
    float d2=dot(incident,incident);
    float inv=inversesqrt(max(.01,d2));
    vec3 L=incident*inv;
    float lobe=0.;
    if(nearField>0.){
      // Broad GGX return from the stone faces under a nearby lamp. A
      // finite minimum spread accounts for the width of the diffuser.
      vec3 H=normalize(L+view);
      float nh=U(dot(n,H)),nl=U(dot(n,L));
      float a=1.+(alpha2-1.)*nh*nh;
      float F=mix(f0,1.,pow(1.-U(dot(L,H)),5.));
      float gl=mix(k,1.,nl);
      lobe=nearField*9.7*alpha2*F*nl/(a*a*gv*gl*(d2+7.));
    }
    float heading=dot(L,ray);
    if(heading>.35&&scatter>0.){
      float az=dot(cross(L,ray),up)+slope.x;
      float el=dot(L-ray,up)+slope.y;
      vec2 miss=vec2(az/(width+.246*inv),el/(.241-.112*water));
      float streak=1./(1.+dot(miss,miss));
      lobe+=scatter*streak*streak*smoothstep(.35,.84,heading)*smoothstep(.04,.16,h*inv)/(1.+.00073*d2);
    }
    // Do not light the road underneath a second deck.
    float sameLevel=smoothstep(1.4,3.8,h)*(1.-smoothstep(10.5,14.,h));
    light+=sameLevel*tints[i]*sources[i].w*lobe;
  }
  return light;
}

void main(){
  P=cameraPosition+relative;
  float width=lane.y,d=lane.z,code=lane.w;
  bool layby=code>7.5;
  bool park=code>9.125&&code<9.5;
  bool apron=additionalSeal(code), through=code>5.5 && !apron;
  vec2 metre=sealMetres(road,lane);
  float x=metre.x;
  float s=road.y,ax=abs(x),edge=width-ax,cover=irradiance.w;
  // The small difference across a chip is more accurate relative to
  // the eye than out at kilometre six. Take derivatives before branching.
  vec2 dx=dFdx(metre),dy=dFdy(metre);
  vec3 tangent=dFdx(relative)*dy.y-dFdy(relative)*dx.y;
  vec2 px=clamp((abs(dx)+abs(dy))*.64,.001,1.9);
  vec4 fine=texture2D(grain,metre*vec2(.42,.31));
  vec4 stone=texture2D(grain,metre*vec2(.114,.081)+.168);
  vec4 polish=texture2D(grain,metre*vec2(.63,.009));
  vec4 shift=texture2D(grain,metre*vec2(.024,.013)-.127);
  if(code>4.5 && code<5.5){
    gl_FragColor=vec4(freewayFog(slabFinish(road,px,stone.r),P),1.);
    return;
  }
  vec3 up=normalize(N);
  float dist=length(relative);
  vec3 view=-relative/max(.001,dist);
  float grazing=1.-U(dot(view,up));
  vec4 moisture=sealMoisture(wet,lane,x,fine,stone,polish,shift);
  float track=wheelPath(lane),wheel=moisture.x,rut=moisture.y;
  float water=moisture.z,damp=moisture.w;
  float footprint=max(px.x,px.y);
  float closeUp=(1.-smoothstep(.014,.061,footprint))*(1.-smoothstep(9.,19.,dist));
  float detail=1.-smoothstep(26.,56.,dist);
  const mat2 turn=mat2(.96,.28,-.28,.96);
  vec4 rock=vec4(0.);
  if(closeUp>0.){
    // Rotate off the paving axes. Explicit gradients let the anisotropic
    // sampler integrate the long axis of a grazing tyre-level view.
    vec2 warp=.082*(shift.g+vec2(.19,-.27)*(stone.g-.5)-.5);
    rock=closeUp*(textureGrad(chippings,vec3(turn*metre/.64+warp,0.),turn*dx/.64,turn*dy/.64)
                  -vec4(.5,.5,.47,.522));
  }
  float fray=detail*(.031*(fine.b-.5)+.021*(stone.r-.5)+.014*rock.a);
  float chip=.65*fray+.007*rock.b;
  float yellow=0.,slab=0.,line=0.;
  float gate=park?passOpening(s,d,x,px.y):0.;
  float roles=through?0.:abs(code);
  float inside=step(1.5,roles)*step(0.,x*code)*(1.-smoothstep(57.,61.,d));
  if(apron && layby){
    vec2 marks=parkingMarks(x,d,width,code,px,chip,s);
    if(code>9.5)slab=workshopSlab(x,d,px);
    yellow=marks.y;
    line=max(marks.x,yellow)*(1.-gate);
    inside=gate;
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
  float hall=code>9.5?smoothstep(6.2,6.9,ax)*(1.-smoothstep(19.,20.8,abs(d))):0.;
  float rolling=strip(wheel+.075*(polish.g-.5),.126,.096+px.x);
  vec4 paths=vec4(0.),fitting=vec4(0.);
  vec3 task=vec3(0.);
  float fill=0.,joint=bank*strip(edge-.283,.014,px.x);
  float z=abs(d);
  if(!apron&&detail>0.){
    float cut=cell(s,54.);
    if(abs(cut)<.194){
      vec2 scale=vec2(1./.162,1./.42);
      fitting=textureGrad(chippings,vec3(vec2(x,cut)*scale+.5,7.),dx*scale,dy*scale);
    }
    if(roles<3.5&&width>4.1){
      vec2 finish=reinstatement(metre,track,px,dx,dy,fray,fine,stone)*smoothstep(4.1,4.72,width);
      fill=finish.x*detail;
      joint=max(joint,finish.y*detail);
    }
    joint+=strip(x-.256-.076*(stone.g-.5)+fray,.013,px.x)*smoothstep(3.9,4.54,width)*.46*detail;
  }else if(detail>0.){
    vec2 local=vec2(x,d),scale=vec2(1./11.,1./56.);
    vec2 uv=(local+vec2(16.,28.))*scale;
    float layer=layby?3.:4.;
    vec2 lid=layby?vec2(1.):vec2(x+10.65,d-5.72);
    vec2 grate=vec2(1.);
    if(park){
      scale=vec2(1./20.,sign(d)/42.);
      uv=vec2((x+32.)/20.,(z+1.)/42.);
      layer=d<0.?1.:2.;
      float curb=x-kerbX;
      slab=strip(curb-.268,.268,px.x)*(1.-smoothstep(38.8,endWalk,z));
      float site=s-d;
      if(min(abs(site-ternStart),abs(site-ternReturn))<.1){
        paths.a=footing(vec2(x-rowX,z-2.03),vec2(.48,.44),.072);
      }
      float trench=d<0.?-6.03:33.61;
      lid=vec2(x+22.37,d-trench);
      vec2 q=lid-vec2(.74,0.)+fray;
      fill=bar(q,vec2(1.21,.475),px);
      joint=bar(q,vec2(1.242,.505),px)-fill;
      joint+=strip(curb-.536+fray,.013,px.x)*(1.-smoothstep(38.8,endWalk,z));
      joint+=strip(abs(x-rowX)-3.15+fray,.014,px.x)*(1.-smoothstep(34.,36.,z))*.66;
    }else if(slab>0.){
      float slit=layby?cell(x+8.35,4.4):cell(x+9.2,3.92);
      float split=layby?cell(d,5.):cell(d+2.26,4.52);
      joint=slab*max(strip(slit+fray*.29,.009,px.x),strip(split+fray*.34,.009,px.y));
      if(layby)task=workshopTask(x,d)*hall;
      else if(abs(x+9.2)<1.793)grate=vec2(cell(x+9.2,.326),d+11.92);
    }
    if(min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y))>.004&&(park||slab>0.)){
      vec4 traces=textureGrad(chippings,vec3(uv,layer),dx*scale,dy*scale);
      paths=max(paths,traces);
    }
    if(max(abs(lid.x),abs(lid.y))<.47){
      fitting=textureGrad(chippings,vec3(lid+.5,5.),dx,dy);
      joint=max(joint,fitting.r);
    }
    if(max(abs(grate.x),abs(grate.y))<.45)fitting=textureGrad(chippings,vec3(grate+.5,6.),dx,dy);
    if(code>9.5&&abs(s-d-garageStation)>.1){
      paths.a=0.;
      task=vec3(0.);
    }
    task*=detail;fill*=detail;joint*=detail;
    if(park)slab*=detail;
  }
  paths*=detail;
  fitting*=detail;
  float scoured=U(paths.r*(.93+.57*(fine.g-.5)+.69*(polish.g-.5)));
  float oil=U(paths.g+min(1.,paths.g*6.)*(.43*(fine.g-.5)+.35*(stone.b-.5)));
  Wear w=Wear(max(rolling,scoured),oil,fill,max(joint,fitting.g),max(bank,paths.b),paths.a,fitting.b,fitting.a);

  // Keep sealMoisture's catchments and exposure. Stone tips stand proud
  // of the thin film until the pool floods them. Grit collects in the
  // damp fringe, while the fresh permeable repair drains a little faster.
  float grainHeight=rock.a+.32*(fine.r-.5)+.28*(stone.b-.5);
  float level=water+damp*(.083*w.grit-.09*w.infill-.11*w.tyre-.094*grainHeight);
  float puddle=smoothstep(.727,.837,level);
  float margin=1.-smoothstep(.0,.089,abs(level-.766));
  float film=U(water*(.68+.32*puddle)+.12*damp*margin);
  float grit=w.grit*smoothstep(.48,.81,fine.b+.65*(stone.g-.5)+.67*rock.b);
  float dirt=U(.58*w.tyre+.88*w.oil+.49*w.grit);
  float mineral=.91+.92*(fine.r-.5)+.61*(stone.r-.5)+.39*(fine.g-.5)+.35*(shift.g-.5);
  float chips=(2.04*rock.b+1.23*rock.a)*(1.-.28*w.infill);
  mineral=clamp(mineral+chips*(1.-.68*slab)*(1.-.49*puddle),.15,2.36);
  float roll=1.-.137*rut-.204*w.tyre+.23*(polish.g-.5)+.167*(polish.b-.5);
  vec3 tar=mix(vec3(.105,.109,.115),vec3(.207,.206,.191),slab);
  if(park)tar+=vec3(.036,.035,.031)*(1.-slab)*smoothstep(5.2,13.,ax);
  tar*=mineral*roll*(1.-(.49-.14*slab)*film-.086*damp*margin);
  tar*=max(.12,1.-.32*w.infill-.73*w.seal-.51*w.oil);
  tar+=vec3(.143,.117,.082)*grit*(1.-.64*film);

  // The paint fills some voids. Where wheels cross it, the high faces
  // lose their bead layer first, then whole islands of pigment flake off.
  float thin=detail*(1.-smoothstep(.034,.145,footprint));
  float scuff=stone.g+.42*(fine.g-.5)+.24*(stone.b-.5)+.37*(fine.b-.5);
  float loss=scuff+.24*rock.b+.33*rock.a+.181*dirt+.089*w.seal;
  float flake=smoothstep(.72,.835,loss);
  float holes=smoothstep(.34,.54,-rock.a-.31*rock.b+.29*(fine.r-.5));
  float wear=U(.935+.39*(fine.g-.5)+.26*(fine.r-.5)+.34*rock.b-.28*dirt);
  line*=1.-thin*U(.91*flake+.75*holes+.51*w.seal);
  line*=1.-w.iron;
  vec3 pigment=mix(vec3(.76,.768,.703),vec3(.85,.366,.032),yellow)*wear*(1.-.15*film);
  vec3 albedo=mix(tar,pigment,line);
  albedo=mix(albedo,vec3(.092,.101,.109)*(.61+.57*mineral),w.iron);
  albedo*=1.-.94*w.recess;

  // The shoulders of the raised thermoplastic, lifting sockets and
  // recessed joints return a sliver of light. Convert their height
  // differences back to metres on the banked road before normalising.
  float raised=.0017*line+.002*w.iron-.008*w.recess-.0016*w.seal;
  vec2 dz=vec2(dFdx(raised),dFdy(raised));
  vec3 micro=up;
  if(closeUp>0.){
    tangent*=inversesqrt(max(1.e-18,dot(tangent,tangent)));
    vec2 face=(rock.rg*turn)*(.34-.164*slab)*(1.-.86*puddle)*(1.-.54*line-.6*w.iron);
    vec2 bevel=(dx.yx*dz.y-dy.yx*dz.x)*vec2(1.,-1.)/max(4.e-6,dx.x*dy.y-dx.y*dy.x);
    face+=.38*closeUp*clamp(bevel,vec2(-1.),vec2(1.));
    micro=normalize(up+tangent*face.x+cross(up,tangent)*face.y);
  }
  float rough=.762+.14*grainHeight+.083*grit-.11*w.tyre-.17*w.oil-.066*rut;
  rough=mix(rough,.62+.14*rock.b-.12*dirt,line);
  rough=mix(rough,.44,w.iron);
  rough=clamp(mix(rough,.166,.44*film+.46*puddle),.17,.91);
  vec3 sky=mix(vec3(.033,.055,.099),vec3(.015,.019,.032),cover);
  vec3 beamDir=lampPos-P;
  beamDir*=inversesqrt(max(.01,dot(beamDir,beamDir)));
  vec3 head=deckBeam(P)*clamp(1.+2.25*dot(micro-up,beamDir),.42,1.58);
  vec3 glint=vec3(0.);
  // Exclude the enclosed workshops from direct spill through their walls.
  if(litCars>0 && dist<127. && hall<1.){
    vec3 returned;
    float scatter=max(.038,1.+2.4*(fine.g+stone.b-1.));
    vec3 low=passingLight(P,water*damp,scatter,(fine.g+stone.b-1.)*.173,returned);
    float strength=(1.-hall)*(1.-smoothstep(92.,127.,dist));
    head+=low*strength;
    glint=returned*strength;
  }
  float visibility=roadVisibility(P,up);
  sky*=.72+.28*visibility;
  vec3 rgb=albedo*(sky+(irradiance.rgb+task)*visibility+head*.91)+glint*(1.-.34*line-.57*w.recess);
  rgb+=line*head*(.115+.077*fine.g)*mix(vec3(1.),vec3(.97,.58,.13),yellow);
  float f0=.038-.016*film+.074*w.iron;
  float fresnel=mix(f0,1.,pow(grazing,5.));
  float gloss=(.33+.46*film)*fresnel*(1.-rough)+.08*film;
  rgb+=sky*gloss*(1.-.54*line);
  float nearField=1.-smoothstep(15.,31.,dist);
  if(nearField>0. || (dist<94. && damp>.033)){
    vec2 slope=(fine.rb-.5)*vec2(.088,.32)+(stone.bg-.5)*vec2(.096,.272)
              +(polish.gb-.5)*vec2(.061,.23);
    slope*=1.-.67*puddle;
    float glint=clamp(.32+2.57*(fine.g-.43)+1.51*(stone.g-.47),.045,1.43);
    float breakup=mix(glint,.83,puddle*.68)*(.62+.65*fine.b+.23*polish.r);
    float scatter=(.045+.75*film)*damp*breakup*(1.-smoothstep(52.,93.,dist));
    vec3 spec=highlights(view,micro,up,slope,film,rough,f0,scatter,nearField);
    rgb+=spec*visibility*U(1.-.49*line-.76*w.recess-.38*w.infill);
  }
  float pin=strip(edge-(sharedLane?-.52:.557),.047,px.x)*strip(cell(s-2.,9.),.084,px.y);
  float twin=step(1.5,roles)*step(roles,3.5);
  float centreShift=sign(code)*twin*(1.-smoothstep(120.,176.,d))*max(0.,width-.53);
  float pins=through?1.:mix(smoothstep(48.,52.,d),smoothstep(118.,132.,d),twin);
  if(through && x<0.) pin*=1.-(layby?inside:serviceOpening(d));
  pin*=1.-gate;
  pin+=strip(x+centreShift,.056,px.x)*strip(cell(s-3.,12.),.073,px.y)*pins;
  rgb+=vec3(.87,.824,.637)*(apron?1.:step(roles,3.5))*pin*(.14+head.r*1.7);
  if(tailCount>0 && dist<100.){
    float glow=spill(P,water*damp,.38+fine.g+.6*stone.r,(fine.g+stone.b-1.)*.177);
    rgb+=vec3(1.,.023,.006)*glow*(.38+.67*damp)*(1.-.34*line);
  }
  rgb*=1.-.47*bank;
  if(park&&x< -12.){
    vec2 lightDist=vec2(x+32.,abs(d)-5.);
    float warm=exp(-dot(lightDist,lightDist)*.046);
    rgb*=1.-.41*step(-kerbX,-x)*(1.-smoothstep(endWalk-.2,endWalk+.3,abs(d)));
    rgb+=albedo*vec3(.41,.215,.08)*warm*visibility;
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
  }
  if(roles>1.5 && roles<4.5 && d>55.9 && d<=60.){
    float nose=roles>3.5?ax:lane.x+width-sign(code)*x;
    rgb*=1.-.92*strip(nose,.422,.193)*strip(d-58.65,1.616,.29);
  }
  if(apron && !layby && dist<135.) rgb=mix(forecourtLight(rgb,x,d,water),rgb,smoothstep(95.,135.,dist));
  rgb*=1.-w.shade;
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
