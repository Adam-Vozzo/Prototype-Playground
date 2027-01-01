import type { BufferAttribute } from 'three'
import type { Finish, Pair, Parts, Point } from './geometry'
import type { CockpitState } from './index'
import { segment } from './segments'

// The radio and the gauges have separate runs of UVs in one draw. Each
// ends at a fixed vertex. A second tick before upload can extend a run
// (e.g. the imperial speed plate) without touching the static art between.
export function uploadInk(uv:BufferAttribute, start:number, end:number) {
  uv.needsUpdate=true
  for(const range of uv.updateRanges) {
    if(range.start+range.count!==end*2)continue
    range.start=Math.min(range.start,start*2)
    range.count=end*2-range.start
    return
  }
  uv.addUpdateRange(start*2,(end-start)*2)
}

// Fit all three bands (including mute), five presets and nine volume steps
// in the old receiver rectangle. The four readouts share the dial's draw.
export function tuner(x:number,y:number,w:number,h:number,atlasWidth:number,lit:string,amber=false) {
  const background=amber?'#180f0b':'#091713', off=amber?'#351d10':'#16332b'
  const key=amber?'#ed8036':'#ffb664'
  const dx=w/540, dy=h/100
  const tile=(a:number,b:number,width:number,height:number)=>(u:number,v:number):Pair=>
    [(x+(a+u*width)*dx)/atlasWidth,1-(y+(b+(1-v)*height)*dy)/1024]
  const bands=[0,1,2].map(i=>tile(i*124+2,2,120,57))
  const presets=Array.from({length:5},(_,i)=>tile(i*48+2,64,44,34))
  const units=[tile(242,64,62,34),tile(308,64,62,34)]
  const volume=Array.from({length:9},(_,i)=>tile(374+56*(i%3),2+33*Math.floor(i/3),52,29))

  function paint(g:CanvasRenderingContext2D) {
    g.save()
    g.translate(x,y)
    g.scale(dx,dy)
    g.fillStyle=background
    g.fillRect(0,0,540,100)
    for(const [i,digits] of [[8,8,7],[9,0,2],[11,11,11]].entries()) {
      const left=124*i
      const colour=i===2?key:lit
      for(let j=0;j<3;j++)segment(g,digits[j],left+[23,57,99][j],30,44,colour,off)
      g.fillStyle=colour
      g.fillRect(left+74,46,5.5,6)
    }
    g.textAlign='center'
    g.textBaseline='middle'
    g.font='bold 26px Arial,sans-serif'
    g.fillStyle=key
    for(let i=0;i<5;i++)g.fillText('P'+(i+1),24+48*i,82,39)
    g.fillStyle=lit
    g.fillText('FM',273,82,52)
    g.fillStyle=key
    g.font='bold 19px Arial,sans-serif'
    g.fillText('MUTE',339,82,55)
    for(let i=0;i<=8;i++) {
      const left=374+56*(i%3), top=33*Math.floor(i/3)
      for(let j=0;j<8;j++) {
        g.fillStyle=j>=i?off:j>=6?key:lit
        g.fillRect(left+3+6*j,top+25-j*2,4.3,4+j*2)
      }
    }
    g.restore()
  }

  function install(p:Parts,f:Finish,cover:Parts|undefined,position:Point,rotation:Point,
    [cx,cy,z]:Point,width:number,height:number) {
    const start=p.vertexCount
    const cell=(l:number,b:number,r:number,t:number,map:typeof bands[number])=>{
      const x1=cx+(l-.5)*width,x2=cx+(r-.5)*width,y1=cy+(b-.5)*height,y2=cy+(t-.5)*height
      p.quad(f,[x1,y1,z],[x2,y1,z],[x2,y2,z],[x1,y2,z],map)
    }
    p.at(position,rotation,()=>{
      cell(0,0,.29,1,volume[4])
      cell(.29,.5,.50,1,units[0])
      cell(.29,0,.50,.5,presets[0])
      cell(.50,0,1,1,bands[0])
    })
    // A lightly bowed window over the phosphor, sharing the gauge glass draw.
    cover?.at(position,rotation,()=>cover.skin(6,3,f,(u,v)=>[
      cx+(u-.5)*(width+2), cy+(v-.5)*(height+1), z+.42+4*u*(1-u)+1.4*v*(1-v),
    ]))
    let last=4
    return (uv:BufferAttribute,state:CockpitState)=>{
      // Match the driving HUD. Only the active broadcast overrides the preset.
      const id=state.pass?4:state.station??0
      const step=Math.max(0,Math.min(8,Math.ceil((state.music??.45)*8)))
      const display=id*9+step
      if(display===last)return
      last=display
      const masks=[volume[step],units[step?0:1],presets[id]??presets[0],bands[step?id===4?1:0:2]]
      for(let i=0;i<4;i++)for(let j=0;j<4;j++)uv.setXY(start+4*i+j,...masks[i](j%2,j>>1))
      uploadInk(uv,start,start+16)
    }
  }
  return {paint,install,defaultBand:bands[0]}
}
