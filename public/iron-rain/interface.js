'use strict';
const $=id=>document.getElementById(id);
const visible=(id,show,layout='block')=>$(id).style.display=show?layout:'none';
const label=(id,str)=>{if($(id).textContent!==String(str))$(id).textContent=str};
let muted=false,toastTime=0,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
function notify(msg,duration=2){
  if(mode!=='build')return;
  toastTime=duration;label('toast',msg);visible('toast',true)
}
function cancel(){
  focus=hover=-1;
  visible('toast',false);sync()
}
function sync(){
  label('cash',cash);label('number','0'+wave);label('hp',hp);
  $('life').firstChild.style.width=hp+'%';$('life').firstChild.style.background=hp<=30?'#ff6750':'';
  label('speed',speed+'x');
  if(mode!=='build'||active<0)return;
  const p=pads[active],w=types[0],price=w.upgrade[p.lv];
  label('gunName',w.name+' 0'+(active+1));
  label('level','Lv '+p.lv);
  label('power',w.damage[p.lv]+' DMG');
  label('reach',(w.range+18*(p.lv-1))+' Range');
  const icon=$('gunIcon');
  if(icon.dataset.level!==String(p.lv)){
    icon.dataset.level=p.lv;
    c=icon.getContext('2d');c.clearRect(0,0,icon.width,icon.height);
    turret(0,16,34,-.23,p.lv);c=screen
  }
  $('buy').disabled=!price;
  label('upgradeLabel',price?'Upgrade':'Max level');
  $('buy').classList.toggle('poor',cash<price);
  $('buy').setAttribute('aria-label',price?'Upgrade gun '+(active+1)+' for '+price+' alloy':'Max level');
  label('price',price||'');
  $('focus').classList.toggle('selected',focus>=0||!!p.focus);
  label('priorityLabel',focus>=0?'Cancel':p.focus?'Clear priority':'Set priority');
  canvas.style.cursor=focus>=0?'crosshair':'grab';
  visible('hint',!p.cost);visible('refund',!!p.cost,'flex');
  label('refundAmount','+'+p.cost);
  $('refund').setAttribute('aria-label','Reset this gun to level 1 and refund '+p.cost+' alloy');
  document.querySelectorAll('.pad').forEach((el,i)=>{
    el.setAttribute('aria-label',w.name+' '+(i+1)+' · level '+pads[i].lv);
    el.setAttribute('aria-pressed',String(active===i))
  })
}
// In the Playground the parent shell owns navigation. Give the wave the
// entire stage, then restore Library on pause, in build mode and at results.
function syncHost(){
  window.frameElement?.toggleAttribute('data-bare', !paused&&(mode==='fight'||mode==='clear'))
}
function interfaceMode(){
  syncHost();
  const setup=mode==='build';
  $('interface').classList.toggle('cinematic',!setup);
  active=setup?0:-1;
  if(setup)label('phase','Build phase');
  $('cover').classList.remove('ending');visible('cover',false);canvas.style.cursor=setup?'grab':'none';
  if(setup)syncView()
}
function padClick(i){
  if(mode!=='build'||paused||!pads[i])return;
  active=i;cancel()
}
function upgrade(i){
  if(mode!=='build'||paused||!pads[i]||!types[0].upgrade[pads[i].lv])return;
  const p=pads[i],price=types[0].upgrade[p.lv];
  if(cash<price){notify('Need '+(price-cash)+' more alloy');return}
  cash-=price;p.cost+=price;p.lv++;active=i;
  sfx.play('upgrade',p.x/360-1,p.lv);
  ring(p.x,p.y-12,44,aqua);spark(p.x,p.y-12,27,aqua);cancel()
}
function refund(){
  if(mode!=='build'||paused||active<0)return;
  const p=pads[active];
  if(!p.cost)return;
  cash+=p.cost;p.cost=0;p.lv=1;
  if(p.focus)previewTarget(p.focus,p);
  ring(p.x,p.y-12,32,gold);cancel()
}
function priority(){
  if(mode!=='build'||paused||active<0)return;
  const p=pads[active];
  if(focus>=0||p.focus){p.focus=null;cancel();return}
  focus=active;mouse.x=402;mouse.y=258;previewTarget(mouse);sync();notify('Tap the field to set priority',4)
}
function previewTarget(pt,p=pads[focus]){
  const range=types[0].range+18*(p.lv-1);
  const field=canvas.getBoundingClientRect(),controls=$('dock').getBoundingClientRect();
  const portrait=matchMedia('(max-aspect-ratio:1/1)').matches;
  // The gun deck maps the battlefield's y coordinate to the horizontal axis.
  const bottom=deck.numberedPads()?H:H*(portrait?(field.right-controls.right)/field.width:(controls.top-field.top)/field.height);
  pt.y=clamp(pt.y,202,min(325,bottom-11,p.y+sqrt(range**2-(240-p.x)**2)/1.42));
  const maxX=p.x+sqrt(range**2-((pt.y-p.y)*1.42)**2);
  pt.x=clamp(pt.x,240,min(W-5,maxX))
}
function setTarget(pt){
  const p=pads[focus];
  p.focus={x:pt.x,y:pt.y};ring(p.focus.x,p.focus.y,32,aqua);cancel()
}
function toggleSpeed(){speed=3-speed;sync()}
function nextView(){return deck.active?'2D side view':'3D gun deck'}
function syncSelectors(){
  // Keep the numbered controls available until the moving hardpoints
  // have settled back under their broadside hit areas.
  const panel=deck.numberedPads();
  if($('interface').classList.contains('deck')===panel)return;
  $('interface').classList.toggle('deck',panel);
  document.querySelectorAll('.pad').forEach(el=>el.classList.toggle('panel',panel));
  label('gunHint',panel?'Tap 01–03':'Tap a gun')
}
function syncView(){
  syncSelectors();
  $('halfView').classList.toggle('selected',deck.target===.5);
  label('viewLabel',deck.active?'2D':'3D');
  const action='Switch to '+nextView();
  $('view').setAttribute('aria-label',action);
  $('view').title=action+' (V) · Drag the battlefield to orbit'
}
function setView(value,animate=true){
  if(mode==='lost'||mode==='won')return;
  deck.turn(value,animate);
  syncView();
  if(paused)pause()
}
function switchView(){setView(deck.active?0:1)}
function halfView(){setView(.5)}
function audio(){
  muted=!muted;sfx.mute(muted);$('sound').classList.toggle('muted',muted);
  label('sound',muted?'Unmute':'Mute');
  if($('audioToggle'))label('audioToggle',muted?'Sound off':'Sound on')
}
const touchScreen=matchMedia('(pointer: coarse)');
const installed=()=>navigator.standalone||matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
const nativeFull=()=>document.fullscreenElement||document.webkitFullscreenElement;
const canExpand=()=>document.fullscreenEnabled||document.webkitFullscreenEnabled;
let triedFullscreen=false;
async function expand(){
  const root=document.documentElement;
  if(root.requestFullscreen)await root.requestFullscreen();
  else await root.webkitRequestFullscreen()
}
function beginWave(){
  if(mode!=='build'||paused)return;
  if(!window.frameElement&&touchScreen.matches&&!triedFullscreen&&!installed()&&!nativeFull()&&canExpand()){
    triedFullscreen=true;expand().catch(()=>{})
  }
  launch()
}
function fullLabel(){
  if(!$('full'))return;
  label('full',nativeFull()?'Exit fullscreen':installed()?'Fullscreen on':'Fullscreen');
  $('full').disabled=!!installed()&&!nativeFull()
}
document.addEventListener('fullscreenchange',fullLabel);
document.addEventListener('webkitfullscreenchange',fullLabel);
function pause(){
  if(mode==='lost'||mode==='won')return;
  paused=!paused;
  syncHost();
  $('interface').classList.toggle('cinematic',paused||mode!=='build');
  visible('cover',paused,'grid');sfx.battle(!paused&&mode==='fight');
  if(!paused)return;
  $('modal').innerHTML=`<div class="pause-menu">
    <div><h2>Iron Rain &nbsp; / &nbsp; Wave 0${wave}</h2><h1>Paused</h1>
    <p class="stats">Bastion ${hp}/100 &nbsp; • &nbsp; ${cash} alloy${mode==="fight"?"<br>"+(queued.length+units.length)+" troops left":""}</p>
    <p id="guide">Tap ${deck.numberedPads()?'01–03':'a Gatling'} or press 1–3 between waves.<br>Upgrade it or set its priority area.<br>All three guns fire automatically.</p>
    <p id="install" hidden>For fullscreen on iPhone, open this game in Safari. Tap Share, then Add to Home Screen. Launch the game from its new icon.</p>
    <p>Drag left for 3D, right for 2D.<br>Release to hold any angle.<br>H for 45° · V to switch ends.</p></div>
    <div><div id="controls"><button id="rate">Speed ${speed}x</button><button id="audioToggle">Sound ${muted?'off':'on'}</button>
    <button id="shake">Flashes ${reduced?'low':'full'}</button><button id="full">Fullscreen</button>
    <button id="pauseHalf" aria-keyshortcuts="H">45° view</button>
    <button id="pauseView" aria-keyshortcuts="V">${nextView()}</button></div>
    <button class="action" id="resume">Resume</button><button class="sub" id="restart">Restart siege</button></div></div>`;
  $('resume').onclick=pause;$('audioToggle').onclick=audio;$('pauseView').onclick=switchView;$('pauseHalf').onclick=halfView;
  $('rate').onclick=()=>{toggleSpeed();label('rate','Speed '+speed+'x')};
  $('shake').onclick=()=>{reduced=!reduced;label('shake',reduced?'Flashes low':'Flashes full')};
  $('shake').setAttribute('aria-label','Toggle reduced flashes and screen shake');
  fullLabel();
  $('full').onclick=async()=>{
    try{
      if(nativeFull())await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
      else if(canExpand())await expand();
      else throw Error();
      fullLabel()
    }catch{
      $('guide').hidden=!$('guide').hidden;$('install').hidden=!$('guide').hidden;
      if(!/iPhone|iPad|iPod/.test(navigator.userAgent)&&!(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1))
        label('install','Fullscreen is unavailable here. Open the game in a separate browser tab to use all available space.')
    }
  };
  $('restart').onclick=()=>{
    label('restart','Confirm restart');
    $('restart').onclick=()=>{paused=false;newGame()}
  }
}
function results(win){
  syncHost();
  visible('toast',false);
  label('phase',win?'Evacuated':'Signal lost');
  $('cover').classList.toggle('ending',!reduced);
  visible('cover',true,'grid');
  $('modal').innerHTML='<h2>Iron Rain &nbsp; / &nbsp; Wave 0'+wave+'</h2><h1>'+(win?'Vesper holds':'Bastion fallen')+'</h1><p>'+kills+' enemies destroyed &nbsp; • &nbsp; '+hp+' hull left</p><p>'+(win?'The last ships lift through the rain.<br>The evacuation is complete.':'The landing force broke through.<br>Reserve alloy for new sieges: +'+bonus)+'</p><button class="action" id="again">'+(win?'Play again':'Rebuild')+'</button>';
  $('again').onclick=newGame
}
$('buy').onclick=()=>upgrade(active);
$('focus').onclick=priority;
$('refund').onclick=refund;
slots.forEach(([x,y],i)=>{
  let el=document.createElement('button');el.className='pad';el.style.left=(x+13)/W*100+'%';el.style.top=(y-10)/H*100+'%';
  el.dataset.gun='0'+(i+1);
  $('pads').append(el);
  el.onpointerenter=()=>hover=i;el.onpointerleave=()=>hover=-1;el.onclick=()=>padClick(i)
});
$('start').onclick=beginWave;$('speed').onclick=toggleSpeed;$('sound').onclick=audio;$('pause').onclick=pause;$('view').onclick=switchView;
$('halfView').onclick=halfView;
function pointer(e){
  if(mode!=='build'||paused)return;
  let box=canvas.getBoundingClientRect(),portrait=matchMedia('(max-aspect-ratio:1/1)').matches;
  let u=(e.clientX-box.left)/box.width,v=(e.clientY-box.top)/box.height;
  mouse.x=W*(portrait?v:u);mouse.y=H*(portrait?1-u:v);
  if(focus>=0)Object.assign(mouse,deck.pick(mouse.x,mouse.y));
  if(focus>=0)previewTarget(mouse)
}
// Orbit along the displayed long edge, including the rotated portrait
// layout. A little finger jitter must not consume a tap on the beach.
let drag=null;
canvas.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||paused||mode==='lost'||mode==='won')return;
  const portrait=matchMedia('(max-aspect-ratio:1/1)').matches;
  const box=canvas.getBoundingClientRect();
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,portrait,mode,moved:false,turning:false,
    width:portrait?box.height:box.width,slop:e.pointerType==='mouse'?3:7};
  canvas.setPointerCapture(e.pointerId)
});
function endDrag(){
  drag=null;
  canvas.style.cursor=mode==='build'?(focus>=0?'crosshair':'grab'):'none'
}
function trackCamera(e){
  if(!drag||drag.id!==e.pointerId||paused||mode==='lost'||mode==='won')return;
  let dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(drag.portrait)[dx,dy]=[dy,dx];
  if(!drag.turning){
    if(max(abs(dx),abs(dy))<drag.slop)return;
    drag.moved=true;
    if(abs(dx)<drag.slop||abs(dx)<abs(dy)*.85)return;
    drag.turning=true;
    if(mode==='build')canvas.style.cursor='grabbing'
  }
  // Incremental movement lets a finger reverse at either end with no
  // dead travel. There is no release velocity or snap to a preset.
  drag.x=e.clientX;drag.y=e.clientY;
  if(dx){
    deck.turn(deck.progress-dx/(drag.width*.6),false);
    if(mode==='build')syncView()
  }
}
window.addEventListener('pointermove',e=>{if(drag)trackCamera(e);else pointer(e)});
for(const event of ['pointercancel','lostpointercapture']){
  canvas.addEventListener(event,e=>{if(drag?.id===e.pointerId)endDrag()})
}
canvas.addEventListener('pointerup',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  trackCamera(e);
  const tap=!paused&&!drag.moved&&mode===drag.mode;
  endDrag();
  if(!tap)return;
  if(mode==='fight')pause();
  else if(mode==='build'){
    if(focus>=0){pointer(e);setTarget(mouse)}
    else cancel()
  }
});
// A compatibility click must not reach the newly opened pause controls.
canvas.addEventListener('touchend',e=>{if(e.cancelable)e.preventDefault()},{passive:false});
window.addEventListener('pointerdown',()=>sfx.init());
window.addEventListener('blur',()=>{endDrag();if(mode==='fight'&&!paused)pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='fight'&&!paused)pause()});
document.addEventListener('contextmenu',e=>{e.preventDefault();if(mode==='build'&&!paused)cancel()});
document.addEventListener('click',e=>{if(e.target.closest('button')){sfx.init();sfx.play('click')}});
document.addEventListener('pointerover',e=>{if(e.target.closest('button')&&e.pointerType!=='touch')sfx.play('hover')});
window.addEventListener('keydown',e=>{
  const orbitKey=!e.ctrlKey&&!e.metaKey&&!e.altKey;
  if(orbitKey&&!paused&&(e.code==='ArrowLeft'||e.code==='ArrowRight')){
    e.preventDefault();
    setView(deck.progress+(e.code==='ArrowLeft'?-1:1)*(e.shiftKey?5:1)/90,false);
    return
  }
  if(e.repeat)return;
  sfx.init();let code=e.code;
  if(code==='KeyM'){audio();return}
  if(code==='KeyV'&&orbitKey){switchView();return}
  if(code==='KeyH'&&orbitKey){halfView();return}
  if(code==='Escape'&&!paused&&mode==='build'&&focus>=0){cancel();return}
  if(code==='Escape'||code==='KeyP'){pause();return}
  if(paused)return;
  if(code==='Space'){e.preventDefault();if(mode==='build')beginWave()}
  if(code==='KeyF')toggleSpeed();
  if(/^Digit[1-3]$/.test(code))padClick(Number(code.at(-1))-1)
});
let last=performance.now();
function frame(now){
  let dt=clamp((now-last)/1000,0,.065);last=now;
  if(!paused){
    if(toastTime>0){toastTime-=dt;if(toastTime<=0)visible('toast',false)}
    if(freeze>0)freeze-=dt;
    else{
      let left=dt*(mode==='fight'?speed:1);
      while(left>0){let step=min(left,.018);tick(step);left-=step}
    }
    deck.render(dt);
    if(mode==='build')syncSelectors()
  }
  requestAnimationFrame(frame)
}
// A shared link can start at a favorite angle. Later waves keep whatever
// view the player last chose, including an arbitrary point between presets.
const initialAngle=Number(new URLSearchParams(location.search).get('view'));
if(Number.isFinite(initialAngle)&&initialAngle>0&&initialAngle<=90)deck.turn(initialAngle/90,false);
newGame();requestAnimationFrame(frame)
