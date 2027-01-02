import { cabinetOffset } from './dispensers.ts';
import { headLight } from '../../road.ts';
import * as finish from './fitout.ts';
import { nightGLSL } from '../view.ts';

const common=/* glsl */`
varying vec3 p,world,sight,face;
varying vec2 label,compass;
varying vec4 coat;
uniform float district,clock;
const float bankZ=${cabinetOffset};
`;
export const vertexShader=common+/* glsl */`
attribute vec4 ink;
uniform vec2 texel;
void main(){
  p=position;
  if(ink.w==${finish.clockHand}.){
    vec2 centre=vec2(-.707,1.713);
    float a=.104719755*clock;
    p.xy=centre+mat2(cos(a),-sin(a),sin(a),cos(a))*(p.xy-centre);
  }
  if(ink.w==${finish.cloth}.){
    // Free cloth is pinned at the top. The same simulation clock drives
    // the sleeves, their printed faces and the vapour above the pass.
    float flap=clamp((2.18-p.y)*.84,0.,1.);
    p.z+=flap*(.035*sin(2.8*p.x+1.7*clock)+.014*sin(13.*p.x+4.*p.y-2.6*clock));
  }
  if(ink.w==${finish.bunting}.){
    float freeEdge=clamp((p.x-6.018+.286*(4.086-p.y))/.91,0.,1.);
    float phase=p.x*8.1-p.y*.83-clock*2.75;
    p.z+=freeEdge*(.123*sin(phase)+.044*sin(phase*1.5+p.y*2.1));
    p.y+=freeEdge*.039*sin(phase*1.07+.36);
  }
  world=(modelMatrix*vec4(p,1.)).xyz;
  sight=(vec4(cameraPosition-world,0.)*modelMatrix).xyz;
  face=normal;coat=ink;
  compass=(mat3(modelMatrix)*vec3(p.x-2.56,0.,p.z-.37)).xz;
  label=vec2(0.,1.)+uv*texel;
  gl_Position=projectionMatrix*(modelViewMatrix*vec4(p,1.));
}`;

const lighting=/* glsl */`
uniform sampler2D grain,sheet,shade;
uniform float wet,reach,lookout;
uniform vec2 ground,texel;
uniform vec3 accent;
vec3 unit(vec3 a){return a*inversesqrt(max(1.e-20,dot(a,a)));}
float sat(float x){return clamp(x,0.,1.);}
float fifth(float a){float b=a*a;return b*b*a;}
vec2 address(vec2 p){return .5+p/vec2(7.5,4.6);}
float shadowAt(vec2 uv,float h){
  return smoothstep(.006,.032,texture2D(shade,uv).r*(255./105.)-h);
}
float filteredShadow(vec2 uv,float height){
  const vec2 stepUV=vec2(1./512.,1./320.);
  // Quadratic B-spline in texel space. Blend visibility after the depth
  // test, so a bright edge cannot leak through a thin sill or tray.
  vec2 t=fract(uv/stepUV);
  vec2 a=.5*(1.-t)*(1.-t),c=.5*t*t;
  vec2 centre=uv+stepUV*(.5-t);
  vec3 wx=vec3(a.x,1.-a.x-c.x,c.x);
  vec3 wy=vec3(a.y,1.-a.y-c.y,c.y);
  float blocked=0.;
  for(int j=0;j<3;j++){
    vec2 q=centre+vec2(0.,(float(j)-1.)*stepUV.y);
    vec2 dx=vec2(stepUV.x,0.);
    blocked+=wy[j]*dot(wx,vec3(shadowAt(q-dx,height),shadowAt(q,height),shadowAt(q+dx,height)));
  }
  return blocked;
}
// The cabinet, shelves and objects on the counter cast into one another.
// Compare the receiver along both axes. Behind a lip the work light drops
// out, but light reflected by an exposed surface below can still reach it.
void windowLight(vec3 q,vec3 n,out float key,out float openSky,out vec3 bounce){
  vec2 task=address(q.xz-vec2(.155,.39)*(q.y-1.));
  float height=q.y+.012*(1.-abs(n.y));
  key=1.-filteredShadow(task,height);
  vec2 front=address(vec2(q.x,q.y-1.-.172*q.z));
  float sill=texture2D(shade,front).g*(255./70.)-1.8-q.z;
  vec2 floorUV=address(q.xz);
  vec2 below=texture2D(shade,floorUV).ba;
  float recess=below.x*(255./105.)-q.y;
  float raised=smoothstep(.014,.11,recess),lip=smoothstep(.018,.12,sill);
  openSky=(1.-.58*lip)*(1.-.38*raised);
  float v=floor(below.y*255.+.5);
  vec3 dye=vec3(floor(v/32.)/7.,mod(floor(v/4.),8.)/7.,mod(v,4.)/3.);
  float transfer=smoothstep(-.88,-.16,recess)*(1.-smoothstep(-.10,-.014,recess));
  bounce=dye*transfer*(.54-.46*n.y);
}
vec3 fresnel(vec3 f,float cosine){return f+(1.-f)*fifth(1.-sat(cosine));}
// Closest point on a fluorescent tube to the reflected sightline. Broaden
// its GGX lobe by the tube's angular width. The diffuse lobe integrates a
// wider area than the specular reflection on a glazed or polished surface.
vec3 tube(vec3 axis,float span,vec3 n,vec3 v,vec3 r,vec3 f0,float rough){
  float t=max(0.,dot(axis.yz,r.yz)/max(.001,dot(r.yz,r.yz)));
  axis.x+=clamp(t*r.x-axis.x,-span,span);
  vec3 l=unit(axis),h=unit(v+l);
  float nh=sat(dot(n,h)),nv=max(.026,dot(n,v)),nl=sat(dot(n,l));
  float a=min(1.,rough*rough+.031/max(.16,length(axis)));
  float den=1.+(a*a-1.)*nh*nh;
  float ggx=a*a/(3.14159*den*den);
  float visibility=.5/max(.035,nl*mix(nv,1.,a)+nv*mix(nl,1.,a));
  return fresnel(f0,dot(h,v))*min(7.,ggx*visibility*nl)*(.64/(.62+dot(axis,axis)));
}
vec3 reflected(vec3 r,vec3 q,float rough,float inside){
  vec3 colour=mix(vec3(.018,.023,.037),vec3(.103,.159,.232),.5+.5*r.y);
  float blur=.022+.33*rough*rough;
  float horizon=1.-smoothstep(.0,blur+.06,abs(r.y+.053));
  float lamps=smoothstep(.56,.99,cos(13.*r.x+q.x*.39));
  colour+=horizon*mix(vec3(.046,.061,.079),vec3(.88,.58,.27),lamps)*smoothstep(.2,.69,r.z);
  // Reflection of the worktop and the bright aperture in the dark back wall.
  float counter=1.-smoothstep(0.,blur*2.+.18,abs(r.y+.24));
  colour+=vec3(.46,.266,.132)*counter*inside*sat(-r.z+.12);
  colour+=vec3(.28,.35,.43)*inside*smoothstep(.0,.45,r.z)*(.43+.57*smoothstep(-.26,.21,r.y));
  return colour;
}
`;

export const fragmentShader=common+headLight+nightGLSL+lighting+/* glsl */`
void main(){
  vec3 geometric=unit(cross(dFdx(p),dFdy(p)));
  float d=length(sight),type=floor(coat.w+.5);
  vec3 v=sight/max(.001,d);
  vec3 n=unit(face);
  if(dot(n,geometric)<0.)n=-n;
  if(dot(n,geometric)<.25)n=geometric;
  float near=1.-smoothstep(26.,54.,d);
  vec3 rgb;
  if(type == -2.){
    vec3 print=texture2D(sheet,label).rgb;
    rgb=print*(.73*coat.rgb+beam(world)*.18);
  }else if(type == 12.){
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
  }else if(type==11.||type==${finish.paperInk}.){
    float rib=abs(fract(p.y*54.)-.5);
    float paperShade=mix(.52+.48*smoothstep(.01,.155,rib),.93,smoothstep(.06,.67,fwidth(p.y*54.)));
    vec3 ink=district==3.?vec3(.69,.117,.022):coat.rgb;
    if(type==${finish.paperInk}.){
      vec3 print=texture2D(sheet,label).rgb;
      ink*=smoothstep(.45,.93,print.r);
    }
    rgb=ink*paperShade*(.41+.93*abs(dot(n,v)));
  }else if(type>=8.&&type<11.){
    rgb=coat.rgb*(type-7.17);
    if(district==10.&&type==8.&&p.y>.95&&p.y<1.77&&p.z<bankZ+.31)rgb*=.46;
  }else{
    vec3 surface=coat.rgb;
    bool sleeve=type == -4.,wood=type==1.||type==${finish.worktop}.||type==${finish.post}.,metal=type==2.,pane=type==7.;
    bool glossy=type==${finish.glaze}.||type==${finish.broth}.||pane||type==${finish.lens}.;
    bool fabric=type==5.||type==${finish.cloth}.||type==${finish.bunting}.;
    if(type<0.||type==${finish.cloth}.)surface=texture2D(sheet,label).rgb;
    if(sleeve)n=unit(coat.rgb);
    vec3 orient=abs(geometric);
    vec2 plane=orient.y>.67?p.xz:orient.x>.73?p.zy:p.xy;
    vec3 grain0=texture2D(grain,plane*vec2(.79,1.31)).rgb;
    float rough=metal?.292:glossy?.164:wood?.43:type==6.||sleeve?.342:type==3.?.72:.68;
    float shelter=(1.-smoothstep(2.05,2.66,p.y))*(1.-smoothstep(2.56,3.49,abs(p.x)))*(1.-lookout);
    vec3 detail=vec3(0.);
    if(wood){
      vec2 board=orient.y>.62?p.xz:p.xy;
      if(type==${finish.post}.&&orient.y<.61)board=plane.yx;
      vec2 st=board*vec2(.104,2.97)+vec2(p.z*.31,.127*grain0.g);
      vec3 veins=texture2D(grain,st).rgb;
      float ring=sin(st.y*97.+11.*veins.g);
      float band=1.-smoothstep(.012,.043,fwidth(st.y));
      surface*=.46+.83*veins.g+.15*veins.r+ring*.098*band;
      rough+=.17*(veins.b-.5);
      if(type==${finish.worktop}.&&orient.y>.65){
        // Joined maple boards, a little cloudy along the side nearest
        // the stools. Wiping breaks the varnish down at the front edge.
        float z=p.z+.046;
        float seam=abs(fract(z/.161)-.5);
        float stock=floor(z/.161+.5);
        vec2 q=vec2(p.x*.22+.71*stock,z*.93);
        float figure=texture2D(grain,q*vec2(.74,1.67)).g;
        float growth=.5+.5*sin(361.*z+figure*16.+.62*sin(p.x*12.)+stock*7.1);
        float joint=1.-smoothstep(.0,.016,seam);
        surface*=mix(1.,.668+.23*figure+.089*growth-.33*joint+.05*cos(stock*5.),near);
        rough=.283+.17*(1.-figure)+.09*growth+.25*joint;
      }
      detail=vec3(0.,1.,.72)*(.055*(veins.g-.5)+ring*.013*band);
    }else if(type==${finish.pegboard}.){
      vec2 holes=p.xy/.036;
      float pore=1.-smoothstep(.061,.132,length(fract(holes)-.5));
      surface*=.82-.62*pore*(1.-smoothstep(.027,.061,fwidth(p.x)));
    }else if(type==${finish.tile}.){
      vec2 grid=p.xy/vec2(.213,.112);
      vec2 edge=abs(fract(grid)-.5);
      float joint=smoothstep(.478,.496,max(edge.x,edge.y));
      float wear=.82+.15*grain0.g+.12*grain0.r;
      float bevel=smoothstep(.427,.479,max(edge.x,edge.y));
      surface*=wear*(1.-joint*.69*near);
      detail=vec3((fract(grid)-.5)*bevel*.27,0.);
      rough=.26+.45*joint;
    }else if(type==4.){
      // Sanded concrete and saw cuts, lit only along the upper arris.
      surface*=.57+.44*grain0.g+.32*grain0.b+.11*grain0.r;
      if(n.y>.7&&abs(p.y)<.012){
        vec2 gap=abs(fract(p.xz*2.+.5)-.5);
        surface*=1.-.48*near*(1.-smoothstep(.0,.019,min(gap.x,gap.y)));
      }
      detail=.13*(grain0-.5);
    }else if(fabric){
      vec2 threads=cos(plane*vec2(1880.,1580.));
      float weave=1.-smoothstep(.001,.005,fwidth(plane).x+fwidth(plane).y);
      surface*=.68+.41*grain0.g+.19*grain0.r+.074*weave*threads.x*threads.y;
      rough=.866;
    }else if(metal){
      vec3 brush=texture2D(grain,plane*vec2(.148,3.2)).rgb;
      detail=vec3(.012,.092,.046)*(brush-.5);
      rough+=.19*(brush.r-.5)+.16*(grain0.g-.5);
      surface*=.83+.225*grain0.g+.119*brush.b;
    }else if(type==${finish.peel}.||type==${finish.rind}.){
      vec3 skin=texture2D(grain,p.xy*3.52+p.z*vec2(1.3,2.)).rgb;
      surface*=.46+.76*skin.g+.24*skin.r;
      detail=.169*(skin-.5);
      rough=.47+skin.g*.15;
      if(type==${finish.rind}.){
        vec2 q=plane*270.+skin.g*16.;
        float web=smoothstep(.91,1.,max(sin(q.x+q.y),sin(q.x-q.y)));
        surface=mix(surface,vec3(.82,.77,.49),web*.57*near);
      }
    }else if(type==${finish.broth}.){
      vec3 oil=texture2D(grain,p.xz*5.1+.017*clock).rgb;
      detail=(oil-.5)*.075;
      surface*=.67+.49*oil.g+.48*smoothstep(.64,.79,oil.b);
    }else{
      detail=(grain0-.5)*(glossy?.008:.023);
      surface*=.916+.12*grain0.g+.043*grain0.r;
      rough+=.104*(grain0.g-.5);
    }
    float damp=wet*(1.-shelter)*sat(.84*n.y+.16)*(fabric?.0:1.);
    rough=clamp(rough-.169*damp,.116,.97);
    n=unit(n+near*(detail-n*dot(detail,n)));
    vec3 r=reflect(-v,n);
    float nv=sat(dot(n,v));
    vec3 f0=metal?mix(vec3(.096),surface,.68):vec3(glossy?.053:.039);
    vec3 lamp=vec3(sign(p.x)*7.1,3.32,.07)-p;
    vec3 warm=vec3(1.,.634,.35);
    vec3 lampCenter=vec3(0.,2.249,.226);
    float span=2.02;
    if(district==10.){lampCenter=vec3(0.,2.258,.94);warm=vec3(.77,.921,1.);span=2.1;}
    if(district==6.){lampCenter=vec3(0.,2.258,.79);span=2.42;}
    if(district==20.){lampCenter=vec3(0.,2.18,.817);span=2.311;}
    if(district==14.){
      lampCenter=vec3(-1.836,2.069,.051);span=1.277;
      if(p.x>-.164){lampCenter=vec3(2.663,2.122,.979);span=2.694;warm=vec3(.49,.77,.92);}
    }
    if(lookout>.5){
      lampCenter=vec3(-3.138,1.99,-.43);span=.64;
      if(district==11.){lampCenter=vec3(0.,2.559+.016*p.x*p.x,.049);span=5.16;}
      if(district==18.&&p.x>2.){lampCenter=vec3(4.753,2.206,-.61);span=.81;}
      if(district==9.&&p.x>1.){lampCenter=vec3(4.94,2.832,-.326);span=.3;}
    }
    vec3 axis=lampCenter-p,light=axis;
    light.x-=clamp(light.x,-span,span);
    float key=1.,openSky=1.;
    vec3 bounce=vec3(0.);
    if(lookout<.5&&near>0.&&abs(p.x)<3.51&&p.y<2.27){
      windowLight(p+.006*geometric,n,key,openSky,bounce);
      float fade=near*(1.-smoothstep(3.23,3.51,abs(p.x)));
      key=mix(1.,key,fade);openSky=mix(1.,openSky,fade);bounce*=fade;
    }
    float under=smoothstep(-.02,.12,light.y);
    vec3 l=unit(light),side=unit(lamp);
    float diffuse=sat(dot(n,l)),pool=sat(dot(n,side));
    float power=under*key*(lookout>.5?1.24:1.32)/(.67+dot(light,light));
    vec3 sky=mix(vec3(.041,.048,.069),vec3(.132,.173,.238),.5+.5*n.y);
    vec3 indirect=sky*mix(1.,.42,shelter)*openSky;
    indirect+=warm*shelter*((.073+.084*openSky)*(.82-.25*n.y)+.53*bounce);
    if(n.y<-.2&&p.y>2.08&&lookout<.5){
      indirect+=warm*(-n.y)*(.049+.185/(1.+dot(light,light)*3.1));
    }
    vec3 direct=warm*power*diffuse;
    direct+=vec3(.74,.817,1.)*(.094+pool)*2.65*openSky/(.77+dot(lamp,lamp));
    if(lookout>.5&&abs(p.x)<1.)indirect+=vec3(.145,.181,.221)*sat(n.z+.3);
    if(district==6.&&type<0.)direct*=.43;
    if(district==20.&&type<0.&&p.z>0.)direct*=.43;
    if(district==3.&&p.y<1.38&&p.z<-.44){
      vec3 shelf=vec3(clamp(p.x,-1.94,.973),1.376,-1.195)-p;
      direct+=vec3(.39,.25,.125)*sat(dot(n,unit(shelf)))*smoothstep(.0,.14,shelf.y)/(.362+dot(shelf,shelf));
    }
    if(district==3.||district==6.){
      vec3 bulb=vec3(abs(p.x)-(district==3.?2.679:2.355),p.y-1.95,p.z-1.16);
      bulb.x*=sign(p.x);
      direct+=vec3(.47,.204,.057)*(.09+.75*sat(dot(n,-unit(bulb))))/(.295+dot(bulb,bulb));
    }
    if(district==10.){
      float surround=1.-smoothstep(2.02,2.76,abs(p.x));
      vec3 caseLight=mix(vec3(.473,.758,.89),vec3(1.,.551,.24),1.-smoothstep(.48,.76,abs(p.x-.543)));
      float bank=surround/(1.+3.*abs(p.y-1.34)+4.*abs(p.z-bankZ-.276));
      indirect+=caseLight*bank*(.195+.367*sat(-n.y));
      if(p.z>bankZ+.295&&p.y>1.5&&abs(n.z)>.72)direct*=.577;
      if(sleeve){
        direct=vec3(.675,.633,.535)*(.1+.82*sat(dot(n,unit(vec3(-.32,.23,1.)))));
        indirect*=.51;
      }
    }
    vec3 sheen=reflected(r,p,rough,shelter)*fresnel(f0,nv)*(.99-.71*rough)*(.33+.67*openSky);
    if(near>0.&&rough<.74){
      sheen+=near*warm*under*key*tube(axis,span,n,v,r,f0,rough)*1.44;
      sheen+=near*vec3(.73,.84,1.)*tube(lamp,.23,n,v,r,f0,rough);
    }
    if(type==${finish.lens}.){
      // Coated objective. A reflected deck light travels over the crown
      // as the eye moves. The pupil stays dark along the optical axis.
      float blue=.12+1.43*smoothstep(.884,.996,nv)*(1.-smoothstep(.983,1.,nv));
      float lampSpot=smoothstep(.982,.999,dot(r,unit(vec3(-.36,.39,sign(r.z)))));
      sheen+=vec3(.45,.81,1.)*(.029*blue+lampSpot*.61);
      sheen+=vec3(.058,.05,.111)*smoothstep(.044,.29,1.-nv);
    }
    if(fabric)sheen+=.14*surface*fifth(1.-nv)*under;
    float seat=.59+.41*smoothstep(.015,.309,p.y);
    if(abs(p.y)<.01&&n.y>.45&&d<90.){
      vec2 uv=vec2(0.,1.)+(ground+19.*p.xz)*texel;
      seat*=mix(texture2D(sheet,uv).r,1.,smoothstep(56.,90.,d));
    }
    vec3 lux=indirect+direct+beam(world)*(.18+.32*openSky);
    rgb=(surface*lux*(metal?.41:.91)+sheen)*seat;
  }
  float fade=smoothstep(reach-122.,reach-18.,d);
  gl_FragColor=vec4(mix(freewayFog(rgb,world),vec3(.008568,.014444,.024158),fade),1.);
}`;
