import { coat, side, sides, type Finish, type Panels, type Point } from './mesh';
import { belt, flankAt, joinZ, skinX } from './coachwork';
import { ease, lerp, pressing, sheet, type Die } from './press';
import { crestTile } from './atlas';
import type { Shape } from './dimensions';

export const latch=(s:Shape)=>[.422,.091,.105,.091,-.603,-2.094][s.kind];
export const trailing=(s:Shape)=>s.kind===4?.987:s.kind===3?1.074:1.116;
const lower=(s:Shape)=>s.sill+(s.kind<4?.085:.118);

function sideDie(s:Shape,k:number,z:number,y:number,w:number,h:number):Die {
  return (u,v,d)=>flankAt(s,k,z+w*(u-.5),y+h*(.5-v),d);
}

// Two folded edges and a dark 5 mm gap. Sample the changes of slope at the
// waist and along the sill so a door cut cannot float across a pressed line.
function vertical(m:Panels,s:Shape,k:number,at:(v:number)=>number,lowerY:number) {
  let last:Point[]=[];
  const cuts=[-.0057,-.0025,.0025,.0057];
  for(const t of [0,.025,.08,.15,.23,.33,.43,.56,.65,.70,.722,.753,.77,.78,.797,.822,.865,.91,.954,.98,1]){
    const z=at(t);
    const y=lerp(lowerY,belt(s,z)+.001,t);
    const row=cuts.map((dz,i)=>flankAt(s,k,z+dz,y,i===0||i===3?.0015:.0045));
    if(last.length)for(let i=1;i<row.length;i++) {
      m.patch(last[i-1],last[i],row[i],row[i-1],i===2?coat.void:coat.recess,side(k));
    }
    last=row;
  }
}

// The front doors of both cab-over vehicles clear the wheel house. Follow
// its crown into the step instead of ending the cut halfway down the wing.
function cabReturn(m:Panels,s:Shape,k:number) {
  const truck=s.kind===5;
  const [z]=s.axles;
  const path:number[][]=truck?
    [[-3.235,.988],[-3.225,.975],[-3.19,.969],[-2.95,.972],[-2.73,.979],[-2.61,.967]]:
    [[-1.955,.846],[-1.948,.822],[-1.912,.81],[-1.68,.803],[-1.56,.81],[-1.45,.798]];
  const radius=s.radius+(truck?.115:.124);
  for(let j=1;j<=11;j++) {
    const a=.21+(truck?1.025:1.283)*j/11;
    path.push([z+radius*Math.sin(a),s.radius+radius*Math.cos(a)]);
  }
  if(truck)path.push([-2.162,.603]);
  else path.push([-1.061,.361],[-1.055,lower(s)]);
  let prev:Point[]=[];
  for(let i=0;i<path.length;i++){
    const [x,y]=path[i];
    const [a,b]=path[Math.max(0,i-1)],[c,d]=path[Math.min(path.length-1,i+1)];
    const half=.003/Math.hypot(c-a,d-b);
    const row=sides.map(dir=>flankAt(s,k,x+dir*half*(d-b),y-dir*half*(c-a),.005));
    if(i)m.patch(prev[0],prev[1],row[1],row[0],coat.seal,side(k));
    prev=row;
  }
}

function pull(m:Panels,s:Shape,k:number,z:number,y:number,key:boolean) {
  const taxi=s.kind===2, tall=s.kind===5;
  const w=tall?.074:.189,h=tall?.183:.069;
  const pocket=sideDie(s,k,z,y,w,h);
  pressing(m,pocket,side(k),w,h,tall?.024:.030,[
    [0,.001,coat.recess],[.006,.008,coat.seal],[.011,.005,coat.void],
  ],2,2,3);
  const blade=sideDie(s,k,z,y+(tall?0:.010),tall?.038:.161,tall?.146:.028);
  const material=taxi?coat.bright:s.kind>=4?coat.plastic:coat.lip;
  pressing(m,(u,v,d)=>blade(u,v,d+.012*Math.sin(Math.PI*(tall?v:u))),side(k),tall?.038:.161,tall?.146:.028,.012,[
    [0,.007,coat.seal],[.002,.015,material],[.006,.020,material],
  ],tall?1:5,tall?5:1,3);
  if(key&&!tall){
    const q=z+.115,x=k*skinX(s,y,q);
    m.tube([x,y,q],[x+k*.009,y,q],.011,coat.gunmetal,12,coat.satin);
    m.tube([x+k*.009,y,q],[x+k*.011,y,q],.007,coat.iron,12,coat.bright);
    const face=x+k*.012;
    m.patch([face,y-.0015,q-.005],[face,y-.0015,q+.005],[face,y+.0015,q+.005],
      [face,y+.0015,q-.005],coat.void,side(k));
  }
}

function rubbingStrip(m:Panels,s:Shape,k:number,z0:number,z1:number) {
  const taxi=s.kind===2,wagon=s.kind===3;
  const h=wagon?.055:.032;
  const centre=(z:number)=>s.sill+(wagon?.267:.248)+.022*z;
  const band:Die=(u,v,d)=>{
    const z=lerp(z0,z1,u);
    return flankAt(s,k,z,centre(z)+h*(.5-v),d);
  };
  pressing(m,band,side(k),z1-z0,h,.011,[
    [0,.001,coat.seal],[.002,.011,taxi?coat.bright:coat.plastic],
    [.007,.014,wagon?coat.plastic:taxi?coat.gunmetal:coat.recess],
  ],Math.max(1,Math.ceil((z1-z0)/.36)),1);
}

function badges(m:Panels,s:Shape,k:number) {
  if(s.kind===2) {
    sheet(m,(u,v)=>flankAt(s,k,-.41-k*.195*(u-.5),.706-.198*v,.005),side(k),coat.vinyl,2,4,crestTile);
  } else if(s.kind===4) {
    for(const [a,b] of [[-.58,.981],[.995,joinZ(s,1)]]){
      const stripe=(y:number,h:number,f:Finish,d:number)=>{
        sheet(m,(u,v)=>flankAt(s,k,lerp(a,b,u),y-h*v,d),side(k),f,6,3);
      };
      stripe(1.023,.109,coat.gold,.006);
      stripe(.911,.035,coat.blue,.007);
    }
    pressing(m,sideDie(s,k,1.562,.971,1.084,.048),side(k),1.084,.048,.016,[
      [0,.008,coat.recess],[.005,.017,coat.seal],[.011,.013,coat.void],
    ],3);
  } else if(k<0&&s.kind<4){
    const fuel=sideDie(s,k,1.603,belt(s,1.603)-.162,.154,.125);
    pressing(m,fuel,side(k),.154,.125,.024,[
      [0,.002,coat.seal],[.004,.005,coat.recess],[.008,.006,coat.body],
    ],2,4,3);
  }
}

export function doorSkins(m:Panels,s:Shape) {
  const [front,rear]=s.axles,van=s.kind===4,truck=s.kind===5;
  const a=front+s.radius+.112,b=rear-s.radius-.114;
  const mid=latch(s),back=trailing(s),y=lower(s);
  for(const k of sides){
    if(van||truck)cabReturn(m,s,k);
    if(truck){
      vertical(m,s,k,t=>-3.276+.041*(1-t),.988);
      vertical(m,s,k,t=>mid-.092+.024*(1-t),.603);
      pull(m,s,k,mid-.156,1.184,false);
      continue;
    }
    if(van)vertical(m,s,k,t=>-1.984+.029*(1-t),.846);
    else vertical(m,s,k,t=>a+.028*(1-t)-.057*ease((t-.83)/.17),y);
    vertical(m,s,k,t=>mid+.021*(1-t)-.066*(1-ease(t/.095)),y);
    if(s.kind!==0){
      vertical(m,s,k,t=>lerp(b,back,ease((t-.2)/.53))-.046*(1-ease(t/.12)),y);
    }
    const start=a+.023,finish=s.kind===0?mid-.045:b-.044;
    sheet(m,(u,v)=>flankAt(s,k,lerp(start,finish,u),y+.003-.006*v,.004),side(k),coat.seal,6,1);
    const stripStart=joinZ(s,-1)+.002,stripEnd=joinZ(s,1)-.002;
    for(const [lo,hi] of [[stripStart,front-s.radius-.103],[a+.025,mid+.007],[mid+.018,b],[rear+s.radius+.103,stripEnd]]){
      if(hi-lo>.043)rubbingStrip(m,s,k,lo,hi);
    }
    const place=(z:number,key:boolean)=>pull(m,s,k,z,van?1.022:belt(s,z)-(s.kind===2?.08:.095),key);
    place(mid-.158,true);
    if(s.kind!==0)place(van?mid+.154:back-.159,false);
    badges(m,s,k);
  }
}
