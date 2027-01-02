import { type Yard, type Point, type District, sides, timber, steel, rubber,
  nickel, iron, black } from '../freeway/waysides/joinery.ts';
import { score, stud } from './furniture-stock.ts';
import { setting } from './furniture-meals.ts';

// Floor-relative working heights. The vending terrace uses an A-frame,
// whereas these shorter units have formed loops with open ends for knees.
const seat=.425,top=.735,stock=.043,leg=.54,centre=.835;
const cedar=[0xbf966d,0xac805c,0xb98d5d,0xa87b50,0xb89369,0xbf8f5e,0xc39971];
const tube=0x30393c;

function plank(f:Yard,z:number,y:number,w:number,d:number,seed:number){
  const c=cedar[seed%cedar.length],r=w/2;
  const a=z-d/2,b=z+d/2,lo=y-stock;
  // A small planed arris and darker sealed end grain follow the length of
  // the wood. Leave the 7 mm gap open down to the cross rail.
  const cut=(x:number):Point[]=>[[x,lo,a],[x,y-.005,a],[x,y,a+.005],
    [x,y,b-.005],[x,y-.005,b],[x,lo,b]];
  const left=cut(-r),right=cut(r);
  for(let j=0;j<6;j++){
    const i=(j+1)%6;
    f.quad(left[j],right[j],right[i],left[i],j===5?0x955e38:c,timber);
  }
  for(const e of [left,right]){
    f.quad(e[0],e[1],e[4],e[5],0x98623e,timber);
    f.quad(e[1],e[2],e[3],e[4],0xb47c4a,timber);
  }
  for(const k of sides){
    stud(f,k*leg,y+.0004,z,.0095,0,0x734a2e,timber,8);
    stud(f,k*leg,y+.001,z,.007,0,nickel);
  }
  // A check opens along the grain from the end. Only the most exposed
  // edges have pale scratches from a bag sliding across the bench.
  const k=seed%2?1:-1;
  if(seed%3)score(f,k*(r-.003),y+.0007,z+.027*Math.sin(seed),-k*(.057+.024*(seed%5)),.003,0x704530,timber);
  if(seed%4===0)for(let i=0;i<3;i++)score(f,-.049+.36*k+.031*i,y+.0007,z-.026+.009*i,
    .078+.013*(i+seed%5),.004,0xd5aa74,timber);
}

function frame(f:Yard,x:number){
  const underside=top-stock,support=seat-stock;
  // Both sockets are welded to a single crosshead. The opposite seats
  // are tied under the table, leaving the centre of the span open.
  f.block(x,underside-.022,0,.072,.044,.889,iron,steel);
  f.block(x,.332,0,.057,.046,.234,tube,steel);
  for(const k of sides){
    const z=k*centre;
    f.block(x,support-.022,z,.072,.044,.316,iron,steel);
    // 54 mm tube rolled round a 120 mm former, with flat shoes where
    // the bend meets the ground. The floor is 160 mm above the road.
    f.pipe([[x,.659,k*.106],[x,.157,k*.106],[x,.101,k*.119],
      [x,.061,k*.155],[x,.04,k*.212],[x,.04,k*.72],[x,.055,k*.777],
      [x,.096,k*.82],[x,.155,z],[x,.345,z]],.027,tube,steel,1,8);
    for(const t of [.256,.675]){
      f.slab(x,.011,t*k,.075,.022,.117,.012,black,rubber);
      f.block(x,.04,t*k,.061,.021,.041,0x596061,steel);
    }
    f.block(x,.33,z,.07,.021,.067,0x5e6563,steel);
    f.pipe([[x,.395,k*.106],[x*.46,.646,k*.106]],.014,0x465354,steel,1,6);
    f.disc(x,.331,z+(k>0?.038:-.026),.01,.012,0x919d9c,steel,6);
  }
}

export function picnic(f:Yard,seed:number,d:District,variant=0){
  if(!f.fine){
    // Beyond the forecourt the individual tubes are subpixel. Preserve
    // the two seat gaps, the open ends and the long dark ground rail.
    f.block(0,top-stock/2,0,1.884,stock,.938,0xba8d62,timber);
    for(const k of sides){
      const x=k*leg;
      f.block(0,seat-stock/2,k*centre,1.863,stock,.341,0xba8d62,timber);
      f.block(x,.363,0,.064,.67,.225,tube,steel);
      f.block(x,.038,0,.063,.071,1.728,tube,steel);
      for(const end of sides)f.block(x,.215,end*centre,.061,.343,.061,tube,steel);
    }
    return;
  }
  for(const k of sides){
    frame(f,k*leg);
    f.block(0,.626,.106*k,1.124,.048,.047,tube,steel);
    f.block(0,.36,k*centre,1.025,.034,.044,0x3a4243,steel);
    for(let i=-1;i<=1;i++)plank(f,k*centre+.116*i,seat,1.863,.109,seed+i+4*k+6);
  }
  for(let i=-3;i<=3;i++)plank(f,i*.135,top,1.884,.128,seed+i+3);
  // The canopy makes the parasol optional. Its flush blanking plate is
  // clamped to a bridge below the centre board.
  f.block(0,.666,0,.098,.052,.237,iron,steel);
  f.block(0,.647,0,.081,.052,.079,iron,steel);
  stud(f,0,top+.0008,0,.031,.003,0x8a8e85,steel,12);
  stud(f,0,top+.0038,0,.024,.002,0x323738,rubber,12);
  f.set(0,top,0,0,()=>setting(f,d,variant));
}
