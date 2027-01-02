import * as T from 'three';
import { allLinks, backStation, reverseId } from '../layout/index.ts';
import { spur } from '../spur.ts';
import { returns, shared } from '../layout/returns.ts';
import type { Span } from './paving.ts';
import { fuelSite, placeSite } from '../service-sites.ts';
import { divider, industrial, plan, roofLights } from './plan.ts';

// Culling includes the chosen route and any neighbouring flyovers.
// Keep all directions for the rear glass. Only the far field depends on
// the main camera. Leave a swept margin between successive culling tests.
const cell=360, radius=1300, reach=Math.ceil(radius/cell);
const key=(x:number,z:number)=>x+4096*z;
export type Tile=Span & {
  centre:T.Vector3; radius:number; distance:number; live:number; slot:number;
  inside:number; fence:number; median:boolean; endOfFence:boolean;
};
export function regions() {
  const bins=new Map<number,Tile[]>();
  let previousTile:Tile|undefined;
  function add(span:Span) {
    const {link,a,b}=span;
    const centre=link.at(.5*(a+b),0,3.25);
    const id=key(Math.floor(centre.x/cell),Math.floor(centre.z/cell));
    const {entry,exit}=plan(link);
    const inside=a===0 ? entry : b===link.length ? exit : 0;
    const mid=(a+b)*.5;
    const screen=!span.indoor && !inside && !link.bridge(mid) &&
      (industrial(link)||link.district==='Glass Mile'||link.district==='North Quay'||link.district==='Salt Market');
    // Both directions use their left verge. Keep the centre clear
    // above the guard so headlights read across the paired decks.
    const other=allLinks[reverseId(link.id)];
    const median=!inside&&!span.indoor&&link.half(mid)>4.79&&
      Math.abs(link.at(mid).y-other.at(backStation(link,mid)).y)<1.25;
    const fence=span.station!==undefined||screen?-1:0;
    const tile={...span,opening:shared(link.id,mid),centre,radius:.5*(b-a)+(span.bay&&placeSite(link.id)?.kind==='rest'?44:span.station!==undefined?19:11),distance:0,live:0,slot:-1,inside,fence,median,endOfFence:true};
    if (previousTile?.link===link && previousTile.fence===fence) previousTile.endOfFence=false;
    previousTile=tile;
    const list=bins.get(id);
    if (list) list.push(tile);
    else bins.set(id,[tile]);
  }
  for (const link of allLinks) {
    const {runs,entry,exit}=plan(link),site=fuelSite(link.id),stop=placeSite(link.id);
    // A service station and an unbranded pull-off can share one link.
    // Split at their exact easing limits, even when both are in one run.
    const aprons=[];
    if (site) aprons.push({s:site.s,reach:160,lead:52,tail:52,bay:false});
    const gate=link.id===spur.from;
    if (stop) aprons.push({s:stop.s,reach:116,lead:48,tail:gate?70:49,bay:true});
    aprons.sort((a,b)=>a.s-b.s);
    for (const {start,end,indoor} of runs) {
      const from=entry&&start===0 ? divider : start;
      const to=exit&&end===link.length ? link.length-divider : end;
      if (from>start) add({link,a:start,b:from,steps:20,indoor});
      function strip(lo:number,hi:number,station?:number,bay=false) {
        const cuts=returns[link.id].flatMap(cut=>[cut.start,cut.end]);
        if(gate)cuts.push(spur.station-spur.half,spur.station+spur.half);
        for(const at of cuts.sort((x,y)=>x-y))if(at>lo&&at<hi){piece(lo,at);lo=at;}
        piece(lo,hi);
        function piece(lo:number,hi:number){
          const n=Math.ceil((hi-lo)/(station!==undefined?36:indoor?64:96));
          for (let j=0;j<n;j++) {
            const a=lo+(hi-lo)*j/n, b=j===n-1?hi:lo+(hi-lo)*(j+1)/n;
            const steps=station!==undefined?14:Math.min(32,Math.ceil((b-a)/(indoor?2:3)));
            add({link,a,b,indoor,steps,station,bay});
          }
        }
      }
      let cursor=from;
      for (const {s,reach,lead,tail,bay} of aprons) {
        if (s<from || s>=to) continue;
        strip(cursor,s-reach);
        strip(s-reach,s-lead,s,bay);
        if (bay && (stop?.kind==='garage'||stop?.kind==='meet')) {
          // The 35 m centre strip has fourteen 2.5 m intervals. Each
          // second row lands directly underneath an overhead light.
          strip(s-lead,s-roofLights.reach,s,true);
          strip(s-roofLights.reach,s+roofLights.reach,s,true);
          strip(s+roofLights.reach,s+tail,s,true);
        } else strip(s-lead,s+tail,s,bay);
        cursor=s+(gate&&bay?138:reach);
        strip(s+tail,cursor,s,bay);
      }
      strip(cursor,to);
      if (to<end) add({link,a:to,b:end,steps:20,indoor});
    }
  }
  // Bound slot and GPU allocations by the densest possible selection,
  // including cameras in currently empty cells between interchanges.
  const counts=new Map<number,number>();
  let slots=1;
  for (const [id,list] of bins) for (const {centre} of list) {
    const x=centre.x-cell*(.5+Math.floor(centre.x/cell));
    const z=centre.z-cell*(.5+Math.floor(centre.z/cell));
    for (let i=-reach;i<=reach;i++) for (let j=-reach;j<=reach;j++) {
      // Minimum distance to any possible eye in the candidate cell.
      const dx=Math.max(0,Math.abs(x-i*cell)-.5*cell);
      const dz=Math.max(0,Math.abs(z-j*cell)-.5*cell);
      if (dx*dx+dz*dz>radius*radius) continue;
      const target=id+key(i,j);
      const count=(counts.get(target)??0)+1;
      counts.set(target,count);slots=Math.max(slots,count);
    }
  }
  const frustum=new T.Frustum(),sphere=new T.Sphere(),clip=new T.Matrix4();
  const last=new T.Vector3(Infinity,0,0),rotation=new T.Quaternion();
  const projection=new T.Matrix4();
  let previous=-1,serial=0;
  const selected:Tile[]=[];
  // Distances belong to the last selection. A small camera move can
  // cross a tile boundary while both tiles retain their close fittings.
  function select(camera:T.PerspectiveCamera,quality:number) {
    const eye=camera.position;
    const p=camera.projectionMatrix;
    if (last.distanceToSquared(eye)<144 && Math.abs(rotation.dot(camera.quaternion))>.9996 &&
        Math.abs(p.elements[5]-projection.elements[5])<.05 &&
        Math.abs(p.elements[0]-projection.elements[0])<.03 &&
        Math.abs(p.elements[8]-projection.elements[8])<.02 &&
        Math.abs(p.elements[9]-projection.elements[9])<.02 && previous===quality) return;
    last.copy(eye);rotation.copy(camera.quaternion);projection.copy(p);previous=quality;
    selected.length=0;serial++;
    frustum.setFromProjectionMatrix(clip.multiplyMatrices(p,camera.matrixWorldInverse));
    const x=Math.floor(eye.x/cell),z=Math.floor(eye.z/cell);
    for (let i=-reach;i<=reach;i++) for (let j=-reach;j<=reach;j++) {
      const list=bins.get(key(x+i,z+j));
      if (!list) continue;
      for (const tile of list) {
        const d=eye.distanceTo(tile.centre);
        if (d>radius) continue;
        if (d>tile.radius+365) {
          sphere.center=tile.centre;sphere.radius=tile.radius+26+.114*d;
          if (!frustum.intersectsSphere(sphere)) continue;
        }
        tile.distance=Math.max(0,d-tile.radius);
        tile.live=serial;
        selected.push(tile);
      }
    }
    selected.sort((a,b)=>a.distance-b.distance);
    return serial;
  }
  return {slots,selected,select};
}
