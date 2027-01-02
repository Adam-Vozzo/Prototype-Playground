import { type Yard, sides, steel, timber, paint, glass, rubber, lit, milk, iron, black, bronze,
  nickel, vermilion, oak, ash, opal } from './joinery.ts';
import { card, sticker } from './wrappers.ts';
import { pressed, vent, drink, spun, glaze, clockHand } from './fitout.ts';

const navy=0x19344a;
const blue=0x145570;

function pass(f:Yard){
  // Left jamb stops the raised sash. The two spring catches are fixed
  // to the front runner, well clear of both the coin tray and the bell.
  for(const k of sides){
    const x=-1.79+.625*k;
    f.block(x,1.552,.88,.033,1.125,.104,iron,steel);
    f.block(x,1.536,.937,.009,1.099,.017,nickel,steel);
    f.block(x,1.684,.945,.034,.095,.039,black,rubber);
    f.disc(x,1.707,.971,.012,.018,nickel,steel,8);
    f.block(-1.794+k*.461,1.804,.926,.068,.032,.07,nickel,steel);
  }
  f.pipe([[-1.937,1.812,.927],[-1.922,1.812,.976],[-1.662,1.812,.976],[-1.651,1.812,.927]],.011,nickel,steel,7);
  f.block(-1.794,1.766,.91,1.226,.012,.021,black,rubber);
  f.block(-1.794,2.009,.924,1.257,.071,.116,iron,steel);
  f.block(-1.794,1.965,.968,1.19,.013,.041,opal,lit);
  f.panel(-1.793,1.892,.931,.288,.119,.008,sticker(13),.736);
  // Clip, stub pad and the desk pencil all land on the oak sill.
  f.set(-2.262,1.006,1.041,-.16,()=>{
    f.slab(0,.008,0,.229,.015,.184,.012,navy,paint);
    for(let i=0;i<3;i++)f.pitch(i*.002,.017+.002*i,-.007,-Math.PI/2,()=>{
      f.panel(0,0,0,.169,.133,.002,card(6));
    });
    f.block(-.094,.028,-.005,.021,.019,.094,nickel,steel);
    f.pipe([[-.085,.027,.067],[.092,.027,.067]],.005,0xae271b,paint,1,6);
  });
  f.slab(-1.797,1.014,1.008,.361,.016,.252,.022,iron,steel);
  f.slab(-1.797,1.025,1.008,.319,.009,.211,.017,0x294c4a,rubber);
  for(const k of sides){
    f.block(-1.797+.168*k,1.029,1.008,.014,.022,.207,nickel,steel);
    f.block(-1.797,1.029,1.008+.115*k,.308,.022,.012,nickel,steel);
  }
  for(const [i,[x,z]] of [[-.066,.038],[-.041,.03],[.032,-.023],[.057,.008],[.071,-.033]].entries()){
    spun(f,-1.797+x,1.0295,1.008+z,[[0,.013],[.002,.013],[.0025,.006],[.0025,0]],i===3?bronze:nickel,steel,12);
  }
  f.pin(-1.324,1.055,1.006,1.023,.069,iron);
  spun(f,-1.324,1.023,1.055,[[0,.066],[.016,.065],[.036,.054],[.048,.033],[.052,.022],[.052,0]],bronze,steel,20);
  f.pin(-1.324,1.055,1.075,1.096,.006,nickel);
  f.pin(-1.324,1.055,1.096,1.101,.017,nickel);
  f.panel(-1.322,.963,1.199,.143,.063,.007,sticker(14));
  f.block(-1.794,.929,1.195,1.498,.015,.012,bronze,steel);
}

function till(f:Yard){
  // Set the till on the desk behind the sash, not in the window track.
  f.slab(-2.218,.975,.321,.39,.122,.281,.033,navy,paint);
  f.slab(-2.218,1.066,.316,.364,.072,.263,.017,0xb6ac9a,paint);
  pressed(f,-2.228,1.168,.359,.287,.128,.15,iron,steel);
  f.panel(-2.227,1.17,.362,.216,.078,.005,sticker(0),.931);
  f.block(-2.218,1.237,.286,.171,.019,.083,black,rubber);
  f.pitch(-2.218,1.289,.286,-.143,()=>f.panel(0,0,0,.109,.101,.004,card(6)));
  for(let j=0;j<5;j++)f.block(-2.351+.067*j,1.104,.407,.057,.02,.034,j===0?vermilion:milk,paint);
  f.block(-2.218,.995,.454,.167,.014,.018,nickel,steel);
  // A handled mug, pen pot, in-tray and brass date stamp.
  spun(f,-1.346,1.006,.659,[[0,.034],[.012,.041],[.094,.044],[.096,.041],[.08,.039]],0x155969,glaze,18);
  spun(f,-1.346,1.084,.659,[[0,.04],[0,0]],0x452316,glaze,16);
  f.pipe([[-1.383,1.087,.659],[-1.418,1.08,.659],[-1.419,1.039,.659],[-1.381,1.027,.659]],.007,0x155969,glaze,7);
  f.pin(-1.262,.346,.914,1.034,.041,navy);
  for(let i=0;i<5;i++)f.pipe([[-1.273+i*.004,.999,.35],[-1.305+i*.02,1.124+.021*Math.sin(i),.352+.022*Math.cos(i)]],
    .004,i%2?vermilion:ash,timber,1,6);
  f.block(-1.569,1.016,.683,.109,.018,.076,iron,steel);
  f.block(-1.569,1.028,.683,.092,.008,.061,0xa5231a,rubber);
  f.pin(-1.591,.689,1.032,1.051,.027,black,rubber);
  spun(f,-1.591,1.051,.689,[[0,.026],[.011,.016],[.037,.014],[.054,.026],[.069,.025],[.074,0]],oak,timber);
  for(let k=0;k<2;k++){
    const h=.943+.083*k;
    f.block(-2.873,h,.172,.451,.052,.413,navy,paint);
    f.block(-2.873,h+.038,.172,.386,.029,.362,milk,paint);
    f.block(-2.71,h+.054,.172,.02,.006,.337,0xaf3e22,paint);
    for(const s of sides)f.block(-2.873+.214*s,h+.028,.172,.016,.076,.393,iron,steel);
  }
  for(let i=0;i<3;i++)drink(f,-.798+i*.091,.914,.263,[2,5,0][i]);
}

export function nightOffice(f:Yard){
  // The public timetable is on the existing first gangway post. It
  // faces the service point even when the drawer itself is off to one side.
  if(!f.fine){
    f.block(.231,1.572,1.113,.952,.834,.079,iron,steel);
    f.panel(.231,1.572,1.162,.901,.792,.012,card(7),.823,navy);
    f.block(.231,2.013,1.114,.997,.058,.171,navy,paint);
    return;
  }
  for(const k of sides){
    f.block(.214,1.572+k*.27,1.061,.132,.068,.162,nickel,steel);
    f.block(.232+.422*k,1.572,1.169,.009,.759,.01,bronze,steel);
  }
  f.block(-1.832,2.497,1.079,3.132,.016,.011,bronze,steel);
  f.block(.227,1.979,1.177,.854,.009,.034,opal,lit);
  pass(f);till(f);
  // Stacks in labelled pigeonholes. Open slot reserved for the next run.
  for(let i=-3;i<=3;i++)for(let j=0;j<2;j++){
    if(j===1&&i===1)continue;
    const x=-1.808+i*.224;
    f.panel(x,1.263+j*.289,-.785,.129,.103,.006,card(6));
    f.block(x+.047,1.307+j*.289,-.781,.023,.015,.009,j?vermilion:blue,paint);
  }
  f.panel(-2.864,1.541,-.953,.563,.509,.041,card(8),.586,navy);
  f.panel(-.725,1.62,-.957,.411,.366,.043,card(7));
  for(let j=0;j<3;j++){
    const x=-2.975+j*.114;
    f.pipe([[x,1.186,-.979],[x,1.178,-.901],[x,1.219,-.882]],.009,bronze,steel,4);
    f.ring(x,1.153,-.913,.035,-.913,.029,nickel,steel,1,12);
    f.block(x,1.08,-.913,.048,.091,.01,j===2?vermilion:0x2f7171,paint);
  }
  // A sealed electric clock above the right-hand frame.
  f.disc(-.707,1.713,.982,.017,.027,iron,steel,12);
  f.block(-.707,1.777,.983,.005,.214,.004,vermilion,clockHand);
  for(let i=0;i<60;i++)if(i%5){
    const a=i*Math.PI/30;
    f.disc(-.707+.185*Math.sin(a),1.713+.185*Math.cos(a),.958,.003,.004,iron,steel,6);
  }
  f.panel(-.708,1.218,.921,.377,.17,.026,sticker(15),.543,navy);
  for(const x of [-3.237,-2.511,-1.07,-.414]){
    f.block(x,1.515,.914,.023,1.192,.028,nickel,steel);
    for(const y of [.979,2.083])f.disc(x,y,.941,.012,.021,iron,steel,8);
  }
  for(const k of sides){
    f.block(-1.83,.514+.338*k,.925,3.028,.033,.024,nickel,steel);
    f.block(-1.828+k*.942,.518,.922,.023,.646,.021,iron,steel);
    f.block(-1.829+k*.636,.784,1.026,.057,.282,.051,iron,steel);
    f.pipe([[-1.829+k*.636,.668,.935],[-1.829+k*.636,.878,1.13],[-1.829+k*.636,.916,1.13]],.022,nickel);
  }
  vent(f,-2.953,.514,.931,.369,.364,9,iron);
  f.panel(-1.818,.536,.934,.654,.492,.023,card(8),.611,navy);
  f.block(-1.832,.056,.912,3.024,.101,.085,iron,rubber);
  // The return has a utility door between the old louvres and window.
  f.set(-.956,0,-1.221,Math.PI,()=>{
    pressed(f,0,1.047,.041,.816,2.046,.101,navy,paint,.017);
    f.block(0,1.58,.052,.615,.587,.026,blue,glass);
    f.panel(0,1.476,.07,.257,.117,.01,sticker(13));
    f.pipe([[.298,1.123,.031],[.298,1.119,.104],[.298,.88,.104],[.298,.876,.031]],.014,nickel,steel,6);
    vent(f,0,.402,.054,.568,.287,8,iron);
  });
}
