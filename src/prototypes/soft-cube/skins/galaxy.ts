import { supernova } from './supernova';
import { radiance } from './radiance';
import type { SkinDef } from './types';

export default {
  id:'galaxy', label:'Galaxy', order:130,
  create(ctx) {
    const core = radiance(ctx,{
      tint:0x5449ac, emission:[.15,.095,.4],
      feel:{mass:1.19,restitution:.54,stretch:.032,squash:.45,rotDamp:.19,wallFriction:.92},
      surface:`displacement=.122*ripple-.16*power*exp(-d*d*2.);`,
      deform:`
        // Tidal torsion: one end is drawn toward the breach, the far end lags.
        vec3 axis=normalize(mix(vec3(0.,1.,0.),localHit,power)+vec3(.0001));
        float orbit=length(vPos.xz);
        float angle=.42*vPos.y+.42*(orbit-.82)+.14*sin(2.7*vPos.y+t);
        p.xz*=1.+.13*cos(2.*atan(vPos.z,vPos.x+.0001)+t*.62)*smoothstep(.76,1.26,orbit);
        angle+=power*sin(age*10.)*(1.7*dot(axis,vPos)+.6);
        p=p*cos(angle)+cross(axis,p)*sin(angle)+axis*dot(axis,p)*(1.-cos(angle));
        p*=1.-.27*power;
        p+=localHit*.19*power*exp(-d*d*.5);
      `,
      field:`
        vec3 q=p-ray*dot(ray,p);
        // The spiral follows the impact with a short, decaying tidal offset.
        q-=localHit*power*.38*sin(age*8.);
        vec2 uv=turn(-.65+.28*sin(t*.24)+ray.x*.4)*vec2(dot(q,U),dot(q,W));
        vec2 sky=uv;
        uv.y*=1.62+.48*abs(ray.y);
        float r=length(uv);
        float theta=atan(uv.y,uv.x+.0001)+3.4*log(.18+r)-.27*t-.8*power;
        vec2 spiral=r*vec2(cos(theta),sin(theta));
        float dust=grain(spiral*9.)*.68+grain(spiral*24.)*.32;
        float lane=.5+.5*cos(2.*theta+3.*dust);
        float disk=exp(-r*1.85)*(.15+lane*lane*1.6)*dust;
        col=vec3(.003,.005,.023)+mix(vec3(.12,.11,.83),vec3(1.3,.16,.57),dust)*disk*2.;
        col+=vec3(2.6,1.14,.55)*spot(r,49.)+vec3(3.,2.,1.5)*spot(r,360.);
        for(int i=0;i<3;i++){
          vec2 st=turn(-t*(.09+.06*float(i))-.5*power)*(sky+ray.xy*float(i)*.48)*(6.+float(i)*6.)+32.*float(i);
          vec2 id=floor(st);
          float h=hash21(id);
          float d=length(fract(st)-(.15+.7*vec2(h,hash21(id+13.))));
          float b=1.-smoothstep(.012,.065+.52*fwidth(st.x),d);
          col+=mix(vec3(.42,.61,1.),vec3(1.,.69,.35),h)*b*step(.81,h)*(1.+disk*5.);
        }
        // The spiral is pulled out through a torn shell. A violet-hot rim
        // follows the opening as it expands, then closes over returning stars.
        float surge=smoothstep(.17,.68,power);
        float rough=grain(p.xy*7.+p.z*3.)+.45*grain(p.yz*18.+p.x*9.);
        float tear=dist+.35*(rough-.7)-surge*(1.04+.38*sin(age*6.));
        if(surge>.01 && tear<0.) discard;
        col+=surge*vec3(3.4,.65,1.4)*spot(tear,235.);
        col+=surge*vec3(.26,.16,1.7)*spot(tear-.21,145.);
        col+=power*vec3(.52,.035,.81)*spot(r-.24-age*1.65,190.);
        col+=wave*vec3(.25,.51,1.)+vec3(1.6,.74,.36)*power*spot(dist,12.);
      `,
    });
    return supernova(ctx,core);
  },
} satisfies SkinDef;
