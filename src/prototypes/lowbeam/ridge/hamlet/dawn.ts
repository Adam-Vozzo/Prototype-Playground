import * as T from 'three'
import {airGLSL,type RidgeAir} from '../air.ts'
import {Skin,type Smoke} from './model.ts'
import {contactGLSL} from './contact.ts'

const vertexShader=/* glsl */`
attribute vec4 pigment,spill;
attribute float surface;
uniform float cablePixel;
varying vec3 wall,base,n,light;
varying vec2 coord;
varying float kind,watts;
${airGLSL}
void main(){
  n=(normal-127.)/127.;
  wall=position;
  kind=surface;
  coord=uv;
  watts=pigment.w/16.;
  vec3 c=pigment.xyz/255.;
  base=c*(c*(c*.305306+.682171)+.012523);
  float ao=spill.w/255.;
  light=pow(spill.xyz/127.,vec3(2.))*(1.-.24*rDawn);
  float sky=.47+.31*n.y+.08*n.x;
  light+=ao*(rSky*sky+vec3(.023,.016,.013)+rKey*max(0.,dot(rSun,n))*.53);
  if(surface==${Skin.Leaf}.) {
    // All sides of a clipped bough share the same rounded light falloff.
    light=mix(light,rSky*(.423+.46*uv.y)+rKey*(.068+.09*uv.y),.76);
  }
  if(surface==${Skin.Cable}.){
    // A camera-facing ribbon has the same profile when seen from beneath.
    // Widen a subpixel conductor and reduce its contrast by the same ratio.
    vec3 offset=vec3(uv.x,0.,uv.y);
    vec3 centre=position-offset;
    vec3 eye=ridgeEye()-centre;
    float radius=length(offset);
    vec3 tangent=cross(n,offset/radius);
    vec3 side=cross(tangent,eye);
    float width=max(radius,min(.25,length(eye)*cablePixel/projectionMatrix[1][1]));
    wall=centre+side*width/max(.001,length(side));
    coord=vec2(radius/width,0.);
  }
  if(surface==${Skin.Cloth}.){
    // The gust reaches the hem last. Adjacent strips catch the same breeze.
    float drop=1.-uv.y;
    float wind=dot(wall.xz,vec2(.88,.38))+rClock*2.06-drop*1.11;
    float ripple=dot(wall.xz,vec2(4.7,4.8))+rClock*3.1+drop*1.67;
    float push=.068+.069*sin(wind)+.037*sin(ripple);
    float fold=sin(uv.x*9.425+uv.y*1.292+push*9.);
    wall+=n*drop*(push*(.41+.59*drop)+.024*fold);
    wall+=vec3(n.z,0.,-n.x)*(.012*drop*drop*sin(wind));
    wall.y+=drop*drop*(.64*push*push+.009*cos(ripple)+.007*fold);
    light*=1.+drop*.125*fold;
  }
  if(surface==${Skin.Beacon}.)watts*=.06+.94*smoothstep(.2,.75,sin(3.12*rClock));
  gl_Position=projectionMatrix*(modelViewMatrix*vec4(wall,1.));
}`

const fragmentShader=/* glsl */`
uniform sampler2D printSheet,grain;
${contactGLSL}
varying vec3 wall,base,n,light;
varying vec2 coord;
varying float kind,watts;
${airGLSL}
float seam(float x,float w){
  float blur=max(fwidth(x)*.56,.001);
  float line=1.-smoothstep(w-blur,w+blur,abs(fract(x+.5)-.5));
  return mix(line,2.*w,smoothstep(.23,.66,blur));
}
float roll(float x){
  return cos(6.283185*x)*(1.-smoothstep(.18,.93,fwidth(x)));
}
void main(){
  int k=int(kind+.5);
  vec3 eye=ridgeEye()-wall;
  float dist=max(.01,length(eye));
  eye/=dist;
  vec3 normal=normalize(n);
  float f=1.-abs(dot(eye,normal));
  float grazing=f*f*f;
  vec2 uv=coord;
  vec2 stone=wall.xz*.163+wall.yy*vec2(.036,.26);
  vec3 weather=texture2D(grain,stone).rgb;
  float value=.9+.14*weather.g+.11*weather.r;
  float glow=watts*(1.-.22*rDawn);
  float sheen=0.;
  vec3 albedo=base,illumination=light;
  if(k==${Skin.Siding}||k==${Skin.Boards}||k==${Skin.Weatherboard}){
    vec2 t=k==${Skin.Boards}?uv.yx:uv;
    float slat=t.y*(k==${Skin.Siding}?5.2:6.7);
    float edge=seam(slat,.026);
    value*=(.89+.18*texture2D(grain,vec2(t.x*.12,t.y*1.24)).b+.085*roll(slat+.24)-.46*edge);
    if(k==${Skin.Weatherboard})value*=1.-.26*seam(t.x*.46,.004);
  }else if(k==${Skin.Zinc}||k==${Skin.Shutter}||k==${Skin.Steel}){
    float x=k==${Skin.Shutter}?uv.y:uv.x;
    float rib=x*(k==${Skin.Zinc}?2.65:12.5);
    value*=.99+.092*roll(rib+.19)-.19*seam(rib,.032)+.1*seam(rib+.055,.028);
    sheen=.044+(.033+.021*rWet)*roll(rib+.17);
  }else if(k==${Skin.Roof}){
    float r=uv.y*4.1;
    float t=uv.x*3.52;
    float ridge=roll(t);
    value*=.96+.14*ridge+.11*roll(r+.29)-.48*seam(r,.039)-.19*seam(t-.28,.035);
    sheen=.036+.038*ridge;
  }else if(k==${Skin.Stone}||k==${Skin.Plaster}||k==${Skin.Deck}){
    value*=.79+.36*weather.r+.11*weather.b;
    if(k==${Skin.Stone}){
      float r=uv.y*3.1;
      float m=uv.x*1.65+floor(r)*.5;
      value*=1.-.32*max(seam(r,.029),seam(m,.016));
    }
    if(k==${Skin.Deck}){
      value*=1.-.25*max(seam(uv.x*.6,.005),seam(uv.y*.63,.005));
      float contactFactor=yardShade(uv);
      value*=contactFactor;
      sheen=.035*rWet*contactFactor;
    }
  }else if(k==${Skin.Screen}||k==${Skin.Glass}||k==${Skin.Lattice}){
    float reeds=k==${Skin.Screen}?max(seam(uv.x*6.,.027),seam(uv.y*4.,.022)):
                k==${Skin.Lattice}?seam(uv.x*11.,.15):.26*seam(uv.y-.33,.008);
    float fringe=smoothstep(0.,.15,min(uv.x,1.-uv.x));
    float shade=.6+.4*fringe*(1.-smoothstep(.71,1.,uv.y));
    float curtains=.76+.13*roll(uv.x*3.+weather.r*.18)+.09*weather.g;
    float backing=(.51+.49*uv.y)*(1.-.87*reeds)*shade;
    value*=backing;
    glow*=backing*(k==${Skin.Screen}?1.:curtains);
    if(watts>.0)illumination*=.17;
    sheen=(k==${Skin.Glass}?.245:.05)*(1.-reeds);
  }else if(k==${Skin.Lamp}){
    value*=1.-.49*seam(wall.y*26.,.073);
    glow*=.33+.67*abs(dot(eye,normal));
    illumination*=.04;
  }else if(k==${Skin.Print}){
    albedo*=texture2D(printSheet,uv).rgb;
    glow*=.83+.14*weather.r;
    if(watts>.19)illumination*=.21;
    sheen=.019;
  }else if(k==${Skin.Cloth}){
    value*=.91+.11*roll(uv.x*2.6)+.11*roll(uv.x*.73);
  }else if(k==${Skin.Leaf}){
    vec4 clump=texture2D(grain,uv);
    if(clump.a<.467)discard;
    value*=(.47+.812*uv.y)*(.13+.86*clump.a+.243*weather.r+.194*clump.g);
    value*=.714+.41*texture2D(grain,wall.xz*.527+wall.yy*.391).r+.19*weather.g;
  }else if(k==${Skin.Bark}){
    vec3 fibre=texture2D(grain,uv.yx*vec2(.41,1.64)+weather.r*.03).rgb;
    value*=.21+fibre.b*.86+weather.g*.319+fibre.r*.411;
  }else if(k==${Skin.EndGrain}){
    float radius=length(uv+vec2(.032,-.043))+.057*(weather.r-.53);
    float blur=max(fwidth(radius)*.67,.017);
    float bark=smoothstep(.814-blur,.814+blur,radius);
    float heart=1.-smoothstep(.36-blur,.36+blur,radius);
    albedo*=mix(vec3(1.),vec3(.32,.25,.21),bark);
    value*=1.-.294*heart+.108*roll(radius*8.);
  }else if(k==${Skin.Straw}){
    vec3 fibre=texture2D(grain,uv.yx*vec2(.32,.42)+weather.r*.013).rgb;
    value*=.34+fibre.b*.67+weather.g*.246+fibre.r*.331;
    value*=.68+.32*smoothstep(-.27,.48,uv.y+.17*weather.r);
    sheen=.025*fibre.b;
  }
  vec3 rgb=albedo*value*(illumination+glow);
  if(k==${Skin.Cable})rgb=mix(rSky*.146,vec3(.003,.004,.006),uv.x);
  vec3 reflectDir=reflect(-eye,normal);
  float sun=max(dot(reflectDir,rSun),0.);
  rgb+=sheen*(rSky*(.13+.82*grazing+.32*max(0.,reflectDir.y))+
        rKey*pow(sun,42.)*(.92+1.79*rWet));
  rgb=ridgeFog(rgb,wall);
  rgb=mix(rgb,ridgeMist(-eye),smoothstep(398.,592.,dist));
  gl_FragColor=vec4(rgb,1.);
}`

export function makeFinish(air:RidgeAir,art:T.Texture,grain:T.Texture,contact:T.Texture,clock:{value:number}) {
  const viewport=new T.Vector4(),cablePixel={value:0}
  const material=new T.ShaderMaterial({
    vertexShader,fragmentShader,side:T.DoubleSide,toneMapped:false,
    uniforms:{...air.u,rClock:clock,cablePixel,printSheet:{value:art},grain:{value:grain},contact:{value:contact}},
  })
  // The mirror, film and a scaled phone canvas all have different pixel sizes.
  material.onBeforeRender=renderer=>{
    cablePixel.value=1.06/Math.max(1,renderer.getCurrentViewport(viewport).w)
  }
  return material
}

// Each emitter writes a small stack of staggered, camera-facing puffs.
// The clock is the same one as the sky, so a paused replay is perfectly still.
export function plume(sources:Smoke[],air:RidgeAir,noise:T.Texture,clock:{value:number}) {
  const geometry=new T.BufferGeometry(),v:number[]=[],uv:number[]=[],params:number[]=[],index:number[]=[]
  for(const {p,size,drift} of sources) {
    for(let i=0;i<9;i++) {
      const j=v.length/3
      for(let k=0;k<4;k++){
        v.push(...p)
        uv.push(k===1||k===2?1:0,k>=2?1:0)
        params.push(size,drift,(i+.5)/9)
      }
      index.push(j,j+1,j+2,j,j+2,j+3)
    }
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(v,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setAttribute('style',new T.Float32BufferAttribute(params,3))
  geometry.setIndex(index)
  geometry.computeBoundingSphere()
  geometry.boundingSphere!.radius+=11
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,toneMapped:false,
    uniforms:{...air.u,rClock:clock,grain:{value:noise},fade:{value:1}},
    vertexShader:/* glsl */`
      attribute vec3 style;
      varying vec2 tc;
      varying vec3 source;
      varying float age,offset;
      uniform float rClock;
      void main(){
        age=fract(rClock*.196+style.z);
        offset=style.z*3.14;
        tc=uv*2.-1.;
        float a=age*style.x;
        vec3 center=position+vec3(style.y*a*(.17+1.24*age),a*2.7,.21*sin(offset*7.+age*4.)*a);
        source=center;
        vec4 p=modelViewMatrix*vec4(center,1.);
        p.xy+=tc*(.19+age*.91)*style.x;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:/* glsl */`
      uniform sampler2D grain;
      uniform float fade;
      ${airGLSL}
      varying vec2 tc;
      varying vec3 source;
      varying float age,offset;
      void main(){
        float l=texture2D(grain,tc*.29+offset+vec2(-.038*rClock,-.071*rClock)).r;
        float v=1.-smoothstep(.02,1.,dot(tc,tc)+.21-l*.44);
        vec3 steam=ridgeFog(rSky*1.06+rKey*.11+.08,source);
        gl_FragColor=vec4(steam,fade*.26*v*(1.-age)*smoothstep(0.,.14,age)*l);
      }`,
  })
  return new T.Mesh(geometry,material)
}
