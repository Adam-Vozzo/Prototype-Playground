import {randomStream} from '../../route.ts';
import {seaLevel} from '../view.ts';
import {Yard,sides,iron,nickel,steel,stone,lit} from '../waysides/joinery.ts';

// Cropped faces of the stone armour on the two islands. Pick the toe off
// the finished triangles, so the blocks remain embedded even on the curves.
export function rockArmour(rows:number,width:number,positions:number[],tint:number[],indices:number[]){
  const roll=randomStream(76514);
  function boulder(x:number,y:number,z:number,size:number){
    const origin=positions.length/3;
    const phase=roll()*Math.PI,grey=.64+.72*roll(),h=size*(.73+.52*roll());
    for(let j=0;j<5;j++){
      const a=phase+j*1.25664+roll()*.42;
      const r=size*(.72+.52*roll()),x1=Math.sin(a)*r,z1=Math.cos(a)*r;
      const neck=.52+.33*roll();
      const light=h*(.65+.4*roll())+.08*x1;
      positions.push(x+x1,y-size*1.37,z+z1,x+x1*neck,y+light,z+z1*neck);
      tint.push(0,.27,1,0,grey*(.86+.27*roll()),1);
      const p=origin+j*2,q=origin+(j+1)%5*2;
      indices.push(p,q,q+1,p,q+1,p+1);
      if(j>0&&j<4)indices.push(origin+1,p+1,q+1);
    }
  }
  for(let j=1;j<rows;j++){
    const start=j*(width+4);
    for(const right of sides){
      let p=start+Math.floor(width/2)+right*5;
      const last=start+(right===1?width-1:0);
      const level=seaLevel+.06+roll()*.6;
      while(p!==last&&positions[3*p+1]>level)p+=right;
      const a=p*3,b=a-right*3;
      if(positions[a+1]>level||positions[b+1]<=level)continue;
      const t=(level-positions[a+1])/(positions[b+1]-positions[a+1]);
      const x=positions[a]+(positions[b]-positions[a])*t;
      const z=positions[a+2]+(positions[b+2]-positions[a+2])*t;
      const size=1.55+1.44*roll();
      boulder(x,level-.34,z,size);
      if(roll()<.68)boulder(x+size*(roll()*2-1),level-.31,z+size*(roll()*2-1),size*.71);
    }
  }
}

// Access from the ventilation plant to both tower doors. Low sodium lamps
// rake the slab. Ocean-facing grilles, switchboard and cage stairs establish
// its scale from the other decks without another light or draw call.
export function pumpHouse(f:Yard,cap:number){
  f.set(0,cap,-11,0,()=>{
    const pale=0x878583,marine=0x356b76;
    f.block(0,-.411,0,25.91,2.164,17.98,0x5a5a52,stone);
    f.block(0,.667,0,26.26,.438,18.17,pale,stone);
    f.block(0,2.792,-4.84,13.632,4.016,6.71,0x939486,stone);
    f.block(0,4.917,-4.84,14.45,.343,7.514,0x55645c,steel);
    f.block(0,4.316,-1.487,13.632,.31,.134,marine,steel);
    for(const side of sides){
      f.block(3.15*side,2.21,-1.352,3.62,2.814,.293,iron,steel);
      f.block(3.15*side,2.08,-1.165,3.37,2.37,.134,marine,steel);
      f.block(3.15*side,3.667,-.963,1.49,.091,.329,0xffb154,lit);
      f.block(3.15*side,3.815,-1.051,1.86,.215,1.092,iron,steel);
      f.block(9*side,1.674,3.835,1.164,1.898,.182,0x2e3c40,steel);
      for(const h of [1.422,1.955]){
        f.block(0,h,8.868,26,.058,.061,nickel);
        f.block(12.915*side,h,0,.061,.058,17.82,nickel);
      }
      for(let j=0;j<=10;j++)f.pin(12.91*side,8.868-j*1.775,.84,1.968,.056,iron,steel,4);
      if(f.fine){
        for(let j=0;j<12;j++)f.block(side*3.15,1.137+j*.184,-1.075,3.37,.042,.067,iron,steel);
        for(let j=0;j<11;j++)f.block(side*9,2.61+j*.394,3.09,3.75,.033,.079,nickel,steel);
      }
    }
    for(let j=-7;j<=7;j++)f.pin(1.632*j,8.868,.81,1.988,.056,iron,steel,4);
    for(let j=-1;j<=1;j++){
      f.block(3*j,5.643,-4.792,2.132,1.583,3.162,0x5c6260,steel);
      f.block(3*j,5.664,-3.182,1.92,1.202,.12,iron,steel);
      f.block(3*j,6.453,-4.792,2.367,.095,3.395,nickel,steel);
    }
    for(const x of [-.33,.33])f.pin(x,-1.137,.81,6.119,.047,nickel,steel,5);
    for(let j=0;j<17;j++)f.block(0,1.139+j*.282,-1.137,.703,.049,.063,nickel,steel);
    f.block(0,2.911,-1.046,1.179,1.214,.136,0x625852,steel);
  });
}
