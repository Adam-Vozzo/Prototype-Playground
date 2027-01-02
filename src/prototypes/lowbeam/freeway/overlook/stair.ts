import {type Kit,metal,stone,glow,enamel,tyre,rubber,both} from '../stations/stock.ts';
import {aisle,alloy,back,blue,bottomDoor,cast,cool,halfway,iron,ivory,landing,orange,riser,stairs as a,top,turquoise,upperFlight,warm} from './layout.ts';
import {upstairs,quay} from './print.ts';

const width=a.inner-a.outer;
const steel=0x667582;
const tread=11, nonslip=12;

// Folded anti-slip trays and a half landing outside the fascia. Both
// flights finish perpendicular to the walk through the old balustrade.
export function stair(f:Kit,fine:boolean){
  function platform(start:number,end:number,y:number,edge:number){
    const mid=(start+end)*.5,z=(edge+a.outer)/2;
    if(!fine){
      f.block(mid,y-.102,z,end-start,.198,edge-a.outer,steel,tread);
      f.block(mid,y-.25,z,end-start,.104,edge-a.outer-.007,blue,enamel);
      for(const x of [start+.11,end-.11]){
        f.block(x,y-.36,z,.175,.129,edge-a.outer,iron,metal);
        if(y>0)f.pipe([[x,y-.31,a.outer+.11],[x,y-2.01,back+.089]],.086,blue,enamel,1,6);
      }
    }else{
      for(const side of both){
        f.block(mid,y+.002,z+side*((edge-a.outer)*.5-.052),end-start,.009,.092,alloy,metal);
      }
      const n=Math.ceil((end-start)/.77);
      for(let j=1;j<n;j++)f.block(start+j*(end-start)/n,y+.003,z,.019,.01,edge-a.outer-.118,rubber,tyre);
    }
  }
  platform(a.start,a.foot,0,-16);
  platform(halfway,upperFlight,top/2,a.inner);
  platform(landing,a.finish,top,back+.06);
  if(!fine)f.block(bottomDoor,.009,-15.48,1.979,.018,1.12,steel,tread);

  for(let j=0;j<2;j++){
    const h=j*top/2,d=j?upperFlight:a.foot;
    const gap=a.steps*a.tread;
    for(let i=0;i<a.steps;i++){
      const x=d+i*a.tread,y=h+(i+1)*riser;
      if(!fine){
        f.block(x+a.tread*.5,y-.036,aisle,a.tread-.003,.072,width,steel,tread);
        f.block(x+.028,y-riser*.5,aisle,.041,riser,width,blue,enamel);
        f.block(x+.016,y-.006,aisle,.04,.022,width-.04,i===0||i===a.steps-1?orange:alloy,metal);
      }else{
        f.block(x+.063,y+.002,aisle,.049,.005,width-.16,blackStrip(i),nonslip);
        f.block(x+.096,y+.002,aisle,.005,.006,width-.16,rubber,tyre);
        for(const s of both)f.block(x+.12,y+.004,aisle+s*(width/2-.152),.191,.01,.089,0xdba352,enamel);
      }
    }
    for(const s of both){
      const z=aisle+s*width/2;
      if(!fine){
        for(const b of both){
          const v=z+.059*b;
          f.quad([d,h-.29,v],[d+gap,h+top*.5-.29,v],[d+gap,h+top*.5+.13,v],[d,h+.13,v],turquoise,enamel);
        }
        for(const y of [h+.125,h-.283]){
          f.quad([d,y,z-.076],[d+gap,y+top*.5,z-.076],[d+gap,y+top*.5,z+.076],[d,y,z+.076],alloy,metal);
        }
      }
      for(let i=0;i<=a.steps;i+=3){
        const x=d+i*a.tread,y=h+i*riser;
        upright(x,y,z);
        if(i===0||i===6||i===12){
          if(!fine){
            f.block(x,y+.493,z-s*.04,.179,.185,.114,blue);
            f.block(x,y+.476,z-s*.104,.142,.086,.018,j?warm:cool,glow);
          }else{
            f.block(x,y+.557,z-s*.087,.206,.058,.136,iron,metal);
            f.block(x,y+.489,z-s*.114,.151,.011,.009,steel,metal);
          }
        }
      }
    }
  }
  function upright(x:number,y:number,z:number){
    if(!fine){
      f.block(x,y+.513,z,.063,1.145,.067,iron,metal);
    }else{
      f.block(x,y+.081,z,.119,.153,.125,turquoise,enamel);
      f.block(x,y+.994,z,.081,.127,.084,alloy,metal);
      f.block(x,y+.444,z,.078,.099,.079,steel,metal);
      f.block(x,y+.813,z,.08,.05,.078,orange,enamel);
    }
  }
  // Only the outboard handrail turns the two corners. On the inner
  // side it ends at the posts framing the two openings.
  for(const h of fine?[.283,.508,.757]:[1.083]){
    const r=fine?.0135:.036,c=fine?steel:alloy;
    for(const z of [a.outer,a.inner]){
      f.pipe([[a.foot,h,z],[halfway,h+top*.5,z],[upperFlight,h+top*.5,z],[landing,h+top,z]],r,c,metal,1,fine?4:8);
    }
    f.pipe([[a.start,h,-14.972],[a.start,h,a.outer],[a.foot,h,a.outer]],r,c,metal);
    f.pipe([[landing,h+top,a.outer],[a.finish,h+top,a.outer],[a.finish,h+top,-14.958]],r,c,metal);
    f.pipe([[a.foot,h,-14.972],[a.foot,h,a.inner]],r,c,metal);
    f.pipe([[landing,h+top,a.inner],[landing,h+top,-14.958]],r,c,metal);
  }
  for(const [x,h] of [[a.start,0],[a.finish,top]]){
    for(const z of [a.outer,-16.3,-14.958])upright(x,h,z);
  }
  upright(a.foot,0,-14.958);
  upright(landing,top,-14.958);
  if(!fine){
    for(const d of [a.start+.12,halfway+.12,upperFlight-.12,a.finish-.11]){
      const y=d<a.foot?0:d>landing?top:top*.5;
      f.block(d,(y-1.31)*.5,d>landing?-15.44:-16.14,.191,y+.66,.199,blue);
    }
    // A small open landing sign is visible over either parked roof.
    for(const s of both)f.block(bottomDoor+s*1.004,1.65,-14.969,.072,3.26,.073,blue);
    f.slab(bottomDoor,2.82,-14.97,2.21,.79,.186,.049,iron,metal);
    f.panel(bottomDoor,2.82,-14.861,2.08,.711,.027,upstairs,.87);
    f.block(bottomDoor,2.401,-14.94,1.776,.071,.126,cool,glow);
    f.set(bottomDoor,.65,a.outer,Math.PI,()=>f.panel(0,0,.063,1.735,.235,.066,quay,.4,blue));
    for(const x of [a.start+1.03,halfway+.604,a.finish-.92]){
      const y=x<a.foot?0:x>landing?top:top*.5;
      f.block(x,y+1.57,a.outer,.082,3.19,.097,steel,metal);
      f.block(x,y+3.12,a.outer+.32,.09,.112,.64,iron,metal);
      f.slab(x,y+3.08,a.outer+.748,.731,.133,.355,.049,iron,metal);
      f.block(x,y+3.008,a.outer+.748,.639,.022,.301,x<a.foot?cool:warm,glow);
      f.slab(x,y+.121,a.outer,.181,.297,.189,.035,blue);
    }
  }else{
    for(const s of both){
      f.block(bottomDoor+1.002*s,1.294,-14.96,.077,.334,.079,orange);
      f.block(bottomDoor+1.002*s,1.536,-14.96,.079,.082,.082,ivory);
      f.block(bottomDoor+1.002*s,2.357,-14.968,.139,.058,.154,iron,metal);
    }
    for(const v of [a.foot-.268,landing+.28]){
      const y=v<a.foot?.018:top+.004;
      for(let i=0;i<6;i++)f.block(v,y+.003,aisle+(i-2.5)*.301,.28,.009,.296,orange,enamel);
    }
    for(const s of both)for(let i=0;i<2;i++){
      const y=(i+1)*top/2;
      const d=i?landing+.124:halfway+.109;
      f.block(d,y-.238,aisle+s*(width*.5-.084),.18,.169,.177,0x2e383e,metal);
      f.block(d,y-.085,aisle+s*(width*.5-.084),.18,.13,.177,cast,stone);
    }
  }
}

function blackStrip(i:number){return i%2?0x272d33:0x23292f;}
