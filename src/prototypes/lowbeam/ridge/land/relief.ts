import {clamp,randomStream,smooth} from '../../route.ts';
import {apron,ridge,spanIn,spanOut,summit} from '../route.ts';

const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const lattice=new Float32Array(256*256);
const random=randomStream(18741);
for(let i=0;i<lattice.length;i++)lattice[i]=random()*2-1;
export function noise(x:number,z:number){
  const i=Math.floor(x),j=Math.floor(z);
  const a=i&255,b=i+1&255,c=(j&255)*256,d=(j+1&255)*256;
  const u=x-i,v=z-j,t=u*u*(3-2*u);
  return mix(mix(lattice[c+a],lattice[c+b],t),mix(lattice[d+a],lattice[d+b],t),v*v*(3-2*v));
}

// Stations and crossfalls, in uphill order. A positive number is a cut
// into a rising bank. The high side changes several times in the folds.
const section=[
  [-200,.38,-.22],[130,.54,-.31],[201,1.28,-.38],[296,1.85,-.75],[380,.7,-.61],
  [483,1.45,-.8],[580,.32,-.36],[661,.4,-.13],[766,.26,.17],[919,.32,-.22],
  [1040,.42,-.06],[1140,.67,.18],[1212,1.16,-.54],[1285,1.63,-.47],[1390,.12,.53],
  [1480,-.42,.96],[1555,1.07,.09],[1630,1.46,-.24],[1715,.9,-.48],[1800,.45,-.49],
  [1910,1.45,-.39],[1985,.48,-.81],[2096,1.19,-.96],[2174,1.87,-1.03],[2280,.86,-.89],
  [2342,.2,-.26],[2410,-.36,.47],[2513,-.6,1.28],[2588,.35,.87],[2673,1.72,-.53],
  [2757,1.15,-.82],[2814,1.96,-.72],[2866,.39,-.64],[2910,.13,-.24],
  [3150,.22,-.4],[3203,.77,-.67],[3275,1.81,-.96],[3364,1.04,-.67],[3460,.86,-.38],
  [3536,-.08,.57],[3630,-.62,1.39],[3721,-.37,.84],[3797,.14,1.72],
  [3870,.58,.53],[3950,.84,-.33],[4020,.31,-.24],[4110,1.69,-.16],[4183,.86,-.24],
  [4256,.11,.96],[4342,-.31,1.69],[4410,-.66,1.25],[4485,-.33,.54],[4554,.61,.2],
  [4642,1.35,-.35],[4740,1.78,-.68],[4817,.82,-.57],[4914,.48,.23],[5027,.29,-.25],
  [5132,.47,-.77],[5225,1.42,-.4],[5336,1.84,.18],[5402,.29,.53],[5482,.8,.24],
  [5552,1.33,-.23],[5648,.38,-.41],[5738,.19,-.68],[5925,.45,-.57],[6200,.14,-.52],
];
function interval(series:number[][],s:number){
  let lo=0,hi=series.length-1;
  while(hi-lo>1){
    const k=(lo+hi)>>1;
    if(series[k][0]<=s)lo=k;else hi=k;
  }
  return lo;
}
export function pitch(s:number,side:number){
  const i=interval(section,s),a=section[i],b=section[i+1],j=side<0?1:2;
  return mix(a[j],b[j],smooth((s-a[0])/(b[0]-a[0])));
}

// The broad slope is shared by neighbouring turns. Scatter their shoulders
// onto one low-frequency grid so the saddle between two roads stays smooth
// even where the nearest point on the centreline jumps across the valley.
const size=16,width=136,rows=278;
let weight:Float32Array,average:Float32Array;
function contour(){
  weight=new Float32Array(width*rows);
  average=new Float32Array(weight.length);
  for(let s=-apron;s<=summit+apron;s+=12){
    const {p,r}=ridge.frame(s),left=pitch(s,-1),right=pitch(s,1);
    const u=Math.round((p.x+1664)/size),v=Math.round((p.z+3952)/size);
    for(let j=v-13;j<=v+13;j++)for(let i=u-13;i<=u+13;i++){
      const dx=i*size-1664-p.x,dz=j*size-3952-p.z,d2=dx*dx+dz*dz;
      if(d2>=208*208)continue;
      const d=dx*r.x+dz*r.z,offset=Math.abs(d);
      const q=1-d2/(208*208),k=q*q/(1+d2/1156),index=i+width*j;
      const rise=(d<0?left:right)*offset*(.19+.76/(1+offset*.025));
      weight[index]+=k*k;
      average[index]+=k*k*(p.y+rise);
    }
  }
  for(let i=0;i<weight.length;i++){
    if(weight[i]>0)average[i]/=weight[i];
    weight[i]=smooth(Math.sqrt(weight[i])*.96);
  }
}
function guided(x:number,z:number,h:number){
  const u=(x+1664)/size,v=(z+3952)/size;
  if(u<0||v<0||u>=width-1||v>=rows-1)return h;
  if(!weight)contour();
  const i=Math.floor(u),j=Math.floor(v),k=i+width*j;
  const a=mix(h,average[k],weight[k]),b=mix(h,average[k+1],weight[k+1]);
  const c=mix(h,average[k+width],weight[k+width]),d=mix(h,average[k+width+1],weight[k+width+1]);
  return mix(mix(a,b,u-i),mix(c,d,u-i),v-j);
}

// Northing, shoreline, inland hinge and height. The alternating bluffs
// frame the sea through three coves. The last spur wraps behind the summit.
const bays=[
  [-1800,660,-210,134],[-960,295,-97,122],[-570,440,-160,86],[-210,260,-80,74],
  [0,330,-50,58],[208,405,5,53],[342,302,79,66],[504,346,95,69],
  [678,192,-74,79],[857,291,-105,83],[1060,218,-156,101],[1240,330,-274,115],
  [1410,216,-105,145],[1530,347,78,168],[1640,290,30,174],[1730,180,-140,176],
  [1930,89,-281,184],[2030,151,-280,198],[2175,283,-123,189],
  [2310,109,-116,205],[2455,206,-190,229],[2583,-33,-590,269],[2710,27,-677,281],
  [2840,-185,-734,297],[2980,-121,-852,311],[3204,-373,-1076,327],
  [3350,-261,-1183,333],[3500,-420,-888,351],[3634,-245,-754,374],
  [3800,-530,-882,409],[4200,-682,-1223,483],[5400,-394,-1057,360],
];
export function hillside(x:number,z:number){
  const i=interval(bays,-z),a=bays[i],b=bays[i+1],t=smooth((-z-a[0])/(b[0]-a[0]));
  const u=x+.23*z,v=z-.23*x;
  const surf=noise(x*.013,z*.013)*29+noise(u*.036,v*.036)*15+noise(x*.096,z*.093)*5;
  const coast=mix(a[1],b[1],t)+surf,hinge=mix(a[2],b[2],t);
  const high=mix(a[3],b[3],t),distance=coast-x,west=Math.max(0,hinge-x);
  if(distance<-120)return -66;
  const edge=clamp(distance/(coast-hinge));
  const basin=1-(1-edge)*(1-edge)*(1+.73*edge);
  const lip=Math.min(high*.24,44);
  const bench=(high-lip)*basin+lip*smooth((distance+12)/38)+Math.min(0,distance)*.65-5;
  // Folded volcanic spurs with cross-cut drainage. Change the aspect and
  // scale of the field at every octave to keep long gullies from repeating.
  const shift=noise(u*.0034,v*.0034);
  const fault=noise(x*.0041,z*.0035);
  const fold=noise((x+z*.48)*.0021+shift*.49,(z-x*.48)*.0029-fault*.44);
  const spur=noise(u*.0042+fault*.53,v*.0086+fold*.78);
  const ribs=noise((x+z)*.009+spur*.26,(z-x)*.013+shift*.31);
  const facets=noise(v*.039,u*.032),stones=noise(x*.087,z*.087);
  const relief=(.37-Math.abs(fold))*159+shift*65+(.38-Math.abs(spur))*58;
  const flank=(.38-Math.abs(ribs))*26+facets*4.3+stones*1.85;
  const raw=bench+Math.min(west*.35,277)+relief*smooth(west/430)+spur*13*smooth((bench-2)/52);
  // Two hanging valleys leave room to see the next traverse over the rail.
  const hollow=smooth(1-((x+570)/121)**2-((z+2425)/78)**2)*17
    +smooth(1-((x+269)/134)**2-((z+1275)/97)**2)*12;
  return guided(x,z,raw)+flank*(.64+.39*smooth(west/220))-hollow;
}

// Along and across the straight span. The cut winds inland into a narrow
// watercourse and fans out east into the bay. Both ends land on solid rock.
const mid=(spanIn+spanOut)/2;
export function cleft(x:number,z:number,h:number){
  if(z>-1430||z< -2490||x< -923||x>370)return h;
  const {p,r}=ridge.frame(mid);
  const dx=x-p.x,dz=z-p.z,w=dx*r.x+dz*r.z,v=dx*r.z-dz*r.x;
  if(w< -588||w>592)return h;
  const outer=smooth((Math.abs(w)-7)/62);
  const meander=(noise(w*.008,1.8)*22+noise(w*.026,4.1)*7)*outer;
  const inland=smooth((-w-40)/310),mouth=smooth((w-15)/290);
  const centre=meander+mouth*102-inland*86;
  const cut=(spanOut-spanIn)*.5-Math.abs(v-centre)+mouth*102-inland*61;
  if(cut< -125)return h;
  const rock=noise(w*.037,v*.013)*8+noise(x*.093,z*.11)*3;
  const bayside=noise(w*.011,v*.007)*19+rock;
  // The bedding leans down the inlet. A second set of fractures runs
  // almost vertically from the crest down to the spray zone.
  const joints=noise(w*.074+v*.004,v*.0064+7);
  const ribs=8*(.37-Math.abs(joints))+noise(w*.18,v*.027)*2.6;
  const face=cut+outer*(bayside+ribs);
  const gouge=face*(.68+1.63*smooth(face/7))-Math.max(0,face-51)*1.08;
  const rim=p.y-.14-.009*v+inland*100+outer*rock;
  const bed=-19-mouth*19+inland*151+outer*rock;
  const channel=Math.max(bed,rim-gouge);
  return mix(h,Math.min(channel,h),smooth((cut+125)/86)*smooth((w+588)/218)*smooth((592-w)/134));
}
