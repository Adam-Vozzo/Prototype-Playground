import { DARK, LIGHT, R, halo, line, oval, rect, rope, star, type Ctx } from './ink.ts';
import { placeAt } from './places.ts';
import { BELL, LIP, type Foundry } from './world.ts';

export const castings=[1.335,1.493,1.996,1.122,1.681,.749,1.002] as const;
export const hues = ['#ff8444','#72d8ed','#ed8bc0','#6cffe0','#bbb4ff','#ff8a86','#ffe069'];
const marks = [
  [4,12,14,23,14],   // ember
  [14,24,16,25,14],  // crescent
  [4,14,21,14,4],    // spindle
  [4,10,17,10,4],    // quarry
  [17,21,31,14,14],  // crown
  [4,4,31,4,4],      // star
  [21,14,31,14,21],  // dawn
];
const LEFT=-206, TOP=-169, END=15, SAG=57;
export const REPLY_AT=.62;

export function beacon(i: number, choices: number[]) {
  const skipLens=placeAt(choices)==='inlet'&&i>=2;
  const x=111+i*17+(skipLens?17:0);
  const p=(x-LEFT)/(BELL-LEFT);
  const y=R(TOP+(END-TOP)*p+SAG*4*p*(1-p));
  return {x,y:y+10};
}

// A short snap at the clapper, then a slow swing back. Every lamp keeps
// its own clock so an entire chord can still ring and decay independently.
function glint(c:Ctx,x:number,y:number,hue:string,age:number,reduced:boolean) {
  const k=Math.max(0,1-age/1.32);
  halo(c,x,y,20,hue,k*.76);
  if(reduced)return;
  const spread=1-Math.exp(-4*age);
  for(let i=0;i<13;i++){
    const a=i*2.4,dist=5+spread*(9+i%5*2);
    const px=x+dist*Math.cos(a),py=y+dist*Math.sin(a)+age*age*9;
    c.globalAlpha=k*k;
    if(i%5===1)star(c,LIGHT,px,py,1);
    else rect(c,i%3?hue:LIGHT,px,py,1,1+Number(i%3===2));
  }
  c.globalAlpha=1;
}

export function skylineWire(c:Ctx){
  rope(c,'#26182f',[LEFT,TOP],[BELL,END],SAG);
}

export function skyline(c: Ctx,w: Foundry,time: number,reduced: boolean,played?:Float64Array) {
  const n=w.choices.length;
  if(!n)return;
  for(let i=0;i<n;i++) {
    const anchor=beacon(i,w.choices);
    const { x, y }=anchor;
    const arrived = reduced || i<n-1 || (1-w.flare)/.3 >= REPLY_AT;
    const body = arrived?hues[i]:'#92605d';
    const age=played?w.age-played[i]:10;
    const ringing=age>=0&&age<1.32;
    if(ringing)glint(c,x,y,body,age,reduced);
    const impulse=ringing?3.25*Math.sin(age*21)*Math.exp(-2.8*age):0;
    const swing=reduced ? 0 : R(Math.sin(time*2.1+i*1.4)*.72+impulse);
    line(c,DARK,x,y-10,x+swing,y-4);
    c.save();
    c.translate(x+swing,y);
    if(arrived)halo(c,0,0,14,body,.34+.11*Math.sin(time*3+i));
    rect(c,DARK,-3,-5,7,11);
    rect(c,DARK,-5,-3,11,7);
    rect(c,body,-4,-3,9,7);
    rect(c,'#b06846',-3,-4,7);
    rect(c,ringing&&age<.25?'#7f4544':'#352039',-3,-3,7,7);
    rect(c,'#e99c54',-2,-4,3);
    rect(c,'#cc7745',-2,4,5);
    const clapper=ringing&&!reduced?-R(3*Math.cos(age*24)*Math.exp(-age*4)):0;
    line(c,'#47263b',0,5,clapper,7);
    rect(c,ringing?LIGHT:body,clapper,6);
    if(ringing&&age<.16){
      rect(c,LIGHT,-4,-3,1,7);
      rect(c,LIGHT,4,-3,1,7);
      if(!reduced)star(c,LIGHT,clapper,7,2);
    }
    if(arrived) {
      for(let row=0;row<5;row++)for(let col=0;col<5;col++) {
        if(marks[i][row]&(16>>col)) rect(c,col<2?LIGHT:body,col-2,row-2);
      }
      if((Math.floor(time*3)+i*4)%29===0)star(c,LIGHT,-3,-3,1);
    }
    c.restore();
  }
}

export function reply(c: Ctx,w: Foundry) {
  const i=w.choices.length-1;
  if(i<0 || w.flare<=.3)return;
  const {x,y}=beacon(i,w.choices);
  const age=(1-w.flare)/.3;
  const hue=hues[i];
  for(let k=30;k>=0;k--) {
    const p=(age-k*.008)/REPLY_AT;
    if(p<0||p>1)continue;
    const xx=BELL+(x-BELL)*p;
    const yy=LIP-29+(y-LIP+29)*p-p*(1-p)*67;
    c.globalAlpha=1-k/32;
    rect(c,hue,xx-1,yy-1,3,3);
    if(k<8)rect(c,LIGHT,xx,yy);
    if(k%3===1)rect(c,LIGHT,xx,yy+Math.sin(k*7.8)*4);
    if(k===0) {
      star(c,LIGHT,xx,yy,4);
      halo(c,xx,yy,20,hue,.68);
    }
  }
  c.globalAlpha=1;
  if(age<REPLY_AT)return;
  const t=age-REPLY_AT, fade=Math.max(0,1-t/1.45);
  halo(c,x,y,48,hue,fade*.73);
  for(let k=0;k<62;k++) {
    const a=k*2.39996;
    const speed=8+(17*k)%29;
    const dist=(1-Math.exp(-3.2*t))*speed;
    const xx=x+Math.cos(a)*dist, yy=y+Math.sin(a)*dist+t*t*18;
    c.globalAlpha=fade;
    if(k%7===0)star(c,LIGHT,xx,yy,1);
    else rect(c,hue,xx,yy,1,k%3===0?2:1);
  }
  c.globalAlpha=1;
  if(t<.18) {
    oval(c,LIGHT,x,y,R(4*(1-t/.18)));
    star(c,LIGHT,x,y,R(9*(1-t/.18)));
  }
}
