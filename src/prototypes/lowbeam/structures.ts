import type { MeshWriter } from './roadworks.ts';
import { route } from './route.ts';

const silver=0xb7c6ca,navy=0x384953,ivory=0xd6dce0,zinc=0x8c9a9d,edge=0x535e66;

// Leaving a service deck, rail and visible underside outside the carriageway
// gives each anchor a load path. Views across the water use the same geometry.
export function lanternBridge(g:MeshWriter,a:number,z:number){
 for(const k of [-1,1]){
   g.sheet(7.18*k,.12,9.27*k,.12,a,z,edge,8);
   g.sheet(9.27*k,.12,9.27*k,-.54,a,z,silver,8);
   g.sheet(9.04*k,-.54,9.04*k,-3.48,a,z,navy,8);
   g.sheet(9.27*k,-3.18,9.27*k,-3.54,a,z,zinc,8);
   g.sheet(8.2*k,-3.45,9.27*k,-3.45,a,z,edge,8);
   g.sheet(9.07*k,1.28,9.07*k,1.36,a,z,silver,8);
   g.sheet(9.07*k,.68,9.07*k,.72,a,z,zinc,8);
   for(let i=a;i<z;i+=6){
     g.box(9.07*k,.71,i,.08,1.3,.082,zinc,8);
     g.tube([9.125*k,-3.3,i],[9.125*k,-.36,i+3.01],.29,zinc,8,.93,4);
     g.tube([9.125*k,-.36,i+3.01],[9.125*k,-3.3,i+6],.29,zinc,8,.93,4);
     if((i-a)%24===0){
       g.box(k*6.85,1.19,i,.18,.28,.36,edge,3);
       g.box(k*6.74,1.21,i-.02,.034,.104,.29,0xaff8ff,-2,2.1);
     }
   }
 }
 for(const s of [1656,2016])if(s>=a&&s<z)tower(g,s);
}

function tower(g:MeshWriter,s:number){
 const foot=-route.frame(s).p.y-8;
 g.box(0,foot+1,s,31,5,17,0x81868a,8);
 g.box(0,-2.8,s,23.9,3.75,6,0x727b80,8);
 const shaft=(y:number)=>11.84-Math.max(0,y)*.052;
 for(const sign of [-1,1]){
   const x=(y:number)=>sign*shaft(y);
   // A folded plate with a chamfered corner. Width and depth taper separately.
   const profile=[[-1,-.72,.72],[-.75,-1,.97],[.75,-1,1],[1,-.72,.84],
     [1,.72,.63],[.75,1,.87],[-.75,1,.63],[-1,.72,.66]];
   const ring=(y:number,j:number):[number,number,number]=>{
     const [dx,dz]=profile[j%8];
     return [x(y)+dx*(1.83-.007*Math.max(0,y)),y,s+dz*(3.25-.012*Math.max(0,y))];
   };
   for(const [lo,hi] of [[foot,0],[0,17],[17,35],[35,51],[51,84],[84,88]]){
     for(let j=0;j<8;j++){
       g.quad(ring(lo,j),ring(hi,j),ring(hi,j+1),ring(lo,j+1),ivory,6,profile[j][2]);
     }
     if(hi<88)g.box(x(hi),hi,s,(1.83-.007*hi)*2+.06,.091,(3.25-.012*hi)*2+.1,zinc,8);
   }
   g.box(x(88),88,s,2.92,.7,4.82,edge,6);
   g.box(x(88),88.5,s,.83,.42,.83,navy,8);
   g.box(x(88),88.93,s,.49,.54,.49,0xff3b1c,-2,9);
   g.box(x(0),1.31,s,5.1,3.06,8,0x899697,8);
   for(const dir of [-1,1]){
     // Fourteen stays per side. The innermost begin lower on the shaft.
     for(let i=0;i<14;i++){
       const delta=dir*(18+i*11.52),y=39+i*3.23;
       const z=s+delta,seat=sign*8.18;
       const top:[number,number,number]=[x(y),y,s+dir*1.3];
       const root:[number,number,number]=[seat,.72,z];
       const run=Math.hypot(y-.72,delta-dir*1.3);
       const fy=(y-.72)/run,fz=(-delta+dir*1.3)/run,fx=(x(y)-seat)/run;
       g.tube(root,top,.252,0xd7ddda,7,1,6);
       g.box(seat,.79,z,1.03,1.35,1.7,zinc,8);
       g.box(seat,1.48,z,.94,.13,1.36,navy,8);
       g.tube(root,[seat+fx*3.9,.72+fy*3.9,z+fz*3.9],.635,zinc,6,.97,8,.44);
       for(const t of [2.8,3.5])g.tube([seat+fx*t,.72+fy*t,z+fz*t],[seat+fx*(t+.15),.72+fy*(t+.15),z+fz*(t+.15)],.534,navy,8,1,8);
       g.box(x(y),y,s+dir*(3.18-.012*y),1.16,1.02,.46,zinc,8);
     }
     g.box(x(2),2.16,s+dir*4.26,3.32,.37,1.27,navy,8);
     for(let j=-1;j<=1;j++){
       g.box(x(2)+j*.96,2.63,s+dir*4.35,.75,.47,.71,edge,8);
       g.box(x(2)+j*.96,2.87,s+dir*4.35,.58,.055,.54,0x8adffe,-2,4.8);
     }
     g.tube([x(10),10,s+dir*1.36],[sign*4,19.3,s+dir*1.36],2.25,ivory,6,.88,4);
   }
 }
 for(const y of [19.35,67.55]){
   const width=shaft(y)*2;
   g.box(0,y,s,width,2.17,3.96,silver,6,.96);
   g.box(0,y-1.14,s,width,.23,4.55,zinc,6);
   for(const dir of [-1,1]){
    g.box(0,y+1.13,s+dir*1.93,width,.2,.54,ivory,6);
    g.box(0,y+2.22,s+dir*1.93,width,.059,.08,silver,6);
    for(let j=-6;j<=6;j++){
      const xx=j*width/14;
      g.box(xx,y+1.74,s+dir*1.93,.072,1.07,.07,silver,6);
      g.box(xx,y,s+dir*2.01,.105,2.2,.27,zinc,6);
    }
    g.box(0,y-.83,s+dir*2.17,width*.87,.112,.113,0x66bcfb,-2,1.5);
   }
 }
 for(let i=-2;i<=2;i++){
   g.box(i*2.3,18.07,s-.44,1.49,.39,1.16,navy,8);
   g.box(i*2.3,17.84,s-.44,1.38,.09,.97,0xbbf0ff,-2,5);
 }
}

function pier(g:MeshWriter,s:number,x:number,lift:number,span:number){
 // The seven steel beams give way to one hollow box on two bearing pads.
 const drop=Math.min(0,lift);
 g.box(x,lift-4.55-drop*.5,s,2.82,26.1+drop,4.34,0x96958d,9);
 g.box(x,lift+8.95,s,3.38,1.88,span-.35,0x8c8d86,9);
 for(const dir of [-1,1]){
   g.box(x,lift+7.93,s+dir*3.64,2.98,.45,6.72,zinc,9);
   g.tube([x,lift+3.97,s+dir*1.03],[x,lift+8.23,s+dir*5.83],2.46,0x989790,9,1,4);
   if(lift<0)g.box(x,lift+9.87,s+dir*3.94,1.49,.51,1.32,0x373e40,9);
 }
 if(lift>=0)for(let i=-3;i<=3;i++)g.box(x,lift+9.87,s+i*(span-1.2)/6,1.49,.51,.95,0x373e40,9);
}

// A shallow crest, five 40 m bays, then a solid abutment behind the seawall.
// The last length eases out and the parapets run down into the yard.
function approaches(g:MeshWriter,s:number,edgeX:number,span:number,steel:number,first:number){
 const origin=route.at(s,0,0,g.p),cx=origin.x,cz=origin.z;
 const yard=-10.5-origin.y,deck=12.025,foot=446,ease=36;
 // Half grade for the first and last 36 m. Sink the toe just below grade.
 const grade=(deck-yard+.26)/(foot-edgeX-ease),crest=edgeX+ease*.5;
 for(const k of [-1,1]){
   for(let d=176;d<=336;d+=40)pier(g,s,k*d,-grade*(d-crest),span);
   // Only the negative arm crosses water. Cap the piles above the tide.
   if(k<0)for(const d of [94,136,176,216,256,296,336])
     g.box(-d,yard-3.5,s,5.3,2.7,7.68,0x61686a,9);
   const joint=k*(edgeX+.04);
   g.quad([joint,11.22,s-6.75],[joint,11.22,s+6.75],[joint,10.04,s+5],[joint,10.04,s-5],steel,9,.6);
   let a=k*edgeX,h=deck;
   for(const d of [edgeX+ease,376,foot-ease,foot]){
     const b=k*d,t=d===foot?yard-.26:deck-grade*(d-crest);
     const wall=d>376,cap=t+(d===foot?.14:1.605);
     g.quad([a,h,s-6.36],[a,h,s+6.36],[b,t,s+6.36],[b,t,s-6.36],0x949188,9,1.08);
     for(const side of [-1,1]){
       const u=s+side*6.36,v=s+side*6.75,w=s+side*5;
       g.quad([a,h,u],[a,h+1.605,u],[b,cap,u],[b,t,u],0x93938a,9);
       g.quad([a,h+1.605,u],[a,h+1.605,v],[b,cap,v],[b,cap,u],zinc,9,1.08);
       g.quad([a,h+1.605,v],[a,wall?yard-.5:h-.81,v],[b,wall?yard-.5:t-.81,v],[b,cap,v],0x93938a,9);
       if(!wall)g.quad([a,h-.81,v],[a,h-1.985,w],[b,t-1.985,w],[b,t-.81,v],steel,9,.78);
     }
     if(!wall)g.quad([a,h-1.985,s-5],[a,h-1.985,s+5],[b,t-1.985,s+5],[b,t-1.985,s-5],steel,9,.52);
     if(d===376)g.quad([b,t-.81,s-6.75],[b,t-.81,s+6.75],[b,yard-.5,s+6.75],[b,yard-.5,s-6.75],0x8c8d86,9,.76);
     a=b;h=t;
   }
 }

 // Road normals converge inside the basin, pinching the deck to zero
 // before the south shore. Bake this crossing on the clear north-south
 // line between the flats and the depot. Keep street coordinates for
 // lighting and rain, and the radial offsets of the cast knee braces.
 for(let i=first;i<g.xyz.length;i+=3){
   const x=g.street[i],y=g.street[i+1],z=g.street[i+2];
   if(s===93&&Math.abs(x)<=edgeX)continue;
   const p=route.at(z,x,y,g.p);
   const dx=g.xyz[i]-p.x,dz=g.xyz[i+2]-p.z;
   if(s===93){
     // Keep the shelter pier in its kerbed island. Beyond the old joint
     // the approaches follow the slots between the buildings and lamps.
     const joint=x<0?-edgeX:edgeX;
     route.at(z,joint,y,p);
     g.xyz[i]=p.x+x-joint+dx;
     g.xyz[i+2]=p.z+(x-joint)*(x<0?-.0055:.036)+dz;
   }else{
     g.xyz[i]=cx-(z-s)+dx;
     g.xyz[i+2]=cz-x+dz;
   }
 }
}

// Other expressways cross at a variety of heights. Bearings support the
// beams on either side, with expansion joints at the start of each span.
export function overpass(g:MeshWriter,s:number){
 const first=g.xyz.length;
 const scale=route.block(s)%3;
 const lift=scale*1.08;
 const edgeX=140;
 const span=13.1+scale*2.18;
 const color=[0x485e63,0x607875,0x595c63][scale];
 for(const k of [-1,1])for(const offset of [11.38,52,94,136])pier(g,s,k*offset,lift,span);
 for(let i=-3;i<=3;i++){
   const z=s+i*(span-1.2)/6;
   g.box(0,lift+10.69,z,edgeX*2,1.19,.155,color,9);
   g.box(0,lift+10.12,z,edgeX*2,.16,.82,color,9);
 }
 g.box(0,lift+11.62,s,edgeX*2,.81,span+.4,0x949188,9);
 for(const sign of [-1,1]){
   const z=s+sign*span*.5;
   g.box(0,lift+12.74,z,edgeX*2,1.49,.38,0x93938a,9);
   g.box(0,lift+11.39,z+sign*.21,edgeX*2,.2,.21,0x24282b,9);
   g.box(0,lift+13.56,z,edgeX*2,.14,.42,zinc,9);
   for(let x=-132;x<=132;x+=6){
     g.box(x,lift+12.48,z+sign*.23,.18,2.16,.2,edge,9);
     if(x%36===0){
       g.box(x,lift+16.52,z,.145,8.66,.145,zinc,9);
       g.box(x,lift+20.83,z-sign*1.23,.145,.129,2.56,zinc,9);
       g.box(x,lift+20.69,z-sign*2.27,.55,.19,1.03,0xffd497,-2,4.35);
     }
   }
 }
 if(s===4813||s===93)approaches(g,s,edgeX,span,color,first);
}
