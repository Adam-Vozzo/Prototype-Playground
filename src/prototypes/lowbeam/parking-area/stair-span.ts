import { type Yard, sides, paint, steel, stone, rubber, lit, black, iron, nickel, amber } from '../freeway/waysides/joinery.ts';
import { plaza as a } from './plan.ts';
import { pierX, bearing, seat, frame, web, recess, zinc, plinth, warning, stud } from './stair-steel.ts';

const deck=a.top,c=a.median,s=a.bridgeWidth,b=a.width;
export const pitch=5.12,half=c-a.stairs+b;
const crosshead=bearing-.165;

// The support footprint matches the two 980 mm square collision boxes.
// Keep the rakers high where a box truck can pass beside the pier.
function island(f:Yard,z:number){
  f.block(0,crosshead-.224,z,4.735,.368,.436,web,paint);
  for(const k of sides){
    const x=k*2.03,X=k*pierX;
    plinth(f,x,z,0,.841,.925,.615);
    f.pipe([[x,.667,z],[x,crosshead-.334,z]],.251,web,paint,1,f.fine?16:8);
    f.pipe([[x,.677,z],[x,1.52,z]],.275,iron,rubber,1,f.fine?12:8);
    for(const h of [.819,1.224])
      f.pipe([[x,h,z],[x,h+.167,z]],.282,amber,paint,1,f.fine?12:8);
    if(f.fine){
      f.pipe([[x,1.447,z],[x,1.488,z]],.279,nickel,paint,1,12);
      f.pipe([[x,5.308,z],[x,5.521,z]],.289,recess,steel,1,12);
      for(const j of sides){
        f.block(x+j*.265,.805,z,.148,.258,.038,recess,steel);
        f.block(x,.805,z+j*.265,.038,.258,.148,recess,steel);
      }
    }
    for(const j of sides){
      f.pipe([[x,4.256,z],[X,5.548,z+j*1.942]],.144,frame,steel,1,f.fine?10:6);
      if(!f.fine)continue;
      f.block(X,5.486,z+j*1.94,.453,.098,.52,recess,steel);
      f.block(X,5.708,z+j*1.94,.631,.347,.046,frame,steel);
    }
    f.block(X,crosshead-.194,z,.296,.361,4.53,web,paint);
    for(const h of [.026,.375])f.block(X,crosshead-h,z,.715,.06,4.59,frame,steel);
    seat(f,X,z);
  }
}

function girders(f:Yard){
  const D=half*2-.036;
  for(const k of sides){
    const x=k*pierX;
    f.block(x,6.679,c,.108,1.074,D-.018,web,paint);
    f.block(x,bearing+.039,c,.591,.078,D,frame,steel);
    f.block(x,deck-.343,c,.537,.091,D,frame,steel);
    if(!f.fine)continue;
    // Splice packs sit between floor beams. Vertical stiffeners align with
    // the diaphragms below and break the long grazing reflection outside.
    for(let i=-7;i<=7;i++){
      const z=c+pitch*i;
      for(const j of sides)f.block(x+.139*j,6.661,z,.179,1.002,.029,frame,paint);
    }
    for(const j of sides)for(const bay of [1.5,3.5,5.5]){
      const z=c+pitch*j*bay;
      f.set(x,6.659,z,k*Math.PI/2,()=>{
        f.block(0,0,.074,.476,.941,.041,frame,steel);
        f.block(0,-.591,0,.561,.058,.536,recess,steel);
        for(const dir of sides)for(let row=-2;row<=2;row++)
          stud(f,dir*.156,row*.179,.095,1,.033);
      });
    }
  }
  for(let i=-7;i<=7;i++){
    const z=c+i*pitch;
    f.block(0,6.803,z,2*pierX-.1,.743,.076,web,paint);
    f.block(0,6.43,z,2*pierX-.094,.066,.261,frame,steel);
    if(!f.fine)continue;
    f.block(0,7.171,z,2*pierX-.094,.068,.244,frame,steel);
    for(const k of sides){
      f.block(k*1.591,6.801,z,.26,.596,.105,frame,paint);
      // Stagger the two wind ties above the cable carrier and collect
      // their ends in a cleat at the diaphragm. No mid-bay intersections.
      f.block(k*1.645,6.38,z,.198,.219,.146,recess,steel);
      if(i<7){
        const y=6.336+k*.038;
        f.pipe([[k*1.624,y,z],[-k*1.624,y,z+pitch]],.03,zinc,steel,1,6);
      }
    }
    f.block(.81,6.291,z,.427,.221,.05,recess,steel);
    f.block(.81,6.168,z,.431,.035,.058,frame,steel);
  }
  if(f.fine)for(const x of [.724,.879])
    f.pipe([[x,6.212,c-half+.244],[x,6.212,c+half-.244]],.047,zinc,steel,1,8);
  for(const k of sides){
    island(f,c+k*(c-a.row));
    const z=c+k*(half-.207);
    f.block(0,6.72,z,2*pierX,.993,.148,web,paint);
    f.block(0,6.236,z,2*pierX-.018,.067,.272,frame,steel);
    if(f.fine)f.block(.807,6.292,z,.509,.399,.266,iron,steel);
  }
}

// A slotted steel threshold overlaps the last pan. The road below curves
// away from the rigid span by about 110 mm at each mouth, in opposite
// directions. Give the plate enough bearing on both, without a lip.
function landing(f:Yard,bank:number){
  const z=c+bank*(c-a.stairs);
  f.set(0,0,z,bank<0?0:Math.PI,()=>{
    const inner=1.91,lip=bank<0?2.368:2.143;
    for(const k of sides){
      seat(f,pierX*k,0);
      // A return channel under each interrupted edge carries the corner
      // post back to the flange, outside the width of the tread pans.
      f.block(-2.233,deck-.189,k*1.265,.869,.376,.153,web,paint);
      f.block(-2.233,deck-.369,k*1.265,.884,.052,.188,frame,steel);
    }
    f.block((s-inner)/2,deck-.149,0,s+inner,.298,b*2,0x9c9380,stone);
    f.block(-1.981,deck-.254,0,.352,.433,2*b-.034,recess,steel);
    f.block(-(lip+inner)/2,deck-.017,0,lip-inner+.031,.044,2.238,zinc,steel);
    if(f.fine){
      for(let i=0;i<3;i++)f.block(-lip+.055+.041*i,deck+.007,0,.022,.006,2.204,iron,rubber);
      for(const k of sides){
        f.block(-1.97,deck-.27,k*1.119,.481,.484,.159,frame,steel);
        f.block(-2.157,deck+.072,k*1.235,.532,.167,.24,web,paint);
      }
      // Above the steel fascia a gutter turns down the outside of the
      // parapet. Each collector is centred on its curved apron standpipe.
      const x=bank<0?2.282:2.055,z=-.49;
      f.block(x,7.002,z,.241,.52,.251,recess,steel);
      f.pipe([[x,6.922,z],[x,6.708,z]],.088,zinc,steel,1,10);
      f.block(2.755,deck+3.332,z,.252,.222,.29,web,paint);
      f.pipe([[2.776,deck+3.302,z],[2.776,7.09,z],[2.752,6.99,z],[2.675,6.933,z],
        [2.589,6.908,z],[x,6.908,z]],.061,zinc,steel,1,10);
      for(const y of [deck+.072,deck+1.023,deck+3.102]){
        f.block(2.61,y,z,.309,.044,.073,recess,steel);
        f.pipe([[2.776,y-.036,z],[2.776,y+.036,z]],.076,iron,steel,1,10);
      }
    }
    warning(f,-1.603,deck,0);
  });
}

export function spanFloor(f:Yard){
  const d=2*(half-2*b);
  f.block(0,deck-.149,c,2*s,.298,d,0x9c9380,stone);
  girders(f);
  for(const k of sides){
    landing(f,k);
    // Terminate the side beam, raceway and light where the steps arrive.
    // The old full-length fascia ran through the last two risers.
    const len=2*(half-b),z=c-k*b,x=s*k;
    f.block(x,deck-.257,z,.132,.541,len-.012,web,paint);
    f.block(x+.078*k,deck-.46,z,.034,.057,len-.018,0x7be1d4,lit);
    if(!f.fine)continue;
    f.block(x,deck-.527,z,.223,.04,len-.028,frame,steel);
    f.block(x+k*.074,deck-.412,z,.087,.033,len-.035,zinc,steel);
    f.block(x,deck-.079,z,.188,.042,len-.023,frame,steel);
    f.block(x-k*.148,deck+.002,z,.141,.013,len-.026,0x555d5b,stone);
    for(let i=-7;i<=7;i++){
      const Z=c+pitch*i;
      // Short transverse outriggers carry the overhanging promenade.
      f.block(k*2.13,7.078,Z,.731,.362,.061,web,paint);
      f.block(k*2.13,6.911,Z,.747,.044,.181,frame,steel);
      f.block(x+k*.085,deck-.262,Z,.061,.424,.042,recess,steel);
    }
  }
  if(!f.fine)return;
  // Deck expansion seals over the pier lines, flanked by metal angles.
  for(const k of sides){
    const z=c+k*(c-a.row);
    f.block(0,deck+.002,z,2*s-.322,.009,.063,black,rubber);
    for(const j of sides)f.block(0,deck+.004,z+.047*j,2*s-.322,.011,.029,zinc,steel);
  }
}
