import { type Kit, both, metal, tyre, rubber, zinc, grey, cream, charcoal } from '../stations/stock.ts';
import { colours } from '../../on-foot/calls.ts';
import type { Shop } from './profiles.ts';
import { bin, crate } from './bench.ts';
import { drink, fastening, kraft, oily, pin, slip } from './personal.ts';
import { decal, graph, mixer, parts, receipt, spray, sticker, stockNo, ticket, tone } from './paper.ts';

const paint=0x234450,aluminium=0xb7b7a9,brass=0xb38145,cardboard=0xb08a5e;
export const clearCoat=19;
export const chartLight={height:1.468,depth:.269,span:2.294};

export function shelves(f:Shop){
  for(const a of both)f.block(1.71*a,1.239,.124,.067,2.478,.246,grey,metal);
  for(const h of [.208,.864,1.52,2.176]){
    f.block(0,h,.14,3.554,.054,.282,zinc,metal);
    f.block(0,h,.285,3.549,.061,.026,paint);
    for(const a of both)f.block(1.668*a,h-.052,.117,.039,.086,.216,grey,metal);
  }
  f.panel(0,2.329,.216,3.451,.38,.207,mixer,0,paint);
  // Enamelled steel easel backs the eight curved spray-out cards.
  f.block(0,1.26,.06,2.27,.379,.051,0x546464);
  f.block(0,1.442,.112,2.263,.041,.064,charcoal);
  for(let i=0;i<8;i++){
    const x=(i-3.5)*.266;
    f.block(x,1.249,.111,.212,.342,.037,0x223139);
    f.panel(x,1.135,.132,.173,.037,.003,tone(i),0,cream,true);
    f.ring(x,1.404,.126,.011,.166,.009,zinc,oily,1,8);
    f.ring(x,1.404,.166,.009,.167,0,zinc,oily,1,8);
    // The folded lip and shallow double curve show the paint under a
    // moving strip reflection. The rack uses the same palette as the desk.
    const station=(u:number,t:number):[number,number,number]=>{
      const width=.093-.013*t*t*t*t;
      return [x+width*u,1.284+t*.106,.13+(.046-.017*t*t)*(1.-u*u)];
    };
    f.grid(8,4,(a,b)=>{
      const p=(i:number,j:number)=>station((a+i)/4-1,(b+j)/2-1);
      f.quad(p(0,0),p(1,0),p(1,1),p(0,1),colours[i][1],clearCoat);
    });
    for(const k of both)for(let j=-4;j<4;j++){
      const a=station(j/4,k),b=station((j+1)/4,k);
      f.quad(a,b,[b[0],b[1],.129],[a[0],a[1],.129],colours[i][1],clearCoat);
    }
  }
  crate(f,-1.179,.235,.819,.481,1);
  crate(f,-.225,.235,.994,.309,4);
  crate(f,.983,.235,.944,.423,2);
  crate(f,-.311,.556,.605,.169,3);
  // Dusty cartons at the back of the top shelf leave the strip clear.
  for(let j=0;j<4;j++)crate(f,-1.406+.367*j,1.547,.329,.217+(j%3)*.051,j);
  crate(f,-.672,1.878,.318,.115,5);
  f.block(.174,.948,.114,1.847,.104,.149,charcoal);
  f.block(.174,1.014,.114,1.885,.041,.154,grey,metal);
}

function aerosol(f:Kit,x:number,top:number,colour:number,a:number){
  f.set(x,top,.176,a,()=>{
    f.wrap(0,.012,0,.046,.163,spray);
    for(const y of [.006,.177])f.pipe([[0,y-.006,0],[0,y+.006,0]],.045,zinc,metal,1,12);
    f.pipe([[0,.181,0],[0,.229,0]],.042,colour,1,1,12);
    f.pipe([[0,.226,0],[0,.231,0]],.037,colour,1,1,12);
  });
}

function paintTin(f:Kit,x:number,y:number,z:number,r:number,h:number,colour:number,i:number){
  f.set(x,y,z,.07*(i%3-1),()=>{
    f.pipe([[0,.004,0],[0,h,0]],r,colour,1,1,16);
    for(const t of [.004,h])f.pipe([[0,t-.004,0],[0,t+.004,0]],r+.003,aluminium,metal,1,16);
    f.pipe([[0,h+.003,0],[0,h+.006,0]],r-.011,zinc,metal,1,16);
    f.panel(0,h*.56,r+.002,r*1.18,r*.37,.016,tone(i),0,cream,true);
    for(const a of both)f.ring(a*(r-.012),h*.714,r*.459,.007,r*.502,0,zinc,oily,1,8);
    const line:[number,number,number][]=[];
    for(let i=0;i<=12;i++){
      const a=Math.PI*i/12;
      line.push([Math.cos(a)*(r-.009),h*.714-Math.sin(a)*r*.84,r*.46+Math.sin(a)*r*.65]);
    }
    f.pipe(line,.0022,aluminium,oily,12,6);
  });
}

export function colourStation(f:Kit){
  for(let i=0;i<5;i++)paintTin(f,.309+i*.278,1.547,.148,.114,.24+i%2*.028,colours[i][1],i);
  paintTin(f,.355,1.793,.127,.067,.116,colours[7][1],7);
  paintTin(f,1.413,1.793,.152,.088,.145,colours[5][1],5);
  for(const a of both)for(let i=0;i<4;i++)aerosol(f,a*(1.209+.112*i),.891,colours[(a===1?4:0)+i][1],i*.351-.496);
  for(const a of both){
    for(const h of [.208,.864,1.52,2.176])fastening(f,a*1.707,h,.299,.009);
    for(let i=0;i<10;i++)f.block(a*1.71,.316+.206*i,.248,.017,.041,.005,rubber,tyre);
  }
  for(let i=0;i<4;i++)f.panel(-1.406+.367*i,1.52,.301,.096,.038,.003,stockNo(i),0,cream,true);
  for(let i=0;i<5;i++)f.panel(.309+.278*i,1.52,.301,.126,.031,.003,tone(i),0,cream,true);
  // A marked mixing ratio card and two used paint sticks left on the shelf.
  slip(f,1.326,1.475,.027,.239,.128,receipt,-.08);
  for(const a of both)f.set(-.376,.903+a*.007,.238,a*.107,()=>{
    f.block(0,0,0,.327,.007,.023,cardboard,kraft);
    f.block(.108,.004,0,.109,.002,.023,a>0?paint:0xbd4723,clearCoat);
  });
}

export function partsWall(f:Kit){
  f.block(0,.969,.15,3.019,.025,.285,0x846749,kraft);
  f.block(0,.985,.151,3.033,.011,.299,aluminium,oily);
  f.block(0,1.256,.031,2.922,.534,.052,0x425c60,5);
  f.panel(0,1.432,.069,.557,.132,.023,parts,0,paint);
  f.block(-.885,1.261,.14,.987,.026,.251,paint);
  for(const a of both)f.block(-.886+a*.451,1.157,.073,.036,.213,.097,grey,metal);
  for(let i=0;i<3;i++){
    crate(f,-1.168+i*.298,.991,.262,.188,i+1);
    bin(f,-1.164+i*.297,1.274,i);
  }
  // A loose compressor coupler, metal clamps and the shop's pressure chart.
  slip(f,.443,1.484,.06,.181,.253,graph,.025);
  slip(f,.673,1.491,.06,.192,.264,ticket,-.062);
  pin(f,1.065,1.423,.059,.094,()=>f.panel(0,0,0,.323,.105,.003,decal));
  f.panel(-.821,1.261,.27,.152,.03,.008,sticker);
  drink(f,1.276,.991,.172);
}

export function fittingsTray(f:Kit){
  f.slab(.284,1.005,.17,1.337,.029,.227,.017,0x841e19);
  f.block(.284,1.019,.17,1.305,.007,.201,charcoal,tyre);
  // A cast plenum and a crimped hose with rolled metal bands.
  f.set(-.177,1.113,.163,0,()=>{
    f.ring(0,0,-.081,.09,.088,.09,zinc,metal,1,24);
    f.ring(0,0,.087,.094,.099,.094,aluminium,oily,1,24);
    f.ring(0,0,.099,.094,.099,.076,aluminium,metal,1,24);
    f.ring(0,0,.099,.076,-.081,.076,grey,metal,1,24);
    f.ring(0,0,-.081,.076,-.081,.09,zinc,metal,1,24);
    f.ring(0,0,-.072,.076,-.068,0,charcoal,tyre,1,24);
    f.pipe([[-.074,.005,0],[.074,.005,0]],.008,brass,oily,1,8);
    for(const a of both)for(const b of both)fastening(f,a*.06,b*.06,.099,.0054);
  });
  f.pipe([[.047,1.079,.162],[.203,1.082,.162],[.321,1.187,.147],[.43,1.187,.147]],.057,0x26353a,tyre,12,14);
  for(const [x,y,z] of [[.062,1.079,.162],[.108,1.079,.162],[.374,1.187,.147],[.409,1.187,.147]]){
    f.pipe([[x-.008,y,z],[x+.008,y,z]],.06,aluminium,metal,1,14);
    f.block(x,y+.06,z,.024,.015,.042,grey,metal);
  }
  f.block(.701,1.036,.168,.311,.027,.072,grey,metal);
  for(let i=0;i<6;i++){
    const x=.577+i*.049;
    f.pipe([[x,1.049,.168],[x,1.064,.168]],.014,aluminium,oily,1,6);
    f.pipe([[x,1.064,.168],[x,1.104,.168]],.008,cream,1,1,10);
    f.pipe([[x,1.104,.168],[x,1.115,.168]],.004,aluminium,oily,1,8);
    for(let j=0;j<3;j++)f.pipe([[x,1.078+.007*j,.168],[x,1.081+.007*j,.168]],.009,cream,1,1,10);
  }
}
