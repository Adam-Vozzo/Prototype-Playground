/** The dome: colour of the hour in every direction, one flat sun, a night full of ruled stars, cut-paper clouds. */
import { BackSide, Mesh, ShaderMaterial, SphereGeometry } from 'three';
import { AIR, COMMON } from './glsl';
import { U } from './materials';

export function createSky(): Mesh {
  const m = new ShaderMaterial({
    glslVersion: '300 es',
    uniforms: U,
    side: BackSide,
    depthWrite: false,
    depthTest: false,
    vertexShader: `out vec3 vD;uniform vec3 uCam;void main(){vD=position;gl_Position=projectionMatrix*viewMatrix*vec4(position*900.+uCam,1.);gl_Position.z=gl_Position.w*.99999;}`,
    fragmentShader: /* glsl */ `
in vec3 vD;out vec4 outColor;
uniform vec3 uSun;uniform float uSunOn;
${COMMON}${AIR}
/* A lens cloud: flat bottomed, hard edged, lit on the side the sun is. */
float lens(vec2 q,vec2 c,float w,float hh){q-=c;q.x=mod(q.x+PI,2.*PI)-PI;float t=clamp(1.-q.x*q.x/(w*w),0.,1.);float top=hh*t*sqrt(t);
  float y=q.y;float a=fwidth(y)*1.2+.0006;return smoothstep(-a-hh*.12*t,a-hh*.12*t,y)*smoothstep(a,-a,y-top)*step(abs(q.x),w);}
void main(){
  vec3 d=normalize(vD);
  vec3 c=skyCol(d,uHour);
  float h=clamp(uHour,.02,23.98);
  /* sun: a disc of paint with one thin ring round it */
  if(uDay<2.5){
    float ca=dot(d,uSun),ang=acos(clamp(ca,-1.,1.));
    float aa=fwidth(ang);
    float up=smoothstep(-.12,-.02,uSun.y);
    vec3 sc=pal(SUN,clamp(h,5.6,18.7));
    c+=sc*up*(exp(-ang*7.)*.16+exp(-ang*2.2)*.05);
    c=mix(c,sc*1.15+.12,(1.-smoothstep(.066-aa,.066+aa,ang))*up);
    c=mix(c,sc*.9+.1,(1.-smoothstep(.0022,.0022+aa,abs(ang-.105)))*up*.75);
  }
  /* cut-paper clouds, which only drift when the hour does */
  float day=smoothstep(4.6,6.2,h)*(1.-smoothstep(18.8,20.4,h));
  if(uDay<2.5&&d.y>.01&&day>0.){
    vec2 q=vec2(atan(d.x,-d.z)-uHour*.16,asin(d.y));
    float k=0.,lit=0.;
    for(int i=0;i<9;i++){float f=float(i);vec2 r=vec2(h12(vec2(f,3.+uDay)),h12(vec2(f,9.+uDay)));
      float w=.16+.36*h12(vec2(f,21.));float v=lens(q,vec2(f*.698+r.x*.6,.09+r.y*r.y*.42),w,.018+.05*r.x);
      if(v>0.){float s=lens(q-vec2(.05*sign(uSun.x),.012),vec2(f*.698+r.x*.6,.09+r.y*r.y*.42),w,.018+.05*r.x);k=max(k,v);lit=mix(lit,s,v);}}
    vec3 cl=mix(mix(pal(AMB,h),pal(HOR,h),.55),pal(SUN,h)*.46+.1,lit);
    c=mix(c,cl,k*day*.92*smoothstep(.01,.05,d.y));
  }
  /* stars sit where a ruler would put them, nearly */
  float night=(1.-smoothstep(4.2,5.4,h)*(1.-smoothstep(19.,20.6,h)));
  if(uDay<2.5&&night>0.&&(d.y>-.02||uDay>1.5)){
    vec3 r=d;float a=uHour*.2618;r.xy=mat2(cos(a),-sin(a),sin(a),cos(a))*r.xy;
    vec2 q=vec2(atan(r.x,r.z),asin(r.y))*vec2(28.,28.);
    q.x*=max(.25,cos(q.y/28.));
    vec2 i=floor(q),f=fract(q)-.5;
    float s=h12(i),b=pow(h12(i+17.),6.);
    vec2 o=(vec2(h12(i+5.),h12(i+11.))-.5)*.35*step(.6,s);
    float px=fwidth(q.y);float rr=.02+.055*b;
    float tw=1.-.25*(1.-uCalm)*sin(uTime*(1.+s*3.)+s*40.);
    c+=vec3(.86,.92,1.)*smoothstep(rr+px,rr-px*.2,length(f-o))*(.25+1.1*b)*step(.32,s)*tw*night;
    /* a few drawn lines between them */
    float l=step(.93,h12(i+31.))*(1.-smoothstep(px*.4,px*1.3,abs(f.y)))*step(.1,abs(f.x));
    c+=vec3(.5,.6,.9)*l*.16*night;
  }
  /* the moon: a cut disc, a little further gone each day */
  if(uDay<2.5&&uSun.y<.12){
    vec3 m=-uSun,rx=normalize(vec3(m.y,-m.x,0.)),ry=cross(m,rx);vec2 q=vec2(dot(d,ry),dot(d,rx));float front=step(0.,dot(d,m));
    float R=.115,on=smoothstep(.12,-.12,uSun.y);
    float px=fwidth(q.x)+fwidth(q.y);
    /* tomorrow it has come apart along the cut */
    float side=sign(q.x+.0001);if(uDay>1.5)q-=side*vec2(.022,.014);
    float disc=(1.-smoothstep(R-px,R,length(q)))*(uDay>1.5?step(0.,q.x*side):1.);
    float cut=uDay<.5?1.:smoothstep(-px,px,q.x);
    vec3 lit=mix(vec3(.93,.9,.8),vec3(.8,.82,.86),smoothstep(.4,.6,vnoise(q*34.+7.)));
    vec3 mc=mix(pal(MID,h)*1.5+.012,lit,cut);
    c=mix(c,mc,disc*front*on);
    c=mix(c,lit*.7,(1.-smoothstep(.0008,.0008+px,abs(length(q)-R*1.42)))*front*on*.5);
    c+=vec3(.3,.36,.6)*exp(-length(q)*7.)*.09*front*on;
  }
  outColor=vec4(encode(c),1.);
}`,
  });
  const mesh = new Mesh(new SphereGeometry(1, 48, 32), m);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return mesh;
}
