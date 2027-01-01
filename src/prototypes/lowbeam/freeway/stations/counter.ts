import { Kit, both, charcoal, cream, deep, glow, gold, green, grey, metal, rubber, trim, white, zinc } from './stock.ts';
import { coffee, counter, depot, owl, seal, self, site, till, wraps } from './print.ts';
import { lid, spin } from './cooler.ts';

// Behind the night window. The back rails are fixed to the cabinet, the
// stepped ones under the sill carry the sliding sash and change tray.
function supplies(f:Kit,right:boolean) {
  f.block(0,1.204,0,1.449,2.072,.103,charcoal);
  for (const k of both) f.block(k*.703,1.197,.165,.047,2.066,.36,cream);
  for(let j=0;j<3;j++){
    const h=.88+.442*j;
    f.block(0,h,.187,1.398,.033,.337,zinc,metal);
    f.block(0,h-.029,.29,1.276,.026,.054,0xffb96e,glow);
    if(j===2) {
      const x=right?.332:-.366;
      f.block(x,h+.117,.178,.561,.201,.239,0xb87a42);
      f.block(x,h+.117,.30,.075,.20,.008,0xd39756);
      f.panel(x-.151,h+.117,.30,.102,.102,0,owl,.33);
      break;
    }
    for(let k=0;k<5;k++){
      const x=(k-2)*.257,pack=(k+2*j+(right?2:0))%5;
      const height=[.288,.242,.311,.274,.211][pack],y=h+.0165,z=.306-.019*((k+j)%3);
      const paint=[0xaa4b22,green,cream,deep,0xd99c3c][pack];
      f.block(x,y+.5*height,z-.097,.219,height,.194,paint);
      if(pack===1||pack===3) {
        f.block(x+.045,y+height+.021,z-.098,.073,.042,.071,grey,metal);
        f.panel(x,y+.15,z+.003,.141,.128,0,owl,.54);
      }else{
        // The cashier sells boxed refills for the drinks in the cooler.
        // A folded seam and the front third of the matching paper sleeve.
        const [u,v]=wraps[pack===0?6:pack===2?4:3];
        f.block(x,y+height+.011,z-.097,.192,.022,.017,paint);
        f.panel(x,y+.51*height,z+.003,.171,.86*height,0,[u+60,v+2,60,96],.358);
      }
    }
  }
}

function register(f:Kit) {
  f.slab(-1.405,1.212,-1.68,.601,.123,.441,.028,charcoal,metal);
  f.block(-1.405,1.227,-1.454,.561,.059,.022,grey,metal);
  f.block(-1.405,1.23,-1.441,.145,.019,.012,rubber);
  f.block(-1.405,1.327,-1.739,.183,.122,.167,zinc,metal);
  f.slab(-1.405,1.455,-1.681,.5,.193,.185,.024,cream);
  f.panel(-1.405,1.46,-1.578,.43,.103,.029,till,.59);
  f.block(-2.071,1.246,-1.795,.247,.191,.242,grey,metal);
  f.block(-2.071,1.342,-1.761,.195,.014,.052,rubber);
  // The last sale is still curling forward out of the printer.
  for(const [y,z,Y,Z] of [[1.342,-1.759,1.429,-1.746],[1.429,-1.746,1.463,-1.683],
    [1.463,-1.683,1.455,-1.662]]) {
    f.quad([-2.135,y,z],[-2.007,y,z],[-2.007,Y,Z],[-2.135,Y,Z],cream,1);
  }
  for(let i=0;i<4;i++) f.block(-2.077,1.363+.014*i,-1.754+.0021*i,i%2?.062:.097,.004,.003,charcoal);
  f.slab(-2.173,1.167,-1.491,.522,.033,.311,.037,deep);
  f.slab(-2.173,1.186,-1.491,.456,.009,.242,.029,0xb37c4a);
  for(const x of [-2.294,-2.222])f.pipe([[x,1.191,-1.485],[x,1.196,-1.485]],.026,zinc,metal);
}

function coffees(f:Kit) {
  // Hotplate, a pair of tapered lidded takeaways and a stack waiting to fill.
  f.slab(1.708,1.182,-1.669,.87,.063,.44,.032,deep);
  f.block(1.708,1.211,-1.667,.803,.018,.392,zinc,metal);
  for(const i of [0,1,2]){
    const x=1.49+i*.201,z=i===2?-1.706:-1.571,y=1.22;
    spin(f,x,y,z,.047,.048,.054,cream,1);
    f.wrap(x,y+.048,z,.054,.083,wraps[i===1?4:3],.065);
    spin(f,x,y+.131,z,.065,.022,.069,cream,1);
    if(i===2){
      for(let j=0;j<5;j++)spin(f,x,y+.153+j*.019,z,.065,.019,.072,cream,1);
      spin(f,x,y+.248,z,.072,-.016,.064,white,1);
      lid(f,x,y+.232,z,.064,0x947452,1);
    }else{
      spin(f,x,y+.153,z,.075,.009,.075,charcoal,1);
      spin(f,x,y+.162,z,.075,.016,.067,grey,1);
      lid(f,x,y+.178,z,.067,charcoal,1);
      f.block(x,y+.18,z+.049,.024,.005,.009,rubber);
    }
  }
  f.block(2.325,1.176,-1.691,.283,.051,.336,grey,metal);
  f.block(2.325,1.455,-1.792,.27,.521,.132,green);
  f.block(2.325,1.67,-1.655,.281,.234,.328,cream);
  f.panel(2.325,1.675,-1.478,.241,.154,.022,coffee,.61);
  f.pipe([[2.325,1.56,-1.583],[2.325,1.498,-1.583]],.033,zinc,metal);
  f.block(2.325,1.205,-1.623,.227,.018,.158,rubber);
}

export function hatch(f:Kit,detail:boolean) {
  if (!detail) {
    f.block(0,2.924,-1.659,5.596,.987,.286,green);
    // Two projecting rails keep the route and place above the hood of
    // 03 on approach and outside the working lens at 02, even at 1720×720.
    for(const x of [5.438,8.922]) {
      f.block(x,3.242,-1.344,.081,.359,.584,grey,metal);
      f.block(x,3.242,-1.607,.202,.452,.044,zinc,metal);
    }
    f.panel(7.18,3.236,-.875,4.36,.53,.20,site,.798,deep,true);
    f.panel(-2.193,2.723,-1.453,1.018,.276,.086,counter,.54);
    f.block(0,.573,-1.654,5.536,.978,.242,cream);
    f.block(0,1.061,-1.573,5.664,.095,.518,deep);
    f.block(0,1.128,-1.569,5.717,.045,.598,zinc,metal);
    f.block(0,.451,-1.491,5.443,.107,.095,gold);
    f.block(0,2.382,-1.604,5.54,.082,.406,grey,metal);
    f.block(0,2.332,-1.535,5.156,.043,.132,0xffdb91,glow+1.338);
    f.block(0,1.771,-3.228,5.76,2.917,.135,0xc59557);
    f.panel(.264,1.749,-3.13,1.205,1.072,.061,coffee,.52);
    for (const k of both) {
      f.block(k*2.772,1.644,-2.468,.112,3.104,1.871,cream);
      f.block(k*2.68,1.736,-1.486,.089,1.207,.247,grey,metal);
    }
    return;
  }
  for(const y of [1.166,2.309])f.block(0,y,-1.412,5.31,.031,.087,charcoal,metal);
  for(const x of [-1.72,-.62,.983]) {
    f.block(x,1.737,-1.414,.042,1.147,.092,charcoal,metal);
    f.block(x,1.737,-1.368,.021,1.147,.012,zinc,metal);
  }
  f.block(-2.185,1.493,-1.41,.919,.044,.083,grey,metal);
  f.block(-2.185,1.509,-1.361,.233,.017,.048,zinc,metal);
  f.panel(-2.491,2.142,-1.38,.139,.151,0,seal,.36);
  for (const x of [-2.523,-1.842]) {
    f.block(x,1.497,-1.364,.031,.087,.022,zinc,metal);
    f.block(x,1.497,-1.352,.012,.014,.004,rubber);
  }
  f.block(0,2.464,-1.497,5.50,.057,.081,cream);
  for(let i=0;i<5;i++) f.block(0,3.01+i*.084,-1.511,5.47,.024,.027,deep);
  f.block(0,3.373,-1.475,5.47,.052,.104,white,trim);
  f.set(-1.655,0,-3.115,0,()=>supplies(f,false));
  f.set(1.845,0,-3.115,0,()=>supplies(f,true));
  register(f);coffees(f);
  // Fold the valance round its rail, leaving the split over the brewer.
  f.pipe([[.292,2.282,-1.887],[2.719,2.282,-1.887]],.019,zinc,metal);
  for(let i=0;i<7;i++){
    const x=.299+i*.343,h=1.922+.023*Math.cos(i*2);
    const c=i===3?gold:deep;
    for(const k of both) {
      const a=x+.164+k*.164;
      f.quad([a,h,-1.919],[x+.164,h-.02,-1.855],[x+.164,2.29,-1.879],[a,2.29,-1.897],c,1);
    }
  }
}

const centre=4.133;
const pins=[.526,1.459,2.366];

// The 1.26 m leaf hangs inside the opening, with 8.5 mm under it and
// 9.5 mm over it. Keep the pull and kick plate within the swing too.
export function doorLeaf(f:Kit,detail:boolean) {
  const x=centre;
  if(!detail) {
    for(const k of both)f.block(x+k*.565,1.442,-1.444,.13,2.46,.117,grey,metal);
    f.block(x,.6025,-1.444,1,.781,.117,grey,metal);
    f.block(x,2.612,-1.444,1,.12,.117,grey,metal);
    f.panel(x,2.102,-1.369,.393,.394,.024,owl,.411);
    f.panel(x,.799,-1.368,.815,.23,.03,self,.41);
    return;
  }
  f.block(x,.372,-1.373,.976,.272,.027,zinc,metal);
  for(const k of both)for(const h of [.27,.474])f.block(x+.445*k,h,-1.358,.019,.019,.005,grey,metal);
  for(const k of both){
    f.block(x+k*.502,1.771,-1.388,.027,1.578,.041,rubber);
    f.block(x+k*.337,1.494,-1.375,.203,.027,.01,white,trim);
  }
  for(const y of pins)f.block(3.553,y,-1.506,.098,.091,.009,zinc,metal);
  for(const y of [.959,1.596])f.block(4.707,y,-1.329,.064,.072,.138,zinc,metal);
  f.pipe([[4.707,.939,-1.261],[4.707,1.616,-1.261]],.025,zinc,metal);
  f.panel(x+.352,1.136,-1.369,.132,.144,.026,seal,.42);
}

// Keep the pin on the inside return. At full swing the door stops short
// of the stock cupboard and light. The player always sees it closed.
export function door(f:Kit,detail:boolean) {
  const x=centre;
  if(!detail){
    for(const k of both)f.block(x+k*.714,1.491,-1.668,.138,2.654,.462,deep);
    f.block(x,2.75,-1.66,1.295,.137,.458,deep);
    f.block(x,.184,-1.565,1.29,.039,.496,zinc,metal);
    f.block(x,1.514,-3.24,1.732,2.687,.11,0x865e39);
    f.block(x,2.864,-1.493,1.334,.097,.387,charcoal);
    f.block(x,2.802,-1.402,1.063,.041,.148,white,glow+.79);
  }else{
    f.block(x,1.655,-3.095,1.17,1.021,.192,deep);
    f.panel(x,1.761,-2.981,.92,.316,.041,depot,.42,deep,'depot');
    f.block(x,2.399,-3.025,1.189,.066,.324,grey,metal);
    f.block(x,2.36,-2.962,1.096,.028,.128,0xffca88,glow);
    for(const y of pins)f.pipe([[3.496,y-.064,-1.511],[3.496,y+.064,-1.511]],.021,zinc,metal);
  }
  doorLeaf(f,detail);
}
