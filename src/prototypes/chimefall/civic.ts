import {h} from '../../lib/dom';
import {hapticTick} from '../../lib/haptics';
import {districts as marks,mark} from './emblems.ts';
import {districts,milestones,signalStart,tripTime,type Town} from './town.ts';
import {TownView,trolley} from './townview.ts';
import {addresses,bagX,carAt,catchAfter,catchLead,passengerPeriod,serviceSpan} from './nightpost.ts';
import {mailTime} from './mailroom.ts';
import {streetX} from './townfield.ts';
import type {Foundry} from './world.ts';
import type {Settings} from './sound.ts';

const txt=(el:HTMLElement,text:string)=>{if(el.textContent!==text)el.textContent=text;};
const control=(name:string,action:()=>void,style='cf-menu')=>h('button',{class:style,type:'button',onclick:action},name);
export type TownCue='consign'|'trolley'|'semaphore'|'confirm'|'unload'|'belfry'|'gala'|
  'plash'|'knead'|'mill'|'escapement'|'pulley'|'rocket'|'service'|'letter'|'dispatch'|'mailready'|'arm'|'pouch';
type Controls={leave:()=>void;post:()=>void;save:()=>void;audio:()=>void;cue:(key:TownCue,x:number,power:number,end?:number)=>void};

export class Civic {
  private root=h('div',{class:'cf-nav cf-town',role:'region','aria-label':'Bellwick'});
  private canvas=h('canvas',{class:'cf-world','aria-hidden':'true'});
  private stage=h('div',{class:'cf-stage'},this.canvas);
  private street=h('strong');
  private tally=h('span');
  private store=h('span');
  private help=h('div',{class:'cf-guide',hidden:true});
  private info=control('?',()=>this.guide());
  private zoom=control('Zoom',()=>this.inspect());
  private mute=control('Mute',()=>{
    this.settings.mute=!this.settings.mute;
    this.act.audio();this.refresh();
  });
  private job=h('span',{class:'cf-order'});
  private status=h('span',{class:'cf-advice'});
  private signal=control('Signal',()=>this.ring(),'cf-dispatch');
  private post=control('Post',()=>this.act.post(),'cf-postoffice');
  private bag=h('button',{type:'button',class:'cf-target cf-catcher',hidden:true,title:'Catch the pouch (F)','aria-label':'Catch the pouch',onclick:()=>this.catch()});
  private ready=false;
  private caught=0;
  private flags=districts.map((q,i)=>{
    const progress=h('span',{class:'cf-price'}),tip=h('span',{class:'cf-effect'});
    const el=h('button',{class:'cf-buy cf-job',type:'button','data-district':i,onclick:()=>this.send(i)},
      h('span',{class:'cf-name'},mark(marks[i]),q.name),progress,tip);
    el.style.setProperty('--cf-work',q.color);
    return {el,progress,tip};
  });
  private w?:Foundry;
  private view?:TownView;
  private parent:HTMLElement;
  private settings:Settings;
  private act:Controls;
  private lastTrip=0;
  private mailTime=0;
  private nextService=0;
  private lastLevel=0;
  private bound=-1;
  private phase=0;
  private age=0;
  private clock=0;
  private zoomed=-1;
  private selected=-1;
  private festivalUntil=0;
  private festivalAt=-100;
  private tip='';
  private until=0;
  constructor(parent:HTMLElement,settings:Settings,act:Controls){
    this.parent=parent;this.settings=settings;this.act=act;
    const title=h('div',{class:'cf-pilot'},this.street,h('div',{},this.tally,this.store));
    const leave=control('Valley',()=>act.leave());
    this.info.setAttribute('aria-label','How to build Bellwick');
    this.info.setAttribute('aria-expanded','false');
    this.stage.append(this.bag);
    this.help.append(h('strong',{},'Build the four bells'),
      h('p',{},'Choose a street to send supplies. A train already on the line finishes its trip. When one bell is built, the next open street takes over.'),
      h('p',{},'Every 240 drops delivered leave one crate of building stone. A street’s favorite sources count double. You keep all the gold.'),
      h('p',{},'Tap the glowing engine or press Space to double its load. Select Zoom or tap a roof for a closer look.'),
      h('p',{},'Each new visit to a region adds a wagon, up to three. A matching companion and every completed bell add another. Buildings stay when you recast.'),
      h('p',{},'Build all four bells and light the islands on a Lantern Run. The Bellship will trade spare crates for letters to power new lamps on the bridge.'),
      h('p',{},'At Clock End, tap the hanging pouch or press F as the last car approaches. Three catches earn an extra letter.'),
      control('Got it',()=>this.guide()));
    this.stage.append(h('div',{class:'cf-hud'},title,this.info,this.zoom,this.mute,leave),this.help);
    this.canvas.addEventListener('click',e=>{
      if(!this.w||!this.view)return;
      const i=this.view.pick(e.clientX,e.clientY,this.w.journey.town);
      if(i===-2)this.ring();
      else if(i>=0)this.inspect(i);
    });
    this.root.append(this.stage,h('div',{class:'cf-dock'},
      h('div',{class:'cf-info'},h('div',{class:'cf-line-work'},this.job,this.status),this.post,this.signal),
      h('div',{class:'cf-shop'},...this.flags.map(f=>f.el))));
  }

  get active(){return !!this.w;}

  open(w:Foundry){
    if(!w.journey.launches)return;
    const t=w.journey.town;
    this.w=w;
    this.clock=this.until=this.festivalUntil=0;
    this.lastTrip=t.trips;this.bound=t.bound;this.phase=t.phase;
    this.lastLevel=t.bound<0?0:t.level(t.bound);
    this.age=t.age;
    this.mailTime=t.post.elapsed;
    this.nextService=0;
    this.caught=t.post.catches;this.ready=false;
    this.festivalAt=-100;
    this.zoomed=-1;
    this.selected=t.next>=0?t.next:t.visits.findIndex(n=>n>0);
    this.help.hidden=true;
    this.info.setAttribute('aria-expanded','false');
    if(document.activeElement instanceof HTMLButtonElement)document.activeElement.blur();
    this.parent.append(this.root);this.parent.classList.add('cf-aboard');
    this.view??=new TownView(this.canvas.getContext('2d',{alpha:false})!);
    this.view.reset();
    this.draw(0);
    this.refresh();
  }
  close(){
    this.w=undefined;
    this.root.remove();
    this.parent.classList.remove('cf-aboard');
  }
  resize(){if(this.w){this.view?.size();this.draw(0);}}
  private guide(){
    this.help.hidden=!this.help.hidden;
    this.info.setAttribute('aria-expanded',String(!this.help.hidden));
    if(!this.help.hidden)this.help.scrollTop=0;
  }
  private note(tip:string,life=3.2){
    this.tip=tip;this.until=life;this.refresh();
  }
  private cue(key:TownCue,x:number,power:number,end?:number){
    const toScreen=(u:number)=>this.view?.audioX(u)??u;
    this.act.cue(key,toScreen(x),power,end===undefined?undefined:toScreen(end));
  }

  private inspect(index=this.selected){
    if(index<0)return;
    this.zoomed=this.zoomed===index?-1:index;
    this.selected=index;
    this.view?.setFocus(this.zoomed);
    this.refresh();
    this.draw(0);
  }

  private send(i:number){
    if(!this.w)return;
    const t=this.w.journey.town,ward=districts[i];
    if(!t.visits[i]){
      this.note('Choose '+ward.gift+'.',4.8);
      return;
    }
    const same=i===t.next;
    this.selected=i;
    if(this.zoomed>=0&&this.zoomed!==i)this.inspect(i);
    if(!t.available(i)){
      if(this.zoomed<0)this.inspect(i);
      this.note(ward.jobs[4]+' · Built');
      return;
    }
    if(same&&this.zoomed<0)this.inspect(i);
    if(!t.send(i))return;
    this.cue('consign',streetX[i],i);
    this.note(ward.bonus+' give 2× stone.');
    this.act.save();
  }

  private ring(){
    if(!this.w)return;
    const t=this.w.journey.town;
    if(t.complete&&this.festivalUntil<=0){
      this.festivalUntil=8;this.festivalAt=t.age;
      if(this.zoomed>=0)this.inspect(this.zoomed);
      this.view?.celebrate(t.age);
      this.cue('gala',streetX[0],0);
      if(!this.settings.reduced)this.cue('rocket',streetX[0],0);
    }else if(t.ring()){
      this.cue('confirm',trolley(t.bound,t.phase).x,t.bound);
      this.act.save();
    } else return;
    if(!this.settings.reduced)hapticTick();
    this.refresh();
  }

  private catch(){
    const t=this.w?.journey.town;
    if(!t?.hasMail||!t.post.catchBag(t.age))return;
    this.cue('arm',bagX,1);
    if(!this.settings.reduced)hapticTick();
    this.act.save();this.refresh();
  }
  key(code:string){
    if(code==='Escape'){if(!this.help.hidden)this.guide();else this.act.leave();}
    else if(code==='Space')this.ring();
    else if(code==='KeyZ')this.inspect();
    else if(code==='KeyF')this.catch();
    else if(code==='KeyN'&&this.w?.journey.town.complete)this.act.post();
    else if(/^Digit[1-4]$/.test(code))this.send(Number(code.slice(-1))-1);
  }

  private advance(t:Town,dt:number){
    const from=this.age;
    this.age=t.age;
    const timely=t.age>from&&t.age-from<.5;
    if(t.trips!==this.lastTrip){
      const i=this.bound;
      this.lastTrip=t.trips;
      if(i>=0&&timely){
        this.view?.unload(i,t.age);
        const level=t.level(i);
        this.cue('unload',streetX[i],level);
        if(level>this.lastLevel){
          this.cue('belfry',streetX[i],i);
          this.note(districts[i].jobs[level-1]+' finished!',2.2);
        }
      }
      this.bound=-1;
    }
    if(t.bound!==this.bound){
      this.bound=t.bound;
      if(t.bound>=0){
        this.lastLevel=t.level(t.bound);
        this.cue('trolley',trolley(t.bound,0).x,t.bound,streetX[t.bound]);
      }
    }
    if(this.phase<signalStart&&t.canRing)this.cue('semaphore',trolley(t.bound,t.phase).x,t.bound);
    if(this.phase<.74&&t.phase>=.74&&t.crates&&timely)this.cue('pulley',streetX[t.bound]+14,t.units);
    this.phase=t.phase;
    this.until=Math.max(0,this.until-dt);
    this.festivalUntil=Math.max(0,8-t.age+this.festivalAt);
    const previous=this.mailTime;
    this.mailTime=t.post.elapsed;
    const caught=t.post.catches>this.caught;
    const ready=t.hasMail&&t.post.canCatch(t.age);
    if(!this.ready&&ready&&timely)this.cue('mailready',bagX,0);
    this.ready=ready;this.caught=t.post.catches;
    if(!timely)return;
    if(caught){
      const earned=this.caught%3===0;
      this.cue('pouch',bagX,earned?2:1);
      this.note(earned?'Extra letter!':'Caught · '+this.caught%3+' of 3',2.6);
      this.act.save();
    }
    if(t.hasMail&&this.festivalUntil<=0&&!this.settings.reduced){
      if(previous>this.mailTime)this.cue('letter',340,t.post.last);
      if(previous<2.5&&this.mailTime>=2.5)this.cue('dispatch',341,t.post.aboard,488);
    }
    // The same clock drives each resident, the train and the fireworks.
    // Crossings on the simulation clock cannot double-fire on high-refresh screens.
    const crosses=(period:number,offset=0)=>Math.floor((from-offset)/period)<Math.floor((t.age-offset)/period);
    const i=this.zoomed;
    if(!this.settings.reduced){
      // On a visit partway through a crossing, pick up the sound at the
      // right carriage. Each short segment can follow a change of viewpoint.
      if(t.complete&&t.age>=this.nextService){
        const phase=t.age%passengerPeriod;
        if(phase>.54&&phase<12.84){
          const span=serviceSpan(phase);
          const where=(at:number)=>carAt(at,t.hasMail)-Math.max(0,(at-2)*(t.hasMail?16:13));
          this.cue('service',where(phase),phase,where(phase+span));
          this.nextService=t.age+Math.min(span,2.52);
        }
      }
      if(i===0&&t.level(i)>=1&&crosses(12))this.cue('plash',streetX[i]-58,1);
      if(i===1&&t.level(i)>=2&&crosses(2*Math.PI,Math.PI/3))this.cue('knead',streetX[i]+20,1);
      if(i===2&&t.level(i)>=4&&crosses(2*Math.PI/.75,.81))this.cue('mill',streetX[i]+30,1);
      if(i===3&&t.level(i)>=5&&crosses(6,.45))this.cue('escapement',streetX[i],1);
    }
    if(this.festivalUntil>0){
      for(let j=1;j<12;j++){
        const n=j%4,when=this.festivalAt+n*.46+Math.floor(j/4)*1.86;
        if(from>=when||t.age<when)continue;
        if(j<4)this.cue('gala',streetX[n],n);
        if(!this.settings.reduced)this.cue('rocket',streetX[n],j);
      }
    }
  }

  draw(dt:number){
    if(!this.w)return;
    const t=this.w.journey.town;
    this.advance(t,dt);
    this.view?.draw(t,this.settings.reduced,this.w.journey.commissions.flying);
    if(t.hasMail&&t.post.canCatch(t.age)&&this.view&&this.help.hidden){
      const {x,y,shown}=this.view.pouch();
      this.bag.hidden=!shown;
      if(shown){
        this.bag.style.left=x*100+'%';
        this.bag.style.top=y*100+'%';
      }
    }else if(!this.bag.hidden)this.bag.hidden=true;
    this.clock+=dt;
    if(this.clock>.067){this.refresh();this.clock=0;}
  }

  private refresh(){
    if(!this.w)return;
    const t=this.w.journey.town;
    const order=t.next;
    const i=t.bound<0?order:t.bound;
    const focus=this.zoomed;
    txt(this.street,focus<0?'Bellwick':districts[focus].name);
    txt(this.tally,t.bells+' / 4 bells');
    txt(this.store,t.complete?'20 buildings':'Crates '+t.store);
    txt(this.zoom,focus>=0?'Wide':'Zoom');
    txt(this.mute,this.settings.mute?'Sound':'Mute');
    this.flags.forEach(({el,tip,progress},j)=>{
      const d=districts[j],seen=t.visits[j]>0,k=t.level(j);
      el.classList.toggle('cf-unknown',!seen);
      el.setAttribute('aria-pressed',String(order===j));
      txt(progress,seen?k+' / 5':'?');
      const count=t.capacity(j,this.w?.journey.active);
      const fore=k?milestones[k-1]:0,end=milestones[k];
      const f=k===5?1:(t.built[j]-fore)/(end-fore);
      el.style.setProperty('--cf-progress',Math.floor(100*f)+'%');
      txt(tip,!seen?'Visit '+(j<2?'Spindle':'Hollow Crown'):k===5?'Look closer':j===order?
        d.jobs[k]+' · '+Math.floor(100*f)+'%':'Up to '+count+' crates');
      el.title=seen?d.bonus+' supply double stone · '+count+' crates per trip':'Choose '+d.gift;
    });
    let job='Choose a street to start building';
    let status='The train uses leftover stone';
    this.post.hidden=!t.complete;
    if(t.complete){
      const post=t.post;
      txt(this.post,t.hasMail?(post.unread?'Post '+post.unread:'Post'):'Voyages');
      this.post.title=t.hasMail?'Open Night Post in the valley (N)':'Light the islands to start Night Post';
      job=t.hasMail?(post.aboard<0?'Packing a crate':addresses[post.aboard].name+' · '+mailTime(post.remaining)):'Four bells built';
      const wait=catchAfter(t.age)-catchLead;
      const bags=post.catches%3+' / 3';
      status=!t.hasMail?'Light islands for post':post.armed?'Arm down · '+bags:
        post.canCatch(t.age)?(focus===-1||focus===3?'Tap pouch or F':'F to catch mail'):
        'Bags '+bags+' · '+Math.ceil(wait<0?wait+passengerPeriod:wait)+'s';
    }else if(!t.started)status='Keep your gold · Tap a roof to zoom';
    else if(i<0){
      job='All open streets finished';
      status='Recast to discover new routes';
    }else{
      const d=districts[i],k=t.level(i);
      job=d.name+' · '+d.jobs[k]+' '+t.built[i]+' / '+milestones[k];
      status=t.crates?(t.doubled?'Double load · ':'On board · ')+t.units+(t.units===1?' crate':' crates'):
        t.store?'Loading the train':'Deliver drops at the forge';
      if(t.bound>=0&&order!==i&&order>=0)status='Next · '+districts[order].name;
    }
    txt(this.job,job);txt(this.status,this.until>0?this.tip:status);
    this.signal.disabled=t.complete?this.festivalUntil>0:!t.canRing;
    const seconds=secondsLeft(t);
    txt(this.signal,t.complete?this.festivalUntil>0?'Festival!':'Festival':
      t.doubled?'2× load':t.canRing?'Signal 2×':t.crates?(t.phase<signalStart?'Signal ':'Unload ')+seconds+'s':'Signal');
    this.signal.title=t.complete?'Call all four bells':'Signal the train for a double delivery (Space)';
  }
}
function secondsLeft(t:Town){
  return Math.ceil((t.phase<signalStart?signalStart-t.phase:1-t.phase)*tripTime);
}
