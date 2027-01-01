import * as T from 'three';
import type { Frame } from '../../route.ts';
import type { Link } from '../layout/index.ts';
import { vergeWidth } from '../service-sites.ts';
import { industrial, plan, tubePitch, type Field, type Lamp } from './plan.ts';

// One texture line per resident length of deck, 64 stations of eight
// RGBA texels. Every beam, post and lamp on that station shares its frame.
export const frameCount=64;
const width=frameCount*8;
export function stationAtlas(slots:number,field:Field) {
  const data=new Float32Array(width*4*slots);
  const texture=new T.DataTexture(data,width,slots,T.RGBAFormat,T.FloatType);
  texture.needsUpdate=true;
  const q=new T.Vector3(), rgb=new T.Color();
  function write(index:number,link:Link,s:number,f:Frame,lamp?:Lamp) {
    const {p,r,u}=f, half=link.half(s),inside=link.enclosure(s);
    // Covered sections and service pull-outs never coincide. Share
    // their station channel, with a negative value for the left apron.
    const extra=vergeWidth(link.id,s);
    const base=index*32;
    p.toArray(data,base);data[base+3]=s;
    r.toArray(data,base+4);data[base+7]=half;
    u.toArray(data,base+8);data[base+11]=inside-extra;
    for (let k=0;k<2;k++) {
      q.copy(p).addScaledVector(r,k?half:-half-extra).addScaledVector(u,.68);
      field.sample(p,q,rgb,link,inside>0).toArray(data,base+12+k*4);
      if (inside>0) field.sample(p,q.addScaledVector(u,3.01),rgb,link,true);
      rgb.toArray(data,base+20+k*4);
    }
    data[base+15]=industrial(link)?1:link.district==='Cape Zinc'?2:0;
    data[base+19]=data[base+15];
    // Continuous fixture coordinates travel with the surveyed lining.
    // Fractional part 0 marks the centre of a suspended tube pair.
    if (inside>0) {
      const run=plan(link).runs.find(section=>section.indoor)!;
      const length=run.end-run.start;
      data[base+23]=data[base+27]=(s-run.start)*Math.round(length/tubePitch)/length-.5;
    }
    if (lamp) {
      rgb.copy(lamp.color).multiplyScalar(lamp.power/(lamp.indoor?56:123)).toArray(data,base+28);
      data[base+31]=lamp.indoor?1:0;
    }
  }
  return {texture,data,write,commit(slot:number) {
    texture.addUpdateRange(slot*width*4,width*4);
    texture.needsUpdate=true;
  }};
}
