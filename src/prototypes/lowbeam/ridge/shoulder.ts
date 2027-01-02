import * as T from 'three';
import {ridge,apron,summit} from './route.ts';
import {Stock} from './steel.ts';
import {edgeAt,open,wall,cable,bridgeEdge} from './edge.ts';

const every=192,concrete=0xaca694;
const section=[
 [5.078,.386],[4.996,.445],[4.996,.489],[5.058,.548],[4.996,.627],[4.996,.667],[5.085,.73]
];
function shoulder(start:number,end:number,night=false){
 const m=new Stock();
 const at=(s:number,x:number,h:number)=>ridge.at(s,x,h);
 const foot=(s:number,x:number,h:number,w:number,d:number,tint:number,base=0,cap=false)=>{
   m.beam(at(s,x,base),at(s,x,h),w,d,tint,ridge.frame(s).f,1,0,cap);
 };
 function glint(s:number,x:number,h:number,bright:boolean){
   const f=ridge.frame(s);
   const up=at(s,x,h);
   const r=f.r.clone().multiplyScalar(.068);
   const v=f.u.clone().multiplyScalar(.065);
   const tint=x>0?0xffac46:0xfff4d3;
   const a=up.clone().add(v).addScaledVector(r,-.39),b=up.clone().add(v).addScaledVector(r,.39);
   const c=up.clone().add(r).addScaledVector(v,.42),d=up.clone().add(r).addScaledVector(v,-.42);
   const e=up.clone().sub(v).addScaledVector(r,.39),j=up.clone().sub(v).addScaledVector(r,-.39);
   const g=up.clone().sub(r).addScaledVector(v,-.42),l=up.clone().sub(r).addScaledVector(v,.42);
   const k=bright?1.55:.84;
   m.panel(a,b,c,l,tint,1,k);
   m.panel(l,c,d,g,tint,1,k);
   m.panel(g,d,e,j,tint,1,k);
 }
 for(const side of [-1,1])for(let s=start;s<end;s+=4){
   if(night&&((side<0&&s>=5976)||s>=6028||s===6016))continue;
   const kind=edgeAt(s,side);
   if(kind===bridgeEdge)continue;
   const x=side*5.16,b=s+4;
   const prev=edgeAt(s-4,side),next=edgeAt(b,side);
   const curve=Math.abs(ridge.frame(s+2).curve);
   const count=curve>.011?2:1;
   // On the tightest switchbacks the inner edge shortens by up to
   // 14 percent. Tessellate it at the same interval as the deck.
   for(let j=0;j<count;j++){
     const a=s+j*4/count,b=a+4/count;
     const p=(x:number,h:number)=>at(a,side*x,h);
     const q=(x:number,h:number)=>at(b,side*x,h);
     const strip=(x0:number,y0:number,x1:number,y1:number,tint:number,gain=1)=>
       m.panel(p(x0,y0),q(x0,y0),q(x1,y1),p(x1,y1),tint,gain);
     if(kind===open){
       strip(5.294,0,5.303,.093,0x888882);strip(5.303,.093,5.45,.093,0xada899);
     }else if(kind===wall){
       strip(4.91,0,4.91,.263,0x8a887f);
       strip(4.91,.263,5.45,.26,concrete);
       strip(4.978,.545,4.978,.783,concrete,.86+.09*Math.sin(.8*s));
       strip(4.978,.783,5.018,.825,0xd9cbb2);
       strip(5.018,.825,5.285,.825,0xc5b9a0);
       strip(5.285,.825,5.285,.545,concrete);
       strip(5.285,.545,4.978,.545,0x847c72);
     }else if(kind===cable){
       strip(5.036,0,5.036,.17,0x8c867a);strip(5.036,.17,5.39,.17,concrete);
       for(let k=0;k<4;k++){
         const h=.299+k*.157;
         strip(5.111,h-.019,5.111,h+.019,0xa49783);
         strip(5.111,h+.019,5.151,h+.024,0xe2d4be);
       }
     }else{
       // Six folded faces produce a narrow hard highlight at grazing
       // angles. The dark return and lap seam survive a wet headlight.
       const fade=.91+.076*Math.sin(s*213.335);
       for(let i=1;i<section.length;i++){
         const [x0,y0]=section[i-1],[x1,y1]=section[i];
         strip(x0,y0,x1,y1,0xdedfd6,[0,.64,.85,.83,.7,.88,1][i]*fade);
       }
     }
   }
   if(kind===open){
     if(s%32===0){
       foot(s,x,.79,.096,.115,0xe2d9c3);
       foot(s,x,.696,.104,.127,0xd76133,.46);
       glint(s,x,.862,false);
     }
     continue;
   }
   if(kind===wall){
      for(const a of [s,s+2])foot(a+.19,x,.562,.303,.407,concrete,.239);
      if(prev!==wall)foot(s+.344,x,.924,.443,.709,concrete,.023,true);
      if(next!==wall)foot(b-.368,x,.926,.427,.724,concrete,.023,true);
   }else{
      const y=kind===cable?.826:.692;
      foot(s+.08,x,y,.138,.119,kind===cable?0x837d70:0xbebcb5,0,true);
      if(kind===cable)foot(s+.08,x,.83,.14,.122,0xd4d0bd,.737,true);
      if(prev!==kind)foot(s+.098,x,y,.259,.252,0xa2a199,.073,true);
      if(next!==kind)foot(b-.098,x,y,.26,.25,0xa2a199,.023,true);
   }
   const danger=curve>.01&&side*ridge.frame(s).curve<0;
   if(s%(danger?8:16)===0){
      const h=kind===wall?.926:.912;
      foot(s+.08,x,h-.05,.045,.044,0xdfded6,.65);
      glint(s+.08,x,h,danger);
      if(danger){
        const x0=kind===wall?4.967:4.977;
        const lo=kind===wall?.55:.401,hi=kind===wall?.781:.696;
        for(let i=0;i<3;i++){
          const a=s-.155+.155*i,b=a+.155;
          m.panel(at(a,side*x0,lo),at(b,side*x0,lo),at(b,side*x0,hi),at(a,side*x0,hi),
            i===1?0xffcb63:0xe04821,1,.51);
        }
      }
   }
 }
 return m.geometry();
}

// Build once alongside the landscape while the original menu is still
// responsive. The CPU arrays can be reused after a WebGL context loss.
let pending:Promise<void>|undefined;
const sections:{from:number,to:number,g:T.BufferGeometry}[]=[];
async function build(){
 let previous=performance.now();
 const scheduler=(globalThis as {scheduler?:{yield:()=>Promise<void>}}).scheduler;
 for(let i=-apron;i<summit+apron;i+=every){
    const to=Math.min(i+every,summit+apron);
    const g=shoulder(i,to);
    if(g.index?.count)sections.push({from:i,to,g});
    if(performance.now()-previous>6){
      if(scheduler)await scheduler.yield();else await new Promise(r=>setTimeout(r,0));
      previous=performance.now();
    }
 }
}
export function prepareShoulder(){
 return pending??=build().catch(e=>{sections.length=0;pending=undefined;throw e;});
}
export function createShoulder(scene:T.Scene,paint:T.ShaderMaterial,night=false){
 const guards=sections.map(({from,to,g})=>{
    const mesh=new T.Mesh(night&&to>5976?shoulder(from,to,true):g,paint);
    mesh.name='Nami Pass / guardrails '+from;
    scene.add(mesh);
    return {from,to,mesh};
 });
 return {update(s:number){
   for(const cell of guards)cell.mesh.visible=cell.to>s-1180&&cell.from<s+1180;
 },dispose(){
   for(const {mesh} of guards){mesh.removeFromParent();mesh.geometry.dispose();}
 }};
}
