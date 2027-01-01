import { Form, concrete, steel, tile, grate, glass, enamel, stud } from './stock.ts';
import { sides, tubeHeight, tubeOverhang } from './plan.ts';

const casing=0x545759, dark=0x2b3036, rail=0x858d8f;
const x=-tubeOverhang, h=tubeHeight;

// Two cuts fit the same clearance envelope and 7.53 m high portal.
// Points run up a reveal to the crown. The last lands on the centreline.
// The arched route uses closely spaced ribs over the older freight bores.
type Section=[number,number][];
const flat:Section=[[5.162,4.45],[3.46,6.18],[0,6.18]];
const arch:Section=[[5.162,3.986],[4.968,4.825],[4.338,5.642],[3.334,6.184],[1.67,6.54],[0,6.64]];
const outsideFlat:Section=[[5.56,5.09],[3.94,6.96],[0,6.96]];
const outsideArch:Section=[[5.56,4.138],[5.491,5.131],[4.84,6.12],[3.56,6.773],[1.728,7.136],[0,7.24]];
const fold=(shape:Section)=>shape.map(([x,y]):[number,number,number]=>[x,y,0]);

// A through shell, including the return faces seen from connecting ramps.
// The inspection ledge sits above the road restraint. The shoulder is
// chamfered to take the light trunk. A central grille hides the exhaust.
export function shell(vault:boolean,simple=false) {
  const g=new Form();
  g.fold([[.362,.56],[.362,vault?3.986:4.45]],vault?0xb7b4a9:0xb9bbb1,tile);
  g.fold(fold(vault?arch:flat),vault?0x8e877d:0x777874,concrete);
  g.fold([[.477,-.37],[.76,.15],...fold(vault?outsideArch:outsideFlat)],0x7b8284,concrete);
  if (simple) return g;
  g.fold([[.366,1.086],[.209,1.086],[.209,1.163],[.366,1.163]],rail,steel);
  g.fold([[.362,3.932],[.051,3.959],[.051,4.119],[.362,4.173]],casing,steel);
  // Visible lip of the cable tray. Its back flange stays in the wall.
  g.fold([[.365,3.754],[.165,3.762],[.163,3.827],[.193,3.848]],rail,steel);
  g.fold([[x+.268,5.694],[x+.267,5.973],[x-.26,6.221],[x-.26,5.694],[x+.268,5.694]],casing,steel);
  if (vault) {
    // Supply and return pipes hung on the steel arches.
    g.fold([[.036,4.142],[-.098,4.201],[-.126,4.298],[-.064,4.4],[.063,4.4],[.134,4.293],[.106,4.175],[.036,4.142]],0xad5936,steel);
    g.fold([[1.316,6.586,0],[1.23,6.374,0],[1.079,6.324,0],[.949,6.382,0],[.89,6.603,0]],0x555659,steel);
    g.fold([[.625,6.625,0],[.542,6.463,0],[0,6.463,0]],dark,grate);
  } else {
    g.section(.067,4.197,.125,.116,0x864c3d);
    g.fold([[.82,6.18,0],[.82,5.979,0],[.744,5.94,0],[.674,5.94,0],[.674,6.049,0]],rail,steel);
    g.fold([[.674,6.045,0],[0,6.045,0]],dark,grate);
  }
  return g;
}

export function fluorescent(simple=false) {
  const g=new Form();
  if (simple) {
    g.quad([x-.18,h,-1.5],[x+.18,h,-1.5],[x+.18,h,1.5],[x-.18,h,1.5],0xffffff,glass);
    g.quad([x-.17,h,-1.5],[x+.17,h,-1.5],[x+.17,h+.109,-1.5],[x-.17,h+.109,-1.5],0xffffff,glass);
    return g;
  }
  g.block(x,h+.157,0,.589,.216,3.24,casing);
  g.block(x,h+.066,0,.531,.088,3.162,dark);
  for (const k of sides) {
    g.block(x+k*.125,h+.01,0,.168,.071,2.993,0xffffff,glass);
    g.block(x+k*.289,h+.12,0,.031,.103,3.142,rail);
    g.block(x,h-.019,k*1.29,.537,.036,.053,rail);
  }
  return g;
}

export function ribs(vault:boolean) {
  const g=new Form();
  g.block(.295,2.41,0,.15,3.589,.146,0x7b7d79,concrete);
  g.block(.202,2.401,0,.054,3.473,.175,rail);
  g.block(.18,4.059,0,.434,.382,.097,casing);
  g.tube(.246,3.338,.013,3.948,.077,.11,0x889095,4);
  g.block(.189,3.422,0,.106,.213,.214,casing);
  g.block(.08,3.899,0,.24,.085,.204,rail);
  if (vault) {
    for (let i=1;i<arch.length;i++) {
      const [a,b]=arch[i-1], [c,d]=arch[i];
      g.tube(a*.978,b-.092,c*.978,d-.092,.156,.156,0x736b61,4,0,0);
    }
    g.block(.051,4.28,0,.416,.375,.132,rail);
    g.block(1.082,6.394,0,.538,.193,.184,rail,steel,0);
  } else {
    g.block(.294,4.325,0,.14,.41,.146,casing);
    g.tube(.269,4.387,-1.359,6.082,.11,.11,casing,4);
    g.block(1.755,6.114,0,3.51,.142,.19,casing,steel,0);
    g.block(.433,5.922,0,.864,.057,.129,rail,steel,0);
  }
  return g;
}

// The two bores have different headroom. A shallow slotted plenum
// fits the flat soffit. The old vaulted bores expose the bell mouths,
// recessed stator vanes and two straps over each longitudinal fan.
export function exhaust(vault:boolean) {
  const g=new Form();
  if (!vault) {
    g.block(0,5.918,0,1.848,.41,3.42,casing,steel,0);
    g.block(0,5.704,0,1.96,.102,3.63,rail,steel,0);
    g.block(0,5.647,0,1.674,.041,3.22,dark,grate,0);
    for (const k of sides) {
      g.block(k*.969,5.902,0,.127,.512,3.61,0x616970,steel,0);
      g.block(0,5.917,k*1.729,1.786,.369,.091,dark,steel,0);
      for (let i=0;i<3;i++) g.block(0,5.814+i*.118,k*1.792,1.796,.048,.111,rail,steel,0);
    }
    g.block(0,5.644,0,.074,.072,3.52,casing,steel,0);
    return g;
  }
  const cx=1.965,cy=5.915;
  const ring=(a:number,r:number,b:number,R:number,tint:number)=>
    g.ring(cx,cy,a,r,b,R,tint,steel,0);
  ring(-1.51,.371,1.51,.371,0xaeb7b7);
  for (const k of sides) {
    const z=k*1.065;
    g.block(cx,6.393,z,.434,.336,.202,casing,steel,0);
    ring(z-.072,.394,z+.072,.394,dark);
    for (const end of sides) ring(z+end*.072,.394,z+end*.072,.367,rail);
    ring(k*1.51,.371,k*1.822,.42,rail);
    ring(k*1.822,.42,k*1.822,.355,0xc4cece);
    ring(k*1.822,.355,k*1.51,.31,dark);
    ring(k*1.51,.31,k*1.51,0,0x191f23);
    ring(k*1.51,.123,k*1.712,.098,rail);
    ring(k*1.712,.098,k*1.735,0,0xb5bebe);
    const point=(a:number,r:number,d:number):[number,number,number,number]=>
      [cx+r*Math.cos(a),cy+r*Math.sin(a),d*k,0];
    for (let j=0;j<8;j++) {
      const a=j*Math.PI/4;
      g.quad(point(a,.107,1.584),point(a+.29,.334,1.637),
        point(a+.51,.332,1.572),point(a+.54,.099,1.546),0x70797a,steel);
    }
  }
  return g;
}

export function cabinet() {
  const g=new Form();
  g.block(.226,2.133,0,.287,1.958,1.245,casing);
  g.block(.069,2.127,0,.048,1.82,1.125,dark);
  g.block(.038,2.418,0,.048,1.203,1.087,0xab331d,enamel);
  g.block(.038,1.501,0,.048,.545,1.087,0x963422,enamel);
  // Visible hose reel behind a rolled black surround. The nozzle clips
  // to the same leaf, leaving the two hinges and latch free to open.
  const reel=(depth:number,r:number,c:number)=>g.boss(.017,2.411,-.087,r,depth,c,18);
  reel(.026,.351,0x431f19);
  reel(.034,.304,0xb8a17d);
  reel(.041,.279,dark);
  reel(.05,.236,0xbb7e59);
  reel(.062,.197,0x782717);
  reel(.077,.072,rail);
  g.block(-.012,2.439,.241,.065,.443,.044,0x30251d);
  g.block(-.019,2.262,.241,.067,.152,.07,rail);
  g.block(-.006,2.349,.414,.046,.365,.118,0x521a13);
  g.block(-.037,2.349,.414,.061,.244,.044,0xcdccc0);
  for (const k of sides) {
    g.block(.008,2.399+k*.447,-.536,.078,.168,.069,rail);
    g.block(-.006,1.502,k*.426,.053,.104,.033,rail);
  }
  for (let i=0;i<4;i++) g.block(.004,1.371+.078*i,0,.047,.031,.57,0x561911,enamel);
  g.block(.057,3.143,0,.199,.229,1.179,dark);
  g.block(-.055,3.141,0,.065,.106,.84,0xff502a,stud);
  g.block(.196,3.593,-.426,.107,.692,.104,casing);
  g.block(.263,3.593,-.426,.197,.109,.251,rail);
  return g;
}

// Front, inner return, outside reveal and back share the same cutline.
// Positive local z points into the tunnel at either end.
export function collar(vault:boolean,median=false) {
  const g=new Form();
  const inner=vault ? [[5.035,.56],[5.035,3.926],[4.779,4.789],[4.166,5.529],[3.236,6.049],[1.661,6.38],[0,6.48]]
                    : [[5.035,.56],[5.035,4.326],[3.351,6.02],[0,6.02]];
  const outer=vault ? [[6.19,-.71],[6.19,4.242],[5.81,5.307],[5.033,6.406],[3.674,7.051],[1.793,7.411],[0,7.53]]
                    : [[6.19,-.71],[6.19,5.345],[4.185,7.53],[0,7.53]];
  const hood=0x999a92;
  for (let i=1;i<inner.length;i++) {
    const [a,b]=inner[i-1], [c,d]=inner[i];
    const [A,B]=outer[i-1], [C,D]=outer[i];
    for (const z of [-1.24,.67]) g.quad([a,b,z,0],[A,B,z,0],[C,D,z,0],[c,d,z,0],hood,concrete);
    g.quad([a,b,-1.24,0],[c,d,-1.24,0],[c,d,.67,0],[a,b,.67,0],0x474a49,concrete);
    g.quad([A,B,-1.24,0],[C,D,-1.24,0],[C,D,.67,0],[A,B,.67,0],hood,concrete);
    // Return the stainless weather lip over a recessed dark seal.
    // Each radial cut follows both outlines, even at a chamfer.
    const hem=(u:number,z:number,v:number,Z:number,col:number)=>{
      g.quad([a+u*(A-a),b+u*(B-b),z,0],[c+u*(C-c),d+u*(D-d),z,0],
             [c+v*(C-c),d+v*(D-d),Z,0],[a+v*(A-a),b+v*(B-b),Z,0],col,steel);
    };
    hem(0,-1.24,0,-1.48,dark);
    hem(0,-1.48,.105,-1.519,0xcdd3d1);
    hem(.105,-1.519,.143,-1.345,rail);
    hem(.143,-1.345,.225,-1.345,0x454949);
    hem(.225,-1.345,.225,-1.227,dark);
    hem(.91,-1.225,.91,-1.363,dark);
    hem(.91,-1.363,.992,-1.382,rail);
    hem(.992,-1.382,.992,-1.22,casing);
  }
  g.quad([5.035,.56,-1.24,0],[6.19,-.71,-1.24,0],[6.19,-.71,.67,0],[5.035,.56,.67,0],hood,concrete);
  g.block(5.569,-.645,-.283,1.241,.383,1.901,0x777772,concrete,0);
  // Retroreflectors on a recessed channel. The vertical return has
  // a rain cap and access louvres beside the lamp wiring.
  g.block(5.38,2.347,-1.337,.312,2.891,.224,dark,steel,0);
  for (let i=0;i<4;i++) {
    const h=1.356+.657*i;
    g.block(5.38,h,-1.474,.241,.474,.124,rail,steel,0);
    g.block(5.38,h,-1.54,.16,.342,.041,0xffbb44,stud,0);
    g.block(5.38,h+.242,-1.51,.28,.058,.211,casing,steel,0);
  }
  g.block(5.83,2.321,-1.303,.364,2.94,.183,casing,steel,0);
  for (let i=0;i<12;i++) {
    const h=1.01+.236*i;
    g.quad([5.651,h,-1.493,0],[6.009,h,-1.493,0],
      [6.009,h+.119,-1.39,0],[5.651,h+.119,-1.39,0],0x8c9797,steel);
  }
  if (vault) {
    for (let i=2;i<inner.length;i++) {
      const [a,b]=inner[i], [A,B]=outer[i];
      g.tube(a+(A-a)*.208,b+(B-b)*.208,A+(a-A)*.085,B+(b-B)*.085,.112,.147,rail,4,-1.304,0);
    }
  } else {
    g.block(3.875,6.217,-1.285,.165,.839,.143,rail,steel,0);
  }
  // An inspection lamp under a vented shield above each half-opening.
  const x=vault?.821:1.737,y=vault?7.026:6.881,w=vault?1.38:3.133;
  g.block(x,y,-1.324,w,.458,.192,dark,steel,0);
  for (let i=0;i<3;i++) g.block(x,y-.055+i*.103,-1.447,w-.061,.038,.117,rail,steel,0);
  g.block(x,y+.229,-1.43,w+.17,.087,.401,0x9ca6a8,steel,0);
  g.block(x,y-.168,-1.434,w*.63,.072,.089,vault?0xffc27a:0xc1e8fa,stud,0);
  // Pair of bores on 11.4 m centres. The inside jamb occupies 5.65 m
  // from each datum, keeping its lip and reflectors clear of its mate.
  if (median) for (let i=0;i<g.xyz.length;i+=3) {
    if (g.xyz[i]>5.035) g.xyz[i]=5.035+(g.xyz[i]-5.035)*.532;
  }
  return g;
}
