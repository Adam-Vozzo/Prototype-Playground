import * as T from 'three';
import { frameCount } from './atlas.ts';
import { stockGLSL } from './stock.ts';
import { asphaltStock } from './asphalt-stock.ts';
import { vergeRelief } from './verge-relief.ts';
import { boreRelief } from './bore-relief.ts';
import { highwayLight } from './highway-light.ts';
import { highwayPlates } from './highway-plates.ts';
import { lowBeamShader } from './low-beams.ts';
import { tailLights } from './tail.ts';
import { smooth } from '../../route.ts';
import { nightGLSL } from '../view.ts';
import { filtering,roadBeam,roadFragment,roadVertex,slabShader } from './paint.ts';
import { lampHeight, overhang, tubeHeight, tubeOverhang, type Field } from './plan.ts';

const address=/* glsl */`
attribute vec4 stamp;
uniform sampler2D frames;
ivec2 locate(float row){
  int i=int(row);
  return ivec2((i%${frameCount})*8,i/${frameCount});
}
vec4 load(ivec2 at,int n){return texelFetch(frames,at+ivec2(n,0),0);}
`;

const vary=stockGLSL+/* glsl */`
uniform vec3 eyeTail;
varying vec4 fitting;
varying vec3 relative;
varying vec4 localData,coat;
varying vec3 light,above;
varying float district;
varying vec4 tube;
`;
const vertexShader=vary+address+/* glsl */`
attribute vec4 ink;
attribute float anchor;
void main(){
  bool seated=stamp.y<0.;
  bool sweep=!seated && stamp.x!=stamp.y;
  float z=sweep?0.:stamp.w*position.z;
  ivec2 pos=locate(sweep&&position.z>.5?stamp.y:stamp.x);
  vec4 base=load(pos,0), r=load(pos,1), u=load(pos,2);
  float side=stamp.z*anchor;
  float x=stamp.z*position.x+side*(r.w-(side<0.?min(u.w,0.):0.));
  if(seated){
    // Stations carry the two slopes at a break. At a separately
    // surveyed mast the first slot instead holds the chord correction.
    // It applies at the foot only, preserving the surveyed glass.
    bool mast=stamp.y < -6.;
    float seat=mast ? 1.-smoothstep(.747,1.416,position.y) : 1.;
    float grade=(position.z<0. && !mast?stamp.y+4.:stamp.w)*seat;
    z=position.z*inversesqrt(1.+grade*grade);
    x+=side*(grade*z+(mast?(stamp.y+8.)*seat:0.));
  }
  // Subtract the eye before adding millimetre-scale detail. At a
  // distant service bay, a world-space sum can swallow an entire bevel.
  vec3 offset=r.xyz*x+u.xyz*position.y+z*cross(u.xyz,r.xyz);
  relative=(base.xyz-cameraPosition)-eyeTail+offset;
  localData=vec4(x,position.y,base.w+z,max(u.w,0.));
  #ifdef WOVEN_WIRE
    // Four metres contain 39 diamonds. Remove whole periods at the
    // start of the panel so interpolation retains sub-wire precision.
    float start=load(locate(stamp.x),0).w;
    localData.z=base.w-4.*floor(start*.25);
  #endif
  // The local coordinate follows the gutter as a service bay widens.
  // Swept rails count supports, even on non-uniform pours.
  fitting=vec4(position.x,sweep?float(pos.x/8):-1.,position.z,stamp.z);
  coat=ink;
  if(ink.w==legendStock && stamp.z>0.)coat.r=ink.b;
  vec4 key=load(pos,stamp.z<0.?3:4);
  light=key.rgb;district=key.a;
  vec4 highLight=load(pos,stamp.z<0.?5:6);
  above=highLight.rgb;
  tube=vec4(cross(u.xyz,r.xyz),highLight.a);
  if(ink.w==glassStock) coat.rgb*=load(pos,7).rgb;
  gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*relative,1.);
}
`;

const fragmentShader=vary+nightGLSL+roadBeam+filtering+lowBeamShader+slabShader+
  vergeRelief+boreRelief+highwayLight+/* glsl */`
uniform sampler2D grain,plates;
uniform highp sampler2DArray chippings;
uniform float wet;

void main(){
  vec3 P=cameraPosition+(relative+eyeTail);
  float x=localData.x,y=localData.y,s=localData.z,inside=localData.w;
  float stock=floor(coat.a+.5);
  float dist=length(relative);
  vec3 view=-relative/max(.001,dist);
  // Differentiating the camera-relative position retains fine relief
  // far from the world origin. Use the dominant plane on end returns.
  vec3 face=cross(dFdx(relative),dFdy(relative));
  vec3 n=face*inversesqrt(max(1.e-28,dot(face,face)));
  vec3 across=normalize(cross(tube.xyz,vec3(0.,1.,0.)));
  vec3 up=cross(across,tube.xyz);
  bool end=abs(dot(n,tube.xyz))>.748;
  bool top=abs(dot(n,up))>.72;
  vec2 uv=vec2(end?x:s,top?abs(x):y);
  vec2 dx=dFdx(uv),dy=dFdy(uv);
  vec2 px=clamp((abs(dx)+abs(dy))*.61,.00065,1.);
  vec3 dp=clamp(fwidth(fitting.xyz)*.6,.0006,.75);
  vec2 localPx=max(fwidth(vec2(s,y))*.6,.0006);
  vec2 printDx=dFdx(coat.xy),printDy=dFdy(coat.xy);
  if(stock==glassStock){
    vec3 src=diffuser(coat.rgb,fitting.xz,dp.xz,y>7.);
    gl_FragColor=vec4(freewayFog(src,P),1.);
    return;
  }
  vec2 origin=vec2(.317*fitting.w,.269*district);
  vec3 dust=textureGrad(grain,uv*.126+origin,dx*.126,dy*.126).rgb;
  if(stock==soffitStock){
    gl_FragColor=vec4(freewayFog(slabFinish(vec2(x,s),px.yx,dust.r),P),1.);
    return;
  }
  // Large stains, narrow runs and a mip-filtered bed of aggregate.
  // For zinc and ceramic only a small fraction of the grain transfers
  // through the coating. The telephoto view gets a neutral mean.
  vec2 scale=vec2(.431,.037);
  vec3 run=vec3(.5);
  if(dist<57.){
    vec2 footprint=px*scale;
    float mip=log2(738.*max(footprint.x,footprint.y));
    vec3 trace=textureLod(grain,uv*scale+origin+.242,mip).rgb;
    run+= (trace-.5)*(1.-smoothstep(34.,57.,dist));
  }
  float closeUp=1.-smoothstep(12.,detail>.5?38.:23.,dist);
  closeUp*=1.-smoothstep(.01,.044,max(px.x,px.y));
  vec4 grit=vec4(0.,0.,.5,.5);
  if(closeUp>0.){
    float chipScale=stock==castingStock||stock==concreteStock||stock==crownStock?1.21:1.94;
    grit+=closeUp*(textureGrad(chippings,vec3(uv*chipScale+origin,0.),dx*chipScale,dy*chipScale)
                   -vec4(.5,.5,.47,.522));
  }
  float film=wet*(1.-inside)*(.59+.41*smoothstep(.39,.57,run.g+.21*(dust.g-.5)));
  vec3 head=vec3(0.),traffic=vec3(0.);
  if(y>-.24)head=deckBeam(P)*smoothstep(-.24,0.,y);
  if(litCars>0 && dist<120. && y<1.5 && y>-.07){
    vec3 unused;
    traffic=passingLight(P,0.,0.,0.,unused)*.61*smoothstep(-.07,.08,y)*(1.-smoothstep(88.,120.,dist));
  }
  vec3 band=courseColour()*(1.-smoothstep(.39,3.85,abs(y-2.)));
  vec3 emission=vec3(0.);
  Finish f=Finish(coat.rgb,vec2(0.),.79,.078,1.);
  if(stock==castingStock){
    float seat=cell(fitting.y,1.)*2.64;
    precast(f,s,y,seat,localPx,dust,run,grit,film,closeUp);
  }else if(stock==crownStock){
    ceiling(f,s,abs(x),y,px,dust,run,grit);
  }else if(stock==concreteStock){
    // Crown and portal pours. Dark seams span the full cross-section.
    float cut=cell(uv.x,5.98);
    f.occlusion=1.-.4*strip(cut,.021,px.x);
    f.paint*=.89+.37*(dust.g-.5)+.58*(grit.b-.5)+.17*(dust.r-.5);
    f.paint*=1.-.37*smoothstep(.42,.82,run.g)*(.5+run.r);
    f.slope=grit.rg*.182;
    f.slope.x-=.25*rebate(cut,.022,.014,px.x);
    f.roughness-=.25*film;
  }else if(stock==tileStock){
    ceramics(f,vec2(s,y),localPx,dust,run,grit);
  }else if(stock==grateStock){
    float louvre=strip(cell(s,.142),.023,localPx.x);
    f.occlusion=.49+.72*louvre;
    f.slope.x+=.52*rebate(cell(s,.142),.024,.013,localPx.x);
    f.gloss=.22*louvre;
    f.roughness=.47;
  }else if(stock==fastenerStock){
    vec2 stampPx=(abs(printDx)+abs(printDy))*.6;
    boltCap(f,coat.xy,coat.b,max(stampPx.x,stampPx.y),grit,dust,film);
  }else if(stock==studStock || stock==lensStock || stock==pilotStock){
    float orange=step(0.,x)*(1.-step(.8,f.paint.g))*step(y,.9);
    f.paint=mix(f.paint,vec3(1.,.205,.062),orange);
    float returnLight=.72+1.94*head.r+traffic.r;
    if(stock==lensStock){
      vec2 eye=vec2(fitting.x-.0375,y-.5475);
      vec2 corner=abs(eye)-vec2(.04,.032);
      float gap=length(max(corner,0.))+min(max(corner.x,corner.y),0.);
      float pixel=max(dp.x,localPx.y);
      float aperture=strip(max(0.,gap),.011,pixel);
      float lip=strip(gap-.012,.0022,pixel);
      float facets=strip(cell(eye.x+eye.y,.009),.0017,dp.x+localPx.y);
      facets+=strip(cell(eye.x-eye.y,.009),.0017,dp.x+localPx.y);
      returnLight*=aperture*(.46+.4*facets+.16*dust.r);
      f.slope=eye*(aperture*3.9-lip*12.);
      f.paint=mix(vec3(.029,.035,.039)+.37*lip,f.paint,aperture);
    }else if(stock==pilotStock){
      vec2 uv=vec2(fitting.z-.527,y-2.306);
      float r=length(uv);
      f.slope=uv*9.7;
      float lit=strip(r,.051,dp.z);
      float rings=strip(cell(r,.012),.003,max(dp.z,localPx.y));
      returnLight*=.26+.84*lit+.33*rings;
      f.paint+=vec3(.52,.297,.18)*strip(length(uv-vec2(.019,.032)),.013,max(dp.z,localPx.y));
    }
    emission=f.paint*(returnLight+.31*light);
    f.roughness=.19;
    f.gloss=.36;
  }else if(stock==cautionStock){
    float h=strip(cell(y+abs(x)*.97,.438),.113,px.y);
    f.paint=mix(vec3(.021,.018,.014),f.paint,h);
    emission=f.paint*(.23+1.17*(head+traffic));
    f.gloss=.39;f.roughness=.36;
  }else if(stock==drainStock){
    vec2 gaze=vec2(dot(view,tube.xyz),dot(view,across)*fitting.w)/max(.21,dot(view,up));
    gutter(f,vec2(s,fitting.x),vec2(localPx.x,dp.x),gaze,grit,film);
  }else if(stock==gasketStock){
    f.gloss=.04;
    f.occlusion=.67;
  }else if(stock==windingStock){
    hose(f,vec2(fitting.z+.324,y-2.063),max(dp.z,localPx.y),dust);
  }else if(stock==legendStock){
    f.paint=textureGrad(plates,coat.xy,printDx,printDy).rgb*(.93+.12*dust.r);
    f.roughness=.24+.19*run.g;
    f.gloss=.4;
    emission=f.paint*(.096+.16*head);
  }else{
    rolledSteel(f,stock,s,y,px,dp,dust,run,grit,film,closeUp);
    if(stock==enamelStock){
      lacquer(f,vec2(fitting.z,y),max(dp.z,localPx.y),dust,grit);
    }
  }
  vec3 axis=end?across:tube.xyz;
  vec3 tangent=normalize(axis-n*dot(n,axis));
  vec3 bitangent=cross(n,tangent);
  bitangent*=sign(dot(bitangent,top?across*fitting.w:up));
  vec3 normal=normalize(n+tangent*f.slope.x+bitangent*f.slope.y);
  vec3 rgb=roadLight(f,normal,view,head,traffic,band,up,across,y,inside,dist,film);
  gl_FragColor=vec4(freewayFog(rgb+emission,P),1.);
}
`;

const netFragment=vary+nightGLSL+roadBeam+filtering+/* glsl */`
uniform float wet;
void main(){
  vec3 P=cameraPosition+(relative+eyeTail);
  vec2 uv=vec2(localData.z,localData.y);
  vec2 q=vec2(uv.x+uv.y,uv.x-uv.y)*9.75;
  vec2 px=max(fwidth(q)*.57,.001);
  vec2 wire=fract(q+.5)-.5;
  float coverage=max(strip(wire.x,.038,px.x),strip(wire.y,.038,px.y));
  float avg=smoothstep(.33,.98,max(px.x,px.y));
  float alpha=mix(coverage*.924,.091,avg);
  // Alternate the crossing strand. Only resolve the glint on the
  // drawn side of a wire when its diameter spans more than one pixel.
  float over=mod(floor(q.x+.5)+floor(q.y+.5),2.);
  float along=abs(wire.x)<abs(wire.y)?wire.x:-wire.y;
  float crossing=strip(wire.x,.072,px.x)*strip(wire.y,.072,px.y);
  float shoulder=1.-smoothstep(.027,.092,max(px.x,px.y));
  float shine=strip(along-.016,.009,max(px.x,px.y))*shoulder;
  float link=1.+.54*shoulder*clamp(along*22.,-.9,.9)+(over-.68)*.47*crossing*shoulder;
  float edge=1.-.37*strip(uv.y-1.086,.038,.109)-.34*strip(uv.y-2.443,.044,.08);
  vec3 key=light*.59+vec3(.077,.111,.164)+deckBeam(P)*.62;
  vec3 rgb=coat.rgb*key*edge*link;
  rgb+=shine*(.37+.72*wet)*(vec3(.078,.139,.19)+light*.45);
  // Tension wire below the top cap. The short return clips hold the
  // mesh at both ends of the bay. Their widths integrate with distance.
  float end=cell(fitting.z,1.);
  vec2 d=max(.61*fwidth(vec2(fitting.z,uv.y)),.0001);
  float support=strip(uv.y-2.398,.0045,d.y)+strip(uv.y-1.152,.0045,d.y);
  vec2 tab=vec2(abs(end)*5.3,cell(uv.y-1.196,.604));
  float close=max(d.x*5.3,d.y);
  float clip=strip(max(0.,tab.x-.096),.024,d.x*5.3)*strip(tab.y,.018,d.y);
  float strap=max(clip,support)*(1.-avg);
  float curl=strip(tab.x-.108,.004,d.x*5.3);
  float pin=strip(length(vec2(tab.x-.093,tab.y)),.006,close);
  float crease=strip(tab.y-.013,.004,d.y);
  rgb=mix(rgb,key*vec3(.253,.272,.286)*(1.+.52*crease-.67*curl-.74*pin),strap);
  alpha=max(alpha,strap)*(1.-smoothstep(155.,306.,length(relative)));
  gl_FragColor=vec4(freewayFog(rgb,P),alpha);
}
`;

const haloVertex=address+/* glsl */`
varying vec2 spot;
varying vec3 tint;
void main(){
  ivec2 pos=locate(stamp.x);
  vec4 p=load(pos,0),r=load(pos,1),u=load(pos,2),lamp=load(pos,7);
  float h=mix(${lampHeight},${tubeHeight},lamp.w);
  float arm=mix(${overhang},${tubeOverhang},lamp.w);
  float edge=r.w-(stamp.z<0.?min(u.w,0.):0.);
  vec3 src=p.xyz+stamp.z*(edge-arm)*r.xyz+h*u.xyz;
  vec3 relative=cameraPosition-src;
  float dist=length(relative);
  // Only the glass is bright in the near field. A small camera-facing
  // diffusion profile keeps the distant subpixel lens from blinking.
  float fade=smoothstep(1.,6.,dist)*(1.-smoothstep(720.,970.,dist));
  fade*=1.-smoothstep(-.01,.24,dot(relative,u.xyz)/max(.001,dist));
  float span=mix(2.96,2.28,lamp.w)+.003*dist;
  vec4 centre=viewMatrix*vec4(src,1.);
  centre.xyz-=normalize(centre.xyz)*.33;
  centre.xy+=position.xy*span;
  spot=position.xy;
  tint=lamp.rgb*fade*exp(-.0000030*dist*dist)*mix(1.,.58,lamp.w);
  gl_Position=projectionMatrix*centre;
}
`;
const haloFragment=/* glsl */`
varying vec2 spot;
varying vec3 tint;
void main(){
  float d=length(spot);
  float bloom=.065*exp(-5.8*d)+.48*exp(-23.*d);
  float core=1.53*exp(-48.*length(spot*vec2(.72,1.7)));
  gl_FragColor=vec4(tint*(bloom+core),1.);
}
`;

export function createFinishes(grain:T.Texture) {
  const sources=Array.from({length:8},()=>new T.Vector4());
  const tints=Array.from({length:8},()=>new T.Color());
  const traffic=tailLights();
  const uniforms={
    ...traffic.uniforms,
    chippings:{value:asphaltStock()},
    plates:{value:highwayPlates()},
    eyeTail:{value:new T.Vector3()},
    frames:{value:null as T.Texture|null},grain:{value:grain},wet:{value:0},detail:{value:1},
    lampPos:{value:new T.Vector3()},lampDir:{value:new T.Vector3()},lampSide:{value:new T.Vector3()},high:{value:0},
    stored:{value:[new T.Vector4(),new T.Vector4()]},storedDir:{value:[new T.Vector3(),new T.Vector3()]},
    body:{value:new T.Vector4()},origin:{value:new T.Vector3()},
    sources:{value:sources},tints:{value:tints},count:{value:0},
  };
  const common={uniforms,toneMapped:false};
  const asphalt=new T.ShaderMaterial({...common,vertexShader:roadVertex,fragmentShader:roadFragment});
  const metal=new T.ShaderMaterial({...common,vertexShader,fragmentShader,side:T.DoubleSide});
  const wire=new T.ShaderMaterial({...common,vertexShader,fragmentShader:netFragment,defines:{WOVEN_WIRE:1},side:T.DoubleSide,
    transparent:true,depthWrite:false,forceSinglePass:true});
  // Three uploads cameraPosition as single-precision floats. Keep the
  // remainder per view, including mirrors, to avoid a small visible step
  // on the mesh and its fixings several kilometres from the origin.
  metal.onBeforeRender=wire.onBeforeRender=(_renderer,_scene,camera)=>{
    const e=camera.matrixWorld.elements;
    uniforms.eyeTail.value.set(e[12]-Math.fround(e[12]),e[13]-Math.fround(e[13]),e[14]-Math.fround(e[14]));
  };
  const halo=new T.ShaderMaterial({...common,vertexShader:haloVertex,fragmentShader:haloFragment,
    transparent:true,depthWrite:false,blending:T.AdditiveBlending});

  const distances=new Float32Array(9);
  function reflections(camera:T.PerspectiveCamera,field:Field,reverse=false,inside=false) {
    traffic.begin(camera,uniforms.detail.value);
    const eye=camera.position;
    const limit=uniforms.detail.value===0?4:8;
    distances.fill(Infinity);
    let count=0;
    for (const lamp of field.reach(eye)) {
      const beyond=lamp.reverse!==reverse;
      if (beyond && (inside||lamp.indoor||lamp.canopy)) continue;
      const d2=eye.distanceToSquared(lamp.position)+(beyond?289:0);
      if (d2>=distances[limit]||d2>92*92||Math.abs(lamp.deck-uniforms.origin.value.y)>5.2) continue;
      let i=Math.min(count,limit);
      while (i && distances[i-1]>d2) {
        distances[i]=distances[i-1];
        if (i<limit) { sources[i].copy(sources[i-1]);tints[i].copy(tints[i-1]); }
        i--;
      }
      distances[i]=d2;
      if (i===limit) continue;
      const p=lamp.position;
      sources[i].set(p.x,p.y,p.z,lamp.power*(beyond?.42:1)/103);
      tints[i].copy(lamp.color);
      count=Math.min(count+1,limit);
    }
    // Fade at the first omitted lamp. Two tube pairs can swap places
    // within a few metres, especially when seen in the rear glass.
    const far=Math.min(92,Math.sqrt(distances[limit]));
    const width=Math.max(.01,Math.min(17,far*.39));
    for (let i=0;i<count;i++) sources[i].w*=smooth((far-Math.sqrt(distances[i]))/width);
    uniforms.count.value=count;
  }
  return {asphalt,metal,halo,wire,uniforms,reflections,setFleet:traffic.setFleet,dispose() {
    asphalt.dispose();metal.dispose();halo.dispose();wire.dispose();
    uniforms.chippings.value.dispose();
    uniforms.plates.value.dispose();
    uniforms.frames.value=null;
  }};
}
export type Finishes=ReturnType<typeof createFinishes>;
