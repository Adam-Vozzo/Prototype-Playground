/**
 * node tools/underloom/shot.mjs --room thrums.stair --blind --script tools/underloom/checks/sight.js --query "d=th-3"
 * From how many metres away can one see into an opening from this room? For `sight` in the plan (types.ts, DoorPlan). Every place one can stand, with eyes where the hero has
 * them and where the camera is, against nine points of the opening. Prints the distance and the place (x, y, z, eyes over it), the furthest first. A place on top of the walls
 * counts as well: leave those out yourself.
 */
g.drawing=false;const s=g.solids,w=g.world,q=new URLSearchParams(location.hash.split('?')[1]),id=q.get('d');
for(let i=0;i<60;i++){g.frame(1/30);await new Promise(r=>setTimeout(r,5));}
const site=w.here,door=site.placed.doors.find(d=>d.id===id),k=w.doors.get(id),f=k.ends.find(e=>e.room===site.id).frame,[W,H,D]=site.placed.plan.size;
s.still=true;const face=[];for(const x of [-.8,0,.8])for(const y of [.4,1.6,2.8])face.push(new T.Vector3(x*(door.wide/2)*.8,y,-.05).applyMatrix4(f));
const far={};let best=[];const mid=face[4],dir=new T.Vector3();
for(let x=-W/2+1;x<W/2-1;x+=.8)for(let z=-D/2+1;z<D/2-1;z+=.8){let y=H-1;for(let n=0;n<8&&y>0;n++){const h=s.ray(w.here.p(x,y,z),new T.Vector3(0,-1,0),y+.5);if(!h)break;const top=h.point.y-site.placed.plan.at[1];y=top-.8;if(h.normal.y<.7)continue;
 for(const up of [1.3,2.6]){const e=w.here.p(x,top+up,z);if(face.some(p=>{dir.copy(p).sub(e);const l=dir.length();return !s.shut(e,dir.normalize(),l-.1)}))best.push([+e.distanceTo(mid).toFixed(1),x.toFixed(1),top.toFixed(1),z.toFixed(1),up]);}}}
best.sort((a,b)=>b[0]-a[0]);return [best.length,...best.filter((_,i)=>i%Math.ceil(best.length/24)==0).map(b=>b.join(' '))];
