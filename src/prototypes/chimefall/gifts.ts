import { LIGHT, R, band, halo, line, rect, star, surface } from './ink.ts';
import { stamp, type Mark } from './emblems.ts';

const pairs:Partial<Record<number,readonly [Mark,Mark]>>={
  0:['porter','bell'],1:['gilded','basket'],3:['magnet','wheel'],5:['flue','ram'],
};

// The two travel choices have landscape paintings. Each of the other
// choices borrows its portrait from the corresponding tool on the dock.
export function miniature(index:number,side:0|1) {
  const item=pairs[index]![side];
  const c=surface(48,40);
  const cool=item==='magnet'||item==='gilded'||item==='wheel';
  const sky=cool?'#16374c':'#51243d',accent=cool?'#a5f6e1':'#ffbd54';
  band(c,0,40,[[0,'#11142b'],[.6,sky],[1,'#201731']],0,48);
  for(let i=0;i<20;i++) {
    const x=R(23+22*Math.sin(i*2.44)),y=R(19+17*Math.sin(i*1.81+2));
    rect(c,sky,x,y,2);
    if(i%3===1)star(c,accent,x,y,i===4?1:0);
  }
  halo(c,24,22,22,accent,.23);
  const show=(id:Mark,x:number,y:number,size:number)=>{
    c.save();c.translate(x,y);c.scale(size,size);stamp(c,id);c.restore();
  };
  if(item==='bell') {
    show(item,4,6,1.55);
    show(item,16,7,1.55);
    for(let i=0;i<4;i++)line(c,accent,14+i*6,5,12+i*7,2);
  }else{
    if(item==='porter'||item==='ram'){
      for(let i=0;i<4;i++){
        rect(c,'#e8613e',i%2?3:7,19+i*4,15+i*3,2);
        rect(c,accent,i%2?2:5,19+i*4,8+i*2);
      }
    }
    show(item,item==='porter'||item==='ram'?10:6,2,2);
    if(item==='wheel'||item==='magnet'||item==='flue'){
      for(let i=0;i<7;i++){
        const a=i*1.89+.11;
        const x=R(23+Math.cos(a)*20),y=R(18+Math.sin(a)*15);
        rect(c,'#d78943',x-1,y,4,3);
        rect(c,'#ffbf58',x-1,y,4);
        rect(c,LIGHT,x,y);
      }
    }
  }
  star(c,LIGHT,39,8,2);
  star(c,accent,6,31,1);
  c.canvas.setAttribute('aria-hidden','true');
  return c.canvas;
}

