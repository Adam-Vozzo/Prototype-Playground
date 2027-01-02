import * as T from 'three';

// Wet reflections for the mountain road. Leave the city on its planar
// reflector: a camera mirrored across a horizontal plane breaks down here
// as the car pitches onto a steep grade and over the crest. Trace only the
// visible road ribbon in the actual exposure's depth, before motion blur.
const vary=/* glsl */`
 varying vec3 samplePos,sampleN;
 varying vec2 road;
`;
const vertexShader=vary+/* glsl */`
 #ifdef LOCAL_COAT
 attribute vec4 mark;
 varying vec4 coatMark;
 #endif
 void main(){
   vec4 p=modelViewMatrix*vec4(position,1.);
   samplePos=p.xyz;sampleN=normalMatrix*normal;road=uv;
   #ifdef LOCAL_COAT
   coatMark=mark;
   #endif
   gl_Position=projectionMatrix*p;
 }
`;
const fragmentShader=vary+/* glsl */`
 #ifdef LOCAL_COAT
 varying vec4 coatMark;
 #endif
 uniform sampler2D plate,sceneDepth,grit;
 uniform vec2 size,clip;
 uniform mat4 clipFromEye;
 uniform float wet,detail,sampleOffset;
 float reciprocalZ(vec2 uv){
   // Avoid cancellation for points far down the road.
   float d=textureLod(sceneDepth,uv,0.).x;
   return mix(clip.y,clip.x,1.-d);
 }
 float U(float v){return clamp(v,0.,1.);}
 void main(){
   vec2 start=gl_FragCoord.xy/size;
   vec3 p=samplePos;
   vec3 n=normalize(sampleN);
   vec3 eye=normalize(p);
   float incidence=-dot(n,eye);
   float z=-p.z,side=abs(road.x);
   // Take gradients before the depth test on mixed coverage edges.
   #ifdef LOCAL_COAT
   vec2 metre=sealMetres(road,coatMark);
   #else
   vec2 metre=road;
   #endif
   vec4 fine=texture2D(grit,metre*vec2(.42,.31));
   vec4 stone=texture2D(grit,metre*vec2(.114,.081)+.168);
   vec4 streak=texture2D(grit,metre*vec2(.63,.009));
   vec4 puddle=texture2D(grit,metre*vec2(.024,.013)-.127);
   float stored=texelFetch(sceneDepth,ivec2(gl_FragCoord.xy),0).r;
   // The multisample resolve can select any covered subpixel, while this
   // single-sample road draw tests the pixel centre. Expand only by the
   // slope of this triangle across a half pixel, never by scene gradients
   // which could span the windscreen or the silhouette of the car.
   float envelope=.0000008+sampleOffset*fwidth(gl_FragCoord.z);
   if(abs(gl_FragCoord.z-stored)>envelope||side>=4.79||z>111.||incidence<.008)discard;
   #ifdef LOCAL_COAT
   vec4 moisture=sealMoisture(wet,coatMark,metre.x,fine,stone,streak,puddle);
   float water=moisture.z;
   float intensity=water*moisture.w*mix(.35,1.,water);
   #else
   float a=abs(abs(side-2.07)-.77);
   float trail=1.-smoothstep(.06,.59,a+(streak.g-.5)*.32);
   float flow=mix(1.,.52,trail)*(.67+.42*puddle.g+.27*streak.g);
   float water=U(wet*(.45+flow*.87)+.63*(stone.g-.5)+.46*(fine.g-.5)-.26);
   float intensity=water*wet*mix(.35,1.,water);
   #endif
   if(intensity<.033)discard;

   // Interpolate reciprocal eye depth on the projected segment. Sample
   // positions near the origin more often to keep a puddle under a rail
   // from stepping past the thin rail or its reflector.
   vec2 ripple=(fine.rb-.5)*vec2(.017,.038)+(stone.bg-.5)*vec2(.019,.032)+(streak.gb-.5)*vec2(.015,.031);
   vec3 ray=reflect(eye,n);
   ray.xy+=ripple*(1.28-.67*water);
   if(ray.z>=-.025)discard;
   vec3 end=p+ray*min(72.,20.+z*1.2);
   vec4 projected=clipFromEye*vec4(end,1.);
   vec2 delta=projected.xy*(.5/projected.w)+.5-start;
   float firstZ=1./z,lastZ=1./(-end.z),depthSpan=lastZ-firstZ;
   float edge=max(.0,min(1.,min((delta.x>=0.?1.-start.x:start.x)/max(abs(delta.x),.000001),
                                (delta.y>=0.?1.-start.y:start.y)/max(abs(delta.y),.000001))));
   float steps=detail>1.?27.:17.;
   float lo=0.,hi=0.,inv=0.,hit=0.;
   float random=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*.57;
   for(int i=1;i<=27;i++){
      if(float(i)>steps)break;
      float f=(float(i)-random)/steps;
      float b=edge*f*(.52+.48*f);
      float invZ=firstZ+depthSpan*b;
      float surface=reciprocalZ(start+delta*b);
      // Projected separation of a little under a pixel is unstable.
      float tolerance=.0000043+.009*invZ*invZ;
      if(surface>invZ+tolerance&&surface<firstZ-.000012){
        hi=b;break;
      }
      lo=b;
   }
   if(hi<=0.)discard;
   for(int i=0;i<5;i++){
      float b=.5*(lo+hi);
      float invZ=firstZ+depthSpan*b;
      float surface=reciprocalZ(start+delta*b);
      if(surface>invZ+.0000043+.009*invZ*invZ&&surface<firstZ-.000012){
        hi=b;
      }else lo=b;
   }
   vec2 uvHit=start+hi*delta;
   inv=firstZ+depthSpan*hi;
   hit=reciprocalZ(uvHit);
   float distanceAlong=1./inv-z;
   float miss=1./inv-1./max(.00001,hit);
   float trust=(1.-smoothstep(.08+.016*z,.47+.065*z,miss))
     *smoothstep(.06,.51,distanceAlong)
     *(1.-smoothstep(57.,110.,z))*(1.-smoothstep(4.38,4.79,side));
   trust*=smoothstep(0.,.024,min(min(uvHit.x,uvHit.y),min(1.-uvHit.x,1.-uvHit.y)));
   if(trust<.005)discard;
   vec2 along=normalize(delta*size)/size;
   float blur=(.91+min(4.,distanceAlong*.37))*(1.6-water);
   vec2 ax=along*blur;
   vec3 center=textureLod(plate,uvHit,0.).rgb;
   vec3 sampleA=textureLod(plate,uvHit-ax,0.).rgb;
   vec3 sampleB=textureLod(plate,uvHit+ax,0.).rgb;
   vec3 reflection=.37*center+.315*(sampleA+sampleB);
   if(detail>1.){
     ax*=1.92;
     vec2 bx=vec2(ax.y,-ax.x)*vec2(size.y/size.x,size.x/size.y)*.28;
     reflection=.59*reflection+.1025*(textureLod(plate,uvHit+ax,0.).rgb+textureLod(plate,uvHit-ax,0.).rgb+
       textureLod(plate,uvHit-bx,0.).rgb+textureLod(plate,uvHit+bx,0.).rgb);
   }
   // The base shade already includes broad sky glints. Replace part of
   // that energy instead of painting reflections over the white lines.
   vec3 base=texelFetch(plate,ivec2(gl_FragCoord.xy),0).rgb;
   float grazing=pow(max(0.,1.-incidence),3.);
   float mixWeight=trust*intensity*(.28+.54*grazing);
   float paint=1.-.43*smoothstep(.142,.37,dot(base,vec3(.22,.7,.08)));
   vec3 rgb=max(base*(1.-mixWeight*paint),vec3(.001))+min(reflection,vec3(6.))*mixWeight*paint*.81;
   gl_FragColor=vec4(rgb,1.);
 }
`;
type Target=T.WebGLRenderTarget;
export type Reflector=(r:T.WebGLRenderer,input:Target,eye:T.PerspectiveCamera,quality:number)=>T.Texture;
// A caller can supply its own moisture field for a surveyed ribbon.
// The pass keeps its original open-road film when this is omitted.
export function createGlaze(road:T.BufferGeometry,grain:T.Texture,wet:{value:number},coat?:string,transform?:T.Matrix4){
 const tri=new T.BufferGeometry();
 tri.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
 const common={depthTest:false,depthWrite:false,toneMapped:false};
 const plate={value:null as T.Texture|null};
 const copy=new T.Mesh(tri,new T.ShaderMaterial({
   ...common,uniforms:{plate},
   vertexShader:'varying vec2 pt;void main(){pt=position.xy*.5+.5;gl_Position=vec4(position,1.);}',
   fragmentShader:'varying vec2 pt;uniform sampler2D plate;void main(){gl_FragColor=texture2D(plate,pt);}'
 }));
 copy.frustumCulled=false;
 const u={plate,sceneDepth:{value:null as T.DepthTexture|null},clip:{value:new T.Vector2()},
   size:{value:new T.Vector2()},clipFromEye:{value:new T.Matrix4()},grit:{value:grain},wet,detail:{value:1},sampleOffset:{value:0}};
 const mesh=new T.Mesh(road,new T.ShaderMaterial({uniforms:u,vertexShader,
   defines:coat?{LOCAL_COAT:1}:{},fragmentShader:(coat??'')+fragmentShader,
   ...common,side:T.DoubleSide}));
 mesh.name=coat?'Freeway / wet surface reflections':'Nami Pass / wet surface reflections';
 mesh.frustumCulled=false;
  if(transform){
    mesh.matrixAutoUpdate=false;
    mesh.matrix.copy(transform);
    mesh.updateMatrixWorld();
  }
 let output:Target|undefined;
 const draw:Reflector=(r,input,view,quality)=>{
   if(!quality||wet.value<.24||!input.depthTexture){
     if(!quality&&output){output.dispose();output=undefined;}
     return input.texture;
   }
   const saved=r.getRenderTarget(),clear=r.autoClear;
   output??=new T.WebGLRenderTarget(input.width,input.height,{type:input.texture.type,depthBuffer:false});
   output.setSize(input.width,input.height);
   plate.value=input.texture;u.sceneDepth.value=input.depthTexture;
   u.size.value.set(input.width,input.height);u.detail.value=quality;u.sampleOffset.value=input.samples>0?.5:0;
   u.clip.value.set(1/view.near,1/view.far);u.clipFromEye.value.copy(view.projectionMatrix);
   try{
     r.setRenderTarget(output);r.autoClear=false;
     r.render(copy,view);r.render(mesh,view);
   }finally{r.autoClear=clear;r.setRenderTarget(saved);}
   return output.texture;
 };
 return {draw,dispose(){
   output?.dispose();output=undefined;
   tri.dispose();mesh.material.dispose();copy.material.dispose();
   plate.value=u.sceneDepth.value=null;
 }};
}
