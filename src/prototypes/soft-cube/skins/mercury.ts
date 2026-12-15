import { opticalSkin } from './optics';
import type { SkinDef } from './types';

const shader = /* glsl */ `
vec3 shade(vec3 N, vec3 V) {
  vec3 R = reflect(-V,N);
  vec3 metal = studio(R)*vec3(.83,.94,1.12);
  // The narrow dark transition between the two reflected softboxes.
  float horizon = 1.-smoothstep(.01,.085,abs(R.y+.14));
  // Reflected bounce from the floor softens the dark front opening.
  metal += vec3(.26,.30,.37)*smoothstep(.34,.99,R.z)*(.48+.52*R.y);
  metal += vec3(.42,.48,.56)*exp(-18.*sq(R.y-.45))*max(R.z,0.);
  metal *= 1.-.63*horizon;
  metal += vec3(.95,.91,.87)*smoothstep(.72,.86,-R.y);
  float grazing = pow(1.-clamp(dot(N,V),0.,1.),4.);
  return mix(metal,vec3(.90,.96,1.1),grazing*.72);
}`;

export default {
  id:'mercury', label:'Mercury', order:60,
  create(ctx) {
    Object.assign(ctx.feel,{mass:1.5,restitution:.59,wallFriction:.12,stretch:.065,squash:1.55,
      maxStrain:.46,jellyFreq:18,jellyDamp:.2,sink:.18});
    return opticalSkin(ctx,'MERCURY',0x9daaba,shader);
  },
} satisfies SkinDef;
