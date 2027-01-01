import { Kit, cream, white, gold, green, deep, zinc, grey, cement, charcoal, rubber, tyre, metal, stone, glass, shutter, glow, both, trim } from './stock.ts';
import { air, coffee, depot, owl, service } from './print.ts';
import { cooler } from './cooler.ts';
import { hatch, door } from './counter.ts';

function tyres(f:Kit) {
  const ring=(i:number,r:number,h:number):[number,number,number]=>
    [Math.cos(i*Math.PI/8)*r,h,Math.sin(i*Math.PI/8)*r];
  // Wheel dolly under the stack, clear of the shutter runners.
  for (const k of both) for (const l of both) f.block(k*.236,.049,l*.236,.093,.139,.173,rubber,tyre);
  f.slab(0,.152,0,.759,.086,.759,.088,grey,metal);
  for (let j=0;j<4;j++) {
    const h=.195+j*.209;
    for (let i=0;i<16;i++) {
      const levels=[[.19,h],[.301,h],[.332,h+.032],[.332,h+.17],[.301,h+.21],[.19,h+.21],[.19,h]];
      for (let k=1;k<levels.length;k++) {
        const [a,y]=levels[k-1],[b,t]=levels[k];
        f.quad(ring(i,a,y),ring(i+1,a,y),ring(i+1,b,t),ring(i,b,t),k===3?rubber:charcoal,tyre);
      }
    }
  }
}

function extinguisher(f:Kit) {
  f.slab(0,.057,0,.397,.161,.375,.042,grey,metal);
  f.pipe([[0,.12,0],[0,.539,0]],.108,0xbb2819,1,1,10);
  f.pipe([[0,.283,0],[0,.436,0]],.11,cream,1,1,10);
  f.pipe([[0,.527,0],[0,.586,0]],.083,0xbf2a18,1);
  f.pipe([[0,.563,0],[0,.655,0]],.029,zinc,metal);
  f.block(-.032,.647,0,.207,.029,.058,charcoal);
  f.block(-.033,.609,0,.19,.017,.047,0xef3a21);
  f.block(0,.405,.107,.098,.042,.011,0xcb341e);
  f.pipe([[.017,.592,.012],[.126,.593,.014],[.146,.523,.014],[.149,.325,.026]],.018,rubber,tyre,7,6);
}

function inflator(f:Kit) {
  f.block(0,.779,0,1.081,1.248,.681,green);
  f.block(0,1.317,.364,.755,.113,.071,cream);
  f.pipe([[-.213,.977,.336],[-.213,.977,.397]],.19,charcoal,metal,1,12);
  f.pipe([[-.213,.977,.391],[-.213,.977,.407]],.156,white,1,1,12);
  f.pipe([[-.213,.977,.416],[-.306,1.047,.416]],.012,0xd63624,1,1,6);
  for (let i=0;i<4;i++) f.block(-.196,.381+.069*i,.345,.407,.037,.023,deep);
  f.block(.225,1.104,.385,.239,.072,.116,grey,metal);
  // Two turns of hose hanging from the folded hook.
  for (const z of [.389,.426]) {
    f.pipe([[.283,1.086,z],[.098,1.093,z],[.058,.769,z],[.123,.425,z],
      [.329,.393,z],[.395,.721,z],[.357,1.062,z],[.271,1.092,z]],.022,rubber,tyre,19,6);
  }
  f.pipe([[.312,1.098,.42],[.46,1.077,.411],[.485,.799,.394]],.022,rubber,tyre,5,6);
  f.block(.483,.811,.392,.057,.154,.088,zinc,metal);
}

export function booth(f:Kit,detail:boolean) {
  if (!detail) {
    f.slab(0,.039,-2.358,22.205,.251,2.204,.144,cement,stone);
    f.block(0,1.795,-3.365,21.62,3.354,.164,cream);
    f.block(0,3.451,-2.424,21.973,.181,2.107,grey,metal);
    f.block(0,3.591,-2.389,22.046,.123,2.155,cream);
    f.block(0,3.648,-1.298,22.079,.069,.102,gold,glow);
    for (const k of both) {
      f.block(k*10.725,1.78,-2.433,.183,3.264,1.969,cream);

      f.set(k*10.842,0,-2.352,k*Math.PI/2,()=>{
        f.block(0,.404,0,1.734,.313,.107,green);
        f.panel(0,2.401,.069,1.131,1.128,.122,owl,.738);
        f.block(0,3.204,0,1.822,.091,.12,gold);
      });
    }
    for(const [left,right] of [[-10.718,-2.826],[2.826,3.35],[4.916,10.718]]) {
      const x=(left+right)/2;
      f.block(x,1.769,-1.759,right-left,3.261,.272,cream);
      f.block(x,.324,-1.598,right-left,.337,.135,green);
    }
    f.block(4.133,3.109,-1.759,1.566,.582,.272,cream);
    f.block(-6.342,1.473,-1.545,5.701,2.703,.146,charcoal,metal);
    f.block(-6.342,1.481,-1.449,5.327,2.604,.085,0x83877d,shutter);
    f.block(-6.343,.719,-1.391,5.308,.21,.044,deep);
    f.block(-6.343,.884,-1.395,5.305,.093,.045,white,trim);
    f.panel(-6.53,3.179,-1.463,3.877,.518,.243,service,.704);
    f.block(-6.342,2.813,-1.428,5.65,.111,.301,deep);
    f.block(-6.342,2.744,-1.342,4.762,.04,.103,0xffcf7f,glow+1.099);
    f.panel(-5.012,1.462,-1.351,1.096,.371,.082,depot,.502,deep,'depot');
    f.panel(7.78,2.052,-1.549,1.181,1.082,.109,coffee,.523);
    f.panel(9.038,2.341,-1.55,1.051,.741,.119,air,.722);
  } else {
    for (let j=0;j<8;j++) {
      const x=-8.575+j*.651;
      f.block(x,2.226,-1.378,.548,.245,.082,deep);
      f.block(x,2.225,-1.328,.44,.17,.033,0x7db49d,glass);
    }
    for (const x of [-9.07,-3.612]) f.block(x,1.483,-1.384,.069,2.51,.119,zinc,metal);
    f.set(-4.212,0,-.905,0,()=>tyres(f));
    f.block(0,.414,-3.459,21.556,.283,.048,green);
    for (let i=-5;i<=5;i++) f.block(i*1.96,1.968,-3.451,.028,2.823,.036,zinc,metal);
    f.block(-6.342,.199,-1.383,5.309,.071,.089,rubber,tyre);
    for(const x of [-8.48,-5.576]){
      for(const k of both)f.block(x+k*.181,.692,-1.343,.051,.084,.087,zinc,metal);
      f.pipe([[x-.19,.699,-1.303],[x+.19,.699,-1.303]],.022,zinc,metal);
    }
    f.set(9.022,0,-1.473,0,()=>inflator(f));
    f.set(-3.57,0,-.958,0,()=>extinguisher(f));
    f.set(10.596,0,-1.028,0,()=>extinguisher(f));
    for (const k of both) {
      f.set(k*5.26,0,-2.404,k===1?0:Math.PI,()=>{
        f.block(0,3.757,0,1.96,.252,.864,charcoal);
        f.block(0,4.007,0,1.821,.407,.778,zinc,metal);
        for (let j=0;j<5;j++) f.block(0,3.878+.068*j,.386,1.703,.039,.059,grey,metal);
      });
      f.set(k*7.24,0,-3.393,Math.PI,()=>{
        f.block(0,1.66,0,2.187,1.343,.137,grey,metal);
        for (let i=0;i<7;i++) f.block(0,1.128+.172*i,.081,1.972,.074,.031,charcoal);
      });
      f.block(k*9.334,2.989,-3.439,1.972,.137,.114,0xfedba2,glow);
      f.block(k*9.334,3.128,-3.403,2.203,.188,.169,deep);
    }
  }
  f.set(5.848,0,-1.623,0,()=>cooler(f,detail));
  hatch(f,detail);
  door(f,detail);
}
