import {Batch,Skin,type Site} from './model.ts'
import {aircon,awning,door,footing,lead,roof,steps,windowBay} from './carpentry.ts'
import {label,vending} from './fixtures.ts'
import {clippedPine,hedge} from './garden.ts'
import {house} from './houses.ts'
import {lines,service} from './lines.ts'
import {apron,boundary} from './yard.ts'
import {pickup} from './workyard.ts'
import {boxes,davit,skiff} from './slipway.ts'

const cold=0x36788a,enamel=0xb6bdb5,frame=0x3f585e,sea=0x285c75
const white=0xb8e6f3

function chiller(g:Site,w:number) {
  g.box(0,.829,0,w,1.592,1.476,[0x858d87,Skin.Steel])
  for(const side of [-1,1]) {
    g.box(0,.17,.773*side,w+.027,.157,.076,lead)
    g.box(0,1.604,.766*side,w+.187,.18,.138,lead)
    const f=g.move(0,0,.742*side,side>0?0:Math.PI)
    for(let i=0;i<3;i++)label(f,'fan',(i-1)*w*.329,.869,.014,1.224,1.224)
    g.pipe([side*w*.494,.481,0],[side*(w*.5+.478),.481,0],.099,lead)
    g.pipe([side*(w*.5+.416),.515,0],[side*(w*.5+.416),-.164,0],.103,lead)
  }
}

function icePlant(g:Site) {
  const w=13.643,d=9.347
  footing(g,w,d)
  g.box(0,2.934,0,w,5.868,d,[0xb5b6a6,Skin.Plaster],15)
  g.box(0,5.896,0,w+.407,.242,d+.371,0x737c77)
  g.box(0,6.092,0,w+.376,.174,d+.344,0x39646e)
  const f=g.move(0,0,d*.5)
  for(const side of [-1,1]){
    const gable=g.move(side*w*.5,0,0,side*Math.PI/2)
    gable.box(0,.66,.066,d+.108,1.307,.147,[0x325766,Skin.Steel],61)
    gable.box(0,4.176,.053,d+.163,.446,.139,cold)
    gable.box(0,4.539,.053,d+.211,.091,.112,0x79969a)
    for(let i=-1;i<=1;i++){
      windowBay(gable,i*2.726,2.397,2.558,1.315,i===0?.123:0,false,3)
      windowBay(gable,i*2.726,5.075,2.452,.786,0,false,3)
    }
    for(const x of [-4.453,4.453])gable.box(x,2.887,.118,.201,5.746,.194,0x9b9f94)
    gable.pipe([d*.433,-.439,.298],[d*.433,5.935,.298],.082,frame,7)
    if(side<0) {
      const plate=gable.move(1.986,0,.412)
      plate.box(0,3.654,0,2.538,2.548,.328,frame)
      label(plate,'ice',0,3.654,.18,2.429,2.436,.333)
      for(const x of [-.931,.931])plate.box(x,2.269,-.169,.106,4.744,.121,frame)
    }else chiller(gable.move(-.899,-.027,1.239),4.325)
    f.box(w*.49*side,2.932,.104,.222,5.942,.207,0x7c8d87)
  }
  f.box(0,4.326,.116,w,.447,.182,cold)
  for(let i=-2;i<=2;i++)windowBay(f,i*2.454,5.092,2.292,.779,i===1?.073:.016,false,3)
  for(const x of [-4.151,.149]){
    f.box(x,1.846,.097,3.978,3.739,.169,frame)
    f.panel(x,1.831,.191,3.772,3.503,[0x819492,Skin.Shutter])
    for(const side of [-1,1])f.box(x+side*1.773,.354,.297,.17,.727,.296,0x434846)
    f.lod(1).panel(x,.319,.198,3.624,.13,cold)
  }
  door(f,3.749,1.779,2.452,.169)
  steps(f.move(3.749,0,.147),1.999,2)
  windowBay(f,5.571,1.648,1.373,1.189,.316)
  f.box(-1.972,4.427,.217,5.286,1.407,.266,frame)
  label(f,'cold',-1.972,4.427,.373,5.143,1.268,.252)
  awning(f,w+.389,3.873,2.223,.334,cold)
  for(const x of [-6.221,2.361,6.451]) {
    f.box(x,1.727,1.907,.124,3.552,.126,frame)
    f.beam([x,2.808,1.909],[x,3.674,.446],.081,frame)
  }
  for(const x of [-4.116,1.177,4.637]){
    f.box(x,3.496,1.286,1.844,.097,.188,0x687c79)
    f.box(x,3.417,1.286,1.741,.063,.126,[white,Skin.Flat,3.186])
    f.light(x,3.346,1.278,white,6.299,5.274)
  }
  const top=g.move(0,6.165,0)
  chiller(top.move(-2.672,0,.862,.058),4.652)
  const tank=top.move(2.466,0,-1.072)
  tank.pipe([0,0,0],[0,2.781,0],1.288,[0x899592,Skin.Zinc],16,1.243,true)
  for(const y of [.149,1.255,2.674])tank.pipe([0,y,0],[0,y+.096,0],1.327,frame,16,1.316,true)
  tank.pipe([0,2.793,0],[0,3.277,0],.331,0x677670,9)
  tank.vapour(0,3.266,0,.752,1.064)
  const ladder=f.lod(1).move(5.859,0,.329)
  for(const side of [-1,1])ladder.box(.291*side,5.44,0,.052,2.928,.058,lead)
  for(let i=0;i<8;i++)ladder.box(0,4.188+i*.344,0,.592,.037,.029,lead)
  boxes(f.move(-5.546,-.111,1.183),3)
  boxes(f.move(-4.696,-.111,1.268),2,0x5072a1)
}

function sailLoft(g:Site) {
  const w=16.824,d=10.762
  roof(g,w,d,5.271,1.821,0,0x466476,true,0x7e8c88,.673)
  g.shade(w,d,1.691,.793)
  g.box(0,2.55,-d*.5,w,5.361,.194,[0x617271,Skin.Steel])
  for(const sign of [-1,1]){
    const end=g.move(w*.5*sign,0,0,sign*Math.PI/2)
    end.box(0,2.516,0,d,5.3,.173,[0x56767c,Skin.Steel])
    for(let i=-1;i<=1;i++)windowBay(end,i*3.094,3.271,2.756,1.336,i===1?.199:.044,false,4)
    end.box(0,1.128,.083,d+.043,2.411,.133,[0x665750,Skin.Boards])
    end.box(0,4.535,.068,d+.34,.277,.137,enamel)
    end.pipe([-4.912,-.362,.266],[-4.912,5.204,.266],.094,lead,6)
    if(sign>0){
      label(end,'fisheries',0,1.742,.171,5.623,1.231,.263)
      aircon(end,-3.261,.497)
    }
  }
  const f=g.move(0,0,d*.5)
  f.box(0,4.393,0,w+.217,1.433,.199,[0x677d81,Skin.Steel])
  f.box(0,3.707,.124,w+.29,.171,.181,frame)
  f.box(.741,4.452,.199,5.628,1.406,.198,enamel)
  label(f,'fisheries',.741,4.452,.327,5.483,1.319,.47)
  for(const x of [-8.369,-4.49,5.916,8.369]) {
    f.box(x,1.815,0,.268,4.164,.284,frame)
    f.box(x,.236,0,.392,.857,.419,0x827c70)
    f.box(x,4.981,-5.176,.206,.23,10.514,frame)
  }
  f.box(-6.451,1.832,0,3.92,3.763,.176,[0x657682,Skin.Shutter])
  f.box(7.139,1.832,0,2.443,3.763,.176,[0x756b54,Skin.Boards])
  door(f,7.133,1.559,2.516,.312)
  skiff(g.move(.687,0,1.819,.068),0x236582)
  for(const x of [-3.113,3.371]){
    f.box(x,3.423,-.681,2.222,.094,.137,[white,Skin.Flat,3.28])
    f.light(x,3.296,-.68,white,8.316,6.179)
    f.lod(1).box(x,4.196,-.667,.047,1.612,.043,lead)
  }
  boxes(f.move(-5.117,.015,1.296),3)
  boxes(f.move(-5.885,.015,1.306),2,0x9b713d)
}

function dryingYard(g:Site) {
  for(const s of [-1,1]){
    g.box(3.393*s,1.451,0,.121,3.388,.126,frame)
    g.box(3.394*s,.094,0,.367,.562,.375,lead)
  }
  g.shade(6.621,.318,.682,.461)
  g.box(0,3.091,0,7.054,.104,.103,lead)
  for(let j=0;j<12;j++){
    const x=(j-5.5)*.541,h=1.31+.364*Math.sin(3.78*j)
    g.panel(x,3.068-h/2,.009,.483,h,[j%3?0x476375:0x667b71,Skin.Cloth])
    g.lod(1).pipe([x,2.826,.119],[x,3.048,.126],.087,j%2?0xc68749:0xe1c964,7,.084,true)
  }
  boxes(g.move(1.525,0,.699),2,0xa8663b)
  boxes(g.move(2.336,0,.799),1,0x427685)
}

export function* breakwater():Generator<[string,Batch]> {
  let b=new Batch()
  house(b,-141,14.39,10.94,7.797,'bungalow',.086)
  apron(b,-149,-133.26)
  clippedPine(b.at(-126,-12.113),5.36,33)
  boundary(b,-127,-111.76,7.78,.862,true)
  house(b,-108,16.128,12.762,7.972,'plaster',-.119)
  apron(b,-109,-94.14)
  hedge(b.at(-88,-10.643),7.113,.982,13)
  house(b,-79,14.685,11.567,7.073,'joiner',.061)
  apron(b,-83.78,-70)
  yield ['Breakwater · net menders',b]

  b=new Batch()
  lines(b,[-58,-26,-7,12])
  service(-26,b.at(-30.629,-9.744,4.203))
  apron(b,-62.152,-15.362,22.397)
  dryingYard(b.at(-54.391,-13.931,-.054,.176))
  sailLoft(b.at(-38.733,-15.312,-.032))
  pickup(b.at(-24.471,-10.678,-.045,-.879),0x92a8a8)
  boxes(b.at(-26.923,-10.261,-.049),3)
  boxes(b.at(-27.736,-10.482,-.049),2,0xb5894b)
  boundary(b,-18.17,-8.581,7.431,.631)
  yield ['Breakwater · Namiura fishery',b]

  b=new Batch()
  lines(b,[12,47,72],true)
  service(12,b.at(13.086,-9.873,5.361))
  apron(b,7.618,56.29,20.63,0x757977)
  icePlant(b.at(19.668,-14.963,.098))
  vending(b,28,true)
  pickup(b.at(31.768,-11.411,-.044,.937),0xc3d2cf)
  boxes(b.at(30.228,-8.627,-.054),2)
  boxes(b.at(31.016,-8.521,-.047),1,0x985e3f)
  skiff(b.at(42.95,-11.617,-.038,.273),sea)
  davit(b.at(48.861,-13.244,-.043,-.261))
  boundary(b,39.331,52.228,8.166,.697,true)
  clippedPine(b.at(59,-11.871),5.394,210)
  yield ['Breakwater · Shiomi ice works',b]

  b=new Batch()
  house(b,69,14.343,10.826,7.863,'timber',.094,{pole:72})
  apron(b,63.388,77.431)
  boundary(b,80.336,90.912,7.66,.51)
  clippedPine(b.at(86,-14.365),6.278,39)
  house(b,102,15.181,12.566,8.362,'joiner',-.037)
  apron(b,92.143,119.247,18.76)
  dryingYard(b.at(113.682,-12.47,-.05,-.283))
  hedge(b.at(122.5,-9.547),7.348,1.351,11)
  yield ['Breakwater · ropewalk',b]
}
