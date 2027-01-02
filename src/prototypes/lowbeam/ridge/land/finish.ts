import * as T from 'three';
import {headLight} from '../../road.ts';
import {airGLSL,surveyGLSL,type RidgeAir} from '../air.ts';

export type TreeShade={map:T.DataTexture;glsl:string};

const vertexShader=surveyGLSL+/* glsl */`
attribute vec4 detail;
varying vec3 landP;
varying vec3 landN;
varying vec4 landData;
void main(){
  landP=position;
  // Ease small loose rock back into the bed before the patch leaves view.
  if(detail.w>.01&&detail.w<.75){
    float reach=detail.w<.25?82.:detail.w<.5?238.:670.;
    float sink=detail.w<.25?.87:detail.w<.5?4.8:21.;
    landP.y-=sink*smoothstep(.7*reach,reach-2.,length(position-ridgeEye()));
  }
  landN=normal;
  landData=detail;
  gl_Position=projectionMatrix*(modelViewMatrix*vec4(landP,1.));
}
`;

const fragment=/* glsl */`
uniform sampler2D stoneMap,earthMap,coverMap;
uniform float landQuality;
varying vec3 landP;
varying vec3 landN;
varying vec4 landData;

void main(){
  vec3 p=landP;
  vec3 eye=ridgeEye()-p;
  float d=length(eye);
  vec3 V=eye/max(.001,d);
  vec3 face=normalize(cross(dFdx(p),dFdy(p)));
  float exposed=step(.01,landData.w);
  float coastal=step(.75,landData.w);
  vec3 N=normalize(mix(landN,face,mix(.16,.41,exposed)));
  float up=clamp(N.y,0.,1.);
  vec2 plan=p.xz+p.y*vec2(.36,-.72);
  vec4 wide=texture2D(coverMap,plan/243.);
  vec4 local=texture2D(coverMap,(p.xz+p.y*vec2(-.63,.26))/39.);
  float gravel=(1.-exposed)*(1.-smoothstep(.128,.25,landData.x+(local.x-.5)*.046));
  float slope=1.-smoothstep(.45,.83,up+.32*(local.g-.5)+.21*(wide.r-.5));
  float stone=max(exposed,slope*(1.-gravel));
  float burial=exposed*(1.-coastal*.74);
  float access=max(.4,landData.g*mix(1.,.45+.55*landData.r,burial));
  float canopy=forestOcclusion(p.xz);
  float sky=1.-.56*canopy;
  float blur=stone*.064*smoothstep(35.,158.,d);
  float opening=landData.b*.5-.12+blur*(local.g-.5);
  float direct=smoothstep(opening-.027-blur,opening+.043+blur,rSun.y)*(1.-.92*canopy);
  float rain=rWet*clamp(.54+.84*local.r+.46*(wide.r-.5),.18,1.);
  float close=1.-smoothstep(64.,194.,d);
  float fine=1.-smoothstep(26.,98.,d);
  float hard=.52,chip=.5,soil=.48,litter=.5;
  vec3 bump=vec3(0.);
  if(close>0.&&landQuality>.5){
    // Orthogonal projections carry the same joints across an overhang,
    // the talus and the upright cliff. Convert all three bump directions
    // back to the same world frame before mixing them.
    vec3 q=p*vec3(.157,.185,.157);
    q.y+=dot(q.xz,vec2(.183,-.094));
    vec3 axis=N*N;
    axis*=axis;
    axis/=max(.01,dot(axis,vec3(1.)));
    vec4 X=texture2D(stoneMap,q.zy);
    vec4 Y=texture2D(stoneMap,q.xz);
    vec4 Z=texture2D(stoneMap,q.xy);
    vec4 rock=X*axis.x+Y*axis.y+Z*axis.z;
    hard=mix(hard,rock.b,.85*close);
    chip=mix(chip,rock.a,close);
    vec3 cleavage=vec3(0.,X.g-.5,X.r-.5)*axis.x+
      vec3(Y.r-.5,0.,Y.g-.5)*axis.y+vec3(Z.r-.5,Z.g-.5,0.)*axis.z;
    bump=cleavage*close*stone;
    if(fine>0.){
      vec4 turf=texture2D(earthMap,p.xz*.345);
      vec4 pores=texture2D(earthMap,p.zy*.81)*axis.x+
        texture2D(earthMap,p.xz*.81)*axis.y+texture2D(earthMap,p.xy*.81)*axis.z;
      soil=mix(soil,turf.b,fine);
      litter=mix(litter,turf.a,fine);
      hard+=(pores.b-.48)*.39*fine;
      chip+=(pores.a-.5)*.51*fine;
      bump+=vec3(turf.r-.5,0.,turf.g-.5)*fine*(1.-stone);
      bump+=vec3(pores.r-.5,0.,pores.g-.5)*.26*fine;
    }
  }
  float fissure=smoothstep(.09,.49,hard);
  float grass=clamp(wide.r*1.35+local.r*.49+local.g*.51-.64+.39*(litter-.5),0.,1.);
  float sunward=smoothstep(276.,343.,p.y)*smoothstep(.59,.89,up);
  vec3 sward=mix(vec3(.039,.069,.037),vec3(.161,.194,.071),grass);
  sward=mix(sward,vec3(.274,.228,.101),sunward*grass*.63);
  sward*=.29+soil*1.01+.53*local.a;
  vec3 dirt=mix(vec3(.062,.044,.036),vec3(.24,.213,.181),litter)*(.21+soil*1.66);
  float bare=smoothstep(.47,.71,local.g+.32*(litter-.5)+.25*(1.-up));
  vec3 pasture=mix(sward,dirt,max(gravel,bare*.68));
  // The same tilted beds continue across the rock bodies and the parent
  // slope. Broad washes survive at a distance, narrow slots fade with scale.
  vec2 scarp=vec2(dot(p.xz,vec2(.72,.85))-.11*p.y,p.y*.267+.19*p.x);
  vec4 streak=texture2D(coverMap,scarp*.013+.011*local.r);
  float beds=.29*p.y+dot(p.xz,vec2(.067,-.033))+.33*local.r+.58*wide.b+.54*streak.r;
  float seam=abs(fract(beds)-.5);
  float cleft=(1.-smoothstep(.012,.072,seam))*(1.-smoothstep(.018,.16,fwidth(beds)));
  cleft*=smoothstep(.41,.75,streak.g)*(.5+.5*fine);
  float wash=local.g*.4+chip*.49+.44*(wide.b-.5)+.51*(streak.r-.43);
  vec3 oxide=mix(vec3(.065,.081,.102),vec3(.265,.202,.145),smoothstep(.29,.82,wash));
  vec3 basalt=oxide*(.36+hard*1.28)*(.66+.34*fissure);
  basalt*=mix(.98,.87+fract(landData.w*4.)*.47,exposed)*(1.-cleft*(.18+.25*local.b));
  basalt*=.68+.65*streak.g;
  // A damp, interrupted green rim colonises rock ledges, with exposed
  // mineral faces on the overhangs. Salt and splash darken the waterline.
  float root=burial*(1.-smoothstep(.12,.77,landData.r));
  float mulch=up*.56+local.r*.42+chip*.4+.11*canopy+.19*root+.42*(streak.g-.5);
  float moss=smoothstep(.62,.92,mulch+.13*(1.-fissure))*smoothstep(1.5,10.,p.y);
  // Moss inherits the rock projections. The ground's horizontal grass map
  // would stretch into long vertical lines on the face of a boulder.
  vec3 green=mix(vec3(.029,.064,.033),vec3(.118,.176,.071),clamp(.31*wide.r+.77*chip,0.,1.));
  basalt=mix(basalt,green*(.23+1.28*hard+.28*streak.g),moss*(.77+.18*up));
  basalt*=1.-.33*root;
  vec3 base=mix(pasture,basalt,stone);
  base*=mix(1.,.37+.63*smoothstep(.119,.18,landData.r),1.-exposed);
  base*=.81+.28*wide.g+.17*local.b;
  base*=mix(.58,1.,smoothstep(.7,4.5,p.y+local.b*1.5));
  base*=1.-rain*(.29+.09*stone);
  N=normalize(N+(bump-N*dot(bump,N))*(.68+.44*stone));
  float front=max(dot(N,V),0.);
  float grazing=pow(1.-clamp(front,0.,1.),4.);
  float light=max(dot(N,rSun),0.);
  float ambient=(.59+.36*up)*access*sky;
  vec3 colour=base*(rSky*ambient+rKey*(direct*light));
  vec3 spec=reflect(-V,N);
  float glint=pow(max(0.,dot(spec,rSun)),mix(22.,68.,rain));
  float water=rain*(stone*.62+gravel*.38+.16)*(.36+.64*fissure)*(1.-moss*stone*.78);
  colour+=rSky*(.014+.14*grazing)*water*ambient*smoothstep(-.19,.72,spec.y);
  colour+=rKey*direct*light*glint*(.019+.16*water);
  if(rEstuary>.5){
    // The headlight cutoff follows the rack, grade and the actual high
    // beam distance. Preserve the shape of wet rock outside the pool.
    vec3 L=lampPos-p;
    float incidence=clamp(dot(L,N)*inversesqrt(max(.001,dot(L,L))),0.,1.);
    colour=colour*.36+base*beam(p)*(.16+.63*incidence)*access;
  }
  gl_FragColor=vec4(ridgeFog(colour,p),1.);
}
`;

export function finish(air:RidgeAir,maps:{stone:Uint8Array;earth:Uint8Array;cover:Uint8Array;size:number},shade?:TreeShade){
  function atlas(name:string,data:Uint8Array){
    const map=new T.DataTexture(data,maps.size,maps.size,T.RGBAFormat);
    map.name=name;
    map.wrapS=map.wrapT=T.RepeatWrapping;
    map.minFilter=T.LinearMipmapLinearFilter;
    map.magFilter=T.LinearFilter;map.generateMipmaps=true;
    map.anisotropy=data===maps.earth?4:2;
    map.needsUpdate=true;
    return map;
  }
  const stoneMap=atlas('Nami / lava joints',maps.stone);
  const earthMap=atlas('Nami / turf',maps.earth);
  const coverMap=atlas('Nami / drainage',maps.cover);
  const quality={value:1};
  const material=new T.ShaderMaterial({
    name:'Nami / coastal ridge',
    uniforms:{...air.u,stoneMap:{value:stoneMap},earthMap:{value:earthMap},coverMap:{value:coverMap},
      landQuality:quality,forestMap:{value:shade?.map??null}},
    vertexShader,fragmentShader:airGLSL+headLight+(shade?.glsl??'float forestOcclusion(vec2 p){return 0.;}')+fragment,
    toneMapped:false,
  });
  return {material,quality,dispose(){
    stoneMap.dispose();earthMap.dispose();coverMap.dispose();material.dispose();
  }};
}
