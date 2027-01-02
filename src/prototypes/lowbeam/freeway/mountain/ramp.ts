import {Yard,sides,steel,paint,milk,tar,rubber,iron,nickel,stone,amber,lit,opal} from '../waysides/joinery.ts';
import {pass} from '../layout/pass.ts';
import {turningBay,spur} from '../spur.ts';
import {signs} from './panels.ts';

export const grit=20,pan=21,brass=22;
const zinc=0x8b969c,cement=0x98938b;
type Point=[number,number,number];
export const sources=(summit:boolean)=>summit?
  [[0,2.37,-19.92,0xffddaa,8.6],[-5.34,2.24,-19.45,0xff983e,15],
   [-16,5.6,-17.34,0xffd38c,72],[15,5.6,-17.34,0xffd38c,72],[20,3.59,2.2,0xddfbff,39]]:
  [[25,5.84,-3.47,0xf9f7dd,74],[25,5.84,3.47,0xf9f7dd,74],
    [38,6.04,3.15,0xffca88,82],[66,6.04,-3.15,0xffca88,82]];

function luminaire(f:Yard,s:number,x:number,side:number,y:number){
  const post=x-side*1.94;
  f.slab(s,.17,post,.48,.34,.44,.04,cement,stone);
  f.pin(s,post,.32,.429,.165,zinc);
  f.turn(s,0,post,[[.4,.093],[1.66,.089],[1.67,.068],[y-.55,.054],[y-.12,.052]],nickel);
  f.pipe([[s,y-.36,post],[s,y-.02,post+.12*side],[s,y+.11,post+.55*side],[s,y+.12,x]],.044,zinc,steel,7);
  f.slab(s,y+.092,x,.36,.15,.89,.098,iron,steel);
  f.slab(s,y,x,.303,.043,.65,.067,0xffd8a4,lit);
  if(f.fine){
    for(let i=-3;i<=3;i++)f.block(s+.042*i,y+.173,x,.02,.025,.61,iron);
    for(const v of sides)for(const k of sides)f.pin(s+.109*v,post+.106*k,.323,.408,.021,nickel,steel,6);
    f.block(s,1.17,post+side*.093,.123,.316,.022,tar);
    for(const u of [0,1])f.block(s,1.209+u*.07,post+side*.106,.082,.031,.009,milk,paint);
  }
}

const outside=(x:number)=>5.45+(pass.half(x)-4.8);
const width=(x:number)=>Math.max(5.45,4.8+turningBay(spur.stop+x));
export function paved(f:Yard,top:boolean){
  // Exact line of the tapered opening on both surveys. Section joints,
  // fascia and the rail use the same outside edge as the asphalt.
  const start=top?-28:0,end=top?23:80;
  const edge=top?width:outside;
  const vector=(s:number,h:number,side:number,offset=0):Point=>[s,h,(edge(s)+offset)*side];
  for(let s=start;s<end;s++){
    const a=edge(s),b=edge(s+1);
    const south=top?-5.45:a,north=top?-5.45:b;
    f.quad([s,0,-a],[s,0,south],[s+1,0,north],[s+1,0,-b],0x646061,top?pan:grit);
    if(!top){
      f.quad([s,-.52,-a],[s+1,-.52,-b],[s+1,-.52,b],[s,-.52,a],cement,stone);
    }
    for(const side of top?[-1]:sides){
      const strip=(h:number,q:number,r:number,t:number,c:number,k:number)=>{
        f.quad(vector(s,h,side,q),vector(s+1,h,side,q),vector(s+1,r,side,t),vector(s,r,side,t),c,k);
      };
      strip(-.52,0,.15,0,cement,stone);
      strip(.15,0,.15,-.32,0xcac9bb,stone);
      strip(.15,-.32,-.016,-.32,0x746c61,stone);
      if(top&&s>=-7&&s<7)continue;
      if(s%2===0){
        f.pin(s,side*(a-.146),.128,1.04,.071,zinc,steel,f.fine?10:5);
        if(f.fine)f.slab(s,.173,side*(a-.146),.236,.051,.234,.026,iron,steel);
      }
      if(!top){
        strip(.15,-.32,.58,-.203,0xa2a199,stone);
        strip(.58,-.203,.59,-.021,cement,stone);
        strip(.59,-.021,.12,0,0x686962,stone);
      }
      // Rolled steel W-section rail with return lips.
      let y=.595,d=-.2;
      for(const [h,v] of [[.61,-.29],[.67,-.32],[.777,-.243],[.877,-.32],[.931,-.299],[.956,-.211]]){
        strip(y,d,h,v,zinc,steel);y=h;d=v;
      }
      if(top)strip(.38,-.228,.484,-.22,iron,steel);
      if(s%4===0){
        const x=side*(a-.165);
        f.block(s,.95,x,.061,.302,.056,iron,steel);
        f.block(s,1.097,x,.076,.098,.144,tar,steel);
        f.block(s,1.098,x,.084,.062,.113,side<0?milk:amber,brass);
        if(f.fine)for(const j of [.656,.89])f.disc(s,j,side*(a-.314)+.025,.024,.05,nickel,steel,6);
      }
    }
  }
  if(top)return;
  // Compression plates line up with the apron and the old mountain road.
  // A thin return and the dark bedding separate metal from painted asphalt.
  for(const t of [0,80]){
    const half=pass.half(t)+.3,side=t===0?1:-1;
    f.block(t,.002,0,.086,.006,half*2,tar,rubber);
    for(const a of sides){
      f.block(t+a*.104,.004,0,.116,.009,half*2,0x5c6264,steel);
      if(f.fine){
        for(let j=0;j<half*2/.236-1;j++){
          const z=-half+.135+j*.236+.052*a;
          f.block(t+.019*a,.005,z,.121,.011,.089,0x878983,steel);
        }
        for(let x=-half+.24;x<half;x+=.623)
          f.pin(t+a*.101,x,.009,.012,.028,iron,steel,6);
      }
    }
    f.block(t+side*.182,.002,0,.026,.003,half*2,0x302d29,rubber);
  }
  // Read from the through-aisle before committing to the left turn.
  f.set(-.115,0,-10.44,-2.44,()=>{
    f.pin(0,0,.39,3.817,.089,zinc);
    for(const y of [2.754,3.407]){
      f.block(0,y,.028,3.012,.085,.135,0x617078,steel);
      if(f.fine){
        f.block(0,y,-.045,.25,.149,.157,iron,steel);
        for(const side of sides)f.pin(side*.088,-.091,y-.089,y+.083,.014,nickel);
      }
    }
    f.block(0,3.089,.152,3.703,1.139,.112,nickel,steel);
    f.panel(0,3.089,.213,3.637,1.079,.01,signs.turn,.63,iron);
    f.block(0,3.729,.311,.114,.08,.77,zinc,steel);
    f.slab(0,3.66,.636,1.02,.117,.32,.056,iron,steel);
    f.block(0,3.589,.616,.936,.038,.181,milk,lit);
  });
  for(const x of [-4.18,-1.4,1.4,4.18]){
    f.block(40,-1.13,x,80,1.22,.167,iron,steel);
    f.block(40,-1.74,x,80,.158,.55,0x3c6362,steel);
  }
  for(const s of [5,29,53,77]){
    f.slab(s,-2.48,0,1.92,1.135,10.3,.32,cement,stone);
    f.slab(s,-23,0,2.71,40,2.69,.6,cement,stone);
    f.slab(s,-3.16,0,2.16,.34,5.4,.27,0x87867b,stone);
    f.slab(s,-39,0,5,3.78,5,.36,0x635c51,stone);
  }
  luminaire(f,38,3.15,-1,6.04);luminaire(f,66,-3.15,1,6.04);
  for(const side of sides){
    const z=side*5.185;
    f.pin(25,z,.02,7.65,.136,zinc);
    for(const h of [5.98,7.52])f.pipe([[25,h,z],[25,h,0]],.074,zinc);
    f.pipe([[25,4.84,z],[25,6,z-side*1.29]],.063,zinc);
    for(let i=0;i<6;i++)f.pipe([[25,5.98,side*(i*.83)],[25,7.52,side*(i*.83+.83)]],.045,iron);
    f.set(25,6.78,side*2.45,side*Math.PI/2,()=>{
      f.block(0,0,.16,4.79,1.478,.085,iron,steel);
      f.panel(0,0,.226,4.727,1.419,.038,side<0?signs.climb:signs.port,.89,iron);
      f.slab(-1, -.87,0,1.096,.135,.4,.06,0x48545e,steel);
      f.block(-1,-.94,0,.874,.036,.294,opal,lit);
    });
  }
}

export function summitRail(f:Yard){
  luminaire(f,-16,-17.34,1,5.6);
  luminaire(f,15,-17.34,1,5.6);
  f.set(22.94,0,0,-Math.PI*.5,()=>{
    f.block(0,-.31,0,10.9,.61,.48,cement,stone);
    for(let x=-5;x<6;x+=2){
      f.pin(x,0,0,1.066,.078,iron);
      if(Math.abs(x)===1)f.pin(x,0,1,3.1,.068,zinc);
    }
    for(const y of [.46,.889])f.block(0,y,0,10.62,.194,.079,zinc,steel);
    for(let i=0;i<19;i++){
      f.block((i-9)*.531,.733,.052,.534,.728,.043,i%2?0xe3ba62:tar,i%2?brass:rubber);
    }
    f.panel(0,2.71,.165,3.47,.875,.12,signs.end,.86,iron);
    f.block(2.2,2.489,-.124,.105,3.03,.107,zinc,steel);
    f.block(2.2,3.71,1.49,.089,.114,3.15,zinc,steel);
    f.slab(2.2,3.639,2.94,1.019,.151,.34,.074,iron,steel);
    f.block(2.2,3.554,2.94,.869,.038,.244,milk,lit);
  });
  for(const s of [8.1,11])f.pin(s,-19.256,.01,3.428,.071,iron);
  f.panel(9.55,2.79,-19.126,3.916,1.295,.103,signs.pass,.682,iron);
}
