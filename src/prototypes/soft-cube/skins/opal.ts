import { opticalSkin } from './optics';
import type { SkinDef } from './types';

// Diffracting domains at different depths shift in parallax under a
// porcelain-like clear coat. A strike excites an expanding bloom of fire.
const shader = /* glsl */ `
vec3 fire(vec3 p,vec3 eye,float energy) {
  // Thin, disordered microcrystals embedded in the cloudy matrix. A
  // domain diffracts a narrow band that moves as the viewer changes angle.
  vec3 q = p*vec3(8.,14.,6.) + .92*sin(p.zxy*23. + 1.7*sin(p.yzx*13.));
  q += .31*sin(p.yzx*52.+q.zxy);
  vec3 cell = floor(q);
  vec3 h = fract(cell*vec3(.1031,.103,.0973));
  h += dot(h,h.yzx+33.33);
  vec3 seed = fract((h.xxy+h.yzz)*h.zyx);
  vec3 offset = abs(fract(q)-.5);
  float rim = length(offset*vec3(.85,.95,.75));
  float flake = 1.-smoothstep(.12,.53,rim);
  float tilt = dot(seed-.5,eye);
  float domainField = sin(8.*p.x+1.5*sin(p.z*7.))+sin(9.*p.y-6.*p.z);
  float coverage = smoothstep(-1.65,.96,domainField+.65*seed.z+energy*.55);
  vec3 spectral = .5+.5*cos(vec3(.4,2.6,4.7)+tilt*5.+2.1*domainField+energy*4.);
  return coverage*spectral*spectral*(.16+flake*(.2+seed.y));
}
vec3 shade(vec3 N,vec3 V) {
  vec3 D = normalize(localP-cameraLocal);
  float facing = clamp(dot(N,V),0.,1.);
  float energy = 0., chip=0.;
  for(int i=0;i<3;i++) {
    float r = length(localP-strikes[i].xyz);
    vec3 d=localP-strikes[i].xyz;
    float seam=dot(d,vec3(.72,-.53,.31))+.023*sin(26.*d.y+16.*d.z);
    float pressure=strengths[i]*exp(-1.75*r*r);
    float offshoot=abs(seam-.39*d.z+.31*d.y-.04);
    float fault=min(abs(seam),offshoot*1.35);
    float travel=smoothstep(.0,.12,strikes[i].w*4.-r);
    chip+=pressure*travel*(1.-smoothstep(.004,.028,fault));
    energy+=pressure*exp(-8.*fault)*(.5+sin(strikes[i].w*6.+r*4.));
  }
  vec3 under = vec3(.12,.15,.21);
  if (opticalTier>0) under = fire(localP+D*.145,D,energy);
  vec3 nearLayer = fire(localP+D*.035,-D,energy);
  vec3 milk = mix(vec3(.135,.16,.32),vec3(.98,.9,.81),smoothstep(-.72,1.,N.y));
  vec3 col = milk*(.43+.4*facing)+(.32*under+.55*nearLayer)*(.68+2.2*max(0.,energy));
  col=mix(col,vec3(.98,.91,.77),smoothstep(.035,.21,chip));
  col=mix(col,vec3(.076,.043,.055),smoothstep(.19,.31,chip));
  col += vec3(.05,.12,.17)*(1.-facing);
  vec3 R = reflect(-V,N);
  return col + studio(R)*(.17+.58*pow(1.-facing,3.))+
    1.4*pow(max(0.,dot(R,normalize(vec3(-.2,.8,.5)))),110.);
}`;

export default {
  id:'opal',label:'Opal',order:80,
  create(ctx){
    Object.assign(ctx.feel,{mass:1.28,restitution:.26,wallFriction:.76,rotDamp:.6,posDamp:.48,
      jellyFreq:23,jellyDamp:.57,maxStrain:.085,stretch:.012,squash:.22});
    return opticalSkin(ctx,'OPAL',0xeac7c6,shader);
  },
} satisfies SkinDef;
