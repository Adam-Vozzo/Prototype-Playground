import { Yard,sides,timber,steel,paint,walnut,oak,iron,ash,tar,stone,lit,opal,nickel,glass,rubber,milk,bronze } from '../waysides/joinery.ts';
import { spun,pressed } from '../waysides/fitout.ts';
import { counterTray } from '../waysides/ashtray.ts';
import { signs } from './panels.ts';

const shale=0x383f43,cedar=0x885239,ink=0x142129,reed=0xad7e53;
const paper=23,pottery=24;
const vessel=[0x426775,0x406052,0xa88b72,0x876039,0x402927,0xacb09c];

function kettle(f:Yard,x:number,z:number){
  f.slab(x,1.024,z,.354,.056,.327,.026,0x423736,timber);
  spun(f,x,1.052,z,[[0,.076],[.012,.104],[.047,.138],[.071,.143],[.119,.143],[.156,.125],[.187,.082],[.19,.074]],0x424142,steel,24);
  spun(f,x,1.052,z,[[.064,.143],[.071,.145],[.074,.143]],0x796a54,steel,24);
  for(const d of sides)f.disc(x+d*.096,1.209,z+.012,.015,.023,bronze);
  f.disc(x,1.162,z+.145,.016,.006,0x6c5942);
  f.disc(x,1.162,z+.146,.011,.002,0x393333);
  spun(f,x,1.24,z,[[0,.083],[.011,.078],[.032,.033],[.035,.013],[.054,.011],[.058,.023],[.072,0]],bronze);
  f.pipe([[x-.11,1.167,z],[x-.164,1.184,z],[x-.212,1.239,z],[x-.229,1.24,z]],.024,shale,steel,9);
  f.pipe([[x-.096,1.215,z],[x-.119,1.324,z],[x-.076,1.379,z],
    [x+.067,1.374,z],[x+.112,1.318,z],[x+.096,1.211,z]],.012,0x554436,steel,16);
  for(let j=-3;j<=3;j++)f.pipe([[x+.014*j,1.378,z-.012],[x+.014*j,1.378,z+.012]],.008,oak,timber,1,6);
  f.pin(x-.216,z,1.236,1.25,.016,ink);
}

function tea(f:Yard,x:number,y:number,z:number,c:number){
  spun(f,x,y,z,[[0,.029],[.009,.029],[.02,.041],[.085,.046],[.091,.044],[.091,.04],[.067,.039]],c,pottery,18);
  f.pin(x,z,y+.066,y+.074,.039,0x713c19,glass,12);
  for(const a of [.048,.056,.061])spun(f,x,y,z,[[a,.0444],[a+.003,.0448]],0xb1b8a6,pottery,18);
}

function lantern(f:Yard,x:number,z:number){
  f.pin(x,z,2.72,3.37,.012,tar);
  f.pin(x,z,1.87,2.74,.145,ink,steel,12);
  spun(f,x,1.87,z,[[.073,.127],[.101,.2],[.201,.238],[.658,.238],[.754,.2],[.791,.127]],0xff9458,paper,16);
  if(!f.fine)return;
  for(let j=0;j<18;j++){
    const y=1.99+j*.0365,r=j<2||j>15?j===0||j===17?.213:.227:.239;
    f.turn(x,y,z,[[0,r],[.005,r+.002]],0xb34821,paint,16);
  }
  f.pipe([[x-.116,2.72,z],[x,2.837,z],[x+.116,2.72,z]],.008,tar,steel,6,6);
}

function register(f:Yard){
  // First-generation till, with customer repeater, cash tray and the last
  // receipt still curled against its guide.
  f.set(1.327,.994,-.251,.169,()=>{
    for(const s of sides)for(const t of sides)f.pin(s*.157,t*.119,-.003,.024,.021,tar,rubber);
    pressed(f,0,.098,.174,.448,.16,.36,0x8d8b80,paint,.014);
    pressed(f,0,.092,.181,.402,.122,.018,0x29292b,rubber,.006);
    pressed(f,0,.092,.186,.389,.109,.012,0xbab9ad,paint,.004);
    pressed(f,0,.109,.194,.212,.035,.019,0x25242b,rubber);
    f.disc(.154,.079,.196,.016,.012,nickel);f.block(.154,.079,.197,.004,.021,.003,tar);
    pressed(f,0,.197,.151,.419,.053,.327,0xa5a295,paint);
    f.pitch(0,.268,-.001,-.126,()=>{
      pressed(f,0,0,.126,.407,.138,.263,0xd6d4bf,paint,.016);
      pressed(f,0,0,.136,.316,.092,.016,0x3b464d,rubber);
      f.panel(0,0,.137,.294,.071,.001,signs.till,.862,tar);
      for(let j=0;j<6;j++)f.block(-.175+.066*j,-.085,.119,.041,.009,.008,iron);
    });
    f.block(.11,.346,.008,.132,.022,.041,tar);
    f.pitch(.11,.373,.019,-.181,()=>f.panel(0,0,0,.091,.062,.002,signs.slip,0,milk));
    f.pitch(.11,.413,-.006,-.981,()=>f.panel(0,0,0,.091,.066,.002,signs.slip,0,milk));
  });
  f.set(.81,1.001,-.091,-.079,()=>{
    f.slab(0,0,0,.291,.017,.161,.018,0x162529,rubber);
    f.slab(0,.01,0,.286,.018,.156,.017,0x126651,paint);
    f.pitch(0,.02,0,-Math.PI/2,()=>f.panel(0,0,0,.258,.122,.006,signs.coins));
    for(const [x,z,r] of [[-.087,-.027,.012],[.094,.039,.011],[.084,.014,.01]])
      f.pin(x,z,.02,.024,r,x<0?bronze:nickel,steel,10);
  });
}

function kitchen(f:Yard){
  // The stove and shelves have depth behind the reveal. The steam urns,
  // tins, menu clips and two cups only arrive in the walking-distance batch.
  f.block(0,1.305,-2.641,6.28,2.891,.152,reed,timber);
  for(let i=-5;i<=5;i++)f.block(i*.53,1.305,-2.543,.037,2.891,.057,cedar,timber);
  f.block(.115,.898,-2.233,6.03,.084,.756,0x7d8d8e,steel);
  for(const x of [-1.716,-.62,1.29]){
    f.block(x,.473,-2.16,.986,.773,.686,0x596060,steel);
    f.block(x,.782,-1.806,.948,.064,.04,iron,rubber);
  }
  for(let i=0;i<10;i++)f.block(-2.147+i*.214,2.151,-1.541,.174,.012,.038,tar);
  for(const x of [.352,2.564])f.pin(x,-2.484,2.345,2.417,.016,nickel);
  f.block(1.455,2.384,-2.181,2.47,.042,.732,walnut,timber);
  f.block(1.451,2.344,-2.072,2.19,.038,.076,opal,lit);
  f.block(-1.14,2.213,-2.039,2.32,.472,.988,iron,steel);
  f.block(-1.14,1.992,-2.049,2.37,.091,1.01,nickel,steel);
  f.block(-1.14,1.939,-1.796,1.93,.037,.076,opal,lit);
  f.block(-.221,2.738,-2.10,.318,.772,.392,zincColor,steel);
  for(const y of [1.427,1.954]){
    f.block(1.465,y,-2.41,2.44,.072,.393,walnut,timber);
    f.block(1.465,y+.014,-2.21,2.462,.049,.022,ash,timber);
    if(f.fine)for(let j=0;j<12;j++){
      const x=.387+j*.194,h=.3-(j%5)*.022,c=vessel[(7*j+Math.round(y*2))%vessel.length];
      if((y<1.6&&j===5)||(y>1.6&&(j===3||j===11)))continue;
      const bottom=y+.036,zc=-2.359+.047*Math.sin(j*96.46);
      spun(f,x,bottom,zc,[[0,.077],[.009,.081],[h-.044,.081],[h-.036,.078]],c,paint,14);
      f.pin(x,zc,y+h-.006,y+h+.022,.086,bronze,steel,14);
      if(j%5!==3)f.set(x,(y+h*.56),zc,.364*Math.cos(x*4.),()=>{
        f.panel(0,0,.084,.058,.112,.012,signs.tin,0,milk);
      });
    }
  }
  for(const x of [-1.716,-.62]){
    f.pin(x,-2.169,.94,1.018,.241,tar);
    spun(f,x,1.018,-2.169,[[0,.188],[.016,.21],[.314,.21],[.321,.209],[.327,.21],[.37,.21],[.373,.205]],zincColor,steel,24);
    f.turn(x,1.084,-2.169,[[0,.211],[.017,.212]],nickel,steel,24);
    pressed(f,x,1.206,-1.948,.105,.104,.024,iron,rubber);
    f.disc(x-.017,1.216,-1.941,.028,.008,tar);
    f.disc(x+.025,1.218,-1.936,.006,.012,0xff7962,lit);
    f.turn(x,1.38,-2.169,[[0,.219],[.024,.214],[.06,.063],[.09,.029],[.108,.061],[.139,0]],iron,steel);
    for(const side of sides)f.block(x+.237*side,1.284,-2.169,.083,.045,.058,tar,rubber);
  }
  f.panel(.393,1.255,-.183,.505,.112,.029,signs.notice,.191,walnut);
  for(const x of [.191,.585]){
    f.pin(x,-.206,.992,1.224,.006,bronze);
    f.pin(x,-.206,.991,1.003,.032,bronze);
  }
  if(!f.fine)return;
  f.set(-1.78,.9915,-.069,.19,()=>counterTray(f));
  kettle(f,-.516,-.213);
  f.slab(-.044,1.008,-.147,.35,.026,.221,.018,0x431412,timber);
  tea(f,-.123,1.021,-.141,0xe8dbb9);tea(f,.03,1.021,-.135,0x427378);
  register(f);
  f.pitch(1.976,1.114,-.182,-.328,()=>{
    f.panel(0,0,.007,.482,.208,.014,signs.icer,0,walnut);
    f.block(0,-.006,-.046,.376,.231,.081,cedar,timber);
  });
  for(let j=0;j<3;j++){
    const x=-1.084-j*.134;
    spun(f,x,.991,-.261,[[0,.051],[.004,.054],[.099,.054],[.106,.05],[.106,.045],[.036,.045]],0x9a693f,timber,16);
    for(const a of [1.002,1.077])f.turn(x,a,-.261,[[0,.055],[.006,.055]],bronze,steel,16);
    for(let i=0;i<9;i++){
      const dx=.023*Math.cos(i*.7),dz=-.26+.021*Math.sin(i*.7);
      f.pipe([[x+dx,1.069,dz],[x+dx*1.42,1.246+(i%3)*.012,dz]],.004,ash,timber,1,4);
    }
  }
}

const zincColor=0x9fa9a8;
function roof(f:Yard){
  // Slight kicks at the hips, a copper drip flashing and tied ridge cap.
  f.block(0,3.35,-1.38,13.332,.19,4.446,cedar,timber);
  for(const x of [-5.94,-4,-2,0,2,4,5.94]){
    f.block(x,3.24,-1.28,.132,.207,4.87,walnut,timber);
    f.block(x,3.239,1.138,.155,.176,.032,0xb9a27b,timber);
  }
  for(const side of sides){
    const front=side===1;
    f.pitch(0,3.996,-1.483+side*1.407,side*.343,()=>{
      f.block(0,0,0,13.671,.185,3.075,shale,steel);
      f.block(0,-.107,side*1.432,13.863,.231,.186,0x553826,timber);
      f.block(0,-.027,side*1.55,13.91,.126,.061,0x586767,steel);
      if(f.fine)for(let i=-20;i<=20;i++){
        const x=i*.34;
        f.block(x,.1,0,.019,.062,3.052,0x667574,steel);
        if(front)f.block(x,-.139,1.511,.054,.072,.033,bronze,steel);
      }
    });
    f.block(side*6.204,3.88,-1.43,.135,1.132,.116,walnut,timber);
    for(const k of sides)f.quad([6.21*side,3.413,-1.483],[6.21*side,4.476,-1.483],
      [6.21*side,3.501,-1.483+2.735*k],[6.21*side,3.413,-1.483+2.735*k],walnut,timber);
  }
  f.block(0,4.544,-1.483,13.84,.174,.299,0x536361,steel);
  f.pipe([[-6.97,3.263,1.404],[6.97,3.263,1.404]],.071,0x716753,steel);
  for(const x of [-6.39,6.39])f.pipe([[x,3.247,1.399],[x,2.75,-.069],[x,.088,-.069]],.053,zincColor,steel);
}

export function teaRoom(f:Yard){
  let litEnd=0;
  f.set(0,0,-19.69,0,()=>{
    f.slab(0,-.158,-1.358,13.11,.44,2.956,.18,0x837970,stone);
    f.block(0,1.68,-2.85,12.83,3.74,.28,walnut,timber);
    f.block(0,.414,-.64,12.48,.94,.96,walnut,timber);
    f.block(0,.938,-.49,12.56,.107,1.127,ash,timber);
    f.block(0,.821,-.1,12.53,.117,.12,cedar,timber);
    f.block(0,.193,-.1,12.53,.198,.145,0x56433a,stone);
    for(let i=-19;i<=19;i++)f.block(i*.314,.502,-.101,.286,.564,.093,i%3===0?cedar:0x784f31,timber);
    for(const side of sides){
      const x=side*6.24;
      f.block(x,1.68,-1.4,.25,3.74,2.8,walnut,timber);
      f.block(x*.692,1.83,-.481,3.66,1.84,.087,side===1?0xd17534:0x925738,paper);
      for(const y of [1,1.827,2.655])f.block(x*.703,y,-.219,3.699,.071,.131,reed,timber);
      for(let j=0;j<=6;j++)f.block((2.602+j*.59)*side,1.831,-.293,.048,1.679,.228,walnut,timber);
      if(f.fine)for(let j=1;j<10;j++)f.block(x*.699,.983+j*.151,-.327,3.46,.021,.06,cedar,timber);
      for(const p of [6.176,4.508,2.496]){
        f.block(side*p,1.598,.02,.162,3.27,.179,walnut,timber);
        f.block(side*p,.197,.018,.198,.29,.212,ink,steel);
        f.block(side*p,3.071,.13,.27,.274,.589,reed,timber);
        f.pipe([[side*p,2.666,.07],[side*p,3.132,.789]],.064,walnut,timber,1,4);
      }
      for(let i=0;i<(f.fine?23:4);i++){
        const d=f.fine?.123:.693;
        f.block(x+side*.135,1.695,-.147-d*i,.047,3.24,d*.94,i%5?cedar:walnut,timber);
      }
      lantern(f,side*5.337,.241);
    }
    f.block(0,2.919,-.112,12.52,.598,.309,cedar,timber);
    f.block(0,2.641,.026,12.54,.099,.211,walnut,timber);
    f.panel(0,2.958,.111,4.074,.609,.067,signs.house,.957);
    f.panel(3.445,1.837,-.038,.914,1.026,.068,signs.specials,.643,walnut);
    f.panel(-3.395,1.869,-.048,.784,.688,.056,signs.card,.577,walnut);
    f.panel(-2.496,1.574,.128,.392,.194,.042,signs.open,.946,iron);
    f.panel(1.458,2.512,-2.082,1.342,.224,.065,signs.window,.584);
    roof(f);
    // Recess the strip behind the split noren. The sign remains legible
    // from the counter and across the turning area.
    f.block(0,2.423,-.258,2.507,.098,.189,shale,steel);
    f.block(0,2.366,-.23,2.417,.029,.122,opal,lit);
    for(const x of [-1.058,1.058])f.pin(x,-.258,2.43,2.947,.014,tar);
    kitchen(f);
    // The curtains hang outside the light over the counter, so their
    // hems never occlude that lamp's path onto the work surface.
    litEnd=f.indices.length;
    // Individual cuffs wrap the hanging rod. Shorter curtains over the till
    // leave a clear view of the stove and register down the service hatch.
    f.pipe([[-2.569,2.593,.241],[2.569,2.593,.241]],.024,oak,timber);
    for(let i=-4;i<=4;i++){
      const x=i*.532,height=Math.abs(i)<3?.446:.762;
      f.set(x,2.563,.259,.019*Math.cos(i*1.86),()=>{
        f.panel(0,-height*.5,0,.514,height,.012,height<.5?signs.short:signs.cloth,0,0x650714);
        for(const a of [-.201,.201])f.block(a,.008,-.009,.057,.111,.028,0x9a251c,paint);
      });
    }
  });
  return litEnd;
}
