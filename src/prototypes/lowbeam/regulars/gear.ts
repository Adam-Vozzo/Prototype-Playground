import {twill} from './dye.ts';
import {abs,alloy,cos,enamel,fabric,knit,max,min,mix,nylon,PI,sides,sin,v,type Bind,type Pattern,type Strand} from './pattern.ts';
import type {Rig} from './rig.ts';

export function gear(m:Pattern,r:Rig){
 switch(r.cut.id){
  case 1: hood(m,r);break;
  case 2: satchel(m,r);break;
  case 4: harness(m,r);break;
 }
}

function hood(m:Pattern,r:Rig){
 const {cut:c,chest}=r;
 // Laid flat against the shoulder blades, with a shallow pocket behind
 // the lip. The doubled hem sits proud of the coat along the lower edge.
 const drape=(x:number,t:number,extra=0)=>{
  const a=abs(x);
  const lower=1188+172*a**1.43;
  const upper=1459-72*a**2-30*cos(PI*x);
  const y=lower+(upper-lower)*t;
  const slouch=sin(t*PI)*20+sin(t*PI*3+3*x)*4;
  const fold=sin(x*13+t*2.8)*4+sin(8*x-6*t)*3;
  const depth=151+slouch+fold-66*a**2+13*t;
  return v(x*(185+11*sin(t*PI)-21*t),y,-depth-extra);
 };
 const rows=[[-.025,-13],[0,3],[.055,5],[.16,1],[.32,0],[.5,0],[.66,-3],[.8,0],[.92,9],
  [1,9],[1.012,4],[.991,-7],[.86,-12],[.69,-22]];
 m.grid(18,rows.length-1,(i,j)=>{
  const x=i/9-1,[t,d]=rows[j];
  const p=drape(x,t,d);
  if(j===rows.length-1)p.z+=22;
  return m.put(p,c.yoke,chest,nylon,j>10?.51:j===8?1.26:j<2?.68:.92+.19*sin(x*5+t),twill(i/18,t));
 },true);
 for(const s of sides){
  m.grid(2,rows.length-1,(i,j)=>{
   const [t,d]=rows[j],p=drape(s,t,d);
   p.x-=i*14*s;p.z+=i*22;
   if(j===rows.length-1)p.z+=22;
   return m.put(p,c.yoke,chest,nylon,.65);
  },s<0);
 }
 const tape:Strand[]=[];
 for(let i=0;i<=18;i++)tape.push([drape(i/9-1,.32,3.8),4.7,2.7]);
 m.sweep(tape,v(0,1),c.tape,chest,nylon,5);
 const hem:Strand[]=[];
 for(let i=0;i<=18;i++)hem.push([drape(i/9-1,.96,10),4.7,2.7]);
 m.sweep(hem,v(0,1),c.shell,chest,nylon,6);
}

function satchel(m:Pattern,r:Rig){
 const {cut:c,chest,tab}=r;
 const black=0x1d212b,canvas=0x353743,bronze=0xada68e;
 const joint=v(-118,1204,-135);
 r.rest[tab].copy(joint);
 r.bones[tab].position.copy(joint).sub(r.rest[r.hips]);
 const mount:Bind=mix(tab,chest,.38);
 // An asymmetric messenger bag. The far corner rides lower as the
 // shoulder strap tightens. The gusset bows around the small of the back.
 const bag=(x:number,y:number,z:number)=>v(32+.974*x+.228*y,1067-.228*x+.974*y,
  -176+z+28*(x/185)**2-.09*y);
 const outline=[
  [0,54],[80,54],[156,54],[179,51],[187,44],[189,28],[189,-29],[187,-45],[177,-51],
  [88,-54],[0,-54],[-88,-54],[-177,-51],[-187,-45],[-189,-29],[-189,28],[-187,44],[-179,51],[-156,54],[-80,54]
 ];
 const seams=[[-113,.93,.61],[-111,.98,.77],[-102,1,.86],[-91,1,.96],
  [-52,.99,.9],[-8,1.013,1],[48,1,.97],[82,1.014,.92],[100,.99,.74],[102,.955,.64]];
 const rim=m.grid(20,seams.length-1,(i,j)=>{
  const [x,z]=outline[i%20],[y,k,shade]=seams[j];
  const side=abs(x)>180;
  return m.put(bag(x*k,y,z*k+2*sin(.05*y+.03*x)),side?black:canvas,mount,fabric,shade,twill(i/20,j/9));
 },false,true);
 for(const j of [0,seams.length-1]){
  const center=m.put(bag(0,seams[j][0],0),black,mount,fabric);
  for(let i=0;i<20;i++){
   if(j)m.tri(center,rim[j][i],rim[j][i+1]);
   else m.tri(center,rim[j][i+1],rim[j][i]);
  }
 }
 // The flap turns once at the base, once over the top seam and back
 // into the bag. A bound edge, two keeper loops and exposed mail sit on it.
 const flap=[[-24,-49],[-24,-66],[-19,-68],[-6,-68],[22,-66],[85,-62],
  [103,-56],[112,-48],[116,-32],[116,30],[112,43],[92,51]];
 m.grid(12,flap.length-1,(i,j)=>{
  const [y,z]=flap[j],x=(i-6)*30.7;
  const end=(i===0||i===12);
  const p=bag(x,y+max(0,4-j)*(end?2:-.41),z+2*sin(x*.04+j*.5));
  return m.put(p,j<2||end?black:canvas,mount,nylon,j===1?.83:.98,twill(i/12,j/11));
 },true);
 const edge:Strand[]=[];
 for(let i=0;i<=12;i++)edge.push([bag((i-6)*30.7,-13+(i===0||i===12?9:0),-71),5.6,2.9]);
 m.sweep(edge,v(0,1),c.tape,mount,nylon,6);
 for(const s of sides){
  const buckle=(x:number,y:number,z:number)=>bag(s*131+x,y,z);
  m.sweep([[buckle(0,-103,-55),10,3],[buckle(0,-79,-62),12,3],
   [buckle(0,-49,-66),12,3],[buckle(0,-27,-70),12,3],[buckle(0,24,-70),12,3]],
   v(1),black,mount,fabric,6);
  m.sweep([[buckle(-17,-37,-71),11,5],[buckle(-12,-37,-71),14,6],
   [buckle(12,-37,-71),14,6],[buckle(17,-37,-71),11,5]],v(0,1),bronze,mount,alloy,8);
  m.sweep([[buckle(-12,-36,-77),6,1],[buckle(12,-36,-77),6,1]],v(0,1),black,mount,enamel,4);
 }
 for(let sheet=0;sheet<3;sheet++){
  const x0=80+sheet*10,y0=123+sheet*9;
  const paper=(x:number,y:number)=>bag(x0+x,y0+y+x*(.09-.06*sheet),12+sheet*6);
  const corners=[paper(-48,-40),paper(54,-40),paper(54,0),paper(-48,0)];
  const col=[0xc0b79d,0xe7d5b1,0xece9dd][sheet];
  for(const back of [false,true]){
   const ids=corners.map(p=>m.put(p,col,mount,fabric));
   m.quad(ids[0],ids[1],ids[2],ids[3],back);
  }
  m.sweep([[corners[3],1.5],[corners[2],1.5]],v(0,1),0xd1c9bb,mount,fabric,4);
 }
 // Webbing is a ribbon with a rounded edge. Its local flat direction is
 // constrained by the cloth where it rolls over the shoulder and hip.
 const wrap=[
  [-124,1204,-153,-.24,0,-1],[-123,1275,-134,-.3,0,-1],[-124,1352,-112,-.36,.22,-1],
  [-128,1410,-84,-.35,.47,-1],[-128,1458,-53,-.16,.81,-.6],[-126,1482,-18,0,1,-.29],
  [-122,1484,12,0,1,.18],[-117,1464,55,-.2,.82,.65],[-107,1430,88,-.34,.43,1],
  [-87,1384,119,-.38,.29,1],[-60,1337,144,-.25,.18,1],[-30,1294,158,-.15,.1,1],
  [1,1253,161,0,.04,1],[37,1210,147,.18,.02,1],[72,1168,130,.38,0,1],
  [106,1128,104,.57,0,1],[139,1091,81,.77,0,.85],[166,1064,54,1,0,.5],
  [182,1049,20,1,0,.14],[188,1039,-9,1,0,-.08],[193,1032,-59,1,0,-.27],
  [196,1024,-101,1,0,-.42],[197,1018,-149,1,0,-.47]
 ];
 const path=wrap.map(([x,y,z,nx,ny,nz],i)=>{
  const normal=v(nx,ny,nz).normalize(),p=v(x,y,z);
  const before=wrap[max(0,i-1)],after=wrap[min(wrap.length-1,i+1)];
  const along=v(after[0]-before[0],after[1]-before[1],after[2]-before[2]).normalize();
  const across=normal.clone().cross(along).normalize();
  normal.crossVectors(along,across);
  const weight=i<3?mix(tab,chest,.38+.31*i):i<14?chest:mix(chest,tab,min(.62,(i-13)*.095));
  return {p,across,normal,weight};
 });
 const section=(j:number,x:number,z:number)=>{
  const {p,across,normal}=path[j];
  return p.clone().addScaledVector(across,x).addScaledVector(normal,z);
 };
 const weave=[[21,2],[19,4],[-19,4],[-21,2],[-21,-2],[-19,-4],[19,-4],[21,-2]];
 m.grid(8,path.length-1,(i,j)=>{
  const [x,z]=weave[i%8];
  return m.put(section(j,x,z),black,path[j].weight,fabric,i===1||i===2?1.36:.81,twill(i/8,j/22));
 },false,true);
 for(const side of sides){
  const selvedge:Strand[]=path.map((_,j)=>[section(j,17*side,4.4),1.27]);
  m.sweep(selvedge,v(1),0x716557,j=>path[j].weight,fabric,4);
 }
 for(const [j,size] of [[9,7],[10,4]]){
  const {across}=path[j];
  m.sweep([[section(j,-26,5),size,4],[section(j,-23,6),size,5],
   [section(j,23,6),size,5],[section(j,26,5),size,4]],across.clone().cross(path[j].normal),bronze,chest,alloy,6);
 }
 for(const x of [-24,24]){
  m.sweep([[section(9,x,4),3.2],[section(10,x,5),3.2]],path[9].across,bronze,chest,alloy,6);
 }
 const label=bag(-55,42,-69),right=bag(55,42,-69);
 m.sweep([[label,15,2.3],[right,15,2.3]],v(.228,.974),black,mount,knit,6);
 for(let j=0;j<3;j++){
  const x=24-29*j;
  m.sweep([[bag(x+7,50,-72),5.4,1.6],[bag(x-7,34,-72),5.4,1.6]],v(1),j?c.tape:c.shell,mount,enamel,4);
 }
}

function harness(m:Pattern,r:Rig){
 const {cut:c,hips}=r;
 // Low waist adjusters and two folded extraction tabs on the shoulders.
 const belt=(t:number,y:number,extra=0)=>v((180+extra)*sin(t),y,(133+extra)*cos(t));
 const band=[[931,-9],[930,0],[935,5],[963,5],[970,3],[971,-8]];
 m.grid(36,band.length-1,(i,j)=>{
  const angle=i*PI/18;
  return m.put(belt(angle,band[j][0],band[j][1]),c.yoke,hips,knit,j>1&&j<4?1.1:.77,twill(i/36,j/5));
 },false,true);
 m.grid(4,2,(i,j)=>{
  const p=belt((i-2)*.13,936+j*13,10);
  return m.put(p,0x777a80,hips,alloy);
 });
 m.grid(2,1,(i,j)=>m.put(belt((i-1)*.13,940+18*j,13),c.yoke,hips,enamel));
 for(const a of r.arms){
  const s=a.s;
  const points=[[144,1450,57],[141,1474,32],[137,1484,12],[136,1484,-10],[137,1474,-36],[136,1446,-62]];
  const attachment=mix(r.chest,a.shoulder,.57);
  m.sweep(points.map(([x,y,z])=>[v(x*s,y,z),22,4]),v(1),c.yoke,attachment,nylon,8);
  m.sweep(points.slice(1,5).map(([x,y,z])=>[v((x+7)*s,y+3,z),3.2,2]),v(1),c.tape,attachment,nylon,5);
 }
}
