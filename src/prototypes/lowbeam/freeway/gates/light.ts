import * as T from 'three';
import { headLight } from '../../road.ts';
import { nightGLSL } from '../view.ts';
import type { Link } from '../layout/index.ts';

const vary=/* glsl */`
varying vec3 P,local,offset;
varying vec2 st;
varying vec4 finish;
`;

export const vertexShader=vary+/* glsl */`
attribute vec4 ink;
uniform vec2 nameOffset,texel;
void main(){
  local=position;
  offset=mat3(modelMatrix)*position;
  P=offset+modelMatrix[3].xyz;
  st=vec2(0.,1.)+uv*texel;
  if(ink.a==-3.) st+=nameOffset;
  finish=ink;
  gl_Position=projectionMatrix*(modelViewMatrix*vec4(position,1.));
}
`;

export const fragmentShader=vary+headLight+nightGLSL+/* glsl */`
uniform sampler2D grain,sheet;
uniform float wet,sprint,reach;
uniform vec3 pole,power;
void main(){
  // Keep the translation out of the derivatives. The smallest fixing is
  // centimetres across even on the far side of the 14 km port.
  vec3 n=normalize(cross(dFdx(offset),dFdy(offset)));
  vec3 eye=cameraPosition-P;
  float d=length(eye);
  eye/=max(.001,d);
  vec3 refl=reflect(-eye,n);
  float edge=1.-clamp(dot(n,eye),0.,1.);
  vec2 coord=local.xy+local.z*vec2(.63,.22);
  vec3 grit=texture2D(grain,coord*vec2(.63,.22)).rgb;
  vec3 lamp=pole-P;
  float d2=dot(lamp,lamp);
  lamp*=inversesqrt(.001+d2);
  vec3 key=power/(9.+d2);
  vec3 head=beam(P);
  float v=finish.w;
  vec3 rgb;
  if(v<0.){
    vec3 dye=texture2D(sheet,st).rgb;
    float energy;
    if(v< -4.5) energy=.57;
    else if(v< -3.5) energy=.32+.22*abs(n.y)+.61*max(.0,dot(n,lamp));
    else if(v< -2.5) energy=.84;
    else if(v< -1.5){
      // The LED matrix resolves into a smooth field before its points
      // alias against the windscreen.
      vec2 cell=st*vec2(256.,190.);
      vec2 stepSize=fwidth(cell);
      float dots=1.-smoothstep(.31,.98,max(stepSize.x,stepSize.y));
      energy=1.28*(1.+dots*(.31-.69*smoothstep(.24,.5,length(fract(cell)-.5))));
    }else energy=mix(.88,.68,sprint);
    rgb=dye*(energy+head*.48+.17*key)*(.94+.12*grit.r);
    rgb+=vec3(.032,.057,.095)*wet*edge*edge;
  }else if(v>1.1){
    rgb=finish.rgb*v;
  }else{
    float ax=abs(local.x);
    vec3 lamps=mix(vec3(.47,.34,1.),vec3(1.,.39,.088),sprint);
    vec3 p=vec3(ax,local.yz);
    vec3 leg=p-vec3(5.612,clamp(p.y,1.84,5.25),.514);
    vec3 tube=p-vec3(clamp(ax,1.4,3.77),6.03,.136);
    vec3 label=p-vec3(clamp(ax,.55,4.14),6.97,.84);
    vec3 bounce=lamps*.028/(.086+dot(leg,leg));
    bounce+=mix(vec3(1.,.76,.45),vec3(.43,.8,1.),sprint)*.142/(.31+dot(tube,tube));
    bounce+=mix(vec3(.124,.91,.64),vec3(1.,.38,.087),sprint)*.103/(.34+dot(label,label));
    vec3 ambient=vec3(.091,.126,.19)*(.79+.37*n.y-.135*n.z);
    vec3 sheen=vec3(.05,.077,.13)*(.36+max(0.,refl.y));
    float highlight=pow(max(.0,dot(lamp,refl)),18.+wet*22.);
    float exposure=1.-.38*exp(-abs(local.y-.74)*2.47);
    vec3 lux=ambient+head*.81+key*(.17+.81*max(.0,dot(n,lamp)))+bounce;
    rgb=finish.rgb*lux*exposure*(.81+.19*grit.g+.21*grit.r);
    rgb+=(sheen+key*(.18+highlight*1.36))*(.14+wet*.62)*(.13+.87*edge*edge)*(.69+.55*grit.b);
  }
  float vanish=smoothstep(reach-109.,reach-12.,d);
  rgb=mix(freewayFog(rgb,P),vec3(.008568,.014444,.024158),vanish);
  gl_FragColor=vec4(rgb,1.);
}
`;

// A depth-tested patch of incident light. It follows the deck, writes no
// depth and carries no transverse racing line. The wet-road pass already
// sees the lit signs, so only the downward-facing fittings need a pool.
export function spillGeometry(link:Link,s:number,sprint:boolean) {
  const points:number[]=[],uv:number[]=[],indices:number[]=[];
  const z=s+(sprint?-.205:.498);
  const {p:origin,r,u,f}=link.frame(s);
  const p=new T.Vector3();
  for (let i=0;i<=14;i++) {
    const dz=2*i-14;
    for (const k of [-1,1]) {
      const x=k*(link.half(z+dz)-.23);
      link.at(z+dz,x,.012,p).sub(origin);
      points.push(p.dot(r),p.dot(u),-p.dot(f));uv.push(x,dz);
    }
    const j=i*2;
    if (i) indices.push(j-2,j-1,j,j,j-1,j+1);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(indices);
  return g;
}

const lightVary=/* glsl */`
varying vec2 road;
varying vec3 P,toEye;
`;
export const spillVertex=lightVary+/* glsl */`
void main(){
  P=(modelMatrix*vec4(position,1.)).xyz;
  toEye=(vec4(cameraPosition-P,0.)*modelMatrix).xyz;
  road=uv;
  gl_Position=projectionMatrix*(modelViewMatrix*vec4(position,1.));
}
`;
export const spillFragment=lightVary+/* glsl */`
uniform sampler2D grain;
uniform float wet,sprint,detail;
uniform vec3 car,lampDir,lampSide;
uniform vec2 body;
float glint(vec3 ray,float x,vec2 grit){
  vec3 lamp=vec3(x-road.x,mix(5.88,6.1,sprint),road.y);
  float inv=inversesqrt(dot(lamp,lamp));
  vec3 l=lamp*inv;
  vec2 miss=vec2((l.z*ray.x-l.x*ray.z)/(.034+.59*inv),(l.y-ray.y)/.235)+grit;
  float gloss=smoothstep(.49,.86,dot(l,ray))/(1.+dot(miss,miss));
  return gloss*gloss;
}
void main(){
  float dist=length(toEye);
  float ax=abs(road.x),s=road.y;
  vec3 fine=texture2D(grain,road*vec2(.42,.31)).rgb;
  float lane=mix(2.4,3.652,sprint);
  vec2 ds=vec2((ax-lane)*.49,s*.315);
  float falloff=1./(1.+dot(ds,ds));
  vec3 tint=mix(vec3(1.,.71,.385),vec3(.39,.8,1.),sprint);
  vec3 rgb=tint*.091*falloff*falloff*(.8+.46*fine.g-.36*wet);
  if(detail>.5&&wet>.02){
    // Compare the reflected eye ray with a finite-width light strip.
    // Spray breaks up the image without moving it with the car.
    vec3 ray=toEye*vec3(-1.,1.,-1.)/max(.001,dist);
    vec2 grit=(fine.rb-.5)*vec2(.98,1.26);
    // Either strip can reflect across the centreline from the far lane.
    float gloss=glint(ray,lane,grit)+glint(ray,-lane,grit);
    float split=clamp(.42+3.53*(fine.r-.45)+1.26*(fine.b-.48),.03,1.6);
    rgb+=tint*.24*wet*split*gloss;
  }
  vec2 q=abs(vec2(dot(P-car,lampSide),dot(P-car,lampDir)))-body;
  float under=smoothstep(-.12,.56,max(q.x,q.y));
  float fade=(1.-smoothstep(3.97,4.56,ax))*(1.-smoothstep(10.,14.,abs(s)));
  gl_FragColor=vec4(rgb*under*fade*(1.-smoothstep(53.,81.,dist)),1.);
}
`;
