import { Form, concrete, steel, glass, stud, drain, caution, soffit as underside,
  casting, beam, saddle, channel, acoustic, gasket, lens, markerCase, rainCap } from './stock.ts';
import { lampHeight, overhang, sides } from './plan.ts';
import { plate } from './highway-plates.ts';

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
  g.fold([[0,0],[0,.2],[.126,.53],[.143,.646],[.158,.666],[.48,.666],[.48,-.44],
    [.32,-.48],[.32,-1.09],[0,-1.25]],cast,casting);
  if (detail===2) {
    // A bullnose, a nearly flat grate bed and an upstand against the
    // casting. Keep the full gutter inside the shoulder's white line.
    g.fold([[-.255,-.004],[-.242,.017],[-.23,.022],[-.041,.025],[-.015,.042],[.004,.042]],curb,drain);
    g.fold([[.477,.14],[.505,.147],[.505,.225],[.48,.232]],dark,steel);
    g.fold([[.318,-.96],[.373,-.977],[.374,-1.04],[.32,-1.05]],rolled,steel);
  }
  if (median) {
    // Two parallel concrete barriers already separate traffic. A
    // continuous rain cap keeps the far headlights in a low eye's
    // sightline between the posts. Leave the outboard guard intact.
    g.fold([[.142,.624],[.128,.631],[.133,.672],[.153,.686],[.48,.686],[.491,.675],[.491,.635]],zinc,rainCap);
    return g;
  }
  if (detail===1) {
    g.fold([[.154,.689],[.078,.741],[.089,.869],[.17,.894]],rolled,steel);
    g.fold([[.09,.959],[.09,1.05],[.18,1.05]],zinc,steel);
    return g;
  }
  // The two folds of the guard catch narrow, separate highlights.
  g.fold([[.174,.687],[.094,.698],[.066,.736],[.066,.748],[.106,.785],[.07,.838],
    [.07,.852],[.093,.893],[.174,.899],[.174,.687]],0x98a2a5,beam);
  g.fold([[.187,.967],[.092,.97],[.081,.983],[.082,1.032],[.102,1.053],[.192,1.053],[.187,.967]],zinc,beam);
  return g;
}

export function shoe() {
  const g=new Form();
  g.followEdge='station';
  // A narrow channel leaves the outside 220 mm of the shelf available
  // for the column. The folds at the foot bear on the concrete.
  g.block(.201,.678,0,.117,.032,.316,0x56616a);
  g.block(.206,.863,0,.077,.356,.105,rolled);
  g.bolt(.114,.785,0,.022,.032,0x858e90);
  return g;
}

// Wrap the join around the two pressed folds. A dark gasket between the
// saddle and the cap is visible through the open slot from the back.
export function splice() {
  const g=new Form();
  g.followEdge='station';
  const profile=[[.166,.698],[.148,.681],[.079,.689],[.048,.744],[.084,.786],
    [.051,.844],[.082,.907],[.167,.912],[.172,.884]];
  for (let i=1;i<profile.length;i++) {
    const [x,h]=profile[i-1], [X,H]=profile[i];
    g.quad([x,h,-.166],[X,H,-.166],[X,H,.166],[x,h,.166],0xadb8bc,saddle);
    for (const k of sides) {
      const z=k*.166;
      g.quad([x,h,z],[X,H,z],[X+.024,H,z],[x+.024,h,z],dark,steel);
    }
  }
  g.block(.133,1.004,0,.137,.108,.202,0x272d32,gasket);
  g.prism([[.071,.959],[.051,.969],[.051,1.032],[.071,1.057],[.118,1.057],[.118,.959]],-.086,.086,zinc,saddle);
  g.closeOnly(34);
  g.bolt(.054,1.006,0,.022,.02,0x69777a);
  g.bolt(.092,.785,0,.021,.036,0x626c70);
  for (const k of sides) {
    const z=.102*k;
    g.bolt(.07,.741,z,.023,.044,0x879296);
    g.bolt(.071,.849,z,.023,.042,0x879296);
    // A pair of triangular buttresses at the back of the clamp.
    g.quad([.186,.693,k*.13],[.186,.73,k*.13],[.186,.869,k*.05],[.186,.693,k*.05],zinc,steel);
    g.quad([.186,.73,k*.13],[.216,.73,k*.13],[.216,.869,k*.05],[.186,.869,k*.05],rolled,steel);
    g.quad([.216,.693,k*.13],[.216,.73,k*.13],[.216,.869,k*.05],[.216,.693,k*.05],rolled,steel);
    g.nut(.235,.694,k*.106,.018);
  }
  return g;
}

export function delineator() {
  const g=new Form();
  g.followEdge='station';
  g.prism([[-.033,.618],[-.026,.49],[-.009,.473],[.145,.473],[.148,.621]],
    -.066,.066,0x46515a,markerCase);
  // Rolled hood above two recessed lenses. The inboard metal cheek
  // shields the reflector from spray without hiding it in the mirrors.
  g.prism([[-.044,.606],[-.044,.628],[-.027,.641],[.155,.641],[.155,.619]],-.096,.096,rolled);
  for (const k of sides) {
    const z=k*.073;
    g.quad([-.021,.598,z],[.096,.598,z],[.096,.617,k*.066],[-.021,.617,k*.066],dark,steel);
    g.quad([-.021,.497,z],[.096,.497,z],[.096,.598,z],[-.021,.598,z],k<0?0xffb250:0xf46e36,lens);
  }
  return g;
}

// Mount the mesh on the inboard cap. The light column and inspection
// hatch occupy the other side of the cornice.
export function screenPost() {
  const g=new Form();
  // A captured mesh edge between the flanges of a rolled I-post. The
  // socket at the bottom wraps the cap, the top folds over the rail.
  g.block(.112,1.783,0,.11,1.469,.026,dark);
  for (const k of sides) {
    const x=.113+k*.052,a=x+k*.018;
    g.quad([a,1.046,-.073],[a,2.518,-.073],[a,2.518,.073],[a,1.046,.073],zinc,channel);
    g.quad([x,1.046,-.073],[x,2.518,-.073],[x,2.518,.073],[x,1.046,.073],rolled,steel);
    for(const z of [-.073,.073])g.quad([x,1.046,z],[x,2.518,z],[a,2.518,z],[a,1.046,z],rolled,steel);
    g.quad([x,2.518,-.073],[x,2.518,.073],[a,2.518,.073],[a,2.518,-.073],zinc,steel);
  }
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
    g.fold([[.098,y],[.043,y+.043],[.073,y+.186],[.098,y+.209]],0x939b99,acoustic);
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
    g.followEdge='mast';
    const foot=.366;
    g.block(foot,.682,0,.204,.04,.439,0x31363a,gasket);
    g.prism([[.264,.697],[.264,.727],[.278,.737],[.454,.737],[.468,.727],[.468,.697]],-.213,.213,rolled);
    g.tube(foot,.724,foot,1.416,.106,.101,rolled,10);
    g.tube(foot,1.382,foot,1.443,.113,.082,zinc,10);
    g.tube(foot,1.398,.319,7.54,.09,.068,zinc,10);
    g.tube(.319,7.49,.204,7.810,.076,.073,zinc);
    g.tube(.213,7.78,-.105,8.109,.073,.069,zinc);
    g.tube(-.074,8.087,-.515,8.222,.071,.066,zinc);
    g.tube(.315,7.15,-.324,8.138,.035,.033,rolled,6);
    g.block(x+.386,h+.156,0,.43,.186,.272,dark);
    g.prism([[x-.601,h+.068],[x-.572,h+.15],[x-.446,h+.229],
      [x+.391,h+.229],[x+.58,h+.177],[x+.58,h+.068]],-.243,.243,rolled);
    g.block(x,h+.055,0,1.117,.054,.461,0x272d32,gasket);
    for(const k of sides)g.block(x+k*.236,h+.008,0,.437,.069,.341,0xffffff,glass);
    g.closeOnly(51);
    for (const k of sides) {
      const end=x+k*.513;
      g.prism([[end-.038,h+.074],[end+.038,h+.074],[end+.024,h-.025],[end-.024,h-.025]],-.237,.237,zinc);
      g.prism([[.311,.734],[.366,.846],[.421,.734]],k*.081,k*.115,zinc);
      for(const u of sides)g.nut(foot+u*.072,.736,k*.164,.021);
    }
    g.block(x,h+.017,0,.05,.11,.391,dark);
    g.block(.273,1.173,0,.041,.337,.128,0x272c30,gasket);
    g.block(.254,1.173,0,.019,.309,.113,0x788388);
    g.bolt(.248,1.289,0,.014,.011,0x404648);
    g.bolt(.248,1.053,0,.014,.011,0x404648);
    g.label(.24,1.224,0,.092,.065,plate.electric);
    g.label(.24,1.121,0,.094,.041,plate.service);
  }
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
