import * as T from 'three';
import { links } from '../layout/index.ts';
import type { Span } from './paving.ts';
import { fuelSite } from '../service-sites.ts';
import { divider, industrial, plan } from './plan.ts';

// Culling includes the chosen route and any neighbouring flyovers.
// Keep all directions for the rear glass. Only the far field depends on
// the main camera. Leave a swept margin between successive culling tests.
const cell=360, radius=1300, reach=Math.ceil(radius/cell);
const key=(x:number,z:number)=>x+4096*z;
export type Tile=Span & {
  centre:T.Vector3; radius:number; distance:number; live:number; slot:number;
  inside:number; fence:number; endOfFence:boolean;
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
    const fence=span.station!==undefined?-1:screen?((Math.floor(mid/294)+link.id)%2?1:-1):0;
    const tile={...span,centre,radius:.5*(b-a)+(span.station!==undefined?19:11),distance:0,live:0,slot:-1,inside,fence,endOfFence:true};
    if (previousTile?.link===link && previousTile.fence===fence) previousTile.endOfFence=false;
    previousTile=tile;
    const list=bins.get(id);
    if (list) list.push(tile);
    else bins.set(id,[tile]);
  }
  for (const link of links) {
    const {runs,entry,exit}=plan(link),site=fuelSite(link.id);
    for (const {start,end,indoor} of runs) {
      const from=entry&&start===0 ? divider : start;
      const to=exit&&end===link.length ? link.length-divider : end;
      if (from>start) add({link,a:start,b:from,steps:20,indoor});
      function strip(lo:number,hi:number,station?:number) {
        const n=Math.ceil((hi-lo)/(station!==undefined?36:indoor?64:96));
        for (let j=0;j<n;j++) {
          const a=lo+(hi-lo)*j/n, b=j===n-1?hi:lo+(hi-lo)*(j+1)/n;
          const steps=station!==undefined?14:Math.min(32,Math.ceil((b-a)/(indoor?2:3)));
          add({link,a,b,indoor,steps,station});
        }
      }
      if (site && site.s>=from && site.s<to) {
        // Keep exact stations at both joints and both ends of the constant width.
        const s=site.s;
        strip(from,s-160);
        strip(s-160,s-52,s);
        strip(s-52,s+52,s);
        strip(s+52,s+160,s);
        strip(s+160,to);
      } else strip(from,to);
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
