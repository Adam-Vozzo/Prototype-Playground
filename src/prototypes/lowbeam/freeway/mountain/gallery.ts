import { Yard,ash,black,iron,lit,nickel,opal,paint,rubber,sides,steel,stone,timber } from '../waysides/joinery.ts';
import { signs } from './panels.ts';
import { crown,lookout as t,stairEnd } from './lookout.ts';
import { fieldGlasses } from './glasses.ts';

const zinc=0x859497,blue=0x35595c,footing=0x81807a;
const cedar=[0x966545,0x9e6947,0x996d4c,0x956044,0xa16c4d,0x855842,0x8b5f42];
const mid=(a:number,b:number)=>(a+b)/2;

// A narrow path across the crest keeps the shore hidden until the last
// riser. The wider, outer platform rests on two braced bents in the slope.
export function seaRail(f:Yard){
  f.set(t.s,0,0,0,()=>{
    landing(f);
    flight(f);
    deck(f,stairEnd,t.landing,t.width,1);
    deck(f,t.landing,t.front,t.half,3);
    for(const s of sides){
      railing(f,s*t.width,stairEnd,s*t.width,t.landing,6);
      railing(f,s*t.half,t.landing,s*t.half,t.front,6);
      railing(f,s*t.width,t.landing,s*t.half,t.landing,3);
    }
    railing(f,-t.half,t.front,t.half,t.front,8);
    fieldGlasses(f);
  });
}

function landing(f:Yard){
  // Chamfer the sill down into the road, between the two cable ends.
  const r=t.width+.115;
  for(const s of sides){
    const u=s*r;
    f.quad([u,-.55,t.lip],[u,.002,t.lip],[u,t.base,7.1],[u,-.55,7.1],footing,stone);
    const x=1.026*s;
    f.pin(x,5.31,-.047,.047,.139,iron);
    f.pin(x,5.31,.035,.787,.078,0xdc792d,paint,f.fine?12:6);
    for(const y of [.45,.62])f.pin(x,5.31,y,y+.094,.079,0xd4b06d,22);
    f.pin(x,5.31,.775,.805,.082,black,rubber);
    f.pin(x,5.31,.806,.842,.076,opal,lit);
    if(f.fine)for(const a of sides)for(const b of sides)f.pin(x+a*.073,5.31+b*.073,.047,.064,.015,nickel,steel,6);
  }
  f.quad([-r,.002,t.lip],[r,.002,t.lip],[r,t.base,7.1],[-r,t.base,7.1],0xa9a295,stone);
  f.block(0,t.base-.345,7.55,r*2,.69,.9,0xaca89d,stone);
  if(f.fine){
    for(let i=0;i<10;i++){
      const x=(i-4.5)*.294;
      f.block(x,t.base+.004,7.454,.291,.008,.293,0xc8913c,paint);
      for(let j=-2;j<=2;j++)for(let k=-1;k<=1;k++)f.block(x+j*.055,t.base+.011,7.45+k*.076,.023,.007,.03,ash,paint);
    }
  }
  f.set(-2.42,0,7.4,Math.PI,()=>{
    f.slab(0,-.18,0,.47,.64,.47,.06,footing,stone);
    f.pin(0,0,.13,.205,.152,zinc);
    f.pin(0,0,.2,2.99,.06,zinc);
    f.block(0,2.37,.111,1.506,1.179,.136,iron,steel);
    f.panel(0,2.37,.198,1.459,1.126,.021,signs.lookout,.686,blue);
    if(f.fine){
      f.slab(0,2.96,.158,1.55,.052,.233,.023,blue,steel);
      f.block(0,2.916,.233,1.314,.049,.041,opal,lit);
      for(const s of sides)f.block(0,2.37+s*.424,.017,1.358,.043,.072,zinc,steel);
    }
  });
}

function flight(f:Yard){
  const run=stairEnd-t.foot;
  for(let i=0;i<t.steps;i++){
    const y=t.base+(i+1)*t.rise,z=t.foot+i*t.tread;
    f.block(0,y-.034,z+t.tread*.5,3.08,.068,t.tread-.006,cedar[(i*3)%7],timber);
    if(!f.fine)continue;
    f.block(0,y-.092,z+.04,3.05,.136,.018,iron,steel);
    f.block(0,y-.009,z+.014,3.08,.029,.041,zinc,steel);
    f.block(0,y+.003,z+.058,2.993,.007,.036,black,rubber);
    for(const x of sides)f.block(x*1.33,y+.005,z+.067,.25,.009,.109,0xdbb471,paint);
  }
  for(const s of sides){
    const x=s*t.width;
    f.pitch(x,mid(t.base,crown)-.068,mid(t.foot,stairEnd),-Math.atan2(crown-t.base,run),()=>{
      const length=Math.hypot(crown-t.base,run);
      f.block(0,0,0,.096,.331,length+.18,blue,paint);
      for(const a of sides)f.block(0,a*.152,0,.166,.035,length+.18,zinc,steel);
    });
    for(let i=0;i<=t.steps;i+=4){
      const y=t.base+i*t.rise,z=t.foot+i*t.tread;
      if(i<t.steps)f.pin(x,z,y-.13,y+1.094,.039,zinc);
      if(i%8===0||i===t.steps)f.pin(x,z,-.4,y-.127,.094,iron);
      if(i<t.steps)light(f,x,y,z,s);
      if(f.fine){
        f.slab(x,y+.126,z,.165,.082,.176,.025,iron,steel);
        f.pin(x,z,y+1.028,y+1.079,.05,blue,paint);
      }
    }
    f.pin(x,6.61,-.42,t.base+1.066,.042,zinc);
    for(const h of f.fine?[.42,.711,1.066]:[1.066]){
      f.pipe([[x,h+t.base,6.61],[x,h+t.base,t.foot],[x,h+crown,stairEnd]],
        h===1.066?.042:.013,h===1.066?nickel:zinc,steel,1,f.fine?8:4);
    }
  }
}

function light(f:Yard,x:number,y:number,z:number,side:number){
  f.block(x-side*.043,y+.393,z,.097,.19,.146,iron,paint);
  f.block(x-side*.098,y+.369,z,.017,.067,.111,0xffd180,lit);
  if(f.fine){
    f.slab(x-side*.059,y+.47,z,.157,.056,.166,.017,blue,paint);
    f.block(x-side*.104,y+.429,z,.021,.059,.157,black,paint);
  }
}

function deck(f:Yard,start:number,end:number,r:number,pairs:number){
  const length=end-start;
  const count=f.fine?Math.ceil(length/.217):1;
  for(let i=0;i<count;i++){
    const z=start+length*(i+.5)/count;
    f.block(0,crown-.04,z,r*2+.112,.08,length/count-(f.fine?.006:0),cedar[i*5%7],timber);
  }
  const span=(r-.16)/pairs;
  for(let i=-pairs;i<=pairs;i++){
    f.block(i*span,crown-.203,mid(start,end),.18,.251,length,iron,steel);
    if(f.fine)f.block(i*span,crown-.325,mid(start,end),.262,.04,length,blue,paint);
  }
  for(const s of sides){
    f.block(r*s,crown-.153,mid(start,end),.16,.243,length,blue,paint);
    f.block(r*s,crown-.025,mid(start,end),.176,.052,length,zinc,steel);
  }
  const outer=r===t.half;
  const run=outer?[start+.6,end-.87]:[start+.21,mid(start,end),end-.88];
  for(const z of run){
    f.block(0,crown-.513,z,r*2+.31,.383,.39,blue,paint);
    for(const s of sides){
      const x=(r-.37)*s,outerFeet=outer&&z>end-1,base=outerFeet?-4.53:-.186;
      const bottom=base-.78;
      f.block(x,mid(bottom,crown-.72),z,.33,crown-.72-bottom,.33,iron,steel);
      f.slab(x,crown-.704,z,.496,.094,.472,.044,zinc,steel);
      f.pipe([[x,crown-1.876,z],[x-s*(outer?2.21:.85),crown-.572,z]],.106,blue,paint,1,5);
      if(f.fine){
        f.block(0,crown-.503+s*.171,z,r*2+.34,.045,.56,zinc,steel);
        f.slab(x,base-.129,z,.696,1.34,.671,.079,footing,stone);
      }
    }
  }
}

function railing(f:Yard,x:number,z:number,u:number,v:number,n:number){
  const r=crown,side=Math.sign(x);
  for(let i=1;i<=n;i++){
    if(i===n&&x!==u&&z===t.front)continue; // The front rail shares its end posts.
    const dx=x+i*(u-x)/n,dz=z+i*(v-z)/n;
    f.pin(dx,dz,r-.101,r+1.104,.039,zinc,steel,f.fine?8:4);
    if(x===u&&i%3===2)light(f,dx,r,dz,side);
    if(f.fine){
      f.slab(dx,r+.034,dz,.151,.075,.155,.017,iron,steel);
      f.pin(dx,dz,r+1.034,r+1.078,.051,blue,paint);
      if(x===u&&i!==n)for(const s of sides)f.pin(dx+s*.05,dz,r+.069,r+.095,.013,nickel,steel,6);
    }
  }
  if(x===u&&z===stairEnd)f.pin(x,z,r-.106,r+1.099,.039,zinc);
  for(const h of f.fine?[.176,.365,.554,.743,.932,1.074]:[.554,1.074]){
    const top=h>1;
    f.pipe([[x,r+h,z],[u,r+h,v]],top?.039:.009,top?nickel:zinc,steel,1,top&&f.fine?8:4);
  }
}
