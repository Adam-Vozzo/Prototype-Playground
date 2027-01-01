import {DARK,LIGHT,R,halo,line,oval,rect,type Ctx} from './ink.ts';

export const SHOVEL_CYCLE=3.6,FIRE_AT=1.85;
const brass='#ca7642',gold='#ffbf5f',scarlet='#da4137',steel='#72949a';
const unit=(v:number)=>Math.min(1,Math.max(0,v));
const ease=(n:number)=>{const k=unit(n);return k*k*(3-2*k);};

// Both cranks have the same throw. The sliding end stays on its guide
// and the distance to the rear crank pin is constant through a full turn.
export function crankAt(angle:number){
  const dy=4.2*Math.sin(angle),x=-40+4.2*Math.cos(angle);
  return {x,y:-3+dy,front:x+23,slider:x-Math.sqrt(17*17-dy*dy)};
}

export function connectingRod(c:Ctx,spin:number){
  const {x,y,front,slider}=crankAt(spin);
  rect(c,DARK,-66,-6,16,7);
  rect(c,'#354055',-65,-5,14,5);
  rect(c,'#977060',-65,-5,14);
  rect(c,'#ffcc80',-64,-5,11);
  rect(c,'#161729',-65,-4,14,2);
  line(c,DARK,slider,-4,x,y-1,2,3);
  line(c,'#698791',slider,-3,x,y,1,2);
  line(c,'#decca0',slider,-3,x,y);
  rect(c,DARK,x,y-1,24,4);
  rect(c,scarlet,x,y,24,2);
  rect(c,'#ff915d',x,y,24);
  for(const [u,v] of [[slider,-3],[x,y],[front,y]]){
    oval(c,DARK,u,v,2);
    rect(c,brass,u-1,v-1,3,3);
    rect(c,gold,u-1,v-1,2,2);
    rect(c,LIGHT,u-1,v-1);
    rect(c,'#442438',u,v);
  }
}

function cabin(c:Ctx,t:number){
  // The pilot crosses the three lit panes of the wheelhouse.
  const travel=(t*.25)%2;
  const i=Math.round((1-Math.abs(1-travel))*2);
  const x=25+7*i;
  rect(c,'#391f32',x,-8,3,3);
  rect(c,'#fff3ad',x+(travel<1?2:0),-8,1,2);
  rect(c,'#a85648',x,-5,3);
  const tail=R(Math.sin(t*7));
  rect(c,DARK,34,-25,9,5);
  rect(c,scarlet,34,-24,5,3);
  rect(c,'#ff9350',34,-24,5);
  rect(c,'#d54736',39,-24+tail,4,3);
  rect(c,'#ffcb68',39,-24+tail,3);
  rect(c,LIGHT,33,-25,2,2);
}

function stove(c:Ctx,t:number,age:number){
  const heat=unit(1-Math.max(0,age-FIRE_AT)/.72)*Number(age>=FIRE_AT);
  oval(c,DARK,-5,-8,5);
  oval(c,brass,-5,-8,4);
  oval(c,'#572937',-5,-8,3);
  const h=1+R(3*heat+Math.sin(9*t)**2);
  rect(c,'#ed582c',-7,-5-h,5,h);
  rect(c,gold,-7,-5-h*.6,5,h*.6);
  if(heat>.2){
    rect(c,LIGHT,-6,-7,3,2);
    for(let i=0;i<7;i++){
      const size=(1-heat)*(10+i%4*2);
      rect(c,i%2?gold:LIGHT,-5+size*Math.sin(i*4.2)*.5,-9-size,1,2);
    }
  }
  rect(c,'#69333a',-10,-5,10,2);
  rect(c,gold,-9,-5,8);
  halo(c,-5,-8,9+7*heat,'#ff7723',.24+.53*heat);
}

export function firingDeck(c:Ctx,t:number){
  const age=t%SHOVEL_CYCLE;
  cabin(c,t);
  stove(c,t,age);
  rect(c,DARK,16,-7,7,5);
  rect(c,'#684046',17,-6,5,3);
  rect(c,gold,16,-7,6);
  for(let n=0;n<3;n++){
    rect(c,DARK,17+2*n,-9+n%2,2,2);
    rect(c,steel,17+2*n,-9+n%2);
  }
  const out=ease((age-.48)/.91),back=ease((age-2.2)/.99);
  const x=R(13-9*(out-back)),dir=age<.38||age>2.17?1:-1;
  const gait=(out-back)*Math.PI*3;
  const dip=unit(1-Math.abs(age-.26)/.25)+unit(1-Math.abs(age-1.46)/.31);
  const y=-12+R(2*dip-Math.abs(Math.sin(gait)));
  for(const s of [-1,1]){
    const foot=x+s*(2+R(1.8*Math.sin(gait)));
    line(c,DARK,x+2*s,y+5,foot,-4,2);
    rect(c,'#994d3d',foot-1,-4,3);
  }
  oval(c,DARK,x,y+3,5,4);
  rect(c,'#383145',x-3,y,5,2);
  rect(c,'#306775',x-3,y+5,7,2);
  rect(c,'#92f1d5',x-3,y+5,6);
  for(let k=0;k<2;k++)rect(c,'#fff5b3',x+dir*(k*3),y+2,1,2);
  rect(c,DARK,x-4,y-3,9,4);
  rect(c,brass,x-3,y-2,7,2);
  rect(c,gold,x-2,y-2,4);
  rect(c,scarlet,x-5,y,11);
  rect(c,LIGHT,x+dir*3,y-2,2);
  // A glowing charge leaves the scoop, clears the far lip and falls
  // through the open door just as the fire brightens.
  const throwAt=FIRE_AT-.27;
  const lift=ease((age-1.38)/.21)*ease((2.11-age)/.34);
  const reach=1-2*ease((age-.28)/.32)+2*ease((age-2.10)/.32);
  const sx=R(x+reach*(5+1.8*lift)),sy=-8-R(lift*5)+R(dip+1.5*(1-Math.abs(reach)));
  line(c,DARK,x-3*reach,y+6,sx,sy,1,2);
  line(c,'#e49352',x-3*reach,y+6,sx,sy);
  rect(c,steel,sx-2,sy,5,2);
  rect(c,'#dbd69b',sx-2,sy,4);
  rect(c,gold,x+2*reach,y+5,2,2);
  if(age>.22&&age<FIRE_AT){
    const q=unit((age-throwAt)/.27);
    const u=R(sx+(-5-sx)*q),v=R((sy-2)*(1-q)-8*q-3.6*Math.sin(Math.PI*q));
    rect(c,DARK,u-2,v-1,5,3);
    rect(c,'#dd5d39',u-1,v,3);
    rect(c,LIGHT,u-1,v,2);
  }
}
