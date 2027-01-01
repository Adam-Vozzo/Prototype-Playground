import {DARK,LIGHT,R,halo,line,rect,star,type Ctx} from './ink.ts';
import {hues} from './beacons.ts';

const bronze='#af5d42',brass='#fdbe52',aqua='#69e5d0',orange='#ff9457';
const ease=(v:number)=>{const x=Math.max(0,Math.min(v,1));return x*x*(3-2*x);};

function jacket(c:Ctx,x:number,y:number,side:number,hat:string,up:number){
  for(const dir of [-1,1]){
    line(c,DARK,x+dir,y-4,x+2*dir,y-1,2);
    rect(c,'#623741',x+dir*3-1,y,3);
  }
  rect(c,DARK,x-4,y-9+up,9,7-up);
  rect(c,'#2b253c',x-3,y-8+up,7,2);
  rect(c,hat,x-4,y-4+up,9);
  rect(c,'#ffa652',x-3,y-2,7);
  rect(c,brass,x+side,y-2,2);
  for(const i of [-1,1])rect(c,LIGHT,x+side+i*2,y-7+up,1,2);
  rect(c,DARK,x-5,y-10+up,11,2);
  rect(c,DARK,x-4,y-13+up,8,4);
  rect(c,hat,x-3,y-12+up,6,3);
  rect(c,LIGHT,x-2,y-12+up,3);
  rect(c,hat,x-5+side,y-10+up,11);
  rect(c,'#af5341',x-3,y-11+up,7);
  rect(c,'#ffd063',x+side*3,y-11+up,2,2);
}

function telescope(c:Ctx,t:number,flash:number) {
  const x=109,y=3;
  const up=R(.62*Math.sin(t*1.4));
  jacket(c,x,y,1,aqua,up);
  const tilt=.23+.19*Math.sin(t*1.4)+.13*Math.cos(t*.57);
  const ey=y-7+up;
  for(let i=0;i<14;i++){
    const u=x+4+i,v=ey-R(tilt*i),width=i<4?1:i<9?2:3;
    rect(c,DARK,u,v-width,1,width*2+1);
    rect(c,i%4===0?'#623846':bronze,u,v-width+1,1,width*2-1);
    rect(c,brass,u,v-width+1);
  }
  const u=x+17,v=ey-R(tilt*13);
  rect(c,'#47949f',u,v-2,1,5);
  rect(c,LIGHT,u,v-2,1,2);
  if(flash>.08){
    halo(c,u,v,10,'#ffdd77',flash*.8);
    if(flash>.65)star(c,LIGHT,u,v,2);
  }
  line(c,DARK,x+3,y-4,x+9,ey-R(tilt*5)+1,2);
  rect(c,'#ffdd90',x+8,ey-R(tilt*5)+1,2,2);
  rect(c,aqua,x-7,y-4+up,4);
  rect(c,aqua,x-9,y-4+R(1.2*Math.sin(t*6)),3);
}

// The first seven semaphore positions, viewed from the receiving end.
// Each arm is independent. A chord can lift both flags together.
export function flagAt(i:number,t:number,side:number) {
  const height=ease(t/.11)*ease((1.27-t)/.43);
  const steps=side<0?i+1:7-i;
  return .12+height*(steps*Math.PI/4-.12);
}

function flag(c:Ctx,x:number,y:number,s:number,a:number,color:string,t:number){
  const xe=R(x+s*Math.sin(a)*8),ye=R(y+Math.cos(a)*8);
  line(c,DARK,x,y,xe,ye,2,2);
  line(c,brass,x,y,xe,ye);
  rect(c,'#ffdb83',x+(xe-x)*.46,y+(ye-y)*.46,2,2);
  const wave=R(Math.sin(t*6.4));
  for(let k=0;k<6;k++){
    const xx=xe+s*k,yy=ye-3+R(wave*k/5);
    rect(c,DARK,xx,yy-1,1,6);
    rect(c,'#c33d37',xx,yy,1,4);
    rect(c,color,xx,yy,1,Math.max(1,4-k*.75));
  }
  rect(c,LIGHT,xe,ye-4);
}

export function lookout(c:Ctx,t:number,played?:Float64Array) {
  let last=10;
  for(const s of [-1,1]){
    let note=-1,age=1.27;
    if(played&&t>0)for(let i=s<0?0:4;i<(s<0?4:7);i++){
      const d=t-played[i];
      if(d>=0&&d<=age){note=i;age=d;}
    }
    last=Math.min(last,age);
    const a=note===-1?.12:flagAt(note,age,s);
    flag(c,207+s*4,-4,s,a,age<1.08?hues[note]:brass,t+s*.18);
  }
  jacket(c,207,3,0,orange,-R(Math.sin(last*8)*Math.max(0,1-last*2)));
  telescope(c,t,Math.max(0,1-last*3));
}
