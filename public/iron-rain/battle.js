'use strict';
const slots=[[138,115],[162,188],[130,257]];
const gunReach=51;
const waves=[2016,2304,2592,3024,3456];
// Old impact scars wash away in the surf. Bound both their lifetime and cost.
const scars=new Array(220);
let scarIndex=0;
function scar(x,y,w,h,glint=0){
  scars[scarIndex++%scars.length]={x,y,w,h,glint,at:time}
}
let batteryState='Standby',rounds=0,interval=0,cycle=0,markX=480,markY=256,azimuth=0;
let drops=[],lightning=0,bolt=0,nextThunder=6;
let endingAt=0,startHP=100,pendingChime='';
let mode='build',paused=false,speed=1,time=0,elapsed=0,wave=1,cash=240,hp=100,kills=0,leaks=0,bonus=0,total=0;
let pads=[],units=[],fx=[],shots=[],queued=[],bannerTimer=0,shock=0,freeze=0,kick=0,damage=0,whiteout=0,aim=.105;
let hover=-1,active=-1,focus=-1,mouse={x:510,y:265,over:false};
let impulseX=0,impulseY=0,panX=0,panY=0;
const mx=slots[1][0],my=slots[1][1]-12;
armor();
let muzzleLight=0;
function loadBonus(){
  try{return clamp(parseInt(localStorage.getItem('vesperSalvage'))||0,0,160)}catch{return 0}
}
function newGame(){
  bonus=loadBonus();hp=100;cash=240+bonus;wave=1;kills=leaks=0;speed=1;
  pads=slots.map(([x,y])=>({x,y,type:0,lv:1,angle:atan2(270-y,526-x),cd:0,recoil:0,light:0,cost:0,focus:null,
    count:0,rotation:0,heat:0}));
  fx=[];shots=[];scars.fill(null);scarIndex=0;
  muzzleLight=damage=kick=freeze=shock=whiteout=0;aim=.105;
  prepare()
}
function enemy(x,y,kind=0,banner=false,lane=y){
  const life=[17,21,25,30,34][wave-1]*[1,.55,3.5,108][kind];
  return {x,y,kind,banner,hp:life,life,speed:r(.87,1.14)*([34,36,39,42,44][wave-1])*[1,1.46,.74,.4][kind],phase:r(0,7),lane,step:r(0,8),hurt:0,vx:0,vy:0}
}
function prepare(){
  drops=[];lightning=0;mode='build';elapsed=0;leaks=0;
  batteryState='Standby';rounds=interval=cycle=azimuth=0;
  impulseX=impulseY=panX=panY=0;
  for(let p of pads){p.count=p.light=p.recoil=p.cd=p.heat=0;p.gunX=p.trackX=526;p.gunY=p.trackY=270;p.angle=atan2(270-p.y,526-p.x)}
  units=[];shots=[];queued=[];total=waves[wave-1];
  const groups=wave<4?4:5;
  for(let n=0;n<groups;n++)for(let i=0;i<3;i++){
    let x=[613,656,603][i]+(n?ri(-26,10):0),y=[220,266,315][i];
    let at=n*9.25+[-2.4,-2.07,-.61][i];
    drops.push({x,y,at,duration:6.25,started:at<0,landed:at<-2})
  }
  // An advance column is already on the ramp when the player takes command.
  for(let i=0;i<106;i++){
    let second=i%3===0,distance=second?r(2,62):r(1,137),x=(second?605:562)-distance,y=(second?264:218)+distance*.26+r(-1,1)*(distance*.18+7);
    units.push(enemy(x,y,0,i%39===0,y+r(-6,24)))
  }
  cancel();interfaceMode();sync()
}
function launch(){
  if(mode!=='build'||paused)return;
  cancel();startHP=hp;mode='fight';sfx.battle(true);sfx.play('start');elapsed=0;
  nextThunder=r(1.1,2.4);
  let n=total-units.length;
  for(let [j,d] of drops.entries()){
    let count=floor(n/drops.length)+(j<n%drops.length?1:0);
    for(let i=0;i<count;i++){
      let at=d.at+2.27+(i+r(0,.82))/count*d.duration;
      let kind=wave>=2&&R()<.13?1:wave>=3&&R()<.006*wave?2:0;
      if(wave===5&&j===7&&i===21)kind=3;
      let lane=clamp(d.y+sin(i*.079+j*3)*25+r(-19,19)+[12,0,-10][j%3],206,325);
      queued.push({at,kind,x:d.x-51+ri(-5,5),y:d.y-2+r(-5,4),lane,banner:i%66===2})
    }
  }
  queued.sort((a,b)=>b.at-a.at);
  interfaceMode();sync();
}
// The outcome is final immediately. Keep the last burst and the physical
// mounts live while the ammunition feed is shut off and the ports close.
function standDown(outcome){
  endingAt=time;mode=outcome;
  pendingChime=outcome==='clear'?'clear':outcome==='won'?'win':'';
  sfx.battle(false);
  for(const p of pads){
    p.trackX=p.gunX;p.trackY=p.gunY;p.residual=p.heat
  }
  const hot=max(...pads.map(p=>p.residual));
  if(hot>.16&&batteryState!=='Venting')sfx.play('coast',-.54,hot);
  batteryState='Cooling'
}
function settle(start,length){
  const t=clamp((time-endingAt-start)/length,0,1);
  return t*t*(3-2*t)
}
function battleFraming(){
  return mode==='fight'?1:mode==='build'?0:1-settle(.34,1.18)
}
function mountExtension(i){
  if(mode==='build')return 0;
  const open=clamp((elapsed-.58-i*.32)*1.8,0,1);
  return mode==='fight'?open:open*(1-settle(.54+i*.08,.8))
}
function finish(win){
  standDown(win?'won':'lost');
  if(!win)sfx.play('lose');
  if(!win){
    wreck(104,151,57);wreck(61,118,37);
    bonus=min(160,bonus+min(80,floor(kills/10)*10));
    try{localStorage.setItem('vesperSalvage',String(bonus))}catch{}
  }
  sync();results(win)
}
function clearWave(){
  if(wave===5){finish(true);return}
  standDown('clear');
  const reward=leaks||hp<startHP?48:80;
  cash+=reward;hp=min(hp+18,100);sync();
  bannerTimer=1.65
}
function spark(x,y,n,k,speed=74,origin=null){
  for(let i=0;i<n;i++)fx.push({type:'bit',x,y,origin,vx:r(-speed,speed),vy:r(-speed*1.35,14),k:i%3?k:gold,age:0,life:r(.13,.63),size:ri(1,2)})
}
function ring(x,y,size,k,life=.38){fx.push({type:'ring',x,y,size,k,age:0,life})}
function tracer(x,y,X,Y,k,size,life){fx.push({type:'line',x,y,X,Y,k,size,age:0,life})}
function hit(e,v,scatter=0){
  if(e.hp<=0)return;
  e.hp-=v;e.hurt=.061;
  if(e.hp>0){
    if(e.kind!==3)e.vx+=scatter;
    if(scatter>0&&e.kind>=2&&e.hurt>0)spark(e.x,e.y-8,1,'#a8d9e3',57);
    return
  }
  kills++;cash+=e.kind===3?60:e.kind===2?1:kills%13===0?1:0;
  if(kills%2===0)sfx.play('hit',e.x/360-1);
  spark(e.x,e.y-5,e.kind===3?40:2,fire);
  fx.push({type:'body',x:e.x,y:e.y-4,vx:r(-.41,1)*scatter,vy:-r(38,103)-scatter*.32,age:0,life:r(.45,.99),k:ink});
  scar(e.x,e.y,ri(5,13),ri(1,3));
  if(e.kind===3){wreck(e.x,e.y,46);}
}
function wreck(x,y,size){
  jolt(129,-119,5.8);
  freeze=.026;whiteout=.13;
  spray(x,y,45,142);
  fx.push({type:'plume',x,y,age:0,life:.67,size});
  sfx.play('blast',x/360-1);
  spark(x,y,37,fire,146);
  for(let i=0;i<11;i++)fx.push({type:'cloud',x:x+r(-.45,.45)*size,y:y+r(-.23,.2)*size,vx:r(-24,24),vy:r(-54,-10),age:-r(0,.1),size:r(.14,.37)*size,life:r(.46,.95)});
  fx.push({type:'flash',x,y,age:0,life:.24,size});
  scar(x,y,size,size*.42)
}
// A damped kick away from the muzzle, followed by the hit on the flats.
function jolt(x,y,strength){
  impulseX+=x;impulseY+=y;shock=max(shock,strength)
}
function chargeBattery(){
  batteryState='Charging';cycle=.84;sfx.play('spool',-.62)
}
// A spin of the Gatling releases a short rake of individually timed bolts.
// The converging middle shot and the loose outer shots all carry damage.
function fireSpray(p,x,y,lead=false){
  const u=cos(p.angle),v=sin(p.angle), ox=p.x+gunReach*u,oy=p.y-12+gunReach*v;
  const w=types[0],power=w.damage[p.lv],span=hypot(x-ox,y-oy);
  const spread=clamp(span*.095,12,32), direction=p.count%2?1:-1;
  const feed=(lead?.086:w.rate)*(1-.044*(p.lv-1));
  const load=r(.77,1);
  p.recoil=5*load;p.light=load;p.heat=min(1,p.heat+.27);
  const mount=pads.indexOf(p);
  p.trackX=x;p.trackY=y;
  for(let i=0;i<5;i++){
    let offset=(i-2)*.5*direction;
    const bore=sin(p.rotation+i*1.047)*4;
    let X=clamp(x+offset*r(-16,16)+r(-2,2),211,619);
    let Y=clamp(y+offset*spread*r(.72,1.26)+r(-2,2),201,333);
    let sx=ox-v*bore,sy=oy+u*bore;
    let distance=max(1,hypot(X-sx,Y-sy));
    shots.push({mount,bore,ox:sx,oy:sy,x:X,y:Y,age:-i*feed*.192,life:.018+distance/r(1630,2110),
      size:lead?8.8:6.35,power,lead,hot:i===2,length:r(32,70),distance})
  }
  if(lead){
    const start=rounds===1;
    kick=(start?15:11)*load;
    muzzleLight=reduced?.095:load*(start?.87:.55);
    jolt(-111*load,-58*load,2.5*load);
    sfx.play(start?'main':'volley',-.51)
  }else{
    jolt(-34*load,-34*v,1.2*load);
    sfx.play('gun',p.x/360-1,p.lv)
  }
  const origin=gunPose(mount);
  fx.push({type:'steam',x:ox,y:oy,origin,vx:r(-31,31),vy:r(-45,-25),size:r(4,9),life:r(.22,.54),age:0});
  spark(ox,oy,lead?4:2,gold,126,origin);
  fx.push({type:'case',mount,x:p.x-10,y:p.y-12,vx:r(-108,-41),vy:r(-92,12),life:r(.58,1.25),age:0})
}
function engage(dt){
  cycle-=dt;interval-=dt;azimuth-=dt;
  const p=pads[1];
  if(batteryState==='Standby'){
    if(units.length&&elapsed>1.92)chargeBattery();
    return
  }
  if(batteryState==='Venting'){
    if(cycle<=0)chargeBattery();
    return
  }
  if(azimuth<=0){
    azimuth=.22;
    const bins=new Float32Array(10*5);
    let best=0,idx=-1,priority=null,nearest=89;
    for(let e of units){
      if(p.focus&&hypot(e.x-p.x,(e.y-p.y)*1.42)<=types[0].range+18*(p.lv-1)){
        let d=hypot(e.x-p.focus.x,e.y-p.focus.y);
        if(d<nearest){priority=e;nearest=d}
      }
      if(e.x<334||e.x>440)continue;
      let i=clamp(floor((e.x-334)/11),0,9)+10*clamp(floor((e.y-203)/26),0,4);
      bins[i]+=(e.kind===3?28:e.kind===2?2:1)*(1+(563-e.x)*.006)
    }
    for(let i=0;i<bins.length;i++){
      let score=bins[i]*(1+.25*sin(i+elapsed*3));
      if(score>best){best=score;idx=i}
    }
    if(priority){markX=priority.x;markY=priority.y}
    else if(idx>=0){markX=327+idx%10*11;markY=216+floor(idx/10)*26}
    else{markX=380+45*cos(elapsed*1.93);markY=265+49*sin(elapsed*2.08)}
  }
  let goal=atan2(markY-my,markX-mx);
  aim+=clamp(goal-aim,-1.67*dt,1.67*dt);
  p.angle=aim;
  if(batteryState==='Charging'){
    p.heat=max(p.heat,(1-cycle/.84)*.8);
    if(cycle>0)return;
    batteryState='Firing';rounds=0;interval=0
  }
  if(interval>0)return;
  interval+=.086*(1-.044*(p.lv-1));
  rounds++;p.count++;
  let x=clamp(markX+r(-13,13),242,565);
  let y=clamp(my+(x-mx)*Math.tan(aim)+r(-6,6),202,333);
  fireSpray(p,x,y,true);
  if(rounds===100){
    batteryState='Venting';cycle=1.65;sfx.play('vent',-.65);
    for(let i=0;i<27;i++)fx.push({type:'steam',x:mx+r(-19,35),y:my+r(-8,8),vx:r(-49,4),vy:r(-62,-21),size:r(5,14),life:r(.58,1.52),age:-r(0,.7)})
  }
}
function spray(x,y,n,force){
  for(let i=0;i<n;i++){
    let a=r(-1,1);
    fx.push({type:'mud',x:x+r(-6,6),y,vx:a*force*.65,vy:-r(.2,1.4)*force*(1-abs(a)*.45),k:i%4===0?'#b0d3dc':i%3===0?'#41424b':'#101421',age:0,life:r(.32,.94),size:ri(1,3)})
  }
}
function track(p,i,dt){
  const w=types[0],range=w.range+18*(p.lv-1);
  p.cd-=dt;
  if(p.cd>0||elapsed<2.81+i*.102)return;
  // Interleave the streams so each gun rakes a different strip of beach.
  const lane=219+i*41, bias=24*sin(elapsed*1.86+i);
  let goal=null,best=1e6;
  for(let e of units){
    if(e.hp<=0)continue;
    const a=e.x-p.x,b=(e.y-p.y)*1.42;
    if(a*a+b*b>range*range)continue;
    let score=e.x+.85*abs(e.y-lane-bias);
    if(p.focus){
      let d=hypot(e.x-p.focus.x,e.y-p.focus.y);
      if(d<89)score=d-140
    }
    if(e.kind===3)score-=200;
    else if(e.kind===2)score-=29;
    if(score<best){goal=e;best=score}
  }
  if(!goal){p.cd=.054;return}
  const lead=.026+hypot(goal.x-p.x,goal.y-p.y)/1850;
  let x=goal.x-(goal.charge?0:goal.speed)*lead+r(-2,2),y=goal.y+r(-2,2);
  p.angle=atan2(y-p.y+12,x-p.x);
  p.count++;
  p.cd=max(-dt,p.cd)+w.rate*(1-.044*(p.lv-1));
  if(p.count%50===0)p.cd+=.41+i*.13;
  fireSpray(p,x,y)
}
// The last few splashes must not change the seed of the next landing.
const sprayRandom=rng(778758);
function landBolt(s,live){
  const x=s.x,y=s.y;
  // Ground strikes tear thin fans of wet earth up in the direction of
  // travel. Only destroyed machinery uses the explosion effect.
  let contact=false;
  if(live)for(let e of units){
    let dx=e.x-x,dy=e.y-y,reach=e.kind===3?25:s.size;
    if(dx*dx+dy*dy<reach*reach&&e.hp>0){
      contact=true;hit(e,s.power,s.hot?42:24)
    }
  }
  const rand=live?R:sprayRandom;
  const range=(a,b)=>a+rand()*(b-a),integer=(a,b)=>floor(range(a,b+1));
  let force=s.hot?1:range(.39,.8);
  if(s.hot){
    jolt(11,-13,.74);
    sfx.play('hit',x/360-1);
    scar(x,y,integer(4,13),integer(1,3),integer(2,7))
  }
  fx.push({type:'strike',x,y,age:0,life:range(.047,.105),size:force});
  const count=s.hot?5:2;
  for(let i=0;i<count;i++){
    let chip=i===0&&(contact||s.hot);
    let vx=chip?range(45,218):range(-37,130)*force,vy=-range(19,126)*force;
    fx.push({type:'shard',x:x+range(-2,2),y,vx,vy,chip,age:0,
      life:chip?range(.055,.19):range(.17,.47),
      k:chip?(rand()<.45?'#ffe4aa':'#f6672c'):i%3?'#131215':'#877e73'})
  }
  if(s.hot&&rand()<.53)fx.push({type:'silt',x,y,vx:range(-28,1),vy:range(-32,-13),size:range(5,11),age:0,life:range(.37,.83)})
}
function advanceShots(dt){
  for(const s of shots){
    if(s.age<=0&&s.age+dt>=0&&!s.origin)s.origin=gunPose(s.mount);
    s.age+=dt;
    if(s.age>=s.life)landBolt(s,mode==='fight')
  }
  shots=shots.filter(s=>s.age<s.life)
}
function coolBattery(dt){
  elapsed+=dt;
  if(shots.length)advanceShots(dt);
  const age=time-endingAt;
  for(const [i,p] of pads.entries()){
    const park=settle(.29+i*.06,.91);
    p.gunX=p.trackX+(526-p.trackX)*park;p.gunY=p.trackY+(270-p.trackY)*park
  }
  if(age>=1.05&&pendingChime){sfx.play(pendingChime);pendingChime=''}
  if(age>=1.53)batteryState='Standby'
}
const crowd=new Uint16Array(256*100);
function tick(dt){
  impulseX+=(-panX*640-impulseX*22)*dt;impulseY+=(-panY*670-impulseY*26)*dt;
  panX+=impulseX*dt;panY+=impulseY*dt;
  time+=dt;lightning=reduced?0:max(0,lightning-2.6*dt);
  muzzleLight*=exp(-dt*10.8);
  shock=max(0,shock-dt*24);kick=max(0,kick-dt*105);whiteout=max(0,whiteout-dt*.91);damage=max(0,damage-dt*1.6);
  if(bannerTimer>0){bannerTimer-=dt;if(bannerTimer<=0&&mode==='clear'){wave++;prepare()}}
  for(let f of fx){
    // Keep the lateral position of airborne debris separate from its lift.
    if(f.vx!=null&&f.lane==null)f.lane=f.y;
    f.age+=dt;if(f.vx!=null){f.x+=f.vx*dt;f.y+=f.vy*dt;if(f.type!=='cloud'&&f.type!=='steam'&&f.type!=='silt')f.vy+=dt*(f.type==='mud'||f.type==='shard'?515:265)}
  }
  fx=fx.filter(f=>f.age<f.life);
  for(let p of pads){
    p.heat=max(0,p.heat-dt*1.37);p.light=max(0,p.light-dt*13.5);
    p.recoil=max(0,p.recoil-dt*61);p.rotation+=dt*p.heat*26;
    if(mode!=='fight')p.angle=atan2(270-p.y,526-p.x);
    else if(elapsed<2.76)p.heat=max(p.heat,clamp((elapsed*149-18-p.y)/171,0,.75))
  }
  if(mode!=='fight'){
    aim+=(.105-aim)*dt*4;
    if(batteryState==='Cooling')coolBattery(dt);
    return
  }
  elapsed+=dt;
  if(elapsed>nextThunder){
    nextThunder=elapsed+r(4.9,8.1);bolt=ri(300,636);lightning=reduced?0:1;sfx.play('thunder',bolt/360-1)
  }
  for(let d of drops){
    if(elapsed>=d.at&&!d.started){sfx.play('drop',d.x/360-1);d.started=true}
    if(elapsed>=d.at+1.98&&!d.landed){
      d.landed=true;jolt(8,52,1.4);spray(d.x-43,d.y,30,74);sfx.play('land',d.x/360-1)
    }
  }
  engage(dt);
  while(queued.length&&queued[queued.length-1].at<=elapsed){
    let q=queued.pop();
    if(q.kind===3){sfx.play('boss',.84);}
    units.push(enemy(q.x,q.y,q.kind,q.banner,q.lane))
  }
  // Rasterize troop density once per step, then let each unit move
  // toward gaps in the formation as its column fans out.
  crowd.fill(0);
  for(let e of units)crowd[(e.x>>2)+(e.y>>2)*256]++;
  for(let e of units){
    e.hurt=max(0,e.hurt-dt);e.step+=dt*(e.kind===3?4:14);
    let charging=false;
    if(e.kind===2&&e.x<386&&!e.fired){

      e.charge=(e.charge||0)+dt;
      charging=true;
      if(e.charge>2.45){
        e.fired=true;damage=.58;shock=2;hp=max(0,hp-2);
        tracer(e.x,e.y-10,mx,my,'#ff4423',3,.34);
        spark(mx,my,12,fire);sfx.play('breach',-.6);
        if(!hp){finish(false);return}
      }
    }
    let cell=(e.x>>2)+(e.y>>2)*256;
    let pressure=e.kind===3?0:clamp((crowd[cell+1]-crowd[cell-1])*4,-14,20);
    let side=e.kind===3?0:clamp((crowd[cell-256]-crowd[cell+256])*8,-36,36);
    e.x+=dt*(e.vx-(charging?0:e.speed+pressure));
    e.y+=dt*(side+e.vy+(e.lane+sin(elapsed*1.3+e.phase)*9-e.y)*.84);
    e.vx*=exp(-6*dt);e.vy*=exp(-6*dt);
    e.y=clamp(e.y,205,328);
    if(e.x<196+29*sin((e.y-185)/143*PI)){
      hp=max(0,hp-[1,1,5,100][e.kind]);leaks++;e.hp=0;damage=.82;shock=2;
      ring(e.x,e.y,22,aqua);spark(e.x,e.y-5,8,aqua);sfx.play('breach',-.6);
      if(hp<=0){finish(false);return}
    }
  }
  for(let i=0;i<pads.length;i++)if(i!==1)track(pads[i],i,dt);
  // Elevation and traverse belong to the mount, independent of the camera.
  // The origin of each round stays fixed after it leaves its spinning bore.
  for(let i=0;i<3;i++){
    const p=pads[i],slew=1-exp(-dt*22);
    if(i===1&&elapsed>1.92){
      p.trackX=markX;p.trackY=clamp(my+(markX-mx)*Math.tan(p.angle),203,330)
    }
    p.gunX+=(p.trackX-p.gunX)*slew;p.gunY+=(p.trackY-p.gunY)*slew
  }
  advanceShots(dt);
  units=units.filter(e=>e.hp>0);
  if(!units.length&&!queued.length)clearWave()
}
function circle(x,y,rx,ry,k,width=1,dashed=false,fill=false){
  c.save();c.strokeStyle=k;c.fillStyle=k;c.lineWidth=width;if(dashed)c.setLineDash([4,4]);
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);if(fill)c.fill();else c.stroke();c.restore()
}
// The hull is moored just to port of the centerline. The measured elevations
// include the height of the raised beach relative to the water beneath it.
const lateralScale=4.35,mooring=-47;
function hang(){
  const pulse=mode==='fight'&&elapsed<2.45?sin(PI*elapsed/2.45):0;
  return (2*sin(time*1.15)-pulse*5)*.57
}
function gunPose(i){
  const p=pads[i],u=mooring;
  const z=266+u/lateralScale-p.y+12-hang();
  const open=mountExtension(i);
  const reach=gunReach-10*(1-open*open*(3-2*open))-p.recoil*(reduced?.25:.68);
  const dx=p.gunX-p.x,du=(p.gunY-266)*lateralScale-u;
  const frac=reach/max(reach*2,hypot(dx,du*.48,z));
  return {bx:p.x,bu:u,bz:z,x:p.x+dx*frac,u:u+du*frac,z:z+(2-z)*frac}
}
// Extra camera passes never consume gameplay randomness.
const tremor=rng(732882);
function shake(j){return (2*tremor()-1)*j}
function draw(){deck.render(0)}
