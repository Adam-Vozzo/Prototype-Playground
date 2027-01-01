import { DARK, LIGHT, R, halo, line, oval, poly, rect, star, type Ctx, type Point } from './ink.ts';
import type { Foundry } from './world.ts';

const leaf='#ffce58', edge='#fff4a0', under='#944133', bronze='#cf6e30';

function ray(c:Ctx,index:number,shine:boolean){
  // Opposed pairs of tapered leaves close around the old star, with the
  // final two meeting above the clapper. The upper facets catch sunlight.
  const step=Math.floor((index+1)/2)*(index%2===0?-1:1);
  const angle=step*Math.PI/5-Math.PI/2;
  const dx=Math.cos(angle),dy=Math.sin(angle);
  const p=(radius:number,across=0):Point=>[R(dx*radius-dy*across),-29+R(dy*radius+dx*across)];
  poly(c,DARK,[p(10,-2),p(13,-4),p(17),p(13,4),p(10,2)]);
  poly(c,under,[p(10,-1),p(13,-3),p(16),p(13,3),p(10,1)]);
  poly(c,shine?LIGHT:leaf,[p(10),p(13,-3),p(16),p(13,2)]);
  const a=p(10),b=p(15);
  line(c,shine?'#ffffff':edge,a[0],a[1],b[0],b[1]);
  const gem=p(13);
  rect(c,'#bf6428',gem[0],gem[1]);
}

function side(c:Ctx,level:number,angle:number) {
  // Split feathers sit on the shoulder and never cross the striker's path.
  const pairs=Math.min(3,Math.floor(level/3));
  for(let i=0;i<pairs;i++){
    const x=9+i*4, y=-52+i*3;
    poly(c,DARK,[[x-4,y+3],[x+3,y-6],[x+6,y-11],[x+6,y],[x+2,y+4]]);
    poly(c,under,[[x-3,y+2],[x+4,y-6],[x+5,y-8],[x+5,y],[x+2,y+3]]);
    poly(c,leaf,[[x-2,y+2],[x+4,y-6],[x+4,y-1],[x+1,y+2]]);
    line(c,edge,x-1,y+1,x+5,y-7);
    rect(c,bronze,x+2,y+1,2);
  }
  if(level<5)return;
  const tip=23+R(Math.sin(angle)*1.5);
  oval(c,DARK,21,-43,3);
  oval(c,leaf,21,-43,2);
  rect(c,LIGHT,20,-44);
  line(c,DARK,20,-42,tip-1,-31,3,1);
  line(c,bronze,21,-42,tip,-31);
  for(let i=0;i<2;i++)rect(c,leaf,tip-1,-39+i*4,3);
  poly(c,DARK,[[tip,-35],[tip+4,-30],[tip,-24],[tip-4,-30]]);
  poly(c,leaf,[[tip,-34],[tip+3,-30],[tip,-25],[tip-3,-30]]);
  poly(c,level<8?'#b24539':'#22aba2',[[tip,-33],[tip+2,-30],[tip,-27],[tip-2,-30]]);
  rect(c,LIGHT,tip-1,-31,1,2);
  for(let i=-1;i<2;i++) rect(c,i===0?leaf:under,tip+i,-26,1,3+(i===0?2:0));
}

export function gild(c:Ctx,w:Foundry,x:number,y:number,t:number,reduced:boolean) {
  const n=w.levels.alloy;
  if(!n)return;
  const shine=reduced?0:w.gild;
  c.save();c.translate(x,y);
  for(const s of [-1,1]){
    c.save();
    c.scale(s,1);
    side(c,n,t*3+s*.43+(reduced?0:w.thump*2));
    for(let i=0;i<n*3;i++){
      const dy=-5+R(i*i/395);
      rect(c,under,i,dy+1);
      rect(c,i%6===0?edge:s<0?leaf:'#ed9938',i,dy);
    }
    c.restore();
  }
  for(let i=0;i<n;i++)ray(c,i,shine>.26 && i===n-1);
  const phase=(t*.27)%1;
  if(!reduced && (shine>0 || n===10&&phase<.39)) {
    const k=shine>0?1-shine:phase/.39;
    const a=k*Math.PI*2;
    const xx=-R(14*Math.sin(a)),yy=-29-R(14*Math.cos(a));
    star(c,LIGHT,xx,yy,shine>.5?3:1);
    if(shine>0)halo(c,xx,yy,18,'#ffbc36',shine*.6);
  }
  c.restore();
}
