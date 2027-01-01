import { DARK, LIGHT, R, halo, line, oval, rect, type Ctx } from './ink.ts';
import { FLOOR, HEARTH, MOTH_DOCK, type Carrier, type Foundry } from './world.ts';

// Loaded teams climb a short ramp, cross the upper viaduct and tip their
// baskets into a second opening. The empty runners return along the ground.
export function returnY(x: number) {
  const p = Math.min(1,Math.max(0,(x-182)/44));
  return FLOOR - 17 + Math.round(17*p);
}

export function viaduct(c: Ctx, w: Foundry, t: number) {
  if(w.levels.moth) {
    // A high receiving hatch keeps the flying route out of the walking lane.
    rect(c,DARK,MOTH_DOCK-6,106,12,11);
    rect(c,'#296375',MOTH_DOCK-5,107,10,9);
    rect(c,DARK,MOTH_DOCK-4,108,8,7);
    rect(c,'#4c9892',MOTH_DOCK-7,116,14,2);
    rect(c,'#8ee6ba',MOTH_DOCK-6,116,12);
    const shutter = R(4*w.wingHeat);
    rect(c,'#479794',MOTH_DOCK-4,108,8,5-shutter);
    for (const dx of [-2,1]) rect(c,'#a7ffda',MOTH_DOCK+dx,113-shutter,2,2+shutter);
    if(w.wingHeat) halo(c,MOTH_DOCK,112,16,'#66ffd9',w.wingHeat*.47);
  }
  if(!w.raised) return;
  for(const x of [146,165,183,204]) {
    const y=returnY(x);
    rect(c,DARK,x,y+1,3,FLOOR-y);
    rect(c,'#6f4650',x,y+3,1,FLOOR-y-3);
    line(c,DARK,x,y+10,x+8,y+3,2);
    line(c,'#80524d',x+1,y+10,x+8,y+3);
  }
  for(let x=HEARTH-6;x<226;x++) {
    const y=returnY(x);
    rect(c,DARK,x,y-1,1,5);
    rect(c,x%8?'#ab6443':'#422844',x,y);
    rect(c,x%11?'#714043':'#a46e55',x,y+1);
    if(x%19===0) {
      rect(c,DARK,x,y-7,2,7);
      rect(c,'#be7750',x,y-6);
    }
  }
  // The glow lifts one bar at a time whenever a walking load arrives.
  oval(c,DARK,120,138,7,8);
  oval(c,'#b55b39',120,138,6,7);
  oval(c,'#402337',120,139,5,6);
  rect(c,'#b94c32',116,136,9,9);
  const rise=R((1+Math.sin(t*13))*.5+4*w.crownHeat);
  rect(c,'#ff973d',116,141-rise,9,3+rise);
  rect(c,'#fff69e',117,143-rise,7,1+rise);
  for(let x=116;x<=125;x+=3)rect(c,'#773243',x,134,1,8-rise);
  rect(c,DARK,111,144,18,2);
  rect(c,'#c47647',112,144,17);
  halo(c,120,139,21,'#ff8128',w.crownHeat*.58);
  // A hinged copper flap above a short return chute. The hinge opens
  // under the leading pair of boots and closes behind the descending crew.
  const age=w.age-w.lastTip;
  const phase=t?clamp(age/.042)*clamp((.241-age)/.082):0;
  rect(c,DARK,124,144,14,4);
  rect(c,'#3e273b',125,145,12,2);
  for(const sign of [-1,1]){
    const x=sign<0?125:136;
    const d=sign<0?1:-1,a=phase*1.45;
    const u=x+d*5*Math.cos(a),v=144+5*Math.sin(a);
    line(c,DARK,x,144,u,v,2,3);
    line(c,'#ad5c49',x,144,u,v,1,2);
    line(c,'#ffc16d',x,144,u,v);
    rect(c,DARK,x-1,144,3,3);
    rect(c,'#ed984a',x,145);
  }
  rect(c,DARK,137,147,3,15);
  rect(c,'#96544a',138,147,1,14);
  rect(c,'#f6ad51',138,149,1,6);
  rect(c,'#462b3d',131,161,12);
  if(phase>0)halo(c,131,149,9,'#ffa63d',.23*phase);
}

const clamp=(v:number)=>Math.max(0,Math.min(1,v));

function pour(c:Ctx,w:number,tall:number,level:number,ribbon:string,u:number,after:number){
  const returnTrip=Number.isFinite(after);
  const retract=returnTrip?clamp(after/.075):0;
  const tip=clamp((u-.24)/.72)*(1-retract*.45);
  const a=tip*1.33,dx=Math.cos(a),dy=Math.sin(a);
  const thrust=Math.sin(Math.PI*clamp((u-.16)/.84));
  const x=R((u*6+thrust*1.8)*(1-.36*retract));
  const y=R(-13+u*u*4-3*thrust+5*retract);
  // Draw each stave in whole pixels. The near lip tips into the fire,
  // both handles follow the rim and the sootling keeps a grip on one.
  const ax=(along:number,down:number)=>x+along*dx-down*dy;
  const ay=(along:number,down:number)=>y+along*dy+down*dx;
  for(const s of [-1,1]){
    const off=w*s,bx=ax(off,1),by=ay(off,1);
    line(c,DARK,s*3,-5,bx-1,by,2);
    line(c,'#a56556',s*3,-5,bx,by);
    rect(c,'#ffcd87',bx-1,by,2,2);
  }
  const bar=(color:string,along:number,down:number,end:number,thick=1)=>
    line(c,color,ax(along,down),ay(along,down),ax(end,down),ay(end,down),thick);
  bar(DARK,-w-1,-2,w,2);
  bar(DARK,-w-1,0,w,2);
  bar(DARK,-w-1,1,w,2);
  bar('#904237',-w,-1,w-1,2);
  bar('#cd8040',1-w,-1,w-1,2);
  bar('#633040',-w,1,w-1);
  line(c,ribbon,ax(0,-1),ay(0,-1),ax(0,1),ay(0,1),2);
  if(level>=4)for(const i of [1-w,w-1])
    line(c,'#ffc362',ax(i,-1),ay(i,-1),ax(i,1),ay(i,1));
  if(level>=8)bar('#ffa944',-w,2,w-1);
  bar('#ffe38e',-w,-2,w);
  if(returnTrip)return;
  // The deposit still takes place exactly at HEARTH. Large loads break
  // into a short fan. Every stream meets the same lip on the same tick.
  for(let j=tall-1;j>=0;j--){
    const start=.5-j*.041,flight=clamp((u-start)/(1-start));
    const q=1-flight;
    const spread=Math.sin(Math.PI*flight);
    const xx=R(q*ax(0,-3-j)+flight*8+spread*(3+j*.73));
    const yy=R(q*ay(0,-3-j)-9*flight-spread*(3+j*.74));
    const size=flight>.28?1:2;
    rect(c,DARK,xx-size-1,yy-1,2*size+3,3);
    rect(c,j%2?'#ffc855':'#ec7727',xx-size,yy,2*size+1,2);
    rect(c,LIGHT,xx-size,yy,size+1);
    if(flight>.44)rect(c,'#fff49b',xx-2,yy-2);
  }
}

export function basket(c: Ctx, load: number, upgraded: number, ribbon: string, unload: number, heat: number, pickup:number,after=Infinity) {
  // Set each load off with a dark rim. The bright crown is only four pixels
  // across, so a procession still resolves as separate baskets at phone size.
  const width=upgraded ? 4 : 3;
  const tall=1+Math.min(4,Math.floor(Math.log2(Math.max(1,load))));
  if(unload)return pour(c,width,tall,upgraded,ribbon,unload,after);
  const slide=R(-8*pickup),lift=R(-10*pickup*pickup);
  for (const sign of [-1,1]) {
    line(c,DARK,sign*4,-6,slide+sign*width,-12-lift,2,1);
    rect(c,'#836078',sign*4,-8,1,3);
    rect(c,'#e8c59a',slide+sign*width,-12-lift);
  }
  c.save();
  c.translate(slide,-lift);
  rect(c,DARK,-width-1,-16,2*width+3,6);
  rect(c,'#8f4937',-width,-15,2*width+1,4);
  rect(c,'#cc7d42',-width+1,-15,2*width-2,4);
  rect(c,'#6c3340',-width,-12,2*width,1);
  rect(c,ribbon,-1,-14,2,4);
  if(upgraded>=4)for(const side of [-1,1]){
    rect(c,'#845040',side*(width-1),-14,1,4);
    rect(c,'#ffc470',side*(width-1),-14);
  }
  if(upgraded>=8)rect(c,'#efaa55',-width,-11,2*width+1);
  for(let j=0;j<tall;j++){
    const xx=R(Math.sin(j*2)*1.2)-1,yy=-16-j;
    rect(c,DARK,xx-2,yy-1,7,2);
    rect(c,j%2?'#ed7f37':'#ffc656',xx-1,yy,5);
    rect(c,LIGHT,xx,yy,2);
  }
  rect(c,'#f9be58',-width,-15,2*width);
  if(heat>0){
    // The local positive edge faces the furnace on the return journey.
    c.globalAlpha=heat;
    rect(c,'#ff9f3d',width-1,-15,2,5);
    rect(c,'#fff095',width,-15,1,3);
    rect(c,'#ffb353',width-3,-12,4);
  }
  c.restore();
}

interface Team {
  lead: Carrier;
  count: number;
  load: number;
}

// At very high headcounts multiple porters shoulder a common crate. Resolve
// the closest travelling partners behind a lead, with the original pair
// retaining their individual scarves. The simulation still tracks every trip.
export function teams(w: Foundry, wing: boolean, loaded: boolean) {
  const list: Team[]=[];
  const compact=wing?w.levels.moth>6:w.raised;
  for(const k of w.crew) {
    if(k.wing!==wing || !!k.cargo!==loaded) continue;
    if(compact&&!loaded&&wing&&k.x<=MOTH_DOCK+5&&k.slot<0)continue;
    if(compact&&!loaded&&!wing&&k.x<=HEARTH+5&&k.slot<0&&w.waiting&&w.sinceTip(k.id)>.29)continue;
    const mate=compact ? list.find(team=>Math.abs(k.x-team.lead.x)<(wing?15:13)) : undefined;
    if(mate) {
      // Keep the figure that just opened the shutter in front of any
      // empty bags waiting at the foot of the chute.
      if(!wing&&!loaded&&w.sinceTip(k.id)<.22&&w.sinceTip(k.id)<w.sinceTip(mate.lead.id))mate.lead=k;
      mate.load+=k.cargo;mate.count++;
    }
    else list.push({lead:k,count:1,load:k.cargo});
  }
  return list;
}

export function partners(c: Ctx, k: Carrier, y: number, count: number) {
  if(count<=1)return;
  const x = k.x + (k.cargo ? 4 : -4), step=R(Math.sin(k.phase));
  rect(c,DARK,x-3,y-8,7,7);
  rect(c,'#392a47',x-2,y-7,5,5);
  rect(c,'#96607a',x-1,y-6,2);
  rect(c,'#726595',x-2,y-4,4);
  for(let i=0;i<2;i++) rect(c,DARK,x-2+i*3+step*(i?-1:1),y-2,2,2);
}
