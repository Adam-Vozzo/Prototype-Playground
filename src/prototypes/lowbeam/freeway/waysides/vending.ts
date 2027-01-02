import { Yard, type District, sides, timber, steel, paint, lit, rubber, glass,
  nickel, milk, opal, iron, blue, black, ash, oak } from './joinery.ts';
import { sign } from './lettering.ts';
import { flag, binMark } from './wrappers.ts';
import { cooler } from './dispensers.ts';
import { drink, vent, curtain } from './fitout.ts';
import { smokingStand } from './ashtray.ts';

function table(f:Yard,x:number){
  if(!f.fine){
    f.set(x,0,.016,0,()=>{
      for(let i=-2;i<=2;i++)f.block(0,.791,.152*i,2.22,.065,.14,i%2?ash:oak,timber);
      f.block(0,.37,0,1.488,.065,.05,iron,steel);
      for(const k of sides){
        for(const z of [.649,.836])f.block(0,.436,k*z,2.26,.069,.17,ash,timber);
        f.block(k*.744,.372,0,.092,.085,1.785,iron,steel);
        f.block(k*.744,.729,0,.091,.089,.755,iron,steel);
        for(const j of sides)f.pitch(k*.744,.38,j*.386,-.576*j,()=>f.block(0,0,0,.094,.908,.083,iron,steel));
      }
    });
  }else{
    f.pin(x-.32,.187,.824,.955,.044,milk,paint);
    f.pin(x-.32,.187,.947,.98,.047,black,rubber);
    drink(f,x+.31,-.122,.824,x>0?0:4);
    f.set(x+.13,.824,.119,.21,()=>{
      f.block(0,.002,0,.239,.004,.157,0xf0debf,paint);
      for(let j=0;j<6;j++)f.block(0,.0045,-.056+j*.021,.207,.001,.007,j%3?iron:0xa73723,paint);
    });
  }
}

export function vending(f:Yard,d:District){
  if(!f.fine){
    // A shallow mono-pitch shelter with steel knees and a corrugated
    // eave projects well past the cabinet doors.
    for(const k of sides){
      for(const z of [-1.267,1.04]){
        f.slab(k*2.54,.074,z,.274,.148,.272,.034,iron,steel);
        f.block(k*2.54,1.301,z,.112,2.444,.112,d.color,paint);
      }
      f.pitch(k*2.54,2.466,.02,-.068,()=>f.block(0,0,0,.109,.152,2.937,iron,steel));
      f.block(0,2.348,k*.944,5.17,.107,.126,d.color,paint);
    }
    f.pitch(0,2.556,.014,-.068,()=>{
      f.block(0,0,0,5.787,.064,2.984,0x83a5ad,glass);
      for(const k of sides)f.block(0,.022,k*1.488,5.865,.119,.087,d.color,paint);
    });
    f.block(0,2.291,.942,4.296,.041,.096,iron,steel);
    f.block(0,2.267,.941,4.21,.011,.065,opal,lit+1);
    for(const k of sides)f.block(k*1.069,2.291,.997,2.079,.023,.016,blue,lit);
    f.block(0,2.58,1.565,2.654,.596,.119,iron,paint);
    f.panel(0,2.58,1.638,2.584,.52,.037,sign(d),1.29,d.color);
    // An advertising pennant tied to the upright, clear of the doors.
    f.pipe([[2.54,2.199,1.103],[3.077,2.199,1.103]],.014,nickel);
    curtain(f,2.846,2.152,1.109,.426,1.463,flag);
    for(let i=0;i<2;i++){
      f.slab(-3.388+i*.512,.446,-.434,.475,.892,.536,.072,d.color,paint);
      f.slab(-3.388+i*.512,.89,-.434,.488,.124,.549,.07,nickel,steel);
      f.pin(-3.388+i*.512,-.425,.95,.977,.128,black,rubber);
    }
  }else{
    f.set(-2.28,0,.93,.22,()=>smokingStand(f));
    for(let i=0;i<2;i++){
      const x=-3.388+i*.512;
      f.panel(x,.711,-.151,.381,.143,.024,binMark(i),.53);
      f.block(x,.505,-.156,.452,.019,.026,nickel,steel);
      vent(f,x,.113,-.161,.36,.079,3,iron);
      f.turn(x,.945,-.425,[[0,.135],[.032,.136],[.039,.111],[.014,.099]],nickel,steel,20);
    }
    for(const k of sides){
      f.block(k*1.011,2.465,1.405,.054,.107,.354,nickel,steel);
      f.block(k*2.491,2.113,1.099,.078,.252,.019,iron,steel);
      for(const j of sides)f.disc(k*2.492,2.118+.094*j,1.116,.014,.018,nickel,steel,8);
      f.block(k*2.542,1.142,-1.175,.051,2.156,.044,nickel,steel);
    }
    f.pipe([[-2.492,2.231,-1.2],[-2.492,2.378,.38],[-2.492,2.31,.948],[-2.108,2.273,.948]],.016,black,rubber,5);
    f.block(-2.494,1.248,-1.087,.124,.429,.167,iron,steel);
    for(const x of [2.659,2.845,3.033])f.block(x,2.179,1.101,.036,.073,.031,milk,paint);
    for(let i=-6;i<=6;i++)f.pitch(i*.437,2.612,.014,-.068,()=>f.block(0,0,0,.048,.101,2.976,nickel,steel));
    for(const k of sides){
      f.pipe([[2.54*k,1.833,1.04],[2.54*k,2.467,.44]],.035,iron);
      f.pipe([[2.54*k,1.833,-1.267],[2.54*k,2.334,-.723]],.035,iron);
    }
  }
  for(let i=0;i<4;i++)cooler(f,i);
  table(f,4.728);table(f,-5.04);
}
