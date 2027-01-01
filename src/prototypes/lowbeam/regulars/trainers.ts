import {alloy,cos,ease,enamel,fabric,knit,max,mix,PI,pow,sin,v,type Pattern,type Strand} from './pattern.ts';
import {twill} from './dye.ts';
import type {Rig,Leg} from './rig.ts';

// The last includes a lifted toe, a narrower instep and a heel counter.
// z, half width, medial shift, rocker, crest of vamp, wear.
const last=[
 [-75,11,0,7,76,.58],[-72,29,0,3,83,.8],[-62,42,0,1,86,.82],
 [-48,47,0,0,99,.92],[-20,49,0,0,133,.93],[8,47,1,2,145,.86],
 [32,45,2,4,143,.92],[50,46,0,3,137,.94],[67,47,-1,1,123,.96],
 [83,49,-2,0,106,.89],[98,52,-3,0,95,.96],[112,54,-4,0,84,.94],
 [131,55,-5,0,74,.95],[154,52,-7,2,66,.94],[173,44,-9,8,63,.89],
 [184,33,-10,12,61,.87],[191,18,-11,15,57,.77],[193,4,-12,16,54,.64]
];
const sole=[[0,.92,0x352f33],[3,1,0x493b31],[9,1.01,0x805e45],[11,1,0x58483c],
 [13,1.018,0xccb597],[26,1.018,0xdcd5bf],[29,1.002,0xbfb7a6],[31,.97,0x837467]];

export function trainers(m:Pattern,r:Rig,l:Leg){
 const {s,foot}=l,c=r.cut;
 const rain=c.id===1,courier=c.id===2,race=c.id===4;
 const x=r.rest[foot].x;
 const form=(j:number,t:number,extra=0)=>{
  const [z,w,d,y,top]=last[j];
  const a=t*PI;
  const apex=pow(max(0,sin(a)),.68);
  const b=31+y;
  return v(x+s*(d+cos(a)*(.962*w+extra)),b+apex*(top-b+extra),z);
 };
 const tail=last.length-1;
 const perimeter=2*last.length;
 const bottom=m.grid(perimeter,sole.length-1,(i,j)=>{
  const k=i%perimeter;
  const out=k<last.length;
  const a=out?k:perimeter-1-k;
  const [z,w,d,y,,wear]=last[a];
  const [h,size,col]=sole[j];
  const rubber=rain?(j<4?0x161926:j===6?0x56647d:c.yoke):race?(j<4?c.yoke:0x383a43):c.id===3?(j<4?c.yoke:0xd7c6c0):col;
  return m.put(v(x+s*(d+(out?1:-1)*size*w),h+y,z),rubber,foot,fabric,wear);
 },s>0,true,'along');
 for(let i=0;i<tail;i++){
  const k=perimeter-1-i;
  m.quad(bottom[0][i],bottom[0][i+1],bottom[0][k-1],bottom[0][k],s<0);
 }
 const upper=m.grid(10,tail,(i,j)=>{
  const rim=j<=3||j>=14||i===0||i===10;
  const tone=rain||race?rim?c.yoke:c.shoe:
   j<=3?0x8d8b83:j>=14?0xbeb7a2:i===0||i===10?0xb4ad9c:c.shoe;
  return m.put(form(j,i/10),tone,foot,fabric,last[j][5],twill(i/10,j/tail));
 },s<0,false,'both');
 for(const j of [0,tail]){
  const end=m.put(v(x+s*last[j][2],31+last[j][3],last[j][0]),0x887962,foot);
  for(let i=0;i<10;i++){
   if((j===0)===(s<0))m.tri(end,upper[j][i],upper[j][i+1]);
   else m.tri(end,upper[j][i+1],upper[j][i]);
  }
 }
 for(const side of [0,1]){
  // Contrasting quarter panel, edge piping and a row of metal eyelets.
  const where=(j:number,t:number,d=2)=>form(j,side?1-t:t,d);
  const stripe=[.19,.177,.147,.122,.095,.124,.15,.17,.15,.1,.03];
  for(const [colour,off,width] of [[rain||race?c.tape:c.shell,.0,.057],[c.yoke,.06,.021]]){
   m.strip(stripe.map((t,j)=>[where(j+2,t+off,3),where(j+2,t+off+width,3)]),colour,foot,enamel,(s<0)!==!!side);
  }
  const edge:Strand[]=[];
  for(let j=6;j<13;j++){
   const t=.293-.003*(j-6);
   edge.push([where(j,t,3),2.9]);
   if(j<7||j>11)continue;
   m.sweep([[where(j,t-.035,4),3.4],[where(j,t+.025,4),3.2]],v(0,0,1),0x837765,foot,alloy,5);
  }
  m.sweep(edge,v(0,0,1),0x918779,foot,knit,5);
 }
 for(let j=7;j<=11;j++){
  const lace:Strand[]=[];
  for(let i=0;i<7;i++){
   const p=form(j,.282+i*.073,5);
   p.z+=(i-3)*(j%2?1.3:-1.3);
   lace.push([p,3.05,2]);
  }
  m.sweep(lace,v(0,0,1),rain?0x85838b:race?c.yoke:j%2?0xece3ce:0xd6cdb7,foot,knit,5);
 }
 const sock=courier?[91,112,126,131,139,147,152,183,218]:[98,132,166,200];
 m.grid(12,sock.length-1,(i,j)=>{
  const a=i*PI/6;
  const y=sock[j],r=courier?41:36;
  const tone=courier&&(j===3||j===5)?c.tape:c.yoke;
  return m.put(v(x+r*sin(a),y,(r+3)*cos(a)),tone,mix(foot,l.shin,ease(100,180,y)),knit);
 },false,true);
}
