import { models } from '../chassis.ts';
import { drivers, hasCar, upgrades, type Profile } from '../drive.ts';
import { canPaint, colours, swatch } from '../on-foot/calls.ts';
import { partBenefit } from '../parts.ts';

export const money=(amount:number)=>'¥'+Math.round(amount).toLocaleString('en-US');
export function chooser(title:string,act:string,values:string[],value:number){
 return `<div class="lb-choice" role="group" aria-label="${title}">
   <b>${title}</b><div>${values.map((name,i)=>
    `<button data-act="${act}-${i}" aria-pressed="${i===value}">${name}</button>`
   ).join('')}</div>
 </div>`;
}

// Side elevations cut as single-colour vinyl to read at 75 px.
const outlines=[
 'M7 33L8 20L4 18V14L26 15L49 6Q59 4 74 6L98 17L122 21L127 26L128 34H113C113 17 89 17 89 34H43C43 17 19 17 19 34ZM39 16L52 8H62V16ZM66 8H73L92 17L66 16Z',
 'M4 32V22L16 16L40 14L57 7Q64 5 75 6L98 16L124 24L129 31L127 34H114C114 17 90 17 90 34H42C42 17 18 17 18 34ZM49 15L58 9L64 8V16ZM68 8L74 8L92 17L68 16ZM45 22L55 23L47 30Z',
 'M16 33V20L25 8L23 5L68 4Q77 5 93 18L113 22L117 32L114 34H109C109 17 86 17 86 34H49C49 17 25 17 25 34ZM28 9L56 8V17H23ZM60 8H70L87 18L60 17Z'
];
function silhouette(id:number){
 const rings=(id===2?[37,97]:id===1?[30,102]:[31,101]).map(x=>
  `<circle cx="${x}" cy="33" r="6.5" fill="none" stroke="currentColor" stroke-width="5"/>`
 ).join('');
 return `<svg viewBox="0 0 132 44" aria-hidden="true" class="lb-elevation">
   <path fill="currentColor" fill-rule="evenodd" d="${outlines[id]}"/>${rings}</svg>`;
}

function modelsInBay(p:Profile){
 return models.map((model,i)=>{
   const open=hasCar(p,i);
   return `<button aria-pressed="${p.car===i}" data-act="model-${i}" ${open?'':'disabled'}>
     ${silhouette(i)}
     <b>${model.name}</b>
     <small>${open?model.layout:i===2?'Win Soundcheck':'Beat Rei'}</small>
   </button>`;
 }).join('');
}

function parts(p:Profile,units:number){
 return upgrades.map((part,i)=>{
   const level=p.upgrades[i],cost=part.cost[level],buy=cost&&cost<=p.cash;
   const status=cost?money(cost):'Fitted';
   const short=cost&&!buy?' · Short '+money(cost-p.cash):'';
   const stages=Array.from({length:3},(_,j)=>`<i ${j<level?'class="lb-lit"':''}></i>`).join('');
   return `<button class="lb-part" data-act="part-${i}" ${buy?'':'disabled'}>
     <strong>${part.name}<small>${level}/3</small><span aria-hidden="true">${stages}</span></strong>
     <b>${status}</b>
     <span>${part.text}${short}</span>
     <small>${partBenefit(p,i,units)}</small>
   </button>`;
 }).join('');
}

export function garage(p:Profile,units:number){
 const chosen=colours.find(([,code])=>p.paint===code)?.[0]??'Custom';
 const paint=colours.map(([name,value],i)=>canPaint(p,i)?
   `<button style="--chip:${swatch(value)}" aria-pressed="${p.paint===value}" title="${name}" aria-label="Paint ${name}" data-act="paint-${i}"></button>`:''
 ).join('');
 const aero=p.beaten>=drivers.length?['Clean','Street','Circuit','Touring']:['Clean','Street','Circuit'];
 return `<div class="lb-tune">
   <div class="lb-models" role="group" aria-label="Choose a car">${modelsInBay(p)}</div>
   <h3>Paint <small>${chosen}</small></h3>
   <div class="lb-samples" role="group" aria-label="Body colour">${paint}</div>
   ${chooser('Aero','wing',aero,p.wing)}
   ${chooser('Wheels','rims',['Silver','Bronze','Dark'],p.rims)}
   ${chooser('Graphics','livery',['Plain','Stripe','Works'],p.livery)}
   <label class="lb-plate">Number plate
     <span><small lang="ja" aria-hidden="true">潮浜 354</small>
      <input aria-label="Number plate" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" enterkeyhint="done" value="${p.plate}">
     </span>
   </label>
   <h3>Parts <small>Balance ${money(p.cash)}</small></h3>
   ${parts(p,units)}
 </div>`;
}
