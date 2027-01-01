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

export function relayHut(g:Site) {
  footing(g,8.793,6.022)
  g.box(0,1.937,0,8.793,3.875,6.022,[0xaba99b,Skin.Plaster],15)
  g.box(0,3.902,0,9.028,.253,6.22,rail)
  g.box(0,4.039,0,9.069,.127,6.249,0xadada1)
  g.box(0,.543,0,8.928,1.034,6.14,[0x676b67,Skin.Stone],15)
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
  for(const x of [-3.433,-2.881])g.pipe([x,3.891,-1.419],[x,6.527,-1.419],.041,rail,6)
  for(let i=0;i<5;i++)g.lod(1).box(-3.159,4.511+.442*i,-1.422,.629,.044,.058,lead)
}
