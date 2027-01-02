import { type Yard, sides, steel, timber, paint, rubber, glass, lit, oak, ash, iron, black, opal,
  nickel, milk, vermilion, bronze } from './joinery.ts';
import { card, sleeve, sticker, docket } from './wrappers.ts';
import { spun, tile, leaf, glaze, vent } from './fitout.ts';

export function sauce(f:Yard,x:number,y:number,z:number,c:number){
  spun(f,x,y,z,[[0,.03],[.009,.035],[.119,.035],[.138,.029],[.146,.016],[.178,.016]],c,glass,12);
  f.wrap(x,y+.023,z,.0356,.088,sleeve(9));
  spun(f,x,y,z,[[.162,.019],[.166,.022],[.181,.022],[.183,.009],[.19,.006],[.19,0]],vermilion,paint);
}

function cups(f:Yard,x:number,y:number,z:number,r:number,n:number){
  // Nest with just the turned foot and lip of each successive bowl visible.
  for(let j=0;j<n;j++){
    const at=y+j*r*.297;
    spun(f,x,at,z,[[0,r*.41],[r*.19,r*.51],[r*.64,r*.827],[r*.93,r],[r*.93,r*.91],[r*.43,r*.62],[r*.43,0]],milk,glaze,12);
    spun(f,x,at,z,[[r*.835,r*.963],[r*.881,r*.989]],0x183552,glaze,12);
  }
}

function stockpot(f:Yard){
  // Twin wire bail handles returned to steel sockets against the pot.
  for(const k of sides){
    const x=1.522+.206*k;
    f.pipe([[x,1.165,-1.029],[x+.073*k,1.182,-1.029],[x+.078*k,1.182,-.884],[x,1.165,-.884]],.011,nickel,steel,6);
    f.pipe([[x+.078*k,1.182,-1.006],[x+.078*k,1.182,-.909]],.017,black,rubber);
    for(const z of [-1.029,-.884])f.block(x,1.16,z,.02,.039,.031,iron,steel);
  }
  spun(f,1.522,.883,-.957,[[0,.208],[.022,.216],[.041,.216]],black,steel,24);
  spun(f,1.522,1.241,-.957,[[0,.21],[.006,.218],[.015,.216],[.015,.202],[.011,.2]],nickel,steel,24);
  spun(f,1.522,1.25,-.957,[[0,.202],[0,0]],0xc67421,glaze,24);
  f.pipe([[1.44,1.241,-.952],[1.343,1.339,-1.002],[1.313,1.527,-1.019]],.009,nickel,steel,5,6);
  f.pipe([[1.331,1.415,-1.012],[1.312,1.539,-1.019]],.014,ash,timber,1,8);
  f.block(1.583,2.124,-.98,1.081,.16,.547,nickel,steel);
  f.block(1.916,2.365,-.988,.251,.388,.286,iron,steel);
  vent(f,1.516,2.124,-.702,.663,.116,6,iron);
  f.block(1.584,2.035,-.77,.948,.013,.043,opal,lit);
  // Second pot at rest, with a raised loop over its lid.
  spun(f,1.986,.884,-1.036,[[0,.143],[.225,.143],[.227,.153],[.241,.154],[.264,.061],[.266,0]],nickel,steel,16);
  f.pipe([[1.942,1.139,-1.036],[1.946,1.183,-1.036],[2.026,1.183,-1.036],[2.032,1.139,-1.036]],.009,black,steel,6);
}

export function kitchen(f:Yard){
  f.block(.367,1.579,-1.307,3.628,1.394,.026,0xafb6ad,tile);
  f.block(-.498,1.391,-1.195,2.978,.016,.063,opal,lit);
  for(let j=0;j<4;j++){
    const x=-1.924+j*.947;
    f.block(x,1.293,-1.289,.031,.234,.055,iron,steel);
    f.pipe([[x,1.2,-1.277],[x,1.409,-1.044]],.012,iron);
  }
  for(let j=0;j<6;j++)sauce(f,-.958+.113*j,1.458,-1.128,j%3?0x483222:0x2b5442);
  cups(f,.947,1.458,-1.138,.109,5);
  cups(f,.696,1.458,-1.138,.096,4);
  cups(f,-.187,1.458,-1.108,.07,3);
  for(let j=0;j<3;j++){
    const x=.019+.188*j;
    spun(f,x,1.458,-1.152,[[0,.073],[.179,.072],[.196,.063],[.196,0]],j%2?0x81452b:0x304952,glaze);
    spun(f,x,1.646,-1.152,[[0,.074],[.021,.073],[.021,0]],0xb3a888,steel);
    f.panel(x,1.543,-1.076,.083,.039,.003,sticker(8));
  }
  f.panel(-.698,1.94,-1.27,.646,.554,.033,card(1),.827,black);
  // The rail holds a run of dockets. One has been pulled, others curl
  // forward away from the tile. A second row is visible to the cook.
  f.block(.373,2.193,-1.243,1.33,.061,.074,iron,steel);
  for(let j=0;j<9;j++){
    if(j===3||j===7)continue;
    const x=-.168+.139*j;
    f.pitch(x,2.191,-1.205,-.065-.031*(j%4),()=>{
      f.panel(0,-.105,0,.099,.211,.002,docket);
      f.block(0,.007,.007,.046,.026,.016,j%3?bronze:vermilion,paint);
    });
  }
  // A low chopping board on the preparation table, with the last cut
  // spring onions, a damp cloth, a knife and two stainless hotel pans.
  f.slab(-.468,.907,-.961,.737,.046,.414,.019,ash,timber);
  for(let i=0;i<5;i++){
    f.pipe([[-.798,.939,-.993+i*.016],[-.468,.943,-.979+i*.016]],.009,i%2?0x82a243:0x477331,leaf,1,6);
    f.pipe([[-.47,.943,-.979+i*.016],[-.393,.943,-.975+i*.016]],.008,0xf5efb9,leaf,1,6);
  }
  f.set(-.333,.934,-.879,-.267,()=>{
    f.block(.08,.006,0,.123,.018,.024,black,rubber);
    f.slab(-.084,.002,0,.207,.004,.049,.009,nickel,steel);
  });
  for(const [x,c] of [[.133,0xd0a15c],[.491,0x769033]]){
    f.slab(x,.949,-.936,.326,.13,.324,.027,nickel,steel);
    f.slab(x,1.016,-.936,.334,.009,.337,.022,iron,steel);
    f.slab(x,1.022,-.936,.296,.007,.297,.024,c,leaf);
  }
  f.block(-.992,.916,-.826,.256,.064,.21,0xd3cab6,paint);
  f.block(-.938,.919,-.826,.012,.066,.214,0x385379,paint);
  // Insulated water urn and its spout at the short return.
  spun(f,-2.061,.948,-.357,[[0,.118],[.029,.121],[.04,.112],[.347,.112],[.355,.109],[.355,0]],nickel,steel,18);
  spun(f,-2.061,1.295,-.357,[[0,.115],[.028,.111],[.046,.078],[.046,0]],black,paint,16);
  f.pipe([[-2.061,1.132,-.261],[-2.061,1.133,-.196],[-2.061,1.097,-.19]],.017,iron,steel,5);
  f.block(-2.062,1.161,-.211,.037,.053,.014,vermilion,paint);
  cups(f,-2.085,.948,-.031,.047,5);
  // The rear service cabinets and vent are seen above the rail.
  f.set(0,0,-1.41,Math.PI,()=>{
    f.block(-1.514,1.57,.024,1.191,.815,.072,iron,steel);
    vent(f,-1.514,1.583,.062,1.105,.701,14,nickel);
    f.block(1.34,1.579,.013,.864,.775,.058,oak,timber);
    f.panel(1.34,1.579,.047,.719,.631,.005,card(1));
    f.pipe([[-.665,2.27,.03],[-.661,1.31,.045],[-.612,.51,.064],[-.347,.251,.061]],.025,nickel,steel,6);
  });
  stockpot(f);
}
