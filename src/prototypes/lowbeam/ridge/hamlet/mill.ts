import {Skin,type Batch,type Site,type Paint} from './model.ts'
import {awning,door,footing,lead,post,roof,soot,windowBay} from './carpentry.ts'
import {label,yardLamp} from './fixtures.ts'
import {bed,treeWell} from './garden.ts'
import {apron,boundary} from './yard.ts'
import {lift,logs,lumber,pickup} from './workyard.ts'

const rust=0x864737,frame=0x744733,galv=0x929995,iron=0x454645
const tin:Paint=[0x874e3f,Skin.Steel]
const lamp:Paint=[0xffd996,Skin.Flat,3.5]

function dustCollector(g:Site) {
  g.shade(3.06,3.11,1.696,.758)
  // A pressure line from inside the mill enters tangentially into the
  // cylindrical head. The lower cone empties into a bin on a steel frame.
  g.box(0,-.159,0,3.078,.529,3.149,[0x81796f,Skin.Stone],31)
  for(const i of [-1,1])for(const j of [-1,1]){
    g.box(i*1.011,3.231,j*1.016,.147,6.39,.147,rust,15)
    g.box(i*1.011,.234,j*1.016,.348,.306,.346,iron,31)
  }
  g.box(0,6.203,0,2.344,.158,2.341,iron)
  g.pipe([0,2.068,0],[0,2.967,0],.264,lead,10)
  g.pipe([0,2.905,0],[0,6.382,0],.343,galv,14,1.015)
  g.pipe([0,6.331,0],[0,8.645,0],1.016,[0xb4bbb4,Skin.Zinc],14)
  g.pipe([0,8.632,0],[0,8.847,0],1.016,galv,14,.448,true)
  for(const y of [6.351,7.224,8.626])g.pipe([0,y,0],[0,y+.074,0],1.066,lead,14,1.066,true)
  g.pipe([0,8.761,0],[0,9.436,0],.37,galv,10,.39)
  g.pipe([0,9.546,0],[0,9.746,0],.631,lead,12,.049,true)
  for(const k of [-1,1]){
    g.box(k*.335,9.433,0,.033,.449,.051,iron)
    const f=g.move(0,0,1.041*k,k<0?Math.PI:0)
    f.box(0,4.652,0,2.096,.108,.099,frame)
    f.beam([-.986,4.629,0],[.986,2.203,0],.084,frame)
    f.beam([-.986,2.203,0],[.986,4.629,0],.084,frame)
  }
  g.box(0,1.194,0,1.789,2.163,1.787,[0x696963,Skin.Steel],31)
  g.box(0,2.193,0,1.94,.12,1.958,lead)
  const f=g.lod(1)
  f.pipe([-.48,8.087,-.759],[.48,8.087,-.759],.266,lead,8)
  g.pipe([.496,8.094,-.757],[12.357,6.703,-.757],.236,0xabb0a9,10)
  g.pipe([12.282,6.765,-.757],[12.282,5.396,-.757],.254,galv,10)
  for(let i=1;i<6;i++) {
    const x=i*2.191
    f.pipe([x,8.152-x*.117,-.757],[x+.076,8.143-x*.117,-.757],.277,lead,9)
  }
  for(let i=0;i<11;i++)f.box(-1.128,.651+i*.49,.216,.042,.053,.58,galv)
  for(const z of [-.079,.511])f.box(-1.116,2.925,z,.063,5.961,.053,galv)
  f.box(-1.062,5.885,.227,.206,.081,.656,galv)
}

function millHouse(g:Site) {
  const w=20.4,d=10.2
  footing(g,w,d)
  // Three open work bays and a narrow enclosed foreman's room. The beam
  // over the doors carries a travelling hoist on a steel runner.
  g.box(0,2.746,-d*.5,w,5.506,.166,[0x614a3b,Skin.Boards,0,.55],31)
  g.box(0,5.151,0,w,.223,.227,soot)
  roof(g,w,d,5.601,1.674,0,0x784639,true,0xb4967b,.873)
  for(const sign of [-1,1]){
    const e=g.move(w*.5*sign,0,0,sign*Math.PI/2)
    e.box(0,2.721,0,d,5.437,.143,tin,31)
    e.box(0,1.107,.112,d,2.226,.172,[0x674833,Skin.Boards],31)
    for(const j of [-1,0,1])windowBay(e,j*2.872,3.255,2.749,1.524,j===sign?.187:.094,false,3)
    e.box(0,4.226,.175,d+.477,.208,.234,frame)
    e.box(0,.237,.169,d+.217,.431,.131,[0x7a7769,Skin.Stone],31)
    for(let i=0;i<5;i++)e.box((i-2)*2.546,2.767,.202,.188,5.506,.156,frame,13)
    awning(e,d+.561,5.276,1.289,.312,0x686865)
    if(sign<0) {
      e.box(0,4.757,.28,4.256,1.048,.159,iron)
      label(e,'timber',0,4.757,.396,4.127,.955,.348)
    }
    else {
      e.box(0,1.111,.338,2.657,1.942,.393,0x697671)
      for(const x of [-.62,.62])label(e.lod(1),'fan',x,1.391,.551,1.126,1.126)
    }
  }
  // Raised clerestory glows above the rusty zinc sheets.
  const high=g.move(0,6.766,0)
  high.box(0,.692,0,13.32,1.384,2.592,tin,15)
  for(const sign of [-1,1]){
    const side=high.move(0,0,sign*1.296,sign>0?0:Math.PI)
    for(let i=-2;i<=2;i++)windowBay(side,i*2.599,.934,2.482,.776,i===-1?.123:.336,false,4)
  }
  roof(high,13.32,2.592,1.448,.631,0,0x576266,true,0x977864,.398)
  const f=g.move(0,0,d*.5)
  for(let i=0;i<=4;i++){
    const x=(i-2)*5.032
    f.box(x,2.711,0,.259,5.496,.241,frame,15)
    f.box(x,.334,0,.399,.691,.387,0x777367,31)
    f.box(x,4.846,-d*.495,.184,.222,d,post)
    for(const s of [-1,1])if(i+s>=0&&i+s<=4){
      f.beam([x,3.396,.016],[x+1.184*s,4.398,.016],.158,frame,.163)
    }
    if(i%2===0){
      f.box(x,4.716,-3,1.847,.135,.296,lead)
      f.box(x,4.644,-3,1.77,.057,.197,lamp)
      f.light(x,4.56,-3,0xffdda3,8,7.63)
    }
  }
  f.box(0,4.436,.037,w+.214,.231,.326,frame)
  f.box(0,5.37,.057,w+.319,.148,.248,frame)
  f.box(0,4.881,-.035,w,.872,.136,[0x664434,Skin.Boards])
  for(let i=0;i<24;i++){
    const x=(i-12)*.847
    f.lod(1).beam([x,i%2?5.268:4.51,.097],[x+.847,i%2?4.51:5.268,.097],.109,0x9f6647,.116)
  }
  f.box(0,4.729,.194,6.116,1.366,.249,0x433c33)
  label(f,'timber',0,4.73,.334,5.958,1.246,.341)
  for(const x of [-2.461,2.461]){
    f.box(x,5.349,.616,.106,.103,.66,iron)
    f.box(x,5.296,.736,.763,.117,.284,0x5d5e52)
    f.box(x,5.221,.727,.638,.046,.217,lamp)
    f.light(x,5.196,.679,0xffd493,1.72,3.296)
  }
  const office=f.move(7.589,0,0)
  office.box(0,2.223,-.04,4.865,4.447,.219,[0x847364,Skin.Siding],15)
  windowBay(office,-.843,1.914,2.512,1.554,.56,false,3)
  door(office,1.447,1.312,2.324,.294)
  awning(office,5.285,3.081,1.37,.394)
  office.light(-.566,2.3,.424,0xffc17b,2.788,5.033)
  const hoist=g.move(-1.296,0,2.145)
  hoist.box(0,4.129,0,15.982,.216,.163,lead)
  hoist.box(0,4.016,0,16.11,.071,.344,0x686a68)
  hoist.box(-1.79,3.887,0,.633,.453,.517,0xc7802c)
  hoist.pipe([-1.79,3.682,0],[-1.79,2.615,0],.027,iron,5)
  hoist.lod(1).pipe([-1.79,2.635,0],[-1.79,2.381,0],.081,0xc48636,6,.15,true)
  for(const x of [-6.527,0,6.527])hoist.box(x,4.582,0,.091,1.021,.11,lead,15)
  // Roller bed, guide and apron of an old vertical resaw.
  const saw=g.move(1.272,0,.616)
  saw.box(0,.437,0,2.091,.824,1.269,0x34625b)
  saw.box(-.635,1.801,-.851,.61,3.412,.738,0x437469)
  saw.box(.092,3.284,-.511,2.017,.591,.983,0x6b8d80)
  saw.box(.414,1.827,-.251,.083,2.294,.214,steel)
  saw.box(0,.917,0,6.778,.136,1.446,iron)
  for(const x of [-3.053,3.053])saw.box(x,.383,0,.136,.944,1.101,lead)
  for(let i=-7;i<=7;i++)saw.lod(1).pipe([i*.427,.986,-.706],[i*.427,.986,.706],.073,galv,6,.073,true)
  saw.box(.28,1.221,.318,5.654,.298,.368,0xb98958)
  lumber(g.move(-7.586,0,2.81),4.292,3,1.273,15)
  lumber(g.move(-6.516,0,-2.13),5.821,4,1.972,3)
  logs(g.move(-3.176,.01,3.342,-.101),5,3.328,3,5)
}

const steel=0x969e9d
function racks(g:Site) {
  g.shade(13.06,5.81,1.7,.71)
  roof(g,13.06,5.93,3.859,.968,0,0x506567,true,0x7e715a,.476)
  g.box(0,1.883,-2.91,13.049,3.824,.124,[0x6a5543,Skin.Boards],15)
  for(const x of [-6.478,-2.153,2.153,6.478]){
    g.box(x,1.893,2.885,.157,3.873,.174,post,15)
    g.box(x,3.506,0,.151,.217,6.45,post)
    g.beam([x,2.883,2.889],[x,3.54,1.784],.114,post)
  }
  g.box(0,3.481,2.899,13.242,.244,.198,frame)
  for(const i of [-1,0,1])lumber(g.move(i*4.262,0,1.307),3.974,i===-1?3:4,1.917,i+11)
}

export function mill(b:Batch) {
  apron(b,698.66,767.11,22.71,0x7f756a)
  boundary(b,697.2,710.831,7.618,.729,true)
  treeWell(b.at(701,-15.32),5.273,37)
  bed(b.at(702.434,-9.023),1.241,1.189,0x697545)
  logs(b.at(708,-10.991,-.021,.27),9,4.135,4,138)
  racks(b.at(714,-17.899,.033,.027))
  logs(b.at(716,-11.021,-.017,-.237),8,4.809,3,7)
  pickup(b.at(721.3,-9.948,-.048,-1.286),0xd4d4bc)
  lift(b.at(728.721,-10.414,-.048,-1.904))
  const house=b.at(745,-15.95,.075)
  millHouse(house)
  dustCollector(house.move(-12.989,0,2.619))
  logs(b.at(737,-9.326,-.037,1.867),4,4.091,2,37)
  yardLamp(b,748,0xffcc84)
  lumber(b.at(759,-12.582,-.047,-.796),4.828,4,1.621,761)
  lumber(b.at(763.676,-10.382,-.047,-.126),4.664,2,1.623,13)
  boundary(b,759.763,767.112,7.237,.861,true)
}
