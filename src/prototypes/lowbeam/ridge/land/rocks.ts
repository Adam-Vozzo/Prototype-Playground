import {clamp,randomStream,smooth} from '../../route.ts';
import {apron,ridge,spanIn,spanOut,summit} from '../route.ts';
import {headland} from './estuary.ts';
import {bench,ground,project} from './height.ts';
import {noise,pitch} from './relief.ts';
import {Skyline,Surface} from './surface.ts';

// Order also indexes the distance ranges used by the stone vertex shader.
const reach=[82,238,670,1480];
const tau=Math.PI*2;
export function* rocks(sky:Skyline,tidal=false){
  const rand=randomStream(458913),stone=new Surface();
  const coarse:number[]=[];
  const between=(lo:number,hi:number)=>lo+(hi-lo)*rand();
  const foot={s:0,d:0,side:0,height:0};

  let surveyed=0;
  function finish(first:number,level:number){
    if(tidal){
      const p=stone.xyz;
      for(;surveyed<p.length;surveyed+=3)
        p[surveyed+1]=headland(p[surveyed],p[surveyed+1],p[surveyed+2]);
    }
    const patch=stone.end(first,reach[level]);
    if(patch&&coarse.length){
      patch.farFirst=stone.index.length;patch.farCount=coarse.length;
      for(let i=0;i<coarse.length;i++)stone.index.push(coarse[i]);
    }
    coarse.length=0;
  }

  // Irregular sections of one jointed block. The buried foot is wide,
  // the exposed joint nearly planar, the last course chipped at the rim.
  function block(level:number,x:number,z:number,angle:number,rx:number,rz:number,
                 base:number,top:number,lean:number,dip:number){
    const height=top-base,u=Math.cos(angle),v=Math.sin(angle);
    const facets=level===0?5:6+Math.floor(rand()*3),rings=level===0?2:level===1?3:4;
    const start=stone.xyz.length/3,indices=stone.index;
    const tone=(level+between(.19,.86))*.25;
    const a0=between(-.38,.38),fracture=between(.61,.82);
    const skew=between(-.18,.18),cap=between(.5,.83);
    const coastal=level===3,bed=coastal?ground(x,z):0;
    // Allow for the interpolated surface between samples on steep slopes.
    const inset=coastal?Math.max(11,.82*rz):Math.max(.38,.52*rz);
    for(let j=0;j<facets;j++){
      const a=a0+(j+between(-.18,.18))*tau/facets;
      const radius=between(.87,1.06)/Math.max(.83,Math.abs(Math.sin(a)),Math.abs(Math.cos(a)));
      const ax=Math.cos(a)*radius,az=Math.sin(a)*radius;
      const slope=clamp(dip*az+ax*skew+between(-.08,.08),-.27,.14);
      let dipSide=0;
      for(let i=0;i<rings;i++){
        const toe=i===0,rim=i===rings-1;
        const t=toe?0:rim?1: i===rings-2?fracture+between(-.11,.07):between(.14,.4);
        const scale=toe?1.06:rim?cap*between(.82,1.1):between(.86,1.03);
        const cross=(ax*scale+lean*t)*rx,along=az*scale*rz;
        const xx=x+u*cross-v*along,zz=z+v*cross+u*along;
        // The cap follows the local dip. Scale its relief by the width of
        // the block, independently of how far its foot runs down the cut.
        let yy=base+t*(height+slope*Math.min(height,rx*1.55));
        if(toe){
          // At the gorge lip the outer corner can be tens of metres
          // below the centre. Sink each corner into its own contour.
          const floor=ground(xx,zz);
          yy=Math.min(yy,floor-inset);
          if(coastal)dipSide=clamp(.44*(floor-bed),-.79*rx,.24*rx);
        }else yy+=dipSide*t;
        stone.add(xx,yy,zz,t,tone);
      }
    }
    const centre=stone.add(x+rx*u*lean,top,z+rx*v*lean,1,tone);
    for(let j=0;j<facets;j++){
      const a=start+j*rings,b=start+(j+1)%facets*rings;
      if(coastal){
        const p=stone.xyz;
        const floor=ground((p[3*a]+p[3*b])*.5,(p[3*a+2]+p[3*b+2])*.5)-inset;
        p[3*a+1]=Math.min(p[3*a+1],floor);p[3*b+1]=Math.min(p[3*b+1],floor);
      }
      for(let i=0;i<rings-1;i++)indices.push(a+i,a+i+1,b+i,b+i,a+i+1,b+i+1);
      indices.push(centre,b+rings-1,a+rings-1);
      if(coastal){
        coarse.push(a,a+3,b,b,a+3,b+3,centre,b+3,a+3);
      }else if(level===2){
        // Preserve the cap silhouette. Skip the extra knuckle in the
        // buried foot once it projects to a couple of pixels.
        coarse.push(a,a+2,b,b,a+2,b+2,a+2,a+3,b+2,b+2,a+3,b+3,centre,b+3,a+3);
      }
    }
    if(level>=2)sky.raise(x,z,tidal?headland(x,top,z):top);
    if(level===1||level===2)sky.shelter(x,z,Math.max(rx,rz)*1.32+.4);
  }

  function roadside(s:number,side:number,level:number){
    if(bench(s,side)>.01||s>spanIn-15&&s<spanOut+15)return;
    const grade=pitch(s,side),high=smooth((grade-.22)/1.2);
    const field=noise(s*.019,side*11.3)+.4*noise(s*.055,side*7);
    if(level===2&&(grade<.73||field<.03))return;
    if(level===1&&(grade<.2||field<-.52))return;
    if(level===0&&field+high<.12)return;
    const strike=between(-.33,.33),dip=between(-.16,.15);
    const count=level===2?3+Math.floor(rand()*4):level===1?3:4+Math.floor(rand()*6);
    const radial=level===2?between(.95,2.38):level===1?between(.29,.72):between(.05,.18);
    const bank=level===2?between(1.2,6.3):level===1?between(.1,1.41):between(0,1);
    for(let j=0;j<count;j++){
      const r=radial*(j?between(.41,1.22):1.22);
      const a=s+(j-count*.46)*radial*between(.84,1.68);
      const skew=strike+between(-.17,.17);
      const rx=r*between(.7,1.04),rz=r*between(.83,1.86);
      const safe=1.22*(rx+Math.abs(skew)*rz)+rz*rz*.018;
      let d=(level===0?5.94:6.29)+safe+bank+between(0,.95*r);
      // Loose gravel accumulates at the lip of an exposed bank. Beyond
      // that narrow strip the fragments would tumble down to the water.
      if(level===0&&grade<-.12)d=Math.min(d,6.27+.22*safe);
      const anchor=ridge.at(a,side*d),axis=ridge.frame(a).r;
      const y=ground(anchor.x,anchor.z);
      const h=r*(level===2?between(.64,1.42):between(.32,1.02));
      const bury=r*(level===0?.85:1.29+1.26*high);
      const angle=Math.atan2(side*axis.z,side*axis.x)+skew;
      block(level,anchor.x,anchor.z,angle,rx,rz,y-bury,y+h,between(.04,.47),dip);
    }
  }
  for(let s=-apron;s<summit+apron;s+=64){
    for(let level=0;level<3;level++){
      const first=stone.index.length;
      for(const side of [-1,1]){
        const pace=level===0?5:level===1?8:11;
        for(let a=s+rand()*pace;a<s+64;a+=pace*between(.66,1.32))roadside(a,side,level);
      }
      finish(first,level);
    }
    yield;
  }

  // Long outcrops grow from the cut itself, like a series of broken steps.
  // Trace each joint back into the hillside at both ends. The two ledges
  // share a dip but shed different amounts of material along their length.
  function ledge(start:number,side:number,length:number,spanWidth:number){
    const phase=rand()*44;
    const segments=Math.ceil(length/1.23);
    const root=6.61+rand()*.67;
    const dip=between(-.36,.36);
    const tone=between(.60,.68);
    const n=7;
    const first=stone.index.length;
    const base=stone.xyz.length/3;
    for(let j=0;j<=segments;j++){
      const q=j/segments;
      const s=start+length*q;
      const erosion=noise(s*.23,phase),breakage=noise(s*.63,phase);
      const extend=smooth(Math.min(q,1-q)*6);
      const cross=root+erosion*.41+breakage*.13;
      const width=spanWidth*(.72+noise(s*.079,phase)*.33+.14*erosion+.064*breakage);
      const toePoint=ridge.at(s,side*cross);
      const footY=ground(toePoint.x,toePoint.z);
      const back=ridge.at(s,side*(cross+width));
      const rise=Math.max(.7,ground(back.x,back.z)-footY);
      const bottom=clamp(.12+.092*erosion,.05,.21);
      const shelfStart=clamp(.52+.18*noise(s*.12,phase)+.15*(q-.5),.26,.72);
      const shelf=between(.036,.116);
      const rift=between(-.054,.054);
      const fractions=[0,bottom,bottom+rift,shelfStart,shelfStart+shelf,.92+rift,1.16];
      const heights=[-.13,.15,shelfStart-.045,shelfStart+.053,.83+rift,.97,1];
      for(let k=0;k<n;k++){
        const shift=(heights[k]-.43)*dip*width+between(-.13,.13);
        const off=Math.max(6.36,cross+width*fractions[k]+(k===0?.68:0));
        const p=ridge.at(s+shift,side*off);
        const y=ground(p.x,p.z);
        const stoneY=footY+rise*heights[k]+(.12*breakage+.11*erosion+between(-.09,.09))*width*.34;
        const buried=Math.min(stoneY,y-.62);
        const h=(k===0||k===n-1)?buried:buried+(stoneY-buried)*extend;
        stone.add(p.x,h,p.z,.21+.79*k/(n-1),tone);
        if(k===1)sky.shelter(p.x,p.z,1.93);
        if(k===4)sky.raise(p.x,p.z,h);
      }
      if(!j)continue;
      const a=base+(j-1)*n,b=a+n;
      function flank(out:number[],p:number,q:number){
        if(side<0)out.push(a+p,b+p,a+q,b+p,b+q,a+q);
        else out.push(a+p,a+q,b+p,b+p,a+q,b+q);
      }
      for(let k=0;k<n-1;k++)flank(stone.index,k,k+1);
      flank(coarse,0,2);flank(coarse,2,3);flank(coarse,3,5);flank(coarse,5,6);
    }
    finish(first,2);
  }
  for(const [s,side,length,width] of [
    [243,-1,22,5],[282,-1,29,6],[437,-1,17,4],[1220,-1,27,5],[1255,-1,19,6],
    [1620,-1,29,4],[1881,-1,24,6],[2082,-1,29,5],[2147,-1,22,4],[2202,-1,32,8],
    [2505,1,25,5],[2653,-1,24,6],[2768,-1,28,7],[2800,-1,37,6],[2829,-1,22,4],
    [3200,-1,22,5],[3217,-1,43,6],[3256,-1,22,5],[3269,-1,32,8],[3323,-1,23,5],
    [3597,1,22,6],[3782,1,27,6],[4120,-1,19,6],[4320,1,35,7],[4675,-1,19,6],
    [4720,-1,40,7],[4782,-1,15,5],[5197,-1,19,4],[5312,-1,33,7],[5533,-1,18,4],
  ]){
    ledge(s,side,length,width);
    yield;
  }

  // Follow successive contours up each side of the gorge. The joint axes
  // lean in the same direction across an entire outcrop, with stepped caps
  // and smaller blocks breaking away at the toes.
  const {p,r}=ridge.frame((spanIn+spanOut)/2);
  for(let side=-1;side<=1;side+=2)for(let w=-280;w<=235;w+=between(8,21)){
    const first=stone.index.length;
    if(Math.abs(w)<29)continue;
    const angle=Math.atan2(-side*r.x,side*r.z)+between(-.25,.25);
    const dip=between(-.13,.12),scale=between(3.8,8.6);
    for(let row=0;row<3;row++){
      const target=between(3,27)+(w>0?42:56)*row;
      const across=w+between(-6,6);
      for(let v=10;v<272;v+=5){
        const x=p.x+r.x*across+r.z*side*v,z=p.z+r.z*across-r.x*side*v;
        const y=ground(x,z);
        if(y<target)continue;
        project(x,z,foot);
        if(foot.d<31||y>target+18)break;
        for(let j=0;j<4;j++){
          const radius=scale*(j?between(.51,.9):1.17),shift=(j-1.5)*.78*scale;
          const xx=x+r.x*shift,zz=z+r.z*shift,h=ground(xx,zz);
          const lip=w>0?158-w*.21:183-w*.075;
          const crest=Math.min(h+radius*between(.73,1.68),lip+4*noise(w*.061,side));
          if(crest>h)block(3,xx,zz,angle,radius,radius*between(.92,1.66),
            h-radius*3.25,crest,between(-.11,.39),dip);
        }
        break;
      }
    }
    finish(first,3);
    yield;
  }
  // A broken black fringe at sea level. Trace the outermost shoreline so
  // the stacks remain attached to the same headlands as the road above.
  for(let z=-3690;z<285;z+=between(29,119)){
    const first=stone.index.length;
    for(let x=546;x> -571;x-=8){
      const h=ground(x,z);
      if(h<1)continue;
      const size=between(4.5,14),dip=between(-.15,.15);
      for(let j=0;j<6;j++){
        const xx=x+between(-8,size*2),zz=z+between(-23,23);
        const y=ground(xx,zz),r=size*between(.28,1.04);
        project(xx,zz,foot);
        if(y>34||y< -28||foot.d<42)continue;
        block(3,xx,zz,between(-.46,.15),r*.77,r*1.1,Math.min(-4,y-r*1.7),
          Math.max(y,0)+r*between(.51,1.46),-.24,dip);
      }
      break;
    }
    finish(first,3);
    yield;
  }
  return stone;
}
