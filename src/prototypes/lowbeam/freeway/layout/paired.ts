import { Vector3 } from 'three';
import type { Link } from './index.ts';

// Opposing traffic keeps left. The two 9.6 m decks share a 1.8 m gap.
// At a Y the outer ramp has to cross the opposite branch. Carry it on a
// flying junction, returning to the common grade before the main spans.
// The normal is held through each pair of noses so both shoulders meet.
export const carriagewaySpacing=11.4;
const step=3;
const ease=(n:number)=>{
  const t=Math.max(0,Math.min(n,1));
  return t*t*(3-2*t);
};
function offset(link:Link,atStart:boolean){
  const near=link.frame(atStart?0:link.length);
  const paired=(atStart?link.prev:link.next).length===1;
  // Keep 13 m over the inside crossing. Where a short link joins two
  // flyovers, the two vertical easements can share a shallow saddle.
  // Short trunks between a merge and a fork meet at grade in their
  // middle third. Preserve the full lift at the two flying junctions.
  const length=paired?468:Math.min(332,.413*link.length);
  // Both halves of Old Customs pass below the south-channel expressway.
  const low=atStart?(link.id===11||link.id===12):link.id===10;
  return {r:near.r,paired,length,level:low?-14.3:14.3};
}

function lift(d:number,end:ReturnType<typeof offset>){
  const span=end.paired?132:0;
  if(d<=span)return end.level;
  if(d>=end.length)return 0;
  // Parabolic transitions at both ends of a constant grade. Compared
  // with a single cubic this reduces the steepest part of a short ramp.
  const t=(d-span)/(end.length-span),k=.18;
  const fall=t<k?.5*t*t/k:t<1-k?t-.5*k:1-k-.5*(1-t)*(1-t)/k;
  return end.level*(1-fall/(1-k));
}

export function counterRoad(link:Link,count:number){
  const head=offset(link,true),tail=offset(link,false);
  const last=Math.ceil(link.length/step),spacing=link.length/last;
  const x=new Float64Array(last+1),y=x.slice(),z=x.slice(),t=x.slice();
  const pos=new Vector3(),tangent=new Vector3();
  // Survey along the original line. Re-measure the new line in metres.
  // A parallel lane around a bend is longer on the outside and shorter on
  // the inside. Flipping the old station alone would corrupt wheel speed.
  for(let i=0;i<=last;i++){
    const s=i*spacing,d=Math.min(s,link.length-s);
    const end=s<link.length/2?head:tail;
    link.at(s,0,0,pos);link.tangent(s,tangent);
    const k=1/Math.hypot(tangent.x,tangent.z);
    const mix=end.paired?ease((d-93)/125):1;
    x[i]=pos.x+carriagewaySpacing*(mix*(-tangent.z*k)+(1-mix)*end.r.x);
    z[i]=pos.z+carriagewaySpacing*(mix*tangent.x*k+(1-mix)*end.r.z);
    y[i]=pos.y+lift(s,head)+lift(link.length-s,tail);
    if(i)t[i]=t[i-1]+Math.hypot(x[i]-x[i-1],y[i]-y[i-1],z[i]-z[i-1]);
  }
  const length=t[last];
  const backwards=(s:number)=>{
    const at=Math.max(0,Math.min(last,s/spacing)),i=Math.min(last-1,Math.floor(at));
    return length-(t[i]+(t[i+1]-t[i])*(at-i));
  };
  let slot=0,u=0;
  function locate(s:number){
    const q=Math.max(0,Math.min(length,length-s));
    let lo=0,hi=last;
    while(lo+1<hi){
      const i=(lo+hi)>>1;
      if(t[i]<=q)lo=i;else hi=i;
    }
    slot=lo;u=(q-t[lo])/(t[lo+1]-t[lo]);
  }
  const forwards=(s:number)=>{locate(s);return (slot+u)*spacing;};
  // One cubic through each pair of samples. Position and derivative agree
  // at every join, including the tangents shared by the two ramp ends.
  let p=0,d=0,k=0;
  function sample(a:Float64Array){
    const i=slot,v=a[i],w=a[i+1],diff=w-v;
    const m=i?(w-a[i-1])*.5:a===y?0:diff;
    const n=i+1<last?(a[i+2]-v)*.5:a===y?0:diff;
    const b=3*diff-2*m-n,c=m+n-2*diff;
    p=v+u*(m+u*(b+c*u));d=-m-u*(2*b+3*c*u);k=2*b+6*c*u;
  }
  let px=0,py=0,pz=0,dx=0,dy=0,dz=0,rx=0,rz=0,curve=0,flat=0;
  function evaluate(s:number){
    locate(s);
    sample(x);px=p;dx=d;const ax=k;
    sample(z);pz=p;dz=d;const az=k;
    sample(y);py=p;dy=d;
    const h=Math.hypot(dx,dz),len=Math.hypot(h,dy);
    curve=(dx*az-dz*ax)/(h*h*len);
    rx=-dz/h;rz=dx/h;flat=h/len;
    dx/=len;dy/=len;dz/=len;
  }
  const road:Link={
    ...link,id:count+link.id,length,
    next:link.prev.map(id=>count+id).reverse(),prev:link.next.map(id=>count+id).reverse(),
    tunnel:s=>link.tunnel(forwards(s)),bridge:s=>link.bridge(forwards(s)),
    enclosure:s=>link.enclosure(forwards(s)),half:s=>link.half(forwards(s)),
    at(s,side=0,h=0,target=new Vector3()){
      evaluate(s);
      return target.set(px+side*rx-h*rz*dy,py+h*flat,pz+side*rz+h*rx*dy);
    },
    tangent(s,target=new Vector3()){evaluate(s);return target.set(dx,dy,dz);},
    frame(s){
      evaluate(s);
      return {p:new Vector3(px,py,pz),f:new Vector3(dx,dy,dz),r:new Vector3(rx,0,rz),
        u:new Vector3(-rz*dy,flat,rx*dy),curve,slope:Math.asin(dy),yaw:Math.atan2(-dx,-dz)};
    }
  };
  return {road,backwards,forwards};
}
