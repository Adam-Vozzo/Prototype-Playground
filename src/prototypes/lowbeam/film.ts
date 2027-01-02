import * as T from 'three';
import type {Reflector} from './ridge/glaze.ts';
import {createShutter,type Exposure} from './shutter.ts';
import {createScreen,type ScreenState} from './windscreen/index.ts';
import { createOptics, type Lens } from './optics.ts';

const vertexShader=/* glsl */`
varying vec2 tc;
void main(){
 tc=position.xy*.5+.5;
 gl_Position=vec4(position.xy,0.,1.);
}`;

// A half float pyramid maintains a bright lamp's energy as the geometry
// shrinks in the distance. Blur in linear radiance before the film response.
const down=/* glsl */`
varying vec2 tc;
uniform vec2 pixel;
uniform sampler2D source;
uniform float first;
void main(){
 vec2 d=pixel*.94;
 vec3 a=texture2D(source,tc).rgb*.25;
 a+=(texture2D(source,tc+vec2(d.x,d.y)).rgb+texture2D(source,tc+vec2(d.x,-d.y)).rgb+
     texture2D(source,tc+vec2(-d.x,d.y)).rgb+texture2D(source,tc-d).rgb)*.125;
 a+=(texture2D(source,tc+vec2(0.,d.y*2.)).rgb+texture2D(source,tc-vec2(0.,d.y*2.)).rgb+
     texture2D(source,tc+vec2(d.x*2.,0.)).rgb+texture2D(source,tc-vec2(d.x*2.,0.)).rgb)*.0625;
 // A single invalid HDR sample would otherwise contaminate an entire
 // 32-pixel patch in the last bloom level. Limit the bright pyramid only.
 if(any(isnan(a)))a=vec3(0.);
 a=clamp(a,vec3(0.),vec3(128.));
 if(first>.5){
  float peak=max(max(a.r,a.g),a.b);
  a*=smoothstep(.083,.53,peak)*.94+.06;
 }
 gl_FragColor=vec4(a,1.);
}`;

const develop=/* glsl */`
varying vec2 tc;
uniform sampler2D screen;
uniform sampler2D nearGlow;
uniform sampler2D middleGlow;
uniform sampler2D broadGlow;
uniform sampler2D farGlow;
uniform sampler2D haze;
uniform vec2 pixel;
uniform float grainTime;
uniform float rush;
uniform float impact;
uniform float boost;
uniform float impulse;
uniform float shuttered;
uniform float exposure;
uniform float bloom;
uniform float retro;
uniform float cockpit;
uniform float quality;
uniform vec2 focus;
float noise(vec2 p){
 return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))+.00475*grainTime));
}
vec3 shoulder(vec3 x){
 vec3 n=x*(2.12*x+.23);
 vec3 d=x*(2.08*x+.92)+.205;
 return n/d;
}
void main(){
 vec2 pos=tc-.5;
 float rad=dot(pos,pos);
 float edge=smoothstep(.055,.46,rad);
 float fine=noise(gl_FragCoord.xy);
 // Keep the optics registered to the physical framebuffer while stopped.
 // Tape weave is a deliberate, high setting. A stationary row of pixels
 // should never drift back and forth across the small print on a machine.
 float tape=smoothstep(.62,1.,retro);
 float optics=max(tape,smoothstep(.0,.6,rush)*retro);
 float walk=sin(tc.y*135.+grainTime*.2)*.00012*tape;
 vec2 uv=tc+pos*(rad-.24)*.024*optics+vec2(walk,0.);
 vec2 delta=uv-focus;
 float mask=1.-smoothstep(.16,.23,abs(pos.x))*(1.-smoothstep(.0,.04,tc.y));
 // Most movement comes from the actual depth shutter. The optical pass
 // stretches the periphery again at motorway speeds, leaving the apex clear.
 float fast=smoothstep(.46,1.,rush);
 float pressure=boost+.68*impulse;
 float velocity=clamp(rush*mix(.86,.13+.19*fast,shuttered)+pressure*.54+impact*.24,0.,1.4);
 float limit=cockpit>.5?smoothstep(.23,.45,tc.y):smoothstep(.125,.295,length(delta*vec2(1.,.65)));
 float peripheral=smoothstep(.14,.58,length(delta*vec2(1.,.8)))*limit*mask;
 float motion=velocity*limit*(.006+.081*edge+.036*peripheral*fast)*mask;
 vec2 dir=delta*motion;
 vec2 fringe=pos*((.00032+edge*.0021)*optics+impact*.013*retro+
                 peripheral*(.0016*fast+.006*pressure));
 vec3 color=texture2D(screen,uv).rgb;
 if(motion>.00012){
  vec3 rays=vec3(0.);
  float count=0.;
  for(int i=0;i<9;i++){
   if(i==5&&quality<.5)break;
   float t=(float(i)+fine)*(quality<.5?.2:.111111)-.5;
   rays+=texture2D(screen,uv+dir*t).rgb;
   count+=1.;
  }
  color=mix(color,rays/count,smoothstep(.0,.01,motion)*.87);
 }
 // Match the display contrast lost to lens filtering without sharpening
 // outliers, bright sign edges or the high-speed shutter trail.
 if(quality>.5&&velocity<.39){
   vec2 dx=vec2(pixel.x,0.),dy=vec2(0.,pixel.y);
   vec3 adjacent=.25*(texture2D(screen,uv-dx).rgb+texture2D(screen,uv+dx).rgb+
                       texture2D(screen,uv-dy).rgb+texture2D(screen,uv+dy).rgb);
   vec3 lift=clamp(color-adjacent,-.31*color,.34*color);
   float match=1.-smoothstep(.08,.39,velocity);
   color+=lift*(.49*match*(1.-tape));
 }
 vec3 offset=vec3(texture2D(screen,uv+fringe).r,color.g,texture2D(screen,uv-fringe).b);
 color=mix(color,offset,.46*(1.-velocity*edge*.6)*clamp(optics+pressure+fast+impact,0.,1.));
 vec3 g0=texture2D(nearGlow,uv).rgb;
 vec3 g1=texture2D(middleGlow,uv).rgb;
 vec3 g2=texture2D(broadGlow,uv).rgb;
 vec3 g3=texture2D(farGlow,uv).rgb;
 vec3 g4=texture2D(haze,uv).rgb;
 vec3 bleed=g0*.16+g1*.27+g2*.37+g3*.42+g4*.43;
 // Integrate overlapping footprints. Wider taps use the next blur level
 // so a bright point can never repeat as a row of disconnected beads.
 vec3 streak=g1*.042;
 for(int i=1;i<=5;i++){
   float t=float(i);
   vec2 j=vec2(t*min(.0042,pixel.x*5.25),0.);
   vec3 tap=i<=2 ? texture2D(middleGlow,uv+j).rgb+texture2D(middleGlow,uv-j).rgb
                 : texture2D(broadGlow,uv+j).rgb+texture2D(broadGlow,uv-j).rgb;
   streak+=tap*(.042-.0066*t);
 }
 color+=bloom*(bleed*vec3(1.07,.972,.943)+streak*vec3(.81,.94,1.18));
 // Actual HDR lights feed the boost trails. The tip warms with the lamp,
 // while the trailing edge takes on the cooler tint of the anti-glare glass.
 float drawOut=peripheral*(.45*fast+.98*pressure);
 if(drawOut>.002){
   vec2 travel=delta*(.063*fast+.16*pressure)*peripheral;
   vec3 tail=vec3(0.);
   for(int i=0;i<6;i++){
     float q=(float(i)+fine)/6.;
     vec3 light=texture2D(middleGlow,uv-travel*q).rgb;
     tail+=max(light-g2*.28,vec3(0.))*(1.-q*.84)*mix(vec3(1.,.91,.84),vec3(.35,1.18,1.8),q);
   }
   color+=bloom*drawOut*tail*.14;
 }
 // Pressure opens the blue-green toe of the exposure under the lamps.
 // Use a short, damped impulse rather than a full-screen white flash.
 float shade=1.-smoothstep(.025,.44,dot(color,vec3(.22,.7,.08)));
 color*=mix(vec3(1.),vec3(.89,1.028,1.13),shade*(.39*fast+.68*boost));
 color+=vec3(.002,.011,.019)*pressure*peripheral*shade;
 color*=1.+impulse*.31-boost*peripheral*.082;
 color+=g1*vec3(.1,.018,.009)*retro;
 color=mix(color,vec3(.86,.21,.055),impact*edge*.22);
 color*=exposure*(1.-.44*edge-.18*rad);
 if(any(isnan(color)))color=bleed;
 color=clamp(color,vec3(0.),vec3(256.));
 float luma=dot(color,vec3(.2627,.678,.0593));
 // Cool, low-density shadow stock. The light curve tends to identity
 // before the shoulder so street lamps and reflective paint keep their colour.
 vec3 stock=mix(vec3(.41,.48,.60),vec3(1.018,1.,.98),smoothstep(.0,.235,luma));
 color=shoulder(max(vec3(0.),color*stock-.00064));
 color*=vec3(.992,1.,1.012);
 color=pow(max(color,vec3(.0)),vec3(.475));
 vec3 base=mix(color,vec3(dot(color,vec3(.24,.65,.11))),.07*retro);
 base+=vec3(.006,.009,.016)*(1.-smoothstep(.0,.13,luma));
 // Grain is native-sized. Decorrelate adjacent pixels instead of
 // scaling a low-resolution noise grid with window size.
 vec2 sensor=floor(gl_FragCoord.xy);
 float salt=fract(52.982*fract(dot(sensor,vec2(.326758,.73157))+.017*grainTime));
 float grain=(fine+salt-1.)*(.0038+retro*.012+tape*.036);
 float scan=sin(3.14159265*gl_FragCoord.y)*.011;
 base+=grain*mix(.6,1.,smoothstep(.0,.26,luma))-(scan*tape)*base;
 gl_FragColor=vec4(clamp(base,0.,1.),1.);
}`;

export type Shot={
 rush:number;impact:number;boost:number;impulse?:number;grainTime:number;exposure:number;bloom:number;
 retro:number;cockpit:boolean;focusX:number;focusY:number;lens?:Lens;glass?:ScreenState;keepGlass?:boolean;travel?:Exposure;pavement?:Reflector;
};
export function createFilm(renderer:T.WebGLRenderer){
 const hdr=renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float');
 const type=hdr?T.HalfFloatType:T.UnsignedByteType;
 const surface=new T.WebGLRenderTarget(4,4,{type,depthBuffer:true});
 const pyramid=Array.from({length:5},()=>new T.WebGLRenderTarget(4,4,{type,depthBuffer:false}));
 const camera=new T.Camera();
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
 const uniform=(value:number)=>({value});
 const downs={source:{value:surface.texture},pixel:{value:new T.Vector2()},first:uniform(0)};
 const finals={screen:{value:surface.texture},nearGlow:{value:pyramid[0].texture},middleGlow:{value:pyramid[1].texture},
   broadGlow:{value:pyramid[2].texture},farGlow:{value:pyramid[3].texture},haze:{value:pyramid[4].texture},
   pixel:{value:new T.Vector2()},grainTime:uniform(0),rush:uniform(0),impact:uniform(0),boost:uniform(0),impulse:uniform(0),shuttered:uniform(0),
   exposure:uniform(1),bloom:uniform(1),retro:uniform(1),cockpit:uniform(0),quality:uniform(1),focus:{value:new T.Vector2(.5,.55)}};
 const base={vertexShader,depthTest:false,depthWrite:false,toneMapped:false};
 const blurMat=new T.ShaderMaterial({...base,uniforms:downs,fragmentShader:down});
 const imageMat=new T.ShaderMaterial({...base,uniforms:finals,fragmentShader:develop});
 const tri=new T.Mesh(geometry,blurMat);tri.frustumCulled=false;
 function resize(w:number,h:number,quality:number) {
   const aa=quality&&hdr?Math.min(renderer.capabilities.maxSamples,quality===2?4:2):0;
   if(surface.samples!==aa){surface.dispose();surface.samples=aa;}
   surface.setSize(w,h);
   finals.pixel.value.set(1/w,1/h);finals.quality.value=quality;
   for(const rt of pyramid){w=Math.max(2,Math.floor(w/2));h=Math.max(2,Math.floor(h/2));rt.setSize(w,h);}
 }
 let lens:ReturnType<typeof createOptics>|undefined;
 const glass=createScreen(renderer,hdr);
 const shutter=createShutter(renderer,geometry,hdr);
 let hadGlass=false;
 // Submit the road programs with the HDR output colour space that will be
 // used at play time. The last full-screen pass targets the display instead.
 async function prepare(scene:T.Scene,view:T.PerspectiveCamera){
   const saved=renderer.getRenderTarget(),material=tri.material;
   let jobs:Promise<T.Object3D>[];
   try{
     renderer.setRenderTarget(surface);
     // Only warm the surfaces in front of the lens. A temporary traversal
     // borrows mesh references without reparenting them or cloning materials.
     scene.updateMatrixWorld();
     const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse));
     const opening=new T.Group();
     scene.traverseVisible(object=>{
       const mesh=object as T.Mesh;
       if((mesh.isMesh||(object as T.Points).isPoints||(object as T.Line).isLine)&&view.layers.test(mesh.layers)&&
          (!mesh.frustumCulled||frustum.intersectsObject(mesh)))opening.children.push(mesh);
     });
     const street=renderer.compileAsync(opening,view,scene);
     tri.material=blurMat;
     const glow=renderer.compileAsync(tri,camera);
     renderer.setRenderTarget(null);
     tri.material=imageMat;
     jobs=[street,glow,renderer.compileAsync(tri,camera)];
     if(finals.quality.value>0)jobs.push(renderer.compileAsync(shutter.pass,camera));
   }finally{
     tri.material=material;renderer.setRenderTarget(saved);
   }
   await Promise.all(jobs);
 }
 // Open the room using the same HDR render target as the floor reflection.
 // Compile the hidden quay too. It is just outside the opening camera.
 let preparedLens:ReturnType<typeof createOptics>|undefined;
 function prepareRoom(room?:T.Scene,eye?:T.PerspectiveCamera){
   const target=renderer.getRenderTarget();
   try{
     renderer.setRenderTarget(surface);
     if(room&&eye)return renderer.compileAsync(room,eye);
     if(lens||preparedLens)return;
     preparedLens=createOptics(renderer,hdr);
     return preparedLens.compile();
   }finally{renderer.setRenderTarget(target);}
 }
 function compileObjects(root:T.Group,eye:T.PerspectiveCamera,scene:T.Scene){
   const target=renderer.getRenderTarget();
   try{renderer.setRenderTarget(surface);return renderer.compileAsync(root,eye,scene);}
   finally{renderer.setRenderTarget(target);}
 }
 const releaseLens=()=>{lens?.dispose();lens=undefined;};
 function draw(scene:T.Scene,view:T.PerspectiveCamera,shot:Shot){
   // Borrow one precise scene depth for motion and rain on glass. Keep
   // its allocation at the lights and while stopped during a drive.
   const shield=shot.glass,travel=shot.travel;
   const wetRoad=shot.lens?undefined:shot.pavement;
   const depth=!!(shield||shot.keepGlass||(wetRoad||travel&&travel.motion)&&finals.quality.value);
   if(depth!==!!surface.depthTexture){
     surface.dispose();
     surface.depthTexture=depth?new T.DepthTexture(surface.width,surface.height,T.UnsignedIntType):null;
   }
   if(!shot.keepGlass){
     if(hadGlass&&!shield)glass.dispose();
     hadGlass=!!shield;
   }
   if(shot.lens){
     lens??=preparedLens??createOptics(renderer,hdr);preparedLens=undefined;
     lens.render(scene,view,shot.lens,surface,shot.pavement,finals.quality.value);
   }else{
     if(lens)releaseLens();
     renderer.setRenderTarget(surface);renderer.render(scene,view);
   }
   let prev=surface;
   const plate=wetRoad?wetRoad(renderer,surface,view,finals.quality.value):surface.texture;
   const exposed=travel?shutter.expose(surface,view,travel,finals.quality.value,plate):plate;
   const source=shield?glass.draw(surface,shield,exposed):exposed;
   finals.screen.value=source;
   tri.material=blurMat;
   for(const rt of pyramid){
     downs.pixel.value.set(1/prev.width,1/prev.height);downs.source.value=prev===surface?source:prev.texture;
     downs.first.value=prev===surface?1:0;
     renderer.setRenderTarget(rt);renderer.render(tri,camera);prev=rt;
   }
   for(const k of ['rush','impact','boost','grainTime','exposure','bloom','retro'] as const)finals[k].value=shot[k];
   finals.shuttered.value=Number(exposed!==plate);
   finals.impulse.value=shot.impulse??0;
   finals.cockpit.value=shot.cockpit?1:0;
   finals.focus.value.set(shot.focusX,shot.focusY);
   tri.material=imageMat;
   renderer.setRenderTarget(null);renderer.render(tri,camera);
 }
 return {draw,resize,hdr,prepare,prepareRoom,compileObjects,focusAt:(x:number,y:number)=>lens?.focusAt(x,y),releaseLens,dispose:()=>{
  releaseLens();preparedLens?.dispose();glass.dispose();shutter.dispose();geometry.dispose();blurMat.dispose();imageMat.dispose();surface.dispose();for(const rt of pyramid)rt.dispose();
 }};
}
