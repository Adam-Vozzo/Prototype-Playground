import {DARK,LIGHT,R,halo,line,oval,poly,rect,star,type Ctx,type Point} from './ink.ts';
import {CAR_Y,RETURN_END,carX,bucketAt,tipTime,wagons} from './rail.ts';
import type {Foundry} from './world.ts';

const bronze='#b7673b',brass='#febb54',steel='#77a9a1',rust='#74424a';
const unit=(v:number)=>Math.max(0,Math.min(1,v));

// The wheels stay on the rails while the bed rolls up around one hinge.
// Project the corners and draw in integer pixels, even midway through a tip.
export function wagon(c:Ctx,x:number,i:number,filled:number,clock:number,t:number,shine:boolean,gilded:boolean,reduced:boolean){
  const base=CAR_Y;
  const load=unit(2*filled-i);
  const {angle,left}=bucketAt(clock,i);
  const a=load&&!reduced?angle:0;
  const sin=Math.sin(a),cos=Math.cos(a);
  const q=(dx:number,dy:number):Point=>[R(x-7+(dx+7)*cos-(dy+5)*sin),R(base-5+(dx+7)*sin+(dy+5)*cos)];
  const rim=shine?'#8effcc':gilded?'#ffe585':steel;
  const color=gilded?'#a05e35':'#295564';
  // A piston pushes just behind the pivot. There is an open triangle of
  // daylight between the underframe and the rising bed.
  if(a<-.03){
    const [u,v]=q(4,-5);
    line(c,DARK,x+3,base-4,u,v,3);
    line(c,brass,x+4,base-4,u+1,v,1);
    line(c,'#bd937c',x-6,base-5,u,v);
  }
  rect(c,DARK,x-8,base-5,17,3);
  rect(c,rust,x-7,base-5,15);
  for(const side of [-1,1]){
    const wheel=x+side*5;
    oval(c,DARK,wheel,base-3,2);
    rect(c,'#754d47',wheel-1,base-4,3,2);
    rect(c,'#f3ba76',wheel,base-4);
    rect(c,'#362533',wheel,base-3);
  }
  const amount=load*left;
  if(amount>0){
    const h=1+Math.ceil(amount*4);
    const tip=R(3*Math.min(1,-a*1.4));
    const surface:Point[]=[];
    for(let k=0;k<=12;k++){
      const edge=1-Math.min(1,Math.abs(k-6+tip)/8);
      const high=R(h*edge)+Number((k+3*i)%4===2);
      surface.push(q(k-6,-9-high));
    }
    poly(c,'#b44b29',[q(-6,-7),...surface,q(6,-7)]);
    for(let k=0;k<12;k++){
      const [px,py]=surface[k];
      rect(c,k%4===2?LIGHT:'#ffbd40',px,py,2,k%3===1?2:1);
      if(k%4===1)rect(c,'#ff8e29',px,py+2);
    }
    if(shine&&a>-.2){
      const [px,py]=surface[R(6+Math.sin(t*4+i)*4)];
      star(c,'#c5fff1',px,py-1,1);
    }
  }
  poly(c,DARK,[q(-9,-10),q(9,-10),q(7,-3),q(-7,-3)]);
  poly(c,color,[q(-8,-9),q(8,-9),q(6,-5),q(-6,-5)]);
  const beam=(paint:string,x1:number,y1:number,x2:number,y2:number)=>{
    const [p,r]=q(x1,y1),[s,v]=q(x2,y2);
    line(c,paint,p,r,s,v);
  };
  beam(rim,-8,-9,7,-9);
  beam(gilded?'#e89244':'#10263f',-6,-7,6,-7);
  for(const dx of [-6,0,6])beam(gilded?'#ffe083':'#9c795d',dx,-8,dx,-5);
  const [bx,by]=q(-7,-5);
  rect(c,DARK,bx-1,by-1,3,3);
  rect(c,brass,bx,by);
  if(gilded){
    const [u,v]=q(0,-7);star(c,LIGHT,u,v,1);
  }
}

const intake=116,beltSpeed=35;
export const launchAt=(i:number,k:number,n:number)=>tipTime[i]-.092+.218*(k+.5)/n;

// Each piece leaves the lip with some of the train's forward speed. Once
// it lands, one endless chain takes it left into the furnace. The final
// piece must clear the belt before the fare registers.
export function spillAt(i:number,k:number,n:number,now:number){
  const at=launchAt(i,k,n);
  const age=now-at;
  const fall=.23+.015*(k%3);
  const startX=carX(at)+wagons[i]-9;
  const flight=Math.min(1,Math.max(0,age/fall));
  // The lead car travels almost as quickly as the belt. A little lateral
  // scatter at the lip keeps individual drops visible on the way down.
  const drift=2.45*Math.sin(k*2.27+i);
  const x=startX-(5+drift)*flight-Math.max(0,age-fall)*beltSpeed;
  const y=CAR_Y-9+15*flight*flight+(k%2);
  const lift=(intake-x)/(beltSpeed*.18);
  return {x,y,visible:age>=0&&x>=intake,landed:age>=fall,lift};
}

export function conveyor(c:Ctx,w:Foundry,t:number,reduced:boolean){
  const now=w.railTime,filled=w.freight/w.carriage;
  const y=CAR_Y+6;
  const early=tipTime[0]-.12;
  const active=filled>0&&now>=early&&now<=RETURN_END;
  const paid=w.lastFare>0&&now>=RETURN_END&&now<RETURN_END+.55;
  const phase=reduced||(!active&&!paid)?0:R((Math.min(now,RETURN_END)-early)*beltSpeed);
  // Cast-iron belt over two copper return drums.
  rect(c,DARK,111,y-1,47,8);
  rect(c,'#39445a',112,y,45,5);
  rect(c,'#854847',113,y+4,44);
  rect(c,rust,115,y+2,39,2);
  rect(c,bronze,114,y+2,40);
  for(let i=0;i<9;i++){
    const x=153-(i*4+phase)%36;
    rect(c,DARK,x,y+2,1,2);
    rect(c,'#bd7a5e',x+1,y+2);
  }
  for(const x of [114,155]){
    oval(c,DARK,x,y+3,4);
    oval(c,bronze,x,y+3,3);
    oval(c,'#492c3e',x,y+3,2);
    rect(c,brass,x+R(Math.cos(phase/3)),y+3+R(Math.sin(phase/3)));
  }
  // Behind the shutter an endless chain lifts the last few pixels to
  // the furnace. The chain is driven by the same axle as the belt.
  rect(c,DARK,101,y-24,13,26);
  rect(c,'#46374a',102,y-23,11,25);
  rect(c,'#ad6748',102,y-23,1,24);
  rect(c,'#261a30',104,y-22,7,22);
  for(let i=0;i<6;i++){
    const yy=y-2-(i*4+phase*4)%23;
    rect(c,'#8e574b',104,yy,7);
    rect(c,'#e49955',104,yy,1,2);
    rect(c,'#745056',110,yy-1,1,2);
  }
  rect(c,DARK,100,y-24,15,4);
  rect(c,'#96534a',101,y-23,13,2);
  rect(c,'#ffab56',101,y-23,13);
  rect(c,steel,104,y-23,2,2);
  rect(c,steel,110,y-23,2,2);
  if(active){
    if(!reduced){
      for(let i=0;i<2;i++){
        const n=Math.ceil(unit(filled*2-i)*16);
        for(let k=0;k<n;k++){
          const {x,y,visible,landed,lift}=spillAt(i,k,n,now);
          if(lift>0&&lift<1){
            const px=116-9*unit(lift*4)+Math.sin(k*2.4)*1.6;
            const py=CAR_Y+6-26*unit((lift-.17)/.83);
            rect(c,'#e36b29',px-1,py-1,3,3);
            rect(c,brass,px,py-1,2,2);
            rect(c,LIGHT,px,py-1);
          }
          if(!visible)continue;
          rect(c,'#b4462c',x-1,y-1,3,3);
          rect(c,brass,x-1,y-1,2,2);
          rect(c,k%3===0?LIGHT:'#ffe272',x,y-1,1,landed?1:2);
        }
      }
    }else{
      const amount=unit((now-early)/(RETURN_END-early));
      rect(c,brass,117,y,Math.ceil(35*amount),2);
    }
  }
  const fire=paid?1:active?unit((now-early-.71)*2):0;
  rect(c,DARK,100,y-5,18,11);
  rect(c,'#764045',101,y-4,15,9);
  rect(c,bronze,100,y-5,17);
  rect(c,'#edac69',101,y-5,8);
  rect(c,'#574252',101,y+3,15);
  rect(c,DARK,103,y-3,12,6);
  rect(c,fire>.1?'#fa5c30':'#6f3741',104,y-2,10,4);
  for(const x of [101,115])rect(c,brass,x,y-2,1,2);
  if(fire){
    const height=R(fire*(2+.8*Math.sin(t*16)));
    rect(c,brass,104,y+2-height,10,height);
    if(paid)rect(c,LIGHT,105,y,8,2);
    halo(c,108,y,12,'#ff8932',fire*.54);
  }
  for(const x of [106,109,112])rect(c,'#48233b',x,y-2,1,4);
}
