import { Kit, cream, white, gold, green, deep, zinc, grey, cement, charcoal, rubber, tyre, metal, stone, glass, shutter, glow, both } from './stock.ts';
import { air, cold, coffee, counter, owl, self, service, site } from './print.ts';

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

function shelf(f:Kit,drinks:boolean) {
  f.block(0,1.302,0,1.485,1.537,.097,charcoal);
  for (const k of both) f.block(k*.715,1.293,.174,.054,1.561,.352,cream);
  for (let i=0;i<=3;i++) {
    const h=.581+.483*i;
    f.block(0,h,.17,1.419,.057,.356,zinc,metal);
    if (i===3) break;
    f.block(0,h+.44,.286,1.29,.026,.062,drinks?0x91e7ff:0xffc483,glow);
    const count=drinks?7:5;
    for (let k=0;k<count;k++) {
      const x=(k-(count-1)*.5)*1.291/count;
      const paint=[0xd3552d,gold,green,cream,0x227793][(k+i*3)%5];
      if (drinks) {
        f.pipe([[x,h+.026,.226],[x,h+.329,.226]],.074,paint,1,1,6);
        f.block(x,h+.357,.222,.108,.048,.098,zinc,metal);
        f.block(x,h+.181,.302,.092,.065,.022,white);
        f.block(x,h+.184,.315,.061,.022,.008,deep);
        f.block(x,h,.353,.101,.036,.033,charcoal);
        f.block(x,h,.372,.063,.014,.018,0x60ffce,glow);
      } else {
        f.block(x,h+.191,.18,.223,.332,.244,paint);
        f.block(x,h+.184,.307,.172,.131,.018,paint===cream?green:cream);
        f.block(x,h+.211,.318,.136,.03,.011,paint);
        f.block(x+.053,h+.371,.173,.073,.047,.092,rubber);
      }
    }
  }
}

function hatch(f:Kit,detail:boolean) {
  if (!detail) {
    f.block(0,2.924,-1.659,5.596,.987,.286,green);
    f.panel(0,3.244,-1.291,4.875,.522,.267,site,.798,deep,true);
    f.panel(-1.723,2.672,-1.453,1.866,.374,.086,counter,.542);
    f.panel(1.788,2.668,-1.449,1.258,.355,.084,self,.57);
    f.block(0,.573,-1.654,5.536,.978,.242,cream);
    f.block(0,1.061,-1.573,5.664,.095,.518,deep);
    f.block(0,1.128,-1.569,5.717,.045,.598,zinc,metal);
    f.block(0,.451,-1.491,5.443,.107,.095,gold);
    f.block(0,2.382,-1.604,5.54,.082,.406,grey,metal);
    f.block(0,2.332,-1.535,5.156,.043,.132,0xffdb91,glow+1.338);
    f.block(0,1.771,-3.228,5.76,2.917,.135,0xc59557);
    f.panel(.422,1.786,-3.13,1.298,1.165,.061,coffee,.52);
    for (const k of both) {
      f.block(k*2.772,1.644,-2.468,.112,3.104,1.871,cream);
      f.block(k*2.68,1.793,-1.604,.078,1.355,.091,grey,metal);
    }
  } else {
    f.set(-1.512,0,-3.067,0,()=>shelf(f,false));
    f.set(1.966,0,-3.067,0,()=>shelf(f,false));
    f.block(-1.593,1.258,-1.693,.702,.209,.572,grey,metal);
    f.block(-1.611,1.418,-1.538,.534,.275,.206,cream);
    f.block(-1.611,1.446,-1.43,.438,.127,.041,charcoal);
    for (let i=0;i<5;i++) f.block(-1.733+.069*i,1.448,-1.407,.034,.067,.013,0x57ffac,glow);
    f.block(1.71,1.234,-1.637,.672,.161,.404,green);
    for (let i=0;i<4;i++) {
      const x=1.502+i*.139;
      f.pipe([[x,1.312,-1.589],[x,1.534,-1.589]],.061,cream,1);
      f.pipe([[x,1.478,-1.589],[x,1.506,-1.589]],.064,green,1);
    }
    for (let i=0;i<7;i++) f.block(.415+i*.346,2.12,-1.692,.331,.44,.039,i===3?gold:deep);
  }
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
      f.block(k*6.812,1.769,-1.759,7.813,3.261,.272,cream);
      f.block(k*6.86,.324,-1.598,7.742,.337,.135,green);
      f.set(k*10.842,0,-2.352,k*Math.PI/2,()=>{
        f.block(0,.404,0,1.734,.313,.107,green);
        f.panel(0,2.401,.069,1.131,1.128,.122,owl,.738);
        f.block(0,3.204,0,1.822,.091,.12,gold);
      });
    }
    f.block(-6.342,1.473,-1.545,5.701,2.703,.146,charcoal,metal);
    f.block(-6.342,1.481,-1.449,5.327,2.604,.085,0x83877d,shutter);
    f.block(-6.343,.719,-1.391,5.308,.21,.044,deep);
    f.block(-6.343,.884,-1.395,5.305,.093,.045,gold);
    f.panel(-6.32,3.179,-1.463,3.877,.518,.243,service,.704);
    f.block(-6.342,2.813,-1.428,5.65,.111,.301,deep);
    f.block(-6.342,2.744,-1.342,4.762,.04,.103,0xffcf7f,glow+1.099);
    f.block(4.133,1.457,-1.579,1.566,2.73,.197,deep);
    f.block(4.133,1.437,-1.462,1.289,2.515,.094,grey,metal);
    f.block(4.133,1.783,-1.405,1.066,1.603,.04,0x35766d,glass);
    f.panel(4.136,2.126,-1.357,.418,.421,.058,owl,.351);
    f.panel(7.78,2.052,-1.549,1.181,1.082,.109,coffee,.523);
    f.block(5.848,1.369,-1.492,1.708,2.348,.328,0x144954);
    f.panel(5.848,2.296,-1.265,1.392,.363,.104,cold,1.11);
    f.block(5.848,.356,-1.291,1.594,.386,.337,0x144954);
    f.block(5.848,.32,-1.111,.812,.113,.036,rubber);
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
    f.block(4.614,1.305,-1.316,.059,.685,.169,zinc,metal);
    f.block(4.133,3.02,-1.483,1.334,.102,.386,charcoal);
    f.block(4.133,2.955,-1.402,1.063,.041,.148,white,glow+.79);
    f.set(5.848,0,-1.291,0,()=>shelf(f,true));
    f.block(6.429,.382,-1.102,.178,.263,.071,grey,metal);
    f.block(6.429,.454,-1.064,.118,.028,.012,rubber,tyre);
    f.block(6.429,.347,-1.057,.078,.076,.044,gold);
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
  hatch(f,detail);
}
