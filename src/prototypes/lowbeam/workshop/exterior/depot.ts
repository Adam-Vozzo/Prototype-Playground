import {graphic,random,type Frame,type V} from '../model.ts'
import {bulb,cast,ribs,rolled} from './fabric.ts'
import {ice,iron,Layout,red,seam,sodium,steel} from './layout.ts'

const cement=cast(0x374044), rust=0x59362a, ochre=0x846336

function freight(b:Frame,tint:number){
  b.box(0,.07,0,6.02,2.43,2.39,ribs(tint))
  for(const s of [-1,1]){
    for(const z of [-1.174,1.174]){
      b.box(2.96*s,0,z,.146,2.56,.143,rust)
      for(const h of [.034,2.413])b.box(2.96*s,h,z,.163,.124,.164,iron)
    }
    for(const y of [0,2.445])b.box(0,y,s*1.19,6.04,.111,.103,iron)
    const end=b.at(3.023*s,0,0,s*Math.PI/2)
    end.front(0,.13,0,2.24,2.29,ribs(tint))
    for(const j of [-1,1]){
      for(const k of [.248,.799]){
        end.box(j*k,.13,.055,.055,2.26,.066,0x555857)
        end.box(j*k-.081,1.026,.103,.274,.041,.054,0x706659)
      }
      for(const y of [.21,.84,1.63,2.21])end.box(.988*j,y,.066,.259,.075,.069,iron)
    }
    end.front(-.514,1.62,.114,.41,.307,graphic(22,0xffffff,.147))
  }
  b.front(.72,.68,1.21,2.91,1.23,graphic(24,0xe1dac3,.181))
  b.front(-2.22,1.79,1.21,.614,.387,graphic(22,0xffffff,.21))
  b.front(-1.98,.161,1.211,1.59,.187,graphic(15,0xffeca1,.21))
}

// The distant return yards close both ends of the apron. The next couplings
// sit beyond the final run of the existing chain, outside the working lane.
function returns(b:Frame,layout:Layout){
  for(const s of [-1,1]){
    // The baked slab includes the apron at y=-.03 as far as x=±24.
    b.box(29*s,-1.33,15,10,1.30,10,cement)
    const inner=s>0?21.881:8.499,w=34-inner
    b.box((inner+w*.5)*s,-1.34,19.887,w,1.307,.229,cement)
    b.box((inner+w*.5)*s,-.033,19.794,w,.083,.186,ochre)
    for(let i=0;i<4;i++){
      // The last original link finishes against the first eastern cap.
      const x=(s>0?23.344:10.2)+i*2.57
      b.box(x*s,-.03,19.59,.19,.447,.18,ochre)
      b.box(x*s,.392,19.59,.257,.089,.24,iron)
      if(i===0&&s>0)continue
      const span=i===0?2.44:2.57
      const anchor=(t:number):V=>[(x-span*t)*s,.413-.956*t*(1-t),19.59]
      for(let j=0;j<4;j++)b.beam(anchor(j/4),anchor((j+1)/4),.032,.032,seam)
    }
    const gate=b.at(30*s,-.03,14.71,-s*Math.PI/2)
    gate.box(0,0,0,9.62,.85,.38,cement)
    for(const x of [-4.51,-2.48,0,2.48,4.51])gate.box(x,.81,0,.151,2.49,.164,steel)
    for(const y of [1.064,2.87,3.22])gate.box(0,y,0,9.47,.086,.094,iron)
    for(let i=0;i<35;i++)gate.box((i-17)*.261,.86,0,.041,2.1,.063,steel)
    gate.front(0,1.364,.102,1.123,.749,graphic(20,0xffffff,.34))
    const tower=b.at(26.63*s,-.03,18.335)
    tower.box(0,0,0,.636,.33,.649,cement)
    tower.box(0,.33,0,.215,6.71,.232,iron)
    tower.box(0,.33,0,.241,1.36,.263,ochre)
    tower.box(0,6.841,0,.301,.134,2.34,steel)
    const colour=s>0?sodium:ice
    for(const z of [-.76,-.12,.52]){
      tower.box(0,6.825,z,.382,.315,.52,iron)
      tower.box(-.195*s,6.787,z,.031,.289,.441,bulb(colour,2.21))
      layout.lamp(tower.point(-.25*s,6.931,z),colour,.73,1.1)
    }
    layout.lamp(tower.point(0,7.163,0),red,1.66,.771,0,2.6)
    for(let i=0;i<3;i++){
      const x=(s>0?20.6:-12.7)+i*3.12*s
      const stack=b.at(x,s>0&&i===0?0:-.03,14.51,-s*Math.PI/2)
      freight(stack,i===1?0x464440:0x1d3740)
      if(i!==0)freight(stack.at(0,2.56,0),i===1?0x522d25:0x28363f)
    }
  }
}

function roof(b:Frame,layout:Layout){
  // The crown and catwalk sit over the canopy. Step across the parapet
  // between the two ladder stiles, just west of the painted bay number.
  b.box(1.49,12.52,9.08,48,.139,1.552,steel)
  const ladder=b.at(1.541,4.521,10.681)
  for(const s of [-1,1]){
    const x=.352*s
    ladder.box(x,0,0,.058,9.137,.056,iron)
    ladder.box(x,9.112,-.373,.058,.052,.793,ochre)
    ladder.box(x,8.136,-.743,.058,.992,.056,ochre)
    for(const y of [.321,2.623,4.902,7.547])ladder.box(x,y,-.24,.074,.068,.482,seam)
  }
  for(let i=0;i<26;i++)ladder.box(0,.254+i*.312,0,.704,.038,.045,i>22?ochre:iron)
  for(const s of [-1,1]){
    const bays=s<0?4:6,span=bays*1.905
    const x=1.541+s*.352
    for(let i=1;i<=bays;i++)b.box(x+s*i*1.905,12.659,9.938,.059,1.015,.054,iron)
    for(const y of [13.11,13.625])b.box(x+s*span/2,y,9.938,span,.057,.051,iron)
  }
  const mast=b.at(9.285,12.659,9.342)
  mast.box(0,0,0,.759,.417,.766,cement)
  mast.box(0,.417,0,.158,3.833,.139,iron)
  for(const s of [-1,1])mast.beam([s*2.361,0,.353],[0,2.61,0],.023,.019,steel)
  for(const h of [2.713,3.352])mast.box(0,h,0,1.478,.058,.078,iron)
  mast.box(-.652,2.342,0,.178,1.431,.16,0x615c54)
  mast.box(.631,2.54,0,.053,1.932,.059,iron)
  mast.box(0,4.25,0,.114,.109,.107,bulb(red,.288))
  layout.lamp(mast.point(0,4.31,.079),red,1.33,.43,0,3.1)
}

function warehouse(b:Frame,layout:Layout){
  const rng=random(606)
  // Close the high inspection cutaway above the original lintel. Everything
  // below that lintel between the two jambs remains the baked room.
  b.box(1.49,4.36,10.114,48,8.16,.174,ribs(0x273339))
  b.box(1.49,12.52,10.12,48.17,.139,.528,iron)
  b.box(1.49,12.39,10.37,48.08,.145,.112,seam)
  b.front(-15.04,-.03,10.151,14.94,4.39,cement)
  b.front(17.75,-.03,10.151,15.48,4.39,cement)
  // Only the inward face of the two south wall panels was baked. Back the
  // closed strips between the office, jamb piers and eastern corner.
  // Lap the pier edges by 14 mm so light cannot show through at a slant.
  for(const [l,r] of [[.833,1.904],[2.496,2.56],[8.846,10.001]]){
    b.front((l+r)/2,0,10.001,r-l,4.36,cement)
    b.front((l+r)/2,.632,10.006,r-l,.187,rust)
    b.front((l+r)/2,0,10.006,r-l,.183,steel)
  }
  b.box(10.091,0,10.069,.181,4.36,.194,cement)
  b.box(10.091,.018,10.079,.203,.254,.234,steel)
  for(const x of [10.436,10.629]){
    b.box(x,.133,10.296,.109,4.227,.114,iron)
    for(const y of [.279,1.539,3.114])b.box(x,y,10.258,.154,.054,.217,steel)
  }
  b.box(1.49,4.36,10.633,48,.161,1.278,steel)
  b.box(1.49,4.382,11.272,48,.149,.134,iron)
  for(const y of [4.839,7.326,9.283,11.97])b.box(1.49,y,10.245,48,.097,.161,iron)
  for(let i=0;i<6;i++){
    const x=i*8-18.51
    const bay=b.at(x,0,10.222)
    bay.box(-3.934,4.522,0,.177,7.962,.346,cement)
    bay.box(0,7.465,.043,7.361,1.636,.165,seam)
    for(let j=0;j<9;j++){
      const u=(j-4)*.781
      const lit=(i===1||i===4)&&j<6||i===3&&j<2
      const glass=lit?bulb(i===1?ice:0xffcc8d,.071+.063*rng()):0x26343f
      bay.front(u,7.535,.137,.716,1.467,glass)
      bay.box(u,8.488,.162,.731,.049,.061,steel)
      if(lit&&j%3!==2)bay.box(u,8.753,.144,.536,.056,.021,bulb(i===1?ice:0xffdbac,.42))
    }
    bay.box(0,7.42,.13,7.52,.109,.31,iron)
    for(const s of [-1,1]){
      const u=s*3.42
      bay.beam([u,4.521,1.03],[u,5.641,.087],.073,.075,iron)
      bay.box(u,5.512,.109,.176,.213,.149,steel)
    }
    if(i===2)continue
    if(i!==3){
      bay.box(0,0,-.021,5.68,3.54,.109,rolled(0x31424d))
      bay.box(0,3.529,.11,6.04,.642,.421,cement)
      bay.front(0,1.711,.057,2.28,.946,graphic(24,0xfff3cf,.214))
      for(const s of [-1,1]){
        bay.box(2.91*s,0,.053,.149,3.61,.171,iron)
        bay.box(3.09*s,0,.16,.131,1.319,.234,ochre)
        bay.box(3.09*s,.77,.16,.144,.213,.251,steel)
      }
    }
    bay.box(0,4.273,.496,1.843,.094,.287,iron)
    bay.box(0,4.237,.505,1.689,.047,.206,bulb(i%2?ice:sodium,i===3?.876:1.41))
    layout.lamp(bay.point(0,4.237,.629),i%2?ice:sodium,.144,.91)
  }
  b.front(4.661,5.143,10.224,4.76,1.824,graphic(24,0xd9cfc6,.193))
  b.front(8.124,5.278,10.224,1.84,1.516,graphic(0,0xffdfae,.229))
  for(let i=0;i<3;i++){
    b.box(-8.061+.181*i,0,10.482,.117,4.36,.117,i===1?rust:iron)
    b.box(-8.061+.181*i,4.522,10.482,.117,7.499,.117,i===1?rust:iron)
  }
  // The office vent sits above the old roof. Its intake faces the water.
  const vent=b.at(-3.334,3.32,11.55)
  vent.box(0,0,0,8.39,.143,2.714,steel)
  vent.box(0,.111,1.328,8.537,.124,.136,iron)
  vent.box(0,.143,.417,3.156,.801,1.131,iron)
  vent.box(0,.26,.994,2.941,.557,.031,seam)
  for(let i=0;i<6;i++)vent.box(0,.253+i*.105,1.034,2.938,.051,.104,steel)
  vent.box(0,.912,.417,3.22,.105,1.19,steel)
  vent.box(.51,.139,1.291,1.438,.086,.154,iron)
  vent.box(.51,.148,1.377,1.361,.046,.027,bulb(ice,1.28))
  // Air intake and drain, clear of the pallets and drum on the return.
  const wall=b.at(-1.987,0,12.805)
  wall.box(0,2.021,.041,1.848,.781,.113,iron)
  wall.box(0,2.066,.104,1.738,.686,.041,seam)
  for(let i=0;i<8;i++)wall.box(0,2.102+i*.081,.147,1.692,.038,.067,0x434e51)
  wall.box(1.254,.123,.071,.109,3.18,.112,steel)
  for(const y of [.219,1.367,3.018])wall.box(1.254,y,.075,.157,.074,.152,iron)
  wall.front(.67,1.322,.023,.677,.354,graphic(9,0xe6efed,.283))
}

export function depot(layout:Layout){
  const b=layout.frame()
  returns(b,layout)
  warehouse(b,layout)
  roof(b,layout)
}
