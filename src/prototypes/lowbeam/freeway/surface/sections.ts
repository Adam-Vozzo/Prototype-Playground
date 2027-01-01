import { Form, concrete, steel, glass, stud, drain, caution, soffit as underside } from './stock.ts';
import { lampHeight, overhang, sides } from './plan.ts';

const zinc=0x989fa4, rolled=0x798087, dark=0x42484b;
const cast=0xb1aca1, curb=0x9b9992;

// The slab ends at the nominal road width. The overhanging cornice is
// part of the barrier, so there is no overlapping centre lip at a fork.
export function soffit() {
  const g=new Form();
  g.fold([[0,-1.25,-1],[0,-1.25,1]],0x696c70,underside);
  return g;
}
export function parapet(detail=2,median=false) {
  const g=new Form();
  if (detail===0) {
    g.fold([[0,0],[.105,median?.686:1.026],[.48,.66],[.48,-1.08],[0,-1.25]],0x95938d,concrete);
    return g;
  }
  g.fold([[0,0],[0,.2],[.126,.53],[.145,.666],[.48,.666],[.48,-.44],
    [.32,-.48],[.32,-1.09],[0,-1.25]],cast,concrete);
  if (median) {
    // Two parallel concrete barriers already separate traffic. A
    // continuous rain cap keeps the far headlights in a low eye's
    // sightline between the posts. Leave the outboard guard intact.
    g.fold([[.139,.629],[.139,.677],[.153,.686],[.48,.686],[.491,.675],[.491,.635]],zinc,steel);
    if (detail===2) {
      g.fold([[-.255,-.004],[-.234,.021],[-.068,.025],[.005,.038]],curb,drain);
      g.fold([[.484,.14],[.505,.147],[.505,.225],[.48,.232]],dark,steel);
      g.fold([[.324,-.96],[.373,-.977],[.374,-1.04],[.32,-1.05]],rolled,steel);
    }
    return g;
  }
  if (detail===1) {
    g.fold([[.154,.689],[.078,.741],[.089,.869],[.17,.894]],rolled,steel);
    g.fold([[.09,.959],[.09,1.05],[.18,1.05]],zinc,steel);
    return g;
  }
  g.fold([[-.255,-.004],[-.234,.021],[-.068,.025],[.005,.038]],curb,drain);
  g.fold([[.484,.14],[.505,.147],[.505,.225],[.48,.232]],dark,steel);
  g.fold([[.324,-.96],[.373,-.977],[.374,-1.04],[.32,-1.05]],rolled,steel);
  // The two folds of the guard catch narrow, separate highlights.
  g.fold([[.17,.687],[.094,.698],[.066,.744],[.106,.785],[.07,.845],
    [.093,.893],[.174,.899],[.174,.687]],rolled,steel);
  g.fold([[.187,.967],[.09,.97],[.082,1.032],[.102,1.053],[.192,1.053],[.187,.967]],zinc,steel);
  return g;
}

export function shoe() {
  const g=new Form();
  g.block(.219,.688,0,.206,.052,.272,dark);
  g.block(.217,.864,0,.094,.374,.115,rolled);
  g.boss(.112,.785,0,.033,.049,0xced2cd);
  return g;
}

// Wrap the join around the two pressed folds. A dark gasket between the
// saddle and the cap is visible through the open slot from the back.
export function splice() {
  const g=new Form();
  const profile=[[.166,.698],[.148,.681],[.079,.689],[.048,.744],[.084,.786],
    [.051,.844],[.082,.907],[.167,.912],[.172,.884]];
  for (let i=1;i<profile.length;i++) {
    const [x,h]=profile[i-1], [X,H]=profile[i];
    g.quad([x,h,-.166],[X,H,-.166],[X,H,.166],[x,h,.166],0xb5bfc3,steel);
    for (const k of sides) {
      const z=k*.166;
      g.quad([x,h,z],[X,H,z],[X+.024,H,z],[x+.024,h,z],dark,steel);
    }
  }
  g.block(.133,1.004,0,.137,.104,.184,0x485057);
  g.block(.069,1.006,0,.027,.085,.147,zinc);
  for (const k of sides) {
    g.boss(.069,.737,.104*k,.025,.037,0x778186);
    g.boss(.073,.856,.104*k,.025,.037,0x778186);
  }
  return g;
}

export function delineator() {
  const g=new Form();
  g.block(.058,.549,0,.179,.156,.132,0x3a4144);
  // Rolled hood above two recessed lenses. The inboard metal cheek
  // shields the reflector from spray without hiding it in the mirrors.
  g.block(.059,.629,0,.201,.029,.189,rolled);
  for (const k of sides) {
    const z=k*.069;
    g.quad([-.015,.596,z],[.09,.596,z],[.09,.617,k*.079],[-.015,.617,k*.079],dark,steel);
    g.quad([-.015,.506,z],[.09,.506,z],[.09,.596,z],[-.015,.596,z],k<0?0xffb250:0xf46e36,stud);
  }
  return g;
}

// Mount the mesh on the inboard cap. The light column and inspection
// hatch occupy the other side of the cornice.
export function screenPost() {
  const g=new Form();
  g.block(.111,1.778,0,.091,1.464,.112,rolled);
  g.block(.068,1.807,0,.024,1.397,.143,zinc);
  return g;
}
export function screenHead() {
  const g=new Form();
  g.section(.114,2.464,.089,.082,rolled);
  g.section(.115,1.077,.1,.058,dark);
  return g;
}
export function screen() {
  const g=new Form();
  g.fold([[.114,1.096],[.114,2.439]],0x949da0,steel);
  return g;
}

// Pressed acoustic panels cover the lower fence on the freight roads.
// The sloped lips shelter the vent under each successive panel.
export function baffle() {
  const g=new Form();
  for (let i=0;i<3;i++) {
    const y=1.097+i*.209;
    g.fold([[.098,y],[.043,y+.043],[.073,y+.186],[.098,y+.209]],0x7c888a,steel);
  }
  g.section(.094,1.728,.103,.033,rolled);
  return g;
}

export function railEnd() {
  const g=new Form();
  g.quad([0,0,0],[0,.2,0],[.126,.53,0],[.48,0,0],cast,concrete);
  g.quad([.126,.53,0],[.145,.666,0],[.48,.666,0],[.48,0,0],cast,concrete);
  g.quad([0,0,0],[.48,0,0],[.48,-.44,0],[0,-.48,0],cast,concrete);
  g.quad([0,-.48,0],[.32,-.478,0],[.32,-1.09,0],[0,-1.25,0],cast,concrete);
  g.block(.145,.81,.035,.177,.23,.105,dark);
  g.block(.14,1.002,.035,.144,.142,.105,zinc);
  return g;
}

export function lantern(simple=false) {
  const g=new Form(), x=-overhang, h=lampHeight;
  if (simple) {
    g.quad([.235,.636,0],[.399,.636,0],[.387,7.59,0],[.25,7.54,0],zinc,steel);
    g.quad([.319,.636,-.08],[.319,.636,.08],[.319,7.6,.07],[.319,7.6,-.07],zinc,steel);
    g.quad([.253,7.51,0],[.387,7.59,0],[-.254,8.235,0],[-.364,8.11,0],zinc,steel);
    g.quad([-.254,8.235,0],[-.364,8.11,0],[-1.47,8.1,0],[-1.47,8.224,0],rolled,steel);
    g.quad([x-.49,h,-.18],[x+.49,h,-.18],[x+.49,h,.18],[x-.49,h,.18],0xffffff,glass);
    g.quad([x-.49,h-.04,0],[x+.49,h-.04,0],[x+.49,h+.057,0],[x-.49,h+.057,0],0xffffff,glass);
    return g;
  } else {
    // The door side is inboard. The arm slews from the tapered pole onto
    // the spigot behind the luminaire, with a diagonal web below the elbow.
    g.block(.319,.713,0,.28,.098,.394,dark);
    g.tube(.319,.727,.319,1.442,.151,.132,rolled);
    g.block(.176,1.173,0,.033,.316,.113,0x454c50);
    g.tube(.319,1.42,.319,7.54,.102,.068,zinc);
    g.tube(.319,7.49,.204,7.810,.076,.073,zinc);
    g.tube(.213,7.78,-.105,8.109,.073,.069,zinc);
    g.tube(-.074,8.087,-.515,8.222,.071,.066,zinc);
    g.tube(.315,7.15,-.324,8.138,.035,.033,rolled,6);
    g.block(x+.386,h+.156,0,.43,.186,.272,dark);
    g.block(x,h+.125,0,1.151,.138,.494,rolled);
    g.block(x,h+.196,0,.934,.042,.361,zinc);
    g.block(x,h+.057,0,1.087,.062,.464,0x292d32);
    for (const k of sides) g.block(x+k*.526,h+.054,0,.046,.083,.483,zinc);
  }
  g.block(x,h+.008,0,.957,.069,.333,0xffffff,glass);
  return g;
}

// The attenuator and its reflector are centred between the two inner
// faces. The wide backing rests on the end diaphragm below both rails.
export function cushion() {
  const g=new Form();
  g.block(0,-.615,-.037,1.418,1.17,.263,0x6d7173,concrete,0);
  // Recess the skid in the pavement until it keys into the diaphragm.
  g.block(0,.087,-1.376,.688,.258,2.772,dark,steel,0);
  for (let j=0;j<6;j++) {
    const w=.72+j*.046,z=-2.69+j*.46;
    g.block(0,.447,z,w,.716,.412,j%2?0xdbc993:0xc96721,steel,0);
    g.block(0,.791,z,w+.044,.084,.441,0x4b5052,steel,0);
    g.block(0,.846,z,w-.069,.059,.384,0x969d9c,steel,0);
    // The top detents and the two returned lips travel with each cell.
    for (const k of sides) {
      g.block(k*(w*.5+.009),.209,z,.053,.093,.448,rolled,steel,0);
      g.block(k*(w*.5-.128),.883,z,.074,.046,.28,rolled,steel,0);
      g.block(k*(w*.5+.008),.524,z,.038,.066,.442,0x8b877d,steel,0);
    }
  }
  g.block(0,.539,-2.964,.728,.818,.136,dark,steel,0);
  g.block(0,.545,-3.04,.682,.744,.033,0xf8b534,caution,0);
  g.block(0,1.096,-.365,.123,1.043,.154,zinc,steel,0);
  g.block(0,1.408,-.401,.998,.948,.109,dark,steel,0);
  g.block(0,1.408,-.472,.922,.876,.052,0xffb32a,caution,0);
  g.block(0,.523,-.102,1.083,.865,.179,rolled,steel,0);
  for (const k of sides) {
    g.block(0,1.427+k*.282,-.319,.958,.058,.08,rolled,steel,0);
    const x=.392*k;
    g.block(x,1.95,-.368,.127,.214,.149,rolled,steel,0);
    g.ring(x,1.975,-.376,.094,-.551,.121,dark,steel,0);
    g.ring(x,1.975,-.551,.121,-.551,.085,zinc,steel,0);
    g.ring(x,1.975,-.551,.085,-.508,.077,dark,steel,0);
    g.ring(x,1.975,-.508,.077,-.545,0,0xffad31,stud,0);
    g.ring(x,1.975,-.376,.094,-.362,0,dark,steel,0);
    // Paired side skids and the two diagonal props behind the arrow.
    g.block(k*.299,.066,-1.593,.149,.128,2.844,dark,steel,0);
    g.block(k*.452,.902,-.213,.133,.106,.166,dark,steel,0);
    g.tube(k*.453,.914,.026*k,1.702,.049,.049,rolled,6,-.255,0);
  }
  return g;
}
