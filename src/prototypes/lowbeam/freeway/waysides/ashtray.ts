import { type Yard, black, iron, milk, nickel, paint, rubber, steel } from './joinery.ts';
import { spun } from './fitout.ts';

const red=0xb92719, stainless=0xd9dfdc;

// Pressed steel insert with a rolled lip. The grate sits below the lip so
// the dark drop chamber is visible through the slots from standing height.
function insert(f:Yard,h:number){
  spun(f,0,0,0,[[0,.06],[.003,.075],[.008,.0785],[h-.009,.0785]],nickel,steel,24);
  spun(f,0,h,0,[[-.009,.0785],[-.005,.082],[-.001,.081],[0,.077],[-.003,.073],
    [-.012,.072],[-.018,.059],[-.018,.046]],stainless,steel,24);
  spun(f,0,h,0,[[-.018,.046],[-.021,.045],[-.049,.042],[-.049,0]],black,steel,24);
  for(let i=-2;i<=2;i++){
    const x=i*.017;
    f.block(x,h-.022,0,.008,.006,2*Math.sqrt(.046**2-x*x),i===0?iron:nickel,steel);
  }
}

// Enamel pictogram turned toward the queue. No lettering or extra atlas.
function badge(f:Yard,depth=.004){
  f.pitch(0,0,.002-depth/2,Math.PI/2,()=>f.slab(0,0,0,.065,depth,.055,.007,milk,paint));
  f.block(-.004,-.009,.0025,.036,.007,.001,black,paint);
  f.block(.019,-.009,.0025,.005,.007,.001,red,paint);
  f.pipe([[.019,-.001,.003],[.016,.006,.003],[.006,.01,.003],[.004,.018,.003]],.0018,black,paint,5,6);
}

// The tapered red stand holds a 157 mm liner, like the round MiSEL
// receptacles at outdoor smoking areas. Keep the weighted foot within
// the shelter and clear of its left column shoe on both Tern banks.
export function smokingStand(f:Yard){
  f.slab(0,.016,0,.17,.032,.17,.017,black,rubber);
  f.slab(0,.033,0,.159,.012,.159,.012,iron,steel);
  for(let i=0;i<4;i++)f.set(0,0,0,i*Math.PI/2,()=>{
    f.quad([-.073,.039,.073],[.073,.039,.073],[.042,.8,.042],[-.042,.8,.042],red,paint);
    f.pipe([[.073,.039,.073],[.042,.8,.042]],.003,iron,steel,1,6);
  });
  f.pitch(0,.643,.049,-.041,()=>badge(f));
  f.slab(0,.804,0,.092,.014,.092,.009,iron,steel);
  spun(f,0,.811,0,[[0,.033],[.018,.033],[.02,.081],[.033,.081],[.033,.077]],black,steel,20);
  f.set(0,.837,0,0,()=>insert(f,.183));
}

export function counterTray(f:Yard){
  spun(f,0,0,0,[[0,.08],[.004,.085],[.01,.085],[.011,.065]],black,rubber,24);
  f.set(0,.011,0,0,()=>insert(f,.0975));
  spun(f,0,0,0,[[.018,.077],[.021,.08],[.087,.08],[.09,.078]],red,paint,24);
  // Back the plate into the curve so even the corners touch the sleeve.
  f.set(0,.054,.08,0,()=>badge(f,.012));
}
