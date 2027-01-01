import {h} from '../../lib/dom';
import {fmt,peaks} from './catalogue.ts';
import {addresses} from './nightpost.ts';
import {districts} from './town.ts';
import {sections} from './yard.ts';
import {shiftArt} from './shiftart.ts';
import type {Receipt} from './shift.ts';
import type {Foundry} from './world.ts';

const units=(n:number,label:string)=>fmt(n)+' '+label+(n===1?'':'s');
const sum=(v:number[])=>v.reduce((total,n)=>total+n,0);
function time(seconds:number){
  const d=Math.floor(seconds/86400),h=Math.floor(seconds/3600)%24,m=Math.floor(seconds/60)%60;
  if(d)return fmt(d)+'d'+(h?' '+h+'h':'');
  if(h)return h+'h'+(m?' '+m+'m':'');
  return m+'m'+(seconds%60?' '+seconds%60+'s':'');
}
function biggest(before:number[],after:number[]){
  let winner=-1;
  let gain=0;
  for(let i=0;i<before.length;i++){
    const n=after[i]-before[i];
    if(n>gain){gain=n;winner=i;}
  }
  return winner;
}

// Where the crew actually made progress. It stays true if the player has
// spent the gold, claimed the gifts or even recast since the last shift.
function account(r:Receipt){
  const a=r.before,b=r.after;
  const mail=biggest(a.letters,b.letters);
  const town=biggest(a.streets,b.streets);
  const yard=r.slowest===-1?biggest(a.sections,b.sections):r.slowest;
  const rows:[string,string,string][]=[];
  const row=(label:string,from:number,to:number,unit='')=>rows.push([label,fmt(from)+unit,fmt(to)+unit]);
  let note='';
  if(yard>=0){
    const name=sections[yard].name;
    row(name,a.sections[yard],b.sections[yard],'%');
    const finished=b.sections.every(x=>x===100);
    note=finished?'The last lift finished the Bellship.':
      r.slowest<0?'The last loads were on the lift.':'The '+name.toLowerCase()+' had the furthest to go.';
  }
  if(town>=0){
    const street=districts[town];
    row('Buildings',sum(a.streets),sum(b.streets));
    if(!note)note=street.name+' finished the '+street.jobs[b.streets[town]-1]+'.';
  }
  if(mail>=0){
    const count=sum(b.letters)-sum(a.letters),from=b.letters[mail]-a.letters[mail];
    const name=addresses[mail].name;
    row(name+' mail',a.letters[mail],b.letters[mail]);
    if(!note)note=from===count?name+' sent '+units(count,'new letter')+'.':
      name+' sent '+fmt(from)+' of '+fmt(count)+' new letters.';
  }
  if(r.choices.length<peaks.length){
    row('Peaks ready',a.ready,b.ready);
    if(!note&&b.ready>a.ready){
      const last=peaks[r.choices.length+b.ready-1];
      note='Your crew reached '+last.name+' and left every gift for you.';
    }
  }
  row('Heap',a.waiting,b.waiting);
  return {rows,note,mail,town,yard};
}

function lead(w:Foundry,r:Receipt){
  if(w.dawns!==r.dawns)return 'From climb '+fmt(r.dawns+1)+'.';
  if(w.ready)return w.canPeal
    ?'Peal before waking '+w.goal.name+'. Each peak refills Peal.'
    :'Wake '+w.goal.name+' to fill Peal.';
  if(w.yard.ready)return 'Launch your Bellship at the dock.';
  const t=w.journey.town;
  if(t.hasMail&&t.post.unread)return 'Visit Night Post to open '+units(t.post.unread,'letter')+'.';
  if(!w.levels.ram&&!w.relayActive)return 'Hire a ringer to keep the bell going while you’re away.';
  if(w.yard.working&&w.yard.slowest>=0){
    const part=sections[w.yard.slowest];
    return part.source+' supply the '+part.name.toLowerCase()+'.';
  }
  if(w.won&&!w.yard.open)return 'Open the shipyard at Dawnspire.';
  if(w.journey.launches&&!t.started)return 'Choose a street in Bellwick to start building.';
  if(w.canPeal)return 'A Peal now is worth '+fmt(w.pealGold)+' gold.';
  if(w.railway&&!w.gate)return 'Turn on Load train to reserve drops for freight.';
  return '';
}

export function showReceipt(w:Foundry,r:Receipt){
  const {rows,note,mail,town,yard}=account(r);
  const clue=lead(w,r);
  const table=h('table',{'aria-label':'Work during the last shift'},
    h('thead',{},h('tr',{},...['Work','Before','Return'].map(t=>h('th',{scope:'col'},t)))),
    h('tbody',{},...rows.map(([label,a,b])=>h('tr',{},
      h('th',{scope:'row'},label),h('td',{},a),h('td',{},b)))));
  const stats=[units(r.hits,'strike'),fmt(r.delivered)+' delivered'];
  if(r.trains)stats.push(units(r.trains,'train'));
  return h('section',{class:'cf-shift-body','aria-label':'Last shift'},
    h('div',{class:'cf-shift-head'},
      shiftArt(r,mail,town>=0,yard>=0),
      h('header',{},h('strong',{},'+'+fmt(r.gold)+' gold'),h('span',{},time(r.seconds)+' worked')),
      h('div',{},stats.join(' · ')),
      r.away>r.seconds&&h('small',{},time(r.away)+' away · 8h work limit')),
    h('div',{class:'cf-shift-results'},table,
      note&&h('p',{},note),
      clue&&h('p',{class:'cf-shift-clue'},clue)));
}
