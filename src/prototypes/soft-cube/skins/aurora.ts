import { storm } from './storm';
import { radiance } from './radiance';
import type { SkinDef } from './types';

export default {
  id:'aurora', label:'Aurora', order:140,
  create(ctx) {
    return storm(ctx,radiance(ctx, {
      tint:0x17ccb6, emission:[.02,.49,.33],
      feel:{mass:.58, restitution:.34, posDamp:.55, jellyFreq:9, jellyDamp:.3, stretch:.095, squash:1.7,sink:.12},
      surface:`
        displacement=.12*ripple+.022*sin(4.*vPos.x+2.*vPos.z+t*1.3)*cos(3.5*vPos.y-t);
      `,
      deform:`
        p.y+=.074*sin(5.*vPos.x+2.*vPos.z+t)*(.6+.4*vPos.y);
        float twist=.22*sin(3.*vPos.y+t*.73)+.46*power*sin(vPos.y*5.+age*8.)+.37*ripple;
        p.xz=mat2(cos(twist),sin(twist),-sin(twist),cos(twist))*p.xz;
      `,
      field:`
        col=mix(vec3(.006,.008,.068),vec3(.006,.11,.15),.5+.5*p.y);
        for(int i=0;i<4;i++){
          if(i==3 && tier==0) break;
          float l=float(i);
          // Sample both sides of the volume. Sampling only the near face
          // makes the whole curtain disappear when viewed from a pole.
          vec3 q=p-ray*dot(p,ray)+ray*(-.49+l*.33);
          q=mix(q,p,.22);
          float x=q.x+.52*q.z+.13*sin(3.*q.z+t*.52)+t*.11+l*2.8;
          float y=q.y+.33-l*.22-.29*sin(x*3.2+t*.36)-.16*sin(x*7.-t*.5)+wave*.32;
          float filaments=grain(vec2(x*51.,l+t*.3));
          float beam=(.2+1.05*filaments)*(.38+grain(vec2(x*5.,t*.3)));
          float curtain=smoothstep(-.09,.04,y)*exp(-max(y,0.)*3.15);
          vec3 hue=mix(vec3(.015,1.12,.49),vec3(.56,.045,1.67),smoothstep(.005,.42,y));
          hue=mix(hue,vec3(.68,.21,1.45),min(.82,wave*1.9));
          col+=hue*beam*curtain+vec3(.035,.43,.45)*spot(y,680.);
        }
        col+=vec3(.21,1.1,.75)*(wave+power*spot(dist,8.));
        col+=vec3(.02,.3,.18)*rim;
      `,
    }),false);
  },
} satisfies SkinDef;
