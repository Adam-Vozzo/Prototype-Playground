import { type Yard, type Point, type District, sides, paint, rubber, steel, glass, stone, canvas,
  iron, black, nickel } from '../freeway/waysides/joinery.ts';
import { bench } from '../freeway/waysides/terrace.ts';
import { advert, menu, sorting } from './lettering.ts';
import { flat } from './furniture-stock.ts';

const leaf=[0x53774d,0x355f4b,0x72894b,0x485c37,0x8d8e4c,0x59814f,0x778450];

// The inner leaves rise first. The older, longer blades arch over the
// soil and twist as they dry. Carry the same silhouette into the far bed.
function grass(f:Yard,x:number,z:number,seed:number){
  const spread=.348+.06*Math.sin(seed*1.5),height=.47+.136*Math.cos(seed);
  for(let j=0;j<(f.fine?19:4);j++){
    const a=j*2.39996+seed,t=.5+.5*Math.sin(j*13.87+seed);
    const u=Math.sin(a),v=Math.cos(a);
    const h=height*(.63+.53*t),r=spread*(1.54-.91*t);
    const root=.036+.089*Math.cos(j*4.1),w=f.fine?.009+.011*(1-t):.084;
    const c=leaf[(seed+j)%leaf.length];
    // A narrow ribbon sampled along the quadratic centreline. Unlike
    // a crossed billboard, the blade can be seen from below the rim.
    const edge=(p:number,k:number):Point=>{
      const d=root+r*p*(.41+.59*p),b=a+p*.69;
      const width=k*w*(1.12-.95*p*p);
      return [x+u*d+width*Math.cos(b),.718+h*p*(2.2-p*(1.92-t*.94)),z+v*d*.78-width*Math.sin(b)];
    };
    const n=f.fine?3:1;
    for(let i=0;i<n;i++){
      const p=i/n,q=(i+1)/n;
      f.quad(edge(p,-1),edge(p,1),edge(q,1),edge(q,-1),c,canvas);
      // Dark, overlapping bases give way to faded tips.
      for(let at=f.inks.length-16;at<f.inks.length;at+=4){
        const gain=.31+(at<f.inks.length-8?p:q)*.87;
        for(let channel=0;channel<3;channel++)f.inks[at+channel]*=gain;
      }
    }
  }
  if(f.fine&&seed%3===1)for(const k of sides){
    const tip=x+k*.126,top=.898+height*(1.17+k*.119);
    f.quad([x-.003,.719,z],[x+.003,.719,z],[tip+.002,top,z+.082],[tip-.002,top,z+.082],0x989659,canvas);
    for(let j=0;j<6;j++){
      const y=top-.102+j*.019,u=tip-(top-y)*.177*k,w=(j%2?.035:-.024);
      f.quad([u,y,z+.08],[u+.005,y,z+.079],[u+w+.006,y+.066,z+.094],[u+w,y+.073,z+.095],j%2?0xba9f69:0xc2b280,canvas);
    }
  }
}

// Smaller sedge and leaf litter grow in the gaps along the exposed rim.
function verge(f:Yard,seed:number){
  for(let j=0;j<84;j++){
    const a=seed*7+j*17.17;
    const x=2.65*Math.sin(a*1.93),z=.48*Math.cos(a);
    const c=j%3?0x655039:0x342c22;
    f.quad([x-.043,.727,z],[x,.728,z-.027],[x+.071,.73,z+.028],[x+.01,.747,z+.019],c,stone);
    if(j%4)continue;
    for(let i=0;i<7;i++){
      const b=i*2.4+a,u=Math.sin(b),v=Math.cos(b),d=.081+.05*Math.sin(i+a);
      const y=.854+.076*Math.cos(b*3);
      f.quad([x-.014*v,.723,z+.014*u],[x+.014*v,.723,z-.014*u],
        [x+d*u+.028*v,y,z+.09*v-.028*u],[x+d*u-.009*v,y+.018,z+.09*v+.009*u],leaf[(i+seed)%7],canvas);
    }
  }
}

export function bed(f:Yard,x:number,d:District,seed:number,screen:boolean){
  f.set(x,0,-39.07,0,()=>{
    f.block(0,.423,0,5.748,.539,1.28,0x887b6d,stone);
    f.block(0,.695,0,5.797,.056,1.343,0xa49784,stone);
    flat(f,0,.725,0,5.57,1.158,0x49372b,stone);
    if(f.fine){
      verge(f,seed);
      f.block(0,.212,.641,5.731,.093,.026,0x615b51,stone);
      for(let j=-2;j<=2;j++){
        const u=1.157*j;
        f.block(u,.717,.628,1.149,.086,.123,j%2?0xbcb1a2:0xc4b8a4,stone);
        f.block(u,.435,.641,1.145,.368,.019,j%2?0x998979:0x958777,stone);
        f.block(u,.648,.648,1.148,.018,.022,0x655c4d,stone);
        if(j%2)f.disc(u,.253,.665,.026,.027,black,rubber,8);
      }
      for(const k of sides){
        f.block(2.843*k,.717,-.054,.113,.086,1.23,0xb9ad9e,stone);
      }
      f.block(0,.717,-.622,5.564,.086,.117,0xc4b8a4,stone);
    }
    for(let j=0;j<11;j++){
      const a=seed*11+17*j;
      grass(f,-2.41+.48*j+.09*Math.sin(a),.184*Math.cos(a*2.7),a);
    }
    if(!screen)return;
    for(const y of [1.144,2.868])f.block(0,y,-.35,5.934,.097,.133,iron,steel);
    f.block(0,2.001,-.35,5.816,1.659,.037,0x477172,glass);
    f.block(0,2.038,-.303,1.623,1.622,.079,iron,steel);
    f.panel(0,2.038,-.252,1.524,1.536,.042,d.id===10?advert:menu,.885);
    if(f.fine){
      for(const k of sides){
        for(const t of [.847,2.849])f.block(k*t,2.003,-.35,.062,1.714,.094,iron,steel);
        for(const y of [1.232,2.799]){
          f.block(k*.768,y,-.27,.205,.059,.122,0x687775,steel);
          f.disc(k*.786,y,-.204,.012,.009,nickel,steel,6);
        }
      }
    }
  });
}

// The chute is open down to the dark bag. Use the same perimeter for
// both round returns and the larger, rectangular general-waste opening.
function chute(f:Yard,c:number,slot:boolean){
  const at=(i:number):Point[]=>{
    const a=(i+.5)*Math.PI/8,u=Math.sin(a),v=Math.cos(a);
    const side=1/Math.max(Math.abs(u),Math.abs(v));
    const x=.288*u*side,z=.282*v*side;
    const s=slot?.162*u*side:.119*u,t=slot?.094*v*side:.119*v;
    return [[x,.909,z],[x,.98,z],[x*.971,.997,z*.971],
      [s*1.15,1.014,t*1.15],[s,1.023,t],[s,.919,t]];
  };
  for(let j=0;j<16;j++){
    const a=at(j),b=at(j+1);
    for(let i=1;i<a.length;i++){
      f.quad(a[i-1],b[i-1],b[i],a[i],i===5?0x292b2b:i===4?0x717978:c,i>3?steel:paint);
    }
  }
}

function bin(f:Yard,i:number,d:District){
  const lid=[0x206b5d,0xb8742e,iron][i];
  const c=i===2?d.color:0xa8aca4;
  if(!f.fine){
    f.block(0,.479,0,.557,.944,.554,c,paint);
    f.block(0,.972,0,.566,.105,.569,lid,paint);
    return;
  }
  f.block(0,.042,0,.486,.084,.478,iron,steel);
  f.slab(0,.487,0,.554,.834,.543,.036,c,paint);
  f.slab(0,.903,0,.562,.034,.553,.041,black,rubber);
  chute(f,lid,i===2);
  f.block(0,.486,.272,.46,.754,.009,0x414746,rubber);
  f.block(0,.486,.279,.447,.738,.014,c,paint);
  f.panel(0,.738,.29,.354,.129,0,sorting[i],.29);
  f.block(0,.56,.288,.16,.04,.007,iron,steel);
  f.block(0,.579,.303,.166,.013,.037,0x788682,steel);
  for(const k of sides)f.block(-.225,.48+k*.224,.28,.026,.079,.037,0x545c5c,steel);
  for(let i=0;i<4;i++)f.block(0,.221+.031*i,.287,.273,.008,.006,0x464e50,steel);
}

// Reuse the roadside seat exactly once. That kit emits its base on the
// coarse pass and just the arms and screws on the detailed pass.
export function endSeat(f:Yard,k:number,d:District){
  f.set(36.21*k,.16,-34.17,-k*Math.PI/2,()=>{
    const detail=f.fine;
    f.fine=false;
    bench(f,0,0,0);
    f.fine=detail;
    if(detail)bench(f,0,0,0);
    for(let i=0;i<3;i++)f.set(k*(1.502+.621*i),0,.05,0,()=>bin(f,i,d));
  });
}
