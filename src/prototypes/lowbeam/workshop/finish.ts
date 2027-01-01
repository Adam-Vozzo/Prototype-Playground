import * as T from 'three'
import { ATLAS_WIDTH, cross, sub, unit } from './model.ts'
import type { Face } from './model.ts'
import { fans, fanY } from './air.ts'
import { cutaway } from './cutaway.ts'
import { contactShader } from './contact.ts'
import { berthDrum } from './locations.ts'

export function batch(faces:Face[],height:number) {
  const g=new T.BufferGeometry()
  let triangles=0,vertices=0
  for(const f of faces) {
    triangles+=f.a===f.d?1:2
    vertices+=f.a===f.d?3:4
  }
  // Keep positions and lightmap texel centres at full precision. The normals,
  // source paint, corners and material tags fit in twelve bytes per vertex.
  const data=new Float32Array(vertices*5)
  const bytes=new Uint8Array(vertices*8)
  const materials=new Uint16Array(vertices*2)
  const indices=vertices<65536?new Uint16Array(triangles*3):new Uint32Array(triangles*3)
  let at=0,byte=0,mat=0,offset=0,index=0
  const overhead=faces[0].zone==='top'?256:0
  for(const {a,b,c,d,x,y,w,h,finish,shape,support} of faces) {
    const faceNormal=unit(cross(sub(b,a),sub(c,a)))
    const [rgb,kind,power=0]=typeof finish==='number'?[finish,0]:finish
    const triangle=a===d
    for(const p of triangle?[a,b,c]:[a,b,c,d]){
      const u=p===b||p===c?1:0,v=p===c||(!triangle&&p===d)?1:0
      const normal=typeof shape==='string'?faceNormal:shape.length===2?shape[v]:shape[v?3-u:u]
      data[at++]=p[0]
      data[at++]=p[1]
      data[at++]=p[2]
      data[at++]=(x+.5+u*(w-1))/ATLAS_WIDTH
      data[at++]=(y+.5+v*(h-1))/height
      bytes[byte++]=Math.round(normal[0]*127)+127
      bytes[byte++]=Math.round(normal[1]*127)+127
      bytes[byte++]=Math.round(normal[2]*127)+127
      bytes[byte++]=rgb>>16
      bytes[byte++]=rgb>>8
      bytes[byte++]=rgb
      bytes[byte++]=u
      bytes[byte++]=1-v
      materials[mat++]=kind+(shape==='edge'?128:0)+overhead+(support?512:0)
      materials[mat++]=Math.round(power*512)
    }
    indices[offset++]=index
    indices[offset++]=index+1
    indices[offset++]=index+2
    if(!triangle){
      indices[offset++]=index
      indices[offset++]=index+2
      indices[offset++]=index+3
    }
    index+=triangle?3:4
  }
  const floats=new T.InterleavedBuffer(data,5)
  const packed=new T.InterleavedBuffer(bytes,8)
  g.setAttribute('position',new T.InterleavedBufferAttribute(floats,3,0))
  g.setAttribute('lm',new T.InterleavedBufferAttribute(floats,2,3))
  g.setAttribute('normal',new T.InterleavedBufferAttribute(packed,3,0))
  g.setAttribute('tint',new T.InterleavedBufferAttribute(packed,3,3,true))
  g.setAttribute('uv',new T.InterleavedBufferAttribute(packed,2,6))
  g.setAttribute('surface',new T.BufferAttribute(materials,2))
  g.setIndex(new T.BufferAttribute(indices,1))
  return g
}

export const vertexShader=cutaway+/* glsl */`
attribute vec3 tint;
attribute vec2 lm,surface;
uniform vec2 fanAngles;
uniform float walk,seconds;
varying vec3 pos,n,base;
varying vec3 finish;
varying vec2 texel,coord;
varying vec4 projected;
void main(){
  pos=position;
  n=(normal-127.)/127.;
  base=mix(pow((tint+.055)/1.055,vec3(2.4)),tint/12.92,lessThanEqual(tint,vec3(.04045)));
  float tag=mod(surface.x,256.);
  finish=vec3(tag>=128.?tag-127.75:tag,surface.y/512.,step(512.,surface.x));
  texel=lm;
  coord=uv;
  if(surface.x==12. || surface.x==13.) {
    bool left=surface.x==12.;
    float a=left?fanAngles.x:fanAngles.y;
    vec2 pivot=vec2(${fanY},left?${fans[0]}:${fans[1]});
    mat2 rotate=mat2(cos(a),sin(a),-sin(a),cos(a));
    pos.yz=pivot+rotate*(pos.yz-pivot);
    n.yz=rotate*n.yz;
  }
  vec3 shown=pos;
  if(walk>.5){
    // On foot the continuous harbour replaces the distant painted drop.
    if(surface.x==16.||surface.x==18.){gl_Position=vec4(2.,2.,2.,1.);return;}
    if(pos.z>35.&&pos.z<47.)shown.y+=.056*sin(seconds*1.02)+.027*sin(seconds*1.83+pos.x*.21);
  }
  if(mod(surface.x,512.)>=256.)shown.y+=headroom();
  projected=projectionMatrix*viewMatrix*vec4(shown,1.);
  gl_Position=projected;
}`

const common=contactShader+/* glsl */`
varying vec3 pos,n,base;
varying vec3 finish;
varying vec2 texel,coord;
varying vec4 projected;
uniform sampler2D irradiance,substrate;
uniform float capture;
uniform float walk;
float sq(float a){return a*a;}
float irregular(vec2 cell){
  vec3 p=fract(cell.xyx*vec3(.1031,.1099,.1173));
  p+=dot(p,p.yzx+19.19);
  return fract((p.x+p.y)*p.z);
}
float band(float x,float w){
  float aa=max(.0001,.57*fwidth(x));
  return 1.-smoothstep(w-aa,w+aa,abs(x));
}
vec3 illuminance(vec2 uv) {
  vec3 e=texture2D(irradiance,uv).rgb;
  e*=e;
  return 8.*e*e;
}
vec3 air(vec3 colour, float d){
  float scatter=1.-exp(-d*(.006+d*.00019));
  return mix(colour,vec3(.013,.018,.027),scatter);
}
`
const output=/* glsl */`
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

export const roomShader=common+cutaway+/* glsl */`
uniform sampler2D ink;
uniform samplerCube probe;
uniform vec4 benchChart,boardChart,paintChart,screenChart;
uniform float seconds;

// One local frame for both stations, with +Z pointing into the room.
// The counter is a wide secondary source for the undersides of tools and
// the lowest part of the perforated sheet. Read the existing irradiance
// a little in front of each tool so its own contact doesn't tint the fill.
vec3 benchLight(vec3 p,vec3 N,vec3 lighting,bool west){
  float centre=west?2.93:1.37;
  float level=west?.981:.978;
  float lamp=west?2.045:1.424;
  float reach=west?1.05:1.27;
  float offset=p.x-lamp;
  vec3 to=vec3(clamp(offset,-reach,reach)-offset,(west?2.263:2.011)-p.y,(west?-9.476:-9.506)-p.z);
  float under=1.-smoothstep(1.83,2.16,p.y);
  float width=1.-smoothstep(1.99,2.27,abs(p.x-centre));
  float area=under*width*(1.-smoothstep(-9.13,-8.84,p.z));
  float pool=1.-smoothstep(.56,reach+.91,abs(offset));
  float incidence=max(0.,dot(N,normalize(to)));
  float beam=mix(.79,1.46,pool*incidence);
  vec4 chart=west?paintChart:benchChart;
  vec2 sampleAt=vec2(centre+clamp(p.x-centre,-2.,2.),clamp(p.z+.21,-9.61,-9.235));
  vec3 light=illuminance(sampleAt*chart.xy+chart.zw);
  float height=p.y-level;
  float onTop=smoothstep(-.025,.025,height);
  float lift=(.092-.084*N.y)/(1.+5.8*height*height);
  vec3 bounced=light*vec3(.85,.99,.935)*lift*onTop;
  // A little spill over the lip picks out handles without lighting the toe.
  float apron=smoothstep(-.61,-.09,height)*(1.-onTop)*smoothstep(-9.38,-9.17,p.z);
  bounced+=light*(apron*.048*max(0.,N.z));
  return lighting*mix(1.,beam,area*onTop)+bounced*area;
}

// At grazing angles the centre-of-room probe cannot see a worktop's
// own pegboard. Intersect that sheet in the reflected direction and
// sample the same lightmap used to draw it. Fade to the probe at its ends.
vec3 counterReflection(vec3 p,vec3 R,vec3 sky,bool west){
  float distance=(p.z+(west?9.808:9.7775))/max(.01,-R.z);
  vec2 hit=p.xy+distance*R.xy;
  vec2 halfSize=west?vec2(2.22,.643):vec2(2.048,.57);
  vec2 centre=west?vec2(2.93,1.689):vec2(1.37,1.548);
  vec2 inside=halfSize-abs(hit-centre);
  float mask=smoothstep(0.,.16,min(inside.x,inside.y))*smoothstep(.0,.21,-R.z);
  vec4 chart=west?screenChart:boardChart;
  vec2 uv=clamp(hit,centre-halfSize,centre+halfSize)*chart.xy+chart.zw;
  return mix(sky,illuminance(uv)*vec3(.104,.142,.133),mask*.91);
}
// A line emitter is wide along its length and narrow across it. Project
// the reflection ray onto the nearest bank of tubes, then evaluate the
// rough specular lobe at that point. The baked light provides visibility.
vec3 reflectedTube(vec3 N,vec3 V,vec3 f0,float rough,vec3 lighting){
  vec3 anchor=vec3(pos.x>0.?1.91:-1.91,3.19,pos.z>0.?1.47:-1.47);
  vec3 axis=vec3(0.,0.,1.);
  float extent=1.21;
  if(pos.x< -7.2){
    anchor=pos.z<0.?vec3(-9.476,2.263,-2.045):vec3(-8.613,2.941,3.936);
    extent=1.01;
  }else if(pos.x>7.2){
    anchor=pos.z<0.?vec3(8.3,2.783,-3.697):vec3(9.17,3.05,3.08);
    extent=.948;
  }else if(pos.z< -7.){
    axis=vec3(1.,0.,0.);
    anchor=pos.x<-.87?vec3(-2.49,3.05,-9.17):vec3(1.425,2.011,-9.505);
    if(pos.x>3.8)anchor=vec3(5.95,3.05,-9.17);
  }else if(pos.z>7.){
    axis=vec3(1.,0.,0.);
    anchor=pos.x<.87?vec3(-1.759,3.016,11.375):vec3(6.91,4.356,12.836);
  }
  vec3 R=reflect(-V,N),to=anchor-pos;
  float axial=dot(R,axis);
  float u=(dot(R,to)*axial-dot(to,axis))/max(.001,1.-axial*axial);
  to+=axis*clamp(u,-extent,extent);
  float dist=length(to);
  vec3 L=to/max(.001,dist),H=normalize(V+L);
  float nl=clamp(dot(N,L),0.,1.),nv=clamp(dot(N,V),0.,1.);
  float nh=clamp(dot(N,H),0.,1.);
  float a=min(1.,rough*rough+.037/max(.062,dist));
  float distribution=sq(a/(1.+nh*nh*(a*a-1.)));
  float k=.122*sq(rough+1.);
  float masking=nl/((nl*(1.-k)+k)*(nv*(1.-k)+k));
  vec3 spec=mix(f0,vec3(.887),pow(1.-clamp(dot(V,H),0.,1.),5.));
  return spec*min(lighting,vec3(.86))*min(18.,.146*distribution*masking);
}
vec3 water(vec3 V){
  vec2 p=pos.xz;
  vec3 wave=texture2D(substrate,p*vec2(.038,.353)+vec2(.015,.022)*seconds).rgb-.5;
  vec3 swell=texture2D(substrate,p*vec2(.117,.711)-vec2(.012,.048)*seconds).rgb-.5;
  float shine=clamp(.42+wave.g+swell.r,0.,1.);
  float phase=(p.x+(p.y-40.)*V.x/max(.1,-V.z))*.433;
  float track=abs(fract(phase+wave.r*.38+swell.b*.22)-.5);
  float glint=exp(-sq(track/.104))*smoothstep(.41,.82,shine);
  vec3 reflected=mix(vec3(.05,.1,.21),vec3(.56,.19,.031),step(.69,irregular(vec2(floor(phase),1.))));
  return mix(vec3(.006,.012,.024),vec3(.044,.078,.14),shine*.65)+reflected*glint;
}
void main(){
  if(capture<.5&&walk<.5&&behindEye(pos))discard;
  vec3 V=normalize(cameraPosition-pos);
  vec3 N=normalize(n);
  vec3 absN=abs(N);
  vec2 st=absN.y>.65 ? pos.xz : (absN.x>.65?pos.zy:pos.xy);
  float k=floor(finish.x+.5);
  vec3 grain=texture2D(substrate,st*.476).rgb-.5;
  vec3 macro=texture2D(substrate,(st*mat2(.8,.6,-.6,.8))*.133).rgb-.5;
  vec3 albedo=base;
  vec3 emitter=base;
  float rough=.73;
  float metal=0.;
  float alpha=1.;
  float bevel=0.;
  // Reconstruct the lengths of the two face axes in metres. A rolled edge
  // catches the light even on small drawer pulls and electrical enclosures.
  vec2 dx=dFdx(coord),dy=dFdy(coord);
  vec3 vx=dFdx(pos),vy=dFdy(pos);
  float determinant=dx.x*dy.y-dx.y*dy.x;
  if(finish.x-k>.125 && abs(determinant)>1.e-13){
    vec3 tangent=(vx*dy.y-vy*dx.y)/determinant;
    vec3 bitangent=(vy*dx.x-vx*dy.x)/determinant;
    vec2 size=max(vec2(.0001),vec2(length(tangent),length(bitangent)));
    float radius=k==2.?.016:(k==3.||k==4.?.0045:.0028);
    radius=min(radius,.28*min(size.x,size.y));
    vec2 edge=min(coord,1.-coord)*size;
    vec2 px=.53*size*(abs(dx)+abs(dy));
    vec2 bend=(1.-smoothstep(vec2(.0),vec2(radius)+px,edge))*min(vec2(1.),radius/(px+.00001));
    bevel=max(bend.x,bend.y);
    vec2 weight=bend*sign(coord-.5)/size;
    N=normalize(N+.94*(weight.x*tangent+weight.y*bitangent));
  }
  if(k>19.5){
    float cell=k-20.;
    float count=cell<8.?2.:4.;
    vec2 offset=vec2(mod(cell,count),floor(cell/count)+(cell<8.?0.:6.));
    vec4 letter=texture2D(ink,(offset+coord*.986+.007)/vec2(count,count*3.5));
    if(letter.a<.48)discard;
    albedo*=letter.rgb;
    if(k==20.)albedo*=max(.25,1.+grain.r*1.44+macro.r*.85-grain.g*.73);
    emitter=albedo;
    rough=.5;
  }else if(k==19.){
    // Abrasive strokes follow the long edge of the rolled sheet. A
    // wipe changes the roughness more than it changes the steel's tint.
    bool west=pos.x< -8.8;
    vec2 along=west?vec2(-pos.z,pos.x):pos.xz;
    vec3 brush=texture2D(substrate,along*vec2(.328,8.65)).rgb-.5;
    float smear=smoothstep(-.05,.185,macro.g+grain.b*.64);
    albedo*=1.+brush.r*.74-smear*.144;
    metal=.76;
    rough=clamp(.362+brush.g*.36+grain.b*.14-smear*.111,.186,.53);
    if(n.y>.9)N=normalize(N+(west?vec3(1.,0.,0.):vec3(0.,0.,1.))*brush.r*.167);
  }else if(k==2. || k==8.){
    vec3 run=texture2D(substrate,st*vec2(.45,.056)).rgb-.5;
    vec2 seam=abs(fract(st/vec2(2.25,1.09)+.5)-.5)*vec2(2.25,1.09);
    float crack=band(min(seam.x,seam.y),.005);
    vec2 holes=(fract(st/vec2(1.125,.545))-.5)*vec2(1.125,.545);
    float bolt=band(length(holes),.019);
    float rim=band(length(holes)-.025,.0035);
    float streak=exp(-sq((holes.x+run.r*.023)/.018))*smoothstep(.0,.05,-holes.y);
    streak*=smoothstep(-.263,-.036,holes.y)*smoothstep(-.082,.134,run.b);
    float form=band(min(seam.x,seam.y)-.012,.0035);
    albedo*=max(.18,1.+.76*grain.r+.42*macro.b+.62*run.r-.43*crack-.59*bolt+.16*rim+.12*form);
    albedo*=1.-vec3(.193,.326,.421)*streak;
    if(k==8.) {
      float bottom=1.-smoothstep(.03,.96,pos.y+grain.b*.31+macro.b*.61);
      albedo*=1.-bottom*.71;
      float edge=1.03+grain.r*.024;
      if(pos.y<edge)albedo*=vec3(.25,.39,.44);
      if(pos.y>edge+.07 && pos.y<edge+.217)albedo=mix(albedo,vec3(.57,.116,.033),.79+grain.b*.53);
      float scuffs=texture2D(substrate,st*vec2(.16,2.79)).r;
      albedo*=1.-.72*smoothstep(.676,.808,scuffs+grain.b*.24)*(1.-smoothstep(.1,1.39,pos.y));
    }
    albedo*=1.-.56*smoothstep(.06,.41,run.b+grain.r*.48);
    rough=.83;
  }else if(k==3.){
    float chip=smoothstep(.267,.481,grain.r*.68+grain.g*.57+macro.b*.57+bevel*.213);
    albedo=mix(albedo,vec3(.138,.116,.095),chip*.84);
    rough=.348+macro.r*.17+grain.b*.129+chip*.182;
    metal=chip*.57;
  }
  else if(k==4.){
    // Cast iron stays broad. Drawn steel, brass and polished sockets
    // carry a narrower reflection across the curved shoulder.
    float milled=smoothstep(.065,.322,max(base.r,max(base.g,base.b)));
    rough=clamp(mix(.46,.225,milled)+grain.b*.132+macro.r*.132,.162,.56);
    metal=mix(.48,.82,milled);
  }
  else if(k==5.)rough=.92;
  else if(k==6.){
    float rib=fract(st.y*12.7);
    albedo*=.82+.48*smoothstep(.05,.25,rib)-.27*band(rib-.07,.055);
    N=normalize(N+vec3(0.,.166*sin(6.283185*rib),0.));
    rough=.48;
    metal=.28;
  }
  else if(k==7.)albedo*=1.+texture2D(substrate,st*vec2(.4,2.5)).r-.48;
  else if(k==9.){
    float dirt=texture2D(substrate,st*vec2(.88,.138)).r;
    rough=.102+.11*dirt;
    alpha=.184+.102*dirt+max(.0,grain.b)*.31;
  }
  else if(k==10.){
    float pitch=.041;
    float a=length((fract(st/pitch+.5)-.5)*pitch);
    albedo*=1.-.87*band(a,.0056);
    rough=.61;
  }else if(k==11.){
    float groove=band(fract(coord.y*4.6+.18)-.5,.08);
    float cut=band(fract(coord.x*2.+abs(coord.y-.5)*1.6)-.5,.055);
    albedo*=1.-.64*max(groove,cut);
    rough=.81;
  }else if(k==12. || k==13.){
    rough=.43;
    metal=.29;
  }else if(k==14.){
    float rib=fract(st.x*4.41);
    albedo*=.69+.5*smoothstep(.09,.36,rib)-.22*band(rib-.073,.069);
    N=normalize(N+vec3(.27*sin(rib*6.283185),0.,0.));
    rough=.53;
    metal=.22;
  }
  albedo*=max(.25,1.+grain.g*.46+grain.r*.44+macro.r*.27);
  vec3 lighting=illuminance(texel);
  bool west=pos.x< -8.8;
  vec3 station=west?vec3(-pos.z,pos.y,pos.x):pos;
  if(capture<.5&&station.z< -8.84&&station.z> -10.&&pos.y>.34&&pos.y<2.16&&
     abs(station.x-(west?2.93:1.37))<2.27&&finish.y==0.)
    lighting=benchLight(station,west?vec3(-N.z,N.y,N.x):N,lighting,west);
  if(finish.z>.5){
    // The support supplies ambient intensity and colour. Restore the
    // direction of the local tube on each side of the loose hardware.
    vec3 lamp=west?vec3(-9.476,2.263,-2.045):
      (pos.z>0.?vec3(.124,1.26,8.81):vec3(5.95,3.05,-9.17));
    if(!west&&pos.z<0.&&pos.x<3.5){
      // The brake disc masks its own support. Sample just beyond its rim.
      lamp=vec3(1.424,2.011,-9.506);
      lighting=illuminance(vec2(pos.x,-9.294)*benchChart.xy+benchChart.zw);
    }
    float incidence=max(0.,dot(N,normalize(lamp-pos)));
    lighting=(lighting+vec3(.022,.025,.029))*(.25+.91*incidence);
  }
  if(pos.x>6.48&&pos.x<7.04&&pos.z< -9.25&&pos.z> -9.9&&pos.y<1.425&&pos.y>1.09){
    // The short amber strip in the shelf lip lights the metal rings,
    // tickets and the folds of the jacket behind them.
    vec3 to=vec3(clamp(pos.x,6.549,6.973),1.425,-9.331)-pos;
    float lift=max(0.,dot(N,normalize(to)));
    float pool=1.-smoothstep(.026,.326,length(to));
    lighting+=vec3(1.,.733,.421)*pool*(.051+.74*lift);
  }
  vec3 colour=albedo*lighting*(1.-metal*.59);
  colour*=1.+bevel*(.43+.36*N.y);
  if(capture<.5 && rough<.75){
    float fresnel=pow(1.-clamp(dot(V,N),0.,1.),5.);
    vec3 f0=mix(vec3(.038),albedo,metal);
    // Uploaded cubemaps use the opposite X axis to render-target cubes.
    vec3 sky=textureLod(probe,vec3(-1.,1.,1.)*reflect(-V,N),rough*(2.-rough)*5.).rgb;
    if(k==19.&&n.y>.9){
      vec3 R=reflect(-V,N);
      sky=counterReflection(station,west?vec3(-R.z,R.y,R.x):R,sky,west);
    }
    colour+=sky*mix(f0,vec3(.83),fresnel)*(.5+.5*min(1.,lighting.g*5.));
    if(rough<.62&&k!=9.)colour+=reflectedTube(N,V,f0,rough,lighting);
  }
  if(capture<.5&&((k==19.&&n.y>.9)||(k==10.&&absN.y<.1)))
    colour*=1.-(k==19.?.91:.73)*benchShadow(pos,k==10.);
  // Preserve full tube radiance in the probe. The direct view sees a
  // diffusing cover so the game's broad bloom does not hide the housing.
  float bulb=finish.y;
  if(capture<.5)bulb=min(bulb,.87+(cameraPosition.y<0.?.66:.22)*sqrt(max(0.,bulb)));
  else bulb=min(bulb,24.);
  if(k==15.)bulb*=.41+1.26*smoothstep(.48,.93,sin(3.291*seconds+pos.x*.032));
  colour+=emitter*bulb;
  if(k==17.){
    vec2 grid=st*vec2(1.064,.617)+vec2(.11,.03);
    vec2 cell=floor(grid);
    vec2 window=abs(fract(grid)-.5);
    float luck=irregular(cell+floor(pos.zz));
    float occupied=smoothstep(.67,.74,luck)*band(window.x,.344)*band(window.y,.191);
    vec3 glow=mix(vec3(.41,.667,.981),vec3(1.,.538,.19),step(.47,irregular(cell)));
    colour+=occupied*glow*(luck+.17)*.558;
  }
  colour=air(colour,length(cameraPosition-pos));
  if(k==16.)colour=water(V);
  if(k==18.){
    float haze=clamp(1.-pos.y*.042,0.,1.);
    colour=mix(vec3(.008,.019,.041),vec3(.048,.083,.152),haze);
    colour*=.93+macro.b*.31;
    float edge=max(abs(pos.x-21.)/79.,max(0.,pos.y)/21.6);
    colour=mix(colour,vec3(.009,.018,.042),smoothstep(.54,.994,edge));
  }
  gl_FragColor=vec4(colour,alpha);
`+output

export const slabShader=common+/* glsl */`
uniform sampler2D apron,reflection;
uniform float compact,seconds;
uniform vec2 padCentre;
// Small capillary waves under the rain outside the shutter. Each cell has
// a different impact time and origin. Fade the waves before their edges meet.
vec3 impact(vec2 p){
  vec2 cell=floor(p);
  float seed=irregular(cell);
  float age=fract(seed+seconds*(.649+.7*irregular(cell+29.)));
  vec2 delta=fract(p)-.5-.486*(vec2(irregular(cell+1.),irregular(cell+6.))-.5);
  float r=length(delta);
  float edge=r-.31*age;
  float pulse=exp(-sq(edge/.038))-.68*exp(-sq((edge+.06)/.044));
  pulse*=(1.-smoothstep(.11,.78,age))*smoothstep(0.,.06,age);
  return vec3(delta/max(.02,r),(.02+.025*seed))*pulse;
}
float chassis(vec2 v,float w,float h,float roundness) {
  vec2 d=abs(v)-vec2(w,h)+roundness;
  return length(max(d,0.))+min(max(d.x,d.y),0.)-roundness;
}
// A cast-iron channel assembled in removable one-metre sections. Shifting
// the bottom of each opening gives the slots depth at shallow eye angles.
void channel(vec2 t,vec3 eye,vec3 roughness,inout vec3 dye,inout float wet,inout float relief){
  float edge=abs(t.y);
  float rim=band(edge,.103);
  float recess=band(edge,.087);
  float slots=band(edge,.073)-band(edge,.009);
  float bolt=length(vec2(fract(t.x+.5)-.5,edge-.069));
  float end=band(fract(t.x+.5)-.5,.026);
  float slot=band((fract(21.*(t.x+edge*.31))-.5)/21.,.013);
  float depth=clamp((t.y+eye.z*.006/max(.07,eye.y))/.088,-1.,1.);
  float hole=slots*slot*(1.-end);
  float scratch=1.+roughness.r*1.7+roughness.g*1.3;
  vec3 steel=vec3(.099,.108,.107)*scratch;
  steel+=vec3(.22)*band(edge-.093,.0034);
  steel*=1.-.66*recess+.33*band(edge-.077,.002);
  steel*=1.-.86*hole+.116*depth*sign(t.y)*hole;
  steel+=vec3(.16)*band(bolt,.009);
  float oxide=band(edge,.126+roughness.b*.037);
  dye*=1.-vec3(.24,.36,.43)*oxide;
  dye=mix(dye,max(steel,vec3(.002)),rim);
  wet=mix(wet,.36,rim);
  relief=max(relief,rim*hole);
}
void main(){
  vec2 p=pos.xz;
  vec3 V=normalize(cameraPosition-pos);
  vec3 grain=texture2D(substrate,p*.397).rgb-.5;
  vec3 sand=texture2D(substrate,p*1.75).rgb-.5;
  vec3 cloud=texture2D(substrate,p*vec2(.108,.125)).rgb-.5;
  vec3 apronData=texture2D(apron,p*.05+.5).rgb;
  if(abs(p.x)>10. || abs(p.y)>10.)apronData=vec3(0.,0.,.429+cloud.b*.64+cloud.r*.39);
  float ink=apronData.r;
  float damage=apronData.g;
  float moisture=.079+apronData.b+grain.b*.32+grain.r*.22;
  float wet=.09+.63*smoothstep(.11,.65,moisture)+.28*smoothstep(.44,.59,moisture);
  float standing=smoothstep(.49,.63,moisture+grain.g*.074);
  vec2 joint=abs(fract(p/vec2(4.45,5.37))-.5)*vec2(4.45,5.37);
  float edge=min(joint.x,joint.y);
  float seam=band(edge,.0066+max(grain.r,0.)*.009);
  float chip=band(edge,.016+max(grain.b,0.)*.037+max(grain.g,0.)*.034);
  float ridge=band(edge-.013,.002);
  float tint=max(.18,.93+grain.r*.73+grain.g*.46+cloud.b*.37+sand.g*.51);
  vec3 roadPaint=abs(p.x)<1.13&&p.y>3.02?vec3(.765,.74,.638):vec3(.87,.604,.201);
  vec3 pigment=mix(base*tint,roadPaint,ink*clamp(1.+grain.g*.49,0.,1.));
  pigment*=max(.14,1.-damage*1.21-seam*.77-chip*.184+ridge*.074);
  // A thin oil film follows worn tyre paths and scuffs inside the two
  // transverse drains. Keep dry aggregate, road paint and outdoor rain
  // separate. Only the live mirror supplies the moving light in the film.
  float oil=0.;
  if(abs(p.x)<5.7&&abs(p.y)<4.15){
    float pad=(1.-smoothstep(3.66,4.15,abs(p.y)))*(1.-smoothstep(4.39,5.7,abs(p.x)));
    float lanes=1.-smoothstep(.125,.76,abs(abs(p.x)-.79+cloud.r*.34));
    vec2 wipe=texture2D(substrate,p*vec2(.69,.148)+cloud.rb*.119).rg-.5;
    float spread=.34*damage+.61*cloud.r+.53*wipe.r+.31*grain.b+.064*lanes;
    float spots=smoothstep(.076,.193,spread)+.46*smoothstep(.036,.14,damage);
    oil=pad*(1.-.79*ink)*(1.-seam)*min(1.,spots+.19*lanes)*smoothstep(.103,.155,abs(p.x+4.9));
    wet=mix(wet,max(wet,.87),oil*.83);
    pigment*=1.-oil*vec3(.069,.126,.189);
  }
  float relief=seam*.86;
  if(abs(p.x)<6.67)channel(vec2(p.x,abs(p.y)-4.24),V,grain,pigment,wet,relief);
  if(abs(p.y)<4.145)channel(vec2(p.y,p.x+4.9),V.zyx,grain,pigment,wet,relief);
  if(abs(p.x-5.49)<2.88)channel(vec2(p.x,p.y-10.146),V,grain,pigment,wet,relief);
  vec3 light=pos.y<-.02?vec3(.051,.066,.078):illuminance(texel);
  bool hatch=compact>1.5;
  vec2 footprint=hatch?p*vec2(1.13,1.116):p;
  if(compact>.5&&abs(footprint.x)<2.2&&abs(footprint.y)<3.8){
    vec2 uv=(padCentre+footprint*vec2(35.,-35.))/vec2(textureSize(irradiance,0));
    float border=min(2.2-abs(footprint.x),3.8-abs(footprint.y));
    light=mix(light,illuminance(uv),smoothstep(.18,.51,border));
  }
  float contact=1.;
  if(capture<.5) {
    if(abs(p.x)<10.&&abs(p.y)<10.&&pos.y>-.01)contact*=1.-.85*slabShadow(p);
    if(p.y>13.2&&p.y<14.3){
      float rim=length(p-vec2(${berthDrum.x},${berthDrum.z}));
      contact*=.19+.81*smoothstep(.283,.354,rim);
    }
    // Match both the front and the slightly wider rear tracks. These
    // contacts remain sharp in the game's two-metre installation views.
    float rear=step(0.,p.y);
    float track=hatch?mix(.704,.709,rear):mix(mix(.782,.799,rear),mix(.793,.808,rear),compact);
    float axle=hatch?abs(p.y-.045)-1.16:abs(p.y+.05-.02*compact)-1.29+.03*compact;
    vec2 local=vec2(abs(p.x)-track,axle);
    float body=chassis(p,hatch?.826:.91+.04*compact,hatch?1.844:2.18-.13*compact,.22);
    float wheel=chassis(local,hatch?.107:.124,.064,.034);
    contact*=.29+.71*smoothstep(-.43,.21,body);
    contact*=(.13+.87*smoothstep(-.04,.073,wheel))*(.44+.56*smoothstep(.04,.24,wheel));
    vec2 tail=hatch?vec2(abs(p.x)-.661,p.y-1.97):vec2(abs(p.x)-.54-.077*compact,p.y-2.41+.13*compact);
    light+=vec3(.53,.013,.004)*exp(-sq(tail.x/.48)-sq(tail.y/.78))*smoothstep(-.34,.14,tail.y);
    vec2 lamp=hatch?vec2(abs(p.x)-.515,p.y+1.87):vec2(abs(p.x)-.58+.025*compact,p.y+2.24-.19*compact);
    light+=vec3(.125,.17,.21)*exp(-sq(lamp.x/(.34+.26*abs(lamp.y)))-sq(lamp.y/6.))*smoothstep(.0,1.,-lamp.y);
  }
  vec3 colour=pigment*light*(1.-wet*.37);
  if(capture<.5) {
    vec2 uv=.5+vec2(-.5,.5)*projected.xy/projected.w;
    float fresnel=pow(1.-clamp(V.y,0.,1.),5.);
    float rough=clamp(.59-wet*.41+grain.r*.29+relief*.37-.037*ink-oil*.111,.119,.81);
    vec2 bump=grain.rg+sand.rg*.74+cloud.br*.19;
    uv+=bump*vec2(.027,.12)*(.061+rough)*(1.-.31*standing)*(1.-oil*.41);
    if(p.y>10.26){
      vec3 wave=(impact(p*2.46)+impact(p*mat2(.8,.6,-.6,.8)*3.13+2.46))*standing;
      uv+=wave.xy*vec2(.002,.011);
      float tungsten=1.-smoothstep(1.22,3.85,length(p-vec2(6.91,12.84)));
      float glint=max(.0,wave.z)*max(.0,dot(wave.xy,vec2(.33,.942)));
      colour+=glint*mix(vec3(.23,.54,.92),vec3(1.,.56,.21),tungsten);
    }
    vec2 stretch=vec2(0.,.098*rough*rough);
    float level=max(.15,log2(float(textureSize(reflection,0).y)*.00273)+3.28*rough);
    vec3 reflected=textureLod(reflection,uv,level).rgb*.43;
    reflected+=textureLod(reflection,uv+stretch,level+.21).rgb*.25;
    reflected+=textureLod(reflection,uv-stretch,level+.21).rgb*.25;
    reflected+=textureLod(reflection,uv-stretch*2.37,level+.52).rgb*.07;
    vec3 gloss=reflected/(1.+reflected*(.039+.11*rough));
    float reflectance=mix(.068+.35*fresnel,.203+.92*fresnel,wet);
    colour+=gloss*reflectance*(1.-relief*.91)*max(.23,1.+grain.g*(1.73-.92*oil));
  }
  gl_FragColor=vec4(air(colour*contact,length(cameraPosition-pos)),1.);
`+output
