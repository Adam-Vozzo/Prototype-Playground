import {Camera,ChevronLeft,ChevronRight} from 'lucide';
import {h} from '../../lib/dom';
import {icon} from '../../lib/icon';
import {FIRE_AT,SHOVEL_CYCLE} from './boilerdeck.ts';
import {fmt,peaks} from './catalogue.ts';
import {beacon} from './beacons.ts';
import {Carillon,carillonView} from './carillon.ts';
import {mark,setMark,type Mark} from './emblems.ts';
import {R,surface} from './ink.ts';
import {placeAt,placeNames} from './places.ts';
import {addresses} from './nightpost.ts';
import {CAR_Y,RETURN_END,carX,loading,watchCab} from './rail.ts';
import type {Scene} from './scene.ts';
import {BELL,FLOOR,HEARTH,type Foundry} from './world.ts';

type View='bell'|'porter'|'forge'|'ram'|'moth'|'train'|'yard'|'beacons'|'lamps'|'free';
type Actions={
  ring:(pointer?:number,single?:boolean)=>void;
  release:()=>void;peal:()=>void;signal:()=>void;resize:()=>void;click:(photo:boolean)=>void;fire:()=>void;chime:(i:number,x:number)=>void;
};
type Grab={
  id:number;x:number;y:number;left:number;top:number;elapsed:number;
  hit?:'bell'|'train'|'forge';dragged?:boolean;held?:boolean;
};
const sights:Record<View,[string,Mark]>={
  bell:['Sky bell','bell'],porter:['First sootling','porter'],forge:['Furnace','flame'],ram:['Ringers','ram'],
  moth:['Moonmoth','moth'],train:['Freight line','wheel'],yard:['Bellship','ship'],free:['Valley','book'],
  beacons:['Seven peaks','rig'],lamps:['Bridge lamps','rig'],
};
const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));
const label=(el:HTMLElement,s:string)=>{if(el.textContent!==s)el.textContent=s;};
const button=(hint:string,fn:()=>void,content:string|Node)=>
  h('button',{type:'button',title:hint,'aria-label':hint,onclick:fn},content);

// The spyglass is a second look at the actual live canvas. Keep the camera
// entirely outside the simulation, including the optional moving views.
export class Spyglass {
  private frame=h('canvas',{tabindex:-1,'aria-label':'Tap the bell or drag to look around. Use arrow keys to change views.'});
  private bells=new Carillon(i=>this.play(i));
  private played=new Float64Array(7).fill(-10);
  private last=-1;
  private hint=h('span',{},'Drag to look around');
  private screen=h('div',{class:'cf-glass-frame'},this.frame,this.bells.element);
  private emblem=mark('bell');
  private title=h('strong',{'aria-live':'polite'});
  private readout=h('span');
  private money=h('span',{class:'cf-glass-gold'});
  private zoomKey=button('Change magnification',()=>this.magnify(),'2×');
  private action=button('Ring the bell',()=>{},'Ring');
  private capture=button('Save picture as PNG',()=>this.photo(),icon(Camera,20));
  private dialog=h('dialog',{class:'cf-glass','aria-label':'Live spyglass'});
  private ctx=this.frame.getContext('2d',{alpha:false})!;
  private w?:Foundry;
  private parent:HTMLElement;
  private scene:Scene;
  private act:Actions;
  private views:View[]=[];
  private index=0;
  private zoom=2;
  private free=false;
  private grab?:Grab;
  private x=0;
  private y=0;
  private snap=true;
  private next=0;
  private shutter=0;
  private lastFuel=-1;
  private scale=1;
  private cx=0;
  private cy=0;
  readonly ear={center:BELL,width:220,train:false};
  private get view(){return this.free?'free':this.views[this.index];}
  get active(){return this.dialog.open;}

  constructor(parent:HTMLElement,scene:Scene,actions:Actions){
    this.parent=parent;
    this.scene=scene;
    this.act=actions;
    const prev=button('Previous view',()=>this.seek(-1),icon(ChevronLeft,20));
    const next=button('Next view',()=>this.seek(1),icon(ChevronRight,20));
    const leave=button('Close spyglass',()=>this.close(),'Valley');
    const top=h('div',{class:'cf-glass-head'},this.emblem,h('div',{},this.title,this.readout),this.money,leave);
    const bar=h('div',{class:'cf-glass-bar'},prev,next,this.zoomKey,this.capture,
      this.hint,this.action);
    this.dialog.append(top,this.screen,bar);
    this.dialog.addEventListener('cancel',e=>{e.preventDefault();this.close();});
    this.action.className='cf-main';
    this.action.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0)return;
      e.preventDefault();
      this.action.setPointerCapture(e.pointerId);
      if(this.canPeal())this.act.peal();
      else this.act.ring(e.pointerId);
    });
    this.action.addEventListener('click',e=>{
      if(e.detail!==0)return;
      if(this.canPeal())this.act.peal();
      else this.act.ring(undefined,true);
    });
    this.frame.addEventListener('pointerdown',e=>{
      if(e.button!==0||!e.isPrimary)return;
      e.preventDefault();
      this.frame.setPointerCapture(e.pointerId);
      const box=this.frame.getBoundingClientRect();
      const x=this.x+((e.clientX-box.left)/box.width-.5)*this.frame.width;
      const y=this.y+((e.clientY-box.top)/box.height-.5)*this.frame.height;
      const hit=Math.abs(x-BELL)<43&&y>25&&y<117?'bell':
        this.w?.canPeal&&Math.abs(x-HEARTH+8)<22&&y>119&&y<166?'forge':
        this.w?.canSignal&&Math.abs(x-carX(this.w.railTime))<27&&Math.abs(y-CAR_Y+6)<15?'train':undefined;
      this.grab={id:e.pointerId,x:e.clientX,y:e.clientY,left:this.x,top:this.y,elapsed:0,hit};
    });
    this.frame.addEventListener('pointermove',e=>{
      const g=this.grab;
      if(!g||g.id!==e.pointerId||g.held)return;
      const dx=e.clientX-g.x,dy=e.clientY-g.y;
      if(!g.dragged&&Math.abs(dx)+Math.abs(dy)<5)return;
      g.dragged=true;
      this.free=true;
      this.x=g.left-dx*this.scale;
      this.y=g.top-dy*this.scale;
      this.next=0;
    });
    this.frame.addEventListener('pointerup',e=>{
      const g=this.grab;
      if(!g||g.id!==e.pointerId||g.dragged||g.held)return;
      if(g.hit==='bell')this.act.ring(undefined,true);
      else if(g.hit==='forge')this.act.peal();
      else if(g.hit==='train')this.act.signal();
    });
    this.frame.addEventListener('lostpointercapture',()=>{this.grab=undefined;});
  }

  private play(i:number){
    const w=this.w;
    if(!w||this.view!=='beacons'||i>=w.choices.length||i<0||w.age-this.played[i]<.075)return;
    this.last=i;this.played[i]=w.age;this.next=0;
    this.act.chime(i,beacon(i,w.choices).x);
  }
  open(w:Foundry,lights=false){
    if(this.active)return;
    this.act.release();
    this.w=w;
    this.views=['bell','porter','forge'];
    if(w.levels.ram>2)this.views.push('ram');
    if(w.levels.moth)this.views.push('moth');
    if(w.railway)this.views.push('train');
    if(w.choices.length)this.views.push('beacons');
    if(w.yard.open&&!w.yard.aloft)this.views.push('yard');
    if(w.journey.town.post.active>=0)this.views.push('lamps');
    this.index=lights?Math.max(0,this.views.indexOf('beacons')):0;
    this.shutter=0;this.free=false;this.lastFuel=-1;this.last=-1;
    this.played.fill(-10);
    this.parent.append(this.dialog);
    this.dialog.showModal();this.act.resize();
    this.frame.focus({preventScroll:true});
    this.draw(0);
    this.act.click(false);
  }
  close(){
    if(!this.active)return;
    this.act.release();
    this.dialog.close();
    this.dialog.remove();
    this.bells.hide();this.scene.sounding=undefined;
    this.grab=undefined;
    this.w=undefined;
    this.act.resize();
  }
  resize(){
    if(!this.active)return;
    const {width,height}=this.screen.getBoundingClientRect();
    if(!width||!height)return;
    const s=this.scene;
    const minWidth=this.view==='yard'?204:this.view==='lamps'?155:
      this.view==='train'&&s.reduced?180:0;
    const minHeight=this.view==='ram'?144:this.view==='yard'?97:this.view==='bell'?94:0;
    const fit=this.zoom===2?Math.max(minWidth/width,minHeight/height):0;
    this.scale=Math.min(Math.max(Math.min(440,s.frameWidth)/this.zoom/width,fit),s.width/width,s.height/height);
    if(this.view==='beacons'&&this.w){
      const spread=carillonView(this.w.choices).span;
      const extent=this.zoom===2?Math.max(spread+Math.min(40,width/25),Math.min(220,width/5.8)):spread;
      this.scale=Math.min(Math.max(extent/width,(this.zoom===2?62:43)/height),s.width/width,s.height/height);
    }
    const wide=Math.max(1,R(width*this.scale)),high=Math.max(1,R(height*this.scale));
    if(this.frame.width!==wide)this.frame.width=wide;
    if(this.frame.height!==high)this.frame.height=high;
    this.ctx.imageSmoothingEnabled=false;
    this.grab=undefined;this.snap=true;this.next=0;
  }
  private magnify(){
    this.zoom=this.zoom===2?3:2;
    label(this.zoomKey,this.zoom+'×');
    this.resize();this.draw(0);
    this.act.click(false);
  }
  private seek(dir:number){
    this.index=(this.index+dir+this.views.length)%this.views.length;
    this.free=false;this.grab=undefined;this.snap=true;this.next=0;this.shutter=0;
    this.resize();this.draw(0);
    this.act.click(false);
  }
  private canPeal(){return this.view==='forge'&&this.w?.canPeal;}
  key(e:KeyboardEvent){
    if(e.code==='Space'&&document.activeElement?.matches('button:focus-visible'))return;
    if(this.view==='beacons'&&/^(Digit|Numpad)[1-7]$/.test(e.code)){
      e.preventDefault();
      if(!e.repeat)this.bells.press(Number(e.code.slice(-1))-1);
      return;
    }
    if(!['Escape','KeyZ','ArrowLeft','ArrowRight','Minus','Equal','Space','KeyP'].includes(e.code))return;
    e.preventDefault();
    if(e.repeat)return;
    switch(e.code){
      case 'KeyZ':case 'Escape':this.close();break;
      case 'ArrowLeft':this.seek(-1);break;
      case 'ArrowRight':this.seek(1);break;
      case 'Minus':if(this.zoom>2)this.magnify();break;
      case 'Equal':if(this.zoom<3)this.magnify();break;
      case 'KeyP':this.act.peal();break;
      case 'Space':this.act.ring();break;
    }
  }

  private photo(){
    // Local only. Export the current frame with integer pixel boundaries
    // and without the camera controls or a simulated screen border.
    if(!this.w||this.shutter>.45)return;
    const {width,height}=this.frame;
    const zoom=Math.max(1,Math.ceil(1280/Math.max(width,height)));
    const copy=surface(width*zoom,height*zoom);
    copy.drawImage(this.frame,0,0,copy.canvas.width,copy.canvas.height);
    const name='Chimefall-'+placeAt(this.w.choices)+'-'+this.view+'.png';
    h('a',{href:copy.canvas.toDataURL('image/png'),download:name}).click();
    this.act.click(true);
    this.shutter=1.6;this.next=0;
  }

  private aim(w:Foundry){
    const moving=!this.scene.reduced;
    switch(this.view){
      case 'bell':this.cx=BELL+20;this.cy=73;break;
      case 'ram':this.cx=331;this.cy=97;break;
      case 'forge':this.cx=HEARTH-14;this.cy=130;break;
      case 'moth':{
        const first=w.crew.find(k=>k.wing&&k.id===0);
        this.cx=moving&&first?first.x:159;this.cy=113;break;
      }
      case 'porter':{
        const first=w.crew.find(k=>!k.wing&&k.id===0);
        this.cx=moving&&first?first.x:185;this.cy=FLOOR-16;break;
      }
      // Keep the signal, belt and payout in one still composition.
      case 'train':this.cx=moving?watchCab(w.railTime):178;this.cy=CAR_Y-7;break;
      case 'yard':this.cx=139;this.cy=-36;break;
      case 'beacons': {
        const center=carillonView(w.choices);
        this.cx=center.x;this.cy=center.y;break;
      }
      case 'lamps':this.cx=225;this.cy=184;break;
    }
  }
  private caption(w:Foundry){
    const view=this.view;
    const [place,emblem]=sights[view];
    const post=w.journey.town.post;
    label(this.title,this.free?placeNames[placeAt(w.choices)]:view==='lamps'?addresses[post.active].lamp:place);
    label(this.hint,view==='beacons'?'Slide across the lights or use the number keys':'Drag to look around');
    setMark(this.emblem,emblem);
    label(this.money,fmt(w.gold)+' gold');
    const ring=this.canPeal()?'Peal':w.canSignal?'Signal':'Ring';
    label(this.action,ring);
    const hint=ring==='Peal'?'Release a peal':ring==='Signal'?'Signal the passing train':'Ring the bell';
    if(this.action.title!==hint){this.action.title=hint;this.action.setAttribute('aria-label',hint);}
    let detail='';
    switch(view){
      case 'bell': detail=fmt(w.shot)+' drops per hit · '+fmt(w.strikes)+' hits';break;
      case 'ram': detail=w.levels.ram+' ringers · '+w.ramRate.toFixed(1)+' hits/s';break;
      case 'forge': detail=fmt(w.hotDrops)+' hot · '+fmt(w.waiting-w.hotDrops)+' cool · '+Math.floor(w.charge)+'%';break;
      case 'moth':case 'porter':{
        const wing=view==='moth';
        const k=w.crew.find(q=>q.wing===wing&&q.id===0);
        const state=k?.cargo?'Going home':k?.slot===-1?'Waiting':'Collecting';
        detail=state+' · '+(k?.cargo??0)+' / '+(wing?w.flightLoad:w.load)+' drops';
        break;
      }
      case 'train':
        detail=w.railTime>=RETURN_END?'Fare · '+fmt(w.lastFare)+' gold'
          :loading(w.railTime)?w.freight+' / '+w.carriage+' · '+w.railPay+'× gold'
          :'Hopper · '+w.hopper+' / '+w.carriage;
        break;
      case 'yard':detail=w.yard.aloft?'Aloft · '+fmt(w.journey.launches)+' flights':w.yard.ready?'Ready to fly':Math.floor(100*w.yard.progress)+'% built';break;
      case 'beacons':
        detail=this.last>=0&&w.age-this.played[this.last]<1.45?peaks[this.last].name
          :w.choices.length===1?'Play the light · 1':'Play the lights · 1–'+w.choices.length;
        break;
      case 'lamps':detail='+'+post.rank()*25+'% · '+fmt(post.paid[post.active])+' extra gold';break;
      case 'free':detail='Drag to explore';break;
    }
    label(this.readout,this.shutter>0?'Saving picture…':detail);
  }
  draw(dt:number){
    const w=this.w;if(!w)return;
    const s=this.scene;
    const placeKeys=this.snap;
    const g=this.grab;
    // A quick drag over the bell should move the glass without striking.
    // Holding still selects the beam and starts the usual repeat cadence.
    if(g&&g.hit==='bell'&&!g.held&&!g.dragged){
      g.elapsed+=dt;
      if(g.elapsed>=.16){g.held=true;this.act.ring(g.id);}
    }
    // The poker and firebox are audible only from beside the engine.
    if(this.view==='yard'&&!s.reduced&&w.yard.part(0)>.925&&w.yard.part(2)>.965){
      const batch=Math.floor((w.age-FIRE_AT)/SHOVEL_CYCLE);
      if(this.lastFuel>=0&&batch===this.lastFuel+1)this.act.fire();
      this.lastFuel=batch;
    }else this.lastFuel=-1;
    this.next-=dt;this.shutter-=dt;
    if(!this.free&&!this.grab){
      this.aim(w);
      const f=this.snap||s.reduced?1:1-Math.exp(-11*dt);
      this.x+=(this.cx-this.x)*f;
      this.y+=(this.cy-this.y)*f;
      this.snap=false;
    }
    const {width,height}=this.frame;
    this.x=clamp(this.x,s.left+width*.5,s.left+s.width-width*.5);
    this.y=clamp(this.y,s.top+height*.5,s.top+s.height-height*.5);
    const left=R(this.x-s.left-width*.5),top=R(this.y-s.top-height*.5);
    this.ctx.drawImage(s.canvas,left,top,width,height,0,0,width,height);
    if(this.view==='beacons'){
      if(placeKeys){
        this.bells.place(w.choices,left+s.left,top+s.top,width,height);
        s.sounding=this.played;
      }
      this.bells.release(dt);
    }else if(s.sounding){this.bells.hide();s.sounding=undefined;}
    this.ear.center=this.x;this.ear.width=width;
    this.ear.train=this.view==='train'&&!s.reduced;
    if(this.next<=0){this.caption(w);this.next=.09;}
  }
}
