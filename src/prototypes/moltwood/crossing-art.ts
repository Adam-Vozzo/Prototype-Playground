import type { Game } from './game.ts';
import type { Point } from './world.ts';
import { clamp,wet } from './world.ts';
import { RIPPLE_REACH,RIPPLE_TIME } from './crossing.ts';

type Context=CanvasRenderingContext2D;
const {round,sin}=Math;
function dab(c:Context,x:number,y:number,w:number,h:number,tint:string) {
  c.fillStyle=tint;
  c.fillRect(round(x-w*.5),round(y-h*.5),w,h);
}
function glint(c:Context,x:number,y:number,tint:string) {
  dab(c,x,y,1,7,tint);
  dab(c,x,y,5,1,tint);
  dab(c,x,y,2,2,'#ffffec');
}

/** A narrow double bow wave opens behind the shell. A layer of displaced
 * water stays smooth inside it. Frozen tracks throw small fans of rime. */
export function shellCrossing(c:Context,g:Game,pos:Point,w:number,h:number,quiet:boolean) {
  c.save();
  for(const lane of g.crossings) {
    const bright=lane.blocks>0;
    const tint=lane.gilded?'#ffb8d0':lane.storm?'#ffed75':'#cbfffa';
    for(let i=0;i<lane.line.length;i++){
      const m=lane.line[i];
      const {x,y,nx,ny,index}=m;
      if(x<pos.x-19||x>pos.x+w+19||y<pos.y-19||y>pos.y+h+19)continue;
      const age=g.time-m.born;
      const seed=x*.08+y*.037;
      const phase=quiet?0:age;
      const glimmer=quiet?.8:sin(seed+phase*8);
      const width=RIPPLE_REACH-1;
      const spread=quiet?width:width*(.43+.57*clamp(age*2.7))+1.3*glimmer;
      const opacity=clamp((RIPPLE_TIME-age)*2.8);
      c.globalAlpha=opacity*.34;
      dab(c,x,y,9,6,g.winter?'#c1edff':'#2bd7d7');
      dab(c,x-ny*3,y+nx*3,7,4,g.winter?'#cbf4ff':'#299dad');
      c.globalAlpha=opacity*(bright?.84:.63);
      for(const side of [-1,1]) {
        const ripple=spread+sin(seed*4.19+side*1.7+phase*4)*1.7;
        const xx=x+nx*side*ripple,yy=y+ny*side*ripple;
        if(!wet(g.land,xx,yy))continue;
        const accent=bright? tint : g.winter?'#adcae4':'#68c9db';
        if(g.winter){
          dab(c,xx,yy,7,3,'#4276a5');
          for(let k=-1;k<=1;k++) {
            const size=k===0?7:4;
            dab(c,xx+k*2,yy-size*.33,2,size,'#b7e7ff');
            dab(c,xx+k*3,yy-size*.69,2,3,k?tint:'#ffffff');
          }
        }else{
          const len=4+round(2*sin(seed*13.8+side));
          const steep=sin(seed*3+phase*3.2)*.43;
          for(let j=-len;j<=len;j+=2) {
            const lift=(j*j*.074+j*(steep+.26))*side;
            const a=xx+ny*j-nx*lift,b=yy-nx*j-ny*lift;
            dab(c,a,b+1,4,2,'#196892');
            if(j<len-1)dab(c,a,b,3,2,accent);
            if(j<0&&j> -4)dab(c,a,b-1,3,1,'#f9fff6');
          }
          dab(c,xx-nx*side*4-ny*3,yy-ny*side*4+nx*3,2,2,'#91ecf1');
          if(index%4===2) {
            const swell=3+glimmer;
            for(let j=0;j<=3;j++) {
              const a=j*2.7*side,b=.055*a*a-swell;
              dab(c,x+nx*a+ny*b,y+ny*a-nx*b,4,1,'#99f7ff');
            }
          }
        }
        if(!bright)continue;
        if(lane.gilded && index%4===0 && side===1) {
          dab(c,xx-2,yy-2,3,3,'#ed699c');dab(c,xx+1,yy-3,3,3,'#ff98c5');
          dab(c,xx-1,yy-3,2,5,'#ffd8d3');dab(c,xx,yy-1,2,2,'#fff669');
        } else if(glimmer*side>.67)glint(c,xx,yy-2,accent);
      }
      if(bright && lane.storm && index%2) {
        dab(c,x+2,y-2,4,2,'#ffce62');dab(c,x,y,3,2,'#fffacf');
        dab(c,x-2,y+2,4,2,'#ffe592');
      }
    }
  }
  c.restore();
}
