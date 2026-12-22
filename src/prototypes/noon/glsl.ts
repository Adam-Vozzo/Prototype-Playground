/** Shader code every material shares: palette, bend, sun, shadows, lamps, air. */
import { ROLE_GLSL } from './palette';
import { SUN_GLSL } from './time';

export const COMMON = /* glsl */ `
#ifndef PI
#define PI 3.14159265
#endif
${ROLE_GLSL}
uniform vec3 uCam;
uniform float uTime,uHour,uDay,uCurl,uSea,uFar,uCalm,uShift;
uniform sampler2D uPal;
${SUN_GLSL}
vec3 pal(float role,float h){return texture(uPal,vec2(h/24.,(role+.5)/ROLE_N)).rgb;}
/* What time it is at x. Once the day is whole, the clock moves as well (uShift). */
float hourAt(float x){return uShift>0.?mod(x*.01+uShift,24.):clamp(x*.01,.02,23.98);}
float h12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h12(i),h12(i+vec2(1,0)),f.x),mix(h12(i+vec2(0,1)),h12(i+vec2(1,1)),f.x),f.y);}
/* The world bends along x: down like a small planet, or up into a ring tomorrow. */
vec3 bend(vec3 p){
  if(abs(uCurl)<1e-7)return p;
  float R=1./uCurl,a=(p.x-uCam.x)*uCurl,r=R+p.y;
  vec3 q=vec3(uCam.x+r*sin(a),r*cos(a)-R,p.z);
  if(uCurl>0.){float dz=p.z-uCam.z;q.y-=dz*dz*uCurl*.5;}
  return q;
}
`;

export const AIR = /* glsl */ `
uniform float uSeam;
/* Sky colour along a direction. East of you it is later, west it is earlier. */
vec3 skyCol(vec3 d,float hour){
  float e=d.y,h=hour+d.x*1.25*(1.-abs(e));
  if(uDay<2.5&&uShift<=0.)h=clamp(h,.02,23.98);
  vec3 o=pal(HOR,h);
  vec3 c=mix(o,pal(MID,h),smoothstep(-.01,.24,e));
  c=mix(c,pal(ZEN,h),smoothstep(.14,.8,e));
  return e<0.?mix(o,pal(NAD,h),smoothstep(0.,-.42,e)):c;
}
vec3 encode(vec3 c){
  if(uDay>2.5)c*=1.5; /* the day after is nearly all light */
  c=mix(c,1.-exp(-(c-.72)/.55)*.28,step(.72,c));
  c=mix(12.92*c,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));
  /* a breath of grain, so big flat colours feel like paint and never band */
  float g=h12(gl_FragCoord.xy+fract(uTime*7.)*61.*(1.-uCalm));
  return c+(g-.5)*.018;
}
/* Distance, water and midnight, in that order. P is unbent, B is bent. */
vec3 air(vec3 c,vec3 P,vec3 B){
  vec3 v=B-uCam;float d=length(v);v/=d;
  if(P.y<uSea-.02){
    float up=max(uCam.y-uSea,.3),down=uSea-P.y,path=length(P-uCam)*down/(down+up);
    vec3 deep=pal(DEEP,hourAt(P.x));
    c=mix(c*vec3(.72,.95,.92),deep,1.-exp(-path*.075));
  }
  /* dawn mist, pooled in the low ground */
  if(uDay>.5&&uDay<1.5){float mh=hourAt(P.x);float ms=smoothstep(3.6,4.9,mh)*(1.-smoothstep(6.4,8.2,mh));
    if(ms>0.){float low=smoothstep(7.,-3.,P.y);c=mix(c,skyCol(normalize(vec3(v.x,.02,v.z)),uHour)*.96,(1.-exp(-d*.011))*low*ms*.85);}}
  float f=1.-exp(-pow(d/uFar,1.6));
  c=mix(c,skyCol(normalize(vec3(v.x,max(v.y,-.04)*.6+.0,v.z)),uHour),f);
  if(uSeam>.0){
    float m=1.-smoothstep(12.,150.,min(P.x,2400.-P.x));
    c=mix(c,vec3(.0016,.002,.0042)+pal(HOR,.0)*.12,m*smoothstep(8.,46.,d)*uSeam);
  }
  return c;
}
`;

export const LIGHT = /* glsl */ `
uniform highp sampler2DShadow uShNear,uShFar;
uniform mat4 uShMNear,uShMFar;
uniform vec3 uSun;uniform float uSunOn,uShPx;
uniform vec4 uLamp[4];uniform vec3 uLampC[4];
uniform vec4 uCap[10];
uniform vec4 uWave;
float shadowTap(highp sampler2DShadow s,vec3 p,float r){
  float a=6.2831*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  float n=0.;
  for(int i=0;i<6;i++){float k=(float(i)+.5)/6.,q=sqrt(k)*r,t=a+float(i)*2.39996;
    n+=texture(s,vec3(p.xy+q*vec2(cos(t),sin(t)),p.z));}
  return n/6.;
}
float sunShadow(vec3 P,vec3 N){
  if(uSunOn<.01)return 0.;
  vec3 q=P+N*.06+uSun*.03;
  vec3 a=(uShMNear*vec4(q,1.)).xyz;
  vec2 e=abs(a.xy-.5);float w=smoothstep(.44,.49,max(e.x,e.y));
  float s=1.;
  if(w<1.)s=shadowTap(uShNear,a,uShPx*1.6);
  if(w>0.){
    vec3 b=(uShMFar*vec4(P+N*(.3+.9*(1.-max(dot(N,uSun),0.))),1.)).xyz;vec2 g=abs(b.xy-.5);
    float o=smoothstep(.42,.495,max(g.x,g.y));
    float far=(o<1.&&b.z<1.)?mix(shadowTap(uShFar,b,uShPx*1.3),1.,o):1.;
    s=mix(s,far,w);
  }
  return s;
}
/* Your outline, as a radius at each height: skirt, shoulders, neck, head. */
float youR(float y){
  float q=(y-2.)/.242,hd=q*q<1.?.185*sqrt(1.-q*q):0.;
  return y>1.82?hd:max(hd,y<1.6?mix(.4,.23,smoothstep(0.,1.25,y)):mix(.23,.07,smoothstep(1.58,1.74,y)));
}
/* A lamp's light, with real shadows from upright capsules (cap 0 is you, and has a head). */
float lampShadow(vec3 P,vec3 L){
  vec3 d=L-P;float s=1.;
  for(int i=0;i<10;i++){
    vec4 c=uCap[i];if(c.w<=0.)continue;
    float r=fract(c.w)*10.,hgt=floor(c.w)*.1;
    /* closest approach of the ray P->L and the upright segment */
    vec3 A=c.xyz+vec3(0.,i==0?0.:r,0.);float H=i==0?2.24:max(hgt-2.*r,.01);
    vec3 w=P-A;float dd=dot(d,d),dy=d.y,dw=dot(d,w);
    float den=dd-dy*dy;float t=den>1e-5?clamp((dy*w.y-dw)/den,0.,1.):0.;
    float y=clamp(w.y+t*dy,0.,H);t=clamp((dy*y-dw)/dd,0.,1.);
    if(t<.02)continue;
    if(i==0)r=youR(y);
    float g=length(w+d*t-vec3(0.,y,0.));
    float soft=.03+.10*(1.-t);
    s*=smoothstep(r-soft*.5,r+soft,g);
  }
  return s;
}
vec3 light(vec3 alb,vec3 P,vec3 N){
  float h=hourAt(P.x);if(uDay>2.5)h=12.;
  vec3 S=uDay>2.5?uSun:sunDirAt(h);
  float nl=max(dot(N,S),0.);nl=nl/(nl+.16)*1.16;
  float sh=nl>0.?sunShadow(P,N):0.;
  vec3 amb=mix(pal(BNC,h),pal(AMB,h),N.y*.5+.5);
  /* shade takes the sky's colour more than the thing's own, so shadows stay blue, never brown */
  vec3 own=mix(alb,vec3(dot(alb,vec3(.3,.58,.12)))*1.05,.5);
  vec3 c=own*amb*.66+alb*pal(SUN,h)*nl*sh*.56;
  /* the moon stands opposite the sun, and only ever shapes things */
  if(uDay<2.5){vec3 moon=-S;c+=own*vec3(.34,.42,.72)*max(dot(N,moon),0.)*smoothstep(.02,.4,moon.y)*(1.-uSunOn)*.34;}
  for(int i=0;i<4;i++){
    vec4 l=uLamp[i];if(l.w<=0.)continue;
    vec3 d=l.xyz-P;float q=length(d);if(q>l.w)continue;
    float f=1.-q/l.w;f*=f/(1.+q*q*.02);
    float n=max(dot(N,d/q),0.);n=n/(n+.2)*1.2;
    if(n>0.)c+=alb*uLampC[i]*f*n*lampShadow(P,l.xyz);
  }
  /* the ring that runs out over the land when a moment is found */
  if(uWave.w>0.){float r=distance(P.xz,uWave.xy);float k=smoothstep(14.,0.,abs(r-uWave.z));c+=alb*vec3(1.6,1.05,.42)*k*uWave.w+vec3(.5,.26,.05)*k*k*uWave.w;}
  return c;
}
`;
