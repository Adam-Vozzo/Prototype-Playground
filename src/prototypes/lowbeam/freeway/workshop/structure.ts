import { type Kit, both, metal, tyre, zinc, grey, charcoal, glow } from '../stations/stock.ts';
import { banner, decal, sticker } from './paper.ts';
import { fastening, pin } from './personal.ts';
import { wall } from './light.ts';
import type { Shop } from './profiles.ts';

const dark=0x19333c,oxide=0x8b4636,bearing=0x848d88;
export const sconce={x:-3.338,y:3.266,z:-4.101,span:.813};

// A tensioned textile hung in front of the centre panel. All four corner
// eyes meet actual rope ends, so the hem stays put even if the sag changes.
function cloth(f:Shop){
  const [u,v,w,h]=banner;
  const cols=38,rows=7;
  function point(i:number,j:number):[number,number,number]{
    const x=2*i/cols-1,y=j/rows;
    const slack=1-x*x;
    const ripple=Math.sin(22*x+1.9*y)+.44*Math.sin(41*x-2.6*y);
    const pull=Math.sin(7.1*x+4*y)*(1-y)*y;
    return [x*(1.903-.029*Math.sin(Math.PI*y)),2.903-.843*y-slack*(.087+.023*y),
      .059+slack*(.037+.023*ripple+.063*pull)];
  }
  f.grid(cols,rows,(i,row)=>{
    const j=rows-1-row;
    const start=f.xyz.length;
    f.panel(0,0,0,1,1,0,[u+w*i/cols,v+h*j/rows,w/cols,h/rows],0,dark,'depot');
    let k=start;
    for(const p of [point(i,j+1),point(i+1,j+1),point(i+1,j),point(i,j)]){
      f.xyz[k++]=p[0];f.xyz[k++]=p[1];f.xyz[k++]=p[2];
    }
  });
  for(const a of both){
    const x=2.055*a;
    f.pipe([[x,1.842,.049],[x,3.149,.049]],.015,bearing,metal);
    for(const y of [1.938,3.052]){
      f.block(x,y,.036,.044,.089,.078,grey,metal);
      fastening(f,x,y,.075);
    }
    for(const k of both){
      const y=k<0?2.102:2.861;
      f.ring(a*1.865,y,.06,.023,.064,.011,zinc,metal,1,12);
      f.ring(a*1.865,y,.064,.011,.064,0,charcoal,tyre);
      f.pipe([[x,y+.121*k,.057],[1.867*a,y,.072],[x,y+.056*k,.054]],.005,0x988675,tyre,4,6);
    }
  }
}

// A small guard on a wall bracket, fed from the conduit above the banner.
function wash(f:Kit){
  const {x,y,z,span}=sconce;
  f.set(x,y,wall+z,0,()=>{
    f.pipe([[0,.416,-.177],[0,.114,-.177],[0,.08,-.039]],.014,grey,metal,5,8);
    f.block(0,.191,-.243,.131,.204,.087,dark);
    f.block(0,.185,-.191,.108,.151,.021,zinc,metal);
    f.block(0,.057,-.022,span+.084,.075,.166,dark);
    f.block(0,.018,-.018,span+.063,.019,.153,zinc,metal);
    for(const a of both)f.block(a*(span*.5+.011),-.002,-.01,.025,.082,.095,bearing,metal);
    f.pipe([[-span*.5,-.014,0],[span*.5,-.014,0]],.021,0xffd2a1,glow+.19,1,10);
    for(const d of [-.325,-.122,.122,.325]){
      f.pipe([[d,.018,-.044],[d,-.044,-.037],[d,-.043,.028],[d,.014,.035]],.0034,grey,metal,6,6);
    }
  });
}

// Rolled channel flanges, splice plates and bolts are visible edge-on
// from the shutters. Leave the safety band unobstructed below 1.6 m.
function flange(f:Kit){
  for(const k of both){
    f.block(.133*k,2.987,.251,.021,2.743,.041,0x465960,metal);
    f.block(.128*k,1.718,.275,.052,.165,.012,grey,metal);
    for(const h of [1.673,1.76,4.228])fastening(f,.128*k,h,.282,.011);
    f.block(.143*k,.194,.302,.021,.29,.035,0x637376,metal);
    fastening(f,.142*k,.229,.321,.0088);
  }
}

export function structure(f:Shop){
  f.set(-2.5,0,-wall,0,()=>cloth(f));
  f.set(0,0,-wall,0,()=>wash(f));
  // A raised edge and the fasteners of the 06 plate catch the strip.
  f.set(2.5,0,-wall,0,()=>{
    for(const a of both){
      f.block(1.452*a,2.34,.019,.023,2.16,.031,grey,metal);
      f.block(0,2.34+1.077*a,.019,2.914,.025,.031,grey,metal);
      for(const k of both)fastening(f,a*1.391,2.34+.999*k,.017,.014);
    }
  });
}

export function finishing(f:Kit){
  for(const side of both){
    for(let x=-15;x<=15;x+=5)f.set(x,0,side*wall,side>0?Math.PI:0,()=>flange(f));
    for(let i=-3;i<3;i++)f.set(i*5,0,side*3.549,0,()=>{
      const points:[number,number,number][]=[[0,5.319,0],[1.056,5.186,.012],[2.518,5.083,-.022],
        [3.925,5.177,.016],[5,5.319,0]];
      f.pipe(points,.024,charcoal,tyre,8,6);
      f.block(0,5.32,0,.202,.124,.137,grey,metal);
      f.block(2.518,5.323,-.018,.02,.493,.018,grey,metal);
    });
  }
  // Electrical isolator, last inspection seal and flexible return lead.
  f.set(-.924,0,-wall,0,()=>{
    f.block(0,1.566,.052,.328,.401,.136,0x8d918a,metal);
    f.block(0,1.565,.123,.298,.372,.021,0x676c68);
    for(const a of both)for(const b of both)fastening(f,a*.129,1.563+b*.169,.134,.005);
    f.block(0,1.519,.139,.147,.151,.017,0xcb952d);
    f.ring(0,1.519,.148,.053,.177,.047,oxide,1,1,12);
    f.ring(0,1.519,.177,.047,.181,0,oxide,1);
    pin(f,0,1.519,.194,-.67,()=>f.block(0,0,0,.025,.122,.034,0xc53f26));
    f.panel(0,1.682,.136,.185,.045,.002,sticker);
    f.pipe([[-.068,1.368,.079],[-.072,.835,.102],[-.181,.518,.117],[-.358,.577,.118],
      [-.381,.922,.134],[-.259,1.126,.112],[.063,1.215,.1],[.064,1.37,.078]],.014,charcoal,tyre,14,8);
    f.block(-.214,1.157,.116,.026,.083,.053,bearing,metal);
  });
  pin(f,2.609,.754,-4.3495,.019,()=>f.panel(0,0,0,.193,.064,.002,decal));
}
