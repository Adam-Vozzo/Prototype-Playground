import { garden } from './garden';
import type { SkinDef } from './types';

const shade = /* glsl */`
  // Light travels through a golden core, with layers of trapped gas at
  // different depths. Ray offsets separate the bubbles as the cube turns.
  vec3 dir=normalize(transpose(mat3(viewMatrix))*normalMatrix*normalize(vP+.0001));
  float depth=.26+.94*abs(dot(dir,V))+.15*noise3(vP*4.);
  depth*=1.-.58*vPull;
  vec3 beer=exp(-vec3(.47,2.31,10.)*depth);
  col=beer*(.74+.57*light)+vec3(.53,.19,.002)*rim;
  col+=vec3(.38,.14,.005)*pow(1.-light,2.);
  vec3 viewLocal=normalize(transpose(mat3(normalMatrix))*mat3(viewMatrix)*V);
  for(int i=0;i<3;i++){
    vec3 p=(vP-viewLocal*(.037+.067*float(i)))*6.;
    p.y-=uClock*.027;
    vec3 cell=floor(p);
    float seed=hash3(cell);
    vec3 jitter=vec3(hash3(cell+2.),hash3(cell+7.),hash3(cell+21.))-.5;
    vec3 q=fract(p)-.5-.42*jitter;
    float radius=.04+.125*pow(hash3(cell+3.),2.);
    float d=length(q-viewLocal*dot(q,viewLocal))/radius;
    float opacity=(1.-vPull)*(1.-smoothstep(.19,.38,abs(dot(q,viewLocal))))*smoothstep(.49,.73,seed);
    col*=1.-.34*opacity*(1.-smoothstep(.72,1.12,d));
    col+=vec3(1.,.69,.15)*opacity*(1.-smoothstep(.08,.32,abs(d-.88)))*(.46+q.y*2.);
  }
  // Curved light bands under the meniscus and a warm, dense lower edge.
  float band=abs(dot(N,V)-.59+.09*noise3(vP*6.));
  col*=.68+.40*light;
  col+=vec3(.56,.25,.026)*exp(-band*band*220.)*(1.-light);
  vec3 R=reflect(-V,N);
  float panel=(1.-smoothstep(.29,.37,abs(R.x)))*(1.-smoothstep(.31,.36,abs(R.z)))*max(R.y,0.);
  col=mix(col,vec3(1.,.91,.56),.61*pow(rim,3.));
  col+=vec3(1.,.91,.7)*(1.8*panel+.85*pow(max(dot(N,normalize(V+L)),0.),67.));
`;
export default {
  id:'honey',label:'Honey',order:90,
  create(ctx){
    Object.assign(ctx.feel,{mass:1.25,adhesion:.58,adhesionStretch:1.32,adhesionDwell:.47,
      restitution:.1,sink:.32,jellyFreq:9,jellyDamp:.57,stretch:.089,posDamp:.39,posFreq:3.4});
    return garden(ctx,'HONEY',shade,0xe58d13);
  },
} satisfies SkinDef;
