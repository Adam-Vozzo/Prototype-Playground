import { type Kit, both, metal, tyre, charcoal, grey, zinc, rubber } from '../stations/stock.ts';
import { fastening, oily, pin } from './personal.ts';
import { dash, label, pressure, rackTag } from './paper.ts';

type Point=[number,number,number];
const red=0xa63323,alloy=0xb9bcb7,brass=0xba8141,dark=0x25373a;

// A drop-forged combination wrench, ring hung on a steel dowel.
// The open end has flats on the inside, radiused cheeks outside.
export function spanner(f:Kit,length:number){
  const r=length*.084,z=.094;
  const t=.0035+.085*r;
  f.pipe([[0,.51*r,.06],[0,.51*r,z+.016]],.004,grey,metal,1,6);
  f.ring(0,0,z-t,r,z+t,r,grey,oily,1,16);
  f.ring(0,0,z+t,r,z+t+.001,.83*r,alloy,oily,1,16);
  f.ring(0,0,z+t+.001,.83*r,z+t+.001,.62*r,zinc,metal,1,12);
  f.ring(0,0,z+t+.001,.62*r,z-t,.62*r,grey,metal,1,12);
  f.ring(0,0,z-t,.62*r,z-t,r,zinc,oily,1,16);
  const neck=-length+1.88*r;
  f.block(0,(neck-.876*r)*.5,z,.917*r,-neck-.876*r,1.66*t,alloy,oily);
  f.block(0,(neck-.876*r)*.5,z+.864*t,.492*r,-neck-2*r,t*.17,grey,metal);
  const side=[[.35,.91],[.722,.455],[.871,.846],[.866,1.304],[.731,1.775],[.599,1.81]];
  for(const a of both){
    const p=(x:number,y:number,h:number):Point=>[a*x*r,neck-y*r,z+t*h];
    const outside=[[.439,-.133],[.882,.113],[1.201,.723],[1.22,1.193],[.971,1.749],[.743,1.924]];
    for(let i=0;i<5;i++){
      const [x,y]=outside[i],[X,Y]=outside[i+1];
      const [m,v]=side[i],[M,V]=side[i+1];
      for(const h of both)f.quad(p(x,y,h),p(X,Y,h),p(M,V,h),p(m,v,h),alloy,oily);
      f.quad(p(x,y,1),p(X,Y,1),p(X,Y,-1),p(x,y,-1),grey,metal);
      f.quad(p(m,v,1),p(M,V,1),p(M,V,-1),p(m,v,-1),zinc,metal);
    }
    f.quad(p(.743,1.924,1),p(.599,1.81,1),p(.599,1.81,-1),p(.743,1.924,-1),zinc,metal);
  }
  f.block(0,neck-.351*r,z,.881*r,.927*r,1.77*t,zinc,oily);
}

// Swivel base, cast jaws and a slide running right through the body.
// The lower stop on the tommy bar clears the tray with the vice clamped.
export function vice(f:Kit){
  f.slab(-.011,.012,0,.296,.024,.183,.031,red);
  f.pipe([[-.018,.023,0],[-.018,.043,0]],.088,zinc,oily,1,18);
  f.pipe([[-.018,.043,0],[-.018,.068,0]],.082,red,1,1,18);
  for(const x of [-.119,.095])for(const z of [-.061,.061]){
    f.pipe([[x,.024,z],[x,.027,z]],.016,grey,metal,1,10);
    f.pipe([[x,.027,z],[x,.037,z]],.011,alloy,oily,1,6);
  }
  f.pipe([[-.166,.091,0],[.19,.091,0]],.038,zinc,oily,1,14);
  f.pipe([[-.137,.092,0],[-.03,.092,0]],.063,red,1,1,16);
  for(const a of both){
    f.slab(a*.082,.119,0,.076,.098,.112,.019,red);
    f.slab(a*.061,.162,0,.069,.054,.149,.014,red);
    f.block(a*.036,.187,0,.016,.039,.153,grey,metal);
    f.block(a*.029,.198,0,.006,.021,.155,alloy,oily);
    f.ring(a*.074,.123,.051,.024,.059,.019,red,1);
    f.ring(a*.074,.123,.059,.019,.06,0,red,1);
    fastening(f,a*.074,.123,.06);
  }
  f.block(-.119,.151,0,.073,.019,.112,zinc,metal);
  f.panel(-.075,.163,.076,.065,.019,.002,dash);
  for(let i=0;i<7;i++)f.pipe([[-.037+i*.011,.092,0],[-.033+i*.011,.092,0]],.0395,grey,metal,1,14);
  f.pipe([[.153,.091,0],[.186,.091,0]],.042,red,1,1,12);
  f.pipe([[.187,.091,0],[.225,.091,0]],.03,alloy,oily,1,12);
  f.pipe([[.207,.013,-.035],[.207,.221,.061]],.008,alloy,oily,1,10);
  for(const [y,z] of [[.016,-.034],[.219,.06]])
    f.pipe([[.207,y-.006,z-.003],[.207,y+.006,z+.003]],.013,zinc,metal,1,8);
}

export function magnet(f:Kit){
  // Extensions clipped to the narrow magnetic rail below the work order.
  for(let i=0;i<3;i++){
    const x=-.76+.46*i;
    const y=1.382;
    f.pipe([[x-.164,y,.082],[x+.164,y,.082]],.008,alloy,oily,1,10);
    f.pipe([[x-.174,y,.082],[x-.13,y,.082]],.017,zinc,oily,1,10);
    f.block(x+.153,y,.082,.034,.015,.015,zinc,oily);
    for(const a of both)f.block(x+.098*a,y,.072,.011,.025,.019,charcoal,tyre);
  }
}

// A mounted tyre has an open-ended alloy drum, rolled lip and pressed
// webs. The sidewall rubber overlaps the rim flange, including at the back.
function wheel(f:Kit,rim:boolean){
  const profile=[[.2,.067],[.286,.067],[.316,.079],[.33,.108],[.33,.249],[.317,.271],[.292,.285],[.198,.286],[.198,.067]];
  for(let j=1;j<profile.length;j++){
    const [r,z]=profile[j-1],[R,Z]=profile[j];
    f.ring(0,0,z,r,Z,R,j===7?0x252a2a:rubber,15,1,32);
  }
  for(const r of [.219,.284])f.ring(0,0,.2857,r,.288,r-.004,0x323431,tyre,1,32);
  if(!rim)return;
  f.ring(0,0,.073,.196,.276,.199,grey,metal,1,30);
  f.ring(0,0,.276,.201,.29,.199,alloy,metal,1,30);
  f.ring(0,0,.29,.199,.293,.188,zinc,oily,1,30);
  f.ring(0,0,.293,.188,.26,.177,alloy,metal,1,30);
  f.ring(0,0,.157,.178,.158,0,dark,oily,1,30);
  f.ring(0,0,.163,.071,.252,.068,zinc,metal,1,20);
  f.ring(0,0,.252,.068,.264,.028,alloy,metal,1,20);
  f.ring(0,0,.264,.028,.275,.024,zinc,oily,1,16);
  f.ring(0,0,.275,.024,.276,0,dark,metal,1,16);
  for(let i=0;i<5;i++){
    const a=i*Math.PI*.4+.22,x=Math.sin(a),y=Math.cos(a);
    const p=(r:number,u:number,z:number):Point=>[r*x+y*u,r*y-x*u,z];
    for(const k of both){
      f.quad(p(.048,0,.263),p(.054,k*.027,.252),p(.17,k*.016,.274),p(.188,0,.28),alloy,metal);
      f.quad(p(.054,k*.027,.252),p(.054,k*.025,.206),p(.185,k*.018,.212),p(.17,k*.016,.274),grey,oily);
    }
    const [u,v]=p(.045,.027,.262);
    f.ring(u,v,.257,.012,.266,.009,charcoal,metal,1,8);
    f.ring(u,v,.266,.009,.27,.007,zinc,oily,1,6);
    f.ring(u,v,.27,.007,.27,0,alloy,metal,1,6);
  }
  f.pipe([[.13,.133,.253],[.118,.124,.281]],.006,charcoal,tyre,1,6);
}

export function rackDetails(f:Kit){
  f.panel(.02,2.094,.257,.632,.108,.014,pressure,0,dark);
  for(let j=0;j<2;j++){
    const y=.292+.812*j;
    for(let i=0;i<4;i++){
      const x=(i-1.5)*.756;
      const pipe=j===1&&i===2,rim=i===1||i===3&&j===1;
      f.panel(x,y,.298,.162,.047,.011,rackTag(pipe?2:rim?1:0),0,grey,true);
      if(pipe)continue;
      f.set(x,y+.369,0,0,()=>wheel(f,rim));
      for(const a of both)f.slab(x+a*.162,y+.052,.232,.065,.025,.126,.009,grey,metal);
    }
  }
  // Vertical pipes are seated in the vacant slot, restrained by a strap.
  for(let i=0;i<3;i++){
    const x=.216+.137*i;
    f.pipe([[x,1.1435,.127],[x,1.541+.131*i,.127]],.048,grey,oily,1,12);
    f.pipe([[x,1.516+.131*i,.127],[x,1.557+.131*i,.127]],.056,zinc,metal,1,12);
    f.pipe([[x,1.557+.131*i,.127],[x,1.558+.131*i,.127]],.041,rubber,tyre,1,12);
  }
  f.block(.358,1.437,.184,.455,.042,.013,0xc08738);
  for(const x of [.137,.579])f.block(x,1.437,.093,.024,.042,.189,grey,metal);
}

export function reelDetails(f:Kit){
  for(const [z,r,Z,R,colour] of [[.28,.372,.289,.355,red],[.289,.355,.281,.35,brass],
    [.281,.234,.291,.217,red],[.291,.217,.284,.21,brass],[.288,.107,.299,.091,zinc]])
    f.ring(0,1.748,z,r,Z,R,colour,metal,1,32);
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3+.143;
    const x=Math.cos(a),y=Math.sin(a);
    fastening(f,x*.165,1.748+y*.165,.285,.012);
    pin(f,x*.287,1.748+y*.287,.283,a,()=>{
      f.slab(0,0,0,.093,.019,.013,.005,red);
    });
  }
  pin(f,-.187,1.997,.282,.69,()=>f.panel(0,0,0,.147,.046,.003,dash));
  f.panel(1.035,1.207,.092,.169,.072,.008,label(1));
  for(const a of both)for(const b of both)fastening(f,-1.057+.201*a,1.822+.209*b,.135,.008);
  for(let j=0;j<3;j++)f.pipe([[1.111+.02*j,1.486,.181],[1.12+.02*j,1.486,.181]],.081,grey,metal,1,12);
  for(const y of [1.21,1.263,1.313])f.pipe([[1.017,y,.175],[1.016,y+.014,.176]],.058,grey,tyre,1,10);
}
