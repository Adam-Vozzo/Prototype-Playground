import { storm } from './storm';
import { radiance } from './radiance';
import type { SkinDef } from './types';

export default {
  id:'plasma', label:'Plasma', order:120,
  create(ctx) {
    return storm(ctx,radiance(ctx, {
      tint:0x9443ec, emission:[.43,.06,.9], sustain:true,
      feel:{mass:.72, restitution:.84, jellyFreq:24, stretch:.045, squash:1.35, posFreq:3.2},
      surface:`displacement=.065*pow(abs(sin(8.*vPos.y+t*2.3)*cos(7.*vPos.z+5.*vPos.x-t)),5.)+.098*power*sin(vPos.y*23.+vPos.z*14.+t*13.)*exp(-1.2*d)+.004*sin(17.*vPos.y+t*5.)*cos(14.*vPos.x);`,
      // Project branching discharges in the plane perpendicular to each viewing ray.
      deform:`
        // Pull the charged vertex into a short-lived electrode.
        p+=localHit*power*.17*exp(-1.4*d*d);
        float twist=.34*power*sin(vPos.y*4.+age*8.)+.29*ripple;
        p.xz=mat2(cos(twist),sin(twist),-sin(twist),cos(twist))*p.xz;
      `,
      field:`
        vec3 q=p-ray*dot(p,ray);
        vec2 xy=vec2(dot(q,U),dot(q,W));
        float r=length(xy);
        col=vec3(.012,.002,.04)+vec3(.41,.013,.88)*spot(r,12.);
        float arc=0.;
        for(int i=0;i<8;i++){
          if(tier==0 && i>=5) break;
          float seed=float(i)*17.;
          float angle=float(i)*(tier==0 ? 1.25664 : .7854)+.34*sin(t*.9+seed);
          // Crossfade to the electrode; avoid wrapping through 2π on release.
          vec2 c=turn(angle)*xy;
          float arcGain=1.;
          if(i<2) {
            float target=-atan(dot(localHit,W),dot(localHit,U)+.0001)+float(i)*.16*sin(t*8.);
            float pull=smoothstep(.025,.26,power);
            if(pull>.5) c=turn(target)*xy;
            arcGain=abs(2.*pull-1.);
          }
          float x=c.x;
          float wobble=(grain(vec2(x*5.+seed,t*2.))-.5)*.38+
                       (grain(vec2(x*18.,t*4.+seed))-.5)*.14;
          if(i<2) wobble*=1.-smoothstep(.08,.36,power)*smoothstep(.6,1.,x);
          float s=c.y+wobble*smoothstep(0.,.4,x);
          float beam=spot(s,5000.)+.16*spot(s,190.);
          beam+=.42*spot(s+.32*(x-.57),11500.)*smoothstep(.51,.7,x);
          if(i<2) beam*=1.+2.1*power;
          arc+=arcGain*beam*smoothstep(.02,.22,x)*(.68+.32*sin(t*3.+seed))*(1.-smoothstep(1.,1.52,x));
        }
        col+=vec3(1.5,.31,3.5)*arc+vec3(.8,1.2,1.6)*arc*arc;
        col+=vec3(2.8,1.5,3.4)*spot(r,145.)+vec3(1.6,.24,2.6)*(wave+power*spot(dist,14.));
        col+=rim*vec3(.29,.08,.48);
        col+=vec3(1.8,.88,2.1)*power*spot(dist,8.);
      `,
    }),true);
  },
} satisfies SkinDef;
