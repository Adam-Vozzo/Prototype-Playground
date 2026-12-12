import { garden } from './garden';
import type { SkinDef } from './types';

const shade = /* glsl */`
  float drift=noise3(vP*6.+noise3(vP*15.)*.55);
  vec3 blue=vec3(.075,.19,.39), white=vec3(1.23,1.34,1.5);
  col=mix(blue,white,light*light*.85+.16);
  col*=.61+.43*drift+.29*grain;
  col+=vec3(.24,.33,.42)*rim*rim;
  col=mix(col,blue,.6*vPress);
  vec3 flake=floor(vP*66.);
  float glint=hash3(flake);
  float core=length(fract(vP*66.)-.5);
  float sparkle=smoothstep(.96,.995,glint)*pow(.5+.5*sin(dot(V,flake)*2.+glint*47.),6.);
  col+=vec3(1.4,1.65,2.1)*sparkle*(1.-smoothstep(.19,.64,core));
`;
export default {
  id:'snow',label:'Snow',order:100,
  create(ctx){
    Object.assign(ctx.feel,{mass:.68,restitution:.16,sink:.14,jellyFreq:19,jellyDamp:.82,
      wallFriction:.28,squash:.47,stretch:.021,posDamp:.49});
    return garden(ctx,'SNOW',shade,0xc6dff4);
  },
} satisfies SkinDef;
