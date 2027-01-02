import * as T from 'three';
import {headLight} from '../../road.ts';
import {airGLSL,type RidgeAir} from '../air.ts';
import type {Shape} from './shape.ts';

const varying=/* glsl */`
varying vec2 vUv;
varying vec3 vWorld,vLit;
varying vec2 vDetail;
varying vec3 vKey;
#ifdef DISTANT
  varying vec3 vStem;
#endif
`;

const vertex=/* glsl */`
${airGLSL}
${varying}
uniform float reach,wind,mirror;
attribute vec4 part;
attribute vec4 root,shape,info;
mat2 turn(float a){
  float s=sin(a),c=cos(a);
  return mat2(c,s,-s,c);
}
vec2 tile(vec2 p,float id){
  return .25*(p+vec2(mod(id,4.),3.-floor(.25*id)));
}
void main(){
  vKey=vec3(0.);
  vec3 P=root.xyz;
  float h=root.w;
  vec3 eye=ridgeEye()-P;
  float dist=length(eye.xz);
  vec3 ray=-eye/max(.01,length(eye));
  float seed=info.x;
  float rotation=seed*137.6;
  float through=max(0.,dot(ray,rSun));
  through*=through;
  float gust=sin(dot(P.xz,vec2(.33,.153))-rClock*1.52)+.4*sin(dot(P.xz,vec2(.66,-.47))-rClock*2.19);
  float fine=sin(rotation+rClock*3.56);
  float wet=1.-rWet*.11;

#ifdef VERGE
  float tip=position.y;
  float silver=step(14.5,shape.y);
  float grass=step(13.5,shape.y);
  float young=1.-step(8.,shape.y);
  // The taller understorey is still visible behind the fine grasses.
  // Stagger its last few metres so whole rows never recede together.
  float limit=reach*(.81+.19*seed)*(1.+.42*(1.-grass)+.78*young);
  float fade=1.-smoothstep(limit*.62,limit,dist);
  if(shape.y==9.){
    // Turn the fan sideways and hang it from the pruned cedar. The
    // middle pair of vertices bends down before the tip turns back up.
    float v=uv.x-.51;
    float mid=4.*tip*(1.-tip);
    float sway=wind*.028*tip*(gust+.21*fine);
    vec2 twig=vec2(tip*shape.x,v*h*.46+mid*.115);
    P.xz+=turn(rotation+part.x*(1.88+1.36*info.y))*twig+vec2(sway,.36*sway);
    P.y+=v*h+tip*(.21*info.y-.16)-mid*.14+sway;
    vec3 needles=vec3(.071,.138,.081)*part.y*wet;
    vLit=needles*rSky*(.45+.39*tip);
    vKey=needles*rKey*(.19+.77*shape.z)*(.4+.37*through);
    vDetail=vec2(fade,-1.);
    vUv=tile(vec2(tip,uv.x),9.);
    vWorld=P;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(P,1.);
    return;
  }
  vec2 offset=turn(rotation)*position.xz*shape.x;
  float sway=(gust*.089+fine*.024)*tip*tip*h*wind*mix(.19,1.,grass);
  P.xz+=offset+vec2(sway,.48*sway);
  P.y+=h*(tip*(.46+.54*fade)*(1.-.077*part.x)-.107)-.037;
  P.y+=dot(offset,info.zw)*(.86-.75*tip);
  vec3 leaf=mix(vec3(.142,.223,.077),vec3(.284,.303,.121),grass);
  leaf=mix(leaf,vec3(.087,.159,.087),young);
  leaf=mix(leaf,vec3(.448,.347,.166),silver*.74);
  leaf*=mix(vec3(.71,.89,1.04),vec3(1.31,1.08,.86),info.y);
  float side=.4+.45*through+.17*tip;
  vec3 pigment=leaf*part.y*(.23+.83*tip)*wet*(1.-.23*shape.w);
  vLit=pigment*rSky*(.43+.64*tip);
  vKey=pigment*rKey*(.14+.9*shape.z)*side*(.37+.63*tip);
  vDetail=vec2(fade,silver*(.29+shape.z*(.33+.38*through)));
  vUv=tile(uv,shape.y);
#else
  float b=step(.5,info.y);
  float age=max(0.,-info.y);
  float warm=max(info.y-1.,0.);
  float radius=shape.x;
  float bottom=shape.y;
  float level=position.y;
  float y=bottom+max(0.,level)*(h-bottom)+min(0.,level)*bottom;
  float near=(1.-mirror)*(1.-smoothstep(reach*.58,reach,dist));
  float girth=min(.458,h*mix(.0124+.0052*age,.016,b)*(.81+.38*fract(seed*17.57)));
  float joint=part.z;
  vec2 lean=shape.zw*smoothstep(-.1,.72,joint);
  // Follow the wood at the root of each spray.
  // This keeps the fork attached as the parent trunk bows over the road.
  vec2 crook=vec2(sin(3.6*joint+rotation),cos(4.1*joint+rotation));
  lean+=crook*(.09+.18*b)*smoothstep(-1.,.1,joint)*near;
  float sun=info.z,foot=info.w;
  vec3 wood=mix(vec3(.174,.108,.073),vec3(.137,.119,.093),age)*mix(.69,1.14,fract(seed*23.67));
  vec2 dir=eye.xz/max(.01,dist);
  vec2 across=vec2(-dir.y,dir.x);

#ifdef TRUNK
  if(near<.001){
    gl_Position=vec4(2.,2.,2.,1.);
    return;
  }
  vec2 local=turn(rotation+.36*level)*position.xz;
  float lengthScale=1.;
  if(part.x>.5){
    lengthScale=mix(.48,1.35,fract(seed*6.+part.w*.31))*(1.-b*.44);
    lengthScale*=smoothstep(.16,.57,near);
  }
  P.xz+=local*girth*lengthScale*smoothstep(.0,.25,near)+lean;
  P.y+=min(y,bottom+(h-bottom)*.74);
  vec2 n=normalize(local);
  float side=dot(n,rSun.xz);
  float light=mix(foot,sun,smoothstep(-.68,.52,level));
  float ao=.31+.69*smoothstep(-.28,1.91,y);
  vLit=wood*rSky*(.49+.19*n.x)*ao*wet*part.y;
  vKey=wood*rKey*max(0.,side+.12)*(.47+1.52*light)*ao*part.y;
  vUv=vec2(uv.x*2.+seed,y*.176+seed*13.);
  vDetail=vec2(side,y);
#else
  vec2 local;
  float value=part.y;
  float tileId=part.x;
  vec2 st=uv;
  float fade=1.;
  #ifdef DISTANT
    float stem=1.-part.x;
    float width=mix(radius*(1.-.46*near),girth*(1.18-.52*uv.y)*(1.-.43*near),stem);
    local=across*position.x*width;
    tileId=4.*b+floor(seed*4.);
    if(fract(seed*37.18)>.5)st.x=1.-st.x;
    fade=mix(1.,-1.,stem);
    if(stem>.5&&near>.99){
      gl_Position=vec4(2.,2.,2.,1.);
      return;
    }
  #else
    float jitter=sin(rotation+part.w*1.878);
    float bloom=smoothstep(.03+.14*abs(jitter),.76+.21*abs(jitter),near);
    float spread=(.98+.075*jitter)*(.43+.57*bloom);
    if(part.x<0.)spread*=smoothstep(0.,.17,bloom);
    local=turn(rotation+.243*jitter)*position.xz*radius*spread;
    if(part.w>100.){
      local*=min(1.,1.72/max(.01,length(local)))*(.58+.42*age);
    }
    float wave=(.038*gust+.014*fine)*wind*uv.x*step(0.,part.x);
    local+=vec2(wave,wave*.24);
    y+=wave*.39;
    fade=part.x<0.?-1.:sqrt(bloom);
    if(near<.03){
      gl_Position=vec4(2.,2.,2.,1.);
      return;
    }
    value*=.81+.31*fract(seed*95.719+part.w*.51);
  #endif
  P.xz+=local+lean;
  P.y+=y;
  float u=clamp(dot(local,rSun.xz)/max(radius,.1),-1.,1.);
  float angle=clamp(.38+.56*u+.3*level,.03,1.);
  float top=clamp(level,0.,1.);
  float key=(.076+sun*.86)*angle;
  vec3 green=mix(vec3(.075,.143,.101),vec3(.183,.253,.082),b);
  green*=mix(vec3(.71,.81,1.),vec3(1.21,1.11,.85),fract(seed*33.6));
  vec3 autumn=mix(vec3(.557,.294,.053),vec3(.491,.084,.025),smoothstep(.51,1.,warm));
  vec3 leaf=mix(green,autumn,smoothstep(.04,.68,warm));
  vec3 ambient=rSky*(.43+.74*top)*(.81+.19*sun);
  vec3 rim=rKey*through*through*(.11+.37*sun)*(.55+.7*b);
  vLit=leaf*(ambient+rim)*value*wet;
  vKey=leaf*rKey*key*value*wet;
  if(fade<0.){
    vLit=wood*(rSky*.51+rKey*(.038+foot*.17))*mix(.56,1.,uv.y)*value;
    vKey=wood*rKey*(.09+.61*foot)*(.47+.44*position.x)*value;
  }
  vDetail=vec2(fade,top);
  vUv=tile(st,tileId);
  #ifdef DISTANT
    // Lower the crown into the distant ridge before the plot leaves
    // the selection. Only the skyline shows through this much haze.
    P.y-=(h+2.)*smoothstep(1160.+seed*130.,1450.,dist);
    if(stem>.5){
      // Reconstruct the cylinder from the thin strip. The angular offset
      // lines up the grain with the full stem as it comes into view.
      float light=mix(foot,sun,smoothstep(-.68,.52,level));
      vLit=wood*rSky*wet;
      vKey=wood*rKey*(.47+1.52*light);
      vStem=vec3(dir,y);
      vDetail.y=position.x;
      vUv=vec2(seed+(atan(dir.y,dir.x)-rotation-.36*level)*.31831+.43*position.x,y*.176+seed*13.);
    }
  #endif
#endif
#endif
  vWorld=P;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(P,1.);
}
`;

const fragment=/* glsl */`
${airGLSL}
${headLight}
${varying}
uniform sampler2D atlas,rind;
uniform float samples,wind;
float shaft(){
  // Project an irregular canopy onto the shaft, boughs and verge along
  // the same shallow ray. Nearby highlights move with the gusts, never
  // with the screen or with the quantised distance selection.
  vec2 p=vWorld.zy+vWorld.x*vec2(.117,-.074);
  p+=wind*vec2(.068,-.023)*sin(.6*p.x+.23*p.y-1.43*rClock);
  float gaps=texture2D(rind,p/vec2(17.4,69.6)).b;
  #if defined(TRUNK) || defined(DISTANT)
    float fine=texture2D(rind,p.yx/vec2(-5.8,23.2)).b;
    gaps=.73*gaps+.27*fine;
  #endif
  return smoothstep(.53,.758,gaps);
}
vec3 surface(vec3 sky,vec3 key,float side,float height){
  vec3 bark=texture2D(rind,vUv).rgb;
  float moss=smoothstep(.36,.83,bark.b)*(1.-.74*smoothstep(.25,5.,height));
  vec3 rgb=sky+key*(.058+1.61*shaft());
  rgb*=mix(vec3(1.),vec3(.58,1.64,1.15),moss);
  return rgb*max(.07,bark.r*1.94+(bark.g-.5)*side*1.3);
}
void main(){
  vec3 rgb=vLit;
  float alpha=1.;
#ifdef TRUNK
  rgb=surface(vLit,vKey,vDetail.x,vDetail.y);
#else
  #ifdef DISTANT
    if(vDetail.x<0.){
      float x=vDetail.y;
      vec2 n=vStem.xy*sqrt(max(0.,1.-x*x))+vec2(-vStem.y,vStem.x)*x;
      float side=dot(n,rSun.xz);
      float ao=.31+.69*smoothstep(-.28,1.91,vStem.z);
      rgb=surface(vLit*(.49+.19*n.x),vKey*max(0.,side+.12),side,vStem.z)*ao;
    }else rgb+=vKey*.76;
  #else
    rgb+=vKey*(.21+1.56*shaft());
  #endif
  if(vDetail.x>=0.){
    // At grazing angles a single pixel may span several branches. Stop
    // the mip filter from reading a neighbouring species in the atlas.
    vec2 a=dFdx(vUv),b=dFdy(vUv);
    float scale=min(1.,.009*inversesqrt(max(1e-9,max(dot(a,a),dot(b,b)))));
    vec4 mask=textureGrad(atlas,vUv,a*scale,b*scale);
    float coverage=mask.a*clamp(vDetail.x*1.44,0.,1.);
    #ifdef VERGE
      float cut=.145;
    #else
      float cut=.396;
    #endif
    float edge=max(.042,cut-.21*samples);
    if(coverage<edge)discard;
    alpha=mix(1.,smoothstep(edge,cut+.2,coverage),samples);
    vec3 pigment=mask.rgb/max(mask.a,.072);
    float value=max(.12,pigment.r*1.67);
    rgb*=value*mix(vec3(.76,.93,1.19),vec3(1.27,1.12,.72),pigment.b);
    #ifdef VERGE
      if(vDetail.y<0.)rgb=mix(rgb,vec3(.112,.075,.047)*rSky*.71,pigment.g);
      vec3 silk=vec3(.52,.46,.37)*(rSky*.78+rKey*.32);
      rgb=mix(rgb,silk*value*clamp(.29+vDetail.y,0.,1.2),clamp(pigment.g*step(.01,vDetail.y),0.,1.));
    #else
      rgb=mix(rgb,vec3(.096,.061,.042)*rSky*.54,pigment.g*.98);
    #endif
  }
#endif
  if(rEstuary>.5){
    // Keep the canopy in silhouette. Only bark and verge low enough to
    // intercept the car's beams pick up the warm, moving strip of light.
    rgb*=vec3(.32,.35,.39)+beam(vWorld)*vec3(9.,7.7,5.4);
  }
  gl_FragColor=vec4(ridgeFog(rgb,vWorld),alpha);
}
`;

export function materials(air:RidgeAir,atlas:T.Texture,rind:T.Texture){
  const common={...air.u,wind:{value:1},atlas:{value:atlas},rind:{value:rind},samples:{value:0},mirror:{value:0}};
  const reach={value:64},edge={value:79};
  const all=new Map<string,T.ShaderMaterial>();
  let main:T.Camera;
  function material(kind:Shape){
    const pass=kind==='maple'||kind==='cedar'?'spray':kind;
    let mat=all.get(pass);
    if(!mat){
      mat=new T.ShaderMaterial({
        name:'Nami · '+pass,
        defines:{[pass.toUpperCase()]:1},
        uniforms:{...common,reach:kind==='verge'?edge:reach},
        vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide,toneMapped:false,
        alphaToCoverage:kind!=='trunk'
      });
      mat.onBeforeRender=(_renderer,_scene,camera,geometry)=>{
        const rear=camera!==main;
        const g=geometry as T.InstancedBufferGeometry;
        g.instanceCount=rear?g.userData.rearCount:g.userData.mainCount;
        common.mirror.value=rear?1:0;
      };
      all.set(pass,mat);
    }
    return mat;
  }
  return {material,reach,edge,wind:common.wind,samples:common.samples,
    setCamera(camera:T.Camera){main=camera;},dispose:()=>all.forEach(m=>m.dispose())};
}

