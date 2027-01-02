import type { MountFn } from '../../types.ts';
import { Presentation } from './presentation.ts';
import { setBusy } from '../../lib/feedback.ts';
import { useStyles } from '../../lib/dom.ts';
import css from './style.css?inline';
import walking from './on-foot/look.css?inline';
import siteStyle from './freeway/foot/workshop.css?inline';
import { Visit } from './meet/visit.ts';
import { createWalk } from './on-foot/controller.ts';
import { inlet } from './inlet.ts';
import { prepareLight } from './probes.ts';
import still from './contact.webp?url';
import face from '@fontsource/oxanium/files/oxanium-latin-700-normal.woff2?url';
import { clamp, route, smooth } from './route.ts';
import {stages} from './ridge/rally.ts';
import { broadcasts } from './relay.ts';
import { openCamera } from './photo.ts';
import { canPaint } from './on-foot/calls.ts';
import { Cadence } from './cadence.ts';
import { Lap,Tape } from './tape.ts';
import {Recorder,PassFilm} from './ridge/recording.ts';
import { Drive, chooseCar,drivers, presets, FIXED, idle, type Mode, upgrades, sec } from './drive.ts';
import { tuning,build } from './settings.ts';
import { load } from './save.ts';
import { interfaceScale } from './preferences.ts';
import { warning, type Tier } from './storage.ts';
import { createWorld, defaults } from './world.ts';
import { createGauges } from './gauges.ts';
import { DriveKeys,stickInput,drivingPad } from './controls.ts';
import { welcome, stow } from './identity/flip.ts';
import { displayPhone } from './identity/q6/display.ts';
import { phoneKey, pressKey } from './identity/handset.ts';
import { paints, renderMenu, syncDrive, type Page } from './menu.ts';
import { soundtrack,stations } from './sound.ts';

export const mount:MountFn=async(root,ctx)=>{
 const {signal}=ctx;
 useStyles(css+walking+siteStyle,signal);
 if(!import.meta.env.PORTABLE_SHELL)root.insertAdjacentHTML('afterbegin',inlet(still,face));
 const intro=root.querySelector<HTMLElement>('.lb-inlet')!;
 const waiting=import.meta.env.MODE!=='test'||location.search.includes('preload')?prepareLight():undefined;
 if(import.meta.env.MODE!=='test'){
   // Give the compositor a frame before creating buffers on the GL thread.
   await new Promise<void>(done=>{
     const next=requestAnimationFrame(()=>{signal.removeEventListener('abort',skip);setTimeout(done,0);});
     function skip(){cancelAnimationFrame(next);done();}
     signal.addEventListener('abort',skip,{once:true});
   });
 }
 if(waiting)await waiting;
 if(signal.aborted){intro.remove();return;}
 try{return start(root,signal,intro);}
 catch(error){intro.remove();root.querySelector('.lb-game')?.remove();throw error;}
};
function start(root:HTMLElement,signal:AbortSignal,intro:HTMLElement){
 const host=document.createElement('main');
 host.className='lb-game';
 host.innerHTML=`<canvas class="lb-street" aria-label="Harbour expressway"></canvas>
   <canvas class="lb-gauges" aria-hidden="true"></canvas><div class="lb-ui"></div>
   <div class="lb-status" role="status"></div>`;
 root.append(host);
 const street=host.querySelector<HTMLCanvasElement>('.lb-street')!;
 const dial=host.querySelector<HTMLCanvasElement>('.lb-gauges')!;
 const panel=host.querySelector<HTMLElement>('.lb-ui')!;
 const status=host.querySelector<HTMLElement>('.lb-status')!;
 const {profile,save,opt}=load();
 const sizeUI=()=>host.style.setProperty('--lb-size',String(interfaceScale(opt.uiScale)));
 sizeUI();
 const params=new URLSearchParams(location.hash.split('?')[1]||location.search);
 const testing=import.meta.env.MODE!=='production';
 let world=createWorld(street,profile,opt);
 let handset=displayPhone(world.renderer,host);
 const stage=intro.querySelector('[data-startup]');
 function advanceOpening(name:string,fraction:number){
   if(!stage||signal.aborted)return;
   if(stage.textContent!==name)stage.textContent=name;
   intro.style.setProperty('--loaded',String(fraction));
 }
 advanceOpening('Warming lights',.08);
 let openingFrame=true;
 host.inert=true;
 const audio=soundtrack(opt,signal);
 host.addEventListener('lb-contact',e=>audio.handset((e as CustomEvent).detail),{signal});
 const hud=createGauges(dial);
 const cadence=new Cadence(),presentation=new Presentation();
 let touch=false,usingPad=false;
 const driveKeys=new DriveKeys(),stepInput=idle();
 function useInput(kind:'keys'|'touch'|'pad'){
   if(touch===(kind==='touch')&&usingPad===(kind==='pad'))return;
   touch=kind==='touch';usingPad=kind==='pad';host.dataset.input=kind;
   if(page==='drive'&&!photo&&!walk&&!feet&&!service){
     const remaining=cueTime;
     fingers.clear();
     show('drive');
     cueTime=remaining;
     if(cueTime<0)panel.querySelector<HTMLElement>('.lb-coach')?.setAttribute('hidden','');
   }
 }
 host.dataset.input='keys';
 let slot=Math.min(broadcasts.length-1,profile.air.length);
 let selected=Math.min(drivers.length-1,profile.beaten);
 let page:Page='home',from:Page='home';
 let drive=new Drive(profile,selected);
 let photo:ReturnType<typeof openCamera>|undefined,walk:ReturnType<typeof createWalk>|undefined;
 let feet:ReturnType<typeof import('./freeway/foot/index.ts').streetWalk>|undefined;
 let chart:ReturnType<typeof import('./freeway/map/index.ts').openMap>|undefined;
 let service:ReturnType<typeof import('./freeway/service.ts').openService>|undefined;
 let pullIn:HTMLButtonElement|undefined;
 let parkedAt:'garage'|'meet'|undefined;
 let tape=new Tape(),lap:Lap|undefined,best:Lap|undefined;
 let recorder:Recorder|undefined,print:PassFilm|undefined;
 const reel=()=>print??tape;
 let opponent:Generator<void>|undefined;
 let playback:Drive|undefined,playTime=0,playing=false,rate=1;
 let frame=0,paused=false,last=performance.now(),lastDraw=0,carry=0,notified=0;
 let locked=false, cueTime=-1;
 let spin=0,drag=-1,prevX=0,prevY=0,opening=false,openingRoad=false,garageTaught=false;
 const inspect=new Map<number,{x:number;y:number}>();
 let padButtons:number[]=[],padDirection=0,padHold=0,rear=false;
 const keys=new Set<string>(),fingers=new Map<number,string>();
 const telemetry={frames:0,time:0,fps:0,sim:0,draw:0,peak:0};
 function note(msg:string,receiver?:'camera'|'radio'){
   if(receiver)status.dataset.receiver=receiver;
   else delete status.dataset.receiver;
   status.textContent=msg;notified=performance.now()+1800;
 }
 let storage:Tier='local';
 function persist(){
   // Saves may be temporary in offline viewers. Show that in the phone's
   // pause, settings and receipt sheets, away from the car and the road.
   storage=save();
   return storage;
 }
 function release(){
   presentation.clear();
   walk?.clear();feet?.clear();
   rear=false;host.removeAttribute('data-rear');keys.clear();fingers.clear();driveKeys.reset();
   for(const b of panel.querySelectorAll('.lb-held'))b.classList.remove('lb-held');
 }
 // Frame the vehicle in the open area beside the lid, or above the
 // hinge on a portrait display. The race and viewfinder own their full frame.
 function framePhone(){
   const device=panel.querySelector<HTMLElement>('.lb-handset');
   if(!device)return;
   const w=panel.clientWidth||1,h=panel.clientHeight||1;
   const bounds=device.getBoundingClientRect(),frame=panel.getBoundingClientRect();
   const edge=(bounds.right-frame.left)/w;
   const above=edge>.68;
   // Reserve the projected crown as well as the LCD. Centred handsets use
   // translateX, so offsetLeft alone would include half a phone too much.
   const crown=bounds.top-frame.top-bounds.width*.056;
   world.menuRoom(above?0:edge,above?1-crown/h:0);
 }
 const reframe=new ResizeObserver(framePhone);
 reframe.observe(panel);
 signal.addEventListener('abort',()=>reframe.disconnect(),{once:true});
 function show(next:Page,focus?:string) {
   const prev=panel.querySelector<HTMLElement>('.lb-sheet')?.scrollTop??0;
   const repeat=page===next;
   const previous=panel.querySelector<HTMLElement>('.lb-handset');
   if(previous&&(next==='drive'||next==='replay')){
     if(feet&&next==='drive')host.querySelector('.lb-pocket')?.remove();
     else stow(previous,host);
   }
   if(next!==page){status.textContent='';notified=0;inspect.clear();drag=-1;}
   page=next;host.dataset.screen=page;
   dial.hidden=page!=='drive';
   if(page!=='drive')release();
   renderMenu(panel,{page,tape:reel(),saved:!!print,d:drive,profile,opt,touch,pad:usingPad,resume:paused,selected,slot});
   pullIn=undefined;
   if(next==='drive'&&drive.freeway){
     pullIn=document.createElement('button');
     pullIn.className='lb-pullin'+(touch?' is-touch':'');
     pullIn.dataset.act='pullin';
     pullIn.innerHTML='<kbd>'+(usingPad?'RB':'E')+'</kbd><span></span>';
     syncPullIn();
   }
   if(feet){
     const moving=next==='drive';
     feet.freeze(!moving);
     panel.hidden=panel.inert=moving;dial.hidden=true;
   }
   if(next==='tune'&&!garageTaught){
     const tip=document.createElement('div');tip.className='lb-orbit-tip';
     tip.textContent=touch?'Drag to orbit   /   Pinch to zoom':'Drag to orbit and tilt   /   Scroll to zoom';
     panel.querySelector('.lb-work .lb-heading')?.after(tip);
   }
   if(page!=='drive'&&page!=='replay'){
     framePhone();
     if(!previous&&!openingFrame)welcome(panel);
   }
   const sheet=panel.querySelector<HTMLElement>('.lb-sheet');
   if(sheet&&storage!=='local'&&(page==='pause'||page==='settings'||page==='result')){
     const state=document.createElement('p');
     state.className='lb-rest';
     state.textContent=warning(storage);
     sheet.append(state);
   }
   if(repeat&&sheet)sheet.scrollTop=prev;
   if(focus)panel.querySelector<HTMLButtonElement>('[data-act="'+focus+'"]')?.focus({preventScroll:true});
   if(sheet&&focus?.startsWith('rival-')){
     sheet.scrollTop=sheet.scrollHeight;
     panel.querySelector<HTMLButtonElement>('[data-act="race"]')?.focus({preventScroll:true});
   }
   cueTime=2.85;lastDraw=0;
 }
 function enter(home:boolean){
   leaveDeck();
   opponent=undefined;paused=false;from='home';selected=Math.min(drivers.length-1,profile.beaten);
   drive=new Drive(profile,selected);
   playback=undefined;lap=best=undefined;tape=new Tape();recorder=print=undefined;
   drive.x=0;drive.s=3997;
   drive.onCue=audio.cue;
   world.tune();
   spin=0;world.orbit(0);
   if(home)show('home');
 }
 async function roam(fromMeet=false){
   if(opening||walk)return;
   const current=world;
   opening=openingRoad=true;release();drag=-1;panel.inert=true;
   const button=panel.querySelector<HTMLButtonElement>('[data-act="cruise"]');
   if(button)setBusy(button,true);
   const phone=panel.querySelector<HTMLElement>('.lb-handset');
   // Close during loading, so even a cached launch starts out with a clear
   // road. Keyboard events continue to be sampled throughout the fold.
   const delay=phone?stow(phone,host):0;
   const folded=delay?new Promise<void>(resolve=>window.setTimeout(resolve,delay)):undefined;
   const hint=window.setTimeout(()=>{if(openingRoad&&!signal.aborted)note('Opening roads…');},720);
   try{
     await Promise.all([current.prepareNetwork(),folded]);
     host.querySelector('.lb-pocket')?.remove();
     if(locked||current!==world||signal.aborted||!current.network)return;
     race('cruise',0,false,false,fromMeet?'meet':'quay');
     last=performance.now();
     if(document.hidden)pause();
   }catch(error){
     if(!signal.aborted&&!locked&&world===current){
       enter(true);note('Could not open the motorway. Try Free roam again.');
       if(testing)console.error(error);
     }
   }finally{
     clearTimeout(hint);
     opening=openingRoad=false;
     if(!locked)panel.inert=false;
   }
 }
 function leaveDeck(){
   if(!feet)return;
   feet.dispose();feet=undefined;release();
   world.hero.setHood(0);world.hero.setDoor(0);
   panel.hidden=panel.inert=false;
   padButtons=drivingPad()?.buttons.map(b=>b.value)??[];
   last=performance.now();lastDraw=carry=0;
 }
 function onDeck(first=false){
   const net=world.network,trip=drive.freeway;
   if(!net||!trip||feet||page!=='drive')return;
   const site=net.walkSite(drive);
   if(!site)return;
   release();lastDraw=carry=0;
   trip.visit.pending=undefined;
   drive.park();persist();
   status.textContent='';panel.hidden=panel.inert=dial.hidden=true;
   feet=net.streetWalk(host,drive,site,opt,{
     cue:audio.foley,save(){world.tune();persist();},
     radio:nextStation,map:openMap,phone:pause,input:useInput,wake:audio.wake,
     drive(){
       leaveDeck();show('drive');audio.foley('keys');audio.wake();
       trip.visit.pending=undefined;
       trip.visit.departing=true;
       tape.mark(drive);persist();
     },
   },usingPad?'pad':touch?'touch':'keys',first);
 }
 function syncPullIn(){
   if(!pullIn)return;
   const trip=drive.freeway;
   const site=world.network?.walkSite(drive);
   if(!trip||service||feet||!site&&!trip.canStop(drive)){pullIn.remove();return;}
   const towing=trip.canTow(drive);
   if(!site&&!towing&&!trip.visit.stopped){pullIn.remove();return;}
   const price=trip.quote(drive);
   const label=towing?(price?'Tow · ¥'+price:'Free tow'):site?'Get out':'Pump 02';
   if(!pullIn.isConnected)panel.append(pullIn);
   if(pullIn.lastElementChild!.textContent!==label)pullIn.lastElementChild!.textContent=label;
 }
 function closeService(){
   if(!service)return;
   service.dispose();service=undefined;
   drive.freeway!.leave(drive);
   panel.hidden=panel.inert=dial.hidden=false;
   release();
   padButtons=drivingPad()?.buttons.map(b=>b.value)??[];
   if(drive.fuel)drive.message('MERGE RIGHT   /   CHECK TRAFFIC',3.6);
   tape.mark(drive);
   last=performance.now();lastDraw=0;
   syncPullIn();
 }
 function pullOver(auto=false,accepted?:number){
   const trip=drive.freeway,network=world.network;
   if(!trip||!network||page!=='drive'||service||photo||chart)return;
   const stop=auto?trip.arrival:undefined;
   if(auto)trip.visit.pending=undefined;
   if(stop&&stop.kind!=='fuel'){
     // Stop in the physical bay. The driver decides when to open a door,
     // get the camera out or just keep rolling through the building.
     tape.mark(drive);syncPullIn();
     return;
   }
   if(!auto&&!trip.canTow(drive)&&network.walkSite(drive)){onDeck();return;}
   if(!trip.canStop(drive))return;
   if(trip.canTow(drive)&&accepted===undefined){
     release();status.textContent='';panel.inert=true;
     service=network.callRecovery(host,drive,!!opt.units,fare=>{
       service?.dispose();service=undefined;panel.inert=false;
       release();last=performance.now();lastDraw=0;
       padButtons=drivingPad()?.buttons.map(b=>b.value)??[];
       if(fare!==undefined)pullOver(false,fare);
     });
     return;
   }
   if(!trip.dock(drive,accepted))return;
   release();status.textContent='';audio.wake();
   panel.inert=panel.hidden=dial.hidden=true;
   service=network.openService(host,drive,{pad:usingPad,touch,motion:opt.motion},job=>{
     audio.service(job);
     persist();lastDraw=0;
   },closeService);
   lastDraw=0;
   persist();
 }
 function closeMap(){
   if(!chart)return;
   panel.hidden=panel.inert=!!feet&&page==='drive';
   dial.hidden=!!feet||page!=='drive';
   feet?.freeze(page!=='drive');
   chart.dispose();chart=undefined;
   release();
   padButtons=drivingPad()?.buttons.map(b=>b.value)??[];
   last=performance.now();lastDraw=0;
 }
 function openMap(){
   const trip=drive.freeway;
   if(!trip||!world.network||chart||!['drive','pause'].includes(page))return;
   const audible=audio.active;
   release();feet?.freeze(true);audio.suspend();status.textContent='';
   panel.inert=panel.hidden=dial.hidden=true;
   const options={x:drive.x,yaw:drive.yaw,units:opt.units,pad:usingPad,touch};
   chart=world.network.openMap(host,trip,options,set=>{
     if(set!==undefined){trip.select(set);tape.mark(drive);}
     closeMap();
     if(audible&&!document.hidden)audio.wake();
   });
 }
 function race(mode:Mode,id:number,retry=false,pair=false,network?:'quay'|'meet'|'garage'){
   leaveDeck();
   if(mode==='ridge'){
     if(!stages[id]||!world.pass)return;
     slot=id;
   }else if(mode==='relay'){
     if(!broadcasts[id]||id>profile.air.length)return;
     slot=id;
   }else if((!pair&&id>profile.beaten)||!drivers[id])return;
   else selected=id;
   paused=false;opponent=undefined;
   const paid=drive.fee;
   drive=new Drive(profile,id,mode);
   if(network){
     const trip=world.network!.createTrip(profile,opt.outbound===1);
     const gate=network==='meet'?'meet':parkedAt;
     if(network==='garage')trip.unlock(drive);
     else trip.start(drive,gate?trip.places.find(p=>p.kind===gate):undefined);
     parkedAt=undefined;
   }
   if(pair)drive.join();
   if(retry)drive.fee=paid;
   playback=undefined;tape=new Tape();
   print=undefined;recorder=mode==='ridge'?new Recorder():undefined;
   lap=mode==='ridge'?new Lap(id):mode==='time'?new Lap():undefined;
   best=mode==='ridge'?Lap.best(profile.runs[id].time,id):mode==='time'?Lap.best(profile.records[5]):undefined;
   drive.onCue=(kind,strength,pan)=>{
     if(kind==='shift'&&strength>.8&&drive.gas>.68)world.hero.pop(.45+.5*drive.push);
     if(drive.racing)recorder?.cue(drive.time,kind,strength,pan);
     audio.cue(kind,strength,pan);
   };
   drive.begin(retry);carry=0;spin=0;world.orbit(0);
   show('drive');persist();
   if(network==='garage'){
     if(drive.recoverySite!==undefined)pullOver();
     else onDeck(true);
   }
 }
 function switchCamera(){
   opt.cam=(opt.cam+1)%4;
   syncDrive(panel,drive,opt);
   persist();note(['Chase view','Low chase','Cockpit','Bumper view'][opt.cam],'camera');
 }
 function syncFrame(){
   const slider=panel.querySelector<HTMLInputElement>('[data-playhead]');
   if(slider)slider.value=String(playTime);
   const time=panel.querySelector<HTMLElement>('[data-time]');
   if(time)time.textContent=sec(playTime);
 }
 function running(on:boolean){
   playing=on;
   const play=panel.querySelector('button[data-act="toggle"] span');
   if(play)play.textContent=on?'Pause':'Play';
   panel.querySelector('.lb-reel')?.classList.toggle('lb-still',!on);
 }
 function seek(t:number,live=false){
   const source=reel();
   playTime=clamp(t,0,source.seconds);
   playback=source.seek(playTime,live?audio.cue:undefined);
   if(playTime>=source.seconds)running(false);
   syncFrame();
 }
 function toggle(){
   if(playTime>=reel().seconds)seek(0);
   running(!playing);
 }
 function nextStation(quay=false){
   const choices=presets(profile);
   const now=drive.rally?.broadcast?4:opt.station;
   if(drive.rally)drive.rally.broadcast=false;
   opt.station=quay?0:choices[(choices.indexOf(now)+1)%choices.length];
   if(!opt.music)opt.music=defaults().music;
   audio.wake();persist();
   syncDrive(panel,drive,opt);
   if(!quay)note('Q6   /   '+stations[opt.station],'radio');
 }
 function pause(){
   if(page!=='drive')return;
   closeService();
   if(drive.freeway){drive.saveCondition();persist();}
   paused=true;
   release();show('pause');
 }
 function stopWalk(){
   world.hero.setHood(0);world.hero.setDoor(0);walk?.dispose();walk=undefined;panel.hidden=false;panel.inert=false;
   release();padButtons=drivingPad()?.buttons.map(b=>b.value)??[];
   world.orbit(0);spin=0;lastDraw=0;
 }
 function selectStage(id:number){
   slot=id;from='home';paused=false;
   print=PassFilm.best(profile.runs[id].time,id);
   drive=new Drive(profile,id,'ridge');
   drive.x=0;drive.s=id?21:43;
   spin=0;world.orbit(0);
   show('pass');
 }
 async function passMenu(){
   if(opening||walk||page!=='home'&&page!=='result')return;
   opening=true;release();drag=-1;
   const button=panel.querySelector<HTMLButtonElement>('[data-act="pass"]');
   const label=button?.querySelector('span');
   if(button)setBusy(button,true);
   if(label)label.textContent='Climbing…';
   try{
     const current=world;
     await current.preparePass();
     if(locked||current!==world||signal.aborted||!button?.isConnected)return;
     const id=drive.rally?1-drive.id:profile.runs[0].seal&&!profile.runs[1].seal?1:0;
     enter(false);selectStage(id);last=performance.now();
   }catch(error){
     if(!signal.aborted&&!locked&&button?.isConnected){
       enter(true);note('Could not open Nami Pass. Try again.');
       if(testing)console.error(error);
     }
   }finally{opening=false;}
 }
 async function overlook(){
   if(opening||walk||page!=='home')return;
   opening=true;release();drag=-1;
   const button=panel.querySelector<HTMLButtonElement>('[data-act="overlook"]');
   const label=button?.querySelector('span');
   if(button)setBusy(button,true);
   if(label)label.textContent='Opening…';
   try{
     const current=world;
     await current.prepareRoof();
     if(locked||current!==world||signal.aborted||!button?.isConnected)return;
     panel.inert=true;panel.hidden=true;status.textContent='';lastDraw=0;
     const leave=()=>{stopWalk();enter(true);};
     const road=()=>{stopWalk();void roam(true);};
     const meet=new Visit(profile,opt,{
       start(id,pair){stopWalk();race('duel',id,false,pair);},
       garage(){leave();invoke('tune');},ride:road,leave,note,persist,tune:()=>world.tune(),
       cue:audio.meet,radio(){if(!opt.music){opt.music=defaults().music;persist();}audio.wake();}
     });
     drive.s=meet.site.s;drive.clock=0;
     walk=createWalk(host,profile,opt,touch,{
       back:leave,road,station:nextStation,shoot,persist,note,foley:audio.foley,tune:()=>world.tune(),wake:audio.wake
     },meet);
     last=performance.now();
   }catch(error){
     if(!signal.aborted&&!locked&&button?.isConnected){
       panel.inert=false;panel.hidden=false;show('home','overlook');note('Car meet unavailable. Try again.');
       if(testing)console.error(error);
     }
   }finally{opening=false;}
 }
 function stepOut(){
   if(walk||page!=='tune')return;
   if(!world.floor){note('The workshop floor is unavailable.');return;}
   release();inspect.clear();drag=-1;world.showPart(-1);
   panel.inert=true;panel.hidden=true;status.textContent='';lastDraw=0;
   walk=createWalk(host,profile,opt,touch,{
     back(){stopWalk();show('tune','walk');},
     road(){
       const shade=walk?.ride&&opt.motion;
       stopWalk();opt.cam=2;parkedAt='garage';void roam();
       if(shade){
         const curtain=document.createElement('div');curtain.className='lb-ignition';host.append(curtain);
         curtain.addEventListener('animationend',()=>curtain.remove(),{once:true});
       }
     },
     station:nextStation,shoot,persist,note,foley:audio.foley,tune:()=>world.tune(),wake:audio.wake,
   });
 }
 function shoot(){
   if(locked||photo||!walk?.roof&&!['drive','pause','replay','result','tune'].includes(page))return;
   if(page==='drive')pause();
   const replay=page==='replay'&&playback;
   if(replay)running(false);
   const audible=audio.active;
   release();audio.suspend();
   panel.inert=true;walk?.freeze(true);
   photo=openCamera(host,street,world,replay||drive,page==='tune'||!!walk?.roof,()=>{
     photo=undefined;panel.inert=!!walk;walk?.freeze(false);lastDraw=0;last=performance.now();
     padButtons=drivingPad()?.buttons.map(b=>b.value)??[];
     if(audible&&!document.hidden)audio.wake();
   },walk?.player,walk?.roof?.state);
 }
 function back(){
   if(page==='drive'){pause();return;}
   if(page==='pause'){paused=false;show('drive');return;}
   if(page==='replay'){
     running(false);playback=undefined;
     if(print)selectStage(slot);else show('result');
     return;
   }
   if(page==='result'){enter(true);return;}
   if(page==='home')return;
   world.orbit(0);spin=0;
   if(from==='result'&&page==='tune'){show('result');return;}
   if(paused)show('pause');else enter(true);
 }
 function settle(){
   if(!drive.finish||(page!=='drive'&&page!=='pause'))return;
   const saved=persist();
   // Keep the car and its fitted parts at the moment of crossing, even if
   // the player opens the garage and changes cars before the photo.
   leaveDeck();drive=drive.snapshot();paused=false;opponent=drive.runOut();show('result');
   if(lap&&drive.record&&saved!=='none'){
     lap.duration=drive.time;
     if(!lap.save())note('Personal best saved without a ghost.');
     else if(recorder){
       const film=recorder.save(drive);
       if(film==='none')note('Best and ghost saved. No room for the replay.');
       else if(film==='tab'&&saved==='local')note('The replay is available in this tab only.');
     }
   }
   recorder=undefined;
 }
 function invoke(act:string){
   if(locked||photo||walk||opening||chart||service)return;
   if(act==='map'){openMap();return;}
   if(act==='exit-car'){onDeck();return;}
   if(act==='pullin'){pullOver();return;}
   if(act==='photo'){shoot();return;}
   audio.wake();
   const [k,idString]=act.split('-'),id=Number(idString);
   if(act==='overlook'){void overlook();return;}
   if(act==='pass'){void passMenu();return;}
   if(k==='course'&&page==='pass'&&stages[id]){selectStage(id);return;}
   if(act==='watch'&&page==='pass'&&print){
     rate=1;show('replay');seek(0);running(true);return;
   }
   if(act==='climb'&&page==='pass'){race('ridge',slot);return;}
   if(act==='walk'){stepOut();return;}
   if(act==='quick')race('duel',Math.min(drivers.length-1,profile.beaten));
   else if(act==='race')race('duel',selected);
   else if(act==='frequency'){
     from=page;
     slot=page==='result'&&drive.relay?Math.min(drive.id+1,profile.air.length,broadcasts.length-1):Math.min(profile.air.length,broadcasts.length-1);
     if(page==='result'){enter(false);from='home';}
     drive.s=broadcasts[slot].start;show('frequency');
   }
   else if(k==='broadcast'&&broadcasts[id]&&id<=profile.air.length){
     slot=id;drive.s=broadcasts[id].start;show('frequency',act);
   }
   else if(act==='transmit')race('relay',slot);
   else if(act==='cruise')void roam();
   else if(act==='time'||act==='port')race(act==='time'?'time':'cruise',0);
   else if(act==='pause')pause();
   else if(act==='replay'&&tape.available){
     rate=1;show('replay');seek(Math.min(tape.start,Math.max(0,tape.seconds-8)));running(true);
   }else if(act==='toggle')toggle();
   else if(act==='rate'){
     rate=rate===1?.5:rate===.5?.25:1;
     const label=panel.querySelector('[data-act="rate"] span');
     if(label)label.textContent=rate+'×';
   }
   else if(act==='back'||act==='resume')back();
   else if(act==='camera')switchCamera();
   else if(act==='radio')nextStation();
   else if(act==='returnRoof'){enter(true);void overlook();}
   else if(act==='home')enter(true);
   else if(act==='bank'){drive.bank();settle();}
   else if(act==='next')race('duel',Math.min(drivers.length-1,drive.id+1));
   else if(act==='restart')race(drive.mode,drive.id,paused,!!drive.pair,drive.freeway?'quay':undefined);
   else if(act==='tune'||act==='list'||act==='settings'||act==='help'){
    from=page;
    if(act==='tune'){
      if(opening)return;
      spin=0;world.orbit(0);opening=true;
      const button=panel.querySelector<HTMLButtonElement>('[data-act="tune"]');
      const label=button?.querySelector('span');
      if(button)setBusy(button,true);
      if(label)label.textContent='Opening…';
      void world.prepareBay().then(()=>{
        if(!signal.aborted&&button?.isConnected&&!locked){
          if(from==='result'&&drive.unlocked&&!drive.pair){
            if(drive.mode==='duel')chooseCar(profile,1);
            else if(drive.relay&&drive.id===0)chooseCar(profile,2);
            world.tune();persist();
          }
          show('tune');
        }
      }).catch(()=>{
        if(!signal.aborted&&button?.isConnected){show('tune');note('Workshop unavailable. Tuning by the road.');}
      }).finally(()=>{opening=false;});
      return;
    }
    if(act==='list')drive.s=[3997,2840,1744,3106,1800][selected];
    show(act);
   }else if(k==='rival'&&id<=profile.beaten&&drivers[id]){
     selected=id;drive=new Drive(profile,id);drive.s=[3997,2840,1744,3106,1800][id];drive.x=0;show('list',act);
   }else if(k==='model'&&(id===0||id===1||id===2)){
     if(chooseCar(profile,id)){
       audio.foley('keys');world.showPart(-1);world.tune();persist();show('tune',act);
     }
   }else if(k==='paint'||k==='rims'||k==='wing'||k==='livery'||k==='part'){
     if(k==='paint'){
       if(!canPaint(profile,id))return;
       profile.paint=paints[id];
     }
     else if(k==='rims'||k==='wing'||k==='livery'){
       if(id<0||id>(k==='wing'&&profile.beaten>=drivers.length?3:2))return;
       profile[k]=id;
     }
     else{
       const cost=upgrades[id].cost[profile.upgrades[id]];
       if(!cost||cost>profile.cash)return;
       profile.cash-=cost;profile.upgrades[id]++;note(upgrades[id].name+' fitted');
     }
     world.tune();persist();show('tune',act);
     audio.foley(k==='rims'||(k==='part'&&id===1)?'jack':k==='part'||k==='wing'?'fit':'switch');
     world.showPart(k==='part'?id:-1);
   }else if(k==='station'){
     if(!stations[id]||!presets(profile).includes(id))return;
     opt.station=id;
     if(page==='result'&&!opt.music)opt.music=defaults().music;
     audio.wake();persist();
     if(page==='result'){enter(true);note('Q6   /   '+stations[id]);}else show('settings',act);
   }else if(k==='quality'||k==='cam'||k==='units'||k==='outbound'||k==='uiScale'||act==='reset-opt'){
     if(k==='quality'||k==='cam'||k==='units'||k==='outbound'||k==='uiScale')opt[k]=id;
     else Object.assign(opt,defaults());
     sizeUI();persist();show('settings',act);
   }
 }
 const actionFrom=(event:Event)=>(event.target as Element).closest<HTMLButtonElement>('button');
 panel.addEventListener('click',e=>{
   const action=actionFrom(e)?.dataset.act;
   if(!action)return;
   // Retain the pressed element through pointerup on hybrid displays.
   // Swapping the HUD on pointerdown would cancel this first click.
   if(e instanceof PointerEvent&&e.pointerType)useInput(e.pointerType==='touch'?'touch':'keys');
   invoke(action);
 },{signal});
 panel.addEventListener('input',e=>{
   const input=e.target as HTMLInputElement,key=input.dataset.opt as keyof typeof opt;
   if(input.hasAttribute('data-playhead')&&page==='replay'){
     running(false);seek(Number(input.value));lastDraw=0;
   }else if(key&&Object.hasOwn(opt,key)){
    opt[key]=Number(input.value);audio.wake();
    if(input.nextElementSibling)input.nextElementSibling.textContent=Math.round(opt[key]*100)+'%';
    persist();lastDraw=0;
   }else if(input.closest('.lb-plate')){
     input.value=input.value.replace(/\D/g,'');
     profile.plate=input.value.padStart(4,'0').slice(-4);world.tune();persist();
   }
 },{signal});
 panel.addEventListener('pointerdown',e=>{
   const b=actionFrom(e);if(!b?.dataset.hold)return;
   b.setPointerCapture(e.pointerId);fingers.set(e.pointerId,b.dataset.hold);b.classList.add('lb-held');e.preventDefault();
 },{signal});
 const releaseTouch=(e:PointerEvent)=>{
   const hold=fingers.get(e.pointerId);fingers.delete(e.pointerId);
   if(hold && !Array.from(fingers.values()).includes(hold))panel.querySelector('[data-hold="'+hold+'"]')?.classList.remove('lb-held');
 };
 for(const event of ['pointercancel','pointerup','lostpointercapture'] as const)panel.addEventListener(event,releaseTouch,{signal});
 street.addEventListener('pointerdown',e=>{
   if(page!=='tune'&&page!=='home')return;
   if(page==='tune'){
     if(inspect.size>=2)return;
     inspect.set(e.pointerId,{x:e.clientX,y:e.clientY});
     garageTaught=true;panel.querySelector('.lb-orbit-tip')?.remove();
   }
   drag=e.pointerId;prevX=e.clientX;prevY=e.clientY;street.setPointerCapture(drag);
 },{signal});
 street.addEventListener('pointermove',e=>{
   const point=inspect.get(e.pointerId);
   if(point&&inspect.size===2){
     const [a,b]=Array.from(inspect.values());
     const old=Math.hypot(a.x-b.x,a.y-b.y);
     point.x=e.clientX;point.y=e.clientY;
     world.zoom((old-Math.hypot(a.x-b.x,a.y-b.y))*.016);
     return;
   }
   if(point){point.x=e.clientX;point.y=e.clientY;}
   if(drag!==e.pointerId)return;
   spin+=(e.clientX-prevX)*(page==='tune'?.009:.004);
   if(page==='tune')world.tilt((e.clientY-prevY)*.003);else spin=clamp(spin,-1.13,.17);
   prevX=e.clientX;prevY=e.clientY;
   world.orbit(spin);
 },{signal});
 street.addEventListener('wheel',e=>{if(page==='tune'){e.preventDefault();world.zoom(e.deltaY*.003);}},{signal,passive:false});
 street.addEventListener('lostpointercapture',e=>{
   inspect.delete(e.pointerId);
   if(inspect.size){
     const [other,p]=Array.from(inspect.entries())[0];drag=other;prevX=p.x;prevY=p.y;
   }else if(drag===e.pointerId)drag=-1;
 },{signal});
 host.addEventListener('pointerdown',e=>{
   // A pen display, hybrid laptop or remote desktop can advertise touch
   // support even when the driver is at the keyboard. Trust the last input.
   if(chart||photo||walk||feet||service)return;
   if(page==='drive'&&actionFrom(e))return;
   if(e.pointerType==='touch')useInput('touch');
   else if(e.pointerType==='mouse'&&!(e.target as Element).closest('button'))useInput('keys');
 },{signal,capture:true});
 const controls=['KeyA','KeyD','KeyW','KeyS','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','ShiftLeft','ShiftRight','KeyC','KeyP','KeyR','KeyQ','KeyM','KeyE','Escape'];
 window.addEventListener('keydown',e=>{
   if(e.metaKey||e.altKey||e.ctrlKey||locked||openingFrame||chart||service)return;
   if(opening){
     // First entry can compile the district for several seconds. Honour a
     // held accelerator even when the driver pressed it after clicking Play.
     if(openingRoad&&!e.repeat&&(e.code==='KeyW'||e.code==='ArrowUp')){
       e.preventDefault();useInput('keys');driveKeys.set(e.code,true,e.timeStamp);
     }
     return;
   }
   if(feet&&page==='drive'&&!photo){feet.key(e);return;}
   if(!e.repeat&&controls.includes(e.code))useInput('keys');
   if(photo){photo.key(e);return;}
   if(walk){walk.key(e);return;}
   if(page!=='drive'&&page!=='replay'&&phoneKey(panel,e))return;
   const target=e.target instanceof Element?e.target:null;
   if(e.code==='KeyF'&&!target?.closest('input:not([data-playhead])')){
     e.preventDefault();if(!e.repeat)shoot();return;
   }
   if(page==='replay'&&!e.repeat){
    if(e.code==='Space'){e.preventDefault();invoke('toggle');return;}
    if(e.code==='KeyC'){e.preventDefault();invoke('camera');return;}
    if(e.code==='ArrowLeft'||e.code==='ArrowRight'){
     e.preventDefault();running(false);seek(playTime+(e.code==='ArrowLeft'?-2:2));lastDraw=0;return;
    }
   }
   if(target?.tagName==='INPUT'&&e.code!=='Escape')return;
   if(e.code==='KeyM'&&!e.repeat&&drive.freeway){e.preventDefault();openMap();return;}
   if(e.code==='KeyX'&&!e.repeat&&page==='drive'&&drive.freeway){e.preventDefault();onDeck();return;}
   if(e.code==='KeyE'&&!e.repeat&&page==='drive'&&drive.freeway){e.preventDefault();pullOver();return;}
   if(e.code==='Escape'&&!e.repeat){e.preventDefault();audio.wake();back();return;}
   if(page==='home'&&(e.code==='KeyW'||e.code==='ArrowUp'||(e.code==='Enter'&&!target?.closest('button,a')))){
    if(e.repeat)return;e.preventDefault();invoke('cruise');keys.add(e.code);driveKeys.set(e.code,true,e.timeStamp);return;
   }
   if(page!=='drive'){
    if(e.code==='KeyP'&&page==='pause'&&!e.repeat){e.preventDefault();invoke('resume');}
    return;
   }
   if((e.code==='Enter'||e.code==='Space')&&target?.closest('[data-hold="rear"]')){
     e.preventDefault();keys.add('rear-'+e.code);return;
   }
   if(!controls.includes(e.code))return;
   e.preventDefault();
   if(!e.repeat){audio.wake();if(e.code==='KeyC')switchCamera();else if(e.code==='KeyR')nextStation();else if(e.code==='KeyP'){pause();return;}}
   if(!e.repeat)driveKeys.set(e.code,true,e.timeStamp);
   keys.add(e.code);
 },{signal});
 window.addEventListener('keyup',e=>{driveKeys.set(e.code,false,e.timeStamp);keys.delete(e.code);keys.delete('rear-'+e.code);},{signal});
 window.addEventListener('blur',()=>{
   closeMap();release();if(page==='drive')pause();else if(page==='replay')running(false);audio.suspend();
 },{signal});
 document.addEventListener('visibilitychange',()=>{
   last=performance.now();
   if(document.hidden){closeMap();release();if(page==='drive')pause();audio.suspend();}
 },{signal});
 street.addEventListener('webglcontextlost',e=>{
   e.preventDefault();locked=true;closeMap();photo?.dispose();photo=undefined;
   if(walk){const roof=walk.roof;stopWalk();if(roof)enter(true);else show('tune');}
   panel.inert=true;release();audio.suspend();
   if(page==='replay')running(false);
   if(page==='drive')pause();
   // Remove the old renderer's resource listeners while the context is
   // still lost. A later camera switch must never free old handles on a
   // newly restored context. The simulation, money and replay stay live.
   handset.dispose();world.dispose();
   note('Graphics interrupted. Waiting for the browser…');
 },{signal});
 street.addEventListener('webglcontextrestored',async()=>{
   try{
     const next=createWorld(street,profile,opt);
     world=next;handset=displayPhone(world.renderer,host);
     next.orbit(spin);
     if(page==='tune')await next.prepareBay();
     if(drive.rally)await next.preparePass();
     if(drive.freeway)await next.prepareNetwork();
     if(signal.aborted||world!==next||next.renderer.getContext().isContextLost())return;
     lastDraw=0;last=performance.now();locked=false;panel.inert=false;
     if(!frame)roll();
     note('Graphics restored');
   }catch{
     status.textContent='Graphics could not restart. Reopen Lowbeam to continue.';
     if(openingFrame)intro.remove();
   }
 },{signal});
 function poll(dt:number) {
   const input=idle();
   input.wet=opt.wet;
   input.response=opt.response;
   if(fingers.size){
     for(const button of fingers.values()){
       if(button==='gas')input.gas=1;
       if(button==='brake')input.brake=1;
       if(button==='boost')input.boost=true;
       if(button==='hand')input.hand=true;
     }
     const held=new Set(fingers.values());
     input.steer=+held.has('R')- +held.has('L');
   }
   rear=page==='drive'&&(keys.has('KeyQ')||keys.has('rear-Enter')||keys.has('rear-Space')||fingers.size>0&&Array.from(fingers.values()).includes('rear'));
   const gp=drivingPad();
   if(!gp){if(usingPad)useInput('keys');padButtons=[];return input;}
   const values=gp.buttons.map(b=>b.value);
   const pressed=(i:number)=>values[i]>.5&&!(padButtons[i]>.5);
   if(values.some((_,i)=>pressed(i))||gp.axes.some(x=>Math.abs(x)>.22))useInput('pad');
   if(pressed(8)&&drive.freeway&&(page==='drive'||page==='pause')){openMap();return input;}
   if(page==='drive'){
     if(pressed(5)&&drive.freeway&&(drive.freeway.canStop(drive)||world.network?.walkSite(drive))){padButtons=values;pullOver();return input;}
     const stick=gp.axes[0]||0;
     if(Math.abs(stick)>.085&&!fingers.size)input.steer=stickInput(stick);
     input.gas=Math.max(input.gas,values[7]||0);input.brake=Math.max(input.brake,values[6]||0);
     input.boost||=values[0]>.5;input.hand||=values[2]>.5;
     rear||=values[4]>.5;
     if(pressed(9))pause();if(pressed(3))switchCamera();if(pressed(15))nextStation();
   }else {
     const move=values[13]>.5||gp.axes[1]>.55?1:values[12]>.5||gp.axes[1]<-.55?-1:
       values[15]>.5||gp.axes[0]>.55?2:values[14]>.5||gp.axes[0]<-.55?-2:0;
     padHold-=dt;
     const phone=panel.querySelector<HTMLElement>('.lb-handset');
     const choices=phone?[]:Array.from(panel.querySelectorAll<HTMLElement>('button:enabled')).filter(el=>el.getClientRects().length>0);
     const index=choices.indexOf(document.activeElement as HTMLElement);
     if(move&&(padDirection!==move||padHold<=0)){
        if(phone)pressKey(phone,move===1?'down':move===-1?'up':move===2?'right':'left');
        else if(choices.length){
          const step=Math.sign(move);
          choices[index===-1?step>0?0:choices.length-1:(index+step+choices.length)%choices.length].focus();
        }
        padHold=padDirection!==move?.36:.14;
     }
     padDirection=move;
     if(pressed(0)||pressed(9)){
       if(pressed(9)&&page==='pause')invoke('resume');
       else if(phone)pressKey(phone,'ok');
       else choices[Math.max(index,0)]?.click();
     }else if(pressed(1)){
       if(phone?.classList.contains('is-folded'))pressKey(phone,'unfold');
       else invoke('back');
     }
   }
   padButtons=values;
   return input;
 }
 function reveal(){
   if(!openingFrame)return;
   advanceOpening('Ready',1);
   openingFrame=false;host.inert=false;intro.classList.add('lb-depart');
   if(!feet&&page==='home')welcome(panel,true);
   if(!opt.motion)intro.remove();
   else intro.addEventListener('transitionend',()=>intro.remove(),{once:true,signal});
   window.setTimeout(()=>intro.remove(),450);
 }
 function tick(now:number){
   if(signal.aborted)return;
   frame=requestAnimationFrame(tick);
   if(document.hidden||locked)return;
   const raw=Math.max(.00001,(now-last)/1000),dt=Math.min(.1,raw);
   last=now;
   cadence.sample(raw*1000);
   if(notified&&notified<now){notified=0;status.textContent='';}
   if(chart){chart.tick(dt);return;}
   if(service){
     reveal();
     service.tick(dt);
     if(!service)return;
     audio.update(dt,drive,true);
     if(!lastDraw||service.resized()){
       world.render(drive,0);lastDraw=now;
     }
     return;
   }
   if(photo){photo.tick(now,dt);return;}
   if(feet&&page==='drive'){
     if(lastDraw>0&&!cadence.due(now-lastDraw,opt.quality===2))return;
     const span=lastDraw?Math.min(.1,(now-lastDraw)*.001):dt;
     feet.update(span,street.clientWidth/Math.max(1,street.clientHeight));
     if(!feet||paused||chart)return;
     drive.clock+=span;
     drive.freeway!.traffic(drive,span);
     audio.update(span,drive,true,0,profile.car,feet.ear(opt.wet));
     world.render(drive,span,false,false,undefined,false,undefined,false,false,feet);
     reveal();handset.draw(now);lastDraw=now;
     return;
   }
   if(walk&&(walk.roof||world.floor)){
     if(lastDraw>0&&!cadence.due(now-lastDraw,opt.quality===2))return;
     const span=lastDraw?Math.min(.1,(now-lastDraw)*.001):dt;
     walk.update(span,world.floor,street.clientWidth/Math.max(1,street.clientHeight));
     if(!walk||photo)return;
     const v=walk.player,roof=walk.roof;
     if(roof){
       const s=roof.state;
       drive.clock=s.seconds;
       s.track=audio.update(span,drive,true,0,profile.car,null,{
         x:v.x,z:v.z,yaw:v.yaw,speed:v.speed,step:v.step,height:v.height,wet:opt.wet,car:profile.car,
         seconds:s.seconds,serve:s.serve,focus:s.focus,station:roof.station
       });
       const eye=roof.camera(v,street.clientWidth/Math.max(1,street.clientHeight));
       world.roof(drive,span,eye,s);walk.project(eye);lastDraw=now;return;
     }
     audio.update(span,drive,true,0,profile.car,{x:v.x,z:v.z,yaw:v.yaw,speed:v.speed,step:v.step,height:v.height,walk:true,sealed:v.sealed,wet:opt.wet,car:profile.car});
     world.explore(drive,span,v);walk.project(world.walkCamera);lastDraw=now;return;
   }
   const control=openingFrame||opening?idle():poll(dt);
   if(walk||photo||chart||service)return;
   const simStart=performance.now();
   const driving=page==='drive';
   if(driving){
     carry+=dt;
     while(carry>=FIXED){
       driveKeys.sample(control,now-(carry-FIXED)*1000,stepInput);
       if(drive.racing){tape.record(drive,stepInput);lap?.sample(drive);recorder?.sample(drive);}
       presentation.before(drive);
       drive.step(stepInput);carry-=FIXED;
       if(drive.freeway?.arrival){
         carry=0;pullOver(true);
         return;
       }
     }
     if(drive.finish){settle();return;}
     syncPullIn();
     if(drive.rivalFinish){
       const collect=panel.querySelector<HTMLButtonElement>('.lb-collect');
       if(collect&&collect.dataset.pay!==String(drive.earned)){
         collect.hidden=false;collect.dataset.pay=String(drive.earned);
         collect.querySelector('span')!.textContent='Finish early · ¥'+drive.earned.toLocaleString('en-US');
       }
     }
     if(drive.time>cueTime&&cueTime>0){
       const coach=panel.querySelector<HTMLElement>('.lb-coach');if(coach)coach.hidden=true;cueTime=-1;
     }
   }else if(page==='result'&&opponent){
     if(opponent.next().done){
       opponent=undefined;
       const readout=panel.querySelector<HTMLElement>('[data-rival-time]');
       if(readout&&drive.rivalFinish)readout.textContent=sec(drive.rivalFinish);
     }
   }else if(page==='replay'){
     if(playing)seek(playTime+dt*rate,true);
   }else if(!paused&&page!=='result'&&from!=='result'){
     drive.clock+=dt;
   }
   const replay=page==='replay',moving=driving||(replay&&playing);
   const viewed=replay&&playback?playback:drive;
   if(moving&&lastDraw>0&&!cadence.due(now-lastDraw,opt.quality===2))return;
   const elapsedDraw=Math.min(.1,(now-lastDraw)*.001);
   const bay=page==='tune'&&world.floor?world.orbitCamera.position:null;
   audio.update(moving?elapsedDraw:dt,viewed,!moving,moving?viewed.rally||viewed.freeway?smooth((opt.wet-.85)/.15)*(1-viewed.road.enclosure(viewed.s)):world.rainAt(viewed.s,opt.wet):0,page==='tune'?profile.car:viewed.profile.car,
     bay?{x:bay.x,z:bay.z,yaw:Math.atan2(-bay.x,bay.z),height:bay.y,walk:false,step:0,speed:0,wet:opt.wet,car:profile.car}:null);
   const fixed=paused||page==='result'||(replay&&!playing);
   if(!moving&&!handset.active&&now-lastDraw<(fixed?100:32))return;
   const before=performance.now();
   const drawTime=fixed?0:elapsedDraw*(replay?rate:1);
   const picture=driving?presentation.sample(drive,carry/FIXED):viewed;
   // Both trailing views turn to show the space behind the car in R.
   // The cabin stays in the driver's seat. Q always checks the other way.
   const lookingBack=(driving||replay)&&((driving&&rear)!==(viewed.reverse&&opt.cam<2));
   world.render(picture,drawTime,!driving&&!replay&&!paused&&page!=='result',page==='tune',driving?best:undefined,page==='list',undefined,false,lookingBack,feet);
   if(page==='settings'){
     const label=panel.querySelector<HTMLElement>('[data-display]');
     const size=street.width+' × '+street.height;
     if(label&&label.textContent!==size)label.textContent=size;
   }
   reveal();
   handset.draw(now);
   lastDraw=now;
   if(driving){host.toggleAttribute('data-rear',lookingBack);hud.draw(picture,opt,touch,best,lookingBack);}
   telemetry.frames++;telemetry.time+=elapsedDraw;telemetry.sim+=before-simStart;
   telemetry.draw+=performance.now()-before;telemetry.peak=Math.max(telemetry.peak,raw*1000);
   if(telemetry.time>=1){telemetry.fps=telemetry.frames/telemetry.time;telemetry.time=0;telemetry.frames=0;telemetry.draw=0;telemetry.sim=0;}
 }
 const lobby=testing&&(params.has('showroom')||params.has('at'));
 if(lobby)enter(true);
 if(testing){
   const debug={drive:()=>drive,walk:()=>feet??walk,feet:()=>feet,rear:()=>rear,photo:()=>photo?.target,profile,opt,get world(){return world;},invoke,route,telemetry,cadence,page:()=>page,
     jump(s:number,x=0){drive.s=s;drive.x=x;drive.rivalS=s+23;drive.rivalX=3.65;drive.lateral=0;},
     launch:(mode:Mode='duel',id=0)=>{if(mode!=='ridge')profile.beaten=Math.max(profile.beaten,id);race(mode,id);drive.countdown=0;}
   };
   Object.assign(window,{__lowbeam:debug});
   if(import.meta.env.MODE!=='production'&&(import.meta.env.MODE==='test'||location.search.includes('studio'))){
     const mark=document.createElement('small');
     mark.className='lb-version';mark.textContent='LOWBEAM   /   '+build;host.append(mark);
     void import('./studio/tuning-panel.js').then(({showTuningPanel})=>{
       if(signal.aborted)return;
       const editor=showTuningPanel(tuning,{parent:host,arrows:'game',place:()=>drive.road.district(drive.s)});
       signal.addEventListener('abort',()=>editor.remove(),{once:true});
     });
   }
   if(params.has('at')){
     debug.launch('cruise');debug.jump(Number(params.get('at'))||0);opt.cam=clamp(Number(params.get('cam'))||0,0,3);
   }
 }
 function roll(){
   if(signal.aborted||!host.isConnected||frame)return;
   last=performance.now();
   frame=requestAnimationFrame(tick);
 }
 if(!lobby){
   opening=true;
   const current=world;
   const compiling=(fraction:number)=>advanceOpening(fraction===1?'Opening Bay 06':'Loading the expressway',.11+.49*fraction);
   compiling(0);
   void world.prepareNetwork(compiling).then(async()=>{
     if(signal.aborted||current!==world||locked)return;
     race('cruise',0,false,false,'garage');
     if(feet){
       advanceOpening('Lighting Bay 06',.69);
       await current.render(drive,0,false,false,undefined,false,undefined,true,false,feet);
       if(signal.aborted||current!==world||locked)return;
       advanceOpening('Opening Bay 06',.94);
     }
     opening=false;
     roll();
   }).catch(error=>{
     if(signal.aborted||current!==world||locked)return;
     opening=false;
     console.error(error);
     leaveDeck();enter(true);note('Workshop unavailable. Choose Free roam to retry.');roll();
   });
 }else if(import.meta.env.MODE==='test'&&!params.has('preload'))roll();
 else void world.prepare(drive).then(roll,roll);
 return ()=>{
   cancelAnimationFrame(frame);
   if(drive.freeway&&!drive.finish){drive.saveCondition();save();}
   service?.dispose();chart?.dispose();photo?.dispose();walk?.dispose();feet?.dispose();release();audio.dispose();handset.dispose();world.dispose();host.remove();intro.remove();
   if(testing)Reflect.deleteProperty(window,'__lowbeam');
 };
};
