import { DARK, LIGHT, R, line, oval, poly, rect, star, surface, type Ctx } from './ink.ts';
import type { Branch } from './places.ts';

interface Weave {
  silk: string[];
  linen: string[];
  field: string;
  thread: string;
}

export const weaves:Record<Branch,Weave> = {
  inlet: {
    silk:['#0f253d','#113950','#155c76','#158399','#25b6bf','#6bdcca','#d5f9cf'],
    linen:['#482a44','#753c4c','#ab5054','#e37254','#fda45b','#ffcb82','#ffebae'],
    field:'#0d425c',thread:'#83ffed',
  },
  cinder: {
    silk:['#38192c','#5c203a','#932f42','#cb4240','#f16b3e','#ff9e48','#ffdf7b'],
    linen:['#141734','#1a2840','#213d54','#316074','#559591','#8fc0a5','#cfe0ae'],
    field:'#521f39',thread:'#ffbb54',
  },
  ice: {
    silk:['#26204b','#48346e','#624c9c','#8a75c1','#a9a1e4','#d0d1ff','#fff4fb'],
    linen:['#183248','#244462','#267585','#329b99','#68d8be','#a9f8d8','#f3ffe2'],
    field:'#2f265d',thread:'#bdfbfc',
  },
  city: {
    silk:['#211835','#382039','#592a43','#763647','#a24e45','#cf8455','#f2c272'],
    linen:['#422840','#6e3d44','#ac6243','#e8973e','#ffbe50','#ffdf76','#fff4ae'],
    field:'#351d39',thread:'#ffdc6d',
  },
};

function tern(c:Ctx) {
  poly(c,'#46b6bf',[[-13,-7],[-6,-6],[1,-1],[9,-11],[6,-2],[0,3],[-5,0]]);
  poly(c,'#f6ffdf',[[-13,-8],[-6,-7],[1,-3],[9,-11],[6,-4],[2,0],[-2,1],[-6,-4]]);
  poly(c,'#aadbe0',[[-9,4],[-3,-1],[5,-3],[5,1],[-3,4],[-5,3]]);
  poly(c,'#fffcca',[[-9,4],[-4,0],[5,-3],[6,0],[-3,2]]);
  oval(c,'#fff9da',5,-2,3,2);
  rect(c,DARK,4,-5,4,2);
  rect(c,DARK,6,-3);
  line(c,'#ffac44',8,-2,12,-1);
  for(let i=-9;i<10;i++) {
    const h=R(6+1.3*Math.sin(i*.63));
    rect(c,'#44bfe0',i,h,1,2);
    rect(c,'#b1ffde',i,h);
    if(Math.abs(i)<6)rect(c,'#247495',i,h+3);
  }
  star(c,'#ffdb70',-5,-9,1);
}

function drake(c:Ctx) {
  poly(c,'#b33644',[[-12,-8],[-6,-7],[-2,-10],[0,-6],[5,-6],[7,-3],[11,-3],[11,2],[3,3],[6,8],[0,11],[-7,8],[-9,5],[-6,5],[-8,0]]);
  poly(c,'#ff642d',[[-12,-8],[-3,-5],[-5,-11],[0,-6],[5,-5],[7,-2],[11,-3],[9,2],[2,2],[-1,-1],[-4,3],[-2,8],[-6,6],[-5,-1]]);
  poly(c,'#ffbb49',[[-11,-7],[-4,-5],[-4,-10],[0,-6],[5,-5],[7,-2],[10,-2],[9,0],[4,0],[1,-3],[-4,-2]]);
  line(c,LIGHT,-4,-10,0,-6);
  line(c,LIGHT,0,-6,4,-6);
  line(c,'#441a39',0,-4,4,-2,2);
  rect(c,LIGHT,3,-3,2);
  rect(c,DARK,8,-2);
  poly(c,'#ffb344',[[1,2],[4,4],[9,4],[6,7],[3,7]]);
  poly(c,'#fff28a',[[-1,1],[2,7],[5,9],[1,10],[-2,7]]);
  line(c,'#f04c32',-6,0,-11,1,2);
  star(c,LIGHT,-8,5,1);
}

function moth(c:Ctx) {
  for(const s of [-1,1]){
    c.save();c.scale(s,1);
    poly(c,'#9079e2',[[0,-2],[8,-9],[12,-8],[10,-1],[7,2],[8,8],[4,10],[0,4]]);
    poly(c,'#a8fff6',[[1,-1],[8,-8],[12,-8],[8,-1],[4,0],[1,4]]);
    poly(c,'#5ab3d8',[[2,2],[7,2],[6,8],[3,7]]);
    line(c,'#553888',2,1,8,-6);
    oval(c,'#6c5abf',7,-4,2);
    rect(c,'#fff8ec',6,-5,2,2);
    star(c,'#c8fbff',5,5,1);
    line(c,'#afe7ff',1,-3,4,-8);
    rect(c,'#ffe29d',4,-8);
    c.restore();
  }
  oval(c,DARK,0,1,2,6);
  oval(c,'#f2ffc8',0,0,1,5);
  star(c,LIGHT,0,-9,2);
}

function owl(c:Ctx) {
  oval(c,'#a84e39',0,1,9,9);
  for(const s of [-1,1]){
    c.save();c.scale(s,1);
    poly(c,'#ffb444',[[0,-5],[5,-5],[10,-10],[9,-2],[4,1],[0,-2]]);
    poly(c,'#d57439',[[2,4],[10,0],[8,7],[1,11]]);
    line(c,LIGHT,2,7,6,5);
    line(c,'#f69a34',1,10,7,7);
    oval(c,'#4e2438',5,-1,5,6);
    oval(c,'#ffa841',5,-1,4,5);
    oval(c,'#ffeb82',5,-2,4,4);
    oval(c,DARK,5,-1,3);
    rect(c,'#fffcd3',3,-3,2,2);
    rect(c,'#ac663f',6,0);
    line(c,'#fff6aa',3,-5,9,-9);
    c.restore();
  }
  poly(c,LIGHT,[[-2,2],[2,2],[0,6]]);
  star(c,'#ffe36f',0,-8,2);
}

const marks={inlet:tern,cinder:drake,ice:moth,city:owl};
export function crest(c:Ctx,id:Branch,x:number,y:number){
  c.save();
  c.translate(x,y);
  marks[id](c);
  c.restore();
}

// A separate, wide ribbon on the fore and aft panels carries the crew's
// motif all the way to the tip of the bag, even before the middle is sewn.
export function ribbon(c:Ctx,id:Branch,y:number) {
  const {thread,field}=weaves[id];
  for(const sign of [-1,1]){
    c.save();c.translate(0,y);c.scale(sign,1);
    for(let i=19;i<66;i++) {
      const f=(i-19)/47;
      const k=1-.61*f;
      const contour = id==='inlet' ? Math.sin(i*.32)*4
        : id==='cinder' ? 3-Math.abs(i%12-6)*1.4
        : id==='ice' ? Math.cos(i*.31)*3 : i%10<5 ? -3:3;
      const x=i, h=R(9*k), dy=R((contour+1)*k);
      rect(c,field,x,dy-h,1,h*2);
      rect(c,thread,x,dy-h);
      rect(c,thread,x,dy+h);
      rect(c,'#fffae14d',x,dy+h-1);
    }
    for(let i=0;i<4;i++) {
      const x=24+i*11, a=R(1-i*.4);
      if(id==='city'){
        oval(c,thread,x,a,4-i*.47);
        oval(c,field,x,a,2-i*.28);
        rect(c,LIGHT,x,a);
      } else if (id==='ice')star(c,thread,x,a,3-i*.47);
      else if (id==='inlet') {
        line(c,thread,x-3,a-2,x+1,a+1);
        line(c,LIGHT,x+1,a+1,x+4,a-2);
      } else {
        poly(c,thread,[[x-2,a+3],[x-2,a],[x+2,a-4],[x+1,a],[x+3,a-1],[x+1,a+3]]);
      }
    }
    c.restore();
  }
}

function makeFlag(id:Branch) {
  const {field,thread,silk}=weaves[id];
  const c=surface(42,27);
  for(let i=0;i<42;i++){
    const split=Math.max(0,i-32);
    rect(c,DARK,i,0,1,27);
    rect(c,thread,i,1,1,25);
    rect(c,silk[3],i,2,1,22);
    rect(c,field,i,4,1,19);
    if(i%4===0){rect(c,LIGHT,i,2);rect(c,LIGHT,i,23)}
    if(split){
      const r=R(split*1.16);
      rect(c,thread,i,13-r,1,r*2+1);
      c.clearRect(i,14-r,1,r*2-1);
    }
  }
  crest(c,id,16,13);
  rect(c,thread,0,0,2,26);
  return c.canvas;
}

const flags = new Map<Branch,HTMLCanvasElement>();
export function pennant(c:Ctx,id:Branch,x:number,y:number,t:number){
  let flag=flags.get(id);
  if(!flag){ flag=makeFlag(id);flags.set(id,flag); }
  rect(c,DARK,x-1,y-2,3,33);
  rect(c,'#cf9252',x,y-2,1,32);
  star(c,LIGHT,x,y-3,1);
  for(let i=0;i<flag.width;i++){
    const offset=R(i*.088*Math.sin(t*4.2-i*.25)+Math.sin(i*.085));
    c.drawImage(flag,i,0,1,27,x+i+1,y+offset,1,27);
  }
}
