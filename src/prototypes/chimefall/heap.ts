import {COLUMNS,FLOOR,PEAL_LAYER,PEAL_LEAD,PEAL_SPAN,START,WAVE_DECAY,random,slotX,type Foundry} from './world.ts';
import {R,halo,rect,star,surface,type Ctx} from './ink.ts';

export const metal = [
  ['#a44626','#f58328','#ffcc47','#fff59c'],
  ['#993e41','#eb5c35','#ffad45','#ffed9a'],
  ['#623a8c','#ad599d','#ed98c6','#fff8e9'],
  ['#256982','#21aaa2','#83e1b8','#fafbc7'],
  ['#614296','#7667c9','#b6b0fc','#fff7e9'],
  ['#953b66','#ec537c','#ffa577','#fff0ba'],
  ['#a48130','#f7bb27','#fcdf57','#fffebb'],
];
const W=COLUMNS*2,H=48;

// One stationary field of broken grains. A partly buried nugget keeps its
// own highlights as the next layer lands or the soil around it gives way.
function grains(){
  const r=random(7721),face=new Uint8Array(W*H),seam=new Uint8Array(W*H);
  face.fill(2);
  const shapes=[
    ['.66..','75541','43321','.110.'],
    ['.7775.','645331','323220','.111..'],
    ['.66.','5432','2210'],
    ['.65553.','7544431','3333210','.1100..'],
    ['.65','431','210'],
    ['.77..','64421','33210'],
    ['.66554.','7443310','.2100..'],
    ['..565.','.73112','453320','21100.'],
    ['....65.','.765341','4433210','..120..'],
    ['76551','4210.'],
    ['.7.','451','620','10.'],
  ];
  for(let y=-5;y<H+5;y+=3){
    for(let x=-6;x<W;x+=2+Math.floor(r()*4)){
      const shape=shapes[Math.floor(r()*shapes.length)],oy=y+Math.floor(r()*4);
      const shade=Math.floor(r()*2.23),mirror=r()<.44;
      for(let j=0;j<shape.length;j++)for(let i=0;i<shape[j].length;i++){
        const u=x+i,v=oy+j,g=shape[j][mirror?shape[j].length-1-i:i];
        if(g==='.'||u<0||v<0||u>=W||v>=H)continue;
        face[u+W*v]=Math.max(0,+g-shade);
      }
    }
  }
  // Hairline seams lie under the casting. The left-to-right heat of the
  // forge reveals them in the same order in which a peal pays its premium.
  for(let k=0;k<24;k++){
    let x=R(r()*W),y=R(r()*H),direction=x<W*.5?-1:1;
    for(let j=0,n=6+Math.floor(r()*18);j<n;j++){
      if(x<0||x>=W||y>=H)break;
      seam[x+y*W]=2+Math.floor(r()*3);
      if(r()<.73)x+=direction;
      if(r()<.54)y++;
      if(r()<.1)direction*=-1;
    }
  }
  return {face,seam};
}
const field=grains();

function swatches(p:string[]){
  const palette=new Uint32Array(8*9*2);
  const rgba=new Uint8ClampedArray(4),pixel=new Uint32Array(rgba.buffer);
  const shade=(a:string)=>[1,3,5].map(i=>parseInt(a.slice(i,i+2),16));
  const blend=(a:number[],b:number[],k:number)=>a.map((v,i)=>v+(b[i]-v)*k);
  const [a,b,d,e]=p.map(shade),shadow=shade('#21142b');
  const solid=[blend(shadow,a,.24),blend(shadow,a,.7),blend(a,b,.27),blend(a,b,.78),blend(b,d,.26),d,blend(d,e,.24),e];
  const molten=['#933344','#ca372a','#ed5c20','#ff9228','#ffc134','#ffe672','#fff6a2','#fffde2'].map(shade);
  rgba[3]=255;
  for(let warm=0;warm<2;warm++)for(let depth=0;depth<=8;depth++)for(let k=0;k<8;k++){
    const v=(warm?molten:solid)[k];
    const occlusion=depth*(warm?.035:.063)*(k>=6?.73:1);
    rgba.set(blend(v,shadow,occlusion),0);
    palette[warm*72+depth*8+k]=pixel[0];
  }
  return palette;
}
const tables=metal.map(swatches);

export class Heap {
  private ctx=surface(W,H);
  private picture=this.ctx.createImageData(W,H);
  private pixels=new Uint32Array(this.picture.data.buffer);
  private heights=new Uint8Array(COLUMNS);
  private pressure=new Float32Array(COLUMNS);
  private previous=new Float64Array(COLUMNS);
  private fresh=true;
  private lift?:Ctx;
  private crest=new Uint8Array(COLUMNS);
  releasing=false;

  reset(){
    this.fresh=true;
    this.releasing=false;
    this.pressure.fill(0);
  }

  release(){
    if(this.fresh)return;
    this.lift??=surface(W,H);
    this.lift.putImageData(this.picture,0,0);
    this.crest.set(this.heights);
    this.releasing=true;
  }

  private launch(c:Ctx,w:Foundry,reduced:boolean){
    if(!this.lift||!this.releasing)return;
    const elapsed=(1-w.wave)/WAVE_DECAY;
    if(elapsed>=PEAL_LEAD+PEAL_SPAN){this.releasing=false;return;}
    // Only the part of the old casting that has yet to leave remains.
    // New rain is already free to form a second pile underneath it.
    const tint=w.journey.answering?'#85f4ff':'#ffbb35';
    let headX=0,headY=FLOOR;
    for(let depth=0;depth<H;depth+=2){
      const f=(elapsed-PEAL_LEAD+(depth+1)*PEAL_LAYER)/PEAL_SPAN;
      const i=Math.floor(Math.max(0,f*(COLUMNS-1)+1));
      if(i>=COLUMNS)continue;
      const u=i*2,x=START+u,y=FLOOR-depth-2;
      c.drawImage(this.lift.canvas,u,H-depth-2,W-u,2,x,y,W-u,2);
      if(reduced||f<0)continue;
      if(!depth)halo(c,x,FLOOR-1,18,tint,.68);
      if(this.crest[i]<=depth)continue;
      headX=x;headY=y;
      rect(c,tint,x+1,y,2,2);
      rect(c,'#fffbd0',x,y,1,2);
      if((i+depth)%3)rect(c,tint,x-3-(i*depth)%6,y,2,1);
    }
    if(headX&&headY<FLOOR-2){
      star(c,'#fffbd2',headX,headY,3);
      halo(c,headX,headY,16,tint,.62);
    }
  }

  draw(c:Ctx,w:Foundry,t:number,dt:number,reduced:boolean){
    this.launch(c,w,reduced);
    if(!w.waiting){
      if(!this.fresh){this.fresh=true;this.pressure.fill(0);}
      return;
    }
    const m=w.choices.length%metal.length;
    const palette=tables[m],shades=metal[m];
    const heights=this.heights,pressure=this.pressure;
    const data=this.pixels,grain=field.face,seam=field.seam;
    data.fill(0);
    // Movement is measured from the real stock inside each compressed
    // column. It remains visible even after the crest reaches its limit.
    const decay=Math.exp(-dt*7.2);
    for(let i=0;i<COLUMNS;i++){
      const v=w.pile[i];
      const change=this.fresh||reduced?0:v-this.previous[i];
      this.previous[i]=v;
      heights[i]=w.height(i);
      pressure[i]=change===0?pressure[i]*decay:Math.min(1,Math.abs(change)*.28+.32)*Math.sign(change);
    }
    this.fresh=false;
    let hot=w.hotDrops,front=-1;
    const phase=Math.floor(t*12);
    for(let i=0;i<COLUMNS;i++){
      const h=heights[i];if(!h)continue;
      const n=w.pile[i],reach=Math.min(n,hot);
      hot-=reach;
      const heated=Math.ceil(h*reach/n);
      if(heated)front=i;
      const slope=(heights[i+1]??0)-(heights[i-1]??0);
      const offset=i*2+(H-h)*W;
      const movement=pressure[i],speed=Math.abs(movement);
      const fresh=movement>.52;
      for(let depth=0,index=offset;depth<h;depth++,index+=W){
        const warm=depth<heated;
        const key=(warm?72:0)+8*Math.min(8,depth>>2);
        for(let x=0;x<2;x++){
          const pos=index+x;
          let g=grain[pos];
          if(depth===0)g=(warm||h<4?7:6)-x;
          else if(depth===1)g=h<4?3:4+(slope>=2?1:0);
          else if(depth<6&&slope>1)g=Math.min(7,g+1);
          else if(slope< -2&&depth<10)g=Math.max(0,g-1);
          if(warm&&seam[pos]&&depth>1){
            const liquid=!reduced&&(phase+i-depth*2+125)%14<3;
            g=liquid||fresh?7:seam[pos]+2;
          }
          if(depth>1&&depth<8&&speed>.5&&!reduced&&((phase+i*3-depth*2+39)%5===0))g=movement<0?1:6;
          data[pos]=palette[key+g];
        }
      }
    }
    this.ctx.putImageData(this.picture,0,0);
    c.drawImage(this.ctx.canvas,START,FLOOR-H);
    for(let i=0;i<COLUMNS;i++){
      const h=heights[i];if(!h)continue;
      const x=slotX(i),y=FLOOR-h;
      if(i<=front){
        rect(c,'#fff7a4',x,y-1,2);
        if(h>6&&i%3===1&&!reduced){
          const a=(t*1.4+i*.37)%1;
          rect(c,a<.4?'#ffdf5d':'#ff8836',x+2*Math.sin(i+t*3),y-2-a*6,1,a<.4?2:1);
        }
        if(h>8&&i%8===0)halo(c,x,y+1,14,'#ff8f33',.29);
        if(i===front&&h>7&&w.hotDrops<w.waiting){
          const a=reduced?0:(t*1.62)%1;
          halo(c,x,y,12,'#ffbd20',.34);
          star(c,'#fffcd5',x,y,2);
          if(!reduced)rect(c,'#ffad39',x+2*Math.sin(6*a),y-2-a*9,1,2);
        }
      }
      if(reduced)continue;
      if(R(t*8+i*7.3)%43===0)star(c,shades[3],x,y,2);
      if(h<5||Math.abs(pressure[i])<.47)continue;
      const downhill=(heights[i-1]??0)>(heights[i+1]??0)?1:-1;
      const a=(1-Math.abs(pressure[i]))*1.85;
      const yy=y-2.8*Math.sin(a*3.14)+a*a*3;
      if((i+phase)%3)rect(c,i<=front?'#ffe576':shades[2],x+downhill*4*a,yy,2,1);
    }
  }
}
