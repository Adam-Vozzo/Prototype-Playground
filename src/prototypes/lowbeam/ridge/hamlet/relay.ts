import {Skin,type Site,type V} from './model.ts'
import {aircon,door,footing,lead,steps} from './carpentry.ts'

const red=0xb74b33,bone=0xe2e0ca,rail=0x667271,steel=0x555e5c

function dish(g:Site,r:number) {
  const p=r*.312
  g.pipe([0,0,-.26],[0,0,.081],r*.218,steel,10,r*.45,true)
  g.pipe([0,0,.047],[0,0,p],r*.316,0x9ba29d,14,r)
  g.pipe([0,0,p],[0,0,p+.076],r,0xd8d9ca,14,r*.996,true)
  g.pipe([0,0,p+.072],[0,0,p+.084],r*.914,0xb5c0bd,14,r*.91,true)
  for(let i=0;i<3;i++){
    const t=i*Math.PI*2/3
    g.lod(1).beam([Math.cos(t)*r*.883,Math.sin(t)*r*.883,p+.091],[0,0,r*.961],.036,rail)
  }
  g.pipe([0,0,r*.89],[0,0,r*1.069],r*.101,steel,7,r*.09,true)
}

function landing(g:Site,w:number) {
  g.box(0,0,0,w,.162,w,[0x6b7471,Skin.Steel])
  for(let i=0;i<4;i++){
    const q=g.move(0,0,0,i*Math.PI/2).move(0,0,w*.5)
    q.box(0,.867,0,w+.031,.066,.056,rail)
    q.box(-w*.5,.463,0,.068,.923,.061,rail)
    q.lod(1).box(0,.48,0,w,.044,.044,rail)
    q.lod(1).box(0,.427,0,.053,.869,.047,rail)
    q.beam([w*.398,-.061,0],[w*.32,-.679,-.525],.064,rail)
  }
}

export function relay(g:Site) {
  g.shade(5.239,5.217,1.643,.573)
  g.box(0,.092,0,6.731,.578,6.751,[0x7b7971,Skin.Stone],31)
  const width=(y:number)=>.529+2.291*(1-Math.min(y,25)/25)**1.34
  const point=(i:number,y:number):V=>[(i===0||i===3?-1:1)*width(y),y,(i<2?-1:1)*width(y)]
  for(let i=0;i<4;i++){
    const p=point(i,.315)
    g.box(p[0],.541,p[2],.826,.426,.798,0x8c8a7c,31)
    g.lod(1).box(p[0],.759,p[2],.675,.108,.701,steel)
  }
  for(let j=0;j<9;j++){
    const a=.728+2.832*j,b=a+2.832,color=Math.floor(j/2)%2?bone:red
    for(let i=0;i<4;i++){
      const n=(i+1)%4,p=point(i,a),q=point(n,a),r=point(i,b),s=point(n,b)
      const gauge=j>5?.133:.181
      g.beam(p,r,gauge,color,gauge,false)
      g.beam(p,q,.099,color,.13,false)
      g.beam(p,s,.085,color,.078,false)
      g.beam(q,r,.08,color,.073,false)
      g.lod(1).box(r[0],r[1],r[2],.237,.252,.225,color)
    }
  }
  const y=26.216
  for(let j=0;j<4;j++)g.beam(point(j,y),point((j+1)%4,y),.116,red)
  for(const side of [-1,1]) {
    g.beam([.201*side,.51,.283],[.201*side,y,.283],.067,lead)
    g.lod(1).pipe([side*.26,.43,-.413],[side*.26,y,-.413],.071,steel,6)
  }
  for(let i=0;i<73;i++)g.lod(1).box(0,.692+i*.342,.279,.462,.038,.044,rail)
  landing(g.move(0,12.06,0),4.425)
  landing(g.move(0,20.544,0),2.844)
  landing(g.move(0,y,0),2.217)
  for(const [h,turn,r] of [[13.987,-.33,1.286],[16.957,1.466,1.01],[22.354,-1.509,.774]]){
    const q=g.move(0,h,0,turn)
    const d=width(h)
    const side=turn>1?1:turn< -1?-1:0
    const crossbar=g.move(0,h,0,side*Math.PI*.5)
    crossbar.box(0,0,d,2*d+.18,.168,.141,steel)
    q.box(0,0,d*.5+.251,.141,.211,d+.61,steel)
    q.lod(1).beam([0,-.637,d*.911],[0,-.093,d+.413],.075,rail)
    crossbar.lod(1).box(0,-.643,width(h-.643),2*width(h-.643)+.18,.112,.117,rail)
    dish(q.move(0,0,width(h)+.572),r)
  }
  for(let i=0;i<4;i++){
    const q=g.move(0,y+.184,0,i*Math.PI/2)
    q.box(0,1.273,.742,.069,2.422,.07,rail)
    q.box(0,1.937,.785,.275,1.496,.173,bone)
    q.lod(1).box(0,1.736,.678,.136,.232,.094,lead)
  }
  for(let i=0;i<5;i++){
    const h=y+i*1.442
    g.pipe([0,h,0],[0,h+1.449,0],.221-i*.033,i%2?bone:red,8,.19-i*.034)
  }
  g.pipe([0,y+7.196,0],[0,y+7.392,0],.137,steel,8,.137,true)
  g.pipe([0,y+7.396,0],[0,y+7.716,0],.162,[0xff3624,Skin.Beacon,6.22],10,.13,true)
}

// Fresh air for the transmitter room. The intake faces the uphill approach,
// with a rain hood over the louvres and an external ladder to the flat roof.
function intake(g:Site) {
  const mid=g.lod(1),near=g.lod(2)
  const enamel=0x456565,alloy=0x949c95
  g.box(.257,2.011,.077,2.363,1.493,.183,steel)
  g.panel(.257,2.014,.182,2.228,1.361,[0x343e41,Skin.Shutter])
  g.box(.257,2.824,.251,2.678,.112,.584,enamel)
  for(const side of [-1,1]){
    mid.beam([.257+side*1.174,2.486,.178],[.257+side*1.174,2.79,.487],.045,rail)
    mid.box(.257+side*.389,2.014,.237,.037,1.378,.141,alloy)
    const x=-1.881+side*.313
    g.box(x,2.499,.333,.064,4.941,.059,alloy)
    mid.beam([x,4.961,.332],[x,4.961,-.214],.065,alloy)
    for(let j=0;j<3;j++)mid.box(x,.581+j*1.512,.181,.074,.068,.312,steel)
  }
  for(let j=0;j<8;j++){
    const y=1.386+j*.174
    mid.quad([-.853,y,.298],[1.367,y,.298],[1.367,y+.103,.181],[-.853,y+.103,.181],alloy)
  }
  for(let i=0;i<14;i++)mid.box(-1.881,.181+i*.298,.346,.613,.039,.042,rail)
  const meter=g.move(2.103,1.461,.114)
  meter.box(0,0,0,.741,1.129,.314,0x747e74)
  meter.box(0,.592,.039,.817,.078,.416,rail)
  meter.lod(1).box(0,0,.183,.686,1.053,.052,0xb4b4a5)
  meter.lod(1).panel(0,.298,.221,.392,.181,0x293337)
  near.panel(2.103,1.753,.343,.224,.051,[0x95c9a8,Skin.Flat,.396])
  near.box(2.345,1.442,.361,.031,.192,.053,steel)
  for(let i=0;i<3;i++){
    const x=1.971+i*.14
    mid.pipe([x,-.31,.156],[x,.929,.156],.045,rail,5)
    near.box(2.104,1.105+i*.057,.342,.371,.029,.029,steel,1)
  }
  mid.pipe([2.844,-.291,.173],[2.844,3.907,.173],.079,alloy,7)
  mid.box(2.844,3.699,.123,.217,.211,.267,steel)
}

// The screened cable tray joins the equipment room to the first crossbar.
function feeder(hut:Site,mast:Site) {
  const wall=hut.move(4.397,0,0,Math.PI*.5)
  wall.box(.846,3.218,.084,1.074,.588,.224,steel)
  wall.box(.846,3.568,.246,1.265,.088,.556,rail)
  const cabinet=wall.move(.846,.12,.291)
  cabinet.box(0,-.254,0,1.784,.571,.782,[0x77796d,Skin.Stone],31)
  cabinet.box(0,1.141,0,1.671,2.272,.618,rail)
  cabinet.box(0,2.326,0,1.787,.109,.759,steel)
  cabinet.move(0,0,.094).shade(1.871,.814,.463,.61)
  for(const side of [-1,1]){
    const m=cabinet.lod(1).move(.407*side,0,0)
    m.box(0,1.142,.331,.769,2.187,.047,0x939989)
    m.panel(0,.441,.364,.588,.348,[0x484e4a,Skin.Shutter])
    m.box(0,2.57,-.135,.098,.532,.088,steel)
    m.lod(2).box(-.28*side,1.112,.391,.049,.239,.054,lead)
  }
  const vent=wall.move(-1.394,2.358,.092)
  vent.box(0,0,0,1.635,.836,.207,rail)
  vent.panel(0,0,.117,1.517,.723,[0x3c4342,Skin.Shutter])
  vent.lod(1).box(0,.467,.153,1.813,.099,.507,steel)
  vent.lod(1).box(0,0,.134,.063,.807,.056,rail)
  const g=hut.batch.world()
  const a=hut.point(4.351,3.209,-.846),b=mast.point(-2.386,3.566,0)
  const at=(t:number,y:number):V=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t+y,a[2]+(b[2]-a[2])*t]
  g.beam(a,b,.543,rail,.19)
  g.beam(at(0,.119),at(1,.119),.619,0xa6a79a,.061)
  for(let i=1;i<9;i++)g.lod(1).beam(at(i/9-.003,.029),at(i/9+.003,.029),.642,steel,.286)
  for(const t of [.31,.718]){
    const p=at(t,-.094)
    g.beam(at(t,-3.849),p,.139,steel)
    g.box(p[0],p[1]-3.29,p[2],.412,.562,.422,[0x848479,Skin.Stone],31)
    for(const dir of [-1,1])g.lod(1).beam(at(t,-.712),at(t+dir*.078,-.091),.059,rail)
  }
}

export function relayHut(g:Site,mast:Site) {
  footing(g,8.793,6.022)
  g.box(0,1.937,0,8.793,3.875,6.022,[0xaba99b,Skin.Plaster],15)
  g.box(0,3.902,0,9.028,.253,6.22,rail)
  g.box(0,4.039,0,9.069,.127,6.249,0xadada1)
  g.box(0,.543,0,8.928,1.034,6.14,[0x676b67,Skin.Stone],15)
  intake(g.move(-4.397,0,0,-Math.PI*.5))
  feeder(g,mast)
  g.box(0,3.334,0,8.83,.266,6.059,0x456565,13)
  g.lod(1).box(0,3.102,0,8.83,.083,6.059,0x708c83,13)
  const f=g.move(0,0,3.171)
  door(f,-2.742,1.681,2.419,0)
  steps(f.move(-2.743,0,.029),2.279,3)
  for(let i=0;i<3;i++){
    const x=.037+i*1.54
    f.box(x,2.326,-.117,1.294,1.312,.186,steel)
    f.panel(x,2.318,.006,1.181,1.179,[0x66645d,Skin.Shutter])
    aircon(f,x,.562)
  }
  f.box(-2.741,2.655,.316,2.362,.179,1.209,rail)
  f.box(-2.741,2.529,.649,.583,.078,.117,[0xf4ddb7,Skin.Flat,1.251])
  f.light(-2.741,2.437,.662,0xffcc88,2.503,3.952)
  g.box(.748,4.491,-.821,2.349,.898,2.601,[0x979b92,Skin.Steel])
  g.lod(1).box(.748,4.955,-.821,2.48,.103,2.748,rail)
  g.lod(1).panel(.748,4.554,.491,2.123,.483,[0x414845,Skin.Shutter])
}
