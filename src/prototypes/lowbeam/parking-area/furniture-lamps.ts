import { type Yard, sides, steel, paint, stone, rubber, lit, iron, black } from '../freeway/waysides/joinery.ts';
import { hazard, workPlate } from './lettering.ts';
import { flat, score, stud } from './furniture-stock.ts';
import { island } from './furniture-paving.ts';
import { refuges } from './plan.ts';

const zinc=0x949fa0, collar=0x4b5459, safety=0xe89123;

// The sleeve can flex above its clamped rubber foot. The two pale bands
// are reflective tape. Only the small upper marker is a light source.
function delineator(f:Yard,k:number){
  const z=k*2.056;
  if(!f.fine){
    f.turn(0,0,z,[[.156,.074],[.61,.063]],safety,paint,6);
    stud(f,0,.61,z,.065,.072,0xffdfa0,lit);
    return;
  }
  f.turn(0,0,z,[[.157,.129],[.174,.129],[.19,.084],[.223,.069]],0x333435,rubber,10);
  for(let j=0;j<3;j++){
    const a=j*Math.PI*2/3;
    stud(f,.102*Math.sin(a),.18,z+.102*Math.cos(a),.011,.01,zinc);
  }
  f.turn(0,0,z,[[.21,.067],[.251,.069],[.268,.059],[.61,.058]],safety,paint,10);
  for(const y of [.409,.518])f.turn(0,0,z,[[y,.0605],[y+.045,.0605]],0xf3edd6,paint,10);
  f.turn(0,0,z,[[.604,.062],[.619,.062]],iron,steel,10);
  f.turn(0,0,z,[[.619,.061],[.67,.061]],0xffdfa0,lit,10);
  f.turn(0,0,z,[[.67,.063],[.682,.063],[.69,.048],[.69,0]],0xc17124,paint,10);
  stud(f,0,.69,z,.009,.003,collar);
}

// A compact version of the four-anchor lighting column on Kobe's road
// details. The concrete fits between the radius stones even on a 580 mm
// island. Four welded webs land on the plate between the anchor nuts.
function footing(f:Yard){
  if(!f.fine){
    f.block(0,.237,0,.372,.19,.372,0x949491,stone);
    f.block(0,.35,0,.322,.046,.322,collar,steel);
    return;
  }
  flat(f,0,.162,0,.379,.379,0x45443d,rubber);
  f.slab(0,.241,0,.374,.173,.374,.024,0x999991,stone);
  f.slab(0,.331,0,.354,.017,.354,.018,0xb6b5ad,stone);
  f.block(0,.345,0,.318,.013,.318,0x565248,rubber);
  f.slab(0,.364,0,.334,.027,.334,.013,collar,steel);
  f.turn(0,0,0,[[.377,.113],[.393,.098]],0x70777a,steel);
  for(let i=0;i<4;i++)f.set(0,0,0,i*Math.PI/2,()=>{
    const x=.123,z=.123;
    // Silt around the washer and a short run down the casting.
    score(f,x-.025,.378,z,.064,.019,0x764e38,steel);
    stud(f,x,.378,z,.029,.005,0x66686a,steel,8);
    stud(f,x,.383,z,.022,.025,zinc);
    stud(f,x,.408,z,.012,.012,0x555958);
    if(i!==1){
      const u=i===0?.026:.017;
      f.quad([x-u,.325,.188],[x+u,.325,.188],[x+.006,.188+i*.027,.188],[x-.008,.192+i*.027,.188],0x8e7f71,stone);
    }
    for(const k of sides){
      const t=.006*k;
      f.quad([t,.377,.093],[t,.377,.158],[t,.48,.11],[t,.48,.093],0x657071,steel);
    }
    f.quad([-.006,.377,.158],[.006,.377,.158],[.006,.48,.11],[-.006,.48,.11],zinc,steel);
    flat(f,0,.48,.102,.012,.017,zinc,steel);
  });
}

function handhole(f:Yard){
  // Leave a rounded gasket projecting from the cylinder. The hinge,
  // lock and inspection plate are on the accessible face of the mast.
  f.pitch(0,.948,.082,-Math.PI/2,()=>{
    f.slab(0,0,0,.146,.04,.445,.029,0x383c3b,rubber);
    f.slab(0,-.021,0,.127,.014,.423,.023,0x7b898c,steel);
  });
  f.panel(0,.985,.111,.102,.05,0,hazard,.22);
  f.panel(0,.852,.111,.092,.036,0,workPlate,.19);
  for(const k of sides){
    f.disc(0,.948+.181*k,.114,.009,.007,iron,steel,6);
    f.block(-.066,.948+.128*k,.097,.014,.056,.024,collar,steel);
  }
  f.turn(0,0,0,[[1.362,.093],[1.397,.093]],0x586369,steel);
  f.turn(0,0,0,[[1.405,.093],[1.431,.093]],0xc1c1ad,paint);
  // Earth strap to the lug above the grout line.
  f.disc(.043,.641,.096,.021,.03,black,rubber,10);
  f.disc(.043,.641,.105,.014,.011,zinc,steel,6);
  f.pipe([[.043,.641,.098],[.043,.641,.12],[.046,.62,.127],[.055,.543,.114],[.069,.488,.116],[.069,.384,.136]],.007,0x47614c,rubber,1,6);
  stud(f,.069,.378,.136,.014,.012,0x9f8562);
}

function lantern(f:Yard,colour:number){
  if(!f.fine){
    f.block(0,.125,0,.5,.198,1.18,collar,steel);
    f.block(0,.018,0,.428,.052,1.012,colour,lit+2);
    return;
  }
  f.slab(0,.125,0,.514,.152,1.186,.093,0x626e71,steel);
  f.slab(0,.207,-.099,.437,.083,.921,.079,collar,steel);
  f.slab(0,.054,0,.497,.045,1.163,.081,black,rubber);
  f.slab(0,.021,0,.423,.054,1.013,.046,colour,lit+2);
  for(const k of sides){
    f.block(k*.071,-.004,0,.013,.017,1.012,0x7d8889,steel);
    for(const j of sides)f.block(k*.25,.088,j*.34,.026,.099,.065,zinc,steel);
  }
  for(let i=-3;i<=3;i++)f.block(i*.049,.25,.064,.022,.049,.517,0x727c7e,steel);
}

export function lamp(f:Yard,x:number,z:number,headX:number,headZ:number,h:number,colour:number){
  const reach=Math.hypot(headX-x,headZ-z),yaw=Math.atan2(headX-x,headZ-z);
  f.set(x,0,z,0,()=>{
    footing(f);
    f.turn(0,0,0,[[.373,.099],[1.4,.091],[h-.296,.051]],zinc,steel,f.fine?14:6);
    if(f.fine)handhole(f);
    // A triangular stay reaches farther up the long outreach over the
    // row. The horizontal tip and the light centre remain on the survey.
    f.set(0,h,0,yaw,()=>{
      const n=f.fine?8:6;
      const joint=reach*.56;
      const rise=reach>4?1.125:.79;
      f.pipe(f.fine?[[0,-.31,0],[0,-.134,0],[0,.006,.048],[0,.117,.168],[0,.14,.316],[0,.14,reach-.436]]:
        [[0,-.31,0],[0,.14,.08],[0,.14,reach-.436]],.05,zinc,steel,1,n);
      f.pipe([[0,-rise,.036],[0,.133,joint]],.031,collar,steel,1,n);
      if(f.fine){
        for(const y of [-rise,-.31])f.turn(0,0,0,[[y-.063,.062],[y+.048,.062]],collar,steel,10);
        for(const t of [joint,reach-.586])f.ring(0,.14,t-.079,.063,t+.061,.063,iron,steel,1,10);
        if(reach>4)f.pipe([[0,(.14-rise)/2,joint*.5],[0,.14,joint*.5]],.021,zinc,steel,1,6);
      }
      f.set(0,0,reach,0,()=>lantern(f,colour));
    });
  });
}

export function rowEnds(f:Yard,site:number){
  for(const {x,z,wide,long} of refuges){
    const t=-z,inner=Math.abs(t)<10;
    f.set(t,0,x,0,()=>{
      island(f,long,wide,site+7+(t<0?1:0)+(inner?2:0));
      for(const k of sides)delineator(f,k);
    });
    lamp(f,t,x,inner?Math.sign(t)*7.1:t,-12.65,7.26,inner?0xc3e6ff:0xffcb73);
  }
}
