import { BELL, LIP, fall, type Drop, type Foundry } from './world.ts';
import { DARK, LIGHT, halo, line, rect, star, type Ctx } from './ink.ts';
import { peaksAt } from './valley.ts';

export function relaySparks(c: Ctx, w: Foundry, reduced: boolean) {
  if (w.choices[0] !== 0) return;
  // The two pillar pairs count relay loads. Leave the arch clear for the peal.
  for(let i=0;i<4;i++) {
    const x=i<2?104:135, y=i===0||i===3?152:143;
    const lit=i<w.relay||w.pulses.some(p=>p<.2);
    rect(c,DARK,x-2,y-2,5,5);
    rect(c,lit?'#ec8943':'#6e454b',x-1,y-1,3,3);
    rect(c,lit?'#fff9a8':'#ad6b58',x-1,y-1,2,2);
  }
  if (reduced) return;
  for(let i=0;i<w.pulses.length;i++) {
    const p=w.pulses[i];
    for(let j=10;j>=0;j--) {
      const u=p-j*.021;
      if(u<0)continue;
      const x=120+u*(BELL-143);
      const y=126-u*(126-LIP+11)-4*u*(1-u)*49;
      if(j===0) {
        halo(c,x,y,11,'#ff8037',.46);
        star(c,LIGHT,x,y,2);
      } else {
        rect(c,j>7?'#d16141':j>3?'#fd9037':'#ffd879',x,y,j<5?2:1,j<5?2:1);
      }
    }
  }
}

// Trail samples are evaluated on the same parabola as the travelling drop.
export function comet(c: Ctx, d: Drop) {
  const count = Math.min(12,Math.floor(d.age*100));
  const halfGravity=fall(d.flight,d.release)*.5;
  const alpha=c.globalAlpha;
  for(let i=1;i<=count;i++) {
    const before = i * .01;
    const x = d.x - d.vx * before;
    const y = d.y - d.vy * before + halfGravity * before * before;
    c.globalAlpha = alpha*(1 - i * .078);
    rect(c,i>6?'#fc704a':'#ffe56e',x,y,i<5?2:1,1);
  }
  c.globalAlpha = alpha;
}

const shell = ['#ff9260','#a1f9cf','#ff86a1','#ffcc59','#9be2ff','#ffa2c6','#ffe499'];

export function firework(c: Ctx, w: Foundry) {
  if (!w.won) return;
  // The first seven shells climb in a fan. The display settles to a sparse
  // background rhythm once the player has chosen to stay after sunrise.
  const initial = w.flare > 0;
  for(let i=0;i<peaksAt.length;i++) {
    const elapsed=initial ? (1-w.flare)/.3-i*.175 : (w.age+i*4.37)%17;
    if (elapsed<=0 || elapsed>2.13)continue;
    const [x,y]=peaksAt[i];
    const color = shell[i];
    const u = Math.min(1,elapsed/.58);
    const top = 21 + (i*13)%46;
    const px = x + (i%2 ? -1:1)*u*(7+i*1.25);
    const py = y - 6 - u*(2-u)*(y-6-top);
    if (u<1) {
      star(c,LIGHT,px,py,1);
      for(let k=1;k<6;k++)rect(c,color,px+Math.sin(k),py+k*1.4);
      continue;
    }
    const age=elapsed-.58, fade = Math.max(0,1-age/1.55);
    halo(c,px,py,38,color,fade*.3);
    for(let j=0;j<81;j++) {
      const a=j*2.399963 + i, speed=15+((j*31)%35);
      const v=(1-Math.exp(-age*2.2))*speed;
      const xx=px+Math.cos(a)*v;
      const yy=py+Math.sin(a)*v+age*age*14;
      c.globalAlpha=fade*(.71+.29*Math.cos(j*3+elapsed*24));
      if(j%6===0)star(c,LIGHT,xx,yy,1);
      else if(j%3===0)line(c,color,xx,yy,xx-Math.cos(a)*3,yy-Math.sin(a)*3-age*3);
      else rect(c,color,xx,yy,1,1+(j%2));
    }
    c.globalAlpha=1;
  }
}
