import { DARK, LIGHT, R, halo, line, oval, poly, rect, star, type Ctx } from './ink.ts';

// The vacant suspension eye has room for a single stone. The next crews
// bring a winged setting and a flowering branch back to that same mounting.
function wing(c:Ctx,n:number,t:number) {
  poly(c,DARK,[[5,0],[10,-5],[17,-5],[23,-11],[22,-3],[17,2],[11,5],[6,5]]);
  poly(c,'#703f74',[[6,2],[12,-4],[17,-4],[22,-9],[21,-4],[15,2],[9,4]]);
  poly(c,'#a06ddd',[[7,2],[12,-3],[18,-4],[21,-7],[19,-3],[12,1]]);
  line(c,'#ffe4a2',7,1,12,-4);
  line(c,'#dac6ff',12,-4,17,-4);
  line(c,'#ffefa1',17,-4,22,-9);
  poly(c,'#ffd968',[[11,-2],[16,-1],[12,1],[16,0],[9,4],[12,1],[9,2]]);
  rect(c,'#ffffd5',12,-2,3);
  if(n<3)return;
  line(c,DARK,6,-6,12,-11,2);
  line(c,'#ffcc69',6,-6,12,-11);
  line(c,DARK,11,-8,17,-10,2);
  line(c,'#ffb649',12,-8,17,-10);
  for(const [x,y,s] of [[5,-7,2],[11,-10,3],[17,-7,2]]){
    oval(c,DARK,x,y,s+1);
    for(let i=0;i<5;i++){
      const a=t*.63+i*1.256;
      const xx=x+R(Math.sin(a)*(s-.37)),yy=y+R(Math.cos(a)*(s-.37));
      oval(c,i%2?'#fa6a69':'#ffac75',xx,yy,1);
    }
    rect(c,'#fffa96',x-1,y,3);
    rect(c,LIGHT,x,y-1);
  }
}

export function keepsakes(c:Ctx,n:number,x:number,y:number,t:number,wave:number) {
  if(!n)return;
  c.save();c.translate(x,y-66);
  if(n>=2) {
    wing(c,n,t);
    c.save();c.scale(-1,1);wing(c,n,t);c.restore();
  }
  oval(c,'#302036',0,0,7);
  oval(c,'#e39749',0,-1,6);
  oval(c,'#194060',0,0,5);
  oval(c,'#328c9e',0,0,4);
  oval(c,'#69e7dc',0,-1,3);
  oval(c,'#c6f9e2',-1,-2,2,1);
  star(c,'#ffffed',-2,-2,1);
  line(c,'#ddfcdd',-6,3,5,-2);
  rect(c,'#ffdf81',-7,3,3);
  rect(c,LIGHT,5,-3,2);
  halo(c,0,0,15,'#58e6e3',.31+.08*Math.sin(t*4)+wave*.42);
  if(wave>0) {
    const f=1-wave;
    for(let i=0;i<16;i++){
      const angle=i*2.4+f*.9;
      const xx=R((14+f*(39+i%5*5))*Math.cos(angle));
      const yy=R((5+f*32)*Math.sin(angle)*.64+f*f*24);
      c.globalAlpha=wave;
      if(n===3 && i%2){
        rect(c,'#fe657f',xx,yy,3,2);
        rect(c,'#ffcc8b',xx-1,yy,2);
      }else star(c,i%3||n===1?'#a5ffef':'#e3c5ff',xx,yy,i%3===1?1:0);
    }
  }
  c.restore();
}
