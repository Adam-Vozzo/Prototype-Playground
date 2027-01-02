import { type Yard, type Point, sides, steel, stone, rubber, iron, black } from '../freeway/waysides/joinery.ts';
import { plaza } from './plan.ts';
import { flat, score, stud } from './furniture-stock.ts';

const tar=0x242829, mortar=0x595954, tactile=0xc58832;
const precast=[0xaaa99e,0x999b97,0xb2b1a7,0xa8a9a5,0xa2a49d,0xb6b6ab];

// Join two sections, in order from the road up the battered face and
// across the chamfer. A dark bottom course is exposed to tyre spray.
function stoneFace(f:Yard,a:Point[],b:Point[],face:number,joint=false){
  for(let i=1;i<a.length;i++){
    const c=joint?mortar:i===1?tar:i===2?0x706f66:face;
    f.quad(a[i-1],b[i-1],b[i],a[i],c,i===1?rubber:stone);
  }
}

// A flush, cast-iron gully. Its dark bed stops asphalt showing between
// the ribs. The slotted cover is above the road, below the kerb toe.
function inlet(f:Yard,x:number,z:number,w:number,d:number){
  f.block(x,.001,z,w+.045,.01,d+.045,tar,rubber);
  flat(f,x,.009,z,w,d,0x585b56,steel);
  flat(f,x,.011,z,w-.036,d-.047,0x11191a,rubber);
  const n=Math.round(w/.033);
  for(let j=1;j<n;j++){
    const u=x+w*(j/n-.5);
    flat(f,u,.014,z,.011,d-.032,0x626862,steel);
  }
  flat(f,x,.016,z,w-.032,.012,iron,steel);
  for(const k of sides)flat(f,x+k*(w/2-.045),.013,z+k*(d/2-.013),.037,.01,tar,rubber);
}

// plan.refuges supplies half-extents. The straight tangent and radius
// stones use the very same section, including the joint at each spring.
export function island(f:Yard,r:number,length:number,seed:number){
  const run=length-r,inside=r-(r<.4?.084:.127),n=10;
  if(!f.fine){
    f.slab(0,.079,0,2*r,.18,2*length,r*.58,0xa4a59f,stone);
    f.slab(0,.169,0,2*inside,.004,2*(run+inside),inside*.58,0x756f64,stone);
    return;
  }
  const centre=0x726e64;
  flat(f,0,.158,0,2*inside,2*run,centre,stone);
  for(const k of sides){
    const at=(d:number,t:number,rad:number,y:number):Point=>
      [k*rad*Math.cos(t),y,k*(d+rad*Math.sin(t))];
    const section=(d:number,t=0):Point[]=>[
      at(d,t,r+.017,-.002),at(d,t,r,.011),at(d,t,r-.002,.041),
      at(d,t,r-.009,.15),at(d,t,r-.025,.171),at(d,t,inside+.006,.171),at(d,t,inside,.158),
    ];
    const count=Math.ceil(run*2/.84),pitch=2*run/count;
    for(let j=0;j<count;j++){
      const a=j*pitch-run,b=a+pitch,index=seed+j+2*k;
      stoneFace(f,section(a),section(a+.009),mortar,true);
      stoneFace(f,section(a+.009),section(b),precast[index%precast.length]);
      // Rubs are concentrated on the side facing parked tyres. A couple
      // run over the arris, exposing the lighter, broken aggregate.
      if(index%3!==0){
        const d=a+pitch*(.19+.09*(index%4)),w=.082+.039*(index%5),y=.074+.016*(index%4);
        const nick=(z:number,h:number)=>at(z,0,r-.002-(h-.041)*.007/.109+.0015,h);
        f.quad(nick(d,y),nick(d+w*.72,y+.006),nick(d+w,y+.019),nick(d+.012,y+.009),0x61625c,stone);
        f.quad(nick(d+.043,y-.013),nick(d+w*.6,y-.006),nick(d+w*.63,y-.003),nick(d+.054,y-.006),mortar,stone);
      }else score(f,k*(r-.063),.172,k*(a+.055),k*.034,k*.13,0x8d8879,stone);
    }
    for(let j=0;j<n;j++){
      const a=Math.PI*j/n,b=Math.PI*(j+1)/n,gap=j%(n/2)?0:.008/r;
      if(gap)stoneFace(f,section(run,a),section(run,a+gap),mortar,true);
      stoneFace(f,section(run,a+gap),section(run,b),precast[(seed+k+Math.floor(j*2/n))%6]);
    }
    // A fan of quads closes the half-round infill, beneath the marker.
    const cap=(j:number)=>at(run,j*Math.PI/n,inside,.158);
    for(let j=0;j<n;j+=2)f.quad([0,.158,k*run],cap(j),cap(j+1),cap(j+2),centre,stone);
    // Narrow islands have only 18 mm to the white stall stripe. Catch
    // water beyond the nose, in the unpainted end of the bay.
    inlet(f,0,k*(length+.13),r<.4?.338:.514,.193);
    flat(f,0,.16,k*1.47,inside*2,.012,mortar,stone);
    flat(f,0,.16,k*.327,inside*2,.009,mortar,stone);
    for(let j=0;j<6;j++){
      const x=inside*Math.sin(seed+3*j)*.8,z=k*(.37+.236*j);
      score(f,x,.16,z,.008+.009*(j%3),.04,0x55544c,stone);
    }
  }
  // Service draw box with two recessed lifting slots. Keep it clear of
  // the plinth and of the cap expansion cuts on both island widths.
  const cover=seed%2?.846:-.846;
  flat(f,0,.16,cover,.29,.404,tar,rubber);
  flat(f,0,.163,cover,.266,.38,0x414846,steel);
  for(const k of sides)flat(f,0,.165,cover+k*.144,.084,.016,black,rubber);
  for(let j=-3;j<=3;j++)flat(f,0,.166,cover+j*.032,.19,.008,0x62675f,steel);
}

const lip=plaza.kerb,zebra=(plaza.underStart+plaza.underEnd)/2;
function edge(x:number):Point[]{
  // Ramp samples follow Promenade.floor. The flat part of each cut is
  // centred on the painted zebra at 4.39 m from the site origin.
  const blend=Math.min(1,Math.max(0,(plaza.underEnd-zebra-Math.abs(Math.abs(x)-zebra))/.5));
  const point=(a:number,b:number,h:number,y:number):Point=>
    [x,h+blend*(y-h),lip+a+(b-a)*blend];
  return [point(.054,.245,-.002,-.002),point(.003,.201,.012,.009),
    point(0,.111,.039,.028),point(-.012,-.012,.139,.081),
    point(-.032,-.16,.162,.143),point(-.227,-.241,.162,.159),[x,.16,lip-.26]];
}

function guidance(f:Yard,x:number,z:number,length:number,turn=false){
  f.set(x,0,z,turn?Math.PI/2:0,()=>{
    flat(f,0,.164,0,length,.3,tactile,stone);
    if(!f.fine)return;
    const count=Math.round(length/.3),pitch=length/count;
    for(let j=0;j<count;j++)flat(f,pitch*(j-count/2),.166,0,.007,.30,0x81572b,stone);
    for(const k of [-3,-1,1,3]){
      const d=.034*k;
      // Four 5 mm raised longitudinal ribs catch glancing light.
      f.quad([-length/2,.164,d-.019],[length/2,.164,d-.019],[length/2,.169,d-.012],[-length/2,.169,d-.012],0xb97e2b,stone);
      flat(f,0,.169,d,length,.024,0xdca54a,stone);
      f.quad([-length/2,.169,d+.012],[length/2,.169,d+.012],[length/2,.164,d+.019],[-length/2,.164,d+.019],0xb97e2b,stone);
    }
  });
}

function warning(f:Yard,x:number,z:number){
  flat(f,x,.165,z,.295,.295,0xd09331,stone);
  if(f.fine)for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)
    stud(f,x+i*.055,.165,z+j*.055,.013,.005,0xe2aa51,stone,6);
}

export function forecourt(f:Yard){
  // Spans of at most 3 m follow the road frame on banked decks.
  for(let j=-13;j<13;j++){
    const x=j*3+1.5;
    if(f.fine)f.block(x,.044,-35.6,3,.232,9.78,0xb4a895,stone);
    else{
      flat(f,x,.16,-35.6,3,9.78,0xb4a895,stone);
      f.quad([x-1.5,.16,-40.49],[x+1.5,.16,-40.49],[x+1.5,0,-40.49],[x-1.5,0,-40.49],0x99948a,stone);
      if(Math.abs(x)===37.5){
        const end=Math.sign(x)*39;
        f.quad([end,0,-40.49],[end,.16,-40.49],[end,.16,lip-.26],[end,0,lip-.26],0x99948a,stone);
      }
    }
    const k=Math.sign(x);
    if(Math.abs(x)===4.5){
      const a=zebra-.15,b=zebra+.15;
      guidance(f,k*(3+a)/2,-33.97,a-3);
      warning(f,k*zebra,-33.97);
      guidance(f,k*(b+6)/2,-33.97,6-b);
    }else if(Math.abs(x)<34.5)guidance(f,x,-33.97,3);
    else if(Math.abs(x)===34.5){
      guidance(f,k*33.9,-33.97,1.8);
      warning(f,k*34.95,-33.97);
    }
    flat(f,x,.164,-39.97,3,.126,iron,steel);
    if(f.fine)flat(f,x,.166,-39.97,3,.067,black,rubber);
  }
  for(const k of sides){
    // Cut points at both shoulders prevent a saw tooth along the ramp.
    const {underStart,underEnd}=plaza;
    const cuts=[0,1,2,underStart,underStart+.5,zebra,underEnd-.5,underEnd];
    const stride=f.fine?1:3;
    for(let i=6+stride;i<=plaza.deckEnd;i+=stride)cuts.push(i);
    for(let j=1;j<cuts.length;j++){
      const a=cuts[j-1]*k,b=cuts[j]*k;
      if(!f.fine){
        const u=edge(a),v=edge(b);
        f.quad(u[0],v[0],v[3],u[3],0xaaa99e,stone);
        f.quad(u[3],v[3],v[6],u[6],0xb9b8af,stone);
        continue;
      }
      stoneFace(f,edge(a),edge(a+.009*k),mortar,true);
      stoneFace(f,edge(a+.009*k),edge(b),precast[(2*j+(k===1?1:0))%6]);
      if(Math.abs(a)>6&&j%3===1)score(f,a+k*.12,.164,lip-.143,k*.27,.029,0x89867c,stone);
    }
    // Close the ends of the last precast units where the deck stops.
    const end=edge(k*plaza.deckEnd);
    const foot:Point=[k*plaza.deckEnd,-.002,lip-.26];
    if(f.fine)for(let j=0;j<6;j+=2)f.quad(foot,end[j],end[j+1],end[j+2],0x99948a,stone);
    else f.quad(foot,end[0],end[3],end[6],0x99948a,stone);
    if(f.fine)for(const u of [2.25,6.45,13.5,20.5,27.5,34.5])inlet(f,k*u,lip+.376,.568,.239);
    // On Tern this 300 mm line passes under the flight through both
    // 3.2 m guard openings. Keep the same centre on the return bank.
    guidance(f,k*zebra,-32.52,2.6,true);
    for(const tile of [-1,0,1])warning(f,k*zebra+.3*tile,-31.07);
  }
}
