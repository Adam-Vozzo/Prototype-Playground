/**
 * Night is a shadow too, and the longest there is. Once the hours move, the
 * open pits fill with it after sunset, up to the brim, and it holds. At sunrise
 * it drains away again.
 */
import { mat } from '../materials';
import { clock, smooth } from '../time';
import type { Builder, Pit } from '../types';

export function nightfall(b: Builder, pit: Pit, deep: number): (hour: number) => void {
  const k = b.kit(), y = b.y;
  if (pit.shape === 'circle') k.cyl('#0a0b26', pit.x, y - 0.12, pit.z, pit.r, 0.1, pit.r, 96);
  else k.box('#0a0b26', pit.x, y - 0.12, pit.z, pit.hw * 2, 0.1, pit.hd * 2);
  const lid = b.add(k, mat({
    // The same stars as above, only slower, and a ripple where you stand.
    after: `if(N.y>.5){vec3 v=normalize(vB-uCam);c=skyCol(vec3(v.x,abs(v.y)*.5+.35,v.z),uHour)*.5;
      vec2 q=P.xz/1.9,i=floor(q),f=fract(q)-.5;float s=h12(i+3.),r=.018+.045*pow(h12(i+17.),5.),w=fwidth(q.x)+fwidth(q.y);
      c+=vec3(.86,.92,1.)*step(.68,s)*(1.-smoothstep(r,r+w,length(f-(vec2(h12(i+5.),h12(i+11.))-.5)*.6)))*(.3+.6*s)/(1.+w*w*60.);
      float d=distance(P.xz,uCam.xz);c+=vec3(.16,.20,.42)*smoothstep(.86,1.,sin(d*2.6-uTime*2.4))*exp(-d*.42);}`,
  }));
  const base = lid.position.y;
  lid.visible = false;
  const floor = pit.shape === 'circle' ? { kind: 'cyl' as const, x: pit.x, z: pit.z, r: pit.r, y0: y - 1, y1: y } : { kind: 'box' as const, x: pit.x, z: pit.z, hw: pit.hw, hd: pit.hd, y0: y - 1, y1: y };
  let holds = false;
  return (hour) => {
    const full = clock.shift <= 0 ? 0 : hour > 12 ? smooth(17.7, 18.85, hour) : 1 - smooth(5.15, 6.3, hour);
    lid.visible = full > 0;
    lid.position.y = base - (1 - full) * deep;
    if (full >= 1 === holds) return;
    holds = !holds;
    if (holds) b.solid(floor);
    else b.unsolid(floor);
  };
}
