import { type Yard, sides, steel, paint, timber, lit, nickel, iron, black } from '../freeway/waysides/joinery.ts';
import { plaza as a } from './plan.ts';
import { club } from './lettering.ts';
import { flight } from './stair-flight.ts';
import { abutment } from './stair-piers.ts';
import { half, pitch, spanFloor } from './stair-span.ts';
import { frame, web, recess, zinc, stud } from './stair-steel.ts';

// One assembly per curved bank. The roof and bridge below are placed once
// in the rigid road frame. Only the slip plates and rail sockets overlap.
export function stairs(f:Yard){
  flight(f);
  abutment(f);
}

// Carry the wood rail inside the roof posts. A hand can follow the grip
// without crossing a column, including at the two central viewing bays.
const c=a.median,deck=a.top,side=a.bridgeWidth-.151,column=a.bridgeWidth+.026,blue=0x91ffe6;
const ends=half-.059;

// Run a continuous rounded timber grip over a steel guard. Pickets pass
// into the two rails, so the cut ends need no caps. The close traffic view
// looks along the arris and across the butt joints between lengths.
function parapet(f:Yard,x:number,z:number,length:number,yaw=0){
  f.set(x,deck,z,yaw,()=>{
    const edge=length/2,n=Math.ceil(length/1.69),pitch=length/n;
    f.block(0,.087,0,.131,.182,length,web,paint);
    f.block(0,.229,0,.061,.052,length,frame,steel);
    f.block(0,1.054,0,.074,.061,length,recess,steel);
    if(f.fine){
      const profile=[[0,1.084],[.042,1.084],[.053,1.101],[.05,1.125],[.031,1.139],[0,1.143]];
      for(const k of sides)for(let i=1;i<profile.length;i++){
        const [u,v]=profile[i-1],[U,V]=profile[i];
        f.quad([k*u,v,-edge],[k*U,V,-edge],[k*U,V,edge],[k*u,v,edge],0xa46a43,timber);
      }
      for(const k of sides)f.block(0,1.11,k*(edge-.025),.116,.077,.061,zinc,steel);
      for(let i=1;i<n;i+=2)f.block(0,1.111,-edge+i*pitch,.109,.07,.026,iron,steel);
      const steps=Math.ceil(pitch/.144);
      for(let i=1;i<steps*n;i++){
        if(i%steps===0)continue;
        const q=i*pitch/steps-edge;
        for(const k of sides){
          const d=k*.011;
          f.quad([d,.249,q-.012],[d,.249,q+.012],[d,1.029,q+.012],[d,1.029,q-.012],zinc,steel);
          f.quad([-.011,.249,q+d],[.011,.249,q+d],[.011,1.029,q+d],[-.011,1.029,q+d],frame,paint);
        }
      }
    }else f.block(0,1.113,0,.102,.061,length+.012,0xa46a43,timber);
    for(let i=0;i<=n;i++){
      const q=-edge+i*pitch;
      f.block(0,.577,q,.066,.928,.063,frame,paint);
      if(f.fine)f.block(0,.211,q,.084,.102,.098,recess,steel);
    }
  });
}

function portal(f:Yard,z:number,light:boolean){
  const h=deck+3.141;
  f.block(0,h,z,5.121,.229,.155,web,paint);
  if(f.fine)f.block(0,h-.098,z,5.13,.044,.257,frame,steel);
  if(light){
    // The diffuser centres are the fixed keys used by the lighting pass.
    f.block(0,deck+2.966,z,2.304,.142,.262,iron,steel);
    f.block(0,deck+2.878,z,2.18,.038,.192,0xffe2aa,lit+1);
    if(f.fine)for(const k of sides){
      f.block(k*1.115,deck+2.905,z,.071,.104,.217,zinc,steel);
      f.block(0,deck+2.908,z+k*.113,2.188,.065,.042,nickel,steel);
      f.block(k*.681,deck+2.95,z,.061,.144,.284,recess,steel);
    }
  }
  // The central light hangs from a clear-spanning crossbeam. Two frames
  // straddle the lookout so the driver can actually see down the median.
  if(z===c)return;
  for(const k of sides){
    const x=k*column;
    f.block(x,deck+1.557,z,.152,3.115,.147,web,paint);
    f.pipe([[x,deck+2.273,z],[k*1.692,h-.093,z]],.069,frame,steel,1,f.fine?8:6);
    f.block(x,deck+.239,z,.196,.482,.232,recess,paint);
    if(!f.fine)continue;
    f.block(x,deck+.053,z,.237,.122,.306,frame,steel);
    f.block(x-k*.091,deck+1.034,z,.121,.052,.078,frame,steel);
    f.block(x-k*.056,deck-.019,z,.342,.043,.353,recess,steel);
    f.block(x,h-.162,z,.215,.148,.238,frame,steel);
    f.block(x,deck+2.287,z,.188,.191,.168,recess,steel);
    // A haunch is attached to each side of the frame above eye level.
    for(const j of sides){
      const Z=z+.081*j;
      f.quad([x,deck+2.571,Z],[x-k*.073,deck+2.571,Z],
        [x-k*.539,h-.092,Z],[x,h-.092,Z],frame,paint);
      stud(f,x-k*.042,h-.245,Z,j,.022);
    }
  }
}

function roof(f:Yard){
  const d=2*half+.774;
  // Shallow standing-seam roof, lined below with weatherproof warm panels.
  f.block(0,deck+3.344,c,5.459,.184,d-.094,0xc9b695,paint);
  for(const k of sides){
    const x=a.bridgeWidth*k;
    f.block(x,deck+3.291,c,.397,.37,d-.106,recess,paint);
    f.block(x+k*.212,deck+3.184,c,.037,.048,d-.15,blue,lit);
    f.block(x+k*.097,deck+3.482,c,.456,.123,d,frame,steel);
    for(const [y,Y] of [[3.427,3.618],[3.499,3.69]]){
      f.quad([k*2.761,deck+y,c-d/2],[0,deck+Y,c-d/2],
        [0,deck+Y,c+d/2],[k*2.761,deck+y,c+d/2],0x596c70,steel);
    }
    if(f.fine){
      f.block(x+k*.245,deck+3.391,c,.134,.153,d-1.079,web,steel);
      f.block(x+k*.265,deck+3.453,c,.154,.033,d-1.031,zinc,steel);
      for(const t of [.707,1.921]){
        f.block(k*t,deck+3.231,c,.058,.064,d-.137,recess,steel);
        f.block(k*t,deck+3.208,c,.033,.041,d-.119,zinc,steel);
      }
      // The split edge trim leaves reveal lines across the soffit.
      for(let i=-15;i<=15;i++){
        const z=c+i*pitch*.5;
        f.block(k*1.283,deck+3.249,z,2.499,.014,.033,0x776d5e,paint);
        f.set(0,deck+3.69,z,0,()=>{
          const b=f.xyz.length;
          f.block(k*1.38,.014,0,2.76,.033,.04,0x778486,steel);
          for(let j=b;j<f.xyz.length;j+=3)f.xyz[j+1]-=Math.abs(f.xyz[j])*.191/2.761;
        });
      }
    }
    const z=c+k*(d/2-.061);
    f.block(0,deck+3.348,z,5.592,.301,.125,web,paint);
    for(const j of sides){
      const Z=z+k*.063;
      f.quad([0,deck+3.481,Z],[2.72*j,deck+3.481,Z],
        [2.72*j,deck+3.501,Z],[0,deck+3.689,Z],frame,steel);
    }
  }
  f.block(0,deck+3.691,c,.191,.068,d,frame,steel);
  for(let i=-7;i<=7;i++)portal(f,c+i*pitch,true);
  for(const k of sides){
    portal(f,c+k*ends,false);
    portal(f,c+k*1.893,false);
  }
}

function marquee(f:Yard,k:number){
  f.set(k*(a.bridgeWidth+.21),deck+3.799,c,k*Math.PI/2,()=>{
    f.slab(0,0,0,11.62,2.16,.346,.09,black,steel);
    f.panel(0,0,.194,11.37,2.01,.046,club,1.55,recess);
    f.block(0,-1.07,.142,11.34,.064,.13,0xff9c27,lit);
    for(const j of sides){
      // A rail supports the three projecting light blades at the ends.
      for(const h of [-.374,.23])f.block(j*6.347,h,-.094,1.646,.071,.079,iron,steel);
      for(let i=0;i<3;i++){
        const u=j*(6.04+.45*i);
        f.block(u,0,0,.245,1.88-i*.46,.125,i===2?0x57a6aa:blue,lit);
      }
      if(!f.fine)continue;
      for(const u of [1.893,pitch]){
        f.block(j*u,.053,-.206,.121,1.893,.097,web,paint);
        f.pipe([[j*u,.763,-.212],[j*u,-.274,-1.139]],.041,frame,steel,1,6);
      }
    }
    if(f.fine)f.block(0,1.091,.029,11.681,.051,.486,zinc,steel);
  });
}

export function overpass(f:Yard){
  spanFloor(f);
  for(const k of sides){
    const mouth=c+k*(half-2*a.width+.048),tip=c-k*ends;
    parapet(f,k*side,(mouth+tip)/2,Math.abs(mouth-tip));
    parapet(f,0,c+k*ends,2*side,Math.PI/2);
    // The end sockets meet the raked stair cap at both the inner and
    // outer corner of the opening, including the returning carriageway.
    for(const j of sides){
      const z=k===j?c+k*ends:mouth;
      const end=k<0?2.27:2.05;
      f.block(k*(side+end)/2,deck+1.137,z,side-end+.078,.085,.124,frame,paint);
      f.block(k*2.413,deck+.641,z,.112,1.107,.112,web,paint);
      if(f.fine){
        f.block(k*(side+end)/2,deck+.313,z,side-end+.074,.187,.088,frame,steel);
        stud(f,k*2.413,deck+1.134,z+j*.059,j,.023);
      }
    }
    marquee(f,k);
  }
  roof(f);
}
