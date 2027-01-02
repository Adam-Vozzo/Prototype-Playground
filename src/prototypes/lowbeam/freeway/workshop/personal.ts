import { type Kit, both, metal, tyre, rubber, zinc, grey, cream, charcoal, glow } from '../stations/stock.ts';
import type { Print } from '../stations/print.ts';
import { calendar, coffee, dash, ferry, keyName, keySign, receipt, sticker, tag, ticket } from './paper.ts';

const brass=0xc69849, steel=0xb8bcb9, panel=0x395662, paint=0x165454;
export const oily=7, fabric=13, kraft=14, pilot=16;
export const keyLight={y:1.66,depth:.235,span:.524};

// Tilt in the plane of the board, about the actual pin or piece of tape.
export function pin(f:Kit,x:number,y:number,z:number,angle:number,part:()=>void){
  const start=f.xyz.length;
  part();
  const c=Math.cos(angle),s=Math.sin(angle);
  for(let i=start;i<f.xyz.length;i+=3){
    const a=f.xyz[i],b=f.xyz[i+1];
    f.xyz[i]=x+a*c-b*s;f.xyz[i+1]=y+a*s+b*c;f.xyz[i+2]+=z;
  }
}

export function slip(f:Kit,x:number,y:number,z:number,w:number,h:number,face:Print,angle:number){
  pin(f,x,y,z,angle,()=>{
    f.panel(0,-h*.46,0,w,h,.0016,face,0,cream,true);
    f.block(0,0,.001,.063,.022,.0017,0xc9b689,kraft);
  });
}

export function fastening(f:Kit,x:number,y:number,z:number,r=.009){
  f.ring(x,y,z,r*1.3,z+.001,r*1.3,grey,metal,1,8);
  f.ring(x,y,z+.001,r,z+.006,r*.9,zinc,oily,1,6);
  f.ring(x,y,z+.006,r*.9,z+.0064,0,steel,metal,1,6);
}

// The centre locker has its upper door removed. The key rail is fixed
// into the 120 mm back, ahead of the latch but behind the box returns.
export function keyCabinet(f:Kit){
  f.block(0,.086,.119,.613,.172,.231,charcoal,metal);
  f.block(0,1.142,.057,.653,2.01,.119,panel);
  for(const a of both){
    f.block(a*.314,1.142,.181,.025,2.01,.167,panel);
    f.block(a*.302,1.142,.265,.038,2.013,.019,zinc,metal);
  }
  f.block(0,.689,.183,.604,1.097,.175,panel,metal);
  f.block(0,.687,.273,.575,1.046,.033,paint);
  f.block(0,1.108,.292,.174,.045,.021,charcoal);
  f.block(0,1.128,.309,.188,.015,.032,zinc,metal);
  f.block(0,1.923,.125,.607,.419,.034,paint);
  f.panel(0,1.976,.146,.576,.103,.007,keySign,0,charcoal);
  f.block(0,2.135,.194,.641,.039,.153,panel);
  f.block(0,1.221,.206,.625,.041,.188,zinc,metal);
  f.block(0,1.252,.293,.623,.031,.021,paint);
  f.block(0,1.675,.187,.574,.012,.145,panel);
  const {y,depth,span}=keyLight;
  f.pipe([[-span/2,y,depth],[span/2,y,depth]],.007,0xe7c697,glow,1,8);
  // Small strip on stand-offs, so its outer lip does not eclipse the
  // three names on the sloping line of sight from the overhead lamp.
  f.block(0,1.614,.123,.558,.036,.024,grey,metal);
  for(let i=0;i<3;i++){
    const x=(i-1)*.185;
    f.block(x,1.74,.153,.174,.069,.029,0x193339);
    f.panel(x,1.738,.17,.161,.045,.004,keyName(i),0,grey,true);
    f.ring(x,1.829,.141,.014,.151,.012,charcoal,metal);
    f.ring(x,1.829,.151,.01,.154,0,0x85ffd5,pilot+i);
    f.pipe([[x,1.612,.129],[x,1.612,.215],[x,1.629,.225]],.0047,zinc,oily,3,6);
  }
  for(const a of both){
    fastening(f,a*.263,1.614,.134);
    fastening(f,a*.274,2.077,.142);
  }
}

function key(f:Kit,i:number){
  const z=.207;
  // Rolled split ring and punched opening. A separate bow overlaps the
  // bottom of the ring. The blade, shoulder and cut teeth make a 77 mm key.
  const R=.023;
  for(const [a,b,r,s] of [[-.002,.001,R,R],[.001,.002,R,R-.003],[.002,-.001,R-.003,R-.003],[-.001,-.002,R-.003,R]])
    f.ring(0,0,z+a,r,z+b,s,steel,oily,1,20);
  pin(f,-.012,-.018,z,[-.285,-.117,-.437][i],()=>{
    f.slab(0,-.047,0,.044,.077,.005,.0014,[0xdbaa34,0x4c9a92,0xe67328][i]);
    f.panel(0,-.049,.0029,.039,.065,0,tag(i),0,cream,true);
    f.ring(0,-.013,.002,.004,.0039,.002,brass,metal);
    f.pipe([[0,.005,0],[0,.005,.006],[0,-.013,.006],[0,-.013,.003]],.0013,zinc,metal,5,6);
  });
  pin(f,.009,-.019,z+.004,[.286,.405,.21][i],()=>{
    const c=i===1?0x382825:rubber;
    f.slab(0,-.018,0,.029,.031,.009,.004,c,tyre);
    f.ring(0,-.019,.0046,.01,.005,0,0x3a4443,tyre,1,12);
    f.block(0,-.019,.0054,.01,.002,.001,steel,metal);
    f.ring(0,-.004,0,.006,.005,.003,steel,oily);
    f.block(0,-.039,0,.012,.011,.003,brass,oily);
    f.block(-.001,-.058,0,.006,.042,.003,steel,oily);
    f.block(-.002,-.057,.0016,.0014,.04,.0007,grey,metal);
    for(let j=0;j<5;j++){
      const wide=(i+j)%3===0?.004:.0022;
      f.block(.002+wide*.5,-.046-j*.006,0,wide,.0047,.0027,steel,oily);
    }
  });
}

// Personal effects live inside the locker footprint, including the
// curled tape and clip. A camera can slide along them at arm's length.
export function lockerDetails(f:Kit){
  for(let i=0;i<3;i++)f.set((i-1)*.185,1.591,0,0,()=>key(f,i));
  slip(f,-.136,1.416,.123,.165,.092,receipt,-.13);
  f.set(.122,1.239,.184,-.053,()=>{
    for(let j=0;j<4;j++)f.block(0,.003+j*.005,.018,j===3?.185:.227,.004,.156,j%2?cream:0xbcd1ca,kraft);
  });
  slip(f,-.709,1.568,.285,.214,.306,calendar,-.041);
  slip(f,.712,1.557,.285,.234,.153,ferry,.085);
  slip(f,.805,1.356,.286,.124,.071,receipt,-.136);
  slip(f,1.381,1.486,.284,.239,.33,ticket,.062);
  pin(f,-1.371,1.585,.283,-.108,()=>f.panel(0,0,0,.207,.069,.002,sticker));
  pin(f,-1.343,1.499,.283,.046,()=>f.panel(0,0,0,.191,.059,.002,dash));
  for(const i of [-2,-1,1,2])f.set(i*.709,0,0,0,()=>{
    for(const y of [.369,1.048,1.882]){
      f.pipe([[.283,y-.045,.288],[.283,y+.045,.288]],.009,grey,metal,1,6);
      f.block(.288,y,.282,.052,.055,.008,zinc,metal);
    }
    f.ring(-.237,1.16,.289,.019,.303,.019,steel,oily);
    f.ring(-.237,1.16,.303,.019,.304,0,zinc,metal);
    f.block(-.237,1.16,.305,.015,.003,.002,charcoal,tyre);
    f.pipe([[-.238,1.127,.302],[-.238,1.117,.317],[-.238,1.046,.317],
      [-.238,1.033,.301]],.007,steel,metal,6,6);
  });
}

export function drink(f:Kit,x:number,y:number,z:number){
  f.set(x,y,z,-.317,()=>{
    f.wrap(0,.007,0,.0334,.105,coffee);
    for(const h of [.004,.112,.121])f.pipe([[0,h-.004,0],[0,h+.002,0]],h===.112?.032:.03,steel,oily,1,16);
    f.pipe([[0,.114,0],[0,.118,0]],.028,zinc,metal,1,16);
    f.pipe([[0,.123,.012],[0,.124,.012]],.009,rubber,tyre,1,10);
    f.pipe([[0,.123,-.008],[0,.125,-.008]],.009,steel,metal,1,10);
    f.pipe([[0,.125,-.008],[0,.1255,-.008]],.005,grey,metal,1,8);
  });
}
