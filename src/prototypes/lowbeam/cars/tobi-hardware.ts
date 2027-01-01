import { lerp, sides, tau } from './loft'
import type { P } from './loft'
import { TOBI_BODY } from './tobi-spec'
import type { Hardware } from './equipment'
import { face, rubber } from './tobi-panels'

export const tobiHardware:Hardware={
  exhaust({trim,metal},level) {
    const tip=TOBI_BODY.exhaust
    const r=.06+level*.004,end=.005+level*.004
    const tube=(u:number,rad:number,z:number):P=>[
      tip.x+rad*Math.cos(u*tau),tip.y+rad*Math.sin(u*tau),tip.z+z,
    ]
    const hue=level===1?[0x736f6a,0x8b8a86,0xbcbabc,0xdddcd3]:
      level===2?[0x734831,0x977552,0xc58d56,0xe2be89]:[0x9c5332,0x654674,0x385ab2,0x97c9e3]
    metal.skin(24,3,(u,v)=>tube(u,r-.006*(1-v),lerp(-.093,end,v)),(_,v)=>hue[Math.round(v*3)])
    metal.skin(24,1,(u,v)=>tube(u,r-.007*v,end+.002*v),0xe0dddc)
    trim.skin(24,1,(u,v)=>tube(u,lerp(r-.007,.049,v),lerp(end+.002,-.002,v)),rubber)
    if(level>1){
      const shield=(u:number,v:number,d:number)=>{
        const a=.117+2.91*u,rad=.082+.029*v
        return face(1,tip.x+rad*Math.cos(a),tip.y+rad*Math.sin(a),d)
      }
      trim.skin(22,2,(u,v)=>shield(u,v,.017),level===2?0x6d5341:0x485562)
      for(let i=0;i<5;i++)metal.pod(shield(.058+.22*i,.728,.02),[.004,.004,.004],0xbabac3,.7,6)
    }
  },
  cooler({trim,metal},level) {
    const y=.236,z=-1.73-.01*level,col=[0,0xb5bbbf,0xba8c69,0x8aaac5][level]
    trim.box([0,y,z],[.654,.149,.016],rubber)
    for(const s of sides) {
      metal.pod([s*.311,y,z-.006],[.031,.069,.021],col,.6,9)
      for(let j=0;j<6;j++)trim.box([s*(.026+.048*j),y,z-.01],[.005,.141,.005],0x464c53)
      if(level>1)trim.rod([s*.318,.206,z],[s*.407,.229,z+.061],.039,level===2?0xa13425:0x244995,10)
    }
    const count=6+2*level
    for(let j=0;j<count;j++){
      const h=.169+.128*j/(count-1)
      metal.skin(2,2,(u,v)=>[.592*(u-.5),h+.008*v,z-.015-.002*Math.sin(v*Math.PI)],(_,v)=>v===.5?col:0x464c55)
    }
    trim.box([.087,y,z-.02],[.14,.046,.004],rubber)
    for(let i=0;i<level;i++) {
      const x=.068+.022*i
      metal.quad([x,.22,z-.023],[x+.011,.22,z-.023],[x+.025,.249,z-.023],[x+.014,.249,z-.023],col)
    }
  },
}
