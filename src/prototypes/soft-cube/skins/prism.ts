import { opticalSkin } from './optics';
import type { SkinDef } from './types';

// Trace to the far plane separately for three wavelengths. Bevels subdivide
// the return reflection into facets like a step-cut gem.
const shader = /* glsl */ `
float transmit(vec3 I,vec3 n,float eta) {
  vec3 ray = refract(I,n,eta);
  vec3 s = mix(vec3(-1.),vec3(1.),step(vec3(0.),ray));
  vec3 t = (.45-s*localP)/max(abs(ray),vec3(.0001));
  float depth = min(t.x,min(t.y,t.z));
  vec3 q = localP+ray*depth;
  vec3 a = abs(q);
  float edge = max(min(a.x,a.y),min(max(a.x,a.y),a.z));
  vec3 plane = step(a.yzx,a)*step(a.zxy,a);
  vec3 face = plane*s;
  vec3 bevel = sign(q)*floor(5.*max(a-.19,vec3(0.))+.5);
  // Split the broad central reflection into four triangular pavilion cuts.
  vec3 offAxis = q*(1.-plane);
  vec3 cut = step(abs(offAxis.yzx),abs(offAxis))*step(abs(offAxis.zxy),abs(offAxis));
  vec3 facet = normalize(face+bevel*.86+.32*cut*sign(offAxis));
  vec3 bounce = reflect(ray,facet);
  float band = abs(dot(bounce,vec3(.57,.81,-.12)));
  float value = .10+.6*band+1.45*smoothstep(.88,.97,band);
  value *= .3+.7*smoothstep(.01,.16,abs(edge-.285));
  return value*exp(-depth*.74);
}
vec3 shade(vec3 N,vec3 V) {
  vec3 I = normalize(localP-cameraLocal);
  vec3 g = cross(dFdx(localP),dFdy(localP));
  vec3 n = dot(g,g)>1.e-16 ? normalize(g) : normalize(localP);
  g = cross(dFdx(worldP),dFdy(worldP));
  vec3 face = dot(g,g)>1.e-16 ? normalize(g) : N;
  vec3 rgb = vec3(transmit(I,n,.71),transmit(I,n,.66),transmit(I,n,.61));
  vec3 light = studio(reflect(-V,normalize(mix(face,N,.24))));
  vec3 col = rgb*vec3(.68,1.02,1.49)+vec3(.035,.012,.11);
  for(int i=0;i<3;i++) {
    vec3 d=localP-strikes[i].xyz;
    vec3 bands=abs(dot(d,vec3(.6,-.74,.31))+.07*sin(7.*strikes[i].w)+vec3(-.04,0.,.04));
    col += strengths[i]*exp(-40.*bands)*2.1;
  }
  return col+light*(.22+.68*pow(1.-clamp(dot(face,V),0.,1.),3.));
}`;

export default {
  id:'prism',label:'Prism',order:70,
  create(ctx){
    Object.assign(ctx.feel,{mass:1.18,restitution:.76,jellyFreq:34,jellyDamp:.72,stretch:.004,
      squash:.08,maxStrain:.024,wallFriction:.28,rotDamp:.22});
    return opticalSkin(ctx,'PRISM',0x8c93e8,shader);
  },
} satisfies SkinDef;
