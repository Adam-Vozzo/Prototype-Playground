import {eyeY} from './cut.ts';
import {alloy,cos,enamel,fabric,knit,mix,PI,sides,sin,v,type Pattern,type Strand} from './pattern.ts';
import type {Rig} from './rig.ts';

// The steel strip passes over a padded arch. Each sliding end meets the
// pivot on its cup. The signal cable is attached to the wearer's left.
export function phones(m:Pattern,r:Rig){
 const {cut:c,head}=r;
 const black=0x1c1c28,trim=0x878699;
 const band:Strand[]=[],rail:Strand[]=[];
 for(let i=0;i<=24;i++){
  const t=(i-12)*PI/25;
  const p=v(112*sin(t),eyeY+22+116*cos(t),3-8*cos(t));
  band.push([p,i<4||i>20?12:20,i<4||i>20?5:9]);
  rail.push([p.clone().add(v(8*sin(t),10*cos(t),0)),8,2.25]);
 }
 m.sweep(band,v(0,0,1),black,head,knit,8);
 m.sweep(rail,v(0,0,1),trim,head,alloy,6);
 for(const s of sides){
  const cup=(x:number,y:number,z:number)=>v(x*s,eyeY-4+y,z+1);
  const layers=[
   [69,38,33,black],[78,52,42,black],[87,55,45,0x2b232e],[95,53,43,black],
   [98,48,39,black],[100,49,39,c.shell],[104,50,39,c.shell],[109,49,38,black],
   [114,42,31,black],[116,36,29,trim],[117,33,26,trim],[118,31,25,black],
   [120,29,22,c.yoke],[121,23,18,c.yoke],[121,4,3,c.yoke]
  ];
  const ring=m.grid(18,layers.length-1,(i,j)=>{
   const a=i*PI/9,[x,d,w,col]=layers[j];
   const y=d*cos(a);
   return m.put(cup(x,y,w*sin(a)-y*.16),col,head,j<5?knit:j===9||j===10?alloy:enamel);
  },s<0,true,'along');
  const end=ring[ring.length-1],center=m.put(cup(121,0,0),c.yoke,head,enamel);
  for(let i=0;i<18;i++){
   if(s>0)m.tri(end[i],end[i+1],center);
   else m.tri(end[i+1],end[i],center);
  }
  const mount:Strand[]=[[cup(114,62,-3),10,5],[cup(116,51,-3),12,6],[cup(118,28,-4),10,5]];
  m.sweep(mount,v(0,0,1),black,head,fabric,6);
  m.sweep([[cup(107,36,-5),8],[cup(121,36,-5),8],[cup(123,36,-5),5]],v(0,1),trim,head,alloy,8);
  for(let i=-1;i<=1;i++){
   const y=13-6*i*i;
   m.sweep([[cup(122,-y,i*7),1.95],[cup(122,y,i*7),1.95]],v(1),c.tape,head,enamel,4);
  }
 }
 const cable:Strand[]=[
  [v(105,1528,10),4.8],[v(109,1512,16),4.8],[v(118,1490,36),2.55],
  [v(127,1466,67),2.55],[v(137,1430,100),2.55],[v(147,1386,123),2.55],
  [v(142,1333,148),2.55],[v(127,1278,176),2.55],[v(91,1221,186),2.55],
  [v(72,1170,173),2.55],[v(76,1120,168),2.55],[v(96,1086,161),2.55],
  [v(131,1062,132),2.55],[v(150,1045,95),2.55]
 ];
 m.sweep(cable,v(1),0x25232f,j=>j<2?head:j<6?mix(head,r.chest,(j-1)/5):
   j<10?r.chest:mix(r.chest,r.hips,(j-9)*.17),enamel,5);
}
