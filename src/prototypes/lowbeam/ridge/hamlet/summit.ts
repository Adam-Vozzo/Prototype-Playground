import {Batch,Skin,type Site,type Paint} from './model.ts'
import {awning,blade,door,footing,lead,post,roof,soot,steps,windowBay} from './carpentry.ts'
import {label,lantern,vending} from './fixtures.ts'
import {bed,clippedPine,hedge,pots,treeWell} from './garden.ts'
import {relay,relayHut} from './relay.ts'
import {apron,boundary} from './yard.ts'
import {lines,service} from './lines.ts'

function thatch(g:Site) {
  const straw:Paint=[0x876952,Skin.Straw]
  // Compressed skirt under the eaves, bowed hips and a capped ridge.
  for(const side of [-1,1]){
    const face=g.move(0,0,0,side<0?Math.PI:0)
    const end=g.move(0,0,0,side*Math.PI/2)
    face.quad([-8.347,3.674,5.562],[8.347,3.674,5.562],[5.942,5.443,3.104],[-5.942,5.443,3.104],straw,
      [-8.347,0,8.347,0,5.942,3.106,-5.942,3.106])
    face.quad([-5.942,5.443,3.104],[5.942,5.443,3.104],[3.564,7.983,0],[-3.564,7.983,0],straw,
      [-5.942,3.106,5.942,3.106,3.564,7.23,-3.564,7.23])
    end.quad([-5.562,3.674,8.347],[5.562,3.674,8.347],[3.104,5.443,5.942],[-3.104,5.443,5.942],straw,
      [-5.562,0,5.562,0,3.104,3.106,-3.104,3.106])
    end.tri([-3.104,5.443,5.942],[3.104,5.443,5.942],[0,7.983,3.564],straw,
      [-3.104,3.106,3.104,3.106,0,7.23])
    for(let j=0;j<22;j++){
      face.lod(1).box((j-10.5)*.741,3.123,4.897,.133,.178,1.329,0x4d392c)
    }
    for(let j=0;j<14;j++){
      end.lod(1).box((j-6.5)*.779,3.127,7.64,.143,.177,1.284,0x4d392c)
    }
    face.pipe([3.557,7.911,0],[3.762,7.911,0],.248,0x735842,8,.251,true)
  }
  g.box(0,3.416,0,16.701,.517,11.133,[0x5e4433,Skin.Straw],47)
  g.box(0,3.19,0,16.584,.176,11.045,[0x422f24,Skin.Boards],47)
  g.pipe([-3.749,7.921,0],[3.746,7.921,0],.331,0x514943,10,.331,true)
  for(let j=-3;j<=3;j++)g.lod(1).box(j*1.025,7.893,0,.098,.457,.732,soot)
}

function bench(g:Site,width:number) {
  g.box(0,.411,0,width,.094,.564,0x9a4b35)
  for(const sign of [-1,1]){
    g.box(sign*width*.376,.19,0,.196,.401,.472,post)
    g.lod(1).box(sign*width*.376,.092,0,.327,.145,.613,soot)
  }
  g.shade(width,.52,.422,.636)
}

function teaRoom(g:Site) {
  const w=13.711,d=8.391
  footing(g,w,d)
  g.box(0,1.61,0,w,3.147,d,[0xd2cbb0,Skin.Plaster],15)
  g.box(0,.44,0,w+.112,.863,d+.146,[0x574332,Skin.Boards],15)
  thatch(g)
  const f=g.move(0,0,d*.5)
  f.box(0,-.269,.749,w+.841,.571,1.777,[0x72614e,Skin.Siding],31)
  f.move(0,0,.781).shade(w+.88,2.047,1.408)
  for(const sign of [-1,1]){
    const q=g.move(w*.5*sign,0,0,sign*Math.PI/2)
    for(let i=-1;i<=1;i++){
      windowBay(q,i*2.558,1.72,2.234,1.709,i===0?.43:.23,true,3)
    }
    for(let j=0;j<4;j++)q.box((j-1.5)*2.639,1.6,.089,.159,3.208,.171,post)
    q.box(0,2.899,.104,d+.541,.186,.21,soot)
    q.box(0,.74,.129,d+.197,.143,.194,post)
    q.box(0,2.775,.251,4.147,.991,.19,soot)
    label(q,'cafe',0,2.777,.363,4.018,.904,.341)
    f.box(w*.501*sign,1.61,.152,.193,3.213,.206,post)
    f.box(w*.432*sign,1.61,1.14,.152,3.213,.179,post)
    f.box(1.933*sign,1.61,1.14,.152,3.213,.179,post)
    windowBay(f,sign*4.129,1.744,3.535,1.696,sign>0?.38:.211,true,4)
    f.pipe([sign*2.351,2.596,1.157],[sign*2.351,3.171,1.157],.021,soot,6)
    lantern(f,sign*2.351,2.198,1.157,.772,true)
    bench(f.move(sign*4.712,.049,.792),2.733)
  }
  f.box(0,2.824,.128,w+.379,.212,.247,post)
  door(f,0,3.067,2.472,.473)
  f.box(0,2.523,1.197,4.093,.102,.101,post)
  for(let i=0;i<5;i++){
    f.panel((i-2)*.708,2.063,1.204,.674,.897,[i%2?0x354f4a:0x294740,Skin.Cloth])
  }
  f.light(0,2.014,.638,0xffba70,3.46,4.97)
  steps(f.move(0,.035,1.688),3.918,3,.159,.37)
  blade(f.move(w*.432,2.571,2.212),'tea',2.59,.52,1.096)
  pots(f.move(-3.456,.042,1.265),3)
  const chimney=g.move(-4.816,0,-1.598)
  chimney.pipe([0,3.561,0],[0,7.866,0],.284,lead,9,.27)
  chimney.pipe([0,7.799,0],[0,7.963,0],.363,soot,9,.361,true)
  chimney.vapour(0,7.931,0,1.12,1.46)
  // A kettle and three cups are only submitted close to the porch.
  const close=f.lod(2).move(4.144,.501,.849)
  close.pipe([0,0,0],[0,.21,0],.157,0x383638,9,.133,true)
  close.pipe([0,.211,0],[0,.236,0],.139,0x6f6247,9,.115,true)
  close.pipe([-.11,.083,0],[-.213,.212,0],.044,soot,6,.021)
  for(let i=0;i<3;i++)close.pipe([.339+i*.185,0,.074],[.339+i*.185,.091,.074],.048,0xc4bca0,7,.059,true)
}

function viewer(g:Site) {
  g.pipe([0,0,0],[0,.119,0],.269,lead,9,.252,true)
  g.pipe([0,.116,0],[0,1.281,0],.091,0x65828c,8,.073)
  g.box(0,1.198,0,.264,.307,.291,0x5f756f)
  for(const k of [-1,1]){
    g.box(.143*k,1.307,0,.057,.313,.084,lead)
    g.pipe([.071*k,1.438,-.197],[.071*k,1.469,.281],.068,0x7a9197,8,.119,true)
    g.pipe([.071*k,1.469,.274],[.071*k,1.471,.312],.095,0x222f35,8,.095,true)
    g.pipe([.053*k,1.439,-.251],[.053*k,1.439,-.184],.047,soot,7)
  }
}

function terrace(g:Site) {
  g.shade(16.278,6.243,1.263,.701)
  g.box(0,.126,0,16.179,1.116,6.333,[0x888273,Skin.Stone],31)
  g.box(0,.684,0,16.447,.129,6.557,[0x826047,Skin.Siding],31)
  steps(g.move(0,.769,3.286),3.523,5)
  for(const sign of [-1,1]){
    const a=g.move(sign*5.007,.739,3.103)
    for(let i=0;i<=6;i++)a.box((i-3)*1.006,.473,0,.108,.967,.112,post)
    for(let i=0;i<3;i++)a.box(0,.274+i*.321,0,6.177,.084,.109,post)
    bench(g.move(sign*5.64,.744,-.561),3.24)
    viewer(g.move(sign*3.806,.749,2.146,sign*.282))
    g.box(sign*7.617,2.161,-2.483,.195,2.852,.197,post)
    g.box(sign*7.617,2.161,.737,.195,2.852,.197,post)
    g.box(sign*2.643,2.161,-2.483,.195,2.852,.197,post)
    g.box(sign*2.643,2.161,.737,.195,2.852,.197,post)
  }
  roof(g.move(0,0,-.79),15.723,3.757,3.641,1.391,2.817,0x5a746e,true)
  g.box(0,1.103,-2.446,15.488,.622,.151,[0x735440,Skin.Siding])
}

function lookout(g:Site) {
  g.shade(8.619,6.538,1.173)
  g.box(0,.291,0,8.472,1.063,6.668,[0x8b8370,Skin.Stone],31)
  steps(g.move(0,.81,3.356),3.014,6,.144,.352)
  const f=g.move(0,.824,1.17)
  viewer(f.move(-2.844,0,1.217,-.393))
  viewer(f.move(2.683,0,1.383,.39))
  bench(f.move(0,0,-2.613),3.79)
  for(const side of [-1,1]){
    const q=f.move(side*3.993,0,-1.031,Math.PI*.5*side)
    for(let i=-2;i<=2;i++)q.box(i*1.447,.461,0,.081,.934,.086,lead)
    q.box(0,.918,0,5.94,.094,.088,lead)
    q.box(0,.38,0,5.967,.047,.047,lead)
  }
}

export function* summitSites():Generator<[string,Batch]> {
  let b=new Batch()
  lines(b,[5781,5808,5834,5859])
  boundary(b,5784.71,5804.628,8.813,.511)
  clippedPine(b.at(5798,-13.414),6.125,63)
  apron(b,5810.561,5837.391,18.321)
  lookout(b.at(5824,-13.62))
  boundary(b,5842.76,5858.133,9.633,.911,true)
  hedge(b.at(5850,-11.634),6.33,.921,5)
  yield ['Sunrise Point · bay overlook',b]

  b=new Batch()
  lines(b,[5859,5883,5908])
  service(5883,b.at(5881.115,-11.053,3.635))
  apron(b,5868.616,5908.244,22.63)
  const mast=b.at(5892,-15.931,-.038,.225)
  relayHut(b.at(5877,-14.583,.267),mast)
  relay(mast)
  boundary(b,5884.531,5904.137,8.361,1.099,true)
  yield ['Sunrise Point · the relay',b]

  b=new Batch()
  lines(b,[5908,5930],true)
  service(5930,b.at(5932.073,-9.123,2.944))
  apron(b,5915,5967.363,21.529,0x80796f)
  treeWell(b.at(5920,-12.11),5.488,63)
  vending(b,5932)
  teaRoom(b.at(5938,-14.988,.371))
  bed(b.at(5928,-9.647),1.262,1.451,0x6f7844)
  bed(b.at(5948,-10.356),1.716,1.539,0x697440)
  const stop=b.at(5956.71,-12.669)
  awning(stop.move(0,0,-1.499),6.411,3.229,3.388,.719,0x535e59)
  for(const s of [-1,1]){
    stop.box(s*2.862,1.473,-1.443,.119,3.382,.137,lead)
    stop.box(s*2.862,1.194,1.567,.119,2.774,.136,lead)
  }
  stop.box(0,1.281,-1.223,5.641,2.861,.117,[0x706051,Skin.Boards])
  bench(stop.move(0,-.034,-.504),4.656)
  boundary(b,5969.64,5980.181,8.113,.648)
  yield ['Sunrise Point · thatched tea room',b]

  b=new Batch()
  boundary(b,6035.845,6052.166,8.184,.811,true)
  apron(b,6057.71,6090.174,19.738)
  terrace(b.at(6074,-14.711))
  clippedPine(b.at(6094,-13.459),6.715,33)
  boundary(b,6098,6123,8.148,.651)
  yield ['Sunrise Point · last light shelter',b]
}
