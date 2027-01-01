import {eyeY} from './cut.ts';
import {comb} from './dye.ts';
import {cap as headwear} from './caps.ts';
import {helmet} from './helmet.ts';
import {phones} from './phones.ts';
import {alloy,cos,ease,hair,lerp,max,mix,PI,pow,sin,v,type Pattern,type Point,type Strand} from './pattern.ts';
import type {Rig} from './rig.ts';

type Lock=[number,number,number,number,number?];
export function hairdo(m:Pattern,r:Rig){
 const c=r.cut;
 if(c.id===4){helmet(m,r);return;}
 const at=(x:number,y:number,z:number)=>v(x*c.face,eyeY+y,z);
 function lock(points:Lock[],axis:Point,col=c.hair,move=0,n=6){
  const line:Strand[]=points.map(([x,y,z,w,d])=>[at(x,y,z),w,d??w*.48]);
  m.sweep(line,axis,col,j=>mix(r.head,r.hair,move*ease(0,points.length-1,j)),hair,n,.31);
 }

 // The cap covers the entire top of the skull. Below it the clipped nape
 // of the night worker and the longer courier cut have different traces.
 if(c.id===1||c.id===2){
  headwear(m,r);
  const short=c.id===1;
  const turn=(a:number,t:number)=>{
   const h=cos(a),back=ease(.23,-.72,h);
   const y0=lerp(6,short?-50:-76,back)+(short?2:7)*cos(11*a)-16*ease(-.57,-.03,h);
   const y=lerp(y0,30,t);
   const radius=1-(short?.21:.04)*ease(-8,-65,y)-.14*ease(.35,0,Math.abs(h))-.1*ease(.53,1,t);
   return at((short?74:79)*radius*sin(a),y,4+(short?104:111)*radius*h);
  };
  m.grid(25,4,(i,j)=>{
   const a=1.31+i*(2*PI-2.62)/25;
   return m.put(turn(a,j/4),c.hair,r.head,hair,.82+.13*sin(a*8),comb(i/25,j/4));
  });
  for(const s of [-1,1]){
   if(short){
    lock([[s*68,21,27,8],[s*70,4,32,7],[s*69,-9,34,5],[s*65,-23,44,.45]],v(0,0,1));
    continue;
   }
   lock([[s*68,28,41,13],[s*74,6,39,9],[s*71,-17,40,7],[s*65,-39,48,.4]],v(0,0,1),c.hair,.14);
   lock([[s*70,10,-35,15],[s*78,-14,-29,14],[s*78,-48,-25,13],[s*84,-64,-22,2]],v(0,0,1),c.hair,.21);
   lock([[s*73,0,-43,4],[s*76,-25,-35,5],[s*82,-51,-28,.4]],v(0,0,1),c.light,.15);
  }
  if(!short){
   for(let i=0;i<9;i++){
    const a=1.95+i*.296;
    const path:Strand[]=[];
    for(let j=0;j<5;j++){
     const p=turn(a+(1-j/4)*.135,j/4);
     p.z-=j?1:13;
     if(j>1){p.z*=1-(j-1)*.043;p.x*=1-(j-1)*.038;}
     if(!j)p.y-=8+(i*11)%17;
     path.push([p,[.45,10,15,14,1][j],j?6:.4]);
    }
    m.sweep(path,v(cos(a),0,-sin(a)),i===1?c.light:c.hair,j=>mix(r.head,r.hair,.19*(1-j/4)),hair,5,.26);
   }
   lock([[31,41,93,13],[24,29,104,11],[9,20,111,6],[-6,12,109,.21]],v(1),c.hair,.16);
   lock([[40,36,83,9],[48,21,91,10],[50,9,81,5],[56,0,76,.35]],v(1),c.hair,.12);
   lock([[-25,30,105,12],[-39,20,95,8],[-55,9,82,6],[-63,-3,67,.23]],v(1),c.hair,.22);
  }
  return;
 }

 // A swept foundation closes around the nape. Vertex colours follow the
 // direction of the comb, not the horizontal sections used for the skull.
 const scalp=(theta:number,u:number,pad=0)=>{
  const fc=cos(theta);
  const bottom=47*max(0,fc)-67*ease(-.06,-.72,fc)+22*Math.exp(-fc*fc*20)
   +4*sin(theta*3)*max(0,fc)+3.2*sin(13*theta);
  const y=lerp(bottom,127,1-pow(1-u,1.55));
  const q=theta-u*.33;
  const fullness=Math.sqrt(max(0,1-pow(max(0,(y-29)/98),2)));
  const radius=fullness*(1-.36*ease(-12,-73,y));
  const ridge=2.2*sin(q*10+u*.85)+1.3*sin(q*16);
  const dz=(fc>0?116:112)+pad+ridge;
  return at((83+pad+ridge)*radius*sin(theta)-7*u, y,6+dz*radius*fc-23*pow(u,3));
 };
 const cap=m.grid(40,12,(i,j)=>{
  const a=i*PI/20,u=max(0,j-1)/12;
  const p=scalp(a,u,j===0?-13:0);
  if(j===0)p.y+=2;
  const tone=.9+.16*sin(11*(a-u*.24))+.05*cos(17*a-.6*u);
  return m.put(p,c.hair,r.head,hair,j===0?.5:tone*1.28,comb(i/40,u));
  },false,true,'both');
 const crown=m.put(scalp(0,1),c.hair,r.head,hair,1,comb(.5,1));
 for(let i=0;i<40;i++)m.tri(cap[12][i],cap[12][i+1],crown);

 if(c.id===3){
  // A blunt cut arcs around the cups and kicks out over the collar. The
  // ends follow the hair joint while the arch stays snug against the head.
  const shape=(u:number,t:number,d=0)=>{
   const a=lerp(1.44,2*PI-1.33,u),back=-cos(a);
   const side=sin(a);
   const y=lerp(-88-18*back+18*side-4*cos(a*11),103,t);
   const curl=4*cos(12*a+t*.51)+2*cos(17*a)-9*t;
   const turn=1-.8*ease(.56,1,t);
   const x=(86-8*sin(PI*t)+curl+d)*turn*side;
   const z=(121+curl+d)*turn*cos(a)-20*(1-t)*side*side-5*(1-t)**3;
   return at(x,y,z);
  };
  const bob=m.grid(30,11,(i,j)=>{
   const u=i/30,t=max(0,j-1)/10;
   const p=shape(u,t,j?0:-31);
   if(!j){p.y+=11;p.z+=25;}
   return m.put(p,c.hair,mix(r.head,r.hair,.37*(1-t)**2),hair,
    j?.92+.23*sin(u*37+t*1.3):.46,comb(u,t));
  },false,false,'both');
  for(const i of [0,30]){
   m.grid(1,10,(k,j)=>{
    if(!k)return bob[j+1][i];
    const p=shape(i/30,j/10,-29);p.z+=26;
    return m.put(p,c.hair,mix(r.head,r.hair,.37*(1-j/10)**2),hair,.68);
   },i===0);
  }
  for(let i=0;i<12;i++){
   const u=i/11,theta=1.44+3.51*u;
   const path:Strand[]=[];
   for(let j=0;j<=5;j++){
    const t=j/5,p=shape(u+.032*sin(t*PI),t,2);
    if(!j)p.y-=6+6*(i%2);
    path.push([p,[1,12,14,17,14,3][j],j?5:1]);
   }
   m.sweep(path,v(cos(theta),0,-sin(theta)),i===7?c.light:c.hair,
    j=>mix(r.head,r.hair,.37*(1-j/5)**2),hair,5,.26);
  }
  lock([[-29,93,31,7],[-44,69,83,19],[-63,45,81,21],[-73,20,57,17],[-75,-13,48,13],[-73,-44,47,11],[-79,-73,55,3]],v(1,0,1),c.hair,.24,8);
  lock([[52,79,56,10],[60,51,81,13],[69,22,62,16],[74,-5,49,16],[73,-41,46,13],[77,-56,49,1]],v(1,0,-1),c.hair,.2,8);
  lock([[31,88,43,11],[25,70,96,22],[9,52,115,22],[-16,39,115,19],[-43,33,101,13],[-63,26,78,4],[-74,19,53,.6]],v(1),c.hair,.04,8);
  lock([[28,66,101,11],[16,52,114,14],[3,39,118,10],[-19,28,114,7],[-52,24,97,.8]],v(1),c.hair,.09);
  lock([[34,87,70,3],[13,66,111,3],[-7,49,126,2],[-31,41,117,1.9],[-55,34,96,.45]],v(1),c.light,.04);
  lock([[30,84,69,8],[40,69,97,21],[58,49,86,16],[69,21,63,12],[64,2,69,.72]],v(1,0,-1),c.hair,.04);
  phones(m,r);
  return;
 }

 // The lower edge splits into tapered sweeps behind each ear. These wrap
 // up and over the foundation and change the contour in rear three-quarter.
 for(let i=0;i<10;i++){
  const theta=1.85+i*.282+.045*sin(i);
  const path:Strand[]=[];
  for(let j=0;j<=7;j++){
   const u=j/7,t=theta+.45*sin(2*u+theta)*u;
   const p=scalp(t,.87*u,j===0?-3:1.6);
   if(!j){p.y-=3+(i*17)%11;p.z+=5;}
   const wide=1.3+sin(u*PI)*(i%2===0?15:10);
   path.push([p,wide,wide*.43]);
  }
  m.sweep(path,v(cos(theta),0,-sin(theta)),i%4===2?0x342832:c.hair,r.head,hair,5,.31);
 }

 // Offset part with a deep sweep over her right temple. A thin lock escapes
 // from under the heavier fringe, ending just below the outer eye corner.
 lock([[14,81,79,6],[5,71,101,19],[0,58,112,21],[-13,43,113,18],[-35,30,104,14],[-55,18,83,9],[-67,6,67,.45]],v(1),c.hair,.1,8);
 lock([[-7,96,59,8],[-29,79,88,18],[-47,58,89,17],[-62,36,76,14],[-71,14,56,9],[-70,-9,52,6],[-66,-32,58,.5]],v(1,0,.5),c.hair,.15,8);
 lock([[-17,63,102,5],[-23,46,113,7],[-33,33,110,5],[-38,20,103,3.6],[-43,8,98,.22]],v(1),c.hair,.12,6);
 lock([[-19,74,97,5],[-33,57,107,10],[-45,44,101,10],[-58,30,87,6],[-67,21,67,.25]],v(1,0,1),c.hair,.04);
 lock([[-16,80,98,.6],[-31,69,109,2],[-50,53,95,2.3],[-62,37,81,1],[-68,24,71,.2]],v(1,0,1),c.light,.04);
 lock([[2,72,97,6],[19,60,108,17],[39,50,98,18],[57,45,83,15],[71,43,61,11],[80,49,34,8],[81,62,8,3],[73,69,-12,.3]],v(0,1),c.hair,.05,8);
 lock([[10,65,102,2],[25,48,108,6],[46,38,92,5],[63,29,77,.22]],v(0,1),c.hair,.08);
 lock([[61,36,76,3],[68,22,64,6],[72,8,44,5],[70,-12,34,.32]],v(1,0,-1));
 for(let j=0;j<2;j++){
  m.sweep([[at(54+j*3,47-j*9,89-j*4),.7],[at(60+j*3,48-j*9,92-j*5),2.3],[at(72+j*2,51-j*9,78-j*5),2.2],[at(79+j,53-j*9,63-j*4),2],[at(76+j*2,53-j*9,57-j*3),.8]],v(0,1),c.accent,r.head,alloy,6);
 }

 // Fold two bands of hair about a tie instead of placing a ball on top.
 const loop=(a:number,t:number,extra=0)=>{
  const width=pow(max(0,sin(t*PI)),.55)*(1+.13*cos(3*a+t*2));
  return at(-18+cos(a)*(44+extra)*width-8*t,101+79*t+sin(a)*7,-51+sin(a)*(42+extra)*width-10*t);
 };
 m.grid(20,9,(i,j)=>{
  const a=i*PI/10;
  return m.put(loop(a,j/9),c.hair,mix(r.head,r.hair,j/9),hair,.93+.26*sin(a*4+j*.65));
 },true,true,'both');
 for(let i=0;i<6;i++){
  const points:Strand[]=[];
  for(let j=0;j<=6;j++){
   const t=j/6;
   points.push([loop(i*PI/3+t*1.55,.13+.86*t,1),2+9*sin(t*PI),1+3*sin(t*PI)]);
  }
  m.sweep(points,v(1,0,.6),i===4?c.light:c.hair,j=>mix(r.head,r.hair,j/6),hair,6,.35);
 }
 lock([[-11,115,-37,5],[8,128,-32,8],[28,138,-34,7],[44,153,-38,.25]],v(0,1),c.hair,.8);
 lock([[4,123,-43,4],[26,125,-50,7],[46,132,-46,.32]],v(0,1),c.hair,1);
 lock([[-36,119,-55,5],[-62,131,-50,6],[-79,150,-55,.25]],v(0,1),c.hair,.7);
 const tie:Strand[]=Array.from({length:17},(_,i)=>[loop(i*PI/8,.255,4),3.8]);
 m.sweep(tie,v(0,1),c.accent,r.hair,alloy,6);
 m.sweep([[at(-97,114,-64),1],[at(-92,116,-63),2.9],[at(39,156,-44),2],[at(48,159,-43),.4]],v(0,1),0xdca56d,r.hair,alloy,6);
}
