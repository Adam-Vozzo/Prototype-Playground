import { drivers,type Drive } from '../../drive.ts';
import type { Desk } from '../../on-foot/stations.ts';
import type { Options } from '../../preferences.ts';
import { teaHouse } from '../spur.ts';
import type { OverlookWalk } from './path.ts';

// Each driver actually points to a stop, run or view on this night's map.
// A visit is never a race accept screen. Keep the player next to the Orca.
const leads=[
  [14,'“I used to work that last crossing. Know where the crew eat after they tie up? The little counter at Ferry Landing.”'],
  [4,'“You can hear a loose heat shield in the Kiln. Mine drove me mad for a week. Give yours a listen on the way through.”'],
  [10,'“First bundle of papers goes to Tern Point. I get a hot black coffee, then I take the stairs over the traffic.”'],
  [11,'“I kill the radio at Lantern Strait. On a quiet night you can hear the ships all the way up on the bridge.”'],
  [teaHouse.id,'“You came up here for the view? Take the far exit from the Tern Point car park. Up past the tea house there’s a pair of binoculars.”']
] as const;

function lead(drive:Drive,id:number){
  const j=drive.freeway!,to=leads[id]?.[0];
  return to===teaHouse.id?j.places.find(p=>p.id===to):j.places[to];
}

export function conversation(id:string,drive:Drive,opt:Options,meet:OverlookWalk):Desk{
  const end={key:'shut',text:'Step away'};
  if(id==='broadcast'){
    const on=opt.station===0&&opt.music>0;
    return {title:'Quay Radio',text:'“You’re on the night shift with us. Last Ferry, from the little glass box above the Quay Line.”',
      items:[{key:'tune',text:on?'Tuned to 88.7 FM':'Listen on 88.7 FM',sub:'Last Ferry',active:on,disabled:on},end]};
  }
  const who=Number(id.slice(4)),next=lead(drive,who);
  if(meet.talk!==who){meet.talk=who;meet.gesture=1;}
  const items:Desk['items']=[];
  if(next){
    const j=drive.freeway!,active=j.target?.id===next.id;
    const dist=(j.preview(next).distance/(opt.units?1609.344:1000)).toFixed(1);
    items.push({key:'follow',text:(active?'GPS set   /   ':'Set GPS   /   ')+next.name,
      sub:dist+(opt.units?' mi':' km'),active,disabled:active});
  }
  items.push({key:'shut',text:'See you on the road'});
  return {title:drivers[who].name,text:leads[who][1],items};
}

export function followLead(drive:Drive,meet:OverlookWalk){
  const next=lead(drive,meet.talk);
  if(!next)return;
  drive.freeway!.select(next);
  meet.gesture=2;
  return next;
}
