import { type Kit, both, metal, tyre, rubber, zinc, grey, cream, charcoal } from '../stations/stock.ts';
import { drink, fabric, fastening, kraft, oily, pin, slip } from './personal.ts';
import { graph, label, receipt, stockNo, ticket } from './paper.ts';
import type { Shop } from './profiles.ts';

type Point=[number,number,number];
const alloy=0xc4c5bf,red=0x9f2920,blue=0x245060,brass=0xaf763e,bench=.998;

// The front compressor housing sits on two hardwood blocks. A hot-side
// casting, V-band, snail, intake lip and wheel share the horizontal shaft.
// Tangential outlet faces the passenger end of the bench, clear of the rag.
function compressor(f:Kit){
  const cast=0x9ca8a7,oxide=0x80533d;
  for(const a of both){
    f.slab(a*.043,-.127,.17,.054,.03,.196,.006,0x926748,kraft);
    f.block(a*.043,-.109,.172,.046,.008,.167,charcoal,tyre);
  }
  for(const [z,r,Z,R,col] of [
    [.045,.081,.064,.105,oxide],[.064,.105,.123,.11,oxide],[.123,.11,.135,.074,oxide],
    [.135,.074,.153,.069,charcoal],[.153,.069,.194,.113,zinc],[.194,.113,.219,.105,cast],
    [.219,.105,.251,.084,cast],[.251,.084,.245,.062,cast],[.245,.062,.281,.058,alloy],
    [.281,.058,.287,.063,zinc],[.287,.063,.296,.063,alloy],[.296,.063,.296,.052,alloy],
    [.296,.052,.252,.05,grey],[.252,.05,.25,0,charcoal],
  ])f.ring(0,0,z,r,Z,R,col,metal,1,32);
  f.ring(0,0,.16,.09,.171,.093,alloy,oily,1,28);
  f.ring(0,0,.171,.093,.173,.089,zinc,metal,1,28);
  for(let i=0;i<11;i++){
    const angle=i*Math.PI*2/11;
    const blade=(a:number,r:number,z:number):Point=>[r*Math.cos(angle+a),r*Math.sin(angle+a),z];
    f.quad(blade(0,.009,.279),blade(.41,.048,.266),blade(.68,.049,.252),blade(.26,.011,.266),alloy,oily);
    f.quad(blade(.41,.048,.266),blade(0,.009,.279),blade(-.1,.012,.276),blade(.34,.046,.264),zinc,metal);
  }
  f.ring(0,0,.256,.016,.282,.009,alloy,oily,1,14);
  f.ring(0,0,.282,.009,.29,.008,grey,metal,1,6);
  f.ring(0,0,.29,.008,.291,0,alloy,metal,1,6);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4+.11;
    fastening(f,.092*Math.cos(a),.092*Math.sin(a),.238,.005);
  }
  f.pipe([[-.068,.058,.198],[-.021,.093,.202],[.043,.106,.206],[.13,.107,.206]],.034,cast,metal,9,16);
  f.set(.127,.107,.206,1.391,()=>{
    f.ring(0,0,-.009,.036,.034,.035,zinc,metal,1,20);
    f.ring(0,0,.034,.037,.042,.037,alloy,oily,1,20);
    f.ring(0,0,.042,.037,.042,.03,alloy,metal,1,20);
    f.ring(0,0,.042,.03,.017,.029,grey,metal,1,20);
    f.ring(0,0,.017,.029,.016,0,rubber,tyre,1,20);
  });
  f.pipe([[-.049,.089,.088],[-.08,.155,.088],[-.138,.157,.084],[-.167,.021,.12],
    [-.176,-.03,.178],[-.112,-.047,.196]],.006,brass,oily,13,6);
  f.pipe([[-.116,-.047,.196],[-.085,-.047,.195]],.012,brass,oily,1,6);
}

function sockets(f:Kit){
  f.slab(-.509,1.008,.155,.594,.02,.123,.009,red);
  f.block(-.509,1.018,.155,.566,.006,.076,rubber,tyre);
  for(let i=0;i<10;i++){
    const x=i*.056-.764,h=1.065+.005*i,r=.012+i*.00135;
    f.pipe([[x,1.02,.155],[x,1.047,.155]],.007,grey,metal,1,6);
    if(i===5)continue;
    f.pipe([[x,1.021,.155],[x,h,.155]],r,alloy,oily,1,12);
    f.pipe([[x,1.032,.155],[x,1.039,.155]],r+.0008,i%3?blue:red,1,1,12);
    f.pipe([[x,h,.155],[x,h+.001,.155]],r*.695,rubber,tyre,1,6);
  }
  // The empty drive stud lines up with the socket off its rail.
  f.set(-.447,1.017,.245,.19,()=>{
    f.ring(0,0,-.031,.019,.032,.019,alloy,oily,1,14);
    f.ring(0,0,.032,.019,.032,.012,zinc,metal,1,14);
    f.ring(0,0,.032,.012,.022,.012,grey,metal,1,6);
    f.ring(0,0,.022,.012,.021,0,rubber,tyre,1,6);
    f.ring(0,0,-.031,.019,-.031,0,zinc,metal);
  });
}

function order(f:Kit){
  // Carbon copy and a folded pressure trace pinned to the same tool board.
  pin(f,-.105,1.907,.042,-.021,()=>{
    f.block(0,-.174,.006,.265,.388,.011,0x624434,kraft);
    f.panel(.004,-.18,.015,.243,.343,.004,ticket,0,0x9aaba5,true);
    f.panel(-.003,-.168,.018,.237,.332,.002,ticket,0,cream,true);
    f.block(0,-.007,.021,.117,.035,.01,zinc,metal);
    f.block(0,-.02,.027,.13,.009,.007,steel,metal);
    f.pipe([[-.023,.001,.026],[-.021,.021,.025],[.021,.021,.025],[.023,.001,.026]],.003,alloy,metal,5,6);
    for(const a of both)fastening(f,a*.043,-.004,.026,.0036);
    f.pipe([[.119,-.072,.027],[.119,-.207,.027]],.0055,0x284278,1,1,8);
    f.pipe([[.119,-.06,.027],[.119,-.096,.027]],.0065,zinc,metal,1,8);
  });
  slip(f,.162,1.861,.0435,.199,.277,graph,-.058);
  slip(f,.108,1.528,.044,.137,.07,receipt,.052);
}

const steel=0x707e7c;

function cutters(f:Kit,x:number,y:number,colour:number){
  f.set(x,y,.094,0,()=>{
    for(const a of both){
      f.pipe([[.015*a,.061,-.052],[.015*a,.061,.022]],.004,zinc,oily,1,6);
      f.pipe([[.009*a,.085,0],[.017*a,.046,0],[.013*a,.019,0],[-.021*a,-.036,0]],.01,zinc,oily,5,6);
      f.pipe([[-.019*a,-.027,0],[-.03*a,-.073,.003],[-.034*a,-.153,.009]],.012,colour,1,5,8);
    }
    f.ring(0,0,-.012,.022,.012,.022,grey,metal);
    f.ring(0,0,.012,.022,.013,0,zinc,metal);
    fastening(f,0,0,.014,.007);
  });
}

// Each open bin has a folded rim and a low front to reach the fittings.
export function bin(f:Kit,x:number,y:number,i:number){
  f.set(x,y,0,0,()=>{
    const colour=[0xb67a27,blue,red][i%3];
    f.block(0,.011,.152,.248,.022,.223,colour);
    f.block(0,.081,.049,.242,.147,.013,colour);
    for(const a of both){
      f.block(a*.119,.064,.155,.012,.109,.221,colour);
      f.block(a*.119,.117,.11,.014,.076,.132,colour);
      f.block(a*.119,.156,.11,.019,.008,.153,colour);
    }
    f.block(0,.049,.259,.243,.086,.014,colour);
    f.block(0,.094,.261,.256,.009,.021,colour);
    f.panel(0,.05,.27,.107,.055,.005,label(i%3),0,zinc,true);
    for(let j=0;j<5;j++){
      const cx=-.082+.039*j,cy=.066+j%3*.018,cz=.117+j%2*.052;
      f.set(cx,cy,cz,(j-2)*.34,()=>{
        f.ring(0,0,-.054,.019,.043,.019,steel,oily,1,6);
        f.ring(0,0,.043,.019,.044,.01,zinc,oily,1,6);
        f.ring(0,0,.044,.01,.033,0,charcoal,tyre,1,6);
        f.pipe([[0,-cy+.021,0],[0,-.009,0]],.012,steel,oily,1,6);
      });
    }
  });
}

export function crate(f:Kit,x:number,y:number,w:number,h:number,variant:number){
  f.set(x,y,0,0,()=>{
    const board=variant%2?0xb78f63:0x998064;
    f.block(0,h/2,.148,w,h,.224,board,kraft);
    f.block(0,h-.007,.15,w+.006,.034,.235,board,kraft);
    f.block(w*.21,h/2,.269,.051,h+.016,.004,0xc4a978,kraft);
    f.block(w*.21,h+.011,.152,.051,.003,.235,0xc4a978,kraft);
    f.panel(-w*.181,h*.53,.264,.116,.058,.005,stockNo(variant%6),0,cream,true);
    if(variant%3===0)f.panel(-w*.131,h*.26,.264,.094,.036,.004,receipt,0,cream,true);
  });
}

export function tools(f:Kit){
  f.set(.064,bench+.142,0,0,()=>compressor(f));
  sockets(f);
  order(f);
  cutters(f,-.491,1.734,red);
  cutters(f,-.357,1.754,0xe7a332);
  drink(f,.831,bench,.214);
  f.block(-.268,1.382,.052,1.574,.029,.031,grey,metal);
  for(const x of [-.987,-.653,-.29,.027,.447])fastening(f,x,1.382,.068,.0062);
  f.block(0,.218,.145,2.01,.047,.288,blue);
  f.block(0,.517,.143,2.007,.038,.283,zinc,metal);
  for(const i of [-1,1])f.block(.954*i,.451,.162,.04,.816,.247,blue);
  for(let i=0;i<4;i++)crate(f,-.693+i*.44,.242,.41,.195,i);
  for(let i=0;i<3;i++)bin(f,-.754+i*.267,.536,i);
  crate(f,.464,.536,.535,.221,4);
}

export function rag(f:Shop){
  const point=(i:number,j:number):Point=>{
    const a=i/22,b=j/14;
    const fold=Math.sin(18.7*a-1.1*b)+.34*Math.sin(31*a+2.3*b)+.29*Math.sin(48.6*a-6.67*b);
    const edge=.011*Math.sin(10.4*a+1.24)+.005*Math.sin(21.7*a);
    const along=.277*a-.041*b+.005*Math.sin(12*b+a);
    if(j<5)return [along,1.005+.0038*fold,.126+j*.041+edge*.45];
    if(j===5)return [along,1.001+.0036*fold,.3+.003*fold];
    const drop=(j-5)/9;
    return [along,.993-drop*(.239+edge),.309+(.005+.004*drop)*fold];
  };
  f.grid(22,14,(i,j)=>{
    const col=j===11||j===13?0x793a2c:j===12?0xb5a28a:0xab9b7f;
    f.quad(point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),col,fabric);
  });
}
