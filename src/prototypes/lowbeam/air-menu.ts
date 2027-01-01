import {sec,type Drive,type Profile} from './drive.ts';
import {airLimit,broadcasts,radioLane} from './relay.ts';
import {route} from './route.ts';

type Button=(act:string,txt:string,icon:string,css?:string,extra?:string)=>string;
const yen=(n:number)=>'¥'+n.toLocaleString('en-US');
const number=(i:number)=>String(i+1).padStart(2,'0');

export function schedule(p:Profile,id:number,units:number,button:Button){
  const show=broadcasts[id],best=p.air[id];
  return `<div class="lb-slots">
    ${broadcasts.map((it,i)=>`<button data-act="broadcast-${i}" aria-pressed="${i===id}" ${i>p.air.length?'disabled':''}>
     <small>${it.time}</small><b>${it.title}</b><span>${i>p.air.length?'Off air':p.air[i]?sec(p.air[i].time):(it.distance/1000).toFixed(2)+' km'}</span>
    </button>`).join('')}
    </div>
    <div class="lb-script">
     <h3><i data-ico="radio"></i> Nao &nbsp; / &nbsp; 88.7 FM</h3>
     <blockquote>“${show.message}”</blockquote>
     <div class="lb-airline"><b>${route.district(show.start)}</b><span></span><b>${route.district(show.start+show.distance)}</b></div>
     <p>Drive through <strong>${show.required} of ${show.gates.length}</strong> lit lanes${show.chain?', including <strong>'+show.chain+' in a row</strong>':''}${show.floor?' at <strong>'+airLimit(show.floor,units)+'</strong> or faster':''}. Finish in <strong>${sec(show.seconds)}</strong>.</p>
     <div class="lb-pulses" aria-label="Gate order">${show.gates.map((g,i)=>`<b role="img" title="${number(i)+' / '+radioLane(g.lane)}" aria-label="${radioLane(g.lane)}"><i style="--band:${g.lane+2}"></i></b>`).join('')}</div>
     <div class="lb-bounty"><strong>${best?'Best signal &nbsp; '+best.score+' / '+show.gates.length:show.reward}</strong><span>+${yen(show.prize)}</span></div>
    </div>
    ${button('transmit','Start relay','arrow','lb-go')}
    <small class="lb-no-stake">Free entry &nbsp; / &nbsp; Hit the centre for extra boost.</small>`;
}

export function recap(d:Drive,p:Profile,button:Button,units:number){
 const r=d.relay!,show=r.show;
 const late=d.time>show.seconds;
 const streak=show.chain>r.longest;
 const next=d.id+1<broadcasts.length;
 const reason=late?'Over by '+(d.time-show.seconds).toFixed(2)+' s':
   streak?'Link '+show.chain+' consecutive lanes':
   show.floor&&r.log.includes('slow')?'Pass the lights at '+airLimit(show.floor,units):
   'Missed '+(show.required-r.hits)+' needed signal'+(show.required-r.hits===1?'':'s');
 return `${d.unlocked?`<div class="lb-reward"><b>${show.reward}</b><small>“${show.onAir}”</small></div>`:''}
 <div class="lb-receipt">
  <b>${sec(d.time)}</b>
  <strong>${!d.won?reason:r.clear?'Every lane lit':d.record?'New best time':'On air'}</strong>
  <div class="lb-bandlog" aria-label="Signals">${r.log.map((mark,i)=>`<span title="${mark}" class="${mark}">${number(i)}</span>`).join('')}</div>
  <div>Received<span>${r.hits} / ${show.gates.length}</span></div>
  ${show.chain?'<div>Longest link<span>'+r.longest+' / '+show.chain+' needed</span></div>':''}
  ${d.won?'<div>Relay and accuracy<span>+'+yen(d.reward-d.earned)+'</span></div>':''}
  <div>Pass earnings<span>+${yen(d.earned)}</span></div>
  <div>Balance<span>${yen(p.cash)}</span></div>
 </div>
 ${d.unlocked&&d.id===0?button('tune','Drive the Tobi','garage','lb-go'):''}
 ${d.unlocked&&d.id===1?button('station-2','Tune to Open Channel','radio','lb-go'):''}
 ${d.won&&next?button('frequency','Next relay','arrow',d.unlocked?'':'lb-go'):''}
 ${d.won&&!next?button('tune','Garage','garage','lb-go'):''}
 ${button('restart','Run again','again',d.won?'':'lb-go')}`;
}
