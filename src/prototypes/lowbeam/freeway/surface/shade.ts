import * as T from 'three';
import { frameCount } from './atlas.ts';
import { lowBeamShader } from './low-beams.ts';
import { tailLights } from './tail.ts';
import { smooth } from '../../route.ts';
import { nightGLSL } from '../view.ts';
import { filtering,roadBeam,roadFragment,roadVertex,slabShader } from './paint.ts';
import { lampHeight, overhang, tubeHeight, tubeOverhang, tubePitch, type Field } from './plan.ts';

const address=/* glsl */`
attribute vec4 stamp;
uniform sampler2D frames;
ivec2 locate(float row){
  int i=int(row);
  return ivec2((i%${frameCount})*8,i/${frameCount});
}
vec4 load(ivec2 at,int n){return texelFetch(frames,at+ivec2(n,0),0);}
`;

const vary=/* glsl */`
varying vec3 P;
varying vec2 fitting;
varying vec4 localData,coat;
varying vec3 light,above;
varying float district;
varying vec4 tube;
`;
const vertexShader=vary+address+/* glsl */`
attribute vec4 ink;
attribute float anchor;
void main(){
  bool sweep=stamp.x!=stamp.y;
  float z=sweep?0.:stamp.w*position.z;
  ivec2 pos=locate(sweep&&position.z>.5?stamp.y:stamp.x);
  vec4 base=load(pos,0), r=load(pos,1), u=load(pos,2);
  float side=stamp.z*anchor;
  float x=stamp.z*position.x+side*(r.w-(side<0.?min(u.w,0.):0.));
  P=base.xyz+r.xyz*x+u.xyz*position.y+z*cross(u.xyz,r.xyz);
  localData=vec4(x,position.y,base.w+z,max(u.w,0.));
  // The local coordinate follows the gutter as a service bay widens.
  // Swept rails count supports, even on non-uniform pours.
  fitting=vec2(position.x,sweep?float(pos.x/8):-1.);
  coat=ink;
  vec4 key=load(pos,stamp.z<0.?3:4);
  light=key.rgb;district=key.a;
  vec4 highLight=load(pos,stamp.z<0.?5:6);
  above=highLight.rgb;
  tube=vec4(cross(u.xyz,r.xyz),highLight.a);
  if(ink.w==5.) coat.rgb*=load(pos,7).rgb;
  gl_Position=projectionMatrix*(modelViewMatrix*vec4(P,1.));
}
`;

const fragmentShader=vary+nightGLSL+roadBeam+filtering+lowBeamShader+slabShader+/* glsl */`
uniform sampler2D grain;
uniform float wet;
void main(){
  float x=localData.x,y=localData.y,s=localData.z,inside=localData.w;
  float mat=coat.a;
  vec3 eye=cameraPosition-P;
  float dist=length(eye);
  vec3 view=eye/max(.001,dist);
  vec3 n=normalize(cross(dFdx(P),dFdy(P)));
  float side=1.-U(dot(n,view));
  float up=U(.58+.39*n.y-.24*n.z);
  vec2 metre=vec2(s,y+x*.17);
  vec2 px=clamp(fwidth(metre)*.62,.0007,.9);
  vec2 dp=clamp(fwidth(fitting)*.6,.0006,.75);
  vec3 dust=texture2D(grain,metre*vec2(.118,.104)).rgb;
  vec3 drip=texture2D(grain,metre*vec2(.465,.024)).rgb;
  if(mat>8.5){
    vec2 q=vec2(x,s);
    gl_FragColor=vec4(freewayFog(slabFinish(q,max(fwidth(q)*.64,.001),dust.r),P),1.);
    return;
  }
  vec3 pigment=coat.rgb;
  vec3 head=deckBeam(P)*smoothstep(-.24,0.,y);
  if(litCars>0 && dist<120. && y<1.5 && y>-.07){
    vec3 unused;
    head+=passingLight(P,0.,0.,0.,unused)*.61*smoothstep(-.07,.08,y)*(1.-smoothstep(88.,120.,dist));
  }
  vec3 ambient=mix(vec3(.038,.055,.096),vec3(.017,.019,.031),inside);
  float height=smoothstep(.6,4.6,y);
  vec3 key=mix(light,above,height);
  vec3 bounce=vec3(0.);
  float rough=.79+(dust.r-.5)*.28+dust.g*.29;
  float shine=.066;
  float joint=strip(cell(s,5.98),.016,px.x);
  if(mat<.5){
    float wetLine=exp(-7.3*abs(y-.206));
    float dirt=smoothstep(.48,.85,drip.g)*(.25+.67*wetLine);
    // Small runnels under a post, round shutter ties in the casting.
    float tie=strip(length(vec2(cell(s-1.38,3.),y-.411)),.031,max(px.x,px.y));
    float stain=strip(cell(fitting.y,1.)+.056*(dust.g-.5),.041,dp.y+.037);
    stain*=step(0.,fitting.y)*(.36+.86*drip.b);
    float lip=strip(y-.213,.007+.018*dust.g,px.y+.017)*(.29+drip.g);
    float underRail=strip(y-.637,.046,.086);
    rough*=clamp(1.-.39*joint-.52*tie-.19*wetLine-.59*dirt-.16*lip
                  -.32*underRail-.28*stain*strip(y-.515,.153,.16),.29,1.);
    rough*=.65+.35*smoothstep(.0,.48,y);
    if(y<0.) key*=.12;
  }else if(mat<1.5){
    // Break up the reflection at a rolled edge. Upper zinc faces see
    // the lamp row, the lower returns see the dark deck.
    float crown=smoothstep(.31,.97,n.y);
    float run=step(0.,fitting.y)*(strip(y-.734,.005,px.y)+strip(y-.846,.005,px.y));
    rough=(.66+.25*dust.g+.13*drip.r)*(.75+.56*up);
    rough*=1.-.19*joint;
    shine=.21+.19*up;
    bounce+=key*(.018+.098*wet)*(.72+.48*dust.g)*(.91*crown+.43*run);
  }else if(mat<2.5){
    // Tiles vary slightly by batch. Keep the grout integrated when a
    // whole tile falls inside a single pixel at the vanishing point.
    vec2 q=vec2(s,y-.11), grid=vec2(.47,.236);
    float vertical=strip(cell(q.x,grid.x),.0043,px.x);
    float horizontal=strip(cell(q.y,grid.y),.0036,px.y);
    float grout=max(vertical,horizontal);
    float detail=1.-smoothstep(.075,.27,px.x);
    float piece=fract(29.81*fract(dot(floor(q/grid),vec2(.5267,.1211))));
    float film=smoothstep(.38,.83,drip.g)*(.28+.72*(1.-smoothstep(.87,2.54,y)));
    float shoulder=strip(y-1.18,.12,.28)+strip(y-3.93,.13,.28);
    rough*=.92+.156*piece*detail-.56*grout-.39*film-.17*joint-.19*shoulder;
    vec3 band=district>1.5?vec3(.052,.33,.19):district>.5?vec3(.82,.233,.053):vec3(.034,.392,.424);
    float stripe=district>1.5 ? strip(y-1.658,.165,px.y)+strip(y-2.047,.096,px.y)
                              : strip(y-1.997,.351,px.y)+strip(y-2.533,.056,px.y);
    pigment=mix(pigment,band,U(stripe));
    bounce+=band*exp(-abs(y-2.)*2.25)*(.048+.14*key);
    // Glazed wall tile mirrors a softened, broken image of the nearest
    // light row. Intersect that plane 1.582 m inboard of the tile.
    float span=1.582/max(.085,dot(view,n));
    vec3 ray=reflect(-view,n)*span;
    float phase=tube.w+dot(ray,tube.xyz)/${tubePitch};
    float glint=strip(cell(phase,1.),.139,.066+span*.011)
               *strip(y+ray.y-${tubeHeight},.47,.487+span*.091);
    float glaze=glint*(1.-.92*grout)*(.38+.72*dust.r-.21*film)*(1.-smoothstep(9.,18.,span));
    bounce+=glaze*above*(.025+.068*wet);
    shine=.337;
    rough*=.71+.29*smoothstep(1.11,1.67,y);
    rough*=1.-.44*strip(y-3.838,.086,.215);
  }else if(mat<3.5){
    float louvre=strip(cell(s,.142),.023,px.x);
    rough*=.62+.73*louvre;
    shine=.16;
  }else if(mat<4.5){
    float orange=step(0.,x);
    float dye=step(.8,pigment.g);
    pigment=mix(pigment,vec3(1.,.205,.062),orange*(1.-dye)*step(y,.9));
    bounce=pigment*(.72+1.94*head.r+.43*light);
    shine=.36;
  }else if(mat<5.5){
    gl_FragColor=vec4(freewayFog(pigment*(y>7.?11.7:5.3),P),1.);
    return;
  }else if(mat<6.5){
    float h=strip(cell(y+abs(x)*.97,.438),.113,px.y);
    pigment=mix(vec3(.021,.018,.014),pigment,h);
    bounce+=pigment*(.23+1.17*head);
    shine=.24;
  }else if(mat<7.5){
    float along=cell(s-4.5,9.),across=fitting.x+.136;
    float rim=strip(along,.545,px.x)*strip(across,.106,dp.x);
    float well=strip(along,.498,px.x)*strip(across,.081,dp.x);
    float bars=strip(cell(along,.071),.013,px.x);
    float rib=strip(across,.007,dp.x);
    float strap=strip(abs(along)-.517,.012,px.x);
    float iron=well*max(bars,rib)+rim*strap;
    rough*=.53+.21*rim-.69*well+.57*iron;
    shine=.098+.21*iron-.081*well;
  }else shine=.26;

  float vertical=smoothstep(4.42,6.27,y);
  key*=1.-inside*.83*vertical;
  key*=1.-.82*smoothstep(1.41,7.2,y)*(1.-inside);
  vec3 lightSum=ambient*up+key*(.31+.33*up)+head*.94;
  vec3 rgb=pigment*max(.085,rough)*max(vec3(.003),lightSum)+bounce;
  vec3 reflection=reflect(-view,n);
  vec3 sky=ambient*(.29+.99*max(0.,reflection.y));
  float fresnel=side*side;
  rgb+=shine*(.18+.84*wet)*(.15+.87*fresnel)*(sky+key*(.13+.17*drip.g));
  gl_FragColor=vec4(freewayFog(rgb,P),1.);
}
`;

const netFragment=vary+nightGLSL+roadBeam+filtering+/* glsl */`
void main(){
  vec2 uv=vec2(localData.z,localData.y);
  vec2 q=vec2(uv.x+uv.y,uv.x-uv.y)*9.75;
  vec2 px=max(fwidth(q)*.57,.001);
  float coverage=max(strip(cell(q.x,1.),.038,px.x),strip(cell(q.y,1.),.038,px.y));
  float avg=smoothstep(.33,.98,max(px.x,px.y));
  float alpha=mix(coverage*.87,.091,avg);
  alpha*=1.-smoothstep(155.,306.,distance(cameraPosition,P));
  vec3 rgb=coat.rgb*(light*.54+vec3(.083,.116,.163)+deckBeam(P)*.62);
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
    frames:{value:null as T.Texture|null},grain:{value:grain},wet:{value:0},detail:{value:1},
    lampPos:{value:new T.Vector3()},lampDir:{value:new T.Vector3()},lampSide:{value:new T.Vector3()},high:{value:0},
    stored:{value:[new T.Vector4(),new T.Vector4()]},storedDir:{value:[new T.Vector3(),new T.Vector3()]},
    body:{value:new T.Vector4()},origin:{value:new T.Vector3()},
    sources:{value:sources},tints:{value:tints},count:{value:0},
  };
  const common={uniforms,toneMapped:false};
  const asphalt=new T.ShaderMaterial({...common,vertexShader:roadVertex,fragmentShader:roadFragment});
  const metal=new T.ShaderMaterial({...common,vertexShader,fragmentShader,side:T.DoubleSide});
  const wire=new T.ShaderMaterial({...common,vertexShader,fragmentShader:netFragment,side:T.DoubleSide,
    transparent:true,depthWrite:false,forceSinglePass:true});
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
    uniforms.frames.value=null;
  }};
}
export type Finishes=ReturnType<typeof createFinishes>;
