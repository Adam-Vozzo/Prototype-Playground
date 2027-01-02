import { type Yard, type Point, sides, steel, timber, paint, oak, ash, iron, milk, canvas, nickel } from './joinery.ts';
import { card } from './wrappers.ts';
import { leaf, rind, spun, peel, glaze } from './fitout.ts';

const crop=[
  [0xf87f19,0xd95309,0xff9621,0xee6d0e],
  [0xedbf21,0xe3a728,0xf9cf31,0xc99b0a],
  [0x749346,0x6a8236,0x8ea55c,0x97aa6d],
];
function citrus(f:Yard,x:number,y:number,z:number,r:number,color:number,seed:number){
  spun(f,x,y,z,[[0,r*.45],[r*.25,r*.88],[r*.77,r],[r*1.3,r*.884],[r*1.52,r*.487],[r*1.46,0]],color,peel,z<0||Math.abs(x)>1.72?6:8);
  const h=y+1.475*r;
  if(seed%3===0){
    spun(f,x,h,z,[[0,.008],[.004,.004],[.004,0]],0x747122,leaf,5);
    if(seed%2===0){
      const dir=seed%4===0?1:-1;
      f.quad([x,h+.002,z],[x+dir*.027,h+.016,z-.011],[x+dir*.057,h+.023,z+.008],
        [x+dir*.024,h+.011,z+.014],0x497329,leaf);
    }
  }
}

function cutYuzu(f:Yard,x:number,y:number,z:number){
  // A halved sample resting against two whole yuzu in the front tray.
  f.pitch(x,y+.047,z,.86,()=>{
    spun(f,0,0,0,[[-.039,.015],[-.028,.036],[-.014,.045],[0,.048]],0xe9aa12,peel,14);
    spun(f,0,0,0,[[0,.048],[.003,.045],[.004,0]],0xffe5a7,leaf,18);
    for(let i=0;i<9;i++){
      const a=i*.698;
      const p=(t:number,r:number):Point=>[r*Math.sin(a+t),.005,r*Math.cos(a+t)];
      f.quad(p(.13,.005),p(.056,.036),p(.33,.039),p(.628,.036),i%3?0xffb52b:0xf49b1b,glaze);
    }
  });
}

function melon(f:Yard,x:number,y:number,z:number,r:number,color:number,seed:number){
  const h=y+r*2;
  spun(f,x,y,z,[[0,.04],[.4*r,.81*r],[r,r],[r*1.56,r*.862],[r*1.93,r*.38],[r*1.99,0]],color,rind,11);
  // The cut T stem is tied to the top of the melon. White foam collars
  // keep the larger fruit clear of the wooden sides of the crate.
  f.pipe([[x,h-.009,z],[x-.002,h+.016,z+.004]],.0047,0x647130,leaf,1,6);
  f.pipe([[x-.033,h+.018,z+.013],[x+.028,h+.013,z-.004]],.0054,0x7b8534,leaf,1,6);
  if(seed%3!==1)spun(f,x,y,z,[[.003,r*.69],[.029,r*.949],[.077,r*1.026],[.079,r*.983]],0xf3e0b5,canvas,10);
}

function fruit(f:Yard,x:number,y:number,z:number,variety:number){
  const large=variety===2,cols=large?3:6,rows=large?2:4;
  const seed=Math.abs(Math.floor(337*x+93*z+27*y));
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
    const n=seed+73*i+41*j;
    if(!large&&n%23===0)continue;
    const px=x+(j-(cols-1)*.5)*(.607/cols)+.006*Math.sin(n);
    const pz=z+(i-(rows-1)*.5)*(.398/rows)+.008*Math.cos(n*3);
    const r=(large?.091:.047)*(1+.057*Math.sin(n*2.37));
    const c=crop[variety][n%4];
    const sample=variety===1&&z>.68&&x>0&&x<1&&i===3&&j===2;
    if(!f.fine){
      // Put a single coloured cross section inside the outer row of fruit.
      // The full model hides it. From the road the stepped display still
      // has a broken crown and the same colour in each tray.
      if(i===rows-1&&!sample){
        const h=r*(large?1.77:1.37);
        f.quad([px-.76*r,y+.4*r,pz],[px+.76*r,y+.4*r,pz],
          [px+.41*r,y+h,pz],[px-.41*r,y+h,pz],c,peel);
      }
      continue;
    }
    if(large)melon(f,px,y,pz,r,c,n);
    else if(sample)cutYuzu(f,px,y,pz-.002);
    else citrus(f,px,y,pz,r,c,n);
  }
  // One half-row is a second layer in the hollows left by the first.
  if(f.fine&&!large&&seed%4!==2)for(let i=0;i<3;i++){
    const n=seed+50*i;
    citrus(f,x+.103*(i-1)+.066*Math.cos(seed),y+.057,z-.099,.044,crop[variety][n%4],n);
  }
}

export function punnet(f:Yard,x:number,y:number,z:number,variety:number,price:boolean){
  const shell=[0x4d6434,0x9d5c27,0xd6c09a][variety];
  if(!f.fine){
    f.block(x,y+.025,z,.681,.05,.468,oak,timber);
    for(const k of sides){
      f.block(x+.327*k,y+.101,z,.028,.115,.466,ash,timber);
      f.block(x,y+.091,z+.223*k,.631,.084,.024,shell,paint);
    }
    f.block(x,y+.076,z,.622,.052,.415,crop[variety][1],canvas);
    if(price){
      f.panel(x+.132,y+.383,z+.249,.247,.212,.012,card(3+variety));
      f.block(x+.132,y+.274,z+.233,.016,.365,.018,iron,steel);
    }
  }else{
    if(price){
      f.block(x+.132,y+.484,z+.252,.041,.024,.019,nickel,steel);
    }
    for(const k of sides)f.block(x+.274*k,y+.109,z+.224,.039,.118,.028,ash,timber);
    if(z>.4){
      f.panel(x-.112,y+.092,z+.238,.108,.078,.003,card(2));
      f.block(x+.148,y+.092,z+.239,.147,.039,.01,milk,paint);
      for(let j=0;j<9;j++)f.block(x+.108+j*.01,y+.093,z+.246,j%3?.003:.006,.024,.004,iron,paint);
    }
  }
  fruit(f,x,y+.102,z,variety);
}
