import { Yard, iron, amber, nickel, black, paint, steel, stone, lit, timber, oak, sides } from '../freeway/waysides/joinery.ts';
import { plaza as a } from './plan.ts';
import { advert, club, directions } from './lettering.ts';

const frame=0x416b70,soffit=0xe1c596,teal=0x0a4146,blue=0x91ffe6;
const length=a.median-a.stairs+a.width;
const deck=a.top;
const post=a.stairs+a.width;
const stairCount=42,run=(a.base-a.landing)/stairCount,rise=(deck-.16)/stairCount;
export function stairs(f:Yard){
  const z=a.stairs;
  // The oblique web runs from the underside of the platform to the top
  // landing. Each tread sits on it with a folded yellow nosing.
  for(let i=1;i<=stairCount;i++){
    const x=-a.base+run*(i-.5),y=.16+rise*i;
    f.block(x,y-rise*.76,z,run+.006,rise*1.52,a.width*2,0x97968c,stone);
    if(f.fine){
      f.block(x-run*.5+.016,y-.006,z,.048,.029,a.width*2-.055,i%7?nickel:amber,paint);
      f.block(x-run*.5+.067,y+.003,z,.029,.011,a.width*2-.08,iron,steel);
    }
  }
  for(const k of sides){
    const edge=z+k*a.width;
    f.pipe([[-a.base,.15,edge],[-a.landing,deck-.23,edge]],.187,teal,paint,1,6);
    f.pipe([[-a.base,.16,edge],[-a.landing,deck-.24,edge]],.102,frame,steel,1,6);
    f.block(-a.base-.2,1.03,edge,.45,.067,.071,nickel,steel);
    for(const h of [.43,1.05])f.pipe([[-a.base,h+.16,edge],[-a.landing,deck+h,edge]],h>.9?.039:.025,nickel);
    for(let i=0;i<=42;i+=3){
      const bottom=.16+rise*i,x=-a.base+run*i;
      f.block(x,bottom+.412,edge,.063,1.29,.075,frame,steel);
      if(!(i%6))f.block(x,bottom+.35,edge-.035*k,.26,.059,.014,0xffdc93,lit);
    }
    // Keep the stairwell enclosed at ground level. A perforated skirt
    // terminates against the concrete jamb of the bridge.
    for(let i=4;i<=15;i++){
      const x=-a.base+(i-.5)*(a.base-a.landing)/15;
      const h=(i-1)*(deck-.16)/15;
      f.block(x,h*.5+.14,edge,(a.base-a.landing)/15-.021,h,.083,i%2?frame:teal,paint);
    }
    f.block(-1.92,4,edge,.56,7.72,.27,0x8f9895,stone);
  }
  f.block(-1.81,3.81,z,.84,7.45,2*a.width-.1,0x6b7775,stone);
  f.block(1.55,3.78,z,.85,7.28,2*a.width,0x77847f,stone);
  // Face the stairs and the cars, with a visible wayfinding blade.
  f.set(-4.83,1.97,post+.08,0,()=>{
    f.block(0,0,0,2.81,.77,.11,iron,steel);
    f.panel(0,0,.061,2.69,.613,.018,directions,1.09,teal);
  });
  f.set(1.55,2.73,post+.035,0,()=>{
    f.block(0,0,0,1.68,1.72,.106,teal,steel);
    f.panel(0,0,.067,1.54,1.57,.021,advert,1.16);
  });
  f.block(0,6.89,z,4.65,.67,3.06,0x7f8c85,stone);
  for(const x of [-1.55,1.55])f.block(x,7.25,z,.71,.25,2.73,black,steel);
  f.block(-2.31,deck-.22,z,.42,.44,2*a.width,0x888480,stone);
}

// One roof, two balconies. Neither the near nor return bank adds another
// span. Long beams sit on the stair cores and the two parking islands.
export function overpass(f:Yard){
  const c=a.median,s=a.bridgeWidth,b=a.width;
  f.block(0,deck-.215,c,2*s,.43,2*length,0xa98c69,stone);
  f.block(0,deck-.476,c,2*s-.2,.105,2*length-.15,teal,steel);
  for(const dir of sides){
    const x=s*dir;
    f.block(x,deck-.27,c,.19,.594,2*length,frame,paint);
    f.block(x+.09*dir,deck-.46,c,.034,.067,2*length,0x7be1d4,lit);
    f.block(x*.74,deck-.97,c,.39,.92,2*length,teal,steel);
    for(const h of [-.564,-1.425])f.block(x*.74,deck+h,c,.57,.08,2*length,frame,steel);
    f.block(x,deck+3.29,c,.42,.41,length*2+.61,teal,paint);
    f.block(x,deck+3.5,c,.63,.13,length*2+.63,frame,steel);
    f.block(x+.227*dir,deck+3.184,c,.038,.048,length*2+.57,blue,lit);
    const lo=c-length+(dir<0?2*b:0),hi=c+length-(dir>0?2*b:0);
    for(const h of [.11,.433,1.074]){
      f.block(x,deck+h,(lo+hi)/2,.105,h<.3?.195:.062,hi-lo,h>1?oak:frame,h>1?timber:steel);
    }
    for(let i=0;i<79;i++){
      const z=lo+(hi-lo)*(i+.5)/79;
      f.block(x,deck+.57,z,.052,1.03,.047,nickel,steel);
      if(f.fine)for(let j=1;j<=3;j++){
        const zz=z+j*.235;
        f.block(x,deck+.596,zz,.028,.86,.019,frame,steel);
      }
    }
    // This face looks down the carriageway. The long lettering is carried
    // by the eaves, above the eye of a visitor leaning over the handrail.
    f.set(x+dir*.21,deck+3.799,c,dir*Math.PI/2,()=>{
      f.slab(0,0,0,11.62,2.16,.346,.09,black,steel);
      f.panel(0,0,.194,11.37,2.01,.046,club,1.55,teal);
      f.block(0,-1.07,.142,11.34,.064,.13,0xff9c27,lit);
      for(const z of sides)for(let i=0;i<3;i++)
        f.block(z*(6.04+.45*i),0,0,.245,1.88-i*.46,.125,i===2?0x57a6aa:blue,lit);
    });
    for(const n of sides){
      const z=c+n*length;
      f.block(x*.94,deck+1.56,z,.22,3.18,.22,teal,steel);
      for(const h of [.17,1.07])f.block(0,deck+h,z,s*2,.124,.117,h>1?oak:iron,h>1?timber:steel);
      for(let j=-8;j<9;j++)f.block(j*.29,deck+.57,z,.069,.92,.069,frame,steel);
    }
  }
  f.block(0,deck+3.39,c,5.47,.237,2*length+.46,soffit,paint);
  f.block(0,deck+3.65,c,5.57,.244,2*length+.74,0x54696b,steel);
  for(let i=-7;i<=7;i++){
    const z=c+i*5.12;
    f.block(0,deck-.99,z,4.08,.838,.125,frame,steel);
    f.block(0,deck+3.12,z,5.16,.272,.168,frame,paint);
    f.block(0,deck+2.94,z,2.29,.105,.262,iron,steel);
    f.block(0,deck+2.878,z,2.18,.038,.192,0xffe2aa,lit+1);
    for(const dir of sides){
      const x=dir*(s-.033);
      f.block(x,deck+1.51,z,.164,3.14,.156,frame,steel);
      f.pipe([[x,deck+2.4,z],[.72*x,deck+3.092,z]],.085,frame,steel,1,6);
      f.block(x,deck+.275,z,.213,.55,.258,teal,paint);
      if(i<7)f.pipe([[x,deck+1.185,z],[x,deck+3.06,z+5.12]],.048,0xc6ceb8,steel,1,6);
      if(f.fine)for(const dx of [-.41,.41])f.block(dx*x,deck+3.188,z+2.48,.062,.098,4.95,oak,timber);
    }
  }
  for(const k of sides){
    // Stanchions in the blank section between parking rows. Leave a clear
    // sightline along the zebra, including under the diagonal struts.
    const z=c+k*(a.median-a.row);
    for(const dx of sides){
      const x=2.03*dx;
      f.block(x,.422,z,.66,.858,.94,0xa0a19b,stone);
      f.block(x,3.43,z,.44,5.31,.65,teal,paint);
      for(const y of [.61,.91,1.21])f.block(x,y,z,.494,.137,.704,amber,paint);
      for(const j of sides)f.pipe([[x,3.98,z],[x,5.97,z+j*2.29]],.242,frame,steel,1,6);
    }
    f.block(0,5.986,z,4.82,.33,5.35,frame,steel);
  }
}
