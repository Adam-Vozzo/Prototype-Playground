import {eyeY} from '../cut.ts';
import {abs,alloy,bell,cos,ease,mix,PI,pow,sides,sin,skin,v,type Pattern,type Side} from '../pattern.ts';
import type {Rig} from '../rig.ts';
import {print} from '../dye.ts';
import {faceInk,trim} from './ink.ts';

// Height from the pupils, width from midline, front and back depths,
// bridge height, bridge width. The chin turns into the underside of the
// jaw behind the lip rather than swinging forward into a second point.
const rings=[
 [-94,2,91,84],[-93.1,7,93,68],[-91,11,95,52],[-88,16,96,39],
 [-84,22,97,22],[-78,29,97,2],[-72,36,96,-15.45],[-64,42.6,96.61,-33.87],
 [-59,46.4,97.13,-43.66],[-55,49.26,97.54,-50.47],[-52,51.27,97.83,-55.06],
 [-50,52.54,98.02,-57.87],[-48,53.76,98.21,-60.48],[-44,56.02,98.57,-65.08],
 [-39,58.52,98.99,-70.02],[-36,59.88,99.25,-72.85,1,10],[-33.4,60.97,99.48,-75.19,4.3,8],
 [-31,61.91,99.71,-77.31,12,7],[-28,63.01,99.98,-79.86,19.4,7.3],[-25,63.99,100.26,-82.27,21.9,7.7],
 [-22,64.88,100.52,-84.54,20.1,8.4],[-17,66.15,100.84,-88.04,16,9],[-12,67.18,101.02,-91.02,12,9],
 [-5,68.34,101.12,-94.22,8.4,9],[0,69.03,101.38,-95.91,6,9],[5,69.59,102.02,-97.01,4,10],
 [10,70,103,-98,2,11],[15,71,104,-99,1,12],[21,72,105,-99],
 [30,73,105,-98],[42,74,103,-95],[58,72,97,-91],[74,68,89,-86],
 [89,60,76,-75],[99,48,61,-61],[106,32,44,-45],[111,12,20,-21],[112,3,5,-6]
];

export function face(m:Pattern,r:Rig){
 const head=r.head,c=r.cut;
 const half=30,h=half*2,n=22;
 const fore=m.grid(h,rings.length-1,(i,j)=>{
  const [y,w,f,b,ridge=0,span=10]=rings[j];
  const a=(i-half)*PI/h,x=sin(a)*w,l=abs(x);
  const socket=bell(l,32,20)*bell(y,2,10);
  const lips=(6.3*bell(y,-48,6.1)+5.73*bell(y,-54,4.9)-1.42*bell(y,-51,2.4))*bell(x,0,15);
  const depth=f-(f-b)*.5*pow(1-cos(a),1.22)+lips+.73*ridge*bell(x,0,span*1.16)
   +1.7*bell(l,7,3.8)*bell(y,-31,2.6)-2.2*socket
   +1.8*bell(l,38,17)*bell(y,-18,12)-.8*bell(l,24,9)*bell(y,-46,9);
  const shadow=1-.15*ease(41,70,l)-.18*ease(-66,-94,y)
    -.19*ease(30,80,y)-.25*ease(0,-43,x)*ease(-26,7,y);
  return m.put(v(x,eyeY+y+4.4*ease(-62,-94,y),depth),0xffffff,head,faceInk,shadow,print(361+x*4,450-y*4));
 },false,false,'along');
 const back=m.grid(n,rings.length-1,(i,j)=>{
  const [y,w,f,b]=rings[j],a=i*PI/n;
  return m.put(v(cos(a)*w,eyeY+y+4.4*ease(-62,-94,y),.5*(f+b)-.5*(f-b)*sin(a)),c.skin,head,skin,
    (.84-.2*sin(a))*(1-.2*ease(-43,-93,y)));
 },false,false,'both');
 for(let j=0;j<rings.length;j++){
  m.join(fore[j][h],back[j][0]);m.join(fore[j][0],back[j][n]);
 }
 for(const end of [0,rings.length-1]){
  const loop=fore[end].concat(back[end].slice(1,-1));
  const [y,,f,b]=rings[end];
  const centre=m.put(v(0,eyeY+y+4.4*ease(-62,-94,y),.5*(f+b)),c.skin,head,skin,.5);
  for(let i=0;i<loop.length;i++){
   const a=loop[i],b=loop[(i+1)%loop.length];
   if(end)m.tri(centre,a,b);else m.tri(centre,b,a);
  }
 }
 const sections=[[1338,69,69,-1,.54],[1398,59,53,-3,.73],[1425,45,45,-4,.96],
  [1444,38,40,-4,1],[1469,37,40,-5,.95],[1495,40,44,-5,.69],[1526,44,50,-5,.61],[1546,51,49,-3,.47]];
 m.grid(32,sections.length-1,(i,j)=>{
  const [y,w,d,z,k]=sections[j],a=i*PI/16;
  const bind=y<1440?mix(r.chest,r.neck,ease(1390,1440,y)):mix(r.neck,r.head,ease(1455,1540,y)*.73);
  const fold=bell(cos(a),.92-.125*j,.15)*sin(j*PI/7);
  const occlusion=.32*ease(1460,1497,y+18*cos(a)-9*sin(a));
  return m.put(v(sin(a)*(w+fold),y,z+cos(a)*(d+fold)),c.skin,bind,skin,k*(1-occlusion-.13*fold));
 },false,true,'both');
 for(const s of sides)ear(m,r,s);
}

function ear(m:Pattern,r:Rig,s:Side){
 const pt=(u:number,y:number,d:number)=>v(s*(69+u*.48+d*.85),eyeY-9+y,-.88*u+.48*d-1);
 const stages=[[.03,-8,.58],[.55,-7,.7],[.95,-4,.75],[1,1,1],[.94,4.6,1.1],[.74,6,1.05],
  [.59,4.2,.86],[.51,1,.64],[.32,-.5,.58],[.018,.3,.78]];
 m.grid(20,stages.length-1,(i,j)=>{
  const [f,z,k]=stages[j],a=i*PI/10,t=sin(a);
  return m.put(pt((15.6+3.2*t)*cos(a)*f+t*4,t*f*23+3,z),r.cut.skin,r.head,skin,k);
 },s<0,true,'both');
 m.sweep([[-4,-7,1],[-1,-5,2],[4,-3,2],[4,1,3],[-3,7,4],[-8,10,4]].map(([x,y,z],i)=>
  [pt(x,y,z),i===0||i===5?.12:.94,.65]),v(0,1),0x6b3421,r.head,trim,5);
 // A square, rolled nickel stud with a dark gasket behind the bezel.
 const corners=[[-.7,-1],[.7,-1],[1,-.7],[1,.7],[.7,1],[-.7,1],[-1,.7],[-1,-.7]];
 const rows=[[-1,5.3,0x271920],[4.5,5.3,0x201825],[5,4.85,0x948274],[8,4.85,0xddd7cc],
    [8.6,3.98,0xf9ead1],[8.65,.2,0xb3a799]];
 m.grid(8,rows.length-1,(i,j)=>{
  const [d,k,c]=rows[j],[a,b]=corners[i%8];return m.put(pt(-4+a*k,-15+b*k*1.18,d),c,r.head,alloy);
 },s<0,true,'omit');
}
