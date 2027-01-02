import { type Yard, sides, paint, steel, rubber, stone, amber, nickel, black, iron } from '../freeway/waysides/joinery.ts';
import { advert, directions, hazard, workPlate } from './lettering.ts';
import { plaza as a } from './plan.ts';
import { bearing, drain, frame, plinth, recess, stud, web, zinc } from './stair-steel.ts';

// The 3.2 m tapered ramp passes under the high end of the stairs. Set the
// post centres back by half a shoe so both tapers clear the return rails.
const crossing=-(a.underStart+a.underEnd)/2,left=-a.underEnd-.084,right=-a.underStart+.084;
function barrier(f:Yard){
  const start=-12.81,end=2.31,z=a.width;
  for(const k of sides)for(const [from,to,bays] of [[start,left,4],[right,end,3]]){
    const spacing=(to-from)/bays;
    for(const h of [.584,1.11])f.pipe([[from,h,z*k],[to,h,z*k]],h>1?.032:.023,zinc,steel,1,6);
    for(let i=0;i<=bays;i++){
      const x=from+i*spacing;
      const corner=(i===bays&&to===left)||(i===0&&from===right);
      const top=corner&&k>0?3.465:1.124;
      f.block(x,(top+.159)/2,z*k,corner?.091:.066,top-.159,corner?.091:.066,web,paint);
      if(!f.fine)continue;
      f.block(x,.187,z*k,.166,.065,.146,iron,steel);
      const r=corner?.098:.073;
      f.block(x,1.013,z*k,r,.069,r,corner?amber:nickel,paint);
      if(i!==bays)f.block(x+spacing/2,.325,z*k,spacing-.059,.019,.02,iron,steel);
      if(corner&&k>0){
        f.block(x,.253,z*k,.117,.112,.117,recess,steel);
        f.block(x,2.979,z*k,.107,.41,.107,frame,steel);
        for(const j of sides)stud(f,x,2.979+j*.143,z+.054,1);
      }
    }
  }
  for(const x of [left,right,end]){
    for(const h of [.584,1.11])f.pipe([[x,h,-z],[x,h,z]],.028,zinc,steel,1,6);
    if(f.fine){
      f.block(x,.64,0,.065,.962,.065,web,paint);
      f.block(x,.187,0,.166,.065,.151,iron,steel);
      f.block(x,.325,0,.018,.021,z*2,iron,steel);
    }
  }
  if(!f.fine)return;
  // Close the low-headroom part of the wedge with open steel bars.
  // Each wire is cut at the underside. Keep it out of the main sightline.
  for(const k of sides){
    const Z=(a.width-.024)*k;
    const high=(x:number)=>.16+(x+a.base)*(a.top-.16)/(a.base-a.landing)-.34;
    for(let i=k<0?0:2;i<9;i++){
      const x=-14.52+i*.207;
      const h=high(x);
      f.block(x,(h+.169)/2,Z,.016,h-.169,.019,web,steel);
    }
    const foot=k<0?-14.52:-14.106;
    f.block((foot+start)/2,.188,Z,start-foot,.046,.038,recess,steel);
    f.pipe([[foot,high(foot),Z],[start,high(start),Z]],.021,web,steel,1,6);
    for(const x of [foot,start])f.block(x,high(x),1.218*k,.051,.043,.228,web,steel);
  }
}

// Lockable isolation box for the illuminated direction sign. The cable
// climbs the outboard face of the left jamb, clear of the pedestrian cut.
function isolator(f:Yard){
  const z=a.width;
  f.set(left-.17,1.41,z,0,()=>{
    f.slab(0,0,0,.284,.416,.163,.018,0x657779,paint);
    f.block(0,0,.084,.273,.403,.014,black,rubber);
    f.block(0,0,.096,.261,.389,.021,0x98a6a4,paint);
    f.block(0,.214,.018,.318,.019,.214,zinc,steel);
    f.panel(.012,.079,.109,.14,.066,0,hazard,.235);
    f.panel(.012,-.081,.109,.128,.049,0,workPlate,.265);
    for(const k of sides)f.block(-.139,.119*k,.088,.024,.064,.039,iron,steel);
    stud(f,.102,0,.107,1,.016,iron);
    f.pipe([[0,-.21,0],[0,-.275,0],[.025,-.302,0],[.068,-.302,0],[.115,-.316,0],
      [.139,-.35,0]],.016,black,rubber,1,8);
    f.pipe([[0,.219,0],[0,.26,0],[.033,.292,0],[.091,.322,0],[.106,.352,0],
      [.106,1.871,0],[.123,1.934,0],[.181,1.978,0],[.45,1.978,0]],.015,zinc,steel,1,8);
    for(const y of [.536,1.265,1.77])f.block(.12,y,0,.069,.028,.058,iron,steel);
  });
}

function signs(f:Yard){
  const z=a.width;
  if(f.fine)isolator(f);
  // Keep the tactile lead-in clear. The underside of this sign is
  // 2.56 m above the finished pavement on both approaches.
  f.set(crossing,3.108,z+.083,0,()=>{
    for(const h of [-.292,.292])f.block(0,h,-.096,right-left+.062,.071,.062,frame,steel);
    f.slab(0,0,0,2.83,.74,.129,.037,iron,steel);
    f.panel(0,0,.08,2.69,.613,.024,directions,1.09,recess);
    if(!f.fine)return;
    f.block(0,.379,.021,2.876,.028,.211,zinc,steel);
    for(const h of [-.207,.207]){
      f.block(0,h,-.076,2.6,.05,.043,zinc,steel);
      for(const k of sides)stud(f,1.376*k,h,.065,1,.014);
    }
  });
  // The poster is clamped to the pier, with a return frame and rain hood.
  f.set(1.55,2.73,z+.012,0,()=>{
    for(const h of [-.527,.527]){
      f.block(.138,h,-.704,.087,.092,1.2,recess,steel);
      f.block(0,h,-.119,1.443,.091,.12,zinc,steel);
    }
    f.slab(0,0,0,1.673,1.715,.154,.043,recess,steel);
    f.panel(0,0,.087,1.54,1.57,.022,advert,1.16);
    if(!f.fine)return;
    f.block(0,.866,.052,1.75,.037,.291,frame,steel);
    for(const k of sides){
      f.block(k*.796,0,.078,.03,1.61,.029,zinc,steel);
      f.block(k*.687,-.815,.086,.136,.023,.042,black,rubber);
    }
  });
}

// Same pair of shoes on both banks. The last 1.69 m of the kerbed apron
// projects to 1.78 m on the straight deck above in the Tern road survey.
export function abutment(f:Yard){
  f.set(0,0,a.stairs,0,()=>{
    const top=bearing-.163;
    for(const k of sides){
      const x=k*1.69;
      plinth(f,x,0,.16,.902,.959,.536);
      f.pipe([[x,.59,0],[x,top-.51,0]],.237,web,paint,1,f.fine?16:8);
      f.pipe([[x,top-.692,0],[x,top-.467,0]],.3,recess,steel,1,8);
      f.pipe([[x,top-1.724,0],[x-k*.97,top-.471,0]],.089,frame,steel,1,8);
      if(!f.fine)continue;
      for(const j of sides){
        f.block(x+j*.218,.71,0,.119,.269,.028,frame,steel);
        f.block(x,.71,j*.218,.028,.269,.119,frame,steel);
        f.block(x+j*.313,top-.26,0,.034,.463,.661,frame,steel);
      }
      f.pipe([[x,.599,0],[x,.819,0]],.25,frame,steel,1,12);
    }
    // A true plate girder cap, with both bearings directly over the columns.
    f.block(0,top-.275,0,4.278,.496,.278,web,paint);
    for(const y of [top-.031,top-.521])f.block(0,y,0,4.41,.075,.744,frame,steel);
    if(f.fine){
      for(const k of sides){
        f.block(2.132*k,top-.267,0,.061,.466,.692,frame,steel);
        f.block(1.69*k,top-.267,.16,.519,.425,.047,frame,steel);
        for(const dx of sides)for(const dy of sides)stud(f,1.69*k+dx*.17,top-.27+dy*.13,.184,1,.028);
      }
      // Gutter stack. The elbow clears the bearing and turns into a
      // trapped gully beside the shoe. Upper collector lives on the span.
      const X=2.043,Z=-.49;
      f.pipe([[2.166,6.84,Z],[2.166,6.505,Z],[2.135,6.424,Z],[X,6.33,Z],
        [X,.521,Z],[X,.389,Z-.031],[X,.33,Z-.132],[X,.297,Z-.281]],.067,zinc,steel,1,10);
      for(const y of [.91,2.66,4.4,5.51]){
        f.block(1.902,y,-.28,.347,.033,.391,recess,steel);
        f.pipe([[X,y-.028,Z],[X,y+.028,Z]],.078,iron,steel,1,10);
      }
      f.block(X,.174,Z-.32,.241,.041,.488,0x666b66,stone);
      drain(f,X,.195,Z-.337,.426);
    }
    barrier(f);
    signs(f);
  });
}
