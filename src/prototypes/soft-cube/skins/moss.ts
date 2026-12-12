import { garden } from './garden';
import type { SkinDef } from './types';

const shade = /* glsl */`
  float tuft=noise3(vP*9.+noise3(vP*20.)*.59);
  float fine=noise3(vP*45.);
  float growth=clamp(tuft*.72+fine*.33+grain*.22-.12,.0,1.);
  vec3 root=vec3(.014,.042,.012);
  vec3 tip=mix(vec3(.05,.20,.024),vec3(.45,.56,.088),smoothstep(.45,.9,tuft));
  col=mix(root,tip,growth*growth)*(light*1.49+.21);
  col+=vec3(.6,.89,.14)*pow(rim,3.)*(.09+.49*fine);
  col*=.68+.72*grain;
  col=mix(col,root,.57*vPress);
  col+=vec3(.74,1.,.21)*smoothstep(.78,.96,grain)*smoothstep(.5,.8,fine);
`;
export default {
  id:'moss',label:'Moss',order:110,
  create(ctx){
    Object.assign(ctx.feel,{mass:.86,restitution:.34,sink:.18,jellyFreq:14,jellyDamp:.52,
      wallFriction:.91,stretch:.032,rotDamp:.58});
    return garden(ctx,'MOSS',shade,0x74a239);
  },
} satisfies SkinDef;
