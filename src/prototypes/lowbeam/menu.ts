import { nightTime } from './night-time.ts';
import { bindPhone, launcher, phone } from './identity/handset.ts';
import dawn from './identity/dawn.svg?url';
import air from './identity/air.svg?url';
import { bindGuide, guide } from './identity/guide.ts';
import { driving, syncDrive } from './identity/driving.ts';
import {route} from './route.ts';
import { garage, chooser, money } from './identity/garage.ts';
import { number as raceNumber, portrait } from './identity/crew.ts';
import { colours } from './on-foot/calls.ts';
import {programme,finishCard} from './ridge/menu.ts';
import {seals,rank} from './ridge/rally.ts';
import { Map as MapIcon, Route, Timer, ArrowRight, ChevronsUp, Mountain, Footprints, ChevronsDown, Camera, ChevronRight, Pause, Wrench, Flag, Radio, ArrowLeft, Play, RotateCcw, SlidersHorizontal, Gamepad2 } from 'lucide';
import { icon, type IconNode } from '../../lib/icon.ts';
import {recap,schedule} from './air-menu.ts';
import { drivers, presets, sec, type Drive, type Profile } from './drive.ts';
import type { Tape } from './tape.ts';
import { stations } from './sound.ts';
import type { Options } from './preferences.ts';

export { syncDrive };
export type Page='home'|'list'|'frequency'|'pass'|'tune'|'settings'|'help'|'drive'|'pause'|'result'|'replay';
type State={page:Page;tape:Pick<Tape,'available'|'seconds'|'position'>;saved:boolean;resume:boolean;d:Drive;opt:Options;profile:Profile;selected:number;slot:number;touch:boolean;pad:boolean};
const raceLabel=(p:Profile,id:number)=>'Race '+drivers[id].name+' · '+money(Math.min(p.cash,drivers[id].stake));
export const paints=colours.map(x=>x[1]);
const icons:Record<string,IconNode>={track:Route,trial:Timer,map:MapIcon,left:ArrowLeft,right:ArrowRight,boost:ChevronsUp,mountain:Mountain,walk:Footprints,camera:Camera,play:Play,arrow:ChevronRight,settings:SlidersHorizontal,back:ArrowLeft,garage:Wrench,
 rear:ChevronsDown,radio:Radio,flag:Flag,pause:Pause,again:RotateCcw,pad:Gamepad2};
const action=(a:string,txt:string,ic:string,cls='',extra='')=>
 `<button type="button" class="lb-action ${cls}" data-act="${a}" ${extra}><i data-ico="${ic}"></i><span>${txt}</span></button>`;
const field=(key:keyof Options,label:string,v:number,min=0,max=1,step=.01)=>
 `<label class="lb-slider"><span>${label}</span><input aria-label="${label}" type="range" min="${min}" max="${max}" value="${v}" step="${step}" data-opt="${key}"><output>${Math.round(v*100)}%</output></label>`;
export function renderMenu(ui:HTMLElement,state:State) {
 const {page,d,opt,profile:p,selected,slot,touch,resume,tape}=state;
 ui.toggleAttribute('data-enter',ui.dataset.page!==page);
 ui.toggleAttribute('data-quiet',!opt.motion);
 ui.dataset.page=page;
 const item=drivers[selected];
 const prior=ui.contains(document.activeElement)?(document.activeElement as HTMLElement).dataset.act:undefined;
 const freeway=!!d.freeway;
 let body='',title='',intro='';
 switch(page){
  case 'replay':{
    ui.innerHTML=`<div class="lb-reel">
      <div class="lb-kicker">Q6 &nbsp; / &nbsp; ${state.saved?'BEST RUN':'REPLAY'} <span>${d.rally?.stage.name??d.relay?.show.title??(d.mode==='duel'?d.challenge.title:d.mode==='time'?'Time trial':freeway?'Free roam':'Port circuit')}</span></div>
      ${action('photo','Photo','camera','lb-ph-entry lb-replay-photo')}
      <div class="lb-scrub">
        <button data-act="toggle" class="lb-action lb-ghost"><i data-ico="pause"></i><i data-ico="play"></i><span>Pause</span></button>
        <input type="range" data-playhead min="0" max="${tape.seconds}" step=".01" value="${tape.position}" aria-label="Replay time">
        <output data-time>${sec(tape.position)}</output>
        ${action('rate','1×','again','lb-ghost')}
        ${action('camera','View','camera','lb-ghost')}
        ${action('back',state.saved?'Pass':'Result','back','lb-ghost')}
      </div></div>`;
    break;
  }
  case 'drive':{
    ui.innerHTML=driving(touch,state.pad,freeway)+
      (!d.pair&&d.mode==='duel'?action('bank','Bank passes','flag','lb-collect','hidden'):'');
    syncDrive(ui,d,opt);
    break;
  }
  case 'home':{
    ui.innerHTML=phone(page,launcher(p),nightTime(d.clock));
    break;
  }
  case 'pass':{
    title='Nami Pass';intro='Mountain stage   /   20 bends';
    body=programme(p,slot,action,state.saved);
    break;
  }
  case 'pause':{
    title='Paused';
    intro=d.road.district(d.s)+'  /  '+(freeway&&!d.freeway?.sprint?'Free roam':sec(d.freeway?.sprint?d.time-d.freeway.sprint.start:d.time));
    body=`${action('resume','Resume','play','lb-go')}
      ${freeway?action('map','Map','map'):''}
      ${d.mode==='cruise'?action('bank','Bank '+money(d.earned),'flag'):action('restart','Restart'+(d.fee?' · keep stake':''),'again')}
      ${d.rivalFinish&&!d.pair?action('bank','Bank '+money(d.earned)+' and end race','flag'):''}
      ${action('photo','Photo mode','camera')}
      ${action('settings','Settings','settings')}${action('help','Controls','pad')}
      ${action('home',d.fee?'Forfeit '+money(d.fee)+' and leave':d.earned?'Leave without '+money(d.earned):'Main menu','back')}`;
    break;
  }
  case 'settings':{
    title='Settings';intro='Cockpit setup';
    body=`<h3>Driving</h3>
      ${field('response','Steering response',opt.response,.5,1.6,.05)}
      ${chooser('Camera','cam',['Chase','Low','Cabin','Bumper'],opt.cam)}
      ${chooser('Speed','units',['KM/H','MPH'],opt.units)}
      ${chooser('Free roam','outbound',['North','South'],opt.outbound)}
      <h3>Sound</h3>
      ${field('mix','Effects',opt.mix)}${field('music','Music',opt.music)}
      <div class="lb-choice lb-presets" role="group" aria-label="Radio presets"><b>Radio</b>
       <div>${presets(p).map(i=>`<button data-act="station-${i}" aria-pressed="${opt.station===i}"><small>P${i+1}</small>${stations[i]}</button>`).join('')}</div>
      </div>
      <h3>Picture <span class="lb-resolution" data-display></span></h3>
      ${chooser('UI size','uiScale',['Small','Normal','Large'],opt.uiScale)}
      ${chooser('Graphics','quality',['Fast','High','Ultra'],opt.quality)}
      ${field('motion','Motion',opt.motion)}${field('bloom','Bloom',opt.bloom,0,1.65)}
      ${field('retro','Tape texture',opt.retro)}${field('wet','Wet roads',opt.wet)}
      ${field('exposure','Exposure',opt.exposure,.35,1.65)}
      ${action('reset-opt','Restore defaults','again')}`;
    break;
  }
  case 'frequency':{
    title='Radio relay';intro='Night shift  /  Port transmitters';
    body=schedule(p,slot,opt.units,action);break;
  }
  case 'list':{
    title='Race list';intro='Port circuit    /    '+money(p.cash);
    body=`<div class="lb-drivers" role="group" aria-label="Rivals">
      ${drivers.map((x,i)=>`<button data-act="rival-${i}" aria-pressed="${i===selected}" ${i>p.beaten?'disabled':''}>
        ${raceNumber(i)}<b>${x.name}</b><span>${x.title}</span>
        <strong>${i>p.beaten?'Beat '+drivers[i-1].name:(x.distance/1000).toFixed(2)+' km'}</strong>
      </button>`).join('')}
     </div>
     <div class="lb-ticket">
      <div class="lb-message">${portrait(selected)}
       <blockquote>“${item.line}”<cite>${item.name} &nbsp; / &nbsp; Orca 32T</cite></blockquote>
      </div>
      <div class="lb-airline"><b>${route.district(item.start)}</b><span></span><b>${route.district(item.start+item.distance)}</b></div>
      <div class="lb-bounty">Stake ${money(Math.min(p.cash,item.stake))} <strong>Prize ${money(item.stake)}</strong></div>
      ${p.records[selected]?'<div class="lb-bounty">Personal best <b>'+sec(p.records[selected])+'</b></div>':''}
     </div>
     ${action('race',raceLabel(p,selected),'arrow','lb-go')}`;
    break;
  }
  case 'tune':{
    title='Garage';intro='North Quay  /  Bay 06';body=garage(p,opt.units);
    break;
  }
  case 'help':{
    title='Controls';intro='Driver’s handbook';
    body=guide();
    break;
  }
  case 'result':{
    if(d.rally){
      intro=d.rally.stage.name+'   /   '+d.rally.stage.arrive;
      title=d.won?seals[rank(d.rally.stage,d.time,d.rally.line)]+' finish':'Stage complete';
      body=finishCard(d,p,tape.available,action);
      break;
    }
    if(d.pair){
      const r=d.pair;
      title=d.won?'In sync':'Out of step';intro='Pair run  /  '+d.challenge.name;
      body=`${d.unlocked?'<div class="lb-reward"><b>HIGH WATER &nbsp; / &nbsp; 88.7 FM</b><small>Nao added the rooftop set to your car radio.</small></div>':''}<div class="lb-receipt">
       <b>${sec(d.time)}</b><strong>${d.record?'Pair best':d.challenge.title}</strong>
       <div>Lead exchanges<span>${r.sets} / ${r.need}</span></div>
       <div>Longest clean streak<span>${r.best} ${r.best===1?'hold':'holds'}</span></div>
       <div>Pair bonus<span>+${money(d.reward-d.earned)}</span></div>
       <div>Pass earnings<span>+${money(d.earned)}</span></div>
       <div>Balance<span>${money(p.cash)}</span></div></div>
       ${d.unlocked?action('station-3','Tune in to High Water','radio','lb-go'):''}
       ${action('restart','Run again','again',d.unlocked?'':'lb-go')}
       ${tape.available?action('replay','Watch replay','play'):''}
       ${action('returnRoof','Back to Overlook 07','walk')}${action('home','Main menu','back')}`;
      break;
    }
    if(d.relay){
      title=d.won?'On the air':'Signal lost';intro=d.relay.show.title+'  /  88.7 FM';
      body=recap(d,p,action,opt.units)+(tape.available?action('replay','Watch replay','play'):'')+action('home','Main menu','back');
      break;
    }
    title=d.mode==='duel'?(d.unlocked?'Harbour crown':d.won?'First home':'Second home'):d.mode==='time'?'Lap complete':'Parked up';
    intro=d.mode==='duel'?d.challenge.title+'  /  '+d.challenge.name:d.mode==='time'?'Harbour time trial':freeway?'Free roam':'Port circuit';
    const again=d.mode==='duel'?raceLabel(p,d.id):'Run again';
    if(d.retired)title='Retired';
    const quote=d.mode==='duel'?d.won?'Stake returned':'Stake lost':'Passed';
    const val=d.mode==='duel'?money(d.fee):String(d.passes);
    const fares=d.freeway?.fares??0,net=d.reward-d.fee-fares;
    body=`${d.unlocked?'<div class="lb-reward"><b>IBIS M36 &nbsp; / &nbsp; KEYS RECEIVED</b><small>Mid-engine, wider track and two turbos. Touring aero is now available in the garage.</small></div>':''}<div class="lb-receipt">
     <b>${d.retired?'DNF':sec(d.time)}</b><strong>${d.record?'Personal best':(d.distance/1000).toFixed(2)+' km'}</strong>
     ${d.mode==='duel'?'<div>'+d.challenge.name+'<span data-rival-time>'+(d.rivalFinish?sec(d.rivalFinish):Math.ceil(d.start+d.goal-d.rivalS)+' m left')+'</span></div>':''}
     <div>${quote}<span>${val}</span></div><div>Pass earnings<span>+${money(d.earned)}</span></div>
     <div>Close passes &nbsp; / &nbsp; best chain<span>${d.close} &nbsp; / &nbsp; ×${d.best}</span></div>
     ${fares?'<div>Roadside recovery<span>−'+money(fares)+'</span></div>':''}
     <div>Net earnings<span>${net<0?'−':'+'}${money(Math.abs(net))}</span></div>
     <div>Balance<span>${money(p.cash)}</span></div></div>
     ${d.unlocked?action('tune','See the Ibis','garage','lb-go'):d.won&&d.mode==='duel'&&d.id<drivers.length-1?action('next',raceLabel(p,d.id+1),'arrow','lb-go'):action('restart',again,'again','lb-go')}
     ${tape.available?action('replay','Watch replay','play'):''}
     ${d.unlocked?action('restart',again,'again'):action('tune','Garage','garage')}${action('home','Main menu','back')}`;
    break;
  }
 }
 if(title){
   const isOverlay=page==='pause'||page==='result';
   const tools=page==='pause'||(!resume&&page!=='result'&&page!=='tune')?'':`<div class="lb-bar">
    ${!isOverlay&&resume?'<p class="lb-rest">Drive paused</p>':''}
    ${page==='tune'?action('walk',p.carry>=0?'Deliver':'Walk','walk','lb-foot-button'):''}
    ${page==='tune'||page==='result'?action('photo','Photo','camera','lb-ph-entry'):''}
   </div>`;
   const art=page==='pass'?dawn:page==='frequency'?air:undefined;
   const programmePage=page==='list'||page==='frequency'||page==='pass';
   const sheet=programmePage?'lb-programme':page==='tune'?'lb-work':'';
   ui.innerHTML=phone(page,`<section class="lb-sheet ${sheet}" aria-label="${title}">
    ${tools}
    <header class="lb-heading">
      ${art?`<img src="${art}" alt="" draggable="false">`:''}
      <div class="lb-kicker">${intro}</div>
      <h2>${title}</h2>
    </header>
    <div class="lb-rows">${body}</div>
   </section>`,nightTime(d.clock));
 }
 if(page!=='drive'&&page!=='replay')bindPhone(ui);
 if(!ui.hasAttribute('data-enter')&&prior){
   const current=ui.querySelector<HTMLButtonElement>('[data-act="'+prior+'"]');
   // A purchase can finish the last available part. Keep pad navigation
   // in the workshop instead of letting the next confirm activate Back.
   if(current?.disabled&&state.pad&&prior.startsWith('part-')){
     const options=Array.from(ui.querySelectorAll<HTMLButtonElement>('.lb-tune button'));
     const at=options.indexOf(current);
     const nearest=options.slice(at+1).find(b=>!b.disabled)??options.slice(0,at).reverse().find(b=>!b.disabled);
     nearest?.focus({preventScroll:true});
   }else current?.focus({preventScroll:true});
 }
 if(page==='help')bindGuide(ui);
 if(page==='result'&&state.pad)ui.querySelector<HTMLElement>('.lb-go')?.focus();
 if(page==='settings'){
   for(const input of ui.querySelectorAll<HTMLInputElement>('[data-opt]')){
     const showValue=()=>{
       const n=input.valueAsNumber;
       input.style.setProperty('--lb-fill',100*(n-Number(input.min))/(Number(input.max)-Number(input.min))+'%');
       input.setAttribute('aria-valuetext',Math.round(n*100)+'%');
       if(input.dataset.opt==='motion')ui.toggleAttribute('data-quiet',!n);
     };
     showValue();
     input.oninput=showValue;
   }
 }
 for(const node of ui.querySelectorAll<HTMLElement>('[data-ico]'))node.replaceWith(icon(icons[node.dataset.ico!],18));
}
