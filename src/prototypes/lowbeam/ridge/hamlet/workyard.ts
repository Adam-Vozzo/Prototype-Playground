import {randomStream} from '../../route.ts'
import {Skin,tone,type Paint,type Site} from './model.ts'

const rubber=0x252528,metal=0x484b49,steel=0x9b9c92
const woods=[0x654632,0x68503d,0x7c5740,0x805943,0x785036]

export function logs(g:Site,count:number,length:number,rows:number,seed:number) {
  g.shade(count*.428,length+.091,.61,.82)
  const rand=randomStream(seed),small=g.lod(1)
  for(const s of [-1,1]){
    g.box(0,.053,s*length*.39,count*.472,.221,.234,0x69533f,31)
    for(const t of [-1,1])small.box(s*count*.221,rows*.17,t*length*.39,.122,rows*.41,.123,0x6a5946,31)
  }
  for(let j=0;j<rows;j++){
    const cols=count-j
    for(let i=0;i<cols;i++){
      const x=.432*(i-(cols-1)/2),y=.342+j*.36
      const r=.178+.051*rand()
      const a=-length*.5+rand()*.226,z=length*.5+rand()*.248
      const bark=woods[Math.floor(rand()*woods.length)]
      const heart=tone(0xdbac79,.756+rand()*.291)
      g.pipe([x,y,a],[x,y,z],r,[bark,Skin.Boards],8,r*(.943+rand()*.052),[heart,Skin.EndGrain])
    }
  }
}

// Cribbed bundles of boards waiting for the early truck.
export function lumber(g:Site,w:number,layers:number,depth:number,seed:number) {
  g.shade(w,depth,.516,.82)
  const rand=randomStream(seed)
  for(let row=0;row<layers;row++){
    const f=g.move(0,.62*row,0)
    for(const i of [-1,0,1])f.box(w*.361*i,.062,0,.118,.124,depth-.158,0x533e2f,31)
    f.box(0,.367,0,w,.484,depth,[tone(0xb58457,.863+.259*rand()),Skin.Siding])
    for(const s of [-1,1]) {
      f.box(w*.307*s,.367,0,.042,.493,depth+.026,metal)
      const end=f.lod(1).move(w*.5*s,.126,0,s*Math.PI/2)
      for(let i=0;i<5;i++)for(let j=0;j<3;j++){
        end.panel((j-1)*depth*.33,.048+.095*i,.012+rand()*.011,
          depth*.321,.087,tone(0xd4ad82,.76+.255*rand()))
      }
    }
  }
}

function wheels(g:Site,w:number,offset:number,r:number,rim:number) {
  for(const side of [-1,1]){
    const a=g.move(side*w/2,r,offset,side*Math.PI/2)
    a.pipe([0,0,-.162],[0,0,0],r,rubber,12,r,true)
    a.pipe([0,0,.004],[0,0,.016],r*.64,rim,10,r*.629,true)
    a.lod(1).pipe([0,0,.017],[0,0,.029],r*.292,metal,8,r*.291,true)
    for(let i=0;i<4;i++){
      const ang=i*Math.PI*.5
      a.lod(2).panel(Math.cos(ang)*r*.485,Math.sin(ang)*r*.485,.027,r*.084,r*.114,rubber)
    }
  }
}

// Compact cab-over, a working prop shared by the fishery and lumber yard.
export function pickup(g:Site,paint:number) {
  g.shade(1.289,2.954,.61,.84)
  const windows:Paint=[0x242f35,Skin.Glass]
  g.box(0,.339,0,1.053,.177,3.163,metal,31)
  wheels(g,1.466,1.048,.288,steel)
  wheels(g,1.466,-1.042,.288,steel)
  g.box(0,.628,1.012,1.417,.624,1.18,paint)
  g.box(0,.397,1.635,1.461,.217,.181,0x44494c)
  g.box(0,.654,1.617,1.169,.117,.111,0x393d3d)
  g.box(0,.429,1.74,.366,.169,.033,0xe5b555)
  g.panel(0,.428,1.761,.256,.047,0x71573b)
  g.box(0,1.649,.927,1.456,.073,1.089,paint)
  g.quad([-.667,.942,1.571],[.667,.942,1.571],[.669,1.624,1.442],[-.669,1.624,1.442],windows)
  g.box(0,1.287,.461,1.398,.724,.117,paint)
  g.move(0,0,.395,Math.PI).panel(0,1.32,0,.99,.406,windows)
  const f=g.lod(1)
  for(const s of [-1,1]){
    const x=.697*s
    g.quad([x,.918,.451],[x,.918,1.551],[x,1.624,1.419],[x,1.624,.451],windows)
    g.beam([x,.939,1.565],[x,1.62,1.441],.067,paint)
    g.box(x,1.261,.574,.075,.779,.101,paint)
    g.box(x,1.283,.847,.047,.672,.051,metal)
    g.box(.473*s,.675,1.676,.339,.181,.081,[0xc0cabf,Skin.Glass])
    g.box(.655*s,.676,1.665,.069,.174,.072,0xb95e25)
    f.box(x,1.132,1.409,.366,.052,.059,metal)
    f.box(s*.885,1.184,1.404,.158,.219,.091,0x343b3e)
    f.box(s*.711,.838,.736,.049,.057,.154,0x353738)
    f.beam([s*.532,.958,1.586],[s*.201,1.043,1.567],.029,rubber)
  }
  g.box(0,.559,-.641,1.419,.148,2.062,paint,31)
  g.box(0,.851,-1.652,1.422,.46,.063,paint,31)
  g.box(0,.579,-1.701,1.389,.156,.129,metal)
  g.box(0,.563,-1.776,.327,.131,.025,0xcf9933)
  for(const s of [-1,1]){
    g.box(s*.684,.839,-.641,.074,.44,2.023,paint)
    g.box(s*.529,.598,-1.767,.241,.108,.039,0xa33629)
    for(let i=0;i<3;i++)f.box(s*.724,.838,-1.55+.891*i,.055,.431,.049,0x919388)
    for(let i=0;i<2;i++)f.box(s*.624,.724+i*.247,-1.69,.088,.079,.045,metal)
  }
}

export function lift(g:Site) {
  const enamel=0xb47d32
  g.shade(1.161,2.207,.531,.88)
  g.move(0,0,1.81).shade(.61,1.487,.331,.54)
  g.box(0,.384,0,1.201,.454,2.314,enamel)
  g.box(0,.713,-.764,1.164,.721,.928,enamel)
  g.box(0,1.114,-.806,1.173,.081,.849,metal)
  wheels(g,1.307,.769,.351,enamel)
  wheels(g,1.248,-.852,.256,enamel)
  g.box(0,2.088,-.157,1.141,.107,1.5,metal)
  g.box(0,.823,-.111,.541,.148,.608,rubber)
  g.box(0,1.058,-.298,.576,.519,.118,rubber)
  g.pipe([0,.58,.567],[0,1.094,.427],.046,metal,6)
  g.pipe([0,1.076,.427],[0,1.123,.407],.195,rubber,9,.19,true)
  for(const s of [-1,1]){
    g.box(.522*s,1.302,-.754,.093,1.565,.093,metal)
    g.beam([.522*s,.469,.831],[.522*s,2.092,.531],.091,metal)
    g.box(s*.38,1.246,1.208,.141,2.282,.121,metal)
    g.box(s*.246,.636,1.343,.113,1.084,.125,0x5c5e57)
    g.box(s*.246,.097,1.911,.126,.092,1.273,metal)
    const side=g.move(s*.604,0,-.746,s*Math.PI/2)
    side.lod(1).box(0,.797,0,.539,.183,.029,0x2b3130)
    for(let j=0;j<3;j++)side.lod(2).box(0,.729+.057*j,.021,.466,.025,.027,0x625c4c)
    side.lod(1).box(-s*.516,.421,.046,.489,.135,.109,metal)
    g.lod(1).box(s*.384,1.948,.581,.199,.189,.139,0x656563)
    g.lod(1).panel(s*.384,1.946,.663,.156,.118,[0xd1c791,Skin.Glass])
    g.lod(1).box(s*.391,1.274,1.276,.038,2.119,.034,steel)
  }
  g.box(0,2.299,1.202,.836,.111,.145,metal)
  g.box(0,1.018,1.302,.942,.193,.16,metal)
  g.box(0,.553,1.298,.854,.133,.185,enamel)
  g.pipe([0,2.146,-.733],[0,2.274,-.733],.093,0xd18134,8,.07,true)
}
