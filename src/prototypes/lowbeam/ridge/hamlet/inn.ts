import {Skin,type Batch,type Site} from './model.ts'
import {aircon,awning,balcony,blade,door,footing,post,roof,soot,steps,windowBay} from './carpentry.ts'
import {innLantern,label,lantern} from './fixtures.ts'
import {apron} from './yard.ts'

function guestWing(g:Site) {
  const w=16.8,d=8.34
  footing(g,w,d)
  g.box(0,1.529,0,w,2.938,d,[0x815f48,Skin.Boards,0,.7],15)
  g.box(0,4.487,0,w,3.015,d,[0xdacdb2,Skin.Plaster,0,.76],15)
  roof(g,w,d,6.125,2.31,3.82,0x414e5a,false,0xcbbd98,1.782)

  const front=g.move(0,0,d/2)
  front.move(0,0,.793).shade(w+.113,1.926,.907,.669)
  for(const sign of [-1,1]) {
    const end=g.move(w/2*sign,0,0,sign*Math.PI/2)
    end.box(0,2.944,.073,d+.276,.207,.216,post,61)
    end.box(0,5.786,.066,d+.19,.238,.189,post,61)
    for(let i=0;i<4;i++)end.box(-d/2+d*i/3,3,.071,.174,5.963,.187,post,13)
    for(let i=0;i<3;i++){
      const x=d*(i-1)/3
      windowBay(end,x,4.475,2.339,1.814,i===1?.34:sign<0&&i===0?.76:0,true,3)
      if(i!==1)windowBay(end,x,1.657,2.013,1.613,i===0?.18:.04,false,2)
    }
    awning(end,d+.387,3.238,1.073,.284,0x414f5b,true)
    end.box(0,3.401,.382,d-.16,.103,.114,post)
    for(let j=0;j<30;j++)end.lod(2).box((j/29-.5)*(d-.29),3.24,.386,.064,.438,.068,soot,15)
    end.pipe([d*.468,-.41,1.008],[d*.468,2.92,1.008],.057,0x4c5756,6)
    if(sign===1)aircon(end,.113,.47)
    else {
      end.box(0,1.477,.088,1.624,2.273,.176,soot,61)
      label(end,'baths',0,1.778,.202,1.22,1.22,.37)
      end.lod(1).panel(0,.801,.202,1.273,.468,[0x615048,Skin.Lattice])
    }
    front.box(sign*w*.5,3,.067,.221,6,.214,post,13)
    front.box(0,sign>0?5.794:3.078,.082,w+.367,.194,.182,post,61)
  }
  balcony(front,w+.094,3.238,1.598)
  awning(front,w+.891,3.189,1.86,.297,0x495863,true)
  for(let i=0;i<=8;i++) {
    const x=(i-4)*2.068
    front.box(x,4.45,.107,.121,2.97,.192,post,13)
    // A lintel spans the two entrance posts, leaving the stairs and doors clear.
    if(i===4)front.box(0,2.858,1.401,4.136,.211,.311,post,51)
    else front.box(x,1.468,1.463,.137,2.907,.141,post,15)
    if(i%2===0||i===1)front.box(x,4.596,1.473,.12,2.728,.128,post,15)
    if(i===8)continue
    const cx=x+1.034
    windowBay(front,cx,4.494,1.802,1.986,[.35,0,.02,.61,.68,.27,0,.28][i],true)
    if(i!==3&&i!==4)windowBay(front,cx,1.524,1.737,2.081,[0,.14,.61,0,0,.49,.31,.05][i],false)
  }
  // Recessed genkan, split indigo curtain, threshold, shoe bench.
  door(front,0,3.533,2.666,.82)
  front.box(0,-.407,.822,w+.21,.814,1.75,[0x574239,Skin.Siding],31)
  front.box(0,.029,.884,w+.21,.072,1.676,[0x8e684d,Skin.Siding],29)
  steps(front.move(0,.008,1.734),4.59,3,.169,.361)
  front.box(0,2.74,1.274,4.33,.096,.106,0x4e3831)
  for(let i=0;i<6;i++){
    const x=(i-2.5)*.635
    front.panel(x,2.224,1.276,.608,1.018,[i%2?0x304d66:0x35556f,Skin.Cloth])
  }
  front.light(0,2.231,.771,0xffb875,4.47,5.26)
  for(const x of [-3.1,3.1]) {
    front.pipe([x,2.542,1.409],[x,2.896,1.409],.017,soot,5)
    lantern(front,x,2.188,1.409,.738)
    front.box(x,.369,1.01,1.504,.081,.502,0x9a583b)
    for(const j of [-1,1])front.lod(1).box(x+j*.576,.195,1,.12,.318,.435,post)
  }
  // Both travel directions see a correctly oriented face. It is attached to
  // the outside balcony posts, clear of the warm lantern at the shoulder.
  blade(front.move(-6.205,4.303,2.474),'inn',3.009,.62,1.017)
  const rear=g.move(0,0,-d/2,Math.PI)
  rear.box(0,2.992,.057,w,.173,.124,post,61)
  for(const x of [-6.2,-2.1,2.1,6.2]){
    windowBay(rear.lod(1),x,4.367,2.3,1.646,x===6.2?.145:0)
    rear.box(x,2.984,.012,.136,5.966,.141,post,13)
  }
}

function boiler(g:Site) {
  const w=6.51,d=5.581
  footing(g,w,d)
  g.box(0,1.547,0,w,3.1,d,[0x867768,Skin.Siding],15)
  roof(g,w,d,3.176,1.299,0,0x606c67,true,0xbeaf96,.55)
  const f=g.move(0,0,d*.5)
  door(f,1.732,1.355,2.27,.11)
  windowBay(f,-1.096,1.965,2.859,.866,.59,true,3)
  aircon(f,-1.83,.518)
  aircon(f,-.816,.518)
  const chimney=g.move(-2.264,0,-.53)
  chimney.box(0,3.41,0,1.004,7.34,1.04,[0x78584c,Skin.Stone])
  chimney.box(0,7.025,0,1.155,.246,1.196,0x726864)
  chimney.pipe([0,7.14,0],[0,8.335,0],.289,0x555859,10,.26)
  chimney.pipe([0,8.226,0],[0,8.356,0],.337,0x383d43,10)
  chimney.vapour(0,8.31,0,1.65,.66)
  const end=g.move(w*.5,0,0,Math.PI/2)
  awning(end,d+.21,2.92,1.171,.302)
  windowBay(end,0,1.598,3.732,1.376,.332,true,4)
  end.box(0,.402,.798,4.013,.867,1.183,[0x847e70,Skin.Stone])
  end.box(0,.846,.829,3.722,.073,.993,[0x637572,Skin.Glass])
  end.vapour(.673,.835,.858,.643,.511)
  end.vapour(-.351,.879,.822,.749,.359)
}

export function inn(b:Batch) {
  apron(b,867.3,898.1,18.4)
  innLantern(b)
  guestWing(b.at(878,-14.31,.361))
  boiler(b.at(892,-15.1,.273,.068))
}
