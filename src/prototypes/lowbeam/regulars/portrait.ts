import {eyeY, neckY} from './cut.ts';
import {cheek,eyePrint} from './dye.ts';
import {abs,alloy,bell,cos,ease,eye,hair,lerp,max,min,mix,PI,pow,sat,sides,sin,skin,v,type Pattern} from './pattern.ts';
import {lidTravel,type Rig} from './rig.ts';

// Horizontal sculpt sections from the underside of the jaw to the crown.
// y from the eye line, zygoma, face, occiput, bridge, half width, alar wing.
const skull=[
 [-97, 3, 77,  69, 0, 9,0],[-95,15, 85,  53, 0, 9,0],
 [-90,25, 91,  34, 0, 9,0],[-83,35, 94,  17, 0, 9,0],
 [-75,43, 93.7,-7, 0, 9,0],[-66,50, 93.3,-28, 0, 9,0],
 [-57,54, 94.6,-52, 0, 9,0],[-51,57, 95.5,-64, 0, 9,0],
 [-46,58, 96.1,-72, 0, 9,0],[-41,60, 96.4,-77, 0, 9,0],
 [-35,62, 96.6,-83, 1, 8,1],[-32,63, 96.5,-85, 6, 7,4],
 [-29,64, 96.4,-87,14, 7,7],[-26,65, 96.3,-89,20, 8,6],
 [-23,66, 96.2,-91,21, 9,4],[-19,67, 96.0,-93,19, 9,1],
 [-13,69, 95.7,-95,16, 8,0],[ -7,70, 95.4,-97,13, 8,0],
 [ -3,71, 95.4,-98,11, 8,0],[  2,71, 95.6,-99, 9, 8,0],
 [  7,72, 96,-100, 6, 9,0],[ 11,72, 97,-100, 4,10,0],
 [ 16,73, 98,-101, 2,11,0],[ 23,74, 99,-101, 0,12,0],
 [ 35,74, 99,-100, 0,12,0],[ 49,74, 97, -98, 0,12,0],
 [ 65,71, 91, -93, 0,12,0],[ 80,65, 79, -84, 0,12,0],
 [ 94,54, 65, -74, 0,12,0],[105,40, 45, -57, 0,12,0],
 [112,24, 25, -36, 0,12,0],[115, 3, -3, -12, 0,12,0]
];
const stations=[0,.055,.114,.173,.226,.3,.375,.45,.525,.6,.68,.76,.85,.93,.98,1];
const half=stations.length-1,arc=half*2;

export function portrait(m:Pattern,r:Rig){
 const c=r.cut,head=r.head;
 const beard=c.id===1,radio=c.id===3,lined=c.id===0||radio;
 const noseWidth=[1,1.18,.96,1.12,1.05][c.id];
 const eyeWidth=[34,31.4,33.2,34,32.7][c.id];
 const openingHeight=[10.3,8.7,10.8,10.25,9.5][c.id];
 const arch=[4.7,2.2,3.6,6.3,2.8][c.id];
 const tilt=[1,-.55,-1.8,1.65,.25][c.id];
 const hood=[.73,.93,.66,.81,.97][c.id];
 const offset=[.03,-.13,.05,.14,-.04][c.id];
 // Keep the eyes and ears on the common rig while changing the lower
 // profile. Tetsu has a square beard line, Kei a shorter, rounder chin.
 const [chin,length,corner,cheekbone,underlip]=[
  [1,0,.5,2.45,1.1],[4.8,3,4.2,1.4,1.87],[-2,-6,1.3,1.3,.9],
  [-.4,-2,-1,3.45,1.77],[2,1,2,1.6,1.45]
 ][c.id];
 const rows=skull.map(([y,width,f,b,bridge,span,wing])=>{
  const jaw=ease(-55,-95,y);
  return {
   y:y-length*jaw,w:width*c.face*lerp(c.jaw,1,ease(-78,-18,y))
    +corner*bell(y,-78,12)*ease(-97,-85,y),
   f:f+chin*jaw,b,bridge:bridge*c.nose,span,wing
  };
 });
 const depth=(x:number,j:number)=>{
  const {w,f,b,bridge,span,wing,y}=rows[j],a=abs(x),u=min(a/w,1);
  const side=1-Math.sqrt(1-u*u);
  return 6+f-(f-b)*.5*pow(side,1.24)
   +bridge*bell(x,0,span*noseWidth)+wing*bell(a,10.3*noseWidth,4.3*noseWidth)
   -7*bell(a,31,17)*bell(y,2,10)+2*bell(a,30,21)*bell(y,14,8)
   +cheekbone*bell(a,42,16)*bell(y,-18,11)-3*bell(a,21,9)*bell(y,-40,12)
   +1.8*bell(a,0,16)*bell(y,-45,10)-underlip*bell(a,0,22)*bell(y,-57,5.5);
 };

 // Evaluate appliqué against the same measured rings as the cheek. This
 // keeps the lashes and lip line close when the jaw or nose changes.
 const face=(x:number,y:number,d=0)=>{
  let j=0;
  while(j<rows.length-2&&rows[j+1].y<y)j++;
  return v(x,eyeY+y,lerp(depth(x,j),depth(x,j+1),(y-rows[j].y)/(rows[j+1].y-rows[j].y))+d);
 };
 const back=12;
 const section=(anterior:boolean)=>m.grid(anterior?arc:back,rows.length-1,(i,j)=>{
  const {w,y,f,b}=rows[j];
  const t=i*PI/back;
  const x=anterior?w*Math.sign(i-half)*stations[abs(i-half)]:cos(t)*w;
  const z=anterior||i===0||i===back?depth(x,j):6+(f+b)*.5-(f-b)*.5*sin(t);
  const bounce=anterior?.27*bell(y,-31,5)*bell(x,0,13):0;
  const shade=(.76+.24*ease(-97,-63,y))*(.88+.12*ease(-25,70,z))*(1-.11*ease(40,68,y))+bounce;
  const dark=beard&&!anterior&&y<-14;
  return m.put(v(x,eyeY+y,z),dark?c.hair:c.skin,head,dark?hair:skin,shade,anterior?cheek(x,y):undefined);
 },false,false,anterior?'along':'both');
 const front=section(true),rear=section(false);
 rows.forEach((_,j)=>{
  m.join(front[j][0],rear[j][back]);
  m.join(front[j][arc],rear[j][0]);
 });
 // The underside is visible in the crouch view. The lower ring turns
 // forwards under the chin before it meets the neck.
 for(const j of [0,rows.length-1]){
  const row=front[j].concat(rear[j].slice(1,-1));
  for(let i=1;i<row.length-1;i++){
   if(j)m.tri(row[0],row[i],row[i+1]);
   else m.tri(row[0],row[i+1],row[i]);
  }
 }
 const neck=[[neckY-52,85,67,-2,.67],[neckY-22,71,61,0,.82],[neckY+2,57,53,1,.91],
  [neckY+23,47,48,0,.81],[neckY+39,45,48,2,.56],[neckY+55,44,49,3,.43],[neckY+91,50,55,7,.4]];
 m.grid(20,neck.length-1,(i,j)=>{
  const t=i*PI/10,[y,a,b,z,shade]=neck[j];
  const bind=y<neckY?mix(r.chest,r.neck,ease(1385,1440,y)):mix(r.neck,head,ease(1455,1545,y)*.75);
  // Shallow ridges descend from behind either ear toward the collar.
  const ridge=bell(cos(t),.97-.113*j,.165)*sin(PI*j/6);
  const throat=bell(cos(t),1,.062)*bell(y,neckY+19,18);
  const relief=ridge*3+throat*(beard?3:1);
  const colour=shade*(.8+.16*cos(2*t)+.04*ridge);
  return m.put(v(sin(t)*(a+relief)*c.face,y,z+cos(t)*(b+relief)),c.id===4?c.yoke:c.skin,bind,skin,colour);
 },false,true,'both');

 const kohl=0x241822;
 // Both eyelids meet on a shallow arc. The upper travels farther than
 // the lower. Assigning the two edges of a lash identical weights keeps
 // the line visible even with the eye fully shut.
 const archAt=(t:number)=>pow(max(.011,sin(t*PI)),hood)*(1+(t-.5)*offset);
 const lid=(t:number,level:number)=>{
  const drop=((level-.42)*openingHeight+1.51)*archAt(t);
  return mix(head,drop>0?r.blink:r.lowerLid,abs(drop)/lidTravel);
 };
 for(const s of sides){
  const opening=(t:number,level:number,d:number)=>{
   const x=s*(31+(t-.5)*eyeWidth)*c.face;
   const arc=archAt(t);
   const y=(t-.5)*c.eyeTilt+(level-.42)*openingHeight*arc-.5;
   return face(x,y,d+arc*(1.35+1.42*sin(PI*level)));
  };
  m.grid(12,4,(i,j)=>{
   const p=opening(i/12,j/4,.85);
   const [u,w]=eyePrint(p.x-s*30.7*c.face,p.y-eyeY-.15);
   const index=m.put(p,0xfff9eb,lid(i/12,j/4),eye,.96,[u,w]);
   r.pupils.push({index,u,v:w});
   return index;
  },s<0,false,'across');
  // Lids narrow to a short, angled line at each outer canthus.
  for(const edge of [0,1]){
   m.grid(12,1,(i,j)=>{
    const t=i/12;
    const p=opening(t,edge,1.38);
    const thick=edge?(lined?1.18:.98)+(lined?1.9:1.07)*pow(t,.65):.22+.87*t;
    p.y+=(j-.5)*thick;
    return m.put(p,edge?kohl:0x78453b,lid(t,edge),hair);
   },s<0);
  }
  if(lined)m.grid(3,1,(i,j)=>{
   const t=i/3;
   return m.put(face(s*(47+7*t)*c.face,c.eyeTilt*.5-.65+4.2*t+(j-.5)*(2.8-2.6*t),1.15),kohl,head,hair);
  },s<0);
  m.grid(10,1,(i,j)=>{
   const t=i/10;
   const a=(13+40*t)*c.face;
   const y=(beard?11.25:13)+sin(t*PI*.88)*arch-3.4*ease(.66,1,t)+(s>0?tilt:0);
   const thick=(4.5+sin(t*PI)*1.5-4*ease(.62,1,t))*c.brow;
   const lift=(s===c.support?.58:.27)*sin(PI*(.15+.72*t));
   return m.put(face(s*a,y+(j-.5)*thick,1.3),c.hair,mix(head,r.smile,lift),hair);
  },s<0);
  m.grid(8,1,(i,j)=>{
   const t=i/8;
   const a=(17+30*t)*c.face;
   const y=5.2+sin(t*PI*.92)*4.15+1.4*t;
   return m.put(face(s*a,y+(j-.5)*(.25+.65*sin(t*PI)),.9),0x9a5546,r.head,skin);
  },s<0);
  m.grid(6,1,(i,j)=>{
   const t=i/6;
   const y=-31.1+sin(t*PI)*2.05+(j-.5)*(.18+sin(t*PI)*2);
   return m.put(face(s*(4.6+7*t)*noseWidth,y,1.05),0x642f2b,head,skin);
  },s<0);

  // The helix folds back towards a shaded concha. A single small hoop
  // goes through the lower lobe, clear of the jaw on a head turn.
  if(c.id>=3)continue;
  const ear=[[.09,71,.48],[.37,75,.6],[.59,74,.78],[.71,79,1],[.9,80,.96],[1,77,.84],[.93,71,.7],[.72,58,.65]];
  const shell=m.grid(16,ear.length-1,(i,j)=>{
   const t=i*PI/8,[a,d,shade]=ear[j];
   const y=cos(t)*26*a;
   const x=d*c.face+y*.11-5*pow(y/26,4)+sin(t)*a*3;
   return m.put(v(s*x,eyeY-11+y,10+sin(t)*(14+y*.1)*a-y*.21),c.skin,head,skin,shade);
  },s>0,true,'both');
  for(let i=1;i<15;i++){
   if(s>0)m.tri(shell[0][0],shell[0][i],shell[0][i+1]);
   else m.tri(shell[0][0],shell[0][i+1],shell[0][i]);
  }
  if(c.id===2&&s===-1)m.sweep([[v(-67,eyeY-33,12),3.5],[v(-73,eyeY-33,12),3.5],[v(-74,eyeY-33,12),1.2]],v(0,1),c.accent,head,alloy,8);
  if(c.id!==0)continue;
  const hoop=Array.from({length:15},(_,j)=>{
   const a=2*PI*j/14;
   return [v(s*(72*c.face+5*sin(a)),eyeY-41+9*cos(a),15+4*sin(a)),1.65] as [ReturnType<typeof v>,number];
  });
  m.sweep(hoop,v(-.65*s,0,1),c.accent,head,alloy,5);
 }

 const lips=[[0,.79],[.31,1.15],[.5,.86],[.67,.72],[1,.83]];
 const lipLine=(t:number)=>-46.3+[1.05,-.38,-1.32,.84,.28][c.id]*t+(beard?-.3:1.7)*t*t;
 const mouth=[21,24.5,21.5,23.8,22][c.id]*c.face;
 m.grid(18,lips.length-1,(i,j)=>{
  const t=i/9-1,x=t*mouth;
  const [h,shade]=lips[j];
  const top=(3.3+1.6*bell(abs(t),.26,.2))*max(.04,1-t*t);
  const bottom=5.2*pow(max(.04,1-t*t),1.24);
  const y=lipLine(t)+lerp(-bottom,top,h)*(radio?1.28:beard?.77:1);
  return m.put(face(x,y,-.27+.85*abs(t)+3.48*pow(sin(PI*h),.65)*(1-t*t)),c.lip,mix(head,r.smile,sat(abs(t)*1.1)),skin,shade);
 });
 m.grid(18,1,(i,j)=>{
  const t=i/9-1;
  const y=lipLine(t)+(j-.5)*(1.45-.5*t*t);
  return m.put(face(t*(mouth+.4),y,.86+(1-t*t)*2.72),0x541e25,mix(head,r.smile,sat(abs(t)*1.1)),skin);
 });
}
