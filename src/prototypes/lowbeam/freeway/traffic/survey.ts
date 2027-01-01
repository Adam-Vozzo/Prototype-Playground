import type { Link } from '../layout/index.ts';

type Source = { link:Link; s:number; px:number; pz:number };
type Survey = { sources:Source[]; limits:Float32Array[] };
const surveys=new WeakMap<readonly Link[],Survey>();
const stride=20;

// The same survey is shared by the live drive and all tape checkpoints.
// Work backwards from turns at a comfortable 1.65 m/s² coast/brake, leaving
// room for the driver to notice the bend before reaching its tightest part.
export function survey(links:readonly Link[]):Survey {
  const old=surveys.get(links);
  if (old) return old;
  const sources:Source[]=[];
  const limits=links.map(link=>{
    const count=Math.max(1,Math.round(link.length/149));
    for (let i=0;i<count;i++) {
      const s=(i+.5)*link.length/count;
      const p=link.at(s);
      sources.push({link,s,px:p.x,pz:p.z});
    }
    const speeds=new Float32Array(Math.ceil(link.length/stride)+1);
    let v=34;
    for (let i=speeds.length-1;i>=0;i--) {
      const k=Math.abs(link.frame(Math.min(link.length,i*stride)).curve);
      v=Math.min(34,Math.sqrt(2.85/k),Math.sqrt(v*v+2*1.65*stride));
      speeds[i]=v;
    }
    return speeds;
  });
  const result={sources,limits};
  surveys.set(links,result);
  return result;
}

export function pace(survey:Survey,link:Link,s:number) {
  const speeds=survey.limits[link.id];
  const i=Math.min(speeds.length-2,Math.floor(s/stride));
  return speeds[i]+(speeds[i+1]-speeds[i])*(s/stride-i);
}
