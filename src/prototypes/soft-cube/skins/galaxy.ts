import { radiance } from './radiance';
import type { SkinDef } from './types';

export default {
  id:'galaxy', label:'Galaxy', order:130,
  create(ctx) {
    return radiance(ctx,{
      tint:0x5449ac, emission:[.15,.095,.4], lifetime:1.38,
      feel:{mass:1.6,restitution:.26,stretch:.013,squash:.18,rotDamp:.19,wallFriction:.92},
      surface:`displacement=.012*ripple;`,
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
        col+=wave*vec3(.25,.51,1.)+vec3(1.6,.74,.36)*power*spot(dist,12.);
      `,
      echo:`
        // Continuation of the two tidal arms, with flecks trailing in orbit.
        vec2 q=turn(2.*life)*p;
        float radius=.14+.71*sqrt(life);
        float phase=a+life*3.8+3.4*log(.09+d);
        float arm=spot(sin(phase),9.);
        float taper=1.-smoothstep(radius*.68,radius,d);
        energy=taper*(.12+arm*(.3+grain(q*25.)));
        energy+=.77*spot(d,75.)+.9*spot(d-radius*.8,300.)*smoothstep(.59,.89,grain(q*19.));
      `,
    });
  },
} satisfies SkinDef;
