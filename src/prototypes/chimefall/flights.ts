import { type Ctx, DARK, LIGHT, R, halo, line, oval, rect, star } from './ink.ts';
import { TERN_HOME, TERN_LIFT, ECHO_TIME } from './companions.ts';
import { commissions, DIVE_GOAL, ECHO_GOAL } from './commissions.ts';
import { weaves } from './livery.ts';
import { BELL, FLOOR, HEARTH, LIP, type Foundry } from './world.ts';
import { brassOwl, drake, rime, tern } from './wings.ts';
import { carX, loading } from './rail.ts';

const ease = (p: number) => p*p*(3-2*p);

function net(c: Ctx,x: number,y: number,heavy: boolean) {
  rect(c,DARK,x-6,y-7,12,5);
  rect(c,DARK,x-4,y-4,8,4);
  rect(c,'#387087',x-5,y-6,10,4);
  rect(c,'#70e2dc',x-5,y-6,10);
  rect(c,'#76b7c1',x-3,y-2,6);
  rect(c,'#ff9e45',x-4,y-8,8,2);
  rect(c,LIGHT,x-3,y-8,3);
  rect(c,'#fcc055',x,y-9,3);
  if(heavy) {
    rect(c,'#99fff2',x-6,y-4,12);
    star(c,LIGHT,x+6,y-10,2);
  }
  halo(c,x,y-6,10,'#ffe598',.29);
}

function ternFlight(c: Ctx,w: Foundry,t: number) {
  const j=w.journey;
  let x=99,y=77,face=1;
  const lifted=j.cargo>0 && j.dive>=TERN_LIFT;
  const retreat = j.jobs>0 && j.wait>1.77;
  if (j.cargo) {
    if (!lifted) {
      const p=ease(j.dive/TERN_LIFT);
      x+=(j.pickupX-x)*p;
      y+=(j.pickupY-15-y)*p-38*Math.sin(p*Math.PI);
      net(c,j.pickupX,j.pickupY,j.cargo>=DIVE_GOAL);
    } else {
      const p=ease((j.dive-TERN_LIFT)/(TERN_HOME-TERN_LIFT));
      face=-1;
      x=j.pickupX+(HEARTH-j.pickupX)*p;
      y=j.pickupY-15+(FLOOR-8-j.pickupY)*p-37*Math.sin(p*Math.PI);
      net(c,x,y+15,j.cargo>=DIVE_GOAL);
      if(p>.07&&p<.95) {
        for(let i=0;i<4;i++) {
          const k=(t*3+i*.25)%1;
          rect(c,i%2?LIGHT:'#68e6d6',x+k*19,y+12+8*k*k);
        }
      }
    }
  } else if (retreat) {
    const p=ease((2.45-j.wait)/.68);
    x=HEARTH+(x-HEARTH)*p-7*Math.sin(p*Math.PI);
    y=FLOOR-23+(y-FLOOR+23)*p-25*Math.sin(p*Math.PI);
    face=p<.68?-1:1;
  }
  c.save();
  c.translate(R(x),R(y));c.scale(face,1);
  tern(c,t*23,!j.cargo&&!retreat,lifted);
  c.restore();
}

function cinderBreath(c: Ctx,w: Foundry,t: number) {
  const heat=w.journey.flame;
  const x=192-3*heat+3*Math.cos(t*1.65);
  const y=78+2.5*Math.sin(t*3.3)-3*heat;
  if(w.journey.launches && !w.journey.commissions.earned('cinder')) {
    const beats=w.strikes%8;
    for(let i=0;i<7;i++) {
      const xx=x+3*(i-3), yy=y-15+R((i-3)**2*.36);
      rect(c,DARK,xx-1,yy-1,3,3);
      if (beats>i)rect(c,beats===7?LIGHT:'#ff8533',xx,yy);
    }
    if(beats===7)halo(c,x,y-15,18,'#ff7a28',.46);
  }
  if (heat>0) {
    for(let i=0;i<=14;i++) {
      const u=i/14;
      const a=x+14+(BELL-24-x-14)*u+Math.sin(u*8+t*30)*1.8;
      const b=y-1+(LIP-4-y+1)*u;
      const r=R((1.2+3.5*u)*heat);
      if (r<1) continue;
      oval(c,'#ef4e27',a,b,r+1,r);
      oval(c,'#ffb331',a,b,r,r);
      rect(c,LIGHT,a,b,1,2);
    }
    halo(c,BELL-28,LIP-8,30,'#ff5e1e',heat*.7);
  }
  c.save();c.translate(R(x),R(y));
  drake(c,t*12,(w.strikes%8)/7,heat);
  c.restore();
}

function iceFlight(c: Ctx,w: Foundry,t: number,reduced: boolean) {
  const echo=w.journey.echo;
  const p=echo>0 && !reduced ? 1-echo/ECHO_TIME : 0;
  const a=p*Math.PI*2;
  const x=BELL-58*Math.cos(a), y=71-31*Math.sin(a)+3*Math.sin(t*2.1);
  if (p>0) {
    for(let i=1;i<23;i++) {
      if (i*.04>a) continue;
      const k=a-i*.04;
      const tx=BELL-58*Math.cos(k)+2*Math.cos(t*11+i), ty=71-31*Math.sin(k);
      if(i%6===0)star(c,LIGHT,tx,ty,1);
      else rect(c,i%3?'#77dcf0':'#d5acfe',tx,ty);
    }
  }
  if(echo>0 && w.journey.launches && !w.journey.commissions.earned('ice')) {
    const ready=w.waiting>=ECHO_GOAL;
    for(let i=0;i<8;i++) {
      const xx=x+3*i-10, yy=y-12;
      rect(c,DARK,xx-1,yy-1,3,3);
      if(w.waiting>=(i+1)*ECHO_GOAL/8)rect(c,ready?LIGHT:'#9cf6ff',xx,yy);
    }
  }
  c.save();c.translate(R(x),R(y));
  rime(c,t*12,echo>0?1:0);
  c.restore();
}

function signalOwl(c: Ctx,w: Foundry,t: number) {
  const passing=loading(w.railTime) ? Math.abs(carX(w.railTime)-BELL) : 300;
  const opening=Math.max(0,1-passing/71);
  const x=298,y=60;
  line(c,DARK,x-10,y+11,x+22,y+11,1,3);
  line(c,'#975544',x-10,y+11,x+22,y+11);
  line(c,DARK,x+8,y+13,x+20,y+21,2);
  line(c,'#966245',x+8,y+13,x+20,y+21);
  if(w.trainBoost && passing<68) {
    const bx=x-8;
    const by=y+14;
    rect(c,DARK,bx-3,by-1,7,9);
    rect(c,w.trainBoost===2 && (w.freight+w.hopper)*2>=w.carriage?'#ffae52':'#59e8cb',bx-2,by,5,6);
    rect(c,LIGHT,bx-1,by,2,3);
    halo(c,bx,by+2,14,'#4de0c9',.55);
  }
  c.save();c.translate(x,y+1);
  brassOwl(c,t*2.65,opening);
  c.restore();
}

export function companionFlight(c: Ctx,w: Foundry,t: number,reduced: boolean) {
  const j=w.journey,id=j.active;
  if(id && w.stitched>0) {
    const {target}=commissions[id];
    const y=R(62-(reduced?0:(1-w.stitched)*7));
    c.save();
    c.globalAlpha=Math.min(1,w.stitched*3);
    for(let i=0;i<target;i++) {
      const x=98+i*4;
      rect(c,DARK,x-1,y-1,4,4);
      rect(c,i<j.commissions.progress[id]?weaves[id].thread:'#553b47',x,y,2,2);
    }
    c.restore();
  }
  switch (w.journey.active) {
    case 'inlet': ternFlight(c,w,t); break;
    case 'cinder': cinderBreath(c,w,t); break;
    case 'ice': iceFlight(c,w,t,reduced); break;
    case 'city': signalOwl(c,w,t); break;
  }
}
