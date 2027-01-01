import {sec,type Drive,type Profile} from '../drive.ts';
import {marks,rank,seals,stages,type Stage} from './rally.ts';
import {summit} from './route.ts';

type Command=(a:string,txt:string,ic:string,cls?:string)=>string;
function profile(stage:Stage){
 const points:string[]=[];
 const height=(s:number)=>95-stage.road.frame(s).p.y*.233;
 for(let i=0;i<=150;i++)points.push((10+2*i)+','+height(i*summit/150).toFixed(1));
 const guides=[0,1,2,3,4].map(i=>{
   const z=height(i*summit/4),x=10+i*75;
   return `<path d="M${x} 4V91" stroke="#9295aa" stroke-opacity=".23"/><circle cx="${x}" cy="${z}" r="3" fill="#fff0cb"/>`;
 }).join('');
 const hairpins=stage.road.turns.filter(t=>Math.abs(t.arc)>=130).map(t=>{
   const s=(t.start+t.end)*.5,x=10+s*.05,y=height(s)-12;
   return `<path d="M${x-3} ${y-3}h6l-3 5z" fill="#f69165"/>`;
 }).join('');
 return `<svg class="lb-profile" viewBox="0 0 320 98" aria-label="Elevation from ${Math.round(stage.road.frame(0).p.y)} to ${Math.round(stage.road.frame(summit).p.y)} metres. Five hairpins marked." role="img">
  <defs><linearGradient id="lb-gradient" x1="0%" x2="0%" y1="0%" y2="100%"><stop stop-color="#e9916e" stop-opacity=".42"/><stop offset="1" stop-color="#824a84" stop-opacity=".08"/></linearGradient></defs>
  <path d="M10 91H310M10 57H310M10 23H310" stroke="#ccc4ee" stroke-opacity=".18" stroke-dasharray="1.5 4"/>
  <path d="M10 91 L${points.join(' ')} L310 91Z" fill="url(#lb-gradient)"/>
  <polyline points="${points.join(' ')}" fill="none" stroke="#ffa879" stroke-width="1.9"/>
  ${guides}${hairpins}
 </svg>`;
}
export function programme(p:Profile,id:number,act:Command,saved=false){
 const stage=stages[id],r=p.runs[id];
 const tabs=stages.map(({name,clock},i)=>`<button data-act="course-${i}" aria-pressed="${id===i}"><small>${clock} &nbsp; / &nbsp; ${i?'Downhill':'Uphill'}</small><strong>${name}</strong></button>`).join('');
 const rows=[stage.par,stage.silver,stage.gold].map((time,i)=>`<div class="lb-grade ${r.seal>i?'lb-grade-won':''}"><b>${seals[i+1]}</b><span>${sec(time).slice(0,-3)}</span><span>${marks[i+1]} apexes</span></div>`).join('');
 return `<div class="lb-pass-tabs">${tabs}</div>
 <div class="lb-climb"><b>${stage.depart}</b><span>6.00 km</span><b>${stage.arrive}</b></div>
 ${profile(stage)}
 <p class="lb-guide">Brake early. Clip the striped inside edge without hitting the rail to earn an apex and refill boost.</p>
 <div class="lb-stages">${rows}</div>
 <div class="lb-ridge-record">${r.time?'<span>Best '+sec(r.time)+' &nbsp; / &nbsp; '+r.line+' of 20 apexes</span>':p.runs.some(v=>v.seal)?'Sunward is in your radio presets.':'Earn bronze to keep Sunward on the radio.'}
 ${saved?act('watch','Watch best','play','lb-watch'):''}</div>
 ${act('climb',id?'Start descent':'Start climb','flag','lb-go')}`;
}
export function finishCard(d:Drive,p:Profile,replay:boolean,act:Command){
 const r=d.rally!,tier=rank(r.stage,d.time,r.line),goal=Math.min(3,tier+1);
 const next=[0,r.stage.par,r.stage.silver,r.stage.gold][goal];
 const hint=tier===3?'Gold on Nami Pass':(d.time<=next?'':sec(next).slice(0,-3)+' or faster')+
   (d.time>next&&r.line<marks[goal]?' + ':'')+(r.line<marks[goal]?(marks[goal]-r.line)+' more '+(marks[goal]-r.line===1?'apex':'apexes'):'')+' for '+seals[goal].toLowerCase();
 return `${d.unlocked?'<div class="lb-reward"><b>SUNWARD &nbsp; / &nbsp; 90.2 FM</b><small>The morning broadcast is yours to keep.</small></div>':''}
 <div class="lb-receipt">
 <b>${sec(d.time)}</b><strong>${d.record?'Personal best':seals[tier]}</strong>
 <div>Clean apexes<span>${r.line} / ${r.corners.length}</span></div>
 <div>Perfect &nbsp; / &nbsp; best chain<span>${r.perfect} &nbsp; / &nbsp; ×${r.best}</span></div>
 <div>Split times<span>${r.splits.slice(0,3).map(v=>sec(v).slice(0,-3)).join('  ·  ')}</span></div>
 <div>Earned<span>+¥${d.reward.toLocaleString('en-US')}</span></div>
 <div>Balance<span>¥${p.cash.toLocaleString('en-US')}</span></div></div>
 <div class="lb-ridge-record">${hint}</div>
 ${act('restart','Run again','again','lb-go')}
 ${replay?act('replay','Watch replay','play'):''}
 ${act('pass','Turn around','mountain')}
 ${act('home','Main menu','back')}`;
}
