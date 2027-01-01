import {ridge} from '../route.ts'
import {Skin,type Batch,type Paint,type V} from './model.ts'

function at(s:number,x:number,y:number):V {
  const p=ridge.at(s,-x,y)
  return [p.x,p.y,p.z]
}

// A graded forecourt comes out to a concrete gutter. It follows the bend
// between the building's level foundation and the narrower roadside slab.
export function apron(b:Batch,start:number,end:number,back=16.6,tint=0x787570) {
  const g=b.world(),detail=g.lod(2)
  const n=Math.ceil((end-start)/1.6)
  const strips=[5.682,5.911,6.28,7.46,8.96,10.54,12.71,back]
  for(let i=0;i<n;i++){
    const a=start+(end-start)*i/n,c=start+(end-start)*(i+1)/n
    for(let j=1;j<strips.length;j++){
      const x=strips[j-1],z=strips[j],y=j===1?-.025:j===2?-.062:-.052
      const material:Paint=j===1?[0x8a8982,Skin.Plaster]:j===2?[0x484847,Skin.Steel]:
        [tint,Skin.Deck,0,j===7?.58:j===6?.78:1]
      g.quad(at(a,x,y),at(c,x,y),at(c,z,y),at(a,z,y),material,[a,x,c,x,c,z,a,z])
      if(i===0)g.quad(at(a,x,-.45),at(a,x,y),at(a,z,y),at(a,z,-.45),0x57544d)
      if(i===n-1)g.quad(at(c,z,-.45),at(c,z,y),at(c,x,y),at(c,x,-.45),0x57544d)
    }
    g.quad(at(a,5.682,-.4),at(c,5.682,-.4),at(c,5.682,-.025),at(a,5.682,-.025),0x68625c)
    g.quad(at(c,back,-.48),at(a,back,-.48),at(a,back,-.052),at(c,back,-.052),0x57544d)
    g.quad(at(c,5.911,-.081),at(a,5.911,-.081),at(a,5.911,-.025),at(c,5.911,-.025),0x635c52)
    if(i%4===1){
      const p=at(a,6.09,-.045),q=at(c,6.09,-.045)
      detail.beam(p,q,.322,0x272d2f,.019)
      for(let k=0;k<10;k++){
        const u=a+(c-a)*(k+.5)/10
        detail.beam(at(u,5.922,-.025),at(u,6.258,-.025),.034,0x656565,.021,false)
      }
    }
  }
}

// Low stone garden boundary with the occasional larger end pier.
export function boundary(b:Batch,start:number,end:number,x=7.4,h=.75,rail=false) {
  const n=Math.ceil((end-start)/3.1),g=b.world()
  for(let i=0;i<n;i++){
    const a=start+(end-start)*i/n,c=start+(end-start)*(i+1)/n
    const y=rail?.307:h
    g.beam(at(a,x,y*.5-.246),at(c,x,y*.5-.246),.336,[0x716c61,Skin.Stone],y+.456,false)
    g.beam(at(a,x,y+.015),at(c,x,y+.015),.401,0x8f8b7e,.112,false)
    if(rail) {
      for(let j=0;j<2;j++)g.beam(at(a,x,h-.31*j),at(c,x,h-.31*j),.071,0x514339,.089)
      for(let j=1;j<6;j++){
        const f=(c-a)*j/6+a
        g.lod(1).beam(at(f,x,y+.038),at(f,x,h),.047,0x5d4c40,.054,false)
      }
    }
    if(i===0||rail||i%3===0)b.at(a,-x).box(0,h*.5-.055,0,rail?.127:.416,h+.349,rail?.134:.416,rail?0x534337:0x777168,31)
  }
  b.at(end,-x).box(0,h*.5-.055,0,rail?.127:.416,h+.349,rail?.134:.416,rail?0x534337:0x777168,31)
}
