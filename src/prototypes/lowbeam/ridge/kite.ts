import * as T from 'three';
import {ridge,spanIn,spanOut} from './route.ts';
import {Stock,up,type Point} from './steel.ts';

const oxide=0xb33b30,scarlet=0xe55b45,lip=0xf77b58,dark=0x652b31,repair=0x9e3d35;
const basalt=0x757982;
const webX=5.63;
const at=(s:number,x:number,h:number)=>ridge.at(s,x,h);
const height=[-.15,9.24,11.88,13.28,13.83,13.28,11.88,9.24,-.15];
const along=ridge.frame(spanIn).f,right=ridge.frame(spanIn).r;

// Asymmetric channel sections with a separate sunward flange and web.
// The webs sit outside the footway. The portal is entirely above 6.7 m.
function through(m:Stock,start:number){
 const z=(i:number)=>start+13*i;
 const cap=(i:number,side:number)=>at(z(i),side*webX,height[i]);
 function member(a:Point,b:Point,w:number,h:number,color:number){
   const d=new T.Vector3().subVectors(b,a).normalize();
   const n=new T.Vector3().crossVectors(d,right).normalize();
   if(n.y<0)n.negate();
   m.beam(a,b,w,h-.105,color,right);
   for(const i of [-1,1]){
     const p=a.clone().addScaledVector(n,w*.492*i),q=b.clone().addScaledVector(n,w*.492*i);
     m.beam(p,q,.045,h,i>0?scarlet:repair,right);
   }
 }
 for(const side of [-1,1]){
   const x=webX*side;
   for(let i=0;i<8;i++)member(cap(i,side),cap(i+1,side),i===0||i===7?.68:.53,.55,oxide);
   for(let i=1;i<8;i++){
     const top=cap(i,side),base=at(z(i),x,.02);
     member(base,top,.32,.4,i===4?repair:oxide);
     if(i!==4){
       const next=i<4?i+1:i-1;
       member(top,at(z(next),x,-.16),.305,.405,oxide);
     }
     // Registered plates on the inner and outer side of each node.
     const s=z(i),y=height[i];
     for(const a of [-1,1]){
       const u=x+a*.282;
       m.panel(at(s-.74,u,y+.085),at(s+.74,u,y+.085),at(s+.4,u,y-.73),at(s-.4,u,y-.73),scarlet,.77);
       m.panel(at(s-.72,u,.31),at(s+.72,u,.31),at(s+.31,u,1.45),at(s-.31,u,1.45),oxide);
     }
     for(const t of [-.42,-.13,.13,.42]){
       const r=x-side*.292;
       for(const v of [y-.1,y-.31]){
         m.panel(at(s+t-.035,r,v),at(s+t,r,v+.035),at(s+t+.035,r,v),at(s+t,r,v-.035),dark);
       }
     }
     // Service pipes join the main rail by the inspection brackets.
     m.beam(at(s-.4,x,.5),at(s+.4,x,.5),.68,.055,repair,up);
     m.beam(at(s,x,.46),at(s,x,.99),.23,.611,scarlet,right);
   }
 }
 for(let i=1;i<8;i++){
   const s=z(i),top=height[i],y=top-.15;
   const main=i===1||i===7;
   m.beam(at(s,-webX,y),at(s,webX,y),main?.46:.33,main?.66:.35,oxide,up);
   for(const side of [-1,1]){
     m.beam(at(s,side*webX,y-2.06),at(s,side*3.35,y),.17,.22,scarlet,up);
     m.beam(at(s,side*webX,y-2.93),at(s,side*2.82,y-.29),.16,.116,oxide,up);
     m.beam(at(s,side*3.8,y-.68),at(s,side*3.8,y-.21),.095,.115,scarlet);
     if(i<7){
       const a=at(s,webX*side,top-.18),b=at(z(i+1),-webX*side,height[i+1]-.18);
       m.beam(a,b,.119,.118,repair);
       m.beam(a.clone().lerp(b,.473),a.clone().lerp(b,.527),.232,.141,scarlet);
     }
   }
   if(main||i===4){
     const h=y-(main?.39:.26);
     m.beam(at(s,-2.93,h),at(s,2.93,h),.49,.163,dark,up,.72,0,true);
     for(const a of [-1,1]){
       m.beam(at(s,1.61*a,h-.094),at(s,2.65*a,h-.094),.38,.12,0xffce91,up,.97,4.9,true);
       m.beam(at(s,1.23*a,h-.053),at(s,1.54*a,h-.053),.31,.174,0x38303b,up);
     }
   }
   if(main){
     // Triangular stiffeners and a narrow maintenance walkway behind the
     // portal leave a legible silhouette against the eastern cloud bank.
     for(const h of [y-.27,y+.26])m.beam(at(s,-webX,h),at(s,webX,h),.563,.068,lip);
     for(const side of [-1,1]){
       const t=s+side*.251;
       for(const dx of [-1,1]){
         m.panel(at(t,dx*3.01,y-.18),at(t,dx*webX,y-.18),at(t,dx*webX,y-2.28),at(t,dx*4.73,y-.64),repair);
       }
       m.beam(at(s+side*.16,-1.89,y),at(s+side*.16,1.89,y),.21,.63,0x642b2c);
       m.beam(at(s+side*.293,-1.83,y),at(s+side*.293,1.83,y),.045,.53,0x573437);
       for(const dx of [-1,1]){
         const stripe=(a:number,b:number,yOffset:number,c:number)=>m.beam(at(s+side*.328,dx*a,y+yOffset),at(s+side*.328,dx*b,y+yOffset),.035,.046,c,up,1,.36);
         stripe(.33,1.58,0,0xecc994);stripe(.49,1.21,-.092,0xc79b6e);
       }
       const k=s+side*.35;
       m.panel(at(k,0,y+.214),at(k,.186,y),at(k,0,y-.214),at(k,-.186,y),0xffdc94,1,.57);
       m.panel(at(k+side*.008,0,y+.131),at(k+side*.008,.106,y),at(k+side*.008,0,y-.097),at(k+side*.008,-.106,y),oxide);
     }
   }
 }
}

function slab(m:Stock){
 // Below the through trusses, box girders continue beneath the open
 // lookout. Its independent lower chord arches into the two tall piers.
 m.beam(at(spanIn,0,-.49),at(spanOut,0,-.49),10.93,.4,0x76727a);
 for(const side of [-1,1]){
   const x=side*webX;
   const line=(a:number,b:number,r:number,h:number,w:number,d:number,t:number,gain=1,lit=0)=>
     m.beam(at(a,side*r,h),at(b,side*r,h),w,d,t,up,gain,lit);
   line(spanIn,spanOut,webX,-.4,.62,.99,oxide);
   line(spanIn,spanOut,webX,.049,.75,.095,scarlet);
   line(spanIn,spanOut,4.65,-1.13,.26,1.18,dark);
   line(spanIn,spanOut,4.65,-1.66,.69,.11,oxide);
   line(spanIn,spanOut,5.15,.084,.588,.195,0x9e9891);
   line(spanIn,spanOut,4.99,.8,.153,.135,scarlet);
   line(spanIn,spanOut,4.946,.867,.103,.024,lip);
   line(spanIn,spanOut,5.03,.31,.121,.105,repair);
   line(spanIn,spanOut,5.04,.525,.083,.086,oxide);
   for(let i=0;i<=96;i++){
      const s=spanIn+i*3.25;
      m.beam(at(s,side*5.09,.13),at(s,side*5.09,.853),.115,.168,oxide,along,1,0,true);
      if(i%4===0){
        const c=side>0?0xffac43:0xfff8df;
        m.beam(at(s,side*5.09,.84),at(s,side*5.09,1.051),.132,.136,dark,along);
        m.beam(at(s,side*5.09,.898),at(s,side*5.09,.996),.105,.165,c,along,1,1.67,true);
        line(s-.31,s+.31,5.08,.23,.185,.117,repair);
      }
   }
   for(let i=0;i<16;i++){
     const a=spanIn+104+i*6.5,b=a+6.5;
     const y=(i:number)=>-2.37-.176*(i-8)**2;
     const p=at(a,side*4.52,y(i)),q=at(b,side*4.52,y(i+1));
     m.beam(p,q,.83,1.14,oxide);
     m.beam(p,at(a,side*4.52,-.77),.445,.46,repair,along);
     m.beam(p,at(b,side*4.52,-1.16),.196,.25,repair);
   }
   for(const s of [spanIn+104,spanIn+208]){
     m.beam(at(s,x,-1.79),at(s,x,-.85),1.3,1.31,0x393440,along);
   }
 }
 for(let s=spanIn;s<=spanOut;s+=13)m.beam(at(s,-webX,-.94),at(s,webX,-.94),.462,.65,repair);
 for(const s of [spanIn,spanIn+104,spanIn+208,spanOut]){
   const base=-ridge.frame(s).p.y-21;
   m.beam(at(s,-6.82,-2.35),at(s,6.82,-2.35),5.73,1.71,basalt,up,1,0,true);
   m.beam(at(s,-6.86,-3.19),at(s,6.86,-3.19),5.52,.31,0x55515b,up,1,0,true);
   for(const side of [-1,1]){
     m.beam(at(s,side*3.53,base),at(s,side*3.53,-2.53),3.9,4.69,basalt,along);
     m.beam(at(s,side*3.53,-8.92),at(s,side*5.12,-2.61),2.83,4.61,basalt,along);
   }
   for(let y=-19;y>base;y-=22)m.beam(at(s,-4.62,y),at(s,4.62,y),2.99,1.53,basalt);
 }
}

export function kite(scene:T.Scene,paint:T.ShaderMaterial){
 const stock=new Stock();
 slab(stock);
 through(stock,spanIn);through(stock,spanOut-104);
 const mesh=new T.Mesh(stock.geometry(),paint);
 mesh.name='Kite Bridge / twin portals and open lookout';
 scene.add(mesh);
 return {mesh,dispose(){mesh.removeFromParent();mesh.geometry.dispose();}};
}
