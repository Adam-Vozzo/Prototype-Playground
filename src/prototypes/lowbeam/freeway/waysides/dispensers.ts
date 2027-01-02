import { type Yard, sides, steel, rubber, paint, glass, lit, iron, nickel, black, milk, amber } from './joinery.ts';
import { coffee, header, sticker, tariff, sleeve } from './wrappers.ts';
import { drink, pressed, vent } from './fitout.ts';

// Set the doors within a metre and a hand of the nearest standing point.
// The case lighting and clear panes use the same offset as the pressings.
export const cabinetOffset=.36;
export const cabinets=[-1.629,-.543,.543,1.629];
const seal=0x1c252c;
const ranges=[
  [[3,3,5,5,6,6,6],[2,5,3,1,1,4,4],[0,8,0,3,6,5,5]],
  [[0,0,8,8,2,2,7]],
  [[0,0,8,8,2,2,2],[7,7,7,2,0,0,8],[8,0,0,0,8,2,2]],
  [[4,4,4,1,1,5,5],[3,6,6,4,4,1,1],[1,1,4,4,5,5,3]],
];
const prices=[1,0,2,0,3,2,0,3,1];

// Each row has its own fluorescent strip behind the lip above it. The
// sample drinks sit in the reveal, with the buttons in front of the pane.
function shelf(f:Yard,model:number,j:number,stock:number[]){
  const y=.976+j*.268;
  const hot=model===1||model===2;
  const accent=hot?0xbf3827:0x136294;
  if(!f.fine){
    f.block(-.086,y+.123,.185,.76,.198,.012,hot?0xbca17e:0x99b9bb,lit);
    f.block(-.086,y-.008,.263,.766,.061,.159,seal,paint);
    f.block(-.086,y+.011,.342,.756,.025,.009,accent,paint);
    f.block(-.086,y+.214,.244,.732,.009,.038,hot?0xffd290:0xb6f4ff,lit+1);
    // A single printed facet inside each can survives the LOD change.
    // Its cap and sides are completely enclosed by the close-up model.
    for(const [i,flavour] of stock.entries()){
      const [u,v,w,t]=sleeve(flavour);
      const h=flavour===0||flavour===7?.095:flavour>=3&&flavour<=5?.127:.117;
      f.panel(-.402+.1055*i,y+.036+h*.5,.259,.057,h,0,[u+w/3,v,w/3,t],.514);
    }
    return;
  }
  f.block(-.086,y+.026,.262,.751,.008,.16,nickel,steel);
  for(const [i,flavour] of stock.entries()){
    const x=-.402+i*.1055;
    drink(f,x,y+.03,.259,flavour);
    f.panel(x,y+.01,.348,.098,.023,.002,tariff(hot&&flavour===0?4:prices[flavour]+(hot?4:0)),.749);
    const empty=model===3&&j===1&&i===4;
    const light=hot?0xffaf53:0x6be5ff;
    f.block(x,y-.018,.351,.082,.029,.021,0x405056,steel);
    f.disc(x,y-.018,.368,.013,.009,empty?0x423439:light,empty?rubber:lit,8);
    f.block(x,y-.018,.365,.061,.009,.008,empty?0x85251e:light,empty?paint:lit);
    if(empty)f.panel(x,y+.078,.326,.089,.038,.003,sticker(6),.8);
  }
}

function payment(f:Yard,c:number){
  if(!f.fine){
    f.block(.395,1.136,.312,.159,.74,.113,seal,rubber);
    f.block(.395,1.423,.373,.123,.055,.011,0x53d9a8,lit);
    f.block(.244,.695,.338,.271,.133,.069,iron,steel);
    f.block(.248,.692,.374,.215,.025,.009,black,rubber);
    return;
  }
  pressed(f,.395,1.142,.371,.15,.703,.014,iron,steel);
  f.panel(.395,1.424,.381,.129,.056,.004,sticker(0),.8);
  f.panel(.395,1.361,.374,.114,.048,0,sticker(1));
  f.disc(.395,1.271,.38,.056,.011,black,rubber,16);
  f.disc(.395,1.271,.39,.048,.013,nickel,steel,16);
  f.block(.395,1.271,.391,.009,.066,.009,black,rubber);
  for(const k of sides)f.block(.395+.008*k,1.271,.398,.005,.065,.011,nickel,steel);
  f.panel(.395,1.178,.374,.117,.048,.002,sticker(5));
  f.disc(.395,1.11,.395,.029,.025,black);
  f.pipe([[.395,1.11,.4],[.454,1.087,.396]],.015,0xfa591b,paint,1,8);
  pressed(f,.395,.954,.395,.13,.161,.027,black,rubber);
  f.disc(.395,.969,.399,.047,.006,0x457989,glass,14);
  f.panel(.395,.969,.401,.077,.033,0,sticker(7),.91);
  f.block(.395,.9,.396,.076,.004,.004,0x29f7bc,lit);
  pressed(f,.244,.695,.372,.246,.125,.02,black,rubber);
  f.panel(.25,.733,.374,.117,.04,0,sticker(3),.8);
  f.block(.248,.676,.393,.225,.016,.043,nickel,steel);
  f.block(.248,.708,.387,.216,.008,.031,0x8ac3ab,steel);
  f.block(.244,.65,.375,.071,.004,.006,0x76ffc9,lit);
  pressed(f,.39,.481,.349,.156,.143,.048,c,paint);
  f.block(.39,.474,.35,.131,.092,.009,black,rubber);
  f.pitch(.39,.478,.358,.23,()=>f.block(0,0,0,.121,.069,.013,iron,steel));
  f.panel(.39,.566,.329,.111,.045,.007,sticker(2));
  f.disc(.403,1.717,.334,.019,.021,nickel,steel,12);
  f.block(.401,1.717,.336,.012,.004,.006,black,rubber);
}

function hatch(f:Yard,c:number){
  // 112 mm deep pocket. The smoked flap goes behind its top hinge,
  // with a separate folded return rising from the removable drip tray.
  if(!f.fine){
    f.block(-.086,.417,.207,.763,.267,.04,black,rubber);
    for(const k of sides)f.block(-.086+k*.365,.417,.272,.032,.257,.128,seal,rubber);
    f.block(-.086,.295,.277,.732,.04,.126,nickel,steel);
    f.block(-.086,.532,.302,.741,.041,.114,seal,paint);
    f.pitch(-.086,.417,.262,.238,()=>f.block(0,0,0,.689,.193,.016,0x213239,glass));
    return;
  }
  for(const k of sides)f.block(-.086+k*.38,.418,.333,.023,.289,.034,c,paint);
  f.block(-.086,.556,.327,.777,.039,.054,c,paint);
  f.block(-.086,.55,.358,.739,.012,.021,nickel,steel);
  f.block(-.086,.31,.343,.745,.031,.029,iron,steel);
  f.block(-.086,.327,.356,.731,.006,.018,nickel,steel);
  f.pitch(-.086,.417,.262,.238,()=>{
    f.panel(0,.014,.009,.141,.063,0,sticker(4),.64);
    f.block(0,-.054,.014,.53,.008,.015,nickel,steel);
  });
}

export function cooler(f:Yard,model:number){
  const shell=[0xe1e5dc,0x183549,0xaa2b1f,0xe6a228][model];
  const x=cabinets[model];
  f.set(x,0,cabinetOffset,0,()=>{
    if(!f.fine){
      // The outer shell stops at the rear of the two cut-outs. The
      // mullions and rails form the rest of the pressed door.
      f.slab(0,.977,-.193,1.039,1.748,.733,.035,shell,paint);
      f.block(0,.128,-.171,.986,.102,.782,iron,steel);
      for(const k of sides)f.block(k*.389,.049,-.071,.111,.098,.801,black,rubber);
      f.block(-.492,.978,.241,.047,1.717,.142,shell,paint);
      f.block(.403,.978,.241,.214,1.717,.142,shell,paint);
      for(const [lo,hi] of [[.119,.285],[.546,.936],[1.742,1.838]]){
        f.block(-.085,(lo+hi)/2,.241,.764,hi-lo,.142,shell,paint);
      }
      f.block(-.086,1.801,.316,.709,.075,.011,seal,rubber);
      f.panel(-.086,1.801,.325,.689,.064,.003,header(model),.79);
      if(model===1){
        f.block(-.086,1.46,.222,.764,.55,.091,seal,rubber);
        f.panel(-.086,1.464,.307,.716,.516,.042,coffee,.815);
      }
    }else{
      for(const k of sides){
        f.block(k*.514,.964,.18,.005,1.705,.012,black,rubber);
        f.block(-.086+.386*k,1.341,.316,.016,.853,.018,seal,rubber);
        f.block(-.086+.376*k,1.341,.326,.006,.848,.01,nickel,steel);
        f.block(k*.5,.099,-.504,.031,.196,.108,iron,steel);
        f.block(-.086,1.341+k*.419,.319,.764,.022,.021,seal,rubber);
        f.disc(.383,.214+.458*(k+1),.333,.009,.008,nickel,steel,6);
      }
      for(const h of [.268,1.464])f.block(-.52,h,.17,.029,.117,.048,iron,steel);
      vent(f,-.097,.2,.316,.711,.079,5,shell);
      f.panel(.423,.225,.316,.13,.056,0,sticker(8));
      f.block(-.2,.709,.321,.475,.163,.021,seal,paint);
      f.panel(-.2,.709,.335,.452,.142,.004,header(model),.66);
      f.block(-.2,.611,.315,.486,.008,.013,nickel);
      f.set(0,0,-.56,Math.PI,()=>{
        vent(f,-.064,.386,.005,.717,.297,9,iron);
        f.block(.349,1.227,.01,.154,.235,.025,iron,steel);
        f.panel(.349,1.232,.025,.123,.056,0,sticker(8));
        f.pipe([[.35,1.114,.011],[.35,.815,.111],[.182,.578,.161],[.18,.101,.239],[.475,.091,.267]],.015,black,rubber,8,6);
        f.block(.05,.138,.278,1.044,.12,.104,nickel,steel);
      });
      for(const k of sides)f.block(.482*k,1.841,.244,.042,.014,.158,nickel,steel);
      f.block(-.086,1.753,.319,.771,.005,.018,model===2?amber:milk,lit);
    }
    for(const [j,row] of ranges[model].entries())shelf(f,model,j,row);
    hatch(f,shell);payment(f,shell);
  });
}
