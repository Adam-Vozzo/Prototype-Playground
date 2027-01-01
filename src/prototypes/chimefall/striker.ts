import {BELL,LIP,STEP,type Foundry} from './world.ts';
import {DARK,LIGHT,R,halo,line,oval,rect,type Ctx} from './ink.ts';
import {knobs} from './settings.ts';

const limit=(v:number)=>Math.min(1,Math.max(0,v));
const pivot=271,anchor=38,length=53;
export type Beam={x:number;y:number;lean:number;dip:number;hat:number;grip:number;hit:number};

export class Striker {
  onPull?:(x:number,force:number)=>void;
  private returning=Infinity;
  private previous=-1;
  private blow=-2;
  private held=false;
  private distance=17;
  private velocity=0;
  private catch?:{at:number;from:number;v:number};

  reset(){this.returning=Infinity;this.previous=-1;this.blow=-2;this.catch=undefined;this.held=false;}

  at(w:Foundry,held:boolean,reduced:boolean){
    const age=w.age,elapsed=age-w.lastBlow;
    const swing=reduced?0:-Math.sin(elapsed*22)*Math.exp(-elapsed*5.8)*4.4;
    if(reduced){
      this.reset();
      return {x:BELL+34,y:LIP-11,lean:0,dip:0,hat:0,grip:0,hit:0,swing};
    }
    const before=Math.min(w.nextKnock,held?w.hand+STEP:Infinity);
    const half=held?Math.min(.181,.43*knobs['bell.interval']):.181;
    const after=limit((elapsed-.031)/half),ready=limit(before/half);
    const recoil=Math.sin(Math.PI*.5*Math.min(after,ready));
    const rest=held?0:Math.sin(age*2.1)*1.1*limit((elapsed-.3)/.2)*limit((before-.15)/.3);
    let travel=17*recoil+rest+swing*(1-limit((elapsed-.028)/.087));
    const dt=age-this.previous,hit=this.blow!==w.lastBlow;
    const continuous=this.previous>=0&&dt>=0&&dt<.16&&!hit;
    // Let go during the approach and the hoist catches the beam. The
    // current velocity carries through, but it cannot make a phantom hit.
    if(continuous&&this.held&&!held&&this.velocity< -16&&this.distance<16)
      this.catch={at:this.previous,from:this.distance,v:this.velocity};
    if(!continuous||held||before<.16)this.catch=undefined;
    if(this.catch){
      const u=age-this.catch.at,d=this.catch.from-17;
      const braking=17+(d+(this.catch.v+24*d)*u)*Math.exp(-24*u);
      travel=Math.min(travel,Math.max(2,braking));
      if(u>.34)this.catch=undefined;
    }
    if(continuous){
      // A changed automation rate or a late re-press can retime a release.
      // Bound the pull, leaving a fresh strike's first frame instantaneous.
      travel=this.distance+Math.max(-190*dt,Math.min(190*dt,travel-this.distance));
    }
    if(continuous&&dt>0&&this.returning>half&&before<=half&&before>.067){
      this.onPull?.(BELL+54,held?1:.56);
    }
    this.returning=before;
    if(dt>1e-5)this.velocity=continuous?(travel-this.distance)/dt:0;
    this.distance=travel;this.held=held;this.blow=w.lastBlow;this.previous=age;
    const x=BELL+24+R(travel),y=anchor+R(Math.sqrt(length**2-(x-pivot)**2));
    const shock=Math.sin(Math.PI*limit(elapsed/.156));
    const windup=1-ready;
    const lean=1.9*windup-2.4*shock+.44*Math.sin(age*4);
    const dip=1.55*windup+1.6*shock;
    const hat=Math.sin(Math.PI*limit((elapsed-.026)/.183))*3.4;
    const grip=limit(-this.velocity/150);
    return {x,y,lean,dip,hat,grip,hit:shock,swing};
  }
}

// Twinned suspension lines are riveted through the iron hoops. Both
// anchors are fixed, so their ends trace the same true circular arc.
export function sling(c:Ctx,b:Beam,driven:boolean,t:number){
  const {x,y,hit}=b;
  for(const d of [6,26]){
    const a=pivot+d;
    line(c,DARK,a-1,anchor,x+d-1,y,3,1);
    line(c,'#b5744c',a,anchor,x+d,y);
    for(let j=4;j<y-anchor-5;j+=6){
      const u=j/(y-anchor);
      const left=a+(x-pivot)*u;
      rect(c,j%4?'#794638':'#efb465',left,anchor+j);
      rect(c,'#825641',left-1,anchor+j+1);
    }
    rect(c,DARK,a-3,anchor-6,7,7);
    oval(c,DARK,a,anchor,4);
    oval(c,'#b46c4c',a,anchor,3);
    oval(c,'#342438',a,anchor,2);
    rect(c,'#ffc675',a-1,anchor-1,2,2);
    rect(c,LIGHT,a-2,anchor-2,2);
    rect(c,'#e6a35d',a-2,anchor+4,5);
  }
  if(!driven)return;
  // Pull line over the heel sheave. The gold stop slides down as
  // the riders draw back, and snaps up when they let the hemp run.
  const a=x+32;
  line(c,DARK,a,y-2,333,50,2,1);
  line(c,'#ac6b46',a,y-2,333,50);
  rect(c,DARK,334,50,3,48);
  rect(c,'#966044',335,50,1,48);
  const travel=x-BELL-24;
  const yy=R(71+travel*.53+hit*.6);
  rect(c,DARK,332,yy-2,7,11);
  rect(c,'#8b5244',333,yy-1,5,9);
  rect(c,'#e59346',333,yy,4,4);
  rect(c,'#ffe07c',333,yy,4);
  rect(c,'#4d4552',332,yy+5,7,2);
  oval(c,DARK,332,50,5);
  oval(c,'#b36240',332,50,4);
  oval(c,'#483145',332,50,3);
  for(let j=0;j<4;j++){
    const phase=travel*.19+1.57*j;
    line(c,'#d07945',332,50,332+3*Math.cos(phase),50+3*Math.sin(phase));
  }
  rect(c,LIGHT,331,49,2,2);
  if(hit>0)halo(c,332,50,8,'#ff9850',hit*.22);
  for(let i=0;i<4&&hit>.1;i++){
    const q=(t*5+i*.27)%1;
    rect(c,'#f9bd68',a+3+q*(i+1),y-2-q*8,1,1);
  }
}

export function ironwood(c:Ctx,b:Beam){
  const {x,y,hit}=b;
  rect(c,DARK,x,y-6,34,13);
  rect(c,'#723746',x,y-5,33,10);
  rect(c,'#af5941',x,y-4,33,4);
  rect(c,'#db904a',x,y-4,33,1);
  rect(c,'#552b40',x,y+2,33,2);
  // Copper-red grain wraps around the knot in the centre of the log.
  rect(c,'#ba6940',x+10,y,12);
  rect(c,'#8b4240',x+15,y+1,7);
  rect(c,'#e99a4b',x+11,y-3,5);
  rect(c,'#763841',x+16,y-2,5);
  rect(c,'#f5a94e',x+18,y-3,4);
  rect(c,'#52293b',x+17,y-1,3,2);
  rect(c,'#ec9d51',x+21,y-2,2);
  rect(c,'#653037',x+9,y-2,5);
  rect(c,'#bb5d3b',x+9,y+3,9);
  oval(c,'#211735',x,y,3,6);
  oval(c,'#a35640',x,y,2,4);
  oval(c,'#602e3b',x,y,1,3);
  rect(c,hit>.4?LIGHT:'#ec9c5a',x-2,y-3,1,5);
  for(const j of [4,24,30]){
    rect(c,DARK,x+j,y-7,5,15);
    rect(c,'#344353',x+j+1,y-6,3,13);
    rect(c,'#52757a',x+j+1,y-5,3,7);
    rect(c,'#6e9a85',x+j+1,y-5,3,3);
    rect(c,'#e1c68a',x+j+1,y-5,2);
    rect(c,'#1c2236',x+j+1,y-1,3,3);
    rect(c,'#d58952',x+j+2,y-1,2,2);
    rect(c,hit>.3?LIGHT:'#fbc16b',x+j+2,y-1);
    rect(c,'#78413c',x+j+1,y+4,3);
  }
}
