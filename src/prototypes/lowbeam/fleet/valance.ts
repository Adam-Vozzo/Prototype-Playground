import { coat, end, side, sides, unit, type Finish, type Panels, type Point } from './mesh';
import { cheek, edge, faceAt, flankAt, joinZ, span } from './coachwork';
import type { Shape } from './dimensions';
import { plateTile } from './atlas';
import { clamp, lerp, pressing, sheet, type Die } from './press';

type Level=[fraction:number,reach:number,sideInset:number,finish:Finish];
function bumperHeight(s:Shape,e:number) {
  return s.kind===5?.650:s.kind===4?.553:e<0?.505:.524;
}

function bumperSkin(s:Shape,e:number) {
  const tall=s.kind>=4, dark=s.kind===3||tall;
  const paint=dark?coat.cladding:coat.body;
  const belt=dark?coat.plastic:s.kind===2?coat.seal:coat.recess;
  const rim=s.kind===2?coat.satin:dark?coat.plastic:coat.lip;
  const levels:Level[]=[
    [0,-.009,.066,coat.tread],[.038,.015,.046,coat.tread],
    [.104,.032,.021,paint],[.166,.036,.012,paint],
    [.42,.045,.005,paint],[.52,.049,.002,paint],
    [.561,.045,.007,coat.seal],[.59,.046,.004,belt],
    [.635,.052,.002,belt],[.738,.052,.002,belt],
    [.774,.047,.005,rim],[.79,.045,.007,paint],
    [.843,.046,.003,paint],[.915,.041,.006,paint],
    [.971,.029,.012,paint],[.993,.018,.016,coat.seal],[1,-.026,.055,coat.tread],
  ];
  const low=s.sill+.003,high=bumperHeight(s,e);
  const half=span(s);
  function at(q:number,t:number,d:number):Point {
    const sign=Math.sign(q),u=Math.abs(q);
    const {x,z,nx,nz}=edge(s,e,Math.min(u,half));
    let j=1;
    while(j<levels.length-1&&t>levels[j][0])j++;
    const a=levels[j-1],b=levels[j];
    const f=clamp((t-a[0])/(b[0]-a[0]));
    const reach=lerp(a[1],b[1],f),sideInset=lerp(a[2],b[2],f);
    const y=lerp(low,high,t)+.008*(u/half)**2;
    const wrap=Math.max(0,u-half);
    const fold=clamp((wrap-.027)/.031);
    return [sign*(x+nx*(d-sideInset-.04*fold)),y,z+nz*(reach+d)-e*wrap];
  }
  return {at,levels,low,high};
}

export function valance(m:Panels,s:Shape,e:number) {
  const {at,levels,low,high}=bumperSkin(s,e);
  const face=cheek(s),extent=span(s);
  const trim=s.kind===2?coat.bright:s.kind===3?coat.cladding:coat.lip;
  const pos=(q:number,y:number,d:number)=>at(q,(y-low)/(high-low),d);
  for(const k of sides){
    const qs=[0,.28*face,.55*face,.8*face,face];
    for(let j=1;j<=8;j++)qs.push(lerp(face,extent,j/8));
    qs.push(extent+.027,extent+.058);
    const row=(q:number,t:number)=>at(k*q,t,0);
    const n=(q:number,t:number)=>{
      const {nx,nz}=edge(s,e,Math.min(extent,q));
      const a=row(q,t-.017),b=row(q,t+.017);
      const rise=b[1]-a[1];
      return unit(k*nx*rise,k*nx*(a[0]-b[0])+nz*(a[2]-b[2]),nz*rise);
    };
    for(let j=1;j<qs.length;j++){
      const a=qs[j-1],b=qs[j];
      for(let i=1;i<levels.length;i++){
        const t=levels[i-1][0],u=levels[i][0];
        const out=b>extent?side(k):n((a+b)*.5,(t+u)*.5);
        m.patch(row(a,t),row(b,t),row(b,u),row(a,u),levels[i-1][3],out,undefined,
          [n(a,t),n(b,t),n(b,u),n(a,u)]);
      }
      m.patch(row(a,0),row(b,0),[k*.41,low,joinZ(s,e)],[k*.41,low,joinZ(s,e)],coat.tread,[0,-1,0]);
    }
    const y=lerp(low,high,e<0?.359:.676);
    const width=e<0?.195:.181,h=e<0?.078:.045;
    const q0=face-.059;
    const opening:Die=(u,v,d)=>pos(k*(q0+u*width),y+h*(.5-v),d);
    pressing(m,opening,unit(k*.26,0,e),width,h,.020,[
      [0,.002,coat.recess],[.003,.009,coat.seal],[.010,.011,e<0?coat.plastic:coat.reflector],
    ],3,2,2);
    if(e<0){
      const lens:Die=(u,v,d)=>opening(.165+.67*u,.198+.61*v,d+.012);
      pressing(m,lens,unit(k*.26,0,e),width*.67,h*.61,.019,[
        [0,0,coat.gunmetal],[.004,.003,s.kind===3?coat.amber:coat.clear],
      ],2);
    }
    const z=joinZ(s,e)-e*.059;
    sheet(m,(u,v)=>flankAt(s,k,z-e*.004*u,lerp(high,low+.037,v),.003),side(k),coat.seal,1,10);
  }
  if(e===1)return;
  const height=(high-low)*.432;
  const width=s.kind===5?1.32:1.12;
  const lower:Die=(u,v,d)=>pos((u-.5)*(width-.105*v),low+height*(1.305-v),d);
  pressing(m,lower,end(e),width,height,.044,[
    [0,.002,trim],[.006,.010,coat.seal],[.013,.008,coat.void],
  ],9,3,3);
  for(const v of [.39,.675]) {
    sheet(m,(u,t)=>lower(.035+.93*u,v+.066*t,.016-.006*t),end(e),
      s.kind===2?coat.satin:coat.gunmetal,10,1);
  }
}

// Registration face, folded edge and small mounting bosses. Keep the face
// planar so the kana and number groups stay legible at an oblique angle.
export function registration(m:Panels,s:Shape,e:number,x:number,y:number,z:number) {
  const scale=s.kind===5?1.13:1;
  const w=.362*scale,h=.181*scale;
  const plate:Die=(u,v,d)=>[x+e*w*(u-.5),y+(.5-v)*h,z+e*d];
  pressing(m,plate,end(e),w,h,.013,[
    [0,-.018,coat.seal],[.002,-.002,coat.gunmetal],[.006,.001,coat.satin],
    [.010,.003,coat.plate],
  ],1,1,3,plateTile(s.kind));
  for(const k of sides){
    const px=x+k*.129*scale,py=y+.055*scale;
    const boss:Point=[px,py,z+.004*e];
    m.tube(boss,[px,py,z+.009*e],k<0&&e>0?.010:.006,coat.iron,8,coat.satin);
  }
}

export function frontPlate(m:Panels,s:Shape) {
  const y=s.kind===5?.488:s.kind===4?.391:.354;
  registration(m,s,-1,0,y,s.front+.011);
}

export function rearPlinth(m:Panels,s:Shape) {
  const y=[.671,.686,.684,.718,.761][s.kind],wide=s.kind===3||s.kind===4;
  const w=wide?.556:s.kind===1?.518:.562;
  const h=wide?.258:.227;
  const centre:Die=(u,v,d)=>faceAt(s,1,(u-.5)*w,y+h*(.5-v),d);
  const frame=s.kind===0?coat.plastic:coat.recess;
  pressing(m,centre,end(1),w,h,.039,[
    [0,.007,frame],[.005,.017,frame],[.016,.022,coat.recess],[.024,.014,coat.seal],
  ],4,4,3);
  registration(m,s,1,0,y-.006,s.rear-.048);
  const handle:Die=(u,v,d)=>faceAt(s,1,(u-.5)*.381,y+.109+(.5-v)*.035,d);
  pressing(m,handle,end(1),.381,.035,.015,[
    [0,.012,coat.seal],[.005,.041,s.kind===0||wide?coat.gunmetal:coat.bright],
  ],3,1,3);
  for(const k of sides){
    const center=handle(.5+k*.275,1,.033);
    m.box(center[0],center[1]-.002,center[2],.066,.006,.018,coat.clear);
  }
  if(s.kind===4){
    const band=(top:number,h:number,f:Finish)=>{
      for(const k of sides)sheet(m,(u,v)=>faceAt(s,1,k*u*span(s),top-v*h,.007),
        unit(k*.7,0,1),f,18,3);
    };
    band(1.023,.109,coat.gold);
    band(.911,.035,coat.blue);
  }
}
