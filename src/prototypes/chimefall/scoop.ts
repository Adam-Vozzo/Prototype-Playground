import {DARK,LIGHT,R,halo,line,rect,rope,sprite,star,type Ctx} from './ink.ts';
import {BELL,COLUMNS,FLOOR,START,slotX,type Foundry} from './world.ts';
import {knobs} from './settings.ts';

// The blade and the operator are separate. A sharp change of direction
// catches the next coin immediately while the little skate follows on a cord.
const rider=[
  '.....####....',
  '...##yrrr#...',
  '..#yrrrooo#..',
  '.#wwyrrrooo#.',
  '##wyyrrroo##.',
  '#yyrrrrrryy#.',
  '.###########.',
  '..#wddwddgg#.',
  '..#wddwdddg#.',
  '..#yddydddg#.',
  '..#ddddddd#..',
  '...#wwtttt##.',
  '...#tttggg#..',
  '....######...',
];
const brass=[
  ['........##','.......#w#','......#wy#','#....#wyb#','#wwwwwyb#.', '.#yyyyob#.','..#oobb#..','...####...'],
  ['.....####.','....#wyb#.','...#wyyo#.','#.#wyyob#.','#wwyyoob#.', '.#wyobb#..','..#ob##...','...##.....'],
  ['..######..','.#wwyyob#.','.#wyyoob#.','#wyyobb#..','#wyob##...', '#wob#.....','.#b#......','..#.......'],
];
const colours={
  '#':DARK,d:'#17132d',g:'#45375e',w:'#fff9d2',r:'#f33c3e',o:'#e77b32',b:'#914337',y:'#ffce62',t:'#51dfd4',
};
const clamp=(x:number)=>Math.min(slotX(COLUMNS-1),Math.max(START,x));

export class Scoop {
  private x=BELL;
  private y=FLOOR;
  private weight=0;
  private contact=1;
  private released=1;
  private aim=BELL;
  private bodyX=BELL;
  private bodyY=FLOOR;

  reset(){this.contact=this.released=1;this.weight=0;}

  point(x:number){
    if(this.released>=.38){
      this.bodyX=clamp(x)+15;
      this.bodyY=FLOOR-3;
    }
    this.released=0;
    this.aim=clamp(x);
  }

  take(x:number,y:number,n:number){
    if(this.released>=.38)this.point(x);
    if(this.contact>.48)this.bodyY=y-3;
    this.x=x;this.y=y;this.weight=n;
    this.contact=this.released=0;
  }

  draw(c:Ctx,w:Foundry,dt:number,input:number|undefined,reduced:boolean){
    if(input!==undefined)this.point(input);
    if(this.released>=.38)return;
    const t=reduced?0:w.age;
    const cycle=input!==undefined?Math.min(.21,Math.max(.12,knobs['bell.sweep'])):.225;
    const f=Math.min(1,this.contact/cycle);
    const lift=reduced?0:Math.sin(Math.PI*f);
    const stretch=Math.min(1,this.weight/9);
    const a=Math.min(1,Math.max(0,(this.contact-.09)/.09));
    const target=this.aim*a+this.x*(1-a);
    const floor=FLOOR-w.height(R((this.aim-START)/2));
    const base=floor*a+this.y*(1-a);
    const release=Math.min(1,Math.max(0,(this.released-.235)/.145));
    const glide=reduced?0:release*release;
    const factor=reduced?1:1-Math.exp(-dt*29);
    this.bodyX+=(this.aim+15-this.bodyX)*factor;
    this.bodyY+=(base-3-this.bodyY)*factor;
    const xx=R(target-lift*(4+stretch*3)+glide*10),yy=R(base+1-lift*(6+stretch*4)-glide*9);
    const bx=R(this.bodyX+glide*9);
    // When the next pile is just behind the operator the blade tucks
    // under the skate. Keep its path clear of the face, even on a fast drag.
    const duck=Math.min(1,Math.max(0,(15-Math.abs(bx-xx))*.2));
    const by=R(Math.min(this.bodyY-5*glide,yy+16-26*duck));
    const active=this.contact<.16;
    const bend=active?1:0;
    const headX=bx-bend+R(lift*2),headY=by-14+bend-R(lift*2);
    const back=xx>=bx+6;
    const gripX=bx+(back?5:-5),gripY=by-5-R(2*lift);
    c.save();
    c.globalAlpha=reduced?1:1-release;
    // A bent stream of enamel chips shows the precise mouth of the scoop.
    if(!reduced&&active){
      halo(c,xx,yy-2,15,'#55efd5',.39);
      for(let i=0;i<7;i++){
        const u=f-i*.055;
        if(u<=0||u>.73)continue;
        const v=Math.sin(u*Math.PI);
        rect(c,i<3?'#c9fff6':'#61dacc',this.x+2-u*20,this.y-13*v+u*u*7,2,1);
      }
    }
    // Brass runners stay just above the pile. At speed the long scarf and
    // the planted rear boot show where the operator's weight has shifted.
    const lean=R(lift*2);
    halo(c,bx,by+2,10,'#28cfce',active?.39:.22);
    rect(c,DARK,bx-7,by-1,15,4);
    rect(c,'#39a9af',bx-6,by,13,2);rect(c,'#aeffef',bx-6,by,10);
    rect(c,LIGHT,bx-8,by-2,3,2);
    rect(c,'#ff9d40',bx+6,by-1,3,2);
    for(const side of [-1,1]){
      const u=bx+side*3;
      line(c,DARK,headX+side*2,headY+11,u+side*lean,by-1,2);
      rect(c,DARK,u-1+side*lean,by-2,4,2);
    }
    for(let j=0;j<8;j++){
      const y=headY+11+R(j*.29*Math.sin(t*10-j*.46))-R(j*lift*.26);
      rect(c,DARK,headX+5+j,y-1,2,4);rect(c,'#26b7bd',headX+5+j,y,2,2);
      rect(c,'#c4fff0',headX+5+j,y);
    }
    sprite(c,rider,colours,headX-6,headY);
    rect(c,'#ff5343',headX+2,headY-1,3,3);
    rect(c,DARK,headX+4,headY-3,5,4);
    rect(c,LIGHT,headX+4,headY-3,4,3);
    rect(c,'#fffdee',headX+5,headY-4,2,2);
    const edgeX=xx+3,edgeY=yy-4;
    if(Math.abs(edgeX-gripX)>20){
      rope(c,DARK,[gripX,gripY],[edgeX,edgeY],-6);
      rope(c,'#78e3dc',[gripX,gripY-1],[edgeX,edgeY-1],-6);
    }else{
      line(c,DARK,edgeX-1,edgeY-1,gripX+1,gripY-1,3);
      line(c,'#de7c43',edgeX,edgeY,gripX+1,gripY);
      rect(c,LIGHT,gripX+(back?1:-2),gripY,2);
    }
    rect(c,DARK,gripX-2,gripY-2,5,5);
    rect(c,'#f89945',gripX-1,gripY-1,3,3);rect(c,LIGHT,gripX-1,gripY-1,2);
    sprite(c,brass[R(lift*2)],colours,xx-5,yy-7);
    if(!reduced&&this.contact<.065)star(c,'#fffede',xx-4,yy-3,2);
    c.restore();
    this.contact+=dt;
    if(input===undefined)this.released+=dt;
  }
}
