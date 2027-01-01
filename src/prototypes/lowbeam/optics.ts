import * as T from 'three';
import {clamp} from './route.ts';
import type {Reflector} from './ridge/glaze.ts';

export interface Lens {
  distance:number; // metres to the focus plane
  fStop:number;    // 0 closes the effect entirely
  focal:number;    // equivalent focal length in mm
  gate:number;     // virtual sensor width in mm
}
const vertexShader=/* glsl */`
varying vec2 tc;
void main(){
  tc=position.xy*.5+.5;
  gl_Position=vec4(position.xy,0.,1.);
}`;

// Signed thin-lens circle of confusion in final-image pixels. Keep the
// reciprocal depth linear all the way from the depth attachment to the lens.
// A negative radius belongs to an object between the lens and the focus plane.
const common=/* glsl */`
varying vec2 tc;
uniform sampler2D image;
uniform sampler2D z;
uniform sampler2D packet;
uniform sampler2D defocused;
uniform vec2 texel;
uniform vec2 invRange;
uniform float subject;
uniform float radius;
uniform float extent;
float inverseDistance(vec2 p){
  return mix(invRange.x,invRange.y,texture2D(z,p).x);
}
float disc(vec2 p){
  return clamp(radius*(1.-subject*inverseDistance(p)),-extent,extent);
}
`;

// Bright bulbs have to survive the first reduction. Do it while the values
// are still radiance. Store a guarded foreground radius around thin rails.
const prepare=common+/* glsl */`
void main(){
  vec2 h=texel*.5;
  float a=disc(tc-h), b=disc(tc+h);
  float c=disc(tc+vec2(h.x,-h.y)), d=disc(tc+vec2(-h.x,h.y));
  float nearest=min(min(a,b),min(c,d));
  float mean=.25*(a+b+c+d);
  float coc=mix(mean,nearest,.83*smoothstep(1.1,3.,-nearest));
  gl_FragColor=vec4(texture2D(image,tc).rgb,.5+.5*coc/extent);
}
`;

// Work at half resolution. A spiral distributes samples over a disk with
// equal area per point. Behind-focus light must not leak across a sharp
// silhouette. A foreground disk can extend outside its original silhouette.
const disk=common+/* glsl */`
vec4 tap(vec2 p) {
  vec4 raw=textureLod(packet,p,0.);
  return vec4(raw.rgb,(raw.a*2.-1.)*extent);
}
const int samples=52;
void main(){
  vec4 src=tap(tc);
  vec2 ray=vec2(1.,0.);
  const mat2 octant=mat2(.70710678,.70710678,-.70710678,.70710678);
  float sweep=abs(src.a);
  for(int i=0;i<8;i++){
    float foot=-tap(tc+ray*texel*extent*.42).a;
    sweep=max(sweep,foot);
    ray=octant*ray;
  }
  if(sweep<.9){gl_FragColor=vec4(src.rgb,0.);return;}
  vec3 farSum=src.rgb*.32;
  float farCount=.32;
  vec3 nearSum=vec3(0.);
  float nearCount=0.;
  ray=vec2(.980785,.19509);
  const mat2 golden=mat2(-.7373689,.6754903,-.6754903,-.7373689);
  for(int i=0;i<samples;i++){
    float r=sweep*sqrt((float(i)+.48)/float(samples));
    vec4 c=tap(tc+texel*ray*r);
    float accept=smoothstep(-1.45,.28,abs(c.a)-r);
    float front=smoothstep(.08,1.36,-c.a)*accept;
    float back=smoothstep(-1.,1.3,c.a)*accept;
    farSum+=c.rgb*back;
    farCount+=back;
    nearSum+=c.rgb*front;
    nearCount+=front;
    ray=golden*ray;
  }
  float cover=smoothstep(.015,.9,nearCount/float(samples));
  // Where the centre itself is defocused, the foreground must remain
  // opaque even if neighbouring pixels have a much larger disk.
  cover=max(cover,smoothstep(.66,2.4,-src.a)*min(1.,nearCount));
  vec3 front=nearSum/max(.001,nearCount);
  vec3 back=farSum/farCount;
  gl_FragColor=vec4(mix(back,front,cover),cover);
}`;
const resolve=common+/* glsl */`
void main(){
  vec4 unfocused=texture2D(defocused,tc);
  vec3 sharp=texture2D(image,tc).rgb;
  float blend=max(smoothstep(.68,2.75,abs(disc(tc))),smoothstep(.04,.71,unfocused.a));
  gl_FragColor=vec4(mix(sharp,unfocused.rgb,blend),1.);
}
`;
const read=common+/* glsl */`
uniform vec2 point;
void main(){
  float meters=1./inverseDistance(point);
  float bits=floor(clamp(meters/512.,0.,1.)*65535.+.5);
  gl_FragColor=vec4(floor(bits/256.)/255.,mod(bits,256.)/255.,0.,1.);
}
`;

export function createOptics(renderer:T.WebGLRenderer,hdr:boolean){
  const type=hdr?T.HalfFloatType:T.UnsignedByteType;
  const source=new T.WebGLRenderTarget(2,2,{type,depthBuffer:true,
    depthTexture:new T.DepthTexture(2,2,T.UnsignedIntType)});
  const small=new T.WebGLRenderTarget(2,2,{type,depthBuffer:false});
  const blur=new T.WebGLRenderTarget(2,2,{type,depthBuffer:false});
  const meter=new T.WebGLRenderTarget(1,1,{depthBuffer:false});
  const uniforms={
    image:{value:source.texture},z:{value:source.depthTexture},packet:{value:small.texture},
    defocused:{value:blur.texture},point:{value:new T.Vector2()},
    subject:{value:6},radius:{value:0},extent:{value:18},
    invRange:{value:new T.Vector2()},texel:{value:new T.Vector2()}
  };
  const programs=[prepare,disk,resolve,read].map(fragmentShader=>new T.ShaderMaterial({
    vertexShader,fragmentShader,uniforms,depthTest:false,depthWrite:false,toneMapped:false,
  }));
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
  const screen=new T.Mesh(geometry,programs[0]);
  screen.frustumCulled=false;
  const camera=new T.Camera();
  const pass=(i:number,rt:T.WebGLRenderTarget)=>{
    screen.material=programs[i];
    renderer.setRenderTarget(rt);
    renderer.render(screen,camera);
  };
  function render(scene:T.Scene,view:T.PerspectiveCamera,lens:Lens,to:T.WebGLRenderTarget,pavement?:Reflector,quality=0){
    const w=to.width,h=to.height;
    const samples=hdr&&to.width*to.height<=2450000?Math.min(renderer.capabilities.maxSamples,4):0;
    if(samples!==source.samples){source.dispose();source.samples=samples;}
    source.setSize(w,h);
    const halfW=Math.ceil(w/2),halfH=Math.ceil(h/2);
    if(lens.fStop>0){
      small.setSize(halfW,halfH);blur.setSize(halfW,halfH);
    }
    uniforms.texel.value.set(1/w,1/h);
    uniforms.invRange.value.set(1/view.near,1/view.far);
    const mm=lens.focal;
    const metres=lens.distance;
    const scale=mm*mm*.5*w/(Math.max(.5,lens.fStop)*lens.gate*Math.max(30,metres*1000-mm));
    uniforms.radius.value=lens.fStop?scale:0;
    uniforms.extent.value=clamp(Math.min(w,h)*.036,8,48);
    uniforms.subject.value=metres;
    renderer.setRenderTarget(source);renderer.render(scene,view);
    // Reflect from this exposure's resolved HDR colour and depth. The
    // road is still the focus surface even where it catches the sky.
    uniforms.image.value=pavement?.(renderer,source,view,quality)??source.texture;
    if(lens.fStop>0){pass(0,small);pass(1,blur);}
    // A stopped-down frame still needs its depth image for tap focus.
    if(lens.fStop===0)uniforms.defocused.value=uniforms.image.value;
    pass(2,to);
    uniforms.image.value=source.texture;
    uniforms.defocused.value=blur.texture;
  }
  const pixel=new Uint8Array(4);
  function focusAt(x:number,y:number){
    const last=renderer.getRenderTarget();
    uniforms.point.value.set(x,1-y);
    try{
      pass(3,meter);
      renderer.readRenderTargetPixels(meter,0,0,1,1,pixel);
      return clamp((pixel[0]*256+pixel[1])*512/65535,.29,280);
    }finally{renderer.setRenderTarget(last);}
  }
  function dispose(){
    for(const target of [meter,blur,small,source])target.dispose();
    geometry.dispose();for(const mat of programs)mat.dispose();
  }
  function compile(){
    // The four full-screen programs share a triangle. No source colour,
    // depth or half-resolution targets need allocating until the first shot.
    const stack=new T.Group();
    for(const shader of programs)stack.add(new T.Mesh(geometry,shader));
    return renderer.compileAsync(stack,camera);
  }
  return {render,focusAt,dispose,compile};
}
