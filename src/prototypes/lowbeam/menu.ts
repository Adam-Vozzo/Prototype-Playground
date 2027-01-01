import {route} from './route.ts';
import { canPaint,colours,swatch } from './on-foot/calls.ts';
import {programme,finishCard} from './ridge/menu.ts';
import {seals,rank} from './ridge/rally.ts';
import { Mountain, Footprints, ChevronsDown, Camera, ChevronRight, Pause, Volume2, Wrench, Flag, Radio, ArrowLeft, Play, RotateCcw, SlidersHorizontal, Gamepad2, Trophy } from 'lucide';
import { icon, type IconNode } from '../../lib/icon.ts';
import {recap,schedule} from './air-menu.ts';
import { drivers, presets, sec, upgrades,hasCar, type Drive, type Profile } from './drive.ts';
import { models } from './chassis.ts';
import { partBenefit } from './parts.ts';
import type { Tape } from './tape.ts';
import { stations } from './sound.ts';
import type { Options } from './world.ts';

export type Page='home'|'list'|'frequency'|'pass'|'tune'|'settings'|'help'|'drive'|'pause'|'result'|'replay';
type State={page:Page;tape:Pick<Tape,'available'|'seconds'|'position'>;saved:boolean;resume:boolean;d:Drive;opt:Options;profile:Profile;selected:number;slot:number;touch:boolean};
const money=(amount:number)=>'¥'+Math.round(amount).toLocaleString('en-US');
const raceLabel=(p:Profile,id:number)=>'Race '+drivers[id].name+' · '+money(Math.min(p.cash,drivers[id].stake));
export const paints=colours.map(x=>x[1]);
const icons:Record<string,IconNode>={mountain:Mountain,walk:Footprints,camera:Camera,play:Play,arrow:ChevronRight,settings:SlidersHorizontal,back:ArrowLeft,garage:Wrench,
 rear:ChevronsDown,radio:Radio,flag:Flag,pause:Pause,sound:Volume2,again:RotateCcw,pad:Gamepad2,cup:Trophy};
const action=(a:string,txt:string,ic:string,cls='',extra='')=>
 `<button class="lb-action ${cls}" data-act="${a}" ${extra}><i data-ico="${ic}"></i><span>${txt}</span></button>`;
const field=(key:keyof Options,label:string,v:number,min=0,max=1,step=.01)=>
 `<label class="lb-slider"><span>${label}</span><input aria-label="${label}" type="range" min="${min}" max="${max}" value="${v}" step="${step}" data-opt="${key}"><output>${Math.round(v*100)}%</output></label>`;
const chooser=(title:string,act:string,values:string[],v:number)=>
 `<div class="lb-choice"><b>${title}</b><div>${values.map((x,i)=>`<button data-act="${act}-${i}" aria-pressed="${i===v}">${x}</button>`).join('')}</div></div>`;
const garage=(p:Profile,units:number)=>`
 <div class="lb-tune">
 <div class="lb-models">${models.map((m,i)=>`<button aria-pressed="${p.car===i}" data-act="model-${i}" ${hasCar(p,i)?'':'disabled'}>
 <b>${m.name}</b><small>${hasCar(p,i)?m.layout:i===2?'Radio relay':'Beat Rei'}</small></button>`).join('')}</div>
 <div class="lb-samples">${colours.map(([name,value],i)=>!canPaint(p,i)?'':`<button style="--chip:${swatch(value)}" aria-pressed="${p.paint===value}" title="${name}" aria-label="Paint ${name}" data-act="paint-${i}"></button>`).join('')}</div>
 ${chooser('Aero','wing',p.beaten>=drivers.length?['Clean','Street','Circuit','Touring']:['Clean','Street','Circuit'],p.wing)}
 ${chooser('Wheels','rims',['Silver','Bronze','Dark'],p.rims)}
 ${chooser('Graphics','livery',['Plain','Stripe','Works'],p.livery)}
 <label class="lb-plate">Number plate<input aria-label="Number plate" inputmode="numeric" pattern="[0-9]*" maxlength="4" value="${p.plate}"></label>
 <h3>Parts <small>${money(p.cash)}</small></h3>
 ${upgrades.map((u,i)=>{
  const level=p.upgrades[i],cost=u.cost[level];
  return `<button class="lb-part" data-act="part-${i}" ${!cost||cost>p.cash?'disabled':''}>
     <strong>${u.name} <small>${level}/3</small></strong><span>${cost?money(cost):'Fitted'}</span><em>${u.text}</em><small>${partBenefit(p,i,units)}</small></button>`;
 }).join('')}
 </div>`;
const controls=[
 ['Accelerate','W / ↑','RT'],['Steer','A D / ← →','Stick'],['Brake','S / ↓','LT'],['Boost','Shift','A'],
 ['Handbrake','Space','X'],['Camera','C','Y'],['Look back','Hold Q','Hold LB'],['Radio','R','D-pad →'],['Pause','Esc','Start']
];

export function renderMenu(ui:HTMLElement,state:State) {
 const {page,d,opt,profile:p,selected,slot,touch,resume,tape}=state;
 const nextId=Math.min(p.beaten,drivers.length-1),next=drivers[nextId];
 const item=drivers[selected];
 let body='',title='',intro='';
 const back=action('back','Back','back','lb-back');
 switch(page){
  case 'replay':{
    ui.innerHTML=`<div class="lb-reel">
      <div class="lb-kicker">Q6 &nbsp; / &nbsp; ${state.saved?'BEST RUN':'REPLAY'} <span>${d.rally?.stage.name??d.relay?.show.title??(d.mode==='duel'?d.challenge.title:d.mode==='time'?'Time trial':'Free drive')}</span></div>
      ${action('photo','Photo','camera','lb-ph-entry lb-replay-photo')}
      <div class="lb-scrub">
        ${action('toggle','Pause','pause','lb-ghost')}
        <input type="range" data-playhead min="0" max="${tape.seconds}" step=".01" value="${tape.position}" aria-label="Replay time">
        <output data-time>${sec(tape.position)}</output>
        ${action('rate','1×','again','lb-ghost')}
        ${action('camera','View','camera','lb-ghost')}
        ${action('back',state.saved?'Pass':'Result','back','lb-ghost')}
      </div></div>`;
    break;
  }
  case 'drive':{

    ui.innerHTML=`<div class="lb-tools">${action('radio','Radio','radio','lb-ghost')}${action('','Rear','rear','lb-ghost','data-hold="rear" aria-label="Hold for rear view" title="Hold for rear view (Q)"')}${action('camera','View','camera','lb-ghost')}${action('pause','Pause','pause','lb-ghost')}</div>
    ${!d.pair&&d.mode==='duel'?action('bank','Bank passes','flag','lb-collect','hidden'):''}
    <div class="lb-hands" ${touch?'':'hidden'}>
      <div><button data-hold="L" aria-label="Steer left">L</button><button data-hold="R" aria-label="Steer right">R</button><button data-hold="hand" aria-label="Handbrake">Slide</button></div>
      <div><button data-hold="boost" aria-label="Boost">Boost</button><button data-hold="brake">Brake</button><button data-hold="gas">Gas</button></div>
    </div>
    <div class="lb-coach" ${touch?'hidden':''}>WASD&nbsp; Drive &nbsp; / &nbsp; Shift&nbsp; Boost &nbsp; / &nbsp; Space&nbsp; Slide &nbsp; / &nbsp; C&nbsp; View &nbsp; / &nbsp; Q&nbsp; Look back</div>`;
    break;
  }
  case 'home':{
    ui.innerHTML=`<div class="lb-home">
       <div class="lb-marque"><div class="lb-stamp"><b>06</b> NORTH QUAY <span></span> <time>02:17 AM</time></div>
         <h1>LOW<span>BEAM</span></h1><div class="lb-line"><b>深夜高速</b><span></span> PORT CIRCUIT</div>
       </div>
       <div class="lb-primary">
        <div class="lb-meet"><span>${next.title}</span> <b>Prize ${money(next.stake)}</b></div>
        ${action('quick',raceLabel(p,nextId)+' <small>Balance '+money(p.cash)+'</small>','arrow','lb-go')}
        <div class="lb-pair">${action('list','Race list','flag')}${action('tune','Garage','garage')}</div>
        <div class="lb-pair">${action('cruise','Free drive','play')}${action('time','Time trial','cup')}</div>
        <div class="lb-pair lb-outings">${action('frequency','Radio relay','radio','lb-air-go')}${action('overlook','Car meet','walk','lb-deck-go')}</div>
        ${action('pass','Nami Pass <small>Dawn &nbsp; / &nbsp; 6 km</small>','mountain','lb-pass-go')}
       </div>
       <div class="lb-options">${action('settings','Settings','settings','lb-ghost')}${action('help','Controls','pad','lb-ghost')}</div>
       <div class="lb-ident">KOGANE <b>${models[p.car].name}</b> <span>/</span> ${money(p.cash)}</div>
    </div>`;
    break;
  }
  case 'pass':{
    title='Nami Pass';intro='Mountain stage   /   20 bends';
    body=programme(p,slot,action,state.saved);
    break;
  }
  case 'pause':{
    title='Pulled over';
    intro=d.road.district(d.s)+'  /  '+sec(d.time);
    body=`${action('resume','Resume','play','lb-go')}${d.mode==='cruise'?action('bank','Bank '+money(d.earned),'flag'):action('restart','Restart'+(d.fee?' · keep stake':''),'again')}
      ${d.rivalFinish?action('bank','Bank '+money(d.earned)+' and end race','flag'):''}
      ${action('photo','Photo mode','camera')}${action('settings','Settings','settings')}${action('help','Controls','pad')}${action('home',d.fee?'Forfeit '+money(d.fee)+' and leave':'Back to meet','back')}`;
    break;
  }
  case 'settings':{
    title='Settings'; intro='Playback and display';
    body=`${field('mix','Effects',opt.mix)}${field('music','Music',opt.music)}
      <div class="lb-choice lb-presets"><b>Radio</b><div>${presets(p).map(i=>`<button data-act="station-${i}" aria-pressed="${opt.station===i}">${stations[i]}</button>`).join('')}</div></div>
      ${chooser('Graphics','quality',['Fast','High','Ultra'],opt.quality)}
      ${chooser('Camera','cam',['Chase','Low','Cabin','Bumper'],opt.cam)}
      ${chooser('Speed','units',['KM/H','MPH'],opt.units)}
      ${field('motion','Motion',opt.motion)}${field('bloom','Bloom',opt.bloom,0,1.65)}
      ${field('retro','Tape texture',opt.retro)}${field('wet','Wet roads',opt.wet)}${field('exposure','Exposure',opt.exposure,.35,1.65)}
      ${action('reset-opt','Restore defaults','again')}`;
    break;
  }
  case 'frequency':{
    title='Radio relay';intro='Night shift  /  Port transmitters';
    body=schedule(p,slot,opt.units,action);break;
  }
  case 'list':{
    title='Race list';intro='Harbour line  /  '+money(p.cash);
    body=`<div class="lb-drivers">${drivers.map((x,i)=>`<button data-act="rival-${i}" aria-pressed="${i===selected}" ${i>p.beaten?'disabled':''}>
      <small>0${i+1}</small> <b>${x.title}</b><span>${x.name}</span><strong>${i>p.beaten?'Locked':(x.distance/1000).toFixed(2)+' km'}</strong></button>`).join('')}</div>
      <div class="lb-ticket"><span>${route.district(item.start)} to ${route.district(item.start+item.distance)}</span>
      <blockquote>“${item.line}”</blockquote>
      <div>Stake ${money(Math.min(p.cash,item.stake))} <strong>Prize ${money(item.stake)}</strong></div>
      ${p.records[selected]?'<div>Best '+sec(p.records[selected])+'</div>':''}</div>
      ${action('race',raceLabel(p,selected),'arrow','lb-go')}`;
    break;
  }
  case 'tune':{
    title='Garage';intro='North Quay  /  Bay 06';body=garage(p,opt.units);
    break;
  }
  case 'help':{
    title='Controls';intro='Keyboard  /  Controller';
    body=`<div class="lb-manual">${controls.map(([k,v,j])=>`<div><span>${k}</span><b>${v}</b><i>${j}</i></div>`).join('')}
      <p>Steer into each bend. Lift before sharp turns and aim for the opening between cars.</p>
      <p>Slip behind traffic or pass close to fill boost. Keep the heat needle out of the red.</p>
      <p>Press F while driving or open Photo mode from a pause, replay or the garage. Tap to focus, drag to orbit and press P to save a PNG.</p>
      <p>Choose Walk in the garage. Move with WASD, drag or use arrows to look and press E to interact. C crouches. The drinks machine has three deliveries for the night crew.</p>
      <p>Time trial saves a ghost after your first full circuit. Watch for the blue car and your time gap. A faster lap replaces the record.</p>
      <p>Nami Pass has two stages. Brake before the tight bends. Take the inside line at speed without touching a rail for a clean apex. Seven in time earns bronze and a radio preset.</p>
      <p>Radio relay is free. Look for the lit arrows over a lane. Cross under the arrow for signal and boost, then finish before the deadline.</p>
      <p>Car meet takes you to Overlook 07 on foot. Press G for directions, E to talk or F for photos. Drive together to unlock a fourth radio preset.</p>
      <p>Beat a rival to win their stake and meet the next driver. Free drive lets you earn cash without a bet. Pause to bank your passes.</p></div>`;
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
      body=recap(d,p,action,opt.units)+(tape.available?action('replay','Watch replay','play'):'')+action('home','Back to meet','back');
      break;
    }
    title=d.mode==='duel'?(d.unlocked?'Harbour crown':d.won?'First home':'Second home'):d.mode==='time'?'Lap complete':'Parked up';
    intro=d.mode==='duel'?d.challenge.title+'  /  '+d.challenge.name:d.mode==='time'?'Harbour time trial':'Free drive';
    const again=d.mode==='duel'?raceLabel(p,d.id):'Run again';
    if(d.retired)title='Retired';
    const quote=d.mode==='duel'?d.won?'Stake returned':'Stake lost':'Passed';
    const val=d.mode==='duel'?money(d.fee):String(d.passes);
    body=`${d.unlocked?'<div class="lb-reward"><b>IBIS M36 &nbsp; / &nbsp; KEYS RECEIVED</b><small>Mid-engine, wider track and two turbos. Touring aero is now available in the garage.</small></div>':''}<div class="lb-receipt">
     <b>${d.retired?'DNF':sec(d.time)}</b><strong>${d.record?'Personal best':(d.distance/1000).toFixed(2)+' km'}</strong>
     ${d.mode==='duel'?'<div>'+d.challenge.name+'<span data-rival-time>'+(d.rivalFinish?sec(d.rivalFinish):Math.ceil(d.start+d.goal-d.rivalS)+' m left')+'</span></div>':''}
     <div>${quote}<span>${val}</span></div><div>Pass earnings<span>+${money(d.earned)}</span></div>
     <div>Close passes &nbsp; / &nbsp; best chain<span>${d.close} &nbsp; / &nbsp; ×${d.best}</span></div>
     <div>Net earnings<span>${d.reward-d.fee<0?'−':'+'}${money(Math.abs(d.reward-d.fee))}</span></div>
     <div>Balance<span>${money(p.cash)}</span></div></div>
     ${d.unlocked?action('tune','See the Ibis','garage','lb-go'):d.won&&d.mode==='duel'&&d.id<drivers.length-1?action('next',raceLabel(p,d.id+1),'arrow','lb-go'):action('restart',again,'again','lb-go')}
     ${tape.available?action('replay','Watch replay','play'):''}
     ${d.unlocked?action('restart',again,'again'):action('tune','Garage','garage')}${action('home','Back to meet','back')}`;
    break;
  }
 }
 if(title){
   const isOverlay=page==='pause'||page==='result';
   ui.innerHTML=`<section class="lb-sheet ${page==='tune'?'lb-work':''}">
    ${page==='tune'||page==='result'?action('photo','Photo','camera','lb-ph-entry lb-panel-photo'):''}
    ${page==='tune'?action('walk',p.carry>=0?'Deliver':'Walk','walk','lb-ph-entry lb-panel-photo lb-foot-button'):''}
    ${isOverlay?'':back}<div class="lb-kicker">${intro}</div><h2>${title}</h2>
    <div class="lb-rows">${body}</div>${!isOverlay&&resume?'<p class="lb-rest">Drive paused</p>':''}</section>`;
 }
 for(const node of ui.querySelectorAll<HTMLElement>('[data-ico]'))node.replaceWith(icon(icons[node.dataset.ico!],17));
}
