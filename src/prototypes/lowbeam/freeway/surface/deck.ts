import { placeSite } from '../service-sites.ts';
import { mouth } from '../spur.ts';
import * as T from 'three';
import type { Frame } from '../../route.ts';
import { allLinks, links } from '../layout/index.ts';
import { divider, industrial, plan, sides, type Field } from './plan.ts';
import { stationAtlas, frameCount } from './atlas.ts';
import { regions, type Tile } from './regions.ts';
import { paving, fineLimit, mediumLimit, type Patch } from './paving.ts';
import { Batch, Form } from './stock.ts';
import * as road from './sections.ts';
import * as tunnel from './tunnels.ts';
import type { Finishes } from './shade.ts';

type Resident = {
  tile:Tile;
  draws:Map<Batch,number[]>;
  patches:Patch[];
};

export function buildDeck(scene:T.Scene,field:Field,finishes:Finishes) {
  const area=regions(), capacity=area.slots;
  const atlas=stationAtlas(capacity,field);
  const pavement=paving(capacity,field);
  finishes.uniforms.frames.value=atlas.texture;
  const group=new T.Group();
  group.name='Freeway / surface';
  const ground=new T.Mesh(pavement.road,finishes.asphalt);
  ground.frustumCulled=false;
  ground.name='Wearing course, thermoplastic and inlaid studs';
  group.add(ground);
  scene.add(group);

  const batches:Batch[]=[];
  function stock(name:string,g:Form,perTile:number,max=Infinity,min=0,mat=finishes.metal) {
    const batch=new Batch(group,name,g,mat,capacity*perTile,min,max);
    batches.push(batch);
    return batch;
  }
  const slab=stock('Box girder',road.soffit(),32);
  const barrier=stock('Folded rails and curb',road.parapet(),64,fineLimit);
  const middle=stock('Continuous guard beams',road.parapet(1),32,mediumLimit,fineLimit);
  const outer=stock('Distant cornice',road.parapet(0),22,Infinity,mediumLimit);
  const median=stock('Capped concrete median',road.parapet(2,true),32,fineLimit);
  const curb=stock('Median returns',road.parapet(1,true),16,mediumLimit,fineLimit);
  const verge=stock('Distant median',road.parapet(0,true),11,Infinity,mediumLimit);
  const post=stock('Bolted shoes',road.shoe(),64,121);
  const plate=stock('Guardrail splice plates',road.splice(),32,48);
  const marker=stock('Reflective eyes',road.delineator(),24,247);
  const upright=stock('Fence posts',road.screenPost(),17,315);
  const louvres=stock('Freight screens',road.baffle(),16,315);
  const caps=stock('Median end plates',road.railEnd(),2,362);
  const top=stock('Fence returns',road.screenHead(),16,315);
  const wire=stock('Woven wire',road.screen(),16,315,0,finishes.wire);
  const mast=stock('Galvanised lanterns',road.lantern(),6,159);
  const distant=stock('Distant lamps',road.lantern(true),6,Infinity,159);
  const attenuator=stock('Crash cushions',road.cushion(),1,542);
  function lining(name:string,arch:boolean) {
    return {
      shell:stock(name+' lining',tunnel.shell(arch),64,117),
      bore:stock(name+' enclosure',tunnel.shell(arch,true),22,Infinity,117),
      ribs:stock(name+' crown stiffeners',tunnel.ribs(arch),16,145),
      extract:stock(arch?'Jet fans':'Extract registers',tunnel.exhaust(arch),2,134),
      portal:stock(name+' collars',tunnel.collar(arch),2),
      jamb:stock(name+' inner jambs',tunnel.collar(arch,true),2),
    };
  }
  const vault=lining('Vaulted tunnel',true);
  const box=lining('Cut and cover',false);
  const tubes=stock('Tunnel light cassettes',tunnel.fluorescent(),16,124);
  const strip=stock('Distant tube lenses',tunnel.fluorescent(true),16,Infinity,124);
  const cabinet=stock('Fire cabinets',tunnel.cabinet(),4,121);
  const rigid=new Set([post,plate,marker,mast,distant,tubes,strip,cabinet,
    box.ribs,vault.ribs,box.extract,vault.extract]);
  const billboard=new Form();
  billboard.quad([-1,-1,0],[1,-1,0],[1,1,0],[-1,1,0],0xffffff,0);
  const haze=stock('Lamp diffusion',billboard,16,1060,0,finishes.halo);
  const free=Array.from({length:capacity},(_,i)=>capacity-i-1);
  const resident=new Map<number,Resident>();
  let nearCount=0;

  function install(tile:Tile) {
    const slot=free.pop()!;
    tile.slot=slot;
    const {link,a,b,indoor,steps,inside,fence}=tile;
    const {lamps,runs}=plan(link);
    const atStart=a===0,gate=mouth(link.id,(a+b)*.5);
    // The Overlook slab has its own continuous rail and a pedestrian
    // doorway. Don't run the highway fence across the lower landing.
    const rearWall=tile.bay&&tile.station!==undefined&&placeSite(link.id)?.kind==='meet'&&Math.abs((a+b)*.5-tile.station)<17.5;
    const works=industrial(link);
    const liner=works||link.district==='Cape Zinc'?vault:box;
    const {shell,bore,ribs,portal,extract}=liner;
    const frames:Frame[]=[];
    const base=slot*frameCount;
    const draws=new Map<Batch,number[]>();
    function put(batch:Batch,row:number,k=1,next=row,option=1) {
      let data=draws.get(batch);
      if (!data) { data=[];draws.set(batch,data); }
      data.push(row,next,k,option);
    }
    for (let j=0;j<=steps;j++) {
      const s=j===steps?b:a+(b-a)*j/steps;
      const f=link.frame(s);
      frames.push(f);
      const row=base+j;
      atlas.write(row,link,s,f);
      if (j===steps) continue;
      for (const side of sides) {
        if (side===inside || (side===1 ? tile.opening : gate||rearWall)) continue;
        const low=side>0&&tile.median;
        put(low?median:barrier,row,side,row+1);
        if (inside || j%2===0) put(low?curb:middle,row,side,inside?row+1:Math.min(row+2,base+steps));
        if (inside || j%3===0) put(low?verge:outer,row,side,inside?row+1:Math.min(row+3,base+steps));
        if (!low) {
          put(post,row,side);
          if (j%2===0) put(plate,row,side);
        }
        if (j%3===1) put(marker,row,side);
        if (indoor) {
          put(shell,row,side,row+1);
          if (j%3===0) put(bore,row,side,Math.min(row+3,base+steps));
          if (j%6===0 && j+1<steps) put(ribs,row,side);
          // The first half-bay puts the fan between two ribs and well
          // inside the collar. The flat trunk is shared by both sides.
          if (j===3 && (liner===vault || side===1)) put(extract,row,side);
          // Place the door between stiffeners, clear of the opening.
          const door=Math.floor(steps*(side===1 ? .25 : .72));
          if (j===door+(door%6===0?1:0)) put(cabinet,row,side);
        } else if (fence===side && j%2===0) {
          const end=Math.min(row+2,base+steps);
          put(top,row,side,end);put(wire,row,side,end);
          put(upright,row,side);
          if (works && tile.station===undefined) put(louvres,row,side,end);
          if (end===base+steps && tile.endOfFence) put(upright,end,side);
        }
      }
    }
    let row=base+steps+1;
    for (const lamp of lamps) {
      if (lamp.s<a || lamp.s>=b) continue;
      atlas.write(row,link,lamp.s,link.frame(lamp.s),lamp);
      if (lamp.indoor) {put(tubes,row,lamp.side);put(strip,row,lamp.side);}
      else { put(mast,row,lamp.side);put(distant,row,lamp.side); }
      put(haze,row,lamp.side);
      row++;
    }
    if (indoor) for (const run of runs) if (run.indoor) {
      for (const side of sides) {
        const collar=side===1?liner.jamb:portal;
        if (a===run.start) put(collar,base,side);
        if (b===run.end) put(collar,base+steps,side,base+steps,-1);
      }
    }
    if(gate){
      if(!mouth(link.id,a))put(caps,base,-1,base,1);
      if(!mouth(link.id,b))put(caps,base+steps,-1,base+steps,-1);
    }
    if (tile.opening) {
      if (a===tile.opening.start) put(caps,base,1,base,1);
      if (b===tile.opening.end) put(caps,base+steps,1,base+steps,-1);
    }
    if (inside) {
      const face=atStart?base+steps:base;
      put(caps,face,inside,face,atStart?1:-1);
    }
    if (inside===1) {
      const common=allLinks[(atStart?link.prev:link.next)[0]];
      const other=allLinks[(atStart?common.next:common.prev)[1]];
      const s=atStart?divider:link.length-divider;
      const t=atStart?divider:other.length-divider;
      const f=link.frame(s),mate=other.frame(t);
      f.p.addScaledVector(f.r,link.half(s)).lerp(mate.p.addScaledVector(mate.r,-other.half(t)),.5);
      f.r.add(mate.r).normalize();f.u.add(mate.u).normalize();
      atlas.write(row,link,s,f);
      put(attenuator,row,1,row,atStart?1:-1);
    }
    atlas.commit(slot);
    const patches=pavement.fill(slot,tile,frames);
    const item={tile,draws,patches};
    resident.set(slot,item);
    return item;
  }

  function update(camera:T.PerspectiveCamera,quality:number,roadId=0) {
    const serial=area.select(camera,quality);
    if (!serial) return;
    for (const [slot,item] of resident) if (item.tile.live!==serial) {
      free.push(slot);
      item.tile.slot=-1;
      resident.delete(slot);
    }
    nearCount=0;
    const baseScale=quality===0?1.68:1;
    const reverse=roadId>=links.length;
    for (const tile of area.selected) {
      const item=resident.get(tile.slot)??install(tile);
      // The opposite lanes retain their silhouette and emitters. Drop
      // their smallest fittings earlier on the lower quality settings.
      const across=(tile.link.id>=links.length)!==reverse;
      const scale=baseScale*(across&&quality<2?1.32:1);
      const distance=tile.distance*scale;
      const patch=item.patches[distance<fineLimit?0:distance<mediumLimit?1:2];
      pavement.include(patch.order);
      slab.include(patch.girder,distance);
      if (tile.distance<125) nearCount=pavement.used;
      for (const [batch,data] of item.draws) {
        if (rigid.has(batch)) batch.fittings(data,distance,atlas.data,camera.position,scale);
        else batch.include(data,distance);
      }
    }
    for (const batch of batches) batch.commit();
    pavement.commit();
  }
  return {
    update,road:pavement.road,get nearCount(){return nearCount;},
    dispose() {
      group.removeFromParent();
      for (const batch of batches) batch.mesh.geometry.dispose();
      pavement.road.dispose();atlas.texture.dispose();
      resident.clear();group.clear();
    }
  };
}
