import { shared } from '../layout/returns.ts';
import { allLinks, type Link } from '../layout/index.ts';
import { allPlaces, type Place } from '../navigation.ts';
import { bayWidth } from '../service-sites.ts';
import { lampStations, plan } from '../surface/plan.ts';

export type Site = {
  link:Link;
  s:number;
  kind:'fork'|'advance'|'merge'|'route'|'place'|'km'|'bend';
  side:number; // verge looking along traffic, zero for an overhead truss
  distance:number;
  place?:Place;
};

function lampGap(rows:readonly number[],s:number) {
  let a=0,b=rows.length;
  while (a<b) {
    const i=(a+b)>>>1;
    if (rows[i]<s) a=i+1;
    else b=i;
  }
  return Math.min((rows[a]??Infinity)-s,s-(rows[a-1]??-Infinity));
}

// Distance on a sign is measured to the seam, before the two roads peel
// apart. Never carry a verge post through the gap between sibling ramps.
export function sites(link:Link) {
  const rows=lampStations(link),poles=plan(link).lamps;
  const events=allPlaces.filter(p=>p.link===link.id&&(p.kind==='sprint'||p.kind==='toll'));
  const fuel=allPlaces.filter(p=>p.link===link.id&&p.kind==='fuel');
  const list:Site[]=[];
  const end=link.length;
  function find(target:number,slack:number,spacing:number,side:number,sight=10) {
    for (let i=0;i<=slack*2;i++) {
      const s=target+(i%2?(i+1)/2:-i/2);
      if (s<78||s>end-78||link.half(s)<4.79) continue;
      if (link.tunnel(s-16)||link.tunnel(s+16)||link.bridge(s-28)||link.bridge(s+28)) continue;
      if (events.some(p=>Math.abs(p.s-s)<22)||list.some(p=>Math.abs(p.s-s)<spacing)) continue;
      // Keep the forecourt and both 150 m tapers free of left posts.
      if (side<=0&&fuel.some(p=>Math.abs(p.s-s)<185)) continue;
      if (side<0&&bayWidth(link.id,s)>0) continue;
      if (side>=0&&shared(link.id,s,-8)) continue;
      if (lampGap(rows,s)<(side?3:6)) continue;
      // On the same verge, a preceding column can mask the centre of
      // a board from the near lane even with ample hardware clearance.
      if (side&&poles.some(l=>l.side===side && l.s<s && s-l.s<sight)) continue;
      return s;
    }
  }
  function add(s:number|undefined,kind:Site['kind'],side:number,distance=0,place?:Place) {
    if (s!==undefined) list.push({link,s,kind,side,distance,place});
  }
  if (link.next.length===2) {
    for (const d of [100,500]) add(find(end-d,7,140,0),'fork',0,d);
    for (const d of [1000,2000]) {
      if (end<d+240) break;
      const left=find(end-d,7,170,-1,24)??find(end-d,7,170,-1,17);
      const s=left??find(end-d,7,170,1,24);
      if (s!==undefined) { add(s,'advance',left===undefined?1:-1,d);break; }
    }
  } else {
    const pair=allLinks[link.next[0]].prev;
    if (pair.length===2) {
      const side=pair[0]===link.id?1:-1;
      const s=find(end-300,7,90,side,20)??find(end-300,7,90,side);
      add(s,'merge',side,300);
    }
  }

  // A place close to the start of a link may need its notice on BOTH
  // feeder roads. Only do this when there is no intervening choice.
  for (const place of allPlaces) {
    if (place.kind==='sprint'||place.kind==='toll'||place.kind==='fuel') continue;
    const here=place.link===link.id;
    if (!here && !(place.s<140&&link.next.length===1&&link.next[0]===place.link)) continue;
    const at=here?place.s:end+place.s;
    for (const d of [300,500,200,400,700,800,1000,1200]) {
      const s=find(at-d,5,90,-1,21);
      if (s===undefined) continue;
      add(s,'place',-1,d,place);
      break;
    }
  }
  // Integrate signed curvature over each continuous tight arc. A short
  // easement alone shouldn't warrant a bank of reflectors.
  let first=0,turn=0,peak=0;
  for (let s=0;s<=end+12;s+=12) {
    const k=s<end?link.frame(s).curve:0;
    const sharp=Math.abs(k)>1/555;
    if (turn && (!sharp||k*turn<0)) {
      if (Math.abs(turn)>(peak>1/435?.225:.46)) {
        const count=Math.abs(turn)>.7?5:3;
        // Keep a continuous sequence on the outside rail. If a merge
        // board breaks the sequence, resume on its far side.
        const side=-Math.sign(turn);
        let best:number[]=[];
        for (const offset of [5,15,25]) {
          let run:number[]=[];
          for (let a=first+offset;a<s;a+=28) {
            const t=find(a,4,44,side,15);
            if (t===undefined||t>=s||link.frame(t).curve*turn<=0) { run=[];continue; }
            run.push(t);
            // One more board is worth up to half a bay of delay. Avoid
            // saving the whole message for the second half of a hairpin.
            if (run.length>=2&&(!best.length||run[0]-best[0]<14*(run.length-best.length))) best=run;
            if (run.length===count) break;
          }
        }
        // A merge can occupy the whole entry to a bend. Mark its
        // easement before the yellow merge plate if it is turning too.
        if (best.length&&best[0]-first>60) {
          const lead=find(first-12,17,44,side,15);
          if (lead!==undefined&&link.frame(lead).curve*turn>0) add(lead,'bend',side);
        }
        for (const t of best) add(t,'bend',side);
      }
      turn=peak=0;
    }
    if (sharp) {
      if (!turn) first=s;
      turn+=12*k;peak=Math.max(peak,Math.abs(k));
    }
  }
  // The distance points to the pump. The left-hand approach opens
  // earlier, so the driver still has time to move over after the board.
  for (const place of fuel) {
    const s=find(place.s-400,5,85,-1,24)??find(place.s-350,5,85,-1,24)
      ??find(place.s-375,75,64,-1,21);
    if (s!==undefined) add(s,'place',-1,10*Math.round((place.s-s)/10),place);
  }
  // Confirm the chosen road after its first bend if the usual position
  // is busy. Do not put a confirmation beyond the next decision board.
  if (link.id!==0) {
    const at=find(242,90,100,-1,24)??find(425,75,100,-1,24);
    if (at!==undefined&&!list.some(p=>p.s<at&&(p.kind==='fork'||p.kind==='merge'))) add(at,'route',-1);
  }
  // Skip a kilometre mark instead of moving it into the next bay.
  for (let k=1;k*1000<end;k++) add(find(k*1000,3,84,1,14),'km',1,k);
  return list.sort((a,b)=>a.s-b.s);
}
